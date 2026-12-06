// Стикеры Telegram «Zoomerki»: пиксель-арт трёх частей + подписи на сленге игр.
// node scripts/stickers.mjs [ru|en|clean] → docs/telegram/stickers[-en|-clean]/NN-id.png (512×512, прозрачный фон, белая обводка) + stickers.json (эмодзи)
// ru — подписи на русском (набор «Zoomerki»), en — на английском, clean — без подписей (картинка крупнее и по центру)
// Арт берётся прямо из проектов: ../ZoomerkiSkate (герои сбоку, доска), ../ZoomerkiBed (кровать, лёжа, кореши в пижамах).
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire('/Users/pc/ZoomerkiBed/package.json');
const sharp = require('sharp');
import { HERO, ACCESSORIES, ITEMS, PALETTE } from '../../ZoomerkiSkate/src/art/sprites.js';
import { overlay, shade } from '../../ZoomerkiSkate/src/art/pixel.js';
import { BOARD, BOARD_PAL, HEROES, heroPalette, heroFrames } from '../../ZoomerkiSkate/src/art/skate.js';
import { BED, BED_PAL, LYING, LYING_PAL, FACES, pajamaRows, EXTRA_ITEMS } from '../../ZoomerkiBed/src/art/bed.js';

const MODE = process.argv[2] || 'ru';
const OUT = new URL(`../docs/telegram/stickers${MODE === 'ru' ? '' : '-' + MODE}/`, import.meta.url).pathname;
// английские подписи (сленг зумеров)
const EN = {
  vibe: 'VIBE!', cringe: 'CRINGE', baza: 'BASED', imba: 'OP', lol: 'LOL', 'five-min': '5 MORE\nMINUTES', 'not-getting-up': 'NOT GETTING\nUP', mom: "OK MOM,\nI'M UP!",
  'holding-on': 'HOLDING ON', ollie: 'OLLIE!', slam: 'BAIL', energos: 'ENERGY', snooze: 'SNOOZE', 'voice-call': 'WHO CALLS\nWITH VOICE?!', viral: 'WENT\nVIRAL',
  shawa: 'KEBAB\nARMOR', party: 'PARTY!', 'back-in-my-day': 'BACK IN\nMY DAY…', deadline: 'DEADLINE WAS\nYESTERDAY', noodles: 'NOODLES\nHEAL', 'no-signal': 'NO SIGNAL.\nPANIC', love: 'LOVE', bubble: 'NO CAP',
};
const hex = (n) => '#' + n.toString(16).padStart(6, '0');

// пиксельная карта → SVG-прямоугольники с тёмным контуром
function pix(rows, pal, px, ox, oy, outline = 0x14101f) {
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  const at = (x, y) => (y >= 0 && y < h && x >= 0 && x < w ? rows[y][x] ?? '.' : '.');
  const filled = (x, y) => !['.', ' '].includes(at(x, y));
  let out = '';
  for (let y = -1; y <= h; y++)
    for (let x = -1; x <= w; x++) {
      let c = null;
      if (filled(x, y)) c = pal[at(x, y)];
      else if (outline !== null && (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1))) c = outline;
      if (c != null) out += `<rect x="${ox + x * px}" y="${oy + y * px}" width="${px + 0.5}" height="${px + 0.5}" fill="${hex(c)}"/>`;
    }
  return { svg: out, w: (w + 2) * px, h: (h + 2) * px };
}
// нарисовать по центру точки (cx, cy) с поворотом
function place(rows, pal, px, cx, cy, rot = 0, outline) {
  const probe = pix(rows, pal, px, 0, 0, outline);
  const ox = cx - probe.w / 2 + px;
  const oy = cy - probe.h / 2 + px;
  return `<g transform="rotate(${rot} ${cx} ${cy})">${pix(rows, pal, px, ox, oy, outline).svg}</g>`;
}

