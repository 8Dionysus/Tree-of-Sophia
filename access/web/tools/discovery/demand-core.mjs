import {createHash} from 'node:crypto';

export const DEMAND_SCHEMA='tos.demand.v1';
const norm=value=>String(value??'').normalize('NFKC').toLocaleLowerCase('und').replace(/\p{Script=Han}/gu,' $& ').replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/\s+/gu,' ');
const hash=value=>createHash('sha256').update(norm(value)).digest('hex');
function delimiterOf(text){
  let quote=false;const counts={',':0,';':0,'\t':0};
  for(const c of text){if(c==='"'){quote=!quote;continue;}if(c==='\r'||c==='\n')break;if(!quote&&Object.hasOwn(counts,c))counts[c]++;}
  return Object.entries(counts).sort((a,b)=>b[1]-a[1])[0][1]===0?',':Object.entries(counts).sort((a,b)=>b[1]-a[1])[0][0];
}
export function parseCsv(input){
  const text=String(input).replace(/^\uFEFF/u,'');
  const delimiter=delimiterOf(text);
  const rows=[];let row=[],cell='',quoted=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(quoted){if(c==='"'&&text[i+1]==='"'){cell+='"';i++;}else if(c==='"')quoted=false;else cell+=c;continue;}
    if(c==='"'&&cell===''){quoted=true;continue;}
    if(c===delimiter){row.push(cell);cell='';continue;}
    if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);if(row.some(x=>x!==''))rows.push(row);row=[];cell='';continue;}
    cell+=c;
  }
  if(quoted)throw new TypeError('CSV ends inside a quoted field.');
  row.push(cell);if(row.some(x=>x!==''))rows.push(row);
  if(rows.length<2)throw new TypeError('CSV must have a header and at least one data row.');
  const headers=rows[0].map(x=>norm(x));
  return rows.slice(1).map(cells=>Object.fromEntries(headers.map((h,j)=>[h,cells[j]??''])));
}

const HEADERS={
 query:['query','queries','top query','search query','search term','запрос','запросы','поисковый запрос','поисковая фраза','фраза','фразы','seed'],
 page:['page','pages','top page','top pages','url','landing page','page url','target url','страница','страницы','адрес страницы','целевой url'],
 clicks:['click','clicks','total clicks','web clicks','клики','переходы'],
 impressions:['impression','impressions','total impressions','web impressions','показы'],
 ctr:['ctr','click through rate','click-through rate','clickthrough rate','сctr','ктр','ctr %','ctr (%)','click through rate (%)'],
 position:['position','average position','avg position','avg. position','average rank','средняя позиция','позиция'],
 seed:['seed','keyword','запрос'],view:['view','type','тип'],rank:['rank','номер','место'],score:['index in seed','score','индекс в запросе','значение'],week:['week label','week','неделя']
};
function pick(row,names){for(const name of names){const key=norm(name);if(row[key]!==undefined&&row[key]!=='')return row[key];}return undefined;}
function number(value,label){
  if(value===undefined||value==='')return undefined;
  let text=String(value).replace(/%/gu,'').replace(/\s/gu,'');
  if(text.includes(',')&&text.includes('.'))text=text.lastIndexOf(',')>text.lastIndexOf('.')?text.replace(/\./gu,'').replace(',','.'):text.replace(/,/gu,'');
  else if((text.match(/,/gu)??[]).length>1)text=text.replace(/,/gu,'');
  else if(text.includes(',')){const tail=text.split(',')[1];text=tail.length===3&&['impressions','clicks'].includes(label)?text.replace(',',''):text.replace(',','.');}
  const n=Number(text);if(!Number.isFinite(n)||n<0)throw new TypeError(`Invalid ${label} value.`);return n;
}
function rate(value){if(value===undefined)return undefined;let n=number(value,'CTR');if(String(value).includes('%')||n>1)n/=100;if(n>1)throw new TypeError('CTR must be between 0 and 1 or between 0% and 100%.');return n;}
function normPath(value,origin){
  if(!value)return undefined;
  let url;try{url=new URL(value,origin);}catch{return undefined;}
  if(!['http:','https:'].includes(url.protocol)||url.origin!==new URL(origin).origin)return undefined;
  let path;try{path=decodeURI(url.pathname).replace(/\/{2,}/gu,'/');}catch{return undefined;}
  if(!path.startsWith('/'))return undefined;
  return path.endsWith('/')||path.startsWith('/read/download/')?path:`${path}/`;
}
function metricRow(provider,row,dimensions,rowNumber){
  const query=pick(row,HEADERS.query)??row.query;
  const page=pick(row,HEADERS.page)??row.page;
  const clicks=number(pick(row,HEADERS.clicks)??row.clicks,'clicks');
  const impressions=number(pick(row,HEADERS.impressions)??row.impressions,'impressions');
  let ctr=rate(pick(row,HEADERS.ctr)??row.ctr);
  const position=number(pick(row,HEADERS.position)??row.position,'position');
  if(ctr===undefined&&clicks!==undefined&&impressions>0)ctr=clicks/impressions;
  return {provider,format:'search',row:rowNumber,query:query?String(query):undefined,queryFingerprint:query?hash(query):undefined,
    page:page?String(page):undefined,clicks,impressions,ctr,position,dimensions,
    country:pick(row,['country','страна']),device:pick(row,['device','устройство']),date:pick(row,['date','дата']),
    measurement:'search_console'===provider?'search_analytics':'search_performance'};
}
function gscRows(payload,dimensions){
  const rows=Array.isArray(payload)?payload:payload?.rows;
  if(!Array.isArray(rows))throw new TypeError('Search Analytics JSON needs a rows array.');
  const dims=dimensions??payload.dimensions??['query','page'];
  return rows.map((item,i)=>{
    const row={...item};const keys=item.keys??item.dimensions;
    if(Array.isArray(keys))dims.forEach((name,n)=>row[name]=keys[n]);
    return metricRow('search_console',row,dims,i+1);
  });
}
// Only aggregate measurements. An HTTP range response is not a book read,
// and a provider click cannot tell us what the provider delivered.
const EVENTS=new Set(['page_view','reader_open','comparison','citation_copy','source_out','file_click',
  'http_200','http_206','http_304','http_403','http_404']);
