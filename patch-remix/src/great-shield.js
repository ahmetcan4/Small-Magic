// The player's guard against the night wizard: the parry's cap, and the great shield. (Night work: local only.)
//
// blendi, 2026-12-09: "It's like a dome, like a segment of a sphere that's hollow", "a small one next to me, bigger
// and bigger"; then his own picture of it, "This is good". The great shield is seven hollow segments of a sphere
// (caps: bowls of thick gold glass on their sides) held out before the wizard along where they look, their bulge
// toward what comes, the smallest at their hand and each beyond it larger and deeper. It stands in the world before
// the wizard's body: the game is played from behind them.
//
// Each cap is honey glass: seen through where it faces the eye, deep gold where it turns away, with a bright thick
// lip and a figure engraved in it; the farthest that stands has a honeycomb in it. They come up almost at once, the
// nearest first. What strikes the shield strikes the farthest cap that still stands: a ring runs out over it from
// where it was struck, cracks spread from there as it is strained, and when it gives it bursts into the shards it
// is built of. If caps still stand when it is let go, they are thrown forward one after another.
import * as THREE from 'three';

const N = 7, SIDES = [6, 8, 5, 12, 7, 10, 9];
/** Each cap: how much of a sphere it is (rad, from its middle to its rim), how far before the wizard its rim stands (m), and how wide it is (m, to its rim). */
// (blendi, 2026-12-09: "this is not enveloping him enough, it's like a thin cone": wide deep bowls whose rims stand about the wizard, not a row out before them)
const OPEN = [1.15, 1.18, 1.2, 1.23, 1.25, 1.28, 1.3], FAR = [0.0, 0.1, 0.25, 0.45, 0.7, 1.0, 1.4], WIDE = [0.9, 1.15, 1.45, 1.8, 2.2, 2.65, 3.15];
/** How high on the wizard it is held (m); it never points lower than this (rad above level). */
const HELD = 1.25, LEAN = [0.14, 0.3];
// (blendi, 2026-12-09: from behind "this almost looks very circular still": each cap is turned a little more aside and up than the one within it,
// about the wizard, so from behind them the rims part on one side and crowd on the other and the caps are seen as shells, one over another)
const FAN = { aside: [0, 0], up: 0 };   // (tried [0.05, 0.065] and 0.022; blendi: "why is it now off center? Let's not do this": all on one line again)
/** They come up one after another, this long apart (s), each taking this long (s). (blendi: "a bit slower, and each one the same amount of time between") */
const GAP = 0.11, FORMS = 0.38;
/** How big each is written at the staff before it goes out to its place (m, to its rim). */
const WRIT = 0.3;   // (it is held this much above where the eye looks, and never lower than this)

