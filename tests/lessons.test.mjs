import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { openLesson, newPairs, nextLesson, stateOf, finish } from '../js/lessons.js';
const read = (f) => JSON.parse(fs.readFileSync(new URL('../content/' + f, import.meta.url))), ALL = read('lessons.json'), L = (id) => ALL.find((l) => l.id === id);
test('eight lessons, in the order of the prompt, each with its line and texts', () => {
  assert.deepEqual(ALL.map((l) => l.id), ['walk', 'stronger', 'mini', 'rat', 'trap', 'swim', 'jump', 'game']); assert.deepEqual(read('coach.json').lessons.map((l) => l.id), ALL.map((l) => l.id));
  const ui = { ...read('ui-text.json'), ...read('extra-text.json').text }; for (const l of ALL) for (const k of ['name', 'title', 'rule', 'first', 'done']) if (l[k]) assert.ok(ui[l[k]], l[k]);
  for (const l of ALL) if (l.board) assert.ok(fs.existsSync(new URL('../art/' + l.board.picture, import.meta.url)));
});
test('lesson 1: the dog reaches the red den', () => { const s = [[1, 2], [1, 1], [1, 0], [2, 0], [3, 0]]; assert.equal(openLesson(L('walk'), s).done, false); assert.equal(openLesson(L('walk'), [...s, [4, 0]]).done, true); });
test('lesson 5: the cat catches the elephant, and nothing else finishes it', () => {
  const B = openLesson(L('trap')); assert.equal(B.R.strength(B.now.ps[1]), 0); B.push(1, 2); assert.equal(B.done, false); B.push(1, 1); B.push(1, 0); assert.equal(B.why(0, 2, 0), 'own'); B.push(1, 1); assert.ok(B.push(2, 1).m.take); assert.equal(B.done, true); assert.deepEqual(B.legal(), []);
});
test('lesson 6: only a swim across the river counts', () => {
  assert.equal(openLesson(L('swim'), [[2, 1], [3, 1], [4, 1]]).done, true);
  const round = [[1, 2], [1, 3], [2, 3], [3, 3], [4, 3], [4, 2], [4, 1]]; const B = openLesson(L('swim'), round); assert.equal(B.atGoal, true); assert.equal(B.done, false);
  assert.equal(openLesson(L('swim'), [[2, 1], [1, 1], ...round]).done, false, 'in and out on the same side'); B.push(3, 1); B.push(4, 1); assert.equal(B.done, true);
});
test('lesson 7: only a jump counts', () => {
  assert.equal(openLesson(L('jump'), [[4, 1]]).done, true); const B = openLesson(L('jump'), [[1, 2], [1, 3], [2, 3], [3, 3], [4, 3], [4, 2], [4, 1]]); assert.equal(B.atGoal, true); assert.equal(B.done, false);
  assert.equal(openLesson(L('jump')).why(0, 2, 1), 'jumps'); B.push(1, 1); B.push(4, 1); assert.equal(B.done, true);
});
test('lesson 2: five new pairs, the last two close, never rat and elephant', () => {
  const seen = new Set(); for (let i = 0; i < 3000; i++) {
    const P = newPairs(), d = P.map(([a, b]) => Math.abs(a - b)); assert.equal(P.length, 5); assert.equal(new Set(P.map((p) => [...p].sort().join())).size, 5);
    assert.ok(d.slice(0, 3).every((x) => x > 2) && d.slice(3).every((x) => x === 1)); assert.ok(!P.some((p) => p.includes(1) && p.includes(8))); seen.add(JSON.stringify(P));
  } assert.ok(seen.size > 2900, 'new each time');
});
test('a finished lesson opens the next one', () => {
  const p = { lessons: [], allLessons: false }, s = (id) => stateOf(ALL, p, id); assert.deepEqual([s('walk'), s('stronger')], ['next', 'later']); finish(p, 'walk'); finish(p, 'walk'); assert.deepEqual(p.lessons, ['walk']); assert.deepEqual([s('walk'), s('stronger'), s('mini')], ['done', 'next', 'later']);
  p.allLessons = true; assert.equal(s('game'), 'open'); for (const l of ALL) finish(p, l.id); assert.equal(nextLesson(ALL, p), null); assert.equal(s('game'), 'done');
});
