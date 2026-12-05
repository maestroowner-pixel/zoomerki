// Челленджи: поймать один и тот же вайб N раз подряд.
// Цепочку рвёт другой пойманный вайб или кринж в лицо; пролетевшие мимо предметы не считаются,
// так что весь смысл — уворачиваться от всего, кроме своего предмета.
import { loadSave, writeSave } from './storage.js';

export const MEDALS = ['🥉', '🥈', '🥇'];

// Пороги бронза / серебро / золото — чем реже предмет, тем короче цепочка
export function tiers(def) {
  if (def.weight <= 3) return [2, 3, 4];
  if (def.weight <= 8) return [3, 5, 7];
  return [5, 8, 12];
}

// Сколько медалей (0–3) даёт цепочка длины n
export function medalCount(def, n) {
  return tiers(def).filter((x) => n >= x).length;
}

export const isVibe = (def) => def.kind !== 'cringe';

// Запомнить рекорд цепочки. Возвращает новую медаль (1–3), если она появилась, иначе 0.
export function recordChain(def, n) {
  const save = loadSave();
  const prev = save.chains[def.id] ?? 0;
  if (n <= prev) return 0;
  save.chains[def.id] = n;
  writeSave(save);
  const was = medalCount(def, prev);
  const now = medalCount(def, n);
  return now > was ? now : 0;
}

// Предмет встречался в игре — в Вайбпедии он больше не «???»
export function markSeen(id) {
  const save = loadSave();
  if (save.seen[id]) return;
  save.seen[id] = 1;
  writeSave(save);
}
