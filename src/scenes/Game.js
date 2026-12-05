import Phaser from 'phaser';
import { heroes, items, slang, levels, friends as friendsData, t } from '../i18n.js';
import { sound } from '../audio.js';
import { buzz } from '../native.js';
import { addBackground, addMuteButton, safeTop, uiTap, GROUND_H } from '../ui.js';
import { FONT, pick, weightedPick } from '../util.js';
import { MEDALS, tiers, medalCount, recordChain, markSeen } from '../challenges.js';
import { loadSave, writeSave } from '../storage.js';

const BOOST_EVERY = 5; // каждые N банок — буст
const JITTER_STREAK = 4; // N банок подряд без еды — тряска
const MS = { boost: 4000, jitter: 2500, invuln: 4000, double: 5000, magnet: 5000, party: 6000 };
const FRIEND_SLOTS = [-52, 52, -100]; // где кореша стоят относительно героя
const PARTY_COLORS = [0xff3fa4, 0x2de2ff, 0xffe600, 0x39ff88, 0xb18cff];
const SLOWMO = 0.35;
const BODY_H = 45; // от ступней до «центра» героя — для столкновений
const PAD_H = 120; // полоса управления внизу: палец там, герой выше и его видно
const TOUCH_SENS = 1.4; // палец сдвинулся на 10px — герой на 14px
const STUN_MS = 1000; // головокружение после кринжа: всё замирает
const GRACE_MS = 700; // после головокружения — неуязвимость, чтобы не словить кринж сразу
const FOOD_SOUND = { chips: 'crunch' };
const EFFECT_SOUND = { heal: 'heal', invuln: 'invuln', double: 'double', magnet: 'magnet' };

export default class Game extends Phaser.Scene {
  constructor() {
    super('Game');
  }

  init(data) {
    this.startData = data; // для «Заново» из паузы
    this.paused = false;
    this.hero = heroes.find((h) => h.id === data.heroId) ?? heroes[0];
    this.score = 0;
    this.lives = this.hero.lives;
    this.cans = 0;
    this.canStreak = 0;
    this.chain = { id: null, n: 0 }; // челлендж: один и тот же вайб подряд
    this.bestChain = { id: null, n: 0 };
    this.elapsed = 0;
    this.spawnIn = 600;
    this.until = { boost: 0, jitter: 0, invuln: 0, double: 0, magnet: 0, party: 0, grace: 0 };
    this.stunLeft = 0;
    this.dizzyStars = [];
    this.friends = [];
    this.wasParty = false;
    this.items = [];
    this.over = false;
    this.targetX = null;
    this.drag = null;
    this.saySlot = 0;
    this.wasBoost = false;
    this.running = false;
    this.hurtUntil = 0;
    this.cheerUntil = 0;
    this.dustIn = 0;
    this.test = !!data.test;
    this.startLevelIdx = data.startLevel | 0;
    this.levelIdx = Math.max(0, Math.min(levels.length - 1, data.startLevel | 0));
    this.score = levels[this.levelIdx].minScore; // чтобы следующий уровень наступал как обычно
  }

  get level() {
    return levels[this.levelIdx];
  }

