// The path of initiation: seven leaves on the real Tree. Each lesson is learned by doing it — the agent proposes, the
// person reads where it comes from, decides, sees the canon change, sees the interface change and takes it back. Each
// leaf leaves one rule in the scroll; a path once walked stays walked (~/.local/share/tos/learn.json).
//
// Served by the live dev server (access/app/learn/plugin.mjs) with no imports, in a shadow root of its own: the site's
// styles, whatever an interface edit makes them, do not reach it.
const API = '/__learn/v1/';
const LOCAL = 'tos-learn-progress';
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.flat().filter(child => child != null && child !== false));
  return node;
};
const sleep = ms => new Promise(ok => setTimeout(ok, ms));
const now = () => new Date().toISOString();
const json = async (path, body) => {
  const response = await fetch(path, body === undefined ? {cache: 'no-store', credentials: 'same-origin'} : {method: 'POST', credentials: 'same-origin',
    headers: {'content-type': 'application/json'}, body: JSON.stringify(body)});
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? `HTTP ${response.status}`);
  return data;
};

// ------------------------------------------------------------------ the lessons
// Each lesson: its leaf's name, what to do, why, how its completion is seen, and the rule it leaves in the scroll.
const LESSONS = [
  {id: 'welcome', leaf: 'Порог', title: 'Полигон',
    text: 'Перед вами настоящее Древо — но в копии. Здесь свой журнал и свой бонсай: что бы вы ни приняли и ни сломали, ваше рабочее Древо этого не увидит.',
    why: 'Один раз пройти руками — быстрее, чем прочитать десять страниц. Семь шагов, около десяти минут.',
    rule: 'Полигон — копия. Ошибка здесь ничего не стоит.',
    action: {label: 'Начать путь', run: async () => true}},
  {id: 'agent', leaf: 'Голос', title: 'Агент предлагает',
    text: 'Агент работает снаружи страницы и говорит с Древом через мост — как любой агент, по MCP. Он не правит Древо: он кладёт предложение в ваш журнал и ждёт.',
    why: 'Позовите учебного агента-связиста. Он найдёт место «Федона» о смерти как отделении души и место Лукреция о смерти как конце ощущения — связь, которой в Древе нет.',
    rule: 'Агент не меняет Древо. Он кладёт предложение в ваш журнал.',
    action: {label: 'Позвать агента-связиста', run: async state => {
      const answer = await json(`${API}agent`, {});
      state.proposal = answer.id; save();
      say(`Предложение ${answer.id} легло в журнал (запись № ${answer.seq}). Древо пока не изменилось.`);
      return true;
    }}},
  {id: 'desk', leaf: 'Стол', title: 'Откройте «Рассмотрение»',
    text: 'Всё, что ждёт вашего решения, собирается на столе рассмотрения. Откройте его так, как будете открывать всегда — одним сочетанием, из любого места, даже из поля ввода.',
    keys: ['Alt', 'R'], then: 'R — review; в русской раскладке это Alt+К. Или «Решения» на строке внизу',
    why: 'Число рядом с «Решения» на строке — сколько предложений ждёт. Всё остальное, что умеет стенд, — в палитре Ctrl+K, с клавишами рядом.',
    rule: 'Alt+R — рассмотрение, откуда угодно. Ctrl+K — все остальные действия.',
    hint: {label: 'Открыть за меня', run: () => window.tosPublicResearch?.desk?.openReview()},
    done: () => !!reviewSheet()},
  {id: 'provenance', leaf: 'Корень', title: 'Прочтите, откуда это',
    text: 'Прежде чем решать — кто предлагает и на каком основании. В карточке: вид правки («Связь»), сколько предложений, мест и независимых авторов, имя модели и сами места.',
    why: 'Группы одного автора или одной модели стол показывает первыми, как исключения: их стоит читать особенно внимательно.',
    rule: 'Сначала — кто и на каком основании. Одинокий автор — исключение, его читают первым.',
    spot: () => lessonGroup(),
    quiz: [
      {q: 'Кто автор этого предложения?', options: ['Само Древо', 'Учебный агент-связист', 'Вы'], answer: 1,
        right: 'Да: агент, его роль и модель записаны в предложении навсегда.', wrong: 'Посмотрите строку под заголовком карточки: там названы авторы и модели.'},
      {q: 'Что станет с Древом, если сейчас просто закрыть окно?', options: ['Связь появится сама', 'Ничего: это пока только предложение'], answer: 1,
        right: 'Верно. До «Принять» канон не меняется.', wrong: 'Нет: предложение ждёт решения сколько угодно.'},
    ]},
  {id: 'decide', leaf: 'Слово', title: 'Решите',
    text: 'Напишите причину своими словами — у какого места и почему — и решите прямо с клавиатуры: Ctrl+Enter — принять, Ctrl+Shift+Enter — отклонить. Отказ — тоже решение, и тоже урок.',
    keys: ['Ctrl', 'Enter'], then: 'принять; с Shift — отклонить; Alt+↓ — к следующему предложению',
    why: 'Без причины стол решения не примет: причина остаётся в журнале рядом с решением. Эти два сочетания агенту не доступны — решает только человек.',
    rule: 'Решение без причины не принимается. Ctrl+Enter — принять, с Shift — отклонить; решает только человек.',
    spot: () => lessonGroup()?.querySelector('input.ad-input') ?? lessonGroup(),
    done: async state => {
      const mine = await decisionOn(state.proposal);
      if (mine) { state.decision = mine; save(); }
      return !!mine;
    }},
  {id: 'canon', leaf: 'Плод', title: 'Канон изменился',
    text: state => state.decision === 'reject'
      ? 'Вы отклонили — и в бонсае ничего не появилось. Отказ записан в журнал с вашей причиной; агент его прочтёт.'
      : 'Применитель вписал связь в бонсай этой копии — bonsai/antiquity/objects.json — и карта уже рисует её между двумя прочтениями. Это случилось только потому, что вы нажали «Принять».',
    why: state => state.decision === 'reject'
      ? 'Хотите увидеть и путь принятия? Позовите агента ещё раз и примите.'
      : 'Закройте стол и посмотрите на карту Античности: новая нить «противопоставлено» идёт от «Федона» к Лукрецию. Изменение видно в git diff копии.',
    rule: 'Канон меняется только через «Принять» — и всегда виден в git diff.',
    action: {label: state => state.decision === 'reject' ? 'Позвать агента ещё раз' : null, run: async state => {
      const answer = await json(`${API}agent`, {});
      state.proposal = answer.id; state.decision = null; save(); go('desk'); return false;
    }},
    done: async state => {
      if (state.decision === 'reject') return 'wait';
      const {links = []} = await json(`/__bridge/v1/bonsai/antiquity/links`).catch(() => ({}));
      // A replay proposes the same pair again; the applier keeps the first accepted link, so the same kind and pair count.
      const place = p => !p ? null : JSON.stringify(p.loc !== undefined ? {w: p.w, loc: p.loc} : {w: p.w, u: [...(p.u ?? [])], ...(p.s !== undefined ? {s: p.s} : {}), ...(p.e !== undefined ? {e: p.e} : {})});
      const lesson = context.lesson;
      const same = lesson && (link => link.kind === lesson.kind && place(link.from) === place(lesson.from) && place(link.to) === place(lesson.to));
      return links.some(link => link.form === `act:${state.proposal}` || link.accepted?.proposal === state.proposal || (same && same(link)));
    }},
  {id: 'interface', leaf: 'Облик', title: 'Интерфейс меняется на лету',
    text: 'Облик стенда — не канон. Агент меняет его свободно: правит исходник сайта, страница обновляется сама, а каждая правка становится точкой в истории.',
    why: 'Попросите агента о маленькой правке и смотрите на верхнюю панель.',
    rule: 'Интерфейс агент меняет свободно: каждая правка — точка, к которой можно вернуться.',
    action: {label: 'Попросить: «золотую черту под панелью»', run: async state => {
      const answer = await json(`${API}interface`, {});
      state.edit = answer.commit; save();
      say('Правка записана коммитом интерфейса. «Облик» на строке внизу (Alt+I) показывает её первой.');
      return true;
    }},
    spot: () => document.getElementById('research-bar')},
  {id: 'rollback', leaf: 'Возврат', title: 'Откатите',
    text: 'Нажмите Alt+Z — откатить последнюю правку облика (или ↶ на строке внизу). Черта исчезнет — а сам откат станет записью, которую можно вернуть: Alt+Shift+Z.',
    keys: ['Alt', 'Z'], then: 'Z — как отмена; Shift — обратное: вернуть',
    why: 'Канон так не откатывается: он меняется только через «Принять». Alt+I открывает всю историю облика — к любой точке.',
    rule: 'Alt+Z — откат облика, Alt+Shift+Z — вернуть. Канон меняется только через «Принять».',
    spot: () => document.getElementById('tos-app-shell')?.shadowRoot?.querySelector('[data-item="interface-undo"]') ?? null,
    done: async state => {
      const snapshot = await json('/__interface/v1/state').catch(() => null);
      const edit = snapshot?.commits?.find(commit => commit.sha === state.edit || commit.subject?.startsWith('Учебная правка'));
      return !!edit && !edit.active;
    }},
];
const LEAVES = LESSONS.filter(lesson => lesson.id !== 'welcome');

