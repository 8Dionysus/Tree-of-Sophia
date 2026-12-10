// Canon forms (TOS-D-0091): what a proposal must fill before the person may accept it into a stand's data.
//
// The forms are declared in access/contracts/canon-forms.v1.json. Each field is written by one of three hands: the
// proposer (an agent or the person), the bonsai (completed from the stand's own modules and the witness it reads),
// or the person's review. A proposal that does not pass its form cannot be accepted: the act desk keeps «Принять»
// closed and names the missing field, and the bonsai's applier refuses it.
//
// The first form is `link`: a relation proposal that names an exact pair of places (change.link). Each end is shown
// as the original's words at the place, with the work, its author, the human locator, the edition or translation it
// is read in, its licence and the revision of its text. The proposer writes only what the bonsai cannot know: the
// kind, both places, a short quotation of each place copied word for word, and the reason; the bonsai completes
// the rest and checks each quotation against the witness.
//
// This module is pure (no Node imports): the stand's act desk runs the proposer's part of the check on the device,
// and the applier runs the whole check with a reader of the witnesses' text.

import FORMS from '../../access/contracts/canon-forms.v1.json' with {type:'json'};
import {isPlace,placeOf,samePlace,readingPair,readingsOfPlace} from './accepted-links.mjs';
import {LINK_KINDS} from './objects-kinds.mjs';

export const CANON_FORMS=FORMS;
export const QUOTE_MIN=8,QUOTE_MAX=400,STATEMENT_MIN=20,STATEMENT_MAX=2000;
const ENDS=['from','to'];

export const at=(value,path)=>path.split('.').reduce((node,key)=>node?.[key],value);
export const text=value=>typeof value==='string'?value.trim():'';
export const chars=value=>Array.from(value).length;

/** The declared form a record must fill, `{form}`; `{form, missing}` when its category has a form it does not name; null when none applies. */
export function formOf(record){
  if(record?.kind!=='proposal')return null;
  const body=record.body??{};
  const forms=FORMS.forms.filter(form=>form.kind===record.kind&&form.category===body.category);
  if(!forms.length)return null;
  const form=forms.find(item=>at(body,item.discriminator)!==undefined);
  if(form)return {form};
  // A category whose form is required (a relation) cannot be accepted without it; another (a reading, a medium)
  // without the form's field leaves as a change packet, as before.
  const required=forms.find(item=>item.required);
  return required?{form:required,missing:required.missing_discriminator}:null;
}

