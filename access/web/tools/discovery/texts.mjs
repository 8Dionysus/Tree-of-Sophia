// A single language of the source gets a single URL. Its interface follows the
// language of the edition when available. Translations are separate editions.
import {corpusSectionLabel,corpusWorkTitle,languageName} from '../../src/observatory/human-presentation.mjs';
import {dataPath,editionPath,quotePath,reader,unitPath,workPath} from './corpus.mjs';
import {copyNotes,sourceLink} from './downloads.mjs';
import {buttons,citation,excerpt,html,languages,link,list,origin,page,paragraph,section,select,text} from './html.mjs';
import {subjectPath} from './subjects.mjs';

export const uiFor=v=>languages.includes(v.language)?v.language:'en';
const langName=(v,l)=>languageName(v.language,l);
const workName=(e,l)=>corpusWorkTitle(e.document,l);
const bookLink=(e,l)=>link(workPath(e.document,l),workName(e,l));
const trail=(e,l)=>[[workPath(e.document,l),workName(e,l)]];
const tocName=l=>text(l)('Оглавление','Contents');
const unitName=(u,l)=>text(l)('Фрагмент ','Passage ')+u.ordinal;
const editionName=(e,l)=>select(e.witness?.label,l)||e.version.label;
const heading=(e,part,l)=>corpusSectionLabel(part.label,l,e.version.id)||text(l)('Вступление','Front matter');
// Many overlapping quotations start at the same word. Keep both ends
// recognizable in tabs and search results, without changing the cited text.
function shortTitle(value) {
  const points=Array.from(value.trim().replace(/\s+/gu,' '));
  if(points.length<=74)return points.join('');
  const start=points.slice(0,41).join('').replace(/\s+\S*$/u,'');
  const end=points.slice(-30).join('').replace(/^\S*\s+/u,'');
  return start+' … '+end;
}
const keyInfo=(e,l)=>`${langName(e.version,l)} · ${editionName(e,l)}`;
const toReader=(e,u,l)=>link(reader(e,u,l),text(l)('Открыть в Древе','Open in the Tree'));
const editionRef=(e,l)=>({ '@type':'Book',name:workName(e,l),url:origin+editionPath(e.version),
  identifier:e.version.id,inLanguage:e.version.language,bookEdition:editionName(e,l) });

function printLink({url,leaf,label,kind},lang,number) {
  const t=text(lang);
  if(leaf)return link(url,t('Начало текста в скане','First scanned page of the text')+(number?' · '+number:''));
  const title=kind==='restricted-record'?t('Библиотечная карточка, просмотр ограничен','Library record, restricted access'):
    kind==='catalogue'?t('Карточка издания','Edition record'):
    kind==='other-print'?t('Скан другого издания','Scan of another edition'):
    t('Скан для сверки','Scan for comparison');
  return link(url,title+' · '+label);
}
export function sourceLinks(edition,lang) {
  const t=text(lang);
  const sources=edition.sources.map(({url,label})=>link(url,label==='Repository terms'?t('Условия репозитория','Repository terms'):
    label==='archive.org'?'Internet Archive':
    label.match(/wikisource\.org$/)?t('Викитека','Wikisource'):
    label==='XML'?t('Открыть XML у источника','Get XML from source'):
    label==='github.com'?'GitHub':label==='raw.githubusercontent.com'?t('Исходный TEI','TEI source'):
    label==='gutenberg.org'?'Project Gutenberg':label)).join(' · ');
  const scans=edition.scans.length>1?
    [link(editionPath(edition.version)+'#scans',t('Сканы по томам','Scans by volume')+' · '+edition.scans.length)]:
    edition.scans.map(scan=>printLink(scan,lang));
  const viewers=edition.tei?.viewers??[];
  const libraries=viewers.map(({url,label},i)=>link(url,label+(viewers.length>1?' · '+(i+1):'')));
  if(edition.tei?.catalogue)libraries.push(link(edition.tei.catalogue,'Perseus Atlas'));
  return [sources,...scans,...libraries].join(' · ');
}
function credit(e,lang) {
  const {version:v}=e;
  return paragraph(v.attribution,'note')+`<p class="note">${sourceLinks(e,lang)} · ${link(v.license.url,v.license.label)}</p>`;
}

function fileLinks(edition,lang) {
  const t=text(lang), v=edition.version;
  if(!edition.files.length) {
    if(edition.tei)return [link(edition.tei.file,t('Открыть XML у источника','Get XML from source'))];
    return edition.mode==='provider'
      ? edition.sources.filter(s=>s.url.startsWith('https://www.gutenberg.org/ebooks/'))
        .map(s=>link(s.url,t('Скачать в Project Gutenberg','Download at Project Gutenberg')+' · '+s.url.split('/').at(-1)))
      : [link(sourceLink(v.sourceUrl),t('Открыть источник','Visit source'))];
  }
  return edition.files.map(f=>link(f.path,t('Скачать ','Download ')+f.format.toUpperCase()+(f.countries?' · '+f.countries.join(', '):'')));
}

