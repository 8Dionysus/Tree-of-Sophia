// The live interface (TOS-D-0090): the stands served from source by Vite in front of the person's bridge, so a change
// an agent makes to the interface is on the page at once (hot reload), with the interface journal beside it
// (changes.mjs) and its panel on every page (panel.mjs). Active only under `vite` (serve) with TOS_BRIDGE set, as
// access/web/tools/local-loop.sh starts it; the build and the published site never carry it.
//
// The bridge stays the only owner of the act journal and of MCP: the page's /__bridge/ and /mcp requests go through
// to it unchanged, except that the bridge is told the page's origin is its own, and only when it is this loopback
// page's. Everything listens on 127.0.0.1.
import {execFileSync} from 'node:child_process';
import {existsSync,unwatchFile,watchFile} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {InterfaceChangeError,overview,record,restore,undo,INTERFACE_PATHS} from './changes.mjs';

const API='/__interface/v1/';
const PANEL='tools/interface-live/panel.mjs';
const LOOPBACK=['127.0.0.1','localhost'];
// A worker that removes itself: a built site opened on this address earlier may have left its offline worker,
// which would otherwise answer the live pages from its cache.
const RETIRING_WORKER=`self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys())await caches.delete(key);
  await self.registration.unregister();
  for(const client of await self.clients.matchAll({type:'window'}))client.navigate(client.url);
})()));`;

/** @returns {import('vite').Plugin|null} */
export function interfaceLive({bridge=process.env.TOS_BRIDGE,repo=fileURLToPath(new URL('../../../..',import.meta.url))}={}){
  if(!bridge)return null;
  const bridgeUrl=new URL(bridge);
  if(!LOOPBACK.includes(bridgeUrl.hostname))throw new Error(`interface-live: the bridge must be on a loopback address, not ${bridge}`);
  const web=resolve(repo,'access/web');
  let base='/__research/';
  let port=0;
  const hosts=()=>LOOPBACK.map(host=>`${host}:${port}`);
  const ownOrigin=req=>hosts().includes(req.headers.host)&&req.headers.origin===`http://${req.headers.host}`;
  let cookie=null;

  const toBridge={target:bridgeUrl.origin,changeOrigin:true,ws:false,
    configure(proxy){
      proxy.on('proxyReq',(proxyReq,req)=>{
        // The bridge accepts its own origin only; this page is the person's, so it speaks as the bridge's page.
        if(req.headers.origin&&ownOrigin(req))proxyReq.setHeader('origin',bridgeUrl.origin);
      });
    }};

  async function bridgeCookie(){
    if(cookie)return cookie;
    try{
      const response=await fetch(`${bridgeUrl.origin}/`,{redirect:'manual'});
      const set=response.headers.get('set-cookie');
      cookie=set?set.split(';')[0]:null;
    }catch{cookie=null;}
    return cookie;
  }

  return {
    name:'tos-interface-live',
    apply:'serve',
    config(){
      // The public corpus is served from access/web/public when it is fetched there, otherwise from the build the
      // bridge serves; the layers are only in a build.
      const corpusHere=req=>{
        const relative=decodeURIComponent(String(req.url).split('?')[0]).replace(/^\/__research\//,'');
        return !relative.includes('..')&&existsSync(join(web,'public',relative))?req.url:undefined;
      };
      return {server:{host:'127.0.0.1',proxy:{'/__bridge/':toBridge,'/mcp':toBridge,'/__research/layers/':toBridge,
        '/__research/public-corpus/':{...toBridge,bypass:corpusHere}}}};
    },
    configResolved(config){base=config.base;port=config.server.port;},
    configureServer(server){
      // The Worker's paths, as the bridge serves them: / the home page, /<stand>/ a stand, root files beside them.
      server.middlewares.use((req,res,next)=>{
        const url=req.url??'/';
        if(!hosts().includes(req.headers.host)){res.statusCode=421;return res.end('misdirected request');}
        if(url==='/sw.js'){res.setHeader('Content-Type','text/javascript');res.setHeader('Cache-Control','no-store');return res.end(RETIRING_WORKER);}
        if(url.startsWith(API))return api(req,res);
        if(url.startsWith(base)||url.startsWith('/__bridge/')||url.startsWith('/mcp'))return next();
        const path=url.split('?')[0];
        const stand=path.replace(/^\/|\/$/g,'');
        if(path==='/')req.url=`${base}home/`;
        else if(/^[a-z-]+$/.test(stand)&&existsSync(join(web,stand,'index.html'))){
          if(!path.endsWith('/')){res.statusCode=308;res.setHeader('Location',`/${stand}/`);return res.end();}
          req.url=`${base}${stand}/`;
        }
        else req.url=`${base}${url.slice(1)}`;
        next();
      });
      // The person's page carries the bridge's key, as the bridge gives it with each of its own pages.
      server.middlewares.use(async(req,res,next)=>{
        if(req.method==='GET'&&String(req.headers.accept??'').includes('text/html')){
          const value=await bridgeCookie();
          if(value)res.setHeader('Set-Cookie',`${value}; Path=/; HttpOnly; SameSite=Strict`);
        }
        next();
      });

      async function api(req,res){
        const send=(status,value)=>{res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(value));};
        const name=(req.url??'').slice(API.length).split('?')[0];
        try{
          if(req.method==='GET'&&name==='changes')return send(200,overview(repo));
          if(req.method!=='POST')return send(405,{error:'method_not_allowed'});
          if(!ownOrigin(req)||!String(req.headers['content-type']??'').startsWith('application/json'))return send(403,{error:'foreign_origin'});
          const body=await readJson(req);
          let result;
          if(name==='undo')result=undo(repo);
          else if(name==='restore')result=restore(repo,String(body.to??''));
          else if(name==='record')result=record(repo,{said:body.said,by:body.by});
          else return send(404,{error:'unknown'});
          changed();
          return send(200,{result,view:overview(repo)});
        }catch(error){
          return send(error instanceof InterfaceChangeError?409:500,{error:error.code??'failed',message:error.message});
        }
      }

      // Every page hears of a change of the journal, whoever made it (an agent from the CLI, another tab).
      const changed=()=>server.ws.send({type:'custom',event:'tos-interface:changed'});
      const log=resolve(repo,execFileSync('git',['rev-parse','--git-path','logs/HEAD'],{cwd:repo,encoding:'utf8'}).trim());
      watchFile(log,{interval:400},changed);
      let timer=null;
      server.watcher.on('all',(_event,file)=>{
        if(!INTERFACE_PATHS.some(path=>file.startsWith(resolve(repo,path))))return;
        clearTimeout(timer);timer=setTimeout(changed,250);
      });
      server.httpServer?.once('close',()=>unwatchFile(log,changed));
    },
    transformIndexHtml(){
      return [{tag:'script',attrs:{type:'module',src:`${base}${PANEL}`},injectTo:'body'}];
    },
  };
}

function readJson(req){
  return new Promise((resolveBody,reject)=>{
    let size=0;const chunks=[];
    req.on('data',chunk=>{size+=chunk.length;if(size>16_384){reject(new InterfaceChangeError('too_large'));req.destroy();}else chunks.push(chunk);});
    req.on('end',()=>{try{resolveBody(chunks.length?JSON.parse(Buffer.concat(chunks).toString('utf8')):{});}catch{reject(new InterfaceChangeError('bad_json'));}});
    req.on('error',reject);
  });
}
