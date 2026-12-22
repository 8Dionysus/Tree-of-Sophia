// Walk public addresses through the actual site's Worker, with only ASSETS
// supplied by the build directory. No network or credentials are involved.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import worker from '../../../deploy/cloudflare-worker/src/public-research-entry.ts';
import {BONSAI_LOCALES} from '../../../../bonsai/lib/locale-tag.mjs';
import {checked,digest,editionPath,readCorpus,unitPath} from './corpus.mjs';
import {html,origin} from './html.mjs';

const repo=fileURLToPath(new URL('../../../../',import.meta.url));
const out=join(repo,'access/deploy/cloudflare-worker/dist-public-research');
const env={ASSETS:{async fetch(request) {
  const path=new URL(request.url).pathname;
  try {
    return new Response(readFileSync(join(out,path,path.endsWith('/')?'index.html':'')));
  } catch(error) {
    if(error.code!=='ENOENT')throw error;
    return new Response(null,{status:404});
  }
}}};
async function get(path,country) {
  const request=new Request(origin+path);
  if(country)Object.defineProperty(request,'cf',{value:{country}});
  const response=await worker.fetch(request,env);
  checked(response.status===200,`${path} returned ${response.status}`);
  return response;
}
const index=await (await get('/read/discovery.json')).json();
const report=await (await get('/read/coverage.json')).json();
const corpus=readCorpus(repo);
checked(report.snapshotRevision===corpus.revision && index.snapshotRevision===corpus.revision &&
  report.revision===index.revision && digest(JSON.stringify(index.pages))===index.revision,'stale index');
