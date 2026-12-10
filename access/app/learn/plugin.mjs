// The path of initiation (access/app/README.md): a guided walk through the agent interface on the real Tree, served by
// the live dev server beside the panel «Интерфейс». Like the panel it lives outside the interface's own paths, so no
// interface edit can break the way it teaches back.
//
// On the practice ground only (TOS_APP_MODE=practice) it plays the agent of the lessons: a scripted link-finder that
// proposes one real link through the bridge's MCP, as any agent would, and one interface edit recorded as a real
// interface commit. On the person's own Tree it only keeps the scroll of what was learned.
import {existsSync, mkdirSync, readFileSync, writeFileSync, appendFileSync} from 'node:fs';
import {homedir} from 'node:os';
import {dirname, join} from 'node:path';
import {request as httpRequest} from 'node:http';
import {fileURLToPath} from 'node:url';
import {mergeProgress, shownProgress} from '../../web/src/shell/progress.mjs';

const here = dirname(fileURLToPath(import.meta.url));
// The name of the practice ground, written when it was cloned (tos-app.mjs ensurePractice); a reset gives a new one.
const groundOf = repo => { try { return readFileSync(join(repo, '.git', 'tos-ground'), 'utf8').trim(); } catch { return null; } };
const ROUTE = /^\/__learn\/(learn\.js|learn\.css|v1\/[a-z-]+)(?:\?.*)?$/;
const LOOPBACK = /^(?:127\.0\.0\.1|localhost)(?::\d+)?$/;
export const DEMO_FILE = 'access/web/src/public-research/public-research.css';
export const DEMO_MARK = '/* Учебная правка полигона: золотая черта под верхней панелью. */';
const DEMO_RULE = `${DEMO_MARK}\n#research-bar[id]{box-shadow:inset 0 -2px 0 #d8b46a,0 10px 30px -14px #d8b46acc}\n`;

const send = (res, status, body, type = 'application/json; charset=utf-8') => {
  res.statusCode = status;
  res.setHeader('content-type', type);
  res.setHeader('cache-control', 'no-store');
  res.end(type.startsWith('application/json') ? JSON.stringify(body) : body);
};
const readBody = req => new Promise((ok, fail) => {
  let data = '';
  req.on('data', chunk => { data += chunk; if (data.length > 1 << 15) req.destroy(); });
  req.on('end', () => { try { ok(data ? JSON.parse(data) : {}); } catch (error) { fail(error); } });
  req.on('error', fail);
});

export const progressFile = (home = process.env.TOS_APP_HOME ?? join(process.env.XDG_DATA_HOME ?? join(homedir(), '.local', 'share'), 'tos')) => join(home, 'learn.json');
export function readProgress(file = progressFile()) {
  try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return {schema: 'tos.learn.v1', steps: {}, finished: null}; }
}
// The person's progress has one shape for the application and the site (TOS-D-0098): access/web/src/shell/progress.mjs.
export {LEVELS, SOUND_MODES, mergeProgress, soundSettings, levelOf} from '../../web/src/shell/progress.mjs';
/** The places of the lesson's link, as the stand's collection cites them: the Phaedo on death as separation and
 *  Lucretius on death as no longer being — a link the stand's own branches do not make. */
export function lessonLink(repo) {
  const collection = JSON.parse(readFileSync(join(repo, 'bonsai', 'antiquity', 'collection.json'), 'utf8'));
  const cite = id => collection.passages.find(item => item.id === id)?.body?.cite?.[0];
  const from = cite('phaedo-separation'), to = cite('nature-death');
  if (!from || !to) throw new Error('в бонсае Античности нет мест урока (phaedo-separation, nature-death)');
  // The link form of the canon (TOS-D-0091) takes a quotation of each place, word for word from the original: Phaedo 64c
  // and Lucretius III 830. Without them the desk keeps «Принять» shut and the lesson's written link never comes.
  return {kind: 'contrasts', from, to, quotes: {from: 'ἀπὸ τοῦ σώματος ἀπαλλαγήν', to: 'nil igitur mors est ad nos'}};
}

export function lessonProposal(repo) {
  return {
    kind: 'proposal',
    author: {type: 'agent', id: 'tutor-link-finder', model: 'сценарий урока, без модели', role: 'link-finder'},
    targets: ['antiquity:reading:phaedo-separation'],
    grounds: ['antiquity:reading:phaedo-separation', 'antiquity:reading:nature-death'],
    intent: 'Связать «Федон» о смерти как отделении души и Лукреция о смерти как конце ощущения',
    body: {category: 'relation', variant: 'missing', change: {
      statement: 'Смерть как отделение души от тела и смерть как то, что нас не касается: два ответа на страх смерти — Платон надеется, Лукреций утешает.',
      link: lessonLink(repo),
    }},
  };
}

