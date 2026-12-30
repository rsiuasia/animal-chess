import test from 'node:test'; import assert from 'node:assert/strict'; import { series } from './kiki-games.mjs';
test('big board: every game ends, and KiKi (hard) beats easy play', async () => {
  const w = await series('big', 'easy', 'hard', 30, 3);
  assert.equal(w.b + w.r + w.draw, 30); assert.ok(w.r > w.b * 1.3);
});
