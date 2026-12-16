// How whoever plays gets out of the way of a blow: the dash (Shift), taken at the right moment. Made for the Ashen
// King's fight (king.js), but it knows nothing of him: whatever strikes the player asks it first (`meet`), and is told
// what came of it. There is no parry and no block: only the dodge.
//
//   A dash begun just before a blow lands (DODGE_PERFECT) slips it entirely and catches the striker in their own
//   motion: their time drags (read by them), their balance is shaken, a counter is earned, and the dash is theirs again
//   at once (its wait given back: `takeRefund`). Dashing earlier still
//   slips it (DODGE, the dash's own moment of being nowhere), but earns nothing. His glint before a blow says when.
//
//   What cannot be slipped where one stands (`peril`: fractures in the ground, walls of force, a blow from above) is
//   told by its own red cue: get out of it, or jump it. The dash's moment of being nowhere does not save you from it;
//   only where the dash takes you can (`meet` answers null for it).
//
// Every window is measured in the world's own time (the clock the blows keep), so it is the same at any frame rate.
//
//   createGuard({ player }) -> { dashed(), update(dt), meet(h) -> result, counter, counterK, spend(), lastResult, tally, clear() }
//   meet({ kind, from, late }) -> 'perfectDodge' | 'dodge' | null

/** The windows (s): the perfect dodge's, and the dash's own moment of being nowhere. */
export const GUARD = {
  // (WuWa overhaul: a crisp ~220 ms perfect window, his 0.46 s dodge flash leading every blow)
  DODGE_PERFECT: 0.22, DODGE: 0.36,
  /** Consecutive panic-dash slip windows (s): spamming dash without evading tightens plain slips while keeping Perfect Dodge earnable. */
  PANIC_WINDOW: 1.55, PANIC_DODGE: 0.24, PANIC_MIN: 0.18,
  /** Brief off-balance vulnerability (s) after a whiffed spam/empty dash in combat, and its counter-hit damage multiplier. */
  EXPOSED: 0.75, EXPOSED_MULT: 1.25,
  /** How long a counter stays earned after a perfect dodge (s). */
  COUNTER: 1.8,
};

export function createGuard({ player = null } = {}) {
  let from = null;
  let refund = false, clock = 0, dashAt = -99, counter = 0, counterBy = null, lastResult = null, lastAt = -99, dodges = 0, slips = 0, met = 0;
  let used = true, panic = 0, slipWindow = GUARD.DODGE, exposed = 0, exposePending = false;
  const slipFor = (p) => (p >= 2 ? GUARD.PANIC_MIN : p === 1 ? GUARD.PANIC_DODGE : GUARD.DODGE);
  const api = {
    /** A dash begun this frame. Returns the active slip window (s) for this dash. */
    dashed(at = null, { combat = false, empty = false } = {}) {
      const gap = clock - dashAt;
      if (combat && !used && gap < GUARD.PANIC_WINDOW) panic = Math.min(3, panic + 1);
      else if (gap >= GUARD.PANIC_WINDOW || !combat) panic = 0;
      dashAt = clock; from = at; used = false;
      slipWindow = combat ? slipFor(panic) : GUARD.DODGE;
      exposePending = Boolean(combat && (panic > 0 || empty));
      return slipWindow;
    },
    /** Where the last dash began (a point), if it was said. */
    get dashFrom() { return from; },
    /** Each frame, in the world's time. */
    update(dt) {
      clock += dt;
      counter = Math.max(0, counter - dt);
      if (!counter) counterBy = null;
      exposed = Math.max(0, exposed - dt);
      const ago = clock - dashAt;
      if (exposePending && !used && ago >= slipWindow) {
        exposePending = false;
        exposed = Math.max(exposed, GUARD.EXPOSED);
      }
      if (!used && ago >= GUARD.PANIC_WINDOW) panic = 0;
    },
    /** Called when another system (e.g. player.takes) confirms this dash slipped an incoming attack. */
    noteSlip() {
      used = true; exposePending = false; panic = 0; exposed = 0;
    },
    /** Consumes the off-balance counter-hit state when a real blow lands; returns true if the player was exposed. */
    consumeExposed() {
      if (exposed <= 0) return false;
      exposed = 0;
      return true;
    },
    /** A blow about to land on the player: whether the dash slipped it. `late`: how long ago it truly landed. */
    meet({ kind = 'parry', from = null, late = 0 } = {}) {
      if (player?.felled) return null;
      if (kind === 'peril') { met++; return null; }
      const dodge = clock - late - dashAt;
      let r = null;
      if (dodge >= -0.02 && dodge <= GUARD.DODGE_PERFECT) r = 'perfectDodge';
      else if (dodge >= 0 && dodge <= slipWindow) r = 'dodge';
      met++;
      if (r === 'perfectDodge') { counter = GUARD.COUNTER; counterBy = from; dodges++; refund = true; used = true; exposePending = false; panic = 0; exposed = 0; }
      if (r === 'dodge') { slips++; used = true; exposePending = false; panic = 0; exposed = 0; }
      if (r) { lastResult = r; lastAt = clock; }
      return r;
    },
    /** A perfect dodge gives the dash back at once: taken (once) by whoever keeps the dash's wait. */
    takeRefund() { const r = refund; refund = false; return r; },
    /** The counter earned, used: what it was worth (1 if it was there, 0 if not); it is gone. */
    spend() { const k = counter > 0 ? 1 : 0; counter = 0; counterBy = null; return k; },
    get counter() { return counter; }, get counterBy() { return counterBy; }, get counterK() { return counter / GUARD.COUNTER; },
    get lastResult() { return lastResult; }, get since() { return clock - lastAt; },
    get dashedAgo() { return clock - dashAt; },
    get panic() { return panic; }, get exposed() { return exposed; }, get exposedK() { return exposed / GUARD.EXPOSED; },
    get slipWindow() { return slipWindow; },
    get tally() { return { perfect: dodges, slips, met }; },
    get clock() { return clock; },
    clear() { refund = false; dashAt = -99; counter = 0; counterBy = null; lastResult = null; dodges = slips = met = 0; used = true; panic = 0; slipWindow = GUARD.DODGE; exposed = 0; exposePending = false; },
  };
  return api;
}
