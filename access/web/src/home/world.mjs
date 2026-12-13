// The world of the Tree (TOS-D-0100): the site's own address as one space. The Tree grows from the ground, a branch for
// every stand, its leaves lit where the Tree already holds a stand's identity; the stands' names hang at their branch
// tips. What waits for the person (proposals in review), the path walked and the step to take next live in the same
// space: a mark at a branch, stones along the roots, a branch turned toward the eye. The screen is a function of the
// world's data and the camera (constructor/sky-camera.mjs), so an agent reads and predicts it exactly (tosWorld,
// tos.world.*). Nothing moves while nothing changes: the Tree grows in once, the camera eases only when turned, and
// reduced motion skips both.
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
export const REST=Object.freeze({yaw:-.42,pitch:.16,zoom:1});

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
  // The chosen branch runs .3–.8 rad out of the screen's plane toward the eye, right or left; among those turns, the
  // one that leaves the other branches widest, then the one nearest the present turn.
  let best=current,score=-Infinity;
  for(const side of [1,-1])for(let k=0;k<=20;k++){
    const out=.3+.5*k/20,yaw=angleTo(current,(side>0?out:Math.PI-out)-own);
    const spread=others.length?Math.min(...others.map(a=>Math.abs(Math.cos(a+yaw)))):1;
    const value=Math.min(spread,.5)-Math.abs(yaw-current)*.05;
    if(value>score){score=value;best=yaw;}
  }
  return best;
}

/** The middle and extent of the Tree, for framing. */
export function treeBounds(tree){
  const points=treePoints(tree),low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
  for(const point of points)for(let i=0;i<3;i++){low[i]=Math.min(low[i],point[i]);high[i]=Math.max(high[i],point[i]);}
  return {center:low.map((value,i)=>(value+high[i])/2),size:high.map((value,i)=>value-low[i])};
}

/**
 * The camera frame of a pose: the Tree framed in the free area, turned and tilted, nearer by zoom, its middle moved
 * toward `focus` (a world point) when a branch is chosen. The same function draws the page and answers an agent.
 */
export function worldFrame(tree,{yaw=REST.yaw,pitch=REST.pitch,zoom=REST.zoom,focus=null,lean=0}={},viewport){
  const {center,size}=treeBounds(tree),span=Math.max(size[0],size[2])*.86;
  const fit=Math.min(820/Math.max(1,span),500/Math.max(1,size[1]));
  const middle=focus?center.map((value,i)=>lerp(value,focus[i],lean)):center;
  return cameraFrame({yaw,pitch,zoom,center:middle,fit,viewport,stretchX:1,stretchY:1});
}

/**
 * Names that would cover each other move apart: the nearer name (larger z) keeps its place, a farther one steps down
 * (or up, whichever is shorter) just clear of it. `boxes`: {id, x, y, w, h, side, z}; returns id → vertical shift.
 */
export function settleLabels(boxes,gap=6){
  const placed=[],shift={};
  const span=box=>box.side==='left'?[box.x-box.w,box.x]:[box.x,box.x+box.w];
  for(const box of [...boxes].sort((a,b)=>b.z-a.z)){
    let dy=0;
    for(let round=0;round<boxes.length;round++){
      const [l,r]=span(box),hit=placed.find(other=>{const [ol,or]=span(other);return l<or&&r>ol&&box.y+dy<other.y+other.dy+other.h&&box.y+dy+box.h>other.y+other.dy;});
      if(!hit)break;
      const down=hit.y+hit.dy+hit.h+gap-(box.y+dy),up=hit.y+hit.dy-gap-box.h-(box.y+dy);
      dy+=Math.abs(up)<down?up:down;
    }
    shift[box.id]=dy;placed.push({...box,dy});
  }
  return shift;
}

/** Where every name of the world stands on the screen in a frame: each stand at its branch tip, the crown, the path. */
export function worldLabels(tree,frame){
  return tree.branches.map(branch=>{const point=projectPoint(frame,branch.label);return {id:branch.id,x:point.x,y:point.y,z:point.z,d:point.d};});
}