  create() {
    const { width: W, height: H } = this.scale;
    this.W = W;
    this.H = H;
    // Поле шире телефонного (iPad, альбомное окно): герой бегает быстрее, предметов больше —
    // чтобы играть было так же, как на телефоне, а не бегать через полэкрана.
    const wide = Math.max(1, W / 480);
    this.moveMul = wide ** 0.8;
    this.spawnMul = wide ** 0.6;
    this.touchSens = TOUCH_SENS * Math.sqrt(wide);
    // Скорость падения — от высоты поля: предмет летит до героя столько же времени, сколько на iPhone
    // (там поле ~1040 по высоте). Иначе на компьютере и iPad (854) всё падает заметно быстрее.
    this.fallMul = Phaser.Math.Clamp(H / 1040, 0.75, 1.06);

    this.FLOOR = H - PAD_H - GROUND_H; // верх дороги, по которой бегает герой
    this.bg = addBackground(this, this.level.id, PAD_H);

    // полоса управления
    this.add.rectangle(W / 2, H - PAD_H / 2, W, PAD_H, 0x000000, 0.35).setDepth(-6);
    this.add.rectangle(W / 2, H - PAD_H, W, 2, 0xffffff, 0.25).setDepth(-6);
    this.padHint = this.add
      .text(W / 2, H - PAD_H / 2, t('padHint'), {
        fontFamily: FONT, fontSize: '16px', color: '#ffffff', stroke: '#000000', strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setAlpha(0.55)
      .setDepth(-5);
    this.FEET_Y = this.FLOOR + 6;
    this.playerShadow = this.add.image(W / 2, this.FLOOR + 2, 'shadow').setDepth(2.5);
    this.player = this.add
      .sprite(W / 2, this.FEET_Y, `hero-${this.hero.id}`)
      .setOrigin(0.5, 1)
      .setDepth(3)
      .play(`idle-${this.hero.id}`);

    this.dust = this.add.particles(0, 0, 'dust', {
      lifespan: 420, speedX: { min: -25, max: 25 }, speedY: { min: -35, max: -10 },
      scale: { start: 0.7, end: 0 }, alpha: { start: 0.45, end: 0 }, tint: 0xd9c8b0, emitting: false,
    }).setDepth(2.6);
    this.twinkles = this.add.particles(0, 0, 'star', {
      lifespan: 520, scale: { start: 0.9, end: 0 }, alpha: { start: 1, end: 0 }, rotate: { min: 0, max: 90 }, emitting: false,
    }).setDepth(2.2);

    this.magnetRing = this.add.circle(0, 0, 70).setStrokeStyle(3, 0xfff3c4, 0.7).setDepth(2).setVisible(false);
    this.tweens.add({ targets: this.magnetRing, scale: { from: 0.8, to: 1.15 }, alpha: { from: 1, to: 0.4 }, duration: 450, yoyo: true, repeat: -1 });

    this.sparks = this.add.particles(0, 0, 'spark', {
      speed: { min: 80, max: 260 }, lifespan: 500, scale: { start: 1.2, end: 0 }, gravityY: 400, emitting: false,
    }).setDepth(4);

    this.overlays = {
      double: this.add.rectangle(W / 2, H / 2, W, H, 0xff2200, 0.15).setDepth(5).setVisible(false),
      boost: this.add.rectangle(W / 2, H / 2, W, H, 0x4466ff, 0.18).setDepth(5).setVisible(false),
      party: this.add.rectangle(W / 2, H / 2, W, H, 0xff3fa4, 0.16).setDepth(5).setVisible(false),
    };

    const hud = { fontFamily: FONT, fontSize: '22px', color: '#ffffff', stroke: '#000000', strokeThickness: 4 };
    const T = safeTop(this); // под вырезом iPhone
    this.scoreText = this.add.text(16, 14 + T, '', hud).setDepth(10);
    this.livesText = this.add.text(W - 96, 16 + T, '', { ...hud, fontSize: '20px' }).setOrigin(1, 0).setDepth(10);
    this.canText = this.add.text(16, 48 + T, '', { ...hud, fontSize: '17px', color: '#39ff88' }).setDepth(10);
    this.statusText = this.add
      .text(W / 2, 96 + T, '', { ...hud, fontSize: '18px', color: '#ffe600' })
      .setOrigin(0.5, 0)
      .setDepth(10);
    this.levelText = this.add.text(16, 74 + T, '', { ...hud, fontSize: '15px', color: '#c8c0e8' }).setDepth(10);
    this.chainText = this.add.text(W - 16, 54 + T, '', { ...hud, fontSize: '16px', color: '#ffe680' }).setOrigin(1, 0).setDepth(10);
    addMuteButton(this, W - 10, 12);

    // пауза: кнопка, Esc/P, и сама — если свернули приложение или ушли со вкладки
    const pauseBtn = this.add
      .text(W - 52, 12 + T, '⏸', { fontFamily: FONT, fontSize: '26px', padding: { x: 6, y: 2 } })
      .setOrigin(1, 0)
      .setDepth(30)
      .setInteractive({ useHandCursor: true });
    pauseBtn.on('pointerdown', (p, lx, ly, e) => {
      e.stopPropagation();
      if (this.over) return;
      uiTap('button');
      this.pauseGame();
    });
    this.input.keyboard.on('keydown-ESC', () => this.pauseGame());
    this.input.keyboard.on('keydown-P', () => this.pauseGame());
    const onHide = () => document.hidden && this.pauseGame();
    document.addEventListener('visibilitychange', onHide);
    this.events.once('shutdown', () => document.removeEventListener('visibilitychange', onHide));
    this.events.on('resume', () => this.onResume());
    if (import.meta.env.VITE_AUTOPAUSE) this.time.delayedCall(2500, () => this.pauseGame()); // только для скриншотов

    this.keys = this.input.keyboard.addKeys('LEFT,RIGHT,A,D');
    // управление «как трекпад»: палец где угодно, герой повторяет сдвиг пальца
    this.input.on('pointerdown', (p) => {
      this.drag = { startX: p.x, fromX: this.player.x };
      this.targetX = this.player.x;
      if (this.padHint.alpha > 0.2) this.tweens.add({ targets: this.padHint, alpha: 0.18, duration: 600 });
    });
    this.input.on('pointermove', (p) => {
      if (!p.isDown || !this.drag) return;
      this.targetX = Phaser.Math.Clamp(this.drag.fromX + (p.x - this.drag.startX) * this.touchSens, 30, this.W - 30);
    });
    this.input.on('pointerup', () => {
      this.drag = null;
      this.targetX = null;
    });

    sound.setBpm(this.level.bpm);
    sound.startMusic('game');
    this.events.once('shutdown', () => sound.stopMusic());

    this.updateHud();
    this.banner();
    // первые три забега — подсказка, что зелёное ловим, а красное обходим
    const save = loadSave();
    if (save.hints < 3) {
      if (!this.test) writeSave({ ...save, hints: save.hints + 1 });
      this.time.delayedCall(1900, () => this.hint());
    }
  }

  hint() {
    if (this.over) return;
    const { W, H } = this;
    const style = (color) => ({ fontFamily: FONT, fontSize: '24px', fontStyle: 'bold', color, stroke: '#000000', strokeThickness: 6 });
    const c = this.add.container(W / 2, H * 0.36).setDepth(25);
    const row = (y, sprite, tint, text, color, bad) => {
      const x = -140;
      c.add(this.add.image(x, y, 'glow').setTint(tint).setAlpha(0.8).setScale(0.75));
      c.add(this.add.image(x, y, sprite).setScale(0.8));
      c.add(this.add.image(x, y, bad ? 'nope' : 'okring').setTint(tint).setScale(0.8));
      c.add(this.add.text(x + 38, y, text, style(color)).setOrigin(0, 0.5));
    };
    row(-34, 'can', 0x4dff94, t('hintVibe'), '#4dff94', false);
    row(34, 'call', 0xff2244, t('hintCringe'), '#ff5a6e', true);
    c.setAlpha(0).setScale(0.7);
    this.tweens.chain({
      targets: c,
      tweens: [
        { scale: 1, alpha: 1, duration: 280, ease: 'Back.easeOut' },
        { alpha: 0, y: c.y - 30, delay: 2600, duration: 400 },
      ],
      onComplete: () => c.destroy(),
    });
  }

  active(k) {
    return this.elapsed < this.until[k];
  }

  update(_, delta) {
    if (this.over || this.paused) return; // после нажатия паузы кадр не доигрываем (Phaser ставит паузу только после кадра)
    if (this.stunLeft > 0) {
      this.updateStun(delta);
      return;
    }
    const dt = delta / 1000;
    this.elapsed += delta;

    this.movePlayer(dt);
    this.updateFriends(dt);

    this.score += dt * 2 * (this.active('double') ? 2 : 1); // очки за выживание

    const party = this.active('party');
    if (party !== this.wasParty) {
      this.wasParty = party;
      sound.setParty(party);
      if (!party) this.endParty();
    }
    if (party) {
      this.overlays.party.setFillStyle(PARTY_COLORS[Math.floor(this.elapsed / 150) % PARTY_COLORS.length], 0.16);
      if (Math.random() < dt * 8) this.burst(Phaser.Math.Between(0, this.W), Phaser.Math.Between(0, this.H * 0.4), Phaser.Utils.Array.GetRandom(PARTY_COLORS), 6);
    }
    this.overlays.party.setVisible(party);

    const next = levels[this.levelIdx + 1];
    if (next && this.score >= next.minScore) this.levelUp();

    const boost = this.active('boost');
    if (boost !== this.wasBoost) {
      this.wasBoost = boost;
      sound.setSlowmo(boost);
    }
    const slow = boost ? SLOWMO : 1;
    this.spawnIn -= delta * slow;
    if (this.spawnIn <= 0) {
      this.spawn();
      this.spawnIn = Math.max(240, 850 - (this.elapsed / 1000) * 10) / this.level.speed / this.spawnMul;
    }

    const px = this.player.x;
    const py = this.player.y - BODY_H;
    const magnet = this.active('magnet');
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.obj.y += it.vy * slow * dt;
      if (magnet && it.def.kind !== 'cringe') {
        // «реки» тянут всё хорошее (и банки — осторожно с тряской)
        const k = Math.min(1, 6 * dt * slow);
        it.baseX += (px - it.baseX) * k;
        if (it.obj.y > 0) it.obj.y += (py - it.obj.y) * k * 0.6;
      }
      const ph = this.elapsed / 280 + it.phase;
      if (it.def.kind === 'cringe') {
        it.obj.x = it.baseX;
        it.obj.angle += it.spin * slow * dt;
        it.glow.setAlpha(0.7 + Math.sin(ph * 2) * 0.2);
        it.ring.setPosition(it.obj.x, it.obj.y).setScale(1 + Math.sin(ph * 2.4) * 0.07);
      } else {
        it.obj.x = it.baseX + Math.sin(ph) * 7;
        it.obj.angle = Math.sin(ph) * 10;
        it.glow.setAlpha((it.rare ? 0.9 : 0.75) + Math.sin(ph * 1.5) * 0.12);
        it.ring.setPosition(it.obj.x, it.obj.y).setScale(1 + Math.sin(ph * 1.5) * 0.05);
      }
      it.glow.setPosition(it.obj.x, it.obj.y);
      if (it.def.kind !== 'cringe' && (it.tw -= dt) <= 0) {
        it.tw = it.rare ? 0.11 : 0.3; // у всего вайба искорки, у редкого — гуще
        this.twinkles.emitParticleAt(it.obj.x + Phaser.Math.Between(-20, 20), it.obj.y + Phaser.Math.Between(-20, 20));
      }
      const hitPlayer = Math.abs(it.obj.x - px) < 36 && Math.abs(it.obj.y - py) < 48;
      // кореша ловят всё, кроме кринжа (кринж пролетает сквозь них)
      const hitFriend = it.def.kind !== 'cringe' && this.friends.some((f) => Math.abs(it.obj.x - f.sprite.x) < 28 && Math.abs(it.obj.y - (f.sprite.y - 38)) < 42);
      if (hitPlayer || hitFriend) {
        this.items.splice(i, 1);
        this.collect(it);
        it.obj.destroy();
        it.glow.destroy();
        it.ring?.destroy();
        if (this.over) return;
      } else if (it.obj.y > this.FLOOR + 4) {
        // упал на землю: подпрыгнул и растаял
        this.items.splice(i, 1);
        this.tweens.add({ targets: [it.glow, it.ring].filter(Boolean), alpha: 0, duration: 200, onComplete: () => { it.glow.destroy(); it.ring?.destroy(); } });
        this.tweens.chain({
          targets: it.obj,
          tweens: [
            { y: it.obj.y - 16, angle: it.obj.angle + 20, duration: 130, ease: 'Quad.easeOut' },
            { y: it.obj.y + 2, alpha: 0, scale: 0.6, duration: 220, ease: 'Quad.easeIn' },
          ],
          onComplete: () => it.obj.destroy(),
        });
      }
    }

    // лёгкий параллакс от положения героя
    this.bg.parallax(this.player.x - this.W / 2);

    const blink = (this.active('invuln') || this.active('grace')) && Math.floor(this.elapsed / 100) % 2;
    // в прыжке тень меньше
    this.playerShadow.setScale(Math.max(0.5, 1 - (this.FEET_Y - this.player.y) / 90));
    this.player.setAlpha(blink ? 0.4 : 1);
    this.magnetRing.setVisible(magnet).setPosition(px, py);
    this.overlays.double.setVisible(this.active('double'));
    this.overlays.boost.setVisible(boost);
    this.statusText.setText(
      [
        boost && t('stBoost'),
        this.active('jitter') && t('stJitter'),
        this.active('invuln') && t('stInvuln'),
        this.active('double') && t('stDouble'),
        magnet && t('stMagnet'),
        party && t('stParty'),
      ]
        .filter(Boolean)
        .join('   '),
    );
    this.updateHud();
  }

  movePlayer(dt) {
    let dir = 0;
    if (this.keys.LEFT.isDown || this.keys.A.isDown) dir -= 1;
    if (this.keys.RIGHT.isDown || this.keys.D.isDown) dir += 1;
    if (dir === 0 && this.targetX !== null) {
      const diff = this.targetX - this.player.x;
      dir = Math.abs(diff) < 6 ? 0 : Math.sign(diff) * Math.min(1, Math.abs(diff) / (40 * this.moveMul));
    }
    if (this.active('jitter')) {
      dir = -dir; // управление «плывёт»
      this.player.x += (Math.random() - 0.5) * 14;
    }
    this.player.x = Phaser.Math.Clamp(this.player.x + dir * this.hero.speed * this.moveMul * dt, 30, this.W - 30);

    const id = this.hero.id;
    const moving = Math.abs(dir) > 0.1;
    if (moving) {
      const left = dir < 0;
      if (this.running && left !== this.player.flipX) this.squash(0.82, 1.08); // разворот
      this.player.setFlipX(left);
    }
    if (this.elapsed >= this.hurtUntil && this.elapsed >= this.cheerUntil) this.player.play(moving ? `run-${id}` : `idle-${id}`, true);
    this.running = moving;

    // наклон в сторону бега (поворот вокруг ступней)
    if (this.elapsed >= this.hurtUntil) {
      const lean = moving ? dir * 8 : 0;
      this.player.angle += (lean - this.player.angle) * Math.min(1, 10 * dt);
    }

    // пыль из-под кед
    if (moving && (this.dustIn -= dt) <= 0) {
      this.dustIn = 0.08;
      this.dust.emitParticleAt(this.player.x - Math.sign(dir) * 14, this.FEET_Y - 6);
    }
    this.playerShadow.x = this.player.x;
  }

  pauseGame() {
    if (this.over || this.paused) return;
    this.paused = true;
    sound.stopMusic();
    this.scene.launch('Pause', { score: this.score, levelName: this.level.name, restartData: this.startData });
    this.scene.pause();
  }

  onResume() {
    this.paused = false;
    // палец могли отпустить, пока игра стояла
    this.drag = null;
    this.targetX = null;
    sound.setBpm(this.level.bpm);
    sound.startMusic();
    sound.setSlowmo(this.stunLeft > 0 || this.active('boost'));
    sound.setParty(this.active('party'));
  }

  // радостный прыжок после вайба
  hop(big = false) {
    if (this.over) return;
    if (this.hopTween) this.hopTween.stop();
    const h = big ? 48 : 30;
    // в прыжке — руки вверх
    this.cheerUntil = this.elapsed + 330;
    if (this.elapsed >= this.hurtUntil) this.player.stop().setTexture(`hero-${this.hero.id}-cheer`);
    this.hopTween = this.tweens.chain({
      targets: this.player,
      tweens: [
        { y: this.FEET_Y - h, scaleY: 1.08, scaleX: 0.94, duration: 170, ease: 'Quad.easeOut' },
        { y: this.FEET_Y, scaleY: 1, scaleX: 1, duration: 160, ease: 'Quad.easeIn' },
      ],
      onComplete: () => this.squash(1.18, 0.84),
    });
    this.friends.forEach((f, i) => {
      this.tweens.add({ targets: f, hopY: { from: 0, to: h * 0.7 }, duration: 160, delay: 70 * (i + 1), yoyo: true, ease: 'Quad.easeOut' });
    });
  }

  // головокружение: мир замирает, над головой кружатся звёздочки
  stun() {
    this.stunLeft = STUN_MS;
    if (this.hopTween) this.hopTween.stop();
    this.player.y = this.FEET_Y;
    this.player.stop().setTexture(`hero-${this.hero.id}-hurt`);
    this.friends.forEach((f) => f.sprite.anims.pause());
    sound.setSlowmo(true);
    this.dizzyStars = [0, 1, 2].map(() => this.add.image(0, 0, 'star').setTint(0xffe600));
    this.dizzyStars.forEach((s) => this.tweens.add({ targets: s, scale: { from: 0, to: 0.9 }, duration: 200 }));
  }

  updateStun(delta) {
    this.stunLeft -= delta;
    const t = this.time.now / 1000;
    const hx = this.player.x;
    const hy = this.player.y - 92;
    this.dizzyStars.forEach((s, i) => {
      const a = t * 7 + (i * Math.PI * 2) / 3;
      s.setPosition(hx + Math.cos(a) * 24, hy + Math.sin(a) * 7);
      s.setDepth(Math.sin(a) > 0 ? 3.1 : 2.9); // звёздочки то перед головой, то за ней
      s.angle += 8;
    });
    this.player.angle = Math.sin(t * 9) * 9; // покачивается
    this.playerShadow.x = this.player.x;
    if (this.stunLeft <= 0) this.endStun();
  }

  endStun() {
    this.stunLeft = 0;
    this.dizzyStars.forEach((s) => s.destroy());
    this.dizzyStars = [];
    this.friends.forEach((f) => f.sprite.anims.resume());
    sound.setSlowmo(this.active('boost'));
    this.until.grace = this.elapsed + GRACE_MS;
    this.hurtUntil = this.elapsed + 120;
    this.player.angle = 0;
  }

  hurt(fromX) {
    const id = this.hero.id;
    this.hurtUntil = this.elapsed + 420;
    this.player.stop().setTexture(`hero-${id}-hurt`).setTintFill(0xffffff);
    this.time.delayedCall(90, () => this.player.clearTint());
    // отдача от удара
    const push = Math.sign(this.player.x - fromX) || 1;
    this.tweens.add({
      targets: this.player,
      x: Phaser.Math.Clamp(this.player.x + push * 22, 30, this.W - 30),
      angle: push * 14,
      duration: 160,
      ease: 'Quad.easeOut',
    });
  }

  spawn() {
    const t = this.elapsed / 1000;
    // со временем кринжа становится больше
    const canFriend = this.friends.length < FRIEND_SLOTS.length && !this.active('party');
    const pool = items
      .filter((d) => !d.levels || d.levels.includes(this.level.id))
      .filter((d) => d.kind !== 'friend' || canFriend)
      .map((d) => ({ d, w: d.kind === 'cringe' ? d.weight * (1 + t / 45) : d.weight }));
    const def = weightedPick(pool).d;
    if (!this.test) markSeen(def.id);
    const x = Phaser.Math.Between(30, this.W - 30);
    const good = def.kind !== 'cringe';
    const rare = good && def.weight <= 3;
    // кринж — красный, вайб — зелёный (редкий — золотой): видно с первого взгляда, что есть что
    const glowTint = !good ? 0xff2244 : rare ? 0xffe680 : 0x4dff94;
    const glow = this.add.image(x, -30, 'glow').setDepth(1.9).setTint(glowTint).setScale(0);
    const obj = this.add.image(x, -30, def.sprite).setDepth(2).setScale(0);
    this.tweens.add({ targets: obj, scale: 1, duration: 240, ease: 'Back.easeOut' });
    this.tweens.add({ targets: glow, scale: !good ? 1.0 : rare ? 1.15 : 0.9, duration: 240 });
    // зелёный круг — лови, красный перечёркнутый — уворачивайся
    const ring = this.add.image(x, -30, good ? 'okring' : 'nope').setDepth(1.95).setTint(glowTint).setAlpha(0.9).setScale(0);
    this.tweens.add({ targets: ring, scale: 1, duration: 240, ease: 'Back.easeOut' });
    const base = Math.min(600, (190 + t * 6) * this.level.speed);
    this.items.push({
      def,
      obj,
      glow,
      ring,
      rare,
      baseX: x,
      phase: Math.random() * Math.PI * 2,
      tw: 0,
      vy: base * this.fallMul * Phaser.Math.FloatBetween(0.85, 1.2),
      spin: good ? 0 : Phaser.Math.Between(-90, 90),
    });
  }

  burst(x, y, color, n = 12) {
    this.sparks.particleTint = color;
    this.sparks.explode(n, x, y);
  }

  squash(sx = 1.15, sy = 0.88) {
    if (this.squashTween) this.squashTween.stop();
    this.player.setScale(1);
    this.squashTween = this.tweens.add({ targets: this.player, scaleX: sx, scaleY: sy, duration: 70, yoyo: true });
  }

  // копия предмета улетает в счётчик HUD, счётчик подпрыгивает
  flyToHud(obj, hudText) {
    const ghost = this.add.image(obj.x, obj.y, obj.texture.key).setDepth(11);
    this.tweens.add({
      targets: ghost,
      x: hudText.x + 12,
      y: hudText.y + 10,
      scale: 0.45,
      angle: 360,
      duration: 420,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        ghost.destroy();
        this.pop(hudText);
      },
    });
  }

