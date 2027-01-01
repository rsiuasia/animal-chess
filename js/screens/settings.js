import { h, screen, header } from '../ui.js';
import { t, zh, extra, playerName } from '../i18n.js';
import { data, save, player, deletePlayer } from '../store.js';
import { go, refresh } from '../router.js';
import { hush } from '../voice.js';
import { play } from '../sound.js';
import { setLang } from './home.js';

let asking = null; // the row that waits for a second tap
export function settings({ again } = {}) {
  if (!again) asking = null;
  const p = player(), change = (f) => { f(); save(); asking = null; const at = document.querySelector('.rows')?.scrollTop; refresh(); document.querySelector('.rows').scrollTop = at; };
  const row = (label, control, sub) => h('div', { class: 'row' }, h('div', { class: 'what' }, h('strong', {}, label), sub && h('span', {}, sub)), control);
  const flip = (label, on, set, sub) => row(t(label), h('button', { type: 'button', role: 'switch', class: 'switch', 'aria-checked': String(!!on), 'aria-label': t(label), onclick: () => change(() => set(!on)) }, h('i')), sub);
  const choice = (label, options, sub) => row(t(label), h('div', { class: 'choice' }, options.map(([text, on, set, lang]) => h('button', { type: 'button', raw: true, 'aria-pressed': String(on), lang, onclick: set }, text))), sub);
  const twice = (id, label, sub, word, confirm, act) => row(t(label), h('button', { type: 'button', class: 'red', onclick: () => {
    if (asking !== id) { asking = id; return refresh(); }
    asking = null; act();
  } }, t(word)), asking === id ? confirm : sub);
  return screen('settings', 'table', header(t('Settings'), t('For grown-ups'), 'home'),
    h('div', { class: 'card rows scroll' },
      choice('Language', ['zh', 'en'].map((l) => [extra.languageNames[l], data.lang === l, () => { asking = null; setLang(l); }, l === 'zh' ? 'zh-Hant' : 'en'])),
      flip('Read aloud', data.voice, (v) => { data.voice = v; if (!v) hush(); }),
      flip('Sound effects', data.sound, (v) => { data.sound = v; if (v) setTimeout(() => play('move'), 50); }),
      choice('KiKi plays', [['Easy', 'easy'], ['Harder', 'hard']].map(([k, level]) => [t(k), p.level === level, () => change(() => { p.level = level; })]), t('Only in a new game, not in the levels')),
      flip('Help in the levels', p.journey.help, (v) => { p.journey.help = v; }, t('KiKi plays easier after 3 lost games, until a win')),
      flip('Open all lessons', p.allLessons, (v) => { p.allLessons = v; }),
      twice('lessons', 'Start lessons again', t('Clears the lessons this player finished'), 'Clear', t('Tap again to clear'), () => change(() => { p.lessons = []; p.progress = {}; })),
      twice('player', 'Delete this player', null, 'Delete', t('Tap again to delete {name}', { name: playerName(p) }), () => { deletePlayer(); go(data.players.length ? 'players' : 'newPlayer'); })));
}
