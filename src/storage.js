const KEY = 'zoomerki-save-v1';
const DEFAULTS = { best: 0, totalCans: 0, maxLevel: 0, chains: {}, seen: {}, hints: 0 };

export function loadSave() {
  try {
    const s = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) };
    return { ...s, chains: { ...s.chains }, seen: { ...s.seen } };
  } catch {
    return { ...DEFAULTS, chains: {}, seen: {} };
  }
}

export function writeSave(save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    /* приватный режим и т.п. — просто не сохраняем */
  }
}
