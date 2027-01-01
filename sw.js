// Keeps the whole app on the device. The page starts this file as sw.js?v=(the number in version.json), so a new number
// is a new worker with its own store. It waits until the app is opened again: see js/offline.js
const VERSION = new URL(location).searchParams.get('v'), NAME = 'animal-chess-' + VERSION;
// Everything except the two largest icons, which only the installer needs. A test compares this list with the folders
const FILES = [
  './', 'index.html', 'style.css', 'manifest.json', 'icons/favicon-32.png', 'icons/icon-192.png', 'icons/apple-touch-icon.png', 'js/kiki-worker.js',
  'js/app.js', 'js/board.js', 'js/coach.js', 'js/i18n.js', 'js/journey.js', 'js/kiki.mjs', 'js/lessons.js', 'js/match.js', 'js/offline.js', 'js/router.js',
  'js/rules.mjs', 'js/sound.js', 'js/store.js', 'js/think.js', 'js/ui.js', 'js/voice.js', 'js/screens/animals.js', 'js/screens/bye.js',
  'js/screens/game.js', 'js/screens/gate.js', 'js/screens/home.js', 'js/screens/lessons.js', 'js/screens/levels.js', 'js/screens/players.js', 'js/screens/results.js',
  'js/screens/settings.js', 'js/screens/setup.js', 'content/messages.mjs', 'content/coach.json', 'content/extra-text.json', 'content/game.json',
  'content/lessons.json', 'content/ui-text.json', 'fonts/fonts.css', 'fonts/andika-400.woff2', 'fonts/andika-700.woff2', 'fonts/baloo2-500.woff2',
  'fonts/baloo2-600.woff2', 'fonts/baloo2-700.woff2', 'fonts/baloo2-800.woff2', 'fonts/huninn-full.woff2', 'fonts/huninn-small.woff2',
  'art/bg_home.webp', 'art/bg_table.webp', 'art/board.webp', 'art/cat.webp', 'art/dog.webp', 'art/elephant.webp', 'art/jump.webp', 'art/kiki.webp',
  'art/leopard.webp', 'art/lion.webp', 'art/mini.webp', 'art/near.webp', 'art/rat.webp', 'art/tiger.webp', 'art/trap.webp', 'art/walk.webp',
  'art/wolf.webp',
];
addEventListener('install', (e) => e.waitUntil((async () => {
  // Just after publishing, old and new files can be mixed. Then this fails, and the next opening tries again
  const now = await (await fetch('./version.json', { cache: 'no-store' })).json();
  if (now.version !== VERSION) throw new Error('Not the version that was asked for');
  await (await caches.open(NAME)).addAll(FILES.map((f) => new Request(f, { cache: 'no-cache' })));
})()));
addEventListener('activate', (e) => e.waitUntil((async () => {
  // Other pages of this address have stores too: only ours are removed
  for (const k of await caches.keys()) if (k.startsWith('animal-chess-') && k !== NAME) await caches.delete(k);
  await clients.claim();
})()));
addEventListener('message', (e) => { if (e.data === 'start') skipWaiting(); });
addEventListener('fetch', (e) => {
  const { request } = e, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin || url.pathname.endsWith('/version.json')) return;
  e.respondWith((async () => (await (await caches.open(NAME)).match(request.mode === 'navigate' ? './' : request, { ignoreSearch: true })) ?? fetch(request))());
});
