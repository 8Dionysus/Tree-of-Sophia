// The agent's own window on a stand. The page registers its tools in document.modelContext (WebMCP); a browser
// without WebMCP gets a small shim before the page runs, which keeps what the page registers and lets the kit call it.
// So every tool a page offers — tos.page.*, tos.bonsai.*, tos.space.*, tos.keys.*, and whatever is added later —
// reaches a command-line agent with no list kept by hand.
import {createRequire} from 'node:module';
import {existsSync, readdirSync} from 'node:fs';
import {homedir} from 'node:os';
import {join} from 'node:path';

/** Runs in the page before its own scripts. Keeps a native modelContext working if the browser has one. */
export function webMcpShim() {
  const tools = new Map();
  let version = 0;
  const native = document.modelContext;
  const changed = () => { version += 1; try { globalThis.__tosKitChanged?.(version); } catch {} };
  const context = {
    async registerTool(tool, options = {}) {
      tools.set(tool.name, tool);
      options.signal?.addEventListener('abort', () => { if (tools.get(tool.name) === tool) { tools.delete(tool.name); changed(); } }, {once: true});
      changed();
      if (native?.registerTool) try { await native.registerTool(tool, options); } catch {}
    },
    unregisterTool(name) { if (tools.delete(name)) changed(); native?.unregisterTool?.(name); },
  };
  Object.defineProperty(document, 'modelContext', {value: context, configurable: true});
  globalThis.__tosKit = {
    version: () => version,
    list: () => [...tools.values()].map(({name, title, description, inputSchema, annotations}) => ({name, title, description, inputSchema, annotations})),
    async call(name, input) {
      const tool = tools.get(name);
      if (!tool) return {missing: name, known: [...tools.keys()]};
      const controller = new AbortController();
      const result = await tool.execute(input ?? {}, {signal: controller.signal});
      return {result: JSON.parse(JSON.stringify(result ?? null))};
    },
  };
}

function candidates(repo) {
  const out = [];
  if (process.env.TOS_KIT_PLAYWRIGHT) out.push(process.env.TOS_KIT_PLAYWRIGHT);
  for (const base of [depsDir(), join(repo, 'access', 'web'), repo, process.cwd()])
    for (const name of ['playwright-core', 'playwright']) out.push({base, name});
  const npx = join(homedir(), '.npm', '_npx');
  if (existsSync(npx)) for (const dir of readdirSync(npx))
    for (const name of ['playwright-core', 'playwright']) {
      const path = join(npx, dir, 'node_modules', name);
      if (existsSync(join(path, 'package.json'))) out.push(path);
    }
  return out;
}

/** Where install.sh puts playwright-core when nothing else has it (outside the checkout, shared by every worktree). */
export const depsDir = () => process.env.TOS_KIT_DEPS ?? join(process.env.XDG_DATA_HOME ?? join(homedir(), '.local', 'share'), 'tos', 'agent-kit');
export const PLAYWRIGHT_CORE = 'playwright-core@1.63';

/** Playwright from the kit's own folder (install.sh), an explicit path, the site's packages or the npx cache. */
export async function loadPlaywright(repo) {
  const tried = [];
  for (const candidate of candidates(repo)) {
    try {
      const require = createRequire(typeof candidate === 'string' ? join(candidate, 'package.json') : join(candidate.base, 'package.json'));
      const module = require(typeof candidate === 'string' ? candidate : candidate.name);
      if (module?.chromium) return module;
    } catch (error) { tried.push(typeof candidate === 'string' ? candidate : `${candidate.base}:${candidate.name}`); }
  }
  throw new Error(`Playwright не найден. Запустите access/agent-kit/install.sh (поставит ${PLAYWRIGHT_CORE} в ${depsDir()}) или укажите TOS_KIT_PLAYWRIGHT. Пробовал: ${tried.slice(0, 6).join(', ')}`);
}

const SYSTEM_CHROMIUM = ['/usr/lib64/chromium-browser/chromium-browser', '/usr/bin/chromium-browser', '/usr/bin/chromium',
  '/usr/bin/google-chrome-stable', '/usr/bin/google-chrome', '/opt/pw-browsers/chromium'];

export function chromiumPath(playwright) {
  if (process.env.TOS_KIT_CHROMIUM) return process.env.TOS_KIT_CHROMIUM;
  try { const path = playwright.chromium.executablePath(); if (path && existsSync(path)) return path; } catch {}
  return SYSTEM_CHROMIUM.find(path => existsSync(path)) ?? null;
}

export const hasScreen = () => Boolean(process.env.DISPLAY || process.env.WAYLAND_DISPLAY);

