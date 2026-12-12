import {test} from 'vitest';
import assert from 'node:assert/strict';
import {analyzeDemand,parseImport,parseCsv,validateDiscoveryIndex,classifyIntent,validateAgentReport} from './demand-core.mjs';

const index={schema:'tos.discovery.v1',revision:'fixture',pages:[
 {id:'work.zarathustra',kind:'work',lang:'en',path:'/read/en/zarathustra/',title:'Thus Spoke Zarathustra',aliases:['Also sprach Zarathustra','Так говорил Заратустра'],related:['concept.lion']},
 {id:'work.zarathustra',kind:'work',lang:'ru',path:'/read/ru/zarathustra/',title:'Так говорил Заратустра',aliases:['Also sprach Zarathustra'],related:[]},
 {id:'concept.lion',kind:'concept',lang:'en',path:'/read/en/zarathustra/lion/',title:'Lion',aliases:['the lion in Zarathustra'],related:['work.zarathustra']},
 {id:'work.republic',kind:'work',lang:'en',path:'/read/en/republic/',title:'Republic',aliases:[],related:[]}
]};

test('validates unique per-language identity and stable paths',()=>{
 assert.equal(validateDiscoveryIndex(index),index);
 assert.throws(()=>validateDiscoveryIndex({...index,pages:[...index.pages,index.pages[0]]}),/Duplicate/);
 assert.throws(()=>validateDiscoveryIndex({...index,pages:[{...index.pages[0],path:'/bad'}]}),/end with/);
});

test('parses localized search CSV while keeping source metrics separate',()=>{
 const rows=parseImport({provider:'bing',format:'csv',period:'2026-01-01..2026-01-31',file:'bing.csv',text:'Query,Page,Clicks,Impressions,CTR,Avg. position\n"Thus Spoke Zarathustra PDF",https://treeofsophia.com/read/en/zarathustra/,5,"1,234",0.4%,3.2\n'});
 assert.equal(rows[0].clicks,5);assert.equal(rows[0].impressions,1234);assert.equal(rows[0].ctr,.004);assert.equal(rows[0].position,3.2);
 const result=analyzeDemand({index,imports:[{id:'bing',rows}]});
 assert.equal(result.observations[0].targetIds[0],'work.zarathustra');
 assert.equal(result.observations[0].intents.includes('download'),true);
 assert.equal(result.sources[0].weightedCtr,5/1234);
 assert.ok(result.recommendations.some(task=>task.kind==='download'));
});

test('Search Analytics JSON preserves query, page, dimensions and calculated CTR',()=>{
 const rows=parseImport({provider:'search_console',format:'search-json',period:'2026-01-01..2026-01-31',file:'api.json',text:JSON.stringify({rows:[{keys:['Thus Spoke Zarathustra','/read/en/zarathustra/'],clicks:2,impressions:50,position:4}]})});
 assert.equal(rows[0].query,'Thus Spoke Zarathustra');assert.equal(rows[0].page,'/read/en/zarathustra/');assert.equal(rows[0].ctr,.04);
});

test('normalizes aliases without guessing and flags ambiguity or URL conflict',()=>{
 const imports=[{id:'test',rows:[
  {provider:'yandex',measurement:'search_performance',period:'p',sourceRef:'yandex#1',query:'  ALSO   SPRACH ZARATHUSTRA ',queryFingerprint:'a'},
  {provider:'yandex',measurement:'search_performance',period:'p',sourceRef:'yandex#2',query:'Republic and the Lion',queryFingerprint:'b'},
  {provider:'yandex',measurement:'search_performance',period:'p',sourceRef:'yandex#3',query:'Thus Spoke Zarathustra',queryFingerprint:'c',page:'https://treeofsophia.com/read/en/republic/'}
]}];
 const result=analyzeDemand({index,imports});
 assert.equal(result.observations[0].matchStatus,'matched');assert.equal(result.observations[0].targetIds.length,1);
 assert.equal(result.observations[1].matchStatus,'ambiguous');
 assert.equal(result.observations[2].mappingConflict,true);assert.equal(result.observations[2].matchStatus,'ambiguous');
 assert.ok(result.recommendations.every(task=>task.status==='proposed'));
});

test('Trends remains a relative proxy grouped by seed, never summed into search totals',()=>{
 const rows=parseImport({provider:'trends',format:'csv',period:'2025-12-01..2026-11-30',file:'related.csv',text:'seed,view,rank,query,index_in_seed\n"thus spoke zarathustra",Top,1,"thus spoke zarathustra pdf",40\n"also sprach zarathustra",Top,1,Strauss,100\n'});
 const result=analyzeDemand({index,imports:[{id:'trends',rows}]});
 assert.equal(result.sources[0].measurement,'google_trends_relative');assert.equal(result.sources[0].clicks,0);
 assert.deepEqual(Object.keys(result.sources[0].trendSeeds).sort(),['also sprach zarathustra','thus spoke zarathustra']);
 assert.ok(result.recommendations.every(task=>task.evidenceTypes.includes('google_trends_relative')));
 assert.ok(result.recommendations.every(task=>task.sourceRefs.every(ref=>typeof ref==='string'&&ref.includes('#row:'))));
 assert.equal(JSON.stringify(result.recommendations).includes('thus spoke zarathustra pdf'),false);
});

