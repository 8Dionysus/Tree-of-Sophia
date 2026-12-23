import {beforeAll,expect,test} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as rules from '../../../deploy/cloudflare-worker/generated/tos_web_rules.js';
import {configureResearchIndexSearch} from './research-index.mjs';
import {readChapter} from '../../../../bonsai/lib/witnesses.mjs';
import {loadChapter} from './bench/witnesses.mjs';
import {readStudy,readingIndex,standReading,reverseCrossing,routeCrossings,returnsAt,bookSteps,locateQuotation,searchReadings,prepareReadingSearch,releaseReadingSearch,splitQuote,matchingReturns,transferVisits,cardCitations} from './reading-index.mjs';

beforeAll(()=>{
  const binary=readFileSync(new URL('../../../deploy/cloudflare-worker/generated/tos_web_rules_bg.wasm',import.meta.url));
  rules.initSync({module:new WebAssembly.Module(binary)});
  configureResearchIndexSearch(rules);
});

const chapter={key:'I.01',index:{de:new Map([['u',0]])},units:{de:[{raw:'eins zwei drei'}]}};
const cite=(s,e)=>({w:'also-sprach-zarathustra',c:chapter.key,u:['u','u'],s,e});
const step=(...cites)=>({cites});
const first=cite(0,4),second=cite(5,9);
const path={id:'a',title:'A',steps:[step(second,first),step(first)]};

test('a crossing keeps both grounds and repeated hits separate from an interpretation',()=>{
  const routes=[path,{id:'b',title:'B',counterreading:'alternative',steps:[step(first)]}];
  const books=new Map([[chapter.key,chapter]]);
  const at={id:'a',i:1,j:0};
  expect(routeCrossings(readingIndex({routes}),at,books)).toMatchObject([
    {kind:'shared',points:[{a:at},{a:{i:0,j:1}}]},
    {kind:'near',points:[{a:{i:0,j:0}}]}
  ]);
  const record={id:'x',kind:'contradiction',reading:'reading',a:{id:'a',i:0,j:0},b:{id:'b',i:0,j:0}};
  const index=readingIndex({routes,crossings:[record]});
  const [reverse]=routeCrossings(index,record.b,books);
  expect(reverse).toMatchObject({kind:'contradiction',a:{id:'b',cite:first},b:{id:'a',cite:second}});
  expect(index.crossings[0].a.id).toBe('a');
  for(const a of [record.b,{...at,j:1},{...at,id:'missing'},{id:'a',step:'unknown'}])
    expect(()=>readingIndex({routes,crossings:[{...record,a}]})).toThrow();
});

test('directional comparisons retain both authored readings when entered from either route',()=>{
  const routes=[path,{id:'b',title:'B',steps:[step(first)]}],books=new Map([[chapter.key,chapter]]);
  const record={id:'between-01-02',kind:'comparison',a:{id:'a',i:0,j:0},b:{id:'b',i:0,j:0},
    reading:'Условие · Название · 02 → 01　Вперёд. Место в тексте.　↩ Обратно. Предел.'};
  const index=readingIndex({routes,crossings:[record],revision:'23'});
  const [forward]=routeCrossings(index,record.a,books),[backward]=routeCrossings(index,record.b,books);
  expect(forward.directions).toEqual({relation:'Условие',title:'Название',forward:'Вперёд. Место в тексте.',backward:'Обратно. Предел.'});
  expect(backward).toMatchObject({a:{id:'b'},b:{id:'a'},reversed:true,directions:forward.directions});
  expect(reverseCrossing(backward)).toMatchObject({a:{id:'a'},b:{id:'b'},reversed:false,directions:forward.directions});
  expect(index.crossings[0].a.id).toBe('a');

  const explicit={...record,reading:'Summary',directions:{forward:'A to B',backward:'B to A',limit:'Scope'}};
  expect(readingIndex({routes,crossings:[explicit]}).crossings[0].directions).toMatchObject(explicit.directions);
  expect(()=>readingIndex({routes,crossings:[{...explicit,directions:{forward:'only'}}]})).toThrow();
  const ordinary={...record,reading:'An ordinary comparison ↩ still remains one reading.'};
  expect(readingIndex({routes,crossings:[ordinary]}).crossings[0]).not.toHaveProperty('directions');
  expect(readingIndex({routes,crossings:[record],revision:'other'}).crossings[0]).not.toHaveProperty('directions');
});