// герои стоя (части героя первой части) — Пинки в наушниках, Минти в кепке
function standing(id, pose = 'idle') {
  const h = HEROES[id];
  const head = (variant = {}, up = false) => {
    let r = HERO.head.map((row, i) => variant[i] ?? row);
    r = overlay(r, ACCESSORIES[h.accessory.type]);
    return up ? overlay(r, HERO.armsUp) : r;
  };
  if (pose === 'cheer') return [...head(HERO.cheer, true), ...HERO.torso.up, ...HERO.legs.idle];
  if (pose === 'hurt') return [...head(HERO.hurt, true), ...HERO.torso.up, ...HERO.legs.idle];
  if (pose === 'blink') return [...head(HERO.blink), ...HERO.torso.neutral, ...HERO.legs.idle];
  return [...head(), ...HERO.torso.neutral, ...HERO.legs.idle];
}
const hp = (id) => heroPalette(HEROES[id]);
const lying = (face) => (face ? LYING.map((r, i) => FACES[face][i] ?? r) : LYING);
const ITEM = { ...ITEMS, ...EXTRA_ITEMS };
const item = (id, px, cx, cy, rot = 0) => place(ITEM[id], PALETTE, px * 1.12, cx, cy, rot);
// кровать с героем сверху (как в игре: голова на подушке)
function bed(id, face, px, cx, cy, rot) {
  const hair = id === 'pinky' ? 0xff5fb8 : 0x3ddc84;
  const blanket = id === 'pinky' ? 0x3ddc84 : 0xff5fb8;
  const b = pix(BED, BED_PAL(blanket), px, 0, 0);
  const bx = cx - b.w / 2 + px;
  const by = cy - b.h / 2 + px;
  return `<g transform="rotate(${rot} ${cx} ${cy})">${pix(BED, BED_PAL(blanket), px, bx, by).svg}${pix(lying(face), LYING_PAL(hair), px, bx + 4 * px, by + 1.6 * px, null).svg}</g>`;
}
function skater(id, pose, px, cx, cy, rot = 0, boardRot = 0) {
  const fr = heroFrames(HEROES[id])[pose];
  const hero = pix(fr, hp(id), px, 0, 0);
  const hx = cx - hero.w / 2 + px;
  const hy = cy - hero.h / 2 - 3 * px;
  const bx = cx - 11 * px;
  const by = hy + 25 * px - 1.2 * px;
  return `<g transform="rotate(${rot} ${cx} ${cy})">${pix(fr, hp(id), px, hx, hy).svg}<g transform="rotate(${boardRot} ${cx} ${by + 2 * px})">${pix(BOARD, BOARD_PAL(HEROES[id].deck), px, bx, by).svg}</g></g>`;
}
// пиксельное сердечко
const HEART = ['.rr...rr.', 'rRRr.rRRr', 'rRRRrRRRr', 'rRRRRRRRr', '.rRRRRRr.', '..rRRRr..', '...rRr...', '....r....'];
const heart = (px, cx, cy, rot = 0) => place(HEART, { r: 0xc81e4a, R: 0xff3b6b }, px, cx, cy, rot);
// корона и медаль для стикеров-титулов, слёзы ручьём
const CROWN = ['y..y..y', 'yy.yy.yy', 'yyyyyyyy', 'yryybyyr', 'yyyyyyyy'].map((r) => r.padEnd(8, '.'));
const crown = (px, cx, cy, rot = 0) => place(CROWN, { y: 0xffe600, r: 0xff3b6b, b: 0x2de2ff }, px, cx, cy, rot);
const MEDAL = ['bb...bb', '.bb.bb.', '..bbb..', '.yyyyy.', 'yyywyyy', 'yywwwyy', 'yyywyyy', '.yyyyy.'];
const medal = (px, cx, cy, rot = 0) => place(MEDAL, { b: 0x3a6fd8, y: 0xffc23b, w: 0xffffff }, px, cx, cy, rot);
const tears = (x1, x2, y, len) => [x1, x2].map((x) => `<rect x="${x}" y="${y}" width="12" height="${len}" rx="6" fill="#6fd3ff" stroke="#14101f" stroke-width="4"/><circle cx="${x + 6}" cy="${y + len + 8}" r="11" fill="#6fd3ff" stroke="#14101f" stroke-width="4"/>`).join('');
const sparkle = (x, y, s, c) => `<g fill="${c}"><rect x="${x - s / 2}" y="${y - s * 2}" width="${s}" height="${s * 4}"/><rect x="${x - s * 2}" y="${y - s / 2}" width="${s * 4}" height="${s}"/></g>`;

