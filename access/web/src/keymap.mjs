// The keymap (access/contracts/keymap.v1.json, TOS-D-0093): one registry of chords for the person, the palette and
// agents. This module reads chords, matches them to events, names them in both layouts and checks a registry for
// clashes. It imports nothing, so the application's own layer (access/app/learn) can load it as it is.

const RUSSIAN = {KeyQ:'Й',KeyW:'Ц',KeyE:'У',KeyR:'К',KeyT:'Е',KeyY:'Н',KeyU:'Г',KeyI:'Ш',KeyO:'Щ',KeyP:'З',BracketLeft:'Х',BracketRight:'Ъ',
  KeyA:'Ф',KeyS:'Ы',KeyD:'В',KeyF:'А',KeyG:'П',KeyH:'Р',KeyJ:'О',KeyK:'Л',KeyL:'Д',Semicolon:'Ж',Quote:'Э',
  KeyZ:'Я',KeyX:'Ч',KeyC:'С',KeyV:'М',KeyB:'И',KeyN:'Т',KeyM:'Ь',Comma:'Б',Period:'Ю',Backquote:'Ё'};
const SIGN = {Slash:'/',Backslash:'\\',Period:'.',Comma:',',Semicolon:';',Quote:'\'',BracketLeft:'[',BracketRight:']',Minus:'−',Equal:'+',
  Backquote:'`',Enter:'Enter',Escape:'Esc',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Space:'Space',Backspace:'⌫',Delete:'Del',Home:'Home',End:'End'};
const MODIFIERS = ['Ctrl', 'Alt', 'Shift'];

/** One chord, or several when it names a range (Alt+Digit1..9): [{ctrl, alt, shift, code}]. */
export function parseChord(text) {
  const parts = String(text).split('+');
  const key = parts.pop();
  const mods = new Set(parts);
  for (const mod of mods) if (!MODIFIERS.includes(mod)) throw new TypeError(`unknown modifier ${mod} in ${text}`);
  const range = /^(Digit|F)(\d+)\.\.(\d+)$/.exec(key);
  const codes = range ? Array.from({length: Number(range[3]) - Number(range[2]) + 1}, (_, i) => `${range[1]}${Number(range[2]) + i}`) : [key];
  return codes.map(code => ({ctrl: mods.has('Ctrl'), alt: mods.has('Alt'), shift: mods.has('Shift'), code}));
}

/** The canonical text of a chord: modifiers in the order Ctrl, Alt, Shift. */
export const chordText = ({ctrl, alt, shift, code}) => [ctrl && 'Ctrl', alt && 'Alt', shift && 'Shift', code].filter(Boolean).join('+');

/** The chord a keydown makes. ⌘ counts as Ctrl, as everywhere on the stands. */
export const eventChord = event => chordText({ctrl: !!(event.ctrlKey || event.metaKey), alt: !!event.altKey, shift: !!event.shiftKey, code: event.code});

/** The letter a key shows: Latin, and the Russian letter on the same key where there is one. */
export function keyLetters(code) {
  if (/^Key[A-Z]$/.test(code)) return {latin: code.slice(3), russian: RUSSIAN[code] ?? null};
  if (/^Digit\d$/.test(code)) return {latin: code.slice(5), russian: null};
  return {latin: SIGN[code] ?? code, russian: null};
}

/** How a chord is written for a person: «Alt+R», with «К» beside it for the Russian layout. */
export function chordLabel(text) {
  const range = /^(.*?)(Digit|F)(\d+)\.\.(\d+)$/.exec(text);
  if (range) return {keys: [...range[1].split('+').filter(Boolean), `${range[2] === 'F' ? 'F' : ''}${range[3]}…${range[4]}`], russian: null};
  const [{ctrl, alt, shift, code}] = parseChord(text);
  const {latin, russian} = keyLetters(code);
  return {keys: [ctrl && 'Ctrl', alt && 'Alt', shift && 'Shift', latin].filter(Boolean), russian};
}

/** Every chord of the registry as [chordText, binding], ranges spread. */
export function chordsOf(keymap) {
  return keymap.bindings.flatMap(binding => parseChord(binding.chord).map(chord => [chordText(chord), binding]));
}

/** The binding a keydown calls in one of the given scopes, or null. */
export function bindingFor(keymap, event, scopes) {
  const text = eventChord(event);
  return chordsOf(keymap).find(([chord, binding]) => chord === text && scopes.includes(binding.scope))?.[1] ?? null;
}

/**
 * The scopes a page is in now: always «anywhere»; «review» while the review sheet is open; «space» while no field has
 * the keyboard and no sheet is open; «hub» on the application's hub; «world» on the world of the site's own address.
 */