function mcp(bridge, payload) {
  const target = new URL(bridge);
  return new Promise((ok, fail) => {
    const body = JSON.stringify(payload);
    const req = httpRequest({host: target.hostname, port: target.port, path: '/mcp', method: 'POST',
      headers: {'content-type': 'application/json', 'content-length': Buffer.byteLength(body), host: target.host}}, res => {
      let data = ''; res.on('data', c => { data += c; }); res.on('end', () => { try { ok(JSON.parse(data)); } catch (error) { fail(error); } });
    });
    req.on('error', fail); req.end(body);
  });
}

/** The lesson's agent: one proposal through MCP, as an agent outside the page would make it. */
export async function proposeLessonLink({repo, bridge}) {
  const answer = await mcp(bridge, {jsonrpc: '2.0', id: 1, method: 'tools/call', params: {name: 'tos.act.append', arguments: lessonProposal(repo)}});
  const result = answer?.result;
  const text = result?.content?.[0]?.text;
  const value = text ? JSON.parse(text) : null;
  if (!result || result.isError) throw new Error(value?.error ?? answer?.error?.message ?? 'мост не принял предложение');
  return value; // {seq, id, digest, collisions}
}

/** The lesson's interface edit: one visible change of the stands' look, recorded as an interface commit. */
export async function lessonInterfaceEdit(repo) {
  const file = join(repo, DEMO_FILE);
  const text = readFileSync(file, 'utf8');
  if (!text.includes(DEMO_MARK)) appendFileSync(file, `\n${DEMO_RULE}`);
  const {commitEdit} = await import(join(repo, 'access', 'web', 'tools', 'interface-edits', 'edits.mjs'));
  return commitEdit(repo, {subject: 'Учебная правка: золотая черта под верхней панелью'});
}

/** @returns {import('vite').Plugin} */
export function learnPath({repo, bridge, mode = process.env.TOS_APP_MODE ?? 'work', hub = process.env.TOS_APP_HUB ?? null}) {
  const practice = mode === 'practice';
  return {
    name: 'tos-learn-path',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const match = ROUTE.exec(req.url ?? '');
        if (!match) return next();
        const [, route] = match;
        if (route === 'learn.js') return send(res, 200, readFileSync(join(here, 'learn.js'), 'utf8'), 'text/javascript; charset=utf-8');
        if (route === 'learn.css') return send(res, 200, readFileSync(join(here, 'learn.css'), 'utf8'), 'text/css; charset=utf-8');
        const host = req.headers.host ?? '';
        if (!LOOPBACK.test(host)) return send(res, 403, {error: 'Только с этой машины.'});
        if (req.method === 'POST' && req.headers.origin !== `http://${host}`) return send(res, 403, {error: 'Только со страницы этого сервера.'});
        try {
          if (route === 'v1/context') return send(res, 200, {mode, practice, hub, lesson: practice ? lessonLink(repo) : null, ground: practice ? groundOf(repo) : null});
          if (route === 'v1/progress' && req.method === 'GET') return send(res, 200, shownProgress(readProgress()));
          if (route === 'v1/progress' && req.method === 'POST') {
            const file = progressFile(); mkdirSync(dirname(file), {recursive: true});
            // The body first, then read, merge and write with no await between: overlapping updates keep each other.
            const update = await readBody(req);
            const merged = mergeProgress(readProgress(file), update);
            writeFileSync(file, `${JSON.stringify(merged, null, 2)}\n`);
            return send(res, 200, shownProgress(merged));
          }
          if (!practice) return send(res, 409, {error: 'Учебный агент работает только на полигоне.'});
          if (route === 'v1/agent' && req.method === 'POST') return send(res, 200, await proposeLessonLink({repo, bridge}));
          if (route === 'v1/interface' && req.method === 'POST') return send(res, 200, await lessonInterfaceEdit(repo));
          return send(res, 404, {error: 'Нет такого шага.'});
        } catch (error) {
          return send(res, 500, {error: String(error?.message ?? error)});
        }
      });
    },
    transformIndexHtml() {
      // The Tree's shell is the site's own (access/web/src/shell/shell.mjs); the page learns here that it is inside the
      // application, and which door, so the shell adds the application's items.
      return [
        {tag: 'meta', attrs: {name: 'tos-app', content: JSON.stringify({mode: practice ? 'practice' : 'work', hub})}, injectTo: 'head'},
        {tag: 'script', attrs: {type: 'module', src: '/__learn/learn.js'}, injectTo: 'body'},
      ];
    },
  };
}

export const hasLesson = repo => existsSync(join(repo, 'bonsai', 'antiquity', 'collection.json'));
