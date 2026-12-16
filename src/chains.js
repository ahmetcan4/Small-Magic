// The Chains (the night fight; night work, local only): seals of gold light open in the air round the one taken, and out
// of the dark middle of each a chain of light is thrown, barbed head first. Each winds round a limb, and they haul: he
// hangs spread between them until, one by one, they give.
//
// The idea (portals round a body, a chain out of each that winds a limb and holds the body up spread) is that of the
// Chains of Penance in Patch's "Cinematic spells" block (patch/spells). Nothing of its code or its art is here: the
// seals are this game's own circles (rings and turning polygons), and the chains are light, not iron.
//
// This file only draws and keeps each chain's own short life (thrown, winding, taut, snapped). Who is held, for how
// long, and when each chain gives is the holder's to say (night-boss.js).
import * as THREE from 'three';

const N = 6, PER = 56, LL = 0.33, SEG = 14;   // chains; links at most in one; metres from link to link; pieces in a chain's glow
const T = { opens: 0.2, apart: 0.06, flies: 0.2, winds: 0.2, back: 0.34, shuts: 0.25, falls: 0.3 };
const GOLD = '1.0, 0.8, 0.36';

const LINK_V = /* glsl */ `
  attribute vec2 iFx; varying vec3 vN; varying vec3 vV; varying vec2 vFx;
  void main() {
    vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
    vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal); vV = cameraPosition - wp.xyz; vFx = iFx;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }`;
const LINK_F = /* glsl */ `
  uniform float uGlow; varying vec3 vN; varying vec3 vV; varying vec2 vFx;
  void main() {
    float nv = abs(dot(normalize(vN), normalize(vV))), rim = pow(1.0 - nv, 1.5);
    // (light, not iron: pale at its heart, gold at its edges; white when it is hauled on, and red before it gives)
    vec3 c = mix(vec3(1.0, 0.86, 0.4), vec3(0.95, 0.5, 0.08), rim) * (0.95 + 0.3 * nv);
    c = mix(c, vec3(1.25, 1.15, 0.8), clamp(vFx.x, 0.0, 1.0));
    c = mix(c, vec3(1.5, 0.3, 0.06), clamp(vFx.y, 0.0, 1.0) * (0.55 + 0.45 * rim));
    gl_FragColor = vec4(c * uGlow, 1.0);
  }`;
const GLOW_V = /* glsl */ `
  attribute float aSide; attribute float aK; varying float vSide; varying float vK;
  void main() { vSide = aSide; vK = aK; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`;
const GLOW_F = /* glsl */ `
  uniform float uGlow; varying float vSide; varying float vK;
  void main() { float a = 1.0 - abs(vSide); gl_FragColor = vec4(vec3(${GOLD}) * a * a * vK * uGlow, 1.0); }`;
const SEAL_V = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const SEAL_F = /* glsl */ `
  uniform float uT; uniform float uGlow; uniform float uHot; uniform float uSides; varying vec2 vUv;
  float band(float x, float c, float w) { return 1.0 - smoothstep(w, w * 2.2, abs(x - c)); }
  float poly(vec2 p, float n, float turn) { float a = atan(p.y, p.x) + turn, seg = 6.2831853 / n; return cos(floor(0.5 + a / seg) * seg - a) * length(p); }
  void main() {
    vec2 p = vUv * 2.0 - 1.0; float r = length(p), a = atan(p.y, p.x);
    // (the way through: a dark middle, with light far down it)
    float iris = 1.0 - smoothstep(0.38, 0.42, r);
    float deep = iris * (0.02 + 0.1 * (0.5 + 0.5 * sin(r * 34.0 + uT * 7.0))) * smoothstep(0.05, 0.4, r);
    // (the seal: rings, two polygons turning against each other, and marks round its rim)
    float g = band(r, 0.44, 0.018) * 1.5 + band(r, 0.84, 0.012) + band(r, 0.93, 0.007);
    g += (band(poly(p, uSides, uT * 0.7), 0.6, 0.011) + band(poly(p, uSides, -uT * 0.7 + 0.5), 0.6, 0.011)) * step(r, 0.84) * step(0.44, r) * 0.9;
    g += step(0.84, r) * step(r, 0.93) * smoothstep(0.7, 0.95, abs(sin(a * 14.0 - uT * 0.6))) * 0.55;
    g += exp(-pow((r - 0.44) / 0.1, 2.0)) * 0.2 * step(0.42, r);
    g *= 1.0 - smoothstep(0.96, 1.0, r);
    vec3 col = mix(vec3(${GOLD}), vec3(1.4, 0.32, 0.08), uHot) * (g + deep) * uGlow;
    gl_FragColor = vec4(col, iris * 0.96);
  }`;