  pop(target) {
    this.tweens.killTweensOf(target);
    target.setScale(1);
    this.tweens.add({ targets: target, scale: 1.25, duration: 90, yoyo: true, ease: 'Quad.easeOut' });
  }

  collect({ def, obj }) {
    const now = this.elapsed;
    const { x, y } = obj;
    const phrase = (fallback) => pick(def.phrases?.length ? def.phrases : fallback);

    if (def.kind === 'cringe') {
      if (this.active('grace')) {
        this.burst(x, y, 0xffffff, 6);
        return;
      }
      if (this.active('invuln')) {
        this.addScore(5);
        sound.play('catch');
        this.burst(x, y, 0xffe600);
        this.say(pick(slang.invulnHit), x, y, '#ffe600');
        return;
      }
      if (this.friends.length) {
        // кореш принимает кринж на себя
        this.burst(x, y, 0xff3b3b, 14);
        this.cameras.main.shake(120, 0.006);
        this.say(phrase(slang.hitCringe), x, y, '#ff4d4d');
        this.friendLeaves(pick(slang.friendLeave));
        this.breakChain();
        return;
      }
      this.lives--;
      this.breakChain();
      sound.play('cringe');
      buzz('hit');
      this.hurt(x);
      this.pop(this.livesText);
      this.burst(x, y, 0xff3b3b, 18);
      this.cameras.main.shake(200, 0.012);
      this.cameras.main.flash(150, 255, 0, 0);
      this.say(phrase(slang.hitCringe), x, y, '#ff4d4d');
      if (this.lives <= 0) this.gameOver();
      else this.stun();
      return;
    }

    this.squash();
    this.bumpChain(def, x, y);

    if (def.kind === 'friend') {
      this.addFriend(x, y);
      this.hop(true);
      return;
    }

    if (def.kind === 'can') {
      this.cans++;
      this.canStreak++;
      buzz('tap');
      this.flyToHud(obj, this.canText);
      this.addScore(def.points);
      this.burst(x, y, 0x39ff88);
      if (this.canStreak >= JITTER_STREAK) {
        this.canStreak = 0;
        this.until.jitter = now + MS.jitter;
        sound.play('jitter');
        this.cameras.main.shake(MS.jitter, 0.004);
        this.say(pick(slang.jitter), x, y, '#ff9900');
      } else if (this.cans % BOOST_EVERY === 0) {
        this.until.boost = now + MS.boost;
        sound.play('boost');
        this.say(pick(slang.boost), x, y, '#39ff88');
      } else {
        sound.play('can');
        this.say(`+${def.points}`, x, y, '#39ff88', true);
      }
      if (this.elapsed >= this.until.jitter) this.hop(this.active('boost'));
      return;
    }

    // еда
    this.canStreak = 0;
    this.addScore(def.points);
    this.pop(this.scoreText);
    this.hop(def.weight <= 3 || !!def.effect);
    this.burst(x, y, 0xffd76b);
    sound.play(EFFECT_SOUND[def.effect] ?? FOOD_SOUND[def.id] ?? 'catch');
    switch (def.effect) {
      case 'heal':
        this.lives = Math.min(this.hero.lives, this.lives + 1);
        this.say(phrase(slang.heal), x, y, '#ffffff');
        break;
      case 'invuln':
        this.until.invuln = now + MS.invuln;
        this.say(phrase(slang.invuln), x, y, '#ffe600');
        break;
      case 'magnet':
        this.until.magnet = now + MS.magnet;
        this.say(phrase(slang.magnet), x, y, '#fff3c4');
        break;
      case 'double':
        this.until.double = now + MS.double;
        this.say(phrase(slang.double), x, y, '#ff5533');
        break;
      default:
        this.say(phrase(slang.goodCatch), x, y, '#ffffff');
    }
  }

