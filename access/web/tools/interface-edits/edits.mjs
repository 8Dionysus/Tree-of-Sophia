// Interface edits with a way back (TOS-D-0090). In the person's own checkout an agent changes how the stands are shown —
// the site's source, styles, page shells and static assets — and every such change becomes one local git commit marked
// with the trailer `ToS-Interface: edit`. A step back is a commit as well: `git revert` of the edits, marked
// `ToS-Interface: undo` and naming what it reverts in `ToS-Interface-Reverts`, so going back loses nothing and a step
// back can itself be taken back. Nothing here pushes.
//
// The canon is not an interface. Paths of the bonsai, of ToS/ and of the access contracts never enter an interface
// commit: they change only through «Принять» at the act desk (TOS-D-0089). An agent's change there is left as it is and
// named in the answer.
import {execFileSync} from 'node:child_process';
import {lstatSync} from 'node:fs';
import {join} from 'node:path';

export const TRAILER = 'ToS-Interface';
export const REVERTS = 'ToS-Interface-Reverts';

/** The interface: the site's source, its static assets and the stands' page shells. */
const INTERFACE = /^access\/web\/(?:src\/|public\/|[a-z-]+\/index\.html$|[a-z-]+\.html$)/;
/** The canon and what speaks for it: changed only by the person's «Принять». */
const CANON = /^(?:bonsai\/|ToS\/|access\/contracts\/)/;

export const isInterfacePath = path => INTERFACE.test(path) && !CANON.test(path);
export const isCanonPath = path => CANON.test(path);

export class InterfaceEditRefusal extends Error {
  constructor(message, detail = {}) {
    super(message);
    this.name = 'InterfaceEditRefusal';
    Object.assign(this, detail);
  }
}

function git(repo, args, {allowFail = false} = {}) {
  try {
    return execFileSync('git', args, {
      cwd: repo, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 << 20,
      // A checkout without a configured author still records the person's edits.
      env: {GIT_AUTHOR_NAME: 'ToS interface', GIT_AUTHOR_EMAIL: 'interface@tos.local', GIT_COMMITTER_NAME: 'ToS interface',
        GIT_COMMITTER_EMAIL: 'interface@tos.local', ...process.env, GIT_TERMINAL_PROMPT: '0'},
    });
  } catch (error) {
    if (allowFail) return null;
    throw new InterfaceEditRefusal(`git ${args[0]}: ${String(error.stderr || error.message).trim()}`);
  }
}

/** The repository root of a path inside the checkout. */
export const repoRoot = dir => git(dir, ['rev-parse', '--show-toplevel']).trim();

/** Changed paths of the working tree: `{path, staged}` for every entry of `git status`. */
export function changes(repo) {
  const parts = git(repo, ['status', '--porcelain=v1', '-z', '--untracked-files=all']).split('\0');
  const out = [];
  for (let i = 0; i < parts.length; i++) {
    const entry = parts[i];
    if (entry.length < 4) continue;
    const x = entry[0];
    out.push({path: entry.slice(3), staged: x !== ' ' && x !== '?'});
    // A rename or copy is followed by its former path.
    if (x === 'R' || x === 'C') out.push({path: parts[++i], staged: true});
  }
  return out;
}

/** What is changed and not yet an interface commit, split into the interface, the canon and everything else. */
export function pending(repo) {
  const all = changes(repo);
  return {
    interface: all.filter(entry => isInterfacePath(entry.path)).map(entry => entry.path),
    canon: all.filter(entry => isCanonPath(entry.path)).map(entry => entry.path),
    other: all.filter(entry => !isInterfacePath(entry.path) && !isCanonPath(entry.path)).map(entry => entry.path),
    staged: all.filter(entry => entry.staged).map(entry => entry.path),
    stagedOutside: all.filter(entry => entry.staged && !isInterfacePath(entry.path)).map(entry => entry.path),
  };
}

const message = (subject, kind, reverts = []) =>
  `${subject.trim().replace(/\s+/g, ' ').slice(0, 200)}\n\n${TRAILER}: ${kind}${reverts.length ? `\n${REVERTS}: ${reverts.join(' ')}` : ''}\n`;

const head = repo => git(repo, ['rev-parse', 'HEAD']).trim();

/**
 * Records the interface changes of the working tree as one commit. Changes outside the interface stay where they are and
 * are returned; a staged change outside the interface refuses the commit, since it would enter it.
 */
export function commitEdit(repo, {subject}) {
  if (!subject || !subject.trim()) throw new InterfaceEditRefusal('Нужны слова правки: что поменять в интерфейсе.');
  const state = pending(repo);
  if (state.stagedOutside.length) throw new InterfaceEditRefusal(
    'В индексе git есть изменения вне интерфейса; правка интерфейса их не берёт. Уберите их из индекса (git restore --staged).',
    {paths: state.stagedOutside});
  const left = {canon: state.canon, other: state.other};
  if (!state.interface.length) return {commit: null, files: [], ...left};
  // A path gone from both the tree and the index (a staged deletion, the old name of a staged rename) is already staged.
  const indexed = new Set(git(repo, ['ls-files', '--cached', '-z', '--', ...state.interface]).split('\0').filter(Boolean));
  // lstat, not exists: a link whose target is absent is still a path to record.
  const present = path => { try { lstatSync(join(repo, path)); return true; } catch { return false; } };
  const stageable = state.interface.filter(path => present(path) || indexed.has(path));
  if (stageable.length) git(repo, ['add', '-A', '--', ...stageable]);
  git(repo, ['commit', '--quiet', '-m', message(subject, 'edit')]);
  return {commit: head(repo), files: state.interface, ...left};
}

const FIELD = '\x1f';
const RECORD = '\x1e';

