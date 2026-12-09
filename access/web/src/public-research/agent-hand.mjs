// The agent's hand: a visible pointer that moves as a person's hand moves and acts through the same pointer, mouse and
// wheel events a person's mouse sends, so the page cannot tell the two apart and a screen recording shows a reader at
// work (TOS-D-0092).
//
// Motion is computed, never improvised. A gesture is planned in full before it starts, from the distance, the target's
// width and a seed: its duration follows Fitts's law, its speed the minimum-jerk profile of a reaching arm, its path
// bends a little to one side, and a long reach lands short or long and is corrected by a second, smaller movement.
// The same seed gives the same gesture to the pixel, so a recorded session replays exactly.

import './agent-hand.css';

const POINTER={pointerId:1,pointerType:'mouse',isPrimary:true,width:1,height:1,pressure:0};

/** A small, seeded generator (mulberry32): the hand's only source of variation. */
export function seeded(seed){
  let a=seed>>>0;
  const next=()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};
  // A normal deviate by Box–Muller, bounded so that a rare draw never throws the hand across the screen.
  const normal=(mean=0,sd=1,bound=2.5)=>{const u=Math.max(1e-9,next()),v=next();return mean+sd*Math.max(-bound,Math.min(bound,Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)));};
  return {next,normal,between:(low,high)=>low+(high-low)*next()};
}

/** The minimum-jerk profile: the share of a reach covered at the share of its time, with zero speed and acceleration at both ends. */
export const minimumJerk=t=>t<=0?0:t>=1?1:t*t*t*(10+t*(-15+6*t));

/** Fitts's law as the hand uses it: seconds to reach a target of a width at a distance (a=.12 s, b=.11 s per bit). */
export function fittsSeconds(distance,width=16,{a=.12,b=.11}={}){return a+b*Math.log2(distance/Math.max(2,width)+1);}

/**
 * The path of one reach as timed points [{t (ms), x, y}], planned in full before it is made.
 * A reach longer than about a hundred pixels is made in two movements: a fast primary one that ends a little short
 * of the target or past it and a little to the side, then a slower correction onto it.
 */
export function planReach(from,to,{width=16,seed=1,pace=1,frame=1000/60}={}){
  const random=seeded(seed),dx=to.x-from.x,dy=to.y-from.y,distance=Math.hypot(dx,dy);
  if(distance<.5)return [{t:0,x:to.x,y:to.y}];
  const seconds=fittsSeconds(distance,width)*random.between(.92,1.08)/Math.max(.1,pace);
  const along={x:dx/distance,y:dy/distance},side={x:-along.y,y:along.x};
  const legs=[];
  if(distance>110){
    // The primary movement aims at the target but lands a few per cent off it, along the reach and across it.
    const miss=random.normal(-.035,.03),drift=random.normal(0,.015),land={x:to.x+along.x*miss*distance+side.x*drift*distance,y:to.y+along.y*miss*distance+side.y*drift*distance};
    legs.push({from,to:land,ms:seconds*.78*1000,bend:random.normal(0,.08,2)});
    legs.push({from:land,to,ms:Math.max(90,seconds*.34*1000),bend:random.normal(0,.05,2),pause:random.between(25,60)});
  }else legs.push({from,to,ms:seconds*1000,bend:random.normal(0,.06,2)});
  const points=[{t:0,x:from.x,y:from.y}];let t=0;
  for(const leg of legs){
    t+=leg.pause??0;
    const lx=leg.to.x-leg.from.x,ly=leg.to.y-leg.from.y,ll=Math.hypot(lx,ly)||1;
    // The arm swings a little to one side: the path is a quadratic curve whose control point stands off the chord.
    const control={x:(leg.from.x+leg.to.x)/2-ly/ll*leg.bend*ll,y:(leg.from.y+leg.to.y)/2+lx/ll*leg.bend*ll};
    const steps=Math.max(2,Math.round(leg.ms/frame));
    for(let i=1;i<=steps;i++){
      const s=minimumJerk(i/steps),u=1-s;
      // A hand's slight tremor, smaller as it slows to rest on the target.
      const shake=i<steps?Math.sin(Math.PI*i/steps)*.35:0;
      points.push({t:t+leg.ms*i/steps,x:u*u*leg.from.x+2*u*s*control.x+s*s*leg.to.x+random.normal(0,shake),y:u*u*leg.from.y+2*u*s*control.y+s*s*leg.to.y+random.normal(0,shake)});
    }
    t+=leg.ms;
  }
  const last=points.at(-1);last.x=to.x;last.y=to.y;
  return points.map(point=>({t:Math.round(point.t),x:Math.round(point.x*10)/10,y:Math.round(point.y*10)/10}));
}

