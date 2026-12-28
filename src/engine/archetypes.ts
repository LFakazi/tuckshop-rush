import type {
  CustomerArchetypeId,
  GradePhase,
  PuppetAppearance,
} from './types';

export interface ArchetypeSpec {
  id: CustomerArchetypeId;
  patienceDrainMultiplier: number;
  tipMultiplier: number;
  profitMultiplier: number;
  preferredMinNoteCents: number;
}

export const ARCHETYPES: Record<CustomerArchetypeId, ArchetypeSpec> = {
  primary_learner: {
    id: 'primary_learner',
    patienceDrainMultiplier: 0.75,
    tipMultiplier: 1.0,
    profitMultiplier: 1.0,
    preferredMinNoteCents: 1000,
  },
  rushed_commuter: {
    id: 'rushed_commuter',
    patienceDrainMultiplier: 1.35,
    tipMultiplier: 1.5,
    profitMultiplier: 1.05,
    preferredMinNoteCents: 5000,
  },
  gogo_parent: {
    id: 'gogo_parent',
    patienceDrainMultiplier: 0.6,
    tipMultiplier: 1.15,
    profitMultiplier: 1.2,
    preferredMinNoteCents: 2000,
  },
  golden_vip: {
    id: 'golden_vip',
    patienceDrainMultiplier: 1.0,
    tipMultiplier: 2.0,
    profitMultiplier: 2.0,
    preferredMinNoteCents: 5000,
  },
};

const SKIN_TONES = [
  { fill: '#5b341f', shadow: '#442414' },
  { fill: '#6f4028', shadow: '#542d1a' },
  { fill: '#8a5233', shadow: '#6b3c22' },
  { fill: '#aa7250', shadow: '#875537' },
  { fill: '#d29e79', shadow: '#b17c57' },
  { fill: '#ecc1a1', shadow: '#cfa07d' },
];

const HAIR_COLORS = ['#18181b', '#27201c', '#4a2e1b', '#6b4423', '#9ca3af'];

const LEARNER_NAMES = [
  'Thabo', 'Lerato', 'Sipho', 'Amina', 'Liam', 'Zanele',
  'Naledi', 'Kabelo', 'Khanyi', 'Mpho', 'Annelize', 'Bongani',
];

const COMMUTER_NAMES = [
  'Sis\' Thandi', 'Bra Vusi', 'Mr. Patel', 'Ms. Mokoena',
  'Pieter', 'Fatima', 'Sibusiso', 'Nadine',
];

const GOGO_NAMES = [
  'Gogo Nomsa', 'Ouma Elsa', 'Gogo Dlamini', 'Mama Joyce',
  'Aunty Fatima', 'Gogo Khumalo', 'Tannie Marie', 'Baba Nkosi',
];

const VIP_NAMES = [
  'DJ Mzansi', 'Coach Mandla', 'Principal Zulu', 'Star Skater Neo',
  'Captain Zane', 'Chef Boitumelo',
];

const UNIFORM_PALETTES = [
  { primary: '#1d4ed8', secondary: '#fbbf24' }, // Royal blue & gold school jersey
  { primary: '#047857', secondary: '#fef08a' }, // Bottle green & yellow
  { primary: '#7f1d1d', secondary: '#e5e7eb' }, // Maroon & grey
  { primary: '#1e3a8a', secondary: '#f97316' }, // Navy & orange
  { primary: '#0f766e', secondary: '#fde68a' }, // Teal & cream
];

const COMMUTER_PALETTES = [
  { primary: '#334155', secondary: '#38bdf8' },
  { primary: '#4c1d95', secondary: '#f59e0b' },
  { primary: '#1e293b', secondary: '#ef4444' },
  { primary: '#0f766e', secondary: '#e2e8f0' },
];

const GOGO_PALETTES = [
  { primary: '#be123c', secondary: '#fde047' },
  { primary: '#c2410c', secondary: '#fed7aa' },
  { primary: '#15803d', secondary: '#fef08a' },
  { primary: '#6d28d9', secondary: '#fbcfe8' },
];

