// The application's updater (TOS-D-0103) on throwaway repositories: a new commit of main is built in a release of its
// own, the person's Tree (their commits, uncommitted changes, new files, local data) moves with it, a failed build or a
// conflict leaves them where they were, and the release before stays for a way back.
import {execFileSync, spawn} from 'node:child_process';
import {existsSync, mkdtempSync, readFileSync, readlinkSync, renameSync, rmSync, statSync, writeFileSync, mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {afterAll, beforeAll, expect, test} from 'vitest';

const root = mkdtempSync(join(tmpdir(), 'tos-update-'));
const origin = join(root, 'origin.git'), checkout = join(root, 'checkout'), seed = join(root, 'seed'), releases = join(root, 'releases');
const git = (cwd, ...argv) => execFileSync('git', argv, {cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']}).trim();
const write = (dir, file, text) => { mkdirSync(join(dir, file, '..'), {recursive: true}); writeFileSync(join(dir, file), text); };
const commit = (dir, message) => { git(dir, 'add', '-A'); git(dir, 'commit', '-q', '-m', message); return git(dir, 'rev-parse', 'HEAD'); };
const publish = (message, change) => { change(seed); const sha = commit(seed, message); git(seed, 'push', '-q', 'origin', 'HEAD:main'); return sha; };
let update;

beforeAll(async () => {
  Object.assign(process.env, {TOS_APP_HOME: join(root, 'home'), TOS_APP_PORT: '1', TOS_UPDATE_PREPARE: 'true', TOS_UPDATE_CHECK: 'test -f ok.txt',
    GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t'});
  git(root, 'init', '-q', '--bare', '-b', 'main', origin);
  git(root, 'clone', '-q', origin, seed);
  write(seed, '.gitignore', 'data/\n'); write(seed, 'tree.json', '{"links":[]}\n'); write(seed, 'ok.txt', 'ok\n');
  write(seed, 'access/app/update.mjs', '// updater\n'); write(seed, 'access/app/tos-app.mjs', "if (args.includes('--prepare')) {}\n");
  commit(seed, 'A'); git(seed, 'push', '-q', 'origin', 'HEAD:main');
  git(root, 'clone', '-q', origin, checkout);
  // The person's Tree: local data out of git, an interface edit as a commit, an accepted link not committed, a new file.
  write(checkout, 'data/corpus.bin', 'corpus'); write(checkout, 'data/old.bin', 'dropped later'); write(checkout, 'ui.css', 'gold line\n'); commit(checkout, 'Учебная правка');
  write(checkout, 'ui.css', 'gold line\nsecond\n'); commit(checkout, 'Вторая правка');
  write(checkout, 'skin.css', 'warm\n'); git(checkout, 'add', '-A'); git(checkout, 'commit', '-q', '-m', 'Облик\n\nToS-Interface: edit');
  const edit = git(checkout, 'rev-parse', 'HEAD');
  git(checkout, 'revert', '--no-edit', '--no-commit', 'HEAD');
  git(checkout, 'commit', '-q', '-m', `Назад\n\nToS-Interface: undo\nToS-Interface-Reverts: ${edit}`);
  write(checkout, 'tree.json', '{"links":["phaedo-lucretius"]}\n'); write(checkout, 'note.txt', 'mine\n');
  update = await import('../../../app/update.mjs');
  update.init(checkout, {releases});
});
afterAll(() => rmSync(root, {recursive: true, force: true}));

test('a new commit of main is built beside the checkout and taken with the person\'s whole Tree', async () => {
  const b = publish('B', dir => write(dir, 'b.txt', 'b\n'));
  expect(await update.stage()).toEqual({state: 'staged', sha: b});
  const release = update.readState().staged.path;
  expect(statSync(join(release, 'data/corpus.bin')).ino).toBe(statSync(join(checkout, 'data/corpus.bin')).ino);
  expect(readlinkSync(join(root, 'home/app/current'))).toBe(checkout);
  write(checkout, 'data/late/witness.json', 'after staging'); rmSync(join(checkout, 'data/old.bin'));
  // A layer rewritten by rename after the staging (bonsai/lib/layers.mjs writeAtomically) breaks the hard link.
  writeFileSync(join(checkout, 'data/corpus.bin.tmp'), 'corpus v2'); renameSync(join(checkout, 'data/corpus.bin.tmp'), join(checkout, 'data/corpus.bin'));
  // An application started by a launcher (its mark), on whatever hub port: the release stays under it.
  update.holdRelease(process.ppid);
  expect(await update.switchRelease()).toEqual({state: 'open'});
  // Two launchers at once (the second's mark is the same here): one moves, the other finds nothing left to do.
  const hold = String(process.ppid);
  expect(await Promise.all([update.switchRelease({hold}), update.switchRelease({hold})])).toEqual([{state: 'switched', sha: b}, {state: 'nothing'}]);
  expect(readlinkSync(join(root, 'home/app/current'))).toBe(release);
  rmSync(join(root, 'home/app/running'), {recursive: true, force: true});
  expect(readFileSync(join(release, 'data/late/witness.json'), 'utf8')).toBe('after staging');
  expect(readFileSync(join(release, 'data/corpus.bin'), 'utf8')).toBe('corpus v2');
  expect(existsSync(join(release, 'data/old.bin'))).toBe(false);
  // The carried undo names the carried edit, so the interface still sees the edit as undone.
  expect(git(release, 'log', '-1', '--format=%B', 'HEAD')).toContain(`ToS-Interface-Reverts: ${git(release, 'rev-parse', 'HEAD~1')}`);
  expect(readlinkSync(join(root, 'home/app/current'))).toBe(release);
  expect(readlinkSync(join(root, 'home/app/previous'))).toBe(checkout);
  expect(git(release, 'rev-parse', 'HEAD~4')).toBe(b);
  expect(readFileSync(join(release, 'ui.css'), 'utf8')).toBe('gold line\nsecond\n');
  expect(readFileSync(join(release, 'tree.json'), 'utf8')).toContain('phaedo-lucretius');
  expect(git(release, 'status', '--porcelain')).toContain('tree.json');
  expect(readFileSync(join(release, 'note.txt'), 'utf8')).toBe('mine\n');
  expect(update.summary()).toMatchObject({version: b.slice(0, 7), staged: null, failed: null});
  expect(await update.stage()).toEqual({state: 'current', sha: b});
});

test('a commit that does not pass its check is not taken, and the release in use stays', async () => {
  const before = readlinkSync(join(root, 'home/app/current'));
  const c = publish('C', dir => rmSync(join(dir, 'ok.txt')));
  expect(await update.stage()).toEqual({state: 'failed', sha: c});
  expect(existsSync(join(releases, c.slice(0, 12)))).toBe(false);
  expect(readlinkSync(join(root, 'home/app/current'))).toBe(before);
  expect(update.summary().failed.version).toBe(c.slice(0, 7));
  expect(await update.stage()).toEqual({state: 'failed', sha: c});
});

test('a version without the updater is not built at all: it would open a window and never update again', async () => {
  const before = readlinkSync(join(root, 'home/app/current'));
  const c2 = publish('C2', dir => { write(dir, 'ok.txt', 'ok\n'); rmSync(join(dir, 'access/app/update.mjs')); });
  expect(await update.stage()).toEqual({state: 'failed', sha: c2});
  expect(update.summary().failed.reason).toContain('нет обновителя');
  expect(readlinkSync(join(root, 'home/app/current'))).toBe(before);
});

test('a commit the person\'s Tree does not lie on cleanly is not taken', async () => {
  const before = readlinkSync(join(root, 'home/app/current'));
  const d = publish('D', dir => { write(dir, 'access/app/update.mjs', '// updater\n'); write(dir, 'ok.txt', 'ok\n'); write(dir, 'ui.css', 'another line\n'); });
  expect(await update.stage()).toEqual({state: 'staged', sha: d});
  expect(await update.switchRelease()).toEqual({state: 'failed'});
  expect(readlinkSync(join(root, 'home/app/current'))).toBe(before);
  expect(update.summary().failed.reason).toContain('Учебная правка');
});

test('a new file of the person\'s that main now holds with other contents stops the move', async () => {
  const before = readlinkSync(join(root, 'home/app/current'));
  const e = publish('E', dir => { write(dir, 'ui.css', 'gold line\n'); write(dir, 'note.txt', 'theirs\n'); });
  expect(await update.stage()).toEqual({state: 'staged', sha: e});
  expect(await update.switchRelease()).toEqual({state: 'failed'});
  expect(readlinkSync(join(root, 'home/app/current'))).toBe(before);
  expect(update.summary().failed.reason).toContain('note.txt');
});

test('the way back returns to the release before, with what the person did since, and leaves the version it left', async () => {
  const left = update.readState().current.base, release = readlinkSync(join(root, 'home/app/current'));
  write(release, 'tree.json', '{"links":["phaedo-lucretius","phaedo-plotinus"]}\n'); write(release, 'after.txt', 'later\n');
  write(release, 'ui.css', 'gold line\nsecond\nthird\n'); commit(release, 'Третья правка');
  rmSync(join(release, 'data/corpus.bin'));
  expect(await update.rollback()).toEqual({state: 'rolled-back'});
  expect(readlinkSync(join(root, 'home/app/current'))).toBe(checkout);
  expect(readFileSync(join(checkout, 'tree.json'), 'utf8')).toContain('phaedo-plotinus');
  expect(readFileSync(join(checkout, 'after.txt'), 'utf8')).toBe('later\n');
  expect(readFileSync(join(checkout, 'ui.css'), 'utf8')).toBe('gold line\nsecond\nthird\n');
  expect(existsSync(join(checkout, 'data/corpus.bin'))).toBe(false);
  expect(readFileSync(join(checkout, 'note.txt'), 'utf8')).toBe('mine\n');
  expect(update.summary().failed).toMatchObject({version: left.slice(0, 7), reason: 'возвращено вручную'});
});

test('commits that main took in by a squash merge are not the person\'s edits', async () => {
  // A pull request's commits sit in the checkout; main got them as one squash commit, with a later fix on top.
  write(checkout, 'feature.txt', 'one\n'); commit(checkout, 'Feature part one of the request');
  write(checkout, 'feature.txt', 'one\ntwo\n'); commit(checkout, 'Feature part two of the request');
  publish('Feature (#9)\n\n* Feature part one of the request\n\n* Feature part two of the request', dir => { write(dir, 'feature.txt', 'one\ntwo\n'); write(dir, 'note.txt', 'mine\n'); });
  const f = publish('Fix feature after the squash', dir => write(dir, 'feature.txt', 'one\ntwo, fixed\n'));
  expect(await update.stage()).toEqual({state: 'staged', sha: f});
  expect(await update.switchRelease()).toEqual({state: 'switched', sha: f});
  const release = readlinkSync(join(root, 'home/app/current'));
  expect(readFileSync(join(release, 'feature.txt'), 'utf8')).toBe('one\ntwo, fixed\n');
  expect(git(release, 'log', '--format=%s', `${f}..HEAD`)).not.toContain('Feature part');
  expect(readFileSync(join(release, 'ui.css'), 'utf8')).toBe('gold line\nsecond\nthird\n');
});

test('a subject listed upstream is not enough: the commit\'s own files must be in that squash commit', async () => {
  const current = readlinkSync(join(root, 'home/app/current'));
  git(current, 'reset', '-q', '--hard', 'HEAD~1'); // the merge of the test before
  write(current, 'personal.txt', 'mine\n'); commit(current, 'Update documentation pages');
  const h = publish('Docs (#10)\n\n* Update documentation pages', dir => {
    write(dir, 'docs.txt', 'theirs\n');
    write(dir, 'shared.txt', 'heading\na\nb\nc\nd\ne\nf\nfooter\n');
  });
  expect(await update.stage()).toEqual({state: 'staged', sha: h});
  expect(await update.switchRelease()).toEqual({state: 'switched', sha: h});
  expect(readFileSync(join(readlinkSync(join(root, 'home/app/current')), 'personal.txt'), 'utf8')).toBe('mine\n');
});

test('a listed subject and the same file do not hide a different local change', async () => {
  const current = readlinkSync(join(root, 'home/app/current'));
  const base = readFileSync(join(current, 'shared.txt'), 'utf8');
  write(current, 'shared.txt', base.replace('heading', 'my heading'));
  commit(current, 'Refine shared documentation');
  const distinct = publish('Docs (#11)\n\n* Refine shared documentation', dir =>
    write(dir, 'shared.txt', base.replace('footer', 'upstream footer')));
  expect(await update.stage()).toEqual({state: 'staged', sha: distinct});
  expect(await update.switchRelease()).toEqual({state: 'switched', sha: distinct});
  const release = readlinkSync(join(root, 'home/app/current'));
  expect(readFileSync(join(release, 'shared.txt'), 'utf8')).toBe(base.replace('heading', 'my heading').replace('footer', 'upstream footer'));
});

test('an exact ordinary cherry-pick is not replayed over a later upstream fix', async () => {
  const current = readlinkSync(join(root, 'home/app/current'));
  const base = readFileSync(join(current, 'docs.txt'), 'utf8');
  write(current, 'docs.txt', base.replace('theirs', 'personal note'));
  const own = commit(current, 'My note before publication');
  publish('An unrelated upstream addition', dir => write(dir, 'unrelated.txt', 'upstream\n'));
  git(seed, 'fetch', '-q', current, own);
  git(seed, 'cherry-pick', 'FETCH_HEAD');
  git(seed, 'commit', '-q', '--amend', '-m', 'Publish the note under another title');
  git(seed, 'push', '-q', 'origin', 'HEAD:main');
  const fixed = base.replace('theirs', 'corrected public note');
  const latest = publish('Fix the published note', dir => write(dir, 'docs.txt', fixed));
  expect(await update.stage()).toEqual({state: 'staged', sha: latest});
  expect(await update.switchRelease()).toEqual({state: 'switched', sha: latest});
  const release = readlinkSync(join(root, 'home/app/current'));
  expect(readFileSync(join(release, 'docs.txt'), 'utf8')).toBe(fixed);
  expect(git(release, 'log', '--format=%s', `${latest}..HEAD`)).not.toContain('My note before publication');
});

test('what the release\'s own build writes stays as built, the person\'s older copy of it is not carried', async () => {
  const current = readlinkSync(join(root, 'home/app/current'));
  const k = publish('K', dir => write(dir, 'gen.json', '{"revision":"old"}\n'));
  git(current, 'fetch', '-q', 'origin', 'main');
  write(current, 'gen.json', '{"revision":"theirs, from older sources"}\n'); write(current, 'gen-record.json', 'older\n');
  process.env.TOS_UPDATE_PREPARE = 'printf \'{"revision":"built"}\\n\' > gen.json && printf built > gen-record.json';
  try { expect(await update.stage()).toEqual({state: 'staged', sha: k}); } finally { process.env.TOS_UPDATE_PREPARE = 'true'; }
  expect(await update.switchRelease()).toEqual({state: 'switched', sha: k});
  const release = readlinkSync(join(root, 'home/app/current'));
  expect(readFileSync(join(release, 'gen.json'), 'utf8')).toBe('{"revision":"built"}\n');
  expect(readFileSync(join(release, 'gen-record.json'), 'utf8')).toBe('built');
});

test('the application is open while its window is, not while a port answers', async () => {
  expect(update.windowOpen()).toBe(false);
  const window = spawn(process.execPath, ['-e', 'setTimeout(() => {}, 20000)', '--', `--user-data-dir=${join(root, 'home', 'app-profile')}`], {stdio: 'ignore'});
  await new Promise(done => setTimeout(done, 300));
  expect(update.windowOpen()).toBe(true);
  window.kill(); await new Promise(done => window.on('exit', done));
  expect(update.windowOpen()).toBe(false);
});

test('a merge of main that also carries edits of its own is not moved without them', async () => {
  const current = readlinkSync(join(root, 'home/app/current'));
  const g = publish('G', dir => write(dir, 'g.txt', 'g\n'));
  git(current, 'fetch', '-q', 'origin', 'main');
  git(current, 'merge', '--no-commit', '--no-ff', 'FETCH_HEAD');
  write(current, 'in-merge.txt', 'written while merging\n'); git(current, 'add', 'in-merge.txt');
  git(current, 'commit', '-q', '-m', 'Merge main');
  expect(await update.stage()).toEqual({state: 'staged', sha: g});
  expect(await update.switchRelease()).toEqual({state: 'failed'});
  expect(update.summary().failed.kind).toBe('merge');
  expect(readlinkSync(join(root, 'home/app/current'))).toBe(current);
});

test('a release that brings a new updater is moved by that updater, once', async () => {
  const before = readlinkSync(join(root, 'home/app/current'));
  const marker = join(root, 'handed-off.json');
  const next = publish('H', dir => { write(dir, 'ok.txt', 'ok\n'); write(dir, 'access/app/update.mjs',
    `import {writeFileSync} from 'node:fs';\nwriteFileSync(${JSON.stringify(marker)}, JSON.stringify({argv: process.argv.slice(2), handoff: process.env.TOS_UPDATE_HANDOFF}));\n`); });
  expect(await update.stage({force: true})).toEqual({state: 'staged', sha: next});
  expect(update.successor()).toBe(join(update.readState().staged.path, 'access/app/update.mjs'));
  execFileSync(process.execPath, [join(__dirname, '../../../app/update.mjs'), 'switch', '--quiet'], {env: process.env, stdio: 'ignore'});
  expect(JSON.parse(readFileSync(marker, 'utf8'))).toEqual({argv: ['switch', '--quiet'], handoff: '1'});
  // The staged updater does its own move (here it does nothing); this one does not move behind its back.
  expect(readlinkSync(join(root, 'home/app/current'))).toBe(before);
  // Handed off once: the updater it hands to does not hand off again.
  process.env.TOS_UPDATE_HANDOFF = '1';
  try { expect(update.successor()).toBe(null); } finally { delete process.env.TOS_UPDATE_HANDOFF; }
});

test('installed again from a release, the releases stay where they are', () => {
  const current = readlinkSync(join(root, 'home/app/current'));
  expect(update.init(current).releases).toBe(releases);
});
