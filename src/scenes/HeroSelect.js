import Phaser from 'phaser';
import { sound } from '../audio.js';
import { loadSave } from '../storage.js';
import { heroes, levels, t } from '../i18n.js';
import { uiTap, levelIndex, addBackground, addMuteButton, siteHome } from '../ui.js';
import { FONT, TEST_MODE, hex } from '../util.js';

const CARD_W = 196;
const CARD_H = 360;

// Фон карточки: скруглённый прямоугольник, градиент в цветах героя, диагональные полосы, тёмная «подставка» снизу
function makeCardTexture(scene, key, w, h, hero) {
  const tex = scene.textures.createCanvas(key, w, h);
  const ctx = tex.getContext();
  const r = 22;
  const path = (inset = 0) => {
    const [x0, y0, x1, y1] = [inset, inset, w - inset, h - inset];
    ctx.beginPath();
    ctx.moveTo(x0 + r, y0);
    ctx.arcTo(x1, y0, x1, y1, r);
    ctx.arcTo(x1, y1, x0, y1, r);
    ctx.arcTo(x0, y1, x0, y0, r);
    ctx.arcTo(x0, y0, x1, y0, r);
    ctx.closePath();
  };
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, hero.card[0]);
  g.addColorStop(1, hero.card[1]);
  path(2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  path(2);
  ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,0.07)';
  ctx.lineWidth = 10;
  for (let x = -h; x < w; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, h);
    ctx.lineTo(x + h, 0);
    ctx.stroke();
  }
  const floor = ctx.createLinearGradient(0, h * 0.56, 0, h);
  floor.addColorStop(0, 'rgba(12,6,30,0)');
  floor.addColorStop(0.2, 'rgba(12,6,30,0.6)');
  floor.addColorStop(1, 'rgba(12,6,30,0.85)');
  ctx.fillStyle = floor;
  ctx.fillRect(0, h * 0.56, w, h * 0.44);
  ctx.restore();
  path(2);
  ctx.lineWidth = 4;
  ctx.strokeStyle = hero.hair;
  ctx.stroke();
  tex.refresh();
}

export default class HeroSelect extends Phaser.Scene {
  constructor() {
    super('HeroSelect');
  }

