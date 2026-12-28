import type { CampaignDayEvent } from './types';

const SCHOOL_WEEK: Array<Omit<CampaignDayEvent, 'dayNumber' | 'isEndless'>> = [
  {
    weekdayName: 'Monday',
    headline: 'Fresh Start Morning!',
    subheadline: 'The bell is ringing across the courtyard. Friendly learners are lining up for morning snacks.',
    twistBadge: '☀️ Calm Opening Shift • Extra Learners',
    weather: 'sunny',
    isBossDay: false,
    foodTipBonusCents: 0,
    drinkTipMultiplier: 1.0,
    preferredArchetype: 'primary_learner',
  },
  {
    weekdayName: 'Tuesday',
    headline: 'First Break Vetkoek Craze!',
    subheadline: 'Word got out about your crispy hot vetkoek and samoosas. Hungry queues ahead!',
    twistBadge: '🥟 Hot Snacks Bonus • +R2 per food item',
    weather: 'sunny',
    isBossDay: false,
    foodTipBonusCents: 200,
    drinkTipMultiplier: 1.0,
    preferFood: true,
  },
  {
    weekdayName: 'Wednesday',
    headline: 'Inter-House Sports Day!',
    subheadline: 'Track runners and cheering squads are thirsty! Mango Juice & Slushies fly off the counter.',
    twistBadge: '🏅 Sports Day • 1.3× Drink Tips',
    weather: 'sports',
    isBossDay: false,
    foodTipBonusCents: 0,
    drinkTipMultiplier: 1.3,
    preferDrinks: true,
  },
  {
    weekdayName: 'Thursday',
    headline: 'Highveld Afternoon Shower',
    subheadline: 'Cozy rain outside keeps the veranda snug. Gogos and parents are stocking up with family baskets!',
    twistBadge: '🌧️ Cozy Rain • More Gogo Bulk Orders',
    weather: 'rain',
    isBossDay: false,
    foodTipBonusCents: 100,
    drinkTipMultiplier: 1.0,
    preferredArchetype: 'gogo_parent',
  },
  {
    weekdayName: 'Friday',
    headline: 'Payday & Big Market Finale!',
    subheadline: 'The whole neighbourhood is celebrating! Big notes, Golden VIPs, and double the tuckshop spirit!',
    twistBadge: '🎉 Friday Boss Day • Double Golden VIPs!',
    weather: 'golden_market',
    isBossDay: true,
    foodTipBonusCents: 200,
    drinkTipMultiplier: 1.25,
    vipIntervalOverride: 3,
    preferredArchetype: 'rushed_commuter',
  },
];

export function getCampaignDayEvent(dayNumber: number): CampaignDayEvent {
  if (dayNumber <= 5) {
    const base = SCHOOL_WEEK[Math.max(0, dayNumber - 1)];
    return {
      ...base,
      dayNumber,
      isEndless: false,
    };
  }

  // Endless Mode (Day 6+) cycles lively school-week event modifiers!
  const cycleIdx = (dayNumber - 1) % SCHOOL_WEEK.length;
  const base = SCHOOL_WEEK[cycleIdx];
  return {
    ...base,
    dayNumber,
    weekdayName: `Endless Day ${dayNumber} (${base.weekdayName})`,
    isEndless: true,
    isBossDay: dayNumber % 5 === 0,
  };
}
