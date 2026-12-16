// How the shield (shield.js) is seen: a shell of pale blue cells round whoever raised it, in the Ward's own light
// (ward.js). Each thing it shows is something a player needs to know: that it is up (the cells spread over it from
// before them), where it was struck (the cells there light, and a ring goes out from them), how much it has left (cells
// crack, then go dark), that it is about to come down by itself (it wavers), and that it broke (it bursts outward).
//
// One mesh, one draw. The cells are the corners of a divided icosahedron: in each of its triangles the nearest corner
// says which cell a point is in, so they are true hexagons (and the twelve pentagons a ball must have), with no picture.
import * as THREE from 'three';
import { SHIELD } from './shield.js';

export const SHIELD_R = 1.25;
const HITS = 4;

export function createShieldFx({ scene, fx, heard = null }) {
  const src = new THREE.IcosahedronGeometry(1, 3), P = src.attributes.position, n = P.count;
  // (a number of its own for each cell, the same at every corner that touches it: which go first, as it cracks and as it goes)
  const b = new Float32Array(n * 3), seeds = new Float32Array(n * 3), c = [0, 1, 2].map(() => new Float32Array(n * 3));
  const seedOf = (i) => { const s = Math.sin(Math.round(P.getX(i) * 500) * 12.9898 + Math.round(P.getY(i) * 500) * 78.233 + Math.round(P.getZ(i) * 500) * 37.719) * 43758.5453; return s - Math.floor(s); };
  for (let i = 0; i < n; i++) {
    const t0 = i - (i % 3); b[i * 3 + (i % 3)] = 1;
    for (let k = 0; k < 3; k++) seeds[i * 3 + k] = seedOf(t0 + k);
    for (let k = 0; k < 3; k++) c[k].set([P.getX(t0 + k), P.getY(t0 + k), P.getZ(t0 + k)], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', P.clone()); g.setAttribute('aB', new THREE.BufferAttribute(b, 3)); g.setAttribute('aS', new THREE.BufferAttribute(seeds, 3));
  c.forEach((a, k) => g.setAttribute(`aC${k}`, new THREE.BufferAttribute(a, 3)));
  src.dispose();
  const hits = Array.from({ length: HITS }, () => new THREE.Vector4(0, 1, 0, -99));
  const u = { uAge: { value: 0 }, uNow: { value: 0 }, uK: { value: 1 }, uEnd: { value: 0 }, uGone: { value: 1 }, uBurst: { value: 0 }, uPerfect: { value: -99 }, uFront: { value: new THREE.Vector3(0, 0, 1) }, uHits: { value: hits } };
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: u,
    vertexShader: /* glsl */ `
      attribute vec3 aB; attribute vec3 aS; attribute vec3 aC0; attribute vec3 aC1; attribute vec3 aC2; uniform float uBurst;
      varying vec3 vB; varying vec3 vS; varying vec3 vC0; varying vec3 vC1; varying vec3 vC2; varying vec3 vN; varying vec3 vW; varying float vIn;
      void main() {
        vB = aB; vS = aS; vC0 = aC0; vC1 = aC1; vC2 = aC2; vN = position;
        vec4 w = modelMatrix * vec4(position * (1.0 + uBurst), 1.0); vW = w.xyz;
        // (1 with the eye inside it, or nearly: first person sees out through it)
        vIn = 1.0 - smoothstep(${(SHIELD_R * 1.05).toFixed(2)}, ${(SHIELD_R * 1.7).toFixed(2)}, distance(cameraPosition, (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz));
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vB; varying vec3 vS; varying vec3 vC0; varying vec3 vC1; varying vec3 vC2; varying vec3 vN; varying vec3 vW; varying float vIn;
      uniform float uAge, uNow, uK, uEnd, uGone, uPerfect; uniform vec3 uFront; uniform vec4 uHits[${HITS}];
      void main() {
        // which cell this is of (the nearest corner), and how far in from its edge (0 on it)
        float m = max(vB.x, max(vB.y, vB.z)), lo = min(vB.x, min(vB.y, vB.z)), in1 = m - (1.0 - m - lo);
        vec3 c = vB.x >= m ? vC0 : vB.y >= m ? vC1 : vC2;
        float seed = vB.x >= m ? vS.x : vB.y >= m ? vS.y : vS.z, wide = fwidth(in1);
        float edge = 1.0 - smoothstep(0.05, 0.1 + wide * 1.5, in1);
        // raised: the cells come on from before them, round to behind
        float on = smoothstep(0.0, 0.05, uAge - 0.1 * (0.5 - 0.5 * dot(c, uFront)));
        // gone: the cells go out one by one
        on *= 1.0 - smoothstep(seed * 0.7, seed * 0.7 + 0.3, uGone);
        // what it has left: cells crack from three quarters of it, and go dark from under half
        float crackedCell = smoothstep(0.0, 0.05, seed - uK - 0.15), out1 = smoothstep(0.0, 0.05, seed - uK - 0.45);
        // (a crack: one thin broken line across the cell, its way and its bends the cell's own)
        vec3 cu = normalize(cross(c, vec3(sin(seed * 40.0), cos(seed * 40.0), 0.31))), cv = cross(c, cu);
        float ca = dot(vN, cu), cb = dot(vN, cv), line = ca - 0.05 * sin(cb * 38.0 + seed * 20.0) - 0.025 * sin(cb * 90.0);
        float crack = crackedCell * (1.0 - smoothstep(0.004, 0.008 + 1.5 * fwidth(line), abs(line)));
        vec3 eye = normalize(cameraPosition - vW);
        float face = dot(normalize(vN), eye), rim = pow(1.0 - abs(face), 2.4);
        // (the half of it between the eye and them is let nearly go: what they are fighting is seen through it)
        float near = mix(1.0, 0.35, smoothstep(0.0, 0.5, face));
        float flare = exp(-uAge * 7.0);
        float lit = 0.0, ring = 0.0;
        for (int i = 0; i < ${HITS}; i++) {
          float t = uNow - uHits[i].w; if (t > 1.0) continue;
          float a = acos(clamp(dot(c, uHits[i].xyz), -1.0, 1.0));
          lit += exp(-t * 5.0) * smoothstep(0.75, 0.15, a);
          ring += exp(-t * 5.0) * exp(-pow((a - t * 7.0) / 0.3, 2.0));
        }
        float p = uNow - uPerfect, perfect = p < 1.0 ? exp(-p * 4.5) : 0.0;
        vec3 cool = vec3(0.35, 1.15, 1.7), pale = vec3(1.5, 2.2, 2.5), gold = vec3(2.2, 1.35, 0.35);
        float shell = (0.025 + 0.2 * rim + edge * (0.16 + 0.5 * rim)) * near;
        shell *= 1.0 - 0.55 * uEnd * (0.5 + 0.5 * cos(uNow * 26.0));
        vec3 col = cool * shell * mix(1.0, 0.5, vIn) * (1.0 - out1) + pale * crack * 0.4 * near * (1.0 - out1);
        col += cool * flare * (0.1 + 0.6 * edge) * near;
        col += pale * (lit * (0.2 + 0.6 * edge) + ring * (0.06 + 0.5 * edge)) * near * mix(1.0, 0.6, vIn);
        col = mix(col, gold * (0.04 + 0.45 * edge + 0.3 * rim) * near * mix(1.0, 0.5, vIn), min(1.0, perfect * 1.6));
        gl_FragColor = vec4(col * on, 1.0);
        if (max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)) < 0.004) discard;
      }`,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.scale.setScalar(SHIELD_R); mesh.renderOrder = 11; mesh.visible = false; mesh.frustumCulled = false;
  scene.add(mesh);
  let up = false, gone = 1, burst = false, next = 0, readyWarm = 0;
  const tmp = new THREE.Vector3();
  const cue = (what) => heard?.('barrier', { what });

  return {
    mesh,
    get shown() { return mesh.visible; },
    /** Round this place (their chest). */
    at(p) { mesh.position.copy(p); },
    raise(front = null) {
      up = true; burst = false; gone = 0; u.uAge.value = 0; u.uGone.value = 0; u.uBurst.value = 0; u.uK.value = 1; u.uEnd.value = 0; u.uPerfect.value = -99;
      for (const h of hits) h.w = -99;
      if (front) u.uFront.value.copy(front);
      mesh.visible = true; cue('raise');
    },
    /** Struck from `way` (a unit vector, out from them toward what struck). */
    struck(way, perfect = false) {
      const h = hits[next++ % HITS]; h.set(way.x, way.y, way.z, u.uNow.value);
      if (perfect) u.uPerfect.value = u.uNow.value;
      cue(perfect ? 'perfect' : 'hit');
      for (let k = 0; k < (perfect ? 14 : 6); k++) fx.spawn({ kind: 3, x: mesh.position.x + way.x * SHIELD_R, y: mesh.position.y + way.y * SHIELD_R, z: mesh.position.z + way.z * SHIELD_R, vx: way.x * 2 + fx.rnd(2.2), vy: way.y * 2 + fx.rnd(2.2) + 0.6, vz: way.z * 2 + fx.rnd(2.2), life: 0.3 + 0.25 * Math.random(), size: [0.08, 0.02], colour: perfect ? [2, 1.5, 0.7] : [0.6, 1.4, 1.8], drag: 2 });
    },
    lower() { up = false; },
    shatter() {
      up = false; burst = true; cue('break');
      for (let k = 0; k < 46; k++) {
        const y = 1 - (2 * (k + 0.5)) / 46, s = Math.sqrt(1 - y * y), a = k * 2.39996; tmp.set(Math.cos(a) * s, y, Math.sin(a) * s);
        fx.spawn({ kind: 3, x: mesh.position.x + tmp.x * SHIELD_R, y: mesh.position.y + tmp.y * SHIELD_R, z: mesh.position.z + tmp.z * SHIELD_R, vx: tmp.x * 4 + fx.rnd(1), vy: tmp.y * 3 + fx.rnd(1) + 0.8, vz: tmp.z * 4 + fx.rnd(1), life: 0.45 + 0.35 * Math.random(), size: [0.15, 0.04], colour: [0.6, 1.4, 1.8], grav: -5, drag: 1 });
      }
    },
    /** Each frame: `k` what it has left (0 to 1), `age` how long it has stood (s). */
    update(dt, k = 1, age = u.uAge.value + dt) {
      u.uNow.value += dt;
      if (readyWarm > 0 && --readyWarm === 0 && !up) mesh.visible = false;
      if (!mesh.visible) return;
      if (up) { u.uAge.value = age; u.uK.value = k; u.uEnd.value = Math.max(0, Math.min(1, (age - (SHIELD.lasts - 0.45)) / 0.15)); return; }
      gone = Math.min(1, gone + dt / (burst ? 0.28 : 0.2)); u.uAge.value += dt; u.uEnd.value = 0; u.uGone.value = gone; if (burst) u.uBurst.value = 0.28 * gone;
      if (gone >= 1 && readyWarm <= 0) mesh.visible = false;
    },
    /** Drawn for a few frames with nothing of it seen, so that the first raised does not stall while the card builds it. */
    warm() { u.uGone.value = 1; gone = 1; mesh.visible = true; readyWarm = 4; },
    clear() { up = false; gone = 1; u.uGone.value = 1; mesh.visible = false; },
  };
}
