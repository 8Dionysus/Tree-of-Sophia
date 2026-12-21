// The agent's hand: a visible pointer that moves as a person's hand moves and acts through the same pointer, mouse and
// wheel events a person's mouse sends, so the page cannot tell the two apart and a screen recording shows a reader at
// work (TOS-D-0092).
//
// Motion is computed, never improvised. A gesture is planned in full before it starts, from the distance, the target's
// width and a seed: its duration follows Fitts's law, its speed the minimum-jerk profile of a reaching arm, its path
// bends a little to one side, and a long reach lands short or long and is corrected by a second, smaller movement.
// The same seed gives the same gesture to the pixel, so a recorded session replays exactly.

import './agent-hand.css';

const MOUSE={pointerId:1,pointerType:'mouse',isPrimary:true,width:1,height:1,pressure:0};
// Two fingers, as a phone reports them: the first is the primary pointer. The page can capture a pointer only by an id
// the browser counts as active, and it always counts the primary one (1); the second finger is never captured.
const FINGERS=[{pointerId:1,pointerType:'touch',isPrimary:true,width:18,height:18},{pointerId:2,pointerType:'touch',isPrimary:false,width:18,height:18}];

/**
 * Every event the hand sends says so (`event.tosAgent`). The page answers it as it answers a person, except where only
 * a person may act: a decision on the act desk refuses it, so the agent's hand can never accept a proposal into canon.
 */
export const mark=event=>{Object.defineProperty(event,'tosAgent',{value:true});return event;};

/** A small, seeded generator (mulberry32): the hand's only source of variation. */
export function seeded(seed){
  let a=seed>>>0;
  const next=()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};
  // A normal deviate by Box–Muller, bounded so that a rare draw never throws the hand across the screen.
  const normal=(mean=0,sd=1,bound=2.5)=>{const u=Math.max(1e-9,next()),v=next();return mean+sd*Math.max(-bound,Math.min(bound,Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)));};
  return {next,normal,between:(low,high)=>low+(high-low)*next()};
}

