// The sound language of the Tree (access/contracts/sound.v1.json, TOS-D-0095): a few short voices synthesized on the
// device with Web Audio, each with one meaning, played from what happened, not from which button was pressed. Like the
// keymap module it imports nothing, so the application's own layer (access/app/learn) can load it as it is.
//
// Two halves. `plan` decides, without any audio, whether a voice plays now and how (mode, tier, habituation, spacing,
// variation, agent colour) — pure, so tests read it. `schedule` turns one planned voice into nodes of any
// BaseAudioContext, so the same code plays live and renders offline (the palette's demo and its recordings).

/** The frequency of a scale degree: degree 0..6 (and beyond, wrapping into the next octave), octave relative to base. */
export function pitch(tuning, d, o = 0) {
  const n = tuning.ratios.length, octave = o + Math.floor(d / n), step = ((d % n) + n) % n;
  return tuning.base_hz * tuning.ratios[step] * 2 ** octave;
}

export const voiceById = (contract, id) => contract.voices.find(voice => voice.id === id) ?? null;

/** The voice an action of the keymap sounds, or null (silent, or no voice). */
export const voiceForAction = (contract, action) => contract.voices.find(voice => voice.actions?.includes(action)) ?? null;

/** The voice an event sounds, or null. */
export const voiceForEvent = (contract, name) => contract.voices.find(voice => voice.events?.includes(name)) ?? null;

/** What is wrong with the sound contract beside a keymap: an action of the keymap with neither a voice nor a reason
 *  to be silent, a voice naming an unknown instrument, tier or action, a note outside the tuning. */
export function soundProblems(contract, keymap = null) {
  const problems = [];
  const tiers = new Set(['quiet', 'full', 'hand']);
  const seen = new Map();
  // The shell's measures of a gesture: every one present, a positive number.
  for (const key of ['turn_px', 'settle_after_ms', 'wheel_ms', 'touch_after_ms', 'leaf_wait_ms', 'own_change_ms', 'wake_after_ms'])
    if (!(contract.listening?.[key] > 0)) problems.push(`listening.${key}: missing`);
  for (const voice of contract.voices) {
    if (seen.has(voice.id)) problems.push(`${voice.id}: twice`);
    seen.set(voice.id, voice);
    if (!tiers.has(voice.tier)) problems.push(`${voice.id}: unknown tier ${voice.tier}`);
    if (!voice.notes?.length) problems.push(`${voice.id}: no notes`);
    for (const note of voice.notes ?? []) {
      if (!Object.hasOwn(contract.instruments, note.i)) problems.push(`${voice.id}: unknown instrument ${note.i}`);
      if (note.i !== 'air' && !Number.isInteger(note.d)) problems.push(`${voice.id}: a note of ${note.i} without a scale degree`);
      if (note.i === 'air' && !(Array.isArray(note.f) && note.f.length === 2)) problems.push(`${voice.id}: a breath without its two colours`);
      if (!(note.g > 0 && note.g <= 0.6)) problems.push(`${voice.id}: gain ${note.g} outside (0, 0.6]`);
      if (!(note.dur > 0 && note.dur <= 3.5)) problems.push(`${voice.id}: a note of ${note.dur} s; the language keeps tails short`);
    }
    const length = Math.max(...(voice.notes ?? []).map(note => note.at + note.dur));
    if (voice.tier !== 'quiet' && length > 1.2) problems.push(`${voice.id}: a ${voice.tier} voice of ${length.toFixed(2)} s; frequent voices stay under 1.2 s`);
    for (const action of voice.actions ?? []) {
      const other = contract.voices.find(item => item !== voice && item.actions?.includes(action));
      if (other) problems.push(`${action}: both ${other.id} and ${voice.id}`);
    }
  }
  if (keymap) {
    const actions = new Set(keymap.bindings.map(binding => binding.action));
    for (const action of actions) if (!voiceForAction(contract, action) && !Object.hasOwn(contract.silent ?? {}, action))
      problems.push(`${action}: the keymap's action has neither a voice nor a reason to be silent`);
    for (const voice of contract.voices) for (const action of voice.actions ?? [])
      if (!actions.has(action) && !action.startsWith('tos.act.decide.')) problems.push(`${voice.id}: ${action} is not an action of the keymap`);
  }
  return problems;
}

