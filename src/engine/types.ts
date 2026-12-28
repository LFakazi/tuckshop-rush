export type GradePhase = 'foundation' | 'intermediate' | 'senior';
export type ShiftMode = 'cozy' | 'rush';
export type LanguageCode = 'en' | 'zu' | 'xh' | 'st' | 'af';
export type CustomerArchetypeId =
  | 'primary_learner'
  | 'rushed_commuter'
  | 'gogo_parent'
  | 'golden_vip';

export type ExpressionState = 'neutral' | 'waiting' | 'sweating' | 'delighted' | 'coaching';

export type MathSkillCategory =
  | 'change'
  | 'bridging_10'
  | 'multiplication'
  | 'percentages'
  | 'algebra'
  | 'cents';

export type RegionalThemeId =
  | 'highveld_jacaranda'
  | 'soweto_corner'
  | 'cape_bokaap'
  | 'durban_beachfront';

export type CounterPetId = 'none' | 'spaza_cat' | 'awning_hadeda' | 'king_protea';

export type AwningStyleId =
  | 'terracotta'
  | 'protea_gold'
  | 'ndebele_art'
  | 'sunset_stripes';

export type WeatherKind = 'sunny' | 'sports' | 'rain' | 'golden_market';

export interface EquippedCosmetics {
  theme: RegionalThemeId;
  pet: CounterPetId;
  awning: AwningStyleId;
}

export interface CampaignDayEvent {
  dayNumber: number;
  weekdayName: string; // Monday..Friday or Endless Day N
  headline: string;
  subheadline: string;
  twistBadge: string;
  weather: WeatherKind;
  isBossDay: boolean;
  isEndless: boolean;
  foodTipBonusCents: number;
  drinkTipMultiplier: number;
  vipIntervalOverride?: number;
  preferredArchetype?: CustomerArchetypeId;
  preferFood?: boolean;
  preferDrinks?: boolean;
}

export interface TuckshopItem {
  id: string;
  name: string;
  basePriceCents: number;
  food: boolean;
  accent: string;
}

export interface OrderLine {
  item: TuckshopItem;
  qty: number;
  unitPriceCents: number;
}

export interface AlgebraPrompt {
  equation: string; // e.g. "2x + R10 = R40"
  step1: string;    // e.g. "2x = R30"
  solution: string; // e.g. "x = R15"
  unknownValueCents: number;
  itemName: string;
}

export interface BridgingStep {
  fromCents: number;
  toCents: number;
  jumpCents: number;
  kind: 'cents' | 'to_five' | 'to_ten' | 'to_fifty' | 'to_note';
}

export interface PuppetAppearance {
  name: string;
  archetype: CustomerArchetypeId;
  skinColor: string;
  skinShadow: string;
  hairColor: string;
  hairStyle:
    | 'afro_puffs'
    | 'braids'
    | 'fade'
    | 'curly_crop'
    | 'beanie'
    | 'doek'
    | 'school_cap'
    | 'silver_bun';
  outfitPrimary: string;
  outfitSecondary: string;
  outfitStyle: 'uniform_tie' | 'uniform_jersey' | 'blazer' | 'cardigan' | 'vip_jacket';
  propColor: string;
  hasGlasses: boolean;
}

export interface CustomerOrder {
  id: string;
  orderNumber: number;
  archetype: CustomerArchetypeId;
  puppet: PuppetAppearance;
  lines: OrderLine[];
  rawTotalCents: number;
  discountPct: number;
  finalTotalCents: number;
  paidCents: number;
  expectedChangeCents: number;
  isVip: boolean;
  isTutorial?: boolean;
  isDoubleDiscount?: boolean;
  algebra?: AlgebraPrompt;
  category: MathSkillCategory;
  patienceDrainMultiplier: number;
  tipMultiplier: number;
  profitMultiplier: number;
  bridgingSteps: BridgingStep[];
}

export interface PerkDefinition {
  id: string;
  nameKey: string;
  descKey: string;
  icon: string;
  rarity: 'Common' | 'Rare' | 'Epic';
  phases: GradePhase[];
  accentBg: string;
  accentBorder: string;
}

export interface SkillCounter {
  attempts: number;
  firstTryCorrect: number;
  guidedCompletions: number;
}

export type SkillStatsMap = Record<MathSkillCategory, SkillCounter>;

export interface LearnerSettings {
  nickname: string;
  grade: GradePhase;
  mode: ShiftMode;
  calmMode: boolean;
  muted: boolean;
  musicEnabled: boolean;
  showSumHelper: boolean;
  readAloud: boolean;
  language: LanguageCode;
  rushHourModifier: boolean;
  classCode: string;
}

export interface RunSummaryRecord {
  id: string;
  learnerId: string;
  nickname: string;
  classCode?: string;
  createdAt: string;
  isDailyChallenge: boolean;
  dailyDate?: string;
  grade: GradePhase;
  mode: ShiftMode;
  daysCleared: number;
  totalProfitCents: number;
  bestStreak: number;
  firstTryAccuracyPct: number;
  guidedCompletions: number;
  ordersCompleted: number;
  perks: string[];
  skills: SkillStatsMap;
  synced?: boolean;
}

export interface LearnerProfile {
  learnerId: string;
  settings: LearnerSettings;
  treasuryCents: number;
  unlockedThemes: RegionalThemeId[];
  unlockedPets: CounterPetId[];
  unlockedAwnings: AwningStyleId[];
  equipped: EquippedCosmetics;
  unlockedStickers: string[];
  tutorialCompleted: boolean;
  campaignWeeksCleared: number;
  totalGuidedWins: number;
  totalFewestCoinWins: number;
  bestDayByGrade: Record<GradePhase, number>;
  bestBankCentsByGrade: Record<GradePhase, number>;
  totalOrdersServed: number;
  skills: SkillStatsMap;
  updatedAt: string;
}

export const EMPTY_SKILL_STATS = (): SkillStatsMap => ({
  change: { attempts: 0, firstTryCorrect: 0, guidedCompletions: 0 },
  bridging_10: { attempts: 0, firstTryCorrect: 0, guidedCompletions: 0 },
  multiplication: { attempts: 0, firstTryCorrect: 0, guidedCompletions: 0 },
  percentages: { attempts: 0, firstTryCorrect: 0, guidedCompletions: 0 },
  algebra: { attempts: 0, firstTryCorrect: 0, guidedCompletions: 0 },
  cents: { attempts: 0, firstTryCorrect: 0, guidedCompletions: 0 },
});