function rgbOf(context,color,fallback){
  context.fillStyle='#000';context.fillStyle=color||fallback;const value=context.fillStyle;
  if(/^#[0-9a-f]{6}$/i.test(value))return [1,3,5].map(i=>parseInt(value.slice(i,i+2),16));
  const match=/rgba?\(([^)]+)\)/.exec(value);return match?match[1].split(',').slice(0,3).map(Number):[200,200,200];
}
const rgba=(c,a)=>`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${clamp(a,0,1).toFixed(3)})`;

function glowSprite(color,core){
  const size=64,canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const g=canvas.getContext('2d');if(!g)return canvas;
  const light=g.createRadialGradient(size/2,size/2,0,size/2,size/2,size/2);
  light.addColorStop(0,rgba(core,1));light.addColorStop(.18,rgba(color,.9));light.addColorStop(.42,rgba(color,.22));light.addColorStop(1,rgba(color,0));
  g.fillStyle=light;g.fillRect(0,0,size,size);return canvas;
}

/**
 * The world on the page. `host` receives the canvas and the names; `world` is the build's world (virtual:tos-world);
 * `copy()` gives the interface words; `enter(stand)` goes into a stand. Returns the handle the page and agents use.
 */
export function mountWorld({host,world,copy,title,enter,miniature=null,reducedMotion=false,onFocus=()=>{}}){
  const tree=growTree(world),stands=new Map(world.stands.map(stand=>[stand.id,stand]));
  const canvas=make('canvas','world-canvas');canvas.setAttribute('aria-hidden','true');
  const names=make('ol','world-names');names.setAttribute('role','list');
  const crown=make('h1','world-crown'),stones=make('span','world-path');stones.hidden=true;
  host.append(canvas,crown,names,stones);
  const context=canvas.getContext('2d');
  let width=1,height=1,ratio=1,detailSpace=0,detailSide=0,colors=null,sprites=null,sky=null;
  const rest={...REST,yaw:restYaw(tree)};
  let pose={...rest,focus:null,lean:0},from=null,to=null,tweenStart=0,tweenMs=0;
  let grown=reducedMotion?1:0,growStart=0,frameRequest=0,focused=null,hovered=null;
  let quests=new Map(),path=null,next=null,dragging=null,touched=false;
  const listeners=new Set(),sizes=new Map();

  // ── the names: one link per stand at its branch tip, its detail unfolding only when the branch is chosen
  const items=new Map(tree.branches.map(branch=>{
    const stand=stands.get(branch.id),item=make('li','world-stand'),link=make('a','world-link');
    link.dataset.stand=stand.id;
    const name=make('span','world-name'),quest=make('span','world-quest'),detail=make('span','world-detail'),fold=make('span','world-fold');
    const reason=make('span','world-reason'),summary=make('span','world-summary'),graft=make('span','world-graft');
    quest.hidden=true;reason.hidden=true;fold.append(reason,summary,graft);detail.append(fold);
    // The stand's own small tree comes when its branch is first chosen, so the world loads none of them up front.
    let small=null;link.addEventListener('tos-open',()=>{if(small||!miniature)return;small=miniature(stand.id);if(small)fold.prepend(small);},{once:true});
    link.append(name,quest,detail);item.append(link);names.append(item);
    link.addEventListener('click',event=>{
      if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
      event.preventDefault();go(stand.id);
    });
    link.addEventListener('pointerenter',()=>hover(stand.id));
    link.addEventListener('pointerleave',()=>hover(null));
    link.addEventListener('focus',()=>{touched=true;choose(stand.id,{turn:false});});
    return [branch.id,{item,link,name,quest,detail,reason,summary,graft}];
  }));

  function words(){
    const c=copy();crown.replaceChildren(make('span','world-crown-name',title()),make('span','world-crown-line',c.tagline));
    for(const [id,parts] of items){
      const stand=stands.get(id);
      parts.link.href=stand.href;
      parts.name.textContent=c.title(stand);
      parts.summary.textContent=c.summary(stand);parts.summary.hidden=!parts.summary.textContent;
      parts.graft.textContent=stand.total?c.graft(stand.resolved,stand.total):'';parts.graft.hidden=!stand.total;
      const waiting=quests.get(id)??0;
      parts.quest.hidden=!waiting;parts.quest.textContent=waiting?String(waiting):'';parts.quest.title=waiting?c.waiting(waiting):'';
      parts.link.setAttribute('aria-label',[c.title(stand),parts.summary.textContent,waiting?c.waiting(waiting):'',next?.stand===id?next.text:''].filter(Boolean).join('. '));
      parts.reason.hidden=next?.stand!==id;parts.reason.textContent=next?.stand===id?next.text:'';
    }
    // A closed name's size, for keeping names apart (settleLabels): measured here, not in every frame.
    for(const [id,parts] of items){const box=parts.name.getBoundingClientRect();if(box.width)sizes.set(id,{w:box.width+28,h:box.height+12});}
    if(path&&path.total&&path.done<path.total){stones.hidden=false;stones.textContent=c.path(path.done,path.total);}else stones.hidden=true;
    draw();
  }

  // ── colours: the theme's own, read again when it changes
  function readColors(){
    if(!context)return;
    const style=getComputedStyle(document.documentElement),pick=name=>style.getPropertyValue(name).trim();
    const day=document.documentElement.dataset.siteTheme==='noon';
    colors={day,ground:rgbOf(context,pick('--ground'),'#070f1b'),ink:rgbOf(context,pick('--ink'),'#e4e6ea'),accent:rgbOf(context,pick('--accent'),'#dcc690'),
      branch:rgbOf(context,pick('--branch'),'#8ea2ba'),muted:rgbOf(context,pick('--muted'),'#93a5b9')};
    sprites={lit:glowSprite(colors.accent,day?colors.accent:[255,248,230]),bud:glowSprite(colors.branch,colors.day?colors.branch:colors.ink)};
    sky=null;
  }

  // ── the field behind the Tree: a few hundred quiet stars, drawn once per size
  function skyField(){
    const field=document.createElement('canvas');field.width=canvas.width;field.height=canvas.height;
    const g=field.getContext('2d');if(!g)return field;
    const glow=g.createRadialGradient(width*.5*ratio,height*.62*ratio,0,width*.5*ratio,height*.62*ratio,Math.max(width,height)*.75*ratio);
    glow.addColorStop(0,rgba(colors.day?colors.ground:colors.branch.map(v=>v*.16+colors.ground[0]*.0),colors.day?1:.55));glow.addColorStop(1,rgba(colors.ground,1));
    g.fillStyle=rgba(colors.ground,1);g.fillRect(0,0,field.width,field.height);g.fillStyle=glow;g.fillRect(0,0,field.width,field.height);
    let state=11;const random=()=>((state=Math.imul(state^(state>>>15),2246822507)+0x6D2B79F5>>>0)/4294967296);
    const count=Math.round(width*height/5200);
    for(let i=0;i<count;i++){
      const x=random()*field.width,y=random()*field.height*.9,r=(random()**3*1.3+.25)*ratio,a=.12+random()**2*.55;
      g.fillStyle=rgba(colors.day?colors.muted:colors.ink,colors.day?a*.5:a);g.beginPath();g.arc(x,y,r,0,TAU);g.fill();
    }
    return field;
  }

  function resize(){
    const box=host.getBoundingClientRect();width=Math.max(1,box.width);height=Math.max(1,box.height);
    const style=getComputedStyle(host);
    detailSpace=parseFloat(style.getPropertyValue('--world-detail-space'))||0;
    detailSide=parseFloat(style.getPropertyValue('--world-detail-side'))||0;
    ratio=Math.min(window.devicePixelRatio||1,2,Math.sqrt(6e6/(width*height)));
    canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);canvas.style.width=`${width}px`;canvas.style.height=`${height}px`;
    sky=null;draw();
  }
  const viewport=()=>({left:detailSide,right:width,top:Math.min(96,height*(detailSide ? .25 : .13)),bottom:height-Math.min(68,height*(detailSide ? .17 : .08))-detailSpace});
  const frameOf=(p=pose)=>worldFrame(tree,p,viewport());

  // ── drawing
  // A limb as one filled ribbon, tapering from w0 to w1 (world units), lit on the side the light comes from and
  // sunk toward the night by its depth: one fill, so nothing overlaps itself.
  function strokeCurve(frame,curve,w0,w1,color,shade=1,upTo=1,steps=18,rounded=false,knot=!rounded){
    const end=Math.max(2,Math.round(steps*Math.max(.1,upTo))),points=[];
    for(let i=0;i<=end;i++){const t=upTo*i/end,p=projectPoint(frame,bezier(curve,t));points.push({x:p.x*ratio,y:p.y*ratio,w:Math.max(.35,lerp(w0,w1,t)*p.k*ratio*.5),z:p.z});}
    const left=[],right=[];
    for(let i=0;i<points.length;i++){
      const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];let dx=b.x-a.x,dy=b.y-a.y;const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;
      const p=points[i];left.push([p.x-dy*p.w,p.y+dx*p.w]);right.push([p.x+dy*p.w,p.y-dx*p.w]);
    }
    const z=points.reduce((sum,p)=>sum+p.z,0)/points.length,depth=clamp(.62+z/800,.4,1);
    const base=colors.ground.map((g,i)=>lerp(g,color[i],shade*depth));
    if(rounded){
      // A trunk is round: light on its left flank, shade on its right.
      const xs=[...left,...right].map(point=>point[0]),low=Math.min(...xs),high=Math.max(...xs),light=context.createLinearGradient(low,0,high,0);
      const lift=colors.day?colors.ground:colors.ink;
      light.addColorStop(0,rgba(base.map((v,i)=>lerp(v,lift[i],.18)),1));light.addColorStop(.45,rgba(base,1));light.addColorStop(1,rgba(base.map((v,i)=>lerp(v,colors.ground[i],.45)),1));
      context.fillStyle=light;
    }else context.fillStyle=rgba(base,1);
    context.beginPath();context.moveTo(...left[0]);
    for(const point of left.slice(1))context.lineTo(...point);
    const tip=points.at(-1);context.arc(tip.x,tip.y,tip.w,Math.atan2(left.at(-1)[1]-tip.y,left.at(-1)[0]-tip.x),Math.atan2(right.at(-1)[1]-tip.y,right.at(-1)[0]-tip.x),false);
    for(const point of right.reverse())context.lineTo(...point);
    // A limb grows out of its parent: its root end is round too, a knot where it joins.
    const root=points[0];if(knot)context.arc(root.x,root.y,root.w,Math.atan2(right.at(-1)[1]-root.y,right.at(-1)[0]-root.x),Math.atan2(left[0][1]-root.y,left[0][0]-root.x),false);
    context.closePath();context.fill();
    // The lit edge: a hair of light along the side that faces up and left.
    if(points[0].w>1.2){
      context.strokeStyle=rgba(colors.day?colors.ground:colors.ink,(colors.day?.5:.22)*shade*depth);context.lineWidth=Math.max(.6,ratio*.8);
      context.beginPath();const lit=left[0][0]<right.at(-1)[0]?left:right.reverse();context.moveTo(...lit[0]);for(const point of lit.slice(1))context.lineTo(...point);context.stroke();
    }
  }
  function draw(){
    const frame=frameOf();
    // The names are the page's words, not its picture: they stand in place even where the canvas cannot draw.
    if(!context||!colors){place(frame);return;}
    if(!sky)sky=skyField();
    context.setTransform(1,0,0,1,0,0);context.globalAlpha=1;context.drawImage(sky,0,0);
    context.lineCap='round';
    const wood=colors.day?colors.ink.map((v,i)=>lerp(v,colors.branch[i],.4)):colors.branch.map((v,i)=>lerp(v,colors.ink[i],.25));
    const grow=ease(clamp(grown,0,1));
    // The ground: a soft disc of light the Tree stands in, and its roots.
    const groundCenter=projectPoint(frame,[0,tree.trunk[0][1]+6,0]);
    const rx=Math.abs(projectPoint(frame,[150,tree.trunk[0][1],0]).x-groundCenter.x)+40,ry=Math.max(6,rx*Math.abs(Math.sin(pose.pitch))+6);
    const pool=context.createRadialGradient(groundCenter.x*ratio,groundCenter.y*ratio,0,groundCenter.x*ratio,groundCenter.y*ratio,rx*ratio);
    pool.addColorStop(0,rgba(colors.day?colors.muted:colors.accent,colors.day?.18:.10));pool.addColorStop(1,rgba(colors.ground,0));
    context.save();context.translate(groundCenter.x*ratio,groundCenter.y*ratio);context.scale(1,ry/rx);context.fillStyle=pool;
    context.beginPath();context.arc(0,0,rx*ratio,0,TAU);context.fill();context.restore();
    for(const root of tree.roots)strokeCurve(frame,root,7,.8,wood,.75,clamp(grow*3,0,1),10,false,false);
    // The path of initiation: its stones along the ground, walked ones lit, the next one ringed.
    if(path?.total){
      const placed=pathStones(path.total);
      placed.forEach((point,k)=>{
        const p=projectPoint(frame,point),r=Math.max(1.5,3.2*p.k)*ratio,walked=k<path.done,nextStone=k===path.done;
        context.fillStyle=rgba(walked?colors.accent:colors.muted,(walked?.95:.28)*grow);context.beginPath();context.arc(p.x*ratio,p.y*ratio,r,0,TAU);context.fill();
        if(nextStone){context.strokeStyle=rgba(colors.accent,.8*grow);context.lineWidth=1.2*ratio;context.beginPath();context.arc(p.x*ratio,p.y*ratio,r*2.1,0,TAU);context.stroke();}
      });
    }
    // The branches behind the trunk, the trunk, then the branches before it: each with its own leaves, so depth holds.
    const chosen=hovered??focused,order=[...tree.branches].map(branch=>({branch,z:projectPoint(frame,bezier(branch.curve,.5)).z})).sort((a,b)=>a.z-b.z);
    const layer=branch=>{
      const begin=.25+.35*branch.index/Math.max(1,tree.branches.length-1),local=clamp((grow-begin)/.38,0,1);
      if(local<=0)return;
      const lit=!chosen||chosen===branch.id,shade=lit?1:.46,leaves=[];
      strokeCurve(frame,branch.curve,branch.width,branch.width*.3,wood,.95*shade,local);
      for(const twig of branch.twigs){
        const twigGrow=clamp((local-.55)/.45,0,1);if(twigGrow<=0)continue;
        strokeCurve(frame,twig.curve,branch.width*.32,.6,wood,.85*shade,twigGrow,8);
        const bloom=clamp((local-.82)/.18+1e-9,0,1);if(bloom<=0)continue;
        for(const leaf of twig.leaves)leaves.push({leaf,shade:shade*bloom,p:projectPoint(frame,leaf.p)});
      }
      leaves.sort((a,b)=>a.p.z-b.p.z);
      context.globalCompositeOperation=colors.day?'source-over':'lighter';
      for(const {leaf,shade,p} of leaves){
        const near=clamp(.6+p.z/700,.4,1.15),size=(leaf.resolved?15:9)*leaf.size*p.k*ratio*(branch.id===chosen?1.12:1);
        context.globalAlpha=clamp((leaf.resolved?.95:.55)*shade*near,0,1);
        context.drawImage(leaf.resolved?sprites.lit:sprites.bud,p.x*ratio-size/2,p.y*ratio-size/2,size,size);
      }
      context.globalAlpha=1;context.globalCompositeOperation='source-over';
    };
    for(const {branch,z} of order)if(z<0)layer(branch);
    strokeCurve(frame,tree.trunk,22,5,wood,.88,clamp(grow*1.8,0,1),28,true);
    for(const {branch,z} of order)if(z>=0)layer(branch);
    context.globalAlpha=1;context.globalCompositeOperation='source-over';
    // The crown star: the Tree itself.
    const top=projectPoint(frame,tree.crown),crownSize=34*top.k*ratio*clamp(grow*1.6-.6,0,1);
    if(crownSize>0){context.globalCompositeOperation=colors.day?'source-over':'lighter';context.drawImage(sprites.lit,top.x*ratio-crownSize/2,top.y*ratio-crownSize/2,crownSize,crownSize);context.globalCompositeOperation='source-over';}
    // The quests: a ring at the tip of each branch where proposals wait.
    for(const [id,count] of quests){
      const branch=tree.branches.find(item=>item.id===id);if(!branch||!count)continue;
      const p=projectPoint(frame,branch.curve[3]),r=(7+2*Math.min(4,count))*p.k*ratio;
      context.strokeStyle=rgba(colors.accent,.85*grow);context.lineWidth=1.4*ratio;context.beginPath();context.arc(p.x*ratio,p.y*ratio,r,0,TAU);context.stroke();
    }
    place(frame);
  }

  // ── the names follow their branch tips
  /** Where each name stands in `frame`: its branch tip, turned to the side with room, slid inside the screen, parted from its neighbours.
   *  One layout for drawing, for look() and for predict(), so what agents are told is where the names are. */
  function layout(frame){
    const trunkX=projectPoint(frame,bezier(tree.trunk,.6)).x;
    const labels=worldLabels(tree,frame),chosen=hovered??focused;
    for(const label of labels)label.side=label.x>=trunkX?'right':'left';
    // Every name stays whole on screen: it turns to the side with room, and on a narrow screen slides in.
    // Hover must not move the name out from under the pointer. Pick the side before the detail opens,
    // leaving a readable column for it where it shares the link.
    const edge=8;
    for(const label of labels){
      const w=Math.max(sizes.get(label.id)?.w??120,detailSpace||detailSide?0:220);
      if(label.side==='right'&&label.x+w>width-edge&&label.x-w>=edge)label.side='left';
      else if(label.side==='left'&&label.x-w<edge&&label.x+w<=width-edge)label.side='right';
      label.x=label.side==='right'?Math.min(label.x,width-edge-w):Math.max(label.x,edge+w);
      label.x=clamp(label.x,edge,width-edge);
    }
    const shift=settleLabels(labels.map(label=>({...label,y:label.y-24,...(sizes.get(label.id)??{w:120,h:28})})));
    for(const label of labels)label.y+=shift[label.id]??0;
    return {labels,chosen};
  }
  function place(frame){
    const {labels,chosen}=layout(frame),nearest=Math.max(...labels.map(label=>label.z));
    for(const label of labels){
      const parts=items.get(label.id),branch=tree.branches.find(item=>item.id===label.id);
      const begin=.25+.35*branch.index/Math.max(1,tree.branches.length-1),shown=clamp((ease(clamp(grown,0,1))-begin-.22)/.16,0,1);
      // A transform would pin the fixed detail to its branch instead of the viewport on a phone.
      parts.item.style.left=`${label.x.toFixed(1)}px`;
      parts.item.style.top=`${label.y.toFixed(1)}px`;
      // A name stands on the side its branch reaches to, so it never covers the branch's own leaves.
      parts.item.dataset.side=label.side;
      const open=chosen===label.id;
      if(open)parts.link.style.setProperty('--name-room',`${(label.side==='left'?label.x:width-label.x)-28}px`);
      parts.item.style.opacity=String(shown*(open?1:clamp(.55+(label.z-nearest+400)/700,.45,1)));
      parts.item.style.zIndex=String(open?5000:Math.round(1000+label.z));
      if(open&&!parts.item.classList.contains('is-open'))parts.link.dispatchEvent(new Event('tos-open'));parts.item.classList.toggle('is-open',open);
    }
  }

  // ── motion: only while something changes
  function tick(now){
    frameRequest=0;let more=false;
    if(grown<1){if(!growStart)growStart=now;grown=clamp((now-growStart)/2200,0,1);more=grown<1;if(grown>=1)queueMicrotask(()=>emit('grown'));}
    if(to){
      const t=clamp((now-tweenStart)/Math.max(1,tweenMs),0,1),k=ease(t);
      pose={yaw:lerp(from.yaw,to.yaw,k),pitch:lerp(from.pitch,to.pitch,k),zoom:lerp(from.zoom,to.zoom,k),focus:to.focus??from.focus,lean:lerp(from.lean,to.lean,k)};
      if(t>=1){pose={...to};to=null;emit('settle');}else more=true;
    }
    draw();
    if(more)request();
  }
  const request=()=>{if(!frameRequest)frameRequest=requestAnimationFrame(tick);};
  /** The pose a turn to `target` ends in: the camera's limits hold for a move and for its prediction alike. */
  const limited=target=>{const goal={...pose,...target};goal.pitch=clamp(goal.pitch,...LIMITS.pitch);goal.zoom=clamp(goal.zoom,...LIMITS.zoom);return goal;};
  function moveTo(target,ms=720){
    const goal=limited(target);
    if(reducedMotion||ms<=0){pose=goal;to=null;draw();emit('settle');return Promise.resolve();}
    from={...pose};to=goal;tweenStart=performance.now();tweenMs=ms;request();
    return new Promise(done=>{const off=on(kind=>{if(kind==='settle'){off();done();}});});
  }
  // A person's hand takes the camera from a running ease: the ease ends where it stands, and whoever waited for it hears so.
  function interrupt(){if(!to)return;to=null;emit('settle');}
  function emit(kind,detail){for(const listener of [...listeners])listener(kind,detail);}
  function on(listener){listeners.add(listener);return ()=>listeners.delete(listener);}

  function hover(id){if(hovered===id)return;hovered=id;if(id)sound('space.hover');draw();}
  function choose(id,{turn=true,duration}={}){
    if(!stands.has(id))return Promise.resolve();
    const changed=focused!==id;focused=id;onFocus(id);if(changed)sound('space.select');
    const branch=tree.branches.find(item=>item.id===id),middle=bezier(branch.curve,.8);
    draw();
    return turn?moveTo({yaw:facingYaw(tree,id,pose.yaw),pitch:clamp(pose.pitch,.08,.3),zoom:Math.max(pose.zoom,1.06),focus:middle,lean:.22},duration):Promise.resolve();
  }
  function frameAll(){cancelEntry();focused=null;if(document.activeElement?.closest?.('.world-link'))document.activeElement.blur();onFocus(null);sound('space.settle');return moveTo({...rest,yaw:angleTo(pose.yaw,rest.yaw),focus:pose.focus,lean:0});}
  function step(delta){
    touched=true;cancelEntry();
    const ids=tree.branches.map(branch=>branch.id),at=ids.indexOf(focused);
    const nextIndex=at<0?(delta>0?0:ids.length-1):(at+delta+ids.length)%ids.length;
    // The name takes the keyboard focus only if nothing newer (the overview, another step, a hand) came first.
    const ticket=entry;
    return choose(ids[nextIndex]).then(()=>{if(ticket===entry)items.get(ids[nextIndex])?.link.focus({preventScroll:true});});
  }
  // Only the latest way in leads anywhere: a newer entry, a step, a turn by hand or a step back cancels the flight before it.
  let entry=0,entered=false;
  const cancelEntry=()=>{entry++;};
  // Back from the stand through the browser's history, the page is the one left: the door opens again.
  const reopen=event=>{if(event.persisted){entered=false;cancelEntry();}};
  window.addEventListener('pageshow',reopen);
  async function go(id){
    const stand=stands.get(id);if(!stand||entered)return;
    const ticket=++entry;
    sound('door.open');
    await choose(id,{duration:360});if(ticket!==entry)return;
    if(!reducedMotion)await moveTo({zoom:Math.min(LIMITS.zoom[1],pose.zoom*1.9),focus:stand?tree.branches.find(item=>item.id===id).curve[3]:pose.focus,lean:.9},320);
    if(ticket!==entry||entered)return;
    // A navigation can be stopped before pagehide. The current Tree must still accept another click.
    entered=true;
    try { await enter(stand); } finally { entered=false; }
  }
  function sound(event){document.dispatchEvent(new CustomEvent('tos-sound',{detail:{event,by:'person'}}));}

  // ── the person's hands: drag turns, two fingers pinch nearer or farther, the wheel brings nearer, a click chooses
  const pointers=new Map();let pinch=null;
  const spread=()=>{const [a,b]=[...pointers.values()];return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));};
  canvas.addEventListener('pointerdown',event=>{
    if(event.button!==0)return;touched=true;cancelEntry();
    pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});canvas.setPointerCapture?.(event.pointerId);
    // A second finger turns the drag into a pinch; the turn made so far stays, and no click is read from it.
    if(pointers.size===2){dragging=null;interrupt();pinch={spread:spread(),zoom:pose.zoom};return;}
    if(pointers.size===1&&!pinch)dragging={id:event.pointerId,x:event.clientX,y:event.clientY,moved:0,yaw:pose.yaw,pitch:pose.pitch};
  });
  canvas.addEventListener('pointermove',event=>{
    if(pointers.has(event.pointerId))pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    if(pinch){if(pointers.size>=2){pose={...pose,zoom:clamp(pinch.zoom*spread()/pinch.spread,...LIMITS.zoom)};request();}return;}
    if(dragging&&event.pointerId===dragging.id){
      const dx=event.clientX-dragging.x,dy=event.clientY-dragging.y;dragging.moved=Math.max(dragging.moved,Math.hypot(dx,dy));
      if(dragging.moved<4)return;
      interrupt();pose={...pose,yaw:dragging.yaw+dx*.0065,pitch:clamp(dragging.pitch+dy*.0035,...LIMITS.pitch)};
      if(!dragging.turning){dragging.turning=true;sound('space.turn');}
      request();return;
    }
    if(!pointers.size)hover(branchAt(event.clientX,event.clientY));
  });
  const lift=event=>{
    pointers.delete(event.pointerId);
    // A pinch ends when a finger lifts; the one left on the glass does not start a turn until it too is lifted.
    if(pinch){if(pointers.size<2){pinch=null;emit('settle');}return true;}
    return false;
  };
  const release=event=>{
    if(lift(event)||!dragging||event.pointerId!==dragging.id)return;const click=dragging.moved<4;dragging=null;
    if(click){const id=branchAt(event.clientX,event.clientY);if(id)focused===id?go(id):choose(id);else if(focused)frameAll();}
    else emit('settle');
  };
  canvas.addEventListener('pointerup',release);
  canvas.addEventListener('pointercancel',event=>{lift(event);if(dragging?.id===event.pointerId)dragging=null;});
  canvas.addEventListener('pointerleave',()=>{if(!dragging)hover(null);});
  canvas.addEventListener('wheel',event=>{event.preventDefault();touched=true;cancelEntry();interrupt();pose={...pose,zoom:clamp(pose.zoom*Math.exp(-event.deltaY*.0014),...LIMITS.zoom)};request();},{passive:false});
  canvas.addEventListener('dblclick',()=>frameAll());

  /** The branch under a screen point: the nearest branch line or leaf within reach of a finger. */
  function branchAt(x,y){
    const box=host.getBoundingClientRect(),px=x-box.left,py=y-box.top,frame=frameOf();let best=null,distance=26;
    for(const branch of tree.branches){
      for(let i=0;i<=12;i++){const p=projectPoint(frame,bezier(branch.curve,.25+.75*i/12)),d=Math.hypot(p.x-px,p.y-py);if(d<distance){distance=d;best=branch.id;}}
      for(const twig of branch.twigs)for(const leaf of twig.leaves){const p=projectPoint(frame,leaf.p),d=Math.hypot(p.x-px,p.y-py);if(d<distance){distance=d;best=branch.id;}}
    }
    return best;
  }

  const observer=new ResizeObserver(resize);observer.observe(host);
  const themeWatch=new MutationObserver(()=>{readColors();draw();});themeWatch.observe(document.documentElement,{attributes:true,attributeFilter:['data-site-theme','class','style']});
  readColors();resize();words();
  document.fonts?.ready?.then(()=>words());
  if(!reducedMotion)request();else queueMicrotask(()=>emit('grown'));

  // ── the handle: the page sets what waits, the path and the next step; an agent reads and moves the same world
  const handle={
    tree,
    /** Proposals waiting for the person, by stand id. */
    setQuests(byStand){quests=new Map(Object.entries(byStand??{}).filter(([id,count])=>stands.has(id)&&count>0));words();},
    /** The path walked: {done, total} or null. */
    setPath(value){path=value&&value.total?{done:clamp(value.done|0,0,value.total),total:value.total|0}:null;words();},
    /** The step to take next: {stand, text} or null; the branch turns toward the eye once the Tree has grown. */
    setNext(value){next=value&&stands.has(value.stand)?value:null;words();},
    words,choose:(id,options)=>{cancelEntry();return choose(id,options);},step,frame:frameAll,enter:go,
    turn:({yaw,pitch,zoom}={},ms)=>moveTo({...(Number.isFinite(yaw)?{yaw}:{}),...(Number.isFinite(pitch)?{pitch}:{}),...(Number.isFinite(zoom)?{zoom}:{})},ms),
    zoomBy:k=>moveTo({zoom:pose.zoom*k},260),
    camera:()=>({yaw:pose.yaw,pitch:pose.pitch,zoom:pose.zoom,lean:pose.lean,focus:pose.focus,viewport:viewport()}),
    /** What the world shows now: each stand with its screen place, its graft, what waits there; the path and the next step. */
    look(){
      const frame=frameOf();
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
    destroy(){window.removeEventListener('pageshow',reopen);observer.disconnect();themeWatch.disconnect();if(frameRequest)cancelAnimationFrame(frameRequest);host.replaceChildren();listeners.clear();},
  };
  return handle;
}
