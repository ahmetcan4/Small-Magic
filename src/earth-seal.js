import * as THREE from 'three';

export const SEALS = 24;
export const SEAL_FADE = 2.4;
const LINK_REACH = 14;
const DARK_BLEND = {
  transparent: true, depthWrite: false, side: THREE.DoubleSide,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
};
export const clipDead = 'gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return;';
export const daylight = `
  uniform vec3 uSunCol;
  float glowK() { return mix(0.62, 1.0, clamp(dot(uSunCol, vec3(0.3333333)), 0.0, 1.0)); }
`;

const noise = /* glsl */ `
float eHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec2 eHash2(vec2 p) {
  return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453);
}
float eNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(eHash(i), eHash(i + vec2(1, 0)), f.x), mix(eHash(i + vec2(0, 1)), eHash(i + 1.0), f.x), f.y);
}
float eAtan(float y, float x) { return abs(x) < 1e-6 ? sign(y) * 1.5707963 : atan(y, x); }
void ePlates(vec2 p, out float edge, out vec2 id, out vec2 cell) {
  vec2 n = floor(p), f = fract(p), best = vec2(0), toward = vec2(0);
  float nearD = 9.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(i, j), r = g + eHash2(n + g) - f;
    float d = dot(r, r);
    if (d < nearD) { nearD = d; best = g; toward = r; }
  }
  edge = 9.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = best + vec2(i, j), r = g + eHash2(n + g) - f, dr = r - toward;
    float d = dot(dr, dr);
    if (d > 1e-5) edge = min(edge, dot(0.5 * (toward + r), dr) * inversesqrt(d));
  }
  cell = n + best;
  id = eHash2(cell + 17.0);
}`;

const ground = /* glsl */ `
uniform sampler2D tHeight;
uniform vec4 uMap;
uniform float uWater;
float land(vec2 p, float y, float lift, bool dug) {
  vec2 uv = (p - uMap.xy) * uMap.z;
  float h = texture2D(tHeight, uv).r;
  bool inside = all(greaterThanEqual(uv, vec2(0.0))) && all(lessThanEqual(uv, vec2(1.0)));
  h = inside ? h : y - 0.08;
  return (dug ? h : max(h, uWater)) + 0.08 + lift;
}`;

const times = /* glsl */ `
uniform float uSealNow;
uniform float uQuarryNow;
varying vec2 vP;
varying vec4 vS;
varying vec4 vT;
float heatAt() {
  float heat = 0.55;
  if (vT.x > -50.0) heat += 1.3 * exp(-max(uSealNow - vT.x, 0.0) * 4.0);
  if (vS.y > -50.0) {
    float tb = max(uSealNow - vS.y, 0.0);
    heat *= 1.0 + 2.5 * exp(-tb * 6.0);
    heat = mix(heat, 0.35, smoothstep(0.50, 1.10, tb));
  }
  if (vT.y > -50.0) heat *= exp(-max(uSealNow - vT.y, 0.0) * 2.2);
  return heat;
}
float remaining(float r) {
  if (vT.y < -50.0) return 1.0;
  float tc = max(uSealNow - vT.y, 0.0);
  return 1.0 - smoothstep(0.0, 1.0, (tc - (1.5 - r) * 0.6) / 1.3);
}`;