/**
 * The interface commits reachable from HEAD, newest first: `{sha, short, at, subject, kind, reverts, files, active}`.
 * `active` says the commit's change is in effect: no later active step back reverts it. `base` is the commit before the
 * oldest listed edit, the state with none of them.
 */
export function history(repo) {
  const format = [RECORD + '%H', '%h', '%aI', '%s', `%(trailers:key=${TRAILER},valueonly,separator=%x20)`,
    `%(trailers:key=${REVERTS},valueonly,separator=%x20)`].join(FIELD);
  const raw = git(repo, ['log', `--grep=^${TRAILER}: `, '--name-only', `--format=${format}`, 'HEAD'], {allowFail: true}) ?? '';
  const commits = [];
  for (const block of raw.split(RECORD).slice(1)) {
    const [line, ...names] = block.split('\n');
    const [sha, short, at, subject, kind, reverts] = line.split(FIELD);
    if (!['edit', 'undo', 'redo'].includes(kind.trim())) continue;
    commits.push({sha, short, at, subject, kind: kind.trim(), reverts: reverts.split(/\s+/).filter(Boolean),
      files: names.map(name => name.trim()).filter(Boolean)});
  }
  const cancelled = new Set();
  for (const commit of commits) {
    commit.active = !cancelled.has(commit.sha);
    if (commit.active) for (const sha of commit.reverts) cancelled.add(sha);
  }
  const oldest = commits.at(-1);
  const base = oldest ? git(repo, ['rev-parse', '--verify', '--quiet', `${oldest.sha}^`], {allowFail: true})?.trim() || null : null;
  return {head: git(repo, ['rev-parse', 'HEAD'], {allowFail: true})?.trim() ?? null, base, commits};
}

/** Reverts `targets` newest first into one commit; on a conflict nothing changes. */
function revertInto(repo, targets, subject, kind) {
  if (!targets.length) return {commit: null, reverted: []};
  const state = pending(repo);
  const touched = new Set(targets.flatMap(commit => commit.files));
  const dirty = state.interface.filter(path => touched.has(path));
  if (dirty.length) throw new InterfaceEditRefusal(
    'Эти файлы интерфейса изменены и не зафиксированы; сначала зафиксируйте правку, потом откатывайте.', {paths: dirty});
  // A step back that does not apply resets the index; nothing staged may be there to lose.
  if (state.staged.length) throw new InterfaceEditRefusal(
    'В индексе git есть подготовленные изменения; откат их не трогает. Зафиксируйте их или уберите из индекса (git restore --staged).',
    {paths: state.staged});
  for (const target of targets) {
    if (git(repo, ['revert', '--no-commit', target.sha], {allowFail: true}) === null) {
      git(repo, ['revert', '--abort'], {allowFail: true});
      git(repo, ['reset', '--merge', 'HEAD'], {allowFail: true});
      throw new InterfaceEditRefusal(
        `Откат не ложится: «${target.subject}» затронут более поздними изменениями. Ничего не изменено.`, {sha: target.sha});
    }
  }
  if (git(repo, ['diff', '--cached', '--quiet'], {allowFail: true}) !== null) {
    git(repo, ['reset', '--merge', 'HEAD'], {allowFail: true});
    return {commit: null, reverted: []};
  }
  git(repo, ['commit', '--quiet', '-m', message(subject, kind, targets.map(commit => commit.sha))]);
  return {commit: head(repo), reverted: targets.map(commit => commit.sha)};
}

const quote = text => `«${text.length > 80 ? text.slice(0, 79) + '…' : text}»`;

/** One step back: the newest interface change still in effect. */
export function undoLast(repo) {
  const target = history(repo).commits.find(commit => commit.active && commit.kind !== 'undo');
  if (!target) throw new InterfaceEditRefusal('Откатывать нечего: правок интерфейса в силе нет.');
  return revertInto(repo, [target], `Откат: ${quote(target.subject)}`, 'undo');
}

/**
 * Back to a point: the interface as it was right after commit `to` (or at `base`, before every edit). Every interface
 * commit after it is reverted, newest first, in one commit; the person's other commits stay.
 */
export function rollbackTo(repo, to) {
  const {commits} = history(repo);
  const point = git(repo, ['rev-parse', '--verify', '--quiet', `${to}^{commit}`], {allowFail: true})?.trim();
  if (!point) throw new InterfaceEditRefusal(`Нет такой точки: ${to}.`);
  const after = new Set(git(repo, ['rev-list', `${point}..HEAD`]).split('\n').filter(Boolean));
  if (git(repo, ['merge-base', '--is-ancestor', point, 'HEAD'], {allowFail: true}) === null)
    throw new InterfaceEditRefusal('Эта точка не лежит в истории текущей ветки.');
  const targets = commits.filter(commit => after.has(commit.sha));
  if (!targets.length) throw new InterfaceEditRefusal('Интерфейс уже в этой точке.');
  const label = commits.find(commit => commit.sha === point);
  const name = label ? `к ${quote(label.subject)}` : 'до всех правок';
  return revertInto(repo, targets, `Откат ${name}: ${targets.length} шаг(ов)`, 'undo');
}

/** Takes a step back back: reverts an undo, so what it reverted is in effect again. */
export function redo(repo, sha) {
  const target = history(repo).commits.find(commit => commit.sha === sha || commit.short === sha);
  if (!target || target.kind !== 'undo') throw new InterfaceEditRefusal('Вернуть можно только откат.');
  if (!target.active) throw new InterfaceEditRefusal('Этот откат уже возвращён.');
  return revertInto(repo, [target], `Вернуть: ${quote(target.subject)}`, 'redo');
}

/** The whole state the panel shows. */
export function snapshot(repo) {
  const state = pending(repo);
  return {...history(repo), pending: {interface: state.interface, canon: state.canon}};
}
