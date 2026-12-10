import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import {execFileSync} from 'node:child_process';
import {mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {commitEdit, history, InterfaceEditRefusal, redo, rollbackTo, undoLast} from './edits.mjs';
import {interfaceHandler} from './plugin.mjs';

let repo;
const git = (...args) => execFileSync('git', args, {cwd: repo, encoding: 'utf8'}).trim();
const write = (path, text) => { mkdirSync(dirname(join(repo, path)), {recursive: true}); writeFileSync(join(repo, path), text); };
const read = path => readFileSync(join(repo, path), 'utf8');
const css = 'access/web/src/public-research/space.css';
const objects = 'bonsai/antiquity/objects.json';

beforeEach(() => {
  repo = mkdtempSync(join(tmpdir(), 'tos-iface-'));
  git('init', '-q', '-b', 'main');
  git('config', 'user.name', 'test');
  git('config', 'user.email', 'test@example.invalid');
  write(css, '.map{gap:12px}\n');
  write(objects, '{"links":[]}\n');
  git('add', '-A');
  git('commit', '-qm', 'start');
});
afterEach(() => rmSync(repo, {recursive: true, force: true}));

describe('interface edits', () => {
  it('records an interface change as one commit and leaves the canon alone', () => {
    write(css, '.map{gap:4px}\n');
    write(objects, '{"links":[{"kind":"x"}]}\n');
    write('access/web/src/public-research/panel.mjs', 'export {};\n');
    const result = commitEdit(repo, {subject: 'сделай карту плотнее'});
    expect(result.files.sort()).toEqual(['access/web/src/public-research/panel.mjs', css]);
    expect(result.canon).toEqual([objects]);
    expect(git('show', '--name-only', '--format=', 'HEAD').split('\n').sort()).toEqual(result.files.sort());
    expect(git('status', '--porcelain')).toBe(`M ${objects}`);
    const {commits} = history(repo);
    expect(commits).toMatchObject([{subject: 'сделай карту плотнее', kind: 'edit', active: true}]);
  });

  it('records a staged rename and a removal of interface files', () => {
    const old = 'access/web/src/public-research/old.css';
    write(old, '.o{}\n'); write('access/web/src/gone.mjs', 'x\n'); git('add', '-A'); git('commit', '-qm', 'more');
    git('mv', old, 'access/web/src/public-research/new.css');
    git('rm', '-q', 'access/web/src/gone.mjs');
    const result = commitEdit(repo, {subject: 'переименуй стиль'});
    expect(result.commit).toBeTruthy();
    expect(git('status', '--porcelain')).toBe('');
    expect(git('show', '--name-status', '--format=', 'HEAD').split('\n').sort())
      .toEqual(['D\taccess/web/src/gone.mjs', 'R100\taccess/web/src/public-research/old.css\taccess/web/src/public-research/new.css']);
  });

  it('records a link whose target does not exist yet', () => {
    symlinkSync('later.css', join(repo, 'access/web/src/public-research/link.css'));
    commitEdit(repo, {subject: 'ссылка'});
    expect(git('show', '--name-only', '--format=', 'HEAD')).toBe('access/web/src/public-research/link.css');
    expect(git('status', '--porcelain')).toBe('');
  });

  it('refuses when a change outside the interface is already staged', () => {
    write(css, '.map{gap:4px}\n');
    write(objects, '{"links":[1]}\n');
    git('add', objects);
    expect(() => commitEdit(repo, {subject: 'x'})).toThrow(InterfaceEditRefusal);
    expect(git('log', '--format=%s')).toBe('start');
  });

  it('takes one step back, a step back back, and goes back to a point', () => {
    write(css, '.map{gap:8px}\n'); commitEdit(repo, {subject: 'плотнее'});
    const first = git('rev-parse', 'HEAD');
    write(css, '.map{gap:4px}\n'); commitEdit(repo, {subject: 'ещё плотнее'});
    write('access/web/src/sources.mjs', 'export const sources = true;\n'); commitEdit(repo, {subject: 'панель источников'});

    undoLast(repo);
    expect(() => read('access/web/src/sources.mjs')).toThrow();
    const undo = history(repo).commits[0];
    expect(undo).toMatchObject({kind: 'undo', active: true});

    redo(repo, undo.sha);
    expect(read('access/web/src/sources.mjs')).toContain('sources');
    expect(history(repo).commits.filter(commit => commit.kind === 'edit').every(commit => commit.active)).toBe(true);

    rollbackTo(repo, first);
    expect(read(css)).toBe('.map{gap:8px}\n');
    expect(() => read('access/web/src/sources.mjs')).toThrow();

    const {base} = history(repo);
    rollbackTo(repo, base);
    expect(read(css)).toBe('.map{gap:12px}\n');
    // Every step stays in the history: the last rollback can be taken back as well.
    redo(repo, history(repo).commits[0].sha);
    expect(read(css)).toBe('.map{gap:8px}\n');
  });

  it('keeps the person\'s own commits and the canon when rolling back', () => {
    write(css, '.map{gap:4px}\n'); commitEdit(repo, {subject: 'плотнее'});
    write(objects, '{"links":["accepted"]}\n');
    git('commit', '-qam', 'accepted link');
    write(objects, '{"links":["accepted","pending"]}\n');
    undoLast(repo);
    expect(read(css)).toBe('.map{gap:12px}\n');
    expect(read(objects)).toBe('{"links":["accepted","pending"]}\n');
  });

  it('refuses a step back over an uncommitted change of the same file and changes nothing', () => {
    write(css, '.map{gap:4px}\n'); commitEdit(repo, {subject: 'плотнее'});
    write(css, '.map{gap:2px}\n');
    expect(() => undoLast(repo)).toThrow(/не зафиксированы/);
    expect(read(css)).toBe('.map{gap:2px}\n');
  });
});

describe('a step back over staged work', () => {
  it('refuses while anything is staged, so a failed revert cannot drop it', () => {
    const other = 'access/web/src/public-research/other.css';
    write(other, '.a{}\n'); git('add', other); git('commit', '-qm', 'other');
    write(css, '.map{gap:4px}\n'); commitEdit(repo, {subject: 'плотнее'});
    write(css, '.map{gap:1px}\n'); git('commit', '-qam', 'person');
    write(other, '.a{color:red}\n'); git('add', other);
    expect(() => undoLast(repo)).toThrow(/подготовленные/);
    expect(read(other)).toBe('.a{color:red}\n');
    expect(git('diff', '--cached', '--name-only')).toBe(other);
  });
});

describe('the live API', () => {
  const call = (handler, {method = 'GET', url, host = '127.0.0.1:5173', origin, body}) => new Promise(resolve => {
    const listeners = {};
    const req = {method, url, headers: {host, ...(origin ? {origin} : {}), 'content-type': 'application/json'},
      on: (name, fn) => { listeners[name] = fn; }};
    const res = {statusCode: 0, setHeader() {}, end: text => resolve({status: res.statusCode, body: JSON.parse(text)})};
    handler(req, res, () => resolve({status: 'next'}));
    queueMicrotask(() => { if (body !== undefined) listeners.data?.(JSON.stringify(body)); listeners.end?.(); });
  });

  it('serves the state and steps back only for a page of this server', async () => {
    const handler = interfaceHandler(repo);
    write(css, '.map{gap:4px}\n'); commitEdit(repo, {subject: 'плотнее'});
    expect((await call(handler, {url: '/__research/__interface/v1/state'})).body.commits).toHaveLength(1);
    expect((await call(handler, {method: 'POST', url: '/__interface/v1/undo', origin: 'https://evil.example', body: {}})).status).toBe(403);
    expect((await call(handler, {url: '/__interface/v1/state', host: 'evil.example'})).status).toBe(403);
    const done = await call(handler, {method: 'POST', url: '/__interface/v1/undo', origin: 'http://127.0.0.1:5173', body: {}});
    expect(done.status).toBe(200);
    expect(read(css)).toBe('.map{gap:12px}\n');
    expect((await call(handler, {url: '/antiquity/'})).status).toBe('next');
  });
});

describe('the bridge behind the live page', () => {
  it('adds the person\'s key for a page of this server and refuses a foreign one', async () => {
    const {createServer, request} = await import('node:http');
    const {bridgeRelay} = await import('./plugin.mjs');
    const seen = [];
    const streams = new Set();
    const bridge = createServer((req, res) => {
      if (req.url === '/home/') { res.setHeader('set-cookie', 'tos_bridge=k3y; Path=/; HttpOnly'); return res.end('<html>'); }
      if (req.url.startsWith('/__research/')) return res.end(`built ${req.url}`);
      if (req.url === '/__bridge/v1/events') {
        streams.add(req); req.on('close', () => streams.delete(req));
        res.writeHead(200, {'content-type': 'text/event-stream'}); return res.write(': open\n\n');
      }
      seen.push({url: req.url, cookie: req.headers.cookie, origin: req.headers.origin, host: req.headers.host});
      res.setHeader('content-type', 'application/json');
      res.end('{"ok":true}');
    });
    await new Promise(resolve => bridge.listen(0, '127.0.0.1', resolve));
    const bridgeUrl = `http://127.0.0.1:${bridge.address().port}`;
    write('access/web/public/public-corpus/manifest.json', '{}');
    const relay = bridgeRelay(bridgeUrl, {web: join(repo, 'access/web')});
    const dev = createServer((req, res) => relay(req, res, () => { res.statusCode = 404; res.end(); }));
    await new Promise(resolve => dev.listen(0, '127.0.0.1', resolve));
    const devHost = `127.0.0.1:${dev.address().port}`;
    const get = path => new Promise(resolve => request({host: '127.0.0.1', port: dev.address().port, path}, res => {
      let text = ''; res.on('data', chunk => { text += chunk; }); res.on('end', () => resolve({status: res.statusCode, text}));
    }).end());
    const post = origin => new Promise(resolve => {
      const req = request({host: '127.0.0.1', port: dev.address().port, path: '/__bridge/v1/acts', method: 'POST',
        headers: {origin, 'content-type': 'application/json'}}, res => {
        let text = ''; res.on('data', chunk => { text += chunk; }); res.on('end', () => resolve({status: res.statusCode, text}));
      });
      req.end('[]');
    });
    try {
      expect(await post(`http://${devHost}`)).toEqual({status: 200, text: '{"ok":true}'});
      expect(seen).toEqual([{url: '/__bridge/v1/acts', cookie: 'tos_bridge=k3y', origin: bridgeUrl, host: bridgeUrl.slice(7)}]);
      expect((await post('https://evil.example')).status).toBe(403);
      expect(seen).toHaveLength(1);
      // The layers and a corpus file missing here come from the build the bridge serves; one fetched here stays here.
      expect((await get('/__research/layers/sha256/ab')).text).toBe('built /__research/layers/sha256/ab');
      expect((await get('/__research/public-corpus/documents/x.json')).text).toBe('built /__research/public-corpus/documents/x.json');
      expect((await get('/__research/public-corpus/manifest.json')).status).toBe(404);
      // A malformed address does not bring the live server down.
      expect((await get('/__research/public-corpus/%')).text).toBe('built /__research/public-corpus/%');
      // A page that goes away closes its event stream at the bridge as well.
      await new Promise(resolve => {
        const req = request({host: '127.0.0.1', port: dev.address().port, path: '/__bridge/v1/events'}, res => {
          res.once('data', () => { expect(streams.size).toBe(1); req.destroy(); resolve(); });
        });
        req.end();
      });
      await new Promise(resolve => setTimeout(resolve, 200));
      expect(streams.size).toBe(0);
    } finally {
      dev.close(); bridge.close();
    }
  });
});
