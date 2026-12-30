import { h, img, icon, piece, screen, header, parts, button, exitBtn, speaker } from '../ui.js';
import { t, zh, seg, M, pick, coach, lessons as ALL, animal, animalName, inText, game as G } from '../i18n.js';
import { player, save } from '../store.js';
import { go, isWide } from '../router.js';
import { say } from '../voice.js';
import { play as sound } from '../sound.js';
import { stateOf, finish, openLesson, newPairs } from '../lessons.js';
import { openMatch } from '../match.js';
import { makeBoard } from '../board.js';

const find = (id) => ALL.find((l) => l.id === id), number = (L) => ALL.indexOf(L) + 1;

// Opens a lesson where the player stopped, or from the beginning
export function startLesson(id, fresh) {
  const p = player(), L = find(id), was = p.progress[id];
  if (fresh || (L.game && was && openMatch(G.boards, was).winner)) delete p.progress[id];
  if (L.game && !p.progress[id]) p.progress[id] = { board: L.game, two: false, head: false, moves: [] };
  save(); go(L.game ? 'game' : 'lesson', L.game ? { lesson: id } : { id });
}

// The path
const ROAD = {
  wide: [1180, 820, 'M170 236 C260 150 360 150 450 196 S640 290 730 236 S920 130 1010 196 C1190 290 1190 440 1010 526 S820 640 730 566 S540 450 450 526 S260 640 170 566', 54, 44, 5, '2 22'],
  tall: [390, 550, 'M82 37 C82 85 308 57 308 105 C308 153 82 125 82 173 C82 221 308 193 308 241 C308 289 82 261 82 309 C82 357 308 329 308 377 C308 425 82 397 82 445 C82 493 308 465 308 513', 32, 25, 4, '2 14'],
};
function road() {
  const [w, hgt, d, a, b, c, dash] = ROAD[isWide() ? 'wide' : 'tall'], el = h('span', { class: 'road', 'aria-hidden': 'true' });
  el.innerHTML = `<svg viewBox="0 0 ${w} ${hgt}" preserveAspectRatio="none" fill="none" stroke-linecap="round"><path d="${d}" stroke="#B98F55" stroke-width="${a}"/><path d="${d}" stroke="#F4E2AE" stroke-width="${b}"/><path d="${d}" stroke="#D9BC7C" stroke-width="${c}" stroke-dasharray="${dash}"/></svg>`;
  return el;
}
export function path() {
  const p = player(), n = p.lessons.length, words = { done: 'finished', next: 'start here', later: 'opens later' };
  const stop = (L, i) => {
    const s = stateOf(ALL, p, L.id), name = `${i + 1}. ${t(L.name)}`;
    return h('button', { type: 'button', class: `stop n${i + 1} ${s}`, style: `--i:${i}`, disabled: s === 'later', 'aria-label': words[s] ? `${name}, ${t(words[s])}` : name, onclick: () => startLesson(L.id) },
      h('span', { class: 'face-of' }, img(animal(L.animal).picture), s === 'done' && h('i', {}, icon('check')), s === 'later' && h('i', {}, icon('lock'))), h('span', { class: 'tag' }, name));
  };
  return screen('path', 'table', header(t('Learn to play'), t('{n} of 8 lessons finished', { n }), 'home'),
    h('div', { class: 'map' }, road(), ALL.map(stop)),
    h('div', { class: 'choices' }, button(t('Meet the animals'), 'go', () => go('animals'))));
}

