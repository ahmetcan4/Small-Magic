// (WuWa overhaul) Stills of Orvane's new telegraphs and feel, in the open meadow (the sandbox: the feel director on
// only while he is fought): his dodge flash, a crimson Rend in flight, a ground ring, a blow's smear, a perfect
// dodge, a counter into his break.
//   CHROME=... node tools/wuwa-shots.mjs [--out dir]
import { mkdirSync } from 'node:fs';
import { openLab } from './serve-lab.mjs';

const args = process.argv.slice(2);
const flag = (n, f) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : f; };
const OUT = flag('out', 'C:/Users/Oddava/Projects/wizard-game-design/orvane-wuwa/shots');
mkdirSync(OUT, { recursive: true });

const { page: P, errors, close } = await openLab('?capture&nopad&nomusic&q=medium', { size: [1280, 720] });
const run = (f, a) => P.evaluate(f, a);
const shot = async (name) => { await run(() => window.lab.step(1 / 60, 1)); await P.waitForTimeout(250); await P.screenshot({ path: `${OUT}/${name}.png` }); console.log('shot', name, JSON.stringify(await run(() => window.G.state()))); };
try {
  await run(async () => {
    const L = window.lab; L.begin?.(); await L.kings.whenReady; L.renderer.setAnimationLoop(null);
    const idle = () => ({ move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, jumpHeld: false, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard', cast: null, spell: 0 });
    L.setInput(idle); L.third = true;
    const G = window.G = {}; const K = () => L.kings.first;
    G.idle = idle;
    G.tells = []; L.feelBus.on('tell', (d) => G.tells.push({ t: performance.now(), eta: d?.eta, kind: d?.kind }));
    G.slips = 0; L.feelBus.on('perfectSlip', () => G.slips++);
    G.step = (s, draw = true) => { L.skipDraw = !draw; L.step(1 / 60, Math.max(1, Math.round(s * 60))); L.skipDraw = false; };
    G.face = () => { const p = K().entity.pos, f = L.walker.feet; L.follow.yaw = Math.atan2(p.x - f.x, p.z - f.z); L.follow.pitch = 0.12; L.step(1 / 60, 1); };
    G.state = () => { const k = K(), a = k.test.act; return { phase: k.phase, act: a?.kind ?? null, t: a ? +a.t.toFixed(2) : null, d: +Math.hypot(k.entity.pos.x - L.walker.feet.x, k.entity.pos.z - L.walker.feet.z).toFixed(2), director: L.director.on, posture: +k.posture.toFixed(2), slips: G.slips }; };
    // (him at d m in front of them, still, then a move of his begun)
    G.setup = (d) => { const f = L.walker.feet, y = L.walker.yaw; L.summoner.clear?.(); K().test.set?.({ posture: 0 }); K().entity.pos.set(f.x + Math.sin(y) * d, K().entity.pos.y, f.z + Math.cos(y) * d); G.step(0.05); G.face(); };
    G.go = (move) => K().test.begin({ move, target: 'player' });
    const s = L.world.start; L.teleport(s.x, s.z, s.x + Math.sin(s.yaw), s.z + Math.cos(s.yaw)); G.step(1.0, false);
    K().summon(L.walker.feet, L.walker.yaw, {}); G.step(14, false); G.face();
  });
  console.log('fight', JSON.stringify(await run(() => window.G.state())));
  // 01: the dodge flash before a blow (a combo, close)
  await run(() => { G.setup(2.6); G.tells.length = 0; G.go('combo'); for (let i = 0; i < 90 && !G.tells.length; i++) G.step(1 / 60); G.step(0.12); G.face(); });
  await shot('01-dodge-flash');
  // 04: the smear of the blow, a little after
  await run(() => { for (let i = 0; i < 40; i++) { G.step(1 / 60); const a = window.lab.kings.first.test.act; if (a?.kind !== 'combo' || a.i > 0) break; } });
  await shot('04-slash-smear');
  // 05: a perfect dodge, a real dash inside the flash
  await run(() => {
    const L = window.lab; G.step(1.5, false); G.setup(2.6); G.tells.length = 0; G.slips = 0; G.go('combo');
    for (let i = 0; i < 120 && !G.tells.length; i++) G.step(1 / 60);
    const eta = G.tells[0]?.eta ?? 0.4; G.step(Math.max(0, eta - 0.1));
    L.setInput(() => ({ ...G.idle(), move: { x: 1, y: 0 }, dash: true })); L.step(1 / 60, 2); L.setInput(G.idle);
    for (let i = 0; i < 30 && !G.slips; i++) L.step(1 / 60, 1);
    L.step(1 / 60, 4);
  });
  await shot('05-perfect-dodge');
  // 02: a crimson Rend in flight, from 16 m
  await run(() => { G.step(1.5, false); G.setup(16); G.tells.length = 0; G.go('rend'); for (let i = 0; i < 120 && !G.tells.length; i++) G.step(1 / 60); G.step(Math.max(0, (G.tells[0]?.eta ?? 0.45) - 0.08)); G.face(); });
  await shot('02-crimson-rend');
  // 03: the ground ring of a fault (his palm to the ground)
  await run(() => { G.step(1.5, false); G.setup(5); G.go('fault'); G.step(0.3); G.face(); });
  await shot('03-ground-ring');
  // 06: the counter into his break (sparks and embers on the blow that breaks him)
  await run(() => {
    const L = window.lab, T = L.THREE, K = L.kings.first; G.step(1.2, false);
    // (on clean ground, away from what the fault threw up)
    const s0 = L.world.start; L.teleport(s0.x - 22, s0.z - 10, s0.x - 22 + Math.sin(s0.yaw), s0.z - 10 + Math.cos(s0.yaw)); G.setup(4.5);
    K.test.set({ posture: 0.96 });
    const p = K.entity.pos, f = L.walker.feet;
    K.test.take({ kind: 'fire', amount: 160, from: 'player', dir: new T.Vector3(p.x - f.x, 0, p.z - f.z).normalize(), technique: true, counter: true });
    if (!K.test.act || K.test.act.kind !== 'broken') K.test.breakNow?.();
    for (let i = 0; i < 120 && !(K.test.act?.kind === 'broken' && K.test.act.t > 0.22); i++) L.step(1 / 60, 1);
  });
  await shot('06-counter-break');
  console.log(errors.length ? `ERRORS ${errors.length}\n${errors.join('\n')}` : 'no errors');
} finally { await close(); }
