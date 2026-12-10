// The live interface (TOS-D-0090): under `npm run live` the dev server gives each stand the panel «Интерфейс» and the
// loopback API behind it. An agent's change of the site's source reloads the page by Vite's own watcher; the panel
// shows every interface commit and takes one step back, back to a point, or a step back back.
//
// The panel and this API live outside the interface's own paths, so no interface edit can break the way back.
import {existsSync, readFileSync, unwatchFile, watchFile} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join, resolve} from 'node:path';
import {request as httpRequest} from 'node:http';
import {fileURLToPath} from 'node:url';
import {commitEdit, undoLast, rollbackTo, redo, snapshot, InterfaceEditRefusal} from './edits.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const ROUTE = /^(?:\/__research)?\/__interface\/(v1\/[a-z]+|panel\.js|panel\.css)(?:\?.*)?$/;
const LOOPBACK = /^(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?$/;

const send = (res, status, body, type = 'application/json; charset=utf-8') => {
  res.statusCode = status;
  res.setHeader('content-type', type);
  res.setHeader('cache-control', 'no-store');
  res.end(type.startsWith('application/json') ? JSON.stringify(body) : body);
};

const readBody = req => new Promise((resolve, reject) => {
  let data = '';
  req.on('data', chunk => { data += chunk; if (data.length > 1 << 16) req.destroy(); });
  req.on('end', () => { try { resolve(data ? JSON.parse(data) : {}); } catch (error) { reject(error); } });
  req.on('error', reject);
});

/**
 * The API: GET v1/state; POST v1/commit {subject}, v1/undo, v1/rollback {to}, v1/redo {sha}.
 * Only a page of this server on the loopback may call it (Host and Origin are checked).
 */
export function interfaceHandler(repo, {listeners = new Set()} = {}) {
  return async (req, res, next) => {
    const match = ROUTE.exec(req.url ?? '');
    if (!match) return next();
    const [, route] = match;
    if (route === 'panel.js') return send(res, 200, readFileSync(`${here}panel.js`, 'utf8'), 'text/javascript; charset=utf-8');
    if (route === 'panel.css') return send(res, 200, readFileSync(`${here}panel.css`, 'utf8'), 'text/css; charset=utf-8');
    const host = req.headers.host ?? '';
    if (!LOOPBACK.test(host)) return send(res, 403, {error: 'Только с этой машины.'});
    if (req.method === 'POST') {
      const origin = req.headers.origin;
      if (origin !== `http://${host}` || !String(req.headers['content-type']).startsWith('application/json'))
        return send(res, 403, {error: 'Только со страницы этого сервера.'});
    }
    if (route === 'v1/events' && req.method === 'GET') {
      // The panel hears of every change of the interface's history, whoever made it: an agent from its shell, another tab.
      res.writeHead(200, {'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive'});
      res.write('retry: 2000\n\n');
      const tell = () => res.write('event: changed\ndata: {}\n\n');
      listeners.add(tell);
      req.on('close', () => listeners.delete(tell));
      return;
    }
    try {
      if (route === 'v1/state' && req.method === 'GET') return send(res, 200, snapshot(repo));
      if (req.method !== 'POST') return send(res, 405, {error: 'POST'});
      const body = await readBody(req);
      const result =
        route === 'v1/commit' ? commitEdit(repo, {subject: String(body.subject ?? '')}) :
        route === 'v1/undo' ? undoLast(repo) :
        route === 'v1/rollback' ? rollbackTo(repo, String(body.to ?? '')) :
        route === 'v1/redo' ? redo(repo, String(body.sha ?? '')) : null;
      if (!result) return send(res, 404, {error: 'Нет такого действия.'});
      return send(res, 200, {result, state: snapshot(repo)});
    } catch (error) {
      if (error instanceof InterfaceEditRefusal) return send(res, 409, {error: error.message, paths: error.paths ?? []});
      return send(res, 500, {error: String(error?.message ?? error)});
    }
  };
}

/**
 * The person's bridge behind the live page (TOS-D-0083, TOS-D-0089): the page of this dev server reaches the act journal
 * at `/__bridge/v1/` as a page the bridge served would. The bridge keys the person's store by a cookie it gives its own
 * pages, so the relay takes that key from the bridge and adds it — only for a page of this server on the loopback.
 */
export function bridgeRelay(bridge, {web = null} = {}) {
  const target = new URL(bridge);
  if (!LOOPBACK.test(target.host)) throw new Error(`the bridge must be on the loopback: ${bridge}`);
  let cookie = null;
  const key = () => new Promise(resolve => {
    httpRequest({host: target.hostname, port: target.port, path: '/home/', method: 'GET'}, res => {
      res.resume();
      const set = [].concat(res.headers['set-cookie'] ?? []).find(line => line.startsWith('tos_bridge='));
      resolve(set ? set.split(';')[0] : null);
    }).on('error', () => resolve(null)).end();
  });
  // The stands' layers are only in a build, and the public corpus may not be fetched into access/web/public: both then
  // come from the built site the bridge serves.
  const fromBuild = url => {
    if (/^\/__research\/layers\//.test(url)) return true;
    if (!/^\/__research\/public-corpus\//.test(url)) return false;
    let relative;
    try { relative = decodeURIComponent(url.split('?')[0]).replace(/^\/__research\//, ''); }
    catch { return true; } // a malformed address goes to the build, which answers it, and never throws here
    return !web || relative.includes('..') || !existsSync(join(web, 'public', relative));
  };
  return async (req, res, next) => {
    const url = req.url ?? '';
    if (fromBuild(url) && (req.method === 'GET' || req.method === 'HEAD')) {
      const upstream = httpRequest({host: target.hostname, port: target.port, path: url, method: req.method,
        headers: {host: target.host}}, answer => { res.writeHead(answer.statusCode ?? 502, answer.headers); answer.pipe(res); });
      upstream.on('error', () => { if (!res.headersSent) send(res, 502, {error: 'Мост не отвечает.'}); });
      return upstream.end();
    }
    if (!/^\/__bridge\/v1\//.test(url)) return next();
    const host = req.headers.host ?? '';
    const origin = req.headers.origin;
    if (!LOOPBACK.test(host) || (origin && origin !== `http://${host}`)) return send(res, 403, {error: 'foreign origin'});
    cookie ??= await key();
    if (!cookie) return send(res, 502, {error: `Мост ${bridge} не отвечает. Запустите access/web/tools/local-loop.sh --live.`});
    const headers = {...req.headers, host: target.host, cookie};
    if (origin) headers.origin = target.origin;
    const upstream = httpRequest({host: target.hostname, port: target.port, path: req.url, method: req.method, headers}, answer => {
      // A restarted bridge has a new key: the next request takes it again.
      if (answer.statusCode === 401 || answer.statusCode === 403) cookie = null;
      res.writeHead(answer.statusCode ?? 502, answer.headers);
      answer.pipe(res);
    });
    upstream.on('error', () => { cookie = null; if (!res.headersSent) send(res, 502, {error: 'Мост не отвечает.'}); });
    // A page that reloads or closes lets go of its event stream at the bridge too; the bridge keeps only a few.
    res.on('close', () => { if (!res.writableFinished) upstream.destroy(); });
    req.pipe(upstream);
  };
}

/** @returns {import('vite').Plugin} */
export function interfaceEdits({repo, bridge}) {
  return {
    name: 'tos-interface-edits',
    apply: 'serve',
    configureServer(server) {
      // The stands at the addresses the published site gives them: /antiquity/ rather than /__research/antiquity/.
      server.middlewares.use((req, res, next) => {
        const stand = /^\/(?:(home|antiquity|zarathustra|aesthetics|population)\/?)?(\?.*)?$/.exec(req.url ?? '');
        if (!stand) return next();
        res.statusCode = 302;
        res.setHeader('location', `/__research/${stand[1] ?? 'home'}/${stand[2] ?? ''}`);
        res.end();
      });
      const listeners = new Set();
      server.middlewares.use(interfaceHandler(repo, {listeners}));
      if (bridge) server.middlewares.use(bridgeRelay(bridge, {web: resolve(repo, 'access/web')}));
      // A commit, a step back or an edit not yet recorded: every open panel refreshes itself.
      let timer = null;
      const changed = () => { clearTimeout(timer); timer = setTimeout(() => { for (const tell of listeners) tell(); }, 250); };
      const log = resolve(repo, execFileSync('git', ['rev-parse', '--git-path', 'logs/HEAD'], {cwd: repo, encoding: 'utf8'}).trim());
      watchFile(log, {interval: 400}, changed);
      const web = resolve(repo, 'access/web');
      server.watcher.on('all', (_event, file) => { if (file.startsWith(web)) changed(); });
      server.httpServer?.once('close', () => unwatchFile(log, changed));
    },
    transformIndexHtml() {
      return [
        {tag: 'script', attrs: {type: 'module', src: '/__interface/panel.js'}, injectTo: 'body'},
      ];
    },
  };
}
