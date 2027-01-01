import { h, img, icon, piece, screen } from '../ui.js';
import { t, zh, game as G, lessons, extra, animal, playerName } from '../i18n.js';
import { data, save, player } from '../store.js';
import { go } from '../router.js';
import { openMatch } from '../match.js';

export function setLang(lang) { data.lang = lang; save(); dispatchEvent(new Event('language')); }
export const openGame = (p) => p.game && !openMatch(G.boards, p.game).winner;

export function home() {
  const p = player(), other = zh() ? 'en' : 'zh';
  const big = (label, sub, cls, onclick) => h('button', { type: 'button', class: `door ${cls}`, onclick }, h('strong', { raw: true }, t(label)), h('span', {}, t(sub)));
  const learned = lessons.every((l) => p.lessons.includes(l.id)); // gold: what comes next
  return screen('home', 'home',
    h('div', { class: 'top' },
      h('button', { type: 'button', class: 'pill who', onclick: () => go('players') }, img(animal(p.animal).picture), h('span', { raw: true, class: 'name' }, playerName(p))),
      h('i', { class: 'space' }),
      h('button', { type: 'button', class: 'pill lang', lang: other === 'en' ? 'en' : 'zh-Hant', onclick: () => setLang(other) }, extra.languageNames[other]),
      h('button', { type: 'button', class: 'pill gear', 'aria-label': t('Settings for grown-ups'), onclick: () => go('gate') }, icon('settings'))),
    h('div', { class: 'logo' }, h('h1', { raw: true }, ...t('Animal Chess').split(' ').flatMap((w, i) => (i ? [' ', w] : [w])).map((w) => (w === ' ' ? w : h('span', { raw: true }, w)))),
      h('div', { raw: true, lang: other === 'en' ? 'en' : 'zh-Hant' }, extra.title[other])),
    h('div', { class: 'parade' }, [8, 7, 6, 5, 4, 3, 2, 1].map((r) => piece(r > 4 ? 'b' : 'r', r))),
    h('div', { class: 'doors' },
      big('Learn', 'One new rule at a time', learned ? '' : 'gold', () => go('path')),
      big('Levels', 'Win stars against KiKi', `mid ${learned ? 'gold' : ''}`, () => go('levels')),
      big('Play', 'With family or KiKi', '', () => go(openGame(p) ? 'game' : 'setup'))));
}
