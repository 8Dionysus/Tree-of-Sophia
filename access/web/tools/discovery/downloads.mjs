import {catalogueHref} from '../../src/corpus-reader/public-links.mjs';
// The copy list records an editorial choice to offer a reading file. It cannot grant
// rights. Every distribution still needs the selected, digest-checked public packet.
import {buildBooks} from './books.mjs';
import {checked,digest,editionPath} from './corpus.mjs';
import {corpusWorkTitle,corpusAuthorName,corpusSectionLabel} from '../../src/observatory/human-presentation.mjs';
import {external,origin,text,select,languages} from './html.mjs';

const CC='https://creativecommons.org/licenses/by-sa/4.0/';
const MARK='https://creativecommons.org/publicdomain/mark/1.0/';
const PG='https://www.gutenberg.org/policy/license.html';

// Use the catalogue for links to Gutenberg, including in citation metadata.
export function sourceLink(value) {
  const href=external(value);
  if(!href)return null;
  return catalogueHref(new URL(href));
}
// An edition on GitHub can have a landing page and a distinct provider file.
// Keep the commit, repository, case and complete path of the selected XML.
export function teiSource(value) {
  const url=sourceLink(value);
  const match=url?.match(/^https:\/\/(?:github\.com\/([^/]+\/[^/]+)\/blob|raw\.githubusercontent\.com\/([^/]+\/[^/]+))\/([a-f0-9]{40})\/(data\/[^?#]+\.xml)$/);
  if(!match)return null;
  const root='https://raw.githubusercontent.com/'+(match[1]??match[2])+'/'+match[3]+'/';
  return {file:root+match[4],terms:root+'README.md'};
}
// These URLs name library copies cited by the pinned XML. They neither
// establish the exact printing nor change delivery terms.
export function libraryViewer(value) {
  const href=external(value?.replace(/^http:\/\/www\.archive\.org\//,'https://archive.org/').replace(/\?$/,''));
  if(!href)return null;
  if(/^https:\/\/archive\.org\/(details|stream)\/[^/?#]+/.test(href))return {url:href,label:'Internet Archive'};
  if(/^https:\/\/(hdl\.handle\.net\/2027\/|babel\.hathitrust\.org\/cgi\/pt\?id=)[\w.-]+/.test(href))
    return {url:href,label:'HathiTrust'};
  return null;
}

function libraryRefs(tei,choice) {
  const viewers=choice.teiViewers?.map(value=>{
    const item=libraryViewer(value);
    checked(item,'unrecognized library link '+value);
    return item;
  });
  const catalogue=external(choice.teiCatalogue);
  if(choice.teiCatalogue){
    const id=tei.file.split('/').at(-1).slice(0,-4);
    checked(catalogue?.startsWith('https://atlas.perseus.tufts.edu/library/')&&
      decodeURIComponent(new URL(catalogue).pathname).endsWith(':'+id+'/'),'wrong catalogue entry for '+id);
  }
  return {viewers,catalogue:catalogue??undefined};
}

// A work may be assembled from dozens of independently revised articles.
export function wikiArticles(edition) {
  const result=new Map();
  for(const ref of [edition.version.sourceUrl,...edition.rights.source_refs]) {
    const href=sourceLink(ref);
    if(!href)continue;
    const url=new URL(href);
    const id=url.searchParams.get('oldid');
    if(!/^[a-z-]+\.wikisource\.org$/.test(url.host)||!/^[1-9]\d*$/.test(id??''))continue;
    const title=(url.searchParams.get('title')||decodeURIComponent(url.pathname.replace(/^\/wiki\//,''))).replaceAll('_',' ');
    result.set(url.host+'/'+id,{url:href,label:'Wikisource · '+title+' · '+id,revision:Number(id)});
  }
  return [...result.values()];
}

// A scan is a way to compare the print, not a new source of transcription or permission.
// Do not carry a comparison over to a different reading with the same title.
export function comparisonScans(edition,choice) {
  if(!choice?.scans||choice.scope!==copyScope(edition))return [];
  return choice.scans.map(({url,index,leaf,label,kind})=>{
    const href=external(url);
    checked(href,'invalid comparison URL '+edition.version.id);
    if(!index){
      const role=kind??'comparison';
      checked(!leaf&&label?.trim()&&['comparison','other-print','catalogue','restricted-record'].includes(role),
        'invalid print identification '+edition.version.id);
      return {url:href,label,kind:role};
    }
    const volume=external(index), host=new URL(edition.version.sourceUrl).host;
    checked(!kind&&volume&&host.endsWith('.wikisource.org')&&new URL(href).host===host&&new URL(volume).host===host&&
      Number.isSafeInteger(leaf)&&leaf>0&&href.endsWith('/'+leaf),'invalid scan reference '+edition.version.id);
    const title=decodeURIComponent(new URL(volume).pathname).split(':').slice(1).join(':').replaceAll('_',' ');
    const page=decodeURIComponent(new URL(href).pathname).split(':').slice(1).join(':').replaceAll('_',' ');
    checked(title&&page===title+'/'+leaf,'scan volume mismatch '+edition.version.id);
    return {url:href,index:volume,leaf,label:title};
  });
}

export function sourceList(edition,witness) {
  const {version,rights}=edition, sources=new Map();
  function add(value,label){
    const url=sourceLink(value);
    if(!url)return;
    const host=new URL(url).hostname.replace(/^www\./,'');
    if(!sources.has(url))sources.set(url,{url,label:label??host});
  }
  for(const part of witness?.sources??[]) {
    add(part.url,part.part?'Deutsches Textarchiv · '+part.part:null);
    if(part.scan)add(part.scan,'Wikimedia Commons · PDF');
  }
  add(version.sourceUrl);
  if(edition.tei){
    const {file,terms,notice}=edition.tei;
    if(file.startsWith('https://raw.githubusercontent.com/PerseusDL/')) {
      add('https://www.perseus.tufts.edu/','Perseus Digital Library');
      add(notice,'Perseus · CC BY-SA 4.0');
    }
    add(file,'XML');
    add(terms,'Repository terms');
  }
  for (const ref of rights.source_refs) {
    const href=sourceLink(ref);
    if(!href)continue;
    const {hostname,pathname}=new URL(href);
    if(hostname==='www.gutenberg.org' && pathname.startsWith('/ebooks/'))add(href,'Project Gutenberg · '+pathname.split('/').at(-1));
    if(hostname==='search.rsl.ru' && pathname.startsWith('/ru/record/'))add(href,'РГБ · '+pathname.split('/').at(-1));
    if(hostname==='commons.wikimedia.org' && pathname.startsWith('/wiki/File:'))add(href,'Wikimedia Commons');
    if(hostname==='archive.org' && pathname.startsWith('/details/'))add(href,'Internet Archive');
  }
  checked(sources.size && sourceLink(version.sourceUrl),'edition without a public source '+version.id);
  return [...sources.values()];
}

// Bind the editorial selection to everything that affects the scope of distribution.
// Changed rights, corrected text, changed attribution or changed extent require a new choice.
export function copyScope({version,document,selected,upstreamDigest}) {
  return digest(JSON.stringify([document.id,document.title,document.author,version.id,version.revision,
    selected.packetSha256,selected.rightsSha256,version.attribution,version.sourceUrl,version.license,
    version.label,version.language,selected.coverageLimit,selected.coverageStatus,selected.proofreadingStatus,
    ...(teiSource(version.sourceUrl)?[upstreamDigest]:[])]));
}
export function copyStatus(edition,choice) {
  const {rights:r,version:v}=edition;
  if(!choice||choice.scope!==copyScope(edition))return 'needs-review';
  if(!['open-licence','reviewed-countries',undefined].includes(choice.delivery))return 'needs-review';
  if(choice.mode==='public-domain-text'&&choice.delivery!=='reviewed-countries')return 'needs-review';
  if(choice.delivery==='reviewed-countries'&&r.jurisdictions_reviewed.some(c=>!/^[A-Z]{2}$/.test(c)||c==='EU'))return 'needs-review';
  if(r.redistribution_posture!=='authorized_with_conditions'||r.derivative_posture!=='allowed_with_conditions'||
    r.visibility!=='public_payload'||!r.source_refs.includes(v.sourceUrl)||(r.license_uri!==MARK&&!r.source_refs.includes(r.license_uri))||
    !r.jurisdictions_reviewed.length||!v.attribution.trim()||r.license_uri!==v.license.url)return 'needs-review';
  const tei=teiSource(v.sourceUrl);
  if(tei){
    if(!choice.teiCredit?.trim()||!/^[a-f0-9]{64}$/.test(choice.teiHeaderSha256??'')||!/^[a-f0-9]{64}$/.test(edition.upstreamDigest??''))return 'needs-review';
    if(choice.teiBasis==='edition'){
      const card=sourceLink(choice.teiNotice);
      const id=tei.file.split('/').at(-1).slice(0,-4);
      if(!card?.startsWith('https://beta.perseus.tufts.edu/')||
        !decodeURIComponent(card).split(/[:/]/).includes(id))return 'needs-review';
    } else if(choice.teiBasis==='repository'){
      // A historical version can be absent from the publisher's current catalogue.
      // Require the notice on the very commit selected and limit our delivery.
      if(choice.delivery!=='reviewed-countries'||choice.teiNotice!==tei.terms)return 'needs-review';
    } else if(choice.teiBasis!=='header')return 'needs-review';
  }
  if(r.license_uri===PG&&choice.mode==='provider')return 'provider';
  if(choice.mode==='cc-by-sa'&&r.assessment_status==='licensed'&&r.license_uri===CC)return choice.mode;
  if(choice.mode==='public-domain-text'&&r.assessment_status==='public_domain_reviewed'&&
    r.license_uri===MARK && r.jurisdictions_reviewed.includes('RU') && r.jurisdictions_reviewed.includes('US'))return choice.mode;
  return 'needs-review';
}

export function copyNotes(edition,lang) {
  const {selected:s,witness,mode}=edition,t=text(lang);
  const notes=[select(witness?.omits,lang),select(witness?.quality,lang)];
  if(s.coverageStatus?.startsWith('partial'))notes.push(t('Доступна только часть произведения.','Only part of the work is available.'));
  if(edition.tei)notes.push(edition.version.id.startsWith('retained-')?
    'The reading text was prepared from the retained JSON transcription of the TEI edition. The credits and notes refer to that edition.':
    'The reading text was extracted from the TEI edition. Editorial references and notes follow the selected text.');
  if(edition.tei?.credit)notes.push(edition.tei.credit);
  if(mode==='cc-by-sa'&&edition.tei?.basis==='repository')
    notes.push('This historical TEI uses the repository licence at the linked commit. The file has no separate licence declaration.');
  if(mode==='cc-by-sa'&&edition.tei?.file.startsWith('https://raw.githubusercontent.com/PerseusDL/'))
    notes.push('Tree of Sophia offers its reading files and formatting changes to the Perseus Project under CC BY-SA 4.0. The linked edition page provides the files, their sources and checksums.');
  if(mode==='needs-review')notes.push(t(
    'Для выдачи собственного файла ещё требуется проверка этой редакции. Доступен внешний источник.',
    'A local download awaits a check of this edition. The source is available from its provider.'));
  if(mode==='cc-by-sa') notes.push(t(
    'Условия CC BY-SA 4.0 распространяются на охраняемые вклады в электронный текст и изменения Древа Софии. Произведения в общественном достоянии сохраняют свой статус.',
    'CC BY-SA 4.0 applies to protected contributions to the digital text and changes by Tree of Sophia. Public domain material remains in the public domain.'));
  if(mode==='public-domain-text')notes.push(t(
    'Статус исходного перевода оценён для России и США. Способ подготовки текста указан в сведениях об издании. Знак Public Domain Mark указывает статус, лицензии он не предоставляет.',
    'The source translation was assessed for Russia and the US. See the edition credit for how this reading was prepared. Public Domain Mark describes a status and grants no licence.'));
  return notes.filter(Boolean);
}

export function prepareCopies(corpus,graph,selection,write) {
  checked(selection.schema==='tos.reading-copies.v1','unexpected reading-copy list');
  for (const edition of corpus.editions.values()) {
    const {document,version:v,selected:s,units}=edition;
    const choice=selection.editions[v.id], mode=copyStatus(edition,choice);
    edition.mode=mode;
    const tei=teiSource(v.sourceUrl);
    if(tei)edition.tei={...tei,...(choice?.scope===copyScope(edition)?{
      ...libraryRefs(tei,choice),
      headerSha256:choice.teiHeaderSha256,sha256:edition.upstreamDigest,basis:choice.teiBasis,credit:choice.teiCredit,
      notice:mode==='cc-by-sa'&&choice.teiBasis==='edition'?choice.teiNotice:undefined,
    }:{})};
    if(document.id===graph.witnesses.work.tree) {
      const label=['dta','en','ru'].find(k=>graph.witnesses.corpus[k]?.versionId===v.id);
      if(label)edition.witness=graph.witnesses.witnesses[label==='dta'?'de':label];
    }
    edition.sources=sourceList(edition,edition.witness);
    edition.articles=wikiArticles(edition);
    edition.scans=comparisonScans(edition,choice);
    edition.files=[];
    if(!['cc-by-sa','public-domain-text'].includes(mode))continue;
    const countries=choice.delivery==='reviewed-countries'?[...new Set(edition.rights.jurisdictions_reviewed)].sort():undefined;
    const lang=languages.includes(v.language)?v.language:'en';
    const t=text(lang);
    const changes=t(
      'Исходные данные приведены к тексту издания, разделены на фрагменты и оформлены в Древе Софии. Сохранены порядок текста и границы доступной версии.',
      'Tree of Sophia extracted and segmented the source, preserving the order and extent of the selected reading text.');
    const details=[...copyNotes(edition,lang),s.coverageLimit,s.proofreadingStatus,
      t('Оценка прав ограничена указанными территориями','Territories covered by the rights assessment')+' · '+edition.rights.jurisdictions_reviewed.join(', ')];
    const notice={modified:choice.modified??selection.modified,credit:changes,
      title:t('Об издании','About this edition'),details:details.filter(Boolean),
      sources:[...edition.sources,...edition.articles,{url:origin+editionPath(v),label:'Tree of Sophia'}]};
    // Format catalogue metadata in the edition's language where available.
    // Original letters, spacing, order and revision of every unit stay intact.
    const book={id:document.id,title:corpusWorkTitle(document,lang),author:corpusAuthorName(document.author,lang)};
    const version={...v,label:select(edition.witness?.label,lang)||v.label,
      structure:v.structure.map(part=>({...part,label:corpusSectionLabel(part.label,lang,v.id)}))};
    for(const [format,bytes] of Object.entries(buildBooks({document:book,version,units,notice}))) {
      const sha256=digest(bytes), file=(countries?countries.join('-')+'/':'')+sha256+'/'+v.id+'.'+format;
      write('/_downloads/'+file,bytes);
      edition.files.push({format,sha256,bytes:bytes.length,countries,path:'/read/download/'+file});
    }
  }
}
