import * as THREE from 'three';
import { AIR, CELLS } from './air.js';
import { clipDead, daylight, dynamic } from './earth-seal.js';

const LOOKS = {
  a: {
    rockA: [0.050, 0.052, 0.060], rockB: [0.105, 0.098, 0.092], stratum: [0.170, 0.085, 0.045],
    pale: [0.230, 0.210, 0.185], glass: [0.018, 0.020, 0.026],
    heatDeep: [1.25, 0.26, 0.04], heat: [2.4, 0.95, 0.20], heatCore: [3.2, 2.5, 1.35],
    plate: 2.7, lip: 0.22, keel: 1.55, twist: 0.10,
  },
  b: {
    rockA: [0.022, 0.024, 0.032], rockB: [0.050, 0.054, 0.066], stratum: [0.060, 0.062, 0.080],
    pale: [0.300, 0.300, 0.330], glass: [0.014, 0.016, 0.024],
    heatDeep: [0.9, 0.55, 0.20], heat: [2.2, 1.7, 0.9], heatCore: [3.3, 3.1, 2.6],
    plate: 3.4, lip: 0.14, keel: 1.85, twist: 0.05,
  },
  c: {
    rockA: [0.150, 0.085, 0.055], rockB: [0.230, 0.150, 0.095], stratum: [0.300, 0.110, 0.050],
    pale: [0.360, 0.300, 0.220], glass: [0.060, 0.030, 0.022],
    heatDeep: [1.4, 0.16, 0.03], heat: [2.6, 0.62, 0.10], heatCore: [3.2, 2.0, 0.8],
    plate: 2.0, lip: 0.30, keel: 1.30, twist: 0.16,
  },
};
const { clamp, lerp, smoothstep } = THREE.MathUtils;
export const HEAD_RINGS = 32, HEAD_L = 4.4, SPIRES = 16;
const SIDES = 9, SHARDS = 320;

export function earthLook() {
  const key = new URLSearchParams(globalThis.location?.search).get('earth');
  const look = key === 'a' ? LOOKS.a : key === 'b' ? LOOKS.b : LOOKS.c;
  const keys = { rockA: 'ROCK_A', rockB: 'ROCK_B', stratum: 'STRATUM', pale: 'PALE', glass: 'GLASS',
    heatDeep: 'HEAT_DEEP', heat: 'HEAT', heatCore: 'HEAT_CORE' };
  const palette = Object.entries(keys).map(([k, name]) =>
    `const vec3 ${name} = vec3(${look[k].map(v => v.toFixed(3)).join(', ')});\n`).join('');
  return { look, palette };
}

