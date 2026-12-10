#!/usr/bin/env node
// The Tree of Sophia as one application on the person's own machine: a launcher icon opens one full-screen window,
// and everything behind it — the bridge with the act journal, the live interface, the bonsai's applier — rises by
// itself and goes down again when the window closes. No terminal.
//
// Two doors (access/app/README.md):
//   «Полигон» — the practice ground: a copy of this checkout of its own (~/.local/share/tos/practice), its own act
//               journal, the same real Tree. The guided path teaches there; nothing the person does there reaches
//               their own bonsai or journal.
//   «Древо»   — the person's own work: this checkout, their journal; the canon changes only through «Принять»
//               (TOS-D-0089), the interface freely with a way back (TOS-D-0090).
//
//   node access/app/tos-app.mjs [--no-window] [--hub-port 8740]
//
// The hub (http://127.0.0.1:8740/) is the window's first page: it shows the Tree waking up — what is prepared and
// what is started — and the two doors. Only one instance runs: a second launch opens one more window of the first.
import {spawn, execFileSync} from 'node:child_process';
import {createServer, request as httpRequest} from 'node:http';
import {connect} from 'node:net';
import {existsSync, lstatSync, mkdirSync, readFileSync, readlinkSync, writeFileSync, rmSync, symlinkSync, cpSync, readdirSync, statSync, createWriteStream} from 'node:fs';
import {homedir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {summary as updateSummary, windowOpen} from './update.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '..', '..');
const args = process.argv.slice(2);
const option = (name, fallback) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : fallback; };
const HUB_PORT = Number(option('--hub-port', process.env.TOS_APP_PORT ?? 8740));
const DOOR = option('--door', null);
const hubUrl = () => `http://127.0.0.1:${HUB_PORT}/${DOOR === 'practice' || DOOR === 'work' ? `?door=${DOOR}` : ''}`;
const data = process.env.TOS_APP_HOME ?? join(process.env.XDG_DATA_HOME ?? join(homedir(), '.local', 'share'), 'tos');
// A test run (TOS_APP_HOME) keeps its log beside its data, out of the person's own log.
const state = process.env.TOS_APP_HOME ? join(process.env.TOS_APP_HOME, 'state')
  : join(process.env.XDG_STATE_HOME ?? join(homedir(), '.local', 'state'), 'tos-app');
mkdirSync(data, {recursive: true});
mkdirSync(state, {recursive: true});

export const MODES = {
  work: {title: 'Древо', repo, bridge: 8742, live: 8743, store: join(data, 'acts')},
  practice: {title: 'Полигон', repo: join(data, 'practice', 'checkout'), bridge: 8744, live: 8745, store: join(data, 'practice', 'acts')},
};
const bridgeBin = join(repo, 'target', 'release', 'tos-access');
// The updater (TOS-D-0103) shares one cargo target among its releases; each release still keeps its own bridge binary.
const cargoTarget = process.env.CARGO_TARGET_DIR ? resolve(process.env.CARGO_TARGET_DIR) : join(repo, 'target');
const site = join(repo, 'access', 'deploy', 'cloudflare-worker', 'dist-public-research');
const rules = join(repo, 'access', 'deploy', 'cloudflare-worker', 'generated');

// ------------------------------------------------------------------ what the hub tells the window
const hub = {
  steps: [],       // {id, title, detail, state: waiting|running|done|failed}
  mode: null,      // the open door
  ready: false,
  error: null,
  lines: [],       // the last lines of what is running, for the curious
};
const listeners = new Set();
const tell = () => { const text = `data: ${JSON.stringify(view())}\n\n`; for (const res of listeners) res.write(text); };
const view = () => ({...hub, lines: hub.lines.slice(-14), url: hub.mode ? `http://127.0.0.1:${MODES[hub.mode].live}/antiquity/` : null,
  practiceExists: existsSync(join(MODES.practice.repo, '.git')), update: updateSummary()});
