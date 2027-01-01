import type { RegionalThemeId } from '../types';

export type ArtAssetKey =
  | 'title_hero'
  | 'wood_counter'
  | RegionalThemeId;

const ASSET_URLS: Record<ArtAssetKey, string> = {
  title_hero: '/art/title_hero.jpg',
  wood_counter: '/art/wood_counter.jpg',
  highveld_jacaranda: '/art/bg_highveld.jpg',
  soweto_corner: '/art/bg_soweto.jpg',
  cape_bokaap: '/art/bg_bokaap.jpg',
  durban_beachfront: '/art/bg_durban.jpg',
};

const imageCache = new Map<ArtAssetKey, HTMLImageElement>();

function ensureImage(key: ArtAssetKey): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  const existing = imageCache.get(key);
  if (existing) return existing;

  const img = new Image();
  img.decoding = 'async';
  img.src = ASSET_URLS[key];
  imageCache.set(key, img);
  return img;
}

/**
 * Returns the decoded HTMLImageElement if ready to draw at 60fps,
 * otherwise starts loading asynchronously and returns null for procedural fallback.
 */
export function getArtImage(key: ArtAssetKey): HTMLImageElement | null {
  const img = ensureImage(key);
  if (!img || !img.complete || img.naturalWidth === 0) return null;
  return img;
}

export function getArtUrl(key: ArtAssetKey): string {
  return ASSET_URLS[key];
}

export function preloadCoreArt(activeTheme: RegionalThemeId) {
  ensureImage('title_hero');
  ensureImage('wood_counter');
  ensureImage(activeTheme);
}

/**
 * Draws an image covering the target rectangle (CSS object-fit: cover)
 * without stretching or distortion.
 */
export function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  anchorY = 0.5
) {
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  if (iw <= 0 || ih <= 0 || dw <= 0 || dh <= 0) return;

  const targetRatio = dw / dh;
  const imgRatio = iw / ih;
  let sx = 0;
  let sy = 0;
  let sw = iw;
  let sh = ih;

  if (imgRatio > targetRatio) {
    sw = ih * targetRatio;
    sx = (iw - sw) * 0.5;
  } else {
    sh = iw / targetRatio;
    sy = (ih - sh) * anchorY;
  }

  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}
