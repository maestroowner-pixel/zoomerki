import Phaser from 'phaser';
import heroes from '../data/heroes.json';
import friends from '../data/friends.json';
import { makePixelTexture, shade } from '../art/pixel.js';
import { PALETTE, HERO_TOP, HERO_LEGS, ITEMS } from '../art/sprites.js';
import { hex } from '../util.js';
import { buildBackgrounds } from '../art/backgrounds.js';

const PX = 3; // размер «пикселя»

export default class Boot extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create() {
    heroes.forEach((h) => this.makeHero(h, h.id));
    friends.forEach((f, i) => this.makeHero(f, `friend${i}`));
    Object.entries(ITEMS).forEach(([id, rows]) => makePixelTexture(this, id, rows, PALETTE, { scale: PX }));
    buildBackgrounds(this);
    this.makeSpark();
    this.scene.start('Menu');
  }

  makeHero(h, id) {
    const hair = hex(h.hair);
    const shirt = hex(h.shirt);
    const pants = hex(h.pants);
    const pal = {
      H: hair, h: shade(hair, 1.25), S: shirt, s: shade(shirt, 0.8), P: pants, p: shade(pants, 0.75),
      K: PALETTE.K, E: 0x111111, M: 0xc0566a, B: 0x222222, W: 0xffffff,
    };
    const mirror = (rows) => rows.map((r) => r.padEnd(16, '.').split('').reverse().join(''));
    makePixelTexture(this, `hero-${id}`, [...HERO_TOP, ...HERO_LEGS.idle], pal, { scale: PX });
    makePixelTexture(this, `hero-${id}-run1`, [...HERO_TOP, ...HERO_LEGS.run], pal, { scale: PX });
    makePixelTexture(this, `hero-${id}-run2`, [...HERO_TOP, ...mirror(HERO_LEGS.run)], pal, { scale: PX });
    this.anims.create({
      key: `run-${id}`,
      frames: [{ key: `hero-${id}-run1` }, { key: `hero-${id}-run2` }],
      frameRate: 9,
      repeat: -1,
    });
  }

  makeSpark() {
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0xffffff);
    g.fillRect(0, 0, 6, 6);
    g.generateTexture('spark', 6, 6);
    g.destroy();
  }
}
