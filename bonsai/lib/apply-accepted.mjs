// The applier of accepted links (TOS-D-0089), Node only: it follows the person's bridge (`tos bridge`) on this
// machine, reads the proposals the person accepted, and writes each exact link between two places into the stand's
// `objects.json` (bonsai/lib/accepted-links.mjs), checked like every link of the module. A note in the person's
// journal says what was written or why not, and the stand's page, hearing of that note, draws the link.
//
// It runs only in the person's own checkout, against a bridge on a loopback address, and writes only the links of
// one stand's objects module. It never writes into `ToS/`, admits nothing, and changes no other module.

import {createHash} from 'node:crypto';
import {readFileSync,renameSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {acceptedLink,acceptedLinksOf,addAcceptedLinks,formatObjects,proposalForStand} from './accepted-links.mjs';
import {formOf,formedLink,text as clean} from './canon-forms.mjs';
import {applyEdit,checkForm} from './canon-edits.mjs';
import {formatCollection,formatIndented} from './canon-writers.mjs';
import {existsSync} from 'node:fs';
import {custodyReader} from './witness-custody.mjs';
import {checkBonsai,loadBonsai,loadWitnessChapters,placeChecker,termPlaceReader} from './graft.mjs';
import {objectsIssues,semanticRegistry} from './objects.mjs';

const LOOPBACK=new Set(['127.0.0.1','localhost','[::1]']);

/** The one note the applier writes for a proposal. */
export const noteId=(stand,proposal)=>{const plain=`applied-${stand}-${proposal}`;return plain.length<=128?plain:`applied-sha256-${createHash('sha256').update(`${stand}\n${proposal}`).digest('hex')}`;};
/** The note that carries a proposal's form check: one per distinct result, so a later check after a filled gap is a new note. */
export const formNoteId=(proposal,result)=>`form-${createHash('sha256').update(`${proposal}\u0000${JSON.stringify(result)}`).digest('hex').slice(0,32)}`;
const SHOWN_TEXT=600;
const DECIDED_PAGE=1000,REVIEW_PAGE=1000;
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

/** What the canon forms read of a stand: its modules and a reader of the original's text at a place. */
export function formContext(root,stand,{readPlace=null}={}){
  const {modules}=loadBonsai(root,stand);
  const read=readPlace??termPlaceReader(root,modules.alignment,modules.fragments);
  const pages={},pageCatalog=language=>{
    if(!Object.hasOwn(pages,language)){const path=join(root,'access','web','src','public-research','locales',`${language}.json`);pages[language]=existsSync(path)?JSON.parse(readFileSync(path,'utf8')):null;}
    return pages[language];
  };
  return {pageCatalog,collection:modules.collection,routes:modules['first-branches']??null,alignment:modules.alignment,fragments:modules.fragments,locators:modules.locators??null,media:modules.media??null,custody:custodyReader(root),
    readPlace:(place,language)=>language?read(place,language):{error:'the witness names no language'}};
}

/** The form card as a note keeps it: the places' text shortened for the desk, the rest as checked. */
const shorten=value=>Array.from(value).slice(0,SHOWN_TEXT).join('');
const SHOWN_PROBLEMS=40,SHOWN_LIST=24,CARD_BYTES=24576;
const bytesOf=value=>Buffer.byteLength(JSON.stringify(value??null));
/**
 * A note is one journal record, and a record has a size limit (64 KiB) that a proposal's card can pass when its
 * lists are long: the card keeps the first entries of each list, and only the form when even that is too large.
 * The desk reads what is missing from the proposal itself; `truncated` says that it must.
 */
const shownCard=card=>{
  if(!card)return card;
  const shown={...card,...Object.fromEntries(['from','to','place'].filter(end=>card[end]?.text).map(end=>[end,{...card[end],text:shorten(card[end].text)}]))};
  if(bytesOf(shown)<=CARD_BYTES)return shown;
  const lists=Object.fromEntries(Object.entries(shown).filter(([,value])=>Array.isArray(value)&&value.length>SHOWN_LIST).map(([key,value])=>[key,value.slice(0,SHOWN_LIST)]));
  const cut={...shown,...lists,truncated:true};
  return bytesOf(cut)<=CARD_BYTES?cut:{form:card.form??null,truncated:true};
};
/** The problems a note keeps: the first of them, and how many more the proposal has. */
const shownProblems=problems=>problems.length<=SHOWN_PROBLEMS?problems
  :[...problems.slice(0,SHOWN_PROBLEMS),{path:'form',who:'checker',problem:`${problems.length-SHOWN_PROBLEMS} more problems are not listed`}];

/**
 * The form check of every open proposal that has a canon form, answered in the journal once per result: the desk
 * shows its card and keeps «Принять» closed until the check passes.
 */
/**
 * Records by ID, asked in batches of the bridge's window: the bridge answers at most `max_window_records` IDs a
 * request (given by hello) and drops the rest without an error.
 */
export function recordReader(call){
  let size=null;
  return async ids=>{
    size??=Math.max(1,Number((await call('hello').catch(()=>null))?.window)||100);
    const rows=[];
    for(let at=0;at<ids.length;at+=size)rows.push(...((await call('records',{ids:ids.slice(at,at+size)})).rows??[]));
    return rows;
  };
}

/**
 * Appends acts in batches whose serialized size stays inside the bridge's request limit (`body` in hello, the
 * profile's `max_body_bytes`): one request over it is refused whole with 413, and a pass that cannot write its form
 * notes would never reach the accepted changes behind them. An act larger than the room alone goes alone.
 */
export function actWriter(call,log=()=>{}){
  let room=null;
  return async acts=>{
    room??=Math.max(1024,Math.floor((Number((await call('hello').catch(()=>null))?.body)||4194304)*0.75));
    const answers=[];
    let batch=[],size=2;
    // The bridge appends in order and stops at the first act it refuses, still answering 200: the refusal is logged
    // and the acts after it are sent again, so one bad note does not keep the rest of the pass out of the journal.
    const send=async()=>{
      let rest=batch;batch=[];size=2;
      while(rest.length){
        const answer=await call('acts',rest);answers.push(answer);
        const index=Number(answer?.failure?.index);
        if(!answer?.failure||!Number.isInteger(index)||index<0||index>=rest.length)break;
        log(`not appended: ${rest[index]?.id}: ${answer.failure.error}`);
        rest=rest.slice(index+1);
      }
    };
    for(const act of acts){
      const bytes=Buffer.byteLength(JSON.stringify(act))+1;
      if(batch.length&&size+bytes>room)await send();
      batch.push(act);size+=bytes;
    }
    await send();
    return answers;
  };
}

/** The newest form note on a proposal, null when it has none; it throws when the bridge cannot say. */
async function latestFormNote(call,proposal,records=recordReader(call)){
  const found=await call('query',{view:'target',address:`act:${proposal}`,limit:50});
  if(!Array.isArray(found?.acts))throw new Error('no target view');
  const ids=found.acts.filter(act=>act.kind==='note'&&!act.withdrawn).map(act=>act.id);
  if(!ids.length)return null;
  const rows=await records(ids);
  return rows.filter(Boolean).map(row=>row.record??row).filter(act=>act?.kind==='note'&&act.body?.form)
    .sort((a,b)=>String(b.at).localeCompare(String(a.at)))[0]??null;
}

export async function checkOpenForms({call,ctx,log=()=>{},stand,records=recordReader(call),write=actWriter(call,log)}){
  // Every open group, a page at a time: checking a proposal does not move its group, so one page would keep
  // returning the same groups and leave the rest unchecked.
  const groups=[];
  for(let offset=0;;offset+=REVIEW_PAGE){
    const page=(await call('query',{view:'review',limit:REVIEW_PAGE,offset})).groups??[];
    groups.push(...page);
    if(page.length<REVIEW_PAGE)break;
  }
  const ids=[...new Set(groups.flatMap(group=>group.open??[]))];
  if(!ids.length)return [];
  const rows=await records(ids);
  const notes=[];
  for(const row of rows){
    const record=row.record??row;
    // Only the owning stand's applier checks a proposal: another stand's modules would fail it for not being theirs.
    if(!record?.id||!formOf(record)||!proposalForStand(record,stand))continue;
    const result=checkForm(record,ctx);
    const id=formNoteId(record.id,{ok:result.ok,problems:shownProblems(result.problems),card:shownCard(result.card)});
    notes.push({record,result,id});
  }
  if(!notes.length)return [];
  const known=new Set((await records(notes.map(note=>note.id))).filter(Boolean).map(row=>(row.record??row).id));
  // A result is new when it differs from the proposal's latest form note, not from every note it ever had: a check
  // that fails and then passes again (an edit made and reverted) is answered again, under an ID chained to the last.
  // The card is part of the result: words replaced or sources changed under an open proposal are shown again.
  const same=(note,result)=>note&&note.body?.ok===result.ok&&JSON.stringify(note.body?.problems??[])===JSON.stringify(shownProblems(result.problems))
    &&JSON.stringify(note.body?.card??null)===JSON.stringify(shownCard(result.card)??null);
  const fresh=[];
  for(const note of notes){
    const latest=await latestFormNote(call,note.record.id,records).catch(()=>undefined);
    if(latest===undefined){if(!known.has(note.id))fresh.push(note);continue;}
    if(same(latest,note.result))continue;
    fresh.push(known.has(note.id)?{...note,id:formNoteId(note.record.id,{ok:note.result.ok,problems:shownProblems(note.result.problems),card:shownCard(note.result.card),after:latest?.id??null})}:note);
  }
  if(!fresh.length)return [];
  const at=new Date().toISOString();
  await write(fresh.map(({record,result,id})=>{
    const form=formOf(record).form.id;
    const text=result.ok?`The ${form} form is filled: its places, words and sources are checked.`
      :`The ${form} form is not filled: ${result.problems.map(item=>`${item.path}: ${item.problem}`).join('; ')}`;
    return {schema:'tos.act.v1',id,kind:'note',author:{...APPLIER_AUTHOR},targets:[`act:${record.id}`],grounds:[],intent:text.slice(0,280),
      body:{text:text.slice(0,4000),form,version:1,ok:result.ok,problems:shownProblems(result.problems),card:shownCard(result.card),checker:form==='link'?'bonsai/lib/canon-forms.mjs':'bonsai/lib/canon-edits.mjs',stand},
      parents:[],at,posture:{local_only:true,source:false,reviewed_by_tree:false,canon:false}};
  }));
  for(const note of fresh)log(`form ${note.result.ok?'filled':'not filled'}: act:${note.record.id}`);
  return fresh;
}

/** One pass: every accepted proposal of the journal not yet written is written or refused, once. */
export async function applyAccepted({root,stand,bridge,fetch=globalThis.fetch,key=null,log=()=>{},refusedBefore=new Set(),readPlace=null}){
  key??=await bridgeKey(bridge,stand,fetch);
  const call=async(path,body)=>{
    const response=await fetch(new URL(`/__bridge/v1/${path}`,bridge),{method:body===undefined?'GET':'POST',
      headers:{cookie:key,...(body===undefined?{}:{'content-type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body)});
    const value=await response.json().catch(()=>null);
    if(!response.ok)throw new Error(`bridge ${path}: ${value?.error??response.status}`);
    return value;
  };
  const ctx=formContext(root,stand,{readPlace}),records=recordReader(call),write=actWriter(call,log);
  await checkOpenForms({call,ctx,log,stand,records,write});
  // Every accepted proposal, newest first, a page at a time: proposals written or answered earlier stay in the first
  // pages, so a single window would never reach older ones.
  const decided=[];
  for(let offset=0;;offset+=DECIDED_PAGE){
    const page=(await call('query',{view:'decided',limit:DECIDED_PAGE,offset})).proposals??[];
    decided.push(...page);
    if(page.length<DECIDED_PAGE)break;
  }
  // A stand without an objects module (one of images and words only) still takes its edit forms; links wait for one.
  const path=join(root,'bonsai',stand,'objects.json'),text=existsSync(path)?readFileSync(path,'utf8'):null,module=text===null?null:JSON.parse(text);
  if(module&&formatObjects(module)!==text)throw new Error(`${path} is not in the layout the applier writes; it is left as it is`);
  const written=new Set(module?acceptedLinksOf(module).map(link=>link.accepted.proposal):[]);
  let open=decided.filter(row=>!written.has(row.proposal)&&!refusedBefore.has(row.proposal));
  if(!open.length)return {key,added:[],edited:[],refused:[]};
  const ids=[...new Set(open.flatMap(row=>[row.proposal,row.review,noteId(stand,row.proposal)]))],byId=new Map();
  for(const row of await records(ids))byId.set(row.record?.id??row.id,row.record??row);
  // A proposal the applier already answered (an earlier run refused it) is not answered again.
  open=open.filter(row=>!byId.has(noteId(stand,row.proposal)));
  const {modules}=loadBonsai(root,stand);
  const candidates=[],refused=[],edits=[];
  for(const row of open){
    const proposal=byId.get(row.proposal),review=byId.get(row.review);
    // A proposal the journal does not give back cannot be placed at any stand: it is left for a later pass.
    if(!proposal)continue;
    // A filled edit form (a title, an image's words, a fragment) is written below; a proposal without a form stays
    // with the change packet.
    const found=formOf(proposal);
    if(found&&!found.missing&&found.form.id!=='link'){if(proposalForStand(proposal,stand))edits.push({row,proposal,review});continue;}
    // Only proposals that make an exact link for this stand are this applier's; the rest stay with the change packet
    // or with the applier of their own stand.
    // Only proposals of a missing link are written; any other relation change stays with the change packet, unanswered.
    if(proposal.body?.category!=='relation'||proposal.body?.variant!=='missing'||!proposal.body?.change?.link||!proposalForStand(proposal,stand))continue;
    // The link passes its whole canon form before it is written (TOS-D-0091).
    if(!module){refused.push({proposal:row.proposal,reason:'the stand keeps no objects module for links'});continue;}
    const made=formedLink(proposal,row,review,ctx,acceptedLink);
    if(made.record)candidates.push(made.record);else refused.push({proposal:row.proposal,reason:made.reason});
  }
  const {home,manifest}=loadBonsai(root,stand),registry=semanticRegistry(root);
  const check=value=>objectsIssues(value,registry,placeChecker(loadWitnessChapters(home,manifest),modules.fragments??null));
  const result=module?addAcceptedLinks(module,candidates,check):{module:null,added:[],refused:[]};
  for(const item of result.refused)refused.push({proposal:item.record.accepted.proposal,reason:item.reason});
  if(result.added.length){
    const temporary=`${path}.tmp`;
    writeFileSync(temporary,formatObjects(result.module));renameSync(temporary,path);
  }
  const edited=writeEdits({root,stand,ctx,edits,refused});
  // The journal hears what became of each accepted change: the page draws it, the person sees why one was not written.
  const notes=[...result.added.map(record=>({proposal:record.accepted.proposal,text:`Written into bonsai/${stand}/objects.json: ${record.kind} link.`})),
    ...edited.map(item=>({proposal:item.proposal,text:`Written into bonsai/${stand}/${item.files.join(', ')}: ${item.summary}.`})),
    ...refused.map(item=>({proposal:item.proposal,text:`Not written into bonsai/${stand}: ${item.reason}.`}))];
  if(notes.length){
    const at=new Date().toISOString();
    await write(notes.map(note=>({schema:'tos.act.v1',id:noteId(stand,note.proposal),kind:'note',author:{...APPLIER_AUTHOR},
      targets:[`act:${note.proposal}`],grounds:[],intent:note.text.slice(0,280),body:{text:note.text,applier:'bonsai/lib/apply-accepted.mjs',stand},
      parents:[],at,posture:{local_only:true,source:false,reviewed_by_tree:false,canon:false}})));
  }
  for(const record of result.added)log(`written: ${record.form} ${record.kind}`);
  for(const item of edited)log(`written: act:${item.proposal} ${item.summary}`);
  for(const item of refused)log(`not written: act:${item.proposal}: ${item.reason}`);
  for(const item of refused)refusedBefore.add(item.proposal);
  return {key,added:result.added,edited,refused};
}

/**
 * Write the accepted edit forms into the modules that own them, each checked first: its whole form, the review's
 * reason, and then the bonsai's own check, which must find no problem the edit adds. Each edit builds on the last.
 */
export function writeEdits({root,stand,ctx,edits,refused}){
  if(!edits.length)return [];
  const home=join(root,'bonsai',stand),{manifest}=loadBonsai(root,stand);
  const pathOf=id=>{const module=(manifest.modules??[]).find(item=>item.id===id);return module?join(home,module.path):null;};
  const layouts={collection:formatCollection,media:formatIndented,'first-branches':value=>`${JSON.stringify(value)}\n`};
  for(const id of Object.keys(layouts)){
    const path=pathOf(id);if(!path||!existsSync(path))continue;
    if(layouts[id](JSON.parse(readFileSync(path,'utf8')))!==readFileSync(path,'utf8'))throw new Error(`${path} is not in the layout the applier writes; it is left as it is`);
  }
  const before=new Set(checkBonsai(root,stand).problems);
  const state=Object.fromEntries(Object.entries({collection:ctx.collection,media:ctx.media,'first-branches':ctx.routes}).filter(([,value])=>value!==undefined&&value!==null)),catalogs={},touched=new Set(),done=[];
  const view=()=>({...ctx,...state,routes:state['first-branches']??ctx.routes??null});
  const catalogPath=language=>join(root,'bonsai','locales',`${language}.json`);
  const catalog=language=>catalogs[language]??=JSON.parse(readFileSync(catalogPath(language),'utf8'));
  // Decisions are applied in the order they were made, so a later decision on the same words is the one that stands.
  const ordered=edits.map((edit,index)=>({edit,index})).sort((a,b)=>String(a.edit.review?.at??'').localeCompare(String(b.edit.review?.at??''))||b.index-a.index).map(item=>item.edit);
  for(const {row,proposal,review} of ordered){
    // The words of an edit form are the form itself: a correction is a new, corrected proposal, not an edit of the
    // decision that the applier would have to guess how to apply.
    if(review?.body?.decision==='accept-with-edit'){refused.push({proposal:row.proposal,reason:'accept-with-edit does not apply to an edit form: propose the corrected form instead'});continue;}
    const checked=checkForm(proposal,view());
    if(!checked.ok){refused.push({proposal:row.proposal,reason:`the ${checked.card?.form??'edit'} form is not filled: ${checked.problems.map(item=>`${item.path}: ${item.problem}`).join('; ')}`});continue;}
    if(!clean(review?.body?.reason)){refused.push({proposal:row.proposal,reason:'the review gives no reason (review.reason)'});continue;}
    const made=applyEdit(proposal,view());
    if(made.reason){refused.push({proposal:row.proposal,reason:made.reason});continue;}
    // A catalogue that already translates the English words otherwise is not overwritten.
    const clash=Object.entries(made.catalogs).flatMap(([language,entries])=>Object.entries(entries)
      .filter(([english,words])=>Object.hasOwn(catalog(language),english)&&catalog(language)[english]!==words).map(([english])=>`${language} already translates «${english}» otherwise`));
    if(clash.length){refused.push({proposal:row.proposal,reason:clash.join('; ')});continue;}
    const overrides={...(made.collection?{collection:made.collection}:{}),...(made.media?{media:made.media}:{}),...(made.routes?{'first-branches':made.routes}:{})};
    const fresh=checkBonsai(root,stand,{overrides:{...state,...overrides}}).problems.filter(problem=>!before.has(problem));
    if(fresh.length){refused.push({proposal:row.proposal,reason:fresh.slice(0,5).join('; ')});continue;}
    Object.assign(state,overrides);
    const files=Object.keys(overrides).map(id=>pathOf(id).slice(home.length+1));
    for(const id of Object.keys(overrides))touched.add(id);
    for(const [language,entries] of Object.entries(made.catalogs)){Object.assign(catalog(language),entries);touched.add(`locale:${language}`);files.push(`../locales/${language}.json`);}
    done.push({proposal:row.proposal,summary:made.summary,files});
  }
  const write=(path,content)=>{const temporary=`${path}.tmp`;writeFileSync(temporary,content);renameSync(temporary,path);};
  for(const id of touched){
    if(id.startsWith('locale:')){const language=id.slice(7);write(catalogPath(language),formatIndented(catalogs[language]));}
    else write(pathOf(id),layouts[id](state[id]));
  }
  Object.assign(ctx,{collection:state.collection,media:state.media,routes:state['first-branches']??ctx.routes});
  return done;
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
