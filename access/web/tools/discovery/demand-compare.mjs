#!/usr/bin/env node
import {createHash} from 'node:crypto';
import {readFile,rm} from 'node:fs/promises';
import {basename,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createPrivateOutput,writePrivateFile} from './demand-gsc.mjs';

const SEARCH_PROVIDERS=new Set(['search_console','bing','yandex']);
const SEARCH_MEASUREMENTS=new Set(['search_analytics','search_performance']);
const DEFAULT_ORIGIN='https://treeofsophia.com';
const MAX_TABLE_ROWS=200;
const hash=value=>createHash('sha256').update(value).digest('hex').slice(0,16);

function parsePeriod(period,label){
  const match=typeof period==='string'&&/^(\d{4}-\d{2}-\d{2})\.\.(\d{4}-\d{2}-\d{2})$/u.exec(period);
  if(!match)throw new TypeError(`${label} needs one YYYY-MM-DD..YYYY-MM-DD source period.`);
  const parse=(value)=>{const time=Date.parse(`${value}T00:00:00Z`);if(!Number.isFinite(time)||new Date(time).toISOString().slice(0,10)!==value)throw new TypeError(`${label} has an invalid calendar date.`);return time;};
  const start=parse(match[1]),end=parse(match[2]);if(end<start)throw new RangeError(`${label} period ends before it starts.`);
  return {startDate:match[1],endDate:match[2],days:Math.round((end-start)/86_400_000)+1};
}
function validateAnalysis(analysis,label){
  if(analysis?.schema!=='tos.demand.v1'||!Array.isArray(analysis.sources)||!Array.isArray(analysis.imports)||!Array.isArray(analysis.observations))throw new TypeError(`${label} is not a demand-cli analysis.`);
  if(analysis.imports.length!==1||analysis.sources.length>1)throw new TypeError(`${label} must contain exactly one provider import to avoid double counting.`);
  const imported=analysis.imports[0],source=analysis.sources[0],provider=source?.provider??imported?.provider;
  const measurement=source?.measurement??(provider==='search_console'?'search_analytics':'search_performance');
  if(!SEARCH_PROVIDERS.has(provider)||!SEARCH_MEASUREMENTS.has(measurement))throw new TypeError(`${label} must contain one search provider, not Trends or a non-search measurement.`);
  if(imported.provider!==provider||source&&source.measurement!==measurement)throw new TypeError(`${label} import metadata disagrees with its observations.`);
  const origin=new URL(analysis.origin??DEFAULT_ORIGIN);
  if(origin.protocol!=='https:'||origin.host!=='treeofsophia.com'||origin.username||origin.password)throw new TypeError(`${label} must use the canonical HTTPS ToS origin.`);
  const periodString=source?.period??imported.period,period=parsePeriod(periodString,label);
  if(imported.period!==periodString||analysis.observations.some(row=>row.provider!==provider||row.measurement!==measurement||row.period!==periodString))throw new TypeError(`${label} contains mixed providers, measurements or periods.`);
  return {provider,measurement,period,periodString};
}
function publicPath(value,origin){
  if(typeof value!=='string'||!value)return null;
  try{
    const base=new URL(origin),url=new URL(value,base);
    if(url.origin!==base.origin||url.username||url.password)return null;
    let pathname=decodeURI(url.pathname).replace(/\/{2,}/gu,'/');
    if(!pathname.startsWith('/'))return null;if(!pathname.endsWith('/'))pathname+='/';return pathname;
  }catch{return null;}
}
function targetIds(row){return [...new Set((Array.isArray(row.targetIds)?row.targetIds:[]).filter(x=>typeof x==='string'&&x))].sort();}
function exactPathIds(row,path){
  if(!path||!Array.isArray(row.matches))return [];
  return [...new Set(row.matches.filter(m=>typeof m?.id==='string'&&Array.isArray(m.pages)&&m.pages.some(p=>p.path===path)).map(m=>m.id))].sort();
}
function addMetric(group,row,key){
  const value=row[key];if(typeof value==='number'&&Number.isFinite(value)&&value>=0){group[key].sum+=value;group[key].available++;}else group[key].missing++;
}
function metric(value){return typeof value==='number'&&Number.isFinite(value)&&value>=0;}
function newBucket(){return {rows:0,clicks:{sum:0,available:0,missing:0},impressions:{sum:0,available:0,missing:0},pairedClicks:0,pairedImpressions:0,pairedRows:0,targetIds:new Set(),pathTargetIds:new Set(),sourceRefs:new Set()};}
function addObservation(buckets,row,origin,invalid){
  const path=publicPath(row.page,origin),fingerprint=typeof row.queryFingerprint==='string'&&/^[a-f0-9]{64}$/iu.test(row.queryFingerprint)?row.queryFingerprint.toLowerCase():null;
  if(row.page&&!path)invalid.count++;
  if(!path&&!fingerprint){invalid.unkeyed++;return;}
  const key=`${fingerprint??'no-query'}\0${path??'no-path'}`;
  if(!buckets.has(key))buckets.set(key,{key,fingerprint,path,...newBucket()});
  const group=buckets.get(key);group.rows++;addMetric(group,row,'clicks');addMetric(group,row,'impressions');
  if(metric(row.clicks)&&metric(row.impressions)){group.pairedClicks+=row.clicks;group.pairedImpressions+=row.impressions;group.pairedRows++;}
  for(const id of targetIds(row))group.targetIds.add(id);
  for(const id of exactPathIds(row,path))group.pathTargetIds.add(id);
  if(typeof row.sourceRef==='string'&&/^(?:search_console|bing|yandex):\d+#row:\d+$/u.test(row.sourceRef))group.sourceRefs.add(row.sourceRef);
}
function sideSummary(group){
  if(!group)return {present:false,rows:0,clicks:null,clicksMissingRows:0,impressions:null,impressionsMissingRows:0,ctr:null,ctrRows:0,targetIds:[],pathTargetIds:[],sourceRefs:[]};
  const clicks=group.clicks.available?group.clicks.sum:null,impressions=group.impressions.available?group.impressions.sum:null;
  return {present:true,rows:group.rows,clicks,clicksMissingRows:group.clicks.missing,impressions,impressionsMissingRows:group.impressions.missing,
    ctr:group.pairedRows&&group.pairedImpressions>0?group.pairedClicks/group.pairedImpressions:null,ctrRows:group.pairedRows,
    targetIds:[...group.targetIds].sort(),pathTargetIds:[...group.pathTargetIds].sort(),sourceRefs:[...group.sourceRefs].sort()};
}
function delta(before,after,key){return before[key]!==null&&after[key]!==null?after[key]-before[key]:null;}
function differs(a,b){return a!==b;}
function metricsChanged(before,after){return ['clicks','impressions'].some(key=>differs(before[key],after[key]))||before.rows!==after.rows;}
function summarizeRows(rows){
  const aggregate={rows:0,clicks:{sum:0,available:0,missing:0},impressions:{sum:0,available:0,missing:0},pairedClicks:0,pairedImpressions:0,pairedRows:0};
  for(const row of rows){aggregate.rows++;addMetric(aggregate,row,'clicks');addMetric(aggregate,row,'impressions');if(metric(row.clicks)&&metric(row.impressions)){aggregate.pairedClicks+=row.clicks;aggregate.pairedImpressions+=row.impressions;aggregate.pairedRows++;}}
  const side=sideSummary({...aggregate,targetIds:new Set(),pathTargetIds:new Set(),sourceRefs:new Set()});
  return side;
}
function candidateChanges(key,before,after,beforePaths,afterPaths,beforeEntityPaths,afterEntityPaths){
  const old=sideSummary(before),now=sideSummary(after),changes=[];
  if(!before&&after){
    const earlier=after.fingerprint?beforePaths.byFingerprint.get(after.fingerprint):null;
    changes.push(after.path&&earlier?.size&&!earlier.has(after.path)?'new_url':after.path&&!after.fingerprint&&!beforePaths.all.has(after.path)?'new_url':'new_result');
    if([...after.pathTargetIds].some(id=>beforeEntityPaths.get(id)?.size&&!beforeEntityPaths.get(id).has(after.path)))changes.push('url_changed_for_entity');
  }else if(before&&!after){
    const later=before.fingerprint?afterPaths.byFingerprint.get(before.fingerprint):null;
    changes.push(before.path&&later?.size&&!later.has(before.path)?'removed_url':before.path&&!before.fingerprint&&!afterPaths.all.has(before.path)?'removed_url':'removed_result');
    if([...before.pathTargetIds].some(id=>afterEntityPaths.get(id)?.size&&!afterEntityPaths.get(id).has(before.path)))changes.push('url_changed_for_entity');
  }else if(before&&after){
    if(JSON.stringify(old.targetIds)!==JSON.stringify(now.targetIds)||JSON.stringify(old.pathTargetIds)!==JSON.stringify(now.pathTargetIds))changes.push('changed_entity_mapping');
    if(metricsChanged(old,now))changes.push('changed_metrics');
  }
  if(!changes.length)return null;
  const d={clicks:delta(old,now,'clicks'),impressions:delta(old,now,'impressions'),ctr:delta(old,now,'ctr')};
  return {candidateId:`candidate-${hash(key)}`,changes,path:(after??before).path,targetIds:{before:old.targetIds,after:now.targetIds},pathTargetIds:{before:old.pathTargetIds,after:now.pathTargetIds},sourceRefs:{before:old.sourceRefs,after:now.sourceRefs},before:old,after:now,delta:d};
}
function pathSets(groups){
  const byFingerprint=new Map(),all=new Set();
  for(const group of groups.values())if(group.path){all.add(group.path);if(group.fingerprint){if(!byFingerprint.has(group.fingerprint))byFingerprint.set(group.fingerprint,new Set());byFingerprint.get(group.fingerprint).add(group.path);}}
  return {byFingerprint,all};
}
function entityPathSets(groups){
  const out=new Map();
  for(const group of groups.values())if(group.path)for(const id of group.pathTargetIds){if(!out.has(id))out.set(id,new Set());out.get(id).add(group.path);}
  return out;
}

export function compareDemandAnalyses(beforeAnalysis,afterAnalysis,{maxCandidates=MAX_TABLE_ROWS}={}){
  const beforeMeta=validateAnalysis(beforeAnalysis,'--before'),afterMeta=validateAnalysis(afterAnalysis,'--after');
  if(beforeMeta.provider!==afterMeta.provider||beforeMeta.measurement!==afterMeta.measurement)throw new TypeError('Both analyses must use the same search provider and measurement.');
  if(beforeMeta.period.days!==afterMeta.period.days)throw new RangeError('Comparison windows must have equal inclusive lengths.');
  if(beforeMeta.period.endDate>=afterMeta.period.startDate)throw new RangeError('The before window must end before the after window starts.');
  if(!Number.isInteger(maxCandidates)||maxCandidates<1||maxCandidates>1000)throw new RangeError('maxCandidates must be from 1 to 1000.');
  const origin=beforeAnalysis.origin??DEFAULT_ORIGIN;if(origin!==(afterAnalysis.origin??DEFAULT_ORIGIN))throw new TypeError('Analyses use different public origins.');
  const beforeGroups=new Map(),afterGroups=new Map(),invalidBefore={count:0,unkeyed:0},invalidAfter={count:0,unkeyed:0};
  for(const row of beforeAnalysis.observations)addObservation(beforeGroups,row,origin,invalidBefore);
  for(const row of afterAnalysis.observations)addObservation(afterGroups,row,origin,invalidAfter);
  const beforePaths=pathSets(beforeGroups),afterPaths=pathSets(afterGroups),beforeEntityPaths=entityPathSets(beforeGroups),afterEntityPaths=entityPathSets(afterGroups),keys=new Set([...beforeGroups.keys(),...afterGroups.keys()]);
  const candidates=[];const counts=Object.create(null);
  for(const key of keys){
    const candidate=candidateChanges(key,beforeGroups.get(key),afterGroups.get(key),beforePaths,afterPaths,beforeEntityPaths,afterEntityPaths);if(!candidate)continue;
    for(const change of candidate.changes)counts[change]=(counts[change]??0)+1;
    candidates.push(candidate);
  }
  candidates.sort((a,b)=>Math.max(b.before.impressions??0,b.after.impressions??0)-Math.max(a.before.impressions??0,a.after.impressions??0)||a.candidateId.localeCompare(b.candidateId));
  const beforeTotals=summarizeRows(beforeAnalysis.observations),afterTotals=summarizeRows(afterAnalysis.observations);
  const totalsDelta={clicks:delta(beforeTotals,afterTotals,'clicks'),impressions:delta(beforeTotals,afterTotals,'impressions'),ctr:delta(beforeTotals,afterTotals,'ctr')};
  return {schema:'tos.demand.comparison.v1',provider:beforeMeta.provider,measurement:beforeMeta.measurement,
    before:{period:beforeMeta.periodString,indexRevision:beforeAnalysis.indexRevision??null,...beforeTotals},
    after:{period:afterMeta.periodString,indexRevision:afterAnalysis.indexRevision??null,...afterTotals},
    indexRevisionChanged:(beforeAnalysis.indexRevision??null)!==(afterAnalysis.indexRevision??null),delta:totalsDelta,
    invalidPageRows:{before:invalidBefore.count,after:invalidAfter.count},unkeyedRows:{before:invalidBefore.unkeyed,after:invalidAfter.unkeyed},
    candidateCount:candidates.length,candidateKinds:counts,candidates:candidates.slice(0,maxCandidates),candidatesOmitted:Math.max(0,candidates.length-maxCandidates),
    limits:['Only one search provider and one import are compared per window.','Totals sum available search rows; missing metrics remain null and missing-row counts are explicit.','CTR is calculated only from rows with both clicks and impressions and may be partial.','A new or removed URL is an observed query-to-path change, not proof of a changed search snippet or rank.','Search Console, Trends and service events are never combined as traffic.','No raw query text is included; table IDs are opaque hashes of grouped rows.']};
}

function reportMarkdown(report){
  const cell=value=>String(value).replace(/\|/gu,'\\|').replace(/[\r\n]+/gu,' ').trim();
  const lines=['# Search demand window comparison','',`Provider: ${report.provider} (${report.measurement})`,`Before: ${report.before.period} — ${report.before.rows} rows`,`After: ${report.after.period} — ${report.after.rows} rows`,`Index revision changed: ${report.indexRevisionChanged?'yes':'no'}`,'',`Clicks: ${report.before.clicks??'null'} → ${report.after.clicks??'null'} (Δ ${report.delta.clicks??'null'}); missing rows ${report.before.clicksMissingRows}/${report.before.rows} → ${report.after.clicksMissingRows}/${report.after.rows}.`,`Impressions: ${report.before.impressions??'null'} → ${report.after.impressions??'null'} (Δ ${report.delta.impressions??'null'}); missing rows ${report.before.impressionsMissingRows}/${report.before.rows} → ${report.after.impressionsMissingRows}/${report.after.rows}.`,`CTR from paired rows: ${report.before.ctr===null?'null':(report.before.ctr*100).toFixed(2)+'%'} (${report.before.ctrRows}/${report.before.rows}) → ${report.after.ctr===null?'null':(report.after.ctr*100).toFixed(2)+'%'} (${report.after.ctrRows}/${report.after.rows}); Δ ${report.delta.ctr===null?'null':(report.delta.ctr*100).toFixed(2)+' pp'}.`,'',`Candidate groups: ${report.candidateCount}; included: ${report.candidates.length}; omitted from table: ${report.candidatesOmitted}.`,'','| Change | Path | Target IDs before → after | Exact path IDs before → after | Source rows before → after | Clicks before → after | Impressions before → after |','|---|---|---|---|---|---:|---:|'];
  for(const c of report.candidates){
    const path=cell(c.path??'(no path)'),ids=cell(`${c.targetIds.before.join(',')||'∅'} → ${c.targetIds.after.join(',')||'∅'}`),pathIds=cell(`${c.pathTargetIds.before.join(',')||'∅'} → ${c.pathTargetIds.after.join(',')||'∅'}`),refs=cell(`${c.sourceRefs.before.join(',')||'∅'} → ${c.sourceRefs.after.join(',')||'∅'}`);
    lines.push(`| ${cell(c.changes.join(', '))} | ${path} | ${ids} | ${pathIds} | ${refs} | ${c.before.clicks??'null'} → ${c.after.clicks??'null'} | ${c.before.impressions??'null'} → ${c.after.impressions??'null'} |`);
  }
  lines.push('','No raw query text is included. This report detects observed query/path and entity mapping changes plus metric changes; it cannot compare search snippets or establish ranking causality.','');return lines.join('\n');
}
export async function runDemandComparison({beforePath,afterPath,outPath}){
  const [beforeBytes,afterBytes]=await Promise.all([readFile(beforePath),readFile(afterPath)]);
  const report=compareDemandAnalyses(JSON.parse(beforeBytes),JSON.parse(afterBytes));
  const output=await createPrivateOutput(outPath);let keep=false;
  try{
    report.inputs={beforeSha256:createHash('sha256').update(beforeBytes).digest('hex'),afterSha256:createHash('sha256').update(afterBytes).digest('hex')};
    await writePrivateFile(output,'comparison.json',JSON.stringify(report,null,2)+'\n');
    await writePrivateFile(output,'summary.md',reportMarkdown(report));keep=true;
    return {outPath:output,provider:report.provider,candidateCount:report.candidateCount,candidatesOmitted:report.candidatesOmitted};
  }finally{if(!keep)await rm(output,{recursive:true,force:true});}
}
function parseArgs(args){
  const out={};for(let i=0;i<args.length;i++){
    const arg=args[i];if(arg==='--help'||arg==='-h'){out.help=true;continue;}
    if(['--before','--after','--out'].includes(arg)){const value=args[++i];if(!value||value.startsWith('--'))throw new TypeError(`${arg} needs a value.`);out[arg.slice(2)]=value;continue;}
    throw new TypeError(`Unknown option ${arg}.`);
  }
  if(!out.help&&(!out.before||!out.after||!out.out))throw new TypeError('Supply --before, --after and --out.');return out;
}
function help(){return `Usage:\n  node ${basename(new URL(import.meta.url).pathname)} --before BEFORE_ANALYSIS.json --after AFTER_ANALYSIS.json --out PRIVATE_DIR\n\nCompare two demand-cli outputs from one search provider and equal, non-overlapping windows. The report has no raw queries.\n`}
async function main(){const args=parseArgs(process.argv.slice(2));if(args.help){process.stdout.write(help());return;}process.stdout.write(JSON.stringify(await runDemandComparison({beforePath:args.before,afterPath:args.after,outPath:args.out}),null,2)+'\n');}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main().catch(error=>{process.stderr.write(`demand-compare: ${error.message}\n`);process.exitCode=1;});
