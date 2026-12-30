// Opens the app, takes the internet away, opens and plays it again, and then publishes a "new version". In WebKit and Chromium
import { webkit, chromium } from 'playwright'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { serve } from './serve.mjs';
const home = fileURLToPath(new URL('..', import.meta.url)); let bad = 0;
await Promise.all([webkit, chromium].map(async (type) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'animal-chess-')); let server;
  try {
    for (const f of ['index.html', 'style.css', 'manifest.json', 'sw.js', 'version.json', 'js', 'art', 'icons', 'fonts', 'content']) fs.cpSync(path.join(home, f), path.join(root, f), { recursive: true });
    server = await serve(0, { root }); const port = server.address().port, stop = async () => { server.closeAllConnections(); await new Promise((ok) => server.close(ok)); };
    const browser = await type.launch(), context = await browser.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true }), errors = []; let page;
    const open = async () => { await page?.close(); page = await context.newPage(); page.setDefaultTimeout(10000); page.on('pageerror', (e) => errors.push(e.message)); await page.goto(`http://127.0.0.1:${port}/`); await page.waitForSelector('.screen'); };
    const label = (l) => page.getByRole('button', { name: l, exact: true }).first().tap(), names = () => page.evaluate(() => caches.keys());
    // Asks again and again: waitForFunction does not wait for the answer of an async function in every browser
    const stored = async (v) => { for (let i = 0; i < 60; i++) { if (await page.evaluate(async (v) => { const r = await navigator.serviceWorker.getRegistration(), w = r?.waiting ?? r?.active; return !!w?.scriptURL.endsWith('v=' + v) && (!!r.waiting || w.state === 'activated'); }, v)) return; await page.waitForTimeout(250); } throw new Error('not stored: ' + v); };
    const version = JSON.parse(fs.readFileSync(path.join(root, 'version.json'))).version;
    await open(); await label('儲存'); await stored(version); assert.deepEqual(await names(), ['animal-chess-' + version]);
    await stop(); await open(); await page.waitForSelector('.home'); // no internet from here
    await page.locator('.door').last().tap(); await label('開始'); await page.waitForSelector('.game'); await page.locator('.cell').nth(16).tap(); await page.locator('.cell').nth(11).tap();
    const count = () => page.evaluate(() => JSON.parse(localStorage.getItem('animal-chess')).players[0].game.moves.length);
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('animal-chess')).players[0].game.moves.length === 2);
    // Every stored file opens, also the pictures and the whole font for names
    const files = [...fs.readFileSync(path.join(root, 'sw.js'), 'utf8').match(/FILES = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
    assert.deepEqual(await page.evaluate((all) => Promise.all(all.map(async (f) => ((await fetch(f).catch(() => ({}))).ok ? null : f))).then((r) => r.filter(Boolean)), files), []);
    await open(); assert.equal(await count(), 2);
    // A new version: it waits during a game, and comes with the next opening. The game is still there
    fs.writeFileSync(path.join(root, 'version.json'), '{ "version": "99.0.0" }'); fs.appendFileSync(path.join(root, 'style.css'), '\n:root{--new:1}');
    server = await serve(port, { root }); const isNew = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--new'));
    await open(); await page.locator('.door').last().tap(); await page.waitForSelector('.game'); await stored('99.0.0');
    assert.equal(await isNew(), ''); assert.ok(await page.locator('.game').count());
    await open(); await page.waitForFunction(() => getComputedStyle(document.documentElement).getPropertyValue('--new') && document.querySelector('.home'));
    assert.deepEqual(await names(), ['animal-chess-99.0.0']); assert.equal(await count(), 2); assert.deepEqual(errors, []);
    await browser.close(); console.log('ok  ', type.name());
  } catch (e) { bad++; console.log('FAIL', type.name(), '-', e.message.slice(0, 600)); }
  server?.closeAllConnections(); server?.close(); fs.rmSync(root, { recursive: true, force: true });
}));
process.exit(bad ? 1 : 0);
