import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { makeRules, other } from '../js/rules.mjs'; import { kikiMove } from '../js/kiki.mjs';
const G = JSON.parse(fs.readFileSync(new URL('../content/game.json', import.meta.url))), R = makeRules(G.boards.big);
const P = (s, r, c, y, id) => ({ s, r, c, y, id }), mv = (p, ps) => R.moves(p, ps).map((m) => m.c + ',' + m.y).sort().join(' ');
const start = (b) => G.boards[b].start.map(([s, r, c, y], id) => ({ id, s, r, c, y }));
test('16 pieces on the big board, 6 on the little one', () => { assert.equal(start('big').length, 16); assert.equal(start('little').length, 6); });
test('lion jumps sideways', () => { const l = P('b', 7, 3, 4, 0); assert.equal(mv(l, [l]), '0,4 3,3 3,5 6,4'); });
test('tiger jumps up, a swimming rat of either side blocks it', () => { const t = P('b', 6, 1, 6, 0); assert.equal(mv(t, [t]), '0,6 1,2 1,7 2,6'); for (const s of ['b', 'r']) assert.equal(mv(t, [t, P(s, 1, 1, 4, 1)]), '0,6 1,7 2,6'); });
test('a jump may catch only a weaker animal', () => { const t = P('b', 6, 1, 6, 0); assert.match(mv(t, [t, P('r', 5, 1, 2, 1)]), /1,2/); assert.doesNotMatch(mv(t, [t, P('r', 7, 1, 2, 1)]), /1,2/); });
test('only the rat swims', () => { const d = P('b', 3, 1, 6, 0); assert.equal(mv(d, [d]), '0,6 1,7 2,6'); const r = P('b', 1, 1, 6, 0); assert.match(mv(r, [r]), /1,5/); });
test('rat cannot catch from water to land or land to water, but can in the water', () => {
  let r = P('b', 1, 1, 5, 0); assert.doesNotMatch(mv(r, [r, P('r', 8, 1, 6, 1)]), /1,6/); r = P('b', 1, 1, 6, 0); assert.doesNotMatch(mv(r, [r, P('r', 1, 1, 5, 1)]), /1,5/);
  r = P('b', 1, 1, 5, 0); assert.match(mv(r, [r, P('r', 1, 1, 4, 1)]), /1,4/); });
test('rat catches elephant, elephant cannot catch rat', () => { const r = P('b', 1, 0, 6, 0), e = P('r', 8, 1, 6, 1); assert.equal(R.beats(r, e), true); assert.equal(R.beats(e, r), false); });
test('same strength catches', () => assert.equal(R.beats(P('b', 5, 3, 3, 0), P('r', 5, 3, 4, 1)), true));
test('a trap makes strength 0, even for the elephant or a rat facing an elephant', () => { const t = P('r', 8, 3, 7, 1); assert.equal(R.strength(t), 0); assert.equal(R.beats(P('b', 2, 3, 6, 0), t), true); assert.equal(R.beats(P('b', 8, 3, 6, 0), P('r', 1, 3, 7, 1)), true); });
test('your own trap does not weaken you', () => { const c = P('b', 2, 3, 7, 0); assert.equal(R.strength(c), 2); assert.equal(R.beats(P('r', 1, 3, 6, 1), c), false); });
test('never into your own den', () => { const c = P('b', 2, 2, 8, 0); assert.equal(mv(c, [c]), '1,8 2,7'); });
test('wins: den, all caught, no move left; draw on the third repeat', () => {
  const b = P('b', 7, 3, 0, 0), x = P('r', 2, 0, 0, 1); assert.equal(R.result([b, x], 'r'), 'b'); assert.equal(R.result([P('b', 7, 0, 5, 0)], 'r'), 'b');
  const stuck = [P('r', 1, 0, 0, 1), P('b', 7, 1, 0, 2), P('b', 7, 0, 1, 3)]; assert.equal(R.result(stuck, 'r'), 'b');
  const ps = start('big'), k = R.key(ps, 'b'); assert.equal(R.result(ps, 'b', [k, k]), null); assert.equal(R.result(ps, 'b', [k, k, k]), 'draw'); });