// подпись: белые буквы с толстой тёмной обводкой; длинные — в две строки и мельче
function caption(text, color = '#ffffff', y = 452) {
  const lines = text.split('\n');
  const size = Math.min(84, Math.floor(450 / (0.74 * Math.max(...lines.map((l) => l.length)))));
  const lh = size * 1.02;
  const y0 = y - (lines.length - 1) * lh;
  return lines
    .map((l, i) => `<text x="256" y="${y0 + i * lh}" text-anchor="middle" font-family="Arial Black, Helvetica Neue, Arial" font-weight="900" font-size="${size}" fill="${color}" stroke="#14101f" stroke-width="${size * 0.2}" stroke-linejoin="round" paint-order="stroke">${l}</text>`)
    .join('');
}

// [id, эмодзи, арт, подпись, цвет подписи]
const S = [
  ['vibe', '😎', standing('pinky', 'cheer') && place(standing('pinky', 'cheer'), hp('pinky'), 11, 256, 195) + sparkle(110, 90, 12, '#ffe600') + sparkle(410, 120, 10, '#2de2ff'), 'ВАЙБ!', '#7dffb0'],
  ['cringe', '😬', place(standing('pinky', 'hurt'), hp('pinky'), 11, 256, 195), 'КРИНЖ', '#ff5f6d'],
  ['baza', '👍', place(standing('mint'), hp('mint'), 11, 256, 195), 'БАЗА', '#ffe600'],
  ['imba', '🔥', place(standing('mint', 'cheer'), hp('mint'), 11, 256, 195) + sparkle(100, 110, 12, '#ff5fb8') + sparkle(420, 90, 12, '#ffe600'), 'ИМБА', '#ff9a1f'],
  ['lol', '😂', place(standing('pinky', 'blink'), hp('pinky'), 11, 256, 195), 'ЛОЛ', '#ffffff'],
  ['five-min', '😴', bed('pinky', 'blink', 8, 256, 200, -12), 'ЕЩЁ 5\nМИНУТОК', '#8ec5ff'],
  ['not-getting-up', '🛏', bed('mint', 'happy', 8, 256, 200, 10), 'НЕ ВСТАНУ', '#ff8fd0'],
  ['mom', '😱', bed('pinky', 'shock', 7, 220, 210, -8) + item('boomer', 8, 400, 150, 8), 'МАМ, ВСТАЮ!', '#ffffff'],
  ['holding-on', '😰', bed('mint', 'worried', 8, 256, 200, 16), 'ДЕРЖУСЬ', '#ffc23b'],
  ['ollie', '🛹', skater('pinky', 'air', 9, 256, 190, -10, -12) + `<rect x="70" y="300" width="70" height="8" rx="4" fill="#fff" opacity=".6"/><rect x="40" y="330" width="90" height="8" rx="4" fill="#fff" opacity=".45"/>`, 'ОЛЛИ!', '#2de2ff'],
  ['slam', '🤕', place(heroFrames(HEROES.mint).bail, hp('mint'), 9, 230, 200, -25) + place(BOARD, BOARD_PAL(HEROES.mint.deck), 8, 380, 300, 160), 'СЛЭМ', '#ff5f6d'],
  ['energos', '⚡', item('can', 17, 256, 195, -8) + sparkle(120, 110, 12, '#ffe600') + sparkle(400, 260, 10, '#7dffb0'), 'ЭНЕРГОС', '#7dffb0'],
  ['snooze', '⏰', item('alarm', 17, 256, 195, 10), 'ОТЛОЖИТЬ', '#ffffff'],
  ['voice-call', '📵', item('call', 17, 256, 195, -10), 'КТО ЗВОНИТ\nГОЛОСОМ?!', '#ff5f6d'],
  ['viral', '💡', item('ringlight', 16, 256, 195) + sparkle(110, 100, 12, '#ffe600') + sparkle(410, 110, 12, '#ffe600'), 'ЗАЛЕТЕЛ\nВ РЕКИ', '#ffe600'],
  ['shawa', '🌯', item('shawa', 17, 256, 195, -12), 'ЭТО\nБРОНЯ', '#ffc23b'],
  ['party', '🥳', place(pajamaRows(0), PALETTE, 8, 140, 210, -8) + place(pajamaRows(1), PALETTE, 8, 256, 190) + place(pajamaRows(2), PALETTE, 8, 372, 210, 8), 'ГО ТУСА!', '#ff5fb8'],
  ['back-in-my-day', '👴', item('boomer', 17, 256, 195), 'А ВОТ В НАШЕ\nВРЕМЯ…', '#ffffff'],
  ['deadline', '📅', item('deadline', 17, 256, 195, 8), 'ДЕДЛАЙН\nВЧЕРА', '#ff5f6d'],
  ['noodles', '🍜', item('noodles', 17, 256, 195), 'ЛАПША\nЛЕЧИТ', '#7dffb0'],
  ['no-signal', '📶', item('nosignal', 17, 256, 195), 'НЕТ СЕТИ.\nПАНИКА', '#8ec5ff'],
  ['love', '❤️', place(standing('pinky', 'cheer'), hp('pinky'), 9, 150, 215, -6) + place(standing('mint', 'cheer'), hp('mint'), 9, 362, 215, 6) + heart(11, 256, 95) + heart(5, 120, 70, -15) + heart(5, 395, 60, 15), 'LOVE', '#ff5fb8'],
  ['bubble', '🧋', item('bubble', 17, 256, 195, -6), 'ЭТО БАЗА', '#ffe600'],
];

