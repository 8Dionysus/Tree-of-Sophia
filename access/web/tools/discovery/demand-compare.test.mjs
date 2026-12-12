import {test} from 'vitest';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,stat,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {compareDemandAnalyses,runDemandComparison} from './demand-compare.mjs';

const hash=char=>char.repeat(64);
const route=(path,id='work.zarathustra')=>({id,kind:'work',lang:'en',path,alias:'Title'});
function observation({period,fp=hash('a'),path='/read/en/zarathustra/',id='work.zarathustra',clicks=4,impressions=20,query='PRIVATE RAW SEARCH TERM'}){
 return {provider:'search_console',measurement:'search_analytics',period,query,queryFingerprint:fp,page:`https://treeofsophia.com${path}`,
  sourceRef:'search_console:1#row:2',clicks,impressions,targetIds:id?[id]:[],matches:id?[{id,pages:[route(path,id)]}]:[]};
}
function analysis(period,observations,{provider='search_console',measurement='search_analytics',revision='rev1'}={}){
 return {schema:'tos.demand.v1',origin:'https://treeofsophia.com',indexRevision:revision,
  sources:observations.length?[{provider,measurement,period,records:observations.length}]:[],
  imports:[{id:'source:1',provider,format:provider==='search_console'?'search-json':'csv',period,records:observations.length}],observations};
}

test('compares equal search windows by query fingerprint, real path and stable ID without raw queries',()=>{
 const beforePeriod='2026-01-01..2026-01-07',afterPeriod='2026-01-08..2026-01-14';
 const before=analysis(beforePeriod,[observation({period:beforePeriod})]);
 const after=analysis(afterPeriod,[observation({period:afterPeriod,path:'/read/en/zarathustra-new/',clicks:8,impressions:40})],{revision:'rev2'});
 const report=compareDemandAnalyses(before,after);
 assert.equal(report.provider,'search_console');assert.equal(report.before.clicks,4);assert.equal(report.after.clicks,8);assert.equal(report.delta.clicks,4);
 assert.equal(report.before.ctr,.2);assert.equal(report.after.ctr,.2);assert.equal(report.indexRevisionChanged,true);
 assert.ok(report.candidateKinds.new_url>=1);assert.ok(report.candidateKinds.removed_url>=1);assert.ok(report.candidateKinds.url_changed_for_entity>=1);
 assert.ok(report.candidates.every(row=>row.path.startsWith('/')));
 assert.ok(report.candidates.some(row=>row.sourceRefs.before.includes('search_console:1#row:2')));
 assert.equal(JSON.stringify(report).includes('PRIVATE RAW SEARCH TERM'),false);
});

test('keeps absent metrics null, counts missing rows and calculates CTR only from paired available values',()=>{
 const p1='2026-02-01..2026-02-07',p2='2026-02-08..2026-02-14';
 const before=analysis(p1,[observation({period:p1,clicks:null,impressions:10})]);
 const after=analysis(p2,[observation({period:p2,clicks:2,impressions:null})]);
 const report=compareDemandAnalyses(before,after);
 assert.equal(report.before.clicks,null);assert.equal(report.before.clicksMissingRows,1);assert.equal(report.before.impressions,10);
 assert.equal(report.before.ctr,null);assert.equal(report.before.ctrRows,0);assert.equal(report.after.impressions,null);
 assert.equal(report.delta.clicks,null);assert.equal(report.delta.ctr,null);
});

test('handles an empty provider window as null metrics instead of invented zero traffic',()=>{
 const p1='2026-02-15..2026-02-21',p2='2026-02-22..2026-02-28';
 const report=compareDemandAnalyses(analysis(p1,[]),analysis(p2,[observation({period:p2})]));
 assert.equal(report.before.rows,0);assert.equal(report.before.clicks,null);assert.equal(report.before.impressions,null);
 assert.equal(report.delta.clicks,null);assert.equal(report.candidateCount,1);
});

test('rejects Trends, service events, mixed providers and non-comparable windows',()=>{
 const p1='2026-03-01..2026-03-07',p2='2026-03-08..2026-03-14';
 const before=analysis(p1,[observation({period:p1})]),after=analysis(p2,[observation({period:p2})]);
 assert.throws(()=>compareDemandAnalyses(analysis(p1,[],{provider:'trends',measurement:'google_trends_relative'}),after),/one search provider/);
 assert.throws(()=>compareDemandAnalyses(analysis(p1,[],{provider:'bing',measurement:'search_performance'}),after),/same search provider/);
 assert.throws(()=>compareDemandAnalyses(before,analysis('2026-03-08..2026-03-15',[observation({period:'2026-03-08..2026-03-15'})])),/equal inclusive lengths/);
 assert.throws(()=>compareDemandAnalyses(before,analysis('2026-03-07..2026-03-13',[observation({period:'2026-03-07..2026-03-13'})])),/end before/);
 assert.throws(()=>compareDemandAnalyses(before,{...after,sources:[{...after.sources[0],measurement:'site_events'}]}),/one search provider/);
});

test('writes the comparison as a private query-free report',async()=>{
 const root=await mkdtemp(join(tmpdir(),'tos-demand-compare-'));
 try{
  const beforePath=join(root,'before.json'),afterPath=join(root,'after.json'),outPath=join(root,'comparison');
  const p1='2026-04-01..2026-04-07',p2='2026-04-08..2026-04-14';
  await writeFile(beforePath,JSON.stringify(analysis(p1,[observation({period:p1})])));
  await writeFile(afterPath,JSON.stringify(analysis(p2,[observation({period:p2,clicks:6})])));
  const result=await runDemandComparison({beforePath,afterPath,outPath});
  const output=await readFile(join(result.outPath,'comparison.json'),'utf8'),summary=await readFile(join(result.outPath,'summary.md'),'utf8');
  assert.equal((await stat(result.outPath)).mode&0o777,0o700);assert.equal((await stat(join(result.outPath,'comparison.json'))).mode&0o777,0o600);
  assert.equal(`${output}${summary}`.includes('PRIVATE RAW SEARCH TERM'),false);assert.match(summary,/Candidate groups/u);
 }finally{await rm(root,{recursive:true,force:true});}
});
