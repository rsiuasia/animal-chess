// Asks for KiKi's move: [piece id, column, row]. In a worker, or here if the browser has none
import { kikiMove } from './kiki.mjs';
let worker, count = 0; const waiting = new Map();
try {
  worker = new Worker(new URL('./kiki-worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }) => { waiting.get(data.id)?.ok(data.move); waiting.delete(data.id); };
  worker.onerror = () => { worker = null; for (const w of waiting.values()) w.ok(w.here()); waiting.clear(); };
} catch { worker = null; }
export function think(match, level) {
  const ps = match.now.ps, seen = [...match.keys], id = ++count;
  const here = () => { const k = kikiMove(match.R, ps, { side: 'r', level, seen }); return k && [k.p.id, k.m.c, k.m.y]; };
  if (!worker) return Promise.resolve(here());
  return new Promise((ok) => { waiting.set(id, { ok, here }); worker.postMessage({ id, board: match.board, ps, level, seen }); });
}
