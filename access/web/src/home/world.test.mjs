// The world of the Tree (TOS-D-0100): its stands come from the bonsai, its shape is a function of their data, and what
// it shows on screen is the camera's projection of that shape, so an agent's prediction is the page's drawing.
import {describe,expect,it} from 'vitest';
import {cpSync,mkdtempSync,mkdirSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {graftRings,readWorld,worldInputs} from '../../tools/world/stands.mjs';
import {bezier,growTree,leafCount,pathStones,treePoints} from './world-grow.mjs';
import {facingYaw,restYaw,settleLabels,worldFrame,worldLabels,LIMITS} from './world.mjs';
import {nextStep,questsByGroups,questsByStand,rememberPlace,readWalk} from './world-memory.mjs';
import {graduation} from './world-lens.mjs';
import {projectPoint} from '../../constructor/sky-camera.mjs';
import {WORLD,STANDS} from '../public-research/stands.mjs';
import keymap from '../../../contracts/keymap.v1.json' with {type:'json'};

const ROOT=fileURLToPath(new URL('../../../../',import.meta.url));
const VIEW={left:0,right:1440,top:96,bottom:872};

describe('the stands of the world',()=>{
  it('are the bonsai that serve a stand of this site, lowest the earliest graft, with their graft rings',()=>{
    const world=readWorld(ROOT);
    expect(world.stands.map(stand=>stand.id)).toEqual(['antiquity','zarathustra','aesthetics','population']);
    expect(WORLD.stands.map(stand=>stand.id)).toEqual(world.stands.map(stand=>stand.id));
    expect(STANDS.map(stand=>stand.id)).toEqual(world.stands.map(stand=>stand.id));
    const antiquity=world.stands[0];
    expect(antiquity.title.de).toBe('Antike');expect(antiquity.summary.ru).toBe('Философия Древней Греции и Рима');
    expect(antiquity.resolved).toBe(antiquity.rings.reduce((sum,ring)=>sum+ring.resolved,0));
    expect(antiquity.total).toBeGreaterThan(antiquity.resolved);
    expect(Object.keys(worldInputs(ROOT))).toEqual(['antiquity/index','zarathustra/index','aesthetics/index','population/index','not-found/index','home/index']);
  });

  it('take a new bonsai with its page with no list to edit, and leave one without a page out',()=>{
    const root=mkdtempSync(join(tmpdir(),'tos-world-'));
    for(const id of ['antiquity'])cpSync(join(ROOT,'bonsai',id),join(root,'bonsai',id),{recursive:true,filter:path=>!path.includes('/media')});
    mkdirSync(join(root,'bonsai','locales'),{recursive:true});
    for(const id of ['antiquity','ethics']){mkdirSync(join(root,'access','web',id),{recursive:true});writeFileSync(join(root,'access','web',id,'index.html'),'<!doctype html>');}
    const manifest={schema:'tos.bonsai.v1',id:'ethics',title:{ru:'Этика',en:'Ethics'},summary:{ru:'Как жить',en:'How to live'},stand:{path:'/ethics/'},graft:{grafted:'2026-12-01'},
      modules:[{id:'identities',path:'identities.json',format:'tos.bonsai.identities.v1'}]};
    mkdirSync(join(root,'bonsai','ethics'));writeFileSync(join(root,'bonsai','ethics','bonsai.json'),JSON.stringify(manifest));
    writeFileSync(join(root,'bonsai','ethics','identities.json'),JSON.stringify({works:{a:{status:'resolved'},b:{status:'to-mint'}}}));
    mkdirSync(join(root,'bonsai','draft'));writeFileSync(join(root,'bonsai','draft','bonsai.json'),JSON.stringify({...manifest,id:'draft',stand:{path:'/draft/'}}));
    const world=readWorld(root);
    expect(world.stands.map(stand=>stand.id)).toEqual(['antiquity','ethics']);
    expect(world.stands[1]).toMatchObject({resolved:1,total:2,rings:[{kind:'works',resolved:1,toMint:1}]});
    expect(growTree(world).branches.map(branch=>branch.id)).toEqual(['antiquity','ethics']);
  });

  it('engraves exactly the linked and unlinked counts, including incomplete columns on dense rings',()=>{
    for(const {rings} of WORLD.stands){
      const scale=graduation(rings);
      expect(scale.map(({kind,marks})=>[kind,...marks.map(path=>path.split('M').length-1)]))
        .toEqual(rings.map(({kind,toMint,resolved})=>[kind,toMint,resolved]));
    }
  });

  it('count a graft map ring by ring and skip what is not a ring',()=>{
    expect(graftRings({schema:'x',checked:{date:'d'},works:{a:{status:'resolved'},b:{status:'to-mint'}},places:{}})).toEqual([{kind:'works',resolved:1,toMint:1}]);
  });
});

describe('the Tree as geometry',()=>{
  const tree=growTree(WORLD);
  it('is the same Tree every time, a branch for every stand, a twig for every ring',()=>{
    expect(JSON.stringify(growTree(WORLD))).toBe(JSON.stringify(tree));
    expect(tree.branches.map(branch=>branch.id)).toEqual(WORLD.stands.map(stand=>stand.id));
    for(const [index,branch] of tree.branches.entries())expect(branch.twigs.map(twig=>twig.kind)).toEqual(WORLD.stands[index].rings.filter(ring=>ring.resolved+ring.toMint).map(ring=>ring.kind));
  });
  it('forks the light at the physical joint of each branch and twig',()=>{
    for(const branch of tree.branches){
      expect(bezier(tree.trunk,branch.at)).toEqual(branch.curve[0]);
      for(const twig of branch.twigs)expect(bezier(branch.curve,twig.at)).toEqual(twig.curve[0]);
    }
  });
  it('lights leaves in proportion to what the Tree already holds, every leaf of a small ring and a measure of a large one',()=>{
    expect([0,1,9,10,100,3272].map(leafCount)).toEqual([0,1,9,11,30,48]);
    for(const branch of tree.branches)for(const twig of branch.twigs){
      const lit=twig.leaves.filter(leaf=>leaf.resolved).length,count=twig.resolved+twig.toMint;
      expect(twig.leaves.length).toBe(leafCount(count));
      expect(lit).toBe(twig.resolved?Math.max(1,Math.round(twig.leaves.length*twig.resolved/count)):0);
    }
  });
  it('places Zarathustra nearest the crown without changing the sequence of grafts',()=>{
    const byHeight=[...tree.branches].sort((a,b)=>a.curve[0][1]-b.curve[0][1]);
    expect(byHeight[0].id).toBe('zarathustra');
    expect(byHeight.at(-1).id).toBe('antiquity');
    expect(tree.branches.map(b=>b.id)).toEqual(WORLD.stands.map(s=>s.id));
    for(const [i,b] of byHeight.entries())expect(b.tier).toBe(byHeight.length-1-i);
    expect(Math.min(...treePoints(tree).map(point=>point[1]))).toBe(tree.crown[1]);
    expect(pathStones(4)).toHaveLength(4);
  });
});

describe('the world on screen',()=>{
  const tree=growTree(WORLD);
  it('rests turned so that no branch points at the eye, and turns a chosen branch toward it',()=>{
    const azimuth=branch=>Math.atan2(branch.curve[3][2]-branch.curve[0][2],branch.curve[3][0]-branch.curve[0][0]);
    const rest=restYaw(tree);
    expect(Math.min(...tree.branches.map(branch=>Math.abs(Math.cos(azimuth(branch)+rest))))).toBeGreaterThan(.2);
    for(const branch of tree.branches){
      const yaw=facingYaw(tree,branch.id,rest),out=Math.sin(azimuth(branch)+yaw);
      expect(out,branch.id).toBeGreaterThan(.25);
    }
  });
  it('shows every name inside the free area at rest, and answers an agent with the drawing itself',()=>{
    const frame=worldFrame(tree,{yaw:restYaw(tree)},VIEW);
    for(const label of worldLabels(tree,frame)){
      expect(label.x,label.id).toBeGreaterThan(0);expect(label.x,label.id).toBeLessThan(VIEW.right);
      expect(label.y,label.id).toBeGreaterThan(0);expect(label.y,label.id).toBeLessThan(VIEW.bottom);
      const branch=tree.branches.find(item=>item.id===label.id);
      expect(projectPoint(frame,branch.label)).toMatchObject({x:label.x,y:label.y});
    }
    expect(LIMITS.zoom[0]).toBeLessThan(1);
  });
  it('can pan from the leader to the roots at maximum zoom after choosing any branch',()=>{
    const phone={left:0,right:390,top:118,bottom:580};
    for(const branch of tree.branches)for(const [i,pitch] of LIMITS.pitch.entries()){
      const focus=bezier(branch.curve,.8);
      const frame=worldFrame(tree,{yaw:facingYaw(tree,branch.id),pitch,zoom:LIMITS.zoom[1],focus,lean:.1},phone);
      const {x,y}=projectPoint(frame,tree.trunk[i===0?3:0]);
      expect(x).toBeGreaterThan(phone.left);expect(x).toBeLessThan(phone.right);
      expect(y).toBeGreaterThan(phone.top);expect(y).toBeLessThan(phone.bottom);
    }
  });
  it('keeps a column ordered between the toolbar and the card, leaving the other side independent',()=>{
    const labels=[{side:'left',x:140,w:130,y:350,tier:1},{side:'left',x:130,w:120,y:310,tier:3},
      {side:'left',x:140,w:130,y:260,tier:2},{side:'right',x:210,w:115,y:100,tier:0}];
    settleLabels(labels,[{l:40,r:150,t:78,b:120}],76,220);
    expect(labels.map(l=>l.y)).toEqual([220,124,172,100]);
    labels[1].y=105;
    settleLabels(labels,[{l:40,r:150,t:78,b:120}],76,220);
    expect(labels[1].y).toBe(120);
  });
});

describe('what the world remembers and turns toward',()=>{
  const stands=WORLD.stands;
  it('turns first to waiting proposals, then to where the reader stopped, then to a branch not yet walked',()=>{
    expect(nextStep(stands,{quests:{aesthetics:2,zarathustra:1}})).toEqual({stand:'aesthetics',why:'waiting',count:2});
    const memory=new Map(),storage={getItem:key=>memory.get(key)??null,setItem:(key,value)=>memory.set(key,value)};
    rememberPlace('zarathustra','/zarathustra/#x',{storage,now:()=> 't'});
    expect(nextStep(stands,{walk:readWalk(storage)})).toEqual({stand:'zarathustra',why:'continue',href:'/zarathustra/#x'});
    expect(nextStep(stands,{walk:{stands:{zarathustra:{}},last:null}})).toEqual({stand:'antiquity',why:'unwalked'});
    expect(nextStep(stands,{walk:{stands:Object.fromEntries(stands.map(stand=>[stand.id,{}])),last:null}})).toBe(null);
  });
  it('keeps working where the browser denies storage',()=>{
    const descriptor=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
    Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw new Error('SecurityError');}});
    try{expect(readWalk()).toEqual({stands:{},last:null});expect(()=>rememberPlace('antiquity','/antiquity/')).not.toThrow();}
    finally{if(descriptor)Object.defineProperty(globalThis,'localStorage',descriptor);else delete globalThis.localStorage;}
  });
  it('finds which stand a proposal concerns by the address it targets',()=>{
    const ids=stands.map(stand=>stand.id);
    expect(questsByStand([{targets:['place:antiquity:grc:x']},{targets:['stand:population']},{targets:['tos.work.x']},null],ids)).toEqual({byStand:{antiquity:1,population:1},elsewhere:1});
    expect(questsByStand([{targets:['affirmation:link:01:child'],grounds:['place:zarathustra:de:I.01#u1']}],ids)).toEqual({byStand:{zarathustra:1},elsewhere:0});
  });
  it('counts every waiting proposal of a group, not only the sample the review queue shows',()=>{
    const ids=stands.map(stand=>stand.id),records={a:{targets:['place:antiquity:grc:x']},b:{targets:['place:antiquity:grc:y']},c:{targets:['stand:population']},d:{targets:['tos.work.x']}};
    const groups=[{open:['a','b'],open_count:120},{open:['c'],open_count:1},{open:['d'],open_count:7},{open:[],open_count:0}];
    expect(questsByGroups(groups,id=>records[id],ids)).toEqual({byStand:{antiquity:120,population:1},elsewhere:7});
  });
  it('has its keys in the one registry, in a scope of its own',()=>{
    expect(keymap.scopes.world).toBeTruthy();
    expect(keymap.bindings.filter(binding=>binding.scope==='world').map(binding=>binding.action).sort()).toEqual(['space.zoom-in','space.zoom-out','tos.world.enter','tos.world.frame','tos.world.next','tos.world.previous']);
    expect(keymap.bindings.find(binding=>binding.action==='tos.app.world')).toMatchObject({chord:'Alt+KeyW',scope:'anywhere'});
  });
});

