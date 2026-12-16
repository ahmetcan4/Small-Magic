import type RAPIER from '@dimforge/rapier3d-compat';

/** Collider shapes supported by the sandbox. Convex hull points are local-space xyz triples. */
export type ColliderShape =
  | { type: 'cuboid'; hx: number; hy: number; hz: number }
  | { type: 'sphere'; radius: number }
  | { type: 'cylinder'; halfHeight: number; radius: number }
  | { type: 'capsule'; halfHeight: number; radius: number }
  | { type: 'convex'; points: Float32Array };

export function shapeVolume(shape: ColliderShape): number {
  switch (shape.type) {
    case 'cuboid':
      return 8 * shape.hx * shape.hy * shape.hz;
    case 'sphere':
      return (4 / 3) * Math.PI * shape.radius ** 3;
    case 'cylinder':
      return Math.PI * shape.radius ** 2 * (2 * shape.halfHeight);
    case 'capsule':
      return Math.PI * shape.radius ** 2 * (2 * shape.halfHeight) + (4 / 3) * Math.PI * shape.radius ** 3;
    case 'convex': {
      // Bounding-box estimate scaled by a typical hull fill ratio; only used for default density.
      let minX = Infinity, minY = Infinity, minZ = Infinity, maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
      for (let i = 0; i < shape.points.length; i += 3) {
        minX = Math.min(minX, shape.points[i]); maxX = Math.max(maxX, shape.points[i]);
        minY = Math.min(minY, shape.points[i + 1]); maxY = Math.max(maxY, shape.points[i + 1]);
        minZ = Math.min(minZ, shape.points[i + 2]); maxZ = Math.max(maxZ, shape.points[i + 2]);
      }
      return Math.max(0.01, (maxX - minX) * (maxY - minY) * (maxZ - minZ) * 0.55);
    }
  }
}

/** Largest half-extent along any axis, used for placement and bounding radii. */
export function shapeHalfExtents(shape: ColliderShape): [number, number, number] {
  switch (shape.type) {
    case 'cuboid':
      return [shape.hx, shape.hy, shape.hz];
    case 'sphere':
      return [shape.radius, shape.radius, shape.radius];
    case 'cylinder':
      return [shape.radius, shape.halfHeight, shape.radius];
    case 'capsule':
      return [shape.radius, shape.halfHeight + shape.radius, shape.radius];
    case 'convex': {
      let mx = 0, my = 0, mz = 0;
      for (let i = 0; i < shape.points.length; i += 3) {
        mx = Math.max(mx, Math.abs(shape.points[i]));
        my = Math.max(my, Math.abs(shape.points[i + 1]));
        mz = Math.max(mz, Math.abs(shape.points[i + 2]));
      }
      return [mx, my, mz];
    }
  }
}

export function createColliderDesc(rapier: typeof RAPIER, shape: ColliderShape): RAPIER.ColliderDesc {
  switch (shape.type) {
    case 'cuboid':
      return rapier.ColliderDesc.cuboid(shape.hx, shape.hy, shape.hz);
    case 'sphere':
      return rapier.ColliderDesc.ball(shape.radius);
    case 'cylinder':
      return rapier.ColliderDesc.cylinder(shape.halfHeight, shape.radius);
    case 'capsule':
      return rapier.ColliderDesc.capsule(shape.halfHeight, shape.radius);
    case 'convex': {
      const hull = rapier.ColliderDesc.convexHull(shape.points);
      if (hull) return hull;
      // Degenerate point cloud: fall back to its bounding box so the object still collides.
      const [hx, hy, hz] = shapeHalfExtents(shape);
      return rapier.ColliderDesc.cuboid(Math.max(0.05, hx), Math.max(0.05, hy), Math.max(0.05, hz));
    }
  }
}

/**
 * Collects unique vertices of a (non-indexed or indexed) position buffer, applying a uniform XYZ scale
 * and offset, so a render mesh can drive a convex hull collider that matches it.
 */
export function hullPointsFromPositions(
  positions: ArrayLike<number>,
  scale: [number, number, number] = [1, 1, 1],
  offset: [number, number, number] = [0, 0, 0],
): Float32Array {
  const seen = new Set<string>();
  const out: number[] = [];
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i] * scale[0] + offset[0];
    const y = positions[i + 1] * scale[1] + offset[1];
    const z = positions[i + 2] * scale[2] + offset[2];
    const key = `${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(x, y, z);
  }
  return new Float32Array(out);
}
