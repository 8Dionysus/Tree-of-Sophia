// The panel «Интерфейс» (TOS-D-0090): every change an agent made to how the stands look, and the way back. Served by the
// live dev server only, outside the interface's own paths, with no imports, so a broken interface edit cannot break it.
const API = '/__interface/v1/';
const OPEN = 'tos-interface-panel-open';
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter(child => child != null));
  return node;
};
const time = iso => new Date(iso).toLocaleTimeString('ru', {hour: '2-digit', minute: '2-digit'});
const day = iso => new Date(iso).toLocaleDateString('ru', {day: 'numeric', month: 'short'});

// The panel lives in its own shadow root: the site's styles, whatever an edit makes them, do not reach it.
const host = el('div', {id: 'tos-interface-panel'});
const shadow = host.attachShadow({mode: 'open'});
shadow.append(el('link', {rel: 'stylesheet', href: '/__interface/panel.css'}));
const root = el('aside', {className: 'tos-iface', ariaLabel: 'Правки интерфейса'});
const toggle = el('button', {type: 'button', className: 'tos-iface__toggle', title: 'Правки интерфейса и откат'});
const body = el('div', {className: 'tos-iface__body'});
const notice = el('p', {className: 'tos-iface__notice', role: 'status'});
root.append(toggle, body);
shadow.append(root);
document.body.append(host);

let state = null;
let busy = false;
let open = sessionStorage.getItem(OPEN) === '1';

async function call(path, payload) {
  busy = true;
  render();
  try {
    const response = await fetch(API + path, payload === undefined ? {cache: 'no-store'} : {
      method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) { notice.textContent = data.error + (data.paths?.length ? ` (${data.paths.join(', ')})` : ''); return; }
    if (payload !== undefined) {
      state = data.state;
      notice.textContent = data.result.commit ? 'Готово. Страница обновится сама.' : 'Менять нечего.';
    } else state = data;
  } catch {
    notice.textContent = 'Нет связи с живым сервером интерфейса.';
  } finally {
    busy = false;
    render();
  }
}

function render() {
  const commits = state?.commits ?? [];
  const inForce = commits.filter(commit => commit.active && commit.kind !== 'undo').length;
  toggle.textContent = `Интерфейс · ${inForce}${state?.pending.interface.length ? ' ✎' : ''}`;
  toggle.setAttribute('aria-expanded', String(open));
  root.classList.toggle('is-open', open);
  root.classList.toggle('is-busy', busy);
  if (!open) return;
  const head = el('header', {className: 'tos-iface__head'},
    el('strong', {textContent: 'Правки интерфейса'}),
    el('button', {type: 'button', textContent: 'Откатить последнюю', disabled: busy || !inForce,
      onclick: () => call('undo', {})}));
  const pending = state?.pending.interface.length ? (() => {
    const words = el('input', {type: 'text', placeholder: 'что поменялось', className: 'tos-iface__words'});
    return el('section', {className: 'tos-iface__pending'},
      el('p', {textContent: `Не зафиксировано: ${state.pending.interface.length} файл(ов) интерфейса.`}),
      el('form', {onsubmit: event => { event.preventDefault(); call('commit', {subject: words.value || 'правка интерфейса'}); }},
        words, el('button', {type: 'submit', textContent: 'Зафиксировать', disabled: busy})));
  })() : null;
  const canon = state?.pending.canon.length ? el('p', {className: 'tos-iface__canon',
    textContent: `Канон (${state.pending.canon.length} файл.) здесь не откатывается: он меняется только через «Принять».`}) : null;
  const list = el('ol', {className: 'tos-iface__list'});
  for (const commit of commits) {
    const kind = commit.kind === 'edit' ? '' : commit.kind === 'undo' ? '↶ ' : '↷ ';
    const actions = el('span', {className: 'tos-iface__actions'});
    if (commit.kind === 'undo' && commit.active) actions.append(el('button', {type: 'button', textContent: 'Вернуть',
      title: 'Отменить этот откат', disabled: busy, onclick: () => call('redo', {sha: commit.sha})}));
    if (commit.sha !== state.head) actions.append(el('button', {type: 'button', textContent: 'К этой точке',
      title: 'Вернуть интерфейс к состоянию сразу после этой правки', disabled: busy, onclick: () => call('rollback', {to: commit.sha})}));
    list.append(el('li', {className: `tos-iface__item${commit.active ? '' : ' is-cancelled'}`},
      el('span', {className: 'tos-iface__when', textContent: `${day(commit.at)} ${time(commit.at)}`}),
      el('span', {className: 'tos-iface__subject', textContent: kind + commit.subject,
        title: `${commit.short} · ${commit.files.join(', ')}`}),
      actions));
  }
  if (state?.base) list.append(el('li', {className: 'tos-iface__item is-base'},
    el('span', {className: 'tos-iface__when', textContent: ''}),
    el('span', {className: 'tos-iface__subject', textContent: 'До всех правок'}),
    el('span', {className: 'tos-iface__actions'}, el('button', {type: 'button', textContent: 'К этой точке', disabled: busy,
      onclick: () => call('rollback', {to: state.base})}))));
  if (!commits.length) list.append(el('li', {className: 'tos-iface__empty', textContent: 'Правок интерфейса пока нет. Скажите агенту, что поменять.'}));
  body.replaceChildren(...[head, notice, pending, canon, list].filter(Boolean));
}

toggle.addEventListener('click', () => {
  open = !open;
  sessionStorage.setItem(OPEN, open ? '1' : '0');
  render();
  if (open) call('state');
});
// An agent commits from its own shell; the server tells the panel, which refreshes itself.
new EventSource(API + 'events').addEventListener('changed', () => { if (!busy) call('state'); });
call('state');
