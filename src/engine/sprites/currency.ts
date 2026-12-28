import { formatRand } from '../mathEngine';
import type { SpriteAtlasCache } from './spriteCache';

const NOTE_PALETTE: Record<
  number,
  { base: string; shade: string; light: string; border: string; ink: string; animal: string }
> = {
  1000: {
    base: '#4ade80',
    shade: '#16a34a',
    light: '#dcfce7',
    border: '#14532d',
    ink: '#052e16',
    animal: 'RHINO',
  },
  2000: {
    base: '#fb923c',
    shade: '#ea580c',
    light: '#ffedd5',
    border: '#9a3412',
    ink: '#431407',
    animal: 'ELE',
  },
  5000: {
    base: '#fb7185',
    shade: '#e11d48',
    light: '#ffe4e6',
    border: '#9f1239',
    ink: '#4c0519',
    animal: 'LION',
  },
  10000: {
    base: '#60a5fa',
    shade: '#2563eb',
    light: '#dbeafe',
    border: '#1e3a8a',
    ink: '#172554',
    animal: 'BUFF',
  },
  20000: {
    base: '#fbbf24',
    shade: '#d97706',
    light: '#fef9c3',
    border: '#78350f',
    ink: '#451a03',
    animal: 'LEOP',
  },
};

/**
 * Colorblind-safe cel-shaded South African coin sprite centered at (0, 0).
 */
export function drawCelCoin(
  ctx: CanvasRenderingContext2D,
  denomCents: number,
  radius: number
) {
  ctx.save();
  // Ground shadow
  ctx.fillStyle = 'rgba(30, 27, 24, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, radius * 0.85, radius * 0.9, radius * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();

  const isR5 = denomCents === 500;
  const is50c = denomCents === 50;
  const isR2 = denomCents === 200;

  // Outer metallic bevel ring
  const rimGrad = ctx.createLinearGradient(-radius, -radius, radius, radius);
  if (isR5) {
    rimGrad.addColorStop(0, '#f8fafc');
    rimGrad.addColorStop(0.5, '#cbd5e1');
    rimGrad.addColorStop(1, '#64748b');
  } else if (is50c) {
    rimGrad.addColorStop(0, '#fde68a');
    rimGrad.addColorStop(0.5, '#d97706');
    rimGrad.addColorStop(1, '#78350f');
  } else {
    rimGrad.addColorStop(0, '#f8fafc');
    rimGrad.addColorStop(0.5, '#cbd5e1');
    rimGrad.addColorStop(1, '#64748b');
  }

  ctx.fillStyle = rimGrad;
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Milled coin edge notches
  ctx.strokeStyle = 'rgba(30, 27, 24, 0.36)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (radius - 2.2), Math.sin(a) * (radius - 2.2));
    ctx.lineTo(Math.cos(a) * (radius - 0.5), Math.sin(a) * (radius - 0.5));
    ctx.stroke();
  }

  // Inner recessed medallion
  const innerR = isR5 ? radius * 0.68 : radius * 0.78;
  const faceGrad = ctx.createRadialGradient(
    -innerR * 0.32,
    -innerR * 0.32,
    innerR * 0.1,
    0,
    0,
    innerR
  );
  if (isR5) {
    faceGrad.addColorStop(0, '#fef08a');
    faceGrad.addColorStop(0.7, '#eab308');
    faceGrad.addColorStop(1, '#a16207');
  } else if (is50c) {
    faceGrad.addColorStop(0, '#fef3c7');
    faceGrad.addColorStop(1, '#b45309');
  } else {
    faceGrad.addColorStop(0, '#ffffff');
    faceGrad.addColorStop(1, isR2 ? '#94a3b8' : '#cbd5e1');
  }

  ctx.fillStyle = faceGrad;
  ctx.strokeStyle = isR2 ? '#1e293b' : 'rgba(30, 27, 24, 0.45)';
  ctx.lineWidth = isR2 ? 1.5 : 1;
  ctx.beginPath();
  ctx.arc(0, 0, innerR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Top specular gleam arc
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.52, Math.PI * 1.15, Math.PI * 1.65);
  ctx.stroke();

  // Numeral
  ctx.fillStyle = is50c || isR5 ? '#3a1d06' : '#0f172a';
  ctx.font = `800 ${Math.max(7, Math.round(radius * 0.74))}px Fredoka, Inter, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(formatRand(denomCents), 0, 0.5);

  ctx.restore();
}

function drawSingleNote(
  ctx: CanvasRenderingContext2D,
  denomCents: number,
  w: number,
  h: number
) {
  const pal = NOTE_PALETTE[denomCents] || NOTE_PALETTE[1000];
  const hw = w / 2;
  const hh = h / 2;

  // Soft shadow
  ctx.fillStyle = 'rgba(30, 27, 24, 0.22)';
  ctx.beginPath();
  ctx.roundRect(-hw + 1, -hh + 2.5, w, h, 3.5);
  ctx.fill();

  // Base gradient body
  const grad = ctx.createLinearGradient(-hw, -hh, hw, hh);
  grad.addColorStop(0, pal.light);
  grad.addColorStop(0.55, pal.base);
  grad.addColorStop(1, pal.shade);

  ctx.fillStyle = grad;
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-hw, -hh, w, h, 3.5);
  ctx.fill();
  ctx.stroke();

  // Inner guilloché border
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 0.9;
  ctx.setLineDash([2.5, 1.8]);
  ctx.beginPath();
  ctx.roundRect(-hw + 2.5, -hh + 2.5, w - 5, h - 5, 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Holographic foil security band
  ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.beginPath();
  ctx.moveTo(hw * 0.22, -hh + 1.5);
  ctx.lineTo(hw * 0.44, -hh + 1.5);
  ctx.lineTo(hw * 0.26, hh - 1.5);
  ctx.lineTo(hw * 0.04, hh - 1.5);
  ctx.closePath();
  ctx.fill();

  // Pale watermark oval
  ctx.fillStyle = 'rgba(255, 255, 255, 0.46)';
  ctx.beginPath();
  ctx.ellipse(-hw * 0.42, 0, h * 0.24, h * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();

  // Denomination numeral
  ctx.fillStyle = pal.ink;
  ctx.font = `800 ${Math.max(7.5, Math.round(h * 0.54))}px Fredoka, Inter, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(formatRand(denomCents), hw * 0.14, 0.5);
}

