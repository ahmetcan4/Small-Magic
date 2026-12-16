// What hangs in the air of Release Recollection (rose.js), and what the light does: cold lying along the ground, diamond
// dust, the frost flower under the caster's palm, what is drunk on its way to whom it goes to, and the day itself.
//
// All of it is a function of a few clocks. The dust has its own (`drift`), so that it can be stopped where it hangs while
// everything else goes on.
import * as THREE from 'three';
import { AIR } from './air.js';
import { WAVE } from './rose-plants.js';

const ADD = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
const OVER = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
const LAYERS = 5, DUST = 3200, MOTES = 640, TAIL = 20, GLASS = 12000;
const GROUND_Y = 'float gY(vec2 xz) { return texture2D(tHeight, (xz - uMap.xy) * uMap.z).r; }\n';

export function createRoseAir({ air, world, scene, thrift = () => false }) {
  const U = air.uniforms, R = Math.random;
  const own = {
    uMist: { value: new THREE.Vector4(0, 0, 1, 0) }, // where its middle is, how far it lies, how thick
    uDrift: { value: 0 }, uWater: { value: world.water ?? -99 },
    uDust: { value: 0 }, uGlint: { value: 1 }, uPx: { value: 720 },
    uFlower: { value: new THREE.Vector4(0, 0, 1, 0) }, uFlowerT: { value: 0 }, uFlowerRose: { value: 0 },
    uFed: { value: -1 }, uTo: { value: [new THREE.Vector3(), new THREE.Vector3()] }, uGlass: { value: -1 }, uFrom: { value: new THREE.Vector3() },
    uShaft: { value: new THREE.Vector4(0, 0, 0, 1) }, uShaftUp: { value: new THREE.Vector3(0, 1, 0) }, uShaftK: { value: 0 },
    uCorona: { value: new THREE.Vector4(0, 0, 0, 1) }, uCoronaK: { value: 0 },
    uAuroraK: { value: 0 },
    uWave: { value: new THREE.Vector4(0, 0, 0, 0) }, // xyz = center, w = radius (m); uWaveK = alpha
    uWaveK: { value: 0 },
  };
  const uniforms = { ...U, ...own };

  // ---- cold, lying on the ground: sheets of it one over another, each put on the land's own height, that the land's
  // swells stand out of and that fills its hollows. It creeps outward from the middle
  const mist = (() => {
    const RAD = 40, SEG = 64, pos = [], idx = [];
    for (let l = 0; l < LAYERS; l++) { const b = pos.length / 3; for (let i = 0; i <= RAD; i++) for (let j = 0; j <= SEG; j++) { const r = (i / RAD) ** 1.5, a = (j / SEG) * Math.PI * 2; pos.push(Math.cos(a) * r, l / (LAYERS - 1), Math.sin(a) * r); } for (let i = 0; i < RAD; i++) for (let j = 0; j < SEG; j++) { const a = b + i * (SEG + 1) + j, c = a + SEG + 1; idx.push(a, a + 1, c, a + 1, c + 1, c); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      ...OVER, side: THREE.DoubleSide, uniforms,
      vertexShader: AIR + GROUND_Y + /* glsl */ `
        uniform vec4 uMist; uniform float uWater; varying vec3 vW; varying float vL; varying float vD;
        void main() {
          vec2 xz = uMist.xy + position.xz * uMist.z; float g = max(gY(xz), uWater);
          vec3 p = vec3(xz.x, g + 0.1 + 1.25 * position.y * position.y + 0.1 * position.y, xz.y);
          vW = p; vL = position.y; vD = length(position.xz); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: AIR + /* glsl */ `
        uniform vec4 uMist; uniform float uDrift; varying vec3 vW; varying float vL; varying float vD;
        void main() {
          vec2 q = vW.xz - uMist.xy, o = q / max(length(q), 0.5);
          float n = aNoise(vW.xz * 0.16 - o * uDrift * 0.16 + vL * 3.0) * 0.55 + aNoise(vW.xz * 0.45 - o * uDrift * 0.3 + vL * 9.0) * 0.3 + aNoise(vW.xz * 1.3 - o * uDrift * 0.42) * 0.15;
          float a = smoothstep(0.36 + 0.3 * vL, 0.82, n) * (1.0 - smoothstep(0.72, 1.0, vD + 0.2 * (n - 0.5))) * (1.0 - 0.6 * vL);
          // (not in the eye: it thins out close by, or it would be a sheet across the view)
          float d = distance(vW, cameraPosition); a *= smoothstep(0.6, 5.0, d);
          vec3 v = (vW - cameraPosition) / max(d, 0.01);
          vec3 c = mix(uSkyCol * 1.15 + uSunCol * 0.2, uSunCol * 0.95 + uSkyCol * 0.5, 0.3 + 0.5 * pow(max(dot(v, uSun), 0.0), 3.0));
          gl_FragColor = vec4(air(c + lamps(vW) * 0.5, vW), a * 0.42 * uMist.w);
        }`,
    }));
    m.frustumCulled = false; m.renderOrder = 4; m.visible = false; scene.add(m); return m;
  })();

  // ---- diamond dust: flat grains of ice too small to see but when one faces the sun
  const dust = (() => {
    const p = new Float32Array(DUST * 3), s = new Float32Array(DUST * 4);
    for (let i = 0; i < DUST; i++) { p.set([R(), R(), R()], i * 3); s.set([R(), R(), R(), R()], i * 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 4));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({
      ...ADD, uniforms,
      vertexShader: AIR + GROUND_Y + /* glsl */ `
        uniform float uDrift; uniform float uDust; uniform float uGlint; uniform float uPx; attribute vec4 aS; varying vec3 vC;
        void main() {
          vec3 box = vec3(30.0, 14.0, 30.0), q = position * box + vec3(sin(uDrift * 0.5 + aS.x * 40.0) * 0.5 + uDrift * 0.22, -uDrift * (0.16 + 0.3 * aS.y), cos(uDrift * 0.43 + aS.z * 40.0) * 0.5 + uDrift * 0.1);
          vec3 lo = cameraPosition - box * 0.5, w = lo + mod(q - lo, box); float d = distance(w, cameraPosition);
          float here = rimeAt(vec3(w.x, uHoarB.y, w.z)) * smoothstep(0.0, 0.3, w.y - gY(w.xz)) * smoothstep(0.35, 1.2, d) * (1.0 - smoothstep(9.0, 15.0, d));
          // (each turns as it falls, and flashes only at one turn of it)
          vec3 n = normalize(vec3(sin(aS.x * 60.0 + uDrift * (1.3 + aS.w)), 1.2 + cos(aS.y * 50.0 + uDrift * 1.7), cos(aS.z * 70.0 + uDrift * (1.1 + aS.x)))), v = normalize(cameraPosition - w);
          float sp = pow(abs(dot(normalize(v + uSun), n)), 60.0) * uGlint;
          vC = (uSkyCol * 0.5 + uSunCol * 0.4) * 0.35 + (uSunCol * 2.2 + vec3(0.2, 0.5, 1.2)) * sp * 2.4; vC *= here * uDust;
          vec4 c = viewMatrix * vec4(w, 1.0); gl_Position = projectionMatrix * c; gl_PointSize = clamp(uPx * (0.007 + 0.006 * aS.w + 0.012 * sp) / max(-c.z, 0.2), 1.3, 7.0);
          if (here * uDust < 0.01) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
        }`,
      fragmentShader: 'varying vec3 vC; void main() { vec2 q = abs(gl_PointCoord * 2.0 - 1.0); float core = exp(-dot(q, q) * 7.5), star = exp(-(q.x * 7.0 + q.y * 1.1)) + exp(-(q.y * 7.0 + q.x * 1.1)); float a = clamp(core + star * 0.42, 0.0, 1.0) * (1.0 - smoothstep(0.65, 1.0, length(q))); gl_FragColor = vec4(vC * (0.75 + core * 0.85), a); }',
    }));
    m.frustumCulled = false; m.renderOrder = 9; m.visible = false; scene.add(m); return m;
  })();

  // ---- the frost mandala: under the palm, an intricate SAO Sacred-Art crystalline snowflake lattice framed by rotating
  // hairline filigree rings; on Release Recollection it transforms into a luminous 8-tier geometric Blue Rose mandala
  const flower = (() => {
    const g = new THREE.PlaneGeometry(2, 2, 48, 48).rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      ...ADD, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms,
      vertexShader: AIR + GROUND_Y + 'uniform vec4 uFlower; varying vec2 vQ; varying vec3 vW; void main() { vec2 xz = uFlower.xy + position.xz * uFlower.z; vQ = position.xz; vW = vec3(xz.x, gY(xz) + 0.08, xz.y); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }',
      fragmentShader: AIR + /* glsl */ `
        uniform vec4 uFlower; uniform float uFlowerT; uniform float uFlowerRose; varying vec2 vQ; varying vec3 vW;
        float seg(vec2 p, vec2 a, vec2 b) { vec2 d = b - a, q = p - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0.0, 1.0)); }
        void main() {
          float r = length(vQ), a = atan(vQ.y, vQ.x); if (r > 1.0) discard;
          float px = fwidth(r) + 0.0012, got = uFlowerT;
          // hairline concentric sacred-art rings + rotating crystalline tick marks
          float ring1 = 1.0 - smoothstep(0.0022, 0.0022 + px * 1.4, abs(r - 0.92));
          float ring2 = 1.0 - smoothstep(0.0018, 0.0018 + px * 1.4, abs(r - 0.86));
          float ring3 = 1.0 - smoothstep(0.0016, 0.0016 + px * 1.4, abs(r - 0.52));
          float ticks = (1.0 - smoothstep(0.002, 0.002 + px * 1.5, abs(sin((a + uNow * 0.14) * 18.0)) * r * 0.14)) * smoothstep(0.855, 0.865, r) * (1.0 - smoothstep(0.915, 0.925, r));
          float rings = (ring1 * 0.95 + ring2 * 0.6 + ring3 * 0.45 + ticks * 0.7) + 0.18 * exp(-abs(r - 0.92) * 34.0);
          // 6-fold dendritic frost crystal lattice
          float s = mod(a + 0.5236, 1.0472) - 0.5236; vec2 p = vec2(cos(s), abs(sin(s))) * r;
          float d = seg(p, vec2(0.0), vec2(0.86, 0.0)) - 0.0038;
          for (int i = 0; i < 7; i++) {
            float f = 0.16 + float(i) * 0.1, l = 0.28 * sin(3.1416 * (f * 0.92 + 0.08)) * (0.68 + 0.55 * fract(float(i) * 0.618));
            vec2 b = vec2(f, 0.0), e = b + vec2(0.5, 0.866) * l;
            d = min(d, seg(p, b, e) - 0.0028);
            vec2 m2 = mix(b, e, 0.55); d = min(d, seg(p, m2, m2 + vec2(l * 0.36, 0.0)) - 0.0018);
          }
          // hexagonal diamond core star
          float hex = abs(max(p.x * 0.866 + p.y * 0.5, p.y) - 0.16);
          float ice = (1.0 - smoothstep(0.0, px * 1.5, d)) + (1.0 - smoothstep(0.002, 0.002 + px * 1.5, hex)) * 0.85 + 0.25 * exp(-max(d, 0.0) * 48.0);
          // 7-tier geometric blue rose mandala
          float rose = 0.0;
          for (int i = 0; i < 7; i++) {
            float fi = float(i), R = 0.11 + fi * 0.118, k = 3.0 + fi, ph = (a - uNow * 0.06 * (mod(fi, 2.0) * 2.0 - 1.0)) * k * 0.5 + fi * 2.4;
            float lip = R * (0.82 + 0.2 * abs(cos(ph))), w = abs(r - lip);
            rose += (1.0 - smoothstep(0.0024, 0.0024 + px * 1.5, w)) + 0.22 * exp(-w * 54.0);
          }
          float pat = mix(ice, rose, uFlowerRose) + rings * 0.85;
          float front = smoothstep(0.0, 0.08, got * 1.1 - r), q1 = (got * 1.1 - r - 0.03) * 18.0, tip = exp(-q1 * q1) * step(got, 0.985);
          // soft inner radial crystal glow beneath the palm
          float coreGlow = exp(-r * r * 14.0) * 0.45 * front;
          vec3 col = mix(vec3(0.32, 0.72, 1.55), vec3(0.88, 0.96, 1.45), clamp(pat * 0.45 + tip * 0.8, 0.0, 1.0)) * (0.65 + 1.55 * tip);
          gl_FragColor = vec4(col, clamp(pat * front + coreGlow, 0.0, 1.35) * uFlower.w * (1.0 - smoothstep(0.92, 1.0, r)));
        }`,
    }));
    m.frustumCulled = false; m.renderOrder = 5; m.visible = false; scene.add(m); return m;
  })();

  // ---- what is drunk: continuous luminous ribbons of Sacred Power spiraling out of the frozen victim's chest right up
  // into the heart of the Great Rose, and flowing from blooming roses across the garden back to the caster
  const motes = (() => {
    const n = MOTES * TAIL, at = new Float32Array(n * 4), b = new Float32Array(n * 4), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('aAt', new THREE.BufferAttribute(at, 4)); g.setAttribute('aB', new THREE.BufferAttribute(b, 4)); g.setDrawRange(0, 0);
    const m = new THREE.Points(g, new THREE.ShaderMaterial({
      ...ADD, uniforms,
      // aAt: from where, and when. aB: how long it takes, a number of its own, which of the two it goes to, how far back in its thread
      vertexShader: AIR + /* glsl */ `
        uniform float uFed; uniform vec3 uTo[2]; uniform float uPx; attribute vec4 aAt; attribute vec4 aB; varying vec3 vC; varying float vHead;
        void main() {
          float frac = aB.w / ${(TAIL - 1).toFixed(1)};
          float t = (uFed - aAt.w) / aB.x - frac * 0.1, h = aB.y; vec3 A = aAt.xyz, B = aB.z < 0.5 ? uTo[0] : uTo[1];
          if (uFed < 0.0 || t <= 0.0 || t >= 1.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); gl_PointSize = 0.0; return; }
          float u = t * t * (2.2 - 1.2 * t), w = 1.0 - u; vec3 d = B - A, side = normalize(cross(d, vec3(0.0, 1.0, 0.0)) + 1e-3); float L = length(d);
          vec3 p;
          if (aB.z > 0.5) {
            // victim -> Great Rose: continuous helical ribbons of Sacred Power visibly drawn from the frozen torso into the Great Rose heart
            float ang = h * 6.2832 + u * (5.2 + 3.0 * fract(h * 7.1));
            float rad = sin(u * 3.1416) * (0.42 + 0.78 * fract(h * 3.7)) * (1.0 - 0.55 * u);
            vec3 spine = mix(A, B, u) + vec3(0.0, sin(u * 3.1416) * 0.45, 0.0);
            p = spine + vec3(cos(ang) * rad, 0.0, sin(ang) * rad);
          } else {
            // garden roses -> caster: silky luminous threads skimming above the blooming rose field
            vec3 C1 = A + vec3(0.0, 1.15 + L * (0.1 + 0.18 * h), 0.0) + side * (fract(h * 7.3) - 0.5) * L * 0.48;
            vec3 C2 = B + vec3(0.0, 0.55 + 1.3 * fract(h * 3.1), 0.0) - side * (fract(h * 7.3) - 0.5) * 1.5;
            p = A * w * w * w + C1 * 3.0 * w * w * u + C2 * 3.0 * w * u * u + B * u * u * u;
            p += vec3(sin(t * 17.0 + h * 40.0), cos(t * 15.0 + h * 60.0), sin(t * 21.0 + h * 80.0)) * 0.06 * (1.0 - u);
          }
          // brilliant diamond-white core as life leaves the victim, shifting to pure sapphire-cyan along the silky ribbon tail (clamped pow -> zero NaN!)
          vec3 whiteCore = vec3(1.65, 2.1, 2.85), cyanTail = vec3(0.24, 0.72, 2.35);
          float tailFade = pow(max(1.0 - frac, 1e-4), 1.65) * step(frac, 0.999), env = smoothstep(0.0, 0.1, t) * (1.0 - smoothstep(0.9, 1.0, t));
          vec3 col = aB.z > 0.5 ? mix(whiteCore, cyanTail, smoothstep(0.05, 0.75, frac) * 0.78 + u * 0.18) : mix(cyanTail, whiteCore, smoothstep(0.35, 0.95, u) * (1.0 - 0.5 * frac));
          vC = col * env * tailFade * (aB.z > 0.5 ? 1.05 : 0.75);
          vHead = step(aB.w, 0.5);
          vec4 c = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * c;
          gl_PointSize = clamp(uPx * (0.044 + 0.032 * fract(h * 11.0)) * (1.0 - 0.58 * frac) * (1.0 + 0.42 * vHead) / max(-c.z, 0.3), 1.8, 26.0);
        }`,
      fragmentShader: 'varying vec3 vC; varying float vHead; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float r = length(q); if (r > 1.0) discard; float star = vHead * (exp(-(abs(q.x) * 8.0 + abs(q.y) * 1.4)) + exp(-(abs(q.y) * 8.0 + abs(q.x) * 1.4))) * 0.65; gl_FragColor = vec4(vC * (0.85 + 1.65 * exp(-r * r * 14.0) + star), clamp(pow(max(1.0 - r, 1e-4), 2.0) + star * 0.35, 0.0, 1.0)); }',
    }));
    m.frustumCulled = false; m.renderOrder = 10; m.visible = false; scene.add(m);
    let k = 0;
    return {
      mesh: m, get n() { return k; },
      clear() { k = 0; g.setDrawRange(0, 0); },
      add(p, when, lasts, to) { if (k >= MOTES) return; const h = R(); for (let i = 0; i < TAIL; i++) { const o = (k * TAIL + i) * 4; at.set([p.x, p.y, p.z, when], o); b.set([lasts, h, to, i], o); } k++; },
      ready() { g.attributes.aAt.needsUpdate = g.attributes.aB.needsUpdate = true; g.setDrawRange(0, k * TAIL); },
    };
  })();

  // ---- what all of it is, once it has broken: diamond-crystal dust & glittering ice shards swirling up into the moonlight
  const glass = (() => {
    const at = new Float32Array(GLASS * 3), s = new Float32Array(GLASS * 4), g = new THREE.BufferGeometry(); for (let i = 0; i < s.length; i++) s[i] = R();
    g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 4)); g.setDrawRange(0, 0);
    const m = new THREE.Points(g, new THREE.ShaderMaterial({
      ...ADD, uniforms,
      vertexShader: AIR + GROUND_Y + /* glsl */ `
        uniform float uGlass; uniform vec3 uFrom; uniform float uPx; attribute vec4 aS; varying vec3 vC;
        void main() {
          float t = uGlass < 0.0 ? -1.0 : uGlass - distance(position, uFrom) / ${WAVE}.0 - 0.05 * aS.z; vec3 o = normalize(vec3(position.x - uFrom.x, 0.0, position.z - uFrom.z) + 1e-3);
          vec3 tang = vec3(-o.z, 0.0, o.x);
          float dr = 1.7 + 2.1 * aS.x, kt = (1.0 - exp(-dr * t)) / dr, up = (0.16 + 0.65 * aS.y * aS.y) * max(t - 0.55, 0.0), lasts = 4.6 + 6.8 * aS.w;
          vec3 v = o * (2.4 + 11.5 * aS.y * aS.y) + tang * (1.2 + 3.4 * aS.z) + (aS.xzw - 0.5) * 8.5 + vec3(0.0, 2.4 + 5.8 * aS.w, 0.0);
          vec3 p = position + v * kt + vec3(uWind.x * 0.45 * t, up, uWind.y * 0.45 * t);
          p += vec3(sin(t * 1.1 + aS.x * 40.0), 0.0, cos(t * 0.9 + aS.z * 40.0)) * 0.42 * smoothstep(0.4, 2.8, t); p.y = max(p.y, gY(p.xz) + 0.04);
          vec3 n = normalize(vec3(sin(aS.x * 60.0 + t * (3.2 + 4.2 * aS.w)), cos(aS.y * 50.0 + t * 3.9), cos(aS.z * 70.0 + t * (2.2 + 3.2 * aS.x)))), e = normalize(cameraPosition - p);
          float sp = pow(abs(dot(normalize(e + uSun), n)), 22.0), new_ = exp(-max(t, 0.0) * 4.5), d = distance(p, cameraPosition), on = step(0.0, t) * (1.0 - smoothstep(0.55, 1.0, t / lasts)) * smoothstep(0.55, 2.2, d);
          vC = (vec3(0.18, 0.36, 0.72) + vec3(1.15, 1.55, 2.45) * (sp * 3.6 + new_ * 1.35)) * on;
          vec4 c = viewMatrix * vec4(p, 1.0); gl_Position = on < 0.01 ? vec4(0.0, 0.0, 2.0, 1.0) : projectionMatrix * c; gl_PointSize = clamp(uPx * (0.016 + 0.026 * aS.x * aS.x + 0.036 * sp) * (1.0 + new_) / max(-c.z, 0.2), 1.4, 12.0);
        }`,
      fragmentShader: 'varying vec3 vC; void main() { vec2 q = abs(gl_PointCoord * 2.0 - 1.0); float dia = 1.0 - smoothstep(0.08, 0.95, q.x + q.y); float cross_ = exp(-(q.x * 7.5 + q.y * 1.1)) + exp(-(q.y * 7.5 + q.x * 1.1)); float a = clamp(dia + cross_ * 0.45, 0.0, 1.0); gl_FragColor = vec4(vC * (0.65 + dia * 1.1 + cross_ * 0.5), a); }',
    }));
    m.frustumCulled = false; m.renderOrder = 9; m.visible = false; scene.add(m);
    return { mesh: m, /** laid where `place` says, a place at a time */ lay(n, place) { const p = new THREE.Vector3(); for (let i = 0; i < Math.min(n, GLASS); i++) { place(p, i); at.set([p.x, p.y, p.z], i * 3); } g.attributes.position.needsUpdate = true; g.setDrawRange(0, Math.min(n, GLASS)); }, clear() { g.setDrawRange(0, 0); } };
  })();

  // ---- heavenly volumetric moonbeam pillar descending onto the Great Rose, with a focused diamond-silver core and silky caustic curtains
  const shaft = (() => {
    const g = new THREE.CylinderGeometry(1, 1, 1, 56, 12, true), m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      ...ADD, side: THREE.DoubleSide, uniforms,
      vertexShader: AIR + /* glsl */ `uniform vec4 uShaft; uniform vec3 uShaftUp; varying vec3 vW; varying vec3 vNn; varying vec2 vA;
        void main() {
          vec3 U = normalize(uShaftUp), X = normalize(cross(U, vec3(0.0, 0.0, 1.0))), Z = cross(X, U); float h = position.y + 0.5, r = uShaft.w * (0.92 + 1.75 * h);
          vec3 o = X * position.x + Z * position.z; vW = uShaft.xyz + U * h * 36.0 * uShaft.w + o * r; vNn = o; vA = vec2(atan(position.z, position.x), h); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
        }`,
      fragmentShader: AIR + /* glsl */ `uniform float uShaftK; uniform float uDrift; uniform vec3 uShaftUp; varying vec3 vW; varying vec3 vNn; varying vec2 vA;
        void main() {
          vec3 v = normalize(cameraPosition - vW), U = normalize(uShaftUp); v = normalize(v - U * dot(v, U)); float f = abs(dot(normalize(vNn), v));
          float s1 = aNoise(vec2(vA.x * 3.6 + 9.0, uNow * 0.14 - vA.y * 0.6)) * 0.6 + aNoise(vec2(vA.x * 11.0 - 4.0, uNow * 0.24 + 7.0)) * 0.4;
          float outer = pow(max(f, 1e-4), 3.0) * (0.45 + 0.6 * smoothstep(0.28, 0.82, s1));
          float core = pow(max(f, 1e-4), 9.0) * 0.55;
          float env = smoothstep(0.0, 0.12, vA.y) * pow(max(1.0 - vA.y, 1e-4), 1.95) * (1.0 - smoothstep(0.95, 1.0, vA.y)) * smoothstep(2.0, 8.0, distance(vW, cameraPosition));
          vec3 col = mix(vec3(0.3, 0.58, 1.2), vec3(0.76, 0.9, 1.28), clamp(core * 1.4, 0.0, 1.0));
          gl_FragColor = vec4(col * (outer * 0.2 + core * 0.14) * env * uShaftK, 1.0);
        }`,
    }));
    m.frustumCulled = false; m.renderOrder = 6; m.visible = false; scene.add(m); return m;
  })();

  // ---- gossamer crystalline frost-rose halo hovering softly around the Great Rose (organic ice filigree, never chunky sci-fi rings)
  const corona = (() => {
    const g = new THREE.PlaneGeometry(2, 2, 1, 1).rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      ...ADD, side: THREE.DoubleSide, uniforms,
      vertexShader: /* glsl */ `uniform vec4 uCorona; varying vec2 vP;
        void main() { vP = position.xz; vec3 w = uCorona.xyz + vec3(position.x * uCorona.w, 0.0, position.z * uCorona.w); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
      fragmentShader: AIR + /* glsl */ `uniform float uCoronaK; varying vec2 vP;
        void main() {
          float r = length(vP), a = atan(vP.y, vP.x); if (r > 1.0) discard;
          float px = fwidth(r) + 0.0018;
          // gossamer scalloped 6-petal frost lace + hairline outer frost thread + 6 delicate diamond star-points
          float laceR = 0.78 + 0.09 * abs(cos((a + uNow * 0.11) * 3.0));
          float lace2R = 0.68 + 0.07 * abs(cos((a - uNow * 0.08) * 3.0 + 1.5708));
          float hair = 1.0 - smoothstep(0.0022, 0.0022 + px * 1.6, abs(r - 0.9));
          float lace = (1.0 - smoothstep(0.0025, 0.0025 + px * 1.8, abs(r - laceR))) * 0.85 + (1.0 - smoothstep(0.002, 0.002 + px * 1.8, abs(r - lace2R))) * 0.55;
          float mist = exp(-abs(r - laceR) * 28.0) * 0.24 + exp(-abs(r - 0.9) * 34.0) * 0.14;
          float stars = pow(max(1e-4, cos((a + uNow * 0.11) * 6.0)), 28.0) * exp(-abs(r - 0.9) * 24.0) * 1.15;
          float v = (hair * 0.45 + lace * 0.62 + mist + stars) * uCoronaK * 0.55;
          gl_FragColor = vec4(vec3(0.55, 0.86, 1.42) * v, 1.0);
        }`,
    }));
    m.frustumCulled = false; m.renderOrder = 7; m.visible = false; scene.add(m); return m;
  })();

  // ---- subtle celestial polar diamond-ice aurora breathing across the upper midnight-sapphire sky vault (clamped pow -> zero seam!)
  const aurora = (() => {
    const g = new THREE.CylinderGeometry(280, 340, 145, 72, 8, true);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      ...ADD, side: THREE.BackSide, depthTest: true, uniforms,
      vertexShader: /* glsl */ `varying vec2 vUv;
        void main() { vUv = uv; vec3 w = cameraPosition + vec3(position.x, position.y + 82.0, position.z); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
      fragmentShader: AIR + /* glsl */ `uniform float uAuroraK; varying vec2 vUv;
        void main() {
          float y = clamp(vUv.y, 0.0, 1.0), ang = vUv.x * 6.2832;
          float wave = sin(ang * 3.0 + uNow * 0.1) * 0.22 + sin(ang * 7.0 - uNow * 0.07) * 0.14;
          float curtain = aNoise(vec2(ang * 4.2 + wave * 3.0, uNow * 0.05)) * 0.58 + aNoise(vec2(ang * 12.0 - uNow * 0.08, y * 1.3)) * 0.42;
          float streaks = smoothstep(0.42, 0.88, curtain) * smoothstep(0.04, 0.32, y) * pow(max(1.0 - y, 1e-4), 1.85) * (1.0 - smoothstep(0.9, 1.0, y));
          // strictly glacial sapphire, ice-cyan, and diamond silver — never neon green
          vec3 col = mix(vec3(0.08, 0.28, 0.82), vec3(0.52, 0.84, 1.35), smoothstep(0.18, 0.72, y));
          gl_FragColor = vec4(col * streaks * 0.22 * uAuroraK, 1.0);
        }`,
    }));
    m.frustumCulled = false; m.renderOrder = 2; m.visible = false; scene.add(m); return m;
  })();

  // ---- sleek fixed-width expanding crystalline refraction shockwave sweeping across the garden at BEAT.end
  const waveRing = (() => {
    const g = new THREE.RingGeometry(0.0, 1.0, 96, 1).rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      ...ADD, side: THREE.DoubleSide, uniforms,
      vertexShader: AIR + GROUND_Y + /* glsl */ `uniform vec4 uWave; varying float vR; varying float vA; varying vec3 vW;
        void main() {
          float k = length(position.xz); vR = k; vA = atan(position.z, position.x);
          vec2 dir = k > 1e-4 ? position.xz / k : vec2(1.0, 0.0);
          float rad = max(0.2, uWave.w - (1.0 - k) * min(2.4, uWave.w * 0.45));
          vec2 xz = uWave.xz + dir * rad;
          float y = max(gY(xz), uWave.y - 0.35) + 0.28 + 0.38 * k;
          vW = vec3(xz.x, y, xz.y);
          gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
        }`,
      fragmentShader: AIR + /* glsl */ `uniform float uWaveK; varying float vR; varying float vA; varying vec3 vW;
        void main() {
          float lead = pow(max(smoothstep(0.0, 0.9, vR), 1e-4), 3.2) * (1.0 - smoothstep(0.9, 1.0, vR));
          float frac = 0.55 + 0.45 * aNoise(vec2(vA * 22.0, vR * 8.0));
          float nearCam = smoothstep(2.6, 6.8, distance(vW, cameraPosition));
          vec3 col = mix(vec3(0.24, 0.62, 1.45), vec3(0.95, 1.25, 1.85), smoothstep(0.55, 0.94, vR));
          gl_FragColor = vec4(col * lead * frac * uWaveK * nearCam * 0.95, 1.0);
        }`,
    }));
    m.frustumCulled = false; m.renderOrder = 8; m.visible = false; scene.add(m); return m;
  })();

  // ---- what a sun does in air full of such grains: a ring round it, a brighter sun on the ring to either side, and a pillar
  const halo = (() => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      ...ADD, uniforms: { ...uniforms, uHalo: { value: 0 } },
      vertexShader: /* glsl */ `varying vec2 vP; void main() { vP = position.xy * 34.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      // (vP: degrees from the sun, across and up)
      fragmentShader: AIR + /* glsl */ `
        uniform float uHalo; varying vec2 vP;
        void main() {
          float r = length(vP), in_ = r - 22.0, e = 1.0 - smoothstep(28.0, 34.0, r);
          vec3 q1 = (in_ + vec3(0.1, -0.35, -0.8)) / vec3(0.5, 0.6, 0.9), ring = exp(-q1 * q1) * (0.5 + 0.5 * smoothstep(-0.6, 1.0, vP.y / max(r, 0.001))) + 0.34 * exp(-max(in_, 0.0) / 3.5) * step(0.0, in_);
          vec2 d = vec2(abs(vP.x) - 22.6, vP.y); float dog = exp(-dot(d * vec2(0.8, 1.1), d * vec2(0.8, 1.1))) + 0.35 * exp(-abs(d.y) * 1.7) * exp(-max(d.x, 0.0) / 3.0) * step(0.0, d.x);
          float pillar = exp(-abs(vP.x) * 1.5) * exp(-abs(vP.y) / 9.0) * 0.7, g = exp(-r / 3.2) * 0.55;
          gl_FragColor = vec4((ring * vec3(0.62, 0.72, 0.9) * 0.42 + vec3(1.0, 0.95, 0.9) * (dog * 0.95 + pillar + g)) * uSunCol * uHalo * e, 1.0);
        }`,
    }));
    m.frustumCulled = false; m.renderOrder = 3; m.visible = false; scene.add(m); return m;
  })();

  // ---- the day. It is laid on just before the frame is drawn and taken off before anything else is done, so that nobody
  // else who has a hand in the light (an eclipse, the Abyss, a sun gone out) ever sees it, or is undone by it
  const sky = world.skyU, water = world.waterU, had = { on: false, c: new Map(), airK: 0, wind: 0, ecl: new THREE.Vector4() };
  const C = (r, g, b) => new THREE.Color(r, g, b), tmp = new THREE.Color();
  // (what each is drawn toward, and how far, at the whole of it: a cathedral of velvety midnight-sapphire and crisp moonlight)
  const TO = [
    [U.uSunCol, C(0.74, 0.86, 1.14), 0.92], [U.uSkyCol, C(0.036, 0.088, 0.27), 0.94], [U.uHaze, C(0.03, 0.08, 0.25), 0.96], [U.uHazeSun, C(0.52, 0.66, 0.94), 0.9],
    [sky?.uZenith, C(0.001, 0.004, 0.026), 0.98], [sky?.uHorizon, C(0.034, 0.095, 0.3), 0.97], [sky?.uCloud, C(0.11, 0.24, 0.56), 0.97], [sky?.uCloudMid, C(0.018, 0.052, 0.19), 0.98], [sky?.uCloudShade, C(0.005, 0.016, 0.08), 0.98],
    [water?.uSkyLow, C(0.09, 0.19, 0.46), 0.92], [water?.uSkyHigh, C(0.02, 0.06, 0.22), 0.9],
  ].filter(([u]) => u?.value?.isColor);
  const api = {
    own, meshes: [mist, dust, flower, motes.mesh, halo, glass.mesh, shaft, corona, aurora, waveRing], motes, glass,
    /** How far the day is gone (0 to 1), how still the wind is. */
    day: 0, still: 0, thick: 0,
    lay() {
      if (had.on || (api.day <= 0.001 && api.still <= 0.001)) return;
      had.on = true; had.airK = U.uAirK.value; had.wind = U.uWind.value.z;
      // (where the Abyss holds the light there is no day to change)
      const k = air.held ? 0 : api.day;
      for (const [u, to, share] of TO) { let c = had.c.get(u); if (!c) had.c.set(u, (c = new THREE.Color())); c.copy(u.value); u.value.lerp(tmp.copy(to), share * k); }
      if (sky?.uEcl) { had.ecl.copy(sky.uEcl.value); sky.uEcl.value.multiplyScalar(1 - k); }
      U.uAirK.value += (0.0072 - U.uAirK.value) * k * 0.8 * (0.4 + 0.6 * api.thick); U.uWind.value.z *= 1 - 0.96 * api.still;
    },
    lift() { if (!had.on) return; had.on = false; if (sky?.uEcl) sky.uEcl.value.copy(had.ecl); for (const [u] of TO) u.value.copy(had.c.get(u)); U.uAirK.value = had.airK; U.uWind.value.z = had.wind; },
    clear() { api.lift(); api.day = api.still = api.thick = 0; motes.clear(); glass.clear(); own.uGlass.value = -1; own.uShaftK.value = own.uCoronaK.value = own.uAuroraK.value = own.uWaveK.value = 0; own.uMist.value.w = own.uDust.value = own.uFlower.value.w = 0; own.uFed.value = -1; for (const m of api.meshes) m.visible = false; },
    update(camera, height = 720) {
      own.uPx.value = height / (2 * Math.tan((camera.fov * Math.PI) / 360));
      mist.visible = own.uMist.value.w > 0.004; dust.visible = own.uDust.value > 0.004; flower.visible = own.uFlower.value.w > 0.004; motes.mesh.visible = own.uFed.value >= 0 && motes.n > 0;
      glass.mesh.visible = own.uGlass.value >= 0; shaft.visible = own.uShaftK.value > 0.004;
      corona.visible = own.uCoronaK.value > 0.004; aurora.visible = own.uAuroraK.value > 0.004 && !air.held; waveRing.visible = own.uWaveK.value > 0.004;
      // (as far off as the sky is, as the eye sees it)
      const hk = api.day * Math.min(1, own.uDust.value * 1.4); halo.visible = hk > 0.02 && !air.held; if (halo.visible) { halo.material.uniforms.uHalo.value = hk; halo.scale.setScalar(600 * Math.tan((34 * Math.PI) / 180)); halo.position.copy(camera.position).addScaledVector(U.uSun.value, 600); halo.lookAt(camera.position); halo.updateMatrixWorld(); }
      dust.geometry.setDrawRange(0, thrift() ? DUST * 0.45 : DUST);
    },
  };
  return api;
}