export function keymapScopes(doc) {
  const scopes = ['anywhere'];
  if (doc.documentElement?.dataset?.tosScope === 'hub') return [...scopes, 'hub'];
  // The world of the site's own address (TOS-D-0100) takes its own keys while no field has the keyboard.
  if (doc.documentElement?.dataset?.tosScope === 'world') {
    const field = doc.activeElement?.closest?.('input,textarea,select,[contenteditable="true"]');
    return field || doc.querySelector('dialog[open]') ? scopes : [...scopes, 'world'];
  }
  if (doc.querySelector('dialog.ad-sheet[open][data-sheet="review"]')) scopes.push('review');
  const field = doc.activeElement?.closest?.('input,textarea,select,[contenteditable="true"]');
  if (!field && !doc.querySelector('dialog[open]')) scopes.push('space');
  return scopes;
}

/** The chords of each action, for the palette: action → [chord]. */
export function chordsByAction(keymap) {
  const out = new Map();
  for (const binding of keymap.bindings) {
    if (!out.has(binding.action)) out.set(binding.action, []);
    out.get(binding.action).push(binding.chord);
  }
  return out;
}

/** A chord a remapped key gives: the registry's chord with the person's own key (control-prefs.mjs). */
export function remapped(binding, keys = {}) {
  if (!binding.remap || !keys[binding.remap]) return binding.chord;
  const [{ctrl, alt, shift}] = parseChord(binding.chord);
  return chordText({ctrl, alt, shift, code: keys[binding.remap]});
}

/**
 * What is wrong with a registry: two actions on one chord where their scopes meet (anywhere meets every scope), a
 * chord the system or the browser owns, a reserved chord also bound, an unknown scope.
 */
export function keymapProblems(keymap) {
  const problems = [];
  const meets = (a, b) => a === b || a === 'anywhere' || b === 'anywhere';
  const seen = [];
  for (const [chord, binding] of chordsOf(keymap)) {
    if (!Object.hasOwn(keymap.scopes, binding.scope)) problems.push(`${binding.id}: unknown scope ${binding.scope}`);
    for (const [other, prior] of seen) if (other === chord && meets(prior.scope, binding.scope) && prior.action !== binding.action)
      problems.push(`${chord}: ${prior.id} and ${binding.id} meet in ${binding.scope}`);
    seen.push([chord, binding]);
  }
  const owners = new Map(keymap.forbidden.flatMap(item => item.chords.map(chord => [chord, item.owner])));
  for (const [chord, binding] of seen) if (owners.has(chord)) problems.push(`${chord}: ${binding.id} takes a chord ${owners.get(chord)} owns`);
  const bound = new Set(seen.map(([chord]) => chord));
  for (const item of keymap.reserved) if (bound.has(item.chord)) problems.push(`${item.chord}: reserved for ${item.for} but bound`);
  return problems;
}

/** The KeyboardEvent fields of a chord, as a person's keyboard sends them; an agent's hand may press them in its own rhythm. */
export function chordEvent(text) {
  const [{ctrl, alt, shift, code}] = parseChord(text);
  const key = /^Key[A-Z]$/.test(code) ? (shift ? code.slice(3) : code.slice(3).toLowerCase()) : /^Digit\d$/.test(code) ? code.slice(5)
    : {Slash: '/', BracketLeft: '[', BracketRight: ']', Minus: '-', Equal: '=', Period: '.', Comma: ','}[code] ?? code;
  return {key, code, ctrlKey: ctrl, altKey: alt, shiftKey: shift, bubbles: true, cancelable: true, composed: true};
}

/** Whether an owner handled a keydown: it called preventDefault. */
export const handled = event => event.defaultPrevented;

/**
 * Press a chord at once: one keydown and keyup at the element with the keyboard. Returns whether an owner handled it.
 * `agent` marks the event, so that a person-only chord is left alone.
 */
export function pressChord(doc, text, {agent = true} = {}) {
  const init = chordEvent(text);
  const target = doc.activeElement ?? doc.body;
  const down = new KeyboardEvent('keydown', init);
  if (agent) Object.defineProperty(down, 'tosAgent', {value: true});
  target.dispatchEvent(down);
  target.dispatchEvent(new KeyboardEvent('keyup', init));
  // A synthetic Escape does not reach the browser's own dialog dismissal: close the nearest open dialog as the browser
  // would, through a cancelable 'cancel' its owner may refuse, unless an owner already handled the key.
  if (text === 'Escape' && !handled(down)) {
    const dialogs = [...doc.querySelectorAll('dialog[open]')];
    const nearest = dialogs.findLast(dialog => dialog.contains(target)) ?? dialogs.at(-1);
    if (nearest) {
      const cancel = new Event('cancel', {cancelable: true});
      if (nearest.dispatchEvent(cancel)) nearest.close();
      return {chord: text, handled: true, closed: !nearest.open};
    }
  }
  return {chord: text, handled: handled(down)};
}
