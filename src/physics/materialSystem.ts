import type { ElementType, MaterialType } from '../core/types';

export interface MaterialSpec {
  id: MaterialType;
  label: string;
  density: number; // kg/m^3 normalized scale
  friction: number;
  restitution: number;
  durability: number;
  flammable: boolean;
  conductive: boolean;
  meltable: boolean;
  wettable: boolean;
  canShatter: boolean;
  lightweight: boolean;
  ambientTemp: number; // Celsius
  colorHex: string;
}

export const MATERIAL_PROPERTIES: Record<MaterialType, MaterialSpec> = {
  wood: {
    id: 'wood',
    label: 'Oak Wood',
    density: 0.65,
    friction: 0.72,
    restitution: 0.2,
    durability: 55,
    flammable: true,
    conductive: false,
    meltable: false,
    wettable: true,
    canShatter: true,
    lightweight: true,
    ambientTemp: 20,
    colorHex: '#b45309',
  },
  stone: {
    id: 'stone',
    label: 'Basalt Stone',
    density: 2.5,
    friction: 0.88,
    restitution: 0.1,
    durability: 170,
    flammable: false,
    conductive: false,
    meltable: false,
    wettable: true,
    canShatter: true,
    lightweight: false,
    ambientTemp: 18,
    colorHex: '#64748b',
  },
  metal: {
    id: 'metal',
    label: 'Forged Iron',
    density: 7.8,
    friction: 0.52,
    restitution: 0.18,
    durability: 320,
    flammable: false,
    conductive: true,
    meltable: false,
    wettable: true,
    canShatter: false,
    lightweight: false,
    ambientTemp: 19,
    colorHex: '#94a3b8',
  },
  glass: {
    id: 'glass',
    label: 'Arcane Glass',
    density: 2.2,
    friction: 0.35,
    restitution: 0.15,
    durability: 22,
    flammable: false,
    conductive: false,
    meltable: false,
    wettable: true,
    canShatter: true,
    lightweight: true,
    ambientTemp: 20,
    colorHex: '#bae6fd',
  },
  ice: {
    id: 'ice',
    label: 'Glacial Ice',
    density: 0.92,
    friction: 0.06,
    restitution: 0.14,
    durability: 52,
    flammable: false,
    conductive: true,
    meltable: true,
    wettable: false,
    canShatter: true,
    lightweight: false,
    ambientTemp: -8,
    colorHex: '#7dd3fc',
  },
  water: {
    id: 'water',
    label: 'Water',
    density: 1.0,
    friction: 0.04,
    restitution: 0.02,
    durability: 999,
    flammable: false,
    conductive: true,
    meltable: false,
    wettable: true,
    canShatter: false,
    lightweight: true,
    ambientTemp: 14,
    colorHex: '#0ea5e9',
  },
  sand: {
    id: 'sand',
    label: 'Dune Sand',
    density: 1.4,
    friction: 0.92,
    restitution: 0.05,
    durability: 45,
    flammable: false,
    conductive: false,
    meltable: false,
    wettable: true,
    canShatter: true,
    lightweight: true,
    ambientTemp: 26,
    colorHex: '#eab308',
  },
  soil: {
    id: 'soil',
    label: 'Loam Soil',
    density: 1.3,
    friction: 0.9,
    restitution: 0.05,
    durability: 60,
    flammable: false,
    conductive: false,
    meltable: false,
    wettable: true,
    canShatter: true,
    lightweight: false,
    ambientTemp: 18,
    colorHex: '#78350f',
  },
  cloth: {
    id: 'cloth',
    label: 'Silk Banner',
    density: 0.35,
    friction: 0.85,
    restitution: 0.08,
    durability: 28,
    flammable: true,
    conductive: false,
    meltable: false,
    wettable: true,
    canShatter: true,
    lightweight: true,
    ambientTemp: 20,
    colorHex: '#be123c',
  },
  crystal: {
    id: 'crystal',
    label: 'Aether Crystal',
    density: 2.9,
    friction: 0.4,
    restitution: 0.35,
    durability: 95,
    flammable: false,
    conductive: true,
    meltable: false,
    wettable: false,
    canShatter: true,
    lightweight: false,
    ambientTemp: 22,
    colorHex: '#a855f7',
  },
};

export interface MaterialSimState {
  material: MaterialType;
  temperature: number;
  burningTimer: number;
  wetTimer: number;
  frozenTimer: number;
  electrifiedTimer: number;
  hp: number;
  broken: boolean;
}

export function createMaterialSimState(material: MaterialType, hpOverride?: number): MaterialSimState {
  const spec = MATERIAL_PROPERTIES[material];
  return {
    material,
    temperature: spec.ambientTemp,
    burningTimer: 0,
    wetTimer: material === 'water' ? 999 : 0,
    frozenTimer: material === 'ice' ? 999 : 0,
    electrifiedTimer: 0,
    hp: hpOverride ?? spec.durability,
    broken: false,
  };
}