const sitemap=async path=>{
  const xml=await (await get(path)).text();
  const urls=[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1].replaceAll('&amp;','&'));
  checked(urls.length&&urls.length<=50000&&Buffer.byteLength(xml)<=50*1024*1024,'sitemap protocol limits '+path);
  if(!xml.includes('<sitemapindex '))return urls;
  checked(path==='/sitemap.xml','nested sitemap index');
  return (await Promise.all(urls.map((url,i)=>{
    const part=`/sitemap-${i+1}.xml`;
    checked(url===origin+part,'unexpected sitemap location');
    return sitemap(part);
  }))).flat();
};
const locations=await sitemap('/sitemap.xml'),remaining=new Set(locations);
checked(remaining.size===report.indexed&&remaining.size===locations.length,'sitemap count');
const forms=new Map();
for(const p of index.pages)if(!p.index){
  if(!forms.has(p.id))forms.set(p.id,[]);
  forms.get(p.id).push(p.lang);
}
const outgoing=new Map(),pages=new Set(),anchors=new Set(),targets=new Map(),translations=new Map();
const assets=new Set(['/read/discovery.json','/read/coverage.json','/read/reading.css']);
for(const path of ['/read/reading.css','/read/citation.js'])await (await get(path)).text();
let files=0,quotes=0;
async function page(path,expected=BONSAI_LOCALES) {
  const body=await (await get(path)).text(), url=origin+path;
  const schema=JSON.parse(body.match(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/s)?.[1]??'null');
  checked(!pages.has(path)&&schema?.url===url&&body.includes(`<link rel="canonical" href="${url}"`)&&
    /<h1\b[^>]*>\s*[^<\s]/u.test(body)&&body.includes('</html>'),'invalid or repeated page '+path);
  checked(remaining.delete(url)===!body.includes('content="noindex, follow"'),'sitemap mismatch '+path);
  if(path.startsWith('/read/text/'))checked(body.includes('class="citation"')&&body.includes(`href="${path}">${url}</a>`),'citation '+path);
  pages.add(path);
  outgoing.set(path,new Set([...body.matchAll(/<a href="(\/read\/[^"#]*)/g)].map(m=>m[1])));
  for(const [,id] of body.matchAll(/\sid="([^"]+)"/g))anchors.add(path+'#'+id);
  for(const [,href] of body.matchAll(/href="(\/read\/[^"]*|#[^"]+)"/g)){
    const target=href.startsWith('#')?path+href:href;
    if(!targets.has(target))targets.set(target,path);
  }
  const alternates=[...body.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)];
  if(!path.startsWith('/read/text/')){
    const links=new Map(alternates.map(([,lang,value])=>[lang,value]));
    const current=body.match(/<html lang="([^"]+)"/)?.[1];
    checked(links.get(current)===url&&expected.includes('ru')&&expected.includes('en')&&expected.every(l=>links.has(l)),'locale missing '+path);
    translations.set(url,links);
  }
  return body;
}

for(const stand of ['',...report.stands]){
  const route=stand?'/'+stand+'/':'/';
  for(const lang of BONSAI_LOCALES){
    const path=route+(lang==='en'?'':'?lang='+lang);
    const html=await page(path);
    // A scripted first frame must be safe even when no entry module has run yet.
    const interactive=html.replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi,'');
    checked(html.includes('data-public-entry-fallback')&&!interactive.includes('data-public-entry-fallback'),'static entry covers '+path);
    const modules=[...interactive.matchAll(/<script\b[^>]*type="module"[^>]*src="([^"]+)"/g)];
    checked(modules.length&&modules.every(([,src])=>/-[\w-]{8}\.js$/.test(src)),'unversioned offline module on '+path);
  }
}
for(const p of index.pages) {
  const summary=await page(p.path,forms.get(p.id));
  if(!p.index)continue;
  const e=corpus.editions.get(p.id),v=e?.version;
  const data=await (await get(p.index)).json();
  assets.add(p.index);
  checked(v&&editionPath(v)===p.path&&v.revision===data.revision&&data.units.length===e.units.length&&
    data.sections.length===e.sections.length&&JSON.stringify(data.files)===JSON.stringify(p.files),'edition index '+p.id);
  for(const url of [data.tei?.catalogue,...(data.tei?.viewers??[]).map(v=>v.url)].filter(Boolean)){
    checked(summary.includes(`href="${html(url)}"`),'missing library reference '+p.id);
  }
  for(const scan of data.scans??[]){
    checked([scan.url,scan.index].filter(Boolean).every(url=>summary.includes(`href="${html(url)}"`)),'missing scan '+p.id);
  }
  for(const f of p.files) {
    if(f.countries) {
      const unknown=await worker.fetch(new Request(origin+f.path),env);
      const other=await worker.fetch(new Request(origin+f.path.replace(f.countries.join('-')+'/','')),env);
      checked(unknown.status===403&&other.status===404,'missing territory check '+f.path);
    }
    const response=await get(f.path,f.countries?.[0]);
    const bytes=Buffer.from(await response.arrayBuffer());
    checked(bytes.length===f.bytes&&digest(bytes)===f.sha256&&response.headers.get('Content-Disposition')?.startsWith('attachment')&&
      summary.includes(f.path),'download '+f.path);
    files++;
    assets.add(f.path);
  }
  const addresses=new Set(p.addresses.map(suffix=>p.path+suffix));
  for(const [i,entry] of data.units.entries()) {
    const u=e.units[i],path=unitPath(v,u);
    checked(addresses.delete(path)&&u.id===entry.id&&entry.path===path&&(await page(path)).includes(`class="source" lang="${v.language}">${html(u.text)}</p>`),'unit '+path);
    for(const q of entry.quotes??[]) {
      const last=corpus.locations.get(q.last);
      checked(last?.edition===e&&last.unit.ordinal>=u.ordinal,'invalid quote range '+path);
      const span=e.units.slice(i,last.unit.ordinal).map(part=>[...part.text].slice(part===u?q.start:0,part===last.unit?q.end:undefined).join('')).join('\n');
      const id=digest(JSON.stringify([v.id,v.revision,u.id,q.start,q.last,q.end]));
      checked(addresses.delete(q.path)&&q.path===p.path+'quote/'+id+'/'&&(await page(q.path)).includes(`>${html(span)}</blockquote>`),'quote '+q.path);
      quotes++;
    }
  }
  for(const [i,part] of e.sections.entries()) {
    checked(part.path===data.sections[i].path,'section '+part.path);
    if(part.end===part.start+1)continue;
    const body=await page(part.path);
    const source=[...body.matchAll(/<p class="source" [^>]+>(.*?)<\/p>/gs)];
    checked(addresses.delete(part.path)&&source.length===part.end-part.start&&source.every((m,j)=>m[1]===html(e.units[part.start+j].text)),'section text '+part.path);
  }
  checked(!addresses.size,'unknown child of '+p.path);
}
const broken=[...targets].filter(([target])=>!anchors.has(target)&&!pages.has(target)&&!assets.has(target));
checked(!broken.length,'broken targets and sources: '+JSON.stringify(broken.slice(0,8)));
for(const [url,links] of translations)for(const other of links.values()){
  checked(translations.get(other)&&[...translations.get(other).values()].includes(url),'missing return link '+url+' → '+other);
}
// Discoverability requires a chain of ordinary anchors from the site.
const reachable=new Set(['/']);
for(const path of reachable)for(const next of outgoing.get(path)??[])if(pages.has(next))reachable.add(next);
const orphans=[...pages].filter(p=>p.startsWith('/read/')&&!reachable.has(p));
checked(!orphans.length,orphans.length+' orphan pages: '+orphans.slice(0,8).join(', '));
checked(remaining.size===0&&pages.size===report.html+report.localizedEntries&&quotes===report.quotes&&files===report.files&&
  report.versions===corpus.editions.size&&report.units===corpus.locations.size,'incomplete build');
console.log(JSON.stringify({verified:pages.size,targets:targets.size,reachable:reachable.size,translated:translations.size,indexed:report.indexed,quotes,files,snapshot:corpus.revision}));
