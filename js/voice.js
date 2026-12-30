// Read aloud, with the voices of the device
import { data } from './store.js';
import { plain } from './i18n.js';
const synth = globalThis.speechSynthesis;
const LANGS = { zh: 'zh-TW', en: 'en-US' };
const voiceFor = (lang) => synth?.getVoices().find((v) => v.lang.replace('_', '-') === LANGS[lang]);
// Speaker buttons are hidden while there is no voice for the language
export const showSpeakers = () => document.documentElement.classList.toggle('no-voice', !voiceFor(data.lang));
export function initVoice() {
  if (!synth) return showSpeakers();
  synth.addEventListener?.('voiceschanged', showSpeakers);
  // iOS allows speech only after a tap
  addEventListener('pointerup', () => { if (!synth.speaking) synth.speak(new SpeechSynthesisUtterance('')); showSpeakers(); }, { once: true });
}
export const hush = () => synth?.cancel();
export function say(text, asked = false) {
  hush();
  const voice = voiceFor(data.lang);
  if (!voice || !text || (!asked && !data.voice)) return;
  const u = new SpeechSynthesisUtterance(plain(text));
  Object.assign(u, { voice, lang: LANGS[data.lang], rate: 0.9 }); synth.speak(u);
}
