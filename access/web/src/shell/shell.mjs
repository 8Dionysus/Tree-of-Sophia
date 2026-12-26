// The Tree's shell (TOS-D-0098): one quiet strip at the bottom of every page of the Tree — the stands and the home —
// with what the work needs, and the chords of the keymap (access/contracts/keymap.v1.json, TOS-D-0093) that reach it
// from anywhere, also from a field; the sound language (access/contracts/sound.v1.json, TOS-D-0095); F1 with every
// chord that works here. These are mechanics of the Tree itself: nothing here knows a bonsai.
//
// What the strip holds follows what the page has, never a stand's name:
// - «Решения» with the number of proposals waiting, wherever the page keeps an act journal and a review desk;
// - «Облик» with the edits in force and ↶, the door back to the hub and the path, only inside the desktop application
//   (the live server marks the page with <meta name="tos-app">, access/app/learn/plugin.mjs);
// - the sound and «?» everywhere.
// Other owners add an item of their own through `addItem` (the same shape as ITEMS below).
//
// Two levels. A novice sees words, the chord beside each, and (in the application) one hint at a time where it is
// useful now; a hint retires for good once its action is in the hand. An expert sees numbers only; F1 has it all.
//
// Light by design: no library, a shadow root of its own, no animation while nothing changes; numbers come by events
// (the journal's subscription, the interface's stream), on focus and after an action — the page polls nothing.
import keymap from '../../../contracts/keymap.v1.json' with {type: 'json'};
import soundContract from '../../../contracts/sound.v1.json' with {type: 'json'};
import deployment from '../../../profiles/deployment-profile.default.v1.json' with {type: 'json'};
import * as km from '../keymap.mjs';
import * as sm from '../sound.mjs';
import {loadLocale, localeValue, resolveLocale} from '../public-research/locale.mjs';
import {progressStore, safeLocalStorage} from './progress.mjs';
import {mountChronicle} from './chronicle.mjs';
import css from './shell.css?inline';

export const SHELL_ID = 'tos-app-shell';
export const SHELL_OWNER = 'access/web/src/shell/shell.mjs';
const CONTROLS_KEY = 'tos.public-research.controls.v1';

/** The application's context the live server writes into the page, or null on the published site. */
export function appContext(doc = globalThis.document) {
  const meta = doc?.querySelector?.('meta[name="tos-app"]');
  if (!meta) return null;
  try { const value = JSON.parse(meta.content); return {mode: value.mode === 'practice' ? 'practice' : 'work', practice: value.mode === 'practice', hub: typeof value.hub === 'string' ? value.hub : null}; }
  catch { return {mode: 'work', practice: false, hub: null}; }
}

// Every word the shell says, in Russian and English; Spanish, German and Chinese come from the site's catalogs by the
// English form (access/web/src/public-research/locales).
const W = {
  strip: {ru: 'Древо', en: 'Tree'},
  practice: {ru: 'Полигон', en: 'Practice ground'}, work: {ru: 'Ваше Древо', en: 'Your Tree'},
  hubTitle: {ru: 'К дверям приложения', en: 'To the doors of the application'},
  review: {ru: 'Решения', en: 'Decisions'}, reviewTitle: {ru: 'Что ждёт вашего решения', en: 'What waits for your decision'},
  look: {ru: 'Облик', en: 'Look'}, lookTitle: {ru: 'Правки интерфейса и путь назад', en: 'Interface edits and the way back'},
  undoTitle: {ru: 'Откатить последнюю правку облика', en: 'Roll back the last edit of the look'},
  path: {ru: 'Путь', en: 'Path'}, scroll: {ru: 'Свиток', en: 'Scroll'}, pathTitle: {ru: 'Путь посвящения и свиток', en: 'The path of initiation and its scroll'},
  helpTitle: {ru: 'Все клавиши здесь', en: 'Every key here'},
  soundTitle: {ru: 'Звук', en: 'Sound'},
  noHub: {ru: 'Пульт есть только в приложении.', en: 'The hub is only in the application.'},
  noDesk: {ru: 'На этой странице нет стола рассмотрения.', en: 'This page has no review desk.'},
  noPanel: {ru: 'Панель интерфейса есть только в живом режиме.', en: 'The interface panel is only in the live mode.'},
  nothingUndo: {ru: 'Откатывать нечего: правок облика в силе нет.', en: 'Nothing to roll back: no edit of the look is in force.'},
  undone: {ru: 'Правка облика откачена. Страница обновится сама.', en: 'The edit of the look is rolled back. The page will refresh itself.'},
  redoLabel: {ru: 'Вернуть · Alt+Shift+Z', en: 'Restore · Alt+Shift+Z'},
  undoFailed: {ru: 'Откат не сделан: {0}', en: 'Not rolled back: {0}'},
  nothingRedo: {ru: 'Возвращать нечего: откатов в силе нет.', en: 'Nothing to restore: no rollback is in force.'},
  redone: {ru: 'Правка вернулась.', en: 'The edit is back.'},
  redoFailed: {ru: 'Не вернулось: {0}', en: 'Not restored: {0}'},
  noPath: {ru: 'Путь посвящения проходят в приложении.', en: 'The path of initiation is walked in the application.'},
  noSound: {ru: 'Звук недоступен в этом окне.', en: 'Sound is unavailable in this window.'},
  soundNow: {ru: 'Звук: {0}. Alt+V — дальше.', en: 'Sound: {0}. Alt+V for the next.'},
  quietNote: {ru: 'только то, что ждёт вас, и печать канона', en: 'only what waits for you and the seal of the canon'},
  fullNote: {ru: 'каждое касание отвечает шёпотом', en: 'every touch answers in a whisper'},
  helpKicker: {ru: 'F1 · клавиши', en: 'F1 · keys'}, helpHead: {ru: 'Что работает здесь', en: 'What works here'},
  level: {ru: 'Уровень', en: 'Level'},
  novice: {ru: 'Новичок', en: 'Novice'}, noviceNote: {ru: 'слова, клавиши рядом, подсказки по делу', en: 'words, keys beside them, hints where useful'},
  expert: {ru: 'Опытный', en: 'Expert'}, expertNote: {ru: 'только числа, без подсказок', en: 'numbers only, no hints'},
  close: {ru: 'Закрыть · Esc', en: 'Close · Esc'},
  familyAnywhere: {ru: 'Древо — отовсюду, даже из поля ввода', en: 'The Tree — from anywhere, even from a field'},
  familyReview: {ru: 'Рассмотрение — пока открыт стол решений', en: 'Review — while the decision desk is open'},
  familySpace: {ru: 'Пространство — когда клавиатура не в поле', en: 'Space — when the keyboard is not in a field'},
  familyWorkplaces: {ru: 'Рабочие места', en: 'Workplaces'},
  familyWorld: {ru: 'Мир Древа', en: 'The world of the Tree'},
  personOnly: {ru: '{0} · только человек', en: '{0} · person only'},
  helpFoot: {ru: 'Клавиши стоят на месте в любой раскладке: Alt+R — это и Alt+К. Клавиши пространства можно переназначить: Ctrl+K → «Настройки управления». Агент жмёт те же сочетания (tos.keys.press), кроме решений.',
    en: 'Keys stay in place in any layout: Alt+R is also Alt+К. The keys of the space can be reassigned: Ctrl+K → “Control settings”. An agent presses the same chords (tos.keys.press), except decisions.'},
  walkPath: {ru: 'Пройти путь на полигоне', en: 'Walk the path on the practice ground'},
  volume: {ru: 'громкость', en: 'volume'}, hand: {ru: 'рука агента', en: 'the agent’s hand'},
  soundNote: {ru: 'Полно — каждое касание отвечает шёпотом, важное звучит яснее. Тихо — только то, что ждёт вас, и печать канона. Действия агента звучат мягче и чуть справа.',
    en: 'Full: every touch answers in a whisper, what matters sounds clearer. Quiet: only what waits for you and the seal of the canon. The agent’s actions sound softer and slightly to the right.'},
  in: {ru: 'в русской раскладке: {0}', en: 'in the Russian layout: {0}'},
  hintReview: {ru: 'Агент ждёт вашего решения ({0}). Откройте рассмотрение отсюда или откуда угодно:', en: 'An agent waits for your decision ({0}). Open the review from here or from anywhere:'},
  hintDecide: {ru: 'Напишите причину и решите с клавиатуры: Ctrl+Enter — принять, Ctrl+Shift+Enter — отклонить. Alt+↓ — следующее.', en: 'Write the reason and decide from the keyboard: Ctrl+Enter accepts, Ctrl+Shift+Enter rejects. Alt+↓ for the next.'},
  hintUndo: {ru: 'Облик изменён. Любую правку можно откатить, а откат — вернуть:', en: 'The look has changed. Any edit can be rolled back, and a rollback restored:'},
  hintPalette: {ru: 'Все действия для выбранного — в палитре, с их клавишами:', en: 'Every action for what is chosen is in the palette, with its keys:'},
  hintHelp: {ru: 'Все клавиши, что работают здесь, и режим «опытный»:', en: 'Every key that works here, and the expert level:'},
  later: {ru: 'Позже', en: 'Later'}, gotIt: {ru: 'Понятно, больше не показывать', en: 'Got it, do not show again'},
};

