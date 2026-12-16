// The night wizard's moon: a real one. A black globe with craters, seas and rays, lit along one limb.
//
// Its ground is worked out once, on the graphics card, into the six faces of a cube (how high each place is, how
// light its dust, where its seas lie): craters of five sizes, the big ones with a peak at their middle, a raised
// rim round each, fewer and shallower in the seas. A globe drawn with it reads its ground from that, so a moon
// costs three look-ups a pixel however near it is, and any number of them share the one ground.
import * as THREE from 'three';

const BAKE = /* glsl */ `
precision highp float;
varying vec3 vDir;
vec3 h3(vec3 p) { p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6))); return fract(sin(p) * 43758.5453123); }
float n3(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float a = h3(i).x, b = h3(i + vec3(1, 0, 0)).x, c = h3(i + vec3(0, 1, 0)).x, d = h3(i + vec3(1, 1, 0)).x, e = h3(i + vec3(0, 0, 1)).x, g = h3(i + vec3(1, 0, 1)).x, k = h3(i + vec3(0, 1, 1)).x, l = h3(i + vec3(1, 1, 1)).x;
  return mix(mix(mix(a, b, f.x), mix(c, d, f.x), f.y), mix(mix(e, g, f.x), mix(k, l, f.x), f.y), f.z);
}
float fbm(vec3 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * n3(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
// (one size of crater, the globe's skin cut into cells that many across: x is how high the ground is for them, y how
// much lighter the dust is, thrown out of the young ones in rays)
vec2 craters(vec3 d, float s, float seed, float many, float deep) {
  vec3 p = d * s, c = floor(p); float h = 0.0, light = 0.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 g = c + vec3(float(x), float(y), float(z)), r = h3(g * 1.31 + seed), q = h3(g * 0.77 + seed * 3.1);
    if (q.x > many) continue;
    vec3 o = g + 0.5 + (r - 0.5) * 0.7;
    // (only those whose middle lies in the skin itself: one layer of them, each whole)
    if (abs(length(o) - s) > 0.5) continue;
    vec3 oc = normalize(o) * s;
    float rad = 0.16 + 0.3 * q.y * q.y, t = length(p - oc) / rad;
    if (t > 2.6) continue;
    float bowl = t < 1.0 ? (t * t - 1.0) : 0.0;
    float rim = exp(-pow((t - 1.0) / 0.17, 2.0)) * 0.34;
    // (the big ones: a flat floor, and a peak at its middle)
    float flat_ = smoothstep(0.34, 0.5, rad); bowl = mix(bowl, max(bowl, -0.52), flat_);
    float peak = exp(-t * t * 26.0) * 0.3 * flat_;
    h += (bowl * deep + rim + peak) * rad;
    // (a young one: its floor and what it threw out are lighter, in streaks away from it)
    float young = step(0.82, q.z);
    vec3 away = normalize(p - oc + 1e-4);
    float streak = n3(away * 7.0 + g) * n3(away * 19.0 + g * 2.0);
    light += young * (smoothstep(1.05, 0.0, t) * 0.5 + smoothstep(2.6, 1.0, t) * smoothstep(0.22, 0.5, streak) * 0.9);
  }
  return vec2(h / s, light);
}
void main() {
  vec3 d = normalize(vDir);
  // (the seas: low, dark and smooth, where few craters have been since)
  float sea = smoothstep(0.5, 0.6, fbm(d * 1.55 + 3.7));
  vec2 a = craters(d, 2.4, 1.0, 0.55, 0.75), b = craters(d, 4.6, 7.0, 0.6, 0.85), c = craters(d, 9.0, 13.0, 0.62, 0.95), e = craters(d, 18.0, 29.0, 0.6, 1.0), f = craters(d, 37.0, 41.0, 0.55, 1.0);
  float keep = 1.0 - 0.72 * sea;
  float h = a.x * (1.0 - 0.4 * sea) + b.x * keep + c.x * keep + e.x * keep + f.x * keep;
  h += (fbm(d * 5.0) - 0.5) * 0.02 * (1.0 - 0.6 * sea) + (fbm(d * 23.0) - 0.5) * 0.004 - sea * 0.012;
  float light = a.y * 0.6 + b.y + c.y * 0.8 + e.y * 0.5;
  float dust = mix(0.6, 0.2, sea) + (fbm(d * 9.0) - 0.5) * 0.22 + light * 0.3;
  gl_FragColor = vec4(h, clamp(dust, 0.0, 1.0), sea, 1.0);
}`;

