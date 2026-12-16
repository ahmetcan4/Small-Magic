// The title menu's choices by what they do (`data-do`), for the checks: those on a page under the main one (Duel, Play with a
// friend, Settings) are gone to first. `p` is a page or a frame.
const UNDER = { quick: 'duel', practise: 'duel', loadout: 'duel', rules: 'duel', friend: 'with', sbfriend: 'with', controls: 'settings', credits: 'settings' };
// (and the tab of Settings it is on: settings-ui.js)
const TAB = { controls: 'controls', binds: 'controls', credits: 'game' };
/** Chooses it; false if it is not there, or cannot be chosen. */
export const choose = (p, act) => p.evaluate(([act, up, tab]) => {
  const at = (what) => document.querySelector(`#lobby button[data-do="${what}"]`);
  // (from another page under the main one, back to it first; a pause menu has some of them itself)
  if (!at(act) && up && !at(up)) at('back')?.click();
  if (!at(act) && up) at(up)?.click();
  if (!at(act) && tab) document.querySelector(`#settings [data-tab="${tab}"]`)?.click();
  const b = at(act); if (!b || b.disabled) return false;
  b.click(); return true;
}, [act, UNDER[act] ?? null, TAB[act] ?? null]);
