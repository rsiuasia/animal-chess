// The map of the 20 levels
import { h, img, icon, screen, header, stars } from '../ui.js';
import { t, animal, game as G } from '../i18n.js';
import { player, save } from '../store.js';
import { go, isWide } from '../router.js';
import { openMatch } from '../match.js';
import { LEVELS, STARS, allStars, badge, levelState, newGame, starsOf } from '../journey.js';

// Opens a level where the player stopped, or with a new game
export function startLevel(n, fresh) {
  const J = player().journey;
  if (fresh || J.game?.level !== n || openMatch(G.boards, J.game).winner) J.game = newGame(n);
  save(); go('game', { journey: true });
}

// The road goes right, then left, and so on. In pixels of the design: size, columns, first stop, steps, the bend, line widths
const MAP = { wide: [1180, 820, 5, 150, 196, 220, 168, 105, 54, 44, 5, '2 22'], tall: [390, 670, 4, 54, 42, 94, 134, 46, 26, 20, 3, '2 12'] };
export function levels() {
  const J = player().journey, [w, hgt, cols, x0, y0, dx, dy, bend, a, b, c, dash] = MAP[isWide() ? 'wide' : 'tall'];
  const at = (i) => { const row = Math.floor(i / cols), k = i % cols; return [x0 + dx * (row % 2 ? cols - 1 - k : k), y0 + dy * row]; };
  let d = `M${at(0)}`;
  for (let i = cols - 1; i < LEVELS.length; i += cols) {
    const [x, y] = at(i), out = x + (x > w / 2 ? bend : -bend); d += `L${x} ${y}`;
    if (i + 1 < LEVELS.length) d += `C${out} ${y} ${out} ${y + dy} ${x} ${y + dy}`;
  }
  const road = h('span', { class: 'road', 'aria-hidden': 'true' });
  road.innerHTML = `<svg viewBox="0 0 ${w} ${hgt}" preserveAspectRatio="none" fill="none" stroke-linecap="round"><path d="${d}" stroke="#B98F55" stroke-width="${a}"/><path d="${d}" stroke="#F4E2AE" stroke-width="${b}"/><path d="${d}" stroke="#D9BC7C" stroke-width="${c}" stroke-dasharray="${dash}"/></svg>`;
  const stage = ({ n }) => {
    const s = levelState(J, n), [x, y] = at(n - 1), r = badge(n), name = t('Level {n}', { n });
    return h('button', { type: 'button', class: `stage ${s} ${r ? 'prize' : ''}`, style: `left:${x / w * 100}%;top:${y / hgt * 100}%`, disabled: s === 'later', onclick: () => startLevel(n),
      'aria-label': `${name}, ${s === 'later' ? t('opens later') : t('{n} of 5 stars', { n: starsOf(J, n) })}` },
    h('span', { class: 'disc' }, r && img(animal(r).picture), h('b', { raw: true }, String(n)), s === 'later' && h('i', {}, icon('lock'))), stars(starsOf(J, n), STARS));
  };
  return screen('levels', 'table', header(t('Levels'), t('{n} of 100 stars', { n: allStars(J) }), 'home'), h('div', { class: 'land' }, road, LEVELS.map(stage)));
}
