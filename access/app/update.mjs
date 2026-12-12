#!/usr/bin/env node
// The application updates itself (TOS-D-0103): it follows the main branch, builds each new commit in a release of its
// own beside the one in use, checks it, and moves to it only while the application is closed. The release in use is
// never touched: a build or check that fails leaves the person on what works, and the one before stays for a way back.
//
//   node access/app/update.mjs stage      fetch main; build and check a new commit in its own release (any time)
//   node access/app/update.mjs switch     move to the staged release, carrying the person's own Tree, if the app is closed
//   node access/app/update.mjs run        stage, then switch (the timer runs this)
//                                         (a staged release with an updater of its own changes moves by that updater)
//   node access/app/update.mjs rollback   back to the release before (--if-fresh: only just after a move)
//   node access/app/update.mjs status     what is in use, staged, failed
//   node access/app/update.mjs init <checkout> [--releases <dir>]   start following main from this checkout (install.sh)
//
// The person's own Tree lives in the checkout: accepted links written into the bonsai, interface edits as commits
// (TOS-D-0089, TOS-D-0090). A move carries all of it to the new release: the commits not in main are picked onto it,
// the uncommitted changes and new files are applied, the local data (corpus layers, witness payloads) is hard-linked.
// If anything of the person's would not carry cleanly, the move does not happen and the hub says why.
import {spawnSync} from 'node:child_process';
import {existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, readlinkSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {homedir} from 'node:os';
import {basename, dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const env = process.env;
export const DATA = () => env.TOS_APP_HOME ?? join(env.XDG_DATA_HOME ?? join(homedir(), '.local', 'share'), 'tos');
export const STATE = () => env.TOS_APP_HOME ? join(env.TOS_APP_HOME, 'state')
  : join(env.XDG_STATE_HOME ?? join(homedir(), '.local', 'state'), 'tos-app');
const home = () => join(DATA(), 'app');
const configFile = () => join(home(), 'config.json');
const stateFile = () => join(STATE(), 'update.json');
const logFile = () => join(STATE(), 'update.log');
/** Built here, never carried: each release builds its own (TOS-D-0103). */
export const NOT_CARRIED = ['target', 'access/deploy/cloudflare-worker/dist-public-research', 'access/deploy/cloudflare-worker/generated',
  'access/web/node_modules', 'access/deploy/cloudflare-worker/node_modules', 'access/deploy/cloudflare-worker/.wrangler'];
const TRAILER = 'ToS-Interface', REVERTS = 'ToS-Interface-Reverts'; // access/web/tools/interface-edits/edits.mjs
const FRESH_MS = 10 * 60 * 1000;     // a rollback --if-fresh only this soon after a move

const readJson = (file, fallback) => { try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return fallback; } };
const writeJson = (file, value) => { mkdirSync(dirname(file), {recursive: true}); writeFileSync(`${file}.tmp`, `${JSON.stringify(value, null, 2)}\n`); renameSync(`${file}.tmp`, file); };
export const readState = () => readJson(stateFile(), {});
const saveState = update => { const next = {...readState(), ...update}; writeJson(stateFile(), next); return next; };
const say = line => { mkdirSync(STATE(), {recursive: true}); writeFileSync(logFile(), `${new Date().toISOString()} ${line}\n`, {flag: 'a'}); if (!quiet) console.log(line); };
let quiet = false;

function sh(command, argv, {cwd, allow = false, extra = {}} = {}) {
  const result = spawnSync(command, argv, {cwd, encoding: 'utf8', env: {...env, ...extra}, maxBuffer: 256 * 1024 * 1024});
  if (result.status !== 0 && !allow) throw new Error(`${command} ${argv.slice(0, 3).join(' ')}: ${(result.stderr || result.stdout || '').trim().split('\n').slice(-3).join(' ') || `exit ${result.status}`}`);
  return result;
}
const git = (cwd, ...argv) => sh('git', argv, {cwd}).stdout.trim();
const gitOk = (cwd, ...argv) => sh('git', argv, {cwd, allow: true}).status === 0;

/** The checkout in use and the one before: two symbolic links in the application's home. */
const link = name => { try { return readlinkSync(join(home(), name)); } catch { return null; } };
function point(name, target) {
  const place = join(home(), name), temp = `${place}.${process.pid}`;
  rmSync(temp, {force: true}); symlinkSync(target, temp); renameSync(temp, place);
}

function lock(phase = 'switch') {
  const place = join(home(), '.lock');
  mkdirSync(home(), {recursive: true});
  try { mkdirSync(place); } catch {
    // A lock older than three hours belongs to an updater that died.
    try { if (Date.now() - lstatSync(place).mtimeMs < 3 * 3600 * 1000) return null; rmSync(place, {recursive: true, force: true}); mkdirSync(place); } catch { return null; }
  }
  writeFileSync(join(place, 'phase'), phase);
  return () => rmSync(place, {recursive: true, force: true});
}
const lockPhase = () => { try { return readFileSync(join(home(), '.lock', 'phase'), 'utf8'); } catch { return null; } };

/** A running application: its launcher leaves a mark (running/<pid>), whatever port its hub took; the hub is asked too. */
const running = () => join(home(), 'running');
export function holdRelease(pid) { mkdirSync(running(), {recursive: true}); writeFileSync(join(running(), String(pid)), ''); }
function othersRunning(hold) {
  let marks = [];
  try { marks = readdirSync(running()); } catch { return false; }
  return marks.some(mark => {
    if (mark === String(hold)) return false;
    try { process.kill(Number(mark), 0); return true; } catch (error) {
      if (error.code === 'EPERM') return true;
      rmSync(join(running(), mark), {force: true}); return false;
    }
  });
}
/**
 * Whether the application's window is open: its own Chromium (the profile app-profile) runs. A hub left without its
 * window is not an open application (tos-app.mjs ends such a hub itself).
 */
export function windowOpen() {
  const mark = `--user-data-dir=${join(DATA(), 'app-profile')}`;
  let pids = [];
  try { pids = readdirSync('/proc').filter(name => /^\d+$/.test(name)); } catch { return false; }
  return pids.some(pid => {
    try { const argv = readFileSync(`/proc/${pid}/cmdline`, 'utf8').split('\0'); return argv.includes(mark) && !argv.some(arg => arg.startsWith('--type=')); }
    catch { return false; }
  });
}
const isOpen = async hold => othersRunning(hold) || windowOpen();

function freeMemoryKb() {
  try { return Number(/MemAvailable:\s+(\d+)/.exec(readFileSync('/proc/meminfo', 'utf8'))?.[1] ?? Infinity); } catch { return Infinity; }
}

/** Start following main from a checkout: it becomes the release in use; new releases go beside it. */
export function init(checkout, {releases} = {}) {
  checkout = resolve(checkout);
  const common = resolve(checkout, git(checkout, 'rev-parse', '--git-common-dir'));
  const source = basename(common) === '.git' ? dirname(common) : common;
  // Installed again from a release (install.sh from current/), the releases stay where they are: not one level deeper.
  releases ??= readJson(configFile(), null)?.releases;
  const config = {source, remote: 'origin', branch: 'main', releases: resolve(releases ?? join(dirname(checkout), 'tos-app-releases')),
    cargo_target: null};
  config.cargo_target = join(config.releases, '.cargo-target');
  mkdirSync(config.releases, {recursive: true});
  writeJson(configFile(), config);
  if (!link('current')) { mkdirSync(home(), {recursive: true}); point('current', checkout); }
  const state = readState();
  if (!state.current) saveState({current: {path: link('current'), base: git(checkout, 'rev-parse', 'HEAD'), since: new Date().toISOString()}});
  return config;
}

const config = () => { const value = readJson(configFile(), null); if (!value) throw new Error(`не настроено: ${configFile()} (access/app/install.sh)`); return value; };

/** Missing there, or replaced here since (a write by rename breaks the hard link) and newer than what is there. */
function fresher(source, there) {
  let other; try { other = lstatSync(there); } catch { return true; }
  const own = lstatSync(source);
  if (own.ino === other.ino || own.isDirectory() || other.isDirectory() || own.mtimeMs <= other.mtimeMs) return false;
  rmSync(there, {force: true});
  return true;
}

/** Hard-link what the checkout keeps out of git (corpus layers, witness payloads) into a new release; builds stay behind. */
export function carryLocalData(from, to) {
  // What an earlier pass carried and the person has deleted since stays deleted; what the release built itself is not
  // on the list and stays (TOS-D-0103).
  const record = join(git(to, 'rev-parse', '--absolute-git-dir'), 'tos-carried');
  const before = existsSync(record) ? readFileSync(record, 'utf8').split('\0').filter(Boolean) : [];
  const kept = before.filter(path => {
    if (existsSync(join(from, path))) return true;
    rmSync(join(to, path), {force: true});
    return false;
  });
  // File by file, so that what appeared inside an already carried folder comes along on a second pass too.
  const listed = git(from, 'ls-files', '--others', '--ignored', '--exclude-standard', '-z', '--', '.',
    ...NOT_CARRIED.map(skip => `:(exclude)${skip}`)).split('\0').filter(Boolean)
    .filter(path => !NOT_CARRIED.some(skip => path === skip || path.startsWith(`${skip}/`)) && fresher(join(from, path), join(to, path)));
  for (let i = 0; i < listed.length; i += 200) {
    const batch = listed.slice(i, i + 200);
    if (sh('cp', ['-al', '--parents', '-t', to, ...batch], {cwd: from, allow: true}).status !== 0)
      sh('cp', ['-a', '--reflink=auto', '--parents', '-t', to, ...batch], {cwd: from});
  }
  // The site's packages come along while the lock file is the same; otherwise the release installs its own.
  const lockFile = 'access/web/package-lock.json', modules = 'access/web/node_modules';
  if (existsSync(join(from, modules)) && !existsSync(join(to, modules)) && existsSync(join(to, lockFile))
    && readFileSync(join(from, lockFile), 'utf8') === readFileSync(join(to, lockFile), 'utf8'))
    sh('cp', ['-al', join(from, modules), join(to, modules)], {allow: true});
  writeFileSync(record, [...new Set([...kept, ...listed])].join('\0'));
  // The release left keeps the same list, so that a way back to it also drops what the person deleted since.
  const source = join(git(from, 'rev-parse', '--absolute-git-dir'), 'tos-carried');
  const known = existsSync(source) ? readFileSync(source, 'utf8').split('\0').filter(Boolean) : [];
  writeFileSync(source, [...new Set([...known, ...listed])].join('\0'));
  return listed.length;
}

/** The release can build itself without opening a window, and can update further. */
function canFollow(dir) {
  const app = join(dir, 'access', 'app');
  if (!existsSync(join(app, 'update.mjs')) || !existsSync(join(app, 'tos-app.mjs'))) return false;
  return /args\.includes\('--prepare'\)/.test(readFileSync(join(app, 'tos-app.mjs'), 'utf8'));
}

/** Fetch main and build its newest commit in a release of its own; the release in use is not touched. */
export async function stage({force = false} = {}) {
  const cfg = config(), release = lock('stage');
  if (!release) return {state: 'busy'};
  try {
    const current = link('current');
    sh('git', ['fetch', '--quiet', cfg.remote, cfg.branch], {cwd: cfg.source});
    const target = git(cfg.source, 'rev-parse', 'FETCH_HEAD');
    const state = saveState({checked_at: new Date().toISOString(), main: target});
    if (state.current?.base === target) return {state: 'current', sha: target};
    if (state.staged?.sha === target && existsSync(state.staged.path)) return {state: 'staged', sha: target};
    if (!force && state.failed?.sha === target) return {state: 'failed', sha: target};
    // A memory floor is this machine's profile data (config.json min_free_memory_mb), set after measuring a build there.
    if (cfg.min_free_memory_mb && freeMemoryKb() < cfg.min_free_memory_mb * 1024) { say('обновление ждёт: мало свободной памяти'); return {state: 'waiting'}; }
    const dir = join(cfg.releases, target.slice(0, 12));
    if (existsSync(dir)) { sh('git', ['worktree', 'remove', '--force', dir], {cwd: cfg.source, allow: true}); rmSync(dir, {recursive: true, force: true}); }
    say(`готовлю ${target.slice(0, 12)} из ${cfg.remote}/${cfg.branch}`);
    try {
      sh('git', ['worktree', 'add', '--quiet', '--detach', dir, target], {cwd: cfg.source});
      carryLocalData(current, dir);
      // A version without the updater would open the application instead of preparing it, and could not update further.
      if (!canFollow(dir)) throw failure('no-updater', 'в этой версии нет обновителя (access/app/update.mjs, tos-app.mjs --prepare)');
      prepare(dir, cfg); check(dir);
    } catch (error) {
      sh('git', ['worktree', 'remove', '--force', dir], {cwd: cfg.source, allow: true}); rmSync(dir, {recursive: true, force: true});
      saveState({failed: {sha: target, at: new Date().toISOString(), kind: error.kind ?? 'build', reason: String(error.message ?? error).slice(0, 600)}});
      say(`не собралось ${target.slice(0, 12)}: ${error.message ?? error}; остаюсь на прежней версии`);
      return {state: 'failed', sha: target};
    }
    saveState({staged: {sha: target, path: dir, built_at: new Date().toISOString()}, failed: null});
    say(`${target.slice(0, 12)} собрано и проверено: откроется при следующем запуске`);
    return {state: 'staged', sha: target};
  } finally { release(); }
}

function prepare(dir, cfg) {
  const extra = {CARGO_TARGET_DIR: cfg.cargo_target};
  if (env.TOS_UPDATE_PREPARE) return sh('sh', ['-c', env.TOS_UPDATE_PREPARE], {cwd: dir, extra});
  sh(process.execPath, [join(dir, 'access', 'app', 'tos-app.mjs'), '--prepare'], {cwd: dir, extra});
}

/** The release is whole: the application's scripts parse, the bridge and the stands are built, the app's own tests pass. */
function check(dir) {
  if (env.TOS_UPDATE_CHECK) return sh('sh', ['-c', env.TOS_UPDATE_CHECK], {cwd: dir});
  const app = join(dir, 'access', 'app');
  for (const file of ['tos-app.mjs', 'update.mjs', 'learn/plugin.mjs', 'learn/shell.js', 'learn/learn.js', 'hub/hub.js'])
    if (existsSync(join(app, file))) sh(process.execPath, ['--check', join(app, file)]);
  for (const built of ['target/release/tos-access', 'access/deploy/cloudflare-worker/dist-public-research/antiquity/index.html'])
    if (!existsSync(join(dir, built))) throw new Error(`нет ${built}`);
  const tests = ['src/keymap.test.mjs', 'src/public-research/learn-path.test.mjs', 'src/public-research/act-desk.test.mjs']
    .filter(file => existsSync(join(dir, 'access', 'web', file)));
  if (tests.length) sh('npx', ['vitest', 'run', ...tests], {cwd: join(dir, 'access', 'web')});
}

const failure = (kind, message) => Object.assign(new Error(message), {kind});

/**
 * Commits whose content is already in main: an exact tree, an exact commit delta, or an exact sequence in a squash.
 * GitHub's listed subjects find candidates, not evidence. The person's interface commits always travel.
 */
function landed(from, target, commits) {
  if (!commits.length) return () => false;
  const since = gitOk(from, 'merge-base', 'HEAD', target) ? git(from, 'merge-base', 'HEAD', target) : null;
  if (!since) return () => false;

  const interfaceEdit = new RegExp(`^${TRAILER}:`, 'm');
  const trees = new Set(git(from, 'log', '--format=%T', `${since}..${target}`).split('\n').filter(Boolean));
  const local = commits.map(sha => {
    const message = git(from, 'log', '-1', '--format=%B', sha);
    return {sha, subject: message.split('\n')[0].trim(), personal: interfaceEdit.test(message)};
  });
  const done = new Set(local.filter(({sha, personal}) => !personal && trees.has(git(from, 'rev-parse', `${sha}^{tree}`))).map(({sha}) => sha));
  const starts = new Map();
  local.forEach(({subject, personal}, i) => {
    if (!personal) starts.set(subject, [...(starts.get(subject) ?? []), i]);
  });
  // Raw records identify exact paths, modes and before/after object IDs, including binary and whitespace changes.
  const delta = (a, b) => sh('git', ['-c', 'core.quotePath=true', 'diff-tree', '--no-commit-id', '--raw',
    '--no-abbrev', '--no-renames', '-r', a, b], {cwd: from}).stdout.split('\n').filter(Boolean);
  const deltaKey = changes => changes.sort().join('\n');
  const exact = new Map();
  for (const {sha, personal} of local) {
    if (personal || done.has(sha)) continue;
    const key = deltaKey(delta(`${sha}^`, sha));
    if (key) exact.set(key, [...(exact.get(key) ?? []), sha]);
  }
  for (const upstreamCommit of git(from, 'rev-list', '--no-merges', `${since}..${target}`).split('\n').filter(Boolean)) {
    const changes = delta(`${upstreamCommit}^`, upstreamCommit);
    const key = deltaKey(changes);
    // An ordinary rebase or cherry-pick need not preserve the subject or the surrounding tree.
    for (const sha of exact.get(key) ?? []) done.add(sha);
    exact.delete(key);
    const subjects = git(from, 'log', '-1', '--format=%B', upstreamCommit).split('\n')
      .map(line => /^\* (.+)$/.exec(line.trim())?.[1]?.trim()).filter(Boolean);
    if (!subjects.length) continue;
    const candidates = starts.get(subjects[0]) ?? [];
    if (!candidates.length) continue;
    const upstream = new Set(changes);
    for (const i of candidates) {
      const chain = local.slice(i, i + subjects.length);
      if (chain.length !== subjects.length || chain.some(({sha, personal, subject}, j) =>
        personal || subject !== subjects[j] || (j > 0 && git(from, 'rev-parse', `${sha}^`) !== chain[j - 1].sha))) continue;
      const own = delta(`${chain[0].sha}^`, chain.at(-1).sha);
      if (own.length && own.every(change => upstream.has(change))) chain.forEach(({sha}) => done.add(sha));
    }
  }
  return commit => done.has(commit);
}

/** Pick the person's commits onto the new release and apply their uncommitted Tree; on any conflict, leave it as built. */
export function carryTree(from, to, base, seen = {}) {
  // A merge of the person's own would not replay faithfully: such a history is not moved rather than moved incomplete.
  // A merge that only brought main in (its other parents are in the new version) carries nothing of theirs.
  for (const merge of git(from, 'rev-list', '--merges', `${base}..HEAD`).split('\n').filter(Boolean)) {
    const parents = git(from, 'rev-list', '--parents', '-1', merge).split(' ').slice(1);
    // Only main came in, and nothing was written in the merge itself: its tree is what Git merges the parents into.
    const plain = parents.length === 2 && gitOk(from, 'merge-base', '--is-ancestor', parents[1], base)
      && sh('git', ['merge-tree', '--write-tree', ...parents], {cwd: from, allow: true}).stdout.split('\n')[0].trim()
        === git(from, 'rev-parse', `${merge}^{tree}`);
    if (!plain)
      throw failure('merge', `ваша история содержит слияние ${merge.slice(0, 8)} «${git(from, 'log', '-1', '--format=%s', merge)}»; перенос остановлен, чтобы ничего не потерять`);
  }
  const candidates = git(from, 'rev-list', '--reverse', '--no-merges', `${base}..HEAD`).split('\n').filter(Boolean);
  const done = landed(from, base, candidates);
  const commits = candidates.filter(commit => !done(commit));
  const start = git(to, 'rev-parse', 'HEAD');
  // Commits are made here as the interface's own edits are: with a fallback committer where the machine names none.
  const who = gitOk(to, 'config', 'user.email') ? {} : {GIT_COMMITTER_NAME: env.GIT_COMMITTER_NAME ?? 'ToS interface',
    GIT_COMMITTER_EMAIL: env.GIT_COMMITTER_EMAIL ?? 'interface@tos.local'};
  const moved = new Map(Object.entries(seen)); // old commit → its copy, so that an undo still names the edit it undoes
  const undo = () => { sh('git', ['cherry-pick', '--abort'], {cwd: to, allow: true}); sh('git', ['reset', '--quiet', '--hard', start], {cwd: to, allow: true}); };
  for (const commit of commits) {
    if (sh('git', ['cherry-pick', '--allow-empty', '--keep-redundant-commits', commit], {cwd: to, allow: true, extra: who}).status === 0) {
      // What main already holds leaves an empty commit behind: drop it.
      // (--soft: what the release's build wrote in its working tree stays.)
      if (git(to, 'diff', '--name-only', 'HEAD~1', 'HEAD') === '') { sh('git', ['reset', '--quiet', '--soft', 'HEAD~1'], {cwd: to}); continue; }
      const message = git(to, 'log', '-1', '--format=%B');
      const renamed = message.replace(new RegExp(`^(${REVERTS}:)(.*)$`, 'gm'), (line, key, refs) => key + refs.replace(/[0-9a-f]{7,40}/g, ref => {
        for (const [old, copy] of moved) if (old.startsWith(ref)) return copy.slice(0, ref.length);
        return ref;
      }));
      if (renamed !== message) {
        const file = join(to, '.git-carry.msg');
        writeFileSync(file, `${renamed}\n`);
        sh('git', ['commit', '--quiet', '--amend', '--allow-empty', '-F', file], {cwd: to, extra: who});
        rmSync(file, {force: true});
      }
      moved.set(commit, git(to, 'rev-parse', 'HEAD'));
      continue;
    }
    undo(); throw failure('conflict', `ваша правка ${commit.slice(0, 8)} «${git(from, 'log', '-1', '--format=%s', commit)}» не ложится на новую версию`);
  }
  // What the release's own build wrote (the research core's revision record, generated files) is derived from its
  // sources and stays as built; the person's copy of such a file is the same output for older sources.
  const built = sh('git', ['status', '--porcelain', '-z', '--untracked-files=all'], {cwd: to}).stdout.split('\0').filter(Boolean)
    .map(line => line.slice(3));
  const patch = sh('git', ['diff', '--binary', 'HEAD', '--', '.', ...built.map(path => `:(exclude,literal)${path}`)], {cwd: from}).stdout;
  if (patch.trim()) {
    const file = join(to, '.git-carry.patch');
    writeFileSync(file, patch);
    const result = sh('git', ['apply', '--3way', '--whitespace=nowarn', file], {cwd: to, allow: true});
    rmSync(file, {force: true});
    if (result.status !== 0) say(`git apply: ${(result.stderr || '').trim().split('\n').slice(-4).join(' | ')}`);
    if (result.status !== 0 || git(to, 'diff', '--name-only', '--diff-filter=U')) { undo(); throw failure('conflict', 'ваши незакоммиченные изменения (бонсай) не ложатся на новую версию'); }
    sh('git', ['reset', '--quiet'], {cwd: to});
  }
  // A new file of the person's that the other version also has with other contents: neither is chosen silently.
  const fresh = git(from, 'ls-files', '--others', '--exclude-standard', '-z').split('\0').filter(Boolean)
    .filter(path => {
      const there = join(to, path);
      if (!existsSync(there)) return true;
      if (built.includes(path)) return false; // the release generated it itself
      if (lstatSync(there).isFile() && readFileSync(there).equals(readFileSync(join(from, path)))) return false;
      undo(); throw failure('conflict', `ваш новый файл ${path} есть и в другой версии, с другим содержимым`);
    });
  for (let i = 0; i < fresh.length; i += 200) sh('cp', ['-a', '--parents', '-t', to, ...fresh.slice(i, i + 200)], {cwd: from});
  return {commits: commits.length, patch: !!patch.trim(), files: fresh.length, moved: Object.fromEntries(moved), head: git(to, 'rev-parse', 'HEAD')};
}

/** Move to the staged release while the application is closed: carry the Tree, swap the links, keep the one before. */
export async function switchRelease({hold} = {}) {
  const staged = ({staged} = readState()) => staged && existsSync(staged.path) && resolve(staged.path) !== resolve(link('current') ?? '');
  if (!staged()) return {state: 'nothing'};
  if (await isOpen(hold)) return {state: 'open'};
  const release = lock();
  if (!release) return {state: 'busy', phase: lockPhase()};
  try {
    // Another launcher or the timer may have moved while this one waited: read the state again under the lock,
    // and see again whether an application has started meanwhile.
    const state = readState();
    if (!staged(state)) return {state: 'nothing'};
    if (othersRunning(hold)) return {state: 'open'};
    const current = link('current'), next = state.staged.path;
    // What the application wrote out of git since the staging (corpus layers, witness payloads) comes along as well.
    let carried;
    try { carryLocalData(current, next); carried = carryTree(current, next, state.staged.sha); } catch (error) {
      saveState({staged: null, failed: {sha: state.staged.sha, at: new Date().toISOString(), kind: error.kind ?? 'conflict', reason: String(error.message ?? error)}});
      sh('git', ['worktree', 'remove', '--force', next], {cwd: config().source, allow: true}); rmSync(next, {recursive: true, force: true});
      say(`не перешёл на ${state.staged.sha.slice(0, 12)}: ${error.message}; остаюсь на прежней версии`);
      return {state: 'failed'};
    }
    point('previous', current); point('current', next);
    // Where the carried Tree ends and which copy stands for which commit: a way back carries only what came after.
    saveState({previous: state.current, current: {path: next, base: state.staged.sha, since: new Date().toISOString(),
      tree: carried.head, moved: carried.moved}, staged: null});
    say(`перешёл на ${state.staged.sha.slice(0, 12)}; прежняя версия оставлена для отката`);
    prune();
    return {state: 'switched', sha: state.staged.sha};
  } finally { release(); }
}

/** Only the release in use and the one before stay; the first checkout (outside the releases) is never removed. */
function prune() {
  const cfg = config(), keep = new Set([link('current'), link('previous')].filter(Boolean).map(path => resolve(path)));
  for (const name of readdirSync(cfg.releases)) {
    const dir = join(cfg.releases, name);
    if (name.startsWith('.') || keep.has(resolve(dir))) continue;
    sh('git', ['worktree', 'remove', '--force', dir], {cwd: cfg.source, allow: true}); rmSync(dir, {recursive: true, force: true});
  }
  sh('git', ['worktree', 'prune'], {cwd: cfg.source, allow: true});
}

/** Back to the release before; the version left is not staged again until main moves on. */
export async function rollback({ifFresh = false, hold} = {}) {
  const before = readState();
  if (!link('previous') || !existsSync(link('previous')) || !before.previous) return {state: 'nothing'};
  if (ifFresh && Date.now() - Date.parse(before.current?.since ?? 0) > FRESH_MS) return {state: 'stale'};
  if (await isOpen(hold)) return {state: 'open'};
  const release = lock();
  if (!release) return {state: 'busy'};
  if (othersRunning(hold)) { release(); return {state: 'open'}; }
  // Read again under the lock: a move or another way back may have happened meanwhile.
  const state = readState(), previous = link('previous');
  if (!previous || !existsSync(previous) || !state.previous || resolve(previous) === resolve(link('current') ?? '')) { release(); return {state: 'nothing'}; }
  if (ifFresh && Date.now() - Date.parse(state.current?.since ?? 0) > FRESH_MS) { release(); return {state: 'stale'}; }
  const current = link('current');
  let carried;
  try {
    // What the person did since the move goes back with them: the release before is cleaned to its last commit
    // (its own state was carried forward at the move), then the Tree is carried onto it; a conflict refuses the rollback.
    sh('git', ['reset', '--quiet', '--hard', 'HEAD'], {cwd: previous});
    sh('git', ['clean', '--quiet', '-fd'], {cwd: previous});
    const back = Object.fromEntries(Object.entries(state.current.moved ?? {}).map(([old, copy]) => [copy, old]));
    carried = carryTree(current, previous, state.current.tree ?? state.current.base, back);
    carryLocalData(current, previous);
  } catch (error) {
    say(`не вернулся: ${error.message}; остаюсь на ${String(state.current.base).slice(0, 12)}`);
    release();
    return {state: 'refused', reason: String(error.message ?? error)};
  }
  point('current', previous); point('previous', current);
  release();
  // The release returned to now ends where this carry ended: a later way back replays only what comes after.
  saveState({current: {...state.previous, tree: carried.head, moved: carried.moved}, previous: state.current,
    failed: {sha: state.current.base, at: new Date().toISOString(), kind: ifFresh ? 'rollback-auto' : 'rollback-manual', reason: ifFresh ? 'не запустилось после обновления' : 'возвращено вручную'}});
  say(`вернулся на ${String(state.previous.base).slice(0, 12)}`);
  return {state: 'rolled-back'};
}

/** What the hub shows: the version in use, whether a new one waits, what failed. */
export function summary() {
  const state = readState();
  if (!state.current) return null;
  return {version: String(state.current.base ?? '').slice(0, 7), since: state.current.since ?? null, checked_at: state.checked_at ?? null,
    staged: state.staged ? state.staged.sha.slice(0, 7) : null, failed: state.failed ? {version: state.failed.sha.slice(0, 7), kind: state.failed.kind ?? 'build', reason: state.failed.reason} : null,
    previous: state.previous ? String(state.previous.base ?? '').slice(0, 7) : null};
}

/** A staged release whose updater differs from this one moves itself: its own updater carries the Tree onto it, so a
 * fix to the updater reaches the person with the release that brings it, not one release later. That updater was
 * checked with the release (check: node --check); it runs once, as the hand-off is not passed on again. */
export function successor() {
  if (env.TOS_UPDATE_HANDOFF) return null;
  const staged = readState().staged;
  const next = staged?.path && join(staged.path, 'access', 'app', 'update.mjs');
  if (!next || !existsSync(next)) return null;
  try { return readFileSync(next, 'utf8') === readFileSync(fileURLToPath(import.meta.url), 'utf8') ? null : next; } catch { return null; }
}

/** Run the staged release's updater with these arguments; its exit code, or null if it could not start. */
export function handOff(next, argv) {
  say(`переход ведёт обновитель новой версии ${basename(dirname(dirname(dirname(next))))}`);
  const result = spawnSync(process.execPath, [next, ...argv], {stdio: 'inherit', env: {...env, TOS_UPDATE_HANDOFF: '1'}});
  return result.error ? null : result.status;
}

// Called through the current/ link too (the launcher, the timer): compare real paths, as import.meta.url is one.
const realArgv = () => { try { return realpathSync(process.argv[1]); } catch { return resolve(process.argv[1]); } };
if (process.argv[1] && realArgv() === realpathSync(fileURLToPath(import.meta.url))) {
  const [command = 'status', ...rest] = process.argv.slice(2);
  quiet = rest.includes('--quiet');
  const option = name => { const i = rest.indexOf(name); return i >= 0 ? rest[i + 1] : undefined; };
  const run = {
    init: () => init(rest[0] ?? process.cwd(), {releases: option('--releases')}),
    stage: () => stage({force: rest.includes('--force')}),
    switch: async () => {
      const next = successor();
      if (next) { const code = handOff(next, ['switch', ...rest]); if (code === 0) return {state: 'handed-off'}; }
      // The launcher (--hold its pid) marks the application as starting first, then takes a waiting release; a move
      // in progress is waited for (it takes a minute at most), a build is not: the build's own switch sees the mark.
      const hold = option('--hold');
      if (!hold) return switchRelease();
      holdRelease(hold);
      for (const until = Date.now() + 10 * 60 * 1000; ;) {
        const moved = await switchRelease({hold});
        if (moved.state !== 'busy' || moved.phase === 'stage' || Date.now() > until) return moved;
        await new Promise(done => setTimeout(done, 1000));
      }
    },
    run: async () => {
      const staged = await stage(), next = successor();
      if (next && handOff(next, ['switch', ...(quiet ? ['--quiet'] : [])]) === 0) return {staged, moved: {state: 'handed-off'}};
      return {staged, moved: await switchRelease()};
    },
    rollback: () => rollback({ifFresh: rest.includes('--if-fresh'), hold: option('--hold')}),
    status: () => ({...summary(), current: link('current'), previous: link('previous')}),
  }[command];
  if (!run) { console.error(`update.mjs: нет команды ${command}`); process.exit(2); }
  try {
    const result = await run();
    if (!quiet) console.log(JSON.stringify(result, null, 2));
    process.exit(command === 'rollback' && result?.state !== 'rolled-back' ? 1 : 0);
  } catch (error) { say(`ошибка: ${error.message ?? error}`); process.exit(1); }
}