function tineGeometry(look, reach) {
  // (the short red plates need more courses to reach as far as the other stones)
  const plates = Math.max(40, Math.ceil((reach - HEAD_L + 0.08) / look.plate));
  const count = HEAD_RINGS + 4 * plates;
  const distances = new Float32Array(count);
  for (let j = 0; j < HEAD_RINGS; j++) distances[j] = HEAD_L * (j / (HEAD_RINGS - 1)) ** 1.35;
  for (let i = 0; i < plates; i++) {
    const b = HEAD_L + i * look.plate;
    distances.set([b + 0.05, b + look.plate * 0.34, b + look.plate * 0.68, b + look.plate - 0.08], HEAD_RINGS + 4 * i);
  }
  const rings = [], marks = [], indices = [];
  let seed = 0x7f4a7c15;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const facets = Array.from({ length: SIDES }, () => random() - 0.5);
  for (let j = 0; j < count; j++) {
    const crest = j < HEAD_RINGS, s = distances[j];
    const nth = crest ? 0 : (j - HEAD_RINGS) % 4;
    const plate = crest ? 0 : Math.floor((j - HEAD_RINGS) / 4) / plates;
    for (let k = 0; k < SIDES; k++) {
      const angle = 2 * Math.PI * (k + 0.40 * facets[k] + 0.25 * (random() - 0.5)) / SIDES;
      let radius, tail = 0;
      if (crest) {
        const x = j / (HEAD_RINGS - 1);
        const crossSection = k === 0 ? look.keel : k === 4 || k === 5 ? 1.15 : k === 2 || k === 7 ? 0.56 : 0.86;
        const leading = Math.min(x / 0.65, 1) ** 1.16;
        radius = 0.76 * leading * lerp(crossSection, 1.24, smoothstep(x, 0.64, 1));
        if (k === 1 || k === 3 || k === 6 || k === 8) {
          // (the flakes keep their stroke through the neck, so their faces do not double back)
          const ridge = smoothstep(x, 0.46, 0.60) * (1 - smoothstep(x, 0.63, 0.81));
          radius *= 1 + ridge * (0.36 + facets[k] * 0.16);
          tail = 0.72 * smoothstep(x, 0.41, 0.61) * (1 - smoothstep(x, 0.63, 1));
        }
        radius *= 0.98 + 0.15 * facets[k] + 0.07 * random();
      } else {
        radius = nth === 0 ? 0.96 : nth === 1 ? 1.04 : nth === 2 ? 1.12 : (1 + look.lip) * (0.85 + 0.33 * random());
        if (nth === 3) tail = 0.25 * random();
        radius *= 0.92 + 0.16 * random();
      }
      rings.push(j, angle, radius, tail);
      marks.push(s, !crest && (nth === 0 || nth === 3) ? 1 : 0, plate, distances[j + 1] - s || 0.6);
      if (j === count - 1) continue;
      const a = j * SIDES + k, b = j * SIDES + (k + 1) % SIDES;
      indices.push(a, a + SIDES, b, b, a + SIDES, b + SIDES);
    }
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * SIDES * 3), 3));
  g.setAttribute('aRing', new THREE.Float32BufferAttribute(rings, 4));
  g.setAttribute('aMark', new THREE.Float32BufferAttribute(marks, 4));
  g.setIndex(indices);
  g.instanceCount = 0;
  return { g, distances };
}

const vary = /* glsl */ `
varying vec3 vW; varying vec3 vQ; varying vec3 vN; varying vec4 vK; varying vec4 vL; varying vec2 vC;
`;
const cellRock = /* glsl */ `
void stoneCells(out float edge, out vec3 id) {
  vec3 q = vQ * 0.85 + (vec3(aNoise3(vQ * 1.7), aNoise3(vQ * 1.7 + 7.0), aNoise3(vQ * 1.7 + 13.0)) - 0.5) * 0.9;
  vec3 centre;
  cells3(q, edge, id, centre);
}
bool splitFace(vec3 id) { return vL.w > 0.0 && id.x < vL.w / 0.14; }
`;

