import type { NpcDefinition, QuestDefinition, QuestProgress } from '../core/types';

export const QUESTS: Record<string, QuestDefinition> = {
  main_awakening: {
    id: 'main_awakening',
    title: 'Echoes of the Shattered Crown',
    category: 'main',
    region: 'aetheria',
    giverNpcId: 'npc_lyra',
    description:
      'Archmage Lyra senses rift instability beyond the Aetheria Torii. Defeat roaming raiders and journey to Eldoria.',
    objectives: [
      {
        id: 'obj_defeat_raiders',
        description: 'Defeat Aetheria Outskirt Foes',
        type: 'kill',
        targetId: 'goblin_raider',
        requiredCount: 3,
      },
      {
        id: 'obj_visit_eldoria',
        description: 'Explore the Eldoria Wilds',
        type: 'visit',
        targetId: 'eldoria',
        requiredCount: 1,
      },
    ],
    rewards: {
      xp: 240,
      gold: 180,
      items: [{ itemId: 'acc_violet_ribbon', quantity: 1 }],
    },
  },
  main_crown_guardians: {
    id: 'main_crown_guardians',
    title: 'Seals of Frost and Flame',
    category: 'main',
    region: 'frostveil',
    prerequisiteQuestId: 'main_awakening',
    description:
      'To open the path to the Void Emperor, vanquish Frost Queen Seraphina in Frostveil and Ancient Dragon Ignis in Ignareth.',
    objectives: [
      {
        id: 'obj_boss_frost',
        description: 'Defeat Seraphina, Frost Queen (Frostveil)',
        type: 'boss',
        targetId: 'frost_queen',
        requiredCount: 1,
      },
      {
        id: 'obj_boss_ignis',
        description: 'Defeat Ignis, Fire Dragon (Ignareth)',
        type: 'boss',
        targetId: 'ignis',
        requiredCount: 1,
      },
    ],
    rewards: {
      xp: 1800,
      gold: 900,
      items: [{ itemId: 'potion_elixir', quantity: 3 }],
    },
  },
  main_void_requiem: {
    id: 'main_void_requiem',
    title: 'Ethereal Requiem',
    category: 'main',
    region: 'voidlands',
    prerequisiteQuestId: 'main_crown_guardians',
    description:
      'Ascend to the floating Voidlands and defeat Emperor Malakor to silence the Abyssal Rift.',
    objectives: [
      {
        id: 'obj_boss_void',
        description: 'Defeat Malakor, Void Emperor',
        type: 'boss',
        targetId: 'void_emperor',
        requiredCount: 1,
      },
    ],
    rewards: {
      xp: 4500,
      gold: 2500,
      items: [{ itemId: 'acc_void_crown', quantity: 1 }],
    },
  },
  side_destruction_drill: {
    id: 'side_destruction_drill',
    title: 'Arcane Demolition Trial',
    category: 'side',
    region: 'aetheria',
    giverNpcId: 'npc_gareth',
    description:
      'Blacksmith Gareth wants to test your elemental physics. Shatter 4 destructible structures or explosive barrels.',
    objectives: [
      {
        id: 'obj_break_props',
        description: 'Shatter Destructible Objects or Barrels',
        type: 'destroy',
        targetId: 'any',
        requiredCount: 4,
      },
    ],
    rewards: {
      xp: 150,
      gold: 140,
      items: [{ itemId: 'mat_starlight_ore', quantity: 3 }],
    },
  },
  collect_starlight_shards: {
    id: 'collect_starlight_shards',
    title: 'Starlight Resonance',
    category: 'collectible',
    region: 'aetheria',
    giverNpcId: 'npc_veyra',
    description:
      'Gather 4 Starlight Shards scattered across Aetheria, Eldoria, and the outer realms.',
    objectives: [
      {
        id: 'obj_shards',
        description: 'Collect Starlight Shards',
        type: 'collect',
        targetId: 'shard',
        requiredCount: 4,
      },
    ],
    rewards: {
      xp: 420,
      gold: 350,
      items: [{ itemId: 'potion_elixir', quantity: 2 }],
    },
  },
  hidden_abyss_breaker: {
    id: 'hidden_abyss_breaker',
    title: 'Secrets of the Shattered Sky',
    category: 'hidden',
    region: 'voidlands',
    description:
      'A hidden trial discovered only by explorers who step into all five realms of Ethereal Requiem.',
    objectives: [
      {
        id: 'obj_visit_void',
        description: 'Discover the Voidlands',
        type: 'visit',
        targetId: 'voidlands',
        requiredCount: 1,
      },
      {
        id: 'obj_void_sentinel',
        description: 'Defeat Void Sentinels',
        type: 'kill',
        targetId: 'void_elemental',
        requiredCount: 2,
      },
    ],
    rewards: {
      xp: 900,
      gold: 650,
      items: [{ itemId: 'mat_void_essence', quantity: 3 }],
    },
  },
};

export const QUEST_LIST: QuestDefinition[] = Object.values(QUESTS);

