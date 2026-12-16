// The new boss loadouts' foundation against the real Orvane, in the built page (dist/), headless: in a Boss Mode load
// (?boss=orvane) Earth's pillars reach him tagged 'stone', twice as hard and with twice the posture of the sandbox's
// (BOSS_TUNING.hits); under the Gaze's press he is slowed (pace ≤ 0.7) and a beat breaks his balance twice as fast;
// a Rend met by a Ward sphere raised just before it arrives goes back (a deflect, +12 posture), one raised a second
// early only stops it; and in the sandbox (?king) the same Earth reaches him untagged, as it always did.
// (boss-loadouts DESIGN §9 Steps 2-4.) Run under the Chrome lock.
//   CHROME=... node tools/loadouts-plumbing-check.mjs
import { openLab } from './king-harness.mjs';

let bad = 0;
const ok = (cond, what, more = '') => { console.log(`${cond ? 'ok  ' : 'FAIL'} ${what}${more ? `  ${more}` : ''}`); if (!cond) bad++; };

// ---- Boss Mode ----
{
  const { page, errors, close } = await openLab({ query: 'boss=orvane&q=low' });
  try {
    const r = await page.evaluate(async () => {
      const L = window.lab, H = window.H, F = L.bossFight, out = {};
      // (whoever plays is not felled here: what he does to them is not what is being tried)
      L.summoner.takes = () => {};
      F.enter('orvane', 'normal', { ceremony: false });
      for (let i = 0; i < 600 && F.phase !== 'fight'; i++) L.step(1 / 60);
      out.phase = F.phase;
      const K = L.kings.first, E = K.entity, seen = [];
      const t0 = E.takes.bind(E); E.takes = (h) => { seen.push(h.phenomenon ?? null); t0(h); };
      // (set 14 m before them, and looked at)
      const place = (d) => { const f = L.walker.feet, a = L.walker.yaw; E.pos.set(f.x + Math.sin(a) * d, E.pos.y, f.z + Math.cos(a) * d); H.face(); };
      // Earth, cast for real: its pillars find him, tagged
      place(14);
      H.cast('earth', 1.2, 2.5);
      out.earthTags = [...new Set(seen)];
      out.earthCasts = F.tally.casts.earth ?? 0;
      // posture of a volley of 8 pillars, each as a pillar's blow reaches him (his takes, its guard from Boss Mode, not
      // his own guard, which a pillar from under him may or may not meet), tagged and not
      const volley = (tag) => {
        K.test.set({ posture: 0 }); L.step(1 / 60);
        const before = K.test.posture;
        for (let i = 0; i < 8; i++) K.test.take({ kind: 'blow', amount: 24, from: 'player', phenomenon: tag });
        return K.test.posture - before;
      };
      out.stone = volley('stone'); F.rail.clear(); L.step(1 / 60, 200);
      out.plain = volley(null); F.rail.clear(); L.step(1 / 60, 200);
      // the Gaze: 4 beats under the eyes, each pressing him as main.js does
      K.test.set({ posture: 0 }); L.step(1 / 60);
      const g0 = K.test.posture;
      for (let i = 0; i < 4; i++) { E.status.pressed(0.6, 1.1); K.test.take({ kind: 'blow', amount: 20, from: 'player', phenomenon: 'gaze' }); L.step(1 / 60, 6); }
      out.gaze = K.test.posture - g0; out.pace = E.status.pace;
      L.step(1 / 60, 150); out.paceAfter = E.status.pace;
      F.rail.clear();
      // a Rend, met by the shield (shield.js), with Fire in hand: raised `at` s before it arrives, and held
      L.spells.select(L.keyIndex('fire')); L.step(1 / 60, 30);
      // (the right button, read from the input each frame)
      let right = false;
      L.setInput(() => ({ move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: right, guard: right, other: false, jump: false, look: { x: H.look, y: 0 }, zoom: 0, device: 'keyboard' }));
      const said = []; const offs = ['deflect', 'warded'].map((e) => L.feelBus.on(e, (d) => said.push(`${e}:${d.how ?? d.shot}`)));
      const rend = (at) => {
        H.place(12); L.step(1 / 60, 420); H.face(); // (called up afresh before them, as the checks do; the shield's own wait gone)
        const d0 = F.tally.deflects, p0 = K.test.posture;
        // (raised a second early: before his Rend is even thrown, its flight being shorter than that)
        let raised = false, flew = false, raisedAt = -1, t = 0;
        if (at >= 1) { right = true; L.step(1 / 60); raised = L.shield.up; raisedAt = 0; L.step(1 / 60, Math.round((at - 0.5) * 60)); t = at - 0.5; }
        K.test.begin({ move: 'rend', count: 1 });
        for (let i = 0; i < 480; i++) {
          // (asked again if he was busy with something of his own and threw nothing)
          if (!flew && i > 0 && i % 60 === 0) K.test.begin({ move: 'rend', count: 1 });
          const s = K.shots.list().find((x) => x.kind === 'rend');
          if (s) flew = true;
          if (s && !raised && s.eta <= at) { raised = !L.shield.up; right = true; raisedAt = t; }
          L.step(1 / 60); t += 1 / 60;
            if (flew && !s && raised) { L.step(1 / 60, 60); break; }
        }
        right = false; L.step(1 / 60, 2);
        return { flew, raised, before: +(t - raisedAt).toFixed(2), deflects: F.tally.deflects - d0, posture: K.test.posture - p0, said: said.splice(0) };
      };
      out.sharp = rend(0.1);
      out.early = rend(1.0);
      out.tally = { ...F.tally.casts };
      offs.forEach((o) => o());
      return out;
    });
    ok(r.phase === 'fight', 'Boss Mode: the fight is on');
    ok(r.earthTags.includes('stone') && !r.earthTags.includes(null), 'Earth, cast at him, reaches him tagged stone', JSON.stringify(r.earthTags));
    ok(r.earthCasts === 1, 'Earth counted once by castWatch', String(r.earthCasts));
    ok(r.stone > 1.8 * r.plain && r.stone < 2.2 * r.plain, `stone posture ×2 his sandbox amount (${r.stone.toFixed(1)} vs ${r.plain.toFixed(1)})`);
    ok(r.stone >= 35 && r.stone <= 50, `a volley of 8 pillars: 35-50 posture (${r.stone.toFixed(1)})`);
    ok(r.pace <= 0.7, `under the Gaze he is slowed (pace ${r.pace.toFixed(2)}), and then not (${r.paceAfter.toFixed(2)})`, '');
    ok(r.paceAfter > 0.95, 'the press lifts');
    ok(r.gaze >= 28 && r.gaze <= 45, `4 Gaze beats under the eyes: about 36 posture (${r.gaze.toFixed(1)})`);
    ok(r.sharp.flew && r.sharp.raised && r.sharp.deflects === 1 && r.sharp.posture >= 11, `the shield raised 0.1 s before the Rend sends it back: a deflect, +12 posture ${JSON.stringify(r.sharp)}`);
    ok(r.early.flew && r.early.raised && r.early.deflects === 0 && r.early.said.includes('warded:rend'), `held from about 1 s early it only stops it: no deflect ${JSON.stringify(r.early)}`);
    ok(errors.length === 0, 'no errors in the page', errors.slice(0, 3).join(' | '));
  } finally { await close(); }
}
// ---- the sandbox: Earth as it always was ----
{
  const { page, errors, close } = await openLab({ query: 'king&q=low' });
  try {
    const r = await page.evaluate(() => {
      const L = window.lab, H = window.H, K = L.kings.first, E = K.entity, seen = [];
      L.summoner.takes = () => {};
      H.place(14);
      const t0 = E.takes.bind(E); E.takes = (h) => { seen.push(h.phenomenon ?? null); t0(h); };
      H.cast('earth', 1.2, 2.5);
      return { tags: [...new Set(seen)], hits: seen.length, oneWay: L.spells && window.lab.intercept == null };
    });
    ok(r.hits > 0 && r.tags.length === 1 && r.tags[0] === null, `sandbox: Earth reaches him untagged (${r.hits} hits)`, JSON.stringify(r.tags));
    ok(errors.length === 0, 'sandbox: no errors in the page', errors.slice(0, 3).join(' | '));
  } finally { await close(); }
}
console.log(bad ? `${bad} FAILED` : 'all ok');
process.exit(bad ? 1 : 0);
