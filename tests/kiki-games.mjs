// Whole games between two computer players. Used by the two kiki tests, which run at the same time.
import fs from 'node:fs'; import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { makeRules, other } from '../js/rules.mjs'; import { kikiMove } from '../js/kiki.mjs';
export const G = JSON.parse(fs.readFileSync(new URL('../content/game.json', import.meta.url)));
const start = (b) => G.boards[b].start.map(([s, r, c, y], id) => ({ id, s, r, c, y }));
function play(b, levelB, levelR) {
  const Q = makeRules(G.boards[b]); let ps = start(b), turn = 'b', seen = [Q.key(ps, turn)], n = 0, w;
  while (!(w = Q.result(ps, turn, seen)) && n++ < 600) {
    const lv = turn === 'b' ? levelB : levelR, a = Q.allMoves(turn, ps);
    const { p, m } = lv === 'random' ? a[Math.floor(Math.random() * a.length)] : kikiMove(Q, ps, { side: turn, level: lv, seen });
    ps = Q.apply(ps, p, m); turn = other(turn); seen.push(Q.key(ps, turn));
  }
  return w;
}
function games(b, x, y, n) { const w = { b: 0, r: 0, draw: 0 }; for (let i = 0; i < n; i++) w[play(b, x, y)]++; return w; }
// The games are shared between a few threads
export async function series(b, x, y, n, threads = 1) {
  const parts = await Promise.all(Array.from({ length: threads }, () => new Promise((ok, no) => new Worker(new URL(import.meta.url), { workerData: { kiki: [b, x, y, n / threads] } }).once('message', ok).once('error', no))));
  const w = parts.reduce((a, c) => ({ b: a.b + c.b, r: a.r + c.r, draw: a.draw + c.draw })); console.log(b, x, 'against', y, w); return w;
}
if (!isMainThread && workerData?.kiki) parentPort.postMessage(games(...workerData.kiki));
