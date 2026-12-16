// Nadir (blendi's spell, nadir.js; wired in nadir-wire.js), cast for real in the built page (dist/), headless, the clock
// stepped by hand. In the sandbox:
//   - ready before its first cast (as tools/nadir-warm-check.mjs is upstream): the shader programs and textures the card
//     makes during the first cast are listed, and the longest frame of it is set against the longest of a second
//   - a tap's leap and a full cast (up past the clouds, the look put on the mark, let go), each at a dummy that stands
//     where they look: the blow it lands and what the dummy took
//   - the same, the full cast at Orvane called into the sandbox: what reaches him through the entities
//   - the meadow put back (R) while it is under way, and again as it lands: nothing of it left drawn, lit, sounding or
//     holding whoever plays
//   - no page errors; stills of it (shots/work/nadir-*.png)
//   CHROME=... node tools/with-chrome-lock.mjs node tools/nadir-check.mjs [--skip king]
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { openLab } from './king-harness.mjs';

const args = process.argv.slice(2);
const skip = (args[args.indexOf('--skip') + 1] ?? '').split(',');
const out = resolve(process.cwd(), 'shots/work'); mkdirSync(out, { recursive: true });
let bad = 0;
const ok = (cond, what, more = '') => { console.log(`${cond ? 'ok  ' : 'FAIL'} ${what}${more ? `  ${more}` : ''}`); if (!cond) bad++; };

// (put on the page as window.N)
const KIT = () => {
  const L = window.lab, T = L.THREE, n = L.nadir, N = window.N = { frames: [] };
  // (a dummy that stands where it is put: it takes what comes to it, and keeps it)
  N.dummy = { name: 'dummy', faction: 'wild', alive: true, solid: false, pos: new T.Vector3(), radius: 0.5, height: 1.8, got: [], takes(h) { this.got.push({ spell: h.spell, amount: Math.round(h.amount), near: +h.near.toFixed(2) }); } };
  N.place = (d) => { const f = L.walker.feet, a = L.walker.yaw, x = f.x + Math.sin(a) * d, z = f.z + Math.cos(a) * d; N.dummy.pos.set(x, L.world.ground(x, z), z); N.dummy.got.length = 0; if (!L.entities.list.includes(N.dummy)) L.entities.add(N.dummy); return N.dummy.pos; };
  // (stepped, with each frame's own cost kept: the longest frame is what a stall would be)
  N.step = (s) => { const k = Math.max(1, Math.round(s * 60)); for (let i = 0; i < k; i++) { const t0 = performance.now(); L.step(1 / 60); N.frames.push(performance.now() - t0); } };
  N.until = (f, most) => { let t = 0; while (!f() && t < most) { N.step(1 / 60); t += 1 / 60; } return f() ? +t.toFixed(2) : null; };
  /** The look put on a place: from where their eye is now. */
  N.lookAt = (p) => { const f = L.walker.feet, ey = (f.y) + 1.66; L.follow.yaw = Math.atan2(p.x - f.x, p.z - f.z); L.follow.pitch = Math.atan2(ey - (p.y + 0.3), Math.hypot(p.x - f.x, p.z - f.z)); };
  N.phases = [];
  N.watch = () => { const p = n.phase; if (N.phases.at(-1) !== p) N.phases.push(p); };
  N.held = () => { const r = L.renderer.info; return { programs: r.programs.map((p) => p.cacheKey), names: r.programs.map((p) => `${p.name} #${p.id}`), textures: r.memory.textures }; };
  /** What of it is left anywhere once it should be gone. */
  N.left = () => {
    const named = new Map();
    for (const [k, v] of Object.entries(n.parts)) for (const m of Array.isArray(v) ? v.map((g) => g.mesh ?? g) : [v]) named.set(m, k);
    const shown = n.drawn.filter((m) => m.visible).map((m) => named.get(m) ?? m.type);
    const U = L.air.uniforms, s = L.sound?.nadirLive ?? null;
    return { phase: n.phase, shown, light: +n.light.power.toFixed(3), view: n.view.k, aloft: L.walker.aloft ?? null, ghost: Boolean(L.walker.ghost), shock: U.uShock.value.w, push: U.uPush.value[3].w, nova: n.nova.on, dust: n.dust.on, sear: n.sear.on, dark: +n.dark.toFixed(3), pace: n.pace, sound: s, tip: document.getElementById('dive-tip')?.hidden ?? null, music: L.nadirWire?.descent?.state?.part ?? null };
  };
  L.spells.select(L.keyIndex('nadir'));
  N.step(0.3);
};

