// Vermilion, as the friend looses it, in the meadow two share (sandbox-far.js): each small red light seen leaving their
// staff, going the way theirs went, turning after what theirs turned after (goal.js), and bursting where theirs burst,
// the eleventh the greatest. A second Vermilion of this page's (vermilion.js `far`), harming nothing here; in a fight
// theirs bursts on whoever is here as it reaches them (what it does to them is judged on the friend's page).
// This page's own are watched, and each is said as it goes and as it bursts.
//   sb:far { s: 'vermilion', e: 'goal', you | g, h }                  what theirs go after (goal.js), said before the first goes
//   sb:far { s: 'vermilion', e: 'shot', at, v, lock, last, n, id }    loosed: at `at` going along v, after its mark (lock) or not
//   sb:far { s: 'vermilion', e: 'burst', at, id, on, you }            burst there (on someone, if on; on the friend, if you)
import * as THREE from 'three';
import { createVermilion } from '../vermilion.js';
import { createGoal, createGoalSay } from './goal.js';

const r2 = (n) => Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;
const p3 = (v) => [r2(v.x), r2(v.y), r2(v.z)];
const d4 = (v) => [Math.round(v.x * 1e4) / 1e4, Math.round(v.y * 1e4) / 1e4, Math.round(v.z * 1e4) / 1e4];
const V = (a) => new THREE.Vector3(Number(a?.[0]) || 0, Number(a?.[1]) || 0, Number(a?.[2]) || 0);

