// KiKi thinks here, beside the page, so that the screen never waits for her
import { makeRules } from './rules.mjs';
import { kikiMove } from './kiki.mjs';
onmessage = ({ data: { id, board, ps, level, seen } }) => {
  const k = kikiMove(makeRules(board), ps, { side: 'r', level, seen });
  postMessage({ id, move: k && [k.p.id, k.m.c, k.m.y] });
};