export function editionCard(e,l) {
  const {version:v,selected:s}=e,t=text(l);
  const note=s.coverageStatus?.startsWith('partial')?t('Часть произведения','Partial text'):
    e.witness?.omits?t('Есть пропуски в издании','This edition has omissions'):'';
  return `<div class="edition"><div><h3>${html(langName(v,l))}</h3>${paragraph(
    [v.role==='translation'?t('Перевод','Translation'):t('Язык оригинала','Original language'),note].filter(Boolean).join(' · '),'note')}</div>
  <div>${link(editionPath(v),editionName(e,l))}${buttons(link(editionPath(v),tocName(l),'primary'),...fileLinks(e,l))}
  <small>${sourceLinks(e,l)} · ${link(v.license.url,v.license.label)}</small></div></div>`;
}

const citeEdition=(e,l,path,...details)=>citation(l,path,[e.document.author,workName(e,l),editionName(e,l),...details],e.version.revision);

function apparatus(e,l) {
  const {version:v,selected:s,rights:r}=e,t=text(l);
  const notes=copyNotes(e,l).map(x=>paragraph(x,'note')).join('');
  const limits=[s.coverageLimit,s.proofreadingStatus].filter(Boolean).map(x=>`<p class="note">${html(x)}</p>`).join('');
  const volumes=e.scans.length>1?
    `<div id="scans"><h3>${t('Сканы по томам','Scans by volume')}</h3>${list(e.scans.map((scan,i)=>
      printLink(scan,l,i+1)+(scan.index?' · '+link(scan.index,scan.label):'')),'contents')}</div>`:
    list(e.scans.filter(scan=>scan.index).map(scan=>link(scan.index,scan.label)),'contents');
  const libraryNote=e.tei?.viewers?.length?paragraph(t(
    'Ссылки на библиотечные экземпляры взяты из описания источника в XML. Год печати и условия просмотра могут отличаться.',
    'These library copies are listed in the source XML. Printing dates and access may vary.'),'note'):'';
  return section(t('Издание и источник','Edition and source'),credit(e,l)+volumes+libraryNote+notes+limits+
    (e.articles.length>1?`<details><summary>Wikisource · ${e.articles.length}</summary>${list(
      e.articles.map(article=>link(article.url,article.label)),'contents')}</details>`:'')+
    (e.files[0]?.countries?paragraph(t('Скачивание здесь доступно в указанных странах. Для остальных стран приведены ссылки на источник.',
      'Downloads here are limited to the listed countries. Source links are available elsewhere.'),'note'):'')+
    paragraph(t('Территории, для которых проверены условия использования','Territories in the source assessment')+' · '+r.jurisdictions_reviewed.join(', '),'note')+
    `<details><summary>${t('Редакция и контрольные суммы','Revision and checksums')}</summary>
    ${paragraph(t('Статус записи о правах','Rights record status')+' · '+r.review_status,'note')}
    <p class="note">${html(v.id)}<br>SHA-256 · <code>${v.revision}</code></p>
    ${e.files.map(f=>`<p class="note">${link(f.path,f.format.toUpperCase())} · ${f.bytes} B · SHA-256<br><code>${f.sha256}</code></p>`).join('')}
    ${link(dataPath(v),t('Состав издания в JSON','Edition index in JSON'))}</details>`,' id="edition"');
}

