// What the night wizard's claws leave in the air (blendi, 2026-12-09, of the sunfire a fist of the Sun That Walks pulls after it: "let's do just this
// one, better than Hyperion!!"; "especially when cleave slow motion was activated"). A hand of his that goes fast tears the night open behind it:
// five gashes, one to a claw, burning, with a line of black along each side: white-hot at the claw and going to red and then to nothing behind it. They
// are his: redrawn some eleven times a second and held between, as he is, and torn at their ends as a dry brush leaves off.
//
// Where the fist's ribbon was one strip, this is a strip the width of his spread hand with the five claws drawn across it; it is as old as the
// fight's own time makes it, so what slows the fight holds it in the air. Sparks leave it while it is hot.
//
// All of it is drawn: nothing here knows of the fight. Whoever makes it says where each hand is.
import * as THREE from 'three';

/** How long what a claw leaves is seen (s); half the width of the five across (of his height); how many places along it are kept. */
const TRAIL = { lasts: 0.7, wide: 0.2, most: 72 };
/** How fast a hand must go to tear any (his heights a second), and so much faster again it tears fully. */
const TEAR = { from: 1.3, over: 1.9, holds: 0.2, most: 9, over_s: 0.09 };   // (measured, of his own body: his gallop and his casts go at 3 to 8; a pose he snaps to, at 20 and over. holds: a tear once begun goes on so long (s) as it dies)

