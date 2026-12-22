import {test} from 'vitest';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,stat,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {inspectSelectedUrls,runDemandInspection} from './demand-inspect.mjs';
import {GSC_DEFAULT_PROPERTY,GSC_MAX_INSPECT_PATHS,GSC_TOKEN_ENV} from './demand-gsc.mjs';

const paths=['/read/en/zarathustra/','/read/ru/zarathustra/'];
const index={schema:'tos.discovery.v1',revision:'fixture-revision',pages:paths.map((path,i)=>({id:`work.zarathustra.${i}`,kind:'work',lang:i?'ru':'en',path,title:'Zarathustra',aliases:[],related:[]}))};
function response(payload,status=200){return {ok:status>=200&&status<300,status,json:async()=>payload};}
const inspection={inspectionResult:{indexStatusResult:{verdict:'PASS',coverageState:'Submitted and indexed',robotsTxtState:'ALLOWED',indexingState:'INDEXING_ALLOWED',pageFetchState:'SUCCESSFUL',lastCrawlTime:'2026-05-01T10:00:00Z',userCanonical:'https://treeofsophia.com/read/en/zarathustra/',googleCanonical:'https://treeofsophia.com/read/en/zarathustra/'},richResultsResult:{verdict:'FAIL',detectedItems:[{richResultType:'Book',items:[{issues:[{severity:'ERROR',issueMessage:'Missing required field'}]}]}]}}};

test('inspects only explicitly selected discovery paths and projects index status safely',async()=>{
 const calls=[];const report=await inspectSelectedUrls({index,paths:[paths[0]],token:'in-memory-inspection-token',fetchImpl:async(url,options)=>{calls.push({url,options});return response(inspection);}});
 const check=report.checks[0];assert.equal(calls.length,1);assert.equal(calls[0].url,'https://searchconsole.googleapis.com/v1/urlInspection/index:inspect');
 assert.deepEqual(JSON.parse(calls[0].options.body),{inspectionUrl:`https://treeofsophia.com${paths[0]}`,siteUrl:GSC_DEFAULT_PROPERTY});
 assert.equal(calls[0].options.headers.authorization,'Bearer in-memory-inspection-token');assert.equal(calls[0].options.redirect,'error');
 assert.equal(check.status,'PASS');assert.equal(check.lastCrawlTime,'2026-05-01T10:00:00Z');assert.equal(check.userCanonical,check.googleCanonical);
 assert.equal(check.errors.length,1);assert.equal(check.unknown.length,0);assert.equal(JSON.stringify(report).includes('in-memory-inspection-token'),false);
 assert.equal(report.retrieval.inspectedGoogleIndexOnly,true);assert.equal(report.retrieval.liveUrlTest,false);
});

test('marks missing fields and request errors unknown, and stops after a failed API request',async()=>{
 let calls=0;const report=await inspectSelectedUrls({index,paths,token:'token',fetchImpl:async()=>{calls++;return response({},403);}});
 assert.equal(calls,1);assert.equal(report.retrieval.requestCount,1);assert.equal(report.checks[0].status,'UNKNOWN');assert.equal(report.checks[0].errors[0].status,403);
 assert.equal(report.checks[1].requested,false);assert.equal(report.checks[1].errors[0].kind,'not_requested_after_previous_error');
 const noToken=await inspectSelectedUrls({index,paths:[paths[0]],fetchImpl:async()=>{throw new Error('must not run');}});
 assert.equal(noToken.checks[0].status,'UNKNOWN');assert.equal(noToken.checks[0].errors[0].kind,'missing_token');assert.equal(noToken.checks[0].requested,false);assert.equal(noToken.retrieval.requestCount,0);
 const partial=await inspectSelectedUrls({index,paths:[paths[0]],token:'token',fetchImpl:async()=>response({inspectionResult:{indexStatusResult:{verdict:'VERDICT_UNSPECIFIED'}}})});
 assert.equal(partial.checks[0].status,'UNKNOWN');assert.equal(partial.checks[0].userCanonical,null);assert.ok(partial.checks[0].unknown.includes('googleCanonical'));
});

test('requires exact selected paths from discovery and applies a small per-run cap',async()=>{
 await assert.rejects(inspectSelectedUrls({index,paths:['/not-in-index/'],token:'token',fetchImpl:async()=>response(inspection)}),/not in discovery/);
 await assert.rejects(inspectSelectedUrls({index,paths:[paths[0],paths[0]],token:'token',fetchImpl:async()=>response(inspection)}),/unique/);
 const tooMany=Array.from({length:GSC_MAX_INSPECT_PATHS+1},(_,i)=>`/read/path-${i}/`);
 const largeIndex={...index,pages:[...index.pages,...tooMany.map((path,i)=>({id:`id.${i}`,kind:'work',lang:'en',path,title:`t${i}`,aliases:[],related:[]}))]};
 await assert.rejects(inspectSelectedUrls({index:largeIndex,paths:tooMany,token:'token',fetchImpl:async()=>response(inspection)}),/Select 1 to 10 paths/);
});

test('writes an opt-in report privately and never writes the token',async()=>{
 const root=await mkdtemp(join(tmpdir(),'tos-demand-inspect-'));
 try{
  const indexPath=join(root,'discovery.json');await writeFile(indexPath,JSON.stringify(index));
  const result=await runDemandInspection({indexPath,outPath:join(root,'inspection'),paths:[paths[0]],token:'never-save-inspection-token',fetchImpl:async()=>response(inspection)});
  const json=await readFile(join(result.outPath,'url-inspection.json'),'utf8');
  assert.equal((await stat(result.outPath)).mode&0o777,0o700);assert.equal((await stat(join(result.outPath,'url-inspection.json'))).mode&0o777,0o600);
  assert.equal(json.includes('never-save-inspection-token'),false);assert.match(json,/lastCrawlTime/u);
 }finally{await rm(root,{recursive:true,force:true});}
});

test('the inspection CLI accepts exact child paths and records missing credentials without a request',async()=>{
 const root=await mkdtemp(join(tmpdir(),'tos-inspect-cli-'));
 try{
  const file=join(root,'discovery.json'),out=join(root,'inspection');
  const edition={id:'edition',kind:'edition',lang:'de',title:'Edition',aliases:[],related:[],
    path:'/read/text/edition/',index:'/read/index/edition.json',addresses:['section/one/']};
  await writeFile(file,JSON.stringify({...index,pages:[...index.pages,edition]}));
  const selected=[paths[0],edition.path+edition.addresses[0]];
  const cli=fileURLToPath(new URL('./demand-inspect.mjs',import.meta.url));
  const run=execFileSync(process.execPath,[cli,'--index',file,'--out',out,...selected.flatMap(path=>['--path',path])],
    {env:{...process.env,[GSC_TOKEN_ENV]:''},encoding:'utf8'});
  const report=JSON.parse(await readFile(join(out,'url-inspection.json'),'utf8'));
  assert.equal(JSON.parse(run).requestCount,0);
  assert.equal(report.property,'https://treeofsophia.com/');
  assert.deepEqual(report.checks.map(c=>c.path),selected);
  assert.equal(report.checks[1].pageIds[0].id,edition.id);
  assert.ok(report.checks.every(c=>c.status==='UNKNOWN'&&!c.requested&&c.errors[0].kind==='missing_token'));
 }finally{await rm(root,{recursive:true,force:true});}
});