function usageRow(row,n){
  const event=row.event,page=row.page,count=number(row.count,'event count');
  if(!EVENTS.has(event)||!Number.isSafeInteger(count)||!/^\/read\/[A-Za-z0-9._/-]+$/.test(page)||
    new URL(page,'https://treeofsophia.com').pathname!==page)
    throw new TypeError(`Invalid aggregate site row ${n}. Supply a public path, an event and a count.`);
  return {provider:'site',measurement:'site_events',row:n,page,event,count};
}
// These are distinct provider reports. Bing citations are counts per URL.
// Never infer a query-to-page join from the separate grounding-query sample.
function aiRow(provider,item,n){
  if(provider==='google_ai'){
    const query=pick(item,['query group','группа запросов',...HEADERS.query]);
    return {...metricRow(provider,{...item,query},undefined,n),measurement:'google_ai_performance'};
  }
  const page=pick(item,HEADERS.page);
  const citations=number(pick(item,['citations','total citations','цитирования']),'citations');
  if(!page||!Number.isSafeInteger(citations)||pick(item,[...HEADERS.query,'grounding query']))
    throw new TypeError(`Expected only a landing page and its Bing AI citation count at row ${n}.`);
  return {provider,measurement:'bing_ai_citations',row:n,page,citations};
}
export function parseImport({provider,format,text,dimensions,period,file='input'}){
  if(!['search_console','bing','yandex','trends','site','google_ai','bing_ai'].includes(provider))throw new TypeError(`Unknown source ${provider}.`);
  if(!period||typeof period!=='string')throw new TypeError('Supply a reporting period, including for Trends.');
  let rows;
  if(format==='search-json'){
    if(provider!=='search_console')throw new TypeError('Search Analytics JSON belongs to Search Console.');
    rows=gscRows(JSON.parse(text),dimensions);
  }else if(format==='csv'){
    const records=parseCsv(text);
    if(provider==='trends'){
      const weekHeaders=new Set(HEADERS.week.map(norm));
      const trends=records.map((item,i)=>{
        const seed=pick(item,HEADERS.seed),query=pick(item,HEADERS.query),view=pick(item,HEADERS.view),score=number(pick(item,HEADERS.score),'Trends score'),rank=number(pick(item,HEADERS.rank),'Trends rank');
        const week=pick(item,HEADERS.week);
        if(seed&&query)return {provider,format:'related',measurement:'google_trends_relative',period,file,row:i+2,sourceRef:`${file}#row:${i+2}`,seed:String(seed),view:String(view??''),rank,score,query:String(query),queryFingerprint:hash(query),week};
        if(week){
          const series=Object.entries(item).flatMap(([name,value])=>{
            if(weekHeaders.has(name)||!name||!value.trim())return [];
            const queryFingerprint=hash(name);
            return [{provider,format:'weekly',measurement:'google_trends_relative',period,file,row:i+2,
              sourceRef:`${file}#row:${i+2}:series:${queryFingerprint}`,seed:name,view:'weekly',week,
              score:number(value,'Trends score'),query:name,queryFingerprint}];
          });
          if(series.length)return series;
        }
        throw new TypeError('Trends CSV needs related-query columns (seed, view, rank, query, index_in_seed) or weekly query columns.');
      });return trends.flat();
    }
    rows=records.map((item,i)=>{
      if(provider==='site')return usageRow(item,i+2);
      if(provider==='bing_ai'||provider==='google_ai')return aiRow(provider,item,i+2);
      return metricRow(provider,item,dimensions,i+2);
    });
  }else throw new TypeError(`Unknown import format ${format}.`);
  return rows.map(row=>({...row,period,file,sourceRef:`${file}#row:${row.row}`}));
}