// стикеры-титулы: только в наборах с подписями (ru, en)
const TITLES = [
  ['t-blanket-lord', '👑', bed('pinky', 'happy', 8, 256, 215, -10) + crown(11, 256, 62, -8), 'ЛОРД\nОДЕЯЛА', 'BLANKET\nLORD', '#ffe600'],
  ['t-grannies', '👵', item('grandma', 16, 256, 185) + `<g shape-rendering="geometricPrecision"><path d="M330 60 h130 a18 18 0 0 1 18 18 v44 a18 18 0 0 1 -18 18 h-80 l-26 22 l4 -22 h-28 a18 18 0 0 1 -18 -18 v-44 a18 18 0 0 1 18 -18z" fill="#fff" stroke="#14101f" stroke-width="5"/><text x="395" y="112" text-anchor="middle" font-family="Arial Black, Arial" font-size="38" fill="#14101f">?!</text></g>`, 'НАВЕРНОЕ,\nНАРКОМАН!', 'KIDS THESE\nDAYS…', '#ff8fd0'],
  ['t-tears', '😭', place(standing('pinky', 'hurt'), hp('pinky'), 11, 256, 195) + tears(214, 280, 122, 70), 'СЛЁЗЫ-\nСОПЛИ', 'CRYING\nRN', '#6fd3ff'],
  ['t-lying-legend', '🛌', bed('mint', 'blink', 8, 256, 200, 12) + sparkle(110, 90, 12, '#ffe600') + sparkle(410, 300, 12, '#ffe600') + medal(9, 400, 95, 10), 'ЛЕГЕНДА\nЛЕЖАНИЯ', 'LEGEND OF\nLYING DOWN', '#ffc23b'],
  ['t-boomer-intern', '📞', item('boomer', 15, 220, 190) + item('call', 11, 380, 150, 14), 'БУМЕР-\nСТАЖЁР', 'BOOMER\nINTERN', '#ffffff'],
  ['t-sigma', '🗿', place(standing('mint'), hp('mint'), 11, 256, 195) + `<rect x="200" y="98" width="112" height="22" fill="#14101f"/><rect x="206" y="102" width="40" height="14" fill="#2a2a3a"/><rect x="266" y="102" width="40" height="14" fill="#2a2a3a"/>` + medal(8, 400, 110, 8), 'СИГМА-\nЗУММЕР', 'SIGMA\nZOOMER', '#c8c0e8'],
  ['t-astronaut', '🚀', place(standing('pinky', 'cheer'), hp('pinky'), 10, 250, 200) + item('meteor', 9, 410, 90, 20) + item('spacefood', 9, 100, 120, -15), 'ЗУММЕР-\nКОСМОНАВТ', 'ZOOMER\nASTRONAUT', '#2de2ff'],
  ['t-vibe-master', '🎧', place(standing('pinky', 'cheer'), hp('pinky'), 11, 256, 195) + crown(8, 256, 40) + sparkle(110, 120, 12, '#7dffb0') + sparkle(405, 140, 12, '#ff5fb8'), 'ВАЙБ-\nМАСТЕР', 'VIBE\nMASTER', '#7dffb0'],
  ['t-millennial', '🥑', place(standing('mint', 'blink'), hp('mint'), 11, 230, 195) + item('coffee', 10, 395, 230, 10), 'МИЛЛЕНИАЛ НА\nМИНИМАЛКАХ', 'BUDGET\nMILLENNIAL', '#c8955a'],
  ['t-skate-god', '🛹', skater('mint', 'air', 9, 256, 205, 8, 10) + crown(9, 262, 52, 8) + sparkle(100, 110, 12, '#ffe600') + sparkle(415, 120, 12, '#ffe600'), 'СКЕЙТ-\nБОГ', 'SKATE\nGOD', '#ffe600'],
  ['t-bed-drifter', '🏎', bed('pinky', 'happy', 7, 280, 200, -32) + `<g opacity=".7"><rect x="40" y="250" width="110" height="9" rx="4" fill="#fff"/><rect x="70" y="285" width="90" height="9" rx="4" fill="#fff"/><rect x="30" y="320" width="120" height="9" rx="4" fill="#fff"/></g>`, 'КРОВАТЬ-\nДРИФТЕР', 'BED\nDRIFTER', '#ff9a1f'],
  ['t-pedestrian', '🚶', place(standing('pinky', 'blink'), hp('pinky'), 11, 220, 195) + place(BOARD, BOARD_PAL(HEROES.pinky.deck), 7, 390, 330, 180), 'ПЕШЕХОД', 'PEDESTRIAN', '#c8c0e8'],
  ['t-fyp-legend', '📈', item('ringlight', 13, 256, 190) + crown(9, 256, 52) + sparkle(110, 110, 12, '#ffe600') + sparkle(405, 110, 12, '#ffe600'), 'ЛЕГЕНДА\nРЕКОВ', 'FYP\nLEGEND', '#ffe600'],
];
if (MODE !== 'clean') for (const [id, emoji, art, ru, en, color] of TITLES) {
  // у титулов подпись в две строки — картинку чуть уменьшаем и поднимаем, чтобы буквы её не закрывали
  S.push([id, emoji, `<g transform="translate(256 172) scale(0.82) translate(-256 -205)">${art}</g>`, ru, color]);
  EN[id] = en;
}

