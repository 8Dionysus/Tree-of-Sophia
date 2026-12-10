// Canon forms of the stand's own words (TOS-D-0097): a reading's title, the words of an image (its screen reader
// text and caption), and the fragment a reading shows. Like the link form (canon-forms.mjs, TOS-D-0091), each is
// filled by the proposer, completed by the bonsai and decided by the person; a form that is not filled cannot be
// accepted, and the applier writes a filled one into the module that owns it, in that module's layout.
//
// `checkForm` and `formProblems` are the one entry for every form: the act desk and the applier call them and never
// a single form's checker. `applyEdit` makes the change a filled form describes on copies of the modules.
//
// Pure (no Node imports): the desk runs the proposer's part on the device.

import {BONSAI_LOCALES} from './locale-tag.mjs';
import {at,chars,checkLinkForm,citeEnd,formOf,normalizeQuote,proposerProblems as linkProblems,STATEMENT_MAX,STATEMENT_MIN,text} from './canon-forms.mjs';
import {isPlace,placeOf,samePlace} from './accepted-links.mjs';

export const TITLE_MIN=2,TITLE_MAX=120,ALT_MIN=10,ALT_MAX=250,CAPTION_MAX=200,EDGE_MIN=8,EDGE_MAX=200;
const MEDIA_ROLES_SHAPE=['subject','image','role'];

/** Every language of the stand filled, each within bounds: the problems, by language. */
function wordsProblems(path,value,{min=1,max,optional=false}={}){
  if(value===undefined&&optional)return [];
  if(!value||typeof value!=='object'||Array.isArray(value))return [{path,problem:`not an object of languages (${BONSAI_LOCALES.join(', ')})`}];
  const problems=[];
  for(const language of BONSAI_LOCALES){
    const words=text(value[language]);
    if(!words)problems.push({path:`${path}.${language}`,problem:'missing'});
    else if(chars(words)<min||chars(words)>max)problems.push({path:`${path}.${language}`,problem:`${chars(words)} characters; ${min}–${max} are expected`});
  }
  return problems;
}
const statementProblems=change=>{
  const words=text(change?.statement);
  if(chars(words)<STATEMENT_MIN)return [{path:'change.statement',problem:`${chars(words)} characters; at least ${STATEMENT_MIN}: what the place says and why the change fits`}];
  if(chars(words)>STATEMENT_MAX)return [{path:'change.statement',problem:`more than ${STATEMENT_MAX} characters`}];
  return [];
};
const recordProblems=record=>[
  ...(!Array.isArray(record.grounds)||!record.grounds.length?[{path:'grounds',problem:'no ground address'}]:[]),
  ...(record.author?.type==='agent'&&!text(record.author?.model)?[{path:'author.model',problem:'an agent names its model'}]:[]),
];
const edge=(path,value)=>{
  const words=normalizeQuote(value);
  if(!words)return [{path,problem:'missing: copy the original\'s words'}];
  return chars(words)<EDGE_MIN||chars(words)>EDGE_MAX?[{path,problem:`${chars(words)} characters; ${EDGE_MIN}–${EDGE_MAX} are expected`}]:[];
};