/** A small seeded random, so a test (and a recording) hears the same variation twice. */
export function seeded(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 >>> 0) / 4294967296);
}

/** A string's own number: the same star always sounds the same note. */
export function hashOf(text) {
  let h = 2166136261;
  for (const char of String(text)) h = Math.imul(h ^ char.codePointAt(0), 16777619);
  return h >>> 0;
}

/** The state that manners need: when each voice last played and how often in the last minute. */
export const newMemory = () => ({last: -Infinity, lastTier: null, voices: new Map()});

/**
 * Whether a voice plays now, and how. `settings` = {mode, volume, hand}; `world` = {now (ms), hidden, reducedMotion,
 * by: 'person' | 'agent', key}. Returns {play: false, why} or {play: true, gain, turn, detune, jitter, agent, seed}.
 * A play is remembered in `memory` (habituation and spacing).
 */
export function plan(contract, memory, voice, settings, world, random = Math.random) {
  if (!voice) return {play: false, why: 'no voice'};
  const mode = contract.modes[settings.mode] ?? contract.modes[contract.defaults.mode];
  const tierOn = voice.tier === 'hand' ? !!settings.hand && mode.plays.length > 0 : mode.plays.includes(voice.tier);
  if (!tierOn) return {play: false, why: `mode ${settings.mode}`};
  if (!(settings.volume > 0)) return {play: false, why: 'volume 0'};
  const barred = worldBars(voice, world);
  if (barred) return {play: false, why: barred};
  const now = world.now;
  const {spacing_ms: spacing = 70, repeat_ms: repeat = 300, habit_window_ms: window = 60000, habit_step: step = 0.4, habit_floor: floor = 0.2} = contract.timing ?? {};
  const mine = memory.voices.get(voice.id) ?? {last: -Infinity, plays: []};
  // A whisper never holds back a voice that matters: spacing yields to a quiet-tier voice after a lighter one.
  if (now - memory.last < spacing && !(voice.tier === 'quiet' && memory.lastTier !== 'quiet')) return {play: false, why: 'spacing'};
  if (now - mine.last < repeat) return {play: false, why: 'repeat'};
  const recent = mine.plays.filter(at => now - at < window);
  const habit = Math.max(floor, 1 / (1 + step * recent.length));
  memory.last = now; memory.lastTier = voice.tier;
  memory.voices.set(voice.id, {last: now, plays: [...recent, now].slice(-16)});
  const turns = voice.turns ?? [0];
  const turn = voice.keyed && world.key != null ? hashOf(world.key) % 7 : turns[Math.floor(random() * turns.length)];
  return {play: true, turn, habit,
    gain: habit * (1 + (random() * 2 - 1) * 0.08),
    detune: (random() * 2 - 1) * 4,
    jitter: random() * 1e9 >>> 0,
    agent: world.by === 'agent'};
}

// ------------------------------------------------------------------ synthesis

/** The hall the voices sound in: a warm stereo tail, generated once (decaying noise, softened). */
export function hallImpulse(ctx, seconds = 2.2, seed = 11) {
  const rate = ctx.sampleRate, length = Math.round(seconds * rate);
  const buffer = ctx.createBuffer(2, length, rate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel), random = seeded(seed + channel);
    let soft = 0;
    for (let i = 0; i < length; i++) {
      const t = i / rate;
      soft += ((random() * 2 - 1) - soft) * (0.5 - 0.42 * Math.min(1, t / seconds)); // darker as it dies
      data[i] = soft * Math.exp(-3.4 * t / seconds * 2.2) * (t < 0.012 ? t / 0.012 : 1);
    }
  }
  return buffer;
}

