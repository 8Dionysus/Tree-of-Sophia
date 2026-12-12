import {test} from 'node:test';
import assert from 'node:assert/strict';
import {distinctPrintedPages,pagesNotInEdition} from './printed-pages.mjs';
test('range labels are not repeated while distinct pages and unknown formats are preserved',()=>{
  assert.deepEqual(distinctPrintedPages('pp. 126–127',['p. 127','p. 128']),['pp. 126–127','p. 128']);
  assert.deepEqual(distinctPrintedPages('p. 126',['p. 127']),['p. 126','p. 127']);
  assert.deepEqual(distinctPrintedPages('126a–127b',['p. 127']),['126a–127b','p. 127']);
});

test('edition page suffixes are not repeated and extra context survives',()=>{
  assert.deepEqual(pagesNotInEdition('Edition, p. 195.',['p. 195']),[]);
  assert.deepEqual(pagesNotInEdition('Edition, pp. 126–127',['p. 126','p. 127','p. 128']),['p. 128']);
  assert.deepEqual(pagesNotInEdition('Edition, p. 195.',['section II, p. 195']),['section II, p. 195']);
  assert.deepEqual(pagesNotInEdition('Edition 195',['p. 195']),['p. 195']);
});
