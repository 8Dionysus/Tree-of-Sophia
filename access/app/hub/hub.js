// The hub: the Tree waking (each step of preparing the checkout is a part of the tree that grows), and two doors.
const $ = id => document.getElementById(id);
const steps = $('steps'), error = $('error'), lines = $('lines');
let current = null, wanted = null;

// A quiet sky: stars that breathe, slower than reading.
const sky = $('sky'), ctx = sky.getContext('2d');
let stars = [];
function size() {
  sky.width = innerWidth * devicePixelRatio; sky.height = innerHeight * devicePixelRatio;
  stars = Array.from({length: Math.round(innerWidth * innerHeight / 5200)}, () => ({x: Math.random() * sky.width, y: Math.random() * sky.height,
    r: (Math.random() * 1.1 + .25) * devicePixelRatio, p: Math.random() * Math.PI * 2, s: .3 + Math.random() * .7, gold: Math.random() < .12}));
}
function paint(t) {
  ctx.clearRect(0, 0, sky.width, sky.height);
  for (const s of stars) {
    const a = .25 + .55 * (0.5 + 0.5 * Math.sin(s.p + t / 1000 * s.s * .6));
    ctx.fillStyle = s.gold ? `rgba(216,180,106,${a})` : `rgba(232,225,210,${a * .8})`;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
  }
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) requestAnimationFrame(paint);
}
addEventListener('resize', size); size(); requestAnimationFrame(paint);

const GROWS = {packages: 'roots', rules: 'roots', site: 'trunk', bridge: 'trunk', live: 'crown'};
function render(state) {
  current = state;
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
}

new EventSource('/v1/events').onmessage = event => render(JSON.parse(event.data));

const post = (path, body = {}) => fetch(path, {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(body)});
for (const door of document.querySelectorAll('.door')) door.addEventListener('click', () => {
  wanted = door.dataset.mode; post('/v1/open', {mode: wanted});
  if (current) render(current);
});
$('reset').addEventListener('click', async () => { $('reset').textContent = 'Полигон чист'; await post('/v1/practice/reset'); localStorage.removeItem('tos-learn-progress'); });
$('details').addEventListener('click', () => { lines.hidden = !lines.hidden; });
$('quit').addEventListener('click', () => { post('/v1/quit'); document.body.innerHTML = '<p style="margin:auto;color:#a59d8c;font-style:italic">Древо уснуло. Окно можно закрыть.</p>'; setTimeout(() => window.close(), 600); });

// The path once walked stays walked: the hub shows it.
fetch('/v1/learn').then(r => r.ok ? r.json() : null).then(progress => {
  if (!progress?.finished) return;
  const meta = $('learn-meta'); meta.textContent = `Путь пройден ${new Date(progress.finished).toLocaleDateString('ru')} · свиток всегда под рукой`; meta.classList.add('is-done');
}).catch(() => {});
// Opened with ?door=…: straight through.
const door = new URLSearchParams(location.search).get('door');
if (door) document.querySelector(`.door[data-mode="${door}"]`)?.click();
