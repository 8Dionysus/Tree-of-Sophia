// The world of the Tree (TOS-D-0100): the site's own address as one space. The Tree grows from the ground, a branch for
// every stand, its leaves lit where the Tree already holds a stand's identity; the stands' names hang at their branch
// tips. What waits for the person (proposals in review), the path walked and the step to take next live in the same
// space: a mark at a branch, stones along the roots, a branch turned toward the eye. The screen is a function of the
// world's data and the camera (constructor/sky-camera.mjs), so an agent reads and predicts it exactly (tosWorld,
// tos.world.*). The motion of the living canopy is independent of the pose and never moves a navigation target.
import {skyField,releaseSky} from './world-sky.mjs';
import {worldPaint,canopy,animate} from './world-paint.mjs';
import {cameraFrame,projectPoint} from '../../constructor/sky-camera.mjs';
import {bezier,growTree,pathStones,treePoints} from './world-grow.mjs';

const TAU=Math.PI*2;
const clamp=(value,low,high)=>Math.min(high,Math.max(low,value));
const ease=t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2;
const lerp=(a,b,t)=>a+(b-a)*t;
const angleTo=(from,to)=>{let d=(to-from)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return from+d;};
const make=(tag,className,text)=>{const node=document.createElement(tag);if(className)node.className=className;if(text!==undefined)node.textContent=text;return node;};

/** The camera's limits: how far the Tree may tilt and how near it may come. */
export const LIMITS=Object.freeze({pitch:[-.12,.55],zoom:[.62,2.8]});
/** The pose the Tree rests in before the person turns it: a little from the side and from above, as one meets a tree on a hill. */
export const REST=Object.freeze({yaw:-.42,pitch:.09,zoom:1});

/**
 * The yaw the Tree rests at: the turn that shows every branch at its widest, so no branch points straight at the eye or
 * away from it and reads as a second trunk. Searched over a full turn in small steps; ties keep the turn nearest REST.
 */
export function restYaw(tree){
  const azimuths=tree.branches.map(branch=>{const [p0,,,p3]=branch.curve;return Math.atan2(p3[2]-p0[2],p3[0]-p0[0]);});
  if(!azimuths.length)return REST.yaw;
  let best=REST.yaw,score=-1;
  for(let k=0;k<180;k++){
    const yaw=REST.yaw+(k%2?1:-1)*Math.ceil(k/2)*Math.PI/90;
    const value=Math.min(...azimuths.map(a=>Math.abs(Math.cos(a+yaw))));
    if(value>score+1e-6){score=value;best=yaw;}
  }
  return best;
}

/** The yaw that turns a branch toward the eye and a little to the side it already leans to. */
export function facingYaw(tree,id,current=REST.yaw){
  const azimuth=branch=>{const [p0,,,p3]=branch.curve;return Math.atan2(p3[2]-p0[2],p3[0]-p0[0]);};
  const branch=tree.branches.find(item=>item.id===id);if(!branch)return current;
  const own=azimuth(branch),others=tree.branches.filter(item=>item!==branch).map(azimuth);
  // The chosen branch runs .3–1.1 rad out of the screen's plane toward the eye, right or left; among those turns, the
  // one that leaves the other branches widest, then the one nearest the present turn.
  let best=current,score=-Infinity;
  for(const side of [1,-1])for(let k=0;k<=20;k++){
    const out=.3+.8*k/20,yaw=angleTo(current,(side>0?out:Math.PI-out)-own);
    const spread=Math.min(Math.cos(out),...others.map(a=>Math.abs(Math.cos(a+yaw))));
    const value=Math.min(spread,.5)-Math.abs(yaw-current)*.012;
    if(value>score){score=value;best=yaw;}
  }
  return best;
}

/** The middle and extent of the Tree, for framing. */
const extents=new WeakMap();
export function treeBounds(tree){
  if(extents.has(tree))return extents.get(tree);
  const points=treePoints(tree),low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
  for(const point of points)for(let i=0;i<3;i++){low[i]=Math.min(low[i],point[i]);high[i]=Math.max(high[i],point[i]);}
  const bounds={center:low.map((value,i)=>(value+high[i])/2),size:high.map((value,i)=>value-low[i])};
  extents.set(tree,bounds);return bounds;
}

/**
 * The camera frame of a pose: the Tree framed in the free area, turned and tilted, nearer by zoom, its middle moved
 * toward `focus` (a world point) when a branch is chosen. The same function draws the page and answers an agent.
 */
export function worldFrame(tree,{yaw=REST.yaw,pitch=REST.pitch,zoom=REST.zoom,focus=null,lean=0}={},viewport){
  const {center,size}=treeBounds(tree),span=Math.max(size[0],size[2])*.86;
  const fit=Math.min(820/Math.max(1,span),500/Math.max(1,size[1]));
  // A longer lens keeps rear shoots above their grafts. At close range vertical travel also pans
  // between crown and roots, so both remain reachable at every azimuth and magnification.
  const axis=[0,center[1],0],height=viewport.bottom-viewport.top;
  const stretchY=clamp(height*1.6/Math.max(1,viewport.right-viewport.left),1,1.86);
  const tilt=(pitch-REST.pitch)/(pitch<REST.pitch?REST.pitch-LIMITS.pitch[0]:LIMITS.pitch[1]-REST.pitch);
  const aim=focus?Math.min(.9,lean*clamp(1+(zoom-1)*5,1,8.8))*(1-tilt*tilt):0;
  const middle=aim?axis.map((value,i)=>lerp(value,focus[i],aim)):axis;
  const frame=cameraFrame({yaw,pitch:(.02+.082*tilt)*stretchY,zoom,center:middle,fit,viewport,stretchX:1,stretchY,focal:4800});
  const end=projectPoint(frame,tree.trunk[tilt<0?3:0]);
  const margin=height*.09;
  frame.pan.y=tilt<0?-tilt*Math.max(0,viewport.top+margin-end.y):tilt*Math.min(0,viewport.bottom-margin-end.y);
  return frame;
}

/** Keep names in tier order within their column. Of the available positions, prefer a short
 * guide and a clear gap in the crown. Reserve room for all remaining labels before placing each. */
