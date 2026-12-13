// This deferred script runs before the application. Listen only to its entry, never to unrelated scripts.
(function () {
  const entry = document.querySelector('script[data-entry-main]');
  const notice = document.getElementById('entry-problem');
  if (!entry || !notice) return;
  const reload = () => location.reload();
  document.querySelector('[data-entry-retry]')?.addEventListener('click', event => {
    event.preventDefault();
    reload();
  });
  // A request may finish after the sky's deadline. Leave the live root in place for that case.
  setTimeout(() => {
    if (!notice.isConnected || document.documentElement.dataset.ready === 'true') return;
    const panel = notice.content.querySelector('main').cloneNode(true);
    panel.dataset.stalled = '';
    panel.querySelector('button').addEventListener('click', reload);
    document.querySelector('.entry-wait')?.remove();
    document.body.append(panel);
    panel.focus({preventScroll: true});
  }, 45000);
  function showProblem() {
    if (!notice.isConnected) return;
    window.tosCosmos?.reset();
    const main = notice.content.querySelector('main');
    main.querySelector('button').addEventListener('click', reload);
    document.title = main.querySelector('h1').textContent + ' · ' + main.querySelector('.problem-brand').textContent;
    document.body.replaceChildren(notice.content);
    main.focus({preventScroll: true});
  }
  entry.addEventListener('error', showProblem, {once: true});
  // A fetched module can still fail to evaluate. Observe its existing module record, without retrying a failed fetch.
  entry.addEventListener('load', function () { import(entry.src).catch(showProblem); }, {once: true});
  document.addEventListener('tos-entry-failed', function (event) {
    event.preventDefault();
    showProblem();
  }, {once: true});
})();
