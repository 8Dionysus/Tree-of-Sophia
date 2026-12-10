// The agent's eyes and body in the stand's space (TOS-D-0092).
//
// Eyes: sensors that run without a model. Each reads the sky's own numbers (sky.camera, sky.scene, sky.predict) and
// returns a ready, compact view: the stars in sight as typed rows, what is in focus and under the hand, what changed
// since a view the agent already holds, and the time each view took. A view of an unchanged frame is served from cache.
//
// Body: gestures computed from the same mathematics. To turn the space by an angle the hand drags by
// angle / turnPerPixel pixels; to zoom by a ratio it turns the wheel by ln(ratio) / (.0012 · zoomSpeed); to open a
// star it reaches the star's projected centre and clicks. The page receives a person's events and answers as to a person.

import deployment from '../../../profiles/deployment-profile.default.v1.json' with {type:'json'};
import {createAgentHand} from './agent-hand.mjs';
import {CONTROL_PREFS_KEY,DEFAULT_KEYS,keyLabel,normalizePrefs} from './control-prefs.mjs';

const STAR_COLUMNS=['id','label','kind','x','y','z','d','r','reach','flags','degree','weight'];
const round=(value,digits=1)=>Number.isFinite(value)?Number(value.toFixed(digits)):value;
const reachWord=reach=>!reach?'':reach.kind==='self'?'self':reach.kind==='star'?`star:${reach.id}`:reach.kind==='dot'?`dot:${reach.id}`:reach.kind==='link'?`link:${reach.id}`:reach.kind==='control'?`control:${reach.label||reach.tag}`:reach.kind;

/** The compact form of a scene: stars in sight as rows under named columns, nearest first, with the camera beside them. */
export function compactScene(scene,{all=false,limit=120,near=null}={}){
  let stars=scene.stars.filter(star=>all||(star.shown&&star.inView));
  const rank=new Map(scene.order.map((id,i)=>[id,i]));
  stars=near?stars.sort((a,b)=>Math.hypot(a.x-near.x,a.y-near.y)-Math.hypot(b.x-near.x,b.y-near.y)):stars.sort((a,b)=>rank.get(a.id)-rank.get(b.id));
  // How much a star stands out, for an agent choosing what to look at: a major star, a star whose name is drawn and a
  // star with many links weigh more (0..1). degree counts its links in the Tree.
  const degree=new Map();for(const link of scene.links??[])for(const end of [link.from,link.to])degree.set(end,(degree.get(end)??0)+1);
  const weightOf=star=>round((star.major?.45:0)+(star.labelBox?.25:0)+.3*Math.min(1,(degree.get(star.id)??0)/8),2);
  const rows=stars.slice(0,limit).map(star=>[star.id,star.label,star.kind,star.x,star.y,star.z,star.d,star.r,reachWord(star.reach),[star.selected&&'selected',star.dim&&'dim',star.major&&'major',star.labelBox&&'named',star.dot&&'dot'].filter(Boolean).join(','),degree.get(star.id)??0,weightOf(star)]);
  const c=scene.camera;
  return {frame:scene.frame,size:scene.size,origin:scene.origin,
    camera:{yaw:round(c.yaw,4),pitch:round(c.pitch,4),zoom:round(c.zoom,3),pan:[round(c.pan.x),round(c.pan.y)],center:c.center.map(v=>round(v,2)),fit:round(c.fit,4),viewport:c.viewport,base:round(c.base,4),stretch:[round(c.stretchX,4),round(c.stretchY,4)],axes:c.axes,focal:c.focal},
    selected:scene.selected,selectedLink:scene.selectedLink,
    counts:{stars:scene.stars.length,inSight:scene.stars.filter(star=>star.shown&&star.inView).length,rows:rows.length,links:scene.links.filter(link=>link.shown).length},
    columns:STAR_COLUMNS,rows,
    top:[...rows].sort((a,b)=>b[11]-a[11]).slice(0,8).map(row=>row[0]),
    links:scene.links.filter(link=>link.shown&&link.label).slice(0,limit).map(link=>[link.id,link.from,link.to,link.kind,link.label]),
    names:scene.clusters.map(cluster=>[cluster.id,cluster.title,cluster.box])};
}

