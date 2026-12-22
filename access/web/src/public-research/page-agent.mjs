import {articleHref,editionHref,publicRange} from '../corpus-reader/public-links.mjs';
import {createPageCommandRegistry} from '../page-commands.ts';
import {actJournalTools} from '../act-journal/agent-tools.mjs';
import {createWebMCPAdapter} from '../webmcp.ts';
import {runResearchOperation} from './research-operations.mjs';
import {localeValue} from './locale.mjs';
import keymap from '../../../contracts/keymap.v1.json' with {type:'json'};
import deployment from '../../../profiles/deployment-profile.default.v1.json' with {type:'json'};
// The space tools' caps (rows, points, gestures, waits): measured, in the deployment profile.
const SPACE_LIMITS=deployment.web;
import {chordLabel,chordText,keymapScopes,parseChord,pressChord,remapped} from '../keymap.mjs';
import {createSpaceAgent} from './space-agent.mjs';
import {createOperatorMode,modeFromAddress} from './operator-mode.mjs';
import {createReference,validateReference,referenceDocumentId,referenceVersionId} from '../corpus-reader/model.mjs';

const SOURCE_CURSOR='tos-bonsai-source-1.';

/** Read the cited selection without substituting another work or losing its end. */
export async function readResearchSource({index,provider,fragments,published=false},input,{signal}={}){
  const limit=input.limit??8;
  if(!Number.isSafeInteger(limit)||limit<1||limit>20)throw new TypeError('Choose a source window limit from 1 to 20.');
  if(Boolean(input.reference)===Boolean(input.item_id))throw new TypeError('Choose one exact passage ID or native reference.');
  if(input.reference){
    const reference=validateReference(input.reference),resolved=await provider.resolve({reference,signal});
    if(resolved.status!=='exact')return resolved;
    return provider.window({documentId:referenceDocumentId(reference),versionId:referenceVersionId(reference),reference,
      ...(reference.target?.textLayerSha256?{revision:reference.target.textLayerSha256}:{}),
      ...(input.cursor?{cursor:input.cursor}:{}),limit,signal});
  }
  const item=index.get(input.item_id);
  if(item?.kind!=='passage')throw new TypeError('Choose an exact passage ID from research-item dependencies.');
  const range=await fragments.sourceSelection(item.record,{signal});
  const binding={item_id:item.id,index_revision:index.revision,documentId:range.documentId,versionId:range.versionId,revision:range.revision};
  let offset=0;
  if(input.cursor!==undefined){
    try{
      if(typeof input.cursor!=='string'||input.cursor.length>4096||!input.cursor.startsWith(SOURCE_CURSOR))throw new Error();
      const saved=JSON.parse(decodeURIComponent(input.cursor.slice(SOURCE_CURSOR.length)));
      if(JSON.stringify(saved.binding)!==JSON.stringify(binding)||!Number.isSafeInteger(saved.offset)||saved.offset<0||saved.offset>=range.selections.length)throw new Error();
      offset=saved.offset;
    }catch{throw new TypeError('The source cursor belongs to another citation or revision.');}
  }
  const units=[];
  for(const selected of range.selections.slice(offset,offset+limit)){
    const page=await provider.window({documentId:range.documentId,versionId:range.versionId,revision:range.revision,unitId:selected.unitId,limit:1,signal});
    const unit=page.units?.[0];
    if(page.documentId!==range.documentId||page.versionId!==range.versionId||page.revision!==range.revision||unit?.id!==selected.unitId
      ||unit.text!==selected.raw)throw new TypeError('The cited witness words changed; this selection cannot be reproduced.');
    const chars=Array.from(unit.text);
    if(selected.start<0||selected.end<selected.start||selected.end>chars.length)throw new TypeError('The citation range is outside its exact source.');
    units.push({...unit,selection:{start:selected.start,end:selected.end,text:chars.slice(selected.start,selected.end).join('')},
      exactReference:createReference({source:range.source,versionId:range.versionId,unitId:unit.id,start:selected.start,end:selected.end})});
  }
  const next=offset+units.length,complete=next===range.selections.length;
  const address=published&&await publicRange(range);
  if(address)for(const unit of units){
    const path=editionHref(address.version,unit);
    if(path)unit.public_path=path;
  }
  return {...binding,units,...(address?.quote?{public_path:address.quote}:{}),total:range.selections.length,rangeComplete:complete,
    nextCursor:complete?null:SOURCE_CURSOR+encodeURIComponent(JSON.stringify({binding,offset:next}))};
}

