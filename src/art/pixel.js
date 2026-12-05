// Строит текстуру из пиксельной карты: каждая строка — ряд пикселей,
// символ — ключ палитры, '.' или ' ' — прозрачный. Контур дорисовывается автоматически.
export function makePixelTexture(scene, key, rows, palette, { scale = 3, outline = 0x14101f } = {}) {
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  const grid = rows.map((r) => r.padEnd(w, '.').split(''));
  const filled = (x, y) => y >= 0 && y < h && x >= 0 && x < w && grid[y][x] !== '.' && grid[y][x] !== ' ';

  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  for (let y = -1; y <= h; y++) {
    for (let x = -1; x <= w; x++) {
      let color;
      if (filled(x, y)) {
        color = palette[grid[y][x]];
        if (color === undefined) throw new Error(`${key}: нет цвета для '${grid[y][x]}'`);
      } else if (outline !== null && (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1))) {
        color = outline;
      }
      if (color !== undefined) {
        g.fillStyle(color);
        g.fillRect((x + 1) * scale, (y + 1) * scale, scale, scale);
      }
    }
  }
  g.generateTexture(key, (w + 2) * scale, (h + 2) * scale);
  g.destroy();
}

export function shade(color, k) {
  const r = Math.min(255, Math.round(((color >> 16) & 255) * k));
  const g = Math.min(255, Math.round(((color >> 8) & 255) * k));
  const b = Math.min(255, Math.round((color & 255) * k));
  return (r << 16) | (g << 8) | b;
}
