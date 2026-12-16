// A boss of the sandbox made ready a little at a time, from the moment his seal is taken up (or a friend's page first
// tells of him), so that nothing of him is built with the page held when he comes.
//
// Built all at once (three.js compileAsync, for the screen), he held the page twice: as everything of his was asked of
// the card in one frame, and again as he was first drawn, for the page draws onto a sheet of its own and the card
// builds a thing drawn there otherwise than for the screen (untoned, linear): every program built again, the biggest
// of them more than half a second each. So here each frame asks the card for the things of his that are drawn with one
// program (as the page will draw them: main.js `compile`, onto its sheet, and their shadow's; built away from the page
// where the card can, KHR_parallel_shader_compile); what each program takes is asked once it is built, a couple a
// frame; and his pictures are sent to the card one a frame. Whatever is not done by the time he comes is done then
// (`all`). Nothing of him is shown for any of it.
import * as THREE from 'three';

/** A frame let go (or, where there are none, a moment: a page not looked at, a check that steps the frames itself). */
export const breath = () => new Promise((go) => { let t = 0; const on = () => { clearTimeout(t); go(); }; t = setTimeout(on, 50); if (typeof requestAnimationFrame === 'function') requestAnimationFrame(on); });

// (ANGLE on Direct3D 11, most Windows cards: a program is built away from the page for things whose attributes are
// all floats; a figure drawn with its bones' numbers in whole numbers (eight or sixteen bits, as they come from the file)
// has it built again, for that, at its first drawing, with the page held: a fifth of a second for one of his. So his
// figures' bone numbers and weights are given as floats, the same numbers, once, before anything of him is drawn; the
// rest of each shape is shared as it is. Only those two: nothing changes them after, as it may a shape's colours.)
const asFloats = new WeakMap();
const SKIN = ['skinIndex', 'skinWeight'], NORM = { Int8Array: 127, Uint8Array: 255, Uint8ClampedArray: 255, Int16Array: 32767, Uint16Array: 65535 };
export function floatSkin(g) {
  if (!g?.isBufferGeometry) return g;
  if (asFloats.has(g)) return asFloats.get(g);
  const want = SKIN.filter((k) => { const a = g.attributes[k]; return a && !a.isInterleavedBufferAttribute && a.gpuType !== THREE.IntType && a.array.constructor.name in NORM; });
  let out = g;
  if (want.length) {
    out = new THREE.BufferGeometry();
    out.name = g.name; out.userData = g.userData; out.setIndex(g.index);
    for (const k in g.attributes) out.setAttribute(k, g.attributes[k]);
    out.morphAttributes = g.morphAttributes; out.morphTargetsRelative = g.morphTargetsRelative;
    for (const gr of g.groups) out.addGroup(gr.start, gr.count, gr.materialIndex);
    out.setDrawRange(g.drawRange.start, g.drawRange.count);
    out.boundingBox = g.boundingBox; out.boundingSphere = g.boundingSphere;
    for (const k of want) {
      const a = g.attributes[k], m = a.normalized ? NORM[a.array.constructor.name] : 1, f = new Float32Array(a.array.length);
      for (let i = 0; i < f.length; i++) f[i] = m === 1 ? a.array[i] : Math.max(a.array[i] / m, -1);
      out.setAttribute(k, new THREE.BufferAttribute(f, a.itemSize, false));
    }
  }
  asFloats.set(g, out); asFloats.set(out, out);
  return out;
}

// (a big picture from a file, sent to the card as it is (an <img>), is copied to it all at once, with the page held:
// a fifth of a second for one of his at 2048. So it is read away from the page (picture-worker.js), its pixels as
// three.js would send them, and sent a few rows a frame into the card's room for it, made by three.js as for any other
// picture; whatever is left of it is sent at once if he comes first (`all`). One with any see-through in it, or small, is
// sent as it is, once decoded.)
const STRIP = 2 << 20, BIG = 512 * 512;
let reader = null, readN = 0;
const reading = new Map();
function readPixels(url, flip) {
  if (typeof Worker === 'undefined') return Promise.resolve(null);
  try {
    reader ??= (() => {
      const w = new Worker(new URL('./picture-worker.js', import.meta.url), { type: 'module' });
      w.onmessage = (e) => { const go = reading.get(e.data.id); reading.delete(e.data.id); go?.(e.data.px ? e.data : null); };
      w.onerror = () => { for (const go of reading.values()) go(null); reading.clear(); };
      return w;
    })();
  } catch (e) { return Promise.resolve(null); }
  const id = ++readN;
  return new Promise((go) => { reading.set(id, go); reader.postMessage({ id, url, flip }); });
}
/** Whether a picture may be sent in rows: an image from a file, big, sent to the card plainly. (`?rows=0` on the link: never) */
const rowsOn = typeof location === 'undefined' || !/[?&]rows=0/.test(location.search);
const inRows = (t) => rowsOn && typeof HTMLImageElement !== 'undefined' && t.image instanceof HTMLImageElement && Boolean(t.image.currentSrc || t.image.src)
  && Object.getPrototypeOf(t) === THREE.Texture.prototype && t.format === THREE.RGBAFormat && t.type === THREE.UnsignedByteType && !t.premultiplyAlpha
  && t.mipmaps.length === 0 && t.internalFormat === null && (t.image.naturalWidth * t.image.naturalHeight) >= BIG
  && (t.colorSpace === THREE.NoColorSpace || THREE.ColorManagement.getPrimaries(THREE.ColorManagement.workingColorSpace) === THREE.ColorManagement.getPrimaries(t.colorSpace));
