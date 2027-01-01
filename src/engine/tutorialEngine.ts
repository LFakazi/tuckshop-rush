import { ITEMS } from './mathEngine';
import type { CustomerOrder, GradePhase, TuckshopItem } from './types';

export type TutorialStep =
  | 'meet_customer'
  | 'drag_item'
  | 'take_payment'
  | 'drag_change'
  | 'hand_over'
  | 'complete';

export type TutorialEvent =
  | { type: 'CTA_NEXT' }
  | { type: 'SNACK_PACKED'; isFullyPacked: boolean }
  | { type: 'CHANGE_UPDATED'; traySumCents: number; expectedChangeCents: number }
  | { type: 'ORDER_HANDED_OVER' };

export interface TutorialCoachMeta {
  step: TutorialStep;
  stepIndex: number;
  totalSteps: number;
  title: string;
  body: string;
  ctaLabel?: string;
  highlightTestId?: string;
  dragFromTestId?: string;
  dragToZone?: 'tray' | 'mat';
  requiredTab?: 'shelf' | 'till';
  showEquationBanner?: boolean;
}

/**
 * Counts how many of each snack ID are required by the current customer order.
 */
export function getRequiredItemCounts(order: CustomerOrder | null): Record<string, number> {
  const counts: Record<string, number> = {};
  if (!order) return counts;
  for (const line of order.lines) {
    counts[line.item.id] = (counts[line.item.id] || 0) + line.qty;
  }
  return counts;
}

/**
 * Counts how many of each snack ID the learner has already placed on the counter tray.
 */
export function getPackedItemCounts(packedItems: string[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const id of packedItems) {
    counts[id] = (counts[id] || 0) + 1;
  }
  return counts;
}

/**
 * Returns remaining snack counts still needed before the order is fully packed.
 */
export function getRemainingItemCounts(
  order: CustomerOrder | null,
  packedItems: string[]
): Record<string, number> {
  const req = getRequiredItemCounts(order);
  const packed = getPackedItemCounts(packedItems);
  const rem: Record<string, number> = {};
  for (const [id, qty] of Object.entries(req)) {
    const left = Math.max(0, qty - (packed[id] || 0));
    if (left > 0) rem[id] = left;
  }
  return rem;
}

export function getTotalOrderedCount(order: CustomerOrder | null): number {
  if (!order) return 0;
  return order.lines.reduce((sum, l) => sum + l.qty, 0);
}

/**
 * Validates whether the learner can place one more unit of `itemId` onto the counter tray.
 */
export function canPlaceItemOnTray(
  order: CustomerOrder | null,
  packedItems: string[],
  itemId: string
): { ok: boolean; reason?: 'not_ordered' | 'already_full' } {
  if (!order) return { ok: false, reason: 'not_ordered' };
  const req = getRequiredItemCounts(order);
  const needed = req[itemId] || 0;
  if (needed <= 0) return { ok: false, reason: 'not_ordered' };
  const have = packedItems.filter(id => id === itemId).length;
  if (have >= needed) return { ok: false, reason: 'already_full' };
  return { ok: true };
}

/**
 * Returns true when every ordered snack line has been placed on the counter serving tray.
 */
export function isOrderFullyPacked(order: CustomerOrder | null, packedItems: string[]): boolean {
  if (!order || order.lines.length === 0) return false;
  const req = getRequiredItemCounts(order);
  const packed = getPackedItemCounts(packedItems);
  for (const [id, qty] of Object.entries(req)) {
    if ((packed[id] || 0) < qty) return false;
  }
  return true;
}

/**
 * Returns the snack cubbies visible in the Tuckshop Display Shelf.
 * Foundation shows 6 extra-chunky cubbies (always guaranteeing every active ordered item is shown);
 * Intermediate and Senior show all 9 South African tuckshop favourites.
 */
export function getVisibleShelfItems(
  grade: GradePhase,
  order: CustomerOrder | null
): TuckshopItem[] {
  if (grade !== 'foundation') return ITEMS;
  const base = ITEMS.slice(0, 6);
  if (!order) return base;

  const result = [...base];
  for (const line of order.lines) {
    if (!result.some(i => i.id === line.item.id)) {
      // Swap out the last non-ordered cubby so the ordered snack is always reachable
      const swapIdx = [...result]
        .reverse()
        .findIndex(item => !order.lines.some(l => l.item.id === item.id));
      const actualIdx = swapIdx >= 0 ? result.length - 1 - swapIdx : result.length - 1;
      result[actualIdx] = line.item;
    }
  }
  return result;
}

