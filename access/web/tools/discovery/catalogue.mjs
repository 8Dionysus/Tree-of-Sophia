import {readingLocales} from '../../src/corpus-reader/public-links.mjs';
import {corpusWorkTitle,languageName} from '../../src/observatory/human-presentation.mjs';
import {editionPath,quotePath,unitPath} from './corpus.mjs';
import {sourceLink} from './downloads.mjs';
import {buttons,citation,excerpt,home,html,languages,library,link,list,origin,page,paragraph,section,select,text} from './html.mjs';
import {returnToStand,standPath,subjectPath} from './subjects.mjs';
import {editionCard} from './texts.mjs';

const kinds = {
  work:['Произведения','Works'], author:['Авторы','Authors'], chapter:['Главы','Chapters'],
  passage:['Разборы текста','Close readings'], concept:['Понятия','Concepts'], image:['Образы','Images'],
  figure:['Действующие лица','Figures'], school:['Школы','Schools'], question:['Вопросы','Questions'],
  interpretation:['Трактовки','Interpretations'], term:['Термины','Terms'], route:['Маршруты','Reading paths'],
  relation:['Связи','Relations'], fragment:['Места в других источниках','Other sources'],
  era:['Эпохи','Periods'], translator:['Переводчики','Translators'], translation:['Переводы','Translations'],
  edition:['Издания','Editions'], original:['Оригиналы','Originals'], proposal:['Предложения','Proposals'],
  region:['Регионы','Regions'], register:['Реестры','Registers'],
};
export const inLanguages=(fn,available=languages)=>Object.fromEntries(available.map(l=>[l,fn(l)]));
const kindName=(kind,l)=>text(l)(...kinds[kind]);
const titleOf=(n,l)=>select(n.title,l);
const subjectLink=(n,l)=>link(subjectPath(n,l),titleOf(n,l)+(n.languages.includes(l)?'':' · EN'));
const fold=(name,content)=>`<details><summary>${html(name)}</summary>${content}</details>`;
const standLink=(s,l)=>link(standPath(s.id,l),titleOf(s,l)+(readingLocales(s.id).includes(l)?'':' · EN'));
const unique=items=>[...new Set(items.filter(Boolean))];
const rawText=(v,l)=>typeof select(v,l)==='string'?select(v,l):'';
const paragraphs=(items,l)=>unique((items??[]).map(p=>rawText(p,l)));
const publicSources=(sources,l)=>{
  const items=new Map();
  for(const s of sources??[]){
    const url=sourceLink(s.url);
    if(url)items.set(url,link(url,rawText(s.label??s.title,l)||s.short||new URL(url).hostname));
  }
  return list([...items.values()],'contents');
};

function directory(nodes,l,expanded=false) {
  const groups=Object.groupBy(nodes,n=>n.kind);
  return Object.keys(kinds).filter(k=>groups[k]).map(k=>{
    const items=groups[k];
    if(k!=='chapter')items.sort((a,b)=>titleOf(a,l).localeCompare(titleOf(b,l),l));
    const name=kindName(k,l)+' · '+items.length;
    const contents=list(items.map(n=>subjectLink(n,l)),k==='chapter'?'contents':'directory');
    return expanded||k==='chapter'||k==='work'?section(name,contents):fold(name,contents);
  }).join('');
}

function eventList(events,l) {
  return list((events??[]).map(e=>`<strong>${html(select(e.label,l))}</strong>${paragraph(select(e.statement,l))}`+
    e.sources.filter(s=>sourceLink(s.url)).map(s=>link(sourceLink(s.url),s.short??s.title)).join(' · ')),'contents');
}

export function libraryPage({corpus,graph,stands},l) {
  const t=text(l),title=library(l);
  const works=[...corpus.documents.values()].map(d=>graph.nodes.get(d.id));
  const authors=[...new Set(works.map(w=>w.author))].sort((a,b)=>titleOf(a,l).localeCompare(titleOf(b,l),l));
  const description=t('Тексты, переводы, источники и связи между понятиями.','Texts, translations, sources and connections between ideas.');
  const tiles=stands.map(s=>standLink(s,l)+`<small>${html(select(s.summary,l))}</small>`);
  const shelf=authors.map(a=>`<h3>${subjectLink(a,l)}</h3>`+
    list(works.filter(w=>w.author===a).map(w=>subjectLink(w,l)+
      `<small>${html(unique(w.document.versions.map(v=>languageName(v.language,l))).join(' · '))}</small>`)));
  const content=paragraph(description,'lead')+list(tiles,'tiles')+
    section(t('Читать и скачивать','Read and download')+' · '+works.length,
      paragraph(t('Выберите издание. У каждой версии есть ссылка на источник и условия использования.',
        'Choose an edition to see its sources and terms of use.'),'note')+shelf.join(''))+
    section(t('Для исследователей','For researchers'),buttons(link('/read/discovery.json',t('Указатель','Index')+' · JSON'),
      link('/read/coverage.json',t('Покрытие и ограничения','Coverage and limitations')+' · JSON')));
  return page({lang:l,path:home(l),title,label:t('Тексты и идеи','Texts and ideas'),summary:description,
    content,alternates:inLanguages(home),entity:{'@type':'ItemList',name:title,numberOfItems:works.length,
      itemListElement:authors.flatMap(a=>works.filter(w=>w.author===a)).map((w,i)=>({'@type':'ListItem',position:i+1,
        name:titleOf(w,l),url:origin+subjectPath(w,l)}))}});
}

