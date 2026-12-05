// Фоны уровней рисуются Canvas 2D: градиенты, вывески с текстом, неоновое свечение.
// Каждый уровень = 4 слоя: sky (весь экран), far и near (дома, параллакс), ground (дорога).
import Phaser from 'phaser';

export const FAR_H = 420;
export const NEAR_H = 280;
export const GROUND_H = 60;

const rnd = Phaser.Math.Between;
const frnd = Phaser.Math.FloatBetween;
const any = (arr) => arr[rnd(0, arr.length - 1)];
const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

function gradient(ctx, w, h, stops) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function stars(ctx, w, h, n, alpha = 0.8) {
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = `rgba(255,255,255,${frnd(0.2, alpha)})`;
    const s = Math.random() < 0.15 ? 3 : 2;
    ctx.fillRect(rnd(0, w), rnd(0, h), s, s);
  }
}

function glowCircle(ctx, x, y, r, color, blur = 30) {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function windows(ctx, x, y, w, h, { cw = 6, ch = 9, gx = 14, gy = 18, lit = 0.25, on = ['#ffd76b'], off = '#2a1a44' }) {
  for (let wy = y + 10; wy < y + h - ch - 6; wy += gy) {
    for (let wx = x + 7; wx < x + w - cw - 5; wx += gx) {
      ctx.fillStyle = Math.random() < lit ? any(on) : off;
      ctx.fillRect(wx, wy, cw, ch);
    }
  }
}

function sign(ctx, text, x, y, { bg, fg = '#ffffff', size = 14, glow = null, pad = 5 }) {
  ctx.save();
  ctx.font = `bold ${size}px ${FONT}`;
  const tw = ctx.measureText(text).width;
  if (bg) {
    ctx.fillStyle = bg;
    ctx.fillRect(x - tw / 2 - pad, y - size / 2 - pad, tw + pad * 2, size + pad * 2);
  }
  if (glow) {
    ctx.shadowColor = glow;
    ctx.shadowBlur = 14;
  }
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
  if (glow) ctx.fillText(text, x, y + 1); // двойной проход — ярче неон
  ctx.restore();
}

// Ставит вывески на крыши/фасады уже нарисованных зданий
function placeSigns(ctx, buildings, texts, style) {
  const pool = [...texts];
  buildings
    .filter((b) => b.w > 70)
    .sort(() => Math.random() - 0.5)
    .slice(0, pool.length)
    .forEach((b, i) => sign(ctx, pool[i], b.x + b.w / 2, b.top + 22, style));
}

// Ряд зданий по ширине текстуры (без выхода за край — чтобы тайлилось)
function row(w, minW, maxW, gapMin, gapMax, fn) {
  const out = [];
  let x = rnd(0, 10);
  while (x < w - minW) {
    const bw = Math.min(rnd(minW, maxW), w - x);
    out.push(fn(x, bw));
    x += bw + rnd(gapMin, gapMax);
  }
  return out;
}

// ---------- уровни ----------

const LEVELS = {
  kolkhoz: {
    sky(ctx, w, h) {
      gradient(ctx, w, h, [[0, '#4fa3e0'], [0.55, '#a8daf2'], [1, '#ffd08a']]);
      glowCircle(ctx, w * 0.22, h * 0.48, 42, '#fff1a8', 50);
      for (let i = 0; i < 6; i++) {
        const cx = rnd(0, w), cy = rnd(40, h * 0.38);
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        [[0, 0, 30], [26, 6, 22], [-26, 8, 20], [8, -12, 20]].forEach(([dx, dy, r]) => {
          ctx.beginPath();
          ctx.arc(cx + dx, cy + dy, r * 0.8, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    },
    far(ctx, w, h) {
      // лес
      ctx.fillStyle = '#3f7d3a';
      for (let x = -10; x < w + 10; x += rnd(10, 18)) {
        const th = rnd(30, 60);
        ctx.beginPath();
        ctx.moveTo(x - 12, h - 70);
        ctx.lineTo(x, h - 70 - th);
        ctx.lineTo(x + 12, h - 70);
        ctx.fill();
      }
      // холмы
      ctx.fillStyle = '#7cbf5a';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.ellipse((i / 3) * w, h, rnd(140, 200), rnd(70, 100), 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // водонапорная башня
      const tx = w * 0.72;
      ctx.strokeStyle = '#6b6b6b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(tx - 14, h - 40); ctx.lineTo(tx - 6, h - 150);
      ctx.moveTo(tx + 14, h - 40); ctx.lineTo(tx + 6, h - 150);
      ctx.stroke();
      ctx.fillStyle = '#8f8f8f';
      ctx.fillRect(tx - 18, h - 190, 36, 40);
      ctx.beginPath();
      ctx.moveTo(tx - 20, h - 190); ctx.lineTo(tx, h - 210); ctx.lineTo(tx + 20, h - 190);
      ctx.fill();
      // корова на холме
      const cx = w * 0.3, cy = h - 62;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx, cy, 26, 13);
      ctx.fillRect(cx + 24, cy - 5, 9, 9);
      ctx.fillStyle = '#222';
      ctx.fillRect(cx + 5, cy + 3, 6, 5);
      ctx.fillRect(cx + 15, cy + 1, 5, 4);
      [0, 6, 16, 22].forEach((lx) => ctx.fillRect(cx + lx + 1, cy + 13, 3, 7));
    },
    near(ctx, w, h) {
      const houses = row(w, 80, 115, 30, 60, (x, bw) => {
        const bh = rnd(62, 82);
        const top = h - 26 - bh;
        ctx.fillStyle = any(['#b5651d', '#5a7fb0', '#8fb05a', '#c9a227', '#9c5a8a']);
        ctx.fillRect(x, top, bw, bh + 26);
        // крыша
        ctx.fillStyle = any(['#7a2e2e', '#3d5e3a', '#4a4a6a']);
        ctx.beginPath();
        ctx.moveTo(x - 8, top); ctx.lineTo(x + bw / 2, top - rnd(36, 50)); ctx.lineTo(x + bw + 8, top);
        ctx.fill();
        // окна с наличниками
        const n = bw > 100 ? 2 : 1;
        for (let i = 0; i < n; i++) {
          const wx = x + (bw / (n + 1)) * (i + 1) - 10;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(wx - 4, top + 14, 28, 34);
          ctx.fillStyle = Math.random() < 0.5 ? '#ffe08a' : '#6fa8d8';
          ctx.fillRect(wx, top + 18, 20, 26);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(wx + 9, top + 18, 2, 26);
        }
        // тарелка
        if (Math.random() < 0.6) {
          ctx.fillStyle = '#dddddd';
          ctx.beginPath();
          ctx.arc(x + bw - 12, top + 10, 7, 0, Math.PI * 2);
          ctx.fill();
        }
        return { x, w: bw, top };
      });
      placeSigns(ctx, houses, ['СЕЛЬПО'], { bg: '#ffffff', fg: '#1f5fbf', size: 13 });
      // столбы и провода
      ctx.strokeStyle = '#5a3d22';
      ctx.lineWidth = 4;
      const poles = [];
      for (let x = 40; x < w; x += 160) {
        poles.push(x);
        ctx.beginPath();
        ctx.moveTo(x, h); ctx.lineTo(x, h - 210);
        ctx.moveTo(x - 14, h - 200); ctx.lineTo(x + 14, h - 200);
        ctx.stroke();
      }
      ctx.strokeStyle = '#222';
      ctx.lineWidth = 1;
      for (let i = 0; i < poles.length; i++) {
        const a = poles[i], b = poles[i + 1] ?? a + 160;
        [-12, 12].forEach((d) => {
          ctx.beginPath();
          ctx.moveTo(a + d, h - 200);
          ctx.quadraticCurveTo((a + b) / 2, h - 175, b + d, h - 200);
          ctx.stroke();
        });
      }
      // забор-штакетник
      ctx.fillStyle = '#d9c49a';
      ctx.fillRect(0, h - 22, w, 4);
      for (let x = 0; x < w; x += 9) {
        ctx.fillRect(x, h - 32, 6, 32);
      }
    },
    ground(ctx, w, h) {
      ctx.fillStyle = '#8b6a3e';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#5c9e4a';
      ctx.fillRect(0, 0, w, 7);
      ctx.fillStyle = '#4a8a3c';
      for (let x = 0; x < w; x += rnd(6, 14)) ctx.fillRect(x, 7, 2, rnd(2, 5));
      ctx.fillStyle = '#6f5230';
      ctx.fillRect(0, 22, w, 4);
      ctx.fillRect(0, 42, w, 4);
      ctx.fillStyle = 'rgba(111,160,192,0.85)';
      ctx.beginPath();
      ctx.ellipse(w * 0.62, 34, 34, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    },
  },

  raicentr: {
    sky(ctx, w, h) {
      gradient(ctx, w, h, [[0, '#2b2f63'], [0.6, '#a04f74'], [1, '#f39a5b']]);
      stars(ctx, w, h * 0.25, 18, 0.6);
      glowCircle(ctx, w * 0.76, h * 0.6, 34, '#ffcf7a', 40);
    },
    far(ctx, w, h) {
      row(w, 60, 120, 5, 20, (x, bw) => {
        const bh = rnd(120, 220);
        ctx.fillStyle = '#4b4a72';
        ctx.fillRect(x, h - bh, bw, bh);
      });
      // труба котельной с дымом
      const px = w * 0.15;
      for (let y = h - 330, i = 0; y < h; y += 22, i++) {
        ctx.fillStyle = i % 2 ? '#e8e8e8' : '#c44444';
        ctx.fillRect(px, y, 16, 22);
      }
      ctx.fillStyle = 'rgba(200,200,210,0.45)';
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(px + 8 + i * 14, h - 340 - i * 10, 12 + i * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    near(ctx, w, h) {
      const blocks = row(w, 120, 170, 18, 40, (x, bw) => {
        const bh = rnd(150, 200);
        const top = h - bh;
        ctx.fillStyle = any(['#a5a9b4', '#c2b8a3', '#b3a5a0']);
        ctx.fillRect(x, top, bw, bh);
        // панельные швы
        ctx.fillStyle = 'rgba(0,0,0,0.12)';
        for (let y = top + 30; y < h; y += 30) ctx.fillRect(x, y, bw, 2);
        windows(ctx, x, top + 4, bw, bh - 30, { cw: 12, ch: 14, gx: 24, gy: 30, lit: 0.35, on: ['#ffd76b', '#ffb85c'], off: '#3a3f55' });
        // балконы
        ctx.fillStyle = '#8a8f99';
        for (let y = top + 30; y < h - 40; y += 30) {
          if (Math.random() < 0.5) ctx.fillRect(x + rnd(4, bw - 34), y - 2, 28, 8);
        }
        // антенна
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 20, top); ctx.lineTo(x + 20, top - 18);
        ctx.moveTo(x + 12, top - 14); ctx.lineTo(x + 28, top - 14);
        ctx.stroke();
        return { x, w: bw, top };
      });
      // вывески на первых этажах
      const shops = [['ПРОДУКТЫ 24', '#1f5fbf', '#ffffff'], ['ШАУРМА', '#ffd400', '#c41e1e'], ['ДК', '#7a2e2e', '#ffe08a']];
      blocks.slice(0, shops.length).forEach((b, i) => {
        const [t, bg, fg] = shops[i];
        sign(ctx, t, b.x + b.w / 2, h - 18, { bg, fg, size: 13 });
      });
    },
    ground(ctx, w, h) {
      ctx.fillStyle = '#4a4a55';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#8a8a95';
      ctx.fillRect(0, 0, w, 7);
      ctx.strokeStyle = '#2f2f38';
      ctx.lineWidth = 1;
      for (let i = 0; i < 8; i++) {
        let x = rnd(0, w), y = rnd(12, h - 8);
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let k = 0; k < 4; k++) ctx.lineTo((x += rnd(4, 12)), (y += rnd(-5, 5)));
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(160,79,116,0.5)';
      ctx.beginPath();
      ctx.ellipse(w * 0.3, 36, 40, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    },
  },

  city: {
    sky(ctx, w, h) {
      gradient(ctx, w, h, [[0, '#0d0624'], [1, '#8a2b6b']]);
      stars(ctx, w, h * 0.55, 70);
      glowCircle(ctx, w * 0.78, h * 0.13, 26, '#fff3c4', 25);
      ctx.fillStyle = '#100828';
      ctx.beginPath();
      ctx.arc(w * 0.78 - 12, h * 0.13 - 6, 22, 0, Math.PI * 2);
      ctx.fill();
    },
    far(ctx, w, h) {
      row(w, 46, 96, 0, 6, (x, bw) => {
        ctx.fillStyle = '#2a1747';
        ctx.fillRect(x, h - rnd(160, 360), bw, h);
      });
    },
    near(ctx, w, h) {
      const bs = row(w, 50, 100, 0, 8, (x, bw) => {
        const bh = rnd(100, 250);
        ctx.fillStyle = '#170c2b';
        ctx.fillRect(x, h - bh, bw, bh);
        windows(ctx, x, h - bh, bw, bh, { lit: 0.3, on: ['#ffd76b', '#ffd76b', '#ff5fb8', '#5ff3ff'] });
        return { x, w: bw, top: h - bh };
      });
      placeSigns(ctx, bs, ['КОФЕ ₽400', 'САМОКАТЫ'], { bg: '#2b1a10', fg: '#ffe08a', size: 12 });
    },
    ground(ctx, w, h) {
      ctx.fillStyle = '#3a3150';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#5c4f78';
      ctx.fillRect(0, 0, w, 6);
      ctx.fillStyle = '#2c2440';
      for (let x = 0; x < w; x += 48) ctx.fillRect(x, 6, 3, h);
    },
  },

  megapolis: {
    sky(ctx, w, h) {
      gradient(ctx, w, h, [[0, '#05010f'], [0.55, '#2a0a4a'], [1, '#ff3fa4']]);
      stars(ctx, w, h * 0.3, 15, 0.5);
      // прожекторы
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      [[0.25, -0.35], [0.7, 0.3]].forEach(([fx, tilt]) => {
        const g = ctx.createLinearGradient(0, h, 0, 0);
        g.addColorStop(0, 'rgba(45,226,255,0.35)');
        g.addColorStop(1, 'rgba(45,226,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(w * fx - 6, h);
        ctx.lineTo(w * fx + tilt * h - 50, 0);
        ctx.lineTo(w * fx + tilt * h + 50, 0);
        ctx.lineTo(w * fx + 6, h);
        ctx.fill();
      });
      ctx.restore();
    },
    far(ctx, w, h) {
      row(w, 40, 80, 2, 10, (x, bw) => {
        const bh = rnd(250, 400);
        ctx.fillStyle = '#1b1440';
        ctx.fillRect(x, h - bh, bw, bh);
        ctx.fillStyle = 'rgba(45,226,255,0.22)';
        for (let sx = x + 6; sx < x + bw - 4; sx += 10) ctx.fillRect(sx, h - bh + 6, 3, bh);
        if (Math.random() < 0.4) {
          ctx.fillStyle = '#1b1440';
          ctx.fillRect(x + bw / 2 - 2, h - bh - 30, 4, 30);
        }
      });
      // телебашня
      const tx = w * 0.82;
      ctx.fillStyle = '#241a52';
      ctx.beginPath();
      ctx.moveTo(tx - 16, h); ctx.lineTo(tx - 3, h - 400); ctx.lineTo(tx + 3, h - 400); ctx.lineTo(tx + 16, h);
      ctx.fill();
      ctx.fillRect(tx - 10, h - 300, 20, 16);
      glowCircle(ctx, tx, h - 404, 4, '#ff2a2a', 16);
    },
    near(ctx, w, h) {
      const bs = row(w, 60, 110, 4, 14, (x, bw) => {
        const bh = rnd(180, 275);
        const top = h - bh;
        ctx.fillStyle = '#0e0a22';
        ctx.fillRect(x, top, bw, bh);
        windows(ctx, x, top, bw, bh, { cw: 5, ch: 7, gx: 10, gy: 13, lit: 0.4, on: ['#2de2ff', '#ff3fa4', '#b18cff'], off: '#1a1238' });
        ctx.save();
        const neon = any(['#ff3fa4', '#2de2ff']);
        ctx.strokeStyle = neon;
        ctx.shadowColor = neon;
        ctx.shadowBlur = 12;
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, top + 1, bw - 2, bh);
        ctx.restore();
        return { x, w: bw, top };
      });
      const signs = ['ВАЙБ', 'ИМБА', 'БАЗА', '24/7'];
      bs.filter((b) => b.w > 70)
        .slice(0, signs.length)
        .forEach((b, i) => {
          const c = i % 2 ? '#2de2ff' : '#ff3fa4';
          sign(ctx, signs[i], b.x + b.w / 2, b.top + 30 + rnd(0, 40), { bg: 'rgba(10,5,25,0.85)', fg: c, glow: c, size: 18 });
        });
    },
    ground(ctx, w, h) {
      ctx.fillStyle = '#140b26';
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.shadowColor = '#2de2ff';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#2de2ff';
      ctx.fillRect(0, 0, w, 3);
      ctx.shadowColor = '#ff3fa4';
      ctx.fillStyle = '#ff3fa4';
      for (let x = 10; x < w; x += 60) ctx.fillRect(x, 32, 30, 3);
      ctx.restore();
    },
  },
};

function canvasTexture(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, w, h);
  draw(tex.getContext(), w, h);
  tex.refresh();
}

export function buildBackgrounds(scene) {
  const { width: W, height: H } = scene.scale;
  for (const [id, L] of Object.entries(LEVELS)) {
    canvasTexture(scene, `bg-${id}-sky`, W, H, L.sky);
    canvasTexture(scene, `bg-${id}-far`, W, FAR_H, L.far);
    canvasTexture(scene, `bg-${id}-near`, W, NEAR_H, L.near);
    canvasTexture(scene, `bg-${id}-ground`, W, GROUND_H, L.ground);
  }
}