export function settleLabels(labels,foliage,top,bottom){
  for(const side of ['left','right']){
    const group=labels.filter(l=>l.side===side).sort((a,b)=>b.tier-a.tier);
    const gap=Math.max(0,Math.min(48,(bottom-top)/Math.max(1,group.length-1)));
    let floor=top;
    for(const [i,label] of group.entries()){
      const ceiling=Math.max(floor,bottom-(group.length-i-1)*gap);
      const x=label.x-(side==='left'?label.w:0);
      const blocks=foliage.filter(c=>c.l<x+label.w&&c.r>x);
      const cost=y=>Math.abs(y-label.y)+blocks.reduce((s,c)=>s+Math.max(0,Math.min(y-c.t,c.b-y))*2,0);
      let best=clamp(label.y,floor,ceiling),score=cost(best);
      for(const c of blocks)for(const y of [c.t,c.b]){
        if(y<floor||y>ceiling)continue;
        const v=cost(y);if(v<score){best=y;score=v;}
      }
      label.y=best;floor=best+gap;
    }
  }
}

/** Where every name of the world stands on the screen in a frame: each stand at its branch tip, the crown, the path. */
export function worldLabels(tree,frame){
  return tree.branches.map(branch=>{const point=projectPoint(frame,branch.label);return {id:branch.id,x:point.x,y:point.y,z:point.z,d:point.d};});
}

/**
 * The world on the page. `host` receives the canvas and the names; `world` is the build's world (virtual:tos-world);
 * `copy()` gives the interface words; `enter(stand)` goes into a stand. Returns the handle the page and agents use.
 */