// ------------------------------------------------------------------ state
const state = Object.assign({current: 'welcome', proposal: null, decision: null, edit: null, open: null, quiz: {}},
  JSON.parse(localStorage.getItem(LOCAL) ?? '{}'));
let progress = {steps: {}, finished: null};
let context = {practice: false, hub: null};
function save() { localStorage.setItem(LOCAL, JSON.stringify(state)); }
async function remember(update) {
  progress = await json(`${API}progress`, update).catch(() => ({...progress, ...update, steps: {...progress.steps, ...update.steps}}));
  // The application's strip shows the path's leaves.
  document.dispatchEvent(new CustomEvent('tos-learn-progress', {detail: {steps: progress.steps, finished: progress.finished}}));
}

// ------------------------------------------------------------------ the page
const reviewSheet = () => [...document.querySelectorAll('dialog.ad-sheet[open]')].find(dialog => /Рассмотрение|Review/.test(dialog.querySelector('h2')?.textContent ?? ''));
function lessonGroup() {
  const sheet = reviewSheet(); if (!sheet) return null;
  const groups = [...sheet.querySelectorAll('.ad-group')];
  return groups.find(group => /Связь|Link/.test(group.querySelector('h3')?.textContent ?? '') && /tutor|сценарий/.test(group.textContent)) ?? groups[0] ?? null;
}
// The person's decision on one proposal, whatever it was: the history fold carries rejections too (the decided view
// lists accepted proposals only).
async function decisionOn(proposal) {
  if (!proposal) return null;
  const answer = await json('/__bridge/v1/query', {view: 'history', id: proposal}).catch(() => null);
  const decision = answer?.decision?.decision ?? null;
  return decision && decision !== 'defer' ? decision : null;
}