  // ---------- челленджи: цепочки одного предмета ----------

  bumpChain(def, x, y) {
    const c = this.chain;
    if (c.id === def.id) c.n++;
    else Object.assign(c, { id: def.id, n: 1 });
    if (c.n > this.bestChain.n) this.bestChain = { id: c.id, n: c.n };
    if (c.n < 2) {
      this.chainText.setText('');
      return;
    }
    this.chainText.setText(t('chain', { name: def.name, n: c.n }));
    this.pop(this.chainText);
    if (c.n >= 3) this.addScore(5 * (c.n - 2)); // бонус за длинную цепочку
    // новая медаль (в тестовом забеге — без сохранения)
    const medal = this.test ? (tiers(def).includes(c.n) ? medalCount(def, c.n) : 0) : recordChain(def, c.n);
    if (medal) {
      this.time.delayedCall(250, () => {
        sound.play('levelup');
        buzz('success');
        this.say(t('chainMedal', { medal: MEDALS[medal - 1], name: def.name, n: c.n }), this.W / 2, y - 60, '#ffe680');
      });
    }
  }

  breakChain() {
    this.chain = { id: null, n: 0 };
    this.chainText.setText('');
  }

  // ---------- кореша и туса ----------

  addFriend(x, y) {
    const usedSlots = this.friends.map((f) => f.slot);
    const slot = FRIEND_SLOTS.findIndex((_, i) => !usedSlots.includes(i));
    if (slot < 0) {
      this.addScore(20);
      return;
    }
    const usedIdx = this.friends.map((f) => f.idx);
    const idx = friendsData.findIndex((_, i) => !usedIdx.includes(i));
    const side = FRIEND_SLOTS[slot] < 0 ? -1 : 1;
    const sx = side < 0 ? -30 : this.W + 30;
    const shadow = this.add.image(sx, this.FLOOR + 2, 'shadow').setScale(0.8).setDepth(2.4);
    const sprite = this.add
      .sprite(sx, this.FEET_Y, `hero-friend${idx}`)
      .setOrigin(0.5, 1)
      .setScale(0.85)
      .setDepth(2.9);
    this.friends.push({ sprite, shadow, idx, slot, name: friendsData[idx].name, dustIn: 0 });
    sound.play('friend');
    this.burst(x, y, 0xb18cff);
    this.say(`${friendsData[idx].name} ${pick(slang.friendJoin)}`, x, y, '#b18cff');
    if (this.friends.length === FRIEND_SLOTS.length) this.startParty();
  }

