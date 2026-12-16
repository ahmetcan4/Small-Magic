// A ward drawn in the air, cell by cell. pmar's (patch.gg/@pmar): his Defensive Magic, from his remix of this game,
// as his is but for one thing a fight cannot have: the world is not slowed while it is drawn.
//
// Held, the look is the brush: the view turns as it always does (they can still move: what is being drawn goes with
// them), and wherever the middle of it goes (feedback #69: the view was held and the look moved a brush over it, as the
// Cleave's does, and players found the ward was not where they looked), hexagons of pale blue light are laid, a few metres
// out, on a shell round where they stood when they began, each one facing them, fitting to its neighbours as the
// cells of a comb do. Let go, the ward is set: it flashes, and stands where it was drawn (it does not follow them)
// for LAST seconds, or until it is broken. Drawing is what it costs: a bigger ward is a longer time drawing. (It is the
// wall. What is raised round them in an instant, on the other button, is the shield: shield.js.)
//
// Each cell stops what comes through it (`between`), takes so much (HP), cracks as it is struck, and at the last
// shatters into shards of light. What is too great for it leaves a hole where it passed (`ball`).
//
// One way (`oneWay`, main.js: wherever it is cast by whoever plays) a cell stops only what comes at them: it faces them,
// and stops what moves toward them. Their own spells go out through it.
// And each cell knows when it was set (`setAt`, on the ward's own clock: `ageOf`), for a ward set just as a blow
// arrives to send it back (feel/intercept.js).
import * as THREE from 'three';

/** How far out the cells are laid (m); a cell's radius, centre to corner (m); how long the ward stands (s); what a cell takes. */
const OUT = 4.2, CELL = 0.36, LAST = 5, HP = 3, POOL = 320, MOST = 140;
/** How much taller than wide each cell is: drawn out upward, and the comb with it. (LAST was 2 s, then 3.5, and players
 *  found it gone before it was any use: feedback #47.) */
const TALL = 1.6;

