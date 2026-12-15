import * as THREE from 'three';
import { REGIONS, REGION_LIST, WORLD_SHARDS } from '../regions/regionData';
import type { RegionId } from '../core/types';
import { createMagicCircleMaterial } from '../shaders/animeShaders';
import { createRunicCrystalTexture, createStoneTexture } from '../assets/proceduralTextures';

export const WORLD_HALF_SIZE = 185;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Pure deterministic terrain height function shared across rendering, physics, AI, and tests.
 */
export function groundHeightAt(x: number, z: number): number {
  // Gentle base rolling hills
  let h =
    Math.sin(x * 0.032) * Math.cos(z * 0.032) * 1.45 +
    Math.sin(x * 0.085 + 1.2) * Math.sin(z * 0.075) * 0.42;

  // Flatten Aetheria central citadel & plaza around (0,0)
  const distAetheria = Math.hypot(x, z);
  const aetheriaFlat = 1 - smoothstep(14, 34, distAetheria);
  h = THREE.MathUtils.lerp(h, 0.2, aetheriaFlat);

  // Eldoria forest basin & raised temple mound at (-95, -24)
  const distTemple = Math.hypot(x + 95, z + 24);
  h += (1 - smoothstep(6, 22, distTemple)) * 2.6;

  // Frostveil glacial terrace & frozen lake depression around (0, -106)
  const distFrost = Math.hypot(x, z + 106);
  const frostPlateau = 1 - smoothstep(22, 46, distFrost);
  h += frostPlateau * 3.4;
  // Frozen lake basin at (-14, -98)
  const distLake = Math.hypot(x + 14, z + 98);
  h -= (1 - smoothstep(8, 18, distLake)) * 1.8;

  // Ignareth volcanic caldera rim & raised dragon crater at (98, -16)
  const distCaldera = Math.hypot(x - 98, z + 16);
  const craterRim = Math.exp(-Math.pow((distCaldera - 24) / 8, 2)) * 4.5;
  h += craterRim;
  const calderaInner = 1 - smoothstep(10, 20, distCaldera);
  h = THREE.MathUtils.lerp(h, 1.5, calderaInner);

  // Voidlands floating dais plateau around (90, -110)
  const distVoid = Math.hypot(x - 90, z + 110);
  const voidDais = 1 - smoothstep(16, 36, distVoid);
  h = THREE.MathUtils.lerp(h, 4.8, voidDais);

  // Outer perimeter mountain ridge so players stay naturally inside the world
  const edgeDist = Math.max(Math.abs(x), Math.abs(z));
  if (edgeDist > 142) {
    const t = smoothstep(142, 178, edgeDist);
    h += t * t * 24 + Math.sin(x * 0.14 + z * 0.12) * t * 3.5;
  }

  return h;
}

export function getRegionAt(x: number, z: number): RegionId {
  let closest: RegionId = 'aetheria';
  let minD = Infinity;
  for (const r of REGION_LIST) {
    const d = Math.hypot(x - r.center[0], z - r.center[1]);
    if (d < minD) {
      minD = d;
      closest = r.id;
    }
  }
  return closest;
}

const frozenWaterPatches: Array<{ x: number; z: number; radius: number; ttl: number }> = [];

export function freezeWaterAt(x: number, z: number, radius = 8, duration = 12): void {
  if (!isConductiveWaterAt(x, z)) return;
  frozenWaterPatches.push({ x, z, radius, ttl: duration });
}

export function meltWaterAt(x: number, z: number, radius = 6): void {
  for (let i = frozenWaterPatches.length - 1; i >= 0; i--) {
    const p = frozenWaterPatches[i];
    if (Math.hypot(p.x - x, p.z - z) <= p.radius + radius) {
      frozenWaterPatches.splice(i, 1);
    }
  }
}

export function isWaterFrozenAt(x: number, z: number): boolean {
  return frozenWaterPatches.some((p) => Math.hypot(p.x - x, p.z - z) <= p.radius);
}

export function stepWaterFreezeTimers(dt: number): void {
  for (let i = frozenWaterPatches.length - 1; i >= 0; i--) {
    frozenWaterPatches[i].ttl -= dt;
    if (frozenWaterPatches[i].ttl <= 0) {
      frozenWaterPatches.splice(i, 1);
    }
  }
}

