// 3D spell visuals for Balanced PvP Duel: real meshes & shaders adapted from Small Magic's spell modules
// (vermilion.js, constellation.js, smite.js, earth.js, hole.js, cleave.js, air-ring.js, hit-spark.js).
import * as THREE from 'three';
import { AIR } from './air.js';
import { SIGIL } from './sigil.js';
import { createAirRings } from './air-ring.js';
import { createHitSparks } from './hit-spark.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const FWD = V(0, 0, 1);

export function createDuelVfx({ scene, air, world }) {
  const U = air.uniforms;
  const airRings = createAirRings({ scene, most: 32 });
  const hitSparks = createHitSparks({ scene, most: 24 });
  const tmp = V(), tmp2 = V(), tmp3 = V(), qTmp = new THREE.Quaternion();
  let clock = 0;

  // =========================================================================
  // 1. VERMILION & CONSTELLATION 3D GLOWING ORBS (from vermilion.js)
  // =========================================================================
  const orbGeo = new THREE.IcosahedronGeometry(1, 3);
  const makeOrbMat = (core, rim, back) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    side: back ? THREE.BackSide : THREE.FrontSide,
    uniforms: { uNow: U.uNow, uCore: { value: V(...core) }, uRim: { value: V(...rim) }, uOn: { value: 1 } },
    vertexShader: /* glsl */ `varying vec3 vN; varying vec3 vW; varying vec3 vL;
      void main() { vL = position; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `uniform float uNow; uniform vec3 uCore; uniform vec3 uRim; uniform float uOn; varying vec3 vN; varying vec3 vW; varying vec3 vL;
      void main() {
        float f = abs(dot(normalize(vN), normalize(cameraPosition - vW)));
        ${back ? 'gl_FragColor = vec4(uRim * pow(f, 2.4) * 0.7 * uOn, 1.0);' : `
        float n = 0.5 + 0.5 * sin(vL.x * 7.0 + uNow * 10.0) * sin(vL.y * 6.0 - uNow * 8.0) * sin(vL.z * 8.0 + uNow * 6.0);
        vec3 c = mix(uRim, uCore, smoothstep(0.22, 0.92, f + 0.3 * (n - 0.5)));
        gl_FragColor = vec4(c * (0.45 + 0.55 * f) * uOn, 1.0);`}
      }`,
  });
  const makeOrbPool = (count, core, rim, streak = false) => Array.from({ length: count }, () => {
    const g = new THREE.Group();
    const c = new THREE.Mesh(orbGeo, makeOrbMat(core, rim, false));
    const h = new THREE.Mesh(orbGeo, makeOrbMat(core, rim, true));
    h.scale.setScalar(2.35);
    if (streak) { c.scale.set(0.75, 0.75, 2.2); h.scale.set(1.6, 1.6, 3.6); }
    c.renderOrder = 10; h.renderOrder = 9;
    g.add(c, h); g.visible = false;
    g.frustumCulled = c.frustumCulled = h.frustumCulled = false;
    scene.add(g);
    return g;
  });
  const vermilionOrbs = makeOrbPool(18, [4.6, 2.6, 2.1], [3.2, 0.14, 0.08], false);
  const starOrbs = makeOrbPool(24, [3.8, 3.6, 4.6], [1.4, 0.55, 3.4], true);

  // =========================================================================
  // 2. CONSTELLATION FLOATING 3D MAGIC CIRCLES (from constellation.js)
  // =========================================================================
  const CIRCLE_POOL = 24;
  const cg = new THREE.InstancedBufferGeometry();
  cg.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  cg.setIndex([0, 1, 2, 0, 2, 3]);
  const cC = new THREE.InstancedBufferAttribute(new Float32Array(CIRCLE_POOL * 3), 3);
  const cR = new THREE.InstancedBufferAttribute(new Float32Array(CIRCLE_POOL * 3), 3);
  const cU = new THREE.InstancedBufferAttribute(new Float32Array(CIRCLE_POOL * 3), 3);
  const cS = new THREE.InstancedBufferAttribute(new Float32Array(CIRCLE_POOL * 4).fill(-99), 4);
  for (const a of [cC, cR, cU, cS]) a.setUsage(THREE.DynamicDrawUsage);
  cg.setAttribute('aC', cC); cg.setAttribute('aR', cR); cg.setAttribute('aU', cU); cg.setAttribute('aS', cS);
  cg.instanceCount = CIRCLE_POOL;
  const circleMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uNow: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute vec3 aC; attribute vec3 aR; attribute vec3 aU; attribute vec4 aS; uniform float uNow;
      varying vec2 vP; varying vec4 vS;
      void main() {
        vS = aS; vP = position.xy * 1.45;
        if (aS.x < -50.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
        float age = max(0.0, uNow - aS.x);
        float t = clamp(age / 0.14, 0.0, 1.0);
        float pop = t < 1.0 ? (1.0 - pow(1.0 - t, 3.0)) * (1.0 + 0.42 * sin(t * 3.14159265)) : 1.0;
        float kick = aS.y > -50.0 ? 1.0 + 0.4 * exp(-max(0.0, uNow - aS.y) * 28.0) : 1.0;
        vec3 p = aC + (aR * position.x + aU * position.y) * 0.32 * max(aS.w, 0.5) * 1.45 * pop * kick;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vP; varying vec4 vS; uniform float uNow;
      float seg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)); }
      float star(vec2 p, float n, float k, float R, float rot) {
        float d = 9.0;
        for (int i = 0; i < 6; i++) { if (float(i) >= n) break; float a0 = rot + 6.2831853 * float(i) / n, a1 = rot + 6.2831853 * (float(i) + k) / n; d = min(d, seg(p, R * vec2(cos(a0), sin(a0)), R * vec2(cos(a1), sin(a1)))); }
        return d;
      }
      void main() {
        if (vS.x < -50.0) discard;
        float r = length(vP), a = atan(vP.y, vP.x), aa = max(0.015, fwidth(r) * 1.2);
        float age = max(0.0, uNow - vS.x), fired = vS.y > -50.0 ? max(0.0, uNow - vS.y) : -1.0;
        float d = min(abs(r - 0.92) - 0.045, abs(r - 0.78) - 0.018);
        d = min(d, abs(r - 0.54) - 0.024);
        float rot = uNow * 1.8 + vS.z * 2.1;
        d = min(d, star(vP, 5.0, 2.0, 0.54, rot) - 0.022);
        d = min(d, abs(r) - 0.06);
        float gone = fired < 0.0 ? 0.0 : smoothstep(0.04, 0.34, fired);
        float outR = fired < 0.0 ? 0.0 : 1.0 - exp(-fired * 14.0);
        float core = (1.0 - smoothstep(-aa, aa, d)) * (1.0 - gone);
        float halo = (1.0 - smoothstep(0.03 - aa, 0.03 + aa, d)) * (1.0 - gone);
        float ring = fired < 0.0 ? 0.0 : (1.0 - smoothstep(-aa, aa, abs(r - (1.0 + 0.45 * outR)) - 0.035 * (1.0 - outR))) * (1.0 - smoothstep(0.1, 0.36, fired));
        float fill = (1.0 - smoothstep(0.92 - aa, 0.92 + aa, r)) * 0.09 * (1.0 - gone);
        vec3 violet = mix(vec3(0.58, 0.28, 1.55), vec3(1.5, 0.35, 1.25), step(0.5, vS.z));
        vec3 white = vec3(2.2, 2.1, 2.4);
        vec4 o = vec4(violet * fill, fill);
        o = mix(o, vec4(violet, 1.0) * 0.96, halo);
        o = mix(o, vec4(white, 1.0), max(core, ring));
        if (o.a < 0.01) discard;
        gl_FragColor = o;
      }`,
  });
  const circleMesh = new THREE.Mesh(cg, circleMat);
  circleMesh.frustumCulled = false; circleMesh.renderOrder = 12;
  scene.add(circleMesh);
  const firedCircles = [];

  // =========================================================================
  // 3. ZEUS'S SPEAR — 3D BRAIDED LIGHTNING LANCE (from smite.js)
  // =========================================================================
  const makeSpearMesh = () => {
    const lance = new THREE.Group();
    const WIDE0 = 0.075;
    const mat = (halo) => new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uT: { value: 0 }, uOn: { value: 1 } },
      vertexShader: /* glsl */ `varying vec3 vN; varying vec3 vV; varying float vY; void main() { vY = position.y; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: /* glsl */ `uniform float uT; uniform float uOn; varying vec3 vN; varying vec3 vV; varying float vY;
        void main() {
          float f = abs(dot(normalize(vN), normalize(vV))), fl = 0.85 + 0.15 * sin(vY * 65.0 - uT * 48.0);
          vec3 c = ${halo ? 'vec3(0.15, 0.55, 2.6) * pow(f, 1.5) * 0.65' : 'mix(vec3(0.35, 1.25, 4.4), vec3(4.5, 4.7, 5.0), pow(f, 0.55))'};
          gl_FragColor = vec4(c * fl * uOn, 1.0);
        }`,
    });
    const core = mat(false), glow = mat(true);
    const prof = (u) => (0.3 + 0.7 * Math.min(1, u / 0.2)) * (u < 0.62 ? 1 : Math.max(0, 1 - (u - 0.62) / 0.38) ** 1.3);
    for (const [m, wide] of [[core, 0.32], [glow, 0.85]]) {
      const pts = [];
      for (let i = 0; i <= 20; i++) pts.push(new THREE.Vector2(Math.max(1e-4, WIDE0 * wide * prof(i / 20)), i / 20 - 0.5));
      const mesh = new THREE.Mesh(new THREE.LatheGeometry(pts, 8), m);
      mesh.frustumCulled = false; mesh.renderOrder = 11; lance.add(mesh);
    }
    const looks = [];
    const n = 10;
    const out = (u) => WIDE0 * (0.6 + 0.4 * Math.min(1, u / 0.15)) * (u < 0.55 ? 1 : Math.max(0, 1 - (u - 0.55) / 0.45) ** 1.15);
    for (let look = 0; look < 3; look++) {
      const g = new THREE.Group();
      for (let strand = 0; strand < 2; strand++) {
        const pts = []; let th = (look * 2.1 + strand * 3.14);
        for (let i = 0; i <= n; i++) {
          const u = i / n, end = i === 0 || i === n, far = (i + strand) % 2 === 1;
          const r = end ? 0 : out(u) * (far ? 0.7 + 0.4 * ((i * 7 + look) % 3) * 0.25 : 0.08 + 0.14 * ((i + strand) % 2));
          th += far ? 2.2 : 0;
          pts.push(V(Math.cos(th) * r, u - 0.5, Math.sin(th) * r));
        }
        const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.05);
        for (const [m, thick] of [[core, 0.007], [glow, 0.02]]) {
          const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, n * 3, thick, 5, false), m);
          mesh.frustumCulled = false; mesh.renderOrder = 11; g.add(mesh);
        }
      }
      g.visible = look === 0;
      lance.add(g); looks.push(g);
    }
    lance.visible = false; lance.frustumCulled = false;
    scene.add(lance);
    return { lance, looks, mats: [core, glow] };
  };
  const spears = Array.from({ length: 4 }, makeSpearMesh);

  // =========================================================================
  // 4. CLEAVE — TERRAIN-FOLLOWING 3D GOLDEN SEAM & SLASH WAVE (from cleave.js)
  // =========================================================================
  const CLEAVE_SEGS = 28;
  const makeCleaveMesh = () => {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array((CLEAVE_SEGS + 1) * 2 * 3);
    const uv = new Float32Array((CLEAVE_SEGS + 1) * 2 * 2);
    const idx = [];
    for (let i = 0; i <= CLEAVE_SEGS; i++) {
      uv.set([i / CLEAVE_SEGS, -1, i / CLEAVE_SEGS, 1], i * 4);
      if (i < CLEAVE_SEGS) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(idx);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: { uT: { value: 0 }, uProg: { value: 0 }, uSlash: { value: 0 }, uFade: { value: 1 }, uFoe: { value: 0 } },
      vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        varying vec2 vUv; uniform float uT; uniform float uProg; uniform float uSlash; uniform float uFade; uniform float uFoe;
        void main() {
          float u = vUv.x, a = abs(vUv.y);
          float ends = smoothstep(0.0, 0.04, u) * smoothstep(1.0, 0.94, u);
          vec3 gold = mix(vec3(1.0, 0.78, 0.28), vec3(1.0, 0.42, 0.72), uFoe);
          vec3 hot = vec3(1.0, 0.98, 0.9);
          if (uSlash > 0.5) {
            // Sweeping glowing blade wave
            float head = exp(-pow((u - uProg) / 0.16, 2.0));
            float trail = smoothstep(max(0.0, uProg - 0.55), uProg, u) * step(u, uProg + 0.06);
            float core = 1.0 - smoothstep(0.0, 0.35, a);
            float edge = 1.0 - smoothstep(0.2, 0.95, a);
            float i = (core * 2.2 + edge * 0.9) * (head * 1.8 + trail * 0.85) * ends * uFade;
            vec3 col = mix(gold, hot, core * 0.85) * (1.2 + 1.4 * head);
            if (i < 0.01) discard;
            gl_FragColor = vec4(col * i, 1.0);
          } else {
            // Sharp golden aim seam intensifying before the cut
            float heart = 1.0 - smoothstep(0.04, 0.16, a);
            float glow = exp(-a * a * 5.0) * (0.7 + 0.3 * sin(u * 40.0 - uT * 28.0));
            float rim = 1.0 - smoothstep(0.86, 0.98, a);
            float i = (heart * (1.3 + 1.4 * uProg) + glow * (0.55 + 0.7 * uProg) + rim * 0.22 * uProg) * ends * uFade;
            vec3 col = mix(gold, hot, heart * (0.65 + 0.35 * uProg));
            if (i < 0.01) discard;
            gl_FragColor = vec4(col * i, 1.0);
          }
        }`,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.visible = false; mesh.frustumCulled = false; mesh.renderOrder = 11;
    scene.add(mesh);
    return { mesh, pos, geo, mat };
  };
  const cleavePool = Array.from({ length: 4 }, makeCleaveMesh);
  const cleaveFlashes = [];

  function layCleaveRibbon(slot, origin, dir, reach, halfW, heightOff) {
    const px = -dir.z, pz = dir.x;
    for (let i = 0; i <= CLEAVE_SEGS; i++) {
      const f = i / CLEAVE_SEGS, s = 0.6 + f * (reach - 0.6);
      const cx = origin.x + dir.x * s, cz = origin.z + dir.z * s;
      const cy = Math.max(world.ground(cx, cz), world.water) + heightOff;
      slot.pos.set([
        cx - px * halfW, cy, cz - pz * halfW,
        cx + px * halfW, cy, cz + pz * halfW,
      ], i * 6);
    }
    slot.geo.attributes.position.needsUpdate = true;
    slot.geo.computeBoundingSphere();
  }

  // =========================================================================
  // 5. EARTH PILLARS — 3D FACETED ROCK CONES WITH AMBER GLOW (from earth.js)
  // =========================================================================
  const pillarGeo = new THREE.ConeGeometry(1.15, 4.6, 6, 1);
  pillarGeo.translate(0, 2.3, 0);
  const pillarMat = new THREE.MeshStandardMaterial({
    color: '#7a634b', emissive: '#381e08', emissiveIntensity: 0.45, roughness: 0.92, flatShading: true,
  });
  const pillarRingGeo = new THREE.RingGeometry(0.9, 1.65, 24).rotateX(-Math.PI / 2);
  const pillarRingMat = new THREE.MeshBasicMaterial({
    color: '#ffb454', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  const pillarPool = Array.from({ length: 12 }, () => {
    const g = new THREE.Group();
    const rock = new THREE.Mesh(pillarGeo, pillarMat);
    rock.castShadow = true; rock.receiveShadow = true;
    const base = new THREE.Mesh(pillarRingGeo, pillarRingMat);
    base.position.y = 0.08;
    g.add(rock, base);
    g.visible = false; g.frustumCulled = false;
    scene.add(g);
    return { g, rock, base };
  });

  // =========================================================================
  // 6. SINGULARITY — BLACK HOLE + ACCRETION DISC + RUNE RING + WAVE (from hole.js)
  // =========================================================================
  const sharedU = () => Object.fromEntries(Object.keys(U).map((k) => [k, U[k]]));
  const holeCoreGeo = new THREE.SphereGeometry(0.85, 24, 18);
  const holeDiscGeo = new THREE.RingGeometry(0.95, 3.6, 96, 1).rotateX(-Math.PI / 2);
  const holeFlatGeo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const makeHoleRig = () => {
    const rig = new THREE.Group();
    const core = new THREE.Mesh(holeCoreGeo, new THREE.ShaderMaterial({
      uniforms: { uNow: U.uNow },
      vertexShader: /* glsl */ `varying vec3 vN; varying vec3 vV; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: /* glsl */ `varying vec3 vN; varying vec3 vV; void main() { float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.6); vec3 col = mix(vec3(0.01, 0.004, 0.025), vec3(1.15, 0.45, 2.2), rim); gl_FragColor = vec4(col, 1.0); }`,
    }));
    const disc = new THREE.Mesh(holeDiscGeo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: { ...sharedU(), uAge: { value: 0 }, uOn: { value: 1 } },
      vertexShader: /* glsl */ `varying vec3 vL; varying vec3 vW; void main() { vL = position; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: AIR + /* glsl */ `
        uniform float uAge; uniform float uOn; varying vec3 vL; varying vec3 vW;
        void main() {
          float r = length(vL.xz), u = (r - 0.95) / (3.6 - 0.95);
          if (u < 0.0 || u > 1.0) discard;
          float a = atan(vL.z, vL.x) + uAge * 4.0 / pow(max(r, 0.5), 1.35);
          vec2 ring = vec2(cos(a), sin(a));
          float n = aNoise3(vec3(ring * 1.4, r * 2.0)) * 0.55 + aNoise3(vec3(ring * 3.4 + 4.0, r * 4.5)) * 0.45;
          float t = (1.0 - u) * (0.35 + 1.35 * n);
          vec3 c = mix(vec3(0.24, 0.08, 0.85), vec3(0.95, 0.3, 1.8), smoothstep(0.18, 0.28, t));
          c = mix(c, vec3(2.8, 1.5, 0.55), smoothstep(0.4, 0.52, t));
          c = mix(c, vec3(4.0, 3.7, 3.4), smoothstep(0.66, 0.78, t));
          float alpha = smoothstep(0.08, 0.18, t) * smoothstep(0.0, 0.08, u) * (1.0 - smoothstep(0.85, 1.0, u)) * uOn;
          if (alpha < 0.02) discard;
          gl_FragColor = vec4(c * alpha, 1.0);
        }`,
    }));
    const band = new THREE.Mesh(holeFlatGeo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: { ...sharedU(), uOn: { value: 1 } },
      vertexShader: /* glsl */ `varying vec2 vC; void main() { vC = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        varying vec2 vC; uniform sampler2D tRunes; uniform float uNow; uniform float uOn;
        ` + SIGIL + /* glsl */ `
        void main() {
          float r = length(vC);
          if (r > 1.0 || r < 0.68) discard;
          float I = sigil(vC, 7.0, uNow * 0.45, 1.0, max(0.015, length(fwidth(vC))));
          gl_FragColor = vec4(vec3(1.5, 0.85, 3.0) * min(I, 1.6) * uOn, 1.0);
        }`,
    }));
    band.scale.set(4.8, 1, 4.8);
    core.renderOrder = 9; disc.renderOrder = 10; band.renderOrder = 10;
    rig.add(core, disc, band);
    rig.visible = false; rig.frustumCulled = false;
    scene.add(rig);
    return { rig, disc, band };
  };
  const holeRigs = Array.from({ length: 4 }, makeHoleRig);

  const holeWavePool = Array.from({ length: 4 }, () => {
    const m = new THREE.Mesh(holeFlatGeo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: { uOn: { value: 0 } },
      vertexShader: /* glsl */ `varying vec2 vC; void main() { vC = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        varying vec2 vC; uniform float uOn;
        void main() {
          float r = length(vC), d = (r - 0.94) / 0.03, d2 = (r - 0.78) / 0.016;
          if (r > 1.0) discard;
          gl_FragColor = vec4(vec3(3.2, 2.2, 4.4) * (exp(-d * d) + 0.5 * exp(-d2 * d2)) * uOn, 1.0);
        }`,
    }));
    m.visible = false; m.frustumCulled = false; m.renderOrder = 11;
    scene.add(m);
    return { m, t: 9, at: V() };
  });

  // =========================================================================
  // PUBLIC API
  // =========================================================================
  return {
    /** Crimson, violet, gold, or blue comic-ink impact star burst. */
    impact(p, kind = 'red', camera = null) {
      const col = kind === 'star' ? [1.2, 0.5, 2.2] : kind === 'gold' ? [2.2, 1.65, 0.45] : kind === 'blue' ? [0.4, 1.25, 2.6] : kind === 'earth' ? [2.1, 1.25, 0.4] : [2.1, 0.16, 0.1];
      hitSparks.at(p, 0.65, 0.35, camera?.position ?? null, col);
    },
    /** Cascading pale compressed-air rings rushing forward for Wind Gust. */
    windWave(origin, dir) {
      const d = tmp.copy(dir).setY(0).normalize();
      if (d.lengthSq() < 0.01) d.set(0, 0, 1);
      for (let i = 0; i < 3; i++) {
        const p = origin.clone().addScaledVector(d, 1.4 + i * 2.6);
        airRings.spawn(p, d, 2.6 + i * 1.15, { life: 0.34 + i * 0.06, wait: i * 0.045, gain: 0.95 - i * 0.15 });
      }
    },
    /** Horizontal shock ring (Zeus's Spear impact, Earth Pillar eruption, Singularity collapse). */
    groundShock(at, size = 5.5, gain = 1) {
      airRings.spawn(V(at.x, at.y + 0.35, at.z), UP, size, { life: 0.42, gain });
    },
    /** Register a newly fired Constellation circle so it flashes & expands briefly after firing. */
    fireCircle(pos, aimDir, foeSide = false) {
      firedCircles.push({ p: pos.clone(), d: aimDir.clone().normalize(), born: clock - 0.18, fired: clock, foe: foeSide ? 1 : 0 });
      if (firedCircles.length > 16) firedCircles.shift();
    },
    /** Register a sweeping 3D golden Cleave slash animation. */
    slashWave(origin, dir, reach, halfW, foeSide = false) {
      cleaveFlashes.push({ at: origin.clone(), dir: dir.clone().normalize(), reach, halfW, t: 0, dur: 0.24, foe: foeSide ? 1 : 0 });
      if (cleaveFlashes.length > 4) cleaveFlashes.shift();
      airRings.spawn(origin.clone().addScaledVector(dir, 2.5), dir, 3.2, { life: 0.32, gain: 0.85 });
    },
    /** Register an expanding Singularity collapse ring. */
    holeCollapse(at) {
      const w = holeWavePool.reduce((a, b) => (a.t > b.t ? a : b));
      w.t = 0; w.at.copy(at);
      airRings.spawn(at.clone(), UP, 6.2, { life: 0.45, gain: 0.95 });
    },
    /** Update & synchronize all active 3D Duel spell visuals. */
    update(dt, { bolts, hazards, wizards, camera, circleSlots }) {
      clock += dt;
      circleMat.uniforms.uNow.value = clock;
      airRings.update(dt);
      hitSparks.update(dt);

      // 1. Vermilion & Constellation 3D projectile orbs
      let vi = 0, si = 0;
      for (const b of bolts) {
        if (b.kind === 'vermilion' && vi < vermilionOrbs.length) {
          const g = vermilionOrbs[vi++];
          g.visible = true; g.position.copy(b.p); g.scale.setScalar(b.back ? 0.32 : 0.24);
        } else if (b.kind === 'star' && si < starOrbs.length) {
          const g = starOrbs[si++];
          g.visible = true; g.position.copy(b.p); g.scale.setScalar(b.back ? 0.24 : 0.19);
          tmp.copy(b.v).normalize();
          qTmp.setFromUnitVectors(FWD, tmp);
          g.quaternion.copy(qTmp);
        }
      }
      for (; vi < vermilionOrbs.length; vi++) vermilionOrbs[vi].visible = false;
      for (; si < starOrbs.length; si++) starOrbs[si].visible = false;

      // 2. Constellation floating 3D magic circles (charging + recently fired)
      for (let i = firedCircles.length - 1; i >= 0; i--) if (clock - firedCircles[i].fired > 0.38) firedCircles.splice(i, 1);
      let ci = 0;
      const writeCircle = (p, d, born, fired, foeFlag, size) => {
        if (ci >= CIRCLE_POOL) return;
        tmp2.crossVectors(UP, d);
        if (tmp2.lengthSq() < 1e-4) tmp2.set(1, 0, 0); else tmp2.normalize();
        tmp3.crossVectors(d, tmp2).normalize();
        cC.array.set([p.x, p.y, p.z], ci * 3);
        cR.array.set([tmp2.x, tmp2.y, tmp2.z], ci * 3);
        cU.array.set([tmp3.x, tmp3.y, tmp3.z], ci * 3);
        cS.array.set([born, fired, foeFlag, size], ci * 4);
        ci++;
      };
      for (const slot of circleSlots ?? []) writeCircle(slot.p, slot.d, clock - slot.age, -99, slot.foe ? 1 : 0, 1.0);
      for (const fc of firedCircles) writeCircle(fc.p, fc.d, fc.born, fc.fired, fc.foe, 1.05);
      for (let k = ci; k < CIRCLE_POOL; k++) cS.array[k * 4] = -99;
      cC.needsUpdate = cR.needsUpdate = cU.needsUpdate = cS.needsUpdate = true;

      // 3. Zeus's Spear (windup in hand + flying arc + planted in ground)
      let spi = 0;
      const lookIdx = Math.floor(clock * 18) % 3;
      const placeSpear = (from, to, scaleW = 1) => {
        if (spi >= spears.length) return;
        const sp = spears[spi++];
        const len = Math.max(1.2, from.distanceTo(to));
        tmp.subVectors(to, from).normalize();
        sp.lance.visible = true;
        sp.lance.position.copy(from).lerp(to, 0.5);
        sp.lance.quaternion.setFromUnitVectors(UP, tmp);
        sp.lance.scale.set(scaleW, len, scaleW);
        sp.looks.forEach((g, idx) => { g.visible = idx === lookIdx; });
        for (const m of sp.mats) m.uniforms.uT.value = clock;
      };
      for (const w of wizards) {
        if (w.gather >= 0 && w.kit.heavy === 'spear') {
          const g = Math.min(1, w.gather);
          const hand = tmp2.set(w.feet.x, w.feet.y + 2.35, w.feet.z);
          tmp3.subVectors(w.circle, hand).normalize();
          const tail = hand.clone().addScaledVector(tmp3, -(0.6 + 0.8 * g));
          const head = hand.clone().addScaledVector(tmp3, 1.4 + 2.0 * g);
          placeSpear(tail, head, 0.85 + 0.35 * g);
        }
      }
      for (const h of hazards) {
        if (h.kind === 'spearFly') {
          const f = Math.min(1, Math.max(0, h.t / h.fly));
          const arcY = Math.sin(Math.PI * f) * 4.5;
          const head = V().lerpVectors(h.from, h.at, f); head.y += arcY;
          const prevF = Math.max(0, f - 0.16);
          const prev = V().lerpVectors(h.from, h.at, prevF); prev.y += Math.sin(Math.PI * prevF) * 4.5;
          tmp3.subVectors(head, prev).normalize();
          const tail = head.clone().addScaledVector(tmp3, -3.6);
          placeSpear(tail, head, 1.1);
        } else if (h.kind === 'spear') {
          const pulse = 1 + 0.18 * Math.sin(clock * 28);
          placeSpear(V(h.at.x, h.at.y + 4.8, h.at.z), V(h.at.x, h.at.y - 0.15, h.at.z), 1.15 * pulse);
        }
      }
      for (; spi < spears.length; spi++) spears[spi].lance.visible = false;

      // 4. Cleave 3D terrain-following ribbons (telegraph + active slash wave)
      let cli = 0;
      for (const h of hazards) {
        if (h.kind !== 'cleave' || cli >= cleavePool.length) continue;
        const slot = cleavePool[cli++];
        const k = Math.min(1, Math.max(0, h.t / h.fuse));
        layCleaveRibbon(slot, h.at, h.dir, h.reach, h.halfW, 0.95);
        slot.mat.uniforms.uT.value = clock;
        slot.mat.uniforms.uProg.value = k;
        slot.mat.uniforms.uSlash.value = 0;
        slot.mat.uniforms.uFade.value = 0.75 + 0.25 * k;
        slot.mat.uniforms.uFoe.value = h.by.who === 'foe' ? 1 : 0;
        slot.mesh.visible = true;
      }
      for (let i = cleaveFlashes.length - 1; i >= 0; i--) {
        const cf = cleaveFlashes[i];
        cf.t += dt;
        if (cf.t >= cf.dur) { cleaveFlashes.splice(i, 1); continue; }
        if (cli >= cleavePool.length) continue;
        const slot = cleavePool[cli++];
        const k = cf.t / cf.dur;
        layCleaveRibbon(slot, cf.at, cf.dir, cf.reach, cf.halfW * 1.25, 1.0);
        slot.mat.uniforms.uT.value = clock;
        slot.mat.uniforms.uProg.value = k;
        slot.mat.uniforms.uSlash.value = 1;
        slot.mat.uniforms.uFade.value = 1 - k * 0.65;
        slot.mat.uniforms.uFoe.value = cf.foe;
        slot.mesh.visible = true;
      }
      for (; cli < cleavePool.length; cli++) cleavePool[cli].mesh.visible = false;

      // 5. Earth Pillars — 3D rising/standing rock spikes
      let pi = 0;
      for (const h of hazards) {
        if (h.kind !== 'pillar' || !h.erupted || pi >= pillarPool.length) continue;
        const slot = pillarPool[pi++];
        const age = h.t - h.fuse;
        const rise = Math.min(1, age / 0.14);
        const sink = age > h.linger - 0.18 ? Math.max(0, 1 - (age - (h.linger - 0.18)) / 0.18) : 1;
        const hScale = (1 - (1 - rise) ** 3) * sink;
        slot.g.visible = hScale > 0.02;
        slot.g.position.set(h.at.x, h.at.y - 0.25, h.at.z);
        slot.rock.scale.set(1.05, Math.max(0.05, hScale), 1.05);
        slot.rock.rotation.y = h.seed ?? 0;
        slot.base.scale.setScalar(1.0 + 0.25 * (1 - sink));
      }
      for (; pi < pillarPool.length; pi++) pillarPool[pi].g.visible = false;

      // 6. Singularity — Black hole sphere + accretion disc + collapse wave
      let hi = 0;
      for (const h of hazards) {
        if (h.kind !== 'singularity' || hi >= holeRigs.length) continue;
        const hr = holeRigs[hi++];
        const k = Math.min(1, Math.max(0, h.t / h.fuse));
        const open = Math.min(1, h.t / 0.22);
        const s = (0.25 + 0.75 * open) * 0.78 * (1 + 0.09 * Math.sin(clock * 8));
        hr.rig.visible = true;
        hr.rig.position.copy(h.at);
        hr.rig.scale.setScalar(s);
        // Gentle accretion-disc tilt (~22° toward viewer) so it reads like a hovering black hole, not a vertical wall
        if (camera) {
          tmp.subVectors(camera.position, h.at).setY(0);
          if (tmp.lengthSq() > 1e-4) tmp.normalize().multiplyScalar(0.38);
          tmp.y = 1.0;
          tmp.normalize();
          hr.rig.quaternion.setFromUnitVectors(UP, tmp);
        }
        hr.disc.material.uniforms.uAge.value = clock * 1.4;
        hr.disc.material.uniforms.uOn.value = open * (0.9 + 0.35 * k);
        hr.band.material.uniforms.uOn.value = open * (0.85 + 0.4 * k);
      }
      for (; hi < holeRigs.length; hi++) holeRigs[hi].rig.visible = false;

      for (const w of holeWavePool) {
        if (w.t > 0.48) { w.m.visible = false; continue; }
        w.t += dt;
        const p = Math.min(1, w.t / 0.48);
        w.m.visible = p < 1;
        w.m.position.set(w.at.x, w.at.y, w.at.z);
        w.m.scale.setScalar(1.2 + 7.2 * (1 - (1 - p) ** 3));
        w.m.material.uniforms.uOn.value = (1 - p) * 1.25;
      }
    },
    clear() {
      airRings.clear(); hitSparks.clear();
      firedCircles.length = 0; cleaveFlashes.length = 0;
      for (const g of vermilionOrbs) g.visible = false;
      for (const g of starOrbs) g.visible = false;
      for (const s of spears) s.lance.visible = false;
      for (const c of cleavePool) c.mesh.visible = false;
      for (const p of pillarPool) p.g.visible = false;
      for (const h of holeRigs) h.rig.visible = false;
      for (const w of holeWavePool) { w.t = 9; w.m.visible = false; }
      cS.array.fill(-99); cS.needsUpdate = true;
    },
  };
}
