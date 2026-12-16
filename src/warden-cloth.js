// What hangs on the Warden and is not told how to move: the skirts of his coat, his cape, the two streamers behind
// him, and the book, the flask and the amulet at his belt. Each is a chain of joints that wants to hang as it was made
// to, lags behind him when he goes, streams when he runs, swings when he stops, and keeps out of his legs and off the
// ground. It is stepped in small equal steps whatever the frame rate, stands still when time does, and is written
// to his bones each frame after his moves have been.
import * as THREE from 'three';

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
// (the quickest any of it goes by him, m/s: thrown faster than cloth goes, it cracked round him like a whip)
const BY = 5.5;
const STEP = 1 / 120, UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0);
// how each thing hangs. hz: how quickly it comes back to how it hangs; z: how soon it stops swinging; drag: how much
// the air holds it back; hips: how much it tips with him (the rest stays hung as the ground has it); near: how near to
// his body it may swing, of how far out it was made (1: never nearer); flutter: how it ripples in its own wind (m/s²);
// far: how far round from how it hangs it may be thrown (degrees), so that no dash turns it inside out
const KIND = {
  front: { hz: 2.3, z: 0.46, drag: 3.8, hips: 0.6, near: 0.8, flutter: 2.6, far: 42 },
  side: { hz: 1.95, z: 0.4, drag: 4.2, hips: 0.55, near: 0.75, flutter: 3.6, far: 58 },
  back: { hz: 1.75, z: 0.37, drag: 4.6, hips: 0.5, near: 0.55, flutter: 4.4, far: 66 },
  cape: { hz: 1.95, z: 0.32, drag: 5.0, hips: 0.72, near: 0.8, flutter: 5.2, far: 50 },
  sash: { hz: 1.35, z: 0.42, drag: 4.4, hips: 0.25, near: 0.12, flutter: 5.0, far: 84 },
  book: { hz: 3.4, z: 0.3, drag: 0.6, hips: 0.7, near: 0.9, flutter: 0, far: 28 },
  flask: { hz: 2.1, z: 0.2, drag: 0.5, hips: 0.3, near: 0.9, flutter: 0, far: 50 },
  amulet: { hz: 1.75, z: 0.16, drag: 0.5, hips: 0.25, near: 0.9, flutter: 0, far: 55 },
};
const kindOf = (n) => (/^Tail.F/.test(n) ? 'front' : /^Tail.S/.test(n) ? 'side' : /^Tail.B/.test(n) ? 'back' : /^Cape/.test(n) ? 'cape' : /^Sash/.test(n) ? 'sash' : { Book: 'book', Potion: 'flask', Amulet: 'amulet' }[n]);

