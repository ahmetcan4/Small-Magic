// What every painted thing in this world shares: the sun, the sky's light, the air between, the wind, and the maps
// of the ground.
//
// The look is a painter's: the sun is warm and the sky's light is blue, so whatever the sun does not reach goes
// cool, never grey; and the air is thick and blue, so that each thing further off is paler and bluer than the one
// before it, and the land falls into layers.
//
// The ground is known to everything through three pictures of it, laid over the same square:
//   tHeight  how high it is;
//   tKind    what it is: r bare earth (the path), g shore, b how thick flowers grow, a how well grass grows;
//   tState   what has been done to it, which is what magic writes: r burnt, g frozen, b burning now, a overgrown.
// Trees have their own small picture, tTrees, one point a tree: r how much of it has burnt away, g frost, b burning now.
// And whatever is alight or aglow is a lamp: four of them, which everything painted is also lit by.
// And there is one clock, uNow, which everything that moves is a function of: it can be slowed, stopped or run back.
import * as THREE from 'three';
import { SIGIL } from './sigil.js';

export const SUN = new THREE.Vector3(-0.5, 0.56, -0.66).normalize();
export const MAP = { x0: -128, z0: -128, size: 256 };
const lin = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k);

export function createAir() {
  const uniforms = {
    uNow: { value: 0 },
    // (how far the colour of whoever plays is the world's: 1 as a rule; 0 while they have stopped it, and keep their own. And their eyes alight, for the domain)
    uMine: { value: 1 }, uSix: { value: 0 }, uVoid: { value: 0 },
    uSun: { value: SUN.clone() },
    uSunCol: { value: lin('#fff0d2', 1.22) },
    uSkyCol: { value: lin('#7c92ff', 0.72) },
    uHaze: { value: lin('#8fbdf6') },
    uHazeSun: { value: lin('#e9e2d2') },
    uAirK: { value: 0.0044 },
    uWind: { value: new THREE.Vector4(0.86, 0.5, 0.55, 0) },
    // (4 and 5 are the Ashen King's: his own feet, and the heat blown out from him)
    uPush: { value: [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector4(0, 0, 1, 0)) },
    uRide: { value: Array.from({ length: 16 }, () => new THREE.Matrix4()) },
    tHeight: { value: null }, tKind: { value: null }, tState: { value: null }, tTrees: { value: null }, tRunes: { value: null },
    uLamp: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, -999, 0, 1)) }, uLampCol: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) },
    uGust: { value: new THREE.Vector4(0, 0, 1, 0) }, uGustDir: { value: new THREE.Vector2(1, 0) }, uGustTail: { value: 0 }, uLampOn: { value: 0 }, uShock: { value: new THREE.Vector4(0, 0, 0, 0) }, uHole: { value: new THREE.Vector4(0, 0, 0, 0) }, uTwist: { value: new THREE.Vector4(0, 0, 1, 0) },
    // (the Shrine's water: where its middle is, how far it has run, how much of it there is: what grows there is under it)
    uFlood: { value: new THREE.Vector4(0, 0, 1, 0) },
    // (Release Recollection's cold: where it goes out from, how far it has got, how much of it there is; and how ragged its
    // edge is (m), how high the ground is at its middle, how much the ice on the ground is seen into, and the light in its cracks)
    uHoar: { value: new THREE.Vector4(0, 0, 0, 0) }, uHoarB: { value: new THREE.Vector4(3, 0, 0, 0) },
    // (and the one rose all of that land is, seen from over it: its heart, how far it has opened (m), how plainly it is seen)
    uLandRose: { value: new THREE.Vector4(0, 0, 0, 0) },
    // (the Cleave's cut: its sheet (normal, offset), its seam's glow and width, where it was cut from and how far, and the two ways its stretch is measured by)
    uCut: { value: new THREE.Vector4(0, 1, 0, -1e4) }, uCutGlow: { value: new THREE.Vector4(0, 0.07, 0, 0) }, uCutO: { value: new THREE.Vector4() }, uCutA: { value: new THREE.Vector4(1, 0, 0, 0) }, uCutB: { value: new THREE.Vector4(0, 0, 1, 0) },
    uWell: { value: new THREE.Vector4(0, 0, 1, 0) }, uWellS: { value: 0 },
    uSeal: { value: new THREE.Vector4(0, 0, 1, 0) }, uSealCol: { value: new THREE.Vector3(1, 1, 1) }, uSealSides: { value: 3 }, uSealWritten: { value: 1 },
    // (and six more circles, each its own colour: a duel has several on the ground at once)
    uRing: { value: [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector4(0, 0, 1, 0)) }, uRingCol: { value: [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector3(1, 1, 1)) }, uRingSides: { value: [3, 3, 3, 3, 3, 3] },
    uMap: { value: new THREE.Vector4(MAP.x0, MAP.z0, 1 / MAP.size, MAP.size) },
    // the meadow's greens: fresh, yellow, straw, lush
    uG1: { value: lin('#56b23a') }, uG2: { value: lin('#8cc63a') }, uG3: { value: lin('#cfd058') }, uG4: { value: lin('#2a8c46') },
    uEarth: { value: lin('#d4a468') }, uSand: { value: lin('#d9c896') }, uAsh: { value: lin('#2a2622') }, uFrost: { value: lin('#dff2ff') },
  };
  // (the parts of trees: 512 of them at most, three rows: rest, now, turn)
  const PW = 512, partData = new Float32Array(PW * 3 * 4);
  for (let i = 0; i < PW; i++) partData[(2 * PW + i) * 4 + 3] = 1;
  const partTex = new THREE.DataTexture(partData, PW, 3, THREE.RGBAFormat, THREE.FloatType);
  partTex.magFilter = partTex.minFilter = THREE.NearestFilter; partTex.needsUpdate = true;
  uniforms.tParts = { value: partTex };
  return { uniforms, parts: { data: partData, tex: partTex, W: PW }, share(s) { for (const k of Object.keys(uniforms)) s.uniforms[k] = uniforms[k]; } };
}

