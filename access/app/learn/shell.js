// The application's own layer on every live page (access/app, TOS-D-0093): one quiet strip with what the work needs —
// the door you are in, what waits for your decision, the interface edits with their way back, the path, the keys — and
// the chords of the keymap (access/contracts/keymap.v1.json) that reach them from anywhere, also from a field.
//
// Two levels. A novice sees words, the chord beside each, and one hint at a time where it is useful now; a hint retires
// for good once its action is in the hand (learn.json `uses`). An expert sees numbers only and no hints; F1 has it all.
//
// Light by design: no library, a shadow root of its own, no animation while nothing changes; numbers come by events
// (the journal's and the interface's), on focus and after an action — the page polls nothing.
const API = '/__learn/v1/';
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.flat().filter(child => child != null && child !== false));
  return node;
};
const json = async (path, body) => {
  const response = await fetch(path, body === undefined ? {cache: 'no-store', credentials: 'same-origin'} : {method: 'POST', credentials: 'same-origin',
    headers: {'content-type': 'application/json'}, body: JSON.stringify(body)});
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? `HTTP ${response.status}`);
  return data;
};

const [keymap, km] = await Promise.all([json('/__learn/keymap.json'), import('/__learn/keymap.mjs')]);
let context = {practice: false, hub: null};
let progress = {level: 'novice', uses: {}, hints: {}};
const counts = {open: 0, inForce: 0, undone: null, last: null};
const loaded = Date.now();
const level = () => progress.level === 'expert' ? 'expert' : 'novice';
const used = id => progress.uses?.[id] ?? 0;
const binding = id => keymap.bindings.find(item => item.id === id);
const personKeys = () => { try { return JSON.parse(localStorage.getItem('tos.public-research.controls.v1') ?? '{}').keys ?? {}; } catch { return {}; } };
const chordOf = id => km.remapped(binding(id), personKeys());
const kbd = chord => { const {keys, russian} = km.chordLabel(chord);
  return el('span', {className: 'chord', title: russian ? `в русской раскладке: ${keys.slice(0, -1).concat(russian).join('+')}` : ''},
    ...keys.map((key, i) => [i ? el('i', {textContent: '+'}) : null, el('kbd', {textContent: key})])); };

// ------------------------------------------------------------------ the surface
const host = el('div', {id: 'tos-app-shell'});
const shadow = host.attachShadow({mode: 'open'});
shadow.append(el('link', {rel: 'stylesheet', href: '/__learn/shell.css'}));
const strip = el('nav', {className: 'strip', ariaLabel: 'Приложение'});
const hint = el('aside', {className: 'hint', role: 'status', hidden: true});
const toast = el('p', {className: 'toast', role: 'status', hidden: true});
const help = el('section', {className: 'help', role: 'dialog', ariaLabel: 'Клавиши', hidden: true});
shadow.append(hint, strip, toast, help);

// The topmost modal is the one opened last (the top layer is not queryable); the strip and the guide live in it.
const openedDialogs = [];
new MutationObserver(records => {
  for (const {target} of records) {
    if (target.localName !== 'dialog') continue;
    const at = openedDialogs.indexOf(target); if (at >= 0) openedDialogs.splice(at, 1);
    if (target.open) openedDialogs.push(target);
  }
}).observe(document.documentElement, {subtree: true, attributes: true, attributeFilter: ['open']});
const isModal = dialog => { try { return dialog.matches(':modal'); } catch { return false; } };
const topModal = () => [...document.querySelectorAll('dialog[open]')].filter(isModal)
  .sort((a, b) => openedDialogs.indexOf(a) - openedDialogs.indexOf(b)).at(-1) ?? null;

function placeHost() {
  // A modal sheet makes the rest of the page inert; the strip moves into it to stay at hand, and back when it closes.
  const modal = topModal();
  const parent = modal ?? document.body;
  if (host.parentNode !== parent) parent.append(host);
}

// One voice at the bottom: a message replaces the hint while it is up, and the path's own messages come here too
// (learn.js), so two bubbles never sit on each other.
function say(text, action = null) {
  hint.hidden = true;
  toast.replaceChildren(el('span', {textContent: text}), action ? el('button', {type: 'button', className: 'link', textContent: action.label, onclick: () => { toast.hidden = true; action.run(); }}) : null);
  toast.hidden = false;
  clearTimeout(say.timer); say.timer = setTimeout(() => { toast.hidden = true; paintHint(); }, action ? 9000 : 5000);
}
document.addEventListener('tos-app-say', event => say(String(event.detail?.text ?? '')));

