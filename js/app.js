import { load, player, data } from './store.js';
import { loadContent, t, zh, extra } from './i18n.js';
import { register, go, refresh } from './router.js';
import { initVoice, showSpeakers } from './voice.js';
import { initSound } from './sound.js';
import { openNewest, keepOffline } from './offline.js';
import { h } from './ui.js';
import { home } from './screens/home.js';
import { players, newPlayer } from './screens/players.js';
import { gate } from './screens/gate.js';
import { settings } from './screens/settings.js';
import { setup } from './screens/setup.js';
import { game } from './screens/game.js';
import { result } from './screens/results.js';
import { path, lesson, done } from './screens/lessons.js';
import { levels } from './screens/levels.js';
import { animals } from './screens/animals.js';
import { bye } from './screens/bye.js';

const root = document.documentElement;
// The design is drawn for 1180 x 820 (wide) and 390 x 844 (tall). 1rem is 10 px of the design.
function layout() {
  const w = innerWidth, hgt = innerHeight, phone = Math.min(w, hgt) < 600, wide = w > hgt;
  const scale = wide ? Math.min(w / 1180, hgt / 820) : Math.min(w / 390, hgt / (phone ? 690 : 844));
  root.style.fontSize = scale * 10 + 'px';
  root.style.setProperty('--tall', Math.max(0, Math.min(1, (hgt / scale - 690) / 154))); // 0: a short phone, 1: as in the design
  const turn = wide && hgt < 500, kind = `${wide ? 'wide' : 'tall'}${phone ? ' phone' : ''}${turn ? ' turn' : ''}`;
  const changed = root.dataset.kind !== kind; root.dataset.kind = kind;
  for (const c of ['wide', 'tall', 'phone', 'turn']) root.classList.toggle(c, kind.split(' ').includes(c));
  return changed;
}
export function setLanguage() {
  root.lang = zh() ? 'zh-Hant-TW' : 'en'; document.title = t('Animal Chess');
  document.getElementById('turn')?.remove();
  document.body.append(h('div', { id: 'turn' }, h('p', {}, t('Turn your phone upright'))));
  showSpeakers();
}
function onResize() {
  if (document.activeElement?.tagName === 'INPUT') return; // the keyboard is open
  if (layout()) refresh(); else dispatchEvent(new Event('fit'));
}

load(); layout();
await openNewest();
await loadContent();
await Promise.all(['500 20px "Baloo 2"', '700 20px "Baloo 2"', '800 20px "Baloo 2"', '20px Andika'].map((f) => document.fonts.load(f)).concat(document.fonts.load('20px Huninn', extra.title.zh)));
register({ home, players, newPlayer, gate, settings, setup, game, result, path, lesson, done, levels, animals, bye });
initVoice(); initSound();
addEventListener('touchstart', () => {}, { passive: true }); // without this, iOS does not show that a button is pressed
addEventListener('language', () => { setLanguage(); refresh(); });
addEventListener('resize', onResize);
addEventListener('focusout', () => setTimeout(onResize, 300));
for (const e of ['gesturestart', 'contextmenu', 'dblclick', 'dragstart']) addEventListener(e, (ev) => { if (ev.target.tagName !== 'INPUT') ev.preventDefault(); }, { passive: false });
setLanguage();
go(player() ? 'home' : 'newPlayer');
// Only now, so that it does not slow down the first screen
if (document.readyState === 'complete') keepOffline(); else addEventListener('load', keepOffline);