const log = line => {
  for (const part of String(line).split('\n')) if (part.trim()) hub.lines.push(part.replace(/\x1b\[[0-9;]*m/g, '').slice(0, 240));
  if (hub.lines.length > 400) hub.lines.splice(0, hub.lines.length - 200);
  tell();
};
const logFile = createWriteStream(join(state, 'app.log'), {flags: 'a'});
const note = line => { logFile.write(`${new Date().toISOString()} ${line}\n`); log(line); };

function step(id, title, detail = '') {
  let item = hub.steps.find(s => s.id === id);
  if (!item) { item = {id, title, detail, state: 'waiting'}; hub.steps.push(item); }
  return {
    run(text = detail) { item.state = 'running'; item.detail = text; tell(); },
    done(text = item.detail) { item.state = 'done'; item.detail = text; tell(); },
    fail(text) { item.state = 'failed'; item.detail = text; tell(); },
  };
}

const preparing = new Set();
/** Run a command, its output into the hub's lines; resolves on exit 0. A `hushed` run (cargo) keeps its output to
 *  itself unless it fails: thousands of compiler warnings are not news, an error is. */
function run(command, argv, {cwd = repo, env = {}, hushed = false} = {}) {
  return new Promise((ok, fail) => {
    note(`$ ${command} ${argv.join(' ')}`);
    if (closing) return fail(new Error('приложение закрывается'));
    // Each preparation child leads its own process group, so closing the application stops it with all it started.
    const child = spawn(command, argv, {cwd, env: {...process.env, ...env}, stdio: ['ignore', 'pipe', 'pipe'], detached: true});
    preparing.add(child); child.on('exit', () => preparing.delete(child));
    const kept = [];
    const take = chunk => { if (hushed) kept.push(chunk); else { logFile.write(chunk); log(chunk); } };
    child.stdout.on('data', take);
    child.stderr.on('data', take);
    child.on('error', fail);
    child.on('exit', code => {
      if (code === 0) {
        const warnings = (Buffer.concat(kept).toString('utf8').match(/^warning: /gm) ?? []).length;
        if (warnings) note(`${command}: готово (${warnings} предупреждений компилятора не показаны)`);
        return ok();
      }
      for (const chunk of kept) { logFile.write(chunk); log(chunk); }
      fail(new Error(`${command} ${argv[0] ?? ''}: выход ${code}`));
    });
  });
}

/** Whether something listens on a loopback port already. */
const portTaken = port => new Promise(ok => {
  const socket = connect({host: '127.0.0.1', port});
  socket.once('connect', () => { socket.destroy(); ok(true); });
  socket.once('error', () => ok(false));
  socket.setTimeout(800, () => { socket.destroy(); ok(false); });
});

// The bridge is built again only when one of its inputs is newer than it. Cargo's own dep-info file beside the binary
// (target/release/tos-access.d) lists every input of the build — the Rust sources and every file it embeds from
// access/contracts, ToS/ and bonsai/ — so a few hundred stats answer what a cargo run takes seconds (minutes under
// load) to answer. Anything unreadable means «build».
function bridgeFresh() {
  try {
    const built = statSync(bridgeBin).mtimeMs;
    const info = readFileSync(join(dirname(bridgeBin), 'tos-access.d'), 'utf8');
    const line = info.split('\n').find(row => row.startsWith(bridgeBin + ':')) ?? info.split('\n')[0];
    const inputs = line.slice(line.indexOf(': ') + 2).split(/(?<!\\) /).map(item => item.replace(/\\ /g, ' ').trim()).filter(Boolean);
    if (!inputs.length) return false;
    // The dep-info lists sources, not manifests: a changed feature or dependency in any crate's Cargo.toml counts too.
    for (const extra of ['Cargo.lock', 'Cargo.toml']) inputs.push(join(repo, extra));
    const crates = join(repo, 'rust', 'crates');
    for (const crate of readdirSync(crates)) if (existsSync(join(crates, crate, 'Cargo.toml'))) inputs.push(join(crates, crate, 'Cargo.toml'));
    return inputs.every(input => statSync(input).mtimeMs <= built);
  } catch { return false; }
}

const answers = (port, path) => new Promise(ok => {
  const req = httpRequest({host: '127.0.0.1', port, path, method: 'GET', timeout: 1500}, res => { res.resume(); ok(res.statusCode < 400); });
  req.on('error', () => ok(false)); req.on('timeout', () => { req.destroy(); ok(false); }); req.end();
});
const sleep = ms => new Promise(ok => setTimeout(ok, ms));

// ------------------------------------------------------------------ preparing the checkout once
let prepared = null;
async function prepare() {
  const packages = step('packages', 'Корни', 'пакеты сайта');
  if (existsSync(join(repo, 'access', 'web', 'node_modules', 'vite'))) packages.done('пакеты сайта на месте');
  else { packages.run('ставлю пакеты сайта (один раз)'); await run('npm', ['ci', '--prefix', 'access/web', '--no-audit', '--no-fund']); packages.done('пакеты сайта поставлены'); }

  const rulesStep = step('rules', 'Закон', 'точные правила браузера');
  if (existsSync(join(rules, 'tos_web_rules.js'))) rulesStep.done('правила браузера собраны');
  else {
    rulesStep.run('собираю правила браузера из Rust (один раз)');
    await run('cargo', ['build', '--locked', '--release', '-q', '-p', 'tos-web-rules', '--features', 'wasm', '--target', 'wasm32-unknown-unknown']);
    const bindgen = process.env.TOS_WASM_BINDGEN ?? findBindgen();
    if (!bindgen) throw new Error('нужен wasm-bindgen 0.2.128 (access/web/INTERFACE_PLAN.md)');
    await run(bindgen, ['--target', 'web', '--out-name', 'tos_web_rules', '--out-dir', rules, join(cargoTarget, 'wasm32-unknown-unknown', 'release', 'tos_web_rules.wasm')]);
    rulesStep.done('правила браузера собраны');
  }

  const build = step('site', 'Крона', 'стенды');
  if (existsSync(join(site, 'antiquity', 'index.html')) && existsSync(join(site, 'layers'))) build.done('стенды собраны');
  else { build.run('собираю стенды и слои (один раз, несколько минут)'); await run('npm', ['run', 'build:public-research', '--prefix', 'access/web']); build.done('стенды собраны'); }

  const bridge = step('bridge', 'Мост', 'tos bridge');
  if (bridgeFresh()) { bridge.done('мост готов, слушает только 127.0.0.1'); return; }
  bridge.run('собираю мост: его исходники изменились');
  await run('cargo', ['build', '--release', '--quiet', '-p', 'tos-access', '--bin', 'tos-access'], {hushed: true});
  if (cargoTarget !== join(repo, 'target')) {
    mkdirSync(dirname(bridgeBin), {recursive: true});
    for (const file of ['tos-access', 'tos-access.d']) cpSync(join(cargoTarget, 'release', file), join(dirname(bridgeBin), file));
  }
  bridge.done('мост готов, слушает только 127.0.0.1');
}

function findBindgen() {
  for (const candidate of [join(homedir(), '.cache', 'wasm-bindgen-0.2.128', 'wasm-bindgen'), join(homedir(), '.cargo', 'bin', 'wasm-bindgen')])
    if (existsSync(candidate)) return candidate;
  try { return execFileSync('sh', ['-c', 'command -v wasm-bindgen'], {encoding: 'utf8'}).trim() || null; } catch { return null; }
}

// ------------------------------------------------------------------ the practice ground: a copy of its own
const git = (cwd, argv) => execFileSync('git', argv, {cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']}).trim();

/** A clone sharing this checkout's objects, at this checkout's commit, with the built parts shared or hard-linked. */
export function ensurePractice({fresh = false} = {}) {
  const target = MODES.practice.repo, head = git(repo, ['rev-parse', 'HEAD']);
  if (fresh) { rmSync(target, {recursive: true, force: true}); rmSync(MODES.practice.store, {recursive: true, force: true}); }
  if (!existsSync(join(target, '.git'))) {
    mkdirSync(dirname(target), {recursive: true});
    execFileSync('git', ['clone', '-q', '--shared', '--no-checkout', repo, target]);
    git(target, ['checkout', '-q', '--detach', head]);
    // Each fresh ground has its own name: the practice page forgets a lesson in flight on an older ground.
    writeFileSync(join(target, '.git', 'tos-ground'), `${Date.now().toString(36)}\n`);
    writeFileSync(join(target, '.git', 'info', 'exclude'),
      '# the practice ground shares the built parts of the person\'s checkout\n/access/deploy/cloudflare-worker/dist-public-research\n/access/web/node_modules\n/target\n');
  } else {
    // A newer app moves the practice ground with it, but only while nothing of the person's sits on top (the clone shares the objects).
    const at = git(target, ['rev-parse', 'HEAD']);
    if (at !== head) {
      try { execFileSync('git', ['-C', target, 'merge-base', '--is-ancestor', at, head], {stdio: 'ignore'}); git(target, ['checkout', '-q', '--detach', head]); }
      catch { /* the person's own commits stay; «Начать полигон заново» gives a fresh ground */ }
    }
  }
  // A link made by an earlier release of the app points into that release: it follows the app to the one in use (TOS-D-0103).
  const link = (from, to) => {
    let place = null; try { place = lstatSync(to); } catch { /* not there yet */ }
    if (place && !(place.isSymbolicLink() && readlinkSync(to) !== from)) return;
    if (place) rmSync(to, {force: true});
    mkdirSync(dirname(to), {recursive: true}); symlinkSync(from, to);
  };
  link(site, join(target, 'access', 'deploy', 'cloudflare-worker', 'dist-public-research'));
  // The dev server serves only files under its own roots: the browser rules and the packages are copies, not links.
  const practiceRules = join(target, 'access', 'deploy', 'cloudflare-worker', 'generated');
  if (!existsSync(join(practiceRules, 'tos_web_rules.js'))) cpSync(rules, practiceRules, {recursive: true});
  // The applier reads the originals for the canon forms (a link's quotations) from the public corpus in its own checkout
  // (bonsai/lib/graft.mjs termPlaceReader): its layers are shared from the person's checkout, read only.
  for (const layer of ['analyses', 'documents', 'indexes', 'pages']) {
    const from = join(repo, 'access', 'web', 'public', 'public-corpus', layer);
    if (!existsSync(from)) continue;
    link(from, join(target, 'access', 'web', 'public', 'public-corpus', layer));
    // A link is a file to Git, which the checkout's ignored folders do not cover; a ground made before keeps it out too.
    const exclude = join(target, '.git', 'info', 'exclude'), line = `/access/web/public/public-corpus/${layer}`;
    const kept = existsSync(exclude) ? readFileSync(exclude, 'utf8') : '';
    if (!kept.split('\n').includes(line)) writeFileSync(exclude, `${kept}${kept && !kept.endsWith('\n') ? '\n' : ''}${line}\n`);
  }
  const modules = join(target, 'access', 'web', 'node_modules');
  if (!existsSync(join(modules, 'vite'))) {
    try { execFileSync('cp', ['-al', join(repo, 'access', 'web', 'node_modules'), modules], {stdio: 'ignore'}); }
    catch { rmSync(modules, {recursive: true, force: true}); cpSync(join(repo, 'access', 'web', 'node_modules'), modules, {recursive: true}); }
  }
  return target;
}

// ------------------------------------------------------------------ one loop at a time
let loop = null; // {mode, child}
async function stopLoop() {
  if (!loop) return;
  const {child} = loop; loop = null;
  try { process.kill(-child.pid, 'SIGTERM'); } catch {}
  for (let i = 0; i < 50 && child.exitCode === null && child.signalCode === null; i++) await sleep(100);
  try { process.kill(-child.pid, 'SIGKILL'); } catch {}
}

// Doors open one at a time: a double click or both doors pressed while the Tree prepares wait their turn, so every loop
// spawned is the one tracked and stopped (a request for the door already open returns at once).
let doorTurn = Promise.resolve();
function inTurn(work) { const run = doorTurn.then(work); doorTurn = run.catch(() => {}); return run; }
const openDoor = mode => inTurn(() => openDoorNow(mode));
async function openDoorNow(mode) {
  if (!MODES[mode]) throw new Error(`нет такой двери: ${mode}`);
  if (loop?.mode === mode && hub.ready) return;
  hub.ready = false; hub.error = null; hub.mode = mode; tell();
  try {
    prepared ??= prepare();
    await prepared;
  } catch (error) { prepared = null; throw error; }
  if (closing) throw new Error('приложение закрывается');
  const m = MODES[mode];
  const ground = step('ground', mode === 'practice' ? 'Полигон' : 'Ваше Древо');
  if (mode === 'practice') { ground.run('готовлю копию Древа для упражнений'); ensurePractice(); }
  await stopLoop();
  if (closing) throw new Error('приложение закрывается');
  // A port held by something else (a loop left from before, a test) fails the loop with a line deep in the log; say it
  // plainly here instead.
  for (const port of [m.bridge, m.live]) if (await portTaken(port))
    throw new Error(`порт ${port} уже занят другой программой — возможно, петля, оставшаяся от прошлого запуска или проверки. Освободите его и откройте дверь ещё раз.`);
  const live = step('live', 'Пробуждение', 'мост, живой сайт, применитель');
  live.run('поднимаю мост, живой интерфейс и применитель связей');
  mkdirSync(m.store, {recursive: true});
  const child = spawn('bash', [join(m.repo, 'access', 'web', 'tools', 'local-loop.sh'), '--live', '--port', String(m.bridge), '--live-port', String(m.live), '--store', m.store],
    {cwd: m.repo, detached: true, stdio: ['ignore', 'pipe', 'pipe'],
      env: {...process.env, TOS_BRIDGE_BIN: bridgeBin, TOS_APP_MODE: mode, TOS_APP_HUB: `http://127.0.0.1:${HUB_PORT}/`, TOS_APP_HOME: data}});
  child.stdout.on('data', chunk => { logFile.write(chunk); log(chunk); });
  child.stderr.on('data', chunk => { logFile.write(chunk); log(chunk); });
  loop = {mode, child};
  child.on('exit', code => { if (loop?.child === child) { loop = null; hub.ready = false; hub.error = `Петля остановилась (выход ${code}). Подробности: ${join(state, 'app.log')}`; tell(); } });
  for (let i = 0; i < 1200; i++) {
    if (loop?.child !== child) throw new Error(hub.error ?? 'петля не поднялась');
    if (await answers(m.bridge, '/__bridge/v1/hello') && await answers(m.live, '/__research/antiquity/')) break;
    await sleep(250);
  }
  ground.done(mode === 'practice' ? 'копия Древа: ваш бонсай и журнал не трогаются' : 'ваш журнал и ваш бонсай');
  live.done(`мост :${m.bridge}, живой сайт :${m.live}`);
  hub.ready = true; tell();
}

// ------------------------------------------------------------------ the numbers of each door
// What the hub shows on a door: what waits for a decision (from the door's bridge, when it runs), the links the person
// accepted into that door's bonsai, and the interface edits in force. Read on demand, never on a timer.
function mcpQuery(port, args) {
  return new Promise(ok => {
    const body = JSON.stringify({jsonrpc: '2.0', id: 1, method: 'tools/call', params: {name: 'tos.act.query', arguments: args}});
    const req = httpRequest({host: '127.0.0.1', port, path: '/mcp', method: 'POST', timeout: 1500,
      headers: {'content-type': 'application/json', 'content-length': Buffer.byteLength(body), host: `127.0.0.1:${port}`}}, res => {
      let text = ''; res.on('data', c => { text += c; });
      res.on('end', () => { try { ok(JSON.parse(JSON.parse(text).result.content[0].text)); } catch { ok(null); } });
    });
    req.on('error', () => ok(null)); req.on('timeout', () => { req.destroy(); ok(null); }); req.end(body);
  });
}
async function doorNumbers(mode) {
  const {repo: root, bridge} = MODES[mode];
  if (!existsSync(join(root, '.git'))) return {mode, exists: false};
  const running = hub.mode === mode && hub.ready;
  let accepted = 0, edits = null;
  try { accepted = (JSON.parse(readFileSync(join(root, 'bonsai', 'antiquity', 'objects.json'), 'utf8')).links ?? [])
    .filter(link => String(link.form ?? '').startsWith('act:') && link.accepted).length; } catch {}
  try { const {snapshot} = await import(join(repo, 'access', 'web', 'tools', 'interface-edits', 'edits.mjs'));
    edits = snapshot(root).commits.filter(commit => commit.active && commit.kind === 'edit').length; } catch {}
  const review = running ? await mcpQuery(bridge, {view: 'review', limit: 50}) : null;
  return {mode, exists: true, running, open: review ? review.groups.reduce((sum, group) => sum + (group.open_count ?? 0), 0) : null, accepted, edits};
}
const doors = async () => ({work: await doorNumbers('work'), practice: await doorNumbers('practice')});

// ------------------------------------------------------------------ the hub
const files = {'/': ['hub/index.html', 'text/html'], '/hub.css': ['hub/hub.css', 'text/css'], '/hub.js': ['hub/hub.js', 'text/javascript'],
  '/icon.svg': ['../web/public/favicon.svg', 'image/svg+xml'],
  // The sound language (TOS-D-0095): the hub speaks with the same engine and contract as the doors.
  '/sound.mjs': ['../web/src/sound.mjs', 'text/javascript'], '/sound.json': ['../contracts/sound.v1.json', 'application/json'],
  '/deployment.json': ['../profiles/deployment-profile.default.v1.json', 'application/json']};
const json = (res, status, body) => { res.writeHead(status, {'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store'}); res.end(JSON.stringify(body)); };
const readBody = req => new Promise(ok => { let s = ''; req.on('data', c => { s += c; if (s.length > 4096) req.destroy(); }); req.on('end', () => { try { ok(JSON.parse(s || '{}')); } catch { ok({}); } }); });

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://127.0.0.1:${HUB_PORT}`);
  if (req.headers.host !== `127.0.0.1:${HUB_PORT}` && req.headers.host !== `localhost:${HUB_PORT}`) return json(res, 421, {error: 'misdirected'});
  if (req.method === 'POST') {
    // A door opens only from a page of this machine: the hub's own, or a stand of either loop.
    const allowed = [HUB_PORT, MODES.work.live, MODES.practice.live].flatMap(port => [`http://127.0.0.1:${port}`, `http://localhost:${port}`]);
    if (req.headers.origin && !allowed.includes(req.headers.origin)) return json(res, 403, {error: 'foreign origin'});
  }
  const cors = () => { const origin = req.headers.origin; if (origin && /^http:\/\/(127\.0\.0\.1|localhost):(8743|8745)$/.test(origin)) res.setHeader('access-control-allow-origin', origin); };
  if (req.method === 'GET' && files[url.pathname]) {
    const [file, type] = files[url.pathname];
    res.writeHead(200, {'content-type': `${type}; charset=utf-8`, 'cache-control': 'no-store'});
    return res.end(readFileSync(join(here, file)));
  }
  if (url.pathname === '/v1/state') { cors(); return json(res, 200, view()); }
  if (url.pathname === '/v1/doors') return json(res, 200, await doors());
  if (url.pathname === '/v1/learn') { try { return json(res, 200, JSON.parse(readFileSync(join(data, 'learn.json'), 'utf8'))); } catch { return json(res, 200, {steps: {}, finished: null}); } }
  if (url.pathname === '/v1/events') {
    res.writeHead(200, {'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive'});
    res.write(`retry: 1500\ndata: ${JSON.stringify(view())}\n\n`);
    listeners.add(res); req.on('close', () => listeners.delete(res));
    return;
  }
  if (req.method === 'POST' && url.pathname === '/v1/open') {
    cors();
    const {mode} = await readBody(req);
    openDoor(mode).catch(error => { hub.error = String(error.message ?? error); note(`ошибка: ${hub.error}`); tell(); });
    return json(res, 202, {opening: mode});
  }
  if (req.method === 'POST' && url.pathname === '/v1/practice/reset') {
    cors();
    try {
      await inTurn(async () => {
        if (loop?.mode === 'practice') { await stopLoop(); hub.ready = false; }
        ensurePractice({fresh: true}); note('полигон начат заново: чистая копия Древа и пустой журнал');
      });
      return json(res, 200, view());
    } catch (error) { return json(res, 500, {error: String(error.message ?? error)}); }
  }
  if (req.method === 'POST' && url.pathname === '/v1/quit') { json(res, 200, {bye: true}); return shutdown(0); }
  json(res, 404, {error: 'unknown'});
});

// ------------------------------------------------------------------ the window
const BROWSERS = ['/usr/lib64/chromium-browser/chromium-browser.sh', 'chromium-browser', 'chromium', 'google-chrome-stable', 'google-chrome', 'brave-browser', 'microsoft-edge'];
function browser() {
  if (process.env.TOS_APP_BROWSER) return process.env.TOS_APP_BROWSER;
  for (const name of BROWSERS) {
    if (name.startsWith('/')) { if (existsSync(name)) return name; continue; }
    try { const found = execFileSync('sh', ['-c', `command -v ${name}`], {encoding: 'utf8'}).trim(); if (found) return found; } catch {}
  }
  return null;
}

function openWindow() {
  const exe = browser();
  const url = hubUrl();
  if (!exe) { note('Chromium не найден: откройте ' + url + ' в браузере'); spawn('xdg-open', [url], {detached: true, stdio: 'ignore'}).unref(); return null; }
  const profile = join(data, 'app-profile');
  mkdirSync(profile, {recursive: true});
  // A profile of its own makes the window its own process: when it closes, the application ends.
  const win = spawn(exe, [`--app=${url}`, `--user-data-dir=${profile}`, '--class=tos-app', '--no-first-run', '--no-default-browser-check',
    '--disable-features=Translate', '--window-size=1480,980', '--start-fullscreen',
    // The sound language (TOS-D-0095) speaks when the Tree wakes, before any key: the app's own window may play at once.
    '--autoplay-policy=no-user-gesture-required'], {stdio: 'ignore'});
  // The window is the application: when no window of its profile is left, everything goes down. The browser may hand
  // the window to a process of its own or outlive it, so the process's exit alone is not the sign; its absence is.
  const opened = Date.now();
  let missing = 0;
  const watch = setInterval(() => {
    if (Date.now() - opened < 10000) return;
    missing = windowOpen() ? 0 : missing + 1;
    if (missing >= 2) { clearInterval(watch); note('окно закрыто: гашу мост и живой сайт'); shutdown(0); }
  }, 3000);
  win.on('exit', () => { if (!windowOpen()) { clearInterval(watch); note('окно закрыто: гашу мост и живой сайт'); shutdown(0); } });
  return win;
}

let closing = false;
async function shutdown(code) {
  if (closing) return; closing = true;
  for (const child of preparing) { try { process.kill(-child.pid, 'SIGTERM'); } catch {} }
  await stopLoop();
  for (const child of preparing) { try { process.kill(-child.pid, 'SIGKILL'); } catch {} }
  server.close();
  logFile.end();
  setTimeout(() => process.exit(code), 200);
}
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => shutdown(0));

