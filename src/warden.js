// The Warden: the figure every player is seen as.
//
// He is the Arcane Duelist of the character sheet, and keeps the lanterns of the dusk country: a deep hood, black hair
// over his brow and violet eyes; a high collar faced in violet, a short cape with a notch cut up its back, and a long
// coat, black at the belt and violet at the hem, edged and worked in gold, with the eclipse on his back. Under it a
// violet vest with brass buttons, a white collar and a dark scarf. His forearms are in leather, his hands in gloves without
// fingers. At his belt: a grimoire, a flask, an amulet of the eclipse, a scroll; behind him two torn streamers. In his
// right hand the staff (staff.js).
//
// His body is modelled, dressed and painted in Blender (tools/blender/warden/README.md says how) and is read here from
// public/warden: warden.glb (two meshes: all of him, and a lighter one for his afterimages and the giant) and three
// pictures. His bones and his moves are made here, in code. What of his clothes hangs is hung by warden-cloth.js.
//
// His bones are named and laid out as Mixamo's are, so that wizard.js finds his hands, his fingers and his hips as
// it found the wizard's. He stands as Mixamo's figures stand to be skinned, arms out, facing +Z, his left toward +X.
// His moves are not recordings but worked out: each is a function of time that says where his feet and hands go and
// how his back and head are turned, and is read off thirty times a second into the same moves the wizard had, under
// the same names, at the same moments (a spell thrown at once is a swing of the staff; one gathered lifts it).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createHeld, GRIP } from './staff.js';
import { breath } from './boss-prep.js';

const D = Math.PI / 180, TAU = Math.PI * 2;
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const Q = () => new THREE.Quaternion();
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const smooth = (x, a, b) => THREE.MathUtils.smoothstep(x, a, b);
const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const SIDES = [['Left', 1], ['Right', -1]];

// ---- his bones: where each is as he stands, arms out (m) ----
const REST = {}, PARENT = {}, ORDER = [];
function joint(name, parent, x, y, z) { REST[name] = v3(x, y, z); PARENT[name] = parent; ORDER.push(name); }
joint('Hips', null, 0, 0.99, 0);
joint('Spine', 'Hips', 0, 1.09, 0);
joint('Spine1', 'Spine', 0, 1.2, 0.005);
joint('Spine2', 'Spine1', 0, 1.32, 0.005);
joint('Neck', 'Spine2', 0, 1.5, 0);
joint('Head', 'Neck', 0, 1.585, 0.008);
joint('HeadTop_End', 'Head', 0, 1.77, 0.01);
const FINGERS = { Index: [0.805, 1.445, 0.032, [0.038, 0.024, 0.02]], Middle: [0.81, 1.445, 0.01, [0.042, 0.026, 0.022]], Ring: [0.805, 1.443, -0.012, [0.038, 0.024, 0.02]], Pinky: [0.793, 1.44, -0.032, [0.03, 0.019, 0.017]] };
const THUMB = [[0.735, 1.43, 0.028], [0.762, 1.424, 0.056], [0.786, 1.42, 0.073], [0.806, 1.418, 0.086]];
for (const [S, k] of SIDES) {
  joint(`${S}Shoulder`, 'Spine2', 0.05 * k, 1.45, 0);
  joint(`${S}Arm`, `${S}Shoulder`, 0.18 * k, 1.445, -0.005);
  joint(`${S}ForeArm`, `${S}Arm`, 0.455 * k, 1.445, -0.005);
  joint(`${S}Hand`, `${S}ForeArm`, 0.71 * k, 1.445, 0);
  for (const [f, [x, y, z, L]] of Object.entries(FINGERS)) {
    let px = x;
    joint(`${S}Hand${f}1`, `${S}Hand`, px * k, y, z);
    for (let i = 0; i < 3; i++) { px += L[i]; joint(`${S}Hand${f}${i + 2}`, `${S}Hand${f}${i + 1}`, px * k, y, z); }
  }
  THUMB.forEach(([x, y, z], i) => joint(`${S}HandThumb${i + 1}`, i ? `${S}HandThumb${i}` : `${S}Hand`, x * k, y, z));
}
for (const [S, k] of SIDES) {
  joint(`${S}UpLeg`, 'Hips', 0.09 * k, 0.94, 0);
  joint(`${S}Leg`, `${S}UpLeg`, 0.09 * k, 0.5, 0.008);
  joint(`${S}Foot`, `${S}Leg`, 0.09 * k, 0.075, -0.012);
  joint(`${S}ToeBase`, `${S}Foot`, 0.09 * k, 0.015, 0.115);
  joint(`${S}Toe_End`, `${S}ToeBase`, 0.09 * k, 0.015, 0.2);
}
// (and two that are not Mixamo's: the skirts of his coat, left and right, turning about his waist, to throw them out)
joint('CoatL', 'Hips', 0, 0.97, 0);
joint('CoatR', 'Hips', 0, 0.97, 0);
// (each bone runs to its first child; a hand runs to the root of its middle finger)
const TAIL = {};
for (const b of ORDER) { const c = ORDER.find((x) => PARENT[x] === b); if (c) TAIL[b] = c; }
for (const [S] of SIDES) TAIL[`${S}Hand`] = `${S}HandMiddle1`;
const DIR = {}, LONG = {};
for (const [b, t] of Object.entries(TAIL)) { const d = REST[t].clone().sub(REST[b]); LONG[b] = d.length(); DIR[b] = d.normalize(); }