/** The proposer's part of any form, checked without the stand's data. */
export function formProblems(record){
  const found=formOf(record);
  if(!found)return [];
  if(found.missing||found.form.id==='link')return linkProblems(record);
  const change=record.body?.change??{},own=[];
  if(found.form.id==='title'){
    const title=change.title;
    if(!text(title?.reading))own.push({path:'change.title.reading',problem:'missing'});
    if(title?.step!==undefined&&!text(title.step))own.push({path:'change.title.step',problem:'empty'});
    if(!text(title?.from?.ru)&&!text(title?.from?.en))own.push({path:'change.title.from',problem:'missing: the title as it stands now'});
    own.push(...wordsProblems('change.title.to',title?.to,{min:TITLE_MIN,max:TITLE_MAX}));
    if(title?.from&&title?.to&&text(title.from.ru)===text(title.to.ru)&&text(title.from.en)===text(title.to.en))own.push({path:'change.title.to',problem:'the same as the title now'});
  }else if(found.form.id==='caption'){
    const caption=change.caption,use=caption?.use;
    if(!use||MEDIA_ROLES_SHAPE.some(key=>!text(use[key])))own.push({path:'change.caption.use',problem:'not {subject, image, role}'});
    own.push(...wordsProblems('change.caption.alt',caption?.alt,{min:ALT_MIN,max:ALT_MAX}));
    own.push(...wordsProblems('change.caption.caption',caption?.caption,{min:1,max:CAPTION_MAX,optional:true}));
    if(!Array.isArray(caption?.basis)||!caption.basis.length||!caption.basis.every(item=>typeof item==='string'&&item))own.push({path:'change.caption.basis',problem:'name the fields of the provider\'s record the words rest on'});
  }else if(found.form.id==='fragment'){
    const fragment=change.fragment;
    if(!text(fragment?.reading))own.push({path:'change.fragment.reading',problem:'missing'});
    if(fragment?.index!==undefined&&!(Number.isInteger(fragment.index)&&fragment.index>=0))own.push({path:'change.fragment.index',problem:'not a whole number from 0'});
    if(!isPlace(fragment?.from))own.push({path:'change.fragment.from',problem:'not an exact place'});
    if(!isPlace(fragment?.to))own.push({path:'change.fragment.to',problem:'not an exact place'});
    if(isPlace(fragment?.from)&&isPlace(fragment?.to)){
      if(samePlace(fragment.from,fragment.to))own.push({path:'change.fragment.to',problem:'the same place as now'});
      else if(fragment.from.w!==fragment.to.w)own.push({path:'change.fragment.to',problem:'another work: a fragment keeps its work'});
    }
    own.push(...edge('change.fragment.opening',fragment?.opening),...edge('change.fragment.closing',fragment?.closing));
  }
  return [...own,...statementProblems(change),...recordProblems(record)].map(item=>({...item,who:'proposer'}));
}

/** A reading of the collection and, when named, its step: where a title or a fragment lives. */
/**
 * The page's own catalogue goes before the bonsai's (access/web/src/public-research/locale.mjs): English words it
 * already translates would be shown in its words, not the accepted ones, so such words must agree with it.
 */
function shadowProblems(path,words,ctx){
  const problems=[],english=text(words?.en);
  if(!english||typeof ctx?.pageCatalog!=='function')return problems;
  for(const language of BONSAI_LOCALES){
    if(['ru','en'].includes(language)||!text(words[language]))continue;
    const catalog=ctx.pageCatalog(language);
    if(catalog&&Object.hasOwn(catalog,english)&&catalog[english]!==text(words[language]))
      problems.push({path:`${path}.${language}`,who:'proposer',problem:`the page already shows «${catalog[english]}» for «${english}»: use those words or other English words`});
  }
  return problems;
}
/**
 * Whether a note is the bonsai applier's form check: written by the person's own applier session (an agent cannot
 * append a note as a person) and naming one of the bonsai's checkers. A note anyone else writes with the same body
 * is a remark, never a check: the desk would otherwise open «Принять» on it.
 */
export const FORM_CHECKERS=Object.freeze(['bonsai/lib/canon-forms.mjs','bonsai/lib/canon-edits.mjs']);
export const isFormCheck=act=>act?.kind==='note'&&!!act.body?.form&&act.author?.type==='human'&&act.author?.session==='bonsai-apply'
  &&FORM_CHECKERS.includes(act.body?.checker);
const sameWords=(a,b)=>text(a?.ru)===text(b?.ru)&&text(a?.en)===text(b?.en);
/** The reading's nodes on the routes of the first branches, and the title they show. */
const routeNodesOf=(routes,reading)=>(routes?.branches??[]).flatMap(branch=>(branch.nodes??[]).filter(node=>node.id===reading));
const routeTitleOf=(routes,reading)=>routeNodesOf(routes,reading)[0]?.title??null;
export function readingOf(collection,reading,step){
  const passage=(collection?.passages??[]).find(item=>item.id===reading);
  if(!passage)return null;
  if(step===undefined||step===null)return {passage,node:passage};
  const found=(passage.readingSteps??[]).find(item=>item.id===step);
  return found?{passage,node:found}:null;
}
const shown=(value,limit=320)=>{const all=Array.from(String(value??''));return all.length>limit?`${all.slice(0,limit).join('').trimEnd()}…`:all.join('');};

/** The reading's locator after a fragment changes: the proposer's words, else the new place's own locator. */
function nextMeta(node,cites,target,cite){
  if(!node.meta)return null;
  if(text(target.meta?.ru)&&text(target.meta?.en))return {ru:text(target.meta.ru),en:text(target.meta.en)};
  if(cites.length>1)return null;
  const locator=cite?.locator;
  if(typeof locator==='string'&&locator)return {ru:locator,en:locator};
  return locator&&text(locator.ru)&&text(locator.en)?{ru:text(locator.ru),en:text(locator.en)}:null;
}

