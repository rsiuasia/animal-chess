// One game, saved as a list of moves. Everything else (positions, caught animals, repeats) is worked out from it.
// game = { board: 'little' | 'big', two: boolean, head: boolean, moves: [[piece id, column, row], ...] }
import { makeRules, other } from './rules.mjs';

export function startPieces(board, name, head) {
  const gone = !head ? [] : name === 'big' ? [8, 7] : [7];
  return board.start.map(([s, r, c, y], id) => ({ id, s, r, c, y })).filter((p) => !(p.s === 'r' && gone.includes(p.r)));
}

// Why a move is not allowed: why() in rules.mjs, and the two cases of a jump that it does not know
export function whyNot(R, ps, id, c, y) {
  const p = ps.find((q) => q.id === id), dc = Math.sign(c - p.c), dy = Math.sign(y - p.y);
  if ((p.r === 7 || p.r === 6) && !dc !== !dy && R.wet(p.c + dc, p.y + dy)) {
    let x = p.c + dc, z = p.y + dy, rat = false;
    while (R.wet(x, z)) { rat ||= !!R.at(ps, x, z); x += dc; z += dy; }
    const inside = R.wet(c, y), landing = x === c && z === y;
    if (rat && (inside || landing)) return 'blocked';
    if (inside) return 'jumps';
    if (landing && R.at(ps, c, y)) return 'weak';
  }
  return R.why(p, c, y, ps);
}

export function openMatch(boards, game) {
  const board = boards[game.board], R = makeRules(board);
  const states = [{ ps: startPieces(board, game.board, game.head), turn: 'b' }], keys = [], moves = [];
  keys.push(R.key(states[0].ps, 'b'));
  const M = {
    R, board, game, states, moves, keys,
    get now() { return states[states.length - 1]; },
    get winner() { return R.result(M.now.ps, M.now.turn, keys); }, // null, 'b', 'r' or 'draw'
    get how() { // the reason for the end
      const w = M.winner; if (!w || w === 'draw') return w;
      if (M.now.ps.some((p) => p.s === w && R.denOf(p.c, p.y) === other(w))) return 'den';
      return M.now.ps.some((p) => p.s !== w) ? 'stuck' : 'all';
    },
    why: (id, c, y) => whyNot(R, M.now.ps, id, c, y),
    legal: (id) => { const p = M.now.ps.find((q) => q.id === id); return p ? R.moves(p, M.now.ps) : []; },
    caught: (s) => states[0].ps.filter((p) => p.s === s && !M.now.ps.some((q) => q.id === p.id)),
    push(id, c, y) {
      const p = M.now.ps.find((q) => q.id === id && q.s === M.now.turn), m = p && !M.winner && R.moves(p, M.now.ps).find((k) => k.c === c && k.y === y);
      if (!m) return null;
      const ps = R.apply(M.now.ps, p, m), turn = other(M.now.turn);
      moves.push({ p, m }); states.push({ ps, turn }); keys.push(R.key(ps, turn));
      return { p, m };
    },
    cut(n) { moves.length = Math.min(moves.length, n); states.length = moves.length + 1; keys.length = moves.length + 1; },
    undo() { // against KiKi: her move and yours. With two players: one move
      if (!moves.length) return false;
      let n = moves.length - 1; if (!game.two) while (n > 0 && states[n].turn !== 'b') n--;
      M.cut(n); return true;
    },
    save: () => ({ ...game, moves: moves.map(({ p, m }) => [p.id, m.c, m.y]) }),
  };
  for (const [id, c, y] of game.moves) if (!M.push(id, c, y)) break;
  return M;
}
