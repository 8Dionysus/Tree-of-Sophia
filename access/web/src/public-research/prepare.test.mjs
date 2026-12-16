import {expect,it} from 'vitest';
import {digest} from './prepare.mjs';
import {createResearchIndex,prepareResearchIndex} from './research-index.mjs';

it('keeps the original saved graph address across UTF-8 batches',async()=>{
  const nodes=Array.from({length:65},(_,i)=>({id:String(i),title:'Древо · 智慧 ✧ 🌗'.repeat(45),body:[null,undefined,i]}));
  const library={fingerprint:undefined,nodes,atlas:{edges:nodes},
    space:{core:{records:Object.fromEntries(nodes.map(n=>[n.id,n])),links:nodes},loadCollection:()=>{}}};
  const expected=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(library)));
  expect(await digest(library)).toBe(Buffer.from(expected).toString('hex'));
});

it('prepares the same citations and incoming references without exposing a partial index',async()=>{
  const cite={w:'work',loc:'3'};
  const nodes=Array.from({length:65},(_,i)=>({id:String(i),body:{cite:[cite,{...cite}]}}));
  const library={nodes,fingerprint:'test'};
  const sync=createResearchIndex(library),ready=await prepareResearchIndex(library);
  const id=ready.get('0').dependencies[0];
  expect(ready.get(id).citations).toHaveLength(1);
  expect(ready.references(id)).toHaveLength(nodes.length);
  expect(ready.items).toEqual(sync.items);
});
