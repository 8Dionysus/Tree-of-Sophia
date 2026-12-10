// The world for agents (TOS-D-0100): the same world the person sees, read and moved through one object. `tosWorld`
// is there for an agent that drives the browser; where the browser offers WebMCP (document.modelContext), the same
// verbs are tools: tos.world.look, tos.world.focus, tos.world.enter, tos.world.turn. Reading the world never changes it;
// a turn moves only the camera; entering opens a stand as a person's click would.

const text=value=>({content:[{type:'text',text:JSON.stringify(value)}]});

/** The tools of the world, each with its schema; `world` is mountWorld's handle. */
export function worldTools(world){
  const ids=()=>world.look().stands.map(stand=>stand.id);
  const known=id=>{if(!ids().includes(id))throw new Error(`unknown stand ${id}; the world has ${ids().join(', ')}`);return id;};
  return [
    {name:'tos.world.look',title:'Look at the world of the Tree',
      description:'Read first. The stands of the Tree as branches: each with its id, title, screen place (CSS px) and depth, how many of its names the Tree already holds (resolved/total, by ring), how many proposals wait there for the person; the chosen branch, the path walked, the next step and the camera.',
      inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true},
      execute:async()=>text(world.look())},
    {name:'tos.world.focus',title:'Choose a branch',
      description:'Choose a stand\'s branch and turn it toward the eye, as a person\'s click or arrow key does; resolves when the camera has settled. Give `id`, or `step` +1/-1 to walk the branches in the order the Tree grew them.',
      inputSchema:{type:'object',properties:{id:{type:'string'},step:{type:'integer',enum:[-1,1]}},additionalProperties:false},
      execute:async({id,step})=>{if(id)await world.choose(known(String(id)));else await world.step(step===-1?-1:1);return text(world.look());}},
    {name:'tos.world.turn',title:'Turn the world',
      description:'Move the camera: yaw and pitch in radians, zoom as a factor (pitch -0.12..0.55, zoom 0.62..2.8). `frame: true` frames the whole Tree. `predict: id` answers where that stand\'s name will stand after the turn, without turning.',
      inputSchema:{type:'object',properties:{yaw:{type:'number'},pitch:{type:'number'},zoom:{type:'number'},frame:{type:'boolean'},predict:{type:'string'}},additionalProperties:false},
      execute:async({yaw,pitch,zoom,frame,predict})=>{
        if(predict)return text({predicted:world.predict(known(String(predict)),{...(Number.isFinite(yaw)?{yaw}:{}),...(Number.isFinite(pitch)?{pitch}:{}),...(Number.isFinite(zoom)?{zoom}:{})})});
        if(frame)await world.frame();else await world.turn({yaw,pitch,zoom});
        return text(world.look());
      }},
    {name:'tos.world.enter',title:'Enter a stand',
      description:'Fly into a stand\'s branch and open the stand, where the reader stopped when that is the next step. The page navigates away.',
      inputSchema:{type:'object',properties:{id:{type:'string'}},required:['id'],additionalProperties:false},
      execute:async({id})=>{const stand=known(String(id));void world.enter(stand);return text({entering:stand});}},
  ];
}

/** Publish the world to agents: window.tosWorld always, WebMCP tools where the browser has them. */
export function mountWorldAgent({world,doc=document}){
  const tools=worldTools(world),view=doc.defaultView;
  const agent={...Object.fromEntries(tools.map(tool=>[tool.name.slice('tos.world.'.length),input=>tool.execute(input??{}).then(result=>JSON.parse(result.content[0].text))])),
    camera:world.camera,predict:world.predict,settled:world.settled,tree:world.tree};
  if(view)view.tosWorld=agent;
  const controller=new AbortController();
  let tries=0;
  const register=async()=>{
    const context=doc.modelContext;
    if(!context){if(++tries<20)setTimeout(register,250);return;}
    for(const tool of tools){if(controller.signal.aborted)return;await context.registerTool(tool,{signal:controller.signal}).catch(()=>{});}
  };
  void register();
  return ()=>{controller.abort();if(view?.tosWorld===agent)delete view.tosWorld;};
}
