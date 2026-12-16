// What Release Recollection (rose.js) sounds like. It is made mostly of what is not there: the day goes quiet as the palm
// comes near the ground, and twice everything stops. What there is besides is ice, and one chord.
//
//   the ice    what a lake says in a hard frost: a crack far off comes as a chirp that falls, its high part first, because
//              the high part runs faster through the ice; ticks; and the whole plate groaning as it takes the strain
//   the glass  a wet finger round a rim: it comes in slowly, and never quite holds its note
//   the voices no words, and nobody's: three or four of one, far back in a hall
//
// The chord is D, with what is missing from it left out until the garden opens; and at the end of it, only its top note.
// All of it goes by its own way past the world's ducks (the world's own sound is what is ducked), and can be let go at once.
export function createRoseSound({ ctx, play, thud, lane, laneEnd, still, hear, noise, O, G, F, P, chain, env, shaper, head, hillsIn, R = Math.random }) {
  const t = () => ctx.currentTime, RATE = ctx.sampleRate;
  // ---- where it goes: one way for what is in the ear, and a hall four seconds long for the rest. Made anew for each
  // casting, so that one that is cut short takes everything it had laid out for later with it
  let hallB = null, hallConv = null, bus = null, hall = null, hills = null, drone = null, chord = null, hushed = false;
  const hallBuffer = () => {
    if (hallB) return hallB; const n = Math.floor(RATE * 2.4), b = (hallB = ctx.createBuffer(2, n, RATE));
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const s = i / RATE; lp += (0.08 + 0.48 * Math.exp(-s * 1.1)) * (R() * 2 - 1 - lp); d[i] = lp * Math.min(1, s / 0.05) * Math.exp(-s * 1.7) * Math.min(1, (n - i) / (RATE * 0.35)) * 0.3; } }
    return b;
  };
  function open() {
    if (bus) return;
    bus = G(1);
    // dedicated soft-knee compressor + headroom trim so the choir & shatter never clip or starve/pump the live OST
    const comp = ctx.createDynamicsCompressor();
    Object.assign(comp.threshold, { value: -12 }); Object.assign(comp.knee, { value: 12 }); Object.assign(comp.ratio, { value: 4 }); Object.assign(comp.attack, { value: 0.006 }); Object.assign(comp.release, { value: 0.25 });
    const trim = G(0.72);
    chain(bus, comp, trim, head);
    // reuse one persistent ConvolverNode across casts so FFT impulse-response partitioning never stalls the audio thread mid-fight
    if (!hallConv) { hallConv = ctx.createConvolver(); hallConv.buffer = hallBuffer(); }
    hall = G(1); const wet = G(0.68); chain(hall, hallConv, wet, bus);
    hills = G(1); chain(hills, hillsIn);
    bus.parts = [comp, trim, wet, hills]; bus.wet = wet; bus.hills = hills;
  }
  function shut(over) { if (!bus) return; const b = bus, h = hall, hi = hills, at = t(); bus = hall = hills = null; for (const g of [b, hi]) { if (!g) continue; g.gain.cancelScheduledValues(at); g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), at); g.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(0.03, over)); } const o = O('sine', 20), z = G(0); chain(o, z, b); o.start(at); o.stop(at + over + 0.1); o.onended = () => { try { h.disconnect(); } catch {} try { if (hallConv && b.wet) hallConv.disconnect(b.wet); } catch {} for (const n of [...b.parts, b, z]) { try { n.disconnect(); } catch {} } }; }
  const out = (node, wet = 0.35, dry = 0.9) => { chain(node, G(dry), bus); if (wet) chain(node, G(wet), hall); return node; };

  // ---- what it is made of
  /** A rim of glass, rubbed: it swells, and wavers, and goes on a while after. */
  function glass(at, f, level, lasts, { pan = 0, rise = 0.35, wet = 0.8 } = {}) {
    const e = G(0), p = P(pan), vib = O('sine', 4.3 + R()), vd = G(f * 0.0022); chain(vib, vd); vib.start(at); vib.stop(at + lasts + 0.1);
    for (const [k, v, d] of [[1, 1, 0], [1.003, 0.45, 0], [2.005, 0.14, 0.1]]) { const o = O('sine', f * k), g = G(0); vd.connect(o.frequency); chain(o, g, e); env(g.gain, at, [[0, 0.0001], [Math.max(0.015, rise * (1 + d)), v], [lasts * (1 - d * 1.6), 0.0001]], true); o.start(at); o.stop(at + lasts + 0.05); }
    e.gain.value = level; out(chain(e, p), wet); return e;
  }
  /** Ethereal choir voice on one note: lean 2-oscillator + dual formant architecture so chords stay silky without audio-thread underruns. */
  function voices(at, f, level, lasts, { pan = 0, rise = 0.9, wide = 0.6, fall = 1.4 } = {}) {
    const src = G(1), e = G(0), p = P(pan);
    const l = O('sine', 4.7 + 0.6 * R()), d = G(f * 0.004); chain(l, d); l.start(at); l.stop(at + lasts + 0.1);
    for (const [type, det, gain] of [['sawtooth', -0.0035, 0.28], ['triangle', 0.0035, 0.38]]) {
      const o = O(type, f * (1 + det)); d.connect(o.frequency); chain(o, G(gain), src); o.start(at); o.stop(at + lasts + 0.1);
    }
    for (const [hz, q, v] of [[380 + 340 * wide, 3.6, 0.85], [840 + 320 * wide, 4.8, 0.45]]) chain(src, F('bandpass', hz, q), G(v), e);
    env(e.gain, at, [[0, 0.0001], [Math.max(0.05, rise), level * 0.56], [Math.max(rise + 0.05, lasts - fall), level * 0.48], [lasts, 0.0001]], true);
    out(chain(e, p), 0.85, 0.35); return e;
  }
  /** A crack a long way off under the ice: high first, and falling, as a lake's are. */
  function chirp(at, level, { pan = 0, from = 5200, to = 170, lasts = 0.26 } = {}) {
    const o = O('sine', from), e = G(0), p = P(pan);
    env(o.frequency, at, [[0, from], [lasts * 0.14, from * 0.34], [lasts * 0.4, from * 0.11], [lasts, to]], true); chain(o, e); o.start(at); o.stop(at + lasts + 0.05);
    env(e.gain, at, [[0, 0.0001], [0.004, level], [lasts * 0.3, level * 0.4], [lasts, 0.0001]], true); out(chain(e, p), 0.65, 0.75); if (level > 0.12 && hills) chain(p, G(0.45), hills);
  }
  /** A splinter of ice: a very short high ring, with a 4 ms soft attack so it never clicks. */
  function ping(at, f, level, lasts, pan = 0, wet = 0.45) { const o = O('sine', f), e = G(0), p = P(pan); chain(o, e); o.start(at); o.stop(at + lasts + 0.03); env(e.gain, at, [[0, 0.0001], [0.004, level], [lasts, 0.0001]], true); out(chain(e, p), wet, 0.65); }
  function ticks(at, n, over, level, pan = 0, quicken = 0) { for (let i = 0; i < n; i++) { const u = (i + R()) / n, when = at + over * (quicken ? 1 - (1 - u) ** (1 + quicken) : u), e = G(0), p = P(pan + (R() - 0.5) * 0.9), lv = level * (0.4 + 0.6 * R()); env(e.gain, when, [[0, 0.0001], [0.003, lv], [0.014 + 0.018 * R(), 0.0001]], true); out(chain(noise('white', when, when + 0.04), F('bandpass', 2600 + 4800 * R(), 2.8), e, p), 0.25); } }
  /** The whole of it taking the strain. */
  function groan(at, level, lasts, f0 = 62, pan = 0) {
    const o = O('sawtooth', f0), l = F('lowpass', 240, 2.2), e = G(0), j = noise('brown', at, at + lasts + 0.1), jd = G(26); chain(j, F('lowpass', 9, 0.7), jd, o.frequency);
    env(o.frequency, at, [[0, f0], [lasts * 0.55, f0 * 1.22], [lasts, f0 * 0.72]], true); env(l.frequency, at, [[0, 160], [lasts * 0.5, 420], [lasts, 120]], true); env(e.gain, at, [[0, 0.0001], [lasts * 0.35, level], [lasts * 0.8, level * 0.7], [lasts, 0.0001]], true);
    o.start(at); o.stop(at + lasts + 0.05); out(chain(o, l, shaper(2), e, P(pan)), 0.4);
  }
  const low = (at, f, level, lasts) => { const o = O('sine', f * 1.5), e = G(0); env(o.frequency, at, [[0, f * 1.5], [0.09, f]], true); env(e.gain, at, [[0, 0.0001], [0.01, level], [lasts * 0.3, level * 0.55], [lasts, 0.0001]], true); chain(o, e, bus); o.start(at); o.stop(at + lasts + 0.05); };
  const rec = (name, at, gain, o = {}) => { const s = play(name, { at, gain, to: bus, vital: true, ...o }); if (s?.level && o.wet) chain(s.level, G(o.wet), hall); return s; };
  // (hold current gain cleanly before fading out: cancelScheduledValues alone snaps to 0 and causes an audible pop/click)
  const fade = (v, over) => { if (!v) return; const at = t(); for (const e of v) { try { if (e.gain.cancelAndHoldAtTime) e.gain.cancelAndHoldAtTime(at); else { const cur = e.gain.value; e.gain.cancelScheduledValues(at); e.gain.setValueAtTime(Math.max(0.0001, cur), at); } e.gain.setTargetAtTime(0.0001, at, Math.max(0.015, over / 3)); } catch { /* already stopped */ } } };
  const hush = (on, over) => { if (hushed === on) return; hushed = on; still(on ? 1 : 0, over); };

  const cues = {
    // the palm held open over the ground: a note so low and close that it is only known by what it does to the rest
    draw(at, o) {
      open(); fade(drone, 0.2); drone = [glass(at, o.n > 1 ? 73.42 : 146.83, 0.2, 9, { rise: 0.9, wet: 0.5 }), glass(at + 0.1, o.n > 1 ? 110 : 220, 0.1, 9, { rise: 1.1, pan: -0.3 })];
      ticks(at + 0.15, o.n > 1 ? 10 : 6, 1, 0.09); rec('frostbite', at, 0.22, { rate: 1.15, high: 900, shape: [[0, 0.02], [0.9, 1], [2.2, 0.001]] })?.stop(at + 2.3);
      if (o.n > 1) lane(at, 0.45, { a: 0.9, h: 1.4, r: 0.8, tag: 'rose' });
    },
    full(at, o) { open(); glass(at, o.n > 1 ? 587.33 : 440, 0.07, 1.3, { rise: 0.03 }); ping(at, o.n > 1 ? 2349 : 1760, 0.035, 0.5); },
    fizzle(at) { fade(drone, 0.3); drone = null; if (bus) ticks(at, 5, 0.3, 0.08); laneEnd('rose', at, 0.4); },
    kneel(at, o) { open(); fade(drone, 0.7); drone = null; if (o.n > 1) { hush(true, 0.7); laneEnd('rose', at, 0.05); lane(at, 0.16, { a: 0.7, h: 7.1, r: 0.3, tag: 'rose' }); rec('glint', at + 0.15, 0.22, { rate: 0.55, rev: true, low: 1900, shape: [[0, 0.02], [0.78, 1], [0.8, 0.001]], wet: 0.3 })?.stop(at + 0.83); } },
    // the first: a crack, and it is off through the grass
    arm(at, o) {
      open(); const { pan } = hear(o.p); thud(at, 0.75, 0.5, bus); low(at, 49, 0.5, 0.9); rec('ice2', at, 0.75, { rate: 0.92, wet: 0.35 }); rec('crack', at, 0.5, { rate: 0.8 });
      for (let i = 0; i < 6; i++) chirp(at + 0.07 + 0.16 * i + 0.08 * R(), 0.16 * (1 - i * 0.08), { pan: pan + (R() - 0.5) * 1.5, from: 3600 + 3200 * R(), lasts: 0.16 + 0.2 * R() });
      rec('icescrape', at + 0.08, 0.48, { rate: 0.85, wet: 0.3 }); rec('icescrape', at + 0.55, 0.38, { rate: 1.1, pan: 0.4, wet: 0.3 }); groan(at + 0.2, 0.18, 1.3, 70); ticks(at + 0.1, 14, 1.5, 0.11);
      glass(at + 0.12, 293.66, 0.1, 3.4, { rise: 0.5, pan: -0.3 }); glass(at + 0.3, 440, 0.075, 3.4, { rise: 0.6, pan: 0.3 });
    },
    // (the last turn of it, drawn shut)
    shut(at, o) { open(); const { pan, near } = hear(o.p), big = Math.min(2, o.big ?? 1), k = 0.5 + 0.5 * near; rec('ice3', at, 0.8 * k, { rate: 1.05 / big ** 0.4, pan, wet: 0.4 }); rec('snap', at, 0.5 * k, { rate: 0.8, pan }); rec('stress', at, 0.45 * k, { rate: 1.25, pan, from: 2, shape: [[0, 1], [0.5, 0.5], [0.9, 0.001]] })?.stop(at + 1); low(at, 41, 0.6 * k, 0.7); },
    strain(at, o) { open(); const { pan, near } = hear(o.p), k = 0.35 + 0.65 * near; rec('ice4', at, 0.5 * k, { rate: 1 + 0.3 * R(), pan, wet: 0.3 }); chirp(at, 0.12 * k, { pan, from: 4200, lasts: 0.2 }); ticks(at, 5, 0.25, 0.14 * k, pan); },
    wither(at) { open(); for (const [i, f] of [587.33, 440, 349.23, 293.66].entries()) glass(at + 0.35 * i, f, 0.06, 2.6, { rise: 0.1, pan: 0.5 - 0.33 * i }); ticks(at, 24, 2.6, 0.07); laneEnd('rose', at, 0.5); },
    // the second: the land goes, out to the hills, in a little under two seconds; and it is one sound, stopped
    freeze(at, o) {
      open(); const { pan } = hear(o.p); thud(at, 1.1, 0.9, bus); low(at, 36.7, 0.85, 1.7); rec('boom', at, 0.5, { rate: 0.62, low: 900, wet: 0.3 }); rec('ice2', at, 0.95, { rate: 0.7, wet: 0.5 }); rec('rockbreak', at + 0.02, 0.35, { rate: 0.8, high: 200 });
      for (let i = 0; i < 12; i++) { const u = i / 12; chirp(at + 0.05 + 1.65 * u ** 0.8 + 0.05 * R(), 0.18 * (1 - 0.5 * u), { pan: pan + (R() - 0.5) * 1.8, from: 6200 - 2800 * u + 1200 * R(), to: 150 - 60 * u, lasts: 0.2 + 0.32 * u }); }
      for (let i = 0; i < 4; i++) rec(i % 2 ? 'icescrape' : 'iceburn', at + 0.05 + 0.4 * i, 0.38, { rate: 0.78 + 0.14 * i, pan: i % 2 ? -0.55 : 0.55, shape: [[0, 0.5], [0.3, 1], [0.8, 0.001]] })?.stop(at + 0.95 + 0.4 * i);
      groan(at, 0.36, 1.85, 46, -0.3); groan(at + 0.35, 0.26, 1.45, 69, 0.4); ticks(at, 26, 1.75, 0.14);
      { const n = noise('pink', at, at + 1.9), f = F('bandpass', 400, 1.1), e = G(0); env(f.frequency, at, [[0, 320], [1.8, 5200]], true); env(e.gain, at, [[0, 0.0001], [0.3, 0.12], [1.72, 0.5], [1.8, 0.0001]], true); out(chain(n, f, e), 0.15); }
    },
    // (one stroke, low, as if the whole plate had been struck once. And then there is nothing at all)
    lock(at) { open(); low(at, 36.7, 0.9, 1.1); thud(at, 0.7, 0.35, bus); rec('crack', at, 0.45, { rate: 0.6, wet: 0.7 }); ping(at + 0.02, 1174.66, 0.04, 0.7, 0, 1.2); lane(at, 0.02, { a: 0.03, h: 0.7, r: 0.15, tag: 'rose' }); },
    // the great one opens: a rim of glass, and over it, when there has been nothing long enough, one voice
    bloom(at) {
      open(); glass(at, 440, 0.2, 5, { rise: 0.22 }); glass(at + 0.35, 659.25, 0.07, 4.4, { rise: 0.6, pan: 0.35 }); chord = [voices(at + 0.12, 440, 0.34, 4.4, { rise: 0.55, wide: 0.35 })];
      rec('leaf', at + 0.2, 0.18, { rate: 0.5, high: 700, wet: 0.5 }); for (let i = 0; i < 5; i++) ping(at + 0.25 + 0.2 * i + 0.1 * R(), [1760, 2349.3, 2637, 3520, 1318.5][i], 0.022, 0.9, R() - 0.5, 1);
    },
    // all of them: the chord comes up from its root; and as the eye goes up over the land, it turns to the one it was always going to
    garden(at) {
      open(); chord ??= []; const on = 3.15, up = 1.45, add = (e) => chord.push(e);
      for (const [f, v, pan, w] of [[73.42, 0.46, 0, 0.22], [146.83, 0.38, -0.35, 0.42], [220, 0.34, 0.35, 0.52], [349.23, 0.28, -0.5, 0.72]]) add(voices(at, f, v, up + 0.22, { pan, rise: 0.65, wide: w, fall: 0.35 }));
      for (const [f, v, pan, w] of [[58.27, 0.52, 0, 0.3], [116.54, 0.42, -0.3, 0.5], [174.61, 0.36, 0.4, 0.7], [293.66, 0.36, -0.45, 0.85], [440, 0.32, 0.45, 0.95]]) add(voices(at + up - 0.1, f, v, on - up + 0.2, { pan, rise: 0.45, wide: w, fall: 0.2 }));
      low(at + up, 29.1, 0.62, 1.8); add(glass(at + up, 880, 0.07, on - up + 0.5, { rise: 0.5 }));
      // (and each that opens, a crystal harmonic shimmer of the chord — clean voice budget so the audio thread never starves)
      const A = [587.33, 698.46, 880, 1174.7, 1318.5, 1396.9, 1760, 2349.3, 2637], B = [587.33, 698.46, 880, 932.3, 1174.7, 1396.9, 1760, 1864.7, 2793.8];
      for (let i = 0; i < 28; i++) { const u = (i / 28) ** 0.75, when = u * (on - 0.15), s = when < up ? A : B; ping(at + when + 0.03 * R(), s[Math.floor(R() * s.length)] * (R() < 0.25 ? 2 : 1), 0.016 + 0.018 * R(), 0.45 + 0.75 * R(), (R() - 0.5) * 1.6, 0.8); }
      // (what is drunk goes by a beat that is not the caster's)
      for (let i = 0; i < 4; i++) { const w = at + 0.1 + 0.74 * i; low(w, 44, 0.28 - 0.04 * i, 0.22); low(w + 0.2, 38, 0.2 - 0.03 * i, 0.26); }
    },
    // the second silence: it is cut off, and only the hall has it a moment longer
    hush(at) { open(); fade(chord, 0.08); chord = null; lane(at, 0.02, { a: 0.04, h: 0.78, r: 0.1, tag: 'rose' }); ping(at + 0.1, 1174.66, 0.03, 0.9, 0, 0.7); },
    crack(at) { open(); ticks(at, 22, 0.42, 0.26, 0, 1.4); rec('ice4', at, 0.32, { rate: 1.5 }); rec('ice4', at + 0.2, 0.44, { rate: 1.25, pan: -0.4 }); chirp(at + 0.12, 0.18, { pan: 0.5 }); chirp(at + 0.28, 0.22, { pan: -0.5, from: 6400 }); },
    // and the end: a hand shut on it. Under everything; all of it at once; and a great deal of glass, coming down for a long time
    end(at, o) {
      open(); const big = Math.min(1.6, o.big ?? 1); laneEnd('rose', at, 1.2);
      thud(at, 1.25, 1.25, bus); low(at, 31, 0.82 * big ** 0.2, 2.4); rec('deep', at, 0.7, { rate: 0.8, wet: 0.3 }); rec('boom', at, 0.55, { rate: 0.75, wet: 0.3 });
      rec('ice', at, 0.88, { rate: 0.62, wet: 0.5 }); rec('ice', at + 0.03, 0.7, { rate: 0.95, pan: -0.5, wet: 0.45 }); rec('ice3', at + 0.02, 0.78, { rate: 0.7, pan: 0.5, wet: 0.45 }); rec('ice2', at + 0.12, 0.62, { rate: 1.1, wet: 0.45 }); rec('shing', at, 0.36, { rate: 0.6, wet: 0.75 }); rec('tail', at + 0.1, 0.35, { rate: 0.7, hills: 0.3 });
      { const n = noise('white', at, at + 2.4), f = F('highpass', 2600, 0.7), e = G(0); env(e.gain, at, [[0, 0.0001], [0.008, 0.42], [0.14, 0.18], [0.8, 0.06], [2.3, 0.0001]], true); out(chain(n, f, e), 0.4, 0.75); }
      for (let i = 0; i < 36; i++) { const u = (i / 36) ** 1.8; ping(at + 0.01 + 3.4 * u + 0.04 * R(), 1800 + 6800 * R() ** 1.4, 0.065 * (1 - u) ** 1.3 + 0.008, 0.14 + 0.45 * R(), (R() - 0.5) * 1.8, 0.48); }
      // (what is left of the chord: no root, no voices. It does not end; it is only heard less)
      for (const [w, f, v, pan] of [[1.7, 440, 0.1, -0.3], [2.1, 587.33, 0.085, 0.3], [2.9, 698.46, 0.07, 0], [5.2, 659.25, 0.06, -0.2], [7.6, 587.33, 0.07, 0.1], [10.2, 880, 0.04, 0]]) glass(at + w, f, v, 4.6, { pan, rise: 0.7, wet: 0.95 });
      rec('whistle', at + 1.2, 0.18, { low: 1500, shape: [[0, 0.01], [3, 1], [8, 0.5], [12, 0.001]] })?.stop(at + 13.5);
    },
    // (the eye given back: what lives here comes back too, in its own time)
    after() { hush(false, 9); },
    stop(at) { laneEnd('rose', at, 0.4); hush(false, 3); drone = chord = null; shut(hallB && bus ? 0.5 : 0.1); },
  };
  return (o) => { const f = cues[o.what]; if (f) f(t(), o); };
}
