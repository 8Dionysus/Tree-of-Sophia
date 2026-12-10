// node --test access/agent-kit/kit.test.mjs
// The kit as an agent meets it: a real MCP client session over stdio against a page that registers WebMCP tools and a
// bridge that answers MCP — both stand-ins, so the test needs no corpus, no build and no running application.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn, execFileSync} from 'node:child_process';
import {createServer} from 'node:http';
import {mkdtempSync, writeFileSync, existsSync, statSync, readdirSync, readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {wireName} from './lib/mcp.mjs';
import {capabilities, playbooks} from './lib/capabilities.mjs';
import {loadPlaywright, createWindow} from './lib/browser.mjs';
import {agentKitProfile} from './lib/profile.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..', '..');

test('wire names keep to what agents accept', () => {
  assert.equal(wireName('tos.space.look'), 'tos_space_look');
  assert.match(wireName('tos.page.add-research-note'), /^[A-Za-z0-9_-]{1,64}$/);
});

test('capabilities come from the contracts in the checkout', () => {
  const all = capabilities(repo);
  assert.ok(all.contracts.includes('act-kinds.v1.json'));
  assert.ok(all.acts.kinds.some(kind => kind.name === 'proposal'));
  assert.ok(all.page_commands.some(command => command.id === 'tos.page.context'));
  assert.ok(all.agent_roles.length > 0);
  assert.match(all.authority, /Принять/);
});