/** One window, one page; reopened on demand. onChange fires when the page's tools change. */
export function createWindow({repo, limits = null, onChange = () => {}, log = () => {}}) {
  let browser = null, context = null, page = null, last = null;
  const errors = [];
  // Opening and closing go one at a time: requests arrive concurrently over stdio, and two launches at once would
  // leave a browser that no reference (and no close) reaches.
  let queue = Promise.resolve();
  const serial = fn => { const run = queue.then(fn); queue = run.catch(() => {}); return run; };
  const open = options => serial(() => openNow(options));
  const close = () => serial(closeNow);

  // The preferred 1600×1000 window, kept inside the selected profile when the caller names no size.
  const fit = (value, min, max) => Math.min(Math.max(value, min), max);
  async function openNow({url, width = limits ? fit(1600, limits.window_min_width_px, limits.window_max_width_px) : 1600,
    height = limits ? fit(1000, limits.window_min_height_px, limits.window_max_height_px) : 1000, headless}) {
    if (limits) for (const [name, value, min, max] of [['width', width, limits.window_min_width_px, limits.window_max_width_px],
      ['height', height, limits.window_min_height_px, limits.window_max_height_px]])
      if (!Number.isInteger(value) || value < min || value > max) throw new Error(`${name} ${value}: профиль развёртывания допускает ${min}–${max} px`);
    const playwright = await loadPlaywright(repo);
    const executablePath = chromiumPath(playwright);
    const head = headless ?? (process.env.TOS_KIT_HEADLESS ? process.env.TOS_KIT_HEADLESS !== '0' : !hasScreen());
    if (!browser || !browser.isConnected()) {
      browser = await playwright.chromium.launch({headless: head, ...(executablePath ? {executablePath} : {}),
        args: [`--window-size=${width},${height}`, '--class=tos-agent', '--no-first-run', '--no-default-browser-check', '--disable-infobars',
          // The sky is drawn by WebGL; without these Chromium on Linux often falls back to software drawing.
          '--ignore-gpu-blocklist', '--enable-gpu-rasterization']});
      browser.on('disconnected', () => { browser = context = page = null; onChange(); });
      context = null;
    }
    if (!context) {
      context = await browser.newContext({viewport: head ? {width, height} : null, deviceScaleFactor: head ? 1 : undefined, locale: 'ru-RU'});
      await context.exposeBinding('__tosKitChanged', () => onChange());
      await context.addInitScript(webMcpShim);
    }
    // A page the person closed while the browser stays open is made again in the same context.
    if (!page) {
      page = await context.newPage();
      page.on('close', () => { page = null; onChange(); });
      page.on('pageerror', error => { errors.push(error.message); log(`page: ${error.message}`); });
      page.on('console', message => { if (message.type() === 'error') { errors.push(message.text().slice(0, 500)); if (errors.length > 50) errors.shift(); } });
    }
    await page.goto(url, {waitUntil: 'domcontentloaded', timeout: 60000});
    last = {url, width, height, headless: head};
    await waitForTools(Number(process.env.TOS_KIT_WAIT_MS ?? limits?.page_tools_wait_ms ?? 60000));
    return status();
  }

  async function waitForTools(timeout) {
    const until = Date.now() + timeout;
    let count = -1, stableSince = Date.now();
    while (Date.now() < until) {
      const now = await tools().then(list => list.length, () => 0);
      if (now !== count) { count = now; stableSince = Date.now(); }
      else if (count > 0 && Date.now() - stableSince > 800) return count;
      await new Promise(resolve => setTimeout(resolve, 150));
    }
    return count;
  }

  async function tools() {
    if (!page) return [];
    return page.evaluate(() => globalThis.__tosKit?.list() ?? []);
  }

  async function call(name, input) {
    if (!page) throw new Error('Окно стенда закрыто: сначала tos_kit_open.');
    const answer = await page.evaluate(([name, input]) => globalThis.__tosKit.call(name, input), [name, input]);
    if (answer.missing) throw new Error(`Страница не знает ${answer.missing}. Сейчас у неё: ${answer.known.join(', ')}`);
    return answer.result;
  }

  async function status() {
    return {open: Boolean(page), url: page?.url() ?? null, title: page ? await page.title().catch(() => null) : null,
      headless: last?.headless ?? null, page_tools: (await tools().catch(() => [])).length, page_errors: errors.slice(-5)};
  }

  async function closeNow() { await browser?.close().catch(() => {}); browser = context = page = null; }

  return {open, tools, call, status, close, page: () => page};
}
