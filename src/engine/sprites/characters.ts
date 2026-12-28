import type { ExpressionState, PuppetAppearance } from '../types';
import { drawCelBanknote } from './currency';
import { drawPaperBag } from './props';

export type ArmPose = 'offering_note' | 'waiting' | 'receiving_change' | 'holding_bag';

export interface DrawPuppetOptions {
  puppet: PuppetAppearance;
  cx: number;
  baseY: number;
  scale: number;
  expr: ExpressionState;
  armPose: ArmPose;
  isVip: boolean;
  calm: boolean;
  elapsed: number;
  paidCents?: number;
  showHandedNote?: boolean;
}

function hashNameOffset(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i++) {
    h = (h * 31 + name.charCodeAt(i)) % 3400;
  }
  return h / 1000;
}

function drawStarPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerR: number,
  innerR: number
) {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
}

/**
 * Articulated cel-shaded South African layered character puppet with
 * breathing, natural eye-blink, rim lighting, and poseable arms/hands.
 */
export function drawArticulatedPuppet(
  ctx: CanvasRenderingContext2D,
  opts: DrawPuppetOptions
) {
  const {
    puppet: p,
    cx,
    baseY,
    scale,
    expr,
    armPose,
    isVip,
    calm,
    elapsed,
    paidCents = 1000,
    showHandedNote = false,
  } = opts;

  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(scale, scale);

  const breathY = calm ? 0 : Math.sin(elapsed * 2.6 + hashNameOffset(p.name)) * 1.4;
  const breathScale = calm ? 1 : 1 + Math.sin(elapsed * 2.6 + hashNameOffset(p.name)) * 0.015;

  // Golden VIP halo + orbiting sparkles
  if (isVip) {
    ctx.fillStyle = 'rgba(250, 204, 21, 0.34)';
    ctx.beginPath();
    ctx.arc(0, -54, 50, 0, Math.PI * 2);
    ctx.fill();
    if (!calm) {
      for (let i = 0; i < 4; i++) {
        const a = elapsed * 1.45 + (i * Math.PI) / 2;
        ctx.fillStyle = '#facc15';
        drawStarPath(ctx, Math.cos(a) * 44, -54 + Math.sin(a) * 40, 4, 7.2, 2.6);
        ctx.fill();
      }
    }
  }

  // Primary Learner oversized backpack (behind torso)
  if (p.archetype === 'primary_learner') {
    ctx.fillStyle = p.propColor;
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-36, -54 + breathY * 0.5, 72, 48, 16);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.roundRect(14, -50 + breathY * 0.5, 19, 40, 10);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.roundRect(-31, -48 + breathY * 0.5, 11, 22, 5);
    ctx.fill();
  }

  // Cel-shaded torso with subtle breathing
  ctx.save();
  ctx.translate(0, 4);
  ctx.scale(breathScale, 1 + (breathScale - 1) * 0.8);
  ctx.translate(0, -4);

  ctx.fillStyle = p.outfitPrimary;
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-27, -48, 54, 52, 16);
  ctx.fill();

  // Cel-shadow on right side of torso
  ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
  ctx.beginPath();
  ctx.roundRect(10, -47, 17, 50, [0, 16, 16, 0]);
  ctx.fill();

  // Top-left rim highlight along shoulder
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-22, -32);
  ctx.quadraticCurveTo(-22, -45, -8, -45);
  ctx.stroke();

  // Re-stroke torso outline crisp
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-27, -48, 54, 52, 16);
  ctx.stroke();

  // Outfit collar & details
  if (p.outfitStyle === 'uniform_tie') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-11, -48);
    ctx.lineTo(0, -34);
    ctx.lineTo(11, -48);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = p.outfitSecondary;
    ctx.beginPath();
    ctx.moveTo(-3, -42);
    ctx.lineTo(3, -42);
    ctx.lineTo(5, -20);
    ctx.lineTo(0, -14);
    ctx.lineTo(-5, -20);
    ctx.closePath();
    ctx.fill();
  } else if (p.outfitStyle === 'uniform_jersey') {
    ctx.strokeStyle = p.outfitSecondary;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-12, -47);
    ctx.lineTo(0, -33);
    ctx.lineTo(12, -47);
    ctx.stroke();
  } else if (p.outfitStyle === 'blazer') {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(-9, -48);
    ctx.lineTo(0, -24);
    ctx.lineTo(9, -48);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = p.outfitSecondary;
    ctx.fillRect(10, -34, 8, 4);
  } else if (p.outfitStyle === 'cardigan') {
    ctx.fillStyle = p.outfitSecondary;
    ctx.fillRect(-5, -46, 10, 44);
    ctx.fillStyle = '#1e1b18';
    for (let b = 0; b < 3; b++) {
      ctx.beginPath();
      ctx.arc(0, -36 + b * 12, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (p.outfitStyle === 'vip_jacket') {
    ctx.fillStyle = '#1e1b18';
    ctx.beginPath();
    ctx.moveTo(-10, -48);
    ctx.lineTo(0, -22);
    ctx.lineTo(10, -48);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    drawStarPath(ctx, 13, -31, 5, 6, 2.8);
    ctx.fill();
  }

  // Backpack shoulder straps
  if (p.archetype === 'primary_learner') {
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-19, -47);
    ctx.lineTo(-17, -14);
    ctx.moveTo(19, -47);
    ctx.lineTo(17, -14);
    ctx.stroke();
    ctx.strokeStyle = p.propColor;
    ctx.lineWidth = 2.6;
    ctx.stroke();
  }
  ctx.restore();

  // Neck + curved chin cast shadow
  ctx.fillStyle = p.skinShadow;
  ctx.fillRect(-6.5, -55 + breathY * 0.5, 13, 11);

  // Head + ears with cel shading
  const headY = -72 + breathY;
  ctx.fillStyle = p.skinColor;
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 2.5;

  // Ears
  ctx.beginPath();
  ctx.arc(-22, headY + 2, 5.5, 0, Math.PI * 2);
  ctx.arc(22, headY + 2, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = p.skinShadow;
  ctx.beginPath();
  ctx.arc(-22, headY + 2.5, 2.5, 0, Math.PI * 2);
  ctx.arc(22, headY + 2.5, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Head base
  ctx.fillStyle = p.skinColor;
  ctx.beginPath();
  ctx.arc(0, headY, 23, 0, Math.PI * 2);
  ctx.fill();

  // Soft cel cheek shadow on lower right of head
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, headY, 22, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = p.skinShadow;
  ctx.globalAlpha = 0.28;
  ctx.beginPath();
  ctx.arc(10, headY + 11, 21, 0, Math.PI * 2);
  ctx.fill();
  // Warm top-left rim light
  ctx.fillStyle = '#fffbeb';
  ctx.globalAlpha = 0.22;
  ctx.beginPath();
  ctx.arc(-11, headY - 12, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Re-stroke head crisp
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, headY, 23, 0, Math.PI * 2);
  ctx.stroke();

  // Hair / headwear
  drawHairStyle(ctx, p, headY);

  // Blink timing (deterministic per customer name)
  const blinkPhase = (elapsed + hashNameOffset(p.name)) % 3.6;
  const isBlinking =
    !calm && expr !== 'delighted' && expr !== 'sweating' && blinkPhase > 3.45;

  drawFaceExpression(ctx, headY, expr, isVip, p.hasGlasses, isBlinking, calm, elapsed);

  // Archetype left-side props (briefcase / woven market basket)
  if (p.archetype === 'rushed_commuter') {
    ctx.fillStyle = '#78350f';
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(24, -22, 26, 20, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(34, -14, 6, 4);
    // Watch wrist
    ctx.fillStyle = p.skinColor;
    ctx.beginPath();
    ctx.roundRect(-34, -30, 13, 8, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(-28, -26, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (p.archetype === 'gogo_parent') {
    ctx.fillStyle = '#d97706';
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-48, -22, 34, 22, 6);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-44, -14);
    ctx.lineTo(-18, -14);
    ctx.moveTo(-37, -21);
    ctx.lineTo(-37, -2);
    ctx.moveTo(-27, -21);
    ctx.lineTo(-27, -2);
    ctx.stroke();
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(-31, -22, 11, Math.PI, Math.PI * 2);
    ctx.stroke();
  }

  // Articulated Arms & Hands driven by ArmPose
  drawArticulatedArms(ctx, p, armPose, paidCents, showHandedNote, breathY);

  ctx.restore();
}

function drawArticulatedArms(
  ctx: CanvasRenderingContext2D,
  p: PuppetAppearance,
  armPose: ArmPose,
  paidCents: number,
  showHandedNote: boolean,
  breathY: number
) {
  if (armPose === 'offering_note') {
    // Sleeve reaching right across counter
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = 11.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(20, -34 + breathY * 0.5);
    ctx.quadraticCurveTo(30, -28, 36, -18);
    ctx.stroke();

    ctx.strokeStyle = p.outfitPrimary;
    ctx.lineWidth = 7;
    ctx.stroke();

    // Handed cel-shaded banknote pinched cleanly in hand
    if (showHandedNote) {
      ctx.save();
      ctx.translate(42, -16);
      ctx.rotate(-0.12);
      drawCelBanknote(ctx, paidCents, 36, 18);
      ctx.restore();
    }

    // Pinching hand palm
    ctx.fillStyle = p.skinColor;
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(36, -17, 5.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (armPose === 'receiving_change') {
    // Outstretched front arm with open upturned palm to catch arcing change
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = 11.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(20, -32 + breathY * 0.5);
    ctx.quadraticCurveTo(28, -22, 34, -15);
    ctx.stroke();

    ctx.strokeStyle = p.outfitPrimary;
    ctx.lineWidth = 7;
    ctx.stroke();

    // Open upturned palm
    ctx.fillStyle = p.skinColor;
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(36, -14, 7.5, 4.4, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (armPose === 'holding_bag') {
    // Draw crimped brown kraft bag cradled against customer's front
    drawPaperBag(ctx, 18, -12, {
      scale: 0.78,
      openProgress: 0,
      squash: 0,
      crimpedClosed: true,
    });

    // Both forearms cradling the bag
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = 10.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-16, -32);
    ctx.quadraticCurveTo(-8, -18, 8, -18);
    ctx.moveTo(22, -32);
    ctx.quadraticCurveTo(30, -24, 24, -18);
    ctx.stroke();

    ctx.strokeStyle = p.outfitPrimary;
    ctx.lineWidth = 6.2;
    ctx.stroke();

    ctx.fillStyle = p.skinColor;
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(10, -18, 4.8, 0, Math.PI * 2);
    ctx.arc(24, -18, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return;
  }

  // 'waiting' idle pose
  ctx.fillStyle = p.skinColor;
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(24, -18 + breathY * 0.4, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawHairStyle(ctx: CanvasRenderingContext2D, p: PuppetAppearance, headY: number) {
  ctx.fillStyle = p.hairColor;
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 2.2;
  const hy = headY + 72; // shift relative to original -72 baseline

  if (p.hairStyle === 'afro_puffs') {
    ctx.beginPath();
    ctx.arc(-20, -90 + hy, 11, 0, Math.PI * 2);
    ctx.arc(20, -90 + hy, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -76 + hy, 22, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.outfitSecondary;
    ctx.fillRect(-16, -85 + hy, 6, 4);
    ctx.fillRect(10, -85 + hy, 6, 4);
  } else if (p.hairStyle === 'braids') {
    ctx.beginPath();
    ctx.arc(0, -76 + hy, 22.5, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();
    for (const side of [-1, 1]) {
      for (let b = 0; b < 3; b++) {
        ctx.beginPath();
        ctx.arc(side * 22, -62 + b * 7 + hy, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = p.outfitSecondary;
      ctx.beginPath();
      ctx.arc(side * 22, -44 + hy, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.hairColor;
    }
  } else if (p.hairStyle === 'fade') {
    ctx.beginPath();
    ctx.roundRect(-19, -97 + hy, 38, 16, 6);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-14, -93 + hy);
    ctx.lineTo(10, -93 + hy);
    ctx.stroke();
  } else if (p.hairStyle === 'curly_crop') {
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.arc(i * 8, -91 + Math.abs(i) * 2 + hy, 8.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (p.hairStyle === 'beanie') {
    ctx.fillStyle = p.outfitSecondary;
    ctx.beginPath();
    ctx.arc(0, -80 + hy, 23, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = p.outfitPrimary;
    ctx.beginPath();
    ctx.roundRect(-23, -84 + hy, 46, 8, 4);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -104 + hy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (p.hairStyle === 'doek') {
    ctx.fillStyle = p.outfitPrimary;
    ctx.beginPath();
    ctx.arc(0, -81 + hy, 24, Math.PI * 0.96, Math.PI * 2.04);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = p.outfitSecondary;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -79 + hy, 21, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
    ctx.fillStyle = p.outfitPrimary;
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -103 + hy, 9, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (p.hairStyle === 'school_cap') {
    ctx.fillStyle = p.outfitPrimary;
    ctx.beginPath();
    ctx.arc(0, -80 + hy, 22, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = p.outfitSecondary;
    ctx.beginPath();
    ctx.ellipse(10, -80 + hy, 20, 4.5, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (p.hairStyle === 'silver_bun') {
    ctx.beginPath();
    ctx.arc(0, -100 + hy, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -77 + hy, 22, Math.PI, Math.PI * 2);
    ctx.fill();
  }
}

function drawFaceExpression(
  ctx: CanvasRenderingContext2D,
  headY: number,
  expr: ExpressionState,
  isVip: boolean,
  hasGlasses: boolean,
  isBlinking: boolean,
  calm: boolean,
  elapsed: number
) {
  const dy = headY + 72;
  ctx.strokeStyle = '#1e1b18';
  ctx.fillStyle = '#1e1b18';
  ctx.lineWidth = 2.2;

  if (isVip) {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(-18, -79 + dy, 16, 10, 3);
    ctx.roundRect(2, -79 + dy, 16, 10, 3);
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-2, -75 + dy);
    ctx.lineTo(2, -75 + dy);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-14, -77 + dy);
    ctx.lineTo(-10, -72 + dy);
    ctx.moveTo(6, -77 + dy);
    ctx.lineTo(10, -72 + dy);
    ctx.stroke();
  } else if (expr === 'delighted') {
    ctx.beginPath();
    ctx.arc(-8, -73 + dy, 4.5, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(8, -73 + dy, 4.5, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.fillStyle = 'rgba(244, 63, 94, 0.36)';
    ctx.beginPath();
    ctx.arc(-14, -67 + dy, 4, 0, Math.PI * 2);
    ctx.arc(14, -67 + dy, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (isBlinking) {
    ctx.beginPath();
    ctx.moveTo(-12, -74 + dy);
    ctx.lineTo(-4, -74 + dy);
    ctx.moveTo(4, -74 + dy);
    ctx.lineTo(12, -74 + dy);
    ctx.stroke();
  } else {
    const glance = expr === 'waiting' ? 1.5 : 0;
    ctx.beginPath();
    ctx.arc(-8 + glance, -74 + dy, 3.1, 0, Math.PI * 2);
    ctx.arc(8 + glance, -74 + dy, 3.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-9 + glance, -75.2 + dy, 1.1, 0, Math.PI * 2);
    ctx.arc(7 + glance, -75.2 + dy, 1.1, 0, Math.PI * 2);
    ctx.fill();

    if (hasGlasses) {
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(-8, -74 + dy, 6.2, 0, Math.PI * 2);
      ctx.arc(8, -74 + dy, 6.2, 0, Math.PI * 2);
      ctx.moveTo(-2, -74 + dy);
      ctx.lineTo(2, -74 + dy);
      ctx.stroke();
    }
  }

  if (expr === 'sweating') {
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-13, -82 + dy);
    ctx.lineTo(-4, -79 + dy);
    ctx.moveTo(13, -82 + dy);
    ctx.lineTo(4, -79 + dy);
    ctx.stroke();

    const dropY = -82 + dy + (calm ? 0 : Math.sin(elapsed * 8) * 2.5);
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#0369a1';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(17, dropY - 6);
    ctx.quadraticCurveTo(22, dropY + 1, 17, dropY + 4);
    ctx.quadraticCurveTo(12, dropY + 1, 17, dropY - 6);
    ctx.fill();
    ctx.stroke();
  }

  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  if (expr === 'delighted') {
    ctx.fillStyle = '#ffffff';
    ctx.arc(0, -64 + dy, 8, 0.08 * Math.PI, 0.92 * Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (expr === 'neutral' || expr === 'coaching') {
    ctx.arc(0, -66 + dy, 6.5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else if (expr === 'waiting') {
    ctx.moveTo(-6, -63 + dy);
    ctx.lineTo(6, -63 + dy);
    ctx.stroke();
  } else {
    ctx.arc(0, -59 + dy, 6, 1.15 * Math.PI, 1.85 * Math.PI);
    ctx.stroke();
  }
}