async function sandbox() {
  const { page, errors, close } = await openLab({ query: 'sandbox&q=low&sound=120', width: 960, height: 540 });
  const shot = (name) => page.screenshot({ path: resolve(out, `nadir-${name}.png`) });
  try {
    await page.evaluate(() => { const L = window.lab, s = L.world.start; L.teleport(s.x, s.z, s.x + Math.sin(s.yaw), s.z + Math.cos(s.yaw)); L.step(1 / 60, 20); });
    await page.evaluate(KIT);
    const before = await page.evaluate(() => window.N.held());
    const inHand = await page.evaluate(() => [window.lab.spells.selected, window.lab.keyIndex('nadir'), window.lab.nadir?.phase ?? 'none']);
    console.log(`load: ${before.programs.length} programs, ${before.textures} textures; Nadir ${inHand[1]} in hand ${inHand[0]}, ${inHand[2]}`);
    ok(inHand[0] === inHand[1] && inHand[1] >= 0, 'Nadir is a spell of the sandbox, and can be taken up');

    // ---- 1. a tap that is a leap: held 1.2 s, let go; it comes down where they look, 12 m on ----
    const tap = await page.evaluate(() => {
      const L = window.lab, N = window.N, n = L.nadir, at = N.place(12);
      N.lookAt(at); N.frames.length = 0; N.phases.length = 0;
      L.spells.press(); for (let i = 0; i < 72; i++) { N.step(1 / 60); N.watch(); }
      const W = +n.might.toFixed(2);
      L.spells.release();
      // (and the look kept on the mark as they go up and come down: where they look is where they land)
      const landed = N.until(() => { N.lookAt(at); N.watch(); return n.phase === 'after'; }, 8);
      for (let i = 0; i < 60 * 14 && n.phase !== 'idle'; i++) { N.step(1 / 60); N.watch(); }
      N.step(1.5);
      const frames = N.frames.slice();
      return { W, landed, phases: N.phases.join(' > '), blows: L.nadirWire.blows.slice(-1), got: N.dummy.got.slice(), frameMost: +Math.max(...frames).toFixed(1), frameMean: +(frames.reduce((a, b) => a + b, 0) / frames.length).toFixed(1), left: N.left() };
    });
    console.log(`tap: ${JSON.stringify(tap)}`);
    ok(tap.landed !== null && tap.phases.includes('rise'), 'a tap held 1.2 s is a leap, and comes down', tap.phases);
    ok(tap.got.some((g) => g.spell === 'nadir' && g.amount > 0), 'the leap\'s blow reaches the dummy', JSON.stringify(tap.got));
    const firstHeld = await page.evaluate(() => window.N.held());

    // ---- 2. the full cast: held through the gathering, up past the clouds, the look put on a dummy 30 m off, let go ----
    await page.evaluate(() => window.lab.step(1 / 60, 30));
    const shots = [];
    const full = async (name, at, still = true) => {
      await page.evaluate((d) => { const L = window.lab, N = window.N; N.place(d); N.lookAt(N.dummy.pos); N.frames.length = 0; N.phases.length = 0; L.spells.press(); }, at);
      await page.evaluate(() => { const N = window.N; for (let i = 0; i < 150; i++) { N.step(1 / 60); N.watch(); } });
      if (still) { await shot(`${name}-gather`); console.log(`  (as it is gathered: ${await page.evaluate(() => { const P = window.lab.summoner; return JSON.stringify({ life: P.life, knocked: P.knocked, felled: P.felled, grounded: window.lab.walker.grounded }); })})`); }
      const up = await page.evaluate(() => { const N = window.N, n = window.lab.nadir; return N.until(() => { N.watch(); return n.phase === 'aloft'; }, 8); });
      // (up there: the look put on the mark, and the circles written)
      await page.evaluate(() => { const N = window.N; for (let i = 0; i < 100; i++) { N.lookAt(N.dummy.pos); N.step(1 / 60); N.watch(); } });
      if (still) await shot(`${name}-aloft`);
      const high = await page.evaluate(() => window.lab.walker.feet.y - window.lab.world.ground(window.lab.walker.feet.x, window.lab.walker.feet.z));
      await page.evaluate(() => { const L = window.lab, N = window.N; N.lookAt(N.dummy.pos); L.spells.release(); for (let i = 0; i < 40; i++) { N.lookAt(N.dummy.pos); N.step(1 / 60); N.watch(); } });
      if (still) await shot(`${name}-dive`);
      const landed = await page.evaluate(() => { const N = window.N, n = window.lab.nadir; return N.until(() => { N.lookAt(N.dummy.pos); N.watch(); return n.phase === 'after'; }, 8); });
      if (still) { await page.evaluate(() => window.N.step(0.12)); await shot(`${name}-land`); await page.evaluate(() => window.N.step(2.2)); await shot(`${name}-after`); }
      return { up, high: +high.toFixed(1), landed };
    };
    const f1 = await full('full', 30);
    const f1r = await page.evaluate(() => {
      const L = window.lab, N = window.N, n = L.nadir;
      for (let i = 0; i < 60 * 16 && n.phase !== 'idle'; i++) { N.step(1 / 60); N.watch(); }
      // (its pillar goes out over a moment once it is over)
      N.step(1.5);
      const feet = L.walker.feet, d = Math.hypot(feet.x - N.dummy.pos.x, feet.z - N.dummy.pos.z);
      return { phases: N.phases.join(' > '), blows: L.nadirWire.blows.slice(-1), got: N.dummy.got.slice(), landedFromMark: +d.toFixed(1), frameMost: +Math.max(...N.frames).toFixed(1), frameMean: +(N.frames.reduce((a, b) => a + b, 0) / N.frames.length).toFixed(1), left: N.left() };
    });
    console.log(`full: ${JSON.stringify({ ...f1, ...f1r })}`);
    ok(f1.up !== null && f1.high > 80, 'held through, it takes them up past the clouds', `${f1.high} m up`);
    ok(f1.landed !== null && f1r.landedFromMark < 8, 'let go, they come down where they looked', `${f1r.landedFromMark} m from the mark`);
    ok(f1r.got.some((g) => g.spell === 'nadir' && g.amount >= 150), 'the great blow reaches the dummy, hard', JSON.stringify(f1r.got));
    ok(f1r.left.phase === 'idle' && f1r.left.shown.length === 0 && f1r.left.light === 0 && f1r.left.aloft === null && !f1r.left.ghost, 'over, nothing of it is left', JSON.stringify(f1r.left));
    // (and they stand up again: the dive tips their wizard face down, and it was once left so, walking about lying flat)
    const stood = await page.evaluate(() => { const L = window.lab, b = L.me?.body; if (!b) return null; L.step(1 / 60, 30); return { x: +b.rotation.x.toFixed(3), z: +b.rotation.z.toFixed(3) }; });
    ok(stood && Math.abs(stood.x) < 0.01 && Math.abs(stood.z) < 0.01, 'landed, their wizard stands upright again, not tipped as it dived', JSON.stringify(stood));

    // ---- ready before its first cast ----
    const after = await page.evaluate(() => window.N.held());
    const fresh = firstHeld.programs.filter((k) => !before.programs.includes(k));
    const freshNames = firstHeld.names.filter((_, i) => !before.programs.includes(firstHeld.programs[i]));
    console.log(`programs: load ${before.programs.length}, after the first cast ${firstHeld.programs.length}, after the second ${after.programs.length}; textures ${before.textures} > ${firstHeld.textures} > ${after.textures}`);
    if (freshNames.length) console.log(`  built during the first cast:\n    ${freshNames.join('\n    ')}`);
    ok(fresh.length === 0, 'nothing is built during its first cast', `${fresh.length} programs`);
    console.log(`frames: the leap's longest ${tap.frameMost} ms (mean ${tap.frameMean}); the full cast's longest ${f1r.frameMost} ms (mean ${f1r.frameMean})`);

    // ---- 3. the meadow put back (R) while it is under way: in the sky, and as it lands ----
    const resets = [];
    for (const when of ['aloft', 'dive', 'after']) {
      const r = await page.evaluate((when) => {
        const L = window.lab, N = window.N, n = L.nadir;
        N.step(3.2); N.place(25); N.lookAt(N.dummy.pos); L.spells.press();
        N.until(() => n.phase === 'aloft', 9);
        if (when !== 'aloft') { L.spells.release(); N.until(() => n.phase === when, 8); }
        const was = n.phase, sounding = L.sound?.nadirLive ?? null;
        N.step(0.1);
        L.resetMeadow(); L.spells.release(); N.step(0.25);
        return { when, was, sounding, left: N.left() };
      }, when);
      resets.push(r);
      console.log(`reset in ${r.was}: ${JSON.stringify(r)}`);
      const l = r.left;
      ok(r.was === when && l.phase === 'idle' && l.shown.length === 0 && l.light === 0 && l.view === 0 && l.aloft === null && !l.ghost && l.shock === 0 && l.push === 0 && !l.nova && !l.dust && l.pace === 1 && l.tip !== false && (!l.sound || (l.sound.voices === 0 && !l.sound.dive)),
        `R ${when === 'after' ? 'as it lands' : `while ${when}`}: nothing of it is left drawn, lit, sounding or holding them`, JSON.stringify(l));
    }
    // (with sound on, the page asks for the published recordings' list, which is not in the repo: that one 404 is not Nadir's)
    const missed = await page.evaluate(() => performance.getEntriesByType('resource').filter((e) => e.responseStatus === 404).map((e) => new URL(e.name).pathname));
    const aside = missed.every((p) => p.endsWith('/audio/manifest.json')) ? missed.length : 0;
    let n404 = 0;
    const own = errors.filter((e) => !(/status of 404/.test(e) && n404++ < aside));
    if (aside) console.log(`(not found: ${missed.join(', ')}: the published recordings' list, not in the repo; set aside)`);
    ok(own.length === 0, 'sandbox: no page errors', own.slice(0, 3).join(' | '));
    return { tap, full: { ...f1, ...f1r }, resets };
  } finally { await close(); }
}