/** Text as compared for a quotation: one Unicode form, one kind of apostrophe, single spaces. */
export function normalizeQuote(value){
  return String(value??'').normalize('NFC').replace(/[’ʼ᾽᾿']/g,'\'').replace(/\s+/g,' ').trim();
}
/** Whether a quotation stands word for word in the text of its place. */
export const quoteHolds=(quote,place)=>Boolean(normalizeQuote(quote))&&normalizeQuote(place).includes(normalizeQuote(quote));

/**
 * The proposer's part of the link form, checked without the stand's data: every problem names the field's path.
 * Runs in the act desk before the bonsai has seen the proposal.
 */
export function proposerProblems(record){
  const found=formOf(record);
  if(!found)return [];
  if(found.missing)return [{path:found.form.discriminator,who:'proposer',problem:found.missing}];
  if(found.form.id!=='link')return [];
  const problems=[],add=(path,problem)=>problems.push({path,who:'proposer',problem});
  const change=record.body?.change??{},link=change.link;
  if(!link||typeof link!=='object'){add('change.link','not an object');return problems;}
  if(!LINK_KINDS.includes(link.kind))add('change.link.kind',`not one of ${LINK_KINDS.join(', ')}`);
  for(const end of ENDS)if(!isPlace(link[end]))add(`change.link.${end}`,'not an exact place {w, u:[first, last], s?, e?} or {w, loc}');
  if(isPlace(link.from)&&isPlace(link.to)&&samePlace(link.from,link.to))add('change.link.to','the same place as change.link.from');
  if(link.readings!==undefined&&!(Array.isArray(link.readings)&&link.readings.length===2&&link.readings.every(id=>typeof id==='string'&&id)))add('change.link.readings','must name two readings');
  for(const end of ENDS){
    const quote=normalizeQuote(link.quotes?.[end]);
    if(!quote)add(`change.link.quotes.${end}`,'missing: copy the original\'s words at the place');
    else if(chars(quote)<QUOTE_MIN||chars(quote)>QUOTE_MAX)add(`change.link.quotes.${end}`,`${chars(quote)} characters; ${QUOTE_MIN}–${QUOTE_MAX} are expected`);
  }
  const statement=text(change.statement);
  if(chars(statement)<STATEMENT_MIN)add('change.statement',`${chars(statement)} characters; at least ${STATEMENT_MIN}: what each place says and why the kind fits`);
  else if(chars(statement)>STATEMENT_MAX)add('change.statement',`more than ${STATEMENT_MAX} characters`);
  if(!Array.isArray(record.grounds)||!record.grounds.length)add('grounds','no ground address');
  if(record.author?.type==='agent'&&!text(record.author?.model))add('author.model','an agent names its model');
  return problems;
}

/** The short name of a licence: the label of a known licence, else its first clause. */
export function shortLicence(value){
  const label=String(value??'');
  const known=label.match(/Creative Commons [A-Za-z-]+ \d(?:\.\d)? [A-Za-z]+|CC[ -]BY(?:-[A-Z]{2})*(?: \d\.\d)?|CC0(?: 1\.0)?|public domain/i);
  if(known)return known[0].replace(/^Creative Commons Attribution-ShareAlike (\d\.\d) International$/i,'CC BY-SA $1').replace(/^Creative Commons Attribution (\d\.\d) International$/i,'CC BY $1');
  return label.split(/[.;(]/)[0].trim().slice(0,80);
}
const shortEdition=value=>String(value??'').split(' (')[0].trim().slice(0,160);

/**
 * The work and its author as the stand names them: from its collection, its places of other works, its field's
 * library, or the witnesses module that shows its own book (TOS-D-0099: whichever of these modules the stand has).
 */
function workOf(ctx,w,place=null){
  const entity=(ctx.collection?.entities??[]).find(item=>item.kind==='work'&&item.id===w);
  if(entity){
    const author=(ctx.collection.entities??[]).find(item=>item.id===entity.author);
    return {id:w,title:entity.title??null,author:author?.title??null};
  }
  const work=ctx.fragments?.works?.[w];
  if(work)return {id:w,title:work.title??null,author:work.author??null};
  const held=ctx.library?.works?.[w];
  if(held){const agent=ctx.library.agents?.[held.agents?.[0]];return {id:w,title:held.title??null,author:agent?.name??null};}
  if(place?.c&&ctx.witnesses?.work)return {id:w,title:ctx.witnesses.work.title??null,author:ctx.witnesses.work.author??null};
  return null;
}

/** The edition or translation a place is read in: the original's witness, its licence and the revision of its text. */
function witnessOf(ctx,place){
  // A place of the stand's own book (a chapter of its witnesses): the original the witnesses module shows.
  if(place.c&&ctx.witnesses?.witnesses&&!ctx.alignment?.works?.[place.w]){
    const manifest=ctx.witnesses,pivot=manifest.pivot,witness=manifest.witnesses?.[pivot];
    if(!witness)return null;
    const part=String(place.c).split('.')[0],source=(witness.sources??[]).find(item=>item.part===part)??null;
    return {label:witness.label??null,language:pivot,version:`${manifest.work?.id??place.w}:${pivot}:${place.c}`,licence:shortLicence(witness.licence??manifest.licence?.id),
      attribution:pickAny(witness.edition)??null,url:manifest.licence?.url??null,revision:source?.sha256??null,held:'witnesses',
      custody:{publication:{edition:pickAny(witness.edition)??null,scan:source?.url??null,holding:source?.holding??null},rights:{licence:manifest.licence?.id??null},sources:(witness.sources??[]).map(item=>item.url).filter(Boolean),refs:[],tree:{expression:(witness.tree??[])[Number(romanIndex(part))]??null}}};
  }
  if(place.loc!==undefined){
    const work=ctx.fragments?.works?.[place.w],witness=work?.witnesses?.[work?.original];
    if(!witness)return null;
    return {label:shortEdition(witness.edition),language:work.original,year:witness.year??null,licence:shortLicence(witness.licence),
      attribution:witness.attribution??null,url:null,revision:null,held:'fragments.json',
      custody:{publication:{edition:witness.edition??null,date:witness.year!=null?String(witness.year):null,scan:witness.url??null},
        rights:{licence:witness.licence??null},sources:witness.sources??[],refs:ctx.fragments?.places?.[place.w]?.[place.loc]?.refs??[]}};
  }
  const original=ctx.alignment?.works?.[place.w]?.original;
  if(!original)return null;
  return {label:original.label??null,language:original.language??null,version:original.versionId??null,licence:shortLicence(original.license?.label),
    attribution:original.attribution??null,url:original.license?.url??null,revision:original.revision??null,
    ...(ctx.custody?{custody:ctx.custody(original.versionId)}:{})};
}

const pickAny=value=>value&&typeof value==='object'?value.en??value.ru??Object.values(value)[0]:value??null;
const ROMAN={I:0,II:1,III:2,IV:3,V:4,VI:5};
const romanIndex=part=>ROMAN[part]??-1;

/**
 * The human locator of a place: its own label, the entry that cites exactly it (a reading's `meta`, a conception's
 * `locus`), the chapter of the stand's witnesses, or the stand's locators module.
 */
function locatorOf(ctx,place){
  if(place.loc!==undefined){
    const label=ctx.fragments?.places?.[place.w]?.[place.loc]?.label;
    return label??null;
  }
  const passage=(ctx.collection?.passages??[]).find(item=>(item.body?.cite??[]).some(cite=>samePlace(cite,place)));
  if(passage?.meta)return passage.meta;
  const anchor=(ctx.profile?.anchors??[]).find(item=>item.locator&&item.cites.some(cite=>samePlace(cite,place)));
  if(anchor)return anchor.locator;
  if(place.c){
    const chapter=(ctx.witnesses?.chapters??[]).find(item=>item.key===place.c);
    if(chapter){const titles=chapter.titles??{};return {ru:`${place.c} · ${titles.ru??titles.de??''}`.trim(),en:`${place.c} · ${titles.en??titles.de??''}`.trim()};}
  }
  const units=ctx.locators?.works?.[place.w]?.units;
  const first=units?.[place.u[0]],last=units?.[place.u[1]];
  if(first)return first===last||!last?first:`${first}–${last}`;
  return null;
}

/**
 * Everything the bonsai completes for one end of a link, and what it cannot. `ctx` holds the stand's
 * `collection`, `alignment`, `fragments`, `locators` and, where the witnesses' text is at hand,
 * `readPlace(place, language) -> {text} | {error} | {unchecked}`.
 */
export function citeEnd(place,ctx,hint=null){
  const missing=[],cite={place:placeOf(place)};
  cite.work=workOf(ctx,place.w,place);
  if(!cite.work?.title)missing.push({field:'work',problem:`the stand names no work ${place.w} in its collection, library, witnesses or places of other works`});
  cite.witness=witnessOf(ctx,place);
  if(!cite.witness?.label)missing.push({field:'witness',problem:`no witness of ${place.w} in the stand's alignment or places of other works`});
  else{
    if(!cite.witness.licence)missing.push({field:'witness',problem:`the witness of ${place.w} names no licence`});
    if(place.loc===undefined&&!cite.witness.revision)missing.push({field:'witness',problem:`the witness of ${place.w} names no revision of its text`});
    // Where the Tree's witnesses are at hand, the full source behind the edition is part of the form.
    if(place.loc===undefined&&ctx.custody&&!cite.witness.custody&&cite.witness.held!=='witnesses')missing.push({field:'witness',problem:`no record of ${cite.witness.version} in ToS/source-witnesses`});
    else if(place.loc===undefined&&ctx.custody&&!cite.witness.custody.publication)missing.push({field:'publication',problem:`the witness record of ${cite.witness.version} names no publication`});
  }
  cite.locator=locatorOf(ctx,place);
  if(!cite.locator)missing.push({field:'locator',problem:`no locator for this place of ${place.w}: run \`node bonsai/lib/cli.mjs locators <stand> --write\` with the corpus at hand`});
  cite.readings=readingsOfPlace(ctx.profile??ctx.collection,place,hint);
  if(!cite.readings.length)missing.push({field:'readings',problem:`no entry of the stand cites this place of ${place.w}`});
  const read=ctx.readPlace?.(place,cite.witness?.language);
  if(read?.text)cite.text=read.text;
  else missing.push({field:'text',problem:read?.unchecked?'the corpus is not in this checkout: `node bonsai/lib/layers.mjs fetch access/public-corpus`':read?.error??'the text of the place is not at hand'});
  return {cite,missing};
}

/**
 * The whole link form of a proposal: the proposer's fields, the bonsai's completion of both ends, each quotation
 * against its place, and the two readings the link joins. `{ok, problems, card}`; `card` is what the person sees
 * and what the written link keeps.
 */
export function checkLinkForm(record,ctx){
  const problems=proposerProblems(record);
  const found=formOf(record);
  if(!found)return {ok:false,problems:[{path:'body.category',who:'proposer',problem:'no canon form applies'}],card:null};
  if(found.form.id!=='link')return {ok:false,problems:[{path:'body.category',who:'proposer',problem:`the ${found.form.id} form is checked by canon-edits.mjs`}],card:null};
  if(problems.some(item=>/^change\.link(\.(from|to))?$/.test(item.path)))return {ok:!problems.length,problems,card:null};
  const change=record.body.change,link=change.link,card={form:'link',version:found.form.version,kind:link.kind,statement:text(change.statement),
    quotes:{from:normalizeQuote(link.quotes?.from),to:normalizeQuote(link.quotes?.to)},
    proposed:{by:{type:record.author?.type??null,id:record.author?.id??null,...(record.author?.model?{model:record.author.model}:{})},at:record.at??null}};
  for(const [index,end] of ENDS.entries()){
    const {cite,missing}=citeEnd(link[end],ctx,link.readings?.[index]??null);
    card[end]=cite;
    for(const item of missing)problems.push({path:`cite.${end}.${item.field}`,who:'bonsai',problem:item.problem});
    if(cite.text&&card.quotes[end]&&!quoteHolds(card.quotes[end],cite.text))
      problems.push({path:`change.link.quotes.${end}`,who:'proposer',problem:'the quotation does not stand word for word in the original at this place'});
  }
  if(card.from.readings.length&&card.to.readings.length){
    const pair=readingPair(ctx.profile??ctx.collection,link);
    if(pair.reason)problems.push({path:'cite.to.readings',who:'bonsai',problem:pair.reason});
  }
  return {ok:!problems.length,problems,card};
}

export const pick=(value,locale)=>value&&typeof value==='object'?value[locale]??value.en??value.ru??Object.values(value)[0]:value;

/** One end as one line: «quotation» — Author, Work, locator · edition (language) · licence. */
export function citationLine(cite,quote,locale='ru'){
  const work=[pick(cite.work?.author,locale),pick(cite.work?.title,locale)].filter(Boolean).join(', ');
  const where=[work,pick(cite.locator,locale)].filter(Boolean).join(' ');
  const witness=[pick(cite.witness?.label,locale),cite.witness?.language?`(${cite.witness.language})`:null].filter(Boolean).join(' ');
  return [`«${quote}»`,[where,witness,cite.witness?.licence].filter(Boolean).join(' · ')].filter(Boolean).join(' — ');
}

/** The compact provenance a written link keeps of each end: the locator and the witness's version and revision. */
export const writtenCite=cite=>({...(cite.locator?{locator:cite.locator}:{}),...(cite.witness?.version?{version:cite.witness.version}:{}),
  ...(cite.witness?.revision?{revision:cite.witness.revision}:{}),...(cite.witness?.held?{held:cite.witness.held}:{})});

/**
 * The record to write for an accepted link proposal, or the reason it is refused: the link passes its whole form
 * first, and keeps what the form found — both quotations, each end's locator and witness revision, who proposed it
 * and when, and the person's decision with its reason. `acceptedLink` builds the link itself.
 */
export function formedLink(proposal,decided,review,ctx,acceptedLink){
  const checked=checkLinkForm(proposal,ctx);
  if(!checked.ok)return {reason:`the link form is not filled: ${checked.problems.map(item=>`${item.path}: ${item.problem}`).join('; ')}`,problems:checked.problems};
  const reason=text(review?.body?.reason);
  if(!reason)return {reason:'the review gives no reason (review.reason)'};
  const made=acceptedLink(proposal,decided,review,ctx.profile??ctx.collection);
  if(!made.record)return made;
  const {card}=checked,{accepted,...rest}=made.record;
  return {record:{...rest,quotes:card.quotes,cite:{from:writtenCite(card.from),to:writtenCite(card.to)},proposed:card.proposed,
    accepted:{...accepted,reason:reason.slice(0,STATEMENT_MAX)}},card};
}

const short=hash=>typeof hash==='string'&&hash.length>16?`${hash.slice(0,12)}…`:hash;
const placeCoordinates=place=>place.loc!==undefined?`${place.w} · ${place.loc}`:`${place.w} · ${place.u[0]===place.u[1]?place.u[0]:`${place.u[0]} – ${place.u[1]}`}${place.s!==undefined||place.e!==undefined?` · ${place.s??0}–${place.e??'∞'}`:''}`;
const TIER_LABELS={
  edition:['Издание','Edition'],holding:['Где хранится экземпляр','Holding'],publication:['Публикация','Publication'],editor:['Редактор или переводчик','Editor or translator'],place:['Место издания','Place'],
  publisher:['Издатель','Publisher'],date:['Год','Year'],language:['Язык','Language'],licence:['Лицензия','Licence'],attribution:['Атрибуция','Attribution'],
  scan:['Скан страницы','Page scan'],description:['Описание источника','Source description'],refs:['Страницы в изданиях','Pages in the editions'],
  coordinates:['Точное место','Exact place'],readings:['Чтения стенда','Readings of the stand'],revision:['Ревизия текста (sha256)','Text revision (sha256)'],
  version:['Версия свидетеля','Witness version'],work:['Произведение в Древе','Work in the Tree'],expression:['Выражение','Expression'],edition_id:['Издание в Древе','Edition in the Tree'],
  item:['Экземпляр','Item'],rights:['Права','Rights'],conditions:['Условия','Conditions'],records:['Записи провенанса','Provenance records'],source:['Исходный файл','Source file'],
  sources:['Источники транскрипции','Transcription sources'],held:['Где хранится текст','Where the text is held'],
};

/**
 * One end of a link in three tiers, for a compact view that opens as far as the reader wants:
 * `essence` (the quotation, the author, the work, the locator — always shown), `edition` (the edition or translation,
 * its publication, language and licence), and `provenance` (the exact place, the Tree's identities, the text's
 * revision, the rights and the records behind them). Each row is `{key, label, value, href?, full?}`.
 */
export function sourceTiers(cite,quote,locale='ru'){
  // Labels in Russian or English; the stand's catalogues translate the English ones into its other languages.
  const ru=locale==='ru',label=key=>(TIER_LABELS[key]??[key,key])[ru?0:1];
  const row=(key,value,extra={})=>value===null||value===undefined||value===''||(Array.isArray(value)&&!value.length)?null:{key,label:label(key),value,...extra};
  const witness=cite?.witness??{},custody=witness.custody??{},publication=custody.publication??{};
  const essence={quote,author:pick(cite?.work?.author,locale)??null,work:pick(cite?.work?.title,locale)??null,locator:pick(cite?.locator,locale)??null};
  const edition=[
    row('edition',pick(witness.label,locale)),row('publication',[publication.title,publication.edition].find(value=>value&&value!==witness.label&&value!==pick(witness.label,locale))??null),
    row('holding',publication.holding),
    row('editor',publication.editor),row('place',publication.place),row('publisher',publication.publisher),row('date',publication.date??(witness.year!=null?String(witness.year):null)),
    row('language',witness.language),row('licence',witness.licence,witness.url?{href:witness.url}:{}),row('attribution',witness.attribution),
    row('scan',publication.scan,publication.scan?{href:publication.scan}:{}),row('description',publication.description),
    row('refs',(custody.refs??[]).map(([language,text])=>`${language}: ${text}`).join(' · ')),
  ].filter(Boolean);
  const tree=custody.tree??{};
  const provenance=[
    row('coordinates',cite?.place?placeCoordinates(cite.place):null),row('readings',(cite?.readings??[]).join(', ')),
    row('version',witness.version),row('revision',short(witness.revision),witness.revision?{full:witness.revision}:{}),row('held',witness.held),
    row('work',tree.work),row('expression',tree.expression),row('edition_id',tree.edition),row('item',tree.item),
    row('rights',[custody.rights?.status,custody.rights?.redistribution,tree.rights].filter(Boolean).join(' · ')),
    row('conditions',(custody.rights?.conditions??[]).join(' ')),
    row('source',custody.source,custody.source?{href:custody.source}:{}),
    row('sources',(custody.sources??[]).join(' · ')),
    row('records',custody.records?.manifest?`${custody.records.manifest.replace(/\/item\.manifest\.json$/,'/')} · ${Object.values(custody.records).map(path=>path.split('/').pop()).join(', ')}`:null),
  ].filter(Boolean);
  return {essence,edition,provenance};
}
