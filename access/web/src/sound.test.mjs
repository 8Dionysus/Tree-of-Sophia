import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import {createPlayer, hashOf, newMemory, pitch, plan, schedule, seeded, soundProblems, voiceById, voiceForAction, voiceForEvent} from './sound.mjs';
import {keymapProblems} from './keymap.mjs';
import {mergeProgress} from './shell/progress.mjs';

const read = name => JSON.parse(readFileSync(new URL(`../../contracts/${name}`, import.meta.url), 'utf8'));
const contract = read('sound.v1.json');
const keymap = read('keymap.v1.json');
const quiet = {mode: 'quiet', volume: 0.5, hand: false};
const full = {mode: 'full', volume: 0.5, hand: false};
const at = (now, extra = {}) => ({now, by: 'person', ...extra});
const once = (id, settings, world = {}) => plan(contract, newMemory(), voiceById(contract, id), settings, at(1000, world), seeded(3));

// A context that only records what a voice asks of it.
function fakeContext() {
  const made = [];
  const param = () => { const p = {value: 0, calls: []}; for (const name of ['setValueAtTime', 'linearRampToValueAtTime', 'exponentialRampToValueAtTime', 'setTargetAtTime'])
    p[name] = (...args) => { if (!args.every(Number.isFinite)) throw new Error(`${name}(${args}) is not finite`); p.calls.push([name, ...args]); return p; }; return p; };
  const node = kind => { const n = {kind, connect: () => n, start: (...a) => { n.start = a; }, stop: t => { n.stopAt = t; }, frequency: param(), detune: param(), gain: param(), Q: param(), pan: param(),
    threshold: param(), knee: param(), ratio: param(), attack: param(), release: param()}; made.push(n); return n; };
  return {made, sampleRate: 48000, currentTime: 0, destination: node('destination'),
    createOscillator: () => node('osc'), createGain: () => node('gain'), createBiquadFilter: () => node('filter'), createStereoPanner: () => node('pan'),
    createBufferSource: () => node('source'), createConvolver: () => node('convolver'), createDynamicsCompressor: () => node('compressor'),
    createBuffer: (c, length) => ({getChannelData: () => new Float32Array(length)})};
}