const rock = /* glsl */ `
uniform float uW;
uniform vec3 uEarth;
void main() {
  float edge; vec3 id;
  stoneCells(edge, id);
  if (splitFace(id)) discard;
  float heat = clamp(vL.x, 0.0, 1.4), cool = clamp(vL.y, 0.0, 1.0);
  float day = clamp(dot(uSunCol, vec3(0.3333333)), 0.0, 1.0);
  if (!gl_FrontFacing && vL.w >= 0.0 && cool < 0.99) {
    gl_FragColor = vec4(air(mix(HEAT_DEEP, HEAT_CORE, heat * 0.35) * heat * glowK(), vW), 1.0);
    return;
  }
  vec3 face = cross(dFdx(vW), dFdy(vW));
  float fl = length(face);
  vec3 n = fl > 1e-10 ? face / fl : vN / max(length(vN), 1e-4);
  vec3 v = cameraPosition - vW; float vl = length(v); v /= max(vl, 1e-4);
  if (dot(n, v) < 0.0) n = -n;
  n += (id - 0.5) * 0.35; n /= max(length(n), 1e-4);
  float crest = max(vC.x, 0.0);
  float bedding = fract(dot(vQ, vec3(0.11, 0.27, 0.72)) * 2.45 + aNoise3(vQ * 0.64) * 0.46);
  float strata = aNoise(vec2(vQ.z * 0.72, vK.z * 29.0));
  vec3 alb = mix(ROCK_A, ROCK_B, id.y);
  alb *= 0.69 + 0.31 * smoothstep(0.2, 0.65, bedding);
  alb = mix(alb, STRATUM, smoothstep(0.53, 0.82, strata) * (1.0 - smoothstep(0.13, 0.24, abs(bedding - 0.40))));
  alb = mix(alb, PALE, (1.0 - smoothstep(0.010, 0.038, abs(bedding - 0.22))) * smoothstep(0.27, 0.63, strata) * 0.56);
  alb = mix(alb, GLASS * (0.8 + 0.4 * id.y), crest * 0.94);
  alb *= 0.30 + 0.70 * smoothstep(0.0, 0.06, edge);
  alb *= 1.0 - 0.55 * vK.y * vK.y * vK.y;
  float dirt = (1.0 - smoothstep(0.0, 3.0, vC.y)) * smoothstep(0.35, 0.65, aNoise3(vQ * 2.2 + 5.0));
  alb = mix(alb, uEarth * vec3(0.34, 0.27, 0.20), dirt * 0.80);
  if (vC.x < 0.0) alb = mix(uEarth * vec3(0.55, 0.36, 0.22), ROCK_B, id.x * 0.44);
  float sun = max(dot(n, uSun), 0.0), sky = 0.5 + 0.5 * n.y;
  vec3 col = lit(alb, sun, sky) + alb * lamps(vW);
  col += uSunCol * pow(max(dot(reflect(-uSun, n), v), 0.0), mix(26.0, 70.0, crest)) * mix(0.10, 0.85, crest);
  float rim = 1.0 - max(dot(n, v), 0.0); rim = rim * rim * rim;
  col += (uSkyCol * mix(1.5, 0.55, day) + vec3(0.030, 0.034, 0.048)) * rim * (0.35 + 0.65 * sky);
  float wide = min(0.048, 0.017 * (1.0 + vl * 0.025));
  float vein = (1.0 - smoothstep(0.0, wide, edge)) * smoothstep(0.59, 0.88, id.z) * (1.0 - crest * 0.96);
  float seam = vK.y * vK.y;
  float lip = seam * seam * vK.y * (0.22 + 0.78 * vK.w) * smoothstep(0.12, 0.75, id.y);
  float surge = smoothstep(0.55, 1.0, 0.5 + 0.5 * sin(vK.x * 0.73 - uW * 7.0 + vQ.z * 0.6));
  float tip = crest * (1.0 - smoothstep(0.0, 1.6, vK.x)) * rim * rim;
  float hot = clamp((vein * 0.66 + lip * 1.12) * (0.34 + 0.66 * surge) + tip, 0.0, 1.0) * heat;
  float fx = vK.x - vL.z * 120.0;
  float flash = vL.z >= 0.0 ? exp(-fx * fx / 12.0 - vL.z * 1.8) * (vein + lip + 0.15) : 0.0;
  vec3 glow = mix(HEAT_DEEP, HEAT, min(hot, 1.0));
  glow = mix(glow, HEAT_CORE, clamp(smoothstep(0.75, 1.0, hot) + flash, 0.0, 1.0));
  col += glow * clamp(hot + flash, 0.0, 1.5) * glowK() * (1.0 - 0.85 * cool * (1.0 - min(flash, 1.0)));
  gl_FragColor = vec4(air(min(col, vec3(6.0)), vW), 1.0);
}`;

