// The palette page (TOS-D-0095): one self-contained HTML file that plays every voice of access/contracts/sound.v1.json
// with the real engine (access/web/src/sound.mjs), and a short scene of work in the Tree. It is built from the two
// files, never edited by hand:  node tools/sound/page.mjs <out.html>
import {readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const contract = readFileSync(join(here, '..', '..', '..', 'contracts', 'sound.v1.json'), 'utf8');
const engine = readFileSync(join(here, '..', '..', 'src', 'sound.mjs'), 'utf8').replace(/^export /gm, '');

/** The scene: a few minutes of work squeezed into seconds, as the person would hear it in «полно». */
export const SCENE = [
  [0, 'wake', 'Древо проснулось'], [2.4, 'place', 'Alt+R — рассмотрение'], [3.0, 'proposal', 'агент предлагает связь', 'agent'],
  [4.4, 'source', 'открыть «Федон»'], [5.2, 'star', 'звезда: Платон', 'person', 'plato'], [5.8, 'star', 'звезда: Лукреций', 'person', 'lucretius'],
  [6.5, 'nearer', 'ближе'], [7.6, 'accept', 'принять в канон'], [10.0, 'interface', 'агент меняет облик', 'agent'],
  [11.0, 'undo', 'Alt+Z — откат облика'], [12.0, 'redo', 'Alt+Shift+Z — вернуть'], [13.0, 'reject', 'отклонить другое предложение'],
  [14.2, 'nothing', 'откатывать нечего'], [15.0, 'hand', 'рука агента', 'agent'], [15.25, 'hand', 'рука агента', 'agent'], [15.5, 'hand', 'рука агента', 'agent'],
  [16.2, 'leaf', 'лист пути выучен'], [17.6, 'close', 'Esc'], [18.4, 'scroll', 'путь пройден'],
];

export function page() {
  return `<!DOCTYPE html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Звуковой язык Древа Софии</title>
<meta name="claude:search" content="Палитра звуков интерфейса Древа Софии: короткие процедурные звуки в пифагоровом строе, каждый со своим значением. Карточки голосов на тёмном звёздном фоне, у каждой кнопки прослушать от человека и от агента; сцена работы, режимы тишины и громкость. Сонификация, звуковой дизайн интерфейса, earcons.">
<style>
:root{color-scheme:dark;--ink:#e8e1d2;--mute:#9a927f;--gold:#d8b46a;--bg:#0d0f16;--card:#151824;--line:#262a3a}
*{box-sizing:border-box}body{margin:0;background:radial-gradient(1200px 600px at 70% -10%,#1b2033,transparent),var(--bg);color:var(--ink);font:16px/1.5 Georgia,'Times New Roman',serif}
main{max-width:980px;margin:0 auto;padding:40px 22px 80px}h1{font-weight:400;font-size:34px;margin:0 0 6px;letter-spacing:.01em}
.kicker{color:var(--gold);font:12px/1 system-ui,sans-serif;letter-spacing:.18em;text-transform:uppercase;margin:0 0 10px}
.lead{color:var(--mute);max-width:720px}.bar{display:flex;flex-wrap:wrap;gap:14px;align-items:center;margin:22px 0;padding:14px 16px;border:1px solid var(--line);border-radius:12px;background:#121522cc;position:sticky;top:8px;z-index:2;backdrop-filter:blur(6px)}
button{font:inherit;color:var(--ink);background:#1c2030;border:1px solid var(--line);border-radius:9px;padding:7px 13px;cursor:pointer}button:hover{border-color:var(--gold)}button:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
button.big{background:linear-gradient(#2a2416,#1d1a12);border-color:#5d4c27;color:#f1dcab}.seg button[aria-pressed=true]{border-color:var(--gold);color:var(--gold)}
label{font:14px system-ui,sans-serif;color:var(--mute);display:flex;gap:8px;align-items:center}input[type=range]{accent-color:var(--gold)}
h2{font-weight:400;font-size:22px;margin:34px 0 4px}.tier{color:var(--mute);font-size:14px;margin:0 0 12px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:12px}
.voice{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:14px 16px;display:grid;gap:6px;transition:border-color .3s}
.voice.on{border-color:var(--gold)}.voice h3{margin:0;font-weight:400;font-size:18px;display:flex;justify-content:space-between;gap:8px}
.voice .id{font:12px ui-monospace,monospace;color:var(--mute)}.voice p{margin:0;color:#c9c1ae;font-size:14.5px}
.voice .row{display:flex;gap:8px;flex-wrap:wrap;margin-top:4px}.voice .row button{font-size:13px;padding:5px 10px}
.from{font:12px system-ui,sans-serif;color:var(--mute)}
ol.scene{color:var(--mute);font:14px system-ui,sans-serif;columns:2;padding-left:20px}ol.scene li.now{color:var(--gold)}
footer{margin-top:40px;color:var(--mute);font-size:14px;border-top:1px solid var(--line);padding-top:16px}
@media (prefers-reduced-motion:reduce){.voice{transition:none}}
</style></head><body><main>
<p class="kicker">Древо Софии · TOS-D-0095</p>
<h1>Звуковой язык</h1>
<p class="lead">Каждый звук — одно значение, и звучит он от того, что произошло, а не от кнопки. Все ноты — из пифагорова строя
(чистые квинты 3:2 и кварты 4:3) в дорийском ладу на ре, поэтому голоса звучат одной семьёй. Всё синтезируется прямо в браузере:
ни одного сэмпла, ни одной библиотеки. Повтор звучит чуть иначе и тише — частое событие стихает до шёпота.</p>
<div class="bar">
  <button class="big" id="scene">▶ Сцена работы (20 с)</button>
  <span class="seg" role="group" aria-label="Режим"></span>
  <label>Громкость <input id="vol" type="range" min="0" max="1" step="0.05" value="0.6"></label>
  <label><input id="hand" type="checkbox"> рука агента</label>
</div>
<div id="voices"></div>
<h2>Сцена</h2><p class="tier">Несколько минут работы, сжатые в двадцать секунд. Сцена слушается режима: в «Тихо» звучит только главное, в «Полно» — всё; руку агента включает её флажок.</p><ol class="scene" id="steps"></ol>
<footer>Режим по умолчанию — «Тихо»: звучит только то, что ждёт человека или запечатывает канон. «Полно» добавляет звуки движения.
Рука агента включается отдельно. Действия агента звучат теми же голосами, но мягче, темнее и чуть справа.</footer>
</main>
<script type="module">
const contract = ${contract.trim()};
${engine}
const settings = {...contract.defaults, volume: 0.6};
const player = createPlayer(contract, {settings, world: () => ({reducedMotion: false, hidden: false})});
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const TIERS = [['quiet', 'Тихо — звучат по умолчанию', 'то, что ждёт человека или запечатывает канон'], ['full', 'Полно — звуки движения', 'включаются выбором «Полно»'], ['hand', 'Рука агента', 'отдельный переключатель; самый тихий звук']];
const cards = new Map();
function flash(id) { const card = cards.get(id); if (!card) return; card.classList.add('on'); setTimeout(() => card.classList.remove('on'), 700); }
function sound(id, by = 'person', key) { player.unlock(); const r = player.play(id, {by, key, force: true}); if (r.play) flash(id); return r; }
for (const [tier, title, note] of TIERS) {
  const box = el('section'); box.append(el('h2', {textContent: title}), el('p', {className: 'tier', textContent: note}));
  const grid = el('div', {className: 'grid'});
  for (const v of contract.voices.filter(v => v.tier === tier)) {
    const from = [...(v.actions ?? []), ...(v.events ?? [])].join(' · ');
    const row = el('div', {className: 'row'}, el('button', {textContent: '▶ человек', onclick: () => sound(v.id, 'person', 'k' + Math.random())}),
      el('button', {textContent: '▶ агент', onclick: () => sound(v.id, 'agent', 'k' + Math.random())}));
    const card = el('article', {className: 'voice'}, el('h3', {}, el('span', {textContent: v.ru}), el('span', {className: 'id', textContent: v.id})),
      el('p', {textContent: v.means_ru ?? v.means}), el('span', {className: 'from', textContent: from}), row);
    cards.set(v.id, card); grid.append(card);
  }
  box.append(grid); $('voices').append(box);
}
const seg = document.querySelector('.seg');
for (const [id, m] of Object.entries(contract.modes)) {
  const b = el('button', {textContent: m.ru, onclick: () => { player.set({mode: id}); paintMode(); if (id !== 'off') sound('sound-on'); }}); b.dataset.mode = id; seg.append(b);
}
function paintMode() { for (const b of seg.children) b.setAttribute('aria-pressed', String(b.dataset.mode === player.settings.mode)); }
paintMode();
$('hand').onchange = e => player.set({hand: e.target.checked});
$('vol').oninput = e => player.set({volume: Number(e.target.value)});
const SCENE = ${JSON.stringify(SCENE)};
for (const [, , text] of SCENE) $('steps').append(el('li', {textContent: text}));
$('scene').onclick = () => {
  player.unlock();
  const items = [...$('steps').children];
  SCENE.forEach(([at, id, , by = 'person', key], i) => setTimeout(() => {
    items.forEach(li => li.classList.remove('now')); items[i].classList.add('now');
    const r = player.play(id, {by, key}); if (r.play) flash(id);
  }, at * 1000));
};
window.tosSoundDemo = {contract, schedule, createOutput, plan, newMemory, SCENE, voiceById, seeded};
</script></body></html>
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = process.argv[2] ?? join(process.cwd(), 'tos-sound.html');
  writeFileSync(out, page());
  console.log(out);
}
