// The night wizard: a rival of your own size whose magic is the night's (?sandbox&versus&night; versus.js `ext`).
//
// He has the fight's own spells, as its rival has (the Cleave, the ward, the Constellation, Earth, the flying slash),
// and in place of its two great ones he has four of his own, each the night's twin of one of yours:
//
//   - the moon, of your sun: made over his staff, raised, grown, and thrown. Where it lands it bursts cold.
//     If your sun is up when his moon is, the moon goes to it instead: an eclipse. For a breath the day is gone and
//     a ring of fire stands in the sky; then both are spent, and whoever had gathered the less is thrown down.
//   - the collapse, of your Explosion: a hole in the day (the game's own, hole.js) opened over you. It draws you in
//     while he holds it, and what it took is thrown out as it shuts. Your Explosion gathered by it is swallowed, and
//     chokes it: both come to nothing.
//   - black lightning, of the Spear: a mark on the ground where you stand, that follows you a little and then
//     holds; and the sky comes down it. A spear of yours planted near draws it off, as a rod does.
//   - dark flicks, of Vermilion: small unlit things thrown one after another, each of which takes a little and
//     breaks whatever you were gathering.
//
// The sky keeps the score: it goes to night as he gains on you and back to day as you gain on him. At half his life
// it is midnight whatever the score (his second part: everything of his comes quicker, and in more).
// He is given nothing a player could not be given: each of his four is gathered, seen coming, and can be broken.
import * as THREE from 'three';
import { paintPixels, paintLight } from './night-paint.js';
import { makeSun } from './zenith.js';
import { SUN } from './air.js';
import { makeMoons } from './moon.js';

export const NIGHT = {
  name: 'Night Wizard',
  // the sky: how far to night with the lives level, how much more for each life's worth he leads by, the most it goes
  // in the first part, and the least and most at midnight; how fast it turns (a second)
  sky: { level: 0.3, lead: 0.75, most: 0.8, mid: [0.72, 0.92], turns: 0.5 },
  // the moon: how long it is made over his staff and raised (s), how long more to be full, how big it is then (m);
  // what it takes at its middle, new to full, and at its edge that much of it; how wide it reaches; how hard it throws
  moon: { form: 0.6, rise: 0.9, full: 3.4, size: [1.0, 2.9], damage: [18, 58], edge: 0.3, wide: [5, 11], throw: 12, every: 9, speed: [16, 60] },
  // the eclipse: how long their sun hangs before his moon goes to it, how long the moon takes to cross the sun, how
  // long the ring stands and how big it is at the least (m), and what the one who had the
  // less takes: so much, and so much more by how much less; nearer than `level` it is no one's, and both take `both`
  eclipse: { waits: 2.6, cross: 0.7, stands: 1.5, size: 2.6, damage: [14, 40], level: 0.12, both: 6, throw: 10 },
  // the collapse: how long he holds it open, how far it draws from (m) and how hard at its middle (m/s); how wide its
  // throwing out reaches, what it takes at its middle and edge, how hard it throws
  collapse: { holds: [2.2, 3.4], from: 17, draws: 8.5, wide: 10, damage: [46, 16], throw: 13, every: 11, near: 12 },
  // black lightning: how long its mark is on the ground before the sky comes down it, and for how much of that it
  // follows; how wide it strikes, what it takes at its middle and edge; how far a planted spear draws it from
  bolt: { tell: 1.0, follows: 0.62, wide: 3.2, damage: [34, 12], throw: 8, every: 5.5, rod: 45 },
  // your Spear, in his fight: what the sky's answer takes at its middle, small to great, at its edge that much of
  // it, how hard it throws
  spear: { damage: [14, 52], edge: 0.3, throw: 11 },
  // dark flicks: how many, how long between, how fast they fly, what each takes
  flick: { n: 5, between: 0.14, speed: 34, damage: 5, near: 0.62, every: 4.5 },
  // midnight: at how much of his life; how much quicker everything of his comes round; how many flicks then, and marks
  mid: { at: 0.5, quicker: 0.6, flicks: 8, marks: 3 },
};

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, smooth = (x) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
const R = Math.random, rnd = (a = 1) => (R() - 0.5) * 2 * a, between = (a, b) => a + (b - a) * R();
// (his colours: the red of a coal, the red of blood, and black)
const EMBER = [2.3, 0.34, 0.1], BLOOD = [1.7, 0.07, 0.05], DARK = [0.04, 0.008, 0.01];

const PAINT_LIGHT = paintLight();

/** The figure's paint, as the night has it: his robes near black, his skin and beard the moon's pale, his marks lit. */
export function nightPaint(map) {
  const im = map.image, w = im.width, h = im.height, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, w, h);
  const px = g.getImageData(0, 0, w, h);
  paintPixels(px.data, PAINT_LIGHT);
  g.putImageData(px, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.flipY = map.flipY; tex.colorSpace = map.colorSpace; tex.wrapS = map.wrapS; tex.wrapT = map.wrapT; tex.channel = map.channel; tex.needsUpdate = true;
  return tex;
}

// The same paint, made off the page (in the meadow, where his seal is taken up in the middle of play): his picture
// fetched, read and painted in a worker of its own (night-paint-worker.js), and given back as a picture the card copies
// as it is. Made here it was a fifth of a second with the page held: the picture decoded and read back (getImageData)
// and four million pixels gone through. Each picture once, however many of his materials wear it.
let painter = null, painterN = 0;
const painted = new WeakMap(), waiting = new Map();
function painterOf() {
  if (painter) return painter;
  painter = new Worker(new URL('./night-paint-worker.js', import.meta.url), { type: 'module' });
  painter.onmessage = (e) => { const w = waiting.get(e.data.id); waiting.delete(e.data.id); if (w) (e.data.err ? w.no(new Error(e.data.err)) : w.yes(e.data.done)); };
  painter.onerror = (e) => { for (const w of waiting.values()) w.no(new Error(e.message || 'night painter')); waiting.clear(); };
  return painter;
}
/**
 * `nightPaint`, off the page: resolves to the painted picture (or, where there are no workers, or the picture is not
 * one read from a file, to `nightPaint`'s). The card is given it as it comes (`renderer.initTexture`). Until then the
 * picture it paints is worn only hidden, and is not to be sent to the card for itself (`userData.unseen`).
 */
export function nightPaintLater(map, renderer = null) {
  if (painted.has(map)) return painted.get(map);
  const im = map.image, url = typeof im?.src === 'string' && im.src ? im.src : null;
  if (url) map.userData.unseen = true;
  const p = (async () => {
    if (!url || typeof Worker !== 'function' || typeof OffscreenCanvas !== 'function' || typeof createImageBitmap !== 'function') return nightPaint(map);
    const id = ++painterN;
    const done = await new Promise((yes, no) => { waiting.set(id, { yes, no }); painterOf().postMessage({ id, url, flip: Boolean(map.flipY) }); });
    const tex = new THREE.Texture(done);
    tex.flipY = false; tex.colorSpace = map.colorSpace; tex.wrapS = map.wrapS; tex.wrapT = map.wrapT; tex.channel = map.channel; tex.needsUpdate = true;
    try { renderer?.initTexture?.(tex); } catch (e) { /* (copied as it is first drawn) */ }
    return tex;
  })().catch((e) => { console.warn('night paint (off the page)', e); delete map.userData.unseen; return nightPaint(map); });
  painted.set(map, p);
  return p;
}

