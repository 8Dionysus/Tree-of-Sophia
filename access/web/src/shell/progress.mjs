// The person's progress in the Tree's shell (TOS-D-0098): the leaves of the path walked, the uses of each action (a
// hint retires once its action is in the hand), hints set aside, the level, the sound. One shape, two homes: the
// desktop application keeps it in learn.json for every door (access/app/learn/plugin.mjs), the published site in the
// browser's own storage. Pure: it imports nothing, so the application's server and the page share it.

export const PROGRESS_SCHEMA = 'tos.learn.v1';
export const LEVELS = ['novice', 'expert'];
export const SOUND_MODES = ['off', 'quiet', 'full'];

/** The person's sound (TOS-D-0095), one for every door: a mode of the sound contract, a volume 0..1, the agent's hand. */
export function soundSettings(value) {
  const out = {};
  if (!value || typeof value !== 'object') return null;
  if (SOUND_MODES.includes(value.mode)) out.mode = value.mode;
  if (typeof value.volume === 'number' && value.volume >= 0 && value.volume <= 1) out.volume = Math.round(value.volume * 100) / 100;
  if (typeof value.hand === 'boolean') out.hand = value.hand;
  return Object.keys(out).length ? out : null;
}

/**
 * Steps once done stay done: a later write may add steps, never take one away. Uses of an action only grow; a hint
 * set aside stays aside; the level is the person's latest choice.
 */
export function mergeProgress(old = {}, update = {}) {
  const steps = {...(old.steps ?? {})};
  for (const [id, at] of Object.entries(update.steps ?? {})) if (typeof at === 'string' && !steps[id]) steps[id] = at;
  const quiz = {...(old.quiz ?? {}), ...(update.quiz ?? {})};
  const uses = {...(old.uses ?? {})};
  for (const [id, count] of Object.entries(update.uses ?? {})) if (Number.isSafeInteger(count) && count > (uses[id] ?? 0)) uses[id] = Math.min(count, 1e6);
  const hints = {...(old.hints ?? {})};
  for (const [id, at] of Object.entries(update.hints ?? {})) if (typeof at === 'string' && !hints[id]) hints[id] = at;
  const sound = soundSettings({...(soundSettings(old.sound) ?? {}), ...(soundSettings(update.sound) ?? {})});
  const level = LEVELS.includes(update.level) ? update.level : update.level === null ? null : LEVELS.includes(old.level) ? old.level : null;
  return {schema: PROGRESS_SCHEMA, steps, quiz, uses, hints, level, ...(sound ? {sound} : {}),
    finished: old.finished ?? (typeof update.finished === 'string' ? update.finished : null)};
}

/** The level the shell shows: the person's choice, else novice until the path is walked. */
export const levelOf = progress => progress.level ?? (progress.finished ? 'expert' : 'novice');

/** The answer the shell reads: the stored progress with its level resolved and the person's own choice beside it. */
export const shownProgress = progress => ({...progress, level: levelOf(progress), chosen: progress.level ?? null});

/** The browser's storage, or null where a policy refuses even to name it (reading the property can throw). */
export function safeLocalStorage() {
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

/**
 * Where the shell keeps progress. `server`: the application's learn.json through its loopback endpoint. Otherwise the
 * browser's storage under one key; a storage that refuses (private mode, quota) keeps it for this page only.
 */
export function progressStore({server = null, storage, key = 'tos.shell.progress.v1', fetch = globalThis.fetch} = {}) {
  if (server) {
    const call = async body => {
      const response = await fetch(server, body === undefined ? {cache: 'no-store', credentials: 'same-origin'}
        : {method: 'POST', credentials: 'same-origin', headers: {'content-type': 'application/json'}, body: JSON.stringify(body)});
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? `HTTP ${response.status}`);
      return data;
    };
    return {kind: 'server', read: () => call(), write: update => call(update)};
  }
  storage ??= safeLocalStorage();
  // Once a write is refused (storage full, policy), the page's own copy is the person's latest state: a stale stored
  // entry must not take back what they chose since.
  let memory = {}, detached = false;
  const load = () => { if (detached) return memory; try { return JSON.parse(storage?.getItem(key) ?? 'null') ?? memory; } catch { return memory; } };
  return {
    kind: 'browser',
    read: async () => shownProgress(mergeProgress(load(), {})),
    write: async update => {
      const merged = mergeProgress(load(), update);
      memory = merged;
      try { storage?.setItem(key, JSON.stringify(merged)); } catch { detached = true; }
      return shownProgress(merged);
    },
  };
}