/** What changed between two scenes: stars that came into sight or left it, moved on screen, came nearer or went deeper, and the camera's turn. */
export function sceneDiff(before,after,{moved=2}={}){
  const was=new Map(before.stars.map(star=>[star.id,star])),seen=star=>star&&star.shown&&star.inView;
  const entered=[],left=[],shifted=[];
  for(const star of after.stars){
    const old=was.get(star.id);
    if(seen(star)&&!seen(old))entered.push(star.id);
    else if(!seen(star)&&seen(old))left.push(star.id);
    else if(seen(star)&&Math.hypot(star.x-old.x,star.y-old.y)>=moved)shifted.push([star.id,round(star.x-old.x),round(star.y-old.y),round(star.z-old.z)]);
  }
  for(const [id,old] of was)if(seen(old)&&!after.stars.some(star=>star.id===id))left.push(id);
  const a=before.camera,b=after.camera;
  return {from:before.frame,to:after.frame,camera:{yaw:round(b.yaw-a.yaw,4),pitch:round(b.pitch-a.pitch,4),zoom:round(b.zoom/a.zoom,4),pan:[round(b.pan.x-a.pan.x),round(b.pan.y-a.pan.y)]},
    selected:before.selected!==after.selected?{from:before.selected,to:after.selected}:null,entered,left,moved:shifted};
}

/**
 * Eyes and a body for one stand. `sky()` returns the stand's sky (constructor/sky.mjs); `context(id)` may add what the
 * Tree says of a star (its kind and owner) to a focus view.
 */
// How many of its last looks the eyes keep for tos.space.changes: measured, in the deployment profile.
const SCENE_HISTORY=deployment.web.agent_scene_history;
// How often a gesture tries again before it gives up: measured, in the deployment profile.
const {agent_zoom_nearer_steps:NEARER_STEPS,agent_aim_corrections:AIM_CORRECTIONS,agent_turn_retries:TURN_RETRIES,agent_pan_strokes:PAN_STROKES,agent_quiet_rings:QUIET_RINGS}=deployment.web;

