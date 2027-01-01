// Everything that is remembered, in one JSON object on this device. A copy of the last good save is kept beside it.
import { freshJourney } from './journey.js';
const KEY = 'animal-chess', COPY = 'animal-chess-copy', VERSION = 1;
const fresh = () => ({ version: VERSION, lang: 'zh', voice: true, sound: true, current: null, players: [] });
const freshPlayer = () => ({ lessons: [], progress: {}, game: null, level: 'easy', allLessons: false, setup: { two: false, board: 'little', head: false }, journey: freshJourney() });
export const MAX_PLAYERS = 6;

function read(key) {
  try { const d = JSON.parse(localStorage.getItem(key)); return d && d.version && Array.isArray(d.players) ? d : null; } catch { return null; }
}
// Adds what a newer version of the app needs, and never removes anything
const upgrade = (d) => ({ ...fresh(), ...d, players: d.players.map((p) => ({ ...freshPlayer(), ...p, journey: { ...freshJourney(), ...p.journey } })) });

export let data = fresh();
export function load() {
  data = upgrade(read(KEY) || read(COPY) || fresh());
  if (!player()) data.current = data.players[0]?.id ?? null;
  try { navigator.storage?.persist?.().catch(() => {}); } catch { /* not offered here */ }
}
export function save() {
  try {
    if (read(KEY)) localStorage.setItem(COPY, localStorage.getItem(KEY));
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch (e) { console.warn('Could not save', e); }
}
export const player = () => data.players.find((p) => p.id === data.current);
export function addPlayer(name, animal) {
  if (data.players.length >= MAX_PLAYERS) return;
  const id = 1 + Math.max(0, ...data.players.map((p) => p.id));
  // Without a name the player gets a free number, shown as "Player 1" in the language of the moment
  let number = 1; while (data.players.some((p) => !p.name && p.number === number)) number++;
  data.players.push({ id, name: name || null, number, animal, ...freshPlayer() });
  data.current = id; save();
}
export function deletePlayer() {
  data.players = data.players.filter((p) => p.id !== data.current);
  data.current = data.players[0]?.id ?? null; save();
  try { localStorage.setItem(COPY, localStorage.getItem(KEY)); } catch { /* full */ } // a deleted player does not stay in the copy
}