// ---- a pose, made into the turn of every joint ----
// A pose says: where his hips are (root, m) and how his back, neck and head are turned (degrees: forward, to his
// left, to his right side); for each arm (L, R) where the wrist is to go (at, as he faces, with the elbow toward
// `pole`) or which way the upper arm and forearm point (arm, fore, as his chest faces), the hand's way and roll,
// and how curled the fingers are; for each leg (legL, legR) where the ankle goes (at, as he faces) and how the foot
// is pitched, or which way the thigh and shin point (thigh, shin, as his hips face). And which way his staff is to lie
// (staff: its head's way as he faces, and how firmly, 0 to 1, if not wholly): with none said it is stood up (wizard.js).
const eul = (a) => Q().setFromEuler(new THREE.Euler((a?.[0] ?? 0) * D, (a?.[1] ?? 0) * D, (a?.[2] ?? 0) * D, 'YXZ'));
const vec = (a) => (a.isVector3 ? a.clone() : v3(a[0], a[1], a[2]));
function reach(t, L1, L2, pole) {
  const dn = t.clone().normalize(), d = clamp(t.length(), Math.abs(L1 - L2) + 1e-3, (L1 + L2) * 0.999);
  const a = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  const p = pole.clone().addScaledVector(dn, -pole.dot(dn));
  if (p.lengthSq() < 1e-8) p.set(0, 0, 1).addScaledVector(dn, -dn.z);
  p.normalize();
  const upper = dn.clone().multiplyScalar(Math.cos(a)).addScaledVector(p, Math.sin(a));
  const lower = dn.multiplyScalar(d).addScaledVector(upper, -L1).normalize();
  return [upper, lower];
}
function solve(s) {
  const L = {}, W = { body: Q() }, P = {};
  const put = (b, local) => {
    L[b] = local;
    const p = PARENT[b];
    W[b] = p ? W[p].clone().multiply(local) : local.clone();
    P[b] = p ? P[p].clone().add(REST[b].clone().sub(REST[p]).applyQuaternion(W[p])) : vec(s.root);
  };
  // (a bone pointed along `dir`, which is as `ref` faces, with so much roll about itself)
  const aim = (b, ref, dir, twist = 0) => {
    const r = Q().setFromUnitVectors(DIR[b], vec(dir).normalize());
    if (twist) r.multiply(Q().setFromAxisAngle(DIR[b], twist * D));
    put(b, W[PARENT[b]].clone().invert().multiply(W[ref].clone().multiply(r)));
  };
  const into = (ref, v) => vec(v).applyQuaternion(W[ref].clone().invert());
  put('Hips', eul(s.hips));
  // (the skirts: thrown out to the side by so much, and back; mirrored, so that the same numbers throw both out)
  const cs = s.coat ?? [0, 0, 0];
  put('CoatL', eul([cs[0], 0, cs[1] + (cs[2] ?? 0)])); put('CoatR', eul([cs[0], 0, -cs[1] + (cs[2] ?? 0)]));
  for (const b of ['Spine', 'Spine1', 'Spine2', 'Neck', 'Head']) put(b, eul(s[b.toLowerCase()]));
  for (const [S, k] of SIDES) {
    const a = s[S[0]] ?? {};
    put(`${S}Shoulder`, eul(a.sh));
    let fore;
    if (a.at) {
      const from = P[`${S}Shoulder`].clone().add(REST[`${S}Arm`].clone().sub(REST[`${S}Shoulder`]).applyQuaternion(W[`${S}Shoulder`]));
      const [up, lo] = reach(vec(a.at).sub(from), LONG[`${S}Arm`], LONG[`${S}ForeArm`], vec(a.pole ?? [0.3 * k, -1, -0.5]));
      aim(`${S}Arm`, 'body', up); aim(`${S}ForeArm`, 'body', lo, a.roll ?? 0);
      fore = into('Spine2', lo);
    } else {
      aim(`${S}Arm`, 'Spine2', a.arm ?? [0.16 * k, -1, -0.03]);
      fore = vec(a.fore ?? [0.08 * k, -1, 0.12]);
      aim(`${S}ForeArm`, 'Spine2', fore, a.roll ?? 0);
    }
    aim(`${S}Hand`, 'Spine2', a.hand ?? fore, a.twist ?? 0);
    const c = a.curl ?? 18;
    // (a hand at ease: each finger a little more curled than the one before it, the first nearly straight)
    for (const [f, e] of [['Index', 0.62], ['Middle', 0.95], ['Ring', 1.2], ['Pinky', 1.4]]) for (let i = 1; i <= 3; i++) put(`${S}Hand${f}${i}`, eul([0, 0, -k * c * e * (i === 1 ? 0.7 : 1.1)]));
    for (let i = 1; i <= 3; i++) put(`${S}HandThumb${i}`, eul([0, 0, 0]));
  }
  for (const [S, k] of SIDES) {
    const g = s[`leg${S[0]}`] ?? {};
    if (g.at) {
      const from = P.Hips.clone().add(REST[`${S}UpLeg`].clone().sub(REST.Hips).applyQuaternion(W.Hips));
      const [up, lo] = reach(into('Hips', vec(g.at).sub(from)), LONG[`${S}UpLeg`], LONG[`${S}Leg`], vec(g.pole ?? [0.06 * k, 0, 1]));
      aim(`${S}UpLeg`, 'Hips', up); aim(`${S}Leg`, 'Hips', lo);
    } else {
      aim(`${S}UpLeg`, 'Hips', g.thigh ?? [0.02 * k, -1, 0]);
      aim(`${S}Leg`, 'Hips', g.shin ?? [0.02 * k, -1, 0]);
    }
    // (the foot: level with the ground as he faces, pitched toes-down by so much, unless it goes as his hips do)
    aim(`${S}Foot`, g.footRef ?? 'body', DIR[`${S}Foot`].clone().applyAxisAngle(v3(1, 0, 0), (g.pitch ?? 0) * D));
    put(`${S}ToeBase`, eul([g.toe ?? 0, 0, 0]));
  }
  return { L, root: vec(s.root) };
}

/** A move: read off `pose(t)` thirty times a second for `seconds`, under `name`. */
function move(name, seconds, pose) {
  const n = Math.max(2, Math.round(seconds * 30) + 1), times = [], rot = {}, root = [], lie = [];
  for (let i = 0; i < n; i++) {
    const t = (seconds * i) / (n - 1), said = pose(t), { L, root: r } = solve(said);
    if (said.staff) { const [x, y, z, k = 1] = said.staff, d = Math.hypot(x, y, z); lie.push(x / d, y / d, z / d, k); } else lie.push(0, 1, 0, 0);
    times.push(t); root.push(r.x, r.y, r.z);
    for (const [b, q] of Object.entries(L)) {
      const a = (rot[b] ??= []);
      // (each turn the near way round from the last)
      if (a.length && a[a.length - 4] * q.x + a[a.length - 3] * q.y + a[a.length - 2] * q.z + a[a.length - 1] * q.w < 0) a.push(-q.x, -q.y, -q.z, -q.w);
      else a.push(q.x, q.y, q.z, q.w);
    }
  }
  const tracks = [new THREE.VectorKeyframeTrack('Hips.position', times, root)];
  for (const [b, a] of Object.entries(rot)) tracks.push(new THREE.QuaternionKeyframeTrack(`${b}.quaternion`, times, a));
  const clip = new THREE.AnimationClip(name, seconds, tracks);
  // (which way the staff lies, thirty times a second: x, y, z, and how firmly)
  if (lie.some((x, i) => i % 4 === 3 && x > 0)) clip.lie = new Float32Array(lie);
  return clip;
}
// (from one value to the next at the times given, eased between: each value a number or a list of them)
function keys(t, list) {
  if (t <= list[0][0]) return list[0][1];
  for (let i = 1; i < list.length; i++) {
    const [t1, b] = list[i], [t0, a] = list[i - 1];
    if (t <= t1) { const u = ease((t - t0) / Math.max(t1 - t0, 1e-6)); return Array.isArray(a) ? a.map((x, j) => lerp(x, b[j], u)) : lerp(a, b, u); }
  }
  return list[list.length - 1][1];
}

// ---- how he stands, and the parts of him every move begins from ----
const ROOT_Y = 0.965;
const stand = () => ({ legL: { at: [0.12, 0.075, 0.035] }, legR: { at: [-0.11, 0.075, -0.06] } });
const leftArm = (swing = 0, bend = 14) => ({ arm: [0.15, -Math.cos(swing * D), Math.sin(swing * D) - 0.03], fore: [0.08, -Math.cos((swing + bend) * D), Math.sin((swing + bend) * D)], curl: 24 });
// (the staff arm: the elbow at his side and the forearm held out ahead of him, a little away from his coat. A staff lies
// square across the fist, so it stands up only where the forearm is near level: an arm let hang would point it ahead.)
const staffArm = (swing = 0, bend = 0) => { const a = (swing * 0.5 - 12) * D, f = (swing * 0.35 + 84 + bend * 0.15) * D; return { arm: [-0.36, -Math.cos(a), Math.sin(a)], fore: [-0.2, -Math.cos(f), Math.sin(f)], curl: 0 }; };
// (and where that puts his wrist, and which way his elbow: what every move of that arm begins at and comes back to)
const CARRY = [-0.32, 1.14, 0.19], CARRY_POLE = [-0.4, -1, -0.6];