export const NPCS: NpcDefinition[] = [
  {
    id: 'npc_lyra',
    name: 'Archmage Lyra',
    title: 'Keeper of the Astral Spire',
    region: 'aetheria',
    position: [-4.5, 0, 12],
    accentColor: '#a855f7',
    rootDialogueId: 'root',
    dialogues: {
      root: {
        id: 'root',
        speaker: 'Archmage Lyra',
        text: 'Astra, the elemental seals across Frostveil, Ignareth, and the Voidlands are fracturing. Combine your spells—Fire with Wind, or Ice with Lightning—to turn physics into your weapon.',
        choices: [
          { text: 'I am ready. Tell me of the Shattered Crown.', nextNodeId: 'quest_info', acceptQuestId: 'main_awakening' },
          { text: 'Restore my Vitality and Mana at the Spire.', nextNodeId: 'healed', healPlayer: true },
          { text: 'Farewell for now.' },
        ],
      },
      quest_info: {
        id: 'quest_info',
        speaker: 'Archmage Lyra',
        text: 'Clear the raiders near the outskirts and scout Eldoria to the west. Then seek Seraphina in Frostveil and Ignis in Ignareth.',
        choices: [{ text: 'Understood. I will depart at once.' }],
      },
      healed: {
        id: 'healed',
        speaker: 'Archmage Lyra',
        text: 'May starlight mend your spirit, Astra. Your health and mana are fully restored.',
        choices: [{ text: 'Thank you, Archmage.' }],
      },
    },
  },
  {
    id: 'npc_gareth',
    name: 'Forgemaster Gareth',
    title: 'Royal Runesmith',
    region: 'aetheria',
    position: [5.5, 0, 11],
    accentColor: '#f59e0b',
    rootDialogueId: 'root',
    dialogues: {
      root: {
        id: 'root',
        speaker: 'Forgemaster Gareth',
        text: 'A blade is only as fierce as the mana tempered into it! Smash a few old pillars and brimstone barrels outside to test your shockwaves—and open your Forge tab anytime to craft or upgrade gear.',
        choices: [
          { text: 'Accept Arcane Demolition Trial', nextNodeId: 'accepted', acceptQuestId: 'side_destruction_drill' },
          { text: 'Open Crafting & Gear Menu (Tab)', openShop: true },
          { text: 'Later, Forgemaster.' },
        ],
      },
      accepted: {
        id: 'accepted',
        speaker: 'Forgemaster Gareth',
        text: 'Hah! Fireballs ignite brimstone barrels instantly, and Tornadoes send crates flying. Break four targets and I will supply Starlight Ore.',
        choices: [{ text: 'Count it done!' }],
      },
    },
  },
  {
    id: 'npc_veyra',
    name: 'Lorekeeper Veyra',
    title: 'Chronicler of Realms',
    region: 'aetheria',
    position: [0, 0, -5],
    accentColor: '#38bdf8',
    rootDialogueId: 'root',
    dialogues: {
      root: {
        id: 'root',
        speaker: 'Lorekeeper Veyra',
        text: 'Ten Starlight Shards fell across the five realms when the Voidlands tore loose. Bring their resonance back to balance and use Fast Travel shrines on your World Map [M].',
        choices: [
          { text: 'Track Starlight Shard Resonance', nextNodeId: 'shards', acceptQuestId: 'collect_starlight_shards' },
          { text: 'I will keep my eyes open.' },
        ],
      },
      shards: {
        id: 'shards',
        speaker: 'Lorekeeper Veyra',
        text: 'Look for golden octahedral crystals gleaming near shrines, temples, and mountain ridges.',
        choices: [{ text: 'On my way.' }],
      },
    },
  },
];

export function createInitialQuestProgress(): QuestProgress[] {
  return [
    {
      questId: 'main_awakening',
      status: 'active',
      counts: {},
    },
    {
      questId: 'side_destruction_drill',
      status: 'available',
      counts: {},
    },
    {
      questId: 'collect_starlight_shards',
      status: 'active',
      counts: {},
    },
  ];
}

export function advanceQuestProgress(
  progressList: QuestProgress[],
  eventType: 'kill' | 'collect' | 'visit' | 'boss' | 'talk' | 'destroy',
  targetId: string,
  amount = 1,
): { updated: QuestProgress[]; newlyCompleted: QuestDefinition[] } {
  const updated = progressList.map((p) => ({ ...p, counts: { ...p.counts } }));
  const newlyCompleted: QuestDefinition[] = [];

  for (const qp of updated) {
    if (qp.status !== 'active') continue;
    const def = QUESTS[qp.questId];
    if (!def) continue;

    let changed = false;
    for (const obj of def.objectives) {
      if (obj.type !== eventType) continue;
      if (obj.targetId === targetId || obj.targetId === 'any') {
        const cur = qp.counts[obj.id] ?? 0;
        if (cur < obj.requiredCount) {
          qp.counts[obj.id] = Math.min(obj.requiredCount, cur + amount);
          changed = true;
        }
      }
    }

    if (changed) {
      const allDone = def.objectives.every(
        (obj) => (qp.counts[obj.id] ?? 0) >= obj.requiredCount,
      );
      if (allDone) {
        qp.status = 'completed';
        newlyCompleted.push(def);
      }
    }
  }

  // Unlock follow-up quests automatically
  for (const completed of newlyCompleted) {
    for (const q of QUEST_LIST) {
      if (q.prerequisiteQuestId === completed.id) {
        if (!updated.some((p) => p.questId === q.id)) {
          updated.push({ questId: q.id, status: 'active', counts: {} });
        }
      }
    }
  }

  return { updated, newlyCompleted };
}
