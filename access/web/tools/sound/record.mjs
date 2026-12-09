// Record the palette offline with the real engine in Chromium (OfflineAudioContext): one WAV per voice and the scene,
// with their peak and loudness, so a change of the language is heard and measured, not guessed.
//   node tools/sound/record.mjs <out-dir> [--mode quiet|full] [--hand]
import {mkdirSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join, resolve} from 'node:path';
import {page} from './page.mjs';

const require = createRequire(import.meta.url);
const {chromium} = require(process.env.TOS_PLAYWRIGHT ?? 'playwright');
const args = process.argv.slice(2);
const out = resolve(args.find(arg => !arg.startsWith('--')) ?? 'tos-sound');
const mode = args.includes('--mode') ? args[args.indexOf('--mode') + 1] : 'full';
const hand = args.includes('--hand');
mkdirSync(out, {recursive: true});
const file = join(out, 'palette.html');
writeFileSync(file, page());

const browser = await chromium.launch(process.env.TOS_CHROMIUM ? {executablePath: process.env.TOS_CHROMIUM} : {});
const tab = await browser.newPage();
tab.on('console', m => console.error('page:', m.text())); tab.on('pageerror', e => console.error('error:', e.message));
await tab.goto(`file://${file}`);
await tab.waitForFunction(() => window.tosSoundDemo);
await tab.evaluate(() => {
  const {contract, schedule, createOutput, plan, newMemory, SCENE, voiceById} = window.tosSoundDemo;
  const rate = 48000;
  async function render(seconds, place) {
    const ctx = new OfflineAudioContext(2, Math.ceil(seconds * rate), rate);
    const output = createOutput(ctx, {volume: 0.7});
    place(ctx, output.input);
    const buffer = await ctx.startRendering();
    const [left, right] = [buffer.getChannelData(0), buffer.getChannelData(1)];
    const pcm = new Int16Array(left.length * 2);
    let peak = 0, sum = 0;
    for (let i = 0; i < left.length; i++) for (const [c, data] of [[0, left], [1, right]]) {
      const x = data[i]; peak = Math.max(peak, Math.abs(x)); sum += x * x;
      pcm[i * 2 + c] = Math.round(Math.max(-1, Math.min(1, x)) * 32767);
    }
    const bytes = new Uint8Array(pcm.buffer); let text = '';
    for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return {pcm: btoa(text), peak, rms: Math.sqrt(sum / (left.length * 2)), rate};
  }
  window.take = async ({id, agent, mode, hand}) => {
    if (id !== 'scene') {
      const voice = voiceById(contract, id);
      const length = Math.max(...voice.notes.map(n => n.at + n.dur)) + 2;
      return render(length, (ctx, out) => schedule(ctx, out, contract, voice, 0.05, {gain: 1, turn: 0, detune: 0, jitter: 7, agent}));
    }
    const memory = newMemory();
    let n = 1;
    return render(SCENE.at(-1)[0] + 5, (ctx, out) => {
      for (const [at, vid, , by = 'person', key] of SCENE) {
        const voice = voiceById(contract, vid);
        const how = plan(contract, memory, voice, {mode, volume: 0.7, hand}, {now: at * 1000, by, key}, () => ((n = n * 16807 % 2147483647) / 2147483647));
        if (how.play) schedule(ctx, out, contract, voice, at + 0.05, how);
      }
    });
  };
});
const ids = await tab.evaluate(() => window.tosSoundDemo.contract.voices.map(v => v.id));
const takes = [];
for (const id of ids) for (const agent of [false, true]) takes.push([`${id}${agent ? '-agent' : ''}`, await tab.evaluate(spec => window.take(spec), {id, agent})]);
const scene = await tab.evaluate(spec => window.take(spec), {id: 'scene', mode, hand});
await browser.close();

function wav(base64, rate) {
  const pcm = Buffer.from(base64, 'base64'), frames = pcm.length / 4, data = Buffer.alloc(44);
  data.write('RIFF', 0); data.writeUInt32LE(36 + frames * 4, 4); data.write('WAVEfmt ', 8); data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20); data.writeUInt16LE(2, 22); data.writeUInt32LE(rate, 24); data.writeUInt32LE(rate * 4, 28);
  data.writeUInt16LE(4, 32); data.writeUInt16LE(16, 34); data.write('data', 36); data.writeUInt32LE(frames * 4, 40);
  return Buffer.concat([data, pcm]);
}
const db = x => (20 * Math.log10(x)).toFixed(1);
for (const [id, take] of takes) {
  writeFileSync(join(out, `${id}.wav`), wav(take.pcm, take.rate));
  console.log(`${id.padEnd(16)} peak ${db(take.peak)} dBFS  rms ${db(take.rms)} dBFS`);
}
writeFileSync(join(out, `scene-${mode}${hand ? '-hand' : ''}.wav`), wav(scene.pcm, scene.rate));
console.log(`scene (${mode}${hand ? ', hand' : ''}) peak ${db(scene.peak)} dBFS  rms ${db(scene.rms)} dBFS`);
