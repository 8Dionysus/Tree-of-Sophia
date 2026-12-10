// Where the stands live on this machine: the two doors of the application (TOS-D-0090, access/app) and their bridges.
export const DOORS = {
  work: {title: 'Ваше Древо', live: 8743, bridge: 8742},
  practice: {title: 'Полигон', live: 8745, bridge: 8744},
};
export const STANDS = ['antiquity', 'aesthetics', 'zarathustra', 'population'];

export async function answers(url, timeout = 700) {
  try {
    const response = await fetch(url, {method: 'GET', signal: AbortSignal.timeout(timeout)});
    return response.status < 500;
  } catch { return false; }
}

/** The door that is running now (one loop runs at a time), or the one asked for. */
export async function findDoor(asked) {
  if (process.env.TOS_KIT_URL && !asked) return {door: 'custom', base: process.env.TOS_KIT_URL.replace(/\/$/, ''), bridge: process.env.TOS_KIT_BRIDGE ?? null};
  const order = asked ? [asked] : ['work', 'practice'];
  for (const door of order) {
    const spec = DOORS[door];
    if (!spec) throw new Error(`Нет двери ${door}: есть ${Object.keys(DOORS).join(', ')}`);
    if (await answers(`http://127.0.0.1:${spec.live}/`)) return {door, title: spec.title, base: `http://127.0.0.1:${spec.live}`, bridge: `http://127.0.0.1:${spec.bridge}`};
  }
  return null;
}

export function standUrl(base, {stand = 'antiquity', operator, focus} = {}) {
  const url = new URL(`${base}/${stand}/`);
  if (operator && operator !== 'off') url.searchParams.set('operator', operator);
  if (focus) url.searchParams.set('focus', focus);
  return url.href;
}
