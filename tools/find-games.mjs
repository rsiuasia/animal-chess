// Finds a real big game for each result line, and one with many caught animals. Writes tests/big-games.json
import fs from 'node:fs';
import { G } from '../tests/kiki-games.mjs'; import { openMatch } from '../js/match.js'; import { wonLine, lostLine } from '../js/coach.js'; import { kikiMove } from '../js/kiki.mjs';
const want = new Set(['won jump', 'won elephant', 'won trap', 'won swim', 'won catch', 'lost couldWin', 'lost trap', 'lost catch', 'lost elephant', 'lost block', 'open caught', 'open rat']), out = {}, end = Date.now() + 50000;
const keep = (k, m) => { if (want.delete(k)) out[k] = m.save().moves; };
for (let g = 0; want.size && Date.now() < end; g++) {
  const m = openMatch(G.boards, { board: 'big', two: false, head: false, moves: [] });
  while (!m.winner && m.moves.length < 160) {
    const { ps, turn } = m.now, all = m.R.allMoves(turn, ps), k = turn === 'b' && Math.random() < [0.1, 0.4, 0.8][g % 3] ? all[Math.floor(Math.random() * all.length)] : kikiMove(m.R, ps, { side: turn, seen: m.keys }); m.push(k.p.id, k.m.c, k.m.y);
    if (m.now.turn !== 'b' || m.winner) continue;
    if (m.caught('b').length >= 6 && m.caught('r').length >= 6) keep('open caught', m);
    // Blue's lion or tiger beside the river with a rat in the way
    if (want.has('open rat') && m.now.ps.some((p) => p.s === 'b' && p.r > 5 && p.r < 8 && [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([a, b]) => m.R.wet(p.c + a, p.y + b) && m.why(p.id, p.c + a, p.y + b) === 'blocked'))) keep('open rat', m);
  }
  if (m.winner === 'b') { const l = wonLine(m); if (l) keep('won ' + l.id, m); } if (m.winner === 'r') keep('lost ' + lostLine(m).id, m);
}
fs.writeFileSync(new URL('../tests/big-games.json', import.meta.url), '{\n' + Object.entries(out).map(([k, v]) => ` "${k}": ${JSON.stringify(v)}`).join(',\n') + '\n}\n');
console.log('found', Object.entries(out).map(([k, v]) => `${k} (${v.length})`).join(', '), '| missing', [...want]);