test('weekly Trends keeps the real series and zero values under every supported week label',()=>{
 for(const header of ['Week','week_label','Неделя']){
  const text=`${header},Plato,Aristotle\n2026-01-01,50,60\n2026-01-08,0,`;
  const rows=parseImport({provider:'trends',format:'csv',period:'p',text});
  assert.notEqual(rows[0].sourceRef,rows[1].sourceRef);
  assert.deepEqual(rows.map(r=>[r.week,r.query,r.score,r.row]),[
   ['2026-01-01','plato',50,2],['2026-01-01','aristotle',60,2],['2026-01-08','plato',0,3]
  ]);
 }
});

test('a report for the same book and row number cannot cross data imports',()=>{
 const issue=(period,score)=>{
  const rows=parseImport({provider:'trends',format:'csv',period,text:`week,Lion\n2026-01-01,${score}`});
  return analyzeDemand({index,imports:[{id:'t',rows}]}).recommendations[0];
 };
 const task=issue('p',20);
 assert.equal(issue('p',20).id,task.id);
 assert.notEqual(issue('p',21).id,task.id);
 const report={schema:'tos.demand.agent-report.v1',taskId:task.id,indexRevision:index.revision,status:'completed',
  summary:'Checked one reading.',evidence:[{sourceRef:task.sourceRefs[0]}]};
 assert.throws(()=>validateAgentReport({task:issue('next',20),report,indexRevision:index.revision}),/task ID/);
});

test('classifies intent terms in Cyrillic without ASCII-only word boundaries',()=>{
 assert.deepEqual(classifyIntent('так говорил заратустра читать'),['read']);
 assert.deepEqual(classifyIntent('так говорил заратустра скачать'),['download']);
 assert.deepEqual(classifyIntent('как цитировать эту главу'),['citation']);
});

test('imports semicolon-delimited Yandex CSV and localized decimal separators',()=>{
 const rows=parseImport({provider:'yandex',format:'csv',period:'2026-01-01..2026-01-31',text:'Поисковый запрос;Страница;Переходы;Показы;CTR;Средняя позиция\nтак говорил заратустра скачать;/read/ru/zarathustra/;4;1 234;0,32%;2,4\n'});
 assert.equal(rows[0].query,'так говорил заратустра скачать');
 assert.equal(rows[0].impressions,1234);assert.equal(rows[0].ctr,.0032);assert.equal(rows[0].position,2.4);
 assert.deepEqual(rows[0].dimensions,undefined);
});

test('receives local agent results as unreviewed and binds them to task and index',()=>{
 const task={id:'proposal-1',status:'proposed',sourceRefs:['bing.csv#row:2']};
 const report={schema:'tos.demand.agent-report.v1',taskId:'proposal-1',indexRevision:'rev1',status:'needs_review',summary:'The title and query match the selected work.',evidence:[{sourceRef:'bing.csv#row:2'}]};
 const receipt=validateAgentReport({task,report,indexRevision:'rev1',receivedAt:'2026-12-12T00:00:00Z'});
 assert.equal(receipt.reviewStatus,'unreviewed');assert.equal(receipt.taskStatusAtReceipt,'proposed');
 assert.equal(receipt.receivedAt,'2026-12-12T00:00:00Z');
 assert.throws(()=>validateAgentReport({task,report:{...report,indexRevision:'old'},indexRevision:'rev1'}),/another discovery index/);
 assert.throws(()=>validateAgentReport({task,report:{...report,evidence:[{sourceRef:'other.csv#row:9'}]},indexRevision:'rev1'}),/Evidence must/);
});

test('CSV parser handles quoted commas, line breaks and escaped quotes',()=>{
 const rows=parseCsv('Query,Clicks\n"say ""hello"", then\nread",1\n');
 assert.equal(rows[0].query,'say "hello", then\nread');
});

