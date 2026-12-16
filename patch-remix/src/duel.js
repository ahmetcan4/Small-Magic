// The duel: two wizards, one meadow, first to fall loses the round.
//
// Both fight by the same rules with the same five things, and each has its answer:
//   fire         thrown at once, or held first to make it bigger: it flies in an arc to where it was aimed and bursts
//                there, so it need only land near; then there is a wait before the next; a ward stops it;
//   a ward       held up for a moment: it stops fire, and one raised just as fire strikes sends it back; but whoever
//                holds it can hardly move, so an explosion catches them;
//   an explosion gathered over a second and more on a circle everyone can see, then it goes off; being struck while
//                gathering it breaks it, so fire beats it; and so does not being there;
//   frost        poured where it is aimed for a breath: whoever stands in it is slowed, and goes on being slow a
//                while after, which is what lets fire and an explosion land; a ward keeps it off;
//   a dash       a bound on a gust, out of fire's way or out of a circle: it can be made in the air, and with a jump
//                asked for as well it goes upward.
// And they move as wizards might: a jump goes as high as it is held, and there is a second to be had in the air.
// Height takes him out of what lies on the ground (frost, and all but the middle of an
// explosion), at the price of being easy to see coming down.
// One wizard is told what to do by the keys. The other is told by `mind` below, or is another player's, far away
// (`online`): then each page runs its own wizard and says what he does, and shows the other's as it is told. What is
// thrown is flown on both pages, and whoever it reaches is the one who says what it did to them: so what you see
// coming at you is what you can get out of the way of. Rounds begin and end by the room's clock, the same for both.
import * as THREE from 'three';
import { SIGIL } from './sigil.js';
import { createDuelHud } from './duel-hud.js';
import { createStrokes } from './stroke.js';
import { createWalls } from './wall.js';
import { binds } from './binds.js';
import { PVP_SPELLS, DUEL_PRESETS, PRESET_IDS, detectKitPreset, sanitizeKit, socketsFor } from './duel-kits.js';
import { createDuelVfx } from './duel-vfx.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, ramp = THREE.MathUtils.smoothstep;
const R = Math.random, rnd = (a = 1) => (R() - 0.5) * 2 * a;

export const RULES = {
  health: 100, rounds: 3,
  body: { r: 0.42, low: 0.25, high: 1.6 },
  // fire: held `free` seconds for nothing, then `full` more to be as big as it gets; small to big, how fast it flies,
  // how wide it bursts and what it takes at the middle of that (at the edge, `edge` of it; of whoever threw it, `self`)
  // (`fade`, where there is one: fire held at its biggest for `peak` seconds sinks back, over so long, to a small one)
  fire: { free: 0.25, full: 1.1, speed: [36, 24], wide: [1.6, 3.8], damage: [16, 36], edge: 0.4, self: 0.5, every: 0.8, broken: 0.4, r: 0.2, fall: 3.2, lasts: 4, peak: 0, fade: 0 },
  // lightning, where there is any: the left button pressed and let go at once. It is there the instant it is cast, as
  // far as it reaches, and takes little: but whoever it strikes loses the fire they hold and the explosion they gather
  spark: { on: false, damage: 8, every: 1.25, reach: 45, r: 0.3 },
  // (`tall`: an explosion is a dome, not as high as it is wide by so much: from far enough above it, it is escaped)
  // (`free`: whoever gathers one may hold fire and throw it meanwhile)
  blast: { gather: 0.9, radius: 5.4, damage: 46, edge: 28, self: 0.5, every: 5, broken: 2.5, dropped: 1, reach: 30, slow: 0.45, throw: 9, tall: 1.4, free: false },
  // a dash: how far along the ground, how far when it goes up, how many there are to spend (one) and how long it takes
  // to come back, and how much of its speed is kept as it ends
  dash: { far: 7.5, up: 5.4, takes: 0.5, every: 1.8, charges: 1, hop: 0.32, carry: 6, sharp: 0.22 },
  // moving: how hard a jump is and the one in the air, how he is pulled down rising and falling, and how early a jump
  // may be asked for before landing
  move: { jump: 6.4, airJump: 6.0, airJumps: 1, gravity: 17, fall: 24, early: 0.12 },
  // frost: how far it reaches and how wide it lands, how long a breath of it lasts and the wait after a whole one,
  // what it takes a second, how slow it makes whoever is in it and for how long after, how fast its landing can be swept
  frost: { reach: 13, wide: 2.6, lasts: 2.2, every: 5, damage: 11, slow: 0.5, chill: 1.5, sweep: 9, pouring: 0.7, high: 1.2 },
  // (`sharp`: raised, or for a dash made, no longer than this before the blow, it is timed to the moment: see `perfect`)
  ward: { lasts: 0.75, sharp: 0.22, every: 1.3, again: 0.3, slow: 0.35 },
  // a wall of stone: raised no nearer than `near` and no further than `reach`; so wide, tall and thick; standing (and
  // stopping things) `rise` seconds after it is asked for, for `lasts`; the wait after one; what it takes before it is
  // knocked down (fire takes from it what it would from a wizard, lightning `spark`; an explosion knocks it down)
  wall: { reach: 5, near: 2.4, wide: 4.4, tall: 2.35, thick: 0.8, rise: 0.16, lasts: 7, every: 7, hp: 90, spark: 8 },
  // (`shown`: its edge is drawn)
  arena: { r: 26, shown: false },
};
// Rules being tried against one another: each is the rules above with a thing or two changed. Whoever makes a room
// picks one, and both players have it (net.js); the page shows which.
export const SETS = {
  now: { name: 'As now' },
  // (what is played for now: the small ring, and lightning in it)
  duel: { name: 'Ring + lightning', arena: { r: 15, shown: true }, spark: { on: true } },
  ring: { name: 'Small ring', arena: { r: 15, shown: true } },
  fade: { name: 'Fading fire', fire: { peak: 0.45, fade: 0.8 } },
  spark: { name: 'Lightning', spark: { on: true } },
  // (an explosion to open with: too wide and too soon to be walked out of from its middle, so it has to be dashed out
  // of; and whoever set it goes on at their own pace, and may have fire grown by the time the other lands)
  blast: { name: 'Big blast', blast: { gather: 1.0, radius: 5.5, slow: 1, free: true } },
};
const GUST = { you: [0.75, 0.95, 1], foe: [1, 0.7, 0.95] }, FIRE = { you: [1, 1, 1], foe: [1.0, 0.5, 0.95] }, GLOW = { you: '#ff8a2c', foe: '#ff5cc8' }, WARD = { you: '#7fd8ff', foe: '#ff9ae0' }, SPARK = { you: [0.62, 0.78, 1], foe: [1, 0.6, 0.95] }, CHARGED = { you: '#9fc6ff', foe: '#ff9aea' };

// (how near two stretches come to each other)
const d1 = V(), d2 = V(), rr = V(), c1 = V(), c2 = V();
function near(p1, q1, p2, q2) {
  d1.subVectors(q1, p1); d2.subVectors(q2, p2); rr.subVectors(p1, p2);
  const a = d1.dot(d1) || 1e-9, e = d2.dot(d2) || 1e-9, f = d2.dot(rr), c = d1.dot(rr), b = d1.dot(d2), den = a * e - b * b;
  let u = den > 1e-9 ? clamp((b * f - c * e) / den, 0, 1) : 0;
  const v = clamp((b * u + f) / e, 0, 1);
  u = clamp((b * v - c) / a, 0, 1);
  return c1.copy(p1).addScaledVector(d1, u).distanceTo(c2.copy(p2).addScaledVector(d2, v));
}

