// The lessons without a screen: what is finished, what is open, the lesson boards and the pairs of lesson 2.
// player.lessons: ids of finished lessons. player.progress: { lesson id: where the player stopped }
import { makeRules } from './rules.mjs';
import { whyNot } from './match.js';

export const nextLesson = (all, p) => all.find((l) => !p.lessons.includes(l.id))?.id ?? null;
export const stateOf = (all, p, id) => (p.lessons.includes(id) ? 'done' : nextLesson(all, p) === id ? 'next' : p.allLessons ? 'open' : 'later');
export const finish = (p, id) => { if (!p.lessons.includes(id)) p.lessons.push(id); };

// Works like openMatch() in match.js, for one blue animal that moves alone (piece 0)
export function openLesson(L, saved = []) {
  const R = makeRules(L.board), states = [{ ps: L.start.map(([s, r, c, y], id) => ({ id, s, r, c, y })) }], moves = [];
  const B = {
    R, board: L.board, states, moves,
    get now() { return states[states.length - 1]; },
    get atGoal() { const p = B.now.ps[0]; return p.c === L.goal[0] && p.y === L.goal[1]; },
    // A walk around the river does not count as swimming or jumping: the last sentence must be true
    get done() {
      if (!B.atGoal) return false;
      if (L.needs === 'swim') return moves.some(({ p, m }) => R.wet(p.c, p.y) && m.c === L.goal[0]);
      if (L.needs === 'jump') return moves.some(({ p, m }) => Math.abs(p.c - m.c) + Math.abs(p.y - m.y) > 1);
      return true;
    },
    legal: () => (B.done ? [] : R.moves(B.now.ps[0], B.now.ps)),
    why: (id, c, y) => whyNot(R, B.now.ps, id, c, y),
    push(c, y) {
      const p = B.now.ps[0], m = B.legal().find((k) => k.c === c && k.y === y); if (!m) return null;
      states.push({ ps: R.apply(B.now.ps, p, m) }); moves.push({ p, m }); return { p, m };
    },
    save: () => moves.map(({ m }) => [m.c, m.y]),
  };
  for (const [c, y] of saved) if (!B.push(c, y)) break;
  return B;
}

// Five new pairs: three easy ones, then two that are close in strength. Never rat and elephant, never a pair twice
export function newPairs(random = Math.random) {
  const all = []; for (let a = 1; a < 9; a++) for (let b = a + 1; b < 9; b++) if (!(a === 1 && b === 8)) all.push([a, b]);
  const some = (list, n) => { const from = [...list], out = []; while (out.length < n) out.push(from.splice(Math.floor(random() * from.length), 1)[0]); return out; };
  return [...some(all.filter(([a, b]) => b - a > 2), 3), ...some(all.filter(([a, b]) => b - a < 2), 2)].map((p) => (random() < 0.5 ? p : [p[1], p[0]]));
}
