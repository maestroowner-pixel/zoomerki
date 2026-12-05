import Phaser from 'phaser';
import heroes from '../data/heroes.json';
import items from '../data/items.json';
import slang from '../data/slang.json';
import levels from '../data/levels.json';
import friendsData from '../data/friends.json';
import { sound } from '../audio.js';
import { addBackground, addMuteButton, GROUND_H } from '../ui.js';
import { FONT, pick, weightedPick } from '../util.js';

const BOOST_EVERY = 5; // каждые N банок — буст
const JITTER_STREAK = 4; // N банок подряд без еды — тряска
const MS = { boost: 4000, jitter: 2500, invuln: 4000, double: 5000, magnet: 5000, party: 6000 };
const FRIEND_SLOTS = [-52, 52, -100]; // где кореша стоят относительно героя
const PARTY_COLORS = [0xff3fa4, 0x2de2ff, 0xffe600, 0x39ff88, 0xb18cff];
const SLOWMO = 0.35;
const FOOD_SOUND = { chips: 'crunch' };
const EFFECT_SOUND = { heal: 'heal', invuln: 'invuln', double: 'double', magnet: 'magnet' };

export default class Game extends Phaser.Scene {
  constructor() {
    super('Game');
  }

  init(data) {
    this.hero = heroes.find((h) => h.id === data.heroId) ?? heroes[0];
    this.score = 0;
    this.lives = this.hero.lives;
    this.cans = 0;
    this.canStreak = 0;
    this.elapsed = 0;
    this.spawnIn = 600;
    this.until = { boost: 0, jitter: 0, invuln: 0, double: 0, magnet: 0, party: 0 };
    this.friends = [];
    this.wasParty = false;
    this.items = [];
    this.over = false;
    this.pointerX = null;
    this.wasBoost = false;
    this.running = false;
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

    this.bg = addBackground(this, this.level.id);
    this.player = this.add.sprite(W / 2, H - GROUND_H - 36, `hero-${this.hero.id}`).setDepth(3);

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
    this.scoreText = this.add.text(16, 14, '', hud).setDepth(10);
    this.livesText = this.add.text(W - 52, 16, '', { ...hud, fontSize: '20px' }).setOrigin(1, 0).setDepth(10);
    this.canText = this.add.text(16, 48, '', { ...hud, fontSize: '17px', color: '#39ff88' }).setDepth(10);
    this.statusText = this.add
      .text(W / 2, 96, '', { ...hud, fontSize: '18px', color: '#ffe600' })
      .setOrigin(0.5, 0)
      .setDepth(10);
    this.levelText = this.add.text(16, 74, '', { ...hud, fontSize: '15px', color: '#c8c0e8' }).setDepth(10);
    addMuteButton(this, W - 10, 12);

    this.keys = this.input.keyboard.addKeys('LEFT,RIGHT,A,D');
    this.input.on('pointerdown', (p) => (this.pointerX = p.x));
    this.input.on('pointermove', (p) => p.isDown && (this.pointerX = p.x));
    this.input.on('pointerup', () => (this.pointerX = null));

    sound.setBpm(this.level.bpm);
    sound.startMusic();
    this.events.once('shutdown', () => sound.stopMusic());

    this.updateHud();
    this.banner();
  }

  active(k) {
    return this.elapsed < this.until[k];
  }

  update(_, delta) {
    if (this.over) return;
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
      this.spawnIn = Math.max(240, 850 - (this.elapsed / 1000) * 10) / this.level.speed;
    }

