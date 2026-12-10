// The canon form of a proposal at the act desk (TOS-D-0091): the person sees each end of a link as its quotation with
// the work, locator, edition and licence, and «Принять» stays closed until the form is filled. The proposer's part is
// checked here on the device; the bonsai's part (the sources, the locators, each quotation against the witness's
// text) comes from the bonsai's applier as a note on the proposal, at the person's bridge with their checkout.
// The forms of the stand's own words (TOS-D-0097) are shown the same way: a title as «Было → Станет» in every
// language over the place its reading cites, an image's words over the image and its provider's record, a fragment
// as the old place and the new one.
import {formOf,sourceTiers} from '../../../../bonsai/lib/canon-forms.mjs';
import {formProblems,isFormCheck,RECORD_LABELS} from '../../../../bonsai/lib/canon-edits.mjs';
import FORMS from '../../../contracts/canon-forms.v1.json' with {type:'json'};
import {localeText} from './locale.mjs';
import {imageSources} from './media-view.mjs';
import {bonsaiTranslation} from '../../../../bonsai/lib/locales.mjs';

const FIELD_LABELS=new Map(FORMS.forms.flatMap(form=>form.fields.map(field=>[field.path,field.label])));
const labelOf=(path,locale)=>{
  const key=path.replace(/^cite\.(from|to)\./,'cite.*.');
  const lang=path.match(/^(change\.\w+\.\w+)\.([a-z]{2}(?:-[A-Za-z]+)?)$/);
  if(lang&&!FIELD_LABELS.has(path)&&FIELD_LABELS.has(lang[1]))return `${labelOf(lang[1],locale)} (${lang[2]})`;
  const label=FIELD_LABELS.get(path)??FIELD_LABELS.get(key);
  const end=/^cite\.from|quotes\.from|link\.from/.test(path)?1:/^cite\.to|quotes\.to|link\.to/.test(path)?2:0;
  const name=label?(locale==='ru'?label.ru:localeText(label.en,locale)):path;
  return key.startsWith('cite.*')&&end?`${name} (${locale==='ru'?'место':localeText('place',locale)} ${end})`:name;
};

