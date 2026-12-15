import type { SpellDefinition, SpellEvolutionBranch } from '../core/types';

export interface SpellEvolutionTree {
  spellId: string;
  branchA: SpellEvolutionBranch;
  branchB: SpellEvolutionBranch;
}

export const SPELL_EVOLUTION_TREES: Record<string, SpellEvolutionTree> = {
  fireball: {
    spellId: 'fireball',
    branchA: {
      branchId: 'a',
      name: 'Twin Cinder Volley',
      description: 'Splits Crimson Fireball into 2 converging flame orbs and widens blast radius (+1.8m).',
      requiredResearchXp: 100,
      damageMult: 1.25,
      radiusBonus: 1.8,
      splitCount: 2,
    },
    branchB: {
      branchId: 'b',
      name: 'Solar Nova Detonation',
      description: 'Focuses heat into a massive single detonation (+55% DMG, +3.0m radius, +25 push impulse).',
      requiredResearchXp: 100,
      damageMult: 1.55,
      radiusBonus: 3.0,
      forceBonus: 25,
    },
  },
  ice_lance: {
    spellId: 'ice_lance',
    branchA: {
      branchId: 'a',
      name: 'Tri-Shard Hail',
      description: 'Launches a spread of 3 piercing cryo-lances across a wider arc.',
      requiredResearchXp: 100,
      damageMult: 1.18,
      radiusBonus: 1.2,
      splitCount: 3,
    },
    branchB: {
      branchId: 'b',
      name: 'Permafrost Piercer',
      description: 'Compresses frost into a high-impact lance (+50% DMG, deep freeze shockwave).',
      requiredResearchXp: 100,
      damageMult: 1.5,
      radiusBonus: 2.2,
    },
  },
  lightning_bolt: {
    spellId: 'lightning_bolt',
    branchA: {
      branchId: 'a',
      name: 'Arc Storm Splitter',
      description: 'Chains to +3 additional nearby wet/conductive targets on hit.',
      requiredResearchXp: 100,
      damageMult: 1.25,
      radiusBonus: 2.5,
      chainBonus: 3,
    },
    branchB: {
      branchId: 'b',
      name: 'Railgun Fulmination',
      description: 'Concentrates voltage into a devastating single-target strike (+60% DMG).',
      requiredResearchXp: 100,
      damageMult: 1.6,
      radiusBonus: 1.0,
      forceBonus: 18,
    },
  },
  black_hole: {
    spellId: 'black_hole',
    branchA: {
      branchId: 'a',
      name: 'Abyssal Super-Attractor',
      description: 'Doubles gravitational pull radius (+4.0m) and violently drags distant objects inward.',
      requiredResearchXp: 120,
      damageMult: 1.25,
      radiusBonus: 4.0,
      forceBonus: -40,
    },
    branchB: {
      branchId: 'b',
      name: 'Collapsing Star Implosion',
      description: 'Destabilizes the core for massive AoE implosion damage (+55% DMG).',
      requiredResearchXp: 120,
      damageMult: 1.55,
      radiusBonus: 2.0,
    },
  },
  void_sever: {
    spellId: 'void_sever',
    branchA: {
      branchId: 'a',
      name: 'Twin Horizon Cleave',
      description: 'Releases 2 parallel dimensional crescents that slice through entire waves.',
      requiredResearchXp: 120,
      damageMult: 1.22,
      radiusBonus: 1.4,
      splitCount: 2,
    },
    branchB: {
      branchId: 'b',
      name: 'Reality Rend',
      description: 'Amplifies void edge sharpness (+55% DMG, +2.0m cleave width).',
      requiredResearchXp: 120,
      damageMult: 1.55,
      radiusBonus: 2.0,
    },
  },
  crimson_phoenix: {
    spellId: 'crimson_phoenix',
    branchA: {
      branchId: 'a',
      name: 'Ashen Firestorm Wing',
      description: 'Expands the lingering phoenix firestorm by +3.2m and boosts flame impulse.',
      requiredResearchXp: 120,
      damageMult: 1.25,
      radiusBonus: 3.2,
      forceBonus: 24,
    },
    branchB: {
      branchId: 'b',
      name: 'Imperial Sun Dive',
      description: 'Superheats the initial phoenix dive (+58% impact damage).',
      requiredResearchXp: 120,
      damageMult: 1.58,
      radiusBonus: 1.5,
    },
  },
  aqua_jet: {
    spellId: 'aqua_jet',
    branchA: {
      branchId: 'a',
      name: 'Deluge Fan',
      description: 'Splits into 3 soaking water jets ideal for setting up lightning chains.',
      requiredResearchXp: 90,
      damageMult: 1.2,
      radiusBonus: 1.5,
      splitCount: 3,
    },
    branchB: {
      branchId: 'b',
      name: 'Hydro Cannon',
      description: 'Pressurized torrent with heavy knockback (+50% DMG, +26 force).',
      requiredResearchXp: 90,
      damageMult: 1.5,
      radiusBonus: 1.8,
      forceBonus: 26,
    },
  },
  seismic_quake: {
    spellId: 'seismic_quake',
    branchA: {
      branchId: 'a',
      name: 'Faultline Expansion',
      description: 'Widens tectonic shockwave radius (+3.5m) to shatter distant crystals & ruins.',
      requiredResearchXp: 100,
      damageMult: 1.25,
      radiusBonus: 3.5,
      forceBonus: 20,
    },
    branchB: {
      branchId: 'b',
      name: 'Cataclysm Core',
      description: 'Crushes armored enemies with concentrated tectonic force (+55% DMG).',
      requiredResearchXp: 100,
      damageMult: 1.55,
      radiusBonus: 1.2,
    },
  },
};

export interface AppliedBranchStats {
  spell: SpellDefinition;
  splitCount: number;
  chainBonus: number;
  branchName: string | null;
}

export function applyEvolutionBranchToSpell(
  spell: SpellDefinition,
  chosenBranches: Record<string, 'a' | 'b'>,
): AppliedBranchStats {
  const tree = SPELL_EVOLUTION_TREES[spell.id];
  const chosenId = chosenBranches[spell.id];
  if (!tree || !chosenId) {
    return { spell, splitCount: 1, chainBonus: 0, branchName: null };
  }

  const branch = chosenId === 'a' ? tree.branchA : tree.branchB;
  return {
    spell: {
      ...spell,
      baseDamage: Math.round(spell.baseDamage * branch.damageMult),
      radius: Number((spell.radius + branch.radiusBonus).toFixed(1)),
      physicsForce: spell.physicsForce + (branch.forceBonus ?? 0),
    },
    splitCount: branch.splitCount ?? 1,
    chainBonus: branch.chainBonus ?? 0,
    branchName: branch.name,
  };
}