/** Sends `rows` more rows of a picture being sent so (all of them if none given); whether it is all there. */
function sendRows(renderer, s, rows = Infinity) {
  const gl = renderer.getContext(), st = renderer.state, glt = renderer.properties.get(s.t).__webglTexture;
  if (!glt) return true;
  const n = Math.min(rows, s.h - s.y);
  st.bindTexture(gl.TEXTURE_2D, glt);
  st.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); st.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); st.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, s.y, s.w, n, gl.RGBA, gl.UNSIGNED_BYTE, s.px, s.y * s.w * 4);
  s.y += n;
  if (s.y < s.h) return false;
  const t = s.t;
  if (t.generateMipmaps && t.minFilter !== THREE.NearestFilter && t.minFilter !== THREE.LinearFilter) gl.generateMipmap(gl.TEXTURE_2D);
  return true;
}

const drawn = (o) => (o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.material;

/**
 * Each posed figure's box and ball (`SkinnedMesh.computeBoundingBox`, `computeBoundingSphere`: every point of it as it
 * stands now, which for a figure of tens of thousands of points is a tenth of a second), worked out the same way, point
 * for point, but `each` points a frame. Only those not had yet; the figure is to be kept still until it is done.
 */
export async function skinnedBounds(root, { box = true, ball = true, each = 2000 } = {}) {
  const figures = [];
  root.traverse((o) => { if (o.isSkinnedMesh && o.geometry?.attributes?.position) figures.push(o); });
  const v = new THREE.Vector3();
  for (const o of figures) {
    const wantBox = box && o.boundingBox === null, wantBall = ball && o.boundingSphere === null;
    if (!wantBox && !wantBall) continue;
    const b = new THREE.Box3().makeEmpty(), s = new THREE.Sphere().makeEmpty(), n = o.geometry.attributes.position.count;
    for (let i = 0; i < n; i++) {
      if (i && i % each === 0) await breath();
      o.getVertexPosition(i, v);
      if (wantBox) b.expandByPoint(v);
      if (wantBall) s.expandByPoint(v);
    }
    if (wantBox && o.boundingBox === null) o.boundingBox = b;
    if (wantBall && o.boundingSphere === null) o.boundingSphere = s;
  }
}

// (what of a material makes its program what it is, as near as can be told without three.js's own reckoning: its kind,
// its programs' words (a cheap hash), and what turns parts of them on or off. Two told apart that are one are asked
// twice, the second asking nothing of the card; two taken as one are asked in the same frame, all of them)
const hashOf = (t) => { if (typeof t !== 'string') return ''; let h = 0; for (let i = 0; i < t.length; i += 5) h = (h * 31 + t.charCodeAt(i)) | 0; return `${t.length}:${h}`; };
const programOf = (m) => [m.type, hashOf(m.vertexShader), hashOf(m.fragmentShader), m.defines ? JSON.stringify(m.defines) : '', hashOf(m.customProgramCacheKey?.()), m.side, m.transparent, m.blending, m.alphaTest > 0, m.alphaHash, m.vertexColors, m.fog, m.lights, m.toneMapped, m.premultipliedAlpha, m.flatShading, m.wireframe, m.clippingPlanes?.length ?? 0, m.forceSinglePass, m.depthPacking ?? '',
  ...['map', 'normalMap', 'bumpMap', 'emissiveMap', 'alphaMap', 'envMap', 'aoMap', 'lightMap', 'roughnessMap', 'metalnessMap', 'displacementMap', 'specularMap', 'gradientMap', 'matcap'].map((k) => (m[k] ? 1 : 0))].join('|');

/**
 * `compile(things, world)`: the page's own asking (main.js: onto its sheet, and their shadow's), resolving once built;
 * without it, three.js's, for wherever is being drawn to now. `draw(things, world)`: the page's drawing of just these
 * things onto its sheet (main.js: `post.drawOnly`), wiped by the next frame: each thing once drawn so, one kind a frame,
 * once all else is ready, the card has done for it all it does the first time a thing is drawn (with the page held, a
 * fifth of a second and more for some of his). `atOnce`: how many asks may be waiting on the card.
 */
export function createPrep({ renderer, camera, scene, compile = null, draw = null, atOnce = compile ? 24 : 6 }) {
  let prep = null;
  /** Where a thing is drawn: the scene it is in (a picture of its own), or the meadow. */
  const worldOf = (o) => { let r = o; while (r.parent) r = r.parent; return r.isScene ? r : scene; };
  /** Things drawn with one program, asked of the card (not drawn: hidden or not, nothing is shown for it). */
  function ask(group) {
    const these = { traverse: (f) => { for (const o of group) f(o); }, traverseVisible() {} }, world_ = worldOf(group[0]);
    if (compile) {
      const mine = prep; mine.asked++;
      Promise.resolve().then(() => compile(these, world_)).then(() => {
        if (prep !== mine || mine.done) return;
        // (the programs built for it: what each takes asked a couple a frame below, not at its first drawing)
        for (const p of renderer.info?.programs ?? []) if (!mine.known.has(p)) { mine.known.add(p); mine.making.add(p); }
        // (and the pictures given to them as they were built: a material's own uniforms, onBeforeCompile)
        for (const o of group) for (const m of [].concat(o.material)) { const u = m && renderer.properties?.get(m)?.uniforms; for (const n in u ?? {}) { const v = u[n]?.value; if (Array.isArray(v)) v.forEach(mine.more); else mine.more(v); } }
        if (draw) mine.drawing.push([group, world_]);
      }).catch(() => {}).finally(() => { mine.asked--; });
      return;
    }
    renderer.compile(these, camera, world_);
    for (const p of renderer.info?.programs ?? []) if (!prep.known.has(p)) { prep.known.add(p); prep.making.add(p); }
  }
  return {
    /**
     * Begins making ready all of `roots` that is drawn. `bake`: something of his own made a little a frame alongside
     * (`step()`: whether it gave the card anything this frame; `done()`; `all()`: the rest of it, now): his pictures
     * wait for it. `bounds`: his posed figures' balls worked out too (`skinnedBounds`), as he stands now, not in the
     * frame he is first drawn.
     */
    start(roots, { bake = null, bounds = false } = {}) {
      const groups = new Map(), pictures = new Set(), add = (t) => { if (t?.isTexture && !t.isRenderTargetTexture && !t.userData?.unseen) pictures.add(t); };
      let things = 0;
      const f32 = typeof location === 'undefined' || !/[?&]f32=0/.test(location.search);
      for (const root of new Set(roots)) root?.traverse((o) => {
        if (!drawn(o)) return;
        if (f32 && o.isSkinnedMesh) o.geometry = floatSkin(o.geometry);
        const a = o.geometry?.attributes ?? {}, kind = `${o.type}|${o.receiveShadow ? 1 : 0}|${o.castShadow ? 1 : 0}|${o.morphTargetInfluences?.length ?? 0}|${o.instanceColor ? 1 : 0}|${a.tangent ? 1 : 0}|${a.color ? 1 : 0}|${worldOf(o).id}`;
        const ms = [].concat(o.material).filter(Boolean), k = `${kind}|${ms.map(programOf).join('&')}`;
        if (!groups.has(k)) groups.set(k, []);
        groups.get(k).push(o); things++;
        for (const m of ms) {
          for (const n in m) add(m[n]);
          for (const n in m.uniforms ?? {}) { const v = m.uniforms[n]?.value; if (Array.isArray(v)) v.forEach(add); else add(v); }
        }
      });
      prep = { groups: [...groups.values()], things, pictures: [...pictures], i: 0, j: 0, asked: 0, known: new Set(renderer.info?.programs ?? []), making: new Set(), done: false, bake, decoding: null, decoded: new WeakSet(), roots: [...new Set(roots)].filter(Boolean), bounds: bounds ? 'owed' : 'done', drawing: [], drawn: 0, rows: null };
      const had = new Set(prep.pictures), mine = prep;
      prep.more = (t) => { if (t?.isTexture && !t.isRenderTargetTexture && !t.userData?.unseen && !had.has(t)) { had.add(t); mine.pictures.push(t); } };
    },
    /** A little more made ready, this frame. */
    step() {
      if (!prep || prep.done) return;
      try {
        // (programs built: what each takes is asked now, a couple a frame, not at its first drawing)
        let n = 0;
        for (const p of prep.making) { if (n >= 2) break; if (!(p.usedTimes > 0)) { prep.making.delete(p); continue; } if (p.isReady()) { p.getUniforms(); p.getAttributes(); prep.making.delete(p); n++; } }
        const baking = Boolean(prep.bake && !prep.bake.done() && prep.bake.step());
        // (his pictures, one a frame alongside: a picture from a file decoded first, away from the page
        // (HTMLImageElement.decode): sent undecoded, it was decoded there and then, tens of milliseconds a picture with
        // the page held; and not left until all else is built, for he may be called before)
        // (one still coming from its file (a TextureLoader's) is sent once it is here: the next that is, first)
        let sending = false, k = prep.j;
        const here = (t) => Boolean(t.image) && t.version > 0;
        while (k < prep.pictures.length && !here(prep.pictures[k])) k++;
        if (k < prep.pictures.length) {
          sending = true;
          if (k !== prep.j) [prep.pictures[k], prep.pictures[prep.j]] = [prep.pictures[prep.j], prep.pictures[k]];
          const t = prep.pictures[prep.j], im = t.image;
          if (prep.rows) {
            // (a few more of its rows)
            if (prep.rows.t.image !== prep.rows.im || sendRows(renderer, prep.rows, Math.max(16, Math.floor(STRIP / (prep.rows.w * 4))))) { prep.rows = null; prep.j++; }
          } else if (prep.decoding) { /* (waiting on it) */ } else if (renderer.properties?.get(t)?.__webglTexture) prep.j++; // (the card has it already)
          else if (!prep.decoded.has(im) && renderer.getContext && inRows(t)) {
            const mine = prep;
            mine.decoding = readPixels(im.currentSrc || im.src, t.flipY).then((r) => {
              mine.decoded.add(im);
              if (!r || mine.done || t.image !== im || r.w !== im.naturalWidth || r.h !== im.naturalHeight || renderer.properties.get(t).__webglTexture) return;
              // (its room on the card, made by three.js with nothing sent into it; then the rows, a few a frame)
              t.source.dataReady = false;
              try { renderer.initTexture(t); } finally { t.source.dataReady = true; }
              mine.rows = { t, im, px: r.px, w: r.w, h: r.h, y: 0 };
            }).catch(() => { mine.decoded.add(im); }).finally(() => { mine.decoding = null; });
          } else if (typeof HTMLImageElement !== 'undefined' && im instanceof HTMLImageElement && !prep.decoded.has(im) && typeof im.decode === 'function') {
            const mine = prep;
            mine.decoding = im.decode().catch(() => {}).finally(() => { mine.decoded.add(im); mine.decoding = null; });
          } else { prep.j++; renderer.initTexture?.(t); }
        }
        if (prep.i < prep.groups.length) { if (prep.making.size + prep.asked < atOnce) ask(prep.groups[prep.i++]); return; }
        if (baking || sending) return;
        if (prep.bounds === 'owed') { prep.bounds = 'making'; const mine = prep; Promise.all(mine.roots.map((r) => skinnedBounds(r, { box: false }))).catch(() => {}).finally(() => { mine.bounds = 'done'; }); }
        if (prep.bounds !== 'done') return;
        // (and last, each kind of thing drawn once where no one sees it; a kind built, one a frame)
        if (prep.drawn < prep.drawing.length) {
          const [group, world_] = prep.drawing[prep.drawn++];
          const live = group.filter((o) => o.parent && !o.userData?.noWarmDraw);
          if (live.length) try { draw(live, world_); } catch (e) { console.warn('boss prep draw', e); }
          return;
        }
        if (!prep.making.size && !prep.asked && (!prep.bake || prep.bake.done())) prep.done = true;
      } catch (e) { console.warn('boss prep', e); prep.done = true; }
    },
    /** Whatever of it is left, done now (he is called): what is baked, made whole; the programs left, asked for. */
    all() {
      if (!prep) return;
      // (a picture half sent: the rest of it)
      if (prep.rows) { try { if (prep.rows.t.image === prep.rows.im) sendRows(renderer, prep.rows); } catch (e) { console.warn('boss prep', e); } prep.rows = null; }
      try { prep.bake?.all(); } catch (e) { console.warn('boss prep', e); }
      if (prep.done) return;
      try { while (prep.i < prep.groups.length) ask(prep.groups[prep.i++]); } catch (e) { console.warn('boss prep', e); }
      prep.done = true;
    },
    get started() { return Boolean(prep); },
    get done() { return Boolean(prep?.done); },
    /** (for the checks) how far it has got. */
    get is() { return prep && { things: prep.things, groups: prep.groups.length, asked: prep.i, built: prep.i - prep.asked - prep.making.size, drawn: prep.drawn, pictures: prep.pictures.length, sent: prep.j, done: prep.done, baked: !prep.bake || prep.bake.done() }; },
  };
}
