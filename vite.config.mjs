// The game's build: index.html at the top of dist, every path relative, nothing from other hosts.
import { cpSync, createReadStream, existsSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));

// Hand casting's tracker (src/hands.js): its program, as the library installs it, at hands/wasm beside its two models in
// public/hands. Copied into each build, and served from node_modules while the game is made; asked for only when Hand
// casting is turned on.
const wasm = join(here, 'node_modules/@mediapipe/tasks-vision/wasm');
const handsWasm = {
  name: 'hands-wasm',
  configureServer(server) {
    server.middlewares.use('/hands/wasm/', (req, res, next) => {
      const file = join(wasm, basename(decodeURIComponent(req.url.split('?')[0])));
      if (!existsSync(file)) return next();
      res.setHeader('Content-Type', file.endsWith('.wasm') ? 'application/wasm' : 'text/javascript');
      createReadStream(file).pipe(res);
    });
  },
  writeBundle(options) { cpSync(wasm, join(options.dir, 'hands/wasm'), { recursive: true }); },
};

export default {
  root: here,
  base: './',
  publicDir: 'public',
  plugins: [handsWasm],
  // three-avbd (the destruction block's physics, MIT) is vendored and imported from its source; only its world is
  // used, on a device of its own, so three's WebGPU build is stood in for (src/physics/three-webgpu-shim.js)
  resolve: { alias: [
    { find: /^three-avbd\/advanced$/, replacement: `${here}vendor/three-avbd/src/lib/advanced.ts` },
    { find: /^three-avbd$/, replacement: `${here}vendor/three-avbd/src/lib/world.ts` },
    { find: /^three\/webgpu$/, replacement: `${here}src/physics/three-webgpu-shim.js` },
  ] },
  build: {
    target: 'es2022',
    outDir: `${here}dist`,
    emptyOutDir: true,
    assetsInlineLimit: 0,
    modulePreload: { polyfill: false },
    chunkSizeWarningLimit: 8000,
    // three's notice, and any other library's, into the release
    license: { fileName: 'THIRD-PARTY-NOTICES.md' },
  },
};
