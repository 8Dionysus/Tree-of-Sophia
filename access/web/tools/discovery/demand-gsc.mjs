#!/usr/bin/env node
import {chmod,mkdir,readFile,realpath,rename,rm,writeFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {basename,dirname,join,relative,isAbsolute,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {validateDiscoveryIndex} from './demand-core.mjs';

export const GSC_TOKEN_ENV='GOOGLE_SEARCH_CONSOLE_ACCESS_TOKEN';
export const GSC_DEFAULT_PROPERTY='sc-domain:treeofsophia.com';
export const GSC_MAX_DAYS=31;
export const GSC_MAX_ROWS=50_000;
export const GSC_PAGE_SIZE=25_000;
export const GSC_MAX_INSPECT_PATHS=10;
const ALLOWED_PROPERTIES=new Set([GSC_DEFAULT_PROPERTY,'https://treeofsophia.com/']);
const REPO_ROOT=resolve(fileURLToPath(new URL('../../../../',import.meta.url)));
const DEMAND_CLI=fileURLToPath(new URL('./demand-cli.mjs',import.meta.url));
const API_ROOT='https://www.googleapis.com/webmasters/v3/sites/';

function dayNumber(value,label){
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/u.test(value))throw new TypeError(`${label} must be YYYY-MM-DD.`);
  const parsed=Date.parse(`${value}T00:00:00Z`);
  if(!Number.isFinite(parsed)||new Date(parsed).toISOString().slice(0,10)!==value)throw new TypeError(`${label} is not a calendar date.`);
  return parsed;
}
export function validateGscRange(startDate,endDate){
  const start=dayNumber(startDate,'--start'),end=dayNumber(endDate,'--end');
  if(end<start)throw new RangeError('--end must not be before --start.');
  const days=Math.round((end-start)/86_400_000)+1;
  if(days>GSC_MAX_DAYS)throw new RangeError(`Date window is limited to ${GSC_MAX_DAYS} inclusive days.`);
  return {startDate,endDate,days};
}
export function validateGscProperty(property){
  if(!ALLOWED_PROPERTIES.has(property))throw new TypeError('Property must be sc-domain:treeofsophia.com or https://treeofsophia.com/.');
  return property;
}
function validateLimit(value,label,max){
  if(!Number.isInteger(value)||value<1||value>max)throw new RangeError(`${label} must be an integer from 1 to ${max}.`);
  return value;
}
function apiUrl(property){return `${API_ROOT}${encodeURIComponent(property)}/searchAnalytics/query`;}

export async function gscReadOnlyPost({token,url,body,fetchImpl=globalThis.fetch}){
  const accessToken=typeof token==='string'?token.trim():'';
  if(!accessToken)return {error:{kind:'missing_token'}};
  if(typeof fetchImpl!=='function')return {error:{kind:'fetch_unavailable'}};
  let endpoint;try{endpoint=new URL(url);}catch{return {error:{kind:'invalid_endpoint'}};}
  let analyticsProperty=null;try{const match=/^\/webmasters\/v3\/sites\/([^/]+)\/searchAnalytics\/query$/u.exec(endpoint.pathname);if(match)analyticsProperty=decodeURIComponent(match[1]);}catch{}
  const analytics=endpoint.origin==='https://www.googleapis.com'&&ALLOWED_PROPERTIES.has(analyticsProperty);
  const inspection=endpoint.origin==='https://searchconsole.googleapis.com'&&endpoint.pathname==='/v1/urlInspection/index:inspect'&&ALLOWED_PROPERTIES.has(body?.siteUrl)&&(()=>{try{const target=new URL(body.inspectionUrl);return target.origin==='https://treeofsophia.com'&&!target.username&&!target.password;}catch{return false;}})();
  const allowed=endpoint.protocol==='https:'&&!endpoint.username&&!endpoint.password&&!endpoint.search&&!endpoint.hash&&(analytics||inspection);
  if(!allowed)return {error:{kind:'invalid_endpoint'}};
  let response;
  try{
    response=await fetchImpl(endpoint.href,{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(30_000),
      headers:{authorization:`Bearer ${accessToken}`,'content-type':'application/json'},body:JSON.stringify(body)
    });
  }catch(error){return {error:{kind:error?.name==='TimeoutError'?'timeout':'network_error'}};}
  if(!response?.ok)return {error:{kind:'http_error',status:Number.isInteger(response?.status)?response.status:null}};
  try{return {payload:await response.json()};}catch{return {error:{kind:'invalid_json'}};}
}

async function requestPage({fetchImpl,url,token,startDate,endDate,startRow,rowLimit}){
  const result=await gscReadOnlyPost({fetchImpl,url,token,body:{startDate,endDate,dimensions:['query','page'],type:'web',dataState:'final',rowLimit,startRow}});
  if(result.error)throw new Error(`Search Console request failed (${result.error.status?`HTTP ${result.error.status}`:result.error.kind}).`);
  const payload=result.payload;
  if(payload?.rows!==undefined&&!Array.isArray(payload.rows))throw new TypeError('Search Console response rows must be an array.');
  const rows=payload?.rows??[];
  if(rows.length>rowLimit)throw new RangeError('Search Console returned more rows than requested.');
  return rows;
}

export async function fetchGscSearchAnalytics({token,property=GSC_DEFAULT_PROPERTY,startDate,endDate,fetchImpl=globalThis.fetch,maxRows=GSC_MAX_ROWS,pageSize=GSC_PAGE_SIZE}){
  validateGscProperty(property);const range=validateGscRange(startDate,endDate);
  validateLimit(maxRows,'maxRows',GSC_MAX_ROWS);validateLimit(pageSize,'pageSize',GSC_PAGE_SIZE);
  const accessToken=typeof token==='string'?token.trim():'';
  if(!accessToken)throw new TypeError(`Set ${GSC_TOKEN_ENV} to an existing OAuth access token.`);
  if(typeof fetchImpl!=='function')throw new TypeError('Fetch is unavailable in this Node runtime.');
  const url=apiUrl(property),rows=[];let requestCount=0,truncated=false;
  while(rows.length<maxRows){
    const rowLimit=Math.min(pageSize,maxRows-rows.length);
    const page=await requestPage({fetchImpl,url,token:accessToken,startDate,endDate,startRow:rows.length,rowLimit});requestCount++;
    rows.push(...page);
    if(page.length<rowLimit)break;
    if(rows.length>=maxRows){
      const continuation=await requestPage({fetchImpl,url,token:accessToken,startDate,endDate,startRow:rows.length,rowLimit:1});requestCount++;
      truncated=continuation.length>0;break;
    }
  }
  return {
    schema:'tos.gsc.search-analytics.v1',dimensions:['query','page'],rows,
    retrieval:{provider:'google_search_console_api',property,startDate,endDate,days:range.days,dataState:'final',
      pageSize,maxRows,fetchedRows:rows.length,requestCount,truncated,sourceMayOmitRows:true,
      sourceLimitNote:'Search Console does not guarantee all rows and may return only top rows.'}
  };
}

function inside(child,parent){const rel=relative(parent,child);return rel===''||(!rel.startsWith(`..${process.platform==='win32'?'\\':'/'}`)&&rel!=='..'&&!isAbsolute(rel));}
function digestlessChildEnv(){const env={...process.env};delete env[GSC_TOKEN_ENV];return env;}
export async function writePrivateFile(directory,name,data){
  const final=join(directory,name),temp=`${final}.tmp`;
  await writeFile(temp,data,{mode:0o600,flag:'wx'});await chmod(temp,0o600);await rename(temp,final);return final;
}
export async function createPrivateOutput(path){
  const requested=resolve(path);await mkdir(dirname(requested),{recursive:true});
  const parent=await realpath(dirname(requested)),effective=join(parent,basename(requested));
  if(inside(effective,REPO_ROOT))throw new Error('Private output must be outside the Git checkout.');
  try{await realpath(effective);throw new Error('Output directory already exists. Choose a new private directory.');}
  catch(error){if(error.code!=='ENOENT')throw error;}
  await mkdir(effective,{mode:0o700});await chmod(effective,0o700);return effective;
}
function appendRetrievalSummary(summary,retrieval){
  return `${summary.trimEnd()}\n\n## Search Console API retrieval\n\n- Property: ${retrieval.property}; finalized data; ${retrieval.startDate}..${retrieval.endDate} (${retrieval.days} days).\n- Fetched ${retrieval.fetchedRows} rows in ${retrieval.requestCount} requests; client truncated: ${retrieval.truncated?'yes':'no'}.\n- Search Console may omit rows even when client truncated is no.\n`;
}

export async function runGscDemand({indexPath,outPath,startDate,endDate,property=GSC_DEFAULT_PROPERTY,token,fetchImpl=globalThis.fetch,maxRows=GSC_MAX_ROWS,pageSize=GSC_PAGE_SIZE}){
  validateGscProperty(property);validateGscRange(startDate,endDate);
  const indexFile=resolve(indexPath),indexBytes=await readFile(indexFile),index=JSON.parse(indexBytes);validateDiscoveryIndex(index);
  const output=await createPrivateOutput(outPath);let keepOutput=false;
  try{
    const report=await fetchGscSearchAnalytics({token,property,startDate,endDate,fetchImpl,maxRows,pageSize});
    const exportPath=await writePrivateFile(output,'search-analytics.json',JSON.stringify(report,null,2)+'\n');
    const analysisPath=join(output,'analysis');
    const period=`${startDate}..${endDate}`;
    const child=spawnSync(process.execPath,[DEMAND_CLI,'--index',indexFile,'--out',analysisPath,'--input','search_console','search-json',period,exportPath,'--origin','https://treeofsophia.com','--dimensions','query,page'],{
      cwd:REPO_ROOT,encoding:'utf8',env:digestlessChildEnv(),maxBuffer:8*1024*1024
    });
    if(child.error)throw new Error('The existing demand CLI could not be started.');
    if(child.status!==0)throw new Error(`The existing demand CLI failed (exit ${child.status??'unknown'}).`);
    const analysisFile=join(analysisPath,'analysis.json'),summaryFile=join(analysisPath,'summary.md');
    const analysis=JSON.parse(await readFile(analysisFile,'utf8'));analysis.retrieval=report.retrieval;
    await writeFile(analysisFile,JSON.stringify(analysis,null,2)+'\n',{mode:0o600});await chmod(analysisFile,0o600);
    const summary=await readFile(summaryFile,'utf8');await writeFile(summaryFile,appendRetrievalSummary(summary,report.retrieval),{mode:0o600});await chmod(summaryFile,0o600);
    keepOutput=true;
    return {outPath:output,exportPath,analysisPath,retrieval:report.retrieval,analysisRun:JSON.parse(child.stdout)};
  }finally{if(!keepOutput)await rm(output,{recursive:true,force:true});}
}

function parseArgs(args){
  const out={property:GSC_DEFAULT_PROPERTY,maxRows:GSC_MAX_ROWS};
  for(let i=0;i<args.length;i++){
    const arg=args[i];if(arg==='--help'||arg==='-h'){out.help=true;continue;}
    if(['--index','--out','--start','--end','--property','--max-rows'].includes(arg)){
      const value=args[++i];if(!value||value.startsWith('--'))throw new TypeError(`${arg} needs a value.`);
      if(arg==='--index')out.index=value;else if(arg==='--out')out.out=value;else if(arg==='--start')out.startDate=value;
      else if(arg==='--end')out.endDate=value;else if(arg==='--property')out.property=value;else out.maxRows=Number(value);continue;
    }
    throw new TypeError(`Unknown option ${arg}.`);
  }
  if(!out.help&&(!out.index||!out.out||!out.startDate||!out.endDate))throw new TypeError('Supply --index, --out, --start and --end.');
  return out;
}
function help(){return `Usage:\n  ${basename(fileURLToPath(import.meta.url))} --index discovery.json --out PRIVATE_DIR --start YYYY-MM-DD --end YYYY-MM-DD [--property PROPERTY] [--max-rows N]\n\nReads ${GSC_TOKEN_ENV} from the environment only.\nOnly treeofsophia.com properties are accepted; the date window is at most ${GSC_MAX_DAYS} days and max rows at most ${GSC_MAX_ROWS}.\nFetches Search Console Search Analytics and runs the existing demand CLI.\n`}
function safeError(error,token){const message=String(error?.message??'Unknown error.');return token?message.split(token).join('[redacted]'):message;}
async function main(){
  const args=parseArgs(process.argv.slice(2));if(args.help){process.stdout.write(help());return;}
  const token=process.env[GSC_TOKEN_ENV];
  const result=await runGscDemand({indexPath:args.index,outPath:args.out,startDate:args.startDate,endDate:args.endDate,property:args.property,maxRows:args.maxRows,token});
  process.stdout.write(JSON.stringify({schema:'tos.gsc.demand-run.v1',outPath:result.outPath,analysisPath:result.analysisPath,retrieval:result.retrieval,analysisRun:result.analysisRun},null,2)+'\n');
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  main().catch(error=>{process.stderr.write(`demand-gsc: ${safeError(error,process.env[GSC_TOKEN_ENV])}\n`);process.exitCode=1;});
}