export function editionPage(e,graph) {
  const {document,version:v,units,sections}=e,lang=uiFor(v), t=text(lang), path=editionPath(v);
  const work=graph.nodes.get(document.id), title=workName(e,lang), name=keyInfo(e,lang);
  const other=document.versions.filter(o=>o!==v);
  const author=work.author, versions=other.map(o=>link(editionPath(o),langName(o,lang)+' · '+o.label));
  const start=units.find(u=>u.text.trim())??units[0];
  const entity={...editionRef(e,lang),author:select(author.title,lang),license:v.license.url,
    isBasedOn:sourceLink(v.sourceUrl),exampleOfWork:origin+workPath(document,lang),isAccessibleForFree:true,
    encoding:e.files.map(f=>({'@type':'MediaObject',contentUrl:origin+f.path,regionsAllowed:f.countries,
      encodingFormat:f.format==='epub'?'application/epub+zip':'text/plain',contentSize:f.bytes+' B',sha256:f.sha256}))};
  const links=sections.map(part=>link(part.path,heading(e,part,lang))+
    (part.end-part.start>1?` <small>· ${part.end-part.start}</small>`:''));
  const content=`<p class="byline">${link(subjectPath(author,lang),select(author.title,lang))} · ${html(name)}</p>`+
    buttons(link(sections[0].path,t('Читать','Read'),'primary'),...fileLinks(e,lang),toReader(e,start,lang))+
    paragraph(select(e.witness?.edition,lang),'note')+
    (e.selected.coverageStatus?.startsWith('partial')?paragraph(t('Доступна только часть произведения.','Only part of this work is available.'),'lead'):'')+
    paragraph(select(e.witness?.omits,lang),'note')+
    section(tocName(lang),list(links,sections.length>8?'directory':'contents'))+
    apparatus(e,lang)+citeEdition(e,lang,path)+section(t('Другие версии','Other editions'),list(versions,'contents'));
  return page({lang,path,title,head:title+' · '+name,label:t('Издание','Edition'),summary:name,
    trail:trail(e,lang),entity,content,data:dataPath(v)});
}

function pairedLinks(unit,graph,corpus,l) {
  return (graph.paired.get(unit.id)??[]).filter(id=>id!==unit.id).map(id=>{
    const {edition:e,unit:u}=corpus.locations.get(id);
    const marker=corpusSectionLabel(u.reference,l,e.version.id);
    return link(unitPath(e.version,u),langName(e.version,l)+' · '+(marker||unitName(u,l))+' · '+u.ordinal);
  });
}
function neighbours(links,l) {
  if(!links.length)return '';
  return `<details><summary>${text(l)('Сопоставленные места','Parallel passages')} · ${links.length}</summary>`+
    paragraph(text(l)('Сопоставление помогает найти место. Точность перевода требует отдельной проверки.',
      'Use the alignment for navigation. Translation equivalence requires separate review.'),'note')+
    list(links,'contents')+'</details>';
}
export function relatedNodes(ids,graph,l) {
  const items=[...ids].map(id=>graph.nodes.get(id)).filter(Boolean);
  return list(items.map(n=>link(subjectPath(n,l),select(n.title,l))));
}
function voicesOf(unit,graph,l) {
  const t=text(l),voices=graph.voices.get(unit.id)??[];
  const names=voices.map(({speaker,layer,mode})=>{
    const node=graph.nodes.get(speaker);
    const label=node?link(subjectPath(node,l),select(node.title,l)):
      mode==='narration'?t('Рассказчик','Narrator'):t('Голос без имени','Unnamed voice');
    return layer==='embedded'?t('Внутри речи · ','Within the speech · ')+label:label;
  });
  return names.length?`<p class="note">${[...new Set(names)].join(' · ')}</p>`:'';
}
function passageBody(e,u,standalone,graph,corpus,l) {
  const v=e.version;
  const ref=sourceLink(u.sourceUrl);
  const anchor=standalone?unitName(u,l):link(unitPath(v,u),unitName(u,l));
  return `<div class="unit" id="${html(u.id)}"><nav>${anchor}${toReader(e,u,l)}
    ${ref&&ref!==sourceLink(v.sourceUrl)?link(ref,text(l)('Источник','Source')):''}</nav>`+
    voicesOf(u,graph,l)+`<p class="source" lang="${v.language}">${html(u.text)}</p>`+
    (!u.text.trim()?paragraph(text(l)('Пробел между частями электронной версии.','Whitespace in the source edition.'),'note'):'')+
    neighbours(pairedLinks(u,graph,corpus,l),l)+'</div>';
}
function pageTurns(seq,i,label,href) {
  const turn=(item,dir)=>item?link(href(item),dir==='prev'?'← '+label(item):label(item)+' →'):'';
  return `<nav class="paging">${turn(seq[i-1],'prev')}${turn(seq[i+1],'next')}</nav>`;
}

