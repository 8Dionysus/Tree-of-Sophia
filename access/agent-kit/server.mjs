#!/usr/bin/env node
// The ToS agent kit (TOS-D-0094): one MCP server that gives any local agent (Claude Code, Codex, any MCP client)
// everything the Tree offers an agent, in the form the agent already speaks.
//
//   node access/agent-kit/server.mjs            MCP over stdio
//   node access/agent-kit/server.mjs --check    open the running stand, list what the agent gets, close (no MCP)
//
// Three sources, none listed by hand:
//   page    — every tool the open stand registers in document.modelContext (tos.page.*, tos.bonsai.*, tos.space.*,
//             tos.keys.*, the operator mode …), mirrored one to one as tos_page_…, tos_space_… ;
//   bridge  — the act journal of the running bridge (tos.act.*), relayed as tos_act_… ;
//   kit     — what a page cannot do for itself: open a stand in its own window, record it, take a picture, read the
//             contracts, read the playbooks.
// The canon changes only by the person's «Принять»; the kit adds no way around it.
import {fileURLToPath} from 'node:url';
import {dirname, join, resolve} from 'node:path';
import {mkdirSync, writeFileSync} from 'node:fs';
import {serve, text, wireName} from './lib/mcp.mjs';
import {createWindow} from './lib/browser.mjs';
import {createRecorder, freshName, videosDir} from './lib/record.mjs';
import {capabilities, playbooks} from './lib/capabilities.mjs';
import {DOORS, STANDS, findDoor, standUrl} from './lib/targets.mjs';
import {agentKitProfile} from './lib/profile.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(process.env.TOS_KIT_REPO ?? join(here, '..', '..'));
const PLAYBOOKS = join(here, 'playbooks');
const log = message => process.stderr.write(`tos-kit: ${message}\n`);

let mcp = null;
const limits = agentKitProfile(repo);
const window = createWindow({repo, log, limits, onChange: () => mcp?.notifyToolsChanged()});
const recorder = createRecorder({log, limits});
let door = null;

// ---------------------------------------------------------------- the bridge's act journal

let bridgeTools = [], bridgeChecked = 0;
async function bridgeUrl() {
  if (process.env.TOS_KIT_BRIDGE) return process.env.TOS_KIT_BRIDGE;
  if (door?.bridge) return door.bridge;
  for (const spec of Object.values(DOORS)) {
    const url = `http://127.0.0.1:${spec.bridge}`;
    if (await rpc(url, 'ping', {}, 400).then(() => true, () => false)) return url;
  }
  return null;
}
async function rpc(url, method, params, timeout = 20000) {
  const response = await fetch(`${url}/mcp`, {method: 'POST', signal: AbortSignal.timeout(timeout),
    headers: {'content-type': 'application/json', accept: 'application/json, text/event-stream'},
    body: JSON.stringify({jsonrpc: '2.0', id: 1, method, params})});
  const answer = await response.json();
  if (answer.error) throw new Error(answer.error.message);
  return answer.result;
}
async function refreshBridge(force = false) {
  if (!force && Date.now() - bridgeChecked < 5000) return bridgeTools;
  bridgeChecked = Date.now();
  const url = await bridgeUrl();
  bridgeTools = url ? await rpc(url, 'tools/list', {}, 2000).then(r => r.tools.map(t => ({...t, url})), () => []) : [];
  return bridgeTools;
}

// ---------------------------------------------------------------- the kit's own tools

