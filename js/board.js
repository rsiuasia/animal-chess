// The board: pieces, glowing squares, dragging. All sizes are in em, and 1em is one square.
import { h, piece, returnArrow } from './ui.js';
import { M, inText } from './i18n.js';

const rim = (board) => 12 / ({ 5: 120, 6: 112 }[board.cols] ?? 84); // the frame, in squares
export function makeBoard(match, { canDrag, onTap, onDrop, onPick, goal }) {
  const { board, R } = match, f = rim(board), at = (c, y) => `left:${f + c}em;top:${f + y}em`;
  const pieces = new Map(), cells = new Map(), marks = [h('i', { class: 'mark' }), h('i', { class: 'mark' })];
  const el = h('div', { class: `board ${board.cols < 7 ? 'little' : 'big'}`, style: `width:${board.cols + 2 * f}em;height:${board.rows + 2 * f}em;background-image:url(./art/${board.picture})` }, marks);
  for (const p of match.states[0].ps) { const e = piece(p.s, p.r, { n: p.r, label: false }); const box = h('div', { class: 'spot' }, e); pieces.set(p.id, box); el.append(box); }
  let dragged = false;
  for (let y = 0; y < board.rows; y++) for (let c = 0; c < board.cols; c++) {
    const b = h('button', { type: 'button', class: 'cell', style: at(c, y), onclick: () => { if (!dragged) onTap(c, y); dragged = false; } }, h('i')); cells.set(c + ',' + y, b); el.append(b);
  }
  // Dragging
  let hold = null;
  const square = (e) => { const r = el.getBoundingClientRect(), s = r.width / (board.cols + 2 * f); return { c: Math.floor((e.clientX - r.left) / s - f), y: Math.floor((e.clientY - r.top) / s - f), s }; };
  el.addEventListener('pointerdown', (e) => {
    dragged = false; if (hold || !e.isPrimary) return;
    const q = square(e), p = R.at(match.now.ps, q.c, q.y); if (p && canDrag(p)) hold = { p, x: e.clientX, y: e.clientY, id: e.pointerId };
  });
  const move = (e) => {
    if (!hold || e.pointerId !== hold.id) return;
    const dx = e.clientX - hold.x, dy = e.clientY - hold.y;
    if (!hold.on) { if (Math.hypot(dx, dy) < 9) return; hold.on = true; onPick(hold.p.id); }
    const box = pieces.get(hold.p.id); box.classList.add('held'); box.style.translate = `${dx}px ${dy}px`;
  };
  const drop = (e) => {
    if (!hold || e.pointerId !== hold.id) return; const was = hold; hold = null; if (!was.on) return;
    dragged = true; setTimeout(() => { dragged = false; }, 50);
    const box = pieces.get(was.p.id), q = square(e); box.classList.remove('held'); box.style.translate = '';
    const inside = q.c >= 0 && q.y >= 0 && q.c < board.cols && q.y < board.rows;
    if (e.type === 'pointerup' && inside && !(q.c === was.p.c && q.y === was.p.y)) onDrop(was.p.id, q.c, q.y);
  };
  addEventListener('pointermove', move); addEventListener('pointerup', drop); addEventListener('pointercancel', drop);

  return {
    el,
    free() { removeEventListener('pointermove', move); removeEventListener('pointerup', drop); removeEventListener('pointercancel', drop); },
    size(px) { el.style.fontSize = px + 'px'; },
    // The largest square that fits in w x h
    fit: (w, hgt) => Math.min(w / (board.cols + 2 * f), hgt / (board.rows + 2 * f)),
    update({ sel = null, moves = [], last = null }) {
      for (const [id, box] of pieces) {
        const p = match.now.ps.find((q) => q.id === id); box.classList.toggle('gone', !p); if (!p) continue;
        box.style.left = f + p.c + 'em'; box.style.top = f + p.y + 'em'; box.classList.toggle('sel', id === sel);
        const n = R.strength(p); box.querySelector('b').textContent = n; box.classList.toggle('weak', n === 0);
      }
      marks.forEach((m, i) => { const q = last?.[i]; m.hidden = !q; if (q) m.style.cssText = at(q.c, q.y); });
      const T = M();
      for (const [k, b] of cells) {
        const [c, y] = k.split(',').map(Number), m = moves.find((q) => q.c === c && q.y === y), p = R.at(match.now.ps, c, y);
        b.className = `cell ${m ? (m.take ? 'take' : 'go') : ''} ${goal && goal[0] === c && goal[1] === y ? 'goal' : ''}`;
        b.setAttribute('aria-label', T.cell(p ? T.piece(p.s === 'b', inText(p.r), R.strength(p)) : R.wet(c, y) ? T.river : R.denOf(c, y) ? T.den : T.square, c + 1, y + 1, !!m));
      }
    },
    // Over the river in an arc. The way across is the normal move, only slower
    jump(id) {
      const box = pieces.get(id); box.classList.add('jump'); setTimeout(() => box.classList.remove('jump'), 700);
    },
    // A move that is not allowed: the animal goes a little way and comes back
    refuse(p, c, y) {
      el.querySelector('.return')?.remove();
      const a = returnArrow(); a.style.cssText = at(c, y); el.append(a); a.addEventListener('animationend', () => a.remove());
      const d = Math.max(1, Math.hypot(c - p.c, y - p.y)), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!still) pieces.get(p.id).firstChild.animate([{ translate: '0 0' }, { translate: `${((c - p.c) / d) * 0.35}em ${((y - p.y) / d) * 0.35}em` }, { translate: '0 0' }], { duration: 420, easing: 'ease-in-out' });
    },
  };
}

