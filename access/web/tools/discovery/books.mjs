import {createHash} from 'node:crypto';
import {strToU8,zipSync} from 'fflate';

const EPUB_NS='http://www.idpf.org/2007/ops';
const XHTML_NS='http://www.w3.org/1999/xhtml';
const OEBPS_NS='http://www.idpf.org/2007/opf';
const DC_NS='http://purl.org/dc/elements/1.1/';
// The ZIP header encodes local DOS calendar fields. Pin the fields in every build timezone.
const ZIP_TIME=new Date(1980,0,2,12);
const WORDS={
  en:{introduction:'Introduction',contents:'Contents',work:'Work',author:'Author',edition:'Edition',language:'Language',attribution:'Attribution',revision:'Source revision',rights:'Rights statement recorded by the source',credit:'Credit',editionNotes:'Edition notes',sources:'Sources',copyNote:'This reading copy adds publication metadata and navigation. It preserves all supplied reading units in order.'},
  ru:{introduction:'Вступление',contents:'Содержание',work:'Произведение',author:'Автор',edition:'Издание',language:'Язык',attribution:'Атрибуция',revision:'Редакция текста',rights:'Условия, указанные источником',credit:'Выходные сведения',editionNotes:'Примечания к изданию',sources:'Источники',copyNote:'В этой копии добавлены выходные сведения и навигация. Все полученные текстовые единицы сохранены в исходном порядке.'},
  de:{introduction:'Einführung',contents:'Inhalt',work:'Werk',author:'Autor',edition:'Ausgabe',language:'Sprache',attribution:'Nachweis',revision:'Textrevision',rights:'Vom Anbieter angegebene Rechte',credit:'Ausgabevermerk',editionNotes:'Ausgabehinweise',sources:'Quellen',copyNote:'Diese Leseausgabe ergänzt Ausgabevermerk und Navigation. Alle übermittelten Texteinheiten bleiben in ihrer Reihenfolge erhalten.'},
  es:{introduction:'Introducción',contents:'Índice',work:'Obra',author:'Autoría',edition:'Edición',language:'Idioma',attribution:'Atribución',revision:'Revisión del texto',rights:'Derechos indicados por la fuente',credit:'Créditos',editionNotes:'Notas de la edición',sources:'Fuentes',copyNote:'Esta copia añade datos editoriales y navegación. Conserva todas las unidades de lectura recibidas en su orden.'},
  grc:{introduction:'Εἰσαγωγή',contents:'Περιεχόμενα',work:'Ἔργον',author:'Συγγραφεύς',edition:'Ἔκδοσις',language:'Γλῶσσα',attribution:'Μνεία',revision:'Κειμενικὴ ἀναθεώρησις',rights:'Δικαιώματα κατὰ τὴν πηγήν',credit:'Στοιχεῖα ἐκδόσεως',editionNotes:'Σημειώσεις ἐκδόσεως',sources:'Πηγαί',copyNote:'Ἡ παροῦσα μορφὴ προσθέτει μεταδεδομένα καὶ πλοήγησιν· διατηρεῖ πάσας τὰς μονάδας κειμένου τῇ δοθείσῃ τάξει.'},
  la:{introduction:'Prooemium',contents:'Index',work:'Opus',author:'Auctor',edition:'Editio',language:'Lingua',attribution:'Auctoritas',revision:'Recensio textus',rights:'Iura a fonte indicata',credit:'Notitia editionis',editionNotes:'Notae editionis',sources:'Fontes',copyNote:'Haec lectio notitias editionis et navigationem addit. Omnia textus membra ordine accepto servat.'},
};

const requireString=(value,name)=>{
  if(typeof value!=='string'||!value.trim())throw new TypeError(`${name} must be a non-empty string`);
  return value;
};
const requireWebUrl=(value,name)=>{
  requireString(value,name);
  let url;
  try{url=new URL(value);}catch{throw new TypeError(`${name} must be an absolute HTTP(S) URL`);}
  if(!['https:','http:'].includes(url.protocol)||url.username||url.password)throw new TypeError(`${name} must be an absolute HTTP(S) URL`);
  return value;
};
const xml=value=>{
  let out='';
  for(const char of String(value)){
    const cp=char.codePointAt(0);
    if(!(cp===9||cp===10||cp===13||(cp>=0x20&&cp<=0xD7FF)||(cp>=0xE000&&cp<=0xFFFD)||(cp>=0x10000&&cp<=0x10FFFF)))
      throw new TypeError('Text contains a character forbidden by XML 1.0');
    if(char==='&')out+='&amp;';
    else if(char==='<')out+='&lt;';
    else if(char==='>')out+='&gt;';
    else if(char==='\r')out+='&#13;';
    else if(char==='\t')out+='&#9;';
    else out+=char;
  }
  return out;
};
const norm=value=>String(value).normalize('NFC').trim().replace(/\s+/gu,' ');
const langOf=version=>requireString(version.language,'version.language');
const words=lang=>WORDS[lang]??WORDS.en;
const introLabel=lang=>words(lang).introduction;
const safeKind=kind=>String(kind??'text').toLowerCase().replace(/[^a-z0-9-]+/gu,'-').replace(/^-+|-+$/gu,'')||'text';
const unitAnchor=unit=>`unit-${String(unit.ordinal).padStart(6,'0')}`;
const xhtml=(lang,title,body)=>`<?xml version="1.0" encoding="UTF-8"?>\n<html xmlns="${XHTML_NS}" xmlns:epub="${EPUB_NS}" xml:lang="${xml(lang)}" lang="${xml(lang)}"><head><meta charset="utf-8"/><title>${xml(title)}</title><link rel="stylesheet" type="text/css" href="styles.css"/></head><body>${body}</body></html>`;
const link=(href,label)=>`<a href="${xml(href)}">${xml(label)}</a>`;

