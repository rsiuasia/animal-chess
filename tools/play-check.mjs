// Uses the app the way a child does, in WebKit with real taps: first start, whole games, moves that are not allowed, undo, passcode, settings.
import { webkit, chromium } from 'playwright'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { serve } from './serve.mjs';
const saved = JSON.parse(fs.readFileSync(new URL('../tests/big-games.json', import.meta.url)));
const server = await serve(0), url = `http://127.0.0.1:${server.address().port}/`, browser = await webkit.launch(), errors = [];
let chrome; // the WebKit of Playwright has no Web Audio on Windows, so sounds are checked in Chromium
async function open([width, height], { quick = false, noWorker = false, sounds = false, still = false } = {}) {
  const context = await (sounds ? (chrome ??= await chromium.launch()) : browser).newContext({ viewport: { width, height }, hasTouch: true, serviceWorkers: 'block', reducedMotion: still ? 'reduce' : 'no-preference' }), page = await context.newPage();
  if (quick) await page.addInitScript(() => { const real = window.setTimeout; window.setTimeout = (f, ms, ...a) => real(f, ms === 1000 ? 60 : ms, ...a); }); // only KiKi's wait
  // Notes each tone or splash with its first pitch, instead of listening
  if (sounds) await page.addInitScript(() => { window.heard = []; const A = window.AudioContext.prototype, tone = A.createOscillator, noise = A.createBufferSource;
    A.createOscillator = function () { const o = tone.call(this), set = o.frequency.setValueAtTime; o.frequency.setValueAtTime = function (v, at) { window.heard.push(v); return set.call(this, v, at); }; return o; };
    A.createBufferSource = function () { window.heard.push('water'); return noise.call(this); }; });
  if (noWorker) await page.addInitScript(() => { delete window.Worker; });
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/registration blocked by Playwright/.test(m.text()) && errors.push(m.text())); page.on('crash', () => errors.push('page crashed')); page.on('pageerror', (e) => errors.push(e.message)); page.on('response', (r) => r.status() >= 400 && errors.push('missing ' + r.url()));
  await page.goto(url); await page.waitForSelector('.screen');
  const P = {
    page, tap: (s) => page.locator(s).first().tap(), text: (s) => page.locator(s).first().evaluate((e) => e.textContent.replace(/\u200b/g, '')),
    label: (l) => page.getByRole('button', { name: l, exact: true }).first().tap(), sq: (c, y, cols = 5) => page.locator('.cell').nth(y * cols + c).tap(),
    save: () => page.evaluate(() => JSON.parse(localStorage.getItem('animal-chess'))), me: async () => { const d = await P.save(); return d.players.find((p) => p.id === d.current); }, on: (s) => page.waitForSelector(s, { timeout: 8000 }),
    // Opens the app with this big game in progress
    async start(moves, { lang = 'zh', level = 'easy', two = false } = {}) {
      await P.label('儲存'); await page.evaluate(([moves, lang, level, two]) => { const d = JSON.parse(localStorage.getItem('animal-chess')); d.lang = lang; d.players[0].level = level; if (moves) d.players[0].game = { board: 'big', two, head: false, moves }; localStorage.setItem('animal-chess', JSON.stringify(d)); }, [moves, lang, level, two]);
      await page.reload(); await P.on('.home'); await P.tap('.door:last-child');
    },
    // The state of the game, worked out from the save
    match: () => page.evaluate(async () => { const m = await import('./js/match.js'), i = await import('./js/i18n.js'), d = JSON.parse(localStorage.getItem('animal-chess')), x = m.openMatch(i.game.boards, d.players.find((p) => p.id === d.current).game);
      return { turn: x.now.turn, winner: x.winner, how: x.how, n: x.moves.length, cols: x.board.cols, ps: x.now.ps, moves: x.R.allMoves(x.now.turn, x.now.ps).map(({ p, m }) => ({ c: p.c, y: p.y, r: p.r, to: [m.c, m.y], take: !!m.take })) }; }),
  };
  return P;
}
const only = process.argv[2]; // part of a name: runs just those
const jobs = {
  async 'sound effects: move, splash, jump, win, and off'() {
    const P = await open([1180, 820], { sounds: true }), heard = async () => { await P.page.waitForTimeout(150); return P.page.evaluate(() => window.heard.splice(0).join()); };
    const lesson = async (id) => { await P.page.evaluate(([id]) => { const d = JSON.parse(localStorage.getItem('animal-chess')); d.players[0].allLessons = true; d.players[0].progress = {}; localStorage.setItem('animal-chess', JSON.stringify(d)); }, [id]); await P.page.reload(); await P.on('.home'); await P.tap('.door.gold'); await P.tap('.n' + id); await P.on('.board'); await heard(); };
    const WIN = '523,659,784,1047';
    await P.label('儲存'); await lesson(1); for (const [c, y] of [[1, 2], [1, 1], [1, 0], [2, 0], [3, 0]]) { await P.sq(c, y); assert.equal(await heard(), '330'); } await P.sq(4, 0); assert.equal(await heard(), '330,' + WIN);
    await lesson(5); await P.sq(2, 1); assert.equal(await heard(), '392,587,' + WIN);
    await lesson(6); await P.sq(2, 1, 6); assert.equal(await heard(), 'water,300'); await lesson(7); await P.sq(4, 1, 6); assert.equal(await heard(), '260,300,' + WIN);
    await P.page.evaluate(() => { const d = JSON.parse(localStorage.getItem('animal-chess')); d.sound = false; localStorage.setItem('animal-chess', JSON.stringify(d)); }); await lesson(1); await P.sq(1, 2); assert.equal(await heard(), '');
  },
  async 'movement, and none with Reduce Motion'() {
    const moving = (P) => P.page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);
    for (const still of [false, true]) { const P = await open([390, 844], { still }); await P.label('儲存'); await P.on('.parade'); const n = await moving(P); assert.equal(n, still ? 0 : 8); await P.page.context().close(); }
  },
  async 'first start, language, passcode, settings, players'() {
    const P = await open([390, 844]); await P.on('.newplayer'); assert.equal(await P.page.evaluate(() => document.documentElement.lang), 'zh-Hant-TW'); assert.equal(await P.text('h1'), '新增玩家');
    await P.label('儲存'); await P.on('.home'); assert.equal(await P.text('.who'), '玩家 1'); await P.tap('.lang'); assert.equal(await P.text('.who'), 'Player 1');
    await P.tap('.gear'); for (const code of ['2028', '0000', '7202']) { for (const n of code) await P.label(n); assert.match(await P.text('.code p'), /not right/); assert.equal(await P.page.locator('.dots .on').count(), 0); }
    for (const n of '2027') await P.label(n); await P.on('.settings');
    await P.label('Harder'); assert.equal((await P.me()).level, 'hard'); await P.page.getByRole('switch', { name: 'Read aloud' }).tap(); assert.equal((await P.save()).voice, false);
    await P.label('中文'); assert.equal(await P.text('h1'), '設定'); await P.label('首頁'); await P.tap('.gear'); await P.on('.gate');
    await P.label('首頁'); await P.tap('.who'); await P.tap('.person.new'); await P.page.locator('#nm').fill('小鑫 Bo'); await P.tap('.pick >> nth=7'); await P.label('儲存'); assert.equal(await P.text('.who'), '小鑫 Bo'); assert.equal((await P.me()).level, 'easy');
    await P.page.waitForTimeout(300); assert.ok(await P.page.evaluate(() => [...document.fonts].some((f) => f.family.includes('Huninn Full') && f.status === 'loaded')), 'a typed name uses the full font');
    await P.tap('.gear'); for (const n of '2027') await P.label(n); await P.label('刪除'); assert.match(await P.text('.row:last-child .what span'), /再按一次，刪除小鑫 Bo/); assert.equal((await P.save()).players.length, 2);
    await P.label('刪除'); await P.on('.players'); assert.equal((await P.save()).players.length, 1);
    await P.label('離開'); await P.on('.bye'); await P.label('回來玩'); await P.on('.home');
  },
  async 'moves that are not allowed, undo, leaving and coming back'() {
    const P = await open([390, 844]); await P.label('儲存'); await P.tap('.door:last-child'); await P.on('.setup'); await P.label('開始'); await P.on('.game');
    await P.sq(0, 0); assert.match(await P.text('.message p'), /先點一隻藍隊/); await P.sq(2, 3); assert.match(await P.text('.message p'), /小貓 2：/); assert.equal(await P.page.locator('.cell.go').count(), 1);
    await P.sq(2, 4); assert.match(await P.text('.message p'), /這是你自己的獸穴/); assert.equal(await P.page.locator('.return').count(), 1); await P.page.waitForTimeout(500); await P.page.screenshot({ path: '.shots/play-oops.png' }); await P.sq(4, 0); assert.match(await P.text('.message p'), /一次只能走一步/); assert.equal((await P.match()).n, 0);
    await P.sq(2, 2); assert.equal((await P.match()).n, 1); await P.label('上一步'); assert.equal((await P.match()).n, 0); // while KiKi thinks
    await P.page.waitForTimeout(1300); assert.equal((await P.match()).n, 0, 'KiKi must not move after Undo');
    // Drag the dog up
    const a = await P.page.locator('.cell').nth(3 * 5 + 3).boundingBox(), b = await P.page.locator('.cell').nth(2 * 5 + 3).boundingBox(), mid = (r) => [r.x + r.width / 2, r.y + r.height / 2];
    await P.page.mouse.move(...mid(a)); await P.page.mouse.down(); await P.page.mouse.move(...mid(b), { steps: 5 }); await P.page.mouse.up(); assert.equal((await P.match()).n, 1);
    await P.page.waitForFunction(() => document.querySelector('.side.b.on')); assert.equal((await P.match()).n, 2); assert.equal(await P.page.locator('.mark:not([hidden])').count(), 2);
    const was = (await P.match()).ps; await P.page.reload(); await P.on('.home'); await P.tap('.door:last-child'); await P.on('.game'); assert.deepEqual((await P.match()).ps, was);
    await P.label('上一步'); assert.equal((await P.match()).n, 0);
    // Turning the device keeps the chosen animal
    await P.sq(1, 3); await P.page.setViewportSize({ width: 1180, height: 820 }); await P.on('.col'); assert.equal(await P.page.locator('.spot.sel').count(), 1); await P.page.setViewportSize({ width: 844, height: 390 }); await P.page.locator('#turn').waitFor({ state: 'visible', timeout: 3000 }); await P.page.screenshot({ path: '.shots/play-turn.png' });
  },
};
const said = (P) => P.text('.message p');
Object.assign(jobs, {
  async 'river: blocked jump, reminders, big board'() {
    const P = await open([390, 844]); await P.start(saved['open rat']); await P.on('.game');
    const at = await P.page.evaluate(async () => { const m = await import('./js/match.js'), i = await import('./js/i18n.js'), d = JSON.parse(localStorage.getItem('animal-chess')), x = m.openMatch(i.game.boards, d.players[0].game);
      for (const p of x.now.ps) if (p.s === 'b' && (p.r === 6 || p.r === 7)) for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) if (x.R.wet(p.c + a, p.y + b) && x.why(p.id, p.c + a, p.y + b) === 'blocked') return [p.c, p.y, p.c + a, p.y + b]; });
    const n = (await P.match()).n; await P.sq(at[0], at[1], 7); await P.sq(at[2], at[3], 7); assert.equal(await said(P), '有老鼠在中間游泳，現在不能跳過去。'); assert.equal((await P.match()).n, n); await P.page.waitForTimeout(500); await P.page.screenshot({ path: '.shots/play-blocked.png' });
  },
  async 'river: a real jump, then Undo'() {
    const all = saved['won jump'], P = await open([1180, 820]); await P.start([], { lang: 'en' }); await P.on('.game');
    const i = await P.page.evaluate(async (all) => { const m = await import('./js/match.js'), i = await import('./js/i18n.js'), x = m.openMatch(i.game.boards, { board: 'big', two: false, head: false, moves: all }); return x.moves.findIndex(({ p, m: q }) => p.s === 'b' && Math.abs(p.c - q.c) + Math.abs(p.y - q.y) > 1); }, all);
    await P.page.evaluate((moves) => { const d = JSON.parse(localStorage.getItem('animal-chess')); d.players[0].game = { board: 'big', two: false, head: false, moves }; localStorage.setItem('animal-chess', JSON.stringify(d)); }, all.slice(0, i));
    await P.page.reload(); await P.on('.home'); await P.tap('.door:last-child'); await P.on('.game');
    const from = (await P.match()).ps.find((p) => p.id === all[i][0]); await P.sq(from.c, from.y, 7); await P.sq(all[i][1], all[i][2], 7); const heard = await said(P); assert.match(heard, /jump|catch/); assert.equal(await P.page.locator('.spot.jump').count(), 1); await P.page.waitForTimeout(260); await P.page.screenshot({ path: '.shots/play-jump.png' });
    assert.equal(P.page.workers().length, 1, 'KiKi thinks in a worker'); await P.page.waitForFunction(() => document.querySelector('.side.b.on')); assert.equal((await P.match()).n, i + 2);
    await P.label('Undo'); assert.equal((await P.match()).n, i); const back = (await P.match()).ps.find((p) => p.id === all[i][0]); assert.deepEqual([back.c, back.y], [from.c, from.y]);
  },
  async 'KiKi still plays without a worker'() {
    const P = await open([390, 844], { noWorker: true }); await P.start([], { level: 'hard' }); await P.on('.game'); await P.sq(0, 6, 7); const k = (await P.match()).moves.find((k) => k.c === 0 && k.y === 6); await P.sq(...k.to, 7); await P.page.waitForFunction(() => document.querySelector('.side.b.on')); assert.equal((await P.match()).n, 2);
  },
});
const stops = (P) => P.page.locator('.stop').evaluateAll((l) => l.map((e) => ['done', 'next', 'open', 'later'].find((c) => e.classList.contains(c))).join(' '));
const gold = (P) => P.page.getByRole('button', { name: 'Next', exact: true });
const learned = async (P, words) => { await P.on('.done'); assert.match(await P.text('.cheer p'), words); };
// Plays the game of lesson 3 or 8 to its end, and goes on to Lesson finished
async function lessonGame(P, clever) {
  let m; for (let i = 0; i < 200; i++) {
    m = await P.page.evaluate(async () => { const M = await import('./js/match.js'), i = await import('./js/i18n.js'), d = JSON.parse(localStorage.getItem('animal-chess')).players[0], id = d.progress.mini ? 'mini' : 'game', x = M.openMatch(i.game.boards, d.progress[id]); return { winner: x.winner, turn: x.now.turn, n: x.moves.length, cols: x.board.cols, moves: x.R.allMoves('b', x.now.ps).map(({ p, m }) => [p.c, p.y, m.c, m.y, !!m.take]) }; });
    if (m.winner) break; if (m.turn === 'r') { await P.page.waitForFunction((n) => { const p = JSON.parse(localStorage.getItem('animal-chess')).players[0].progress; return (p.mini ?? p.game).moves.length > n; }, m.n, { polling: 40, timeout: 8000 }); continue; }
    const den = (m.cols - 1) / 2, d = (c, y) => Math.abs(c - den) + y, v = (k) => (clever ? (d(k[2], k[3]) === 0 ? 100 : 0) + (k[4] ? 5 : 0) + 2 * (d(k[0], k[1]) - d(k[2], k[3])) : 0) + Math.random() * 3, k = m.moves.map((k) => [v(k), k]).sort((a, b) => b[0] - a[0])[0][1];
    await P.sq(k[0], k[1], m.cols); await P.sq(k[2], k[3], m.cols);
  }
  assert.ok(m.winner); await P.page.waitForSelector('.end,.lose', { timeout: 5000 }); return m.winner;
}
const lessons = (name, size, quick) => { jobs[name] = async () => {
  const P = await open(size, { quick }), page = P.page; await P.label('儲存'); await P.tap('.lang'); await P.tap('.door:first-child'); await P.on('.path'); assert.equal(await stops(P), 'next' + ' later'.repeat(7)); assert.equal(await page.locator('.stop:disabled').count(), 7);
  // 1. With a step too far, and leaving in the middle
  await P.tap('.n1'); await P.on('.walk'); assert.equal(await gold(P).isDisabled(), true); await P.sq(4, 0); assert.match(await said(P), /One step only/); await P.sq(1, 2); assert.match(await said(P), /Keep going/); await P.label('Back'); await P.tap('.n1'); assert.equal((await P.me()).progress.walk.length, 1);
  await page.reload(); await P.on('.home'); await P.tap('.door:first-child'); await P.tap('.n1'); for (const q of [[1, 1], [1, 0], [2, 0], [3, 0]]) await P.sq(...q); assert.equal(await gold(P).isDisabled(), true); await P.sq(4, 0); assert.match(await said(P), /You did it/); await P.label('Again'); assert.equal(await page.locator('.cell.go').count(), 3);
  for (const q of [[1, 2], [1, 1], [1, 0], [2, 0], [3, 0], [4, 0]]) await P.sq(...q); await P.label('Next'); await learned(P, /animals walk one step/);
  // 2. A wrong answer costs nothing
  await P.label('Next lesson'); await P.on('.stronger');
  for (let i = 0; i < 5; i++) { const n = await page.locator('.one b').allTextContents(), hi = n[0] > n[1] ? 0 : 1; await page.locator('.one').nth(1 - hi).tap(); assert.match(await said(P), /Which one is bigger/); assert.equal(await gold(P).isDisabled(), true); if (i === 2) { await P.label('Back'); await P.tap('.n2'); assert.deepEqual(await page.locator('.one b').allTextContents(), n); } await page.locator('.one').nth(hi).tap(); assert.match(await said(P), /^Yes!/); assert.equal(await page.locator('.five .on').count(), i + 1); await P.label('Next'); }
  await learned(P, /a bigger number/); await P.label('Do it again'); await P.on('.stronger'); assert.equal(await page.locator('.five .on').count(), 0); await P.label('Back'); assert.equal(await stops(P), 'done done next' + ' later'.repeat(5));
  // 3. "?" goes to the animals and back to the same game. The game of Play is another one
  await P.tap('.n3'); await P.on('.game'); assert.match(await P.text('.title'), /First little game/); await P.sq(1, 3); await P.sq(0, 3); await page.waitForFunction(() => document.querySelector('.side.b.on')); await P.tap('.round.help'); await P.on('.animals'); await P.tap('.step >> nth=0'); assert.match(await P.text('.info'), /Elephant象/); await P.label('Back'); await P.on('.game'); assert.equal((await P.me()).progress.mini.moves.length, 2); assert.equal((await P.me()).game, null);
  await P.label('Undo'); const w = await lessonGame(P, true); if (w === 'r') assert.equal(await page.getByRole('button', { name: 'Try again from here' }).count(), 1); await P.label('Next'); await learned(P, /walk into the other den/);
  // 4.
  await P.label('Next lesson'); await P.on('.rat'); await P.tap('.four .one >> nth=0'); assert.match(await said(P), /Lion 7 is smaller than 8/); await P.tap('.four .one >> nth=3'); assert.match(await said(P), /brave little rat/); await P.label('Next'); await learned(P, /the rat can catch the elephant/);
  // 5.
  await P.label('Next lesson'); await P.on('.trap'); assert.equal(await page.locator('.spot.weak').count(), 1); await P.sq(1, 2); await P.sq(1, 1); await P.sq(1, 0); await P.sq(2, 0); assert.match(await said(P), /your own den/); await P.sq(1, 1); await P.sq(2, 1); assert.match(await said(P), /small cat/); await P.label('Next'); await learned(P, /no strength/);
  // 6. Around the river first: that is not swimming
  await P.label('Next lesson'); await P.on('.swim'); for (const q of [[1, 2], [1, 3], [2, 3], [3, 3], [4, 3], [4, 2], [4, 1]]) await P.sq(...q, 6); assert.equal(await gold(P).isDisabled(), true); assert.match(await said(P), /Only the rat can swim/); await P.label('Again'); for (const q of [[2, 1], [3, 1], [4, 1]]) await P.sq(...q, 6); assert.match(await said(P), /swam across/); await P.label('Next'); await learned(P, /only the rat can swim/);
  // 7. With a drag
  await P.label('Next lesson'); await P.on('.jump'); await P.sq(2, 1, 6); assert.match(await said(P), /jumps right over/); const box = (n) => page.locator('.cell').nth(n).boundingBox(), a = await box(7), b = await box(10); await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await page.mouse.down(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 6 }); await page.mouse.up(); assert.match(await said(P), /Whoosh/); await P.label('Next'); await learned(P, /jump over the river/);
  // 8. The big game, then the end of the path
  await P.label('Next lesson'); await P.on('.game'); assert.equal(await page.locator('.cell').count(), 63); const z = await lessonGame(P, quick !== 'weak'); await P.label('Next'); await P.on('.done'); assert.equal(await P.text('.cheer p'), 'You know every rule now!'); await P.label('Play again'); await P.on('.setup');
  await P.label('Home'); await P.tap('.door:first-child'); assert.equal(await stops(P), 'done' + ' done'.repeat(7)); assert.match(await P.text('.title p'), /8 of 8/); assert.deepEqual((await P.me()).progress.game, undefined);
  // Start lessons again, and Open all lessons
  await P.label('Home'); await P.tap('.gear'); for (const n of '2027') await P.label(n); await P.label('Clear'); await P.label('Clear'); await page.getByRole('switch', { name: 'Open all lessons' }).tap(); await P.label('Back'); await P.tap('.door:first-child'); assert.equal(await stops(P), 'next' + ' open'.repeat(7)); await P.tap('.n7'); await P.on('.jump');
  return `little game: ${w}, big game: ${z}`;
}; };
lessons('lessons, iPhone', [390, 844], 'weak'); lessons('lessons, small iPhone', [375, 667], true); lessons('lessons, iPad', [1180, 820], true); lessons('lessons, iPad upright', [820, 1180], true);
// Whole games with taps. clever: takes a win when there is one. weak: walks up and down, so that KiKi wins
const whole = (name, size, { two = false, big = false, head = false, clever = true, want, level }) => { jobs[name] = async () => {
  const P = await open(size, { quick: big && !two }); if (level) await P.start(null, { lang: 'en', level }); else { await P.label('儲存'); await P.tap('.lang'); await P.tap('.door:last-child'); }
  if (two) await P.tap('.option >> nth=0'); if (big) await P.tap('.option >> nth=3'); if (head) await P.tap('.option >> nth=5'); await P.label('Start');
  let m, seen = 0;
  for (let i = 0; i < 260; i++) {
    m = await P.match(); if (m.winner) break;
    if (!two && m.turn === 'r') { await P.page.waitForFunction((n) => { const d = JSON.parse(localStorage.getItem('animal-chess')); return d.players[0].game.moves.length > n; }, m.n, { timeout: 8000, polling: 40 }); continue; }
    const goal = m.turn === 'b' ? 0 : m.cols === 5 ? 4 : 8, den = m.cols === 5 ? 2 : 3, d = (c, y) => Math.abs(c - den) + Math.abs(y - goal);
    const score = (k) => { const own = clever || m.turn === 'r'; return (own ? (d(...k.to) === 0 ? 100 : 0) + (k.take ? 5 : 0) + (d(k.c, k.y) - d(...k.to)) * 2 : -d(k.c, k.y) + d(...k.to)) + Math.random() * 3; };
    const k = m.moves.sort((a, b) => score(b) - score(a))[0]; await P.sq(k.c, k.y, m.cols); await P.sq(...k.to, m.cols); seen++;
    if (two) assert.doesNotMatch(await P.page.locator('.screen').innerText(), /KiKi/);
  }
  assert.ok(m.winner, 'the game ends'); if (want) assert.equal(m.winner, want);
  assert.equal(await P.page.locator('.game').count(), 1, 'the last position stays for a moment'); await P.page.waitForSelector('.end,.lose', { timeout: 5000 });
  const words = (await P.page.locator('.screen').innerText()).replace(/\s+/g, ' '); if (two) { assert.doesNotMatch(words, /KiKi/); assert.equal(await P.page.locator('.kiki').count(), 0); }
  let more = '';
  if (await P.page.locator('.lose').count()) { const n = m.n; await P.page.screenshot({ path: `.shots/play-${name.replace(/\W+/g, '-')}.png` }); await P.label('Try again from here'); await P.on('.game'); const t = await P.match(); assert.equal(t.turn, 'b'); assert.equal(t.winner, null); assert.ok(t.n < n); more = ` -> tried again from move ${t.n} of ${n}`; }
  return `${m.winner}/${m.how} after ${m.n} moves: ${words}${more}`;
}; };
whole('KiKi, little board, iPhone', [390, 844], {}); whole('KiKi, little board, small iPhone, weak player', [375, 667], { clever: false }); whole('KiKi, little board, iPad, head start', [1180, 820], { head: true });
whole('two players, little board, iPad', [1180, 820], { two: true }); whole('two players, little board, iPad upright', [820, 1180], { two: true }); whole('two players, big board, iPhone', [390, 844], { two: true, big: true });
for (const level of ['easy', 'hard']) { whole(`KiKi ${level}, big board, iPhone`, [390, 844], { big: true, level }); whole(`KiKi ${level}, big board, iPad, weak player`, [1180, 820], { big: true, level, clever: false }); }
whole('KiKi hard, big board, small iPhone, head start', [375, 667], { big: true, head: true, level: 'hard' }); whole('two players, big board, iPad', [1180, 820], { two: true, big: true });
// The levels: five wins with taps, a loss that takes nothing away, leaving in the middle
jobs['levels: five wins open level 2, a loss keeps the stars'] = async () => {
  const P = await open([390, 844], { quick: true }), page = P.page, J = async () => (await P.me()).journey; await P.label('儲存'); await P.tap('.lang'); await P.tap('.door.mid'); await P.on('.levels');
  assert.equal(await page.locator('.stage').count(), 20); assert.equal(await page.locator('.stage:disabled').count(), 19); await P.label('Level 1, 0 of 5 stars'); await P.on('.game'); assert.match(await said(P), /^Level 1\./);
  const state = () => page.evaluate(async () => { const M = await import('./js/match.js'), i = await import('./js/i18n.js'), g = JSON.parse(localStorage.getItem('animal-chess')).players[0].journey.game, x = M.openMatch(i.game.boards, g); return { winner: x.winner, turn: x.now.turn, n: x.moves.length, red: x.now.ps.filter((p) => p.s === 'r').length, moves: x.R.allMoves('b', x.now.ps).map(({ p, m }) => [p.c, p.y, m.c, m.y, !!m.take]) }; });
  const step = async (m) => { const d = (c, y) => Math.abs(c - 2) + y, v = (k) => (d(k[2], k[3]) ? 0 : 100) + (k[4] ? 5 : 0) + 2 * (d(k[0], k[1]) - d(k[2], k[3])) + Math.random() * 3, k = m.moves.map((k) => [v(k), k]).sort((a, b) => b[0] - a[0])[0][1]; await P.sq(k[0], k[1]); await P.sq(k[2], k[3]); };
  const kiki = (n) => page.waitForFunction((n) => JSON.parse(localStorage.getItem('animal-chess')).players[0].journey.game.moves.length > n, n, { polling: 40, timeout: 8000 });
  assert.equal((await state()).red, 2, 'KiKi starts without her lion'); await step(await state()); await kiki(1); await P.label('Back'); await P.label('Level 1, 0 of 5 stars'); await P.on('.game'); assert.equal((await state()).n, 2, 'the same game goes on');
  let wins = 0, games = 0;
  while (wins < 5 && games++ < 15) {
    let m; while (!(m = await state()).winner) { if (m.turn === 'r') await kiki(m.n); else await step(m); }
    if (m.winner === 'b') wins++; assert.equal((await J()).stars[1] ?? 0, wins); await page.waitForSelector('.end,.lose', { timeout: 5000 });
    if (m.winner === 'b') { assert.equal(await page.locator('.cheer .stars .on').count(), wins); if (wins < 5) await P.label('Next round'); } else await P.label(m.winner === 'r' ? 'New game' : 'Play again');
  }
  assert.equal(wins, 5); assert.match(await P.text('h1'), /Level 1 finished!/); await P.label('Levels'); assert.equal(await page.locator('.stage:disabled').count(), 18); assert.match(await P.text('.title p'), /5 of 100/);
  // A lost game
  const lose = [[0, 0, 3], [3, 4, 1], [0, 1, 3], [3, 4, 2], [0, 0, 3], [3, 4, 3], [0, 1, 3], [3, 4, 4], [0, 0, 3], [3, 3, 4], [0, 1, 3]];
  await page.evaluate((moves) => { const d = JSON.parse(localStorage.getItem('animal-chess')); d.players[0].journey.stars[2] = 3; d.players[0].journey.game = { level: 2, board: 'little', head: false, two: false, moves }; localStorage.setItem('animal-chess', JSON.stringify(d)); }, lose);
  await page.addInitScript(() => { delete window.Worker; const real = Math.random; Math.random = () => real() * 0.01; }); // KiKi thinks in the page and notices everything, so she walks in
  await page.reload(); await P.on('.home'); await P.tap('.door.mid'); await P.label('Level 2, 3 of 5 stars'); await P.on('.lose'); const j = await J(); assert.equal(j.stars[2], 3); assert.equal(j.losses, 1);
  await P.label('Try again from here'); await P.on('.game'); assert.equal((await state()).winner, null); await P.label('Back'); await P.on('.levels');
  return `${games} games for 5 wins`;
};
let bad = 0;
// Seven at a time: with all at once the browser itself stalls. The long ones first
const todo = Object.entries(jobs).filter(([n]) => !only || n.includes(only)).sort(([a], [b]) => /lessons|weak|two players, big/.test(b) - /lessons|weak|two players, big/.test(a));
await Promise.all(Array.from({ length: 7 }, async () => { while (todo.length) { const [name, job] = todo.shift(); try { console.log('ok  ', name, '-', (await job()) ?? ''); } catch (e) { bad++; console.log('FAIL', name, '-', e.message.slice(0, 700)); } } }));
if (errors.length) { bad++; console.log('Console:', [...new Set(errors)].join('\n')); }
await browser.close(); await chrome?.close(); server.close(); process.exitCode = bad ? 1 : 0;