  create() {
    siteHome(this);
    const { width: W, height: H } = this.scale;
    addBackground(this, levels[levelIndex(loadSave().maxLevel)].id);
    addMuteButton(this, W - 12, 12);
    sound.startMusic('menu');
    this.add
      .text(W / 2, H * 0.47 - CARD_H / 2 - 118, t('chooseHero'), {
        fontFamily: FONT, fontSize: '36px', fontStyle: 'bold', color: '#ffffff', stroke: '#000000', strokeThickness: 5,
      })
      .setOrigin(0.5);

    // карточки-«сцены»: градиент в цветах героя, прожектор, блёстки, любимый предмет, характеристики
    const maxSpeed = Math.max(...heroes.map((h) => h.speed));
    const spread = Math.min(W * 0.22, 140);
    this.cards = heroes.map((h, i) => {
      const x = W / 2 + (i === 0 ? -spread : spread);
      const y = H * 0.47;
      const key = `card-${h.id}`;
      if (!this.textures.exists(key)) makeCardTexture(this, key, CARD_W, CARD_H, h);
      const hair = hex(h.hair);
      const c = this.add.container(x, y);

      const glow = this.add.image(0, -30, 'glow').setTint(hair).setScale(3.4).setAlpha(0);
      const bg = this.add.image(0, 0, key).setInteractive({ useHandCursor: true });
      const spot = this.add.image(0, -80, 'glow').setScale(2.1).setAlpha(0.35);
      const sparks = this.add.particles(0, 0, 'star', {
        emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(-88, -170, 176, 190) },
        frequency: 240, lifespan: 1200, speedY: { min: -35, max: -10 },
        scale: { start: 0.5, end: 0 }, alpha: { start: 0.9, end: 0 },
        tint: [hair, h.accessory ? hex(h.accessory.color) : hex(h.pants), 0xffffff],
      });
      const shadow = this.add.image(0, 24, 'shadow').setScale(2.3, 1.6);
      const sprite = this.add.sprite(0, 26, `hero-${h.id}`).setOrigin(0.5, 1).setScale(2.6).play(`idle-${h.id}`);
      const fav = this.add.image(78, -112, h.favorite).setAngle(12);
      this.tweens.add({ targets: fav, y: -126, angle: -8, duration: 1100 + i * 200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

      const name = this.add
        .text(0, 58, h.name, { fontFamily: FONT, fontSize: '30px', fontStyle: 'bold', color: '#ffffff', stroke: h.hair, strokeThickness: 6 })
        .setOrigin(0.5);
      const tag = this.add
        .text(0, 92, h.tagline, { fontFamily: FONT, fontSize: '14px', color: '#f0e8ff', align: 'center', wordWrap: { width: 170 } })
        .setOrigin(0.5);
      const label = (yy, t) => this.add.text(-84, yy, t, { fontFamily: FONT, fontSize: '13px', color: '#c8c0e8' }).setOrigin(0, 0.5);
      const bar = this.add.graphics();
      bar.fillStyle(0x000000, 0.45).fillRoundedRect(-8, 122, 92, 10, 5);
      bar.fillStyle(hair).fillRoundedRect(-8, 122, 92 * (h.speed / maxSpeed), 10, 5);
      const hearts = this.add.text(-8, 152, '❤️'.repeat(h.lives), { fontSize: '14px' }).setOrigin(0, 0.5);

      c.add([glow, bg, spot, sparks, shadow, sprite, fav, name, tag, label(127, t('speed')), bar, label(152, t('lives')), hearts]);
      bg.on('pointerover', () => this.select(i));
      bg.on('pointerdown', () => this.start(i));
      return { c, glow, sprite, sparks, id: h.id, hop: null };
    });

    this.add
      .text(W / 2, H * 0.47 + CARD_H / 2 + 44, t('tapHero'), {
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
      label.setText(t('testStart', { n: i + 1, name: levels[i].name }));
    };
    pickLevel(0);
  }

  select(i) {
    if (i === this.sel) return;
    if (this.sel >= 0) uiTap('toggle');
    this.sel = i;
    this.cards.forEach((cd, j) => {
      const on = j === i;
      this.tweens.killTweensOf([cd.c, cd.glow]);
      this.tweens.add({ targets: cd.c, scale: on ? 1.05 : 0.93, alpha: on ? 1 : 0.7, duration: 260, ease: 'Back.easeOut' });
      cd.glow.setAlpha(on ? 0.5 : 0);
      if (on) this.tweens.add({ targets: cd.glow, alpha: 0.25, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      cd.hop?.remove();
      cd.hop = null;
      if (on) {
        this.hop(cd);
        cd.hop = this.time.addEvent({ delay: 1600, loop: true, callback: () => this.hop(cd) });
      }
    });
  }

  // выбранный герой время от времени радостно подпрыгивает с руками вверх
  hop(cd) {
    const { sprite, id } = cd;
    sprite.stop().setTexture(`hero-${id}-cheer`);
    this.tweens.add({
      targets: sprite,
      y: -6,
      duration: 180,
      yoyo: true,
      ease: 'Quad.easeOut',
      onComplete: () => {
        sprite.y = 26;
        if (!this.starting) sprite.play(`idle-${id}`);
      },
    });
  }

  start(i) {
    if (this.starting) return;
    this.starting = true;
    this.select(i);
    uiTap('confirm', 'press');
    // карточка «проседает», герой подпрыгивает, блёстки — и погнали
    const cd = this.cards[i];
    cd.hop?.remove();
    this.tweens.killTweensOf([cd.c, cd.sprite]);
    cd.sprite.stop().setTexture(`hero-${cd.id}-cheer`);
    cd.sparks.explode(24, 0, -90);
    this.tweens.add({ targets: cd.c, scale: 0.97, duration: 80, yoyo: true });
    this.tweens.add({ targets: cd.sprite, y: -14, duration: 140, yoyo: true, ease: 'Quad.easeOut' });
    this.time.delayedCall(300, () =>
      this.scene.start('Game', { heroId: heroes[i].id, startLevel: this.startLevel, test: TEST_MODE }),
    );
  }
}
