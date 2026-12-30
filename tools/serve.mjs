// A small web server for local use: npm start, then open http://localhost:8080
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const home = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const TYPES = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', json: 'application/json', css: 'text/css', webp: 'image/webp', png: 'image/png', woff2: 'font/woff2' };
// offline: false leaves out sw.js, so that a change shows at once while you work
export const serve = (port, { root = home, offline = true } = {}) => new Promise((ok) => { const s = http.createServer((q, r) => {
  const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!f.startsWith(root) || !fs.existsSync(f) || (!offline && f.endsWith('sw.js'))) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[f.split('.').pop()] ?? 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(r);
}).listen(port, '127.0.0.1', () => ok(s)); });
if (process.argv[1] === fileURLToPath(import.meta.url)) { await serve(8080, { offline: false }); console.log('http://localhost:8080'); }
