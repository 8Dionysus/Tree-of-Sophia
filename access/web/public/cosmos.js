// One flight, owned by the arriving stand. Its distant plane is Webb's first
// deep field (public/cosmos/weic2209a.txt). The foreground is the Tree's art.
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

  const photograph=plates+'weic2209a.jpg';
  const economical=navigator.connection?.saveData;
  const galaxies=[
    {name:'whirlpool',x:80,y:55,tall:[78,74],size:44,tilt:-17,flat:.83,depth:1},
    {name:'barred',x:19,y:31,tall:[23,21],size:38,tilt:32,flat:.61,depth:.84},
    {name:'sunflower',x:89,y:17,tall:[85,12],size:23,tilt:-42,flat:.72,depth:.5},
    {name:'sombrero',x:27,y:83,tall:[23,80],size:37,tilt:-11,flat:1,depth:.78},
    {name:'hoag',x:10,y:61,tall:[12,57],size:16,tilt:12,flat:.94,depth:.33}
  ];

  let from,departing=false;
  function carry(id,paused=false,origin){
    if(!TREES.includes(id))return;
    const unit=n=>Math.max(0,Math.min(1,n));
    const x=origin?unit(origin.x/innerWidth):.5,y=origin?unit(origin.y/innerHeight):.44;
    try{
      sessionStorage.setItem(carryKey,JSON.stringify({id,at:Date.now(),day:root.dataset.siteTheme==='noon',paused,x,y,sound:window.tosSound?.settings}));
      departing=!paused&&!reduced?.matches;
    }catch{}
  }
  window.tosCosmos={carry,compass};
  // Only travel between a stand and the Tree. Never replay the instrument
  // on the way back, including when the browser rebuilds the home document.
  window.addEventListener('pageswap',e=>{
    const url=e.activation?.entry?.url;
    const path=url&&new URL(url).pathname;
    const returning=opening&&!from?.paused&&(path==='/'||path?.endsWith('/home/'));
    if(!departing&&!returning)e.viewTransition?.skipTransition();
    departing=false;
  });
  if(!opening){
    // The old map must remain visible until its photographic backdrop
    // has decoded, including when history has evicted the home page.
    window.addEventListener('pagereveal',event=>{
      const transition=event.viewTransition;
      if(!transition)return;
      root.dataset.returnField='waiting';
      const image=new Image();
      image.fetchPriority='high';image.src=photograph;
      const show=state=>{if(root.dataset.returnField==='waiting')root.dataset.returnField=state;};
      image.decode().then(()=>show('ready'),()=>show('missing'));
      transition.finished.finally(()=>{delete root.dataset.returnField;});
    });
    // Warm the photograph after the landscape, never on the click's critical path.
    if(!economical)window.addEventListener('load',()=>{
      const warm=()=>{
        if(document.hidden||departing)return;
        const style=document.createElement('link');
        style.rel='prefetch';style.as='style';style.href=new URL('cosmos-flight.css',script.src||location.href).href;
        document.head.append(style);
        const image=new Image();
        image.fetchPriority='low';image.decoding='async';image.src=photograph;
      };
      if(window.requestIdleCallback)window.requestIdleCallback(warm,{timeout:900});else setTimeout(warm,0);
    },{once:true});
    return;
  }
  try{
    const saved=JSON.parse(sessionStorage.getItem(carryKey));sessionStorage.removeItem(carryKey);
    const age=Date.now()-saved?.at;
    if(saved?.id===stand&&age>=0&&age<15000)from=saved;
  }catch{}
  if(from){
    const day=from.day;
    window.tosCosmos.handoff=true;
    root.dataset.siteTheme=day?'noon':'midnight';
    root.style.colorScheme=day?'light':'dark';
  }
  const host=make('tos-cosmos');
  let mount,flight;
  window.tosCosmos.attach=fn=>{
    mount=fn;
    if(host.dataset.state==='on')connect();
  };
  window.tosCosmos.explore=view=>{
    if(!mount||host.dataset.state!=='off')return;
    show(true,view);
  };
  let connect;
  show(false);
  function show(inspect,map=null){
    const day=root.dataset.siteTheme==='noon';
    host.className='tos-cosmos';
    host.setAttribute('aria-hidden','true');
    host.dataset.state='on';
    host.dataset.day=String(day);
    if(TREES.includes(stand))host.dataset.tree=stand;
    if(from||inspect)host.classList.add('is-handoff');
    const still=()=>from?.paused||reduced?.matches||!host.animate;
    host.classList.toggle('is-still',!!still());
    const field=make('cosmos-field',host);
    const deep=make('cosmos-deep',field,'img');
    deep.alt='';deep.fetchPriority='high';deep.decoding='async';
    deep.onerror=()=>{host.classList.add('no-plate');deep.remove();};
    deep.src=photograph;
    const sky=make('cosmos-sky',field),near=make('cosmos-near',field);
    const heart=make('cosmos-heart',host),dial=make('cosmos-dial',heart);
    dial.append(compass());make('cosmos-orbit',dial);
    make('cosmos-mark',heart);
    const heading=make('cosmos-heading',host),title=make('cosmos-title',host);
    heading.textContent=brand[localeNow()]||brand.en;title.textContent=titleFor(stand);
    const credit=make('cosmos-credit',host);
    const source=make('cosmos-plate-name',credit,'a');
    source.href='https://esawebb.org/images/weic2209a/';source.target='_blank';source.rel='noopener noreferrer';
    source.textContent='Webb / NIRCam  ·  SMACS 0723';
    const attribution=make('cosmos-attribution',credit,'span');
    attribution.append('NASA, ESA, CSA, and STScI  ·  ');
    const licence=make('cosmos-licence',attribution,'a');
    licence.href='https://creativecommons.org/licenses/by/4.0/';licence.target='_blank';licence.rel='noopener noreferrer';licence.textContent='CC BY 4.0';
    if(from&&!inspect&&!still()){
      const spark=make('cosmos-spark',host);
      spark.style.setProperty('--dx',((from.x??.5)-.5)*100+'vw');
      spark.style.setProperty('--origin-y',(from.y??.44)*100);
    }
    (document.fullscreenElement||document.body||root).append(host);
    let started=performance.now();

    // The two near planes have perspective: screen displacement grows as the
    // inverse of the remaining distance. Only their transforms move after paint.
    const portrait=window.matchMedia?.('(max-aspect-ratio: 9/10)');
    function compose(){
      const tall=portrait?.matches;
      for(const [i,el] of [...near.children].entries()){
        const spec=galaxies[i],at=tall?spec.tall:[spec.x,spec.y];
        el.style.left=at[0]+'%';el.style.top=at[1]+'%';
        el.style.transformOrigin=(50-at[0])+'vw calc((var(--focus) - '+at[1]+') * 1vh)';
      }
    }
    if(!economical){
      for(const spec of galaxies){
        const plane=make('cosmos-plane',near),image=make('cosmos-hero',plane,'img');
        image.alt='';image.draggable=false;image.decoding='async';
        image.style.width=spec.size+'vmin';
        image.style.transform='translate(-50%,-50%) rotate('+spec.tilt+'deg) scaleY('+spec.flat+')';
        plane.style.setProperty('--depth',spec.depth);
        image.onload=()=>image.classList.add('is-ready');
        image.onerror=()=>image.remove();
        image.src=plates+spec.name+'.webp';
      }
      compose();
      portrait?.addEventListener?.('change',compose);
    }

    // One bounded transparent sheet replaces the old stack of full-screen
    // bitmaps. No per-frame drawing, pixel reads or dependency on a GPU context.
    const seeds=[];
    function stars(){
      const w=innerWidth||1280,h=innerHeight||800;
      const density=Math.min(devicePixelRatio||1,1.5,Math.sqrt(1.6e6/(w*h)));
      const c=make('cosmos-plate',sky,'canvas');
      c.width=Math.round(w*density);c.height=Math.round(h*density);
      const g=c.getContext('2d',{willReadFrequently:true});if(!g)return;
      g.scale(density,density);
      let seed=481;
      const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
      const colours=day?['#253d67','#856235','#407495']:['#d0e6ff','#ffda9e','#96c3ff'];
      for(let i=0;i<Math.min(2000,w*h/900+190);i++){
        const x=rand()*w,y=rand()*h,r=.48+rand()**6*1.17;
        if(r>.65||i%107===2)seeds.push([x/w,y/h]);
        g.fillStyle=colours[i%3];g.globalAlpha=.12+rand()*.63;
        g.fillRect(x,y,r,r);
        if(i%107===2){
          // Six long, two shorter diffraction spikes, aligned with the Webb field.
          const d=6+rand()*13;
          g.save();g.translate(x,y);
          const glow=g.createRadialGradient(0,0,0,0,0,d*.58);
          glow.addColorStop(0,g.fillStyle);glow.addColorStop(.24,g.fillStyle+'5e');glow.addColorStop(1,'transparent');
          g.fillStyle=glow;g.fillRect(-d,-d,2*d,2*d);
          g.fillStyle=day?'#784d28':'#fff9ea';g.globalAlpha=.86;
          for(const angle of [0,Math.PI/6,Math.PI/2,-Math.PI/6]){
            const a=angle?d:d*.47;
            g.save();g.rotate(angle);g.beginPath();g.moveTo(-a,0);g.lineTo(0,-.58);g.lineTo(a,0);g.lineTo(0,.58);g.fill();g.restore();
          }
          g.restore();
        }
      }
      if(economical)return;
      const atlas=new Image();atlas.decoding='async';
      atlas.onload=()=>{
        if(!c.isConnected||host.dataset.state!=='on')return;
        const cell=atlas.naturalWidth/5;
        g.globalAlpha=day?.48:.72;
        for(let n=0;n<Math.min(52,10+w*h/24000);n++){
          const x=w*rand(),y=h*rand(),r=12+rand()**2*39;
          g.save();g.translate(x,y);g.rotate(rand()*tau);
          g.drawImage(atlas,n%5*cell,Math.floor(n%25/5)*cell,cell,cell,-r/2,-r/2,r,r);g.restore();
        }
      };
      atlas.src=plates+'atlas.webp';
    }
    // Let the photographic field reach the screen before painting dust.
    // A fast skip must not populate the next visit with the old plate.
    const paintStars=()=>{
      if(!sky.isConnected||host.dataset.state!=='on')return;
      try{stars();}catch{} // The field and instrument survive unavailable canvas.
    };
    if(inspect||still())paintStars();
    else requestAnimationFrame(()=>setTimeout(paintStars,0));

    let ready=inspect,held=false,skip=false,downAt=0,deadline,complete;
    const finished=new Promise(resolve=>{complete=resolve;});
    window.tosCosmos.finished=finished;
    if(!inspect)deadline=setTimeout(reset,45000);
    function hold(value){
      if(value===held||host.dataset.state!=='on')return;
      held=value;
      if(held){
        skip=false;
        downAt=performance.now();
        if(ready){clearTimeout(deadline);map?.coverMap?.(true);}
      }else{
        started+=performance.now()-downAt;
        if(ready)finish();
      }
    }
    function reset(){
      if(host.dataset.state==='off')return;
      clearTimeout(deadline);
      host.dataset.state='off';
      flight?.dispose();
      map?.coverMap?.(false);
      flight=null;map=null;connect=null;
      window.tosCosmos.done=window.tosCosmos.reset=()=>{};
      host.removeAttribute('role');
      host.removeAttribute('aria-modal');
      portrait?.removeEventListener?.('change',compose);
      host.removeEventListener('click',advance);
      host.getAnimations?.().forEach(animation=>animation.cancel());
      window.removeEventListener('keydown',key,true);
      window.removeEventListener('pageshow',resume);
      reduced?.removeEventListener?.('change',preference);
      host.querySelectorAll('canvas').forEach(c=>{c.width=0;});
      host.replaceChildren();
      complete();
    }
    function resume(e){if(e.persisted)reset();}
    function leave(){
      if(host.dataset.state!=='on')return;
      host.dataset.state='leaving';
      // The projection is read only once. If this is a reader page without a
      // visible map the original photographic exit is still complete on its own.
      let landing=false;
      try{landing=flight?.land(map);}catch{}
      const duration=landing?800:560;
      // Fly past the foreground. The map becomes legible only once the specimen
      // and its inscription have passed, so the two trees never overlap.
      const out=(el,scale,ms)=>el.animate([{opacity:1,transform:'none'},{opacity:0,transform:'scale('+scale+')'}],
        {duration:ms,easing:'cubic-bezier(.42,0,.78,.48)',fill:'forwards'});
      out(heart,1.24,255);out(title,1.05,190);out(heading,1.02,190);
      out(near,1.47,duration);out(sky,1.85,duration);
      out(credit,1,210);
      const reveal=field.animate([{opacity:1},{opacity:0}],{delay:landing?420:245,duration:landing?380:315,fill:'forwards',easing:'ease-in-out'});
      reveal.onfinish=reveal.oncancel=reset;
      deadline=setTimeout(reset,duration+250);
    }
    function done(sky){
      if(ready||host.dataset.state!=='on')return;
      map=sky;ready=true;clearTimeout(deadline);
      if(held&&!skip)map?.coverMap?.(true);
      else finish();
      return finished;
    }
    function finish(){
      if(inspect||still()||skip||document.hidden)return reset();
      // Loading and flight run concurrently. A long load owes no extra hold.
      const remaining=970-(performance.now()-started);
      if(remaining>0)deadline=setTimeout(leave,remaining);else leave();
    }
    function advance(e){
      if(e&&(held||e.target.closest?.('button,a')||e.defaultPrevented))return;
      skip=true;if(ready)reset();
    }
    function key(e){
      if(e.key==='Enter'&&e.target.closest?.('.cosmos-credit a'))return;
      if(flight?.key(e)){e.preventDefault();e.stopImmediatePropagation();return;}
      if(held){
        if(!e.ctrlKey&&!e.metaKey&&!e.altKey)e.stopImmediatePropagation();
        return;
      }
      if(['Enter',' ','Escape'].includes(e.key)){
        e.preventDefault();e.stopImmediatePropagation();advance();
      }
    }
    function preference(e){if(e.matches){host.classList.add('is-still');advance();}}
    window.tosCosmos.done=done;
    window.tosCosmos.reset=reset;
    window.addEventListener('pageshow',resume);
    window.addEventListener('keydown',key,true);
    host.addEventListener('click',advance);
    reduced?.addEventListener?.('change',preference);
    connect=()=>{flight=mount({host,deep,stand,inspect,seeds,hold,advance,still,locale:localeNow(),
      sound:window.tosSound?.settings??from?.sound});};
    if(mount)connect();
  }
})();