export function mountWorld({host,world,copy,title,enter,landscape='summit',miniature=null,reducedMotion=false,onFocus=()=>{}}){
  const tree=growTree(world),stands=new Map(world.stands.map(stand=>[stand.id,stand]));
  const canvas=make('canvas','world-canvas');canvas.setAttribute('aria-hidden','true');
  const names=make('ol','world-names');names.setAttribute('role','list');
  const crown=make('h1','world-crown'),stones=make('span','world-path');stones.hidden=true;
  const leaves=make('canvas','world-leaves');leaves.setAttribute('aria-hidden','true');
  const motion=make('button','world-motion');motion.type='button';
  const overview=make('button','world-reset','⛶');overview.type='button';overview.hidden=true;
  overview.addEventListener('click',()=>frameAll());
  const context=canvas.getContext('2d'),ink=leaves.getContext('2d');
  let width=1,height=1,ratio=1,leafRatio=1,detailSpace=0,detailSide=0,day=false,art=null,sky=null,scene=null;
  // One foreground clock. If painting takes more than half a frame, leave the other half to the reader.
  const interval=1000/30;
  let frameGap=0,paintCost=0,movingCost=0;
  let resumeLens=null,lens=null,pointed=null,paused=false,elapsed=0,lastTime=null,signal=null,idleFrame=0;
  const motionQuery=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const rest={...REST,yaw:restYaw(tree)};
  let pose={...rest,focus:null,lean:0},from=null,to=null,tweenStart=0,tweenMs=0;
  let grown=reducedMotion?1:0,growStart=0,frameRequest=0,focused=null,hovered=null;
  let quests=new Map(),path=null,next=null,dragging=null,touched=false;
  const listeners=new Set(),sizes=new Map();

  // Each history entry owns its camera. Returning through the stand's Tree link can
  // also recover that pose from this tab, even without the browser's back/forward cache.
  const key='tos.world.camera.v1';
  try{
    const nav=performance.getEntriesByType?.('navigation')[0]?.type;
    const via=new URLSearchParams(window.location.search).get('from');
    const prior=nav==='back_forward'?window.history.state?.treeCamera:null;
    resumeLens=prior?.lens;
    const saved=prior??(document.wasDiscarded||nav==='reload'||nav==='back_forward'||via?
      JSON.parse(window.sessionStorage.getItem(key)):null);
    if(saved&&[saved.yaw,saved.pitch,saved.zoom].every(Number.isFinite)){
      focused=stands.has(via)?via:stands.has(saved.focused)?saved.focused:null;
      const focus=Array.isArray(saved.focus)&&saved.focus.length===3&&saved.focus.every(Number.isFinite)?saved.focus:null;
      pose={yaw:saved.yaw,pitch:clamp(saved.pitch,...LIMITS.pitch),zoom:clamp(saved.zoom,...LIMITS.zoom),
        focus,lean:focus&&saved.lean===.1 ? .1 : 0};
      paused=saved.paused===true;grown=1;touched=true;
    }
  }catch{}
  function rememberPose(leaving=false){
    const snapshot={...pose,focused,paused};
    try{window.sessionStorage.setItem(key,JSON.stringify(snapshot));}catch{}
    if(leaving&&lens)snapshot.lens=lens.snapshot();
    if(leaving)try{window.history.replaceState({...window.history.state,treeCamera:snapshot,treeTheme:document.documentElement.dataset.siteTheme},'');}catch{}
  }
  on(kind=>{if(kind==='settle')rememberPose();});

  // ── the names: one link per stand at its branch tip, its detail unfolding only when the branch is chosen
  const items=new Map(tree.branches.map(branch=>{
    const stand=stands.get(branch.id),item=make('li','world-stand'),link=make('a','world-link');
    link.dataset.stand=stand.id;link.draggable=false;link.href=stand.href;
    const sign=make('div','world-sign'),inspect=make('span','world-inspect');
    const name=make('span','world-name'),quest=make('span','world-quest'),detail=make('span','world-detail'),fold=make('button','world-fold');
    const reason=make('span','world-reason'),summary=make('span','world-summary'),graft=make('span','world-graft');
    if(stand.total)name.style.setProperty('--held',`${stand.resolved/stand.total}turn`);
    fold.type='button';fold.setAttribute('aria-haspopup','dialog');
    quest.hidden=true;reason.hidden=true;fold.append(reason,summary,graft,inspect);detail.append(fold);
    // The stand's own small tree comes when its branch is first chosen, so the world loads none of them up front.
    let small=null;link.addEventListener('tos-open',()=>{if(small||!miniature)return;small=miniature(stand.id);if(small)fold.prepend(small);},{once:true});
    link.append(name,quest);sign.append(link,detail);item.append(sign);names.append(item);
    fold.addEventListener('click',()=>void examine(stand.id));
    fold.addEventListener('focus',()=>{if(!lens)hover(stand.id);});
    link.addEventListener('click',event=>{
      if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
      event.preventDefault();if(!event.detail||!panning)go(stand.id);
    });
    sign.addEventListener('pointerenter',e=>{if(!lens&&!contact&&e.pointerType!=='touch')hover(stand.id);});
    link.addEventListener('focus',()=>{touched=true;if(focused!==stand.id)choose(stand.id,{turn:false});});
    return [branch.id,{item,sign,link,name,quest,detail,fold,inspect,reason,summary,graft}];
  }));

  let measurePending=true,wordsPending=false;
  function words(){
    if(wordsPending)return;
    wordsPending=true;
    queueMicrotask(writeWords);
  }
  function writeWords(){
    wordsPending=false;
    if(disposed)return;
    const c=copy();motionLabel();overview.setAttribute('aria-label',overview.title=c.frame+' (O)');crown.replaceChildren(make('span','world-crown-name',title()),make('span','world-crown-line',c.tagline));
    for(const [id,parts] of items){
      const stand=stands.get(id);
      if(parts.link.getAttribute('href')!==stand.href)parts.link.href=stand.href;
      parts.name.textContent=c.title(stand);
      parts.inspect.textContent=c.inspect;
      parts.fold.setAttribute('aria-label',[c.inspect,c.title(stand)].join(' · '));
      parts.summary.textContent=c.summary(stand);parts.summary.hidden=!parts.summary.textContent;
      parts.graft.textContent=graftText(stand);parts.graft.hidden=!stand.total;
      const waiting=quests.get(id)??0;
      parts.quest.hidden=!waiting;parts.quest.textContent=waiting?String(waiting):'';parts.quest.title=waiting?c.waiting(waiting):'';
      parts.link.setAttribute('aria-label',[c.title(stand),parts.summary.textContent,parts.graft.textContent,waiting?c.waiting(waiting):'',next?.stand===id?next.text:''].filter(Boolean).join('. '));
      if(c.ring)parts.link.setAttribute('aria-description',stand.rings.map(r=>c.ring(r.kind,r.resolved,r.resolved+r.toMint)).join('. '));
      parts.reason.hidden=next?.stand!==id;parts.reason.textContent=next?.stand===id?next.text:'';
    }
    measurePending=true;
    if(path&&path.total&&path.done<path.total){stones.hidden=false;stones.textContent=c.path(path.done,path.total);}else stones.hidden=true;
    request();
  }

  function graftText(stand){
    const twig=pointed?.branch.id===stand.id?pointed.twig:null;
    if(twig&&copy().ring)return copy().ring(twig.kind,twig.resolved,twig.resolved+twig.toMint);
    return stand.total?copy().graft(stand.resolved,stand.total):'';
  }
  let water=null,loading=null,life=null,awakening=null;
  let clock=null,disposed=false;
  const clockReady=context&&ink?import('./world-orbit.mjs').then(({skyClock})=>{
    if(disposed)return;
    clock=skyClock();
    if(sky?.skyline)clock.attach(sky);
    return clock;
  },()=>null):null;
  function readColors(){
    if(!context||!ink)return;
    const noon=document.documentElement.dataset.siteTheme==='noon';
    if(landscape==='lake'&&!water){
      // On a first visit there is no request for the lake. A saved lake opens directly, without a flash of rock.
      loading??=import('./world-lake.mjs').then(module=>{
        water=module;
      },()=>{landscape='summit';}).then(()=>{
        loading=null;if(disposed)return;
        request();
      });
      return;
    }
    const lake=landscape==='lake'?water:null;
    if(art&&noon===day&&art.lake===lake)return;
    day=noon;
    art=worldPaint(day,tree,lake);motionLabel();startAmbient();
  }

  // Typography changes with the viewport and language. No layout reads during a camera turn.
  function measureNames(){
    let changed=false;
    for(const [id,parts] of items){
      const box=parts.sign.getBoundingClientRect();
      if(box.width&&box.width!==sizes.get(id)){sizes.set(id,box.width);changed=true;}
    }
    return changed;
  }
  // Stretch the last complete frame while the host is being resized. Never allocate a 1×1 scene for a hidden tab.
  let resizeTimer,wheelIdle,suspended=false,stale=false,recover=false;
  function resize(){
    const box=host.getBoundingClientRect(),resume=suspended;
    suspended=!box.width||!box.height;
    if(suspended){stopAmbient();return;}
    const density=Math.min(window.devicePixelRatio||1,2,Math.sqrt(3e6/(box.width*box.height)));
    if(width===box.width&&height===box.height&&density===ratio&&sky){if(recover||resume)request();startAmbient();return;}
    width=box.width;height=box.height;ratio=density;
    leafRatio=Math.min(ratio,1.5);
    const style=getComputedStyle(host);
    detailSpace=parseFloat(style.getPropertyValue('--world-detail-space'))||0;
    detailSide=Math.min(width*.33,parseFloat(style.getPropertyValue('--world-detail-side'))||0);
    measurePending=true;
    stale=true;scene=null;request();startAmbient();
  }
  function scheduleResize(){
    clearTimeout(resizeTimer);
    if(!sky||suspended)resize();
    else resizeTimer=setTimeout(resize,interval*3);
  }
  function sizeLayer(layer,density){
    const w=Math.max(1,Math.round(width*density)),h=Math.max(1,Math.round(height*density));
    if(layer.width!==w)layer.width=w;
    if(layer.height!==h)layer.height=h;
  }
  function restore(){
    if(disposed)return;
    recover=true;scene=null;sky?.finish?.();request();
  }
  // Context events do not bubble. Capture them on the host, including the replaceable background layers.
  host.addEventListener('contextlost',restore,true);
  host.addEventListener('contextrestored',restore,true);
  const viewport=()=>({left:detailSide,right:width,top:detailSpace?clamp(height*.14,84,130):Math.min(96,height*(detailSide ? .21 : .13)),bottom:height-Math.min(144,height*(detailSide ? .18 : .16))-detailSpace});
  const frameOf=(p=pose)=>worldFrame(tree,p,viewport());

  // The landscape is cached. The base layer, dial and words only change on camera, selection or data changes.
  const currents=tree.branches.filter(branch=>branch.twigs.some(twig=>twig.resolved));
  // A burst of hover events needs at most one foreground paint.
  let hoverFrame=0;
  function requestLeaves(){
    if(!hoverFrame&&!frameRequest)hoverFrame=requestAnimationFrame(now=>{
      hoverFrame=0;
      if(!disposed&&!contact&&!frameRequest&&!suspended&&!document.hidden&&grown===1){lastDraw=now;paintLeaves();}
    });
  }
  function paintLeaves(clear=true){
    if(hoverFrame){cancelAnimationFrame(hoverFrame);hoverFrame=0;}
    if(!scene)return;
    const start=performance.now();
    const clock=reducedMotion?null:elapsed;
    let trace=null;
    if(currents.length&&clock!==null){
      const age=clock-(signal?.start??0),cycle=Math.floor(age/5);
      const branch=currents[((signal?.index??0)+cycle)%currents.length];
      trace={branch,age:age%5};
    }
    if(clear)ink.clearRect(0,0,width,height);
    animate(ink,art,scene,clock,trace,pointed,reducedMotion?null:life);
    paintCost+=(performance.now()-start-paintCost)*.18;
  }
  function sceneSizeChanged(){
    const scale=Math.min(1,ratio);
    return sky.w!==Math.ceil(width*scale)||sky.h!==Math.ceil(height*scale);
  }
  function prepareSky(old){
    const scale=Math.min(1,ratio);
    // A restored pose already has a mature Tree. Draw its terrain now,
    // under the old page snapshot, so the return need not wait for a
    // worker to start and then replay the whole incoming fade.
    return skyField({width:Math.ceil(width*scale),height:Math.ceil(height*scale)},day,scale,Math.max(1,viewport().bottom-height*.092),art.lake,old||touched?null:field=>{
      if(disposed||sky!==field)return;
      if(!touched&&!paused&&!reducedMotion)for(const layer of field.node.querySelectorAll('canvas:not(.world-ground)')){
        layer.animate?.([{opacity:0},{opacity:1}],{duration:240,easing:'ease-out'});
      }
      clock?.attach(field);
    });
  }
  function draw(){
    if(disposed||suspended)return;
    // Shape the names during germination, after the first frame. A restored
    // Tree already needs its labels in the very first frame.
    const grow=ease(clamp(grown,0,1));
    const budding=tree.branches.some(branch=>grow>branch.at/1.36);
    if(names.hidden&&grown>0)names.hidden=false;
    if(measurePending&&budding){
      measurePending=false;measureNames();if(scene)scene.arrangement=null;
    }
    if(stale)sizeLayer(canvas,ratio);
    if(grow&&(stale||!scene?.grow||scene.growing!==(grown<1)))sizeLayer(leaves,grown<1?ratio:leafRatio);
    // Commit one palette per painted frame. Several changes can arrive before a single repaint.
    if(recover)art=null;
    readColors();
    const prior=scene?.pose===pose?scene:null;
    const frame=prior?.frame??frameOf();
    if(!art){place(frame);return;}
    if(recover||!sky||sky.art!==art||stale&&sceneSizeChanged()){
      sky?.finish?.();
      sky?.cancel?.();
      const old=sky;
      sky=prepareSky(old);
      sky.art=art;host.insertBefore(sky.node,canvas);if(sky.skyline)clock?.attach(sky);
      if(old){
        if(!stale&&!recover&&!reducedMotion&&!paused&&!document.hidden&&life&&sky.node.animate)life.crossSky(old,sky);
        else releaseSky(old.node,old.art===art);
      }
    }
    stale=recover=false;
    const base=projectPoint(frame,tree.trunk[0]);
    sky.fit(base.y);
    if(lens)return;
    const growing=grown<1,density=growing?ratio:leafRatio;
    context.setTransform(ratio,0,0,ratio,0,0);
    host.classList.toggle('is-close',pose.zoom>1.2);
    overview.hidden=Math.abs(pose.zoom-1)<.05&&Math.abs(pose.pitch-rest.pitch)<.02&&Math.abs(angleTo(pose.yaw,rest.yaw)-pose.yaw)<.1;
    art.ground(sky.node,base,width,height);
    const start=performance.now(),moving=growing||!!to||!!dragging||!!pinch;
    const chosen=hovered??focused;
    // No petioles, labels or branch strokes exist below the first graft.
    // Project them once they can enter the image.
    const order=budding?canopy(tree,frame,grow,prior?.order?.length?prior.order:null):[];
    const quick=!!dragging||!!pinch||!!wheelIdle||moving&&(frameGap>interval||movingCost>interval/2);
    // Use the same two surfaces throughout. During germination the dial stays
    // fixed behind the growing wood. At maturity the wood joins the dial
    // and the transparent layer is free to move just the leaves.
    if(!growing||!prior?.growing||prior.chosen!==chosen||prior.art!==art){
      context.clearRect(0,0,width,height);art.dial(context,frame,chosen);
    }
    scene={tree,frame,pose,order,grow,chosen,quick,width,height,growing,art,arrangement:prior?.arrangement};
    if(!grow)return;
    ink.setTransform(density,0,0,density,0,0);
    const wood=growing?ink:context;
    if(growing)wood.clearRect(0,0,width,height);
    art.plate(wood,frame,grow,chosen,order,quick);
    if(path?.total)pathStones(path.total).forEach((point,k)=>{
      const p=projectPoint(frame,point),r=Math.max(1.5,3.2*p.k);
      wood.fillStyle=k<path.done?art.gold:art.silver;wood.globalAlpha=(k<path.done?1:.6)*grow;
      wood.beginPath();wood.arc(p.x,p.y,r,0,TAU);wood.fill();
      if(k===path.done){wood.strokeStyle=art.gold;wood.lineWidth=1.2;wood.beginPath();wood.arc(p.x,p.y,r*2.1,0,TAU);wood.stroke();}
    });
    wood.globalAlpha=grow;
    for(const [id,count] of quests){
      const branch=tree.branches.find(item=>item.id===id);if(!branch||!count)continue;
      const p=projectPoint(frame,branch.tip),r=(7+2*Math.min(4,count))*p.k;
      wood.strokeStyle=art.gold;wood.lineWidth=1.4;wood.beginPath();wood.arc(p.x,p.y,r,0,TAU);wood.stroke();
    }
    wood.globalAlpha=1;
    if(budding)place(frame,wood);
    paintLeaves(!growing);
    if(moving)movingCost+=(performance.now()-start-movingCost)*.28;
  }

  // ── the names follow their branch tips
  // Use the same projected crowns for the renderer, predictions and pointer targets. A label cannot
  // escape through a toolbar or run beneath the detail card, even when its branch is outside a close-up.
  function layout(frame){
    const labels=worldLabels(tree,frame),chosen=hovered??focused;
    const order=scene?.frame===frame&&scene.order?.length?scene.order:canopy(tree,frame,1);
    const foliage=[];
    const edge=width<600?8:18,left=detailSide+edge,right=width-edge,mid=(right+left)/2;
    const top=width>740&&!detailSide?99:76;
    const bottom=height-(detailSide?84:detailSpace?213:205);
    for(const [i,label] of labels.entries()){
      const branch=tree.branches[i],limb=order.find(item=>item.branch===branch);
      label.anchor=limb.twigs.at(-1)?.tip??projectPoint(frame,branch.tip);
      const w=sizes.get(label.id)??136;
      let west=label.x,east=label.x;
      for(const {leaves} of limb.twigs){
        let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
        for(const {p} of leaves){
          l=Math.min(l,p.x);r=Math.max(r,p.x);t=Math.min(t,p.y);b=Math.max(b,p.y);
        }
        west=Math.min(west,l);east=Math.max(east,r);
        foliage.push({l:l-13,r:r+13,t:t-34,b:b+34});
      }
      label.side=label.x<projectPoint(frame,branch.curve[0]).x?'left':'right';
      label.x=label.side==='left'?Math.max(left+w,Math.min(west-26,mid-6)):Math.min(right-w,Math.max(east+26,mid+6));
      label.w=w;label.tier=branch.tier;
    }
    settleLabels(labels,foliage,top,bottom);
    return {labels,chosen};
  }
  function place(frame,pen=context){
    const chosen=hovered??focused;
    const cached=scene?.frame===frame&&scene.arrangement;
    const arrangement=cached&&cached.chosen===chosen?cached:layout(frame);
    if(scene?.frame===frame)scene.arrangement=arrangement;
    const {labels}=arrangement,nearest=Math.max(...labels.map(label=>label.z));
    for(const label of labels){
      const parts=items.get(label.id),branch=tree.branches.find(item=>item.id===label.id);
      const shown=clamp((ease(grown)-branch.at/1.36-.21)/.13,0,1);
      // A transform would pin the fixed detail to its branch instead of the viewport on a phone.
      if(cached!==arrangement){
        parts.item.style.left=`${label.x.toFixed(1)}px`;
        parts.item.style.top=`${label.y.toFixed(1)}px`;
      }
      // A name stands on the side its branch reaches to, so it never covers the branch's own leaves.
      if(parts.item.dataset.side!==label.side)parts.item.dataset.side=label.side;
      if(art&&shown>0&&label.anchor.y>0&&label.anchor.y<height&&label.anchor.x>0&&label.anchor.x<width){
        const p=label.anchor,dir=label.side==='left'?1:-1,dy=p.y-label.y;
        pen.globalAlpha=shown*(label.id===chosen?.82:.55);
        pen.strokeStyle=art.gold;pen.lineWidth=.8;
        pen.beginPath();pen.moveTo(p.x,p.y);
        if((p.x-label.x)*dir>0){
          pen.lineTo(label.x+14*dir,label.y);pen.lineTo(label.x,label.y);
        }else if(Math.abs(dy)>22){
          // Narrow screens can put the shoot directly above the lettering.
          pen.lineTo(label.x+dir*8,label.y+Math.sign(dy)*22);
        }
        pen.stroke();
        pen.globalAlpha=1;
      }
      const open=chosen===label.id;
      parts.item.style.opacity=String(shown*(open?1:clamp(1+(label.z-nearest)/1800,.82,1)));
      parts.item.style.visibility=shown?'visible':'hidden';
      parts.item.style.zIndex=String(open?5000:Math.round(1000+label.z));
      if(open&&!parts.item.classList.contains('is-open'))parts.link.dispatchEvent(new Event('tos-open'));
      parts.item.classList.toggle('is-open',open);
    }
  }

  // At rest only the transparent foreground advances. The camera's settled promise is independent of this clock.
  function motionLabel(){
    motion.hidden=reducedMotion||!art;
    motion.dataset.paused=String(paused);
    motion.title=paused?copy().resume:copy().pause;
    motion.setAttribute('aria-label',motion.title);
    host.classList.toggle('is-still',paused||reducedMotion);
  }
  function stopAmbient(){
    if(idleFrame)cancelAnimationFrame(idleFrame);
    idleFrame=0;lastTime=lastFrame=null;
  }
  function startAmbient(){
    if(disposed||suspended||idleFrame||lens||!art||paused||reducedMotion||document.hidden||!host.isConnected)return;
    if(!life){
      awakening??=import('./world-motion.mjs').then(module=>{life=module;startAmbient();},()=>{awakening=null;});
      return;
    }
    idleFrame=requestAnimationFrame(breathe);
  }
  let lastFrame=null,lastDraw=null;
  function breathe(now){
    idleFrame=0;
    if(lastTime===null)lastTime=now;
    if(lastFrame!==null){
      const dt=now-lastFrame;
      frameGap+=(dt-frameGap)*(dt>frameGap?.24:.08);
    }
    lastFrame=now;
    if(now-lastTime>=(frameRequest?interval:Math.max(interval,frameGap*1.3,2*paintCost))-1){
      elapsed+=(now-lastTime)/1000;lastTime=now;
      if(!contactTimer&&!frameRequest&&lastDraw!==now&&grown===1)paintLeaves();
    }
    startAmbient();
  }
  function visibility(){
    if(document.hidden){clearContact();stopAmbient();sky?.finish?.();return;}
    // Some embedded views discard backing stores without dispatching context events.
    const plate=sky?.node.firstChild?.getContext('2d');
    if(sky?.skyline&&plate&&(plate.isContextLost?.()||!plate.getImageData(0,0,1,1).data[3]))restore();
    resize();request();startAmbient();
  }
  function updateMotion(){
    if(reducedMotion||paused){
      sky?.finish?.();stopAmbient();
      if(grown<1){grown=1;queueMicrotask(()=>emit('grown'));}
      if(to){pose=to;interrupt();}
    }else startAmbient();
    motionLabel();draw();
  }
  function preference(event){reducedMotion=event.matches;updateMotion();}
  motion.addEventListener('click',()=>{paused=!paused;updateMotion();});
  motionQuery?.addEventListener('change',preference);
  document.addEventListener('visibilitychange',visibility);

  function tick(now){
    lastDraw=now;let more=false;
    if(grown<1){
      if(!growStart)growStart=now;
      grown=clamp((now-growStart)/2200,0,1);more=grown<1;
      // The suggested branch belongs in this final, full-detail frame.
      // Keep the request pending so the suggestion does not paint it twice.
      if(!more)emit('grown');
    }
    frameRequest=0;
    if(to){
      const t=clamp((now-tweenStart)/Math.max(1,tweenMs),0,1),k=ease(t);
      pose={yaw:lerp(from.yaw,to.yaw,k),pitch:lerp(from.pitch,to.pitch,k),zoom:lerp(from.zoom,to.zoom,k),focus:from.focus&&to.focus?from.focus.map((v,i)=>lerp(v,to.focus[i],k)):to.focus??from.focus,lean:lerp(from.lean,to.lean,k)};
      if(t>=1){pose={...to};to=null;emit('settle');}else more=true;
    }
    draw();
    if(more)request();
  }
  const request=()=>{if(!disposed&&!frameRequest)frameRequest=requestAnimationFrame(tick);};
  /** The pose a turn to `target` ends in: the camera's limits hold for a move and for its prediction alike. */
  const limited=target=>{const goal={...pose,...target};goal.pitch=clamp(goal.pitch,...LIMITS.pitch);goal.zoom=clamp(goal.zoom,...LIMITS.zoom);return goal;};
  function moveTo(target,ms=720){
    sky?.finish?.();
    const goal=limited(target);
    if(reducedMotion||paused||ms<=0){pose=goal;to=null;draw();emit('settle');return Promise.resolve();}
    from={...pose};to=goal;tweenStart=performance.now();tweenMs=ms;request();
    return new Promise(done=>{const off=on(kind=>{if(kind==='settle'){off();done();}});});
  }
  // A person's hand takes the camera from a running ease: the ease ends where it stands, and whoever waited for it hears so.
  function interrupt(){if(!to)return;to=null;emit('settle');}
  function emit(kind,detail){for(const listener of [...listeners])listener(kind,detail);}
  function on(listener){listeners.add(listener);return ()=>listeners.delete(listener);}

  function hover(id,hit=null){
    if(hovered===id&&pointed?.twig===hit?.twig)return;
    const old=hovered;hovered=id;pointed=hit?.twig?hit:null;
    if(old&&old!==id)items.get(old).graft.textContent=graftText(stands.get(old));
    if(id)items.get(id).graft.textContent=graftText(stands.get(id));
    if(id)sound(pointed&&old===id?'unfold':'space.hover',id);
    if(old===id)requestLeaves();else request();
  }
  function choose(id,{turn=true,duration}={}){
    if(!stands.has(id))return Promise.resolve();
    if(hovered&&hovered!==id)hover(null);
    const changed=focused!==id;focused=id;onFocus(id);if(changed)sound('space.select',id);
    const branch=tree.branches.find(item=>item.id===id),middle=bezier(branch.curve,.8);
    if(changed&&currents.includes(branch)&&!paused&&!reducedMotion)signal={index:currents.indexOf(branch),start:elapsed};
    if(!turn)request();
    return turn?moveTo({yaw:facingYaw(tree,id,pose.yaw),pitch:REST.pitch,zoom:Math.max(pose.zoom,1.025),focus:middle,lean:.10},duration):Promise.resolve();
  }
  function frameAll(){touched=true;cancelEntry();hover(null);focused=null;if(document.activeElement?.closest?.('.world-link'))document.activeElement.blur();onFocus(null);sound('space.settle');return moveTo({...rest,yaw:angleTo(pose.yaw,rest.yaw),focus:pose.focus,lean:0});}
  function step(delta){
    touched=true;cancelEntry();hover(null);
    const ids=tree.branches.map(branch=>branch.id),at=ids.indexOf(focused);
    const nextIndex=at<0?(delta>0?0:ids.length-1):(at+delta+ids.length)%ids.length;
    // The name takes the keyboard focus only if nothing newer (the overview, another step, a hand) came first.
    const ticket=entry;
    return choose(ids[nextIndex]).then(()=>{if(ticket===entry)items.get(ids[nextIndex])?.link.focus({preventScroll:true});});
  }
  // Only the latest way in leads anywhere: a newer entry, a step, a turn by hand or a step back cancels the flight before it.
  let entry=0,entered=false;
  // A press belongs to the current image of the branch. Keep its glint on
  // a small independent layer, even while another document is starting.
  let contact=null,contactTimer;
  function clearContact(){
    clearTimeout(contactTimer);contactTimer=null;
    if(contact){
      contact.node.remove();
      contact.link.classList.remove('is-pressed');
      names.classList.remove('has-contact');
      contact=null;
    }
  }
  function fadeContact(){
    if(contact&&!contactTimer)contactTimer=setTimeout(clearContact,720);
  }
  const tip=id=>projectPoint(scene?.frame??frameOf(),tree.branches.find(b=>b.id===id).tip);
  function light(id,point){
    clearContact();
    const node=make('span','world-contact');
    node.setAttribute('aria-hidden','true');
    node.style.left=point.x+'px';node.style.top=point.y+'px';
    const {link}=items.get(id);
    link.classList.add('is-pressed');
    names.classList.add('has-contact');
    host.append(node);
    contact={id,node,point,link};
  }
  const cancelEntry=()=>{entry++;clearContact();};
  // Back from the stand through the browser's history, the page is the one left: the door opens again.
  const reopen=event=>{if(event.persisted){entered=false;cancelEntry();visibility();}};
  window.addEventListener('pageshow',reopen);
  async function go(id,point){
    const stand=stands.get(id);if(!stand||entered)return;
    const ticket=++entry;
    touched=true;interrupt();
    // Coalesce commands in the same task, without waiting for a turn or an interstitial.
    await Promise.resolve();
    if(disposed||ticket!==entry||entered)return;
    entered=true;
    focused=id;onFocus(id);rememberPose(true);
    sound('door.open',id);
    // The light follows the touched branch, or the specimen under the magnifier.
    // Keyboard and name activations start on the same crown.
    const box=lens?.querySelector('.lens-tree')?.getBoundingClientRect();
    const origin=point??(box?{x:box.x+box.width/2,y:box.y+box.height/2}:contact?.id===id?contact.point:tip(id));
    if(!lens&&contact?.id!==id)light(id,origin);
    // Navigation can be cancelled. Nothing here gates the next tap or the URL.
    fadeContact();
    try{await enter(stand,{paused:paused||reducedMotion,origin});}
    finally{entered=false;}
  }
  // The inspection button alone opens the lens. Names and branches always open their stand.
  async function examine(id,resume){
    if(lens||entered)return;
    touched=true;const ticket=++entry;
    const fold=items.get(id).fold;
    fold.setAttribute('aria-busy','true');
    const module=await import('./world-lens.mjs').catch(()=>null);
    fold.removeAttribute('aria-busy');
    if(ticket!==entry||!host.isConnected)return;
    if(!module||typeof HTMLDialogElement==='undefined')return resume?undefined:void go(id);
    interrupt();stopAmbient();
    const pick=key=>{
      if(focused!==key){focused=key;onFocus(key);sound('space.select',key,0);}
    };
    const close=key=>{
      lens=null;host.classList.remove('is-near');host.append(motion);
      hover(null);draw();startAmbient();
      sound('space.settle');
      items.get(key).fold.focus({preventScroll:true});
      rememberPose();
    };
    sky?.finish?.();if(!resume)sound('unfold',id);
    lens=module.openLens({host,stands:[...stands.values()],id,copy:copy(),pick,close,sound,motion,go,resume});
    host.classList.add('is-near');
  }
  function sound(event,key,position){
    if(window.navigator?.userActivation?.hasBeenActive===false)return;
    const branch=key&&tree.branches.find(b=>b.id===key);
    const pan=position??(branch?clamp(1.6*(projectPoint(scene?.pose===pose?scene.frame:frameOf(),branch.tip).x/width-.5),-.8,.8):0);
    document.dispatchEvent(new CustomEvent('tos-sound',{detail:{event,by:'person',key,pan}}));
  }

  // ── the person's hands: drag turns, two fingers pinch nearer or farther, the wheel brings nearer, a tap enters
  // A drag can start on a name. Capture there so a tap still follows the real link, while
  // a pan or pinch consumes the synthetic click the browser sends after pointerup.
  const pointers=new Map();let pinch=null,panning=false;
  function gesture(type,fn,options){
    canvas.addEventListener(type,fn,options);
    for(const {link} of items.values())link.addEventListener(type,fn,options);
  }
  const spread=()=>{const [a,b]=[...pointers.values()];return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));};
  gesture('pointerdown',event=>{
    if(event.button!==0)return;touched=true;cancelEntry();interrupt();
    // Focus must not move to a different branch at the start of a pan. A tap still activates its link.
    if(event.currentTarget!==canvas)event.preventDefault();
    sky?.finish?.();pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});event.currentTarget.setPointerCapture?.(event.pointerId);
    // A second finger turns the drag into a pinch; the turn made so far stays, and no click is read from it.
    panning=pointers.size>=2;
    if(pointers.size===2){dragging=null;pinch={spread:spread(),zoom:pose.zoom};return;}
    if(pointers.size===1&&!pinch){
      const x=event.clientX,y=event.clientY,link=event.currentTarget===canvas?null:event.currentTarget;
      const branch=link?null:branchAt(x,y)?.branch;
      dragging={id:event.pointerId,x,y,yaw:pose.yaw,pitch:pose.pitch,branch,threshold:event.pointerType==='touch'?9:4};
      if(branch)light(branch.id,{x,y});
      else if(link&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey)light(link.dataset.stand,tip(link.dataset.stand));
    }
  });
  gesture('pointermove',event=>{
    if(pointers.has(event.pointerId))pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    if(pinch){if(pointers.size>=2){pose={...pose,zoom:clamp(pinch.zoom*spread()/pinch.spread,...LIMITS.zoom)};request();}return;}
    if(dragging&&event.pointerId===dragging.id){
      const dx=event.clientX-dragging.x,dy=event.clientY-dragging.y;
      if(!panning&&Math.hypot(dx,dy)<dragging.threshold)return;
      interrupt();pose={...pose,yaw:dragging.yaw+dx*.0065,pitch:clamp(dragging.pitch-dy*.0035,...LIMITS.pitch)};
      if(!panning){panning=true;clearContact();hover(null);sound('space.turn');}
      request();return;
    }
    // A preview stays reachable while crossing the gap between its name and its card.
    if(!pointers.size&&!to&&!contact&&event.currentTarget===canvas&&event.pointerType!=='touch'){
      const hit=branchAt(event.clientX,event.clientY);
      canvas.classList.toggle('on-branch',!!hit);
      hover(hit?.branch.id??hovered,hit);
    }
  });
  const lift=event=>{
    pointers.delete(event.pointerId);
    // A pinch ends when a finger lifts; the one left on the glass does not start a turn until it too is lifted.
    if(pinch){if(pointers.size<2){pinch=null;request();emit('settle');}return true;}
    return false;
  };
  const release=event=>{
    if(lift(event)||!dragging||event.pointerId!==dragging.id)return;
    const {x,y,threshold,branch}=dragging;
    panning||=Math.hypot(event.clientX-x,event.clientY-y)>=threshold;
    dragging=null;
    if(panning){clearContact();request();emit('settle');return;}
    if(event.currentTarget!==canvas){
      // A mouse click follows pointerup, unless the browser consumed it.
      fadeContact();
      if(event.pointerType==='touch'){
        // A swipe can suppress the next synthetic click. Consume it if it does arrive.
        panning=true;void go(event.currentTarget.dataset.stand);
      }
      return;
    }
    // Choose the branch the finger landed on. Wind, a moving pointer and a second
    // paint between press and release cannot turn this tap into a different choice.
    if(branch)void go(branch.id,{x,y});
    else hover(null);
  };
  gesture('pointerup',release);
  const cancelDrag=event=>{
    if(!pointers.has(event.pointerId))return;
    clearContact();lift(event);if(dragging?.id===event.pointerId)dragging=null;request();
  };
  gesture('pointercancel',cancelDrag);
  gesture('lostpointercapture',cancelDrag);
  const leave=event=>{if(!dragging&&!contact&&event.pointerType!=='touch')hover(null);};
  host.addEventListener('pointerleave',leave);
  gesture('wheel',event=>{
    sky?.finish?.();event.preventDefault();touched=true;cancelEntry();interrupt();
    const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?height:1);
    pose={...pose,zoom:clamp(pose.zoom*Math.exp(-clamp(delta,-240,240)*.0014),...LIMITS.zoom)};
    clearTimeout(wheelIdle);
    wheelIdle=setTimeout(()=>{wheelIdle=null;request();if(!to)emit('settle');},interval*3);
    request();
  },{passive:false});

  // Measure to the projected strokes, including each twig, not only to the
  // vertices of the curve. A gap between samples must not swallow a tap at high zoom.
  function branchAt(x,y){
    const frame=scene?.frame??frameOf();
    let best=null,distance=26**2;
    function segment(ax,ay,bx,by,branch,twig){
      const dx=bx-ax,dy=by-ay;
      const t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1),0,1);
      const d=(x-ax-dx*t)**2+(y-ay-dy*t)**2;
      if(d<distance){best={branch,twig};distance=d;}
    }
    function curve(branch,twig,amount){
      const path=(twig??branch).curve,begin=twig?0:.1;
      if(amount<=begin)return;
      let a=projectPoint(frame,bezier(path,begin));
      const steps=twig?5:12;
      for(let i=1;i<=steps;i++){
        const b=projectPoint(frame,bezier(path,lerp(begin,amount,i/steps)));
        segment(a.x,a.y,b.x,b.y,branch,twig);a=b;
      }
    }
    for(const {branch,amount,twigs} of scene?.order??canopy(tree,frame,ease(grown))){
      curve(branch,null,amount);
      for(const {twig,extension,leaves} of twigs){
        curve(branch,twig,extension);
        if(extension<=.55)continue;
        for(const spot of leaves)segment(spot.u,spot.v,spot.x,spot.y,branch,twig);
      }
    }
    return best;
  }

  const observer=new ResizeObserver(scheduleResize);observer.observe(host);
  const themeWatch=new MutationObserver(()=>{
    if((document.documentElement.dataset.siteTheme==='noon')===day)return;
    request();
  });
  themeWatch.observe(document.documentElement,{attributes:true,attributeFilter:['data-site-theme']});
  // Measure the empty viewport once, before text and controls force layout.
  resize();readColors();
  // Give the terrain a head start while the browser shapes the names.
  if(!suspended&&art){
    sky=prepareSky(null);sky.art=art;
    host.append(sky.node);
  }
  names.hidden=grown===0&&!!art;
  host.append(canvas,leaves,crown,names,stones,motion,overview);
  // Fold the initial suggestion, path and language into one text layout.
  words();
  if(focused&&resumeLens?.id===focused)void examine(focused,resumeLens);
  // Reading fonts.ready here forces synchronous layout of the empty signs.
  const fontsChanged=()=>{
    if(disposed||measurePending)return;
    if(suspended||names.hidden||lens){measurePending=true;return;}
    if(!measureNames())return;
    if(scene)scene.arrangement=null;
    request();
  };
  document.fonts?.addEventListener?.('loadingdone',fontsChanged);
  if(reducedMotion)queueMicrotask(()=>emit('grown'));

  // ── the handle: the page sets what waits, the path and the next step; an agent reads and moves the same world
  const handle={
    tree,clock:clockReady,
    setLandscape(value){
      if(value===landscape)return;
      landscape=value;request();
      sound(value==='lake'?'space.settle':'unfold');
    },
    /** Proposals waiting for the person, by stand id. */
    setQuests(byStand){quests=new Map(Object.entries(byStand??{}).filter(([id,count])=>stands.has(id)&&count>0));words();},
    /** The path walked: {done, total} or null. */
    setPath(value){path=value&&value.total?{done:clamp(value.done|0,0,value.total),total:value.total|0}:null;words();},
    /** The suggested branch, without changing the camera. */
    setNext(value){next=value&&stands.has(value.stand)?value:null;words();},
    words,choose:(id,options)=>{cancelEntry();return choose(id,options);},step,frame:frameAll,enter:go,
    turn:({yaw,pitch,zoom}={},ms)=>moveTo({...(Number.isFinite(yaw)?{yaw}:{}),...(Number.isFinite(pitch)?{pitch}:{}),...(Number.isFinite(zoom)?{zoom}:{})},ms),
    zoomBy:k=>moveTo({zoom:pose.zoom*k},260),
    camera:()=>({yaw:pose.yaw,pitch:pose.pitch,zoom:pose.zoom,lean:pose.lean,focus:pose.focus,viewport:viewport()}),
    /** What the world shows now: each stand with its screen place, its graft, what waits there; the path and the next step. */
    look(){
      const frame=scene?.pose===pose?scene.frame:frameOf();
      return {
        focused,hovered,next,path,camera:handle.camera(),settled:!to&&grown>=1,
        stands:layout(frame).labels.map(label=>{
          const stand=stands.get(label.id),visible=label.x>=0&&label.x<=width&&label.y>=0&&label.y<=height;
          return {id:label.id,title:copy().title(stand),href:stand.href,x:Math.round(label.x),y:Math.round(label.y),side:label.side,depth:Math.round(label.z),visible,
            resolved:stand.resolved,total:stand.total,rings:stand.rings,waiting:quests.get(label.id)??0};
        }),
      };
    },
    /** Where a stand's name will stand after a turn to `pose`, before the turn is made. */
    predict(id,target={}){const p=layout(frameOf(limited(target))).labels.find(label=>label.id===id);return p?{x:Math.round(p.x),y:Math.round(p.y)}:null;},
    settled:()=>!to&&grown>=1,
    /** Whether the reader has already turned or chosen: the world then makes no turn of its own. */
    touched:()=>touched,
    on,
    destroy(){
      disposed=true;cancelEntry();clearTimeout(resizeTimer);clearTimeout(wheelIdle);clock?.destroy();stopAmbient();
      host.removeEventListener('pointerleave',leave);
      host.removeEventListener('contextlost',restore,true);host.removeEventListener('contextrestored',restore,true);
      motionQuery?.removeEventListener('change',preference);document.removeEventListener('visibilitychange',visibility);
      document.fonts?.removeEventListener?.('loadingdone',fontsChanged);
      window.removeEventListener('pageshow',reopen);observer.disconnect();themeWatch.disconnect();
      if(frameRequest)cancelAnimationFrame(frameRequest);
      if(hoverFrame)cancelAnimationFrame(hoverFrame);
      sky?.cancel?.();sky?.finish?.();if(sky)releaseSky(sky.node);lens?.close();lens?.remove();host.replaceChildren();listeners.clear();
    },
  };
  return handle;
}