export const AIR = /* glsl */ `
uniform float uNow; uniform float uMine; uniform float uSix; uniform float uVoid; uniform vec3 uSun; uniform vec3 uSunCol; uniform vec3 uSkyCol; uniform vec3 uHaze; uniform vec3 uHazeSun; uniform float uAirK;
uniform vec4 uWind; uniform vec4 uPush[6]; uniform vec4 uGust; uniform vec2 uGustDir; uniform float uGustTail; uniform float uLampOn; uniform vec4 uShock; uniform vec4 uHole; uniform vec4 uTwist; uniform vec4 uFlood; uniform vec4 uHoar; uniform vec4 uHoarB; uniform vec4 uLandRose;
uniform vec4 uLamp[4]; uniform vec3 uLampCol[4]; uniform sampler2D tTrees;
// The Cleave's seam: a thin band of hot light where its cut lies, on whatever it cut (within its stretch only).
uniform vec4 uCut; uniform vec4 uCutGlow; uniform vec4 uCutO; uniform vec4 uCutA; uniform vec4 uCutB;
vec3 cutSeam(vec3 w) {
  if (uCutGlow.x <= 0.0) return vec3(0.0);
  // (wider further off, so that it is never thinner than a line on the screen)
  vec3 v = w - uCutO.xyz; float far = length(v), wd = uCutGlow.y * (1.0 + far * 0.035);
  float d = abs(dot(w, uCut.xyz) - uCut.w);
  if (d > wd) return vec3(0.0);
  float a = atan(dot(v, uCutB.xyz), dot(v, uCutA.xyz));
  float inside = step(-0.035, a) * step(a, uCutA.w + 0.035) * step(far, uCutO.w);
  float k = 1.0 - smoothstep(wd * 0.25, wd, d);
  // (uCutGlow.z: the Shrine's seam, red)
  return mix(mix(vec3(2.4, 0.9, 0.22), vec3(3.2, 2.6, 1.6), k * k), mix(vec3(2.6, 0.12, 0.06), vec3(3.4, 0.8, 0.5), k * k), uCutGlow.z) * k * uCutGlow.x * inside;
}
// Parts of trees, which can be moved: for each, where it was grown, where it is now (and whether it has moved at all), and how it is turned. (0: no part.)
uniform sampler2D tParts; uniform sampler2D tHeight; uniform vec4 uMap; uniform mat4 uRide[16];
vec3 partTurn(float part, vec3 n) { if (part < 0.5) return n; int i = int(part + 0.5); if (texelFetch(tParts, ivec2(i, 1), 0).w < 0.5) return n; vec4 q = texelFetch(tParts, ivec2(i, 2), 0); return n + 2.0 * cross(q.xyz, cross(q.xyz, n) + q.w * n); }
vec3 partAt(float part, vec3 p) {
  if (part < 0.5) return p;
  int i = int(part + 0.5); vec4 cur = texelFetch(tParts, ivec2(i, 1), 0);
  if (cur.w < 0.5) return p;
  vec3 v = p - texelFetch(tParts, ivec2(i, 0), 0).xyz; vec4 q = texelFetch(tParts, ivec2(i, 2), 0);
  vec3 r = cur.xyz + v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v);
  // (a tree that lies is pressed against the ground: nothing of it goes under)
  if (cur.w > 1.5) r.y = max(r.y, texture2D(tHeight, (r.xz - uMap.xy) * uMap.z).r + 0.07);
  return r;
}
// how much of a part's leaves have been stripped from it (0 to 1)
float partStrip(float part) { return part < 0.5 ? 0.0 : texelFetch(tParts, ivec2(int(part + 0.5), 0), 0).w; }
float aHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float aNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(aHash(i), aHash(i + vec2(1, 0)), f.x), mix(aHash(i + vec2(0, 1)), aHash(i + vec2(1, 1)), f.x), f.y); }
float aHash3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float aNoise3(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(aHash3(i), aHash3(i + vec3(1, 0, 0)), f.x), mix(aHash3(i + vec3(0, 1, 0)), aHash3(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(aHash3(i + vec3(0, 0, 1)), aHash3(i + vec3(1, 0, 1)), f.x), mix(aHash3(i + vec3(0, 1, 1)), aHash3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
// (where frost takes on a wall or a stone, rose.js: turned off the grid and folded into itself, so that it never lies in
// squares along a wall that is square to the world)
float aRime3(vec3 w) { vec3 q = mat3(0.8, -0.36, 0.48, 0.6, 0.48, -0.64, 0.0, 0.8, 0.6) * w; float a = aNoise3(q * 0.6 + 3.0), b = aNoise3(q * 1.7 + a * 1.6), c = aNoise3(q * 4.3 + b * 1.2); return a * 0.5 + b * 0.32 + c * 0.18; }
// How much of the garden's cold lies on a place (rose.js). It goes out in fingers, along the ground first: what stands up
// is taken from its foot.
float rimeAt(vec3 w) {
  if (uHoar.w <= 0.0) return 0.0;
  vec2 q = w.xz - uHoar.xy; float d = length(q);
  if (d > uHoar.z * 1.1 + 2.0) return 0.0;
  vec2 e = q / max(d, 0.5);
  float f = aNoise3(vec3(e * 4.0, d * 0.035 + 2.0)) * 0.6 + aNoise3(vec3(e * 13.0, d * 0.07)) * 0.4;
  float in_ = uHoar.z * (0.78 + 0.4 * f) - d - 0.45 * max(w.y - uHoarB.y - 0.6, 0.0) + (aNoise(w.xz * 1.6) - 0.5) * 1.6;
  return smoothstep(0.0, uHoarB.x, in_) * uHoar.w;
}
// The whole land as one rose (rose.js plants by the same lines): rings of sculpted crystal petals etched across the frozen
// valley, deep velvety sapphire shadow troughs under each overlapping tier, radiating frost veins, and gleaming ice lips.
vec3 landRose(vec2 xz, vec3 col, float k) {
  vec2 q = xz - uLandRose.xy; float r = length(q); if (uLandRose.w <= 0.0 || r > uLandRose.z + 3.0) return col;
  float a = atan(q.x, q.y), lo = 0.0, w = 1.0, n = 8.0, lobe = 0.0;
  r += (aNoise(xz * 0.45) - 0.5) * 0.48 + (aNoise(xz * 1.9) - 0.5) * 0.18;
  for (int i = 0; i < 8; i++) {
    float fi = float(i), R = 2.6 + fi * (3.1 + 0.2 * fi), ph = a * (3.0 + fi) * 0.5 + fi * 2.4;
    float lip = R * (0.8 + 0.24 * abs(cos(ph)));
    if (r < lip) { w = (r - lo) / max(lip - lo, 0.6); n = fi; lobe = sin(ph); break; }
    lo = max(lo, lip);
  }
  if (n > 7.5) return col;
  w = clamp(w, 0.0, 1.0);
  float on = uLandRose.w * k * (1.0 - smoothstep(uLandRose.z - 6.0, uLandRose.z + 1.5, r)) * (1.0 - 0.85 * smoothstep(26.0, 38.0, r));
  float vein = pow(0.5 + 0.5 * cos(lobe * (11.0 + n * 2.5) + aNoise(xz * 1.4) * 1.6), 5.0) * smoothstep(0.12, 0.72, w);
  float crease = smoothstep(0.0, 0.26, w), frostLip = smoothstep(0.84, 0.98, w), rimLine = smoothstep(0.92, 0.99, w);
  vec3 abyss = vec3(0.002, 0.006, 0.042), midBlue = vec3(0.012, 0.055, 0.34), brightBlue = vec3(0.075, 0.26, 0.78);
  vec3 c = mix(abyss, midBlue, crease);
  c = mix(c, brightBlue, smoothstep(0.38, 0.86, w) * (0.85 + 0.15 * (1.0 - n / 8.0)));
  c += vec3(0.06, 0.18, 0.48) * vein * 0.55;
  c = mix(c, vec3(0.68, 0.86, 1.05), frostLip * 0.88);
  c += vec3(0.45, 0.75, 1.25) * rimLine * 0.55;
  return mix(col, c, on);
}
// the air between the eye and a place
vec3 air(vec3 col, vec3 world) {
  vec3 v = world - cameraPosition; float d = length(v);
  float f = (1.0 - exp(-d * uAirK)) * 0.97;
  vec3 haze = mix(uHaze, uHazeSun, pow(max(dot(v / max(d, 1e-3), uSun), 0.0), 3.0) * 0.6);
  return mix(col, haze, f);
}
// the light of whatever is burning or aglow nearby, at a place
vec3 lamps(vec3 world) {
  vec3 s = vec3(0.0);
  if (uLampOn < 0.5) return s;
  for (int i = 0; i < 4; i++) { float d = distance(world, uLamp[i].xyz) / max(uLamp[i].w, 0.001); s += uLampCol[i] * (1.0 - smoothstep(0.6, 1.0, d)) / (1.0 + 7.0 * d * d); }
  return s;
}
// a thing's colour under so much sun (0 to 1) and so much open sky (0 to 1)
vec3 lit(vec3 albedo, float sun, float sky) { return albedo * (uSunCol * sun + uSkyCol * (0.42 + 0.58 * sky)); }
`;