/** The character a physical key gives on a plain layout, for the key events' `key`. */
export function keyOf(code,shift=false){
  if(/^Key[A-Z]$/.test(code))return shift?code.slice(3):code.slice(3).toLowerCase();
  if(/^Digit[0-9]$/.test(code))return code.slice(5);
  return {Slash:'/',Backslash:'\\',Period:'.',Comma:',',Semicolon:';',Quote:"'",BracketLeft:'[',BracketRight:']',Minus:'-',Equal:'=',Backquote:'`',Space:' ',Enter:'Enter',Escape:'Escape',Tab:'Tab',Backspace:'Backspace',ArrowLeft:'ArrowLeft',ArrowRight:'ArrowRight',ArrowUp:'ArrowUp',ArrowDown:'ArrowDown'}[code]??code;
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
export function planReach(from,to,{width=16,seed=1,pace=1,frame=1000/60,minFrames=10}={}){
  const random=seeded(seed),dx=to.x-from.x,dy=to.y-from.y,distance=Math.hypot(dx,dy);
  if(distance<.5)return [{t:0,x:to.x,y:to.y}];
  // A slow device draws few frames: the reach lasts long enough for the space to follow it in at least minFrames frames.
  const seconds=Math.max(fittsSeconds(distance,width)*random.between(.92,1.08)/Math.max(.1,pace),minFrames*frame/1000);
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
export function createAgentHand({doc=document,label='агент',seed=Date.now()>>>0,pace=1,visible=true,tempo=()=>1000/60,mode=null}={}){
  const win=doc.defaultView;
  const el=doc.createElement('div');el.className='agent-hand';el.hidden=!visible;el.setAttribute('aria-hidden','true');
  el.innerHTML='<svg viewBox="0 0 24 24" width="24" height="24"><path class="agent-hand-arrow" d="M3 2 L3 19 L7.6 14.8 L10.6 21.4 L13.4 20.2 L10.4 13.6 L16.6 13.6 Z"/></svg><span class="agent-hand-ring"></span><span class="agent-hand-name"></span>';
  // A second fingertip, shown only while two fingers touch.
  const second=doc.createElement('div');second.className='agent-hand-finger';second.hidden=true;second.setAttribute('aria-hidden','true');
  el.querySelector('.agent-hand-name').textContent=label;
  doc.body.append(el,second);
  // Touch where the device is touched first (a phone), the mouse elsewhere; the agent may switch.
  let input=mode??(win.matchMedia?.('(pointer: coarse)')?.matches?'touch':'mouse');el.dataset.mode=input;
  let at={x:Math.round(win.innerWidth*.62),y:Math.round(win.innerHeight*.72)},over=null,held=null,buttons=0,count=0,busy=Promise.resolve(),disposed=false;
  const started=win.performance.now(),record=[];
  const place=()=>{el.style.transform=`translate(${at.x}px,${at.y}px)`;};place();
  const nextSeed=()=>(seed+0x9E3779B9*(++count))>>>0;
  const wait=ms=>new Promise(resolve=>win.setTimeout(resolve,Math.max(0,ms)));
  const frame=()=>new Promise(resolve=>win.requestAnimationFrame(()=>resolve()));
  const target=()=>doc.elementFromPoint(at.x,at.y)??doc.body;
  // The keys held through a gesture (Shift for a pan) stay held on every event it sends, as a person's finger stays on the key.
  let heldKeys={};
  const init=(extra={})=>({bubbles:true,cancelable:true,composed:true,view:win,clientX:at.x,clientY:at.y,screenX:at.x,screenY:at.y,buttons,...heldKeys,...extra});
  function send(node,type,extra={},finger=null){
    const pointer=type.startsWith('pointer'),Kind=pointer?win.PointerEvent:type==='wheel'?win.WheelEvent:win.MouseEvent;
    const base=finger??(input==='touch'?FINGERS[0]:MOUSE),pressed=finger?finger.down:buttons;
    return node.dispatchEvent(mark(new Kind(type,init(pointer?{...base,pressure:pressed?.5:0,buttons:pressed?1:0,...extra}:extra))));
  }
  // A button that goes down and is not held back moves keyboard focus, as a browser does: to the nearest focusable
  // control under the pointer, or away from whatever had it when the pointer lands on something that takes none.
  const FOCUSABLE='a[href],area[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,iframe,[contenteditable]:not([contenteditable="false"]),[tabindex]';
  function focusAt(node){
    const control=node?.closest?.(FOCUSABLE);
    if(control){if(doc.activeElement!==control)control.focus({preventScroll:true});return;}
    const active=doc.activeElement;if(active&&active!==doc.body&&!active.contains?.(node))active.blur?.();
  }
  // The pointer enters and leaves what it passes over, as a mouse's does; a held button keeps sending to where it went down.
  function hover(away=false){
    const now=away?null:held??target();
    if(now!==over){
      if(over){send(over,'pointerout',{relatedTarget:now});send(over,'mouseout',{relatedTarget:now});}
      // enter and leave do not bubble and are not made from over and out: each element the pointer leaves or enters
      // gets its own, outermost entered last, as the browser sends them for a person's mouse.
      const chain=node=>{const list=[];for(let item=node;item&&item.nodeType===1;item=item.parentElement)list.push(item);return list;};
      const was=chain(over),is=chain(now),stay=new Set(is.filter(item=>was.includes(item)));
      for(const item of was)if(!stay.has(item)){send(item,'pointerleave',{bubbles:false,relatedTarget:now});send(item,'mouseleave',{bubbles:false,relatedTarget:now});}
      if(now){send(now,'pointerover',{relatedTarget:over});send(now,'mouseover',{relatedTarget:over});}
      for(const item of is.reverse())if(!stay.has(item)){send(item,'pointerenter',{bubbles:false,relatedTarget:over});send(item,'mouseenter',{bubbles:false,relatedTarget:over});}
      over=now;
    }
    return now;
  }
  function moveEvent(){if(input==='touch'){if(held)send(held,'pointermove');return;}const node=hover();send(node,'pointermove');send(node,'mousemove');}
  const frameNow=()=>{const value=Number(tempo());return Number.isFinite(value)&&value>0?Math.min(200,value):1000/60;};
  const reach=(from,to,options)=>planReach(from,to,{pace,frame:frameNow(),...options});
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
    plan(to,{width=16,seed:given=null}={}){return reach(at,to,{width,seed:given??((seed+0x9E3779B9*(count+1))>>>0)});},
    /** Reach to a client point. */
    moveTo(to,{width=16,seed:given=null}={}){return queue(async()=>{const used=given??nextSeed(),path=reach(at,to,{width,seed:used});log('move',{to:{x:to.x,y:to.y},width},used);await travel(path);return {...hand.where(),ms:path.at(-1).t};});},
    /** Press and release the primary button where the hand is, with a person's short hold. */
    click({seed:given=null}={}){return queue(async()=>{
      const used=given??nextSeed(),random=seeded(used);log('click',{},used);
      await wait(random.between(70,150));
      const node=target();buttons=1;const down=send(node,'pointerdown',{button:0});if(input!=='touch'?send(node,'mousedown',{button:0}):down)focusAt(node);
      await wait(input==='touch'?random.between(50,95):random.between(65,120));
      buttons=0;send(node,'pointerup',{button:0});if(input!=='touch')send(node,'mouseup',{button:0});send(node,'click',{button:0,detail:1});
      return hand.where();
    });},
    /** Hold the button down, reach to a point and let go: a drag, as a person turns the space. */
    drag(to,{button=0,shift=false,seed:given=null}={}){return queue(async()=>{
      const used=given??nextSeed(),random=seeded(used);log('drag',{to:{x:to.x,y:to.y},button,shift},used);
      await wait(random.between(60,130));
      const node=target();buttons=button===2?2:button===1?4:1;held=node;heldKeys=shift?{shiftKey:true}:{};
      const down=send(node,'pointerdown',{button,shiftKey:shift});if(input!=='touch'?send(node,'mousedown',{button,shiftKey:shift}):down)focusAt(node);
      await wait(random.between(40,90));
      // A drag is a slower, steadier reach than a pointing one: the hand carries something.
      await travel(reach(at,to,{width:40,seed:used^0x5bd1e995,pace:pace*.8}));
      // The hand comes to rest before it lets go, so that the space does not coast on.
      await wait(random.between(90,160));
      buttons=0;send(node,'pointerup',{button,shiftKey:shift});if(input!=='touch')send(node,'mouseup',{button,shiftKey:shift});heldKeys={};held=null;if(input!=='touch')hover();
      return hand.where();
    });},
    /** Turn the wheel where the hand is: `delta` pixels in notches of a mouse wheel, a person's beat apart. */
    wheel(delta,{seed:given=null}={}){return queue(async()=>{
      const used=given??nextSeed(),random=seeded(used);log('wheel',{delta},used);
      const notches=Math.max(1,Math.round(Math.abs(delta)/100)),step=delta/notches;
      for(let i=0;i<notches&&!disposed;i++){await wait(random.between(45,95));send(target(),'wheel',{deltaY:step,deltaMode:0});}
      return hand.where();
    });},
    /**
     * Two fingers spread or close about a client point by a ratio, as a reader pinches a phone's screen: they land a
     * little apart, move apart together on a minimum-jerk profile, rest and lift.
     */
    pinch(ratio,{center=null,seed:given=null}={}){return queue(async()=>{
      if(!(ratio>0))throw new TypeError('Choose a pinch ratio above zero');
      const used=given??nextSeed(),random=seeded(used),mid=center??{...at};log('pinch',{ratio,center:mid},used);
      const angle=random.between(-.7,.7)+Math.PI/4,start=Math.max(60,Math.min(160,120/Math.sqrt(ratio))),end=start*ratio,ux=Math.cos(angle),uy=Math.sin(angle);
      const fingers=FINGERS.map(f=>({...f,down:false})),place=(d,jx=0,jy=0)=>[{x:mid.x-ux*d/2+jx,y:mid.y-uy*d/2+jy},{x:mid.x+ux*d/2-jx,y:mid.y+uy*d/2-jy}];
      // The hand travels to the place first, then the fingers come down.
      await travel(reach(at,mid,{width:60,seed:used^0x2c1b3c6d}));
      let points=place(start);const nodes=points.map(p=>doc.elementFromPoint(p.x,p.y)??doc.body);
      const show=()=>{at=points[0];place2();};
      const place2=()=>{el.style.transform=`translate(${points[0].x}px,${points[0].y}px)`;second.style.transform=`translate(${points[1].x}px,${points[1].y}px)`;};
      second.hidden=false;show();
      for(let i=0;i<2;i++){fingers[i].down=true;at=points[i];send(nodes[i],'pointerdown',{button:0},fingers[i]);await wait(random.between(15,45));}
      const frames=Math.max(10,Math.round(Math.max(fittsSeconds(Math.abs(end-start),30)*1000,10*frameNow())/frameNow()));
      for(let k=1;k<=frames&&!disposed;k++){
        await frame();const d=start+(end-start)*minimumJerk(k/frames),shake=Math.sin(Math.PI*k/frames)*.4;
        points=place(d,random.normal(0,shake),random.normal(0,shake));place2();
        for(let i=0;i<2;i++){at=points[i];send(nodes[i],'pointermove',{},fingers[i]);}
      }
      await wait(random.between(60,120));
      for(let i=1;i>=0;i--){fingers[i].down=false;at=points[i];send(nodes[i],'pointerup',{button:0},fingers[i]);await wait(random.between(20,60));}
      second.hidden=true;at=points[0];place();
      return {...hand.where(),distance:{from:Math.round(start),to:Math.round(end)}};
    });},
    /**
     * Press a key as a typist does: the modifiers go down first, the key is held a moment, all come up in reverse.
     * `code` is a physical key (KeyboardEvent.code, as the stand's key settings name them); `key` the character it gives.
     */
    press(code,{key=null,ctrl=false,shift=false,alt=false,meta=false,seed:given=null}={}){return queue(async()=>{
      const used=given??nextSeed(),random=seeded(used);log('press',{code,key,ctrl,shift,alt,meta},used);
      const node=doc.activeElement&&doc.activeElement!==doc.body?doc.activeElement:doc.body;
      const mods=[ctrl&&['Control','ControlLeft'],shift&&['Shift','ShiftLeft'],alt&&['Alt','AltLeft'],meta&&['Meta','MetaLeft']].filter(Boolean);
      const name=key??keyOf(code,shift),state={ctrlKey:ctrl,shiftKey:shift,altKey:alt,metaKey:meta};
      const kb=(type,k,c)=>node.dispatchEvent(mark(new win.KeyboardEvent(type,{key:k,code:c,bubbles:true,cancelable:true,composed:true,view:win,...state})));
      await wait(random.between(60,140));
      for(const [k,c] of mods){kb('keydown',k,c);await wait(random.between(35,80));}
      const taken=!kb('keydown',name,code);
      await wait(random.between(70,130));
      const released=!kb('keyup',name,code);
      // A browser activates a focused button by Enter on keydown and by Space on keyup, a dispatched key does not: the
      // hand clicks it then, unless the page took the key, and the click is marked as the hand's.
      const button=node.closest?.('button,[role=button],a[href],summary');
      if(button&&!ctrl&&!alt&&!meta&&((name==='Enter'&&!taken)||(name===' '&&!released&&!taken)))button.dispatchEvent(mark(new win.MouseEvent('click',{bubbles:true,cancelable:true,composed:true,view:win,detail:0})));
      for(const [k,c] of mods.reverse()){await wait(random.between(20,60));kb('keyup',k,c);}
      return {code,key:name,target:node.tagName?.toLowerCase()??null};
    });},
    /** Switch between a mouse and fingers. */
    setInput(value){if(value==='touch'||value==='mouse'){
      // The mouse is put aside when a finger takes over: it leaves what it was over, so nothing stays aimed or hovered.
      if(value==='touch'&&input!=='touch'&&over)hover(true);
      input=value;el.dataset.mode=value;log('input',{value},0);}return input;},
    input:()=>input,
    /** Every gesture made so far, with its seed and its time from the hand's start. */
    record(){return record.map(item=>({...item}));},
    /** Make the gestures of a record again, with their own seeds, from where the hand is now. */
    async replay(items){
      for(const item of items){
        if(item.op==='move')await hand.moveTo(item.to,{width:item.width,seed:item.seed});
        else if(item.op==='click')await hand.click({seed:item.seed});
        else if(item.op==='drag')await hand.drag(item.to,{button:item.button,shift:item.shift,seed:item.seed});
        else if(item.op==='wheel')await hand.wheel(item.delta,{seed:item.seed});
        else if(item.op==='pinch')await hand.pinch(item.ratio,{center:item.center,seed:item.seed});
        else if(item.op==='press')await hand.press(item.code,{key:item.key,ctrl:item.ctrl,shift:item.shift,alt:item.alt,meta:item.meta,seed:item.seed});
        else if(item.op==='input')hand.setInput(item.value);
      }
      return hand.where();
    },
    setPace(value){if(Number.isFinite(value)&&value>0)pace=Math.min(4,value);},
    show(value=true){el.hidden=!value;},
    idle(){return busy;},
    dispose(){disposed=true;el.remove();second.remove();},
  };
  return hand;
}
