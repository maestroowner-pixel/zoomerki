import Phaser from 'phaser';
import { slang, t } from '../i18n.js';
import { FONT, pick } from '../util.js';
import { makeButton, uiTap } from '../ui.js';
import { sound } from '../audio.js';

// Экран паузы поверх замершей сцены Game
export default class Pause extends Phaser.Scene {
  constructor() {
    super('Pause');
  }

  create(data) {
    const { score = 0, levelName = '', restartData = {} } = data;
    const { width: W, height: H } = this.scale;
    this.add.rectangle(W / 2, H / 2, W, H, 0x0d0624, 0.72).setInteractive(); // ловит тапы, чтобы не уходили в игру

    const txt = (y, s, style) =>
      this.add.text(W / 2, y, s, { fontFamily: FONT, align: 'center', stroke: '#000000', strokeThickness: 5, ...style }).setOrigin(0.5);
    const ui = [];
    ui.push(txt(H * 0.24, t('pause'), { fontSize: '56px', fontStyle: 'bold', color: '#ff5fb8' }));
    ui.push(txt(H * 0.24 + 52, pick(slang.pause), { fontSize: '20px', color: '#ffffff' }));
    ui.push(txt(H * 0.36, t('pauseInfo', { n: Math.floor(score), name: levelName }), { fontSize: '20px', color: '#c8c0e8' }));

    let leaving = false;
    const once = (fn) => () => {
      if (leaving) return;
      leaving = true;
      fn();
    };
    // продолжить — не сразу: отсчёт 3-2-1 с шуткой, чтобы успеть приготовиться
    let counting = false;
    const resume = once(() => {
      counting = true;
      ui.forEach((o) => o.setVisible(false));
      const st = { fontFamily: FONT, fontStyle: 'bold', align: 'center', stroke: '#000000' };
      const num = this.add.text(W / 2, H * 0.52, '3', { ...st, fontSize: '96px', color: '#ffe600', strokeThickness: 8 }).setOrigin(0.5);
      this.add
        .text(W / 2, H * 0.52 + 76, pick(slang.ready), { ...st, fontSize: '22px', color: '#ffffff', strokeThickness: 5, wordWrap: { width: W - 60 } })
        .setOrigin(0.5, 0);
      sound.play('click');
      let n = 3;
      this.time.addEvent({
        delay: 800,
        repeat: 2,
        callback: () => {
          n -= 1;
          if (n > 0) {
            num.setText(String(n));
            this.tweens.add({ targets: num, scale: 1.3, duration: 90, yoyo: true });
            sound.play('click');
            return;
          }
          sound.play('confirm');
          this.scene.resume('Game');
          this.scene.stop();
        },
      });
    });
    // ушли посреди отсчёта (звонок, свернули) — заново экран паузы с кнопками
    const onLost = () => counting && this.scene.restart(data);
    this.game.events.on('focuslost', onLost);
    this.events.once('shutdown', () => this.game.events.off('focuslost', onLost));
    const restart = once(() => this.scene.start('Game', restartData)); // перезапускает замершую Game
    const toMenu = once(() => {
      this.scene.stop('Game');
      this.scene.start('Menu');
    });

    ui.push(makeButton(this, H * 0.5, t('resume'), 0x3ddc84, resume, { sfx: 'confirm' }));
    ui.push(makeButton(this, H * 0.6, t('restart'), 0x6a5acd, restart, { sfx: 'confirm', haptic: 'press' }));
    ui.push(makeButton(this, H * 0.7, t('toMenu'), 0xff5fb8, toMenu, { sfx: 'back' }));

    const keyResume = () => {
      if (leaving) return;
      uiTap('confirm');
      resume();
    };
    this.input.keyboard.on('keydown-ESC', keyResume);
    this.input.keyboard.on('keydown-P', keyResume);
    this.input.keyboard.on('keydown-SPACE', keyResume);
  }
}
