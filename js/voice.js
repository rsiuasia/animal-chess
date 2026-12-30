// Read aloud, with the voices of the device
import { data } from './store.js';
import { plain } from './i18n.js';
const synth = globalThis.speechSynthesis;
const LANGS = { zh: 'zh-TW', en: 'en-US' };
// Only voices that work on the device itself, so that nothing is sent away. An iPad also lists funny voices
// (robots, bells, whispers), often before the normal ones: the normal ones have "com.apple.voice" in their address
const NORMAL = /com\.apple\.voice\./, BETTER = /premium|enhanced/, FUNNY = /com\.apple\.(eloquence|speech\.synthesis)/;
export function bestVoice(voices, lang) {
  const good = (v) => (NORMAL.test(v.voiceURI) ? (BETTER.test(v.voiceURI) ? 4 : 3) : v.default ? 2 : FUNNY.test(v.voiceURI) ? 0 : 1);
  return voices.filter((v) => v.lang.replace('_', '-') === LANGS[lang] && v.localService !== false).sort((a, b) => good(b) - good(a))[0];
}
const voiceFor = (lang) => synth && bestVoice(synth.getVoices(), lang);
// Speaker buttons are hidden while there is no voice for the language
export const showSpeakers = () => document.documentElement.classList.toggle('no-voice', !voiceFor(data.lang));
export function initVoice() {
  if (!synth) return showSpeakers();
  synth.addEventListener?.('voiceschanged', showSpeakers);
  // iOS allows speech only after a tap
  addEventListener('pointerup', () => { if (!synth.speaking) synth.speak(new SpeechSynthesisUtterance('')); showSpeakers(); }, { once: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); });
}
export const hush = () => synth?.cancel();
let now; // kept, or some browsers stop in the middle of the sentence
export function say(text, asked = false) {
  hush();
  const voice = voiceFor(data.lang);
  if (!voice || !text || (!asked && !data.voice)) return;
  now = new SpeechSynthesisUtterance(plain(text));
  Object.assign(now, { voice, lang: LANGS[data.lang], rate: 0.9 }); synth.speak(now);
}
