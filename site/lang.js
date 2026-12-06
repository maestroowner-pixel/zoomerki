// Язык сайта: ?lang= → сохранённый выбор (общий с игрой) → язык браузера → English
(function () {
  const LANGS = ['en', 'ru', 'ko'];
  const KEY = 'zoomerki-lang';
  const q = new URLSearchParams(location.search).get('lang');
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) { /* приватный режим */ }
  const nav = (navigator.language || 'en').toLowerCase();
  const guess = /^(ru|uk|be|kk)/.test(nav) ? 'ru' : nav.startsWith('ko') ? 'ko' : 'en';
  const pick = (l) => (LANGS.includes(l) ? l : null);
  set(pick(q) || pick(saved) || guess, false);

  function set(l, remember) {
    document.documentElement.dataset.lang = l;
    document.documentElement.lang = l;
    document.querySelectorAll('[data-title-' + l + ']').forEach((el) => (document.title = el.getAttribute('data-title-' + l)));
    document.querySelectorAll('img[data-shot]').forEach((img) => (img.src = 'img/' + l + '-' + img.dataset.shot + '.jpg'));
    document.querySelectorAll('.langs button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.set === l)));
    if (remember) try { localStorage.setItem(KEY, l); } catch (e) { /* ок */ }
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.langs button');
    if (b) set(b.dataset.set, true);
  });
  // картинки и кнопки появляются в разметке после скрипта — повторим, когда страница готова
  document.addEventListener('DOMContentLoaded', () => set(document.documentElement.dataset.lang, false));
})();

// список частей в шапке закрывается кликом мимо или Esc
document.addEventListener('click', (e) => document.querySelectorAll('details.parts[open]').forEach((d) => !d.contains(e.target) && d.removeAttribute('open')));
document.addEventListener('keydown', (e) => e.key === 'Escape' && document.querySelectorAll('details.parts[open]').forEach((d) => d.removeAttribute('open')));
