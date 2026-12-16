// The Bosses page's figures (public/ui/stage-*.webp, drawn by src/boss-stage.js): each boss's own body, posed by the
// game, taken out of the meadow and lit alone, from low. Two passes of each: what he looks like, and which way each bit
// of him faces (so the page can move a light over him).
//   CHROME=... node tools/boss-stills.mjs [--only hyperion,orvane,mahoraga,erebus] [--size 2048] [--out shots/work/stage]
//   python tools/boss-stills.py                   (then: grades them, and writes the WebPs)
//   (--only orvane-face,orvane-medal,orvane-body, then python tools/king-ink.py: Orvane's medallion and his page of the book)
//   (--only erebus-face,erebus-medal,erebus-body --out shots/work/erebus-art, then python tools/erebus-ink.py: Erebus's)
// Runs dist/ (npm run build first), headless and muted, the clock stepped by hand. Writes <id>.{rgba,nrm}: half
// floats, linear, premultiplied, bottom row first.
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { openLab } from './serve-lab.mjs';

const args = process.argv.slice(2), flag = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const size = Number(flag('size', 2048)), out = resolve(flag('out', 'shots/work/stage')); mkdirSync(out, { recursive: true });
const only = flag('only', 'hyperion,orvane,mahoraga,erebus').split(',');