// The strip keeps out of what the stand itself shows at the bottom (the card of the controls, the legends): it rises
// above it instead of lying on it, and the hint and the message rise with it.
const KEEP_OUT = '.ps-controls, .ps-status-legend, .ps-highlight-legend, .ps-agents-legend, [data-app-keep-out]';
function lift() {
  const width = Math.max(strip.offsetWidth, 360), left = innerWidth / 2 - width / 2, right = innerWidth / 2 + width / 2;
  let rise = 0;
  for (const node of document.querySelectorAll(KEEP_OUT)) {
    if (node.hidden || !node.isConnected) continue;
    const box = node.getBoundingClientRect();
    if (!box.width || !box.height || box.right < left || box.left > right || box.bottom < innerHeight - 160) continue;
    rise = Math.max(rise, innerHeight - box.top + 8 - 14);
  }
  host.style.setProperty('--lift', `${Math.max(0, Math.round(rise))}px`);
}

const ITEMS = [
  {id: 'hub', show: () => !!context.hub, label: () => context.practice ? 'Полигон' : 'Ваше Древо', glyph: () => context.practice ? '◐' : '●',
    title: 'К дверям приложения', run: () => go('hub')},
  {id: 'review', label: () => 'Решения', count: () => counts.open, hot: () => counts.open > 0, glyph: () => '⚖', title: 'Что ждёт вашего решения', run: () => go('review')},
  {id: 'interface', label: () => 'Облик', count: () => counts.inForce, glyph: () => '◈', title: 'Правки интерфейса и путь назад', run: () => go('interface')},
  {id: 'interface-undo', show: () => counts.inForce > 0, label: () => '', glyph: () => '↶', title: 'Откатить последнюю правку облика', run: () => go('interface-undo')},
  {id: 'path', show: () => level() === 'novice' || context.practice && !progress.finished, label: () => progress.finished ? 'Свиток' : 'Путь',
    count: () => progress.finished ? null : `${Object.keys(progress.steps ?? {}).filter(id => id !== 'welcome').length}/7`, glyph: () => '❦', title: 'Путь посвящения и свиток', run: () => go('path')},
  {id: 'help', label: () => '', glyph: () => '?', title: 'Все клавиши здесь', run: () => go('help')},
];

function render() {
  placeHost();
  requestAnimationFrame(lift);
  strip.dataset.level = level();
  strip.replaceChildren(...ITEMS.filter(item => item.show?.() ?? true).map(item => {
    const count = item.count?.();
    const button = el('button', {type: 'button', className: `item item--${item.id}${item.hot?.() ? ' is-hot' : ''}`, title: `${item.title} · ${km.chordLabel(chordOf(item.id)).keys.join('+')}`},
      el('span', {className: 'glyph', textContent: item.glyph()}),
      level() === 'novice' && item.label() ? el('span', {className: 'label', textContent: item.label()}) : null,
      count !== undefined && count !== null && count !== 0 || item.id === 'review' ? el('span', {className: 'count', textContent: String(count ?? 0)}) : null,
      level() === 'novice' && item.label() ? kbd(chordOf(item.id)) : null);
    button.dataset.item = item.id;
    button.onclick = item.run;
    return button;
  }));
  paintHint();
}

// ------------------------------------------------------------------ the actions
const reviewSheet = () => document.querySelector('dialog.ad-sheet[open][data-sheet="review"]');
const panelToggle = () => document.getElementById('tos-interface-panel')?.shadowRoot?.querySelector('.tos-iface__toggle');

async function interfaceState() {
  const state = await json('/__interface/v1/state').catch(() => null);
  if (!state) return null;
  const commits = state.commits ?? [];
  counts.inForce = commits.filter(commit => commit.active && commit.kind === 'edit').length;
  counts.undone = commits.find(commit => commit.active && commit.kind === 'undo')?.sha ?? null;
  return state;
}
async function reviewCount() {
  const review = await json('/__bridge/v1/query', {view: 'review', limit: 50}).catch(() => null);
  if (review?.groups) counts.open = review.groups.reduce((sum, group) => sum + (group.open_count ?? 0), 0);
}
async function refresh() { await Promise.all([reviewCount(), interfaceState()]); render(); }