const GLOBE = /* glsl */ `
uniform samplerCube tMoon; uniform mat3 uRot; uniform vec3 uKeyDir; uniform vec3 uKeyCol; uniform vec3 uFillDir; uniform vec3 uFillCol; uniform vec3 uRimCol; uniform vec2 uTone; uniform float uOn; uniform float uBump; uniform float uDim; uniform vec4 uCut; uniform vec4 uCut2; uniform vec4 uCut3; uniform float uCutN; uniform vec4 uCutC; uniform float uPale; uniform float uHeart; uniform float uEyed; uniform float uBleed; uniform vec3 uBleedAt; uniform vec3 uPaleCol;
varying vec3 vObj; varying vec3 vWorld;
vec3 ground(vec3 d) { return textureCube(tMoon, vec3(-d.x, d.y, d.z)).rgb; }
void main() {
  // (cut in two: this is the half on one side of a plane. Where the cut went through it its inside is seen, drawn
  // on the plane itself: black crust, a dark red body in layers, and a heart still hot)
  if (uCutC.w > 0.0) {
    if (dot(vWorld, uCut.xyz) - uCut.w < 0.0) discard;
    // (cut again, and again: kept to its side of each; the face that is seen is the one the eye's line comes in through last)
    if (uCutN > 1.5 && dot(vWorld, uCut2.xyz) - uCut2.w < 0.0) discard;
    if (uCutN > 2.5 && dot(vWorld, uCut3.xyz) - uCut3.w < 0.0) discard;
    if (!gl_FrontFacing) {
      vec3 rd = normalize(vWorld - cameraPosition);
      float den = dot(rd, uCut.xyz), t = (uCut.w - dot(cameraPosition, uCut.xyz)) / (abs(den) < 1e-4 ? 1e-4 : den);
      if (uCutN > 1.5) { float best = den > 0.0 ? t : -1e9;
        float d2 = dot(rd, uCut2.xyz), t2 = (uCut2.w - dot(cameraPosition, uCut2.xyz)) / (abs(d2) < 1e-4 ? 1e-4 : d2); if (d2 > 0.0) best = max(best, t2);
        if (uCutN > 2.5) { float d3 = dot(rd, uCut3.xyz), t3 = (uCut3.w - dot(cameraPosition, uCut3.xyz)) / (abs(d3) < 1e-4 ? 1e-4 : d3); if (d3 > 0.0) best = max(best, t3); }
        if (best > -1e8) t = best; }
      vec3 p = cameraPosition + rd * t; float r = clamp(length(p - uCutC.xyz) / uCutC.w, 0.0, 1.0);
      float core = 1.0 - smoothstep(0.0, 0.6, r), crust = smoothstep(0.84, 0.9, r), layer = 0.5 + 0.5 * sin(r * 15.0 + textureCube(tMoon, normalize(p - uCutC.xyz)).g * 9.0);
      vec3 inside = mix(vec3(0.07, 0.006, 0.005), vec3(3.4, 0.55, 0.14), core * core) + vec3(1.4, 0.1, 0.04) * layer * 0.09 * (1.0 - core);
      // (cut by you, it bleeds (blendi, 2026-12-09: "The inside of the moon is a glowing red heart, not grey rock"): the whole of its inside is alight, in its layers, round a heart white with heat)
      inside += (vec3(1.9, 0.045, 0.015) * (0.25 + 0.75 * layer * layer) * (1.0 - smoothstep(0.5, 0.86, r)) + vec3(1.5, 0.06, 0.02) * exp(-r * r * 3.5) + vec3(5.5, 1.5, 0.5) * exp(-r * r * 26.0)) * uHeart;
      gl_FragColor = vec4(mix(inside, vec3(0.012, 0.008, 0.008) + vec3(0.9, 0.05, 0.02) * uHeart * (1.0 - smoothstep(0.84, 1.0, r)) * 0.35, crust), uOn); return;
    }
  }
  vec3 d = normalize(vObj);
  vec3 t1 = normalize(cross(d, abs(d.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0))), t2 = cross(d, t1);
  float e = 0.005; vec3 s0 = ground(d), s1 = ground(normalize(d + e * t1)), s2 = ground(normalize(d + e * t2));
  vec3 nO = normalize(d - uBump * ((s1.r - s0.r) / e * t1 + (s2.r - s0.r) / e * t2));
  vec3 n = normalize(uRot * nO), g = normalize(uRot * d), v = normalize(cameraPosition - vWorld);
  // (painted, as everything here is: the lit side in a few flat tones, each crater's far wall catching the light
  // and its near wall in shade; and the globe's own roundness turns it all to dark across the terminator)
  float k = dot(n, uKeyDir), round_ = smoothstep(-0.32, 0.3, dot(g, uKeyDir));
  // (and on its dark side the walls that face the light still catch a little of it: that is how its craters are read)
  float lit = (smoothstep(-0.04, 0.06, k) * 0.34 + smoothstep(0.2, 0.32, k) * 0.33 + smoothstep(0.5, 0.62, k) * 0.33) * mix(uDim, 1.0, round_);
  float fill = smoothstep(-0.1, 0.9, dot(n, uFillDir));
  vec3 body = mix(vec3(uTone.x), vec3(uTone.y), s0.g) * vec3(1.0, 0.94, 0.93);
  vec3 col = body * (0.06 + uFillCol * fill) + body * uKeyCol * lit;
  // (the last light along its edge)
  float edge = pow(1.0 - max(dot(g, v), 0.0), 3.2);
  col += uRimCol * edge * (0.35 + 0.65 * smoothstep(-0.5, 0.6, dot(g, uKeyDir)));
  // (the day's moon, as it stands in a blue sky: pale and thin, its dark side the sky itself. And what comes over it:
  // red from one place, running first along its low dark ground, a wet bright line at its front)
  if (uPale > 0.0) {
    float seen = smoothstep(-0.25, 0.35, dot(g, uKeyDir));
    vec3 pale = uPaleCol * (0.62 + 0.5 * s0.g) * (0.8 + 0.2 * lit);
    float pa = min(1.0, seen * (0.68 + 0.32 * s0.g) * (1.0 - 0.6 * edge));
    float f = uBleed * 3.4 - distance(g, uBleedAt) + (s0.b * 0.5 + (0.55 - s0.g) * 0.7) - 0.75;
    float red = smoothstep(0.0, 0.16, f), wet = smoothstep(0.0, 0.04, f) * (1.0 - smoothstep(0.04, 0.16, f));
    vec3 blood = col + body * uKeyCol * 0.03 + vec3(0.3, 0.006, 0.004) * (0.4 + 0.6 * s0.g);
    vec3 day = mix(pale, blood, red) + vec3(0.85, 0.03, 0.015) * wet * (0.4 + 0.6 * seen);
    // (when his eyes are open on it, its face goes dark round them; its edge still burns)
    day *= 1.0 - uEyed * 0.62 * (1.0 - edge);
    gl_FragColor = vec4(mix(col, day, uPale), uOn * mix(1.0, mix(pa, 1.0, max(red, wet)), uPale));
    return;
  }
  gl_FragColor = vec4(col, uOn);
}`;

