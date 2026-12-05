// Фоны уровней рисуются Canvas 2D: градиенты, вывески с текстом, неоновое свечение.
// Каждый уровень = 4 слоя: sky (весь экран), far и near (дома, параллакс), ground (дорога).
import Phaser from 'phaser';
import { sign as S } from '../i18n.js';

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
      placeSigns(ctx, houses, [S('selpo')], { bg: '#ffffff', fg: '#1f5fbf', size: 13 });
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
      const shops = [[S('shop24'), '#1f5fbf', '#ffffff'], [S('shawarma'), '#ffd400', '#c41e1e'], [S('dk'), '#7a2e2e', '#ffe08a']];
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
      placeSigns(ctx, bs, [S('coffee'), S('scooters')], { bg: '#2b1a10', fg: '#ffe08a', size: 12 });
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
      const signs = [S('vibe'), S('imba'), S('baza'), '24/7'];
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

  metro: {
    sky(ctx, w, h) {
      gradient(ctx, w, h, [[0, '#15141c'], [1, '#3a3540']]);
      // свод тоннеля
      ctx.fillStyle = '#2a2632';
      ctx.beginPath();
      ctx.ellipse(w / 2, 0, w * 0.75, h * 0.32, 0, 0, Math.PI);
      ctx.fill();
      for (let x = 40; x < w; x += 100) glowCircle(ctx, x, h * 0.12, 8, '#fff6d0', 30);
    },
    far(ctx, w, h) {
      ctx.fillStyle = '#c9c2b0';
      ctx.fillRect(0, h - 270, w, 270);
      ctx.strokeStyle = 'rgba(0,0,0,0.12)';
      ctx.lineWidth = 1;
      for (let y = h - 270; y < h; y += 16) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }
      for (let x = 0; x < w; x += 24) {
        ctx.beginPath(); ctx.moveTo(x, h - 270); ctx.lineTo(x, h); ctx.stroke();
      }
      // мозаичная полоса и название станции
      ctx.fillStyle = '#8a2b2b';
      ctx.fillRect(0, h - 250, w, 10);
      sign(ctx, S('station'), w / 2, h - 205, { bg: '#1f2a5a', fg: '#ffffff', size: 17, pad: 7 });
      glowCircle(ctx, w / 2 - 120, h - 205, 14, '#d62828', 10);
      sign(ctx, S('metroM'), w / 2 - 120, h - 205, { fg: '#ffffff', size: 16 });
    },
    near(ctx, w, h) {
      // вагоны поезда
      for (let x = 0; x < w; x += 250) {
        const cw = Math.min(240, w - x);
        ctx.fillStyle = '#2b5fae';
        ctx.fillRect(x, h - 150, cw, 130);
        ctx.fillStyle = '#e8e8e8';
        ctx.fillRect(x, h - 70, cw, 8);
        for (let wx = x + 12; wx < x + cw - 40; wx += 56) {
          ctx.fillStyle = '#ffe9a8';
          ctx.fillRect(wx, h - 135, 42, 50);
          // пассажиры
          ctx.fillStyle = 'rgba(30,20,40,0.75)';
          for (let k = 0; k < 2; k++) {
            if (Math.random() < 0.8) {
              ctx.beginPath();
              ctx.arc(wx + 10 + k * 20, h - 108, 7, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillRect(wx + 3 + k * 20, h - 100, 14, 15);
            }
          }
        }
        ctx.fillStyle = '#9aa3b0';
        ctx.fillRect(x + cw / 2 - 14, h - 140, 28, 118);
        ctx.fillStyle = '#1b1b22';
        ctx.fillRect(x + cw / 2 - 1, h - 140, 2, 118);
      }
      sign(ctx, S('exit'), w * 0.7, 30, { bg: '#1f2a5a', fg: '#ffffff', size: 13 });
    },
    ground(ctx, w, h) {
      ctx.fillStyle = '#6b6670';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffd400';
      ctx.fillRect(0, 6, w, 8);
      ctx.fillStyle = '#8a8590';
      for (let x = 0; x < w; x += 40) ctx.fillRect(x, 20, 2, h);
    },
  },

  festival: {
    sky(ctx, w, h) {
      gradient(ctx, w, h, [[0, '#0a0520'], [1, '#3a1060']]);
      stars(ctx, w, h * 0.4, 40, 0.6);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const colors = ['255,63,164', '45,226,255', '255,230,0', '57,255,136'];
      for (let i = 0; i < 6; i++) {
        const fx = w * (0.2 + i * 0.12);
        const tx = fx + rnd(-200, 200);
        const g = ctx.createLinearGradient(0, h, 0, 0);
        g.addColorStop(0, `rgba(${colors[i % 4]},0.35)`);
        g.addColorStop(1, `rgba(${colors[i % 4]},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(fx - 4, h * 0.8);
        ctx.lineTo(tx - 40, 0);
        ctx.lineTo(tx + 40, 0);
        ctx.lineTo(fx + 4, h * 0.8);
        ctx.fill();
      }
      ctx.restore();
    },
    far(ctx, w, h) {
      // сцена: фермы, экран, колонки
      const sx = w * 0.15, sw = w * 0.7, top = h - 330;
      ctx.strokeStyle = '#8a8a95';
      ctx.lineWidth = 3;
      ctx.strokeRect(sx, top, sw, 330);
      for (let y = top; y < h; y += 24) {
        ctx.beginPath(); ctx.moveTo(sx, y); ctx.lineTo(sx + 12, y + 12); ctx.lineTo(sx, y + 24); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(sx + sw, y); ctx.lineTo(sx + sw - 12, y + 12); ctx.lineTo(sx + sw, y + 24); ctx.stroke();
      }
      ctx.fillStyle = '#0d0a1a';
      ctx.fillRect(sx + 40, top + 40, sw - 80, 120);
      sign(ctx, S('fest'), w / 2, top + 100, { fg: '#ff3fa4', glow: '#ff3fa4', size: 34 });
      ctx.fillStyle = '#111';
      [sx + 6, sx + sw - 46].forEach((x) => ctx.fillRect(x, h - 160, 40, 160));
      for (let x = sx + 20; x < sx + sw; x += 30) glowCircle(ctx, x, top + 8, 4, any(['#ff3fa4', '#2de2ff', '#ffe600']), 12);
    },
    near(ctx, w, h) {
      // толпа с поднятыми руками и телефонами
      for (let x = -10; x < w + 10; x += rnd(14, 22)) {
        const y = h - rnd(40, 70);
        ctx.fillStyle = '#120a20';
        ctx.beginPath();
        ctx.arc(x, y, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(x - 13, y + 8, 26, h - y);
        if (Math.random() < 0.35) {
          ctx.fillRect(x + 6, y - 34, 4, 30);
          if (Math.random() < 0.5) glowCircle(ctx, x + 8, y - 38, 3, '#ffffff', 10);
        }
      }
      // флажки
      for (let x = 60; x < w; x += 150) {
        ctx.fillStyle = '#333';
        ctx.fillRect(x, h - 170, 3, 120);
        ctx.fillStyle = any(['#ff3fa4', '#2de2ff', '#ffe600', '#39ff88']);
        ctx.beginPath();
        ctx.moveTo(x + 3, h - 170); ctx.lineTo(x + 33, h - 160); ctx.lineTo(x + 3, h - 150);
        ctx.fill();
      }
    },
    ground(ctx, w, h) {
      ctx.fillStyle = '#2f5a2a';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#5a4a30';
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.ellipse(rnd(0, w), rnd(15, h - 10), rnd(20, 40), 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = Math.random() < 0.7 ? '#d62828' : '#ffffff';
        ctx.fillRect(rnd(0, w), rnd(10, h - 10), 6, 8);
      }
    },
  },

  bali: {
    sky(ctx, w, h) {
      gradient(ctx, w, h, [[0, '#3ec6e0'], [0.6, '#ffd6a5'], [1, '#ff8fab']]);
      glowCircle(ctx, w * 0.35, h * 0.62, 50, '#ffe08a', 60);
      ctx.strokeStyle = '#3a2a3a';
      ctx.lineWidth = 2;
      for (let i = 0; i < 5; i++) {
        const bx = rnd(40, w - 40), by = rnd(60, h * 0.35);
        ctx.beginPath();
        ctx.moveTo(bx - 8, by); ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
        ctx.quadraticCurveTo(bx + 4, by - 5, bx + 8, by);
        ctx.stroke();
      }
    },
    far(ctx, w, h) {
      // вулкан
      ctx.fillStyle = '#6b5f8a';
      ctx.beginPath();
      ctx.moveTo(w * 0.05, h - 130); ctx.lineTo(w * 0.28, h - 290); ctx.lineTo(w * 0.36, h - 290); ctx.lineTo(w * 0.62, h - 130);
      ctx.fill();
      // океан
      const g = ctx.createLinearGradient(0, h - 140, 0, h);
      g.addColorStop(0, '#1e90b8');
      g.addColorStop(1, '#55c2d6');
      ctx.fillStyle = g;
      ctx.fillRect(0, h - 140, w, 140);
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 14; i++) {
        const x = rnd(0, w), y = rnd(h - 130, h - 10);
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + rnd(10, 26), y); ctx.stroke();
      }
    },
    near(ctx, w, h) {
      const palm = (x, height, lean) => {
        ctx.strokeStyle = '#7a4a1f';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(x, h);
        ctx.quadraticCurveTo(x + lean * 0.3, h - height / 2, x + lean, h - height);
        ctx.stroke();
        ctx.strokeStyle = '#2f9e44';
        ctx.lineWidth = 6;
        const tx = x + lean, ty = h - height;
        for (const [dx, dy] of [[-50, 20], [50, 20], [-36, -14], [36, -14], [0, -30], [-60, 40], [60, 40]]) {
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.quadraticCurveTo(tx + dx * 0.5, ty + dy - 20, tx + dx, ty + dy);
          ctx.stroke();
        }
        ctx.fillStyle = '#7a4a1f';
        ctx.beginPath(); ctx.arc(tx - 4, ty + 6, 5, 0, Math.PI * 2); ctx.arc(tx + 5, ty + 8, 5, 0, Math.PI * 2); ctx.fill();
      };
      palm(50, 230, 30);
      palm(w - 70, 250, -36);
      palm(w * 0.62, 180, 20);
      // бунгало-коворкинг
      const bx = w * 0.18, bw = 130;
      ctx.fillStyle = '#c69a5a';
      ctx.fillRect(bx, h - 90, bw, 90);
      ctx.fillStyle = '#e0c070';
      ctx.beginPath();
      ctx.moveTo(bx - 20, h - 90); ctx.lineTo(bx + bw / 2, h - 150); ctx.lineTo(bx + bw + 20, h - 90);
      ctx.fill();
      ctx.fillStyle = '#5a3a1a';
      ctx.fillRect(bx + 20, h - 70, 30, 40);
      sign(ctx, S('cowork'), bx + bw / 2, h - 105, { bg: '#ffffff', fg: '#1e90b8', size: 12 });
      // доска для сёрфа
      ctx.fillStyle = '#ff5fb8';
      ctx.beginPath();
      ctx.ellipse(w * 0.48, h - 50, 10, 50, 0.15, 0, Math.PI * 2);
      ctx.fill();
    },
    ground(ctx, w, h) {
      ctx.fillStyle = '#f1d6a0';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.fillRect(0, 0, w, 4);
      ctx.fillStyle = '#d9b97a';
      for (let i = 0; i < 60; i++) ctx.fillRect(rnd(0, w), rnd(8, h), 2, 2);
      ctx.fillStyle = '#ffb4c8';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath(); ctx.arc(rnd(0, w), rnd(20, h - 10), 4, 0, Math.PI); ctx.fill();
      }
    },
  },

  metaverse: {
    sky(ctx, w, h) {
      gradient(ctx, w, h, [[0, '#120030'], [0.6, '#6a1b9a'], [1, '#ff6ec7']]);
      stars(ctx, w, h * 0.4, 50);
      // полосатое солнце
      const cx = w / 2, cy = h * 0.62, r = 110;
      const g = ctx.createLinearGradient(0, cy - r, 0, cy + r);
      g.addColorStop(0, '#ffe600');
      g.addColorStop(1, '#ff3fa4');
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = g;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.restore();
      ctx.fillStyle = '#b8338f';
      for (let i = 0, y = cy + 10; y < cy + r; i++, y += 14 + i) ctx.fillRect(cx - r, y, r * 2, 3 + i);
    },
    far(ctx, w, h) {
      ctx.save();
      ctx.strokeStyle = '#2de2ff';
      ctx.shadowColor = '#2de2ff';
      ctx.shadowBlur = 8;
      ctx.fillStyle = '#1a0033';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, h);
      let x = 0;
      while (x < w) {
        x += rnd(40, 90);
        ctx.lineTo(x - rnd(15, 35), h - rnd(80, 220));
        ctx.lineTo(Math.min(x, w), h - rnd(10, 40));
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    },
    near(ctx, w, h) {
      // античные колонны и парящие кубы
      for (const cx of [40, w - 60]) {
        ctx.fillStyle = '#f3d9ff';
        ctx.fillRect(cx, h - 170, 28, 170);
        ctx.fillRect(cx - 8, h - 180, 44, 12);
        ctx.fillStyle = '#d4a8f0';
        for (let k = 4; k < 28; k += 7) ctx.fillRect(cx + k, h - 168, 2, 168);
      }
      ctx.save();
      ctx.lineWidth = 2;
      for (let i = 0; i < 7; i++) {
        const s = rnd(16, 34), x = rnd(80, w - 100), y = rnd(20, h - 120);
        const c = any(['#ff3fa4', '#2de2ff', '#ffe600']);
        ctx.strokeStyle = c;
        ctx.shadowColor = c;
        ctx.shadowBlur = 10;
        ctx.strokeRect(x, y, s, s);
        ctx.strokeRect(x + s / 3, y - s / 3, s, s);
        [[0, 0], [s, 0], [0, s], [s, s]].forEach(([dx, dy]) => {
          ctx.beginPath(); ctx.moveTo(x + dx, y + dy); ctx.lineTo(x + dx + s / 3, y + dy - s / 3); ctx.stroke();
        });
      }
      ctx.restore();
      sign(ctx, S('loading'), w / 2, h - 30, { bg: 'rgba(18,0,48,0.85)', fg: '#2de2ff', glow: '#2de2ff', size: 14 });
    },
    ground(ctx, w, h) {
      ctx.fillStyle = '#14002a';
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.strokeStyle = '#ff3fa4';
      ctx.shadowColor = '#ff3fa4';
      ctx.shadowBlur = 6;
      ctx.lineWidth = 2;
      for (let y = 2, k = 4; y < h; y += k, k += 3) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }
      for (let x = -w; x < w * 2; x += 40) {
        ctx.beginPath(); ctx.moveTo(w / 2 + (x - w / 2) * 0.35, 0); ctx.lineTo(x, h); ctx.stroke();
      }
      ctx.restore();
    },
  },

  mars: {
    sky(ctx, w, h) {
      gradient(ctx, w, h, [[0, '#1a0806'], [0.5, '#7a3018'], [1, '#e07a3e']]);
      stars(ctx, w, h * 0.35, 40, 0.5);
      glowCircle(ctx, w * 0.2, h * 0.12, 10, '#d8c8b8', 10);
      glowCircle(ctx, w * 0.32, h * 0.2, 6, '#bfae9c', 8);
      // Земля — маленькая голубая точка
      glowCircle(ctx, w * 0.8, h * 0.08, 5, '#5fb8ff', 18);
      sign(ctx, S('earth'), w * 0.8, h * 0.08 + 16, { fg: 'rgba(255,255,255,0.6)', size: 10 });
    },
    far(ctx, w, h) {
      ctx.fillStyle = '#7a2e1a';
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 30) ctx.lineTo(x, h - 80 - Math.abs(Math.sin(x / 70)) * rnd(60, 150));
      ctx.lineTo(w, h);
      ctx.fill();
      ctx.fillStyle = '#5e2214';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath(); ctx.ellipse(rnd(0, w), h - rnd(10, 60), rnd(14, 30), 5, 0, 0, Math.PI * 2); ctx.fill();
      }
    },
    near(ctx, w, h) {
      // купола колонии
      const dome = (cx, r) => {
        ctx.fillStyle = '#3a2a3a';
        ctx.fillRect(cx - r * 0.5, h - r * 0.45, r * 0.3, r * 0.45);
        ctx.fillRect(cx + r * 0.15, h - r * 0.6, r * 0.25, r * 0.6);
        windows(ctx, cx + r * 0.15, h - r * 0.6, r * 0.25, r * 0.6, { cw: 4, ch: 5, gx: 8, gy: 10, lit: 0.6, on: ['#ffe08a'], off: '#2a1a2a' });
        ctx.fillStyle = 'rgba(191,233,255,0.28)';
        ctx.strokeStyle = 'rgba(220,245,255,0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, h, r, Math.PI, 0);
        ctx.fill();
        ctx.stroke();
      };
      dome(w * 0.2, 90);
      dome(w * 0.62, 70);
      // переход между куполами
      ctx.fillStyle = '#c0c0c8';
      ctx.fillRect(w * 0.2 + 88, h - 22, w * 0.42 - 160, 14);
      // ракета
      const rx = w * 0.86;
      ctx.fillStyle = '#f0f0f0';
      ctx.fillRect(rx - 12, h - 200, 24, 190);
      ctx.fillStyle = '#d62828';
      ctx.beginPath(); ctx.moveTo(rx - 12, h - 200); ctx.lineTo(rx, h - 236); ctx.lineTo(rx + 12, h - 200); ctx.fill();
      ctx.beginPath(); ctx.moveTo(rx - 12, h - 50); ctx.lineTo(rx - 28, h - 10); ctx.lineTo(rx - 12, h - 10); ctx.fill();
      ctx.beginPath(); ctx.moveTo(rx + 12, h - 50); ctx.lineTo(rx + 28, h - 10); ctx.lineTo(rx + 12, h - 10); ctx.fill();
      glowCircle(ctx, rx, h - 160, 6, '#5fb8ff', 8);
      // антенна
      ctx.strokeStyle = '#888';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(w * 0.42, h); ctx.lineTo(w * 0.42, h - 110); ctx.stroke();
      ctx.fillStyle = '#ddd';
      ctx.beginPath(); ctx.ellipse(w * 0.42, h - 118, 18, 8, -0.4, 0, Math.PI * 2); ctx.fill();
      sign(ctx, S('mars'), w * 0.62, h - 120, { bg: 'rgba(20,8,6,0.8)', fg: '#ff9a1f', glow: '#ff9a1f', size: 16 });
    },
    ground(ctx, w, h) {
      ctx.fillStyle = '#a5482a';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#7a3018';
      for (let i = 0; i < 12; i++) {
        ctx.beginPath(); ctx.ellipse(rnd(0, w), rnd(10, h - 5), rnd(4, 12), rnd(3, 6), 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(60,20,10,0.5)';
      ctx.lineWidth = 3;
      [24, 40].forEach((y) => { ctx.beginPath(); ctx.setLineDash([6, 4]); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); });
      ctx.setLineDash([]);
    },
  },
};

function canvasTexture(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, w, h);
  draw(tex.getContext(), w, h);
  tex.refresh();
}

// Рисует фон уровня под текущий размер игры. Если окно поменялось (iPad), перерисовывает.
export function ensureBackground(scene, id) {
  const L = LEVELS[id];
  if (!L) return;
  const { width: W, height: H } = scene.scale;
  const key = `bg-${id}-sky`;
  if (scene.textures.exists(key)) {
    const src = scene.textures.get(key).getSourceImage();
    if (src.width === W && src.height === H) return;
  }
  canvasTexture(scene, key, W, H, L.sky);
  canvasTexture(scene, `bg-${id}-far`, W, FAR_H, L.far);
  canvasTexture(scene, `bg-${id}-near`, W, NEAR_H, L.near);
  canvasTexture(scene, `bg-${id}-ground`, W, GROUND_H, L.ground);
}

export function buildBackgrounds(scene) {
  Object.keys(LEVELS).forEach((id) => ensureBackground(scene, id));
}
