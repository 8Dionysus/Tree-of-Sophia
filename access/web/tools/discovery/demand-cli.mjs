#!/usr/bin/env node
import {readFile,mkdir,writeFile,rename,chmod,realpath} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {resolve,relative,isAbsolute,dirname,join,basename} from 'node:path';
import {createHash} from 'node:crypto';
import {analyzeDemand,parseImport,validateDiscoveryIndex} from './demand-core.mjs';

function help(){return `Usage:
  node access/web/tools/discovery/demand-cli.mjs --index discovery.json --out PRIVATE_DIR --input PROVIDER FORMAT PERIOD FILE [--input ...]

PROVIDER is search_console, bing, yandex, trends, site, bing_ai or google_ai.
FORMAT is csv, or search-json for Search Console API rows.
PERIOD is YYYY-MM-DD..YYYY-MM-DD. Repeat --input for separate exports.
Optional: --origin https://treeofsophia.com --dimensions query,page
Output is private JSON plus a query-free task queue. Output directory must be new and outside the Git checkout.
`}
function parseArgs(args){
  const out={inputs:[],origin:'https://treeofsophia.com',dimensions:undefined};
  for(let i=0;i<args.length;i++){
    const arg=args[i];if(arg==='--help'||arg==='-h'){out.help=true;continue;}
    if(arg==='--input'){
      const vals=args.slice(i+1,i+5);if(vals.length!==4||vals.some(x=>x.startsWith('--')))throw new TypeError('--input requires PROVIDER FORMAT PERIOD FILE.');
      out.inputs.push({provider:vals[0],format:vals[1],period:vals[2],file:vals[3]});i+=4;continue;
    }
    if(['--index','--out','--origin','--dimensions'].includes(arg)){
      const value=args[++i];if(!value||value.startsWith('--'))throw new TypeError(`${arg} needs a value.`);
      if(arg==='--index')out.index=value;else if(arg==='--out')out.out=value;else if(arg==='--origin')out.origin=value;else out.dimensions=value.split(',').map(x=>x.trim()).filter(Boolean);continue;
    }
    throw new TypeError(`Unknown option ${arg}.`);
  }
  if(!out.help&&(!out.index||!out.out||!out.inputs.length))throw new TypeError('Supply --index, --out and at least one --input.');
  return out;
}
const digest=b=>createHash('sha256').update(b).digest('hex');
function safeInputPath(value){return resolve(value);}
function checkoutRoot(){const r=spawnSync('git',['rev-parse','--show-toplevel'],{encoding:'utf8'});return r.status===0?resolve(r.stdout.trim()):null;}
function inside(child,parent){const rel=relative(parent,child);return rel===''||(!rel.startsWith(`..${process.platform==='win32'?'\\':'/'}`)&&rel!=='..'&&!isAbsolute(rel));}
async function writePrivate(directory,name,data){
  const final=join(directory,name),temp=`${final}.tmp`;
  await writeFile(temp,data,{mode:0o600,flag:'wx'});await chmod(temp,0o600);await rename(temp,final);return final;
}
function reportMarkdown(result){
  const lines=['# ToS search demand analysis','',`Generated: ${result.generatedAt}`,`Pages in index: ${result.coverage.pages}`,`Entities with observations: ${result.coverage.entitiesWithObservation}`,`Unmapped rows: ${result.coverage.unmapped}`,`Ambiguous rows: ${result.coverage.ambiguous}`,'','## Source measurements',''];
  for(const source of result.sources){
    if(source.measurement==='google_trends_relative')lines.push(`- ${source.provider}, ${source.period}: ${source.records} relative related-query rows, ${Object.keys(source.trendSeeds).length} seeds. Scores are not query volume.`);
    else if(source.measurement==='bing_ai_citations')lines.push(`- Bing AI, ${source.period}: ${source.citations} citations across ${source.records} URL rows.${source.unmapped?' '+source.unmapped+' unresolved URLs.':''}`);
    else if(source.measurement==='site_events')lines.push(`- Site, ${source.period}: ${JSON.stringify(source.events)}. Events are distinct measurements.`);
    else lines.push(`- ${source.provider}, ${source.period}: ${source.records} rows, ${source.clicks??'n/a'} clicks, ${source.impressions??'n/a'} impressions, weighted CTR ${source.weightedCtr===null?'n/a':(source.weightedCtr*100).toFixed(2)+'%'}, ${source.matched} matched, ${source.ambiguous} ambiguous, ${source.unmapped} unmapped.`);
  }
  lines.push('','## Proposed work','',`Count: ${result.recommendations.length}`,'','Each proposal in tasks.json contains a stable target when matched, its source row, and completion criteria. It contains no raw search query. The private analysis.json contains raw inputs and must stay in local operator storage.','');
  return lines.join('\n');
}
async function main(){
  const args=parseArgs(process.argv.slice(2));if(args.help){process.stdout.write(help());return;}
  for(const input of args.inputs)if(!/^\d{4}-\d{2}-\d{2}\.\.\d{4}-\d{2}-\d{2}$/u.test(input.period))throw new TypeError(`Invalid date range ${input.period}.`);
  const indexPath=safeInputPath(args.index),outPath=safeInputPath(args.out),repo=checkoutRoot();
  if(repo&&inside(outPath,repo))throw new Error('Private output must be outside the Git checkout.');
  try{await realpath(outPath);throw new Error('Output directory already exists. Choose a new private directory.');}catch(error){if(error.code!=='ENOENT')throw error;}
  const origin=new URL(args.origin);if(!['https:','http:'].includes(origin.protocol))throw new TypeError('--origin must use HTTP or HTTPS.');
  const indexBytes=await readFile(indexPath),index=JSON.parse(indexBytes);validateDiscoveryIndex(index);
  const imports=[];
  for(const [i,spec]of args.inputs.entries()){
    const sourcePath=safeInputPath(spec.file),bytes=await readFile(sourcePath);
    if(bytes.byteLength>100*1024*1024)throw new RangeError(`Input exceeds 100 MiB: ${spec.file}`);
    const rows=parseImport({provider:spec.provider,format:spec.format,text:bytes.toString('utf8'),period:spec.period,file:`${spec.provider}:${i+1}`,dimensions:args.dimensions});
    imports.push({id:`${spec.provider}:${i+1}`,provider:spec.provider,format:spec.format,file:sourcePath,sha256:digest(bytes),period:spec.period,records:rows.length,rows});
  }
  const result=analyzeDemand({index,imports,origin:origin.origin});result.indexSource={path:indexPath,sha256:digest(indexBytes)};
  result.imports=imports.map(({rows,...metadata})=>metadata);
  await mkdir(dirname(outPath),{recursive:true});
  const effectiveOut=join(await realpath(dirname(outPath)),basename(outPath));
  if(repo&&inside(effectiveOut,repo))throw new Error('Private output resolves inside the Git checkout.');
  await mkdir(effectiveOut,{mode:0o700});await chmod(effectiveOut,0o700);
  await writePrivate(effectiveOut,'analysis.json',JSON.stringify(result,null,2)+'\n');
  await writePrivate(effectiveOut,'tasks.json',JSON.stringify({schema:'tos.demand.tasks.v1',indexRevision:result.indexRevision,tasks:result.recommendations},null,2)+'\n');
  await writePrivate(effectiveOut,'summary.md',reportMarkdown(result));
  process.stdout.write(JSON.stringify({schema:result.schema,out:effectiveOut,pages:result.coverage.pages,entitiesWithObservation:result.coverage.entitiesWithObservation,records:result.observations.length,tasks:result.recommendations.length,permissions:'directory 0700, files 0600; raw queries only in analysis.json'},null,2)+'\n');
}
main().catch(error=>{process.stderr.write(`demand: ${error.message}\n`);process.exitCode=1;});
