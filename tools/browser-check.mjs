// Opens every screen in WebKit at five sizes and in both languages, and looks for problems. Pictures go to .shots/
import { webkit } from 'playwright'; import fs from 'node:fs'; import { serve } from './serve.mjs';
const SIZES = [[390, 844], [375, 667], [1180, 820], [820, 1180], [1376, 1032]], server = await serve(0), url = `http://127.0.0.1:${server.address().port}/`;
fs.mkdirSync(new URL('../.shots', import.meta.url), { recursive: true });
const G = (moves, o) => ({ board: 'little', two: false, head: false, moves, ...o });
const win = [[0, 0, 3], [3, 4, 1], [0, 0, 2], [3, 3, 1], [0, 0, 1], [3, 4, 1], [0, 0, 0], [3, 3, 1], [0, 1, 0], [3, 4, 1], [0, 2, 0]];
const lose = [[0, 0, 3], [3, 4, 1], [0, 0, 2], [3, 3, 1], [0, 0, 1], [3, 4, 1], [0, 0, 0], [3, 3, 1], [0, 1, 0], [3, 4, 1], [0, 0, 0], [3, 4, 2], [0, 0, 1], [3, 4, 3], [0, 0, 0], [3, 4, 4], [0, 0, 1], [3, 3, 4], [0, 0, 0], [3, 2, 4]];
const back = [[0, 0, 3], [3, 4, 1], [0, 1, 3], [3, 3, 1]], redWins = [[0, 0, 3], [3, 4, 1], [0, 1, 3], [3, 4, 2], [0, 0, 3], [3, 4, 3], [0, 1, 3], [3, 4, 4], [0, 0, 3], [3, 3, 4], [0, 1, 3], [3, 2, 4]];
const caught = [[1, 2, 2], [4, 2, 2], [2, 3, 2], [3, 3, 2], [0, 1, 2], [4, 1, 2]];
const SCREENS = [['Main', 'home'], ['players', 'players'], ['players6', 'players', null, 6], ['newplayer', 'newPlayer'], ['gate', 'gate'], ['settings', 'settings'], ['setup', 'setup'], ['mini', 'game', G([])], ['caught', 'game', G(caught)], ['two-game', 'game', G([[0, 0, 3]], { two: true })],
  ['game', 'game', G([], { board: 'big' })], ['win', 'result', G(win)], ['lose', 'result', G(lose)], ['lose-block', 'result', G(redWins)], ['two', 'result', G(win, { two: true })], ['two-red', 'result', G(redWins, { two: true })], ['draw', 'result', G([...back, ...back])], ['bye', 'bye']];