const ACTIONS = {
  hub: () => { if (context.hub) location.href = context.hub; else say('Пульт есть только в приложении.'); },
  review: async () => {
    const desk = window.tosPublicResearch?.desk;
    if (!desk) return say('На этой странице нет стола рассмотрения.');
    if (reviewSheet()) return reviewSheet().querySelector('input[id^="ad-reason-"]')?.focus();
    await desk.openReview();
  },
  interface: () => { const toggle = panelToggle(); if (toggle) toggle.click(); else say('Панель интерфейса есть только в живом режиме.'); },
  'interface-undo': async () => {
    // Asked with nothing in force, it answers in words and sends nothing (the bridge would answer 409 into the console).
    await interfaceState();
    if (!counts.inForce) return say('Откатывать нечего: правок облика в силе нет.');
    try {
      const answer = await json('/__interface/v1/undo', {});
      if (!answer.result?.commit) return say('Откатывать нечего: правок облика в силе нет.');
      await interfaceState(); render();
      say('Правка облика откачена. Страница обновится сама.', {label: 'Вернуть · Alt+Shift+Z', run: () => ACTIONS['interface-redo']()});
    } catch (error) { say(`Откат не сделан: ${error.message}`); }
  },
  'interface-redo': async () => {
    await interfaceState();
    if (!counts.undone) return say('Возвращать нечего: откатов в силе нет.');
    try { await json('/__interface/v1/redo', {sha: counts.undone}); await interfaceState(); render(); say('Правка вернулась.'); }
    catch (error) { say(`Не вернулось: ${error.message}`); }
  },
  path: () => document.dispatchEvent(new CustomEvent('tos-app-path')),
  help: () => { help.hidden ? openHelp() : closeHelp(); },
};

let pending = {};
let flushing = null;
function count(id) {
  progress.uses = {...progress.uses, [id]: used(id) + 1};
  pending[id] = progress.uses[id];
  clearTimeout(flushing);
  flushing = setTimeout(async () => { const uses = pending; pending = {}; progress = {...await json(`${API}progress`, {uses}).catch(() => progress), uses: {...progress.uses}}; }, 800);
}
async function go(id) {
  count(id);
  try { await ACTIONS[id](); } finally { render(); }
}

// Every chord of the keymap counts as a use (that is how a hint knows it is learned); the application's own chords
// (Alt+R, Alt+I, Alt+Z, Alt+Shift+Z, Alt+H, Alt+L, F1) are done here, from anywhere, also from a field.
addEventListener('keydown', event => {
  if (event.repeat) return;
  const scopes = km.keymapScopes(document);
  const chord = km.eventChord(event);
  const found = keymap.bindings.find(item => item.scope !== 'hub' && scopes.includes(item.scope) && km.parseChord(km.remapped(item, personKeys())).map(km.chordText).includes(chord));
  if (!found) return;
  if (!ACTIONS[found.id]) { count(found.id); return; }
  event.preventDefault(); event.stopPropagation();
  void go(found.id);
}, {capture: true});