/**
 * Colorblind-safe cel-shaded South African banknote sprite centered at (0, 0).
 * Supports R30 composite fan (R20 + R10) for Foundation payments.
 */
export function drawCelBanknote(
  ctx: CanvasRenderingContext2D,
  denomCents: number,
  width = 36,
  height = 19
) {
  ctx.save();
  if (denomCents === 3000) {
    ctx.save();
    ctx.translate(-3, -2);
    ctx.rotate(-0.14);
    drawSingleNote(ctx, 2000, width * 0.92, height * 0.92);
    ctx.restore();
    ctx.save();
    ctx.translate(3, 2);
    ctx.rotate(0.08);
    drawSingleNote(ctx, 1000, width * 0.92, height * 0.92);
    ctx.restore();
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.4;
    ctx.font = '800 9px Fredoka, Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeText('R30', 0, 0.5);
    ctx.fillText('R30', 0, 0.5);
  } else {
    drawSingleNote(ctx, denomCents, width, height);
  }
  ctx.restore();
}

export function blitCelCoin(
  ctx: CanvasRenderingContext2D,
  cache: SpriteAtlasCache,
  denomCents: number,
  radius: number,
  dpr: number
) {
  const box = Math.ceil((radius + 4) * 2);
  cache.blit(ctx, `coin:${denomCents}`, box, box, dpr, offCtx => {
    drawCelCoin(offCtx, denomCents, radius);
  });
}

export function blitCelBanknote(
  ctx: CanvasRenderingContext2D,
  cache: SpriteAtlasCache,
  denomCents: number,
  width: number,
  height: number,
  dpr: number
) {
  cache.blit(ctx, `note:${denomCents}`, width + 10, height + 10, dpr, offCtx => {
    drawCelBanknote(offCtx, denomCents, width, height);
  });
}
