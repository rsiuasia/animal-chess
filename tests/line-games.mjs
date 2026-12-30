// A quarter of the games of big.test.mjs
import assert from 'node:assert/strict'; import { workerData, parentPort } from 'node:worker_threads';
import { G } from './kiki-games.mjs'; import { openMatch } from '../js/match.js'; import { wonLine, lostLine } from '../js/coach.js'; import { kikiMove } from '../js/kiki.mjs';
const count = {};
for (let g = workerData.part; g < 640; g += 4) {
  const board = g < 240 ? 'big' : 'little', m = openMatch(G.boards, { board, two: false, head: g % 5 === 0, moves: [] }), wild = g % 3 ? 0.5 : 0.1; // wild: how often blue moves without a plan
  while (!m.winner && m.moves.length < 500) {
    const { ps, turn } = m.now, all = m.R.allMoves(turn, ps), k = turn === 'b' && Math.random() < wild ? all[Math.floor(Math.random() * all.length)] : kikiMove(m.R, ps, { side: turn, seen: m.keys }); m.push(k.p.id, k.m.c, k.m.y);
  }
  const w = m.winner, blue = m.moves.filter(({ p }) => p.s === 'b'), trap = (q) => m.board.traps[q.c + ',' + q.y]; if (!w || w === 'draw') continue;
  if (w === 'b') {
    const l = wonLine(m); count['won ' + l?.id] = (count['won ' + l?.id] ?? 0) + 1; if (!l) { assert.equal(m.how, 'stuck'); continue; }
    assert.ok({ jump: () => blue.some(({ p, m: q }) => p.r === l.a && [6, 7].includes(p.r) && Math.abs(p.c - q.c) + Math.abs(p.y - q.y) > 2), elephant: () => blue.some(({ p, m: q }) => p.r === 1 && q.take?.r === 8), trap: () => blue.some(({ m: q }) => q.take?.r === l.e && trap(q) === 'b'),
      swim: () => blue.some(({ p, m: q }) => p.r === 1 && m.board.river.includes(q.c + ',' + q.y)), catch: () => blue.some(({ p, m: q }) => p.r === l.a && q.take?.r === l.e), walk: () => m.how === 'den' }[l.id](), l.id);
  } else {
    const l = lostLine(m), s = m.states[l.at]; count['lost ' + l.id] = (count['lost ' + l.id] ?? 0) + 1; assert.equal(s.turn, 'b');
    if (l.id !== 'block') {
      const a = m.R.at(s.ps, l.from.c, l.from.y), e = m.R.at(s.ps, l.to.c, l.to.y); assert.equal(a.r, l.a); assert.equal(a.s, 'b'); assert.ok(m.R.moves(a, s.ps).some((q) => q.c === l.to.c && q.y === l.to.y));
      assert.ok(m.states.slice(l.at).filter((x, i) => x.turn === 'b' && l.at + i < m.moves.length).length <= 6, 'one of the last six turns');
      if (l.id === 'couldWin') assert.equal(m.board.dens[l.to.c + ',' + l.to.y], 'r'); else { assert.equal(e.s, 'r'); assert.equal(e.r, l.e); }
      if (l.id === 'trap') { assert.equal(trap(e), 'b'); assert.equal(m.R.strength(e), 0); }
      if (l.id === 'catch') assert.equal(m.board.dens[m.now.ps.find((q) => q.id === e.id).c + ',' + m.now.ps.find((q) => q.id === e.id).y], 'b');
      if (l.id === 'elephant') { assert.equal(a.r, 1); assert.equal(e.r, 8); }
    }
    m.cut(l.at); assert.equal(m.winner, null); assert.equal(m.now.turn, 'b'); assert.ok(m.R.allMoves('b', m.now.ps).length);
  }
}
parentPort.postMessage(count);