// A dial's glass, built of the shards it will break into: rings of cells, each cell cut corner to corner.
function dial(R, seed, open) {
  let s = seed * 9301 + 49297; const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  const pos = [], cen = [], sd = [], uv = [], RINGS = 8, rAt = (k) => Math.pow(k / RINGS, 0.8);
  // (t: how far from its middle to its rim, along the glass)
  const rho = R / Math.sin(open), P = (t, a) => { const th = t * open, w = rho * Math.sin(th); return [w * Math.cos(a), w * Math.sin(a), -rho * (Math.cos(th) - Math.cos(open)), t * Math.cos(a), t * Math.sin(a)]; };
  for (let k = 0; k < RINGS; k++) {
    const n = 5 + 4 * k, r0 = rAt(k), r1 = rAt(k + 1), off = rnd() * 6.2832, edges = [];
    for (let j = 0; j < n; j++) edges.push(off + ((j + (rnd() - 0.5) * 0.55) / n) * 6.2832);
    edges.push(edges[0] + 6.2832);
    for (let j = 0; j < n; j++) {
      const a0 = edges[j], a1 = edges[j + 1], m = Math.max(2, Math.ceil((a1 - a0) / 0.09)), flip = rnd() < 0.5, shards = k === 0 ? [[]] : [[], []];
      const q = (u, v) => P(r0 + (r1 - r0) * v, a0 + (a1 - a0) * u), dg = (u) => (flip ? 1 - u : u);
      for (let i = 0; i < m; i++) {
        const u0 = i / m, u1 = (i + 1) / m;
        if (k === 0) { shards[0].push([q(u0, 0), q(u1, 1), q(u0, 1)]); continue; }
        // (below its cut, and above it)
        shards[0].push([q(u0, 0), q(u1, 0), q(u1, dg(u1))], [q(u0, 0), q(u1, dg(u1)), q(u0, dg(u0))]);
        shards[1].push([q(u0, dg(u0)), q(u1, dg(u1)), q(u1, 1)], [q(u0, dg(u0)), q(u1, 1), q(u0, 1)]);
      }
      for (const tris of shards) {
        if (!tris.length) continue;
        const c = [0, 0, 0]; for (const t of tris) for (const p of t) { c[0] += p[0]; c[1] += p[1]; c[2] += p[2]; }
        const cn = tris.length * 3, sv = [rnd(), rnd(), rnd(), rnd()];
        for (const t of tris) for (const p of t) { pos.push(p[0], p[1], p[2]); cen.push(c[0] / cn, c[1] / cn, c[2] / cn); sd.push(sv[0], sv[1], sv[2], sv[3]); uv.push(p[3], p[4]); }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(cen, 3));
  g.setAttribute('aS', new THREE.Float32BufferAttribute(sd, 4)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

// (each dial's glass, made once a page: the same for every shield, and some tens of milliseconds to make, so it may be
// made a little at a time ahead, `readyDials`, as Erebus is made in the middle of play)
const dialsMade = new Map();
const dialOf = (R, seed, open) => { const k = `${R}|${seed}|${open}`; let g = dialsMade.get(k); if (!g) dialsMade.set(k, (g = dial(R, seed, open))); return g; };
/** Makes the dials' glass ahead, one a frame (`breath`: a promise of the next). */
export async function readyDials(breath) {
  for (let i = 0; i < N; i++) { dialOf(WIDE[i], i + 3, OPEN[i]); await breath(); }
  dialOf(0.72, 2, 0.84); await breath();
}

const VERT = /* glsl */ `
  attribute vec3 aC; attribute vec4 aS;
  uniform float uBreak, uR, uD, uScale, uCot, uBulge, uGo, uGround; uniform vec2 uCrackAt; uniform vec3 uFrom;
  varying vec2 vP; varying float vGone, vSeed, vH; varying vec3 vN, vV;
  void main() {
    // (written flat, and bulged into its bowl as it goes out: uBulge)
    vec3 p = position; p.z *= uBulge; vP = uv; vSeed = aS.x; float gone = 0.0;
    vec3 n = normalize(mix(vec3(0.0, 0.0, -1.0), normalize(position - vec3(0.0, 0.0, uR * uCot)), uBulge));
    if (uBreak >= 0.0) {
      // (it gives from where it was struck outward)
      float t = max(0.0, uBreak - distance(aC.xy / uR, uCrackAt) * 0.075);
      gone = t;
      vec3 ax = normalize(aS.xyz * 2.0 - 1.0 + 0.001); float ang = t * (3.0 + 9.0 * aS.w), ca = cos(ang), sa = sin(ang);
      vec3 q = p - aC; q = q * ca + cross(ax, q) * sa + ax * dot(ax, q) * (1.0 - ca);
      n = n * ca + cross(ax, n) * sa + ax * dot(ax, n) * (1.0 - ca);
      vec2 out2 = aC.xy / uR - uCrackAt; out2 = out2 / (length(out2) + 0.05);
      // (outward from the blow, and back toward the wizard: it was struck from before)
      vec3 v = vec3(out2 * uR * (0.9 + 1.8 * aS.y), (2.5 + 10.0 * aS.z * aS.z) * (0.7 + 0.3 * uR));   // (some of them go by the eye)
      p = aC + q * max(0.0, 1.0 - t * 1.1) + v * t * (1.0 - 0.3 * min(t, 1.0)) + vec3(0.0, -2.4 * t * t, 0.0);
    }
    vGone = gone;
    p *= uScale; p += mix(uFrom, vec3(0.0, 0.0, -uD), uGo);
    vec4 mv = modelViewMatrix * vec4(p, 1.0); vH = (modelMatrix * vec4(p, 1.0)).y - uGround;
    vN = normalMatrix * n; vV = -mv.xyz;
    gl_Position = projectionMatrix * mv;
  }`;

const FRAG = /* glsl */ `
  uniform float uTime, uOpen, uBreak, uN, uSpin, uCrack, uFlash, uHue, uGlow, uClear, uDash, uHex, uBulge;
  uniform vec2 uCrackAt; uniform vec3 uRip[3];
  varying vec2 vP; varying float vGone, vSeed, vH; varying vec3 vN, vV;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  vec2 hash2(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
  float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
  // (how far from the nearest edge between cells: where the glass cracks)
  float cells(vec2 p) {
    vec2 n = floor(p), f = fract(p), mg = vec2(0.0), mr = vec2(0.0); float md = 8.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)), r = g + hash2(n + g) - f; float d = dot(r, r); if (d < md) { md = d; mr = r; mg = g; } }
    md = 8.0;
    for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { vec2 g = mg + vec2(float(i), float(j)), r = g + hash2(n + g) - f; if (dot(mr - r, mr - r) > 0.00001) md = min(md, dot(0.5 * (mr + r), normalize(r - mr))); }
    return md;
  }
  // (how far from the nearest edge of a honeycomb)
  float comb(vec2 p) { vec2 q = vec2(1.0, 1.7320508); vec4 c = floor(vec4(p, p - vec2(0.5, 1.0)) / q.xyxy) + 0.5; vec4 h = vec4(p - c.xy * q, p - (c.zw + 0.5) * q); vec2 v = abs(dot(h.xy, h.xy) < dot(h.zw, h.zw) ? h.xy : h.zw); return 0.5 - max(v.x, v.x * 0.5 + v.y * 0.8660254); }
  float ln(float d, float w) { float a = fwidth(d) * 1.3 + 0.0004; return 1.0 - smoothstep(w, w + a, abs(d)); }
  // (the colours its glass carries: gold through white to a cold blue-green, and back)
  vec3 pal(float t) { float k = 0.5 + 0.5 * cos(6.2832 * t); return mix(vec3(1.0, 0.64, 0.14), vec3(1.0, 0.8, 0.3), k); }
  void main() {
    float r = length(vP), a = atan(vP.y, vP.x), as = a + uSpin, sa = 6.2832 / uN;
    // (drawn round from its foot, both ways, as it opens)
    float drawn = smoothstep(0.0, 0.1, uOpen * 1.12 - abs(atan(vP.x, -vP.y)) / 3.14159);
    // its rim: a hot edge, hairlines inside it, and light that falls off inward
    float bars = uDash > 0.5 ? smoothstep(0.1, 0.16, abs(fract(as * uDash / 6.2832) - 0.5)) : 1.0;
    float core = (ln(r - 0.994, 0.004) + 0.8 * ln(r - 0.951, 0.003)) * bars, rim = 0.15 * ln(r - 0.975, 0.02) * bars + 0.8 * ln(r - 0.925, 0.004) + 0.45 * ln(r - 0.905, 0.0015);
    float cut = smoothstep(0.949, 0.953, r) * bars;   // (its cut edge: the thickness of the glass, between its two lines)
    // (its lip: the thickness of the glass, seen at its edge)
    float lip = smoothstep(0.915, 0.95, r), halo = exp(-(1.0 - r) * 22.0) * 0.07 + exp(-(1.0 - r) * 5.0) * 0.06;
    // its ticks, a long one at each corner of its figure
    float seg = sa / 6.0, ta = (mod(as, seg) - seg * 0.5) * r, f1 = mod(as, sa) - sa * 0.5, f2 = mod(as + sa * 0.5, sa) - sa * 0.5;
    float ticks = ln(ta, 0.0025) * step(0.885, r) * step(r, 0.928) + ln(f2 * r, 0.004) * step(0.855, r) * step(r, 0.928);
    // its figure: two polygons across one another, a smaller one within, rings, spokes, and a stud at each corner
    float c = cos(sa * 0.5), p1 = r * cos(f1) / c, p2 = r * cos(f2) / c;
    float fig = ln(p1 - 0.84, 0.0035) + ln(p2 - 0.84, 0.0035) + 0.8 * ln(p1 - 0.5, 0.003) + 0.8 * ln(r - 0.66, 0.0025) + 0.8 * ln(r - 0.73, 0.0018) + 0.6 * ln(r - 0.3, 0.0025);
    fig += 0.7 * ln(f1 * r, 0.0025) * step(0.3, r) * step(p1, 0.5);
    float stud = length(vec2(f2 * r, r - 0.84));
    fig += ln(stud - 0.034, 0.003) + (1.0 - smoothstep(0.012, 0.016, stud));
    // (a band of marks between its two rings: strokes that mean nothing)
    { float cw = sa / 5.0, id = floor(as / cw), u = fract(as / cw), v = (r - 0.66) / 0.07, h = hash(vec2(id, uN));
      if (v > 0.0 && v < 1.0) { float m = 0.0;
        if (h > 0.25) m += ln((u - 0.32) * cw * r, 0.002) * step(0.18, v) * step(v, 0.82);
        if (fract(h * 7.3) > 0.45) m += ln((u - 0.62) * cw * r, 0.002) * step(0.18, v) * step(v, fract(h * 3.1) > 0.5 ? 0.82 : 0.5);
        if (fract(h * 13.7) > 0.5) m += ln((v - (fract(h * 5.9) > 0.5 ? 0.5 : 0.8)) * 0.07, 0.002) * step(0.32, u) * step(u, 0.62);
        fig += 0.75 * m; } }
    // its glass: all but clear in the middle, colour running in it as in a film of oil, light crawling over it
    float n1 = vnoise(vP * 3.0 + vec2(uTime * 0.21, -uTime * 0.17) + uHue * 9.0), n2 = vnoise(vP * 8.0 - vec2(uTime * 0.3, uTime * 0.12));
    float caust = pow(0.5 + 0.5 * sin(6.2832 * (n1 * 1.7 + r * 1.3 - uTime * 0.25)), 9.0);
    vec3 ir = pal(uHue + r * 0.16 + n1 * 0.14 + 0.03 * sin(uTime * 0.4 + uHue * 20.0)), glass = ir, ICE = vec3(4.4, 3.8, 2.7);   // (its white: warm, and bright enough that the night's grade leaves it be)
    vec3 Nn = normalize(vN), Vn = normalize(vV); float clear = 1.0, facing = abs(dot(Nn, Vn)), turn = pow(1.0 - facing, 1.5);
    // (lights of its own caught on the curve: two small and hard, and a broad soft sheen that lies along it)
    float glint = 0.4 * pow(max(0.0, abs(dot(Nn, normalize(Vn + vec3(-0.5, 0.75, 0.3))))), 900.0);
    float sheen = (pow(max(0.0, abs(dot(Nn, normalize(Vn + vec3(-0.35, 0.55, 0.2))))), 18.0) + 0.6 * pow(max(0.0, abs(dot(Nn, normalize(Vn + vec3(0.5, -0.45, 0.1))))), 12.0)) * (0.5 + 0.5 * n1);
    // thick honey glass: seen through where it faces the eye, deep gold where it turns away, a bright lip
    float body = 0.03 + 0.5 * turn * turn + 0.12 * turn + 0.1 * lip + 0.06 * caust * (0.3 + r * r) + 0.02 * n2 + 0.38 * sheen;
    vec3 PALE = vec3(1.0, 0.84, 0.5), col = glass * body + vec3(3.6, 3.1, 2.2) * glint;
    col += PALE * (fig * 0.36 + ticks * 0.4) * (0.6 + 0.6 * n1) * (0.7 + 0.8 * turn);
    // (as it is written, before it is glass: its figure in light)
    col += vec3(2.6, 2.0, 1.0) * (fig * 0.7 + ticks * 0.6 + rim * 0.5) * (1.0 - uBulge);
    col += ir * (rim * 0.35 + halo * 1.2) + vec3(1.5, 1.2, 0.7) * core;
    // (light caught in the cut edge, in streaks across it, and the sheen running along it)
    col += ir * cut * (0.05 + 0.55 * pow(vnoise(vec2(as * 46.0, uN + r * 6.0)), 3.0)) + vec3(2.4, 2.0, 1.3) * cut * sheen * 1.1;
    // what has struck it: a ring that runs out from there with the honeycomb lit under it, a flare where it was struck, and lightning that crawls
    // out over the glass from there (drawn afresh fourteen times a second and held between: it is not slid)
    float e = comb(vP * 4.3 + 0.37), cl = 1.0 - smoothstep(0.0, 0.03, e), band = 0.0;
    for (int i = 0; i < 3; i++) { float age = uRip[i].z; if (age < 1.2) { vec2 q = vP - uRip[i].xy; float d = length(q), k = 1.0 - age / 1.2;
      col += ICE * (ln(d - age * 2.4, 0.02 + 0.04 * age) * k * k * 1.2 + exp(-d * d * 16.0) * exp(-age * 7.0) * 1.6);
      float w = (d - age * 2.4) / 0.3; band += exp(-w * w) * k * k + exp(-d * d * 5.0) * exp(-age * 4.0) * 0.7;
      if (age < 0.5) { float fr = floor(uTime * 14.0) + float(i) * 7.0, an = atan(q.y, q.x) + hash(vec2(fr, 3.0)) * 6.2832, arms = 6.0, sec = floor(an * arms / 6.2832);
        float wob = (vnoise(vec2(d * 7.0, fr * 3.1 + sec * 5.3)) - 0.5) * 0.7 + (vnoise(vec2(d * 21.0, fr + sec)) - 0.5) * 0.22;
        float a = an * arms / 6.2832 + wob * smoothstep(0.0, 0.25, d), dist = abs(fract(a) - 0.5) * 6.2832 / arms * d, far = (0.3 + age * 4.5) * (0.45 + 0.75 * hash(vec2(sec, fr)));
        col += (vec3(4.6, 4.0, 2.8) * (1.0 - smoothstep(0.0, 0.01 + 0.016 * d, dist)) + vec3(1.2, 0.8, 0.3) * exp(-dist * 45.0)) * step(d, far) * step(hash(vec2(sec + 9.0, fr)), 0.75) * (1.0 - age / 0.5); } } }
    // (the farthest that stands has the honeycomb in it always, faintly)
    { float dh = distance(vP, uCrackAt);
      col += PALE * (cl * (uHex * (0.09 + 0.3 * uFlash + 0.6 * uCrack * exp(-dh * dh * 2.5)) + band * 1.1) + uHex * 0.035 * smoothstep(0.1, 0.5, e) * hash(floor(vP * 4.3 + 0.37 + 0.5))); }
    // strained: it cracks from where it was struck
    if (uCrack > 0.001) { float d = distance(vP, uCrackAt), e = cells(vP * 4.6 + uHue * 31.0), reach = 0.25 + uCrack * uCrack * 1.5;
      float cr = (1.0 - smoothstep(0.0, 0.03, e)) * smoothstep(reach, reach - 0.35, d);
      col += ICE * cr * (0.3 + 0.3 * uCrack) + vec3(0.9, 0.6, 0.3) * (1.0 - smoothstep(0.0, 0.11, e)) * smoothstep(reach, reach - 0.5, d) * 0.25; }
    col += ICE * uFlash * (0.012 + 0.05 * pow(r, 4.0) + fig * 0.3 * clear + core * 0.6) + ir * uFlash * rim;
    // where it meets the ground: a hot line along it that runs, and a wash of light a little way up it
    { float h = max(vH, 0.0), run = 0.55 + 0.9 * vnoise(vec2(atan(vP.y, vP.x) * 5.0 + uN * 3.0, uTime * 2.2));
      col += vec3(3.4, 2.1, 0.7) * (exp(-h * 10.0) * 0.5 * run + exp(-h * 2.5) * 0.04) * step(vGone, 0.0001) * uBulge; }
    col *= drawn * uGlow * 0.6;   // (it stands all about the eye now: dimmer, so the fight is seen through it)
    // broken: each shard white as it leaves, glinting as it turns, and gone
    if (uBreak >= 0.0) { float k = clamp(1.0 - vGone / 0.85, 0.0, 1.0), off = step(0.0001, vGone), hot = off * exp(-vGone * 13.0);
      col = col * (1.0 + 1.5 * hot + 0.8 * exp(-uBreak * 24.0)) + glass * (0.16 + 0.5 * turn) * off + ICE * (hot * 0.22 + off * 0.7 * pow(max(0.0, sin(vGone * 17.0 + vSeed * 50.0)), 10.0));
      col *= k * k; }
    if (r > 1.0) discard;
    gl_FragColor = vec4(col, 1.0);
  }`;

// Gold ribbons that wind out from the staff as the shield is called, and are gone once it is up.
// (three of them; each a band that faces the eye, laid along a winding line that widens as it goes)
const RIBBONS = 3, RSEG = 56;
function ribbons() {
  const pos = [], at = [], idx = [];
  for (let r = 0; r < RIBBONS; r++) for (let i = 0; i <= RSEG; i++) for (const side of [-1, 1]) { pos.push(0, 0, 0); at.push(i / RSEG, side, r); }
  for (let r = 0; r < RIBBONS; r++) for (let i = 0; i < RSEG; i++) { const a = (r * (RSEG + 1) + i) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aAt', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(idx);
  return g;
}
const RVERT = /* glsl */ `
  attribute vec3 aAt; uniform float uTime, uGrow, uWide; uniform vec3 uFrom; varying vec3 vAt;
  vec3 line(float s, float r) { float a = r * 2.0944 + s * (5.2 + r * 0.7) - uTime * (2.6 + 0.5 * r), w = (0.1 + (0.75 + 0.3 * r) * pow(s, 0.75)) * uWide;
    return uFrom + vec3(cos(a) * w, sin(a) * w * 0.9 + 0.12 * s, 0.35 * s - 0.5 * s * s + 0.25 * sin(a * 0.5 + r)); }
  void main() {
    float s = aAt.x * uGrow; vAt = aAt;
    vec4 c = modelViewMatrix * vec4(line(s, aAt.z), 1.0), c2 = modelViewMatrix * vec4(line(s + 0.02, aAt.z), 1.0);
    vec2 t = normalize(c2.xy - c.xy + 0.00001), n = vec2(-t.y, t.x);
    c.xy += n * aAt.y * (0.03 + 0.16 * sin(3.14159 * aAt.x) * (0.6 + 0.4 * sin(aAt.x * 9.0 + aAt.z * 2.0 - uTime * 3.0)));
    gl_Position = projectionMatrix * c;
  }`;
const RFRAG = /* glsl */ `
  uniform float uTime, uAmt; varying vec3 vAt;
  void main() {
    float across = 1.0 - vAt.y * vAt.y, along = sin(3.14159 * vAt.x), run = 0.55 + 0.45 * sin(vAt.x * 26.0 - uTime * 9.0 + vAt.z * 2.0);
    vec3 col = mix(vec3(1.0, 0.55, 0.12), vec3(1.0, 0.85, 0.4), across) * (1.1 * across * across + 3.2 * pow(across, 8.0)) * along * run;
    gl_FragColor = vec4(col * uAmt, 1.0);
  }`;

// What the glass does to what is seen through it: it lays its amber on it, and the deeper the eye looks through it (where it turns
// away, and in its cut edge) the more. Drawn before the cap's own light, and multiplied into what is there.
const TINT = /* glsl */ `
  uniform float uOpen, uGlow, uBulge; varying vec2 vP; varying float vGone, vSeed, vH; varying vec3 vN, vV;
  void main() {
    float r = length(vP); if (r > 1.0) discard;
    float drawn = smoothstep(0.0, 0.1, uOpen * 1.12 - abs(atan(vP.x, -vP.y)) / 3.14159), facing = abs(dot(normalize(vN), normalize(vV)));
    float deep = 1.0 + 1.6 * pow(1.0 - facing, 1.5) + 2.2 * smoothstep(0.949, 0.953, r);
    float amt = drawn * clamp(uGlow, 0.0, 1.0) * uBulge * (vGone > 0.0001 ? clamp(1.0 - vGone / 0.85, 0.0, 1.0) : 1.0);
    gl_FragColor = vec4(mix(vec3(1.0), pow(vec3(0.96, 0.86, 0.66), vec3(deep)), amt), 1.0);
  }`;

const back = (u) => { const c = 1.70158 * 1.2; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };

export function createGreatShield({ scene, camera }) {
  const group = new THREE.Group(); scene.add(group);
  // (where the staff's head is, in the shield's own space: each cap is written there, and the ribbons wind out from there)
  const from = new THREE.Vector3(0.28, 0.3, -0.55), jolts = [];
  const RU = { uTime: { value: 0 }, uGrow: { value: 0 }, uAmt: { value: 0 }, uWide: { value: 1 }, uFrom: { value: from } }; let ribFor = 1;
  const rib = new THREE.Mesh(ribbons(), new THREE.ShaderMaterial({ uniforms: RU, vertexShader: RVERT, fragmentShader: RFRAG, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  rib.frustumCulled = false; rib.renderOrder = 39; rib.visible = false; group.add(rib); let ribT = -1, ribTo = 0;
  const make = (i, far, R, sides, open) => {
    const u = { uTime: { value: 0 }, uOpen: { value: 0 }, uBreak: { value: -1 }, uN: { value: sides }, uSpin: { value: 0 }, uCrack: { value: 0 }, uFlash: { value: 0 }, uHue: { value: 0.5 - 0.09 * Math.max(0, i) }, uGlow: { value: 1 }, uClear: { value: 0 }, uDash: { value: 0 }, uHex: { value: 0 }, uCot: { value: 1 / Math.tan(open) }, uBulge: { value: 1 }, uGo: { value: 1 }, uFrom: { value: from },
      uR: { value: R }, uD: { value: far }, uScale: { value: 0 }, uCrackAt: { value: new THREE.Vector2() }, uGround: { value: -1e4 }, uRip: { value: [new THREE.Vector3(0, 0, 9), new THREE.Vector3(0, 0, 9), new THREE.Vector3(0, 0, 9)] } };
    const mesh = new THREE.Mesh(dialOf(R, i + 3, open), new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    mesh.frustumCulled = false; mesh.renderOrder = 40 + i; mesh.visible = false; group.add(mesh);
    if (i >= 0) { const tint = new THREE.Mesh(mesh.geometry, new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: TINT, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));
      tint.frustumCulled = false; tint.renderOrder = 30 + i; mesh.add(tint); }
    if (i >= 0) { mesh.rotation.order = 'YXZ'; mesh.rotation.set(FAN.up * i, FAN.aside[0] + FAN.aside[1] * i, 0); }
    return { i, mesh, u, far, R, state: 'off', t: 0, wait: 0, rip: 0, jolt: 0, twist: (i % 2 ? -1 : 1) * 4.5, spin: (i % 2 ? -1 : 1) * (0.05 + 0.015 * i) };
  };
  const dials = []; for (let i = 0; i < N; i++) dials.push(make(i, FAR[i], WIDE[i], SIDES[i], OPEN[i]));
  // (the parry's: one cap, close, for an instant)
  const par = make(-1, 0.75, 0.72, 6, 0.84); par.spin = 0.4;
  const all = [...dials, par];
  let time = 0, up = false, placed = false, fix = false, lightK = 0, pulse = 0; const fwd = new THREE.Vector3(), aim = new THREE.Vector3(0, 0, -1), eye = new THREE.Vector3(), mat = new THREE.Matrix4(), want = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), ZERO = new THREE.Vector3(), pend = [];
  const front = () => { for (let i = N - 1; i >= 0; i--) if (dials[i].state === 'on' || dials[i].state === 'open') return dials[i]; return null; };
  const ripple = (d, hx, hy) => { const v = d.u.uRip.value[d.rip++ % 3]; v.set(hx, hy, 0); };
  // (what strikes the farthest is felt by each within it, one after another)
  const shudder = (d0, k) => { d0.jolt = Math.max(d0.jolt, k); let n = 0; for (let i = d0.i - 1; i >= 0; i--) { const d = dials[i]; if (d.state === 'on' || d.state === 'open') jolts.push({ d, t: 0.035 * ++n, k: k * Math.pow(0.82, n) }); } };
  const shatter = (d, hx, hy) => { d.u.uGo.value = 1; d.u.uBulge.value = 1; d.state = 'broken'; d.t = 0; d.u.uBreak.value = 0; d.u.uCrackAt.value.set(hx, hy); d.u.uCrack.value = 1; d.u.uOpen.value = 1; d.u.uScale.value = Math.max(d.u.uScale.value, 1); };
  const api = {
    /** Called as each cap begins to form, with which (0 the nearest). */ onLayer: null,
    /** How many dials stand; whether it is raised. */
    /** Which way it faces (a unit vector, level or above). (`fix`, for a check: it stays facing as it does) */ get facing() { return aim; },
    /** How much light it throws on the world (about 0.16 as it stands whole, more for a moment as it is struck), and how much of it stands (0 to 1). */
    get glow() { return 0.16 * lightK + 0.4 * pulse; }, get stands() { return lightK; }, get struck() { return pulse; }, set fix(v) { fix = v; },
    get n() { return dials.filter((d) => d.state === 'on' || d.state === 'open').length; }, get up() { return up; }, layers: N,
    /** (raised with so many of its dials, the nearest ones: all of them unless said) */
    raise(n = N) { up = true; pend.length = 0; jolts.length = 0; ribT = 0; ribTo = 1; rib.visible = true; ribFor = GAP * (n - 1) + FORMS; RU.uWide.value = 0.3 + 0.7 * n / N; for (const d of dials) { if (d.i >= n) { d.state = 'off'; d.mesh.visible = false; continue; } d.jolt = 0; d.u.uGo.value = 0; d.u.uBulge.value = 0; d.state = 'open'; d.t = 0; d.wait = 0.0001 + GAP * d.i; d.u.uBreak.value = -1; d.u.uCrack.value = 0; d.u.uOpen.value = 0; d.u.uScale.value = 0; d.u.uGlow.value = 1; d.u.uFlash.value = 0; d.u.uD.value = d.far; d.mesh.visible = true; for (const v of d.u.uRip.value) v.z = 9; } },
    /** It is struck and holds: a ring runs out from (hx, hy) on its farthest dial (each -1 to 1), which is cracked this far (0 to 1). */
    strain(k, hx, hy) { const d = front(); if (!d) return; pulse = Math.max(pulse, 0.5 + 0.5 * k); shudder(d, 0.6 + 0.4 * k); ripple(d, hx, hy); d.u.uCrackAt.value.set(hx, hy); d.u.uCrack.value = Math.max(d.u.uCrack.value, k); d.u.uFlash.value = Math.max(d.u.uFlash.value, 0.5); },
    /** So many of its dials give, the farthest first, one after another. */
    take(count, hx, hy) { pulse = Math.max(pulse, 1.5); let at = 0; for (let i = N - 1; i >= 0 && count > 0; i--) { const d = dials[i]; if (d.state !== 'on' && d.state !== 'open') continue; if (pend.some((p) => p.d === d)) continue; pend.push({ d, t: at, hx: hx * (0.6 + 0.4 * Math.random()), hy: hy + (Math.random() - 0.5) * 0.3 }); at += 0.075; count--; }
      const d = front(); if (d) { ripple(d, hx, hy); d.u.uFlash.value = 1; shudder(d, 1); } },
    /** It is let go. `thrown`: what stands of it is thrown forward, the farthest first. */
    lower(thrown = false) { up = false; ribTo = 0; let k = 0; for (let i = N - 1; i >= 0; i--) { const d = dials[i]; if (d.state === 'on' || d.state === 'open') { d.state = thrown ? 'thrown' : 'out'; d.t = 0; d.wait = thrown ? 0.05 * k++ : 0.02 * (N - 1 - i); d.u.uOpen.value = 1; } } },
    /** The parry: its dial is there for an instant; `parried`, it has stopped something, and bursts with it. */
    parry() { const d = par; d.state = 'flick'; d.t = 0; d.wait = 0; d.u.uBreak.value = -1; d.u.uCrack.value = 0; d.u.uOpen.value = 0; d.u.uScale.value = 0; d.u.uGlow.value = 1; d.u.uFlash.value = 0; d.mesh.visible = true; for (const v of d.u.uRip.value) v.z = 9; },
    parried(hx = 0, hy = 0) { const d = par; d.mesh.visible = true; d.u.uGlow.value = 2.2; d.u.uFlash.value = 2; ripple(d, hx, hy); shatter(d, hx, hy); },
    /** feet: where the wizard stands. It is held out before them, toward where the eye looks (never below a little above level). */
    update(dt, feet, tip = null, ground = feet ? feet.y : 0) {
      time += dt; { let n = 0; for (const d of dials) n += d.state === 'on' ? 1 : d.state === 'open' ? d.u.uGo.value : 0; lightK += (n / N - lightK) * Math.min(1, dt * 8); pulse *= Math.exp(-dt * 5.5); }
      if (!fix) camera.getWorldDirection(fwd); const l = Math.hypot(fwd.x, fwd.z) || 1, pitch = Math.min(1.3, Math.max(LEAN[1], Math.atan2(fwd.y, l) + LEAN[0]));
      aim.set((fwd.x / l) * Math.cos(pitch), Math.sin(pitch), (fwd.z / l) * Math.cos(pitch));
      want.setFromRotationMatrix(mat.lookAt(ZERO, aim, UP)); if (!placed || !all.some((d) => d.state !== 'off')) { group.quaternion.copy(want); placed = true; } else group.quaternion.slerp(want, 1 - Math.exp(-dt * 20));
      if (feet) group.position.set(feet.x, feet.y + HELD, feet.z);
      if (tip) { group.updateMatrixWorld(); eye.copy(tip); group.worldToLocal(eye); eye.z -= 0.2; from.lerp(eye, 1 - Math.exp(-dt * 30)); }
      // the ribbons: out as it is called, turning while it is held, gone as it is let go
      if (ribT >= 0) { ribT += dt; RU.uTime.value = time; RU.uGrow.value = Math.min(1, ribT / Math.min(0.55, ribFor)); RU.uAmt.value += ((ribTo && ribT < ribFor ? 1 : 0) - RU.uAmt.value) * Math.min(1, dt * (ribTo && ribT < ribFor ? 7 : 5)); rib.visible = RU.uAmt.value > 0.004 || ribT < ribFor;
        if (!ribTo && RU.uAmt.value < 0.01) { ribT = -1; rib.visible = false; RU.uAmt.value = 0; } }
      for (let i = jolts.length - 1; i >= 0; i--) { const j = jolts[i]; j.t -= dt; if (j.t <= 0) { jolts.splice(i, 1); if (j.d.state === 'on') { j.d.jolt = Math.max(j.d.jolt, j.k); j.d.u.uFlash.value = Math.max(j.d.u.uFlash.value, 0.4 * j.k); } } }
      for (let i = pend.length - 1; i >= 0; i--) { const p = pend[i]; p.t -= dt; if (p.t <= 0) { pend.splice(i, 1); if (p.d.state === 'on' || p.d.state === 'open') shatter(p.d, p.hx, p.hy); } }
      const outer = front();
      for (const d of all) {
        if (d.state === 'off') continue;
        const u = d.u; d.jolt *= Math.exp(-dt * 10); u.uHex.value += ((d === outer ? 1 : 0) - u.uHex.value) * Math.min(1, dt * 9); u.uTime.value = time; u.uGround.value = ground; u.uSpin.value = time * d.spin;
        for (const v of u.uRip.value) v.z += dt; u.uFlash.value = Math.max(0, u.uFlash.value - dt * 4.5);
        if (d.wait > 0) { d.wait -= dt; if (d.wait > 0) continue; if (d.state === 'open') api.onLayer?.(d.i); }
        d.t += dt;
        if (d.state === 'open') {   // (written small at the staff, turning; then out to its place, wider and into its bowl)
          const k = Math.min(1, d.t / FORMS), g = k < 0.34 ? 0 : (k - 0.34) / 0.66, e = 1 - Math.pow(1 - g, 3), s0 = WRIT / d.R;
          u.uOpen.value = Math.min(1, k / 0.3); u.uGo.value = e; u.uBulge.value = e * e; u.uScale.value = s0 + (1 - s0) * back(g); u.uSpin.value = time * d.spin + d.twist * (1 - e);
          if (k >= 1) { d.state = 'on'; u.uGo.value = 1; u.uBulge.value = 1; u.uFlash.value = 0.8; pulse = Math.max(pulse, 0.4); } }
        else if (d.state === 'on') { u.uScale.value = (1 + 0.012 * Math.sin(time * 2.1 + d.i)) * (1 - 0.045 * d.jolt); u.uD.value = d.far - 0.22 * d.jolt; }
        else if (d.state === 'broken') { u.uBreak.value = d.t; if (d.t > 1.4) { d.state = 'off'; d.mesh.visible = false; } }
        else if (d.state === 'out') { const k = Math.min(1, d.t / 0.22); u.uGlow.value = (1 - k) * (1 - k); u.uScale.value = 1 - 0.25 * k; if (k >= 1) { d.state = 'off'; d.mesh.visible = false; } }
        else if (d.state === 'thrown') { const k = d.t / 0.5; u.uD.value = d.far + 110 * d.t * d.t + 16 * d.t; u.uScale.value = 1 + 0.6 * d.t; u.uGlow.value = 2.4 * Math.max(0, 1 - k * k); u.uFlash.value = Math.max(u.uFlash.value, 0.8 * (1 - k)); if (k >= 1) { d.state = 'off'; d.mesh.visible = false; } }
        else if (d.state === 'flick') { const k = Math.min(1, d.t / 0.09); u.uOpen.value = 1; u.uScale.value = back(k); u.uGlow.value = d.t < 0.2 ? 1 : Math.max(0, 1 - (d.t - 0.2) / 0.12); if (d.t >= 0.32) { d.state = 'off'; d.mesh.visible = false; } }
      }
    },
  };
  return api;
}
