import Phaser from 'phaser';
import heroes from '../data/heroes.json';
import friends from '../data/friends.json';
import { makePixelTexture, shade, overlay, mirrorRows } from '../art/pixel.js';
import { PALETTE, HERO, ACCESSORIES, ITEMS } from '../art/sprites.js';
import { hex } from '../util.js';
import { buildBackgrounds } from '../art/backgrounds.js';

const PX = 3; // размер «пикселя»
const EMPTY = '................';

export default class Boot extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create() {
    heroes.forEach((h) => this.makeHero(h, h.id));
    friends.forEach((f, i) => this.makeHero(f, `friend${i}`));
    Object.entries(ITEMS).forEach(([id, rows]) =>
      makePixelTexture(this, id, rows, PALETTE, { scale: PX, bevel: true, shadow: true }),
    );
    buildBackgrounds(this);
    this.makeFx();
    this.scene.start('Menu');
  }

  makeHero(h, id) {
    const hair = hex(h.hair);
    const shirt = hex(h.shirt);
    const pants = hex(h.pants);
    const acc = h.accessory ? hex(h.accessory.color) : 0;
    const pal = {
      H: hair, h: shade(hair, 1.3), D: shade(hair, 0.7),
      K: PALETTE.K, k: 0xd9a882, w: 0xffffff, E: 0x1a1030, M: 0xc0566a,
      S: shirt, s: shade(shirt, 0.78), T: shirt > 0xdddddd ? 0xaaaaaa : 0xffffff,
      P: pants, p: shade(pants, 0.72), B: 0xf4f4f4, W: 0x2b2b3b,
      A: acc, a: shade(acc, 0.7),
    };

    // голова с вариантами (обычная / моргнул / «ай») + аксессуар
    const head = (variant = {}, armsUp = false) => {
      let rows = HERO.head.map((r, i) => variant[i] ?? r);
      if (h.accessory) rows = overlay(rows, ACCESSORIES[h.accessory.type]);
      return armsUp ? overlay(rows, HERO.armsUp) : rows;
    };
    const { torso, legs } = HERO;
    // contact-кадры ниже на пиксель, passing — выше: получается подпрыгивание при беге
    const low = (rows) => [EMPTY, ...rows];
    const high = (rows) => [...rows, EMPTY];
    const frames = {
      idle: low([...head(), ...torso.neutral, ...legs.idle]),
      blink: low([...head(HERO.blink), ...torso.neutral, ...legs.idle]),
      hurt: low([...head(HERO.hurt, true), ...torso.up, ...legs.idle]),
      cheer: high([...head(HERO.cheer, true), ...torso.up, ...legs.idle]),
      run1: low([...head(), ...torso.swing, ...legs.contact]),
      run2: high([...head(), ...torso.neutral, ...legs.passing]),
      run3: low([...head(), ...mirrorRows(torso.swing), ...mirrorRows(legs.contact)]),
      run4: high([...head(), ...torso.neutral, ...mirrorRows(legs.passing)]),
    };
    for (const [name, rows] of Object.entries(frames)) {
      makePixelTexture(this, name === 'idle' ? `hero-${id}` : `hero-${id}-${name}`, rows, pal, { scale: PX, shadow: true });
    }

    this.anims.create({
      key: `run-${id}`,
      frames: ['run1', 'run2', 'run3', 'run4'].map((f) => ({ key: `hero-${id}-${f}` })),
      frameRate: 12,
      repeat: -1,
    });
    this.anims.create({
      key: `idle-${id}`,
      frames: [
        { key: `hero-${id}`, duration: 2400 },
        { key: `hero-${id}-blink`, duration: 130 },
        { key: `hero-${id}`, duration: 900 },
        { key: `hero-${id}-blink`, duration: 110 },
      ],
      repeat: -1,
    });
  }

  makeFx() {
    // искра
    let g = this.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0xffffff);
    g.fillRect(0, 0, 6, 6);
    g.generateTexture('spark', 6, 6);
    g.destroy();

    // звёздочка-блёстка (4 луча)
    g = this.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0xffffff);
    g.fillRect(6, 0, 3, 15);
    g.fillRect(0, 6, 15, 3);
    g.fillRect(4, 4, 7, 7);
    g.generateTexture('star', 15, 15);
    g.destroy();

    // облачко пыли
    g = this.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0xffffff);
    g.fillCircle(6, 6, 6);
    g.generateTexture('dust', 12, 12);
    g.destroy();

    // тень под ногами
    g = this.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0x000000, 0.35);
    g.fillEllipse(24, 6, 48, 12);
    g.generateTexture('shadow', 48, 12);
    g.destroy();

    // знак «запрещено» вокруг кринжа: круг с косой чертой (красится тинтом)
    const no = this.add.graphics();
    no.lineStyle(5, 0xffffff, 1);
    no.strokeCircle(32, 32, 27);
    no.lineBetween(13, 13, 51, 51);
    no.generateTexture('nope', 64, 64);
    no.destroy();
    // кольцо вокруг вайба — тот же круг без черты
    const ok = this.add.graphics();
    ok.lineStyle(4, 0xffffff, 1);
    ok.strokeCircle(32, 32, 27);
    ok.generateTexture('okring', 64, 64);
    ok.destroy();

    // мягкое свечение (радиальный градиент)
    const size = 96;
    const tex = this.textures.createCanvas('glow', size, size);
    const ctx = tex.getContext();
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255,255,255,0.9)');
    grad.addColorStop(0.4, 'rgba(255,255,255,0.35)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    tex.refresh();
  }
}