/** The use of an image media.json binds, its image and its work. */
export function mediaUseOf(media,use){
  const index=(media?.uses??[]).findIndex(item=>item.subject===use?.subject&&item.image===use?.image&&item.role===use?.role);
  if(index<0)return null;
  const image=media.images?.[use.image],work=image?media.works?.[image.work]:null;
  return {index,use:media.uses[index],image,work};
}

/** The provider's record of a work in tiers for the desk: what it is, who holds it, its rights and its sources. */
export const RECORD_LABELS={holder:['Хранитель','Holder'],inventory:['Инвентарный номер','Inventory number'],classification:['Вид','Kind'],
  materials:['Материалы','Materials'],size:['Размер, мм','Size, mm'],series:['Серия','Series'],rights:['Права изображения','Image rights'],
  record:['Запись поставщика','Provider record'],service:['Сервис изображения','Image service'],observed:['Наблюдение','Observed'],
  digest:['Дайджест записи (sha256)','Record digest (sha256)'],depicts:['Изображает','Depicts']};
export function recordTiers(found,locale='ru'){
  const ru=locale==='ru',row=(key,_,value,extra={})=>value===null||value===undefined||value===''?null:{key,label:RECORD_LABELS[key][ru?0:1],value,...extra};
  const work=found?.work??{},image=found?.image??{};
  const title=(work.titles??[]).find(item=>item.role==='title')??work.titles?.[0];
  return {
    essence:{title:title?.text??null,language:title?.language??null,made:work.made?.[0]?.text??null,dating:work.dating?.source_wording?.text??work.dating?.value??null},
    edition:[
      row('holder',['Хранитель','Holder'],work.holder),row('inventory',['Инвентарный номер','Inventory number'],work.inventory),
      row('classification',['Вид','Kind'],(work.classification??[]).join(', ')),row('materials',['Материалы','Materials'],(work.materials??[]).join(', ')),
      row('size',['Размер, мм','Size, mm'],Array.isArray(work.size_mm)?work.size_mm.join(' × '):null),
      row('series',['Серия','Series'],(work.titles??[]).filter(item=>item.role==='series').map(item=>item.text).join(' · ')),
      row('rights',['Права изображения','Image rights'],image.rights?.label,image.rights?.statement?{href:image.rights.statement}:{}),
    ].filter(Boolean),
    provenance:[
      row('record',['Запись поставщика','Provider record'],work.record,work.record?{href:work.record}:{}),
      row('service',['Сервис изображения','Image service'],image.service,image.service?{href:image.service}:{}),
      row('observed',['Наблюдение','Observed'],work.observed?.at??null),
      row('digest',['Дайджест записи (sha256)','Record digest (sha256)'],work.observed?.record_sha256?`${work.observed.record_sha256.slice(0,12)}…`:null,{full:work.observed?.record_sha256}),
      row('depicts',['Изображает','Depicts'],(work.depicts??[]).join(' · ')),
    ].filter(Boolean),
  };
}

/**
 * The whole form of a proposal: the proposer's part, the bonsai's completion and the checks against the stand's
 * modules. `{ok, problems, card}` for every form; the link form is checked by canon-forms.mjs. `ctx` is the one
 * the link form reads, with `media`.
 */
