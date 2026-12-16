import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { EnemyManager, type ActiveEnemy } from '../src/enemies/enemyManager';
import { armorMultiplier } from '../src/enemies/enemyDatabase';
import { groundHeightAt } from '../src/world/terrain';

function makeManager() {
  const hits: Array<{ dmg: number }> = [];
  const defeated: string[] = [];
  const mgr = new EnemyManager(
    new THREE.Scene(),
    new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1),
    {
      onEnemyDamaged: () => {},
      onEnemyDefeated: (e) => { defeated.push(e.id); },
      onAttackPlayer: (dmg) => { hits.push({ dmg }); },
    },
  );
  // isolate from the world spawns
  for (const e of mgr.enemies) mgr.enemies.length && e.mesh.parent?.remove(e.mesh);
  mgr.enemies.length = 0;
  return { mgr, hits, defeated };
}

const player = (x: number, z: number) => new THREE.Vector3(x, groundHeightAt(x, z), z);
const run = (mgr: EnemyManager, seconds: number, p: THREE.Vector3, detect = 1) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) mgr.update(1 / 60, p, false, detect);
};
const get = (mgr: EnemyManager, id: string): ActiveEnemy => mgr.enemies.find((e) => e.id === id)!;

describe('enemy AI', () => {
  it('training dummies never attack or move, take damage and recover', () => {
    const { mgr, hits } = makeManager();
    mgr.spawnEnemy('d', 'training_dummy', 'aetheria', 1, 0, 0);
    const d = get(mgr, 'd');
    run(mgr, 5, player(1, 0));
    expect(hits.length).toBe(0);
    expect(d.position.x).toBe(0);
    mgr.damageEnemy(d, 200, 'physical', false, new THREE.Vector3());
    const hurt = d.hp;
    expect(hurt).toBeLessThan(d.maxHp);
    run(mgr, 8, player(1, 0));
    expect(d.hp).toBeGreaterThan(hurt);
  });

  it('melee attacks land only after the wind-up and can be dodged by leaving range', () => {
    const { mgr, hits } = makeManager();
    mgr.spawnEnemy('g', 'goblin_raider', 'aetheria', 1, 0, 0);
    const g = get(mgr, 'g');
    const near = player(1.5, 0);
    g.attackCooldown = 0;
    run(mgr, 0.2, near);
    expect(g.windupTimer).toBeGreaterThan(0);
    expect(hits.length).toBe(0); // telegraphing, not yet dealt
    run(mgr, 0.6, near);
    expect(hits.length).toBe(1);

    // Second enemy: the player steps away during the wind-up
    const { mgr: m2, hits: h2 } = makeManager();
    m2.spawnEnemy('g2', 'goblin_raider', 'aetheria', 1, 0, 0);
    const g2 = get(m2, 'g2');
    g2.attackCooldown = 0;
    run(m2, 0.1, player(1.5, 0));
    expect(g2.windupTimer).toBeGreaterThan(0);
    g2.velocity.set(0, 0, 0);
    const far = player(5.5, 0);
    // enemy gives chase: keep the player outside attack range * 1.3 at release time
    g2.position.set(0, groundHeightAt(0, 0), 0);
    run(m2, 0.4, far);
    expect(h2.length).toBe(0);
  });

  it('ranged enemies fire travelling projectiles that hit a stationary player but miss a mover', () => {
    const { mgr, hits } = makeManager();
    mgr.spawnEnemy('i', 'ice_elemental', 'frostveil', 1, 0, 0);
    const i = get(mgr, 'i');
    i.attackCooldown = 0;
    const p = player(6, 0);
    run(mgr, 0.9, p);
    expect(mgr.projectiles.some((q) => q.active)).toBe(true);
    expect(hits.length).toBe(0); // still in flight
    run(mgr, 1.2, p);
    expect(hits.length).toBeGreaterThanOrEqual(1);

    const { mgr: m2, hits: h2 } = makeManager();
    m2.spawnEnemy('i2', 'ice_elemental', 'frostveil', 1, 0, 0);
    const i2 = get(m2, 'i2');
    i2.attackCooldown = 0;
    run(m2, 0.9, player(6, 0));
    run(m2, 1.5, player(6, 12)); // player has sidestepped far off the projectile line
    expect(h2.length).toBe(0);
  });

  it('projectile pool is capped', () => {
    const { mgr } = makeManager();
    expect(mgr.projectiles.length).toBe(24);
  });

  it('armored enemies resist physical damage but not earth, lightning, arcane or void', () => {
    expect(armorMultiplier(0.55, 'physical')).toBeCloseTo(0.45);
    expect(armorMultiplier(0.55, 'fire')).toBeCloseTo(0.45);
    for (const el of ['earth', 'lightning', 'arcane', 'void'] as const) expect(armorMultiplier(0.55, el)).toBe(1);
    const { mgr } = makeManager();
    mgr.spawnEnemy('k', 'dark_knight', 'eldoria', 1, 0, 0);
    mgr.spawnEnemy('k2', 'dark_knight', 'eldoria', 1, 20, 0);
    const a = get(mgr, 'k'), b = get(mgr, 'k2');
    mgr.damageEnemy(a, 100, 'physical', false, new THREE.Vector3());
    mgr.damageEnemy(b, 100, 'earth', false, new THREE.Vector3());
    expect(a.maxHp - a.hp).toBeLessThan(b.maxHp - b.hp);
  });

  it('assassins shadow-step behind the player and flyers hover above the ground', () => {
    const { mgr } = makeManager();
    mgr.spawnEnemy('s', 'shadow_stalker', 'aetheria', 1, 0, 0);
    const s = get(mgr, 's');
    s.blinkCooldown = 0;
    const p = player(12, 0);
    run(mgr, 0.05, p);
    expect(Math.hypot(s.position.x - p.x, s.position.z - p.z)).toBeLessThan(3.5);

    mgr.spawnEnemy('w', 'sky_wyvern', 'frostveil', 1, 40, 40);
    const w = get(mgr, 'w');
    run(mgr, 1, player(75, 40));
    expect(w.position.y).toBeGreaterThan(groundHeightAt(40, 40) + 2);
  });

  it('stun freezes enemy actions and shadow-form concealment shortens detection', () => {
    const { mgr, hits } = makeManager();
    mgr.spawnEnemy('g', 'goblin_raider', 'aetheria', 1, 0, 0);
    const g = get(mgr, 'g');
    g.stunTimer = 5;
    g.attackCooldown = 0;
    run(mgr, 2, player(1.5, 0));
    expect(hits.length).toBe(0);

    const { mgr: m2 } = makeManager();
    m2.spawnEnemy('c', 'goblin_raider', 'aetheria', 1, 0, 0);
    const c = get(m2, 'c');
    run(m2, 0.3, player(12, 0), 1);
    expect(c.aiState).toBe('chase');
    c.aiState = 'patrol';
    run(m2, 0.3, player(12, 0), 0.35);
    expect(c.aiState).toBe('patrol');
  });
});
