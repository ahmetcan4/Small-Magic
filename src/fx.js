// What a spell is seen by, in the air: flames, sparks, smoke and mist, motes of light, torn leaves, streaks of wind.
//
// Each is one small mark that faces the eye, and has a short life: where it is, how big, what colour and how far
// through its life it is are worked out here each frame, and the mark itself is drawn by its kind:
//   0 a flame: a tongue of fire, never the same shape twice, white at its heart and red where it dies;
//   1 a spark, an ember: a bright point, drawn out a little along the way it flies;
//   2 a puff: smoke, steam or cold mist, with a ragged edge that eats inward as it thins;
//   3 a mote: a small four-pointed star of light;
//   4 a leaf, a petal, a blade of grass torn loose, turning as it falls;
//   5 a streak: a line of moving air;
//   6 a glow: light with no edge, for what a fire throws round itself;
//   7 a rune, adrift.
// Light (0, 1, 3, 5) is added to what is behind it; smoke and leaves (2, 4) cover it.
import * as THREE from 'three';
import { AIR } from './air.js';
import { FIRE } from './flames.js';
import { GRACE, grace } from './time.js';
import { SIGHT, SIGHT_GLSL } from './feel/sight.js';
export { SIGHT };

const VERT = AIR + /* glsl */ `
  attribute vec4 iA; attribute vec4 iB; attribute vec4 iC; attribute vec3 iD;
  varying vec2 vC; flat varying vec4 vB; flat varying vec4 vCol; flat varying vec3 vP;
  void main() {
    vec4 mv = viewMatrix * vec4(iA.xyz, 1.0);
    vec2 c = position.xy; float kind = iB.z;
    if (kind > 4.5 && kind < 5.5) {
      // a line of air lies along the way it goes, in the world: one going away from the eye is seen going away
      vec3 al = normalize(iD + vec3(0.0, 1e-4, 0.0)), sd = normalize(cross(al, cameraPosition - iA.xyz) + vec3(1e-5, 0.0, 0.0));
      mv = viewMatrix * vec4(iA.xyz + (al * c.y * max(10.0, iB.w) + sd * c.x * 8.0) * iA.w, 1.0);
    } else if (kind > 0.5 && kind < 1.5) {
      // drawn out along the way it is going
      vec2 dir = (viewMatrix * vec4(iD, 0.0)).xy; float sp = length(dir); dir = sp > 1e-4 ? dir / sp : vec2(0.0, 1.0);
      float stretch = 1.0 + min(sp * 0.07, 3.0);
      mv.xy += (dir * c.y * stretch + vec2(-dir.y, dir.x) * c.x) * iA.w;
    } else {
      float a = iB.w; mv.xy += vec2(cos(a) * c.x - sin(a) * c.y, sin(a) * c.x + cos(a) * c.y) * iA.w * (kind < 0.5 ? vec2(0.7, 1.25) : vec2(1.0));
    }
    vC = c; vB = iB; vCol = iC; vP = iA.xyz;
    gl_Position = projectionMatrix * mv;
  }`;
