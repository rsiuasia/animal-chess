import { h, img, screen, button } from '../ui.js';
import { t } from '../i18n.js';
import { player } from '../store.js';
import { go } from '../router.js';

export const bye = () => screen('end bye', 'home', h('i', { class: 'top' }),
  h('div', { class: 'cheer' }, h('h1', { class: 'shout gold' }, t('Bye-bye!')), h('p', {}, t('Your lessons are saved.'))),
  h('div', { class: 'friends' }, ['elephant', 'lion', 'cat'].map((a) => img(a + '.webp'))),
  h('div', { class: 'choices' }, button(t('Come back'), 'go', () => go(player() ? 'home' : 'newPlayer'), 'gold')));
