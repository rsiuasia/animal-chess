import test from 'node:test'; import assert from 'node:assert/strict'; import { series } from './kiki-games.mjs';
test('little board: every game ends, and KiKi (hard) beats easy play', async () => {
  const w = await series('little', 'easy', 'hard', 400, 4);
  assert.equal(w.b + w.r + w.draw, 400); assert.ok(w.r > w.b * 1.3);
});
