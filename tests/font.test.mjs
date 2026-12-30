import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import fontverter from 'fontverter';
import { contentChars } from '../tools/content-chars.mjs';
// Reads the character map (cmap formats 4 and 12) of a font
async function covered(file) {
  const f = Buffer.from(await fontverter.convert(fs.readFileSync(new URL('../fonts/' + file, import.meta.url)), 'sfnt')), out = new Set();
  let cmap = 0; for (let i = 0; i < f.readUInt16BE(4); i++) if (f.toString('latin1', 12 + i * 16, 16 + i * 16) === 'cmap') cmap = f.readUInt32BE(20 + i * 16);
  for (let i = 0; i < f.readUInt16BE(cmap + 2); i++) {
    const t = cmap + f.readUInt32BE(cmap + 8 + i * 8), format = f.readUInt16BE(t);
    if (format === 12) for (let g = 0; g < f.readUInt32BE(t + 12); g++) { const a = f.readUInt32BE(t + 16 + g * 12), b = f.readUInt32BE(t + 20 + g * 12); for (let c = a; c <= b; c++) out.add(c); }
    if (format === 4) { const n = f.readUInt16BE(t + 6) / 2; for (let s = 0; s < n; s++) { const end = f.readUInt16BE(t + 14 + s * 2), start = f.readUInt16BE(t + 16 + n * 2 + s * 2), delta = f.readUInt16BE(t + 16 + n * 4 + s * 2), at = t + 16 + n * 6 + s * 2, range = f.readUInt16BE(at);
      for (let c = start; c <= end && c < 0xffff; c++) { const g = range ? f.readUInt16BE(at + range + (c - start) * 2) : c; if (range ? g : (g + delta) & 0xffff) out.add(c); } } }
  }
  return out;
}
test('the small Huninn file has every character in content/', async () => {
  const have = await covered('huninn-small.woff2');
  const missing = [...contentChars()].filter((ch) => !have.has(ch.codePointAt(0)));
  assert.deepEqual(missing, [], 'run "npm run font"');
});