function idle(t) {
  const b = Math.sin((TAU * t) / 3.2);
  // (his weight on his right leg, the other knee easy; his shoulders turned a little to his staff and level against his
  // hips; his chest fills as he breathes, and his shoulders rise with it a moment after)
  const b2 = Math.sin((TAU * t) / 3.2 - 0.5);
  return {
    root: [-0.028, ROOT_Y - 0.012 + 0.004 * b, 0], hips: [0, 9, 3.2], spine: [1 + 1.2 * b, -3, -2.2], spine1: [0.5 + 1.8 * b, -4, -1.6], spine2: [-1.6 * b, -5, -0.6], neck: [3 - 0.5 * b, 2, 0.5], head: [5 - 0.9 * b2, 2, 0.6], coat: [1, 3 + b, 0],
    L: { ...leftArm(2 + 1.5 * b2, 20), curl: 26 }, R: staffArm(-1.5 * b2),
    legL: { at: [0.15, 0.075, 0.085], pole: [0.22, 0, 1] }, legR: { at: [-0.1, 0.075, -0.05], pole: [-0.1, 0, 1] },
  };
}

// Going over the ground: each foot planted while the hips go over it (so it does not slide), then lifted and swung
// ahead. `way` is which way he goes as he faces; S how far one round of both steps takes him (m); sf how much of the
// round each foot is down for.
function going({ T, S, way, sf, lift, bob, base, lean = 0, swing = 18, bend = 14, side = 0.1, run = false, twist = 6, staff = null, carry = null, tip = 0, face = 0, roll = 1.5 }) {
  const w = v3(...way);
  return (t) => {
    const u = t / T;
    const root = [w.x * S * u - 0.012 * Math.cos(TAU * (u - sf / 2)) * (w.z ? 1 : 0), base + (run ? -bob : bob) * Math.cos(TAU * 2 * (u - sf / 2)), w.z * S * u];
    const foot = (off, k) => {
      const p = (((u + off) % 1) + 1) % 1;
      let o, h = 0, pitch = 0, toe = 0;
      if (p < sf) {
        const q = p / sf;
        o = S * (sf / 2 - p);
        // (the heel comes down first, the sole rolls flat, and he goes off his toes)
        pitch = lerp(run ? -12 : -22, 0, smooth(q, 0, 0.22)) + 30 * smooth(q, 0.66, 1);
        toe = -Math.max(0, pitch) * 0.85;
        h = 0.11 * Math.sin(Math.max(0, pitch) * D) + 0.05 * Math.sin(Math.max(0, -pitch) * D);
      } else {
        const q = (p - sf) / (1 - sf), from = 0.11 * Math.sin(30 * D), to = 0.05 * Math.sin((run ? 12 : 22) * D);
        o = S * (-sf / 2 + sf * ease(q));
        h = Math.max(lift * Math.sin(Math.PI * q), from * (1 - smooth(q, 0, 0.25)), to * smooth(q, 0.8, 1));
        pitch = keys(q, [[0, 30], [0.45, 14], [0.88, run ? -12 : -22], [1, run ? -12 : -22]]);
      }
      return { at: [root[0] + k * side + w.x * o, 0.075 + h, w.z * S * u + w.z * o], pitch, toe };
    };
    const c = Math.cos(TAU * u), c2 = Math.cos(TAU * (u - 0.06)), fwd = w.z, s2 = Math.sin(TAU * u);
    // (his free arm: driven back with the elbow bent, and low as it comes forward, so that the hand never rides up over his belt)
    const ahead = -c2 * fwd, free = swing * (ahead > 0 ? 0.62 : 1) * ahead, fold = bend * (ahead > 0 ? 0.72 : 1.0);
    return {
      root,
      // (his hips turn with the leg that goes ahead and drop on the side that is off the ground; his shoulders go the other way)
      hips: [lean * 0.3, -twist * c * fwd + face, roll * s2 * (w.z ? 1 : 0.5) + tip * 0.45], spine: [lean * 0.35, twist * 0.6 * c * fwd - face * 0.3, -roll * 0.6 * s2 + tip * 0.3], spine1: [lean * 0.3, twist * 0.6 * c2 * fwd - face * 0.3, -roll * 0.4 * s2 + tip * 0.15], spine2: [lean * 0.2, twist * 0.5 * c2 * fwd - face * 0.2, 0],
      neck: [2, -twist * 0.25 * c2 * fwd - face * 0.1, -tip * 0.3], head: [5 - lean * 0.7, -twist * 0.2 * c2 * fwd - face * 0.1, -tip * 0.4],
      // (the skirts stream back as he goes, the faster the more, and swing with his stride)
      coat: [2 + lean * 1.1 + (run ? 6 : 0) - (w.z < 0 ? 10 : 0), 3 + (run ? 6 : 1) + 2 * Math.abs(Math.sin(TAU * u * 2)), (w.x ? -8 * w.x : 4 * c * fwd) * (run ? 1.6 : 1)],
      L: { ...leftArm(free + (w.x ? 4 * s2 : 0), fold), ...(run ? { arm: [0.4, -Math.cos(free * D), Math.sin(free * D) - 0.03], fore: [ahead > 0 ? 0.16 : 0.26, -Math.cos((free + fold) * D), Math.sin((free + fold) * D)], curl: 46 } : {}) },
      // (where his hand is held goes along with him as he goes)
      R: carry ? ((h) => ({ ...h, at: [h.at[0] + root[0], h.at[1] + root[1] - base, h.at[2] + root[2]] }))(carry(c2 * fwd, s2)) : staffArm(swing * 0.55 * c * fwd, bend * 0.6),
      ...(staff ? { staff: staff(c2 * fwd, s2) } : {}),
      legL: foot(0, 1), legR: foot(0.5, -1),
    };
  };
}

function jump(t) {
  // (the game reads it from 0.22, the instant he leaves the ground, on by 0.9 of a second each second)
  const K = (list) => keys(t, list);
  const down = K([[0, 0], [0.2, 1], [0.23, 1], [0.34, 0]]), push = K([[0.2, 0], [0.34, 1], [0.46, 1], [0.62, 0]]), tuck = K([[0.4, 0], [0.6, 1], [0.8, 1], [1.02, 0]]), fall = K([[0.8, 0], [1.04, 1], [1.24, 1], [1.4, 0]]);
  return {
    coat: [10 * down - 6 * push - 10 * tuck - 22 * fall, 6 + 14 * tuck + 22 * fall, 0],
    root: [0, ROOT_Y - 0.2 * down + 0.02 * push - 0.02 * fall, 0.03 * push - 0.03 * fall], hips: [16 * down - 5 * push + 9 * tuck + 4 * fall, 10 * tuck + 4 * push, 0], spine: [12 * down - 6 * push + 6 * tuck, -5 * tuck, 0], spine1: [8 * down - 5 * push + 5 * tuck, -5 * tuck, 0], spine2: [4 * down - 3 * push + 3 * tuck, -4 * tuck, 0], neck: [2, 0, 0], head: [5 - 10 * down + 4 * push - 8 * tuck + 6 * fall, 2 * tuck, 0],
    L: { arm: [0.15 + 0.15 * down + 0.25 * push + 0.5 * tuck + 0.85 * fall, -1 + 0.25 * push + 0.35 * tuck + 0.55 * fall, -0.03 - 0.7 * down + 0.75 * push + 0.25 * tuck - 0.1 * fall], fore: [0.08 + 0.1 * push + 0.45 * tuck + 0.8 * fall, -1 + 1.3 * push + 0.75 * tuck + 0.75 * fall, 0.2 - 0.6 * down + 0.75 * push + 0.6 * tuck + 0.2 * fall], curl: 24 - 10 * tuck - 14 * fall },
    R: { at: K([[0, CARRY], [0.2, [-0.36, 0.92, 0.06]], [0.36, [-0.38, 1.24, 0.3]], [0.62, [-0.44, 1.12, 0.16]], [0.82, [-0.44, 1.12, 0.14]], [1.06, [-0.5, 1.2, 0.16]], [1.4, CARRY]]), pole: [-0.8, -0.8, -0.6], curl: 0 },
    staff: K([[0, [-0.05, 1, 0.2, 0]], [0.2, [-0.15, 1, 0.1, 0.6]], [0.36, [-0.1, 1, 0.3, 0.8]], [0.62, [-0.62, 0.74, -0.28, 1]], [0.82, [-0.62, 0.74, -0.28, 1]], [1.06, [-0.45, 1, 0.04, 1]], [1.4, [-0.05, 1, 0.2, 0]]]),
    legL: { at: [0.12 + 0.03 * tuck + 0.03 * fall, 0.075 - 0.02 * push + 0.42 * tuck + 0.06 * fall, 0.035 - 0.1 * push + 0.26 * tuck + 0.1 * fall], pitch: 42 * push + 26 * tuck + 14 * fall, toe: -10 * push },
    legR: { at: [-0.11 - 0.02 * tuck - 0.03 * fall, 0.075 - 0.02 * push + 0.2 * tuck + 0.08 * fall, -0.06 - 0.16 * push - 0.36 * tuck - 0.08 * fall], pitch: 46 * push + 62 * tuck + 22 * fall, toe: -10 * push },
  };
}

