// All words on the screen come from content/. English text in ui-text.json is also the name of each line.
import * as messages from '../content/messages.mjs';
import { data } from './store.js';

export let game, coach, extra, lessons;
let ui = {};
export async function loadContent() {
  const get = async (f) => (await fetch(`./content/${f}.json`)).json();
  let base; [game, coach, base, extra, lessons] = await Promise.all(['game', 'coach', 'ui-text', 'extra-text', 'lessons'].map(get));
  ui = { ...base, ...extra.text };
}
export const zh = () => data.lang === 'zh';
export const fill = (s, v = {}) => s.replace(/\{(\w+)\}/g, (all, k) => (k in v ? v[k] : all));
export function t(key, v) {
  if (!(key in ui)) console.error('No text for: ' + key);
  return fill(zh() ? ui[key] ?? key : key, v);
}
export const M = () => (zh() ? messages.zh : messages.en);
export const pick = (o) => o[data.lang];                                      // { en, zh }
export const line = (id, v) => fill(coach.result[id][zh() ? 1 : 0], v);       // a line under a result title
export const animal = (r) => game.animals.find((a) => a.strength === r);
export const animalName = (r) => pick(animal(r));
export const inText = (r) => (zh() ? animal(r).zh : animal(r).en.toLowerCase()); // the name inside a sentence
export const playerName = (p) => p.name || t('Player {n}', { n: p.number });

// Chinese lines may only break between words: a zero-width space marks each place
export const plain = (s) => s.replace(/\u200b/g, '');
export function seg(s) {
  if (!zh() || !globalThis.Intl?.Segmenter || !/[\u3400-\u9fff]/.test(s)) return s;
  const words = [...extra.words].sort((a, b) => b.length - a.length);
  words.forEach((w, i) => { s = s.split(w).join(String.fromCharCode(0xe000 + i)); });
  let out = '';
  for (const { segment } of new Intl.Segmenter('zh-Hant', { granularity: 'word' }).segment(s)) {
    for (const part of segment.split(/([\ue000-\ue0ff])/).filter(Boolean)) {
      const stay = /^[\s，。、：！？了的呢喔吧嗎是]/.test(part);
      out += (out && !stay && !/\s$/.test(out) ? '\u200b' : '') + part;
    }
  }
  words.forEach((w, i) => { out = out.split(String.fromCharCode(0xe000 + i)).join(w); });
  return out;
}
