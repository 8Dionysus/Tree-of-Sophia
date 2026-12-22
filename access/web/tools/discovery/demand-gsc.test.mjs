import {afterEach,test,vi} from 'vitest';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,stat,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fetchGscSearchAnalytics,gscReadOnlyPost,runGscDemand,validateGscRange,GSC_DEFAULT_PROPERTY} from './demand-gsc.mjs';

afterEach(()=>vi.unstubAllGlobals());
const row=(query,page='/read/en/zarathustra/')=>({keys:[query,page],clicks:1,impressions:10,ctr:.1,position:2});
function response(rows,status=200){return {ok:status>=200&&status<300,status,json:async()=>({rows})};}

test('validates calendar dates, ordering and a bounded inclusive period',()=>{
 assert.deepEqual(validateGscRange('2026-01-01','2026-01-31'),{startDate:'2026-01-01',endDate:'2026-01-31',days:31});
 assert.throws(()=>validateGscRange('2026-02-30','2026-03-01'),/calendar date/);
 assert.throws(()=>validateGscRange('2026-02-02','2026-02-01'),/before/);
 assert.throws(()=>validateGscRange('2026-01-01','2026-02-01'),/limited to 31/);
});

test('paginates Search Analytics at requested offsets for an explicitly selected domain property',async()=>{
 const calls=[];const pages=[response([row('Thus Spoke Zarathustra')]),response([])];
 const report=await fetchGscSearchAnalytics({property:'sc-domain:treeofsophia.com',token:'in-memory-token',startDate:'2026-01-01',endDate:'2026-01-31',fetchImpl:async(url,options)=>{calls.push({url,options});return pages.shift();},pageSize:1,maxRows:2});
 assert.equal(report.rows.length,1);assert.equal(report.retrieval.truncated,false);assert.equal(report.retrieval.sourceMayOmitRows,true);
 assert.equal(calls.length,2);assert.match(calls[0].url,/sc-domain%3Atreeofsophia.com/u);assert.equal(new URL(calls[0].url).host,'www.googleapis.com');
 assert.equal(calls[0].options.headers.authorization,'Bearer in-memory-token');assert.equal(calls[0].options.redirect,'error');
 assert.deepEqual(JSON.parse(calls[0].options.body),{startDate:'2026-01-01',endDate:'2026-01-31',dimensions:['query','page'],type:'web',dataState:'final',rowLimit:1,startRow:0});
 assert.equal(JSON.stringify(report).includes('in-memory-token'),false);
 assert.equal(JSON.stringify(report).includes('Thus Spoke Zarathustra'),true);
});

test('marks a client row-cap as truncated only when a continuation row exists',async()=>{
 let call=0;const report=await fetchGscSearchAnalytics({token:'token',startDate:'2026-01-01',endDate:'2026-01-01',maxRows:2,pageSize:2,fetchImpl:async(_url,options)=>{
   call++;const body=JSON.parse(options.body);if(body.startRow===0)return response([row('A'),row('B')]);return response([row('C')]);
 }});
 assert.equal(report.rows.length,2);assert.equal(report.retrieval.truncated,true);assert.equal(report.retrieval.requestCount,2);assert.equal(call,2);
});

test('rejects missing tokens, alternate properties, oversized periods and HTTP failures safely',async()=>{
 const options={startDate:'2026-01-01',endDate:'2026-01-31',fetchImpl:async()=>response([])};
 await assert.rejects(fetchGscSearchAnalytics({...options}),/GOOGLE_SEARCH_CONSOLE_ACCESS_TOKEN/);
 await assert.rejects(fetchGscSearchAnalytics({...options,token:'token',property:'https://elsewhere.invalid/'}),/Property must be/);
 await assert.rejects(fetchGscSearchAnalytics({...options,token:'token',endDate:'2026-03-01'}),/limited to 31/);
 await assert.rejects(fetchGscSearchAnalytics({...options,token:'private-token',fetchImpl:async()=>response([],403)}),/HTTP 403/);
});

test('shared read-only requester refuses non-Google endpoints and other properties before fetch',async()=>{
 let calls=0;const fetchImpl=async()=>{calls++;return response([])};
 const propertyResult=await gscReadOnlyPost({token:'token',url:'https://www.googleapis.com/webmasters/v3/sites/sc-domain%3Aexample.org/searchAnalytics/query',body:{},fetchImpl});
 const hostResult=await gscReadOnlyPost({token:'token',url:'https://example.org/v1/urlInspection/index:inspect',body:{siteUrl:GSC_DEFAULT_PROPERTY,inspectionUrl:'https://treeofsophia.com/'},fetchImpl});
 const siteResult=await gscReadOnlyPost({token:'token',url:'https://searchconsole.googleapis.com/v1/urlInspection/index:inspect',body:{siteUrl:'sc-domain:example.org',inspectionUrl:'https://treeofsophia.com/'},fetchImpl});
 assert.equal(propertyResult.error.kind,'invalid_endpoint');assert.equal(hostResult.error.kind,'invalid_endpoint');assert.equal(siteResult.error.kind,'invalid_endpoint');assert.equal(calls,0);
});

test('single local run exports privately, invokes demand CLI and never persists the token',async()=>{
 const root=await mkdtemp(join(tmpdir(),'tos-demand-gsc-'));
 try{
   const indexPath=join(root,'discovery.json'),outPath=join(root,'run');
   await writeFile(indexPath,JSON.stringify({schema:'tos.discovery.v1',revision:'test-revision',pages:[
     {id:'work.zarathustra',kind:'work',lang:'en',path:'/read/en/zarathustra/',title:'Thus Spoke Zarathustra',aliases:[],related:[]}
   ]}));
   const result=await runGscDemand({indexPath,outPath,startDate:'2026-01-01',endDate:'2026-01-31',token:'never-save-this-token',fetchImpl:async()=>response([row('Thus Spoke Zarathustra')])});
   const exportText=await readFile(result.exportPath,'utf8'),analysisText=await readFile(join(result.analysisPath,'analysis.json'),'utf8'),summary=await readFile(join(result.analysisPath,'summary.md'),'utf8');
   const dirStat=await stat(result.outPath),fileStat=await stat(result.exportPath),analysis=JSON.parse(analysisText);
   assert.equal(dirStat.mode&0o777,0o700);assert.equal(fileStat.mode&0o777,0o600);
   assert.equal(result.retrieval.property,GSC_DEFAULT_PROPERTY);assert.equal(analysis.retrieval.fetchedRows,1);
   assert.equal(analysis.observations[0].targetIds[0],'work.zarathustra');assert.match(summary,/may omit rows/u);
   assert.equal(`${exportText}${analysisText}${summary}`.includes('never-save-this-token'),false);
 }finally{await rm(root,{recursive:true,force:true});}
});
