// The Shrine, as the friend calls it, in the meadow two share (sandbox-far.js): the world going out about them, the ring
// of it running out over the ground from where they stand and its dark red dome shutting overhead, of their kind (the
// slow, or the fast) and as wide as they drew it; the cuts all through it, its water, its fan of Cleaves at the end, and
// it breaking, all when theirs does. Whoever plays here and stands in it is in it: the dome round them, the day put out,
// the great Cleaves coming down past them. It is this page's own Shrine (shrine.js `far`), not a second one: it cuts
// nobody here (what it does to whoever plays is judged on the friend's page, `sb:hit`) and its great Cleaves here are
// only seen; what it breaks of the meadow is this page's own, as theirs breaks theirs.
//   sb:far { s: 'shrine', e: 'begin', at, kind, r }  called at `at`: of `kind` ('classic', the slow; 'shrine', the fast), `r` wide
//   sb:far { s: 'shrine', e: 'break' }             broken before its time (by Unlimited Void, there)
//   sb:far { s: 'shrine', e: 'clear' }             gone at once (unmade, or wound away)
// One page, one Shrine: if this page's own is under way when theirs comes, theirs is not seen here (this page's comes
// first; `missed` counts it). If whoever plays here calls theirs while the friend's stands here, the friend's is put
// away here and this page's begins (shrine.js `hold`). The width this page's own is drawn to is kept for it.
const r2 = (n) => Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;
const p3 = (v) => [r2(v.x), r2(v.y), r2(v.z)];
const STANDS = new Set(['hush', 'rise', 'live', 'finale']);

export default {
  name: 'shrine',
  spells: ['shrine'],
  create(ctx) {
    const S = () => ctx.mods.shrine ?? null;
    // ---- sending ----
    let was = 'idle';
    // ---- receiving ----
    let begun = 0, rose = 0, finale = 0, fell = 0, broke = 0, missed = 0, kind = null, wasPhase = 'idle';
    return {
      /** (for the checks) its phase here (while it is theirs); how many called, risen, come to their end, fallen and broken, and not seen for this page's own; its kind, middle and width; how far the eye here is in it. */
      get state() { const s = S(), on = Boolean(s?.farOn); return { phase: on ? s.phase : 'idle', farOn: on, begun, rose, finale, fell, broke, missed, kind, centre: on ? p3(s.centre) : null, R: on ? r2(s.radius) : 0, grade: s ? r2(s.grade) : 0, black: s ? r2(s.black) : 0, size: s ? r2(s.size) : 0 }; },
      watch() {
        const s = S();
        if (!s) return;
        // (the friend's, played here, is not said back to them)
        if (s.farOn) { was = 'far'; return; }
        const now = s.phase;
        if (now === 'hush' && was !== 'hush') ctx.say('begin', s.centre, { kind: s.kind, r: r2(s.radius) });
        if (now === 'fall' && (was === 'rise' || was === 'live')) ctx.say('break');
        else if (now === 'idle' && STANDS.has(was)) ctx.say('clear');
        was = now;
      },
      hear(m) {
        const s = S();
        if (!s) return;
        if (m.e === 'begin' && m.at) { if (s.far(m.kind, m.at, m.r)) { begun++; kind = m.kind; } else missed++; }
        else if (m.e === 'break') { if (s.farOn && s.breakEarly()) broke++; }
        else if (m.e === 'clear') { if (s.farOn) s.clear(); }
      },
      update() {
        const s = S();
        if (!s) return;
        // (this page's own goes on by itself, in spells.js: here, only what it has come to)
        const p = s.farOn ? s.phase : 'idle';
        if (p === 'live' && wasPhase !== 'live') rose++;
        if (p === 'finale' && wasPhase !== 'finale') finale++;
        if (p === 'fall' && wasPhase !== 'fall') fell++;
        wasPhase = p;
      },
      join() { was = 'idle'; },
      clear() { const s = S(); if (s?.farOn) s.clear(); },
    };
  },
};
