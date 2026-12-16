// Stills of the Warden in the game itself, each from a fixed place about him, laid out as one sheet: how he is seen as he
// is played (from behind), and from the front, the side and near, standing and in his moves.
//   CHROME=... node tools/warden-look.mjs <out folder> [--dist dist] [--only play,front,...] [--size 900x1100] [--q high]
//   [--query &body=erebus] (more of the address: `&body=erebus` dresses him as Erebus, to look at that body)
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { openLab } from './serve-lab.mjs';

const args = process.argv.slice(2), flag = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const out = resolve(args[0] ?? 'shots/warden'), [W, H] = flag('size', '900x1100').split('x').map(Number);
mkdirSync(out, { recursive: true });
// (around: the eye's place about him, degrees from straight before him toward his left; from: how far (m); up: its height;
// at: the height it looks at; show: a recorded move by its name, at a moment (s); drive: what he is told instead)
const SHOTS = {
  front: { around: 0, from: 3.6, up: 1.15, at: 0.98, fov: 34 }, three: { around: 35, from: 3.6, up: 1.3, at: 0.98, fov: 34 }, side: { around: 90, from: 3.6, up: 1.15, at: 0.98, fov: 34 },
  back: { around: 180, from: 3.6, up: 1.3, at: 0.98, fov: 34 }, back3: { around: 215, from: 3.6, up: 1.5, at: 0.98, fov: 34 }, right: { around: -55, from: 3.6, up: 1.2, at: 0.98, fov: 34 },
  bust: { around: 18, from: 1.35, up: 1.62, at: 1.56, fov: 32 }, face: { around: 0, from: 0.95, up: 1.62, at: 1.64, fov: 26 }, bustback: { around: 160, from: 1.5, up: 1.7, at: 1.5, fov: 32 }, belt: { around: 12, from: 1.5, up: 1.05, at: 1.0, fov: 32 },
  run: { around: 60, from: 3.6, up: 1.1, at: 0.95, fov: 36, show: ['standing run forward', 0.2] }, runback: { around: 195, from: 3.6, up: 1.5, at: 0.95, fov: 36, show: ['standing sprint forward', 0.33] },
  cut: { around: 25, from: 3.8, up: 1.2, at: 1.05, fov: 36, show: ['standing 1h magic attack 01', 0.84] }, gather: { around: -20, from: 3.8, up: 1.0, at: 1.1, fov: 38, show: ['standing 2h magic attack 01', 1.05] },
  dash: { around: 100, from: 3.8, up: 1.0, at: 0.85, fov: 36, show: ['warden dash', 0.2] }, float: { around: 30, from: 3.8, up: 0.9, at: 1.0, fov: 36, show: ['warden float', 0.7] },
  world: { around: 10, from: 4, up: 0.9, at: 1.1, fov: 40, show: ['warden world', 1.4] }, palm: { around: 40, from: 3.4, up: 0.9, at: 0.6, fov: 36, show: ['warden palm', 2] }, void: { around: 10, from: 3.4, up: 1.2, at: 1.1, fov: 34, show: ['warden void', 2] },
};
const only = flag('only', Object.keys(SHOTS).join(',')).split(',');
const { page, errors, close } = await openLab(`?capture&nopad&nomusic&sandbox&q=${flag('q', 'high')}${flag('query', '')}`, { dist: flag('dist', 'dist'), size: [W, H] });
try {
  await page.evaluate(() => {
    const L = window.lab; L.begin(); L.renderer.setAnimationLoop(null);
    document.querySelectorAll('body > div:not(#view)').forEach((e) => { e.style.display = 'none'; });
    L.setInput(() => ({ move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard' }));
    const w = L.world.way, q = w[Math.floor(w.length * 0.3)], s = L.air.uniforms.uSun.value; L.teleport(q[0], q[1], q[0] + s.x + 0.5, q[1] + s.z);
    L.step(1 / 60, 90);
  });
  if (only.includes('play') || !args.includes('--only')) await page.screenshot({ path: `${out}/play.png` });
  for (const name of only.filter((n) => SHOTS[n])) {
    await page.evaluate(([S]) => {
      const L = window.lab, me = L.me, p = me.body.position, yaw = me.body.rotation.y, a = yaw + (S.around * Math.PI) / 180, gy = p.y;
      me.show(S.show?.[0] ?? null, S.show?.[1] ?? 0);
      L.view([p.x + Math.sin(a) * S.from, gy + S.up, p.z + Math.cos(a) * S.from], [p.x, gy + S.at, p.z]);
      L.world.fov = S.fov;
      L.step(1 / 60, 40);
    }, [SHOTS[name]]);
    await page.screenshot({ path: `${out}/${name}.png` });
  }
  if (errors.length) console.log('page errors:', errors.slice(0, 4).join(' | '));
} finally { await close(); }
const made = ['play', ...only].filter((n, i, a) => a.indexOf(n) === i && (n !== 'play' || only.includes('play') || !args.includes('--only')));
const cols = Math.min(5, made.length), rows = Math.ceil(made.length / cols), w = Number(flag('cell', 420)), h = Math.round((w * H) / W);
execFileSync('ffmpeg', ['-y', '-v', 'error', ...made.flatMap((n) => ['-i', `${out}/${n}.png`]), '-filter_complex', `${made.map((_, i) => `[${i}]scale=${w}:${h}[a${i}]`).join(';')};${made.map((_, i) => `[a${i}]`).join('')}xstack=inputs=${made.length}:layout=${made.map((_, i) => `${(i % cols) * w}_${Math.floor(i / cols) * h}`).join('|')}:fill=black`, '-frames:v', '1', `${out}/sheet.jpg`]);
console.log(`${out}/sheet.jpg (${cols} x ${rows}): ${made.join(' ')}`);
