// The site's service worker (E3): the stands open without a network once they were read or saved for it.
// Files whose names carry their content's hash (the build's assets, the layer store by SHA-256) never change and are
// served from the cache first; a stand's page is asked of the network first and falls back to the copy last kept;
// the site's other files (its root files and the files under /__research/ whose names stay) are served from the cache
// while a fresh copy is fetched. The page may ask to keep a list
// of files at once (save a stand for working offline), and is told how far it got. Nothing here is sent anywhere.
const VERSION='tos-offline-v1';
const IMMUTABLE=`${VERSION}-immutable`,PAGES=`${VERSION}-pages`,ROOT=`${VERSION}-root`;
const STANDS=new Set(['/','/zarathustra/','/antiquity/','/aesthetics/','/population/']);

/** How a request is served: 'immutable', 'page', 'root' or null (left to the network). */
function routeOf(url,origin){
  if(url.origin!==origin)return null;
  const path=url.pathname;
  if(/^\/__research\/(assets\/|layers\/sha256\/[0-9a-f]{64}$)/.test(path))return 'immutable';
  if(STANDS.has(path)||STANDS.has(`${path}/`))return 'page';
  if(path.startsWith('/__research/read/'))return null;
  if(path.startsWith('/read/')&&path.endsWith('/'))return 'page';
  if(path==='/read/reading.css'||path==='/read/citation.js'||path==='/theme.js'||path.startsWith('/__research/'))return 'root';
  return null;
}

// The offline copy is optional. A full disk or a denied Cache Storage operation must not
// turn a successful response into a network error, or hold the whole body before first paint.
async function cached(store,key,options){
  try{return await (await caches.open(store)).match(key,options);}catch{return undefined;}
}
// A gateway can return HTML with a successful status. Never pin that response
// to a module's permanent URL, including when saving a stand for offline use.
function usable(url,response){
  if(!response?.ok||response.status===206)return false;
  if(!new URL(url).pathname.endsWith('.js'))return true;
  return response.status===200&&/^(?:application|text)\/(?:java|ecma)script(?:\s*;|$)/i.test(response.headers.get('content-type')??'');
}
async function fresh(event,store,key){
  const response=await fetch(event.request);
  if(usable(event.request.url,response)){
    const copy=response.clone();
    event.waitUntil(caches.open(store).then(cache=>cache.put(key,copy)).catch(()=>{}));
  }
  return response;
}
async function immutable(event){
  // A successful retry repairs the original offline copy, including for the next visit.
  const url=new URL(event.request.url);
  if(url.search==='?tos-retry=1'&&url.pathname.endsWith('.js'))return fresh(event,IMMUTABLE,url.origin+url.pathname);
  const kept=await cached(IMMUTABLE,event.request);
  return usable(event.request.url,kept)?kept:fresh(event,IMMUTABLE,event.request);
}
// A stand's private view state does not belong in the cache key. Its language does.
function pageKey(url){
  if(url.pathname.startsWith('/read/'))return url.pathname;
  const lang=url.searchParams.get('lang');
  return url.pathname+(lang?'?lang='+encodeURIComponent(lang):'');
}
async function page(event){
  const key=pageKey(new URL(event.request.url));
  try{return await fresh(event,PAGES,key);}
  catch(error){const kept=await cached(PAGES,key);if(kept)return kept;throw error;}
}
async function root(event){
  const request=event.request;
  const saved=await cached(ROOT,request,{ignoreSearch:true});
  const kept=usable(request.url,saved)?saved:null;
  const update=fresh(event,ROOT,request);
  if(!kept)return update;
  if(request.cache==='reload'||request.cache==='no-cache')return update.catch(()=>kept);
  event.waitUntil(update.catch(()=>{}));
  return kept;
}

self.addEventListener('install',event=>{event.waitUntil(self.skipWaiting());});
self.addEventListener('activate',event=>{event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith('tos-offline-')&&!name.startsWith(VERSION))await caches.delete(name);
  await self.clients.claim();
})());});
self.addEventListener('fetch',event=>{
  const request=event.request;if(request.method!=='GET')return;
  const route=routeOf(new URL(request.url),self.location.origin);
  if(route==='immutable')event.respondWith(immutable(event));
  else if(route==='page'&&request.mode==='navigate')event.respondWith(page(event));
  else if(route==='root')event.respondWith(root(event));
});
// {type:'keep', urls:[...]} keeps each file by its own route; the port hears {done, total, failed} as it goes.
self.addEventListener('message',event=>{
  const message=event.data,port=event.ports?.[0];if(message?.type!=='keep'||!Array.isArray(message.urls))return;
  event.waitUntil((async()=>{
    const urls=[...new Set(message.urls.map(String))],report={done:0,total:urls.length,failed:0};
    for(const address of urls){
      const url=new URL(address,self.location.origin),route=routeOf(url,self.location.origin);
      try{
        const name=route==='immutable'?IMMUTABLE:route==='page'?PAGES:route==='root'?ROOT:null;if(!name)throw new Error('not kept');
        const cache=await caches.open(name),key=route==='page'?pageKey(url):url.href;
        if(!usable(url.href,await cache.match(key))){
          const response=await fetch(url.href,{credentials:'same-origin'});
          if(!usable(url.href,response))throw new Error('unusable response');
          await cache.put(key,response);
        }
        report.done++;
      }catch{report.failed++;}
      if((report.done+report.failed)%25===0)port?.postMessage({...report,running:true});
    }
    port?.postMessage({...report,running:false});
  })());
});
self.tosOfflineRoute=routeOf;