// A spell thrown at once: a swing of the staff. Drawn back up over his right shoulder by the time the game looks
// (0.62 s), cut down and across to his left by 0.84, held there, and back.
function cut(t) {
  const K = (list) => keys(t, list);
  // (his hand is kept out past his right hip all through: the length of staff behind it would go through him otherwise)
  const wrist = K([[0, CARRY], [0.4, [-0.4, 1.4, -0.06]], [0.62, [-0.43, 1.56, -0.12]], [0.84, [-0.3, 1.24, 0.58]], [1.0, [-0.31, 1.2, 0.56]], [1.25, [-0.32, 1.18, 0.5]], [1.8, CARRY]]);
  const pole = K([[0, CARRY_POLE], [0.62, [-1, -0.1, -0.5]], [0.84, [-0.8, -0.9, -0.2]], [1.25, [-0.7, -1, -0.2]], [1.8, CARRY_POLE]]);
  const staff = K([[0, [-0.05, 1, 0.2, 0]], [0.4, [-0.2, 0.95, -0.35, 0.8]], [0.62, [-0.2, 0.72, -0.72, 1]], [0.84, [0.06, 0.2, 1, 1]], [1.0, [0.1, 0.12, 1, 1]], [1.25, [0.05, 0.4, 0.9, 0.9]], [1.8, [-0.05, 1, 0.2, 0]]]);
  const turn = K([[0, 0], [0.62, -40], [0.84, 38], [1.0, 42], [1.25, 32], [1.8, 0]]), lean = K([[0, 0], [0.62, -9], [0.84, 20], [1.0, 22], [1.25, 14], [1.8, 0]]);
  // (his weight goes back on his right foot, and he steps through it onto his left as he throws)
  const back = K([[0, 0], [0.62, 1], [0.84, 0], [1.8, 0]]), away = K([[0, 0], [0.62, 0.35], [0.84, 1], [1.25, 1], [1.8, 0]]);
  return {
    coat: [6 * away, 5 + 16 * away, -14 * away + 10 * back],
    root: [0.01 * away - 0.03 * back, ROOT_Y - 0.05 * back - 0.12 * away, 0.13 * away - 0.1 * back], hips: [lean * 0.25, turn * 0.5, 0], spine: [lean * 0.35, turn * 0.22, 0], spine1: [lean * 0.25, turn * 0.22, 0], spine2: [lean * 0.15, turn * 0.16, 0], neck: [2 - lean * 0.3, -turn * 0.45, 0], head: [5 - lean * 0.45, -turn * 0.5, 0],
    // (his free hand eases a little out from his side as he throws, as it always did: no wind-up of its own, so spamming casts does not jerk it)
    L: { arm: [0.15 + 0.5 * away, -1 + 0.35 * away, -0.03 - 0.35 * away], fore: [0.08 + 0.6 * away, -1 + 0.5 * away, 0.12 - 0.2 * away], curl: 30 },
    R: { at: wrist, pole, curl: 0 }, staff,
    legL: { at: [0.13 + 0.03 * away, 0.075 + 0.05 * back, 0.035 + 0.36 * away + 0.06 * back], pitch: 8 * back }, legR: { at: [-0.12 - 0.05 * away, 0.075 + 0.05 * away, -0.06 - 0.32 * away - 0.1 * back], pitch: 34 * away, toe: -28 * away },
  };
}

// A spell gathered and let go: he sets his feet apart and lifts the staff high before him in his right hand, upright, his left
// hand held open before his breast (0.25 to 1.05 s); let go (to 1.35), the staff is swept down and out to his right, its
// head aimed ahead past his face and its foot clear behind his hip, and his left hand opens a little out to the side, as it always did; held, and back.
function gather(t) {
  const g = ease((t - 0.25) / 0.8), r = ease((t - 1.05) / 0.22), back = smooth(t, 1.7, 2.5);
  const mix3 = (a, b, k) => a.map((x, j) => lerp(x, b[j], k));
  // (the staff goes up clear of his hood, out to his right; and comes down past his hip, never across him)
  const R0 = CARRY, RUP = [-0.46, 1.66, 0.2], RDOWN = [-0.56, 1.22, 0.3];
  const L0 = [0.24, 0.95, 0.05], LUP = [0.08, 1.3, 0.34], LOUT = [0.56, 1.28, 0.24];
  const rh = mix3(mix3(mix3(R0, RUP, g), RDOWN, r), R0, back), lh = mix3(mix3(mix3(L0, LUP, g), LOUT, r), L0, back);
  const open = Math.max(g, r) * (1 - back), up = g * (1 - r) * (1 - back), out = r * (1 - back), lean = -10 * up + 20 * out, turn = -20 * up + 30 * out;
  return {
    coat: [4 * open, 6 + 14 * open + 8 * out, -8 * out],
    root: [0, ROOT_Y - 0.06 * up - 0.14 * out, -0.07 * up + 0.11 * out], hips: [lean * 0.25, turn * 0.5, 0], spine: [lean * 0.35, turn * 0.22, 0], spine1: [lean * 0.25, turn * 0.2, 0], spine2: [lean * 0.15, turn * 0.15, 0], neck: [2 - lean * 0.2, -turn * 0.4, 0], head: [5 - 5 * up - 8 * out, -turn * 0.5, 0],
    L: { at: lh, pole: [0.5, -0.6, -0.6], hand: open > 0.2 ? [0.2, 0.45, 1] : undefined, twist: 40 * open, curl: lerp(24, 4, open) },
    R: { at: rh, pole: mix3(CARRY_POLE, [-1, -0.2, -0.4], open), curl: 0 },
    staff: [...mix3(mix3([-0.05, 1, 0.2], [-0.12, 1, -0.06], g), [-0.45, 0.3, 0.84], r), Math.max(g, r) * (1 - back)],
    legL: { at: [0.14 + 0.04 * open, 0.075, 0.05 + 0.1 * up + 0.34 * out] }, legR: { at: [-0.14 - 0.05 * open, 0.075 + 0.035 * out, -0.07 - 0.18 * up - 0.28 * out], pitch: 26 * out, toe: -22 * out },
  };
}