// ---- Orvane called into the sandbox: the full cast at him ----
async function king() {
  const { page, errors, close } = await openLab({ query: 'sandbox&q=low', width: 960, height: 540 });
  try {
    await page.evaluate(() => window.H.place(28));
    await page.evaluate(KIT);
    const r = await page.evaluate(() => {
      const L = window.lab, N = window.N, n = L.nadir, K = L.kings.first, E = K.entity, hits = [];
      const t0 = E.takes.bind(E); E.takes = (h) => { if (h.spell === 'nadir') hits.push(Math.round(h.amount)); t0(h); };
      // (he is held where he stands while it is cast at him: what is measured is the blow, not his footwork)
      const at = E.pos.clone(), life0 = K.life;
      N.lookAt(at); L.spells.press();
      N.until(() => n.phase === 'aloft', 9);
      for (let i = 0; i < 60; i++) { E.pos.copy(at); N.lookAt(at); N.step(1 / 60); }
      L.spells.release();
      N.until(() => { E.pos.copy(at); N.lookAt(at); return n.phase === 'after'; }, 8);
      N.step(1);
      E.takes = t0;
      return { hits, life: +(life0 - K.life).toFixed(4), life0, blows: L.nadirWire.blows.slice(-1) };
    });
    console.log(`orvane: ${JSON.stringify(r)}`);
    ok(r.hits.length > 0 && r.life > 0, 'Orvane, called into the sandbox, takes the blow through the entities', `${r.hits.join(',')} dealt; life lost ${r.life}`);
    ok(errors.length === 0, 'orvane: no page errors', errors.slice(0, 3).join(' | '));
  } finally { await close(); }
}