  updateFriends(dt) {
    const party = this.active('party');
    for (const f of this.friends) {
      const tx = Phaser.Math.Clamp(this.player.x + FRIEND_SLOTS[f.slot], 20, this.W - 20);
      const dx = tx - f.sprite.x;
      f.sprite.x += dx * Math.min(1, 6 * dt);
      const moving = Math.abs(dx) > 3;
      if (moving) f.sprite.setFlipX(dx < 0);
      f.sprite.play(moving ? `run-friend${f.idx}` : `idle-friend${f.idx}`, true);
      f.sprite.angle += ((moving ? Math.sign(dx) * 7 : 0) - f.sprite.angle) * Math.min(1, 10 * dt);
      if (moving && (f.dustIn -= dt) <= 0) {
        f.dustIn = 0.1;
        this.dust.emitParticleAt(f.sprite.x - Math.sign(dx) * 12, this.FEET_Y - 6);
      }
      // на тусе — пляшут
      const bounce = party ? Math.abs(Math.sin(this.elapsed / 130 + f.slot)) * 14 : 0;
      f.sprite.y = this.FEET_Y - bounce - (f.hopY || 0);
      f.shadow.x = f.sprite.x;
      f.shadow.setScale(0.8 - bounce / 40);
    }
  }

  friendLeaves(line) {
    const f = this.friends.pop();
    if (!f) return;
    sound.play('leave');
    this.say(`${f.name}: ${line}`, f.sprite.x, f.sprite.y - 100, '#c8c0e8', true);
    const out = f.sprite.x < this.W / 2 ? -40 : this.W + 40;
    f.sprite.setFlipX(out < 0).play(`run-friend${f.idx}`);
    this.tweens.add({
      targets: [f.sprite, f.shadow],
      x: out,
      duration: 700,
      onComplete: () => {
        f.sprite.destroy();
        f.shadow.destroy();
      },
    });
  }