const fault = /* glsl */ `
void main() {
  float r = length(vP), angle = eAtan(vP.y, vP.x), seed = vS.z;
  float arcFeather = fwidth(r) * 0.50;
  float age = max(uSealNow - vS.x, 0.0);
  float tb = max(uSealNow - vS.y, 0.0), tc = max(uSealNow - vT.y, 0.0);
  float quarryAge = max(uQuarryNow - vT.w, 0.0);
  float quarried = step(1e-4, vS.w);
  float edgeOfBed = vS.w;
  float intake = step(0.0, vT.w);
  float turn = angle + r * 0.32 + seed + 0.13 * eNoise(vec2(r * 2.6, seed));
  float strand = abs(fract(turn * 1.11408 + 0.5) - 0.5);
  float lanes = 1.0 - smoothstep(0.025, 0.125 + fwidth(turn) * 0.35, strand);
  float streak = fract(r * 0.47 + quarryAge * 1.22 + eHash(vec2(floor(turn * 1.11408), seed)));
  float flow = intake * lanes * smoothstep(0.08, 0.30, streak) * (1.0 - smoothstep(0.55, 0.84, streak));
  flow *= smoothstep(0.0, 0.22, quarryAge) * smoothstep(0.56, 1.15, r) *
    (1.0 - smoothstep(edgeOfBed - 0.55, edgeOfBed + 0.17, r));
  flow *= 0.24 + 0.76 * eNoise(vec2(r * 13.0 + quarryAge * 12.0, turn * 6.0));
  vec3 grit = mix(vec3(0.22, 0.17, 0.115), HEAT_DEEP * 0.55, 1.0 - smoothstep(0.2, 1.8, r));
  float rag = 1.40 + 0.34 * (eNoise(vec2(angle * 2.2 + seed, seed)) - 0.5);
  float env = 1.0 - smoothstep(rag - 0.40, rag, r);
  if (env <= 0.0) {
    if (flow <= 0.002) discard;
    gl_FragColor = vec4(grit * flow * 0.88, flow * 0.66);
    return;
  }
  float edge; vec2 id, cell;
  vec2 drift = vec2(eNoise(vP * 2.3 + seed), eNoise(vP * 2.3 + seed + 7.0));
  ePlates((vP + 0.18 * (drift - 0.5)) * 2.1 + seed, edge, id, cell);
  float shown = smoothstep(0.0, 1.0, (age - r * 0.16 - id.y * 0.12) / 0.22);
  float width = mix(0.060, 0.012, smoothstep(0.2, 1.5, r));
  float crisp = max(fwidth(edge) * 0.55, 0.004);
  float crack = 1.0 - smoothstep(width * 0.4, width + crisp, edge);
  float tension = smoothstep(0.0, 0.6, age);
  float offset = eHash(vec2(seed, 3.0));
  float k = floor(angle / 6.2831853 * 6.0 + 0.5 + offset);
  float spoke = (k - offset + (eHash(vec2(k, seed + 2.0)) - 0.5) * 0.64) * 1.04719755;
  spoke += 0.10 * (eNoise(vec2(r * 3.0, k + seed)) - 0.5);
  float reach = 0.9 + 0.8 * eHash(vec2(k, seed));
  if (vS.y > -50.0) reach *= 1.0 + 0.25 * (1.0 - exp(-tb * 8.0));
  float frontier = reach * smoothstep(0.0, 0.40, age);
  float taper = max(1.0 - r / reach, 0.0);
  float ray = (1.0 - smoothstep(0.002, 0.045 * taper + 0.006, abs(sin(0.5 * (angle - spoke))) * 2.0 * r));
  ray *= 1.0 - smoothstep(max(frontier - 0.10, 0.0), frontier + 0.006, r);
  vec2 fault = vec2(cos(seed), sin(seed));
  float across = dot(vP, fault), along = dot(vP, vec2(-fault.y, fault.x));
  float stepped = floor(along * 5.0 + 0.5) / 5.0;
  float mainCut = abs(across - (eNoise(vec2(stepped * 3.4, seed)) - 0.5) * 0.38);
  float split = (1.0 - smoothstep(0.018, 0.09 + fwidth(across) * 0.42, mainCut)) *
    (1.0 - smoothstep(0.15, 1.62, abs(along))) * smoothstep(0.02, 0.25, age);
  float slip = mix(0.35, 1.0, tension);
  vec2 shear = (id - 0.5) * (0.36 * slip) + sign(across) * fault * (0.09 * slip);
  float slipped = length(vP + shear) - (id.x - 0.5) * (0.11 * slip);
  float gap = fract(angle * 0.95 + id.y);
  float gapMask = smoothstep(0.16, 0.29, gap) * (1.0 - smoothstep(0.82, 0.98, gap));
  float arcs = 0.0;
  for (int j = 0; j < 3; j++) {
    float r0 = j == 0 ? 0.42 : (j == 1 ? 0.78 : 1.0);
    float d = abs(slipped - r0);
    float tick = j == 1 ? step(0.5, fract(angle * 9.0 + id.y * 3.0)) * 0.020 : 0.0;
    float cut = smoothstep(0.028, 0.067, edge) * smoothstep(0.06, 0.12, mainCut);
    float sweep = fract(angle / 6.2831853 + eHash(vec2(seed, r0)));
    arcs += (1.0 - smoothstep(0.007 + tick, 0.020 + tick + arcFeather, d)) *
      cut * gapMask * smoothstep(sweep, sweep + 0.1, age / 0.35);
  }
  float line = max(max(crack * 0.62, split), max(ray * 0.75, arcs * 0.56));
  float heat = heatAt(), tremor = 0.5 + 0.5 * sin(uSealNow * 9.0 - r * 6.0 + seed);
  float forge = max(split, max(ray * 0.56, crack * 0.45 + arcs * 0.27));
  float hot = forge * (0.50 + 0.50 * tremor) * heat;
  vec3 glow = mix(HEAT_DEEP, HEAT, clamp(hot, 0.0, 1.0)) * hot * glowK();
  glow += HEAT_DEEP * 0.10 * heat * exp(-r * r * 1.6) * (0.5 + 0.5 * eNoise(vP * 3.0 + seed)) * max(line, 0.25);
  float slope = dot(vec2(dFdx(edge), dFdy(edge)), vec2(dFdx(r), dFdy(r)));
  float bevel = (1.0 - smoothstep(0.04, 0.13, edge)) * tension;
  float inset = (1.0 - smoothstep(0.055, 0.11, mainCut)) * (1.0 - smoothstep(0.4, 1.5, abs(along)));
  float dark = 0.85 * line + bevel * (0.12 + 0.14 * step(0.0, slope)) + inset * 0.19;
  glow += vec3(0.05) * bevel * step(slope, 0.0) * heat;
  float mask = env * shown * remaining(r);
  dark *= mask; glow *= mask;
  if (vS.y > -50.0) {
    float shut = vT.y > -50.0 ? 1.0 - smoothstep(1.4, 2.2, tc) : 1.0;
    float pit = mix(0.62, 1.36, quarried) * (1.0 - exp(-tb * mix(30.0, 5.0, quarried))) * shut;
    pit *= 0.87 + 0.22 * eNoise(vec2(angle * 4.0, seed));
    float hole = (1.0 - smoothstep(pit - 0.045, pit + 0.012, r)) * shut;
    float rim = (1.0 - smoothstep(0.012, 0.10, abs(pit - r))) * shut *
      (0.44 + 0.56 * smoothstep(0.24, 0.71, eNoise(vec2(angle * 4.0, seed + 9.0))));
    dark = max(dark, mix(0.94, 0.49, quarried) * hole);
    glow = glow * (1.0 - hole * 0.82) + mix(HEAT, HEAT_CORE, rim * (1.0 - quarried * 0.75)) *
      rim * heat * mix(0.85, 0.32, quarried) * glowK();
  }
  gl_FragColor = vec4(min(glow, vec3(6.0)) + vec3(0.020, 0.016, 0.012) * dark + grit * flow * 0.88,
    min(dark + flow * 0.66, 0.99));
}`;