/**
 * A hand mounted over a document. Every gesture returns what it did; the record of all of them, with their seeds,
 * replays them exactly. `pace` scales its speed (1 is a person's), `visible` draws the pointer.
 */
export function createAgentHand({doc=document,label='агент',seed=Date.now()>>>0,pace=1,visible=true}={}){
  const win=doc.defaultView;
  const el=doc.createElement('div');el.className='agent-hand';el.hidden=!visible;el.setAttribute('aria-hidden','true');
  el.innerHTML='<svg viewBox="0 0 24 24" width="24" height="24"><path class="agent-hand-arrow" d="M3 2 L3 19 L7.6 14.8 L10.6 21.4 L13.4 20.2 L10.4 13.6 L16.6 13.6 Z"/></svg><span class="agent-hand-ring"></span><span class="agent-hand-name"></span>';
  el.querySelector('.agent-hand-name').textContent=label;
  doc.body.append(el);
  let at={x:Math.round(win.innerWidth*.62),y:Math.round(win.innerHeight*.72)},over=null,held=null,buttons=0,count=0,busy=Promise.resolve(),disposed=false;
  const started=win.performance.now(),record=[];
  const place=()=>{el.style.transform=`translate(${at.x}px,${at.y}px)`;};place();
  const nextSeed=()=>(seed+0x9E3779B9*(++count))>>>0;
  const wait=ms=>new Promise(resolve=>win.setTimeout(resolve,Math.max(0,ms)));
  const frame=()=>new Promise(resolve=>win.requestAnimationFrame(()=>resolve()));
  const target=()=>doc.elementFromPoint(at.x,at.y)??doc.body;
  const init=(extra={})=>({bubbles:true,cancelable:true,composed:true,view:win,clientX:at.x,clientY:at.y,screenX:at.x,screenY:at.y,buttons,...extra});
  function send(node,type,extra={}){
    const pointer=type.startsWith('pointer'),Kind=pointer?win.PointerEvent:type==='wheel'?win.WheelEvent:win.MouseEvent;
    return node.dispatchEvent(new Kind(type,init(pointer?{...POINTER,pressure:buttons?.5:0,...extra}:extra)));
  }
  // The pointer enters and leaves what it passes over, as a mouse's does; a held button keeps sending to where it went down.
  function hover(){
    const now=held??target();
    if(now!==over){
      if(over){send(over,'pointerout',{relatedTarget:now});send(over,'mouseout',{relatedTarget:now});}
      if(now){send(now,'pointerover',{relatedTarget:over});send(now,'mouseover',{relatedTarget:over});}
      over=now;
    }
    return now;
  }
  function moveEvent(){const node=hover();send(node,'pointermove');send(node,'mousemove');}
  async function travel(path){
    const begun=win.performance.now();
    for(const point of path.slice(1)){
      if(disposed)return;
      const due=begun+point.t,ahead=due-win.performance.now();
      if(ahead>4)await wait(ahead-4);
      await frame();
      at={x:point.x,y:point.y};place();moveEvent();
    }
  }
  const log=(op,args,used)=>{record.push({at:Math.round(win.performance.now()-started),op,...args,seed:used});};
  const queue=work=>{busy=busy.then(work,work);return busy;};

  const hand={
    element:el,
    /** Where the hand is, in client pixels, and what it is over. */
    where(){const node=target(),star=node?.closest?.('[data-node]'),edge=node?.closest?.('[data-edge]');return {x:at.x,y:at.y,held:!!held,over:star?{kind:'star',id:star.dataset.node}:edge?{kind:'link',id:edge.dataset.edge}:{kind:'element',tag:node?.tagName?.toLowerCase()??null,label:(node?.getAttribute?.('aria-label')??'').slice(0,60)}};},
    /** The path a reach to a point would take, without making it. */
    plan(to,{width=16,seed:given=null}={}){return planReach(at,to,{width,seed:given??((seed+0x9E3779B9*(count+1))>>>0),pace});},
    /** Reach to a client point. */
    moveTo(to,{width=16,seed:given=null}={}){return queue(async()=>{const used=given??nextSeed(),path=planReach(at,to,{width,seed:used,pace});log('move',{to:{x:to.x,y:to.y},width},used);await travel(path);return {...hand.where(),ms:path.at(-1).t};});},
    /** Press and release the primary button where the hand is, with a person's short hold. */
    click({seed:given=null}={}){return queue(async()=>{
      const used=given??nextSeed(),random=seeded(used);log('click',{},used);
      await wait(random.between(70,150));
      const node=target();buttons=1;send(node,'pointerdown',{button:0});send(node,'mousedown',{button:0});
      await wait(random.between(65,120));
      buttons=0;send(node,'pointerup',{button:0});send(node,'mouseup',{button:0});send(node,'click',{button:0});
      return hand.where();
    });},
    /** Hold the button down, reach to a point and let go: a drag, as a person turns the space. */
    drag(to,{button=0,shift=false,seed:given=null}={}){return queue(async()=>{
      const used=given??nextSeed(),random=seeded(used);log('drag',{to:{x:to.x,y:to.y},button,shift},used);
      await wait(random.between(60,130));
      const node=target();buttons=button===2?2:button===1?4:1;held=node;
      send(node,'pointerdown',{button,shiftKey:shift});send(node,'mousedown',{button,shiftKey:shift});
      await wait(random.between(40,90));
      // A drag is a slower, steadier reach than a pointing one: the hand carries something.
      await travel(planReach(at,to,{width:40,seed:used^0x5bd1e995,pace:pace*.8}));
      // The hand comes to rest before it lets go, so that the space does not coast on.
      await wait(random.between(90,160));
      buttons=0;send(node,'pointerup',{button,shiftKey:shift});send(node,'mouseup',{button,shiftKey:shift});held=null;hover();
      return hand.where();
    });},
    /** Turn the wheel where the hand is: `delta` pixels in notches of a mouse wheel, a person's beat apart. */
    wheel(delta,{seed:given=null}={}){return queue(async()=>{
      const used=given??nextSeed(),random=seeded(used);log('wheel',{delta},used);
      const notches=Math.max(1,Math.round(Math.abs(delta)/100)),step=delta/notches;
      for(let i=0;i<notches&&!disposed;i++){await wait(random.between(45,95));send(target(),'wheel',{deltaY:step,deltaMode:0});}
      return hand.where();
    });},
    /** Every gesture made so far, with its seed and its time from the hand's start. */
    record(){return record.map(item=>({...item}));},
    /** Make the gestures of a record again, with their own seeds, from where the hand is now. */
    async replay(items){
      for(const item of items){
        if(item.op==='move')await hand.moveTo(item.to,{width:item.width,seed:item.seed});
        else if(item.op==='click')await hand.click({seed:item.seed});
        else if(item.op==='drag')await hand.drag(item.to,{button:item.button,shift:item.shift,seed:item.seed});
        else if(item.op==='wheel')await hand.wheel(item.delta,{seed:item.seed});
      }
      return hand.where();
    },
    setPace(value){if(Number.isFinite(value)&&value>0)pace=Math.min(4,value);},
    show(value=true){el.hidden=!value;},
    idle(){return busy;},
    dispose(){disposed=true;el.remove();},
  };
  return hand;
}