describe('the sound language', () => {
  it('gives every action of the keymap a voice or a reason to be silent, and keeps its own rules', () => {
    expect(soundProblems(contract, keymap)).toEqual([]);
    expect(keymapProblems(keymap)).toEqual([]);
  });
  it('tunes every note in pure fifths and fourths', () => {
    expect(pitch(contract.tuning, 4, 0) / pitch(contract.tuning, 0, 0)).toBeCloseTo(1.5, 9);
    expect(pitch(contract.tuning, 3, 1) / pitch(contract.tuning, 0, 1)).toBeCloseTo(4 / 3, 9);
    expect(pitch(contract.tuning, 7, 0)).toBeCloseTo(pitch(contract.tuning, 0, 1), 9);
  });
  it('finds a voice by what happened', () => {
    expect(voiceForAction(contract, 'tos.act.decide.accept').id).toBe('accept');
    expect(voiceForAction(contract, 'tos.app.interface-undo').id).toBe('undo');
    expect(voiceForEvent(contract, 'journal.proposal').id).toBe('proposal');
    expect(voiceForAction(contract, 'tos.page.search')).toBeNull();
  });
  it('answers every touch by default, in a whisper beneath what waits for the person and the seal of the canon', () => {
    expect(contract.defaults.mode).toBe('full');
    const loudest = voice => Math.max(...voice.notes.map(note => note.i === 'air' ? note.g / 2 : note.g));
    const whispers = ['hover', 'touch', 'turn', 'settle', 'nearer', 'farther', 'star'].map(id => loudest(voiceById(contract, id)));
    expect(Math.max(...whispers)).toBeLessThan(Math.min(...['proposal', 'accept'].map(id => loudest(voiceById(contract, id)))) / 3);
    for (const name of ['space.hover', 'space.turn', 'space.settle', 'touch', 'unfold', 'fold', 'space.layer', 'sheet.open', 'sheet.close', 'door.open'])
      expect(voiceForEvent(contract, name), name).not.toBeNull();
    expect(once('proposal', quiet).play).toBe(true);
    expect(once('accept', quiet).play).toBe(true);
    expect(once('star', quiet).play).toBe(false);
    expect(once('star', full).play).toBe(true);
    expect(once('accept', {...quiet, mode: 'off'}).play).toBe(false);
    expect(once('accept', {...quiet, volume: 0}).play).toBe(false);
  });
  it('plays the agent\'s hand only when the person asked for it', () => {
    expect(once('hand', full).play).toBe(false);
    expect(once('hand', {...quiet, hand: true}).play).toBe(true);
    expect(once('hand', {...quiet, mode: 'off', hand: true}).play).toBe(false);
  });
  it('keeps a hidden window silent but for a proposal, and motion silent under reduced motion', () => {
    expect(once('proposal', quiet, {hidden: true}).play).toBe(true);
    expect(once('accept', quiet, {hidden: true}).play).toBe(false);
    expect(once('place', full, {reducedMotion: true}).play).toBe(false);
    expect(once('star', full, {reducedMotion: true}).play).toBe(true);
  });
  it('reads its timing from the contract', () => {
    const slow = {...contract, timing: {...contract.timing, repeat_ms: 2000}}, memory = newMemory(), voice = voiceById(contract, 'proposal');
    expect(plan(slow, memory, voice, quiet, at(0)).play).toBe(true);
    expect(plan(slow, memory, voice, quiet, at(1500))).toMatchObject({play: false, why: 'repeat'});
    expect(plan(contract, newMemory(), voice, quiet, at(0)).play).toBe(true);
  });
  it('makes a burst one sound and a frequent voice fade, never to nothing', () => {
    const memory = newMemory(), voice = voiceById(contract, 'proposal'), random = seeded(9);
    expect(plan(contract, memory, voice, quiet, at(0), random).play).toBe(true);
    expect(plan(contract, memory, voice, quiet, at(150), random)).toMatchObject({play: false, why: 'repeat'});
    expect(plan(contract, memory, voiceById(contract, 'leaf'), quiet, at(40), random)).toMatchObject({play: false, why: 'spacing'});
    const after = newMemory();
    expect(plan(contract, after, voiceById(contract, 'touch'), full, at(0), random).play).toBe(true);
    expect(plan(contract, after, voiceById(contract, 'accept'), full, at(30), random).play).toBe(true);
    expect(plan(contract, after, voiceById(contract, 'star'), full, at(60), random)).toMatchObject({play: false, why: 'spacing'});
    const habits = [];
    for (let i = 1; i <= 12; i++) habits.push(plan(contract, memory, voice, quiet, at(i * 1000), random).habit);
    for (let i = 1; i < habits.length; i++) expect(habits[i]).toBeLessThanOrEqual(habits[i - 1]);
    expect(habits.at(-1)).toBe(0.2);
    expect(plan(contract, memory, voice, quiet, at(13000 + 61000), random).habit).toBe(1);
  });
  it('varies a voice on its turns, and gives one star always its own note', () => {
    const turns = new Set();
    for (let i = 0; i < 40; i++) turns.add(plan(contract, newMemory(), voiceById(contract, 'proposal'), quiet, at(0), seeded(i + 1)).turn);
    expect([...turns].sort()).toEqual(voiceById(contract, 'proposal').turns.slice().sort());
    const star = key => plan(contract, newMemory(), voiceById(contract, 'star'), full, at(0, {key}), seeded(Math.random() * 1e9)).turn;
    expect(star('plato')).toBe(star('plato'));
    expect(star('plato')).toBe(hashOf('plato') % 7);
    expect(once('accept', quiet).turn).toBe(0);
  });
  it('marks what an agent did', () => {
    expect(once('interface', quiet, {by: 'agent'}).agent).toBe(true);
    expect(once('interface', quiet).agent).toBe(false);
  });
  it('places a branch by ear without moving the agent’s own voice', () => {
    for (const [by, expected] of [['person', -.68], ['agent', .35]]) {
      const ctx = fakeContext();
      schedule(ctx, ctx.createGain(), contract, voiceForEvent(contract, 'space.select'), 0, {pan: -.68, agent: by === 'agent'});
      expect(ctx.made.find(node => node.kind === 'pan').pan.value).toBe(expected);
    }
  });
  it('schedules every voice with finite, audible, stopping parts', () => {
    for (const voice of contract.voices) for (const agent of [false, true]) {
      const ctx = fakeContext();
      const length = schedule(ctx, ctx.createGain(), contract, voice, 0, {gain: 1, turn: 2, detune: 3, jitter: 5, agent});
      expect(length).toBeGreaterThan(0);
      const oscillators = ctx.made.filter(n => n.kind === 'osc');
      for (const osc of oscillators) {
        const hz = osc.frequency.calls[0]?.[1] ?? osc.frequency.value;
        expect(hz).toBeGreaterThan(60); expect(hz).toBeLessThan(12000);
        expect(osc.stopAt).toBeLessThan(length + 4);
      }
      expect(oscillators.length + ctx.made.filter(n => n.kind === 'source').length).toBeGreaterThan(0);
    }
  });
  it('never opens an audio device for a silent branch tap', () => {
    let opens = 0;
    class Device { constructor() { opens++; return Object.assign(fakeContext(), {state: 'running', currentTime: 0}); } }
    const player = createPlayer(contract, {settings: quiet, AudioContextClass: Device});
    player.resume();
    expect(player.event('door.open').play).toBe(false);
    expect(opens).toBe(0);
    player.set({mode: 'full'});
    expect(player.event('door.open').play).toBe(true);
    expect(opens).toBe(1);
  });
  it('stays silent without audio and says why', () => {
    const player = createPlayer(contract, {AudioContextClass: null});
    expect(player.play('accept')).toMatchObject({play: false, why: 'no audio'});
    expect(player.action('tos.page.search')).toMatchObject({play: false, why: 'silent'});
  });
  it('waits for held audio as long as the deployment profile says, no longer, and not past a change of settings or a hidden window', async () => {
    for (const [late, plays, silenced, hides] of [[300, true, false, false], [900, false, false, false], [300, false, true, false], [300, false, false, true]]) {
      const page = {hidden: false};
      let clock = 0, ctx;
      class Held { constructor() { ctx = Object.assign(fakeContext(), {state: 'suspended', resume: () => new Promise(done => setTimeout(() => { clock = late; ctx.state = 'running'; done(); }, 0))}); return ctx; } }
      const player = createPlayer(contract, {settings: full, resumeMs: 800, world: () => page, AudioContextClass: Held, now: () => clock, random: seeded(1)});
      expect(player.play('accept')).toMatchObject({play: true, pending: true});
      if (silenced) player.set({mode: 'off'});
      if (hides) page.hidden = true;
      await new Promise(done => setTimeout(done, 5));
      expect(ctx.made.some(n => n.kind === 'osc')).toBe(plays);
    }
  });
  it('keeps the person\'s sound in the progress, for every door', () => {
    const first = mergeProgress({steps: {}}, {sound: {mode: 'full', volume: 0.333}});
    expect(first.sound).toEqual({mode: 'full', volume: 0.33});
    expect(mergeProgress(first, {sound: {hand: true, mode: 'loud', volume: 7}}).sound).toEqual({mode: 'full', volume: 0.33, hand: true});
    expect(mergeProgress({steps: {}}, {}).sound).toBeUndefined();
  });
});
