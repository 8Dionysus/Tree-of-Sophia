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

export function openLens({host,stands,id,copy,pick,close,sound,motion,go,reveal}){
  const [backLabel,prevLabel,nextLabel,openLabel,held,waiting,all,zoomLabel]=words[copy.locale]??words.en;
  const dialog=make('dialog','bonsai-lens');
  const bar=make('header','lens-bar'),back=make('button','lens-back',backLabel);
  const prev=make('button','lens-prev','‹'),next=make('button','lens-next','›');
  back.setAttribute('aria-label',backLabel);
  prev.setAttribute('aria-label',prevLabel);next.setAttribute('aria-label',nextLabel);
  const count=make('span','lens-count'),nav=make('div','lens-nav');
  const tabs=stands.map((stand,i)=>{
    const tab=make('button','lens-tab'),img=make('img');
    img.alt='';img.src=bonsaiUrl(stand.id);img.decoding='async';img.draggable=false;
    tab.title=copy.title(stand);tab.setAttribute('aria-label',tab.title);
    tab.append(img);tab.onclick=()=>{if(current!==stand)display(stand,Math.sign(i-stands.indexOf(current)));};
    return tab;
  });
  nav.append(prev,...tabs,next);
  bar.append(back,nav,motion);
  const main=make('div','lens-main'),stage=make('div','lens-stage');
  const face=svg('svg',{viewBox:'-350 -350 700 700','aria-hidden':true,class:'lens-face'});
  const graduationLayer=svg('g',{class:'lens-scale'});
  const needle=svg('g',{class:'lens-needle'});
  needle.append(svg('path',{d:'M0 -306l-5 -10 5 -11 5 11Z'}),svg('circle',{cy:-316,r:10}));
  face.append(graduationLayer,needle);
  const dial=window.tosCosmos?.compass?.();
  if(dial)stage.append(dial);
  const floor=svg('svg',{class:'lens-floor',viewBox:'0 0 500 48','aria-hidden':true});
  for(const [rx,ry] of [[245,20],[198,14],[156,9]])floor.append(svg('ellipse',{cx:250,cy:24,rx,ry}));
  const tree=make('div','lens-tree'),readout=make('div','lens-readout');
  // Enlarge the actual vector art inside the glass. The calibration and labels stay still.
  const glass=make('button','lens-glass');
  glass.setAttribute('aria-label',glass.title=zoomLabel);
  const icon=svg('svg',{viewBox:'0 0 24 24','aria-hidden':true});
  icon.append(svg('circle',{cx:10,cy:10,r:7}),svg('path',{d:'M15 15l6 6M7 10h6'}),svg('path',{d:'M10 7v6'}));
  glass.append(icon);
  stage.append(face,floor,tree,glass,readout);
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
  const line=make('div','lens-index');
  const twig=svg('svg',{viewBox:'0 0 36 22','aria-hidden':true});
  twig.append(svg('path',{d:'M1 20Q12 11 31 3M12 13Q6 9 9 2Q15 6 12 13M19 9Q16 3 23 1Q23 6 19 9M23 7Q27 0 35 2Q31 8 23 7M16 11Q24 9 28 14Q20 17 16 11M7 16Q13 14 17 19Q10 22 7 16'}));
  line.append(twig,make('span','',copy.site),count);
  notes.append(line,heading,summary,total,groups,legend,open);
  main.append(stage,notes);dialog.append(bar,main);host.append(dialog);

  let current,source,selected=null,returning=false,rows=[],slices=[],active,scale,ghost;
  const still=()=>host.classList.contains('is-still')||!dialog.animate;
  const flights=new Set();
  function animate(node,frames,duration,delay=0,easing='cubic-bezier(.22,.73,.18,1)'){
    if(!node||still())return;
    const animation=node.animate(frames,{duration,delay,fill:returning?'both':'backwards',easing});
    flights.add(animation);
    animation.onfinish=animation.oncancel=()=>flights.delete(animation);
    return animation;
  }
  function stop(){
    for(const a of flights)a.cancel();
    flights.clear();ghost?.remove();ghost=null;
  }
  function rise(node,transform,duration,delay){
    return animate(node,[{opacity:0,transform},{opacity:1,transform:'none'}],duration,delay);
  }
  function lift(rect,back=false){
    if(still()||!rect?.width)return;
    const end=tree.getBoundingClientRect();
    if(!end.width)return;
    const dx=rect.x+rect.width*.5-end.x-end.width*.5;
    const dy=rect.y+rect.height*.5-end.y-end.height*.5;
    const k=rect.width/end.width;
    const frames=[{transform:'translate('+dx+'px,'+dy+'px) scale('+k+')'},
      {transform:'translate('+dx*.43+'px,'+(dy*.43-end.height*.12)+'px) scale('+(k*.43+.57)+')',offset:back?.43:.57},
      {transform:'none'}];
    return animate(tree,back?frames.reverse():frames,back?460:760,0,'cubic-bezier(.32,.05,.18,1)');
  }
  // All moving surfaces share one clock. There is at most one outgoing postcard, however
  // quickly the carousel is spun. Its light image never duplicates the SVG's internal IDs.
  function depart(direction){
    if(still()||!tree.firstChild)return;
    ghost=make('div','lens-tree lens-ghost');
    const img=make('img');img.src=bonsaiUrl(current.id);img.alt='';ghost.append(img);
    stage.insertBefore(ghost,tree);
    const gone=ghost;
    const exit=animate(ghost,[{opacity:1,transform:'none'},
      {opacity:0,transform:'translateX('+(-direction*37)+'%) scale(.79) rotate('+(-direction*5)+'deg)'}],330,0,'cubic-bezier(.4,0,.52,1)');
    exit.finished.then(()=>gone.remove(),()=>gone.remove());
  }
  let angle=0;
  function highlight(index){
    if(index===active)return;
    active=index;
    const ring=current.rings[index];
    const target=scale[index]?.angle??0;
    const delta=target-angle;
    angle+=Math.atan2(Math.sin(delta),Math.cos(delta));
    needle.style.transform='rotate('+angle+'rad)';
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
    if(source)source.querySelector('.home-tree')?.style.removeProperty('visibility');
    tree.replaceChildren();
  }
  function display(stand,direction=0){
    if(returning)return;
    if(groups.contains(document.activeElement))total.focus({preventScroll:true});
    stop();
    if(direction)depart(direction);
    zoom(false);restore();current=stand;selected=null;active=undefined;rows=[];slices=[];
    source=pick(stand.id);
    dialog.dataset.tree=stand.id;
    const original=source.querySelector('.home-tree'),rect=original?.getBoundingClientRect();
    const mini=make('span','home-tree'),img=make('img');
    // A newly chosen branch may not have decoded its small card yet.
    img.src=bonsaiUrl(stand.id);img.alt='';img.decoding='async';mini.append(img);tree.append(mini);
    if(original)original.style.visibility='hidden';
    void unfold(mini,tree,stand.id);
    const index=stands.indexOf(stand);
    count.textContent=String(index+1).padStart(2,'0')+'  /  '+String(stands.length).padStart(2,'0');
    tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(i===index)));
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
    if(!direction){
      lift(rect);
      rise(dialog,'none',300,0);
      rise(bar,'translateY(-14px)',450,115);
      rise(dial,'scale(.77) rotate(-24deg)',880,60);
      rise(face,'scale(.87) rotate(13deg)',730,145);
      rise(floor,'scale(.5)',530,230);
    }
    if(direction){
      rise(tree,'translateX('+direction*34+'%) scale(.8) rotate('+direction*5+'deg)',530,75);
      rise(face,'rotate('+direction*28+'deg)',540,20);
      animate(dial,[{transform:'rotate('+direction*16+'deg)'},{transform:'none'}],650);
    }
    const delay=direction?50:210;
    for(const [i,el] of [line,heading,summary,total,...rows,legend,open].entries()){
      rise(el,direction?'translateX('+direction*25+'px)':'translateY(13px)',400,delay+i*22);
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
  async function retreat(){
    if(returning)return;
    returning=true;
    stop();zoom(false);
    reveal();
    const destination=source.querySelector('.home-tree')?.getBoundingClientRect();
    const finish=lift(destination,true);
    if(finish){
      animate(notes,[{opacity:1},{opacity:0,transform:'translateY(18px)'}],225);
      animate(face,[{opacity:1},{opacity:0,transform:'scale(.84) rotate(-23deg)'}],330);
      animate(dial,[{opacity:1},{opacity:0,transform:'scale(.71) rotate(19deg)'}],390);
      animate(dialog,[{opacity:1},{opacity:0}],470,0,'ease-in');
      await finish.finished.catch(()=>{});
    }
    if(dialog.open)dialog.close();
  }
  dialog.addEventListener('cancel',event=>{event.preventDefault();void retreat();});
  back.onclick=retreat;prev.onclick=()=>step(-1);next.onclick=()=>step(1);
  total.onclick=()=>select(null);
  open.onclick=event=>{
    if(event.button||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    if(returning)return;
    stop();zoom(false);
    void go(current.id,tree.getBoundingClientRect());
  };
  dialog.addEventListener('keydown',event=>{
    const action=bindingFor(keymap,event,['world','anywhere'])?.action;
    if(action==='tos.world.previous'||action==='tos.world.next')step(action==='tos.world.next'?1:-1);
    else if(action==='tos.world.frame'||action==='tos.app.world')retreat();
    else return;
    event.preventDefault();event.stopPropagation();
  });
  const stopFlight=()=>{if(still())stop();};
  motion.addEventListener('click',stopFlight);
  const preference=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  preference?.addEventListener('change',stopFlight);
  dialog.addEventListener('close',()=>{
    motion.removeEventListener('click',stopFlight);
    preference?.removeEventListener('change',stopFlight);
    if(!dialog.isConnected)return;
    stop();restore();dialog.remove();close(current.id);
  },{once:true});
  display(stands.find(s=>s.id===id));
  return dialog;
}