export function checkForm(record,ctx){
  const found=formOf(record);
  if(!found)return {ok:false,problems:[{path:'body.category',who:'proposer',problem:'no canon form applies'}],card:null};
  if(found.missing||found.form.id==='link')return checkLinkForm(record,ctx);
  const problems=formProblems(record),change=record.body.change,bonsai=(path,problem)=>problems.push({path,who:'bonsai',problem});
  const proposed={by:{type:record.author?.type??null,id:record.author?.id??null,...(record.author?.model?{model:record.author.model}:{})},at:record.at??null};
  const card={form:found.form.id,version:found.form.version,statement:text(change.statement),proposed};
  if(found.form.id==='title'||found.form.id==='fragment'){
    const target=change[found.form.id]??{},where=readingOf(ctx.collection,target.reading,target.step);
    card.reading={id:target.reading??null,step:target.step??null};
    if(!where){bonsai(`change.${found.form.id}.reading`,`no reading ${target.reading}${target.step?` with a step ${target.step}`:''} in the collection`);return {ok:false,problems,card};}
    card.reading.title=where.node.title??null;
    const cites=where.node.body?.cite??[];
    if(found.form.id==='title'){
      // A reading on a route of the first branches is shown on the map by its route title: the form changes the title
      // its `from` names, the reading's own or the route's, and the card says which.
      const now=where.node.title??{},route=target.step?null:routeTitleOf(ctx.routes,target.reading);
      const on=target.from&&!sameWords(target.from,now)&&route&&sameWords(target.from,route)?'route':'reading';
      if(target.from&&on==='reading'&&!sameWords(target.from,now))
        problems.push({path:'change.title.from',who:'proposer',problem:route?`the title is now «${now.ru??''}» / «${now.en??''}»; on the map «${route.ru??''}» / «${route.en??''}»`:`the title is now «${now.ru??''}» / «${now.en??''}»`});
      card.from=on==='route'?route:now;card.to=target.to??null;card.on=on;
      problems.push(...shadowProblems('change.title.to',target.to,ctx));
      // The title names what its reading's place says: that place must stand with all its sources, like a link's end.
      const place=cites[0];
      if(!place)bonsai('cite.place','the reading cites no place');
      else{
        const {cite,missing}=citeEnd(place,ctx,target.reading);card.place=cite;card.excerpt=cite.text?shown(cite.text):null;
        for(const item of missing.filter(entry=>entry.field!=='readings'))bonsai(`cite.place.${item.field}`,item.problem);
      }
    }else{
      const index=target.index??0,current=cites[index];
      if(!current){bonsai('change.fragment.index',`the reading has no citation ${index}`);return {ok:false,problems,card};}
      if(isPlace(target.from)&&!samePlace(current,target.from))problems.push({path:'change.fragment.from',who:'proposer',problem:`the reading cites ${JSON.stringify(placeOf(current))} now`});
      card.index=index;
      // The reading names its places in `meta`, and the stand binds the reading to its source by it: it changes with
      // the fragment. One place gives it from the new place's locator; several need the proposer's words.
      if(where.node.meta&&cites.length>1&&(!text(target.meta?.ru)||!text(target.meta?.en)))
        problems.push({path:'change.fragment.meta',who:'proposer',problem:`the reading names its places «${where.node.meta.ru??''}» / «${where.node.meta.en??''}»: give its locator after the change`});
      card.meta={now:where.node.meta??null,next:null};
      // The words being replaced are shown with their sources too, so the person sees what goes.
      const {cite:before,missing:gone}=citeEnd(current,ctx,target.reading);card.from=before;
      for(const item of gone.filter(entry=>entry.field!=='readings'))bonsai(`cite.from.${item.field}`,item.problem);
      if(isPlace(target.to)){
        const {cite,missing}=citeEnd(target.to,ctx,target.reading);
        card.to=cite;card.opening=normalizeQuote(target.opening);card.closing=normalizeQuote(target.closing);
        card.meta.next=nextMeta(where.node,cites,target,cite);
        for(const item of missing.filter(entry=>entry.field!=='readings'))bonsai(`cite.to.${item.field}`,item.problem);
        if(cite.text){
          const body=normalizeQuote(cite.text);
          if(card.opening&&!body.startsWith(card.opening))problems.push({path:'change.fragment.opening',who:'proposer',problem:'the new fragment does not open with these words'});
          if(card.closing&&!body.endsWith(card.closing))problems.push({path:'change.fragment.closing',who:'proposer',problem:'the new fragment does not close with these words'});
        }
      }
    }
  }else if(found.form.id==='caption'){
    const target=change.caption??{},use=mediaUseOf(ctx.media,target.use);
    // A malformed basis is the proposer's problem, already named: the record is read only by well formed fields.
    const basis=Array.isArray(target.basis)?[...new Set(target.basis.filter(field=>typeof field==='string'&&field))]:[];
    card.use=target.use??null;card.alt=target.alt??null;card.caption=target.caption??null;card.basis=basis;
    problems.push(...shadowProblems('change.caption.alt',target.alt,ctx),...(target.caption?shadowProblems('change.caption.caption',target.caption,ctx):[]));
    // The catalogue is keyed by the English words: an alt and a caption with the same English but other translations
    // would share one entry, and the screen reader would be given the caption's translation.
    if(target.caption&&text(target.alt?.en)&&text(target.alt.en)===text(target.caption.en))
      for(const language of BONSAI_LOCALES)if(!['ru','en'].includes(language)&&text(target.alt[language])!==text(target.caption[language]))
        problems.push({path:`change.caption.caption.${language}`,who:'proposer',problem:'the caption has the alt\'s English words but other words in this language: one catalogue entry cannot hold both'});
    if(!use){bonsai('change.caption.use','no such use of an image in media.json');return {ok:false,problems,card};}
    card.record=recordTiers(use,'en');const kept=file=>file?.sha256?{sha256:file.sha256,width:file.width??null,height:file.height??null}:null;
    card.image={service:use.image?.service??null,api:use.image?.api??null,width:use.image?.width??null,height:use.image?.height??null,file:kept(use.image?.file),preview:kept(use.image?.preview)};
    card.now={alt:use.use.alt??null,caption:use.use.caption??null};
    for(const field of basis)if(at(use.work,field)===undefined||at(use.work,field)===null)problems.push({path:'change.caption.basis',who:'proposer',problem:`the provider's record has no ${field}`});
    card.grounds=basis.map(field=>({field,value:at(use.work,field)})).filter(item=>item.value!==undefined&&item.value!==null)
      .map(item=>({field:item.field,value:typeof item.value==='object'?item.value.text??item.value.source_wording?.text??JSON.stringify(item.value):String(item.value)}));
  }
  return {ok:!problems.length,problems,card};
}