function ward(t) {
  // (braced behind it: low, his left foot ahead and his weight over it, the open palm set against what comes, and the staff
  // held slantwise across his chest from his right hip to past his left shoulder, under his chin)
  const b = Math.sin((TAU * t) / 2), q = Math.sin(t * 43) * 0.004 + Math.sin(t * 29) * 0.002;
  return {
    coat: [8, 13 + b, 0], root: [0, ROOT_Y - 0.15 + 0.006 * b, 0.05], hips: [9, -22, 0], spine: [7 - 1.2 * b, 6, 0], spine1: [6 - 0.8 * b, 6, 0], spine2: [4 - 0.8 * b, 4, 0], neck: [-6, 4, 0], head: [-8, 3, 0],
    L: { at: [0.19 + q, 1.1 + 0.008 * b, 0.47], pole: [1, -0.9, -0.2], hand: [0.02, 1, 0.22], twist: 88, curl: 3 },
    R: { at: [-0.27, 0.9, 0.49 + q], pole: [-1, -0.6, -0.5], curl: 0 }, staff: [0.86, 0.44, 0.26, 1],
    legL: { at: [0.15, 0.075, 0.34] }, legR: { at: [-0.18, 0.075 + 0.02, -0.34], pitch: 14, toe: -12 },
  };
}

function struck(t) {
  // (the blow: his chest is driven in and his head after it, his arms fly up; one foot goes back under him and takes it)
  const K = (list) => keys(t, list), j = K([[0, 0], [0.1, 1], [0.24, 0.85], [0.5, 0.1], [0.64, -0.06], [0.8, 0]]), fold = K([[0.06, 0], [0.24, 1], [0.36, 0.8], [0.8, 0]]), step = K([[0.02, 0], [0.18, 1], [0.5, 1], [0.95, 0]]), over = Math.sin(Math.PI * clamp((t - 0.03) / 0.15, 0, 1));
  return {
    coat: [-16 * j + 8 * fold, 6 + 14 * j, 5 * j], root: [0.02 * j, ROOT_Y - 0.1 * step - 0.04 * fold, -0.17 * step], hips: [-12 * j + 12 * fold, -14 * step, 0], spine: [-12 * j + 14 * fold, -6 * j, 6 * j], spine1: [-12 * j + 12 * fold, -8 * j, 4 * j], spine2: [-8 * j + 8 * fold, -6 * j, 0], neck: [-6 * j + 2 * fold, 8 * j, 0], head: [5 - 18 * j + 2 * fold, 16 * j, 8 * j],
    L: { arm: [0.15 + 0.75 * j, -1 + 0.62 * j, -0.03 + 0.42 * j], fore: [0.08 + 0.75 * j - 0.25 * fold, -1 + 0.95 * j + 0.7 * fold, 0.2 + 0.5 * j + 0.5 * fold], curl: lerp(24, 10, j) },
    R: { at: [-0.33 - 0.08 * j, 1.14 + 0.03 * j - 0.06 * fold, 0.19 - 0.08 * step], pole: CARRY_POLE, curl: 0 }, staff: [-0.5 * j - 0.02, 1 - 0.35 * j, 0.2 - 0.85 * j, Math.max(Math.abs(j), step) * 0.95],
    legL: { at: [0.13, 0.075, 0.07] }, legR: { at: [-0.13 - 0.05 * step, 0.075 + 0.07 * over, -0.06 - 0.36 * step], pitch: 12 * step, toe: -10 * step },
  };
}

// Felled: struck back, he goes over backward and lies on his back, arms flung out.
function fall(t) {
  // (struck back; his knees go; he sinks onto them, and over backward from there; and lies with one knee up, the staff
  // laid flat on the ground beside him, along his right side, clear of him)
  const K = (list) => keys(t, list), mix = (a, b, k) => a.map((x, j) => lerp(x, b[j], k));
  const hit = Math.sin(Math.PI * clamp(t / 0.28, 0, 1)), sink = K([[0.1, 0], [0.55, 1]]), over = K([[0.46, 0], [1.02, 1]]), bump = Math.sin(Math.PI * clamp((t - 1.02) / 0.2, 0, 1)), lie = smooth(t, 1.0, 1.5);
  const y = lerp(lerp(ROOT_Y, 0.52, sink), 0.165, over) + 0.03 * bump, z = -0.06 * hit - 0.12 * sink - 0.42 * over;
  return {
    coat: [-14 * sink - 8 * over, 4 + 10 * sink + 24 * over, 0],
    root: [0.01 * sink, y, z], hips: [-8 * hit - 12 * sink - 68 * over + 3 * bump, -6 * sink * (1 - over), 4 * over], spine: [-8 * hit + 12 * sink * (1 - over) + 1 * over, 0, 0], spine1: [-8 * hit + 14 * sink * (1 - over) + 4 * over, 0, 0], spine2: [10 * sink * (1 - over) + 5 * over, 0, 0], neck: [-6 * hit + 10 * sink * (1 - over) + 6 * over, 4 * over, 0], head: [5 - 14 * hit + 14 * sink * (1 - over) - 4 * over - 5 * bump, 16 * lie, 6 * lie],
    L: { arm: mix(mix([0.15, -1, -0.03], [0.4, -0.85, 0.35], sink), [0.98, -0.2, -0.26], over), fore: mix(mix([0.08, -1, 0.12], [0.2, -0.8, 0.6], sink), [0.8, 0.55, -0.22], over), curl: lerp(30, 34, over) },
    R: { at: mix(mix(CARRY, [-0.42, 0.72, 0.02], sink), [-0.6, 0.095, -0.62], over), pole: mix(CARRY_POLE, [-0.3, 1, -0.2], over), curl: 0 },
    staff: [...mix(mix([-0.05, 1, 0.2], [-0.3, 1, 0.05], sink), [-0.1, 0.03, 1], over), Math.min(1, t / 0.2)],
    legL: { at: mix(mix([0.12, 0.075, 0.035], [0.15, 0.085, 0.0], sink), [0.17, 0.075, 0.02], over), pole: mix([0.06, 0, 1], [0.3, 1, 0.5], over), pitch: lerp(26 * sink, 0, over) },
    legR: { at: mix(mix([-0.11, 0.075, -0.06], [-0.16, 0.11, -0.22], sink), [-0.24, 0.085, 0.27], over), pole: mix([-0.06, 0, 1], [-0.35, 1, 0.3], over), pitch: lerp(44 * sink, -34, over) },
  };
}

// The dash, as he goes: low and leaning far forward, his head up, his left arm and the staff swept back behind him,
// one leg reaching and the other thrown back, the coat streaming out behind.
function dash(t) {
  const w = Math.sin((TAU * t) / 0.6);
  return {
    coat: [40 + 5 * w, 14 + 4 * w, 3 * w], root: [0, 0.78, -0.04], hips: [26, 8, 0], spine: [7, -4, 0], spine1: [5, -4, 0], spine2: [3, -2, 0], neck: [-12, 0, 0], head: [-14, 0, 0],
    L: { arm: [0.42, -0.7, -0.62], fore: [0.34, -0.5, -0.72], curl: 34 },
    R: { at: [-0.44, 0.76 + 0.01 * w, 0.14], pole: [-0.9, 0, -1], curl: 0 }, staff: [-0.16, 0.2, -1, 1],
    legL: { at: [0.13, 0.075 + 0.015 * w, 0.42] }, legR: { at: [-0.12, 0.2, -0.56], pitch: 45, toe: -30 },
  };
}

