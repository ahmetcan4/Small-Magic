// The shield: the guard on the right mouse button (a pad's left trigger), whatever spell is in hand. Held, it stands
// round them and takes what strikes them; let go, or anything cast, it comes down. (Feedback #47, #54, #59: the Ward's
// sphere did this only with the Ward in hand, could not be seen, and stopped none of a blow. The Ward is now the wall
// they draw, ward.js; this is the quick one.) A duel has a ward of its own (duel.js), and does not use this.
//
//   It stands up to `lasts`, and takes `holds` before it breaks; what is left of the blow that breaks it goes through.
//   Raised just as a blow lands (`sharp`), the blow costs it nothing and it is ready again at once. (His thrown shots
//   are sent back as well: feel/intercept.js.)
//   Down, it rests: the longer it stood and the more it took, the longer, and longest of all broken.
//   What must be got out of (`peril`), and whoever takes hold of them, it does not stop: the dash is still the answer.
//
// Only the rules are here, with nothing drawn (shield-fx.js draws it) and nothing of the page, so tools can run them.
// Every window is in the world's own time, as guard.js's are: a blow and the shield that meets it keep one clock.
export const SHIELD = {
  lasts: 2, holds: 40, sharp: 0.2,
  /** The wait before it can be raised again (s): broken or used up; barely used; after a blow met just in time. */
  rest: 4, restLeast: 1.2, again: 0.3,
  /** After a blow is met, so long (s) in which more of the same flurry costs nothing (entities.js has the like for one that lands). */
  grace: 0.3,
  /** How much of their pace is left them while it stands. */
  slow: 0.5,
  /** A press this long (s) before it is ready still raises it. */
  early: 0.25,
};

/** `say(what, o)` is told of each thing as it happens: 'raise' | 'block' | 'perfect' | 'break' | 'lower'. */
export function createShield({ say = () => {} } = {}) {
  const S = SHIELD;
  let t = -1, left = S.holds, wait = 0, waitAll = 1, asked = 0, was = false, graced = 0, met = false;
  const tally = { raised: 0, blocked: 0, perfect: 0, broken: 0, taken: 0 };
  function rest(s) { t = -1; wait = waitAll = s; graced = 0; }
  function lower() {
    if (t < 0) return;
    const spent = Math.max(met ? 0 : Math.min(1, t / S.lasts), 1 - left / S.holds);
    rest(met && left >= S.holds ? S.again : S.restLeast + (S.rest - S.restLeast) * spent);
    say('lower');
  }
  const api = {
    get up() { return t >= 0; },
    /** Whether a blow landing now is met just in time. */
    get sharp() { return t >= 0 && t <= S.sharp; },
    /** How long it has stood (s), or -1; what it has left (0 to 1); how long until it can be raised (s), and how far through that wait (1: ready). */
    get age() { return t; }, get k() { return t < 0 ? 0 : left / S.holds; }, get wait() { return wait; }, get ready() { return wait <= 0 ? 1 : 1 - wait / waitAll; },
    tally, lower,
    /**
     * Each frame. `down`: its button is held. `can`: nothing else has them (felled, held, a spell that has the look to
     * itself). Raised by a press, never by a button left down from before: one held as it breaks does not bring it back.
     */
    update(dt, down, can = true) {
      wait = Math.max(0, wait - dt); graced = Math.max(0, graced - dt);
      asked = down && !was ? (can ? S.early : 0) : down ? Math.max(0, asked - dt) : 0;
      was = down;
      if (t >= 0) { t += dt; if (!down || !can || t >= S.lasts) lower(); }
      else if (asked > 0 && can && wait <= 0) { t = 0; left = S.holds; met = false; asked = 0; tally.raised++; say('raise'); }
    },
    /** A blow of so much reaches them: how much of it goes through (all of it, with no shield up). */
    meet(amount, o = null) {
      if (t < 0 || !(amount > 0)) return amount;
      if (t <= S.sharp) { met = true; graced = S.grace; tally.perfect++; say('perfect', o); return 0; }
      if (graced > 0) return 0;
      const took = Math.min(left, amount);
      left -= took; graced = S.grace; tally.taken += took;
      if (left > 1e-6) { tally.blocked++; say('block', o); return 0; }
      tally.broken++; rest(S.rest); say('break', o);
      return amount - took;
    },
    clear() { t = -1; wait = 0; asked = 0; graced = 0; met = false; left = S.holds; },
  };
  return api;
}
