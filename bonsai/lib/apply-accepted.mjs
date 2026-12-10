// The applier of the quest journal (TOS-D-0089, TOS-D-0099), Node only: it follows the person's bridge (`tos bridge`)
// on this machine, reads the proposals the person accepted, and writes each filled canon form into the stand it
// belongs to — an exact link between two places into the stand's objects (or accepted) module, a title, an image's
// words or a fragment into the module that owns them — each checked like every entry of its module. A note in the
// person's journal says what was written or why not, and the stand's page, hearing of that note, draws it.
//
// Every stand is served by the same mechanics: the stand of a proposal is read from the proposal and the stands'
// data (stand-profile.mjs), never from code; one applier follows the whole journal for every bonsai of the checkout.
//
// It runs only in the person's own checkout, against a bridge on a loopback address. It never writes into `ToS/`
// and admits nothing.

import {createHash} from 'node:crypto';
import {readFileSync,renameSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {acceptedLink,acceptedLinksOf,addAcceptedLinks,appendLinksText,formatObjects} from './accepted-links.mjs';
import {formOf,formedLink,text as clean} from './canon-forms.mjs';
import {applyEdit,checkForm,isFormCheck} from './canon-edits.mjs';
import {formatIndented} from './canon-writers.mjs';
import {existsSync} from 'node:fs';
import {dirname} from 'node:path';
import {loadCore} from './core.mjs';
import {fragmentOf,readChapter} from './witnesses.mjs';
import {ACCEPTED_MODULE,acceptedModuleIssues,standOfProposal,standProfile} from './stand-profile.mjs';
import {layoutOf} from './canon-writers.mjs';
import {custodyReader} from './witness-custody.mjs';
import {bonsaiIds,checkBonsai,loadBonsai,loadWitnessChapters,placeChecker,termPlaceReader} from './graft.mjs';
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

/**
 * The original's text at a place of the stand's own book, read from its witnesses' chapters (a place {w, c, u, s?, e?}):
 * the shown text of the pivot over the place's units.
 */
export function chapterPlaceReader(chapters,pivot){
  const read=new Map();
  return place=>{
    if(!place?.c)return null;
    if(!read.has(place.c))read.set(place.c,chapters[place.c]?readChapter(chapters[place.c]):null);
    const chapter=read.get(place.c);
    if(!chapter)return {error:`no chapter ${place.c} in the witnesses`};
    const found=fragmentOf(place,chapter,pivot,{pivot});
    if(!found?.units?.length)return {error:`no place ${JSON.stringify(place.u)} in ${place.c}`};
    return {text:found.units.map(unit=>unit.text.slice(unit.from,unit.to)).join(' ').replace(/\s+/g,' ').trim()};
  };
}

/**
 * What the canon forms read of a stand: all its modules (its core loaded whole), its map of anchors and titled
 * entries, and a reader of the original's text at a place — from the corpus, the places of other works, or the
 * stand's own witnesses.
 */
export function formContext(root,stand,{readPlace=null}={}){
  const {home,manifest,modules}=loadBonsai(root,stand);
  const coreModule=(manifest.modules??[]).find(module=>module.id==='core');
  if(coreModule)modules.core=loadCore(join(home,dirname(coreModule.path)));
  const chapters=modules.witnesses?loadWitnessChapters(home,manifest):{};
  const chapterRead=modules.witnesses?chapterPlaceReader(chapters,modules.witnesses.pivot):()=>null;
  const read=readPlace??termPlaceReader(root,modules.alignment??null,modules.fragments??null);
  const profile=standProfile({stand,manifest,modules});
  // The page's own catalogue goes before the bonsai's: accepted words must agree with it (canon-edits.mjs).
  const pages={},pageCatalog=language=>{
    if(!Object.hasOwn(pages,language)){const path=join(root,'access','web','src','public-research','locales',`${language}.json`);pages[language]=existsSync(path)?JSON.parse(readFileSync(path,'utf8')):null;}
    return pages[language];
  };
  return {stand,manifest,modules,profile,pageCatalog,routes:modules['first-branches']??null,collection:modules.collection??null,alignment:modules.alignment??null,fragments:modules.fragments??null,locators:modules.locators??null,
    media:modules.media??null,field:modules.field??null,library:modules.library??null,witnesses:modules.witnesses??null,custody:custodyReader(root),
    readPlace:(place,language)=>{
      // The stand's own book is read from its witnesses, which are always in the checkout.
      if(place?.c&&modules.witnesses&&!modules.alignment?.works?.[place.w])return chapterRead(place);
      return language?read(place,language):{error:'the witness names no language'};
    }};
}

/** Every stand of the checkout, or the one named: its form context, made once and kept for the pass. */
export function standContexts(root,stand=null,{readPlace=null}={}){
  const stands=stand?[stand]:bonsaiIds(root);
  const made={};
  for(const id of stands)made[id]=formContext(root,id,{readPlace});
  return made;
}
const profilesOf=contexts=>Object.fromEntries(Object.entries(contexts).map(([id,ctx])=>[id,ctx.profile]));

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
  return rows.filter(Boolean).map(row=>row.record??row).filter(isFormCheck)
    .sort((a,b)=>String(b.at).localeCompare(String(a.at)))[0]??null;
}

