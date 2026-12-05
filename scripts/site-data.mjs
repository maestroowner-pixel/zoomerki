// Данные Вайбпедии для сайта — прямо из игры: node scripts/site-data.mjs → site/data/vibepedia.json
import fs from 'fs';

const root = new URL('..', import.meta.url).pathname;
const read = (p) => JSON.parse(fs.readFileSync(root + p, 'utf8'));
const items = read('src/data/items.json');
const levelsRu = read('src/data/levels.json');
const packs = { ru: {}, en: read('src/data/i18n/en.json'), ko: read('src/data/i18n/ko.json') };

const out = {
  levels: Object.fromEntries(
    levelsRu.map((l) => [l.id, { ru: l.name, en: packs.en.levels[l.id].name, ko: packs.ko.levels[l.id].name }]),
  ),
  items: items.map((it) => ({
    id: it.id,
    sprite: it.sprite,
    kind: it.kind,
    effect: it.effect ?? (it.kind === 'can' ? 'boost' : it.kind === 'friend' ? 'friend' : null),
    points: it.points ?? null,
    levels: it.levels ?? null,
    name: { ru: it.name, en: packs.en.items[it.id].name, ko: packs.ko.items[it.id].name },
    desc: { ru: it.desc, en: packs.en.items[it.id].desc, ko: packs.ko.items[it.id].desc },
  })),
};

const missing = out.items.filter((i) => ['ru', 'en', 'ko'].some((l) => !i.name[l] || !i.desc[l]));
if (missing.length) throw new Error('Нет перевода: ' + missing.map((i) => i.id).join(', '));
fs.mkdirSync(root + 'site/data', { recursive: true });
fs.writeFileSync(root + 'site/data/vibepedia.json', JSON.stringify(out));
console.log('vibepedia.json:', out.items.length, 'items');
