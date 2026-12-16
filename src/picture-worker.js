// A boss's picture read away from the page (boss-prep.js): fetched, decoded, and its pixels handed back as three.js
// would send them to the card (turned over if `flip`; its colours as they are, not multiplied by how opaque they are),
// for the page to send a few rows a frame. A picture that is not wholly opaque is left to be sent as it is (`skip`): read
// back through a canvas, its colours where it is faint would not come back quite the same.
self.onmessage = async (e) => {
  const { id, url, flip } = e.data;
  try {
    const blob = await (await fetch(url)).blob();
    const bmp = await createImageBitmap(blob, { imageOrientation: flip ? 'flipY' : 'from-image', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    const w = bmp.width, h = bmp.height, g = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true });
    g.drawImage(bmp, 0, 0); bmp.close();
    const d = g.getImageData(0, 0, w, h).data;
    for (let i = 3; i < d.length; i += 4) if (d[i] !== 255) { self.postMessage({ id, skip: 'alpha' }); return; }
    self.postMessage({ id, px: new Uint8Array(d.buffer, d.byteOffset, d.length), w, h }, [d.buffer]);
  } catch (err) { self.postMessage({ id, skip: String((err && err.message) || err) }); }
};
