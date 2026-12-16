// Erebus's paint (night.js `nightPaint`): what it does to each pixel of his picture. Kept apart, with nothing of three.js,
// so that his painter's worker (night-paint-worker.js) is the same few lines the page has.

// (how light a pixel of his paint is, raised to 1.25: by 3r + 5g + 2b, which is ten times 0.3r + 0.5g + 0.2b)
export const paintLight = () => { const t = new Float64Array(2551); for (let n = 0; n <= 2550; n++) t[n] = Math.pow(n / 2550, 1.25); return t; };
// (his paint laid over a picture's pixels, in place: `d` its bytes, four to a pixel; `P` the table above)
export const paintPixels = (d, P) => {
  // (a million pixels and more: the light of each read from a table, and the mixing written out, not a call a channel.
  // As it was, to the last bit but where a pixel fell on the half)
  const keep = 1 - 0.12;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], gr = d[i + 1], b = d[i + 2], t = P[3 * r + 5 * gr + 2 * b], s = 1 - t;
    let R1 = s * 9 + t * 214, G1 = s * 6 + t * 196, B1 = s * 7 + t * 190;
    // (some of what he was is kept under it, drained)
    R1 = keep * R1 + 0.12 * (r * 0.8); G1 = keep * G1 + 0.12 * (gr * 0.6); B1 = keep * B1 + 0.12 * (b * 0.55);
    // (his robes, which were violet: darker yet, so that he is a dark shape with a pale head and hands)
    if (b > r * 1.08 && b > gr * 1.15) { R1 *= 0.34; G1 *= 0.2; B1 *= 0.22; }
    // (the marks on his face, which were red: lit, the colour of his magic)
    if (r > 110 && r > gr * 1.7 && r > b * 1.5) { R1 = 255; G1 = 38; B1 = 24; }
    d[i] = R1; d[i + 1] = G1; d[i + 2] = B1;
  }
};