export const GROUND = /* glsl */ `
uniform sampler2D tKind; uniform sampler2D tState;
uniform vec3 uG1; uniform vec3 uG2; uniform vec3 uG3; uniform vec3 uG4; uniform vec3 uEarth; uniform vec3 uSand; uniform vec3 uAsh; uniform vec3 uFrost;
vec2 mapUv(vec2 xz) { return (xz - uMap.xy) * uMap.z; }
// what has been done to the ground at a place (its edges are ragged: it is read a little to one side, differently everywhere)
vec4 stateAt(vec2 xz) {
  vec4 s = texture2D(tState, mapUv(xz + vec2(sin(xz.y * 1.31 + sin(xz.x * 0.53) * 2.0), sin(xz.x * 1.17 + sin(xz.y * 0.61) * 2.0)) * 0.55 + vec2(sin(xz.y * 4.3), sin(xz.x * 3.9)) * 0.16));
  // (and the garden's cold over it, which no fire stands in)
  if (uHoar.w > 0.0) { float k = rimeAt(vec3(xz.x, uHoarB.y, xz.y)); s.g = max(s.g, k); s.b *= 1.0 - k; }
  return s;
}
// The ground under the garden's cold: dark sapphire glacial ice plates with dendritic frost ferns and a shimmering
// crystallization edge right at the advancing frost front. k: how much of it is there. Gives back how bright its polish is.
float rimeGround(vec2 xz, float k, inout vec3 col) {
  vec2 i = floor(xz * 0.42), f = fract(xz * 0.42); float a = 8.0, b = 8.0; vec2 id = i;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), r = g + vec2(aHash(i + g), aHash(i + g + 17.0)) - f; float d = dot(r, r); if (d < a) { b = a; a = d; id = i + g; } else if (d < b) b = d; }
  float line = sqrt(b) - sqrt(a), seam = 1.0 - smoothstep(0.0, 0.042, line), h = aHash(id + 5.0);
  // ferns of frost: crisp crystalline ridges that branch off ridges
  float n1 = abs(aNoise(xz * 0.9 + 4.0) - 0.5), w = aNoise(xz * 2.3 + 11.0), n2 = abs(aNoise(xz * 3.6 + w * 2.0) - 0.5), n3 = abs(aNoise(xz * 11.0 + w * 5.0) - 0.5);
  float fern = clamp(1.0 - smoothstep(0.0, 0.085, n1) * smoothstep(0.0, 0.12, n2) * smoothstep(0.0, 0.19, n3), 0.0, 1.0);
  float clear_ = smoothstep(0.28, 0.72, h * 0.58 + aNoise(xz * 0.17 + 9.0) * 0.62) * (0.25 + 0.75 * uHoarB.z) * (1.0 - 0.8 * fern);
  vec3 ice = mix(vec3(0.015, 0.062, 0.19), vec3(0.055, 0.175, 0.38), h), frost = mix(vec3(0.24, 0.36, 0.58), uFrost * 0.82, 0.45 + 0.4 * aNoise(xz * 2.2 + 3.0));
  vec3 c = mix(frost, ice, clear_); c = mix(c, uFrost * 0.96, max(seam * 0.72, fern * 0.38 * (1.0 - clear_)));
  // shimmering crystallization lip right where the cold front is taking hold
  float edge = smoothstep(0.02, 0.25, k) * (1.0 - smoothstep(0.25, 0.88, k));
  c += vec3(0.45, 0.78, 1.25) * edge * (0.35 + 0.65 * fern);
  col = landRose(xz, mix(col, c, k * 0.95), k);
  return k * clear_ + k * 0.28 * seam;
}
// A seal: the circle a spell draws on the ground where it works. Rings, a three-cornered figure turning inside
// them, and runes round the rim, in light.
uniform vec4 uSeal; uniform vec3 uSealCol; uniform float uSealSides; uniform float uSealWritten; uniform vec4 uRing[6]; uniform vec3 uRingCol[6]; uniform float uRingSides[6]; uniform sampler2D tRunes;
` + SIGIL + /* glsl */ `
float sealOf(vec2 xz, vec4 s, float sides) {
  if (s.w <= 0.0) return 0.0;
  vec2 q = (xz - s.xy) / s.z;
  if (dot(q, q) > 1.0) return 0.0;
  // (fewer than no corners: the circle in its heavier hand, and as much of it as is written yet: Nadir's)
  if (sides < 0.0) return min(sigilBold(q, -sides, uNow * 0.45, uSealWritten, 0.014), 1.6) * s.w;
  return min(sigil(q, sides, uNow * 0.45, 1.0, 0.014), 1.6) * s.w;
}
float seal(vec2 xz) { return sealOf(xz, uSeal, uSealSides); }
// the light of every circle there is at a place
uniform vec4 uWell; uniform float uWellS;
vec3 wellLight(vec2 xz) {
  if (uWell.w <= 0.0) return vec3(0.0);
  vec2 q = (xz - uWell.xy) / uWell.z; float d = length(q);
  if (d > 1.06) return vec3(0.0);
  float a = atan(q.y, q.x);
  if (uWellS < 0.0) {
    // (not yet cast: only its mark. A ring where the ball would meet the ground, a smaller one, eight short strokes
    // between them turning slowly, and a point at its middle)
    float ringO = 1.0 - smoothstep(0.0, 0.018, abs(d - 0.97)), ringI = 1.0 - smoothstep(0.0, 0.012, abs(d - 0.32));
    float spoke = fract(a / 6.2832 * 8.0 + uNow * 0.25) - 0.5, tick = (1.0 - smoothstep(0.0, 0.03, abs(spoke) * d * 0.8)) * step(0.72, d) * step(d, 0.97);
    float mid = 1.0 - smoothstep(0.035, 0.05, d);
    return vec3(3.0, 0.4, 0.1) * (ringO + 0.7 * ringI + 0.7 * tick + mid) * uWell.w;
  }
  float wob = 0.02 * sin(a * 5.0 + uNow * 1.3) + 0.012 * sin(a * 11.0 - uNow * 2.1);
  float e = d + wob, S = uWellS;
  // How it goes, as the weight comes on. First the whole disc is one flat red. Then an orange one opens at its
  // middle and spreads; then a yellow one inside that; then a pale heart: each a flat colour with a hard edge, each
  // wider as it goes. Near the full weight the whole of it burns toward yellow-white, and the ground under it
  // cracks: dark lines run out from the middle, through the disc and a little beyond it.
  float ro = 0.82 * smoothstep(0.04, 0.5, S), ry = 0.6 * smoothstep(0.3, 0.78, S), rc = 0.36 * smoothstep(0.58, 0.97, S);
  vec3 c = vec3(2.4, 0.07, 0.04);
  c = mix(c, vec3(3.3, 0.8, 0.05), (1.0 - smoothstep(0.0, 0.012, e - ro)) * step(0.001, ro));
  c = mix(c, vec3(3.8, 2.4, 0.2), (1.0 - smoothstep(0.0, 0.012, e - ry)) * step(0.001, ry));
  c = mix(c, vec3(4.6, 4.2, 1.9), (1.0 - smoothstep(0.0, 0.012, e - rc)) * step(0.001, rc));
  float lit = (1.0 - smoothstep(0.985, 1.0, e));
  // As the ground under it breaks (and it does break: it is cracked, driven down in steps and stripped), the light
  // thins to let that be seen: the flat colours sink to a wash over the broken earth, and what stays bright is the
  // edge of each, a thin ring to a step.
  float thin = smoothstep(0.35, 0.95, S);
  float rim = (1.0 - smoothstep(0.0, 0.03, abs(e - 0.97)));
  rim += (1.0 - smoothstep(0.0, 0.022, abs(e - ro))) * step(0.001, ro) + (1.0 - smoothstep(0.0, 0.022, abs(e - ry))) * step(0.001, ry) + (1.0 - smoothstep(0.0, 0.022, abs(e - rc))) * step(0.001, rc);
  return c * lit * (mix(1.0, 0.16, thin) + min(rim, 1.0) * thin * 0.9) * uWell.w;
}
vec3 sealLight(vec2 xz) { vec3 c = wellLight(xz) + uSealCol * sealOf(xz, uSeal, uSealSides); for (int i = 0; i < 6; i++) c += uRingCol[i] * sealOf(xz, uRing[i], uRingSides[i]); return c; }
// the meadow's colour at a place: at the foot of its grass, and at the tips
void meadow(vec2 xz, out vec3 root, out vec3 tip) {
  float a = aNoise(xz * 0.03 + 3.0) * 0.65 + aNoise(xz * 0.09 + 31.0) * 0.35, lush = aNoise(xz * 0.07 + 17.0), dry = aNoise(xz * 0.016 + 40.0);
  tip = mix(uG1, uG2, smoothstep(0.3, 0.72, a));
  tip = mix(tip, uG3, smoothstep(0.6, 0.86, dry) * 0.45);
  tip = mix(tip, uG4, smoothstep(0.58, 0.9, lush) * 0.6);
  root = tip * vec3(0.2, 0.42, 0.5);
}
`;