export function createSpaceAgent({sky,context=()=>null,doc=document,hand:handOptions={},watchRest=true,operator=null}={}){
  let hand=null,cached=null,kept=new Map(),stamp=0;
  const timings={};
  const timed=(name,work)=>{const begun=performance.now(),value=work(),ms=performance.now()-begun;const t=timings[name]??={runs:0,last:0,mean:0};t.runs++;t.last=round(ms,2);t.mean=round(t.mean+(ms-t.mean)/t.runs,2);return {value,ms:round(ms,2)};};
  const view=()=>{const s=sky();if(!s?.scene)throw new TypeError('The space is not open on this page');if(watchRest&&!stopWatch)watch();return s;};
  // The hand keeps the device's pace: on a device that draws slowly each gesture lasts long enough to be drawn.
  const body=()=>hand??=createAgentHand({doc,tempo:()=>{try{return sky()?.performance?.().frameMs??1000/60;}catch{return 1000/60;}},...handOptions});
  // The keys of the stand's actions on this device (control-prefs.mjs), with the fixed keys beside them: one registry
  // for the person's settings and the agent's hand.
  const STAND_KEYS={palette:'Open the action palette',layer:'Switch the presence layer',search:'Search this space',frame:'Frame the whole space',bench:'Open the workbench',expand:'Expand the open card',stars:'Bring the focus to the stars',nextLink:'Next link of the chosen star',previousLink:'Previous link of the chosen star'};
  const FIXED_KEYS=[['close','Escape',{},'Close the top layer (a reading, the bench, search, a comparison)'],['undo','KeyZ',{ctrl:true},'Undo a space action'],['redo','KeyZ',{ctrl:true,shift:true},'Redo a space action']];
  function keys(){
    let prefs;try{prefs=normalizePrefs(JSON.parse(globalThis.localStorage?.getItem(CONTROL_PREFS_KEY)??'null'));}catch{prefs=normalizePrefs(null);}
    // The palette's key works with Ctrl (⌘ on a Mac) only, as action-layer.mjs listens for it.
    const MODS={palette:{ctrl:true}};
    return [...Object.keys(DEFAULT_KEYS).map(action=>{const mods=MODS[action]??{};return {action,code:prefs.keys[action],label:[mods.ctrl&&'Ctrl',keyLabel(prefs.keys[action])].filter(Boolean).join('+'),mods,does:STAND_KEYS[action]??action};}),
      ...FIXED_KEYS.map(([action,code,mods,does])=>({action,code,label:[mods.ctrl&&'Ctrl',mods.shift&&'Shift',keyLabel(code)].filter(Boolean).join('+'),mods,does}))];
  }
  // A scene is read once per drawn frame: a second look at the same frame is the first one's.
  // A scene also holds what the page lays over the sky (who answers under each star, where the window is), so a layer
  // that opens or closes over a resting sky makes a new one: the page's changes of visibility are counted, and the
  // scene is read again when the count, the window or the frame moved on.
  let pageEpoch=0,pageWatch=null;
  function pageKey(){
    if(!pageWatch&&doc.defaultView?.MutationObserver){
      pageWatch=new doc.defaultView.MutationObserver(records=>{const own=hand?.element,mine=node=>!!own&&(own.contains(node)||!!node.classList?.contains('agent-hand-finger'));if(records.some(r=>!mine(r.target)))pageEpoch++;});
      pageWatch.observe(doc.body??doc.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','open','class','style','inert','aria-modal','aria-hidden']});
    }
    const win=doc.defaultView;return `${pageEpoch}:${win?.innerWidth}x${win?.innerHeight}:${win?.scrollX},${win?.scrollY}`;
  }
  function scene(){
    const s=view(),frame=s.camera().frame,page=pageKey();
    if(cached?.frame===frame&&cached.page===page)return {value:cached,ms:0,cached:true};
    const read=timed('scene',()=>s.scene());cached=read.value;cached.page=pageKey();
    // The last few scenes are kept so that a diff can be asked against a scene the agent already holds.
    const token=`s${++stamp}`;cached.token=token;kept.set(token,cached);if(kept.size>SCENE_HISTORY)kept.delete(kept.keys().next().value);
    return {...read,cached:false};
  }
  // The eyes keep watch on their own: each time the space comes to rest, the scene is read in the browser's idle time,
  // so that the agent's next look finds it ready.
  let stopWatch=null;
  function watch(){
    const s=sky();if(stopWatch||!s?.onRest)return;
    const idle=globalThis.requestIdleCallback??(work=>setTimeout(work,30));
    stopWatch=s.onRest(()=>idle(()=>{try{scene();timings.watch=(timings.watch??0)+1;}catch{}},{timeout:300}));
  }
  if(watchRest)watch();
  const client=(s,point)=>({x:s.origin.x+point.x,y:s.origin.y+point.y});
  // In the operator's soft mode the hand first puts away what is in the way of its gesture (operator-mode.mjs);
  // when anything went, the space is let settle, since a closed card gives the stars their room back.
  async function clear(around=null){
    if(operator?.mode()!=='soft')return null;
    const done=await operator.tidy({around});if(done.closed.length)await view().settled(2500);return done;
  }
  // A finger reaches by the page's touch rules (a name opens its own star), a mouse by its aim.
  const touching=()=>body().setInput()==='touch';
  const starPoint=id=>{const s=scene().value,star=s.stars.find(item=>item.id===id);if(!star)throw new TypeError('Unknown star');if(!star.shown||!star.inView)throw new TypeError('The star is out of sight; turn or zoom toward it first.');return {point:client(s,star),star};};
  // A quiet spot of sky from which a drag turns the space and touches nothing: the free area's middle first, then a widening ring.
  // `lead` is where a drag begins, relative to the spot: that point must be quiet sky too, or the press would take a
  // star or a name instead of the space. `skip` passes over spots already tried.
  function quietSpot({lead={x:0,y:0},skip=0,strict=false}={}){
    const s=view(),{viewport}=s.camera().now,mid={x:(viewport.left+viewport.right)/2,y:(viewport.top+viewport.bottom)/2};
    for(let ring=0;ring<QUIET_RINGS;ring++)for(let k=0;k<Math.max(1,ring*8);k++){
      const angle=k/Math.max(1,ring*8)*Math.PI*2,p={x:mid.x+Math.cos(angle)*ring*38,y:mid.y+Math.sin(angle)*ring*30};
      if(s.reach(p.x,p.y).kind==='sky'&&s.reach(p.x+lead.x,p.y+lead.y).kind==='sky'&&skip--<=0)return p;
    }
    // A wheel may turn over a star as well (it zooms all the same); a drag may not, so it gets no spot.
    return strict?null:mid;
  }

  const agent={
    /** The camera now and where it is heading, and the constants the projection uses. */
    camera(){return timed('camera',()=>view().camera()).value;},
    /** The stars in sight as compact rows, with the camera; `all` includes those out of sight, `near` orders by distance to a point. */
    look({all=false,limit=120,near=null}={}){const read=scene(),compact=timed('look',()=>compactScene(read.value,{all,limit,near}));return {...compact.value,moving:view().camera().moving,token:read.value.token,ms:round(read.ms+compact.ms,2),cost:read.value.cost,cached:read.cached};},
    /** What changed since a scene the agent holds (by its token): entered, left, moved stars and the camera's change. */
    changes(token){const before=kept.get(token);if(!before)throw new TypeError('That view is no longer kept; look again.');const read=scene(),diff=timed('changes',()=>sceneDiff(before,read.value));return {...diff.value,token:read.value.token,ms:round(read.ms+diff.ms,2)};},
    /** What is in focus: the chosen star, the star or control under the hand, and what the Tree says of each. */
    focus(){
      const read=scene(),s=read.value,where=hand?hand.where():null,pick=id=>{const star=s.stars.find(item=>item.id===id);return star?{id,label:star.label,x:star.x,y:star.y,z:star.z,tree:context(id)}:null;};
      return {selected:s.selected?pick(s.selected):null,selectedLink:s.selectedLink,hand:where?{...where,star:where.over?.kind==='star'?pick(where.over.id):null}:null,token:s.token};
    },
    /** Where stars or world points would be drawn under a camera pose, before any turn is made. */
    predict(input={}){return timed('predict',()=>view().predict(input)).value;},
    /** The world point under a screen point at a camera depth. */
    unproject(point,depth=0){return view().unproject(point,depth);},
    /** How long each sensor took, last and on average, in milliseconds. */
    timings(){return JSON.parse(JSON.stringify(timings));},
    /** Resolves once the space rests. */
    settled(timeout){return view().settled(timeout);},

    /**
     * How fast this device runs the space now: frames per second while it moves, a frame's cost, the pace the sky chose,
     * and what the eyes cost. All of it is read from running averages; nothing is measured anew.
     */
    performance(){
      const s=view(),p=s.performance?.()??{};
      const level=p.fps>=50?'fluent':p.fps>=28?'steady':p.fps>=18?'slow':'strained';
      return {...p,level,sensors:JSON.parse(JSON.stringify(timings)),handFrameMs:Math.round(Math.min(200,p.frameMs??16.7)*10)/10};
    },
    /** The keys of the stand's actions, as the person's settings give them. */
    keys,
    /** Press the key of a named action (from keys()), or a physical key by its code with modifiers. */
    async press({action=null,code=null,ctrl=false,shift=false,alt=false,meta=false}={}){
      let mods={ctrl,shift,alt,meta};
      if(action){const found=keys().find(item=>item.action===action);if(!found)throw new TypeError('Unknown action key');code=found.code;mods={...mods,...found.mods};}
      if(!code)throw new TypeError('Name an action or a key code');
      const done=await body().press(code,mods);await view().settled(1500);return done;
    },
    /** Pinch with two fingers about a star, a client point or the middle of the space: ratio 2 brings the space twice as near. */
    async pinch(ratio,{at=null}={}){
      if(operator?.mode()==='soft')await clear(typeof at==='string'?starPoint(at).point:at&&typeof at==='object'?at:null);
      const s=view(),c=s.camera(),shot=scene().value;let point=at&&typeof at==='object'?at:null;
      if(typeof at==='string'){const star=shot.stars.find(item=>item.id===at);if(star)point=client(shot,star);}
      point??=client(shot,quietSpot());
      await body().pinch(ratio,{center:point});await view().settled(3000);
      return {asked:ratio,zoom:{before:round(c.target.zoom,3),after:round(view().camera().target.zoom,3)}};
    },
    hand:body,
    /** Reach the hand to a star's centre as it is drawn now. */
    async pointAt(id){if(operator?.mode()==='soft')await clear(starPoint(id).point);const {point,star}=starPoint(id);return body().moveTo(point,{width:Math.max(8,star.r*2+6)});},
    /** Reach a star and click it, as a reader opens a star. */
    /**
     * Reach a star and click it, as a reader opens a star, and make sure the click lands on that star: where a
     * neighbour's centre is as near (a dense branch), the hand first brings the space nearer about the star; before
     * pressing it checks what is under it and corrects its aim; after the click it says whether the star opened.
     */
    async open(id){
      await view().settled(1500);
      if(operator?.mode()==='soft')await clear(starPoint(id).point);
      const s=view(),aimedAt=()=>{const shot=scene().value,star=shot.stars.find(item=>item.id===id);return star?{star,origin:shot.origin,reach:s.reach(star.x,star.y,{touch:touching()})}:null;};
      const ours=reach=>reach.kind==='self'||((reach.kind==='star'||reach.kind==='dot')&&reach.id===id);
      let aim=aimedAt(),nearer=0;
      // A star whose own centre answers for a neighbour cannot be clicked as it is drawn: zoom about it until it answers for itself.
      while(aim&&!ours(aim.reach)&&aim.reach.kind!=='control'&&nearer<NEARER_STEPS){nearer++;await agent.zoom(1.6,{at:id});aim=aimedAt();}
      const {point,star}=starPoint(id);
      await body().moveTo(point,{width:Math.max(8,star.r*2+6)});
      // Under the hand before the press: what a click here would open.
      const under=()=>{const at=body().where(),shot=scene().value;return s.reach(at.x-shot.origin.x,at.y-shot.origin.y,{touch:touching()});};
      let corrected=0;
      while(!ours(under())&&corrected<AIM_CORRECTIONS){corrected++;const again=starPoint(id);await body().moveTo(again.point,{width:Math.max(4,again.star.r)});}
      // Still another star, a dot or a control under the hand: no click, since it would open what was not asked.
      const left=under();if(!ours(left))return {...body().where(),selected:view().scene({reach:false,labels:false,links:false}).selected,opened:false,blocked:reachWord(left),nearer,corrected};
      const done=await body().click();await view().settled(2500);
      const selected=view().scene({reach:false,labels:false,links:false}).selected;
      // The space gathers the opened star toward its middle; the hand follows it there, as a person's eye and mouse do,
      // so what the page shows beside the pointer stands beside the star.
      try{const after=starPoint(id);if(Math.hypot(after.point.x-body().where().x,after.point.y-body().where().y)>12)await body().moveTo(after.point,{width:Math.max(10,after.star.r*2+6)});}catch{}
      return {...done,selected,opened:selected===id,nearer,corrected};
    },
    /** Reach a client point and click it. */
    async clickAt(point){await clear(point);await body().moveTo(point);return body().click();},
    /**
     * Turn the space by angles (radians) with a drag across quiet sky: the drag's length is the angle divided by the
     * turn a pixel makes, so the turn is known before the hand moves.
     */
    async turn({yaw=0,pitch=0}={}){
      // A measured layout (a timeline, a flat map) does not turn: a drag there pans it, so the hand makes no stroke.
      if(view().camera().measured)throw new TypeError('This layout is measured and does not turn; pan or zoom it instead.');
      await clear();
      const s=view(),{turnPerPixel,pitchRange}=s.camera().steer,from=s.camera().target,origin=scene().value.origin;
      const goal=Math.max(pitchRange[0],Math.min(pitchRange[1],from.pitch+pitch)),dx=yaw/turnPerPixel,dy=(goal-from.pitch)/turnPerPixel;
      const hand=body();
      // A turn wider than the screen allows is made in several strokes, as a person makes it.
      const room={x:Math.max(80,(s.camera().now.viewport.right-s.camera().now.viewport.left)*.42),y:Math.max(60,(s.camera().now.viewport.bottom-s.camera().now.viewport.top)*.38)};
      const strokes=Math.max(1,Math.ceil(Math.max(Math.abs(dx)/room.x,Math.abs(dy)/room.y))),lead={x:-dx/strokes/2,y:-dy/strokes/2};
      const stroke=async start=>{const a=client({origin},{x:start.x+lead.x,y:start.y+lead.y}),b={x:a.x+dx/strokes,y:a.y+dy/strokes};await hand.moveTo(a,{width:60});await hand.drag(b);};
      let retried=0;
      for(let i=0;i<strokes;i++){
        const before=view().camera().target,spot=quietSpot({lead,strict:true});if(!spot)throw new TypeError('No quiet sky to drag from; zoom out or tidy the screen first.');await stroke(spot);
        // A stroke the space did not take (the press fell on something that moved under it) is made again from
        // another quiet spot, as a person tries again.
        const now=view().camera().target;
        if(retried<TURN_RETRIES&&Math.abs(now.yaw-before.yaw)+Math.abs(now.pitch-before.pitch)<1e-4&&Math.abs(dx)+Math.abs(dy)>4){retried++;await view().settled(800);const again=quietSpot({lead,skip:retried*3,strict:true});if(again)await stroke(again);}
      }
      await view().settled(3000);
      const after=view().camera().now;
      return {asked:{yaw,pitch},pixels:{x:round(dx),y:round(dy)},strokes,retried,camera:{yaw:round(after.yaw,4),pitch:round(after.pitch,4)},error:{yaw:round(after.yaw-(from.yaw+yaw),4),pitch:round(after.pitch-goal,4)}};
    },
    /** Zoom by a ratio with the wheel over a point (a star's id, a client point, or the middle of the space). */
    async zoom(ratio,{at=null}={}){
      if(!(ratio>0))throw new TypeError('Choose a zoom ratio above zero');
      if(operator?.mode()==='soft')await clear(typeof at==='string'?starPoint(at).point:at&&typeof at==='object'?at:null);
      const s=view(),c=s.camera(),delta=-Math.log(ratio)/c.steer.zoomPerWheel,shot=scene().value;
      let point=at&&typeof at==='object'?at:null;
      if(typeof at==='string'){const star=shot.stars.find(item=>item.id===at);if(star)point=client(shot,star);}
      point??=client(shot,quietSpot());
      await body().moveTo(point,{width:40});await body().wheel(delta);await view().settled(3000);
      // The sky zooms about its middle, so a star the wheel turned over drifts; the hand moves the space back under it
      // (Shift+drag, or a plain drag where dragging pans), as a person keeps what they zoom toward in place.
      let kept=null;
      if(typeof at==='string'){
        const was=shot.stars.find(item=>item.id===at),now=scene().value.stars.find(item=>item.id===at),steer=view().camera().steer;
        if(was&&now){
          // A pan may stop short (the sky bounds it, or a large zoom scales it): the hand looks again and pans the rest, up to the profile's strokes.
          let current=now;
          for(let stroke=0;stroke<PAN_STROKES&&current;stroke++){
            const dx=(was.x-current.x)/(steer.panPerPixel??1),dy=(was.y-current.y)/(steer.panPerPixel??1);
            if(Math.hypot(dx,dy)<=6)break;
            const spot=quietSpot({strict:true});if(!spot)break;const from=client(shot,spot);
            await body().moveTo(from,{width:60});await body().drag({x:from.x+dx,y:from.y+dy},{shift:steer.panShift!==false});await view().settled(2500);
            current=scene().value.stars.find(item=>item.id===at);
          }
          const after=scene().value.stars.find(item=>item.id===at);kept=after?{drift:round(Math.hypot(after.x-was.x,after.y-was.y)),inView:after.inView}:null;
        }
      }
      return {asked:ratio,wheel:round(delta),zoom:{before:round(c.target.zoom,3),after:round(view().camera().target.zoom,3)},kept};
    },
    /**
     * The operator's mode for a recording: off, soft (the hand puts away what is in its way before each gesture) or
     * full (a clean frame: the space, its title, the open card and the hand). Without a mode, the mode as it is.
     */
    operator(mode){if(!operator)throw new TypeError('The operator mode is not on this page');return mode?operator.set(mode):operator.state();},
    /** The layers on screen that the soft mode would put away, and which of them are in the way of a point. */
    clutter(around=null){if(!operator)return {found:[],inTheWay:[]};const view=operator.clutter({around});const plain=({id,kind,always,box,close})=>({id,kind,always,box,close});return {found:view.found.map(plain),inTheWay:view.inTheWay.map(plain)};},
    /** Put away with the hand what is in the way of a point (or the hints and menus, without one). */
    tidy(around=null){if(!operator)return Promise.resolve({closed:[],left:[]});return operator.tidy({around});},
    /** The record of the hand's gestures, which `replay` makes again exactly. */
    record(){return hand?hand.record():[];},
    replay(items){return body().replay(items);},
    /** Start the eyes' watch if the space was not open when they were made. */
    watch,
    dispose(){stopWatch?.();stopWatch=null;pageWatch?.disconnect();pageWatch=null;hand?.dispose();hand=null;kept.clear();cached=null;},
  };
  return agent;
}
