// A recording of the agent's window as a person would see it: the browser's own screencast (frames come only when
// the picture changes), held at a steady frame rate and encoded by ffmpeg. No extension, no desktop capture.
import {spawn, execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, statSync} from 'node:fs';
import {homedir} from 'node:os';
import {dirname, join} from 'node:path';

/** A default file name that two calls in the same second never share: the time, then a number if the name is taken. */
export function freshName(dir, base, ext) {
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  for (let n = 1; ; n += 1) {
    const candidate = join(dir, `${base}-${stamp}${n > 1 ? `-${n}` : ''}.${ext}`);
    if (!existsSync(candidate) && !claimed.has(candidate)) { claimed.add(candidate); return candidate; }
  }
}
const claimed = new Set();

export function videosDir() {
  if (process.env.TOS_KIT_VIDEOS) return process.env.TOS_KIT_VIDEOS;
  let base = null;
  try { base = execFileSync('xdg-user-dir', ['VIDEOS'], {encoding: 'utf8'}).trim(); } catch {}
  if (!base || base === homedir()) base = join(homedir(), 'Videos');
  return join(base, 'ToS');
}

/** The best encoder this ffmpeg has: H.264 where it can, VP9 in WebM otherwise. */
export function pickEncoder() {
  let list = '';
  try { list = execFileSync('ffmpeg', ['-hide_banner', '-encoders'], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']}); }
  catch { return null; }
  if (/\slibx264\s/.test(list)) return {ext: 'mp4', args: ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart']};
  if (/\slibopenh264\s/.test(list)) return {ext: 'mp4', args: ['-c:v', 'libopenh264', '-b:v', '8M', '-pix_fmt', 'yuv420p', '-movflags', '+faststart']};
  if (/\slibvpx-vp9\s/.test(list)) return {ext: 'webm', args: ['-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '30', '-row-mt', '1', '-deadline', 'realtime', '-pix_fmt', 'yuv420p']};
  return {ext: 'mp4', args: ['-c:v', 'mpeg4', '-q:v', '2', '-pix_fmt', 'yuv420p']};
}

export function createRecorder({log = () => {}, limits = {record_min_fps: 1, record_max_fps: 60, record_default_fps: 30}} = {}) {
  let session = null;

  // An agent thinks between its gestures; a person watching the video should not wait for it. With idle 'cut' (the
  // default) the clock writes frames only while a tool is working and for a short tail after it, so the video is the
  // gestures themselves; 'keep' records real time.
  let busy = 0, lastBusy = 0;
  const TAIL_MS = 700;
  const activity = {start() { busy += 1; lastBusy = Date.now(); }, end() { busy = Math.max(0, busy - 1); lastBusy = Date.now(); }};

  // Calls come in concurrently over stdio: the slot is taken before the first await, so a second start is refused
  // instead of leaving an encoder and a capture running that no stop() can reach.
  let starting = null;
  async function start(page, options) {
    if (session) throw new Error(`Запись уже идёт: ${session.path}`);
    if (starting) throw new Error('Запись уже запускается.');
    starting = begin(page, options);
    try { return await starting; } finally { starting = null; }
  }
  // Whoever closes the window first waits for a start under way, so the session it makes can be stopped too.
  const settled = async () => { await starting?.catch(() => {}); };

  async function begin(page, {path, fps = limits.record_default_fps, name = 'tos', idle = 'cut'} = {}) {
    if (!Number.isInteger(fps) || fps < limits.record_min_fps || fps > limits.record_max_fps)
      throw new Error(`fps ${fps}: профиль развёртывания допускает ${limits.record_min_fps}–${limits.record_max_fps}`);
    const encoder = pickEncoder();
    if (!encoder) throw new Error('ffmpeg не найден: запись видео недоступна (снимки tos_kit_screenshot работают).');
    const out = path ?? freshName(videosDir(), name, encoder.ext);
    mkdirSync(dirname(out), {recursive: true});
    const size = await page.evaluate(() => ({w: innerWidth, h: innerHeight, dpr: devicePixelRatio}));
    const cdp = await page.context().newCDPSession(page);
    const ffmpeg = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(fps), '-i', '-',
      '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-r', String(fps), ...encoder.args, out], {stdio: ['pipe', 'ignore', 'pipe']});
    let errors = '';
    ffmpeg.stderr.on('data', chunk => { errors += chunk; });
    // Taken at once: ffmpeg may end before stop() (an unwritable path), and a late listener would wait forever.
    const closed = new Promise(resolve => { ffmpeg.on('close', resolve); ffmpeg.on('error', () => resolve(-1)); });
    // ffmpeg can end while a frame is on its way (EPIPE): note it, stop feeding it, and let stop() report the failure.
    let broken = null;
    ffmpeg.stdin.on('error', error => { broken = error; });
    const state = {path: out, fps, frames: 0, changes: 0, started: Date.now(), latest: null, cdp, ffmpeg, closed, errors: () => errors, broken: () => broken};
    cdp.on('Page.screencastFrame', ({data, sessionId}) => {
      state.latest = Buffer.from(data, 'base64');
      state.changes += 1;
      cdp.send('Page.screencastFrameAck', {sessionId}).catch(() => {});
    });
    try {
      await cdp.send('Page.startScreencast', {format: 'jpeg', quality: 92, everyNthFrame: 1,
        maxWidth: Math.round(size.w * size.dpr), maxHeight: Math.round(size.h * size.dpr)});
    } catch (error) {
      ffmpeg.kill('SIGKILL'); await cdp.detach().catch(() => {});
      throw error;
    }
    // A steady clock: the last picture is held until the next one comes, so the video keeps real time.
    state.idle = idle; state.skipped = 0; state.dropped = 0;
    // Backpressure: while ffmpeg has not taken the last frame, ticks are dropped (and counted), so a slow encoder
    // never piles JPEGs up in the server's memory and stop() waits for one frame at most, not for a backlog.
    let full = false;
    ffmpeg.stdin.on('drain', () => { full = false; });
    state.timer = setInterval(() => {
      if (!state.latest || broken || !ffmpeg.stdin.writable) return;
      if (state.idle === 'cut' && !busy && Date.now() - lastBusy > TAIL_MS && state.frames > fps) { state.skipped += 1; return; }
      if (full) { state.dropped += 1; return; }
      full = !ffmpeg.stdin.write(state.latest);
      state.frames += 1;
    }, 1000 / fps);
    session = state;
    return {recording: out, fps};
  }

  async function stop() {
    if (!session) throw new Error('Запись не идёт.');
    const state = session; session = null;
    clearInterval(state.timer);
    await state.cdp.send('Page.stopScreencast').catch(() => {});
    await state.cdp.detach().catch(() => {});
    state.ffmpeg.stdin.end();
    const code = await state.closed;
    const seconds = (Date.now() - state.started) / 1000;
    if (code !== 0 || state.broken()) throw new Error(`ffmpeg завершился с кодом ${code}${state.broken() ? ` (${state.broken().code ?? state.broken().message})` : ''}: ${state.errors().slice(-400)}`);
    let bytes = 0; try { bytes = statSync(state.path).size; } catch {}
    log(`recorded ${state.path}`);
    return {path: state.path, seconds: Math.round(state.frames / state.fps * 10) / 10, wall_seconds: Math.round(seconds * 10) / 10,
      idle: state.idle, idle_cut_seconds: Math.round(state.skipped / state.fps * 10) / 10, frames: state.frames, dropped_frames: state.dropped, picture_changes: state.changes, bytes};
  }

  return {start, stop, settled, activity, active: () => session ? {path: session.path, seconds: Math.round((Date.now() - session.started) / 100) / 10} : null};
}
