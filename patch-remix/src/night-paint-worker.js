// Erebus's painter (night.js `nightPaintLater`): his picture fetched, read and painted away from the page, and handed
// back as a picture the card copies as it is, already the right way up.
import { paintPixels, paintLight } from './night-paint.js';

const P = paintLight();
self.onmessage = async (e) => {
  const { id, url, bmp: given, flip } = e.data;
  try {
    // (from its file, read here: or as the page had it)
    const bmp = given ?? await createImageBitmap(await (await fetch(url)).blob());
    const w = bmp.width, h = bmp.height, cv = new OffscreenCanvas(w, h), g = cv.getContext('2d', { willReadFrequently: true });
    g.drawImage(bmp, 0, 0, w, h); bmp.close();
    const px = g.getImageData(0, 0, w, h);
    paintPixels(px.data, P);
    const mid = new OffscreenCanvas(w, h), out = new OffscreenCanvas(w, h), o = out.getContext('2d');
    mid.getContext('2d').putImageData(px, 0, 0);
    // (a picture made from an ImageBitmap is not turned by the card as it is copied: so it is made the right way up here)
    if (flip) { o.translate(0, h); o.scale(1, -1); }
    o.drawImage(mid, 0, 0);
    const done = out.transferToImageBitmap();
    self.postMessage({ id, done }, [done]);
  } catch (err) { self.postMessage({ id, err: String((err && err.message) || err) }); }
};
