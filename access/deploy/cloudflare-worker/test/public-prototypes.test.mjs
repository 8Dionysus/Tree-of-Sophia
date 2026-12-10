import assert from 'node:assert/strict';
import test from 'node:test';
import {publicPrototypeAsset, standList} from '../src/public-prototypes.ts';

const STANDS = ['antiquity', 'zarathustra', 'aesthetics', 'population'];

test('public prototype paths map to their built pages', () => {
  for (const [path, page] of [
    ['/zarathustra', '/zarathustra/'], ['/zarathustra/', '/zarathustra/'],
    ['/antiquity', '/antiquity/'], ['/antiquity/', '/antiquity/'],
    ['/aesthetics', '/aesthetics/'], ['/aesthetics/', '/aesthetics/'],
    ['/population', '/population/'], ['/population/', '/population/'],
  ]) {
    assert.equal(publicPrototypeAsset(path, STANDS), page);
  }
  assert.equal(publicPrototypeAsset('/other', STANDS), null);
  assert.equal(publicPrototypeAsset('/home', STANDS), null);
  assert.equal(publicPrototypeAsset('/a/b', STANDS), null);
});

test('a stand the build found is routed with no route added by hand', () => {
  assert.equal(publicPrototypeAsset('/ethics', [...STANDS, 'ethics']), '/ethics/');
  assert.equal(publicPrototypeAsset('/ethics/', STANDS), null);
});

test('the stand list is read once, and asked again when it could not be read', async () => {
  let reads = 0, ok = false;
  const list = standList(async () => { reads++; return ok ? Response.json({schema: 'tos.world.stands.v1', stands: ['antiquity', 3]}) : new Response('', {status: 404}); });
  assert.deepEqual(await list(), []);
  ok = true;
  assert.deepEqual(await list(), ['antiquity']);
  assert.deepEqual(await list(), ['antiquity']);
  assert.equal(reads, 2);
});