// ------------------------------------------------------------------ the guide's own surface
const host = el('div', {id: 'tos-learn'});
const shadow = host.attachShadow({mode: 'open'});
shadow.append(el('link', {rel: 'stylesheet', href: '/__learn/learn.css'}));
const spot = el('div', {className: 'spot', hidden: true});
const card = el('section', {className: 'card', ariaLive: 'polite'});
// The map keeps its names from under the card (sky.mjs reads `data-sky-obstacle` through this host).
host.dataset.skyObstacles = ''; card.dataset.skyObstacle = '';
const badge = el('button', {type: 'button', className: 'badge', title: 'Путь посвящения и свиток'});
const toast = el('p', {className: 'toast', role: 'status', hidden: true});
shadow.append(spot, card, badge, toast);

function sprout(done, size = 64) {
  // A sapling of seven leaves; each walked lesson lights one, the whole path makes it bloom.
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 64 64'); svg.setAttribute('width', size); svg.setAttribute('height', size); svg.classList.add('sprout');
  const leaves = [[32, 14, 0], [22, 22, -40], [42, 22, 40], [18, 33, -60], [46, 33, 60], [24, 44, -70], [40, 44, 70]];
  svg.innerHTML = `<path class="stem" d="M32 60 C31 48 33 36 32 16"/><path class="stem" d="M32 46 C28 42 25 40 22 38"/><path class="stem" d="M32 40 C36 36 40 34 44 32"/>` +
    leaves.map(([x, y, r], i) => `<ellipse class="leaf${i < done ? ' on' : ''}" cx="${x}" cy="${y}" rx="4.4" ry="7" transform="rotate(${r} ${x} ${y})"/>`).join('') +
    (done >= leaves.length ? '<circle class="bloom" cx="32" cy="9" r="4.2"/>' : '');
  return svg;
}
const doneCount = () => LEAVES.filter(lesson => progress.steps[lesson.id]).length;
const value = (field, ...args) => typeof field === 'function' ? field(...args) : field;

