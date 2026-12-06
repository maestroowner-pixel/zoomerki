import { sound } from './audio.js';
import { isNative, buzz } from './native.js';
import { FONT } from './util.js';

import { levels } from './i18n.js';
import { FAR_H, NEAR_H, GROUND_H, ensureBackground } from './art/backgrounds.js';

export { GROUND_H };

export const levelIndex = (i) => Math.max(0, Math.min(levels.length - 1, i | 0));

// Фон уровня: небо + два слоя домов с параллаксом + дорога. switchTo — плавная смена локации.
// bottom — высота полосы управления под миром (в игре на неё кладут палец)
export function addBackground(scene, levelId = levels[0].id, bottom = 0) {
  const { width: W, height: H } = scene.scale;
  const B = H - bottom;
  const make = (id) => {
    ensureBackground(scene, id);
    const layers = [
      scene.add.image(W / 2, H / 2 - bottom, `bg-${id}-sky`).setDepth(-10),
      scene.add.tileSprite(W / 2, B - GROUND_H - FAR_H / 2 + 4, W, FAR_H, `bg-${id}-far`).setDepth(-9),
      scene.add.tileSprite(W / 2, B - GROUND_H - NEAR_H / 2 + 2, W, NEAR_H, `bg-${id}-near`).setDepth(-8),
      scene.add.image(W / 2, B - GROUND_H / 2, `bg-${id}-ground`).setDepth(-7),
    ];
    if (bottom > 0) layers.push(scene.add.tileSprite(W / 2, H - bottom / 2, W, bottom, `bg-${id}-ground`).setDepth(-7));
    return layers;
  };
  let cur = make(levelId);
  let off = 0;
  return {
    parallax(o) {
      off = o;
      cur[1].tilePositionX = o * 0.06;
      cur[2].tilePositionX = o * 0.15;
    },
    switchTo(id, duration = 1400) {
      const old = cur;
      cur = make(id);
      this.parallax(off);
      cur.forEach((l) => l.setAlpha(0));
      scene.tweens.add({ targets: cur, alpha: 1, duration });
      scene.tweens.add({ targets: old, alpha: 0, duration, onComplete: () => old.forEach((l) => l.destroy()) });
    },
  };
}

// Отступ сверху под вырез/Dynamic Island — в единицах игры (0 в обычном браузере)
export function safeTop(scene) {
  if (import.meta.env.VITE_SAFETOP) return Number(import.meta.env.VITE_SAFETOP); // только для скриншотов
  if (scene.registry.has('safeTop')) return scene.registry.get('safeTop');
  let px = 0;
  try {
    const probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:env(safe-area-inset-top);visibility:hidden';
    document.body.appendChild(probe);
    px = probe.getBoundingClientRect().height;
    probe.remove();
  } catch {
    px = 0;
  }
  // в приложении строка состояния скрыта и iOS может отдать 0 — минимум, чтобы HUD не уходил под скруглённые углы
  const v = Math.max(isNative ? 40 : 0, Math.round((px * scene.scale.width) / Math.max(1, window.innerWidth)));
  if (px > 0 || isNative) scene.registry.set('safeTop', v); // 0 не кэшируем: на iOS вставки могут появиться чуть позже
  return v;
}

// Отклик интерфейса: звук + вибрация
export function uiTap(sfx = 'button', haptic = 'tap') {
  sound.unlock();
  sound.play(sfx);
  buzz(haptic);
}

// Кнопка: проседает под пальцем, звучит, вибрирует, потом выполняет действие.
// opts.sfx — звук ('button' | 'confirm' | 'back'), opts.haptic — 'tap' | 'press'
export function makeButton(scene, y, label, color, onClick, { sfx = 'button', haptic = 'tap', w = 270, h = 60 } = {}) {
  const W = scene.scale.width;
  const c = scene.add.container(W / 2, y);
  const bg = scene.add.rectangle(0, 0, w, h, color).setStrokeStyle(3, 0x000000);
  const txt = scene.add.text(0, 0, label, { fontFamily: FONT, fontSize: '23px', fontStyle: 'bold', color: '#111111' }).setOrigin(0.5);
  c.add([bg, txt]);
  bg.setInteractive({ useHandCursor: true });
  let busy = false;
  bg.on('pointerover', () => !busy && c.setScale(1.04));
  bg.on('pointerout', () => !busy && c.setScale(1));
  bg.on('pointerdown', (p, lx, ly, e) => {
    e?.stopPropagation?.();
    if (busy) return;
    busy = true;
    uiTap(sfx, haptic);
    scene.tweens.add({ targets: c, scale: 0.92, duration: 70, yoyo: true, ease: 'Quad.easeOut' });
    scene.time.delayedCall(120, () => {
      busy = false;
      onClick();
    });
  });
  return c;
}

// Кнопка звука в углу; M — переключить с клавиатуры.
export function addMuteButton(scene, x, y) {
  const label = () => (sound.muted ? '🔇' : '🔊');
  const btn = scene.add
    .text(x, y + safeTop(scene), label(), { fontFamily: FONT, fontSize: '26px' })
    .setOrigin(1, 0)
    .setDepth(30)
    .setInteractive({ useHandCursor: true });
  const toggle = () => {
    sound.unlock();
    sound.toggleMute();
    btn.setText(label());
    sound.play('toggle'); // слышно только при включении — так и задумано
    buzz('tap');
    scene.tweens.add({ targets: btn, scale: 1.25, duration: 80, yoyo: true });
  };
  btn.on('pointerdown', (p, lx, ly, e) => {
    e.stopPropagation();
    toggle();
  });
  scene.input.keyboard.on('keydown-M', toggle);
  return btn;
}

// Браузерная версия на сайте серии: кнопка «🏠» обратно на сайт (index.html, #home), только пока открыто меню.
// В приложениях (capacitor://, https://localhost) её нет.
export function siteHome(scene) {
  const a = document.getElementById('home');
  if (!a || !/kuka-soft\.com$|github\.io$/.test(location.hostname)) return;
  a.hidden = false;
  scene.events.once('shutdown', () => (a.hidden = true));
}
