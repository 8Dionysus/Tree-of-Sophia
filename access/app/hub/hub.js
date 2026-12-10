// The hub: the Tree waking (each step of preparing the checkout is a part of the tree that grows), and two doors.
const $ = id => document.getElementById(id);
const steps = $('steps'), error = $('error'), lines = $('lines');
let current = null, wanted = null;

// A quiet sky, drawn once: the window costs nothing while it waits.
const sky = $('sky'), ctx = sky.getContext('2d');
function paint() {
  sky.width = innerWidth * devicePixelRatio; sky.height = innerHeight * devicePixelRatio;
  let seed = 7; const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0, n = Math.round(innerWidth * innerHeight / 5200); i < n; i++) {
    const gold = random() < .12, a = .2 + .6 * random();
    ctx.fillStyle = gold ? `rgba(216,180,106,${a})` : `rgba(232,225,210,${a * .8})`;
    ctx.beginPath(); ctx.arc(random() * sky.width, random() * sky.height, (random() * 1.1 + .25) * devicePixelRatio, 0, Math.PI * 2); ctx.fill();
  }
}
let resizing = 0;
addEventListener('resize', () => { clearTimeout(resizing); resizing = setTimeout(paint, 150); }); paint();

const GROWS = {packages: 'roots', rules: 'roots', site: 'trunk', bridge: 'trunk', live: 'crown'};
let sound = null, awake = null;
function wakeOnce(state) {
  const now = !!state.ready || ['packages', 'rules', 'site', 'bridge'].every(id => state.steps.find(s => s.id === id)?.state === 'done');
  if (awake === false && now) sound?.event('app.ready');
  awake = now;
}
function render(state) {
  current = state; wakeOnce(state);
  steps.replaceChildren(...state.steps.map(step => {
    const li = document.createElement('li'); li.className = 'step'; li.dataset.state = step.state;
    li.innerHTML = '<span class="step__title"><span class="step__mark"></span><span></span></span><span class="step__detail"></span>';
    li.querySelector('.step__title span:last-child').textContent = step.title;
    li.querySelector('.step__detail').textContent = step.detail || '—';
    return li;
  }));
  const grown = new Set(state.steps.filter(s => s.state === 'done').map(s => GROWS[s.id]).filter(Boolean));
  if (state.ready) grown.add('crown');
  document.body.dataset.grown = [...grown].join(' ');
  const prepared = ['packages', 'rules', 'site', 'bridge'].every(id => state.steps.find(s => s.id === id)?.state === 'done');
  $('waking-title').textContent = state.ready ? 'Древо проснулось' : prepared ? 'Древо готово — выберите дверь' : 'Древо просыпается';
  error.hidden = !state.error; error.textContent = state.error ? `Не получилось: ${state.error}` : '';
  lines.textContent = state.lines.join('\n'); lines.scrollTop = lines.scrollHeight;
  for (const door of document.querySelectorAll('.door')) door.setAttribute('aria-busy', String(wanted === door.dataset.mode && !state.ready && !state.error));
  if (wanted && state.ready && state.mode === wanted && state.url) {
    const learn = wanted === 'practice' ? '?learn=1' : '';
    wanted = null; location.href = state.url + learn;
  }
  if (state.error) wanted = null;
  showVersion(state.update);
}

