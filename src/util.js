export const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

export const hex = (s) => parseInt(s.replace('#', ''), 16);

export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// arr: [{ w: number, ... }]
export function weightedPick(arr) {
  const total = arr.reduce((s, x) => s + x.w, 0);
  let r = Math.random() * total;
  for (const x of arr) {
    r -= x.w;
    if (r <= 0) return x;
  }
  return arr[arr.length - 1];
}