export function textPage(e,part,requestedUnit,graph,corpus) {
  const {version:v,units,sections}=e,l=uiFor(v),t=text(l);
  const one=part.end-part.start===1, full=!requestedUnit||one;
  const slice=requestedUnit?[requestedUnit]:units.slice(part.start,part.end);
  const first=slice[0],title=heading(e,part,l)+(full?'':' · '+unitName(first,l));
  const path=full?part.path:unitPath(v,first);
  const refs=new Set(), quotes=new Set();
  for(const u of slice) {
    for(const id of graph.sourceReturn.get(u.id)??[])refs.add(id);
    for(const q of graph.byUnit.get(u.id)??[])quotes.add(q);
  }
  const main=slice.map(u=>passageBody(e,u,one||!full,graph,corpus,l)).join('');
  const paging=full?pageTurns(sections,sections.indexOf(part),p=>heading(e,p,l),p=>p.path):
    pageTurns(units,first.ordinal-1,u=>unitName(u,l),u=>unitPath(v,u));
  const links=[...quotes].map(q=>link(quotePath(q),excerpt(q.span,100)));
  const source=`<p class="byline">${bookLink(e,l)} · ${html(keyInfo(e,l))}</p>`;
  const parent=full?'':link(part.path+'#'+first.id,t('В контексте','In context'),'primary');
  const content=source+buttons(parent,link(editionPath(v),tocName(l)),...fileLinks(e,l))+main+paging+
    (links.length?`<details><summary>${t('Цитаты','Quotations')} · ${links.length}</summary>${list(links,'contents')}</details>`:'')+
    section(t('В Древе','In the Tree'),relatedNodes(refs,graph,l))+
    section(t('Об источнике','Source'),credit(e,l)+link(editionPath(v)+'#edition',t('Редакция и условия','Edition and terms')))+citeEdition(e,l,path,title);
  const summary=excerpt(slice.map(u=>u.text).join(' '))||keyInfo(e,l);
  const indexed=full&&slice.some(u=>u.text.trim());
  const entity={'@type':'CreativeWork',identifier:full?part.id:first.id,name:title,url:origin+path,
    inLanguage:v.language,isPartOf:editionRef(e,l),isBasedOn:sourceLink(first.sourceUrl??v.sourceUrl),creditText:v.attribution,license:v.license.url};
  const parallel=e.document.versions.some(other=>other.id!==v.id&&other.language===v.language);
  const repeated=full&&sections.some(other=>other!==part&&other.label===part.label);
  const head=[workName(e,l),title,repeated&&unitName(first,l),langName(v,l),parallel&&shortTitle(editionName(e,l))];
  const body=page({path,lang:l,title,head:head.filter(Boolean).join(' · '),summary,
    label:full?t('Раздел издания','Section'):t('Текст издания','Edition text'),trail:[...trail(e,l),[editionPath(v),tocName(l)]],
    indexed,content,entity,data:dataPath(v)});
  return {path,body,indexed};
}

export function quotePage(q,graph,corpus) {
  const {edition:e,unit,last,span,start,end}=q,v=e.version,l=uiFor(v),t=text(l);
  const path=quotePath(q),location=heading(e,q.section,l);
  const range=unitName(unit,l)+(last===unit?'':'–'+last.ordinal);
  const title=workName(e,l)+' · '+location;
  const refs=[...q.refs].map(id=>graph.nodes.get(id));
  const voice=[...new Set(refs.map(r=>select(r.voice,l)).filter(Boolean))];
  const source=`<p class="byline">${html(keyInfo(e,l))} · ${html(range)}</p>`;
  const context=q.section.path+(q.section.end>q.section.start+1?'#'+unit.id:'');
  const content=source+voicesOf(unit,graph,l)+`<blockquote lang="${v.language}" cite="${html(origin+unitPath(v,unit))}">${html(span)}</blockquote>`+
    buttons(link(context,t('В контексте','In context'),'primary'),toReader(e,unit,l),link(editionPath(v),tocName(l)))+
    neighbours(pairedLinks(unit,graph,corpus,l),l)+
    citeEdition(e,l,path,location,range)+section(t('Об источнике','Source'),credit(e,l)+
      `<details><summary>${t('Точные границы цитаты','Exact quotation boundaries')}</summary>
      <p class="note">${t('Счёт кодовых точек Unicode с нуля, конечная позиция исключена.',
        'Zero-based Unicode code points, end exclusive.')}</p>
      <p class="note">${link(unitPath(v,unit),unit.id)} [${start}] → ${link(unitPath(v,last),last.id)} [${end}]<br>
      SHA-256 · <code>${v.revision}</code></p></details>`)+
    section(t('Контекст и прочтения','Context and readings'),voice.map(x=>paragraph(x,'note')).join('')+relatedNodes(q.refs,graph,l));
  const entity={'@type':'Quotation',url:origin+path,identifier:q.hash,text:span,inLanguage:v.language,
    isPartOf:editionRef(e,l),isBasedOn:origin+unitPath(v,unit),creditText:v.attribution,license:v.license.url};
  // Whole-unit quotations already have a complete indexed reading page.
  const indexed=Boolean(span.trim()) && (last!==unit||span!==unit.text);
  return {path,indexed,body:page({lang:l,path,title,head:[shortTitle(span),range,title].join(' · '),
    label:t('Цитата','Quotation'),summary:span,content,trail:[...trail(e,l),[editionPath(v),tocName(l)]],
    entity,data:dataPath(v),indexed})};
}
