import {
  activateBuff,
  cooldownRate,
  enemyDetectMultiplier,
  meleeDamageMultiplier,
  meleeRadiusMultiplier,
  spellDamageMultiplier,
} from '../magic/playerBuffs';
import * as THREE from 'three';
import type {
  ActiveScreen,
  BossId,
  CustomSpellData,
  ElementType,
  FloatingDamageNumber,
  GameSettings,
  HudSnapshot,
  PlayerAttributes,
  RegionId,
  SaveSlotData,
} from '../core/types';
import { createGameRenderer, type RendererContext } from '../core/renderer';
import { createSkyDomeMaterial, createToonGradientMap } from '../shaders/animeShaders';
import { createSoftParticleTexture } from '../assets/proceduralTextures';
import {
  buildOpenWorld,
  getRegionAt,
  groundHeightAt,
  isLavaAt,
  stepWaterFreezeTimers,
  WORLD_HALF_SIZE,
  type WorldBuildResult,
} from '../world/terrain';
import { REGIONS } from '../regions/regionData';
import { PhysicsWorld } from '../physics/physicsWorld';
import { DestructionSystem } from '../destruction/destructionSystem';
import { createAstraRig } from '../player/astraModel';
import { PlayerController, type PlayerInputState } from '../player/playerController';
import { ThirdPersonCamera } from '../camera/thirdPersonCamera';
import { SpellSystem } from '../magic/spellSystem';
import { SPELLS } from '../magic/spellDatabase';
import { savePersistedCustomLibrary } from '../magic/customSpellStore';
import { EnemyManager } from '../enemies/enemyManager';
import { BossManager } from '../bosses/bossManager';
import { applyXpReward, computeDerivedStats, getXpToNextLevel } from '../progression/progressionSystem';
import {
  addItemToInventory,
  executeCraftRecipe,
  removeItemFromInventory,
  upgradeEquipmentEntry,
} from '../inventory/inventorySystem';
import { CRAFTING_RECIPES, ITEMS } from '../inventory/itemDatabase';
import { advanceQuestProgress, NPCS } from '../quests/questSystem';
import { AudioEngine } from '../audio/audioEngine';
import { createNewGameSave, saveGameSlot } from '../save/saveSystem';

const _fwd = new THREE.Vector3();
const _proj = new THREE.Vector3();

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onDamageNumbers: (nums: FloatingDamageNumber[]) => void;
  onSaveStateSync: (save: SaveSlotData) => void;
  onScreenRequest: (screen: ActiveScreen) => void;
  onOpenNpcDialogue: (npcId: string) => void;
  onContextError: (msg: string) => void;
}

export class GameEngine {
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private rendererCtx!: RendererContext;
  private physics = new PhysicsWorld();
  private world!: WorldBuildResult;
  private destruction!: DestructionSystem;
  private player!: PlayerController;
  private camCtrl!: ThirdPersonCamera;
  private spells!: SpellSystem;
  private enemies!: EnemyManager;
  private bosses!: BossManager;
  private audio: AudioEngine;

  private toonGradient!: THREE.DataTexture;
  private skyMat!: THREE.ShaderMaterial;
  private skyMesh!: THREE.Mesh;
  private keyLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private weatherPoints!: THREE.Points;
  private weatherPositions!: Float32Array;
  private npcMeshes: Array<{ id: string; pos: THREE.Vector3; mesh: THREE.Group }> = [];

  public saveData: SaveSlotData;
  public activeScreen: ActiveScreen = 'menu';
  public selectedSlotIndex = 0;

