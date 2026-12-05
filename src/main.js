import Phaser from 'phaser';
import { sound } from './audio.js';
import Boot from './scenes/Boot.js';
import Menu from './scenes/Menu.js';
import HeroSelect from './scenes/HeroSelect.js';
import Game from './scenes/Game.js';
import GameOver from './scenes/GameOver.js';
import Pause from './scenes/Pause.js';

// Ширина игры фиксированная (480), высота — под пропорции экрана: на вытянутых
// iPhone игра занимает весь экран без чёрных полос сверху и снизу.
const ratio = window.innerHeight / Math.max(1, window.innerWidth);
const HEIGHT = Math.round(Math.min(1100, Math.max(854, 480 * ratio)));

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: 480,
  height: HEIGHT,
  backgroundColor: '#1a1033',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [Boot, Menu, HeroSelect, Game, GameOver, Pause],
});

// Разблокировать звук на первом же жесте пользователя.
['pointerdown', 'keydown', 'touchstart'].forEach((ev) =>
  window.addEventListener(ev, () => sound.unlock(), { passive: true }),
);
