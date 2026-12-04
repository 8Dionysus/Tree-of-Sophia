// @vitest-environment happy-dom
import { expect, test, vi } from 'vitest';

test('Android Back reaches the page keyboard handler and respects its cancellation', async () => {
  vi.stubEnv('MODE', 'android');
  const { mountAndroidSurface } = await import('./android.mjs');
  const input = document.createElement('input');
  document.body.append(input);
  input.focus();

  const keyboard = vi.fn(event => {
    if (event.key === 'Escape' && !event.target.closest('input')) event.preventDefault();
  });
  document.addEventListener('keydown', keyboard, {once: true});
  mountAndroidSurface();

  try {
    expect(window.tosAndroidBack()).toBe(true);
    expect(keyboard).toHaveBeenCalledOnce();
    expect(window.tosAndroidBack()).toBe(false);
  } finally {
    document.removeEventListener('keydown', keyboard);
    delete window.tosAndroidBack;
    delete document.documentElement.dataset.tosAndroid;
    input.remove();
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
