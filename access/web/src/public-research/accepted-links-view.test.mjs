import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {acceptedAtlasEdges,mountAcceptedLinks} from './accepted-links-view.mjs';

const collection=JSON.parse(readFileSync(new URL('../../../../bonsai/antiquity/collection.json',import.meta.url),'utf8'));
const cite=id=>collection.passages.find(item=>item.id===id).body.cite[0];
const link={kind:'contrasts',from:cite('phaedo-separation'),to:cite('nature-death'),form:'act:p1',words:'Два ответа на страх смерти.',accepted:{proposal:'p1',review:'r1',decision:'accept',at:null}};
const tick=()=>new Promise(resolve=>setTimeout(resolve,0));

describe('the accepted links on the Antiquity map',()=>{
  it('join the two readings that cite the link\'s places, with its words',()=>{
    expect(acceptedAtlasEdges(collection,[link])).toEqual([{id:'antiquity:accepted:p1',from:'antiquity:reading:phaedo-separation',to:'antiquity:reading:nature-death',
      kind:'contrasts',accepted:true,label:{ru:'противопоставлено',en:'contrasts with'},body:{ru:link.words,en:link.words,cite:[link.from,link.to]}}]);
  });
  it('reach the map at the person\'s bridge after each act, without a build, and nowhere else',async()=>{
    let served=[],listener=null,redrawn=0;
    const library={atlas:{edges:[{id:'antiquity:relation:b:x:y',from:'a',to:'b',kind:'develops'}]}};
    const acts={chosen:Promise.resolve(),tier:'bridge',bridgeStatus:async()=>({bonsai:true}),subscribe:fn=>{listener=fn;return ()=>{listener=null;};}};
    const fetch=async url=>{expect(url).toBe('/__bridge/v1/bonsai/antiquity/links');return Response.json({links:served});};
    const timers=[];
    const stop=mountAcceptedLinks({profile:'antiquity',library,space:{refreshAtlas:()=>redrawn++},acts,fetch,landed:{},loadCollection:async()=>collection,setTimeout:fn=>{timers.push(fn);return timers.length;}});
    for(let i=0;i<5;i++)await tick();
    expect(library.atlas.edges).toHaveLength(1);
    served=[link];listener({type:'remote',added:1});
    // A busy journal keeps the looks already set instead of putting them off.
    listener({type:'remote',added:1});listener({type:'remote',added:1});
    expect(timers).toHaveLength(2);
    for(const fn of timers.splice(0))fn();
    for(let i=0;i<5;i++)await tick();
    expect(library.atlas.edges.map(edge=>edge.id)).toEqual(['antiquity:relation:b:x:y','antiquity:accepted:p1']);
    expect(redrawn).toBeGreaterThan(0);
    stop();expect(listener).toBe(null);
    // The browser's own journal has no bridge and no checkout: nothing is asked; the links the build holds are drawn.
    const published={atlas:{edges:[]}};
    const quiet=mountAcceptedLinks({profile:'antiquity',library:published,space:null,acts:{...acts,tier:'browser'},fetch:async()=>{throw new Error('never');},loadCollection:async()=>collection,landed:{antiquity:[link]}});
    for(let i=0;i<5;i++)await tick();quiet();
    expect(published.atlas.edges.map(edge=>edge.id)).toEqual(['antiquity:accepted:p1']);
    expect(mountAcceptedLinks({profile:'zarathustra',library,acts})).toBeTypeOf('function');
  });
});
