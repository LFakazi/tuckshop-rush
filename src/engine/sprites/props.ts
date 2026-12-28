import { formatRand } from '../mathEngine';

export interface AnimatedRegisterOptions {
  earningsCents: number;
  drawerOpen: number; // 0 = shut, 1 = fully open
  pulse: number; // 0..1 squash bounce
  mult: number;
  calm: boolean;
  elapsed: number;
  hasMagnetPerk: boolean;
}

export interface PaperBagOptions {
  scale?: number;
  openProgress: number; // 0 = compact/closed, 1 = open wide for packing
  squash: number; // 0..1 impact bounce
  crimpedClosed: boolean;
}

/**
 * Bevelled kiaat-wood serving tray under snacks + stitched emerald felt change mat.
 * Replaces the old empty cream pill on the counter.
 */
export function drawServingTrayAndMat(
  ctx: CanvasRenderingContext2D,
  counterY: number,
  width: number,
  isVipPerk: boolean
) {
  // Left snack serving tray
  const trayX = Math.max(12, Math.min(26, width * 0.04));
  const trayW = Math.min(186, Math.max(132, width * 0.43));
  const trayY = counterY + 5;
  const trayH = 26;

  ctx.save();
  // Tray shadow
  ctx.fillStyle = 'rgba(30, 27, 24, 0.28)';
  ctx.beginPath();
  ctx.roundRect(trayX + 2, trayY + 3, trayW, trayH, 8);
  ctx.fill();

  // Tray body
  const trayGrad = ctx.createLinearGradient(trayX, trayY, trayX, trayY + trayH);
  if (isVipPerk) {
    trayGrad.addColorStop(0, '#fef08a');
    trayGrad.addColorStop(1, '#ca8a04');
  } else {
    trayGrad.addColorStop(0, '#fde68a');
    trayGrad.addColorStop(1, '#d97706');
  }
  ctx.fillStyle = trayGrad;
  ctx.strokeStyle = isVipPerk ? '#854d0e' : '#451a03';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(trayX, trayY, trayW, trayH, 8);
  ctx.fill();
  ctx.stroke();

  // Recessed inner liner
  ctx.fillStyle = isVipPerk ? '#fef9c3' : '#fff7ed';
  ctx.strokeStyle = isVipPerk ? '#ca8a04' : '#b45309';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(trayX + 6, trayY + 5, trayW - 12, trayH - 10, 5);
  ctx.fill();
  ctx.stroke();

  // Brass corner pins
  ctx.fillStyle = '#fbbf24';
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 0.8;
  for (const [px, py] of [
    [trayX + 4, trayY + 4],
    [trayX + trayW - 4, trayY + 4],
    [trayX + 4, trayY + trayH - 4],
    [trayX + trayW - 4, trayY + trayH - 4],
  ]) {
    ctx.beginPath();
    ctx.arc(px, py, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Right stitched dark-emerald felt change mat beside the register
  const matW = Math.min(108, Math.max(76, width * 0.24));
  const matX = Math.max(trayX + trayW + 10, width - 98 - matW - 8);
  if (matX + matW < width - 70) {
    const matY = counterY + 7;
    const matH = 22;
    ctx.fillStyle = '#065f46';
    ctx.strokeStyle = '#022c22';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(matX, matY, matW, matH, 7);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#6ee7b7';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 2.5]);
    ctx.beginPath();
    ctx.roundRect(matX + 4, matY + 3.5, matW - 8, matH - 7, 4);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}

/**
 * Retro-modern brass & slate tuckshop cash register with an articulated
 * sliding wooden cash drawer revealing miniature coin & note compartments.
 */
export function drawAnimatedRegister(
  ctx: CanvasRenderingContext2D,
  rx: number,
  ry: number,
  opts: AnimatedRegisterOptions
) {
  const { earningsCents, drawerOpen, pulse, mult, calm, elapsed, hasMagnetPerk } = opts;
  const dance = !calm && mult >= 3 ? Math.sin(elapsed * 9) * 2.0 : 0;
  const bounce = !calm ? pulse * 0.08 : 0;
  const slidePx = Math.max(0, Math.min(1, drawerOpen)) * 16;

  ctx.save();
  ctx.translate(rx + 36, ry + 20 + dance);
  ctx.scale(1 + bounce, 1 - bounce);
  ctx.translate(-(rx + 36), -(ry + 20));

  // Optional Magnet Till hover prop
  if (hasMagnetPerk) {
    const hover = calm ? 0 : Math.sin(elapsed * 4) * 2.5;
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(rx + 36, ry - 14 + hover, 7, Math.PI, Math.PI * 2);
    ctx.stroke();
  }

  // Receipt paper curl peeking out the top left
  ctx.fillStyle = '#fffdf5';
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(rx + 10, ry + 2);
  ctx.quadraticCurveTo(rx + 6, ry - 10, rx + 14, ry - 11);
  ctx.lineTo(rx + 23, ry - 9);
  ctx.quadraticCurveTo(rx + 18, ry - 3, rx + 21, ry + 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Register upper brass-trimmed slate chassis
  const bodyGrad = ctx.createLinearGradient(rx, ry, rx, ry + 34);
  bodyGrad.addColorStop(0, '#475569');
  bodyGrad.addColorStop(1, '#1e293b');
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(rx, ry, 72, 34, 7);
  ctx.fill();
  ctx.stroke();

  // Top brass trim strip
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(rx + 5, ry + 2.5, 62, 2.5);

  // Digital Rand screen
  ctx.fillStyle = mult >= 3 && !calm ? '#fde047' : '#10b981';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(rx + 7, ry + 6.5, 58, 13.5, 3);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#052e16';
  ctx.font = '800 9.5px Fredoka, Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(formatRand(earningsCents), rx + 36, ry + 13.5);

  // Mechanical tactile register keys
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i === 3 ? '#22c55e' : '#e2e8f0';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(rx + 9 + i * 14, ry + 23.5, 10.5, 6, 1.5);
    ctx.fill();
    ctx.stroke();
  }

  // Sliding Wooden Cash Drawer base underneath chassis
  const drawerX = rx - 2 - slidePx * 0.55;
  const drawerY = ry + 32 + slidePx * 0.38;
  const drawerW = 76;
  const drawerH = 11 + slidePx * 0.45;

  // Inner dark felt cavity revealed when drawer slides open
  if (slidePx > 1.5) {
    ctx.fillStyle = '#1c1917';
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(drawerX + 3, ry + 31, drawerW - 6, drawerH + 1, 2);
    ctx.fill();
    ctx.stroke();

    // Miniature coin & note compartment flashes
    ctx.fillStyle = '#facc15';
    ctx.fillRect(drawerX + 7, ry + 34, 12, Math.max(2, slidePx * 0.36));
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(drawerX + 21, ry + 34, 12, Math.max(2, slidePx * 0.36));
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(drawerX + 37, ry + 34, 15, Math.max(2, slidePx * 0.36));
    ctx.fillStyle = '#fb923c';
    ctx.fillRect(drawerX + 54, ry + 34, 15, Math.max(2, slidePx * 0.36));
  }

  // Wooden drawer front face + brass pull handle
  const woodGrad = ctx.createLinearGradient(drawerX, drawerY, drawerX, drawerY + 12);
  woodGrad.addColorStop(0, '#92400e');
  woodGrad.addColorStop(1, '#451a03');
  ctx.fillStyle = woodGrad;
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(drawerX, drawerY, drawerW, 11, 3);
  ctx.fill();
  ctx.stroke();

  // Brass drawer handle
  ctx.fillStyle = '#facc15';
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(drawerX + drawerW / 2 - 10, drawerY + 3, 20, 4.5, 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

/**
 * Shaded brown kraft tuckshop paper bag supporting open packing & crimped closed state.
 */
export function drawPaperBag(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  opts: PaperBagOptions
) {
  const scale = opts.scale ?? 1;
  const openT = Math.max(0, Math.min(1, opts.openProgress));
  const sq = opts.squash * 0.16;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * (1 + sq), scale * (1 - sq));

  // Soft bag drop shadow
  ctx.fillStyle = 'rgba(30, 27, 24, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 16, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const bw = 28;
  const bh = 30;
  // Back interior dark opening when open
  if (openT > 0.05 && !opts.crimpedClosed) {
    ctx.fillStyle = '#5c3416';
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, -bh + 2, (bw / 2) * (0.85 + openT * 0.15), 5 * openT + 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Main kraft bag body
  const bagGrad = ctx.createLinearGradient(-bw / 2, -bh, bw / 2, 0);
  bagGrad.addColorStop(0, '#d69e66');
  bagGrad.addColorStop(0.65, '#c28546');
  bagGrad.addColorStop(1, '#9a632c');
  ctx.fillStyle = bagGrad;
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(-bw / 2, 0);
  ctx.lineTo(-bw / 2 - openT * 2.5, -bh);
  // Zigzag serrated top rim
  if (!opts.crimpedClosed) {
    for (let i = 0; i <= 4; i++) {
      const px = -bw / 2 - openT * 2.5 + (i * (bw + openT * 5)) / 4;
      const py = -bh + (i % 2 === 0 ? 0 : 3);
      ctx.lineTo(px, py);
    }
  } else {
    ctx.lineTo(bw / 2, -bh);
  }
  ctx.lineTo(bw / 2, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Folded crimp flap when packed & sealed
  if (opts.crimpedClosed) {
    ctx.fillStyle = '#9a632c';
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.roundRect(-bw / 2 - 1, -bh - 4, bw + 2, 9, 2);
    ctx.fill();
    ctx.stroke();
  }

  // Tiny printed terracotta tuckshop heart/star badge
  ctx.fillStyle = '#e85d2a';
  ctx.beginPath();
  ctx.arc(0, -bh * 0.42, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(0, -bh * 0.42, 1.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
