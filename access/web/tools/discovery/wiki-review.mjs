// Metadata-only change detector. An article oldid does not freeze its
// transclusions. A change in either input is a review task, never a correction.
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
import {existsSync} from 'node:fs';
import {setTimeout as delay} from 'node:timers/promises';
import {checked,digest,json,readCorpus} from './corpus.mjs';
import {copyScope,wikiArticles} from './downloads.mjs';

const repo=fileURLToPath(new URL('../../../../',import.meta.url));
const [max,...rest]=process.argv.slice(2);
checked(!rest.length&&Number.isSafeInteger(+max)&&+max>0,'usage: discovery:wikisource MAX_REQUESTS');
const corpus=readCorpus(repo),witnesses=json(join(repo,'bonsai/zarathustra/witnesses.json'));
const choices=json(join(repo,'access/public-corpus/reading-copies.v1.json')).editions;
let requests=0;
async function query(host,params){
  checked(/^[a-z-]+\.wikisource\.org$/.test(host),'unexpected provider');
  checked(++requests<=Number(max),'Wikisource request budget exceeded');
  if(requests>1)await delay(1000);
  const search=new URLSearchParams({action:'query',format:'json',formatversion:2,maxlag:5,...(params.prop?.includes('revisions')?{rvprop:'ids|timestamp'}:{}),...params});
  const res=await fetch('https://'+host+'/w/api.php?'+search,{signal:AbortSignal.timeout(30000),redirect:'error',
    headers:{'User-Agent':'TreeOfSophia/1.0 (https://github.com/8Dionysus/Tree-of-Sophia; Wikisource revision check)'}});
  checked(res.ok,'Wikisource returned '+res.status);
  const payload=await res.json();
  checked(!payload.error&&!payload.warnings&&(payload.query||payload.batchcomplete),'incomplete reply from '+host+' '+JSON.stringify(payload.error??payload.warnings??{}).slice(0,300));
  return payload;
}
async function read(host,params){
  const payload=await query(host,params);
  checked(!payload.continue&&payload.query?.pages,'partial revision list from '+host);
  return payload.query.pages;
}
// An unchanged article can include a different set of leaves through templates.
// The Page namespace differs by site. Keep this observation separate from acquisition IDs.
const namespaces=new Map();
async function includedPages(host,articles) {
  if(!namespaces.has(host)){
    const meta=await query(host,{meta:'siteinfo',siprop:'namespaces'});
    const ns=Object.values(meta.query.namespaces).find(n=>n.canonical==='Page');
    checked(ns&&Number.isInteger(ns.id),'no Page namespace at '+host);
    namespaces.set(host,ns.id);
  }
  const leaves=new Map();
  for(let i=0;i<articles.length;i+=50){
    const params={generator:'templates',gtlnamespace:namespaces.get(host),gtllimit:500,
      revids:articles.slice(i,i+50).map(p=>p.expected).join('|'),prop:'revisions'};
    let more;
    do {
      const response=await query(host,{...params,...more});
      for(const p of response.query?.pages??[]){
        const tip=p.revisions?.[0];
        checked(p.ns===params.gtlnamespace&&tip?.revid&&(!leaves.has(p.title)||leaves.get(p.title).observed===tip.revid),
          'missing or changing scan page '+p.title);
        leaves.set(p.title,{title:p.title,observed:tip.revid,edited:tip.timestamp});
      }
      more=response.continue;
    }while(more);
  }
  return [...leaves.values()].sort((a,b)=>a.title<b.title?-1:a.title>b.title?1:0);
}
const groups=new Map(),editions=[];
for(const e of corpus.editions.values()){
  const host=new URL(e.version.sourceUrl).hostname;
  if(!host.endsWith('.wikisource.org'))continue;
  const id=e.version.id,articles=wikiArticles(e),inputs=[];
  for(const article of articles){
    checked(new URL(article.url).hostname===host,'article belongs to a different source');
    inputs.push({type:'article',expected:article.revision});
  }
  const metadata=join(repo,dirname(e.selected.packetRef),'source-metadata-snapshot.json');
  const source=existsSync(metadata)?json(metadata).source:null;
  const pages=[source,...(source?.books??[])].flatMap(part=>part?.transcluded_pages??[]);
  for(const p of pages)inputs.push({type:'transclusion',expected:p.revid});
  const edition={versionId:id,revision:e.version.revision,host,articles:articles.length,
    transclusions:pages.length,scope:pages.length?'articles-and-recorded-pages':'recorded-articles-only',inputs};
  // The 1913 witness records the latest edit across the scan, not an oldid for each page.
  if(id===witnesses.corpus.ru.versionId){
    const scan=witnesses.witnesses.ru.sources[0];
    const prefix=decodeURIComponent(new URL(scan.url).pathname).split(':').slice(1).join(':').replaceAll('_',' ')+'/';
    const current=await read(host,{generator:'allpages',gapnamespace:104,gaplimit:500,gapprefix:prefix,prop:'revisions'});
    checked(current.length===scan.pages,'scan membership changed, verify its extent');
    edition.scope='scan-edit-cutoff';
    edition.revisedUntil=scan.revisedUntil;
    for(const p of current){
      const tip=p.revisions[0];
      inputs.push({type:'scan-page',title:p.title,cutoff:scan.latestRevision,observed:tip.revid,
        changedAfterCutoff:tip.timestamp>scan.revisedUntil||tip.revid>scan.latestRevision});
    }
  }
  checked(inputs.length,'missing revision evidence for '+id);
  if(!groups.has(host))groups.set(host,new Map());
  const rows=groups.get(host);
  for(const row of inputs)if(row.type!=='scan-page'){
    checked(Number.isSafeInteger(row.expected)&&row.expected>0,'bad oldid for '+id);
    if(!rows.has(row.expected))rows.set(row.expected,[]);
    rows.get(row.expected).push(row);
  }
  editions.push(edition);
}
for(const [host,rows] of groups){
  const ids=[...rows.keys()];
  for(let i=0;i<ids.length;i+=50){
    const found=await read(host,{prop:'info|revisions',revids:ids.slice(i,i+50).join('|')});
    for(const page of found)for(const rev of page.revisions??[]){
      for(const input of rows.get(rev.revid)??[])Object.assign(input,{title:page.title,observed:page.lastrevid});
    }
  }
}
const tasks=[];
for(const e of editions){
  const articles=e.inputs.filter(r=>r.type==='article');
  if(!articles.length||articles.some(a=>!a.observed))continue;
  const current=await includedPages(e.host,articles);
  const ids=rows=>digest(JSON.stringify(rows.map(p=>[p.title,p.observed])));
  const recorded=e.inputs.filter(r=>r.type==='transclusion');
  const choice=choices[e.versionId], source=corpus.editions.get(e.versionId);
  const baseline=choice?.scope===copyScope(source)?choice.scanObservation:undefined;
  const expected=recorded.length?new Set(recorded.map(p=>p.title)):null;
  const changed=expected?expected.size!==current.length||current.some(p=>!expected.has(p.title)):
    baseline?ids(current)!==baseline.sha256:current.length>0;
  const basis=expected?'source-pages':baseline?'later-observation':'article-only';
  e.membership={basis,status:changed?'inspect':'same',count:current.length,sha256:ids(current),
    baseline,leaves:expected&&!changed?undefined:current};
  if(changed)tasks.push({versionId:e.versionId,type:'scan-membership',status:'inspect',basis,
    action:'compare-included-pages',url:wikiArticles(source)[0].url});
}
for(const e of editions)for(const row of e.inputs){
  const status=!row.observed?'unresolved':row.type==='scan-page'?
    (row.changedAfterCutoff?'inspect':'within-cutoff'):row.observed===row.expected?'same':'inspect';
  row.status=status;
  if(status==='same'||status==='within-cutoff')continue;
  const search=row.observed&&row.expected?`diff=${row.observed}&oldid=${row.expected}`:`oldid=${row.observed??row.expected}`;
  tasks.push({versionId:e.versionId,...row,url:'https://'+e.host+'/w/index.php?'+search,
    action:status==='inspect'?'compare-source-page-and-selected-text':'check-public-revision'});
}
console.log(JSON.stringify({schema:'tos.wikimedia.revisions.v1',snapshotRevision:corpus.revision,observedAt:new Date().toISOString(),
  requests,editions,tasks},null,2));
if(tasks.some(row=>row.status==='unresolved'))process.exitCode=1;
