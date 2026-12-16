import * as THREE from 'three';

function createCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeat = 1,
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Stylized fantasy carved stone paving texture for ruins, plazas, and pillars.
 */
export function createStoneTexture(
  baseHex = '#64748b',
  veinHex = '#475569',
  repeat = 2,
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle stone blocks
  ctx.strokeStyle = veinHex;
  ctx.lineWidth = 3;
  for (let y = 0; y < 256; y += 64) {
    const offset = (y / 64) % 2 === 0 ? 0 : 32;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
    for (let x = offset; x < 256; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 64);
      ctx.stroke();
    }
  }

  // Deterministic grain speckles
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(rand() * 256, rand() * 256, 3 + rand() * 5, 2 + rand() * 4);
  }

  return finalizeTexture(canvas, repeat, maxAnisotropy);
}

/**
 * Procedural soft radial contact shadow texture placed beneath characters/props.
 */
export function createContactShadowTexture(): THREE.Texture {
  if (typeof document === 'undefined') {
    // Headless environments (tests, SSR) have no canvas: use a tiny translucent texel instead.
    const fallback = new THREE.DataTexture(new Uint8Array([5, 8, 18, 90]), 1, 1);
    fallback.needsUpdate = true;
    return fallback;
  }
  const [canvas, ctx] = createCanvas(128);
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(5, 8, 18, 0.65)');
  grad.addColorStop(0.55, 'rgba(5, 8, 18, 0.28)');
  grad.addColorStop(1, 'rgba(5, 8, 18, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural glowing rune tile texture for shrines & Voidlands platforms.
 */
export function createRunicCrystalTexture(
  bgHex = '#1e1b4b',
  glowHex = '#a78bfa',
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256);
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = glowHex;
  ctx.lineWidth = 2.5;
  ctx.globalAlpha = 0.55;
  ctx.strokeRect(14, 14, 228, 228);

  ctx.beginPath();
  ctx.arc(128, 128, 74, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(128, 128, 42, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * 42, 128 + Math.sin(a) * 42);
    ctx.lineTo(128 + Math.cos(a) * 105, 128 + Math.sin(a) * 105);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  return finalizeTexture(canvas, 1, maxAnisotropy);
}

/**
 * Procedural soft particle sprite texture for spell VFX and weather.
 */
export function createSoftParticleTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(64);
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255,255,255,1.0)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.65)');
  grad.addColorStop(1, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
