import * as THREE from 'three';
import { ShadowSummons, type ServantTarget } from './shadowSummons';
import type { PlayerBuffKind } from './playerBuffs';
import { consumeArcaneCharge, ARCANE_SURGE_CHARGES, ARCANE_SURGE_DURATION } from './elementalReactions';
import type { ArcaneAmplifier } from './elementalReactions';
import type { CustomSpellData, ElementType, MagicElement, SpellDefinition } from '../core/types';
import { ELEMENT_COLORS } from '../core/constants';
import {
  calculateSpellDamage,
  findSpellCombo,
  getEffectiveCooldown,
  getEffectiveManaCost,
  SPELLS,
} from './spellDatabase';
import { customSpellToEngineDefinition, ER_SPELL_LIMITS } from './customSpellSchema';
import type { PhysicsWorld } from '../physics/physicsWorld';
import type { DestructionSystem } from '../destruction/destructionSystem';
import { freezeWaterAt, groundHeightAt, isConductiveWaterAt, meltWaterAt } from '../world/terrain';
import { createFresnelAuraMaterial, createMagicCircleMaterial } from '../shaders/animeShaders';
import { evaluateConditionalGraph } from './spellNodeGraph';
import { applyEvolutionBranchToSpell } from './spellEvolution';
import type { SpellNodeGraph } from '../core/types';

export interface SpellHitTarget {
  id: string;
  position: THREE.Vector3;
  radius: number;
  activeElement?: MagicElement | null;
  isWet?: boolean;
  isBurning?: boolean;
  isFrozen?: boolean;
  applyHit: (
    damage: number,
    element: ElementType,
    isCrit: boolean,
    knockback: THREE.Vector3,
    status?: SpellDefinition['statusEffect'],
    statusDuration?: number,
    isCombo?: boolean,
  ) => void;
}

interface RegisteredCustomSpell {
  def: SpellDefinition;
  colorPrimary: string;
  colorSecondary: string;
  particleCount: number;
  physicsObjectLimit: number;
  nodeGraph?: SpellNodeGraph;
}

interface ActiveProjectile {
  spell: SpellDefinition;
  level: number;
  isEvolved: boolean;
  colorPrimary: string;
  colorSecondary: string;
  mesh: THREE.Group;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  ttl: number;
  maxTtl: number;
  damage: number;
  isCrit: boolean;
  hitTargetIds: Set<string>;
  nodeGraph?: SpellNodeGraph;
  chainBonus?: number;
}

interface ActiveField {
  id: string;
  kind:
    | 'tornado'
    | 'black_hole'
    | 'cryo_ground'
    | 'thunderstorm'
    | 'cryo_electric'
    | 'chrono_rift'
    | 'ice_wall'
    | 'beam'
    | 'inferno_tornado'
    | 'domain'
    | 'barrier'
    | 'afterimage'
    | 'dragon_trail';
  element: MagicElement;
  mesh: THREE.Group;
  pos: THREE.Vector3;
  dir: THREE.Vector3;
  ttl: number;
  maxTtl: number;
  tickTimer: number;
  radius: number;
  damagePerTick: number;
  physicsForce: number;
  physicsObjectLimit: number;
  bodyId?: string;
  detonateOnExpire?: boolean;
  detonationDamage?: number;
  isEvolved?: boolean;
  followPlayer?: boolean;
  afterimageStartPositions?: THREE.Vector3[];
  afterimageDetonated?: boolean;
}

interface PooledVfxBurst {
  active: boolean;
  mesh: THREE.Mesh;
  ttl: number;
  maxTtl: number;
  maxScale: number;
}

export interface SpellSystemCallbacks {
  onPlaySfx: (kind: string) => void;
  onComboTriggered: (name: string, color: string) => void;
  onHealPlayer: (hpGain: number, shieldGain: number, duration: number) => void;
  onCameraShake: (amount: number) => void;
  onAirLiftPlayer: (vy: number) => void;
  onTriggerAscension: (duration: number, evolved: boolean) => void;
  onTriggerBarrier: (duration: number, shieldGain: number, evolved: boolean) => void;
  /** Optional hooks for movement abilities and timed buffs (no-ops when omitted, e.g. in tests). */
  onDashPlayer?: (dir: THREE.Vector3, distance: number) => void;
  onTeleportPlayer?: (x: number, z: number) => void;
  onPlayerBuff?: (kind: PlayerBuffKind, duration: number) => void;
}

export class SpellSystem {
  /** Arcane Surge amplifier state (charges and expiry on the spell clock). */
  public arcaneAmp: ArcaneAmplifier = { charges: 0, expiresAt: 0 };
  private clock = 0;
  /** Global multipliers set each frame by the engine from player buffs. */
  public damageMultiplier = 1;
  public cooldownRate = 1;
  public summons!: ShadowSummons;

  public cooldowns: Record<string, number> = {};
  private projectiles: ActiveProjectile[] = [];
  private fields: ActiveField[] = [];
  private bursts: PooledVfxBurst[] = [];
  private group = new THREE.Group();
  private fieldSeq = 0;
  private customSpells: Record<string, RegisteredCustomSpell> = {};
  private evolvedSpellIds = new Set<string>();
  private chosenBranches: Record<string, 'a' | 'b'> = {};

  constructor(
    scene: THREE.Scene,
    private physics: PhysicsWorld,
    private destruction: DestructionSystem,
    private callbacks: SpellSystemCallbacks,
  ) {
    scene.add(this.group);
    this.summons = new ShadowSummons(this.group);
    const ringGeo = new THREE.SphereGeometry(1, 14, 12);
    for (let i = 0; i < 28; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.7,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.bursts.push({ active: false, mesh, ttl: 0, maxTtl: 0.5, maxScale: 4 });
    }
  }

  public setCustomSpells(spells: CustomSpellData[]): void {
    const next: Record<string, RegisteredCustomSpell> = {};
    for (const s of spells) {
      next[s.id] = {
        def: customSpellToEngineDefinition(s),
        colorPrimary: s.colorPrimary,
        colorSecondary: s.colorSecondary,
        particleCount: s.particleCount,
        physicsObjectLimit: s.physicsObjectLimit,
        nodeGraph: s.nodeGraph,
      };
    }
    this.customSpells = next;
  }

  public setEvolvedSpells(ids: string[]): void {
    this.evolvedSpellIds = new Set(ids);
  }

  public setChosenBranches(branches: Record<string, 'a' | 'b'>): void {
    this.chosenBranches = { ...branches };
  }

  public hasActiveDomain(): boolean {
    return this.fields.some((f) => f.kind === 'domain');
  }

  public isPointInDomain(pos: THREE.Vector3): { active: boolean; evolved: boolean } {
    for (const f of this.fields) {
      if (f.kind === 'domain' && f.pos.distanceTo(pos) <= f.radius) {
        return { active: true, evolved: Boolean(f.isEvolved) };
      }
    }
    return { active: false, evolved: false };
  }

  public resolveSpell(spellId: string): {
    spell: SpellDefinition | null;
    colorPrimary: string;
    colorSecondary: string;
    physicsObjectLimit: number;
    nodeGraph?: SpellNodeGraph;
  } {
    const builtIn = SPELLS[spellId];
    if (builtIn) {
      const ec = ELEMENT_COLORS[builtIn.element];
      return {
        spell: builtIn,
        colorPrimary: ec.primary,
        colorSecondary: ec.glow,
        physicsObjectLimit: 16,
      };
    }
    const custom = this.customSpells[spellId];
    if (custom) {
      return {
        spell: custom.def,
        colorPrimary: custom.colorPrimary,
        colorSecondary: custom.colorSecondary,
        physicsObjectLimit: custom.physicsObjectLimit,
        nodeGraph: custom.nodeGraph,
      };
    }
    return { spell: null, colorPrimary: '#a855f7', colorSecondary: '#38bdf8', physicsObjectLimit: 12 };
  }

