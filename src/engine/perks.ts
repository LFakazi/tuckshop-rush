import type { GradePhase, PerkDefinition } from './types';

export const PERKS: PerkDefinition[] = [
  // Foundation-friendly concrete perks (also great in later grades)
  {
    id: 'extra_coins',
    nameKey: 'perk_extra_coins_name',
    descKey: 'perk_extra_coins_desc',
    icon: '🪙',
    rarity: 'Common',
    phases: ['foundation', 'intermediate'],
    accentBg: '#fef3c7',
    accentBorder: '#b45309',
  },
  {
    id: 'patient_queue',
    nameKey: 'perk_shaded_awning_name',
    descKey: 'perk_shaded_awning_desc',
    icon: '⛱️',
    rarity: 'Common',
    phases: ['foundation', 'intermediate', 'senior'],
    accentBg: '#d1fae5',
    accentBorder: '#047857',
  },
  {
    id: 'auto_calc',
    nameKey: 'perk_digital_scanner_name',
    descKey: 'perk_digital_scanner_desc',
    icon: '📟',
    rarity: 'Common',
    phases: ['foundation', 'intermediate'],
    accentBg: '#e0e7ff',
    accentBorder: '#4338ca',
  },
  {
    id: 'hot_oven',
    nameKey: 'perk_hot_oven_name',
    descKey: 'perk_hot_oven_desc',
    icon: '🍳',
    rarity: 'Common',
    phases: ['foundation', 'intermediate', 'senior'],
    accentBg: '#ffe4e6',
    accentBorder: '#be123c',
  },
  // Intermediate synergy perks
  {
    id: 'magnet_till',
    nameKey: 'perk_magnet_till_name',
    descKey: 'perk_magnet_till_desc',
    icon: '🧲',
    rarity: 'Rare',
    phases: ['intermediate', 'senior'],
    accentBg: '#e0f2fe',
    accentBorder: '#0369a1',
  },
  {
    id: 'golden_vip',
    nameKey: 'perk_vip_card_name',
    descKey: 'perk_vip_card_desc',
    icon: '⭐',
    rarity: 'Rare',
    phases: ['foundation', 'intermediate', 'senior'],
    accentBg: '#fef9c3',
    accentBorder: '#a16207',
  },
  {
    id: 'streak_igniter',
    nameKey: 'perk_fever_sign_name',
    descKey: 'perk_fever_sign_desc',
    icon: '🔥',
    rarity: 'Epic',
    phases: ['intermediate', 'senior'],
    accentBg: '#ffedd5',
    accentBorder: '#c2410c',
  },
  {
    id: 'turbo_bell',
    nameKey: 'perk_turbo_bell_name',
    descKey: 'perk_turbo_bell_desc',
    icon: '🔔',
    rarity: 'Common',
    phases: ['intermediate', 'senior'],
    accentBg: '#fef3c7',
    accentBorder: '#d97706',
  },
  {
    id: 'second_wind',
    nameKey: 'perk_extra_shift_name',
    descKey: 'perk_extra_shift_desc',
    icon: '⏱️',
    rarity: 'Rare',
    phases: ['foundation', 'intermediate', 'senior'],
    accentBg: '#ccfbf1',
    accentBorder: '#0f766e',
  },
  // Senior economy & risk perks
  {
    id: 'rent_cut',
    nameKey: 'perk_landlord_deal_name',
    descKey: 'perk_landlord_deal_desc',
    icon: '🤝',
    rarity: 'Epic',
    phases: ['intermediate', 'senior'],
    accentBg: '#f3e8ff',
    accentBorder: '#7e22ce',
  },
  {
    id: 'double_discount',
    nameKey: 'perk_double_discount_name',
    descKey: 'perk_double_discount_desc',
    icon: '🏷️',
    rarity: 'Epic',
    phases: ['senior'],
    accentBg: '#fce7f3',
    accentBorder: '#be185d',
  },
  {
    id: 'mental_master',
    nameKey: 'perk_mental_master_name',
    descKey: 'perk_mental_master_desc',
    icon: '🧠',
    rarity: 'Rare',
    phases: ['intermediate', 'senior'],
    accentBg: '#ecfccb',
    accentBorder: '#4d7c0f',
  },
];

export function pickDraftPerks(
  grade: GradePhase,
  ownedIds: string[],
  rand: () => number
): PerkDefinition[] {
  const phasePool = PERKS.filter(p => p.phases.includes(grade));
  const unowned = phasePool.filter(p => !ownedIds.includes(p.id));
  const source = unowned.length >= 3 ? unowned : phasePool;
  const copy = [...source];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, 3);
}