// ---- a friend's page: what this page's Nadir says (src/far/nadir.js `watch`) played back at once into a second handler,
// as the friend's page would play it (`hear`, `update`): its copy goes as this one goes, comes down where it did, harms
// no one, carries no one of this page's, and is gone when put away ----
async function friend() {
  const { page, errors, close } = await openLab({ query: 'sandbox&q=low', width: 960, height: 540 });
  try {
    await page.evaluate(() => { const L = window.lab, s = L.world.start; L.teleport(s.x, s.z, s.x + Math.sin(s.yaw), s.z + Math.cos(s.yaw)); L.step(1 / 60, 20); });
    await page.evaluate(KIT);
    const r = await page.evaluate(() => {
      const L = window.lab, N = window.N, n = L.nadir, T = L.THREE, def = L.nadirWire.far;
      const said = [], heard = [], scene = { air: L.air, world: L.world, fx: L.fx, fire: L.fire, ruin: L.ruin, scene: L.scene, camera: L.camera, heard: () => {} };
      const friendPos = L.walker.feet.clone(), cues = [];
      const ctx = (mods) => ({ mods, friend: () => ({ friendPos }), scene, cue: (what) => cues.push(what), camera: L.camera, get eye() { return L.camera.position; }, say: (e, at, more = {}) => said.push({ k: 'sb:far', s: 'nadir', e, ...(at ? { at: [at.x, at.y, at.z] } : {}), ...more }), make: (create, opts = {}) => create({ ...scene, ...opts }) });
      const mine = def.create(ctx({ nadir: n, walker: L.walker })), theirs = def.create(ctx({}));
      theirs.join(); mine.join();
      const seen = { white: 0, shock: 0, shake: 0 }, phases = [];
      const see = (o) => { seen.white = Math.max(seen.white, o.white ?? 0); seen.shock = Math.max(seen.shock, o.shockP ?? 0); seen.shake = Math.max(seen.shake, o.shake ?? 0); };
      const tick = (look = null) => {
        if (look) N.lookAt(look);
        N.step(1 / 60); mine.watch(1 / 60);
        if (n.phase === 'form' || n.phase === 'idle') friendPos.copy(L.walker.feet);
        while (said.length) { const m = said.shift(); heard.push(m.e); theirs.hear({ ...m, at: m.at ? new T.Vector3(...m.at) : null }); }
        theirs.update(1 / 60, 1 / 60, see);
        const p = theirs.state.phase; if (phases.at(-1) !== p) phases.push(p);
      };
      for (let i = 0; i < 6; i++) tick();
      const at = N.place(30), blows0 = L.nadirWire.blows.length; N.lookAt(at); L.spells.press();
      for (let i = 0; i < 60 * 9 && n.phase !== 'aloft'; i++) tick(at);
      const highHere = theirs.state.aloft;
      for (let i = 0; i < 90; i++) tick(at);
      L.spells.release();
      let G = null;
      for (let i = 0; i < 60 * 8 && !(n.phase === 'after' && theirs.state.landed >= 1); i++) { tick(at); if (!G && n.phase === 'after') G = n.ground.clone(); }
      const C = theirs.copy.ground.clone();
      for (let i = 0; i < 60 * 3; i++) tick();
      const walkerHeld = L.walker.aloft ?? null;
      // (and taken up again, and put away in the sky: nothing of the copy is left)
      for (let i = 0; i < 60 * 12 && (n.phase !== 'idle' || theirs.state.phase !== 'idle'); i++) tick();
      N.step(3.2); L.spells.press();
      for (let i = 0; i < 60 * 9 && theirs.state.phase !== 'aloft'; i++) tick(at);
      const was = theirs.state.phase;
      theirs.clear(); L.resetMeadow(); L.spells.release();
      for (let i = 0; i < 10; i++) tick();
      const left = theirs.copy.drawn.filter((m) => m.visible).length;
      return { heard: [...new Set(heard)].join(' '), phases: phases.join(' > '), highHere, apart: G && C ? +Math.hypot(G.x - C.x, G.z - C.z).toFixed(1) : null, seen: { white: +seen.white.toFixed(2), shock: +seen.shock.toFixed(2), shake: +seen.shake.toFixed(2) }, got: N.dummy.got.length, mineLanded: L.nadirWire.blows.length - blows0, walkerHeld, cues: [...new Set(cues)].join(' '), was, left, state: theirs.state };
    });
    console.log(`friend: ${JSON.stringify(r)}`);
    ok(/begin/.test(r.heard) && /rise/.test(r.heard) && /dive/.test(r.heard), 'this page says it as it goes: begin, rise, dive', r.heard);
    ok(['form', 'rise', 'aloft', 'dive', 'after'].every((p) => r.phases.includes(p)), 'the friend\'s copy goes as it goes', r.phases);
    ok(r.highHere > 80, 'up past the clouds there too', String(r.highHere));
    ok(r.apart !== null && r.apart < 6, 'and comes down where it came down here', `${r.apart} m apart`);
    ok(r.mineLanded >= 1 && r.got === r.mineLanded, 'the copy harms no one (what the dummy took is this page\'s own blows)', `${r.got} taken, ${r.mineLanded} landed here`);
    ok(r.walkerHeld === null, 'and carries no one of this page\'s');
    ok(!/nadirBrink|nadirForm|nadirClear|nadirDive/.test(r.cues), 'only what is heard from far off is heard of it', r.cues);
    ok(r.was === 'aloft' && r.left === 0 && r.state.phase === 'idle', 'put away in the sky, nothing of the copy is left', JSON.stringify({ was: r.was, left: r.left }));
    ok(errors.length === 0, 'friend: no page errors', errors.slice(0, 3).join(' | '));
  } finally { await close(); }
}

if (!skip.includes('sandbox')) await sandbox();
if (!skip.includes('friend')) await friend();
if (!skip.includes('king')) await king();
console.log(bad ? `${bad} FAILED` : 'all ok');
process.exit(bad ? 1 : 0);
