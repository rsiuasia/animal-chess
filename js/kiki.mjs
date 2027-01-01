import { other } from './rules.mjs';
// KiKi's move. level 'easy': 40 % of her moves are nearly random. level 'hard': she thinks a few moves ahead.
// Or a level of the journey, { wander, sees, plans }: the chance that a move is nearly random, that she notices a catch, a danger
// or an open den (each on its own), and that she thinks ahead this turn.
const EASY = { wander: 0.4, sees: 1, plans: 0 }, HARD = { wander: 0, sees: 1, plans: 1 };
const cache = new WeakMap();
function dens(R) { if (!cache.has(R)) cache.set(R, Object.fromEntries(Object.entries(R.board.dens).map(([k, s]) => [s, k.split(',').map(Number)]))); return cache.get(R); }
// Good for side s: animals still on the board, and how near they are to the other den
function value(R, ps, s) {
  const D = dens(R); let v = 0;
  for (const s2 of ['b', 'r']) {
    let near = 99; const g = D[other(s2)];
    for (const q of ps) if (q.s === s2) { const d = Math.abs(q.c - g[0]) + Math.abs(q.y - g[1]); v += (s2 === s ? 1 : -1) * (6 + q.r + (q.r === 1 ? 3 : 0) - d * 0.15); near = Math.min(near, d); }
    v += (s2 === s ? -1 : 1) * near * 0.8;
  }
  return v;
}
function search(R, ps, side, depth, lo, hi) {
  const w = R.result(ps, side); if (w) return w === side ? 1000 + depth : -1000 - depth;
  if (!depth) return value(R, ps, side);
  const all = R.allMoves(side, ps).sort((a, b) => (b.m.take ? b.m.take.r + 1 : 0) - (a.m.take ? a.m.take.r + 1 : 0));
  let best = -Infinity;
  for (const { p, m } of all) { best = Math.max(best, -search(R, R.apply(ps, p, m), other(side), depth - 1, -hi, -lo)); lo = Math.max(lo, best); if (lo >= hi) break; }
  return best;
}
function hardMove(R, ps, side, seen, random) {
  const depth = R.board.cols === 5 ? 4 : 2; let best = null;
  for (const { p, m } of R.allMoves(side, ps)) {
    const nx = R.apply(ps, p, m), k = R.key(nx, other(side));
    const v = -search(R, nx, other(side), depth, -Infinity, best ? -best.v + 1 : Infinity) - 3 * seen.filter((x) => x === k).length + random() * 0.4;
    if (!best || v > best.v) best = { v, p, m };
  }
  return best;
}
export function kikiMove(R, ps, { side = 'r', level = 'easy', seen = [], random = Math.random } = {}) {
  const mind = level === 'easy' ? EASY : level === 'hard' ? HARD : level;
  const chance = (x) => x >= 1 || (x > 0 && random() < x);
  if (chance(mind.plans)) return hardMove(R, ps, side, seen, random);
  const goalKey = Object.keys(R.board.dens).find((k) => R.board.dens[k] === other(side)), goal = goalKey.split(',').map(Number);
  const dist = (c, y, g) => Math.abs(c - g[0]) + Math.abs(y - g[1]);
  const loose = random() < mind.wander, sees = { den: chance(mind.sees), take: chance(mind.sees), danger: chance(mind.sees) };
  let best = null;
  for (const { p, m } of R.allMoves(side, ps)) {
    const nx = R.apply(ps, p, m);
    let v = random() * (loose ? 40 : 3);
    if (sees.den && R.result(nx, other(side)) === side) v += 1000;
    if (sees.take && m.take) v += 4 + m.take.r;
    v += (dist(p.c, p.y, goal) - dist(m.c, m.y, goal)) * 0.9;
    v -= 4 * seen.filter((k) => k === R.key(nx, other(side))).length;
    let worst = 0;
    if (sees.danger) for (const { m: k } of R.allMoves(other(side), nx)) {
      if (R.denOf(k.c, k.y) === side) worst = Math.max(worst, 500);
      if (k.take) worst = Math.max(worst, k.take.id === p.id ? 3 + p.r * 0.8 : 0);
    }
    v -= worst;
    if (!best || v > best.v) best = { v, p, m };
  }
  return best; // null when she cannot move
}
