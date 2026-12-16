// The black sun's beam as it burns (blendi's pick of three concepts, 2026-12-09: "the energy torrent"): raw violent
// energy drawn with a bold hand. A white-hot core, crimson light round it, heavy black brush strokes winding down its
// whole length, and where it lands a burst of pointed rays, black shards, and thin rings riding the ground away.
//
// All of it is drawn: nothing here knows of the fight. The black strokes and the burst are redrawn some twelve times a
// second and held between (never smoothly), as a hand would redraw them. The strokes' bristles are the night's own
// painted strokes (public/boss/night/strokes.webp), given by whoever makes this.
import * as THREE from 'three';

const LEN = 700, UP = new THREE.Vector3(0, 1, 0);
const VERT = /* glsl */ `varying vec2 vXZ; varying float vH; varying vec3 vN; varying vec3 vV;
  void main() { vec4 w = modelMatrix * vec4(position, 1.0); vXZ = position.xz; vH = position.y; vN = mat3(modelMatrix) * vec3(position.x, 0.0, position.z); vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const HASH = /* glsl */ `float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
  float vnoise(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(hash(i), hash(i + 1.0), f); }`;

export function createTorrent({ scene, tex }) {
  const now = { value: 0 }, on = { value: 0 }, inside = { value: 0 }, near = { value: 0 }, bright = { value: 1 };
  const tube = (r) => new THREE.CylinderGeometry(r, r, 1, 40, 1, true).translate(0, 0.5, 0);
  // ---- its light: three tubes, one inside another, each most where it is looked through ----
  const light = (r, col, pow, streak, dim, edge) => {
    const m = new THREE.Mesh(tube(r), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: { uNow: now, uOn: on, uIn: inside, uBright: bright, tS: { value: tex }, uCol: { value: new THREE.Vector3(...col) }, uPow: { value: pow }, uStreak: { value: streak }, uDim: { value: dim }, uEdge: { value: edge } },
      vertexShader: VERT,
      fragmentShader: /* glsl */ `uniform float uNow, uOn, uIn, uBright, uPow, uStreak, uDim, uEdge; uniform vec3 uCol; uniform sampler2D tS; varying vec2 vXZ; varying float vH; varying vec3 vN; varying vec3 vV;
        ${HASH}
        void main() {
          float e = abs(dot(normalize(vN), normalize(vV)));
          float a = atan(vXZ.y, vXZ.x) / 6.2832, h = vH * ${LEN.toFixed(1)};
          // (what rushes down it: the painted strokes, drawn out long and going by fast, twice over)
          float s = texture2D(tS, vec2(a * 2.0, h * 0.011 + uNow * 1.9)).r * 0.9 + texture2D(tS, vec2(a * 3.0 + 0.37, h * 0.019 + uNow * 3.1)).r * 0.6;
          float beat = 0.86 + 0.14 * sin(h * 0.7 - uNow * 46.0) * sin(h * 0.19 + floor(uNow * 14.0) * 2.7);
          // (it thins to nothing far up, where it goes into the sky; and comes on from the ground up)
          float up = 1.0 - smoothstep(0.55, 1.0, vH);
          float lines = texture2D(tS, vec2(a * 4.0 + 0.2, h * 0.006 + uNow * 1.3)).r;
          vec3 col = uCol * (pow(e, uPow) * beat * (0.72 + 0.7 * lines) + s * uStreak) * smoothstep(0.0, uEdge, e);
          gl_FragColor = vec4(col * uOn * uBright * up * mix(1.0, uDim, uIn), 1.0);
        }` }));
    m.frustumCulled = false; m.visible = false; m.renderOrder = 8; scene.add(m); return m;
  };
  // (from inside it, where it has you, its outer light is all but put out: what is seen then is its core by you and its strokes going down, not a red wall)
  const halo = light(2.3, [0.7, 0.03, 0.02], 2.4, 0.0, 0.3, 0.8), body = light(1, [2.3, 0.2, 0.13], 0.9, 1.3, 0.4, 0.16), mid = light(0.7, [1.9, 0.45, 0.32], 1.5, 1.1, 0.6, 0.4), core = light(0.36, [2.5, 2.1, 1.95], 0.9, 0.5, 1, 0.3);
  // ---- its black strokes: three of them wound round it, each its own pitch, going down ----
  // (blendi, of the first take, 2026-12-09: "look how much more insane the concept looks": there they are not bands lying on it but tight coils standing off it,
  // each a bundle of thin black lines, loop after loop down its length, leaning this way and that)
  const stroke = (r, pitch, seed) => {
    const m = new THREE.Mesh(tube(r), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { uNow: now, uOn: on, uIn: inside, tS: { value: tex }, uPitch: { value: pitch }, uSeed: { value: seed } }, vertexShader: VERT,
      fragmentShader: /* glsl */ `uniform float uNow, uOn, uIn, uPitch, uSeed; uniform sampler2D tS; varying vec2 vXZ; varying float vH; varying vec3 vN; varying vec3 vV;
        ${HASH}
        void main() {
          float a = atan(vXZ.y, vXZ.x) / 6.2832, h = vH * ${LEN.toFixed(1)}, tq = floor(uNow * 12.0);
          float ink = 0.0;
          for (int i = 0; i < 2; i++) {
            float fi = float(i) + uSeed, pitch = uPitch * (1.0 + 0.4 * float(i));
            // (each loop leans, and not as the one before it)
            float lean = 0.5 * sin(6.2832 * a + h * 0.11 + fi * 2.1) + 0.07 * sin(12.566 * a - h * 0.2 + fi);
            float ph = a + h / pitch + lean + uNow * (1.7 + 0.5 * float(i)) + fi * 0.27;
            // (across the coil; and along it, which goes on unbroken round the back)
            float s = fract(ph) - 0.5, L = floor(ph) - a + fi * 9.1;
            // (it is in lengths, a loop or two each, that come to a point at either end; redrawn, never quite where it was)
            float n = vnoise(L * 0.8 + hash(tq + fi) * 0.05);
            float w = 0.24 * smoothstep(0.2, 0.45, n) * (0.85 + 0.3 * hash(tq * 1.7 + fi));
            float d = abs(s) / max(w, 0.0001);
            // (a bundle of hairs, the painted strokes drawn out along it, about one bold line that is not in its middle)
            float br = texture2D(tS, vec2(s * 2.4 + fi * 0.33 + hash(tq + fi) * 0.5, L * 0.3)).r;
            float hairs = smoothstep(0.08, 0.3, br) * (1.0 - smoothstep(0.65, 1.0, d));
            float bold = 1.0 - smoothstep(0.2, 0.3, abs(s - w * 0.25 * sin(L * 5.0)) / max(w, 0.0001));
            ink = max(ink, max(hairs, bold) * step(0.004, w));
          }
          float up = 1.0 - smoothstep(0.5, 0.95, vH);
          // (round its far side, and from within, fainter)
          float al = ink * uOn * up * (gl_FrontFacing ? 1.0 : 0.6) * mix(1.0, 0.5, uIn);
          if (al < 0.01) discard;
          gl_FragColor = vec4(0.0, 0.0, 0.0, al);
        }` }));
    m.frustumCulled = false; m.visible = false; m.renderOrder = 9; scene.add(m); return m;
  };
  const strokes = stroke(1.42, 5.2, 0), wisps = stroke(1.9, 8.0, 3.7);
  // ---- where it lands: pointed rays and black shards, turned to whoever looks; redrawn and held ----
  const burst = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uNow: now, uOn: on, uBright: bright, uIn: near },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `uniform float uNow, uOn, uBright, uIn; varying vec2 vUv;
      ${HASH}
      float spikes(float ang, float r, float n, float seed, float thin) {
        float c = (ang / 6.2832 + 0.5) * n, cell = floor(c), f = abs(fract(c) - 0.5) * 2.0, hs = hash(cell * 1.31 + seed);
        float len = 0.16 + 0.84 * hs * hs;
        return (1.0 - smoothstep(0.0, 0.06, f - thin * (1.0 - r / len))) * step(r, len);
      }
      void main() {
        float r = length(vUv), ang = atan(vUv.y, vUv.x), tq = floor(uNow * 13.0);
        if (r > 1.0) discard;
        float big = spikes(ang, r * 1.35, 17.0, tq * 7.3, 0.62), fine = max(spikes(ang + 0.7, r * 1.15, 43.0, tq * 3.1 + 9.0, 0.5), spikes(ang + 0.3, r, 89.0, tq * 5.3 + 4.0, 0.42));
        float heart = 1.0 - smoothstep(0.0, 0.16, r), glow = pow(max(0.0, 1.0 - r), 2.6);
        vec3 col = vec3(2.6, 0.2, 0.1) * max(big, fine * 0.8) * (1.0 - 0.45 * r) + vec3(2.6, 1.7, 1.4) * max(big, fine) * (1.0 - smoothstep(0.0, 0.36, r)) + vec3(3.0, 2.6, 2.4) * heart + vec3(1.5, 0.1, 0.05) * glow;
        // (black shards going out from it: each a splinter some way off its middle)
        float shard = 0.0;
        for (int j = 0; j < 2; j++) { float fj = float(j), c = (ang / 6.2832 + 0.5) * (37.0 + 22.0 * fj) + fj * 0.4, cell = floor(c), f = abs(fract(c) - 0.5) * 2.0, hs = hash(cell * 2.17 + tq * 5.9 + 3.0 + fj * 11.0);
          float at = 0.16 + 0.7 * hash(cell + tq + fj * 5.0), far = 0.035 + 0.06 * hs, q = (r - at) / far;
          shard = max(shard, step(0.45, hs) * step(0.0, q) * step(q, 1.0) * (1.0 - smoothstep(0.0, 0.08, f - 0.55 * (1.0 - q)))); }
        col *= 1.0 - shard;
        gl_FragColor = vec4(col * uOn * uBright * mix(1.0, 0.2, uIn) * mix(1.0, smoothstep(0.1, 0.5, r), uIn), shard * uOn * 0.95 * (1.0 - 0.5 * uIn));
      }` }));
  burst.frustumCulled = false; burst.visible = false; burst.renderOrder = 10; scene.add(burst);
  // ---- and on the ground about it: thin rings going out, each only arcs of a ring ----
  const rings = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { uNow: now, uOn: on, uBright: bright },
    vertexShader: 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `uniform float uNow, uOn, uBright; varying vec2 vP;
      ${HASH}
      void main() {
        float r = length(vP), ang = atan(vP.y, vP.x) / 6.2832 + 0.5, v = 0.0;
        if (r > 1.0) discard;
        for (int i = 0; i < 6; i++) {
          float fi = float(i), t = fract(uNow * 0.7 + fi / 6.0), n = floor(uNow * 0.7 + fi / 6.0);
          float R = 0.1 + 0.9 * (1.0 - (1.0 - t) * (1.0 - t)), wide = 0.0018 + 0.003 * (1.0 - t);
          float arc = smoothstep(0.2, 0.36, vnoise(ang * 7.0 + hash(n + fi * 3.0) * 40.0));
          v += (1.0 - smoothstep(0.0, wide, abs(r - R))) * (1.0 - t) * arc;
        }
        gl_FragColor = vec4(vec3(5.0, 1.0, 0.5) * v * uOn * uBright, 1.0);
      }` }));
  rings.frustumCulled = false; rings.visible = false; rings.renderOrder = 7; scene.add(rings);
  const all = [halo, body, mid, core, strokes, wisps, burst, rings], q = new THREE.Quaternion(), axis = new THREE.Vector3(), rel = new THREE.Vector3();
  return {
    /** How bright all its light is, of what it was made (for the page's dial). */
    set bright(v) { bright.value = v; },
    /** Shown: standing at `at` (the ground), going up along `dir` (a unit), so wide (m, its radius), so much there (0 to 1). `tilt`: the ground's way up there. */
    show(at, dir, wide, k, camera, time, tilt = UP) {
      const vis = k > 0.004; for (const m of all) m.visible = vis; if (!vis) return;
      now.value = time; on.value = k;
      q.setFromUnitVectors(UP, dir);
      // (its core is never still: redrawn a little wider and narrower)
      const jit = 1 + 0.16 * Math.sin(Math.floor(time * 24) * 12.9898);
      for (const m of [halo, body, mid, core, strokes, wisps]) { m.position.copy(at); m.quaternion.copy(q); const w = wide * (m === core ? jit : 1); m.scale.set(w, LEN, w); }
      // (whoever looks from within it)
      rel.copy(camera.position).sub(at); axis.copy(dir).multiplyScalar(rel.dot(dir)); const off = rel.sub(axis).length();
      inside.value = 1 - THREE.MathUtils.smoothstep(off, wide * 0.7, wide * 1.25);
      burst.position.copy(at).addScaledVector(UP, wide * 0.5); burst.quaternion.copy(camera.quaternion); // (whoever it stands on, or by: the burst is between them and their own eyes, so it is drawn small and faint for them, and its middle not at all)
      near.value = 1 - THREE.MathUtils.smoothstep(camera.position.distanceTo(at), wide * 3.2, wide * 7);
      burst.scale.setScalar(wide * 7.2 * (0.6 + 0.4 * k) * (1 - 0.4 * near.value));
      rings.position.copy(at).addScaledVector(tilt, 0.35); rings.quaternion.setFromUnitVectors(UP, tilt); rings.scale.setScalar(wide * 8.5);
    },
    hide() { for (const m of all) m.visible = false; },
  };
}