const V = () => new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0), ZED = new THREE.Vector3(0, 0, 1);
const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const outBack = (x) => { const t = Math.min(1, Math.max(0, x)) - 1; return 1 + 2.2 * t * t * t + 1.2 * t * t; };

/** `size`: how big its links are, as a part of how they are made for Erebus (a man in them wants smaller). */
export function createChains({ scene, fx = null, size = 1 }) {
  const LINK = LL * size;
  const group = new THREE.Group(); group.name = 'chains'; group.visible = false; scene.add(group);
  const U = { uGlow: { value: 1 } };

  // ---- the links: one ring of light, drawn out; every other one turned a quarter ----
  const linkGeo = new THREE.TorusGeometry(0.5, 0.14, 5, 10); linkGeo.scale(0.6, 1, 1); linkGeo.scale(0.4, 0.4, 0.4); linkGeo.computeVertexNormals();
  const fxAt = new THREE.InstancedBufferAttribute(new Float32Array(N * PER * 2), 2); fxAt.setUsage(THREE.DynamicDrawUsage); linkGeo.setAttribute('iFx', fxAt);
  const linkMat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: LINK_V, fragmentShader: LINK_F });
  const links = new THREE.InstancedMesh(linkGeo, linkMat, N * PER); links.frustumCulled = false; links.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(links);
  // ---- the head of each: a barb of light ----
  const barbGeo = new THREE.OctahedronGeometry(1, 0); barbGeo.scale(0.17, 0.5, 0.17); barbGeo.computeVertexNormals();
  const barbFx = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2); barbFx.setUsage(THREE.DynamicDrawUsage); barbGeo.setAttribute('iFx', barbFx);
  const barbs = new THREE.InstancedMesh(barbGeo, linkMat, N); barbs.frustumCulled = false; barbs.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(barbs);
  // ---- the light each throws round itself: a band along it that faces the eye ----
  const gp = new Float32Array(N * SEG * 2 * 3), gs = new Float32Array(N * SEG * 2), gk = new Float32Array(N * SEG * 2), gi = [];
  for (let c = 0; c < N; c++) for (let j = 0; j < SEG; j++) { const v = (c * SEG + j) * 2; gs[v] = -1; gs[v + 1] = 1; if (j < SEG - 1) gi.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); }
  const glowGeo = new THREE.BufferGeometry(); glowGeo.setAttribute('position', new THREE.BufferAttribute(gp, 3).setUsage(THREE.DynamicDrawUsage));
  glowGeo.setAttribute('aSide', new THREE.BufferAttribute(gs, 1)); glowGeo.setAttribute('aK', new THREE.BufferAttribute(gk, 1).setUsage(THREE.DynamicDrawUsage)); glowGeo.setIndex(gi);
  const glowU = { uGlow: { value: 0.2 } };
  const glow = new THREE.Mesh(glowGeo, new THREE.ShaderMaterial({ uniforms: glowU, vertexShader: GLOW_V, fragmentShader: GLOW_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  glow.frustumCulled = false; glow.renderOrder = 3; group.add(glow);
  // ---- the seals ----
  const sealGeo = new THREE.PlaneGeometry(2, 2);
  const seals = Array.from({ length: N }, (_, i) => {
    const u = { uT: { value: i * 1.7 }, uGlow: { value: 1 }, uHot: { value: 0 }, uSides: { value: i === 5 ? 7 : 5 } };
    const m = new THREE.Mesh(sealGeo, new THREE.ShaderMaterial({ uniforms: u, vertexShader: SEAL_V, fragmentShader: SEAL_F, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
    m.visible = false; m.renderOrder = 2; m.userData.u = u; group.add(m); return m;
  });

  // each chain: ph: 'off' | 'open' | 'fly' | 'wind' | 'taut' | 'back' | 'shut'
  const C = Array.from({ length: N }, (_, i) => ({ i, ph: 'off', t: 0, wait: 0, at: V(), big: 1, cut: 0.5, flash: 0, heat: 0, jerk: 9, seed: i * 2.39, A: V(), B: V(), ax: V(), u: V(), v: V(), n1: V(), n2: V(), dir: V(), span: 1, wrap: 1, len: 0, turns: 2.4, r: 0.1, held: null }));
  const p0 = V(), p1 = V(), p2 = V(), X = V(), Y = V(), Z = V(), sc = V(), side = V(), M = new THREE.Matrix4(), NONE = new THREE.Matrix4().makeScale(0, 0, 0), q = new THREE.Quaternion();
  let live = 0, now = 0, onBite = null;

  /** Where chain c is, s metres along it from its seal. `wave`: how far it is thrown about. */
  function point(c, s, out) {
    if (s <= c.span) {
      const t = s / c.span, env = Math.sin(Math.PI * t), fly = c.ph === 'fly' ? 1 - smooth(c.t / T.flies) : c.ph === 'back' ? 0.7 : 0;
      out.copy(c.A).lerp(c.B, t);
      // (thrown: it arcs off the straight and a wave runs down it. Taut: it thrums, and a haul sends a wave along it. Slack, it hangs.)
      const wob = 0.55 * fly * Math.sin(t * 9.4 - now * 26 + c.seed) + 0.016 * Math.sin(now * 150 + c.seed + t * 20) * (c.ph === 'taut' ? 1 : 0) + 0.2 * Math.exp(-c.jerk * 5) * Math.sin(t * 16 - c.jerk * 42);
      out.addScaledVector(c.n1, env * (0.9 * fly + wob)).addScaledVector(c.n2, env * 0.4 * wob);
      if (c.ph === 'back') out.y -= env * 0.5 * c.t;
      return out;
    }
    const w = Math.min(1, (s - c.span) / c.wrap), a = Math.PI / 2 + w * c.turns * 6.2831853;
    return out.copy(c.held.a).lerp(c.held.b, w).addScaledVector(c.u, c.r * Math.cos(a)).addScaledVector(c.v, c.r * Math.sin(a));
  }
  /** One link (or the barb) set along the chain at s. */
  function frame(c, s, odd, size, mesh, at) {
    point(c, s, p0); point(c, s + 0.06, p1); Y.subVectors(p1, point(c, s - 0.06, p2)); if (Y.lengthSq() < 1e-10) Y.copy(c.dir); Y.normalize();
    X.crossVectors(Y, Math.abs(Y.y) > 0.95 ? ZED : UP).normalize(); Z.crossVectors(X, Y);
    if (odd) { side.copy(X); X.copy(Z); Z.copy(side).negate(); }
    M.makeBasis(X, Y, Z).scale(sc.setScalar(size)).setPosition(p0); mesh.setMatrixAt(at, M);
  }
  function sparks(p, n, speed, colour = [1.9, 1.35, 0.5]) {
    if (!fx) return;
    for (let i = 0; i < n; i++) fx.spawn({ kind: i % 4 ? 1 : 3, x: p.x, y: p.y, z: p.z, vx: (Math.random() - 0.5) * 2 * speed, vy: (Math.random() - 0.2) * 1.6 * speed, vz: (Math.random() - 0.5) * 2 * speed, life: 0.35 + 0.45 * Math.random(), size: i % 4 ? [0.09, 0.02] : [0.3, 0.05], colour, grav: -9, drag: 1.4 });
  }

  function lay(c) {
    // (where it holds: it comes in along the limb's side and winds up it)
    const h = c.held; c.ax.subVectors(h.b, h.a); const al = c.ax.length() || 1; c.ax.multiplyScalar(1 / al); c.r = h.r;
    c.u.subVectors(c.A, h.a); c.u.addScaledVector(c.ax, -c.u.dot(c.ax)); if (c.u.lengthSq() < 1e-6) c.u.set(1, 0, 0).addScaledVector(c.ax, -c.ax.x); c.u.normalize(); c.v.crossVectors(c.ax, c.u);
    c.B.copy(h.a).addScaledVector(c.v, c.r);
    c.dir.subVectors(c.B, c.A); c.span = c.dir.length() || 1; c.dir.multiplyScalar(1 / c.span);
    c.n1.crossVectors(c.dir, Math.abs(c.dir.y) > 0.95 ? ZED : UP).normalize(); c.n2.crossVectors(c.dir, c.n1);
    c.wrap = Math.hypot(c.turns * 6.2831853 * c.r, al); c.len = c.span + c.wrap;
  }

  return {
    group,
    /** Told when a chain's head reaches its limb: (which chain). */
    set bite(f) { onBite = f; },
    /** The seals open at `ports` (each facing along `faces`, `big` metres across by half) and a chain is thrown from each. */
    cast(ports, faces, big) {
      group.visible = true; live = N;
      C.forEach((c, i) => { Object.assign(c, { ph: 'open', t: 0, wait: i * T.apart, big: big[i], flash: 0, heat: 0, jerk: 9, cut: 0.4 + 0.3 * Math.random(), turns: i < 4 ? 2.2 : 1 }); c.A.copy(ports[i]);
        const m = seals[i]; m.position.copy(ports[i]); m.quaternion.copy(q.setFromUnitVectors(ZED, faces[i])); m.scale.setScalar(0.001); m.visible = true; m.userData.u.uHot.value = 0; });
    },
    /** Chain i gives: it parts, what holds him falls away as sparks, the rest is drawn back through its seal, which shuts. */
    snap(i) {
      const c = C[i]; if (c.ph === 'off' || c.ph === 'back' || c.ph === 'shut') return;
      if (c.ph === 'open') { c.ph = 'shut'; c.t = 0; return; }
      if (c.held) { lay(c); const end = c.ph === 'fly' ? c.span * smooth(c.t / T.flies) : c.len; c.cut = Math.min(c.cut * c.span, end); for (let s = c.cut; s <= end; s += LINK) sparks(point(c, s, p0), 2, 3.2); sparks(point(c, c.cut, p0), 16, 7); } else c.cut = 0;
      c.ph = 'back'; c.t = 0;
    },
    /** A haul on all of them: a wave down each, and they whiten. */
    jerk(k = 1) { for (const c of C) if (c.ph === 'taut') { c.jerk = 0; c.flash = Math.max(c.flash, k); } },
    /** How near chain i is to giving, 0 to 1: it reddens. */
    strain(i, k) { C[i].heat = k; },
    /** Whether chain i has hold of him. */ has(i) { return C[i].ph === 'wind' || C[i].ph === 'taut'; },
    get held() { let n = 0; for (const c of C) if (c.ph === 'wind' || c.ph === 'taut') n++; return n; },
    get busy() { return live > 0; },
    clear() { for (const c of C) c.ph = 'off'; for (const m of seals) m.visible = false; live = 0; group.visible = false; links.count = 0; barbs.count = 0; },
    /** `at`: for each chain what it winds round, { a, b, r }: from a towards b, r metres from the middle of it. */
    update(dt, at, camera) {
      if (!live) return;
      now += dt; live = 0; links.count = N * PER; barbs.count = N;
      const fa = fxAt.array, ba = barbFx.array;
      for (const c of C) {
        const base = c.i * PER, m = seals[c.i], u = m.userData.u; let open = 1, end = -1, from = 0, barb = false, barbSize = 1;
        c.held = at[c.i]; c.flash = Math.max(0, c.flash - dt * 4); c.jerk += dt;
        if (c.ph !== 'off') { live++; c.t += dt; u.uT.value += dt * (1 + 2 * c.heat); u.uHot.value = c.heat * 0.7; lay(c); }
        if (c.ph === 'open') { open = outBack((c.t - c.wait) / T.opens); if (c.t >= c.wait + T.opens) { c.ph = 'fly'; c.t = 0; } }
        else if (c.ph === 'fly') { end = c.span * smooth(c.t / T.flies); barb = true; if (c.t >= T.flies) { c.ph = 'wind'; c.t = 0; sparks(c.B, 10, 5); onBite?.(c.i); } }
        else if (c.ph === 'wind') { end = c.span + c.wrap * smooth(c.t / T.winds); barb = true; barbSize = 1 - smooth(c.t / T.winds); if (c.t >= T.winds) { c.ph = 'taut'; c.t = 0; c.flash = 1; } }
        else if (c.ph === 'taut') { end = c.len; }
        else if (c.ph === 'back') { end = c.cut * (1 - smooth(c.t / T.back)); if (c.t >= T.back) { c.ph = 'shut'; c.t = 0; } }
        else if (c.ph === 'shut') { open = 1 - smooth(c.t / T.shuts); if (c.t >= T.shuts) { c.ph = 'off'; m.visible = false; live--; } }
        if (c.ph !== 'off') m.scale.setScalar(Math.max(0.001, c.big * open * (1 + 0.05 * c.flash)));
        // (its links, counted back from its head so that they run out of the seal with it)
        for (let k = 0; k < PER; k++) {
          const s = end - LINK * (k + 0.5);
          if (end < 0 || s < from) { links.setMatrixAt(base + k, NONE); continue; }
          frame(c, s, k & 1, size, links, base + k); fa[(base + k) * 2] = c.flash; fa[(base + k) * 2 + 1] = c.heat * (0.6 + 0.4 * Math.sin(now * 30 + k));
        }
        if (barb && end > 0.2) { frame(c, end, 0, barbSize * size, barbs, c.i); ba[c.i * 2] = 0.2; ba[c.i * 2 + 1] = c.heat; } else barbs.setMatrixAt(c.i, NONE);
        // (its light, along what of it is in the open air)
        { const reach = Math.max(0, Math.min(end, c.span)), on = reach > 0.3 ? 1 : 0;
          for (let j = 0; j < SEG; j++) { const s = reach * j / (SEG - 1), v = (c.i * SEG + j) * 2; point(c, s, p0);
            side.subVectors(camera.position, p0); X.crossVectors(c.dir, side).normalize().multiplyScalar(0.34 * size);
            gp[v * 3] = p0.x - X.x; gp[v * 3 + 1] = p0.y - X.y; gp[v * 3 + 2] = p0.z - X.z; gp[v * 3 + 3] = p0.x + X.x; gp[v * 3 + 4] = p0.y + X.y; gp[v * 3 + 5] = p0.z + X.z;
            gk[v] = gk[v + 1] = on * (1 + 1.5 * c.flash) * (j === 0 || j === SEG - 1 ? 0 : 1); } }
      }
      links.instanceMatrix.needsUpdate = true; barbs.instanceMatrix.needsUpdate = true; fxAt.needsUpdate = true; barbFx.needsUpdate = true;
      glowGeo.attributes.position.needsUpdate = true; glowGeo.attributes.aK.needsUpdate = true;
      if (!live) { group.visible = false; }
    },
  };
}