// A part of the board, 5 x 3 squares, with the pieces of that moment and an arrow for the better move
export function momentPicture(match, ps, { from, to }, label) {
  const { board, R } = match, f = rim(board), clamp = (v, max) => Math.max(0, Math.min(max, v));
  const mid = from ? { c: Math.round((from.c + to.c) / 2), y: Math.round((from.y + to.y) / 2) } : { c: 3, y: board.rows - 2 };
  const c0 = clamp(mid.c - 2, board.cols - 5), y0 = clamp(mid.y - 1, board.rows - 3);
  const el = h('div', { class: 'moment', role: 'img', 'aria-label': label });
  el.append(h('div', { class: 'part', style: `background-image:url(./art/${board.picture});background-size:${board.cols + 2 * f}em ${board.rows + 2 * f}em;background-position:${-(f + c0)}em ${-(f + y0)}em` },
    ps.filter((p) => p.c >= c0 && p.c < c0 + 5 && p.y >= y0 && p.y < y0 + 3).map((p) => h('div', { class: 'spot', style: `left:${p.c - c0}em;top:${p.y - y0}em` }, piece(p.s, p.r, { n: R.strength(p), label: false })))));
  if (from) el.append(arrow({ x: from.c - c0 + 0.5, y: from.y - y0 + 0.5 }, { x: to.c - c0 + 0.5, y: to.y - y0 + 0.5 }));
  return el;
}
// The curved arrow of the design, turned to any direction. Units: 100 is one square
function arrow(a, b) {
  const len = Math.hypot(b.x - a.x, b.y - a.y), d = { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
  let n = { x: d.y, y: -d.x }; // the side on which the arrow bends: up, or to where there is room
  const low = d.y === 0 && a.y < 1, k = low ? 0.7 : 1.02, e = low ? 0.1 : 0; // in the top row the arrow stays flat, inside the picture
  if (d.y === 0) n = { x: 0, y: -1 }; else n = { x: a.x > 4 ? -1 : 1, y: 0 };
  const at = (o, along, side) => `${((o.x + d.x * along + n.x * side) * 100).toFixed(1)} ${((o.y + d.y * along + n.y * side) * 100).toFixed(1)}`;
  const curve = `M${at(a, 0, 0.48)} C${at(a, 0.21, k)} ${at(b, -0.33, k)} ${at(b, -0.13, 0.62 - e)}`;
  const s = h('span', { class: 'arrow', 'aria-hidden': 'true' });
  s.innerHTML = `<svg viewBox="0 0 500 300" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${curve}" stroke="#FFFBEF" stroke-width="14.4"/><path d="${curve} M${at(b, -0.32, 0.64 - e)} L${at(b, -0.12, 0.58 - e)} L${at(b, -0.06, 0.79 - e)}" stroke="#2F6FAE" stroke-width="7.7"/></svg>`;
  return s;
}
