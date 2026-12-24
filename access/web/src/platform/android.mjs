export const androidBuild = import.meta.env?.MODE === 'android';
const bridge = androidBuild ? globalThis.TosAndroid : null;
const lastPlaceKey = 'tos.android.last-place.v1';
const stands = new Set(['antiquity', 'zarathustra', 'aesthetics', 'population']);
let messageId = 0;
const pending = new Map();
let saving = false;

if (bridge) {
  bridge.onmessage = ({data}) => {
    const {id, ok} = JSON.parse(data);
    pending.get(id)?.(ok);
  };
}

export function sendToAndroid(type, fields = {}) {
  if (!bridge) return false;
  bridge.postMessage(JSON.stringify({type, ...fields}));
  return true;
}

export function requestAndroid(type, fields, timeout = 15000) {
  return new Promise((resolve, reject) => {
    const id = ++messageId;
    const timer = setTimeout(() => settle(false), timeout);
    function settle(ok) {
      clearTimeout(timer);
      pending.delete(id);
      if (ok) resolve();
      else reject(new Error('The device could not complete the request.'));
    }
    pending.set(id, settle);
    try { sendToAndroid(type, {id, ...fields}); }
    catch { settle(false); }
  });
}

export async function downloadText(name, text, mime, view = globalThis) {
  if (!bridge) {
    const url = view.URL.createObjectURL(new view.Blob([text], {type: mime}));
    const link = view.document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    view.setTimeout(() => view.URL.revokeObjectURL(url), 1000);
    return;
  }
  if (saving) throw new Error('An export is already open on this device.');
  saving = true;
  let open = false;
  try {
    await requestAndroid('export.begin', {name, mime});
    open = true;
    for (let offset = 0; offset < text.length;) {
      let end = Math.min(offset + 65536, text.length);
      const last = text.charCodeAt(end - 1);
      if (end < text.length && last >= 0xd800 && last <= 0xdbff) end--;
      await requestAndroid('export.chunk', {chunk: text.slice(offset, end)});
      offset = end;
    }
    await requestAndroid('export.end');
  } catch (error) {
    if (open) await requestAndroid('export.cancel').catch(() => {});
    throw error;
  } finally {
    saving = false;
  }
}

export async function copyText(text, view = globalThis) {
  if (text.length <= 180000 && sendToAndroid('clipboard', {text})) return;
  await view.navigator.clipboard.writeText(text);
}

/** The page's speech recognition; the Android WebView has none and the app asks for no microphone. */
export function speechRecognition(view = globalThis) {
  if (androidBuild) return null;
  return view.SpeechRecognition ?? view.webkitSpeechRecognition ?? null;
}

export function shareableUrl(value) {
  if (!androidBuild) return String(value);
  const url = new URL(value);
  if (url.origin === 'https://appassets.androidplatform.net') url.hostname = 'treeofsophia.com';
  return url.href;
}

export function lastPlace() {
  if (!androidBuild) return null;
  try {
    const place = JSON.parse(localStorage.getItem(lastPlaceKey));
    const url = new URL(place?.href, location.origin);
    if (url.origin !== location.origin || !stands.has(url.pathname.split('/').filter(Boolean).join('/'))) return null;
    return place;
  } catch {
    return null;
  }
}

export function mountAndroidSurface({stand, getAddress} = {}) {
  if (!androidBuild) return;
  document.documentElement.dataset.tosAndroid = '';
  const match = () => document.querySelector('meta[name="theme-color"]');
  const setTheme = () => sendToAndroid('theme', {background: match()?.content});
  addEventListener('site-theme', setTheme);
  setTheme();
  const remember = () => {
    if (!stands.has(stand)) return;
    try {
      const url = new URL(getAddress?.() ?? location.href, location.href);
      localStorage.setItem(lastPlaceKey, JSON.stringify({stand, href: url.pathname + url.search + url.hash}));
    } catch {}
  };
  if (stand) {
    remember();
    addEventListener('pagehide', remember);
    document.addEventListener('visibilitychange', () => { if (document.hidden) remember(); });
    addEventListener('hashchange', remember);
  }

  window.tosAndroidBack = () => {
    const dialog = Array.from(document.querySelectorAll('dialog[open]')).at(-1);
    if (dialog) {
      if (dialog.dispatchEvent(new Event('cancel', {cancelable: true}))) dialog.close();
      return true;
    }
    // Back is Escape where a key would land: layers such as the corpus reader listen on their own root.
    // When the focused field lets it pass, the page itself still closes its topmost layer.
    const escape = target => !target.dispatchEvent(new KeyboardEvent('keydown', {
      key: 'Escape', code: 'Escape', bubbles: true, cancelable: true,
    }));
    const focused = document.activeElement;
    if (focused instanceof Element && focused !== document.body && focused.isConnected && escape(focused)) return true;
    return escape(document.body);
  };
  // The predictive back gesture (Android 14 and later): the app passes its progress, and the layer Back would close
  // shrinks a little toward the edge the finger comes from, as Material's predictive back does. A cancelled gesture
  // (a negative progress) returns it; a finished one closes it through tosAndroidBack.
  window.tosAndroidBackProgress = (progress, fromRight) => {
    const root = document.documentElement;
    if (!(progress >= 0)) {
      delete root.dataset.backGesture;
      root.style.removeProperty('--tos-back');
      return;
    }
    root.dataset.backGesture = fromRight ? 'right' : 'left';
    root.style.setProperty('--tos-back', String(Math.min(1, progress)));
  };
}
