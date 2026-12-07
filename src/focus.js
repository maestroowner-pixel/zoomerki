// Фокус приложения: свернули, звонок, шторка уведомлений, переключатель приложений, другая вкладка.
// Потеряли фокус — глушим звук и шлём сценам событие 'focuslost' (забег встаёт на паузу), вернулись — звук обратно.
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { sound } from './audio.js';

export function watchFocus(game) {
  let away = false;
  const lost = () => {
    game.events.emit('focuslost');
    if (away) return;
    away = true;
    sound.sleep();
  };
  const back = () => {
    if (!away || document.hidden) return;
    away = false;
    sound.wake();
  };
  document.addEventListener('visibilitychange', () => (document.hidden ? lost() : back()));
  window.addEventListener('pagehide', lost);
  window.addEventListener('blur', lost);
  window.addEventListener('focus', back);
  // iOS: входящий звонок может прервать звук, не сворачивая приложение
  sound.onInterrupt = () => game.events.emit('focuslost');
  if (Capacitor.isNativePlatform()) {
    App.addListener('appStateChange', ({ isActive }) => (isActive ? back() : lost()));
    App.addListener('pause', lost);
    App.addListener('resume', back);
  }
}
