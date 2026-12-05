import Phaser from 'phaser';
import slang from '../data/slang.json';
import { loadSave } from '../storage.js';
import { sound } from '../audio.js';
import levels from '../data/levels.json';
import { uiTap, levelIndex, addBackground, addMuteButton, GROUND_H } from '../ui.js';
import { FONT, pick } from '../util.js';

export default class Menu extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create() {
    const { width: W, height: H } = this.scale;
    const save = loadSave();
    addBackground(this, levels[levelIndex(loadSave().maxLevel)].id);
    addMuteButton(this, W - 12, 12);
    sound.startMusic('menu'); // заиграет с первым касанием, если звук ещё не разблокирован

    const title = this.add
      .text(W / 2, H * 0.2, 'ЗУММЕРКИ', {
        fontFamily: FONT, fontSize: '64px', fontStyle: 'bold',
        color: '#ff5fb8', stroke: '#3ddc84', strokeThickness: 6,
      })
      .setOrigin(0.5);
    this.tweens.add({ targets: title, angle: { from: -2, to: 2 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    this.add
      .text(W / 2, H * 0.2 + 72, pick(slang.taglines), {
        fontFamily: FONT, fontSize: '20px', color: '#ffffff', align: 'center',
        stroke: '#000000', strokeThickness: 4, wordWrap: { width: W - 60 },
      })
      .setOrigin(0.5);

    this.add
      .text(W / 2, H * 0.42, `Рекорд: ${save.best}\nБанок за всё время: ${save.totalCans}`, {
        fontFamily: FONT, fontSize: '20px', color: '#ffffff', align: 'center', stroke: '#000000', strokeThickness: 4,
      })
      .setOrigin(0.5);

    const start = this.add
      .text(W / 2, H * 0.56, 'Тапни, чтобы начать', {
        fontFamily: FONT, fontSize: '28px', fontStyle: 'bold', color: '#3ddc84', stroke: '#000000', strokeThickness: 5,
      })
      .setOrigin(0.5);
    this.tweens.add({ targets: start, alpha: 0.3, duration: 600, yoyo: true, repeat: -1 });

    // герои бегают по тротуару
    const y = H - GROUND_H + 6;
    [['pinky', 1], ['mint', -1]].forEach(([id, dir], i) => {
      const shadow = this.add.image(W * (0.3 + i * 0.4), H - GROUND_H + 2, 'shadow');
      const s = this.add.sprite(W * (0.3 + i * 0.4), y, `hero-${id}`).setOrigin(0.5, 1).play(`run-${id}`).setFlipX(dir < 0);
      s.on('animationupdate', () => shadow.setX(s.x));
      this.tweens.add({
        targets: s, x: dir > 0 ? W - 40 : 40, duration: 2600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        onYoyo: () => s.setFlipX(dir > 0), onRepeat: () => s.setFlipX(dir < 0),
      });
    });

    this.add
      .text(W / 2, H - 42, 'Палец — внизу экрана · ← → / A D · M — звук', { fontFamily: FONT, fontSize: '14px', color: '#c8c0e8' })
      .setOrigin(0.5);

    this.add
      .text(W / 2, H - 18, 'Kuka Soft 2026', {
        fontFamily: FONT, fontSize: '15px', fontStyle: 'bold', color: '#ffffff', stroke: '#000000', strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setAlpha(0.85);

    if (import.meta.env.VITE_SCREEN) {
      this.scene.start(import.meta.env.VITE_SCREEN); // только для скриншотов
      return;
    }
    if (import.meta.env.VITE_AUTOPLAY) {
      this.scene.start('Game', { heroId: 'pinky', startLevel: Number(import.meta.env.VITE_AUTOPLAY) - 1, test: true });
      return;
    }

    let started = false;
    const go = () => {
      if (started) return;
      started = true;
      uiTap('confirm', 'press');
      this.scene.start('HeroSelect');
    };
    this.input.on('pointerdown', go);
    this.input.keyboard.once('keydown-SPACE', go);
    this.input.keyboard.once('keydown-ENTER', go);
  }
}