const LIGHT = AIR + FIRE + SIGHT_GLSL + /* glsl */ `
  uniform sampler2D tRunes;
  varying vec2 vC; flat varying vec4 vB; flat varying vec4 vCol; flat varying vec3 vP;
  void main() {
    float life = vB.x, seed = vB.y, kind = vB.z, r = length(vC), a; vec3 col;
    if (kind < 0.5) {
      // a body of fire: hottest in its middle, narrower above, its edge eaten ragged, and eaten away as it dies
      float n = aNoise(vC * 2.1 + seed * 31.0 + vec2(0.0, -life * 2.2)) * 0.6 + aNoise(vC * 4.6 - seed * 13.0 + vec2(0.0, -life * 3.6)) * 0.4;
      float d = 1.0 - length(vC * vec2(1.0 + 0.6 * max(vC.y, 0.0), 1.0)) - (n - 0.3) * (0.55 + 0.8 * life) - life * 0.5;
      a = smoothstep(0.0, 0.1, d) * smoothstep(0.0, 0.08, life) * vCol.a;
      col = fireCol(clamp(d * 1.1 * (1.0 - 0.5 * life), 0.0, 1.0)) * vCol.rgb;
    } else if (kind < 1.5) {
      a = pow(max(1.0 - r, 0.0), 2.0) * (1.0 - life * life) * vCol.a; col = vCol.rgb * 3.5;
    } else if (kind < 3.5) {
      float star = pow(max(1.0 - r, 0.0), 3.0) + 0.7 * pow(max(max(1.0 - abs(vC.x) * 7.0 - abs(vC.y), 0.0), max(1.0 - abs(vC.y) * 7.0 - abs(vC.x), 0.0)), 2.0);
      a = star * sin(3.1416 * life) * vCol.a; col = vCol.rgb * 2.6;
    } else if (kind > 6.5) {
      float id = floor(seed * 32.0);
      a = texture2D(tRunes, (vec2(mod(id, 8.0), 3.0 - floor(id / 8.0)) + clamp(vC * 0.5 + 0.5, 0.0, 1.0)) / vec2(8.0, 4.0)).r * sin(3.1416 * clamp(life, 0.0, 1.0)) * vCol.a; col = vCol.rgb * 2.6;
    } else if (kind > 5.5) {
      a = pow(max(1.0 - r, 0.0), 2.2) * sin(3.1416 * clamp(life, 0.0, 1.0)) * vCol.a; col = vCol.rgb;
    } else {
      // a line of moving air: it wavers as it goes, and is thin at both ends
      float mid = 0.62 * sin(vC.y * 2.6 + seed * 40.0 + life * 5.0) * (1.0 - vC.y * vC.y);
      a = (1.0 - smoothstep(0.05, 0.2, abs(vC.x - mid))) * pow(max(1.0 - abs(vC.y), 0.0), 1.5) * sin(3.1416 * clamp(life, 0.0, 1.0)) * vCol.a; col = vCol.rgb * 2.0;
    }
    // (a flame is partly a thing in front of what is behind it, or against a bright sky it would have no colour)
    a *= sightK(vP);
    gl_FragColor = vec4(col * a, kind < 0.5 ? min(a * 0.75, 1.0) : 0.0);
  }`;
const SOFT = AIR + SIGHT_GLSL + /* glsl */ `
  varying vec2 vC; flat varying vec4 vB; flat varying vec4 vCol; flat varying vec3 vP;
  void main() {
    float life = vB.x, seed = vB.y, kind = vB.z, r = length(vC), a; vec3 col;
    if (kind < 3.0) {
      // a puff: its edge is ragged, and is eaten inward as it thins
      float n = aNoise(vC * 1.7 + seed * 17.0 + vec2(0.0, -life * 0.7)) * 0.6 + aNoise(vC * 4.0 + seed * 5.0) * 0.4;
      a = (1.0 - smoothstep(0.3 - 0.25 * life, 1.0, r + (n - 0.5) * (0.6 + 0.6 * life))) * smoothstep(0.0, 0.1, life) * (1.0 - smoothstep(0.4, 1.0, life)) * vCol.a;
      // lit from above by the sun, blue underneath
      col = vCol.rgb * (uSunCol * (0.35 + 0.5 * smoothstep(-0.6, 0.8, vC.y + (n - 0.5))) + uSkyCol * 0.7) + lamps(vP) * 0.2 * (1.0 - smoothstep(-0.9, 0.8, vC.y));
    } else {
      // a leaf: pointed at both ends, seen now flat and now edge-on as it turns
      float flip = 0.25 + 0.75 * abs(sin(life * 9.0 + seed * 20.0));
      a = step(abs(vC.x) / flip, 0.62 * pow(max(1.0 - vC.y * vC.y, 0.0), 0.7)) * (1.0 - smoothstep(0.8, 1.0, life)) * vCol.a;
      col = vCol.rgb * (uSunCol * (0.5 + 0.5 * flip) + uSkyCol * 0.6);
    }
    if (a < 0.01) discard;
    a *= sightK(vP);
    gl_FragColor = vec4(col * a, a);
  }`;

