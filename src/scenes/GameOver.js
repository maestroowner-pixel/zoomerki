import Phaser from 'phaser';
import { loadSave, writeSave } from '../storage.js';
import { FONT } from '../util.js';
import { sound } from '../audio.js';
import { shareText } from '../native.js';
import { slang, levels, items, t } from '../i18n.js';
import { levelIndex, addBackground, addMuteButton, safeTop, makeButton, uiTap } from '../ui.js';

export default class GameOver extends Phaser.Scene {
  constructor() {
    super('GameOver');
  }

  create({ score = 0, cans = 0, heroId = 'pinky', level = 0, startLevel = 0, test = false, chain = null }) {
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
    this.time.delayedCall(isRecord ? 2200 : 1500, () => sound.startMusic('menu')); // после джингла — музыка меню

    const verdict = [...slang.verdicts].sort((a, b) => b.min - a.min).find((v) => score >= v.min);
    const txt = (y, s, style) =>
      this.add.text(W / 2, y, s, { fontFamily: FONT, align: 'center', wordWrap: { width: W - 60 }, ...style }).setOrigin(0.5);

    if (test) txt(H * 0.05 + safeTop(this), t('testRun'), { fontSize: '14px', color: '#ffe600' });
    txt(H * 0.12, t('gameOver'), { fontSize: '36px', fontStyle: 'bold', color: '#ff5fb8' });
    txt(H * 0.22, `${score}`, { fontSize: '64px', fontStyle: 'bold', color: '#ffffff' });
    txt(H * 0.29, isRecord ? t('newRecord') : t('record', { n: save.best }), { fontSize: '20px', color: '#ffe600' });
    txt(H * 0.35, t('cansDrunk', { n: cans }), { fontSize: '18px', color: '#39ff88' });
    txt(H * 0.39, t('reached', { name: lvl.name }), { fontSize: '18px', color: '#c8c0e8' });
    const chainDef = chain?.n >= 2 && items.find((d) => d.id === chain.id);
    if (chainDef) txt(H * 0.43, t('bestChain', { name: chainDef.name, n: chain.n }), { fontSize: '17px', color: '#ffe680' });
    txt(H * 0.475, t('verdict'), { fontSize: '18px', color: '#8888aa' });
    txt(H * 0.525, verdict.title, { fontSize: '32px', fontStyle: 'bold', color: '#3ddc84' });
    txt(H * 0.585, verdict.text, { fontSize: '18px', color: '#dddddd' });

    let leaving = false;
    const go = (key, data) => {
      if (leaving) return;
      leaving = true;
      this.scene.start(key, data);
    };
    const restart = () => go('Game', { heroId, startLevel, test });
    makeButton(this, H * 0.685, t('again'), 0x3ddc84, restart, { sfx: 'confirm', haptic: 'press' });
    makeButton(this, H * 0.763, t('changeHero'), 0x6a5acd, () => go('HeroSelect'));
    makeButton(this, H * 0.841, t('share'), 0xff5fb8, () =>
      this.share(t('shareText', { title: verdict.title, score, cans })),
    );
    makeButton(this, H * 0.919, t('toMenu'), 0xffe066, () => go('Menu'), { sfx: 'back' });
    this.input.keyboard.once('keydown-ESC', () => {
      uiTap('back');
      go('Menu');
    });

    const keyRestart = () => {
      uiTap('confirm', 'press');
      restart();
    };
    this.input.keyboard.once('keydown-SPACE', keyRestart);
    this.input.keyboard.once('keydown-ENTER', keyRestart);
  }

  async share(text) {
    try {
      if ((await shareText(text)) === 'copied') this.toast(t('copied'));
    } catch {
      /* отмена шаринга — ок */
    }
  }

  toast(msg) {
    const { width: W, height: H } = this.scale;
    const t = this.add
      .text(W / 2, H - 14, msg, { fontFamily: FONT, fontSize: '15px', color: '#ffffff' })
      .setOrigin(0.5);
    this.tweens.add({ targets: t, alpha: 0, delay: 1200, duration: 500, onComplete: () => t.destroy() });
  }
}
