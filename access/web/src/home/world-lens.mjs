// A closer look at a stand's own illustration. One engraved mark per identity, from the same counts as the canopy.
// The marks describe a graft map, not an attribution to an individual leaf or an assessment of source quality.
import keymap from '../../../contracts/keymap.v1.json' with {type:'json'};
import {bindingFor} from '../keymap.mjs';
import {bonsaiUrl} from './home-bonsai.mjs';
import './world-lens.css';

const words={
  ru:['К Древу','Предыдущий бонсай','Следующий бонсай','Открыть бонсай','В Древе','Ещё без связи','Все группы','Приблизить'],
  en:['Back to the Tree','Previous bonsai','Next bonsai','Open bonsai','In the Tree','Not yet linked','All groups','Zoom in'],
  es:['Volver al Árbol','Bonsái anterior','Bonsái siguiente','Abrir bonsái','En el Árbol','Sin vincular','Todos los grupos','Ampliar'],
  de:['Zum Baum','Voriger Bonsai','Nächster Bonsai','Bonsai öffnen','Im Baum','Noch ohne Zuordnung','Alle Gruppen','Vergrößern'],
  'zh-Hans':['返回智慧之树','上一个盆景','下一个盆景','打开盆景','树中已有','尚未关联','所有组','放大'],
};
const make=(tag,cls,text)=>{
  const el=document.createElement(tag);el.className=cls;
  if(text!==undefined)el.textContent=text;
  if(tag==='button')el.type='button';
  return el;
};
const svg=(tag,attrs)=>{
  const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
  return el;
};
const tau=Math.PI*2;
const xy=(a,r)=>[Math.sin(a)*r,-Math.cos(a)*r].map(v=>v.toFixed(1)).join(' ');

/** Pack dense populations in concentric tracks. The last column may be incomplete, so it gets no filler ticks. */
export function graduation(rings){
  const counts=rings.map(r=>r.resolved+r.toMint);
  const tracks=Math.max(1,Math.ceil(counts.reduce((a,b)=>a+b,0)/(tau*285/5)));
  const gap=.065,columns=counts.map(n=>Math.ceil(n/tracks));
  const step=(tau-gap*rings.length)/(columns.reduce((a,b)=>a+b,0)||1);
  const depth=tracks===1?17:45/tracks;
  let start=gap/2;
  return rings.map(({kind,resolved},index)=>{
    const end=start+columns[index]*step,marks=['',''];
    for(let k=0;k<counts[index];k++){
      const angle=start+(Math.floor(k/tracks)+.5)*step,r=304-k%tracks*depth;
      marks[Number(k<resolved)]+='M'+xy(angle,r)+'L'+xy(angle,r-depth*.8);
    }
    const radius=tracks===1?281:251;
    const arc='M'+xy(start,radius)+'A'+radius+' '+radius+' 0 '+(end-start>Math.PI?1:0)+' 1 '+xy(end,radius);
    const segment={kind,marks,arc,width:Math.min(4,step*145),angle:(start+end)/2};
    start=end+gap;return segment;
  });
}

// Keep the image visible until its vector replacement is ready. Ignore a late fetch after a swipe or close.
async function unfold(mini,tree,id){
  const image=mini.querySelector('img');
  if(!image||mini.classList.contains('is-mark'))return;
  try{
    const response=await fetch(bonsaiUrl(id));
    if(!response.ok)return;
    const text=await response.text();
    if(!tree.isConnected||mini.parentNode!==tree||mini.querySelector('svg'))return;
    const drawing=new DOMParser().parseFromString(text,'image/svg+xml').documentElement;
    if(drawing.localName!=='svg')return;
    drawing.setAttribute('aria-hidden','true');drawing.setAttribute('focusable','false');
    drawing.querySelectorAll('.tree-pad').forEach((pad,i)=>pad.style.setProperty('--p',i));
    drawing.querySelectorAll('.tree-star').forEach((star,i)=>star.style.setProperty('--t',(i*.37%1*3).toFixed(2)));
    mini.append(document.importNode(drawing,true));image.hidden=true;
  }catch{} // Offline: the image can still be magnified.
}

