// Hyperion's levels, and where his best time at each was kept before he was graded (read only, for the Bosses page). His
// difficulty is chosen on his card on the Bosses page, as every boss's is (boss-ui.js); the separate picker page that
// was here is gone.
// (the levels themselves, what each does to his blows and yours, are BOSS_TUNING's: boss-mode.js)
import { BOSS_TUNING } from './boss-mode.js';
const LEVELS = BOSS_TUNING.hyperion.levels, LEVEL_KEPT = 'small-magic.boss.level';
export { LEVELS, LEVEL_KEPT };
export function bossLevel(requested) {
  if (Object.hasOwn(LEVELS, requested)) return requested;
  try { const saved = localStorage.getItem(LEVEL_KEPT); if (Object.hasOwn(LEVELS, saved)) return saved; } catch { /* storage is optional */ }
  return 'normal';
}
export const bossBest = (level) => 'small-magic.boss.sun' + (level === 'hard' ? '' : `.${level}`);
export const HYPERION = { id: 'sun', name: 'Hyperion', kicker: 'The Sun That Walks' };