// ------------------------------------------------------------------ F1: every chord that works here
const FAMILIES = [
  {title: 'Приложение — отовсюду, даже из поля ввода', test: item => item.scope === 'anywhere'},
  {title: 'Рассмотрение — пока открыт стол решений', test: item => item.scope === 'review'},
  {title: 'Пространство — когда клавиатура не в поле', test: item => item.scope === 'space' && !/^(workplace)/.test(item.id)},
  {title: 'Рабочие места', test: item => /^workplace/.test(item.id)},
];
function openHelp() {
  const scopes = km.keymapScopes(document);
  const keys = personKeys();
  const head = el('header', {className: 'help__head'},
    el('div', {}, el('p', {className: 'kicker', textContent: 'F1 · клавиши'}), el('h2', {textContent: 'Что работает здесь'})),
    el('div', {className: 'levels', role: 'radiogroup', ariaLabel: 'Уровень'},
      ...[['novice', 'Новичок', 'слова, клавиши рядом, подсказки по делу'], ['expert', 'Опытный', 'только числа, без подсказок']].map(([id, name, note]) =>
        el('button', {type: 'button', className: `level${level() === id ? ' is-on' : ''}`, role: 'radio', ariaChecked: String(level() === id), title: note, textContent: name,
          onclick: async () => { progress = await json(`${API}progress`, {level: id}).catch(() => ({...progress, level: id})); openHelp(); render(); }}))),
    el('button', {type: 'button', className: 'icon', title: 'Закрыть · Esc', textContent: '×', onclick: closeHelp}));
  const sections = FAMILIES.map(family => {
    const rows = keymap.bindings.filter(family.test);
    if (!rows.length) return null;
    return el('section', {className: 'family'}, el('h3', {textContent: family.title}),
      el('ul', {}, ...rows.map(item => el('li', {className: scopes.includes(item.scope) ? 'is-here' : ''},
        kbd(km.remapped(item, keys)),
        el('span', {className: 'what', textContent: item.label.ru}),
        el('span', {className: 'why', textContent: item.agent === 'person-only' ? `${item.mnemonic.ru} · только человек` : item.mnemonic.ru})))));
  });
  const foot = el('footer', {className: 'help__foot'},
    el('p', {textContent: 'Клавиши стоят на месте в любой раскладке: Alt+R — это и Alt+К. Клавиши пространства можно переназначить: Ctrl+K → «Настройки управления». Агент жмёт те же сочетания (tos.keys.press), кроме решений.'}),
    context.hub ? el('a', {className: 'link', href: `${context.hub}?door=practice`, textContent: 'Пройти путь на полигоне'}) : null);
  help.replaceChildren(head, el('div', {className: 'help__body'}, ...sections.filter(Boolean)), foot);
  help.hidden = false;
  help.querySelector('.level.is-on')?.focus();
}
function closeHelp() { help.hidden = true; }
addEventListener('keydown', event => { if (event.key === 'Escape' && !help.hidden) { event.preventDefault(); event.stopPropagation(); closeHelp(); } }, {capture: true});

// ------------------------------------------------------------------ hints: one at a time, only while useful
const HINTS = [
  {id: 'review', anchor: 'review', when: () => counts.open > 0 && !reviewSheet(), done: () => used('review') >= 2,
    text: () => `Агент ждёт вашего решения (${counts.open}). Откройте рассмотрение отсюда или откуда угодно:`, chord: 'review'},
  {id: 'decide', anchor: 'review', when: () => !!reviewSheet() && counts.open > 0, done: () => used('accept') + used('reject') >= 2,
    text: () => 'Напишите причину и решите с клавиатуры: Ctrl+Enter — принять, Ctrl+Shift+Enter — отклонить. Alt+↓ — следующее.', chord: 'accept'},
  {id: 'undo', anchor: 'interface-undo', when: () => counts.inForce > 0, done: () => used('interface-undo') >= 1,
    text: () => 'Облик изменён. Любую правку можно откатить, а откат — вернуть:', chord: 'interface-undo'},
  {id: 'palette', anchor: 'help', when: () => Date.now() - loaded > 90000, done: () => used('palette') >= 2,
    text: () => 'Все действия для выбранного — в палитре, с их клавишами:', chord: 'palette'},
  {id: 'help', anchor: 'help', when: () => Date.now() - loaded > 25000, done: () => used('help') >= 1,
    text: () => 'Все клавиши, что работают здесь, и режим «опытный»:', chord: 'help'},
];
const asideThisVisit = new Set(JSON.parse(sessionStorage.getItem('tos-app-hints-aside') ?? '[]'));
// A hint speaks only into silence: not while the path's card teaches, not while F1 or a message is up, not while the
// hands are busy (the last key or click less than 6 s ago), and one hint at most per page — the next one waits for the
// next visit. Hints of the review speak at once: they answer what is on the screen now.
let lastInput = 0, shownThisPage = null;
for (const type of ['pointerdown', 'keydown', 'wheel']) addEventListener(type, () => { lastInput = Date.now(); }, {capture: true, passive: true});
const pathCardOpen = () => !!document.getElementById('tos-learn')?.shadowRoot?.querySelector('.card:not([hidden])');
const quiet = item => item.id === 'review' || item.id === 'decide' || Date.now() - lastInput > 6000;
function paintHint() {
  const silent = level() !== 'novice' || !toast.hidden || !help.hidden || pathCardOpen();
  const current = silent ? null : HINTS.find(item => !item.done() && !progress.hints?.[item.id] && !asideThisVisit.has(item.id)
    && (shownThisPage === null || shownThisPage === item.id || item.id === 'review' || item.id === 'decide') && item.when() && quiet(item));
  if (!current) { hint.hidden = true; return; }
  shownThisPage ??= current.id;
  const anchor = strip.querySelector(`[data-item="${current.anchor}"]`) ?? strip;
  hint.replaceChildren(el('p', {}, el('span', {textContent: current.text()}), ' ', kbd(chordOf(current.chord))),
    el('div', {className: 'hint__row'},
      el('button', {type: 'button', className: 'link', textContent: 'Позже', onclick: () => { asideThisVisit.add(current.id); sessionStorage.setItem('tos-app-hints-aside', JSON.stringify([...asideThisVisit])); paintHint(); }}),
      el('button', {type: 'button', className: 'link', textContent: 'Понятно, больше не показывать', onclick: async () => {
        progress = await json(`${API}progress`, {hints: {[current.id]: new Date().toISOString()}}).catch(() => ({...progress, hints: {...progress.hints, [current.id]: 'now'}})); paintHint(); }})));
  hint.hidden = false;
  const box = anchor.getBoundingClientRect();
  hint.style.left = `${Math.max(12, Math.min(innerWidth - 352, box.left + box.width / 2 - 170))}px`;
}
// The timed hints look again only when they could speak: at their hour, and when the hands have rested 6 s.
let resting = 0;
const hintsLeft = () => level() === 'novice' && HINTS.some(item => !item.done() && !progress.hints?.[item.id] && !asideThisVisit.has(item.id));
for (const type of ['pointerdown', 'keydown']) addEventListener(type, () => { if (!hintsLeft()) return; clearTimeout(resting); resting = setTimeout(paintHint, 6100); }, {passive: true});

