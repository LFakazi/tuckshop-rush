import type {
  AwningStyleId,
  CounterPetId,
  LearnerProfile,
  RegionalThemeId,
} from './types';

export interface CosmeticItem<T extends string> {
  id: T;
  name: string;
  tagline: string;
  priceCents: number;
  icon: string;
  swatchPrimary: string;
  swatchSecondary: string;
}

export const REGIONAL_THEMES: CosmeticItem<RegionalThemeId>[] = [
  {
    id: 'highveld_jacaranda',
    name: 'Highveld Jacaranda Yard',
    tagline: 'Purple jacaranda blooms, warm brick courtyard & soaring hadedas.',
    priceCents: 0,
    icon: '🌸',
    swatchPrimary: '#c084fc',
    swatchSecondary: '#fde68a',
  },
  {
    id: 'soweto_corner',
    name: 'Soweto Street Corner',
    tagline: 'Iconic Orlando cooling towers, vibrant street mural & golden sky.',
    priceCents: 15000, // R150
    icon: '🎨',
    swatchPrimary: '#ea580c',
    swatchSecondary: '#fbbf24',
  },
  {
    id: 'cape_bokaap',
    name: 'Bo-Kaap & Table Mountain',
    tagline: 'Table Mountain tablecloth cloud & jewel-toned Bo-Kaap homes.',
    priceCents: 25000, // R250
    icon: '⛰️',
    swatchPrimary: '#0ea5e9',
    swatchSecondary: '#ec4899',
  },
  {
    id: 'durban_beachfront',
    name: 'Durban Beachfront',
    tagline: 'Turquoise Indian Ocean waves, swaying palms & sunny umbrellas.',
    priceCents: 35000, // R350
    icon: '🌴',
    swatchPrimary: '#06b6d4',
    swatchSecondary: '#facc15',
  },
];

export const COUNTER_PETS: CosmeticItem<CounterPetId>[] = [
  {
    id: 'none',
    name: 'Clear Counter',
    tagline: 'Classic tidy wooden serving counter.',
    priceCents: 0,
    icon: '🪵',
    swatchPrimary: '#d97706',
    swatchSecondary: '#fef3c7',
  },
  {
    id: 'king_protea',
    name: 'Potted King Protea',
    tagline: 'South Africa’s national flower blooming right beside your till.',
    priceCents: 9000, // R90
    icon: '🌺',
    swatchPrimary: '#f43f5e',
    swatchSecondary: '#10b981',
  },
  {
    id: 'spaza_cat',
    name: 'Ginger Spaza Cat',
    tagline: 'Sleepy orange tabby curled on the counter — flicks tail on streaks!',
    priceCents: 12000, // R120
    icon: '🐱',
    swatchPrimary: '#f97316',
    swatchSecondary: '#fed7aa',
  },
  {
    id: 'awning_hadeda',
    name: 'Cheeky Awning Hadeda',
    tagline: 'Friendly rooftop neighbour keeping watch over your snack queue.',
    priceCents: 18000, // R180
    icon: '🐦',
    swatchPrimary: '#64748b',
    swatchSecondary: '#22c55e',
  },
];

export const AWNING_STYLES: CosmeticItem<AwningStyleId>[] = [
  {
    id: 'terracotta',
    name: 'Classic Terracotta',
    tagline: 'Warm terracotta & sunlit cream tuckshop stripes.',
    priceCents: 0,
    icon: '🧡',
    swatchPrimary: '#e85d2a',
    swatchSecondary: '#fff8ed',
  },
  {
    id: 'protea_gold',
    name: 'Protea Emerald & Gold',
    tagline: 'Proud green & gold championship stripes.',
    priceCents: 8000, // R80
    icon: '💚',
    swatchPrimary: '#047857',
    swatchSecondary: '#facc15',
  },
  {
    id: 'sunset_stripes',
    name: 'Highveld Sunset',
    tagline: 'Warm coral, marigold & twilight berry awning.',
    priceCents: 14000, // R140
    icon: '🌅',
    swatchPrimary: '#e11d48',
    swatchSecondary: '#fbbf24',
  },
  {
    id: 'ndebele_art',
    name: 'Ndebele Geometric Art',
    tagline: 'Bold South African geometric mural pattern with crisp ink trim.',
    priceCents: 20000, // R200
    icon: '🔷',
    swatchPrimary: '#2563eb',
    swatchSecondary: '#f59e0b',
  },
];