const CORONA = /* glsl */ `
uniform float uOn; uniform float uNow; uniform vec3 uCol; uniform float uDisc; uniform float uSeed;
varying vec2 vC;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main() {
  // (the disc is uDisc of the way out; past it, the light that the globe hides: a thin hot line at the limb, long
  // uneven streamers beyond it, slowly turning)
  float d = length(vC) / uDisc, a = atan(vC.y, vC.x), out_ = max(d - 1.0, 0.0);
  float streams = n(vec2(a * 2.2 + uSeed, uNow * 0.11)) * 0.6 + n(vec2(a * 6.0 - uSeed, uNow * 0.23 + 4.0)) * 0.4;
  float reach = 0.35 + 1.5 * streams * streams;
  float glow = exp(-out_ / (0.22 * reach)) * 0.55 + exp(-out_ * 22.0) * 1.6 + exp(-out_ * 2.2) * 0.12;
  float past = smoothstep(0.985, 1.0, d);
  float fade = 1.0 - smoothstep(0.82, 1.0, length(vC));
  gl_FragColor = vec4(uCol * glow * past * fade * uOn, 1.0);
}`;

// The ground, one for each renderer and size: made once, and kept (asked for again, it is not made again).
//
// Made all at once it is some one and a half million pixels of a heavy program in one frame, and its program built
// in that frame too: a stop of the page. So it can also be made a band at a time (`step`): first its program is asked
// of the card (built off the page where the card can, KHR_parallel_shader_compile), then, once built, one band of rows
// of one face a frame, each drawn as the cube's own camera draws that face (three.js CubeCamera.update, face for face:
// the same six cameras, the same order, the mipmaps made once, after the last), only cut to its rows (the target's
// scissor; the view is the whole face, so every pixel is what it would have been).
const ROWS = 64;
const grounds = new WeakMap();
function groundOf(renderer, size) {
  let mine = grounds.get(renderer);
  if (!mine) grounds.set(renderer, (mine = new Map()));
  if (mine.has(size)) return mine.get(size);
  const target = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  const bake = new THREE.Scene(), cam = new THREE.CubeCamera(0.1, 10, target);
  const box = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.ShaderMaterial({ side: THREE.BackSide, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: BAKE }));
  bake.add(box);
  const bands = Math.max(1, Math.ceil(size / ROWS)), all = 6 * bands, mips = target.texture.generateMipmaps;
  let next = 0, asked = false, waited = 0;
  const g = { target, done: false };
  function free() { g.done = true; box.geometry.dispose(); box.material.dispose(); }
  /** The bands from `from` up to (not with) `to`, drawn now. */
  function draw(from, to) {
    if (cam.coordinateSystem !== renderer.coordinateSystem) { cam.coordinateSystem = renderer.coordinateSystem; cam.updateCoordinateSystem(); }
    cam.updateMatrixWorld();
    const was = renderer.getRenderTarget(), wasFace = renderer.getActiveCubeFace(), wasLevel = renderer.getActiveMipmapLevel(), xr = renderer.xr.enabled;
    const reversed = renderer.isWebGLRenderer ? Boolean(renderer.state?.buffers?.depth?.getReversed?.()) : Boolean(renderer.reversedDepthBuffer);
    renderer.xr.enabled = false;
    try {
      for (let i = from; i < to; i++) {
        const face = Math.floor(i / bands), band = i % bands, y0 = Math.round((band * size) / bands), y1 = Math.round(((band + 1) * size) / bands);
        // (its mipmaps only once all six faces are whole: as the last band is drawn)
        target.texture.generateMipmaps = i === all - 1 ? mips : false;
        target.scissor.set(0, y0, size, y1 - y0); target.scissorTest = bands > 1;
        renderer.setRenderTarget(target, face, 0);
        if (reversed && renderer.autoClear === false) renderer.clearDepth();
        renderer.render(bake, cam.children[face]);
      }
    } finally {
      target.scissor.set(0, 0, size, size); target.scissorTest = false; target.texture.generateMipmaps = mips;
      renderer.setRenderTarget(was, wasFace, wasLevel); renderer.xr.enabled = xr;
    }
    next = to;
    if (next >= all) { target.texture.needsPMREMUpdate = true; free(); }
  }
  g.step = () => {
    if (g.done) return false;
    if (!asked) {
      asked = true;
      // (its program asked for now, drawn nothing: built off the page where the card can. Asked for as it will be drawn,
      // into the cube: three.js builds a thing drawn onto a sheet of its own otherwise than for the screen (untoned,
      // linear), and a program asked for the screen was built again at the first band, a second and more with the page held)
      if (renderer.compile) {
        const was = renderer.getRenderTarget(), wasFace = renderer.getActiveCubeFace(), wasLevel = renderer.getActiveMipmapLevel();
        try { renderer.setRenderTarget(target, 0, 0); renderer.compile(bake, cam.children[0]); } catch (e) { /* (drawn, it is built then) */ } finally { renderer.setRenderTarget(was, wasFace, wasLevel); }
      }
      return true;
    }
    const program = renderer.properties?.get(box.material)?.currentProgram;
    // (not built yet: waited for, a while; past that it is drawn anyway, and built as it is)
    if (program && !program.isReady() && waited++ < 240) return false;
    draw(next, next + 1);
    return true;
  };
  g.finish = () => { if (!g.done) draw(next, all); };
  mine.set(size, g);
  return g;
}

