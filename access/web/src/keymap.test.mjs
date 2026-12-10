import {expect, test} from 'vitest';
import keymap from '../../contracts/keymap.v1.json' with {type: 'json'};
import pageCommands from '../../contracts/page-commands.v1.json' with {type: 'json'};
import {DEFAULT_KEYS} from './public-research/control-prefs.mjs';
import {bindingFor, chordLabel, chordsByAction, eventChord, keymapProblems, parseChord, remapped, pressChord} from './keymap.mjs';

test('the registry has no clash, no chord the system owns and no bound reserved chord', () => {
  expect(keymapProblems(keymap)).toEqual([]);
});

test('a clash where scopes meet is found, and so is a chord the browser owns', () => {
  const broken = structuredClone(keymap);
  broken.bindings.push({...broken.bindings.find(b => b.id === 'review'), id: 'twin', action: 'other', scope: 'space'});
  broken.bindings.push({...broken.bindings.find(b => b.id === 'review'), id: 'menu-thief', chord: 'Alt+KeyF', action: 'x'});
  const problems = keymapProblems(broken);
  expect(problems.some(p => p.includes('review and twin'))).toBe(true);
  expect(problems.some(p => p.includes('Alt+KeyF') && p.includes('Chromium'))).toBe(true);
});

test('every key of the stand is in the registry with its default chord', () => {
  const remaps = new Map(keymap.bindings.filter(b => b.remap).map(b => [b.remap, b]));
  for (const [name, code] of Object.entries(DEFAULT_KEYS)) {
    expect(remaps.has(name), name).toBe(true);
    expect(parseChord(remaps.get(name).chord)[0].code).toBe(code);
  }
  expect(remapped(remaps.get('layer'), {layer: 'KeyY'})).toBe('KeyY');
  expect(remapped(remaps.get('palette'), {palette: 'KeyP'})).toBe('Ctrl+KeyP');
  // The Shift form of a remapped key follows it (public-space reads keys.bench for both).
  expect(remapped(keymap.bindings.find(b => b.id === 'bench-open'), {bench: 'KeyN'})).toBe('Shift+KeyN');
});

test('every binding names a page command that exists, or an owner of its own, and a touch form', () => {
  const commands = new Set(pageCommands.commands.map(c => c.command_id));
  for (const binding of keymap.bindings) {
    if (binding.action.startsWith('tos.page.')) expect(commands.has(binding.action), binding.action).toBe(true);
    expect(binding.touch, binding.id).toBeTruthy();
    expect(['press', 'person-only'].includes(binding.agent) || binding.agent.startsWith('tool:'), binding.id).toBe(true);
  }
  expect(keymap.bindings.filter(b => b.agent === 'person-only').map(b => b.id).sort()).toEqual(['accept', 'reject']);
});

test('a keydown finds its binding only in a scope it works in, ⌘ counting as Ctrl', () => {
  const alt = {code: 'KeyR', altKey: true, ctrlKey: false, metaKey: false, shiftKey: false};
  expect(eventChord(alt)).toBe('Alt+KeyR');
  expect(bindingFor(keymap, alt, ['anywhere'])?.id).toBe('review');
  expect(bindingFor(keymap, {code: 'KeyK', metaKey: true}, ['anywhere'])?.id).toBe('palette');
  expect(bindingFor(keymap, {code: 'Digit3', altKey: true}, ['space'])?.id).toBe('workplace');
  expect(bindingFor(keymap, {code: 'KeyL'}, ['anywhere'])).toBe(null);
  expect(chordsByAction(keymap).get('tos.app.review')).toEqual(['Alt+KeyR']);
});

test('a chord is written with both letters of its key', () => {
  expect(chordLabel('Alt+KeyR')).toEqual({keys: ['Alt', 'R'], russian: 'К'});
  expect(chordLabel('Ctrl+Shift+Enter')).toEqual({keys: ['Ctrl', 'Shift', 'Enter'], russian: null});
  expect(chordLabel('Alt+Digit1..9').keys).toEqual(['Alt', '1…9']);
});

test('an agent\'s Escape closes the nearest open dialog through a cancel its owner may refuse', () => {
  class Target extends EventTarget { contains(node) { return node === this; } }
  globalThis.KeyboardEvent ??= class extends Event { constructor(type, {key, code, ...init} = {}) { super(type, init); Object.assign(this, {key, code}); } };
  const dialog = Object.assign(new Target(), {open: true, close() { this.open = false; }});
  const doc = {activeElement: dialog, body: dialog, querySelectorAll: () => [dialog].filter(d => d.open)};
  expect(pressChord(doc, 'Escape')).toMatchObject({handled: true, closed: true});
  const kept = Object.assign(new Target(), {open: true, close() { this.open = false; }});
  kept.addEventListener('cancel', event => event.preventDefault());
  expect(pressChord({activeElement: kept, body: kept, querySelectorAll: () => [kept]}, 'Escape')).toMatchObject({closed: false});
  expect(kept.open).toBe(true);
});