/** The output chain: voices → (dry + hall) → master volume → a gentle limiter → destination. */
export function createOutput(ctx, {volume = 0.5, wet = 0.22} = {}) {
  const input = ctx.createGain();
  const low = ctx.createBiquadFilter(); low.type = 'highpass'; low.frequency.value = 90; // light: nothing under the lowest string
  const master = ctx.createGain();
  master.gain.value = volumeGain(volume);
  const hall = ctx.createConvolver();
  hall.buffer = hallImpulse(ctx);
  const send = ctx.createGain(); send.gain.value = wet;
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -10; limiter.knee.value = 8; limiter.ratio.value = 6; limiter.attack.value = 0.003; limiter.release.value = 0.2;
  input.connect(low); low.connect(master); low.connect(send); send.connect(hall); hall.connect(master);
  master.connect(limiter); limiter.connect(ctx.destination);
  return {input, master, setVolume: value => master.gain.setTargetAtTime(volumeGain(value), ctx.currentTime, 0.05)};
}
/** Loudness follows the ear: the slider's half is a quarter of the power. */
export const volumeGain = volume => 0.6 * Math.max(0, Math.min(1, volume)) ** 2;

let noiseCache = new WeakMap();
function noise(ctx) {
  if (noiseCache.has(ctx)) return noiseCache.get(ctx);
  const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), data = buffer.getChannelData(0), random = seeded(5);
  for (let i = 0; i < data.length; i++) data[i] = random() * 2 - 1;
  noiseCache.set(ctx, buffer);
  return buffer;
}

function envelope(ctx, param, t, peak, attack, decay, end) {
  param.setValueAtTime(0, t);
  param.linearRampToValueAtTime(peak, t + attack);
  param.setTargetAtTime(0, t + attack, decay);
  param.setValueAtTime(peak * Math.exp(-(end - 0.03 - t - attack) / decay), end - 0.03);
  param.linearRampToValueAtTime(0, end); // no click at the end of a tail
}
function tone(ctx, out, {type = 'sine', f, f2 = null, t, dur, peak, attack = 0.004, decay, detune = 0}) {
  const osc = ctx.createOscillator(), amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f, t);
  if (f2) osc.frequency.exponentialRampToValueAtTime(f2, t + dur * 0.9);
  osc.detune.value = detune;
  const end = t + Math.max(dur, attack + decay * 6);
  envelope(ctx, amp.gain, t, peak, attack, decay, end);
  osc.connect(amp); amp.connect(out);
  osc.start(t); osc.stop(end + 0.02);
}

