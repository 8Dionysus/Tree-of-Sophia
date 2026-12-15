// A closer look at a stand's own illustration. One engraved mark per identity, from the same counts as the canopy.
// The marks describe a graft map, not an attribution to an individual leaf or an assessment of source quality.
import keymap from '../../../contracts/keymap.v1.json' with {type:'json'};
import {bindingFor} from '../keymap.mjs';
import {bonsaiUrl} from './home-bonsai.mjs';
import {viewGestures} from '../view-gestures.mjs';
import './world-lens.css';

const words={
  ru:['К Древу','Открыть бонсай','В Древе','Ещё без связи','Все группы','Приблизить'],
  en:['Back to the Tree','Open bonsai','In the Tree','Not yet linked','All groups','Zoom in'],
  es:['Volver al Árbol','Abrir bonsái','En el Árbol','Sin vincular','Todos los grupos','Ampliar'],
  de:['Zum Baum','Bonsai öffnen','Im Baum','Noch ohne Zuordnung','Alle Gruppen','Vergrößern'],
  'zh-Hans':['返回智慧之树','打开盆景','树中已有','尚未关联','所有组','放大'],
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

export function openLens({host,stands,id,copy,pick,close,sound,motion,go,resume}){
  const [backLabel,openLabel,held,waiting,all,zoomLabel]=words[copy.locale]??words.en;
  const dialog=make('dialog','bonsai-lens');
  const bar=make('header','lens-bar'),back=make('button','lens-back',backLabel);
  back.setAttribute('aria-label',backLabel);
  const count=make('span','lens-count'),nav=make('div','lens-nav');
  const tabs=stands.map(stand=>{
    const tab=make('button','lens-tab'),img=make('img');
    img.alt='';img.src=bonsaiUrl(stand.id);img.decoding='async';img.draggable=false;
    tab.title=copy.title(stand);tab.setAttribute('aria-label',tab.title);
    tab.append(img);
    const choose=()=>{if(current!==stand)display(stand);};
    // Immediately after a swipe the browser can suppress the synthetic click.
    // A stationary touch still chooses its tab once. Keep native keyboard and mouse clicks.
    let press;
    tab.onpointerdown=e=>{press=e.pointerType==='touch'&&e.isPrimary?e:null;};
    tab.onpointerup=e=>{
      if(press?.pointerId===e.pointerId&&Math.hypot(e.clientX-press.clientX,e.clientY-press.clientY)<9)choose();
      press=null;
    };
    tab.onpointercancel=()=>{press=null;};
    tab.onclick=choose;
    return tab;
  });
  nav.append(...tabs);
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
  // Translation is a fraction of the specimen, so a turn of the phone
  // keeps the same branch in view. Only a tap toggles the close view.
  let magnification=1,x=0,y=0;
  const poses=new Map();
  const gestures=new AbortController();
  function paint(){
    const edge=(magnification-1)/2;
    x=Math.max(-edge,Math.min(edge,x));y=Math.max(-edge,Math.min(edge,y));
    tree.classList.toggle('is-zoomed',magnification>1);
    tree.style.setProperty('--magnification',magnification);
    tree.style.setProperty('--x',x*100+'%');tree.style.setProperty('--y',y*100+'%');
    glass.setAttribute('aria-pressed',String(magnification>1));
  }
  function zoom(by,cx,cy){
    const before=magnification;
    magnification=Math.max(1,Math.min(6,before*by));
    const box=glass.getBoundingClientRect();
    if(box.width&&cx!=null){
      x+=((cx-box.left)/box.width-.5-x)*(1-magnification/before);
      y+=((cy-box.top)/box.height-.5-y)*(1-magnification/before);
    }
    paint();
  }
  function pan(dx,dy,pinch){
    if(!pinch&&magnification===1)zoom(1.55);
    x+=dx/Math.max(1,glass.clientWidth);y+=dy/Math.max(1,glass.clientHeight);paint();
  }
  const resetPointers=viewGestures(glass,{signal:gestures.signal,pan,zoom});
  glass.onclick=()=>{
    zoom(magnification>1?1/magnification:2.65);
    sound(magnification>1?'unfold':'space.settle',current.id,0);
  };
  glass.onkeydown=e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(['+','=','-','0'].includes(e.key))zoom(e.key==='0'?1/magnification:e.key==='-'?1/1.32:1.32);
    else if(e.key.startsWith('Arrow'))pan(e.key==='ArrowLeft'?30:e.key==='ArrowRight'?-30:0,e.key==='ArrowUp'?30:e.key==='ArrowDown'?-30:0);
    else return;
    e.preventDefault();e.stopPropagation();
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

  let current,selected=null,returning=false,rows=[],slices=[],active,scale,entrance;
  const still=()=>host.classList.contains('is-still')||!dialog.animate;
  // One surface, one reversible native animation. The controls, illustration and
  // scales never fly across one another. A change of tab is always explicit.
  function appear(){
    if(still())return;
    entrance=dialog.animate([{opacity:0},{opacity:0,offset:.28},{opacity:1}],
      {duration:300,easing:'ease-in-out'});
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
  dialog.snapshot=()=>({id:current.id,magnification,x,y,selected,scroll:dialog.scrollTop});
  function display(stand){
    if(returning)return;
    if(groups.contains(document.activeElement))total.focus({preventScroll:true});
    if(current)poses.set(current.id,dialog.snapshot());
    resetPointers();
    const saved=poses.get(stand.id)??(resume?.id===stand.id?resume:null);
    current=stand;selected=null;active=undefined;rows=[];slices=[];
    magnification=saved?.magnification??1;x=saved?.x??0;y=saved?.y??0;paint();
    pick(stand.id);
    dialog.dataset.tree=stand.id;
    // Reuse the decoded thumbnail. SVG stays vector at any zoom without expanding
    // every leaf's <use> subtree on the live page during a camera move.
    const mini=make('span','home-tree');
    const picture=tabs[stands.indexOf(stand)].firstChild.cloneNode();
    picture.decoding='sync';mini.append(picture);
    tree.replaceChildren(mini);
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
    if(saved&&rows[saved.selected]){
      selected=saved.selected;rows[selected].setAttribute('aria-pressed','true');
      total.setAttribute('aria-pressed','false');
    }
    highlight(selected);
    if(!dialog.open){dialog.showModal();if(!resume)appear();}
    dialog.scrollTop=saved?.scroll??0;
  }
  async function retreat(){
    if(returning)return;
    returning=true;
    if(entrance&&!still()){
      entrance.reverse();
      await entrance.finished.catch(()=>{});
    }
    if(dialog.open)dialog.close();
  }
  dialog.addEventListener('cancel',event=>{event.preventDefault();void retreat();});
  back.onclick=retreat;
  total.onclick=()=>select(null);
  open.onclick=event=>{
    if(event.button||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    if(returning)return;
    void go(current.id);
  };
  dialog.addEventListener('keydown',event=>{
    const action=bindingFor(keymap,event,['world','anywhere'])?.action;
    if(action==='tos.world.frame'||action==='tos.app.world')retreat();
    else return;
    event.preventDefault();event.stopPropagation();
  });
  const stopFlight=()=>{if(still()){entrance?.cancel();entrance=null;}};
  motion.addEventListener('click',stopFlight);
  const preference=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  preference?.addEventListener('change',stopFlight);
  dialog.addEventListener('close',()=>{
    gestures.abort();motion.removeEventListener('click',stopFlight);
    preference?.removeEventListener('change',stopFlight);
    if(!dialog.isConnected)return;
    entrance?.cancel();dialog.remove();close(current.id);
  },{once:true});
  display(stands.find(s=>s.id===id));
  return dialog;
}
