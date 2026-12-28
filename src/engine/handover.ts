export const NORMAL_HANDOVER_MS = 850;
export const CALM_HANDOVER_MS = 240;

export function getHandoverDurationMs(calmMode: boolean): number {
  return calmMode ? CALM_HANDOVER_MS : NORMAL_HANDOVER_MS;
}

export interface HandoverProgress {
  elapsedMs: number;
  durationMs: number;
  overallT: number;
  done: boolean;
  bagOpenT: number;
  noteToTillT: number;
  changeToHandT: number;
  drawerCloseT: number;
  bagCrimpT: number;
  itemPackT: (index: number, count: number) => number;
}

function clamp01(v: number): number {
  if (v <= 0) return 0;
  if (v >= 1) return 1;
  return v;
}

function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

function rangeT(overallT: number, start: number, end: number): number {
  if (end <= start) return overallT >= end ? 1 : 0;
  return easeOutCubic((overallT - start) / (end - start));
}

/**
 * Pure timing coordinator for the choreographed auto-pack & handover sequence:
 * 1. Kraft bag pops open (0.00 - 0.18)
 * 2. Items hop sequentially into bag (0.10 - 0.56)
 * 3. Paid banknote sweeps into open register drawer (0.06 - 0.46)
 * 4. Change arcs from felt mat into customer's reaching palm (0.26 - 0.68)
 * 5. Register drawer snaps shut (0.52 - 0.74)
 * 6. Paper bag crimps closed for customer walk-off (0.68 - 0.92)
 */
export function computeHandoverProgress(
  elapsedMs: number,
  calmMode: boolean
): HandoverProgress {
  const durationMs = getHandoverDurationMs(calmMode);
  const clampedElapsed = Math.max(0, elapsedMs);
  const overallT = clamp01(clampedElapsed / durationMs);

  const itemPackT = (index: number, count: number): number => {
    const safeCount = Math.max(1, count);
    const windowStart = 0.1;
    const windowEnd = 0.56;
    const windowSpan = windowEnd - windowStart;
    if (safeCount === 1) {
      return rangeT(overallT, windowStart, windowStart + windowSpan * 0.7);
    }
    const slotDuration = Math.max(0.14, windowSpan * 0.48);
    const stagger = (windowSpan - slotDuration) / (safeCount - 1);
    const s = windowStart + index * stagger;
    return rangeT(overallT, s, s + slotDuration);
  };

  return {
    elapsedMs: clampedElapsed,
    durationMs,
    overallT,
    done: overallT >= 1,
    bagOpenT: rangeT(overallT, 0.0, 0.18),
    noteToTillT: rangeT(overallT, 0.06, 0.46),
    changeToHandT: rangeT(overallT, 0.26, 0.68),
    drawerCloseT: rangeT(overallT, 0.52, 0.74),
    bagCrimpT: rangeT(overallT, 0.68, 0.92),
    itemPackT,
  };
}
