// One navigation, one owner. Home hands the chosen branch to the next document.
// Only the arriving page can paint a cover and it retires as soon as the reader is ready.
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

  function carry(id,paused=false){
    if(!TREES.includes(id))return;
    try{sessionStorage.setItem(carryKey,JSON.stringify({id,at:Date.now(),day:root.dataset.siteTheme==='noon',paused}));}catch{}
  }
  window.tosCosmos={carry,compass};
  if(!opening)return;
  let from;
  try{
    const saved=JSON.parse(sessionStorage.getItem(carryKey));sessionStorage.removeItem(carryKey);
    const age=Date.now()-saved?.at;
    if(saved?.id===stand&&age>=0&&age<15000)from=saved;
  }catch{}
  const day=from?from.day:root.dataset.siteTheme==='noon';
  if(from){
    window.tosCosmos.handoff=true;
    root.dataset.siteTheme=day?'noon':'midnight';
    root.style.colorScheme=day?'light':'dark';
  }
  const host=make('tos-cosmos');
  host.setAttribute('aria-hidden','true');
  host.dataset.state='on';
  host.dataset.day=String(day);
  if(TREES.includes(stand))host.dataset.tree=stand;
  if(from)host.classList.add('is-handoff');
  host.classList.toggle('is-still',!!(from?.paused||reduced?.matches));
  const field=make('cosmos-field',host),heart=make('cosmos-heart',host);
  const sky=make('cosmos-sky',field),near=make('cosmos-near',field);
  const dial=make('cosmos-dial',heart);
  dial.append(compass());
  make('cosmos-mark',heart);
  make('cosmos-heading',host).textContent=brand[localeNow()]||brand.en;
  make('cosmos-title',host).textContent=titleFor(stand);
  (document.body||root).append(host);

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

  // On a branch tap the actual map takes priority over the deep-sky decorations.
  // No extra canvases, secondary image requests, spinning dials or minimum display time.
  if(!from){
    make('cosmos-orbit',dial);
    try{cosmos(day);}catch{} // The opaque CSS plate survives loss of the drawing context.
  }
  let deadline=setTimeout(done,45000);
  function reset(){
    clearTimeout(deadline);
    epoch++;
    host.dataset.state='off';
    host.replaceChildren();
    window.removeEventListener('pageshow',resume);
  }
  function resume(e){if(e.persisted)reset();}
  function done(){
    if(host.dataset.state!=='on')return;
    clearTimeout(deadline);
    if(host.classList.contains('is-still')||reduced?.matches||document.hidden||!host.animate)return reset();
    host.dataset.state='leaving';
    // Remove the silhouette and lettering first so an unrelated map can never
    // be read through them. Animate the two flat plates in the native compositor.
    for(const el of [heart,host.querySelector('.cosmos-heading'),host.querySelector('.cosmos-title')]){
      el.animate([{opacity:1},{opacity:0}],{duration:110,fill:'forwards',easing:'ease-in'});
    }
    const reveal=host.animate([{opacity:1},{opacity:0}],{duration:155,delay:105,fill:'forwards',easing:'ease-out'});
    reveal.onfinish=reveal.oncancel=reset;
    deadline=setTimeout(reset,450);
  }
  window.tosCosmos.done=done;
  window.tosCosmos.reset=reset;
  window.addEventListener('pageshow',resume);
})();