export function createDuel({ world, air, fx, scene, camera, walker, staff, me, other, sound, dom, view, skill = 0.5, calm = false, asleep = false, dev = false, set: set0 = 'duel', kit: kit0 = null, botMode: botMode0 = 'classic' }) {
  const U = air.uniforms, Rl = structuredClone(RULES);
  const s0 = world.start, fwd = [Math.sin(s0.yaw), Math.cos(s0.yaw)];
  const spots = [{ x: s0.x + fwd[0] * 2, z: s0.z + fwd[1] * 2, yaw: s0.yaw }, { x: s0.x + fwd[0] * 20, z: s0.z + fwd[1] * 20, yaw: s0.yaw + Math.PI }];
  const middle = { x: s0.x + fwd[0] * 11, z: s0.z + fwd[1] * 11 };

  const wizardOf = (who, figure) => ({
    who, figure, hp: Rl.health, feet: V(), vel: V(), shove: V(), yaw: 0, grounded: true, lift: 0, rise: 0,
    aim: V(0, 0, 1), tip: V(), chest: V(),
    kit: sanitizeKit(who === 'you' ? kit0 : null), nextKit: null,
    clip: PVP_SPELLS.vermilion.clip, clipRest: 0, volley: [], earthCast: 0,
    wait: { bolt: 0, blast: 0, dash: 0, ward: 0, frost: 0, wall: 0 },
    gather: -1, circle: V(), ward: -1, dash: 0, dashWay: [0, 0], dashUp: 0, dashFar: 7.5, dashes: 1, from: V(), rode: 9, parried: false, launched: 0, vy: 0, kick: 0, struck: 0, sparked: 0, dead: false, hold: -1, frost: -1, cold: V(), chilled: 0, since: 9, sealed: 0, warded: false, remote: false,
    wants: { bolt: false, ward: false, blast: false, frost: false, control: false, wall: false, dash: false, up: false, at: V(), on: V(), way: [0, 0] },
  });
  let botMode = botMode0;
  const r2 = (v) => Math.round(v * 100) / 100;
  const you = wizardOf('you', me), foe = wizardOf('foe', other), both = [you, foe];
  you.against = foe; foe.against = you;
  const bolts = [], hazards = [];
  const game = { phase: 'ready', t: 0, round: 1, won: { you: 0, foe: 0 }, said: '', shake: 0, white: 0, hurt: 0, hitMark: 0, heard: [], rival: null, set: 'now', rules: SETS.now.name };
  // (the other player, when there is one: how to tell them things, the room's clock, and what they last said of themselves)
  let net = null, clock = 0, boltN = 0, stateN = 0, bitUntil = 0, frostOwed = 0, dotKind = 'frost', frostSaid = 0, stateSaid = 0, chatCb = null, matchEndCb = null, rematchCb = null;
  const stats = { dealt: 0, taken: 0, combos: 0, parries: 0, slips: 0, biggest: 0, time: 0, rounds: [] };
  const rematch = { you: false, foe: false, starting: false };
  const resetMatch = () => {
    Object.assign(stats, { dealt: 0, taken: 0, combos: 0, parries: 0, slips: 0, biggest: 0, time: 0, rounds: [] });
    Object.assign(rematch, { you: false, foe: false, starting: false });
  };
  const kitLabel = (k) => DUEL_PRESETS[detectKitPreset(k)]?.name ?? 'Custom';
  const matchSummary = () => ({
    won: game.won.you > game.won.foe,
    score: { you: game.won.you, foe: game.won.foe },
    rival: game.rival ?? 'Rival',
    online: Boolean(net),
    kits: { you: kitLabel(you.kit), foe: kitLabel(foe.kit) },
    dealt: Math.round(stats.dealt),
    taken: Math.round(stats.taken),
    combos: stats.combos,
    parries: stats.parries,
    slips: stats.slips,
    biggest: Math.round(stats.biggest),
    time: stats.time,
    rounds: stats.rounds.slice(),
    rematch: { you: rematch.you, foe: rematch.foe },
  });
  // (what tells you a spell has landed; kept, too, for whoever checks it without ears)
  const tell = (what, hard = 0) => { game.heard.push(`${what}${hard ? ` ${hard.toFixed(2)}` : ''}`); if (game.heard.length > 60) game.heard.shift(); sound?.cue(what, { hard }); };
  let biting = false, bit = false;

  // --- what is seen of it that is not a wizard ---
  const shieldOf = (colour) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: { uNow: U.uNow, tRunes: { value: world.atlas }, uGlow: { value: new THREE.Color(colour) }, uPower: { value: 0 }, uSides: { value: 6 } },
      vertexShader: /* glsl */ `varying vec2 vC; void main() { vC = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        varying vec2 vC; uniform sampler2D tRunes; uniform vec3 uGlow; uniform float uNow; uniform float uPower; uniform float uSides;
        ` + SIGIL + /* glsl */ `
        void main() {
          float r = length(vC), I = sigil(vC, uSides, uNow * 1.4, 1.0, length(fwidth(vC)));
          I += 0.3 * exp(-(r - 0.92) * (r - 0.92) * 60.0) + 0.1 * (1.0 - r);
          gl_FragColor = vec4(uGlow * min(I, 1.7) * uPower * step(r, 1.0), 1.0);
        }`,
    }));
    m.scale.setScalar(1.0); m.visible = false; m.frustumCulled = false; m.renderOrder = 9;
    scene.add(m);
    return m;
  };
  you.shield = shieldOf(WARD.you); foe.shield = shieldOf(WARD.foe);
  // The circle of an explosion being gathered stands up out of the grass as a low wall of light, so that it is seen
  // from anywhere, by both: bright at its foot, fading upward, and brighter as the explosion nears.
  const wallOf = (colour) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 96, 1, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: { uNow: U.uNow, uGlow: { value: new THREE.Color(colour) }, uPower: { value: 0 } },
      vertexShader: /* glsl */ `varying vec2 vAt; void main() { vAt = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        varying vec2 vAt; uniform vec3 uGlow; uniform float uNow; uniform float uPower;
        void main() {
          float up = vAt.y, round = vAt.x * 6.2832;
          float flame = 0.7 + 0.3 * sin(round * 31.0 + uNow * 5.0 + sin(round * 7.0 - uNow * 2.0) * 2.0);
          float I = exp(-up * 3.4) * flame * (1.0 - up) + 1.6 * exp(-up * 40.0);
          gl_FragColor = vec4(uGlow * I * uPower, 1.0);
        }`,
    }));
    m.visible = false; m.frustumCulled = false; m.renderOrder = 9;
    scene.add(m);
    return m;
  };
  you.wall = wallOf('#ff7a1c'); foe.wall = wallOf('#ff4fb8');
  // The edge of the ring, where it is drawn: a low hem of light along the ground, faint from far off and plain to
  // whoever comes near it, since nobody can go past it.
  const edge = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uNow: U.uNow },
    vertexShader: /* glsl */ `varying vec2 vAt; varying float vNear; void main() { vAt = uv; vNear = 1.0 - smoothstep(4.0, 22.0, distance(cameraPosition, position)); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      varying vec2 vAt; varying float vNear; uniform float uNow;
      void main() {
        // (a bright line at the height of the grass's tips, and a veil rising from it that thins upward)
        float up = vAt.y, round = vAt.x * 6.2832, over = up - 0.26;
        float weave = 0.6 + 0.4 * sin(round * 120.0 - uNow * 1.4 + sin(round * 31.0 + uNow * 0.7) * 1.6);
        float line = exp(-over * over * 2600.0), veil = over > 0.0 ? exp(-over * 4.2) * (1.0 - up) * 1.35 : 0.55;
        float a = clamp(line * 0.95 + veil * weave * (0.16 + 0.34 * vNear), 0.0, 1.0);
        gl_FragColor = vec4(mix(vec3(0.5, 0.36, 1.0), vec3(0.93, 0.88, 1.0), line * 0.75), a);
      }`,
  }));
  edge.visible = false; edge.frustumCulled = false; edge.renderOrder = 8;
  scene.add(edge);
  function hem() {
    edge.visible = Boolean(Rl.arena.shown);
    if (!edge.visible) return;
    const N = 160, r = Rl.arena.r, pos = [], uv = [], index = [];
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * 6.2832, x = middle.x + Math.cos(a) * r, z = middle.z + Math.sin(a) * r, y = Math.max(world.ground(x, z), world.water) - 0.15;
      pos.push(x, y, z, x, y + 2.8, z); uv.push(i / N, 0, i / N, 1);
      if (i < N) { const k = i * 2; index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    edge.geometry.dispose();
    edge.geometry = new THREE.BufferGeometry();
    edge.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    edge.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    edge.geometry.setIndex(index);
  }
  // Lightning: the strokes of it, and for a moment after each the light it throws where it left and where it struck.
  const strokes = createStrokes(scene, (x, z) => Math.max(world.ground(x, z), world.water)), zaps = [];
  // 3D meshes & shaders for Duel expansion spells (Vermilion orbs, Constellation circles, Zeus's Spear, Cleave, Earth Pillars, Singularity, Wind rings).
  const vfx = createDuelVfx({ scene, air, world });
  // Walls of stone (wall.js). They stop fire, lightning and frost, from either side; nobody walks through one, and
  // whoever comes down on one stands on it. Whose wall it is, their page says what it has left: a blow on it is seen
  // on both pages, and counted on that one.
  const walls = createWalls({ scene, world, fx, camera, rules: () => Rl.wall, sound, shake: (v) => { game.shake = Math.max(game.shake, v); } });
  { const had = world.blockers; world.blockers = (f) => { had?.(f); walls.push(f); }; world.walk = (x, z) => walls.floor(x, z, walker.feet.y, world.ground(x, z)); }
  let wallN = 0;
  function batter(wl, at, by, side) {
    walls.struck(wl, at, clamp(by / 40, 0.15, 1));
    if (wl.who.remote || wl.state !== 'up') return;
    walls.left(wl, wl.hp - by, side);
    if (net) net.send({ k: 'x', id: wl.id, hp: r2(wl.hp), side });
  }
  /** A wall, raised by him across the way to a place on the ground: at that place, if it is neither too near nor too far. */
  function raiseWall(w, on) {
    const U = Rl.wall; let dx = on.x - w.feet.x, dz = on.z - w.feet.z, d = Math.hypot(dx, dz);
    if (d < 0.01) { dx = Math.sin(w.yaw); dz = Math.cos(w.yaw); d = 1; }
    const far = clamp(d, U.near, U.reach), x = w.feet.x + dx / d * far, z = w.feet.z + dz / d * far, yaw = Math.atan2(dx, dz), id = `${net ? net.side : w.who}w${++wallN}`;
    wallUp(w, id, x, z, yaw);
    if (net && w === you) net.send({ k: 'W', id, x: r2(x), z: r2(z), yaw: Math.round(yaw * 1000) / 1000 });
  }
  function wallUp(w, id, x, z, yaw) { walls.raise({ id, who: w, x, z, yaw }); w.wait.wall = Rl.wall.every; w.kick = 1.5; game.heard.push(`${w.who} wall`); }
  // Circles of runes on the ground: up to six at once, each its own colour. What is being gathered or poured, where
  // your own fire would land, and where fire in the air is going to.
  const rings = [];
  const ring = (x, z, r, power, colour, sides) => { if (rings.length < 6 && power > 0.01) rings.push([x, z, r, power, colour, sides]); };
  const RUNE = {
    wall: { you: [1.7, 1.15, 0.45], foe: [2.0, 0.55, 1.35] },
    blast: { you: [2.2, 0.6, 0.16], foe: [2.2, 0.35, 1.3] },
    fire: { you: [1.9, 0.75, 0.2], foe: [1.9, 0.4, 1.2] },
    frost: { you: [0.5, 1.4, 2.4], foe: [1.3, 0.8, 2.4] },
    spear: { you: [0.4, 1.2, 2.5], foe: [1.5, 0.5, 2.5] },
    earth: { you: [2.0, 1.3, 0.45], foe: [2.1, 0.75, 1.1] },
    singularity: { you: [1.4, 0.65, 2.4], foe: [2.2, 0.45, 2.0] },
  };
  const lamps = [];
  const light = (x, y, z, r, c, power) => { if (lamps.length < 4) lamps.push([x, y, z, r, c, power]); };

  function sparks(p, colour, n, speed, size = [0.04, 0.012]) { for (let i = 0; i < n; i++) fx.spawn({ kind: 1, x: p.x, y: p.y, z: p.z, vx: rnd(speed), vy: rnd(speed) + speed * 0.3, vz: rnd(speed), life: 0.25 + 0.45 * R(), size, colour, grav: -6, drag: 1.2 }); }
  // (fire landing, as it lands in the meadow: a ball of it taking, embers thrown up, smoke after; bigger for a bigger one)
  function burst(p, big, tint) {
    const r = 1.5 + 2.3 * big;
    for (let i = 0, n = 70 + 150 * big; i < n; i++) {
      const a = R() * 6.283, up = R(), sp = (2 + 7 * R()) * (1 + big);
      fx.spawn({ kind: 0, x: p.x + rnd(0.3), y: p.y + 0.2, z: p.z + rnd(0.3), vx: Math.cos(a) * sp * (1 - up * 0.6), vy: 1 + up * sp * 0.8, vz: Math.sin(a) * sp * (1 - up * 0.6), life: 0.35 + 0.55 * R(), size: [0.5 + 0.6 * big, 1.0 + 1.3 * big], colour: tint, drag: 2.4 });
    }
    for (let i = 0, n = 40 + 90 * big; i < n; i++) { const a = R() * 6.283, sp = 4 + 12 * R(); fx.spawn({ kind: 1, x: p.x, y: p.y + 0.3, z: p.z, vx: Math.cos(a) * sp, vy: 3 + 9 * R(), vz: Math.sin(a) * sp, life: 0.8 + 1.2 * R(), size: [0.045, 0.012], colour: [1, 0.6, 0.15], grav: -9, drag: 0.6 }); }
    // (its smoke is kept small and soon gone: a duel is fought through it)
    const smoke = Math.min(big, 0.8);
    for (let i = 0, n = 5 + 7 * smoke; i < n; i++) fx.spawn({ kind: 2, x: p.x + rnd(r * 0.5), y: p.y + 0.6 + R(), z: p.z + rnd(r * 0.5), vx: rnd(1.2), vy: 2.2 + 1.8 * R(), vz: rnd(1.2), life: 1.6 + 1.2 * R(), size: [0.9 + smoke, 2.6 + 2 * smoke], colour: [0.1, 0.1, 0.13], alpha: 0.38, wind: 1, drag: 0.5 });
    fx.spawn({ kind: 6, x: p.x, y: p.y + 0.8, z: p.z, life: 0.28, size: [2 + 2.5 * big, 5 + 7 * big], colour: [1, 0.86, 0.55], alpha: 0.7 });
    fx.spawn({ kind: 6, x: p.x, y: p.y + 1.2, z: p.z, life: 1.3, size: [3 + 3 * big, 6 + 7 * big], colour: [1, 0.4, 0.08], alpha: 0.16 });
    flash.at.copy(p); flash.power = 1; flash.r = 10 + 10 * big;
  }
  /** Real knockback impulse that visibly displaces the target over ~0.35 s instead of vanishing in one frame of damping. */
  function applyKnockback(o, vx, vz, vy = 0) {
    if (!o || o.dead || o.remote) return;
    o.shove.x += vx; o.shove.z += vz;
    if (vy > 0) {
      if (o === you) { walker.vel.y = Math.max(walker.vel.y, vy); walker.grounded = false; }
      else { o.vy = Math.max(o.vy, vy); o.grounded = false; }
    }
  }
  /** Fire lands at a place: it bursts, and takes from whoever is within its burst (less toward its edge; nothing through a ward). */
  function land(b, on = null) {
    const kind = b.kind ?? 'fire';
    if (kind === 'vermilion' || kind === 'star') {
      const sp = kind === 'vermilion' ? PVP_SPELLS.vermilion : PVP_SPELLS.constellation;
      const dmg = sp.damage * (b.back ? 1.5 : 1);
      const col3 = kind === 'vermilion' ? [1, 0.3, 0.2] : [0.82, 0.64, 1];
      sparks(b.p, col3, 24, 6.2);
      fx.spawn({ kind: 6, x: b.p.x, y: b.p.y, z: b.p.z, life: 0.24, size: [1.4, 2.6], colour: col3, alpha: 0.65 });
      vfx.impact(b.p, kind === 'vermilion' ? 'red' : 'star', camera);
      if (on && !on.dead && !on.remote) {
        if (on.ward >= 0) {
          sparks(on.chest, [0.7, 0.9, 1], 18, 4);
          if (b.by === you && on === foe || on === you) tell('blocked');
          if (b.by === you && on === foe) hud.word('Warded', on.chest);
          if (net && on === you && b.by === foe) net.send({ k: 'w' });
          return;
        }
        hurt(on, dmg, false, b.by, kind === 'vermilion' ? 'red' : 'constellation');
      }
      return;
    }
    const F = Rl.fire, wide = lerp(F.wide[0], F.wide[1], b.big), most = lerp(F.damage[0], F.damage[1], b.big) * (b.back ? 1.5 : 1);
    burst(b.p, b.big, FIRE[b.by.who]);
    world.mark(b.p.x, b.p.z, wide * 0.8, 0, 0.3 + 0.5 * b.big);
    sound?.cue('fireBurst', { p: b.p, big: b.big, water: false, level: 0.6 });
    const far = b.p.distanceTo(camera.position);
    game.shake = Math.max(game.shake, (0.25 + 0.6 * b.big) * (1 - ramp(far, 4, 30)));
    for (const w of both) {
      // (another player's wizard: theirs to say)
      if (w.dead || w.remote) continue;
      const d = w === on ? 0 : Math.hypot(w.feet.x - b.p.x, w.chest.y - 0.4 - b.p.y, w.feet.z - b.p.z);
      if (d > wide) continue;
      // (behind a wall from it: nothing)
      if (w !== on && walls.cross(b.p, w.chest)) continue;
      if (w.ward >= 0) { sparks(w.chest, [0.7, 0.9, 1], 18, 4); if (b.by === you && w === foe || w === you) tell('blocked'); if (b.by === you && w === foe) hud.word('Warded', w.chest); if (net && w === you && b.by === foe) net.send({ k: 'w' }); continue; }
      hurt(w, most * lerp(1, F.edge, d / wide) * (w === b.by ? F.self : 1), false, b.by);
    }
  }
  const flash = { at: V(), power: 0, r: 10 };

  /** Whether wizard `w` is currently trapped inside an active Singularity owned by `attacker`. */
  function inEnemyHole(w, attacker) {
    if (!attacker) return false;
    for (const h of hazards) if (h.kind === 'singularity' && h.by === attacker && Math.hypot(w.feet.x - h.at.x, w.feet.z - h.at.z) < h.r) return true;
    return false;
  }
  /** Combo payoff visual & audio burst, played on both pages so big setups always pop. */
  function comboBurst(w, label) {
    hud.word(label, w.chest, true);
    if (label === 'Shatter!') {
      sparks(w.chest, [0.55, 0.9, 1], 24, 8);
      sparks(w.chest, [1, 0.72, 0.25], 20, 7);
      vfx.impact(w.chest, 'blue', camera);
    } else if (label === 'Void Snap!') {
      sparks(w.chest, [0.85, 0.55, 1], 28, 9);
      vfx.impact(w.chest, 'star', camera);
    } else {
      sparks(w.chest, [1, 0.85, 0.35], 24, 8);
      vfx.impact(w.chest, 'gold', camera);
    }
    tell('turned');
    const far = w.chest.distanceTo(camera.position);
    game.shake = Math.max(game.shake, 0.45 * (1 - ramp(far, 4, 28)));
  }

  // --- what a wizard may do, and what becomes of it ---
  function hurt(w, by, quiet = false, from = null, kind = 'fire') {
    // (another player's wizard: theirs to say, and they will)
    if (w.dead || w.remote || game.phase !== 'fight') return;
    let combo = null;
    if (!quiet && from && from !== w) {
      // 1. Thermal Shock (Frost -> Fireball or Explosion): +30% Shatter payoff, consumes chill
      if (w.chilled > 0 && (kind === 'fire' || kind === 'blast')) {
        by *= 1.3; w.chilled = 0; combo = 'Shatter!';
      }
      // 2. Void Snap (Singularity trap -> Heavy strike): +22% payoff
      else if ((kind === 'spear' || kind === 'blast' || kind === 'cleave') && inEnemyHole(w, from)) {
        by *= 1.22; combo = 'Void Snap!';
      }
      // 3. Air Catch (Earth Pillars launch -> non-Earth follow-up): +25% juggle payoff, consumes launch
      else if (w.launched > 0 && kind !== 'earth' && kind !== 'frost' && kind !== 'singularity') {
        by *= 1.25; w.launched = 0; combo = 'Air Catch!';
      }
    }
    harm(w, by, quiet, from, kind, Math.max(0, w.hp - by), null, combo);
    if (!net) return;
    // (said to the other player: a blow at once; cold/void ticks, which come every frame, a few times a second)
    if (quiet && !w.dead) { frostOwed += by; dotKind = kind || 'frost'; return; }
    net.send({ k: 'h', a: by, kind, q: 0, hp: w.hp, mine: from === foe ? 1 : 0, dead: w.dead ? 1 : 0, t: net.now(), ...(combo ? { combo } : {}) });
  }
  /** What becomes of a wizard who has taken so much: on the page that judged it, and on the other when it is told. */
  function harm(w, by, quiet, from, kind, hp, when = null, combo = null) {
    w.hp = hp;
    // Track per-match combat stats cleanly for the Post-Duel Results screen
    if (w === foe && from === you) {
      stats.dealt += by;
      if (!quiet && by > stats.biggest) stats.biggest = by;
      if (combo) stats.combos++;
    } else if (w === you) {
      stats.taken += by;
    }
    // (quiet: it wears him down without staggering him or breaking what he is doing, as cold does)
    if (w.hp <= 0) quiet = false;
    if (!quiet) { w.struck++; if (w === you) game.hurt = 1; else game.hitMark = 1; }
    if (combo) comboBurst(w, combo);
    // (shown: the number of it, the mark round the middle of the view if it was yours, and the life it came off)
    hud.harm({ who: w.who, amount: by, kind, at: w.chest, mine: from === you, quiet, slain: w.hp <= 0 });
    // (heard: your own spell landing on him, by how hard; what lands on you; and the one that ends the round)
    const hard = clamp(by / 40, 0.05, 1);
    if (w.hp <= 0) tell(w === foe ? 'slain' : 'fallen');
    else if (!quiet && w === you) tell('struck', hard);
    else if (!quiet && from === you) tell('hit', hard);
    // (struck while gathering: it is broken; but an orb or a star is too light to break anything)
    const solid = !quiet && kind !== 'red' && kind !== 'constellation';
    if (solid && w.gather >= 0) { w.gather = -1; w.wait.blast = w.kit.heavy === 'spear' ? PVP_SPELLS.spear.broken : Rl.blast.broken; sparks(w.circle, [1, 0.5, 0.2], 30, 4); }
    // (and fire being held is lost)
    if (solid && w.hold >= 0) { w.hold = -1; w.wait.bolt = w.kit.primary === 'constellation' ? PVP_SPELLS.constellation.broken : Rl.fire.broken; }
    if (w.hp <= 0) {
      w.dead = true; w.ward = -1; game.won[w.against.who]++;
      stats.rounds.push(w.against.who);
      // (the round is over from the moment he fell, by the room's clock: the same moment on both pages)
      const at = when ?? net?.now() ?? 0;
      if (net) net.overAt = game.phase === 'over' ? Math.min(net.overAt, at) : at;
      game.phase = 'over'; game.t = 0;
    }
  }
  /** Timed to the moment, a dash or a ward is his again at once: a dash made just before a great spell goes off where he
   *  stood (`slip`), a ward raised just as something strikes it (the bolts, below). */
  function perfect(w, label = 'Perfect') {
    if (w !== you) return;
    if (label === 'Reversal!') stats.combos++;
    else if (label === 'Parry!') stats.parries++;
    else stats.slips++;
    tell('turned'); hud.word(label, ahead.copy(camera.position).addScaledVector(camera.getWorldDirection(dir), 6), true);
  }
  const ahead = V();
  /** A great spell has gone off and not caught him: was it his dash, made in the last moment, that took him out of it? */
  function slip(w, was) {
    if (w.rode > Rl.dash.sharp || !was(w.from)) return;
    w.rode = 9; w.dashes = Rl.dash.charges; w.wait.dash = 0; perfect(w);
  }
  /** How big fire held for so long is, 0 to 1. */
  const bigness = (held) => {
    const F = Rl.fire, grown = clamp((held - F.free) / F.full, 0, 1), top = F.free + F.full + F.peak;
    // (where it fades: at its biggest for a moment, then it sinks back to a small fire, and stays one)
    return F.fade ? grown * (1 - ramp(held, top, top + F.fade)) : grown;
  };
  function throwFire(w) {
    const F = Rl.fire, big = bigness(w.hold), speed = lerp(F.speed[0], F.speed[1], big);
    // (thrown a little high, by as much as it will fall on the way: it comes down where it was aimed)
    const v = V().subVectors(w.wants.at, w.tip), far = v.length();
    v.normalize().multiplyScalar(speed); v.y += (far / speed) * F.fall * 0.5;
    const b = { id: `${net ? net.side : 0}:${++boltN}`, kind: 'fire', p: w.tip.clone(), v, by: w, life: 0, back: false, big, to: w.wants.at.clone(), wide: lerp(F.wide[0], F.wide[1], big) };
    bolts.push(b);
    w.hold = -1; w.wait.bolt = F.every; w.kick = 0.6 + 0.9 * big;
    sparks(w.tip, [1, 0.6, 0.15], 14, 3, [0.03, 0.01]);
    sound?.cue('fireThrow', { charge: big });
    if (net && w === you) net.send({ k: 'f', id: b.id, p: b.p.toArray(), v: v.toArray(), big, to: b.to.toArray(), t: net.now() });
  }
  /** Vermilion: fast glowing 3D crimson orb (7-shot volley, stylish curve + homing lock, Dash breaks lock). */
  function fireVermilion(w) {
    const P = PVP_SPELLS.vermilion, o = w.against;
    const rawDir = V().subVectors(w.wants.at, w.tip).normalize();
    const toFoe = V().subVectors(o.chest, w.tip).normalize();
    const lock = !o.dead && rawDir.angleTo(toFoe) < P.lockRad;
    // Stylish slight outward arc on locked shots (just like sandbox vermilion.js) that curves cleanly onto the target
    const launchDir = rawDir.clone();
    if (lock) {
      const side = V().crossVectors(launchDir, V(0, 1, 0));
      if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
      side.normalize().applyAxisAngle(launchDir, (R() - 0.5) * 2.2);
      if (side.y < -0.15) side.y = -side.y;
      launchDir.addScaledVector(side, 0.16 + 0.12 * R()).normalize();
    }
    const v = launchDir.multiplyScalar(P.speed);
    const id = `${net ? net.side : 0}:v${++boltN}`;
    const b = { id, kind: 'vermilion', p: w.tip.clone(), v, by: w, life: 0, back: false, big: 0, lock, to: w.wants.at.clone(), wide: 0.7 };
    bolts.push(b);
    w.clip = Math.max(0, (w.clip ?? P.clip) - 1);
    w.clipRest = P.reload;
    w.wait.bolt = w.clip <= 0 ? P.reload : P.every;
    if (w.clip <= 0) w.clip = P.clip;
    w.kick = 0.5;
    sparks(w.tip, [1, 0.25, 0.18], 14, 4.5, [0.04, 0.015]);
    sound?.cue('vermilion', { what: 'shot', p: w.tip });
    if (net && w === you) net.send({ k: 'v', id, p: b.p.toArray().map(r2), v: v.toArray().map(r2), lock: lock ? 1 : 0, t: net.now() });
  }
  /** Positions of the hovering Constellation magic circles around a wizard (2 on tap, up to 5 on full hold). */
  function constellationCount(hold) {
    const P = PVP_SPELLS.constellation;
    if (hold < P.tapHold) return P.bolts[0];
    const t = clamp((hold - P.tapHold) / Math.max(0.01, P.fullHold - P.tapHold), 0, 1);
    return Math.round(lerp(P.bolts[0], P.bolts[1], t));
  }
  function constellationCirclePos(w, i, count, out) {
    const fxv = w === you ? w.aim.x : Math.sin(w.yaw), fzv = w === you ? w.aim.z : Math.cos(w.yaw);
    const fl = Math.hypot(fxv, fzv) || 1, dx = fxv / fl, dz = fzv / fl;
    const rx = -dz, rz = dx;
    const a = count <= 1 ? 0 : ((i / (count - 1)) - 0.5) * 2.05;
    return out.set(
      w.chest.x + dx * 0.85 + rx * Math.sin(a) * 1.65,
      w.chest.y + 0.92 + Math.cos(a) * 0.48,
      w.chest.z + dz * 0.85 + rz * Math.sin(a) * 1.65,
    );
  }
  /** Constellation: releases a crisp staggered volley of 2–5 homing star-bolts from hovering 3D magic circles (NEVER fizzles!). */
  function fireConstellation(w) {
    const P = PVP_SPELLS.constellation;
    const count = constellationCount(Math.max(0, w.hold));
    const t = clamp((Math.max(0, w.hold) - P.tapHold) / Math.max(0.01, P.fullHold - P.tapHold), 0, 1);
    const targetP = w.wants.at.clone();
    const o = w.against;
    const aimDir = V().subVectors(targetP, w.chest).normalize();
    const lock = !o.dead && aimDir.angleTo(V().subVectors(o.chest, w.chest).normalize()) < 0.48;
    for (let i = 0; i < count; i++) {
      const start = constellationCirclePos(w, i, count, V());
      w.volley.push({ delay: i * P.stagger, start, target: targetP.clone(), lock });
    }
    w.hold = -1;
    w.wait.bolt = lerp(P.everyTap, P.everyFull, t);
    w.kick = 0.7 + 0.5 * t;
    sound?.cue('constellation', { what: 'fire' });
  }
  function spawnStarBolt(w, start, target, lock, sendNet = true) {
    const P = PVP_SPELLS.constellation;
    const dirTo = V().subVectors(target, start).normalize();
    const v = dirTo.clone().multiplyScalar(P.speed);
    const id = `${net ? net.side : 0}:c${++boltN}`;
    bolts.push({ id, kind: 'star', p: start.clone(), v, by: w, life: 0, back: false, big: 0, lock, to: target.clone(), wide: 0.7 });
    vfx.fireCircle(start, dirTo, w.who === 'foe');
    sparks(start, [0.85, 0.7, 1], 12, 4.5);
    if (sendNet && net && w === you) net.send({ k: 'c', list: [{ id, p: start.toArray().map(r2), v: v.toArray().map(r2), lock: lock ? 1 : 0 }], t: net.now() });
  }
  /** Wind Gust: wide cascading shock-ring gust that blasts enemies back, reflects enemy projectiles, & breaks Frost/Singularity. */
  function castWind(w, dirVec = null, sendNet = true) {
    const W = PVP_SPELLS.wind;
    const d = dirVec ? dirVec.clone().setY(0).normalize() : V(Math.sin(w.yaw), 0, Math.cos(w.yaw)).normalize();
    if (d.lengthSq() < 0.01) d.set(0, 0, 1);
    const orig = w.chest.clone();
    w.hold = -1; // cleanly cancels primary charge so Wind NEVER feels blocked
    w.wait.wall = W.every; w.kick = 1.1;
    sound?.cue('windThrow', { charge: 0.9 });
    game.heard.push(`${w.who} wind`);
    vfx.windWave(orig, d);
    for (let i = 0; i < 42; i++) {
      const spread = (R() - 0.5) * W.halfAngle * 2;
      const c = Math.cos(spread), s = Math.sin(spread);
      const wx = d.x * c - d.z * s, wz = d.x * s + d.z * c;
      fx.spawn({ kind: 5, x: orig.x + wx * 0.9, y: orig.y + rnd(0.5), z: orig.z + wz * 0.9, vx: wx * (24 + 10 * R()), vy: rnd(1.6), vz: wz * (24 + 10 * R()), life: 0.3 + 0.18 * R(), size: [0.025, 0.025], colour: [0.8, 1, 0.92], alpha: 0.82, rot: 28 });
    }
    fx.spawn({ kind: 6, x: orig.x + d.x * 2.2, y: orig.y, z: orig.z + d.z * 2.2, life: 0.25, size: [2.6, 5.2], colour: [0.68, 1, 0.9], alpha: 0.4 });
    // Clears chill on caster too (wind shakes off frost!)
    if (w.chilled > 0) w.chilled = 0;
    const cosMin = Math.cos(W.halfAngle);
    // Deflect enemy bolts inside the cone back at their caster (remote gusts are already covered by their 't' messages)
    let reflected = 0;
    if (!w.remote) {
      for (const b of bolts) {
        if (b.by === w) continue;
        const toB = V().subVectors(b.p, orig); toB.y = 0;
        const dist = toB.length();
        if (dist > W.reach || dist < 0.05) continue;
        if (toB.dot(d) / dist < cosMin) continue;
        const sp = b.v.length() * W.reflectSpeed;
        b.v.subVectors(b.by.chest, b.p).normalize().multiplyScalar(sp);
        if ((b.kind ?? 'fire') === 'fire') b.v.y += (b.p.distanceTo(b.by.chest) / sp) * Rl.fire.fall * 0.5;
        b.to.copy(b.by.feet); b.by = w; b.life = 0; b.back = true; b.lock = true;
        reflected++;
        sparks(b.p, [0.75, 1, 0.9], 24, 6.5);
        vfx.impact(b.p, 'blue', camera);
        tell('turned');
        if (net && w === you) net.send({ k: 't', id: b.id, kind: b.kind ?? 'fire', p: b.p.toArray(), v: b.v.toArray(), big: b.big, to: b.to.toArray() });
      }
      if (reflected > 0) {
        w.wait.wall = Math.max(2.0, w.wait.wall - 2.0);
        if (w === you) perfect(w, 'Reversal!');
      }
    }
    // Strong real knockback + damage to enemy in cone
    const o = w.against;
    if (!o.dead && !o.remote) {
      const toO = V(o.feet.x - orig.x, 0, o.feet.z - orig.z), dist = toO.length();
      if (dist <= W.reach && (dist < 1.2 || toO.dot(d) / dist >= cosMin) && !walls.cross(orig, o.chest)) {
        const nx = dist > 0.1 ? toO.x / dist : d.x, nz = dist > 0.1 ? toO.z / dist : d.z;
        if (o.ward >= 0) { sparks(o.chest, [0.7, 0.9, 1], 18, 4); tell('blocked'); if (w === you) hud.word('Warded', o.chest); if (net && o === you) net.send({ k: 'w' }); }
        else {
          hurt(o, W.damage, false, w, 'wind');
          applyKnockback(o, nx * W.push, nz * W.push, 2.8);
          if (o.frost >= 0) { o.frost = -1; o.wait.frost = Rl.frost.every * 0.5; }
        }
      }
    }
    if (sendNet && net && w === you) net.send({ k: 'g', p: orig.toArray().map(r2), d: d.toArray().map(r2) });
  }
  /** Zeus's Spear: throws a visible 3D braided lightning spear through the air that plants upright and calls a towering sky bolt. */
  function throwSpear(w, at, sendNet = true) {
    const S = PVP_SPELLS.spear;
    const p = at.clone(); p.y = world.ground(p.x, p.z);
    const from = V(w.feet.x, w.feet.y + 2.4, w.feet.z);
    hazards.push({ kind: 'spearFly', by: w, from, at: p, t: 0, fly: S.fly, fuse: S.fuse, r: S.radius });
    w.gather = -1; w.wait.blast = S.every; w.kick = 1.5;
    sparks(from, [0.5, 0.85, 1], 24, 6);
    sound?.cue('smite', { what: 'throw', p: from });
    if (sendNet && net && w === you) net.send({ k: 'P', at: p.toArray().map(r2) });
  }
  /** Cleave: 0.38 s terrain-hugging 3D golden seam telegraph, then a sweeping slash wave; the first wall in its line takes the blow and, if it stands, stops it. */
  function startCleave(w, orig, dirVec, sendNet = true) {
    const C = PVP_SPELLS.cleave;
    const d = dirVec.clone().setY(0).normalize();
    if (d.lengthSq() < 0.01) d.set(Math.sin(w.yaw), 0, Math.cos(w.yaw));
    const p = orig.clone();
    w.hold = -1;
    hazards.push({ kind: 'cleave', by: w, at: p, dir: d, t: 0, fuse: C.windup, reach: C.reach, halfW: C.halfWidth });
    w.gather = -1; w.wait.blast = C.every; w.kick = 0.8;
    sound?.cue('cleave', { what: 'draw' });
    if (sendNet && net && w === you) net.send({ k: 'C', p: p.toArray().map(r2), d: d.toArray().map(r2) });
  }
  /** Earth Pillars: 3 erupting 3D faceted stone pillars advancing cleanly to your target point. */
  function castEarth(w, targetAt, sendNet = true) {
    const E = PVP_SPELLS.earth;
    const dx = targetAt.x - w.feet.x, dz = targetAt.z - w.feet.z;
    let dist = Math.hypot(dx, dz);
    let nx = dist > 0.05 ? dx / dist : Math.sin(w.yaw), nz = dist > 0.05 ? dz / dist : Math.cos(w.yaw);
    dist = clamp(dist, E.minReach, E.maxReach);
    const castId = ++w.earthCast;
    const pts = [];
    // Space 3 pillars cleanly so the 3rd lands right on target distance, and earlier ones lead up to it
    const span = Math.max(E.minStep * 2, dist * 0.55);
    const startD = Math.max(2.6, dist - span);
    for (let i = 0; i < E.count; i++) {
      const f = E.count > 1 ? i / (E.count - 1) : 1;
      const d = startD + (dist - startD) * f;
      const px = w.feet.x + nx * d, pz = w.feet.z + nz * d;
      const p = V(px, world.ground(px, pz), pz);
      within(p); p.y = world.ground(p.x, p.z);
      hazards.push({ kind: 'pillar', by: w, at: p, t: -i * E.gap, fuse: E.fuse, linger: E.linger, r: E.radius, erupted: false, seed: R() * 6.283, castId, dealt: 0 });
      pts.push([r2(p.x), r2(p.z)]);
    }
    w.hold = -1;
    w.wait.frost = E.every; w.kick = 1.2;
    sound?.cue('dragon', { what: 'rise', p: w.feet });
    if (sendNet && net && w === you) net.send({ k: 'E', pts });
  }
  /** Singularity: opens a real 3D black hole with spinning accretion disc pulling foes inward before collapsing. */
  function castSingularity(w, at, sendNet = true) {
    const S = PVP_SPELLS.singularity;
    const p = at.clone();
    const dx = p.x - w.feet.x, dz = p.z - w.feet.z, dist = Math.hypot(dx, dz);
    if (dist > S.reach) { p.x = w.feet.x + dx / dist * S.reach; p.z = w.feet.z + dz / dist * S.reach; }
    within(p); p.y = world.ground(p.x, p.z) + 1.85;
    w.hold = -1;
    hazards.push({ kind: 'singularity', by: w, at: p, t: 0, fuse: S.lasts, r: S.radius });
    w.wait.frost = S.every; w.kick = 1.1;
    sparks(p, [0.75, 0.45, 1], 28, 6);
    sound?.cue('constellation', { what: 'gather' });
    if (sendNet && net && w === you) net.send({ k: 'O', at: p.toArray().map(r2) });
  }
  /** Lightning: from the staff to what is aimed at, at once. Whoever casts it says whether it struck: what they saw
   *  it strike, it struck. (Their own page says what it did to them, or that their ward stopped it.) */
  const bolt3 = V(), end3 = V();
  function strike(w) {
    const S = Rl.spark, o = w.against;
    w.hold = -1; w.wait.bolt = S.every; w.kick = 0.9;
    if (w === you) bolt3.copy(w.aim).normalize(); else bolt3.subVectors(w.wants.at, w.tip).normalize();
    end3.copy(w.tip).addScaledVector(bolt3, Math.min(S.reach, world.aim(w.tip, bolt3, S.reach).dist));
    // (a wall in its way: it goes no further than that)
    const stop = walls.cross(w.tip, end3), wl = stop?.wall, side = stop?.side ?? 1;
    if (stop) end3.copy(stop.point);
    low.set(o.feet.x, o.feet.y + Rl.body.low, o.feet.z); high.set(o.feet.x, o.feet.y + Rl.body.high, o.feet.z);
    const on = !o.dead && game.phase === 'fight' && near(w.tip, end3, low, high) < Rl.body.r + S.r;
    if (on) end3.copy(c1);
    flare(w, w.tip, end3, on);
    if (wl && !on) batter(wl, end3, Rl.wall.spark, side);
    if (net && w === you) net.send({ k: 'z', p: w.tip.toArray().map(r2), to: end3.toArray().map(r2), on: on ? 1 : 0, wall: wl && !on ? wl.id : 0, side });
    if (on && !o.remote) shock(o, w);
  }
  /** What lightning does to whoever of this page's own it has struck. */
  function shock(o, w) {
    if (o.ward >= 0) { sparks(o.chest, [0.7, 0.9, 1], 18, 4); tell('blocked'); if (w === you) hud.word('Warded', o.chest); if (net && o === you) net.send({ k: 'w' }); return; }
    hurt(o, Rl.spark.damage, false, w, 'spark');
    if (o === you) game.shake = Math.max(game.shake, 0.3);
  }
  /** A stroke of it, seen and heard, whoever's it is. */
  function flare(w, a, b, on) {
    const c = SPARK[w.who], o = w.against, floor = Math.max(world.ground(b.x, b.z), world.water);
    strokes.bolt(a, b, c, w.tip);
    zaps.push({ a: w.tip, b: b.clone(), t: 0, c });
    // (at the staff: it cracks out of it. The staff itself goes the colour of it at once, far brighter than it was,
    // with arcs of it over its head; and comes back to its own colour as they go)
    w.sparked = 0.7;
    w.figure.held.cast(col.set(CHARGED[w.who]), 4.5, 1);
    if (w === you) staff?.cast(col, 4.5, 0, w.kick, 1, 3);
    strokes.crawl(w.tip, c, { r: 0.13, low: -0.2, high: 0.13, lasts: 0.45, many: 4 });
    sparks(a, [0.8, 0.9, 1], 10, 3.5, [0.03, 0.01]);
    fx.spawn({ kind: 6, x: a.x, y: a.y, z: a.z, life: 0.1, size: [0.3, 0.6], colour: c, alpha: 0.45 });
    // (where it struck: a burst of light, sparks and motes thrown from it)
    sparks(b, on ? [0.85, 0.92, 1] : [0.7, 0.8, 1], on ? 30 : 14, on ? 7 : 4.5, [0.04, 0.012]);
    for (let i = 0, n = on ? 8 : 5; i < n; i++) fx.spawn({ kind: 3, x: b.x, y: b.y, z: b.z, vx: rnd(4), vy: rnd(4) + 1, vz: rnd(4), life: 0.25 + 0.3 * R(), size: [0.16, 0.03], colour: c, drag: 3 });
    fx.spawn({ kind: 6, x: b.x, y: b.y, z: b.z, life: 0.1, size: [0.6, 1.3], colour: [1, 1, 1], alpha: 0.5 });
    fx.spawn({ kind: 6, x: b.x, y: b.y, z: b.z, life: 0.4, size: [1.0, 1.8], colour: c, alpha: 0.12 });
    // (whoever it struck has it crawling over them, and it earths from their feet; struck into the ground, it runs
    // out along it and leaves it scorched)
    if (on && o.ward < 0 && !o.warded) {
      strokes.crawl(o.feet, c, { r: Rl.body.r, lasts: 0.55 });
      sound?.cue('shocked', { p: o.chest, mine: o === you });
      if (o.feet.y - floor < 0.3) strokes.earth(V(o.feet.x, floor, o.feet.z), c, { far: 1.3 });
    } else if (!on && b.y - floor < 0.45) { strokes.earth(V(b.x, floor, b.z), c, { far: 1.7, lasts: 0.32 }); world.mark(b.x, b.z, 0.55, 0, 0.3); }
    if (w === you) game.shake = Math.max(game.shake, 0.12);
    game.heard.push(`${w.who} spark${on ? ' on' : ''}`);
    sound?.cue('spark', { p: a, mine: w === you });
  }
  function goOff(w) {
    const at = w.circle, B = Rl.blast;
    if (net && w === you) net.send({ k: 'B', at: at.toArray() });
    for (const o of both) {
      const d = Math.hypot(o.feet.x - at.x, o.feet.z - at.z, Math.max(0, o.feet.y - at.y) * B.tall);
      if (o.dead || o.remote) continue;
      if (d > B.radius) { if (o !== w) slip(o, (p) => Math.hypot(p.x - at.x, p.z - at.z) < B.radius); continue; }
      hurt(o, lerp(B.damage, B.edge, d / B.radius) * (o === w ? B.self : 1), false, w, 'blast');
      // (and thrown back from it)
      const k = B.throw * (1 - 0.5 * d / B.radius) / (d || 1);
      o.vel.x += (o.feet.x - at.x) * k; o.vel.z += (o.feet.z - at.z) * k;
      if (o === you) { walker.vel.x += (o.feet.x - at.x) * k; walker.vel.z += (o.feet.z - at.z) * k; }
    }
    // (a wall within it is knocked down, and stops none of it)
    for (const wl of walls.list) if (wl.on && wl.state === 'up' && Math.hypot(wl.x - at.x, wl.z - at.z) < B.radius + Rl.wall.wide * 0.35) batter(wl, V(wl.x, wl.base + 1, wl.z), 999, (at.x - wl.x) * wl.sin + (at.z - wl.z) * wl.cos < 0 ? -1 : 1);
    burst(V(at.x, at.y + 0.2, at.z), 1.7, FIRE[w.who]);
    world.mark(at.x, at.z, B.radius * 0.9, 0, 0.9);
    sound?.cue('fireBurst', { p: at, big: 1, water: false, level: 0.8 });
    const far = at.distanceTo(camera.position);
    game.shake = Math.max(game.shake, 1.1 * (1 - ramp(far, 6, 40))); game.white = Math.max(game.white, 0.5 * (1 - ramp(far, 3, 22)));
    w.gather = -1; w.wait.blast = B.every; w.kick = 1.6;
  }
  function act(w, dt) {
    const want = w.wants, B = Rl.blast, fight = game.phase === 'fight' && !w.dead, Fr = Rl.frost;
    w.kick = Math.max(0, w.kick - dt * 5);
    if (!w.remote) decide(w, dt, want, B, fight, Fr);
    // What is seen of it, whoever decided it.
    // (primary held: fire grows at the staff; constellation draws violet star sigils around the caster)
    if (w.hold >= 0 && w.kit.primary === 'constellation') {
      const charge = clamp(w.hold / PVP_SPELLS.constellation.fullHold, 0, 1);
      if (R() < (28 + 45 * charge) * dt) {
        const a = R() * 6.283;
        fx.spawn({ kind: 3, x: w.chest.x + Math.cos(a) * 1.1, y: w.chest.y + 0.4 + rnd(0.5), z: w.chest.z + Math.sin(a) * 1.1, vx: rnd(0.4), vy: 0.4 + 0.5 * R(), vz: rnd(0.4), life: 0.25, size: [0.1, 0.04], colour: [0.82, 0.65, 1] });
      }
    } else if (w.hold >= 0 && w.kit.primary === 'fire' && !(Rl.spark.on && w.hold < Rl.fire.free)) {
      const big = bigness(w.hold), n = (24 + 50 * big) * dt;
      for (let q = Math.floor(n) + (R() < n % 1 ? 1 : 0); q > 0; q--) fx.spawn({ kind: 0, x: w.tip.x + rnd(0.05), y: w.tip.y - 0.03, z: w.tip.z + rnd(0.05), vx: rnd(0.12), vy: 0.2 + 0.3 * R(), vz: rnd(0.12), life: 0.2 + 0.18 * R(), size: [0.05 + 0.1 * big, 0.09 + 0.14 * big], colour: FIRE[w.who] });
    }
    // (frost poured: whoever of this page's own stands in it is chilled and worn down; the stream of it, and where it lands)
    if (w.frost >= 0) {
      // (a wall between the staff and where it would land: it lands on the wall, and chills nobody)
      const stop = walls.cross(w.tip, lead.set(w.cold.x, w.cold.y + 0.3, w.cold.z)), shut = Boolean(stop);
      if (shut) cut.copy(stop.point);
      for (const o of both) if (!shut && o !== w && !o.remote && !o.dead && o.ward < 0 && Math.hypot(o.feet.x - w.cold.x, o.feet.z - w.cold.z) < Fr.wide && o.feet.y - world.ground(o.feet.x, o.feet.z) < Fr.high) { o.chilled = Fr.chill; hurt(o, Fr.damage * dt, true, w, 'frost'); if (w === you && !o.dead) { biting = true; game.hitMark = 0.7; } }
      if (!shut) world.mark(w.cold.x, w.cold.z, Fr.wide, 1, 0.9 * dt);
      // (cold streams from the staff to the place in lines that show against anything, with ice in it, and rolls out where it lands)
      if (shut) lead.copy(cut); else lead.set(w.cold.x, w.cold.y + 0.3, w.cold.z);
      lead.sub(w.tip);
      const run = lead.length(), n = 200 * dt; lead.normalize();
      for (let q = Math.floor(n) + (R() < n % 1 ? 1 : 0); q > 0; q--) {
        const sp = 16 + 6 * R(), wide = sp * 0.055, pick = R(), life = Math.min(1.1, run / sp), vx = lead.x * sp + rnd(wide), vy = lead.y * sp + rnd(wide), vz = lead.z * sp + rnd(wide);
        if (pick < 0.36) fx.spawn({ kind: 1, x: w.tip.x, y: w.tip.y, z: w.tip.z, vx, vy, vz, life, size: [0.03, 0.06], colour: R() < 0.5 ? [0.3, 0.72, 1] : [0.75, 0.95, 1] });
        else if (pick < 0.6) fx.spawn({ kind: 3, x: w.tip.x, y: w.tip.y, z: w.tip.z, vx: vx * 0.95, vy: vy * 0.95, vz: vz * 0.95, life, size: [0.05, 0.11], colour: [0.85, 0.97, 1], drag: 0.1 });
        else if (pick < 0.8) fx.spawn({ kind: 6, x: w.tip.x, y: w.tip.y, z: w.tip.z, vx, vy, vz, life, size: [0.12, 0.75], colour: [0.25, 0.65, 1], alpha: 0.2 });
        else fx.spawn({ kind: 2, x: w.tip.x, y: w.tip.y, z: w.tip.z, vx, vy, vz, life: Math.min(0.9, run / sp), size: [0.07, 0.8], colour: [0.42, 0.66, 1], alpha: 0.3, drag: 0.2 });
      }
      const m = 26 * dt;
      for (let q = Math.floor(m) + (R() < m % 1 ? 1 : 0); q > 0; q--) { const a = R() * 6.283, r = (shut ? 0.5 : Fr.wide) * Math.sqrt(R()), cx = shut ? cut.x : w.cold.x, cy = shut ? cut.y - 0.3 : w.cold.y, cz = shut ? cut.z : w.cold.z; fx.spawn({ kind: 2, x: cx + Math.cos(a) * r, y: cy + 0.3, z: cz + Math.sin(a) * r, vx: Math.cos(a) * 1.2, vy: 0.3 + 0.4 * R(), vz: Math.sin(a) * 1.2, life: 0.9 + 0.6 * R(), size: [0.5, 1.7], colour: [0.82, 0.93, 1], alpha: 0.32, drag: 1 }); }
      light(w.cold.x, w.cold.y + 0.8, w.cold.z, Fr.wide * 2.2, [0.5, 1.2, 2.2], 0.6);
    }
  }
  /** A gust takes him: where he left, a ring of runes and the grass's leaves thrown up. */
  function gustFrom(w) {
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; fx.spawn({ kind: 7, x: w.feet.x + Math.cos(a) * 0.7, y: w.feet.y + 0.25, z: w.feet.z + Math.sin(a) * 0.7, vx: Math.cos(a) * 1.5, vy: 0.8, vz: Math.sin(a) * 1.5, life: 0.5, size: [0.2, 0.3], colour: GUST[w.who] }); }
    for (let i = 0; i < 14; i++) fx.spawn({ kind: 4, x: w.feet.x + rnd(0.5), y: w.feet.y + 0.2, z: w.feet.z + rnd(0.5), vx: -w.dashWay[0] * 3 + rnd(2), vy: 2 + 2 * R(), vz: -w.dashWay[1] * 3 + rnd(2), life: 0.9 + 0.6 * R(), size: [0.07, 0.07], colour: [0.36, 0.7, 0.24], grav: -6, drag: 1, spin: rnd(8) });
    sound?.cue('windThrow', { charge: 0 });
  }
  /** What a wizard of this page's own does with what is asked of him. */
  function decide(w, dt, want, B, fight, Fr) {
    for (const k of Object.keys(w.wait)) w.wait[k] = Math.max(0, w.wait[k] - dt);
    w.chilled = Math.max(0, w.chilled - dt); w.rode += dt;
    if (w.launched > 0) { w.launched = Math.max(0, w.launched - dt); if (w.grounded && w.launched < 1.05) w.launched = 0; }
    // Vermilion quiet clip refresh after a brief pause in firing (just like sandbox vermilion.js)
    if (w.kit.primary === 'vermilion' && w.clip < PVP_SPELLS.vermilion.clip && w.wait.bolt <= 0) {
      w.clipRest = Math.max(0, w.clipRest - dt);
      if (w.clipRest <= 0) w.clip = PVP_SPELLS.vermilion.clip;
    }
    // (a dash spent comes back after a while, one at a time)
    if (w.dashes < Rl.dash.charges && w.wait.dash <= 0) { w.dashes++; if (w.dashes < Rl.dash.charges) w.wait.dash = Rl.dash.every; }
    // Universal Defense: Aegis Ward (Right click, 0.75 s barrier, timely 0.22 s parry sends projectiles back at 1.5×)
    if (w.ward >= 0) { w.ward += dt; if (!want.ward || w.ward > Rl.ward.lasts || !fight) { w.ward = -1; w.wait.ward = w.parried ? Rl.ward.again : Rl.ward.every; } }
    else if (fight && want.ward && w.wait.ward <= 0 && w.gather < 0) { w.ward = 0; w.parried = false; }

    // Utility: Stone Wall or Wind Gust (Wind can cast cleanly without getting blocked by primary charge)
    if (fight && want.wall && w.wait.wall <= 0 && w.ward < 0 && w.gather < 0 && w.frost < 0 && (w.kit.utility === 'wind' || (w.hold < 0 && w.dash <= 0))) {
      if (w.kit.utility === 'wind') castWind(w, V().subVectors(want.at, w.chest));
      else raiseWall(w, want.on);
      want.wall = false;
      if (w === you) buf.wall = 0;
    }
    // Heavy: Explosion (0.9 s dome), Zeus's Spear (0.38 s throw -> flying 3D spear -> sky bolt), or Cleave (0.38 s terrain-hugging slash)
    if (w.kit.heavy === 'spear') {
      const Sp = PVP_SPELLS.spear;
      if (w.gather >= 0) {
        if (!fight || w.dash > 0) { w.gather = -1; w.wait.blast = Sp.broken * 0.5; }
        else { w.gather += dt / Sp.windup; if (w.gather >= 1) throwSpear(w, w.circle); }
      } else if (fight && want.blast && w.wait.blast <= 0 && w.ward < 0 && w.frost < 0) {
        w.gather = 0; w.hold = -1; reachTo(w, want.on, Sp.reach, w.circle);
        sound?.cue('smite', { what: 'begin', p: w.tip });
        want.blast = false; if (w === you) buf.blast = 0;
      }
    } else if (w.kit.heavy === 'cleave') {
      if (fight && want.blast && w.wait.blast <= 0 && w.ward < 0 && w.frost < 0 && w.gather < 0) {
        startCleave(w, w.chest, V().subVectors(want.at, w.chest));
        want.blast = false; if (w === you) buf.blast = 0;
      }
    } else {
      if (w.gather >= 0) {
        if (!fight || w.dash > 0) { w.gather = -1; w.wait.blast = B.dropped; }
        else { w.gather += dt / B.gather; if (w.gather >= 1) goOff(w); }
      } else if (fight && want.blast && w.wait.blast <= 0 && w.ward < 0 && w.frost < 0) {
        w.gather = 0; w.circle.copy(want.on);
        const dx = w.circle.x - w.feet.x, dz = w.circle.z - w.feet.z, d = Math.hypot(dx, dz);
        if (d > B.reach) { w.circle.x = w.feet.x + dx / d * B.reach; w.circle.z = w.feet.z + dz / d * B.reach; }
        w.circle.y = world.ground(w.circle.x, w.circle.z);
        want.blast = false; if (w === you) buf.blast = 0;
      }
    }
    // Primary: Fire+Lightning, Vermilion rapid 3D homing barrage, or Constellation floating magic circles (NEVER fizzles on tap!)
    if (w.kit.primary === 'vermilion') {
      if (fight && want.bolt && w.wait.bolt <= 0 && w.ward < 0 && w.frost < 0 && w.gather < 0) fireVermilion(w);
    } else if (w.kit.primary === 'constellation') {
      const C = PVP_SPELLS.constellation;
      if (w.hold >= 0) {
        if (!fight || w.ward >= 0 || w.gather >= 0) w.hold = -1;
        else if (want.bolt && w.hold < C.fullHold + 0.35) w.hold += dt;
        else fireConstellation(w);
      } else if (fight && want.bolt && w.wait.bolt <= 0 && w.gather < 0 && w.ward < 0 && w.frost < 0) { w.hold = 0; sound?.cue('constellation', { what: 'begin' }); }
    } else {
      if (w.hold >= 0) {
        if (!fight || w.ward >= 0 || w.gather >= 0 && !B.free) w.hold = -1;
        else if (want.bolt) w.hold += dt;
        // (let go at once, where there is lightning: that; let go later: fire, as big as it has grown)
        else if (Rl.spark.on && w.hold < Rl.fire.free) strike(w);
        else throwFire(w);
      } else if (fight && want.bolt && w.wait.bolt <= 0 && (w.gather < 0 || B.free) && w.ward < 0 && w.frost < 0) w.hold = 0;
    }
    // Control: Frost stream (hold), Earth Pillars (buffered tap/hold), or Singularity black hole (buffered tap/hold)
    if (w.kit.control === 'earth') {
      if (fight && (want.control || want.frost) && w.wait.frost <= 0 && w.ward < 0 && w.gather < 0 && w.dash <= 0) {
        castEarth(w, want.on);
        want.control = false; if (w === you) buf.control = 0;
      }
    } else if (w.kit.control === 'singularity') {
      if (fight && (want.control || want.frost) && w.wait.frost <= 0 && w.ward < 0 && w.gather < 0 && w.dash <= 0) {
        castSingularity(w, want.on);
        want.control = false; if (w === you) buf.control = 0;
      }
    } else {
      if (w.frost >= 0) {
        if (!fight || !want.frost || w.frost > Fr.lasts || w.ward >= 0 || w.gather >= 0 || w.dash > 0) { w.wait.frost = Fr.every * Math.max(0.35, w.frost / Fr.lasts); w.frost = -1; }
        else {
          w.frost += dt;
          reachTo(w, want.on, Fr.reach, to);
          const far = to.sub(w.cold).setY(0).length(), most = Fr.sweep * dt;
          w.cold.addScaledVector(to, far > most ? most / far : 1); w.cold.y = world.ground(w.cold.x, w.cold.z);
        }
      } else if (fight && want.frost && w.wait.frost <= 0 && w.ward < 0 && w.gather < 0 && w.hold < 0 && w.dash <= 0) { w.frost = 0; reachTo(w, want.on, Fr.reach, w.cold); }
    }
    // the dash
    if (fight && want.dash && w.dashes > 0 && w.dash <= 0) {
      const [x, z] = want.way, l = Math.hypot(x, z);
      // (the way he is pushing; with a jump asked for as well it goes up: steeply if he is pushing some way, straight up if not)
      if (want.up) { w.dashUp = l > 0.1 ? 0.87 : 1; w.dashWay = l > 0.1 ? [x / l * 0.5, z / l * 0.5] : [0, 0]; w.dashFar = Rl.dash.up; }
      else { w.dashUp = 0; w.dashWay = l > 0.1 ? [x / l, z / l] : [Math.sin(w.yaw), Math.cos(w.yaw)]; w.dashFar = Rl.dash.far; }
      w.from.copy(w.feet); w.rode = 0;
      w.dash = Rl.dash.takes; w.dashes--; if (w.wait.dash <= 0) w.wait.dash = Rl.dash.every;
      w.shove.set(0, 0, 0); // Dash cleanly overrides knockback momentum
      gustFrom(w);
      if (net && w === you) net.send({ k: 'd', way: w.dashWay, up: w.dashUp, far: w.dashFar });
      want.dash = false; if (w === you) buf.dash = 0;
    }
    if (w !== you) { want.dash = false; want.blast = false; want.wall = false; want.control = false; }
  }
  /** A place on the ground no further from him than he can reach, toward where he means (into `out`). */
  function reachTo(w, p, reach, out) {
    const dx = p.x - w.feet.x, dz = p.z - w.feet.z, d = Math.hypot(dx, dz) || 1, k = Math.min(1, reach / d);
    out.set(w.feet.x + dx * k, 0, w.feet.z + dz * k); out.y = world.ground(out.x, out.z);
    return out;
  }
  /** How much of his pace he has: less while a spell holds him, and less while he is chilled. */
  const paceOf = (w) => (w.gather >= 0 ? (w.kit.heavy === 'spear' ? PVP_SPELLS.spear.slow : Rl.blast.slow) : w.ward >= 0 ? Rl.ward.slow : w.frost >= 0 ? Rl.frost.pouring : 1) * (w.chilled > 0 ? Rl.frost.slow : 1);
  function within(p) {
    const dx = p.x - middle.x, dz = p.z - middle.z, d = Math.hypot(dx, dz);
    if (d > Rl.arena.r) { p.x = middle.x + dx / d * Rl.arena.r; p.z = middle.z + dz / d * Rl.arena.r; }
  }

  // --- the other wizard's mind ---
  const mind = { asleep, calm, met: null, metFor: 0, side: 1, sideFor: 0, holdFor: -1, wall: 5 + 5 * R(), frost: 3 + 3 * R(), frostFor: 0, bolt: 1.4, blast: 5 + 3 * R(), wardFor: 0, plans: new Map() };
  // (the less skilled he is, the longer he leaves between his greater spells)
  const to = V(), lead = V(), cut = V(), slack = lerp(1.9, 1, skill);
  function think(dt) {
    const w = foe, o = you, want = w.wants;
    want.up = false;
    // (asleep: for trying your own spells on him as he stands)
    if (game.phase !== 'fight' || w.dead || mind.asleep) { want.ward = want.blast = want.bolt = want.frost = want.wall = false; mind.holdFor = -1; return [0, 0]; }
    const dx = o.feet.x - w.feet.x, dz = o.feet.z - w.feet.z, d = Math.hypot(dx, dz) || 1, tx = dx / d, tz = dz / d;
    w.yaw = Math.atan2(dx, dz);
    // he goes round you, now one way and now the other, and keeps his distance
    mind.sideFor -= dt;
    if (mind.sideFor <= 0) { mind.side = R() < 0.5 ? -1 : 1; mind.sideFor = 0.6 + 1.2 * R(); }
    let gx = -tz * mind.side + tx * (d > 15 ? 0.9 : d < 8.5 ? -0.9 : 0), gz = tx * mind.side + tz * (d > 15 ? 0.9 : d < 8.5 ? -0.9 : 0);
    // (calm: he goes about as he would and walks out of what you put down, and does nothing else: for trying things on him)
    const calm = mind.calm;
    if (calm) { want.ward = want.blast = want.bolt = want.frost = want.wall = false; mind.holdFor = -1; mind.wardFor = 0; w.hold = -1; }
    // (a wall between you: he keeps on round it the way he was going, and throws nothing at it)
    const shut = Boolean(walls.cross(w.chest, o.chest));
    if (shut) mind.sideFor = Math.max(mind.sideFor, 0.4);
    // (out of your circle, by the shortest way; and at once, if he has seen it in time)
    if (o.gather >= 0) {
      const cx = w.feet.x - o.circle.x, cz = w.feet.z - o.circle.z, cd = Math.hypot(cx, cz) || 1;
      if (cd < Rl.blast.radius + 1) { gx = cx / cd; gz = cz / cd; if (!calm && o.gather > lerp(0.75, 0.3, skill) && w.dashes > 0) { want.dash = true; want.way = [gx, gz]; want.up = cd < Rl.blast.radius - 2.2 && R() < 0.6; } }
    }
    // (dodge enemy hazards: Zeus's Spear, Earth Pillars, Singularity pull, Cleave telegraph)
    for (const h of hazards) {
      if (h.by === w || h.t < 0 || h.erupted) continue;
      if (h.kind === 'spear' || h.kind === 'spearFly' || h.kind === 'pillar' || h.kind === 'singularity') {
        const cx = w.feet.x - h.at.x, cz = w.feet.z - h.at.z, cd = Math.hypot(cx, cz) || 1;
        if (cd < h.r + 1.2) {
          gx = cx / cd; gz = cz / cd;
          const dur = h.kind === 'spearFly' ? h.fly : h.fuse;
          if (!calm && h.t > dur * 0.4 && w.dashes > 0) { want.dash = true; want.way = [gx, gz]; }
        }
      } else if (h.kind === 'cleave') {
        const px = -h.dir.z, pz = h.dir.x;
        const relx = w.feet.x - h.at.x, relz = w.feet.z - h.at.z;
        const along = relx * h.dir.x + relz * h.dir.z, side = relx * px + relz * pz;
        if (along > 0 && along < h.reach && Math.abs(side) < 2.2) {
          const sgn = side >= 0 ? 1 : -1;
          gx = px * sgn; gz = pz * sgn;
          if (!calm && h.t > h.fuse * 0.45 && w.dashes > 0) { want.dash = true; want.way = [gx, gz]; want.up = R() < 0.5; }
        }
      }
    }
    // (and out of your frost)
    if (o.frost >= 0) { const cx = w.feet.x - o.cold.x, cz = w.feet.z - o.cold.z, cd = Math.hypot(cx, cz) || 1; if (cd < Rl.frost.wide + 1) { gx = cx / cd; gz = cz / cd; } }
    if (calm) return [gx, gz];
    // what is flying at him: once for each, he makes up his mind what to do about it
    for (const b of bolts) {
      if (b.by === w) continue;
      to.subVectors(w.chest, b.p);
      const along = to.dot(b.v) / b.v.lengthSq();
      if (along < 0 || along > 0.5) continue;
      const miss = to.addScaledVector(b.v, -along).length();
      if (miss > 0.6 + lerp(Rl.fire.wide[0], Rl.fire.wide[1], b.big) * 0.8) continue;
      if (!mind.plans.has(b)) { const r = R(); mind.plans.set(b, r < 0.45 * skill ? 'dash' : r < 0.88 * skill ? 'ward' : 'take'); }
      const plan = mind.plans.get(b);
      if (plan === 'dash' && along < 0.3 && w.dashes > 0 && w.gather < 0) { want.dash = true; want.way = [-tz * mind.side, tx * mind.side]; }
      else if (plan === 'ward' && along < 0.12 + 0.16 * (1 - skill) && w.wait.ward <= 0 && w.gather < 0) mind.wardFor = 0.35;
      else if (plan === 'ward' && w.kit.utility === 'wind' && along < 0.24 && w.wait.wall <= 0 && w.gather < 0) { want.at.copy(o.chest); want.wall = true; }
    }
    for (const b of mind.plans.keys()) if (!bolts.includes(b)) mind.plans.delete(b);
    mind.wardFor -= dt; want.ward = mind.wardFor > 0;
    // he throws at where you will be, as well as he can judge it
    mind.bolt -= dt;
    // Utility: Stone Wall or Wind Gust
    mind.wall -= dt * (o.hold > Rl.fire.free + 0.3 || (w.kit.utility === 'wind' && d < PVP_SPELLS.wind.reach - 3) ? 4 : 1);
    if (mind.wall <= 0 && w.wait.wall <= 0 && !shut && w.hold < 0 && w.gather < 0 && w.frost < 0 && w.ward < 0 && (w.kit.utility === 'wind' ? d < PVP_SPELLS.wind.reach - 1 : d > 6)) {
      want.on.set(w.feet.x + tx * 3.4, 0, w.feet.z + tz * 3.4); want.at.copy(o.chest); want.wall = true; mind.wall = (w.kit.utility === 'wind' ? 6 + 4 * R() : 8 + 7 * R()) * slack;
    }
    // Primary: Fire+Lightning, Vermilion rapid barrage, or Constellation charge
    if (w.kit.primary === 'vermilion') {
      want.at.copy(o.chest);
      want.bolt = !shut && w.wait.bolt <= 0 && w.ward < 0 && w.gather < 0 && w.frost < 0 && mind.bolt <= 0;
      if (want.bolt) mind.bolt = lerp(0.55, 0.24, skill);
    } else if (w.kit.primary === 'constellation') {
      if (mind.holdFor < 0 && mind.bolt <= 0 && !shut && w.wait.bolt <= 0 && w.ward < 0 && w.gather < 0 && w.frost < 0) mind.holdFor = 0.45 + 0.6 * R();
      if (mind.holdFor >= 0) {
        lead.copy(o.chest).addScaledVector(o.vel, (d / PVP_SPELLS.constellation.speed) * (0.4 + 0.5 * skill));
        want.at.copy(lead);
        want.bolt = w.hold < mind.holdFor;
        if (!want.bolt || w.hold < 0 && w.wait.bolt > 0) { mind.holdFor = -1; mind.bolt = lerp(2.8, 1.3, skill) * (0.7 + 0.5 * R()); }
      } else want.bolt = false;
    } else {
      if (mind.holdFor < 0 && mind.bolt <= 0 && !shut && w.wait.bolt <= 0 && w.ward < 0 && w.gather < 0 && w.frost < 0) mind.holdFor = R() < 0.35 + 0.2 * skill ? Rl.fire.free + R() * Rl.fire.full : 0.05;
      if (mind.holdFor >= 0) {
        const big = bigness(Math.max(0, w.hold)), flight = d / lerp(Rl.fire.speed[0], Rl.fire.speed[1], big), off = (1.5 - 1.0 * skill) * d / 12;
        lead.copy(o.feet).addScaledVector(o.vel, flight * (0.45 + 0.55 * skill));
        want.at.set(lead.x + rnd(off), world.ground(lead.x, lead.z) + 0.1, lead.z + rnd(off));
        if (Rl.spark.on && mind.holdFor < Rl.fire.free) want.at.set(o.chest.x + rnd(off * 0.6), o.chest.y + rnd(off * 0.4), o.chest.z + rnd(off * 0.6));
        want.bolt = w.hold < mind.holdFor || shut && w.hold >= Rl.fire.free;
        if (!want.bolt || w.hold < 0 && w.wait.bolt > 0) { mind.holdFor = -1; mind.bolt = lerp(2.8, 1.0, skill) * (0.7 + 0.6 * R()); }
      } else want.bolt = false;
    }
    // Heavy: Explosion, Zeus's Spear, or Cleave
    mind.blast -= dt;
    if (w.gather < 0) want.blast = false;
    if (mind.blast <= 0 && !want.wall && w.wait.blast <= 0 && w.gather < 0 && w.ward < 0 && w.frost < 0 && d < (w.kit.heavy === 'cleave' ? 20 : 25)) {
      want.on.set(o.feet.x + o.vel.x * 0.55 * skill, 0, o.feet.z + o.vel.z * 0.55 * skill); want.at.copy(o.chest); want.blast = true; mind.blast = (6.5 + 4.5 * R()) * slack;
    }
    // Control: Frost, Earth Pillars, or Singularity
    mind.frost -= dt;
    if (w.kit.control === 'earth' || w.kit.control === 'singularity') {
      want.frost = false;
      if (mind.frost <= 0 && w.wait.frost <= 0 && d < (w.kit.control === 'earth' ? 16 : 20) && w.gather < 0 && w.hold < 0 && w.ward < 0 && mind.holdFor < 0) {
        want.on.set(o.feet.x + o.vel.x * 0.4 * skill, 0, o.feet.z + o.vel.z * 0.4 * skill); want.frost = true; mind.frost = (6 + 4.5 * R()) * slack;
      }
    } else if (w.frost >= 0) { want.on.set(o.feet.x + o.vel.x * 0.3 * skill, 0, o.feet.z + o.vel.z * 0.3 * skill); want.frost = w.frost < mind.frostFor; }
    else {
      want.frost = false;
      if (mind.frost <= 0 && w.wait.frost <= 0 && d < Rl.frost.reach - 1.5 && w.gather < 0 && w.hold < 0 && w.ward < 0 && mind.holdFor < 0) { want.on.set(o.feet.x, 0, o.feet.z); want.frost = true; mind.frostFor = 0.9 + 1.2 * R(); mind.frost = (5 + 5 * R()) * slack; }
    }
    // (up against a wall: along it to its nearer end, and a little off it)
    mind.metFor -= dt;
    if (mind.metFor > 0 && mind.met?.solid) {
      const m = mind.met, lx = (w.feet.x - m.x) * m.cos - (w.feet.z - m.z) * m.sin, lz = (w.feet.x - m.x) * m.sin + (w.feet.z - m.z) * m.cos, end = lx < 0 ? -1 : 1, off = lz < 0 ? -0.35 : 0.35;
      gx = m.cos * end + m.sin * off; gz = -m.sin * end + m.cos * off;
    }
    return [gx, gz];
  }
  /** How fast a dash carries him, at this moment of it: fastest as it takes him, easing as it sets him down. */
  const gust = (w) => (w.dashFar / Rl.dash.takes) * 3 * (w.dash / Rl.dash.takes) ** 2;
  function moveFoe(dt, go) {
    const w = foe, l = Math.hypot(go[0], go[1]) || 1, slow = paceOf(w);
    const top = (game.phase === 'fight' && !w.dead ? 4.2 : 0) * slow, k = 1 - Math.exp(-dt * 11);
    w.vel.x += (go[0] / l * top - w.vel.x) * k; w.vel.z += (go[1] / l * top - w.vel.z) * k;
    w.feet.x += w.vel.x * dt; w.feet.z += w.vel.z * dt;
    if (w.dash > 0) { const sp = gust(w); w.feet.x += w.dashWay[0] * sp * dt; w.feet.z += w.dashWay[1] * sp * dt; w.lift += w.dashUp * sp * dt; w.vy = 0; }
    // (off the ground he falls as you do)
    else if (w.lift > 0 || w.vy > 0) { w.vy -= (w.vy > 0 ? Rl.move.gravity : Rl.move.fall) * dt; w.lift += w.vy * dt; if (w.lift <= 0) { w.lift = 0; w.vy = 0; } }
    w.grounded = w.lift <= 0;
    for (const c of world.colliders) {
      if (c.tree?.down) continue;
      const dx = w.feet.x - c.x, dz = w.feet.z - c.z, d = Math.hypot(dx, dz), min = c.r + 0.32;
      if (d < min && d > 1e-4) { w.feet.x = c.x + dx / d * min; w.feet.z = c.z + dz / d * min; }
    }
    // (walked into a wall: he remembers it for a moment, and goes round its nearer end)
    const met = walls.push(w.feet); if (met && !w.remote) { mind.met = met; mind.metFor = 0.5; }
    within(w.feet);
    w.feet.y = world.ground(w.feet.x, w.feet.z) + w.lift;
  }

  // --- you ---
  // Input latches & 0.18 s buffers so quick taps (E for Earth/Singularity, F for Wind/Wall, Q for Heavy, Shift for Dash) are NEVER eaten!
  const held = { bolt: false, ward: false, blast: false, frost: false, wall: false, tap: false }, dir = V(), eye = V();
  const buf = { blast: 0, wall: 0, control: 0, dash: 0 };
  const BUF = 0.18;
  if (dom) {
    dom.addEventListener('mousedown', (e) => { if (game.deaf || document.pointerLockElement !== dom) return; if (e.button === 0) { held.bolt = true; held.tap = true; } if (e.button === 2) held.ward = true; if (e.button === 1) { held.blast = true; buf.blast = BUF; e.preventDefault(); } });
    // (the wheel, pressed, gathers an explosion as Q does: for a hand that would sooner stay on the keys that move it)
    addEventListener('mouseup', (e) => { if (e.button === 0) held.bolt = false; if (e.button === 2) held.ward = false; });
    dom.addEventListener('auxclick', (e) => e.preventDefault());
    dom.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('keydown', (e) => { if (e.repeat || game.deaf) return; if (binds.matches('drop', e.code)) { held.blast = true; buf.blast = BUF; } if (binds.matches('wall', e.code)) { held.wall = true; buf.wall = BUF; } if (binds.matches('allyAttack', e.code)) { held.frost = true; buf.control = BUF; } if (binds.matches('time', e.code) && dev && !net) { if (mind.asleep) mind.asleep = false; else if (mind.calm) { mind.calm = false; mind.asleep = true; } else mind.calm = true; } if (binds.matches('dash', e.code)) { you.wants.dash = true; buf.dash = BUF; } });
    addEventListener('keyup', (e) => { if (binds.matches('allyAttack', e.code)) held.frost = false; });
    addEventListener('blur', () => { held.bolt = held.ward = held.blast = held.frost = held.wall = false; buf.blast = buf.wall = buf.control = buf.dash = 0; });
  }
  let moved = [0, 0], upHeld = false, stepsSeen = 0, pad = null;
  function aimYou(dt = 0) {
    const w = you, want = w.wants;
    camera.getWorldDirection(dir);
    // (what the middle of the view is on: the ground, a tree, or him)
    const hit = world.aim(camera.position, dir, 90);
    let far = hit.dist;
    eye.copy(camera.position).addScaledVector(dir, 90);
    const f = foe.feet;
    let foeNear = Infinity, foeDist = 90;
    if (!foe.dead) {
      foeNear = near(camera.position, eye, V(f.x, f.y + Rl.body.low, f.z), V(f.x, f.y + Rl.body.high, f.z));
      foeDist = c1.distanceTo(camera.position);
      if (foeNear < Rl.body.r) far = Math.min(far, foeDist);
    }
    // (or a wall)
    const stop = walls.cross(camera.position, eye);
    if (stop) far = Math.min(far, stop.t * 90);
    // Smart aim for non-gravity projectiles (Vermilion/Constellation/Wind/Cleave): if crosshair passes near the rival (within 1.5 m)
    // and no wall is closer, aim cleanly at rival chest/distance instead of plunging into ground 50 m behind them!
    if (!foe.dead && foeNear < 1.5 && (!stop || stop.t * 90 > foeDist)) {
      want.at.copy(foeNear < 0.9 ? foe.chest : c1);
    } else if (hit.none) {
      want.at.copy(camera.position).addScaledVector(dir, Math.min(28, far));
    } else {
      want.at.copy(camera.position).addScaledVector(dir, far);
    }
    // Smart ground aim:
    // - Looking directly at the rival (within 1.8 m): land ground-targeted spells right beneath them.
    // - Leading slightly beside them (within 4.2 m) when the ray would overshoot onto a far hill: project onto ground at the rival's depth!
    if (!foe.dead && foeNear < 1.8 && (!stop || stop.t * 90 > foeDist)) {
      want.on.set(f.x, world.ground(f.x, f.z), f.z);
    } else if (!foe.dead && foeNear < 4.2 && (hit.none || hit.dist > foeDist + 3.5) && (!stop || stop.t * 90 > foeDist)) {
      const gx = camera.position.x + dir.x * foeDist, gz = camera.position.z + dir.z * foeDist;
      want.on.set(gx, world.ground(gx, gz), gz);
    } else if (hit.none) {
      const fx = camera.position.x + dir.x * 20, fz = camera.position.z + dir.z * 20;
      want.on.set(fx, world.ground(fx, fz), fz);
    } else {
      want.on.copy(hit.point);
    }
    // Tick input buffers (0.18 s) so taps during dash/shot transitions fire immediately instead of getting eaten
    if (dt > 0) {
      buf.blast = Math.max(0, buf.blast - dt);
      buf.wall = Math.max(0, buf.wall - dt);
      buf.control = Math.max(0, buf.control - dt);
      buf.dash = Math.max(0, buf.dash - dt);
    }
    if (game.deaf) {
      held.bolt = held.ward = held.blast = held.frost = held.wall = held.tap = false;
      buf.blast = buf.wall = buf.control = buf.dash = 0;
      want.bolt = want.ward = want.frost = want.blast = want.wall = want.control = want.dash = want.up = false;
      want.way = [0, 0];
      w.aim.copy(dir);
      return;
    }
    want.bolt = held.bolt || held.tap || Boolean(pad?.fire); held.tap = false;
    want.ward = held.ward || Boolean(pad?.ward);
    want.frost = held.frost || Boolean(pad?.frost);
    want.up = upHeld;
    if (held.blast) { buf.blast = BUF; held.blast = false; }
    if (held.wall) { buf.wall = BUF; held.wall = false; }
    want.blast = buf.blast > 0;
    want.wall = buf.wall > 0;
    want.control = buf.control > 0;
    if (buf.dash > 0) want.dash = true;
    want.way = moved;
    w.aim.copy(dir);
  }

  // --- the round ---
  const keyLabel = (id, fb) => binds.label(id) || fb;
  let hud = null;
  // (numbered: said by the room and then by the direct link, an older one can come after a newer, and is let go)
  const sayKit = () => net.send({ k: 'K', kit: you.kit, n: ++net.kitSaid });
  function applyKit(next) {
    you.kit = sanitizeKit(next);
    you.nextKit = null;
    you.clip = PVP_SPELLS.vermilion.clip;
    hud?.setSpells(socketsFor(you.kit, Rl, keyLabel));
    if (net) sayKit();
  }
  function pickBotKit() {
    if (foe.remote) return;
    if (botMode === 'mirror') foe.kit = sanitizeKit(you.kit);
    else if (botMode === 'auto') {
      const id = PRESET_IDS[(game.round - 1 + Math.floor(R() * PRESET_IDS.length)) % PRESET_IDS.length];
      foe.kit = sanitizeKit(DUEL_PRESETS[id].kit);
    } else foe.kit = sanitizeKit(DUEL_PRESETS.classic.kit);
  }
  function stand() {
    bolts.length = 0; hazards.length = 0; walls.clear(); vfx.clear();
    if (you.nextKit) applyKit(you.nextKit);
    pickBotKit();
    for (const [i, w] of both.entries()) {
      // (two players: whoever made the room has the nearer end, and each page has its own player as `you`)
      const s = spots[net ? (i === 0 ? net.side : 1 - net.side) : i];
      Object.assign(w, { hp: Rl.health, dead: false, gather: -1, ward: -1, dash: 0, kick: 0, hold: -1, frost: -1, chilled: 0, dashes: Rl.dash.charges, dashUp: 0, rode: 9, parried: false, launched: 0, lift: 0, vy: 0, yaw: s.yaw, clip: PVP_SPELLS.vermilion.clip, clipRest: 0 });
      w.volley.length = 0; w.shove.set(0, 0, 0);
      for (const k of Object.keys(w.wait)) w.wait[k] = 0;
      w.vel.set(0, 0, 0); w.feet.set(s.x, world.ground(s.x, s.z), s.z);
    }
    buf.blast = buf.wall = buf.control = buf.dash = 0;
    walker.place(you.feet.x, you.feet.z, you.yaw); walker.pitch = 0.04; walker.hang = false; walker.vel.y = 0;
    // (the ground the round before burnt and froze is as it was: the next is not fought on its scars)
    { const r = (Rl.arena.r + 8) * 1.2; world.mark(middle.x, middle.z, r, 0, -4); world.mark(middle.x, middle.z, r, 1, -4); }
    if (net) net.last = null;
    mind.bolt = 1.2; mind.holdFor = -1; mind.wall = 5 + 5 * R(); mind.blast = 4 + 3 * R(); mind.frost = 3 + 3 * R(); mind.plans.clear();
  }
  /** The rules the duel is fought by from now: one of SETS. */
  function use(key) {
    const set = SETS[key] ? key : 'duel';
    for (const k of Object.keys(RULES)) Rl[k] = typeof RULES[k] === 'object' ? { ...RULES[k], ...(SETS[set][k] ?? {}) } : RULES[k];
    game.set = set; game.rules = SETS[set].name;
    walker.kit = Rl.move;
    hem();
  }
  use(set0);
  stand();

  // --- the other player ---
  // What this page's own wizard is, said many times a second: where, how he moves, and what he is doing with a spell.
  function say() {
    const w = you;
    net.send({ k: 's', n: ++stateN, r: game.round, p: [r2(w.feet.x), r2(w.feet.y), r2(w.feet.z)], v: [r2(w.vel.x), r2(w.vel.z)], yaw: r2(w.yaw), g: w.grounded ? 1 : 0, hold: r2(w.hold), gather: r2(w.gather), on: [r2(w.circle.x), r2(w.circle.z)], ward: r2(w.ward), frost: w.frost >= 0 ? 1 : 0, cold: [r2(w.cold.x), r2(w.cold.z)], chill: r2(w.chilled), hp: r2(w.hp) }, false);
  }
  /** The other player's wizard, shown as he was last said to be: moved on a little by how he was going, and eased to. */
  function show(dt) {
    const w = foe, m = net.last;
    if (!m || m.r !== game.round) return;
    const age = Math.min(0.16, (clock - m.at)), tx = m.p[0] + m.v[0] * age, tz = m.p[2] + m.v[1] * age, far = Math.hypot(tx - w.feet.x, tz - w.feet.z);
    const k = far > 6 ? 1 : 1 - Math.exp(-dt * 18);
    w.feet.x += (tx - w.feet.x) * k; w.feet.z += (tz - w.feet.z) * k; w.feet.y += (m.p[1] - w.feet.y) * (far > 6 ? 1 : 1 - Math.exp(-dt * 24));
    w.vel.set(m.v[0], 0, m.v[1]);
    let turn = m.yaw - w.yaw; turn -= Math.round(turn / (Math.PI * 2)) * Math.PI * 2; w.yaw += turn * (1 - Math.exp(-dt * 20));
    w.grounded = m.g === 1;
    w.hold = m.hold >= 0 ? m.hold + age : -1; w.ward = m.ward >= 0 ? m.ward + age : -1; w.chilled = m.chill;
    // (his explosion / spear windup: gathered where he said, until he says it has gone off, or it is plain that it will not)
    const gDur = w.kit.heavy === 'spear' ? PVP_SPELLS.spear.windup : Rl.blast.gather;
    if (m.gather >= 0 && !net.blown) { w.gather = Math.min(0.999, m.gather + age / gDur); w.circle.set(m.on[0], world.ground(m.on[0], m.on[1]), m.on[1]); } else w.gather = -1;
    if (m.frost) { const cy = world.ground(m.cold[0], m.cold[1]); if (w.frost < 0) w.cold.set(m.cold[0], cy, m.cold[1]); else { const kc = 1 - Math.exp(-dt * 16); w.cold.x += (m.cold[0] - w.cold.x) * kc; w.cold.z += (m.cold[1] - w.cold.z) * kc; w.cold.y = cy; } w.frost = Math.max(0, w.frost) + dt; } else w.frost = -1;
    if (!w.dead && game.phase === 'fight') w.hp = Math.min(w.hp, m.hp);
  }
  /** Something the other player's page has said. */
  function told(m) {
    if (!net || !m) return;
    // (how he is: the newest only, for these may come out of their order, or not at all)
    if (m.k === 's') { if (net.last && m.r === net.last.r && m.n <= net.last.n) return; m.at = clock; if (m.gather < 0) net.blown = false; net.last = m; return; }
    const w = foe;
    // (what he carries, chat, and post-match rematch handshake: said before/after a round as well as during it, so always heard)
    if (m.k === 'K') { if (m.n !== undefined) { if (m.n <= net.kitHeard) return; net.kitHeard = m.n; } w.kit = sanitizeKit(m.kit); return; }
    if (m.k === 'M') { if (typeof m.text === 'string') chatCb?.(game.rival ?? 'Rival', m.text); return; }
    if (m.k === 'R') {
      if (m.go) {
        rematch.starting = true;
        api.again(game.set, m.at ?? net.now() + 1600);
        rematchCb?.({ you: true, foe: true, started: true });
      } else {
        rematch.foe = true;
        if (net.side === 0 && rematch.you && !rematch.starting) {
          rematch.starting = true;
          const at = net.now() + 1600;
          net.send({ k: 'R', go: 1, at }, true);
          api.again(game.set, at);
          rematchCb?.({ you: true, foe: true, started: true });
        } else rematchCb?.({ you: rematch.you, foe: rematch.foe, started: false });
      }
      return;
    }
    // (said before this match was begun again, or in a round that is over here: nothing now)
    if (game.phase === 'ready' && net.now() < net.fightAt - 150) return;
    if (m.r !== undefined && m.r !== game.round) return;
    if (m.k === 'z') {
      // his lightning: seen from his staff to where he says it went; if he says it struck you, it did
      end3.set(...m.to); if (m.on && !you.dead) end3.copy(you.chest);
      w.kick = 0.9; flare(w, w.tip, end3, Boolean(m.on));
      if (m.on) shock(you, w);
      else if (m.wall) { const wl = walls.find(m.wall); if (wl) batter(wl, end3, Rl.wall.spark, m.side ?? 1); }
    } else if (m.k === 'W') wallUp(w, m.id, m.x, m.z, m.yaw);
    else if (m.k === 'x') { const wl = walls.find(m.id); if (wl) walls.left(wl, m.hp, m.side ?? 1); }
    else if (m.k === 'f') {
      // his fire: flown here too, from where he threw it, and moved on by as long as the word of it took to come
      const b = { id: m.id, kind: 'fire', p: V(...m.p), v: V(...m.v), by: w, life: 0, back: false, big: m.big, emp: 1, to: V(...m.to), wide: lerp(Rl.fire.wide[0], Rl.fire.wide[1], m.big) };
      for (let late = clamp((net.now() - m.t) / 1000, 0, 0.2); late > 0; late -= 1 / 60) { const step = Math.min(late, 1 / 60); b.v.y -= Rl.fire.fall * step; b.p.addScaledVector(b.v, step); b.life += step; }
      bolts.push(b); w.kick = 0.6 + 0.9 * m.big;
      sparks(w.tip, [1, 0.6, 0.15], 14, 3, [0.03, 0.01]); sound?.cue('fireThrow', { charge: m.big });
    } else if (m.k === 'v') {
      const b = { id: m.id, kind: 'vermilion', p: V(...m.p), v: V(...m.v), by: w, life: 0, back: false, big: 0, lock: Boolean(m.lock ?? 1), to: you.feet.clone(), wide: 0.7 };
      bolts.push(b); w.kick = 0.45;
      sparks(w.tip, [1, 0.28, 0.22], 12, 4); sound?.cue('vermilion', { what: 'shot', p: w.tip });
    } else if (m.k === 'c') {
      for (const it of m.list ?? []) {
        const start = V(...it.p), vel = V(...it.v);
        bolts.push({ id: it.id, kind: 'star', p: start, v: vel, by: w, life: 0, back: false, big: 0, lock: Boolean(it.lock ?? 1), to: you.feet.clone(), wide: 0.7 });
        vfx.fireCircle(start, vel.clone().normalize(), true);
      }
      w.kick = 0.9; sound?.cue('constellation', { what: 'fire' });
    } else if (m.k === 'g') {
      castWind(w, V(...m.d), false);
    } else if (m.k === 'P') {
      net.blown = true; throwSpear(w, V(...m.at), false);
    } else if (m.k === 'C') {
      startCleave(w, V(...m.p), V(...m.d), false);
    } else if (m.k === 'E') {
      const E = PVP_SPELLS.earth, castId = ++w.earthCast;
      (m.pts ?? []).forEach(([px, pz], i) => hazards.push({ kind: 'pillar', by: w, at: V(px, world.ground(px, pz), pz), t: -i * E.gap, fuse: E.fuse, linger: E.linger, r: E.radius, erupted: false, seed: i * 1.9, castId, dealt: 0 }));
      w.kick = 1.2; sound?.cue('dragon', { what: 'rise', p: w.feet });
    } else if (m.k === 'O') {
      castSingularity(w, V(...m.at), false);
    } else if (m.k === 'B') { w.circle.set(...m.at); net.blown = true; goOff(w); }
    else if (m.k === 'd') { w.dashWay = m.way; w.dashUp = m.up; w.dashFar = m.far; w.dash = Rl.dash.takes; gustFrom(w); }
    else if (m.k === 'h') {
      // what a spell did to him, as his page judged it
      if (w.dead) return;
      if (m.q && (m.kind ?? 'frost') === 'frost') bitUntil = clock + 0.4;
      harm(w, m.a, Boolean(m.q), m.mine ? you : w, m.kind, m.hp, m.dead ? m.t : null, m.combo ?? null);
      if (m.q && m.mine) game.hitMark = 0.7;
    } else if (m.k === 'w') { tell('blocked'); hud.word('Warded', w.chest); }
    else if (m.k === 't') {
      // he turned your projectile back at you
      const i = bolts.findIndex((b) => b.id === m.id); if (i >= 0) bolts.splice(i, 1);
      bolts.push({ id: m.id, kind: m.kind ?? 'fire', p: V(...m.p), v: V(...m.v), by: w, life: 0, back: true, lock: true, big: m.big ?? 0, emp: 1, to: V(...m.to), wide: lerp(Rl.fire.wide[0], Rl.fire.wide[1], m.big ?? 0) });
      tell('turned'); sparks(w.chest, [0.7, 0.9, 1], 26, 7);
    }
  }

  // A page hidden while two play: the browser stops its frames, and with them this page's judging of what lands on
  // its own wizard, who could not be hurt while it was. While it is hidden the duel is moved on from here instead, a
  // few times a second (as often as the browser allows a hidden page), its wizard standing where he was left.
  let lastTick = performance.now(), tending = 0;
  const HIDDEN_STEP = 1 / 30, HIDDEN_MOST = 5;
  function tend() {
    clearInterval(tending); tending = 0;
    if (!net) return;
    tending = setInterval(() => {
      if (!net || !document.hidden) return;
      const gap = Math.min(HIDDEN_MOST, (performance.now() - lastTick) / 1000);
      if (gap < 0.2) return;
      for (let t = 0; t < gap; t += HIDDEN_STEP) api.update(HIDDEN_STEP);
    }, 250);
  }

  // --- what you are shown (duel-hud.js): the lives, what is ready, what was said, and what says a spell has landed ---
  hud = createDuelHud({ rules: Rl, camera, spells: socketsFor(you.kit, Rl, keyLabel) });
  binds.onChange(() => hud.setSpells(socketsFor(you.kit, Rl, keyLabel)));

  const low = V(), high = V(), was = V(), col = new THREE.Color();
  // What you are casting, as the meadow's sound wants it told (sound.js, `cast`): fire being held and how big it has
  // grown, frost being poured and where it lands. (`key` never changes: a change of it is heard as a spell being chosen.)
  const cast = { key: 'fire', holding: false, charge: 0, pour: null, target: null, spread: 0, water: false };
  // (and what the other is pouring, and from where: heard the same)
  const theirs = { pour: null, target: null, spread: 0, water: false, from: null };
  const api = {
    you, foe, bolts, hazards, game, mind, held, rules: Rl,
    get net() { return net; },
    /** Another player takes the other wizard. `link`: { side (0: made the room), send(message, certain), now() the
     *  room's clock in ms, fightAt: when by that clock the first round begins, rival: their name }. */
    online(link) {
      // (everything said is said of a round: what comes late, from one that is over, is let go)
      net = { ...link, send: (m, certain) => link.send(m.r === undefined ? { ...m, r: game.round } : m, certain), last: null, overAt: 0, blown: false, kitSaid: 0, kitHeard: 0 };
      tend();
      foe.remote = true; game.rival = link.rival ?? 'Rival';
      if (link.set) use(link.set);
      game.won.you = game.won.foe = 0; game.round = 1; game.phase = 'ready'; game.t = 0; boltN = 0; frostOwed = 0; resetMatch();
      stand();
      sayKit();
    },
    /** The match begins again from its first round, by these rules: at once against the game's own rival, or (two
     *  players) at `at` by the room's clock, the same for both. */
    again(set, at = null) {
      use(set);
      if (net) { net.fightAt = at ?? net.now() + 3000; net.overAt = 0; net.last = null; net.blown = false; frostOwed = 0; }
      game.won.you = game.won.foe = 0; game.round = 1; game.phase = 'ready'; game.t = 0; resetMatch();
      stand();
    },
    sets: SETS, use,
    get set() { return game.set; },
    get kit() { return { ...you.kit }; },
    setKit(next) {
      const clean = sanitizeKit(next);
      if (game.phase === 'fight' && net) { you.nextKit = clean; return; }
      applyKit(clean);
    },
    setBotMode(mode) { botMode = mode; if (game.phase !== 'fight') pickBotKit(); },
    /** The other player has gone: the other wizard is his own again. */
    offline() {
      if (!net) return;
      net = null; foe.remote = false; game.rival = null; tend();
      game.won.you = game.won.foe = 0; game.round = 1; game.phase = 'ready'; game.t = 0; resetMatch();
      stand();
    },
    told, walls,
    set onChat(fn) { chatCb = fn; },
    set onMatchEnd(fn) { matchEndCb = fn; }, get onMatchEnd() { return matchEndCb; },
    set onRematch(fn) { rematchCb = fn; },
    get summary() { return matchSummary(); },
    requestRematch() {
      if (game.phase !== 'done') return;
      if (!net) {
        api.again(game.set);
        rematchCb?.({ you: true, foe: true, started: true });
        return;
      }
      if (rematch.you || rematch.starting) return;
      rematch.you = true;
      if (net.side === 0 && rematch.foe) {
        rematch.starting = true;
        const at = net.now() + 1600;
        net.send({ k: 'R', go: 1, at }, true);
        api.again(game.set, at);
        rematchCb?.({ you: true, foe: true, started: true });
      } else {
        net.send({ k: 'R', go: 0 }, true);
        rematchCb?.({ you: rematch.you, foe: rematch.foe, started: false });
      }
    },
    sayChat(text) {
      if (net && typeof text === 'string' && text.trim()) net.send({ k: 'M', text: text.slice(0, 120) }, true);
    },
    /** How what calls a spell is shown: 'keys', or a pad's kind ('ps', 'xbox'). */
    set device(v) { hud.device = v; },
    /** Deaf to the keys: a menu is over the game, and what is typed is the menu's. */
    get deaf() { return Boolean(game.deaf); }, set deaf(v) { game.deaf = Boolean(v); if (game.deaf) api.forget(); },
    /** Whatever was pressed is forgotten: keys struck while a menu was up are not spells to cast when it goes. */
    forget() { held.bolt = held.ward = held.blast = held.frost = held.wall = held.tap = false; buf.blast = buf.wall = buf.control = buf.dash = 0; you.wants.dash = you.wants.blast = you.wants.wall = you.wants.control = false; },
    /** Held at the beginning of a round: for the title, where the two only stand. */
    get held() { return Boolean(game.held); }, set held(v) { game.held = Boolean(v); },
    get shake() { return game.shake; }, get white() { return game.white; }, cast, theirs,
    /** How much wider the eye is opened: by your own dash. */
    get fov() { return 9 * Math.sin(Math.PI * Math.min(1, you.dash / Rl.dash.takes)); },
    /** How closely the eye behind you keeps to you (a rate; 0: fixed to you). In a dash it is left behind, and comes after: that you are seen to go. */
    get follow() { return you.since > 0.7 ? 0 : lerp(6, 45, ramp(you.since, 0, 0.7)); },
    /** What the keys say, before it moves you: nothing while a round is not on, and less while a spell holds you. */
    shape(inp) {
      const on = game.phase === 'fight' && !you.dead, slow = paceOf(you);
      inp.sprint = false;
      if (!on) { inp.move.x = inp.move.y = 0; inp.jump = false; } else { inp.move.x *= slow; inp.move.y *= slow; if (slow < 1) inp.jump = false; }
      // (which way you mean to go, in the world: a dash goes that way)
      const sy = Math.sin(walker.yaw), cy = Math.cos(walker.yaw);
      moved = [inp.move.y * sy - inp.move.x * cy, inp.move.y * cy + inp.move.x * sy];
      upHeld = on && Boolean(inp.jumpHeld);
      // (a pad: what it holds down, and what it has just pressed)
      pad = on && !game.deaf ? inp.duel ?? null : null;
      if (pad) { if (pad.blast) { held.blast = true; buf.blast = BUF; } if (pad.wall) { held.wall = true; buf.wall = BUF; } if (pad.frost) buf.control = BUF; if (pad.dash) { you.wants.dash = true; buf.dash = BUF; } }
    },
    /** For whoever plays it without hands: holds a thing down, or lets it go; 'dash' is done at once. */
    press(what, down = true) {
      if (what === 'dash') { you.wants.dash = true; buf.dash = BUF; }
      else {
        held[what] = down;
        if (what === 'bolt' && down) held.tap = true;
        if (what === 'blast' && down) buf.blast = BUF;
        if (what === 'wall' && down) buf.wall = BUF;
        if (what === 'frost' && down) buf.control = BUF;
      }
    },
    update(dt) {
      lamps.length = 0; rings.length = 0; biting = false; clock += dt; lastTick = performance.now();
      // Pause offline Practise bot & round countdown while chatting (deaf) so solo players aren't attacked while typing
      const chatPaused = !net && Boolean(game.deaf);
      // the round (held at its beginning while the title is up: the two stand facing each other, and wait)
      if (!chatPaused) {
        game.t += dt;
        if (game.phase === 'fight') stats.time += dt;
      }
      if (game.held) { game.phase = 'ready'; game.t = 0; }
      const finishMatch = () => { game.phase = 'done'; game.t = 0; matchEndCb?.(matchSummary()); };
      if (net) {
        // (two players: it begins and ends by the room's clock, the same on both pages)
        const now = net.now(), next = net.overAt + 2800;
        if (game.phase === 'ready' && now >= net.fightAt) { game.phase = 'fight'; game.t = 0; }
        else if (game.phase === 'over' && now >= next) {
          if (Math.max(game.won.you, game.won.foe) >= Rl.rounds) finishMatch(); else { game.round++; game.phase = 'ready'; game.t = 0; net.fightAt = next + 1400; stand(); }
        } else if (game.phase === 'done' && !matchEndCb && now >= next + 4000) { game.won.you = game.won.foe = 0; game.round = 1; game.phase = 'ready'; game.t = 0; net.fightAt = next + 5400; resetMatch(); stand(); }
        biting = clock < bitUntil;
      } else
      if (game.phase === 'ready' && game.t > 1.4) { game.phase = 'fight'; game.t = 0; }
      else if (game.phase === 'over' && game.t > 2.8) {
        if (Math.max(game.won.you, game.won.foe) >= Rl.rounds) finishMatch(); else { game.round++; game.phase = 'ready'; game.t = 0; stand(); }
      } else if (game.phase === 'done' && !matchEndCb && game.t > 4) { game.won.you = game.won.foe = 0; game.round = 1; game.phase = 'ready'; game.t = 0; resetMatch(); stand(); }

      // you: where the walker has put you; your dash is added to it
      if (you.dash > 0) { const sp = gust(you); walker.feet.x += you.dashWay[0] * sp * dt; walker.feet.z += you.dashWay[1] * sp * dt; walker.feet.y += you.dashUp * sp * dt; walker.hang = true; if (you.dashUp > 0) walker.grounded = false; }
      // (a jump made in the air is a step on a rune)
      if (walker.steps !== stepsSeen) { stepsSeen = walker.steps; for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; fx.spawn({ kind: 7, x: walker.feet.x + Math.cos(a) * 0.45, y: walker.feet.y - 0.05, z: walker.feet.z + Math.sin(a) * 0.45, vx: Math.cos(a) * 1.2, vy: -0.4, vz: Math.sin(a) * 1.2, life: 0.45, size: [0.16, 0.24], colour: GUST.you }); } fx.spawn({ kind: 6, x: walker.feet.x, y: walker.feet.y, z: walker.feet.z, life: 0.3, size: [0.9, 0.3], colour: GUST.you, alpha: 0.35 }); }

      if (you.dash > 0) you.since = 0; else you.since += dt;
      // Apply real knockback impulse to player (smooth decay so Wind/Earth/Singularity visibly launch them)
      if (you.shove.lengthSq() > 0.01) {
        walker.shove(you.shove.x * dt, you.shove.z * dt);
        you.shove.multiplyScalar(Math.exp(-dt * 4.2));
      } else you.shove.set(0, 0, 0);
      within(walker.feet);
      you.feet.copy(walker.feet); you.vel.set(walker.vel.x, 0, walker.vel.z); you.yaw = walker.yaw; you.grounded = walker.grounded;
      aimYou(dt);
      if (foe.remote) show(dt); else if (!chatPaused) moveFoe(dt, think(dt));
      if (!foe.remote && foe.shove.lengthSq() > 0.01) {
        foe.feet.x += foe.shove.x * dt; foe.feet.z += foe.shove.z * dt;
        walls.push(foe.feet); within(foe.feet);
        foe.feet.y = world.ground(foe.feet.x, foe.feet.z) + foe.lift;
        foe.shove.multiplyScalar(Math.exp(-dt * 4.2));
      } else if (!foe.remote) foe.shove.set(0, 0, 0);
      for (const w of both) {
        // (the gust he rides is seen: a ribbon of light and moving air where he has just been)
        if (w.dash > 0) {
          const sp = gust(w), n = Math.max(2, sp * dt * 7);
          for (let q = 0; q < n; q++) {
            const back = R() * sp * dt, x = w.feet.x - w.dashWay[0] * back, z = w.feet.z - w.dashWay[1] * back, y = w.feet.y + 0.25 + 1.5 * R();
            fx.spawn({ kind: 3, x: x + rnd(0.25), y, z: z + rnd(0.25), vx: w.dashWay[0] * 2 + rnd(0.6), vy: rnd(0.6), vz: w.dashWay[1] * 2 + rnd(0.6), life: 0.45 + 0.4 * R(), size: [0.14, 0.03], colour: GUST[w.who] });
            if (q % 2 === 0) fx.spawn({ kind: 5, x, y, z, vx: w.dashWay[0] * 20, vy: 0, vz: w.dashWay[1] * 20, life: 0.22 + 0.15 * R(), size: [0.016, 0.016], colour: [0.92, 1, 0.96], alpha: 0.6, rot: 30 + 30 * R() });
          }
          fx.spawn({ kind: 6, x: w.feet.x, y: w.feet.y + 1.0, z: w.feet.z, life: 0.32, size: [1.5, 0.5], colour: GUST[w.who], alpha: 0.22 });
        }
        const rode0 = w.dash; w.dash = Math.max(0, w.dash - dt);
        // (as it sets him down he keeps some of its speed: a jump made then goes far)
        if (rode0 > 0 && w.dash <= 0) {
          if (w === you) { walker.vel.x += w.dashWay[0] * Rl.dash.carry; walker.vel.z += w.dashWay[1] * Rl.dash.carry; if (w.dashUp > 0) walker.vel.y = 2; walker.hang = false; }
          else { w.vel.x += w.dashWay[0] * Rl.dash.carry; w.vel.z += w.dashWay[1] * Rl.dash.carry; if (w.dashUp > 0) w.vy = 2; }
        }
        w.chest.set(w.feet.x, w.feet.y + 1.2, w.feet.z);
        // (where a spell leaves from: the crystal of the staff that is seen)
        if (w === you && !view()) staff?.tip(camera, w.tip); else w.figure.held.heart(w.tip);
        if (w === foe) w.aim.subVectors(you.chest, w.chest).normalize();
        act(w, dt);
        // Fire queued staggered Constellation star-bolts from their hovering magic circles
        for (let vi = w.volley.length - 1; vi >= 0; vi--) {
          const item = w.volley[vi];
          item.delay -= dt;
          if (item.delay <= 0) {
            if (!w.dead && game.phase === 'fight') spawnStarBolt(w, item.start, item.target, item.lock);
            w.volley.splice(vi, 1);
          }
        }
      }

      // (heard: your frost beginning to bite him, and for as long as it does)
      if (biting !== bit) { bit = biting; game.heard.push(bit ? 'bite on' : 'bite off'); if (bit) tell('hitSoft'); sound?.cue('bite', { on: bit }); }
      // the bolts (fire, vermilion 3D homing orbs, constellation 3D homing star-bolts)
      for (let i = bolts.length - 1; i >= 0; i--) {
        const b = bolts[i], kind = b.kind ?? 'fire', tint = FIRE[b.by.who];
        was.copy(b.p);
        if (kind === 'fire') b.v.y -= Rl.fire.fall * dt;
        else if ((kind === 'vermilion' || kind === 'star') && b.lock) {
          const target = b.by.against;
          // Smooth curving homing toward target chest — Dash cleanly breaks lock!
          if (!target.dead && target.dash <= 0) {
            const steerRate = kind === 'vermilion' ? PVP_SPELLS.vermilion.steer : PVP_SPELLS.constellation.steer;
            const wantD = V().subVectors(target.chest, b.p).normalize();
            const sp = b.v.length();
            b.v.normalize().lerp(wantD, Math.min(1, steerRate * dt)).normalize().multiplyScalar(sp);
          } else if (target.dash > 0) b.lock = false;
        }
        b.p.addScaledVector(b.v, dt); b.life += dt;
        // (a wall in its way: it bursts on it, and takes from the wall what it would from a wizard)
        const stop = walls.cross(was, b.p);
        if (stop) {
          const wl = stop.wall, side = stop.side;
          b.p.copy(stop.point).addScaledVector(b.v, -0.3 / Math.max(0.1, b.v.length()));
          const wallDmg = kind === 'vermilion' ? PVP_SPELLS.vermilion.damage : kind === 'star' ? PVP_SPELLS.constellation.damage : lerp(Rl.fire.damage[0], Rl.fire.damage[1], b.big);
          batter(wl, b.p, wallDmg, side); land(b); bolts.splice(i, 1); continue;
        }
        let gone = false;
        const rad = kind === 'vermilion' ? PVP_SPELLS.vermilion.r : kind === 'star' ? PVP_SPELLS.constellation.r : Rl.fire.r + 0.15 * b.big;
        for (const w of both) {
          if (gone || w === b.by || w.dead) continue;
          low.set(w.feet.x, w.feet.y + Rl.body.low, w.feet.z); high.set(w.feet.x, w.feet.y + Rl.body.high, w.feet.z);
          if (near(was, b.p, low, high) > Rl.body.r + rad) continue;
          // (reaching another player's wizard behind his ward: he will say whether it was stopped or sent back)
          if (w.remote && w.ward >= 0) { sparks(b.p, [0.7, 0.9, 1], 18, 4); gone = true; continue; }
          // (stars are too light to be sent back by a ward: it only stops them. Wind Gust still turns them)
          if (!w.remote && w.ward >= 0 && w.ward <= Rl.ward.sharp && kind !== 'star') {
            // raised just in time: it is sent back the way it came, faster
            if (!w.parried) { w.parried = true; perfect(w, 'Parry!'); }
            tell('turned'); b.to.copy(b.by.feet); b.v.subVectors(b.by.chest, b.p); const back = b.v.length(), sp = (kind === 'fire' ? Rl.fire.speed[0] : kind === 'vermilion' ? PVP_SPELLS.vermilion.speed : PVP_SPELLS.constellation.speed) * 1.25; b.v.normalize().multiplyScalar(sp); if (kind === 'fire') b.v.y += (back / sp) * Rl.fire.fall * 0.5; b.by = w; b.life = 0; b.back = true; b.lock = true;
            sparks(b.p, [0.7, 0.9, 1], 26, 7);
            if (net && w === you) net.send({ k: 't', id: b.id, kind, p: b.p.toArray(), v: b.v.toArray(), big: b.big, to: b.to.toArray() });
          } else { b.p.copy(c1); land(b, w); gone = true; }
        }
        const floor = Math.max(world.ground(b.p.x, b.p.z), world.water);
        const maxLife = kind === 'vermilion' ? PVP_SPELLS.vermilion.lasts : kind === 'star' ? PVP_SPELLS.constellation.lasts : Rl.fire.lasts;
        if (!gone && (b.p.y <= floor + 0.1 || b.life > maxLife)) { if (b.p.y < floor) b.p.y = floor; land(b); gone = true; }
        if (!gone) for (const c of world.colliders) { if (c.tree?.down) continue; if (Math.hypot(b.p.x - c.x, b.p.z - c.z) < c.r && b.p.y < world.ground(c.x, c.z) + 4) { land(b); gone = true; break; } }
        if (gone) { bolts.splice(i, 1); continue; }
        if (kind === 'vermilion') {
          fx.spawn({ kind: 1, x: b.p.x, y: b.p.y, z: b.p.z, vx: -b.v.x * 0.1 + rnd(0.6), vy: rnd(0.6), vz: -b.v.z * 0.1 + rnd(0.6), life: 0.22, size: [0.11, 0.02], colour: [1, 0.26, 0.18] });
          light(b.p.x, b.p.y, b.p.z, 5.5, [2.2, 0.3, 0.18], 0.75);
        } else if (kind === 'star') {
          fx.spawn({ kind: 3, x: b.p.x, y: b.p.y, z: b.p.z, vx: -b.v.x * 0.06 + rnd(0.4), vy: rnd(0.4), vz: -b.v.z * 0.06 + rnd(0.4), life: 0.24, size: [0.15, 0.04], colour: [0.85, 0.7, 1] });
          light(b.p.x, b.p.y, b.p.z, 6, [1.4, 0.85, 2.4], 0.75);
        } else {
          // (a ball of fire with a tail of it, of sparks and of a little smoke: as the meadow's)
          const big = b.big, grown = Math.min(1, 0.25 + b.life * 3), n = (130 + 150 * big) * dt;
          for (let q = Math.floor(n) + (R() < n % 1 ? 1 : 0); q > 0; q--) fx.spawn({ kind: 0, x: b.p.x + rnd(0.1 + 0.2 * big), y: b.p.y + rnd(0.1 + 0.2 * big), z: b.p.z + rnd(0.1 + 0.2 * big), vx: b.v.x * 0.12 + rnd(0.6), vy: b.v.y * 0.12 + 0.8, vz: b.v.z * 0.12 + rnd(0.6), life: 0.22 + 0.25 * R(), size: [(0.13 + 0.2 * big) * grown, (0.24 + 0.34 * big) * grown], colour: tint, drag: 3 });
          fx.spawn({ kind: 1, x: b.p.x, y: b.p.y, z: b.p.z, vx: b.v.x, vy: b.v.y, vz: b.v.z, life: 0.05, size: [(0.12 + 0.14 * big) * grown, 0.1 + 0.1 * big], colour: [1 * tint[0], 0.72 * tint[1], 0.3 * tint[2]], alpha: 0.9 });
          fx.spawn({ kind: 6, x: b.p.x, y: b.p.y, z: b.p.z, life: 0.07, size: [0.6 + 0.6 * big, 0.6 + 0.6 * big], colour: [1 * tint[0], 0.5 * tint[1], 0.12 * tint[2]], alpha: 0.16 });
          if (R() < 20 * dt) fx.spawn({ kind: 1, x: b.p.x, y: b.p.y, z: b.p.z, vx: rnd(3), vy: rnd(3), vz: rnd(3), life: 0.5 + 0.5 * R(), size: [0.035, 0.01], colour: [1, 0.6, 0.15], grav: -4, drag: 1 });
          if (R() < 14 * dt) fx.spawn({ kind: 2, x: b.p.x, y: b.p.y, z: b.p.z, life: 1.1, size: [0.25, 1.1 + big], colour: [0.12, 0.12, 0.15], alpha: 0.3, vy: 0.6 });
          light(b.p.x, b.p.y, b.p.z, 6 + 4 * big, [2.0 * tint[0], 0.9 * tint[1], 0.35 * tint[2]], 0.8 + 0.6 * big);
        }
      }

      // World hazards: Zeus's Spear (flight + planted + towering sky strike), terrain-hugging Cleave, 3D Earth Pillars, 3D Singularity Black Hole
      for (let i = hazards.length - 1; i >= 0; i--) {
        const h = hazards[i];
        h.t += dt;
        if (h.t < 0) continue;
        if (h.kind === 'spearFly') {
          const f = clamp(h.t / h.fly, 0, 1);
          ring(h.at.x, h.at.z, h.r, 0.7 + 0.6 * f, RUNE.spear[h.by.who], 7);
          const px = lerp(h.from.x, h.at.x, f), pz = lerp(h.from.z, h.at.z, f), py = lerp(h.from.y, h.at.y, f) + Math.sin(Math.PI * f) * 4.5;
          fx.spawn({ kind: 1, x: px + rnd(0.2), y: py + rnd(0.2), z: pz + rnd(0.2), vx: rnd(2), vy: rnd(2), vz: rnd(2), life: 0.18, size: [0.07, 0.02], colour: [0.45, 0.88, 1] });
          light(px, py, pz, 7, [0.45, 0.9, 2.4], 1.1);
          if (h.t >= h.fly) {
            h.kind = 'spear'; h.t = 0;
            sparks(V(h.at.x, h.at.y + 0.5, h.at.z), [0.5, 0.88, 1], 26, 7);
            strokes.earth(h.at, [0.45, 0.85, 1], { far: 2.2 });
            sound?.cue('smite', { what: 'plant', p: h.at, onHim: false });
          }
        } else if (h.kind === 'spear') {
          const S = PVP_SPELLS.spear, k = clamp(h.t / h.fuse, 0, 1);
          ring(h.at.x, h.at.z, h.r, 1.0 + 1.4 * k, RUNE.spear[h.by.who], 7);
          if (R() < 55 * dt) fx.spawn({ kind: 1, x: h.at.x + rnd(0.35), y: h.at.y + R() * 4.8, z: h.at.z + rnd(0.35), vx: rnd(1.5), vy: 4 + 5 * R(), vz: rnd(1.5), life: 0.22, size: [0.06, 0.02], colour: [0.45, 0.88, 1] });
          light(h.at.x, h.at.y + 2.0, h.at.z, 8, [0.4, 0.95, 2.4], 0.8 + 1.0 * k);
          if (h.t >= h.fuse) {
            const top = V(h.at.x, h.at.y + 42, h.at.z);
            // 3 layered sky strokes for an unmistakable towering lightning column!
            strokes.bolt(top, h.at, [0.45, 0.88, 1], top);
            strokes.bolt(V(top.x + 0.35, top.y, top.z - 0.3), V(h.at.x - 0.15, h.at.y, h.at.z + 0.15), [0.85, 0.96, 1], top);
            strokes.bolt(V(top.x - 0.3, top.y, top.z + 0.35), V(h.at.x + 0.2, h.at.y, h.at.z - 0.15), [0.35, 0.78, 1], top);
            strokes.earth(h.at, [0.45, 0.88, 1], { far: h.r * 1.15 });
            zaps.push({ a: top, b: h.at.clone(), t: 0, c: [0.45, 0.88, 1] });
            sparks(V(h.at.x, h.at.y + 0.8, h.at.z), [0.6, 0.92, 1], 48, 12);
            fx.spawn({ kind: 6, x: h.at.x, y: h.at.y + 1.4, z: h.at.z, life: 0.38, size: [4.8, 9.0], colour: [0.55, 0.9, 1], alpha: 0.75 });
            vfx.groundShock(h.at, h.r * 1.65, 1.0);
            vfx.impact(V(h.at.x, h.at.y + 1.2, h.at.z), 'blue', camera);
            sound?.cue('smite', { what: 'strike', p: h.at, might: 0.9 });
            const far = h.at.distanceTo(camera.position);
            game.shake = Math.max(game.shake, 1.0 * (1 - ramp(far, 5, 36)));
            game.white = Math.max(game.white, 0.35 * (1 - ramp(far, 4, 24)));
            for (const wl of walls.list) if (wl.on && wl.state === 'up' && Math.hypot(wl.x - h.at.x, wl.z - h.at.z) < h.r + 1.4) batter(wl, V(wl.x, wl.base + 1, wl.z), 999, 1);
            for (const o of both) {
              if (o.dead || o.remote || o === h.by) continue;
              // Sky strike pierces upward jumps: horizontal radius check
              const d = Math.hypot(o.feet.x - h.at.x, o.feet.z - h.at.z);
              if (d > h.r) { slip(o, (p) => Math.hypot(p.x - h.at.x, p.z - h.at.z) < h.r); continue; }
              hurt(o, lerp(S.damage, S.edge, d / h.r), false, h.by, 'spear');
              const nx = (o.feet.x - h.at.x) / Math.max(0.5, d), nz = (o.feet.z - h.at.z) / Math.max(0.5, d);
              applyKnockback(o, nx * S.push, nz * S.push, 3.0);
            }
            hazards.splice(i, 1);
          }
        } else if (h.kind === 'cleave') {
          const C = PVP_SPELLS.cleave, k = clamp(h.t / h.fuse, 0, 1);
          // 3D golden seam ribbon is rendered by duel-vfx.js; add subtle crackling sparks along it
          if (R() < 55 * dt) {
            const s = 1 + R() * (h.reach - 1), cx = h.at.x + h.dir.x * s, cz = h.at.z + h.dir.z * s;
            fx.spawn({ kind: 1, x: cx + rnd(0.25), y: world.ground(cx, cz) + 0.95 + rnd(0.2), z: cz + rnd(0.25), vx: rnd(0.8), vy: 0.6 + rnd(0.6), vz: rnd(0.8), life: 0.16, size: [0.07 + 0.04 * k, 0.02], colour: [1, 0.92, 0.62] });
          }
          if (h.t >= h.fuse) {
            sound?.cue('cleave', { what: 'release' });
            // (the first wall across its line takes the blow; one that has more left than that stands, and stops it there.
            // Decided by what the wall had, which both pages know, so they agree on who is behind it)
            let firstWall = null, firstAt = Infinity;
            for (const wl of walls.list) if (wl.on && wl.state === 'up') {
              const rx = wl.x - h.at.x, rz = wl.z - h.at.z, along = rx * h.dir.x + rz * h.dir.z, side = Math.abs(-rx * h.dir.z + rz * h.dir.x);
              if (along > 0 && along < h.reach && side < Rl.wall.wide * 0.6 && along < firstAt) { firstWall = wl; firstAt = along; }
            }
            if (firstWall) { const holds = firstWall.hp > C.wallHit; batter(firstWall, V(firstWall.x, firstWall.base + 1, firstWall.z), C.wallHit, 1); if (holds) h.reach = Math.max(0.5, firstAt - Rl.wall.thick); }
            vfx.slashWave(h.at, h.dir, h.reach, C.halfWidth, h.by.who === 'foe');
            const far = h.at.distanceTo(camera.position);
            game.shake = Math.max(game.shake, 0.45 * (1 - ramp(far, 4, 28)));
            for (let s = 1; s <= h.reach; s += 0.9) {
              const cx = h.at.x + h.dir.x * s, cz = h.at.z + h.dir.z * s, cy = world.ground(cx, cz) + 1.0;
              fx.spawn({ kind: 5, x: cx, y: cy, z: cz, vx: h.dir.x * 14 + rnd(4), vy: rnd(1.8), vz: h.dir.z * 14 + rnd(4), life: 0.26, size: [0.035, 0.035], colour: [1, 0.95, 0.72], alpha: 0.92, rot: 40 });
            }
            for (const o of both) {
              if (o.dead || o.remote || o === h.by) continue;
              const rx = o.feet.x - h.at.x, rz = o.feet.z - h.at.z;
              const along = rx * h.dir.x + rz * h.dir.z, side = Math.abs(-rx * h.dir.z + rz * h.dir.x);
              // Terrain-hugging check: NEVER misses on meadow hills; jumping > 1.55 m over local ground cleanly dodges!
              const altitude = o.feet.y - world.ground(o.feet.x, o.feet.z);
              if (along < 0 || along > h.reach || side > C.halfWidth || altitude > C.jumpClear) { slip(o, (p) => { const x = p.x - h.at.x, z = p.z - h.at.z, a = x * h.dir.x + z * h.dir.z; return a > 0 && a < h.reach && Math.abs(-x * h.dir.z + z * h.dir.x) < C.halfWidth; }); continue; }
              const warded = o.ward >= 0;
              if (warded) { sparks(o.chest, [0.85, 0.95, 1], 18, 5); hud.word('Grazed', o.chest); }
              vfx.impact(o.chest, 'gold', camera);
              hurt(o, C.damage * (warded ? C.wardKeep : 1), false, h.by, 'cleave');
            }
            hazards.splice(i, 1);
          }
        } else if (h.kind === 'pillar') {
          const E = PVP_SPELLS.earth;
          if (!h.erupted) {
            const k = clamp(h.t / h.fuse, 0, 1);
            ring(h.at.x, h.at.z, h.r, 1.0 + 1.4 * k, RUNE.earth[h.by.who], 3);
            if (R() < 34 * dt) fx.spawn({ kind: 1, x: h.at.x + rnd(h.r * 0.7), y: h.at.y + 0.1, z: h.at.z + rnd(h.r * 0.7), vx: rnd(1.2), vy: 2.2 + 2.5 * R(), vz: rnd(1.2), life: 0.25, size: [0.06, 0.02], colour: [1, 0.72, 0.3] });
            if (h.t >= h.fuse) {
              h.erupted = true;
              sound?.cue('dragon', { what: 'burst', p: h.at });
              vfx.groundShock(h.at, h.r * 1.55, 0.9);
              for (let p = 0; p < 22; p++) fx.spawn({ kind: 2, x: h.at.x + rnd(0.9), y: h.at.y + R() * 3.5, z: h.at.z + rnd(0.9), vx: rnd(2.8), vy: 4 + 5 * R(), vz: rnd(2.8), life: 0.65 + 0.4 * R(), size: [0.65, 1.5], colour: [0.58, 0.44, 0.3], alpha: 0.72, grav: -8 });
              sparks(V(h.at.x, h.at.y + 1.8, h.at.z), [1, 0.72, 0.32], 26, 7.5);
              const far = h.at.distanceTo(camera.position);
              game.shake = Math.max(game.shake, 0.42 * (1 - ramp(far, 4, 28)));
              for (const wl of walls.list) if (wl.on && wl.state === 'up' && Math.hypot(wl.x - h.at.x, wl.z - h.at.z) < h.r + 1.0) batter(wl, V(wl.x, wl.base + 1, wl.z), E.wallHit, 1);
              for (const o of both) {
                if (o.dead || o.remote || o === h.by) continue;
                const d = Math.hypot(o.feet.x - h.at.x, o.feet.z - h.at.z);
                if (d > h.r || o.feet.y - h.at.y > 3.8) { slip(o, (p) => Math.hypot(p.x - h.at.x, p.z - h.at.z) < h.r); continue; }
                // Cap overlapping damage from the same 3-pillar cast so it's punchy (20–28 dmg) without accidental one-shots
                let prev = 0;
                for (const otherH of hazards) if (otherH.kind === 'pillar' && otherH.castId === h.castId && otherH.by === h.by) prev += otherH.dealt;
                const dmg = Math.max(0, Math.min(E.damage, E.capDamage - prev));
                if (dmg > 0) {
                  h.dealt += dmg;
                  vfx.impact(o.chest, 'earth', camera);
                  hurt(o, dmg, false, h.by, 'earth');
                }
                const nx = (o.feet.x - h.at.x) / Math.max(0.5, d), nz = (o.feet.z - h.at.z) / Math.max(0.5, d);
                o.launched = 1.25;
                applyKnockback(o, nx * E.push, nz * E.push, E.lift);
              }
            }
          } else if (h.t >= h.fuse + h.linger) {
            hazards.splice(i, 1);
          }
        } else if (h.kind === 'singularity') {
          const S = PVP_SPELLS.singularity, k = clamp(h.t / h.fuse, 0, 1);
          ring(h.at.x, h.at.z, h.r, 0.85 + 0.9 * k, RUNE.singularity[h.by.who], 7);
          if (R() < 65 * dt) {
            const a = R() * 6.283, rr = 1.1 + R() * (h.r - 1.1);
            fx.spawn({ kind: 3, x: h.at.x + Math.cos(a) * rr, y: h.at.y + rnd(1.1), z: h.at.z + Math.sin(a) * rr, vx: -Math.cos(a) * 9, vy: rnd(1.2), vz: -Math.sin(a) * 9, life: 0.35, size: [0.11, 0.03], colour: [0.85, 0.62, 1] });
          }
          light(h.at.x, h.at.y, h.at.z, 11, [1.3, 0.55, 2.4], 0.95);
          // Strong gravitational pull (beats normal walking — must Dash out!) + void crush inside core
          for (const o of both) {
            if (o.dead || o.remote || o === h.by || o.dash > 0) continue;
            const dx = h.at.x - o.feet.x, dz = h.at.z - o.feet.z, d = Math.hypot(dx, dz);
            if (d > 0.45 && d < h.r) {
              const pull = S.pull * (1 - 0.3 * d / h.r) * dt;
              const px = (dx / d) * pull, pz = (dz / d) * pull;
              if (o === you) { walker.shove(px, pz); within(walker.feet); }
              else { o.feet.x += px; o.feet.z += pz; within(o.feet); walls.push(o.feet); }
            }
            if (d < S.burstRadius * 0.85) {
              hurt(o, S.tickDps * dt, true, h.by, 'singularity');
              if (h.by === you && !o.dead) game.hitMark = 0.6;
            }
          }
          if (h.t >= h.fuse) {
            vfx.holeCollapse(h.at);
            sparks(h.at, [0.82, 0.55, 1], 44, 11);
            fx.spawn({ kind: 6, x: h.at.x, y: h.at.y, z: h.at.z, life: 0.38, size: [4.2, 7.6], colour: [0.75, 0.48, 1], alpha: 0.68 });
            sound?.cue('fireBurst', { p: h.at, big: 0.7, water: false, level: 0.65 });
            const far = h.at.distanceTo(camera.position);
            game.shake = Math.max(game.shake, 0.65 * (1 - ramp(far, 4, 30)));
            for (const o of both) {
              if (o.dead || o.remote || o === h.by) continue;
              const d = Math.hypot(o.feet.x - h.at.x, o.feet.z - h.at.z);
              if (d > S.burstRadius) { slip(o, (p) => Math.hypot(p.x - h.at.x, p.z - h.at.z) < S.burstRadius); continue; }
              vfx.impact(o.chest, 'star', camera);
              hurt(o, S.damage, false, h.by, 'singularity');
              const nx = (o.feet.x - h.at.x) / Math.max(0.5, d), nz = (o.feet.z - h.at.z) / Math.max(0.5, d);
              applyKnockback(o, nx * S.push, nz * S.push, 3.2);
            }
            hazards.splice(i, 1);
          }
        }
      }

      // Sync all 3D Duel expansion spell meshes & shaders (Vermilion orbs, Constellation circles, Zeus's Spear, Cleave, Earth Pillars, Singularity, Air Rings, Hit Sparks)
      const circleSlots = [];
      for (const w of both) {
        if (w.dead) continue;
        if (w.hold >= 0 && w.kit.primary === 'constellation') {
          const n = constellationCount(w.hold);
          const d = V().subVectors(w.wants.at, w.chest).normalize();
          for (let k = 0; k < n; k++) circleSlots.push({ p: constellationCirclePos(w, k, n, V()), d, age: w.hold, foe: w.who === 'foe' });
        }
        for (const item of w.volley) circleSlots.push({ p: item.start, d: V().subVectors(item.target, item.start).normalize(), age: 0.25, foe: w.who === 'foe' });
      }
      vfx.update(dt, { bolts, hazards, wizards: both, camera, circleSlots });

      // lightning: its strokes, and their light for a moment
      strokes.update(dt);
      walls.update(dt);
      // (a wall coming up: for a moment a circle of runes on the ground it comes through, its raiser's colour)
      for (const wl of walls.list) if (wl.on && wl.t < 0.7) ring(wl.x, wl.z, Rl.wall.wide * 0.62, 1.8 * (1 - wl.t / 0.7) ** 1.5, RUNE.wall[wl.who.who], 4);
      for (let i = zaps.length - 1; i >= 0; i--) {
        const z = zaps[i]; z.t += dt;
        if (z.t > strokes.lasts) { zaps.splice(i, 1); continue; }
        // (its light comes and goes as the stroke does)
        const p = 1.6 * strokes.glare(z.t);
        light(z.b.x, z.b.y + 0.3, z.b.z, 9, [z.c[0] * 1.6, z.c[1] * 1.6, z.c[2] * 2.2], p); light(z.a.x, z.a.y, z.a.z, 5, [z.c[0] * 1.6, z.c[1] * 1.6, z.c[2] * 2.2], p * 0.6);
      }

      // the circles of explosions / spear windups being gathered, on the ground and in the air over them
      for (const w of both) {
        const on = w.gather >= 0, isSpear = w.kit.heavy === 'spear';
        w.sealed = on ? 0.9 + 1.3 * w.gather : Math.max(0, w.sealed - dt * 4);
        ring(w.circle.x, w.circle.z, isSpear ? PVP_SPELLS.spear.radius : Rl.blast.radius, w.sealed, isSpear ? RUNE.spear[w.who] : RUNE.blast[w.who], isSpear ? 7 : 8);
        if (w.frost >= 0) ring(w.cold.x, w.cold.z, Rl.frost.wide, 1.3, RUNE.frost[w.who], 6);
        const wall = w.wall.material.uniforms.uPower;
        wall.value += ((on && !isSpear ? 0.7 + 1.5 * w.gather + 0.25 * Math.sin(U.uNow.value * (8 + 22 * w.gather)) : 0) - wall.value) * Math.min(1, dt * 14);
        w.wall.visible = wall.value > 0.02;
        if (w.wall.visible) { w.wall.position.set(w.circle.x, w.circle.y - 0.4, w.circle.z); w.wall.scale.set(Rl.blast.radius, 2.6, Rl.blast.radius); }
        if (!on) continue;
        if (isSpear) {
          if (R() < 36 * dt) fx.spawn({ kind: 1, x: w.tip.x + rnd(0.25), y: w.tip.y + 0.4 + rnd(0.25), z: w.tip.z + rnd(0.25), vx: rnd(1.5), vy: 2 + 2 * R(), vz: rnd(1.5), life: 0.2, size: [0.05, 0.015], colour: [0.45, 0.85, 1] });
          light(w.tip.x, w.tip.y + 0.5, w.tip.z, 6, [0.4, 0.85, 2.2], 0.5 + 0.7 * w.gather);
        } else {
          const n = (30 + 70 * w.gather) * dt;
          for (let q = Math.floor(n) + (R() < n % 1 ? 1 : 0); q > 0; q--) {
            const a = R() * 6.283, r = Rl.blast.radius * Math.sqrt(R()), x = w.circle.x + Math.cos(a) * r, z = w.circle.z + Math.sin(a) * r;
            fx.spawn({ kind: R() < 0.3 ? 7 : 1, x, y: world.ground(x, z) + 0.2, z, vy: 1.5 + 3 * w.gather + 2 * R(), life: 0.6 + 0.5 * R(), size: R() < 0.3 ? [0.22, 0.3] : [0.04, 0.015], colour: [1, 0.4 + 0.2 * R(), 0.15] });
          }
          light(w.circle.x, w.circle.y + 1.2, w.circle.z, Rl.blast.radius * 1.6, [2.2, 0.7, 0.2], 0.3 + 0.9 * w.gather);
        }
      }
      // where your own primary fire would land now
      if (game.phase === 'fight' && !you.dead && you.kit.primary === 'fire' && you.gather < 0 && you.ward < 0 && you.frost < 0 && (you.hold >= 0 || you.wait.bolt <= 0)) {
        const big = you.hold >= 0 ? bigness(you.hold) : 0;
        ring(you.wants.at.x, you.wants.at.z, lerp(Rl.fire.wide[0], Rl.fire.wide[1], big), you.hold >= 0 ? 0.9 + 0.8 * big : 0.45, RUNE.fire.you, 3);
      }
      // and where fire in the air is going to: yours and his
      for (const b of bolts) if ((b.kind ?? 'fire') === 'fire') ring(b.to.x, b.to.z, b.wide, 1.2, RUNE.fire[b.by.who], 3);
      for (let i = 0; i < 6; i++) { const r = rings[i]; if (r) { U.uRing.value[i].set(r[0], r[1], r[2], r[3]); U.uRingCol.value[i].set(r[4][0], r[4][1], r[4][2]); U.uRingSides.value[i] = r[5]; } else U.uRing.value[i].w = 0; }
      if (flash.power > 0.01) { light(flash.at.x, flash.at.y + 1, flash.at.z, flash.r, [2.2, 1.0, 0.3], flash.power); flash.power *= Math.exp(-dt * 6); }
      for (let i = 0; i < 4; i++) { const l = lamps[i]; if (l) { U.uLamp.value[i].set(l[0], l[1], l[2], l[3]); U.uLampCol.value[i].set(l[4][0] * l[5], l[4][1] * l[5], l[4][2] * l[5]); } else { U.uLamp.value[i].set(0, -999, 0, 1); U.uLampCol.value[i].set(0, 0, 0); } }
      U.uLampOn.value = lamps.length ? 1 : 0;

      // the wizards themselves, and their wards
      for (const w of both) {
        w.sparked = Math.max(0, w.sparked - dt);
        const g = Math.max(0, w.gather), charged = w.sparked > 0.25, glow = col.set(w.gather >= 0 ? '#ff4a1c' : w.frost >= 0 ? '#9fe6ff' : w.ward >= 0 ? WARD[w.who] : charged ? CHARGED[w.who] : GLOW[w.who]);
        // (chilled: rime in the air about him)
        if (w.chilled > 0 && R() < 30 * dt) fx.spawn({ kind: 3, x: w.feet.x + rnd(0.45), y: w.feet.y + 0.2 + 1.5 * R(), z: w.feet.z + rnd(0.45), vy: -0.3, life: 0.7, size: [0.1, 0.03], colour: [0.8, 0.95, 1] });
        const rode = w.dash > 0 ? 1 - w.dash / Rl.dash.takes : 0, hop = w.dash > 0 && w.dashUp === 0 && w.grounded ? Rl.dash.hop * Math.sin(Math.PI * rode) : 0;
        w.figure.body.visible = w === foe || view();
        // (a fallen wizard lies as he fell: he is not turned about on the ground by where his player looks after)
        if (!w.dead) w.faced = w.yaw;
        const fire = w.hold >= 0 ? bigness(w.hold) : 0, sy = Math.sin(w.yaw), cy = Math.cos(w.yaw), tip = w.dash > 0 ? 0.5 * Math.sqrt(w.dash / Rl.dash.takes) : 0;
        w.figure.drive({ x: w.feet.x, y: w.feet.y + hop, z: w.feet.z, yaw: w.faced, vx: w.vel.x + (w.dash > 0 ? w.dashWay[0] * 8 : 0), vz: w.vel.z + (w.dash > 0 ? w.dashWay[1] * 8 : 0), grounded: w.grounded && w.dash <= 0, lean: [(w.dashWay[0] * sy + w.dashWay[1] * cy) * tip, (w.dashWay[0] * cy - w.dashWay[1] * sy) * tip], circle: w.gather >= 0 ? 0.08 + 0.92 * g : fire > 0 ? 0.08 + 0.8 * fire : 0, kick: w.kick, pour: w.frost >= 0, ward: w.ward >= 0, struck: w.struck, dead: w.dead, colour: glow, power: 1 + (w.ward >= 0 ? 0.8 : 0) + 3.5 * Math.min(1, w.sparked / 0.45) });
        if (w.figure.body.visible) w.figure.update(dt, camera);
        // (where the staff's heart is now that he has moved: what leaves the staff this frame leaves from there)
        if (w.figure.body.visible && !(w === you && !view())) w.figure.held.heart(w.tip);
        const sh = w.shield, up = w.ward >= 0;
        // (heard: it going up, singing while it is held, and coming down)
        if (up !== w.warded) { w.warded = up; game.heard.push(`${w.who} ward ${up ? 'up' : 'down'}`); sound?.cue('ward', { who: w.who, on: up, p: w.chest }); }
        sh.material.uniforms.uPower.value += ((up ? (w.ward <= Rl.ward.sharp ? 2.6 : 1.1) : 0) - sh.material.uniforms.uPower.value) * Math.min(1, dt * 22);
        sh.visible = sh.material.uniforms.uPower.value > 0.02;
        if (sh.visible) { const ax = w === you ? w.aim.x : Math.sin(w.yaw), az = w === you ? w.aim.z : Math.cos(w.yaw), l = Math.hypot(ax, az) || 1; sh.position.set(w.feet.x + ax / l * 0.95, w.feet.y + 1.15, w.feet.z + az / l * 0.95); sh.lookAt(w.feet.x + ax / l * 3, w.feet.y + 1.15, w.feet.z + az / l * 3); }
      }
      // (the staff before your own eye is told the same)
      staff?.cast(col.set(you.gather >= 0 ? '#ff4a1c' : you.frost >= 0 ? '#9fe6ff' : you.ward >= 0 ? WARD.you : you.sparked > 0.25 ? CHARGED.you : GLOW.you), 1 + 3.5 * Math.min(1, you.sparked / 0.45) + 1.5 * Math.max(0, you.gather, you.hold >= 0 ? bigness(you.hold) : 0), Math.max(0, you.gather, you.hold >= 0 ? 0.35 + 0.65 * bigness(you.hold) : 0), you.kick, dt, you.gather >= 0 ? 8 : 3);

      cast.holding = you.hold >= 0 && bigness(you.hold) > 0; cast.charge = cast.holding ? bigness(you.hold) : 0;
      cast.pour = you.frost >= 0 ? 'frost' : null; cast.target = you.frost >= 0 ? you.cold : null; cast.spread = Rl.frost.wide * 1.4; cast.water = you.frost >= 0 && you.cold.y < world.water + 0.05;
      theirs.pour = foe.frost >= 0 ? 'frost' : null; theirs.target = foe.frost >= 0 ? foe.cold : null; theirs.spread = Rl.frost.wide * 1.4; theirs.from = foe.chest; theirs.water = foe.frost >= 0 && foe.cold.y < world.water + 0.05;
      game.shake = Math.max(0, game.shake - dt * 2.2); game.white = Math.max(0, game.white - dt * 3); game.hurt = Math.max(0, game.hurt - dt * 2.5); game.hitMark = Math.max(0, game.hitMark - dt * 5);
      if (net) {
        // (cold taken, a few times a second; and how this page's wizard is, as often as the way to them allows)
        if (frostOwed > 0 && clock - frostSaid > 0.15) { net.send({ k: 'h', a: frostOwed, kind: dotKind, q: 1, hp: you.hp, mine: 1, dead: 0, t: net.now() }); frostOwed = 0; frostSaid = clock; }
        if (clock - stateSaid >= 1 / net.rate() - 0.004) { stateSaid = clock; say(); }
      }
      hud.update(dt, { you, foe, game, mind, biting: bit });
    },
  };
  return api;
}