export async function checkOpenForms({call,contexts=null,owner=null,ctx=null,stand=null,log=()=>{},records=recordReader(call),write=actWriter(call,log)}){
  // One stand's context (`ctx`, `stand`) is a journal of one stand.
  contexts??={[stand??ctx?.stand]:ctx};
  owner??=(record=>standOfProposal(record,profilesOf(contexts)));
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
    // A proposal is checked against the modules of the stand it belongs to, read from the proposal and the data.
    if(!record?.id||!formOf(record))continue;
    const stand=owner(record);
    if(!stand)continue;
    const result=checkForm(record,contexts[stand]);
    const id=formNoteId(record.id,{ok:result.ok,problems:shownProblems(result.problems),card:shownCard(result.card)});
    notes.push({record,result,id,stand});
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
  await write(fresh.map(({record,result,id,stand})=>{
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

/** Where a stand keeps the links the person accepted: its objects module, or its accepted module (TOS-D-0099). */
export function linksModule(root,ctx){
  const declared=(ctx.manifest.modules??[]).find(module=>module.id===ctx.profile.links);
  if(!declared)return null;
  const path=join(root,'bonsai',ctx.stand,declared.path);
  const text=existsSync(path)?readFileSync(path,'utf8'):null;
  const module=text?JSON.parse(text):{schema:ACCEPTED_MODULE.schema,links:[]};
  // The links are added at the end of the module's list, the rest of the file as it is; a file that keeps no such
  // list is not written.
  if(text&&appendLinksText(text,[])===null)throw new Error(`${path} keeps no list of links the applier can add to; it is left as it is`);
  return {id:declared.id,path,module,text:text??formatObjects(module)};
}

/**
 * One pass: every accepted proposal of the journal not yet written is written or refused, once. `stand` limits the
 * pass to one bonsai; without it every bonsai of the checkout is followed, and each proposal goes to its own stand.
 */
export async function applyAccepted({root,stand=null,bridge,fetch=globalThis.fetch,key=null,log=()=>{},refusedBefore=new Set(),readPlace=null}){
  const contexts=standContexts(root,stand,{readPlace}),stands=Object.keys(contexts),known=bonsaiIds(root);
  key??=await bridgeKey(bridge,stands[0],fetch);
  const call=async(path,body)=>{
    const response=await fetch(new URL(`/__bridge/v1/${path}`,bridge),{method:body===undefined?'GET':'POST',
      headers:{cookie:key,...(body===undefined?{}:{'content-type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body)});
    const value=await response.json().catch(()=>null);
    if(!response.ok)throw new Error(`bridge ${path}: ${value?.error??response.status}`);
    return value;
  };
  const records=recordReader(call),write=actWriter(call,log),profiles=profilesOf(contexts),owner=record=>standOfProposal(record,profiles,{known});
  await checkOpenForms({call,contexts,owner,log,records,write});
  // Every accepted proposal, newest first, a page at a time: proposals written or answered earlier stay in the first
  // pages, so a single window would never reach older ones.
  const decided=[];
  for(let offset=0;;offset+=DECIDED_PAGE){
    const page=(await call('query',{view:'decided',limit:DECIDED_PAGE,offset})).proposals??[];
    decided.push(...page);
    if(page.length<DECIDED_PAGE)break;
  }
  const sinks=Object.fromEntries(stands.map(id=>[id,linksModule(root,contexts[id])]));
  const written=new Set(Object.values(sinks).filter(Boolean).flatMap(sink=>acceptedLinksOf(sink.module).map(link=>link.accepted.proposal)));
  const open=decided.filter(row=>!written.has(row.proposal)&&!refusedBefore.has(row.proposal));
  const result={key,added:[],edited:[],refused:[]};
  if(!open.length)return result;
  const byId=new Map(),take=rows=>{for(const row of rows)byId.set(row.record?.id??row.id,row.record??row);};
  take(await records([...new Set(open.flatMap(row=>[row.proposal,row.review]))]));
  // Each proposal goes to its stand; a proposal the journal does not give back is left for a later pass.
  const byStand={};
  for(const row of open){
    const proposal=byId.get(row.proposal);
    if(!proposal)continue;
    const found=formOf(proposal),home=owner(proposal);
    if(!home)continue;
    (byStand[home]??=[]).push({row,proposal,review:byId.get(row.review),found});
  }
  // A proposal the applier already answered (an earlier run refused it) is not answered again.
  take(await records(Object.entries(byStand).flatMap(([home,items])=>items.map(item=>noteId(home,item.row.proposal)))));
  for(const [home,items] of Object.entries(byStand)){
    const fresh=items.filter(item=>!byId.has(noteId(home,item.row.proposal)));
    if(!fresh.length)continue;
    const done=await applyStand({root,stand:home,ctx:contexts[home],sink:sinks[home],items:fresh,write,log});
    result.added.push(...done.added);result.edited.push(...done.edited);result.refused.push(...done.refused);
  }
  for(const item of result.refused)refusedBefore.add(item.proposal);
  return result;
}

/** Write one stand's accepted proposals: its links into its links module, its edit forms into their modules. */
async function applyStand({root,stand,ctx,sink,items,write,log}){
  const candidates=[],refused=[],edits=[];
  for(const {row,proposal,review,found} of items){
    // A filled edit form (a title, an image's words, a fragment) is written below; a proposal without a form stays
    // with the change packet.
    if(found&&!found.missing&&found.form.id!=='link'){edits.push({row,proposal,review});continue;}
    // Only proposals of a missing link are written as links; any other relation change stays with the change packet.
    if(proposal.body?.category!=='relation'||proposal.body?.variant!=='missing'||!proposal.body?.change?.link)continue;
    if(!sink){refused.push({proposal:row.proposal,reason:`the stand ${stand} keeps no links between places (no objects or accepted module)`});continue;}
    // The link passes its whole canon form before it is written (TOS-D-0091).
    const made=formedLink(proposal,row,review,ctx,acceptedLink);
    if(made.record)candidates.push(made.record);else refused.push({proposal:row.proposal,reason:made.reason});
  }
  let added=[];
  if(sink&&candidates.length){
    const {home,manifest}=loadBonsai(root,stand),places=placeChecker(loadWitnessChapters(home,manifest),ctx.fragments??null);
    const check=sink.id==='objects'?value=>objectsIssues(value,semanticRegistry(root),places):value=>acceptedModuleIssues(value,ctx.profile,places);
    const made=addAcceptedLinks(sink.module,candidates,check);
    for(const item of made.refused)refused.push({proposal:item.record.accepted.proposal,reason:item.reason});
    const next=made.added.length?appendLinksText(sink.text,made.added):sink.text;
    if(next===null){for(const record of made.added)refused.push({proposal:record.accepted.proposal,reason:`${sink.path} keeps no list of links the applier can add to`});}
    else{
      if(made.added.length){const temporary=`${sink.path}.tmp`;writeFileSync(temporary,next);renameSync(temporary,sink.path);}
      sink.module=made.module;sink.text=next;added=made.added;
    }
  }
  const edited=writeEdits({root,stand,ctx,edits,refused});
  const file=sink?sink.path.slice(join(root,'bonsai',stand).length+1):'objects.json';
  // The journal hears what became of each accepted change: the page draws it, the person sees why one was not written.
  const notes=[...added.map(record=>({proposal:record.accepted.proposal,text:`Written into bonsai/${stand}/${file}: ${record.kind} link.`})),
    ...edited.map(item=>({proposal:item.proposal,text:`Written into bonsai/${stand}/${item.files.join(', ')}: ${item.summary}.`})),
    ...refused.map(item=>({proposal:item.proposal,text:`Not written into bonsai/${stand}: ${item.reason}.`}))];
  if(notes.length){
    const at=new Date().toISOString();
    await write(notes.map(note=>({schema:'tos.act.v1',id:noteId(stand,note.proposal),kind:'note',author:{...APPLIER_AUTHOR},
      targets:[`act:${note.proposal}`],grounds:[],intent:note.text.slice(0,280),body:{text:note.text,applier:'bonsai/lib/apply-accepted.mjs',stand},
      parents:[],at,posture:{local_only:true,source:false,reviewed_by_tree:false,canon:false}})));
  }
  for(const record of added)log(`written: ${record.form} ${record.kind}`);
  for(const item of edited)log(`written: act:${item.proposal} ${item.summary}`);
  for(const item of refused)log(`not written: act:${item.proposal}: ${item.reason}`);
  return {added,edited,refused};
}

/**
 * Write the accepted edit forms into the modules that own them, each checked first: its whole form, the review's
 * reason, and then the bonsai's own check, which must find no problem the edit adds. Each edit builds on the last.
 */
export function writeEdits({root,stand,ctx,edits,refused}){
  if(!edits.length)return [];
  const home=join(root,'bonsai',stand),{manifest}=loadBonsai(root,stand);
  const pathOf=id=>{const module=(manifest.modules??[]).find(item=>item.id===id);return module?join(home,module.path):null;};
  // Each module is written in the layout its own file is kept in, read from the file (canon-writers.mjs).
  const layouts={},layout=id=>{
    if(Object.hasOwn(layouts,id))return layouts[id];
    const path=pathOf(id);
    if(!path||!existsSync(path))return layouts[id]=null;
    const found=layoutOf(readFileSync(path,'utf8'));
    if(!found)throw new Error(`${path} is not in the layout the applier writes; it is left as it is`);
    return layouts[id]=found;
  };
  for(const id of ['collection','media','first-branches'])layout(id);
  const before=new Set(checkBonsai(root,stand).problems);
  const state={},catalogs={},touched=new Set(),done=[];
  const current=()=>{const modules={...ctx.modules,...state};return {...ctx,...state,modules,routes:modules['first-branches']??ctx.routes??null,profile:standProfile({stand,manifest:ctx.manifest,modules})};};
  const catalogPath=language=>join(root,'bonsai','locales',`${language}.json`);
  const catalog=language=>catalogs[language]??=JSON.parse(readFileSync(catalogPath(language),'utf8'));
  // Decisions are applied in the order they were made, so a later decision on the same words is the one that stands.
  const ordered=edits.map((edit,index)=>({edit,index})).sort((a,b)=>String(a.edit.review?.at??'').localeCompare(String(b.edit.review?.at??''))||b.index-a.index).map(item=>item.edit);
  let now=current();
  for(const {row,proposal,review} of ordered){
    // The words of an edit form are the form itself: a correction is a new, corrected proposal, not an edit of the
    // decision that the applier would have to guess how to apply.
    if(review?.body?.decision==='accept-with-edit'){refused.push({proposal:row.proposal,reason:'accept-with-edit does not apply to an edit form: propose the corrected form instead'});continue;}
    const checked=checkForm(proposal,now);
    if(!checked.ok){refused.push({proposal:row.proposal,reason:`the ${checked.card?.form??'edit'} form is not filled: ${checked.problems.map(item=>`${item.path}: ${item.problem}`).join('; ')}`});continue;}
    if(!clean(review?.body?.reason)){refused.push({proposal:row.proposal,reason:'the review gives no reason (review.reason)'});continue;}
    const made=applyEdit(proposal,now);
    if(made.reason){refused.push({proposal:row.proposal,reason:made.reason});continue;}
    const overrides=made.modules??{};
    // A module the applier cannot write in its own layout is not changed.
    const unwritable=Object.keys(overrides).filter(id=>id==='core'||!layout(id));
    if(unwritable.length){refused.push({proposal:row.proposal,reason:`the applier does not write ${unwritable.join(', ')} of ${stand}`});continue;}
    // A catalogue that already translates the English words otherwise is not overwritten.
    const clash=Object.entries(made.catalogs).flatMap(([language,entries])=>Object.entries(entries)
      .filter(([english,words])=>Object.hasOwn(catalog(language),english)&&catalog(language)[english]!==words).map(([english])=>`${language} already translates «${english}» otherwise`));
    if(clash.length){refused.push({proposal:row.proposal,reason:clash.join('; ')});continue;}
    const fresh=checkBonsai(root,stand,{overrides:{...state,...overrides}}).problems.filter(problem=>!before.has(problem));
    if(fresh.length){refused.push({proposal:row.proposal,reason:fresh.slice(0,5).join('; ')});continue;}
    Object.assign(state,overrides);now=current();
    const files=Object.keys(overrides).map(id=>pathOf(id).slice(home.length+1));
    for(const id of Object.keys(overrides))touched.add(id);
    for(const [language,entries] of Object.entries(made.catalogs)){Object.assign(catalog(language),entries);touched.add(`locale:${language}`);files.push(`../locales/${language}.json`);}
    done.push({proposal:row.proposal,summary:made.summary,files});
  }
  const write=(path,content)=>{const temporary=`${path}.tmp`;writeFileSync(temporary,content);renameSync(temporary,path);};
  for(const id of touched){
    if(id.startsWith('locale:')){const language=id.slice(7);write(catalogPath(language),formatIndented(catalogs[language]));}
    else write(pathOf(id),layout(id)(state[id]));
  }
  Object.assign(ctx,state,{modules:now.modules,profile:now.profile,routes:now.routes});
  return done;
}

/** Follow the bridge's event stream and apply after each append, until `signal` aborts. */
export async function followBridge({root,stand,bridge,fetch=globalThis.fetch,log=console.log,signal,retryMs=2000}){
  const refusedBefore=new Set();let key=null;
  const pass=async()=>{try{({key}=await applyAccepted({root,stand,bridge,fetch,key,log,refusedBefore}));}catch(error){key=null;log(`apply: ${error.message}`);}};
  while(!signal?.aborted){
    try{
      // The key is given by a stand's page: the named stand's, or the first of the checkout when every stand is followed.
      key??=await bridgeKey(bridge,stand??bonsaiIds(root)[0],fetch);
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