export function validateDiscoveryIndex(index){
  if(index?.schema!=='tos.discovery.v1'||!Array.isArray(index.pages))throw new TypeError('Discovery index schema must be tos.discovery.v1 with pages[].');
  const ids=new Set();
  for(const [n,page] of index.pages.entries()){
    if(!page||typeof page.id!=='string'||!page.id||typeof page.kind!=='string'||typeof page.lang!=='string'||typeof page.title!=='string'||!Array.isArray(page.aliases)||!Array.isArray(page.related))throw new TypeError(`Invalid discovery page at index ${n}.`);
    if(!page.path||!String(page.path).startsWith('/')||String(page.path).startsWith('//')||String(page.path).includes('?')||String(page.path).includes('#'))throw new TypeError(`Invalid canonical path for ${page.id}.`);
    if(!String(page.path).endsWith('/'))throw new TypeError(`Canonical path must end with / for ${page.id}.`);
    if(page.aliases.some(x=>typeof x!=='string')||page.related.some(x=>typeof x!=='string'))throw new TypeError(`Invalid aliases or related IDs for ${page.id}.`);
    if(page.addresses!==undefined&&(!Array.isArray(page.addresses)||!page.index||
      page.addresses.some(x=>typeof x!=='string'||!/^(?:[a-z0-9][a-z0-9._-]*|section\/[a-z0-9][a-z0-9._-]*|quote\/[a-f0-9]{64})\/$/i.test(x))))
      throw new TypeError(`Invalid child address for ${page.id}.`);
    const uniqueKey=`${page.id}\0${page.lang}`;if(ids.has(uniqueKey))throw new TypeError(`Duplicate page ID and language ${page.id}/${page.lang}.`);ids.add(uniqueKey);
  }
  return index;
}
export function validateAgentReport({task,report,indexRevision,receivedAt=new Date().toISOString()}){
  if(!task||typeof task.id!=='string'||task.status!=='proposed')throw new TypeError('Report must reference a proposed task.');
  if(report?.schema!=='tos.demand.agent-report.v1'||report.taskId!==task.id)throw new TypeError('Report schema or task ID does not match.');
  if(report.indexRevision!==indexRevision)throw new TypeError('Report refers to another discovery index revision.');
  if(!['completed','blocked','needs_review'].includes(report.status))throw new TypeError('Report status must be completed, blocked or needs_review.');
  if(typeof report.summary!=='string'||!report.summary.trim()||report.summary.length>5000)throw new TypeError('Report summary must contain 1 to 5000 characters.');
  if(!Array.isArray(report.evidence)||report.evidence.length===0)throw new TypeError('Report must cite at least one evidence source.');
  for(const item of report.evidence){
    if(!item||typeof item!=='object')throw new TypeError('Invalid evidence reference.');
    const supplied=typeof item.sourceRef==='string'&&task.sourceRefs?.includes(item.sourceRef);
    const web=typeof item.url==='string'&&/^https:\/\//u.test(item.url);
    const artifact=typeof item.artifactPath==='string'&&/^\//u.test(item.artifactPath)&&/^[a-f0-9]{64}$/u.test(item.sha256??'');
    if(!supplied&&!web&&!artifact)throw new TypeError('Evidence must use a task source reference, HTTPS citation or hashed absolute local artifact path.');
  }
  const unresolved=report.unresolved??[];
  if(!Array.isArray(unresolved)||unresolved.some(x=>typeof x!=='string'))throw new TypeError('Unresolved items must be strings.');
  return {schema:'tos.demand.agent-intake.v1',taskId:task.id,taskStatusAtReceipt:task.status,reportStatus:report.status,
    indexRevision:report.indexRevision,summary:report.summary,evidence:report.evidence,unresolved,receivedAt,reviewStatus:'unreviewed'};
}
function aliasIndex(index){
  const map=new Map(),prefixes=new Set();
  for(const page of index.pages){
    if(page.kind==='directory')continue;
    for(const alias of new Set([page.title,...page.aliases])){
      const key=norm(alias);if(!key)continue;
      for(let i=key.indexOf(' ');i!==-1;i=key.indexOf(' ',i+1))prefixes.add(key.slice(0,i));
      if(!map.has(key))map.set(key,new Map());
      const entries=map.get(key);if(!entries.has(page.id))entries.set(page.id,[]);entries.get(page.id).push({lang:page.lang,kind:page.kind,path:page.path,alias:String(alias)});
    }
  }return {map,prefixes};
}
function matchTerm(query,{map,prefixes}){
  const q=norm(query);if(!q)return [];
  const found=[],tokens=q.split(' ');
  // Prefer a whole title over a name inside that same title. A second,
  // separately mentioned name and competing identities remain ambiguous.
  let covered=-1;
  for(let i=0;i<tokens.length;i++){
    let key='',longest,end;
    for(let j=i;j<tokens.length;j++){
      key=key?key+' '+tokens[j]:tokens[j];
      if(map.has(key)&&(key.length>=3||key===q)){longest=key;end=j;}
      if(!prefixes.has(key))break;
    }
    if(!longest||end<=covered)continue;
    covered=end;
    for(const [id,pages] of map.get(longest)){
      found.push({id,match:q===longest?'exact':'contained',pages,alias:longest});
    }
  }
  const ids=new Set(found.map(x=>x.id));
  return found.map(x=>({...x,ambiguous:ids.size>1}));
}
const INTENTS=[
 ['influence',['influence','influenced','reception','влияние','повлиял','рецепция','einfluss','influencia','影响']],
 ['comparison',['compare','comparison','translation','translations','сопоставить','сравнить','сравнение','перевод','переводы','vergleich','übersetzung','comparar','traducción','翻译']],
 ['interpretation',['meaning','interpretation','значение','смысл','интерпретация','deutung','significado','解读']],
 ['download',['download','downloadable','epub','pdf','txt','ebook','скачать','загрузить','электронная книга','скачивание','herunterladen','descargar','bajar','telecharger','télécharger','下载','电子书']],
 ['read',['read','reading','read online','full text','text online','читать','чтение','читать онлайн','текст онлайн','полный текст','lesen','lectura','leer','texto completo','阅读','在线阅读','全文']],
 ['citation',['cite','citation','quote','quotation','passage','chapter','paragraph','цитировать','цитата','цитирование','абзац','глава','параграф','zitat','cita','capítulo','引文','引用','章节']]
];
export function classifyIntent(query){
  const value=` ${norm(query)} `, found=INTENTS.filter(([,terms])=>terms.some(term=>value.includes(` ${norm(term)} `))).map(([id])=>id);
  return found.length?found:['research'];
}
// A title may occur inside a question about another work, e.g. a musical
// composition. Preserve the residual context for private review only.
function unresolvedContext(query,matches){
  if(!query||!matches.length)return false;
  const phrases=[...new Set([...matches.map(m=>m.alias),...INTENTS.flatMap(([,words])=>words.map(norm))])];
  let rest=' '+norm(query)+' ';
  for(const phrase of phrases.sort((a,b)=>b.length-a.length))rest=rest.replaceAll(' '+phrase+' ',' ');
  return Boolean(rest.trim());
}
const owners={broken_link:'access_and_search_visibility',influence:'historical_evidence',comparison:'source_alignment',interpretation:'source_visible_research',download:'rights_and_access_review',read:'public_page_and_reader',citation:'source_locator_and_citation',research:'source_visible_research'};
const criteria={
 broken_link:['Check the reported public address and its incoming links. Confirm a deliberate withdrawal before considering a redirect.'] ,
 influence:['Find dated evidence of contact with the work. Separate direct quotations, thematic similarity and subsequent reception.','Record counterevidence and unresolved attribution.'],
 comparison:['Identify editions and comparable source ranges. Check the language of the original and the coverage of the translation.','Record gaps and alternatives. An alignment for navigation is insufficient evidence of equivalence.'],
 interpretation:['Check the wording of the source and the proposed readings.','Present an alternative and identify the evidence needed to decide between them.'],
 download:['Confirm the exact edition and its per-file rights basis, scope and source attribution.','Choose a lawful provider or a verified downloadable file with format, SHA-256 and coverage disclosed.'],
 read:['Verify the page has substantive server-rendered text and a permanent path.','Test opening the edition and returning to the cited place.'],
 citation:['Resolve the exact work, version, revision and source unit.','Test the stable citation URL and show its edition and range.'],
 research:['Review the source query against existing pages and aliases.','If no exact coverage exists, propose a bounded research candidate with primary sources and human review; do not mint an ontology record automatically.']
};
export function pageLookup(index,{includeFiles=false}={}){
  const byPath=new Map();
  for(const page of index.pages)for(const suffix of ['',...(page.addresses??[])]){
    const path=page.path+suffix;
    if(byPath.has(path))throw new TypeError('Duplicate public address '+path);
    byPath.set(path,page);
  }
  if(includeFiles)for(const page of index.pages)if(page.index)for(const f of page.files??[]){
    if(f.path?.startsWith('/read/download/'))byPath.set(f.path,page);
  }
  return byPath;
}
function urlMatches(row,byPath,origin){
  const path=normPath(row.page,origin),page=byPath.get(path);
  return page?[{id:page.id,match:'exact_path',pages:[{lang:page.lang,kind:page.kind,path,alias:page.title}]}]:[];
}
export function analyzeDemand({index,imports,origin='https://treeofsophia.com',now=new Date().toISOString(),technicalThreshold={minImpressions:20,maxPosition:10,maxCtr:.01}}){
  validateDiscoveryIndex(index);const aliases=aliasIndex(index),byPath=pageLookup(index,{includeFiles:true}),observations=[];
  const byId=new Map();
  for(const page of index.pages)if(!byId.has(page.id)||page.lang==='en')byId.set(page.id,page);
  // Row numbers and graph targets recur across exports. Bind the assignment
  // to the actual input, independently of local paths and report creation time.
  const batch=createHash('sha256').update(JSON.stringify([origin,index.revision]));
  for(const [sourceIndex,source]of imports.entries())for(const row of source.rows){
    batch.update(JSON.stringify([source.id,source.sha256,row]));
    const nameMatch=row.query?matchTerm(row.query,aliases):[];
    const pathMatch=row.measurement==='google_trends_relative'?[]:urlMatches(row,byPath,origin);
    // An alias can identify the edition, but only the landing path identifies its passage.
    const byTarget=new Map(pathMatch.map(x=>[x.id,x]));
    for(const match of nameMatch)if(!byTarget.has(match.id))byTarget.set(match.id,match);
    const targets=[...byTarget.values()];
    const intents=row.query?classifyIntent(row.query):[];
    const pathIds=new Set(pathMatch.map(x=>x.id)),aliasIds=new Set(nameMatch.map(x=>x.id));
    const owner=byPath.get(normPath(row.page,origin));
    const workOnEdition=owner?.index&&owner.related.some(id=>aliasIds.has(id));
    const mappingConflict=!workOnEdition&&pathIds.size>0&&aliasIds.size>0&&![...pathIds].some(id=>aliasIds.has(id));
    const unaccounted=unresolvedContext(row.query,nameMatch);
    const titleAndAuthor=aliasIds.size===2&&nameMatch.some(m=>aliasIds.has(byId.get(m.id)?.author));
    const ambiguous=mappingConflict||unaccounted||(!titleAndAuthor&&nameMatch.some(x=>x.ambiguous))||pathMatch.length>1;
    const mapping=titleAndAuthor?'author_and_work':nameMatch.some(x=>x.match==='exact')?'exact_alias':nameMatch.length?'contained_alias':pathMatch.length?'exact_path':'unmapped';
    observations.push({...row,importId:source.id??`${row.provider}:${sourceIndex}`,intents,targetIds:targets.map(x=>x.id),matches:targets,
      matchStatus:ambiguous?'ambiguous':mapping==='unmapped'?'unmapped':'matched',matchBasis:mapping,mappingConflict,unresolvedContext:unaccounted,
      targetCoverage:targets.length>0,sourceMetric:row.measurement});
  }
  const scope=batch.digest('hex'),suggestions=new Map();
  for(const observation of observations){
    if(observation.measurement==='site_events'&&observation.event!=='http_404')continue;
    const intents=observation.measurement==='site_events'?['broken_link']:
      observation.measurement==='bing_ai_citations'?['citation']:observation.intents.length?observation.intents:['research'];
    const formats=norm(observation.query).split(' ').filter(t=>['epub','pdf','txt'].includes(t));
    const works=observation.targetIds.map(id=>byId.get(id)).filter(Boolean);
    const editions=[...new Set(works.flatMap(p=>p.index?[p]:p.editions?.map(id=>byId.get(id)).filter(Boolean)??[]))];
    const technical=observation.measurement!=='google_trends_relative'&&observation.page&&observation.impressions>=technicalThreshold.minImpressions&&observation.position!==undefined&&observation.position<=technicalThreshold.maxPosition&&observation.ctr<technicalThreshold.maxCtr;
    for(const intent of [...intents,...(technical?['technical_snippet']:[])]){
      const disambiguate=observation.matchStatus==='ambiguous';
      const type=disambiguate?'disambiguate_match':intent;
      const ids=observation.targetIds.length?observation.targetIds:['unmapped-query'];
      const exactLanding=type==='citation'||type==='broken_link'||type==='technical_snippet';
      const landing=exactLanding&&observation.matches.find(m=>m.match==='exact_path')?.pages[0].path;
      const key=JSON.stringify([type,ids,formats,landing||(observation.targetIds.length&&!disambiguate?null:observation.queryFingerprint??observation.page)]);
      const access=type==='download'?editions.map(e=>({id:e.id,path:e.path,mode:e.download,
        files:e.files?.map(f=>({format:f.format,path:f.path,countries:f.countries}))})):undefined;
      const missingFormats=access?formats.filter(format=>!access.some(e=>e.files?.some(f=>f.format===format))):undefined;
      if(!suggestions.has(key))suggestions.set(key,{id:`proposal-${createHash('sha256').update(scope).update(key).digest('hex').slice(0,16)}`,kind:type,owner:disambiguate?'search_data_review':intent==='technical_snippet'?'access_and_search_visibility':owners[intent]??owners.research,status:'proposed',targetIds:observation.targetIds,
        publicPaths:landing?[landing]:type==='broken_link'?[observation.page]:works.map(p=>p.path),editions:access,requestedFormats:access?formats:undefined,missingLocalFormats:missingFormats,
        sourceRefs:[],queryFingerprints:[],evidenceTypes:[],criteria:disambiguate?['Compare the query spelling with each exact matched alias and inspect any landing-page URL.','Resolve the ambiguity manually before assigning work to a page or changing the discovery index.']:intent==='technical_snippet'?['Check index coverage, canonical URL, server-rendered title/description, and the search result against the exact landing page.','Compare CTR and position over the same source and reporting window after a page change.']:criteria[intent]??criteria.research});
      const task=suggestions.get(key);task.sourceRefs.push(observation.sourceRef);if(observation.queryFingerprint)task.queryFingerprints.push(observation.queryFingerprint);task.evidenceTypes.push(observation.measurement);
    }
  }
  const recommendations=[...suggestions.values()].map(x=>({...x,sourceRefs:[...new Set(x.sourceRefs)],queryFingerprints:[...new Set(x.queryFingerprints)],evidenceTypes:[...new Set(x.evidenceTypes)]}));
  const bySource=Object.create(null);
  for(const observation of observations){
    const id=observation.importId;
    const group=bySource[id]??={provider:observation.provider,period:observation.period,measurement:observation.measurement,records:0,matched:0,ambiguous:0,unmapped:0,clicks:0,impressions:0,weightedCtr:null,trendSeeds:Object.create(null)};
    group.records++;if(observation.matchStatus==='matched')group.matched++;if(observation.matchStatus==='ambiguous')group.ambiguous++;if(observation.matchStatus==='unmapped')group.unmapped++;
    if(observation.measurement==='site_events'){
      const events=group.events??={};
      events[observation.event]=(events[observation.event]??0)+observation.count;
    }
    if(observation.citations!==undefined)group.citations=(group.citations??0)+observation.citations;
    if(observation.clicks!==undefined){group.clicks+=observation.clicks;group.clickRows=(group.clickRows??0)+1;}
    if(observation.impressions!==undefined){group.impressions+=observation.impressions;group.impressionRows=(group.impressionRows??0)+1;}
    if(observation.measurement==='google_trends_relative'){const seed=group.trendSeeds[observation.seed]??={views:Object.create(null)};const view=seed.views[observation.view]??={rows:0,maximumScore:null,topRank:null};view.rows++;view.maximumScore=Math.max(view.maximumScore??-Infinity,observation.score??0);if(observation.view.toLowerCase()==='top')view.topRank=Math.min(view.topRank??Infinity,observation.rank??Infinity);}
  }
  for(const group of Object.values(bySource)){
    if(group.measurement==='google_trends_relative')continue;
    if(!group.clickRows)group.clicks=null;
    if(!group.impressionRows)group.impressions=null;
    if(group.impressions&&group.clickRows===group.records&&group.impressionRows===group.records)
      group.weightedCtr=group.clicks/group.impressions;
  }
  const uniqueIds=new Set(observations.flatMap(x=>x.targetIds));const certainIds=new Set(observations.filter(x=>x.matchStatus==='matched').flatMap(x=>x.targetIds));
  const fileCount=index.pages.reduce((total,p)=>total+(p.files?.length??0),0);
  return {schema:DEMAND_SCHEMA,generatedAt:now,indexSchema:index.schema,indexRevision:index.revision??null,origin,
    technicalThreshold,coverage:{pages:index.pages.length,addresses:byPath.size-fileCount,files:fileCount,uniqueEntityIds:new Set(index.pages.map(x=>x.id)).size,entitiesWithObservation:uniqueIds.size,entitiesWithUnambiguousObservation:certainIds.size,unmapped:observations.filter(x=>x.matchStatus==='unmapped').length,ambiguous:observations.filter(x=>x.matchStatus==='ambiguous').length},
    sources:Object.entries(bySource).map(([id,values])=>({id,...values})),observations,recommendations,
    limits:['AI citations, AI search performance and on-site events have distinct sources. Never combine them into search totals.','Search metrics and Trends scores are separate measurements and are never added together.','Google Trends related-query scores are local to their seed and do not represent query volume or ToS traffic.','Contained alias matches are candidates only. Ambiguous matches require human selection.','Agent tasks are proposals; the tool does not create ontology records, publish pages, send data, or submit work to a provider.']};
}
