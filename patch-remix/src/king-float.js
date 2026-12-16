// Orvane does not stand on the ground: he hangs over it, held up by his wings. Laid over whatever pose he is in
// (king-anim.js), so that no move has to know of it: he is lifted, his legs hang and trail, he leans the way he glides,
// and his wings beat slowly (king-model.js reads `body.float`). What he does with his feet he does on the ground: he
// comes down to strike, and is let fall when he is staggered or broken, so that what is open to a blow looks it.
//
// Only what is seen: where he is to the rules (me.pos, `lift`) is as it was. What is aimed at him goes to his chest where
// it is drawn (king.js `aim`), and he can be hit from the ground up to his head: what runs along the ground still finds
// him, on purpose. Only a body with wings floats.
//
//   createFloat({ scene, ground, fx, scale }) -> { step(dt, P, s, o) , k, h, push, mesh, reset() }
//     P   the pose, changed in place; s: the animator's state
//     o   { can, hover, gone, lit, phase, high }: whether he may; held in the air by a move; how far gone and how lit he is
//     k   0 on the ground .. 1 floating; h how high (m); push: the air beaten down onto the grass (0..1), for the meadow
//   body.float (for the wings and his bare hand): { k, open (0..1), stroke (radians: up +), rise, hand ('open', 'fist', 'sign'; null: the Verdict's own) }
//
// Under him, drawn in one mesh: his own small eclipse on the ground (dark, not a warning's hot lines: those are
// king-fx.js createSigils, and nothing here may be taken for one), and threads of ember drawn up from it to his feet.
import * as THREE from 'three';
import { TIMING } from './king-anim.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const lerpTo = (a, b, k) => { for (let i = 0; i < 3; i++) a[i] += (b[i] - a[i]) * k; };
/** Done with his feet, or done to him: on the ground. */
const DOWN = new Set(['jab', 'cross', 'hook', 'piston', 'upper', 'kick', 'axe', 'hammer', 'pin', 'guardBreak', 'sunder', 'fault', 'slam', 'talon', 'dive', 'land', 'surge', 'recover', 'emerge', 'kneel',
  'stagger', 'knock', 'broken', 'brokenFeel', 'overrun', 'reel', 'recoil']);
/** (and of those, what is done to him: he drops) */
const DROP = new Set(['stagger', 'knock', 'broken', 'brokenFeel', 'overrun', 'reel', 'recoil']);
/** Blows he lets himself fall into: held up (0..1 of his height) while he winds up, and down as they land. The heavy ones
 * he climbs for, his wings thrown up, whatever he was doing. */
const FALL = { jab: 0.5, cross: 0.62, hook: 0.62, sunder: 0.6, hammer: 1, guardBreak: 1 }, HEAVY = new Set(['hammer', 'guardBreak']), DROPS = 0.12;
/** How high he hangs (m), by what he does; as he is otherwise, CALM. */
const HIGH = { hammer: 1.35, guardBreak: 1.5, ascend: 1.55, pyre: 1.25, pyreQuick: 1.05, sign: 1.2, rift: 1.3, court: 1.45, lift: 1.1, command: 0.95, palm: 1.0, summon: 1.1, barrage: 1.0, barrageLong: 1.0, blink: 0.36, blinkLate: 0.45, heal: 0.5, guard: 0.6, deflect: 0.6, ward: 0.85, great: 0.85 }, CALM = 0.82;
/** A leap takes up the height he hung at over its first so many metres (more than he ever hangs at: so that he only goes up). */
const LEAP = 1.8;
/** His bare hand: shut for a blow, the two fingers out for what he signs or flicks; open otherwise. */
const FIST = new Set(['jab', 'cross', 'hook', 'piston', 'upper', 'hammer', 'pin', 'guardBreak', 'slam', 'dive', 'land', 'kick', 'axe', 'surge', 'fault']), SIGN = new Set(['flick', 'flickQuick', ...[2, 3, 4, 5, 6].flatMap((n) => [`volley${n}`, `volley${n}q`]), 'command', 'sign', 'snap', 'pyre', 'pyreQuick']);
/** His legs as they hang (units from him, his left +x): one long, one drawn up behind it, the toes of both let down. */
const HANG = [{ x: 0.078, y: 0.052, z: 0.015, pitch: 50, w: 6.6 }, { x: -0.088, y: 0.205, z: -0.15, pitch: 66, w: 5.6 }];