describe('the camera in a person\'s hands',()=>{
  it('lets a turn that the wheel interrupts resolve, so no agent waits forever',async()=>{
    const {Window}=await import('happy-dom');
    const window=new Window({url:'http://localhost/home/'});const document=window.document;
    const frames=[];const raf=fn=>{frames.push(fn);return frames.length;};
    const globals={window,document,getComputedStyle:window.getComputedStyle.bind(window),ResizeObserver:window.ResizeObserver,MutationObserver:window.MutationObserver,requestAnimationFrame:raf,cancelAnimationFrame:()=>{},CustomEvent:window.CustomEvent,Event:window.Event,performance:{now:()=>0}};
    const saved={};for(const [key,value] of Object.entries(globals)){saved[key]=globalThis[key];globalThis[key]=value;}
    try{
      const {mountWorld}=await import('./world.mjs');
      const host=document.createElement('main');document.body.append(host);
      const world=mountWorld({host,world:{stands:WORLD.stands.map(stand=>({...stand,href:stand.path}))},title:()=> 'T',enter:()=>{},copy:()=>({tagline:'',title:s=>s.id,summary:()=> '',graft:()=> '',waiting:()=> '',path:()=> ''}),reducedMotion:false});
      let done=false;const turning=world.turn({yaw:2}).then(()=>{done=true;});
      host.querySelector('canvas').dispatchEvent(new window.WheelEvent('wheel',{deltaY:100,cancelable:true}));
      await turning;expect(done).toBe(true);
      world.destroy();
    }finally{for(const [key,value] of Object.entries(saved))globalThis[key]=value;window.happyDOM.abort();}
  });
  it('tells agents where the names stand after the screen moves them, the same in look, predict and the page',async()=>{
    const {Window}=await import('happy-dom');
    const window=new Window({url:'http://localhost/home/',width:390,height:844});const document=window.document;
    const frames=[];const raf=fn=>{frames.push(fn);return frames.length;};
    const globals={window,document,getComputedStyle:window.getComputedStyle.bind(window),ResizeObserver:window.ResizeObserver,MutationObserver:window.MutationObserver,requestAnimationFrame:raf,cancelAnimationFrame:()=>{},CustomEvent:window.CustomEvent,Event:window.Event,performance:{now:()=>0}};
    const saved={};for(const [key,value] of Object.entries(globals)){saved[key]=globalThis[key];globalThis[key]=value;}
    try{
      const {mountWorld}=await import('./world.mjs');
      const host=document.createElement('main');document.body.append(host);
      host.getBoundingClientRect=()=>({left:0,top:0,width:390,height:844,right:390,bottom:844});
      const world=mountWorld({host,world:{stands:WORLD.stands.map(stand=>({...stand,href:stand.path}))},title:()=> 'T',enter:()=>{},copy:()=>({tagline:'',title:s=>s.id,summary:()=> '',graft:()=> '',waiting:()=> '',path:()=> ''}),reducedMotion:true});
      world.zoomBy(2.8);for(let t=0;t<40&&frames.length;t++)frames.splice(0).forEach(fn=>fn(t*1000));
      const shown=Object.fromEntries([...host.querySelectorAll('.world-stand')].map(item=>[item.querySelector('a').getAttribute('href'),[item.style.left,item.style.top].map(parseFloat)]));
      for(const stand of world.look().stands){
        const [x,y]=shown[stand.href];
        expect(Math.abs(x-stand.x)).toBeLessThanOrEqual(.5);expect(Math.abs(y-stand.y)).toBeLessThanOrEqual(.5);
        expect(world.predict(stand.id)).toEqual({x:stand.x,y:stand.y});
        expect(world.predict(stand.id,{zoom:40})).toEqual({x:stand.x,y:stand.y});
        expect(stand.x).toBeGreaterThanOrEqual(8);expect(stand.x).toBeLessThanOrEqual(382);
      }
      expect(world.camera().zoom).toBeGreaterThan(2);
      // Opening a wide detail under the mouse must not switch sides between pointerenter and click.
      const targets=()=>world.look().stands.map(({id,x,y,side})=>({id,x,y,side}));
      const before=targets();
      for(const link of host.querySelectorAll('.world-sign')){
        Object.defineProperty(link,'offsetWidth',{value:335});
        link.dispatchEvent(new window.Event('pointerenter'));
        expect(targets()).toEqual(before);
        link.dispatchEvent(new window.Event('pointerleave'));
      }
      world.destroy();
    }finally{for(const [key,value] of Object.entries(saved))globalThis[key]=value;window.happyDOM.abort();}
  });
  it('keeps a pinch separate from a single tap that opens the actual branch without turning',async()=>{
    const {Window}=await import('happy-dom');
    const window=new Window({url:'http://localhost/home/'});const document=window.document;
    const frames=[];const raf=fn=>{frames.push(fn);return frames.length;};
    const globals={window,document,getComputedStyle:window.getComputedStyle.bind(window),ResizeObserver:window.ResizeObserver,MutationObserver:window.MutationObserver,requestAnimationFrame:raf,cancelAnimationFrame:()=>{},CustomEvent:window.CustomEvent,Event:window.Event,performance:{now:()=>0}};
    const saved={};for(const [key,value] of Object.entries(globals)){saved[key]=globalThis[key];globalThis[key]=value;}
    try{
      const {mountWorld}=await import('./world.mjs');
      const host=document.createElement('main');document.body.append(host);
      host.getBoundingClientRect=()=>({left:0,top:0,width:1280,height:800,right:1280,bottom:800});
      const visits=[];
      const world=mountWorld({host,world:{stands:WORLD.stands.map(stand=>({...stand,href:stand.path}))},title:()=> 'T',enter:stand=>visits.push(stand.id),copy:()=>({tagline:'',title:s=>s.id,summary:()=> '',graft:()=> '',waiting:()=> '',path:()=> ''}),reducedMotion:true});
      const canvas=host.querySelector('canvas'),before=world.camera();
      const touch=(type,pointerId,clientX,clientY)=>canvas.dispatchEvent(new window.PointerEvent(type,{pointerId,clientX,clientY,button:0,bubbles:true}));
      touch('pointerdown',1,300,400);touch('pointerdown',2,400,400);
      touch('pointermove',2,500,400);touch('pointermove',1,300,420);
      const pinched=world.camera();
      expect(pinched.zoom/before.zoom).toBeGreaterThan(1.8);expect(pinched.yaw).toBe(before.yaw);expect(pinched.pitch).toBe(before.pitch);
      touch('pointerup',2,500,400);touch('pointermove',1,200,500);
      expect(world.camera().yaw).toBe(before.yaw);
      touch('pointerup',1,200,500);
      await Promise.resolve();expect(visits).toEqual([]);
      const view=world.camera(),frame=worldFrame(world.tree,view,view.viewport);
      const branch=world.tree.branches.find(item=>item.id==='zarathustra');
      const {x,y}=projectPoint(frame,bezier(branch.curve,.62));
      const contact=()=>host.querySelector('.world-contact');
      touch('pointerdown',3,x,y);
      expect(contact()).toBeTruthy();expect(visits).toEqual([]);
      touch('pointercancel',3,x,y);
      expect(contact()).toBeNull();
      touch('pointerdown',4,x,y);touch('pointermove',4,x+40,y);
      expect(contact()).toBeNull();
      touch('pointermove',4,x,y);touch('pointerup',4,x,y);
      await Promise.resolve();expect(visits).toEqual([]);
      touch('pointerdown',5,x,y);touch('pointerup',5,x,y);
      await Promise.resolve();
      expect(visits).toEqual(['zarathustra']);
      expect(world.camera()).toEqual(view);
      world.destroy();
    }finally{for(const [key,value] of Object.entries(saved))globalThis[key]=value;window.happyDOM.abort();}
  });
  it('allows one departure at a time and reopens after either a cancelled navigation or a history return',async()=>{
    const {Window}=await import('happy-dom');
    const window=new Window({url:'http://localhost/home/'});const document=window.document;
    const frames=[];const raf=fn=>{frames.push(fn);return frames.length;};let now=0;
    const globals={window,document,getComputedStyle:window.getComputedStyle.bind(window),ResizeObserver:window.ResizeObserver,MutationObserver:window.MutationObserver,requestAnimationFrame:raf,cancelAnimationFrame:()=>{},CustomEvent:window.CustomEvent,Event:window.Event,performance:{now:()=>now}};
    const saved={};for(const [key,value] of Object.entries(globals)){saved[key]=globalThis[key];globalThis[key]=value;}
    try{
      const {mountWorld}=await import('./world.mjs');
      const host=document.createElement('main');document.body.append(host);
      const entered=[];
      let finish;
      const leaving=new Promise(resolve=>{finish=resolve;});
      const world=mountWorld({host,world:{stands:WORLD.stands.map(stand=>({...stand,href:stand.path}))},title:()=> 'T',enter:stand=>{entered.push(stand.id);return leaving;},copy:()=>({tagline:'',title:s=>s.id,summary:()=> '',graft:()=> '',waiting:()=> '',path:()=> ''}),reducedMotion:false});
      const run=async()=>{for(let t=0;t<200&&frames.length;t++){now+=50;frames.splice(0).forEach(fn=>fn(now));await new Promise(r=>setTimeout(r,0));}};
      const first=world.enter('antiquity'),second=world.enter('population');
      await run();
      expect(entered).toEqual(['population']);
      await world.enter('zarathustra');expect(entered).toEqual(['population']);
      finish();await Promise.all([first,second]);
      // Aborted before pagehide, with no pageshow event to clear the lock.
      const retry=world.enter('antiquity');await run();await retry;
      expect(entered).toEqual(['population','antiquity']);
      const shown=new window.Event('pageshow');Object.defineProperty(shown,'persisted',{value:true});window.dispatchEvent(shown);
      const again=world.enter('zarathustra');await run();await again;
      expect(entered).toEqual(['population','antiquity','zarathustra']);
      world.destroy();
    }finally{for(const [key,value] of Object.entries(saved))globalThis[key]=value;window.happyDOM.abort();}
  });
  it('does not reopen a branch a step chose when the overview came after it',async()=>{
    const {Window}=await import('happy-dom');
    const window=new Window({url:'http://localhost/home/'});const document=window.document;
    const frames=[];const raf=fn=>{frames.push(fn);return frames.length;};let now=0;
    const globals={window,document,getComputedStyle:window.getComputedStyle.bind(window),ResizeObserver:window.ResizeObserver,MutationObserver:window.MutationObserver,requestAnimationFrame:raf,cancelAnimationFrame:()=>{},CustomEvent:window.CustomEvent,Event:window.Event,performance:{now:()=>now}};
    const saved={};for(const [key,value] of Object.entries(globals)){saved[key]=globalThis[key];globalThis[key]=value;}
    try{
      const {mountWorld}=await import('./world.mjs');
      const host=document.createElement('main');document.body.append(host);
      const world=mountWorld({host,world:{stands:WORLD.stands.map(stand=>({...stand,href:stand.path}))},title:()=> 'T',enter:()=>{},copy:()=>({tagline:'',title:s=>s.id,summary:()=> '',graft:()=> '',waiting:()=> '',path:()=> ''}),reducedMotion:false});
      const run=async()=>{for(let t=0;t<200&&frames.length;t++){now+=50;frames.splice(0).forEach(fn=>fn(now));await new Promise(r=>setTimeout(r,0));}};
      const stepped=world.step(1),framed=world.frame();
      await run();await Promise.all([stepped,framed]);await new Promise(r=>setTimeout(r,0));
      expect((await world.look()).focused).toBe(null);
      world.destroy();
    }finally{for(const [key,value] of Object.entries(saved))globalThis[key]=value;window.happyDOM.abort();}
  });
  it('sends Enter to the chosen branch while the focus still lags on the name before it',async()=>{
    const {Window}=await import('happy-dom');
    const window=new Window({url:'http://localhost/home/'});const document=window.document;
    const saved={};for(const [key,value] of Object.entries({window,document,KeyboardEvent:window.KeyboardEvent,Event:window.Event,CustomEvent:window.CustomEvent})){saved[key]=globalThis[key];globalThis[key]=value;}
    try{
      const {mountWorldKeys}=await import('./world-keys.mjs');
      const main=document.createElement('main');document.body.append(main);
      const link=document.createElement('a');link.className='world-link';link.dataset.stand='antiquity';link.href='/antiquity/';main.append(link);link.focus();
      const entered=[];let focused='zarathustra';
      const world={look:()=>({focused,stands:[]}),enter:id=>{entered.push(id);},step(){},frame(){},zoomBy(){}};
      const stop=mountWorldKeys({world,doc:document});
      const enter=()=>{const event=new window.KeyboardEvent('keydown',{key:'Enter',code:'Enter',bubbles:true,cancelable:true});link.dispatchEvent(event);return event.defaultPrevented;};
      expect(enter()).toBe(true);expect(entered).toEqual(['zarathustra']);
      const pause=document.createElement('button');main.append(pause);pause.focus();
      expect(pause.dispatchEvent(new window.KeyboardEvent('keydown',{key:'Enter',code:'Enter',bubbles:true,cancelable:true}))).toBe(true);
      expect(entered).toEqual(['zarathustra']);link.focus();
      focused='antiquity';expect(enter()).toBe(false);expect(entered).toEqual(['zarathustra']);
      focused=null;expect(enter()).toBe(true);expect(entered).toEqual(['zarathustra']);
      stop();
    }finally{for(const [key,value] of Object.entries(saved))globalThis[key]=value;window.happyDOM.abort();}
  });
});
