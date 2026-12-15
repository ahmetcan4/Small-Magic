import type { LanguageCode } from '../core/types';

export const TRANSLATIONS = {
  en: {
    subtitle: 'Anime Fantasy Magic Sandbox RPG',
    heroDesc:
      'Step into the boots of Astra across five interconnected realms. Fuse elemental spells, shatter destructible ruins with real-time physics, and challenge ancient sovereigns.',
    continueGame: 'Continue',
    newGame: 'New Game',
    saveSlots: 'Save Slots',
    settings: 'Settings',
    controlsGuide: 'Controls Guide',
    gearTab: 'Gear [Tab]',
    skillsTab: 'Skills [K]',
    workshopTab: 'Workshop [U]',
    mapTab: 'Map [M]',
    questsTab: 'Quests [J]',
    grabPrompt: 'Grab [G]',
    throwPrompt: 'Throw [T] · Drop [G]',
    holdingLabel: 'Holding',
    activeObjectives: 'Active Objectives',
    languageLabel: 'Language / Dil',
    physicsQualityLabel: 'Physics Quality',
    particleLimitLabel: 'Particle Cap',
    gamePaused: 'Game Paused',
    resumeGame: 'Resume Game',
    returnMainMenu: 'Return to Main Menu',
    nodeEditorTab: 'Node Spell Editor',
    communityLibraryTab: 'Community Library',
    customWorkshopTab: 'Custom Spell Workshop',
    branchResearchTitle: 'Spell Research & Branching Evolutions',
    researchPointsLabel: 'Research Points',
  },
  tr: {
    subtitle: 'Anime Fantezi Büyü ve Fizik Sandbox RPG',
    heroDesc:
      'Beş bağlantılı diyarda Astra olarak maceraya atıl. Element büyülerini birleştir, gerçek zamanlı fizikle yapıları parçala ve kadim hükümdarlara meydan oku.',
    continueGame: 'Devam Et',
    newGame: 'Yeni Oyun',
    saveSlots: 'Kayıt Yuvaları',
    settings: 'Ayarlar',
    controlsGuide: 'Kontroller',
    gearTab: 'Ekipman [Tab]',
    skillsTab: 'Büyüler [K]',
    workshopTab: 'Atölye [U]',
    mapTab: 'Harita [M]',
    questsTab: 'Görevler [J]',
    grabPrompt: 'Tut [G]',
    throwPrompt: 'Fırlat [T] · Bırak [G]',
    holdingLabel: 'Tutulan',
    activeObjectives: 'Aktif Görevler',
    languageLabel: 'Dil / Language',
    physicsQualityLabel: 'Fizik Kalitesi',
    particleLimitLabel: 'Parçacık Limiti',
    gamePaused: 'Oyun Duraklatıldı',
    resumeGame: 'Oyuna Dön',
    returnMainMenu: 'Ana Menüye Dön',
    nodeEditorTab: 'Düğüm Büyü Editörü',
    communityLibraryTab: 'Topluluk Kütüphanesi',
    customWorkshopTab: 'Özel Büyü Atölyesi',
    branchResearchTitle: 'Büyü Araştırması ve Dallı Evrim Ağacı',
    researchPointsLabel: 'Araştırma Puanı',
  },
} as const;

export type TranslationKey = keyof typeof TRANSLATIONS.en;

export function t(lang: LanguageCode | undefined, key: TranslationKey): string {
  const dict = lang === 'tr' ? TRANSLATIONS.tr : TRANSLATIONS.en;
  return dict[key] ?? TRANSLATIONS.en[key];
}
