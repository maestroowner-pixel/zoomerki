import Phaser from 'phaser';
import { sound } from './audio.js';
import Boot from './scenes/Boot.js';
import Menu from './scenes/Menu.js';
import HeroSelect from './scenes/HeroSelect.js';
import Game from './scenes/Game.js';
import GameOver from './scenes/GameOver.js';

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: 480,
  height: 854,
  backgroundColor: '#1a1033',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [Boot, Menu, HeroSelect, Game, GameOver],
});

// Разблокировать звук на первом же жесте пользователя.
['pointerdown', 'keydown', 'touchstart'].forEach((ev) =>
  window.addEventListener(ev, () => sound.unlock(), { passive: true }),
);