class Pool {
  constructor(cap, light, graveCap = 12000) {
    this.cap = cap; this.n = 0;
    // (for the spell of time: a clock of its own, and a zero-GC flat typed-array ring buffer of expired particles)
    this.now = 0;
    this.gCap = graveCap; this.gHead = 0; this.gCount = 0;
    const gf = (k) => new Float32Array(graveCap * k);
    this.g = { t: gf(1), p: gf(3), v: gf(3), size: gf(2), col: gf(4), rot: gf(2), max: gf(1), kind: gf(1), seed: gf(1), drag: gf(1), grav: gf(1), wind: gf(1) };
    const f = (k) => new Float32Array(cap * k);
    Object.assign(this, { p: f(3), v: f(3), life: f(1), max: f(1), size: f(2), col: f(4), kind: f(1), seed: f(1), rot: f(2), drag: f(1), grav: f(1), wind: f(1), free: f(1) });
    // (time stopped: what is thrown off by whoever stopped it goes a little way by itself and then hangs)
    this.still = false; this.freeFor = 0;
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.iA = new THREE.InstancedBufferAttribute(f(4), 4); this.iB = new THREE.InstancedBufferAttribute(f(4), 4); this.iC = new THREE.InstancedBufferAttribute(f(4), 4); this.iD = new THREE.InstancedBufferAttribute(f(3), 3);
    this.attrs = [this.iA, this.iB, this.iC, this.iD];
    for (let k = 0; k < 4; k++) this.attrs[k].setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iA', this.iA); g.setAttribute('iB', this.iB); g.setAttribute('iC', this.iC); g.setAttribute('iD', this.iD);
    g.instanceCount = 0;
    this.geometry = g;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      // (both faces: a mark drawn out along its way is wound the other way round)
      vertexShader: VERT, fragmentShader: light ? LIGHT : SOFT, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: light ? THREE.OneMinusSrcAlphaFactor : THREE.OneFactor,
    }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = light ? 8 : 7;
  }

  add(o) {
    if (this.n >= this.cap) return;
    const i = this.n++, i2 = i * 2, i3 = i * 3, i4 = i * 4;
    const p = this.p, v = this.v, sz = this.size, col = this.col, rot = this.rot;
    p[i3] = o.x; p[i3 + 1] = o.y; p[i3 + 2] = o.z;
    v[i3] = o.vx ?? 0; v[i3 + 1] = o.vy ?? 0; v[i3 + 2] = o.vz ?? 0;
    this.life[i] = 0; this.max[i] = o.life ?? 1;
    const s = o.size ?? 0.3;
    if (Array.isArray(s)) { sz[i2] = s[0]; sz[i2 + 1] = s[1]; } else { sz[i2] = s; sz[i2 + 1] = s; }
    const c = o.colour;
    if (c) { col[i4] = c[0]; col[i4 + 1] = c[1]; col[i4 + 2] = c[2]; } else { col[i4] = 1; col[i4 + 1] = 1; col[i4 + 2] = 1; }
    col[i4 + 3] = o.alpha ?? 1;
    this.kind[i] = o.kind ?? 0; this.seed[i] = Math.random();
    rot[i2] = o.rot ?? (Math.random() - 0.5) * 0.6; rot[i2 + 1] = o.spin ?? 0;
    this.drag[i] = o.drag ?? 0; this.grav[i] = o.grav ?? 0; this.wind[i] = o.wind ?? 0;
    // (when there is little room left they are not kept: they go as they always do, and are over)
    if (this.still) { this.free[i] = this.n > this.cap * 0.7 ? 99 : GRACE; this.freeFor = Math.max(this.freeFor, this.free[i] > 50 ? this.max[i] : GRACE); } else this.free[i] = 0;
  }

  update(dt, wx, wz, att, realDt = 0) {
    // (stopped, and nothing in it going: it is as it was, and there is nothing to send)
    const held = dt === 0 && realDt > 0;
    if (held) { if (this.freeFor <= 0) return; this.freeFor -= realDt; }
    const worldDt = dt, free = this.free;
    const { p, v, life, max, size, col, kind, seed, rot, drag, grav, wind, g } = this, A = this.iA.array, B = this.iB.array, C = this.iC.array, D = this.iD.array;
    // (time wound back: those that had gone out come back when the clock is run back past when they did, where they ended)
    this.now += dt;
    if (dt < 0) {
      while (this.gCount > 0 && this.n < this.cap) {
        const slot = (this.gHead - 1 + this.gCap) % this.gCap;
        if (g.t[slot] <= this.now) break;
        this.gHead = slot; this.gCount--;
        const i = this.n++, i2 = i * 2, i3 = i * 3, i4 = i * 4, s2 = slot * 2, s3 = slot * 3, s4 = slot * 4;
        p[i3] = g.p[s3]; p[i3 + 1] = g.p[s3 + 1]; p[i3 + 2] = g.p[s3 + 2];
        v[i3] = g.v[s3]; v[i3 + 1] = g.v[s3 + 1]; v[i3 + 2] = g.v[s3 + 2];
        size[i2] = g.size[s2]; size[i2 + 1] = g.size[s2 + 1];
        col[i4] = g.col[s4]; col[i4 + 1] = g.col[s4 + 1]; col[i4 + 2] = g.col[s4 + 2]; col[i4 + 3] = g.col[s4 + 3];
        rot[i2] = g.rot[s2]; rot[i2 + 1] = g.rot[s2 + 1];
        free[i] = 0; max[i] = g.max[slot]; life[i] = max[i] - 1e-3 - dt;
        kind[i] = g.kind[slot]; seed[i] = g.seed[slot]; drag[i] = g.drag[slot]; grav[i] = g.grav[slot]; wind[i] = g.wind[slot];
      }
    }
    for (let i = 0; i < this.n;) {
      dt = held ? (free[i] > 50 ? realDt : free[i] > 0 ? realDt * grace(GRACE - free[i]) : 0) : worldDt;
      if (held && free[i] > 0 && free[i] < 50) free[i] -= realDt;
      life[i] += dt;
      // (time wound back: one that goes back past its beginning is gone, as one that reaches its end is)
      if (life[i] >= max[i] || life[i] < 0) {
        if (dt > 0 && life[i] >= max[i] && this.gCap > 0) {
          const slot = this.gHead, i2 = i * 2, i3 = i * 3, i4 = i * 4, s2 = slot * 2, s3 = slot * 3, s4 = slot * 4;
          g.t[slot] = this.now;
          g.p[s3] = p[i3]; g.p[s3 + 1] = p[i3 + 1]; g.p[s3 + 2] = p[i3 + 2];
          g.v[s3] = v[i3]; g.v[s3 + 1] = v[i3 + 1]; g.v[s3 + 2] = v[i3 + 2];
          g.size[s2] = size[i2]; g.size[s2 + 1] = size[i2 + 1];
          g.col[s4] = col[i4]; g.col[s4 + 1] = col[i4 + 1]; g.col[s4 + 2] = col[i4 + 2]; g.col[s4 + 3] = col[i4 + 3];
          g.rot[s2] = rot[i2]; g.rot[s2 + 1] = rot[i2 + 1];
          g.max[slot] = max[i]; g.kind[slot] = kind[i]; g.seed[slot] = seed[i]; g.drag[slot] = drag[i]; g.grav[slot] = grav[i]; g.wind[slot] = wind[i];
          this.gHead = (slot + 1) % this.gCap;
          if (this.gCount < this.gCap) this.gCount++;
        }
        // (the last one takes its place)
        const j = --this.n;
        if (i !== j) {
          const i2 = i * 2, i3 = i * 3, i4 = i * 4, j2 = j * 2, j3 = j * 3, j4 = j * 4;
          p[i3] = p[j3]; p[i3 + 1] = p[j3 + 1]; p[i3 + 2] = p[j3 + 2];
          v[i3] = v[j3]; v[i3 + 1] = v[j3 + 1]; v[i3 + 2] = v[j3 + 2];
          size[i2] = size[j2]; size[i2 + 1] = size[j2 + 1];
          col[i4] = col[j4]; col[i4 + 1] = col[j4 + 1]; col[i4 + 2] = col[j4 + 2]; col[i4 + 3] = col[j4 + 3];
          rot[i2] = rot[j2]; rot[i2 + 1] = rot[j2 + 1];
          free[i] = free[j]; life[i] = life[j]; max[i] = max[j]; kind[i] = kind[j]; seed[i] = seed[j]; drag[i] = drag[j]; grav[i] = grav[j]; wind[i] = wind[j];
        }
        continue;
      }
      const k = dt < 0 ? 1 : Math.exp(-drag[i] * dt), a = i * 3;
      if (att && att.vortex) {
        // a whirlwind: within reach of it they are taken round it, out to its wall, and up
        const h = (p[a + 1] - att.y) / att.H;
        if (h > -0.05 && h < 1) {
          const hh = Math.max(0, h), bend = hh ** 1.6, dx = p[a] - att.x - att.lx * bend, dz = p[a + 2] - att.z - att.lz * bend, r = Math.hypot(dx, dz) || 1e-3;
          if (r < att.range) {
            const R = att.r0 + (att.r1 - att.r0) * hh ** 1.8, near = 1 - r / att.range, g = Math.min(1, att.grip * dt * (0.25 + near)), out = Math.max(-8, Math.min(8, (R * 1.05 - r) * 1.6)), vt = att.spin * (0.45 + 0.55 * near);
            v[a] += ((-dz / r) * vt + (dx / r) * out - v[a]) * g; v[a + 1] += (att.lift * (0.35 + near) - v[a + 1]) * g; v[a + 2] += ((dx / r) * vt + (dz / r) * out - v[a + 2]) * g;
          }
        }
      } else if (att) {
        // something draws them to it: they wind in, and are gone when they reach it
        const dx = att.x - p[a], dy = att.y - p[a + 1], dz = att.z - p[a + 2], r = Math.hypot(dx, dy, dz);
        if (r < att.kill) life[i] = max[i];
        else if (r < att.range) {
          const g = (att.pull * dt) / (1 + r * 0.12) / r, slow = Math.exp(-0.9 * dt);
          v[a] = v[a] * slow + (dx + dz * att.swirl) * g; v[a + 1] = v[a + 1] * slow + dy * g; v[a + 2] = v[a + 2] * slow + (dz - dx * att.swirl) * g;
        }
      }
      v[a] = v[a] * k + wx * wind[i] * dt; v[a + 1] = v[a + 1] * k + grav[i] * dt; v[a + 2] = v[a + 2] * k + wz * wind[i] * dt;
      p[a] += v[a] * dt; p[a + 1] += v[a + 1] * dt; p[a + 2] += v[a + 2] * dt;
      rot[i * 2] += rot[i * 2 + 1] * dt;
      const t = life[i] / max[i], i4 = i * 4, i2 = i * 2;
      A[i4] = p[a]; A[i4 + 1] = p[a + 1]; A[i4 + 2] = p[a + 2]; A[i4 + 3] = size[i2] + (size[i2 + 1] - size[i2]) * t;
      B[i4] = t; B[i4 + 1] = seed[i]; B[i4 + 2] = kind[i]; B[i4 + 3] = rot[i2];
      C[i4] = col[i4]; C[i4 + 1] = col[i4 + 1]; C[i4 + 2] = col[i4 + 2]; C[i4 + 3] = col[i4 + 3];
      D[a] = v[a]; D[a + 1] = v[a + 1]; D[a + 2] = v[a + 2];
      i++;
    }
    this.geometry.instanceCount = this.n;
    // (nothing in it, nothing sent: to the card a stretch of none means all the rest of it, thousands, every frame)
    if (this.n) {
      const attrs = this.attrs;
      for (let k = 0; k < 4; k++) {
        const at = attrs[k];
        at.clearUpdateRanges?.();
        at.addUpdateRange?.(0, this.n * at.itemSize);
        at.needsUpdate = true;
      }
    }
  }
}

