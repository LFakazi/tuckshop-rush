import type { SpriteAtlasCache } from './spriteCache';

export const WARM_SNACK_IDS = new Set(['vetkoek', 'samoosa', 'pie', 'gatsby']);

/**
 * High-craft cel-shaded South African tuckshop snack sprites centered at (0, 0).
 * Designed in a canonical 36×36 coordinate space and scaled cleanly to any size.
 */
export function drawCelSnack(
  ctx: CanvasRenderingContext2D,
  itemId: string,
  size = 32
) {
  const s = size / 36;
  ctx.save();
  ctx.scale(s, s);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Subtle grounded contact shadow
  ctx.fillStyle = 'rgba(30, 27, 24, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 12.5, 11.5, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  switch (itemId) {
    case 'vetkoek': {
      // Golden puffed fried dough base
      ctx.fillStyle = '#d97706';
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 2, 13.5, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Warm lit upper dome
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.ellipse(-0.8, 0.4, 11.5, 7.6, -0.06, 0, Math.PI * 2);
      ctx.fill();

      // Split pocket showing savoury mince filling & fresh herb flecks
      ctx.fillStyle = '#78350f';
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(1.5, 4.5, 9.2, 3.4, -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.arc(-2.5, 4.2, 1.4, 0, Math.PI * 2);
      ctx.arc(4.8, 4.0, 1.2, 0, Math.PI * 2);
      ctx.fill();

      // Top glossy rim highlight
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.ellipse(-4.5, -3.5, 5.2, 2.3, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.ellipse(-6.2, -4.6, 2.2, 1.0, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      break;
    }

    case 'chips': {
      // Crinkled crimson masala foil packet
      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(-10, -13);
      ctx.lineTo(-6, -15);
      ctx.lineTo(-2, -13);
      ctx.lineTo(2, -15);
      ctx.lineTo(6, -13);
      ctx.lineTo(10, -15);
      ctx.lineTo(11, 13);
      ctx.lineTo(6, 15);
      ctx.lineTo(2, 13);
      ctx.lineTo(-2, 15);
      ctx.lineTo(-6, 13);
      ctx.lineTo(-10, 15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Foil shade stripe on right edge
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(5, -12, 4.5, 24);

      // Diagonal saffron masala banner
      ctx.save();
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-9.5, -1);
      ctx.lineTo(9.5, -7);
      ctx.lineTo(9.5, 4);
      ctx.lineTo(-9.5, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Golden crisp chip medallion
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(0, 1.5, 4.2, 3.0, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Metallic foil sheen line
      ctx.strokeStyle = 'rgba(255,255,255,0.68)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-6.5, -10);
      ctx.lineTo(-6.5, 9);
      ctx.stroke();
      break;
    }

    case 'juice': {
      // Striped bendy straw
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(3, -8);
      ctx.lineTo(6, -15);
      ctx.lineTo(11, -13.5);
      ctx.stroke();
      ctx.strokeStyle = '#fef2f2';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.strokeStyle = '#ef4444';
      ctx.setLineDash([2.2, 2.2]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Carton body
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.roundRect(-9.5, -8.5, 19, 22, 2.8);
      ctx.fill();
      ctx.stroke();

      // Right shaded side panel
      ctx.fillStyle = '#d97706';
      ctx.fillRect(3.5, -7.5, 5.2, 20);

      // Folded Tetra Pak top flap
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.moveTo(-9.5, -8.5);
      ctx.lineTo(-4, -12.5);
      ctx.lineTo(9.5, -8.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Mango medallion + leaf
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(-1, 3.5, 5.2, 4.4, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#16a34a';
      ctx.beginPath();
      ctx.ellipse(2.5, -0.8, 3.0, 1.5, -0.6, 0, Math.PI * 2);
      ctx.fill();

      // Edge specular highlight
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-6.8, -5.5);
      ctx.lineTo(-6.8, 10.5);
      ctx.stroke();
      break;
    }

    case 'samoosa': {
      // Golden fried phyllo triangle
      ctx.fillStyle = '#d97706';
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.lineTo(13.5, 10.5);
      ctx.lineTo(-13.5, 10.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner lit face
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(0, -9.5);
      ctx.lineTo(9.2, 7.5);
      ctx.lineTo(-10.2, 7.5);
      ctx.closePath();
      ctx.fill();

      // Folded pastry seam & golden blisters
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-6.8, -0.5);
      ctx.lineTo(8.4, 8.2);
      ctx.stroke();

      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(-2.5, 1.2, 2.1, 0, Math.PI * 2);
      ctx.arc(3.0, 4.0, 1.4, 0, Math.PI * 2);
      ctx.arc(-0.5, -4.2, 1.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'pie': {
      // Oblong crimped pepper-steak pie base
      ctx.fillStyle = '#a16207';
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-14, -7.5, 28, 18, 7.5);
      ctx.fill();
      ctx.stroke();

      // Flaky golden domed crust
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.ellipse(0, -1, 11.5, 6.8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Crimped rim notches
      ctx.strokeStyle = '#713f12';
      ctx.lineWidth = 1.4;
      for (const nx of [-9, -4.5, 0, 4.5, 9]) {
        ctx.beginPath();
        ctx.moveTo(nx, 7.5);
        ctx.lineTo(nx + 0.8, 9.8);
        ctx.stroke();
      }

      // Twin steam vent slashes
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-4.8, -3.5);
      ctx.lineTo(4.2, 2.0);
      ctx.moveTo(4.8, -3.5);
      ctx.lineTo(-4.2, 2.0);
      ctx.stroke();

      // Baked egg-wash highlight
      ctx.fillStyle = '#fef9c3';
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.ellipse(-5.5, -4.0, 4.0, 1.7, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      break;
    }

    case 'fizz': {
      // White paper stick with ink outline
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.lineTo(0, 14);
      ctx.stroke();
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Twisted candy wrapper bow ears
      ctx.fillStyle = '#f472b6';
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-8, -6);
      ctx.lineTo(-14.5, -10.5);
      ctx.lineTo(-13.5, -1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(8, -6);
      ctx.lineTo(14.5, -10.5);
      ctx.lineTo(13.5, -1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glossy magenta Fizz Pop sphere
      ctx.fillStyle = '#db2777';
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, -5, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ec4899';
      ctx.beginPath();
      ctx.arc(-1.4, -6.2, 7.2, 0, Math.PI * 2);
      ctx.fill();

      // Bright candy arc highlight
      ctx.strokeStyle = '#fbcfe8';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(-1, -5, 6.2, Math.PI * 1.1, Math.PI * 1.62);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-4.2, -9.2, 1.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'slush': {
      // Red spoon-straw
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(2, -4);
      ctx.lineTo(5.5, -15.5);
      ctx.stroke();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Frosted clear dome lid
      ctx.fillStyle = '#e0f2fe';
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(0, -3.5, 9.2, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Clear ribbed cup filled with cyan slush swirl
      ctx.fillStyle = '#06b6d4';
      ctx.beginPath();
      ctx.moveTo(-9.2, -3.5);
      ctx.lineTo(9.2, -3.5);
      ctx.lineTo(6.6, 12.5);
      ctx.lineTo(-6.6, 12.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Deep teal right shade + icy swirl
      ctx.fillStyle = '#0891b2';
      ctx.beginPath();
      ctx.moveTo(2.4, -2.5);
      ctx.lineTo(8.1, -2.5);
      ctx.lineTo(5.8, 11.4);
      ctx.lineTo(1.2, 11.4);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#a5f3fc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-5.8, 2);
      ctx.quadraticCurveTo(0, -1, 4.5, 4);
      ctx.moveTo(-4.8, 7.5);
      ctx.quadraticCurveTo(0, 5.5, 4, 9);
      ctx.stroke();

      // Lid rim collar
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-10.5, -5.2, 21, 3.8, 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'gatsby': {
      // Bottom toasted French loaf
      ctx.fillStyle = '#b45309';
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.roundRect(-15, 1, 30, 9.5, 4.8);
      ctx.fill();
      ctx.stroke();

      // Crispy golden slap chips layer
      ctx.fillStyle = '#facc15';
      for (const cx of [-9.5, -4, 1.5, 7]) {
        ctx.beginPath();
        ctx.roundRect(cx, -2.2, 4.5, 4.8, 1.2);
        ctx.fill();
      }

      // Frilly green lettuce & steak strip
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.roundRect(-13.5, -0.5, 27, 3.2, 1.6);
      ctx.fill();
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(-11, -1.6, 22, 2.2);

      // Peri-peri sauce drizzle
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-10, 0.5);
      ctx.quadraticCurveTo(-5, -2.2, 0, 0.8);
      ctx.quadraticCurveTo(5, -2.2, 10, 0.6);
      ctx.stroke();

      // Top toasted loaf crust with sesame slashes
      ctx.fillStyle = '#d97706';
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.ellipse(0, -4.5, 14.8, 6.2, 0, Math.PI, Math.PI * 2);
      ctx.lineTo(14.8, -2.2);
      ctx.lineTo(-14.8, -2.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-8, -7.2);
      ctx.lineTo(-5, -5.0);
      ctx.moveTo(0, -8.2);
      ctx.lineTo(3, -5.6);
      ctx.moveTo(7, -6.8);
      ctx.lineTo(9.5, -4.8);
      ctx.stroke();
      break;
    }

    default: {
      // Biltong Stix in kraft butcher boat
      ctx.fillStyle = '#d69e66';
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-14, 1);
      ctx.lineTo(14, 1);
      ctx.lineTo(11, 10.5);
      ctx.lineTo(-11, 10.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Marbled dark cured biltong slices
      const drawStick = (tx: number, ty: number, rot: number) => {
        ctx.save();
        ctx.translate(tx, ty);
        ctx.rotate(rot);
        ctx.fillStyle = '#7f1d1d';
        ctx.strokeStyle = '#1e1b18';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.roundRect(-10, -3.5, 20, 7, 3.2);
        ctx.fill();
        ctx.stroke();
        // Rich fat marbling & coriander specks
        ctx.fillStyle = '#fca5a5';
        ctx.fillRect(-6, -1.2, 5, 1.8);
        ctx.fillRect(2, 0.2, 4, 1.4);
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.arc(-1, -1.6, 0.9, 0, Math.PI * 2);
        ctx.arc(6.5, -1.0, 0.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };
      drawStick(-2, -1.5, -0.18);
      drawStick(2, -4.8, 0.14);
      break;
    }
  }

  ctx.restore();
}

export function blitCelSnack(
  ctx: CanvasRenderingContext2D,
  cache: SpriteAtlasCache,
  itemId: string,
  size: number,
  dpr: number
) {
  const pad = Math.ceil(size * 1.15);
  cache.blit(ctx, `snack:${itemId}`, pad, pad, dpr, offCtx => {
    drawCelSnack(offCtx, itemId, size);
  });
}
