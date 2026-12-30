import { h, img, screen, parts, speaker } from '../ui.js';
import { t, zh, pick, seg, M, game as G, animal, animalName } from '../i18n.js';
import { go, isWide } from '../router.js';
import { say } from '../voice.js';

let chosen = 1;
const ARROW = {
  wide: ['0 0 1108 400', 'M985 194 C930 40 560 -60 172 58', 'M200 30 L166 61 L208 72', 13, 6, 8, '4 15'],
  tall: ['0 0 358 442', 'M186 416 C330 416 350 330 340 210 C332 90 322 26 292 24', 'M309 10 L288 24 L308 39', 11, 5, 6, '3 12'],
};
// from: [screen, params] to go back to, when it was opened with "?" in a game
export function animals({ from, again } = {}) {
  if (!again) chosen = 1;
  const wide = isWide(), [box, line, tip, a, b, c, dash] = ARROW[wide ? 'wide' : 'tall'], arrow = h('span', { class: 'bow', 'aria-hidden': 'true' });
  arrow.innerHTML = `<svg viewBox="${box}" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${line}" stroke="#FFFBEF" stroke-width="${a}"/><path d="${line}" stroke="#B3261E" stroke-width="${b}" stroke-dasharray="${dash}"/><path d="${tip}" stroke="#B3261E" stroke-width="${c}"/></svg>`;
  const extra = (r) => (r === 7 || r === 6 ? t('Jumps') : r === 1 && !wide ? t('Swims') : null);
  const steps = G.animals.map(({ strength: r, picture }) => h('button', { type: 'button', class: 'step', style: `--r:${r}`, 'aria-label': `${animalName(r)} ${r}`, onclick: () => { chosen = r; draw(); say(text()); } },
    img(picture), h('span', { class: 'bar' }, h('b', { raw: true }, String(r)), extra(r) && h('em', {}, extra(r)))));
  const says = () => pick({ zh: animal(chosen).sayZh, en: animal(chosen).sayEn }), text = () => animalName(chosen) + M().colon + says();
  const face = h('div', { class: 'who-face' }), names = h('div', { class: 'names' }), strength = h('span', { class: 'strength' }), words = h('p', { 'aria-live': 'polite', class: 'read' });
  function draw() {
    const x = animal(chosen); steps.forEach((s, i) => { const on = G.animals[i].strength === chosen; s.classList.toggle('on', on); s.setAttribute('aria-pressed', String(on)); });
    face.replaceChildren(img(x.picture)); names.replaceChildren(h('strong', {}, animalName(chosen)), h('span', { raw: true, lang: zh() ? 'en' : 'zh-Hant' }, zh() ? x.en : x.oldName));
    strength.textContent = seg(t('Strength {n}', { n: chosen })); words.textContent = seg(says());
  }
  draw();
  const info = h('div', { class: 'card info' }, face, wide ? [h('div', { class: 'about-it' }, names, strength), words] : h('div', { class: 'about-it' }, names, words), speaker(text));
  return { el: screen('animals', 'table', parts(t('Meet the animals'), t(wide ? 'The higher step is stronger' : 'The longer bar is stronger'), from ? () => go(...from) : 'path'),
    h('div', { class: 'stairs' }, arrow, h('span', { class: 'beats' }, t('The rat beats the elephant!')), steps), info), ready: () => { if (!again) say(text()); } };
}
