// Shows one screen at a time. A screen is a function that returns { el, ready, leave }
import { hush } from './voice.js';
const screens = {}; let now = null;
export const isWide = () => document.documentElement.classList.contains('wide');
export const isPhone = () => document.documentElement.classList.contains('phone');
export const register = (all) => Object.assign(screens, all);
export const current = () => now?.name;
export function go(name, params = {}) {
  now?.leave?.(); hush();
  draw(name, params);
}
// Draws the same screen again, after a change of language or layout
export const refresh = () => { if (now) { now.leave?.(); draw(now.name, { ...now.params, again: true }); } };
function draw(name, params) {
  const shown = screens[name](params), made = shown.el ? shown : { el: shown };
  now = { name, params, ...made };
  document.documentElement.dataset.bg = made.el.dataset.bg;
  document.getElementById('app').replaceChildren(made.el);
  made.ready?.();
}
