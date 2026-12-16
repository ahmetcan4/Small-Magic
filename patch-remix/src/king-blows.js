// Orvane's blows, as whole-body poses. Each is read from its outline alone: coiled and held, gone in a few frames, and
// the end of it held again. Nothing here says when a blow lands (TIMING in king-anim.js does, and the fight is judged by
// it): the keys that strike are at those times.
//
// Yaw: + turns him to his left, so that his right side comes forward. A blow from the right is wound up at less than 0
// and strikes at more than 0, the hips and the chest the same way.
//   back, lunge   0..1.3: the rear foot set out behind him; the lead foot driven in
//   hop           (units) the body off the ground; spin (degrees) the whole of him turned about, the legs with him
//   offL, offR    0..1: that foot taken off the ground, to footL / footR: [x, y, z] as he faces (units), toeL / toeR (degrees)

const D = Math.PI / 180;
/** A hand's place given as he faces, for a chest turned by `yaw` and bent by `pitch` (what `carried` then undoes). */
function out(yaw, pitch, [x, y, z]) {
  const cy = Math.cos(-yaw * D), sy = Math.sin(-yaw * D), X = x * cy + z * sy, Z = -x * sy + z * cy;
  const cp = Math.cos(-pitch * D), sp = Math.sin(-pitch * D), Y = y - 1.35;
  return [X, 1.35 + Y * cp - Z * sp, Y * sp + Z * cp];
}
/** The trunk turned and bent by so much in all, shared between hips and spine; the head left on whoever he is striking. */
function trunk(yaw, pitch, roll = 0, look = 0) {
  return {
    hipTurn: [pitch * 0.3, yaw * 0.5, roll * 0.4], spine: [pitch * 0.4, yaw * 0.25, roll * 0.4], chest: [pitch * 0.2, yaw * 0.15, roll * 0.2], upper: [pitch * 0.1, yaw * 0.1, 0],
    neck: [-pitch * 0.35 + look * 0.4, -yaw * 0.4, -roll * 0.3], head: [-pitch * 0.45 + look * 0.6, -yaw * 0.5, -roll * 0.4],
  };
}

const coilCross = { ...trunk(-68, 14, -6), hips: [-0.03, -0.17, -0.13], armR: [-0.34, 1.16, -0.26], bendR: [-0.5, 0.2, -1], armL: out(-68, 14, [0.12, 1.5, 0.75]), bendL: [0.8, -0.6, 0], back: 1 };
const hitCross = { ...trunk(62, 24, 4), hips: [0, -0.2, 0.2], armR: out(62, 24, [0.02, 1.48, 1.3]), bendR: [-0.4, -0.9, 0], armL: [0.42, 1.22, -0.34], bendL: [0.6, 0, -1], back: 1, lunge: 1 };
const coilHook = { ...trunk(-78, 8, -14), hips: [-0.06, -0.22, -0.1], armR: [-0.62, 1.36, -0.3], bendR: [-0.4, -0.5, -1], armL: out(-78, 8, [0.2, 1.46, 0.6]), bendL: [0.8, -0.6, 0], back: 1 };
const hitHook = { ...trunk(70, 16, 12), hips: [0.06, -0.2, 0.15], armR: out(70, 16, [0.28, 1.46, 0.95]), bendR: [-0.9, 0.1, 0.5], armL: [0.46, 1.2, -0.3], bendL: [0.6, 0, -1], back: 1, lunge: 0.8 };
const coilSweep = { ...trunk(84, 26, 8), hips: [0.06, -0.28, -0.08], armR: [0.42, 1.28, 0.14], bendR: [-0.4, -0.8, 0.5], handR: [0, 0, 30], armL: [0.5, 1.16, -0.2], bendL: [0.7, 0.1, -1], back: 1.1 };
const hitSweep = { ...trunk(-86, 18, -10), hips: [-0.04, -0.26, 0.17], armR: [-0.86, 1.5, 0.18], bendR: [-0.2, -1, -0.2], handR: [0, 0, -20], armL: [0.36, 1.2, 0.3], bendL: [0.8, -0.2, -0.6], back: 1.1, lunge: 1.1 };
// (the fists stay up over his head, where whoever is under them sees them; apart, so that his face is seen between his arms)
const raised = { ...trunk(0, -30, 0, 8), hips: [0, 0.0, -0.14], armL: out(0, -38, [0.24, 2.24, -0.04]), armR: out(0, -38, [-0.24, 2.24, -0.04]), bendL: [1, 0.1, 0.5], bendR: [-1, 0.1, 0.5], back: 1 };
const smashed = { ...trunk(0, 72), hips: [0, -0.36, 0.14], armL: out(0, 72, [0.05, 0.42, 0.95]), armR: out(0, 72, [-0.05, 0.42, 0.95]), bendL: [1, 0, 0], bendR: [-1, 0, 0], back: 1.1, lunge: 1 };
const palmBack = { ...trunk(-72, 20, -4), hips: [-0.02, -0.28, -0.12], armR: [-0.36, 1.26, -0.2], bendR: [-0.6, 0.1, -1], handR: [-40, 0, 0], armL: out(-72, 20, [0.08, 1.38, 0.8]), bendL: [0.8, -0.6, 0], back: 1.1 };
const palmOut = { ...trunk(66, 22), hips: [0, -0.28, 0.22], armR: out(66, 22, [0, 1.42, 1.3]), bendR: [-0.4, -0.9, 0], handR: [-65, 0, 0], armL: [0.5, 1.26, -0.4], bendL: [0.6, 0.2, -1], back: 1.2, lunge: 1.2 };

