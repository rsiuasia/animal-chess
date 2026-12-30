// The rules of Animal Chess, tested. Pure functions: no screen, no text.
// A piece is { id, s: 'b' | 'r' (blue or red), r: strength 1-8, c: column, y: row }. Row 0 is red's end.
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export const other = (s) => (s === 'b' ? 'r' : 'b');
export function makeRules(board) {
  const sq = (c, y) => c + ',' + y, river = new Set(board.river);
  const wet = (c, y) => river.has(sq(c, y));
  const denOf = (c, y) => board.dens[sq(c, y)], trapOf = (c, y) => board.traps[sq(c, y)];
  const at = (ps, c, y) => ps.find((q) => q.c === c && q.y === y);
  // Strength shown on the badge: 0 in a trap of the other side
  const strength = (p) => { const t = trapOf(p.c, p.y); return t && t !== p.s ? 0 : p.r; };
  function beats(a, d) {
    if (a.s === d.s) return false;
    if (wet(a.c, a.y) !== wet(d.c, d.y)) return false; // the rat cannot catch from water to land or land to water
    if (trapOf(d.c, d.y) === a.s) return true;         // stuck in the catcher's trap: strength 0
    if (a.r === 1 && d.r === 8) return true;
    if (a.r === 8 && d.r === 1) return false;
    return a.r >= d.r;
  }
  function moves(p, ps) {
    const out = [];
    for (const [dc, dy] of DIRS) {
      let c = p.c + dc, y = p.y + dy, blocked = false;
      if (wet(c, y) && (p.r === 7 || p.r === 6)) while (wet(c, y)) { if (at(ps, c, y)) blocked = true; c += dc; y += dy; }
      if (blocked || c < 0 || y < 0 || c >= board.cols || y >= board.rows) continue;
      if (wet(c, y) && p.r !== 1) continue;
      if (denOf(c, y) === p.s) continue;               // never into your own den
      const d = at(ps, c, y);
      if (d && !beats(p, d)) continue;
      out.push({ c, y, take: d || null });
    }
    return out;
  }
  const allMoves = (s, ps) => ps.filter((q) => q.s === s).flatMap((p) => moves(p, ps).map((m) => ({ p, m })));
  const apply = (ps, p, m) => ps.filter((q) => !m.take || q.id !== m.take.id).map((q) => (q.id === p.id ? { ...q, c: m.c, y: m.y } : q));
  const key = (ps, turn) => turn + ps.map((q) => q.s + q.r + sq(q.c, q.y)).sort().join('|');
  // seen: the key() of every position so far, this one included. Returns null, 'b', 'r' or 'draw'
  function result(ps, turn, seen = []) {
    const inDen = ps.find((q) => { const d = denOf(q.c, q.y); return d && d !== q.s; });
    if (inDen) return inDen.s;
    for (const s of ['b', 'r']) if (!ps.some((q) => q.s === s)) return other(s);
    if (!allMoves(turn, ps).length) return other(turn); // no move left: that side loses
    const k = key(ps, turn);
    return seen.filter((x) => x === k).length >= 3 ? 'draw' : null;
  }
  // Why a tapped square is not allowed: a key in content/messages.mjs
  function why(p, c, y, ps) {
    const d = at(ps, c, y), far = Math.abs(p.c - c) + Math.abs(p.y - y);
    if (denOf(c, y) === p.s) return 'own';
    if (wet(c, y) && p.r === 1 && far === 1 && d) return 'ratIn';
    if (wet(c, y) && (p.r === 7 || p.r === 6) && far === 1) return 'jumps';
    if (wet(c, y) && p.r !== 1) return 'swim';
    if (far > 1) return 'far';
    if (d && p.r === 8 && d.r === 1) return 'eleRat';
    if (d && wet(p.c, p.y) !== wet(c, y)) return 'ratOut';
    return d ? 'weak' : 'no';
  }
  return { board, wet, denOf, trapOf, at, strength, beats, moves, allMoves, apply, key, result, why };
}
