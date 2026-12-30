import test from 'node:test'; import assert from 'node:assert/strict';
import { G } from './kiki-games.mjs'; import { openMatch } from '../js/match.js'; import { wonLine, lostLine } from '../js/coach.js';
const open = (moves = [], o = {}) => openMatch(G.boards, { board: 'little', two: false, head: false, moves, ...o });
// Little board ids: blue lion 0 (1,3), cat 1 (2,3), dog 2 (3,3); red lion 3 (3,1), cat 4 (2,1), dog 5 (1,1)
const lionWins = [[0, 0, 3], [3, 4, 1], [0, 0, 2], [3, 3, 1], [0, 0, 1], [3, 4, 1], [0, 0, 0], [3, 3, 1], [0, 1, 0], [3, 4, 1], [0, 2, 0]];
const lionLoses = [[0, 0, 3], [3, 4, 1], [0, 1, 3], [3, 4, 2], [0, 0, 3], [3, 4, 3], [0, 1, 3], [3, 4, 4], [0, 0, 3], [3, 3, 4], [0, 1, 3], [3, 2, 4]];
test('a saved game opens at the same position', () => { const a = open(lionWins.slice(0, 5)), b = open(a.save().moves); assert.deepEqual(b.now, a.now); assert.equal(b.now.turn, 'r'); });
test('a damaged save keeps the good moves', () => assert.equal(open([[0, 0, 3], [3, 0, 0], [0, 0, 2]]).moves.length, 1));
test('moves that are not allowed, or out of turn, change nothing', () => { const m = open(); assert.equal(m.push(3, 3, 2), null); assert.equal(m.push(0, 1, 1), null); assert.equal(m.push(1, 2, 4), null); assert.equal(m.moves.length, 0); });
test('undo against KiKi takes back two moves, or one while she thinks', () => { let m = open(lionWins.slice(0, 4)); m.undo(); assert.equal(m.moves.length, 2); m = open(lionWins.slice(0, 5)); m.undo(); assert.equal(m.moves.length, 4); assert.equal(m.now.turn, 'b'); assert.equal(open().undo(), false); });
test('undo with two players takes back one move', () => { const m = open(lionWins.slice(0, 4), { two: true }); m.undo(); assert.equal(m.moves.length, 3); });
test('head start: red plays without its strongest animals', () => { assert.equal(open([], { head: true }).now.ps.length, 5); const r = open([], { head: true, board: 'big' }).now.ps.filter((p) => p.s === 'r').map((p) => p.r); assert.deepEqual(r.sort(), [1, 2, 3, 4, 5, 6]); });
test('win in the den, and a line that is true', () => { const m = open(lionWins); assert.equal(m.winner, 'b'); assert.equal(m.how, 'den'); assert.deepEqual(wonLine(m), { id: 'walk' }); });
test('the line about a catch names the right animals', () => { const m = open([[1, 2, 2], [3, 4, 1], [1, 2, 1]]); assert.deepEqual(wonLine(m), { id: 'catch', a: 2, e: 2 }); });
test('loss: the moment is a real position with blue to move, and the better move was possible', () => {
  const m = open(lionLoses); assert.equal(m.winner, 'r'); assert.equal(m.how, 'den');
  const l = lostLine(m); assert.equal(m.states[l.at].turn, 'b'); assert.equal(l.id, 'block'); assert.equal(l.at, 6);
  m.cut(l.at); assert.equal(m.winner, null); assert.equal(m.now.turn, 'b'); });
test('loss: a missed walk into the red den comes first', () => {
  const m = open([...lionWins.slice(0, 9), [3, 4, 1], [0, 0, 0], [3, 4, 2], [0, 0, 1], [3, 4, 3], [0, 0, 0], [3, 4, 4], [0, 0, 1], [3, 3, 4], [0, 0, 0], [3, 2, 4]]);
  assert.equal(m.winner, 'r'); const l = lostLine(m); assert.equal(l.id, 'couldWin'); assert.equal(l.a, 7); assert.deepEqual(l.to, { c: 2, y: 0 }); assert.equal(l.at, 10); });
test('draw at the third repeat', () => { const back = [[0, 0, 3], [3, 4, 1], [0, 1, 3], [3, 3, 1]], m = open([...back, ...back]); assert.equal(m.winner, 'draw'); assert.equal(open([...back, ...back.slice(0, 3)]).winner, null); });