/** A strip of lightning: a ragged way from the sky to a place, with forks, drawn as flat pieces that face the eye. Twice: a wide glow, and a black heart. */
export function makeBolt(scene) {
  const MOST = 260;
  const mk = (blending, frag, order) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MOST * 12), 3)); geo.setAttribute('aU', new THREE.BufferAttribute(new Float32Array(MOST * 4), 1));
    const idx = []; for (let i = 0; i < MOST; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    geo.setIndex(idx); geo.setDrawRange(0, 0);
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending, side: THREE.DoubleSide, uniforms: { uOn: { value: 0 }, uCol: { value: new THREE.Vector3(...BLOOD) } },
      vertexShader: 'attribute float aU; varying float vU; void main() { vU = aU; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uOn; uniform vec3 uCol; varying float vU; void main() { ${frag} }` }));
    m.frustumCulled = false; m.visible = false; m.renderOrder = order; scene.add(m);
    return m;
  };
  const glow = mk(THREE.AdditiveBlending, 'float a = pow(max(0.0, 1.0 - abs(vU)), 2.2); gl_FragColor = vec4(uCol * a * uOn * 2.2, 1.0);', 30);
  const heart = mk(THREE.NormalBlending, 'float a = 1.0 - smoothstep(0.35, 1.0, abs(vU)); gl_FragColor = vec4(0.004, 0.0, 0.012, a * min(1.0, uOn * 1.6));', 31);
  // (the instant it lands it is white-hot down its middle, before the black takes it: that is what makes it a stroke
  // and not a ribbon)
  const hot = mk(THREE.AdditiveBlending, 'float a = pow(max(0.0, 1.0 - abs(vU)), 2.6); gl_FragColor = vec4(vec3(4.2, 1.9, 1.5) * a * uOn, 1.0);', 32);
  // (where it lands: the ground flashes, cracks open burning from the place and cool to black, a ring runs out, and
  // a dome of red stands a moment over it)
  const scar = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.NormalBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    uniforms: { uT: { value: 0 }, uSeed: { value: 0 }, uCol: { value: new THREE.Vector3(...BLOOD) } },
    vertexShader: 'varying vec2 vP; void main() { vP = (uv - 0.5) * 2.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `uniform float uT; uniform float uSeed; uniform vec3 uCol; varying vec2 vP;
      float h(float p) { return fract(sin(p * 127.1 + uSeed * 17.3) * 43758.5453); }
      void main() {
        float r = length(vP), a = atan(vP.y, vP.x); if (r > 1.0) discard;
        // (the cracks: a dozen ragged ways out from the middle, each its own length, some forking)
        float N = 13.0, c = a / 6.2832 * N, i = floor(c + 0.5), len = 0.3 + 0.7 * h(i), bend = (h(i + 40.0) - 0.5) * 1.3;
        float off = (c - i) / N * 6.2832 + bend * (r - 0.2) * r + 0.05 * sin(r * 34.0 + i * 5.0) + 0.03 * sin(r * 71.0 + i);
        float w = 0.016 * (1.0 - r / len) + 0.003, crack = (1.0 - smoothstep(w * 0.4, w, abs(off) * r)) * step(r, len) * step(0.02, r);
        float fk = (c - i) / N * 6.2832 - (0.25 + 0.2 * h(i + 9.0)) * (r - len * 0.45) * sign(h(i + 3.0) - 0.5), fork = (1.0 - smoothstep(0.003, 0.009, abs(fk) * r)) * step(len * 0.45, r) * step(r, len * 0.8) * step(0.5, h(i + 70.0));
        crack = max(crack, fork);
        float reach = smoothstep(0.0, 0.12, uT), grown = step(r, reach * 1.2);
        float glowT = exp(-uT * 1.9), heat = crack * grown * glowT;
        float ring = (1.0 - smoothstep(0.0, 0.05, abs(r - (1.0 - exp(-uT * 7.0)) * 0.96))) * exp(-uT * 5.0);
        float flash = exp(-r * r * 9.0) * exp(-uT * 9.0);
        float burnt = (crack * grown * 0.85 + exp(-r * r * 22.0) * 0.7) * (1.0 - smoothstep(2.6, 4.4, uT));
        vec3 col = uCol * (heat * 2.6 + ring * 1.7 + flash * 3.0) + vec3(2.6, 1.2, 0.9) * (heat * exp(-uT * 5.0) + flash * 0.8);
        float al = max(burnt, min(1.0, heat * 1.4 + ring + flash)); if (al < 0.01) discard;
        gl_FragColor = vec4(col, al); }` }));
  scar.frustumCulled = false; scar.visible = false; scar.renderOrder = 6; scene.add(scar);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uOn: { value: 0 }, uCol: { value: new THREE.Vector3(...BLOOD) } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying float vH; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); vH = position.y; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform float uOn; uniform vec3 uCol; varying vec3 vN; varying vec3 vV; varying float vH; void main() { float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.4); gl_FragColor = vec4(uCol * (f * 2.4 + 0.12) * uOn * (0.35 + 0.65 * smoothstep(0.0, 0.25, vH)), 1.0); }' }));
  dome.frustumCulled = false; dome.visible = false; dome.renderOrder = 29; scene.add(dome);
  // (each way is a strip: its two edges are set out at every point of it, across the way it runs there as the eye sees it)
  const ways = [], side = V(), along = V(), eyeTo = V();
  function way(from, to, jag, n, wide) {
    const pts = [from.clone()], sway = [rnd(1), rnd(1), R() * 6.283, R() * 6.283];
    for (let i = 1; i < n; i++) {
      const t = i / n, p = V().lerpVectors(from, to, t), k = Math.sin(t * Math.PI) ** 0.5;
      // (a slow wander from side to side, and on it a sharp one at every joint)
      p.x += (Math.sin(t * 7 + sway[2]) * sway[0] * 1.6 + rnd(0.55)) * jag * k; p.z += (Math.sin(t * 6 + sway[3]) * sway[1] * 1.6 + rnd(0.55)) * jag * k; p.y += rnd(jag * 0.25) * k;
      pts.push(p);
    }
    pts.push(to.clone()); ways.push({ pts, wide });
    return pts;
  }
  function lay(mesh, wide, eye, least) {
    const pos = mesh.geometry.attributes.position.array, u = mesh.geometry.attributes.aU.array;
    let q = 0;
    for (const w of ways) {
      const P = w.pts, n = P.length;
      for (let i = 0; i < n - 1 && q < MOST; i++, q++) {
        const o = q * 12;
        for (let e = 0; e < 2; e++) {
          const j = i + e, a = P[Math.max(0, j - 1)], b = P[Math.min(n - 1, j + 1)], c = P[j];
          // (thinner toward where a fork ends)
          const thin = w.wide < 1 ? 1 - 0.55 * (j / (n - 1)) : 1;
          // (and never thinner than the eye can hold at that distance: a fork far off is a line, not a row of dots)
          side.copy(along.copy(b).sub(a)).cross(eyeTo.copy(eye).sub(c)).normalize().multiplyScalar(Math.max(wide * w.wide * thin, least * eye.distanceTo(c)));
          const l = e ? 9 : 0, r = e ? 6 : 3;
          pos[o + l] = c.x - side.x; pos[o + l + 1] = c.y - side.y; pos[o + l + 2] = c.z - side.z; pos[o + r] = c.x + side.x; pos[o + r + 1] = c.y + side.y; pos[o + r + 2] = c.z + side.z;
        }
        u[q * 4] = -1; u[q * 4 + 1] = 1; u[q * 4 + 2] = 1; u[q * 4 + 3] = -1;
      }
    }
    mesh.geometry.attributes.position.needsUpdate = true; mesh.geometry.attributes.aU.needsUpdate = true; mesh.geometry.setDrawRange(0, q * 6);
  }
  let t = -1, at = V(), again = 0;
  function strike(to, eye) {
    ways.length = 0;
    const from = V(to.x + rnd(9), to.y + 80, to.z + rnd(9)), pts = way(from, to, 3.0, 54, 1);
    // (forks all down it, and forks off the forks: a tree of it, upside down)
    for (let f = 0; f < 9; f++) { const p = pts[5 + Math.floor(R() * 44)], far = between(8, 22), q = way(p, V(p.x + rnd(far), p.y - between(5, 15), p.z + rnd(far)), 1.1, 10, 0.72);
      if (R() < 0.65) { const p2 = q[3 + Math.floor(R() * 5)], far2 = between(3, 9); way(p2, V(p2.x + rnd(far2), p2.y - between(2, 7), p2.z + rnd(far2)), 0.6, 5, 0.5); } }
    lay(glow, 0.95, eye, 0.011); lay(heart, 0.26, eye, 0.003); lay(hot, 0.14, eye, 0.002);
  }
  return {
    get on() { return t >= 0 && t < 0.7; },
    fire(to, eye, wide = 3.8) { at.copy(to); t = 0; again = 0; strike(to, eye); glow.visible = heart.visible = hot.visible = true;
      scar.visible = dome.visible = true; scar.position.set(to.x, to.y + 0.06, to.z); scar.scale.setScalar(wide * 3.4); scar.rotation.y = R() * 6.283; scar.material.uniforms.uSeed.value = R() * 50; scar.material.uniforms.uT.value = 0; dome.position.copy(to); dome.userData.wide = wide; },
    clear() { t = -1; glow.visible = heart.visible = hot.visible = scar.visible = dome.visible = false; },
    update(dt, eye) {
      if (t < 0) return;
      t += dt;
      // (it is there, gone, there again by another way, and a third time, and dies; the ground keeps the mark longer)
      if (again === 0 && t > 0.11) { again = 1; strike(at, eye); } else if (again === 1 && t > 0.27) { again = 2; strike(at, eye); }
      const k = t < 0.07 ? 1 : t < 0.11 ? 0.12 : t < 0.2 ? 1 : t < 0.27 ? 0.18 : t < 0.34 ? 0.85 : Math.max(0, 1 - (t - 0.34) / 0.32) ** 1.6 * 0.7;
      glow.material.uniforms.uOn.value = k; heart.material.uniforms.uOn.value = k;
      hot.material.uniforms.uOn.value = t < 0.05 ? 1 : t > 0.11 && t < 0.145 ? 0.8 : t > 0.27 && t < 0.3 ? 0.55 : 0;
      if (t > 0.7) glow.visible = heart.visible = hot.visible = false;
      scar.material.uniforms.uT.value = t;
      const dk = t / 0.24, dw = dome.userData.wide ?? 3.8; dome.visible = dk < 1; dome.scale.setScalar(dw * (0.2 + 0.75 * (1 - (1 - Math.min(1, dk)) ** 3))); dome.material.uniforms.uOn.value = 0.55 * Math.max(0, 1 - dk) ** 1.5;
      if (t > 4.5) this.clear();
    },
  };
}

export function createNight({ renderer, scene, camera, world, air, fx, hole = null, zenith = null, blast = null, smite = null, spells, walker, other, heard = null, versus }) {
  const N = NIGHT, I = versus.inner, you = versus.you, foe = versus.foe, game = versus.game, F = versus.rules, own = versus.own;
  const cue = (what, o = {}) => heard?.('night', { what, ...o });
  const tmp = V(), tmp2 = V(), eye = V();
  const sprays = (p, colour, n, speed, kind = 3, life = 0.7, size = [0.16, 0.03]) => { for (let i = 0; i < n; i++) fx.spawn({ kind, x: p.x + rnd(0.2), y: p.y + rnd(0.2), z: p.z + rnd(0.2), vx: rnd(speed), vy: rnd(speed) * 0.7 + speed * 0.25, vz: rnd(speed), life: life * (0.6 + 0.8 * R()), size, colour, grav: -1.5, drag: 1.4 }); };
  const ring = (p, colour, n, speed, kind = 3) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + rnd(0.1); fx.spawn({ kind, x: p.x + Math.cos(a) * 0.6, y: p.y + 0.3 + rnd(0.2), z: p.z + Math.sin(a) * 0.6, vx: Math.cos(a) * speed, vy: 0.6 + R(), vz: Math.sin(a) * speed, life: 0.7 + 0.5 * R(), size: [0.3, 0.05], colour, drag: 1.1 }); } };
  const groundAt = (x, z) => Math.max(world.ground(x, z), world.water ?? -1e9);
  const mid = () => state.mid;
  const state = { mid: false, midT: -1, intro: 0, says: '', sayT: 0, k: 0, white: 0, dark: 0, lean: { cleave: 0, ward: 0, zenith: 0, explosion: 0, constellation: 0, earth: 0 }, wasKey: '', wasGathers: false };
  const wait = { moon: 5, collapse: 7, bolt: 3, flick: 2 };

  // ---- how he looks: the night's paint on him, a cold light along his edges, a crescent at his back ----
  const lit = { floor: 0.15 };
  other.body.traverse((o) => {
    const own_ = o.isMesh ? o.material?.own : null;
    if (!own_ || own_.night) return;
    own_.night = true;
    try { own_.tFigure.value = nightPaint(own_.tFigure.value); } catch (e) { console.warn('night paint', e); }
    own_.uChargeCol?.value.set(2.3, 0.1, 0.05);
    let v = own_.uCharge.value;
    Object.defineProperty(own_.uCharge, 'value', { get: () => Math.max(lit.floor, v), set: (x) => { v = x; } });
  });
  const moons = makeMoons(renderer);
  // (at his back: a black disc with the last red light round it, his own small eclipse. It is drawn dark over what is
  // behind him, so his pale head stands against black wherever he is)
  const crescent = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uOn: { value: 0 }, uNow: { value: 0 } },
    vertexShader: 'varying vec2 vC; void main() { vC = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `uniform float uOn; uniform float uNow; varying vec2 vC;
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        float d = length(vC) / 0.5, a = atan(vC.y, vC.x), out_ = max(d - 1.0, 0.0);
        float disc = 1.0 - smoothstep(0.97, 1.0, d);
        float lick = n(vec2(a * 3.0, uNow * 0.5)) * 0.6 + n(vec2(a * 9.0, uNow * 0.9 + 3.0)) * 0.4;
        float glow = (exp(-out_ * 26.0) * 1.5 + exp(-out_ / (0.05 + 0.3 * lick * lick)) * 0.5) * smoothstep(0.96, 1.0, d) * (1.0 - smoothstep(0.8, 1.0, length(vC)));
        gl_FragColor = vec4(vec3(2.4, 0.2, 0.08) * glow * uOn, disc * min(1.0, uOn) * 0.94); }` }));
  crescent.frustumCulled = false; crescent.renderOrder = 6; scene.add(crescent);
  const headAt = V();

  // ---- the moon in the sky, where the day's sun was ----
  const skyMoon = moons.globe({ sky: true }), skyGlow = moons.corona(0.3);
  skyMoon.renderOrder = -5; skyGlow.renderOrder = -6; skyMoon.visible = skyGlow.visible = false; scene.add(skyMoon, skyGlow);
  skyMoon.rotation.set(0.4, 2.2, 0.15);
  skyMoon.userData.u.uKeyCol.value.set(11, 0.55, 0.3); skyMoon.userData.u.uRimCol.value.set(0.7, 0.04, 0.025); skyMoon.userData.u.uFillCol.value.set(0.12, 0.1, 0.1); skyMoon.userData.u.uDim.value = 0.42;

  // ---- his moon, and the sun it crosses in an eclipse (the game's own sun, zenith.js `makeSun`, at another colour) ----
  const M = makeSun(air), E = makeSun(air), orb = moons.globe(), orbGlow = moons.corona(0.42);
  M.cast.value.set(1.7, 0.09, 0.05, 1);
  for (const o of [M.ball, M.crown, M.halo, E.ball, E.crown, E.halo, orb, orbGlow]) { o.visible = false; o.frustumCulled = false; scene.add(o); }
  orbGlow.renderOrder = 7; orbGlow.userData.u.uCol.value.set(2.6, 0.16, 0.07);
  const keyDir = V(), toEye_ = V(), spin = { a: 0 };
  /** His moon, drawn: where, how big, how lit (0 to 1), how much of the red fire is round it. */
  function showMoon(C, Rr, on, fire = 1) {
    orb.visible = on > 0; orbGlow.visible = on > 0 && fire > 0; M.ball.visible = false; M.crown.visible = M.halo.visible = false;
    if (on <= 0) return;
    spin.a = performance.now() * 0.00012; orb.position.copy(C); orb.scale.setScalar(Rr); orb.rotation.set(0.35, spin.a, 0.12);
    // (lit from above and to one side of the eye, so that its craters are seen across the terminator)
    const u = orb.userData.u; keyDir.set(0.55, 0.62, 0).applyQuaternion(camera.quaternion).add(toEye_.copy(camera.position).sub(C).normalize().multiplyScalar(0.25)).normalize();
    u.uKeyDir.value.copy(keyDir); u.uFillDir.value.set(-0.5, 0.2, 0.84).applyQuaternion(camera.quaternion).normalize();
    orbGlow.position.copy(C); orbGlow.quaternion.copy(camera.quaternion); orbGlow.scale.setScalar(Rr / 0.42); orbGlow.userData.u.uOn.value = on * fire; orbGlow.userData.u.uNow.value = performance.now() * 0.001;
  }
  const moon = { phase: 'idle', t: 0, R: 0, big: 0, C: V(), G: V(), from: V(), flyT: 1, seed: 0, answer: false };
  function showSun(S, C, Rr, on, seed, bare = 0) {
    S.ball.visible = S.crown.visible = S.halo.visible = on > 0;
    if (on <= 0) return;
    S.ball.position.copy(C); S.ball.scale.setScalar(Rr); S.ball.rotation.y = performance.now() * 0.0003; S.ball.material.uniforms.uOn.value = 1;
    S.crown.position.copy(C); S.crown.scale.setScalar(Rr * 3); S.crown.quaternion.copy(camera.quaternion); S.crown.material.uniforms.uOn.value = on; S.crown.material.uniforms.uSeed.value = seed; S.crown.material.uniforms.uBare.value = bare;
    S.halo.position.copy(C); S.halo.scale.setScalar(Rr * 6); S.halo.quaternion.copy(camera.quaternion); S.halo.material.uniforms.uOn.value = on * 0.6;
  }
  const moonHeld = () => moon.phase === 'form' || moon.phase === 'rise' || moon.phase === 'aloft';
  const sunUp = () => Boolean(zenith && own.sun !== 'foe' && (zenith.phase === 'form' || zenith.phase === 'rise' || zenith.phase === 'aloft'));
  const sunOut = () => Boolean(zenith && own.sun !== 'foe' && (zenith.phase === 'rise' || zenith.phase === 'aloft' || zenith.phase === 'flight'));
  function moonBegin(answer) {
    Object.assign(moon, { phase: 'form', t: 0, R: 0.15, big: 0, seed: R() * 40, answer });
    I.tip(moon.C); moon.C.y += 0.5;
    // (an answer to their sun is held only until it can go to it; else small from the ground, or raised and let grow)
    foe.plan = { kind: 'moon', night: true, answer, until: R() < 0.35 ? between(1.9, 2.6) : between(3.8, 5.2) }; foe.hold = 0;
    wait.moon = N.moon.every * (mid() ? N.mid.quicker : 1);
    I.say(`foe gathers a moon${answer ? ' (answer)' : ''}`); cue('moonForm', { p: moon.C });
    return true;
  }
  function moonThrow(at) {
    moon.G.copy(at); moon.from.copy(moon.C);
    const d = moon.from.distanceTo(moon.G);
    moon.flyT = clamp((2 * d) / (N.moon.speed[0] + N.moon.speed[1]), 0.8, 2.6); moon.phase = 'flight'; moon.t = 0;
    foe.kick = 1.7; I.say(`foe moon ${moon.big.toFixed(2)}`); cue('moonThrow', { p: moon.C, big: moon.big });
  }
  function moonOut(spray = true) {
    if (moon.phase === 'idle') return;
    if (spray) sprays(moon.C, EMBER, 40, 5);
    moon.phase = 'idle'; showMoon(moon.C, 0, 0);
  }
  function moonLand() {
    const b = moon.big, G = moon.G, wide = lerp(N.moon.wide[0], N.moon.wide[1], b), most = lerp(N.moon.damage[0], N.moon.damage[1], b);
    I.say(`foe moon lands ${b.toFixed(2)}`);
    I.wide(G, wide, most, most * N.moon.edge, 0.5, 'foe', 'moon', N.moon.throw);
    // (cold: a white burst, a ring of it over the ground, mist that lies a while)
    state.white = Math.max(state.white, 0.35 + 0.4 * b); game.shake = Math.max(game.shake, 0.5 + 0.5 * b);
    sprays(tmp.set(G.x, G.y + 1, G.z), [2.6, 0.5, 0.14], 70 + 60 * b, 9 + 6 * b, 1, 0.8, [0.07, 0.02]);
    ring(G, EMBER, 46, 9 + 8 * b);
    for (let i = 0; i < 7 + 8 * b; i++) { const a = R() * 6.283, r = Math.sqrt(R()) * wide * 0.8; fx.spawn({ kind: 2, x: G.x + Math.cos(a) * r, y: groundAt(G.x + Math.cos(a) * r, G.z + Math.sin(a) * r) + 0.4 + R(), z: G.z + Math.sin(a) * r, vx: Math.cos(a) * 1.5, vy: 0.3 + 0.5 * R(), vz: Math.sin(a) * 1.5, life: 1.2 + 1.2 * R(), size: [0.6, 1.7], colour: DARK, drag: 0.8 }); }
    cue('moonLand', { p: G, big: b });
    moonOut(false);
  }

  // ---- the eclipse ----
  const ecl = { on: false, t: 0, P: V(), Rs: 1, Rm: 1, sun: 0, moon: 0, seed: 0, from: V(), done: false };
  function eclipse() {
    const big = zenith.grown[1] ?? 0;
    Object.assign(ecl, { on: true, t: 0, Rs: Math.max(1.2, zenith.radius), Rm: 0, sun: 0.3 + 0.7 * clamp(big, 0, 1), moon: 0.3 + 0.7 * moon.big, seed: R() * 40, done: false });
    ecl.P.copy(zenith.centre); ecl.from.copy(moon.C); ecl.Rbig = Math.max(N.eclipse.size, ecl.Rs * 1.15); ecl.Rm = ecl.Rbig * 0.93;
    // (their sun is taken from them, and is this one now: it hangs where it was while the moon crosses it)
    if (zenith.phase === 'flight' || zenith.phase === 'after') zenith.clear(); else zenith.drop();
    own.sun = null; spells.broken?.(N.eclipse.cross + N.eclipse.stands);
    if (foe.plan?.kind === 'moon') { foe.hold = -1; foe.plan = null; foe.cool = Math.max(foe.cool, N.eclipse.cross + N.eclipse.stands + 0.6); }
    foe.stun = Math.max(foe.stun, N.eclipse.cross + N.eclipse.stands);
    moon.phase = 'idle'; showMoon(moon.C, 0, 0);
    state.says = 'Eclipse'; state.sayT = N.eclipse.cross + N.eclipse.stands + 0.4;
    I.say(`eclipse sun ${ecl.sun.toFixed(2)} moon ${ecl.moon.toFixed(2)}`); cue('eclipse', { p: ecl.P });
  }
  function eclipseEnds() {
    const X = N.eclipse, diff = ecl.sun - ecl.moon, P = ecl.P;
    const thrown = (w, n) => { const f = w.feet, away = V(f.x - P.x, 0, f.z - P.z); if (away.lengthSq() < 1e-3) away.set(rnd(1), 0, rnd(1)); away.normalize().multiplyScalar(X.throw); away.y = 4; I.hurt(w, n, w === you ? 'foe' : 'you', 'eclipse', away); };
    if (Math.abs(diff) < X.level) { thrown(you, X.both); thrown(foe, X.both); }
    else thrown(diff > 0 ? foe : you, lerp(X.damage[0], X.damage[1], clamp((Math.abs(diff) - X.level) / 0.6, 0, 1)));
    state.white = 1; game.shake = Math.max(game.shake, 1.1);
    sprays(P, [1.6, 1.3, 0.8], 120, 22, 1, 1.1, [0.09, 0.02]); sprays(P, EMBER, 120, 18, 3, 1.2);
    for (let i = 0; i < 64; i++) { const a = (i / 64) * 6.283, c = Math.cos(a), s = Math.sin(a), right = tmp.set(1, 0, 0).applyQuaternion(camera.quaternion), up = tmp2.set(0, 1, 0).applyQuaternion(camera.quaternion); fx.spawn({ kind: 3, x: P.x + (right.x * c + up.x * s) * ecl.Rbig, y: P.y + (right.y * c + up.y * s) * ecl.Rbig, z: P.z + (right.z * c + up.z * s) * ecl.Rs, vx: (right.x * c + up.x * s) * 26, vy: (right.y * c + up.y * s) * 26, vz: (right.z * c + up.z * s) * 26, life: 0.9, size: [0.5, 0.08], colour: i % 2 ? [1.7, 1.4, 0.8] : EMBER, drag: 1.2 }); }
    cue('eclipseBurst', { p: P });
    ecl.on = false; showSun(E, P, 0, 0, 0); E.cast.value.set(1, 1, 1, 0);
  }

  // ---- the collapse: the game's own hole in the day, his ----
  const col = { mine: false, was: 'idle', choked: false, swallow: 0 };
  function collapseBegin(at, answer) {
    const p = V(at.x, 0, at.z); p.y = groundAt(p.x, p.z);
    // (never so near himself that it would have him too)
    const dx = p.x - foe.feet.x, dz = p.z - foe.feet.z, d = Math.hypot(dx, dz) || 1, least = N.collapse.wide + 5;
    if (d < least) { p.x = foe.feet.x + (dx / d) * least; p.z = foe.feet.z + (dz / d) * least; p.y = groundAt(p.x, p.z); }
    eye.set(foe.feet.x, foe.feet.y + 1.66, foe.feet.z);
    hole.begin(p, eye); col.mine = true; col.choked = false; col.swallow = 0; col.was = 'open';
    foe.plan = { kind: 'collapse', night: true, until: between(N.collapse.holds[0], N.collapse.holds[1]) + (answer ? 0.6 : 0) }; foe.hold = 0;
    wait.collapse = N.collapse.every * (mid() ? N.mid.quicker : 1);
    I.say(`foe opens a collapse${answer ? ' (answer)' : ''}`);
    return true;
  }
  function collapseRuns(dt) {
    const ph = hole.phase;
    if (!col.mine) { col.was = ph; return; }
    if (ph === 'open' || ph === 'shut') {
      // (it draws them: the harder the nearer, never so hard that a dash will not take them out of it)
      const dx = hole.ground.x - you.feet.x, dz = hole.ground.z - you.feet.z, d = Math.hypot(dx, dz) || 1;
      if (d < N.collapse.from && !you.dead && game.phase === 'fight') { const k = (1 - d / N.collapse.from) ** 0.8 * hole.grip * (ph === 'shut' ? 1.5 : 1) * Math.min(1, d / 1.5); walker.shove((dx / d) * N.collapse.draws * k * dt, (dz / d) * N.collapse.draws * k * dt); }
      // (their Explosion gathered by it, or come down in it: swallowed. Both come to nothing.)
      if (blast && own.blast !== 'foe' && (blast.phase === 'gather' || blast.phase === 'fall') && ph === 'open' && Math.hypot(blast.centre.x - hole.ground.x, blast.centre.z - hole.ground.z) < N.collapse.near) {
        col.swallow += dt;
        if (R() < 30 * dt) { const c = blast.centre; fx.spawn({ kind: 1, x: c.x + rnd(4), y: c.y + 6 + rnd(8), z: c.z + rnd(4), vx: (hole.centre.x - c.x) * 0.8, vy: (hole.centre.y - c.y - 8) * 0.8, vz: (hole.centre.z - c.z) * 0.8, life: 0.6, size: [0.1, 0.02], colour: [1.6, 0.6, 0.3] }); }
        if (col.swallow > 0.45 || blast.phase === 'fall') {
          blast.cancel(); own.blast = null; spells.broken?.(0.4); col.choked = true; hole.release();
          state.says = 'Swallowed'; state.sayT = 1.4; I.say('collapse swallows an explosion'); cue('swallow', { p: hole.centre });
          if (foe.plan?.kind === 'collapse') { foe.hold = -1; foe.plan = null; foe.cool = Math.max(foe.cool, 1.2); foe.stun = Math.max(foe.stun, 0.6); }
        }
      } else col.swallow = 0;
    }
    if (ph === 'burst' && col.was !== 'burst') {
      if (!col.choked) { I.say('foe collapse'); I.wide(hole.ground, N.collapse.wide, N.collapse.damage[0], N.collapse.damage[1], 0.5, 'foe', 'collapse', N.collapse.throw); }
      else { state.white = Math.max(state.white, 0.5); }
    }
    if (ph === 'idle') col.mine = false;
    col.was = ph;
  }

  // ---- black lightning ----
  const bolts = [makeBolt(scene), makeBolt(scene), makeBolt(scene)], marks = [];
  const markGeo = new THREE.PlaneGeometry(2, 2); markGeo.rotateX(-Math.PI / 2);
  const markMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { uT: { value: 0 }, uOn: { value: 0 } },
    vertexShader: 'varying vec2 vC; void main() { vC = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `uniform float uT; uniform float uOn; varying vec2 vC; void main() {
      float d = length(vC), a = atan(vC.y, vC.x);
      // (a dark place on the ground that closes in on its middle, a thin lit rim, and ticks round it that count down)
      float pool = (1.0 - smoothstep(0.2, 1.0, d)) * (0.3 + 0.5 * uT), rim = (1.0 - smoothstep(0.0, 0.045, abs(d - (1.0 - 0.55 * uT)))) + 0.6 * (1.0 - smoothstep(0.0, 0.03, abs(d - 0.97)));
      float tick = step(0.5, fract(a * 12.0 / 6.2832)) * (1.0 - smoothstep(0.0, 0.06, abs(d - 0.86))) * step(fract(a / 6.2832 + 0.5), 1.0 - uT);
      vec3 lit = vec3(2.3, 0.16, 0.08) * (rim + tick) * (0.7 + 0.9 * uT);
      float al = clamp(pool * 0.8 + rim + tick, 0.0, 1.0) * uOn;
      gl_FragColor = vec4(lit, al); }` });
  const markPool = [0, 1, 2].map(() => { const m = new THREE.Mesh(markGeo, markMat()); m.frustumCulled = false; m.visible = false; m.renderOrder = 28; scene.add(m); return m; });
  function boltBegin(s) {
    const n = mid() ? N.mid.marks : 1;
    for (let i = 0; i < n; i++) {
      const mesh = markPool.find((m) => !marks.some((k) => k.mesh === m)); if (!mesh) break;
      // (the first on them; at midnight two more, along the way they are going and a little to its side)
      const sp = Math.hypot(s.vx, s.vz), ax = sp > 1 ? s.vx / sp : rnd(1), az = sp > 1 ? s.vz / sp : rnd(1);
      marks.push({ mesh, x: s.x + ax * i * 4.5 + (i ? rnd(2.5) : 0), z: s.z + az * i * 4.5 + (i ? rnd(2.5) : 0), t: -i * 0.28, off: i ? [ax * i * 4.5 + rnd(2.5), az * i * 4.5 + rnd(2.5)] : [0, 0], locked: false });
    }
    foe.plan = { kind: 'bolt', night: true, until: 0.5 }; foe.hold = 0;
    wait.bolt = N.bolt.every * (mid() ? N.mid.quicker : 1);
    I.say('foe marks black lightning'); cue('boltMark', { p: tmp.set(s.x, s.y, s.z) });
    return true;
  }
  /** A spear of theirs standing planted (smite.js): where, or null. */
  const rod = { at: V(), on: false, might: 0.5 };
  function marksRun(dt) {
    for (let i = marks.length - 1; i >= 0; i--) {
      const m = marks[i]; m.t += dt;
      if (m.t < 0) continue;
      const u = m.t / N.bolt.tell;
      if (u < N.bolt.follows && !you.dead) { const k = 1 - Math.exp(-dt * 5); m.x += (you.feet.x + m.off[0] - m.x) * k; m.z += (you.feet.z + m.off[1] - m.z) * k; }
      else if (!m.locked) {
        m.locked = true;
        // (a spear of theirs planted near: it is drawn off to it)
        if (rod.on && Math.hypot(rod.at.x - m.x, rod.at.z - m.z) < N.bolt.rod) { m.x = rod.at.x; m.z = rod.at.z; m.rod = true; }
      }
      const y = groundAt(m.x, m.z) + 0.08;
      m.mesh.visible = true; m.mesh.position.set(m.x, y, m.z); m.mesh.scale.setScalar(N.bolt.wide); m.mesh.material.uniforms.uT.value = clamp(u, 0, 1); m.mesh.material.uniforms.uOn.value = Math.min(1, m.t * 6);
      if (R() < 30 * dt * u) fx.spawn({ kind: 3, x: m.x + rnd(N.bolt.wide * 0.7), y: y + 0.2, z: m.z + rnd(N.bolt.wide * 0.7), vx: 0, vy: 2 + 4 * R(), vz: 0, life: 0.5, size: [0.12, 0.02], colour: BLOOD });
      if (u >= 1) {
        const at = V(m.x, y, m.z), b = bolts.find((x) => !x.on) ?? bolts[0];
        b.fire(at, camera.position);
        const d = Math.hypot(you.feet.x - m.x, you.feet.z - m.z), air_ = Math.max(0, you.feet.y - y - 2.5);
        // (drawn off to their spear: it harms them no more than anyone who stands by it, and he may be the one who does)
        if (m.rod) { state.says = 'Grounded'; state.sayT = 1.2; I.say('black lightning drawn to a spear'); const fd = Math.hypot(foe.feet.x - m.x, foe.feet.z - m.z); if (fd < N.bolt.wide && !foe.dead) { const away = V(foe.feet.x - m.x, 0, foe.feet.z - m.z); if (away.lengthSq() < 1e-3) away.set(rnd(1), 0, rnd(1)); away.normalize().multiplyScalar(N.bolt.throw); away.y = 4; I.hurt(foe, lerp(N.bolt.damage[0], N.bolt.damage[1], fd / N.bolt.wide), 'you', 'bolt', away); } }
        else if (d < N.bolt.wide && air_ < 6 && !you.dead) { const away = V(you.feet.x - m.x, 0, you.feet.z - m.z); if (away.lengthSq() < 1e-3) away.set(rnd(1), 0, rnd(1)); away.normalize().multiplyScalar(N.bolt.throw); away.y = 4; I.hurt(you, lerp(N.bolt.damage[0], N.bolt.damage[1], d / N.bolt.wide), 'foe', 'bolt', away); }
        I.say('foe black lightning');
        state.white = Math.max(state.white, 0.3); state.dark = Math.max(state.dark, 0.5); game.shake = Math.max(game.shake, 0.55);
        sprays(at, BLOOD, 46, 9, 1, 0.6, [0.07, 0.016]); ring(at, BLOOD, 22, 7);
        for (let q = 0; q < 10; q++) fx.spawn({ kind: 2, x: at.x + rnd(1.2), y: at.y + 0.4 + R(), z: at.z + rnd(1.2), vx: rnd(1.5), vy: 1 + 2 * R(), vz: rnd(1.5), life: 1.4 + R(), size: [0.8, 2.4], colour: DARK, drag: 0.9 });
        cue('bolt', { p: at });
        m.mesh.visible = false; marks.splice(i, 1);
      }
    }
  }

  // ---- dark flicks ----
  const flicks = [], flickGeo = new THREE.SphereGeometry(0.13, 10, 8), flickMat = new THREE.MeshBasicMaterial({ color: 0x050102 });
  const rimMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vC; void main() { vC = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vC; void main() { float d = length(vC); float a = (1.0 - smoothstep(0.3, 1.0, d)) * smoothstep(0.18, 0.34, d); gl_FragColor = vec4(vec3(2.4, 0.14, 0.07) * a * 1.4, 1.0); }' });
  const rimGeo = new THREE.PlaneGeometry(1, 1);
  const flickPool = Array.from({ length: 10 }, () => { const g = new THREE.Group(), core = new THREE.Mesh(flickGeo, flickMat), rim = new THREE.Mesh(rimGeo, rimMat); rim.scale.setScalar(0.95); g.add(core, rim); g.visible = false; g.userData.rim = rim; scene.add(g); return g; });
  function flickBegin() {
    foe.plan = { kind: 'flick', night: true, until: 9, n: 0, of: mid() ? N.mid.flicks : N.flick.n }; foe.hold = 0;
    wait.flick = N.flick.every * (mid() ? N.mid.quicker : 1);
    I.say('foe flicks'); return true;
  }
  function flickFire(s) {
    const g = flickPool.find((x) => !x.visible); if (!g) return;
    const from = I.tip(V()), lead = from.distanceTo(tmp.set(s.x, s.y + 1.1, s.z)) / N.flick.speed;
    const to = V(s.x + s.vx * lead * 0.8 + rnd(0.5), s.y + 1.1 + rnd(0.35), s.z + s.vz * lead * 0.8 + rnd(0.5));
    g.position.copy(from); g.visible = true;
    flicks.push({ g, p: from.clone(), v: to.sub(from).normalize().multiplyScalar(N.flick.speed), life: 0 });
    foe.kick = Math.max(foe.kick, 0.7); cue('flick', { p: from });
  }
  const segNear = (a, b, feet) => { let best = 1e9; for (let k = 0; k <= 5; k++) { const t = k / 5, x = lerp(a.x, b.x, t), y = lerp(a.y, b.y, t), z = lerp(a.z, b.z, t), dy = y < feet.y + 0.15 ? feet.y + 0.15 - y : y > feet.y + 1.85 ? y - feet.y - 1.85 : 0; best = Math.min(best, Math.hypot(x - feet.x, z - feet.z, dy)); } return best; };
  function flicksRun(dt) {
    for (let i = flicks.length - 1; i >= 0; i--) {
      const f = flicks[i], was = tmp.copy(f.p); f.life += dt; f.p.addScaledVector(f.v, dt);
      let dead = f.life > 2.6 || f.p.y < groundAt(f.p.x, f.p.z);
      const wd = I.wardOf('you'), cell = !dead && wd ? wd.between(was, f.p) : -1;
      if (cell >= 0) { wd.ball(wd.where(cell, tmp2), 0.45); dead = true; cue('flickWard', { p: f.p }); }
      else if (!dead && !you.dead && game.phase === 'fight' && segNear(was, f.p, you.feet) < N.flick.near) { const push = tmp2.copy(f.v).setY(0).normalize().multiplyScalar(2.5); I.hurt(you, N.flick.damage, 'foe', 'flick', push.clone()); state.dark = Math.max(state.dark, 0.35); dead = true; cue('flickHit', { p: f.p }); }
      f.g.position.copy(f.p); f.g.userData.rim.quaternion.copy(camera.quaternion);
      if (R() < 60 * dt) fx.spawn({ kind: 3, x: f.p.x, y: f.p.y, z: f.p.z, vx: rnd(0.4), vy: rnd(0.4), vz: rnd(0.4), life: 0.35, size: [0.1, 0.02], colour: BLOOD });
      if (dead) { sprays(f.p, BLOOD, 8, 3, 1, 0.3, [0.05, 0.012]); f.g.visible = false; flicks.splice(i, 1); }
    }
  }

  // ---- what they lean on ----
  function leans(dt) {
    const L = state.lean, g = Boolean(spells.gathering), key = spells.cast?.key ?? '';
    for (const k of Object.keys(L)) L[k] *= Math.exp(-dt / 22);
    if (g && (!state.wasGathers || key !== state.wasKey) && key in L) L[key] += 1;
    state.wasGathers = g; state.wasKey = key;
    const wd = I.wardOf('you'); if (wd && wd.standing > 6) L.ward = Math.max(L.ward, 1.5);
  }

  // ---- what marks him is the night's colour: the mark over him, the line he draws, his life ----
  I.mark?.material.color.setRGB(2.8, 0.2, 0.12); I.tell?.material.color.setRGB(3.2, 0.25, 0.14);
  { const st = document.createElement('style'); st.textContent = '#versus .foe .left { background: linear-gradient(#ff5a44, #5a0508); } html body #duel .life.foe { --hi: #ffb09a; --core: #f2362a; --mid: #b3121a; --deep: #5c060c; --dark: #1c0103; --hot: #ff7a5c; --side: #e02a22; }'; document.head.appendChild(st); }

  // ---- his entrance, midnight, his end ----
  const home = { x: foe.feet.x, z: foe.feet.z };
  function enter() {
    state.intro = 3.4; foe.stun = 3.6; spells.broken?.(3.2); foe.w.hang = true; foe.w.feet.y = groundAt(home.x, home.z) + 16;
    state.says = N.name; state.sayT = 3.4; cue('enter', { p: foe.feet });
  }
  function midnight() {
    state.mid = true; state.midT = 0; state.says = 'Midnight'; state.sayT = 2.4;
    foe.stun = Math.max(foe.stun, 1.3); foe.hold = -1; if (foe.plan?.night) api.lose(foe.plan); foe.plan = null;
    I.dash(0, 0, true);
    // (a ring of the night goes out from him: it harms no one, and throws whoever is near away from him)
    const dx = you.feet.x - foe.feet.x, dz = you.feet.z - foe.feet.z, d = Math.hypot(dx, dz) || 1;
    if (d < 16) { you.knock.set((dx / d) * 14 * (1 - d / 20), 0, (dz / d) * 14 * (1 - d / 20)); walker.vel.y = Math.max(walker.vel.y, 5); walker.grounded = false; }
    tmp.set(foe.feet.x, foe.feet.y + 1.2, foe.feet.z); ring(tmp, EMBER, 60, 16); ring(tmp, BLOOD, 60, 11); sprays(tmp, EMBER, 80, 10);
    state.white = Math.max(state.white, 0.45); game.shake = Math.max(game.shake, 0.8);
    for (const k of Object.keys(wait)) wait[k] = Math.min(wait[k], 1.2);
    I.say('midnight'); cue('midnight', { p: tmp });
  }

  const api = {
    name: N.name, rules: N, state, moon, ecl, marks, flicks, wait, drawn: { skyMoon, skyGlow, orb, orbGlow, crescent },
    get says() { return state.sayT > 0 ? state.says : ''; },
    /** How far the day has gone to night (0 to 1), and how white the view is with what of his has just gone off. */
    get k() { return state.k; }, get white() { return state.white; },
    /** How far the glare of the day's sun is gone (0 to 1): all of it well before the night is whole, for his moon stands where it was. */
    get sunless() { return smooth(state.k / 0.3); },
    colour(f) { if (f.draws) return null; const k = f.plan?.night ? f.plan.kind : f.plan ? '' : 'idle'; return k === 'moon' ? '#ff3a22' : k === 'collapse' ? '#c0101c' : k === 'bolt' ? '#ff2a1a' : k === 'flick' ? '#e0241a' : k === 'idle' ? '#b3121a' : null; },
    /** Whether something they are doing is to be answered at once (their sun raised and his moon ready; their Explosion gathering and his collapse ready). */
    hurry() { return state.intro <= 0 && ((sunUp() && wait.moon <= 0 && moon.phase === 'idle' && !ecl.on) || (blast && own.blast !== 'foe' && blast.phase === 'gather' && wait.collapse <= 0 && hole && !hole.busy)); },
    /** What he begins, if it is one of the night's (true: he has begun it). */
    pick(s, far, w) {
      if (state.intro > 0 || ecl.on) return true;
      if (sunUp() && wait.moon <= 0 && moon.phase === 'idle' && w.grounded) return moonBegin(true);
      if (blast && own.blast !== 'foe' && blast.phase === 'gather' && wait.collapse <= 0 && hole && !hole.busy) return collapseBegin(blast.centre, true);
      const L = state.lean, q = mid() ? 1.6 : 1, g = s.gathers;
      // (each by how ready it is and what they lean on; and often none of them: then the fight's own)
      const W = {
        moon: wait.moon <= 0 && moon.phase === 'idle' && !ecl.on && far > 12 && w.grounded && !g ? 1.1 * q * (1 + 0.4 * L.ward) : 0,
        collapse: hole && wait.collapse <= 0 && !hole.busy && far > 13 && !g ? 1.0 * q * (1 + 0.5 * L.ward + 0.3 * L.earth) : 0,
        bolt: wait.bolt <= 0 && marks.length === 0 ? 1.5 * q * (g ? 0.5 : 1) * (1 + 0.3 * L.constellation) : 0,
        flick: wait.flick <= 0 && far < 48 ? 1.5 * q * (g ? 2.6 : 1) * (1 + 0.4 * L.cleave + 0.3 * L.zenith + 0.3 * L.explosion) : 0,
        none: 3.2,
      };
      let r = R() * (W.moon + W.collapse + W.bolt + W.flick + W.none);
      if ((r -= W.moon) < 0) return moonBegin(false);
      if ((r -= W.collapse) < 0) return collapseBegin(tmp.set(s.x + s.vx * 0.5, 0, s.z + s.vz * 0.5), false);
      if ((r -= W.bolt) < 0) return boltBegin(s);
      if ((r -= W.flick) < 0) return flickBegin();
      return false;
    },
    /** What he is gathering of the night's, carried on a frame. Says true when it is let go (or lost). */
    drive(dt, s, far, inp, plan) {
      const w = foe.w;
      if (plan.kind === 'moon') {
        inp.move.x = 0; inp.move.y = 0;
        if (!moonHeld()) return true;
        // (an answer to their sun waits for it to be up, to go to it; if they have put it away, it is thrown as any other)
        if (plan.answer && !sunUp() && !sunOut()) plan.answer = false;
        if (!plan.answer && foe.hold >= plan.until) { moonThrow(tmp.set(s.x + s.vx * 0.5, groundAt(s.x, s.z), s.z + s.vz * 0.5)); foe.cool = 2.2; return true; }
        return false;
      }
      if (plan.kind === 'collapse') {
        inp.move.x *= 0.4; inp.move.y *= 0.4;
        if (!col.mine || hole.phase !== 'open') return true;
        if (hole.hold(dt) || foe.hold >= plan.until) { hole.release(); foe.kick = 1.3; foe.cool = 1.4; return true; }
        return false;
      }
      if (plan.kind === 'bolt') { inp.move.x = 0; inp.move.y = 0; w.pitch = -0.5; if (foe.hold >= plan.until) { foe.kick = 1.2; foe.cool = 0.5; return true; } return false; }
      if (plan.kind === 'flick') {
        inp.move.x *= 0.6; inp.move.y *= 0.6;
        while (plan.n < plan.of && foe.hold >= 0.18 + plan.n * N.flick.between) { flickFire(s); plan.n++; }
        if (plan.n >= plan.of) { foe.cool = 0.5; return true; }
        return false;
      }
      return true;
    },
    /** Struck while he gathered it: it is lost. */
    lose(plan) {
      if (plan.kind === 'moon') moonOut();
      if (plan.kind === 'collapse' && col.mine && hole.phase === 'open') { col.choked = true; hole.release(); }
      if (plan.kind === 'bolt') for (let i = marks.length - 1; i >= 0; i--) if (!marks[i].locked) { marks[i].mesh.visible = false; marks.splice(i, 1); }
    },
    /** One of them is down. */
    down(w) {
      if (w === foe) { tmp.set(foe.feet.x, foe.feet.y + 1.1, foe.feet.z); sprays(tmp, EMBER, 140, 7, 3, 1.6); ring(tmp, EMBER, 50, 9); state.says = 'Dawn'; state.sayT = 2.6; state.white = Math.max(state.white, 0.4); cue('dawn', { p: tmp }); }
      else { state.says = 'Nightfall'; state.sayT = 2.6; cue('nightfall', {}); }
    },
    /** Both stand again: all of his is gone, and it is not midnight. */
    again() {
      moonOut(false); if (ecl.on) { ecl.on = false; showSun(E, ecl.P, 0, 0, 0); }
      if (col.mine && hole.busy) { col.choked = true; if (hole.phase === 'open') hole.release(); }
      for (const m of marks) m.mesh.visible = false; marks.length = 0; for (const b of bolts) b.clear();
      for (const f of flicks) f.g.visible = false; flicks.length = 0;
      Object.assign(wait, { moon: 5, collapse: 7, bolt: 3, flick: 2 }); state.mid = false; state.midT = -1; rod.on = false;
      if (state.sayT > 0 && state.says !== N.name) state.sayT = 0;
    },
    /** What a spear of theirs says of itself (smite.js): planted, it is a rod for his lightning until the sky has come down it. */
    spear(o) {
      if (o?.what === 'plant') { rod.at.copy(o.p); rod.on = true; rod.might = o.might ?? 0.5; }
      else if (o?.what === 'strike') { rod.on = false; const m = clamp(o.might ?? 0.5, 0, 1), most = lerp(N.spear.damage[0], N.spear.damage[1], m); I.say(`you spear ${m.toFixed(2)}`); I.wide(o.p, 3 + 9 * m, most, most * N.spear.edge, 0.5, 'you', 'spear', N.spear.throw); }
      else if (o?.what === 'end') rod.on = false;
    },
    /** Something of theirs he would do well to be out from under: a spear planted, until the sky has come down it. */
    danger() { return rod.on ? { c: rod.at, r: 3 + 9 * (rod.might ?? 0.5) + 2 } : null; },
    /** For a check: his next is this ('moon', 'collapse', 'bolt', 'flick'), wherever they are; or midnight now. */
    force(k, s = { x: you.feet.x, y: you.feet.y, z: you.feet.z, vx: 0, vz: 0 }) { if (foe.hold >= 0) return false; if (k === 'moon') return moonBegin(false); if (k === 'answer') return moonBegin(true); if (k === 'collapse') return collapseBegin(tmp.set(s.x, 0, s.z), false); if (k === 'bolt') return boltBegin(s); if (k === 'flick') return flickBegin(); if (k === 'midnight') { midnight(); return true; } if (k === 'enter') { enter(); return true; } return false; },

    update(dt, realDt) {
      const w = foe.w, fighting = game.phase === 'fight' && !foe.dead && !you.dead;
      state.sayT = Math.max(0, state.sayT - realDt); state.white = Math.max(0, state.white - realDt * 1.8); state.dark = Math.max(0, state.dark - realDt * 1.6);
      for (const k of Object.keys(wait)) wait[k] = Math.max(0, wait[k] - dt);
      leans(dt);
      state.fire = clamp((state.fire ?? 0) + (ecl.on ? 2.5 : -1.2) * realDt, 0, 1);
      // ---- he comes down out of the sky ----
      if (state.intro > 0) {
        state.intro -= dt;
        const g = groundAt(home.x, home.z), u = clamp(1 - state.intro / 3.4, 0, 1);
        w.feet.x = home.x; w.feet.z = home.z; w.feet.y = g + 16 * (1 - smooth(u / 0.82)) ; w.vel.set(0, 0, 0); w.hang = u < 0.82; w.grounded = u >= 0.82;
        if (u < 0.82 && R() < 70 * dt) fx.spawn({ kind: 3, x: w.feet.x + rnd(0.6), y: w.feet.y + 2 * R(), z: w.feet.z + rnd(0.6), vx: rnd(0.5), vy: 1.5 + 2 * R(), vz: rnd(0.5), life: 0.9 + R(), size: [0.16, 0.03], colour: EMBER });
        if (state.intro <= 0 || (u >= 0.82 && !state.landed)) { if (!state.landed) { state.landed = true; tmp.set(home.x, g + 0.2, home.z); ring(tmp, EMBER, 40, 8); game.shake = Math.max(game.shake, 0.3); cue('land', { p: tmp }); } }
        if (state.intro <= 0) { w.hang = false; state.landed = false; }
      }
      // ---- midnight ----
      if (!state.mid && fighting && game.mode === 'fight' && foe.hp <= F.hp * N.mid.at && state.intro <= 0) midnight();
      if (state.midT >= 0) state.midT += dt;
      // ---- his moon ----
      if (moonHeld() && foe.plan?.kind !== 'moon') moonOut();
      if (moon.phase !== 'idle') {
        const m = moon; m.t += dt;
        if (m.phase === 'form') { I.tip(m.C); m.R = lerp(0.15, 0.6, smooth(m.t / N.moon.form)); m.C.y += 0.4 + m.R; if (m.t >= N.moon.form) { m.phase = 'rise'; m.t = 0; m.from.copy(m.C); } }
        else if (m.phase === 'rise') { const u = smooth(m.t / N.moon.rise); m.C.set(w.feet.x, lerp(m.from.y, w.feet.y + 8.5, u), w.feet.z); m.R = lerp(0.6, N.moon.size[0], u); if (m.t >= N.moon.rise) { m.phase = 'aloft'; m.t = 0; } }
        else if (m.phase === 'aloft') { m.big = Math.min(1, m.big + dt / N.moon.full); m.R = lerp(N.moon.size[0], N.moon.size[1], m.big); m.C.set(w.feet.x, w.feet.y + 8.5 + m.R * 0.6 + Math.sin(m.t * 1.3) * 0.15, w.feet.z); }
        else if (m.phase === 'flight') { const u = Math.min(1, m.t / m.flyT), e = u * u * (0.55 + 0.45 * u); m.C.lerpVectors(m.from, tmp.set(m.G.x, m.G.y + m.R * 0.4, m.G.z), e); m.C.y += Math.sin(u * Math.PI) * 2.5; if (R() < 50 * dt) fx.spawn({ kind: 3, x: m.C.x + rnd(m.R), y: m.C.y + rnd(m.R), z: m.C.z + rnd(m.R), vx: 0, vy: 0.5, vz: 0, life: 0.7, size: [0.22, 0.04], colour: EMBER }); if (u >= 1) moonLand(); }
        else if (m.phase === 'meet') { const to = zenith.centre, d = m.C.distanceTo(to), step = 46 * dt; if (!sunOut()) { moonThrow(tmp.set(you.feet.x, groundAt(you.feet.x, you.feet.z), you.feet.z)); } else if (d <= step + zenith.radius * 0.5) eclipse(); else m.C.addScaledVector(tmp.copy(to).sub(m.C).normalize(), step); }
        // (their sun out while his moon is up: the moon goes to it)
        // (not at once: it is a trial of who gathers the more. When their sun is thrown, to meet it on its way; or when
        // it has hung a while, or his moon is full)
        state.sunT = zenith && own.sun !== 'foe' && zenith.phase === 'aloft' ? (state.sunT ?? 0) + dt : 0;
        if (m.phase === 'aloft' && sunOut() && !ecl.on && (zenith.phase === 'flight' || state.sunT > N.eclipse.waits || m.big >= 1)) { m.phase = 'meet'; if (foe.plan?.kind === 'moon') { foe.kick = 1.7; } I.say('foe moon goes to their sun'); cue('moonThrow', { p: m.C, big: m.big }); }
        if (moon.phase !== 'idle') showMoon(m.C, m.R, 1, 1);
      }
      // ---- the eclipse ----
      if (ecl.on) {
        const e = ecl, X = N.eclipse; e.t += realDt;
        const u = smooth(e.t / X.cross), covered = u, toEye = tmp.copy(camera.position).sub(e.P).normalize();
        // (the sun, where it hung; the moon crossing it from where it came, black, a little nearer the eye)
        const Rnow = lerp(e.Rs, e.Rbig, smooth(e.t / (X.cross * 0.8)));
        showSun(E, e.P, Rnow, 1 + 1.6 * covered, e.seed, 0);
        const mp = tmp2.copy(e.from).lerp(e.P, u).addScaledVector(toEye, Rnow * 1.4 * u);
        // (nearer the eye it would look the bigger: it is made so much smaller that a ring of the sun is left round it)
        showMoon(mp, lerp(moon.R || e.Rm, Rnow * 0.9 * (camera.position.distanceTo(mp) / Math.max(1, camera.position.distanceTo(e.P))), u), 1, 1 - u);
        // (the sun behind it is all the light there is on it: the last of it along its edge)
        orb.userData.u.uKeyCol.value.set(lerp(9, 0.6, u), lerp(1.0, 0.25, u), lerp(0.7, 0.1, u)); orb.userData.u.uRimCol.value.set(lerp(0.5, 2.6, u), lerp(0.04, 0.7, u), lerp(0.03, 0.12, u));
        state.dark = Math.max(state.dark, 0.95 * covered); state.eclipse = covered;
        if (e.t > X.cross && R() < 40 * realDt) { const a = R() * 6.283, right = V(1, 0, 0).applyQuaternion(camera.quaternion), up = V(0, 1, 0).applyQuaternion(camera.quaternion), c = Math.cos(a), s2 = Math.sin(a); fx.spawn({ kind: 3, x: e.P.x + (right.x * c + up.x * s2) * e.Rbig * 1.05, y: e.P.y + (right.y * c + up.y * s2) * e.Rbig * 1.05, z: e.P.z + (right.z * c + up.z * s2) * e.Rbig * 1.05, vx: (right.x * c + up.x * s2) * 3, vy: (right.y * c + up.y * s2) * 3, vz: (right.z * c + up.z * s2) * 3, life: 0.6, size: [0.3, 0.05], colour: [1.7, 1.4, 0.8] }); }
        if (e.t >= X.cross + X.stands) { showMoon(mp, 0, 0); orb.userData.u.uKeyCol.value.set(9, 1.0, 0.7); orb.userData.u.uRimCol.value.set(0.5, 0.04, 0.03); eclipseEnds(); }
      } else state.eclipse = 0;
      if (hole) collapseRuns(dt);
      marksRun(dt); for (const b of bolts) b.update(realDt, camera.position);
      flicksRun(dt);
      // ---- how he is seen ----
      other.bones?.Head?.getWorldPosition(headAt);
      const back = tmp.copy(headAt).sub(camera.position).normalize();
      crescent.position.copy(headAt).addScaledVector(back, 0.4); crescent.position.y += 0.2; crescent.quaternion.copy(camera.quaternion); crescent.scale.setScalar(1.75); crescent.material.uniforms.uNow.value = performance.now() * 0.001;
      crescent.material.uniforms.uOn.value = foe.dead ? 0 : 0.55 + 0.45 * state.k + (foe.hold >= 0 && foe.plan?.night ? 0.5 : 0);
      crescent.visible = !foe.dead && other.body.visible;
      lit.floor = foe.dead ? 0 : 0.2 + 0.14 * state.k + (state.mid ? 0.1 : 0) + (foe.hold >= 0 && foe.plan?.night ? 0.3 : 0);
      if (!foe.dead && R() < (state.mid ? 26 : 9) * dt) fx.spawn({ kind: 3, x: w.feet.x + rnd(0.45), y: w.feet.y + 0.3 + 1.6 * R(), z: w.feet.z + rnd(0.45), vx: rnd(0.3), vy: 0.4 + 0.8 * R(), vz: rnd(0.3), life: 0.8 + 0.8 * R(), size: [0.1, 0.02], colour: state.mid ? BLOOD : EMBER });
      // ---- the sky: the score ----
      const S = N.sky, lead = (foe.hp - you.hp) / F.hp;
      let to = clamp(S.level + S.lead * lead, 0, S.most);
      if (state.mid) to = clamp(S.mid[0] + 0.4 * lead, S.mid[0], S.mid[1]);
      if (foe.dead) to = 0; else if (you.dead) to = 0.92;
      if (ecl.on) to = 0.95;
      if (state.intro > 0.5) to = 0.88;
      if (game.mode === 'dummy') to = S.level;
      // (for a check: the sky held where it is asked to be)
      if (state.pin != null) to = state.pin;
      state.k += clamp(to - state.k, -S.turns * realDt * (foe.dead ? 2 : 1), S.turns * realDt * (ecl.on || state.intro > 0 ? 3 : state.midT >= 0 && state.midT < 2 ? 2 : 1));
    },
    /** Each frame, after the page has been told everything else: the sky and the light of the day as the night has them. */
    sky(post) {
      const k = state.k;
      if (k > 0.002 || state.starred) {
        world.star?.(0.9 * smooth(k / 0.6), SUN, [0.95, 0.035, 0.025], Math.min(1, 1.12 * k), 0, 0.11); state.starred = k > 0.002;
        if (!state.starred) world.star?.(0);
      }
      // (the moon itself, far off where the day's sun was: black, its craters in the last red light along one limb,
      // and that light round it)
      const far = Math.min(camera.far * 0.72, 900), r = far * 0.11, on = smooth((k - 0.1) / 0.35);
      skyMoon.position.copy(camera.position).addScaledVector(SUN, far); skyMoon.scale.setScalar(r); skyMoon.rotation.y += 0.00002;
      skyMoon.userData.u.uOn.value = on; skyMoon.visible = skyGlow.visible = k > 0.1;
      skyMoon.userData.u.uKeyDir.value.set(-0.8, -0.56, 0).applyQuaternion(camera.quaternion).addScaledVector(SUN, 0.22).normalize(); skyMoon.userData.u.uFillDir.value.set(0.4, 0.5, 0.77).applyQuaternion(camera.quaternion).normalize();
      skyGlow.position.copy(skyMoon.position); skyGlow.quaternion.copy(camera.quaternion); skyGlow.scale.setScalar(r / 0.3); skyGlow.userData.u.uOn.value = on * (0.7 + 0.5 * k); skyGlow.userData.u.uNow.value = performance.now() * 0.001;
      // (the dark of what of his has just gone off, where nothing else's is deeper: the page's own cannot be asked)
      // (and the night's own colour over the day, moonlit: what is bright keeps its own)
      // (but not while the eclipse stands: the day is gone by its light alone, and the ring of fire keeps its fire)
      const mine = state.dark * 0.8, mood = Math.min(1, 1.15 * k) * (1 - 0.6 * (state.fire ?? 0));
      if (Math.max(mine, mood) > Math.max(0.02, hole?.dark ?? 0, blast?.dark ?? 0, smite?.dark ?? 0)) { post.doomWarm = 0; if (mine > mood) { post.doom = mine; post.doomTint(0.16, 0.012, 0.01, 0.18); } else { post.doom = mood; post.doomWarm = 0; post.doomTint(0.62, 0.035, 0.028, 0.14); } }
    },
  };
  versus.ext = api;
  enter();
  return api;
}
