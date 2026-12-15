// The same astronomical instrument belongs to the branch, the lens and the stand. Only its
// address and animation clock cross the document boundary. No snapshots of the reader's screen.
(function(){
  'use strict';
  const script=document.currentScript,root=document.documentElement;
  if(!script||window.tosCosmos)return;
  const opening=script.dataset.cosmos!=='off',stand=script.dataset.stand||'';
  if(window.TosAndroid)root.dataset.tosAndroid='';
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const plates=(script.src||'').replace(/cosmos\.js(?:[?#].*)?$/,'')+'cosmos/';
  const make=(name,parent,tag='div')=>{
    const el=document.createElement(tag);el.className=name;
    if(parent)parent.append(el);return el;
  };
  var TITLES={zarathustra:{ru:'Заратустра',en:'Zarathustra',es:'Zaratustra',de:'Zarathustra','zh-Hans':'查拉图斯特拉'},
    antiquity:{ru:'Античность',en:'Antiquity',es:'Antigüedad',de:'Antike','zh-Hans':'古代'},
    aesthetics:{ru:'Эстетика',en:'Aesthetics',es:'Estética',de:'Ästhetik','zh-Hans':'美学'},
    population:{ru:'Популяция',en:'Population',es:'Población',de:'Population','zh-Hans':'人物'}};
  // The bonsai that have their own tree beside the sky (trees/<id>.svg): the heart of the sky shows it in place of
  // the Tree's mark (cosmos.css).
  var TREES=['zarathustra','antiquity','aesthetics','population'];
  function localeNow(){
    var value=null;try{value=new URLSearchParams(location.search).get('lang')||localStorage.getItem('tos.public-research.locale.v1');}catch(error){}
    value=value||navigator.language||'en';
    if(/^ru/i.test(value))return 'ru';if(/^es/i.test(value))return 'es';if(/^de/i.test(value))return 'de';if(/^zh/i.test(value))return 'zh-Hans';return 'en';
  }
  function titleFor(id){var names=TITLES[id];return names?names[localeNow()]||names.en:'';}
  const brand={ru:'Древо Софии',en:'Tree of Sophia',es:'Árbol de Sofía',de:'Tree of Sophia','zh-Hans':'智慧之树'};
  const carryKey='tos.cosmos.carry';
  const tau=2*Math.PI;
  const polar=(r,a)=>[Math.sin(a)*r,-Math.cos(a)*r].map(n=>n.toFixed(2)).join(' ');

  // All graduations on this outer circle measure angles. The separate inner scale in
  // the lens belongs to the real counts in that stand.
  function compass(){
    function add(parent,tag,attrs){
      const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
      for(const [key,v] of Object.entries(attrs))el.setAttribute(key,v);
      if(parent)parent.append(el);return el;
    }
    const svg=add(null,'svg',{viewBox:'-350 -350 700 700',class:'sophia-dial','aria-hidden':'true'});
    const fine=add(svg,'g',{opacity:.43});
    for(const r of [233,247,309,331])add(fine,'circle',{r});
    add(fine,'ellipse',{rx:376,ry:153,transform:'rotate(-23)'});
    add(fine,'ellipse',{rx:343,ry:111,transform:'rotate(31)',opacity:.45});
    let ticks='',major='';
    for(let i=0;i<180;i++){
      const a=tau*i/180;
      const d='M'+polar(328,a)+'L'+polar(i%15?i%5?324:318:312,a);
      if(i%5)ticks+=d;else major+=d;
    }
    add(fine,'path',{d:ticks,'stroke-width':1.45});
    add(svg,'path',{d:major,'stroke-width':1.4});
    for(let i=0;i<4;i++){
      const q=add(svg,'g',{transform:'rotate('+i*90+')'});
      add(q,'path',{d:'M-15 -331 0 -343 15 -331 0 -319Z M0 -349V-311'});
      add(q,'path',{fill:'currentColor',stroke:'none',d:'M0 -340Q1 -331 9 -331Q1 -331 0 -322Q-1 -331 -9 -331Q-1 -331 0 -340'});
      add(q,'path',{d:'M-206 -235A312 312 0 0 1 -40 -309M40 -309A312 312 0 0 1 206 -235',opacity:.75});
      add(q,'circle',{cx:226,cy:-226,r:4,fill:'currentColor'});
    }
    return svg;
  }

  const host=make('tos-cosmos');host.setAttribute('aria-hidden','true');host.dataset.state='off';
  const field=make('cosmos-field',host),heart=make('cosmos-heart',host);
  const sky=make('cosmos-sky',field),near=make('cosmos-near',field);
  const dial=make('cosmos-dial',heart),mark=make('cosmos-mark',heart);
  const heading=make('cosmos-heading',host),title=make('cosmos-title',host);
  const parent=document.body||root;
  parent.append(host);

  // One bounded, transparent plate. The wash underneath is CSS and survives a
  // lost canvas. A faint angled band of dust, point stars and diffraction spikes at three depths.
  function stars(day){
    const w=innerWidth||1280,h=innerHeight||800;
    const density=Math.min(devicePixelRatio||1,1.5,Math.sqrt(1600000/(w*h)));
    const c=make('cosmos-plate',sky,'canvas');
    c.width=Math.round(w*density);c.height=Math.round(h*density);
    const g=c.getContext('2d',{willReadFrequently:true});if(!g)return;
    g.scale(density,density);
    let seed=481;
    const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const colours=day?['#324d68','#876137','#536886']:['#e0eeff','#ffdc9c','#91bbff'];
    for(let i=0;i<Math.min(8500,w*h/160+480);i++){
      const x=rand()*w,n=rand()+rand()+rand()-1.5;
      const y=i%3?rand()*h:h*(.75-x/w*.55+n*.24);
      const r=.32+rand()**8*1.05;
      g.fillStyle=colours[i%3];g.globalAlpha=(day?.43:.88)*(.13+rand()*.87)*(i%3?1:.76);
      g.fillRect(x,y,r,r);
      if(i%131===1){
        const d=2+rand()*5;
        g.globalAlpha=day?.51:.88;
        g.beginPath();g.moveTo(x,y-d);g.quadraticCurveTo(x,y,x+d*.78,y);
        g.quadraticCurveTo(x,y,x,y+d);g.quadraticCurveTo(x,y,x-d*.78,y);
        g.quadraticCurveTo(x,y,x,y-d);g.fill();
      }
    }
    return [g,w,h,rand];
  }
  // The same hand-drawn plates used in the atlas, with the Sombrero kept edge-on.
  const galaxies=[
    {name:'whirlpool',x:83,y:30,size:38,tilt:-20},
    {name:'barred',x:14,y:64,size:34,tilt:30},
    {name:'sunflower',x:92,y:74,size:20,tilt:-43},
    {name:'sombrero',x:20,y:18,size:29,tilt:-13},
    {name:'hoag',x:66,y:88,size:11,tilt:10}
  ];
  let epoch=0;
  function cosmos(day){
    const generation=++epoch;
    const plate=stars(day);
    if(navigator.connection?.saveData)return;
    // Start image requests only once this sky is actually used.
    const compact=innerWidth<700||window.TosAndroid;
    for(const spec of galaxies.slice(0,compact?2:galaxies.length)){
      const image=make('cosmos-hero',near,'img');
      image.alt='';image.decoding='async';image.draggable=false;
      Object.assign(image.style,{left:spec.x+'%',top:(innerHeight>innerWidth*1.2?(spec.y<50?14:83):spec.y)+'%',width:spec.size+'vmin',rotate:spec.tilt+'deg'});
      image.onload=()=>image.classList.add('is-ready');
      image.onerror=()=>image.remove();
      image.src=plates+spec.name+'.webp';
    }
    if(!plate||compact)return;
    const atlas=new Image();atlas.decoding='async';
    atlas.onload=()=>{
      if(generation!==epoch)return;
      const [g,w,h,rand]=plate,cell=atlas.naturalWidth/5;
      g.globalAlpha=day?.15:.56;
      for(let n=0;n<40;n++){
        const x=w*rand(),y=h*rand(),r=12+rand()**2*40;
        g.save();g.translate(x,y);g.rotate(rand()*tau);
        g.drawImage(atlas,n%5*cell,Math.floor(n%25/5)*cell,cell,cell,-r/2,-r/2,r,r);g.restore();
      }
    };
    atlas.src=plates+'atlas.webp';
  }

  let departure=null,timeout,retire,arrival,ascent,started;
  function release(){
    epoch++;clearTimeout(timeout);clearTimeout(retire);clearTimeout(arrival);
    host.dataset.state='off';
    for(const node of [heart,mark,field,title,heading])node.getAnimations?.().forEach(a=>a.cancel());
    sky.replaceChildren();near.replaceChildren();dial.replaceChildren();
    if(host.parentNode!==parent)parent.append(host);
    ascent=null;
  }
  function finish(accepted){
    if(!departure)return;
    const done=departure;departure=null;
    clearTimeout(timeout);
    if(accepted){
      try{sessionStorage.setItem(carryKey,JSON.stringify({id:host.dataset.tree,started,day:host.dataset.day,still:host.classList.contains('is-still')}));}catch{}
      // A browser may cancel a navigation without dispatching pagehide.
      timeout=setTimeout(reset,5000);
    }
    done(accepted);
  }
  function reset(){
    finish(false);release();
  }
  function still(){return host.classList.contains('is-still');}
  function prepare(id,label,carry,paused){
    started=carry?.started??Date.now();
    const day=carry?carry.day==='true':root.dataset.siteTheme==='noon';
    host.dataset.day=String(day);
    host.classList.toggle('is-still',!!(paused||reduced?.matches||carry?.still));
    if(TREES.includes(id))host.dataset.tree=id;else delete host.dataset.tree;
    heading.textContent=brand[localeNow()]||brand.en;title.textContent=label||titleFor(id);
    host.style.setProperty('--age',-Math.max(0,Date.now()-started)+'ms');
    host.dataset.state='on';
    dial.append(compass());make('cosmos-orbit',dial);
    try{cosmos(day);}catch{} // The instrument and the book remain usable without a 2D context.
  }
  function lift(rect){
    const end=mark.getBoundingClientRect();
    if(!rect?.width||!end.width)return;
    const dx=rect.x+rect.width/2-end.x-end.width/2,dy=rect.y+rect.height/2-end.y-end.height/2;
    const begin='translate('+dx+'px,'+dy+'px) scale('+rect.width/end.width+')';
    const frames=[{transform:begin,opacity:rect.width<end.width*.5?0:1},{transform:'none',opacity:1}];
    return heart.animate(frames,{duration:640,fill:'backwards',easing:'cubic-bezier(.24,.7,.18,1)'});
  }
  function show({stand:id,title:label,from,dialog,paused}={}){
    reset();
    if(dialog?.open)dialog.append(host);
    prepare(id,label,null,paused);
    const ms=still()||!heart.animate?0:650;
    if(ms){
      ascent=lift(from);
      field.animate([{opacity:0,transform:'scale(1.08)'},{opacity:1,transform:'none'}],{duration:520,easing:'ease-in-out'});
      dial.animate([{opacity:0,transform:'rotate(-34deg) scale(.8)'},{opacity:1,transform:'none'}],{duration:620,easing:'ease-out'});
      for(const el of [title,heading])el.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],
        {duration:380,delay:210,easing:'ease-out',fill:'backwards'});
    }
    return new Promise(resolve=>{
      departure=resolve;
      if(ms)timeout=setTimeout(()=>finish(true),ms);else finish(true);
    });
  }
  function leave(back){
    if(host.dataset.state!=='on')return;
    clearTimeout(timeout);
    if(still()){release();return;}
    if(back&&ascent){
      // Reverse from the exact pose on screen, even on an immediate Escape.
      ascent.playbackRate=-1.3;ascent.play();
    }
    host.dataset.state=back?'returning':'leaving';
    retire=setTimeout(release,back?530:740);
  }
  function done(){
    if(host.dataset.state!=='on')return;
    clearTimeout(arrival);
    // No fixed wait on a warm navigation. A direct URL gets a single readable first frame.
    const remaining=still()?0:Math.min(440,440-(Date.now()-started));
    if(remaining>0)arrival=setTimeout(()=>leave(false),remaining);else leave(false);
  }
  function skip(){
    if(departure)finish(true);
    else if(host.dataset.state==='leaving'||host.dataset.state==='returning')release();
  }
  window.tosCosmos={show,done,reset,compass};
  window.addEventListener('pageshow',e=>{if(e.persisted)leave(true);});
  window.addEventListener('keydown',e=>{
    if(host.dataset.state==='off')return;
    if(departure&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&['Tab','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key)){
      e.preventDefault();e.stopImmediatePropagation();return;
    }
    if(e.key==='Escape'&&departure){e.preventDefault();e.stopImmediatePropagation();finish(false);leave(true);}
    else if(e.key==='Enter'||e.key===' '||e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();skip();}
  },true);
  host.addEventListener('click',skip);
  reduced?.addEventListener?.('change',e=>{if(e.matches){host.classList.add('is-still');skip();}});
  if(opening){
    let carry;
    try{
      const saved=JSON.parse(sessionStorage.getItem(carryKey));sessionStorage.removeItem(carryKey);
      const elapsed=Date.now()-saved?.started;
      if(saved?.id===stand&&elapsed>=0&&elapsed<15000)carry=saved;
    }catch{}
    prepare(stand,null,carry,false);
    if(!carry&&!still()&&heart.animate)heart.animate([{opacity:.35,transform:'scale(.86)'},{opacity:1,transform:'none'}],{duration:480,easing:'ease-out'});
    timeout=setTimeout(done,45000);
  }
})();