// Afloat: upright, his legs hanging, toes down, one knee a little bent, his arms a little out from his sides and his
// head a little bowed, the skirts of his coat drifting out round him; rising and sinking a little, slowly.
function float(t) {
  const b = Math.sin((TAU * t) / 3), c = Math.sin((TAU * t) / 1.5);
  return {
    coat: [-3 + 3 * b, 16 + 5 * b, 3 * c], root: [0.03 * b, ROOT_Y + 0.045 * c, 0], hips: [-3, 8, 2 + 2 * b], staff: [-0.24 + 0.04 * c, 1, 0.02 + 0.06 * b, 0.9], spine: [-3 + b, 0, -1.5 * b], spine1: [-3, 0, 0], spine2: [0.5 * b, 0, 0], neck: [3, 0, 0], head: [8 - b, 0, 0],
    L: { arm: [0.42, -1, 0.04 + 0.03 * b], fore: [0.36, -1, 0.22], hand: [0.3, -1, 0.3], curl: 14 },
    R: staffArm(3 * b),
    // (one knee drawn up, the other leg hanging under him)
    legL: { thigh: [0.12, -1, 0.95 + 0.06 * b], shin: [0.02, -1, -0.72 - 0.05 * b], pitch: 48 }, legR: { thigh: [-0.06, -1, -0.04 - 0.03 * b], shin: [-0.05, -1, -0.34], pitch: 56 },
  };
}
// Flying fast: leaning into it, his arms back, his legs trailing, the coat streaming behind.
function glide(t) {
  const w = Math.sin((TAU * t) / 1.2);
  return {
    coat: [34 + 6 * w, 12 + 3 * w, 4 * w], root: [0, ROOT_Y, 0], hips: [28, 4, 2 * w], spine: [7, -2, 0], spine1: [5, -2, 0], spine2: [3, 0, 0], neck: [-12, 0, 0], head: [-14, 0, -1.5 * w],
    L: { arm: [0.44, -0.74, -0.5], fore: [0.36, -0.6, -0.62], curl: 18 },
    // (the staff trails along his right side, its head behind him)
    R: { at: [-0.43, 0.94 + 0.012 * w, 0.14], pole: [-0.9, 0, -1], curl: 0 }, staff: [-0.14, 0.12 + 0.03 * w, -1, 1],
    legL: { thigh: [0.05, -1, 0.16 + 0.04 * w], shin: [0.04, -1, -0.62], pitch: 55, footRef: 'Hips' }, legR: { thigh: [-0.05, -1, -0.16 - 0.04 * w], shin: [-0.04, -1, -0.34], pitch: 55, footRef: 'Hips' },
  };
}

// Brought up short out of a run: his left foot planted far ahead on its heel and his weight thrown back against it, the
// other knee bent deep under him; then he comes up over it. (wizard.js reads it from 0 as he stops.)
function brake(t) {
  const K = (list) => keys(t, list), p = K([[0, 0.6], [0.1, 1], [0.2, 1], [0.6, 0]]), over = K([[0.16, 0], [0.34, 1], [0.6, 0]]);
  return {
    coat: [14 * p, 8 + 10 * p, 0], root: [0, ROOT_Y - 0.17 * p - 0.03 * over, -0.1 * p + 0.06 * over], hips: [-12 * p + 9 * over, -18 * p, 0], spine: [-6 * p + 8 * over, 7 * p, 0], spine1: [-2 * p + 6 * over, 6 * p, 0], spine2: [4 * over, 4 * p, 0], neck: [4 * p, 2 * p, 0], head: [5 + 6 * p - 6 * over, 2 * p, 0],
    L: { arm: [0.15 + 0.55 * p, -1 + 0.4 * p, 0.45 * p], fore: [0.08 + 0.45 * p, -1 + 0.7 * p, 0.2 + 0.5 * p], curl: 14 },
    R: { at: [-0.32 - 0.1 * p, 1.14 - 0.04 * p, 0.19 - 0.08 * p], pole: CARRY_POLE, curl: 0 }, staff: [-0.22 * p, 1, 0.2 - 0.45 * p + 0.7 * over, Math.max(p, over)],
    legL: { at: [0.13, 0.075 + 0.015 * p, 0.04 + 0.42 * p], pitch: -16 * p * (1 - over) }, legR: { at: [-0.13 - 0.03 * p, 0.075 + 0.05 * p, -0.06 - 0.14 * p], pitch: 30 * p, toe: -26 * p },
  };
}
// Come down: both knees give, his chest goes down over them and his free hand out for balance; and he stands up out of it.
function land(t) {
  const d = keys(t, [[0, 0.55], [0.08, 1], [0.15, 1], [0.5, 0]]);
  return {
    coat: [-8 * d, 5 + 18 * d, 0], root: [0, ROOT_Y - 0.27 * d, -0.03 * d], hips: [20 * d, 0, 0], spine: [12 * d, 0, 0], spine1: [9 * d, 0, 0], spine2: [5 * d, 0, 0], neck: [-6 * d, 0, 0], head: [5 - 16 * d, 0, 0],
    L: { arm: [0.15 + 0.6 * d, -1 + 0.2 * d, -0.03 - 0.3 * d], fore: [0.08 + 0.5 * d, -1 + 0.4 * d, 0.2 * d], curl: 14 },
    R: { at: [-0.32 - 0.12 * d, 1.14 - 0.2 * d, 0.19 + 0.06 * d], pole: CARRY_POLE, curl: 0 }, staff: [-0.25 * d, 1, 0.2 + 0.1 * d, d],
    legL: { at: [0.12 + 0.05 * d, 0.075, 0.035 + 0.13 * d] }, legR: { at: [-0.11 - 0.06 * d, 0.075 + 0.02 * d, -0.06 - 0.1 * d], pitch: 14 * d, toe: -12 * d },
  };
}

// The stance of the Ten Shadows' last summoning: feet set wide, leaning into it, the right fist thrust out before him at
// the height of his chest, the left hand closed round the right wrist as if to hold it there; his head down over it.
// The arm shakes with how hard it is held.
function sign(t) {
  const s = Math.sin(t * 47) * Math.sin(t * 31 + 1) * 0.004, b = Math.sin((TAU * t) / 2);
  return {
    coat: [6, 10 + 2 * b, 0], root: [0, ROOT_Y - 0.06, 0.02], hips: [6, 8, 0], spine: [5, -6, 0], spine1: [4, -6, 0], spine2: [3, -4, 0], neck: [6, 6, 0], head: [10, 4, 0],
    R: { at: [-0.05 + s, 1.38 + s, 0.58], pole: [-1, -0.4, -0.2], curl: 0 },
    L: { at: [-0.02, 1.33 + s, 0.43], pole: [1, -0.7, -0.3], hand: [-0.6, -0.2, 0.8], twist: -60, curl: 70 },
    legL: { at: [0.17, 0.075, 0.16] }, legR: { at: [-0.17, 0.075, -0.15] },
  };
}

