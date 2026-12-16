// Hand casting's tracker, on a thread of its own (hands.js starts it, and only when Hand casting is turned on): the
// joints of a hand, and now and then where their face is, found in each picture the page sends. Nothing it does can
// stop the game: on the page's own thread the card's first look at a weak machine's hand took ten seconds, all of
// them a frozen page, and every look after it 50 ms of each frame. The pictures come from the page and nothing goes
// anywhere but back to it.
// MediaPipe's hand landmarker and face detector (@mediapipe/tasks-vision, Apache-2.0), its program and models under
// hands/ beside the page.
//   in:  { type: 'start', base, cpu }      base: hands/, as a whole address (relative ones are this file's, under assets/)
//        { type: 'frame', bitmap, face }   a picture (an ImageBitmap, given over); `face`: look for their face in it too
//   out: { type: 'ready', on, cost, saw }  on: 'card' or 'processor'; cost: what each part took to make ready (ms)
//        { type: 'seen', joints, shape, says, face, ms, on }   one for each picture, in order
//        { type: 'failed', message }
import { FilesetResolver, HandLandmarker, FaceDetector } from '@mediapipe/tasks-vision';

let hand = null, finder = null, on = 'card', files = null, factory = null, base = './hands/', stampAt = 0;
const stamp = () => (stampAt = Math.max(performance.now(), stampAt + 1));

// The library loads its program with importScripts, which a module's thread does not have. The program is an
// ordinary script that hands its maker to `module.exports` when there is one: run as a module with one set out for
// it, it gives it up, and the library is told it already has it (no loader path) each time it makes a part.
async function program(base) {
  const set = await FilesetResolver.forVisionTasks(base + 'wasm');
  // (a module is strict, and in strict code a function made inside an `if` is only there: the one place the program
  // counts on otherwise is its debug line, `custom_dbg`, which it finds here instead)
  self.custom_dbg ??= (...said) => console.warn(...said);
  self.module = { exports: {} }; self.exports = self.module.exports;
  try { await import(/* @vite-ignore */ set.wasmLoaderPath); factory = self.module.exports; } finally { delete self.module; delete self.exports; }
  if (typeof factory !== 'function') throw new Error('hands: its program did not load');
  return { ...set, wasmLoaderPath: '' };
}
const OPTS = { runningMode: 'VIDEO', numHands: 1, minHandDetectionConfidence: 0.3, minHandPresenceConfidence: 0.3, minTrackingConfidence: 0.3 };
const makeHand = (delegate) => { self.ModuleFactory = factory; return HandLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: base + 'hand_landmarker.task', delegate }, ...OPTS }); };
const makeFace = (delegate) => { self.ModuleFactory = factory; return FaceDetector.createFromOptions(files, { baseOptions: { modelAssetPath: base + 'blaze_face_short_range.tflite', delegate }, runningMode: 'VIDEO', minDetectionConfidence: 0.4 }); };

async function start({ base: at, cpu }) {
  const t0 = performance.now(), cost = {};
  base = at; files = await program(base);
  // (on the card if it can be: the processor if it cannot, or if it is asked for)
  on = cpu ? 'processor' : 'card';
  hand = cpu ? await makeHand('CPU') : await makeHand('GPU').catch((e) => { console.warn('hands: not on the card,', e?.message ?? e); on = 'processor'; return makeHand('CPU'); });
  // (and where they are themselves: their face, with a model a thirtieth the size of the hand's)
  finder = await makeFace(on === 'card' ? 'GPU' : 'CPU').catch(() => (on === 'card' ? makeFace('CPU') : null)).catch(() => null);
  cost.load = performance.now() - t0;
  // (a picture of a hand, nobody's (warm.webp): the first look of each part takes many times what the rest do)
  let saw = false;
  try {
    const img = await createImageBitmap(await (await fetch(base + 'warm.webp')).blob());
    for (const k of ['first', 'second']) { const t = performance.now(); saw = (hand.detectForVideo(img, stamp()).landmarks?.length ?? 0) > 0; cost[k] = performance.now() - t; }
    if (finder) { const t = performance.now(); finder.detectForVideo(img, stamp()); cost.face = performance.now() - t; }
    img.close();
  } catch (e) { console.warn('hands: not warmed', e); }
  cost.on = on;
  postMessage({ type: 'ready', on, cost, saw });
}

// ---- too slow on the card: tried on the processor, and the quicker kept ----
// A weak card can take longer than the processor would. After the first few looks, `SLOW` ms on average over
// `RUNS` of them has it made again on the processor and timed there as long; whichever was quicker is kept.
const SLOW = 60, RUNS = 20;
const pace = { n: 0, sum: 0, card: 0, alt: null, making: false, altN: 0, altSum: 0, done: false };
function paced(ms, cpuRun) {
  if (pace.done) return;
  if (cpuRun) { pace.altN++; if (pace.altN > 2) pace.altSum += ms; if (pace.altN < RUNS + 2) return; }
  else if (!pace.alt) { pace.n++; if (pace.n > 3) pace.sum += ms; if (pace.n < RUNS + 3) return; }
  else return;
  if (!pace.alt) {
    pace.card = pace.sum / RUNS;
    if (on !== 'card' || pace.card <= SLOW || pace.making) { pace.done = on !== 'card' || pace.card <= SLOW; return; }
    pace.making = true;
    makeHand('CPU').then((h) => { pace.alt = h; }, () => { pace.done = true; }).finally(() => { pace.making = false; });
    return;
  }
  const cpu = pace.altSum / RUNS, keep = cpu < pace.card;
  try { (keep ? hand : pace.alt).close(); } catch { /* gone already */ }
  if (keep) { hand = pace.alt; on = 'processor'; }
  pace.alt = null; pace.done = true;
  postMessage({ type: 'paced', card: Math.round(pace.card), cpu: Math.round(cpu), on });
}

function look({ bitmap, face }) {
  const cpuRun = Boolean(pace.alt), use = pace.alt ?? hand;
  const t = performance.now(), res = use.detectForVideo(bitmap, stamp()), ms = performance.now() - t;
  let box = null;
  if (face && finder) {
    const f = finder.detectForVideo(bitmap, stamp()).detections?.[0]?.boundingBox;
    // (as parts of the picture, 0 to 1, as the hand's joints are)
    if (f) box = { x: f.originX / bitmap.width, y: f.originY / bitmap.height, w: f.width / bitmap.width, h: f.height / bitmap.height };
  }
  paced(ms, cpuRun);
  return { type: 'seen', joints: res.landmarks?.[0] ?? null, shape: res.worldLandmarks?.[0] ?? null, says: res.handedness?.[0]?.[0]?.categoryName ?? null, face: face ? box : undefined, ms, on: cpuRun ? 'processor' : on };
}

self.onmessage = ({ data: m }) => {
  if (m.type === 'start') start(m).catch((e) => postMessage({ type: 'failed', message: String(e?.message ?? e) }));
  else if (m.type === 'frame') {
    let out;
    try { out = hand ? look(m) : { type: 'seen', joints: null, shape: null, says: null, ms: 0, on }; } catch (e) { out = { type: 'seen', joints: null, shape: null, says: null, ms: 0, on, error: String(e?.message ?? e) }; } finally { m.bitmap?.close(); }
    postMessage(out);
  }
};