const HELP = () => {
  const L = window.lab, T = L.THREE;
  window.H = {
    start() { L.begin?.(); L.renderer.setAnimationLoop(null); L.third = true;
      L.setInput(() => ({ move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, jumpHeld: false, dash: false, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard' })); },
    // `keep`: what is drawn; he stands at `p` facing `yaw`. The eye: `ang` about him, `d` off, `up` over his feet, looking
    // at `at` over them. `lights`: [angle about him, height, colour, intensity]
    shoot({ keep, p, yaw, ang, d, up, at, side = 0, fov = 26, lights = [], size }) {
      const on = new Set(); for (const o of keep) { o.traverse((c) => on.add(c)); for (let q = o; q; q = q.parent) on.add(q); }
      const was = []; L.scene.traverse((o) => { if (o !== L.scene && (o.isMesh || o.isPoints || o.isLine || o.isSprite || o.isLight) && !on.has(o)) { was.push([o, o.layers.mask]); o.layers.mask = 0; } });
      const rig = new T.Group();
      for (const [a, h, color, k] of lights) { const l = new T.DirectionalLight(color, k); l.position.set(p.x + Math.sin(yaw + a) * 10, p.y + h, p.z + Math.cos(yaw + a) * 10); l.target.position.set(p.x, p.y, p.z); rig.add(l, l.target); }
      L.scene.add(rig);
      const c = new T.PerspectiveCamera(fov, 1, 0.1, 200), a = yaw + ang, rx = Math.cos(a), rz = -Math.sin(a);
      c.position.set(p.x + Math.sin(a) * d + rx * side, p.y + up, p.z + Math.cos(a) * d + rz * side); c.lookAt(p.x + rx * side, p.y + at, p.z + rz * side); c.updateMatrixWorld(); L.scene.updateMatrixWorld(true);
      const R = L.renderer, rt = new T.WebGLRenderTarget(size, size, { type: T.HalfFloatType, samples: 8 });
      const auto = R.autoClear, sh = R.shadowMap.enabled; R.autoClear = true;
      const pass = (over) => {
        L.scene.overrideMaterial = over; R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(); R.render(L.scene, c); L.scene.overrideMaterial = null;
        const px = new Uint16Array(size * size * 4); R.readRenderTargetPixels(rt, 0, 0, size, size, px);
        const b = new Uint8Array(px.buffer); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode.apply(null, b.subarray(i, i + 32768)); return btoa(s);
      };
      const r = { rgba: pass(null), nrm: pass(new T.MeshNormalMaterial()) };
      R.setRenderTarget(null); R.autoClear = auto; L.scene.remove(rig); for (const [o, m] of was) o.layers.mask = m; rt.dispose();
      return r;
    },
  };
};
const BOSS = {
  hyperion: {
    query: 'sandbox&sun',
    setup: async () => {
      const L = window.lab; await L.wakeSuns(); H.start();
      const s = L.world.start, was = new Set(L.scene.children), vis = new Map(L.scene.children.map((o) => [o, o.visible])); L.step(1 / 60, 5);
      L.suns.summon({ x: s.x + 5, z: s.z + 5 }, 0); L.step(1 / 60, 12);
      const t = L.suns.titan; // (his body and the sun itself; the glow about it is the page's)
      window.B = { keep: L.scene.children.filter((o) => o.visible && (!was.has(o) || !vis.get(o)) && (o.isGroup || /Sphere|Icosa/.test(o.geometry?.type ?? ''))), p: { x: t.at.x, y: t.at.y ?? L.ground(t.at.x, t.at.z), z: t.at.z }, yaw: 0 };
    },
    lights: [[0.3, 10, 0xffffff, 0.7]],
    view: { ang: 0.32, d: 30, up: 3, at: 16.2, fov: 31 },
  },
  orvane: {
    query: 'sandbox',
    setup: async () => {
      const L = window.lab; H.start(); await L.kings.whenReady; L.step(1 / 60, 5);
      L.kings.first.summon(L.walker.feet, L.walker.yaw, { skip: true, mood: 0.95 }); for (let i = 0; i < 130; i++) L.step(1 / 60); // (floating, his wings half open, his hands down)
      const K = L.kings.first, m = K.bodyMesh; let g = m; while (g.parent && g.parent !== L.scene) g = g.parent;
      window.B = { keep: [g], p: K.entity.pos.clone().setY(K.entity.pos.y + (m.userData.body.float?.h ?? 0)), yaw: Math.atan2(L.walker.feet.x - K.entity.pos.x, L.walker.feet.z - K.entity.pos.z) };
    },
    lights: [[0.3, 10, 0xffffff, 0.7]],
    view: { ang: 0.3, d: 4.5, up: 0.75, at: 2.27, fov: 31 },
  },
  mahoraga: {
    query: 'noruin&shot&nostaff&first&asleep',
    setup: async () => {
      const L = window.lab, T = L.THREE, s = L.world.start, b = L.lookMahoraga(); H.start(); L.step(1 / 60, 5);
      const x = s.x + Math.sin(s.yaw) * 12, z = s.z + Math.cos(s.yaw) * 12, y = L.world.ground(x, z), yaw = s.yaw + Math.PI;
      const S = 3.0, sy = Math.sin(yaw), cy = Math.cos(yaw), foot = (k) => new T.Vector3(x + cy * 0.15 * k * S, y + 0.095 * S, z - sy * 0.15 * k * S);
      b.pose({ at: { x, y, z }, yaw, hips: [0, -0.03, 0], spine: [5, 0, 0], chest: [5, 0, 0], upper: [7, 0, 0], neck: [14, 0, 0], head: [-10, 0, 0],
        armL: { at: [0.4, 0.86, 0.12], bend: [0.4, 0, -1] }, armR: { at: [-0.4, 0.86, 0.14], bend: [-0.4, 0, -1] }, legL: { at: foot(1) }, legR: { at: foot(-1) } });
      b.wheelPivot.position.copy(b.at('HeadEnd')).add(new T.Vector3(0, 1.0, 0)); b.wheelPivot.rotation.set(0.18, 0, 0); L.step(1 / 60, 1);
      // (his wheel is faceted in the game, which shows this large: here each face's edge is smoothed into the next, its real corners kept)
      b.wheelPivot.traverse((o) => {
        const P = o.geometry?.attributes?.position, N = o.geometry?.attributes?.normal; if (!P || !N || o.geometry.index) return;
        const at = new Map(), key = (i) => [P.getX(i), P.getY(i), P.getZ(i)].map((v) => Math.round(v * 2e3)).join(), was = N.array.slice();
        for (let i = 0; i < P.count; i++) { const k = key(i); if (!at.has(k)) at.set(k, []); at.get(k).push(i); }
        for (const same of at.values()) for (const i of same) { const s = [0, 0, 0]; for (const j of same) { let d = 0; for (let k = 0; k < 3; k++) d += was[i * 3 + k] * was[j * 3 + k]; if (d > 0.7) for (let k = 0; k < 3; k++) s[k] += was[j * 3 + k]; } const l = Math.hypot(...s) || 1; N.setXYZ(i, s[0] / l, s[1] / l, s[2] / l); }
        N.needsUpdate = true;
      });
      window.B = { keep: [b.root, b.wheelPivot], p: { x, y, z }, yaw };
    },
    lights: [[0.3, 10, 0xffffff, 0.7]],
    view: { ang: 0.4, d: 9.2, up: 2, at: 4.85, fov: 31 },
  },
};
BOSS.erebus = {
  // (his body (public/erebus) on the player's figure, held in his float, in the night's paint as his fight paints it
  // (night.js `nightPaint`, its rule written again here))
  query: 'sandbox&body=erebus',
  setup: async () => {
    const L = window.lab; H.start(); L.step(1 / 60, 5);
    const me = L.me, lerp = (a, b, t) => a + (b - a) * t;
    me.show('warden float', 0.75); L.step(1 / 60, 2);
    me.body.traverse((o) => {
      const own = o.isMesh ? o.material?.own : null; if (!own || own.night) return; own.night = true;
      const im = own.tFigure.value.image, cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height;
      const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const px = g.getImageData(0, 0, cv.width, cv.height), d = px.data;
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], gr = d[i + 1], b = d[i + 2], t = Math.pow((0.3 * r + 0.5 * gr + 0.2 * b) / 255, 1.25);
        let R1 = lerp(lerp(9, 214, t), r * 0.8, 0.12), G1 = lerp(lerp(6, 196, t), gr * 0.6, 0.12), B1 = lerp(lerp(7, 190, t), b * 0.55, 0.12);
        if (b > r * 1.08 && b > gr * 1.15) { R1 *= 0.34; G1 *= 0.2; B1 *= 0.22; }
        if (r > 110 && r > gr * 1.7 && r > b * 1.5) { R1 = 255; G1 = 38; B1 = 24; }
        d[i] = R1; d[i + 1] = G1; d[i + 2] = B1;
      }
      g.putImageData(px, 0, 0); const was = own.tFigure.value, tex = new L.THREE.CanvasTexture(cv);
      for (const k of ['flipY', 'colorSpace', 'wrapS', 'wrapT', 'channel']) tex[k] = was[k];
      own.tFigure.value = tex; own.uCharge.value = 0; // (his red edge is the stage's own: here, only what he is painted)
    });
    me.body.traverse((o) => { if (o.isMesh && !o.material?.own) o.visible = false; }); // (no staff: his hands are his weapons)
    L.step(1 / 60, 1);
    // (posed over his float as blendi's card has him: his right fist raised by his head, the elbow out; his left drawn
    // in before him, clenched; both hands fists. Each bone turned so that it points the way asked, in his own frame)
    const T = L.THREE, bones = {}; me.body.traverse((o) => { if (o.isBone) bones[o.name] = o; });
    const qBody = me.body.getWorldQuaternion(new T.Quaternion());
    const aim = (name, child, x, y, z) => {
      const b = bones[name], c = bones[child]; if (!b || !c) return; me.body.updateMatrixWorld(true);
      const at = b.getWorldPosition(new T.Vector3()), cur = c.getWorldPosition(new T.Vector3()).sub(at).normalize(), want = new T.Vector3(x, y, z).normalize().applyQuaternion(qBody);
      const w = b.getWorldQuaternion(new T.Quaternion()), p = b.parent.getWorldQuaternion(new T.Quaternion());
      b.quaternion.copy(p.invert().multiply(new T.Quaternion().setFromUnitVectors(cur, want).multiply(w)));
    };
    aim('RightArm', 'RightForeArm', -0.9, 0.32, 0.12); aim('RightForeArm', 'RightHand', -0.12, 1, 0.22); aim('RightHand', 'RightHandMiddle1', -0.05, 1, 0.3);
    aim('LeftArm', 'LeftForeArm', 0.62, -0.62, 0.3); aim('LeftForeArm', 'LeftHand', -0.35, 0.05, 0.95); aim('LeftHand', 'LeftHandMiddle1', -0.45, 0.0, 0.9);
    // (his legs trail under him to their points, one drawn back at the knee)
    aim('LeftUpLeg', 'LeftLeg', 0.12, -1, 0.3); aim('LeftLeg', 'LeftFoot', 0.06, -0.75, -0.65); aim('LeftFoot', 'LeftToeBase', 0.05, -1, -0.35);
    aim('RightUpLeg', 'RightLeg', -0.1, -1, -0.08); aim('RightLeg', 'RightFoot', -0.04, -1, 0.05); aim('RightFoot', 'RightToeBase', -0.03, -1, 0.3);
    for (const [S, k] of [['Left', -1], ['Right', 1]]) for (const f of ['Index', 'Middle', 'Ring', 'Pinky']) for (let i = 1; i <= 3; i++) {
      const b = bones[`${S}Hand${f}${i}`]; if (b) b.quaternion.setFromEuler(new T.Euler(0, 0, k * (i === 1 ? 1.35 : 1.5)));
    }
    for (const S of ['Left', 'Right']) { const b = bones[`${S}HandThumb2`]; if (b) b.quaternion.multiply(new T.Quaternion().setFromEuler(new T.Euler(0, S === 'Left' ? 0.6 : -0.6, 0))); }
    me.body.updateMatrixWorld(true);
    window.B = { keep: [me.body], p: me.body.position.clone(), yaw: me.body.rotation.y };
  },
  lights: [[0.3, 10, 0xffffff, 0.7]],
  view: { ang: 0.3, d: 5.2, up: 0.9, at: 1.2, fov: 31 },
};
// (and for his medallion and his page of the book, tools/king-ink.py: his head in its ring, and the whole of him)
BOSS['orvane-face'] = { ...BOSS.orvane, view: { ang: 0.42, d: 2.6, up: 2.2, at: 2.6, fov: 26 } };
BOSS['orvane-medal'] = { ...BOSS.orvane, view: { ang: 0.1, d: 3.4, up: 2.0, at: 2.62, fov: 24 } };
BOSS['orvane-body'] = { ...BOSS.orvane, view: { ang: 0.35, d: 11, up: 1.2, at: 1.45, fov: 26 } };
// (and Erebus's, for tools/erebus-ink.py: his medallion and his page of the book, in the night's paint as the stage has him)
BOSS['erebus-face'] = { ...BOSS.erebus, view: { ang: 0.32, d: 2.5, up: 1.95, at: 2.0, fov: 26 } };
BOSS['erebus-medal'] = { ...BOSS.erebus, view: { ang: 0.12, d: 3.4, up: 2.1, at: 2.12, fov: 24 } };
BOSS['erebus-body'] = { ...BOSS.erebus, view: { ang: 0.3, d: 7.2, up: 1.0, at: 1.05, fov: 26 } };
for (const id of only) {
  const B = BOSS[id];
  const { page, errors, close } = await openLab(`?capture&nopad&nomusic&nosound&q=high&${B.query}`, { size: [960, 540] });
  try {
    await page.evaluate(HELP); await page.evaluate(B.setup);
    const r = await page.evaluate((v) => H.shoot({ ...window.B, ...v }), { lights: B.lights, size, ...B.view });
    for (const k of ['rgba', 'nrm']) writeFileSync(resolve(out, `${id}.${k}`), Buffer.from(r[k], 'base64'));
    console.log(id, 'done', errors.filter((e) => !/404/.test(e)).slice(0, 3));
  } catch (e) { console.log(id, 'failed', e.message.slice(0, 600)); } finally { await close(); }
}