/** Public stands expose their existing owners through the shared page registry. */
export function connectResearchPage({index,space,experience,session,api,workspace,acts=null,actTier=()=>'propose',viewState=()=>null,viewControl=()=>null,controlKeys=()=>null,locale,targetDocument=document}){
  const summary=()=>workspace.summary();
  const selectedState=()=>{const state=experience.getState();return {...state,id:state.id??space.selection()?.id,revision:state.revision??index.revision};};
  const versionContext=(input={})=>experience.versionContext(input.revision??selectedState().revision);
  const loading=new Set();let disposed=false;
  const selection=()=>{
    const state=selectedState(),resolved=experience.peekVersionContext(state.revision);
    if(!resolved){
      if(!loading.has(state.revision)){loading.add(state.revision);void experience.versionContext(state.revision).then(()=>{if(!disposed)void adapter.refresh();},()=>{});}
      return null;
    }
    const item=resolved.index.inspect(state.id);if(!item)return null;
    return {id:item.id,revision:resolved.index.revision,kind:item.kind==='relation'?'edge':['statement','passage'].includes(item.kind)?'item':'node',semantic_kind:item.kind,label:localeValue(item.title,locale()),source_refs:item.dependencies.map(value=>typeof value==='string'?value:value.id).filter(id=>resolved.index.get(id)?.kind==='passage'),
      from_id:item.record?.from,to_id:item.record?.to,predicate_id:item.record?.relation,authority_posture:item.owner,review_posture:item.record?.assessment?.verdict??item.record?.reading?.review_status??'source-visible-proposal',canon_status:'stand-scope',path_available:false};
  };
  const context=()=>({mode:'philosophy',view_id:`bonsai:${api.profile}`,graph_mode:'nodes',index_revision:selectedState().revision,selected:selection(),path_start_node_id:null,active_layers:[experience.getState().mode,...viewLayers()],active_predicates:[],deep_link:location.href,research_workspace:summary()});
  // The presence layer and lens join the experience mode among the active layers; the full view state has its own tool.
  function viewLayers(){const state=viewState();return state?[`presence:${state.presence_layer}`,...(state.lens?[`lens:${state.lens}`]:[])]:[];}
  const isPublished=resolved=>targetDocument.body?.dataset?.publicEntry==='enabled'&&resolved.index.revision===index.revision;
  const readSource=async(input,options)=>{
    const resolved=await versionContext(input);
    return readResearchSource({index:resolved.index,provider:api.provider,fragments:space.fragments,
      published:isPublished(resolved)},input,options);
  };
  let registry;
  const handlers={
    'tos.page.select':async input=>{const resolved=await versionContext(input),id=input.item_id??input.id;if(!resolved.index.get(id))throw new TypeError('Unknown item ID');experience.open(id,{revision:resolved.index.revision});return selection();},
    'tos.page.open-view':async input=>{const resolved=await versionContext(input),id=input.focus_id??input.focus;if(id&&!resolved.index.get(id))throw new TypeError('Unknown item ID');experience.setMode(input.view_id??input.view??'reference');if(id)experience.open(id,{revision:resolved.index.revision});return context();},
    'tos.page.search':async input=>{const resolved=await versionContext(input),found=resolved.index.search(input.query??'',{limit:input.limit??30});return {query:input.query,index_revision:resolved.index.revision,result_count:found.length,results:found.map(item=>({id:item.id,revision:item.revision,kind:item.kind,label:localeValue(item.title,locale()),summary:item.owner,review_posture:item.record?.assessment?.verdict??'proposal'}))};},
    'tos.page.inspect-selection':async input=>{const state=selectedState(),resolved=await versionContext({...input,revision:input.revision??state.revision});return resolved.index.inspect(state.id);},
    'tos.page.research-item':async input=>{
      const resolved=await versionContext(input),result=resolved.index.inspect(input.id);
      if(!result)throw new TypeError('Unknown research item');
      const path=isPublished(resolved)&&await articleHref(api.profile,result.id,locale());
      return path?{...result,public_path:path}:result;
    },
    'tos.page.research-operation':input=>runResearchOperation(input.request),
    'tos.page.read-source':readSource,
    'tos.page.cognitive-next':(input,{signal})=>session.dispatch('next-event',input,signal),
    'tos.page.cognitive-action':(input,{signal})=>session.dispatch(input.action,input,signal),
    'tos.page.research-workspace':()=>JSON.parse(workspace.exportPacket()),
    'tos.page.workspace-export':()=>JSON.parse(workspace.exportPacket()),
    'tos.page.add-research-note':input=>workspace.addNote({id:input.id??`agent-note-${crypto.randomUUID()}`,body:input.text??input.body,targetId:input.target_id??selectedState().id}),
    'tos.page.add-session-hypothesis':input=>workspace.addHypothesis({id:input.id??`agent-hypothesis-${crypto.randomUUID()}`,title:input.title,body:input.text??input.body,targetId:input.target_id??selectedState().id,kind:'thesis'}),
    'tos.page.stage-proposal':async input=>{const resolved=await versionContext(input);return workspace.stageProposal({...input,id:input.id??`agent-proposal-${crypto.randomUUID()}`,parentHypothesisId:input.parent_hypothesis_id,targetId:input.target_id??selectedState().id,sourceRefs:input.source_refs??[],evidenceRefs:input.evidence_refs??[],confidencePosture:input.confidence_posture??'source-grounded proposal',actorOrigin:'model',basePageRevision:registry.context().revision,baseWorkspaceRevision:workspace.summary().revision,dataFingerprint:resolved.index.revision});},
    // What the person does with the space itself: lens, presence layer, route, workbench and comparison.
    'tos.page.set-lens':input=>{const lens=String(input.lens??'');if(!space.actions?.setLens?.(lens))throw new TypeError('Unknown lens');return {lens};},
    'tos.page.set-layer':input=>{const control=viewControl();if(!control)throw new TypeError('The presence layer is unavailable');return {layer:control.setLayer(String(input.layer??''),{notify:false})};},
    'tos.page.start-route':input=>{const id=String(input.route_id??'');if(!space.actions?.startRoute?.(id))throw new TypeError('Unknown route');return {route:space.actions.routeState?.()??null};},
    'tos.page.lay-on-bench':()=>{if(!space.actions?.canLayOnBench?.())throw new TypeError('No open card to lay on the workbench');space.actions.layOnBench();return {laid:true};},
    'tos.page.compare':async input=>{const resolved=await versionContext(input),id=input.item_id??selectedState().id;if(!id||!resolved.index.get(id))throw new TypeError('Unknown item ID');space.compare?.(id);return {compare:id};},
    'tos.page.clear-focus':async input=>{const resolved=await versionContext(input);experience.open(resolved.index.items.keys().next().value,{revision:resolved.index.revision});return context();},
  };
  registry=createPageCommandRegistry(context,handlers);
  const schema=(properties,required=[])=>({type:'object',properties,required,additionalProperties:false});
  const str={type:'string'},integer={type:'integer',minimum:0},idSchema=schema({id:str,revision:str},['id']);
  const tool=(name,commandId,description,inputSchema,bind=input=>input,readOnlyHint=false)=>({name,description,inputSchema,annotations:{readOnlyHint,untrustedContentHint:true},execute:async(input,options={})=>({content:[{type:'text',text:JSON.stringify(await registry.invoke(commandId,bind(input),{signal:options.signal}))}]})});
  const extra=[
    tool('tos.bonsai.research-item','tos.page.research-item','Read an exact subject, statement, relation or passage with its version, dependencies and backlinks. Defaults to the selected revision; pass revision from a session event to bind its exact index. Unavailable versions fail explicitly.',idSchema,undefined,true),
    tool('tos.bonsai.research-operation','tos.page.research-operation','Run the same explicit, versioned research operation as the calculations panel. Read the input records first; the result retains its request and explanation.',schema({request:{type:'object'}},['request']),undefined,true),
    tool('tos.bonsai.read-source','tos.page.read-source','Read exact public witness words. When available, public_path links to the full quotation and each returned unit links to its own context. Provide one passage item_id from research-item dependencies or its native reference. Defaults to the selected revision; pass revision from the event when reading its grounds. Passage results preserve selected ranges in Unicode code points. Repeat with the same item_id, revision and nextCursor as cursor until rangeComplete is true.',schema({item_id:str,revision:str,reference:{type:'object'},cursor:{type:'string',maxLength:8192},limit:{type:'integer',minimum:1,maximum:20}}),undefined,true),
    tool('tos.bonsai.session-context','tos.page.cognitive-next','Read the question, assistance level and selected subject without changing connection state. Defaults to the selected revision; optional revision reads that exact retained index.',schema({revision:str}),input=>({...input,peek:true,timeout_ms:0}),true),
    tool('tos.bonsai.session-join','tos.page.cognitive-action','Join or resume this notebook session in one active host task. Continue reading session-next and respond to the human actions until paused.',schema({session_id:str},['session_id']),input=>({...input,action:'join'})),
    tool('tos.bonsai.session-next','tos.page.cognitive-next','Wait for the next human action (up to 20 seconds). Empty waiting result means repeat in the same active host task. After responding continue waiting. Every event binds exact question and index revisions.',schema({session_id:str,after_event_id:str,timeout_ms:{type:'integer',minimum:0,maximum:SPACE_LIMITS.agent_settle_max_ms}}),undefined,true),
    tool('tos.bonsai.session-respond','tos.page.cognitive-action','Return an attributed question, hint, finding or feedback into the learning panel. Bind all revisions from the event; source_ids must resolve in the same research index. Repeated identical delivery is idempotent.',schema({session_id:str,event_id:str,question_revision:integer,index_revision:str,actor:str,kind:{type:'string',enum:['question','hint','finding','feedback']},body:{type:'string',maxLength:12000},source_ids:{type:'array',items:str,maxItems:32},next_step:{type:'string',maxLength:2000}},['event_id','question_revision','index_revision','body']),input=>({...input,action:'respond'})),
    tool('tos.bonsai.set-lens','tos.page.set-lens','Turn the space to a lens by its id (tree, meaning, sources, tensions, images, time, space, proximity, as the stand offers).',schema({lens:str},['lens'])),
    tool('tos.bonsai.set-layer','tos.page.set-layer','Set the presence layer: reading, research or agents.',schema({layer:{type:'string',enum:['reading','research','agents']}},['layer'])),
    tool('tos.bonsai.start-route','tos.page.start-route','Start a route or reading route by the id tos.bonsai.routes lists; the space walks to its first step.',schema({route_id:str},['route_id'])),
    tool('tos.bonsai.lay-on-bench','tos.page.lay-on-bench','Lay the open card on the workbench.',schema({})),
    tool('tos.bonsai.compare','tos.page.compare','Begin comparing a subject (by item_id, or the selected one) with another the person chooses.',schema({item_id:str,revision:str})),
    {name:'tos.bonsai.routes',description:'List the routes and reading routes of this stand with their ids and number of steps.',inputSchema:schema({}),annotations:{readOnlyHint:true,untrustedContentHint:true},
      execute:async()=>({content:[{type:'text',text:JSON.stringify((space.actions?.routes?.()??[]).map(route=>({...route,title:localeValue(route.title,locale())})))}]})},
    tool('tos.bonsai.session-pause','tos.page.cognitive-action','Pause processing while retaining every action and response.',schema({session_id:str}),input=>({...input,action:'pause'})),
  ];
  extra.push({name:'tos.bonsai.view-state',description:'Read what the person sees besides the selection: presence layer (reading, research, with agents), lens, route and step, whether the workbench is open, and the passage chosen in the reader with its exact reference.',
    inputSchema:schema({}),annotations:{readOnlyHint:true,untrustedContentHint:true},execute:async()=>({content:[{type:'text',text:JSON.stringify(viewState()??{})}]})});
  // The keymap (TOS-D-0093): what chords work here now, and a press that reaches the page as a person's keyboard.
  const doc=targetDocument??globalThis.document;
  // A chord is offered only where its owner is mounted and can do it: the Tree's shell names the actions it has on this
  // page (the application's own only inside the application), and the operator mode marks the page when it is loaded;
  // the stand's own owners are always here.
  const OWNERS={'access/web/src/shell/shell.mjs':binding=>(doc.getElementById('tos-app-shell')?.dataset?.actions??'').split(' ').includes(binding.id),
    'access/web/src/public-research/operator-mode.mjs':()=>doc.documentElement?.dataset?.tosOperator!==undefined};
  const ownerHere=binding=>OWNERS[binding.owner]?.(binding)??true;
  const chordsNow=()=>{
    const scopes=keymapScopes(doc),keys=controlKeys?.()??{};
    return keymap.bindings.filter(binding=>scopes.includes(binding.scope)&&ownerHere(binding)).map(binding=>{const chord=remapped(binding,keys);
      return {id:binding.id,chord,label:chordLabel(chord).keys.join('+'),scope:binding.scope,when:binding.when,does:binding.does,agent:binding.agent,action:binding.action};});
  };
  extra.push({name:'tos.keys.map',description:'List the keyboard chords that work on this page now (TOS-D-0093): each with its precondition (when), its checkable result (does) and whether an agent may press it. One chord replaces finding a control and clicking it.',
    inputSchema:schema({}),annotations:{readOnlyHint:true,untrustedContentHint:true},execute:async()=>({content:[{type:'text',text:JSON.stringify({scopes:keymapScopes(doc),chords:chordsNow()})}]})});
  extra.push({name:'tos.keys.press',description:'Press one chord from tos.keys.map as a person\'s keyboard would (e.g. "Alt+KeyR" opens review with the first proposal). Answers whether an owner on the page handled it. Person-only chords (accept, reject) are refused.',
    inputSchema:schema({chord:str},['chord']),annotations:{readOnlyHint:false,untrustedContentHint:true},execute:async({chord})=>{
      const known=chordsNow().find(row=>parseChord(row.chord).map(chordText).includes(chord));
      if(!known)return {isError:true,content:[{type:'text',text:JSON.stringify({error:'not-here',chord,hint:'read tos.keys.map for the chords that work now'})}]};
      if(known.agent==='person-only')return {isError:true,content:[{type:'text',text:JSON.stringify({error:'person-only',chord,id:known.id})}]};
      return {content:[{type:'text',text:JSON.stringify({...pressChord(doc,chord),id:known.id,does:known.does})}]};
    }});
  // The agent's eyes and body in the space (TOS-D-0092): sensors that read the sky's own numbers, and a hand that acts
  // through a person's pointer events. The same object is the page's `tosSpace` for an agent that drives the browser.
  // The operator's mode for recordings (TOS-D-0096): Alt+O for a person, tos.space.operator for an agent, ?operator=full
  // to open the stand already in a clean frame. Its soft form tidies with the same hand.
  let spaceAgent=null;
  const operator=space.sky?createOperatorMode({doc:targetDocument,sky:space.sky,hand:()=>spaceAgent?.hand()??null,locale:()=>locale(),start:modeFromAddress(targetDocument.defaultView?.location?.search??'')}):null;
  spaceAgent=space.sky?createSpaceAgent({sky:space.sky,doc:targetDocument,operator,context:id=>{const item=index.get?.(id);return item?{kind:item.kind,title:localeValue(item.title,locale())}:null;}}):null;
  if(spaceAgent){
    const json=value=>({content:[{type:'text',text:JSON.stringify(value)}]});
    const spaceTool=(name,description,inputSchema,run,readOnlyHint=false)=>extra.push({name,description,inputSchema,annotations:{readOnlyHint,untrustedContentHint:true},execute:async input=>json(await run(input??{}))});
    const point=schema({x:{type:'number'},y:{type:'number'}},['x','y']);
    spaceTool('tos.space.camera','Read the camera of the space: yaw, pitch (radians), zoom, pan, center, fit, free area, base, stretch, focal, now and where it is heading, and the turn a dragged pixel and a wheel pixel make. The screen place of a world point is projectPoint(frame, point) in constructor/sky-camera.mjs.',schema({}),()=>spaceAgent.camera(),true);
    spaceTool('tos.space.look','See the space: the stars in sight as rows under columns [id,label,kind,x,y,z,d,r,reach,flags], nearest first. x,y are pixels in the space (add origin for the window), z the camera depth (larger is nearer), d the perspective factor, r the drawn radius, reach what a click at the star would hit (self, star:<id>, link:<id>, control:<name>). Keep the token to ask for changes; moving says the camera is still on its way (wait with tos.space.settle).',schema({all:{type:'boolean'},limit:{type:'integer',minimum:1,maximum:SPACE_LIMITS.agent_look_rows},near:point}),input=>spaceAgent.look(input),true);
    spaceTool('tos.space.changes','What changed since a look (by its token): stars that entered or left sight, moved on screen (id, dx, dy, dz), the camera change and the selection change.',schema({token:str},['token']),input=>spaceAgent.changes(input.token),true);
    spaceTool('tos.space.focus','What is in focus: the chosen star and link, and the star or control under the agent hand, with what the Tree says of them.',schema({}),()=>spaceAgent.focus(),true);
    spaceTool('tos.space.predict','Compute where stars (by ids, or all) and world points would be drawn under a camera pose {yaw,pitch,zoom,pan:{x,y}}, before turning. Without a pose, where they come to rest.',schema({pose:{type:'object'},ids:{type:'array',items:str,maxItems:SPACE_LIMITS.agent_look_rows},points:{type:'array',items:{type:'array',items:{type:'number'},minItems:3,maxItems:3},maxItems:SPACE_LIMITS.agent_predict_points}}),input=>spaceAgent.predict(input),true);
    spaceTool('tos.space.unproject','The world point under a screen point (pixels in the space) at a camera depth.',schema({x:{type:'number'},y:{type:'number'},depth:{type:'number'}},['x','y']),input=>({world:spaceAgent.unproject({x:input.x,y:input.y},input.depth??0)}),true);
    spaceTool('tos.space.settle','Wait until the camera and layout rest (up to timeout_ms, default 4000); returns whether they did.',schema({timeout_ms:{type:'integer',minimum:0,maximum:SPACE_LIMITS.agent_settle_max_ms}}),async input=>({rested:await spaceAgent.settled(input.timeout_ms??4000)}),true);
    spaceTool('tos.space.timings','How long each sensor took, last and on average, in milliseconds.',schema({}),()=>spaceAgent.timings(),true);
    spaceTool('tos.space.point','Move the agent hand, as a person moves a mouse, to a star (star_id) or a window point (x, y).',schema({star_id:str,x:{type:'number'},y:{type:'number'}}),input=>input.star_id?spaceAgent.pointAt(input.star_id):spaceAgent.hand().moveTo({x:input.x,y:input.y}));
    spaceTool('tos.space.open','Reach a star in sight with the agent hand and click it, as a reader opens a star.',schema({star_id:str},['star_id']),input=>spaceAgent.open(input.star_id));
    spaceTool('tos.space.turn','Turn the space by yaw and tilt it by pitch (radians) with the agent hand, dragging across quiet sky; the drag length is computed from the turn a pixel makes. Returns the camera after the turn and its error.',schema({yaw:{type:'number'},pitch:{type:'number'}}),input=>spaceAgent.turn(input));
    spaceTool('tos.space.zoom','Zoom by a ratio (2 is twice as near) with the agent hand turning the wheel over a star (at: star id), a window point, or the middle.',schema({ratio:{type:'number',exclusiveMinimum:0},at:{}},['ratio']),input=>spaceAgent.zoom(input.ratio,{at:input.at??null}));
    spaceTool('tos.space.performance','How fast this device runs the space now: fps while moving, frame and draw ms, full-frame cost, the frame cap the sky chose, renderer, level (fluent, steady, slow, strained) and what each sensor cost. Read from running averages; costs nothing.',schema({}),()=>spaceAgent.performance(),true);
    spaceTool('tos.space.keys','The keys of the stand actions on this device (the person may have changed them), with what each does.',schema({}),()=>spaceAgent.keys(),true);
    spaceTool('tos.space.press','Press a key with the agent hand, as a typist does: the key of a named action from tos.space.keys, or a physical key code (KeyboardEvent.code) with modifiers. A key is often quicker than a reach and a click.',schema({action:str,code:str,ctrl:{type:'boolean'},shift:{type:'boolean'},alt:{type:'boolean'},meta:{type:'boolean'}}),input=>spaceAgent.press(input));
    spaceTool('tos.space.input','Switch the agent hand between a mouse and fingers (touch), as on a phone.',schema({input:{type:'string',enum:['mouse','touch']}},['input']),input=>({input:spaceAgent.hand().setInput(input.input)}));
    spaceTool('tos.space.pinch','Pinch with two fingers (touch) by a ratio about a star (at: star id), a window point, or the middle; 2 brings the space twice as near.',schema({ratio:{type:'number',exclusiveMinimum:0},at:{}},['ratio']),input=>spaceAgent.pinch(input.ratio,{at:input.at??null}));
    spaceTool('tos.space.record','The agent hand gestures so far, each with its seed; tos.space.replay makes them again exactly.',schema({}),()=>spaceAgent.record(),true);
    spaceTool('tos.space.replay','Make recorded gestures again, with their seeds.',schema({items:{type:'array',items:{type:'object'},maxItems:SPACE_LIMITS.agent_replay_gestures}},['items']),input=>spaceAgent.replay(input.items));
    spaceTool('tos.space.operator','The operator mode for a recording. off: the usual stand. soft: before each gesture the agent hand puts away what is in its way (the controls card, an open menu or palette, a card or search results over the point it reaches for) with the layer\'s own close or Escape. full: a clean frame, only the space, its title, the open card or reading, the review sheet and the hand. Without mode, the mode as it is, what the full mode hides and the layers on screen. A person turns it with Alt+O; ?operator=full opens a stand in it.',schema({mode:{type:'string',enum:['off','soft','full']}}),input=>spaceAgent.operator(input.mode));
    spaceTool('tos.space.clutter','The layers on screen that the soft operator mode puts away (kind hint, menu, results, card), each with its box and its close (a window point, or Escape); with x,y, which of them are in the way of that point.',schema({x:{type:'number'},y:{type:'number'}}),input=>spaceAgent.clutter(Number.isFinite(input.x)&&Number.isFinite(input.y)?{x:input.x,y:input.y}:null),true);
    spaceTool('tos.space.tidy','Put away with the agent hand, as a person would, what is in the way of a window point (x,y), or the hints and open menus without one.',schema({x:{type:'number'},y:{type:'number'}}),input=>spaceAgent.tidy(Number.isFinite(input.x)&&Number.isFinite(input.y)?{x:input.x,y:input.y}:null));
    if(targetDocument.defaultView)targetDocument.defaultView.tosSpace=spaceAgent;
  }
  // Addressed act commands sit beside the pointing ones: they name their targets and never cancel each other.
  if(acts)extra.push(...actJournalTools(acts,{tier:actTier}));
  const allowed=new Set(['tos.page.context','tos.page.cancel',...Object.keys(handlers)]);
  const adapter=createWebMCPAdapter(registry,targetDocument,allowed,extra);
  void adapter.start();
  return {registry,adapter,space:spaceAgent,refresh:()=>registry.notifyStateChange(),destroy(){disposed=true;adapter.stop();registry.cancel();spaceAgent?.dispose();operator?.dispose();if(targetDocument.defaultView?.tosSpace===spaceAgent)delete targetDocument.defaultView.tosSpace;}};
}