const PROP_COLORS = ['#ef4444', '#2563eb', '#16a34a', '#ea580c', '#9333ea', '#0891b2'];

export function pickArchetype(
  grade: GradePhase,
  orderNumber: number,
  isVip: boolean,
  rand: () => number
): CustomerArchetypeId {
  if (isVip) return 'golden_vip';
  const r = rand();
  if (grade === 'foundation') {
    if (r < 0.58) return 'primary_learner';
    if (r < 0.86) return 'gogo_parent';
    return 'rushed_commuter';
  }
  if (grade === 'intermediate') {
    if (r < 0.34) return 'primary_learner';
    if (r < 0.68) return 'gogo_parent';
    return 'rushed_commuter';
  }
  // Senior: more commuters and bulk orders
  if (orderNumber === 1) return 'primary_learner';
  if (r < 0.25) return 'primary_learner';
  if (r < 0.58) return 'gogo_parent';
  return 'rushed_commuter';
}

export function createPuppetAppearance(
  archetype: CustomerArchetypeId,
  rand: () => number,
  excludeName?: string
): PuppetAppearance {
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];
  const pickName = (names: string[]): string => {
    if (!excludeName) return pick(names);
    const filtered = names.filter(n => n !== excludeName);
    return pick(filtered.length > 0 ? filtered : names);
  };
  const skin = pick(SKIN_TONES);

  if (archetype === 'primary_learner') {
    const pal = pick(UNIFORM_PALETTES);
    return {
      name: pickName(LEARNER_NAMES),
      archetype,
      skinColor: skin.fill,
      skinShadow: skin.shadow,
      hairColor: pick(HAIR_COLORS.slice(0, 4)),
      hairStyle: pick(['afro_puffs', 'braids', 'fade', 'curly_crop', 'school_cap']),
      outfitPrimary: pal.primary,
      outfitSecondary: pal.secondary,
      outfitStyle: rand() < 0.5 ? 'uniform_jersey' : 'uniform_tie',
      propColor: pick(PROP_COLORS),
      hasGlasses: rand() < 0.2,
    };
  }

  if (archetype === 'rushed_commuter') {
    const pal = pick(COMMUTER_PALETTES);
    return {
      name: pickName(COMMUTER_NAMES),
      archetype,
      skinColor: skin.fill,
      skinShadow: skin.shadow,
      hairColor: pick(HAIR_COLORS.slice(0, 4)),
      hairStyle: pick(['fade', 'braids', 'curly_crop', 'beanie']),
      outfitPrimary: pal.primary,
      outfitSecondary: pal.secondary,
      outfitStyle: 'blazer',
      propColor: '#78350f',
      hasGlasses: rand() < 0.35,
    };
  }

  if (archetype === 'gogo_parent') {
    const pal = pick(GOGO_PALETTES);
    return {
      name: pickName(GOGO_NAMES),
      archetype,
      skinColor: skin.fill,
      skinShadow: skin.shadow,
      hairColor: rand() < 0.55 ? '#9ca3af' : pick(HAIR_COLORS.slice(0, 3)),
      hairStyle: pick(['doek', 'silver_bun', 'braids']),
      outfitPrimary: pal.primary,
      outfitSecondary: pal.secondary,
      outfitStyle: 'cardigan',
      propColor: '#d97706',
      hasGlasses: rand() < 0.45,
    };
  }

  // Golden VIP
  return {
    name: pickName(VIP_NAMES),
    archetype: 'golden_vip',
    skinColor: skin.fill,
    skinShadow: skin.shadow,
    hairColor: pick(HAIR_COLORS.slice(0, 4)),
    hairStyle: pick(['fade', 'afro_puffs', 'braids', 'beanie']),
    outfitPrimary: '#ca8a04',
    outfitSecondary: '#fef08a',
    outfitStyle: 'vip_jacket',
    propColor: '#facc15',
    hasGlasses: true,
  };
}