// Time called: his arms crossed before his face, shut in on himself (to 0.3 s; held to 0.84), and on the word all of him
// thrown open, arms wide and up, his chest to the sky and his head back (to 1.0); held.
function world(t) {
  const shut = smooth(t, 0.02, 0.28), open = t < 0.84 ? 0 : 1 - (1 - clamp((t - 0.84) / 0.14, 0, 1)) ** 3, s = Math.sin(t * 53) * 0.004 * shut * (1 - open), b = Math.sin(t * 3) * 0.6 * open;
  const m = (a, c, o) => a.map((x, j) => lerp(lerp(x, c[j], shut), o[j], open));
  return {
    coat: [8 + 26 * open, 8 + 30 * open, 0], root: [0, ROOT_Y - 0.07 * shut * (1 - open) - 0.03 * open, 0.03 * shut - 0.05 * open], hips: [8 * shut - 16 * open, 0, 0], spine: [9 * shut - 17 * open, 0, 0], spine1: [8 * shut - 17 * open + b, 0, 0], spine2: [6 * shut - 13 * open, 0, 0], neck: [6 * shut - 10 * open, 0, 0], head: [14 * shut - 24 * open, 0, 0],
    R: { at: m(CARRY, [0.14 + s, 1.5, 0.34], [-0.62, 1.82, -0.02]), pole: m(CARRY_POLE, [-1, -0.5, 0.2], [-0.3, -0.6, -1]), curl: 0 },
    L: { at: m([0.21, 0.93, 0], [-0.13, 1.44 + s, 0.4], [0.62, 1.84, -0.02]), pole: m([0.3, -1, -0.5], [1, -0.5, 0.2], [0.3, -0.6, -1]), curl: lerp(30, 8, open) },
    legL: { at: [0.17 + 0.07 * open, 0.075, 0.1] }, legR: { at: [-0.17 - 0.07 * open, 0.075, -0.1] },
  };
}
// The sign of the domain: his right hand brought up before his face, first and second fingers crossed (wizard.js crosses
// them, and puts the staff out of it); his left hooked in his collar, drawing it down; his chin a little raised.
function signVoid(t) {
  const u = smooth(t, 0.05, 0.5), b = Math.sin((TAU * t) / 3) * 0.004;
  const m = (a, c) => a.map((x, j) => lerp(x, c[j], u));
  return {
    coat: [4 + 10 * u, 6 + 14 * u, 4 * Math.sin(t * 2.4) * u], root: [0, ROOT_Y + 0.008 * u, 0], hips: [-2 * u, 6 * u, 0], spine: [-2 * u, -3 * u, 0], spine1: [-2 * u, -3 * u, 0], spine2: [-1, -2 * u, 0], neck: [2, 0, 0], head: [3 - 4 * u, 3 * u, -4 * u],
    R: { at: m(CARRY, [-0.15, 1.46 + b, 0.26]), pole: m(CARRY_POLE, [-0.9, -0.9, -0.1]), hand: u > 0.3 ? [0.12, 1, 0.1] : undefined, twist: 62 * u, curl: 0 },
    L: { at: m([0.21, 0.93, 0], [0.1, 1.335 + b, 0.2]), pole: m([0.3, -1, -0.5], [1, -0.7, -0.1]), hand: u > 0.3 ? [-0.75, 0.35, -0.25] : undefined, twist: -30 * u, curl: lerp(24, 62, u) },
    legL: { at: [0.13, 0.075, 0.07] }, legR: { at: [-0.13, 0.075, -0.06] },
  };
}
// Release Recollection's first stance: he goes down on his left knee, his free hand held open over the ground a breath
// (to 0.36 s), and laid flat on it (0.70, which is when the frost leaves it); his other arm across his knee, his head down.
// He stays so, breathing, for as long as it is held.
function palm(t) {
  const u = smooth(t, 0, 0.42), d = smooth(t, 0.46, 0.7), b = Math.sin((TAU * t) / 3) * u;
  const m = (a, c) => a.map((x, j) => lerp(x, c[j], u));
  const P = (48 + 30 * d) * u * D, lay = [0.12, Math.sin(P) * 0.96, Math.cos(P)];
  return {
    coat: [-6 * u, 3 + 15 * u, 0], root: m([0, ROOT_Y, 0], [0.01, 0.46 - 0.1 * d, -0.07 - 0.03 * d]), hips: [(16 + 15 * d) * u, -8 * u, -6 * d * u], spine: [(13 + 5 * d) * u + b * 0.6, -5 * u, -6 * d * u], spine1: [(11 + 4 * d) * u + b * 0.5, -5 * u, -5 * d * u], spine2: [(8 + 3 * d) * u, -4 * u, -4 * d * u], neck: [(-4 - 8 * d) * u, 6 * u, 4 * d * u], head: [(2 - 6 * d) * u - b, 8 * u, 5 * d * u],
    L: { at: m([0.21, 0.93, 0], [0.22, lerp(0.34, 0.055, d), lerp(0.46, 0.4, d)]), pole: m([0.3, -1, -0.5], [1, 0.1, -0.5]), hand: u > 0.15 ? lay : undefined, twist: -8 * u, curl: lerp(18, lerp(-4, 3, d), u) },
    R: { at: m(CARRY, [-0.1, 0.53 - 0.06 * d, 0.36]), pole: m(CARRY_POLE, [-1, 0.1, -0.2]), curl: 0 },
    legR: { at: m([-0.11, 0.075, 0], [-0.15, 0.075, 0.33]), pole: [-0.18, 0, 1] }, legL: { at: m([0.11, 0.075, 0], [0.13, 0.11, -0.47]), pole: m([0.06, 0, 1], [0.1, -0.5, 1]), pitch: 52 * u, toe: -46 * u },
  };
}
// And its last: up off the knee, his free arm going out before him with the hand open, as if round something a long way
// off (to 0.55 s); the hand shut on it (0.95); and let down again, his head bowed, not looking at what it did (from 1.5).
function close(t) {
  const u = smooth(t, 0, 0.6), s = smooth(t, 0.78, 0.96), e = smooth(t, 1.5, 2.5), o = u * (1 - e), b = Math.sin((TAU * t) / 3);
  const kneel = palm(2.2), up = 1 - smooth(t, 0, 0.5), m = (a, c) => a.map((x, j) => lerp(x, c[j], up));
  const tr = Math.sin(t * 51) * 0.003 * smooth(t, 0.6, 0.75) * (1 - s);
  return {
    coat: [5 + 10 * o + 8 * s * (1 - e), 6 + 10 * o, 2 * b], root: m([0, ROOT_Y - 0.02 * o, 0.02 * o], kneel.root), hips: m([1, -14 * o, 0], kneel.hips), spine: m([1 + 2 * e, -6 * o, 0], kneel.spine), spine1: m([2 + 3 * e, -6 * o, 0], kneel.spine1), spine2: m([1 + 3 * e, -5 * o, 0], kneel.spine2), neck: m([3 + 8 * e, 12 * o, 0], kneel.neck), head: m([3 + 5 * s + 14 * e, 14 * o, 0], kneel.head),
    L: { at: m([lerp(0.21, 0.13, o), lerp(0.93, 1.45 + tr, o), lerp(0.03, 0.6 - 0.05 * s, o)], kneel.L.at), pole: m([lerp(0.3, 0.9, o), -1, -0.4], kneel.L.pole), hand: o > 0.2 && up < 0.5 ? [0.1 - 0.25 * o, 0.55 * (1 - s) + 0.05, 1] : undefined, twist: 20 * o, curl: lerp(lerp(16, 4, o), 84, s * (1 - 0.6 * e)) },
    R: { at: m(CARRY, kneel.R.at), pole: m(CARRY_POLE, kneel.R.pole), curl: 0 },
    legL: { at: m([0.14, 0.075, 0.14 * o], kneel.legL.at), pole: m([0.06, 0, 1], kneel.legL.pole), pitch: 52 * up, toe: -46 * up }, legR: { at: m([-0.14, 0.075, -0.12 * o], kneel.legR.at), pole: m([-0.06, 0, 1], kneel.legR.pole) },
  };
}