// The version in use and the updater's word (TOS-D-0103), in one short line; the details (versions, the exact reason)
// are in the line's hint and in the updater's log.
const UPDATE_WORDS = {
  build: 'новая версия не собралась — работает прежняя',
  'no-updater': 'новая версия пропущена: в ней нет самообновления',
  conflict: 'новая версия ждёт: ваши правки расходятся с ней — работает прежняя',
  merge: 'новая версия ждёт: в ваших правках есть слияние — работает прежняя',
  'rollback-manual': 'вы вернулись на прежнюю версию',
  'rollback-auto': 'новая версия не запустилась — вернулись на прежнюю',
};
function showVersion(update) {
  const place = $('version'); place.hidden = !update; if (!update) return;
  const date = value => value ? new Date(value).toLocaleString('ru', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'}) : '';
  const parts = [update.since ? `версия от ${date(update.since)}` : 'версия'];
  const hint = [`версия ${update.version}`];
  if (update.staged) { parts.push('новая готова — откроется при следующем запуске'); hint.push(`новая ${update.staged}`); }
  else if (update.failed) { parts.push(UPDATE_WORDS[update.failed.kind] ?? UPDATE_WORDS.build); hint.push(`${update.failed.version}: ${update.failed.reason}`); }
  else if (update.checked_at) parts.push(`обновления проверены ${date(update.checked_at)}`);
  place.textContent = parts.join(' · ');
  place.title = hint.join('\n');
  place.classList.toggle('is-new', !!update.staged); place.classList.toggle('is-failed', !update.staged && !!update.failed && update.failed.kind !== 'rollback-manual');
}

new EventSource('/v1/events').onmessage = event => render(JSON.parse(event.data));

const post = (path, body = {}) => fetch(path, {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(body)});
// The sound language (TOS-D-0095): a door opened breathes, the Tree awake sounds once, any other button ticks. The
// person's sound (mode, volume) is the one the doors keep in learn.json.
sound = await (async () => {
  try {
    const [sm, contract, learn, deployment] = await Promise.all([import('/sound.mjs'), fetch('/sound.json').then(r => r.json()),
      fetch('/v1/learn').then(r => r.json()).catch(() => ({})), fetch('/deployment.json').then(r => r.json()).catch(() => ({}))]);
    const player = sm.createPlayer(contract, {settings: {...contract.defaults, ...(learn.sound ?? {})}, resumeMs: deployment.web?.sound_resume_ms,
      world: () => ({hidden: document.hidden, reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches})});
    for (const type of ['pointerdown', 'keydown']) addEventListener(type, () => player.unlock(), {capture: true, passive: true});
    addEventListener('click', event => { if (event.target.closest?.('button,a[href]') && !event.target.closest('.door')) player.event('touch'); }, {capture: true});
    return player;
  } catch { return null; }
})();
for (const door of document.querySelectorAll('.door')) door.addEventListener('click', () => {
  sound?.event('door.open');
  wanted = door.dataset.mode; localStorage.setItem('tos-app-last-door', wanted); post('/v1/open', {mode: wanted});
  if (current) render(current);
});

// The hub's chords (access/contracts/keymap.v1.json, scope «hub»): 1 and 2 open the doors, Enter the door used last.
addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
  const mode = {Digit1: 'practice', Digit2: 'work', Numpad1: 'practice', Numpad2: 'work'}[event.code]
    ?? (event.code === 'Enter' && !event.target.closest?.('button,a') ? localStorage.getItem('tos-app-last-door') ?? (level === 'expert' ? 'work' : 'practice') : null);
  if (!mode) return;
  event.preventDefault();
  document.querySelector(`.door[data-mode="${mode}"]`)?.click();
});

// The numbers of each door: what waits for a decision, what was accepted into its bonsai, the interface edits in force.
const plural = (n, one, few, many) => { const t = n % 10, h = n % 100; return `${n} ${t === 1 && h !== 11 ? one : t >= 2 && t <= 4 && (h < 12 || h > 14) ? few : many}`; };
async function numbers() {
  const doors = await fetch('/v1/doors').then(r => r.json()).catch(() => null);
  if (!doors) return;
  for (const [mode, door] of Object.entries(doors)) {
    const place = document.querySelector(`[data-numbers="${mode}"]`); if (!place) continue;
    if (!door.exists) { place.textContent = mode === 'practice' ? 'копия появится при первом входе' : ''; continue; }
    const parts = [];
    if (door.open !== null) parts.push(`<b class="${door.open ? 'is-hot' : ''}">${plural(door.open, 'ждёт решения', 'ждут решения', 'ждут решения')}</b>`);
    parts.push(plural(door.accepted, 'связь принята', 'связи приняты', 'связей принято'));
    if (door.edits !== null) parts.push(plural(door.edits, 'правка облика', 'правки облика', 'правок облика'));
    place.innerHTML = parts.join(' · ');
  }
}
addEventListener('focus', numbers);
$('reset').addEventListener('click', async () => { $('reset').textContent = 'Полигон чист'; await post('/v1/practice/reset'); localStorage.removeItem('tos-learn-progress'); });
$('details').addEventListener('click', () => { lines.hidden = !lines.hidden; });
$('quit').addEventListener('click', () => { post('/v1/quit'); document.body.innerHTML = '<p style="margin:auto;color:#a59d8c;font-style:italic">Древо уснуло. Окно можно закрыть.</p>'; setTimeout(() => window.close(), 600); });

// The path once walked stays walked, and the level follows it unless the person chose (F1 in the Tree): a novice is led
// to the practice ground first, an expert to their own Tree.
let level = 'novice';
fetch('/v1/learn').then(r => r.ok ? r.json() : null).then(progress => {
  level = progress?.level ?? (progress?.finished ? 'expert' : 'novice');
  document.body.dataset.level = level;
  const first = document.querySelector(`.door[data-mode="${localStorage.getItem('tos-app-last-door') ?? (level === 'expert' ? 'work' : 'practice')}"]`);
  first?.classList.add('is-first'); if (!new URLSearchParams(location.search).get('door')) first?.focus({preventScroll: true});
  if (!progress?.finished) return;
  const meta = $('learn-meta'); meta.textContent = `Путь пройден ${new Date(progress.finished).toLocaleDateString('ru')} · свиток всегда под рукой`; meta.classList.add('is-done');
}).catch(() => {});
void numbers();
// Opened with ?door=…: straight through.
const door = new URLSearchParams(location.search).get('door');
if (door) document.querySelector(`.door[data-mode="${door}"]`)?.click();