/**
 * The change a filled form makes, on copies of the modules it touches: `{collection?, media?, catalogs?, summary}`,
 * or `{reason}`. `catalogs` maps a language to the entries its bonsai catalogue gains (English form → words).
 */
export function applyEdit(record,ctx){
  const found=formOf(record);
  if(!found||found.missing||found.form.id==='link')return {reason:'not an edit form'};
  const change=record.body.change,catalogs={};
  let clash=null;
  const addWords=words=>{for(const language of BONSAI_LOCALES)if(!['ru','en'].includes(language)&&text(words?.[language])){
    const catalog=catalogs[language]??={},key=text(words.en);
    if(key in catalog&&catalog[key]!==text(words[language]))clash??=`the ${language} words for "${key}" differ within the form`;
    catalog[key]=text(words[language]);
  }};
  const two=words=>({ru:text(words.ru),en:text(words.en)});
  if(found.form.id==='title'||found.form.id==='fragment'){
    const collection=structuredClone(ctx.collection),target=change[found.form.id],where=readingOf(collection,target.reading,target.step);
    if(!where)return {reason:`no reading ${target.reading}`};
    // A step lives twice in a reading that has an argument: in readingSteps and in argument.steps, which the reference
    // article prefers. The twin with the same ID takes the same change, or the article would keep showing the old words.
    const twin=target.step?(where.passage.argument?.steps??[]).find(item=>item.id===target.step)??null:null;
    if(found.form.id==='title'){
      const now=where.node.title??{},nodes=target.step?[]:routeNodesOf(ctx.routes,target.reading);
      if(nodes.length&&sameWords(target.from,nodes[0].title)&&!sameWords(target.from,now)){
        const routes=structuredClone(ctx.routes);addWords(target.to);
        for(const node of routeNodesOf(routes,target.reading))if(sameWords(node.title,target.from))node.title=two(target.to);
        return {routes,catalogs,summary:`route title of ${target.reading}`};
      }
      where.node.title=two(target.to);addWords(target.to);
      if(twin)twin.title=two(target.to);
      return {collection,catalogs,summary:`title of ${target.reading}${target.step?`/${target.step}`:''}`};
    }
    const index=target.index??0;
    if(!where.node.body?.cite?.[index])return {reason:`no citation ${index}`};
    const meta=nextMeta(where.node,where.node.body.cite,target,citeEnd(target.to,ctx,target.reading).cite);
    if(where.node.meta&&!meta)return {reason:`the locator of ${target.reading} after the change is not known`};
    const was=JSON.stringify(where.node.body.cite[index]);
    where.node.body.cite[index]=placeOf(target.to);
    if(twin?.body?.cite?.[index]&&JSON.stringify(twin.body.cite[index])===was)twin.body.cite[index]=placeOf(target.to);
    if(meta)where.node.meta=meta;
    return {collection,catalogs,summary:`fragment of ${target.reading}${target.step?`/${target.step}`:''}`};
  }
  if(found.form.id==='caption'){
    const media=structuredClone(ctx.media),use=mediaUseOf(media,change.caption.use);
    if(!use)return {reason:'no such use of an image'};
    use.use.alt=two(change.caption.alt);addWords(change.caption.alt);
    if(change.caption.caption){use.use.caption=two(change.caption.caption);addWords(change.caption.caption);}
    if(clash)return {reason:clash};
    return {media,catalogs,summary:`words of ${use.use.image} as ${use.use.role} of ${use.use.subject}`};
  }
  return {reason:`no applier for the ${found.form.id} form`};
}
