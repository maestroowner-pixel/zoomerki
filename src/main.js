import Phaser from 'phaser';
import { sound } from './audio.js';
import { watchFocus } from './focus.js';
import { isNative } from './native.js';
import Boot from './scenes/Boot.js';
import Menu from './scenes/Menu.js';
import HeroSelect from './scenes/HeroSelect.js';
import Game from './scenes/Game.js';
import GameOver from './scenes/GameOver.js';
import Pause from './scenes/Pause.js';
import Codex from './scenes/Codex.js';

// Базово игра 480×854. На вытянутых экранах растёт высота — без чёрных полос сверху и снизу.
// На широких (iPad, окно в Stage Manager) — высота 854, а поле расширяется в ширину.
// На iPad окно можно тянуть: размер пересчитывается на лету (см. ниже).
const BASE_W = 480;
const BASE_H = 854;
function fitSize() {
  const ratio = window.innerHeight / Math.max(1, window.innerWidth);
  if (ratio >= BASE_H / BASE_W) return { w: BASE_W, h: Math.round(Math.min(1500, BASE_W * ratio)) };
  return { w: Math.round(Math.min(1200, BASE_H / ratio)), h: BASE_H }; // шире — уже полосы по бокам
}
const { w: WIDTH, h: HEIGHT } = fitSize();

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: WIDTH,
  height: HEIGHT,
  backgroundColor: '#1a1033',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [Boot, Menu, HeroSelect, Game, GameOver, Pause, Codex],
});

// Разблокировать звук на первом же жесте пользователя.
['pointerdown', 'keydown', 'touchstart'].forEach((ev) =>
  window.addEventListener(ev, () => sound.unlock(), { passive: true }),
);
// Свернули, звонок, шторка — тишина и пауза забега (src/focus.js).
watchFocus(game);
// В приложении (iOS / Android) WebView разрешает звук без касания — музыка меню играет сразу,
// а не после первого тапа. Вернулись в приложение — снова включаем: iOS мог приостановить звук.
if (isNative) {
  sound.unlock();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) sound.unlock();
  });
}

// Окно поменяло размер (iPad: растянули окно, Split View, Stage Manager).
// Меню и выбор героя перестраиваются сразу; забег и экран итогов остаются в старом размере,
// новый применяется при возврате в меню.
const LIVE = ['Menu', 'HeroSelect', 'Codex'];
let pending = null;
function applySize() {
  if (!pending) return;
  const { w, h } = pending;
  if (['Game', 'Pause', 'GameOver'].some((k) => game.scene.isActive(k))) return;
  pending = null;
  if (w === game.scale.width && h === game.scale.height) return;
  game.registry.remove('safeTop');
  game.scale.setGameSize(w, h);
  LIVE.forEach((k) => { if (game.scene.isActive(k)) game.scene.getScene(k).scene.restart(); });
}
let timer = 0;
window.addEventListener('resize', () => {
  clearTimeout(timer);
  timer = setTimeout(() => { pending = fitSize(); applySize(); }, 150);
});
game.events.on('step', () => { if (pending) applySize(); });

// Отладочная панель (только при сборке с VITE_DEBUG=1): ошибки, тапы, сцены, размеры
if (import.meta.env.VITE_DEBUG) {
  window.__game = game; // для выгрузки спрайтов на сайт
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:6px;bottom:6px;right:6px;z-index:99;background:rgba(0,0,0,.8);color:#0f0;font:13px monospace;padding:6px;pointer-events:none;white-space:pre-wrap';
  document.body.appendChild(box);
  const st = { win: 0, canvas: 0, phaser: 0, resize: 0, errs: [] };
  window.addEventListener('pointerdown', () => st.win++, true);
  window.addEventListener('touchstart', () => st.win++, true);
  window.addEventListener('resize', () => st.resize++);
  window.addEventListener('error', (e) => st.errs.push(String(e.message).slice(0, 160)));
  window.addEventListener('unhandledrejection', (e) => st.errs.push('rej ' + String(e.reason).slice(0, 160)));
  setInterval(() => {
    const c = game.canvas;
    const r = c?.getBoundingClientRect();
    box.textContent = `win ${innerWidth}x${innerHeight} game ${game.scale.width}x${game.scale.height} resizes ${st.resize}
canvas css ${r ? Math.round(r.left) + ',' + Math.round(r.top) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height) : '-'}
taps ${st.win} pointer ${game.input?.activePointer ? Math.round(game.input.activePointer.x) + ',' + Math.round(game.input.activePointer.y) + (game.input.activePointer.isDown ? ' DOWN' : '') : '-'} scenes ${game.scene.getScenes(true).map((s) => s.sys.settings.key).join(',')} audio ${sound.ctx ? sound.ctx.state : 'none'} music ${sound.musicOn ? sound.track : 'off'}
${st.errs.slice(-4).join('\n')}`;
  }, 300);
}