// The checker's problems in the person's language, by their pattern; an unknown one is shown as written.
const PROBLEMS_RU=[
  [/^the page already shows «(.*)» for «(.*)»: use those words or other English words$/,(_,shown,en)=>`страница уже показывает «${shown}» для «${en}»: возьмите эти слова или другие английские`],
  [/^the caption has the alt's English words but other words in this language.*$/,()=>'у подписи те же английские слова, что у текста для экранного чтения, но другие в этом языке: одна запись каталога не вместит обе'],
  [/^missing: copy the original's words at the place$/,()=>'нет: скопируйте слова подлинника в этом месте'],
  [/^(\d+) characters; at least (\d+): .*$/,(_,n,min)=>`${n} знаков; нужно не меньше ${min}: что говорит каждое место и почему подходит вид связи`],
  [/^(\d+) characters; (\d+)–(\d+) are expected$/,(_,n,a,b)=>`${n} знаков; нужно ${a}–${b}`],
  [/^the quotation does not stand word for word in the original at this place$/,()=>'цитаты нет дословно в подлиннике этого места'],
  [/^not one of .*$/,()=>'не из видов связей стенда'],
  [/^not an exact place.*$/,()=>'не точное место: {w, u:[первая, последняя], s?, e?} или {w, loc}'],
  [/^the same place as change\.link\.from$/,()=>'то же место, что и место 1'],
  [/^no ground address$/,()=>'нет ни одного основания'],
  [/^an agent names its model$/,()=>'агент не назвал свою модель'],
  [/^the corpus is not in this checkout.*$/,()=>'корпуса нет в этой копии: node bonsai/lib/layers.mjs fetch access/public-corpus'],
  [/^no locator for this place.*$/,()=>'нет локатора места: node bonsai/lib/cli.mjs locators <стенд> --write'],
  [/^no reading of the stand cites this place.*$/,()=>'ни одно чтение стенда не цитирует это место'],
  [/^no entry of the stand cites this place.*$/,()=>'ни одна запись стенда не цитирует это место'],
  [/^(?:from|to) .* is not cited by any entry of the stand (\S+)$/,(_,stand)=>`это место не цитирует ни одна запись стенда ${stand}`],
  [/^both places belong to one entry only$/,()=>'оба места — в одной и той же записи'],
  [/^no titled entry (\S+).* in the stand$/,(_,id)=>`на стенде нет записи ${id} с заголовком`],
  [/^no entry citing places (\S+).* in the stand$/,(_,id)=>`на стенде нет записи ${id} с местами текста`],
  [/^the name is now «(.*)» \/ «(.*)»$/,(_,ru,en)=>`сейчас имя «${ru}» / «${en}»`],
  [/^the entry names its places «(.*)»: give its locator after the change$/,(_,now)=>`запись называет свои места «${now}»: укажите место в издании после правки`],
  [/^the stand (\S+) keeps no links between places.*$/,(_,stand)=>`стенд ${stand} не хранит связей между местами`],
  [/^the review gives no reason.*$/,()=>'у решения нет причины'],
  [/^missing$/,()=>'не заполнено'],
  [/^empty$/,()=>'пусто'],
  [/^missing: the title as it stands now$/,()=>'нет: заголовок, как он стоит сейчас'],
  [/^the same as the title now$/,()=>'то же, что сейчас'],
  [/^the title is now «(.*)» \/ «(.*)»; on the map «(.*)» \/ «(.*)»$/,(_,ru,en,mru,men)=>`сейчас заголовок «${ru}» / «${en}»; на карте «${mru}» / «${men}»`],
  [/^the title is now «(.*)» \/ «(.*)»$/,(_,ru,en)=>`сейчас заголовок «${ru}» / «${en}»`],
  [/^not an object of languages.*$/,()=>'нужны все языки стенда: ru, en, es, de, zh-Hans'],
  [/^more than (\d+) characters$/,(_,n)=>`больше ${n} знаков`],
  [/^(\d+) characters; at least (\d+): what the place says and why the change fits$/,(_,n,min)=>`${n} знаков; нужно не меньше ${min}: что говорит место и почему правка верна`],
  [/^not \{subject, image, role\}$/,()=>'нужно {subject, image, role} из media.json'],
  [/^name the fields of the provider's record the words rest on$/,()=>'назовите поля записи поставщика, на которые опираются слова'],
  [/^the provider's record has no (.*)$/,(_,field)=>`в записи поставщика нет поля ${field}`],
  [/^no such use of an image in media\.json$/,()=>'такого изображения в media.json нет'],
  [/^not a whole number from 0$/,()=>'нужно целое число от 0'],
  [/^not an exact place$/,()=>'не точное место'],
  [/^the same place as now$/,()=>'то же место, что сейчас'],
  [/^another work: a fragment keeps its work$/,()=>'другое произведение: фрагмент остаётся в своём'],
  [/^missing: copy the original's words$/,()=>'нет: скопируйте слова подлинника'],
  [/^the new fragment does not open with these words$/,()=>'новый фрагмент начинается не с этих слов'],
  [/^the new fragment does not close with these words$/,()=>'новый фрагмент кончается не этими словами'],
  [/^the reading cites (.*) now$/,(_,place)=>`сейчас чтение цитирует ${place}`],
  [/^the reading has no citation (\d+)$/,(_,n)=>`у чтения нет цитаты ${n}`],
  [/^no reading (\S+).* in the collection$/,(_,id)=>`в коллекции нет чтения ${id}`],
  [/^no canon form applies$/,()=>'ни одна каноническая форма не подходит'],
  [/^the reading names its places «(.*)» \/ «(.*)»: give its locator after the change$/,(_,now)=>`чтение называет свои места «${now}»: укажите его место в издании после правки`],
];
export const problemText=(problem,locale)=>{
  if(locale!=='ru')return problem;
  for(const [pattern,say] of PROBLEMS_RU){const match=String(problem).match(pattern);if(match)return say(...match);}
  return problem;
};

/** The newest form note the bonsai wrote on a proposal, from the acts that target it. */
export const formNote=acts=>(acts??[]).filter(Boolean).map(act=>act.record??act).filter(isFormCheck)
  .sort((a,b)=>String(b.at).localeCompare(String(a.at)))[0]??null;

/**
 * The form state of a group's proposals: whether a form applies, whether it is filled, and what is missing.
 * `notes` maps a proposal's ID to its newest form note. Without a note the bonsai has not checked the form yet:
 * the form is not filled, and the person is told why.
 */
export function formState(records,notes=new Map()){
  const formed=records.filter(record=>formOf(record));
  if(!formed.length)return {applies:false,ok:true,problems:[],card:null};
  const problems=[];let card=null,pending=false;
  for(const record of formed){
    const own=formProblems(record);
    problems.push(...own.map(item=>({...item,proposal:record.id})));
    const note=notes.get(record.id);
    if(!note){if(!own.length)pending=true;continue;}
    card??=note.body.card??null;
    if(!note.body.ok)for(const item of note.body.problems??[])
      if(!problems.some(known=>known.proposal===record.id&&known.path===item.path))problems.push({...item,proposal:record.id});
  }
  return {applies:true,ok:!problems.length&&!pending,pending,problems,card,record:formed[0]};
}

const TEXT={
  filled:['Форма заполнена: оба места, цитаты и источники проверены','The form is filled: both places, their quotations and their sources are checked'],
  filledTitle:['Форма заполнена: заголовок на всех языках, место чтения проверено','The form is filled: the title in every language, the place of the reading is checked'],
  filledName:['Форма заполнена: имя на всех языках','The form is filled: the name in every language'],
  filledWords:['Форма заполнена: заголовок на всех языках','The form is filled: the title in every language'],
  filledCaption:['Форма заполнена: слова изображения на всех языках опираются на запись поставщика','The form is filled: the words of the image in every language rest on the provider\'s record'],
  filledFragment:['Форма заполнена: новое место найдено в подлиннике, начало и конец совпадают','The form is filled: the new place is found in the original, its opening and closing hold'],
  missing:['Нельзя принять — форма не заполнена:','Cannot be accepted — the form is not filled:'],
  pending:['Бонсай ещё не проверил источники. Принять можно у вашего моста с запущенным применителем (access/web/tools/local-loop.sh).','The bonsai has not checked the sources yet. It can be accepted at your bridge with the applier running (access/web/tools/local-loop.sh).'],
  reason:['Обоснование','Reason'],
  kinds:{repeats:['повторяет','repeats'],varies:['варьирует','varies'],develops:['развивает','develops'],contrasts:['противопоставлено','contrasts with'],
    echoes:['отзывается','echoes'],answers:['отвечает','answers'],recalls:['напоминает','recalls'],prepares:['подготавливает','prepares']},
  who:{proposer:['предлагающий','proposer'],bonsai:['бонсай','bonsai'],review:['решение','review']},
};

const MORE={noQuote:['цитата места не дана','no quotation of the place'],edition:['Издание','Edition'],provenance:['Провенанс','Provenance'],place:['место','place']};

/**
 * One end of a link as a source card that opens as far as the reader wants: the quotation and its byline always,
 * then the edition (publication, language, licence, scan), then the provenance (the exact place, the Tree's
 * identities, the text's revision, the rights and their records).
 */
function sourceCard(doc,el,{cite,quote,place,index,locale}){
  const ru=locale==='ru',say=pair=>ru?pair[0]:localeText(pair[1],locale);
  const tiers=cite?sourceTiers(cite,quote,ru?'ru':locale):{essence:{quote,author:null,work:place?.w??null,locator:place?.loc??null},edition:[],provenance:[]};
  const card=el('figure','ad-source');card.dataset.end=String(index);
  const words=el('blockquote','ad-source-quote',tiers.essence.quote||say(MORE.noQuote));
  if(!tiers.essence.quote)words.dataset.empty='true';
  if(cite?.witness?.language)words.lang=cite.witness.language;
  const byline=el('figcaption','ad-source-byline');
  const mark=el('span','ad-source-mark',String(index));mark.setAttribute('aria-label',`${say(MORE.place)} ${index}`);
  byline.append(mark);
  for(const [cls,value] of [['ad-source-author',tiers.essence.author],['ad-source-work',tiers.essence.work],['ad-source-locator',tiers.essence.locator]])
    if(value)byline.append(el('span',cls,value));
  card.append(words,byline);
  const chips=el('p','ad-source-chips');
  const label=tiers.edition.find(item=>item.key==='edition')?.value??'';
  for(const key of ['edition','date','language','licence']){
    const row=tiers.edition.find(item=>item.key===key);
    if(row&&!(key==='date'&&label.includes(row.value)))chips.append(el('span','ad-chip',row.value));
  }
  if(chips.childNodes.length)card.append(chips);
  const tier=(name,rows)=>{
    if(!rows.length)return null;
    const more=el('details',`ad-source-more ad-source-${name}`),summary=el('summary','',say(MORE[name])),list=el('dl','ad-source-rows');
    for(const row of rows){
      const value=el('dd');
      if(row.href){const link=el('a','',row.value);link.href=row.href;link.target='_blank';link.rel='noopener noreferrer';value.append(link);}
      else value.textContent=row.value;
      if(row.full)value.title=row.full;
      if(name==='provenance'&&!['readings','conditions'].includes(row.key))value.className='ad-mono';
      else if(String(row.value).length>140)value.className='ad-long';
      list.append(el('dt','',ru?row.label:localeText(row.label,locale)),value);
    }
    more.append(summary,list);return more;
  };
  const edition=tier('edition',tiers.edition),provenance=tier('provenance',tiers.provenance);
  if(edition)card.append(edition);
  if(provenance)(edition??card).append(provenance);
  return card;
}

const WORDS={was:['Было','Was'],becomes:['Станет','Becomes'],alt:['Текст для экранного чтения','Screen reader text'],caption:['Подпись','Caption'],
  grounds:['Опора в записи','Basis in the record'],record:['Запись поставщика','Provider record'],reading:['Чтение','Reading'],
  citation:['цитата','citation'],opening:['начинается','opens'],closing:['кончается','closes'],cited:['Место чтения','Place of the reading'],locator:['Место чтения в издании','Locator of the reading']};
const LANGS=['ru','en','es','de','zh-Hans'];
const shortText=(value,limit=320)=>{const all=Array.from(String(value??''));return all.length>limit?`${all.slice(0,limit).join('').trimEnd()}…`:all.join('');};
const localized=(value,locale)=>value&&typeof value==='object'?(value[locale]??value.en??value.ru??''):'';

/** Was → becomes, one row a language: the person's language first, the rest folded below. */
function diffTable(el,say,{was,becomes,locale}){
  const order=[locale,...LANGS.filter(lang=>lang!==locale)].filter(lang=>LANGS.includes(lang));
  const table=el('div','ad-diff');
  const head=el('div','ad-diff-row ad-diff-head');head.append(el('span',''),el('span','',say(WORDS.was)),el('span','',say(WORDS.becomes)));
  table.append(head);
  const row=lang=>{
    const line=el('div','ad-diff-row');line.dataset.lang=lang;
    // The modules keep Russian and English; another language's words stand in the bonsai's catalogue, keyed by the English.
    const before=was?.[lang]??(was?.en?bonsaiTranslation(was.en,lang):undefined);
    const old=el('span','ad-diff-was',before??'—');
    if(!before)old.dataset.empty='true';
    const fresh=el('span','ad-diff-new',becomes?.[lang]??'—');if(!becomes?.[lang])fresh.dataset.empty='true';
    old.lang=lang;fresh.lang=lang;
    line.append(el('span','ad-diff-lang',lang),old,fresh);return line;
  };
  table.append(row(order[0]));
  const rest=order.slice(1);
  if(rest.length){
    const more=el('details','ad-source-more ad-diff-more');more.append(el('summary','',rest.join(' · ')));
    for(const lang of rest)more.append(row(lang));
    table.append(more);
  }
  return table;
}

/**
 * Where an edit lives, as the person reads it (TOS-D-0099): the kind of entry on its stand (a reading, a conception,
 * an area, a person's name) and its words now; the entry's ID stays one hover away.
 */
function entryLabel(el,say,{card,change,locale,extra=''}){
  const where=el('p','ad-form-where'),kind=card?.reading?.kind,id=[change.reading,change.step].filter(Boolean).join(' › ');
  const title=card?.reading?.title?localized(card.reading.title,locale==='ru'?'ru':locale):'';
  const name=el('span',title?'ad-form-entry':'ad-mono',`${title||id}${extra}`);
  if(title)name.title=id;
  where.append(el('span','ad-label',kind?say([kind.ru,kind.en]):say(WORDS.reading)),name);
  return where;
}

function titleView(doc,el,say,{state,card,locale}){
  const change=state.record?.body?.change?.title??{};
  const wrap=el('div','ad-form-edit');wrap.dataset.form='title';
  const where=entryLabel(el,say,{card,change,locale});
  wrap.append(where,diffTable(el,say,{was:card?.from??change.from,becomes:card?.to??change.to,locale}));
  if(card?.place){
    const cited=el('div','ad-form-cited');cited.append(el('span','ad-label',say(WORDS.cited)));
    cited.append(sourceCard(doc,el,{cite:card.place,quote:card.excerpt??'',place:null,index:1,locale}));
    wrap.append(cited);
  }
  return wrap;
}

function captionView(doc,el,say,{state,card,locale}){
  const change=state.record?.body?.change?.caption??{},ru=locale==='ru';
  const wrap=el('div','ad-form-edit');wrap.dataset.form='caption';
  const figure=el('figure','ad-media');
  const image=card?.image;
  // The image as the stand shows it: an IIIF service fitted to the card, or the preview the stand keeps in its layers.
  const sources=image&&(image.api==='file'?image.preview?.sha256&&image.file?.sha256:image.service)?imageSources(image,{box:240}):null;
  if(sources){
    const img=el('img','ad-media-image');img.src=sources.src;if(sources.srcset)img.srcset=sources.srcset;if(sources.crossOrigin)img.crossOrigin=sources.crossOrigin;
    img.alt=localized(card?.alt??change.alt,ru?'ru':locale);img.loading='lazy';img.decoding='async';
    if(image.width&&image.height){img.width=240;img.height=Math.round(240*image.height/image.width);}
    figure.append(img);
  }
  const essence=card?.record?.essence;
  if(essence){
    const byline=el('figcaption','ad-source-byline');
    for(const [cls,value] of [['ad-source-work',essence.title],['ad-source-maker',essence.made],['ad-source-locator',essence.dating]])
      if(value)byline.append(el('span',cls,value));
    figure.append(byline);
  }
  if(figure.childNodes.length)wrap.append(figure);
  const words=el('div','ad-media-words');
  words.append(el('span','ad-label',say(WORDS.alt)),diffTable(el,say,{was:card?.now?.alt,becomes:card?.alt??change.alt,locale}));
  const caption=card?.caption??change.caption;
  if(caption)words.append(el('span','ad-label',say(WORDS.caption)),diffTable(el,say,{was:card?.now?.caption,becomes:caption,locale}));
  wrap.append(words);
  const grounds=card?.grounds??(Array.isArray(change.basis)?change.basis:[]).filter(field=>typeof field==='string'&&field).map(field=>({field,value:null}));
  if(grounds.length){
    const list=el('dl','ad-source-rows ad-media-grounds');
    for(const item of grounds)list.append(el('dt','ad-mono',item.field),el('dd','',item.value===null||item.value===undefined?'—':shortText(typeof item.value==='string'?item.value:JSON.stringify(item.value),200)));
    const box=el('div','ad-form-grounds');box.append(el('span','ad-label',say(WORDS.grounds)),list);wrap.append(box);
  }
  const tier=(name,rows)=>{
    if(!rows?.length)return null;
    const more=el('details',`ad-source-more ad-source-${name}`),list=el('dl','ad-source-rows');
    more.append(el('summary','',say(name==='edition'?WORDS.record:MORE.provenance)));
    for(const row of rows){
      const value=el('dd');
      if(row.href){const link=el('a','',row.value);link.href=row.href;link.target='_blank';link.rel='noopener noreferrer';value.append(link);}
      else value.textContent=row.value;
      if(row.full)value.title=row.full;
      if(name==='provenance'&&row.key!=='depicts')value.className='ad-mono';
      const label=RECORD_LABELS[row.key];
      list.append(el('dt','',label?say(label):row.label),value);
    }
    more.append(list);return more;
  };
  const edition=tier('edition',card?.record?.edition),provenance=tier('provenance',card?.record?.provenance);
  if(edition){if(provenance)edition.append(provenance);wrap.append(edition);}
  else if(provenance)wrap.append(provenance);
  return wrap;
}

function fragmentView(doc,el,say,{state,card,locale}){
  const change=state.record?.body?.change?.fragment??{},ru=locale==='ru';
  const wrap=el('div','ad-form-edit');wrap.dataset.form='fragment';
  const index=card?.index??change.index??0;
  const where=entryLabel(el,say,{card,change,locale,extra:` · ${say(WORDS.citation)} ${index}`});
  const pair=el('div','ad-form-pair');
  pair.append(sourceCard(doc,el,{cite:card?.from,quote:shortText(card?.from?.text??''),place:change.from,index:1,locale}));
  const join=el('div','ad-form-kind');
  join.append(el('span','ad-form-kind-line'),el('span','ad-form-kind-word',`${say(WORDS.was)} → ${say(WORDS.becomes)}`),el('span','ad-form-kind-line'));
  pair.append(join,sourceCard(doc,el,{cite:card?.to,quote:shortText(card?.to?.text??''),place:change.to,index:2,locale}));
  const edges=el('p','ad-form-edges');
  const opening=card?.opening??change.opening,closing=card?.closing??change.closing;
  if(opening)edges.append(el('span','ad-label',say(WORDS.opening)),el('q','',opening));
  if(closing)edges.append(el('span','ad-label',say(WORDS.closing)),el('q','',closing));
  wrap.append(where,pair);
  if(edges.childNodes.length)wrap.append(edges);
  // The reading's locator moves with its fragment: what it says now and after.
  const meta=card?.meta;
  if(meta?.now){
    const line=el('p','ad-form-edges');
    line.append(el('span','ad-label',say(WORDS.locator)),el('span','ad-diff-was',localized(meta.now,ru?'ru':'en')),el('span','',' → '),
      el('span','ad-diff-new',meta.next?localized(meta.next,ru?'ru':'en'):'—'));
    wrap.append(line);
  }
  return wrap;
}

const FILLED={link:'filled',title:'filledTitle',caption:'filledCaption',fragment:'filledFragment'};

/** The form as the person reads it: both ends as source cards joined by the kind, the reason, and what is missing. */
export function renderForm(doc,state,locale='ru'){
  const ru=locale==='ru',say=pair=>ru?pair[0]:localeText(pair[1],locale);
  const el=(tag,cls,text)=>{const node=doc.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;};
  const box=el('section','ad-form');box.dataset.filled=String(state.ok);
  const link=state.record?.body?.change?.link,card=state.card;
  const formId=card?.form??(state.record?formOf(state.record)?.form?.id:null)??'link';
  box.dataset.form=formId;
  const views={title:titleView,caption:captionView,fragment:fragmentView};
  if(views[formId])box.append(views[formId](doc,el,say,{state,card,locale}));
  else if(link){
    const pair=el('div','ad-form-pair');
    pair.append(sourceCard(doc,el,{cite:card?.from,quote:card?.quotes?.from??link.quotes?.from??'',place:link.from,index:1,locale}));
    const kind=TEXT.kinds[link.kind],join=el('div','ad-form-kind');
    join.append(el('span','ad-form-kind-line'),el('span','ad-form-kind-word',kind?say(kind):String(link.kind??'')),el('span','ad-form-kind-line'));
    pair.append(join,sourceCard(doc,el,{cite:card?.to,quote:card?.quotes?.to??link.quotes?.to??'',place:link.to,index:2,locale}));
    box.append(pair);
  }
  const statement=state.record?.body?.change?.statement;
  if(statement){const reason=el('div','ad-form-reason');reason.append(el('span','ad-label',say(TEXT.reason)),el('p','',statement));box.append(reason);}
  const status=el('div','ad-form-status');
  // A name says it is a name; a title of an entry that cites no place says nothing of a place it does not have.
  const filled=formId==='title'&&card?.reading?.field==='name'?'filledName':formId==='title'&&card&&!card.place?'filledWords':FILLED[formId]??'filled';
  if(state.ok)status.append(el('span','ad-form-dot'),el('span','',say(TEXT[filled])));
  else{
    if(state.problems.length){
      status.append(el('span','ad-form-dot'),el('span','',say(TEXT.missing)));
      const list=el('ul','ad-form-missing');
      for(const item of state.problems){
        const row=el('li');row.dataset.who=item.who;
        row.append(el('strong','',labelOf(item.path,locale)),el('span','ad-form-who',say(TEXT.who[item.who]??[item.who,item.who])),el('span','',problemText(item.problem,locale)));
        list.append(row);
      }
      box.append(status,list);
    }
    if(state.pending)box.append(el('p','ad-form-pending',say(TEXT.pending)));
    return box;
  }
  box.append(status);
  return box;
}