const barrage = (n) => ({ keys: [
  [0.28, { ...trunk(30, -8), hips: [0, 0, -0.1], armL: [0.5, 1.56, -0.2], armR: [-0.5, 1.56, -0.2], bendL: [0.8, 0, -0.8], bendR: [-0.8, 0, -0.8], handL: [-40, 0, 0], handR: [-40, 0, 0] }],
  [0.41, { ...trunk(40, -8), hips: [0, 0, -0.12], armL: [0.46, 1.5, 0], armR: [-0.56, 1.58, -0.28], handL: [-40, 0, 0], handR: [-40, 0, 0] }],
  ...Array.from({ length: n }, (_, i) => { const a = i % 2 ? 1 : -1, y = -a * 32, reach = out(y, 12, [a * 0.14, 1.52, 1.12]), back = [-a * 0.44, 1.46, -0.16]; return [0.5 + i * 0.07, { ...trunk(y, 12), hips: [0, -0.05, 0.08], armL: a > 0 ? reach : back, armR: a > 0 ? back : reach, bendL: [0.7, -0.6, a > 0 ? 0 : -0.8], bendR: [-0.7, -0.6, a > 0 ? -0.8 : 0], handL: [-60, 0, 0], handR: [-60, 0, 0] }]; }),
], out: 0.3, snap: 0 });

/** Rend, n of them: a hand to each, first the right, at the times they go (`first`, and every 0.14 s after). */
const volley = (n, first) => ({ keys: Array.from({ length: n }, (_, i) => {
  const a = i % 2 ? 1 : -1, t = first + 0.14 * i, y = -a * 32, [near, far] = a > 0 ? ['L', 'R'] : ['R', 'L'], side = (s, x, yy, z) => [s === 'L' ? x : -x, yy, z];
  const back = { ...trunk(-y * 0.9, 5), hips: [0, -0.05, -0.04], [`arm${near}`]: side(near, 0.46, 1.64, 0.02), [`bend${near}`]: side(near, 0.8, -0.3, -0.6) };
  const gone = { ...trunk(y, 13), hips: [0, -0.07, 0.07], [`arm${near}`]: out(y, 13, side(near, -0.16, 1.5, 0.98)), [`bend${near}`]: side(near, 0.4, -0.9, 0), [`arm${far}`]: side(far, 0.46, 1.6, 0), [`bend${far}`]: side(far, 0.8, -0.3, -0.6) };
  return i ? [[t, gone]] : [[first * 0.6, back], [t, gone]];
}).flat(), out: 0.2, snap: 1 });