export function createFloat({ scene, ground, fx = null, scale: S }) {
  let k = 0, kv = 0, high = CALM, wait = 0, ph = 0, t = 0, was = null, vf = 0, vs = 0, push = 0, downFast = false, sheds = 3, owed = 0, beatAt = 9, up = 0, dashK = 0, ease0 = 0, air = 0, hang = 0;
  const leg = [0, 1].map(() => ({ x: 0, z: 0, vx: 0, vz: 0 })), at = new THREE.Vector3();
  const state = { k: 0, open: 0, stroke: 0, rise: 0 };
  const rnd = (a) => (Math.random() * 2 - 1) * a;

  // ---- what is seen under him ----
  const R = 1.45, SEG = 24, RING = 5, ROW = 6, PL = 10, VG = (SEG + 1) * (RING + 1), VC = (SEG + 1) * (ROW + 1), VP = VG + 2 * VC, N = VP + PL * 4;
  const pos = new Float32Array(N * 3), uv = new Float32Array(N * 3), idx = [];
  const grid = (b, rows) => { for (let j = 0; j < rows; j++) for (let i = 0; i < SEG; i++) { const v = b + j * (SEG + 1) + i; idx.push(v, v + 1, v + SEG + 2, v, v + SEG + 2, v + SEG + 1); } };
  for (let j = 0; j <= RING; j++) for (let i = 0; i <= SEG; i++) uv.set([i / SEG, j / RING, 0], (j * (SEG + 1) + i) * 3);
  for (let c = 0; c < 2; c++) for (let j = 0; j <= ROW; j++) for (let i = 0; i <= SEG; i++) uv.set([i / SEG, j / ROW, 1 + c], (VG + c * VC + j * (SEG + 1) + i) * 3);
  grid(0, RING); grid(VG, ROW); grid(VG + VC, ROW);
  // (and the feathers he lets go: PL of them, each a quad)
  for (let i = 0; i < PL; i++) { const b = VP + i * 4; for (let q = 0; q < 4; q++) uv.set([q & 1, q >> 1, 3 + Math.min(0.9, i * 0.09)], (b + q) * 3); idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); }
  const plumes = Array.from({ length: PL }, () => ({ on: 0, life: 1, p: new THREE.Vector3(), v: new THREE.Vector3(), yaw: 0, spin: 0, ph: 0, L: 0.3 }));
  const geo = new THREE.BufferGeometry(), pA = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', pA); geo.setAttribute('aU', new THREE.BufferAttribute(uv, 3)); geo.setIndex(idx);
  const U = { uT: { value: 0 }, uK: { value: 0 }, uBeat: { value: 9 }, uHeat: { value: 0 } };
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    // (over what is behind it, its light added; the picture's own alpha let be)
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: U,
    vertexShader: 'attribute vec3 aU; varying vec3 vU; void main() { vU = aU; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform float uT; uniform float uK; uniform float uBeat; uniform float uHeat; varying vec3 vU;
      float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      // (noise that meets itself round him: w cells to a turn)
      float nz(vec2 p, float w) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); float a = mod(i.x, w), b = mod(i.x + 1.0, w); return mix(mix(h2(vec2(a, i.y)), h2(vec2(b, i.y)), f.x), mix(h2(vec2(a, i.y + 1.0)), h2(vec2(b, i.y + 1.0)), f.x), f.y); }
      vec3 ember(float q) { return mix(vec3(0.42, 0.05, 0.012), vec3(1.7, 0.55, 0.12), q); }
      void main() {
        float a = vU.x, v = vU.y; vec3 c = vec3(0.0); float o = 0.0;
        if (vU.z > 2.5) {
          // a feather: its quill off its middle, its edge notched, an ember dying along it
          float x = (a - 0.46) * 2.0, w = 0.86 * smoothstep(0.02, 0.22, v) * sqrt(max(1.0 - pow(v, 3.0), 0.0)), side = x > 0.0 ? 1.0 : 0.82;
          float notch = step(0.82, h2(vec2(floor((v - abs(x) * 0.25) * 17.0), vU.z * 31.0 + side))) * 0.45, in_ = 1.0 - smoothstep(w * side * (1.0 - notch) - 0.06, w * side * (1.0 - notch), abs(x)), quill = 1.0 - smoothstep(0.03, 0.08, abs(x)); in_ = max(in_, quill * step(v, 0.97));
          if (in_ < 0.02) discard;
          c = mix(vec3(0.016, 0.018, 0.027), vec3(0.07, 0.075, 0.10), quill * 0.7 + 0.25 * smoothstep(0.4, 1.0, abs(x) / max(w, 0.01))) + ember(0.6) * quill * 0.5 * (1.0 - smoothstep(0.2, 0.75, v));
          gl_FragColor = vec4(c * in_, in_); return;
        }
        if (vU.z < 0.5) {
          // his eclipse: dark under him, and round the dark a thin, broken ring of coals, turning
          float body = exp(-v * v * 5.5), n = nz(vec2(a * 9.0 + uT * 0.05 * 9.0, v * 3.0 - uT * 0.12), 9.0), d = (v - 0.62 - (n - 0.5) * 0.10) / 0.028;
          float ring = exp(-d * d) * smoothstep(0.38, 0.72, nz(vec2(a * 16.0 - uT * 0.35, uT * 0.22), 16.0));
          float thread = smoothstep(0.66, 0.9, nz(vec2(a * 22.0 + v * 2.2, v * 5.0 + uT * 0.8), 22.0)) * (1.0 - smoothstep(0.5, 0.95, v)) * smoothstep(0.1, 0.35, v);
          float bd = (v - 0.2 - uBeat * 1.15) / 0.10, wave = exp(-bd * bd) * exp(-uBeat * 4.0);
          o = 0.62 * body + 0.10 * wave; c = ember(0.35) * (ring * 0.55 + thread * 0.22) * uHeat + vec3(0.30, 0.20, 0.15) * wave * 0.22; o *= 1.0 - smoothstep(0.8, 1.0, v);
        } else {
          // threads of ember, wound up round him from the ground
          float s = vU.z - 1.0, w = 18.0 + 8.0 * s, tw = a * w + v * (3.2 - 5.0 * s) + uT * (0.5 - 0.9 * s);
          float f = nz(vec2(tw, v * 1.6 - uT * (1.1 + 0.35 * s)), w), g = nz(vec2(tw * 1.0 + 7.0, v * 4.0 - uT * 2.1), w);
          float th = smoothstep(0.76, 0.95, f * 0.78 + g * 0.30), fade = smoothstep(0.0, 0.10, v) * pow(max(1.0 - v, 0.0), 1.4);
          c = ember(0.75 - 0.6 * v) * th * fade * 0.60 * uHeat; o = fade * (0.10 * th + 0.05 * smoothstep(0.5, 0.8, f));
        }
        gl_FragColor = vec4(max(c, 0.0) * uK, clamp(o, 0.0, 1.0) * uK);
      }`,
  }));
  mesh.frustumCulled = false; mesh.renderOrder = 4; mesh.visible = false; mesh.name = 'orvane-float'; scene.add(mesh);
  const cx = [], sz = []; for (let i = 0; i <= SEG; i++) { cx.push(Math.cos((i / SEG) * Math.PI * 2)); sz.push(Math.sin((i / SEG) * Math.PI * 2)); }
  const foot = new Float32Array(SEG + 1); let laidX = 1e9, laidZ = 1e9;
  function lay(x, y, z) {
    // (the ground asked of only when he has gone somewhere: the same points serve the threads' feet)
    if (Math.hypot(x - laidX, z - laidZ) > 0.03) {
      laidX = x; laidZ = z; const mid = ground(x, z);
      for (let j = 0; j <= RING; j++) for (let i = 0; i <= SEG; i++) {
        const r = (j / RING) * R, px = x + cx[i] * r, pz = z + sz[i] * r, n = (j * (SEG + 1) + i) * 3, gy = j === 0 ? mid : i === SEG ? pos[(j * (SEG + 1)) * 3 + 1] - 0.05 : ground(px, pz);
        pos[n] = px; pos[n + 1] = gy + 0.05; pos[n + 2] = pz; if (j === 2) foot[i] = gy;
      }
    }
    for (let c = 0; c < 2; c++) for (let j = 0; j <= ROW; j++) for (let i = 0; i <= SEG; i++) {
      const v = j / ROW, r = (c ? 0.74 : 0.5) * (1 - 0.62 * v * v), n = (VG + c * VC + j * (SEG + 1) + i) * 3, top = y + (c ? 0.35 : 0.8);
      pos[n] = x + cx[i] * r; pos[n + 1] = foot[i] + (top - foot[i]) * v; pos[n + 2] = z + sz[i] * r;
    }
  }
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  /** The feathers he has let go, falling from side to side as they do. */
  function fall(dt) {
    let any = false;
    for (let i = 0; i < PL; i++) {
      const f = plumes[i], b = (VP + i * 4) * 3;
      if (!f.on) continue;
      f.life -= dt; const g = ground(f.p.x, f.p.z) + 0.04; f.ph += dt * 2.6;
      if (f.life <= 0) { f.on = 0; pos.fill(0, b, b + 12); continue; }
      const down = f.p.y <= g, sway = down ? 0 : Math.sin(f.ph), ro = sway * 0.75;
      if (!down) { f.v.multiplyScalar(Math.exp(-dt * 1.3)); f.v.y += (-0.75 - 0.35 * Math.abs(Math.cos(f.ph)) - f.v.y) * Math.min(1, dt * 3); f.p.addScaledVector(f.v, dt); f.p.x += Math.cos(f.yaw) * Math.cos(f.ph) * 0.55 * dt; f.p.z -= Math.sin(f.yaw) * Math.cos(f.ph) * 0.55 * dt; f.yaw += f.spin * dt; }
      const s = f.L * Math.min(1, f.life * 2); e1.set(Math.cos(f.yaw) * Math.cos(ro), Math.sin(ro), -Math.sin(f.yaw) * Math.cos(ro)).multiplyScalar(s); e2.set(Math.sin(f.yaw), 0.30 * Math.cos(f.ph * 0.7), Math.cos(f.yaw)).multiplyScalar(s * 0.17);
      for (let q = 0; q < 4; q++) { const u = (q & 1) * 2 - 1, v = (q >> 1) - 0.5; pos[b + q * 3] = f.p.x + e1.x * v + e2.x * u; pos[b + q * 3 + 1] = Math.max(f.p.y, g) + e1.y * v + e2.y * u; pos[b + q * 3 + 2] = f.p.z + e1.z * v + e2.z * u; }
      any = true;
    }
    return any;
  }
  /** Dust blown out along the ground from under him. */
  function blow(x, z, n, sp) {
    if (!fx) return;
    for (let i = 0; i < n; i++) { const a = (i + Math.random()) / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), px = x + c * 0.55, pz = z + s * 0.55; fx.spawn({ kind: 2, x: px, y: ground(px, pz) + 0.08, z: pz, vx: c * sp * (0.7 + 0.6 * Math.random()), vy: 0.15 + Math.random() * 0.3, vz: s * sp * (0.7 + 0.6 * Math.random()), life: 0.6 + Math.random() * 0.5, size: [0.18, 0.75], colour: [0.40, 0.34, 0.30], alpha: 0.16, drag: 2.6 }); }
  }
  /** A feather let go: black, turning as it falls. */
  function shed(x, y, z, yaw) {
    const s = Math.random() < 0.5 ? -1 : 1, d = 0.6 + Math.random() * 0.9;
    const f = plumes.find((q) => !q.on); if (!f) return;
    f.on = 1; f.life = 6; f.p.set(x + Math.cos(yaw) * s * d - Math.sin(yaw) * 0.5, y + 1.3 + Math.random() * 1.1, z - Math.sin(yaw) * s * d - Math.cos(yaw) * 0.5); f.v.set(rnd(0.5), 0.1, rnd(0.5)); f.yaw = Math.random() * 6.3; f.spin = rnd(1.3); f.ph = Math.random() * 6.3; f.L = 0.26 + Math.random() * 0.16;
  }

  const api = {
    mesh, state, get k() { return k; }, get h() { return state.h ?? 0; }, get push() { return push; },
    reset() { k = kv = vf = vs = push = up = dashK = ease0 = air = hang = 0; wait = 0; was = null; laidX = 1e9; beatAt = 9; for (const f of plumes) f.on = 0; pos.fill(0); for (const l of leg) l.x = l.z = l.vx = l.vz = 0; state.k = state.h = state.stroke = 0; mesh.visible = false; },
    step(dt, P, s, o) {
      dt = Math.min(dt, 1 / 20); const mv = s.move?.kind ?? null, sy = Math.sin(s.yaw), cy = Math.cos(s.yaw);
      t += dt;
      // how he goes, as he faces (worked out here: in a burst the animator is told nothing of it)
      if (dt > 0) {
        if (was && Math.hypot(s.at.x - was.x, s.at.z - was.z) < 3) { const dx = (s.at.x - was.x) / dt, dz = (s.at.z - was.z) / dt, q = 1 - Math.exp(-dt * 9); vf += (dx * sy + dz * cy - vf) * q; vs += (dx * cy - dz * sy - vs) * q; } else vf = vs = 0;
        (was ??= new THREE.Vector3()).copy(s.at);
      }
      state.hand = o.verdict ? null : FIST.has(mv) ? 'fist' : SIGN.has(mv) ? 'sign' : 'open';
      // ---- up, or down
      const struck = DROP.has(mv), clip = P.fk && P.fk.w > 0, feet = !o.can || clip || DOWN.has(mv) || (mv === 'rise' && s.move.t < 2.0);
      // (a blow he falls into: `held` till just before it lands, then let go)
      const falls = FALL[mv], lands = falls ? (TIMING[mv].touch ?? TIMING[mv].hit[0]) - DROPS : 0, held = falls && !clip && o.can && s.move.t < lands && (HEAVY.has(mv) || k > 0.02), slam = falls && !held && s.move.t < lands + DROPS + 0.1;
      if (mv !== 'frozen') {
        if (feet) wait = struck ? 0.5 : 0.3; else wait = Math.max(0, wait - dt);
      }
      const to = mv === 'frozen' ? k : held ? (HEAVY.has(mv) ? 1 : Math.min(Math.max(k, 0.02), falls)) : feet || wait > 0 ? 0 : 1, w = to > k ? (held ? 11 : o.hover ? 9 : 4.4) : slam ? 36 : struck ? 15 : 13, kWas = k;
      if (dt > 0) { const j = kv + w * (k - to), e = Math.exp(-w * dt); kv = (kv - w * j * dt) * e; k = to + (k - to + j * dt) * e; if (k < 0.002 && to === 0) { k = 0; kv = 0; } }
      high += ((HIGH[mv] ?? CALM + 0.05 * ((o.phase ?? 1) - 1)) - high) * (1 - Math.exp(-dt * (held ? 9 : 3.2)));
      up += (((to > k + 0.05 ? 1 : 0)) - up) * (1 - Math.exp(-dt * 6));
      // (a leap, out of it and back into it: nothing of it all at once. `air`: how far it is a leap that holds him; `hang`: how far his legs hang in one)
      const aloft = s.lift > 0.15, K = ease(k); air = clamp(air + (aloft || s.flip ? dt : -dt) / 0.15, 0, 1); hang += ((s.flip || DOWN.has(mv) ? 0 : Math.min(1, K + (o.hover ? 1 : 0))) - hang) * (1 - Math.exp(-dt * 14)); if (air === 0) hang = K;
      const kl = K + (hang - K) * ease(air);
      dashK += ((s.dash != null && kl > 0.3 ? 1 : 0) - dashK) * (1 - Math.exp(-dt * 14));
      { const to0 = mv ? 0 : clamp((s.fight ?? 0) * 1.4, 0, 1); ease0 += (to0 - ease0) * (1 - Math.exp(-dt * (to0 < ease0 ? 16 : 5))); }
      // ---- his wings: a slow beat, quicker as he climbs or goes; down fast, up slowly
      const phWas = ph, sp = Math.hypot(vf, vs);
      ph += dt * (2.35 + 2.8 * up + 0.10 * Math.min(sp, 10)); const beat = Math.floor(ph / (Math.PI * 2)) !== Math.floor(phWas / (Math.PI * 2));
      const st = -Math.sin(ph + 0.45 * Math.sin(ph)), amp = 0.17 + 0.16 * up + 0.07 * clamp((high - CALM) / 0.6, 0, 1);
      state.k = Math.max(K, kl); state.stroke = st * amp * (1 - 0.8 * dashK); state.open = (0.50 + 0.10 * (s.fight ?? 0) + 0.28 * up + 0.25 * clamp((high - CALM) / 0.6, 0, 1)) * (1 - 0.45 * dashK) + (o.hover ? 0.3 : 0); state.rise = up;
      const bob = 0.05 * Math.cos(ph - 2.3) + 0.018 * Math.sin(t * 0.83), h = Math.max(0, 1 - Math.max(0, s.lift) / LEAP) * K * Math.max(0.02, high * (1 - 0.3 * dashK) + bob);
      state.h = h; beatAt += dt; push = Math.max(0, push - dt * 1.9);

      const gy = ground(s.at.x, s.at.z);
      at.set(s.at.x + (0.030 * Math.sin(t * 0.61) * cy) * K, s.at.y + h, s.at.z - (0.030 * Math.sin(t * 0.61) * sy) * K); P.at = at;
      if (kl > 0.001) {
        // ---- he leans the way he goes, his chest lifted against it; at his ease his arms hang open
        const lean = clamp(vf * 2.6, -10, 17) + 24 * dashK * clamp(vf / 6, -0.5, 1), roll = clamp(-vs * 2.1, -13, 13);
        P.hipTurn[0] += (lean + 2) * kl; P.hipTurn[2] += (roll + 1.3 * Math.sin(t * 0.61 + 0.8)) * kl; P.chest[0] -= (4 + 0.25 * lean) * kl; P.neck[0] -= 0.25 * lean * kl; P.head[0] += (4 - 0.35 * lean) * kl; P.head[2] -= 0.6 * roll * kl;
        P.hips[1] += (-0.35 * P.hips[1]) * kl;
        // (given up to a move over a few frames, and come back to slowly: never at once)
        if (ease0 > 0.002) {
          const q = 0.78 * kl * ease(ease0), b = 0.012 * Math.sin(ph - 1.4);
          lerpTo(P.armL.at, [0.52, 1.13 + b, 0.12 - 0.12 * dashK], q); lerpTo(P.armR.at, [-0.50, 1.08 + b, 0.08 - 0.12 * dashK], q); lerpTo(P.armL.bend, [0.5, -0.25, -0.8], q); lerpTo(P.armR.bend, [-0.5, -0.25, -0.8], q); lerpTo(P.armL.hand, [-22, 0, 26], q); lerpTo(P.armR.hand, [-26, 0, -30], q);
        }
        // ---- his legs, hung from him: behind him as he goes, and a little late for everything
        const back = clamp(vf * 0.040, -0.16, 0.30) + 0.16 * dashK, side = clamp(vs * 0.030, -0.16, 0.16);
        for (let i = 0; i < 2; i++) {
          const l = leg[i], H = HANG[i], lg = P[i === 0 ? 'legL' : 'legR'];
          if (dt > 0) for (let n = 0; n < 2; n++) { const hd = dt / 2; l.vz += ((-back - l.z) * H.w * H.w - l.vz * 2 * 0.42 * H.w) * hd; l.z += l.vz * hd; l.vx += ((-side - l.x) * H.w * H.w - l.vx * 2 * 0.42 * H.w) * hd; l.x += l.vx * hd; }
          const lx = (H.x + l.x) * S, lz = (H.z + l.z) * S, ly = (H.y + 0.9 * l.z * l.z + 0.5 * l.x * l.x + 0.010 * Math.sin(ph - 1.9 - i)) * S;
          const tx = at.x + cy * lx + sy * lz, ty = at.y + ly, tz = at.z - sy * lx + cy * lz;
          lg.at = { x: lg.at.x + (tx - lg.at.x) * kl, y: lg.at.y + (ty - lg.at.y) * kl, z: lg.at.z + (tz - lg.at.z) * kl };
          lg.pitch += (H.pitch - 55 * l.z - lg.pitch) * kl; lg.yaw *= 1 - kl; const kn = i === 0 ? 0.12 : -0.2;
          lg.bend = [lg.bend[0] + (kn - lg.bend[0]) * kl, 0, lg.bend[2] + (1 - lg.bend[2]) * kl];
        }
        if (kl > 0.25) P.steps = [];
      }
      // ---- and what it does to the ground, and the air
      const seen = (o.lit ?? 1) * (1 - (o.gone ?? 0)), vis = (1 - ease(air)) * K * seen;
      if (dt > 0 && seen > 0.2) {
        if (beat && k > 0.5 && !aloft) { beatAt = 0; push = 1; blow(s.at.x, s.at.z, 7 + Math.round(5 * up), 1.9 + 1.2 * up); }
        // (down: the ground feels it)
        if (kWas > 0.12 && k <= 0.12 && kv < 0 && !aloft) { beatAt = 0; push = 1; downFast = struck || slam; blow(s.at.x, s.at.z, HEAVY.has(mv) ? 30 : downFast ? 20 : 10, HEAVY.has(mv) ? 6.5 : downFast ? 4.6 : 2.6); }
        if (k > 0.3) {
          owed += dt * (9 + 5 * (o.phase ?? 1)) * k; const base = s.at.y;
          while (owed >= 1) { owed--; if (!fx) continue; const a = Math.random() * Math.PI * 2, r = 0.35 + Math.random() * 0.75, px = s.at.x + Math.cos(a) * r, pz = s.at.z + Math.sin(a) * r; fx.spawn({ kind: 1, x: px, y: Math.min(ground(px, pz), base + 2) + 0.05, z: pz, vx: -Math.sin(a) * 0.55 - Math.cos(a) * 0.3, vy: 0.55 + Math.random() * 0.9, vz: Math.cos(a) * 0.55 - Math.sin(a) * 0.3, life: 0.9 + Math.random() * 0.9, size: [0.022, 0.008], colour: [1.5, 0.5, 0.12], alpha: 0.9, drag: 0.5 }); }
          sheds -= dt * (1 + 2.5 * up + 0.25 * sp); if (sheds <= 0) { sheds = 2.2 + Math.random() * 3.2; shed(at.x, at.y, at.z, s.yaw); }
        }
      }
      const loose = fall(dt); mesh.visible = vis > 0.01 || loose;
      if (mesh.visible) pA.needsUpdate = true;
      if (vis > 0.01) lay(s.at.x, Math.max(at.y, gy + 0.05), s.at.z);
      if (mesh.visible) { U.uT.value = t; U.uK.value = vis; U.uBeat.value = beatAt; U.uHeat.value = 0.75 + 0.2 * (o.phase ?? 1); }
      return api;
    },
  };
  return api;
}