export function isConductiveWaterAt(x: number, z: number): boolean {
  // Frostveil frozen lake + Aetheria fountain pool + Aetheria Sandbox water basin
  return (
    Math.hypot(x + 14, z + 98) < 16 ||
    Math.hypot(x - 12, z - 8) < 7 ||
    Math.hypot(x + 18, z - 16) < 4.5
  );
}

export function isLavaAt(x: number, z: number): boolean {
  // Ignareth magma river channel
  const dx = x - 86;
  const dz = z + 34;
  return Math.abs(dx - Math.sin(dz * 0.12) * 8) < 4.5 && z > -55 && z < 20;
}

export interface WorldInteractable {
  id: string;
  type: 'shrine' | 'shard' | 'npc' | 'dungeon_portal' | 'discovery';
  region: RegionId;
  position: THREE.Vector3;
  label: string;
  mesh: THREE.Object3D;
  collected?: boolean;
  unlockSpellId?: string;
}

export interface WorldBuildResult {
  worldGroup: THREE.Group;
  interactables: WorldInteractable[];
  shrineHalos: THREE.ShaderMaterial[];
  floatingObjects: Array<{ mesh: THREE.Object3D; baseY: number; speed: number; phase: number }>;
  treesMesh: THREE.InstancedMesh;
  crystalsMesh: THREE.InstancedMesh;
  dispose: () => void;
}

