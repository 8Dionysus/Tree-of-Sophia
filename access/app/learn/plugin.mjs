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

const here = dirname(fileURLToPath(import.meta.url));
// The name of the practice ground, written when it was cloned (tos-app.mjs ensurePractice); a reset gives a new one.
const groundOf = repo => { try { return readFileSync(join(repo, '.git', 'tos-ground'), 'utf8').trim(); } catch { return null; } };
const ROUTE = /^\/__learn\/(learn\.js|learn\.css|shell\.js|shell\.css|keymap\.mjs|keymap\.json|sound\.mjs|sound\.json|deployment\.json|v1\/[a-z-]+)(?:\?.*)?$/;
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
export const LEVELS = ['novice', 'expert'];
/**
 * Steps once done stay done: a later write may add steps, never take one away. Uses of an action only grow (a hint
 * retires once its action is in the hand); a hint set aside stays aside; the level is the person's latest choice.
 */
export function mergeProgress(old, update) {
  const steps = {...(old.steps ?? {})};
  for (const [id, at] of Object.entries(update.steps ?? {})) if (typeof at === 'string' && !steps[id]) steps[id] = at;
  const quiz = {...(old.quiz ?? {}), ...(update.quiz ?? {})};
  const uses = {...(old.uses ?? {})};
  for (const [id, count] of Object.entries(update.uses ?? {})) if (Number.isSafeInteger(count) && count > (uses[id] ?? 0)) uses[id] = Math.min(count, 1e6);
  const hints = {...(old.hints ?? {})};
  for (const [id, at] of Object.entries(update.hints ?? {})) if (typeof at === 'string' && !hints[id]) hints[id] = at;
  const sound = soundSettings({...(soundSettings(old.sound ?? {}) ?? {}), ...(soundSettings(update.sound ?? {}) ?? {})});
  const level = LEVELS.includes(update.level) ? update.level : update.level === null ? null : LEVELS.includes(old.level) ? old.level : null;
  return {schema: 'tos.learn.v1', steps, quiz, uses, hints, level, ...(sound ? {sound} : {}),
    finished: old.finished ?? (typeof update.finished === 'string' ? update.finished : null)};
}

/** The person's sound (TOS-D-0095), one for every door: a mode of the sound contract, a volume 0..1, the agent's hand. */
export const SOUND_MODES = ['off', 'quiet', 'full'];
export function soundSettings(value) {
  const out = {};
  if (SOUND_MODES.includes(value.mode)) out.mode = value.mode;
  if (typeof value.volume === 'number' && value.volume >= 0 && value.volume <= 1) out.volume = Math.round(value.volume * 100) / 100;
  if (typeof value.hand === 'boolean') out.hand = value.hand;
  return Object.keys(out).length ? out : null;
}

/** The level the application shows: the person's choice, else novice until the path is walked. */
export const levelOf = progress => progress.level ?? (progress.finished ? 'expert' : 'novice');

/** The places of the lesson's link, as the stand's collection cites them: the Phaedo on death as separation and
 *  Lucretius on death as no longer being — a link the stand's own branches do not make. */
export function lessonLink(repo) {
  const collection = JSON.parse(readFileSync(join(repo, 'bonsai', 'antiquity', 'collection.json'), 'utf8'));
  const cite = id => collection.passages.find(item => item.id === id)?.body?.cite?.[0];
  const from = cite('phaedo-separation'), to = cite('nature-death');
  if (!from || !to) throw new Error('в бонсае Античности нет мест урока (phaedo-separation, nature-death)');
  return {kind: 'contrasts', from, to};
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

// The application's strip learns of a new act without polling from the page: the server asks its own bridge for the
// journal's length every two seconds while a page listens, and tells the pages only when it changed.
const listeners = new Set();
let watching = null, lastSeq = null;
async function journalSeq(bridge) {
  const answer = await mcp(bridge, {jsonrpc: '2.0', id: 1, method: 'tools/call', params: {name: 'tos.act.query', arguments: {view: 'summary'}}}).catch(() => null);
  const text = answer?.result?.content?.[0]?.text;
  try { return text ? JSON.parse(text).next_seq ?? null : null; } catch { return null; }
}
function journalEvents(req, res, bridge) {
  res.writeHead(200, {'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive'});
  res.write(`event: acts\ndata: ${JSON.stringify({seq: lastSeq})}\n\n`);
  listeners.add(res);
  req.on('close', () => { listeners.delete(res); if (!listeners.size) { clearInterval(watching); watching = null; } });
  if (!watching) watching = setInterval(async () => {
    const seq = await journalSeq(bridge);
    if (seq === null || seq === lastSeq) return;
    lastSeq = seq;
    for (const listener of listeners) listener.write(`event: acts\ndata: ${JSON.stringify({seq})}\n\n`);
  }, 2000);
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
        if (route === 'shell.js') return send(res, 200, readFileSync(join(here, 'shell.js'), 'utf8'), 'text/javascript; charset=utf-8');
        if (route === 'shell.css') return send(res, 200, readFileSync(join(here, 'shell.css'), 'utf8'), 'text/css; charset=utf-8');
        if (route === 'keymap.mjs') return send(res, 200, readFileSync(join(repo, 'access', 'web', 'src', 'keymap.mjs'), 'utf8'), 'text/javascript; charset=utf-8');
        if (route === 'sound.mjs') return send(res, 200, readFileSync(join(repo, 'access', 'web', 'src', 'sound.mjs'), 'utf8'), 'text/javascript; charset=utf-8');
        if (route === 'sound.json') return send(res, 200, JSON.parse(readFileSync(join(repo, 'access', 'contracts', 'sound.v1.json'), 'utf8')));
        if (route === 'deployment.json') return send(res, 200, JSON.parse(readFileSync(join(repo, 'access', 'profiles', 'deployment-profile.default.v1.json'), 'utf8')));
        if (route === 'keymap.json') return send(res, 200, JSON.parse(readFileSync(join(repo, 'access', 'contracts', 'keymap.v1.json'), 'utf8')));
        const host = req.headers.host ?? '';
        if (!LOOPBACK.test(host)) return send(res, 403, {error: 'Только с этой машины.'});
        if (req.method === 'POST' && req.headers.origin !== `http://${host}`) return send(res, 403, {error: 'Только со страницы этого сервера.'});
        try {
          if (route === 'v1/context') return send(res, 200, {mode, practice, hub, lesson: practice ? lessonLink(repo) : null, ground: practice ? groundOf(repo) : null});
          if (route === 'v1/progress' && req.method === 'GET') { const progress = readProgress(); return send(res, 200, {...progress, level: levelOf(progress), chosen: progress.level ?? null}); }
          if (route === 'v1/events' && req.method === 'GET') return journalEvents(req, res, bridge);
          if (route === 'v1/progress' && req.method === 'POST') {
            const file = progressFile(); mkdirSync(dirname(file), {recursive: true});
            // The body first, then read, merge and write with no await between: overlapping updates keep each other.
            const update = await readBody(req);
            const merged = mergeProgress(readProgress(file), update);
            writeFileSync(file, `${JSON.stringify(merged, null, 2)}\n`);
            return send(res, 200, {...merged, level: levelOf(merged), chosen: merged.level ?? null});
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
      return [
        {tag: 'script', attrs: {type: 'module', src: '/__learn/shell.js'}, injectTo: 'body'},
        {tag: 'script', attrs: {type: 'module', src: '/__learn/learn.js'}, injectTo: 'body'},
      ];
    },
  };
}

export const hasLesson = repo => existsSync(join(repo, 'bonsai', 'antiquity', 'collection.json'));