export function createFx(air, { mobile = false } = {}) {
  const U = air.uniforms;
  const gCap = mobile ? 3500 : 12000;
  const light = new Pool(mobile ? 4800 : 9000, true, gCap), soft = new Pool(mobile ? 2600 : 5000, false, gCap), group = new THREE.Group();
  // (what a blast throws, asked for with `quick`: kept apart, because it goes by a clock of its own. A shock's wind is
  // not slowed when the world is: see `update`.)
  const gale = new Pool(mobile ? 3600 : 7000, false, gCap);
  for (const pool of [light, soft, gale]) { air.share(pool.mesh.material); pool.mesh.material.uniforms = { ...Object.fromEntries(Object.keys(U).map((k) => [k, U[k]])), ...SIGHT }; }
  group.add(soft.mesh, gale.mesh, light.mesh);
  const rnd = (a = 1) => (Math.random() - 0.5) * 2 * a;
  let gradeScale = 1, pressure = 0, budgetAcc = 0;
  return {
    group, rnd,
    /** A place every mark is drawn to: { x, y, z, pull, swirl, kill, range }, or null. */
    attract: null,
    get count() { return light.n + soft.n + gale.n; },
    /** Scales particle spawn density for quality tier (0.4..1). */
    setScale(v) { gradeScale = Math.max(0.35, Math.min(1, Number(v) || 1)); },
    /** Dynamic frame-budget pressure (0..1) from budget.js: smoothly trims burst density without popping. */
    setPressure(p) { pressure = Math.max(0, Math.min(1, Number(p) || 0)); },
    /** One mark. kind: see the head of this file. */
    spawn(o) {
      const keep = gradeScale * (1 - 0.45 * pressure);
      if (keep < 0.995) {
        budgetAcc += keep;
        if (budgetAcc < 1) return;
        budgetAcc -= 1;
      }
      (o.quick ? gale : o.kind === 2 || o.kind === 4 ? soft : light).add(o);
    },
    /** dt: the world's time. quick: the time for what was spawned `quick` (the same, unless something has slowed the world that does not slow them). */
    /** (time stopped: how long that was for whoever stopped it, `realDt`) */
    update(dt, quick = dt, realDt = 0) { const w = U.uWind.value, x = w.x * w.z * 6, z = w.y * w.z * 6; light.update(dt, x, z, this.attract, realDt); soft.update(dt, x, z, this.attract, realDt); gale.update(quick, x, z, this.attract, realDt); },
    /** Whether what is spawned now is spawned in stopped time. */
    set still(v) { light.still = soft.still = gale.still = v; },
  };
}
