// Metadata-only change detector. An article oldid does not freeze its
// transclusions. A change in either input is a review task, never a correction.
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
import {existsSync} from 'node:fs';
import {setTimeout as delay} from 'node:timers/promises';
import {checked,json,readCorpus} from './corpus.mjs';
import {wikiArticles} from './downloads.mjs';

const repo=fileURLToPath(new URL('../../../../',import.meta.url));
const [max,...rest]=process.argv.slice(2);
checked(!rest.length&&Number.isSafeInteger(+max)&&+max>0,'usage: discovery:wikisource MAX_REQUESTS');
const corpus=readCorpus(repo),witnesses=json(join(repo,'bonsai/zarathustra/witnesses.json'));
let requests=0;
async function read(host,params){
  checked(/^[a-z-]+\.wikisource\.org$/.test(host),'unexpected provider');
  checked(++requests<=Number(max),'Wikisource request budget exceeded');
  if(requests>1)await delay(1000);
  const search=new URLSearchParams({action:'query',format:'json',formatversion:2,maxlag:5,rvprop:'ids|timestamp',...params});
  const res=await fetch('https://'+host+'/w/api.php?'+search,{signal:AbortSignal.timeout(30000),redirect:'error',
    headers:{'User-Agent':'TreeOfSophia/1.0 (https://github.com/8Dionysus/Tree-of-Sophia; Wikisource revision check)'}});
  checked(res.ok,'Wikisource returned '+res.status);
  const payload=await res.json();
  checked(!payload.error&&!payload.continue&&payload.query,'incomplete provider reply '+(payload.error?.code??host));
  return payload.query.pages??[];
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
