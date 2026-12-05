import Phaser from 'phaser';
import { sound } from './audio.js';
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