export function buildOpenWorld(toonGradient: THREE.DataTexture, maxAnisotropy: number): WorldBuildResult {
  const worldGroup = new THREE.Group();
  const interactables: WorldInteractable[] = [];
  const shrineHalos: THREE.ShaderMaterial[] = [];
  const floatingObjects: WorldBuildResult['floatingObjects'] = [];

  const stoneTex = createStoneTexture('#7a879a', '#4f5a6b', 3, maxAnisotropy);
  const voidRuneTex = createRunicCrystalTexture('#1a1033', '#a855f7', maxAnisotropy);

  // 1. Continuous Multi-Biome Terrain
  const segs = 156;
  const size = WORLD_HALF_SIZE * 2;
  const terrainGeo = new THREE.PlaneGeometry(size, size, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);

  const pos = terrainGeo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cAetheria = new THREE.Color('#4ca864');
  const cPath = new THREE.Color('#b6b29f');
  const cEldoria = new THREE.Color('#276749');
  const cFrost = new THREE.Color('#d4ebfc');
  const cIgnareth = new THREE.Color('#3b2220');
  const cVoid = new THREE.Color('#261746');
  const cRock = new THREE.Color('#475569');
  const tmpColor = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vz = pos.getZ(i);
    const vy = groundHeightAt(vx, vz);
    pos.setY(i, vy);

    // Compute smooth biome weights
    const wA = Math.exp(-Math.pow(Math.hypot(vx, vz) / 48, 2));
    const wE = Math.exp(-Math.pow(Math.hypot(vx + 92, vz + 16) / 48, 2));
    const wF = Math.exp(-Math.pow(Math.hypot(vx, vz + 106) / 48, 2));
    const wI = Math.exp(-Math.pow(Math.hypot(vx - 94, vz + 14) / 48, 2));
    const wV = Math.exp(-Math.pow(Math.hypot(vx - 88, vz + 108) / 46, 2));
    const total = Math.max(0.001, wA + wE + wF + wI + wV);

    tmpColor.setRGB(
      (cAetheria.r * wA + cEldoria.r * wE + cFrost.r * wF + cIgnareth.r * wI + cVoid.r * wV) / total,
      (cAetheria.g * wA + cEldoria.g * wE + cFrost.g * wF + cIgnareth.g * wI + cVoid.g * wV) / total,
      (cAetheria.b * wA + cEldoria.b * wE + cFrost.b * wF + cIgnareth.b * wI + cVoid.b * wV) / total,
    );

    // Stone plaza / roads connecting regions
    const onNorthRoad = Math.abs(vx) < 4.5 && vz < 10 && vz > -85;
    const onEastWestRoad = Math.abs(vz + 12) < 4.2 && Math.abs(vx) < 82;
    const inPlaza = Math.hypot(vx, vz) < 17;
    if (inPlaza || onNorthRoad || onEastWestRoad) {
      tmpColor.lerp(cPath, inPlaza ? 0.85 : 0.6);
    }

    // Perimeter cliffs turn rocky
    const edgeDist = Math.max(Math.abs(vx), Math.abs(vz));
    if (edgeDist > 142) {
      tmpColor.lerp(cRock, smoothstep(142, 165, edgeDist));
    }

    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }

  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshToonMaterial({
    vertexColors: true,
    gradientMap: toonGradient,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  worldGroup.add(terrainMesh);

  // 2. Conductive Glacial Lake (Frostveil) & Aetheria Fountain Pool & Ignareth Magma Pool
  const lakeGeo = new THREE.CircleGeometry(16, 32);
  lakeGeo.rotateX(-Math.PI / 2);
  const lakeMat = new THREE.MeshPhysicalMaterial({
    color: '#67e8f9',
    roughness: 0.12,
    metalness: 0.1,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.82,
  });
  const frostLake = new THREE.Mesh(lakeGeo, lakeMat);
  frostLake.position.set(-14, groundHeightAt(-14, -98) + 0.55, -98);
  frostLake.receiveShadow = true;
  worldGroup.add(frostLake);

  const fountainPool = new THREE.Mesh(
    new THREE.CircleGeometry(6.5, 24).rotateX(-Math.PI / 2),
    lakeMat,
  );
  fountainPool.position.set(12, groundHeightAt(12, 8) + 0.12, 8);
  worldGroup.add(fountainPool);

  const magmaGeo = new THREE.PlaneGeometry(10, 68, 8, 24);
  magmaGeo.rotateX(-Math.PI / 2);
  const magmaMat = new THREE.MeshStandardMaterial({
    color: '#ea580c',
    emissive: '#f97316',
    emissiveIntensity: 1.6,
    roughness: 0.35,
  });
  const magmaRiver = new THREE.Mesh(magmaGeo, magmaMat);
  magmaRiver.position.set(86, 0.25, -18);
  worldGroup.add(magmaRiver);

  // 3. Aetheria Sanctuary Architecture (Composite 3-12 part Groups)
  const stoneMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    roughness: 0.78,
    metalness: 0.08,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#f59e0b',
    roughness: 0.28,
    metalness: 0.85,
  });
  const crimsonWoodMat = new THREE.MeshToonMaterial({
    color: '#be123c',
    gradientMap: toonGradient,
  });
  const darkRoofMat = new THREE.MeshToonMaterial({
    color: '#1e293b',
    gradientMap: toonGradient,
  });

  // Grand Torii Gate at Aetheria North Entrance (0, y, -26)
  const buildToriiGate = (x: number, z: number, scale = 1): THREE.Group => {
    const g = new THREE.Group();
    const y = groundHeightAt(x, z);
    g.position.set(x, y, z);
    g.scale.setScalar(scale);

    const pillarGeo = new THREE.CylinderGeometry(0.45, 0.52, 7.5, 10);
    const leftP = new THREE.Mesh(pillarGeo, crimsonWoodMat);
    leftP.position.set(-3.2, 3.75, 0);
    leftP.castShadow = true;
    const rightP = new THREE.Mesh(pillarGeo, crimsonWoodMat);
    rightP.position.set(3.2, 3.75, 0);
    rightP.castShadow = true;

    const baseGeo = new THREE.CylinderGeometry(0.65, 0.75, 0.9, 10);
    const leftB = new THREE.Mesh(baseGeo, stoneMat);
    leftB.position.set(-3.2, 0.45, 0);
    const rightB = new THREE.Mesh(baseGeo, stoneMat);
    rightB.position.set(3.2, 0.45, 0);

    const lowerBeam = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.55, 0.65), crimsonWoodMat);
    lowerBeam.position.set(0, 5.7, 0);
    lowerBeam.castShadow = true;

    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.7, 0.95), darkRoofMat);
    topBeam.position.set(0, 7.3, 0);
    topBeam.castShadow = true;

    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), goldMat);
    crest.position.set(0, 6.5, 0);

    g.add(leftP, rightP, leftB, rightB, lowerBeam, topBeam, crest);
    return g;
  };
  worldGroup.add(buildToriiGate(0, -26, 1.15));
  worldGroup.add(buildToriiGate(-28, -12, 0.95));

  // Aetheria Citadel Sanctuary Pavilion at (0, y, 22)
  const buildPavilion = (x: number, z: number): THREE.Group => {
    const g = new THREE.Group();
    const y = groundHeightAt(x, z);
    g.position.set(x, y, z);

    const dais = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 9.5, 1.1, 8), stoneMat);
    dais.position.y = 0.55;
    dais.receiveShadow = true;
    g.add(dais);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.42, 5.5, 8), crimsonWoodMat);
      col.position.set(Math.cos(a) * 6.4, 3.85, Math.sin(a) * 6.4);
      col.castShadow = true;
      g.add(col);
    }

    const lowerRoof = new THREE.Mesh(new THREE.ConeGeometry(8.8, 2.4, 8), darkRoofMat);
    lowerRoof.position.y = 7.4;
    lowerRoof.castShadow = true;
    const upperRoof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.2, 8), darkRoofMat);
    upperRoof.position.y = 9.4;
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.35, 2.2, 8), goldMat);
    spire.position.y = 11.1;

    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: '#a78bfa',
      emissive: '#7c3aed',
      emissiveIntensity: 1.2,
      roughness: 0.1,
      metalness: 0.2,
    });
    const coreCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), crystalMat);
    coreCrystal.position.y = 3.5;
    floatingObjects.push({ mesh: coreCrystal, baseY: 3.5, speed: 1.8, phase: 0 });

    g.add(lowerRoof, upperRoof, spire, coreCrystal);
    return g;
  };
  worldGroup.add(buildPavilion(0, 22));

  // Eldoria Temple Ziggurat at (-95, y, -24)
  {
    const temple = new THREE.Group();
    const ty = groundHeightAt(-95, -24);
    temple.position.set(-95, ty, -24);
    const mossStone = new THREE.MeshToonMaterial({ color: '#4d7c5b', gradientMap: toonGradient });
    for (let tier = 0; tier < 3; tier++) {
      const w = 13 - tier * 3.4;
      const step = new THREE.Mesh(new THREE.BoxGeometry(w, 1.4, w), mossStone);
      step.position.y = 0.7 + tier * 1.4;
      step.receiveShadow = true;
      step.castShadow = true;
      temple.add(step);
    }
    const altar = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.1, 0),
      new THREE.MeshStandardMaterial({ color: '#34d399', emissive: '#10b981', emissiveIntensity: 1.4 }),
    );
    altar.position.y = 5.4;
    floatingObjects.push({ mesh: altar, baseY: 5.4, speed: 2.1, phase: 1.2 });
    temple.add(altar);
    worldGroup.add(temple);
  }

  // Voidlands Floating Obsidian Islands & Monoliths around (88, y, -108)
  {
    const voidMat = new THREE.MeshStandardMaterial({
      map: voidRuneTex,
      roughness: 0.45,
      metalness: 0.35,
    });
    const islandOffsets: Array<[number, number, number, number]> = [
      [72, 6.8, -94, 5.5],
      [104, 8.2, -98, 6.2],
      [92, 9.5, -124, 7.0],
    ];
    islandOffsets.forEach(([ix, iy, iz, rad], idx) => {
      const isl = new THREE.Group();
      isl.position.set(ix, iy, iz);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 0.75, 1.4, 7), voidMat);
      const underside = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.72, 4.2, 7), darkRoofMat);
      underside.rotation.x = Math.PI;
      underside.position.y = -2.8;
      isl.add(top, underside);
      floatingObjects.push({ mesh: isl, baseY: iy, speed: 0.9, phase: idx * 1.4 });
      worldGroup.add(isl);
    });
  }

  // 4. Instanced Stylized Fantasy Trees (Eldoria + Aetheria perimeter)
  const treeCount = 85;
  const treeGeo = new THREE.ConeGeometry(2.1, 5.6, 7);
  treeGeo.translate(0, 4.2, 0);
  const treeMat = new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap: toonGradient });
  const treesMesh = new THREE.InstancedMesh(treeGeo, treeMat, treeCount);
  treesMesh.castShadow = true;
  treesMesh.receiveShadow = true;

  const trunkGeo = new THREE.CylinderGeometry(0.32, 0.48, 2.8, 6);
  trunkGeo.translate(0, 1.4, 0);
  const trunkMat = new THREE.MeshToonMaterial({ color: '#5c4033', gradientMap: toonGradient });
  const trunksMesh = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  trunksMesh.castShadow = true;

  const dummy = new THREE.Object3D();
  const treeColor = new THREE.Color();
  let tIdx = 0;
  let seed = 42;
  const rand = () => {
    seed = (seed * 48271) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  while (tIdx < treeCount) {
    const inEldoria = tIdx < 55;
    const cx = inEldoria ? -92 : 0;
    const cz = inEldoria ? -16 : 0;
    const angle = rand() * Math.PI * 2;
    const dist = inEldoria ? 15 + rand() * 42 : 24 + rand() * 28;
    const tx = cx + Math.cos(angle) * dist;
    const tz = cz + Math.sin(angle) * dist;
    if (Math.hypot(tx, tz) < 20 || Math.hypot(tx + 95, tz + 24) < 12) continue;
    const ty = groundHeightAt(tx, tz);
    const s = 0.85 + rand() * 0.45;
    dummy.position.set(tx, ty - 0.1, tz);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    treesMesh.setMatrixAt(tIdx, dummy.matrix);
    trunksMesh.setMatrixAt(tIdx, dummy.matrix);

    if (!inEldoria && rand() > 0.55) {
      // Sakura blossoms in Aetheria!
      treeColor.set('#f472b6').offsetHSL((rand() - 0.5) * 0.04, 0, (rand() - 0.5) * 0.08);
    } else {
      treeColor.set(inEldoria ? '#10b981' : '#22c55e').offsetHSL((rand() - 0.5) * 0.05, 0, (rand() - 0.5) * 0.1);
    }
    treesMesh.setColorAt(tIdx, treeColor);
    tIdx++;
  }
  treesMesh.instanceMatrix.needsUpdate = true;
  trunksMesh.instanceMatrix.needsUpdate = true;
  if (treesMesh.instanceColor) treesMesh.instanceColor.needsUpdate = true;
  treesMesh.computeBoundingSphere();
  trunksMesh.computeBoundingSphere();
  worldGroup.add(treesMesh, trunksMesh);

  // 5. Instanced Glowing Elemental Crystal Spires across Frostveil, Ignareth & Voidlands
  const crystalCount = 48;
  const cryGeo = new THREE.OctahedronGeometry(1.1, 0);
  cryGeo.scale(0.65, 2.3, 0.65);
  cryGeo.translate(0, 1.8, 0);
  const cryMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: '#3b82f6',
    emissiveIntensity: 0.45,
    roughness: 0.18,
    metalness: 0.25,
  });
  const crystalsMesh = new THREE.InstancedMesh(cryGeo, cryMat, crystalCount);
  crystalsMesh.castShadow = true;

  for (let i = 0; i < crystalCount; i++) {
    const regionPick = i % 3;
    const base =
      regionPick === 0
        ? REGIONS.frostveil.center
        : regionPick === 1
          ? REGIONS.ignareth.center
          : REGIONS.voidlands.center;
    const a = rand() * Math.PI * 2;
    const d = 14 + rand() * 36;
    const cx = base[0] + Math.cos(a) * d;
    const cz = base[1] + Math.sin(a) * d;
    const cy = groundHeightAt(cx, cz);
    dummy.position.set(cx, cy - 0.2, cz);
    dummy.rotation.set((rand() - 0.5) * 0.35, rand() * Math.PI, (rand() - 0.5) * 0.35);
    dummy.scale.setScalar(0.8 + rand() * 0.9);
    dummy.updateMatrix();
    crystalsMesh.setMatrixAt(i, dummy.matrix);
    const col =
      regionPick === 0 ? '#7dd3fc' : regionPick === 1 ? '#fb923c' : '#c084fc';
    crystalsMesh.setColorAt(i, treeColor.set(col));
  }
  crystalsMesh.instanceMatrix.needsUpdate = true;
  if (crystalsMesh.instanceColor) crystalsMesh.instanceColor.needsUpdate = true;
  crystalsMesh.computeBoundingSphere();
  worldGroup.add(crystalsMesh);

  // 6. Fast-Travel Shrines (1 per region)
  for (const reg of REGION_LIST) {
    const [sx, , sz] = reg.shrinePosition;
    const sy = groundHeightAt(sx, sz);
    const shrineGroup = new THREE.Group();
    shrineGroup.position.set(sx, sy, sz);

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.5, 0.5, 8), stoneMat);
    plinth.position.y = 0.25;
    plinth.receiveShadow = true;

    const obelisk = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.65, 0),
      new THREE.MeshStandardMaterial({
        color: '#a5f3fc',
        emissive: '#38bdf8',
        emissiveIntensity: 1.4,
        roughness: 0.15,
      }),
    );
    obelisk.scale.set(0.7, 1.8, 0.7);
    obelisk.position.y = 2.1;
    floatingObjects.push({ mesh: obelisk, baseY: 2.1, speed: 2.0, phase: sx * 0.1 });

    const haloMat = createMagicCircleMaterial('#38bdf8');
    shrineHalos.push(haloMat);
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), haloMat);
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.54;

    shrineGroup.add(plinth, obelisk, halo);
    worldGroup.add(shrineGroup);

    interactables.push({
      id: `shrine_${reg.id}`,
      type: 'shrine',
      region: reg.id,
      position: new THREE.Vector3(sx, sy, sz),
      label: `${reg.name} Sanctuary Shrine (Fast Travel & Heal)`,
      mesh: shrineGroup,
    });
  }

  // 7. Collectible Starlight Shards
  const shardMat = new THREE.MeshStandardMaterial({
    color: '#fde047',
    emissive: '#f59e0b',
    emissiveIntensity: 1.5,
    roughness: 0.1,
    metalness: 0.4,
  });
  for (const shard of WORLD_SHARDS) {
    const [x, , z] = shard.position;
    const y = groundHeightAt(x, z);
    const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.52, 0), shardMat);
    mesh.position.set(x, y + 1.15, z);
    floatingObjects.push({ mesh, baseY: y + 1.15, speed: 2.6, phase: x });
    worldGroup.add(mesh);

    interactables.push({
      id: shard.id,
      type: 'shard',
      region: shard.region,
      position: new THREE.Vector3(x, y, z),
      label: `Collect ${shard.label}`,
      mesh,
      collected: false,
    });
  }

  // 8. Hidden Arcane Discovery Pedestals (Unlock Evolved Forms of Signature Spells)
  const discoveries: Array<{
    id: string;
    region: RegionId;
    pos: [number, number];
    unlockSpellId: string;
    label: string;
    color: string;
  }> = [
    {
      id: 'discovery_eldoria_eclipse',
      region: 'eldoria',
      pos: [-86, -24],
      unlockSpellId: 'eclipse_dominion',
      label: 'Ancient Tome: Eclipse Dominion Evolution',
      color: '#a855f7',
    },
    {
      id: 'discovery_frostveil_thunder',
      region: 'frostveil',
      pos: [-26, -104],
      unlockSpellId: 'heavens_thunder',
      label: "Conductive Altar: Heaven's Thunder Evolution",
      color: '#fde047',
    },
    {
      id: 'discovery_ignareth_dragon',
      region: 'ignareth',
      pos: [116, -16],
      unlockSpellId: 'celestial_dragon',
      label: 'Caldera Obelisk: Celestial Dragon Evolution',
      color: '#34d399',
    },
    {
      id: 'discovery_voidlands_singularity',
      region: 'voidlands',
      pos: [88, -126],
      unlockSpellId: 'astral_singularity',
      label: 'Shattered Monolith: Astral Singularity Evolution',
      color: '#c084fc',
    },
  ];

  for (const d of discoveries) {
    const [dx, dz] = d.pos;
    const dy = groundHeightAt(dx, dz);
    const ped = new THREE.Group();
    ped.position.set(dx, dy, dz);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 0.9, 6), stoneMat);
    base.position.y = 0.45;
    const tome = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.2, 0.95),
      new THREE.MeshStandardMaterial({
        color: d.color,
        emissive: d.color,
        emissiveIntensity: 1.5,
      }),
    );
    tome.position.y = 1.65;
    tome.rotation.x = 0.35;
    floatingObjects.push({ mesh: tome, baseY: 1.65, speed: 2.2, phase: dx });

    const ringMat = createMagicCircleMaterial(d.color);
    shrineHalos.push(ringMat);
    const ring = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.1;

    ped.add(base, tome, ring);
    worldGroup.add(ped);

    interactables.push({
      id: d.id,
      type: 'discovery',
      region: d.region,
      position: new THREE.Vector3(dx, dy, dz),
      label: `Examine ${d.label}`,
      mesh: ped,
      collected: false,
      unlockSpellId: d.unlockSpellId,
    });
  }

  const dispose = () => {
    terrainGeo.dispose();
    terrainMat.dispose();
    lakeGeo.dispose();
    lakeMat.dispose();
    magmaGeo.dispose();
    magmaMat.dispose();
    stoneTex.dispose();
    voidRuneTex.dispose();
    shrineHalos.forEach((m) => m.dispose());
  };

  return {
    worldGroup,
    interactables,
    shrineHalos,
    floatingObjects,
    treesMesh,
    crystalsMesh,
    dispose,
  };
}
