// Lightweight funnel analytics for Patch (window.patch.track). No-op off Patch or if track is unavailable.
// Respects Patch limits: snake_case event names (<= 40 chars), <= 12 primitive props (string/number/boolean),
// capped rate (never called per-frame).
let sent = 0;
const CAP = 180;

export function track(name, props = {}) {
  if (sent >= CAP) return;
  const fn = typeof window !== 'undefined' ? window.patch?.track : null;
  if (typeof fn !== 'function') return;
  const clean = {};
  let n = 0;
  for (const [k, v] of Object.entries(props)) {
    if (n >= 12) break;
    if (typeof v === 'string' || typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v))) {
      clean[k] = typeof v === 'string' ? v.slice(0, 64) : v;
      n++;
    }
  }
  sent++;
  try { fn(name, clean); } catch { /* analytics never breaks play */ }
}
