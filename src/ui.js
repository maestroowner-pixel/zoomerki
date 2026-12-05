import { sound } from './audio.js';
import { FONT } from './util.js';

import levels from './data/levels.json';
import { FAR_H, NEAR_H, GROUND_H } from './art/backgrounds.js';

export { GROUND_H };

export const levelIndex = (i) => Math.max(0, Math.min(levels.length - 1, i | 0));

// Фон уровня: небо + два слоя домов с параллаксом + дорога. switchTo — плавная смена локации.
// bottom — высота полосы управления под миром (в игре на неё кладут палец)
export function addBackground(scene, levelId = levels[0].id, bottom = 0) {
  const { width: W, height: H } = scene.scale;
  const B = H - bottom;
  const make = (id) => {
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

// Кнопка звука в углу; M — переключить с клавиатуры.
export function addMuteButton(scene, x, y) {
  const label = () => (sound.muted ? '🔇' : '🔊');
  const btn = scene.add
    .text(x, y, label(), { fontFamily: FONT, fontSize: '26px' })
    .setOrigin(1, 0)
    .setDepth(30)
    .setInteractive({ useHandCursor: true });
  const toggle = () => {
    sound.unlock();
    sound.toggleMute();
    btn.setText(label());
  };
  btn.on('pointerdown', (p, lx, ly, e) => {
    e.stopPropagation();
    toggle();
  });
  scene.input.keyboard.on('keydown-M', toggle);
  return btn;
}
