// Clean stills of Orvane for the game's cover (2560 x 1440, nothing written over them), which Patch's cover generation paints
// from: him on his wings under his eclipse; the Warden facing him across the poppies; and his mask, near.
//   CHROME=... node tools/king-cover-stills.mjs [--size 2560] [--only hero,face-off,mask] [--out shots/work/cover]
// Runs dist/ (npm run build first), headless and muted, the clock stepped by hand. Everything in them is the game's own.
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { openLab } from './serve-lab.mjs';

const args = process.argv.slice(2), flag = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const W = Number(flag('size', 2560)), out = resolve(flag('out', 'shots/work/cover')), only = flag('only', 'hero,face-off,mask').split(','); mkdirSync(out, { recursive: true });
// (`dist`: him from the Warden; `t`: how far into his ascent. The eye and what it looks at: along the way to him, across it to the right, over the ground)
const SHOTS = {
  hero: { dist: 12, t: 0.5, hide: true, eye: [6.6, -0.5, 0.55], at: [12, 0.2, 3.1], fov: 50 },
  'face-off': { dist: 5.4, t: 0, eye: [-2.7, 1.35, 1.0], at: [5.4, 0.55, 2.75], fov: 50 },
  mask: { dist: 12, t: 0, hide: true, eye: [9.6, -0.8, 2.5], at: [12, 0, 2.95], fov: 34 },
};
const { page, errors, close } = await openLab('?capture&nopad&nomusic&nosound&q=high', { size: [W, Math.round((W * 9) / 16)] });
try {
  console.log(await page.evaluate(async () => {
    const L = window.lab; L.begin?.(); L.renderer.setAnimationLoop(null); await L.kings.whenReady; L.summoner.takes = () => {};
    L.setInput(() => ({ move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, jumpHeld: false, dash: false, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard' }));
    const u = L.air.uniforms.uSun.value, yaw = Math.atan2(u.x, u.z), s = L.world.start; const left = 9; window.S = { x: s.x - 42 + Math.cos(yaw) * left, z: s.z - 8 - Math.sin(yaw) * left, yaw }; // (out of the trees)
    L.third = true; L.teleport(S.x, S.z, S.x + Math.sin(yaw), S.z + Math.cos(yaw)); L.step(1 / 60, 10);
    L.kings.first.summon(L.walker.feet, yaw, { skip: true, mood: 0.95 }); L.kings.first.passive = true; L.step(1 / 60, 240);
    const big = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0]; big.id ||= 'stagecanvas';
    const st = document.createElement('style'); st.textContent = `body *{visibility:hidden!important}#${big.id}{visibility:visible!important}`; document.head.appendChild(st);
    return `the sun: ${(Math.asin(u.y / u.length()) * 57.3).toFixed(0)} degrees up`;
  }));
  for (const name of only) {
    await page.evaluate((v) => {
      const L = window.lab, K = L.kings.first, { x, z, yaw } = S, f = [Math.sin(yaw), Math.cos(yaw)], r = [-f[1], f[0]], to = (a, b) => [x + f[0] * a + r[0] * b, z + f[1] * a + r[1] * b];
      L.air.held = false; L.teleport(x, z, x + f[0], z + f[1]); const put = () => { const [px, pz] = to(v.dist, 0); K.entity.pos.x = px; K.entity.pos.z = pz; };
      put(); L.step(1 / 60, 120); put(); L.step(1 / 60, 20);
      if (v.t) { K.test.set({ phase: 2, ce: 100, posture: 0 }); K.test.begin({ move: 'ascend' }); L.step(1 / 60, Math.round(v.t * 60)); }
      const g = (a, b) => L.world.ground(...to(a, b)), [ex, ez] = to(v.eye[0], v.eye[1]), [ax, az] = to(v.at[0], v.at[1]), P = K.entity.pos;
      L.third = !v.hide; if (L.wizard?.group) L.wizard.group.visible = false;
      const c = L.camera; c.fov = v.fov; L.view([ex, Math.max(g(v.eye[0], v.eye[1]) + 0.35, g(v.eye[0], v.eye[1]) + v.eye[2]), ez], [ax, L.world.ground(P.x, P.z) + v.at[2], az]); c.fov = v.fov; c.updateProjectionMatrix(); window.K0 ??= L.air.uniforms.uAirK.value; L.air.held = true; L.air.uniforms.uAirK.value = K0 * 0.3; /* (less haze than is played in: what is near is to be seen plainly) */ L.step(0, 1);
    }, SHOTS[name]);
    await page.screenshot({ path: resolve(out, `${name}.png`) }); console.log(name);
  }
  if (errors.length) console.log('page errors:', errors.slice(0, 3));
} finally { await close(); }