export function openLens({host,stands,id,copy,pick,close,sound,motion}){
  const [backLabel,prevLabel,nextLabel,openLabel,held,waiting,all,zoomLabel]=words[copy.locale]??words.en;
  const dialog=make('dialog','bonsai-lens');
  const bar=make('header','lens-bar'),back=make('button','lens-back',backLabel);
  const prev=make('button','lens-prev','‹'),next=make('button','lens-next','›');
  prev.setAttribute('aria-label',prevLabel);next.setAttribute('aria-label',nextLabel);
  const count=make('span','lens-count');
  bar.append(back,prev,count,next,motion);
  const main=make('div','lens-main'),stage=make('div','lens-stage');
  const face=svg('svg',{viewBox:'-350 -350 700 700','aria-hidden':true,class:'lens-face'});
  const graduationLayer=svg('g',{class:'lens-scale'});
  const needle=svg('g',{class:'lens-needle'});
  needle.append(svg('path',{d:'M0 -306l-5 -10 5 -11 5 11Z'}),svg('circle',{cy:-316,r:10}));
  for(const r of [232,312,320])face.append(svg('circle',{cx:0,cy:0,r}));
  face.append(svg('ellipse',{rx:345,ry:162,transform:'rotate(-26)'}),graduationLayer,needle);
  const tree=make('div','lens-tree'),readout=make('div','lens-readout');
  // Enlarge the actual vector art inside the glass. The calibration and labels stay still.
  const glass=make('button','lens-glass');
  glass.setAttribute('aria-label',glass.title=zoomLabel);
  const icon=svg('svg',{viewBox:'0 0 24 24','aria-hidden':true});
  icon.append(svg('circle',{cx:10,cy:10,r:7}),svg('path',{d:'M15 15l6 6M7 10h6'}),svg('path',{d:'M10 7v6'}));
  glass.append(icon);
  stage.append(face,tree,glass,readout);
  const magnification=2.65;
  tree.style.setProperty('--magnification',magnification);
  let zoomed=false,drag=null,moved=false,originX=.5,originY=.5;
  function aim(x,y){
    const clamp=v=>Math.max(-.08,Math.min(1.08,v));
    originX=clamp(x);originY=clamp(y);
    if(tree.firstChild)tree.firstChild.style.transformOrigin=originX*100+'% '+originY*100+'%';
  }
  function zoom(value){
    zoomed=value;tree.classList.toggle('is-zoomed',value);
    glass.setAttribute('aria-pressed',String(value));
    if(value)aim(.5,.5);
    else if(tree.firstChild)tree.firstChild.style.removeProperty('transform-origin');
  }
  glass.onpointerdown=e=>{
    moved=false;drag={x:e.clientX,y:e.clientY,originX,originY,span:glass.clientWidth*(magnification-1)};
    if(zoomed)glass.setPointerCapture?.(e.pointerId);
  };
  glass.onpointerup=glass.onpointercancel=()=>{drag=null;};
  glass.onpointermove=e=>{
    if(drag&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5)moved=true;
    if(!zoomed)return;
    // Drag the drawing directly on touch. A hovering mouse points to the place to inspect.
    if(drag&&moved)aim(drag.originX+(drag.x-e.clientX)/drag.span,drag.originY+(drag.y-e.clientY)/drag.span);
    else if(e.pointerType==='mouse'&&!drag){
      const box=glass.getBoundingClientRect();
      aim((e.clientX-box.x)/box.width,(e.clientY-box.y)/box.height);
    }
  };
  glass.onclick=e=>{
    if(e.detail&&moved)return;
    zoom(!zoomed);sound(zoomed?'unfold':'space.settle',current.id,0);
  };
  const notes=make('section','lens-notes'),heading=make('h2','lens-title');
  heading.id='lens-title';dialog.setAttribute('aria-labelledby',heading.id);
  const summary=make('p','lens-summary'),total=make('button','lens-total');
  const groups=make('div','lens-groups'),legend=make('p','lens-legend'),open=make('a','lens-enter',openLabel);
  legend.append(make('span','lens-held',held),make('span','lens-waiting',waiting));
  notes.append(heading,summary,total,groups,legend,open);
  main.append(stage,notes);dialog.append(bar,main);host.append(dialog);

  let current,source,selected=null,entering=false,rows=[],slices=[],active,scale;
  const still=()=>host.classList.contains('is-still');
  function lift(node,rect,returning=false){
    if(still()||!node.animate)return;
    const end=node.getBoundingClientRect();
    if(!end.width||!rect.width)return;
    const dx=rect.x+rect.width*.5-end.x-end.width*.5,dy=rect.y+rect.height*.5-end.y-end.height*.5;
    node.getAnimations().forEach(a=>a.cancel());
    const flight=node.animate([{transform:'translate('+dx+'px,'+dy+'px) scale('+rect.width/end.width+')',opacity:.5},
      {transform:'none',opacity:1}],{duration:returning?460:630,easing:'cubic-bezier(.22,.75,.23,1)'});
    if(returning){
      const fold=node.parentNode;
      fold.style.overflow='visible';
      flight.onfinish=flight.oncancel=()=>fold.style.removeProperty('overflow');
    }
  }
  function highlight(index){
    if(index===active)return;
    active=index;
    const ring=current.rings[index];
    needle.style.transform='rotate('+(scale[index]?.angle??0)+'rad)';
    rows.forEach((row,i)=>row.classList.toggle('is-lit',index===i));
    slices.forEach((part,i)=>part.classList.toggle('is-lit',index===i));
    graduationLayer.classList.toggle('is-reading',!!ring);
    readout.textContent=ring?copy.ring(ring.kind,ring.resolved,ring.resolved+ring.toMint):'';
  }
  function select(index){
    selected=selected===index?null:index;
    for(const [i,row] of rows.entries())row.setAttribute('aria-pressed',String(i===selected));
    total.setAttribute('aria-pressed',String(selected===null));
    highlight(selected);
    sound(selected===null?'space.settle':'unfold',current.id,selected===null?0:Math.sin(scale[selected].angle)*.72);
  }
  function restore(){
    zoom(false);
    if(source&&tree.firstChild){
      const mini=tree.firstChild;
      mini.querySelector('svg')?.remove();
      const image=mini.querySelector('img');
      if(image)image.hidden=false;
      source.prepend(mini);
    }
  }
  function display(stand,direction=0){
    // Do not strand the keyboard on the document when its focused row is about to disappear.
    if(groups.contains(document.activeElement))total.focus({preventScroll:true});
    restore();current=stand;selected=null;active=undefined;rows=[];slices=[];
    source=pick(stand.id);
    const mini=source.querySelector('.home-tree'),rect=mini?.getBoundingClientRect();
    if(mini){tree.append(mini);void unfold(mini,tree,stand.id);}
    const index=stands.indexOf(stand);
    count.textContent=String(index+1).padStart(2,'0')+'  /  '+String(stands.length).padStart(2,'0');
    heading.textContent=copy.title(stand);summary.textContent=copy.summary(stand);
    total.textContent=copy.graft(stand.resolved,stand.total);
    total.setAttribute('aria-label',all+' · '+total.textContent);
    total.setAttribute('aria-pressed','true');
    open.href=stand.href;
    groups.replaceChildren();graduationLayer.replaceChildren();
    scale=graduation(stand.rings);
    for(const [i,ring] of stand.rings.entries()){
      const {marks,arc,width}=scale[i],part=svg('g',{'stroke-width':width,class:'lens-sector'});
      part.append(svg('path',{d:arc,class:'lens-track'}),svg('path',{d:marks[0],class:'lens-empty'}),svg('path',{d:marks[1],class:'lens-full'}),svg('path',{d:arc,class:'lens-hit'}));
      graduationLayer.append(part);slices.push(part);
      const row=make('button','lens-row');
      row.append(make('span','lens-kind',copy.kind(ring.kind)),make('span','lens-n',ring.resolved+' / '+(ring.resolved+ring.toMint)));
      row.style.setProperty('--portion',ring.resolved/(ring.resolved+ring.toMint));
      row.setAttribute('aria-pressed','false');
      groups.append(row);rows.push(row);
      for(const el of [part,row]){
        el.addEventListener('pointermove',e=>{if(e.pointerType!=='touch'&&(e.movementX||e.movementY))highlight(i);});
        el.addEventListener('pointerleave',()=>highlight(selected));
        el.addEventListener('click',()=>select(i));
      }
      row.addEventListener('focus',()=>highlight(i));
      row.addEventListener('blur',()=>highlight(selected));
    }
    highlight(null);
    if(!dialog.open)dialog.showModal();
    if(!direction&&rect)lift(tree,rect);
    if(direction&&!still()&&tree.animate){
      // A left swipe brings the next tree from the right. The scale turns with it and the notes follow.
      for(const [el,transform,duration] of [
        [tree,'translateX('+direction*21+'%) scale(.91)',460],
        [graduationLayer,'rotate('+direction*14+'deg)',560],
        [notes,'translateX('+direction*24+'px)',360],
      ]){
        el.getAnimations().forEach(a=>a.cancel());
        el.animate([{opacity:0,transform},{opacity:1,transform:'none'}],{duration,easing:'cubic-bezier(.22,.75,.23,1)'});
      }
    }
    dialog.scrollTop=0;
  }
  function step(n){display(stands[(stands.indexOf(current)+stands.length+n)%stands.length],n);}
  let hand=null;
  stage.addEventListener('pointerdown',e=>{
    hand=!zoomed&&e.isPrimary&&e.pointerType!=='mouse'?{x:e.clientX,y:e.clientY}:null;
  });
  stage.addEventListener('pointercancel',()=>{hand=null;});
  stage.addEventListener('pointerup',e=>{
    if(!hand)return;
    const dx=e.clientX-hand.x,dy=e.clientY-hand.y;hand=null;
    if(Math.abs(dx)>Math.max(stage.clientWidth*.12,Math.abs(dy)*1.5)){moved=true;step(dx<0?1:-1);}
  });
  let origin;
  const remember=()=>{origin=tree.getBoundingClientRect();};
  const retreat=()=>{remember();dialog.close();};
  dialog.addEventListener('cancel',remember);
  back.onclick=retreat;prev.onclick=()=>step(-1);next.onclick=()=>step(1);
  total.onclick=()=>select(null);
  open.onclick=event=>{
    if(event.button||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();entering=true;dialog.close();
  };
  dialog.addEventListener('keydown',event=>{
    const action=bindingFor(keymap,event,['world','anywhere'])?.action;
    if(action==='tos.world.previous'||action==='tos.world.next')step(action==='tos.world.next'?1:-1);
    else if(action==='tos.world.frame'||action==='tos.app.world')retreat();
    else return;
    event.preventDefault();event.stopPropagation();
  });
  const stopFlight=()=>{if(still())for(const el of [tree,notes,graduationLayer])el.getAnimations?.().forEach(a=>a.finish());};
  motion.addEventListener('click',stopFlight);
  const preference=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  preference?.addEventListener('change',stopFlight);
  dialog.addEventListener('close',()=>{
    motion.removeEventListener('click',stopFlight);
    preference?.removeEventListener('change',stopFlight);
    if(!dialog.isConnected)return;
    restore();dialog.remove();close(current.id,entering);
    const mini=source.querySelector('.home-tree');
    if(!entering&&origin&&mini)lift(mini,origin,true);
  },{once:true});
  display(stands.find(s=>s.id===id));
  return dialog;
}