export function standPage({graph},stand,l) {
  const t=text(l),title=titleOf(stand,l),lead=select(stand.summary,l),path=standPath(stand.id,l);
  const items=[...graph.nodes.values()].filter(n=>(n.stand===stand.id||n.alsoIn?.has(stand.id))&&n.languages.includes(l));
  const dateList=eventList(graph.timeline.get(stand.id)?.filter(e=>l==='ru'||l==='en'||select(e.statement,l)!==e.statement?.en),l);
  const glossary=stand.id==='aesthetics'?graph.glossary:[];
  const content=paragraph(lead,'lead')+buttons(link(stand.path+'?lang='+l,t('Исследовать на карте','Explore the map'),'primary'))+
    (stand.id==='population'?paragraph(t('Имена сгруппированы по записям реестров. Их отождествление ещё проверяется.',
      'Names are grouped by register entries. Identities are still under review.'),'note'):'')+
    directory(items.filter(n=>!n.glossaryOnly||n.kind!=='concept'),l,true)+section(t('Хронология и её источники','Chronology and its sources'),dateList)+
    (glossary.length?section(t('Термины без отдельной трактовки','Terms with no separate interpretation'),
      list(glossary.map(x=>subjectLink(x,l)+`<small>${html(x.aliases.join(' · '))}</small>`))):'');
  return page({lang:l,path,title,label:library(l),summary:lead,content,alternates:inLanguages(i=>standPath(stand.id,i),readingLocales(stand.id)),
    entity:{'@type':'CollectionPage',name:title,url:origin+path}});
}

function chapterEntry(n,l) {
  const t=text(l);
  const items=n.entries.map(({first,lang,count})=>{
    const {edition:e,unit,section:part}=first;
    const path=part.start===unit.ordinal-1?part.path:unitPath(e.version,unit);
    return link(path,languageName(lang,l))+
      `<small>${html(select(e.witness?.short,l)||e.version.label)} · ${count}</small>`;
  });
  const absent=n.omitted.map(tag=>languageName(tag,l));
  return list(items,'tiles')+(absent.length?paragraph(t('В этом издании глава пропущена','Chapter omitted in this edition')+
    ' · '+absent.join(', '),'note'):'');
}

// Bibliographic pointers and quotations have different display rights. A quote
// justified only by an interpretation stays in that context in the interactive stand.
function fragmentContent({book,place,loc},l) {
  const t=text(l);
  const languages=unique([...Object.keys(place.texts??{}),...(place.refs??[]).map(([tag])=>tag)]);
  const items=(languages.length?languages:Object.keys(book.witnesses)).map(tag=>{
    const w=book.witnesses[tag];
    if(!w)return '';
    const basis=w.rights?.russia?.basis??w.rights?.basis;
    const value=place.texts?.[tag];
    const show=typeof value==='string'&&['public-domain','public-domain+licence'].includes(basis);
    const href=sourceLink(place.links?.[tag]??place.url)??sourceLink(w.url)??sourceLink(w.publisher_page);
    const ref=place.refs?.find(([key])=>tag===key)?.[1]??loc;
    const label=rawText(w.short,l)||rawText(w.edition,l)||tag;
    const source=href?link(href,label):html(label);
    return `<h3>${html(languageName(tag,l))}</h3>${source}${paragraph(ref,'note')}`+
      (show?`<blockquote lang="${html(tag)}">${html(value)}</blockquote>`+
        paragraph(w.attribution,'note')+paragraph(w.licence,'note'):paragraph(t('Здесь приведён только указатель на место.',
          'This entry gives the location only.'),'note'));
  });
  return section(t('Место в источнике','Source location'),items.join(''));
}

