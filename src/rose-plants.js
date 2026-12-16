// What grows in Release Recollection (rose.js): briars of ice, blue roses, and crystal, all of it grown on the card.
//
// A briar is a path: where it goes, how thick it is there, and when the growth reaches it. Each path is two rows of one
// picture (tVine), and every briar is the same tube, thorns and leaves drawn along its own rows, so that a few hundred
// of them are one thing to draw. Nothing is worked out for them once they are planted: `uT`, the garden's own clock, is
// all they are told, and a point of one is there once the growth has had time to reach it.
//
// A rose is a spiral of petals, each turned on a hinge at its foot and rolled along its length. How open it is bends the
// petals: the bud is the same petals wrapped shut. Nothing is scaled up from nothing. Once the garden breaks, each petal
// goes off on the air by itself, is carried, comes down on the ground and lies there.
//
// All of it can be bound to someone (`host`): then it goes where they go.
import * as THREE from 'three';
import { AIR, GROUND, CELLS, shadowed } from './air.js';

/** How many points a path has, and how many paths, roses and crystals there can be. */
export const N = 48, VINES = 460, ROSES = 5600, CRYSTALS = 420, HOSTS = 6;
/** How fast what breaks it goes out (m/s). */
export const WAVE = 58;
/** A thing that has not been given a time yet. */
export const NEVER = 1e5;
const TAU = Math.PI * 2, GOLDEN = 2.39996323;

// What ice does to light. It has no colour of its own: what comes through a little of it is white and what comes through
// a lot is blue (it takes red first), it mirrors the sky along its edges, and what is in it is cracks and trapped air.
export const ICE = /* glsl */ `
vec3 iceSky(vec3 r) { vec3 up = mix(uHaze * 1.15, uSkyCol * 1.45 + uHaze * 0.18 + vec3(0.06, 0.14, 0.3), smoothstep(0.02, 0.72, r.y)); vec3 k = mix(vec3(0.025, 0.055, 0.14) + uSkyCol * 0.16, up, smoothstep(-0.28, 0.06, r.y)); return mix(k, vec3(dot(k, vec3(0.3, 0.5, 0.2))) * vec3(0.82, 0.96, 1.24), 0.55); }
// n: how it faces; p: where in the world; q: where in itself (so that what is in it stays in it); deep: how much ice is
// behind that point (m); rimed: how much frost lies on it; sun: how much sun reaches it
vec3 iceLit(vec3 n, vec3 p, vec3 q, float deep, float rimed, float sun, float grain) {
  // (ice gives back no warmth: the dusk's rose and amber are taken out of the light on it, and it is lit sapphire and diamond white)
  vec3 sk = mix(uSkyCol, vec3(dot(uSkyCol, vec3(0.3, 0.5, 0.2))) * vec3(0.8, 0.96, 1.24), 0.72), sn = mix(uSunCol, vec3(dot(uSunCol, vec3(0.3, 0.5, 0.2))) * vec3(0.92, 0.98, 1.12), 0.72);
  vec3 v = normalize(cameraPosition - p), r = reflect(-v, n);
  float nv = clamp(dot(n, v), 0.0, 1.0), f = 0.03 + 0.97 * pow(1.0 - nv, 4.2);
  // internal crystalline cleavage planes, trapped air threads, and deep optical refraction
  vec3 in1 = q - v * (0.28 / grain), in2 = q * 1.75 - v * (0.62 / grain) + 3.7;
  float e1; vec3 id1, m1;
  cells3(in1 * grain, e1, id1, m1);
  float crack = (1.0 - smoothstep(0.0, 0.032, e1)) * step(0.5, id1.x) * smoothstep(0.36, 0.74, aNoise3(in1 * grain * 1.3 + 5.0)), facet = pow(max(dot(normalize(id1 - 0.5), r), 0.0), 7.0);
  float cloud = smoothstep(0.5, 0.85, aNoise3(in2 * grain * 0.8)) + 0.85 * smoothstep(0.6, 0.8, aNoise3(in1 * vec3(grain * 5.0, grain * 5.0, grain * 0.5)));
  vec3 through = exp(-vec3(2.9, 1.04, 0.22) * deep);
  float back = pow(clamp(dot(v, -normalize(uSun - n * 0.4)), 0.0, 1.0), 2.4), wrap = smoothstep(-0.5, 0.9, dot(n, uSun));
  vec3 c = through * (sk * (0.76 + 0.34 * n.y) + sn * (0.07 + sun * (0.28 * wrap + 1.35 * back)));
  c += through * (sk * 1.05 + sn * (0.14 + sun * 0.7)) * (crack * 0.85 + facet * 0.7 + cloud * 0.24);
  // crisp frost only on upward-facing planes
  float lies = clamp(rimed * smoothstep(-0.2, 0.72, n.y + (aNoise3(q * grain * 2.3) - 0.5) * 0.85), 0.0, 1.0);
  c = mix(c, uFrost * (sk * 0.92 + sn * sun * (0.18 + 0.6 * smoothstep(-0.1, 0.8, dot(n, uSun)))), lies * 0.65);
  c = mix(c, iceSky(r), f * 0.76 * (1.0 - 0.55 * lies));
  float s = max(dot(r, uSun), 0.0);
  c += sn * sun * (min(pow(s, 380.0) * 10.0, 3.0) + pow(s, 36.0) * 0.32) * (1.0 - 0.65 * lies);
  // luminous crystalline rim along grazing angles
  c += vec3(0.42, 0.76, 1.28) * (sk * 0.9 + vec3(0.06, 0.14, 0.28)) * pow(1.0 - nv, 2.8) * 0.68 * (1.0 - 0.6 * lies);
  vec3 lp = lamps(p); c += mix(lp, vec3(dot(lp, vec3(0.3, 0.5, 0.2))) * vec3(0.8, 0.96, 1.24), 0.85) * through * 0.38;
  return c;
}`;

// Where something broken off is, so long after it went: thrown a little, turning, down, and gone to glitter at the ground.
const BREAK = /* glsl */ `
vec3 turnBy(vec3 v, vec3 ax, float a) { float c = cos(a), s = sin(a); return v * c + cross(ax, v) * s + ax * dot(ax, v) * (1.0 - c); }
vec3 rnd3(float s) { return fract(sin(vec3(s * 127.1, s * 311.7 + 4.1, s * 74.7 + 9.3)) * 43758.5453); }
float landAt(vec2 xz) { return texture2D(tHeight, (xz - uMap.xy) * uMap.z).r; }
// p is a point of the piece, c its middle, s a number of its own, wide how far it is thrown
vec3 broken(vec3 p, vec3 c, float s, float t, float wide, inout vec3 n) {
  if (t <= 0.0) return p;
  vec3 h = rnd3(s), ax = normalize(h - 0.5 + 1e-3), out_ = normalize(vec3(c.x - uMid.x, 0.0, c.z - uMid.z) + 1e-3);
  float a = t * (1.0 + 5.0 * h.z) * (h.x > 0.5 ? 1.0 : -1.0);
  vec3 v = (out_ * (0.3 + 1.1 * h.x) + vec3(h.y - 0.5, 0.15 + 0.6 * h.z, h.x - 0.5)) * wide, at = c + v * t - vec3(0.0, 4.9 * t * t, 0.0);
  float g = landAt(at.xz) + 0.05, under = max(g - at.y, 0.0);
  at.y = max(at.y, g);
// (a piece that shatters: flung softly, spinning, shrinking cleanly into crystal dust instead of floating pipe chunks)
  float left = (1.0 - smoothstep(0.0, 2.8, under)) * (1.0 - smoothstep(0.18, 0.85, t));
  n = turnBy(n, ax, a);
  return at + turnBy(p - c, ax, a) * left * smoothstep(1.5, 3.6, distance(at, uSeenEye.xyz));
}`;

