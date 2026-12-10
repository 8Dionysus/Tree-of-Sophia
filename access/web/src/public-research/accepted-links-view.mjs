// Links the person accepted in the quest journal, drawn on the map of any stand as soon as the applier writes them
// into the stand's objects or accepted module (TOS-D-0089, TOS-D-0099). The build carries the links landed in the
// stands' bonsai; the person's own bridge (`tos bridge --bonsai`) reads the checkout's bonsai, so a link written after
// the build reaches the map at once. The map finds the link's ends by the stand's own nodes, never by its name.
import {acceptedEdges,covers,samePlace} from '../../../../bonsai/lib/accepted-links.mjs';
import {loadAntiquityCollection} from './bonsai.mjs';
import built from 'virtual:tos-accepted-links';

const KIND_LABELS={repeats:['повторяет','repeats'],varies:['варьирует','varies'],develops:['развивает','develops'],contrasts:['противопоставлено','contrasts with'],
  echoes:['отзывается','echoes'],answers:['отвечает','answers'],recalls:['напоминает','recalls'],prepares:['подготавливает','prepares']};
// The applier writes a moment after the person's decision; the page looks again after it.
const LOOKS=[400,2000];

/** The atlas edges of accepted links: between two readings of the collection, with the link's words. */
export function acceptedAtlasEdges(collection,links){
  return acceptedEdges(collection,{links}).map(edge=>{
    const [ru,en]=KIND_LABELS[edge.kind]??[edge.kind,edge.kind];
    return {id:`antiquity:${edge.id}`,from:`antiquity:reading:${edge.fromReading}`,to:`antiquity:reading:${edge.toReading}`,kind:edge.kind,accepted:true,
      label:{ru,en},body:{ru:edge.words,en:edge.words,cite:[edge.link.from,edge.link.to]}};
  });
}

/** The places a map node cites: its words' citations, a core record's places, or a source fragment's own place. */
const nodeCites=node=>[...(node?.body?.cite??[]),...(node?.coreCitations??[]).map(item=>item?.cite??item)].filter(cite=>cite&&typeof cite==='object'&&cite.w);

/** The node of a stand's map that stands for one of its entries: `<stand>:reading:<id>`, a core record, or the entry's own ID. */
function anchorNode(library,stand,id){
  if(!id)return null;
  const ids=[`${stand}:reading:${id}`,`demo:${id}`,id,`core:${id}`];
  return library.nodes?.find(node=>ids.includes(node.id))??library.nodes?.find(node=>node.coreId===id||node.legacyId===id)??null;
}
/** The nodes that cite a place, the exact citations first. */
function placeNodes(library,place){
  const exact=[],near=[];
  for(const node of library.nodes??[]){
    const cites=nodeCites(node);
    if(cites.some(cite=>samePlace(cite,place)))exact.push(node);else if(cites.some(cite=>covers(cite,place)))near.push(node);
  }
  return [...exact,...near];
}

/**
 * The map edges of accepted links on any stand: between the nodes of the two entries the link names (`anchors`), or
 * else two nodes that cite its places. A link whose ends the map does not hold is left out until it does.
 */
export function acceptedMapEdges(library,links,stand){
  const edges=[];
  for(const link of links){
    let from=anchorNode(library,stand,link.anchors?.from??link.readings?.[0]),to=anchorNode(library,stand,link.anchors?.to??link.readings?.[1]);
    if(!from||!to||from===to){
      const a=placeNodes(library,link.from),b=placeNodes(library,link.to);
      [from,to]=[null,null];
      outer:for(const x of a)for(const y of b)if(x!==y){[from,to]=[x,y];break outer;}
    }
    if(!from||!to)continue;
    const [ru,en]=KIND_LABELS[link.kind]??[link.kind,link.kind];
    edges.push({id:`${stand}:accepted:${link.accepted.proposal}`,from:from.id,to:to.id,kind:link.kind,accepted:true,label:{ru,en},body:{ru:link.words,en:link.words,cite:[link.from,link.to]}});
  }
  return edges;
}

/**
 * Follow the accepted links of the stand while the page is the bridge's own. Returns the way to stop.
 * `fetch` reads `/__bridge/v1/bonsai/<stand>/links`; `acts` is the page's act journal; `space` redraws the map.
 */
export function mountAcceptedLinks({profile,library,space,acts,fetch=globalThis.fetch,setTimeout=globalThis.setTimeout,loadCollection=loadAntiquityCollection,landed=built}){
  if(!profile||!library?.atlas)return ()=>{};
  let stopped=false,stop=()=>{},timers=[];
  const draw=async links=>{
    // A link written before the stands named their entries is placed by the Antiquity collection, as it was.
    const named=links.filter(link=>link.anchors||profile!=='antiquity'),old=links.filter(link=>!named.includes(link));
    const edges=[...(old.length?acceptedAtlasEdges(await loadCollection(),old):[]),...acceptedMapEdges(library,named,profile)];
    if(stopped)return;
    const kept=library.atlas.edges.filter(edge=>!edge.accepted),before=library.atlas.edges.length;
    library.atlas.edges.splice(0,before,...kept,...edges);
    if(edges.length||before!==kept.length)space?.refreshAtlas?.();
  };
  const look=async()=>{
    if(stopped)return;
    const response=await fetch(`/__bridge/v1/bonsai/${profile}/links`,{credentials:'same-origin',cache:'no-store'}).catch(()=>null);
    if(!response?.ok||stopped)return;
    const {links=[]}=await response.json().catch(()=>({}));
    await draw(links);
  };
  void (async()=>{
    // What the build holds first; the bridge's checkout, where there is one, replaces it.
    if(landed?.[profile]?.length)await draw(landed[profile]);
    await acts?.chosen;
    if(stopped||acts?.tier!=='bridge'||!(await acts.bridgeStatus?.().catch(()=>null))?.bonsai)return;
    await look();
    // Looks already set are kept: a busy journal (an army appends every few hundred ms) cannot postpone them for ever.
    stop=acts.subscribe(()=>{if(timers.length)return;timers=LOOKS.map((ms,index)=>setTimeout(()=>{if(index===LOOKS.length-1)timers=[];void look();},ms));});
  })();
  return ()=>{stopped=true;stop();for(const timer of timers)clearTimeout(timer);};
}
