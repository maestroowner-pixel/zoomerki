import Phaser from 'phaser';
import slang from '../data/slang.json';
import { sound } from '../audio.js';
import { FONT, pick } from '../util.js';

// Экран паузы поверх замершей сцены Game
export default class Pause extends Phaser.Scene {
  constructor() {
    super('Pause');
  }

  create({ score = 0, levelName = '', restartData = {} }) {
    const { width: W, height: H } = this.scale;
    this.add.rectangle(W / 2, H / 2, W, H, 0x0d0624, 0.72).setInteractive(); // ловит тапы, чтобы не уходили в игру

    const txt = (y, s, style) =>
      this.add.text(W / 2, y, s, { fontFamily: FONT, align: 'center', stroke: '#000000', strokeThickness: 5, ...style }).setOrigin(0.5);
    txt(H * 0.24, 'ПАУЗА', { fontSize: '56px', fontStyle: 'bold', color: '#ff5fb8' });
    txt(H * 0.24 + 52, pick(slang.pause), { fontSize: '20px', color: '#ffffff' });
    txt(H * 0.36, `Очки: ${Math.floor(score)}\n📍 ${levelName}`, { fontSize: '20px', color: '#c8c0e8' });

    let leaving = false;
    const once = (fn) => () => {
      if (leaving) return;
      leaving = true;
      sound.play('click');
      fn();
    };
    const resume = once(() => {
      this.scene.resume('Game');
      this.scene.stop();
    });
    const restart = once(() => this.scene.start('Game', restartData)); // перезапускает замершую Game
    const toMenu = once(() => {
      this.scene.stop('Game');
      this.scene.start('Menu');
    });

    this.button(H * 0.5, '▶  Продолжить', 0x3ddc84, resume);
    this.button(H * 0.6, '↻  Заново', 0x6a5acd, restart);
    this.button(H * 0.7, '⌂  В меню', 0xff5fb8, toMenu);

    this.input.keyboard.on('keydown-ESC', resume);
    this.input.keyboard.on('keydown-P', resume);
    this.input.keyboard.on('keydown-SPACE', resume);
  }

  button(y, label, color, onClick) {
    const W = this.scale.width;
    const bg = this.add.rectangle(W / 2, y, 270, 60, color).setStrokeStyle(3, 0x000000).setInteractive({ useHandCursor: true });
    this.add.text(W / 2, y, label, { fontFamily: FONT, fontSize: '24px', fontStyle: 'bold', color: '#111111' }).setOrigin(0.5);
    bg.on('pointerdown', onClick);
    bg.on('pointerover', () => bg.setScale(1.05));
    bg.on('pointerout', () => bg.setScale(1));
  }
}