export const BLOWS = {
  ...Object.fromEntries([2, 3, 4, 5, 6].flatMap((n) => [[`volley${n}`, volley(n, 0.2)], [`volley${n}q`, volley(n, 0.09)]])),
  // the lead hand: short, the shoulder behind it
  jab: { keys: [
    [0.14, { ...trunk(22, 8), hips: [0, -0.1, -0.06], armL: [0.26, 1.32, 0.08], bendL: [0.9, -0.2, -0.6] }],
    [0.21, { ...trunk(26, 8), hips: [0, -0.11, -0.07], armL: [0.26, 1.31, 0.05], bendL: [0.9, -0.2, -0.6] }],
    [0.3, { ...trunk(-52, 16), hips: [0, -0.13, 0.12], armL: out(-52, 16, [0.03, 1.54, 1.25]), bendL: [0.4, -0.9, 0], armR: [-0.3, 1.26, -0.12], lunge: 0.7 }],
    [0.36, { ...trunk(-54, 17), hips: [0, -0.13, 0.13], armL: out(-54, 17, [0.03, 1.54, 1.25]), bendL: [0.4, -0.9, 0], lunge: 0.7 }],
  ], out: 0.2, snap: 1 },
  // the rear hand: everything behind it, from the back foot
  cross: { keys: [
    [0.15, coilCross], [0.26, { ...coilCross, hips: [-0.03, -0.19, -0.15] }], [0.36, hitCross],
    [0.45, { ...hitCross, ...trunk(70, 27, 5), hips: [0, -0.21, 0.22], armR: out(70, 27, [0.05, 1.46, 1.3]) }],
  ], out: 0.21, snap: 1 },
  hook: { keys: [
    [0.16, coilHook], [0.27, { ...coilHook, hips: [-0.06, -0.24, -0.11] }], [0.38, hitHook],
    [0.48, { ...hitHook, ...trunk(92, 20, 14), armR: out(92, 20, [0.6, 1.4, 0.55]) }],
  ], out: 0.22, snap: 1 },
  // both hands in the gut, one after the other, the whole of him turned behind each
  piston: { keys: [
    [0.14, { ...trunk(38, 18, 4), hips: [0, -0.2, -0.1], armL: [0.3, 1.2, -0.16], bendL: [0.9, 0, -1], armR: [-0.26, 1.26, 0.1], bendR: [-0.9, 0, -0.8], back: 1 }],
    [0.23, { ...trunk(42, 19, 4), hips: [0, -0.22, -0.12], armL: [0.3, 1.19, -0.2], bendL: [0.9, 0, -1], armR: [-0.26, 1.26, 0.1], back: 1 }],
    [0.32, { ...trunk(-42, 18), hips: [0, -0.2, 0.06], armL: out(-42, 18, [0.04, 1.4, 1.16]), bendL: [0.5, -0.9, 0], armR: [-0.32, 1.2, -0.2], bendR: [-0.8, 0, -1], back: 1, lunge: 0.5 }],
    [0.43, { ...trunk(44, 20), hips: [0, -0.21, 0.12], armR: out(44, 20, [-0.04, 1.38, 1.18]), bendR: [-0.5, -0.9, 0], armL: [0.32, 1.2, -0.2], bendL: [0.8, 0, -1], back: 1, lunge: 0.7 }],
    [0.54, { ...trunk(-56, 24), hips: [0, -0.22, 0.2], armL: out(-56, 24, [0.04, 1.42, 1.28]), bendL: [0.5, -0.9, 0], armR: [-0.36, 1.2, -0.26], bendR: [-0.8, 0, -1], back: 1.1, lunge: 1 }],
    [0.64, { ...trunk(-60, 25), hips: [0, -0.22, 0.21], armL: out(-60, 25, [0.04, 1.42, 1.28]), back: 1.1, lunge: 1 }],
  ], out: 0.16, snap: 1 },
  // taken by the throat, three in the body, lifted, and put into the ground
  pin: { keys: [
    [0.24, { ...trunk(40, 10), hips: [0, -0.14, -0.1], armL: [0.34, 1.36, -0.1], bendL: [0.9, -0.2, -0.8], armR: [-0.3, 1.2, 0.1], back: 1 }],
    [0.34, { ...trunk(44, 10), hips: [0, -0.15, -0.12], armL: [0.34, 1.35, -0.14], back: 1 }],
    [0.45, { ...trunk(-40, 12), hips: [0, -0.14, 0.14], armL: out(-40, 12, [0.06, 1.56, 1.12]), bendL: [0.6, -0.8, 0], armR: [-0.34, 1.2, -0.16], back: 1, lunge: 0.8 }],
    [0.6, { ...trunk(-52, 10), hips: [0, -0.15, 0.04], armL: out(-52, 10, [0.06, 1.56, 0.94]), bendL: [0.6, -0.8, 0], armR: [-0.42, 1.2, -0.34], bendR: [-0.7, 0.1, -1], back: 1, lunge: 0.8 }],
    [0.72, { ...trunk(38, 18), hips: [0, -0.18, 0.14], armL: out(38, 18, [0.08, 1.56, 0.94]), armR: out(38, 18, [-0.02, 1.3, 1.08]), bendR: [-0.6, -0.8, 0], back: 1, lunge: 0.8 }],
    [0.81, { ...trunk(-44, 10), hips: [0, -0.15, 0.04], armL: out(-44, 10, [0.06, 1.56, 0.94]), armR: [-0.42, 1.2, -0.32], bendR: [-0.7, 0.1, -1] }],
    [0.9, { ...trunk(42, 19), hips: [0, -0.18, 0.15], armL: out(42, 19, [0.08, 1.56, 0.94]), armR: out(42, 19, [-0.02, 1.3, 1.1]), bendR: [-0.6, -0.8, 0] }],
    [0.99, { ...trunk(-50, 10), hips: [0, -0.15, 0.04], armL: out(-50, 10, [0.06, 1.56, 0.94]), armR: [-0.44, 1.2, -0.36], bendR: [-0.7, 0.1, -1] }],
    [1.08, { ...trunk(50, 22), hips: [0, -0.2, 0.17], armL: out(50, 22, [0.08, 1.56, 0.94]), armR: out(50, 22, [-0.02, 1.32, 1.14]), bendR: [-0.6, -0.8, 0], lunge: 0.9 }],
    [1.27, { ...raised, lunge: 0.4 }], [1.4, smashed], [1.58, { ...smashed, ...trunk(0, 76), hips: [0, -0.38, 0.15] }],
  ], out: 0.27, snap: 1 },
  // gone from where he was: down into his legs, thrown back and up off them, and down again light
  evadeLeap: { keys: [
    [0.07, { ...trunk(0, 34), hips: [0, -0.26, 0.04], armL: [0.4, 1.06, -0.2], armR: [-0.4, 1.06, -0.2] }],
    [0.2, { ...trunk(-14, -26, 0, 10), hips: [0, 0, 0], armL: [0.7, 1.5, 0.16], armR: [-0.62, 1.42, 0.2], offL: 1, footL: [0.14, 0.46, 0.34], toeL: -10, offR: 1, footR: [-0.12, 0.34, 0.16], toeR: 10 }],
    [0.34, { ...trunk(-18, -10, 0, 6), hips: [0, 0, 0], armL: [0.66, 1.36, 0.24], armR: [-0.56, 1.3, 0.24], offL: 1, footL: [0.14, 0.28, 0.2], toeL: 20, offR: 1, footR: [-0.12, 0.24, 0], toeR: 30 }],
    [0.45, { ...trunk(-16, 22), hips: [0, -0.2, 0], armL: [0.46, 1.2, 0.2], armR: [-0.4, 1.12, 0.06], offL: 0, offR: 0, toeL: 0, toeR: 0 }],
  ], out: 0.2, snap: 1 },
  // over backward: gathered, shut up small as he goes over, and opened to come down
  evadeFlip: { keys: [
    [0.06, { ...trunk(0, 26), hips: [0, -0.2, 0], armL: [0.34, 1.0, -0.2], armR: [-0.34, 1.0, -0.2] }],
    [0.16, { ...trunk(0, 44, 0, 20), armL: [0.2, 1.14, 0.32], armR: [-0.2, 1.14, 0.32], bendL: [1, -0.2, -0.4], bendR: [-1, -0.2, -0.4] }], [0.36, { ...trunk(0, 48, 0, 20), armL: [0.2, 1.12, 0.32], armR: [-0.2, 1.12, 0.32], bendL: [1, -0.2, -0.4], bendR: [-1, -0.2, -0.4] }],
    [0.5, { ...trunk(0, 6), hips: [0, -0.16, 0], armL: [0.66, 1.36, 0.1], armR: [-0.66, 1.36, 0.1] }],
  ], out: 0.2, snap: 1 },
  // Rend: the two fingers taken back over his shoulder and sent across, the shoulders with them
  flick: { keys: [
    [0.12, { ...trunk(-40, 4, -4), hips: [0, -0.04, -0.06], armR: [-0.5, 1.66, 0], bendR: [-0.8, -0.3, -0.6], handR: [0, 0, -30], armL: out(-40, 4, [0.14, 1.4, 0.6]) }],
    [0.2, { ...trunk(42, 14, 4), hips: [0, -0.07, 0.08], armR: out(42, 14, [0.2, 1.5, 0.98]), bendR: [-0.4, -0.9, 0], handR: [0, 0, 20], armL: [0.46, 1.2, -0.2] }],
    [0.3, { ...trunk(48, 14, 4), armR: out(48, 14, [0.42, 1.4, 0.8]), hips: [0, -0.07, 0.08] }],
  ], out: 0.14, snap: 1 },
  flickQuick: { keys: [[0.04, { ...trunk(-16, 6), armR: [-0.4, 1.62, 0.2] }], [0.09, { ...trunk(30, 12), armR: out(30, 12, [0.2, 1.5, 0.96]), bendR: [-0.4, -0.9, 0], armL: [0.42, 1.2, -0.1] }]], out: 0.16, snap: 1 },
  // the shards: a hand for each of them, and a shoulder behind each hand
  barrage: barrage(8), barrageLong: barrage(10),
  // the Rift, at its three words: closed on it; drawn open; taken back over his shoulder, wound right up; and down through them
  rift: { keys: [
    [0.5, { ...trunk(0, 30), hips: [0, -0.2, -0.04], armL: [0.07, 1.36, 0.32], armR: [-0.07, 1.36, 0.32], handL: [0, 0, 40], handR: [0, 0, -40] }],
    [0.95, { ...trunk(0, 34), hips: [0, -0.22, -0.04], armL: [0.06, 1.35, 0.31], armR: [-0.06, 1.35, 0.31], handL: [0, 0, 40], handR: [0, 0, -40] }],
    [1.28, { ...trunk(0, -20), hips: [0, 0, 0], armL: [0.86, 1.56, 0.1], armR: [-0.86, 1.56, 0.1], handL: [-60, 0, 0], handR: [-60, 0, 0] }],
    [1.7, { ...trunk(0, -24), hips: [0, 0, -0.02], armL: [0.9, 1.62, 0.06], armR: [-0.9, 1.62, 0.06], handL: [-60, 0, 0], handR: [-60, 0, 0] }],
    [2.1, { ...trunk(-58, -14, -8), hips: [0, -0.04, -0.12], armR: [-0.44, 2.04, -0.34], bendR: [-0.9, 0.2, -0.3], armL: out(-58, -14, [0.1, 1.6, 1.0]), bendL: [0.7, -0.7, 0], back: 1 }],
    [2.88, { ...trunk(-72, -20, -10), hips: [0, -0.06, -0.16], armR: [-0.42, 2.08, -0.44], bendR: [-0.9, 0.2, -0.3], armL: out(-72, -20, [0.1, 1.62, 1.02]), bendL: [0.7, -0.7, 0], back: 1 }],
    [3.0, { ...trunk(62, 48, 8), hips: [0, -0.26, 0.2], armR: out(62, 48, [0.1, 0.86, 1.14]), bendR: [-0.8, -0.5, 0], armL: [0.56, 1.26, -0.4], back: 1.1, lunge: 1 }],
    [3.2, { ...trunk(68, 52, 8), hips: [0, -0.28, 0.21], armR: out(68, 52, [0.3, 0.7, 1.0]), bendR: [-0.8, -0.5, 0], armL: [0.58, 1.28, -0.42], back: 1.1, lunge: 1 }],
  ], out: 0.3, snap: 1 },
  // the Court called: folded over his sign, and thrown open, all of him, as it stands up out of the ground
  court: { keys: [
    [0.28, { ...trunk(0, 34), hips: [0, -0.2, 0], armL: [0.05, 1.42, 0.32], handL: [-10, 0, 70], armR: [-0.04, 1.46, 0.34], handR: [10, 0, -10] }],
    [0.68, { ...trunk(0, 40), hips: [0, -0.24, 0], armL: [0.05, 1.4, 0.3], handL: [-10, 0, 70], armR: [-0.04, 1.44, 0.32], handR: [10, 0, -10] }],
    [0.85, { ...trunk(0, -28, 0, -4), hips: [0, 0.02, 0.04], armL: [0.84, 1.74, 0.02], armR: [-0.84, 1.74, 0.02], handL: [-40, 0, 30], handR: [-40, 0, -30] }],
    [1.2, { ...trunk(0, -32, 0, -4), hips: [0, 0.02, 0.04], armL: [0.88, 1.84, 0], armR: [-0.88, 1.84, 0], handL: [-40, 0, 30], handR: [-40, 0, -30] }],
  ], hold: true, out: 0.4, snap: 1 },
  // (what he does as a thing of his goes that he called earlier: a blade sent, pillars lifted)
  command: { keys: [
    [0.22, { ...trunk(-38, 2, -4), hips: [0, -0.04, -0.06], armR: [-0.5, 1.74, -0.16], bendR: [-0.8, -0.2, -0.6] }], [0.44, { ...trunk(-42, 2, -4), hips: [0, -0.04, -0.07], armR: [-0.5, 1.76, -0.2], bendR: [-0.8, -0.2, -0.6] }],
    [0.55, { ...trunk(40, 14), hips: [0, -0.07, 0.08], armR: out(40, 14, [0, 1.54, 1.16]), bendR: [-0.4, -0.9, 0], armL: [0.46, 1.2, -0.2] }], [0.72, { ...trunk(43, 15), hips: [0, -0.07, 0.08], armR: out(43, 15, [0.04, 1.52, 1.16]) }],
  ], out: 0.35, snap: 1 },
  lift: { keys: [
    [0.22, { ...trunk(0, 30), hips: [0, -0.16, 0], armL: [0.4, 1.0, 0.34], armR: [-0.4, 1.0, 0.34], handL: [-60, 0, 30], handR: [-60, 0, -30] }],
    [0.36, { ...trunk(0, -18), hips: [0, 0.02, 0], armL: [0.52, 1.96, 0.26], armR: [-0.52, 1.96, 0.26], handL: [-60, 0, 30], handR: [-60, 0, -30] }], [0.6, { ...trunk(0, -20), armL: [0.54, 2.0, 0.22], armR: [-0.54, 2.0, 0.22] }],
  ], out: 0.4, snap: 1 },
  // from his knees to over his head, and off the ground behind it
  upper: { keys: [
    [0.2, { ...trunk(-52, 44, -8), hips: [-0.04, -0.36, 0], armR: [-0.36, 0.98, 0], bendR: [-0.6, 0, -1], armL: [0.3, 1.32, 0.3], back: 0.9 }],
    [0.34, { ...trunk(-56, 46, -8), hips: [-0.04, -0.38, 0], armR: [-0.36, 0.96, -0.04], bendR: [-0.6, 0, -1], back: 0.9 }],
    [0.46, { ...trunk(48, -26, 6), hips: [0, 0.02, 0.12], hop: 0.16, armR: out(48, -26, [0.02, 1.18, 1.0]), bendR: [-0.5, -0.4, -0.5], armL: [0.4, 1.1, -0.3], back: 0.9, offR: 1, footR: [-0.14, 0.42, -0.3], toeR: 50, offL: 1, footL: [0.1, 0.22, 0.05], toeL: 45 }],
    [0.56, { ...trunk(58, -30, 8), hop: 0.2, armR: out(58, -30, [0.06, 2.15, 0.35]), offR: 1, footR: [-0.14, 0.5, -0.32], offL: 1, footL: [0.1, 0.28, 0.02] }],
    [0.7, { ...trunk(10, 18), hips: [0, -0.18, 0.02], hop: 0, armR: [-0.3, 1.3, 0.2], offR: 0, offL: 0, toeR: 0, toeL: 0 }],
  ], out: 0.14, snap: 1 },
  // about on himself, off the ground, the heel carried round into them
  kick: { keys: [
    [0.14, { ...trunk(-58, 24, -6), hips: [0, -0.28, -0.04], armL: [0.1, 1.36, 0.42], armR: [-0.5, 1.2, -0.26], back: 0.8, spin: 0 }],
    [0.24, { ...trunk(-62, 26, -6), hips: [0, -0.3, -0.04], armL: [0.1, 1.36, 0.42], armR: [-0.52, 1.2, -0.28], spin: -14, offR: 0, hop: 0, footR: [-0.16, 0.4, 0.1] }],
    [0.37, { ...trunk(20, 12, -10), hips: [0, 0, 0], hop: 0.22, spin: 190, armL: [0.2, 1.36, 0.3], armR: [-0.2, 1.36, 0.3], offR: 1, footR: [-0.2, 0.72, 0.3], offL: 1, footL: [0.08, 0.36, -0.12], toeL: 40 }],
    [0.5, { ...trunk(52, -20, -34), hips: [0, 0.02, 0.02], hop: 0.26, spin: 360, armL: [0.55, 1.4, -0.2], armR: [-0.62, 1.42, -0.16], offR: 1, footR: [0.06, 1.3, 1.2], toeR: 30, offL: 1, footL: [0.1, 0.34, -0.16], toeL: 45 }],
    [0.58, { ...trunk(66, -16, -34), hop: 0.2, spin: 376, offR: 1, footR: [0.5, 1.2, 1.0], toeR: 30, offL: 1, footL: [0.1, 0.28, -0.14] }],
    [0.74, { ...trunk(20, 26), hips: [0, -0.28, 0], hop: 0, spin: 360, armL: [0.42, 1.2, 0.2], armR: [-0.42, 1.2, 0.1], offR: 0, offL: 0, footR: [-0.1, 0.2, 0.3], toeR: 0, toeL: 0 }],
  ], out: 0.16, snap: 1 },
  // in the air: the leg straight up, the body laid back under it; the heel brought down through them
  axe: { keys: [
    [0.28, { ...trunk(-14, -34), hips: [0, 0, 0.04], armL: [0.66, 1.5, -0.1], armR: [-0.66, 1.5, -0.1], offR: 1, footR: [-0.08, 2.1, 0.78], toeR: -62, offL: 1, footL: [0.12, 0.42, -0.3], toeL: 50 }],
    [0.64, { ...trunk(-16, -38), hips: [0, 0, 0.04], armL: [0.7, 1.56, -0.14], armR: [-0.7, 1.56, -0.14], offR: 1, footR: [-0.08, 2.2, 0.7], toeR: -66, offL: 1, footL: [0.12, 0.44, -0.32], toeL: 50 }],
    [0.78, { ...trunk(10, 46), hips: [0, -0.26, 0.04], armL: [0.6, 1.3, -0.36], armR: [-0.6, 1.3, -0.36], offR: 1, footR: [-0.08, 0.12, 0.72], toeR: -8, offL: 0, footL: [0.12, 0.1, -0.3], toeL: 10, back: 0.8, lunge: 0 }],
    [0.92, { ...trunk(10, 48), hips: [0, -0.32, 0.06], offR: 0.9, footR: [-0.08, 0.08, 0.7], toeR: 0, back: 0.8 }],
  ], out: 0.24, snap: 1 },
  hammer: { keys: [
    [0.24, raised], [0.47, { ...raised, ...trunk(0, -36, 0, 10), hips: [0, 0.01, -0.18] }], [0.6, smashed], [0.7, { ...smashed, ...trunk(0, 76), hips: [0, -0.38, 0.15] }],
    [0.84, { ...smashed, ...trunk(0, 52), hips: [0, -0.28, 0.1], armL: [0.2, 1.1, 0.4], armR: [-0.2, 1.1, 0.4] }],
  ], out: 0.14, snap: 1 },
  // the one that goes through a ward: taken up with him off the ground, and everything let fall with it
  guardBreak: { keys: [
    [0.24, { ...trunk(0, 40), hips: [0, -0.36, -0.04], armL: [0.4, 1.0, -0.3], armR: [-0.4, 1.0, -0.3] }],
    [0.48, { ...raised, ...trunk(0, -34, 0, 12), hips: [0, 0.02, 0], hop: 0.3, offL: 1, footL: [0.14, 0.5, 0.2], toeL: 35, offR: 1, footR: [-0.14, 0.42, -0.34], toeR: 55 }],
    [0.69, { ...raised, ...trunk(0, -38, 0, 14), hips: [0, 0.02, 0], hop: 0.34, offL: 1, footL: [0.14, 0.54, 0.2], toeL: 35, offR: 1, footR: [-0.14, 0.46, -0.36], toeR: 55 }],
    [0.8, { ...smashed, hop: 0, offL: 0, offR: 0, toeL: 0, toeR: 0 }], [0.96, { ...smashed, ...trunk(0, 78), hips: [0, -0.4, 0.16] }],
    [1.12, { ...smashed, ...trunk(0, 50), hips: [0, -0.28, 0.1], armL: [0.22, 1.1, 0.4], armR: [-0.22, 1.1, 0.4] }],
  ], out: 0.13, snap: 1 },
  // the great Rend: wound right round, low, held; let go across the whole view, and the end of it held
  great: { keys: [
    [0.26, coilSweep], [0.45, { ...coilSweep, ...trunk(90, 28, 9), hips: [0.06, -0.31, -0.1] }], [0.56, hitSweep],
    [0.82, { ...hitSweep, ...trunk(-92, 16, -10), hips: [-0.04, -0.27, 0.18] }],
  ], out: 0.23, snap: 1 },
  blink: { keys: [
    [0.12, coilSweep], [0.31, { ...coilSweep, hips: [0.06, -0.31, -0.1] }], [0.42, hitSweep], [0.62, { ...hitSweep, ...trunk(-92, 16, -10), hips: [-0.04, -0.27, 0.18] }],
  ], out: 0.2, snap: 1 },
  blinkLate: { keys: [
    [0.14, coilSweep], [0.7, { ...coilSweep, ...trunk(92, 30, 10), hips: [0.06, -0.33, -0.12] }], [0.82, hitSweep], [1.0, { ...hitSweep, ...trunk(-92, 16, -10), hips: [-0.04, -0.27, 0.18] }],
  ], out: 0.2, snap: 1 },
  // Sunder: the palm cocked behind him, and laid on them from a whole stride away
  sunder: { keys: [[0.2, palmBack], [0.31, { ...palmBack, hips: [-0.02, -0.3, -0.14] }], [0.42, palmOut], [0.6, { ...palmOut, ...trunk(72, 24), hips: [0, -0.29, 0.23], handR: [-75, 0, 10] }]], out: 0.3, snap: 1 },
  // the ground crossed: down on his marks, gone, brought up short
  surge: { keys: [
    [0.14, { ...trunk(-10, 62), hips: [0, -0.34, -0.06], armL: [0.3, 1.02, 0.3], armR: [-0.36, 1.2, -0.4], bendR: [-0.4, 0.4, -1], back: 1.2 }],
    [0.22, { ...trunk(-10, 66), hips: [0, -0.36, -0.06], armL: [0.3, 1.0, 0.3], armR: [-0.36, 1.22, -0.42], bendR: [-0.4, 0.4, -1], back: 1.2 }],
    [0.34, { ...trunk(0, 78), hips: [0, -0.2, 0.08], armL: [0.34, 1.34, -0.5], armR: [-0.34, 1.34, -0.5], bendL: [0.3, 0.3, -1], bendR: [-0.3, 0.3, -1] }],
    [0.56, { ...trunk(0, 76), hips: [0, -0.2, 0.08], armL: [0.36, 1.38, -0.5], armR: [-0.36, 1.38, -0.5], bendL: [0.3, 0.3, -1], bendR: [-0.3, 0.3, -1] }],
    [0.68, { ...trunk(-40, -12, -8), hips: [0, -0.34, -0.1], armL: [0.4, 1.3, 0.3], armR: [-0.56, 1.36, -0.1], back: 0.6, lunge: 1 }],
    [0.84, { ...trunk(-24, 6), hips: [0, -0.18, 0], lunge: 0.4 }],
  ], out: 0.26, snap: 1 },
};

