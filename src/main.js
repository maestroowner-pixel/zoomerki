import Phaser from 'phaser';
import { sound } from './audio.js';
import Boot from './scenes/Boot.js';
import Menu from './scenes/Menu.js';
import HeroSelect from './scenes/HeroSelect.js';
import Game from './scenes/Game.js';
import GameOver from './scenes/GameOver.js';
import Pause from './scenes/Pause.js';

// Базово игра 480×854. На вытянутых iPhone растёт высота — без чёрных полос сверху и снизу.
// На широких экранах (iPad, планшеты 3:4) — наоборот: высота 854, а поле расширяется в ширину.
const ratio = window.innerHeight / Math.max(1, window.innerWidth);
const BASE_W = 480;
const BASE_H = 854;
let WIDTH = BASE_W;
let HEIGHT = BASE_H;
if (ratio >= BASE_H / BASE_W) HEIGHT = Math.round(Math.min(1100, BASE_W * ratio));
else WIDTH = Math.round(Math.min(720, BASE_H / ratio)); // шире 720 — уже полосы по бокам (альбомное окно)

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: WIDTH,
  height: HEIGHT,
  backgroundColor: '#1a1033',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [Boot, Menu, HeroSelect, Game, GameOver, Pause],
});

// Разблокировать звук на первом же жесте пользователя.
['pointerdown', 'keydown', 'touchstart'].forEach((ev) =>
  window.addEventListener(ev, () => sound.unlock(), { passive: true }),
);