/**
 * The moon's ground, made once for a renderer, and the things drawn with it: `globe()`, a moon to place, turn and
 * light (its `userData.u` are its uniforms: uKeyDir and uKeyCol, the light on it and its colour; uFillDir and
 * uFillCol, the little light on its dark side; uRimCol, the light along its edge; uTone, how dark its darkest and
 * lightest dust are; uOn), and `corona()`, the light round a globe that hides it, to face the eye (its plane is
 * 1/uDisc as wide as the globe).
 */
export function makeMoons(renderer, size = 512, { progressive = false } = {}) {
  const ground = groundOf(renderer, size);
  // (asked for at once, as Boss Mode asks for it under its loading cover: whatever of it is not made yet is made now)
  if (!progressive) ground.finish();
  const target = ground.target;
  const geo = new THREE.SphereGeometry(1, 64, 40), plane = new THREE.PlaneGeometry(2, 2);
  return {
    target,
    /** Its ground made whole yet (always, unless `progressive` and not all of it is done). */
    get baked() { return ground.done; },
    /**
     * `progressive`: one more band of its ground made (some 64 rows of one face of the cube; the first, its program
     * asked of the card). Says whether the card was given anything this time: false when all is made, or while its
     * program is still being built off the page (then the caller can spend the frame on something else).
     */
    bakeStep() { return ground.step(); },
    /** Whatever of its ground is not made yet, made now (before a moon of it is first seen). */
    bakeAll() { ground.finish(); },
    globe({ sky = false, cut = false } = {}) {
      const u = { tMoon: { value: target.texture }, uRot: { value: new THREE.Matrix3() }, uKeyDir: { value: new THREE.Vector3(0.5, 0.6, 0.6).normalize() }, uKeyCol: { value: new THREE.Vector3(9, 1.0, 0.7) },
        uFillDir: { value: new THREE.Vector3(0, 1, 0) }, uFillCol: { value: new THREE.Vector3(0.3, 0.27, 0.28) }, uRimCol: { value: new THREE.Vector3(0.5, 0.04, 0.03) }, uTone: { value: new THREE.Vector2(0.006, 0.07) }, uOn: { value: 1 }, uBump: { value: 2.3 }, uDim: { value: 0.3 }, uCut: { value: new THREE.Vector4(0, 1, 0, 0) }, uCut2: { value: new THREE.Vector4(0, 1, 0, 0) }, uCut3: { value: new THREE.Vector4(0, 1, 0, 0) }, uCutN: { value: 1 }, uCutC: { value: new THREE.Vector4(0, 0, 0, 0) }, uPale: { value: 0 }, uEyed: { value: 0 }, uHeart: { value: 0 }, uBleed: { value: 0 }, uBleedAt: { value: new THREE.Vector3(0, 0, 1) }, uPaleCol: { value: new THREE.Vector3(0.9, 0.94, 1.0) } };
      const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, transparent: sky, depthWrite: !sky, side: cut ? THREE.DoubleSide : THREE.FrontSide,
        vertexShader: 'varying vec3 vObj; varying vec3 vWorld; void main() { vObj = position; vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: GLOBE }));
      m.frustumCulled = false; m.userData.u = u;
      m.onBeforeRender = () => { u.uRot.value.setFromMatrix4(m.matrixWorld); };
      return m;
    },
    corona(disc = 0.3) {
      const u = { uOn: { value: 1 }, uNow: { value: 0 }, uCol: { value: new THREE.Vector3(2.6, 0.2, 0.1) }, uDisc: { value: disc }, uSeed: { value: Math.random() * 40 } };
      const m = new THREE.Mesh(plane, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: 'varying vec2 vC; void main() { vC = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: CORONA }));
      m.frustumCulled = false; m.userData.u = u; m.userData.disc = disc;
      return m;
    },
  };
}
