// Making the meadow ready a little at a time, so that the page goes on answering while it is done.
//
// The main menu is shown before the meadow is ready, and what is left (the card's programs, its pictures and shapes,
// the first frames) is done behind it. Done all at once that held the page, and the menu with it, for a second or
// more at a time. Here each frame is given a few milliseconds of it, and the card only so many programs at once.
// Where nobody is waiting at a menu (`hurry`: a link straight into a mode, or a choice made and waiting for the
// meadow), it is done as fast as it will go.
import * as THREE from 'three';

/** What of a frame is spent on it behind the menu (ms). */
const SHARE = 5;
// How many programs the card is building at once: behind the menu, and in a hurry. Never more than a hundred or so:
// Chrome can say whether a program is built without stopping for only the last 128 asked for. Asked about one from
// before those, it stops the page until the card has got through all it was given (1.5 s of a first visit).
const AT_ONCE = 8, AT_MOST = 96;
/** What is drawn for the first time in one go: so many things, or so many bytes of shapes not yet with the card. */
const THINGS = 6, BYTES = 1.5e6;

const drawn = (o) => (o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.material;
const none = [];

// (`done()` resolves once the card has done all it was given)
export function createSteady({ renderer, hurry, done }) {
  let until = 0;
  // (a page that is not being looked at has no frames: it goes on by the clock)
  const next = () => new Promise((resolve) => {
    if (hurry()) return void setTimeout(resolve, 4);
    let id = 0;
    const go = () => { cancelAnimationFrame(id); clearTimeout(late); until = performance.now() + SHARE; resolve(); }, late = setTimeout(go, 100);
    id = requestAnimationFrame(go);
  });
  /** Waits for the next frame, if this one's share is spent. */
  const breathe = async () => { if (!hurry() && performance.now() >= until) await next(); };

  // ---- programs
  const known = new WeakSet();
  let making = [];
  // (one let go of before it was built is never going to be)
  const left = () => (making = making.filter((p) => p.usedTimes > 0 && !p.isReady()));
  /** Asks for what one thing is drawn with, onto `sheet`, under `world`'s lights, cut by its material's own planes if `cut`; gives the programs that are new. */
  function ask(thing, camera, world, sheet, cut) {
    const was = renderer.getRenderTarget(), clip = renderer.localClippingEnabled;
    renderer.setRenderTarget(sheet);
    if (cut) renderer.localClippingEnabled = true;
    try { renderer.compile({ traverse: (f) => f(thing), traverseVisible() {} }, camera, world); } finally { renderer.localClippingEnabled = clip; renderer.setRenderTarget(was); }
    const fresh = renderer.info.programs.filter((p) => !known.has(p));
    for (const p of fresh) { known.add(p); making.push(p); }
    return fresh;
  }
  /**
   * Has the card build what all of `root` (hidden or not) is drawn with, as it will be drawn: onto `sheet`, under the
   * lights of `world`. Resolves when every program is built. (three.js's own compileAsync waits only for the last of
   * the programs each material has: where one material draws things of two kinds, the other was still being built when
   * it was first drawn, and the page stopped for it.)
   */
  async function compile(root, camera, world, sheet = null, cut = false) {
    const things = []; root.traverse((o) => { if (drawn(o)) things.push(o); });
    let mine = [];
    for (const thing of things) {
      await breathe();
      while (making.length >= (hurry() ? AT_MOST : AT_ONCE) && left().length >= (hurry() ? AT_MOST : AT_ONCE)) await next();
      mine.push(...ask(thing, camera, world, sheet, cut));
    }
    // (and what is being built for another that this is drawn with too)
    mine = [...new Set([...mine, ...making])];
    const asked = mine;
    while ((mine = mine.filter((p) => p.usedTimes > 0 && !p.isReady())).length) await next();
    // (what each takes is asked of the card now, a few at a time: else it is as it is first drawn, for all of them in one
    // frame. Not while it is busy: to ask anything of it is to wait for all it was given before)
    if (!hurry()) await done();
    for (const p of asked) { if (hurry()) return; await breathe(); if (p.usedTimes > 0) { p.getUniforms(); p.getAttributes(); } }
  }

  // ---- pictures and shapes
  const pictures = (root) => {
    const all = new Set(), add = (t) => { if (t?.isTexture && !t.isRenderTargetTexture && t.image && t.version > 0) all.add(t); };
    root.traverse((o) => { if (drawn(o)) for (const m of [].concat(o.material)) { for (const k in m) add(m[k]); const u = renderer.properties.get(m).uniforms ?? m.uniforms ?? {}; for (const k in u) { const v = u[k]?.value; if (Array.isArray(v)) v.forEach(add); else add(v); } } });
    return all;
  };
  /** The ball each thing lies in, a few a frame; and each posed figure, as three.js works it out (SkinnedMesh.computeBoundingSphere), every point of it posed, but not all in one frame. */
  async function balls(root) {
    const figures = [], shapes = new Set(), v = new THREE.Vector3();
    root.traverse((o) => { if (o.isSkinnedMesh) { if (o.boundingSphere === null) figures.push(o); } else if (drawn(o) && o.geometry?.boundingSphere === null && o.geometry.attributes.position) shapes.add(o.geometry); });
    for (const g of shapes) { await breathe(); if (g.boundingSphere === null) g.computeBoundingSphere(); }
    for (const o of figures) {
      const ball = new THREE.Sphere().makeEmpty(), n = o.geometry.attributes.position.count;
      for (let i = 0; i < n; i++) { if (i % 256 === 0) await breathe(); ball.expandByPoint(o.getVertexPosition(i, v)); }
      if (o.boundingSphere === null) o.boundingSphere = ball;
    }
  }
  /**
   * Gives the card all that `world` is drawn with, a few things a frame, by drawing them (`draw(things)`): what is shown
   * in it, and `hidden`, what is in it and is soon to be. So that the first whole frame finds it all there. Each thing
   * once, however often this is asked; and left off as soon as there is a hurry: that frame then does the rest.
   */
  const given = new WeakSet();
  async function give(world, draw, hidden = none) {
    await balls(world);
    for (const t of pictures(world)) { if (hurry()) return; await breathe(); renderer.initTexture(t); }
    const things = [], had = new Set(), add = (o) => { if (drawn(o) && !given.has(o)) { given.add(o); things.push(o); } };
    world.traverseVisible(add); for (const o of hidden) o.traverse(add);
    const weight = (o) => { const g = o.geometry; if (had.has(g)) return 0; had.add(g); let n = g.index?.array.byteLength ?? 0; for (const k in g.attributes) n += (g.attributes[k].data?.array ?? g.attributes[k].array ?? none).byteLength ?? 0; return n; };
    for (let i = 0; i < things.length;) {
      const some = []; let bytes = 0;
      while (i < things.length && some.length < THINGS && bytes < BYTES) { bytes += weight(things[i]); some.push(things[i++]); }
      await next(); if (hurry()) return;
      draw(some);
      await done();
    }
  }
  return { compile, give, breathe, next };
}