  public canCast(spellId: string, currentMana: number, spellLevel: number): boolean {
    const { spell } = this.resolveSpell(spellId);
    if (!spell) return false;
    if ((this.cooldowns[spellId] ?? 0) > 0) return false;
    return currentMana >= getEffectiveManaCost(spell, spellLevel);
  }

  public emitAscensionSwordWave(
    origin: THREE.Vector3,
    aimDir: THREE.Vector3,
    damage: number,
    isCrit: boolean,
  ): void {
    const forward = aimDir.clone().setY(0).normalize();
    if (forward.lengthSq() < 0.01) forward.set(0, 0, 1);

    const g = this.buildSlashWaveMesh('#f59e0b', '#e879f9', 2.4);
    const spawnPos = origin.clone().add(new THREE.Vector3(0, 1.15, 0)).addScaledVector(forward, 1.2);
    g.position.copy(spawnPos);
    g.rotation.y = Math.atan2(forward.x, forward.z);
    this.group.add(g);

    this.projectiles.push({
      spell: {
        ...SPELLS.void_sever,
        id: 'ascension_slash_wave',
        element: 'light',
        radius: 2.8,
        physicsForce: 28,
      },
      level: 1,
      isEvolved: true,
      colorPrimary: '#f59e0b',
      colorSecondary: '#e879f9',
      mesh: g,
      pos: spawnPos,
      vel: forward.multiplyScalar(32),
      ttl: 0.7,
      maxTtl: 0.7,
      damage,
      isCrit,
      hitTargetIds: new Set<string>(),
    });
  }