export function createClawTrail({ scene, spark = null }) {
  const now = { value: 0 }, gain = { value: 1 };
  const T = new THREE.Vector3(), S = new THREE.Vector3();
  const material = (seed) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uNow: now, uGain: gain, uSeed: { value: seed } },
    vertexShader: /* glsl */ `attribute vec3 aAt; varying vec3 vAt; void main() { vAt = aAt; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `uniform float uNow, uGain, uSeed; varying vec3 vAt;
      float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
      float vn(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(i), h1(i + 1.0), f); }
      void main() {
        // (vAt: how old, 0 at the claw to 1; how far across the hand, -1 to 1; how hard the hand was going when it left this)
        float age = vAt.x, k = min(1.0, vAt.z), tq = floor(uNow * 11.0);
        vec3 col = vec3(0.0); float al = 0.0;
        for (int i = 0; i < 5; i++) {
          float fi = float(i), sd = uSeed + fi * 7.3 + tq * 1.7;
          // (each claw's own line across the hand, a little out of its place at each drawing; the middle ones the longest)
          float c = (fi - 2.0) * 0.4 + (h1(sd) - 0.5) * 0.07 + (vn(age * 9.0 + sd) - 0.5) * 0.06 * (0.4 + age);
          float len = (1.0 - 0.14 * abs(fi - 2.0)) * (0.82 + 0.3 * h1(sd + 3.0)), u = age / len;
          if (u > 1.0) continue;
          // (a blade: a point at the claw, widest a little behind it, drawn out to a point where it ends; its end is dry and breaks off)
          float w = 0.125 * smoothstep(0.0, 0.07, u) * pow(1.0 - u, 0.75) * (0.75 + 0.5 * k);
          float dry = step(0.5 + 1.1 * (1.0 - u), vn(age * 34.0 + sd * 5.0) + 0.55) * step(0.5, u);
          float d = abs(vAt.y - c);
          // (the gash itself burns; a line of black lies along each side of it, as his own outline is drawn)
          float fire = (1.0 - smoothstep(w * 0.8, w, d)) * (1.0 - dry);
          float sheath = (1.0 - smoothstep(w * 1.45, w * 1.7, d)) * (1.0 - dry) * (1.0 - fire) * step(0.02, w);
          float halo = exp(-max(0.0, d - w) * 20.0) * (1.0 - u) * (1.0 - u);
          // (white-hot at the claw and down its middle; orange behind it; then his red, going dark)
          float heat = pow(1.0 - u, 1.5) * (0.55 + 0.45 * (1.0 - smoothstep(0.0, w, d)));
          vec3 line = mix(vec3(1.25, 0.04, 0.02), vec3(3.2, 0.5, 0.1), smoothstep(0.2, 0.6, heat)); line = mix(line, vec3(5.4, 4.3, 3.3), smoothstep(0.68, 0.95, heat));
          col += line * fire * (0.5 + 0.5 * (1.0 - u)) + vec3(1.6, 0.07, 0.03) * halo * 0.35;
          al = max(al, max(fire, sheath * 0.9));
        }
        // (a weak tear is none: thin faint lines of it were a scribble)
        float on = smoothstep(0.3, 0.75, vAt.z) * uGain * smoothstep(0.0, 0.03, age);
        if ((al + col.r) * on < 0.006) discard;
        // (the black of it hides what is behind; its burning lines are light laid over)
        gl_FragColor = vec4(col * on, al * on);
      }`,
  });
  const hands = [];
  /** Another hand of his: `at(P, Q)` sets P to the middle of its claws and Q to a place across the hand from it (for how the five lie); `big`: how wide for his long arm's. */
  function hand(at, big = 1) {
    const N = TRAIL.most, geo = new THREE.BufferGeometry(), pos = new Float32Array(N * 6), aAt = new Float32Array(N * 6), index = [];
    for (let i = 0; i < N - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aAt', new THREE.BufferAttribute(aAt, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setIndex(index); geo.setDrawRange(0, 0);
    const m = new THREE.Mesh(geo, material(Math.random() * 40)); m.frustumCulled = false; m.renderOrder = 6; /* (over his own smoke, which would hide it) */ m.visible = false; scene.add(m);
    hands.push({ sx: 0, sy: 0, sz: 0, at, big, m, geo, pos, aAt, pts: [], P: new THREE.Vector3(), Q: new THREE.Vector3(), seen: 0, owed: 0 });
  }
  /** A frame of it. `dt`: the fight's own time; `tall`: his height now (m); `on`: 0 hides it (it fades as its places age), 1 tears; `root`: where the middle of him is (x y z): a hand goes as fast as it goes from that, so his flight over the ground is not a blow. */
  function run(dt, time, camera, tall, on = 1, root = null) {
    now.value = time;
    for (const h of hands) {
      const pts = h.pts; h.at(h.P, h.Q);
      for (const p of pts) p.t += dt;
      while (pts.length && pts[pts.length - 1].t > TRAIL.lasts) pts.pop();
      const head = pts[0], gone = head ? Math.hypot(h.P.x - head.x, h.P.y - head.y, h.P.z - head.z) : 1e9;
      if (head && gone > 14 * tall * Math.max(dt, 0.004) + 0.6 * tall) pts.length = 0;   // (he is somewhere else all at once: nothing is drawn across)
      // (how hard the hand itself is going: his flight over the ground is not a blow)
      let v = 0;
      { const rx = h.P.x - (root ? root.x : 0), ry = h.P.y - (root ? root.y : 0), rz = h.P.z - (root ? root.z : 0);
        if (h.had && dt > 1e-4) {
          // (its way, not its shudder: what it does over a tenth of a second. One frame of it counts for no more than a fast arm's)
          let vx = (rx - h.rx) / dt, vy = (ry - h.ry) / dt, vz = (rz - h.rz) / dt; const raw = Math.hypot(vx, vy, vz), cap = TEAR.most * tall; if (raw > cap) { vx *= cap / raw; vy *= cap / raw; vz *= cap / raw; }
          const e = 1 - Math.exp(-dt / TEAR.over_s); h.sx += (vx - h.sx) * e; h.sy += (vy - h.sy) * e; h.sz += (vz - h.sz) * e; v = Math.hypot(h.sx, h.sy, h.sz);
        }
        h.rx = rx; h.ry = ry; h.rz = rz; h.had = dt > 1e-4 || h.had; }
      h.v = v / tall;
      const k = on * Math.max(Math.min(1.25, Math.max(0, (v / tall - TEAR.from) / TEAR.over)), (pts[0]?.k ?? 0) * Math.exp(-dt / TEAR.holds));
      if (dt > 1e-4 && (!pts.length || gone > 0.004 * tall)) { pts.unshift({ x: h.P.x, y: h.P.y, z: h.P.z, sx: h.Q.x - h.P.x, sy: h.Q.y - h.P.y, sz: h.Q.z - h.P.z, t: 0, k }); if (pts.length > TRAIL.most) pts.pop(); }
      else if (pts.length) pts[0].k = Math.max(pts[0].k * 0.9, k);
      // (a blow is torn whole: what leads up to the fastest of it is drawn too)
      for (let i = 1; i < Math.min(pts.length, 5); i++) pts[i].k = Math.max(pts[i].k, pts[0].k * (1 - i * 0.2));
      let any = 0; for (const p of pts) any = Math.max(any, p.k);
      const n = pts.length;
      if (any < 0.04 || n < 3 || !camera) { h.m.visible = false; h.seen = 0; continue; }
      const w = TRAIL.wide * tall * h.big, pos = h.pos, at = h.aAt;
      for (let i = 0; i < n; i++) {
        const p = pts[i], a = pts[Math.max(0, i - 1)], c = pts[Math.min(n - 1, i + 1)];
        // (across it: as his hand lay, where that is seen; turned to the eye where it would be edge on)
        T.set(a.x - c.x, a.y - c.y, a.z - c.z); const tl = T.length() || 1; T.multiplyScalar(1 / tl);
        S.set(camera.position.x - p.x, camera.position.y - p.y, camera.position.z - p.z).cross(T); const l = S.length(); if (l > 1e-6) S.multiplyScalar(1 / l); else S.set(0, 1, 0);
        { const d = p.sx * T.x + p.sy * T.y + p.sz * T.z; let hx = p.sx - d * T.x, hy = p.sy - d * T.y, hz = p.sz - d * T.z; const hl = Math.hypot(hx, hy, hz);
          if (hl > 1e-5) { hx /= hl; hy /= hl; hz /= hl; const f = hx * S.x + hy * S.y + hz * S.z, sg = f < 0 ? -1 : 1, m = Math.min(1, Math.abs(f) * 1.6) * 0.6; S.set(S.x + (hx * sg - S.x) * m, S.y + (hy * sg - S.y) * m, S.z + (hz * sg - S.z) * m).normalize(); } }
        S.multiplyScalar(w);
        const o = i * 6, u = Math.min(1, p.t / TRAIL.lasts);
        pos[o] = p.x + S.x; pos[o + 1] = p.y + S.y; pos[o + 2] = p.z + S.z; pos[o + 3] = p.x - S.x; pos[o + 4] = p.y - S.y; pos[o + 5] = p.z - S.z;
        at[o] = u; at[o + 1] = 1; at[o + 2] = p.k; at[o + 3] = u; at[o + 4] = -1; at[o + 5] = p.k;
      }
      h.geo.attributes.position.needsUpdate = true; h.geo.attributes.aAt.needsUpdate = true; h.geo.setDrawRange(0, (n - 1) * 6);
      h.m.visible = true; h.seen = any;
      // (sparks leave it while it is hot: from near the claw, thrown the way the hand goes)
      if (spark && pts[0].k > 0.3 && n > 2) {
        h.owed += dt * 46 * pts[0].k;
        while (h.owed >= 1) { h.owed -= 1; const p = pts[Math.min(n - 1, 1 + Math.floor(Math.random() * Math.min(5, n - 1)))], q = pts[0], r = (Math.random() - 0.5) * 2 * w / (Math.hypot(p.sx, p.sy, p.sz) || 1);
          spark(p.x + p.sx * r, p.y + p.sy * r, p.z + p.sz * r, (q.x - p.x) * 6, (q.y - p.y) * 6, (q.z - p.z) * 6, pts[0].k); }
      }
    }
  }
  /** None of it (he is gone, or the fight begins again). */
  function clear() { for (const h of hands) { h.had = false; h.sx = h.sy = h.sz = 0; h.pts.length = 0; h.m.visible = false; h.seen = 0; } }
  return { hand, run, clear, gain, /** (for a check: how fast each hand goes, his heights a second) */ get speeds() { return hands.map((h) => h.v ?? 0); }, get debug() { return hands.map((h) => ({ vis: h.m.visible, n: h.pts.length, head: h.pts[0] ? [h.pts[0].x, h.pts[0].y, h.pts[0].z].map((v) => +v.toFixed(1)) : null, tail: h.pts.length ? [h.pts.at(-1).x, h.pts.at(-1).y, h.pts.at(-1).z].map((v) => +v.toFixed(1)) : null, ks: h.pts.map((q) => +q.k.toFixed(1)).join(' '), ts: h.pts.map((q) => +q.t.toFixed(2)).join(' ') })); }, get seen() { let s = 0; for (const h of hands) s = Math.max(s, h.seen); return s; },
    dispose() { for (const h of hands) { scene.remove(h.m); h.geo.dispose(); h.m.material.dispose(); } } };
}