test('private import validates additional directional grounds against the German witness',async()=>{
  const book=await loadChapter('I.01'),unit=book.units.de[0],raw=unit.raw;
  const ref=(s,e)=>({unit:unit.id,s,e,q:raw.slice(s,e)});
  const data={schema:'tos.reading.v1',work:first.w,revision:'test',sourceHash:'a'.repeat(64),
    witnessHash:createHash('sha256').update(JSON.stringify([[unit.id,raw]])).digest('hex'),
    units:[{id:unit.id,c:book.key,notes:[],terms:[]}],
    routes:['a','b'].map(id=>({id,title:id,steps:[{reading:id,cites:[ref(0,5)]}]})),
    crossings:[{id:'x',kind:'comparison',reading:'summary',a:{id:'a',i:0},b:{id:'b',i:0},
      directions:{forward:'forward',backward:'backward',limit:'scope',evidence:[ref(6,12)]}}]};
  const file=value=>new File([JSON.stringify(value)],'study.json');
  const index=await readStudy(file(data));
  expect(index.crossings[0].directions.evidence).toMatchObject([{c:book.key,u:[unit.id,unit.id],s:6,e:12,q:raw.slice(6,12)}]);
  const invalid=structuredClone(data);invalid.crossings[0].directions.evidence[0].q='wrong';
  await expect(readStudy(file(invalid),index)).rejects.toThrow();
  expect(index.crossings[0].directions.forward).toBe('forward');
});

test('the stand resolves proposed comparisons by stable steps on admitted routes only',()=>{
  const read=file=>JSON.parse(readFileSync(new URL('../../../../bonsai/zarathustra/'+file+'.json',import.meta.url)));
  const chains=read('core/chains'),crossings=read('route-crossings').items;
  const stand=chains=>standReading({chains,records:{}},x=>x?.ru,crossings);
  const index=stand(chains);
  expect(index.crossings).toHaveLength(crossings.length);
  for(const [n,x] of index.crossings.entries())for(const k of ['a','b'])
    expect(index.paths.get(x[k].id).steps[x[k].i].id).toBe(crossings[n][k].step);
  expect(stand(chains.slice(0,1)).crossings).toEqual([]);
});

test('different short quotations within wide grounds do not share words',()=>{
  const book=readChapter({key:'I.01',rows:[],units:{de:[['u','p','eins zwei drei eins']]}});
  const routes=['zwei','drei','eins'].map(q=>({id:q,title:q,steps:[step({w:first.w,c:book.key,u:['u','u'],q})]}));
  const index=readingIndex({routes});
  const rows=routeCrossings(index,{id:'drei',i:0,j:0},new Map([[book.key,book]]));
  expect(rows).toMatchObject([{kind:'near',a:{cite:{s:10,e:14}},b:{cite:{s:5,e:9}}}]);
  expect(routes[0].steps[0].cites[0]).not.toHaveProperty('s');
});

test('the public sky finds a card without adding a reading route or accepting a file-supplied star',()=>{
  const cards=cardCitations({materialIds:{figure:'card'}},()=>({coreCitations:[second,first,{...first}]}));
  const index=readingIndex({routes:[]});
  expect(returnsAt(cards,chapter,first).rows).toMatchObject([{id:'figure',hits:[{rank:0},{rank:2}]}]);
  expect(returnsAt(index,chapter,first).rows).toEqual([]);
});

test('an edition carries repeated and widened grounds by place and reading, never guessing between steps',()=>{
  const edition=(...steps)=>readingIndex({routes:[{...path,steps}],units:[{id:'u',c:chapter.key,terms:[]}]});
  const line=(reading,...cites)=>({reading,cites});
  const repeated=line('again',first,second,first);
  const old=edition(repeated,line('smaller',second),line('lost',first));
  const next=edition({...line('wider',cite(0,14)),previous:'smaller'},repeated,line('other',first));
  const history=[{i:0,j:2},{i:1,j:0},{i:2,j:0}].map(entry=>({id:'a',...entry,lookup:{},space:{}}));
  const saved=transferVisits(old,next,{history,cursor:1,pinned:first,lang:'de'});
  expect(saved).toMatchObject({cursor:1,pinned:first,lang:'de',history:[
    {id:'a',i:1,j:2},{id:'a',i:0,j:0,inspect:second},{detached:true,inspect:first}
  ]});
  expect(saved.history[0]).not.toHaveProperty('space');
  expect(saved.history[1]).not.toHaveProperty('lookup');
  const partial=transferVisits(next,readingIndex({routes:[]}),saved,new Map([[chapter.key,chapter]]));
  expect(partial.cursor).toBe(1);
  expect(partial.history[1]).toMatchObject({detached:true,inspect:second});
  expect(partial.pinned).toEqual(first);
});

test('same paragraph keeps distinct quotes, encounter counts and the original step order',()=>{
  const index=readingIndex({routes:[path,{id:'b',title:'B',steps:[step(cite(2,7))]},{id:'c',title:'C',steps:[step(second)]}]});
  const {rows,ranges}=returnsAt(index,chapter,first);
  expect(rows.map(row=>[row.id,row.hits.map(h=>h.rank)])).toEqual([['a',[0,0,2]],['b',[1]],['c',[2]]]);
  expect(matchingReturns(rows,2).map(row=>[row.id,row.hits.map(h=>[h.i,h.j])])).toEqual([['a',[[0,0]]],['c',[[0,0]]]]);
  expect(matchingReturns(rows,0)[0].hits).toHaveLength(2);
  expect(ranges.map(range=>range.ids.size)).toEqual([1,1,2]);
  const full=readingIndex({routes:[{...path,steps:[step(cite(0,14))]}]});
  const {s,e,...implicit}=first;
  expect(returnsAt(full,chapter,implicit).rows[0].hits[0].rank).toBe(0);
  const ordered=bookSteps(path,new Map([[chapter.key,chapter]]));
  expect(ordered.map(x=>[x.i,x.j])).toEqual([[0,1],[1,0],[0,0]]);
  expect(path.steps[0].cites[0]).toEqual(second);
});