function say(text) {
  // Inside the application its strip has the one voice at the bottom; the path speaks through it.
  if (document.getElementById('tos-app-shell')) { document.dispatchEvent(new CustomEvent('tos-app-say', {detail: {text}})); return; }
  toast.textContent = text; toast.hidden = false;
  clearTimeout(say.timer); say.timer = setTimeout(() => { toast.hidden = true; }, 6000);
}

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
  // A modal sheet makes the rest of the page inert; the guide moves into the sheet to stay at hand.
  const modal = topModal();
  const parent = modal ?? document.body;
  if (host.parentNode !== parent) parent.append(host);
}

function placeSpot() {
  const lesson = LESSONS.find(item => item.id === state.current);
  const target = state.open && lesson?.spot?.();
  if (!target) { spot.hidden = true; return; }
  const box = target.getBoundingClientRect();
  if (!box.width && !box.height) { spot.hidden = true; return; }
  Object.assign(spot.style, {left: `${box.left - 8}px`, top: `${box.top - 8}px`, width: `${box.width + 16}px`, height: `${box.height + 16}px`});
  spot.hidden = false;
}

// The card keeps clear of what the stand itself shows: above the controls card at the bottom, and below the map's own
// tools (zoom, fit) at the right — or to their left where that leaves too little room. No lesson has to be closed to zoom.
// After the card has found its place the map is told once, only if the place changed, so its names step aside.
let told = '';
function keepClear() {
  watchColumn(); placeCard();
  const box = card.hidden ? null : card.getBoundingClientRect();
  const place = box ? [box.left, box.top, box.right, box.bottom].map(Math.round).join() : '';
  if (place !== told) { told = place; dispatchEvent(new Event('tos-sky-obstacles')); }
}