const faultLink = /* glsl */ `
void main() {
  float s = vP.y, x = vP.x, seed = vS.z;
  float feather = fwidth(x) * 0.5;
  float bend = (eNoise(vec2(s * 14.0, seed)) - 0.5) * 0.70;
  float ends = smoothstep(0.0, 0.14, s) * (1.0 - smoothstep(0.84, 1.0, s));
  float wide = 0.095 * ends + 0.002;
  float line = 1.0 - smoothstep(wide * 0.32, wide + feather, abs(x - bend));
  for (int j = 0; j < 2; j++) {
    float b = (s - (j == 0 ? 0.24 : 0.62)) * 6.0;
    float branch = bend + b * (j == 0 ? -0.75 : 0.85);
    line = max(line, (1.0 - smoothstep(0.008, 0.052 + feather, abs(x - branch))) *
      smoothstep(-0.02, 0.12, b) * (1.0 - smoothstep(0.25, 1.0, b)) * 0.7);
  }
  float age = max(uSealNow - vS.x, 0.0) / 0.25;
  float on = line * ends * smoothstep(s, s + 0.13, age) * remaining(1.0);
  float heat = clamp(heatAt() * 0.74, 0.0, 2.0);
  gl_FragColor = vec4(mix(HEAT_DEEP, HEAT, min(heat, 1.0)) * (on * heat * glowK()), on * 0.84);
}`;

export function dynamic(geometry, name, length, size) {
  const a = new THREE.InstancedBufferAttribute(new Float32Array(length * size), size);
  a.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute(name, a);
  return a;
}

