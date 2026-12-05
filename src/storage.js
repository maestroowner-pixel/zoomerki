const KEY = 'zoomerki-save-v1';
const DEFAULTS = { best: 0, totalCans: 0, maxLevel: 0 };

export function loadSave() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) };
  } catch {
    return { ...DEFAULTS };
  }
}

export function writeSave(save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    /* приватный режим и т.п. — просто не сохраняем */
  }
}
