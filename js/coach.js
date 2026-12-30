// Finds the true line for the win and loss screens. No text here: only the id of a line in content/coach.json.
const sq = (q) => q.c + ',' + q.y;

export function wonLine(M) {
  const { R, board, moves } = M, blue = moves.filter(({ p }) => p.s === 'b'), last = (f) => blue.filter(f).pop();
  let x;
  if ((x = last(({ p, m }) => Math.abs(p.c - m.c) + Math.abs(p.y - m.y) > 1))) return { id: 'jump', a: x.p.r };
  if (last(({ p, m }) => p.r === 1 && m.take?.r === 8)) return { id: 'elephant' };
  if ((x = last(({ m }) => m.take && board.traps[sq(m)] === 'b'))) return { id: 'trap', e: x.m.take.r };
  if (last(({ m }) => R.wet(m.c, m.y))) return { id: 'swim' };
  if ((x = last(({ m }) => m.take))) return { id: 'catch', a: x.p.r, e: x.m.take.r };
  return M.how === 'den' ? { id: 'walk' } : null; // "You found a way to the den" is only true for a win in the den
}

// Returns { id, a, e, at, from, to }: 'at' is the number of moves before that moment, from and to are the better move
export function lostLine(M) {
  const { R, board, states, moves } = M;
  const turns = states.map((_, i) => i).filter((i) => i < moves.length && states[i].turn === 'b'), recent = turns.slice(-6).reverse();
  const inDen = M.how === 'den' ? M.now.ps.find((p) => p.s === 'r' && R.denOf(p.c, p.y) === 'b') : null;
  const tests = {
    couldWin: (p, m) => R.denOf(m.c, m.y) === 'r',
    trap: (p, m) => m.take && board.traps[sq(m)] === 'b',
    catch: (p, m) => inDen && m.take?.id === inDen.id,
    elephant: (p, m) => p.r === 1 && m.take?.r === 8,
  };
  for (const [id, test] of Object.entries(tests)) for (const i of recent) {
    const did = moves[i];
    const hit = R.allMoves('b', states[i].ps).find(({ p, m }) => test(p, m) && !(did.p.id === p.id && sq(did.m) === sq(m)));
    if (hit) return { id, a: hit.p.r, e: hit.m.take?.r, at: i, from: { c: hit.p.c, y: hit.p.y }, to: { c: hit.m.c, y: hit.m.y } };
  }
  return { id: 'block', at: turns.length >= 3 ? turns[turns.length - 3] : 0 };
}