test('a search inside a route leads to the matching step and the exact words',()=>{
  const route={...path,title:'euch finden',steps:[step({...first,q:'euch finden und verlieren'}),
    {reading:'Ход мысли',cites:[first,{...second,q:'euch\nfinden'}]},step({...first,q:'EUCH finden'})]};
  expect(searchReadings([route],'EUCH  finden')).toMatchObject([{i:1,j:1,toSource:true,occurrences:[{i:1,j:1},{i:2,j:0}],sample:'euch finden'}]);
  expect(searchReadings([route],'find')).toMatchObject([{i:0,j:0,occurrences:[]}]);
  expect(searchReadings([route],'Ход мысли')).toMatchObject([{i:1,j:0,toSource:false,occurrences:[]}]);
  const paragraph={steps:[step(first,{u:['u','u'],q:'euch finden'})]};
  expect(searchReadings([paragraph],'euch finden')).toMatchObject([{i:0,j:1,toSource:true,occurrences:[]}]);
  expect(searchReadings([route],'мысли')).toMatchObject([{i:1,j:0}]);
  expect(searchReadings([path],'мысли')).toEqual([]);
  expect(searchReadings([{title:'Name\ud800'},route],'euch finden')).toMatchObject([{i:1,j:1}]);
  expect(searchReadings([{title:'Wahn',forms:{},steps:{}}],'wahn')).toHaveLength(1);
  expect(searchReadings([{title:'Безумие',forms:new Set(['Wahn'])}],'wahn')).toHaveLength(1);
});

test('a quotation in wider grounds must have one verifiable place in the German text',()=>{
  const book=readChapter({key:'I.01',rows:[],units:{de:[
    ['a','v','eins\nzwei eins'],['b','p','zu¬\nsammen drei']
  ]}});
  const ground={w:first.w,c:book.key,u:['a','b'],q:'zwei eins zusammen'};
  expect(locateQuotation(ground,book)).toEqual({w:first.w,c:book.key,u:['a','b'],s:5,e:10});
  expect(locateQuotation({...ground,q:'eins'},book)).toBeNull();
  expect(locateQuotation({...ground,u:['a','a'],q:'drei'},book)).toBeNull();
  expect(locateQuotation({...ground,q:'eins zwei'},book)).toMatchObject({u:['a','a'],s:0,e:9});
  expect(ground.s).toBeUndefined();
});

test('an overlap follows selected positions across lines, even when the same words repeat',()=>{
  const line={index:2,text:'euch und euch',from:0,to:13},next={index:3,text:'finden.',from:0,to:7};
  const focus=[{...line,from:9},{...next,to:6}];
  expect(splitQuote([line,next],focus)).toEqual(['euch und ','euch finden','.']);
  expect(splitQuote([{...line,to:4}],focus)).toEqual(['euch','','']);
  expect(splitQuote([{...next,from:2}],focus)).toEqual(['','nden','.']);
});

test('typing before the catalogue finishes preparing includes late citations and survives unloading',async()=>{
  const paths=new Map(Array.from({length:140},(_,i)=>[i,{title:'Route '+i,steps:[step(first,{...second,q:'euch finden'})]}]));
  const pending=prepareReadingSearch(paths);
  const found=searchReadings(paths,'euch finden');
  expect(found).toHaveLength(paths.size);
  expect(found.at(-1)).toMatchObject({record:paths.get(139),i:0,j:1});
  releaseReadingSearch({paths});
  await pending;
  expect(searchReadings(paths,'Route 139')).toHaveLength(1);
  releaseReadingSearch({paths});
});

test('a return spanning two paragraphs is reachable from both but listed only once',()=>{
  const pages={key:chapter.key,index:{de:new Map([['u',0],['v',1]])},units:{de:[...chapter.units.de,{raw:'vier'}]}};
  const range={...first,u:['u','v'],e:2};
  const index=readingIndex({routes:[{...path,steps:[step(range)]}]});
  for(const u of [['u','u'],['v','v'],['u','v']]){
    const {rows,ranges}=returnsAt(index,pages,{...range,u});
    expect(rows[0].hits).toHaveLength(1);
    expect(ranges.map(x=>x.cite)).toEqual([range]);
  }
});

test('a concept and a route can share a name, but route pointers must resolve before the index is offered',()=>{
  const topic={id:'a',title:'Subject',routes:['a']};
  const index=readingIndex({routes:[path],topics:[topic]});
  expect(index.byTopic.get('a')).toEqual([topic]);
  expect(index.paths.get('a')).toBe(path);
  expect(()=>readingIndex({routes:[path,path]})).toThrow();
  expect(()=>readingIndex({routes:[path],topics:[{...topic,routes:['missing']}]})).toThrow();
});