function placeCard() {
  card.style.maxHeight = ''; card.style.right = ''; card.style.bottom = '';
  if (card.hidden) return;
  // Below: the stand's own card of the controls (first visit) — the lesson stands above it, not over its end.
  // …and above the application's strip, wherever the card has moved to (beside a column it comes over the strip).
  const below = () => [document.querySelector('.ps-controls:not([hidden])'), document.getElementById('tos-app-shell')?.shadowRoot?.querySelector('.strip')]
    .map(node => node?.getBoundingClientRect()).filter(box => box?.width);
  let c = card.getBoundingClientRect();
  const raise = () => {
    for (const box of below()) {
      if (!(c.left < box.right && c.right > box.left && c.bottom > box.top)) continue;
      const bottom = Math.round(innerHeight - box.top + 12);
      // Raised, it keeps its head on screen: the height shrinks to the room left above, and the card scrolls inside.
      card.style.bottom = `${bottom}px`; card.style.maxHeight = `${Math.max(160, innerHeight - bottom - 22)}px`; c = card.getBoundingClientRect();
    }
  };
  raise();
  // Right: the open reading column (a chosen star's sheet) is what the person reads; the lesson stands left of it.
  const column = document.querySelector('#tree .ps-column')?.getBoundingClientRect();
  if (column?.width > 40 && getComputedStyle(document.querySelector('#tree .ps-column')).visibility !== 'hidden'
      && c.left < column.right && c.right > column.left && column.left - 24 >= c.width) {
    card.style.right = `${Math.round(innerWidth - column.left + 12)}px`; c = card.getBoundingClientRect(); raise(); return;
  }
  const t = document.querySelector('.ps-map-tools')?.getBoundingClientRect();
  if (!t?.width || c.right < t.left || c.left > t.right || c.top > t.bottom) return;
  const bottom = parseFloat(card.style.bottom) || 22;
  const room = innerHeight - bottom - (t.bottom + 12);
  // Beside the tools only where the whole card fits there (on a phone the tools are a row and there is no «beside»);
  // otherwise it shortens to the room below them, never under 160 px, and scrolls inside.
  if (room >= 300 || t.left - 24 < c.width) card.style.maxHeight = `${Math.max(160, Math.min(room, parseFloat(card.style.maxHeight) || room))}px`;
  else card.style.right = `${Math.round(innerWidth - t.left + 12)}px`;
}

function render() {
  placeHost();
  const count = doneCount();
  badge.replaceChildren(sprout(count, 40), el('span', {className: 'badge__count', textContent: progress.finished ? 'свиток' : `${count}/${LEAVES.length}`}));
  badge.hidden = true; // the application's strip carries the sprout (Alt+L)
  card.hidden = !state.open;
  if (state.open === 'scroll') { card.replaceChildren(...scroll()); placeSpot(); keepClear(); return; }
  if (!state.open) { placeSpot(); keepClear(); return; }
  const lesson = LESSONS.find(item => item.id === state.current) ?? LESSONS[0];
  const index = LEAVES.indexOf(lesson);
  const head = el('header', {className: 'card__head'},
    sprout(count, 46),
    el('div', {},
      el('p', {className: 'card__kicker', textContent: index < 0 ? 'Путь посвящения' : `Лист ${index + 1} из ${LEAVES.length} · ${lesson.leaf}`}),
      el('h2', {textContent: lesson.title})),
    el('button', {type: 'button', className: 'icon', title: 'Свернуть', textContent: '–', onclick: () => { state.open = null; save(); render(); }}));
  const body = [el('p', {className: 'card__text', textContent: value(lesson.text, state)})];
  if (lesson.keys) body.push(el('p', {className: 'card__keys'}, ...lesson.keys.flatMap((key, i) => [i ? el('span', {textContent: '+'}) : null, el('kbd', {textContent: key})]), el('span', {textContent: ` — ${lesson.then}`})));
  const why = value(lesson.why, state);
  if (why) body.push(el('p', {className: 'card__why', textContent: why}));
  if (lesson.quiz) body.push(...lesson.quiz.map((item, qi) => quiz(lesson, item, qi)));
  const row = el('div', {className: 'card__row'});
  const actionLabel = lesson.action && value(lesson.action.label, state);
  if (actionLabel) {
    const button = el('button', {type: 'button', className: 'primary', textContent: actionLabel});
    button.onclick = async () => {
      button.disabled = true; button.textContent = 'Делаю…';
      try { if (await lesson.action.run(state)) await complete(lesson); }
      catch (error) { say(`Не получилось: ${error.message}`); button.disabled = false; button.textContent = actionLabel; }
    };
    row.append(button);
  }
  if (lesson.hint) row.append(el('button', {type: 'button', className: 'quiet', textContent: lesson.hint.label, onclick: lesson.hint.run}));
  if (lesson.quiz && lesson.quiz.every((item, qi) => state.quiz[`${lesson.id}.${qi}`] === item.answer))
    row.append(el('button', {type: 'button', className: 'primary', textContent: 'Дальше', onclick: () => complete(lesson)}));
  if (lesson.done && !lesson.quiz) row.append(el('span', {className: 'card__waiting', textContent: 'жду, когда вы это сделаете…'}));
  const foot = el('footer', {className: 'card__foot'},
    el('button', {type: 'button', className: 'link', textContent: 'Свиток', onclick: () => { state.open = 'scroll'; save(); render(); }}),
    context.hub ? el('a', {className: 'link', href: context.hub, textContent: 'К дверям'}) : null);
  card.replaceChildren(head, ...body, row, foot);
  placeSpot(); keepClear();
}