// Between the eye and what it looks at nothing is let stand: what would grow there is drawn out to nothing.
const SEEN = /* glsl */ `
uniform vec4 uSeen; uniform vec4 uSeenEye;
float offWay(vec3 p) { vec3 d = uSeen.xyz - uSeenEye.xyz, q = p - uSeenEye.xyz; float l = max(length(d), 0.01); d /= l; return length(q - d * clamp(dot(q, d), 0.0, uSeenEye.w)); }
// (and nothing right at the lens, whichever way it lies: a briar or leaf close to the eye dissolves cleanly)
float clearOf(vec3 p, float wide) { return uSeen.w <= 0.0 ? 1.0 : min(smoothstep(0.85, 1.45, (offWay(p) - wide) / uSeen.w), smoothstep(0.85 + wide, 2.35 + wide, distance(p, uSeenEye.xyz))); }`;
const shared = (air, own) => (s) => { air.share(s); Object.assign(s.uniforms, own); };

export function createPlants({ air, scene, thrift = () => false }) {
  // ============================================================ what all of it is told
  const own = {
    uT: { value: 0 },                                                           // the garden's clock (s)
    uBloom: { value: -1 }, uBreak: { value: -1 },                               // how long ago it was told to open, and to break (< 0: not yet)
    uGone: { value: 0 },                                                        // given back to the air without breaking, 0 to 1
    uMid: { value: new THREE.Vector3() },                                       // where breaking starts
    uLife: { value: new THREE.Vector4(0, 0, 0, 0) },                            // what is being drunk: how much, how far it has run; cracks lit; how tight
    uHost: { value: Array.from({ length: HOSTS }, () => new THREE.Vector4()) }, // how far who it is bound to has moved since, and how they strain
    tVine: { value: null },
    uSeen: { value: new THREE.Vector4(0, 0, 0, 0) }, uSeenEye: { value: new THREE.Vector4() },     // what is looked at, and how wide a way is kept open to it; from where, and how far along (m)
  };

  // ============================================================ briars
  const rows = VINES * 2, vineData = new Float32Array(N * rows * 4), vineTex = new THREE.DataTexture(vineData, N, rows, THREE.RGBAFormat, THREE.FloatType);
  vineTex.magFilter = vineTex.minFilter = THREE.NearestFilter; vineTex.needsUpdate = true; own.tVine.value = vineTex;

  // The one tube they all are: cut into lengths, each with its own ends, so that it can come apart along its cracks.
  // aAt: how far along (in points), round (cos, sin), what it is (0 stem, 1 thorn, 2 leaf). aLoc: along, aside and out, in
  // the stem's own width (a thorn) or in metres (a leaf). aBit: the middle of its length, and a number of its own.
  const tube = (() => {
    const at = [], loc = [], bit = [], nor = [], idx = [];
    const SIDES = 7, LEN = 2;
    const put = (s, c, d, k, l, b, n) => { at.push(s, c, d, k); loc.push(...l); bit.push(...b); nor.push(...n); return at.length / 4 - 1; };
    let q = 0;
    for (let s0 = 0; s0 < N - 1; s0 += LEN) {
      const s1 = Math.min(N - 1, s0 + LEN), b = [(s0 + s1) / 2, ++q * 0.618 % 1], steps = (s1 - s0) * 2;
      for (let j = 0; j <= steps; j++) for (let i = 0; i <= SIDES; i++) { const a = (i / SIDES) * TAU, s = s0 + (j / steps) * (s1 - s0); put(s, Math.cos(a), Math.sin(a), 0, [0, 0, 0], b, [0, 0, 1]); }
      const base = at.length / 4 - (steps + 1) * (SIDES + 1);
      for (let j = 0; j < steps; j++) for (let i = 0; i < SIDES; i++) { const a = base + j * (SIDES + 1) + i, c = a + SIDES + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
      // (its two ends: collapsed while intact so no blunt cut-offs appear during growth, solid once fractured)
      for (const [s, dir] of [[s0, -1], [s1, 1]]) { const m = put(s, 1, 0, 0, [0, 0, -1], b, [dir, 0, 0]), f = at.length / 4; for (let i = 0; i <= SIDES; i++) { const a = (i / SIDES) * TAU; put(s, Math.cos(a), Math.sin(a), 0, [0, 0, 0], b, [dir, 0, 0]); } for (let i = 0; i < SIDES; i++) idx.push(m, dir > 0 ? f + i : f + i + 1, dir > 0 ? f + i + 1 : f + i); }
      // thorns: sleek, razor-sharp curved crystalline rose prickles raked back along the vine
      for (let i = 0; i < 3; i++) {
        const s = s0 + ((i + 0.5) / 3) * (s1 - s0), a = q * 2.3 + i * GOLDEN * 1.4, c = Math.cos(a), d = Math.sin(a), tall = 1.35 + 1.15 * ((q * 7 + i * 5) % 9) / 9, w = 0.42;
        const tip = [-1.15, 0, tall], feet = [[w * 1.35, 0, -0.22], [-w * 0.48, w * 0.52, -0.22], [-w * 0.48, -w * 0.52, -0.22]];
        for (let k = 0; k < 3; k++) { const A = feet[k], B = feet[(k + 1) % 3], u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [tip[0] - A[0], tip[1] - A[1], tip[2] - A[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], i0 = put(s, c, d, 1, A, b, n); put(s, c, d, 1, B, b, n); put(s, c, d, 1, tip, b, n); idx.push(i0, i0 + 1, i0 + 2); }
      }
      // leaves: three serrated glass leaflets anchored directly to the briar by a slender crystalline petiole stem (never floating!)
      if (q % 3 === 0) {
        const s = s0 + 1.0, a = q * 1.9, c = Math.cos(a), d = Math.sin(a);
        // central petiole + rachis from z = -0.01 (inside briar) to z = 0.16 (terminal leaflet foot)
        const p0 = at.length / 4, pw = 0.0065;
        put(s, c, d, 2, [-pw, 0, -0.01], b, [0, 1, 0]); put(s, c, d, 2, [pw, 0, -0.01], b, [0, 1, 0]);
        put(s, c, d, 2, [-pw * 0.7, 0.008, 0.17], b, [0, 1, 0]); put(s, c, d, 2, [pw * 0.7, 0.008, 0.17], b, [0, 1, 0]);
        idx.push(p0, p0 + 2, p0 + 1, p0 + 1, p0 + 2, p0 + 3);
        for (const [turn, size, fore] of [[0, 0.88, 0.16], [1.1, 0.64, 0.08], [-1.1, 0.64, 0.08]]) {
          const K = 5, ct = Math.cos(turn), st = Math.sin(turn), first = at.length / 4;
          for (let j = 0; j <= K; j++) for (let i = -1; i <= 1; i++) {
            const v = j / K, w = 0.056 * size * Math.sin(Math.PI * Math.pow(v, 0.72)) * (i ? 1 + 0.14 * (j % 2 ? 1 : -1) : 1), y = v * 0.18 * size, x = i * w;
            const along = y * st + x * ct, outw = y * ct - x * st, fold = Math.abs(i) * w * 0.45 - v * v * 0.045 * size;
            put(s, c, d, 2, [along, fold, fore + outw], b, [0.3 * i * ct, 1, -0.3 * i * st]);
          }
          for (let j = 0; j < K; j++) for (let i = 0; i < 2; i++) { const a0 = first + j * 3 + i; idx.push(a0, a0 + 3, a0 + 1, a0 + 1, a0 + 3, a0 + 4); }
        }
      }
    }
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((at.length / 4) * 3), 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('aAt', new THREE.Float32BufferAttribute(at, 4)); g.setAttribute('aLoc', new THREE.Float32BufferAttribute(loc, 3)); g.setAttribute('aBit', new THREE.Float32BufferAttribute(bit, 2));
    g.setIndex(idx);
    return g;
  })();
  // aVine: which path, a number of its own, who it is bound to (-1: no one), whether life runs in it (and which way)
  const vineI = new THREE.InstancedBufferAttribute(new Float32Array(VINES * 4), 4); tube.setAttribute('aVine', vineI); tube.instanceCount = 0;

  const VINE_PARS = /* glsl */ `
uniform sampler2D tVine; uniform float uT; uniform float uBloom; uniform float uBreak; uniform float uGone; uniform vec3 uMid; uniform vec4 uLife; uniform vec4 uHost[${HOSTS}];
attribute vec4 aAt; attribute vec3 aLoc; attribute vec2 aBit; attribute vec4 aVine;
varying vec3 vWorld; varying vec3 vNw; varying vec3 vIn; varying vec4 vIce; varying vec4 vRun;
` + SEEN + /* glsl */ `
vec4 pathAt(float s, float row) { float i = min(floor(s), ${(N - 2).toFixed(1)}); int r = int(row + 0.5); return mix(texelFetch(tVine, ivec2(int(i), r), 0), texelFetch(tVine, ivec2(int(i) + 1, r), 0), s - i); }
` + BREAK;
  const VINE_AT = /* glsl */ `
  float row = aVine.x * 2.0, s = aAt.x;
  vec4 here = pathAt(s, row), hereN = pathAt(s, row + 1.0);
  vec3 T = normalize(pathAt(min(s + 0.5, ${(N - 1).toFixed(1)}), row).xyz - pathAt(max(s - 0.5, 0.0), row).xyz + vec3(1e-5));
  vec3 Nn = normalize(hereN.xyz - T * dot(hereN.xyz, T) + vec3(1e-5)), Bn = cross(T, Nn);
  // how long the growth has been here. Spear-tip tapers smoothly from 0 to full thickness, and tips of the whole vine taper to a fine ice point
  float g = uT - hereN.w, come = smoothstep(0.0, 0.32, g) * (1.0 + 0.35 * exp(-g * 3.4) * step(0.0, g)) * (0.8 + 0.2 * smoothstep(0.4, 3.2, g));
  float tipTaper = smoothstep(0.0, 1.8, s) * smoothstep(${(N - 1).toFixed(1)}, ${(N - 3.5).toFixed(1)}, s);
  float gone = clamp(uGone * 1.5 - 0.5 * fract(aVine.y * 7.3 + aBit.x * 0.037), 0.0, 1.0);
  float open_ = clearOf(here.xyz, 0.16), R = here.w * come * (0.18 + 0.82 * tipTaper) * (1.0 - gone) * open_;
  // drawn tight, whoever is in it: it bites in, and shakes with them
  vec3 off = vec3(0.0);
  if (aVine.z > -0.5) { vec4 h = uHost[int(aVine.z + 0.5)]; off = h.xyz + vec3(sin(uNow * 47.0 + s), sin(uNow * 53.0 + s * 1.7), sin(uNow * 41.0 + s * 0.7)) * 0.035 * h.w * smoothstep(10.0, 30.0, s); }
  vec3 mid = pathAt(aBit.x, row).xyz + off;
  // what breaks it comes out from the middle, and each length lets go a moment after the one by it
  float late = uBreak < 0.0 ? -1.0 : uBreak - distance(mid, uMid) / ${WAVE}.0 - 0.18 * fract(aBit.y + aVine.y * 3.1);
  // (its stem is not round: a twisted crystalline cord of ridges)
  float tw = s * 0.38 + aVine.y * 20.0, ridge = 1.0 + 0.14 * cos(3.0 * (atan(aAt.z, aAt.y)) + tw * 2.0) + 0.1 * sin(s * 2.3 + aVine.y * 40.0);
  vec3 ro = Nn * aAt.y + Bn * aAt.z, side = cross(T, ro), p = here.xyz, n = ro;
  if (aAt.w < 0.5) {
    bool cap = abs(normal.x) > 0.5;
    p += (aLoc.z < -0.5 || (cap && late <= 0.0)) ? vec3(0.0) : ro * R * ridge;
    if (cap) n = T * normal.x;
  }
  else if (aAt.w < 1.5) { float th = smoothstep(0.32, 0.78, g) * (1.0 - gone) * open_; p += ro * R * 0.88 + (T * aLoc.x + side * aLoc.y + ro * aLoc.z) * R * th * mix(1.25, 0.75, smoothstep(0.05, 0.18, here.w)); n = normalize(T * normal.x + side * normal.y + ro * normal.z); }
  else {
    // (a leaf comes after, and opens from along the stem. Anchored by its petiole; never near the lens or on tight coils)
    float lf = smoothstep(0.7, 1.7, g) * (1.0 - gone) * step(0.35, fract(aVine.y * 13.7 + aBit.y * 5.0)) * step(0.02, here.w) * (0.75 + 0.65 * fract(aVine.y * 5.1 + aBit.x));
    if (aVine.z > -0.5 && s > 14.0) lf = 0.0; lf *= clearOf(here.xyz, 0.42);
    float op = 1.15 * (1.0 - lf); vec3 oL = normalize(ro * cos(op) + T * sin(op)), tL = cross(oL, side) * -1.0;
    p += ro * R * 0.92 + (tL * aLoc.y + side * aLoc.x + oL * aLoc.z) * lf; n = normalize(tL * normal.y + side * normal.x + oL * normal.z);
  }
  p += off;
  p = broken(p, mid, aBit.y * 9.1 + aVine.y * 31.0, late, 2.2, n);
  vWorld = p; vNw = n; vIn = vec3(aAt.yz * here.w, s * 0.12) + aVine.y * 9.0;
  vIce = vec4(aAt.w, aAt.w < 0.5 ? here.w * 2.1 : aAt.w < 1.5 ? here.w * max(1.15 - aLoc.z * 0.35, 0.04) : 0.035, smoothstep(0.5, 3.0, g), late);
  vRun = vec4(s, aVine.yw, aBit.y);
  vec3 transformed = p;`;
  const vineMat = shadowed(air, {
    key: 'rose-vine', side: THREE.DoubleSide, vertexPars: VINE_PARS, vertex: VINE_AT,
    fragmentPars: CELLS + ICE + 'uniform vec4 uLife; uniform float uBreak; varying vec3 vWorld; varying vec3 vNw; varying vec3 vIn; varying vec4 vIce; varying vec4 vRun;',
    fragment: /* glsl */ `
  vec3 n = normalize(vNw); if (dot(n, cameraPosition - vWorld) < 0.0) n = -n;
  // (ice breaks in crisp crystal planes)
  vec3 fl = normalize(cross(dFdx(vWorld), dFdy(vWorld))); fl *= sign(dot(fl, n)); n = normalize(mix(n, fl, 0.3));
  vec3 c = iceLit(n, vWorld, vIn, vIce.y * 2.05 + 0.07, vIce.x > 1.5 ? 0.12 : 0.22 * vIce.z, outgoingLight.g, vIce.x > 1.5 ? 24.0 : 10.0);
  // life, on its way along it: luminous silver-cyan sacred energy coursing inside the crystal core
  if (uLife.x > 0.0 && abs(vRun.z) > 0.5 && vIce.x < 0.5) {
    float w1 = fract(vRun.x * 0.09 * sign(vRun.z) - uLife.y * 1.15 + vRun.y * 7.0), w2 = fract(vRun.x * 0.17 * sign(vRun.z) - uLife.y * 1.7 + vRun.y * 3.0);
    float b = pow(w1, 7.0) * (1.0 - smoothstep(0.94, 1.0, w1)) + 0.5 * pow(w2, 10.0) * (1.0 - smoothstep(0.95, 1.0, w2));
    float nv = max(dot(n, normalize(cameraPosition - vWorld)), 0.0);
    c += vec3(1.55, 2.05, 2.95) * (b * 2.8 + 0.06) * pow(nv, 1.4) * uLife.x;
  }
  // cracked through, just before it goes: razor-fine crystalline spiderweb fractures
  if (uLife.z > 0.0) { float e; vec3 id, m; cells3(vIn * 11.0, e, id, m); c += vec3(1.15, 1.75, 2.75) * (1.0 - smoothstep(0.0, 0.018 + 0.014 * uLife.z, e)) * step(id.x, uLife.z * 1.15) * uLife.z * 0.72; }
  gl_FragColor = vec4(air(c, vWorld), 1.0);`,
  });
  const withOwn = (m) => { m.onBeforeCompile = ((was) => (s) => { was(s); Object.assign(s.uniforms, own); })(m.onBeforeCompile); return m; };
  withOwn(vineMat);
  const depthOf = (key, pars, at) => { const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); d.onBeforeCompile = (s) => { shared(air, own)(s); s.vertexShader = AIR + GROUND + pars + '\n' + s.vertexShader.replace('#include <begin_vertex>', at); }; d.customProgramCacheKey = () => key; return d; };
  const vines = new THREE.Mesh(tube, vineMat);
  vines.customDepthMaterial = depthOf('rose-vine-depth', VINE_PARS, VINE_AT);
  vines.frustumCulled = false; vines.castShadow = vines.receiveShadow = true; vines.visible = false; scene.add(vines);

  // ============================================================ roses
  // A petal's point: u across it (-1 to 1), v along it (0 to 1), f how far out in the flower it is (0 heart, 1 outermost).
  const PETAL = /* glsl */ `
vec3 petalAt(float u, float v, float f, float phi, float h, float open, float sepal) {
  // the outer ones go first, and no two quite alike
  float o = clamp(open * 1.6 - (1.0 - f) * 0.5 - 0.12 * h, 0.0, 1.0); o = o * o * (3.0 - 2.0 * o);
  float h2 = fract(h * 7.31 + f * 3.7), len = mix(0.6, 1.0, pow(f, 0.7)) * (0.86 + 0.28 * h), a0 = mix(0.04 + 0.2 * f, mix(0.16, 1.18, pow(f, 1.25)) + 0.3 * (h2 - 0.5), o), turn = mix(-0.12 - 0.5 * f, mix(-0.3, 0.12, f), o), roll = mix(0.0, mix(0.35, 1.35, f), o);
  // (the sepals hold the bud shut in a sleek teardrop crystal until it begins to open)
  if (sepal > 0.5) { len = 0.66; a0 = mix(0.08, 1.95, smoothstep(0.22, 1.0, o)); turn = mix(-0.42, 0.35, o); roll = 0.0; }
  // up its length: it leans out from the stem at its hinge, and turns as it goes; at the lip it rolls back
  float r = 0.045 + 0.095 * f, y = 0.05 * (1.0 - f), dv = v * len * (1.0 + 0.05 * (1.0 - abs(u)) * v - 0.3 * u * u * u * u * v - 0.06 * u * u * v) / 6.0;
  for (int i = 0; i < 6; i++) { float w = v * (float(i) + 0.5) / 6.0, a = a0 + turn * w * 1.6 + roll * w * w * w; r += sin(a) * dv; y += cos(a) * dv; }
  // across: cupped round the heart when it is shut, flatter as it opens, with the lip's edge never quite even
  float len2 = len, wide = len2 * (sepal > 0.5 ? 0.135 * sin(3.1416 * min(pow(v, 0.55) + 0.02, 1.0)) : 0.78 * pow(sin(1.5708 * min(v * 1.18 + 0.12, 1.0)), 0.8) * (1.0 - 0.2 * smoothstep(0.8, 1.0, v)));
  float bend = mix(max(r, 0.035), mix(max(r, 0.16 + 0.12 * f), max(r, 0.3) * 1.25 + 0.16 * f, o), sepal > 0.5 ? 1.0 : smoothstep(0.12, 0.7, f)), d = clamp(u * wide / bend, -1.35, 1.35) * (sepal > 0.5 ? 1.0 : 1.0 + 0.25 * (1.0 - f));
  // (one edge tucked in under the next petal and the other lying out over it: so that they wind into one another, and never cross)
  float tuck = sepal > 0.5 ? 0.0 : (0.012 + 0.07 * sqrt(f)) * d * smoothstep(0.0, 0.6, v);
  float lip = v * v * v, wav = lip * (0.05 * sin(u * 5.0 + h * 30.0) + 0.035 * sin(u * 9.0 + h * 70.0)) * o * (0.4 + 0.6 * f);
  // (the two corners of the lip curl back more than its middle: it is what makes it a rose)
  float curl = lip * u * u * 0.22 * o * f * (0.55 + 0.9 * h2);
  float R = r - bend + (bend + wav + curl) * cos(d) + tuck, Z = (bend + wav) * sin(d);
  return vec3(cos(phi) * R - sin(phi) * Z, y + wav * 0.6 - curl * 0.85, sin(phi) * R + cos(phi) * Z);
}`;
  // (how finely each is made: one to be looked into, one near by, one far off)
  const flower = (petals, across, along, stem, bare = false) => {
    const pet = [], petB = [], idx = []; let n = 0;
    const sheet = (f, phi, h, kind) => { const b = n; for (let j = 0; j <= along; j++) for (let i = 0; i <= across; i++) { pet.push((i / across) * 2 - 1, 0.02 + 0.98 * (j / along), f, phi); petB.push(h, kind); n++; } for (let j = 0; j < along; j++) for (let i = 0; i < across; i++) { const a = b + j * (across + 1) + i, c = a + across + 1; idx.push(a, a + 1, c, a + 1, c + 1, c); } };
    for (let i = 0; i < petals; i++) sheet(Math.pow(i / (petals - 1), 0.85), i * GOLDEN, (i * 0.7548 + 0.13) % 1, 0);
    if (stem) {
      if (!bare) for (let i = 0; i < 5; i++) sheet(1, (i / 5) * TAU + 0.3, (i * 0.37) % 1, 1);
      // the stalk: five sides, and on a long one a leaf or two
      const K = bare ? 1 : 5, S = stem, b = n;
      for (let j = 0; j <= K; j++) for (let i = 0; i <= S; i++) { pet.push(i / S, j / K, 0, 0); petB.push(0, 2); n++; }
      for (let j = 0; j < K; j++) for (let i = 0; i < S; i++) { const a = b + j * (S + 1) + i, c = a + S + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
      if (!bare) for (let l = 0; l < 3; l++) { const b2 = n, L = 4; for (let j = 0; j <= L; j++) for (let i = -1; i <= 1; i++) { pet.push(i, j / L, 0.3 + 0.2 * l, l * 2.3); petB.push(l * 0.31, 3); n++; } for (let j = 0; j < L; j++) for (let i = 0; i < 2; i++) { const a = b2 + j * 3 + i; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); } }
    }
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(0.577), 3));
    g.setAttribute('aPet', new THREE.Float32BufferAttribute(pet, 4)); g.setAttribute('aPetB', new THREE.Float32BufferAttribute(petB, 2)); g.setIndex(idx);
    const buf = new THREE.InstancedInterleavedBuffer(new Float32Array(ROSES * 12), 12); buf.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iAt', new THREE.InterleavedBufferAttribute(buf, 4, 0)); g.setAttribute('iUp', new THREE.InterleavedBufferAttribute(buf, 4, 4)); g.setAttribute('iTime', new THREE.InterleavedBufferAttribute(buf, 4, 8));
    g.instanceCount = 0; g.userData = { buf };
    return g;
  };
  // iAt: where its stalk starts, and a number of its own. iUp: the way it stands, and how big it is (m across, about, when
  // open: negative, the great one). iTime: when its bud comes, when it opens (after the word), how long its stalk is, who it is on
  const ROSE_PARS = /* glsl */ `
uniform float uT; uniform float uBloom; uniform float uBreak; uniform float uGone; uniform vec3 uMid; uniform vec4 uLife; uniform vec4 uHost[${HOSTS}];
attribute vec4 aPet; attribute vec2 aPetB; attribute vec4 iAt; attribute vec4 iUp; attribute vec4 iTime;
varying vec3 vWorld; varying vec3 vNw; varying vec4 vPet; varying vec4 vRose;
` + SEEN + BREAK + PETAL;
  const ROSE_AT = /* glsl */ `
  float seed = iAt.w, size = abs(iUp.w) * 0.5, great = step(iUp.w, 0.0);
  float g = uT - iTime.x, come = smoothstep(0.0, 1.1 + great * 1.4, g), since = uBloom < 0.0 ? -1.0 : uBloom - iTime.y;
  // it opens over a second or two, quick at first and then slower and slower, and is never quite done
  float lasts = mix(1.5 + 1.3 * fract(seed * 5.7), 3.4, great), op = since <= 0.0 ? 0.0 : 1.0 - exp(-2.6 * since / lasts);
  op = op * (0.8 + 0.2 * fract(seed * 11.3)) + 0.035 * sin(clamp(g, 0.0, 3.0));
  float gone = clamp(uGone * 1.6 - 0.6 * fract(seed * 3.7), 0.0, 1.0);
  vec3 A = iAt.xyz, U = normalize(iUp.xyz), X = normalize(cross(U, abs(U.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0))), Z = cross(X, U);
  if (iTime.w > -0.5) { vec4 hs = uHost[int(iTime.w + 0.5)]; A += hs.xyz + vec3(sin(uNow * 47.0), 0.0, sin(uNow * 41.0)) * 0.02 * hs.w; }
  // (how the head hangs from its stalk: none is quite straight)
  float la = seed * 40.0; vec3 lean = X * cos(la) + Z * sin(la), F = normalize(U + lean * (0.28 - 0.2 * great)), FX = normalize(cross(F, X)), FZ = cross(FX, F);
  float L = iTime.z * come; vec3 head = A + U * L + lean * L * 0.16;
  vec3 p, n, mid = head; float k = aPetB.y, f = aPet.z;
  float swell = come * (0.5 + 0.5 * smoothstep(0.0, 0.5, op)) * size * (1.0 - gone); if (great < 0.5) swell *= clearOf(head, size * 0.5) * clearOf(A + U * L * 0.4, 0.0);
  // when it breaks: synchronized spiral shatter — the great rose's outer petals burst into a luminous swirling vortex right with its stalk
  float late = uBreak < 0.0 ? -1.0 : uBreak - distance(head, uMid) / ${WAVE}.0 - (k < 0.5 ? mix(0.02 + (1.0 - f) * 0.16 + 0.12 * aPetB.x, 0.02 + (1.0 - f) * 0.24 + 0.09 * aPetB.x, great) : mix(0.05 * aPetB.x, 0.16 + 0.1 * aPetB.x, great));
  if (k < 1.5) {
    float sp = step(0.5, k), e = 0.02, phi = aPet.w + seed * 6.28;
    vec3 a = petalAt(aPet.x, aPet.y, f, phi, aPetB.x, op, sp), b = petalAt(aPet.x + e * 2.0, aPet.y, f, phi, aPetB.x, op, sp), c = petalAt(aPet.x, aPet.y - e, f, phi, aPetB.x, op, sp);
    n = cross(b - a, a - c); n = length(n) > 1e-9 ? normalize(n) : vec3(0.0, 1.0, 0.0);
    n = normalize(FX * n.x + F * n.y + FZ * n.z);
    vec3 m = petalAt(0.0, 0.55, f, phi, aPetB.x, op, sp);
    p = head + (FX * a.x + F * a.y + FZ * a.z) * swell; mid = head + (FX * m.x + F * m.y + FZ * m.z) * swell;
    if (late > 0.0 && k < 0.5) {
      // a crystalline petal freed into the cryo-updraft: lifted gracefully in a shimmering spiral, drifting softly down
      vec3 h = rnd3(aPetB.x * 17.0 + seed * 91.0 + f * 3.0), out_ = normalize(vec3(mid.x - uMid.x, 0.0, mid.z - uMid.z) + 1e-3);
      vec3 tang = vec3(-out_.z, 0.0, out_.x);
      float own_ = fract(h.x * 43.7 + h.y * 17.3), dr = 1.4 + h.x, kt = (1.0 - exp(-dr * late)) / dr, vt = 0.42 + 0.58 * h.y + 0.28 * great;
      vec3 v0 = mix(out_ * (0.9 + 2.4 * h.z * h.z) + tang * (0.7 + 1.4 * h.x) + vec3(0.0, 1.25 + 2.6 * h.y, 0.0), normalize(mid - head + F * 0.22 * size + (h - 0.5) * size) * (1.8 + 3.6 * own_) + tang * (1.2 + 1.6 * h.z) + vec3(0.0, 1.8 + 1.8 * h.y, 0.0), great);
      vec3 at = mid + v0 * kt - vec3(0.0, vt * max(late - kt, 0.0), 0.0) + vec3(uWind.x, 0.0, uWind.y) * 0.75 * max(late - 0.5, 0.0) * (0.5 + h.z);
      float sw = late * (1.6 + h.x) + h.y * 6.28; at += vec3(sin(sw), 0.16 * sin(sw * 2.0), cos(sw * 0.83)) * 0.36 * smoothstep(0.18, 1.3, late);
      float gr = landAt(at.xz) + 0.04 + 0.08 * h.x, down = 1.0 - smoothstep(0.0, 0.5, at.y - gr);
      at.y = max(at.y, gr);
      float a1 = late * (0.9 + 2.2 * h.z) * exp(-late * 0.14), left = 1.0 - smoothstep(0.0, 1.8, late - 7.5 - 6.5 * h.y);
      vec3 ax = normalize(h - 0.5 + 1e-3), q = turnBy(p - mid, ax, a1); n = turnBy(n, ax, a1);
      q.y *= 1.0 - 0.9 * down; n = normalize(mix(n, vec3(0.0, 1.0, 0.0), down * 0.8));
      // most petals sublimate into diamond-dust glitter; exquisite translucent ice petals remain drifting in the breeze
      float stays = great > 0.5 ? step(own_, 0.36) : step(own_, 0.11), small = mix(1.0, mix(0.45, 0.22, great), smoothstep(0.0, 0.55, late)) * mix(1.0 - smoothstep(0.08, 0.65 + 0.5 * h.x, late), 1.0, stays) * smoothstep(1.6, 3.8, distance(at, uSeenEye.xyz));
      p = at + q * left * small; since = -2.0 - late;
    } else if (k > 0.5) p = broken(p, mid, seed * 7.0 + aPetB.x, late, 1.1, n);
  } else if (k < 2.5) {
    float y = aPet.y, a = aPet.x * 6.2832, w = (0.013 + 0.011 * size + 0.085 * size * smoothstep(0.82, 1.0, y) * smoothstep(0.0, 0.3, size)) * come * (1.0 - gone) * smoothstep(0.0, 0.2, swell / max(size, 1e-3));
    n = normalize(X * cos(a) + Z * sin(a)); p = A + U * L * y + lean * L * 0.16 * y * y + n * w; mid = A + U * L * 0.5;
    if (great > 0.5) { p = head + (p - head) * 0.4; }
    p = broken(p, mid, seed * 13.0, late, 1.0, n);
  } else {
    // a sleek crystalline leaf on a long stalk, faded cleanly away from the camera lens so no white triangles poke the frame
    mid = A + U * L * f;
    float on = step(0.4, iTime.z) * smoothstep(0.0, 0.2, swell / max(size, 1e-3)) * smoothstep(0.5, 1.3, g) * (1.0 - gone) * clearOf(mid, 0.45) * (0.75 + 0.45 * fract(seed * 9.0)), a = aPet.w + seed * 20.0, v = aPet.y, w = 0.036 * sin(3.1416 * pow(v, 0.7)) * on;
    vec3 o2 = X * cos(a) + Z * sin(a), s2 = cross(U, o2);
    p = mid + lean * L * 0.16 * f * f + (o2 * v * 0.16 + U * (0.08 * v - 0.11 * v * v + abs(aPet.x) * w * 0.5 / max(on, 0.01))) * on + s2 * aPet.x * w; n = normalize(U + s2 * aPet.x * 0.35);
    p = broken(p, mid, seed * 23.0 + aPetB.x, late, 1.0, n);
  }
  vWorld = p; vNw = n; vPet = vec4(aPet.xyz, aPetB.x); vRose = vec4(k, op, seed + great * 10.0, since);
  vec3 transformed = p;`;
  const roseMat = withOwn(shadowed(air, {
    key: 'rose-flower', side: THREE.DoubleSide, vertexPars: ROSE_PARS, vertex: ROSE_AT,
    fragmentPars: CELLS + ICE + 'uniform vec4 uLife; uniform float uBreak; varying vec3 vWorld; varying vec3 vNw; varying vec4 vPet; varying vec4 vRose;',
    fragment: /* glsl */ `
  vec3 n = normalize(vNw), v = normalize(cameraPosition - vWorld); float face = sign(dot(n, v)); n *= face; float sun = outgoingLight.g;
  // (the light on it as on all the ice: the dusk's warmth taken out of it, iceLit)
  vec3 sk = mix(uSkyCol, vec3(dot(uSkyCol, vec3(0.3, 0.5, 0.2))) * vec3(0.8, 0.95, 1.2), 0.65), sn = mix(uSunCol, vec3(dot(uSunCol, vec3(0.3, 0.5, 0.2))) * vec3(0.9, 0.98, 1.1), 0.65);
  vec3 c;
  if (vRose.x > 0.5) c = iceLit(n, vWorld, vWorld * 0.7, vRose.x > 1.5 && vRose.x < 2.5 ? 0.14 : 0.06, 0.38, sun, 13.0);
  else {
    float u = vPet.x, w = vPet.y, f = vPet.z, sd = fract(vRose.z), great = step(5.0, vRose.z);
    // sculpted Venetian ice-glass blue rose: abyssal royal-sapphire inner heart, translucent glacial cyan-blue body, frosted diamond lip
    vec3 deep = vec3(0.003, 0.014, 0.14), blue = mix(vec3(0.032, 0.17, 0.68), vec3(0.045, 0.22, 0.78), sd), clear = vec3(0.44, 0.74, 1.05);
    float vein = pow(0.5 + 0.5 * cos(u * (9.0 + 7.0 * w) + sin(w * 9.0 + vPet.w * 20.0) * 0.5), 5.0) * smoothstep(0.1, 0.5, w);
    float tone = clamp(w * 1.05 - 0.22 + 0.18 * (f - 0.4) + 0.1 * (vPet.w - 0.5), 0.0, 1.0);
    vec3 alb = mix(mix(deep, blue, smoothstep(0.0, 0.48, tone)), clear, smoothstep(0.42, 1.0, tone) * 0.82) * (1.0 - 0.26 * vein);
    float lip = smoothstep(0.84, 1.0, max(w, 0.22 + 0.78 * abs(u) * smoothstep(0.32, 0.82, w)) + 0.065 * (aNoise(vec2(u * 9.0, w * 22.0) + vPet.w * 40.0) - 0.5));
    // immediate smooth transition into luminous translucent ice petal as soon as it breaks loose (fixes dark navy shatter!)
    float loose = smoothstep(2.0, 2.08, -vRose.w);
    float inner = mix(mix(0.1, 1.0, pow(smoothstep(0.18, 1.0, w), 1.35)) * mix(0.45, 1.0, f), 1.0, loose);
    alb = mix(alb, mix(vec3(0.28, 0.56, 0.96), vec3(0.74, 0.89, 1.08), w), loose * 0.85);
    float wrap = smoothstep(-0.35, 0.85, dot(n, uSun)), thru = smoothstep(-0.2, 1.0, dot(-n, uSun));
    c = alb * (sn * sun * wrap * 0.92 + sk * (0.72 + 0.48 * max(n.y, -0.25)) + vec3(0.06, 0.12, 0.22) * loose) * inner;
    // Beer-Lambert crystalline light transmission: deep royal blue at thick base, luminous diamond-aqua at paper-thin lip
    float th = clamp(mix(0.54, 0.035, clamp(w, 0.0, 1.0)) * mix(1.0, 0.58, clamp(f, 0.0, 1.0)) * mix(1.0, 0.42, loose), 0.02, 0.6);
    vec3 trans = exp(-vec3(5.6, 2.25, 0.3) * th * 3.8);
    c += trans * sn * sun * (thru * 0.75 + 1.2 * pow(clamp(dot(v, -uSun), 0.0, 1.0), 3.0)) * inner * smoothstep(0.1, 0.7, w + loose) * (1.0 - 0.45 * vein);
    c += trans * (sk + vec3(0.12, 0.24, 0.45) * loose) * 0.42 * pow(clamp(1.0 - dot(n, v), 0.0, 1.0), 2.8) * inner;
    c += trans * (sk * (0.38 + 0.42 * thru) + vec3(0.18, 0.34, 0.62) * loose) * smoothstep(0.14, 0.78, w + loose) * inner * (1.0 - 0.45 * vein);
    c = mix(c, uFrost * (sk * 0.92 + sn * sun * (0.2 + 0.58 * wrap) + vec3(0.15, 0.22, 0.32) * loose), lip * 0.74 * mix(0.65, 1.0, inner));
    // glass Fresnel sheen + sharp ice speculars
    vec3 r = reflect(-v, n); float fr = 0.03 + 0.97 * pow(clamp(1.0 - dot(n, v), 0.0, 1.0), 4.6), sp = max(dot(r, uSun), 0.0);
    c = mix(c, iceSky(r), fr * 0.58 * inner) + sn * sun * (min(pow(sp, 180.0) * 3.2, 2.8) + pow(sp, 22.0) * 0.14) * inner;
    // shimmering glint on freed crystal petals catching the air
    if (loose > 0.1) { float flash = pow(max(dot(n, normalize(v + uSun)), 0.0), 18.0); c += vec3(0.65, 0.92, 1.45) * flash * loose * 0.9; }
    vec3 lp = lamps(vWorld); c += alb * mix(lp, vec3(dot(lp, vec3(0.3, 0.5, 0.2))) * vec3(0.8, 0.96, 1.24), 0.85) * inner;
    // the Great Rose: porcelain-ice crackle veins, delicate diamond frost stars, and deep sculpted heart contrast
    if (great > 0.5) {
      float gv = abs(sin(u * (14.0 + 9.0 * w) + sin(w * 7.0 + vPet.w * 30.0) * 1.1 + aNoise(vec2(u * 6.0, w * 9.0) + vPet.w * 9.0) * 2.0)), fine = (1.0 - smoothstep(0.0, 0.16, gv)) * smoothstep(0.08, 0.4, w) * (1.0 - smoothstep(0.75, 0.97, w));
      c *= 1.0 - 0.34 * fine;
      // preserve deep royal-sapphire heart shadows so the 48 petals read like carved Venetian crystal even under the moonbeam
      c *= mix(0.42 + 0.58 * smoothstep(0.08, 0.62, f), 1.0, smoothstep(0.55, 0.96, w) * 0.55 + loose);
      vec2 st = vec2(u * 36.0, w * 48.0) + vPet.w * 50.0, si = floor(st); float star = step(0.92, aHash(si)) * pow(clamp(1.0 - length(fract(st) - 0.5) * 2.2, 0.0, 1.0), 2.0);
      c += uFrost * (sk + sn * sun * (0.45 + 2.4 * pow(max(dot(normalize(r + (vec3(aHash(si + 3.0), aHash(si + 7.0), aHash(si + 11.0)) - 0.5) * 0.9), uSun), 0.0), 12.0))) * star * smoothstep(0.3, 0.95, w) * 0.58 * (1.0 - loose);
    }
    // sacred life-force pulsing gently from the base up into the translucent veins (controlled so petals keep rich blue depth)
    if (vRose.w > 0.0) {
      float up = clamp(vRose.w * 0.42, 0.0, 1.0), q1 = (w - up * 1.25) * 3.2, at = exp(-q1 * q1) * (1.0 - smoothstep(1.8, 3.4, vRose.w));
      c += mix(vec3(1.15, 1.65, 2.45), vec3(0.06, 0.22, 0.95), smoothstep(0.1, 0.62, w)) * at * (0.22 + 0.78 * vein) * uLife.x * (1.0 - 0.78 * smoothstep(0.35, 0.95, w)) * mix(1.0, 0.65, great);
      c += vec3(0.38, 0.62, 1.08) * uLife.x * mix(0.42, 0.26, great) * (1.0 - smoothstep(0.0, 0.36, w)) * smoothstep(0.0, 0.6, vRose.w);
    }
  }
  // pre-shatter crystalline fracture web: fine diamond-blue crack lines that persist briefly as the break begins (never popping off)
  if (uLife.z > 0.0) { float gr = step(5.0, vRose.z), e; vec3 id, m; cells3(vWorld * mix(9.5, 17.0, gr), e, id, m); c += vec3(1.15, 1.75, 2.8) * (1.0 - smoothstep(0.0, mix(0.048, 0.026, gr), e)) * step(id.x, uLife.z) * uLife.z * mix(0.75, 0.34, gr); }
  gl_FragColor = vec4(air(c, vWorld), 1.0);`,
  }));
  const roseDepth = depthOf('rose-flower-depth', ROSE_PARS, ROSE_AT);
  const kinds = [flower(48, 24, 20, 12), flower(36, 12, 12, 6), flower(17, 4, 5, 5), flower(9, 2, 3, 3), flower(6, 1, 2, 2, true)].map((g, i) => { const m = new THREE.Mesh(g, roseMat); m.customDepthMaterial = roseDepth; m.frustumCulled = false; m.receiveShadow = true; m.castShadow = i < 3; m.visible = false; scene.add(m); return m; });
  const roseAll = new Float32Array(ROSES * 12); let roseN = 0;

  // ============================================================ crystal
  // A six-sided column with a slanting, off-centre point, in three lengths that can come apart.
  const prism = (() => {
    const pos = [], nor = [], bit = [], cuts = [0, 0.34, 0.66, 1], ring = (y, t) => Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * TAU, r = (i % 2 ? 1.08 : 0.9) * (1 - 0.24 * y); return [Math.cos(a) * r, y + t * Math.cos(a + 0.6) * 0.5, Math.sin(a) * r]; });
    const tri = (a, b, c, m) => { const u = b.map((x, i) => x - a[i]), v = c.map((x, i) => x - a[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; for (const p of [a, b, c]) { pos.push(...p); nor.push(n[0] / l, n[1] / l, n[2] / l); bit.push(m, (m * 7.3) % 1); } };
    for (let k = 0; k < 3; k++) {
      const a = ring(cuts[k] * 0.8, k ? 0.12 : 0), b = ring(cuts[k + 1] * 0.8, 0.12), m = ((cuts[k] + cuts[k + 1]) / 2) * 0.8;
      for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; tri(a[i], b[i], a[j], m); tri(a[j], b[i], b[j], m); }
      if (k) for (let i = 1; i < 5; i++) tri(a[0], a[i], a[i + 1], m);
      if (k < 2) for (let i = 1; i < 5; i++) tri(b[0], b[i + 1], b[i], m); else for (let i = 0; i < 6; i++) tri(b[i], [0.28, 1.02, -0.16], b[(i + 1) % 6], m);
    }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aBit', new THREE.Float32BufferAttribute(bit, 2));
    return g;
  })();
  // cAt: its foot, its number. cUp: the way it points (as long as it is). cWide: how wide, when it comes, who it is on
  const cAt = new THREE.InstancedBufferAttribute(new Float32Array(CRYSTALS * 4), 4), cUp = new THREE.InstancedBufferAttribute(new Float32Array(CRYSTALS * 3), 3), cWide = new THREE.InstancedBufferAttribute(new Float32Array(CRYSTALS * 3), 3);
  prism.setAttribute('cAt', cAt); prism.setAttribute('cUp', cUp); prism.setAttribute('cWide', cWide); prism.instanceCount = 0;
  const CRY_PARS = /* glsl */ `
uniform float uT; uniform float uBreak; uniform float uGone; uniform vec3 uMid; uniform vec4 uHost[${HOSTS}];
attribute vec2 aBit; attribute vec4 cAt; attribute vec3 cUp; attribute vec3 cWide; varying vec3 vWorld; varying vec3 vNw; varying vec3 vIn; varying vec3 vIce;` + SEEN + BREAK;
  const CRY_AT = /* glsl */ `
  float g = uT - cWide.y, len = length(cUp), w = cWide.x; vec3 U = cUp / max(len, 1e-4), X = normalize(cross(U, abs(U.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0))), Z = cross(X, U);
  float ta = cAt.w * 30.0; vec3 X2 = X * cos(ta) + Z * sin(ta); Z = Z * cos(ta) - X * sin(ta); X = X2;
  // it is driven up out of the ground, a little past where it stays; and widens after
  float up = g <= 0.0 ? 0.0 : 1.0 - exp(-g * 9.0) * cos(g * 13.0), fat = smoothstep(0.0, 0.5, g) * (0.8 + 0.2 * smoothstep(0.5, 3.0, g)), left = 1.0 - clamp(uGone * 1.5 - 0.5 * cAt.w, 0.0, 1.0);
  vec3 base = cAt.xyz; left *= clearOf(base + U * len * 0.4, w); if (cWide.z > -0.5) base += uHost[int(cWide.z + 0.5)].xyz;
  vec3 q = vec3(position.x * w * fat, position.y * len * up, position.z * w * fat) * left;
  vec3 p = base + X * q.x + U * q.y + Z * q.z, n = normalize(X * normal.x + U * normal.y * w / max(len, 0.01) + Z * normal.z), mid = base + U * aBit.x * len * up;
  float late = uBreak < 0.0 ? -1.0 : uBreak - distance(mid, uMid) / ${WAVE}.0 - 0.16 * fract(cAt.w * 5.0 + aBit.y);
  p = broken(p, mid, cAt.w * 17.0 + aBit.y, late, 1.3, n);
  vWorld = p; vNw = n; vIn = vec3(position.x * w, position.y * len, position.z * w) + cAt.w * 11.0; vIce = vec3(w, position.y, g);
  vec3 transformed = p;`;
  const cryMat = withOwn(shadowed(air, {
    key: 'rose-crystal', vertexPars: CRY_PARS, vertex: CRY_AT, side: THREE.DoubleSide,
    fragmentPars: CELLS + ICE + 'uniform vec4 uLife; varying vec3 vWorld; varying vec3 vNw; varying vec3 vIn; varying vec3 vIce;',
    fragment: /* glsl */ `
  vec3 n = normalize(vNw); if (dot(n, cameraPosition - vWorld) < 0.0) n = -n;
  vec3 c = iceLit(n, vWorld, vIn, vIce.x * 2.2 * (1.15 - 0.7 * vIce.y) + 0.1, 0.85 * (1.0 - smoothstep(0.0, 0.75, vIce.y)) + 0.25, outgoingLight.g, 3.2 / max(vIce.x, 0.12) * 0.45 + 1.5);
  if (uLife.z > 0.0) { float e; vec3 id, m; cells3(vIn * 2.6, e, id, m); c += vec3(1.5, 1.9, 2.6) * (1.0 - smoothstep(0.0, 0.03 + 0.03 * uLife.z, e)) * step(id.x, uLife.z * 1.2) * uLife.z; }
  gl_FragColor = vec4(air(c, vWorld), 1.0);`,
  }));
  const crystals = new THREE.Mesh(prism, cryMat); crystals.customDepthMaterial = depthOf('rose-crystal-depth', CRY_PARS, CRY_AT);
  crystals.frustumCulled = false; crystals.castShadow = crystals.receiveShadow = true; crystals.visible = false; scene.add(crystals);

  // ============================================================ planting
  let vineN = 0, cryN = 0, dirty = false;
  const vT = new THREE.Vector3(), vN = new THREE.Vector3();
  const meshes = [vines, ...kinds, crystals];
  const api = {
    own, meshes, get counts() { return { vines: vineN, roses: roseN, crystals: cryN }; },
    /** One briar. `pts`: points [x, y, z, how thick, when]; any number of them: it is laid out evenly along them. Gives
     *  back a way to ask where it is (`at(s)`: 0 to 1), or null when there is no room for another. */
    vine(pts, { host = -1, life = 0, seed = Math.random() } = {}) {
      if (vineN >= VINES || pts.length < 2) return null;
      const row = vineN++, len = [0];
      for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
      const all = len[len.length - 1] || 1, out = new Float32Array(N * 5); let k = 0;
      // (through the points smoothly, not from one straight to the next)
      const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
      for (let i = 0; i < N; i++) {
        const want = (i / (N - 1)) * all; while (k < len.length - 2 && len[k + 1] < want) k++;
        const t = Math.min(1, Math.max(0, (want - len[k]) / Math.max(1e-6, len[k + 1] - len[k]))), p0 = pts[Math.max(0, k - 1)], p1 = pts[k], p2 = pts[k + 1], p3 = pts[Math.min(pts.length - 1, k + 2)];
        for (let c = 0; c < 3; c++) out[i * 5 + c] = cr(p0[c], p1[c], p2[c], p3[c], t);
        out[i * 5 + 3] = p1[3] + (p2[3] - p1[3]) * t; out[i * 5 + 4] = p1[4] + (p2[4] - p1[4]) * t;
      }
      // (the way it faces all along it, carried from one point to the next so that it never turns over)
      vN.set(0.3, 1, 0.2); const R0 = row * 2 * N * 4, R1 = R0 + N * 4;
      for (let i = 0; i < N; i++) {
        const a = Math.max(0, i - 1) * 5, b = Math.min(N - 1, i + 1) * 5; vT.set(out[b] - out[a], out[b + 1] - out[a + 1], out[b + 2] - out[a + 2]).normalize();
        vN.addScaledVector(vT, -vN.dot(vT)); if (vN.lengthSq() < 1e-4) vN.set(vT.y, -vT.x, 0.1).addScaledVector(vT, -vT.y * vT.x + vT.x * vT.y); vN.normalize();
        for (let c = 0; c < 4; c++) vineData[R0 + i * 4 + c] = out[i * 5 + c];
        vineData[R1 + i * 4] = vN.x; vineData[R1 + i * 4 + 1] = vN.y; vineData[R1 + i * 4 + 2] = vN.z; vineData[R1 + i * 4 + 3] = out[i * 5 + 4];
      }
      vineI.setXYZW(row, row, seed, host, life); dirty = true;
      return {
        row, host, length: all, when: (s) => out[Math.round(s * (N - 1)) * 5 + 4], thick: (s) => out[Math.round(s * (N - 1)) * 5 + 3],
        at: (s, p = new THREE.Vector3()) => { const i = Math.round(Math.min(1, Math.max(0, s)) * (N - 1)) * 5; return p.set(out[i], out[i + 1], out[i + 2]); },
        way: (s, p = new THREE.Vector3()) => { const i = Math.round(Math.min(1, Math.max(0, s)) * (N - 1)), a = Math.max(0, i - 1) * 5, b = Math.min(N - 1, i + 1) * 5; return p.set(out[b] - out[a], out[b + 1] - out[a + 1], out[b + 2] - out[a + 2]).normalize(); },
      };
    },
    /** One rose. at: where its stalk starts; up: the way it stands; size: how wide it is open (m); bud: when its bud comes;
     *  opens: how long after the word it opens; stalk (m); host; great: the one there is only one of. */
    rose(at, up, { size = 0.3, bud = 0, opens = 0, stalk = 0.1, host = -1, seed = Math.random(), great = false } = {}) {
      if (roseN >= ROSES) return -1;
      roseAll.set([at.x, at.y, at.z, seed * 0.999, up.x, up.y, up.z, great ? -size : size, bud, opens, stalk, host], roseN * 12);
      return roseN++;
    },
    /** One crystal, from its foot, along `up` (as long as it is), so wide. */
    crystal(at, up, wide, when, host = -1) {
      if (cryN >= CRYSTALS) return;
      cAt.setXYZW(cryN, at.x, at.y, at.z, Math.random() * 0.999); cUp.setXYZ(cryN, up.x, up.y, up.z); cWide.setXYZ(cryN, wide, when, host); cryN++; dirty = true;
    },
    /** Where rose i stands, and how wide it is. */
    roseAt: (i, p) => p.set(roseAll[i * 12] + roseAll[i * 12 + 4] * roseAll[i * 12 + 10], roseAll[i * 12 + 1] + roseAll[i * 12 + 5] * roseAll[i * 12 + 10], roseAll[i * 12 + 2] + roseAll[i * 12 + 6] * roseAll[i * 12 + 10]),
    /** A place on some of it, anywhere: on a briar, at a rose, along a crystal. */
    anywhere(p) {
      const r = Math.random();
      if (vineN && r < 0.5) { const o = (Math.floor(Math.random() * vineN) * 2 * N + Math.floor(Math.random() * N)) * 4; return p.set(vineData[o], vineData[o + 1], vineData[o + 2]); }
      if (cryN && r < 0.6) { const i = Math.floor(Math.random() * cryN), k = Math.random(); return p.set(cAt.getX(i) + cUp.getX(i) * k, cAt.getY(i) + cUp.getY(i) * k, cAt.getZ(i) + cUp.getZ(i) * k); }
      return roseN ? api.roseAt(Math.floor(Math.random() * roseN), p) : p.set(0, -999, 0);
    },
    opensAt: (i) => roseAll[i * 12 + 9],
    /** All of it taken up. */
    clear() {
      vineN = roseN = cryN = 0; tube.instanceCount = prism.instanceCount = 0; for (const m of kinds) m.geometry.instanceCount = 0; for (const m of meshes) m.visible = false;
      own.uBloom.value = own.uBreak.value = -1; own.uGone.value = 0; own.uLife.value.set(0, 0, 0, 0); own.uT.value = 0; for (const h of own.uHost.value) h.set(0, 0, 0, 0); dirty = false;
    },
    /** Each frame: what has been planted is handed to the card, and each rose is drawn as finely as it is near. */
    update(camera) {
      if (dirty) {
        dirty = false; vineTex.needsUpdate = true; vineI.needsUpdate = true; cAt.needsUpdate = cUp.needsUpdate = cWide.needsUpdate = true;
        tube.instanceCount = vineN; prism.instanceCount = cryN;
      }
      vines.visible = vineN > 0; crystals.visible = cryN > 0;
      const c = camera.position, n = kinds.map(() => 0), small = thrift() ? 0.6 : 1, arr = kinds.map((m) => m.geometry.userData.buf.array), t = own.uT.value;
      const K = 700 / Math.tan((camera.fov * Math.PI) / 360);
      for (let i = 0; i < roseN; i++) {
        const o = i * 12; if (roseAll[o + 8] > t) continue;
        // (how many points of the picture it is across, about)
        const px = (Math.abs(roseAll[o + 7]) * K) / Math.max(0.5, Math.hypot(roseAll[o] - c.x, roseAll[o + 1] - c.y, roseAll[o + 2] - c.z)) * small, k = roseAll[o + 7] < 0 ? 0 : px > 82 ? 1 : px > 26 ? 2 : px > 10 ? 3 : 4;
        const a = arr[k], at = n[k]++ * 12; for (let j = 0; j < 12; j++) a[at + j] = roseAll[o + j];
      }
      kinds.forEach((m, k) => { m.visible = n[k] > 0; m.geometry.instanceCount = n[k]; if (n[k]) { const b = m.geometry.userData.buf; b.clearUpdateRanges(); b.addUpdateRange(0, n[k] * 12); b.needsUpdate = true; } });
    },
  };
  return api;
}
