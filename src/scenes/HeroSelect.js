import Phaser from 'phaser';
import heroes from '../data/heroes.json';
import { sound } from '../audio.js';
import levels from '../data/levels.json';
import { loadSave } from '../storage.js';
import { uiTap, levelIndex, addBackground, addMuteButton } from '../ui.js';
import { FONT, TEST_MODE } from '../util.js';

export default class HeroSelect extends Phaser.Scene {
  constructor() {
    super('HeroSelect');
  }

  create() {
    const { width: W, height: H } = this.scale;
    addBackground(this, levels[levelIndex(loadSave().maxLevel)].id);
    addMuteButton(this, W - 12, 12);
    sound.startMusic('menu');
    this.add
      .text(W / 2, H * 0.12, 'Выбери героя', {
        fontFamily: FONT, fontSize: '36px', fontStyle: 'bold', color: '#ffffff', stroke: '#000000', strokeThickness: 5,
      })
      .setOrigin(0.5);

    this.cards = heroes.map((h, i) => {
      const x = W * (i === 0 ? 0.28 : 0.72);
      const y = H * 0.42;
      const card = this.add.rectangle(x, y, 200, 330, 0x1c1236, 0.85).setInteractive({ useHandCursor: true });
      const sprite = this.add.sprite(x, y + 28, `hero-${h.id}`).setOrigin(0.5, 1).setScale(2).play(`idle-${h.id}`);
      this.add
        .text(x, y + 62, h.name, {
          fontFamily: FONT, fontSize: '28px', fontStyle: 'bold', color: h.hair, stroke: '#000000', strokeThickness: 4,
        })
        .setOrigin(0.5);
      this.add
        .text(x, y + 115, h.perk, { fontFamily: FONT, fontSize: '17px', color: '#dddddd', align: 'center' })
        .setOrigin(0.5);
      card.on('pointerover', () => this.select(i));
      card.on('pointerdown', () => this.start(i));
      return { card, sprite, id: h.id, x, y };
    });

    this.add
      .text(W / 2, H * 0.78, 'Тапни по герою\n(или ← → и Enter)', {
        fontFamily: FONT, fontSize: '18px', color: '#c8c0e8', align: 'center', stroke: '#000000', strokeThickness: 3,
      })
      .setOrigin(0.5);

    this.sel = -1;
    this.starting = false;
    this.startLevel = 0;
    this.levelPicked = false;
    if (TEST_MODE) this.addLevelPicker(W, H);
    this.select(0);
    this.input.keyboard.on('keydown-LEFT', () => this.select(0));
    this.input.keyboard.on('keydown-RIGHT', () => this.select(1));
    this.input.keyboard.on('keydown-ENTER', () => this.start(this.sel));
    this.input.keyboard.on('keydown-SPACE', () => this.start(this.sel));
  }

  addLevelPicker(W, H) {
    const y = H * 0.91;
    const label = this.add
      .text(W / 2, y - 40, '', { fontFamily: FONT, fontSize: '15px', color: '#ffe600', stroke: '#000000', strokeThickness: 3 })
      .setOrigin(0.5);
    const btns = levels.map((lv, i) => {
      const x = W / 2 + (i - (levels.length - 1) / 2) * 50;
      const r = this.add.rectangle(x, y, 44, 40, 0x2a1f4d).setInteractive({ useHandCursor: true });
      this.add.text(x, y, String(i + 1), { fontFamily: FONT, fontSize: '18px', fontStyle: 'bold', color: '#ffffff' }).setOrigin(0.5);
      r.on('pointerdown', (p, lx, ly, e) => {
        e.stopPropagation();
        pickLevel(i);
      });
      return r;
    });
    const pickLevel = (i) => {
      if (this.startLevel !== i || this.levelPicked) uiTap('button');
      this.levelPicked = true;
      this.startLevel = i;
      btns.forEach((b, j) => b.setStrokeStyle(3, j === i ? 0xffe600 : 0x444466));
      label.setText(`ТЕСТ · старт: ${i + 1}. ${levels[i].name}`);
    };
    pickLevel(0);
  }

  select(i) {
    if (i === this.sel) return;
    if (this.sel >= 0) uiTap('toggle');
    this.sel = i;
    this.cards.forEach(({ card, sprite, id }, j) => {
      const on = j === i;
      card.setStrokeStyle(4, on ? 0x3ddc84 : 0x444466);
      if (on) sprite.play(`run-${id}`);
      else sprite.play(`idle-${id}`, true);
    });
  }

  start(i) {
    if (this.starting) return;
    this.starting = true;
    this.select(i);
    uiTap('confirm', 'press');
    // карточка «проседает», герой подпрыгивает от радости — и погнали
    const { card, sprite, id } = this.cards[i];
    sprite.stop().setTexture(`hero-${id}-cheer`);
    this.tweens.add({ targets: card, scale: 0.94, duration: 80, yoyo: true });
    this.tweens.add({ targets: sprite, y: sprite.y - 30, duration: 140, yoyo: true, ease: 'Quad.easeOut' });
    this.time.delayedCall(300, () =>
      this.scene.start('Game', { heroId: heroes[i].id, startLevel: this.startLevel, test: TEST_MODE }),
    );
  }
}
