// Links the person accepted at the act desk, drawn on the Antiquity map as soon as the applier writes them into the
// stand's objects (TOS-D-0089). The build carries the links landed in the stand's objects; the person's own bridge
// (`tos bridge --bonsai`) reads the checkout's bonsai, so a link written after the build reaches the map at once.
import {acceptedEdges} from '../../../../bonsai/lib/accepted-links.mjs';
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

/**
 * Follow the accepted links of the stand while the page is the bridge's own. Returns the way to stop.
 * `fetch` reads `/__bridge/v1/bonsai/<stand>/links`; `acts` is the page's act journal; `space` redraws the map.
 */
export function mountAcceptedLinks({profile,library,space,acts,fetch=globalThis.fetch,setTimeout=globalThis.setTimeout,loadCollection=loadAntiquityCollection,landed=built}){
  if(profile!=='antiquity'||!library?.atlas)return ()=>{};
  let stopped=false,stop=()=>{},timers=[];
  const draw=async links=>{
    const edges=acceptedAtlasEdges(await loadCollection(),links);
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
