import {describe,expect,it} from 'vitest';
import {fittsSeconds,keyOf,mark,minimumJerk,planReach,seeded} from './agent-hand.mjs';

describe('the agent hand',()=>{
  it('plans the same reach from the same seed, and another from another',()=>{
    const a=planReach({x:100,y:600},{x:900,y:180},{seed:7}),b=planReach({x:100,y:600},{x:900,y:180},{seed:7}),c=planReach({x:100,y:600},{x:900,y:180},{seed:8});
    expect(a).toEqual(b);expect(a).not.toEqual(c);
  });
  it('ends exactly on the target, in about the time Fitts’s law gives',()=>{
    for(const seed of [1,2,3,4,5]){
      const path=planReach({x:10,y:10},{x:610,y:410},{seed,width:16}),last=path.at(-1),expected=fittsSeconds(Math.hypot(600,400),16)*1000;
      expect([last.x,last.y]).toEqual([610,410]);
      expect(last.t).toBeGreaterThan(expected*.85);expect(last.t).toBeLessThan(expected*1.35);
    }
  });
  it('takes longer to a farther or narrower target',()=>{
    expect(fittsSeconds(800,16)).toBeGreaterThan(fittsSeconds(200,16));
    expect(fittsSeconds(400,8)).toBeGreaterThan(fittsSeconds(400,40));
  });
  it('starts and ends at rest, fastest in the middle',()=>{
    expect(minimumJerk(0)).toBe(0);expect(minimumJerk(1)).toBe(1);expect(minimumJerk(.5)).toBeCloseTo(.5,12);
    const step=.001,speed=t=>(minimumJerk(t+step)-minimumJerk(t))/step;
    expect(speed(0)).toBeLessThan(.01);expect(speed(.999)).toBeLessThan(.01);expect(speed(.5)).toBeGreaterThan(1.8);
  });
  it('bends a long reach and corrects it: the path leaves the straight line and its last part is slow',()=>{
    const path=planReach({x:0,y:0},{x:1000,y:0},{seed:11}),off=Math.max(...path.map(p=>Math.abs(p.y)));
    expect(off).toBeGreaterThan(2);expect(off).toBeLessThan(250);
    const tail=path.slice(-4),pace=(tail.at(-1).x-tail[0].x)/(tail.at(-1).t-tail[0].t||1);
    expect(Math.abs(pace)).toBeLessThan(1.5);
  });
  it('draws its variation from a bounded, seeded source',()=>{
    const r=seeded(42),values=Array.from({length:2000},()=>r.normal(0,1));
    expect(Math.max(...values.map(Math.abs))).toBeLessThanOrEqual(2.5);
    const mean=values.reduce((a,b)=>a+b,0)/values.length;expect(Math.abs(mean)).toBeLessThan(.1);
  });
  it('lasts long enough on a slow device for the space to draw the reach in enough frames',()=>{
    const quick=planReach({x:0,y:0},{x:40,y:0},{seed:3,frame:1000/60}),slow=planReach({x:0,y:0},{x:40,y:0},{seed:3,frame:80,minFrames:10});
    expect(slow.at(-1).t).toBeGreaterThanOrEqual(800);expect(quick.at(-1).t).toBeLessThan(400);
    expect(slow.length).toBeGreaterThanOrEqual(10);
  });
  it('names the character a physical key gives',()=>{
    expect(keyOf('KeyO')).toBe('o');expect(keyOf('KeyO',true)).toBe('O');expect(keyOf('Slash')).toBe('/');expect(keyOf('Escape')).toBe('Escape');expect(keyOf('Digit7')).toBe('7');
  });
  it('marks every event it sends as the agent’s, and the mark cannot be taken off',()=>{
    const event=mark(new Event('click'));expect(event.tosAgent).toBe(true);
    expect(()=>{'use strict';event.tosAgent=false;}).toThrow();expect(event.tosAgent).toBe(true);
  });
});

describe('the agent hand’s button and keyboard focus',()=>{
  it('moves focus as a browser’s mouse-down does: to the control under it, or away from a field it leaves',async()=>{
    const {Window}=await import('happy-dom');const {createAgentHand}=await import('./agent-hand.mjs');
    const window=new Window({url:'http://localhost/antiquity/'});const document=window.document;
    document.body.innerHTML='<input id="search"><div id="sky"><span id="star" data-node="a"></span></div><button id="go">Go</button><div id="held"></div>';
    const search=document.getElementById('search'),star=document.getElementById('star'),go=document.getElementById('go'),held=document.getElementById('held');
    held.addEventListener('mousedown',event=>event.preventDefault());
    let under=star;document.elementFromPoint=()=>under;
    const hand=createAgentHand({doc:document,seed:7,visible:false});
    search.focus();expect(document.activeElement).toBe(search);
    await hand.click();expect(document.activeElement).not.toBe(search);
    const clicks=[];go.addEventListener('click',e=>clicks.push(e.detail));
    under=go;await hand.click();expect(document.activeElement).toBe(go);
    expect(clicks).toEqual([1]);
    search.focus();under=held;await hand.click();expect(document.activeElement).toBe(search);
    hand.dispose?.();await window.happyDOM.close();
  });
  it('keeps Shift held on every move of a Shift-drag, and lets it go with the button',async()=>{
    const {Window}=await import('happy-dom');const {createAgentHand}=await import('./agent-hand.mjs');
    const window=new Window({url:'http://localhost/antiquity/'});const document=window.document;
    document.body.innerHTML='<div id="star"></div>';const star=document.getElementById('star');document.elementFromPoint=()=>star;
    const seen=[];for(const type of ['pointerdown','pointermove','pointerup'])star.addEventListener(type,event=>seen.push([type,event.shiftKey]));
    const hand=createAgentHand({doc:document,seed:3,visible:false,pace:4});
    await hand.drag({x:60,y:40},{shift:true});
    const moves=seen.filter(([type])=>type==='pointermove');
    expect(moves.length).toBeGreaterThan(0);expect(moves.every(([,shift])=>shift)).toBe(true);expect(seen.at(-1)).toEqual(['pointerup',true]);
    seen.length=0;await hand.moveTo({x:10,y:10});expect(seen.filter(([type])=>type==='pointermove').every(([,shift])=>!shift)).toBe(true);
    hand.dispose();await window.happyDOM.close();
  });
  it('puts the mouse aside when a finger takes over: what it was over is left',async()=>{
    const {Window}=await import('happy-dom');const {createAgentHand}=await import('./agent-hand.mjs');
    const window=new Window({url:'http://localhost/antiquity/'});const document=window.document;
    document.body.innerHTML='<div id="sky"><span id="star"></span></div>';const sky=document.getElementById('sky'),star=document.getElementById('star');document.elementFromPoint=()=>star;
    const left=[];sky.addEventListener('pointerleave',()=>left.push('sky'));star.addEventListener('pointerleave',()=>left.push('star'));
    const hand=createAgentHand({doc:document,seed:5,visible:false,mode:'mouse',pace:4});
    await hand.moveTo({x:20,y:20});expect(left).toEqual([]);
    hand.setInput('touch');expect(left).toEqual(['star','sky']);
    hand.dispose();await window.happyDOM.close();
  });
});