  private input: PlayerInputState = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    sprint: false,
    jumpPressed: false,
    dodgePressed: false,
  };
  private arrowLook = { left: false, right: false, up: false, down: false };
  private keysPressed = new Set<string>();

  private pointerLocked = false;
  private lockedTargetId: string | null = null;
  private timeOfDay = 10.5;
  private frameId = 0;
  private disposed = false;
  private clock = new THREE.Clock();
  private hudSyncAccum = 0;
  private autoSaveAccum = 0;
  private fpsAccum = 0;
  private fpsFrames = 0;
  private currentFps = 60;
  private dmgNumbers: FloatingDamageNumber[] = [];
  private dmgSeq = 0;
  private notifications: HudSnapshot['notifications'] = [];
  private notifSeq = 0;
  private lastComboBanner: HudSnapshot['lastComboBanner'] = null;
  private destructiblesBroken = 0;
  private enemiesDefeated = 0;
  private lavaTick = 0;

  constructor(
    private container: HTMLElement,
    initialSave: SaveSlotData,
    private callbacks: EngineCallbacks,
  ) {
    this.saveData = initialSave;
    this.camera = new THREE.PerspectiveCamera(
      58,
      Math.max(container.clientWidth, 320) / Math.max(container.clientHeight, 240),
      0.15,
      360,
    );
    this.audio = new AudioEngine(initialSave.settings.audio);
  }

  public async init(): Promise<void> {
    this.toonGradient = createToonGradientMap(4);
    this.rendererCtx = createGameRenderer(
      this.container,
      this.scene,
      this.camera,
      this.saveData.settings.graphics,
      () => this.callbacks.onContextError('WebGL graphics context was interrupted. Attempting recovery...'),
      () => this.pushNotification('Graphics context restored.', 'info'),
    );

    await this.physics.init();

    // Lighting & Sky
    this.hemiLight = new THREE.HemisphereLight('#dbeafe', '#334155', 0.85);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#fff7ed', 1.45);
    this.keyLight.position.set(45, 72, 35);
    this.keyLight.castShadow = !this.rendererCtx.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.left = -45;
    this.keyLight.shadow.camera.right = 45;
    this.keyLight.shadow.camera.top = 45;
    this.keyLight.shadow.camera.bottom = -45;
    this.keyLight.shadow.camera.near = 5;
    this.keyLight.shadow.camera.far = 180;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.scene.fog = new THREE.FogExp2('#88b4dc', 0.0052);
    this.skyMat = createSkyDomeMaterial();
    this.skyMesh = new THREE.Mesh(new THREE.SphereGeometry(290, 24, 16), this.skyMat);
    this.scene.add(this.skyMesh);

    // Open World + Regions
    const maxAniso = this.rendererCtx.renderer.capabilities.getMaxAnisotropy();
    this.world = buildOpenWorld(this.toonGradient, maxAniso);
    this.scene.add(this.world.worldGroup);

    // Weather Particle System
    const pCount = 260;
    this.weatherPositions = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      this.weatherPositions[i * 3] = (Math.random() - 0.5) * 60;
      this.weatherPositions[i * 3 + 1] = Math.random() * 22;
      this.weatherPositions[i * 3 + 2] = (Math.random() - 0.5) * 60;
    }
    const wGeo = new THREE.BufferGeometry();
    wGeo.setAttribute('position', new THREE.BufferAttribute(this.weatherPositions, 3));
    const wMat = new THREE.PointsMaterial({
      size: 0.36,
      map: createSoftParticleTexture(),
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      color: '#fbcfe8',
    });
    this.weatherPoints = new THREE.Points(wGeo, wMat);
    this.scene.add(this.weatherPoints);

    // NPCs in Aetheria
    this.buildNpcCharacters();

    // Destruction System
    this.destruction = new DestructionSystem(
      this.scene,
      this.physics,
      this.toonGradient,
      (pos, rad, dmg, el) => {
        this.audio.playSfx('explosion');
        this.camCtrl.triggerShake(0.45);
        const allTargets = [...this.enemies.getHitTargets(), ...this.bosses.getHitTargets()];
        for (const t of allTargets) {
          if (t.position.distanceTo(pos) <= rad + t.radius) {
            t.applyHit(dmg, el, true, t.position.clone().sub(pos).setY(0.5).normalize().multiplyScalar(15));
          }
        }
      },
      () => {
        this.destructiblesBroken++;
        this.advanceQuests('destroy', 'any', 1);
      },
      (label, colorHex) => {
        this.lastComboBanner = { name: label, color: colorHex, ttl: 2.0 };
        this.pushNotification(label, 'combo');
      },
    );

    this.destruction.onThrownImpact = (pos, radius, damage, hitIds) => {
      for (const t of [...this.enemies.getHitTargets(), ...this.bosses.getHitTargets()]) {
        if (hitIds.has(t.id)) continue;
        if (t.position.distanceTo(pos) > radius + t.radius) continue;
        hitIds.add(t.id);
        const kb = t.position.clone().sub(pos).setY(0.25).normalize().multiplyScalar(6);
        t.applyHit(Math.round(damage), 'physical', false, kb);
      }
      this.audio.playSfx('explosion');
    };

    // Player Astra & Camera
    const astraRig = createAstraRig(this.toonGradient);
    this.scene.add(astraRig.root);
    this.player = new PlayerController(astraRig);
    this.camCtrl = new ThirdPersonCamera(this.camera);

    // Magic System
    this.spells = new SpellSystem(this.scene, this.physics, this.destruction, {
      onPlaySfx: (k) => this.audio.playSfx(k),
      onComboTriggered: (name, color) => {
        this.lastComboBanner = { name, color, ttl: 2.6 };
        this.pushNotification(`Spell Combo: ${name}!`, 'combo');
      },
      onHealPlayer: (hpGain, shieldGain, dur) => {
        const stats = this.getDerivedStats();
        this.player.hp = Math.min(stats.maxHp, this.player.hp + hpGain);
        if (shieldGain > 0) {
          this.player.shieldHp = Math.max(this.player.shieldHp, shieldGain);
          this.player.shieldTimer = Math.max(this.player.shieldTimer, dur);
        }
      },
      onCameraShake: (amt) => this.camCtrl.triggerShake(amt),
      onAirLiftPlayer: (vy) => {
        this.player.velocity.y = vy;
        this.player.grounded = false;
      },
      onTriggerAscension: (duration, evolved) => {
        this.player.activateSoulAscension(duration, evolved);
        this.pushNotification(
          evolved ? 'Soul Ascension: Celestial Overdrive!' : 'Soul Ascension Awakened!',
          'combo',
        );
      },
      onDashPlayer: (dir, distance) => {
        const lim = WORLD_HALF_SIZE - 4;
        const nx = Math.max(-lim, Math.min(lim, this.player.position.x + dir.x * distance));
        const nz = Math.max(-lim, Math.min(lim, this.player.position.z + dir.z * distance));
        this.player.teleport(nx, nz);
        this.player.invulnTimer = Math.max(this.player.invulnTimer, 0.45);
      },
      onTeleportPlayer: (x, z) => {
        const lim = WORLD_HALF_SIZE - 4;
        this.player.teleport(Math.max(-lim, Math.min(lim, x)), Math.max(-lim, Math.min(lim, z)));
        this.player.invulnTimer = Math.max(this.player.invulnTimer, 0.25);
      },
      onPlayerBuff: (kind, duration) => {
        activateBuff(this.player.buffs, kind, duration);
        const label = kind === 'haste' ? 'Chrono Acceleration' : kind === 'shadow_form' ? 'Umbral Transformation' : 'Spirit Blade';
        this.pushNotification(`${label} active!`, 'combo');
      },
      onTriggerBarrier: (duration, shieldGain, evolved) => {
        this.player.activateInfiniteBarrier(duration, shieldGain, evolved);
        this.pushNotification(
          evolved ? 'Infinite Barrier: Astral Sanctuary!' : 'Infinite Barrier Deployed!',
          'info',
        );
      },
    });

    // Enemies
    this.enemies = new EnemyManager(this.scene, this.toonGradient, {
      onEnemyDamaged: (en, dmg, el, isCrit, isCombo) => {
        this.pushDamageNumber(en.position, dmg, el, isCrit, isCombo);
      },
      onEnemyDefeated: (en) => {
        this.enemiesDefeated++;
        this.grantXpAndGold(en.archetype.xpReward, en.archetype.goldReward);
        this.advanceQuests('kill', en.archetype.cls, 1);
        // Loot drop directly into inventory with notification
        if (en.archetype.lootItemIds.length > 0 && Math.random() < 0.72) {
          const dropId =
            en.archetype.lootItemIds[Math.floor(Math.random() * en.archetype.lootItemIds.length)];
          this.saveData.inventory = addItemToInventory(this.saveData.inventory, dropId, 1);
          const def = ITEMS[dropId];
          if (def) this.pushNotification(`Looted ${def.name}`, 'loot');
        }
        if (this.lockedTargetId === en.id) this.lockedTargetId = null;
      },
      onAttackPlayer: (dmg, origin) => {
        const stats = this.getDerivedStats();
        const kb = this.player.position.clone().sub(origin).setY(0).normalize();
        const taken = this.player.takeDamage(dmg, stats, kb);
        if (taken > 0) {
          this.audio.playSfx('hit');
          this.camCtrl.triggerShake(0.2);
          if (this.player.isDead) {
            this.setScreen('gameover');
          }
        }
      },
    });

    // Bosses
    this.bosses = new BossManager(this.scene, this.toonGradient, {
      onBossDamaged: (boss, dmg, el, isCrit) => {
        this.pushDamageNumber(boss.position, dmg, el, isCrit);
      },
      onBossDefeated: (boss) => {
        this.audio.playSfx('levelup');
        this.pushNotification(`Boss Vanquished: ${boss.name}!`, 'level');
        if (!this.saveData.defeatedBosses.includes(boss.id)) {
          this.saveData.defeatedBosses.push(boss.id);
        }
        this.grantXpAndGold(boss.xpReward, boss.goldReward);
        this.saveData.inventory = addItemToInventory(this.saveData.inventory, boss.rewardItemId, 1);
        const rewardDef = ITEMS[boss.rewardItemId];
        if (rewardDef) this.pushNotification(`Mythic/Boss Drop: ${rewardDef.name}!`, 'loot');
        this.advanceQuests('boss', boss.id, 1);

        // Unlock evolved forms of anime-inspired spells on boss victories
        if (boss.id === 'frost_queen') this.unlockSpellEvolution('absolute_zero');
        if (boss.id === 'ignis') this.unlockSpellEvolution('crimson_phoenix');
        if (boss.id === 'void_emperor') {
          this.unlockSpellEvolution('void_sever');
          this.setScreen('victory');
        }
        if (this.saveData.defeatedBosses.length >= 2) {
          this.unlockSpellEvolution('soul_ascension');
        }
        void this.persistSave('autosave');
      },
      onBossAttackPlayer: (dmg, origin) => {
        const stats = this.getDerivedStats();
        const kb = this.player.position.clone().sub(origin).setY(0).normalize();
        const taken = this.player.takeDamage(dmg, stats, kb);
        if (taken > 0) {
          this.audio.playSfx('explosion');
          this.camCtrl.triggerShake(0.4);
          if (this.player.isDead) this.setScreen('gameover');
        }
      },
      onCameraShake: (amt) => this.camCtrl.triggerShake(amt),
    });

    this.applySaveState(this.saveData);
    this.bindEvents();

    if (!this.rendererCtx.isSoftwareGl) {
      this.rendererCtx.renderer.compile(this.scene, this.camera);
    }

    this.clock.start();
    this.startLoop();
  }

  private buildNpcCharacters(): void {
    const robeMat = new THREE.MeshToonMaterial({ color: '#1e1b4b', gradientMap: this.toonGradient });
    const skinMat = new THREE.MeshToonMaterial({ color: '#fde2d4', gradientMap: this.toonGradient });
    for (const npc of NPCS) {
      const g = new THREE.Group();
      const [x, , z] = npc.position;
      const y = groundHeightAt(x, z);
      g.position.set(x, y, z);

      const robe = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.35, 8), robeMat);
      robe.position.y = 0.68;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 10), skinMat);
      head.position.y = 1.54;
      const crest = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.18, 0),
        new THREE.MeshStandardMaterial({
          color: npc.accentColor,
          emissive: npc.accentColor,
          emissiveIntensity: 1.5,
        }),
      );
      crest.position.y = 2.25;
      g.add(robe, head, crest);
      g.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) c.castShadow = true;
      });
      this.scene.add(g);
      this.npcMeshes.push({ id: npc.id, pos: new THREE.Vector3(x, y, z), mesh: g });
    }
  }

  public applySaveState(data: SaveSlotData): void {
    this.saveData = data;
    this.player.teleport(data.playerPosition[0], data.playerPosition[2]);
    const stats = this.getDerivedStats();
    this.player.hp = Math.min(stats.maxHp, data.hp > 0 ? data.hp : stats.maxHp);
    this.player.mana = Math.min(stats.maxMana, data.mana);
    this.player.stamina = Math.min(stats.maxStamina, data.stamina);
    this.player.isDead = false;
    this.bosses.markDefeated(data.defeatedBosses);

    for (const inter of this.world.interactables) {
      if (inter.type === 'shard') {
        const collected = data.collectedShards.includes(inter.id);
        inter.collected = collected;
        inter.mesh.visible = !collected;
      } else if (inter.type === 'discovery') {
        const discovered = data.discoveredDiscoveries.includes(inter.id);
        inter.collected = discovered;
        inter.mesh.visible = !discovered;
      }
    }
    this.spells.setCustomSpells(data.customSpells ?? []);
    this.spells.setEvolvedSpells(data.evolvedSpells ?? []);
    this.spells.setChosenBranches(data.chosenEvolutionBranches ?? {});
    this.applySettings(data.settings);
    this.callbacks.onSaveStateSync({ ...this.saveData });
  }

  public applySettings(next: GameSettings): void {
    this.saveData.settings = next;
    this.destruction?.setParticleLimit(next.particleLimit ?? 180);
    this.audio.applySettings(next.audio);
    this.rendererCtx.applySettings(
      next.graphics,
      this.container.clientWidth || window.innerWidth,
      this.container.clientHeight || window.innerHeight,
    );
  }

  public setScreen(screen: ActiveScreen): void {
    this.activeScreen = screen;
    if (screen !== 'playing' && document.pointerLockElement) {
      document.exitPointerLock();
    }
    this.callbacks.onScreenRequest(screen);
  }

  public getDerivedStats() {
    const base = computeDerivedStats(
      this.saveData.level,
      this.saveData.attributes,
      this.saveData.equipped,
    );
    if (this.player?.ascensionTimer > 0) {
      const mult = this.player.ascensionEvolved ? 1.55 : 1.4;
      return {
        ...base,
        attackPower: Math.round(base.attackPower * mult),
        spellPower: Math.round(base.spellPower * mult),
        moveSpeed: Number((base.moveSpeed * 1.25).toFixed(2)),
      };
    }
    return base;
  }

  public startNewGame(slotId = 'slot_1'): void {
    this.audio.unlock();
    const fresh = createNewGameSave(slotId, this.saveData.settings);
    this.applySaveState(fresh);
    this.setScreen('playing');
    this.pushNotification('Welcome to Aetheria, Astra.', 'info');
  }

  public respawnPlayer(): void {
    const reg = REGIONS[this.saveData.region] ?? REGIONS.aetheria;
    this.player.isDead = false;
    this.player.teleport(reg.shrinePosition[0], reg.shrinePosition[2]);
    const stats = this.getDerivedStats();
    this.player.syncFromStats(stats, true);
    this.setScreen('playing');
    this.pushNotification(`Respawned at ${reg.name} Sanctuary Shrine`, 'info');
  }

  public fastTravelToRegion(regionId: RegionId): void {
    if (!this.saveData.discoveredRegions.includes(regionId)) return;
    const reg = REGIONS[regionId];
    this.player.teleport(reg.shrinePosition[0], reg.shrinePosition[2]);
    this.saveData.region = regionId;
    this.audio.playSfx('light');
    this.pushNotification(`Fast traveled to ${reg.name}`, 'info');
    this.setScreen('playing');
  }

  public allocateAttribute(attr: keyof PlayerAttributes): void {
    if (this.saveData.attributePoints <= 0) return;
    this.saveData.attributePoints -= 1;
    this.saveData.attributes[attr] += 1;
    const stats = this.getDerivedStats();
    this.player.syncFromStats(stats, false);
    this.audio.playSfx('ui');
    this.callbacks.onSaveStateSync({ ...this.saveData });
  }

  public upgradeSpell(spellId: string): void {
    if (this.saveData.skillPoints <= 0) return;
    const cur = this.saveData.spellLevels[spellId] ?? 1;
    if (cur >= 5) return;
    this.saveData.skillPoints -= 1;
    this.saveData.spellLevels[spellId] = cur + 1;
    this.audio.playSfx('levelup');
    this.callbacks.onSaveStateSync({ ...this.saveData });
  }

  public assignSpellToHotkey(spellId: string, target: 'q' | 'e' | 'r' | number): void {
    if (target === 'q') this.saveData.qSpellId = spellId;
    else if (target === 'e') this.saveData.eSpellId = spellId;
    else if (target === 'r') this.saveData.rUltimateId = spellId;
    else if (target >= 0 && target < 5) {
      this.saveData.equippedSpellIds[target] = spellId;
    }
    this.audio.playSfx('ui');
    this.callbacks.onSaveStateSync({ ...this.saveData });
  }

  public unlockSpellEvolution(spellId: string): void {
    if (this.saveData.evolvedSpells.includes(spellId)) return;
    const def = SPELLS[spellId];
    if (!def) return;
    this.saveData.evolvedSpells = [...this.saveData.evolvedSpells, spellId];
    this.spells.setEvolvedSpells(this.saveData.evolvedSpells);
    this.audio.playSfx('discovery');
    this.pushNotification(`Spell Evolved: ${def.evolvedName ?? def.name}!`, 'level');
    this.callbacks.onSaveStateSync({ ...this.saveData });
  }

  public chooseEvolutionBranch(spellId: string, branchId: 'a' | 'b'): void {
    if ((this.saveData.researchPoints ?? 0) <= 0) return;
    this.saveData.researchPoints = Math.max(0, (this.saveData.researchPoints ?? 0) - 1);
    this.saveData.chosenEvolutionBranches = {
      ...(this.saveData.chosenEvolutionBranches ?? {}),
      [spellId]: branchId,
    };
    this.spells.setChosenBranches(this.saveData.chosenEvolutionBranches);
    this.audio.playSfx('levelup');
    const def = SPELLS[spellId];
    this.pushNotification(
      `Evolution Branch ${branchId.toUpperCase()} unlocked for ${def?.name ?? spellId}!`,
      'level',
    );
    this.callbacks.onSaveStateSync({ ...this.saveData });
  }

  public saveCustomSpell(spell: CustomSpellData): void {
    const idx = this.saveData.customSpells.findIndex((s) => s.id === spell.id);
    const nextList = [...this.saveData.customSpells];
    if (idx >= 0) nextList[idx] = spell;
    else nextList.unshift(spell);
    this.saveData.customSpells = nextList;
    if (!this.saveData.spellLevels[spell.id]) {
      this.saveData.spellLevels[spell.id] = 1;
    }
    savePersistedCustomLibrary(nextList);
    this.spells.setCustomSpells(nextList);
    this.audio.playSfx('levelup');
    this.pushNotification(`Saved Custom Spell: ${spell.name}`, 'loot');
    this.callbacks.onSaveStateSync({ ...this.saveData });
  }

  public deleteCustomSpell(spellId: string): void {
    const nextList = this.saveData.customSpells.filter((s) => s.id !== spellId);
    this.saveData.customSpells = nextList;
    // Restore fallback if deleted spell was equipped
    this.saveData.equippedSpellIds = this.saveData.equippedSpellIds.map((id) =>
      id === spellId ? 'void_sever' : id,
    ) as [string, string, string, string, string];
    if (this.saveData.qSpellId === spellId) this.saveData.qSpellId = this.saveData.equippedSpellIds[0];
    if (this.saveData.eSpellId === spellId) this.saveData.eSpellId = 'eclipse_dominion';
    if (this.saveData.rUltimateId === spellId) this.saveData.rUltimateId = 'soul_ascension';
    savePersistedCustomLibrary(nextList);
    this.spells.setCustomSpells(nextList);
    this.audio.playSfx('ui');
    this.callbacks.onSaveStateSync({ ...this.saveData });
  }

  public toggleFavoriteCustomSpell(spellId: string): void {
    const nextList = this.saveData.customSpells.map((s) =>
      s.id === spellId ? { ...s, favorite: !s.favorite } : s,
    );
    this.saveData.customSpells = nextList;
    savePersistedCustomLibrary(nextList);
    this.callbacks.onSaveStateSync({ ...this.saveData });
  }

  public testCastCustomSpell(spellId: string): void {
    this.setScreen('playing');
    delete this.spells.cooldowns[spellId];
    const stats = this.getDerivedStats();
    this.player.mana = Math.max(this.player.mana, stats.maxMana * 0.6);
    this.castConfiguredSpell(spellId);
  }

  public useOrEquipInventoryItem(index: number): void {
    const entry = this.saveData.inventory[index];
    if (!entry) return;
    const def = ITEMS[entry.itemId];
    if (!def) return;

    if (def.category === 'consumable') {
      const stats = this.getDerivedStats();
      if (def.healHp) this.player.hp = Math.min(stats.maxHp, this.player.hp + def.healHp);
      if (def.restoreMana) this.player.mana = Math.min(stats.maxMana, this.player.mana + def.restoreMana);
      this.saveData.inventory = removeItemFromInventory(this.saveData.inventory, entry.itemId, 1);
      this.audio.playSfx('light');
    } else if (def.slot) {
      const prevEquipped = this.saveData.equipped[def.slot];
      this.saveData.equipped[def.slot] = { ...entry, quantity: 1 };
      this.saveData.inventory.splice(index, 1);
      if (prevEquipped) {
        this.saveData.inventory.push(prevEquipped);
      }
      this.audio.playSfx('ui');
    }
    this.callbacks.onSaveStateSync({ ...this.saveData });
  }

  public upgradeEquippedSlot(slot: 'weapon' | 'armor' | 'accessory'): void {
    const cur = this.saveData.equipped[slot];
    if (!cur) return;
    const res = upgradeEquipmentEntry(cur, this.saveData.gold);
    if (!res.success) return;
    this.saveData.gold = res.gold;
    this.saveData.equipped[slot] = res.entry;
    this.audio.playSfx('levelup');
    this.pushNotification(`Upgraded ${ITEMS[cur.itemId]?.name ?? 'Gear'} to +${res.entry.upgradeLevel}`, 'loot');
    this.callbacks.onSaveStateSync({ ...this.saveData });
  }

  public craftRecipe(recipeId: string): void {
    const recipe = CRAFTING_RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return;
    const res = executeCraftRecipe(
      recipe,
      this.saveData.inventory,
      this.saveData.gold,
      this.saveData.level,
    );
    if (!res.success) return;
    this.saveData.inventory = res.inventory;
    this.saveData.gold = res.gold;
    this.audio.playSfx('levelup');
    const item = ITEMS[recipe.resultItemId];
    if (item) this.pushNotification(`Crafted ${item.name}!`, 'loot');
    this.callbacks.onSaveStateSync({ ...this.saveData });
  }

  public acceptQuest(questId: string): void {
    const existing = this.saveData.quests.find((q) => q.questId === questId);
    if (existing) {
      if (existing.status === 'available') existing.status = 'active';
    } else {
      this.saveData.quests.push({ questId, status: 'active', counts: {} });
    }
    this.callbacks.onSaveStateSync({ ...this.saveData });
  }

  public healAtNpc(): void {
    const stats = this.getDerivedStats();
    this.player.syncFromStats(stats, true);
    this.audio.playSfx('light');
  }

  public async persistSave(slotId: string): Promise<void> {
    this.saveData.slotId = slotId;
    this.saveData.playerPosition = [
      Number(this.player.position.x.toFixed(2)),
      Number(this.player.position.y.toFixed(2)),
      Number(this.player.position.z.toFixed(2)),
    ];
    this.saveData.hp = Math.round(this.player.hp);
    this.saveData.mana = Math.round(this.player.mana);
    this.saveData.stamina = Math.round(this.player.stamina);
    await saveGameSlot(this.saveData);
    this.callbacks.onSaveStateSync({ ...this.saveData });
    this.pushNotification(`Saved to ${slotId === 'autosave' ? 'Auto-Save' : slotId.toUpperCase()}`, 'info');
  }

  private grantXpAndGold(xpGain: number, goldGain: number): void {
    this.saveData.gold += goldGain;
    const lvlRes = applyXpReward(this.saveData.level, this.saveData.xp, xpGain);
    this.saveData.level = lvlRes.newLevel;
    this.saveData.xp = lvlRes.newXp;
    this.saveData.skillPoints += lvlRes.skillPointsGained;
    this.saveData.attributePoints += lvlRes.attributePointsGained;
    if (lvlRes.levelsGained > 0) {
      const stats = this.getDerivedStats();
      this.player.syncFromStats(stats, true);
      this.audio.playSfx('levelup');
      this.pushNotification(`Level Up! Astra reached Level ${this.saveData.level}`, 'level');
    }
    if (this.saveData.level >= 10) {
      this.unlockSpellEvolution('phantom_afterimage');
    }
  }

  private advanceQuests(
    type: 'kill' | 'collect' | 'visit' | 'boss' | 'talk' | 'destroy',
    targetId: string,
    amount = 1,
  ): void {
    const { updated, newlyCompleted } = advanceQuestProgress(
      this.saveData.quests,
      type,
      targetId,
      amount,
    );
    this.saveData.quests = updated;
    for (const q of newlyCompleted) {
      this.grantXpAndGold(q.rewards.xp, q.rewards.gold);
      if (q.rewards.items) {
        for (const it of q.rewards.items) {
          this.saveData.inventory = addItemToInventory(this.saveData.inventory, it.itemId, it.quantity);
        }
      }
      if (q.id === 'main_awakening') {
        this.unlockSpellEvolution('infinite_barrier');
      }
      this.pushNotification(`Quest Completed: ${q.title}`, 'level');
    }
    if (newlyCompleted.length > 0) {
      this.callbacks.onSaveStateSync({ ...this.saveData });
    }
  }

  private performMeleeAttack(heavy: boolean): void {
    const stats = this.getDerivedStats();
    const res = heavy ? this.player.triggerHeavyAttack(stats) : this.player.triggerBasicAttack();
    if (!res.active) return;

    this.audio.playSfx('sword');
    const fwd = new THREE.Vector3(Math.sin(this.player.yaw), 0, Math.cos(this.player.yaw));
    const hitCenter = this.player.position.clone().addScaledVector(fwd, heavy ? 2.4 : 1.9);
    const radius = (heavy ? 4.2 : 3.0) * meleeRadiusMultiplier(this.player.buffs);
    const isCrit = Math.random() < stats.critChance;
    const rawDmg = Math.round(
      stats.attackPower * (heavy ? 1.85 : 1.0 + (res as { step?: number }).step! * 0.12) * (isCrit ? 1.6 : 1.0) *
        meleeDamageMultiplier(this.player.buffs),
    );

    const targets = [...this.enemies.getHitTargets(), ...this.bosses.getHitTargets()];
    for (const t of targets) {
      if (t.position.distanceTo(hitCenter) <= radius + t.radius) {
        t.applyHit(rawDmg, 'physical', isCrit, fwd.clone().multiplyScalar(heavy ? 16 : 7));
      }
    }
    this.destruction.damageInRadius(hitCenter, radius, rawDmg, 'physical');
    if (heavy) {
      this.physics.applyRadialForce(hitCenter.x, hitCenter.y + 0.8, hitCenter.z, radius + 1.5, 32);
      this.camCtrl.triggerShake(0.22);
    }
    if (this.player.ascensionTimer > 0) {
      this.spells.emitAscensionSwordWave(this.player.position, fwd, Math.round(rawDmg * 0.85), isCrit);
    }
  }

  private castConfiguredSpell(spellId: string): void {
    const stats = this.getDerivedStats();
    const level = this.saveData.spellLevels[spellId] ?? 1;
    const targets = [...this.enemies.getHitTargets(), ...this.bosses.getHitTargets()];

    const lockPos = this.getLockedTargetPosition();
    let aimDir: THREE.Vector3;
    if (lockPos) {
      aimDir = lockPos.clone().sub(this.player.position).normalize();
    } else {
      this.camera.getWorldDirection(_fwd);
      aimDir = _fwd.clone();
      if (aimDir.y < -0.25) aimDir.y = -0.15;
      aimDir.normalize();
      this.player.yaw = Math.atan2(aimDir.x, aimDir.z);
    }

    const ok = this.spells.castSpell(
      spellId,
      this.player.position,
      aimDir,
      level,
      stats.spellPower,
      stats.critChance,
      (cost) => {
        this.player.mana = Math.max(0, this.player.mana - cost);
      },
      targets,
    );
    if (ok) {
      this.player.triggerCastAnimation();
      const prevXp = this.saveData.spellResearchXp[spellId] ?? 0;
      const nextXp = prevXp + 25;
      this.saveData.spellResearchXp = {
        ...this.saveData.spellResearchXp,
        [spellId]: nextXp,
      };
      if (Math.floor(nextXp / 100) > Math.floor(prevXp / 100)) {
        this.saveData.researchPoints = (this.saveData.researchPoints ?? 0) + 1;
        this.pushNotification('+1 Spell Research Point!', 'level');
        this.callbacks.onSaveStateSync({ ...this.saveData });
      }
    }
  }

  private toggleLockOn(): void {
    if (this.lockedTargetId) {
      this.lockedTargetId = null;
      return;
    }
    let bestId: string | null = null;
    let bestDist = 30;
    for (const e of this.enemies.enemies) {
      if (e.aiState === 'dead') continue;
      const d = e.position.distanceTo(this.player.position);
      if (d < bestDist) {
        bestDist = d;
        bestId = e.id;
      }
    }
    for (const b of this.bosses.bosses) {
      if (b.defeated) continue;
      const d = b.position.distanceTo(this.player.position);
      if (d < bestDist + 8) {
        bestId = `boss_${b.id}`;
      }
    }
    this.lockedTargetId = bestId;
  }

  private getLockedTargetPosition(): THREE.Vector3 | null {
    if (!this.lockedTargetId) return null;
    if (this.lockedTargetId.startsWith('boss_')) {
      const bId = this.lockedTargetId.replace('boss_', '') as BossId;
      const b = this.bosses.bosses.find((x) => x.id === bId && !x.defeated);
      return b ? b.position : null;
    }
    const en = this.enemies.enemies.find((e) => e.id === this.lockedTargetId && e.aiState !== 'dead');
    return en ? en.position : null;
  }

  private getNearestInteractable(): {
    kind: 'npc' | 'shrine' | 'shard' | 'discovery';
    id: string;
    label: string;
  } | null {
    const p = this.player.position;
    for (const npc of this.npcMeshes) {
      if (npc.pos.distanceTo(p) < 3.6) {
        const def = NPCS.find((n) => n.id === npc.id);
        return { kind: 'npc', id: npc.id, label: `[F] Talk to ${def?.name ?? 'NPC'}` };
      }
    }
    for (const inter of this.world.interactables) {
      if (inter.collected) continue;
      if (inter.position.distanceTo(p) < 3.5) {
        return {
          kind:
            inter.type === 'shrine'
              ? 'shrine'
              : inter.type === 'discovery'
                ? 'discovery'
                : 'shard',
          id: inter.id,
          label: `[F] ${inter.label}`,
        };
      }
    }
    return null;
  }

  private triggerInteraction(): void {
    const near = this.getNearestInteractable();
    if (!near) return;
    if (near.kind === 'npc') {
      this.audio.playSfx('ui');
      this.setScreen('dialogue');
      this.callbacks.onOpenNpcDialogue(near.id);
      return;
    }
    if (near.kind === 'shrine') {
      const regId = near.id.replace('shrine_', '') as RegionId;
      if (!this.saveData.discoveredRegions.includes(regId)) {
        this.saveData.discoveredRegions.push(regId);
      }
      const stats = this.getDerivedStats();
      this.player.syncFromStats(stats, true);
      this.audio.playSfx('light');
      this.pushNotification(`${REGIONS[regId].name} Shrine Attuned & Full Heal!`, 'info');
      void this.persistSave('autosave');
      return;
    }
    if (near.kind === 'shard') {
      const inter = this.world.interactables.find((i) => i.id === near.id);
      if (inter && !inter.collected) {
        inter.collected = true;
        inter.mesh.visible = false;
        this.saveData.collectedShards.push(inter.id);
        this.audio.playSfx('levelup');
        this.grantXpAndGold(140, 80);
        this.advanceQuests('collect', 'shard', 1);
        this.pushNotification(`Collected ${inter.label}!`, 'loot');
        if (this.saveData.collectedShards.length >= 3) {
          this.unlockSpellEvolution('phantom_afterimage');
        }
      }
      return;
    }
    if (near.kind === 'discovery') {
      const inter = this.world.interactables.find((i) => i.id === near.id);
      if (inter && !inter.collected) {
        inter.collected = true;
        inter.mesh.visible = false;
        if (!this.saveData.discoveredDiscoveries.includes(inter.id)) {
          this.saveData.discoveredDiscoveries.push(inter.id);
        }
        this.grantXpAndGold(240, 140);
        if (inter.unlockSpellId) {
          this.unlockSpellEvolution(inter.unlockSpellId);
        }
        void this.persistSave('autosave');
      }
    }
  }

  private pushDamageNumber(
    worldPos: THREE.Vector3,
    amount: number,
    element: ElementType,
    isCrit: boolean,
    isCombo = false,
  ): void {
    _proj.copy(worldPos).add(new THREE.Vector3((Math.random() - 0.5) * 0.8, 1.9, (Math.random() - 0.5) * 0.8));
    _proj.project(this.camera);
    if (_proj.z > 1) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.dmgNumbers.push({
      id: ++this.dmgSeq,
      amount,
      element,
      isCrit,
      isCombo,
      screenX: ((_proj.x + 1) * 0.5) * w,
      screenY: ((-_proj.y + 1) * 0.5) * h,
      ttl: 0.85,
    });
    if (this.dmgNumbers.length > 18) this.dmgNumbers.shift();
  }

  private pushNotification(text: string, tone: 'info' | 'loot' | 'level' | 'combo'): void {
    this.notifications.push({ id: ++this.notifSeq, text, tone });
    if (this.notifications.length > 4) this.notifications.shift();
  }

  private bindEvents(): void {
    const canvas = this.rendererCtx.renderer.domElement;

    const onResize = () => {
      this.rendererCtx.resize(
        this.container.clientWidth || window.innerWidth,
        this.container.clientHeight || window.innerHeight,
        this.saveData.settings.graphics,
      );
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Tab') e.preventDefault();
      this.audio.unlock();

      if (e.code === 'Escape') {
        if (this.activeScreen === 'playing') this.setScreen('paused');
        else if (
          this.activeScreen === 'paused' ||
          this.activeScreen === 'character' ||
          this.activeScreen === 'map' ||
          this.activeScreen === 'quests' ||
          this.activeScreen === 'skills' ||
          this.activeScreen === 'workshop' ||
          this.activeScreen === 'dialogue' ||
          this.activeScreen === 'settings'
        ) {
          this.setScreen('playing');
        }
        return;
      }

      if (e.code === 'Tab' && (this.activeScreen === 'playing' || this.activeScreen === 'character')) {
        this.setScreen(this.activeScreen === 'playing' ? 'character' : 'playing');
        return;
      }
      if (e.code === 'KeyM' && (this.activeScreen === 'playing' || this.activeScreen === 'map')) {
        this.setScreen(this.activeScreen === 'playing' ? 'map' : 'playing');
        return;
      }
      if (e.code === 'KeyJ' && (this.activeScreen === 'playing' || this.activeScreen === 'quests')) {
        this.setScreen(this.activeScreen === 'playing' ? 'quests' : 'playing');
        return;
      }
      if (e.code === 'KeyK' && (this.activeScreen === 'playing' || this.activeScreen === 'skills')) {
        this.setScreen(this.activeScreen === 'playing' ? 'skills' : 'playing');
        return;
      }
      if (e.code === 'KeyU' && (this.activeScreen === 'playing' || this.activeScreen === 'workshop')) {
        this.setScreen(this.activeScreen === 'playing' ? 'workshop' : 'playing');
        return;
      }

      if (this.activeScreen !== 'playing') return;

      this.keysPressed.add(e.code);
      if (e.code === 'Space' && !e.repeat) this.input.jumpPressed = true;
      if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && !e.repeat) {
        this.input.dodgePressed = true;
      }
      if (e.code === 'KeyF' && !e.repeat) this.triggerInteraction();
      if ((e.code === 'KeyC' || e.code === 'KeyV') && !e.repeat) this.toggleLockOn();

      // 1-5 Spell selection
      if (e.code === 'Digit1') this.selectSpellSlot(0);
      if (e.code === 'Digit2') this.selectSpellSlot(1);
      if (e.code === 'Digit3') this.selectSpellSlot(2);
      if (e.code === 'Digit4') this.selectSpellSlot(3);
      if (e.code === 'Digit5') this.selectSpellSlot(4);

      // G = Grab / Drop physics prop, T = Throw held physics prop
      if (e.code === 'KeyG' && !e.repeat) {
        if (this.destruction.getHeldEntity()) {
          this.destruction.releaseHeld();
          this.audio.playSfx('ui');
        } else {
          const fwd = new THREE.Vector3(Math.sin(this.player.yaw), 0, Math.cos(this.player.yaw));
          const grabbed = this.destruction.grabNearest(this.player.position, fwd);
          if (grabbed) {
            this.audio.playSfx('ui');
            this.pushNotification(`Grabbed: ${grabbed.label}`, 'info');
          }
        }
      }
      if (e.code === 'KeyT' && !e.repeat) {
        if (this.destruction.getHeldEntity()) {
          this.camera.getWorldDirection(_fwd);
          const throwDir = _fwd.clone();
          throwDir.y = Math.max(0.18, throwDir.y + 0.25);
          throwDir.normalize();
          this.destruction.releaseHeld(throwDir.multiplyScalar(22));
          this.audio.playSfx('sword');
        }
      }

      // Q = Spell 1 (active slot), E = Spell 2, R = Ultimate
      if (e.code === 'KeyQ' && !e.repeat) {
        this.castConfiguredSpell(this.saveData.equippedSpellIds[this.selectedSlotIndex]);
      }
      if (e.code === 'KeyE' && !e.repeat) {
        this.castConfiguredSpell(this.saveData.eSpellId);
      }
      if (e.code === 'KeyR' && !e.repeat) {
        this.castConfiguredSpell(this.saveData.rUltimateId);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      this.keysPressed.delete(e.code);
    };

    const onMouseMove = (e: MouseEvent) => {
      if (this.activeScreen !== 'playing') return;
      if (document.pointerLockElement === canvas || e.buttons === 4) {
        this.camCtrl.addLookDelta(
          e.movementX,
          e.movementY,
          this.saveData.settings.mouseSensitivity,
          this.saveData.settings.invertY,
        );
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      if (this.activeScreen !== 'playing') return;
      this.audio.unlock();
      if (e.target !== canvas) return;

      if (document.pointerLockElement !== canvas) {
        try {
          canvas.requestPointerLock?.();
        } catch {
          // Ignore if browser/iframe blocks pointer lock
        }
      }

      if (e.button === 0) {
        this.performMeleeAttack(false);
      } else if (e.button === 2) {
        this.performMeleeAttack(true);
      } else if (e.button === 1) {
        e.preventDefault();
        this.toggleLockOn();
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (this.activeScreen === 'playing') {
        this.camCtrl.addZoom(e.deltaY);
      }
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();
    const onPointerLockChange = () => {
      this.pointerLocked = document.pointerLockElement === canvas;
    };

    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('mousedown', onMouseDown);
    canvas.addEventListener('wheel', onWheel, { passive: true });
    canvas.addEventListener('contextmenu', onContextMenu);
    document.addEventListener('pointerlockchange', onPointerLockChange);

    this.cleanupListeners = () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mousedown', onMouseDown);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('contextmenu', onContextMenu);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
    };
  }

  private cleanupListeners: () => void = () => {};

  public selectSpellSlot(idx: number): void {
    this.selectedSlotIndex = Math.max(0, Math.min(4, idx));
    this.saveData.qSpellId = this.saveData.equippedSpellIds[this.selectedSlotIndex];
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const rawDt = Math.min(0.05, this.clock.getDelta());
      this.update(rawDt);
      this.rendererCtx.renderFrame(this.scene, this.camera, this.saveData.settings.graphics);

      if (this.rendererCtx.isSoftwareGl) {
        this.frameId = this.rendererCtx.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.rendererCtx.isSoftwareGl) {
      this.frameId = this.rendererCtx.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private update(dt: number): void {
    this.fpsAccum += dt;
    this.fpsFrames++;
    if (this.fpsAccum >= 0.5) {
      this.currentFps = Math.round(this.fpsFrames / this.fpsAccum);
      this.fpsAccum = 0;
      this.fpsFrames = 0;
    }

    // Menu live background orbit around Aetheria Citadel
    if (this.activeScreen === 'menu') {
      this.camCtrl.yaw += dt * 0.16;
      this.camCtrl.update(dt, new THREE.Vector3(0, 2.5, 8), null, false);
      this.updateWorldAtmosphere(dt);
      return;
    }

    // Pause simulation during modal menus
    if (this.activeScreen !== 'playing') {
      this.updateWorldAtmosphere(dt * 0.25);
      return;
    }

    this.saveData.playTimeSeconds += dt;
    this.autoSaveAccum += dt;
    if (this.autoSaveAccum >= 45) {
      this.autoSaveAccum = 0;
      void this.persistSave('autosave');
    }

    // Sync keyboard movement & arrow-look fallback
    this.destruction.heldSpin = (this.keysPressed.has('KeyX') ? 1 : 0) - (this.keysPressed.has('KeyZ') ? 1 : 0);
    this.input.forward = this.keysPressed.has('KeyW');
    this.input.backward = this.keysPressed.has('KeyS');
    this.input.left = this.keysPressed.has('KeyA');
    this.input.right = this.keysPressed.has('KeyD');
    this.input.sprint = this.keysPressed.has('ShiftLeft') && (this.input.forward || this.input.backward || this.input.left || this.input.right);

    this.arrowLook.left = this.keysPressed.has('ArrowLeft');
    this.arrowLook.right = this.keysPressed.has('ArrowRight');
    this.arrowLook.up = this.keysPressed.has('ArrowUp');
    this.arrowLook.down = this.keysPressed.has('ArrowDown');
    if (this.arrowLook.left) this.camCtrl.addLookDelta(-450 * dt, 0, 1, false);
    if (this.arrowLook.right) this.camCtrl.addLookDelta(450 * dt, 0, 1, false);
    if (this.arrowLook.up) this.camCtrl.addLookDelta(0, -350 * dt, 1, false);
    if (this.arrowLook.down) this.camCtrl.addLookDelta(0, 350 * dt, 1, false);

    const stats = this.getDerivedStats();
    const lockPos = this.getLockedTargetPosition();

    this.player.update(dt, this.input, this.camCtrl.yaw, stats, lockPos);
    this.input.jumpPressed = false;
    this.input.dodgePressed = false;

    this.camCtrl.update(dt, this.player.position, lockPos, this.input.sprint);

    // Region discovery & lava hazard check
    const curRegion = getRegionAt(this.player.position.x, this.player.position.z);
    if (curRegion !== this.saveData.region) {
      this.saveData.region = curRegion;
      if (!this.saveData.discoveredRegions.includes(curRegion)) {
        this.saveData.discoveredRegions.push(curRegion);
        this.pushNotification(`Region Discovered: ${REGIONS[curRegion].name}`, 'info');
      }
      this.advanceQuests('visit', curRegion, 1);
      if (curRegion === 'voidlands' && !this.saveData.quests.some((q) => q.questId === 'hidden_abyss_breaker')) {
        this.saveData.quests.push({ questId: 'hidden_abyss_breaker', status: 'active', counts: { obj_visit_void: 1 } });
        this.pushNotification('Hidden Quest Discovered: Secrets of the Shattered Sky', 'level');
      }
    }

    if (isLavaAt(this.player.position.x, this.player.position.z) && this.player.position.y < 1.2) {
      this.lavaTick += dt;
      if (this.lavaTick >= 0.5) {
        this.lavaTick = 0;
        this.player.takeDamage(18, stats);
        if (this.player.isDead) this.setScreen('gameover');
      }
    }

    // Physics + Destruction + Spells + Enemies + Bosses
    stepWaterFreezeTimers(dt);
    this.physics.step(dt);
    const playerFwd = new THREE.Vector3(Math.sin(this.player.yaw), 0, Math.cos(this.player.yaw));
    this.destruction.update(dt, this.player.position, playerFwd);

    const allTargets = [...this.enemies.getHitTargets(), ...this.bosses.getHitTargets()];
    this.spells.damageMultiplier = spellDamageMultiplier(this.player.buffs);
    this.spells.cooldownRate = cooldownRate(this.player.buffs);
    this.spells.update(dt, allTargets, this.player.position);
    this.enemies.update(dt, this.player.position, this.player.isDead, enemyDetectMultiplier(this.player.buffs));
    this.bosses.update(dt, this.player.position, this.player.isDead);

    // Dynamic Combat Music check
    const activeBoss = this.bosses.getActiveBossHud(this.player.position);
    const nearbyHostiles = this.enemies.enemies.some(
      (e) => e.aiState !== 'dead' && (e.aiState === 'chase' || e.aiState === 'attack'),
    );
    this.audio.setCombatMode(Boolean(activeBoss) || nearbyHostiles);

    // Shadow camera follows Astra smoothly
    this.keyLight.position.set(
      this.player.position.x + 38,
      this.player.position.y + 62,
      this.player.position.z + 30,
    );
    this.keyLight.target.position.copy(this.player.position);

    this.updateWorldAtmosphere(dt);

    // Floating damage numbers update
    for (let i = this.dmgNumbers.length - 1; i >= 0; i--) {
      this.dmgNumbers[i].ttl -= dt;
      this.dmgNumbers[i].screenY -= 38 * dt;
      if (this.dmgNumbers[i].ttl <= 0) this.dmgNumbers.splice(i, 1);
    }
    this.callbacks.onDamageNumbers([...this.dmgNumbers]);

    if (this.lastComboBanner) {
      this.lastComboBanner.ttl -= dt;
      if (this.lastComboBanner.ttl <= 0) this.lastComboBanner = null;
    }

    // Push HUD snapshot at ~20Hz
    this.hudSyncAccum += dt;
    if (this.hudSyncAccum >= 0.05) {
      this.hudSyncAccum = 0;
      this.pushHudSnapshot(stats, activeBoss);
    }
  }

  private updateWorldAtmosphere(dt: number): void {
    this.timeOfDay = (this.timeOfDay + dt * 0.08) % 24;
    const sunAngle = ((this.timeOfDay - 6) / 24) * Math.PI * 2;
    const sunY = Math.sin(sunAngle);
    const nightFactor = Math.max(0, Math.min(1, -sunY * 1.4 + 0.25));

    const reg = REGIONS[this.saveData.region];
    this.skyMat.uniforms.uTime.value += dt;
    this.skyMat.uniforms.uNightFactor.value =
      this.saveData.region === 'voidlands' ? Math.max(0.75, nightFactor) : nightFactor;
    this.skyMat.uniforms.uTopColor.value.lerp(new THREE.Color(reg.skyTopColor), dt * 1.5);
    this.skyMat.uniforms.uBottomColor.value.lerp(new THREE.Color(reg.skyBottomColor), dt * 1.5);
    this.skyMat.uniforms.uSunDir.value.set(Math.cos(sunAngle), Math.max(-0.3, sunY), 0.45).normalize();
    this.skyMesh.position.copy(this.player.position);

    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.lerp(new THREE.Color(reg.fogColor), dt * 1.5);
      const distFactor = 1.1 / Math.max(90, this.saveData.settings.graphics.viewDistance);
      this.scene.fog.density = distFactor * 0.85;
    }

    // Shrine circles & floating shards/islands
    for (const mat of this.world.shrineHalos) {
      mat.uniforms.uTime.value += dt;
    }
    const nowSec = performance.now() * 0.001;
    for (const fl of this.world.floatingObjects) {
      fl.mesh.position.y = fl.baseY + Math.sin(nowSec * fl.speed + fl.phase) * 0.28;
      fl.mesh.rotation.y += dt * 0.7;
    }

    // Weather particles around Astra
    const pMat = this.weatherPoints.material as THREE.PointsMaterial;
    const wColor =
      reg.weather === 'snow'
        ? '#e0f2fe'
        : reg.weather === 'embers'
          ? '#fb923c'
          : reg.weather === 'void_motes'
            ? '#c084fc'
            : reg.weather === 'mist'
              ? '#a7f3d0'
              : '#fbcfe8';
    pMat.color.set(wColor);
    this.weatherPoints.position.set(this.player.position.x, this.player.position.y, this.player.position.z);

    const posAttr = this.weatherPoints.geometry.attributes.position as THREE.BufferAttribute;
    const fallDir = reg.weather === 'embers' || reg.weather === 'void_motes' ? 2.4 : -2.6;
    for (let i = 0; i < posAttr.count; i++) {
      let py = posAttr.getY(i) + fallDir * dt;
      if (py < -1) py = 20;
      if (py > 21) py = 0;
      posAttr.setY(i, py);
    }
    posAttr.needsUpdate = true;
  }

  private pushHudSnapshot(
    stats: ReturnType<typeof computeDerivedStats>,
    activeBoss: HudSnapshot['activeBoss'],
  ): void {
    const near = this.getNearestInteractable();
    let lockedEnemy: HudSnapshot['lockedEnemy'] = null;
    if (this.lockedTargetId && !this.lockedTargetId.startsWith('boss_')) {
      const en = this.enemies.enemies.find((e) => e.id === this.lockedTargetId && e.aiState !== 'dead');
      if (en) {
        lockedEnemy = {
          name: en.archetype.name,
          hp: en.hp,
          maxHp: en.maxHp,
          level: en.level,
          element: en.archetype.element,
        };
      }
    }

    const activeQuests = this.saveData.quests
      .filter((q) => q.status === 'active')
      .slice(0, 3)
      .map((qp) => {
        const def = SPELLS ? undefined : undefined;
        void def;
        return {
          id: qp.questId,
          title: qp.questId,
          summary: Object.entries(qp.counts)
            .map(([, v]) => `${v}`)
            .join('/'),
        };
      });

    this.callbacks.onHudUpdate({
      hp: Math.round(this.player.hp),
      maxHp: stats.maxHp,
      mana: Math.round(this.player.mana),
      maxMana: stats.maxMana,
      stamina: Math.round(this.player.stamina),
      maxStamina: stats.maxStamina,
      shieldHp: Math.round(this.player.shieldHp),
      level: this.saveData.level,
      xp: this.saveData.xp,
      xpToNext: getXpToNextLevel(this.saveData.level),
      gold: this.saveData.gold,
      skillPoints: this.saveData.skillPoints,
      attributePoints: this.saveData.attributePoints,
      region: this.saveData.region,
      regionName: REGIONS[this.saveData.region].name,
      timeOfDay: this.timeOfDay,
      selectedSlotIndex: this.selectedSlotIndex,
      equippedSpellIds: [...this.saveData.equippedSpellIds] as [string, string, string, string, string],
      qSpellId: this.saveData.qSpellId,
      eSpellId: this.saveData.eSpellId,
      rUltimateId: this.saveData.rUltimateId,
      cooldowns: { ...this.spells.cooldowns },
      lastComboBanner: this.lastComboBanner ? { ...this.lastComboBanner } : null,
      interactionPrompt: near ? near.label : null,
      lockedEnemy,
      activeBoss,
      activeQuests,
      playerPos: [this.player.position.x, this.player.position.y, this.player.position.z],
      playerYaw: this.player.yaw,
      pointerLocked: this.pointerLocked,
      rendererBackend: this.rendererCtx.backendLabel,
      fps: this.currentFps,
      destructiblesBroken: this.destructiblesBroken,
      enemiesDefeated: this.enemiesDefeated,
      ascensionTimer: this.player.ascensionTimer,
      barrierTimer: this.player.infiniteBarrierTimer,
      domainActive: this.spells.hasActiveDomain(),
      heldObjectName: this.destruction.getHeldEntity()?.label ?? null,
      language: this.saveData.settings.language ?? 'en',
      notifications: [...this.notifications],
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.cleanupListeners();
    this.audio.dispose();
    this.world?.dispose();
    this.physics.dispose();
    this.toonGradient?.dispose();
    this.rendererCtx?.dispose();
  }
}
