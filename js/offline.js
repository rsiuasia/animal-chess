// Keeps the whole app on the device (see sw.js), so that it also opens without internet
const sw = globalThis.navigator?.serviceWorker;

// When a newer version is ready, change to it now, while the app opens. Never later: a game is not interrupted
export async function openNewest() {
  const waiting = sw?.controller && (await sw.getRegistration().catch(() => null))?.waiting;
  if (!waiting) return;
  await new Promise((ok) => {
    let late = false; const timer = setTimeout(() => { late = true; ok(); }, 2500);
    sw.addEventListener('controllerchange', () => { if (!late) { clearTimeout(timer); location.reload(); } }, { once: true });
    waiting.postMessage('start');
  });
}
// Stores this version, or gets a newer one ready for the next time
export async function keepOffline() {
  if (!sw) return;
  try {
    const { version } = await (await fetch('./version.json', { cache: 'no-store' })).json();
    await sw.register(`./sw.js?v=${version}`, { updateViaCache: 'none' });
  } catch { /* no internet: the stored app goes on */ }
}
