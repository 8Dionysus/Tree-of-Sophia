// Check that a deployed build has reached the public routes. No credentials,
// client scripts, user data or search-provider requests are needed.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {checked,digest,json} from './corpus.mjs';
import {origin} from './html.mjs';

const out=fileURLToPath(new URL('../../../deploy/cloudflare-worker/dist-public-research/',import.meta.url));
const [base=origin,...rest]=process.argv.slice(2);
checked(!rest.length&&(base===origin||/^http:\/\/127\.0\.0\.1:\d+$/.test(base)),'expected the public site or local Worker preview');
const index=json(join(out,'read/discovery.json'));
const manifest=json(join(out,'read/coverage.json'));
checked(index.revision===manifest.revision&&index.origin===origin,'build inventory differs');
async function get(path){
  checked(path.startsWith('/')&&!path.startsWith('//')&&new URL(path,base).origin===base,'unexpected address');
  const response=await fetch(base+path,{redirect:'error',signal:AbortSignal.timeout(20000),headers:{'Cache-Control':'no-cache'}});
  checked(response.status===200,`${path} returned ${response.status}`);
  return response;
}
const coverage=await (await get('/read/coverage.json')).json();
checked(coverage.revision===index.revision&&coverage.snapshotRevision===index.snapshotRevision&&
  coverage.indexed===manifest.indexed&&coverage.files===manifest.files,'the live index differs from this build');
const file=index.pages.flatMap(p=>p.files??[]).filter(f=>!f.countries&&f.format==='epub').sort((a,b)=>a.bytes-b.bytes)[0];
const paths=new Set();
for(const stand of manifest.stands){
  const article=index.pages.find(p=>p.stand===stand&&p.lang==='ru'&&p.citations?.length)??
    index.pages.find(p=>p.stand===stand&&p.kind!=='directory'&&p.lang==='ru')??
    index.pages.find(p=>p.stand===stand);
  checked(article,'no published page for '+stand);
  paths.add(article.path);
  if(article.citations?.length)paths.add(article.citations[0]);
}
await Promise.all([
  ...['/sitemap.xml','/read/discovery.json'].map(async path=>{
    const bytes=await (await get(path)).arrayBuffer();
    checked(digest(Buffer.from(bytes))===digest(readFileSync(join(out,path))),'stale published asset '+path);
  }),
  ...[...paths].map(async path=>{
    const body=await (await get(path)).text();
    checked(body.includes(`rel="canonical" href="${origin+path}"`)&&body.includes('<h1')&&
      body.includes('application/ld+json')&&(!path.includes('/quote/')||body.includes('<blockquote')),'missing public text '+path);
  }),
  ...(file?[get(file.path).then(async response=>{
    checked(response.headers.get('content-disposition')?.startsWith('attachment')&&
      digest(Buffer.from(await response.arrayBuffer()))===file.sha256,'published EPUB differs');
  })]:[]),
]);
console.log(JSON.stringify({origin:base,revision:index.revision,indexed:coverage.indexed,
  pages:[...paths],epub:file?.path??null}));
