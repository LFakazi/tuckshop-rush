/**
 * Offscreen DPR-aware sprite cache so multi-layer cel-shaded vector sprites
 * render at crisp native resolution with sub-millisecond blit cost on mobile.
 */
export class SpriteAtlasCache {
  private entries = new Map<string, HTMLCanvasElement>();
  private lastDpr = 1;
  private readonly maxEntries: number;

  constructor(maxEntries = 128) {
    this.maxEntries = maxEntries;
  }

  public clear() {
    this.entries.clear();
  }

  /**
   * Draws a cached sprite centered at (0, 0) in the caller's current transform.
   */
  public blit(
    ctx: CanvasRenderingContext2D,
    key: string,
    logicalW: number,
    logicalH: number,
    dpr: number,
    drawFn: (offCtx: CanvasRenderingContext2D, w: number, h: number) => void
  ) {
    const safeDpr = Math.max(1, Math.min(2, dpr));
    if (safeDpr !== this.lastDpr) {
      this.entries.clear();
      this.lastDpr = safeDpr;
    }

    const cacheKey = `${key}|${Math.round(logicalW)}x${Math.round(logicalH)}`;
    let surface = this.entries.get(cacheKey);

    if (!surface && typeof document !== 'undefined') {
      const off = document.createElement('canvas');
      off.width = Math.max(1, Math.ceil(logicalW * safeDpr));
      off.height = Math.max(1, Math.ceil(logicalH * safeDpr));
      const offCtx = off.getContext('2d');
      if (!offCtx) {
        ctx.save();
        drawFn(ctx, logicalW, logicalH);
        ctx.restore();
        return;
      }
      offCtx.setTransform(safeDpr, 0, 0, safeDpr, 0, 0);
      offCtx.translate(logicalW / 2, logicalH / 2);
      drawFn(offCtx, logicalW, logicalH);

      if (this.entries.size >= this.maxEntries) {
        const oldestKey = this.entries.keys().next().value;
        if (oldestKey) this.entries.delete(oldestKey);
      }
      this.entries.set(cacheKey, off);
      surface = off;
    }

    if (surface) {
      ctx.drawImage(surface, -logicalW / 2, -logicalH / 2, logicalW, logicalH);
    } else {
      ctx.save();
      drawFn(ctx, logicalW, logicalH);
      ctx.restore();
    }
  }
}