export default {
  name: 'vermilion',
  spells: ['vermilion'],
  create(ctx) {
    const R = () => ctx.mods.vermilion ?? null;
    // ---- sending ----
    const mine = new Map(), goalSay = createGoalSay(ctx);
    let next = 1;
    // ---- receiving ----
    const theirs = new Map(), flying = new Set(), offs = [], goal = createGoal(ctx), tip = new THREE.Vector3(), me = new THREE.Vector3(), ab = new THREE.Vector3(), hit = new THREE.Vector3();
    let copy = null, warming = 0, muted = false, after = 0, shot = 0, burst = 0, onYou = 0, toldYou = 0, at = null, said = null;
    const tipOf = () => ctx.friend()?.friendTip?.(tip) ?? null;
    const chest = (out) => { const f = ctx.mods.walker.feet; return out.set(f.x, f.y + 0.95, f.z); };
    function make() {
      if (copy) return copy;
      copy = ctx.make(createVermilion, { heard: (what, o) => { if (!muted) ctx.cue(what, o); } });
      copy.target = () => goal.at(0.5);
      // (in a fight, whoever is here is in its way as they are here: it bursts on them)
      copy.hits = (a, b) => {
        if (!ctx.friend()?.pvp) return null;
        chest(me); ab.subVectors(b, a);
        const l2 = ab.lengthSq(), u = l2 > 0 ? THREE.MathUtils.clamp(hit.subVectors(me, a).dot(ab) / l2, 0, 1) : 0;
        hit.copy(a).addScaledVector(ab, u);
        return hit.distanceTo(me) < 0.8 ? hit : null;
      };
      // (one drawn once, unseen, behind the eye and going nowhere: so the first the friend looses does not stall this page)
      const back = ctx.camera.getWorldDirection(new THREE.Vector3()).negate();
      muted = true; copy.far(ctx.camera.position.clone().addScaledVector(back, 3), back, false, false, 1); copy.update(0, 0, ctx.camera.position); warming = 2;
      return copy;
    }
    const endWarm = () => { if (warming > 0) { warming = 0; copy.clear(); muted = false; } };
    return {
      /** (for the checks) how many of theirs are in the air here; how many have gone, and burst here (on whoever is here, and how many there were said to be); where the last burst here, and where it burst there, and how far apart each was; what they go after. */
      get state() { return { flying: copy?.count ?? 0, shot, burst, onYou, toldYou, offs, at, said, goal: goal.kind }; },
      watch(dt) {
        const r = R();
        if (!r) return;
        const now = r.shots;
        let fresh = false;
        for (const s of now) if (!mine.has(s)) { fresh = true; break; }
        // (what they go after, before the first of them, and as it changes while any is in the air)
        if (fresh && mine.size === 0) goalSay.say(dt, true); else if (mine.size || fresh) goalSay.say(dt);
        for (const s of now) {
          if (mine.has(s)) continue;
          const id = next++;
          mine.set(s, id);
          ctx.say('shot', s.p, { v: d4(s.v), lock: s.lock ? 1 : 0, last: s.last ? 1 : 0, n: s.n, id });
        }
        for (const [s, id] of mine) {
          if (now.includes(s)) continue;
          mine.delete(s);
          // (on someone: on whom it went after, or on the friend)
          const f = ctx.friend(), o = ctx.mods.entities?.nearest?.(ctx.mods.player, 100, s.p);
          const you = Boolean(f?.pvp) && Math.hypot(f.friendPos.x - s.p.x, f.friendPos.y + 0.95 - s.p.y, f.friendPos.z - s.p.z) < 1.8;
          const on = you || (o && Math.hypot(o.pos.x - s.p.x, o.pos.y + (o.height ?? 1.7) * 0.5 - s.p.y, o.pos.z - s.p.z) < 1.8);
          ctx.say('burst', s.p, { id, on: on ? 1 : 0, ...(you ? { you: 1 } : {}) });
        }
      },
      hear(m) {
        if (m.e === 'goal') { goal.hear(m); return; }
        const c = make();
        endWarm();
        if (m.e === 'shot' && m.at) {
          const s = c.far(m.at, V(m.v), Boolean(m.lock), Boolean(m.last), Number(m.n) || 1, tipOf() ?? m.at);
          if (!s) return;
          shot++; after = 1.5; flying.add(s); theirs.set(m.id, s);
          // (one whose end was never heard of is let go of)
          if (theirs.size > 32) theirs.delete(theirs.keys().next().value);
        } else if (m.e === 'burst' && m.at) {
          said = p3(m.at); if (m.you) toldYou++;
          const s = theirs.get(m.id); theirs.delete(m.id);
          // (still on its way here: it bursts where theirs did, now; and how far from there it burst here, if it already had)
          if (s && flying.has(s)) { s.at = m.you ? chest(new THREE.Vector3()) : m.at.clone(); s.on = Boolean(m.on); if (!m.you) offs.push(0); }
          else if (s && !m.you) offs.push(r2(s.p.distanceTo(m.at)));
          // (on the friend there: on whoever is here, where they are now, as it is felt; even if here it met the land first)
          // (unless here it burst on them already)
          if (m.you && !(s && (flying.has(s) || s.onYou))) {
            const d = m.at.clone().sub(chest(me)); if (d.lengthSq() < 1e-4) d.set(0, -1, 0);
            muted = true; const b = c.far(chest(new THREE.Vector3()), d, false, false, 1); muted = false;
            if (b) { b.at = b.p.clone(); b.on = true; flying.add(b); after = 1.5; }
          }
          if (offs.length > 24) offs.shift();
        }
      },
      update(dt, realDt, see) {
        if (!copy) return;
        if (warming > 0) { if (--warming === 0) { copy.clear(); muted = false; } return; }
        goal.update(realDt);
        // (only while theirs are in the air, and a little after, as their sparks go out)
        if (!copy.count && (after -= realDt) <= 0) return;
        copy.update(dt, realDt, ctx.camera.position);
        for (const s of flying) if (!copy.shots.includes(s)) { flying.delete(s); burst++; at = p3(s.p); if (s.p.distanceTo(chest(me)) < 1.5) { onYou++; s.onYou = true; } }
        see({ white: copy.white, shake: copy.shake * 0.5, at: copy.struck });
      },
      join() { make(); mine.clear(); goalSay.reset(); },
      clear() { goal.clear(); theirs.clear(); flying.clear(); if (copy) { muted = true; copy.clear(); muted = false; } },
    };
  },
};
