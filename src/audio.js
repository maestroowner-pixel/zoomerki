// Весь звук синтезируется WebAudio — без файлов.
const MUTE_KEY = 'zoomerki-muted';
const BPM = 112;
// Am – F – C – G
const CHORDS = [
  [220.0, 261.63, 329.63],
  [174.61, 220.0, 261.63],
  [130.81, 164.81, 196.0],
  [196.0, 246.94, 293.66],
];

// Музыка меню: лоу-фай, 84 BPM, Fmaj7 – Em7 – Dm7 – Cmaj7
const MENU_BPM = 84;
const MENU_CHORDS = [
  [174.61, 220.0, 261.63, 329.63],
  [164.81, 196.0, 246.94, 293.66],
  [146.83, 174.61, 220.0, 261.63],
  [130.81, 164.81, 196.0, 246.94],
];
const PENTA = [523.25, 587.33, 659.25, 783.99, 880.0];

class Sound {
  constructor() {
    this.ctx = null;
    this.slowMul = 1;
    this.partyMul = 1;
    this.bpm = BPM;
    this.musicOn = false;
    try {
      this.muted = localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      this.muted = false;
    }
  }

  // Браузеры разрешают звук только после жеста пользователя.
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = (this.ctx = new AC());
      this.master = ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.8;
      this.master.connect(ctx.destination);
      this.sfxBus = ctx.createGain();
      this.sfxBus.connect(this.master);
      this.musicFilter = ctx.createBiquadFilter();
      this.musicFilter.type = 'lowpass';
      this.musicFilter.frequency.value = 18000;
      this.musicFilter.connect(this.master);
      this.musicBus = ctx.createGain();
      this.musicBus.gain.value = 0.32;
      this.musicBus.connect(this.musicFilter);
      const len = ctx.sampleRate;
      this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    // музыку просили включить ещё до первого касания — включаем сейчас
    if (this.wantTrack && !this.musicOn) this.startMusic(this.wantTrack);
  }

  toggleMute() {
    this.muted = !this.muted;
    try {
      localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
    } catch {
      /* ok */
    }
    if (this.master) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.8, this.ctx.currentTime, 0.02);
    return this.muted;
  }

  // --- примитивы ---
  tone({ type = 'square', freq, to, dur = 0.1, vol = 0.15, at, bus = this.sfxBus }) {
    const ctx = this.ctx;
    const t = at ?? ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(bus);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  noise({ dur = 0.1, vol = 0.15, type = 'highpass', freq = 3000, at, bus = this.sfxBus }) {
    const ctx = this.ctx;
    const t = at ?? ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(bus);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.02);
  }

  // --- эффекты ---
  play(name) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const seq = (notes, step, opts) => notes.forEach((f, i) => this.tone({ ...opts, freq: f, at: t + i * step }));
    switch (name) {
      case 'catch':
        this.tone({ freq: 660, to: 990, dur: 0.08 });
        break;
      case 'crunch':
        [0, 0.05, 0.1].forEach((d) => this.noise({ dur: 0.035, vol: 0.25, type: 'bandpass', freq: 2200 + Math.random() * 1500, at: t + d }));
        break;
      case 'can':
        this.tone({ type: 'sine', freq: 1400, dur: 0.04, vol: 0.12 });
        this.noise({ dur: 0.28, vol: 0.18, type: 'highpass', freq: 4000, at: t + 0.03 });
        break;
      case 'cringe':
        this.tone({ type: 'sawtooth', freq: 320, to: 70, dur: 0.35, vol: 0.18 });
        this.noise({ dur: 0.2, vol: 0.2, type: 'lowpass', freq: 600 });
        break;
      case 'heal':
        seq([523, 659, 784], 0.07, { type: 'triangle', dur: 0.12, vol: 0.2 });
        break;
      case 'invuln':
        seq([392, 523, 659, 1047], 0.06, { type: 'square', dur: 0.1, vol: 0.1 });
        break;
      case 'double':
        seq([440, 880, 440, 880], 0.06, { type: 'square', dur: 0.06, vol: 0.1 });
        break;
      case 'magnet':
        this.tone({ type: 'sine', freq: 300, to: 900, dur: 0.25, vol: 0.15 });
        this.tone({ type: 'sine', freq: 450, to: 1350, dur: 0.25, vol: 0.1, at: t + 0.12 });
        break;
      case 'boost':
        this.tone({ type: 'sawtooth', freq: 150, to: 1400, dur: 0.45, vol: 0.12 });
        break;
      case 'jitter':
        for (let i = 0; i < 8; i++) this.tone({ type: 'square', freq: 200 + Math.random() * 600, dur: 0.05, vol: 0.08, at: t + i * 0.05 });
        break;
      case 'click':
        this.tone({ freq: 880, dur: 0.04, vol: 0.1 });
        break;
      case 'button': // мягкий «поп»
        this.tone({ type: 'sine', freq: 520, to: 880, dur: 0.07, vol: 0.22 });
        this.noise({ dur: 0.02, vol: 0.06, type: 'bandpass', freq: 3000 });
        break;
      case 'confirm': // «погнали»
        seq([660, 990], 0.06, { type: 'square', dur: 0.08, vol: 0.1 });
        this.tone({ type: 'sine', freq: 1320, dur: 0.12, vol: 0.12, at: t + 0.12 });
        break;
      case 'back': // выход
        seq([660, 440], 0.07, { type: 'triangle', dur: 0.1, vol: 0.2 });
        break;
      case 'toggle':
        this.tone({ type: 'square', freq: 1200, dur: 0.03, vol: 0.08 });
        break;
      case 'gameover':
        seq([392, 330, 262, 196], 0.18, { type: 'triangle', dur: 0.25, vol: 0.22 });
        break;
      case 'levelup':
        seq([262, 330, 392, 523, 659, 784], 0.07, { type: 'square', dur: 0.14, vol: 0.1 });
        this.noise({ dur: 0.8, vol: 0.12, type: 'highpass', freq: 5000, at: t + 0.42 });
        break;
      case 'friend':
        seq([659, 880], 0.08, { type: 'square', dur: 0.1, vol: 0.12 });
        break;
      case 'leave':
        seq([440, 330], 0.12, { type: 'triangle', dur: 0.16, vol: 0.18 });
        break;
      case 'party':
        seq([523, 659, 784, 1047, 1319], 0.06, { type: 'sawtooth', dur: 0.12, vol: 0.08 });
        this.noise({ dur: 1, vol: 0.15, type: 'highpass', freq: 4000, at: t + 0.3 });
        break;
      case 'record':
        seq([523, 659, 784, 1047, 784, 1047], 0.09, { type: 'square', dur: 0.12, vol: 0.1 });
        break;
    }
  }

  // --- музыка: простой секвенсор с упреждающим планированием ---
  // track: 'game' — бит забега, 'menu' — спокойный лоу-фай для меню
  startMusic(track = 'game') {
    this.wantTrack = track;
    if (!this.ctx) return;
    this.musicBus.gain.setTargetAtTime(track === 'menu' ? 0.28 : 0.32, this.ctx.currentTime, 0.05);
    if (this.musicOn) {
      if (this.track !== track) {
        this.track = track;
        this.step = 0;
      }
      return;
    }
    this.track = track;
    this.musicOn = true;
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.05;
    this.timer = setInterval(() => this.schedule(), 25);
  }

  stopMusic() {
    this.musicOn = false;
    this.wantTrack = null;
    clearInterval(this.timer);
    this.setSlowmo(false);
    this.setParty(false);
  }

  setBpm(bpm) {
    this.bpm = bpm || BPM;
  }

  setParty(on) {
    this.partyMul = on ? 1.15 : 1;
  }

  setSlowmo(on) {
    this.slowMul = on ? 0.6 : 1;
    if (this.musicFilter) this.musicFilter.frequency.setTargetAtTime(on ? 900 : 18000, this.ctx.currentTime, 0.1);
  }

  schedule() {
    const ctx = this.ctx;
    if (ctx.currentTime - this.nextTime > 0.5) this.nextTime = ctx.currentTime + 0.05; // вкладка была в фоне
    while (this.nextTime < ctx.currentTime + 0.12) {
      const menu = this.track === 'menu';
      if (menu) this.playMenuStep(this.step, this.nextTime);
      else this.playStep(this.step, this.nextTime);
      const sixteenth = 60 / (menu ? MENU_BPM : this.bpm) / 4;
      // в меню — свинг: чётные доли длиннее, нечётные короче
      this.nextTime += menu ? sixteenth * (this.step % 2 === 0 ? 1.2 : 0.8) : sixteenth / (this.slowMul * this.partyMul);
      this.step = (this.step + 1) % 64;
    }
  }

  playMenuStep(step, at) {
    const bus = this.musicBus;
    const s = step % 16;
    const chord = MENU_CHORDS[Math.floor(step / 16)];
    if (s === 0 || s === 10) this.tone({ type: 'sine', freq: 110, to: 45, dur: 0.25, vol: 0.7, at, bus }); // мягкая бочка
    if (s === 4 || s === 12) this.noise({ dur: 0.18, vol: 0.16, type: 'bandpass', freq: 1400, at, bus }); // щелчок-снейр
    if (s % 2 === 0) this.noise({ dur: 0.02, vol: s % 4 === 2 ? 0.07 : 0.04, type: 'highpass', freq: 9000, at, bus }); // хэт
    if (s === 0) chord.forEach((f) => this.tone({ type: 'triangle', freq: f, dur: 2.2, vol: 0.07, at, bus })); // аккорд-«родес»
    if (s === 8) chord.forEach((f) => this.tone({ type: 'triangle', freq: f, dur: 1.3, vol: 0.045, at, bus }));
    if (s === 0) this.tone({ type: 'sine', freq: chord[0] / 2, dur: 0.9, vol: 0.35, at, bus }); // бас
    if (s === 7) this.tone({ type: 'sine', freq: (chord[0] / 2) * 1.5, dur: 0.4, vol: 0.22, at, bus });
    if ([2, 6, 11, 14].includes(s) && Math.random() < 0.35) {
      this.tone({ type: 'sine', freq: PENTA[Math.floor(Math.random() * PENTA.length)], dur: 0.4, vol: 0.08, at, bus }); // мелодия
    }
    if (Math.random() < 0.3) this.noise({ dur: 0.006, vol: 0.03, type: 'highpass', freq: 6000, at: at + Math.random() * 0.05, bus }); // винил
  }

  playStep(step, at) {
    const bus = this.musicBus;
    const s = step % 16;
    const chord = CHORDS[Math.floor(step / 16)];
    if (s % 4 === 0) this.tone({ type: 'sine', freq: 140, to: 40, dur: 0.18, vol: 0.9, at, bus }); // бочка
    if (s === 4 || s === 12) this.noise({ dur: 0.12, vol: 0.35, type: 'bandpass', freq: 1800, at, bus }); // хлопок
    if (s % 2 === 1) this.noise({ dur: 0.03, vol: 0.12, type: 'highpass', freq: 8000, at, bus }); // хэт
    if (this.partyMul > 1 && s % 4 === 2) this.noise({ dur: 0.14, vol: 0.14, type: 'highpass', freq: 6000, at, bus }); // открытый хэт на тусе
    if ([0, 3, 6, 10, 14].includes(s)) this.tone({ type: 'triangle', freq: chord[0] / 2, dur: 0.16, vol: 0.5, at, bus }); // бас
    if (s % 2 === 0) this.tone({ type: 'square', freq: chord[(s / 2) % 3] * 2, dur: 0.09, vol: 0.06, at, bus }); // арпеджио
  }
}

export const sound = new Sound();
