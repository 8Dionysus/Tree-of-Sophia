import {expect,test} from 'vitest';
import {readingIndex,returnsAt,bookSteps,searchReadings} from './reading-index.mjs';

const chapter={key:'I.01',index:{de:new Map([['u',0]])},units:{de:[{raw:'eins zwei drei'}]}};
const cite=(s,e)=>({w:'also-sprach-zarathustra',c:chapter.key,u:['u','u'],s,e});
const step=(...cites)=>({cites});
const first=cite(0,4),second=cite(5,9);
const path={id:'a',title:'A',steps:[step(second,first),step(first)]};

test('same paragraph keeps distinct quotes, encounter counts and the original step order',()=>{
  const index=readingIndex({routes:[path,{id:'b',title:'B',steps:[step(cite(2,7))]},{id:'c',title:'C',steps:[step(second)]}]});
  const {rows,ranges}=returnsAt(index,chapter,first);
  expect(rows.map(row=>[row.id,row.hits.map(h=>h.rank)])).toEqual([['a',[0,0,2]],['b',[1]],['c',[2]]]);
  expect(ranges.map(range=>range.ids.size)).toEqual([1,1,2]);
  const ordered=bookSteps(path,new Map([[chapter.key,chapter]]));
  expect(ordered.map(x=>[x.i,x.j])).toEqual([[0,1],[1,0],[0,0]]);
  expect(path.steps[0].cites[0]).toEqual(second);
});

test('a search inside a route leads to the matching step and the exact words',()=>{
  const route={...path,steps:[step(first),{reading:'Ход мысли',cites:[first,{...second,q:'euch\nfinden'}]}]};
  expect(searchReadings([route],'EUCH  finden')).toMatchObject([{i:1,j:1,sample:'euch finden'}]);
  expect(searchReadings([route],'мысли')).toMatchObject([{i:1,j:0}]);
  expect(searchReadings([path],'мысли')).toEqual([]);
  expect(searchReadings([{title:'Wahn',forms:{},steps:{}}],'wahn')).toHaveLength(1);
  expect(searchReadings([{title:'Безумие',forms:new Set(['Wahn'])}],'wahn')).toHaveLength(1);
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
