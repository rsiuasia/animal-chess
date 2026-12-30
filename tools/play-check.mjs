// Uses the app the way a child does, in WebKit with real taps: first start, whole games, moves that are not allowed, undo, passcode, settings.
import { webkit } from 'playwright'; import assert from 'node:assert/strict'; import { serve } from './serve.mjs';
const server = await serve(0), url = `http://127.0.0.1:${server.address().port}/`, browser = await webkit.launch(), errors = [];
async function open([width, height]) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: true }), page = await context.newPage();
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && errors.push(m.text())); page.on('pageerror', (e) => errors.push(e.message)); page.on('response', (r) => r.status() >= 400 && errors.push('missing ' + r.url()));
  await page.goto(url); await page.waitForSelector('.screen');
  const P = {
    page, tap: (s) => page.locator(s).first().tap(), text: (s) => page.locator(s).first().evaluate((e) => e.textContent.replace(/\u200b/g, '')),
    label: (l) => page.getByRole('button', { name: l, exact: true }).first().tap(), sq: (c, y, cols = 5) => page.locator('.cell').nth(y * cols + c).tap(),
    save: () => page.evaluate(() => JSON.parse(localStorage.getItem('animal-chess'))), me: async () => { const d = await P.save(); return d.players.find((p) => p.id === d.current); }, on: (s) => page.waitForSelector(s, { timeout: 8000 }),
    // The state of the game, worked out from the save
    match: () => page.evaluate(async () => { const m = await import('./js/match.js'), i = await import('./js/i18n.js'), d = JSON.parse(localStorage.getItem('animal-chess')), x = m.openMatch(i.game.boards, d.players.find((p) => p.id === d.current).game);
      return { turn: x.now.turn, winner: x.winner, how: x.how, n: x.moves.length, cols: x.board.cols, ps: x.now.ps, moves: x.R.allMoves(x.now.turn, x.now.ps).map(({ p, m }) => ({ c: p.c, y: p.y, r: p.r, to: [m.c, m.y], take: !!m.take })) }; }),
  };
  return P;
}
const only = process.argv[2]; // part of a name: runs just those
const jobs = {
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
// Whole games with taps. clever: takes a win when there is one. weak: walks up and down, so that KiKi wins
const whole = (name, size, { two = false, big = false, head = false, clever = true, want }) => { jobs[name] = async () => {
  const P = await open(size); await P.label('儲存'); await P.tap('.lang'); await P.tap('.door:last-child');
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
let bad = 0;
await Promise.all(Object.entries(jobs).filter(([n]) => !only || n.includes(only)).map(async ([name, job]) => { try { console.log('ok  ', name, '-', (await job()) ?? ''); } catch (e) { bad++; console.log('FAIL', name, '-', e.message.slice(0, 700)); } }));
if (errors.length) { bad++; console.log('Console:', [...new Set(errors)].join('\n')); }
await browser.close(); server.close(); process.exitCode = bad ? 1 : 0;
