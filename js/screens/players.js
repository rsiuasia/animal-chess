import { h, icon, img, piece, screen, header, button, backBtn, exitBtn } from '../ui.js';
import { t, game as G, playerName, animalName } from '../i18n.js';
import { data, save, addPlayer, MAX_PLAYERS } from '../store.js';
import { go } from '../router.js';

const lessonsDone = (n) => (n === 1 ? t('1 lesson finished') : t('{n} lessons finished', { n }));
export function players() {
  const choose = (p) => { data.current = p.id; save(); go('home'); };
  return screen('players', 'home',
    h('div', { class: 'top small' }, data.players.length ? backBtn('home') : h('i'), h('i', { class: 'space' }), exitBtn()),
    h('h1', { class: 'shout' }, t('Who is playing?')),
    h('div', { class: `list scroll ${data.players.length > 2 ? 'many' : ''}` },
      data.players.map((p) => h('button', { type: 'button', class: `person ${p.id === data.current ? 'on' : ''}`, 'aria-current': p.id === data.current ? 'true' : null, onclick: () => choose(p) },
        piece('b', p.animal, { label: false }), h('span', { class: 'about' }, h('strong', { raw: true, class: 'name' }, playerName(p)), h('span', {}, lessonsDone(p.lessons.length))))),
      data.players.length < MAX_PLAYERS && h('button', { type: 'button', class: 'person new', onclick: () => go('newPlayer') }, h('span', { class: 'plus' }, icon('plus')), h('strong', {}, t('New player')))));
}

const draft = { animal: 5, name: '' };
export function newPlayer({ again } = {}) {
  if (!again) Object.assign(draft, { animal: 5, name: '' });
  const first = !data.players.length;
  const input = h('input', { id: 'nm', type: 'text', class: 'name', maxlength: 14, placeholder: t('Type a name'), autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done', oninput: () => { draft.name = input.value; }, onkeydown: (e) => { if (e.key === 'Enter') input.blur(); } });
  input.value = draft.name;
  const picks = G.animals.map((a) => h('button', { type: 'button', class: 'pick', 'aria-label': animalName(a.strength), 'aria-pressed': String(a.strength === draft.animal), onclick: () => {
    draft.animal = a.strength; picks.forEach((b, i) => b.setAttribute('aria-pressed', String(G.animals[i].strength === draft.animal)));
  } }, img(a.picture)));
  return screen('newplayer', 'table', header(t('New player'), t('Choose your animal'), 'players', { nav: !first }),
    h('div', { class: 'picks' }, picks),
    h('div', { class: 'form' }, h('div', { class: 'field' }, h('label', { for: 'nm' }, t('Your name')), input),
      button(t('Save'), 'done', () => { addPlayer(draft.name.trim(), draft.animal); go('home'); }, 'gold')),
    h('i', { class: 'keys' }));
}