function tineShader(n, twist) {
  return vary + /* glsl */ `
    uniform sampler2D tSpine;
    attribute vec4 aRing; attribute vec4 aMark; attribute vec4 aLife; attribute vec4 aFx;
    void main() {
      if (aFx.z < 0.5) { ${clipDead} }
      int j = int(aRing.x + 0.5), row = int(aLife.x + 0.5) * 2;
      vec4 c = texelFetch(tSpine, ivec2(j, row), 0);
      vec4 a = texelFetch(tSpine, ivec2(max(j - 1, 0), row), 0);
      vec4 b = texelFetch(tSpine, ivec2(min(j + 1, ${n - 1}), row), 0);
      vec4 f = texelFetch(tSpine, ivec2(j, row + 1), 0);
      vec3 d = a.xyz - b.xyz; float dl = length(d);
      vec3 T = dl > 1e-5 ? d / dl : vec3(0, 1, 0);
      vec3 N = f.xyz - T * dot(f.xyz, T); float nl = length(N);
      if (nl > 1e-4) N /= nl;
      else { N = abs(T.y) < 0.9 ? cross(T, vec3(0, 1, 0)) : vec3(1, 0, 0); N /= max(length(N), 1e-4); }
      vec3 B = cross(T, N);
      float th = aRing.y + aLife.y * 6.2831853 + aMark.x * ${twist.toFixed(3)};
      float cs = cos(th), sn = sin(th);
      vec3 radial = N * cs + B * sn;
      float root = aLife.z - aMark.x;
      float flare = 1.0 + 0.50 * (1.0 - smoothstep(0.0, 2.2, root));
      float foot = (1.0 - smoothstep(0.35, 2.05, root)) * smoothstep(0.16, 0.94, aMark.x);
      float radius = mix(aRing.z, max(aRing.z, 1.02), foot);
      vec3 kv = a.xyz + b.xyz - 2.0 * c.xyz;
      float rawBend = clamp(-dot(kv, radial) / max(aMark.w * aMark.w, 1e-3) * 1.6, -1.0, 1.0);
      float bentLip = 1.0 + max(rawBend, 0.0) * aMark.y * 0.14;
      float taper = mix(0.82, 1.0, smoothstep(3.9, 12.0, aMark.x));
      float rad = radius * taper * c.w * flare * aFx.w * bentLip * (1.0 - smoothstep(0.10, 0.22, f.w));
      vec3 w = c.xyz + radial * rad - T * aRing.w * min(c.w * 2.0, 1.0);
      vW = w; vN = radial;
      vQ = vec3(cs * aRing.z, sn * aRing.z, aMark.x * 0.55 + aLife.y * 37.0);
      vK = vec4(aMark.x, aMark.y, aMark.z, smoothstep(-0.2, 0.85, rawBend));
      vL = vec4(aLife.w, aFx.x, aFx.y, f.w);
      vC = vec2(1.0 - smoothstep(3.96, 5.06, aMark.x), root);
      gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
    }`;
}

export function createSkin(scene, shared, look, palette, reach) {
  const { g, distances } = tineGeometry(look, reach);
  const n = distances.length;
  const data = new Float32Array(n * SPIRES * 8);
  const texture = new THREE.DataTexture(data, n, SPIRES * 2, THREE.RGBAFormat, THREE.FloatType);
  texture.needsUpdate = true;
  const uW = { value: 0 };
  const uniforms = { ...shared, uW, tSpine: { value: texture } };
  const stone = AIR + CELLS + vary + daylight.replace('uniform vec3 uSunCol;', '') + palette + cellRock;
  const fragmentShader = stone + rock;
  const vertexShader = tineShader(n, look.twist);
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, side: THREE.DoubleSide });
  const body = new THREE.Mesh(g, material);
  body.name = 'Earth tines';
  body.frustumCulled = false;
  body.visible = false;
  body.renderOrder = 3;
  body.castShadow = true;
  body.customDepthMaterial = new THREE.ShaderMaterial({
    uniforms, vertexShader, side: THREE.DoubleSide,
    fragmentShader: stone + /* glsl */ `
      #include <packing>
      void main() {
        if (vL.w > 0.0) {
          float edge; vec3 id;
          stoneCells(edge, id);
          if (splitFace(id)) discard;
        }
        gl_FragColor = packDepthToRGBA(gl_FragCoord.z);
      }`,
  });
  scene.add(body);
  const life = dynamic(g, 'aLife', SPIRES, 4), state = dynamic(g, 'aFx', SPIRES, 4);
  return { body, data, distances, texture, uW, life, state, fragmentShader, uniforms };
}

