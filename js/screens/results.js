import { h, img, piece, screen, header, button, exitBtn, speaker } from '../ui.js';
import { t, zh, fill, pick, line, inText, coach, extra, game as G } from '../i18n.js';
import { player, save } from '../store.js';
import { go, isWide } from '../router.js';
import { say } from '../voice.js';
import { openMatch } from '../match.js';
import { momentPicture } from '../board.js';
import { wonLine, lostLine } from '../coach.js';

const sentence = (list, found) => fill(pick(list.find((l) => l.id === found.id)), { a: found.a && inText(found.a), e: found.e && inText(found.e) });
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export function result({ again, lesson } = {}) {
  const p = player(), [box, key] = lesson ? [p.progress, lesson] : [p, 'game'];
  if (!box[key]) return { el: h('main', { 'data-bg': 'table' }), ready: () => go('home') };
  const match = openMatch(G.boards, box[key]), w = match.winner, how = match.how, two = match.game.two;
  if (!w) return { el: h('main', { 'data-bg': 'table' }), ready: () => go('home') };
  const last = match.moves[match.moves.length - 1], won = { ...last.p, ...last.m };
  // After the game of a lesson the way goes on to Lesson finished
  const toDone = lesson && button(t('Next'), 'go', () => { delete box[key]; save(); go('done', { id: lesson }); }, 'gold');
  const choices = h('div', { class: 'choices' }, button(t('Home'), 'home', () => go('home')), toDone || button(t('Play again'), 'again', () => go('setup'), 'gold'));
  const end = (cls, title, sub, middle, extraPart, read) => ({
    el: screen(`end ${cls}`, 'home', h('div', { class: 'top small' }, h('i', { class: 'space' }), exitBtn()),
      h('div', { class: 'cheer' }, h('h1', { class: 'shout gold' }, title), h('p', {}, sub)), middle, extraPart, choices),
    ready: () => { if (!again) say(read); },
  });
  // The animal that won, and two others of its side that are still on the board
  const winners = () => {
    const mates = match.now.ps.filter((q) => q.s === w && q.id !== won.id).sort((a, b) => b.r - a.r).slice(0, 2), mid = won.s === w ? won.r : mates.shift().r;
    return h('div', { class: 'friends' }, mates[0] && piece(w, mates[0].r), h('div', { class: 'star' }, piece(w, mid)), mates[1] && piece(w, mates[1].r));
  };
  if (w === 'draw') {
    const best = (s) => Math.max(...match.now.ps.filter((q) => q.s === s).map((q) => q.r)), sub = t('The same moves came back three times. You both played well!');
    return end('draw', t('It is a draw!'), sub, h('div', { class: 'friends' }, piece('b', best('b')), piece('r', best('r'))), null, sub);
  }
  if (two) {
    const c = (s) => pick(extra.colors[s]), o = w === 'b' ? 'r' : 'b';
    const sub = line({ den: 'twoDen', all: 'twoAll', stuck: 'twoStuck' }[how], { color: c(w), Color: cap(c(w)), other: c(o), Other: cap(c(o)), a: inText(won.r) });
    return end('two', t(w === 'b' ? 'Blue wins!' : 'Red wins!'), sub, winners(), h('p', { class: 'both' }, t('Good game, both of you!')), sub);
  }
  if (w === 'b') {
    const sub = line({ den: 'blueDen', all: 'blueAll', stuck: 'blueStuck' }[how], { a: inText(won.r) }), found = wonLine(match), text = found && sentence(coach.won, found);
    return end('win', t('You win!'), sub, winners(), text && h('div', { class: 'card praise' }, h('div', {}, h('h2', {}, t('What you did well')), h('p', { class: 'read' }, text)), speaker(text)), text ? sub + ' ' + text : sub);
  }
  const found = lostLine(match), text = found.id === 'block' && match.game.board === 'little' ? pick(extra.lostOnLittleBoard) : sentence(coach.lost, found), again1 = () => { match.cut(found.at); box[key] = match.save(); save(); go('game', { lesson }); };
  const picture = momentPicture(match, match.states[found.at].ps, found, t('Look at this moment'));
  const words = [h('h2', {}, t('Look at this moment')), h('p', { class: 'read' }, text)], kiki = img('kiki.webp', 'kiki', t('KiKi'));
  const fresh = button(t('New game'), null, () => go('setup')), retry = button(t('Try again from here'), 'undo', again1, lesson ? '' : 'gold');
  return {
    el: screen('lose', 'table', header(t('Good game!'), line({ den: 'redDen', all: 'redAll', stuck: 'redStuck' }[how]), lesson ? 'path' : 'setup'), !isWide() && kiki,
      h('div', { class: 'card look' }, picture, h('div', { class: 'words' }, h('div', {}, words), speaker(text))),
      h('div', { class: 'choices' }, isWide() && kiki, lesson ? [retry, toDone] : [fresh, retry])),
    ready: () => { if (!again) say(text); },
  };
}
