// Orvane's floating (king-float.js), checked without a browser: leaping out of a hover and coming back into one, at 30, 60
// and 144 Hz, with and without a somersault, nothing of him is in another place a frame later than he could have got to.
//   node tools/float-check.mjs
import * as THREE from 'three';
import { createFloat } from '../src/king-float.js';

let fails = 0; const ok = (c, what) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${what}`); if (!c) fails++; };
const leg = (x) => ({ at: { x, y: 0.1, z: 0 }, pitch: 0, yaw: 0, bend: [0, 0, 1] });
const pose = (at) => ({ at, hips: [0, 0, 0], hipTurn: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], steps: [], armL: { at: [0.4, 1.2, 0.1], bend: [1, 0, 0], hand: [0, 0, 0] }, armR: { at: [-0.4, 1.2, 0.1], bend: [-1, 0, 0], hand: [0, 0, 0] }, legL: leg(0.2), legR: leg(-0.2) });
for (const hz of [30, 60, 144]) for (const flips of [false, true]) {
  const f = createFloat({ scene: new THREE.Group(), ground: () => 0, scale: 1.25 }), dt = 1 / hz, seen = { root: 0, foot: 0, under: 0, sink: 0 }; let was = null, airK = 0;
  const V0 = 7, G = 18, AIR = 2 * V0 / G;
  for (let t = 0; t < 5; t += dt) {
    const u = t - 2, up = u > 0 && u < AIR, lift = up ? V0 * u - G * u * u / 2 : 0, s = { at: new THREE.Vector3(0, lift, 0), yaw: 0, lift, fight: 1, flip: flips && up ? u / AIR : 0, move: null, dash: null }, P = pose(s.at.clone());
    // (the feet drawn up under him in the air, over 0.09 s, as king-anim.js has them)
    airK = Math.max(0, Math.min(1, airK + (lift > 0.15 ? dt : -dt) / 0.09)); const e = airK * airK * (3 - 2 * airK); for (const l of [P.legL, P.legR]) l.at.y = lift + 0.1 + 0.25 * e;
    f.step(dt, P, s, { can: true, hover: false, phase: 1, gone: 0, lit: 1 });
    const now = { root: P.at.y, foot: P.legL.at.y - P.at.y, under: f.mesh.material.uniforms.uK.value * (f.mesh.visible ? 1 : 0) };
    if (was && t > 1.8) { seen.root = Math.max(seen.root, Math.abs(now.root - was.root) / dt); seen.foot = Math.max(seen.foot, Math.abs(now.foot - was.foot) / dt); seen.under = Math.max(seen.under, Math.abs(now.under - was.under) / dt); if (u > 0 && u < 0.2) seen.sink = Math.max(seen.sink, was.root - now.root); }
    was = now;
  }
  const what = `${hz} Hz${flips ? ', turning over' : ''}`;
  ok(seen.root < V0 * 1.3, `${what}: he goes up and down no faster than he leaps (${seen.root.toFixed(1)} m/s of ${V0})`);
  ok(seen.sink < 0.01, `${what}: he does not sink as he leaps (${(seen.sink * 100).toFixed(1)} cm)`);
  ok(seen.foot < 9, `${what}: his feet are carried, not set elsewhere (${seen.foot.toFixed(1)} m/s)`);
  ok(seen.under < 14, `${what}: what is under him fades (${seen.under.toFixed(1)} a second)`);
}
console.log(fails ? `${fails} FAILED` : 'all ok'); process.exit(fails ? 1 : 0);
