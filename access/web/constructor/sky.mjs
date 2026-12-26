import {fogLayers} from './sky-fog.mjs';
import { SophiaGpuCanvas } from '../src/observatory/gpu-canvas.js';
import {AGENT_NEAR_ZOOM,agentTextImages,drawAgentMarks} from './sky-agent-marks.mjs';
import {MAX_FRAME_ZOOM,validateSkyPose} from './sky-pose.mjs';
import {FOCAL,baseScale,cameraFrame,projectPoint,unprojectPoint,inViewport} from './sky-camera.mjs';
import {readPaper} from './sky-paper.mjs';
import {countStars,meetsStar,starCells} from './star-cells.mjs';
import {scaleLabelClear} from './scale-labels.mjs';
import deployment from '../../profiles/deployment-profile.default.v1.json' with {type:'json'};

// Spatial view over a session-local graph; preserves the observatory atmosphere.
// Options are opt-in so the constructor keeps its own behaviour: rotate:false
// makes a plain drag pan and leaves turning to Shift+drag, and getViewport
// supplies the actually free area. For a space that is read in depth: rest is
// the pose the view returns to and frames in; intro lets the space turn into
// that pose once, or 'settled' starts in its final framing after a handoff.
// holdToMove (ms) picks a star up only
// once it is held still, while a quick drag from a star turns the view with
// turnFromStars; touch gives two fingers the pan and the pinch; secondaryPan
// pans with the right or middle button; inertia lets a turn coast to rest;
// depthCue dims what lies further back; planarMoves keeps a moved star in its
// own depth; onPose hears every turn of the view. Such a space may lay its
// stars on named planes of depth (state.planes), shown while it turns.
export function mountConstructorSky(root, {preparedFog=null,onSelect, onMove, onEdgeSelect=()=>{}, onBackground=null, getViewport=null, rotate=true, dragNodes=true, rest=null, intro=false, holdToMove=0, turnFromStars=false, touch=false, secondaryPan=false, inertia=false, depthCue=false, planarMoves=false, onPose=null, nativeTitles=true, onEdgeHover=null, onThreadSelect=null, threadsFor=null, obstacles=null, controls=null}) {
  // The device's own steering (turn and zoom speed, coasting, inversion), read at every gesture.
  const steer=()=>controls?.()??{};
  let canvas=root.querySelector('canvas'),ctx,renderer='canvas-fallback';
  try {
    ctx=new SophiaGpuCanvas(canvas,gl=>{
      let name='';
      try{const debug=gl.getExtension('WEBGL_debug_renderer_info');if(debug)name=gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)||'';}catch{}
      if(name&&!/swiftshader|llvmpipe|softpipe|lavapipe|software rasterizer/i.test(name))return true;
      renderer='canvas2d-fallback';return false;
    });
    renderer='webgl2';
  } catch {
    const next=canvas.cloneNode();canvas.replaceWith(next);canvas=next;
    ctx=canvas.getContext('2d',{alpha:false});
  }
  if(!ctx)throw new Error('Canvas unavailable');
  root.dataset.renderer=renderer;
  const softwareRenderer=renderer!=='webgl2';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const design={atmosphere:'midnight',density:softwareRenderer?.34:.58};
  // A star's ray in three steps from the star outwards: where each begins and ends along the ray, its light and its width.
  const RAY_STEPS=[[0,.42,1,.85],[.42,.74,.5,.68],[.74,1,.18,.52]],RAY_DIRS=[[1,0],[-1,0],[0,1],[0,-1]];
  ctx.setStarRays?.(RAY_STEPS);
  let seed=7239;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
  const smooth=(a,b,v)=>{const x=Math.max(0,Math.min(1,(v-a)/(b-a)));return x*x*(3-2*x)};
  const dust=Array.from({length:2200},(_,i)=>{
    const layer=i%25===0?2:i%5<2?1:0;
    const sx=(rnd()-.5)*2.75;
    const sy=rnd()<.58&&layer===0?sx*.34+(rnd()+rnd()+rnd()-1.5)*.54:(rnd()-.5)*2.7;
    const minZ=[-2400,-920,220][layer],range=[1530,1150,570][layer];
    const phase=rnd()*Math.PI*2;
    return{layer,sx,sy,minZ,range,offset:rnd(),cycle:[230,135,92][layer]*(.8+rnd()*.5),
      size:layer===2?1.25+rnd()*1.5:layer===1?.65+rnd()*.85:.38+rnd()*.65,
      phase,freq:.55+rnd()*1.5,tone:Math.floor(rnd()*6),alpha:[.30,.58,.36][layer]*(.55+rnd()*.65),
      flare:rnd()>.95,drift:(rnd()-.5)*26,x:0,y:0};
  });
  const starColors=['#bdd5ed','#95bde0','#e3eaf5','#dfcfb5','#aeb8e7','#f0e3c9'];
  const sprites=new Map();
  // A small, shared texture per sign and fill. No SVG parsing or measuring
  // labels during a turn. The day theme reverses this ink with the sky.
  const signs=new Map();
  function signImage(glyph,solid){
    const key=glyph.family+solid;
    if(signs.has(key))return signs.get(key);
    if(typeof Path2D==='undefined')return null;
    const image=document.createElement('canvas');image.width=image.height=48;
    const brush=image.getContext('2d');if(!brush)return null;
    brush.scale(3,3);brush.lineWidth=1.45;brush.lineCap=brush.lineJoin='round';
    brush.fillStyle=brush.strokeStyle=solid?'#081220':'#fff3d7';
    brush.stroke(new Path2D(glyph.path));
    for(const [x,y,r] of glyph.stars){brush.beginPath();brush.arc(x,y,r,0,Math.PI*2);brush.fill();}
    signs.set(key,image);
    return image;
  }
  function sprite(color){if(sprites.has(color))return sprites.get(color);const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,color+'c0');r.addColorStop(.05,color+'80');r.addColorStop(.16,color+'30');r.addColorStop(.45,color+'0c');r.addColorStop(1,color+'00');g.fillStyle=r;g.fillRect(0,0,128,128);sprites.set(color,c);return c;}
  const nebula=document.createElement('canvas');nebula.width=1100;nebula.height=780;
  const ng=nebula.getContext('2d');
  function paintNebula(){
    ng.fillStyle='#04070e';ng.fillRect(0,0,1100,780);
    const cool=design.atmosphere==='deepblue';
    const clouds=[[210,260,390,cool?'#10264c':'#111c33'],[620,410,375,cool?'#102d3a':'#142c31'],[930,555,330,'#231d38'],[585,405,170,'#242523']];
    for(const[x,y,r,c]of clouds){const a=ng.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,c+'b0');a.addColorStop(.5,c+'65');a.addColorStop(1,c+'00');ng.fillStyle=a;ng.fillRect(0,0,1100,780)}
    ctx.invalidateImage?.(nebula);
  }
  let fog;
  function clouds(){
    if(!fog){
      fog=(preparedFog?.()??fogLayers()).map(({data,width,height})=>{
        const c=document.createElement('canvas');c.width=width;c.height=height;
        const g=c.getContext('2d'),image=g.createImageData(width,height);
        image.data.set(data);g.putImageData(image,0,0);return c;
      });
    }
    return fog;
  }
  // ── The day. A light page shows this canvas through invert(1) hue-rotate(180deg) contrast(1.25) saturate(1.25)
  // (site-theme.css): the night turned over. The day's own light and colours are drawn here as the night colours
  // that filter turns into them, so the day is a cosmos turned over: lit paper where the night was dark, tinted
  // shadow where it had clouds, motes of gold where it had stars.
  const LUMA=[.213,.715,.072],DAY_CONTRAST=1.25,DAY_SATURATE=1.25;
  function nightOf(hex){
    let c=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
    const luma=v=>LUMA[0]*v[0]+LUMA[1]*v[1]+LUMA[2]*v[2];
    let l=luma(c);c=c.map(v=>l+(v-l)/DAY_SATURATE);            // saturate undone
    c=c.map(v=>(v-.5)/DAY_CONTRAST+.5);                         // contrast undone
    l=luma(c);c=c.map(v=>2*l-v);                                // hue-rotate(180deg) is its own inverse
    return '#'+c.map(v=>Math.round(Math.max(0,Math.min(1,1-v))*255).toString(16).padStart(2,'0')).join('');
  }
  const nightCache=new Map(),night=hex=>{let v=nightCache.get(hex);if(!v){v=nightOf(hex);nightCache.set(hex,v);}return v;};
  // The day's air, toward which what lies back pales.
  const AIR=night('#B3B6C4');
  // The day mixes every star, link and line toward its air each frame; a mix is worked out once per 1/128 of the way,
  // finer than one step of a colour channel between any two of the scene's colours.
  const mixes=new Map();
  const mixHex=(a,b,t)=>{if(t<=0)return a;const step=Math.round(Math.min(1,t)*128),key=a+b+step;let mixed=mixes.get(key);if(mixed)return mixed;
    const p=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)),A=p(a),B=p(b);mixed='#'+A.map((v,i)=>Math.round(v+(B[i]-v)*step/128).toString(16).padStart(2,'0')).join('');
    if(mixes.size>4096)mixes.clear();mixes.set(key,mixed);return mixed;};
  // A star, a link or a line keeps the tints it has taken, one for each step of depth, so a step it has stood at mixes
  // nothing again.
  const tint=(holder,a,b,t)=>{if(t<=0)return a;if(holder.tintA!==a||holder.tintB!==b){holder.tintA=a;holder.tintB=b;holder.tints=[];}
    return holder.tints[Math.round(Math.min(1,t)*128)]??=mixHex(a,b,t);};
  // The paper is a shade under white, so the noon light can stand brighter than it; washes of warm umber, lilac and
  // sage lie toward the edges as the day's coloured shadow, never round the tree.
  // The day's textures are soft, so they are kept small: they share one atlas with the night's on the GPU.
  const dayGround=document.createElement('canvas');dayGround.width=550;dayGround.height=390;
  {const g=dayGround.getContext('2d');g.scale(.5,.5);g.fillStyle=nightOf('#F8F5EF');g.fillRect(0,0,1100,780);
    for(const [x,y,r,hex,a] of [[90,740,560,'#E8DACA',.75],[1040,150,480,'#E3DEEB',.7],[1010,770,460,'#DEE5D6',.65],[40,90,400,'#F0E6D6',.55],[560,860,420,'#EDE3D5',.5]]){
      const n=nightOf(hex),grad=g.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,n+Math.round(a*255).toString(16).padStart(2,'0'));grad.addColorStop(.55,n+Math.round(a*110).toString(16).padStart(2,'0'));grad.addColorStop(1,n+'00');g.fillStyle=grad;g.fillRect(0,0,1100,780);}}
  const radialTexture=(hex,size,stops)=>{const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d'),h=size/2,grad=g.createRadialGradient(h,h,0,h,h,h),n=nightOf(hex);for(const [at,a] of stops)grad.addColorStop(at,n+Math.round(a*255).toString(16).padStart(2,'0'));g.fillStyle=grad;g.fillRect(0,0,size,size);return c;};
  // The noon light from above, a shadow's soft blot, and a ray of light falling from the top.
  const dayLight=radialTexture('#FFFFFF',256,[[0,1],[.35,.62],[.7,.18],[1,0]]);
  const dayShadow=radialTexture('#5C4E40',256,[[0,.9],[.4,.55],[.75,.16],[1,0]]);
  const dayRay=document.createElement('canvas');dayRay.width=64;dayRay.height=512;
  {const g=dayRay.getContext('2d'),n=nightOf('#FFFFFF'),im=g.createImageData(64,512),d=im.data,[r,gg,b]=[1,3,5].map(i=>parseInt(n.slice(i,i+2),16));
    for(let y=0;y<512;y++){const t=y/512,half=5+26*t,fade=Math.sin(Math.PI*Math.min(1,t*1.15))*(1-t*.55);
      for(let x=0;x<64;x++){const k=(y*64+x)*4,dx=(x-32)/half,a=Math.exp(-dx*dx*2.2)*fade;d[k]=r;d[k+1]=gg;d[k+2]=b;d[k+3]=Math.round(a*120);}}
    g.putImageData(im,0,0);}
  // Stars of the night turn into motes of gold drifting in the light.
  const moteColors=['#B48C3C','#C49E57','#A27A3A','#CFAE6C','#9A8467','#B5966C'].map(nightOf);
  // The tree's ground, when the layout has one: its shadow lies on it in the day.
  let shade=null;

  // The rest the view returns to; a layout may set its own (a lens that measures in volume is seen from above and aside).
  const baseRestYaw=Number.isFinite(rest?.yaw)?rest.yaw:0,baseRestPitch=Number.isFinite(rest?.pitch)?rest.pitch:-.055;
  let restYaw=baseRestYaw,restPitch=baseRestPitch;
  // The view turns all the way round and over the top and the bottom, stopping short of the poles,
  // where up would flip. A return to a pose takes the shorter way round.
  const PITCH=[-1.45,1.45],TURN=Math.PI*2;
  const nearestTurn=(target,from)=>target+TURN*Math.round((from-target)/TURN);
  // The agents' role lines, painted once per line and pixel ratio.
  const agentText=agentTextImages();
  let w=1,h=1,dpr=1,base=1,skyTime=0,yaw=restYaw,pitch=restPitch,zoom=1;
  let tyaw=restYaw,tpitch=restPitch,tzoom=1,pan={x:0,y:0},tpan={x:0,y:0},eye={x:0,y:0},calm=0,revealId=null,stretchY=1,tstretchY=1,measured=null;
  // The fit the framing chose for the space seen from the front, and the pose and layout the turned fit was last worked out for.
  let frontFit=0,fittedFor='',layoutVersion=0,neighbourhoodPending=null;
  // In a space laid out whole (the tree) a chosen star brings its neighbourhood near and to the middle of the view.
  let closeIn=false,edgeChosenAt=-Infinity;
  let tracedStar=null,traceStart=-Infinity;
  // How far the view has gathered to a chosen star: 0 open, 1 gathered.
  let focusMix=0;
  // A turn keeps its last speed when let go and coasts to rest; a pose heard last is not told again.
  let velocity=null,lastTurn=null,introDone=false,introPending=false,introUntil=0,turnShownUntil=0,reveal=0,heardPose='',framedOnce=false;
  let skyCos=1,skySin=0,skyPitchCos=1,skyPitchSin=0,last=0,nextFrameAt=0,frameInterval=0,raf=0,hover=null,playing=!reduced.matches&&!softwareRenderer,drag=null,disposed=false,directTurn=false;
  // While an opaque page covers the whole sky (setCovered), the sky rests as it does in a hidden tab, and comes back with
  // a full frame when any of it shows again.
  let covered=false;
  let frameCount=0,drawSum=0,frameSum=0;
  // Two kinds of frame. While the view, a layout, a chosen star or a name is on its way, a frame lays the names out and
  // moves the stars' buttons with the drawing. Once all of that rests, the sky alone goes on (its dust, fog and light,
  // a chosen star's orbit) and the names and buttons stand where they were laid until something changes: `kick` asks
  // for the next full frame. A resting sky moves so slowly that a frame a vsync or three apart shows the same motion,
  // so it is drawn less often; a moving view is drawn as often as the device keeps up with, up to the display's rate.
  let domDirty=true,domActive=true,motionCost=10,namesWanted=true,namesHeld=false;
  // The resting middle of the scene, kept from the last full frame (`layered`), and what turns in it with the sky's time:
  // a chosen star's orbit, a waiting star's broken halo and a chosen link's spark, drawn over it each frame.
  let layered=null,keptRun=null,turningStars=[],spark=null;
  // The record a star goes to the GPU painter in, reused from star to star.
  const STAR={};
  const AMBIENT_FRAME=1000/22,WRITTEN=Symbol('written');
  // The sky's own life (twinkle, a chosen star's orbit, a link's spark) rests when nobody has touched the page for a
  // while: a still window costs no frames and no power, and the first move, key or wheel wakes it at once. How long
  // "a while" is lives in the deployment profile (web.sky_ambient_rest_ms), with the measurement behind it.
  const AMBIENT_REST=deployment.web.sky_ambient_rest_ms;let touchedAt=performance.now();
  // The interval between frames of a moving view, from what its full frames have cost on this device: at the display's
  // rate while a frame's script takes under about nine and a half milliseconds, thirty frames a second under thirteen,
  // twenty above. A pace steps only once the cost is clearly past its limit, so it never flickers between two.
  const MOTION_LIMITS=[9.5,13],MOTION_FRAMES=[1000/62,1000/32,1000/22];let pace=1;
  const motionFrame=()=>{
    if(softwareRenderer)return 1000/28;
    if(pace>0&&motionCost<MOTION_LIMITS[pace-1]-.75)pace--;else if(pace<2&&motionCost>MOTION_LIMITS[pace]+.75)pace++;
    return MOTION_FRAMES[pace];
  };
  // A style or attribute is written only when it changes, so a frame that leaves a button where it was costs it nothing.
  const put=(el,key,value)=>{const had=el[WRITTEN]??(el[WRITTEN]={});if(had[key]===value)return false;had[key]=value;return true;};
  const setStyle=(el,name,value)=>{if(put(el,name,value))el.style[name]=value;};
  const setVar=(el,name,value)=>{if(put(el,name,value))el.style.setProperty(name,value);};
  const setData=(el,name,value)=>{
    if(!put(el,'data-'+name,value))return false;
    el.dataset[name]=value;return true;
  };
  const setHidden=(el,value)=>{if(el.hidden!==value)el.hidden=value;};
  const setStyles=(el,styles)=>{for(const name in styles)setStyle(el,name,styles[name]);};
  const setFlag=(el,name,on)=>{if(put(el,'data-'+name,on?'true':null)){if(on)el.dataset[name]='true';else delete el.dataset[name];}};
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const makeLayer=className=>{let el=root.querySelector('.'+className);if(!el){el=document.createElement('div');el.className=className;root.append(el);}Object.assign(el.style,{position:'absolute',inset:'0',pointerEvents:'none'});return el;};
  const layer=makeLayer('tree-stars'),clusterLayer=makeLayer('tree-clusters'),edgeLayer=makeLayer('edge-labels');
  // A scale's rules and rows' threads lie under the stars.
  const ruleLayer=makeLayer('tree-rules');if(ruleLayer.nextElementSibling!==layer)root.insertBefore(ruleLayer,layer);
  // A plane's parallels and a measure's rings are clipped to the free area, under the rules.
  const ringLayer=makeLayer('tree-rings');if(ringLayer.nextElementSibling!==ruleLayer)root.insertBefore(ringLayer,ruleLayer);
  const underStars=new Set(['rule','thread','hrule','ring']),clipped=new Set(['hrule','ring']);
  const relationColors={contains:'#829dbb',supports:'#b7c991',interprets:'#bea7e1',questions:'#e5a18f',contrasts:'#e09591',echoes:'#8ecbc4',develops:'#e0c48c',compares:'#96b7e4',translates:'#8ebdc9',relates:'#a5b7cf'};
  const hex=(value,fallback)=>/^#[a-f\d]{6}$/i.test(value??'')?value:/^#[a-f\d]{3}$/i.test(value??'')?'#'+[...value.slice(1)].map(c=>c+c).join(''):fallback;
  // How strongly links and lines are inked: more on a light page, where a thin dark line reads fainter than its twin on the night.
  let ink=1;
  // On a light page depth is the day's air: what lies further back pales into the paper, and a near star
  // stands over the page with a soft shadow. 0 on the night, 1 on a light page.
  const daylight=()=>ink>1?1:0;
  // The stars a lens pointed at in the rail would show; the rest of the sky waits in the dark until the pointer leaves.
  let previewIds=null;
  const previewOut=n=>!!previewIds&&!previewIds.has(n.id);
  let nodes=[],edges=[],clusters=[],backdrop=[],backdropTints=[],planes=[],threads=[],lit=null,litGlow=0,selectedId=null,selectedEdgeId=null,hoverEdge=null,linkFrom=null,center=[0,0,0],targetCenter=[0,0,0],fitScale=1,targetFit=1,edgeHits=[],measureLabels=true,aspectIds=null;
  // Use the same threshold to start a drag and to cancel a tap.
  const dragThreshold=5;
  let byId=new Map(),starOrder=0,tap=null;
  const stacking=[];
  // Dots: material a view draws on the sky alone, without a star of its own, where a star each would be too many for the
  // page (the thousands of members of a population). The pointer reaches a dot at its centre and names it; choosing a dot
  // chooses its id, as choosing a star does, and the page may then give it a star. A view without dots draws none.
  let dots=[],dotX=new Float32Array(0),dotY=new Float32Array(0),dotShown=new Uint8Array(0),hoverDot=-1;
  const dotLabel=document.createElement('span');dotLabel.className='tree-dot-label';dotLabel.hidden=true;Object.assign(dotLabel.style,{position:'absolute',left:'0',top:'0',pointerEvents:'none'});layer.append(dotLabel);
  let groundStars=null;
  let viewport={left:0,right:1,top:0,bottom:1},targetViewport={...viewport},uiObstacles=[];
  let canvasRect=null; // the canvas's place on the page, read once per layout (see pointer())
  const colorOf=n=>hex(n.color,({work:'#a8cde5',part:'#88aaca',chapter:'#b2aedc',fragment:'#dac697',dossier:'#c7a5e6',concept:'#f4cf87',interpretation:'#ba9be5',question:'#83cec7',note:'#b9c7d5',excerpt:'#dfc18e',figure:'#b9c9e5',symbol:'#91ccc5',tradition:'#b5abd3'}[n.kind]||'#bdcfdf'));
  let bonsai=false,overview=null;
  function rememberOverview(id){
    if(bonsai&&id&&!overview)overview={yaw:tyaw,pitch:tpitch,zoom:tzoom,pan:{...tpan},w,h};
  }
  function refresh(state,labels={}){
    bonsai=state.bonsai===true;
    if(!bonsai)overview=null;
    root.toggleAttribute('data-bonsai',bonsai);
    const old=new Map(nodes.map(n=>[n.id,n])),oldEdges=new Map(edges.map(e=>[e.id,e])),before=new Map(nodes.map(n=>[n.id,[...n.p]]));
    edges=state.edges.map(item=>{
      const previous=oldEdges.get(item.id);oldEdges.delete(item.id);
      const el=previous?.el??document.createElement('button');
      if(!previous){el.type='button';el.className='edge-label';el.dataset.edge=item.id;Object.assign(el.style,{position:'absolute',left:'0',top:'0',pointerEvents:'auto'});edgeLayer.append(el);el.addEventListener('click',e=>{e.stopPropagation();if(e.detail===0)onEdgeSelect(item.id);});el.addEventListener('pointerenter',()=>{hoverEdge=item.id;kick();});el.addEventListener('pointerleave',()=>{hoverEdge=null;kick();});el.addEventListener('focus',()=>{hoverEdge=item.id;kick();});el.addEventListener('blur',()=>{hoverEdge=null;kick();});}
      const title=typeof item.label==='string'?item.label:item.kind,tag=typeof item.tag==='string'&&item.tag?item.tag:'';
      if(tag){const word=document.createElement('b'),text=document.createElement('span');word.className='edge-tag';word.textContent=tag;text.textContent=title;el.replaceChildren(word,text);}else el.textContent=title;
      el.setAttribute('aria-label',`${labels[item.from]??item.from} → ${tag?tag+': ':''}${title} → ${labels[item.to]??item.to}`);el.hidden=true;el.dataset.oneLine=String(Boolean(item.labelOneLine&&!tag));
      return {...item,el,color:hex(item.color,relationColors[item.kind]??relationColors.relates)};
    });oldEdges.forEach(e=>e.el.remove());
    if(bonsai)separateLinks(edges);
    if('selectedEdgeId' in state){if(state.selectedEdgeId!==selectedEdgeId)groundStars=null;selectedEdgeId=state.selectedEdgeId;}
    // An aspect's stars are what a framing fits; the stars stepped back stay out of its measure.
    aspectIds=Array.isArray(state.aspect?.ids)&&state.aspect.ids.length?new Set(state.aspect.ids):null;
    nodes=state.nodes.map(item=>{
      let n=old.get(item.id);old.delete(item.id);
      if(!n){
        // A new star's name stays quiet until a frame has placed it: painted before that, every new name would stand in a
        // heap at the corner of the page for a frame.
        const el=document.createElement('button');el.type='button';el.className='tree-star';el.dataset.node=item.id;el.dataset.quiet='true';
        const label=document.createElement('span');el.append(label);layer.append(el);
        // A new star may rise out of another one (a thought out of what it is about) and move to its own place.
        const origin=typeof item.from==='string'?before.get(item.from):Array.isArray(item.from)&&item.from.length===3&&item.from.every(Number.isFinite)?item.from:null;
        n={id:item.id,el,label,order:starOrder++,screen:{x:0,y:0,s:1},p:[...(origin??item.position)],target:[...item.position],dragging:false};
        let nodeDrag=null,press=null;
        const movable=()=>typeof dragNodes==='function'?dragNodes(item.id):dragNodes;
        const pickUp=(pointerId,x,y)=>{n.dragging=true;nodeDrag={id:pointerId,x,y,p:[...n.p],moved:false};};
        // Pointer activation belongs to the press below. Native keyboard
        // activation and explicit button.click() have no pointer sequence.
        el.addEventListener('click',e=>{if(e.detail===0)onSelect(item.id);});
        // A star held still is picked up and moves; a quick drag from it turns the view, as the sky around it does.
        el.addEventListener('contextmenu',e=>{if(holdToMove||secondaryPan)e.preventDefault();});
        // What a press began ends without a trace: on a pinch the view goes back and a picked-up star returns;
        // a star that leaves the view lets its press go.
        const settle=restore=>{
          clearTimeout(press?.timer);
          if(press?.view){if(restore){tyaw=press.view.yaw;tpitch=press.view.pitch;tpan={...press.view.pan};}canvas.classList.remove('dragging');}
          n.turningView=false;
          if(nodeDrag){if(restore){n.p=[...nodeDrag.p];n.target=[...n.p];}nodeDrag=null;n.dragging=false;delete el.dataset.held;}
          press=null;presses.delete(cancel);kick();
        };
        const cancel=()=>settle(true);
        n.abandon=()=>settle(false);
        el.addEventListener('pointerdown',e=>{
          if(pinching(e))return;
          const panButton=secondaryPan&&(e.button===1||e.button===2);
          if(e.button!==0&&!panButton)return;
          // A press stops a turn that is still coasting.
          velocity=null;lastTurn=null;
          // The right or middle button moves the view from a star as from the sky.
          if(panButton){e.preventDefault();revealId=null;press={id:e.pointerId,x:e.clientX,y:e.clientY,view:{yaw:tyaw,pitch:tpitch,pan:{...tpan},shift:false,forcePan:true},timer:null};presses.add(cancel);el.setPointerCapture(e.pointerId);e.stopPropagation();canvas.classList.add('dragging');return;}
          // A parked button must never pick up an unrelated star on a long press.
          const can=tap?.target.kind==='star'&&tap.target.id===n.id&&movable();
          if(!holdToMove){if(!can)return;pickUp(e.pointerId,e.clientX,e.clientY);el.setPointerCapture(e.pointerId);e.stopPropagation();return;}
          if(!can&&!turnFromStars)return;
          press={id:e.pointerId,x:e.clientX,y:e.clientY,view:null,timer:can?setTimeout(()=>{if(press&&!press.view){pickUp(press.id,press.x,press.y);el.dataset.held='true';kick();}},holdToMove):null};
          presses.add(cancel);el.setPointerCapture(e.pointerId);e.stopPropagation();
        });
        el.addEventListener('pointermove',e=>{
          if(pinching(e))return;
          if(nodeDrag&&e.pointerId===nodeDrag.id){
            const dx=e.clientX-nodeDrag.x,dy=e.clientY-nodeDrag.y;if(Math.hypot(dx,dy)<dragThreshold&&!nodeDrag.moved)return;nodeDrag.moved=true;
            // The pointer's move in the turned view, in the space's own units before it was widened.
            const u=dx/Math.max(.01,(n.screen.k??base*zoom)*fitScale),v=dy/Math.max(.01,(n.screen.kY??base*zoom)*fitScale),sx=n.screen.stretchX??1,sy=stretchY||1;
            const c=Math.cos(yaw),ss=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),edge=value=>Math.sign(value||1)*Math.max(.2,Math.abs(value));
            // In a space read in depth a star keeps its depth and moves in its own plane, also when that plane is seen from behind.
            if(planarMoves){const ax=u/(sx*edge(c)),ay=(v+sx*ax*ss*sp)/(sy*Math.max(.2,cp));n.p=[nodeDrag.p[0]+ax,nodeDrag.p[1]+ay,nodeDrag.p[2]];}
            else n.p=[nodeDrag.p[0]+(u*c-v*ss*sp)/sx,nodeDrag.p[1]+v*cp/sy,nodeDrag.p[2]-u*ss-v*c*sp];
            n.target=[...n.p];kick();return;
          }
          if(!press||e.pointerId!==press.id)return;
          const dx=e.clientX-press.x,dy=e.clientY-press.y;
          if(!press.view){if(Math.hypot(dx,dy)<dragThreshold)return;clearTimeout(press.timer);if(!turnFromStars){press=null;presses.delete(cancel);return;}revealId=null;velocity=null;lastTurn=null;press.view={yaw:tyaw,pitch:tpitch,pan:{...tpan},shift:e.shiftKey,forcePan:false};n.turningView=!(rotate?e.shiftKey:!e.shiftKey);canvas.classList.add('dragging');}
          hoverEdge=null;dragBy(press.view,dx,dy);
        });
        const end=e=>{
          if(nodeDrag&&e.pointerId===nodeDrag.id){const moved=nodeDrag.moved;nodeDrag=null;n.dragging=false;delete el.dataset.held;press=null;presses.delete(cancel);if(moved)onMove?.(item.id,[...n.p]);kick();return;}
          if(!press||e.pointerId!==press.id)return;
          clearTimeout(press.timer);presses.delete(cancel);
          if(press.view){n.turningView=false;canvas.classList.remove('dragging');letGo();}
          press=null;kick();
        };
        el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);el.addEventListener('lostpointercapture',end);
        el.addEventListener('pointerenter',()=>{if(n.stale)return;hover=item.id;kick()});el.addEventListener('pointerleave',()=>{if(hover===item.id){hover=null;kick();}});
        el.addEventListener('focus',()=>{hover=item.id;kick()});el.addEventListener('blur',()=>{hover=null;kick()});
      }
      n.glyph=item.glyph;
      n.target=[...item.position];n.kind=item.kind;n.color=item.color;n.own=colorOf(n);n.prominent=!!item.prominent;n.dimmed=!!item.dim;n.labelSide=['left','right','above','below'].includes(item.labelSide)?item.labelSide:null;n.quiet=!!item.quiet;n.form=item.form==='proposal'||item.form==='personal'?item.form:'source';n.el.dataset.form=n.form;n.major=item.major??['work','concept','dossier','figure'].includes(item.kind);n.labelFrom=Number.isFinite(item.labelFrom)?item.labelFrom:0;
      n.agents=item.agents?.count>0?{count:item.agents.count,roles:[...(item.agents.roles??[])]}:null;if(n.agents)n.el.dataset.agents=String(n.agents.count);else delete n.el.dataset.agents;
      n.titleText=labels[item.id]??item.title??item.id;n.subtitle=typeof item.subtitle==='string'?item.subtitle:'';
      n.labelMaxWidth=Number.isFinite(item.labelMaxWidth)?Math.max(80,Math.min(320,item.labelMaxWidth)):null;n.labelLines=item.labelLines===2?2:1;
      const clampStyle={whiteSpace:n.labelLines>1?'normal':'',display:n.labelLines>1?'-webkit-box':'',webkitBoxOrient:n.labelLines>1?'vertical':'',webkitLineClamp:n.labelLines>1?String(n.labelLines):''};
      // How the name is clamped when it is not shown whole.
      n.clampStyle=clampStyle;n.fullShown=false;
      if(n.subtitle){
        // A second line names the source; the name keeps its own clamp.
        if(!n.titleEl){n.titleEl=document.createElement('b');n.titleEl.className='star-title';n.subEl=document.createElement('small');n.subEl.className='star-sub';}
        n.titleEl.textContent=n.titleText;n.subEl.textContent=n.subtitle;n.label.replaceChildren(n.titleEl,n.subEl);
        Object.assign(n.label.style,{whiteSpace:'normal',display:'block',webkitBoxOrient:'',webkitLineClamp:''});Object.assign(n.titleEl.style,{...clampStyle,display:n.labelLines>1?'-webkit-box':'block',overflow:'hidden'});
      }else{n.label.textContent=n.titleText;Object.assign(n.label.style,clampStyle);}
      n.el.setAttribute('aria-label',item.accessibilityLabel??n.titleText);
      if(item.hover&&nativeTitles)n.el.title=item.hover;else n.el.removeAttribute('title');
      if(item.ownerType)n.el.dataset.ownerType=item.ownerType;else delete n.el.dataset.ownerType;
      return n;
    });old.forEach(n=>{n.abandon?.();n.el.remove();});
    byId=new Map(nodes.map(n=>[n.id,n]));
    const oldClusters=new Map(clusters.map(c=>[c.id,c]));
    clusters=(state.clusters??[]).map(item=>{let c=oldClusters.get(item.id);oldClusters.delete(item.id);if(!c){const el=document.createElement('div'),title=document.createElement('span'),subtitle=document.createElement('small');el.className='tree-cluster';title.className='cluster-title';subtitle.className='cluster-subtitle';el.append(title,subtitle);Object.assign(el.style,{position:'absolute',left:'0',top:'0',pointerEvents:'none'});clusterLayer.append(el);c={el,title,subtitle,p:[...item.center]};}c.id=item.id;c.target=[...item.center];
      // Canvas ink is transformed by the painter. The DOM title comes in its page colour.
      c.guide=bonsai&&Array.isArray(item.guide?.point)?item.guide:null;
      c.ink=hex(item.color,'#a5b7cf');
      c.variant=typeof item.variant==='string'?item.variant:'';c.recede=!!item.recede;c.yields=!!item.yields;c.noOverlap=!!item.noOverlap;if(c.variant)c.el.dataset.variant=c.variant;else delete c.el.dataset.variant;c.strip=Number.isFinite(item.strip)?item.strip:null;c.span=Array.isArray(item.span)&&item.span.length===2&&item.span.every(Number.isFinite)?[...item.span]:null;c.align=item.align==='start'||item.align==='end'?item.align:'';if(c.align)c.el.dataset.align=c.align;else delete c.el.dataset.align;c.maxWidth=Number.isFinite(item.maxWidth)?item.maxWidth:null;c.radius=Number.isFinite(item.radius)?item.radius:null;const home=clipped.has(c.variant)?ringLayer:underStars.has(c.variant)?ruleLayer:clusterLayer;if(c.el.parentElement!==home)home.append(c.el);if(item.ref){c.el.dataset.ref=String(item.ref);c.el.style.pointerEvents='auto';c.el.setAttribute('role','button');c.el.tabIndex=0;}else{delete c.el.dataset.ref;c.el.style.pointerEvents='none';c.el.removeAttribute('role');c.el.removeAttribute('tabindex');}if(item.tone)c.el.dataset.tone=String(item.tone);else delete c.el.dataset.tone;if(item.hint&&nativeTitles)c.el.title=item.hint;else c.el.removeAttribute('title');if(item.hint&&!nativeTitles)c.el.dataset.hint=item.hint;else delete c.el.dataset.hint;c.title.textContent=item.title??'';c.subtitle.textContent=item.subtitle??'';c.el.style.setProperty('--cluster-color',c.ink);c.el.style.color=c.ink;return c;});oldClusters.forEach(c=>c.el.remove());
    // A measured plane may lie on a backdrop of lines in its own units, such as coastlines.
    // A backdrop line is its points, or its points with a colour, an alpha and a weight in the layout's units.
    shade=state.shade&&Array.isArray(state.shade.center)&&Number.isFinite(state.shade.radius)?state.shade:null;
    backdrop=Array.isArray(state.backdrop)?state.backdrop.filter(line=>(Array.isArray(line)?line:line?.points)?.length>1):[];backdropTints=backdrop.map(()=>({}));
    // A space read in depth may lay its stars on planes, each at its own depth and named at a corner.
    const oldPlanes=new Map(planes.map(plane=>[plane.id,plane]));
    planes=(Array.isArray(state.planes)?state.planes:[]).filter(item=>typeof item?.id==='string'&&Number.isFinite(item.z)&&[item.x,item.y].every(range=>Array.isArray(range)&&range.length===2&&range.every(Number.isFinite))).map(item=>{
      let plane=oldPlanes.get(item.id);oldPlanes.delete(item.id);
      if(!plane){const el=document.createElement('div');el.className='tree-plane';el.dataset.plane=item.id;el.hidden=true;Object.assign(el.style,{position:'absolute',left:'0',top:'0',pointerEvents:'none'});ruleLayer.append(el);plane={id:item.id,el};}
      plane.el.textContent=typeof item.label==='string'?item.label:'';plane.z=item.z;plane.x=[...item.x];plane.y=[...item.y];plane.color=hex(item.color,'#a9bdd6');plane.el.style.color=plane.color;return plane;
    });oldPlanes.forEach(plane=>plane.el.remove());
    updateThreads();
    // A dot keeps its place from one view to the next and moves to the new one, as a star does.
    const oldDots=new Map(dots.map(dot=>[dot.id,dot]));
    dots=(Array.isArray(state.points)?state.points:[]).filter(item=>typeof item?.id==='string'&&Array.isArray(item.position)&&item.position.length===3&&item.position.every(Number.isFinite)).map(item=>{
      const previous=oldDots.get(item.id);
      return {id:item.id,p:previous?previous.p:[...item.position],target:[...item.position],color:hex(item.color,colorOf(item)),title:labels[item.id]??item.title??item.id};
    });
    if(dotX.length!==dots.length){dotX=new Float32Array(dots.length);dotY=new Float32Array(dots.length);dotShown=new Uint8Array(dots.length);}
    hoverDot=-1;dotLabel.hidden=true;
    if(!nodes.some(n=>n.id===hover))hover=null;if(!edges.some(e=>e.id===hoverEdge))hoverEdge=null;
    layoutVersion++;measureLabels=true;requestResize();
  }
  // Threads lead from the chosen star into the dark, toward stars the space does not show; each ends in a small door.
  // The page says which threads a star has; they follow the chosen star wherever it is chosen from.
  function updateThreads(){
    const list=typeof threadsFor==='function'&&selectedId?threadsFor(selectedId)??[]:[];
    const oldThreads=new Map(threads.map(thread=>[thread.id,thread]));
    threads=(Array.isArray(list)?list:[]).filter(item=>typeof item?.id==='string'&&typeof item.from==='string'&&Array.isArray(item.direction)&&item.direction.length===2&&item.direction.every(Number.isFinite)).map(item=>{
      let thread=oldThreads.get(item.id);oldThreads.delete(item.id);
      if(!thread){const el=document.createElement('button');el.type='button';el.className='tree-thread';el.dataset.thread=item.id;el.hidden=true;Object.assign(el.style,{position:'absolute',left:'0',top:'0',pointerEvents:'auto'});el.addEventListener('click',event=>{event.stopPropagation();onThreadSelect?.(item.id);});layer.append(el);thread={id:item.id,el,grown:0};}
      thread.from=item.from;thread.direction=[...item.direction];thread.color=hex(item.color,'#c9b88e');thread.el.setAttribute('aria-label',typeof item.label==='string'?item.label:item.id);return thread;
    });oldThreads.forEach(thread=>thread.el.remove());
    // A thread's door comes right after its star in the keyboard's order.
    let after=nodes.find(n=>n.id===selectedId)?.el;for(const thread of threads)if(after?.isConnected){if(after.nextSibling!==thread.el)after.after(thread.el);after=thread.el;}
  }
  // How much wider than the atlas's own proportion the free area is. A plane measures both axes in one unit,
  // so it is never widened; other layouts fill a wide viewport.
  const widen=(area=viewport)=>measured?.axes==='xy'?1:clamp(((area.right-area.left)/Math.max(1,area.bottom-area.top))/(880/540),1,2.1);
  // The projection is a pure function of the camera's numbers (sky-camera.mjs); the frame is worked out once for
  // each change of them, not for each point, and an agent reads the same frame through `camera()`.
  let frameKey='',frameNow=null;
  function currentFrame(){
    const key=`${yaw},${pitch},${zoom},${pan.x},${pan.y},${center[0]},${center[1]},${center[2]},${fitScale},${viewport.left},${viewport.right},${viewport.top},${viewport.bottom},${base},${stretchY},${measured?.axes??''}`;
    if(key!==frameKey){frameKey=key;frameNow=cameraFrame({yaw,pitch,zoom,pan,center,fit:fitScale,viewport,base,stretchX:widen(),stretchY,axes:measured?.axes??'',focal:FOCAL});}
    return frameNow;
  }
  function project(point){return projectPoint(currentFrame(),point);}
  // The fit that keeps the whole space in the free area as it is turned: the front framing's fit, made smaller
  // where the turned space is wider, taller or deeper than the front one. The space never grows past the front fit,
  // so a flat layout seen edge-on keeps its scale.
  function turnFit(){
    if(measured||!frontFit||!nodes.length)return;
    const key=`${tyaw.toFixed(3)},${tpitch.toFixed(3)},${layoutVersion},${frontFit},${targetCenter.join(',')},${Object.values(targetViewport).map(v=>v.toFixed(0)).join(',')}`;
    if(key===fittedFor)return;fittedFor=key;
    targetFit=fitFor(tyaw,tpitch);
  }
  // The framing fit of the whole space at a turn: the same reckoning for the turn the sky makes and for a turn predicted.
  function fitFor(yaw,pitch){
    const c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),sx=widen(targetViewport);
    const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity],points=[];
    for(const n of [...nodes,...dots]){
      const x=(n.target[0]-targetCenter[0])*sx,y=n.target[1]-targetCenter[1],z=n.target[2]-targetCenter[2];
      const rx=x*c-z*s,rz=x*s+z*c,turned=[rx,y*cp-rz*sp,y*sp+rz*cp];points.push(turned);
      for(let i=0;i<3;i++){low[i]=Math.min(low[i],turned[i]);high[i]=Math.max(high[i],turned[i]);}
    }
    // In portrait the tree can grow beyond the design height. Bound both sides
    // of each axis after perspective, keeping the same centre through a turn.
    if(bonsai){
      const v=targetViewport,b=baseScale(v);
      const rx=Math.max(1,(v.right-v.left)*.45/b),ry=Math.max(1,(v.bottom-v.top)*.425/b);
      let inverse=Math.max(1/1.6,high[2]/(.6*FOCAL));
      for(const [x,y,z] of points)inverse=Math.max(inverse,Math.abs(x)/rx+z/FOCAL,Math.abs(y)/ry+z/FOCAL);
      return 1/inverse;
    }
    const [dx,dy,dz]=[0,1,2].map(i=>high[i]-low[i]);
    let fit=Math.min(frontFit,810*sx/Math.max(510*sx,dx),455/Math.max(285,dy),900/Math.max(560,dz));
    // What comes nearer is drawn larger: the fit narrows until the nearer side fits as well.
    for(let pass=0;pass<2;pass++){
      let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
      for(const [rx,ry,zz] of points){const d=FOCAL/Math.max(130,FOCAL-zz*fit);x0=Math.min(x0,rx*fit*d);x1=Math.max(x1,rx*fit*d);y0=Math.min(y0,ry*fit*d);y1=Math.max(y1,ry*fit*d);}
      fit*=Math.min(1,810*sx/Math.max(1,x1-x0),455/Math.max(1,y1-y0));
    }
    return fit;
  }
  // The day's paper (sky-paper.mjs): the GPU painter turns the scene over and lays it on the page's paper itself, and the
  // canvas is marked so that the page's own filter and blend step aside; what it cannot read stays with the page.
  function choosePaper(){
    if(!ctx.setPaper)return;
    delete canvas.dataset.paper;
    const paper=ink>1?readPaper(canvas,root):null;
    if(ctx.setPaper(paper)&&paper)canvas.dataset.paper='true';
  }
  let resizePending=false,measuredFor='';
  function requestResize(){resizePending=true;kick();}
  function resize(){
    resizePending=false;
    const first=w===1;w=Math.max(1,root.clientWidth);h=Math.max(1,root.clientHeight);dpr=Math.min(devicePixelRatio||1,softwareRenderer?1:1.25);
    const cw=Math.round(w*dpr),ch=Math.round(h*dpr);if(canvas.width!==cw)canvas.width=cw;if(canvas.height!==ch)canvas.height=ch;
    if(ink>1)choosePaper();
    const desktop=w>760,cinema=root.dataset.cinema==='true',reading=!cinema&&root.dataset.reading==='true',deck=!cinema&&root.dataset.deck==='true',journey=!cinema&&root.dataset.journey==='true';
    targetViewport={left:desktop?166:24,right:w-(desktop?(reading?350:30):24),top:desktop?185:145,bottom:h-(desktop?(journey?260:deck?225:90):(reading?Math.max(180,Math.min(h*.44,420)+112):deck?150:65))};
    targetViewport.right=Math.max(targetViewport.left+120,targetViewport.right);targetViewport.bottom=Math.max(targetViewport.top+130,targetViewport.bottom);
    const bounds=root.getBoundingClientRect();uiObstacles=[];
    // A bar that lives beside the space but stands over it (`obstacles`) keeps names from under it as well.
    for(const el of [...root.querySelectorAll('.view-heading,.header,.lens-rail,.collection-deck,.relation-bar,.footer,.reading,.journey-dock,.ps-map-tools,.ps-column-tab,.ps-search-results'),...(obstacles?.()??[])]){
      if(el.hidden)continue;
      const style=getComputedStyle(el);
      if(style.display==='none'||style.visibility==='hidden'||Number(style.opacity)===0)continue;
      const rect=el.getBoundingClientRect();
      if(rect.width&&rect.height)uiObstacles.push({left:rect.left-bounds.left,top:rect.top-bounds.top,right:rect.right-bounds.left,bottom:rect.bottom-bounds.top});
    }
    // A card from outside the stand (the application's lesson) marks itself `data-sky-obstacle`, also inside an open
    // shadow root whose host carries `data-sky-obstacles`; names keep from under it too.
    for(const el of [...document.querySelectorAll('[data-sky-obstacle]'),...[...document.querySelectorAll('[data-sky-obstacles]')].flatMap(host=>[...host.shadowRoot?.querySelectorAll('[data-sky-obstacle]')??[]])]){
      if(el.hidden)continue;const rect=el.getBoundingClientRect();
      if(rect.width&&rect.height)uiObstacles.push({left:rect.left-bounds.left,top:rect.top-bounds.top,right:rect.right-bounds.left,bottom:rect.bottom-bounds.top});
    }
    // A workspace can supply its actual free area; the constructor keeps its own layout.
    const supplied=getViewport?.({width:w,height:h});
    if(supplied&&['left','right','top','bottom'].every(k=>Number.isFinite(supplied[k]))&&supplied.right-supplied.left>=120&&supplied.bottom-supplied.top>=120)targetViewport={...supplied};
    // Names are measured again only when the screen's size or the journey's label width changes: a sheet or bar that only
    // moves the free area leaves every name as wide as it was, and measuring them all would hold the frame after a tap.
    const measureFor=`${w}x${h}:${journey}`;
    if(first)viewport={...targetViewport};if(measureFor!==measuredFor){measuredFor=measureFor;measureLabels=true;}
    // Read here, at the frame's start before the names move, where the page's layout is still clean.
    canvasRect=canvas.getBoundingClientRect();
  }
  // The day's paper under the noon light: the light breathes slowly, its rays sway, and the tree's shadow lies on its ground.
  function paintDay(){
    ctx.drawImage(dayGround,0,0,w,h);
    const breath=Math.sin(skyTime*.07),size=Math.max(w,h)*1.35*(1+.035*breath),lx=w*.53+Math.sin(skyTime*.021)*w*.02-Math.sin(yaw)*w*.04,ly=-h*.18;
    ctx.globalAlpha=.88+.12*breath;ctx.drawImage(dayLight,lx-size/2,ly-size/2,size,size);
    for(let i=0;i<5;i++){
      const angle=(i-2)*.19+Math.sin(skyTime*.045+i*1.7)*.03-Math.sin(yaw)*.05,length=h*1.45,width=w*(.07+.025*(i%2));
      ctx.save();ctx.translate(lx,ly+h*.06);ctx.rotate(angle);ctx.globalAlpha=(.42+.14*Math.sin(skyTime*.06+i*2.3))*(i===2?1:.8);ctx.drawImage(dayRay,-width/2,0,width,length);ctx.restore();
    }
    ctx.globalAlpha=1;
  }
  function paintShade(){
    if(!shade||!daylight())return;
    const [cx,cy,cz]=shade.center,r=shade.radius,mid=project([cx,cy,cz]);
    const rim=[[cx+r,cy,cz],[cx-r,cy,cz],[cx,cy,cz+r],[cx,cy,cz-r]].map(project);
    const rx=Math.max(...rim.map(p=>Math.abs(p.x-mid.x)))*1.18,ry=Math.max(6,Math.max(...rim.map(p=>Math.abs(p.y-mid.y)))*1.18);
    // A soft shadow over the whole ground, and a closer, darker one where the trunk meets it; it steps back with the
    // rest of the space when a chosen star gathers the view.
    const keep=1-.9*focusMix;
    ctx.globalAlpha=.4*keep;ctx.drawImage(dayShadow,mid.x-rx,mid.y-ry,rx*2,ry*2);
    ctx.globalAlpha=.3*keep;ctx.drawImage(dayShadow,mid.x-rx*.32,mid.y-ry*.32,rx*.64,ry*.64);
    ctx.globalAlpha=1;
  }
  function paintFog(layer,phase,alpha){
    // The night's clouds turn over into blue blots on the day's paper; the day has its air and its lamp instead.
    if(daylight())return;
    ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=alpha;
    // The fog leans with the turn and comes back round with it.
    ctx.translate(w*.5+Math.sin(skyTime*.025+phase)*w*.026+eye.x*16-Math.sin(yaw)*27,h*.51+Math.cos(skyTime*.019+phase)*h*.024+eye.y*12);
    ctx.rotate(Math.sin(skyTime*.013+phase)*.055-Math.sin(yaw)*.035);
    ctx.drawImage(clouds()[layer],-w*.72,-h*.68,w*1.44,h*1.36);ctx.restore();
  }
  function paintStars(layer,count){
    for(let i=0;i<count;i++){
      const s=dust[i];if(s.layer!==layer)continue;
      const age=(s.offset+skyTime/s.cycle)%1,z=s.minZ+age*s.range;
      const birth=smooth(0,.065,age)*(1-smooth(.90,1,age));if(birth<.002)continue;
      const drift=Math.sin(skyTime*.035+s.phase)*s.drift;
      const x=s.x+drift,y=s.y+Math.cos(skyTime*.029+s.phase)*s.drift*.65;
      const rx=x*skyCos-z*skySin,rz=x*skySin+z*skyCos,ry=y*skyPitchCos-rz*skyPitchSin,zz=y*skyPitchSin+rz*skyPitchCos;
      if(zz>FOCAL-130)continue;
      const depth=FOCAL/(FOCAL-zz),factor=base*depth;
      const px=w*.5+rx*factor+pan.x*.18+eye.x*depth*23,py=h*.54+ry*factor+pan.y*.18+eye.y*depth*17;
      if(px<-30||py<-30||px>w+30||py>h+30)continue;
      const wave=Math.sin(skyTime*s.freq+s.phase)*.26+Math.sin(skyTime*s.freq*.43+s.phase*2.13)*.16;
      const flare=s.flare?Math.pow(Math.max(0,Math.sin(skyTime*.23+s.phase*1.7)),28):0;
      const alpha=Math.min(.92,s.alpha*birth*(.66+wave+flare*.8))*(1-calm*.16);
      const size=Math.min(layer===2?3.3:2.2,Math.max(.38,s.size*depth*(.64+base*.32)));
      const color=daylight()?moteColors[s.tone]:starColors[s.tone];ctx.fillStyle=color;ctx.globalAlpha=daylight()?alpha*.8:alpha;
      if(layer===2){const haze=17+size*8;ctx.drawImage(sprite(color),px-haze/2,py-haze/2,haze,haze);ctx.globalAlpha=alpha*.7;ctx.beginPath();ctx.arc(px,py,size*.62,0,Math.PI*2);ctx.fill()}
      else{ctx.fillRect(px-size/2,py-size/2,size,size);if(s.flare||size>1.5){const glow=12+size*5+flare*17;ctx.globalAlpha=alpha*.6;ctx.drawImage(sprite(color),px-glow/2,py-glow/2,glow,glow)}}
      if(s.flare&&flare>.25&&layer!==0){ctx.globalAlpha=alpha*flare*.52;const ray=3+flare*7;ctx.lineWidth=.6;ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(px-ray,py);ctx.lineTo(px+ray,py);ctx.moveTo(px,py-ray);ctx.lineTo(px,py+ray);ctx.stroke()}
    }
    ctx.globalAlpha=1;
  }

  const overlaps=(a,b,gap=5)=>a.left<b.right+gap&&a.right>b.left-gap&&a.top<b.bottom+gap&&a.bottom>b.top-gap;
  const inView=box=>box.left>=targetViewport.left&&box.right<=targetViewport.right&&box.top>=targetViewport.top&&box.bottom<=targetViewport.bottom;
  const box=(x,y,width,height)=>({left:x,top:y,right:x+width,bottom:y+height});
  // How many lines a text wraps to at a width, in the type last set on the measuring canvas: words wrap at spaces,
  // and a word wider than the line (a CJK phrase, a long compound) wraps between its graphemes, as CSS does.
  let graphemes,fontRevision=0;
  function lineCount(text,limit,maxLines,trimWords=true){
    let lines=1,line='';
    for(const word of String(text).split(/\s+/)){
      if(trimWords&&!word)continue;
      if(ng.measureText(word).width>limit){
        if(line){if(++lines>=maxLines)return maxLines;line='';}
        graphemes??=typeof Intl.Segmenter==='function'?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null;
        const characters=graphemes?Array.from(graphemes.segment(word),part=>part.segment):Array.from(word);
        for(const character of characters){const next=line+character;if(line&&ng.measureText(next).width>limit){if(++lines>=maxLines)return maxLines;line=character;}else line=next;}
      }else{const next=line?line+' '+word:word;if(line&&ng.measureText(next).width>limit){lines++;line=word;}else line=next;}
      if(lines>=maxLines)return maxLines;
    }
    return lines;
  }
  function measure(){
    if(!measureLabels)return;measureLabels=false;
    for(const n of nodes){
      const text=n.titleText??n.label.textContent,sub=n.subtitle&&n.subEl?getComputedStyle(n.subEl):null;
      const style=getComputedStyle(n.subtitle&&n.titleEl?n.titleEl:n.label);
      const font=style.font||'12px sans-serif',subFont=sub?(sub.font||'11px sans-serif'):'';
      const lineHeight=Math.max(16,parseFloat(style.lineHeight)||18);
      const subHeight=sub?Math.max(14,parseFloat(sub.lineHeight)||15)+2:0;
      const maxWidth=n.labelMaxWidth??(root.dataset.journey==='true'?230:180);
      // On a small screen leave room beside a star for a wrapped question.
      const wholeLimit=n.labelMaxWidth??(bonsai?clamp(Math.min(w,h)/2-48,112,260):260);
      const key=JSON.stringify([fontRevision,text,n.subtitle,font,subFont,lineHeight,subHeight,n.labelLines,n.labelMaxWidth,maxWidth,wholeLimit]);
      if(key===n.measurementKey)continue;
      n.measurementKey=key;
      let subWidth=0;if(sub){ng.font=subFont;subWidth=ng.measureText(n.subtitle).width;}
      ng.font=font;
      const titleWidth=ng.measureText(text).width;
      const textWidth=Math.max(titleWidth,subWidth);
      const multiline=n.labelLines>1;
      n.labelWidth=Math.min(maxWidth,Math.max(50,textWidth+(multiline?8:4)));
      const lines=multiline&&titleWidth>n.labelWidth-8?lineCount(text,n.labelWidth-8,n.labelLines,false):1;
      n.titleHeight=lineHeight*lines+(multiline?2:0);n.labelHeight=n.titleHeight+subHeight;
      // A name that must be read is shown whole: as wide as it needs up to 260 px, over as many as three lines.
      n.fullWidth=Math.min(wholeLimit,Math.max(n.labelWidth,textWidth+8));
      n.fullTitleHeight=lineHeight*(titleWidth>n.fullWidth-8?lineCount(text,n.fullWidth-8,3):1)+2;n.fullHeight=n.fullTitleHeight+subHeight;
    }
    // A scale's labels are measured in their own type, so a name never loses its end to a guess.
    for(const c of clusters)if(c.variant&&!underStars.has(c.variant)){ng.font=getComputedStyle(c.title).font||'12px sans-serif';c.textWidth=ng.measureText(c.title.textContent).width;}
    // A group's name and subtitle are measured too, so the room it keeps is the room it takes: a subtitle keeps to two
    // lines where the name's width allows, and the height counts every line it wraps to.
    for(const c of clusters){
      if(c.variant)continue;
      const titleStyle=getComputedStyle(c.title),titleText=c.title.textContent,size=parseFloat(titleStyle.fontSize)||14;
      ng.font=titleStyle.font||`italic ${size}px serif`;
      const limit=bonsai?Math.min(340,targetViewport.right-targetViewport.left):230;
      let width=Math.min(limit,Math.max(c.el.dataset.tone==='group'?0:110,Math.ceil(ng.measureText(titleText).width+(parseFloat(titleStyle.letterSpacing)||0)*titleText.length)+12));
      let height=parseFloat(titleStyle.lineHeight)||size*1.25;
      if(c.subtitle.textContent){
        const subStyle=getComputedStyle(c.subtitle),spacing=parseFloat(subStyle.letterSpacing)||0,upper=subStyle.textTransform==='uppercase';
        ng.font=subStyle.font||'8px sans-serif';
        const words=(upper?c.subtitle.textContent.toLocaleUpperCase():c.subtitle.textContent).split(/\s+/).filter(Boolean),wide=word=>ng.measureText(word).width+spacing*word.length,space=wide(' ');
        width=Math.min(230,Math.max(width,Math.ceil((words.reduce((sum,word)=>sum+wide(word),0)+space*(words.length-1))/2)+12));
        let lines=1,line=0;for(const word of words){const next=line?line+space+wide(word):wide(word);if(line&&next>width-4){lines++;line=wide(word);}else line=next;}
        height+=(parseFloat(subStyle.marginTop)||5)+lines*(parseFloat(subStyle.lineHeight)||12.8);
      }
      c.labelWidth=width;c.labelHeight=Math.ceil(height)+4;
    }
    for(const e of edges){
      const style=getComputedStyle(e.el),lineHeight=parseFloat(style.lineHeight)||16;ng.font=style.font||'11px sans-serif';
      // A name given a narrower measure wraps within it, and is as tall as its lines.
      // A verb kept to one line (where rows are close) ends in an ellipsis; its whole text is in its hint and its card.
      if(!e.tag&&e.labelOneLine){const text=ng.measureText(e.el.textContent).width,limit=Number.isFinite(e.labelMax)?e.labelMax:190;e.labelWidth=Math.min(limit,Math.max(56,text+20));e.labelHeight=Math.max(22,lineHeight+8);continue;}
      if(!e.tag){const text=ng.measureText(e.el.textContent).width,limit=Number.isFinite(e.labelMax)?e.labelMax:190;e.labelWidth=Math.min(limit,Math.max(56,text+20));e.labelHeight=Math.max(24,lineHeight*lineCount(e.el.textContent,e.labelWidth-18,3)+10);continue;}
      // A typed link shows its kind on its own line above the authored label.
      const text=ng.measureText(typeof e.label==='string'?e.label:'').width,word=ng.measureText(e.tag).width;
      e.labelWidth=Math.min(230,Math.max(70,Math.max(text,word)+22));e.labelHeight=lineHeight*(1+(text+22>230?2:1))+12;
      // Without room for the full label, the kind alone still names the line.
      ng.font=`600 10px ${style.fontFamily||'sans-serif'}`;e.compactWidth=Math.ceil(ng.measureText(e.tag.toLocaleUpperCase()).width*1.12)+18;e.compactHeight=21;
      if(bonsai){e.compactWidth+=6;e.labelWidth=Math.max(e.labelWidth,e.compactWidth+4);}
    }
  }
  function strokeSegment(a,b,pattern='solid',from=0,to=Infinity){
    const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);if(length<1)return;to=Math.min(to,length);if(to<=from)return;
    // A dotted link is a row of round dots, evenly spaced from end to end.
    if(pattern==='dotted'){
      const r=Math.max(.6,ctx.lineWidth*.7),count=Math.max(1,Math.round(length/Math.max(4.6,r*6))),step=length/count;ctx.fillStyle=ctx.strokeStyle;
      // The GPU painter lays a row of them in one quad (gpu-canvas.js).
      if(ctx.dots){ctx.dots(a.x,a.y,b.x,b.y,r,count,from,to);return;}
      ctx.beginPath();
      for(let i=0;i<count;i++){const at=(i+.5)*step;if(at<from||at>to)continue;const x=a.x+dx*at/length,y=a.y+dy*at/length;ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,Math.PI*2);}
      ctx.fill();return;
    }
    const [on,period]=pattern===true||pattern==='dashed'?[6,10.5]:[0,0];
    if(on&&ctx.dashes){ctx.dashes(a.x,a.y,b.x,b.y,from,to,on,period);return;}
    ctx.beginPath();
    if(on){for(let start=0;start<to;start+=period){const begin=Math.max(start,from),end=Math.min(start+on,to);if(end<=begin)continue;ctx.moveTo(a.x+dx*begin/length,a.y+dy*begin/length);ctx.lineTo(a.x+dx*end/length,a.y+dy*end/length);}}
    else{ctx.moveTo(a.x+dx*from/length,a.y+dy*from/length);ctx.lineTo(a.x+dx*to/length,a.y+dy*to/length);}ctx.stroke();
  }
  // A stretch of a route, measured along it from its first point.
  function strokePath(path,pattern,from=0,to=Infinity){
    let at=0;
    for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],length=Math.hypot(b.x-a.x,b.y-a.y);if(to>at&&from<at+length)strokeSegment(a,b,pattern,Math.max(0,from-at),to-at);at+=length;}
  }
  const routeLength=path=>{let sum=0;for(let i=1;i<path.length;i++)sum+=Math.hypot(path[i].x-path[i-1].x,path[i].y-path[i-1].y);return sum;};
  function pointAlong(path,distance){
    let at=0;
    for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],length=Math.hypot(b.x-a.x,b.y-a.y);if(at+length>=distance||i===path.length-1){const t=length?clamp((distance-at)/length,0,1):0;return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};}at+=length;}
    return path[0];
  }
  // A link's head, smaller on a short link so that the line still shows behind it.
  function arrow(a,b,offset=13){
    const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);if(length<offset+(bonsai?7:12))return;
    const ux=dx/length,uy=dy/length,x=b.x-ux*offset,y=b.y-uy*offset,size=Math.min(7,(length-offset)*.36),wing=size*.52;
    ctx.beginPath();ctx.moveTo(x-ux*size-uy*wing,y-uy*size+ux*wing);ctx.lineTo(x,y);ctx.lineTo(x-ux*size+uy*wing,y-uy*size-ux*wing);ctx.stroke();
  }
  // How large a star is drawn, and so how much room a link leaves round it: a pointed or chosen star grows to its full
  // size as it warms.
  // Only the drawing contracts in a crowded branch. The pointer still has
  // the entire target, and a star regains its full size as it is approached.
  const cells=new Map(),adjacent=[-65537,-65536,-65535,-1,0,1,65535,65536,65537];
  function measureSpacing(focus){
    const span=28;
    cells.clear();
    for(const {id,screen:p} of nodes){
      p.room=1;p.clearance=span;
      if(!inViewport(viewport,p,span)||focus&&!focus.has(id))continue;
      const key=Math.floor(p.x/span)+65536*Math.floor(p.y/span);
      for(const offset of adjacent){
        for(let q=cells.get(key+offset);q;q=q.next){
          const dx=p.x-q.x,dy=p.y-q.y,d2=dx*dx+dy*dy;
          if(d2>=span*span)continue;
          const distance=Math.sqrt(d2),room=clamp(distance/12,.4,1);
          p.clearance=Math.min(p.clearance,distance);q.clearance=Math.min(q.clearance,distance);
          p.room=Math.min(p.room,room);q.room=Math.min(q.room,room);
        }
      }
      p.next=cells.get(key);cells.set(key,p);
    }
  }
  const spaceFor=n=>1-(1-(n.screen?.room??1))*(1-(n.warm??0));
  function starRadius(n){
    const rest=n.major?4.3:2.8,warm=n.warm??0;
    const small=(rest+(5.2-rest)*warm)*clamp(n.screen?.s??1,.7,1.5)*spaceFor(n);
    return small+(11+2*warm-small)*(n.detail??0);
  }
  const gapOf=n=>n?starRadius(n)+(n.form==='source'?2.6:3.5):0;
  // More than one statement can join the same stars, in either direction.
  // Assign lanes once per projection. Authored routes keep their own bends.
  function separateLinks(links){
    const pairs=new Map();
    for(const e of links){
      if(e.muted||e.via?.length)continue;
      const key=JSON.stringify(e.from<e.to?[e.from,e.to]:[e.to,e.from]);
      if(!pairs.has(key))pairs.set(key,[]);
      pairs.get(key).push(e);
    }
    for(const group of pairs.values())if(group.length>1)group.forEach((e,i)=>{
      e.lane=(i-(group.length-1)/2)*(e.from<e.to?1:-1);
    });
  }
  function bendLink([a,b],lane,gapA,gapB){
    const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
    const bend=lane*Math.min(.19,24/length);
    const at=(t,k)=>({x:a.x+t*dx-k*bend*dy,y:a.y+t*dy+k*bend*dx});
    // Split the tips too, so opposite statements never share an arrowhead.
    const tip=gap=>Math.min(.44,4*gap/length);
    return [at(0,tip(gapA)),at(.17,.7),at(.27,.94),at(.34,1),at(.66,1),at(.73,.94),at(.83,.7),at(1,tip(gapB))];
  }
  // A route with its first point moved off its star by one gap and its last by the other; nothing where the stars touch.
  function trimRoute(route,gapA,gapB){
    const first=route[0],last=route[route.length-1];
    let i=1,j=route.length-2;
    // A magnified sign can cover several samples of a curved branch.
    // Skip just those samples, not the entire relation.
    if(bonsai){
      while(i<=j&&Math.hypot(route[i].x-first.x,route[i].y-first.y)<=gapA)i++;
      while(j>=i&&Math.hypot(route[j].x-last.x,route[j].y-last.y)<=gapB)j--;
    }
    const second=i<=j?route[i]:last,before=i<=j?route[j]:first;
    const lengthA=Math.hypot(second.x-first.x,second.y-first.y),lengthB=Math.hypot(last.x-before.x,last.y-before.y);
    if(i>j&&lengthA<=gapA+gapB+2)return null;if(lengthA<=gapA||lengthB<=gapB)return null;
    const start={...first,x:first.x+(second.x-first.x)*gapA/lengthA,y:first.y+(second.y-first.y)*gapA/lengthA};
    const end={...last,x:last.x+(before.x-last.x)*gapB/lengthB,y:last.y+(before.y-last.y)*gapB/lengthB};
    return [start,...route.slice(i,j+1),end];
  }
  // The dot whose centre lies nearest the pointer, within its reach; -1 where none does.
  function nearestDot(x,y,reach){let best=-1;for(let i=0;i<dots.length;i++){if(!dotShown[i])continue;const d=Math.hypot(dotX[i]-x,dotY[i]-y);if(d<reach){reach=d;best=i;}}return best;}
  function hitEdge(x,y){
    if(!inView(box(x,y,0,0)))return null;
    let closest=null,best=8;
    for(const edge of edgeHits){
      const route=edge.path??[edge.a,edge.b];
      for(let i=1;i<route.length;i++){
        const a=route[i-1],b=route[i],dx=b.x-a.x,dy=b.y-a.y,d=dx*dx+dy*dy;
        if(d<1)continue;
        const t=clamp(((x-a.x)*dx+(y-a.y)*dy)/d,0,1);
        if((i===1&&t<.07)||(i===route.length-1&&t>.93))continue;
        const distance=Math.hypot(x-a.x-dx*t,y-a.y-dy*t);
        if(distance<best){closest=edge.id;best=distance;}
      }
    }
    return closest;
  }
  const overlapArea=(a,b)=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
  // A box moved the least way into the free area.
  const intoView=r=>{const width=r.right-r.left,height=r.bottom-r.top,v=targetViewport;return box(clamp(r.left,v.left,Math.max(v.left,v.right-width)),clamp(r.top,v.top,Math.max(v.top,v.bottom-height)),width,height);};
  // Of the given places, the first clear one; else the one that covers the least of what is already named, never a panel.
  function crossesLink(rect,except=null){
    for(const {path,id} of edgeHits)if(path&&id!==except)for(let i=1;i<path.length;i++){
      if(clipSegment(path[i-1],path[i],rect))return true;
    }
    return false;
  }
  function placeAlways(possibilities,occupied,stars,ownId=null,guarded=[]){
    const within=possibilities.map(intoView);
    let crossing=null;
    for(const rect of within){
      if(occupied.some(o=>overlaps(rect,o))||meetsStar(stars,rect,2,bonsai?null:ownId))continue;
      if(!bonsai||!ownId||!crossesLink(rect))return {area:rect,clear:true};
      crossing??=rect;
    }
    // A secondary name can wait for a closer view. The chosen star, the
    // pointer and a chosen link's two ends always keep their own names.
    if(bonsai&&ownId&&ownId!==selectedId&&ownId!==hover&&!selectedEdgeId)return null;
    if(crossing)return {area:crossing,clear:true};
    let best=null,cost=Infinity;
    // The chosen star's own name is guarded: covering it costs as much as covering a panel.
    for(const rect of within){const covered=occupied.reduce((sum,o)=>sum+overlapArea(rect,o),0)+uiObstacles.reduce((sum,o)=>sum+overlapArea(rect,o)*20,0)+guarded.reduce((sum,o)=>sum+overlapArea(rect,o)*20,0)+stars.reduce((sum,o)=>sum+(o.id===ownId?0:overlapArea(rect,o)*.3),0);if(covered<cost){best=rect;cost=covered;}}
    return best?{area:best,clear:false}:null;
  }
  // A name comes and goes softly. A new one stands once it has had its room for a moment, so that a turn or a zoom
  // passing over it does not make it flicker; a name that leaves fades where it stood, and one that moves to another of
  // its places slides there. A name already standing keeps its place while that place stays clear. A name that has
  // faded out leaves the page's painting with the end of its fade (style.css), so the browser lays out its layers
  // from the names that show.
  const APPEAR_MS=110,GLIDE='opacity .25s,color .25s,visibility .25s,left .24s cubic-bezier(.2,.7,.2,1),top .24s cubic-bezier(.2,.7,.2,1)';
  // A name that leaves fades for as long as its style says (style.css); one that yields to another name standing where it
  // stood goes in a blink, so that the two are never read over each other.
  const FADE_MS=250,YIELD_MS=80,YIELD='opacity .08s linear,visibility .08s,color .25s';
  // A group's name that yields stands over at most this many stars.
  const GROUP_CROWD=3;
  // A group's name stands at one of five places above and below its stars.
  const GROUP_SLOTS=[-101,-76,106,-136,140];
  // A callout can also stand to the side of a branch, clear of the next row.
  // Its side is part of the slot, so a turn through the middle cannot flip it.
  const treeSlots=[0,1,-1,2,3],calloutSlots=[...treeSlots,4,-4,5,-5,6,-6];
  const groupPlace=(c,slot,width,height)=>{
    if(bonsai){
      // Separate rows in screen space: on a phone a world-space offset
      // between two parts of a book can be smaller than one line of type.
      const p=project(c.p),v=targetViewport,below=c.p[1]>center[1];
      const side=Math.sign(slot),offset=Math.abs(slot);
      const gap=offset===2?height+17:10,down=slot===3?!below:below;
      const left=p.x-width/2+(offset===1?side*(width/2+10):0);
      let x=clamp(left,v.left,v.right-width),y=down?p.y+gap:p.y-height-gap;
      if(y>v.bottom-height&&y<v.bottom-height+10)y=v.bottom-height;
      if(offset>=4){
        x=p.x+side*(width/2+(offset===4?26:94))-width/2;
        y=p.y-height/2+(offset===6?(below?-1:1)*(height+10):0);
      }
      return Object.assign(box(x,y,width,height),{slot});
    }
    const offset=GROUP_SLOTS[slot],p=project([c.p[0],c.p[1]+offset,c.p[2]]),top=offset===-101?Math.max(targetViewport.top+4,p.y-20):p.y-20;return Object.assign(box(p.x-width/2,top,width,height),{slot});
  };
  const groupSize=c=>[c.labelWidth??110,c.labelHeight??(c.subtitle.textContent?40:25)];
  // A fine rule ends at the named arc or branch tip. It carries no arrow,
  // has no hit target and is never part of the graph's links.
  function drawCallouts(){
    for(const {edge:e,a,b} of edgeHits){
      if(e.el.hidden||!e.anchor?.guide)continue;
      const cut=clipSegment(a,b);if(!cut)continue;
      const [start,end]=cut,{t,side}=e.anchor.guide;
      const x=start.x+(end.x-start.x)*t,y=start.y+(end.y-start.y)*t;
      ctx.strokeStyle=e.color;ctx.globalAlpha=.75;ctx.lineWidth=1;
      strokeSegment({x,y},{x:x+side*13,y});
    }
    ctx.globalAlpha=1;
    if(selectedId||selectedEdgeId)return;
    for(const c of clusters){
      if(!c.guide||!c.at||!c.fade)continue;
      const p=project(c.guide.point);
      if(!inViewport(targetViewport,p))continue;
      const {left,right,top,bottom}=c.at;
      const x=clamp(p.x,left+5,right-5)+(c.slide?.x??0),y=clamp(p.y,top,bottom)+(c.slide?.y??0);
      const length=Math.hypot(x-p.x,y-p.y);
      if(length<10)continue;
      ctx.strokeStyle=c.guide.color;ctx.globalAlpha=c.fade*(hover?.24:.62);ctx.lineWidth=.85;
      strokeSegment(p,{x,y},false,c.yields?6:0,length-3);
    }
    ctx.globalAlpha=1;
  }
  // A group that recedes is quieter further back in a space read in depth, as its stars are: its letters fade, and
  // the ground under them stays whole, so the lines behind never cut through a far name.
  const groupDepth=c=>{if(depthCue&&!measured&&c.recede)setVar(c.el,'--depth-alpha',(.38+.62*clamp((project(c.p).d-.86)/.3,0,1)).toFixed(2));else if(put(c.el,'--depth-alpha',null))c.el.style.removeProperty('--depth-alpha');};
  // A name moving to another of its places slides there; its group's name stands where it is this frame.
  const groupStand=(c,at,fade,width,dt)=>{
    if(c.slide){const k=Math.exp(-dt*12);c.slide.x*=k;c.slide.y*=k;if(Math.abs(c.slide.x)+Math.abs(c.slide.y)<.6)c.slide=null;else labelsSettling=true;}
    setHidden(c.el,!fade||!at);
    if(at&&fade){setStyle(c.el,'width',width+'px');setStyle(c.el,'transform',`translate3d(${(at.left+(c.slide?.x??0)).toFixed(2)}px,${(at.top+(c.slide?.y??0)).toFixed(2)}px,0)`);setStyle(c.el,'filter',fade<1?`opacity(${fade.toFixed(3)})`:'');}
  };
  // A link's name keeps its place along the link: the place's middle, measured along the link from its start and across
  // it, and its size. The frames that only follow the names lay it there again on the link as it now lies.
  const edgeAnchor=(chosen,[a,b],clip)=>{
    const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy)||1,cx=(chosen.left+chosen.right)/2-a.x,cy=(chosen.top+chosen.bottom)/2-a.y;
    return {u:(cx*dx+cy*dy)/(length*length),v:(cy*dx-cx*dy)/length,w:chosen.right-chosen.left,h:chosen.bottom-chosen.top,clip};
  };
  let labelsSettling=false,chosenSettling=false;
  function presence(item,want,now,dt,instant){
    if(want){if(item.wantSince==null)item.wantSince=now;if(instant||item.fade==null||item.present||now-item.wantSince>=APPEAR_MS)item.present=true;}
    else{item.wantSince=null;item.present=false;}
    const target=item.present?1:0;
    item.fade=item.fade==null||instant?target:item.fade+(target-item.fade)*(1-Math.exp(-dt*14));
    if(Math.abs(item.fade-target)<.02)item.fade=target;
    if(item.fade!==target||(want&&!item.present))labelsSettling=true;
    return item.fade;
  }
  function labelsForScene(near,focusEdges,kept=new Set(),keptEdges=new Set(),now=performance.now(),dt=1/36,instant=false,choose=true){
    measure();const occupied=[...uiObstacles];labelsSettling=false;
    // Cluster names orient the atlas before the smaller labels compete for room.
    // A scale stays readable at any zoom: its eras, ticks and the chosen move's span keep to rows of a strip
    // above the map at the x of their value, its rows' names to a strip at its left, and its rules and rows'
    // threads lie under the stars. Its labels give way only to one another; a band's name keeps to the band in view.
    const scaleLabels=[],vl=targetViewport.left,vr=targetViewport.right,vt=targetViewport.top,vb=targetViewport.bottom;
    setStyle(ringLayer,'clipPath',`inset(${vt.toFixed(1)}px ${Math.max(0,w-vr).toFixed(1)}px ${Math.max(0,h-vb).toFixed(1)}px ${vl.toFixed(1)}px)`);
    for(const c of clusters.filter(c=>c.variant).sort((a,b)=>(b.variant==='span')-(a.variant==='span'))){
      const p=project(c.p),xs=c.span?c.span.map(x=>project([x,c.p[1],c.p[2]]).x).sort((a,b)=>a-b):null;
      if(c.variant==='ring'){
        // A ring keeps its radius in the layout's units, so it grows and shrinks with the zoom.
        const r=Math.abs(project([c.p[0]+(c.radius??0),c.p[1],c.p[2]]).x-p.x),shown=r>=2;
        setHidden(c.el,!shown);
        if(shown)setStyles(c.el,{width:(2*r).toFixed(1)+'px',height:(2*r).toFixed(1)+'px',transform:`translate3d(${(p.x-r).toFixed(2)}px,${(p.y-r).toFixed(2)}px,0)`});
        continue;
      }
      if(c.variant==='hrule'){
        const shown=p.y>=vt-1&&p.y<=vb+1;setHidden(c.el,!shown);
        if(shown)setStyles(c.el,{width:Math.max(0,vr-vl).toFixed(1)+'px',height:'1px',transform:`translate3d(${vl.toFixed(2)}px,${p.y.toFixed(2)}px,0)`});
        continue;
      }
      if(c.variant==='facet'){
        // A header narrows to the room between its stars and the edge of the free area; its name ends in an ellipsis there.
        const room=c.align==='end'?p.x-14-vl:vr-(p.x+14),width=Math.max(56,Math.min(c.maxWidth??250,Math.ceil(c.textWidth??c.title.textContent.length*7)+48,room)),height=24;
        // Headers too close to stand apart give way to the one above, as the area is too low for them all.
        const area=box(c.align==='end'?p.x-width-14:p.x+14,p.y-height/2,width,height),shown=inView(area)&&!uiObstacles.some(o=>overlaps(area,o,0))&&!occupied.some(o=>overlaps(area,o,1));
        setHidden(c.el,!shown);
        if(shown){setStyle(c.el,'width',width+'px');setStyle(c.el,'transform',`translate3d(${area.left.toFixed(2)}px,${area.top.toFixed(2)}px,0)`);occupied.push(area);}
        continue;
      }
      if(underStars.has(c.variant)){
        const rule=c.variant==='rule',from=rule?p.x:Math.max(vl,xs?.[0]??p.x),to=rule?p.x:Math.min(vr,xs?.[1]??p.x),top=rule?vt-(c.strip??4):p.y;
        const shown=rule?p.x>=vl-1&&p.x<=vr+1:to-from>=2&&p.y>=vt-2&&p.y<=vb+2;
        setHidden(c.el,!shown);
        if(shown)setStyles(c.el,{width:(rule?1:to-from).toFixed(1)+'px',height:(rule?Math.max(0,vb-top):1).toFixed(1)+'px',transform:`translate3d(${from.toFixed(2)}px,${top.toFixed(2)}px,0)`});
        continue;
      }
      const height=16,width=Math.min(c.maxWidth??260,Math.max(24,Math.ceil(c.textWidth??c.title.textContent.length*7.4)+(c.variant==='lane'?4:12)));
      let area,text;
      if(c.variant==='lane'){const right=vl-14,left=Math.max(4,right-width);area=text=box(left,p.y-height/2,right-left,height);}
      // A name at the edge of the free area, at the height its point has on the screen: it stays in view however the space turns.
      else if(c.variant==='edge'){const y=project([center[0],c.p[1],center[2]]).y;area=text=box(vl+8,y-height/2,width,height);}
      else if(c.variant==='ytick'){const right=vl-6,left=Math.max(4,right-width);area=text=box(left,p.y-height/2,right-left,height);}
      else if(c.variant==='place'||c.variant==='tick'){
        // A name at a point of the plane: a place beside its dot — to the right, else to the left, else above or below
        // without its dot — and a tick centred on its mark; neither leaves the free area nor covers another name.
        const wide=width+(c.variant==='place'?10:0);
        const candidates=c.variant==='place'?[['right',p.x-3,p.y-height/2],['left',p.x-wide+3,p.y-height/2],['above',p.x-width/2,p.y-height-12],['below',p.x-width/2,p.y+12]]
          :[['',c.align==='end'?p.x-width-6:c.align==='start'?p.x+6:p.x-width/2,p.y-height/2]];
        let chosen=null;
        for(const [side,left,top] of candidates){const candidate=box(left,top,side==='above'||side==='below'?width:wide,height);if(inView(candidate)&&!scaleLabels.some(o=>overlaps(candidate,o,2))&&!uiObstacles.some(o=>overlaps(candidate,o,0))){chosen={side,area:candidate};break;}}
        setHidden(c.el,!chosen);
        if(chosen){area=chosen.area;if(chosen.side)setData(c.el,'side',chosen.side);setStyle(c.el,'width',(area.right-area.left).toFixed(1)+'px');setStyle(c.el,'transform',`translate3d(${area.left.toFixed(2)}px,${area.top.toFixed(2)}px,0)`);scaleLabels.push(area);occupied.push(area);}
        continue;
      }
      else{
        if(xs&&(xs[1]<vl-8||xs[0]>vr+8)){setHidden(c.el,true);continue;}
        // A band keeps a visible width however short its span; its name keeps to the part in view.
        let band=xs?[Math.max(xs[0],vl-8),Math.min(xs[1],vr+8)]:null;
        if(band&&band[1]-band[0]<12){const mid=(band[0]+band[1])/2;band=[mid-6,mid+6];}
        let middle=band?(band[0]+band[1])/2:c.align==='end'?p.x-8-width/2:c.align==='start'?p.x+8+width/2:p.x;
        if(band&&band[1]-band[0]>width)middle=clamp(middle,band[0]+width/2,band[1]-width/2);
        // A name at the edge of the map moves in by up to half its width rather than disappear.
        const low=vl-12+width/2,high=vr+12-width/2;if(middle<low&&low-middle<=width/2)middle=low;else if(middle>high&&middle-high<=width/2)middle=high;
        const top=vt-(c.strip??22);text=box(middle-width/2,top,width,height);
        const left=Math.min(text.left,band?.[0]??Infinity),right=Math.max(text.right,band?.[1]??-Infinity);
        area=box(left,top,right-left,height+(band?6:0));
        setVar(c.el,'--text-left',(text.left-left).toFixed(1)+'px');setVar(c.el,'--text-width',width.toFixed(1)+'px');
        setVar(c.el,'--band-left',band?(band[0]-left).toFixed(1)+'px':'0px');setVar(c.el,'--band-width',band?(band[1]-band[0]).toFixed(1)+'px':'0px');
        setFlag(c.el,'band',!!band);
      }
      // A name at the edge of the view needs a view wide enough to leave the stars their room beside it.
      const fits=c.variant==='lane'||c.variant==='ytick'||c.variant==='edge'?area.right-area.left>=24&&area.top>=vt-2&&area.bottom<=vb+2&&(c.variant!=='edge'||vr-vl>=600):text.left>=vl-12&&text.right<=vr+12;
      // A scale never writes over the page's own panels, even when the map is squeezed under a sheet.
      const shown=fits&&scaleLabelClear(area,scaleLabels,uiObstacles),fade=presence(c,shown,now,dt,instant||c.noOverlap);
      setHidden(c.el,!fade);
      if(fade){setStyle(c.el,'width',(area.right-area.left).toFixed(1)+'px');setStyle(c.el,'transform',`translate3d(${area.left.toFixed(2)}px,${area.top.toFixed(2)}px,0)`);setStyle(c.el,'filter',fade<1?`opacity(${fade.toFixed(3)})`:'');}
      if(shown){scaleLabels.push(area);occupied.push(area);}
    }
    if(!choose)return followNames(occupied,now,dt,instant);
    // A star the view has stepped back lies under the names in front of it, and so does one a chosen star or link has
    // sent back.
    const nodeObstacles=starCells(nodes.filter(n=>!n.el.hidden&&!n.dimmed&&!n.outside).map(n=>{
      const r=bonsai?Math.max(9,gapOf(n)):9,{x,y}=n.screen;
      return {id:n.id,...box(x-r,y-r,2*r,2*r)};
    }));
    // The names of groups nearer the eye take their places first, as nearer stars do.
    const groups=clusters.filter(c=>!c.variant).map(c=>({c,d:project(c.p).d})).sort((a,b)=>b.d-a.d).map(item=>item.c);
    for(const c of groups){
      const [width,height]=groupSize(c);
      const slots=c.guide?calloutSlots:treeSlots;
      const places=bonsai?slots.map(slot=>groupPlace(c,slot,width,height)):GROUP_SLOTS.map((_,slot)=>groupPlace(c,slot,width,height));
      const sticky=c.present?c.slot:null;
      const hidden=bonsai&&(kept.size>0||!inViewport(targetViewport,project(c.guide?.point??c.p)));
      const candidates=hidden?[]:places.filter(inView).sort((a,b)=>(b.slot===sticky)-(a.slot===sticky));
      // A group's name keeps the place it stands in while that stays clear; else it takes the first place clear of the
      // stars, and never one over another name. With no place clear of stars it takes the one over the fewest; a name
      // that yields, such as a route's among many, waits for a nearer view rather than lie over a crowd of stars.
      const clear=candidates.find(candidate=>!occupied.some(o=>overlaps(candidate,o))&&!meetsStar(nodeObstacles,candidate,2));
      const covered=candidate=>countStars(nodeObstacles,candidate,0);
      const least=clear||bonsai?null:candidates.filter(candidate=>!occupied.some(o=>overlaps(candidate,o))).map(candidate=>({candidate,under:covered(candidate)})).sort((a,b)=>a.under-b.under)[0]??null;
      const area=clear??(least&&(!c.yields||least.under<=(c.present?GROUP_CROWD+2:GROUP_CROWD))?least.candidate:null);
      setFlag(c.el,'crowded',!!(area&&!clear));c.chosen=!!area;
      groupDepth(c);
      const fade=presence(c,!!area,now,dt,instant);
      if(area&&c.at&&c.slot!==area.slot&&fade>0&&!instant)c.slide={x:c.at.left+(c.slide?.x??0)-area.left,y:c.at.top+(c.slide?.y??0)-area.top};
      if(area){c.slot=area.slot;occupied.push(area);}
      const at=area??places.find(place=>place.slot===c.slot)??null;c.at=at;
      groupStand(c,at,fade,width,dt);
    }
    // The chosen star, the stars it links to and the links between them are always named. They take their places
    // first, their links' names next, and only then do the other names look for the room that is left.
    const priority=n=>n.id===selectedId?100:kept.has(n.id)?95:n.id===hover?90:n.prominent?80:near.has(n.id)?70:n.major?50:10;
    // The names still fading where they stood, as their stars now lie: a new name waits for that room until they have gone.
    const shifted=(b,from,{x,y})=>box(b.left+x-from.x,b.top+y-from.y,b.right-b.left,b.bottom-b.top);
    const leaving=[];
    for(const n of nodes)if(n.leaving){if(now<n.leaving.until&&!n.labelShown&&!n.el.hidden)leaving.push(shifted(n.leaving.box,n.leaving.at,n.screen));else n.leaving=null;}
    const leave=n=>{
      const b=n.labelBox,at=n.boxAt;if(!b||!at)return;
      const here=shifted(b,at,n.screen),crowded=!instant&&occupied.some(o=>overlaps(here,o,-3));
      if(crowded){setStyle(n.label,'transition',YIELD);n.labelGlide=null;}
      n.leaving={box:here,at:{x:n.screen.x,y:n.screen.y},until:now+(crowded?YIELD_MS:FADE_MS)};leaving.push(here);
    };
    const showLabel=(n,chosen,short,full=false)=>{
      const {x,y}=n.screen;setData(n.el,'short',String(short));const visible=!!chosen&&!n.el.hidden;
      if(n.labelShown&&!visible)leave(n);else if(visible)n.leaving=null;
      // A whole name wraps over up to three lines; another keeps its own clamp.
      if(full!==n.fullShown){n.fullShown=full;const target=n.subtitle&&n.titleEl?n.titleEl:n.label;Object.assign(target.style,full?{whiteSpace:'normal',display:'-webkit-box',webkitBoxOrient:'vertical',webkitLineClamp:'3',overflow:'hidden'}:{...n.clampStyle,overflow:'',...(n.subtitle&&n.titleEl?{display:n.labelLines>1?'-webkit-box':'block',overflow:'hidden'}:{})});}
      n.labelBox=visible?chosen:null;n.boxAt=visible?{x,y}:null;setData(n.el,'quiet',String(!visible));setStyle(n.label,'opacity',visible?'1':'0');setStyle(n.label,'pointerEvents',visible?'auto':'none');
      // A name already standing slides to its new side; a name coming into view takes its place before it shows.
      if(chosen){const glide=!!n.labelShown&&visible&&!instant;if(glide!==n.labelGlide){n.labelGlide=glide;setStyle(n.label,'transition',glide?GLIDE:'');}}
      if(n.labelShown&&!visible)n.labelGone=now;n.labelShown=visible;n.labelSeen=true;if(visible){n.labelSideNow=chosen.side??null;n.wantSince=null;}
      if(chosen){const fit=chosen.right-chosen.left,style=n.label;setStyle(style,'left',(chosen.left-x+22)+'px');setStyle(style,'top',(chosen.top-y+22)+'px');setStyle(style,'bottom','auto');setStyle(style,'transform','none');setStyle(style,'width',fit+'px');setStyle(style,'maxWidth',fit+'px');setStyle(style,'minWidth','0');if(visible)occupied.push(chosen);}
    };
    // Below, above, right and left of the star, and further out for a name that must be shown.
    // A star in an aspect's row names itself on its outer side first, the chosen star above itself.
    const around=(n,height,gap=19,width=n.labelWidth)=>{
      if(bonsai&&n.id===selectedId)gap=Math.max(gap,25);
      const {x,y}=n.screen,narrow=bonsai?width:Math.max(90,width-28);
      const below=box(x-width/2,y+gap,width,height),above=box(x-width/2,y-height-gap,width,height),right=box(x+gap,y-height/2,width,height),left=box(x-width-gap,y-height/2,width,height);
      const narrowRight=narrow<width?[box(x+gap,y-height/2,narrow,height)]:[],narrowLeft=narrow<width?[box(x-narrow-gap,y-height/2,narrow,height)]:[];
      below.side='below';above.side='above';right.side='right';left.side='left';for(const r of narrowRight)r.side='right';for(const r of narrowLeft)r.side='left';
      if(n.labelSide==='right')return [right,...narrowRight,below,above,left];
      if(n.labelSide==='left')return [left,...narrowLeft,below,above,right];
      if(n.labelSide==='above')return [above,below,right,left,...narrowRight,...narrowLeft];
      return [below,above,right,left,...narrowRight,...narrowLeft];
    };
    const visibleEdges=new Set();
    // A caption under the pointer keeps its place so that lighting the
    // stroke never moves the button out from under a click.
    if(bonsai&&hoverEdge&&!selectedEdgeId){
      const e=edgeHits.find(h=>h.id===hoverEdge)?.edge;
      if(e?.anchor&&!e.el.hidden&&e.el.matches(':hover,:focus-visible')){
        const {area}=e.anchor;
        if(area&&inView(area)){
          visibleEdges.add(e.id);setData(e.el,'active','true');occupied.push(area);
        }
      }
    }
    const showEdge=(e,chosen,compact,hot,on,clip)=>{visibleEdges.add(e.id);e.anchor=edgeAnchor(chosen,on,clip);setData(e.el,'active',String(hot));setData(e.el,'kind',e.kind);setData(e.el,'compact',String(compact));setVar(e.el,'--edge-color',e.color);setStyle(e.el,'color',e.color);setStyle(e.el,'width',(compact?e.compactWidth:e.labelWidth)+'px');setStyle(e.el,'transform',`translate3d(${chosen.left.toFixed(2)}px,${chosen.top.toFixed(2)}px,0)`);if(nativeTitles){const title=e.el.getAttribute('aria-label');if(e.el.title!==title)e.el.title=title;}occupied.push(chosen);};
    // Within its rank a name already standing goes first, so that it keeps its room.
    // Among equals the nearer star names itself first.
    // Each star's rank is worked out once for the sort, which orders the stars as comparing their ranks over and over did.
    const ordered=nodes.map(n=>({n,rank:priority(n)+(n.labelShown?4:0),d:n.screen?.d??1})).sort((a,b)=>b.rank-a.rank||b.d-a.d).map(item=>item.n);
    const chosenLink=edges.find(e=>e.id===selectedEdgeId),always=new Set([selectedId,chosenLink?.from,chosenLink?.to].filter(Boolean));
    for(const n of ordered){
      if(!(kept.has(n.id)||bonsai&&n.id===hover)||n.el.hidden)continue;
      // A kept name keeps its source line where there is free room for it, else its name alone where that is free;
      // with no free room at all it takes the place that covers least.
      const width=n.fullWidth??n.labelWidth,height=n.fullHeight??n.labelHeight,titleHeight=n.fullTitleHeight??n.titleHeight;
      const whole=placeAlways([...around(n,height,19,width),...around(n,height,40,width)],occupied,nodeObstacles,n.id);
      let chosen=whole?.area??null,short=false;
      if(whole&&!whole.clear&&n.subtitle&&titleHeight){const brief=placeAlways([...around(n,titleHeight,19,width),...around(n,titleHeight,40,width)],occupied,nodeObstacles,n.id);if(brief?.clear){chosen=brief.area;short=true;}}
      // A crowded neighbourhood stays legible: a linked star's name that finds no room free of other names is not laid
      // over them; it stands once the star is pointed at or reached by the keyboard, and the chosen star's card lists
      // every link. The chosen star's own name, and both ends of a chosen link, always stand.
      if(chosen&&!always.has(n.id)&&n.id!==hover&&occupied.some(o=>overlaps(chosen,o,0)))chosen=null;
      showLabel(n,chosen,short,true);
    }
    // An aspect's names take their own rows first; a name whose row is taken, and every other kept name, looks along its link after.
    const deferred=new Set();
    // The open card already states its predicate. Never force a second copy
    // on top of a star or its name when the free area is too small.
    const inCard=bonsai&&root.dataset.columnOpen==='true'&&root.dataset.column==='edge'?selectedEdgeId:null;
    const placeKept=(e,rowOnly,roomOnly=false)=>{
      const hit=edgeHits.find(item=>item.id===e.id);if(!hit)return;
      // The part of the link inside the free area carries its whole name, however short the link is.
      const cut=clipSegment(hit.a,hit.b);if(!cut)return;
      const [a,b]=cut,dx=b.x-a.x,dy=b.y-a.y,length=Math.max(1,Math.hypot(dx,dy)),hot=e.id===selectedEdgeId||e.id===hoverEdge,spots=[];
      // A name rides on its link. A link too short to show past its name has the name beside it first, across or along
      // the screen, whichever clears the line by the smaller step.
      const along=(width,height)=>{
        const list=[],put=(cx,cy)=>list.push(box(cx-width/2,cy-height/2,width,height));
        if(Math.abs(dx)/length*width+Math.abs(dy)/length*height>length*.6){
          const sx=Math.abs(dy)>1?width/2+8+Math.abs(dx/dy)*height/2:Infinity,sy=Math.abs(dx)>1?height/2+8+Math.abs(dy/dx)*width/2:Infinity;
          // The nearer way first, each a little further out if the first place is taken; the other way only if not much further.
          const near=Math.min(sx,sy),ways=[[1,0,sx],[0,1,sy]].filter(w=>w[2]<=near*1.6).sort((p,q)=>p[2]-q[2]);
          for(const [ux,uy,reach] of ways)for(const more of [0,12,24])for(const sign of [1,-1])for(const t of [.5,.38,.62])put(a.x+dx*t+sign*ux*(reach+more),a.y+dy*t+sign*uy*(reach+more));
        }
        for(const offset of [0,16,-16,32,-32,48,-48,64,-64])for(const t of [.5,.38,.62,.26,.74,.15,.85])put(a.x+dx*t-dy/length*offset,a.y+dy*t+dx/length*offset);
        return list;
      };
      // Where links crowd round the chosen star and no free place is left for a whole name, a free place for the link's
      // kind is better than names laid over one another; the whole name stays in its title.
      const guarded=[nodes.find(n=>n.id===selectedId)?.labelBox].filter(Boolean);
      // In an aspect a link's name stands in the row of the star it reaches, beside that star, or over the chosen link.
      const pinned=(width,height)=>{
        const at=e.labelAt;if(!at)return [];
        if(at.mid){const mx=(a.x+b.x)/2,my=(a.y+b.y)/2;return [at.align==='start'?box(mx+12,my-height/2,width,height):box(mx-width/2,my-height-6,width,height)];}
        const star=nodes.find(n=>n.id===at.id);if(!star||star.el.hidden)return [];
        const {x}=star.screen,y=Number.isFinite(at.dy)?project([star.p[0],star.p[1]+at.dy,star.p[2]]).y:star.screen.y;
        return [box(at.align==='end'?x-width-14:at.align==='start'?x+14:x-width/2,y-height/2,width,height)];
      };
      if(rowOnly){
        // In its row a name stands whole, or as its kind alone; a taken row waits for the second pass.
        const whole=placeAlways(pinned(e.labelWidth,e.labelHeight),occupied,nodeObstacles,null,guarded);
        if(whole?.clear){showEdge(e,whole.area,false,hot,cut,true);return;}
        const brief=e.tag&&e.compactWidth?placeAlways(pinned(e.compactWidth,e.compactHeight),occupied,nodeObstacles,null,guarded):null;
        if(brief?.clear){showEdge(e,brief.area,true,hot,cut,true);return;}
        deferred.add(e.id);return;
      }
      let spot=placeAlways([...pinned(e.labelWidth,e.labelHeight),...along(e.labelWidth,e.labelHeight)],occupied,nodeObstacles,null,guarded),compact=false;
      // With no free place for either, the smaller kind-only label covers the least.
      if(spot&&!spot.clear&&e.tag&&e.compactWidth){const brief=placeAlways([...pinned(e.compactWidth,e.compactHeight),...along(e.compactWidth,e.compactHeight)],occupied,nodeObstacles,null,guarded);if(brief){spot=brief;compact=true;}}
      if(!spot||(roomOnly&&!spot.clear))return false;
      showEdge(e,spot.area,compact,hot,cut,true);return true;
    };
    for(const e of edges)if(keptEdges.has(e.id)&&!e.muted&&e.labelAt)placeKept(e,true);
    // Round the chosen star each name its links carry stands once, the first four of them where they cover least; every
    // further name stands only where it has room of its own, and no more than ten stand in all. The panel lists every
    // link; a pointed link always names itself.
    const keptNames=new Set();let keptShown=0,keptForced=0;
    for(const e of edges){
      if(!keptEdges.has(e.id)||visibleEdges.has(e.id)||e.muted||(e.labelAt&&!deferred.has(e.id)))continue;
      // In a space read in depth a chosen star's links keep to their colours and lines; a link names itself when pointed at.
      if(depthCue&&!measured&&e.id!==selectedEdgeId&&e.id!==hoverEdge)continue;
      const hot=e.id===selectedEdgeId||e.id===hoverEdge,name=`${e.from===selectedId?e.from:e.to===selectedId?e.to:''}|${e.el.textContent}`,again=keptNames.has(name);
      if(!hot&&keptShown>=10)continue;
      const forced=!again&&keptForced<4;
      if(placeKept(e,false,e.id===inCard||!forced&&!hot)){keptNames.add(name);keptShown++;if(forced)keptForced++;}
    }
    for(const n of ordered){
      if((kept.has(n.id)||bonsai&&n.id===hover)&&!n.el.hidden)continue;
      const hot=n.id===selectedId||n.id===hover;
      if(focusMix>.3&&!hot){showLabel(n,null,false);continue;}
      // A star the view has stepped back keeps its light and gives its name's room to the stars in front.
      if((n.dimmed||n.quiet||previewOut(n))&&!hot){showLabel(n,null,false);continue;}
      // In a space read in depth the stars far behind give their names' room to the ones in front.
      // A name already standing waits a little longer before it goes than a new one waits to come.
      const was=!!n.labelShown;
      if(depthCue&&!measured&&n.labelFrom&&n.screen.d<(was?.87:.9)&&!hot&&!near.has(n.id)){showLabel(n,null,false);continue;}
      // A name that waits for a nearer view stands once the view comes that near (`labelFrom` counts the view's zoom
      // over the whole, a nearer star counting nearer), or while its star is reached.
      if(n.labelFrom&&zoom*n.screen.d<n.labelFrom*(was?.9:1)&&!hot&&!near.has(n.id)){showLabel(n,null,false);continue;}
      const place=height=>{
        // A name that stands keeps its side while that side stays nearly clear: a star passing under it, or another
        // name grazing its edge (boxes meeting by up to 3 px, which is line spacing, not ink), does not move it; a name
        // that would actually cover another's letters does.
        const within=around(n,height).filter(inView).sort((a,b)=>was?(b.side===n.labelSideNow)-(a.side===n.labelSideNow):0);
        const own=was?within.find(rect=>rect.side===n.labelSideNow):null;
        if(own&&!occupied.some(o=>overlaps(own,o,-3)))return own;
        const clear=within.find(rect=>!occupied.some(o=>overlaps(rect,o))&&!meetsStar(nodeObstacles,rect,2,n.id)&&!(bonsai&&near.has(n.id)&&crossesLink(rect)));
        return clear||(hot?within[0]:n.prominent?within.find(rect=>!occupied.some(o=>overlaps(rect,o))):null);
      };
      // Without room for its source line, a star keeps its name rather than losing both.
      let chosen=place(n.labelHeight),short=false;
      if(!chosen&&n.subtitle&&n.titleHeight){chosen=place(n.titleHeight);short=!!chosen;}
      // A new name never comes in over one still fading where it stood: it keeps that room and comes once the other has gone.
      if(chosen&&!was&&!hot&&!instant&&leaving.some(o=>overlaps(chosen,o,-3))){if(n.wantSince==null)n.wantSince=now;occupied.push(chosen);labelsSettling=true;showLabel(n,null,false);continue;}
      // A new name stands once it has had its room for a moment; meanwhile that room is kept for it.
      if(!chosen)n.wantSince=null;
      else if(!was&&!hot&&!n.prominent&&!near.has(n.id)&&n.labelSeen&&!instant){if(n.wantSince==null)n.wantSince=now;if(now-n.wantSince<APPEAR_MS){occupied.push(chosen);labelsSettling=true;showLabel(n,null,false);continue;}}
      showLabel(n,chosen,short);
    }
    // A pointed or chosen link gets first choice of the remaining space.
    const candidates=edges.filter(e=>!e.muted&&!visibleEdges.has(e.id)&&(e.id===selectedEdgeId||e.id===hoverEdge||(!(depthCue&&!measured)&&(hover||selectedId)&&focusEdges.has(e.id)))).sort((a,b)=>(b.id===hoverEdge?100:b.id===selectedEdgeId?90:b.highlight?70:0)-(a.id===hoverEdge?100:a.id===selectedEdgeId?90:a.highlight?70:0));
    let shown=0;
    for(const e of candidates){
      if(shown>=6)break;const hit=edgeHits.find(hit=>hit.id===e.id);if(!hit)continue;
      const {a,b}=hit,dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy),hot=e.id===hoverEdge||e.id===selectedEdgeId;if(length<70&&!hot)continue;
      let chosen=null,compact=false;
      for(const t of [.5,.35,.65]){const x=a.x+dx*t,y=a.y+dy*t,area=box(x-e.labelWidth/2,y-e.labelHeight/2,e.labelWidth,e.labelHeight);if(inView(area)&&!occupied.some(o=>overlaps(area,o))&&!meetsStar(nodeObstacles,area,5)){chosen=area;break;}}
      if(!chosen&&e.tag&&e.compactWidth)for(const t of [.5,.4,.6,.3,.7]){const x=a.x+dx*t,y=a.y+dy*t,area=box(x-e.compactWidth/2,y-e.compactHeight/2,e.compactWidth,e.compactHeight);if(inView(area)&&!occupied.some(o=>overlaps(area,o,2))&&!meetsStar(nodeObstacles,area,2)){chosen=area;compact=true;break;}}
      if(!chosen&&e.id===inCard)continue;
      if(!chosen&&hot){for(const offset of [0,24,-24]){const area=box((a.x+b.x)/2-dy/Math.max(1,length)*offset-e.labelWidth/2,(a.y+b.y)/2+dx/Math.max(1,length)*offset-e.labelHeight/2,e.labelWidth,e.labelHeight);if(inView(area)&&!uiObstacles.some(o=>overlaps(area,o))&&!meetsStar(nodeObstacles,area,5)&&!nodes.some(n=>(n.id===selectedId||n.id===hover)&&n.labelBox&&overlaps(area,n.labelBox))){chosen=area;break;}}}
      if(!chosen&&hot&&e.tag&&e.compactWidth)for(const offset of [16,-16,30,-30]){const cx=(a.x+b.x)/2-dy/Math.max(1,length)*offset,cy=(a.y+b.y)/2+dx/Math.max(1,length)*offset,area=box(cx-e.compactWidth/2,cy-e.compactHeight/2,e.compactWidth,e.compactHeight);if(inView(area)&&!uiObstacles.some(o=>overlaps(area,o))&&!meetsStar(nodeObstacles,area,2)){chosen=area;compact=true;break;}}
      // A hovered or chosen link always names its kind, even where the stars leave no free gap.
      if(!chosen&&hot&&e.tag&&e.compactWidth){const area=box((a.x+b.x)/2-e.compactWidth/2,(a.y+b.y)/2-e.compactHeight/2,e.compactWidth,e.compactHeight);if(inView(area)&&!uiObstacles.some(o=>overlaps(area,o)))[chosen,compact]=[area,true];}
      if(!chosen)continue;
      // A hovered link's name may cover another name, never a kept one.
      if(hot)for(const n of nodes)if(n.labelBox&&!kept.has(n.id)&&overlaps(chosen,n.labelBox)){n.labelBox=null;if(n.labelShown)n.labelGone=now;n.labelShown=false;setData(n.el,'quiet','true');setStyle(n.label,'opacity','0');setStyle(n.label,'pointerEvents','none');}
      showEdge(e,chosen,compact,hot,[a,b],false);shown++;
    }
    // Read the predicate on the actual stroke. At a distance a typed link
    // only needs its kind. Untyped authored verbs have no invented short form.
    if(bonsai&&!selectedEdgeId){
      const close=zoom>=2;
      for(const {edge:e,a,b,readable} of edgeHits){
        if(!readable||visibleEdges.has(e.id)||(!close&&!e.tag))continue;
        const cut=clipSegment(a,b);if(!cut)continue;
        const [start,end]=cut,dx=end.x-start.x,dy=end.y-start.y,length=Math.hypot(dx,dy);
        if(length<28)continue;
        const clear=area=>inView(area)&&!occupied.some(o=>overlaps(area,o))&&
          !meetsStar(nodeObstacles,area,4)&&!crossesLink(area,e.id);
        const place=(width,height)=>{
          // Leave visible line on both sides and never cover another link.
          const extent=Math.min(Math.abs(length/dx)*width,Math.abs(length/dy)*height);
          for(const t of [.5,.35,.65,.23,.77]){
            if(Math.min(t,1-t)*length<extent/2+13)continue;
            const area=box(start.x+t*dx-width/2,start.y+t*dy-height/2,width,height);
            if(clear(area))return area;
          }
          // An outer stroke in a fan can carry its label just to the
          // side. The short rule must reach that stroke and no other.
          if(Math.abs(dy)>Math.abs(dx)*.8)for(const t of [.5,.72,.28])for(const side of [1,-1]){
            const x=start.x+t*dx,y=start.y+t*dy,left=side>0?x+12:x-12-width;
            const area=box(left,y-height/2,width,height);
            const guide=box(side>0?x:x-12,y-2,12,4);
            if(clear(area)&&!crossesLink(guide,e.id)&&!meetsStar(nodeObstacles,guide,1)&&!occupied.some(o=>overlaps(guide,o,1))){
              area.guide={t,side};return area;
            }
          }
        };
        const whole=close&&place(e.labelWidth,e.labelHeight);
        const chosen=whole||e.tag&&e.compactWidth&&place(e.compactWidth,e.compactHeight);
        if(chosen){
          showEdge(e,chosen,!whole,false,cut,true);
          e.anchor.area=chosen;e.anchor.guide=chosen.guide;
        }
      }
    }
    for(const e of edges)setHidden(e.el,!visibleEdges.has(e.id));
    chosenSettling=labelsSettling;
    return occupied;
  }
  // Between the frames that choose the names' places, while the view moves, each name keeps the place it chose: a
  // group's name its slot over its stars, a link's name its place along the link and a star's name its side of the
  // star, which its button carries. Their fades, slides and depth run on every frame.
  function followNames(occupied,now,dt,instant){
    for(const c of clusters){
      if(c.variant)continue;
      const [width,height]=groupSize(c);
      groupDepth(c);
      const fade=presence(c,!!c.chosen,now,dt,instant),at=c.slot!=null?groupPlace(c,c.slot,width,height):null;c.at=at;
      if(c.chosen&&at)occupied.push(at);
      groupStand(c,at,fade,width,dt);
    }
    for(const e of edges){
      if(!e.anchor||e.el.hidden)continue;
      const hit=edgeHits.find(item=>item.id===e.id),on=hit&&(e.anchor.clip?clipSegment(hit.a,hit.b):[hit.a,hit.b]);if(!on)continue;
      const [a,b]=on,dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy)||1,{u,v,w,h}=e.anchor;
      const area=box(a.x+dx*u-dy/length*v-w/2,a.y+dy*u+dx/length*v-h/2,w,h);
      setStyle(e.el,'transform',`translate3d(${area.left.toFixed(2)}px,${area.top.toFixed(2)}px,0)`);occupied.push(area);
    }
    // A plane's name looks for room among the names as they stand this frame.
    if(planes.length)for(const n of nodes)if(n.labelBox&&n.boxAt&&!n.el.hidden){const b=n.labelBox,dx=n.screen.x-n.boxAt.x,dy=n.screen.y-n.boxAt.y;occupied.push(box(b.left+dx,b.top+dy,b.right-b.left,b.bottom-b.top));}
    if(chosenSettling)labelsSettling=true;
    return occupied;
  }

  // A frame that fails keeps the sky alive: the error is reported once, and the next frame is drawn as usual.
  let failed='';
  function draw(now,still=false){
    try{drawFrame(now,still);}
    catch(error){raf=0;const said=String(error?.message??error);if(said!==failed){failed=said;console.error(error);}if(!still)kick();}
  }
  function drawFrame(now,still){
    raf=0;if(disposed||((document.hidden||covered)&&!still))return;
    // A chosen link's spark runs fast along it, so it keeps the pace of a moving view.
    const full=still||domDirty||domActive,sparking=!!selectedEdgeId&&playing&&!measured&&!reduced.matches;
    const interval=full||sparking?motionFrame():AMBIENT_FRAME;
    // Carry the deadline across display ticks so a late callback does not add another tick to every frame.
    if(!last||frameInterval!==interval)nextFrameAt=now;
    if(!still&&now<nextFrameAt){schedule();return;}
    nextFrameAt=Math.max(now,nextFrameAt+interval);frameInterval=interval;
    if(resizePending)resize();
    const domFrame=full;domDirty=false;let shifted=false;
    // The arrival cover already introduced the stand. Fit the map and its labels
    // together before that cover lifts, then animate subsequent input normally.
    const settle=still||reduced.matches||(intro==='settled'&&frameCount===0);
    // Start the introductory turn at the tree's actual scale and centre.
    // Easing from an unframed scene sends the first targets across the screen.
    const entering=introPending&&nodes.length>0&&!still;
    const started=performance.now(),elapsed=last?(now-last)/1000:1/60,dt=Math.min(elapsed,.05);
    const ease=settle||(entering&&bonsai)?1:1-Math.exp(-dt*5);last=now;
    if(playing&&!still)skyTime+=dt*.60;
    const nodeTurning=nodes.some(n=>n.turningView),coasting=velocity&&!drag&&!still&&!nodeTurning;
    if(coasting){
      const seconds=Math.min(dt,Math.max(0,(now-velocity.t)/1000));
      const nextYaw=tyaw+velocity.yaw*seconds,nextPitch=clamp(tpitch+velocity.pitch*seconds,...PITCH),decay=Math.exp(-seconds*3.6);
      velocity.yaw*=decay;velocity.pitch=nextPitch===tpitch+velocity.pitch*seconds?velocity.pitch*decay:0;
      tyaw=nextYaw;tpitch=nextPitch;if(Math.abs(velocity.yaw)+Math.abs(velocity.pitch)<.015)velocity=null;
    }
    // The first view of a space turns slowly into its rest, so that its depth is seen moving once.
    if(entering){introPending=false;yaw=restYaw+(Math.sign(restYaw)||1)*.6;pitch=clamp(restPitch-(Math.sign(restPitch)||1)*.2,...PITCH);introUntil=now+2200;}
    // As the space turns, its fit follows, so that what comes round from the depth stays inside the free area.
    turnFit();
    // A hand turns the displayed pose directly. The coast already eases by losing velocity.
    const turnEase=directTurn||coasting?1:now<introUntil&&!drag?1-Math.exp(-dt*1.5):ease;
    directTurn=false;
    yaw+=(tyaw-yaw)*turnEase;pitch+=(tpitch-pitch)*turnEase;zoom+=(tzoom-zoom)*ease;pan.x+=(tpan.x-pan.x)*ease;pan.y+=(tpan.y-pan.y)*ease;
    // A view that has all but come to rest stands exactly at rest (a few hundredths of a point away), so the names and
    // buttons laid for it stay true to the drawing while the sky goes on alone.
    if(!drag&&!velocity&&now>=introUntil&&Math.abs(yaw-tyaw)+Math.abs(pitch-tpitch)+Math.abs(zoom-tzoom)<.0006&&Math.abs(pan.x-tpan.x)+Math.abs(pan.y-tpan.y)<.06){yaw=tyaw;pitch=tpitch;zoom=tzoom;pan.x=tpan.x;pan.y=tpan.y;}
    const resting=yaw===tyaw&&pitch===tpitch&&zoom===tzoom&&pan.x===tpan.x&&pan.y===tpan.y;
    let layoutMoving=false;
    const approach=(current,target)=>{if(Math.abs(current-target)>.015)layoutMoving=true;const next=Math.abs(current-target)<.002?target:current+(target-current)*ease;if(next!==current)shifted=true;return next;};
    center=center.map((v,i)=>approach(v,targetCenter[i]));fitScale=approach(fitScale,targetFit);stretchY=approach(stretchY,tstretchY);
    // A measured scale pans no further than its own overhang at the zoom it is heading to.
    if(measured){
      const ratio=tzoom/Math.max(.01,zoom),overhang=(a,b,room)=>Math.max(0,(Math.abs(b-a)*ratio-room)/2+24);
      const sx=overhang(project([measured.x[0],center[1],0]).x,project([measured.x[1],center[1],0]).x,targetViewport.right-targetViewport.left);tpan.x=clamp(tpan.x,-sx,sx);
      if(measured.axes==='xy'){const sy=overhang(project([center[0],measured.y[0],0]).y,project([center[0],measured.y[1],0]).y,targetViewport.bottom-targetViewport.top);tpan.y=clamp(tpan.y,-sy,sy);}else tpan.y=0;
    }
    for(const side of ['left','right','top','bottom'])viewport[side]=approach(viewport[side],targetViewport[side]);
    for(const group of [nodes,dots,clusters])for(const item of group){
      if(item.dragging)continue;
      const {p,target}=item;
      for(let i=0;i<3;i++)p[i]=approach(p[i],target[i]);
    }
    const nextBase=Math.max(.1,Math.min((viewport.right-viewport.left)/880,(viewport.bottom-viewport.top)/540,1.7));
    if(Math.abs(base-nextBase)>.00001||frameCount===0){base=nextBase;dust.forEach(s=>{const spread=(FOCAL-s.minZ-s.range*.5)/FOCAL;s.x=s.sx*w*.5/base*spread;s.y=s.sy*h*.5/base*spread;});}
    skyCos=Math.cos(yaw+Math.sin(skyTime*.021)*.011);skySin=Math.sin(yaw+Math.sin(skyTime*.021)*.011);
    skyPitchCos=Math.cos(pitch);skyPitchSin=Math.sin(pitch);
    ctx.beginFrame?.();ctx.setTransform(dpr,0,0,dpr,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
    // The night's nebula is the night's own; turned over for the day it would lie on the paper as a cold stain.
    if(daylight())paintDay();else ctx.drawImage(nebula,0,0,w,h);
    const count=Math.round(dust.length*design.density);paintStars(0,count);paintFog(0,.2,.85);paintStars(1,count);paintFog(1,2.4,.46);
    // On a frame of the sky alone the middle of the scene (the ground's shade, the planes, lines, links and stars) is laid
    // again as the last full frame drew it; a full frame draws it and keeps it.
    keptRun=null;
    if(domFrame||!ctx.replay?.(layered)){
    const keptFrom=ctx.mark?.();turningStars=[];spark=null;
    nodes.forEach(n=>n.screen=project(n.p));
    paintShade();
    if(revealId&&!drag)revealPending();
    if(neighbourhoodPending&&!drag)revealNeighbourhood();
    const selectedEdge=edges.find(e=>e.id===selectedEdgeId),hoveredEdge=edges.find(e=>e.id===hoverEdge);
    const focusId=bonsai&&selectedEdge?null:bonsai&&byId.has(selectedId)?selectedId:hover??selectedId;
    const near=new Set(focusId&&byId.has(focusId)?[focusId]:[]),focusEdges=new Set();
    // A chosen star that this view does not show dims nothing: the space stays as it is until a star of it is chosen.
    for(const edge of [selectedEdge,hoveredEdge])if(edge){near.add(edge.from);near.add(edge.to);focusEdges.add(edge.id);}
    let incoming=false,outgoing=false;
    for(const edge of edges)if(!edge.muted&&(edge.from===focusId||edge.to===focusId)){
      near.add(edge.from);near.add(edge.to);focusEdges.add(edge.id);
      incoming||=edge.to===focusId;outgoing||=edge.from===focusId;
    }
    // The chosen star and the chosen link keep their neighbourhood lit and named while the pointer is elsewhere.
    const kept=new Set(),keptEdges=new Set();
    if(selectedId&&byId.has(selectedId)){kept.add(selectedId);for(const edge of edges)if(!edge.muted&&(edge.from===selectedId||edge.to===selectedId)&&byId.has(edge.from)&&byId.has(edge.to)){kept.add(edge.from);kept.add(edge.to);keptEdges.add(edge.id);}}
    if(selectedEdge&&!selectedEdge.muted&&byId.has(selectedEdge.from)&&byId.has(selectedEdge.to)){kept.add(selectedEdge.from);kept.add(selectedEdge.to);keptEdges.add(selectedEdge.id);}
    // A passage can light intermediate terms explicitly cited on the selected
    // path. It neither adds links nor changes the camera's framing target.
    const grounded=selectedEdge&&groundStars?.edge===selectedEdge.id?groundStars.ids:null;
    if(grounded)for(const id of grounded)if(byId.has(id))kept.add(id);
    // A chosen star in a space read in depth gathers the view to itself: every star outside it and its neighbours steps
    // back, nameless and out of reach, with the links and lines that do not touch it, until the star is let go. A chosen
    // link does the same for its own two stars.
    const chosenFocus=depthCue&&!measured&&(!!selectedId||!!selectedEdge)&&kept.size>0,focusTo=chosenFocus?1:0;
    if(bonsai)measureSpacing(chosenFocus?kept:null);
    focusMix=still||reduced.matches?focusTo:focusMix+(focusTo-focusMix)*(1-Math.exp(-dt*9));if(Math.abs(focusMix-focusTo)<.01)focusMix=focusTo;else layoutMoving=true;
    if(root.dataset.focus!==(chosenFocus?'chosen':''))root.dataset.focus=chosenFocus?'chosen':'';
    // An aspect names every link it stands in rows, and every star at their ends.
    for(const edge of edges)if(edge.labelAt&&!edge.muted&&byId.has(edge.from)&&byId.has(edge.to)){kept.add(edge.from);kept.add(edge.to);keptEdges.add(edge.id);}
    const focused=near.size>0;edgeHits=[];
    // The planes of depth show while the space turns, by a drag, a key, the globe or its first turn, and fade once it rests:
    // the turn itself shows what depth means, and the space at rest keeps only its stars.
    const turning=!measured&&!!((drag?.moved&&!(drag.forcePan||(rotate?drag.shift:!drag.shift)))||velocity||now<introUntil||now<turnShownUntil||nodeTurning);
    if(planes.length){reveal+=((turning?1:0)-reveal)*(1-Math.exp(-dt*(turning?7:1.8)));if(reveal<.003)reveal=0;}else reveal=0;
    for(const plane of planes){
      const z=plane.z,[x0,x1]=plane.x,[y0,y1]=plane.y;plane.corners=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(([x,y])=>project([x,y,z]));
      if(reveal<.02)continue;
      ctx.strokeStyle=plane.color;ctx.lineWidth=.9;ctx.globalAlpha=.3*reveal;
      for(let i=0;i<4;i++){const a=plane.corners[i],b=plane.corners[(i+1)%4];ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}
      // Its parallels let the eye read the plane's slant.
      ctx.globalAlpha=.09*reveal;ctx.lineWidth=.7;
      for(const f of [.2,.4,.6,.8]){const a=project([x0,y0+(y1-y0)*f,z]),b=project([x1,y0+(y1-y0)*f,z]);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}
      ctx.globalAlpha=1;
    }
    if(backdrop.length){
      // The lines under a chosen or pointed star step back with the stars it does not reach; in a space read in depth
      // a line also dims as it goes back, as the stars do.
      const fade=(focused?.42:1)*(1-(bonsai?.42:.72)*focusMix);
      for(let index=0;index<backdrop.length;index++){
        const line=backdrop[index],points=Array.isArray(line)?line:line.points,style=Array.isArray(line)?{}:line;
        ctx.beginPath();
        let previous=null,depth=0,count=0;
        for(const [x,y,z=0] of points){const point=project([x,y,z]);depth+=point.d;count++;if(previous){const cut=measured?clipSegment(previous,point):[previous,point];if(cut){ctx.moveTo(cut[0].x,cut[0].y);ctx.lineTo(cut[1].x,cut[1].y);}}previous=point;}
        const back=depthCue&&!measured&&count?.35+.65*clamp((depth/count-.82)/.34,0,1):1;
        // In the day what lies back takes the cool of the air as well as its paleness.
        ctx.strokeStyle=daylight()&&back<1?tint(backdropTints[index],style.color??'#8fa8c4',AIR,(1-back)*.75):style.color??'#8fa8c4';
        ctx.globalAlpha=Math.min(1,(style.alpha??.3)*fade*ink)*(daylight()&&back<1?.2+.8*back*back:back);ctx.lineWidth=Number.isFinite(style.weight)?clamp(style.weight*(previous?.s??1),.6,7):.9;ctx.stroke();
      }
      ctx.globalAlpha=1;
    }
    // A star warms when pointed at or chosen and cools when let go; its halo opens as it is chosen and its orbit follows;
    // a pointed link warms the same way, and a chosen one lights from its source to its target. Each takes a few frames.
    const warmBy=settle?1:1-Math.exp(-dt*16),haloBy=settle?1:1-Math.exp(-dt*10),orbitBy=settle?1:1-Math.exp(-dt*5.5);
    const toward=(value,target,by)=>{if(value==null)return target;const next=value+(target-value)*by;if(Math.abs(next-target)<.01)return target;layoutMoving=true;return next;};
    for(const n of nodes){
      const litHere=grounded?.has(n.id);
      const warmNow=litHere||n.id===selectedId||n.id===hover||(holdToMove>0&&n.dragging),ringed=litHere||n.id===selectedId||n.id===linkFrom;
      n.warm=toward(n.warm,warmNow?1:0,warmBy);n.halo=toward(n.halo,ringed?1:0,haloBy);n.orbit=toward(n.orbit,ringed?1:0,orbitBy);
      if(!bonsai||!n.glyph||!inViewport(viewport,n.screen,28)){n.detail=0;continue;}
      const room=clamp((n.screen.clearance-17)/8,0,1);
      const landmark=n.major||n.glyph.family==='question'||n.glyph.family==='book';
      const detail=clamp((zoom*n.screen.d-1.18)/1.2,0,1);
      const close=near.has(n.id)?1:focused?0:Math.max(landmark ? .81 : 0,detail);
      n.detail=toward(n.detail,warmNow?1:room*close,warmBy);
    }
    const follow=bonsai&&selectedId&&hover&&!hoveredEdge&&hover!==selectedId&&kept.has(hover)?hover:null;
    for(const edge of edges){
      const pointed=follow&&keptEdges.has(edge.id)&&(edge.from===follow||edge.to===follow);
      edge.warm=toward(edge.warm,edge.id===hoverEdge||edge.id===selectedEdgeId||edge.highlight||pointed?1:0,warmBy);
    }
    // The light waits a moment for the view to come round to the link, then runs along it.
    const sweep=settle||measured?1:clamp((now-edgeChosenAt-220)/600,0,1),swept=sweep*sweep*(3-2*sweep);if(sweep<1)layoutMoving=true;
    // One reading of the arrows when attention changes. Do not replay it on
    // the turn that brings a selected star forward or on a change of zoom.
    const trace=bonsai&&!measured&&!selectedEdge?focusId:null;
    if(trace!==tracedStar){tracedStar=trace;traceStart=settle?-Infinity:now;}
    // Read incoming statements into the focus before following its outgoing
    // arrows. A one-sided neighbourhood has no empty half of the gesture.
    const both=incoming&&outgoing;
    const travel=trace&&!settle&&!drag&&!hoveredEdge?clamp((now-traceStart-65)/(both?1020:650),0,1):1;
    const local=bonsai&&!focused&&!measured?clamp((zoom-1.35)/.9,0,1):0;
    const neighbourLight=!bonsai ? .57 : follow||hoveredEdge ? .28 : .72;
    for(const edge of edges){
      const from=byId.get(edge.from)?.screen,to=byId.get(edge.to)?.screen;if(!from||!to)continue;
      const hot=edge.id===hoverEdge||edge.id===selectedEdgeId||edge.highlight,neighbor=focusEdges.has(edge.id)||keptEdges.has(edge.id);
      // At reading scale reveal actual local links even before picking a
      // star. Long chords and connections outside the view wait for focus.
      const nearby=local&&!edge.muted&&from.clearance>18&&to.clearance>18&&
        inViewport(targetViewport,from)&&inViewport(targetViewport,to)&&
        Math.hypot(to.x-from.x,to.y-from.y)<Math.min(w,h)*.56;
      if(edge.latent&&!hot&&!neighbor&&!nearby)continue;
      const awayEdge=Math.max(!hot&&!keptEdges.has(edge.id)&&!focusEdges.has(edge.id)?focusMix:0,previewIds&&!hot&&!(previewIds.has(edge.from)&&previewIds.has(edge.to))?.88:0);if(awayEdge>.98)continue;
      // A link may run through points of its own, so the links between distant parts of a layout gather on their way.
      const route=Array.isArray(edge.via)&&edge.via.length?[from,...edge.via.map(project),to]:[from,to];
      if(edge.muted){ctx.strokeStyle=edge.color;ctx.globalAlpha=.05;ctx.lineWidth=.6;for(let i=1;i<route.length;i++){let a=route[i-1],b=route[i];if(measured){const cut=clipSegment(a,b);if(!cut)continue;[a,b]=cut;}strokeSegment(a,b,edge.dash);}continue;}
      const rest=Number.isFinite(edge.baseAlpha)?edge.baseAlpha:.24,weight=Number.isFinite(edge.weight)?edge.weight:1;
      // In the day's air a link pales as it goes back, by the depth of its two ends; a pointed or chosen one stays clear.
      const air=depthCue&&!measured&&daylight()&&!hot&&!(bonsai&&neighbor)?.22+.78*clamp(((from.d+to.d)/2-.84)/.34,0,1):1;
      // A link's light and weight run from its calm measure to its hot one as it warms.
      const calm=neighbor?neighbourLight:focused?rest*.23:nearby?Math.max(edge.latent?0:rest,.5*local):rest;
      const calmWidth=neighbor?(bonsai?1.35:1.1):nearby?1:.65,heat=edge.id===selectedEdgeId?1:edge.warm??(hot?1:0);
      const level=on=>Math.min(1,(calm+(.85-calm)*on)*ink)*(1-awayEdge)*air,girth=on=>(calmWidth+(1.55-calmWidth)*on)*weight*(1+(ink-1)*.35),alpha=level(heat),width=girth(heat);
      ctx.strokeStyle=air<1?tint(edge,edge.color,AIR,(1-air)*.8):edge.color;
      // A link leaves a little room round each of its stars, so that the stars stand clear of the lines they join.
      const gapA=gapOf(byId.get(edge.from)),gapB=gapOf(byId.get(edge.to));
      const trimmed=trimRoute(route,gapA,gapB);if(!trimmed)continue;
      const path=edge.lane?bendLink(trimmed,edge.lane,gapA,gapB):trimmed;
      const dash=edge.dash??(edge.kind==='questions'||edge.kind==='contrasts'?'dashed':'solid');let longest=null;
      // A chosen or pointed unbroken link glows: two faint strokes under its line, the broader the fainter. A broken
      // link keeps its gaps and is lit by its own marks.
      const unbroken=dash!==true&&dash!=='dashed'&&dash!=='dotted',glows=[[3.2,.06],[1.9,.1]],dayGlow=daylight()?.7:1;
      if(edge.id===selectedEdgeId&&swept<1){
        // A link just chosen lights from its source to its target; its head shows as the light arrives.
        const reach=routeLength(path)*swept;
        ctx.globalAlpha=level(0);ctx.lineWidth=girth(0);strokePath(path,dash,reach);
        if(unbroken)for(const [spread,light] of glows){ctx.globalAlpha=level(1)*light*dayGlow;ctx.lineWidth=girth(1)*spread;strokePath(path,'solid',0,reach);}
        ctx.globalAlpha=level(1);ctx.lineWidth=girth(1);strokePath(path,dash,0,reach);
        if(swept>.8){ctx.globalAlpha=level(1)*(swept-.8)/.2;arrow(path[path.length-2],path[path.length-1],1.5);}
        for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],length=Math.hypot(b.x-a.x,b.y-a.y);if(!longest||length>longest.length)longest={a,b,length};}
      }else{
        if(hot&&unbroken)for(const [spread,light] of glows){ctx.globalAlpha=alpha*light*heat*dayGlow;ctx.lineWidth=width*spread;for(let i=1;i<path.length;i++){let a=path[i-1],b=path[i];if(measured){const cut=clipSegment(a,b);if(!cut)continue;[a,b]=cut;}strokeSegment(a,b);}}
        ctx.globalAlpha=alpha;ctx.lineWidth=width;
        for(let i=1;i<path.length;i++){
          let a=path[i-1],b=path[i],whole=true;if(measured){const cut=clipSegment(a,b);if(!cut)continue;[a,b,whole]=cut;}
          strokeSegment(a,b,dash);
          if((hot||neighbor||nearby)&&whole&&i===path.length-1){
            const tail=bonsai&&i>1&&Math.hypot(b.x-a.x,b.y-a.y)<16?pointAlong(path,routeLength(path)-16):a;
            arrow(tail,b,1.5);
          }
          const length=Math.hypot(b.x-a.x,b.y-a.y);if(!longest||length>longest.length)longest={a,b,length};
        }
        // While a link stays chosen, a spark runs along it now and then, from its source to its target.
        if(edge.id===selectedEdgeId&&playing&&!settle&&!measured)spark={path,total:routeLength(path),light:level(1),color:!daylight()&&/^#[0-9a-f]{6}$/i.test(edge.color)?mixHex(edge.color,'#ffffff',.78):edge.color};
      }
      if(travel<1&&neighbor&&(edge.from===trace||edge.to===trace)){
        const length=routeLength(path);
        if(length>24){
          const progress=both?clamp(travel*2-(edge.from===trace?1:0),0,1):travel;
          const end=progress*(length+22);
          // Dot spacing depends on stroke width. Brighten those marks in place.
          ctx.globalAlpha=1;ctx.lineWidth=dash==='dotted'?width:width+1.25;
          if(!daylight())ctx.strokeStyle=mixHex(edge.color,'#ffffff',.62);
          strokePath(path,dash,Math.max(0,end-22),end);
          if(end>16&&end<length-8)arrow(pointAlong(path,end-16),pointAlong(path,end),0);
          layoutMoving=true;
        }
      }
      if(longest)edgeHits.push({id:edge.id,a:longest.a,b:longest.b,path:bonsai?path:null,readable:bonsai&&(neighbor||nearby),edge});
    }
    // A route's way lights up while its card is pointed at: a golden line through its stars in the order it walks them.
    const litTarget=lit?1:0;litGlow+=(litTarget-litGlow)*(1-Math.exp(-dt*(lit?9:4)));if(Math.abs(litTarget-litGlow)<.01)litGlow=litTarget;
    if(litGlow&&lit){
      const points=lit.map(id=>byId.get(id)?.screen).filter(Boolean);
      ctx.strokeStyle='#e8cf8f';ctx.lineWidth=1.6;ctx.globalAlpha=.7*litGlow;
      for(let i=1;i<points.length;i++){ctx.beginPath();ctx.moveTo(points[i-1].x,points[i-1].y);ctx.lineTo(points[i].x,points[i].y);ctx.stroke();}
      ctx.globalAlpha=.85*litGlow;ctx.lineWidth=1.2;for(const point of points){ctx.beginPath();for(let i=0;i<=20;i++){const angle=i/20*Math.PI*2,x=point.x+Math.cos(angle)*8,y=point.y+Math.sin(angle)*8;if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);}ctx.stroke();}
      ctx.globalAlpha=1;
    }
    // A thread grows out of its star and fades into the dark; its door sits where it fades.
    for(const thread of threads){
      const from=byId.get(thread.from);thread.grown+=(1-thread.grown)*(1-Math.exp(-dt*4));
      if(!from||from.el.hidden){if(domFrame)setHidden(thread.el,true);continue;}
      const a=from.screen,ahead=project([from.p[0]+thread.direction[0]*60,from.p[1]+thread.direction[1]*60,from.p[2]]);
      let dx=ahead.x-a.x,dy=ahead.y-a.y;const length=Math.hypot(dx,dy);if(length<.5){if(domFrame)setHidden(thread.el,true);continue;}dx/=length;dy/=length;
      const start=11,reach=start+68*thread.grown,steps=6;ctx.strokeStyle=thread.color;ctx.lineWidth=1.1;
      for(let i=0;i<steps;i++){const t0=start+(reach-start)*i/steps,t1=start+(reach-start)*(i+1)/steps;ctx.globalAlpha=.62*(1-i/steps)*thread.grown;ctx.beginPath();ctx.moveTo(a.x+dx*t0,a.y+dy*t0);ctx.lineTo(a.x+dx*t1,a.y+dy*t1);ctx.stroke();}
      const ex=a.x+dx*(reach+7),ey=a.y+dy*(reach+7);ctx.globalAlpha=.55*thread.grown;ctx.fillStyle=thread.color;ctx.beginPath();ctx.arc(ex,ey,1.8,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
      if(domFrame){setHidden(thread.el,!inView(box(ex-4,ey-4,8,8)));setStyle(thread.el,'transform',`translate3d(${(ex-12).toFixed(2)}px,${(ey-12).toFixed(2)}px,0)`);}
      if(thread.grown<.995)layoutMoving=true;
    }
    // A dot is a point of its colour, paler as it goes back and when a chosen star gathers the view; the pointed one is
    // ringed and named under it.
    if(dots.length){
      const day=daylight();
      for(let i=0;i<dots.length;i++){
        const dot=dots[i],q=project(dot.p),hot=i===hoverDot;dotX[i]=q.x;dotY[i]=q.y;
        const inside=measured?inView(box(q.x-3,q.y-3,6,6)):q.x>-6&&q.y>-6&&q.x<w+6&&q.y<h+6;dotShown[i]=inside?1:0;if(!inside)continue;
        const near01=depthCue&&!measured?clamp((q.d-.86)/.3,0,1):1,size=clamp((hot?3.4:2.1)*Math.sqrt(Math.max(.3,q.s)),1.2,hot?4.4:3);
        ctx.globalAlpha=hot?1:(day?.38+.5*near01:.42+.48*near01)*(focused?.5:1)*(1-.8*focusMix);
        ctx.fillStyle=day&&!hot&&near01<1?mixHex(dot.color,night('#B3B6C4'),(1-near01)*.6):dot.color;
        ctx.fillRect(q.x-size/2,q.y-size/2,size,size);
        if(hot){ctx.strokeStyle=dot.color;ctx.lineWidth=1;ctx.globalAlpha=.85;circle(q.x,q.y,size+3,16);}
      }
      ctx.globalAlpha=1;
      // How many dots are in view, and where the last of them stands (the outermost of the last group, clear of its star):
      // a probe for the page's own checks.
      let shown=0,lastShown=-1;for(let i=0;i<dots.length;i++)if(dotShown[i]){shown++;lastShown=i;}
      root.dataset.dots=String(shown);root.dataset.dotProbe=lastShown<0?'':`${dotX[lastShown].toFixed(1)},${dotY[lastShown].toFixed(1)},${dots[lastShown].id}`;
      if(hoverDot>=0&&dotShown[hoverDot]){
        const dot=dots[hoverDot];if(dotLabel.textContent!==dot.title)dotLabel.textContent=dot.title;
        dotLabel.hidden=false;dotLabel.style.transform=`translate3d(${dotX[hoverDot].toFixed(1)}px,${(dotY[hoverDot]+9).toFixed(1)}px,0) translateX(-50%)`;
      }else if(!dotLabel.hidden)dotLabel.hidden=true;
    }
    const journey=root.dataset.journey==='true',day=!!daylight(),vl=targetViewport.left,vr=targetViewport.right,vt=targetViewport.top,vb=targetViewport.bottom;
    // A star's point lies inside the free area (as the box of ten points round it does).
    const pointInView=p=>p.x-5>=vl&&p.x+5<=vr&&p.y-5>=vt&&p.y+5<=vb;
    nodes.forEach(n=>{
      const p=n.screen,hot=n.id===selectedId||n.id===hover||(holdToMove>0&&n.dragging),own=n.own,big=n.major,dim=(focused&&!journey&&!near.has(n.id)&&!kept.has(n.id)||n.dimmed||previewOut(n))&&!hot,radius=starRadius(n),warm=n.warm??(hot?1:0);
      const related=bonsai&&(near.has(n.id)||kept.has(n.id));
      const near01=depthCue&&!measured&&!related?clamp((p.d-.86)/.3,0,1):1,fade=hot?1:day?.3+.7*near01:.5+.5*near01;
      const color=day&&!hot&&near01<1?tint(n,own,AIR,(1-near01)*.6):own;
      // A measured layout draws only the stars inside its free area; every star still keeps its type, so its label is measured right.
      if(domFrame&&setData(n.el,'major',String(!!big)))measureLabels=true;
      if(measured&&!pointInView(p)){if(domFrame)setHidden(n.el,true);return;}
      // On a light page a star's glow turns to a shadow, so there it keeps only a trace of it and its ink stays clear.
      const room=spaceFor(n);
      const away=!kept.has(n.id)&&!hot?focusMix:0,starAlpha=(dim?.28:hot?1:.9)*fade*(1-(bonsai?.64:.86)*away),glow=((big?86:46)+(125-(big?86:46))*warm)*Math.max(.65,Math.min(1.4,p.s))*room;
      // On a light page the glow turns to a shadow: the light falls from above, so a near star casts its shadow
      // below and aside and stands over the page; a far one lies flat in the air.
      const lift=hot?1:near01,shadow=glow*.5,shadowX=1.5+4.5*lift,shadowY=2.5+7*lift,shadowAlpha=starAlpha*(hot?.55:.06+.32*lift*lift);
      // Its four rays narrow and fade towards their tips, as a star's light does in the telescope; a faint star far
      // back keeps only its point.
      const restRay=big?12:6.5,restLight=dim?.12:big?.52:.34,ray=room*(restRay+(19-restRay)*warm),rayAlpha=room*(restLight+(.92-restLight)*warm)*(1-.9*away),rays=rayAlpha>.03&&!(dim&&!big);
      // A source is a disc; an authored proposal a ring; a personal record a broken ring. The GPU painter lays a source's
      // glow, disc, core and rays from one record (gpu-canvas.js), as the strokes below lay them.
      const sign=n.detail>.5&&radius>=8?signImage(n.glyph,n.form==='source'):null;
      if(ctx.star&&n.form==='source'&&!sign){
        const s=STAR;s.x=p.x;s.y=p.y;s.color=color;s.alpha=starAlpha;s.radius=radius;s.core=Math.max(.75,radius*.32);
        if(day){s.image=dayShadow;s.glowX=shadowX-shadow/2;s.glowY=shadowY-shadow/2;s.glowSize=shadow;s.glowAlpha=shadowAlpha;}
        else{s.image=sprite(color);s.glowX=s.glowY=-glow/2;s.glowSize=glow;s.glowAlpha=starAlpha;}
        s.ray=ray;s.from=(radius+.6)/ray;s.rayLight=rays?rayAlpha:0;s.lineScale=1+.2*warm;
        ctx.star(s);
      }else{
        if(day){ctx.globalAlpha=shadowAlpha;ctx.drawImage(dayShadow,p.x+shadowX-shadow/2,p.y+shadowY-shadow/2,shadow,shadow);}
        else{ctx.globalAlpha=starAlpha;ctx.drawImage(sprite(color),p.x-glow/2,p.y-glow/2,glow,glow);}
        ctx.globalAlpha=starAlpha;
        if(n.form==='source'){
          ctx.fillStyle=color;ctx.beginPath();ctx.arc(p.x,p.y,radius,0,Math.PI*2);ctx.fill();
          if(!sign){ctx.fillStyle='#fff9ea';ctx.beginPath();ctx.arc(p.x,p.y,Math.max(.75,radius*.32),0,Math.PI*2);ctx.fill();}
        }
        else ring(p.x,p.y,Math.max(1.6,radius+.9*room),color,n.form==='personal',warm);
        if(sign){
          const size=radius*1.55;
          ctx.globalAlpha=starAlpha*clamp((radius-7)/3,0,1);
          ctx.drawImage(sign,p.x-size/2,p.y-size/2,size,size);
        }else if(rays){ctx.strokeStyle=color;const from=(radius+.6)/ray;
          for(let k=0;k<RAY_STEPS.length;k++){const step=RAY_STEPS[k],end=step[1],a=Math.max(step[0],from);if(a>=end)continue;ctx.globalAlpha=rayAlpha*step[2];ctx.lineWidth=step[3]*(1+.2*warm);ctx.beginPath();for(let d=0;d<4;d++){const ux=RAY_DIRS[d][0],uy=RAY_DIRS[d][1];ctx.moveTo(p.x+ux*ray*a,p.y+uy*ray*a);ctx.lineTo(p.x+ux*ray*end,p.y+uy*ray*end);}ctx.stroke();}}
      }
      // Agents at work on this star (C7): one agent is a small mark beside it, several a ring whose size grows with
      // their number; near enough, the ring names their roles. The legend of the agents' sky says so; both painters
      // draw them (sky-agent-marks.mjs).
      if(n.agents?.count&&!n.el.hidden){
        drawAgentMarks(ctx,{x:p.x,y:p.y,radius,count:n.agents.count,roles:n.agents.roles,near:zoom>=AGENT_NEAR_ZOOM,alpha:fade,dpr,textImage:agentText});
        ctx.globalAlpha=starAlpha;
      }
      // A chosen star is ringed by a halo of its own colour and a faint orbit beyond it. The halo opens out from the star
      // as it is chosen and the orbit follows a moment later, turning slowly while the star stays chosen. The star a link
      // is being drawn from keeps its halo broken and turning, waiting for the other end.
      // What of it turns with the sky's time is drawn over the scene (paintTurning).
      const halo=n.halo??0,orbit=n.orbit??0;
      if(halo>.01||orbit>.01){
        const open=1-Math.pow(1-halo,3),waiting=n.id===linkFrom&&n.id!==selectedId;
        if(halo>.01&&!waiting){ctx.strokeStyle=color;ctx.lineWidth=1.1;ctx.globalAlpha=.8*halo;circle(p.x,p.y,radius+2+4.5*open,40,false);}
        turningStars.push({x:p.x,y:p.y,color,radius,halo:waiting?halo:0,open,orbit,waiting});
      }
      // The star's button follows it only on a full frame; on a frame of the sky alone it stands where it was laid.
      if(!domFrame)return;
      // What the page reads of a star (its state, its reach, whether it is in view) is written at once. Where its
      // button stands, how it lies over the others and how bright its name is wait for placeStars.
      n.outside=away>.5;if(put(n.el,'data-outside',String(n.outside))){n.el.dataset.outside=String(n.outside);n.el.tabIndex=n.outside?-1:0;}
      const active=String(n.id===selectedId);setData(n.el,'active',active);
      if(setData(n.el,'prominent',String(n.prominent)))measureLabels=true;
      setData(n.el,'dim',String(dim));if(put(n.el,'aria-pressed',active))n.el.setAttribute('aria-pressed',active);
      setHidden(n.el,!pointInView(p));
      // The nearer star lies over the farther, so that the pointer reaches the star it is over, and the chosen one over all.
      const place=n.place??={};place.color=color;place.x=p.x-22;place.y=p.y-22;
      place.depth=hot?Infinity:Math.round(clamp(p.d,0,2.4)*400);place.opacity=dim?'.35':fade<1?(.62+.38*near01).toFixed(2):'1';
    });
    // While the view moves, the names choose their places every other frame and keep them between; a change to the
    // scene itself (a star chosen or pointed at, a new state, names to measure) has them choose at once.
    let choose=true;
    if(domFrame){choose=settle||namesWanted||measureLabels||namesHeld||!(drag||nodeTurning||velocity||!resting||now<introUntil);namesHeld=!choose;if(choose)namesWanted=false;}
    const taken=domFrame?labelsForScene(near,focusEdges,kept,keptEdges,now,dt,settle,choose):null;if(domFrame&&labelsSettling)layoutMoving=true;
    if(domFrame)placeStars(now,false);
    if(bonsai)drawCallouts();
    // A plane's name keeps to one of its corners or edges where no other name stands.
    if(domFrame)for(const plane of planes){
      if(reveal<.05||!plane.el.textContent||!plane.corners){plane.el.hidden=true;continue;}
      if(plane.measuredText!==plane.el.textContent){ng.font='600 9px system-ui, sans-serif';plane.measuredText=plane.el.textContent;plane.textWidth=Math.ceil(ng.measureText(plane.measuredText.toLocaleUpperCase()).width+plane.measuredText.length*2+4);}
      const [tl,tr,br,bl]=plane.corners,width=plane.textWidth,height=12;
      const candidates=[[tl.x+6,tl.y-height-5],[bl.x+6,bl.y+5],[tr.x-width-6,tr.y-height-5],[br.x-width-6,br.y+5],[(tl.x+bl.x)/2+6,(tl.y+bl.y)/2-height/2],[(bl.x+br.x)/2-width/2,(bl.y+br.y)/2+5]];
      let chosen=null;for(const [x,y] of candidates){const area=box(x,y,width,height);if(inView(area)&&!taken.some(o=>overlaps(area,o,3))){chosen=area;break;}}
      plane.el.hidden=!chosen;
      if(chosen){taken.push(chosen);plane.el.style.opacity=(.8*reveal).toFixed(3);plane.el.style.transform=`translate3d(${chosen.left.toFixed(2)}px,${chosen.top.toFixed(2)}px,0)`;}
    }
    keptRun=keptFrom==null?null:[keptFrom,ctx.mark()];
    }
    paintTurning(now);
    paintStars(2,count);ctx.globalAlpha=1;ctx.endFrame?.();
    const spent=performance.now()-started;frameCount++;drawSum+=spent;frameSum+=elapsed*1000;
    // What a full frame costs here decides how often a moving view is drawn.
    if(domFrame&&!still)motionCost+=(spent-motionCost)*.15;
    // How fast this device draws, kept as running averages so that reading it costs nothing (performance()).
    perf.draw+=(spent-perf.draw)*.1;if(!still&&elapsed>0&&elapsed<.25){const gap=elapsed*1000;perf.gap+=(gap-perf.gap)*.1;if(full)perf.fullGap+=(gap-perf.fullGap)*.1;}
    if(frameCount%90===0){root.dataset.drawMs=(drawSum/90).toFixed(2);root.dataset.frameMs=(frameSum/90).toFixed(2);root.dataset.frames=String(frameCount);drawSum=frameSum=0;}
    const camera=[yaw,pitch,zoom,pan.x,pan.y].map(x=>x.toFixed(3)).join(',');if(root.dataset.camera!==camera)root.dataset.camera=camera;
    // The pose names the zoom too, so a stand can show more of a chosen star the nearer the reader comes.
    if(onPose){const heard=`${yaw.toFixed(3)},${pitch.toFixed(3)},${zoom.toFixed(2)},${!!measured}`;if(heard!==heardPose){heardPose=heard;onPose({yaw,pitch,zoom,restYaw,restPitch,measured:!!measured});}}
    const unsettled=Math.abs(yaw-tyaw)+Math.abs(pitch-tpitch)+Math.abs(zoom-tzoom)+Math.abs(pan.x-tpan.x)+Math.abs(pan.y-tpan.y)>.005;
    // The scene's number counts full frames only: a resting sky whose dust alone moves shows the agent the same scene.
    if(domFrame)frameSeq++;
    const restingNow=!unsettled&&!layoutMoving&&!drag&&!velocity&&now>=introUntil;
    if(waiters.length&&restingNow)resolveSettled();
    if(restingNow&&!restedAt){restedAt=frameSeq;for(const listener of restListeners)try{listener(frameSeq);}catch(error){console.error(error);}}else if(!restingNow)restedAt=0;
    // The next frame is a full one while anything but the sky itself is still on its way.
    domActive=domFrame&&(!resting||shifted||layoutMoving||!!drag||!!velocity||reveal>0||litGlow!==(lit?1:0)||now<introUntil||now<turnShownUntil||nodes.some(n=>n.dragging||n.turningView));
    // Once the scene rests, every star's button stands at its star again.
    if(domFrame&&!domActive)placeStars(now,true);
    // The middle of a frame after which only the sky moves is kept, to be laid again until something changes.
    if(keptRun)layered=domActive?null:ctx.keep(...keptRun);
    if(!still&&((playing&&now-touchedAt<AMBIENT_REST)||unsettled||layoutMoving||drag||nodeTurning||velocity||reveal>0||litGlow!==(lit?1:0)))schedule();else last=0;
  }
  // What an agent reads of the space: the camera's numbers, and every star, link and name where the frame put them.
  // These are read from the same state the frame is drawn from and never change it (TOS-D-0092).
  const perf={draw:4,gap:1000/60,fullGap:1000/60};
  let frameSeq=0,waiters=[],restedAt=0;const restListeners=new Set();
  function resolveSettled(){const ready=waiters;waiters=[];for(const resolve of ready)resolve(true);}
  const round=(value,digits=2)=>Number.isFinite(value)?Number(value.toFixed(digits)):value;
  const steerNow=()=>{const c=steer();return {turnPerPixel:.0025*(c.turnSpeed??1)*(c.invertTurn?-1:1),zoomPerWheel:.0012*(c.zoomSpeed??1)*(c.invertZoom?-1:1),pitchRange:[...PITCH],panPerPixel:1,panShift:!!rotate};};
  function cameraNumbers(settled=false){
    const v=settled?{yaw:tyaw,pitch:tpitch,zoom:tzoom,pan:tpan,center:targetCenter,fit:targetFit,viewport:targetViewport,stretchY:tstretchY}:{yaw,pitch,zoom,pan,center,fit:fitScale,viewport,stretchY};
    return {...v,pan:{...v.pan},center:[...v.center],viewport:{...v.viewport},base:baseScale(v.viewport),stretchX:widen(v.viewport),axes:measured?.axes??'',focal:FOCAL};
  }
  /** Where an element's box lies in the sky's coordinates, or null when it is not shown. */
  function boxOf(el){if(!el||el.hidden||!el.isConnected)return null;const r=el.getBoundingClientRect();if(!r.width&&!r.height)return null;const o=root.getBoundingClientRect();return {left:round(r.left-o.left,1),top:round(r.top-o.top,1),right:round(r.right-o.left,1),bottom:round(r.bottom-o.top,1)};}
  /**
   * What a pointer at a screen point would reach, by the sky's own rules: a control over the sky if one is there;
   * otherwise, with a fine pointer, the star whose centre lies nearest within its aim (as `aim` and a click choose it),
   * else a link's name, else the sky. `own` is the star asked about.
   */
  // The boxes of what lies over the sky and takes a pointer: the stand's panels and bars in the sky's own element, and
  // whatever the page lays over it from outside. A point outside all of them needs no hit test: it is the sky's.
  const SKY_LAYERS=new Set(['tree-sky','tree-rings','tree-rules','tree-stars','tree-clusters','edge-labels']);
  // A modal dialog (showModal) makes the whole page beneath it inert, past its own box: then every place is hit-tested.
  function modalOpen(){
    if(root.closest?.('[inert]'))return true;
    try{return !!document.querySelector('dialog:modal');}catch{return !!document.querySelector('dialog[open][aria-modal="true"]');}
  }
  function coverBoxes(){
    const o=root.getBoundingClientRect(),boxes=[],add=el=>{
      if(el.hidden||SKY_LAYERS.has(el.classList?.[0]))return;const r=el.getBoundingClientRect();if(r.width<1||r.height<1)return;
      if(r.right<o.left||r.left>o.right||r.bottom<o.top||r.top>o.bottom)return;
      // A layer that lets the pointer through may still hold controls that do not: it counts, and the hit test decides.
      boxes.push({left:r.left-o.left,top:r.top-o.top,right:r.right-o.left,bottom:r.bottom-o.top});
    };
    if(modalOpen())return [{left:-Infinity,top:-Infinity,right:Infinity,bottom:Infinity}];
    for(const el of root.children)add(el);
    for(const el of document.body.children)if(!el.contains(root)&&el.nodeType===1){const position=getComputedStyle(el).position;if(position==='fixed'||position==='absolute'||position==='sticky')add(el);}
    return boxes;
  }
  const mouseReach=14,touchReach=22,discReach=26;
  function nearestStar(x,y,radius){
    let best=null,limit=radius*radius;
    for(const n of nodes){
      if(n.el.hidden||!n.screen||n.outside)continue;
      const dx=n.screen.x-x,dy=n.screen.y-y,d=dx*dx+dy*dy;
      if(d<limit){limit=d;best=n.id;}
    }
    return best;
  }
  // A scene asks about every star at once. Index those queries by cell.
  function aimGrid(){
    const size=finePointer.matches?mouseReach:touchReach,cells=new Map();
    for(const n of nodes){if(n.el.hidden||!n.screen||n.outside)continue;const key=`${Math.floor(n.screen.x/size)},${Math.floor(n.screen.y/size)}`;let cell=cells.get(key);if(!cell)cells.set(key,cell=[]);cell.push(n);}
    return {size,cells};
  }
  function nearestAimed(x,y,{size,cells}){
    let best=null,reach=size;const cx=Math.floor(x/size),cy=Math.floor(y/size);
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const n of cells.get(`${cx+i},${cy+j}`)??[]){const d=Math.hypot(n.screen.x-x,n.screen.y-y);if(d<reach){reach=d;best=n.id;}}
    return best;
  }
  // The dots in view, in cells as wide as a pointer's reach for them, so that a scene finds the nearest among a few.
  function dotGrid(){
    const size=finePointer.matches?8:16,cells=new Map();
    for(let i=0;i<dots.length;i++){if(!dotShown[i])continue;const key=`${Math.floor(dotX[i]/size)},${Math.floor(dotY[i]/size)}`;let cell=cells.get(key);if(!cell)cells.set(key,cell=[]);cell.push(i);}
    return {size,cells};
  }
  function nearestDotIn(x,y,{size,cells}){
    let best=-1,reach=size;const cx=Math.floor(x/size),cy=Math.floor(y/size);
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const k of cells.get(`${cx+i},${cy+j}`)??[]){const d=Math.hypot(dotX[k]-x,dotY[k]-y);if(d<reach){reach=d;best=k;}}
    return best;
  }
  function reachAt(x,y,own=null,covers=null,aims=null,dotAims=null,touch=false){
    const covered=!covers||covers.some(b=>x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom);
    const o=covered?root.getBoundingClientRect():null,hit=covered?document.elementFromPoint?.(o.left+x,o.top+y):canvas;
    if(!hit)return {kind:'outside'};
    const edge=hit.closest?.('[data-edge]');if(edge&&root.contains(edge))return {kind:'link',id:edge.dataset.edge};
    const onSky=hit===canvas||hit===root||!!hit.closest?.('.tree-star,.tree-cluster,.tree-plane');
    if(!onSky){const named=hit.closest?.('[aria-label],[data-zone],button,a')??hit;return {kind:'control',label:(named.getAttribute?.('aria-label')||named.textContent||'').trim().slice(0,60),tag:named.tagName?.toLowerCase()};}
    return targetAt(x,y,hit,touch,aims,dotAims,own);
  }
  // The visible frame is authoritative, including when a transparent
  // button still stands at a previous position. A name owns its own text.
  function targetAt(x,y,hit,touch,aims=null,dotAims=null,own=null){
    const button=hit.closest?.('.tree-star'),owner=button&&byId.get(button.dataset.node);
    const radius=touch?(owner?discReach:touchReach):mouseReach;
    const name=owner&&hit!==button&&!owner.stale;
    const best=name?owner.id:aims?nearestAimed(x,y,aims):nearestStar(x,y,radius);
    if(best)return best===own?{kind:'self'}:{kind:'star',id:best};
    const link=hitEdge(x,y);if(link)return {kind:'link',id:link};
    const dot=dotAims?nearestDotIn(x,y,dotAims):nearestDot(x,y,touch?16:8);
    if(dot>=0)return dots[dot].id===own?{kind:'self'}:{kind:'dot',id:dots[dot].id};
    return {kind:'sky'};
  }
  // `kick` is anything that changes what the frame shows; `schedule` only keeps the sky going.
  function kick(){domDirty=true;namesWanted=true;schedule();}
  // A gesture that only moves the view leaves the names to choose their places on their own rhythm.
  function viewKick(){domDirty=true;schedule();}
  function schedule(){if(disposed||document.hidden||covered)return;if(!raf)raf=requestAnimationFrame(draw)}
  // The part of a segment inside the free area, and whether its end is the segment's own.
  function clipSegment(a,b,r=targetViewport){
    const dx=b.x-a.x,dy=b.y-a.y;let t0=0,t1=1;
    for(const [p,q] of [[-dx,a.x-r.left],[dx,r.right-a.x],[-dy,a.y-r.top],[dy,r.bottom-a.y]]){
      if(p===0){if(q<0)return null;continue;}
      const t=q/p;if(p<0){if(t>t1)return null;if(t>t0)t0=t;}else{if(t<t0)return null;if(t<t1)t1=t;}
    }
    return [{...a,x:a.x+dx*t0,y:a.y+dy*t0},{...b,x:a.x+dx*t1,y:a.y+dy*t1},t1>=1];
  }
  // While the scene moves, a star's button follows it when the star shows: its name stands or is fading, it is pointed
  // at, chosen, held, in the keyboard's focus or the one the pointer aims at. The other buttons are clear and their names
  // hidden, so they wait where they stood and come to their stars once the scene rests (`all`). A waiting button is
  // `stale`: its old position cannot identify a star under the pointer. A name takes its star's colour
  // with its button, so a hidden name's colour waits with it (in the day the colour moves with the depth).
  // A button that follows its star has a layer of its own, so its name glides with the star; a clear button lies in the
  // page's own layer, where it draws nothing and asks nothing of the compositor.
  function placeStars(now,all){
    const focused=document.activeElement;stacking.length=0;
    for(const n of nodes){
      const place=n.place;if(!place)continue;
      const follows=n.labelShown||now-(n.labelGone??-Infinity)<450||n.id===selectedId||n.id===hover||n.id===aimed||n.dragging||n.turningView||n.el===focused||!!n.el.dataset.held;
      if(all||follows)n.placedDepth=place.depth;
      if(n.placedDepth!==undefined)stacking.push(n);
      if(!all&&!follows){if(!n.el.hidden)n.stale=true;continue;}
      const x=place.x.toFixed(2),y=place.y.toFixed(2);
      setStyle(n.el,'transform',follows?`translate3d(${x}px,${y}px,0)`:`translate(${x}px,${y}px)`);
      setVar(n.el,'--star-color',place.color);setStyle(n.el,'opacity',place.opacity);n.stale=false;
    }
    // The browser only needs the order of the buttons. Changing a star's depth within the same order needs no restacking.
    stacking.sort((a,b)=>a.placedDepth-b.placedDepth||a.order-b.order);
    for(let i=0;i<stacking.length;i++)setStyle(stacking[i].el,'zIndex',String(i+1));
  }
  // A chosen star's orbit turns slowly while it stays chosen; the star a link is being drawn from keeps its halo broken and
  // turning, waiting for the other end; while a link stays chosen, a spark runs along it now and then, from its source
  // to its target.
  function paintTurning(now){
    for(const t of turningStars){
      const turn=playing&&!reduced.matches?skyTime*(t.waiting?.5:.12):0;ctx.strokeStyle=t.color;
      if(t.halo>.01){ctx.lineWidth=1.1;ctx.globalAlpha=.8*t.halo;circle(t.x,t.y,t.radius+2+4.5*t.open,40,true,turn);}
      if(t.orbit>.01){const wide=1-Math.pow(1-t.orbit,3);ctx.lineWidth=.75;ctx.globalAlpha=.3*t.orbit;circle(t.x,t.y,t.radius+7+4.5*wide,56,true,turn);}
    }
    if(spark){
      const t=(now/1000%3.6)/1.5;
      if(t<1){const at=pointAlong(spark.path,spark.total*t*t*(3-2*t)),shine=Math.sin(Math.PI*t);
        ctx.fillStyle=spark.color;ctx.globalAlpha=spark.light*.3*shine;ctx.beginPath();ctx.arc(at.x,at.y,4.4,0,Math.PI*2);ctx.fill();
        ctx.globalAlpha=Math.min(1,spark.light*1.15)*shine;ctx.beginPath();ctx.arc(at.x,at.y,2,0,Math.PI*2);ctx.fill();}
    }
    ctx.globalAlpha=1;
  }
  // Both renderers fill full discs and stroke straight segments, so a ring is a dark core under a polygon outline.
  function ring(x,y,r,color,broken,hot){
    const alpha=ctx.globalAlpha;ctx.fillStyle='#050b16';ctx.globalAlpha=Math.min(1,alpha+.2);ctx.beginPath();ctx.arc(x,y,Math.max(1.2,r-1),0,Math.PI*2);ctx.fill();ctx.globalAlpha=alpha;
    ctx.strokeStyle=color;ctx.lineWidth=1.1+.4*Number(hot);circle(x,y,r,broken?12:hot>.5?28:20,broken);
  }
  // A circle stroked as a polygon fine enough to read round (both renderers stroke only straight segments); a broken
  // one keeps every other side.
  // The corners of a polygon of each fineness are worked out once; a turned one is turned by its phase.
  const corners=new Map(),cornersOf=steps=>{let list=corners.get(steps);if(!list){list=new Float64Array(2*(steps+1));for(let i=0;i<=steps;i++){const a=i/steps*Math.PI*2;list[2*i]=Math.cos(a);list[2*i+1]=Math.sin(a);}corners.set(steps,list);}return list;};
  function circle(x,y,r,steps,broken=false,phase=0){
    // The GPU painter draws a whole ring round in one piece; Canvas2D draws the polygon.
    if(!broken&&ctx.ring){ctx.ring(x,y,r);return;}
    const list=cornersOf(steps),c=broken&&phase?Math.cos(phase):1,s=broken&&phase?Math.sin(phase):0,at=i=>[x+(list[2*i]*c-list[2*i+1]*s)*r,y+(list[2*i+1]*c+list[2*i]*s)*r];
    ctx.beginPath();
    if(broken)for(let i=0;i<steps;i+=2){const a=at(i),b=at(i+1);ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);}
    else{ctx.moveTo(x+r,y);for(let i=1;i<=steps;i++)ctx.lineTo(x+list[2*i]*r,y+list[2*i+1]*r);}
    ctx.stroke();
  }
  // Where a star comes to rest once the camera and layout settle.
  function projectSettled(point){
    const saved={yaw,pitch,zoom,pan,center,fitScale,viewport,base,stretchY};
    yaw=tyaw;pitch=tpitch;zoom=tzoom;pan=tpan;center=targetCenter;fitScale=targetFit;viewport=targetViewport;stretchY=tstretchY;
    base=Math.max(.1,Math.min((viewport.right-viewport.left)/880,(viewport.bottom-viewport.top)/540,1.7));
    try{return project(point);}finally{({yaw,pitch,zoom,pan,center,fitScale,viewport,base,stretchY}=saved);}
  }
  // A chosen star that would rest outside the free area is brought just inside it:
  // the camera pans the shortest way, never turns and never changes scale.
  function revealPending(){
    const n=nodes.find(item=>item.id===revealId);revealId=null;if(!n)return;
    const p=projectSettled(n.target),area=targetViewport,mx=Math.min(96,(area.right-area.left)*.18),my=Math.min(72,(area.bottom-area.top)*.18);
    const dx=p.x<area.left+mx?area.left+mx-p.x:p.x>area.right-mx?area.right-mx-p.x:0,dy=p.y<area.top+my?area.top+my-p.y:p.y>area.bottom-my?area.bottom-my-p.y:0;
    if(dx||dy){tpan={x:tpan.x+dx,y:tpan.y+dy};kick();}
  }
  // A chosen star's neighbours are brought into the free area with it, so that every name of its neighbourhood can show:
  // the camera pans the shortest way and never turns; it draws back when the neighbourhood is wider than the area and
  // closer when its names would crowd.
  function revealNeighbourhood(){
    const pending=neighbourhoodPending;neighbourhoodPending=null;if(measured||!pending)return;
    if(Array.isArray(pending)){revealSet(new Set(pending));return;}
    // A chosen link brings its two stars in, as a chosen star brings its neighbours.
    const link=pending.edge?edges.find(e=>e.id===pending.edge):null;if(pending.edge&&!link)return;
    const id=link?null:pending,ids=new Set(link?[link.from,link.to]:[id]);
    if(!link)for(const e of edges)if(!e.muted&&(e.from===id||e.to===id)){ids.add(e.from);ids.add(e.to);}
    const points=nodes.filter(n=>ids.has(n.id)).map(n=>projectSettled(n.target));if(points.length<2)return;
    const area=targetViewport,mx=Math.min(110,(area.right-area.left)*.16),my=Math.min(80,(area.bottom-area.top)*.16);
    const cx=(area.left+area.right)/2,cy=(area.top+area.bottom)/2;
    const extent=list=>({left:Math.min(...list.map(p=>p.x)),right:Math.max(...list.map(p=>p.x)),top:Math.min(...list.map(p=>p.y)),bottom:Math.max(...list.map(p=>p.y))});
    let span=extent(points);
    const roomX=Math.max(40,area.right-area.left-2*mx),roomY=Math.max(40,area.bottom-area.top-2*my);
    if(closeIn){
      // The neighbourhood comes to the middle of the free area and nearer, until it fills about three quarters of it,
      // never further than the whole view and never more than two and a half times nearer at once.
      // A chosen link comes near enough to read as a line between its two stars, about two hundred points long, and may
      // come up to six times nearer at once to get there.
      const capacity=Math.min(roomX/Math.max(1,span.right-span.left),roomY/Math.max(1,span.bottom-span.top)),reach=Math.hypot(span.right-span.left,span.bottom-span.top);
      // After zooming in, a link from the roots to the crown can exceed the
      // entire remaining height of the map beside the card. Keep both ends.
      const fill=capacity*.75,min=bonsai?Math.min(1,capacity):1;
      const factor=link?clamp(Math.min(fill,200/Math.max(1,reach)),min,6):clamp(fill,min,2.5);
      if(factor<1||factor>1.05){const before=tzoom;zoomTo(tzoom*factor);const ratio=tzoom/before;span=extent(points.map(p=>({x:cx+(p.x-cx-tpan.x)*ratio+tpan.x,y:cy+(p.y-cy-tpan.y)*ratio+tpan.y})));}
      tpan={x:tpan.x+cx-(span.left+span.right)/2,y:tpan.y+cy-(span.top+span.bottom)/2};kick();return;
    }
    const back=Math.min(1,roomX/Math.max(1,span.right-span.left),roomY/Math.max(1,span.bottom-span.top));
    // A crowded neighbourhood is drawn closer, so that its names have room to stand apart: the room its names need is
    // set against the room around its stars, never past what the free area holds or twice the present zoom.
    const near=link?[link]:edges.filter(e=>!e.muted&&(e.from===id||e.to===id));
    const demand=nodes.filter(n=>ids.has(n.id)).reduce((sum,n)=>sum+(n.fullWidth??n.labelWidth??120)*(n.fullHeight??n.labelHeight??18),0)+near.reduce((sum,e)=>sum+(e.labelWidth??120)*(e.labelHeight??30),0);
    const around=(span.right-span.left+120)*(span.bottom-span.top+120);
    const reach=Math.hypot(span.right-span.left,span.bottom-span.top);
    const grow=back<1?1:Math.min(Math.max(Math.sqrt(demand*2.4/Math.max(1,around)),link?200/Math.max(1,reach):0),roomX/Math.max(1,span.right-span.left),roomY/Math.max(1,span.bottom-span.top),link?4:2);
    const factor=back<1?back:grow>1.15?grow:1;
    if(factor!==1){
      const before=tzoom;zoomTo(tzoom*factor);const ratio=tzoom/before;
      span=extent(points.map(p=>({x:cx+(p.x-cx-tpan.x)*ratio+tpan.x,y:cy+(p.y-cy-tpan.y)*ratio+tpan.y})));
    }
    const shift=(low,high,from,to)=>high-low>to-from?(from+to)/2-(low+high)/2:low<from?from-low:high>to?to-high:0;
    const dx=shift(span.left,span.right,area.left+mx,area.right-mx),dy=shift(span.top,span.bottom,area.top+my,area.bottom-my);
    if(dx||dy){tpan={x:tpan.x+dx,y:tpan.y+dy};kick();}
  }
  // An aspect's stars are fitted to the free area, in or out, with room for the names that stand outside them: a star
  // named on its outer side at either end of the rows widens that side by its name. The whole is centred in the area.
  function revealSet(ids){
    measure();
    const points=nodes.filter(n=>ids.has(n.id)).map(n=>({n,p:projectSettled(n.target)}));if(points.length<2)return;
    const area=targetViewport,pad=24,my=Math.min(56,(area.bottom-area.top)*.12);
    const xs=points.map(({p})=>p.x),ys=points.map(({p})=>p.y),left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
    const name=n=>n.quiet?0:(n.fullWidth??n.labelWidth??120)+22,centred=n=>n.labelSide==='above'||n.labelSide==='below';
    // A name beside a star at an edge of the set reaches past it; a name above or below reaches half its width each way.
    const overLeft=Math.max(0,...points.filter(({n,p})=>p.x-left<4&&(n.labelSide==='left'||centred(n))).map(({n})=>centred(n)?name(n)/2:name(n)));
    const overRight=Math.max(0,...points.filter(({n,p})=>right-p.x<4&&(n.labelSide==='right'||centred(n))).map(({n})=>centred(n)?name(n)/2:name(n)));
    const roomX=Math.max(40,area.right-area.left-2*pad-overLeft-overRight),roomY=Math.max(40,area.bottom-area.top-2*my);
    // An aspect is laid out in units meant to be read as pixels: the view comes no nearer than that natural size.
    const probe=points[0].n.target,near0=projectSettled(probe),near1=projectSettled([probe[0]+100,probe[1],probe[2]]),natural=100/Math.max(1,Math.hypot(near1.x-near0.x,near1.y-near0.y));
    const before=tzoom;zoomTo(tzoom*Math.min(roomX/Math.max(1,right-left),roomY/Math.max(1,bottom-top),natural),MAX_FRAME_ZOOM);const ratio=tzoom/before;
    const cx=(area.left+area.right)/2,cy=(area.top+area.bottom)/2,at=(v,c,shift)=>c+(v-c-shift)*ratio+shift;
    const l=at(left,cx,tpan.x)-overLeft,r=at(right,cx,tpan.x)+overRight,t=at(top,cy,tpan.y),b=at(bottom,cy,tpan.y);
    tpan={x:tpan.x+(cx-(l+r)/2),y:tpan.y+(cy-(t+b)/2)};kick();
  }
  // A turning space can be drawn close enough to open a crowded part, or far enough to see it whole.
  // A framing may come nearer than the reader's own zoom goes (`max`); from there the reader's zoom only moves back.
  // How near the reader may come; a space laid out whole (the tree) lets the reader come much nearer than a map.
  let zoomCeiling=4;
  const zoomTo=(value,max=zoomCeiling)=>{tzoom=measured?clamp(value,1,measured.axes==='xy'?8:4):clamp(value,.5,Math.max(max,Math.min(tzoom,MAX_FRAME_ZOOM)));viewKick();};
  function zoomAround(factor,point){
    const before=tzoom;
    zoomTo(before*factor);
    if(!point||before===tzoom)return;
    const x=point.x-(targetViewport.left+targetViewport.right)/2,y=point.y-(targetViewport.top+targetViewport.bottom)/2;
    const ratio=tzoom/before;
    tpan={x:x-(x-tpan.x)*ratio,y:measured?.axes==='x'?0:y-(y-tpan.y)*ratio};
  }
  const wheel=e=>{
    e.preventDefault();const c=steer();
    // Keep the star (or the moment on a measured scale) under the pointer.
    zoomAround(Math.exp(-e.deltaY*.0012*(c.zoomSpeed??1)*(c.invertZoom?-1:1)),measured||bonsai?pointer(e):null);
  };
  // The wheel zooms over the sky and over what lies on it: stars, link labels and a scale's names.
  for(const target of [canvas,layer,edgeLayer,clusterLayer])target.addEventListener('wheel',wheel,{passive:false});
  // The canvas's place on the page is read once per layout, not per pointer event: reading it after the names have
  // moved forces the browser to lay out the whole page in the middle of a drag (measured: ~38 ms per 2 s turn).
  const forgetCanvasRect=()=>{canvasRect=null;};addEventListener('scroll',forgetCanvasRect,{capture:true,passive:true});
  const pointer=e=>{const rect=canvasRect??=canvas.getBoundingClientRect();return{x:e.clientX-rect.left,y:e.clientY-rect.top};};
  // One drag from where it began: a measured layout and Shift (or the pan button) move the view, the rest turns it.
  function dragBy(state,dx,dy){
    introPending=false;introUntil=0;
    if(measured||state.forcePan||(rotate?state.shift:!state.shift)){tpan={x:state.pan.x+dx,y:measured?.axes==='x'?0:state.pan.y+dy};viewKick();return;}
    const c=steer(),turn=.0025*(c.turnSpeed??1)*(c.invertTurn?-1:1);
    state.turnFrom??={yaw,pitch};
    const nextYaw=state.turnFrom.yaw+dx*turn,nextPitch=clamp(state.turnFrom.pitch+dy*turn,...PITCH);
    if(inertia&&c.inertia!==false&&!reduced.matches){
      const now=performance.now();
      if(lastTurn&&now>lastTurn.t){const dt=(now-lastTurn.t)/1000,vy=(nextYaw-lastTurn.yaw)/dt,vp=(nextPitch-lastTurn.pitch)/dt,limit=v=>clamp(v,-3,3);velocity={yaw:limit(velocity?velocity.yaw*.35+vy*.65:vy),pitch:limit(velocity?velocity.pitch*.35+vp*.65:vp),t:now};}
      lastTurn={t:now,yaw:nextYaw,pitch:nextPitch};
    }
    tyaw=nextYaw;tpitch=nextPitch;directTurn=true;viewKick();
  }
  // A turn let go while still moving coasts; one that had already stopped stays.
  function letGo(){if(!(inertia&&steer().inertia!==false&&velocity&&performance.now()-velocity.t<90))velocity=null;lastTurn=null;}
  // Two fingers move and pinch the view wherever they land, on the sky or on its stars; the turn belongs to one finger.
  const touches=new Map(),presses=new Set();let gesture=null,touchHeld=false;
  const touchPair=()=>{const [a,b]=[...touches.values()];return {distance:Math.max(1,Math.hypot(b.x-a.x,b.y-a.y)),mid:{x:(a.x+b.x)/2,y:(a.y+b.y)/2}};};
  // While two fingers pinch, or the one left after a pinch is still down, no single-finger gesture starts or goes on.
  const pinching=e=>e.pointerType==='touch'&&(!!gesture||touchHeld);
  // Only fingers on the sky itself, its stars and its names pinch; a finger on a panel belongs to the panel.
  const onSky=e=>e.target===canvas||layer.contains(e.target)||edgeLayer.contains(e.target)||clusterLayer.contains(e.target);
  // A pinch keeps the point between the fingers under them: it zooms about it and follows it.
  const startPinch=()=>{gesture={...touchPair(),zoom:tzoom,pan:{...tpan},rect:canvas.getBoundingClientRect()};};
  const applyPinch=()=>{
    const pair=touchPair(),before=gesture.zoom;zoomTo(before*pair.distance/gesture.distance);
    const ratio=tzoom/before,r=gesture.rect,cx=(targetViewport.left+targetViewport.right)/2,cy=(targetViewport.top+targetViewport.bottom)/2;
    const from={x:gesture.mid.x-r.left-cx,y:gesture.mid.y-r.top-cy},to={x:pair.mid.x-r.left-cx,y:pair.mid.y-r.top-cy};
    tpan={x:to.x-(from.x-gesture.pan.x)*ratio,y:measured?.axes==='x'?0:to.y-(from.y-gesture.pan.y)*ratio};viewKick();
  };
  if(touch){
    root.addEventListener('pointerdown',e=>{
      if(e.pointerType!=='touch')return;
      // A new touch forgets fingers whose lifting was never heard.
      if(e.isPrimary){touches.clear();gesture=null;touchHeld=false;}
      if(!onSky(e))return;
      touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(touches.size<2)return;
      if(!gesture){
        // A pinch takes over from what one finger began: a turn goes back to where it started, a picked-up star stays put.
        if(drag){tyaw=drag.yaw;tpitch=drag.pitch;tpan={...drag.pan};drag=null;canvas.classList.remove('dragging');}
        for(const cancel of [...presses])cancel();
        velocity=null;introUntil=0;touchHeld=true;
      }
      // A finger more starts the pinch again from where the fingers are, so nothing jumps.
      startPinch();
    },{capture:true});
    root.addEventListener('pointermove',e=>{
      if(e.pointerType!=='touch'||!touches.has(e.pointerId))return;
      touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(gesture&&touches.size>=2)applyPinch();
    },{capture:true});
    const lift=e=>{if(e.pointerType==='touch'&&touches.delete(e.pointerId)){if(touches.size<2)gesture=null;else if(gesture)startPinch();if(!touches.size)touchHeld=false;}};
    root.addEventListener('pointerup',lift,{capture:true});root.addEventListener('pointercancel',lift,{capture:true});
  }
  canvas.addEventListener('pointerdown',e=>{
    if(pinching(e))return;
    const panButton=secondaryPan&&(e.button===1||e.button===2);
    if(e.button!==0&&!panButton)return;
    if(panButton)e.preventDefault();
    revealId=null;velocity=null;lastTurn=null;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:tyaw,pitch:tpitch,pan:{...tpan},shift:e.shiftKey,forcePan:panButton,moved:false};canvas.setPointerCapture(e.pointerId);canvas.classList.add('dragging');
  });
  if(secondaryPan)canvas.addEventListener('contextmenu',e=>e.preventDefault());
  // With a fine pointer the star whose centre lies nearest the pointer is the one it reaches: among close stars, and
  // under another star's name, the pointer takes the star it is over.
  const finePointer=matchMedia('(pointer: fine)');let aimed=null;
  const aim=id=>{if(id===aimed)return;const before=byId.get(aimed);if(before)delete before.el.dataset.aim;aimed=id;const next=byId.get(id);if(next)next.el.dataset.aim='true';root.dataset.aiming=String(!!next);};
  root.addEventListener('pointermove',e=>{
    if(!finePointer.matches||e.pointerType==='touch'||drag)return;
    const p=pointer(e),best=nearestStar(p.x,p.y,mouseReach);
    aim(best);
    if(bonsai&&byId.get(best)?.stale&&hover!==best){hover=best;kick();}
  },{passive:true,capture:true});
  root.addEventListener('pointerleave',()=>aim(null));
  // One press has one destination. Resolve it before a hover frame moves
  // the buttons, then commit only after the pointer lifts without a drag.
  // This also covers a press that began on the canvas and ended over a star.
  const movedPastTap=e=>Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>=dragThreshold;
  root.addEventListener('pointerdown',e=>{
    tap=null;
    if(e.button!==0||pinching(e))return;
    const label=e.target.closest?.('.edge-label');
    if(e.target!==canvas&&!layer.contains(e.target)&&!edgeLayer.contains(label))return;
    const p=pointer(e);
    const target=label?{kind:'link',id:label.dataset.edge}:targetAt(p.x,p.y,e.target,e.pointerType==='touch');
    tap={pointer:e.pointerId,x:e.clientX,y:e.clientY,target};
    if(label&&e.isTrusted)label.setPointerCapture(e.pointerId);
  },{capture:true});
  root.addEventListener('pointermove',e=>{
    if(tap&&tap.pointer===e.pointerId&&movedPastTap(e))tap=null;
  },{capture:true,passive:true});
  const cancelTap=e=>{if(tap?.pointer===e.pointerId)tap=null;};
  root.addEventListener('pointercancel',cancelTap,{capture:true});
  root.addEventListener('lostpointercapture',cancelTap,{capture:true});
  root.addEventListener('pointerup',e=>{
    if(!tap||e.pointerId!==tap.pointer)return;
    const {kind,id}=tap.target,activate=!movedPastTap(e)&&e.button===0;
    tap=null;
    if(!activate||disposed)return;
    if(kind==='star'){if(byId.has(id))onSelect(id);}
    else if(kind==='link'){if(edges.some(edge=>edge.id===id))onEdgeSelect(id);}
    else if(kind==='dot'){if(dots.some(dot=>dot.id===id))onSelect(id);}
    else onBackground?.();
  });
  canvas.addEventListener('pointermove',e=>{
    if(pinching(e))return;
    if(!drag){
      const p=pointer(e),id=hitEdge(p.x,p.y),at=id?-1:nearestDot(p.x,p.y,e.pointerType==='touch'?16:8);
      if(hoverEdge!==id){hoverEdge=id;onEdgeHover?.(id);kick();}
      if(hoverDot!==at){hoverDot=at;kick();}
      canvas.style.cursor=id||at>=0?'pointer':'';return;
    }
    if(e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)<dragThreshold&&!drag.moved)return;drag.moved=true;hoverEdge=null;hoverDot=-1;dragBy(drag,dx,dy);
  });
  const release=e=>{
    if(!drag||e.pointerId!==drag.id)return;
    drag=null;canvas.classList.remove('dragging');letGo();kick();
  };canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);canvas.addEventListener('lostpointercapture',release);
  canvas.addEventListener('pointerleave',()=>{if(!drag){if(hoverEdge)onEdgeHover?.(null);hoverEdge=null;hoverDot=-1;canvas.style.cursor='';kick();}});
  const visibility=()=>{last=0;if(document.hidden){cancelAnimationFrame(raf);raf=0}else kick()};document.addEventListener('visibilitychange',visibility);
  const touched=()=>{const resting=performance.now()-touchedAt>=AMBIENT_REST;touchedAt=performance.now();if(resting&&playing)schedule();};
  const TOUCHES=['pointermove','pointerdown','keydown','wheel','focus'];for(const type of TOUCHES)window.addEventListener(type,touched,{capture:true,passive:true});

  canvas.addEventListener('sophia-renderer-restored',kick);
  const ro=new ResizeObserver(requestResize);ro.observe(root);addEventListener('tos-sky-obstacles',requestResize);paintNebula();requestResize();
  // Labels are measured in their type; once the page's fonts are ready they are measured again.
  const fontsLoaded=()=>{if(!disposed){fontRevision++;measureLabels=true;kick();}};
  document.fonts?.ready?.then(fontsLoaded);
  document.fonts?.addEventListener('loadingdone',fontsLoaded);
  return {
    update:refresh,
    setCloseIn(on){closeIn=!!on;},
    setZoomCeiling(value){if(Number.isFinite(value)&&value>=1)zoomCeiling=value;},
    setInk(value){const next=clamp(Number(value)||1,1,2.5);if(next!==ink){ink=next;choosePaper();kick();}},
    capturePose(){return validateSkyPose({v:1,yaw:tyaw,pitch:tpitch,zoom:tzoom,pan:[tpan.x,tpan.y],center:[...targetCenter],fit:targetFit});},
    restorePose(value,{ease=false}={}){const pose=validateSkyPose(value);
      if(ease){
        revealId=neighbourhoodPending=velocity=null;introUntil=0;
        tyaw=nearestTurn(pose.yaw,yaw);tpitch=pose.pitch;tzoom=pose.zoom;
        tpan={x:pose.pan[0],y:pose.pan[1]};targetCenter=[...pose.center];targetFit=pose.fit;
        fittedFor='';kick();return;
      }
      yaw=tyaw=pose.yaw;pitch=tpitch=pose.pitch;zoom=tzoom=pose.zoom;
      pan={x:pose.pan[0],y:pose.pan[1]};tpan={...pan};center=[...pose.center];targetCenter=[...pose.center];fitScale=targetFit=pose.fit;
      // A pose restored before any framing turns about its own fit.
      if(!frontFit)frontFit=pose.fit;fittedFor='';kick();},
    select(id,{frame=id!==selectedId,reveal=true}={}){
      rememberOverview(id);selectedId=id;updateThreads();
      if(frame&&reveal&&id)neighbourhoodPending=id;
      if(!id&&typeof neighbourhoodPending==='string')neighbourhoodPending=null;
      kick();
    },
    selectEdge(id){rememberOverview(id);const changed=id!==selectedEdgeId;if(changed)groundStars=null;selectedEdgeId=id;if(changed&&id){neighbourhoodPending={edge:id};edgeChosenAt=performance.now();}kick()},
    showGround(edge,ids){if(edge!==selectedEdgeId)return;groundStars=ids.length?{edge,ids:new Set(ids)}:null;kick();},
    // Point from a reading card without moving the camera or choosing a new subject.
    // An exact edge takes precedence over other links between the same two stars.
    previewCard(edge,star){
      if(hoverEdge===edge&&hover===star)return;
      hoverEdge=edge;hover=star;kick();
    },
    link(id){linkFrom=id;kick()},
    zoomBy(factor){
      if(!Number.isFinite(factor)||factor<=0)return;
      // Buttons and keys have no pointer on the map. Keep a selected star
      // in place across repeated presses, including during the camera ease.
      const star=bonsai&&selectedId&&nodes.find(n=>n.id===selectedId);
      const at=star&&projectSettled(star.target);
      zoomAround(factor,at&&inViewport(targetViewport,at)?at:null);
    },
    frame({fill=false,x=null,y=null,plane=false,resume=false}={}){
      if(fill)resize();tstretchY=1;measured=null;
      if(nodes.length){
        const points=(aspectIds&&nodes.some(n=>aspectIds.has(n.id))?nodes.filter(n=>aspectIds.has(n.id)):[...nodes,...dots]).map(n=>n.target),min=[0,1,2].map(i=>Math.min(...points.map(p=>p[i]))),max=[0,1,2].map(i=>Math.max(...points.map(p=>p[i])));
        if(Array.isArray(x)&&x.length===2&&x.every(Number.isFinite)){min[0]=Math.min(min[0],x[0]);max[0]=Math.max(max[0],x[1]);}
        if(Array.isArray(y)&&y.length===2&&y.every(Number.isFinite)){min[1]=Math.min(min[1],y[0]);max[1]=Math.max(max[1],y[1]);}
        targetCenter=min.map((v,i)=>(v+max[i])/2);
        const vw=targetViewport.right-targetViewport.left,vh=targetViewport.bottom-targetViewport.top,b=Math.max(.1,Math.min(vw/880,vh/540,1.7)),sx=clamp((vw/vh)/(880/540),1,2.1);
        const dx=Math.max(1,max[0]-min[0]),dy=Math.max(1,max[1]-min[1]);
        if(fill&&plane){
          // A plane keeps one unit on both axes: the whole extent fits the free area without stretching.
          targetFit=Math.min(.92*vw/(dx*b),.88*vh/(dy*b));measured={axes:'xy',x:[min[0],max[0]],y:[min[1],max[1]]};
        }else if(fill){
          // A scale fills its free area: the width holds the scale, its rows share the height.
          targetFit=Math.min(1.6,.94*vw/(dx*b*sx));tstretchY=clamp(.86*vh/(dy*targetFit*b),.5,6);targetFit=Math.min(targetFit,.86*vh/(dy*b*tstretchY));measured={axes:'x',x:[min[0],max[0]]};
        }else targetFit=Math.min(1.6,810/Math.max(510,max[0]-min[0]),455/Math.max(285,max[1]-min[1]),900/Math.max(560,max[2]-min[2]));
        // A space that turns keeps this as its front fit and is fitted again for each pose it is turned to.
        frontFit=measured?0:targetFit;fittedFor='';
      }
      // A measured layout is seen straight on, so the view's tilt does not bend its measure; a space rests in its own pose.
      velocity=null;tyaw=nearestTurn(measured?0:restYaw,tyaw);tpitch=measured?0:restPitch;tzoom=1;tpan={x:0,y:0};
      if(bonsai&&resume&&overview){
        introDone=true;introPending=false;introUntil=0;
        tyaw=nearestTurn(overview.yaw,yaw);tpitch=overview.pitch;
        if(w===overview.w&&h===overview.h){tzoom=overview.zoom;tpan=overview.pan;}
        revealId=null;neighbourhoodPending=null;
      }
      overview=null;
      const introNow=intro===true&&!measured&&!introDone&&!reduced.matches;
      // The first framing is where the view begins, unless the space is to turn into it; later framings ease there.
      if(!framedOnce){framedOnce=true;if(rest&&!introNow){yaw=tyaw;pitch=tpitch;}}
      if(introNow){introDone=true;introPending=true;}
      requestResize()},
    /** Turn the view by a step, as a drag would; a measured layout does not turn. */
    turnBy(dyaw=0,dpitch=0){if(measured)return;velocity=null;introUntil=0;turnShownUntil=performance.now()+900;tyaw+=dyaw;tpitch=clamp(tpitch+dpitch,...PITCH);kick();},
    /** Face the space straight on, so that rows read level; a measured layout already does. */
    faceFront(){if(measured)return;velocity=null;introUntil=0;tyaw=nearestTurn(0,tyaw);tpitch=0;kick();},
    /** Bring the view back to its resting pose, the shorter way round. */
    // Turn the space about its vertical axis so that the given turn faces the reader; the tilt stays, unless given.
    turnTo(yawTo,pitchTo=null){if(measured)return;velocity=null;introUntil=0;turnShownUntil=performance.now()+900;if(Number.isFinite(yawTo))tyaw=nearestTurn(yawTo,tyaw);if(Number.isFinite(pitchTo))tpitch=clamp(pitchTo,...PITCH);kick();},
    setRest(yawTo=null,pitchTo=null){restYaw=Number.isFinite(yawTo)?yawTo:baseRestYaw;restPitch=Number.isFinite(pitchTo)?pitchTo:baseRestPitch;},
    turnToRest(){if(measured)return;velocity=null;introUntil=0;turnShownUntil=performance.now()+900;tyaw=nearestTurn(restYaw,tyaw);tpitch=restPitch;kick();},
    pose(){return {yaw,pitch,targetYaw:tyaw,targetPitch:tpitch,restYaw,restPitch,measured:!!measured};},
    /** The camera's numbers now and where it is heading, with the projection's constants: the screen is projectPoint(frame, world). */
    camera(){return {now:cameraNumbers(false),target:cameraNumbers(true),rest:{yaw:restYaw,pitch:restPitch},measured:measured?{axes:measured.axes}:null,moving:!!(drag||velocity)||Math.abs(yaw-tyaw)+Math.abs(pitch-tpitch)+Math.abs(zoom-tzoom)+Math.abs(pan.x-tpan.x)+Math.abs(pan.y-tpan.y)>.005,frame:frameSeq,steer:steerNow()};},
    /** Where the given world points (or stars by id) would be drawn under a camera: the settled one, or a pose given in its place. */
    predict({pose=null,ids=null,points=null}={}){
      const rest=cameraNumbers(true),turned=pose&&(Number.isFinite(pose.yaw)||Number.isFinite(pose.pitch));
      // A turn reframes the space (turnFit): the predicted pose takes the fit that turn would take.
      const fit=Number.isFinite(pose?.fit)?pose.fit:turned&&!measured&&frontFit&&nodes.length?fitFor(Number.isFinite(pose.yaw)?pose.yaw:rest.yaw,clamp(Number.isFinite(pose.pitch)?pose.pitch:rest.pitch,...PITCH)):rest.fit;
      const frame=cameraFrame({...rest,...(pose??{}),fit,axes:measured?.axes??''});
      const stars=(Array.isArray(ids)?ids.map(id=>nodes.find(n=>n.id===id)??dots.find(dot=>dot.id===id)).filter(Boolean):nodes).map(n=>{const p=projectPoint(frame,n.target);return {id:n.id,x:round(p.x,1),y:round(p.y,1),z:round(p.z,1),d:round(p.d,3),inView:inViewport(frame.viewport,p)};});
      return {camera:{yaw:frame.yaw,pitch:frame.pitch,zoom:frame.zoom,pan:frame.pan,center:frame.center,fit:frame.fit},stars,points:(points??[]).map(point=>{const p=projectPoint(frame,point);return {world:point,x:round(p.x,1),y:round(p.y,1),z:round(p.z,1),d:round(p.d,3)};})};
    },
    /** The world point under a screen point at a camera depth (the inverse of the projection). */
    unproject(point,depth=0){return unprojectPoint(currentFrame(),point,depth).map(v=>round(v,3));},
    /**
     * The scene as drawn in the last frame: every star with its world place, screen place, camera depth (larger is
     * nearer), perspective factor, whether it is shown, in the free area, and what a pointer at its centre would reach.
     */
    scene({reach=true,labels=true,links=true}={}){
      const begun=performance.now(),cost={reach:0,labels:0},origin=root.getBoundingClientRect(),frame=currentFrame(),covers=reach?coverBoxes():null,aims=reach?aimGrid():null,dotAims=reach&&dots.length?dotGrid():null;
      const stars=nodes.map(n=>{
        const at=n.screen??project(n.p),shown=!n.el.hidden&&!n.outside;
        const star={id:n.id,label:(n.el.getAttribute('aria-label')||n.label?.textContent||'').trim(),kind:n.kind??null,world:n.p.map(v=>round(v,2)),x:round(at.x,1),y:round(at.y,1),z:round(at.z??0,1),d:round(at.d??1,3),r:round(starRadius(n),1),shown,inView:inViewport(frame.viewport,at),dim:!!n.dimmed,major:!!n.major,selected:n.id===selectedId};
        let t=performance.now();
        if(labels&&n.labelShown){const box=boxOf(n.label);if(box)star.labelBox=box;}
        cost.labels+=performance.now()-t;t=performance.now();
        if(reach&&shown&&star.inView)star.reach=reachAt(at.x,at.y,n.id,covers,aims,dotAims);
        cost.reach+=performance.now()-t;
        return star;
      });
      // The dots a view draws (members shown as points on Population) are in the scene too, as small stars marked dot:
      // a reader sees and clicks them, and a click gives the dot a star.
      dots.forEach((dot,i)=>{
        const at={x:dotX[i],y:dotY[i]},p=project(dot.p),shown=!!dotShown[i];
        const item={id:dot.id,label:dot.title,kind:'dot',dot:true,world:dot.p.map(v=>round(v,2)),x:round(at.x,1),y:round(at.y,1),z:round(p.z??0,1),d:round(p.d??1,3),r:1.5,shown,inView:shown&&inViewport(frame.viewport,at),dim:false,major:false,selected:dot.id===selectedId};
        const t=performance.now();if(reach&&item.inView)item.reach=reachAt(at.x,at.y,dot.id,covers,aims,dotAims);cost.reach+=performance.now()-t;
        stars.push(item);
      });
      // Front to back: the nearer a star is drawn, the earlier it comes; stars at one depth keep their drawing order.
      // A link is shown when the last frame drew any of it, even with a star beyond the free area (a clipped measured link).
      const drawnLinks=new Set(edgeHits.map(hit=>hit.id));
      const order=[...stars].sort((a,b)=>b.z-a.z).map(star=>star.id);
      const byId=new Map(stars.map(star=>[star.id,star]));
      return {frame:frameSeq,size:{width:round(origin.width,1),height:round(origin.height,1)},origin:{x:round(origin.left,1),y:round(origin.top,1)},camera:cameraNumbers(false),selected:selectedId,selectedLink:selectedEdgeId,
        stars,order,links:links?edges.map(e=>{return {id:e.id,from:e.from,to:e.to,kind:e.kind,shown:drawnLinks.has(e.id),label:e.el.hidden?null:(e.el.getAttribute('aria-label')||'').slice(0,160),labelBox:boxOf(e.el)};}):[],
        clusters:clusters.map(c=>({id:c.id,title:c.title.textContent,box:boxOf(c.el)})).filter(c=>c.box),cost:{all:round(performance.now()-begun),reach:round(cost.reach),labels:round(cost.labels)}};
    },
    /**
     * How fast this device draws the space now, from running averages the frame keeps: the gap between frames while
     * the view moves and at rest, a frame's script time, the cost of a full frame, the pace the sky chose and its renderer.
     */
    performance(){
      const nav=globalThis.navigator??{};
      return {renderer,software:softwareRenderer,fps:round(1000/Math.max(1,perf.fullGap),1),ambientFps:round(1000/Math.max(1,perf.gap),1),frameMs:round(perf.fullGap,2),drawMs:round(perf.draw,2),fullFrameMs:round(motionCost,2),
        cap:round(1000/(softwareRenderer?1000/28:MOTION_FRAMES[pace]),0),frames:frameCount,playing,dpr:round(dpr,2),cores:nav.hardwareConcurrency??null,memoryGb:nav.deviceMemory??null,reducedMotion:reduced.matches};
    },
    /** Hear each time the space comes to rest after moving; returns a function that stops listening. */
    onRest(listener){restListeners.add(listener);return ()=>restListeners.delete(listener);},
    /** What a pointer at a screen point (sky coordinates) would reach. */
    /** What a click (or, with touch, a tap) at a point in the space would reach. */
    reach(x,y,{touch=false}={}){return reachAt(x,y,null,null,null,null,touch);},
    /** Resolves once the camera and layout rest (true), or after the time limit (false). */
    settled(timeout=4000){return new Promise(resolve=>{const timer=setTimeout(()=>{waiters=waiters.filter(item=>item!==done);resolve(false);},timeout);const done=value=>{clearTimeout(timer);resolve(value);};waiters.push(done);kick();});},
    /** Turn, tilt, zoom and pan to a pose at once, easing there as a hand would; a measured layout only zooms and pans. */
    lookAt({yaw:y=null,pitch:p=null,zoom:z=null,pan:pn=null}={}){velocity=null;introUntil=0;turnShownUntil=performance.now()+900;if(!measured){if(Number.isFinite(y))tyaw=nearestTurn(y,tyaw);if(Number.isFinite(p))tpitch=clamp(p,...PITCH);}if(Number.isFinite(z))zoomTo(z);if(pn&&Number.isFinite(pn.x)&&Number.isFinite(pn.y))tpan={x:pn.x,y:measured?.axes==='x'?0:pn.y};kick();},
    focus(id){const n=nodes.find(n=>n.id===id);if(!n)return;targetCenter=[...n.target];tzoom=1.3;tpan={x:0,y:0};kick();},
    reveal(id){revealId=id??null;kick();},
    /** Bring a set of stars into the free area together, drawing back or closer as the neighbourhood is. */
    revealAll(ids){if(Array.isArray(ids)&&ids.length>1){neighbourhoodPending=[...ids];kick();}},
    /** Light a way through the given stars, in order (null puts it out). */
    light(ids){lit=Array.isArray(ids)&&ids.length>1?[...ids]:null;kick();},
    /** Light the stars a lens would show and let the rest wait (null lights them all again). */
    preview(ids){previewIds=ids instanceof Set?ids:null;kick();},
    refresh:requestResize,
    setCovered(value){value=!!value;if(value===covered)return;covered=value;if(covered){cancelAnimationFrame(raf);raf=0;}else{last=0;kick();}},
    motion(value){playing=value;kick()},
    moving(){return playing;},
    dispose(){disposed=true;cancelAnimationFrame(raf);ro.disconnect();removeEventListener('tos-sky-obstacles',requestResize);removeEventListener('scroll',forgetCanvasRect,{capture:true});document.removeEventListener('visibilitychange',visibility);for(const type of TOUCHES)window.removeEventListener(type,touched,{capture:true});document.fonts?.removeEventListener('loadingdone',fontsLoaded);for(const target of [canvas,layer,edgeLayer,clusterLayer])target.removeEventListener('wheel',wheel);canvas.removeEventListener('sophia-renderer-restored',kick);nodes.forEach(n=>n.el.remove());edges.forEach(e=>e.el.remove());clusters.forEach(c=>c.el.remove());planes.forEach(plane=>plane.el.remove());threads.forEach(thread=>thread.el.remove());ctx.dispose?.()}
  };
}