  public castSpell(
    spellId: string,
    origin: THREE.Vector3,
    aimDir: THREE.Vector3,
    spellLevel: number,
    spellPower: number,
    critChance: number,
    consumeMana: (amount: number) => void,
    targets: SpellHitTarget[],
  ): boolean {
    const { spell: baseSpell, colorPrimary, colorSecondary, physicsObjectLimit, nodeGraph } =
      this.resolveSpell(spellId);
    if (!baseSpell) return false;
    const branched = applyEvolutionBranchToSpell(baseSpell, this.chosenBranches);
    let spell = branched.spell;

    const cost = getEffectiveManaCost(spell, spellLevel);
    if ((this.cooldowns[spellId] ?? 0) > 0) return false;

    // Arcane Surge: amplify this cast (Surge itself is not amplified).
    let arcaneDamageMult = 1;
    if (spell.id !== 'arcane_surge') {
      const amp = consumeArcaneCharge(this.arcaneAmp, this.clock);
      arcaneDamageMult = amp.damageMult;
      if (amp.radiusMult !== 1) {
        spell = { ...spell, radius: spell.radius * amp.radiusMult };
        this.callbacks.onPlaySfx('arcane');
      }
    }

    consumeMana(cost);
    this.cooldowns[spellId] = getEffectiveCooldown(spell, spellLevel);

    const isEvolved = this.evolvedSpellIds.has(spellId);
    const calc = calculateSpellDamage(spell, spellLevel, spellPower, critChance, Math.random, isEvolved);
    const domainCheck = this.isPointInDomain(origin);
    const domainBonus = domainCheck.active ? (domainCheck.evolved ? 1.5 : 1.35) : 1.0;
    const damage = Math.round(calc.damage * domainBonus * arcaneDamageMult * this.damageMultiplier);
    const isCrit = calc.isCrit;

    const forward = aimDir.clone().setY(0).normalize();
    if (forward.lengthSq() < 0.01) forward.set(0, 0, 1);

    // Trigger signature SFX
    if (spell.id === 'void_sever') this.callbacks.onPlaySfx('void_sever');
    else if (spell.castType === 'phoenix') this.callbacks.onPlaySfx('phoenix');
    else if (spell.castType === 'dragon') this.callbacks.onPlaySfx('dragon');
    else if (spell.castType === 'domain') this.callbacks.onPlaySfx('domain');
    else if (spell.castType === 'ascension') this.callbacks.onPlaySfx('ascension');
    else if (spell.castType === 'barrier') this.callbacks.onPlaySfx('barrier');
    else if (spell.castType === 'afterimage') this.callbacks.onPlaySfx('afterimage');
    else this.callbacks.onPlaySfx(spell.element);

    // 1. Standard Projectile (supports Branch A projectile splitting!)
    if (spell.castType === 'projectile') {
      const count = Math.max(1, branched.splitCount);
      for (let idx = 0; idx < count; idx++) {
        const g = new THREE.Group();
        const core = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.44, 1),
          new THREE.MeshBasicMaterial({ color: colorPrimary }),
        );
        const aura = new THREE.Mesh(
          new THREE.SphereGeometry(0.68, 10, 10),
          createFresnelAuraMaterial(colorSecondary, 0.78),
        );
        g.add(core, aura);
        const spreadOffset = count === 1 ? 0 : (idx - (count - 1) / 2) * 0.16;
        const dir = aimDir.clone().normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), spreadOffset);
        const spawnPos = origin.clone().add(new THREE.Vector3(0, 1.3, 0)).addScaledVector(forward, 1.2);
        g.position.copy(spawnPos);
        this.group.add(g);

        this.projectiles.push({
          spell,
          level: spellLevel,
          isEvolved,
          colorPrimary,
          colorSecondary,
          mesh: g,
          pos: spawnPos,
          vel: dir.multiplyScalar(spell.speed || 30),
          ttl: spell.duration,
          maxTtl: spell.duration,
          damage: count > 1 ? Math.round(damage * 0.75) : damage,
          isCrit,
          hitTargetIds: new Set<string>(),
          nodeGraph,
          chainBonus: branched.chainBonus,
        });
      }
      return true;
    }

    // 2. Dimensional Crescent Slash Wave (Void Sever & Custom Slash Waves)
    if (spell.castType === 'slash_wave') {
      const count = Math.max(1, branched.splitCount);
      for (let idx = 0; idx < count; idx++) {
        const scale = isEvolved ? 1.35 : 1.0;
        const g = this.buildSlashWaveMesh(colorPrimary, colorSecondary, scale);
        const spread = count === 1 ? 0 : (idx - (count - 1) / 2) * 0.2;
        const dir = forward.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), spread);
        const spawnPos = origin.clone().add(new THREE.Vector3(0, 1.2, 0)).addScaledVector(dir, 1.4);
        g.position.copy(spawnPos);
        g.rotation.y = Math.atan2(dir.x, dir.z);
        this.group.add(g);

        this.projectiles.push({
          spell,
          level: spellLevel,
          isEvolved,
          colorPrimary,
          colorSecondary,
          mesh: g,
          pos: spawnPos,
          vel: dir.multiplyScalar(spell.speed || 32),
          ttl: spell.duration,
          maxTtl: spell.duration,
          damage: count > 1 ? Math.round(damage * 0.78) : damage,
          isCrit,
          hitTargetIds: new Set<string>(),
          nodeGraph,
        });
      }
      this.callbacks.onCameraShake(0.24);
      return true;
    }

    // 3. Crimson Phoenix (Diving Flaming Bird -> Spreading Firestorm)
    if (spell.castType === 'phoenix') {
      const g = this.buildPhoenixMesh(colorPrimary, colorSecondary, isEvolved ? 1.3 : 1.0);
      const spawnPos = origin.clone().add(new THREE.Vector3(0, 3.8, 0)).addScaledVector(forward, 1.0);
      g.position.copy(spawnPos);
      g.rotation.y = Math.atan2(forward.x, forward.z);
      this.group.add(g);

      const diveDir = forward.clone().add(new THREE.Vector3(0, -0.22, 0)).normalize();
      this.projectiles.push({
        spell,
        level: spellLevel,
        isEvolved,
        colorPrimary,
        colorSecondary,
        mesh: g,
        pos: spawnPos,
        vel: diveDir.multiplyScalar(spell.speed || 24),
        ttl: 1.05,
        maxTtl: 1.05,
        damage,
        isCrit,
        hitTargetIds: new Set<string>(),
      });
      this.callbacks.onCameraShake(0.35);
      return true;
    }

    // 4. Celestial Dragon (Undulating Multi-Segment Elemental Dragon)
    if (spell.castType === 'dragon') {
      const g = this.buildDragonMesh('#34d399', '#38bdf8', isEvolved ? 1.25 : 1.0);
      const spawnPos = origin.clone().add(new THREE.Vector3(0, 1.6, 0)).addScaledVector(forward, 1.8);
      g.position.copy(spawnPos);
      g.rotation.y = Math.atan2(forward.x, forward.z);
      this.group.add(g);

      this.projectiles.push({
        spell,
        level: spellLevel,
        isEvolved,
        colorPrimary: '#34d399',
        colorSecondary: '#38bdf8',
        mesh: g,
        pos: spawnPos,
        vel: forward.clone().multiplyScalar(spell.speed || 22),
        ttl: spell.duration,
        maxTtl: spell.duration,
        damage,
        isCrit,
        hitTargetIds: new Set<string>(),
      });
      this.callbacks.onCameraShake(0.45);
      return true;
    }

    // 4b. Movement and summon abilities
    if (spell.castType === 'dash') {
      const dist = spell.range;
      const end = origin.clone().addScaledVector(forward, dist);
      const ab = end.clone().sub(origin).setY(0);
      const abLen2 = Math.max(0.0001, ab.lengthSq());
      for (const t of targets) {
        const ap = t.position.clone().sub(origin).setY(0);
        const k = Math.min(1, Math.max(0, ap.dot(ab) / abLen2));
        const closest = origin.clone().addScaledVector(ab, k);
        const d = Math.hypot(t.position.x - closest.x, t.position.z - closest.z);
        if (d <= spell.radius + t.radius) {
          t.applyHit(damage, spell.element, isCrit, forward.clone().multiplyScalar(8).setY(2), spell.statusEffect, spell.statusDuration);
        }
      }
      for (let i = 0; i <= 4; i++) {
        const pt = origin.clone().addScaledVector(ab, i / 4).add(new THREE.Vector3(0, 1, 0));
        this.destruction.damageInRadius(pt, spell.radius * 0.7, Math.round(damage * 0.5), 'lightning');
        this.spawnBurst(pt, colorPrimary, 2.2, 0.35);
      }
      this.callbacks.onDashPlayer?.(forward.clone(), dist);
      this.callbacks.onCameraShake(0.25);
      return true;
    }

    if (spell.castType === 'blink') {
      const dest = origin.clone().addScaledVector(forward, spell.range);
      this.spawnBurst(origin.clone().add(new THREE.Vector3(0, 1, 0)), colorPrimary, 2.6, 0.45);
      this.callbacks.onTeleportPlayer?.(dest.x, dest.z);
      this.detonateArea(dest, spell.radius, damage, spell.element, isCrit, spell.physicsForce, targets, spell.statusEffect, spell.statusDuration, colorPrimary);
      return true;
    }

    if (spell.castType === 'summon') {
      this.summons.summon(origin, Math.max(8, Math.round(damage)));
      this.spawnBurst(origin.clone().add(new THREE.Vector3(0, 0.6, 0)), colorPrimary, 4, 0.7);
      this.callbacks.onCameraShake(0.2);
      return true;
    }

    // 5. Buff spells (Sanctuary Heal & Wind Surge)
    if (spell.castType === 'buff') {
      if (spell.id === 'spirit_blade' || spell.id === 'time_acceleration' || spell.id === 'shadow_transformation') {
        const kind: PlayerBuffKind =
          spell.id === 'spirit_blade' ? 'spirit_blade' : spell.id === 'time_acceleration' ? 'haste' : 'shadow_form';
        this.callbacks.onPlayerBuff?.(kind, spell.duration);
        this.spawnBurst(origin.clone().add(new THREE.Vector3(0, 1, 0)), colorPrimary, 3.4, 0.7);
      } else if (spell.id === 'arcane_surge') {
        this.arcaneAmp = { charges: ARCANE_SURGE_CHARGES, expiresAt: this.clock + ARCANE_SURGE_DURATION };
        this.spawnBurst(origin.clone().add(new THREE.Vector3(0, 1, 0)), colorPrimary, 3.8, 0.8);
      } else if (spell.id === 'sanctuary_heal') {
        this.callbacks.onHealPlayer(Math.round(55 + spellPower * 1.4), 70 + spellPower, spell.duration);
        this.spawnBurst(origin.clone().add(new THREE.Vector3(0, 1, 0)), '#fde047', 4.5, 0.7);
      } else if (spell.id === 'wind_surge') {
        this.callbacks.onAirLiftPlayer(13.5);
        this.detonateArea(origin, spell.radius, damage, spell.element, isCrit, spell.physicsForce, targets, spell.statusEffect, spell.statusDuration, colorPrimary);
      }
      return true;
    }

    // 6. Soul Ascension Transformation
    if (spell.castType === 'ascension') {
      const dur = isEvolved ? 16.0 : spell.duration;
      this.callbacks.onTriggerAscension(dur, isEvolved);
      this.spawnBurst(origin.clone().add(new THREE.Vector3(0, 1.2, 0)), '#f59e0b', 6.5, 0.85);
      this.detonateArea(
        origin,
        spell.radius,
        damage,
        spell.element,
        isCrit,
        spell.physicsForce,
        targets,
        spell.statusEffect,
        spell.statusDuration,
        '#e879f9',
      );
      this.callbacks.onCameraShake(0.5);
      return true;
    }

    // 7. Infinite Barrier / Custom Defensive Barrier
    if (spell.castType === 'barrier') {
      const shieldGain = Math.round(95 + spellPower * 1.8 + (isEvolved ? 60 : 0));
      this.callbacks.onTriggerBarrier(spell.duration, shieldGain, isEvolved);

      const g = new THREE.Group();
      g.position.copy(origin);
      const circle = new THREE.Mesh(
        new THREE.PlaneGeometry(spell.radius * 2, spell.radius * 2),
        createMagicCircleMaterial(colorPrimary),
      );
      circle.rotation.x = -Math.PI / 2;
      circle.position.y = 0.14;
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(spell.radius * 0.72, 16, 12),
        new THREE.MeshBasicMaterial({
          color: colorSecondary,
          transparent: true,
          opacity: 0.18,
          wireframe: true,
        }),
      );
      dome.position.y = 1.1;
      g.add(circle, dome);
      this.group.add(g);

      this.fields.push({
        id: `barrier_${++this.fieldSeq}`,
        kind: 'barrier',
        element: spell.element,
        mesh: g,
        pos: origin.clone(),
        dir: forward,
        ttl: spell.duration,
        maxTtl: spell.duration,
        tickTimer: 0.4,
        radius: spell.radius,
        damagePerTick: Math.round(damage * (isEvolved ? 0.55 : 0.35)),
        physicsForce: spell.physicsForce,
        physicsObjectLimit,
        isEvolved,
        followPlayer: true,
      });
      this.spawnBurst(origin.clone().add(new THREE.Vector3(0, 1.1, 0)), colorPrimary, spell.radius, 0.65);
      return true;
    }

    // 8. Eclipse Dominion (Anti-Gravity Spatial Domain)
    if (spell.castType === 'domain') {
      const domainPos = origin.clone();
      domainPos.y = groundHeightAt(domainPos.x, domainPos.z);

      const g = new THREE.Group();
      g.position.copy(domainPos);

      const floorCircle = new THREE.Mesh(
        new THREE.PlaneGeometry(spell.radius * 2, spell.radius * 2),
        createMagicCircleMaterial('#a855f7'),
      );
      floorCircle.rotation.x = -Math.PI / 2;
      floorCircle.position.y = 0.18;

      const domeShell = new THREE.Mesh(
        new THREE.SphereGeometry(spell.radius, 22, 14, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshBasicMaterial({
          color: '#6d28d9',
          transparent: true,
          opacity: 0.2,
          side: THREE.DoubleSide,
          wireframe: true,
        }),
      );
      const eclipseOrb = new THREE.Mesh(
        new THREE.SphereGeometry(1.1, 14, 14),
        new THREE.MeshBasicMaterial({ color: '#090314' }),
      );
      eclipseOrb.position.y = spell.radius * 0.75;
      const eclipseRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.65, 0.1, 8, 24),
        new THREE.MeshBasicMaterial({ color: '#c084fc' }),
      );
      eclipseRing.position.y = spell.radius * 0.75;
      eclipseRing.rotation.x = Math.PI / 3;

      g.add(floorCircle, domeShell, eclipseOrb, eclipseRing);
      this.group.add(g);

      this.fields.push({
        id: `domain_${++this.fieldSeq}`,
        kind: 'domain',
        element: 'darkness',
        mesh: g,
        pos: domainPos,
        dir: forward,
        ttl: spell.duration,
        maxTtl: spell.duration,
        tickTimer: 0.5,
        radius: spell.radius,
        damagePerTick: Math.round(damage * 0.35),
        physicsForce: 0,
        physicsObjectLimit: 16,
        isEvolved,
      });
      this.spawnBurst(domainPos.clone().add(new THREE.Vector3(0, 1.5, 0)), '#a855f7', spell.radius, 0.9);
      this.callbacks.onCameraShake(0.42);
      return true;
    }

    // 9. Phantom Afterimage (Coordinated Dash Clones)
    if (spell.castType === 'afterimage') {
      const targetPos = origin.clone().addScaledVector(forward, 8.5);
      targetPos.y = groundHeightAt(targetPos.x, targetPos.z);

      const cloneCount = isEvolved ? 5 : 3;
      const g = new THREE.Group();
      const starts: THREE.Vector3[] = [];
      const cloneMat = new THREE.MeshBasicMaterial({
        color: '#a78bfa',
        transparent: true,
        opacity: 0.72,
      });

      for (let i = 0; i < cloneCount; i++) {
        const angle = (i / cloneCount) * Math.PI * 2 + 0.4;
        const offset = new THREE.Vector3(Math.cos(angle) * 5.2, 0, Math.sin(angle) * 5.2);
        const cloneGroup = new THREE.Group();
        const torso = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.25, 7), cloneMat);
        torso.position.y = 0.7;
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), cloneMat);
        head.position.y = 1.5;
        const blade = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 1.2, 0.04),
          new THREE.MeshBasicMaterial({ color: '#6ee7b7' }),
        );
        blade.position.set(0.35, 1.0, 0.35);
        blade.rotation.x = Math.PI * 0.35;
        cloneGroup.add(torso, head, blade);
        cloneGroup.position.copy(targetPos).add(offset);
        cloneGroup.lookAt(targetPos.x, targetPos.y + 0.8, targetPos.z);
        g.add(cloneGroup);
        starts.push(cloneGroup.position.clone());
      }

      this.group.add(g);
      this.fields.push({
        id: `afterimage_${++this.fieldSeq}`,
        kind: 'afterimage',
        element: spell.element,
        mesh: g,
        pos: targetPos,
        dir: forward,
        ttl: 0.9,
        maxTtl: 0.9,
        tickTimer: 0.2,
        radius: spell.radius,
        damagePerTick: damage,
        physicsForce: spell.physicsForce,
        physicsObjectLimit: 10,
        isEvolved,
        afterimageStartPositions: starts,
        afterimageDetonated: false,
      });
      return true;
    }

    // 10. Ice / Earth Bastion Wall
    if (spell.castType === 'wall') {
      const isEarth = spell.element === 'earth';
      const wallPos = origin.clone().addScaledVector(forward, 4.2);
      wallPos.y = groundHeightAt(wallPos.x, wallPos.z) + 1.4;
      const g = new THREE.Group();
      g.position.copy(wallPos);
      g.rotation.y = Math.atan2(forward.x, forward.z);
      const wallMesh = new THREE.Mesh(
        new THREE.BoxGeometry(5.2, 2.8, 0.9),
        isEarth
          ? new THREE.MeshStandardMaterial({ color: '#78716c', roughness: 0.85, metalness: 0.1 })
          : new THREE.MeshPhysicalMaterial({
              color: '#7dd3fc',
              emissive: '#0284c7',
              emissiveIntensity: 0.45,
              roughness: 0.12,
              transparent: true,
              opacity: 0.85,
            }),
      );
      g.add(wallMesh);
      this.group.add(g);

      const bodyId = `${isEarth ? 'earth_wall' : 'ice_wall'}_${++this.fieldSeq}`;
      this.physics.addDynamicBox(bodyId, wallPos.x, wallPos.y, wallPos.z, 2.6, 1.4, 0.45, 50, 'ice_wall', true);

      this.fields.push({
        id: bodyId,
        kind: 'ice_wall',
        element: spell.element,
        mesh: g,
        pos: wallPos,
        dir: forward,
        ttl: spell.duration,
        maxTtl: spell.duration,
        tickTimer: 0.4,
        radius: 3.5,
        damagePerTick: Math.round(damage * 0.4),
        physicsForce: 10,
        physicsObjectLimit: 6,
        bodyId,
      });
      return true;
    }

    // 11. Vortex & Gravitational Singularity (Black Hole & Astral Singularity)
    if (spell.castType === 'vortex' || spell.castType === 'singularity') {
      const targetPos = origin.clone().addScaledVector(forward, 9.5);
      targetPos.y = groundHeightAt(targetPos.x, targetPos.z) + 0.3;
      const g = new THREE.Group();
      g.position.copy(targetPos);

      if (spell.castType === 'vortex') {
        for (let i = 0; i < 4; i++) {
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(1.1 + i * 0.75, 0.14, 8, 20),
            new THREE.MeshBasicMaterial({ color: colorPrimary, transparent: true, opacity: 0.68 }),
          );
          ring.rotation.x = Math.PI / 2;
          ring.position.y = 0.8 + i * 1.4;
          g.add(ring);
        }
      } else {
        const core = new THREE.Mesh(
          new THREE.SphereGeometry(1.2, 16, 16),
          new THREE.MeshBasicMaterial({ color: '#090314' }),
        );
        core.position.y = 2.0;
        const halo = new THREE.Mesh(
          new THREE.PlaneGeometry(7.5, 7.5),
          createMagicCircleMaterial(colorPrimary),
        );
        halo.rotation.x = -Math.PI / 2;
        halo.position.y = 0.15;
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(1.85, 0.14, 8, 24),
          new THREE.MeshBasicMaterial({ color: colorSecondary }),
        );
        ring.position.y = 2.0;
        ring.rotation.x = Math.PI / 3;
        g.add(core, halo, ring);
      }

      const detonate = spell.id === 'astral_singularity' || spell.id.startsWith('custom_');
      this.group.add(g);
      this.fields.push({
        id: `field_${++this.fieldSeq}`,
        kind: spell.castType === 'vortex' ? 'tornado' : 'black_hole',
        element: spell.element,
        mesh: g,
        pos: targetPos,
        dir: forward,
        ttl: spell.duration,
        maxTtl: spell.duration,
        tickTimer: 0.35,
        radius: spell.radius,
        damagePerTick: Math.round(damage * 0.38),
        physicsForce: spell.physicsForce,
        physicsObjectLimit,
        detonateOnExpire: detonate,
        detonationDamage: Math.round(damage * (isEvolved ? 1.75 : 1.25)),
        isEvolved,
      });
      this.checkFieldCombos(spell.element, targetPos, spell.radius, damage, targets);
      return true;
    }

    // 12. Beam Spells
    if (spell.castType === 'beam') {
      const beamCenter = origin.clone().addScaledVector(forward, spell.range * 0.42);
      beamCenter.y = origin.y + 1.3;
      const g = new THREE.Group();
      g.position.copy(beamCenter);
      g.rotation.y = Math.atan2(forward.x, forward.z);
      const beamMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.45, spell.range * 0.85, 10),
        new THREE.MeshBasicMaterial({
          color: colorPrimary,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
        }),
      );
      beamMesh.rotation.x = Math.PI / 2;
      g.add(beamMesh);
      this.group.add(g);

      this.fields.push({
        id: `beam_${++this.fieldSeq}`,
        kind: 'beam',
        element: spell.element,
        mesh: g,
        pos: beamCenter,
        dir: forward,
        ttl: spell.duration,
        maxTtl: spell.duration,
        tickTimer: 0.1,
        radius: spell.radius,
        damagePerTick: damage,
        physicsForce: spell.physicsForce,
        physicsObjectLimit,
      });

      for (const t of targets) {
        const toTarget = t.position.clone().sub(origin);
        const along = toTarget.dot(forward);
        if (along > 0 && along <= spell.range) {
          const perp = toTarget.addScaledVector(forward, -along).length();
          if (perp <= spell.radius + t.radius) {
            t.applyHit(
              damage,
              spell.element,
              isCrit,
              forward.clone().multiplyScalar(14),
              spell.statusEffect,
              spell.statusDuration,
            );
          }
        }
      }
      this.destruction.damageInRadius(beamCenter, spell.radius + 2.5, damage, spell.element);
      return true;
    }

    // 13. AoE Spells (including Heaven's Thunder & Absolute Zero + custom AoEs)
    const impactPos =
      spell.range > 0
        ? origin.clone().addScaledVector(forward, Math.min(11, spell.range * 0.55))
        : origin.clone();
    impactPos.y = groundHeightAt(impactPos.x, impactPos.z);

    if (spell.id === 'holy_nova') {
      this.callbacks.onHealPlayer(Math.round(75 + spellPower * 1.6), 40, 5);
    }

    // Heaven's Thunder — Sky-to-ground lightning pillar(s) & conductive chain arcs
    if (spell.id === 'heavens_thunder') {
      const boltCount = isEvolved ? 3 : 1;
      for (let b = 0; b < boltCount; b++) {
        const bx = impactPos.x + (b === 0 ? 0 : (b === 1 ? -3.2 : 3.2));
        const bz = impactPos.z + (b === 0 ? 0 : 2.1);
        const by = groundHeightAt(bx, bz);
        const g = new THREE.Group();
        g.position.set(bx, by, bz);

        const pillar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.5, 0.95, 28, 10),
          new THREE.MeshBasicMaterial({
            color: '#fde047',
            transparent: true,
            opacity: 0.88,
            blending: THREE.AdditiveBlending,
          }),
        );
        pillar.position.y = 14;
        const ring = new THREE.Mesh(
          new THREE.PlaneGeometry(spell.radius * 1.8, spell.radius * 1.8),
          createMagicCircleMaterial('#38bdf8'),
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.18;
        g.add(pillar, ring);
        this.group.add(g);

        this.fields.push({
          id: `thunder_pillar_${++this.fieldSeq}`,
          kind: 'thunderstorm',
          element: 'lightning',
          mesh: g,
          pos: new THREE.Vector3(bx, by, bz),
          dir: forward,
          ttl: 0.85,
          maxTtl: 0.85,
          tickTimer: 0.35,
          radius: spell.radius,
          damagePerTick: Math.round(damage * 0.35),
          physicsForce: spell.physicsForce,
          physicsObjectLimit: 12,
        });
      }

      // Conductive surface + chain lightning bounce to nearby targets
      const cryoNearby = this.fields.some(
        (f) =>
          (f.kind === 'cryo_ground' || f.kind === 'cryo_electric') &&
          f.pos.distanceTo(impactPos) <= f.radius + spell.radius,
      );
      const conductive = isConductiveWaterAt(impactPos.x, impactPos.z) || cryoNearby;
      const chainDamage = Math.round(damage * (conductive ? 1.55 : 0.72));
      if (conductive) {
        this.callbacks.onComboTriggered('Conductive Heaven Arc', '#fde047');
      }

      let chained = 0;
      for (const t of targets) {
        const dist = t.position.distanceTo(impactPos);
        if (dist > spell.radius && dist <= spell.radius * 1.85 && chained < 4) {
          chained++;
          this.spawnBurst(t.position.clone().add(new THREE.Vector3(0, 1.2, 0)), '#fde047', 2.6, 0.35);
          t.applyHit(chainDamage, 'lightning', true, new THREE.Vector3(0, 4, 0), 'shocked', 4.0);
        }
      }
      this.callbacks.onCameraShake(0.5);
    }

    // Absolute Zero — Cryo Dome, Frozen Ground & Perimeter Ice Spires
    if (spell.id === 'absolute_zero') {
      const g = new THREE.Group();
      g.position.copy(impactPos);
      const circle = new THREE.Mesh(
        new THREE.PlaneGeometry(spell.radius * 2, spell.radius * 2),
        createMagicCircleMaterial('#67e8f9'),
      );
      circle.rotation.x = -Math.PI / 2;
      circle.position.y = 0.18;
      g.add(circle);

      const spireMat = new THREE.MeshPhysicalMaterial({
        color: '#bae6fd',
        emissive: '#0284c7',
        emissiveIntensity: 0.55,
        roughness: 0.1,
        transparent: true,
        opacity: 0.85,
      });
      const spireCount = isEvolved ? 8 : 6;
      for (let s = 0; s < spireCount; s++) {
        const a = (s / spireCount) * Math.PI * 2;
        const spire = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.8, 6), spireMat);
        spire.position.set(Math.cos(a) * (spell.radius * 0.72), 1.3, Math.sin(a) * (spell.radius * 0.72));
        spire.rotation.z = -Math.cos(a) * 0.2;
        spire.rotation.x = Math.sin(a) * 0.2;
        g.add(spire);
      }
      this.group.add(g);

      this.fields.push({
        id: `abs_zero_${++this.fieldSeq}`,
        kind: 'cryo_ground',
        element: 'ice',
        mesh: g,
        pos: impactPos,
        dir: forward,
        ttl: spell.duration,
        maxTtl: spell.duration,
        tickTimer: 0.55,
        radius: spell.radius,
        damagePerTick: Math.round(damage * 0.42),
        physicsForce: spell.physicsForce,
        physicsObjectLimit: 12,
        isEvolved,
      });
    } else if (spell.id === 'thunderstorm' || spell.id === 'glacial_spikes' || spell.id === 'chrono_rift') {
      const g = new THREE.Group();
      g.position.copy(impactPos);
      const circle = new THREE.Mesh(
        new THREE.PlaneGeometry(spell.radius * 2, spell.radius * 2),
        createMagicCircleMaterial(colorPrimary),
      );
      circle.rotation.x = -Math.PI / 2;
      circle.position.y = 0.16;
      g.add(circle);
      this.group.add(g);

      this.fields.push({
        id: `zone_${++this.fieldSeq}`,
        kind:
          spell.id === 'thunderstorm'
            ? 'thunderstorm'
            : spell.id === 'glacial_spikes'
              ? 'cryo_ground'
              : 'chrono_rift',
        element: spell.element,
        mesh: g,
        pos: impactPos,
        dir: forward,
        ttl: spell.duration,
        maxTtl: spell.duration,
        tickTimer: 0.45,
        radius: spell.radius,
        damagePerTick: Math.round(damage * 0.42),
        physicsForce: spell.physicsForce,
        physicsObjectLimit: 12,
      });
    }

    this.detonateArea(
      impactPos,
      spell.radius,
      damage,
      spell.element,
      isCrit,
      spell.physicsForce,
      targets,
      spell.statusEffect,
      spell.statusDuration,
      colorPrimary,
    );
    if (spell.isUltimate) {
      this.callbacks.onCameraShake(0.65);
    }
    return true;
  }

  private buildSlashWaveMesh(colorPrimary: string, colorSecondary: string, scale = 1): THREE.Group {
    const g = new THREE.Group();
    const arcGeo = new THREE.TorusGeometry(2.1 * scale, 0.16 * scale, 8, 22, Math.PI * 1.15);
    const arc = new THREE.Mesh(
      arcGeo,
      new THREE.MeshBasicMaterial({
        color: colorPrimary,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
      }),
    );
    arc.rotation.x = Math.PI / 2;
    arc.rotation.z = -Math.PI * 0.08;

    const inner = new THREE.Mesh(
      new THREE.TorusGeometry(1.55 * scale, 0.1 * scale, 6, 18, Math.PI),
      new THREE.MeshBasicMaterial({ color: colorSecondary }),
    );
    inner.rotation.x = Math.PI / 2;
    g.add(arc, inner);
    return g;
  }

  private buildPhoenixMesh(colorPrimary: string, colorSecondary: string, scale = 1): THREE.Group {
    const g = new THREE.Group();
    g.scale.setScalar(scale);
    const bodyMat = new THREE.MeshBasicMaterial({ color: colorPrimary });
    const wingMat = new THREE.MeshBasicMaterial({
      color: colorSecondary,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
    });

    const body = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.2, 8), bodyMat);
    body.rotation.x = Math.PI / 2;

    const wingGeo = new THREE.PlaneGeometry(2.6, 1.15);
    const leftWing = new THREE.Mesh(wingGeo, wingMat);
    leftWing.position.set(-1.35, 0.15, -0.1);
    leftWing.rotation.x = Math.PI / 2;
    leftWing.rotation.z = 0.25;
    leftWing.name = 'leftWing';

    const rightWing = new THREE.Mesh(wingGeo, wingMat);
    rightWing.position.set(1.35, 0.15, -0.1);
    rightWing.rotation.x = Math.PI / 2;
    rightWing.rotation.z = -0.25;
    rightWing.name = 'rightWing';

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.8, 6), wingMat);
    tail.rotation.x = -Math.PI / 2;
    tail.position.z = -1.6;

    g.add(body, leftWing, rightWing, tail);
    return g;
  }

  private buildDragonMesh(colorPrimary: string, colorSecondary: string, scale = 1): THREE.Group {
    const g = new THREE.Group();
    g.scale.setScalar(scale);
    const headMat = new THREE.MeshBasicMaterial({ color: colorSecondary });
    const segMat = new THREE.MeshBasicMaterial({
      color: colorPrimary,
      transparent: true,
      opacity: 0.85,
    });

    const head = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.8, 6), headMat);
    head.rotation.x = Math.PI / 2;
    head.position.z = 1.6;
    g.add(head);

    for (let i = 0; i < 8; i++) {
      const r = Math.max(0.24, 0.62 - i * 0.05);
      const seg = new THREE.Mesh(new THREE.OctahedronGeometry(r, 1), segMat);
      seg.position.set(0, 0, 0.5 - i * 0.9);
      seg.name = `seg_${i}`;
      g.add(seg);
    }
    return g;
  }

  public detonateArea(
    center: THREE.Vector3,
    radius: number,
    damage: number,
    element: MagicElement,
    isCrit: boolean,
    physicsForce: number,
    targets: SpellHitTarget[],
    status?: SpellDefinition['statusEffect'],
    statusDuration?: number,
    colorOverride?: string,
  ): void {
    const colorHex = colorOverride ?? ELEMENT_COLORS[element].primary;
    this.spawnBurst(center.clone().add(new THREE.Vector3(0, 0.6, 0)), colorHex, radius, 0.55);

    this.physics.applyRadialForce(center.x, center.y + 0.5, center.z, radius + 2, physicsForce);
    this.destruction.damageInRadius(center, radius, damage, element);

    if (element === 'ice' && isConductiveWaterAt(center.x, center.z)) {
      freezeWaterAt(center.x, center.z, radius + 2, 14);
      this.callbacks.onComboTriggered('Water Frozen to Ice', '#7dd3fc');
    } else if (element === 'fire') {
      meltWaterAt(center.x, center.z, radius + 1);
    }

    let finalDamage = damage;
    if (element === 'lightning' && isConductiveWaterAt(center.x, center.z)) {
      finalDamage = Math.round(finalDamage * 1.45);
      this.callbacks.onComboTriggered('Conductive Water Arc', '#fde047');
    }

    for (const t of targets) {
      const dist = t.position.distanceTo(center);
      if (dist <= radius + t.radius) {
        const kb = t.position
          .clone()
          .sub(center)
          .setY(0)
          .normalize()
          .multiplyScalar(physicsForce > 0 ? Math.min(22, physicsForce * 0.4) : -10);
        t.applyHit(finalDamage, element, isCrit, kb, status, statusDuration);
      }
    }

    this.checkFieldCombos(element, center, radius, damage, targets);
  }

  private checkFieldCombos(
    incomingElement: MagicElement,
    pos: THREE.Vector3,
    radius: number,
    baseDamage: number,
    targets: SpellHitTarget[],
  ): void {
    for (const f of this.fields) {
      if (f.pos.distanceTo(pos) > f.radius + radius) continue;
      const combo = findSpellCombo(incomingElement, f.element);
      if (!combo) continue;

      this.callbacks.onComboTriggered(combo.name, combo.colorHex);
      this.callbacks.onCameraShake(0.45);
      this.spawnBurst(f.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), combo.colorHex, combo.radius, 0.85);

      const comboDamage = Math.round(baseDamage * combo.bonusDamageMultiplier);

      if (combo.id === 'inferno_tornado' && f.kind === 'tornado') {
        f.kind = 'inferno_tornado';
        f.element = 'fire';
        f.damagePerTick = Math.round(f.damagePerTick * 1.85);
        f.ttl = Math.max(f.ttl, combo.duration);
        f.mesh.traverse((c) => {
          const m = (c as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
          if (m && m.color) m.color.set('#f97316');
        });
      } else if (combo.id === 'cryo_electric_field') {
        f.kind = 'cryo_electric';
        f.damagePerTick = Math.round(f.damagePerTick * 1.75);
        f.ttl = Math.max(f.ttl, combo.duration);
      } else if (combo.id === 'gravity_collapse') {
        this.physics.applyRadialForce(f.pos.x, f.pos.y, f.pos.z, combo.radius, -75);
        this.destruction.damageInRadius(f.pos, combo.radius, comboDamage, 'void');
      }

      for (const t of targets) {
        if (t.position.distanceTo(f.pos) <= combo.radius + t.radius) {
          const kb = t.position.clone().sub(f.pos).setY(0).normalize().multiplyScalar(14);
          t.applyHit(comboDamage, incomingElement, true, kb, undefined, undefined, true);
        }
      }
      break;
    }
  }

  public spawnBurst(pos: THREE.Vector3, colorHex: string, maxScale: number, duration = 0.5): void {
    for (const b of this.bursts) {
      if (b.active) continue;
      b.active = true;
      b.ttl = duration;
      b.maxTtl = duration;
      b.maxScale = maxScale;
      b.mesh.visible = true;
      b.mesh.position.copy(pos);
      b.mesh.scale.setScalar(0.2);
      const mat = b.mesh.material as THREE.MeshBasicMaterial;
      mat.color.set(colorHex);
      mat.opacity = 0.78;
      return;
    }
  }

  public update(dt: number, targets: SpellHitTarget[], playerPos?: THREE.Vector3): void {
    this.clock += dt;
    if (this.summons.servants.length > 0) {
      const servantTargets: ServantTarget[] = targets.map((t) => ({
        id: t.id,
        position: t.position,
        radius: t.radius,
        hit: (d, kb) => t.applyHit(d, 'darkness', false, kb),
      }));
      this.summons.update(dt, servantTargets, playerPos ?? new THREE.Vector3());
    }
    for (const key of Object.keys(this.cooldowns)) {
      if (this.cooldowns[key] > 0) {
        this.cooldowns[key] = Math.max(0, this.cooldowns[key] - dt * this.cooldownRate);
      }
    }

    const nowSec = performance.now() * 0.001;

    // Update projectiles & sweeping anime summons (Slash Wave, Phoenix, Dragon)
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.ttl -= dt;
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);

      const isSweeper =
        p.spell.castType === 'slash_wave' ||
        p.spell.castType === 'dragon' ||
        p.spell.castType === 'phoenix';

      if (p.spell.castType === 'projectile') {
        p.mesh.rotation.y += dt * 7;
        p.mesh.rotation.x += dt * 5;
      } else if (p.spell.castType === 'phoenix') {
        const lw = p.mesh.getObjectByName('leftWing');
        const rw = p.mesh.getObjectByName('rightWing');
        if (lw && rw) {
          const flap = Math.sin(nowSec * 14) * 0.35;
          lw.rotation.y = flap;
          rw.rotation.y = -flap;
        }
      } else if (p.spell.castType === 'dragon') {
        for (let s = 0; s < 8; s++) {
          const seg = p.mesh.getObjectByName(`seg_${s}`);
          if (seg) {
            seg.position.x = Math.sin(nowSec * 9 - s * 0.7) * 0.55;
            seg.position.y = Math.cos(nowSec * 7 - s * 0.6) * 0.28;
          }
        }
      }

      if (isSweeper && p.spell.castType !== 'phoenix') {
        // Sweeping damage along path (Void Sever & Celestial Dragon pierce through enemies & props)
        for (const t of targets) {
          if (p.hitTargetIds.has(t.id)) continue;
          if (t.position.distanceTo(p.pos) <= t.radius + p.spell.radius * 0.72) {
            p.hitTargetIds.add(t.id);
            const kb = p.vel.clone().setY(0).normalize().multiplyScalar(14);
            t.applyHit(
              p.damage,
              p.spell.element,
              p.isCrit,
              kb,
              p.spell.statusEffect,
              p.spell.statusDuration,
            );
            if (p.isEvolved && p.spell.id === 'void_sever') {
              this.spawnBurst(t.position.clone().add(new THREE.Vector3(0, 1, 0)), '#c084fc', 3.4, 0.38);
            }
          }
        }
        this.destruction.damageInRadius(p.pos, p.spell.radius * 0.65, Math.round(p.damage * 0.55), p.spell.element);
        this.physics.applyRadialForce(p.pos.x, p.pos.y, p.pos.z, p.spell.radius, p.spell.physicsForce * 0.25);
      }

      const groundY = groundHeightAt(p.pos.x, p.pos.z);
      const hitGroundOrWall = p.pos.y <= groundY + 0.35;
      let hit = hitGroundOrWall || p.ttl <= 0;
      let directTarget: SpellHitTarget | null = null;

      if (!hit && !isSweeper) {
        for (const t of targets) {
          if (t.position.distanceTo(p.pos) <= t.radius + 0.9) {
            hit = true;
            directTarget = t;
            break;
          }
        }
      } else if (!hit && p.spell.castType === 'phoenix') {
        for (const t of targets) {
          if (t.position.distanceTo(p.pos) <= t.radius + 1.8) {
            hit = true;
            directTarget = t;
            break;
          }
        }
      }

      if (hit) {
        if (p.spell.castType === 'phoenix') {
          this.detonateArea(
            p.pos,
            p.spell.radius,
            p.damage,
            'fire',
            p.isCrit,
            p.spell.physicsForce,
            targets,
            'burning',
            5.5,
            '#f97316',
          );
          if (p.isEvolved) {
            this.callbacks.onHealPlayer(45, 0, 0);
          }
          const fireG = new THREE.Group();
          const impactY = groundHeightAt(p.pos.x, p.pos.z);
          const firePos = new THREE.Vector3(p.pos.x, impactY, p.pos.z);
          fireG.position.copy(firePos);
          for (let r = 0; r < 4; r++) {
            const ring = new THREE.Mesh(
              new THREE.TorusGeometry(1.4 + r * 0.9, 0.16, 8, 20),
              new THREE.MeshBasicMaterial({ color: r % 2 === 0 ? '#f97316' : '#fde047', transparent: true, opacity: 0.72 }),
            );
            ring.rotation.x = Math.PI / 2;
            ring.position.y = 0.6 + r * 1.1;
            fireG.add(ring);
          }
          this.group.add(fireG);
          this.fields.push({
            id: `phoenix_storm_${++this.fieldSeq}`,
            kind: 'inferno_tornado',
            element: 'fire',
            mesh: fireG,
            pos: firePos,
            dir: p.vel.clone().setY(0).normalize(),
            ttl: p.spell.duration,
            maxTtl: p.spell.duration,
            tickTimer: 0.35,
            radius: p.spell.radius,
            damagePerTick: Math.round(p.damage * 0.38),
            physicsForce: 28,
            physicsObjectLimit: 12,
          });
        } else if (!isSweeper) {
          let finalDmg = p.damage;
          let finalRadius = p.spell.radius;
          let finalForce = p.spell.physicsForce;
          let extraChains = p.chainBonus ?? 0;

          if (p.nodeGraph) {
            const evalRes = evaluateConditionalGraph(p.nodeGraph, {
              targetIsWet: Boolean(directTarget?.isWet) || isConductiveWaterAt(p.pos.x, p.pos.z),
              targetIsBurning: Boolean(directTarget?.isBurning),
              targetIsFrozen: Boolean(directTarget?.isFrozen),
              hitWallOrGround: hitGroundOrWall,
              targetWithinRadius: Boolean(directTarget),
            });
            finalDmg = Math.round(finalDmg * evalRes.bonusMultiplier);
            extraChains += evalRes.chainTargets;
            finalForce += evalRes.extraForce;
            if (evalRes.triggerExplosion) {
              finalRadius = Math.max(finalRadius, evalRes.explosionRadius);
              finalDmg = Math.max(finalDmg, Math.min(evalRes.explosionDamage, ER_SPELL_LIMITS.baseDamage.max));
            }
            if (evalRes.spawnFragments) {
              this.destruction.spawnDebrisBurst(p.pos, p.colorPrimary, 10);
            }
          }

          this.detonateArea(
            p.pos,
            finalRadius,
            finalDmg,
            p.spell.element,
            p.isCrit,
            finalForce,
            targets,
            p.spell.statusEffect,
            p.spell.statusDuration,
            p.colorPrimary,
          );

          if (extraChains > 0) {
            let chained = 0;
            for (const t of targets) {
              if (t.id === directTarget?.id) continue;
              const d = t.position.distanceTo(p.pos);
              if (d <= finalRadius + 9 && chained < extraChains) {
                chained++;
                this.spawnBurst(t.position.clone().add(new THREE.Vector3(0, 1, 0)), '#fde047', 2.4, 0.35);
                t.applyHit(Math.round(finalDmg * 0.72), 'lightning', true, new THREE.Vector3(0, 3, 0), 'shocked', 3.5);
              }
            }
          }

          if (p.spell.id === 'shadow_orb') {
            this.callbacks.onHealPlayer(Math.round(finalDmg * 0.28), 0, 0);
          }
        }

        this.group.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    // Update persistent elemental fields, domains, barriers, and afterimages
    for (let i = this.fields.length - 1; i >= 0; i--) {
      const f = this.fields[i];
      f.ttl -= dt;
      f.tickTimer -= dt;

      if (f.followPlayer && playerPos) {
        f.pos.copy(playerPos);
        f.mesh.position.copy(playerPos);
      }

      if (f.kind === 'tornado' || f.kind === 'inferno_tornado') {
        f.pos.addScaledVector(f.dir, 3.2 * dt);
        f.pos.y = groundHeightAt(f.pos.x, f.pos.z);
        f.mesh.position.copy(f.pos);
        f.mesh.rotation.y += dt * 6.5;
        this.physics.applyVortexForce(f.pos.x, f.pos.y, f.pos.z, f.radius, 22, 34, dt);
      } else if (f.kind === 'black_hole') {
        f.mesh.rotation.y -= dt * 3.2;
        this.physics.applyRadialForce(f.pos.x, f.pos.y + 1.5, f.pos.z, f.radius, -26 * dt * 15, 0.15);
      } else if (f.kind === 'domain') {
        f.mesh.rotation.y += dt * 0.45;
        this.physics.applyAntiGravityZone(
          f.pos.x,
          f.pos.y,
          f.pos.z,
          f.radius,
          dt,
          f.physicsObjectLimit,
        );
        f.mesh.children.forEach((c) => {
          const mat = (c as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
          if (mat?.uniforms?.uTime) mat.uniforms.uTime.value += dt;
        });
      } else if (f.kind === 'afterimage' && f.afterimageStartPositions) {
        const progress = Math.min(1, 1 - f.ttl / f.maxTtl);
        f.mesh.children.forEach((child, idx) => {
          const start = f.afterimageStartPositions?.[idx];
          if (start) {
            child.position.lerpVectors(start, f.pos, progress);
          }
        });
        if (progress >= 0.72 && !f.afterimageDetonated) {
          f.afterimageDetonated = true;
          this.detonateArea(
            f.pos,
            f.radius,
            f.damagePerTick,
            f.element,
            true,
            f.physicsForce,
            targets,
            'lifted',
            2.0,
            '#a78bfa',
          );
        }
      } else if (
        f.kind === 'cryo_ground' ||
        f.kind === 'thunderstorm' ||
        f.kind === 'chrono_rift' ||
        f.kind === 'cryo_electric' ||
        f.kind === 'barrier'
      ) {
        f.mesh.children.forEach((c) => {
          const mat = (c as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
          if (mat?.uniforms?.uTime) {
            mat.uniforms.uTime.value += dt;
          }
        });
      }

      if (f.tickTimer <= 0 && f.kind !== 'beam' && f.kind !== 'afterimage') {
        f.tickTimer = 0.55;
        for (const t of targets) {
          if (t.position.distanceTo(f.pos) <= f.radius + t.radius) {
            const pull =
              f.kind === 'black_hole'
                ? f.pos.clone().sub(t.position).setY(0).normalize().multiplyScalar(8)
                : f.kind === 'tornado' || f.kind === 'inferno_tornado'
                  ? new THREE.Vector3(0, 5.5, 0)
                  : f.kind === 'barrier'
                    ? t.position.clone().sub(f.pos).setY(0).normalize().multiplyScalar(12)
                    : new THREE.Vector3();
            const status =
              f.kind === 'chrono_rift' || f.kind === 'domain' || f.kind === 'barrier'
                ? 'time_slowed'
                : f.kind === 'cryo_ground' || f.kind === 'cryo_electric'
                  ? 'frozen'
                  : f.kind === 'inferno_tornado'
                    ? 'burning'
                    : undefined;
            t.applyHit(f.damagePerTick, f.element, false, pull, status, 2.5);
          }
        }
        if (f.kind === 'inferno_tornado' || f.kind === 'black_hole') {
          this.destruction.damageInRadius(f.pos, f.radius * 0.7, f.damagePerTick, f.element);
        }
      }

      if (f.ttl <= 0) {
        if (f.detonateOnExpire && f.kind === 'black_hole') {
          this.detonateArea(
            f.pos,
            f.radius,
            f.detonationDamage ?? f.damagePerTick * 3,
            f.element,
            true,
            Math.max(48, Math.abs(f.physicsForce)),
            targets,
            undefined,
            undefined,
            '#c084fc',
          );
          this.callbacks.onCameraShake(0.6);
        }
        if (f.bodyId) {
          this.physics.removeBody(f.bodyId);
        }
        this.group.remove(f.mesh);
        this.fields.splice(i, 1);
      }
    }

    // Update pooled burst rings
    for (const b of this.bursts) {
      if (!b.active) continue;
      b.ttl -= dt;
      if (b.ttl <= 0) {
        b.active = false;
        b.mesh.visible = false;
        continue;
      }
      const p = 1 - b.ttl / b.maxTtl;
      b.mesh.scale.setScalar(0.3 + p * b.maxScale);
      (b.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.72;
    }
  }
}
