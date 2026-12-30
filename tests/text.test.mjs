import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const root = new URL('../', import.meta.url), read = (f) => fs.readFileSync(new URL(f, root), 'utf8');
const js = ['js/', 'js/screens/'].flatMap((d) => fs.readdirSync(new URL(d, root)).filter((f) => /\.m?js$/.test(f)).map((f) => [d + f, read(d + f)]));
test('every line used on a screen has a Chinese and an English text', () => {
  const ui = { ...JSON.parse(read('content/ui-text.json')), ...JSON.parse(read('content/extra-text.json')).text };
  const used = js.flatMap(([, s]) => [...s.matchAll(/(?<![\w.])t\('([^']+)'/g)].map((m) => m[1])); assert.ok(used.length > 30);
  assert.deepEqual(used.filter((k) => !ui[k]), []);
});
test('no Chinese text inside the code', () => { for (const [f, s] of js) assert.doesNotMatch(s.replace(/\/\/.*$/gm, '').replace(/\/\^\[.*?\]\//g, ''), /[\u3400-\u9fff]/, f); });
test('every picture that the content names is there', () => { const g = JSON.parse(read('content/game.json')); for (const p of [...g.animals.map((a) => a.picture), ...Object.values(g.boards).map((b) => b.picture)]) assert.ok(fs.existsSync(new URL('art/' + p, root)), p); });
test('only relative addresses, and nothing is sent anywhere', () => { for (const [f, s] of [...js, ['index.html', read('index.html')], ['style.css', read('style.css')]]) assert.doesNotMatch(s, /https?:\/\/|["'(]\/[a-z]/, f); });
