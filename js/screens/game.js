import { h, img, screen, round, button, backBtn, homeBtn, exitBtn, speaker } from '../ui.js';
import { t, M, game as G, extra, pick, animal, animalName, inText, zh, seg } from '../i18n.js';
import { data, player, save } from '../store.js';
import { go, isWide } from '../router.js';
import { say } from '../voice.js';
import { play as sound } from '../sound.js';
import { openMatch } from '../match.js';
import { finish } from '../lessons.js';
import { mindOf, score } from '../journey.js';
import { startLesson } from './lessons.js';
import { startLevel } from './levels.js';
import { makeBoard } from '../board.js';
import { think } from '../think.js';

let kept = null; // the chosen animal and the message, kept when the device is turned
// lesson: the id of lesson 3 or 8. Its game is kept apart from the game of "Play"
// journey: a game of the 20 levels, also kept apart
export function game({ again, lesson, journey } = {}) {
  const p = player(), [box, key] = lesson ? [p.progress, lesson] : [journey ? p.journey : p, 'game'], where = { lesson, journey }, match = openMatch(G.boards, box[key]), { R } = match, two = match.game.two, T = M();
  let sel = again && kept ? kept.sel : null, timer = 0, gone = false, turnNo = 0;
  const level = match.game.level, first = level ? t('Level {n}. Win to get a star! Tap a round blue animal.', { n: level }) : match.game.board === 'big' ? t('Blue goes first. Tap a round blue animal.') : match.game.head ? T.pickB : t('Three animals each. Tap a round blue one.');
  let msg = again && kept ? kept.msg : !match.moves.length ? first : match.now.turn === 'b' ? T.turnB : two ? T.turnO : T.think;

  const words = h('p', { 'aria-live': 'polite', class: 'read' });
  const show = (text, aloud = true) => { msg = text; words.textContent = seg(text); if (aloud) say(text); };
  const board = makeBoard(match, {
    canDrag: (q) => mine() && q.s === match.now.turn,
    onPick: (id) => { sel = id; update(); }, onTap: tap,
    onDrop(id, c, y) { const q = R.at(match.now.ps, c, y); if (q && q.s === match.now.turn) return; tryMove(id, c, y); },
  });
  const mine = () => !match.winner && (two || match.now.turn === 'b');

  function side(s) {
    const blue = s === 'b', turn = h('span', { class: 'turn-now' }, t(blue ? 'Your turn' : 'Playing now')), out = h('div', { class: 'out' });
    const face = blue ? animal(p.animal).picture : two ? 'wolf.webp' : 'kiki.webp';
    const el = h('div', { class: `side ${s}` }, h('div', { class: 'face' }, img(face)), h('div', { class: 'id' }, h('strong', {}, two ? t(blue ? 'Blue' : 'Red') : blue ? t('You') : T.them(false)), turn),
      h('span', { class: 'cap' }, t(two ? 'Caught' : blue ? 'You caught' : 'They caught')), out);
    return { el, update() { const on = !match.winner && match.now.turn === s; el.classList.toggle('on', on); turn.hidden = !on; out.replaceChildren(...match.caught(blue ? 'r' : 'b').map((q) => img(animal(q.r).picture, '', animalName(q.r)))); } };
  }
  const red = side('r'), blue = side('b');

  function update() {
    const last = !two && match.moves.length && match.moves[match.moves.length - 1];
    board.update({ sel, moves: sel == null ? [] : match.legal(sel), last: last && last.p.s === 'r' ? [last.p, last.m] : null });
    red.update(); blue.update();
  }
  function tap(c, y) {
    if (!mine()) return;
    const q = R.at(match.now.ps, c, y);
    if (q && q.s === match.now.turn) { sel = q.id; update(); return show(animalName(q.r) + ' ' + q.r + T.colon + pick({ zh: animal(q.r).sayZh, en: animal(q.r).sayEn })); }
    if (sel == null) return show(match.now.turn === 'b' ? T.pickB : T.pickO);
    tryMove(sel, c, y);
  }
  function tryMove(id, c, y) {
    const q = match.now.ps.find((k) => k.id === id);
    if (match.legal(id).some((m) => m.c === c && m.y === y)) return play(id, c, y);
    const why = match.why(id, c, y), d = R.at(match.now.ps, c, y), line = why === 'blocked' ? pick(extra.blockedJump) : T[why];
    board.refuse(q, c, y);
    show(why === 'own' ? line(q.s === 'b') : why === 'jumps' ? line(inText(q.r)) : why === 'weak' ? line(inText(q.r), q.r, inText(d.r), R.strength(d)) : line);
  }
  function play(id, c, y) {
    const { p: q, m } = match.push(id, c, y), n = inText(q.r), w = match.winner, trap = match.board.traps[c + ',' + y],
      far = Math.abs(q.c - c) + Math.abs(q.y - y) > 1;
    if (far) board.jump(id);
    sound(m.take && !far ? 'catch' : far ? 'jump' : R.wet(c, y) ? 'splash' : 'move');
    if (m.take && far) sound('catch', 0.6);
    if (w === 'b' || (two && w === 'r')) sound('win', far ? 0.9 : 0.35);
    if (w && lesson) finish(p, lesson);
    if (w && level) score(p.journey, match.game, w);
    box[key] = match.save(); save(); sel = null; update();
    show(w === 'draw' ? T.draw : w && match.how === 'stuck' ? T.stuck(w === 'b') : w ? T.win(w === 'b', match.how === 'den', n)
      : m.take ? T.take(n, q.r, inText(m.take.r), m.take.r, trap === q.s) : far ? T.jump(n) : trap && trap !== q.s ? T.inTrap(n)
      : match.now.turn === 'b' ? T.turnB : two ? T.turnO : T.think);
    next();
  }
  function next() {
    clearTimeout(timer);
    if (match.winner) timer = setTimeout(() => go('result', where), 2000);
    else if (!two && match.now.turn === 'r') {
      const n = ++turnNo, move = think(match, level ? mindOf(p.journey, level) : p.level); // she thinks while she waits
      timer = setTimeout(async () => { const k = await move; if (k && !gone && n === turnNo) play(...k); }, 1000);
    }
  }
  function undo() {
    if (match.winner || !match.undo()) return;
    clearTimeout(timer); turnNo++; box[key] = match.save(); save(); sel = null; update(); sound('move'); show(T.undo); next();
  }

  const little = match.game.board === 'little', wide = isWide();
  const title = little && h('div', { class: 'title' }, h('h1', {}, level ? t('Level {n}', { n: level }) : t(lesson ? 'First little game' : 'Animal Chess')), h('p', {}, t(lesson ? 'Lesson 3. Walk into the red den to win.' : 'Walk into the other den to win')));
  const help = round('help', 'Who is stronger?', () => go('animals', { from: ['game', where] }), 'help'), back = lesson ? 'path' : level ? 'levels' : 'setup', fresh = () => (level ? startLevel(level, true) : lesson ? startLesson(lesson, true) : go('setup'));
  const card = h('div', { class: 'card message' }, words, speaker(() => msg));
  const area = h('div', { class: 'area' }, board.el);
  const el = wide
    ? screen('game', 'table', h('div', { class: 'col' }, h('div', { class: 'top' }, backBtn(back), homeBtn()), card, h('div', { class: 'tools' }, button(t('Undo'), 'undo', undo), button(t('New game'), 'again', fresh))),
      h('div', { class: 'middle' }, title, area), h('div', { class: 'col right' }, h('div', { class: 'top' }, help, exitBtn()), red.el, blue.el))
    : screen('game', 'table', h('div', { class: 'top' }, backBtn(back), homeBtn(), h('i', { class: 'space' }), help, exitBtn()), title, red.el, area, blue.el,
      h('div', { class: 'talk' }, round('undo', 'Undo', undo, 'tool'), card, round('again', 'New game', fresh, 'tool')));

  function fit() {
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize), most = (little ? 12 : 8.4) * rem;
    if (wide) { const s = getComputedStyle(area); return board.size(Math.min(most, board.fit(area.clientWidth, area.clientHeight - parseFloat(s.paddingTop)))); }
    // Tall: the board gets what the other parts leave, with room for a message of three lines
    const s = getComputedStyle(el), kids = [...el.children].filter((k) => k !== area), gap = parseFloat(s.rowGap);
    const used = kids.reduce((a, k) => a + (k.classList.contains('talk') ? 7.8 * rem : k.offsetHeight) + parseFloat(getComputedStyle(k).marginTop) + gap, 0);
    board.size(board.fit((little ? 36.6 : 37.89) * rem, el.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom) - used));
  }
  return {
    el,
    ready() { fit(); addEventListener('fit', fit); update(); show(msg, !again); next(); },
    leave() { gone = true; clearTimeout(timer); removeEventListener('fit', fit); board.free(); kept = { sel, msg }; },
  };
}