for (const [k, moves] of Object.entries(JSON.parse(fs.readFileSync(new URL('../tests/big-games.json', import.meta.url))))) SCREENS.push([k.replace(' ', '-'), k.startsWith('open') ? 'game' : 'result', G(moves, { board: 'big' })]);
// Lessons: [name, screen, progress, null, params]. "-end" is the lesson after the right answer, "-long" one with a long message
const L = (id, saved, name = id) => SCREENS.push([name, 'lesson', { [id]: saved }, null, { id }]);
SCREENS.push(['path', 'path'], ['path-all', 'path', null, null, { all: 8 }], ['path-none', 'path', null, null, { all: 0 }], ['animals', 'animals'], ['done', 'done', null, null, { id: 'rat' }], ['done-last', 'done', null, null, { id: 'game' }], ['done-long', 'done', null, null, { id: 'jump' }]);
L('walk'); L('walk', [[1, 2], [1, 1], [1, 0], [2, 0], [3, 0], [4, 0]], 'walk-end'); L('trap'); L('trap', [[2, 1]], 'trap-end'); L('swim'); L('swim', [[2, 1], [3, 1], [4, 1]], 'swim-end'); L('jump'); L('jump', [[4, 1]], 'jump-end');
const pairs = [[6, 3], [2, 5], [4, 7], [8, 7], [5, 4]]; L('stronger', { pairs, i: 0, pick: 0 }); L('stronger', { pairs, i: 0, pick: 3 }, 'stronger-wrong'); L('stronger', { pairs, i: 3, pick: 8 }, 'stronger-end'); L('rat'); L('rat', { pick: 5 }, 'rat-wrong'); L('rat', { pick: 1 }, 'rat-end');
const LG = (name, route, id, game) => SCREENS.push([name, route, { [id]: game }, null, { lesson: id }]);
LG('lesson-mini', 'game', 'mini', G([])); LG('lesson-game', 'game', 'game', G([], { board: 'big' })); LG('lesson-win', 'result', 'mini', G(win)); LG('lesson-lose', 'result', 'mini', G(lose)); LG('lesson-draw', 'result', 'mini', G([...back, ...back]));
// The levels: [name, screen, journey]
const J = (name, route, stars, game, losses = 0) => SCREENS.push([name, route, { stars, losses, help: true, game: game && { two: false, head: false, board: 'little', ...game } }, null, { journey: true }]);
const upTo = (n, last) => Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, i + 1 === n ? last : 5]));
J('levels-none', 'levels', {}); J('levels', 'levels', upTo(8, 3)); J('levels-all', 'levels', upTo(20, 5)); J('level-little', 'game', {}, { level: 2, moves: [] }); J('level-big', 'game', upTo(11, 5), { level: 12, board: 'big', moves: [] });
J('level-win', 'result', { 1: 2 }, { level: 1, moves: win, star: 2 }); J('level-done', 'result', upTo(5, 5), { level: 5, moves: win, star: 5 }); J('level-badge', 'result', upTo(19, 5), { level: 19, moves: win, star: 5 }); J('level-last', 'result', upTo(20, 5), { level: 20, moves: win, star: 5 });
J('level-lose', 'result', {}, { level: 1, moves: lose }, 1); J('level-draw', 'result', {}, { level: 1, moves: [...back, ...back] });
const only = process.argv[2], problems = [];
function look(lang) { // runs in the page
  const bad = [], W = innerWidth, H = innerHeight, vis = (e) => { const r = e.getBoundingClientRect(); return r.width && r.height && getComputedStyle(e).visibility !== 'hidden'; };
  const name = (e) => `${e.className || e.tagName}:${(e.getAttribute('aria-label') || e.textContent).replace(/\u200b/g, '').slice(0, 22)}`, S = document.querySelector('.screen');
  for (const e of S.querySelectorAll('button,h1,h2,p,strong,span,input,.piece,.board,.card,.side,img,.moment')) {
    if (!vis(e) || e.closest('.icon')) continue; const r = e.getBoundingClientRect(), inScroll = e.closest('.scroll');
    if (r.left < -1 || r.right > W + 1 || (!inScroll && (r.top < -1 || r.bottom > H + 1))) bad.push(`outside: ${name(e)} ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.right)},${Math.round(r.bottom)}`);
    if (e.tagName === 'BUTTON' && !e.classList.contains('cell') && (r.width < 43.9 || r.height < 43.9)) bad.push(`small: ${name(e)} ${r.width.toFixed(1)}x${r.height.toFixed(1)}`);
    const box = e.parentElement.getBoundingClientRect(); if (e.matches('button *') && !e.closest('.cell,.piece,.icon,.step') && (r.right > box.right + 1 || r.bottom > box.bottom + 1 || r.left < box.left - 1 || r.top < box.top - 1)) bad.push(`spills: ${name(e)}`);
  }
  const ink = (e) => { if (!/^(H1|P)$/.test(e.tagName)) return e.getBoundingClientRect(); const g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(), cut = r.height * 0.22; return { left: r.left, right: r.right, top: r.top + cut, bottom: r.bottom - cut }; }; // about where the letters are, not the whole box
  const isBow = S.matches('.animals'), parts = [...S.querySelectorAll('button:not(.cell,.stop),.face-of,.tag,.slot,.five,.beats,.medal,h1,.cheer p,.title p,.card,.side,.board,.friends>*,.kiki,.parade>*,.logo div,.both,.stars')].filter(vis);
  parts.forEach((a, i) => parts.slice(i + 1).forEach((b) => { if (a.contains(b) || b.contains(a) || (a.matches('.beats,.step') && b.matches('.beats,.step') && isBow)) return; const p = ink(a), q = ink(b); const x = Math.min(p.right, q.right) - Math.max(p.left, q.left), y = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top); if (x > 2 && y > 2) bad.push(`overlap ${Math.round(y)}px: ${name(a)} / ${name(b)}`); }));
  const walk = document.createTreeWalker(S, NodeFilter.SHOW_TEXT); let n;
  while ((n = walk.nextNode())) { const s = n.textContent.replace(/\u200b/g, ''), e = n.parentElement; if (e.closest('[lang],.name,svg')) continue; if (lang === 'en' ? /[\u3000-\u9fff\uff00-\uffef]/.test(s) : /[A-Za-z]{2,}/.test(s.replace('iPad', ''))) bad.push('other language: ' + s); }
  for (const e of S.querySelectorAll('[aria-label]')) { const s = e.getAttribute('aria-label'); if (lang === 'en' ? /[\u3400-\u9fff]/.test(s) : /[A-Za-z]{2,}/.test(s)) bad.push('other language label: ' + s); }
  if (S.classList.contains('game')) { const c = S.querySelector('.cell').getBoundingClientRect(); if (c.width < 43.9) bad.push('square ' + c.width.toFixed(1)); }
  return [...new Set(bad)];
}
async function run(browser, [w, hgt], lang) {
  const page = await browser.newPage({ viewport: { width: w, height: hgt }, deviceScaleFactor: 1, hasTouch: true, serviceWorkers: 'block', reducedMotion: 'reduce' }), where = `${w}x${hgt} ${lang}`; let at = '';
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/registration blocked by Playwright/.test(m.text()) && problems.push(`${where} ${at} console: ${m.text()}`)); page.on('pageerror', (e) => problems.push(`${where} ${at} error: ${e.message}`));
  page.on('response', (r) => r.status() >= 400 && problems.push(`${where} missing: ${r.url()}`));
  await page.addInitScript((lang) => {
    const v = ['zh-TW', 'en-US'].map((lang) => ({ lang, name: lang })); Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => v, speak() {}, cancel() {}, addEventListener() {} } }); window.SpeechSynthesisUtterance = class {};
    const p = (id, animal, n) => ({ id, name: null, number: id, animal, lessons: ['walk', 'stronger', 'mini'].slice(0, n), progress: {}, game: null, level: 'easy', setup: { two: false, board: 'big', head: false } });
    localStorage.setItem('animal-chess', JSON.stringify({ version: 1, lang, voice: true, sound: true, current: 1, players: [p(1, 6, 3), p(2, 1, 1)] }));
  }, lang);
  await page.goto(url); await page.waitForSelector('.home');
  for (const [name, route, game, count, params] of SCREENS) {
    if (only && !only.split(',').includes(name)) continue; at = name;
    await page.evaluate(async ([route, game, count, params, ids]) => {
      const s = await import('./js/store.js'), r = await import('./js/router.js'); s.data.players.length = 2; if (count) while (s.data.players.length < count) s.data.players.push({ ...s.data.players[1], id: s.data.players.length + 1, name: '王小明WWWWWWWWWW', number: 9 });
      const me = s.player(); me.journey = params?.journey ? structuredClone(game) : { stars: {}, losses: 0, help: true, game: null }; if (params?.journey) game = null; me.progress = params ? structuredClone(game ?? {}) : {}; if (!params) me.game = game; me.lessons = ids.slice(0, params?.all ?? 3); for (const k in me.progress) me.progress[k] ??= undefined; r.go(route, params ?? {}); await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
    }, [route, game, count, params, ['walk', 'stronger', 'mini', 'rat', 'trap', 'swim', 'jump', 'game']]);
    await page.screenshot({ path: `.shots/${w}x${hgt}-${lang}-${name}.png`, animations: 'disabled' });
    for (const b of await page.evaluate(look, lang)) problems.push(`${where} ${name}: ${b}`);
  }
  await page.close();
}
const browser = await webkit.launch();
await Promise.all(SIZES.flatMap((s) => ['zh', 'en'].map((l) => run(browser, s, l))));
await browser.close(); server.close();
console.log(problems.join('\n') || 'No problems.'); console.log(problems.length, 'problems'); process.exitCode = problems.length ? 1 : 0;
