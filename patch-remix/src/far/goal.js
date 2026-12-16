// What the friend's shots go after, in the meadow two share (src/far/vermilion.js, constellation.js, earth.js). Theirs
// go after whatever is against them on their page (main.js: the nearest within 100 m), and turn after it as they fly;
// so that theirs here go the same ways, what that is is said as it changes, while any is under way: the friend
// themselves (who is here as they are, and is gone after here as they are), someone else (where they stand, a few times
// a second, and how tall), or no one. (Not a file sandbox-far.js plays: it has no default.)
//   { you: 1 } | { g: [x, y, z], h } | {}
import * as THREE from 'three';

const r2 = (n) => Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;

/** Sending: what this page's own go after now (as main.js gives them it, in the sandbox), as it is said. */
export function goalSaid(ctx) {
  const m = ctx.mods, o = m.entities?.nearest?.(m.player, 100, m.walker?.feet) ?? null;
  if (!o) return {};
  if (o === ctx.friend()?.entity) return { you: 1 };
  return { g: [r2(o.pos.x), r2(o.pos.y), r2(o.pos.z)], h: r2(o.height ?? 1.7) };
}

/** Sending: says it when it is someone else than it was at once, and where they are now a few times a second. */
export function createGoalSay(ctx) {
  let was = null, since = 0;
  return {
    /** Each frame while theirs are under way (`force`: said whatever it is, as one begins). */
    say(dt, force = false) {
      const g = goalSaid(ctx), who = g.you ? 'you' : g.g ? 'at' : 'none';
      since += dt;
      if (force || who !== was?.who) { ctx.say('goal', null, g); was = { who, g: g.g }; since = 0; return; }
      if (who === 'at' && since > 0.1 && Math.hypot(g.g[0] - was.g[0], g.g[1] - was.g[1], g.g[2] - was.g[2]) > 0.3) { ctx.say('goal', null, g, false); was.g = g.g; since = 0; }
    },
    reset() { was = null; },
  };
}

/** Receiving: what theirs go after here. */
export function createGoal(ctx) {
  let kind = null, h = 1.7;
  const feet = new THREE.Vector3(), to = new THREE.Vector3(), out = new THREE.Vector3();
  return {
    hear(m) {
      if (m.you) kind = 'you';
      else if (Array.isArray(m.g)) { to.set(Number(m.g[0]) || 0, Number(m.g[1]) || 0, Number(m.g[2]) || 0); h = Number(m.h) || 1.7; if (kind !== 'at') feet.copy(to); kind = 'at'; }
      else kind = null;
    },
    update(realDt) { if (kind === 'at') feet.lerp(to, 1 - Math.exp(-realDt * 12)); },
    get kind() { return kind; },
    /** Where on them, so far up them (0 their feet, 1 the top of them), and so much higher; or nothing, if no one. */
    at(k, add = 0) {
      if (kind === 'you') { const w = ctx.mods.walker.feet; return out.set(w.x, w.y + 1.82 * k + add, w.z); }
      return kind === 'at' ? out.set(feet.x, feet.y + h * k + add, feet.z) : null;
    },
    clear() { kind = null; },
  };
}
