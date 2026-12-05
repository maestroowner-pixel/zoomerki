// Строит текстуру из пиксельной карты: каждая строка — ряд пикселей,
// символ — ключ палитры, '.' или ' ' — прозрачный.
// Опции:
//   outline — цвет автоконтура (null — без контура)
//   bevel   — автообъём: светлый верхний край, тёмный нижний/правый
//   shadow  — мягкая тень со сдвигом на 1 пиксель вниз-вправо
export function makePixelTexture(scene, key, rows, palette, { scale = 3, outline = 0x14101f, bevel = false, shadow = false } = {}) {
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  const grid = rows.map((r) => r.padEnd(w, '.').split(''));
  const filled = (x, y) => y >= 0 && y < h && x >= 0 && x < w && grid[y][x] !== '.' && grid[y][x] !== ' ';
  const solid = (x, y) => filled(x, y) || (outline !== null && (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)));
  const pad = shadow ? 1 : 0;

  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  const put = (x, y, color, alpha = 1) => {
    g.fillStyle(color, alpha);
    g.fillRect((x + 1) * scale, (y + 1) * scale, scale, scale);
  };

  if (shadow) {
    for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) if (solid(x, y) && !solid(x + 1, y + 1)) put(x + 1, y + 1, 0x000000, 0.28);
  }
  for (let y = -1; y <= h; y++) {
    for (let x = -1; x <= w; x++) {
      if (filled(x, y)) {
        let color = palette[grid[y][x]];
        if (color === undefined) throw new Error(`${key}: нет цвета для '${grid[y][x]}'`);
        if (bevel) {
          if (!filled(x, y - 1)) color = shade(color, 1.22);
          else if (!filled(x, y + 1) || !filled(x + 1, y)) color = shade(color, 0.78);
        }
        put(x, y, color);
      } else if (solid(x, y)) {
        put(x, y, outline);
      }
    }
  }
  g.generateTexture(key, (w + 2 + pad) * scale, (h + 2 + pad) * scale);
  g.destroy();
}

export function shade(color, k) {
  const r = Math.min(255, Math.round(((color >> 16) & 255) * k));
  const g = Math.min(255, Math.round(((color >> 8) & 255) * k));
  const b = Math.min(255, Math.round((color & 255) * k));
  return (r << 16) | (g << 8) | b;
}

// Накладывает оверлей (аксессуар) поверх строк: не-'.' символы заменяют исходные
export function overlay(rows, over) {
  return rows.map((r, y) => {
    const o = over[y];
    if (!o) return r;
    const a = r.split('');
    for (let x = 0; x < o.length; x++) if (o[x] !== '.' && o[x] !== ' ') a[x] = o[x];
    return a.join('');
  });
}

export const mirrorRows = (rows, w = 16) => rows.map((r) => r.padEnd(w, '.').split('').reverse().join(''));