// ------------------------------------------------------------------ start
const hideOwnToggle = () => { const root = document.getElementById('tos-interface-panel')?.shadowRoot;
  if (root && !root.querySelector('style[data-app]')) { const style = el('style', {textContent: '.tos-iface__toggle{display:none!important}'}); style.dataset.app = ''; root.append(style); } };
let frame = 0;
// The map hides and shows its own stars and names many times a frame while it moves; those changes move nothing here.
new MutationObserver(records => { if (records.every(fromSky)) return; cancelAnimationFrame(frame); frame = requestAnimationFrame(() => {
  const wasReview = render.reviewOpen; render.reviewOpen = !!reviewSheet();
  if (wasReview && !render.reviewOpen) void refresh();
  hideOwnToggle(); placeHost(); lift(); paintHint(); }); })
  .observe(document.body, {childList: true, subtree: true, attributes: true, attributeFilter: ['open', 'hidden']});
addEventListener('focus', () => void refresh());
addEventListener('resize', () => { lift(); paintHint(); });
// What the stand shows at the bottom often arrives with an animation (the controls card slides in after the opening
// turn): measure again once it has come to rest, not only when it was inserted.
let lifting = 0;
const liftSoon = () => { if (!lifting) lifting = requestAnimationFrame(() => { lifting = 0; lift(); }); };
// The map's own names and stars fade and glide all the time; their ends never move a bar, and reacting to them would
// lay out the page once more in every frame of a zoom.
const SKY = '.tree-stars, .tree-clusters, .edge-labels, .tree-rules, .tree-sky';
const fromSky = event => event.target instanceof Element && !!event.target.closest(SKY);
document.addEventListener('animationend', event => { if (!fromSky(event)) liftSoon(); }, true);
document.addEventListener('transitionend', event => { if (!fromSky(event) && (event.propertyName === 'transform' || event.propertyName === 'opacity')) liftSoon(); }, true);
setTimeout(paintHint, 25100); setTimeout(paintHint, 90100);
document.addEventListener('tos-learn-progress', event => { progress = {...progress, ...event.detail}; render(); });

context = await json(`${API}context`).catch(() => context);
progress = await json(`${API}progress`).catch(() => progress);
document.body.append(host);
hideOwnToggle();
render();
void refresh();
new EventSource(`${API}events`).addEventListener('acts', () => void reviewCount().then(render));
new EventSource('/__interface/v1/events').addEventListener('changed', () => void interfaceState().then(render));
