// @vitest-environment happy-dom
import { expect, test, vi } from 'vitest';

test('Android Back reaches the page keyboard handler and respects its cancellation', async () => {
  vi.stubEnv('MODE', 'android');
  const { mountAndroidSurface } = await import('./android.mjs');
  const input = document.createElement('input');
  document.body.append(input);
  input.focus();

  // The page closes one open layer per Escape and lets keys typed into a field pass.
  let layerOpen = true;
  const keyboard = vi.fn(event => {
    if (event.key !== 'Escape' || event.target.closest('input') || !layerOpen) return;
    layerOpen = false;
    event.preventDefault();
  });
  document.addEventListener('keydown', keyboard);
  mountAndroidSurface();

  try {
    expect(window.tosAndroidBack()).toBe(true);
    expect(layerOpen).toBe(false);
    expect(keyboard.mock.calls.map(([event]) => event.target)).toEqual([input, document.body]);
    expect(window.tosAndroidBack()).toBe(false);
  } finally {
    document.removeEventListener('keydown', keyboard);
    delete window.tosAndroidBack;
    delete document.documentElement.dataset.tosAndroid;
    input.remove();
    vi.unstubAllEnvs();
  }
});

test('Android Back reaches a layer that listens for Escape on its own root', async () => {
  vi.stubEnv('MODE', 'android');
  const { mountAndroidSurface } = await import('./android.mjs');
  const reader = document.createElement('section');
  const control = document.createElement('button');
  reader.append(control);
  document.body.append(reader);
  control.focus();

  let open = true;
  reader.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !open) return;
    event.stopPropagation();
    event.preventDefault();
    open = false;
  });
  const page = vi.fn();
  document.addEventListener('keydown', page);
  mountAndroidSurface();

  try {
    expect(window.tosAndroidBack()).toBe(true);
    expect(open).toBe(false);
    expect(page).not.toHaveBeenCalled();
  } finally {
    document.removeEventListener('keydown', page);
    delete window.tosAndroidBack;
    delete document.documentElement.dataset.tosAndroid;
    reader.remove();
    vi.unstubAllEnvs();
  }
});

test('a copied Android link preserves the public path and its reading reference', async () => {
  vi.stubEnv('MODE', 'android');
  try {
    const {shareableUrl} = await import('./android.mjs');
    const local = 'https://appassets.androidplatform.net/antiquity/?lang=es#reading=%7B%22unitId%22%3A%2225%22%7D';
    expect(shareableUrl(local)).toBe(local.replace('appassets.androidplatform.net', 'treeofsophia.com'));
  } finally {
    vi.unstubAllEnvs();
  }
});

test('the predictive back gesture marks the page with its edge and progress, and a cancel clears both', async () => {
  vi.stubEnv('MODE', 'android');
  const { mountAndroidSurface } = await import('./android.mjs');
  const root = document.documentElement;
  mountAndroidSurface();
  try {
    window.tosAndroidBackProgress(0.25, 0);
    expect(root.dataset.backGesture).toBe('left');
    expect(root.style.getPropertyValue('--tos-back')).toBe('0.25');
    window.tosAndroidBackProgress(1.4, 1);
    expect(root.dataset.backGesture).toBe('right');
    expect(root.style.getPropertyValue('--tos-back')).toBe('1');
    window.tosAndroidBackProgress(-1, 1);
    expect(root.dataset.backGesture).toBeUndefined();
    expect(root.style.getPropertyValue('--tos-back')).toBe('');
  } finally {
    delete window.tosAndroidBack;
    delete window.tosAndroidBackProgress;
    delete root.dataset.tosAndroid;
    vi.unstubAllEnvs();
  }
});
