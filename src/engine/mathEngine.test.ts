import { describe, expect, it } from 'vitest';
import {
  computeBridgingSteps,
  createSeededRng,
  formatRand,
  generateCustomerOrder,
  getVisibleDenominations,
  minCoinsNeeded,
} from './mathEngine';
import type { GradePhase } from './types';

function canMakeExactChange(amountCents: number, denoms: number[]): boolean {
  if (amountCents === 0) return true;
  if (amountCents < 0) return false;
  const sorted = [...denoms].sort((a, b) => b - a);
  let rem = amountCents;
  for (const d of sorted) {
    rem %= d;
  }
  return rem === 0;
}

describe('Tuckshop Rush v2 Integer-Cents Math Engine', () => {
  it('formats Rand and cents cleanly without floating-point artifacts', () => {
    expect(formatRand(0)).toBe('R0');
    expect(formatRand(50)).toBe('50c');
    expect(formatRand(600)).toBe('R6');
    expect(formatRand(1450)).toBe('R14.50');
    expect(formatRand(20000)).toBe('R200');
  });

  it('computes clean bridging-to-10 jumps for whole Rands and 50c orders', () => {
    const steps1 = computeBridgingSteps(3700, 5000);
    expect(steps1.map(s => s.jumpCents)).toEqual([300, 1000]);
    expect(steps1.reduce((a, b) => a + b.jumpCents, 0)).toBe(1300);

    const steps2 = computeBridgingSteps(1450, 2000);
    expect(steps2.map(s => s.jumpCents)).toEqual([50, 500]);
    expect(steps2.reduce((a, b) => a + b.jumpCents, 0)).toBe(550);

    const steps3 = computeBridgingSteps(3200, 10000);
    expect(steps3.reduce((a, b) => a + b.jumpCents, 0)).toBe(6800);
  });

  it('generates 1,000+ valid, constructible orders across all 3 CAPS phases and days', () => {
    const phases: GradePhase[] = ['foundation', 'intermediate', 'senior'];
    for (const grade of phases) {
      const rand = createSeededRng(`test-${grade}-2026`);
      for (let day = 1; day <= 4; day++) {
        const denoms = getVisibleDenominations(grade, day);
        for (let n = 1; n <= 120; n++) {
          const order = generateCustomerOrder({
            grade,
            day,
            orderNumber: n,
            perks: n % 10 === 0 ? ['golden_vip', 'double_discount'] : [],
            rand,
          });

          expect(order.finalTotalCents).toBeGreaterThan(0);
          expect(order.paidCents).toBeGreaterThanOrEqual(order.finalTotalCents);
          expect(order.expectedChangeCents).toBe(order.paidCents - order.finalTotalCents);
          expect(Number.isInteger(order.expectedChangeCents)).toBe(true);
          expect(canMakeExactChange(order.expectedChangeCents, denoms)).toBe(true);

          // Bridging steps sum must always equal expectedChangeCents
          const jumpSum = order.bridgingSteps.reduce((s, step) => s + step.jumpCents, 0);
          expect(jumpSum).toBe(order.expectedChangeCents);

          // Minimum coins check works cleanly
          expect(minCoinsNeeded(order.expectedChangeCents, denoms)).toBeGreaterThanOrEqual(0);
        }
      }
    }
  });

  it('produces deterministic Daily Challenge sequences for the same seed', () => {
    const r1 = createSeededRng('daily-2026-12-26-intermediate');
    const r2 = createSeededRng('daily-2026-12-26-intermediate');
    const o1 = generateCustomerOrder({ grade: 'intermediate', day: 1, orderNumber: 1, perks: [], rand: r1 });
    const o2 = generateCustomerOrder({ grade: 'intermediate', day: 1, orderNumber: 1, perks: [], rand: r2 });
    expect(o1.finalTotalCents).toBe(o2.finalTotalCents);
    expect(o1.paidCents).toBe(o2.paidCents);
    expect(o1.puppet.name).toBe(o2.puppet.name);
  });

  it('provides 5 distinct Mon-Fri campaign days, Endless Day 6+, and Gogo Nomsa tutorial order', async () => {
    const { getCampaignDayEvent } = await import('./campaign');
    const { createGogoTutorialOrder } = await import('./mathEngine');
    const { evaluateNewStickers } = await import('./cosmetics');
    const { createDefaultProfile } = await import('../storage/offlineDb');

    expect(getCampaignDayEvent(1).weekdayName).toBe('Monday');
    expect(getCampaignDayEvent(3).weather).toBe('sports');
    expect(getCampaignDayEvent(4).weather).toBe('rain');
    expect(getCampaignDayEvent(5).isBossDay).toBe(true);
    expect(getCampaignDayEvent(6).isEndless).toBe(true);

    const tut = createGogoTutorialOrder();
    expect(tut.puppet.name).toBe('Gogo Nomsa');
    expect(tut.finalTotalCents).toBe(600);
    expect(tut.paidCents).toBe(1000);
    expect(tut.expectedChangeCents).toBe(400);

    const prof = createDefaultProfile();
    prof.treasuryCents = 26000;
    const earned = evaluateNewStickers({ profile: prof, justServedOrder: true, dayJustCleared: 5 });
    expect(earned).toContain('first_shutter');
    expect(earned).toContain('week_champion');
    expect(earned).toContain('treasury_250');
  });

  it('computes choreographed handover phases monotonically in normal and calm modes', async () => {
    const {
      CALM_HANDOVER_MS,
      NORMAL_HANDOVER_MS,
      computeHandoverProgress,
    } = await import('./handover');

    const start = computeHandoverProgress(0, false);
    expect(start.done).toBe(false);
    expect(start.bagOpenT).toBe(0);
    expect(start.noteToTillT).toBe(0);
    expect(start.changeToHandT).toBe(0);
    expect(start.drawerCloseT).toBe(0);
    expect(start.bagCrimpT).toBe(0);
    expect(start.itemPackT(0, 3)).toBe(0);

    const midPack = computeHandoverProgress(250, false);
    expect(midPack.done).toBe(false);
    expect(midPack.bagOpenT).toBe(1);
    expect(midPack.itemPackT(0, 3)).toBeGreaterThan(midPack.itemPackT(2, 3));
    expect(midPack.noteToTillT).toBeGreaterThan(0);

    const snap = computeHandoverProgress(600, false);
    expect(snap.done).toBe(false);
    expect(snap.changeToHandT).toBeGreaterThan(0.9);
    expect(snap.drawerCloseT).toBeGreaterThan(0.5);

    const end = computeHandoverProgress(NORMAL_HANDOVER_MS, false);
    expect(end.done).toBe(true);
    expect(end.bagCrimpT).toBe(1);
    expect(end.drawerCloseT).toBe(1);
    expect(end.itemPackT(2, 3)).toBe(1);

    const calmMid = computeHandoverProgress(CALM_HANDOVER_MS / 2, true);
    expect(calmMid.durationMs).toBe(CALM_HANDOVER_MS);
    expect(calmMid.done).toBe(false);
    expect(calmMid.bagOpenT).toBe(1);

    const calmEnd = computeHandoverProgress(CALM_HANDOVER_MS, true);
    expect(calmEnd.done).toBe(true);
  });

  it('prevents adjacent customers from sharing the same name when excludeName is provided', () => {
    const rand = createSeededRng('dedupe-names-100');
    let prevName = 'Gogo Nomsa';
    for (let i = 1; i <= 100; i++) {
      const ord = generateCustomerOrder({
        grade: i % 3 === 0 ? 'senior' : i % 2 === 0 ? 'intermediate' : 'foundation',
        day: 1 + (i % 5),
        orderNumber: i,
        perks: [],
        rand,
        excludeName: prevName,
      });
      expect(ord.puppet.name).not.toBe(prevName);
      prevName = ord.puppet.name;
    }
  });
});