function validateInput({document,version,units,notice}){
  if(!document||!version||!notice)throw new TypeError('document, version and notice are required');
  for(const [value,name] of [[document.id,'document.id'],[document.title,'document.title'],[document.author,'document.author'],[version.id,'version.id'],[version.label,'version.label'],[version.attribution,'version.attribution'],[version.revision,'version.revision'],[notice.title,'notice.title'],[notice.credit,'notice.credit']])requireString(value,name);
  requireWebUrl(version.sourceUrl,'version.sourceUrl');
  if(version.source?.workId&&version.source.workId!==document.id)throw new TypeError('version.source.workId does not match document.id');
  if(!/^[a-f0-9]{64}$/u.test(version.revision))throw new TypeError('version.revision must be a lowercase SHA-256');
  const license=version.license;
  if(!license||typeof license!=='object'||!license.label||!license.url)throw new TypeError('version.license must retain its source label and URL');
  requireWebUrl(license.url,'version.license.url');
  if(!Array.isArray(units)||!units.length)throw new TypeError('units must contain the complete ordered reading version');
  if(!Number.isSafeInteger(version.unitCount)||version.unitCount!==units.length)throw new TypeError(`Expected ${version.unitCount} units, received ${units.length}`);
  const ids=new Set();
  for(let i=0;i<units.length;i++){
    const unit=units[i];
    requireString(unit?.id,`units[${i}].id`);
    if(ids.has(unit.id))throw new TypeError(`Duplicate unit id ${unit.id}`);
    ids.add(unit.id);
    if(unit.ordinal!==i+1)throw new TypeError(`units[${i}] is out of order`);
    if(typeof unit.text!=='string')throw new TypeError(`units[${i}].text must be a string`);
    if(unit.language&&unit.language!==version.language)throw new TypeError(`units[${i}].language does not match version.language`);
  }
  const revision=createHash('sha256').update(units.map(unit=>unit.text).join(''),'utf8').digest('hex');
  if(revision!==version.revision)throw new TypeError('Unit text does not match version.revision');
  if(!Array.isArray(version.structure))throw new TypeError('version.structure must be an array');
  if(!/^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}Z$/u.test(notice.modified)||Number.isNaN(Date.parse(notice.modified))||new Date(notice.modified).toISOString().replace('.000Z','Z')!==notice.modified)throw new TypeError('notice.modified must be an ISO UTC timestamp without milliseconds');
  if(!Array.isArray(notice.details)||notice.details.some(item=>typeof item!=='string'||!item.trim()))throw new TypeError('notice.details must contain non-empty strings');
  if(!Array.isArray(notice.sources))throw new TypeError('notice.sources must contain labelled HTTP(S) links');
  for(const source of notice.sources){
    if(!source||typeof source.label!=='string'||!source.label.trim())throw new TypeError('notice.sources must contain labelled HTTP(S) links');
    requireWebUrl(source.url,'notice.sources.url');
  }
  return {lang:langOf(version),license};
}

function outlineFor(version,units){
  const unitIndex=new Map(units.map((unit,index)=>[unit.id,index]));
  const byId=new Map();let previous=-1;
  const outline=version.structure.map((entry,index)=>{
    if(!entry||typeof entry.id!=='string'||!entry.id||typeof entry.label!=='string'||!entry.label.trim())throw new TypeError(`structure[${index}] must have an id and label`);
    if(byId.has(entry.id))throw new TypeError(`Duplicate structure id ${entry.id}`);
    const at=unitIndex.get(entry.unitId);
    if(at===undefined)throw new TypeError(`Structure anchor ${entry.unitId} is absent from units`);
    if(at<=previous)throw new TypeError('version.structure must follow source unit order');
    previous=at;
    const node={...entry,at,children:[]};byId.set(node.id,node);return node;
  });
  for(const node of outline){
    if(node.parentId==null)continue;
    const parent=byId.get(node.parentId);
    if(!parent||parent===node)throw new TypeError(`Invalid structure parent for ${node.id}`);
    parent.children.push(node);
  }
  const visits=new Set(),done=new Set();
  const visit=node=>{
    if(visits.has(node))throw new TypeError('version.structure contains a cycle');
    if(done.has(node))return;
    visits.add(node);node.children.forEach(visit);visits.delete(node);done.add(node);
  };
  outline.filter(node=>node.parentId==null).forEach(visit);
  if(done.size!==outline.length)throw new TypeError('version.structure contains an unreachable cycle');
  return outline;
}

