// This deferred script runs before the application. Listen only to its entry, never to unrelated scripts.
(function () {
  const entry = document.querySelector('script[data-entry-main]');
  const notice = document.getElementById('entry-problem');
  if (!entry || !notice) return;
  const reload = () => location.reload();
  // One code per failed navigation. No visitor identifier or stored browsing history.
  let incident;
  const sent = new Set();
  function report(stage, source, error) {
    try {
      const module = error?.message?.match?.(/dynamically imported module:\s*(https?:\/\/\S+)$/i)?.[1];
      const url = (source || module) && new URL(module || source, location.href);
      const asset = url && url.origin === location.origin
        ? url.pathname.match(/^\/__research\/assets\/([\w-]{1,80}-[\w-]{8,16}\.js)$/)?.[1] || '' : '';
      const key = stage + '/' + asset;
      if (sent.has(key)) return;
      sent.add(key);
      incident ??= crypto.randomUUID().replaceAll('-', '').slice(0, 12);
      const timing = asset && performance.getEntriesByName(url.href, 'resource').at(-1);
      const type = timing?.contentType;
      const record = {
        id: incident, stage, stand: location.pathname.match(/^\/(zarathustra|antiquity|aesthetics|population)\/?$/)?.[1] || 'home',
        entry: new URL(entry.src).pathname.split('/').pop(), asset,
        error: !error ? 'none' : ['TypeError','SyntaxError','RangeError','ReferenceError','AbortError'].includes(error.name) ? error.name : 'Error',
        status: timing?.responseStatus || 0,
        mime: !type ? 'unknown' : type === 'text/html' ? 'html' : /(?:java|ecma)script/i.test(type) ? 'javascript' : 'other',
        ms: Math.round(performance.now()), online: navigator.onLine, controlled: !!navigator.serviceWorker?.controller
      };
      console.warn('tos.entry', record);
      const send = () => fetch('/__diagnostics/entry', {
        method: 'POST', mode: 'same-origin', credentials: 'omit', referrerPolicy: 'origin',
        keepalive: true, headers: {'X-ToS-Entry': JSON.stringify(record)}
      });
      const reconnect = () => window.addEventListener('online', () => send().catch(() => {}), {once:true});
      if (record.online) send().catch(reconnect);
      else reconnect();
    } catch { /* Reporting must never interrupt startup or recovery. */ }
  }
  function showCode(panel) {
    if (!incident) return;
    const code = document.createElement('small');
    code.className = 'problem-code';
    code.textContent = '#' + incident;
    panel.querySelector('.problem-actions')?.after(code);
  }
  document.addEventListener('tos-entry-probe', () => report('probe', entry.src), {once:true});
  document.addEventListener('tos-entry-data', ({detail}) => {
    if (!notice.isConnected || document.documentElement.dataset.ready === 'true') return;
    if (['data-retry','data-recovered','data-failed'].includes(detail?.stage)) report(detail.stage, detail.source, detail.error);
  });
  document.querySelector('[data-entry-retry]')?.addEventListener('click', event => {
    event.preventDefault();
    reload();
  });
  // A request may finish after the sky's deadline. Leave the live root in place for that case.
  setTimeout(() => {
    if (!notice.isConnected || document.documentElement.dataset.ready === 'true') return;
    const panel = notice.content.querySelector('main').cloneNode(true);
    report('stalled', entry.src);
    showCode(panel);
    panel.dataset.stalled = '';
    panel.querySelector('button').addEventListener('click', reload);
    document.querySelector('.entry-wait')?.remove();
    document.body.append(panel);
    panel.focus({preventScroll: true});
  }, 45000);
  function showProblem(stage, error) {
    if (!notice.isConnected) return;
    report(stage, stage === 'reader' ? null : entry.src, error);
    window.tosCosmos?.reset();
    const main = notice.content.querySelector('main');
    showCode(main);
    main.querySelector('button').addEventListener('click', reload);
    document.title = main.querySelector('h1').textContent + ' · ' + main.querySelector('.problem-brand').textContent;
    document.body.replaceChildren(notice.content);
    main.focus({preventScroll: true});
  }
  entry.addEventListener('error', () => showProblem('entry-fetch'), {once: true});
  // A fetched module can still fail to evaluate. Observe its existing module record, without retrying a failed fetch.
  entry.addEventListener('load', function () { import(entry.src).catch(error => showProblem('entry-eval', error)); }, {once: true});
  document.addEventListener('tos-entry-failed', function (event) {
    event.preventDefault();
    showProblem('reader', event.detail?.error);
  }, {once: true});
})();
