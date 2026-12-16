import * as THREE from 'three';
import { groundHeightAt } from '../world/terrain';

export const MAX_SHADOW_SERVANTS = 3;
export const SHADOW_SERVANT_TTL = 12;

export interface ServantTarget {
  id: string;
  position: THREE.Vector3;
  radius: number;
  hit: (damage: number, knockback: THREE.Vector3) => void;
}

export interface ShadowServant {
  mesh: THREE.Group;
  ttl: number;
  strikeTimer: number;
  damage: number;
}

/**
 * Allied shadow clones: they chase the nearest enemy and strike it periodically.
 * The count is capped; summoning again replaces the oldest servants.
 */
export class ShadowSummons {
  public servants: ShadowServant[] = [];
  private geometry = new THREE.CapsuleGeometry(0.34, 0.95, 4, 8);
  private material = new THREE.MeshBasicMaterial({ color: '#1e1b4b', transparent: true, opacity: 0.82 });
  private eyeMaterial = new THREE.MeshBasicMaterial({ color: '#c084fc' });

  constructor(private group: THREE.Group) {}

  public summon(center: THREE.Vector3, damage: number, count = MAX_SHADOW_SERVANTS): void {
    while (this.servants.length + count > MAX_SHADOW_SERVANTS && this.servants.length > 0) {
      this.remove(this.servants.shift()!);
    }
    for (let i = 0; i < Math.min(count, MAX_SHADOW_SERVANTS); i++) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(this.geometry, this.material);
      body.position.y = 0.9;
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), this.eyeMaterial);
      eye.position.set(0, 1.45, 0.28);
      g.add(body, eye);
      const ang = (i / count) * Math.PI * 2;
      const x = center.x + Math.cos(ang) * 2.2;
      const z = center.z + Math.sin(ang) * 2.2;
      g.position.set(x, groundHeightAt(x, z), z);
      this.group.add(g);
      this.servants.push({ mesh: g, ttl: SHADOW_SERVANT_TTL, strikeTimer: 0.4 + i * 0.25, damage });
    }
  }

  public update(dt: number, targets: ServantTarget[], playerPos: THREE.Vector3): void {
    for (let i = this.servants.length - 1; i >= 0; i--) {
      const s = this.servants[i];
      s.ttl -= dt;
      if (s.ttl <= 0) {
        this.remove(s);
        this.servants.splice(i, 1);
        continue;
      }
      const p = s.mesh.position;
      let best: ServantTarget | null = null;
      let bestD = 26;
      for (const t of targets) {
        const d = Math.hypot(t.position.x - p.x, t.position.z - p.z);
        if (d < bestD) {
          bestD = d;
          best = t;
        }
      }
      const goal = best ? best.position : playerPos;
      const stopDist = best ? best.radius + 0.9 : 3.5;
      const dx = goal.x - p.x;
      const dz = goal.z - p.z;
      const d = Math.hypot(dx, dz);
      if (d > stopDist) {
        const step = Math.min(d - stopDist, 9 * dt);
        p.x += (dx / d) * step;
        p.z += (dz / d) * step;
        p.y = groundHeightAt(p.x, p.z);
      }
      if (d > 0.01) s.mesh.rotation.y = Math.atan2(dx, dz);
      s.mesh.scale.setScalar(Math.min(1, (SHADOW_SERVANT_TTL - s.ttl) * 4 + 0.2) * Math.min(1, s.ttl * 2));

      s.strikeTimer -= dt;
      if (best && s.strikeTimer <= 0 && d <= stopDist + 0.6) {
        s.strikeTimer = 0.85;
        best.hit(s.damage, new THREE.Vector3(dx, 0.2, dz).normalize().multiplyScalar(4));
      }
    }
  }

  public clear(): void {
    for (const s of this.servants) this.remove(s);
    this.servants = [];
  }

  private remove(s: ShadowServant): void {
    this.group.remove(s.mesh);
  }
}