const object = (properties = {}, required = []) => ({type: 'object', properties, ...(required.length ? {required} : {}), additionalProperties: false});
const read = {readOnlyHint: true};
const KIT = [
  {name: 'tos_kit_open', annotations: {readOnlyHint: false},
    description: `Open a stand of the Tree in the agent's own Chromium window (visible on the desktop when there is one) and mirror every tool the page registers. Door: the running one (work = «Ваше Древо» :8743, practice = «Полигон» :8745) unless named; or pass url. operator: off | soft (the hand tidies what covers its target before each move) | full (a clean frame: only what matters for a recording). Call again to go to another stand; the window stays.`,
    inputSchema: object({stand: {type: 'string', enum: STANDS}, door: {type: 'string', enum: Object.keys(DOORS)}, url: {type: 'string'}, operator: {type: 'string', enum: ['off', 'soft', 'full']},
      focus: {type: 'string', description: 'an item id to open first'}, width: {type: 'integer', minimum: limits.window_min_width_px, maximum: limits.window_max_width_px}, height: {type: 'integer', minimum: limits.window_min_height_px, maximum: limits.window_max_height_px}, headless: {type: 'boolean'}})},
  {name: 'tos_kit_status', annotations: read, description: 'What is open now: the door, the page, how many page and bridge tools there are, whether a recording runs.', inputSchema: object()},
  {name: 'tos_kit_call', annotations: {readOnlyHint: false},
    description: 'Call any page or bridge tool by its Tree name (tos.space.look, tos.act.manifest …). For a client that does not refresh its tool list when the page adds tools; otherwise call the mirrored tool directly.',
    inputSchema: object({name: {type: 'string'}, arguments: {type: 'object'}}, ['name'])},
  {name: 'tos_kit_screenshot', annotations: read, description: 'A picture of the agent window as the person sees it; saved as PNG and returned as an image.',
    inputSchema: object({path: {type: 'string'}, full_page: {type: 'boolean'}})},
  {name: 'tos_kit_record_start', annotations: {readOnlyHint: false},
    description: `Start recording the agent window to a video (H.264 MP4 where ffmpeg has it; default folder ${videosDir()}). For a clean recording open the stand with operator: full first. idle: cut (default) leaves out the time the agent spends thinking between tool calls, so the video holds only the gestures and their settling; keep records real time.`,
    inputSchema: object({path: {type: 'string'}, fps: {type: 'integer', minimum: limits.record_min_fps, maximum: limits.record_max_fps, default: limits.record_default_fps}, idle: {type: 'string', enum: ['cut', 'keep']}})},
  {name: 'tos_kit_record_stop', annotations: {readOnlyHint: false}, description: 'Stop the recording and return its file, length and frame count.', inputSchema: object()},
  {name: 'tos_kit_capabilities', annotations: read,
    description: 'What the Tree offers an agent, read from its contracts now: keys (keymap), page commands, act kinds and categories, agent roles, canon forms (what a proposal must fill), interface edits with rollback. Pass section to read one.',
    inputSchema: object({section: {type: 'string', enum: ['keys', 'page_commands', 'acts', 'agent_roles', 'canon_forms', 'interface_edits']}})},
  {name: 'tos_kit_playbook', annotations: read, description: 'The kit\'s playbooks (how to record a demo, propose a link by its canon form, edit the look with a way back, move in the space). Without name: the list.',
    inputSchema: object({name: {type: 'string'}})},
  {name: 'tos_kit_close', annotations: {readOnlyHint: false}, description: 'Close the agent window (a running recording is finished first).', inputSchema: object()},
];

// The act journal belongs to the bridge: there the person's pause, read-only tier and pacing hold for agents
// (agent_append). The page's own tos.act.* would write through /__bridge/v1/acts past those controls, so the kit
// never mirrors or calls them; without a running bridge an agent cannot append at all.
const viaBridgeOnly = name => name.startsWith('tos.act.');

async function pageTools() { return (await window.tools().catch(() => [])).filter(t => !viaBridgeOnly(t.name)); }

async function listTools() {
  const [page, bridge] = await Promise.all([pageTools(), refreshBridge()]);
  const seen = new Set(KIT.map(t => t.name));
  const mirror = (tool, source) => {
    const name = wireName(tool.name);
    if (seen.has(name)) return null;
    seen.add(name);
    return {name, title: tool.title ?? tool.name, description: `[${source}: ${tool.name}] ${tool.description ?? ''}`.slice(0, 4000),
      inputSchema: tool.inputSchema ?? object(), ...(tool.annotations ? {annotations: tool.annotations} : {})};
  };
  return [...KIT, ...page.map(t => mirror(t, 'page')), ...bridge.map(t => mirror(t, 'bridge'))].filter(Boolean);
}

const asContent = value => (value && Array.isArray(value.content)) ? value : text(value);

async function callTree(name, input) {
  const page = await pageTools();
  if (page.some(t => t.name === name)) return asContent(await window.call(name, input));
  const bridge = await refreshBridge(true);
  const tool = bridge.find(t => t.name === name);
  if (tool) return rpc(tool.url, 'tools/call', {name, arguments: input});
  if (viaBridgeOnly(name)) throw new Error(`${name} идёт только через мост (там действуют пауза, уровень и темп агентов). Мост не отвечает: запустите приложение «Древо Софии» или \`tos bridge\`.`);
  throw new Error(`Нет инструмента ${name}. Страница: ${page.map(t => t.name).join(', ') || 'закрыта'}; мост: ${bridge.map(t => t.name).join(', ') || 'не запущен'}.`);
}

async function status() {
  const bridge = await refreshBridge(true);
  return {door, window: await window.status(), bridge: bridge.length ? {url: bridge[0].url, tools: bridge.map(t => t.name)} : null,
    recording: recorder.active(), repo};
}