export interface ElementalMaterialEffect {
  ignited: boolean;
  extinguished: boolean;
  frozeWaterToIce: boolean;
  meltedIceToWater: boolean;
  conductedLightning: boolean;
  windMultiplier: number;
  damageApplied: number;
}

/**
 * Shared elemental reaction logic for physical materials (used by DestructionSystem & automated tests).
 */
export function applyElementToMaterialState(
  state: MaterialSimState,
  element: ElementType,
  rawDamage: number,
): ElementalMaterialEffect {
  const spec = MATERIAL_PROPERTIES[state.material];
  const effect: ElementalMaterialEffect = {
    ignited: false,
    extinguished: false,
    frozeWaterToIce: false,
    meltedIceToWater: false,
    conductedLightning: false,
    windMultiplier: spec.lightweight ? 2.2 : 0.7,
    damageApplied: rawDamage,
  };

  if (element === 'fire') {
    state.temperature += 65;
    state.frozenTimer = Math.max(0, state.frozenTimer - 6);
    if (state.wetTimer > 0 && state.material !== 'water') {
      state.wetTimer = Math.max(0, state.wetTimer - 4);
      effect.damageApplied = Math.round(rawDamage * 0.65);
    } else if (spec.flammable) {
      state.burningTimer = Math.max(state.burningTimer, 6.5);
      effect.ignited = true;
      effect.damageApplied = Math.round(rawDamage * 1.35);
    }
    if (spec.meltable || state.material === 'ice') {
      state.temperature = Math.max(state.temperature, 18);
      if (state.temperature > 5) {
        state.material = 'water';
        state.wetTimer = 8;
        state.frozenTimer = 0;
        effect.meltedIceToWater = true;
      }
    }
  } else if (element === 'water') {
    state.temperature = Math.min(state.temperature, 14);
    const wasBurning = state.burningTimer > 0;
    if (wasBurning) {
      state.burningTimer = 0;
      effect.extinguished = true;
    }
    if (spec.wettable) {
      state.wetTimer = Math.max(state.wetTimer, 8.0);
    }
    effect.damageApplied = wasBurning ? Math.round(rawDamage * 0.15) : Math.round(rawDamage * 0.4);
  } else if (element === 'ice') {
    state.temperature -= 35;
    state.burningTimer = Math.max(0, state.burningTimer - 4);
    if (state.material === 'water' || state.wetTimer > 0) {
      if (state.material === 'water') {
        state.material = 'ice';
      }
      state.frozenTimer = Math.max(state.frozenTimer, 8.0);
      state.wetTimer = 0;
      effect.frozeWaterToIce = true;
    } else {
      state.frozenTimer = Math.max(state.frozenTimer, 4.5);
    }
  } else if (element === 'lightning') {
    const isConductive = spec.conductive || state.wetTimer > 0;
    if (isConductive) {
      state.electrifiedTimer = Math.max(state.electrifiedTimer, 4.0);
      effect.conductedLightning = true;
      effect.damageApplied = Math.round(rawDamage * 1.55);
    }
  } else if (element === 'wind') {
    if (state.burningTimer > 0) {
      state.burningTimer += 2.0; // Wind fans flames
    }
    effect.damageApplied = spec.id === 'cloth' || spec.id === 'glass' ? Math.round(rawDamage * 0.9) : Math.round(rawDamage * 0.5);
  } else if (element === 'earth') {
    effect.damageApplied = spec.id === 'glass' || spec.id === 'ice' ? Math.round(rawDamage * 1.6) : rawDamage;
  }

  state.hp = Math.max(0, state.hp - effect.damageApplied);
  if (state.hp <= 0 && spec.canShatter) {
    state.broken = true;
  }

  return effect;
}

export function stepMaterialSimulation(state: MaterialSimState, dt: number): { burnedOut: boolean } {
  const spec = MATERIAL_PROPERTIES[state.material];
  let burnedOut = false;

  if (state.burningTimer > 0) {
    state.burningTimer = Math.max(0, state.burningTimer - dt);
    state.temperature = Math.min(450, state.temperature + 40 * dt);
    if (spec.flammable) {
      state.hp = Math.max(0, state.hp - 7.5 * dt);
      if (state.hp <= 0) {
        state.broken = true;
        burnedOut = true;
      }
    }
  } else {
    state.temperature += (spec.ambientTemp - state.temperature) * Math.min(1, dt * 0.45);
  }

  if (state.wetTimer > 0 && state.material !== 'water') {
    state.wetTimer = Math.max(0, state.wetTimer - dt);
  }
  if (state.frozenTimer > 0 && state.material !== 'ice') {
    state.frozenTimer = Math.max(0, state.frozenTimer - dt);
  }
  if (state.electrifiedTimer > 0) {
    state.electrifiedTimer = Math.max(0, state.electrifiedTimer - dt);
  }

  return { burnedOut };
}
