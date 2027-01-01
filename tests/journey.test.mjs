import test from 'node:test'; import assert from 'node:assert/strict';
import { LEVELS, STARS, allStars, badge, freshJourney, levelState, mindOf, newGame, nextLevel, score, starsOf } from '../js/journey.js';
const play = (J, n, w) => { const g = newGame(n); score(J, g, w); return g; };
test('20 levels, each at least as hard as the one before it on the same board', () => {
  assert.equal(LEVELS.length, 20);
  LEVELS.slice(1).forEach((l, i) => { const k = LEVELS[i]; if (k.board === l.board && k.head === l.head) assert.ok(l.mind.wander <= k.mind.wander && l.mind.sees >= k.mind.sees && l.mind.plans >= k.mind.plans, 'level ' + l.n); });
  assert.deepEqual(LEVELS.map((l) => badge(l.n)).filter(Boolean), [1, 2, 3, 4, 5, 6, 7, 8]);
});
test('five wins open the next level, and a loss or a draw takes nothing away', () => {
  const J = freshJourney(); assert.equal(levelState(J, 2), 'later');
  for (const w of ['b', 'r', 'b', 'draw', 'b', 'r', 'b']) play(J, 1, w);
  assert.equal(starsOf(J, 1), 4); assert.equal(levelState(J, 1), 'next'); assert.equal(levelState(J, 2), 'later');
  assert.equal(play(J, 1, 'b').star, STARS); assert.equal(levelState(J, 1), 'done'); assert.equal(levelState(J, 2), 'next');
  assert.equal(play(J, 1, 'b').star, undefined); assert.equal(starsOf(J, 1), STARS); // playing it again gives no sixth star
});
test('after three lost games in a row KiKi plays easier, until a win', () => {
  const J = freshJourney(), usual = mindOf(J, 20); play(J, 20, 'r'); play(J, 20, 'r'); assert.deepEqual(mindOf(J, 20), usual);
  play(J, 20, 'r'); assert.ok(mindOf(J, 20).plans < usual.plans && mindOf(J, 20).wander > usual.wander);
  J.help = false; assert.deepEqual(mindOf(J, 20), usual); J.help = true; play(J, 20, 'b'); assert.deepEqual(mindOf(J, 20), usual);
});
test('all 100 stars', () => { const J = freshJourney(); for (const { n } of LEVELS) for (let i = 0; i < 5; i++) play(J, n, 'b'); assert.equal(allStars(J), 100); assert.equal(nextLevel(J), null); });
