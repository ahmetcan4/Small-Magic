// Release Recollection, as the friend casts it, in the meadow two share (sandbox-far.js): ice run out through the grass
// from where they kneel, the way they face, and its briars; the garden standing; and held again, the whole land frozen,
// the great rose opening over where theirs stands, the garden in bloom about it, and all of it breaking, beat for beat
// with theirs; then petals, and the land given back. It is this page's own (rose.js `far`), not a second one: it holds
// and drinks from nobody here, gives nothing to whoever plays and does not take their eye or put them on their knees
// (what it does to them is judged on the friend's page, `sb:hit`). Its briars and roses are grown here as they grow
// there, of the same kinds and in the same places and times, not leaf for leaf; on a slow card as few as this page's own.
//   sb:far { s: 'rose', e: 'ready' }                   it is in their hand (or carried): what it is drawn with is made and
//                                                      built here too, ahead of it (main.js `warmRose`), so that it does not stall
//   sb:far { s: 'rose', e: 'arm', at, y }              the briars: from their palm at `at`, faced yaw `y`
//   sb:far { s: 'rose', e: 'release', at, y, h }       the garden: from `at`, faced `y`, its great rose over `h`
//   sb:far { s: 'rose', e: 'wither' }                  the garden given back unbloomed
//   sb:far { s: 'rose', e: 'clear' }                   gone at once (unmade, or wound away)
// One page, one garden: if this page's own is under way when theirs comes, theirs is not seen here (this page's comes
// first; `missed` counts it). If whoever plays here casts theirs while the friend's stands here, the friend's is put
// away here and this page's begins (rose.js `hold`).
import * as THREE from 'three';

const r2 = (n) => Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;
const r3 = (n) => Math.round((Number.isFinite(n) ? n : 0) * 1000) / 1000;
const p3 = (v) => [r2(v.x), r2(v.y), r2(v.z)];
const V = (a) => new THREE.Vector3(Number(a?.[0]) || 0, Number(a?.[1]) || 0, Number(a?.[2]) || 0);
const STANDING = new Set(['arm', 'stand', 'draw', 'release']);

export default {
  name: 'rose',
  spells: ['rose'],
  create(ctx) {
    const R = () => ctx.mods.rose ?? null;
    // ---- sending ----
    let was = 'idle', readySaid = false;
    // ---- receiving ----
    let warmed = false, armed = 0, released = 0, withered = 0, broke = 0, missed = 0, wasPhase = 'idle', heart = null;
    return {
      /** (for the checks) its phase here (while it is theirs); whether it was made ready ahead; how many armed, released, withered, broken, and not seen for this page's own; where it kneels and its great rose; how much is grown. */
      get state() { const r = R(), on = Boolean(r?.farOn); return { phase: on ? r.phase : 'idle', farOn: on, warmed, made: Boolean(r?.made), armed, released, withered, broke, missed, centre: on ? p3(r.centre) : null, heart, counts: on ? r.counts : null, day: r ? r2(r.day) : 0 }; },
      watch() {
        const r = R();
        if (!r) return;
        // (made: once it is in hand, or carried, so that theirs is made ahead too)
        if (r.made && !readySaid) { readySaid = true; ctx.say('ready'); }
        // (the friend's, played here, is not said back to them)
        if (r.farOn) { was = 'far'; return; }
        const now = r.phase, w = ctx.mods.walker;
        if (now === 'arm' && was !== 'arm') ctx.say('arm', r.centre, { y: r3(w.yaw) });
        else if (now === 'release' && was !== 'release') ctx.say('release', r.centre, { y: r3(w.yaw), h: p3(r.heart) });
        else if (now === 'wither' && was !== 'wither') ctx.say('wither');
        else if (now === 'idle' && STANDING.has(was)) ctx.say('clear');
        was = now;
      },
      hear(m) {
        const r = R();
        if (!r) return;
        if (m.e === 'ready') { if (!warmed) { warmed = true; ctx.mods.warmRose?.(); } return; }
        if (m.e === 'arm' && m.at) { if (r.far('arm', m.at, m.y)) armed++; else missed++; }
        else if (m.e === 'release' && m.at) { const h = Array.isArray(m.h) ? V(m.h) : null; if (r.far('release', m.at, m.y, h)) { released++; heart = h ? p3(h) : null; } else if (!r.farOn) missed++; }
        else if (m.e === 'wither') { if (r.far('wither')) withered++; }
        else if (m.e === 'clear') r.far('clear');
      },
      update() {
        const r = R();
        if (!r) return;
        // (this page's own goes on by itself, in spells.js: here, only what it has come to)
        const p = r.farOn ? r.phase : 'idle';
        if (p === 'after' && wasPhase === 'release') broke++;
        wasPhase = p;
      },
      join() { was = 'idle'; readySaid = false; },
      clear() { const r = R(); if (r?.farOn) r.far('clear'); },
    };
  },
};
