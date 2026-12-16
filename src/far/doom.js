// Doom, as the friend says it, in the meadow two share (sandbox-far.js): the word over their head, the red at their
// staff, the mote of it going up into the sky; and then the day gone to blood, the hole opening where theirs opens, and
// everything going up into it here as there: the grass, the leaves, the buildings stone by stone, the trees, the ground
// in pieces, and last, them (their figure is sent as it is carried: sandbox-friend.js, `far.body`). Then the dark, in
// which the meadow is put back, here as there; and a hole in the dark, and the light, and them falling back into it.
// It is this page's own Doom (doom.js `far`), not a second one, and here it is only seen: it never takes the eye of
// whoever plays here, nor their feet, their body or their hands (they can walk and cast all through it); its dark is
// over by itself, and if they go (the line lost) before they are in it, it is let go at once and the meadow put back.
//   sb:far { s: 'doom', e: 'begin', at, y, w, h }   said: at their feet `at`, facing `y`; the hole that way (`w`: x, z), there (`h`)
//   sb:far { s: 'doom', e: 'in' }                   they are in it: the dark (here too, if it is not already)
//   sb:far { s: 'doom', e: 'clear' }                unmade before they were in it (the meadow put back, or wound back)
// One page, one Doom: if this page's own is under way when theirs is said, theirs is not seen here (this page's comes
// first; `missed` counts it); and while theirs is under way here, this page's waits for it (spells.js: a Doom is not
// begun while one is), as it cannot be stopped once said.
import * as THREE from 'three';

const r2 = (n) => Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;
const r3 = (n) => Math.round((Number.isFinite(n) ? n : 0) * 1000) / 1000;
const p3 = (v) => [r2(v.x), r2(v.y), r2(v.z)];
const V = (a) => new THREE.Vector3(Number(a?.[0]) || 0, Number(a?.[1]) || 0, Number(a?.[2]) || 0);
const SAID = new Set(['pre', 'say', 'ask', 'pull']);

export default {
  name: 'doom',
  spells: ['doom'],
  create(ctx) {
    const M = () => ctx.mods.doom ?? null;
    // ---- sending ----
    let was = 'idle';
    // ---- receiving ----
    let begun = 0, opened = 0, dark = 0, back = 0, missed = 0, wasPhase = 'idle', hole = null;
    const tip = (out) => ctx.friend()?.friendTip(out) ?? null;
    return {
      /** (for the checks) its phase here (while it is theirs); how many said, opened, gone dark, and over; not seen for this page's own; where the hole is; and its own account of itself. */
      get state() { const d = M(), on = Boolean(d?.farOn); return { phase: on ? d.phase : 'idle', farOn: on, begun, opened, dark, back, missed, hole, black: d ? r2(d.black) : 0, view: d ? r2(d.view.k) : 0, doom: on ? d.state : null }; },
      watch() {
        const d = M();
        if (!d) return;
        // (the friend's, played here, is not said back to them)
        if (d.farOn) { was = 'far'; return; }
        const now = d.phase, w = ctx.mods.walker;
        if (now === 'say' && was !== 'say') { const { f, C } = d.aim; ctx.say('begin', w.feet, { y: r3(w.yaw), w: [r3(f.x), r3(f.z)], h: p3(C) }); }
        else if (now === 'in' && was === 'pull') ctx.say('in');
        else if (now === 'idle' && SAID.has(was)) ctx.say('clear');
        was = now;
      },
      /** (sending) where this page's player's figure is while it carries them up into it: sent as theirs (sandbox-friend.js) */
      body() { return M()?.carried ?? null; },
      hear(m) {
        const d = M();
        if (!d) return;
        if (m.e === 'begin' && m.at && Array.isArray(m.h)) {
          const way = Array.isArray(m.w) ? { x: Number(m.w[0]) || 0, z: Number(m.w[1]) || 0 } : null, h = V(m.h);
          if (d.far('begin', { at: m.at, yaw: m.y, way, hole: h, tip })) { begun++; hole = p3(h); } else missed++;
        } else if (m.e === 'in') d.far('in');
        else if (m.e === 'clear') d.far('clear');
      },
      update() {
        const d = M();
        if (!d) return;
        // (this page's own goes on by itself, in spells.js: here, only what it has come to)
        const p = d.farOn ? d.phase : 'idle';
        if (p === 'pull' && wasPhase !== 'pull') opened++;
        if (p === 'in' && wasPhase !== 'in') dark++;
        if (p === 'idle' && wasPhase === 'fall') back++;
        wasPhase = p;
      },
      join() { was = 'idle'; },
      clear() { const d = M(); if (d?.farOn) d.far('clear'); },
    };
  },
};