// The parts that every lesson has: title, rule, the message, and Next
function frame(L, main, buttons, first) {
  let msg = first; const words = h('p', { 'aria-live': 'polite', class: 'read' }, first), rule = t(L.rule);
  const next = button(t('Next'), 'go', null, 'gold');
  const card = h('div', { class: 'card rule' }, h('span', {}, t(L.special ? 'Special rule' : 'New rule')), h('h2', {}, rule));
  const talk = h('div', { class: 'slot' }, h('div', { class: 'card message' }, words, speaker(() => msg))), row = h('div', { class: 'choices' }, buttons, next);
  const head = parts(t(L.title), t('Lesson {n} of 8', { n: number(L) }), 'path');
  const el = isWide() ? screen(`lesson ${L.id}`, 'table', head, h('div', { class: 'body' }, h('div', { class: 'main' }, main), h('div', { class: 'aside' }, card, talk, row)))
    : screen(`lesson ${L.id}`, 'table', head, card, main, talk, row);
  return {
    el, next, show(text) { msg = text; words.textContent = seg(text); say(text); },
    begin(again) { if (!again) say(msg === first ? rule + ' ' + msg : msg); },
    set(text) { msg = text; words.textContent = seg(text); },
  };
}
export const lesson = ({ id, again }) => { const L = find(id); return L.board ? boardLesson(L, again) : id === 'stronger' ? stronger(L, again) : rat(L, again); };
const toDone = (L) => { delete player().progress[L.id]; save(); go('done', { id: L.id }); };

// Lessons 1, 5, 6 and 7: one animal on a small board
let kept = null; // the message, kept when the device is turned or the language changes
function boardLesson(L, again) {
  const p = player(), B = openLesson(L, p.progress[L.id]), T = M(), [gc, gy] = L.goal;
  const board = makeBoard(B, { goal: [gc, gy], canDrag: (q) => q.id === 0 && !B.done, onPick() {}, onTap: tap, onDrop: (_, c, y) => tap(c, y) });
  const F = frame(L, h('div', { class: 'area' }, board.el), button(t('Again'), 'again', () => startLesson(L.id, true)), t(B.done ? L.done : L.first));
  if (again && kept?.lang === zh()) F.set(kept.msg);
  F.next.addEventListener('click', () => toDone(L));
  const show = (text) => { kept = { msg: text, lang: zh() }; F.show(text); };
  function update() { board.update({ sel: B.done ? null : 0, moves: B.legal() }); F.next.disabled = !B.done; board.el.classList.toggle('reached', B.done); }
  function tap(c, y) {
    const q = B.now.ps[0]; if (B.done || (q.c === c && q.y === y)) return;
    const made = B.push(c, y);
    if (!made) {
      const why = B.why(0, c, y), d = B.R.at(B.now.ps, c, y), line = T[why]; board.refuse(q, c, y);
      return show(why === 'own' ? line(true) : why === 'jumps' ? line(inText(q.r)) : why === 'weak' ? line(inText(q.r), q.r, inText(d.r), B.R.strength(d)) : line);
    }
    const far = Math.abs(made.p.c - c) + Math.abs(made.p.y - y) > 1; if (far) board.jump(0);
    sound(far ? 'jump' : made.m.take ? 'catch' : B.R.wet(c, y) ? 'splash' : 'move');
    if (B.done) { finish(p, L.id); sound('win', far ? 0.9 : 0.35); }
    p.progress[L.id] = B.save(); save(); update();
    show(B.done ? t(L.done) : B.atGoal ? t(L.first) : far ? T.jump(inText(q.r)) : T.good);
  }
  function fit() {
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize), el = F.el, area = board.el.parentElement;
    if (isWide()) return board.size(Math.min((L.board.cols === 5 ? 12 : 11.2) * rem, board.fit(area.clientWidth, area.clientHeight)));
    const s = getComputedStyle(el), others = [...el.children].filter((k) => k !== area), used = others.reduce((a, k) => a + k.offsetHeight, 0) + 0.7 * rem * others.length;
    board.size(board.fit(36.6 * rem, el.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom) - used));
  }
  return { el: F.el, ready() { update(); fit(); addEventListener('fit', fit); F.begin(again); }, leave() { removeEventListener('fit', fit); board.free(); } };
}

