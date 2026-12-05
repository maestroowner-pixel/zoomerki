// Языки игры: ru (оригинал), en, ko (черновик — проверить у носителя).
// Язык: сохранённый выбор → язык устройства → английский.
import ru from './data/i18n/ru.json';
import en from './data/i18n/en.json';
import ko from './data/i18n/ko.json';
import slangRu from './data/slang.json';
import itemsRu from './data/items.json';
import levelsRu from './data/levels.json';
import heroesRu from './data/heroes.json';
import friendsRu from './data/friends.json';

export const LANGS = ['ru', 'en', 'ko'];
const KEY = 'zoomerki-lang';

function detect() {
  if (import.meta.env.VITE_LANG) return import.meta.env.VITE_LANG; // для скриншотов
  try {
    const saved = localStorage.getItem(KEY);
    if (LANGS.includes(saved)) return saved;
  } catch {
    /* нет доступа — определим по устройству */
  }
  const n = (navigator.language || 'en').toLowerCase();
  if (/^(ru|uk|be|kk)/.test(n)) return 'ru';
  if (n.startsWith('ko')) return 'ko';
  return 'en';
}

export const lang = detect();
try {
  document.documentElement.lang = lang;
} catch {
  /* ок */
}
const pack = { ru, en, ko }[lang];
const merge = (arr, map) => arr.map((x) => ({ ...x, ...(map?.[x.id] ?? {}) }));

export const slang = lang === 'ru' ? slangRu : pack.slang;
export const items = lang === 'ru' ? itemsRu : merge(itemsRu, pack.items);
export const levels = lang === 'ru' ? levelsRu : merge(levelsRu, pack.levels);
export const heroes = lang === 'ru' ? heroesRu : merge(heroesRu, pack.heroes);
export const friends = lang === 'ru' ? friendsRu : friendsRu.map((f, i) => ({ ...f, name: pack.friends?.[i] ?? f.name }));

// Строка интерфейса с подстановками: t('score', { n: 10 }) → «Очки: 10»
export function t(key, vars = {}) {
  let s = pack.ui?.[key] ?? ru.ui[key] ?? key;
  for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}

// Надписи на вывесках в фонах
export const sign = (key) => pack.signs?.[key] ?? ru.signs[key];

export const nextLang = () => LANGS[(LANGS.indexOf(lang) + 1) % LANGS.length];

export function setLang(l) {
  try {
    localStorage.setItem(KEY, l);
  } catch {
    /* ок */
  }
  window.location.reload(); // фоны с вывесками генерируются при загрузке — проще перезапустить
}
