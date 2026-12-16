// The night wizard's Cleave as it cuts (blendi's pick of three concepts, 2026-12-09: "B, the claws"): he has crossed to you on all fours, and
// what he cuts round himself with is a clawed hand. Five long curved gashes raked through the air all round him, black with red-hot edges,
// each coming to a point at either end; and the same five left burning in the grass under them a while after.
//
// All of it is drawn: nothing here knows of the fight. The gashes in the air are redrawn some twelve times a second and held between, as a
// hand would redraw them; their torn edges are the painted strokes of the night (public/boss/night/strokes.webp), given by whoever makes this.
import * as THREE from 'three';

const HASH = /* glsl */ `float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
  float vnoise(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(hash(i), hash(i + 1.0), f); }`;

export function createRake({ scene, tex, groundAt, flame = null }) {
  const now = { value: 0 }, bright = { value: 1 };
  const FRAG = /* glsl */ `uniform float uNow, uT, uSeed, uYaw, uDir, uGround, uBright, uA0[5], uExt[5], uWd[5]; uniform sampler2D tS; varying vec2 vP;
    ${HASH}
    void main() {
      float cy = cos(uYaw), sy = sin(uYaw); vec2 p = vec2(cy * vP.x - sy * vP.y, sy * vP.x + cy * vP.y);
      float r = length(p); if (r > 1.13 || r < 0.22) discard;
      float ang = atan(p.y, p.x) * uDir, tq = floor(uNow * 12.0);
      // (the hand goes round in a tenth of a second: so far round has it come)
      float front = clamp(uT / 0.1, 0.0, 1.0);
      // (white-hot as it is cut; then orange, then red. In the grass it cools far more slowly)
      float heat = 1.0 - smoothstep(0.04, mix(0.4, 2.6, uGround), uT), flash = 1.0 - smoothstep(0.03, 0.12, uT);
      vec3 col = vec3(0.0); float al = 0.0;
      for (int i = 0; i < 5; i++) {
        float fi = float(i), r0 = 0.4 + 0.145 * fi;
        // (each claw begins a little after the one inside it, and is not as long)
        float a0 = uA0[i], ext = uExt[i];
        float s = mod(ang - a0, 6.2832) / ext;
        float shown = step(s, front) * step(s, 1.0);
        // (it goes as it came: from where the hand began)
        float gone = smoothstep(s * 0.2 + mix(0.16, 1.7, uGround), s * 0.2 + mix(0.44, 3.1, uGround), uT);
        // (not a circle: it opens outward a little as it goes round; and in the air it is never quite where it was)
        float rc = r0 * (1.0 + 0.1 * (s - 0.5)) + 0.01 * sin(s * 9.0 + fi * 2.0 + hash(tq + fi) * 6.28) * (1.0 - uGround);
        float w = uWd[i] * pow(max(sin(3.14159 * clamp(s, 0.0, 1.0)), 0.0), 0.55) * mix(1.0, 0.34, uGround) * (1.0 - gone);
        float br = texture2D(tS, vec2(r * 2.5 + fi * 0.37 + hash(tq + fi) * 0.3 * (1.0 - uGround), s * ext * r0 * 0.6)).r;
        float d = abs(r - rc) / max(w, 0.0001) + (0.5 - br) * 0.5;
        float in_ = (1.0 - smoothstep(0.88, 1.0, d)) * shown * step(0.003, w);
        // (black down its middle, and hot along both its edges)
        float blk = 1.0 - smoothstep(mix(0.64, 0.3, uGround), mix(0.76, 0.46, uGround), d);
        vec3 edge = mix(vec3(1.3, 0.05, 0.03), mix(vec3(3.1, 0.75, 0.16), vec3(3.4, 2.4, 1.6), flash * (1.0 - uGround)), heat) * (1.0 - 0.55 * smoothstep(0.6, 1.05, d) * (1.0 - uGround));
        edge *= mix(1.0, 0.5 + 1.0 * vnoise(s * 40.0 + tq * 1.7 + fi), uGround);
        col = mix(col, edge * (1.0 - blk), in_);
        al = max(al, in_ * mix(0.92, 1.0, blk));
        // (and the red it throws about it)
        col += vec3(1.3, 0.07, 0.03) * (1.0 - smoothstep(1.0, 1.5, d)) * shown * step(0.003, w) * (1.0 - in_) * 0.22 * heat * (1.0 - uGround);
      }
      gl_FragColor = vec4(col * uBright, al);
    }`;
  const make = (ground) => {
    const geo = new THREE.PlaneGeometry(2.3, 2.3, ground ? 30 : 1, ground ? 30 : 1).rotateX(-Math.PI / 2);
    const u = { uA0: { value: [0, 0, 0, 0, 0] }, uExt: { value: [5, 5, 5, 5, 5] }, uWd: { value: [0.05, 0.05, 0.05, 0.05, 0.05] }, uNow: now, uBright: bright, tS: { value: tex }, uT: { value: 0 }, uSeed: { value: 0 }, uYaw: { value: 0 }, uDir: { value: 1 }, uGround: { value: ground ? 1 : 0 } };
    const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: u, vertexShader: 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: FRAG }));
    mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = ground ? 7 : 9; scene.add(mesh); return { mesh, u };
  };
  const sets = Array.from({ length: 3 }, () => ({ air: make(false), gnd: make(true), t: -1, at: new THREE.Vector3(), wide: 1, yaw: 0, dir: 1, a0: [0, 0, 0, 0, 0], ext: [5, 5, 5, 5, 5], lit: 0 }));
  return {
    set bright(v) { bright.value = v; },
    /** He cuts: about this place on the ground, so far out, the hand beginning this way round and going that way. */
    go(at, wide, yaw = 0, dir = 1) {
      const S = sets.find((x) => x.t < 0) ?? sets.reduce((a, b) => (a.t > b.t ? a : b)), seed = Math.random() * 40;
      S.t = 0; S.lit = 0; S.at.copy(at); S.wide = wide; S.yaw = yaw; S.dir = dir;
      // (each claw begins a little after the one inside it, and none is as long as another)
      for (let i = 0; i < 5; i++) { S.a0[i] = (Math.random() - 0.5) * 0.9 + i * 0.16; S.ext[i] = 4.2 + 1.3 * Math.random(); const w = 0.044 + 0.012 * Math.random(); for (const k of [S.air, S.gnd]) { k.u.uA0.value[i] = S.a0[i]; k.u.uExt.value[i] = S.ext[i]; k.u.uWd.value[i] = w; } }
      for (const k of [S.air, S.gnd]) { k.u.uT.value = 0; k.u.uSeed.value = seed; k.u.uYaw.value = yaw; k.u.uDir.value = dir; k.mesh.scale.set(wide, 1, wide); k.mesh.visible = true; }
      // (in the air at the height of your middle, and not quite level)
      S.air.mesh.position.set(at.x, at.y + 1.05, at.z); S.air.mesh.rotation.set((Math.random() - 0.5) * 0.16, 0, (Math.random() - 0.5) * 0.16);
      // (in the grass it lies on the ground as the ground is)
      S.gnd.mesh.position.set(at.x, at.y, at.z); const P = S.gnd.mesh.geometry.attributes.position;
      for (let i = 0; i < P.count; i++) P.setY(i, groundAt(at.x + P.getX(i) * wide, at.z + P.getZ(i) * wide) + 0.14 - at.y);
      P.needsUpdate = true;
    },
    run(dt, time) { now.value = time;
      for (const S of sets) { if (S.t < 0) continue; S.t += dt; S.air.u.uT.value = S.gnd.u.uT.value = S.t; S.air.mesh.visible = S.t < 0.7; if (S.t > 3.5) { S.gnd.mesh.visible = false; S.t = -1; continue; }
        // (the gashes in the grass burn a while: small flames along them, fewer as they cool)
        if (flame && S.t > 0.08 && S.t < 2.2) { S.lit += dt * 46 * (1 - S.t / 2.2); while (S.lit >= 1) { S.lit -= 1; const i = Math.floor(Math.random() * 5), q = 0.08 + 0.84 * Math.random(), ang = (S.a0[i] + q * S.ext[i]) * S.dir, r = (0.4 + 0.145 * i) * (1 + 0.1 * (q - 0.5)) * S.wide, px = Math.cos(ang) * r, pz = Math.sin(ang) * r, cy = Math.cos(S.yaw), sy = Math.sin(S.yaw), x = S.at.x + cy * px + sy * pz, z = S.at.z - sy * px + cy * pz; flame(x, groundAt(x, z) + 0.15, z, 1 - S.t / 2.2); } } } },
    clear() { for (const S of sets) { S.t = -1; S.air.mesh.visible = S.gnd.mesh.visible = false; } },
  };
}
