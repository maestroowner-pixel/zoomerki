// Музыка сайта — тема из меню игры по кругу. Включена по умолчанию: браузеры не дают играть звук
// до первого действия посетителя, поэтому она стартует с первого касания / клика / клавиши.
// Кнопка в углу выключает и включает; выбор запоминается.
(function () {
  const KEY = 'zoomerki-site-music';
  // своя мелодия раздела — data-src у тега скрипта (путь от страницы), иначе тема серии рядом со скриптом
  const me = document.currentScript;
  const SRC = me.dataset.src ? new URL(me.dataset.src, location.href).href : new URL('music.mp3', me.src).href;
  let want = true;
  try { want = localStorage.getItem(KEY) !== 'off'; } catch (e) { /* приватный режим */ }

  // кнопка — одна на все страницы, добавляем сами
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'music';
  btn.innerHTML =
    '<span class="off">🔇</span><span class="on">🔊</span> ' +
    '<span class="lbl" data-l="en"></span><span class="lbl" data-l="ru"></span><span class="lbl" data-l="ko"></span>';
  const LABEL = { on: { en: 'Music off', ru: 'Выключить музыку', ko: '음악 끄기' }, off: { en: 'Music on', ru: 'Включить музыку', ko: '음악 켜기' } };

  let ctx = null;
  let loading = null;
  let playing = false;

  function render() {
    btn.setAttribute('aria-pressed', String(want));
    btn.querySelectorAll('.lbl').forEach((el) => (el.textContent = LABEL[want ? 'on' : 'off'][el.dataset.l]));
  }

  async function play() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      loading = fetch(SRC)
        .then((r) => r.arrayBuffer())
        .then((b) => ctx.decodeAudioData(b))
        .then((buf) => {
          const src = ctx.createBufferSource();
          src.buffer = buf;
          src.loop = true;
          const g = ctx.createGain();
          g.gain.value = 0.6;
          src.connect(g).connect(ctx.destination);
          src.start();
        });
    }
    if (ctx.state === 'suspended') await ctx.resume();
    await loading;
    playing = true;
    btn.dataset.playing = '1';
  }
  function stop() {
    if (ctx && ctx.state === 'running') ctx.suspend();
    playing = false;
    btn.dataset.playing = '0';
  }

  // первое действие посетителя — сигнал, что звук можно включать
  const kick = (e) => {
    if (e.target.closest && e.target.closest('.music')) return; // кнопка разберётся сама
    if (want && !playing) play().catch(() => {});
    if (playing) ['pointerdown', 'keydown', 'touchend'].forEach((t) => removeEventListener(t, kick, true));
  };
  ['pointerdown', 'keydown', 'touchend'].forEach((t) => addEventListener(t, kick, true));

  btn.addEventListener('click', () => {
    want = !want;
    try { localStorage.setItem(KEY, want ? 'on' : 'off'); } catch (e) { /* ок */ }
    render();
    if (want) play().catch(() => {});
    else stop();
  });

  // ушли со вкладки — тишина, вернулись — продолжаем
  document.addEventListener('visibilitychange', () => {
    if (!ctx || !want || !playing) return;
    if (document.hidden) ctx.suspend();
    else ctx.resume();
  });

  render();
  const mount = () => document.body.appendChild(btn);
  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount);
})();