function shardGeometry() {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([
    -0.75, -0.24, -0.43, 0.16, -0.43, -0.8, 0.53, -0.31, 0.12, -0.09, -0.21, 0.66,
    -0.52, 0.11, -0.14, 0.08, 0.57, -0.35, 0.32, 0.27, 0.37, -0.24, 0.03, 0.72,
  ], 3));
  g.setIndex([
    0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 4, 5, 0, 5, 1,
    1, 5, 6, 1, 6, 2, 2, 6, 7, 2, 7, 3, 3, 7, 4, 3, 4, 0,
  ]);
  return g;
}

export function createShards(scene, skin, world, puff, rnd) {
  const g = shardGeometry(), attr = dynamic(g, 'aShard', SHARDS, 4);
  const material = new THREE.ShaderMaterial({
    uniforms: skin.uniforms, side: THREE.DoubleSide, fragmentShader: skin.fragmentShader,
    vertexShader: vary + /* glsl */ `
      uniform float uW; attribute vec4 aShard;
      void main() {
        if (aShard.w <= 0.0) { ${clipDead} }
        vec3 w = (instanceMatrix * vec4(position, 1.0)).xyz;
        float age = max(uW - aShard.y, 0.0);
        float heat = max(aShard.z, 0.0) * exp(-age * 2.2);
        vW = w; vQ = position * 4.0 + aShard.x * 47.0;
        vN = vec3(0, 1, 0); vK = vec4(2.0, 0.0, aShard.x, 0.0);
        vL = vec4(heat, 1.0 - exp(-age), -1.0, -1.0); vC = vec2(aShard.z * 0.55, 4.0);
        gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
      }`,
  });
  const mesh = new THREE.InstancedMesh(g, material, SHARDS);
  mesh.name = 'Earth fragments';
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.count = 0;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(mesh);
  const V = () => new THREE.Vector3();
  const slots = Array.from({ length: SHARDS }, (_, i) => ({
    i, p: V(), v: V(), from: V(), size: V(), axis: V(), q: new THREE.Quaternion(),
    spin: 0, sweep: 0, born: 0, life: 0, landed: 0, stamp: -1, feeding: false, source: -1,
  }));
  const matrix = new THREE.Matrix4(), size = V(), p = V(), turn = new THREE.Quaternion();
  let serial = 0, live = 0, high = 0, changed = false;
  function place(i, f, age) {
    const tail = f.feeding ? f.life * 0.38 : 0.8;
    const fade = clamp((age - f.life + tail) / tail, 0, 1);
    p.copy(f.p); p.y -= 0.3 * fade;
    matrix.compose(p, f.q, size.copy(f.size).multiplyScalar(1 - fade * fade));
    mesh.setMatrixAt(i, matrix);
  }
  function take(at, now, life, heat) {
    let i = 0;
    while (i < high && slots[i].life > 0) i++;
    if (i === SHARDS) {
      i = 0;
      for (let j = 1; j < high; j++) if (slots[j].stamp < slots[i].stamp) i = j;
    } else live++;
    const f = slots[i];
    f.stamp = serial++;
    f.p.copy(at);
    f.axis.set(rnd(1), rnd(1), rnd(1));
    if (f.axis.lengthSq() < 1e-6) f.axis.set(1, 0, 0);
    f.axis.normalize();
    f.q.setFromAxisAngle(f.axis, rnd(Math.PI));
    f.born = now; f.life = life; f.landed = 0;
    attr.setXYZW(i, Math.random(), now, heat, life);
    high = Math.max(high, i + 1);
    changed = true;
    return f;
  }
  return {
    get count() { return live; },
    feed(at, toward, now, distance, source) {
      const f = take(at, now, 0.62 + distance * 0.083 + rnd(0.10), -1);
      f.feeding = true; f.source = source;
      f.from.copy(at); f.v.copy(toward);
      f.size.set(0.42 + rnd(0.18), 0.23 + rnd(0.10), 0.55 + rnd(0.25));
      f.spin = 2 + rnd(1.3); f.sweep = 0.94 + rnd(0.20);
      place(f.i, f, 0);
    },
    dropFeed(source, now) {
      for (let i = 0; i < high; i++) {
        const f = slots[i];
        if (f.life <= 0 || !f.feeding || f.source !== source) continue;
        const fade = clamp((now - f.born - f.life * 0.62) / (f.life * 0.38), 0, 1);
        f.size.multiplyScalar(1 - fade * fade);
        f.feeding = false;
        f.born = now; f.life = 0.92;
        f.v.set(0, 0, 0);
        attr.setY(i, now);
        attr.setW(i, f.life);
        changed = true;
      }
    },
    throw(at, dir, speed, spread, now, heat, big = false) {
      const f = take(at, now, 3 + rnd(0.6), heat);
      f.feeding = false;
      f.v.copy(dir).multiplyScalar(speed);
      f.v.x += rnd(spread); f.v.y += rnd(spread) + 1; f.v.z += rnd(spread);
      if (big) f.size.set(1.2 + rnd(0.4), 1.2 + rnd(0.4), 1.2 + rnd(0.4));
      else f.size.set(0.675 + rnd(0.425), 0.325 + rnd(0.175), 0.95 + rnd(0.65));
      f.spin = 4 + rnd(3);
      place(f.i, f, 0);
    },
    update(dt, now) {
      let moved = changed;
      if (dt > 0) for (let i = 0; i < high; i++) {
        const f = slots[i];
        if (f.life === 0) continue;
        const age = now - f.born;
        moved = true;
        if (age >= f.life) { f.life = 0; attr.setW(i, 0); live--; changed = true; continue; }
        if (f.feeding) {
          // (the earth first springs out of its bed, and only then is drawn into the root)
          const reach = age / f.life;
          const gather = reach * reach, twist = gather * f.sweep;
          const x = f.from.x - f.v.x, z = f.from.z - f.v.z;
          const cs = Math.cos(twist), sn = Math.sin(twist);
          f.p.set(
            f.v.x + (x * cs - z * sn) * (1 - gather),
            lerp(f.from.y, f.v.y, gather),
            f.v.z + (x * sn + z * cs) * (1 - gather),
          );
          f.p.y += Math.sin(reach * Math.PI) * 0.64;
          f.q.multiply(turn.setFromAxisAngle(f.axis, f.spin * dt));
        } else if (f.landed < 2) {
          f.v.y -= 22 * dt;
          f.p.addScaledVector(f.v, dt);
          f.q.multiply(turn.setFromAxisAngle(f.axis, f.spin * dt));
          const ground = Math.max(world.ground(f.p.x, f.p.z), world.water) + f.size.y * 0.4;
          if (f.p.y < ground && f.v.y < 0) {
            f.p.y = ground;
            if (f.landed++ === 0) {
              f.v.x *= 0.55; f.v.y *= -0.28; f.v.z *= 0.55; f.spin *= 0.4;
              for (let k = 0; k < 3; k++) puff(f.p, 0.4, 0.28, 0.6, 0.12);
            }
          }
        }
        place(i, f, age);
      }
      while (high > 0 && slots[high - 1].life === 0) high--;
      mesh.count = high;
      mesh.visible = high > 0;
      if (moved && high) {
        mesh.instanceMatrix.clearUpdateRanges();
        mesh.instanceMatrix.addUpdateRange(0, 16 * high);
        mesh.instanceMatrix.needsUpdate = true;
      }
      if (changed) attr.needsUpdate = true;
      changed = false;
    },
    /** Drawn this frame with nothing of it seen: built by the card before it is wanted. */
    warm() { if (high === 0) { mesh.visible = true; mesh.count = 1; } },
    clear() {
      for (let i = 0; i < high; i++) slots[i].life = 0;
      attr.array.fill(0); attr.needsUpdate = true;
      mesh.visible = false; mesh.count = 0;
      high = live = serial = 0; changed = false;
    },
  };
}