/**
 * Pure 5-beat interactive tutorial state machine for Gogo Nomsa's guided counter lesson.
 */
export function advanceTutorialStep(
  current: TutorialStep,
  event: TutorialEvent
): TutorialStep {
  switch (current) {
    case 'meet_customer':
      if (event.type === 'CTA_NEXT') return 'drag_item';
      if (event.type === 'SNACK_PACKED' && event.isFullyPacked) return 'take_payment';
      return current;

    case 'drag_item':
      if (event.type === 'SNACK_PACKED' && event.isFullyPacked) return 'take_payment';
      return current;

    case 'take_payment':
      if (event.type === 'CTA_NEXT') return 'drag_change';
      if (
        event.type === 'CHANGE_UPDATED' &&
        event.traySumCents === event.expectedChangeCents
      ) {
        return 'hand_over';
      }
      return current;

    case 'drag_change':
      if (
        event.type === 'CHANGE_UPDATED' &&
        event.traySumCents === event.expectedChangeCents
      ) {
        return 'hand_over';
      }
      return current;

    case 'hand_over':
      if (event.type === 'ORDER_HANDED_OVER') return 'complete';
      if (
        event.type === 'CHANGE_UPDATED' &&
        event.traySumCents !== event.expectedChangeCents
      ) {
        return 'drag_change';
      }
      return current;

    case 'complete':
      return 'complete';
  }
}

export function getTutorialCoachMeta(
  step: TutorialStep,
  traySumCents: number
): TutorialCoachMeta {
  switch (step) {
    case 'meet_customer':
      return {
        step,
        stepIndex: 1,
        totalSteps: 4,
        title: 'Sawubona! Meet Gogo Nomsa',
        body: 'Gogo wants 1 warm Vetkoek (R6) and hands you a R10 note. Let’s serve her in 2 easy steps!',
        ctaLabel: 'Pack Her Order →',
        requiredTab: 'shelf',
      };

    case 'drag_item':
      return {
        step,
        stepIndex: 1,
        totalSteps: 4,
        title: 'Step 1: Serve From the Shelf',
        body: 'Drag the Vetkoek up onto the wooden counter tray (or tap it)!',
        highlightTestId: 'shelf-item-vetkoek',
        dragFromTestId: 'shelf-item-vetkoek',
        dragToZone: 'tray',
        requiredTab: 'shelf',
      };

    case 'take_payment':
      return {
        step,
        stepIndex: 2,
        totalSteps: 4,
        title: 'Lekker! Now Check the Change',
        body: 'Vetkoek costs R6 and Gogo pays R10. Count up: R6 + R4 = R10, so give R4 change!',
        ctaLabel: 'Open Cash Till →',
        requiredTab: 'till',
        showEquationBanner: true,
      };

    case 'drag_change': {
      const remaining = Math.max(0, 400 - traySumCents);
      const body =
        traySumCents === 0
          ? 'Drag two R2 coins from the till up onto the green counter mat (or tap R2 twice)!'
          : remaining === 200
            ? 'Awesome — that’s R2! Drag one more R2 coin onto the green mat to make R4!'
            : traySumCents > 400
              ? 'Oops, that’s over R4! Tap a coin on the mat or ⌫ Undo so it totals R4.'
              : 'Almost there! Add coins until your change mat totals R4.';
      return {
        step,
        stepIndex: 3,
        totalSteps: 4,
        title: 'Step 2: Move Coins to the Counter',
        body,
        highlightTestId: traySumCents > 400 ? 'btn-undo' : 'denom-200',
        dragFromTestId: traySumCents > 400 ? undefined : 'denom-200',
        dragToZone: traySumCents > 400 ? undefined : 'mat',
        requiredTab: 'till',
      };
    }

    case 'hand_over':
      return {
        step,
        stepIndex: 4,
        totalSteps: 4,
        title: 'Exact Change R4 Ready!',
        body: 'Tap Hand Over ✓ to pack Gogo’s kraft bag and give her change!',
        highlightTestId: 'btn-give',
        requiredTab: 'till',
      };

    case 'complete':
      return {
        step,
        stepIndex: 4,
        totalSteps: 4,
        title: 'Siyabonga, Shopkeeper!',
        body: 'You packed the snack and gave exact change like a pro! Ready to open your tuckshop for Day 1?',
        ctaLabel: 'Start Day 1 Shift! →',
      };
  }
}