    const { x: px, y: py } = this.player;
    const magnet = this.active('magnet');
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.obj.y += it.vy * slow * dt;
      if (magnet && it.def.kind !== 'cringe') {
        // «реки» тянут всё хорошее (и банки — осторожно с тряской)
        const k = Math.min(1, 6 * dt * slow);
        it.obj.x += (px - it.obj.x) * k;
        if (it.obj.y > 0) it.obj.y += (py - it.obj.y) * k * 0.6;
      }
      it.obj.angle += it.spin * slow * dt;
      const hitPlayer = Math.abs(it.obj.x - px) < 36 && Math.abs(it.obj.y - py) < 48;
      // кореша ловят всё, кроме кринжа (кринж пролетает сквозь них)
      const hitFriend = it.def.kind !== 'cringe' && this.friends.some((f) => Math.abs(it.obj.x - f.sprite.x) < 28 && Math.abs(it.obj.y - f.sprite.y) < 42);
      if (hitPlayer || hitFriend) {
        this.items.splice(i, 1);
        this.collect(it);
        it.obj.destroy();
        if (this.over) return;
      } else if (it.obj.y > this.H - GROUND_H + 10) {
        this.items.splice(i, 1);
        this.tweens.add({ targets: it.obj, alpha: 0, scale: 0.3, duration: 150, onComplete: () => it.obj.destroy() });
      }
    }

    // лёгкий параллакс от положения героя
    this.bg.parallax(this.player.x - this.W / 2);

    const blink = this.active('invuln') && Math.floor(this.elapsed / 100) % 2;
    this.player.setAlpha(blink ? 0.4 : 1);
    this.magnetRing.setVisible(magnet).setPosition(px, py);
    this.overlays.double.setVisible(this.active('double'));
    this.overlays.boost.setVisible(boost);
    this.statusText.setText(
      [
        boost && '⚡ БУСТ',
        this.active('jitter') && '😵 ТРЯСКА',
        this.active('invuln') && '🛡 ИММУНИТЕТ',
        this.active('double') && '🌶 x2',
        magnet && '💡 РЕКИ',
        party && '🪩 ТУСА x2',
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
    if (dir === 0 && this.pointerX !== null) {
      const diff = this.pointerX - this.player.x;
      dir = Math.abs(diff) < 6 ? 0 : Math.sign(diff) * Math.min(1, Math.abs(diff) / 40);
    }
    if (this.active('jitter')) {
      dir = -dir; // управление «плывёт»
      this.player.x += (Math.random() - 0.5) * 14;
    }
    this.player.x = Phaser.Math.Clamp(this.player.x + dir * this.hero.speed * dt, 30, this.W - 30);

    const moving = Math.abs(dir) > 0.1;
    if (moving) this.player.setFlipX(dir < 0);
    if (moving && !this.running) this.player.play(`run-${this.hero.id}`);
    if (!moving && this.running) this.player.stop().setTexture(`hero-${this.hero.id}`);
    this.running = moving;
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
    const x = Phaser.Math.Between(30, this.W - 30);
    const obj = this.add.image(x, -30, def.sprite).setDepth(2);
    const base = Math.min(600, (190 + t * 6) * this.level.speed);
    this.items.push({
      def,
      obj,
      vy: base * Phaser.Math.FloatBetween(0.85, 1.2),
      spin: def.kind === 'cringe' ? Phaser.Math.Between(-90, 90) : 0,
    });
  }

  burst(x, y, color, n = 12) {
    this.sparks.particleTint = color;
    this.sparks.explode(n, x, y);
  }

  squash() {
    this.tweens.killTweensOf(this.player);
    this.player.setScale(1);
    this.tweens.add({ targets: this.player, scaleX: 1.15, scaleY: 0.88, duration: 70, yoyo: true });
  }

  collect({ def, obj }) {
    const now = this.elapsed;
    const { x, y } = obj;
    const phrase = (fallback) => pick(def.phrases?.length ? def.phrases : fallback);

    if (def.kind === 'cringe') {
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
        return;
      }
      this.lives--;
      sound.play('cringe');
      this.burst(x, y, 0xff3b3b, 18);
      this.cameras.main.shake(200, 0.012);
      this.cameras.main.flash(150, 255, 0, 0);
      this.say(phrase(slang.hitCringe), x, y, '#ff4d4d');
      if (this.lives <= 0) this.gameOver();
      return;
    }

    this.squash();

    if (def.kind === 'friend') {
      this.addFriend(x, y);
      return;
    }

    if (def.kind === 'can') {
      this.cans++;
      this.canStreak++;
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
      return;
    }

    // еда
    this.canStreak = 0;
    this.addScore(def.points);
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
    const sprite = this.add
      .sprite(side < 0 ? -30 : this.W + 30, this.player.y + 4, `hero-friend${idx}`)
      .setScale(0.85)
      .setDepth(2.9);
    this.friends.push({ sprite, idx, slot, name: friendsData[idx].name, running: false });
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
      if (moving && !f.running) f.sprite.play(`run-friend${f.idx}`);
      if (!moving && f.running) f.sprite.stop().setTexture(`hero-friend${f.idx}`);
      f.running = moving;
      // на тусе — пляшут
      const bounce = party ? Math.abs(Math.sin(this.elapsed / 130 + f.slot)) * 12 : 0;
      f.sprite.y = this.player.y + 4 - bounce;
    }
  }

  friendLeaves(line) {
    const f = this.friends.pop();
    if (!f) return;
    sound.play('leave');
    this.say(`${f.name}: ${line}`, f.sprite.x, f.sprite.y - 60, '#c8c0e8', true);
    const out = f.sprite.x < this.W / 2 ? -40 : this.W + 40;
    f.sprite.setFlipX(out < 0).play(`run-friend${f.idx}`);
    this.tweens.add({ targets: f.sprite, x: out, duration: 700, onComplete: () => f.sprite.destroy() });
  }

  startParty() {
    this.until.party = this.elapsed + MS.party;
    sound.play('party');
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
      while (this.friends.length) this.friendLeaves('пока!');
    });
  }

  levelUp() {
    this.levelIdx++;
    this.bg.switchTo(this.level.id);
    sound.setBpm(this.level.bpm);
    sound.play('levelup');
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
      this.add.text(0, -58, `УРОВЕНЬ ${this.levelIdx + 1}`, style('20px', '#ffe600')).setOrigin(0.5),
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
    this.scoreText.setText(`Очки: ${Math.floor(this.score)}`);
    const l = Math.max(0, this.lives);
    this.livesText.setText('❤️'.repeat(l) + '🖤'.repeat(this.hero.lives - l));
    const toBoost = BOOST_EVERY - (this.cans % BOOST_EVERY);
    const warn = this.canStreak >= JITTER_STREAK - 1 ? '  ⚠️ ещё банка — тряска!' : '';
    this.levelText.setText(`📍 ${this.level.name}`);
    this.canText.setText(`⚡ ${this.cans}  · до буста: ${toBoost}${warn}`);
  }

  say(text, x, y, color, small = false) {
    const t = this.add
      .text(x, Math.min(y, this.H - 170), text, {
        fontFamily: FONT, fontSize: small ? '20px' : '26px', fontStyle: 'bold',
        color, stroke: '#000000', strokeThickness: 5, align: 'center', wordWrap: { width: 300 },
      })
      .setOrigin(0.5)
      .setDepth(20);
    t.x = Phaser.Math.Clamp(x, t.width / 2 + 8, this.W - t.width / 2 - 8);
    this.tweens.add({ targets: t, y: t.y - 70, alpha: 0, duration: 1100, ease: 'Cubic.easeOut', onComplete: () => t.destroy() });
  }

  gameOver() {
    this.over = true;
    sound.stopMusic();
    sound.play('gameover');
    this.player.stop().setTexture(`hero-${this.hero.id}`).setAlpha(1).setTint(0x888888);
    this.tweens.add({ targets: this.player, angle: 90, y: this.player.y + 14, duration: 400, ease: 'Bounce.easeOut' });
    this.time.delayedCall(1000, () =>
      this.scene.start('GameOver', { score: Math.floor(this.score), cans: this.cans, heroId: this.hero.id, level: this.levelIdx, startLevel: this.startLevelIdx, test: this.test }),
    );
  }
}