function quotations(n,l) {
  if(!n.quotes.length)return '';
  const t=text(l);
  const featured=n.quotes[0], {unit,edition:e}=featured;
  const title=q=>[corpusWork(q.edition,l),q.unit.reference,unitLabel(q.unit,l)].filter(Boolean).join(' · ');
  const excerptBlock=(body,tag)=>`<blockquote lang="${html(tag)}">${html(body)}</blockquote>`;
  const body=excerptBlock(featured.span,e.version.language)+
    `<p class="byline">${link(quotePath(featured),title(featured))} · ${html(e.version.label)}</p>`+
    buttons(link(quotePath(featured),t('Цитировать','Cite'),'primary'),
      link(unitPath(e.version,unit),t('Открыть источник','Read source')))+
    paragraph(e.version.attribution,'note')+link(e.version.license.url,e.version.license.label);
  const others=n.quotes.slice(1).map(q=>link(quotePath(q),title(q))+
    `<small lang="${q.edition.version.language}">${html(excerpt(q.span,116))}</small>`);
  return section(t('Текст источника','Source passage'),body+
    (others.length?fold(t('Другие места','Further passages')+' · '+others.length,list(others,'contents')):''));
}

const corpusWork=(e,l)=>corpusWorkTitle(e.document,l);
const unitLabel=(unit,l)=>text(l)('фр. ','passage ')+unit.ordinal;

function parallels(n,{graph,corpus},l) {
  const q=n.quotes[0];
  if(!q)return '';
  const ids=graph.paired.get(q.unit.id)??[], t=text(l);
  const matched=ids.filter(id=>id!==q.unit.id).map(id=>corpus.locations.get(id));
  const view=matched.filter(x=>x.edition.version.language===l);
  const aside=matched.map(({edition,unit})=>link(unitPath(edition.version,unit),
    languageName(edition.version.language,l)+' · '+edition.version.label+' · '+unit.ordinal));
  if(!aside.length)return '';
  const visible=view.length===1&&q.unit===q.last?view[0]:null;
  return section(t('Сопоставление изданий','Parallel editions'),
    paragraph(t('Сопоставлены места в изданиях. Границы фраз могут различаться.',
      'These are parallel passages. Sentence boundaries can differ.'),'note')+
    (visible?`<blockquote lang="${l}">${html(visible.unit.text)}</blockquote>`+
      `<p class="note">${html(visible.edition.version.attribution)} · ${link(visible.edition.version.license.url,visible.edition.version.license.label)}</p>`:'')+
    list(aside,'contents'));
}

function status(n,l) {
  const t=text(l);
  if(n.glossaryOnly)return t('В словаре пока нет отдельного разбора.','The glossary has no separate reading yet.');
  if(n.register)return t('Записи реестра. Отождествление имён остаётся открытым.',
    'Register entries. The identity of the named people remains open.');
  if(n.proposed)return t('Предложение для обсуждения.','Proposal for discussion.');
  if(n.kind==='relation')return t('Связь предложена в исследовании. Сама по себе она не доказывает исторического влияния.',
    'A proposed connection. It does not establish historical influence on its own.');
  if(n.stand==='aesthetics'&&n.kind==='interpretation')return t('Трактовка исследовательского стенда.','Interpretation proposed by the research stand.');
  if(n.stand==='zarathustra'&&n.record)return t('Прочтение исследовательского стенда.','Reading proposed by the research stand.');
  return '';
}

export function sharedTitles(nodes,l) {
  const groups=Object.groupBy(nodes,n=>JSON.stringify([n.stand,titleOf(n,l)]));
  return new Set(Object.values(groups).filter(group=>group.length>1).flat());
}