function grid(cols, rows) {
  const geometry = new THREE.InstancedBufferGeometry();
  const p = [], index = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    p.push(i / cols * 2 - 1, 0, j / rows * 2 - 1);
    if (i < cols && j < rows) {
      const a = j * (cols + 1) + i, b = a + cols + 1;
      index.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  geometry.setIndex(index);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  geometry.instanceCount = 0;
  return geometry;
}

export function createSeals(scene, shared, palette, water, links, quarryRadius) {
  const uniforms = { ...shared, uSealNow: { value: 0 }, uQuarryNow: { value: 0 },
    uQuarryRadius: { value: quarryRadius },
    uWater: { value: Number.isFinite(water) ? water : -1e5 } };
  function make(g, name, vs, fs) {
    const material = new THREE.ShaderMaterial({
      ...DARK_BLEND, uniforms,
      vertexShader: ground + `attribute vec4 aC; attribute vec4 aS; attribute vec4 aT;
        varying vec2 vP; varying vec4 vS; varying vec4 vT; ` + vs,
      fragmentShader: daylight + palette + noise + times + fs,
    });
    const mesh = new THREE.Mesh(g, material);
    mesh.name = name;
    mesh.visible = false;
    mesh.frustumCulled = false;
    mesh.renderOrder = 4;
    scene.add(mesh);
    return mesh;
  }
  const g = grid(30, 30);
  const centre = dynamic(g, 'aC', SEALS, 4), life = dynamic(g, 'aS', SEALS, 4), time = dynamic(g, 'aT', SEALS, 4);
  life.array.fill(-99);
  const seal = make(g, 'Earth fault-seals', `
    uniform float uQuarryRadius;
    void main() {
      if (aS.x < -50.0) { ${clipDead} }
      vP = position.xz * (uQuarryRadius + 0.25); vS = aS; vT = aT;
      vec3 w = aC.xyz + vec3(vP.x, 0, vP.y) * aC.w;
      w.y = land(w.xz, aC.y, aT.z, aS.w > 0.0);
      gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
    }`, fault);
  const strip = links ? grid(2, 16) : null;
  const ends = strip && dynamic(strip, 'aFrom', SEALS, 4);
  let link;
  if (strip) {
    strip.setAttribute('aC', centre);
    strip.setAttribute('aS', life);
    strip.setAttribute('aT', time);
    link = make(strip, 'Earth fault links', `attribute vec4 aFrom;
      void main() {
        if (aS.x < -50.0 || aFrom.w < 0.0) { ${clipDead} }
        vec2 d = aC.xz - aFrom.xz;
        vec2 across = vec2(-d.y, d.x) / max(length(d), 1e-4);
        float s = position.z * 0.5 + 0.5;
        vP = vec2(position.x, s); vS = aS; vT = aT;
        vec2 xz = mix(aFrom.xz, aC.xz, s) + across * (vP.x * 0.60);
        vec3 w = vec3(xz.x, land(xz, mix(aFrom.y, aC.y, s), mix(aFrom.w, aT.z, s), aS.w > 0.0), xz.y);
        gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
      }`, faultLink);
    link.renderOrder = 3;
  }
  return {
    write(c, r, previous) {
      life.setW(c.i, 0);
      centre.setXYZW(c.i, c.p.x, c.p.y, c.p.z, r);
      centre.needsUpdate = true;
      if (ends) {
        if (previous && previous.p.distanceToSquared(c.p) < LINK_REACH ** 2) {
          ends.setXYZW(c.i, previous.p.x, previous.p.y, previous.p.z, previous.lift);
          link.visible = true;
        } else ends.setW(c.i, -1);
        ends.needsUpdate = true;
      }
      this.stamp(c);
    },
    stamp(c) {
      life.setXYZ(c.i, c.born, c.broke, c.seed);
      time.setXYZW(c.i, c.loosed, c.coolSince, c.lift, c.gathering ? c.quarryAt : -99);
      life.needsUpdate = time.needsUpdate = true;
    },
    spread(i, r) { life.setW(i, r); life.needsUpdate = true; },
    retire(i) { life.setX(i, -99); life.needsUpdate = true; },
    update(now, quarryNow, count) {
      seal.visible = count > 0;
      let high = 0, tail = 0;
      if (count) for (let i = 0; i < SEALS; i++) {
        if (life.getX(i) < -50) continue;
        high = i + 1;
        if (ends && ends.getW(i) >= 0) tail = high;
      }
      g.instanceCount = high;
      if (link) { link.visible = tail > 0; strip.instanceCount = tail; }
      uniforms.uSealNow.value = now;
      uniforms.uQuarryNow.value = quarryNow;
    },
    /** Drawn this frame with nothing of it seen (each vertex put out of sight): built by the card before it is wanted. */
    warm() {
      seal.visible = true; g.instanceCount = Math.max(g.instanceCount, 1);
      if (link) { link.visible = true; strip.instanceCount = Math.max(strip.instanceCount, 1); }
    },
    clear() {
      life.array.fill(-99);
      life.needsUpdate = true;
      seal.visible = false;
      g.instanceCount = 0;
      if (link) { link.visible = false; strip.instanceCount = 0; }
    },
  };
}