const INSTRUMENTS = {
  // Harmonic partials; the higher die sooner; a touch of the finger (a 10 ms breath at the third partial).
  lyre(ctx, out, {f, f2, t, dur, g, detune}) {
    const gains = [1, 0.5, 0.3, 0.17, 0.09, 0.05].map(level => level / 2.11); // the partials sum to the note's gain
    gains.forEach((level, n) => {
      const partial = f * (n + 1);
      if (partial > 9000) return;
      tone(ctx, out, {f: partial, f2: f2 ? f2 * (n + 1) : null, t, dur, peak: g * level, attack: 0.003, decay: dur / 3 / (1 + 0.7 * n), detune: detune + (n ? (n % 2 ? 1.5 : -1.5) : 0)});
    });
    touch(ctx, out, {t, f: Math.min(6000, f * 3), g: g * 0.12, dur: 0.012});
  },
  // A struck bowl: inharmonic partials, two close fundamentals beating slowly.
  bronze(ctx, out, {f, t, dur, g, detune}) {
    [[1, 1, 1], [1.0045, 0.6, 1], [2.76, 0.32, 0.55], [5.4, 0.12, 0.3], [8.93, 0.05, 0.2]].forEach(([ratio, level, life]) =>
      tone(ctx, out, {f: f * ratio, t, dur, peak: g * level / 2.09, attack: 0.006, decay: dur * life / 3.2, detune}));
  },
  glass(ctx, out, {f, f2, t, dur, g, detune}) {
    tone(ctx, out, {f, f2, t, dur, peak: g, attack: 0.002, decay: dur / 3, detune});
    tone(ctx, out, {f: f * 2.01, f2: f2 ? f2 * 2.01 : null, t, dur: dur * 0.5, peak: g * 0.18, attack: 0.002, decay: dur / 7, detune});
  },
  air(ctx, out, {from, to, t, dur, g}) {
    const source = ctx.createBufferSource(), band = ctx.createBiquadFilter(), amp = ctx.createGain();
    source.buffer = noise(ctx); source.loop = true;
    band.type = 'bandpass'; band.Q.value = 1.6;
    band.frequency.setValueAtTime(from, t); band.frequency.exponentialRampToValueAtTime(to, t + dur);
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(g * 4, t + dur * 0.45); // a band of noise is weaker than a tone of the same gain
    amp.gain.linearRampToValueAtTime(0, t + dur);
    source.connect(band); band.connect(amp); amp.connect(out);
    source.start(t, Math.random() * 0.5); source.stop(t + dur + 0.02);
  },
  // A string backwards: the partials swell exponentially, then are cut.
  reverse(ctx, out, {f, f2, t, dur, g, detune}) {
    [1, 0.45, 0.22, 0.1].forEach((level, n) => {
      const osc = ctx.createOscillator(), amp = ctx.createGain();
      osc.frequency.setValueAtTime(f * (n + 1), t);
      if (f2) osc.frequency.exponentialRampToValueAtTime(f2 * (n + 1), t + dur);
      osc.detune.value = detune;
      amp.gain.setValueAtTime(0.0001, t);
      amp.gain.exponentialRampToValueAtTime(g * level, t + dur);
      amp.gain.linearRampToValueAtTime(0, t + dur + 0.04);
      osc.connect(amp); amp.connect(out);
      osc.start(t); osc.stop(t + dur + 0.05);
    });
  },
  wood(ctx, out, {f, t, dur, g}) {
    tone(ctx, out, {f: f * 1.5, f2: f * 0.75, t, dur, peak: g, attack: 0.002, decay: dur / 4});
    touch(ctx, out, {t, f: 900, g: g * 0.25, dur: 0.02});
  },
  drone(ctx, out, {f, t, dur, g, detune}) {
    for (const [ratio, level, cents] of [[1, 1, -3], [1.5, 0.6, 3], [2, 0.25, 0]]) {
      const osc = ctx.createOscillator(), amp = ctx.createGain();
      osc.type = 'triangle'; osc.frequency.value = f * ratio; osc.detune.value = detune + cents;
      amp.gain.setValueAtTime(0, t);
      amp.gain.linearRampToValueAtTime(g * level * 0.5, t + dur * 0.45);
      amp.gain.linearRampToValueAtTime(0, t + dur);
      osc.connect(amp); amp.connect(out);
      osc.start(t); osc.stop(t + dur + 0.05);
    }
  },
};
function touch(ctx, out, {t, f, g, dur}) {
  const source = ctx.createBufferSource(), band = ctx.createBiquadFilter(), amp = ctx.createGain();
  source.buffer = noise(ctx); band.type = 'bandpass'; band.frequency.value = f; band.Q.value = 2;
  amp.gain.setValueAtTime(g, t); amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  source.connect(band); band.connect(amp); amp.connect(out);
  source.start(t); source.stop(t + dur + 0.01);
}

/**
 * Schedule one voice on a context, into `out` (an AudioNode), starting at `at` (context seconds). `how` is a plan's
 * play: {gain, turn, detune, jitter, agent}. Returns the voice's length in seconds.
 */
export function schedule(ctx, out, contract, voice, at, how = {gain: 1, turn: 0, detune: 0, jitter: 0, agent: false}) {
  let target = out;
  const bus = ctx.createGain(); bus.gain.value = how.gain ?? 1;
  if (how.agent) {
    // The agent's colour: softer, darker, a little to the right.
    const dark = ctx.createBiquadFilter(); dark.type = 'lowpass'; dark.frequency.value = 2400;
    bus.gain.value *= 0.55;
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    bus.connect(dark);
    if (pan) { pan.pan.value = 0.35; dark.connect(pan); pan.connect(target); } else dark.connect(target);
  } else if (how.pan && ctx.createStereoPanner) {
    const pan = ctx.createStereoPanner();
    pan.pan.value = Math.max(-1, Math.min(1, how.pan));
    bus.connect(pan); pan.connect(target);
  } else bus.connect(target);
  const random = seeded(how.jitter || 1);
  let end = 0;
  for (const note of voice.notes) {
    const t = at + note.at + (note.at ? (random() * 2 - 1) * 0.006 : 0);
    const turn = how.turn ?? 0;
    const f = note.i === 'air' ? null : pitch(contract.tuning, note.d + turn, note.o);
    const f2 = note.to ? pitch(contract.tuning, note.to.d + turn, note.to.o) : null;
    let dest = bus;
    if (note.dark) { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400; lp.connect(bus); dest = lp; }
    INSTRUMENTS[note.i](ctx, dest, {f, f2, from: note.f?.[0], to: note.f?.[1], t, dur: note.dur, g: note.g, detune: how.detune ?? 0});
    end = Math.max(end, note.at + note.dur);
  }
  return end;
}

