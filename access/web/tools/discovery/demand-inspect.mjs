#!/usr/bin/env node
import {readFile,rm} from 'node:fs/promises';
import {basename,join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {pageLookup,validateDiscoveryIndex} from './demand-core.mjs';
import {createPrivateOutput,GSC_DEFAULT_PROPERTY,GSC_MAX_INSPECT_PATHS,GSC_TOKEN_ENV,gscReadOnlyPost,validateGscProperty,writePrivateFile} from './demand-gsc.mjs';

const ENDPOINT='https://searchconsole.googleapis.com/v1/urlInspection/index:inspect';
const FIELDS=['verdict','coverageState','robotsTxtState','indexingState','pageFetchState','lastCrawlTime','userCanonical','googleCanonical'];

function issueList(result){
  const issues=[];
  for(const [area,items]of [['amp',result?.ampResult?.issues],['mobile_usability',result?.mobileUsabilityResult?.issues]])
    for(const item of Array.isArray(items)?items:[])issues.push({area,severity:item.severity??null,code:item.issueType??null,message:item.issueMessage??item.message??null});
  for(const detected of Array.isArray(result?.richResultsResult?.detectedItems)?result.richResultsResult.detectedItems:[])for(const item of Array.isArray(detected.items)?detected.items:[])for(const issue of Array.isArray(item.issues)?item.issues:[])
    issues.push({area:'rich_results',type:detected.richResultType??null,severity:issue.severity??null,code:null,message:issue.issueMessage??null});
  return issues;
}
function unknownRecord(selection,error,requested){
  return {path:selection.path,url:selection.url,pageIds:selection.pageIds,status:'UNKNOWN',lastCrawlTime:null,userCanonical:null,googleCanonical:null,
    coverageState:null,robotsTxtState:null,indexingState:null,pageFetchState:null,issues:[],errors:error?[{...error}]:[],unknown:[...FIELDS,'inspectionResult'],requested};
}
function projectResult(selection,payload){
  const result=payload?.inspectionResult,index=result?.indexStatusResult;
  if(!result||!index||typeof index!=='object')return unknownRecord(selection,{kind:'missing_inspection_result'},true);
  const values=Object.fromEntries(FIELDS.map(key=>[key,index[key]??null]));
  const unknown=FIELDS.filter(key=>values[key]===null||values[key]==='VERDICT_UNSPECIFIED');
  const issues=issueList(result);
  return {path:selection.path,url:selection.url,pageIds:selection.pageIds,status:values.verdict&&values.verdict!=='VERDICT_UNSPECIFIED'?values.verdict:'UNKNOWN',
    lastCrawlTime:values.lastCrawlTime,userCanonical:values.userCanonical,googleCanonical:values.googleCanonical,
    coverageState:values.coverageState,robotsTxtState:values.robotsTxtState,indexingState:values.indexingState,pageFetchState:values.pageFetchState,
    issues,errors:issues.filter(issue=>issue.severity==='ERROR'),unknown,requested:true};
}
function selectedPaths(index,paths){
  if(!Array.isArray(paths)||paths.length<1||paths.length>GSC_MAX_INSPECT_PATHS)throw new RangeError(`Select 1 to ${GSC_MAX_INSPECT_PATHS} paths explicitly with --path.`);
  if(new Set(paths).size!==paths.length)throw new TypeError('Selected paths must be unique.');
  const origin='https://treeofsophia.com',byPath=pageLookup(index);
  return paths.map(path=>{
    if(typeof path!=='string'||!path.startsWith('/')||path.startsWith('//')||path.includes('?')||path.includes('#'))throw new TypeError('Each --path must be an exact canonical path from discovery.json.');
    const page=byPath.get(path);if(!page)throw new TypeError(`Selected path is not in discovery.json: ${path}`);
    const url=new URL(path,origin);if(url.origin!==origin||decodeURI(url.pathname)!==path||url.search||url.hash)throw new TypeError('Selected path must resolve canonically to treeofsophia.com.');
    return {path,url:url.href,pageIds:[{id:page.id,kind:page.kind,lang:page.lang}]};
  });
}
function isStopError(error){return error.kind!=='missing_token';}

export async function inspectSelectedUrls({index,paths,property=GSC_DEFAULT_PROPERTY,token,fetchImpl=globalThis.fetch}){
  validateDiscoveryIndex(index);validateGscProperty(property);
  const selected=selectedPaths(index,paths),checks=[];let requestCount=0,stopped=false;
  for(const selection of selected){
    if(stopped){checks.push(unknownRecord(selection,{kind:'not_requested_after_previous_error'},false));continue;}
    const result=await gscReadOnlyPost({token,url:ENDPOINT,fetchImpl,body:{inspectionUrl:selection.url,siteUrl:property}});
    if(result.error){
      checks.push(unknownRecord(selection,result.error,result.error.kind!=='missing_token'));if(isStopError(result.error))stopped=true;
      if(result.error.kind!=='missing_token')requestCount++;
      continue;
    }
    requestCount++;checks.push(projectResult(selection,result.payload));
  }
  return {schema:'tos.gsc.url-inspection.v1',property,indexRevision:index.revision??null,
    retrieval:{provider:'google_search_console_url_inspection_api',endpoint:ENDPOINT,requestCount,selectedPaths:selected.length,maxPathsPerRun:GSC_MAX_INSPECT_PATHS,
      inspectedGoogleIndexOnly:true,liveUrlTest:false,mobileUsabilityFieldDeprecated:true,perSiteOfficialQuota:{perDay:2000,perMinute:600}},checks};
}

function summary(report){
  const counts={};let errorCount=0,unknownCount=0;
  for(const check of report.checks){counts[check.status]=(counts[check.status]??0)+1;errorCount+=check.errors.length;if(check.status==='UNKNOWN'||check.unknown.length)unknownCount++;}
  const lines=['# Search Console URL inspection','',`Property: ${report.property}`,`Index revision: ${report.indexRevision??'unknown'}`,`Requests: ${report.retrieval.requestCount}/${report.retrieval.selectedPaths} selected paths (local limit ${report.retrieval.maxPathsPerRun})`,`Statuses: ${Object.entries(counts).map(([key,value])=>`${key} ${value}`).join(', ')||'none'}`,`Structured issues marked ERROR: ${errorCount}; checks with unknown fields: ${unknownCount}`,'','The API checks the version in Google’s index, not a live URL. Missing fields remain null/unknown.',''];
  return lines.join('\n');
}
export async function runDemandInspection({indexPath,outPath,paths,property=GSC_DEFAULT_PROPERTY,token,fetchImpl=globalThis.fetch}){
  const index=JSON.parse(await readFile(indexPath,'utf8'));validateDiscoveryIndex(index);selectedPaths(index,paths);validateGscProperty(property);
  const output=await createPrivateOutput(outPath);let keep=false;
  try{
    const report=await inspectSelectedUrls({index,paths,property,token,fetchImpl});
    await writePrivateFile(output,'url-inspection.json',JSON.stringify(report,null,2)+'\n');
    await writePrivateFile(output,'summary.md',summary(report));keep=true;
    return {outPath:output,selectedPaths:report.retrieval.selectedPaths,requestCount:report.retrieval.requestCount,unknown:report.checks.filter(x=>x.status==='UNKNOWN').length};
  }finally{if(!keep)await rm(output,{recursive:true,force:true});}
}
function parseArgs(args){
  const out={property:GSC_DEFAULT_PROPERTY,paths:[]};
  for(let i=0;i<args.length;i++){
    const arg=args[i];if(arg==='--help'||arg==='-h'){out.help=true;continue;}
    if(arg==='--path'){const value=args[++i];if(!value||value.startsWith('--'))throw new TypeError('--path needs an exact canonical discovery path.');out.paths.push(value);continue;}
    if(['--index','--out','--property'].includes(arg)){const value=args[++i];if(!value||value.startsWith('--'))throw new TypeError(`${arg} needs a value.`);if(arg==='--index')out.index=value;else if(arg==='--out')out.out=value;else out.property=value;continue;}
    throw new TypeError(`Unknown option ${arg}.`);
  }
  if(!out.help&&(!out.index||!out.out||!out.paths.length))throw new TypeError('Supply --index, --out and one or more explicit --path values.');return out;
}
function help(){return `Usage:\n  node ${basename(new URL(import.meta.url).pathname)} --index discovery.json --path /canonical/path/ [--path /another/] --out PRIVATE_DIR [--property PROPERTY]\n\nReads ${GSC_TOKEN_ENV} from the environment only. Checks at most ${GSC_MAX_INSPECT_PATHS} explicitly selected paths from discovery.json.\n`}
function safeError(error,token){const message=String(error?.message??'Unknown error.');return token?message.split(token).join('[redacted]'):message;}
async function main(){
  const args=parseArgs(process.argv.slice(2));
  if(args.help){process.stdout.write(help());return;}
  const result=await runDemandInspection({
    indexPath:args.index,outPath:args.out,paths:args.paths,property:args.property,token:process.env[GSC_TOKEN_ENV]
  });
  process.stdout.write(JSON.stringify({schema:'tos.gsc.url-inspection-run.v1',...result},null,2)+'\n');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main().catch(error=>{process.stderr.write(`demand-inspect: ${safeError(error,process.env[GSC_TOKEN_ENV])}\n`);process.exitCode=1;});
