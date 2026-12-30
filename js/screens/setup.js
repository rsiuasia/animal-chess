import { h, img, piece, screen, header, button } from '../ui.js';
import { t } from '../i18n.js';
import { player, save } from '../store.js';
import { go, isPhone, isWide } from '../router.js';

export function setup() {
  const p = player(), s = p.setup;
  const size = isWide() ? 76 : 54, gone = s.board === 'big' ? [8, 7] : [7];
  const pair = (faint) => h('span', { class: `pair ${faint ? 'faint' : ''}` }, gone.map((r) => piece('r', r, { n: r, size })));
  const set = (k, v) => { s[k] = v; save(); go('setup'); };
  const card = (k, v, picture, name, sub) => h('button', { type: 'button', class: 'option', 'aria-pressed': String(s[k] === v), onclick: () => set(k, v) }, picture, h('strong', {}, t(name)), h('span', {}, t(sub)));
  const group = (title, ...cards) => h('section', {}, h('h2', {}, t(title)), h('div', {}, cards));
  return screen('setup', 'table', header(t('New game'), isWide() && t('Choose three things'), 'home'),
    h('div', { class: 'groups' },
      group('Who do you play with?',
        card('two', true, h('span', { class: 'pair' }, piece('b', 6, { size }), piece('r', 4, { size })), 'Family', isPhone() ? 'Two people, one phone' : 'Two people, one iPad'),
        card('two', false, img('kiki.webp', 'kiki'), 'KiKi', 'A gentle player')),
      group('Which board?', card('board', 'little', img('mini.webp', 'mini'), 'Little', '3 animals each'), card('board', 'big', img('board.webp', 'bigboard'), 'Big', '8 animals each')),
      group('Do you want a head start?', card('head', false, pair(), 'No, the same', 'Both sides are equal'), card('head', true, pair(true), 'Yes, please', s.board === 'big' ? 'They play without these' : 'They play without this one'))),
    h('div', { class: 'choices' }, button(t('Start'), 'go', () => { p.game = { ...s, moves: [] }; save(); go('game'); }, 'gold start')));
}