async function callTool(wire, input) {
  switch (wire) {
    case 'tos_kit_open': {
      let url = input.url;
      if (!url) {
        door = await findDoor(input.door);
        if (!door) throw new Error('Ни одна дверь не отвечает. Откройте приложение «Древо Софии» (или `tos-app --no-window`) либо передайте url живого стенда.');
        url = standUrl(door.base, input);
      } else door = {door: 'custom', base: new URL(url).origin, bridge: process.env.TOS_KIT_BRIDGE ?? null};
      const opened = await window.open({url, width: input.width, height: input.height, headless: input.headless});
      const tools = await pageTools();
      let operator = null;
      if (input.operator && tools.some(t => t.name === 'tos.space.operator'))
        operator = JSON.parse((await window.call('tos.space.operator', {mode: input.operator})).content?.[0]?.text ?? 'null');
      mcp?.notifyToolsChanged();
      await refreshBridge(true);
      return text({...opened, door, operator: operator ?? (input.operator ? {asked: input.operator, note: 'страница пока не знает tos.space.operator; режим передан в адресе'} : null),
        page_tools: tools.map(t => t.name), bridge_tools: bridgeTools.map(t => t.name)});
    }
    case 'tos_kit_status': return text(await status());
    case 'tos_kit_call': return callTree(input.name, input.arguments ?? {});
    case 'tos_kit_screenshot': {
      const page = window.page();
      if (!page) throw new Error('Окно стенда закрыто: сначала tos_kit_open.');
      const png = await page.screenshot({fullPage: Boolean(input.full_page)});
      const path = input.path ?? freshName(join(videosDir(), 'снимки'), 'tos', 'png');
      mkdirSync(dirname(path), {recursive: true});
      writeFileSync(path, png);
      return {content: [{type: 'image', data: png.toString('base64'), mimeType: 'image/png'}, {type: 'text', text: JSON.stringify({path})}]};
    }
    case 'tos_kit_record_start': {
      const page = window.page();
      if (!page) throw new Error('Окно стенда закрыто: сначала tos_kit_open.');
      const stand = /\/(\w+)\/?(\?|$)/.exec(new URL(page.url()).pathname)?.[1] ?? 'tos';
      return text(await recorder.start(page, {path: input.path, fps: input.fps, idle: input.idle, name: `tos-${stand}`}));
    }
    case 'tos_kit_record_stop': return text(await recorder.stop());
    case 'tos_kit_capabilities': {
      const all = capabilities(repo);
      return text(input.section ? (all[input.section] ?? {absent: input.section, note: 'этого контракта в чекауте пока нет'}) : all);
    }
    case 'tos_kit_playbook': {
      const all = playbooks(PLAYBOOKS);
      if (!input.name) return text(all.map(({name, description}) => ({name, description})));
      const one = all.find(p => p.name === input.name);
      if (!one) throw new Error(`Нет плейбука ${input.name}: ${all.map(p => p.name).join(', ')}`);
      return text(one.body);
    }
    case 'tos_kit_close': {
      // The window goes even when the recording fails to finish; the failure is still reported.
      let finished = null, failed = null;
      await recorder.settled();
      try { finished = recorder.active() ? await recorder.stop() : null; } catch (error) { failed = error.message; }
      await window.close();
      door = null;
      mcp?.notifyToolsChanged();
      return text({closed: true, recording: finished, ...(failed ? {recording_error: failed} : {})});
    }
  }
  // A mirrored tool: find its Tree name by the wire name.
  const page = await pageTools();
  const named = page.find(t => wireName(t.name) === wire) ?? (await refreshBridge()).find(t => wireName(t.name) === wire);
  if (!named) throw new Error(`Нет инструмента ${wire}: возможно, стенд закрыт или ушёл на другую страницу (tos_kit_status).`);
  return callTree(named.name, input);
}

const INSTRUCTIONS = `Набор агента Древа Софии (ToS). Начните с tos_kit_open (стенд antiquity по умолчанию; operator: "full" для чистого кадра записи). После этого появятся инструменты самой страницы: tos_page_* (выбор, поиск, чтение мест), tos_bonsai_* (исследование, линзы, маршруты), tos_space_* (видеть небо и двигать его рукой агента, клавиши, операторский режим), tos_keys_* — и журнал моста tos_act_* (начните с tos_act_manifest). Если ваш клиент не обновляет список, зовите любой из них через tos_kit_call по имени с точками. Плейбуки: tos_kit_playbook. Агент предлагает; данные Древа меняет только «Принять» человека.`;

if (process.argv.includes('--check')) {
  const stand = process.argv[process.argv.indexOf('--check') + 1];
  try {
    const opened = JSON.parse((await callTool('tos_kit_open', {stand: STANDS.includes(stand) ? stand : 'antiquity', headless: true})).content[0].text);
    const tools = await listTools();
    console.log(JSON.stringify({url: opened.url, door: opened.door, tools: tools.length, page: opened.page_tools.length, bridge: opened.bridge_tools.length,
      playbooks: playbooks(PLAYBOOKS).map(p => p.name), page_errors: opened.page_errors, names: tools.map(t => t.name)}, null, 2));
  } finally { await window.close(); }
  process.exit(0);
}

mcp = serve({
  info: {name: 'tos', title: 'Древо Софии — набор агента', version: '1.0.0'},
  instructions: INSTRUCTIONS,
  listTools,
  callTool: async (name, input) => { recorder.activity.start(); try { return await callTool(name, input); } finally { recorder.activity.end(); } },
  listPrompts: async () => playbooks(PLAYBOOKS).map(({name, description}) => ({name, description})),
  getPrompt: async name => {
    const one = playbooks(PLAYBOOKS).find(p => p.name === name);
    if (!one) throw new Error(`Нет плейбука ${name}`);
    return {description: one.description, messages: [{role: 'user', content: {type: 'text', text: one.body}}]};
  },
}, {log});

const shutdown = async () => { await recorder.settled(); if (recorder.active()) await recorder.stop().catch(() => {}); await window.close(); process.exit(0); };
process.stdin.on('end', shutdown);
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
