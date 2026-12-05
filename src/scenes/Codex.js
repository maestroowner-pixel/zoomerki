import Phaser from 'phaser';
import { items, levels, t } from '../i18n.js';
import { loadSave } from '../storage.js';
import { FONT } from '../util.js';
import { addBackground, addMuteButton, safeTop, makeButton, uiTap, levelIndex } from '../ui.js';
import { MEDALS, tiers, medalCount, isVibe } from '../challenges.js';

const ROW_H = 96;

// Вайбпедия: все предметы (что кринж, что вайб, где водится) и челленджи на цепочки
export default class Codex extends Phaser.Scene {
  constructor() {
    super('Codex');
  }

  init(data) {
    this.tab = data?.tab ?? import.meta.env.VITE_TAB ?? 'items'; // VITE_TAB — только для скриншотов
  }

  create() {
    const { width: W, height: H } = this.scale;
    const T = safeTop(this);
    const save = loadSave();
    this.save = save;
    addBackground(this, levels[levelIndex(save.maxLevel)].id);
    this.add.rectangle(W / 2, H / 2, W, H, 0x0d0624, 0.82);
    addMuteButton(this, W - 12, 12);

    this.add
      .text(W / 2, T + 34, t('codexTitle'), {
        fontFamily: FONT, fontSize: '34px', fontStyle: 'bold', color: '#ff5fb8', stroke: '#3ddc84', strokeThickness: 4,
      })
      .setOrigin(0.5);

    // вкладки
    const tabs = [['items', t('tabItems')], ['challenges', t('tabChallenges')]];
    tabs.forEach(([id, label], i) => {
      const on = this.tab === id;
      const x = W / 2 + (i ? 1 : -1) * 92;
      const bg = this.add.rectangle(x, T + 86, 176, 42, on ? 0xffe066 : 0x2a1d55).setStrokeStyle(3, 0x000000);
      this.add
        .text(x, T + 86, label, { fontFamily: FONT, fontSize: '19px', fontStyle: 'bold', color: on ? '#111111' : '#c8c0e8' })
        .setOrigin(0.5);
      bg.setInteractive({ useHandCursor: true }).on('pointerup', () => {
        if (on || this.dragged) return;
        uiTap('toggle');
        this.scene.restart({ tab: id });
      });
    });

    // прокручиваемый список
    const top = T + 120;
    const bottom = H - 96;
    this.list = this.add.container(0, top);
    const maskShape = this.make.graphics({ add: false }).fillRect(0, top, W, bottom - top); // маска в координатах экрана
    this.list.setMask(maskShape.createGeometryMask());
    // на широком экране (iPad) список — аккуратной колонкой по центру
    const CW = Math.min(W, 600);
    this.list.x = (W - CW) / 2;
    const contentH = this.tab === 'items' ? this.buildItems(CW) : this.buildChallenges(CW);
    this.minY = Math.min(top, bottom - contentH - 12);
    this.top = top;
    this.enableScroll();

    makeButton(this, H - 50, t('back'), 0xff5fb8, () => this.scene.start('Menu'), { sfx: 'back', w: 220, h: 54 });
    this.input.keyboard.on('keydown-ESC', () => this.scene.start('Menu'));
  }

  known(def) {
    if (this.save.seen[def.id] || this.save.chains[def.id]) return true;
    if (!def.levels) return true; // встречаются везде — их видел каждый
    // предметы уровней, до которых уже доходил
    const first = Math.min(...def.levels.map((id) => levels.findIndex((l) => l.id === id)));
    return first <= this.save.maxLevel;
  }

  places(def) {
    if (!def.levels) return t('everywhere');
    return def.levels.map((id) => levels.find((l) => l.id === id)?.name ?? id).join(', ');
  }

  icon(def, x, y, known) {
    const glow = this.add.image(x, y, 'glow').setTint(isVibe(def) ? 0x39ff88 : 0xff3355).setScale(0.75).setAlpha(known ? 0.5 : 0.15);
    const img = this.add.image(x, y, def.sprite);
    const s = Math.min(1, 56 / Math.max(img.width, img.height));
    img.setScale(s);
    if (!known) img.setTintFill(0x1a1033).setAlpha(0.9);
    this.list.add([glow, img]);
  }

  text(x, y, s, style) {
    const o = this.add.text(x, y, s, { fontFamily: FONT, ...style });
    this.list.add(o);
    return o;
  }