export interface StickerDefinition {
  id: string;
  title: string;
  desc: string;
  icon: string;
  color: string;
}

export const STICKERS: StickerDefinition[] = [
  {
    id: 'first_shutter',
    title: 'Grand Opening',
    desc: 'Pull up the shutter and complete your very first sale.',
    icon: '🏪',
    color: '#fef3c7',
  },
  {
    id: 'gogo_apprentice',
    title: "Gogo's Apprentice",
    desc: 'Complete Gogo Nomsa’s opening counter lesson.',
    icon: '🧺',
    color: '#d1fae5',
  },
  {
    id: 'bridging_master',
    title: 'Bridging-to-10 Star',
    desc: 'Finish 3 orders using the Guided Retry number line.',
    icon: '🧭',
    color: '#e0f2fe',
  },
  {
    id: 'streak_five',
    title: 'Highveld Fever 5×',
    desc: 'Reach a 5× exact-change streak in a single shift.',
    icon: '🔥',
    color: '#ffedd5',
  },
  {
    id: 'fewest_coins',
    title: 'Coin Ninja',
    desc: 'Give exact change using the fewest possible SA coins & notes 5 times.',
    icon: '🪙',
    color: '#fef9c3',
  },
  {
    id: 'mental_wizard',
    title: 'Mental Math Pro',
    desc: 'Serve an exact-change order with Sum Helper turned OFF.',
    icon: '🧠',
    color: '#ecfccb',
  },
  {
    id: 'day_three',
    title: 'Sports Day Hero',
    desc: 'Clear Wednesday Inter-House Sports Day (Day 3).',
    icon: '🏅',
    color: '#e0e7ff',
  },
  {
    id: 'week_champion',
    title: 'Week Champion',
    desc: 'Survive Friday’s Payday Market Boss Day (Day 5)!',
    icon: '🏆',
    color: '#fde68a',
  },
  {
    id: 'treasury_250',
    title: 'Savvy Saver',
    desc: 'Save R250+ in your Tuckshop Treasury.',
    icon: '💰',
    color: '#dcfce7',
  },
  {
    id: 'theme_collector',
    title: 'Mzansi Traveller',
    desc: 'Unlock a new South African Regional Shop Theme.',
    icon: '🗺️',
    color: '#fce7f3',
  },
  {
    id: 'pet_friend',
    title: 'Counter Companion',
    desc: 'Adopt a counter pet or plant for your tuckshop.',
    icon: '🐱',
    color: '#ffedd5',
  },
  {
    id: 'calm_champ',
    title: 'Calm Focus Star',
    desc: 'Clear a full shift with Calm Mode switched ON.',
    icon: '🌿',
    color: '#ccfbf1',
  },
];

export interface StickerEvalContext {
  profile: LearnerProfile;
  justServedOrder?: boolean;
  justCompletedTutorial?: boolean;
  justUsedMentalMode?: boolean;
  currentStreak?: number;
  dayJustCleared?: number;
  calmModeActive?: boolean;
}

export function evaluateNewStickers(ctx: StickerEvalContext): string[] {
  const owned = new Set(ctx.profile.unlockedStickers);
  const newlyUnlocked: string[] = [];

  const grant = (id: string, condition: boolean) => {
    if (condition && !owned.has(id)) {
      owned.add(id);
      newlyUnlocked.push(id);
    }
  };

  grant('first_shutter', Boolean(ctx.justServedOrder || ctx.profile.totalOrdersServed >= 1));
  grant('gogo_apprentice', Boolean(ctx.justCompletedTutorial || ctx.profile.tutorialCompleted));
  grant('bridging_master', ctx.profile.totalGuidedWins >= 3);
  grant('streak_five', (ctx.currentStreak || 0) >= 5);
  grant('fewest_coins', ctx.profile.totalFewestCoinWins >= 5);
  grant('mental_wizard', Boolean(ctx.justUsedMentalMode));
  grant('day_three', (ctx.dayJustCleared || 0) >= 3);
  grant('week_champion', (ctx.dayJustCleared || 0) >= 5 || ctx.profile.campaignWeeksCleared >= 1);
  grant('treasury_250', ctx.profile.treasuryCents >= 25000);
  grant('theme_collector', ctx.profile.unlockedThemes.length >= 2);
  grant('pet_friend', ctx.profile.unlockedPets.length >= 2);
  grant('calm_champ', Boolean(ctx.dayJustCleared && ctx.calmModeActive));

  return newlyUnlocked;
}