/** Hangs what `extra` names ([{ name, parent, head, tail }], where each was made, as he stands) on his bones. */
export function createCloth(bones, extra) {
  const chains = [], byName = Object.fromEntries(extra.map((e) => [e.name, e]));
  for (const e of extra) {
    if (byName[e.parent] || !bones[e.name]) continue;                       // (not the first of its chain)
    const links = [];
    for (let c = e; c; c = extra.find((x) => x.parent === c.name)) links.push({ bone: bones[c.name], rest: V().fromArray(c.tail).sub(V().fromArray(c.head)), p: V(), v: V(), want: V(), was: V() });
    for (const l of links) { l.long = l.rest.length(); l.way = l.rest.clone().normalize(); }
    const base = bones[e.parent], side = /^(Tail|Sash|Cape)L/.test(e.name) ? 1 : -1, kind = kindOf(e.name);
    // (the streamers hang nearer to straight down than they were made; and no two things hang quite alike)
    if (kind === 'sash') for (const l of links) { l.way.lerp(DOWN, 0.82).normalize(); l.rest.copy(l.way).multiplyScalar(l.long); }
    const own = 1 + 0.07 * Math.sin(chains.length * 2.4 + 0.8);
    // (which way is out of him, where it hangs)
    const out = V().fromArray(e.head); out.y = 0; if (kind === 'cape') out.set(0, 0, -1); out.normalize();
    chains.push({ name: e.name, links, base, at: bones[e.name].position.clone(), out, ...KIND[kind], hz: KIND[kind].hz * own, far: KIND[kind].far * Math.PI / 180, kind, arm: kind === 'cape' ? [side > 0 ? 'Left' : 'Right'].map((S) => [bones[`${S}Arm`], bones[`${S}ForeArm`], V(), V()])[0] : null, coat: /^Tail/.test(e.name) ? bones[side > 0 ? 'CoatL' : 'CoatR'] : null, seed: /^Tail/.test(e.name) ? Math.atan2(out.x, out.z) * 1.3 : chains.length * 1.7, root: V(), rootV: V(), rootWas: V(), turn: Q(), guide: Q(), guideWas: Q(), guideNow: Q(), outW: V() });
  }
  // (the panels of his coat, each with those beside it on the same side of him: what one is thrown out of how it hangs,
  // those beside it share in a little, so that their corners do not fold into points between them)
  const beside = [];
  for (const s of [1, -1]) {
    const row = chains.filter((c) => c.coat && Math.sign(c.out.x || 1e-9) === s).sort((p, q) => Math.atan2(p.out.x, p.out.z) - Math.atan2(q.out.x, q.out.z));
    for (let i = 1; i < row.length; i++) beside.push([row[i - 1], row[i]]);
  }
  const legs = ['Left', 'Right'].map((S) => [[bones[`${S}UpLeg`], bones[`${S}Leg`], 0.088, 0.074], [bones[`${S}Leg`], bones[`${S}Foot`], 0.08, 0.06]]).flat().map(([a, b, ra, rb]) => ({ a, b, ra, rb, A: V(), B: V() }));
  const q = Q(), q2 = Q(), yaw = Q(), a = V(), b = V(), d = V(), at = V(), e = V(), mid = V(), pq = Q();
  let time = 0, begun = false, floor = -1e9;

  function frames() {
    for (const c of chains) {
      c.base.matrixWorld.decompose(at, c.turn, d);
      c.root.copy(c.at).applyMatrix4(c.base.matrixWorld);
      // how it is guided: as he faces, tipped with him only so much, and thrown as his moves throw his coat
      a.set(0, 0, 1).applyQuaternion(c.turn); yaw.setFromAxisAngle(UP, Math.atan2(a.x, a.z));
      c.guide.copy(yaw).slerp(c.turn, c.hips);
      if (c.coat) c.guide.multiply(q.identity().slerp(c.coat.quaternion, 0.85));
    }
    for (const { arm } of chains) if (arm) { arm[2].setFromMatrixPosition(arm[0].matrixWorld); arm[3].setFromMatrixPosition(arm[1].matrixWorld); }
    for (const l of legs) { l.A.setFromMatrixPosition(l.a.matrixWorld); l.B.setFromMatrixPosition(l.b.matrixWorld); }
  }
  function hang() {                                                          // (at once as it was made to hang, and still)
    for (const c of chains) {
      at.copy(c.root);
      for (const l of c.links) { l.p.copy(l.way).applyQuaternion(c.guide).multiplyScalar(l.long).add(at); l.v.set(0, 0, 0); at.copy(l.p); }
      c.rootWas.copy(c.root); c.guideWas.copy(c.guide);
    }
  }
  function keepOut(p, c, room) {
    for (const l of legs) {
      b.subVectors(l.B, l.A); const t = THREE.MathUtils.clamp(a.subVectors(p, l.A).dot(b) / b.lengthSq(), 0, 1), r = l.ra + (l.rb - l.ra) * t + room;
      a.copy(l.A).addScaledVector(b, t); a.subVectors(p, a); const far = a.length();
      // (pushed out of a leg toward the side of him it hangs on, never through it)
      if (far < r) { if (far > 1e-4) a.divideScalar(far); else a.copy(c.outW); if (a.dot(c.outW) < 0.15) a.addScaledVector(c.outW, 0.8).normalize(); p.addScaledVector(a, r - far); }
    }
    if (p.y < floor + 0.015) p.y = floor + 0.015;
  }
  // (his arm goes back under his cape, which is borne out over it)
  function overArm(c, p) {
    for (const u of [0.6, 1]) {
      e.copy(c.arm[2]).lerp(c.arm[3], u).sub(at); a.subVectors(p, at);
      const t = THREE.MathUtils.clamp(e.dot(a) / Math.max(a.lengthSq(), 1e-6), 0.35, 1), need = e.dot(c.outW) + 0.085 - a.dot(c.outW) * t;
      if (need > 0) p.addScaledVector(c.outW, Math.min(need / t, 0.25));
    }
  }
  // (and no link is thrown further round from how it hangs than its cloth would go)
  function within(p, want, far) {
    a.subVectors(p, at).normalize(); b.subVectors(want, at).normalize(); const off = a.angleTo(b);
    if (off > far) { e.crossVectors(b, a); if (e.lengthSq() > 1e-8) { const n = p.distanceTo(at); p.copy(b.applyAxisAngle(e.normalize(), far)).multiplyScalar(n).add(at); } }
  }
  function step(h, u0, u1) {
    time += h;
    for (const c of chains) {
      const w = Math.PI * 2 * c.hz, k = w * w, damp = 2 * c.z * w;
      at.copy(c.rootWas).lerp(c.root, u1); q2.copy(c.guideWas).slerp(c.guide, u1);
      c.outW.copy(c.out).applyQuaternion(q2);
      const speed = Math.min(c.rootV.length(), 10), wind = c.flutter * (0.28 + Math.min(1.6, speed * 0.3));
      let reach = 0;
      for (let i = 0; i < c.links.length; i++) {
        const l = c.links[i];
        l.want.copy(l.way).applyQuaternion(q2).multiplyScalar(l.long).add(at);
        const v = l.v, gust = wind * Math.sin(time * (3.1 + c.hz) + c.seed - i * 1.15 + 0.6 * Math.sin(time * 1.3 + c.seed)) * (0.6 + 0.32 * i);
        const cap = Math.min(1, 10 / Math.max(v.length(), 1e-3)) * c.drag;
        d.subVectors(l.want, l.p).multiplyScalar(k);
        d.x += -damp * (v.x - c.rootV.x) - cap * v.x + gust * c.outW.x * 0.6 + gust * c.outW.z * 0.5;
        d.y += -damp * (v.y - c.rootV.y) - cap * v.y;
        d.z += -damp * (v.z - c.rootV.z) - cap * v.z + gust * c.outW.z * 0.6 - gust * c.outW.x * 0.5;
        v.addScaledVector(d, h); l.was.copy(l.p); l.p.addScaledVector(v, h);
        // (no nearer to him than it may be; out of his legs; off the ground; and as long as it was made)
        reach += l.rest.x * c.out.x + l.rest.z * c.out.z;
        for (let n = 0; n < 2; n++) {
          b.copy(c.rootWas).lerp(c.root, u1); const o = a.subVectors(l.p, b).dot(c.outW), least = reach > 0 ? reach * c.near : -0.02;
          if (o < least) l.p.addScaledVector(c.outW, least - o);
          within(l.p, l.want, c.far);
          if (c.arm) overArm(c, l.p);
          else {
            keepOut(l.p, c, c.kind === 'sash' ? 0.03 : c.kind === 'book' || c.kind === 'flask' ? 0.012 : 0.01);
            // (nor may a knee or a calf come through the middle of a panel)
            if (c.coat) { mid.copy(at).add(l.p).multiplyScalar(0.5); e.copy(mid); keepOut(mid, c, 0.01); l.p.addScaledVector(mid.sub(e), 1.6); }
          }
          a.subVectors(l.p, at); const far = a.length(); l.p.copy(at).addScaledVector(a, l.long / Math.max(far, 1e-5));
        }
        v.subVectors(l.p, l.was).divideScalar(h); v.sub(c.rootV); const fast = v.length(); if (fast > BY) v.multiplyScalar(BY / fast); v.add(c.rootV);
        at.copy(l.p);
      }
    }
    for (const [A, B] of beside) for (let i = 0, n = Math.min(A.links.length, B.links.length); i < n; i++) {
      const la = A.links[i], lb = B.links[i];
      d.subVectors(la.p, la.want).sub(e.subVectors(lb.p, lb.want)).multiplyScalar(0.14);
      la.p.sub(d); lb.p.add(d);
    }
  }

  return {
    chains,
    /** After his moves have been laid on him and his matrices are up to date: `dt` seconds on, the ground under him at `ground` (y). */
    update(dt, ground) {
      floor = ground ?? -1e9;
      frames();
      if (!begun) { hang(); begun = true; }
      const c0 = chains[0];
      // (set down somewhere else at once, he takes it all with him as it hangs)
      if (c0 && c0.root.distanceTo(c0.rootWas) > Math.max(1.2, dt * 70)) hang();
      if (dt > 0) {
        const T = Math.min(dt, 0.1);
        for (const c of chains) c.rootV.subVectors(c.root, c.rootWas).divideScalar(dt);
        const n = Math.max(1, Math.ceil(T / STEP - 1e-6)), h = T / n;
        for (let i = 0; i < n; i++) step(h, i / n, (i + 1) / n);
        for (const c of chains) { c.rootWas.copy(c.root); c.guideWas.copy(c.guide); }
      }
      // written to his bones: each turned by as little as points it where its end has got to
      for (const c of chains) {
        pq.copy(c.turn); at.copy(c.root);
        for (const l of c.links) {
          a.copy(l.way).applyQuaternion(pq); b.subVectors(l.p, at).normalize(); q.setFromUnitVectors(a, b);
          q2.copy(pq).invert(); l.bone.quaternion.copy(q2).multiply(q).multiply(pq); pq.premultiply(q); at.copy(l.p);
        }
        c.links[0].bone.updateWorldMatrix(false, true);
      }
    },
    /** Hung afresh, as when he is stood somewhere new. */
    reset() { begun = false; },
  };
}