export function subjectPage(ctx,n,l,shared) {
  const {graph,corpus,stands}=ctx, stand=stands.find(s=>s.id===n.stand);
  const t=text(l),title=titleOf(n,l),path=subjectPath(n,l),meta=rawText(n.meta,l),author=n.author;
  const body=paragraphs(n.prose,l),question=rawText(n.question,l),voice=rawText(n.voice,l);
  const description=unique([question,body[0],meta,title]).join(' · ');
  const trail=[[standPath(n.stand,l),titleOf(stand,l)]];
  const otherNames=unique(n.aliases??[]).filter(s=>s!==title&&s!==meta&&typeof s==='string');
  const lead=(author?`<p class="byline">${subjectLink(author,l)}</p>`:'')+
    (meta&&meta!==title?paragraph(meta,'byline'):'')+paragraph(otherNames.join(' · '),'note')+paragraph(status(n,l),'note')+
    (question!==title?paragraph(question,'lead'):'')+
    (voice?paragraph(t('Голос в тексте','Voice in the text')+' · '+voice,'byline'):'')+
    body.map((p,i)=>paragraph(p,!i&&!question?'lead':'')).join('');
  const view=select(n.entryTitle,l);
  const label=t('Открыть в справочнике','Open in the reference book');
  const explore=n.item?buttons(link(returnToStand(n,l),view&&view!==title?label+' · '+view:label)):'';
  // Keep the reader's order within equivalent choices. Put the language of
  // this page first, then the original, with complete readings before excerpts.
  const order=e=>e.version.language===l?0:e.version.role==='source_language'?1:2;
  const partial=e=>Boolean(e.selected.coverageStatus?.startsWith('partial'));
  const versions=(n.document?.versions.map(v=>corpus.editions.get(v.id))??[]).sort((a,b)=>
    order(a)-order(b)||partial(a)-partial(b)||Boolean(b.files.length)-Boolean(a.files.length));
  const editions=versions.length?section(t('Читать и скачивать','Read and download'),
    versions.map(e=>editionCard(e,l)).join(''),' id="editions"'):'';
  const dates=eventList(n.history,l);
  const pointers=n.pointers.map(p=>p.id?subjectLink(graph.nodes.get(p.id),l):html([p.w,p.loc].join(' · ')));
  const links=[...n.links].filter(id=>author?.id!==id&&!n.pointers.some(p=>p.id===id)).map(id=>graph.nodes.get(id));
  const steps=n.steps?.length?`<ol>${n.steps.map(step=>`<li>${html(select(step,l))}</li>`).join('')}</ol>`:'';
  const members=n.members?.length?list(n.members.map(m=>`<span id="${html(m.legacyId)}">${link(
    returnToStand({stand:n.stand,item:m.id},l),titleOf(m,l))} ${link(path+'#'+m.legacyId,'¶')}</span>`)):'';;
  const directed=n.directed?n.directed.map(id=>subjectLink(graph.nodes.get(id),l)).join(' → '):'';
  const renderings=(n.renderings?.[l]??[]).map(r=>`<strong>${html(r.term)}</strong> <small>${html(rawText(r.edition,l))}</small>`);
  const content=lead+editions+section(t('Слово в переводах','The word in translation'),list(renderings,'contents'))+(n.chapter?chapterEntry(n,l):'')+
    (n.fragment?fragmentContent(n.fragment,l):'')+steps+directed+explore+
    quotations(n,l)+parallels(n,ctx,l)+section(t('Указатели источников','Source references'),list(pointers,'contents'))+
    section(t('Имена в реестре','Names in this register'),members)+section(t('История','History'),dates)+
    section(n.document?t('Другие издания и источники','Other editions and sources'):t('Источники','Sources'),publicSources(n.sources,l))+
    directory(links,l)+(n.register?'':citation(l,path,[author&&titleOf(author,l),title,titleOf(stand,l)]));
  const entity={'@type':n.document?'Book':n.chapter?'Chapter':n.kind==='concept'||n.kind==='term'?'DefinedTerm':n.kind==='author'?'Thing':'CreativeWork',
    name:title,identifier:n.id,url:origin+path,alternateName:otherNames.length?otherNames:undefined,
    ...(author?{author:{'@type':'Thing',name:titleOf(author,l),url:origin+subjectPath(author,l)}}:{}),
    ...(versions.length?{workExample:versions.map(e=>origin+editionPath(e.version))}:{}),
    ...(n.quotes.length?{citation:n.quotes.map(q=>origin+quotePath(q))}:{}),
  };
  const indexed=!n.register&&!n.proposed&&!n.glossaryOnly&&Boolean(versions.length||n.chapter||body.length||n.quotes.length||dates||
    n.pointers.length||(n.fragment&&Object.keys(n.fragment.place.texts??{}).length)||n.steps?.length||n.question||links.length>=2);
  const parent=titleOf(author||stand,l);
  const detail=n.fragment?.loc||(n.kind==='interpretation'&&body[0])||(n.kind==='term'&&meta!==title&&meta)||
    rawText(n.steps?.[0],l)||kindName(n.kind,l);
  const head=unique([title,(shared||title===parent)&&excerpt(detail,48),parent]).join(' · ');
  return {path,indexed,body:page({lang:l,path,title,head,
    label:kindName(n.kind,l),summary:description,trail,alternates:inLanguages(lang=>subjectPath(n,lang),n.languages),
    content,entity,indexed})};
}
