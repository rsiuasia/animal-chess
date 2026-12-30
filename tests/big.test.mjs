import test from 'node:test'; import assert from 'node:assert/strict';
import { G } from './kiki-games.mjs'; import { openMatch } from '../js/match.js'; import { wonLine, lostLine } from '../js/coach.js'; import fs from 'node:fs'; import { Worker } from 'node:worker_threads';
const P = (id, s, r, c, y) => ({ id, s, r, c, y });
const at = (...ps) => { const m = openMatch(G.boards, { board: 'big', two: false, head: false, moves: [] }); m.states[0].ps = ps; return m; };
test('reminders for the lion at the river', () => {
  const lion = P(0, 'b', 7, 1, 6), rat = (s) => P(1, s, 1, 1, 4);
  assert.equal(at(lion).why(0, 1, 5), 'jumps'); assert.equal(at(lion).why(0, 1, 4), 'jumps'); assert.equal(at(lion).why(0, 1, 1), 'far'); assert.equal(at(lion).why(0, 2, 5), 'swim');
  for (const s of ['b', 'r']) for (const y of [5, 3, 2]) assert.equal(at(lion, rat(s)).why(0, 1, y), 'blocked');
  assert.equal(at(lion, P(1, 'r', 8, 1, 2)).why(0, 1, 2), 'weak'); assert.equal(at(P(0, 'b', 6, 3, 4), P(1, 'r', 1, 4, 4)).why(0, 6, 4), 'blocked');
});
test('reminders for the other animals', () => {
  assert.equal(at(P(0, 'b', 3, 1, 6)).why(0, 1, 5), 'swim'); assert.equal(at(P(0, 'b', 8, 0, 6), P(1, 'r', 1, 0, 5)).why(0, 0, 5), 'eleRat');
  assert.equal(at(P(0, 'b', 1, 1, 5), P(1, 'r', 8, 1, 6)).why(0, 1, 6), 'ratOut'); assert.equal(at(P(0, 'b', 1, 1, 6), P(1, 'r', 1, 1, 5)).why(0, 1, 5), 'ratIn');
  assert.equal(at(P(0, 'b', 3, 2, 8)).why(0, 3, 8), 'own'); assert.equal(at(P(0, 'b', 3, 0, 6), P(1, 'r', 5, 0, 5)).why(0, 0, 5), 'weak');
});
// Many whole games: each sentence on the result screens is checked again, straight from the positions
test('win and loss lines are true in 240 big and 400 little games', async () => {
  const parts = await Promise.all([0, 1, 2, 3].map((part) => new Promise((ok, no) => new Worker(new URL('./line-games.mjs', import.meta.url), { workerData: { part } }).once('message', ok).once('error', no))));
  const count = {}; for (const c of parts) for (const k in c) count[k] = (count[k] ?? 0) + c[k]; console.log(count);
});
test('a saved game for each line', () => {
  const games = JSON.parse(fs.readFileSync(new URL('./big-games.json', import.meta.url)));
  for (const [name, moves] of Object.entries(games)) { const m = openMatch(G.boards, { board: 'big', two: false, head: false, moves }), [w, id] = name.split(' '); assert.equal(m.moves.length, moves.length, name);
    if (w === 'won') assert.equal(wonLine(m).id, id); if (w === 'lost') assert.equal(lostLine(m).id, id); }
});
