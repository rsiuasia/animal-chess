import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { bestVoice } from '../js/voice.js';
const root = new URL('../', import.meta.url), read = (f) => fs.readFileSync(new URL(f, root), 'utf8');
const list = (dir, ok) => fs.readdirSync(new URL(dir, root)).filter((f) => ok.test(f)).map((f) => dir + f);
const code = [...list('js/', /js$/), ...list('js/screens/', /js$/), 'content/messages.mjs'];
test('sw.js stores every file of the app', () => {
  const have = [...read('sw.js').match(/FILES = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]).sort();
  const want = ['./', 'index.html', 'style.css', 'manifest.json', 'icons/favicon-32.png', 'icons/icon-192.png', 'icons/apple-touch-icon.png', ...code, ...list('content/', /json$/), ...list('fonts/', /woff2$|css$/), ...list('art/', /webp$/)].sort();
  assert.deepEqual(have, want);
});
test('index.html asks for all code at once', () => {
  const have = [...read('index.html').matchAll(/modulepreload" href="\.\/([^"]+)"/g)].map((m) => m[1]).sort();
  assert.deepEqual(have, code.filter((f) => !/app\.js|worker/.test(f)).sort());
});
test('reads with a normal voice of the device', () => {
  const v = (voiceURI, lang, o) => ({ voiceURI, lang, localService: true, default: false, ...o });
  const all = [v('com.apple.speech.synthesis.voice.Albert', 'en-US'), v('com.apple.eloquence.en-US.Flo', 'en-US'), v('com.apple.voice.compact.en-US.Samantha', 'en-US'), v('com.apple.voice.compact.zh-HK.Sinji', 'zh-HK'), v('com.apple.voice.compact.zh-TW.Meijia', 'zh-TW')];
  assert.match(bestVoice(all, 'en').voiceURI, /Samantha/); assert.match(bestVoice(all, 'zh').voiceURI, /Meijia/);
  assert.equal(bestVoice([v('Google', 'zh-TW', { localService: false }), all[3]], 'zh'), undefined); // never over the internet, never another Chinese
  assert.ok(bestVoice([v('x', 'zh_TW')], 'zh'));
});
