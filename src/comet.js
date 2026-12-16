// The night wizard's thrown shots (blendi's pick of three concepts, 2026-12-09: "the black-fire comet", "to the standard of the sun beam"):
// a small core of pure black with a white-hot crescent on its leading edge, wrapped in ragged crimson fire, and behind it a long tail
// of black and red brush strokes. Where one lands, a small burst of pointed rays and black shards, held a moment.
//
// Each is drawn, on one flat piece that faces whoever looks and lies along its flight as they see it: from the side a long comet, coming
// straight at you a black ball in a ring of white fire. It is redrawn some twelve times a second and held between, as a hand would
// redraw it. Its bristles are the painted strokes of the night (public/boss/night/strokes.webp), given by whoever makes this.
import * as THREE from 'three';

const HASH = /* glsl */ `float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
  float vnoise(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(hash(i), hash(i + 1.0), f); }`;
// (so far round its head, in its own radii, is drawn at all: its glow)
const REACH = 3.4;

export function createComets({ scene, tex, n = 16, pops = 10 }) {
  const now = { value: 0 }, bright = { value: 1 };
  const geo = new THREE.PlaneGeometry(2, 2);
  const VERT = /* glsl */ `uniform vec3 uAxis; uniform float uLen, uR; varying vec2 vQ; varying float vL;
    void main() {
      vec3 hw = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz, hv = (viewMatrix * vec4(hw, 1.0)).xyz, tv = (viewMatrix * vec4(hw - uAxis * uLen, 1.0)).xyz;
      // (where its tail ends as it is seen, at the depth of its head)
      vec2 d = tv.xy * (hv.z / min(tv.z, -0.05)) - hv.xy; float L2 = length(d);
      vec2 u = L2 > 0.0001 ? d / L2 : vec2(0.0, 1.0), p = vec2(-u.y, u.x);
      // (coming straight at you its tail would be hidden behind its head: it is drawn, so as much as this of it is always to be seen)
      float Lm = max(L2, min(uLen, 8.0 * uR));
      float E = ${REACH.toFixed(1)} * uR, along = mix(-E, Lm + uR, position.x * 0.5 + 0.5), across = position.y * 5.2 * uR;
      vQ = vec2(along, across) / uR; vL = Lm / uR;
      gl_Position = projectionMatrix * vec4(hv + vec3(u * along + p * across, 0.0), 1.0);
    }`;
  // (blendi, of the first take, 2026-12-09: "Look at the concept carefully, it is not at this level yet". There it is black FIRE: clumps of black flame with lit
  // orange edges and red between them, not a streak of orange; its core is mottled and its hot rim thin; and its tail bends)
  const FRAG = /* glsl */ `uniform float uNow, uSeed, uOn, uBright; uniform sampler2D tS; varying vec2 vQ; varying float vL;
    ${HASH}
    float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x), mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x), f.y); }
    float fbm(vec2 p) { return n2(p) * 0.55 + n2(p * 2.1 + 7.3) * 0.3 + n2(p * 4.3 + 1.7) * 0.15; }
    void main() {
      float tq = floor(uNow * 12.0), sd = uSeed * 17.0, L = max(vL, 0.001);
      float x = vQ.x, t = clamp(x / L, 0.0, 1.0);
      // (its tail bends away to one side, and swings a little, not as it did a moment ago)
      float bend = (fract(uSeed * 3.7) > 0.5 ? 1.0 : -1.0) * 0.17 * L * min(1.0, L * 0.1);
      float y = vQ.y - bend * t * t - 0.3 * sin(x * 0.7 + hash(tq + sd) * 6.28) * t;
      float r = length(vec2(x, y)), lead = -x / max(r, 0.001);
      // ---- how far inside its fire this is: 1 down its middle, 0 at its edge. Close about the head in front, wider behind it, widest a little way back, and to a point
      float rEnv = mix(1.5, 1.1, smoothstep(-0.2, 0.9, lead)), prof = x > 0.0 ? mix(1.5, 1.75, smoothstep(0.0, 2.5, x)) * pow(1.0 - t, 0.8) : 0.0;
      float e = max(1.0 - r / rEnv, x > 0.0 ? 1.0 - abs(y) / max(prof, 0.0001) : -9.0);
      // ---- the fire itself: its shapes stream back along it, in steps; torn more the further back, hardly at all in front
      // (they are tongues: each leans back, its outer end further behind than its root)
      vec2 q = vec2((x - abs(y) * 1.1) * 0.3 - tq * 0.36, y * 1.7) + sd;
      float torn = (0.35 + 1.25 * smoothstep(0.0, 0.5, t)) * (x > 0.0 ? 1.0 : mix(1.0, 0.2, smoothstep(0.0, 0.8, lead)));
      float br = texture2D(tS, vec2(y * 0.2 + hash(tq + 2.0), x * 0.05 - hash(tq + 9.0))).r;
      float v = e + (fbm(q) - 0.5) * 1.5 * torn + (br - 0.5) * 0.14;
      // (and the black in it: clumps of black flame, most down its middle and behind the core, with red left between them)
      vec2 q2 = vec2((x - abs(y) * 0.9) * 0.36 - tq * 0.5, y * 3.0) + sd + 3.1;
      float v2 = e * 0.75 + (fbm(q2) - 0.5) * 2.0 + 0.45 * (1.0 - smoothstep(0.0, 2.6, x)) + 0.05;
      float inF = smoothstep(0.0, 0.05, v), line = inF * (1.0 - smoothstep(0.06, 0.2, v));
      float black = smoothstep(0.36, 0.42, v2), line2 = smoothstep(0.2, 0.36, v2) * (1.0 - black);
      // (the red between is not flat: it glows and dulls)
      float glowN = fbm(q * 2.3 + 11.0);
      float heat = 1.0 - smoothstep(0.0, 0.85, t);
      vec3 red = mix(vec3(0.32, 0.008, 0.008), vec3(1.05, 0.045, 0.022), heat), hot = mix(vec3(1.3, 0.07, 0.03), vec3(3.1, 0.85, 0.2), heat * heat);
      vec3 col = (mix(red * (0.5 + 0.9 * glowN), hot, line) + hot * 0.45 * line2) * inF * (1.0 - black);
      float al = inF * max(black, 0.88);
      // (and what comes off it: flecks of black, thrown wide of its tail)
      float fleck = step(0.86, n2(vec2((x - tq * 1.3) * 2.2, y * 5.0) + sd)) * smoothstep(-1.1, -0.1, v) * (1.0 - inF) * smoothstep(0.15, 0.5, t);
      al = max(al, fleck * 0.9);
      // ---- its core: black, not quite round, faintly mottled like a coal
      float ang = atan(y, x), rc = r + 0.05 * (n2(vec2(ang * 2.5 + sd, tq * 0.37)) - 0.5), core = 1.0 - smoothstep(0.9, 0.97, rc);
      col = col * (1.0 - core) + vec3(0.09, 0.008, 0.006) * core * smoothstep(0.5, 0.8, n2(vQ * 3.3 + sd)) * smoothstep(0.2, 0.9, r);
      al = max(al, core);
      // ---- its hot rim: a thin line of white fire on the leading edge, thickest at the very front, dying away round its sides
      float cres = smoothstep(-0.5, 0.7, lead), band = smoothstep(0.93, 0.98, rc) * (1.0 - smoothstep(1.0 + 0.09 * cres, 1.03 + 0.15 * cres, rc));
      col += vec3(3.3, 2.1, 1.0) * band * cres;
      col += vec3(2.2, 0.4, 0.1) * (1.0 - smoothstep(1.0, 1.5, rc)) * smoothstep(0.93, 1.0, rc) * cres * (1.0 - band) * 0.8;
      // ---- and the red it throws on the air about it
      col += vec3(0.7, 0.04, 0.02) * pow(max(0.0, 1.0 - r / ${REACH.toFixed(1)}), 2.6) * (1.0 - core) * (1.0 - 0.7 * inF);
      gl_FragColor = vec4(col * uOn * uBright, clamp(al, 0.0, 1.0) * uOn);
    }`;
  const made = Array.from({ length: n }, (_, i) => {
    const u = { uNow: now, uBright: bright, uSeed: { value: i * 0.618 }, uOn: { value: 1 }, tS: { value: tex }, uAxis: { value: new THREE.Vector3(0, 0, 1) }, uLen: { value: 1 }, uR: { value: 0.32 } };
    const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: u, vertexShader: VERT, fragmentShader: FRAG }));
    mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 9; scene.add(mesh);
    return { mesh, u, on: false,
      // (where its head is, the way it flies, how long a tail it has by now, how big its core is)
      put(p, dir, len, big = 0.32) { mesh.position.copy(p); u.uAxis.value.copy(dir); u.uLen.value = len; u.uR.value = big; },
      free() { this.on = false; mesh.visible = false; } };
  });
  // ---- where one lands: pointed rays about a white heart, and black shards; drawn twice, the second bigger, and gone
  const popMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uSeed: { value: 0 }, uK: { value: 0 }, uBright: bright },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `uniform float uSeed, uK, uBright; varying vec2 vUv;
      ${HASH}
      float spikes(float ang, float r, float n, float seed, float thin) { float c = (ang / 6.2832 + 0.5) * n, cell = floor(c), f = abs(fract(c) - 0.5) * 2.0, far = 0.3 + 0.7 * hash(cell * 1.31 + seed); return (1.0 - smoothstep(0.0, thin * (1.0 - r / far), f)) * step(r, far); }
      void main() {
        float r = length(vUv), ang = atan(vUv.y, vUv.x), s = uSeed + floor(uK * 2.0) * 7.0;
        float big = spikes(ang, r, 9.0, s * 7.3, 0.6), fine = spikes(ang + 0.7, r * 1.2, 23.0, s * 3.1 + 9.0, 0.45);
        float heart = 1.0 - smoothstep(0.0, 0.17, r);
        vec3 col = vec3(2.6, 0.2, 0.1) * max(big, fine * 0.8) * (1.0 - 0.45 * r) + vec3(2.6, 1.7, 1.4) * max(big, fine) * (1.0 - smoothstep(0.0, 0.34, r)) + vec3(3.0, 2.6, 2.4) * heart;
        float c = (ang / 6.2832 + 0.5) * 19.0 + 0.4, cell = floor(c), f = abs(fract(c) - 0.5) * 2.0, hs = hash(cell * 2.17 + s * 5.9 + 3.0), at = 0.3 + 0.55 * hash(cell + s), far = 0.07 + 0.1 * hs, q = (r - at) / far;
        float shard = step(0.5, hs) * step(0.0, q) * step(q, 1.0) * (1.0 - smoothstep(0.0, 0.1, f - 0.5 * (1.0 - q)));
        float out_ = 1.0 - smoothstep(0.75, 1.0, uK);
        gl_FragColor = vec4(col * (1.0 - shard) * out_ * uBright, shard * out_ * 0.95);
      }` });
  const burst = Array.from({ length: pops }, () => { const mesh = new THREE.Mesh(geo, popMat()); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 10; scene.add(mesh); return { mesh, t: 0, life: 0, size: 1 }; });
  return {
    set bright(v) { bright.value = v; },
    take() { const c = made.find((x) => !x.on); if (!c) return null; c.on = true; c.mesh.visible = true; c.u.uLen.value = 0; return c; },
    pop(p, size = 1.5, life = 0.17) { const b = burst.find((x) => !x.mesh.visible); if (!b) return; b.t = 0; b.life = life; b.size = size; b.mesh.position.copy(p); b.mesh.material.uniforms.uSeed.value = Math.random() * 50; b.mesh.material.uniforms.uK.value = 0; b.mesh.scale.setScalar(size * 0.7); b.mesh.visible = true; },
    run(dt, camera, time) { now.value = time;
      for (const b of burst) { if (!b.mesh.visible) continue; b.t += dt; const k = b.t / b.life; if (k >= 1) { b.mesh.visible = false; continue; } b.mesh.material.uniforms.uK.value = k; b.mesh.scale.setScalar(b.size * (k < 0.5 ? 0.7 : 1)); b.mesh.quaternion.copy(camera.quaternion); } },
    clear() { for (const c of made) c.free(); for (const b of burst) b.mesh.visible = false; },
  };
}