// ------------------------------------------------------------------ the live player

/** What the page's state forbids a voice: a hidden window keeps only what calls the person; reduced motion, motion. */
const worldBars = (voice, world) => world.hidden && !voice.calls ? 'hidden' : world.reducedMotion && voice.motion ? 'reduced motion' : null;

/**
 * The page's player. `settings` = {mode, volume, hand}; `world()` gives {hidden, reducedMotion}. Nothing sounds until
 * a voice is allowed to play. Without Web Audio the player is silent and says so. `resumeMs` is how long a
 * voice waits for the audio to start: the deployment profile's web.sound_resume_ms (measured per machine); without it a
 * voice waits as long as the audio takes.
 */
export function createPlayer(contract, {settings = {...contract.defaults}, world = () => ({}), resumeMs = Infinity, AudioContextClass = globalThis.AudioContext ?? globalThis.webkitAudioContext,
  now = () => globalThis.performance?.now?.() ?? Date.now(), random = Math.random} = {}) {
  let ctx = null, output = null, epoch = 0;
  const memory = newMemory();
  const state = {...contract.defaults, ...settings};
  const player = {
    get settings() { return {...state}; },
    get ready() { return !!ctx && ctx.state === 'running'; },
    resume() {
      if (ctx?.state === 'suspended') void ctx.resume();
    },
    unlock() {
      if (!AudioContextClass) return false;
      if (!ctx) { ctx = new AudioContextClass({latencyHint: 'interactive'}); output = createOutput(ctx, {volume: state.volume}); }
      return true;
    },
    set(next) {
      // A voice still waiting for the audio was chosen under the old settings: a change cancels it.
      epoch += 1;
      Object.assign(state, next);
      if (output && next.volume !== undefined) output.setVolume(state.volume);
      return {...state};
    },
    /** Play a voice by id; `how` = {by, key, force, pan}. Returns the plan (why it did not play, if it did not). */
    play(id, how = {}) {
      const voice = voiceById(contract, id);
      const decision = plan(contract, memory, voice, how.force ? {...state, mode: 'full', hand: true} : state,
        {...world(), now: now(), by: how.by ?? 'person', key: how.key}, random);
      if (!decision.play) return decision;
      if (Number.isFinite(how.pan)) decision.pan = how.pan;
      if (!ctx) player.unlock();
      if (!ctx) return {play: false, why: 'no audio'};
      if (ctx.state === 'running') { schedule(ctx, output.input, contract, voice, ctx.currentTime + 0.01, decision); return decision; }
      // A new context starts a moment later; one the browser still holds (no key or touch yet) would keep the sound
      // and play it late, out of place — so a voice waits `resumeMs` for the audio and is dropped after.
      const asked = now(), chosen = epoch;
      void ctx.resume().then(() => { if (ctx.state === 'running' && epoch === chosen && !worldBars(voice, world()) && now() - asked < resumeMs) schedule(ctx, output.input, contract, voice, ctx.currentTime + 0.01, decision); });
      return {...decision, pending: true};
    },
    action(action, how = {}) { const voice = voiceForAction(contract, action); return voice ? player.play(voice.id, how) : {play: false, why: 'silent'}; },
    event(name, how = {}) { const voice = voiceForEvent(contract, name); return voice ? player.play(voice.id, how) : {play: false, why: 'no voice'}; },
  };
  return player;
}
