import { ARCHETYPES, createPuppetAppearance, pickArchetype } from './archetypes';
import type {
  AlgebraPrompt,
  BridgingStep,
  CampaignDayEvent,
  CustomerOrder,
  GradePhase,
  MathSkillCategory,
  OrderLine,
  ShiftMode,
  TuckshopItem,
} from './types';

export const ITEMS: TuckshopItem[] = [
  { id: 'vetkoek', name: 'Vetkoek', basePriceCents: 600, food: true, accent: '#d97706' },
  { id: 'chips', name: 'Simba Chips', basePriceCents: 800, food: true, accent: '#ef4444' },
  { id: 'juice', name: 'Mango Juice', basePriceCents: 700, food: false, accent: '#f59e0b' },
  { id: 'samoosa', name: 'Samoosa', basePriceCents: 500, food: true, accent: '#ca8a04' },
  { id: 'pie', name: 'Cheese Pie', basePriceCents: 1200, food: true, accent: '#b45309' },
  { id: 'fizz', name: 'Fizz Pop', basePriceCents: 300, food: false, accent: '#ec4899' },
  { id: 'slush', name: 'Slushie', basePriceCents: 900, food: false, accent: '#06b6d4' },
  { id: 'gatsby', name: 'Mini Gatsby', basePriceCents: 1500, food: true, accent: '#16a34a' },
  { id: 'biltong', name: 'Biltong Stix', basePriceCents: 1400, food: true, accent: '#991b1b' },
];

export const ALL_DENOMS_CENTS = [50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000] as const;

export function getVisibleDenominations(grade: GradePhase, day: number): number[] {
  if (grade === 'foundation') {
    return day >= 3 ? [100, 200, 500, 1000, 2000] : [100, 200, 500, 1000];
  }
  if (grade === 'intermediate') {
    return day >= 3
      ? [50, 100, 200, 500, 1000, 2000, 5000, 10000]
      : [100, 200, 500, 1000, 2000, 5000, 10000];
  }
  // Senior: full tray up to R200 including 50c
  return [50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000];
}

export function formatRand(cents: number): string {
  const neg = cents < 0;
  const abs = Math.abs(Math.round(cents));
  if (abs === 0) return 'R0';
  if (abs < 100) return `${neg ? '-' : ''}${abs}c`;
  const rands = Math.floor(abs / 100);
  const rem = abs % 100;
  if (rem === 0) return `${neg ? '-' : ''}R${rands}`;
  return `${neg ? '-' : ''}R${rands}.${String(rem).padStart(2, '0')}`;
}

