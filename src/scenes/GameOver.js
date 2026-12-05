import Phaser from 'phaser';
import slang from '../data/slang.json';
import { loadSave, writeSave } from '../storage.js';
import { FONT } from '../util.js';
import { sound } from '../audio.js';
import levels from '../data/levels.json';
import { levelIndex, addBackground, addMuteButton } from '../ui.js';

export default class GameOver extends Phaser.Scene {
  constructor() {
    super('GameOver');
  }

  create({ score, cans, heroId, level = 0, startLevel = 0, test = false }) {
    const { width: W, height: H } = this.scale;
    const save = loadSave();
    // тестовые забеги не портят рекорды
    const isRecord = !test && score > save.best;
    if (!test) {
      save.best = Math.max(save.best, score);
      save.totalCans += cans;
      save.maxLevel = Math.max(save.maxLevel, level);
      writeSave(save);
    }

    const lvl = levels[levelIndex(level)];
    addBackground(this, lvl.id);
    addMuteButton(this, W - 12, 12);
    this.add.rectangle(W / 2, H * 0.36, W - 40, H * 0.56, 0x0d0624, 0.75);
    if (isRecord) this.time.delayedCall(900, () => sound.play('record'));

    const verdict = [...slang.verdicts].sort((a, b) => b.min - a.min).find((v) => score >= v.min);
    const txt = (y, s, style) =>
      this.add.text(W / 2, y, s, { fontFamily: FONT, align: 'center', wordWrap: { width: W - 60 }, ...style }).setOrigin(0.5);

    if (test) txt(H * 0.05, 'ТЕСТОВЫЙ ЗАБЕГ — рекорд не сохраняется', { fontSize: '14px', color: '#ffe600' });
    txt(H * 0.12, 'Вайб закончился', { fontSize: '36px', fontStyle: 'bold', color: '#ff5fb8' });
    txt(H * 0.22, `${score}`, { fontSize: '64px', fontStyle: 'bold', color: '#ffffff' });
    txt(H * 0.29, isRecord ? '🏆 Новый рекорд!' : `Рекорд: ${save.best}`, { fontSize: '20px', color: '#ffe600' });
    txt(H * 0.35, `Банок выпито: ${cans}`, { fontSize: '18px', color: '#39ff88' });
    txt(H * 0.39, `Дошёл до: ${lvl.name}`, { fontSize: '18px', color: '#c8c0e8' });
    txt(H * 0.46, 'Вердикт:', { fontSize: '18px', color: '#8888aa' });
    txt(H * 0.51, verdict.title, { fontSize: '32px', fontStyle: 'bold', color: '#3ddc84' });
    txt(H * 0.57, verdict.text, { fontSize: '18px', color: '#dddddd' });

    let leaving = false;
    const go = (key, data) => {
      if (leaving) return;
      leaving = true;
      sound.play('click');
      this.scene.start(key, data);
    };
    const restart = () => go('Game', { heroId, startLevel, test });
    this.button(H * 0.7, 'Ещё раз', 0x3ddc84, restart);
    this.button(H * 0.79, 'Сменить героя', 0x6a5acd, () => go('HeroSelect'));
    this.button(H * 0.88, 'Поделиться', 0xff5fb8, () =>
      this.share(`Я «${verdict.title}» в Зуммерках: ${score} очков, ${cans} банок энергоса. Сможешь лучше?`),
    );

    this.input.keyboard.once('keydown-SPACE', restart);
    this.input.keyboard.once('keydown-ENTER', restart);
  }

  button(y, label, color, onClick) {
    const W = this.scale.width;
    const bg = this.add.rectangle(W / 2, y, 260, 56, color).setInteractive({ useHandCursor: true });
    this.add.text(W / 2, y, label, { fontFamily: FONT, fontSize: '22px', fontStyle: 'bold', color: '#111111' }).setOrigin(0.5);
    bg.on('pointerdown', onClick);
    bg.on('pointerover', () => bg.setScale(1.05));
    bg.on('pointerout', () => bg.setScale(1));
  }

  async share(text) {
    sound.play('click');
    try {
      if (navigator.share) {
        await navigator.share({ text });
      } else {
        await navigator.clipboard.writeText(text);
        this.toast('Скопировано — кидай в чат');
      }
    } catch {
      /* отмена шаринга — ок */
    }
  }

  toast(msg) {
    const { width: W, height: H } = this.scale;
    const t = this.add
      .text(W / 2, H - 30, msg, { fontFamily: FONT, fontSize: '16px', color: '#ffffff' })
      .setOrigin(0.5);
    this.tweens.add({ targets: t, alpha: 0, delay: 1200, duration: 500, onComplete: () => t.destroy() });
  }
}