/** tint: what its light is multiplied by (the rival's is magenta); brushDot: whether the brush's point is seen. */
export function createWard({ scene, camera, fx, heard, tint = [1, 1, 1], brushDot = true }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = fx.rnd;
  // ---- the cells: one quad each, a hexagon drawn on it, laid on its own plane ----
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const aC = new THREE.InstancedBufferAttribute(new Float32Array(POOL * 3), 3), aR = new THREE.InstancedBufferAttribute(new Float32Array(POOL * 3), 3), aU = new THREE.InstancedBufferAttribute(new Float32Array(POOL * 3), 3), aS = new THREE.InstancedBufferAttribute(new Float32Array(POOL * 4), 4);
  for (const a of [aC, aR, aU, aS]) a.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aC', aC); g.setAttribute('aR', aR); g.setAttribute('aU', aU); g.setAttribute('aS', aS);
  g.instanceCount = POOL;
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uNow: { value: 0 }, uTint: { value: new THREE.Vector3(...tint) } },
    vertexShader: /* glsl */ `
      attribute vec3 aC; attribute vec3 aR; attribute vec3 aU; attribute vec4 aS; uniform float uNow;
      varying vec2 vP; varying vec4 vS; varying float vAge; varying float vNear;
      void main() {
        // (aS: when it was laid, how much it has left (0 to 1), when it was last struck, and how far gone (0 here, 1 gone))
        vS = aS; vAge = uNow - aS.x; vP = position.xy;
        // (a cell not laid, or gone: nothing of it is drawn: it is put out of the view)
        if (aS.x < -50.0 || aS.w >= 1.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
        float grow = smoothstep(0.0, 0.12, vAge) * (1.0 - aS.w);
        vec3 p = aC + (aR * position.x + aU * position.y * ${TALL.toFixed(2)}) * ${CELL.toFixed(3)} * 1.03 * mix(0.6, 1.0, grow);
        // (faint when close to the eye: one standing in it can still see out)
        vNear = mix(0.06, 1.0, smoothstep(1.2, 3.5, distance(cameraPosition, p)));
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vP; varying vec4 vS; varying float vAge; varying float vNear; uniform float uNow; uniform vec3 uTint;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        if (vS.x < -50.0) discard;
        // a hexagon, point up: 1 at its edge
        vec2 q = abs(vP);
        float m = max(q.x, q.x * 0.5 + q.y * 0.866) / 0.866;
        if (m > 1.0) discard;
        float on = smoothstep(0.0, 0.12, vAge) * (1.0 - vS.w);
        float edge = smoothstep(0.78, 0.97, m), inner = smoothstep(0.55, 0.62, m) * (1.0 - smoothstep(0.62, 0.7, m));
        float hit = exp(-(uNow - vS.z) * 7.0);
        // cracks, more of them the less it has left
        float crack = 0.0;
        if (vS.y < 0.99) { vec2 c = vP * 5.0; float a = atan(vP.y, vP.x), l = length(vP); crack = step(0.93 - 0.25 * (1.0 - vS.y), hash(vec2(floor(a * 3.0 + hash(floor(c)) * 2.0), floor(l * 4.0)))) * step(0.1, l); }
        vec3 col = vec3(0.35, 1.2, 1.8) * (0.16 + 0.1 * sin(uNow * 3.0 + vS.x * 7.0)) + vec3(0.6, 1.8, 2.4) * edge + vec3(0.3, 0.9, 1.3) * inner * 0.6;
        col += vec3(2.4, 2.8, 3.0) * hit * (0.4 + edge) + vec3(1.2, 1.6, 2.0) * crack;
        // (a flash as it is set)
        col *= 1.0 + 2.5 * exp(-vAge * 2.5) * step(0.0, vAge);
        gl_FragColor = vec4(col * uTint * on * vNear, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false; mesh.renderOrder = 11;
  scene.add(mesh);
  // the brush's point, while it is drawn
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 3, 3.6) }));
  dot.visible = false; dot.renderOrder = 12; scene.add(dot);

  // each cell: where it is, its plane, how it stands
  const cells = Array.from({ length: POOL }, () => ({ live: false, c: V(), off: V(), n: V(), r: V(), u: V(), hp: HP, born: 0, until: 0, gone: 0, struck: -99, setAt: -99 }));
  let oneWay = false;
  let next = 0, clock = 0, phase = 'idle', t = 0, laid = 0, aimT = 0;
  const brush = { x: 0, y: 0 }, E0 = V(), Q0 = new THREE.Quaternion(), R0 = V(), U0 = V(), F0 = V();
  const taken = new Set(), tmp = V(), tmp2 = V(), dir = V(), look = V(), rel = V(), tmpQ = new THREE.Quaternion();
  // (whether the brush was put by hand this stroke, `brushTo`: then the view does not move it)
  let placed = false;

  function write(i) {
    const c = cells[i];
    aC.array.set([c.c.x, c.c.y, c.c.z], i * 3); aR.array.set([c.r.x, c.r.y, c.r.z], i * 3); aU.array.set([c.u.x, c.u.y, c.u.z], i * 3);
    aS.array.set(c.live || c.gone > 0 ? [c.born, c.hp / HP, c.struck, c.gone] : [-99, 0, -99, 1], i * 4);
    aC.needsUpdate = aR.needsUpdate = aU.needsUpdate = aS.needsUpdate = true;
  }
  /** The way from E0 for a place on the brush's plane of the view: x to the right, y up (radians, as from the middle of the view). */
  const way = (x, y, out) => out.set(Math.sin(x) * Math.cos(y), Math.sin(y), -Math.cos(x) * Math.cos(y)).applyQuaternion(Q0);
  /** Lays the cell at hex (q, r), if it is not laid. */
  function lay(q, r) {
    const key = q + ',' + r;
    if (taken.has(key) || laid >= MOST) return;
    taken.add(key); laid++; hooks.lay?.(q, r);
    // where its middle is, as metres across the shell, and so as a way from where they stood
    const X = CELL * Math.sqrt(3) * (q + r / 2), Y = CELL * 1.5 * r * TALL;
    way(X / OUT, Y / OUT, dir);
    const i = next++ % POOL, c = cells[i];
    c.live = true; c.gone = 0; c.hp = HP; c.born = clock; c.until = Infinity; c.struck = -99; c.setAt = clock;
    c.off.copy(dir).multiplyScalar(OUT); c.c.copy(E0).add(c.off); c.n.copy(dir).negate();
    c.r.crossVectors(dir, U0).normalize(); c.u.crossVectors(c.r, dir).normalize();
    write(i);
    if (laid % 2 === 0) heard?.('barrier', { what: 'lay' });
    for (let k = 0; k < 4; k++) fx.spawn({ kind: 3, x: c.c.x + rnd(0.2), y: c.c.y + rnd(0.2), z: c.c.z + rnd(0.2), vx: rnd(0.6), vy: rnd(0.6), vz: rnd(0.6), life: 0.4, size: [0.08, 0.03], colour: [0.6, 1, 1] });
  }
  /** Where the brush is, laid as the cells near it. */
  function paint() {
    // (in the comb's own measures, before it is drawn out upward)
    const X = brush.x * OUT, Y = (-brush.y * OUT) / TALL;
    // (the hex it is over, and those of its neighbours it is near: a stroke two or three cells wide, so a ward is drawn
    // quickly; it was a cell or two, and slow to make: feedback #47)
    const fq = ((Math.sqrt(3) / 3) * X - Y / 3) / CELL, fr = ((2 / 3) * Y) / CELL;
    const q0 = Math.round(fq), r0 = Math.round(fr);
    for (let dq = -1; dq <= 1; dq++) for (let dr = -1; dr <= 1; dr++) {
      const q = q0 + dq, r = r0 + dr, cx = CELL * Math.sqrt(3) * (q + r / 2), cy = CELL * 1.5 * r;
      if (Math.hypot(cx - X, cy - Y) < CELL * 1.8) lay(q, r);
    }
    way(brush.x, -brush.y, dir); dot.position.copy(E0).addScaledVector(dir, OUT - 0.05);
  }
  /** While it is drawn, what is drawn goes with whoever draws it: kept where it is from their eye. */
  function follow(eye) {
    E0.copy(eye);
    for (let i = 0; i < POOL; i++) { const c = cells[i]; if (c.live && c.until === Infinity) { c.c.copy(E0).add(c.off); write(i); } }
  }
  /** A cell is struck: it flares, cracks, and at the last breaks into shards. */
  const hooks = { set: null, broke: null };
  let passive = false, told = false;
  function strike(i, much = 1) {
    const c = cells[i];
    // (the other player's, on this page: it flares; what breaks of it, his page says)
    if (passive) { c.struck = clock; write(i); return; }
    c.struck = clock; c.hp -= much;
    heard?.('barrier', { what: c.hp <= 0 ? 'break' : 'hit' });
    if (c.hp <= 0) shatter(i); else write(i);
  }
  function shatter(i) {
    const c = cells[i];
    if (!c.live) return;
    if (!told) hooks.broke?.(c.c);
    c.live = false; c.gone = 0.001;
    for (let k = 0; k < 14; k++) { const a = Math.random() * 6.283; tmp.copy(c.r).multiplyScalar(Math.cos(a)).addScaledVector(c.u, Math.sin(a) * TALL); fx.spawn({ kind: 3, x: c.c.x + tmp.x * CELL * 0.6, y: c.c.y + tmp.y * CELL * 0.6, z: c.c.z + tmp.z * CELL * 0.6, vx: tmp.x * 3 - c.n.x * 2 + rnd(1), vy: tmp.y * 3 - c.n.y * 2 + rnd(1), vz: tmp.z * 3 - c.n.z * 2 + rnd(1), life: 0.5 + 0.4 * Math.random(), size: [0.14, 0.04], colour: [0.6, 1.4, 1.8], grav: -4, drag: 1 }); }
    write(i);
  }

  const api = {
    get phase() { return phase; },
    /** (the view is never held while it is drawn: the look is the brush) */
    get locked() { return false; },
    get charge() { return phase === 'draw' ? Math.min(1, laid / 40) : 0; },
    /** How many cells are laid in what is being drawn. */
    get laid() { return phase === 'draw' ? laid : 0; },
    /** How many cells stand. */
    get standing() { return cells.reduce((n, c) => n + (c.live ? 1 : 0), 0); },
    /** (the look is not taken from the view while it is drawn: the view turning is what moves the brush, `hold`) */
    steer() { return false; },
    /** The brush put somewhere (for one who draws without a mouse: rival.js), as turns from the middle of their look: x right, y down. */
    brushTo(x, y) { brush.x = x; brush.y = y; placed = true; }, /** (while it is drawn: a cell laid at (q, r) of the comb, as another page's was: src/far/ward.js) */ layAt(q, r) { if (phase === 'draw') lay(q, r); },
    /**
     * Each frame while it is the spell in hand: held, it draws; let go, the ward is set. frame: whose eye and look it is
     * drawn from ({ eye, quat }: theirs by default, the camera's); the look is taken as it begins, the eye followed.
     */
    hold(down, dt, frame = null) {
      const eye = frame?.eye ?? camera.position;
      if (down && phase === 'idle') {
        phase = 'draw'; t = 0; aimT = 0; laid = 0; taken.clear(); brush.x = brush.y = 0; placed = false;
        E0.copy(eye); Q0.copy(frame?.quat ?? camera.quaternion);
        R0.set(1, 0, 0).applyQuaternion(Q0); U0.set(0, 1, 0).applyQuaternion(Q0); F0.set(0, 0, -1).applyQuaternion(Q0);
        heard?.('barrier', { what: 'begin' });
      }
      if (phase === 'draw') {
        aimT += dt; t += dt;
        // (the brush is where the middle of the view is now, as turns from the look it began with: right, and down; as far
        // round as a little more than a quarter turn each way, and most of the way up and down)
        if (!placed) {
          const q = frame?.quat ?? camera.quaternion;
          look.set(0, 0, -1).applyQuaternion(q);
          // (seen from behind them, the view's own: the way from their eye to where the middle of the view meets the shell
          // the cells are laid on, so what is laid is under the middle of the view, whichever way it is seen from)
          if (q === camera.quaternion) {
            rel.copy(camera.position).sub(eye);
            const bq = rel.dot(look), disc = bq * bq - (rel.lengthSq() - OUT * OUT);
            if (disc >= 0) look.multiplyScalar(-bq + Math.sqrt(disc)).add(rel).normalize();
          }
          look.applyQuaternion(tmpQ.copy(Q0).invert());
          brush.x = THREE.MathUtils.clamp(Math.atan2(look.x, -look.z), -1.7, 1.7);
          brush.y = THREE.MathUtils.clamp(-Math.asin(THREE.MathUtils.clamp(look.y, -1, 1)), -1.2, 1.2);
        }
        follow(eye);
        // (another's, drawn here: only the cells they laid, `layAt`; its own brush lays nothing)
        if (passive) { way(brush.x, -brush.y, dir); dot.position.copy(E0).addScaledVector(dir, OUT - 0.05); } else paint();
        dot.visible = brushDot;
        if (!down) api.set();
      }
    },
    /** What is drawn is set: it flashes, and stands. */
    set() {
      if (phase !== 'draw') return;
      phase = 'idle'; dot.visible = false;
      const stood = [];
      for (let i = 0; i < POOL; i++) { const c = cells[i]; if (c.live && c.until === Infinity) { c.until = clock + LAST; c.born = clock; c.setAt = clock; write(i); stood.push([c.c.toArray(), c.n.toArray(), c.r.toArray(), c.u.toArray()]); } }
      if (laid) heard?.('barrier', { what: 'set' });
      if (stood.length) hooks.set?.(stood);
    },
    /** Two players: who is told of the cells it sets (fn(list of [c, n, r, u])), of each cell broken (fn(where)). */
    set onSet(fn) { hooks.set = fn; }, set onBroke(fn) { hooks.broke = fn; }, /** (and of each cell laid as it is drawn: fn(q, r), its place in the comb) */ set onLay(fn) { hooks.lay = fn; },
    /** The other player's ward on this page: struck, it only flares (his page says what breaks). */
    set passive(v) { passive = Boolean(v); },
    /** Cells set where the other player's page says his are (what was being drawn here in their place is gone). */
    adopt(list, more = false) {
      if (!more) for (let i = 0; i < POOL; i++) { const c = cells[i]; if (c.live && c.until === Infinity) { c.live = false; c.gone = 0; write(i); } }
      phase = 'idle'; dot.visible = false;
      for (const [cc, n, r, u] of list) {
        const i = next++ % POOL, c = cells[i];
        c.live = true; c.gone = 0; c.hp = HP; c.born = clock; c.until = clock + LAST; c.struck = -99; c.setAt = clock;
        c.c.fromArray(cc); c.n.fromArray(n); c.r.fromArray(r); c.u.fromArray(u); c.off.set(0, 0, 0);
        write(i);
      }
      if (list.length) heard?.('barrier', { what: 'set' });
    },
    /** A cell the other player's page says is broken: the one standing nearest there. */
    breakAt(p) {
      let best = -1, bd = 0.6;
      for (let i = 0; i < POOL; i++) { const c = cells[i]; if (!c.live) continue; const d = Math.hypot(c.c.x - p[0], c.c.y - p[1], c.c.z - p[2]); if (d < bd) { bd = d; best = i; } }
      if (best >= 0) { told = true; shatter(best); told = false; }
    },
    /** Another spell taken up while it is drawn: what is drawn is set. */
    cancel() { if (phase === 'draw') api.set(); },
    clear() { phase = 'idle'; dot.visible = false; for (let i = 0; i < POOL; i++) { cells[i].live = false; cells[i].gone = 0; write(i); } },
    /**
     * The first cell standing between a and b (anything coming from a at whoever is at b), or -1. Struck, by so much
     * (0: only asked), as it is found.
     */
    between(a, b, much = 0) {
      let best = -1, bestT = Infinity;
      dir.copy(b).sub(a);
      for (let i = 0; i < POOL; i++) {
        const c = cells[i];
        if (!c.live) continue;
        const den = dir.dot(c.n);
        if (Math.abs(den) < 1e-6) continue;
        // (one way only: what goes out through it, from the side it faces, is not stopped)
        if (oneWay && den <= 0) continue;
        const s = tmp.copy(c.c).sub(a).dot(c.n) / den;
        if (s < 0 || s > 1 || s >= bestT) continue;
        tmp2.copy(a).addScaledVector(dir, s).sub(c.c);
        const ex = tmp2.dot(c.r) / CELL, ey = tmp2.dot(c.u) / (CELL * TALL);
        if (ex * ex + ey * ey < 0.92) { best = i; bestT = s; }
      }
      if (best >= 0 && much > 0) strike(best, much);
      return best;
    },
    /** Whether a cell stops what comes only one way (main.js). */
    get oneWay() { return oneWay; }, set oneWay(v) { oneWay = Boolean(v); },
    /** The ward's own clock (s); and how long ago a cell was set (s). */
    get clock() { return clock; },
    ageOf(i) { return clock - (cells[i]?.setAt ?? -99); },
    /** Where a cell is (for a burst on it). */
    where(i, out) { return out.copy(cells[i].c); },
    /** Which way a cell faces (to turn what strikes it aside). */
    normal(i, out) { return out.copy(cells[i].n); },
    /** Something that leaves nothing where it passes, so big, at c: the cells it reaches are gone. */
    ball(c, r) { if (passive) return; for (let i = 0; i < POOL; i++) if (cells[i].live && cells[i].c.distanceTo(c) < r + CELL * TALL) shatter(i); },
    update(dt, realDt) {
      clock += dt; mat.uniforms.uNow.value = clock;
      for (let i = 0; i < POOL; i++) {
        const c = cells[i];
        if (c.live && clock > c.until) { c.live = false; c.gone = 0.001; }
        if (!c.live && c.gone > 0) { c.gone = Math.min(1, c.gone + realDt * 3); if (c.gone >= 1) c.gone = 0; write(i); }
      }
    },
  };
  return api;
}