// Lesson 2: which of the two is stronger? Saved as { pairs, i, pick }
function stronger(L, again) {
  const p = player(), S = (p.progress[L.id] ??= { pairs: newPairs(), i: 0, pick: 0 }), T = M(); if (!again) save();
  const small = () => Math.min(...S.pairs[S.i]), big = () => Math.max(...S.pairs[S.i]), right = () => S.pick === big();
  const line = () => (!S.pick ? T.ask : right() ? T.yes(inText(big()), big(), inText(small()), small()) : T.look);
  const duel = h('div', { class: 'duel' }), dots = h('div', { class: 'five', 'aria-hidden': 'true' }, S.pairs.map(() => h('i')));
  const F = frame(L, isWide() ? h('div', { class: 'stack' }, duel, dots) : [duel, dots], null, line());
  F.next.addEventListener('click', () => { if (S.i === 4) return toDone(L); S.i++; S.pick = 0; save(); draw(); F.show(line()); });
  function draw() {
    duel.replaceChildren(...S.pairs[S.i].map((r) => h('button', { type: 'button', class: `one ${S.pick !== r ? '' : right() ? 'right' : 'wrong'}`, 'aria-label': `${animalName(r)} ${r}`, onclick: () => {
      if (right()) return; S.pick = r; if (right() && S.i === 4) { finish(p, L.id); sound('win'); } save(); draw(); F.show(line());
    } }, img(animal(r).picture), h('strong', {}, animalName(r)), h('b', { raw: true }, String(r)))));
    [...dots.children].forEach((d, i) => { d.className = i < S.i || (i === S.i && right()) ? 'on' : i === S.i ? 'now' : ''; });
    F.next.disabled = !right();
  }
  return { el: F.el, ready() { draw(); F.begin(again); } };
}

// Lesson 4: who can catch the elephant? Saved as { pick }
function rat(L, again) {
  const p = player(), S = (p.progress[L.id] ??= { pick: 0 }), T = M(), right = () => S.pick === 1;
  const line = () => (!S.pick ? T.who : right() ? T.ratYes : T.small(inText(S.pick), S.pick));
  const four = h('div', { class: 'four' }), giant = h('div', { class: 'giant' }, piece('r', 8, { n: 8 }));
  const F = frame(L, isWide() ? h('div', { class: 'stack' }, giant, four) : [giant, four], null, line());
  F.next.addEventListener('click', () => toDone(L));
  function draw() {
    four.replaceChildren(...L.choices.map((r) => h('button', { type: 'button', class: `one ${S.pick !== r ? '' : r === 1 ? 'right' : 'wrong'}`, onclick: () => {
      if (right()) return; S.pick = r; if (right()) { finish(p, L.id); sound('win'); } save(); draw(); F.show(line());
    } }, img(animal(r).picture), h('strong', {}, `${animalName(r)} ${r}`))));
    F.next.disabled = !right();
  }
  return { el: F.el, ready() { draw(); F.begin(again); } };
}

// Lesson finished
export function done({ id, again }) {
  const L = find(id), after = ALL[number(L)], rule = pick(coach.lessons.find((l) => l.id === id));
  // The line of lesson 8 is a whole sentence of its own
  const text = after ? t('You learned: {rule}', { rule: zh() ? rule : rule.charAt(0).toLowerCase() + rule.slice(1) }) : rule;
  return {
    el: screen('end done', 'home', h('div', { class: 'top small' }, h('i', { class: 'space' }), exitBtn()),
      h('div', { class: 'cheer' }, h('h1', { class: 'shout gold' }, t('Lesson finished!')), h('p', {}, text)),
      h('div', { class: 'medal' }, piece('b', L.animal, { n: L.animal }), h('i', {}, icon('check'))),
      h('div', { class: 'choices' }, button(t('Do it again'), 'again', () => startLesson(id, true)), after ? button(t('Next lesson'), 'go', () => startLesson(after.id), 'gold') : button(t('Play again'), 'again', () => go('setup'), 'gold'))),
    ready: () => { if (!again) say(t('Lesson finished!') + ' ' + text); },
  };
}