// His wings: 0 folded down his back, 1 thrown open. [s, how far], at the moves' own times. They gather with the wind-up
// and beat shut as a heavy blow lands, so that the blow looks driven by them; a light one only stirs them. Fully open is
// kept for when he means it: the change in how he fights, the blades called, Skyfall.
export const WINGS = {
  piston: [[0.23, 0.2], [0.32, 0.05], [0.54, 0]], pin: [[0.34, 0.25], [0.45, 0.1], [1.08, 0.1], [1.27, 0.8], [1.4, 0.05]], evadeLeap: [[0.07, 0.75], [0.2, 0.1], [0.45, 0.5]], evadeFlip: [[0.06, 0.6], [0.16, 0.05], [0.36, 0.05], [0.5, 0.7]],
  flick: [[0.12, 0.3], [0.2, 0.12]], barrage: [[0.28, 0.7], [0.5, 0.45], [0.99, 0.3]], barrageLong: [[0.28, 0.7], [0.5, 0.45], [1.13, 0.3]], rift: [[0.5, 0], [0.95, 0], [1.28, 0.8], [2.1, 0.7], [2.88, 1], [3.0, 0.1]], court: [[0.28, 0], [0.68, 0], [0.85, 1]], command: [[0.44, 0.4], [0.55, 0.15]], lift: [[0.22, 0.1], [0.36, 0.9], [0.6, 0.8]],
  stagger: [[0.1, 0.8], [0.45, 0.2]], reel: [[0.3, 0.1], [0.7, 0.5], [1.0, 0.1], [1.8, 0.2]], heal: [[0.4, 0], [1.0, 0], [1.4, 0.5]], guard: [[0.08, 0.05]], ward: [[0.2, 0.75]], recoil: [[0.1, 0.9], [0.6, 0.25]], taunt: [[0.62, 0.35], [1.28, 0.5]],
  jab: [[0.21, 0.08], [0.36, 0]], cross: [[0.26, 0.22], [0.36, 0.04]], hook: [[0.27, 0.24], [0.38, 0.04]],
  upper: [[0.34, 0.1], [0.46, 0.6], [0.7, 0.2]], kick: [[0.24, 0], [0.37, 0.12], [0.5, 0.45], [0.74, 0.1]],
  axe: [[0.28, 0.7], [0.64, 0.85], [0.78, 0.1]], hammer: [[0.24, 0.5], [0.47, 0.7], [0.6, 0.05]],
  guardBreak: [[0.24, 0], [0.48, 0.85], [0.69, 1], [0.8, 0.1]],
  great: [[0.26, 0.1], [0.45, 0.1], [0.56, 0.65], [0.82, 0.55]], blink: [[0.31, 0], [0.42, 0.5], [0.62, 0.4]], blinkLate: [[0.7, 0.05], [0.82, 0.6], [1.0, 0.45]],
  sunder: [[0.31, 0.3], [0.42, 0]], surge: [[0.14, 0.35], [0.22, 0.45], [0.34, 0], [0.56, 0], [0.68, 0.7], [0.84, 0.25]],
  summon: [[0.25, 0.2], [0.5, 1], [0.7, 0.95]], plungeRise: [[0.25, 1]], dive: [[0.1, 0.1], [0.3, 0]], land: [[0.0, 0.1], [0.14, 0.7], [0.5, 0.45]],
  talon: [[0.2, 0.1], [0.42, 0.7], [0.6, 0.4]], ascend: [[0.5, 0], [1.15, 1]], broken: [[0.25, 0.3]], brokenFeel: [[0.09, 0.75], [0.2, 0.3]],
  recover: [[0.16, 0.12], [0.55, 0.06]], kneel: [[0.9, 0.2]], fault: [[0.4, 0.4], [0.95, 0.4]], emerge: [[0.0, 0]], rise: [[0.0, 0], [1.35, 0], [2.1, 0.8], [2.95, 0]],
};
