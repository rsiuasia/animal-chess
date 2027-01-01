// Shared parts: buttons, pieces, cards, titles
import { seg, plain, t, animal, animalName, M } from './i18n.js';
import { go, isWide } from './router.js';
import { say } from './voice.js';

// h('div', { class: 'x', onclick }, 'text', child). Text gets its line-break places here. raw: leave it as it is
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag), { raw, ...rest } = props;
  for (const [k, v] of Object.entries(rest)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') el.style.cssText = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter((k) => k != null && k !== false).map((k) => (typeof k === 'string' && !raw ? seg(k) : k)));
  return el;
}
export const img = (name, cls = '', alt = '') => h('img', { src: `./art/${name}`, alt, class: cls, draggable: 'false' });

const PATHS = {
  back: 'M20 6L10 16l10 10', home: 'M5 15L16 6l11 9M8 14v12h16V14', exit: 'M8 8l16 16M24 8L8 24', go: 'M6 16h20M18 8l8 8-8 8', done: 'M7 17l6 6L25 10',
  undo: 'M12 7L6 13l6 6M6 13h13a6 6 0 0 1 0 12h-6', again: 'M25 16a9 9 0 1 1-3-6.7M25 5v6h-6', speak: 'M5 13v6h5l7 6V7l-7 6ZM22 12q3 4 0 8M25 9q6 7 0 14',
  help: 'M11 12a5 5 0 1 1 7 4.6c-1.5 .8 -2 1.6 -2 3.4M16 25.5v.1', check: 'M6 17l7 7L26 9', lock: 'M8 14h16v12H8ZM11 14v-3a5 5 0 0 1 10 0v3', plus: 'M16 6v20M6 16h20',
};
function svg(inner, box = 32) { const s = h('span', { class: 'icon', 'aria-hidden': 'true' }); s.innerHTML = `<svg viewBox="0 0 ${box} ${box}" fill="none" stroke="#452C20" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`; return s; }
export const icon = (name) => svg(name === 'settings' ? '<g stroke-width="3.4"><path d="M4 9h12M24 9h4M4 23h4M16 23h12"/><circle cx="20" cy="9" r="4"/><circle cx="12" cy="23" r="4"/></g>' : `<path d="${PATHS[name]}"/>`);
export const returnArrow = () => { const s = svg('<circle cx="41" cy="41" r="31" fill="#FFFBEF" stroke-width="3"/><path d="M29 42a13 13 0 1 1 4 9M28 31v12h12" stroke="#B3261E" stroke-width="6"/>', 82); s.classList.add('return'); return s; };

export const round = (name, label, onclick, cls = '') => h('button', { type: 'button', class: `round ${cls}`, 'aria-label': t(label), onclick }, icon(name));
export const button = (label, iconName, onclick, cls = '') => h('button', { type: 'button', class: `btn ${cls}`, onclick }, h('span', { raw: true }, label), iconName && icon(iconName));
export const backBtn = (to) => round('back', 'Back', () => (typeof to === 'function' ? to() : go(to)));
export const homeBtn = () => round('home', 'Home', () => go('home'));
export const exitBtn = () => round('exit', 'Exit', () => go('bye'));
export const speaker = (text) => round('speak', 'Read it aloud', () => say(typeof text === 'function' ? text() : text, true), 'speaker');

export const screen = (name, bg, ...kids) => h('main', { class: `screen ${name}`, 'data-bg': bg }, ...kids);
// Back, Home, the title and Exit. On a tall screen the title stands below the buttons
export function header(title, sub, back, { nav = true } = {}) {
  return h('header', { class: 'head' }, nav && backBtn(back), nav && homeBtn(), h('div', { class: 'title' }, h('h1', {}, title), sub && h('p', {}, sub)), exitBtn());
}

// The same for a lesson. On a tall screen the buttons and the title are two parts, so that the space is shared out
export const parts = (title, sub, back) => (isWide() ? [header(title, sub, back)] : [h('div', { class: 'top' }, backBtn(back), homeBtn(), h('i', { class: 'space' }), exitBtn()), h('div', { class: 'title' }, h('h1', {}, title), h('p', {}, sub))]);

// A row of stars, the first n of them gold
export const stars = (n, all) => h('span', { class: 'stars', 'aria-hidden': 'true' }, Array.from({ length: all }, (_, i) => {
  const s = svg('<path d="M16 3l4 8.6 9.3 1.1-6.9 6.4 1.9 9.3L16 23.7 7.7 28.4l1.9-9.3L2.7 12.7 12 11.6Z" stroke-width="2.6"/>'); if (i < n) s.classList.add('on'); return s;
}));

// A round blue or square red piece. n: the number on the badge, or null for none. The size is the font size
export function piece(s, r, { n = null, size, label = true } = {}) {
  return h('div', { class: `piece ${s}`, style: size ? `font-size:${size / 10}rem` : null, ...(label ? { role: 'img', 'aria-label': M().piece(s === 'b', animalName(r), n ?? r) } : { 'aria-hidden': 'true' }) },
    img(animal(r).picture), n != null && h('b', { raw: true }, String(n)));
}
export const textOf = (el) => plain(el.textContent);
