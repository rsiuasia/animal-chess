import { h, screen, header } from '../ui.js';
import { t } from '../i18n.js';
import { go } from '../router.js';

const PASSCODE = '2027'; // the only place. It keeps children out; it is not real security
export function gate() {
  let typed = '';
  const dots = [0, 1, 2, 3].map(() => h('i')), note = h('p', { 'aria-live': 'polite' });
  const show = () => dots.forEach((d, i) => d.classList.toggle('on', i < typed.length));
  const type = (n) => {
    typed += n; note.textContent = ''; show();
    if (typed === PASSCODE) return go('settings');
    if (typed.length === PASSCODE.length) { typed = ''; show(); note.replaceChildren(...h('p', {}, t('That is not right. Try again.')).childNodes); }
  };
  return screen('gate', 'table', header(t('Ask a grown-up'), t('Type the passcode to open the settings'), 'home'),
    h('div', { class: 'card lock' }, h('div', { class: 'code' }, h('div', { class: 'dots', role: 'img', 'aria-label': t('Passcode') }, dots), note),
      h('div', { class: 'pad' }, [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => h('button', { type: 'button', onclick: () => type(n) }, String(n))),
        h('button', { type: 'button', class: 'clear', onclick: () => { typed = ''; note.textContent = ''; show(); } }, t('Clear')))));
}
