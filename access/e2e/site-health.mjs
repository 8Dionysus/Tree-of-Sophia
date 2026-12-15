// Uses an empty browser profile and the same Playwright install as test_webmcp.mjs.
// Only log synthetic route names, public build assets and transport facts.
import {createRequire} from 'node:module';
import {join} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require(process.env.TOS_E2E_NODE_MODULES ? join(process.env.TOS_E2E_NODE_MODULES, 'playwright') : 'playwright');
const origin = process.argv.includes('--local') ? 'http://127.0.0.1:8877' : 'https://treeofsophia.com';
const browser = await chromium.launch({headless:true, executablePath:process.env.TOS_E2E_CHROMIUM});
try {
  const context = await browser.newContext({locale:'ru-RU', reducedMotion:'reduce'});
  const page = await context.newPage();
  page.setDefaultTimeout(45000); // Match the public entry's stalled state.
  let check, failed = false;
  function record(fields) { console.log(JSON.stringify({check, ...fields})); }
  function target(request) {
    const url = new URL(request.url());
    if (url.origin !== origin) return null;
    if (request.isNavigationRequest()) return 'document';
    return url.pathname.match(/^\/__research\/assets\/([\w-]+\.(?:js|wasm|css))$/)?.[1] ?? null;
  }
  page.on('requestfailed', request => {
    const asset = target(request);
    if (asset) record({asset, network:request.failure()?.errorText.match(/net::ERR_[A-Z_]+/)?.[0] ?? 'failed'});
  });
  page.on('response', response => {
    const asset = target(response.request());
    if (!asset) return;
    const type = response.headers()['content-type']?.split(';')[0] ?? '';
    if (response.status() >= 400 || (asset.endsWith('.js') && !/(?:java|ecma)script/i.test(type))) {
      record({asset, status:response.status(), mime:/^[a-z]+\/[a-z.+-]+$/.test(type) ? type : 'unknown', worker:response.fromServiceWorker()});
    }
  });
  page.on('pageerror', error => { failed = true; record({error:error.name, stage:'script'}); });
  await page.addInitScript(() => {
    // Sample each rendered frame, including flashes before the final ready state.
    window.__entryProbe = {fallback:false, problem:false, retries:0};
    document.addEventListener('tos-entry-data', event => {
      if (event.detail.stage === 'data-retry') window.__entryProbe.retries++;
    });
    function sample() {
      const probe = window.__entryProbe;
      probe.fallback ||= !!document.querySelector('[data-public-entry-fallback]')?.getClientRects().length;
      probe.problem ||= !!document.querySelector('.entry-load-error')?.getClientRects().length;
      requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  });
  async function ready(stand) {
    await page.waitForFunction(id => {
      if (document.querySelector('.entry-load-error')?.getClientRects().length) return true;
      if (document.documentElement.dataset.ready !== 'true') return false;
      if (!id) return window.tosWorld?.settled() && document.querySelector('.world-link');
      const tree = document.querySelector('#tree[data-ready="true"]');
      return window.tosPublicResearch && tree?.dataset.profile === id &&
        document.querySelector('.tos-cosmos')?.dataset.state === 'off' && document.querySelector('.pr-wordmark');
    }, stand);
    const probe = await page.evaluate(() => ({...window.__entryProbe,
      problem:window.__entryProbe.problem || !!document.querySelector('.entry-load-error'),
      incident:document.querySelector('.problem-code')?.textContent?.match(/^#[0-9a-f]{12}$/)?.[0]}));
    if (probe.fallback || probe.problem) {
      record(probe);
      throw new Error('entry');
    }
    if (probe.retries) record({retries:probe.retries});
  }
  async function visit(path) {
    const response = await page.goto(origin + path,{waitUntil:'domcontentloaded'});
    if (response?.status() !== 200 || response.url() !== origin + path) throw new Error('document');
  }
  async function run(name, action) {
    check = name;
    const started = Date.now();
    try {
      await action();
      record({ok:true, ms:Date.now()-started});
    } catch (error) {
      failed = true;
      record({ok:false, ms:Date.now()-started, reason:error.message.match(/net::ERR_[A-Z_]+/)?.[0] ??
        (['document','entry','focus','diagnostics'].includes(error.message) ? error.message : error.name)});
    }
  }
  async function home() {
    await visit('/?lang=ru');
    await ready(null);
  }
  await run('home',home);
  // Only a manual smoke test writes a clearly labelled test event.
  if (process.argv.includes('--probe-log')) await run('diagnostics', async () => {
    const [response] = await Promise.all([
      page.waitForResponse(origin + '/__diagnostics/entry'),
      page.evaluate(() => document.dispatchEvent(new Event('tos-entry-probe')))
    ]);
    const event = JSON.parse(await response.request().headerValue('x-tos-entry'));
    if (event.stage !== 'probe' || !/^[0-9a-f]{12}$/.test(event.id) || response.status() !== 204) throw new Error('diagnostics');
    record({id:event.id, status:response.status()});
  });
  const stands = await page.locator('.world-link[data-stand]').evaluateAll(links=>links.map(link=>link.dataset.stand));
  const expected = ['zarathustra','antiquity','aesthetics','population'];
  if (!expected.every(id=>stands.includes(id))) { failed = true; record({ok:false,reason:'stands'}); }
  for (const id of new Set([...expected, ...stands.filter(id=>/^[a-z][a-z0-9-]*$/.test(id))])) {
    await run(id, async () => {
      if (new URL(page.url()).pathname !== '/') await home();
      await page.locator('.world-link[data-stand="' + id + '"] .world-name').click();
      await page.waitForURL(url=>url.origin === origin && url.pathname === '/' + id + '/' && url.searchParams.get('lang') === 'ru');
      await ready(id);
      await page.locator('.pr-wordmark').click();
      await page.waitForURL(url=>url.origin === origin && url.pathname === '/' && url.searchParams.get('from') === id);
      await ready(null);
      if (await page.evaluate(async()=> (await window.tosWorld.look()).focused) !== id) throw new Error('focus');
    });
  }
  await run('library',async()=>{
    await visit('/read/ru/');
    await page.locator('main a[href^="/read/ru/"]').first().waitFor({state:'visible'});
  });
  if (failed) process.exitCode = 1;
} finally { await browser.close(); }