  header(y, label, color, W) {
    this.list.add(this.add.rectangle(W / 2, y + 18, W - 32, 34, 0x000000, 0.35));
    this.text(28, y + 6, label, { fontSize: '19px', fontStyle: 'bold', color });
    return y + 44;
  }

  buildItems(W) {
    let y = 4;
    const groups = [
      [t('secVibe'), '#39ff88', items.filter(isVibe)],
      [t('secCringe'), '#ff5f6d', items.filter((d) => !isVibe(d))],
    ];
    for (const [label, color, list] of groups) {
      y = this.header(y, label, color, W);
      for (const def of list) {
        const known = this.known(def);
        this.icon(def, 52, y + ROW_H / 2 - 6, known);
        this.text(96, y + 2, known ? def.name : t('unknown'), { fontSize: '18px', fontStyle: 'bold', color, wordWrap: { width: W - 116 } });
        const desc = this.text(96, y + 26, known ? def.desc : t('unknownDesc'), {
          fontSize: '14px', color: '#e8e2ff', wordWrap: { width: W - 116 }, lineSpacing: 2,
        });
        if (known) this.text(96, Math.max(y + 64, y + 30 + desc.height), t('where', { places: this.places(def) }), { fontSize: '12px', color: '#8f86b8' });
        y += Math.max(ROW_H, 52 + desc.height);
      }
      y += 10;
    }
    return y;
  }

  buildChallenges(W) {
    let y = 4;
    const vibes = items.filter(isVibe);
    const got = [0, 0, 0];
    vibes.forEach((d) => {
      const m = medalCount(d, this.save.chains[d.id] ?? 0);
      for (let i = 0; i < m; i++) got[i]++;
    });
    const intro = this.text(W / 2, y, t('chIntro'), {
      fontSize: '15px', color: '#e8e2ff', align: 'center', wordWrap: { width: W - 56 }, lineSpacing: 3,
    }).setOrigin(0.5, 0);
    y += intro.height + 10;
    this.text(W / 2, y, t('chTotal', { g: got[2], s: got[1], b: got[0], all: vibes.length }), {
      fontSize: '18px', fontStyle: 'bold', color: '#ffe680',
    }).setOrigin(0.5, 0);
    y += 38;

    for (const def of vibes) {
      const known = this.known(def);
      const best = this.save.chains[def.id] ?? 0;
      const m = medalCount(def, best);
      const [a, b, c] = tiers(def);
      if (m === 3) this.list.add(this.add.rectangle(W / 2, y + 36, W - 24, 72, 0xffe066, 0.12).setStrokeStyle(2, 0xffe066, 0.5));
      this.icon(def, 52, y + 36, known);
      this.text(96, y + 6, known ? def.name : t('unknown'), { fontSize: '18px', fontStyle: 'bold', color: '#39ff88', wordWrap: { width: W - 230 } });
      this.text(96, y + 32, t('chTiers', { a, b, c }), { fontSize: '14px', color: '#c8c0e8' });
      this.text(96, y + 52, best ? t('chRecord', { n: best }) : t('chNone'), { fontSize: '13px', color: best ? '#ffe680' : '#8f86b8' });
      const medals = MEDALS.map((md, i) => (i < m ? md : '○')).join('');
      this.text(W - 20, y + 24, medals, { fontSize: '24px' }).setOrigin(1, 0).setAlpha(m ? 1 : 0.35);
      y += 80;
    }
    return y;
  }

  // прокрутка пальцем (с инерцией) и колесом
  enableScroll() {
    let lastY = 0;
    let vel = 0;
    let down = false;
    let moved = 0;
    const clamp = (v) => Phaser.Math.Clamp(v, this.minY, this.top);
    this.input.on('pointerdown', (p) => {
      down = true;
      moved = 0;
      lastY = p.y;
      vel = 0;
      this.dragged = false;
    });
    this.input.on('pointermove', (p) => {
      if (!down || !p.isDown) return;
      const dy = p.y - lastY;
      lastY = p.y;
      moved += Math.abs(dy);
      if (moved > 8) this.dragged = true;
      vel = dy;
      this.list.y = clamp(this.list.y + dy);
    });
    this.input.on('pointerup', () => {
      down = false;
    });
    this.input.on('wheel', (p, o, dx, dy) => {
      this.list.y = clamp(this.list.y - dy * 0.6);
    });
    this.events.on('update', () => {
      if (down || Math.abs(vel) < 0.2) return;
      vel *= 0.92;
      this.list.y = clamp(this.list.y + vel);
    });
  }
}