export function createSeededRng(seedInput: string | number): () => number {
  let h = 2166136261 >>> 0;
  const str = String(seedInput);
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function minCoinsNeeded(amountCents: number, availableDenoms: number[]): number {
  if (amountCents <= 0) return 0;
  const sorted = [...availableDenoms].sort((a, b) => b - a);
  let rem = amountCents;
  let count = 0;
  for (const d of sorted) {
    if (d <= 0) continue;
    const take = Math.floor(rem / d);
    count += take;
    rem -= take * d;
  }
  return count;
}

export function computeBridgingSteps(totalCents: number, paidCents: number): BridgingStep[] {
  const steps: BridgingStep[] = [];
  if (paidCents <= totalCents) return steps;

  let cur = totalCents;

  // Step 1: Bridge 50c to whole Rand
  if (cur % 100 !== 0) {
    const nextRand = Math.ceil(cur / 100) * 100;
    if (nextRand <= paidCents) {
      steps.push({
        fromCents: cur,
        toCents: nextRand,
        jumpCents: nextRand - cur,
        kind: 'cents',
      });
      cur = nextRand;
    }
  }

  // Step 2: Bridge to next R10 (or R5 if paid is R10 and cur < 500)
  if (cur < paidCents) {
    const nextTen = Math.ceil(cur / 1000) * 1000;
    if (cur % 1000 !== 0 && nextTen < paidCents) {
      steps.push({
        fromCents: cur,
        toCents: nextTen,
        jumpCents: nextTen - cur,
        kind: 'to_ten',
      });
      cur = nextTen;
    }
  }

  // Step 3: If jumping over R50 or R100, add clean landmark hop
  if (cur < paidCents && cur < 5000 && paidCents > 5000) {
    steps.push({
      fromCents: cur,
      toCents: 5000,
      jumpCents: 5000 - cur,
      kind: 'to_fifty',
    });
    cur = 5000;
  } else if (cur < paidCents && cur < 10000 && paidCents === 20000) {
    steps.push({
      fromCents: cur,
      toCents: 10000,
      jumpCents: 10000 - cur,
      kind: 'to_fifty',
    });
    cur = 10000;
  }

  // Final Step: Land on paidCents
  if (cur < paidCents) {
    steps.push({
      fromCents: cur,
      toCents: paidCents,
      jumpCents: paidCents - cur,
      kind: 'to_note',
    });
  }

  return steps;
}

export function calcDayRentCents(
  grade: GradePhase,
  day: number,
  perks: string[],
  rushHourModifier = false
): number {
  const baseByGrade: Record<GradePhase, number> = {
    foundation: 5500 + (day - 1) * 3000,
    intermediate: 7500 + (day - 1) * 4500,
    senior: 9500 + (day - 1) * 5500,
  };
  let rent = baseByGrade[grade];
  if (rushHourModifier && grade === 'senior') {
    rent = Math.round((rent * 1.45) / 100) * 100;
  }
  if (perks.includes('rent_cut')) {
    const cutFactor = grade === 'senior' ? 0.8 : 0.85;
    rent = Math.round((rent * cutFactor) / 100) * 100;
  }
  return rent;
}

export function getShiftDurationSeconds(
  grade: GradePhase,
  mode: ShiftMode,
  perks: string[]
): number {
  if (mode === 'cozy') return 0; // Untimed Daylight Sun Arc
  const base = grade === 'senior' ? 55 : 60;
  return base + (perks.includes('second_wind') ? 12 : 0);
}

export function getComboMultiplier(streak: number, perks: string[]): number {
  const cap = perks.includes('streak_igniter') ? 6 : 5;
  const step = perks.includes('streak_igniter') ? 1 : 2;
  return Math.min(cap, 1 + Math.floor(streak / step));
}

export interface GenerateOrderOptions {
  grade: GradePhase;
  day: number;
  orderNumber: number;
  perks: string[];
  campaignEvent?: CampaignDayEvent;
  rand?: () => number;
  excludeName?: string;
}

/**
 * 10-second interactive opening order with Gogo Nomsa:
 * 1× Vetkoek (R6), pays R10 -> change R4 (two R2 coins).
 */
export function createGogoTutorialOrder(): CustomerOrder {
  const vetkoek = ITEMS[0];
  return {
    id: 'ord_gogo_tutorial',
    orderNumber: 0,
    archetype: 'gogo_parent',
    puppet: {
      name: 'Gogo Nomsa',
      archetype: 'gogo_parent',
      skinColor: '#6f4028',
      skinShadow: '#542d1a',
      hairColor: '#9ca3af',
      hairStyle: 'doek',
      outfitPrimary: '#be123c',
      outfitSecondary: '#fde047',
      outfitStyle: 'cardigan',
      propColor: '#d97706',
      hasGlasses: true,
    },
    lines: [{ item: vetkoek, qty: 1, unitPriceCents: 600 }],
    rawTotalCents: 600,
    discountPct: 0,
    finalTotalCents: 600,
    paidCents: 1000,
    expectedChangeCents: 400,
    isVip: false,
    isTutorial: true,
    category: 'change',
    patienceDrainMultiplier: 0,
    tipMultiplier: 1.5,
    profitMultiplier: 1.0,
    bridgingSteps: computeBridgingSteps(600, 1000),
  };
}

export function generateCustomerOrder(opts: GenerateOrderOptions): CustomerOrder {
  const { grade, day, orderNumber, perks, campaignEvent, excludeName } = opts;
  const rand = opts.rand ?? Math.random;
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];

  const baseVipInterval = campaignEvent?.vipIntervalOverride ?? 5;
  const vipInterval = perks.includes('golden_vip') ? Math.min(3, baseVipInterval) : baseVipInterval;
  const isVip = orderNumber > 0 && orderNumber % vipInterval === 0;
  let archetype = pickArchetype(grade, orderNumber, isVip, rand);
  if (!isVip && campaignEvent?.preferredArchetype && rand() < 0.42) {
    archetype = campaignEvent.preferredArchetype;
  }
  const spec = ARCHETYPES[archetype];
  const puppet = createPuppetAppearance(archetype, rand, excludeName);

  const pickItem = (source: TuckshopItem[]): TuckshopItem => {
    if (campaignEvent?.preferFood && rand() < 0.65) {
      const foods = source.filter(i => i.food);
      if (foods.length) return pick(foods);
    }
    if (campaignEvent?.preferDrinks && rand() < 0.65) {
      const drinks = source.filter(i => !i.food);
      if (drinks.length) return pick(drinks);
    }
    return pick(source);
  };

  let lines: OrderLine[] = [];
  let discountPct = 0;
  let isDoubleDiscount = false;
  let rawTotalCents = 0;
  let finalTotalCents = 0;
  let paidCents = 2000;
  let category: MathSkillCategory = 'change';
  let algebra: AlgebraPrompt | undefined;

  if (grade === 'foundation') {
    const pool = ITEMS.filter(i => i.basePriceCents <= 1200);
    const maxTotal = day >= 3 ? 2500 : 1900;
    const item1 = pickItem(pool);

    if (archetype === 'gogo_parent' && day >= 2) {
      const affordable = pool.filter(i => i.basePriceCents <= 700);
      const bulk = pick(affordable);
      const qty = bulk.basePriceCents <= 500 ? 3 : 2;
      lines.push({ item: bulk, qty, unitPriceCents: bulk.basePriceCents });
    } else if (day === 1 && rand() < 0.55) {
      lines.push({ item: item1, qty: 1, unitPriceCents: item1.basePriceCents });
    } else {
      const candidates = pool.filter(
        i => i.id !== item1.id && i.basePriceCents + item1.basePriceCents <= maxTotal
      );
      if (candidates.length > 0) {
        const item2 = pick(candidates);
        lines.push(
          { item: item1, qty: 1, unitPriceCents: item1.basePriceCents },
          { item: item2, qty: 1, unitPriceCents: item2.basePriceCents }
        );
      } else {
        const qty = item1.basePriceCents * 2 <= maxTotal ? 2 : 1;
        lines.push({ item: item1, qty, unitPriceCents: item1.basePriceCents });
      }
    }

    rawTotalCents = lines.reduce((s, l) => s + l.unitPriceCents * l.qty, 0);
    finalTotalCents = rawTotalCents;

    if (finalTotalCents <= 1000) {
      paidCents = archetype === 'rushed_commuter' ? 2000 : 1000;
      if (paidCents === finalTotalCents && rand() < 0.7) paidCents = 2000;
    } else if (finalTotalCents <= 2000) {
      paidCents = 2000;
      if (paidCents === finalTotalCents && day >= 3) paidCents = 3000;
    } else {
      paidCents = 3000;
    }
    // Keep Foundation change strictly constructible from R1, R2, R5, R10 (and R20 on Day 3+)
    if (day < 3 && paidCents - finalTotalCents > 1900) {
      paidCents = 2000;
    }

    const bridgesTen =
      finalTotalCents < paidCents &&
      Math.ceil(finalTotalCents / 1000) * 1000 < paidCents;
    category = bridgesTen ? 'bridging_10' : 'change';
  } else if (grade === 'intermediate') {
    const allowCents = day >= 3 && rand() < 0.38;
    const item1 = pick(ITEMS);
    const qty1 =
      archetype === 'gogo_parent'
        ? 3 + Math.floor(rand() * 2) // 3 or 4
        : 2 + Math.floor(rand() * Math.min(3, 1 + day)); // 2..4
    const unit1 = allowCents ? item1.basePriceCents + 50 : item1.basePriceCents;
    lines.push({ item: item1, qty: qty1, unitPriceCents: unit1 });

    if (archetype === 'gogo_parent' || rand() < 0.6) {
      const item2 = pick(ITEMS.filter(i => i.id !== item1.id));
      const qty2 = rand() < 0.4 ? 2 : 1;
      lines.push({ item: item2, qty: qty2, unitPriceCents: item2.basePriceCents });
    }

    rawTotalCents = lines.reduce((s, l) => s + l.unitPriceCents * l.qty, 0);
    finalTotalCents = rawTotalCents;

    if (finalTotalCents <= 2000) {
      paidCents = archetype === 'rushed_commuter' ? 5000 : 2000;
      if (paidCents === finalTotalCents) paidCents = 5000;
    } else if (finalTotalCents <= 5000) {
      paidCents = archetype === 'rushed_commuter' && rand() < 0.45 ? 10000 : 5000;
      if (paidCents === finalTotalCents) paidCents = 10000;
    } else {
      paidCents = 10000;
    }
    category = finalTotalCents % 100 !== 0 ? 'cents' : 'multiplication';
  } else {
    // Senior (Gr 7-9): % OFF, Algebra Bundles, and Bulk Cents
    const roll = rand();
    const forceDiscount = perks.includes('double_discount') && roll < 0.72;

    if (!forceDiscount && roll < 0.26) {
      // Algebra bundle: a*x + b = total => customer buys 1 pack (x) and pays with note
      const coef = pick([2, 3, 4]);
      const xRands = pick([8, 12, 14, 15, 16, 18, 22, 24, 25]);
      const extraRands = pick([5, 6, 8, 10, 12, 15]);
      const rhsRands = coef * xRands + extraRands;
      const item1 = pick(ITEMS);
      const xCents = xRands * 100;

      lines = [{ item: item1, qty: 1, unitPriceCents: xCents }];
      rawTotalCents = xCents;
      finalTotalCents = xCents;
      paidCents = xCents <= 2000 ? 5000 : 10000;
      category = 'algebra';
      algebra = {
        equation: `${coef}x + R${extraRands} = R${rhsRands}`,
        step1: `${coef}x = R${coef * xRands}`,
        solution: `x = R${xRands}`,
        unknownValueCents: xCents,
        itemName: `${item1.name} Pack`,
      };
    } else if (forceDiscount || roll < 0.72) {
      // Clean 10%, 20%, or 25% discount
      discountPct = pick([10, 20, 25]);
      isDoubleDiscount = perks.includes('double_discount');
      const divisorRands = discountPct === 25 ? 4 : discountPct === 20 ? 5 : 10;

      const item1 = pick(ITEMS);
      const qty1 = 2 + Math.floor(rand() * 3); // 2..4
      let sumRands = (item1.basePriceCents / 100) * qty1;
      lines.push({ item: item1, qty: qty1, unitPriceCents: item1.basePriceCents });

      const rem = sumRands % divisorRands;
      if (rem !== 0) {
        const needed = divisorRands - rem;
        const match = ITEMS.find(
          i => i.id !== item1.id && (i.basePriceCents / 100) % divisorRands === needed
        );
        if (match) {
          lines.push({ item: match, qty: 1, unitPriceCents: match.basePriceCents });
          sumRands += match.basePriceCents / 100;
        } else {
          lines[0].qty = divisorRands;
          sumRands = (item1.basePriceCents / 100) * divisorRands;
        }
      }

      rawTotalCents = Math.round(sumRands * 100);
      finalTotalCents = Math.round(rawTotalCents * (1 - discountPct / 100));
      paidCents =
        finalTotalCents < 5000
          ? archetype === 'rushed_commuter'
            ? 10000
            : 5000
          : finalTotalCents < 10000
            ? 10000
            : 20000;
      category = 'percentages';
    } else {
      // Multi-item bulk with optional 50c
      const useCents = rand() < 0.45;
      const item1 = pick(ITEMS);
      const item2 = pick(ITEMS.filter(i => i.id !== item1.id));
      const qty1 = 2 + Math.floor(rand() * 4);
      const qty2 = 1 + Math.floor(rand() * 3);
      const unit1 = useCents ? item1.basePriceCents + 50 : item1.basePriceCents;
      lines.push(
        { item: item1, qty: qty1, unitPriceCents: unit1 },
        { item: item2, qty: qty2, unitPriceCents: item2.basePriceCents }
      );
      rawTotalCents = lines.reduce((s, l) => s + l.unitPriceCents * l.qty, 0);
      finalTotalCents = rawTotalCents;
      paidCents =
        finalTotalCents < 5000
          ? 5000
          : finalTotalCents < 10000
            ? 10000
            : 20000;
      category = finalTotalCents % 100 !== 0 ? 'cents' : 'multiplication';
    }
  }

  // Guarantee paidCents >= finalTotalCents and paidCents is valid for available till
  if (paidCents < finalTotalCents) {
    paidCents = Math.ceil(finalTotalCents / 1000) * 1000;
  }

  const expectedChangeCents = paidCents - finalTotalCents;
  const bridgingSteps = computeBridgingSteps(finalTotalCents, paidCents);

  return {
    id: `ord_${orderNumber}_${Math.floor(rand() * 1e6)}`,
    orderNumber,
    archetype,
    puppet,
    lines,
    rawTotalCents,
    discountPct,
    finalTotalCents,
    paidCents,
    expectedChangeCents,
    isVip,
    isDoubleDiscount,
    algebra,
    category,
    patienceDrainMultiplier: spec.patienceDrainMultiplier,
    tipMultiplier: spec.tipMultiplier,
    profitMultiplier: spec.profitMultiplier,
    bridgingSteps,
  };
}