function nodeDepth(node,outline){
  let depth=1,current=node,seen=new Set();
  while(current.parentId!=null){
    if(seen.has(current.id))throw new TypeError('version.structure contains a cycle');
    seen.add(current.id);current=outline.find(item=>item.id===current.parentId);depth++;
  }
  return depth;
}

function navNode(node,outline){
  const children=node.children.length?`<ol>${node.children.map(child=>navNode(child,outline)).join('')}</ol>`:'';
  return `<li>${link(`content.xhtml#${unitAnchorForOrdinal(node.at+1)}`,node.label)}${children}</li>`;
}
const unitAnchorForOrdinal=ordinal=>`unit-${String(ordinal).padStart(6,'0')}`;

function unitsMarkup(units,outline,lang){
  const starts=new Map(outline.map(node=>[node.at,node]));
  let body='',currentSection=null;
  const lead=outline.length?outline[0].at:0;
  if(lead){
    body+=`<section id="intro" class="preface"><h2>${xml(introLabel(lang))}</h2>`;
    for(let i=0;i<lead;i++)body+=unitMarkup(units[i]);
    body+='</section>';
  }
  for(let i=lead;i<units.length;i++){
    const node=starts.get(i);
    if(node){
      if(currentSection)body+='</section>';
      const depth=nodeDepth(node,outline),heading=`h${Math.min(depth+1,6)}`;
      currentSection=node;
      const unit=units[i];
      if(norm(unit.text)===norm(node.label)){
        body+=`<section class="source-section"><${heading} id="${unitAnchor(unit)}">${xml(unit.text)}</${heading}>`;
        continue;
      }
      body+=`<section class="source-section"><${heading}>${xml(node.label)}</${heading}>`;
    }
    body+=unitMarkup(units[i]);
  }
  if(currentSection)body+='</section>';
  return body||`<section class="source-section"><h2>${xml('Text')}</h2>${units.map(unitMarkup).join('')}</section>`;
}

function unitMarkup(unit){
  return `<p id="${unitAnchor(unit)}" class="unit unit-${safeKind(unit.kind)}">${xml(unit.text)}</p>`;
}

function creditsMarkup({document,version,notice,license,lang}){
  const w=words(lang);
  const sources=[{url:version.sourceUrl,label:version.label},...(license.url?[{url:license.url,label:license.label}]:[]),...notice.sources];
  const unique=[...new Map(sources.map(item=>[item.url,item])).values()];
  return `<h1>${xml(notice.title)}</h1><dl><dt>${w.work}</dt><dd>${xml(document.title)}</dd><dt>${w.author}</dt><dd>${xml(document.author)}</dd><dt>${w.edition}</dt><dd>${xml(version.label)}</dd><dt>${w.language}</dt><dd>${xml(version.language)}</dd><dt>${w.attribution}</dt><dd>${xml(version.attribution)}</dd><dt>${w.revision}</dt><dd><code>${xml(version.revision)}</code></dd><dt>${w.rights}</dt><dd>${link(license.url,license.label)}</dd><dt>${w.credit}</dt><dd>${xml(notice.credit)}</dd></dl><h2>${w.editionNotes}</h2><ul>${notice.details.map(detail=>`<li>${xml(detail)}</li>`).join('')}</ul><h2>${w.sources}</h2><ul>${unique.map(source=>`<li>${link(source.url,source.label)}</li>`).join('')}</ul><p>${w.copyNote}</p>`;
}

function plainText({document,version,units,notice,outline,license}){
  const w=words(version.language);
  const sources=[...new Map([{url:version.sourceUrl,label:version.label},{url:license.url,label:license.label},...notice.sources].map(source=>[source.url,source])).values()];
  const lines=[notice.title,document.title,document.author,version.label,`${w.language}: ${version.language}`,version.id,`${w.revision} (SHA-256): ${version.revision}`,`${w.attribution}: ${version.attribution}`,`${w.rights}: ${license.label} (${license.url})`,`${w.credit}: ${notice.credit}`,'',`${w.editionNotes}:`,...notice.details,'',`${w.sources}:`,...sources.map(source=>`${source.label}: ${source.url}`),''];
  const starts=new Map(outline.map(node=>[node.at,node]));
  let lead=outline.length?outline[0].at:0;
  if(lead){lines.push(introLabel(version.language));}
  for(let i=0;i<units.length;i++){
    const node=starts.get(i);
    if(node&&norm(units[i].text)!==norm(node.label))lines.push(node.label);
    lines.push(units[i].text);
  }
  return strToU8(lines.join('\n\n'));
}