// The cells a surface is cut into (for cracks in bark, facets of rock): how far to the nearest wall, three numbers
// that are the cell's own, and where its middle is.
export const CELLS = /* glsl */ `
vec3 cHash3(vec3 p) { p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6))); return fract(sin(p) * 43758.5453); }
void cells3(vec3 p, out float edge, out vec3 id, out vec3 centre) {
  vec3 n = floor(p), f = fract(p), mg = vec3(0.0), mr = vec3(0.0); float md = 8.0;
  for (int k = -1; k <= 1; k++) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec3 g = vec3(float(i), float(j), float(k)), r = g + cHash3(n + g) - f; float d = dot(r, r);
    if (d < md) { md = d; mr = r; mg = g; }
  }
  md = 8.0;
  for (int k = -1; k <= 1; k++) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec3 g = mg + vec3(float(i), float(j), float(k)), r = g + cHash3(n + g) - f, dr = r - mr;
    if (dot(dr, dr) > 1e-5) md = min(md, dot(0.5 * (mr + r), normalize(dr)));
  }
  edge = md; id = cHash3(n + mg + 17.0); centre = mr;
}
`;

/** A MeshLambertMaterial used only for what three.js knows how to do (shadows, and being drawn into them): in its
 *  fragment shader, outgoingLight.g is how much sun reaches the place, 0 to 1. The painting is ours. */
export function shadowed(air, { side = THREE.FrontSide, vertexPars = '', vertex = '', fragmentPars = '', fragment = '', key, vertexColors = false, alphaToCoverage = false }) {
  const m = new THREE.MeshLambertMaterial({ side, vertexColors: false, alphaToCoverage });
  m.onBeforeCompile = (s) => {
    air.share(s);
    s.vertexShader = AIR + GROUND + vertexPars + '\n' + s.vertexShader.replace('#include <begin_vertex>', vertex);
    s.fragmentShader = AIR + GROUND + fragmentPars + '\n' + s.fragmentShader
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  normal = directionalLights[0].direction;')
      .replace('#include <opaque_fragment>', fragment);
  };
  m.customProgramCacheKey = () => key;
  return m;
}