if (args.includes('--prepare')) {
  // The updater builds a new release with this (TOS-D-0103): the same preparation as a launch, without a window or hub.
  try { await prepare(); logFile.end(); process.exit(0); } catch (error) { console.error(String(error.message ?? error)); process.exit(1); }
}
if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('tos-app.mjs')) {
  if (await answers(HUB_PORT, '/v1/state') && !windowOpen() && !args.includes('--no-window')) {
    // A hub left behind without its window (an older version did not end it): end it, then start afresh.
    await new Promise(done => { const req = httpRequest({host: '127.0.0.1', port: HUB_PORT, path: '/v1/quit', method: 'POST'}, res => { res.resume(); done(); }); req.on('error', done); req.end(); });
    for (let i = 0; i < 50 && await answers(HUB_PORT, '/v1/state'); i++) await new Promise(done => setTimeout(done, 200));
  }
  if (await answers(HUB_PORT, '/v1/state')) {
    // Already running: one more window of the same application.
    const exe = browser();
    if (exe) spawn(exe, [`--app=${hubUrl()}`, `--user-data-dir=${join(data, 'app-profile')}`, '--class=tos-app', '--autoplay-policy=no-user-gesture-required'], {detached: true, stdio: 'ignore'}).unref();
    process.exit(0);
  }
  server.listen(HUB_PORT, '127.0.0.1', () => {
    note(`Древо Софии: хаб на http://127.0.0.1:${HUB_PORT}/ (чекаут ${repo})`);
    for (const id of ['packages', 'rules', 'site', 'bridge']) step(id, {packages: 'Корни', rules: 'Закон', site: 'Крона', bridge: 'Мост'}[id]);
    if (!args.includes('--no-window')) openWindow();
    // The checkout is prepared at once, so the doors open fast.
    prepared = prepare(); prepared.catch(error => { prepared = null; hub.error = String(error.message ?? error); note(`ошибка подготовки: ${hub.error}`); tell(); });
  });
}