  startParty() {
    this.until.party = this.elapsed + MS.party;
    sound.play('party');
    buzz('success');
    this.cameras.main.flash(250, 255, 63, 164);
    const t = this.add
      .text(this.W / 2, this.H * 0.4, pick(slang.party), {
        fontFamily: FONT, fontSize: '56px', fontStyle: 'bold', color: '#ffe600', stroke: '#ff3fa4', strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setDepth(25)
      .setScale(0.3);
    this.tweens.chain({
      targets: t,
      tweens: [
        { scale: 1.1, angle: -6, duration: 250, ease: 'Back.easeOut' },
        { angle: 6, duration: 200, yoyo: true, repeat: 2 },
        { alpha: 0, scale: 1.5, duration: 300 },
      ],
      onComplete: () => t.destroy(),
    });
  }

  endParty() {
    if (this.over) return;
    this.say(pick(slang.partyEnd), this.W / 2, this.H * 0.45, '#ffe600');
    this.time.delayedCall(400, () => {
      while (this.friends.length) this.friendLeaves(t('bye'));
    });
  }

  levelUp() {
    this.levelIdx++;
    this.bg.switchTo(this.level.id);
    sound.setBpm(this.level.bpm);
    sound.play('levelup');
    buzz('success');
    this.cameras.main.flash(300, 255, 255, 255);
    this.banner(pick(slang.levelUp));
  }

  banner(extra) {
    const { W, H } = this;
    const style = (size, color) => ({
      fontFamily: FONT, fontSize: size, fontStyle: 'bold', color, stroke: '#000000', strokeThickness: 6, align: 'center',
    });
    const c = this.add.container(W / 2, H * 0.36).setDepth(25);
    c.add([
      this.add.text(0, -58, t('level', { n: this.levelIdx + 1 }), style('20px', '#ffe600')).setOrigin(0.5),
      this.add.text(0, -18, this.level.name, style('34px', '#ffffff')).setOrigin(0.5),
      this.add.text(0, 22, this.level.subtitle, style('18px', '#c8c0e8')).setOrigin(0.5),
    ]);
    if (extra) c.add(this.add.text(0, 58, extra, style('18px', '#39ff88')).setOrigin(0.5));
    c.setScale(0.6).setAlpha(0);
    this.tweens.chain({
      targets: c,
      tweens: [
        { scale: 1, alpha: 1, duration: 300, ease: 'Back.easeOut' },
        { alpha: 0, y: c.y - 40, delay: 1500, duration: 400 },
      ],
      onComplete: () => c.destroy(),
    });
  }

  addScore(p) {
    this.score += p * (this.active('double') ? 2 : 1) * (this.active('party') ? 2 : 1);
  }

  updateHud() {
    this.scoreText.setText(t('score', { n: Math.floor(this.score) }));
    const l = Math.max(0, this.lives);
    this.livesText.setText('❤️'.repeat(l) + '🖤'.repeat(this.hero.lives - l));
    const toBoost = BOOST_EVERY - (this.cans % BOOST_EVERY);
    const warn = this.canStreak >= JITTER_STREAK - 1 ? t('jitterWarn') : '';
    this.levelText.setText(t('location', { name: this.level.name }));
    this.canText.setText(t('cans', { n: this.cans, left: toBoost }) + warn);
  }

  say(text, x, y, color, small = false) {
    // маленькие «+10» — прямо над головой; шутки — выше, на одной из трёх «полок»
    let ty;
    if (small) {
      ty = this.FEET_Y - 115;
    } else {
      ty = this.FLOOR - 190 - this.saySlot * 46;
      this.saySlot = (this.saySlot + 1) % 3;
    }
    const t = this.add
      .text(x, ty, text, {
        fontFamily: FONT, fontSize: small ? '20px' : '26px', fontStyle: 'bold',
        color, stroke: '#000000', strokeThickness: 5, align: 'center', wordWrap: { width: 300 },
      })
      .setOrigin(0.5)
      .setDepth(20);
    t.x = Phaser.Math.Clamp(x, t.width / 2 + 8, this.W - t.width / 2 - 8);
    t.setScale(0.4).setAngle(Phaser.Math.Between(-6, 6));
    this.tweens.chain({
      targets: t,
      tweens: [
        { scale: 1.15, duration: 130, ease: 'Back.easeOut' },
        { scale: 1, duration: 90 },
        { y: t.y - 64, alpha: 0, duration: 900, delay: 220, ease: 'Cubic.easeIn' },
      ],
      onComplete: () => t.destroy(),
    });
  }

  gameOver() {
    this.over = true;
    if (this.hopTween) this.hopTween.stop();
    this.player.y = this.FEET_Y;
    this.playerShadow.setScale(1);
    sound.stopMusic();
    sound.play('gameover');
    this.player.stop().setTexture(`hero-${this.hero.id}-hurt`).setAlpha(1).setTint(0x9a9aaa);
    this.tweens.add({ targets: this.player, angle: this.player.flipX ? -90 : 90, duration: 450, ease: 'Bounce.easeOut' });
    this.time.delayedCall(1000, () =>
      this.scene.start('GameOver', { score: Math.floor(this.score), cans: this.cans, heroId: this.hero.id, level: this.levelIdx, startLevel: this.startLevelIdx, test: this.test, chain: this.bestChain }),
    );
  }
}