function quiz(lesson, item, qi) {
  const key = `${lesson.id}.${qi}`, chosen = state.quiz[key];
  const box = el('fieldset', {className: 'quiz'}, el('legend', {textContent: item.q}));
  item.options.forEach((option, oi) => {
    const b = el('button', {type: 'button', className: `quiz__option${chosen === oi ? (oi === item.answer ? ' is-right' : ' is-wrong') : ''}`, textContent: option});
    b.onclick = () => { state.quiz[key] = oi; save(); void remember({quiz: {[key]: oi === item.answer}}); render(); };
    box.append(b);
  });
  if (chosen !== undefined) box.append(el('p', {className: chosen === item.answer ? 'quiz__right' : 'quiz__wrong', textContent: chosen === item.answer ? item.right : item.wrong}));
  return box;
}

function scroll() {
  const count = doneCount();
  const head = el('header', {className: 'card__head'}, sprout(count, 46),
    el('div', {}, el('p', {className: 'card__kicker', textContent: progress.finished ? `Путь пройден ${new Date(progress.finished).toLocaleDateString('ru')}` : `${count} из ${LEAVES.length} листьев`}),
      el('h2', {textContent: progress.finished ? 'Свиток садовника' : 'Свиток'})),
    el('button', {type: 'button', className: 'icon', title: 'Свернуть', textContent: '–', onclick: () => { state.open = null; save(); render(); }}));
  const list = el('ol', {className: 'scroll'}, ...LESSONS.map(lesson => el('li', {className: progress.steps[lesson.id] || lesson.id === 'welcome' && count ? 'is-learned' : ''},
    el('strong', {textContent: lesson.leaf}), el('span', {textContent: lesson.rule}))));
  const row = el('div', {className: 'card__row'});
  if (context.practice && !progress.finished) row.append(el('button', {type: 'button', className: 'primary', textContent: 'Продолжить путь', onclick: () => { state.open = 'lesson'; save(); render(); }}));
  if (!context.practice && !progress.finished && context.hub) row.append(el('a', {className: 'primary', href: `${context.hub}?door=practice`, textContent: 'Пройти путь на полигоне'}));
  if (context.practice && progress.finished && context.hub) row.append(el('a', {className: 'primary', href: `${context.hub}?door=work`, textContent: 'К своему Древу'}));
  if (context.practice && progress.finished) row.append(el('button', {type: 'button', className: 'quiet', textContent: 'Пройти ещё раз', onclick: () => { Object.assign(state, {current: 'welcome', open: 'lesson', proposal: null, decision: null, edit: null, quiz: {}, replay: true}); save(); render(); void watch(); }}));
  return [head, progress.finished ? el('p', {className: 'card__text', textContent: 'Семь правил, которые держат Древо. Они всегда здесь: Alt+L или росток на строке приложения.'}) : null, list, row].filter(Boolean);
}

async function complete(lesson) {
  await remember({steps: {[lesson.id]: progress.steps[lesson.id] ?? now()}});
  const next = LESSONS[LESSONS.indexOf(lesson) + 1];
  if (lesson.id !== 'welcome') celebrate(lesson);
  if (next) go(next.id);
  else { await remember({finished: progress.finished ?? now()}); state.open = 'scroll'; state.replay = false; save(); render(); }
}
function go(id) { state.current = id; state.open = state.open === 'scroll' ? 'scroll' : 'lesson'; save(); render(); }
function celebrate(lesson) {
  say(`Лист «${lesson.leaf}» распустился. В свиток: ${lesson.rule}`);
  card.classList.remove('is-glow'); void card.offsetWidth; card.classList.add('is-glow');
}