// белая обводка стикера: силуэт расширяем размытием и порогом, кладём под картинку
async function withBorder(svg) {
  const img = await sharp(Buffer.from(svg)).png().toBuffer();
  // sharp применяет операции в своём порядке, поэтому размытие и порог — отдельными шагами
  const blurred = await sharp(img).extractChannel('alpha').blur(6).png().toBuffer();
  const alpha = await sharp(blurred).threshold(10).extractChannel(0).png().toBuffer();
  const white = await sharp({ create: { width: 512, height: 512, channels: 3, background: '#ffffff' } }).joinChannel(alpha).png().toBuffer();
  const shadowA = await sharp(await sharp(alpha).blur(4).png().toBuffer()).linear(0.35, 0).extractChannel(0).png().toBuffer();
  const shadow = await sharp({ create: { width: 512, height: 512, channels: 3, background: '#000000' } }).joinChannel(shadowA).png().toBuffer();
  return sharp({ create: { width: 512, height: 512, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: shadow, top: 4, left: 3 }, { input: white }, { input: img }])
    .png()
    .toBuffer();
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const meta = [];
for (const [i, [id, emoji, art, text, color]] of S.entries()) {
  const body = MODE === 'clean'
    ? `<g transform="translate(256 256) scale(1.3) translate(-256 -205)">${art}</g>` // без подписи — крупнее, по центру
    : `${art}<g shape-rendering="geometricPrecision">${caption(MODE === 'en' ? EN[id] : text, color)}</g>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512" shape-rendering="crispEdges">${body}</svg>`;
  const file = `${String(i + 1).padStart(2, '0')}-${id}.png`;
  fs.writeFileSync(OUT + file, await withBorder(svg));
  meta.push({ file, emoji });
}
fs.writeFileSync(OUT + 'stickers.json', JSON.stringify(meta, null, 1));
console.log(`ok: ${meta.length} стикеров → ${OUT}`);
