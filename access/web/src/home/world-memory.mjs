// What the world remembers of the reader's walk, in this browser only: the stands they have entered and the last place
// in each, the last stand of all. The world lays its path stones and chooses the next step from it; nothing leaves
// the browser and no stand depends on it.
const KEY='tos.world.walk.v1';
// A browser that denies storage throws on the very read of localStorage, so it is reached only inside a guard.
const storageOf=given=>{try{return given??globalThis.localStorage??null;}catch{return null;}};

/** The walk as stored: {stands:{id:{first,last,href}}, last:id|null}. */
export function readWalk(given){
  try{const value=JSON.parse(storageOf(given)?.getItem(KEY)??'null');if(value&&typeof value.stands==='object')return value;}catch{}
  return {stands:{},last:null};
}

/** Remember that the reader is in `stand` at `href` now. */
export function rememberPlace(stand,href,{storage:given,now=()=>new Date().toISOString()}={}){
  if(!stand)return;
  const storage=storageOf(given);
  const walk=readWalk(storage),at=now(),known=walk.stands[stand];
  walk.stands[stand]={first:known?.first??at,last:at,href:String(href??'')};walk.last=stand;
  try{storage?.setItem(KEY,JSON.stringify(walk));}catch{}
}

/** Keep the stand's place while the reader is there: on leaving, hiding and moving within it. */
export function keepPlace(stand,getAddress=()=>location.href,view=globalThis){
  const remember=()=>{try{const url=new URL(getAddress()??view.location.href,view.location.href);rememberPlace(stand,url.pathname+url.search+url.hash);}catch{}};
  remember();
  view.addEventListener?.('pagehide',remember,{capture:true});view.addEventListener?.('hashchange',remember);
  view.document?.addEventListener?.('visibilitychange',()=>{if(view.document.hidden)remember();});
  return remember;
}

/**
 * The next step of the world, the one thing it turns toward: a stand where proposals wait for the person's decision,
 * else the place where the reader stopped, else the first branch they have not yet walked (in the order the Tree grew).
 */
export function nextStep(stands,{quests={},walk={stands:{},last:null}}={}){
  const ids=stands.map(stand=>stand.id);
  const waiting=ids.map(id=>[id,quests[id]??0]).filter(([,count])=>count>0).sort((a,b)=>b[1]-a[1]);
  if(waiting.length)return {stand:waiting[0][0],why:'waiting',count:waiting[0][1]};
  if(walk.last&&ids.includes(walk.last)&&walk.stands[walk.last]?.href)return {stand:walk.last,why:'continue',href:walk.stands[walk.last].href};
  const fresh=ids.find(id=>!walk.stands[id]);
  return fresh?{stand:fresh,why:'unwalked'}:null;
}

/** Which proposals in review wait at which stand, by the addresses they target (place:<stand>:…, stand:<stand>). */
/** Waiting proposals per stand from the review queue's groups, counted whole.
 *  A group is one change proposed by many (the bridge groups by the change itself), so it concerns one place: its
 *  sampled records (the bridge shows up to 32) say which stand, and the group's `open_count` says how many wait there.
 *  A group whose sample spans stands gives each sampled stand its share, the unsampled rest going to the most sampled. */
export function questsByGroups(groups,recordOf,ids){
  const out={};let elsewhere=0;
  for(const group of groups){
    const sample=(group.open??[]).map(recordOf).filter(Boolean),open=Math.max(Number(group.open_count)||0,sample.length);
    if(!open)continue;
    const {byStand,elsewhere:away}=questsByStand(sample,ids),ranked=Object.entries(byStand).sort((a,b)=>b[1]-a[1]);
    if(!ranked.length){elsewhere+=open;continue;}
    const rest=open-sample.length;
    for(const [stand,count] of ranked)out[stand]=(out[stand]??0)+count;
    out[ranked[0][0]]+=rest;elsewhere+=away;
  }
  return {byStand:out,elsewhere};
}

export function questsByStand(records,ids){
  const out={},known=new Set(ids);let elsewhere=0;
  for(const record of records){
    if(!record)continue;
    // A proposal names its stand in its target, or, when it targets an object of the stand by the object's own id
    // (affirmation:link:…), in the places it grounds itself on (place:zarathustra:…).
    const stand=[...(record.targets??[]),...(record.grounds??[])].map(address=>/^(?:place|stand):([a-z0-9-]+)/.exec(String(address))?.[1]??ids.find(id=>new RegExp(`(^|[^a-z])${id}([^a-z]|$)`).test(String(address)))).find(id=>known.has(id));
    if(stand)out[stand]=(out[stand]??0)+1;else elsewhere++;
  }
  return {byStand:out,elsewhere};
}
