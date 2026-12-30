// Every character that the app can show from its own files.
import fs from 'node:fs';
const root = new URL('../', import.meta.url);
export function contentChars() {
  const files = fs.readdirSync(new URL('content/', root)).map((f) => 'content/' + f).concat('index.html', 'manifest.json');
  const chars = new Set();
  for (let i = 0x20; i < 0x7f; i++) chars.add(String.fromCharCode(i));
  for (const f of files) for (const ch of fs.readFileSync(new URL(f, root), 'utf8')) if (ch > '\u001f') chars.add(ch);
  return chars;
}