/**
 * Build deterministic EPUB 3 and UTF-8 text derivatives for one exact public-corpus version.
 * This function formats an already admitted version; it does not decide publication rights.
 */
export function buildBooks({document,version,units,notice}){
  const {lang,license}=validateInput({document,version,units,notice});
  const outline=outlineFor(version,units);
  const toc=[...(outline.length&&outline[0].at?[`<li>${link('content.xhtml#intro',introLabel(lang))}</li>`]:[]),...outline.filter(node=>node.parentId==null).map(node=>navNode(node,outline)),`<li>${link('credits.xhtml',notice.title)}</li>`].join('');
  const content=`<?xml version="1.0" encoding="UTF-8"?>\n<html xmlns="${XHTML_NS}" xmlns:epub="${EPUB_NS}" xml:lang="${xml(lang)}" lang="${xml(lang)}"><head><meta charset="utf-8"/><title>${xml(document.title)}</title><link rel="stylesheet" type="text/css" href="styles.css"/></head><body><main><h1>${xml(document.title)}</h1>${unitsMarkup(units,outline,lang)}</main></body></html>`;
  const credits=xhtml(lang,notice.title,`<main>${creditsMarkup({document,version,notice,license,lang})}</main>`);
  const nav=xhtml(lang,notice.title,`<nav epub:type="toc" id="toc"><h1>${words(lang).contents}</h1><ol>${toc}</ol></nav>`);
  const id=`urn:tos:${document.id}:${version.id}:${version.revision}`;
  const packageXml=`<?xml version="1.0" encoding="UTF-8"?>\n<package xmlns="${OEBPS_NS}" xmlns:dcterms="http://purl.org/dc/terms/" version="3.0" unique-identifier="book-id" xml:lang="${xml(lang)}"><metadata xmlns:dc="${DC_NS}"><dc:identifier id="book-id">${xml(id)}</dc:identifier><dc:title>${xml(document.title)}</dc:title><dc:creator>${xml(document.author)}</dc:creator><dc:contributor>${xml(version.attribution)}</dc:contributor><dc:language>${xml(lang)}</dc:language><dc:rights>${xml(`${license.label} (${license.url})`)}</dc:rights><dc:source>${xml(`${version.id} · ${version.revision} · ${version.sourceUrl}`)}</dc:source><dc:description>${xml(notice.credit)}</dc:description><meta property="dcterms:modified">${xml(notice.modified)}</meta></metadata><manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/><item id="content" href="content.xhtml" media-type="application/xhtml+xml"/><item id="credits" href="credits.xhtml" media-type="application/xhtml+xml"/><item id="styles" href="styles.css" media-type="text/css"/></manifest><spine><itemref idref="content"/><itemref idref="credits"/></spine></package>`;
  const container=`<?xml version="1.0" encoding="UTF-8"?><container xmlns="urn:oasis:names:tc:opendocument:xmlns:container" version="1.0"><rootfiles><rootfile full-path="EPUB/package.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`;
  const styles='body{font-family:serif;line-height:1.5;margin:5%}h1,h2,h3,h4,h5,h6{line-height:1.2}h1{font-size:1.7em;margin:1.2em 0}.unit{white-space:pre-wrap;margin:.6em 0}.unit-verse{margin-left:1em}.source-section{break-before:page}.preface{break-after:page}a{overflow-wrap:anywhere}.unit-other{font-size:.95em}';
  const files={
    'mimetype':[strToU8('application/epub+zip'),{level:0,mtime:ZIP_TIME,os:3}],
    'META-INF/container.xml':[strToU8(container),{mtime:ZIP_TIME,os:3}],
    'EPUB/package.opf':[strToU8(packageXml),{mtime:ZIP_TIME,os:3}],
    'EPUB/nav.xhtml':[strToU8(nav),{mtime:ZIP_TIME,os:3}],
    'EPUB/content.xhtml':[strToU8(content),{mtime:ZIP_TIME,os:3}],
    'EPUB/credits.xhtml':[strToU8(credits),{mtime:ZIP_TIME,os:3}],
    'EPUB/styles.css':[strToU8(styles),{mtime:ZIP_TIME,os:3}],
  };
  return {epub:zipSync(files,{level:6,mtime:ZIP_TIME,os:3}),txt:plainText({document,version,units,notice,outline,license})};
}
