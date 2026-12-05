// Нативные штуки для iOS-приложения (Capacitor). В браузере — тихо ничего не делают / фолбэк.
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { Share } from '@capacitor/share';

export const isNative = Capacitor.isNativePlatform();

// Вибрация: 'tap' — лёгкая (кнопки), 'press' — средняя (старт забега), 'hit' — удар кринжем, 'success' — уровень/туса
export function buzz(kind = 'tap') {
  if (!isNative) {
    try {
      navigator.vibrate?.(kind === 'hit' ? 60 : kind === 'press' || kind === 'success' ? 25 : 10);
    } catch {
      /* нет вибрации — ок */
    }
    return;
  }
  const p =
    kind === 'hit'
      ? Haptics.impact({ style: ImpactStyle.Heavy })
      : kind === 'press'
        ? Haptics.impact({ style: ImpactStyle.Medium })
      : kind === 'success'
        ? Haptics.notification({ type: NotificationType.Success })
        : Haptics.impact({ style: ImpactStyle.Light });
  p.catch(() => {});
}

// Поделиться: нативное меню iOS → Web Share → буфер обмена. Возвращает 'shared' | 'copied'
export async function shareText(text) {
  if (isNative) {
    await Share.share({ text });
    return 'shared';
  }
  if (navigator.share) {
    await navigator.share({ text });
    return 'shared';
  }
  await navigator.clipboard.writeText(text);
  return 'copied';
}
