// The applier of accepted links (TOS-D-0089), Node only: it follows the person's bridge (`tos bridge`) on this
// machine, reads the proposals the person accepted, and writes each exact link between two places into the stand's
// `objects.json` (bonsai/lib/accepted-links.mjs), checked like every link of the module. A note in the person's
// journal says what was written or why not, and the stand's page, hearing of that note, draws the link.
//
// It runs only in the person's own checkout, against a bridge on a loopback address, and writes only the links of
// one stand's objects module. It never writes into `ToS/`, admits nothing, and changes no other module.

import {readFileSync,renameSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {acceptedLink,acceptedLinksOf,addAcceptedLinks,formatObjects,proposalForStand} from './accepted-links.mjs';
import {loadBonsai,loadWitnessChapters,placeChecker} from './graft.mjs';
import {objectsIssues,semanticRegistry} from './objects.mjs';

const LOOPBACK=new Set(['127.0.0.1','localhost','[::1]']);

/** The one note the applier writes for a proposal. */
export const noteId=(stand,proposal)=>{const plain=`applied-${stand}-${proposal}`;return plain.length<=128?plain:`applied-sha256-${createHash('sha256').update(`${stand}\n${proposal}`).digest('hex')}`;};
const DECIDED_PAGE=1000;
export const APPLIER_AUTHOR=Object.freeze({type:'human',id:'local-person',session:'bonsai-apply'});

/** The person's key to the bridge: the bridge gives it to every page of its own; a loopback client takes it so. */
async function bridgeKey(base,stand,fetch){
  const url=new URL(base);
  if(!LOOPBACK.has(url.hostname))throw new Error(`the bridge must be on a loopback address, not ${url.hostname}`);
  const response=await fetch(new URL(`/${stand}/`,url),{redirect:'manual'});
  const cookie=(response.headers.getSetCookie?.()??[response.headers.get('set-cookie')]).find(value=>value?.startsWith('tos_bridge='));
  if(!cookie)throw new Error(`the bridge at ${base} gave no key for /${stand}/`);
  return cookie.split(';')[0];
}

/** One pass: every accepted proposal of the journal not yet written is written or refused, once. */
export async function applyAccepted({root,stand,bridge,fetch=globalThis.fetch,key=null,log=()=>{},refusedBefore=new Set()}){
  key??=await bridgeKey(bridge,stand,fetch);
  const call=async(path,body)=>{
    const response=await fetch(new URL(`/__bridge/v1/${path}`,bridge),{method:body===undefined?'GET':'POST',
      headers:{cookie:key,...(body===undefined?{}:{'content-type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body)});
    const value=await response.json().catch(()=>null);
    if(!response.ok)throw new Error(`bridge ${path}: ${value?.error??response.status}`);
    return value;
  };
  // Every accepted proposal, newest first, a page at a time: proposals written or answered earlier stay in the first
  // pages, so a single window would never reach older ones.
  const decided=[];
  for(let offset=0;;offset+=DECIDED_PAGE){
    const page=(await call('query',{view:'decided',limit:DECIDED_PAGE,offset})).proposals??[];
    decided.push(...page);
    if(page.length<DECIDED_PAGE)break;
  }
  const path=join(root,'bonsai',stand,'objects.json'),text=readFileSync(path,'utf8'),module=JSON.parse(text);
  if(formatObjects(module)!==text)throw new Error(`${path} is not in the layout the applier writes; it is left as it is`);
  const written=new Set(acceptedLinksOf(module).map(link=>link.accepted.proposal));
  let open=decided.filter(row=>!written.has(row.proposal)&&!refusedBefore.has(row.proposal));
  if(!open.length)return {key,added:[],refused:[]};
  // The bridge answers at most its window of records a request (`max_window_records`, given by hello); ask in batches of it.
  const windowSize=Math.max(1,Number((await call('hello')).window)||100);
  const ids=[...new Set(open.flatMap(row=>[row.proposal,row.review,noteId(stand,row.proposal)]))],byId=new Map();
  for(let at=0;at<ids.length;at+=windowSize){
    const batch=ids.slice(at,at+windowSize),rows=(await call('records',{ids:batch})).rows??[];
    for(const row of rows)byId.set(row.record?.id??row.id,row.record??row);
  }
  // A proposal the applier already answered (an earlier run refused it) is not answered again.
  open=open.filter(row=>!byId.has(noteId(stand,row.proposal)));
  const {modules}=loadBonsai(root,stand),collection=modules.collection;
  const candidates=[],refused=[];
  for(const row of open){
    const proposal=byId.get(row.proposal),review=byId.get(row.review);
    // A proposal the journal does not give back cannot be placed at any stand: it is left for a later pass.
    if(!proposal)continue;
    // Only proposals that make an exact link for this stand are this applier's; the rest stay with the change packet
    // or with the applier of their own stand.
    // Only proposals of a missing link are written; any other relation change stays with the change packet, unanswered.
    if(proposal.body?.category!=='relation'||proposal.body?.variant!=='missing'||!proposal.body?.change?.link||!proposalForStand(proposal,stand))continue;
    const made=acceptedLink(proposal,row,review,collection);
    if(made.record)candidates.push(made.record);else refused.push({proposal:row.proposal,reason:made.reason});
  }
  const {home,manifest}=loadBonsai(root,stand),registry=semanticRegistry(root);
  const check=value=>objectsIssues(value,registry,placeChecker(loadWitnessChapters(home,manifest),modules.fragments??null));
  const result=addAcceptedLinks(module,candidates,check);
  for(const item of result.refused)refused.push({proposal:item.record.accepted.proposal,reason:item.reason});
  if(result.added.length){
    const temporary=`${path}.tmp`;
    writeFileSync(temporary,formatObjects(result.module));renameSync(temporary,path);
  }
  // The journal hears what became of each accepted link: the page draws it, the person sees why one was not written.
  const notes=[...result.added.map(record=>({proposal:record.accepted.proposal,text:`Written into bonsai/${stand}/objects.json: ${record.kind} link.`})),
    ...refused.map(item=>({proposal:item.proposal,text:`Not written into bonsai/${stand}/objects.json: ${item.reason}.`}))];
  if(notes.length){
    const at=new Date().toISOString();
    await call('acts',notes.map(note=>({schema:'tos.act.v1',id:noteId(stand,note.proposal),kind:'note',author:{...APPLIER_AUTHOR},
      targets:[`act:${note.proposal}`],grounds:[],intent:note.text.slice(0,280),body:{text:note.text,applier:'bonsai/lib/apply-accepted.mjs',stand},
      parents:[],at,posture:{local_only:true,source:false,reviewed_by_tree:false,canon:false}})));
  }
  for(const record of result.added)log(`written: ${record.form} ${record.kind}`);
  for(const item of refused)log(`not written: act:${item.proposal}: ${item.reason}`);
  for(const item of refused)refusedBefore.add(item.proposal);
  return {key,added:result.added,refused};
}

/** Follow the bridge's event stream and apply after each append, until `signal` aborts. */
export async function followBridge({root,stand,bridge,fetch=globalThis.fetch,log=console.log,signal,retryMs=2000}){
  const refusedBefore=new Set();let key=null;
  const pass=async()=>{try{({key}=await applyAccepted({root,stand,bridge,fetch,key,log,refusedBefore}));}catch(error){key=null;log(`apply: ${error.message}`);}};
  while(!signal?.aborted){
    try{
      key??=await bridgeKey(bridge,stand,fetch);
      await pass();
      const response=await fetch(new URL('/__bridge/v1/events',bridge),{headers:{cookie:key,accept:'text/event-stream'},signal});
      if(!response.ok||!response.body)throw new Error(`events: ${response.status}`);
      const decoder=new TextDecoder();let buffer='';
      for await(const chunk of response.body){
        buffer+=decoder.decode(chunk,{stream:true});
        let end;
        while((end=buffer.indexOf('\n\n'))>=0){const event=buffer.slice(0,end);buffer=buffer.slice(end+2);if(event.startsWith('event: acts'))await pass();}
      }
    }catch(error){if(signal?.aborted)break;key=null;log(`bridge: ${error.message}; again in ${retryMs} ms`);}
    await new Promise(resolve=>setTimeout(resolve,retryMs));
  }
}
