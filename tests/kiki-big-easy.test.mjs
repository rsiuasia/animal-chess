import test from 'node:test'; import assert from 'node:assert/strict'; import { series } from './kiki-games.mjs';
test('big board: every game ends, and KiKi (easy) beats random play', async () => {
  const w = await series('big', 'random', 'easy', 100);
  assert.equal(w.b + w.r + w.draw, 100); assert.ok(w.r > 75);
});