// A playbook names tools by their mirrored (wire) names; a wrong spelling fails the agent at that step.
test('every tool a playbook names is one the stands register', () => {
  const registered = new Set();
  const walk = dir => { for (const entry of readdirSync(dir, {withFileTypes: true})) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path);
    else if (/\.(m?js|ts)$/.test(entry.name)) for (const [, name] of readFileSync(path, 'utf8').matchAll(/['"`](tos\.[A-Za-z0-9._-]+)/g)) registered.add(wireName(name));
  } };
  walk(join(repo, 'access', 'web', 'src'));
  for (const one of playbooks(join(here, 'playbooks')))
    for (const [name] of one.body.matchAll(/tos_[A-Za-z0-9_-]+/g))
      if (!name.endsWith('_') && !name.startsWith('tos_kit_')) assert.ok(registered.has(name), `${one.name}: ${name} is not a registered tool`);
});

test('every playbook is a skill with a name and a description', () => {
  const all = playbooks(join(here, 'playbooks'));
  assert.ok(all.length >= 4);
  for (const one of all) {
    assert.match(one.name, /^tos-[a-z-]+$/);
    assert.ok(one.description.length > 40, one.name);
    assert.ok(one.description.split(/\s+/).length <= 100, `${one.name}: discovery description over 100 words`);
    assert.ok(one.body.split(/\s+/).length <= 2000, `${one.name}: body over 2000 words`);
  }
});

test('the kit takes its limits from the deployment profile', async () => {
  const base = agentKitProfile(repo, '');
  const schema = JSON.parse(readFileSync(join(repo, 'access/contracts/deployment-profile.v1.schema.json'), 'utf8')).properties.agent_kit;
  for (const [key, field] of Object.entries(schema.properties)) assert.equal(base[key], field.default, key);
  assert.deepEqual(Object.keys(base).sort(), Object.keys(schema.properties).sort());
  const dir = mkdtempSync(join(tmpdir(), 'tos-kit-profile-'));
  const profile = (name, agent_kit, schema_version = 'tos_deployment_profile_v1') => {
    const path = join(dir, name); writeFileSync(path, JSON.stringify({schema_version, agent_kit})); return path;
  };
  const own = agentKitProfile(repo, profile('own.json', {record_max_fps: 30, record_default_fps: 24}));
  assert.equal(own.record_max_fps, 30); assert.equal(own.record_default_fps, 24);
  assert.equal(own.window_max_width_px, base.window_max_width_px, 'missing fields inherit the default');
  const small = profile('small.json', {window_max_width_px: 1280, window_max_height_px: 800});
  const tiny = createWindow({repo, limits: agentKitProfile(repo, small)});
  await assert.rejects(tiny.open({url: 'about:blank', width: 1600}), /1600/, 'an explicit size outside the profile is refused');
  assert.throws(() => agentKitProfile(repo, profile('extra.json', {extra: 1})), /extra/);
  assert.throws(() => agentKitProfile(repo, profile('zero.json', {record_min_fps: 0})), /целое/);
  assert.throws(() => agentKitProfile(repo, profile('fps.json', {record_default_fps: 90})), /record_default_fps/);
  assert.throws(() => agentKitProfile(repo, profile('window.json', {window_min_width_px: 4000})), /окно/);
  assert.throws(() => agentKitProfile(repo, profile('wrong.json', {}, 'other')), /tos_deployment_profile_v1/);
});

const PAGE = `<!doctype html><title>stand</title><body style="background:#123"><div id=n>0</div><script>
  let n = 0;
  const ctl = new AbortController();
  document.modelContext.registerTool({name:'tos.space.look',description:'see',inputSchema:{type:'object',properties:{}},
    annotations:{readOnlyHint:true}, execute: async()=>({content:[{type:'text',text:JSON.stringify({stars:[['s1','Федон']]})}]})},{signal:ctl.signal});
  document.modelContext.registerTool({name:'tos.space.operator',description:'operator',inputSchema:{type:'object',properties:{mode:{type:'string'}}},
    execute: async({mode})=>{ document.body.dataset.operator = mode ?? 'off'; return {content:[{type:'text',text:JSON.stringify({mode})}]}; }});
  // The page's own act journal writes past the bridge's agent controls: the kit must not use it.
  document.modelContext.registerTool({name:'tos.act.manifest',description:'page copy',inputSchema:{type:'object',properties:{}},
    execute: async()=>({content:[{type:'text',text:JSON.stringify({from:'page'})}]})});
  setTimeout(()=>document.modelContext.registerTool({name:'tos.page.bump',description:'later',inputSchema:{type:'object',properties:{}},
    execute: async()=>{ n += 1; document.getElementById('n').textContent = n; return {content:[{type:'text',text:String(n)}]}; }}), 300);
</script>`;

function listen(handler) {
  return new Promise(resolve => { const server = createServer(handler).listen(0, '127.0.0.1', () => resolve(server)); });
}

function client(env) {
  const child = spawn(process.execPath, [join(here, 'server.mjs')], {env: {...process.env, ...env}, stdio: ['pipe', 'pipe', 'pipe']});
  let buffer = '', next = 1;
  const waiting = new Map(), notes = [];
  child.stdout.setEncoding('utf8');
  child.stdout.on('data', chunk => {
    buffer += chunk;
    let i;
    while ((i = buffer.indexOf('\n')) >= 0) {
      const message = JSON.parse(buffer.slice(0, i)); buffer = buffer.slice(i + 1);
      if (message.id && waiting.has(message.id)) { waiting.get(message.id)(message); waiting.delete(message.id); }
      else notes.push(message);
    }
  });
  const request = (method, params = {}) => new Promise(resolve => {
    const id = next++; waiting.set(id, resolve);
    child.stdin.write(JSON.stringify({jsonrpc: '2.0', id, method, params}) + '\n');
  });
  const notify = (method) => child.stdin.write(JSON.stringify({jsonrpc: '2.0', method}) + '\n');
  return {request, notify, notes, close: () => { child.stdin.end(); return new Promise(r => child.on('close', r)); }};
}

const playwright = await loadPlaywright(repo).then(() => true, () => false);

test('an agent opens a stand and gets its page tools, the bridge and a recording', {skip: !playwright && 'Playwright is not available'}, async () => {
  const page = await listen((req, res) => { res.setHeader('content-type', 'text/html; charset=utf-8'); res.end(PAGE); });
  const bridge = await listen((req, res) => {
    let body = ''; req.on('data', c => { body += c; }); req.on('end', () => {
      const {id, method, params} = JSON.parse(body);
      const result = method === 'tools/list' ? {tools: [{name: 'tos.act.manifest', description: 'read first', inputSchema: {type: 'object', properties: {}}}]}
        : method === 'tools/call' ? {content: [{type: 'text', text: JSON.stringify({tier: 'propose', asked: params.name})}]} : {};
      res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({jsonrpc: '2.0', id, result}));
    });
  });
  const videos = mkdtempSync(join(tmpdir(), 'tos-kit-'));
  // A profile narrower than the preferred 1600×1000 window: opening without a size must still fit it.
  const small = join(videos, 'profile.json');
  writeFileSync(small, JSON.stringify({schema_version: 'tos_deployment_profile_v1', agent_kit: {window_max_width_px: 1280, window_max_height_px: 800}}));
  const kit = client({TOS_DEPLOYMENT_PROFILE: small, TOS_KIT_BRIDGE: `http://127.0.0.1:${bridge.address().port}`, TOS_KIT_HEADLESS: '1', TOS_KIT_VIDEOS: videos});
  try {
    const init = await kit.request('initialize', {protocolVersion: '2025-06-18', capabilities: {}, clientInfo: {name: 'test', version: '0'}});
    assert.equal(init.result.serverInfo.name, 'tos');
    kit.notify('notifications/initialized');

    const listed = (await kit.request('tools/list')).result.tools;
    const limits = agentKitProfile(repo, small);
    const openSchema = listed.find(t => t.name === 'tos_kit_open').inputSchema.properties;
    assert.equal(openSchema.width.maximum, limits.window_max_width_px, 'the window bound comes from the profile');
    assert.equal(openSchema.height.minimum, limits.window_min_height_px);
    const fps = listed.find(t => t.name === 'tos_kit_record_start').inputSchema.properties.fps;
    assert.deepEqual([fps.minimum, fps.maximum, fps.default], [limits.record_min_fps, limits.record_max_fps, limits.record_default_fps]);
    let names = listed.map(t => t.name);
    assert.ok(names.includes('tos_kit_open') && names.includes('tos_act_manifest'));
    assert.ok(names.every(name => /^[A-Za-z0-9_-]{1,64}$/.test(name)));

    const url = `http://127.0.0.1:${page.address().port}/antiquity/`;
    const opened = JSON.parse((await kit.request('tools/call', {name: 'tos_kit_open', arguments: {url, operator: 'full'}})).result.content[0].text);
    assert.deepEqual(opened.page_tools.sort(), ['tos.page.bump', 'tos.space.look', 'tos.space.operator']);
    assert.deepEqual(opened.operator, {mode: 'full'});
    assert.ok(kit.notes.some(n => n.method === 'notifications/tools/list_changed'));

    names = (await kit.request('tools/list')).result.tools.map(t => t.name);
    for (const name of ['tos_space_look', 'tos_page_bump', 'tos_space_operator']) assert.ok(names.includes(name), name);

    const look = await kit.request('tools/call', {name: 'tos_space_look', arguments: {}});
    assert.deepEqual(JSON.parse(look.result.content[0].text), {stars: [['s1', 'Федон']]});
    const viaCall = await kit.request('tools/call', {name: 'tos_kit_call', arguments: {name: 'tos.act.manifest'}});
    assert.equal(JSON.parse(viaCall.result.content[0].text).asked, 'tos.act.manifest');
    const direct = await kit.request('tools/call', {name: 'tos_act_manifest', arguments: {}});
    assert.equal(JSON.parse(direct.result.content[0].text).tier, 'propose', 'act tools go through the bridge, not the page');
    const missing = await kit.request('tools/call', {name: 'tos_space_nothing', arguments: {}});
    assert.equal(missing.result.isError, true);

    const shot = await kit.request('tools/call', {name: 'tos_kit_screenshot', arguments: {path: join(videos, 'shot.png')}});
    // Two default-named pictures in the same second stay two files.
    const [a, b] = await Promise.all([1, 2].map(() => kit.request('tools/call', {name: 'tos_kit_screenshot', arguments: {}})));
    const named = r => r.result.content.find(c => c.type === 'text')?.text ?? '';
    assert.notEqual(named(a), named(b));
    assert.equal(shot.result.content[0].type, 'image');
    assert.ok(existsSync(join(videos, 'shot.png')));

    let ffmpeg = true; try { execFileSync('ffmpeg', ['-version'], {stdio: 'ignore'}); } catch { ffmpeg = false; }
    if (ffmpeg) {
      const started = JSON.parse((await kit.request('tools/call', {name: 'tos_kit_record_start', arguments: {fps: 20}})).result.content[0].text);
      assert.ok(started.recording.startsWith(videos));
      for (let i = 0; i < 5; i += 1) { await kit.request('tools/call', {name: 'tos_page_bump', arguments: {}}); await new Promise(r => setTimeout(r, 200)); }
      const stopped = JSON.parse((await kit.request('tools/call', {name: 'tos_kit_record_stop', arguments: {}})).result.content[0].text);
      assert.ok(stopped.frames >= 10, JSON.stringify(stopped));
      assert.ok(statSync(stopped.path).size > 1000);

      // The agent's thinking between calls is cut from the video by default.
      await kit.request('tools/call', {name: 'tos_kit_record_start', arguments: {fps: 20}});
      await kit.request('tools/call', {name: 'tos_page_bump', arguments: {}});
      await new Promise(r => setTimeout(r, 2500));
      await kit.request('tools/call', {name: 'tos_page_bump', arguments: {}});
      const cut = JSON.parse((await kit.request('tools/call', {name: 'tos_kit_record_stop', arguments: {}})).result.content[0].text);
      assert.ok(cut.idle_cut_seconds > 1 && cut.seconds < cut.wall_seconds - 1, JSON.stringify(cut));
    }

    const prompts = (await kit.request('prompts/list')).result.prompts.map(p => p.name);
    assert.ok(prompts.includes('tos-record-demo'));
    const closed = JSON.parse((await kit.request('tools/call', {name: 'tos_kit_close', arguments: {}})).result.content[0].text);
    assert.equal(closed.closed, true);
  } finally {
    await kit.close(); page.close(); bridge.close();
  }
});