// The site's light themes are written by its build as twins under the document's root (themes.mjs themePostcss); inside
// the shell's shadow root they hold under the host, which carries the document's theme.
export const shadowThemes = text => String(text).replace(/:root\[data-site-theme=(["']?)([\w-]+)\1\](\s+:host\b)?\s*/g,
  (match, quote, id, host) => host ? `:host([data-site-theme="${id}"])` : `:host([data-site-theme="${id}"]) `);

const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.flat().filter(child => child != null && child !== false));
  return node;
};

/**
 * Mount the shell once per page. `acts` and `desk` are the page's act journal and review desk when it has them (a
 * stand); `locale` the page's interface language. Returns the shell's interface, also at `window.tosShell`.
 */
export async function mountTreeShell({acts = null, desk = null, locale = () => document.documentElement.lang || 'en', app = appContext(), storage = safeLocalStorage()} = {}) {
  if (window.tosShell) { window.tosShell.connect({acts, desk}); return window.tosShell; }
  const lang = () => resolveLocale(locale());
  const t = (key, ...values) => localeValue(W[key], lang()).replace(/\{(\d+)\}/g, (match, index) => index < values.length ? String(values[index]) : match);
  const live = !!app;
  // Everything the shell listens to ends with dispose(): its listeners, observers, streams and timers.
  const life = new AbortController();
  const on = (target, type, listener, options = {}) => target.addEventListener(type, listener, {...(typeof options === 'boolean' ? {capture: options} : options), signal: life.signal});
  const observers = [], streams = [], timers = new Set();
  const observe = (callback, target, options) => { const observer = new MutationObserver(callback); observer.observe(target, options); observers.push(observer); return observer; };
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); return id; };
  const store = progressStore(live ? {server: '/__learn/v1/progress'} : {storage});
  let page = {acts, desk};
  let progress = {level: 'novice', uses: {}, hints: {}};
  const counts = {open: 0, inForce: 0, undone: null};
  const loaded = Date.now();
  const level = () => progress.level === 'expert' ? 'expert' : 'novice';
  const used = id => progress.uses?.[id] ?? 0;
  const binding = id => keymap.bindings.find(item => item.id === id);
  const personKeys = () => { try { return JSON.parse(storage?.getItem(CONTROLS_KEY) ?? '{}').keys ?? {}; } catch { return {}; } };
  const chordOf = id => km.remapped(binding(id), personKeys());
  const kbd = chord => { const {keys, russian} = km.chordLabel(chord);
    return el('span', {className: 'chord', title: russian ? t('in', keys.slice(0, -1).concat(russian).join('+')) : ''},
      ...keys.map((key, i) => [i ? el('i', {textContent: '+'}) : null, el('kbd', {textContent: key})])); };

  // ---------------------------------------------------------------- the surface
  const host = el('div', {id: SHELL_ID});
  const shadow = host.attachShadow({mode: 'open'});
  // Preserve the shadow-scoped themes under the published site's style-src 'self'.
  const sheet = new window.CSSStyleSheet();
  sheet.replaceSync(shadowThemes(css));
  shadow.adoptedStyleSheets = [sheet];
  const followTheme = () => { const theme = document.documentElement.getAttribute('data-site-theme'); if (theme) host.setAttribute('data-site-theme', theme); else host.removeAttribute('data-site-theme'); };
  followTheme();
  const strip = el('nav', {className: 'strip'});
  const hint = el('aside', {className: 'hint', role: 'status', hidden: true});
  const toast = el('p', {className: 'toast', role: 'status', hidden: true});
  const help = el('section', {className: 'help', role: 'dialog', hidden: true});
  shadow.append(hint, strip, toast, help);
  let chronicle = null;

  // The topmost modal is the one opened last (the top layer is not queryable); the strip and the guide live in it.
  const openedDialogs = [];
  observe(records => {
    for (const {target} of records) {
      if (target.localName !== 'dialog') continue;
      const at = openedDialogs.indexOf(target); if (at >= 0) openedDialogs.splice(at, 1);
      if (target.open) openedDialogs.push(target);
    }
  }, document.documentElement, {subtree: true, attributes: true, attributeFilter: ['open']});
  const isModal = dialog => { try { return dialog.matches(':modal'); } catch { return false; } };
  const topModal = () => [...document.querySelectorAll('dialog[open]')].filter(isModal)
    .sort((a, b) => openedDialogs.indexOf(a) - openedDialogs.indexOf(b)).at(-1) ?? null;

  function placeHost() {
    if (life.signal.aborted) return;
    // A modal sheet makes the rest of the page inert; the strip moves into it to stay at hand, and back when it closes.
    const modal = topModal();
    const parent = modal ?? document.body;
    if (host.parentNode !== parent) parent.append(host);
  }

  // One voice at the bottom: a message replaces the hint while it is up; the path's messages come here too.
  function say(text, action = null, {refused = false} = {}) {
    if (refused) hear('refused');
    hint.hidden = true;
    toast.replaceChildren(...[el('span', {textContent: text}), action ? el('button', {type: 'button', className: 'link', textContent: action.label, onclick: () => { toast.hidden = true; action.run(); }}) : null].filter(Boolean));
    toast.hidden = false;
    clearTimeout(say.timer); say.timer = setTimeout(() => { toast.hidden = true; paintHint(); }, action ? 9000 : 5000);
  }
  on(document, 'tos-app-say', event => say(String(event.detail?.text ?? '')));

  // The strip keeps out of what the page itself shows at the bottom: it rises above it instead of lying on it.
  const KEEP_OUT = '.ps-controls, .ps-status-legend, .ps-highlight-legend, .ps-agents-legend, [data-app-keep-out]';
  // A page may offer the strip a place in its own bar (`data-app-dock`, sized by the strip through --tos-strip-w): there
  // the strip lies in that row instead of floating over it, one bar at the bottom rather than two. Only while the
  // place is shown and no modal holds the strip; otherwise it floats as before.
  let docked = null, refused = null;
  const dockWatch = typeof ResizeObserver === 'function' ? new ResizeObserver(() => liftSoon()) : null;
  if (dockWatch) observers.push(dockWatch);
  function dock() {
    const modal = topModal();
    const place = modal ? modal.querySelector('[data-app-dock]') : document.querySelector('[data-app-dock]:not(dialog *)');
    if (place !== docked) { if (docked) dockWatch?.unobserve(docked); docked = place; if (place) dockWatch?.observe(place); }
    if (!place?.getClientRects().length) { delete host.dataset.docked; return false; }
    // Docked, the strip shows its signs and counts (names stay for the screen reader). If even so it would push the
    // bar past its edge (a long count beside a full bar), it floats instead, until the bar or the strip changes width.
    host.dataset.docked = '';
    const bar = place.parentElement, width = strip.offsetWidth, room = bar?.clientWidth ?? 0;
    if (refused && refused.width === width && refused.room === room) { delete host.dataset.docked; return false; }
    place.style.setProperty('--tos-strip-w', `${width}px`);
    if (bar && bar.scrollWidth > bar.clientWidth + 1) {
      refused = {width, room};
      place.style.setProperty('--tos-strip-w', '0px');
      delete host.dataset.docked;
      return false;
    }
    refused = null;
    const box = place.getBoundingClientRect();
    host.style.setProperty('--dock-x', `${Math.round(box.left)}px`);
    host.style.setProperty('--dock-b', `${Math.round(innerHeight - box.bottom + (box.height - strip.offsetHeight) / 2)}px`);
    host.style.removeProperty('--lift');
    return true;
  }
  function lift() {
    if (dock()) return;
    const obstacles = document.querySelectorAll(KEEP_OUT);
    // The Tree has no map legends. Reading offsetWidth here would force
    // layout on every change to its names, lights or suggestion.
    if (!obstacles.length) { host.style.removeProperty('--lift'); return; }
    const width = Math.max(strip.offsetWidth, 360), left = innerWidth / 2 - width / 2, right = innerWidth / 2 + width / 2;
    let rise = 0;
    for (const node of obstacles) {
      if (node.hidden || !node.isConnected) continue;
      const box = node.getBoundingClientRect();
      if (!box.width || !box.height || box.right < left || box.left > right || box.bottom < innerHeight - 160) continue;
      rise = Math.max(rise, innerHeight - box.top + 8 - 14);
    }
    host.style.setProperty('--lift', `${Math.max(0, Math.round(rise))}px`);
  }

  // ---------------------------------------------------------------- the sound language (TOS-D-0095)
  // A voice follows what happened. The page's owners say what happened with a `tos-action` event ({action, by}) or a
  // `tos-sound` event ({event, by, key}); the shell hears the journal and the interface history itself.
  // Silent until the person's saved sound is read (below, with the progress); then their mode, or the contract's default.
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const sound = typeof AudioContext === 'function' || typeof webkitAudioContext === 'function'
    ? sm.createPlayer(soundContract, {settings: {...soundContract.defaults, mode: 'off'}, resumeMs: deployment?.web?.sound_resume_ms, world: () => ({hidden: document.hidden, reducedMotion: reducedMotion.matches})}) : null;
  // The shell's own measures (a turn, a settle, a zoom, a tick) are the contract's `listening`.
  const listen = soundContract?.listening ?? {};
  let lastVoice = 0;
  const recent = [];
  const heard = (result, what) => {
    if (result?.play) { lastVoice = performance.now(); recent.push({what, at: Math.round(lastVoice)}); if (recent.length > 24) recent.shift(); }
    return result;
  };
  const hear = (name, how = {}) => heard(sound?.event(name, how), name);
  const sounding = (action, how = {}) => heard(sound?.action(action, how), action);
  // The first tap often navigates without playing any voice. Resume an existing
  // device here, but let the player's first audible decision open a new one.
  for (const type of ['pointerdown', 'keydown']) on(window, type, () => sound?.resume(), {capture: true, passive: true});
  on(document, 'tos-action', event => { const {action, by = 'person', key} = event.detail ?? {}; if (action) sounding(action, {by, key}); });
  on(document, 'tos-sound', event => { const {event: name, by = 'person', key, pan} = event.detail ?? {}; if (name) hear(name, {by, key, pan}); });
  on(document, 'public-research-open', event => hear('reader.open', {key: event.detail?.id}));
  let chosen = null;
  on(document, 'public-research-selection', event => { const id = event.detail?.id ?? null; if (id && id !== chosen) hear('space.select', {key: id}); chosen = id; });
  on(document, 'public-research-workspace-history', event => sounding(event.detail?.direction === 'redo' ? 'tos.page.workspace-redo' : 'tos.page.workspace-undo'));
  // Every touch of the space answers, in a whisper (the «полно» voices); any other control ticks — unless a voice of
  // its own answered it first (listening.touch_after_ms).
  const STAR = '.tree-star,.edge-label';
  let hovered = null;
  on(document, 'pointerover', event => {
    const star = event.target.closest?.(STAR);
    if (!star || star === hovered) return;
    hovered = star; hear('space.hover', {key: star.dataset.node ?? star.dataset.edge ?? star.textContent});
  }, {passive: true});
  on(document, 'pointerout', event => { if (event.target.closest?.(STAR) === hovered && !hovered?.contains(event.relatedTarget)) hovered = null; }, {passive: true});
  let pressed = null;
  on(window, 'pointerdown', event => {
    const sky = event.target.closest?.(`canvas,${STAR},.tree-dot-label`);
    pressed = sky && !event.target.closest?.('dialog') ? {x: event.clientX, y: event.clientY, turned: false} : null;
  }, {capture: true, passive: true});
  on(window, 'pointermove', event => {
    if (!pressed || pressed.turned || !event.buttons) return;
    if (Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) > listen.turn_px) { pressed.turned = true; hear('space.turn'); }
  }, {capture: true, passive: true});
  on(window, 'pointerup', () => { if (pressed?.turned) setTimeout(() => hear('space.settle'), listen.settle_after_ms); pressed = null; }, {capture: true, passive: true});
  let wheelAt = 0;
  on(window, 'wheel', event => {
    if (!event.target.closest?.(`canvas,${STAR}`) || performance.now() - wheelAt < listen.wheel_ms) return;
    wheelAt = performance.now(); sounding(event.deltaY < 0 ? 'space.zoom-in' : 'space.zoom-out');
  }, {capture: true, passive: true});
  on(document, 'toggle', event => { if (event.target.tagName === 'DETAILS') hear(event.target.open ? 'unfold' : 'fold'); }, true);
  on(document, 'public-research-layer', () => hear('space.layer'));
  on(window, 'click', event => {
    const control = event.composedPath().find(node => node.matches?.('button,a[href],[role="button"],[role="tab"],[role="menuitem"],summary,select,label'));
    if (!control || control.closest?.(STAR) || control.matches?.('[data-decision]')) return;
    const at = performance.now();
    setTimeout(() => { if (lastVoice < at) hear('touch'); }, listen.touch_after_ms);
  }, {capture: true, passive: true});
  const sheets = new WeakSet();
  observe(records => {
    for (const record of records) {
      const sheet = record.target;
      if (sheet.tagName !== 'DIALOG' || sheet.closest(`#${SHELL_ID}`)) continue;
      if (sheet.open && !sheets.has(sheet)) { sheets.add(sheet); hear('sheet.open'); }
      else if (!sheet.open && sheets.has(sheet)) { sheets.delete(sheet); hear('sheet.close'); }
    }
  }, document.documentElement, {subtree: true, attributes: true, attributeFilter: ['open']});
  const modeName = mode => localeValue({ru: soundContract.modes[mode]?.ru, en: soundContract.modes[mode]?.en}, lang()).toLowerCase();
  let soundChanges = 0;
  async function setSound(next) {
    if (!sound) return say(t('noSound'));
    sound.set(next);
    // The confirmation answers this choice at once, under it; a later choice is never overridden by an earlier one.
    if (next.mode && next.mode !== 'off') sound.play('sound-on', {force: next.mode === 'full'});
    const mine = ++soundChanges;
    progress = {...progress, sound: sound.settings};
    const saved = await store.write({sound: sound.settings}).catch(() => null);
    if (saved && mine === soundChanges) progress = saved;
    render();
  }
  window.tosSound = {
    /** Play a voice by its event or action, as the page would; `by: 'agent'` gives the agent's colour. */
    event: (name, how) => hear(name, how), action: (action, how) => sounding(action, how),
    get settings() { return sound?.settings ?? null; }, heard: () => recent.slice(), voices: () => soundContract.voices.map(({id, ru, en, tier}) => ({id, ru, en, tier})),
  };

  // ---------------------------------------------------------------- the items
  // The review is the person's desk in the application; on the site it is there only while something waits.
  const reviewHere = () => !!page.desk && (live || counts.open > 0);
  const SOUND_GLYPH = {full: '♫', quiet: '♪', off: '♪'};
  const ITEMS = [
    {id: 'hub', show: () => !!app?.hub, label: () => t(app?.practice ? 'practice' : 'work'), glyph: () => app?.practice ? '◐' : '●', title: () => t('hubTitle')},
    // In the application the person's desk always shows its number; on the site it appears only when something waits.
    {id: 'review', show: () => reviewHere(), label: () => t('review'), count: () => counts.open, always: true, hot: () => counts.open > 0, glyph: () => '⚖', title: () => t('reviewTitle')},
    {id: 'interface', show: () => live, label: () => t('look'), count: () => counts.inForce, glyph: () => '◈', title: () => t('lookTitle')},
    {id: 'interface-undo', show: () => live && counts.inForce > 0, label: () => '', glyph: () => '↶', title: () => t('undoTitle')},
    {id: 'path', show: () => live && (level() === 'novice' || app.practice && !progress.finished), label: () => t(progress.finished ? 'scroll' : 'path'),
      count: () => progress.finished ? null : `${Object.keys(progress.steps ?? {}).filter(id => id !== 'welcome').length}/7`, glyph: () => '❦', title: () => t('pathTitle')},
    // The chronicle (TOS-D-0102) is on the strip once it holds a page; it glows while a new page is unread.
    {id: 'chronicle', show: () => !!chronicle?.has(), label: () => chronicle.label(), glyph: () => '❧', hot: () => chronicle.hot(), title: () => chronicle.title()},
    {id: 'sound', show: () => !!sound, label: () => '', glyph: () => SOUND_GLYPH[sound?.settings.mode ?? 'off'], dim: () => sound?.settings.mode === 'off', title: () => `${t('soundTitle')}: ${modeName(sound?.settings.mode ?? 'off')}`},
    {id: 'help', label: () => '', glyph: () => '?', title: () => t('helpTitle')},
  ];
  const extra = [];
  const allItems = () => [...ITEMS.slice(0, -3), ...extra, ...ITEMS.slice(-3)];

  function render() {
    if (life.signal.aborted) return;
    placeHost();
    requestAnimationFrame(lift);
    strip.dataset.level = level();
    strip.setAttribute('aria-label', t('strip'));
    help.setAttribute('aria-label', t('helpHead'));
    host.dataset.actions = available().join(' ');
    strip.replaceChildren(...allItems().filter(item => item.show?.() ?? true).map(item => {
      const count = item.count?.();
      const chord = binding(item.id) ? chordOf(item.id) : null;
      const button = el('button', {type: 'button', className: `item item--${item.id}${item.hot?.() ? ' is-hot' : ''}${item.dim?.() ? ' is-dim' : ''}`,
        title: [item.title(), chord ? km.chordLabel(chord).keys.join('+') : null].filter(Boolean).join(' · ')},
        el('span', {className: 'glyph', textContent: item.glyph()}),
        level() === 'novice' && item.label() ? el('span', {className: 'label', textContent: item.label()}) : null,
        count !== undefined && count !== null && count !== 0 || item.always ? el('span', {className: 'count', textContent: String(count ?? 0)}) : null,
        level() === 'novice' && item.label() && chord ? kbd(chord) : null);
      button.dataset.item = item.id;
      button.onclick = () => void go(item.id);
      return button;
    }));
    paintHint();
  }

  // ---------------------------------------------------------------- the actions
  const reviewSheet = () => document.querySelector('dialog.ad-sheet[open][data-sheet="review"]');
  const panelToggle = () => document.getElementById('tos-interface-panel')?.shadowRoot?.querySelector('.tos-iface__toggle');
  const getJson = async (path, body) => {
    const response = await fetch(path, body === undefined ? {cache: 'no-store', credentials: 'same-origin'} : {method: 'POST', credentials: 'same-origin',
      headers: {'content-type': 'application/json'}, body: JSON.stringify(body)});
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error ?? `HTTP ${response.status}`);
    return data;
  };

  async function interfaceState() {
    if (!live) return null;
    const state = await getJson('/__interface/v1/state').catch(() => null);
    if (!state) return null;
    const commits = state.commits ?? [];
    counts.inForce = commits.filter(commit => commit.active && commit.kind === 'edit').length;
    counts.undone = commits.find(commit => commit.active && commit.kind === 'undo')?.sha ?? null;
    void chronicle?.interfaceState(state);
    return state;
  }
  async function reviewCount() {
    if (!page.acts) return;
    const review = await page.acts.query({view: 'review', limit: 50}).catch(() => null);
    // The journal's whole open total, not the page of 50 groups: a queue past one page still counts (and sounds).
    if (review?.groups) counts.open = Number.isSafeInteger(review.open_total) ? review.open_total : review.groups.reduce((sum, group) => sum + (group.open_count ?? 0), 0);
  }
  async function refresh() { await Promise.all([reviewCount(), interfaceState()]); render(); }

  let ownChange = 0;
  const ACTIONS = {
    chronicle: () => chronicle?.toggle(),
    hub: () => { if (app?.hub) location.href = app.hub; else say(t('noHub')); },
    review: async () => {
      if (!page.desk) return say(t('noDesk'));
      if (reviewSheet()) return reviewSheet().querySelector('input[id^="ad-reason-"]')?.focus();
      await page.desk.openReview();
    },
    interface: () => { const toggle = panelToggle(); if (toggle) toggle.click(); else say(t('noPanel')); },
    'interface-undo': async () => {
      if (!live) return say(t('noPanel'));
      await interfaceState();
      if (!counts.inForce) return say(t('nothingUndo'));
      try {
        const answer = await getJson('/__interface/v1/undo', {});
        if (!answer.result?.commit) return say(t('nothingUndo'), null, {refused: true});
        ownChange = Date.now(); sounding('tos.app.interface-undo');
        await interfaceState(); render();
        say(t('undone'), {label: t('redoLabel'), run: () => ACTIONS['interface-redo']()});
      } catch (error) { say(t('undoFailed', error.message), null, {refused: true}); }
    },
    'interface-redo': async () => {
      if (!live) return say(t('noPanel'));
      await interfaceState();
      if (!counts.undone) return say(t('nothingRedo'), null, {refused: true});
      try { await getJson('/__interface/v1/redo', {sha: counts.undone}); ownChange = Date.now(); sounding('tos.app.interface-redo'); await interfaceState(); render(); say(t('redone')); }
      catch (error) { say(t('redoFailed', error.message), null, {refused: true}); }
    },
    path: () => { if (!live) return say(t('noPath')); document.dispatchEvent(new CustomEvent('tos-app-path')); },
    help: () => { help.hidden ? openHelp() : closeHelp(); },
    sound: async () => {
      const order = ['full', 'quiet', 'off'];
      const mode = order[(order.indexOf(sound?.settings.mode ?? 'full') + 1) % order.length];
      await setSound({mode});
      if (!sound) return;
      say(t('soundNow', mode === 'quiet' ? `${modeName(mode)} — ${t('quietNote')}` : mode === 'full' ? `${modeName(mode)} — ${t('fullNote')}` : modeName(mode)));
      if (!help.hidden) openHelp();
    },
  };
  // The shell's actions that work on this page; an agent's tos.keys.map lists only these (page-agent.mjs).
  function available() {
    const here = ['help', ...(sound ? ['sound'] : []), ...(reviewHere() ? ['review'] : []), ...(chronicle?.has() ? ['chronicle'] : [])];
    if (live) here.push('interface', 'interface-undo', 'interface-redo', 'path', ...(app.hub ? ['hub'] : []));
    return here;
  }
  const PLACE_SOUNDS = new Set(['review', 'interface', 'path', 'help', 'hub', 'chronicle']);

  let pending = {};
  let flushing = null;
  function count(id) {
    progress.uses = {...progress.uses, [id]: used(id) + 1};
    pending[id] = progress.uses[id];
    clearTimeout(flushing);
    flushing = setTimeout(async () => { const uses = pending; pending = {}; progress = {...await store.write({uses}).catch(() => progress), uses: {...progress.uses}}; }, 800);
  }
  async function go(id, by = 'person') {
    count(id);
    const own = extra.find(item => item.id === id);
    try {
      if (own) await own.run();
      else { await ACTIONS[id](); if (PLACE_SOUNDS.has(id)) sounding(binding(id)?.action, {by}); }
    } finally { render(); }
  }

  // Every chord of the keymap counts as a use; the shell's own chords are done here, from anywhere, also from a field.
  on(window, 'keydown', event => {
    if (event.repeat) return;
    const scopes = km.keymapScopes(document);
    const chord = km.eventChord(event);
    const found = keymap.bindings.find(item => item.scope !== 'hub' && scopes.includes(item.scope) && km.parseChord(km.remapped(item, personKeys())).map(km.chordText).includes(chord));
    if (!found) return;
    const by = event.tosAgent ? 'agent' : 'person';
    // A chord the page's owners do: its voice sounds with the key (only «полно» voices: moving about).
    if (found.owner !== SHELL_OWNER) { count(found.id); if (sound && sm.voiceForAction(soundContract, found.action)?.tier === 'full') sounding(found.action, {by}); return; }
    if (!available().includes(found.id)) return;
    if (found.agent === 'person-only' && event.tosAgent) return;
    event.preventDefault(); event.stopPropagation();
    void go(found.id, by);
  }, {capture: true});

  // ---------------------------------------------------------------- F1: every chord that works here
  const FAMILIES = [
    {title: 'familyAnywhere', test: item => item.scope === 'anywhere'},
    {title: 'familyReview', test: item => item.scope === 'review'},
    {title: 'familySpace', test: item => item.scope === 'space' && !/^(workplace)/.test(item.id)},
    {title: 'familyWorkplaces', test: item => /^workplace/.test(item.id)},
    {title: 'familyWorld', test: item => item.scope === 'world'},
  ];
  // F1 lists what can be done here: the shell's own actions this page has, the desk's keys where there is a desk, the
  // operator mode where it is loaded (as an agent's tos.keys.map does, page-agent.mjs).
  const OWNED = {
    [SHELL_OWNER]: item => available().includes(item.id),
    'access/web/src/public-research/act-desk.mjs': () => reviewHere(),
    'access/web/src/public-research/operator-mode.mjs': () => document.documentElement.dataset.tosOperator !== undefined,
    'access/web/src/public-research/action-layer.mjs': () => !!window.tosPublicResearch?.actions,
    // The world's keys are the home's (its Alt+W, the way back to it, is on every page).
    'access/web/src/home/world-keys.mjs': item => item.scope === 'anywhere' || !!window.tosWorld,
  };
  // The research page's own owners (the space, its workplaces) are here only on a page that has one; the home has none.
  const ownerHere = item => OWNED[item.owner]?.(item) ?? (item.owner.startsWith('access/web/src/public-research/') ? !!window.tosPublicResearch : true);
  function openHelp() {
    const scopes = km.keymapScopes(document);
    const keys = personKeys();
    const head = el('header', {className: 'help__head'},
      el('div', {}, el('p', {className: 'kicker', textContent: t('helpKicker')}), el('h2', {textContent: t('helpHead')})),
      el('div', {className: 'levels', role: 'radiogroup', ariaLabel: t('level')},
        ...[['novice', 'novice', 'noviceNote'], ['expert', 'expert', 'expertNote']].map(([id, name, note]) =>
          el('button', {type: 'button', className: `level${level() === id ? ' is-on' : ''}`, role: 'radio', ariaChecked: String(level() === id), title: t(note), textContent: t(name),
            onclick: async () => { progress = await store.write({level: id}).catch(() => ({...progress, level: id})); openHelp(); render(); }}))),
      el('button', {type: 'button', className: 'icon', title: t('close'), ariaLabel: t('close'), textContent: '×', onclick: closeHelp}));
    const sections = FAMILIES.map(family => {
      const rows = keymap.bindings.filter(item => family.test(item) && ownerHere(item));
      if (!rows.length) return null;
      return el('section', {className: 'family'}, el('h3', {textContent: t(family.title)}),
        el('ul', {}, ...rows.map(item => el('li', {className: scopes.includes(item.scope) ? 'is-here' : ''},
          kbd(km.remapped(item, keys)),
          el('span', {className: 'what', textContent: localeValue(item.label, lang())}),
          el('span', {className: 'why', textContent: item.agent === 'person-only' ? t('personOnly', localeValue(item.mnemonic, lang())) : localeValue(item.mnemonic, lang())})))));
    });
    const foot = el('footer', {className: 'help__foot'},
      el('p', {textContent: t('helpFoot')}),
      app?.hub ? el('a', {className: 'link', href: `${app.hub}?door=practice`, textContent: t('walkPath')}) : null);
    help.replaceChildren(head, el('div', {className: 'help__body'}, ...sections.filter(Boolean)), soundRow(), foot);
    help.hidden = false;
    help.querySelector('.level.is-on')?.focus();
  }
  function closeHelp() { help.hidden = true; }
  function soundRow() {
    if (!sound) return null;
    const now = sound.settings;
    const modes = el('div', {className: 'levels', role: 'radiogroup', ariaLabel: t('soundTitle')},
      ...Object.keys(soundContract.modes).map(id => el('button', {type: 'button', className: `level${now.mode === id ? ' is-on' : ''}`, role: 'radio',
        ariaChecked: String(now.mode === id), textContent: localeValue({ru: soundContract.modes[id].ru, en: soundContract.modes[id].en}, lang()), onclick: async () => { await setSound({mode: id}); openHelp(); }})));
    const volume = el('input', {type: 'range', min: 0, max: 1, step: 0.05, value: now.volume, ariaLabel: t('volume')});
    volume.oninput = () => sound.set({volume: Number(volume.value)});
    // The new loudness is set first (setSound applies it before it saves), then heard at once under the current mode:
    // muted stays muted, and only a later change of the settings can cancel the confirmation.
    volume.onchange = () => { const saving = setSound({volume: Number(volume.value)}); if (sound.settings.mode !== 'off') sound.play('sound-on', {force: true}); void saving; };
    const hand = el('input', {type: 'checkbox', checked: !!now.hand});
    hand.onchange = async () => { await setSound({hand: hand.checked}); if (hand.checked) sound.play('hand', {by: 'agent'}); };
    return el('section', {className: 'sound'}, el('h3', {textContent: t('soundTitle')}), modes,
      el('label', {className: 'sound__volume'}, `${t('volume')} `, volume), el('label', {}, hand, ` ${t('hand')}`),
      el('p', {className: 'why', textContent: t('soundNote')}));
  }
  on(window, 'keydown', event => { if (event.key === 'Escape' && !help.hidden) { event.preventDefault(); event.stopPropagation(); closeHelp(); } }, {capture: true});

  // ---------------------------------------------------------------- hints: one at a time, only while useful
  // Only in the application: the published site teaches by its own owners and keeps the visitor's screen clear.
  const HINTS = [
    {id: 'review', anchor: 'review', when: () => counts.open > 0 && !reviewSheet(), done: () => used('review') >= 2, text: () => t('hintReview', counts.open), chord: 'review'},
    {id: 'decide', anchor: 'review', when: () => !!reviewSheet() && counts.open > 0, done: () => used('accept') + used('reject') >= 2, text: () => t('hintDecide'), chord: 'accept'},
    {id: 'undo', anchor: 'interface-undo', when: () => counts.inForce > 0, done: () => used('interface-undo') >= 1, text: () => t('hintUndo'), chord: 'interface-undo'},
    {id: 'palette', anchor: 'help', when: () => !!page.desk && Date.now() - loaded > 90000, done: () => used('palette') >= 2, text: () => t('hintPalette'), chord: 'palette'},
    {id: 'help', anchor: 'help', when: () => Date.now() - loaded > 25000, done: () => used('help') >= 1, text: () => t('hintHelp'), chord: 'help'},
  ];
  const ASIDE_KEY = 'tos-app-hints-aside';
  const asideThisVisit = new Set((() => { try { return JSON.parse(sessionStorage.getItem(ASIDE_KEY) ?? '[]'); } catch { return []; } })());
  let lastInput = 0, shownThisPage = null;
  for (const type of ['pointerdown', 'keydown', 'wheel']) on(window, type, () => { lastInput = Date.now(); }, {capture: true, passive: true});
  const pathCardOpen = () => !!document.getElementById('tos-learn')?.shadowRoot?.querySelector('.card:not([hidden])');
  const quiet = item => item.id === 'review' || item.id === 'decide' || Date.now() - lastInput > 6000;
  function paintHint() {
    const silent = !live || level() !== 'novice' || !toast.hidden || !help.hidden || pathCardOpen();
    const current = silent ? null : HINTS.find(item => !item.done() && !progress.hints?.[item.id] && !asideThisVisit.has(item.id)
      && (shownThisPage === null || shownThisPage === item.id || item.id === 'review' || item.id === 'decide') && item.when() && quiet(item));
    if (!current) { hint.hidden = true; return; }
    shownThisPage ??= current.id;
    const anchor = strip.querySelector(`[data-item="${current.anchor}"]`) ?? strip;
    hint.replaceChildren(el('p', {}, el('span', {textContent: current.text()}), ' ', kbd(chordOf(current.chord))),
      el('div', {className: 'hint__row'},
        el('button', {type: 'button', className: 'link', textContent: t('later'), onclick: () => { asideThisVisit.add(current.id); try { sessionStorage.setItem(ASIDE_KEY, JSON.stringify([...asideThisVisit])); } catch { /* this page only */ } paintHint(); }}),
        el('button', {type: 'button', className: 'link', textContent: t('gotIt'), onclick: async () => {
          progress = await store.write({hints: {[current.id]: new Date().toISOString()}}).catch(() => ({...progress, hints: {...progress.hints, [current.id]: 'now'}})); paintHint(); }})));
    hint.hidden = false;
    const box = anchor.getBoundingClientRect();
    hint.style.left = `${Math.max(12, Math.min(innerWidth - 352, box.left + box.width / 2 - 170))}px`;
  }
  let resting = 0;
  const hintsLeft = () => live && level() === 'novice' && HINTS.some(item => !item.done() && !progress.hints?.[item.id] && !asideThisVisit.has(item.id));
  for (const type of ['pointerdown', 'keydown']) on(window, type, () => { if (!hintsLeft()) return; clearTimeout(resting); resting = setTimeout(paintHint, 6100); }, {passive: true});

  // ---------------------------------------------------------------- start
  const hideOwnToggle = () => { const root = document.getElementById('tos-interface-panel')?.shadowRoot;
    if (root && !root.querySelector('style[data-app]')) { const style = el('style', {textContent: '.tos-iface__toggle{display:none!important}'}); style.dataset.app = ''; root.append(style); } };
  // The map's own names and stars fade and glide all the time; reacting to them would lay out the page every frame.
  const SKY = '.tree-stars, .tree-clusters, .edge-labels, .tree-rules, .tree-sky';
  const fromSky = event => event.target instanceof Element && !!event.target.closest(SKY);
  let frame = 0, reviewOpen = false;
  observe(records => { if (records.every(fromSky)) return; cancelAnimationFrame(frame); frame = requestAnimationFrame(() => {
    const was = reviewOpen; reviewOpen = !!reviewSheet();
    if (was && !reviewOpen) void refresh();
    hideOwnToggle(); placeHost(); lift(); paintHint(); }); },
    document.body, {childList: true, subtree: true, attributes: true, attributeFilter: ['open', 'hidden']});
  // The language of the page changed: the strip speaks it at once, F1 when next opened.
  observe(() => void loadLocale(lang()).catch(() => {}).then(render), document.documentElement, {attributes: true, attributeFilter: ['lang']});
  observe(followTheme, document.documentElement, {attributes: true, attributeFilter: ['data-site-theme']});
  on(window, 'focus', () => void refresh());
  on(window, 'resize', () => { lift(); paintHint(); });
  let lifting = 0;
  const liftSoon = () => { if (!lifting) lifting = requestAnimationFrame(() => { lifting = 0; lift(); }); };
  on(document, 'animationend', event => { if (!fromSky(event)) liftSoon(); }, true);
  on(document, 'transitionend', event => { if (!fromSky(event) && (event.propertyName === 'transform' || event.propertyName === 'opacity')) liftSoon(); }, true);
  if (live) { later(paintHint, 25100); later(paintHint, 90100); }
  let leafSound = 0;
  on(document, 'tos-learn-progress', event => {
    const walked = Object.keys(progress.steps ?? {}).length, wasFinished = !!progress.finished;
    progress = {...progress, ...event.detail}; render();
    // The last leaf and the scroll arrive as two saves a moment apart: a leaf waits (listening.leaf_wait_ms), so the scroll replaces it.
    if (progress.finished && !wasFinished) { clearTimeout(leafSound); hear('path.finished'); }
    else if (Object.keys(progress.steps ?? {}).length > walked) { clearTimeout(leafSound); leafSound = setTimeout(() => hear('path.step'), listen.leaf_wait_ms); }
  });

  // A proposal arriving while the page is open sounds once (an agent's colour); the first count only sets the number.
  let unsubscribe = null;
  function connect(next = {}) {
    if (next.desk) page.desk = next.desk;
    if (next.acts && next.acts !== page.acts) {
      unsubscribe?.(); page.acts = next.acts;
      let first = true;
      const recount = async () => { const before = counts.open; await reviewCount(); render(); if (!first && counts.open > before) hear('journal.proposal', {by: 'agent'}); first = false; };
      unsubscribe = page.acts.subscribe?.(() => void recount()) ?? null;
      void recount();
      void chronicle?.connect(page.acts);
    }
    render();
  }

  await loadLocale(lang()).catch(() => {});
  progress = await store.read().catch(() => progress);
  // Each door keeps its own journal: the application's practice and work, each stand of the site.
  const door = app ? `app:${app.mode}` : `site:${location.pathname.split('/').filter(Boolean).find(part => !part.startsWith('__')) ?? 'home'}`;
  chronicle = mountChronicle({shadow, el, lang, store, live, door, hear, say: (text, action) => say(text, action), getJson,
    getProgress: () => progress, setProgress: next => { progress = {...progress, ...next}; }, onChange: () => render()});
  // The published site starts quiet until the visitor asks for more; the application keeps the person's own choice.
  sound?.set({...soundContract.defaults, ...(live ? {} : {mode: 'quiet'}), ...(progress.sound ?? {})});
  document.body.append(host);
  hideOwnToggle();
  page = {acts: null, desk: null};
  connect({acts, desk});
  void refresh();
  if (live) {
    // The interface stream tells only of changes (it opens with nothing); one the person made here sounded already.
    const stream = new EventSource('/__interface/v1/events'); streams.push(stream);
    stream.addEventListener('changed', () => void interfaceState().then(() => {
      render();
      if (Date.now() - ownChange > listen.own_change_ms) hear('interface.changed', {by: 'agent'});
    }));
    try { if (!sessionStorage.getItem('tos-app-woke')) { sessionStorage.setItem('tos-app-woke', '1'); setTimeout(() => hear('app.ready'), listen.wake_after_ms); } } catch { /* no session storage */ }
  }

  const api = Object.freeze({
    /** Say one line at the bottom, with an optional action {label, run}. */
    say: (text, action = null) => say(String(text), action),
    /** Connect the page's act journal and review desk once they exist ({acts, desk}). */
    connect,
    /** Add an item to the strip: {id, glyph(), label(), title(), run(), show?(), count?(), hot?()}; returns its removal. */
    addItem(item) {
      if (!item?.id || typeof item.run !== 'function' || allItems().some(other => other.id === item.id)) throw new TypeError('An item needs a new id and a run().');
      const own = {label: () => '', title: () => '', glyph: () => '•', ...item};
      extra.push(own); render();
      return () => { const at = extra.indexOf(own); if (at >= 0) extra.splice(at, 1); render(); };
    },
    /** Run a shell action by its keymap id, as a click on the strip would. */
    run: (id, by = 'person') => available().includes(id) || extra.some(item => item.id === id) ? go(id, by) : Promise.resolve(false),
    refresh, available, get live() { return live; }, get app() { return app; }, get counts() { return {...counts}; },
    get level() { return level(); },
    /** The chronicle (TOS-D-0102): open it, read what it holds. */
    get chronicle() { return chronicle; },
    /** Take the shell off the page: its strip, listeners, observers, streams and timers. */
    dispose() {
      life.abort(); for (const observer of observers) observer.disconnect(); for (const stream of streams) stream.close?.();
      for (const id of timers) clearTimeout(id); clearTimeout(say.timer); clearTimeout(flushing); clearTimeout(resting); clearTimeout(leafSound);
      unsubscribe?.(); chronicle?.dispose(); host.remove(); if (window.tosShell === api) { delete window.tosShell; delete window.tosSound; }
    },
  });
  window.tosShell = api;
  document.dispatchEvent(new CustomEvent('tos-shell-ready', {detail: {live}}));
  return api;
}