function moves() {
  const g = (o) => going({ base: 0.945, sf: 0.6, lift: 0.09, bob: 0.014, ...o });
  return [
    move('standing idle', 3.2, idle),
    // (walking, the staff rocks as a stick does; running, it lies back past his shoulder; at a sprint it trails behind his hip)
    move('standing walk forward', 1.1, g({ T: 1.1, S: 1.1, way: [0, 0, 1], bob: 0.024, lean: 3, swing: 32, twist: 11, roll: 3, staff: (c, s) => [-0.12 + 0.04 * s, 1, 0.12 + 0.3 * c, 0.9] })),
    move('standing walk back', 1.1, g({ T: 1.1, S: 0.95, way: [0, 0, -1], lean: 4, swing: 18, twist: 8, roll: 2.5, bob: 0.022, staff: (c) => [-0.2, 1, 0.3 + 0.12 * c, 0.9] })),
    move('standing walk left', 1.0, g({ T: 1.0, S: 0.55, way: [1, 0, 0], side: 0.14, swing: 8, twist: 0, bob: 0.024, lean: 4, tip: -9, face: 16, staff: (c, s) => [0.06 + 0.06 * s, 1, 0.14, 0.9] })),
    move('standing walk right', 1.0, g({ T: 1.0, S: 0.55, way: [-1, 0, 0], side: 0.14, swing: 8, twist: 0, bob: 0.024, lean: 4, tip: 9, face: -16, staff: (c, s) => [-0.3 + 0.06 * s, 1, 0.14, 0.9] })),
    move('standing run forward', 0.72, g({ T: 0.72, S: 2.3, way: [0, 0, 1], sf: 0.36, lift: 0.2, bob: 0.035, base: 0.925, lean: 15, swing: 46, bend: 72, run: true, twist: 11, roll: 2.5, carry: (c, s) => ({ at: [-0.45, 1.1 + 0.015 * s, 0.17 + 0.07 * c], pole: [-0.7, -0.6, -0.9], curl: 0 }), staff: (c, s) => [-0.38, 0.78 + 0.05 * s, -0.55 + 0.06 * c] })),
    move('standing run back', 0.72, g({ T: 0.72, S: 1.6, way: [0, 0, -1], sf: 0.4, lift: 0.16, bob: 0.03, base: 0.92, lean: -9, swing: 30, bend: 56, run: true, twist: 9, roll: 2.5, carry: (c) => ({ at: [-0.4, 1.1, 0.22 + 0.04 * c], pole: CARRY_POLE, curl: 0 }), staff: (c) => [-0.3, 0.85, 0.5 + 0.05 * c] })),
    move('standing run left', 0.7, g({ T: 0.7, S: 1.1, way: [1, 0, 0], sf: 0.42, lift: 0.14, bob: 0.032, base: 0.91, side: 0.15, swing: 8, bend: 50, run: true, twist: 0, lean: 7, tip: -10, face: 24, carry: (c, s) => ({ at: [-0.4, 1.12 + 0.015 * s, 0.16], pole: CARRY_POLE, curl: 0 }), staff: (c, s) => [-0.42 + 0.05 * s, 0.9, -0.12] })),
    move('standing run right', 0.7, g({ T: 0.7, S: 1.1, way: [-1, 0, 0], sf: 0.42, lift: 0.14, bob: 0.032, base: 0.91, side: 0.15, swing: 8, bend: 50, run: true, twist: 0, lean: 7, tip: 10, face: -24, carry: (c, s) => ({ at: [-0.4, 1.12 + 0.015 * s, 0.14], pole: CARRY_POLE, curl: 0 }), staff: (c, s) => [0.12 + 0.05 * s, 0.95, -0.3] })),
    move('standing sprint forward', 0.62, g({ T: 0.62, S: 3.0, way: [0, 0, 1], sf: 0.3, lift: 0.26, bob: 0.055, base: 0.915, lean: 24, swing: 64, bend: 80, run: true, twist: 13, roll: 3, carry: (c, s) => ({ at: [-0.48, 0.93 + 0.015 * s, 0.12 + 0.06 * c], pole: [-0.8, -0.2, -1], curl: 0 }), staff: (c, s) => [-0.36, 0.3 + 0.05 * s, -0.88] })),
    move('standing jump running', 1.4, jump),
    move('standing 1h magic attack 01', 2.0, cut),
    move('standing 2h magic attack 01', 2.6, gather),
    move('standing block idle', 2.0, ward),
    move('standing react small from front', 1.0, struck),
    move('standing react death backward', 2.4, fall),
    move('warden dash', 0.6, dash),
    move('warden brake', 0.6, brake),
    move('warden land', 0.5, land),
    move('warden float', 3, float),
    move('warden glide', 1.2, glide),
    move('warden sign', 2, sign),
    move('warden world', 3, world),
    move('warden void', 3, signVoid),
    move('warden palm', 3, palm),
    move('warden close', 3, close),
    // (feel/anim: the moves src/feel/warden-acts.js adds: slips, the perfect slip's composure, counters, gestures)
    ...(FEEL ? EXTRA_MOVES.map(([name, seconds, pose]) => move(name, seconds, pose)) : []),
  ];
}
// (feel/anim) Moves made elsewhere, from the same parts: pushed here before the Warden is made.
export const EXTRA_MOVES = [];
// (only in the feel lab, ?gym or ?feel: elsewhere none of the lab's moves are baked; GPT review, P2)
const FEEL = typeof location !== 'undefined' && /[?&](gym|feel)(?=[=&]|$)/.test(location.search ?? '');
export const POSE = { move, keys, ease, smooth, clamp, lerp, ROOT_Y, stand, leftArm, staffArm, D, TAU };

// (his moves are the same for every figure on his bones: made once (a tenth of a second), and each figure given its own
// copy of them, for wizard.js works on the moves it is given)
let movesMade = null;
const movesOf = () => (movesMade ??= moves()).map((c) => c.clone());

// ---- his body, from its file ----
const BASE = './warden/warden';
async function pictures(base = BASE) {
  const L = new THREE.TextureLoader(), [alb, nrm, orm] = await Promise.all(['alb', 'nrm', 'orm'].map((k) => L.loadAsync(`${base}_${k}.webp`)));
  alb.colorSpace = THREE.SRGBColorSpace;
  for (const t of [alb, nrm, orm]) { t.flipY = false; t.anisotropy = 8; }
  return { alb, nrm, orm };
}

/** The Warden: what wizard.js takes in place of a loaded figure (its scene and its moves; `light`, the same with the
 *  lighter mesh; `maps`, his pictures; `extra`, the bones of what hangs on him), with the staff (the same one that is seen
 *  before the eye), where his hand closes on it, and how he carries it: stood up, its head leaning a little ahead of him. */
// (another figure on his bones, made as he is: its files (`base`), the names of its two meshes, and how much bigger it
// stands than he does (Erebus: public/erebus, tools/blender/erebus))
export async function createWarden({ base = BASE, mesh: whole = 'Warden', light: lighter = 'WardenLight', size = 1 } = {}) {
  const [gltf, maps] = await Promise.all([new GLTFLoader().loadAsync(`${base}.glb`), pictures(base)]);
  const { bones: names, extra } = gltf.parser.json.scenes[0].extras, at = { ...REST };
  for (const e of extra) at[e.name] = v3(...e.head);
  // (each figure: his bones, named and hung one from another, and a mesh on them)
  const figure = (mesh) => {
    const bones = {}, all = [...ORDER.map((n) => [n, PARENT[n]]), ...extra.map((e) => [e.name, e.parent])];
    for (const [name, parent] of all) {
      const b = bones[name] = new THREE.Bone();
      b.name = name; b.position.copy(at[name]);
      if (parent) { b.position.sub(at[parent]); bones[parent].add(b); }
    }
    const armature = new THREE.Group(), scene = new THREE.Group(), skin = new THREE.SkinnedMesh(gltf.scene.getObjectByName(mesh).geometry, new THREE.MeshLambertMaterial({ map: maps.alb }));
    armature.name = 'Armature'; scene.name = whole; skin.name = mesh; scene.scale.setScalar(size);
    armature.add(bones.Hips, skin); armature.updateMatrixWorld(true);
    skin.bind(new THREE.Skeleton(names.map((n) => bones[n])));
    scene.add(armature);
    return scene;
  };
  // (a frame let go between the parts of him: made in the middle of play (Erebus, as his seal is taken up), all of him in
  // one frame held the page)
  const scene = figure(whole);
  await breath();
  const light = figure(lighter);
  await breath();
  return { figure: { scene, light, animations: movesOf(), maps, extra }, held: createHeld, grip: { at: GRIP, r: 0.0285 }, carry: { up: 1, lean: 0.2 }, sheen: 0.4 };
}