const openPath = () => { state.open = state.open ? null : progress.finished || !context.practice ? 'scroll' : 'lesson'; save(); render(); };
badge.onclick = openPath;
document.addEventListener('tos-app-path', openPath);

// ------------------------------------------------------------------ watching the page
let checking = false;
async function check() {
  if (checking) return; checking = true;
  try {
    const lesson = LESSONS.find(item => item.id === state.current);
    if (context.practice && lesson?.done) {
      const result = await lesson.done(state);
      if (result === true && state.current === lesson.id) await complete(lesson);
    }
  } finally { checking = false; }
}
// The lessons that wait for the person's act are checked each second, only on the practice ground and only while a walk
// is under way (the first one, or a replay of the walked path); elsewhere nothing runs while nothing changes.
let watching = false;
async function watch() {
  if (watching) return; watching = true;
  try { while (context.practice && (!progress.finished || state.replay)) { await sleep(1000); await check(); } }
  finally { watching = false; }
}
let frame = 0;
// Not for the map's own stars and names, which it hides and shows many times a frame while it moves (SKY below).
new MutationObserver(records => { if (records.every(record => record.target instanceof Element && !!record.target.closest(SKY))) return;
  cancelAnimationFrame(frame); frame = requestAnimationFrame(() => { placeHost(); placeSpot(); keepClear(); }); })
  .observe(document.body, {subtree: true, childList: true, attributes: true, attributeFilter: ['open', 'hidden', 'data-reading', 'data-sheet']});
// The reading column and the card change size without a change the observer above sees (another item in the column,
// a lesson's next step): the card finds its place again then too.
const sized = typeof ResizeObserver === 'function'
  ? new ResizeObserver(() => { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => { placeHost(); placeSpot(); keepClear(); }); }) : null;
let sizedColumn = null;
const watchColumn = () => { const column = document.querySelector('#tree .ps-column');
  if (!sized || !column || column === sizedColumn) return; if (sizedColumn) sized.unobserve(sizedColumn); sizedColumn = column; sized.observe(column); };
sized?.observe(card);
addEventListener('resize', () => { placeSpot(); keepClear(); }); // Once a frame at most, and never for the map's own fading names (see the shell): a zoom ends hundreds of transitions.
let clearing = 0; const SKY = '.tree-stars, .tree-clusters, .edge-labels, .tree-rules, .tree-sky';
for (const type of ['animationend', 'transitionend']) document.addEventListener(type, event => {
  if (event.target instanceof Element && event.target.closest(SKY)) return;
  if (!clearing) clearing = requestAnimationFrame(() => { clearing = 0; keepClear(); });
}, true); addEventListener('scroll', placeSpot, true);

(async () => {
  context = await json(`${API}context`).catch(() => context);
  progress = await json(`${API}progress`).catch(() => progress);
  // A ground begun anew (the hub's reset) has no proposal or edit of an older one: the lesson in flight starts over,
  // while the path walked stays in progress.
  if (context.ground && state.ground !== context.ground) {
    Object.assign(state, {ground: context.ground, current: 'welcome', proposal: null, decision: null, edit: null, quiz: {}, replay: false});
    if (state.open === 'lesson') state.open = null;
    save();
  }
  const asked = new URLSearchParams(location.search).has('learn');
  if (state.open === null && context.practice && (asked || !progress.finished || state.replay) && !state.dismissed) state.open = 'lesson';
  if (!context.practice && state.open === 'lesson') state.open = null;
  // A lesson open on a path already walked (?learn=1 from the hub, a ground begun anew) is a replay: its checks run.
  if (context.practice && progress.finished && state.open === 'lesson' && !state.replay) { state.replay = true; save(); }
  document.body.append(host);
  render();
  void watch();
})();
