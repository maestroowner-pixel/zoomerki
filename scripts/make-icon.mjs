// Рисует иконку и заставку из пиксель-арта игры (SVG → PNG через sharp).
// Запуск: npm run icons  (дальше @capacitor/assets раскладывает их по iOS-проекту)
import fs from 'node:fs';
import sharp from 'sharp';
import { HERO, ACCESSORIES, ITEMS, PALETTE } from '../src/art/sprites.js';

const hex = (n) => '#' + n.toString(16).padStart(6, '0');
const shade = (c, k) => {
  const ch = (s) => Math.min(255, Math.round(((c >> s) & 255) * k));
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
};

// Пиксельная карта → SVG-прямоугольники с автоконтуром
function pixelSvg(rows, pal, px, ox, oy, outline = 0x14101f) {
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  const at = (x, y) => (y >= 0 && y < h && x >= 0 && x < w ? rows[y][x] ?? '.' : '.');
  const filled = (x, y) => !['.', ' '].includes(at(x, y));
  let out = '';
  for (let y = -1; y <= h; y++) {
    for (let x = -1; x <= w; x++) {
      let color = null;
      if (filled(x, y)) color = pal[at(x, y)];
      else if (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)) color = outline;
      if (color !== null && color !== undefined) {
        out += `<rect x="${ox + x * px}" y="${oy + y * px}" width="${px + 0.5}" height="${px + 0.5}" fill="${hex(color)}"/>`;
      }
    }
  }
  return out;
}

// Пинки: голова + наушники + верх худи
const hair = 0xff5fb8;
const acc = 0x2de2ff;
const heroPal = {
  H: hair, h: shade(hair, 1.3), D: shade(hair, 0.7), K: 0xf3c9a5, k: 0xd9a882, w: 0xffffff, E: 0x1a1030,
  M: 0xc0566a, S: 0xf4f4f4, s: shade(0xf4f4f4, 0.78), T: 0xaaaaaa, A: acc, a: shade(acc, 0.7),
};
const head = HERO.head.map((r, y) => HERO.cheer[y] ?? r).map((r, y) => {
  const o = ACCESSORIES.headphones[y];
  if (!o) return r;
  return r.split('').map((c, x) => (o[x] && o[x] !== '.' ? o[x] : c)).join('');
});
const bust = [...head, ...HERO.torso.neutral.slice(0, 6)];

function iconSvg(size, { bg = true } = {}) {
  const px = size / 22; // голова ~16 пикселей в ширину из 22
  const heroW = 16 * px;
  const ox = (size - heroW) / 2;
  const oy = size * 0.13;
  const canPx = size / 40;
  const sparkle = (x, y, s, c) =>
    `<g fill="${c}"><rect x="${x - s / 2}" y="${y - s * 2}" width="${s}" height="${s * 4}"/><rect x="${x - s * 2}" y="${y - s / 2}" width="${s * 4}" height="${s}"/></g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ff5fb8"/><stop offset="0.55" stop-color="#7b2ff7"/><stop offset="1" stop-color="#1a1033"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.5" cy="0.45" r="0.5">
      <stop offset="0" stop-color="#39ff88" stop-opacity="0.55"/><stop offset="1" stop-color="#39ff88" stop-opacity="0"/>
    </radialGradient>
  </defs>
  ${bg ? `<rect width="${size}" height="${size}" fill="url(#bg)"/>` : ''}
  <circle cx="${size / 2}" cy="${size * 0.47}" r="${size * 0.42}" fill="url(#glow)"/>
  ${pixelSvg(bust, heroPal, px, ox, oy)}
  ${pixelSvg(ITEMS.can, PALETTE, canPx, size * 0.72, size * 0.6)}
  ${sparkle(size * 0.18, size * 0.2, size * 0.018, '#ffe600')}
  ${sparkle(size * 0.84, size * 0.16, size * 0.014, '#ffffff')}
  ${sparkle(size * 0.14, size * 0.78, size * 0.012, '#2de2ff')}
</svg>`;
}

function splashSvg(size) {
  const inner = size * 0.32;
  const off = (size - inner) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" fill="#1a1033"/>
  <g transform="translate(${off} ${off - size * 0.04})">${iconSvg(inner, { bg: false }).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>
  <text x="${size / 2}" y="${off + inner + size * 0.05}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-weight="900"
    font-size="${size * 0.055}" fill="#ff5fb8" stroke="#3ddc84" stroke-width="${size * 0.004}">ЗУММЕРКИ</text>
</svg>`;
}

fs.mkdirSync('assets', { recursive: true });
fs.writeFileSync('assets/icon.svg', iconSvg(1024));
await sharp(Buffer.from(iconSvg(1024))).flatten({ background: '#1a1033' }).png().toFile('assets/icon-only.png');
await sharp(Buffer.from(splashSvg(2732))).png().toFile('assets/splash.png');
await sharp(Buffer.from(splashSvg(2732))).png().toFile('assets/splash-dark.png');
// превью для README/сайта
await sharp(Buffer.from(iconSvg(1024))).resize(192).png().toFile('public/icon-192.png');
console.log('ok: assets/icon-only.png, assets/splash.png, assets/splash-dark.png, public/icon-192.png');
