// Живой первый экран: сверху падают предметы из игры, по «земле» бегают Пинки и Минти,
// ловят вайб (кринж от них отскакивает). Кнопка — музыка из меню игры.
(function () {
  const stage = document.querySelector('.hero');
  if (!stage) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const S = 'img/sprites/';

  const rain = document.createElement('div');
  rain.className = 'rain';
  stage.prepend(rain);

  // ---------- герои ----------
  const heroes = ['pinky', 'mint'].map((id, i) => {
    const el = document.createElement('img');
    el.className = 'runner';
    el.alt = '';
    el.src = S + 'hero-' + id + '-run1.png';
    rain.appendChild(el);
    // заранее грузим кадры, чтобы не мигало
    ['run1', 'run2', 'run3', 'run4', 'cheer'].forEach((f) => (new Image().src = S + 'hero-' + id + '-' + f + '.png'));
    return { id, el, x: 0.25 + i * 0.5, dir: i ? -1 : 1, speed: i ? 0.085 : 0.11, frame: 0, cheer: 0, hop: 0 };
  });

  // ---------- предметы ----------
  let pool = [];
  fetch(S + 'items.json').then((r) => r.json()).then((list) => (pool = list)).catch(() => {});
  const items = [];
  const GROUND = 26; // высота «земли» (как .hero::after)

  function spawn(W) {
    if (!pool.length) return;
    const p = pool[(Math.random() * pool.length) | 0];
    const el = document.createElement('img');
    el.className = 'drop ' + (p.k === 'c' ? 'cringe' : 'vibe');
    el.src = S + p.s + '.png';
    el.alt = '';
    rain.appendChild(el);
    const it = { el, vibe: p.k !== 'c', x: 20 + Math.random() * (W - 40), y: -60, vy: 70 + Math.random() * 70, rot: 0, spin: (Math.random() - 0.5) * (p.k === 'c' ? 220 : 40), ph: Math.random() * 6, gone: false };
    el.addEventListener('pointerdown', () => pop(it, it.vibe ? '+10' : '💥'));
    items.push(it);
  }

  function pop(it, label) {
    if (it.gone) return;
    it.gone = true;
    it.el.classList.add('pop');
    if (label) {
      const t = document.createElement('div');
      t.className = 'plus' + (it.vibe ? '' : ' bad');
      t.textContent = label;
      t.style.left = it.x + 'px';
      t.style.top = it.y + 'px';
      rain.appendChild(t);
      setTimeout(() => t.remove(), 900);
    }
    setTimeout(() => it.el.remove(), 300);
  }

  // ---------- цикл ----------
  let last = performance.now();
  let spawnIn = 0;
  let frameT = 0;
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const W = rain.clientWidth;
    const H = rain.clientHeight;
    const floor = H - GROUND;

    if (!calm) {
      spawnIn -= dt;
      if (spawnIn <= 0) {
        spawn(W);
        spawnIn = (0.45 + Math.random() * 0.6) * Math.max(1, 900 / W); // на узком экране — реже
      }
    }

    frameT += dt;
    const step = frameT >= 1 / 12;
    if (step) frameT = 0;
    for (const h of heroes) {
      const hw = h.el.offsetWidth || 57;
      if (!calm) {
        h.x += h.dir * h.speed * dt;
        if (h.x > 0.95) h.dir = -1;
        if (h.x < 0.05) h.dir = 1;
      }
      if (h.cheer > 0) h.cheer -= dt;
      h.hop = Math.max(0, h.hop - dt);
      const jump = h.hop > 0 ? Math.sin((1 - h.hop / 0.35) * Math.PI) * 18 : 0;
      if (step && h.cheer <= 0 && !calm) h.frame = (h.frame + 1) % 4;
      const src = S + 'hero-' + h.id + '-' + (h.cheer > 0 ? 'cheer' : 'run' + (h.frame + 1)) + '.png';
      if (!h.el.src.endsWith(src)) h.el.src = src;
      h.px = h.x * W;
      h.el.style.transform = `translate(${h.px - hw / 2}px, ${floor - h.el.offsetHeight + 4 - jump}px) scaleX(${h.dir})`;
    }

    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      if (it.gone) {
        items.splice(i, 1);
        continue;
      }
      it.y += it.vy * dt;
      it.rot += it.spin * dt;
      const wob = it.vibe ? Math.sin(now / 280 + it.ph) * 6 : 0;
      it.el.style.transform = `translate(${it.x + wob - 16}px, ${it.y - 24}px) rotate(${it.vibe ? Math.sin(now / 280 + it.ph) * 10 : it.rot}deg)`;
      // герой рядом — ловит вайб, кринж отскакивает в сторону
      for (const h of heroes) {
        if (Math.abs(it.x - h.px) < 34 && it.y > floor - 95 && it.y < floor - 20) {
          if (it.vibe) {
            h.cheer = 0.35;
            h.hop = 0.35;
            pop(it, '+10');
          } else if (it.spin !== 0 && !it.bounced) {
            it.bounced = true;
            it.vy = -120;
            it.x += h.dir * 30;
          }
        }
      }
      if (it.vy < 0) it.vy += 400 * dt; // отскок — потом снова вниз
      if (it.y > floor - 8 && !it.gone) pop(it, null);
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  // ---------- музыка ----------
  const btn = document.querySelector('.music');
  if (!btn) return;
  let ctx = null;
  let on = false;
  async function start() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      const buf = await ctx.decodeAudioData(await (await fetch('music.mp3')).arrayBuffer());
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const g = ctx.createGain();
      g.gain.value = 0.7;
      src.connect(g).connect(ctx.destination);
      src.start();
    } else {
      await ctx.resume();
    }
  }
  btn.addEventListener('click', async () => {
    on = !on;
    btn.setAttribute('aria-pressed', String(on));
    try {
      if (on) await start();
      else if (ctx) await ctx.suspend();
    } catch (e) {
      on = false;
      btn.setAttribute('aria-pressed', 'false');
    }
  });
  // ушли со страницы — музыка на паузу
  document.addEventListener('visibilitychange', () => {
    if (!ctx || !on) return;
    if (document.hidden) ctx.suspend();
    else ctx.resume();
  });
})();