test('resolves exact section and quote addresses and keeps unmatched questions separate',()=>{
 const quote='quote/'+'a'.repeat(64)+'/';
 const pages=[...index.pages,
  {id:'speaker',kind:'figure',lang:'en',path:'/read/en/figure/z/',title:'Zarathustra',aliases:[],related:[]},
  {id:'edition',kind:'edition',lang:'de',path:'/read/text/edition/',title:'Edition',aliases:[],related:['work.zarathustra'],
    index:'/read/index/edition.json',addresses:['section/a/','u1/',quote]}];
 const rows=parseImport({provider:'bing',format:'csv',file:'landing.csv',period:'p',text:[
  'Query,Page,Impressions',
  'Thus Spoke Zarathustra download,/read/text/edition/section/a/,65',
  ',/read/text/edition/'+quote+',70',
  'unknown book,/read/text/edition/missing/,18',
  'another book,/read/text/edition/section/missing/,21',
  'Zarathustra in Thus Spoke Zarathustra,,22',
  'Edition citation,/read/text/edition/u1/,48',
 ].join('\n')});
 const result=analyzeDemand({index:{...index,pages},imports:[{id:'pages',rows}]});
 assert.deepEqual(result.observations.map(r=>r.matchStatus),['matched','matched','unmapped','unmapped','ambiguous','matched']);
 assert.deepEqual(result.observations[0].targetIds,['edition','work.zarathustra']);
 assert.equal(result.observations[1].matches[0].pages[0].path,'/read/text/edition/'+quote);
 const same=result.observations[5];
 assert.deepEqual(same.targetIds,['edition']);
 assert.equal(same.matches[0].match,'exact_path');
 assert.equal(same.matches[0].pages[0].path,'/read/text/edition/u1/');
 assert.deepEqual(result.recommendations.find(r=>r.kind==='citation').publicPaths,['/read/text/edition/u1/']);
 assert.equal(result.recommendations.filter(t=>!t.targetIds.length).length,2);
 assert.ok(result.recommendations.every(t=>!t.queryFingerprints.includes(undefined)));
});

test('separates a known author and title from an unresolved namesake or missing format',()=>{
 const pages=[{...index.pages[0],author:'author',editions:['v']},
   {id:'author',path:'/read/en/author/a/',kind:'author',lang:'en',title:'Nietzsche',aliases:[],related:[]},
   {id:'v',path:'/read/text/v/',kind:'edition',index:'/read/index/v.json',lang:'de',title:'Book',aliases:[],related:['work.zarathustra'],
    download:'cc-by-sa',files:[{format:'epub',path:'/read/download/example.epub'}]}];
 const rows=parseImport({provider:'yandex',format:'csv',period:'p',text:[
  'Query,Impressions','Nietzsche Thus Spoke Zarathustra,9',
  'Strauss Also sprach Zarathustra,10','Thus Spoke Zarathustra pdf,6',
 ].join('\n')});
 const report=analyzeDemand({index:{...index,pages},imports:[{rows}]});
 assert.deepEqual(report.observations.map(o=>o.matchStatus),['matched','ambiguous','matched']);
 assert.deepEqual(report.recommendations.find(t=>t.kind==='download').missingLocalFormats,['pdf']);
 assert.equal(report.sources[0].clicks,null);
 assert.equal(report.sources[0].weightedCtr,null);
});

test('maps public file events, keeps range requests separate and proposes missing link checks',()=>{
 const file='/read/download/edition.epub';
 const pages=[...index.pages,{id:'edition',kind:'edition',lang:'de',path:'/read/text/edition/',title:'Book',
   aliases:[],related:['work.zarathustra'],index:'/read/index/edition.json',files:[{format:'epub',path:file}]}];
 const site=text=>parseImport({provider:'site',format:'csv',period:'p',text:'page,event,count\n'+text});
 const rows=site([file+',file_click,3',file+',http_200,2',file+',http_206,7','/read/lost/,http_404,9'].join('\n'));
 const result=analyzeDemand({index:{...index,pages},imports:[{rows}]});
 assert.deepEqual(result.sources[0].events,{file_click:3,http_200:2,http_206:7,http_404:9});
 assert.deepEqual(result.observations[0].targetIds,['edition']);
 assert.deepEqual(result.recommendations.map(t=>[t.kind,t.publicPaths]),[['broken_link',['/read/lost/']]]);
 assert.throws(()=>site('/read/en/?q=private,page_view,3'),/Invalid aggregate/);
 assert.throws(()=>site('/read/en/,email,3'),/Invalid aggregate/);
});

test('keeps AI citations distinct from generative search and preserves the exact target',()=>{
 const pages=[...index.pages,{...index.pages[0],lang:'zh-Hans',path:'/read/zh-Hans/z/',title:'《查拉图斯特拉如是说》'},
  {id:'ed',kind:'edition',path:'/read/text/v/',lang:'en',title:'Book',aliases:[],index:'/read/index/v.json',
   related:['work.zarathustra'],addresses:['one/','two/']}];
 const data=(provider,text)=>parseImport({provider,format:'csv',period:'p',text});
 const g=data('google_ai','Query group,Clicks,Impressions\n查拉图斯特拉如是说下载,1,8');
 const b=data('bing_ai','URL,Citations\n/read/text/v/one/,2\n/read/text/v/two/,5');
 const result=analyzeDemand({index:{...index,pages},imports:[{rows:g},{rows:b}]});
 assert.equal(result.sources[0].weightedCtr,1/8);
 assert.deepEqual(result.observations[0].intents,['download']);
 assert.deepEqual(result.observations[0].targetIds,['work.zarathustra']);
 assert.equal(result.sources[1].citations,7);
 assert.equal(result.sources[1].clicks,null);
 assert.deepEqual(result.recommendations.filter(t=>t.kind==='citation').map(t=>t.publicPaths[0]),b.map(r=>r.page));
 assert.throws(()=>data('bing_ai','URL,Citations,Grounding query\n/read/en/,7,Claim'),/Bing AI/);
});
