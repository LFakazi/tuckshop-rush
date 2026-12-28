import { computeHandoverProgress } from './handover';
import { formatRand } from './mathEngine';
import { drawArticulatedPuppet, type ArmPose } from './sprites/characters';
import { blitCelBanknote, blitCelCoin } from './sprites/currency';
import {
  drawAnimatedRegister,
  drawPaperBag,
  drawServingTrayAndMat,
} from './sprites/props';
import { blitCelSnack, WARM_SNACK_IDS } from './sprites/snacks';
import { SpriteAtlasCache } from './sprites/spriteCache';
import type {
  CustomerOrder,
  EquippedCosmetics,
  ExpressionState,
  GradePhase,
  PuppetAppearance,
  ShiftMode,
  WeatherKind,
} from './types';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  size: number;
  color: string;
  shape: 'circle' | 'star';
}

interface Floater {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

interface CounterSnack {
  itemId: string;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  t: number;
  duration: number;
  delay: number;
  scaleX: number;
  scaleY: number;
  landed: boolean;
}

interface FlyingCurrency {
  denomCents: number;
  isCoin: boolean;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  t: number;
  duration: number;
  rotation: number;
  settled: boolean;
  bouncePhase: number;
}

interface ReturningToken {
  denomCents: number;
  isCoin: boolean;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  t: number;
  duration: number;
}

interface ActiveHandover {
  elapsedMs: number;
  order: CustomerOrder;
  customerX: number;
  snacks: Array<{ itemId: string; x: number; y: number }>;
  currency: Array<{ denomCents: number; isCoin: boolean; x: number; y: number }>;
  thanksText: string;
  drawerCloseTriggered: boolean;
  changeSparkleTriggered: boolean;
}

interface DepartingCustomer {
  puppet: PuppetAppearance;
  isVip: boolean;
  x: number;
  thanksText: string;
  life: number;
}

interface AmbientPetal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
}

export interface StageSyncState {
  phase: 'title' | 'opening' | 'gazette' | 'playing' | 'ritual' | 'draft' | 'gameover';
  grade: GradePhase;
  mode: ShiftMode;
  calmMode: boolean;
  guidedRetryActive: boolean;
  dayEarningsCents: number;
  dayRentCents: number;
  comboMultiplier: number;
  patience: number;
  order: CustomerOrder | null;
  nextOrder: CustomerOrder | null;
  banterLine: string;
  activePerks: string[];
  equipped: EquippedCosmetics;
  weather: WeatherKind;
}

export class ShopStageEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private spriteCache = new SpriteAtlasCache(128);
  private resizeObserver: ResizeObserver | null = null;
  private width = 620;
  private height = 260;
  private dpr = 1;
  private rafId: number | null = null;
  private lastTime = 0;
  private elapsed = 0;

  private state: StageSyncState = {
    phase: 'title',
    grade: 'foundation',
    mode: 'cozy',
    calmMode: false,
    guidedRetryActive: false,
    dayEarningsCents: 0,
    dayRentCents: 5500,
    comboMultiplier: 1,
    patience: 1,
    order: null,
    nextOrder: null,
    banterLine: '',
    activePerks: [],
    equipped: { theme: 'highveld_jacaranda', pet: 'none', awning: 'terracotta' },
    weather: 'sunny',
  };

  private customerX = -90;
  private customerTargetX = 240;
  private customerSquash = 0;
  private delightedTimer = 0;
  private shakeTimer = 0;
  private registerPulse = 0;
  private bellRingTimer = 0;
  private drawerOpen = 0;
  private drawerOpenTarget = 0;
  private shutterProgress = 1; // 1 = fully closed (title), 0 = fully open (playing)
  private visualCuePill: { text: string; color: string; life: number } | null = null;
  private activeHandover: ActiveHandover | null = null;

  private particles: Particle[] = [];
  private floaters: Floater[] = [];
  private counterSnacks: CounterSnack[] = [];
  private flyingCurrency: FlyingCurrency[] = [];
  private returningTokens: ReturningToken[] = [];
  private departing: DepartingCustomer[] = [];
  private clouds = [
    { x: 50, y: 34, s: 0.9 },
    { x: 250, y: 24, s: 1.1 },
    { x: 470, y: 38, s: 0.8 },
  ];
  private hadedas = [
    { x: 110, y: 30, speed: 24 },
    { x: 340, y: 44, speed: 19 },
  ];
  private petals: AmbientPetal[] = Array.from({ length: 12 }, (_, i) => ({
    x: i * 65,
    y: (i * 23) % 120,
    vx: 14 + (i % 4) * 5,
    vy: 12 + (i % 3) * 4,
    size: 3 + (i % 3),
    rot: i,
  }));

  constructor(canvas: HTMLCanvasElement, startOpen = false) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D context unavailable');
    this.ctx = context;
    this.shutterProgress = startOpen ? 0 : 1;
  }

  public start() {
    this.resize();
    if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(this.canvas.parentElement);
    }
    this.lastTime = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      this.elapsed += dt;
      this.draw(dt);
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  public stop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    this.spriteCache.clear();
  }

  public resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.dpr = dpr;
    this.width = Math.max(280, Math.floor(rect.width));
    this.height = Math.max(155, Math.floor(rect.height));
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Keep customer centered cleanly with breathing room from shelf & register
    this.customerTargetX = Math.max(
      this.width * 0.34,
      Math.min(this.width * 0.44, this.width - 175)
    );
    this.repositionCounterSnacks();
    this.repositionCurrency();
  }

  private repositionCounterSnacks() {
    if (this.counterSnacks.length === 0) return;
    const count = this.counterSnacks.length;
    const trayX = Math.max(12, Math.min(26, this.width * 0.04));
    const trayW = Math.min(186, Math.max(132, this.width * 0.43));
    const trayLeft = trayX + 20;
    const trayInnerW = Math.max(60, trayW - 38);
    const cols = Math.min(count, 5);
    const spacing = cols > 1 ? Math.min(30, trayInnerW / (cols - 0.1)) : 0;
    const counterY = this.height * 0.72;
    const shelfOriginX = (this.state.grade === 'senior' ? Math.max(106, this.width * 0.19) : 80) + 46;
    const shelfOriginY = this.height * 0.47;

    this.counterSnacks.forEach((sn, idx) => {
      const row = Math.floor(idx / 5);
      const col = idx % 5;
      sn.targetX = cols === 1 ? trayX + trayW / 2 : trayLeft + col * spacing + row * 12;
      sn.targetY = counterY + 12 - row * 14;
      if (!sn.landed) {
        sn.startX = shelfOriginX;
        sn.startY = shelfOriginY;
      }
    });
  }

  private repositionCurrency() {
    this.flyingCurrency.forEach((tok, idx) => {
      const slot = this.getChangeMatSlot(idx);
      tok.targetX = slot.x;
      tok.targetY = slot.y;
    });
  }

  public sync(next: StageSyncState) {
    const prevOrderId = this.state.order?.id;
    const enteringTitle = next.phase === 'title' && this.state.phase !== 'title';
    this.state = next;
    if (next.phase === 'title' || !next.order) {
      this.activeHandover = null;
      this.counterSnacks = [];
      this.flyingCurrency = [];
      this.returningTokens = [];
      this.departing = [];
      this.drawerOpenTarget = 0;
      if (enteringTitle) this.drawerOpen = 0;
      return;
    }
    if (next.order.id !== prevOrderId) {
      this.onNewOrder(next.order);
    }
  }

  private finalizeActiveHandover() {
    if (!this.activeHandover) return;
    const ho = this.activeHandover;
    this.departing.push({
      puppet: ho.order.puppet,
      isVip: ho.order.isVip,
      x: ho.customerX,
      thanksText: ho.thanksText,
      life: 1.35,
    });
    this.activeHandover = null;
    this.drawerOpenTarget = 0;
  }

  private onNewOrder(order: CustomerOrder) {
    if (this.activeHandover) {
      this.finalizeActiveHandover();
    }
    this.customerX = -85;
    this.customerSquash = 1;
    this.delightedTimer = 0;
    this.flyingCurrency = [];
    this.returningTokens = [];
    this.drawerOpenTarget = 0;
    this.buildCounterSnacks(order);
  }

  private buildCounterSnacks(order: CustomerOrder) {
    this.counterSnacks = [];
    const itemsFlat: string[] = [];
    for (const line of order.lines) {
      const visibleCount = Math.min(line.qty, 6);
      for (let i = 0; i < visibleCount; i++) {
        itemsFlat.push(line.item.id);
      }
    }
    const maxDisplay = itemsFlat.slice(0, 8);
    const trayLeft = Math.max(12, Math.min(26, this.width * 0.04)) + 20;
    const trayInnerW = Math.min(186, Math.max(132, this.width * 0.43)) - 38;
    const spacing = Math.min(30, trayInnerW / Math.max(1, Math.min(maxDisplay.length, 5)));
    const counterY = this.height * 0.72;
    const shelfOriginX = (this.state.grade === 'senior' ? Math.max(106, this.width * 0.19) : 80) + 46;
    const shelfOriginY = this.height * 0.47;
    const ovenOriginX = 45;
    const ovenOriginY = this.height * 0.56;
    const hasOven = this.state.activePerks.includes('hot_oven');

    maxDisplay.forEach((itemId, idx) => {
      const row = Math.floor(idx / 5);
      const col = idx % 5;
      const fromOven = hasOven && WARM_SNACK_IDS.has(itemId);
      const targetX = trayLeft + col * spacing + row * 12;
      const targetY = counterY + 12 - row * 14;
      this.counterSnacks.push({
        itemId,
        startX: fromOven ? ovenOriginX : shelfOriginX,
        startY: fromOven ? ovenOriginY : shelfOriginY,
        targetX,
        targetY,
        t: this.state.calmMode ? 1 : 0,
        duration: 0.34,
        delay: this.state.calmMode ? 0 : idx * 0.06,
        scaleX: 1,
        scaleY: 1,
        landed: this.state.calmMode,
      });
    });
  }

  private getDrawerMouth() {
    const counterY = this.height * 0.72;
    return { x: this.width - 76, y: counterY + 2 };
  }

  private getChangeMatSlot(index: number) {
    const trayX = Math.max(12, Math.min(26, this.width * 0.04));
    const trayW = Math.min(186, Math.max(132, this.width * 0.43));
    const matW = Math.min(108, Math.max(76, this.width * 0.24));
    const matX = Math.max(trayX + trayW + 10, this.width - 98 - matW - 8);
    const col = index % 5;
    const row = Math.floor(index / 5);
    const counterY = this.height * 0.72;
    return {
      x: matX + 16 + col * Math.min(18, (matW - 28) / 4),
      y: counterY + 16 + Math.min(1, row) * 6,
    };
  }

  public tossCurrency(denomCents: number) {
    const isCoin = denomCents <= 500;
    const count = this.flyingCurrency.length;
    const mouth = this.getDrawerMouth();
    const slot = this.getChangeMatSlot(count);
    this.drawerOpenTarget = 1;

    this.flyingCurrency.push({
      denomCents,
      isCoin,
      startX: mouth.x,
      startY: mouth.y,
      targetX: slot.x,
      targetY: slot.y,
      t: this.state.calmMode ? 1 : 0,
      duration: isCoin ? 0.32 : 0.25,
      rotation: isCoin ? 0 : (Math.random() - 0.5) * 0.14,
      settled: this.state.calmMode,
      bouncePhase: 0,
    });
    if (this.flyingCurrency.length > 14) {
      this.flyingCurrency.shift();
    }
  }

  public clearCurrencyTray() {
    if (!this.state.calmMode && this.flyingCurrency.length > 0) {
      const mouth = this.getDrawerMouth();
      this.flyingCurrency.slice(-8).forEach(tok => {
        this.returningTokens.push({
          denomCents: tok.denomCents,
          isCoin: tok.isCoin,
          startX: tok.targetX,
          startY: tok.targetY,
          targetX: mouth.x,
          targetY: mouth.y,
          t: 0,
          duration: 0.2,
        });
      });
    }
    this.flyingCurrency = [];
    this.drawerOpenTarget = 0;
  }

  public removeCurrencyAt(index: number) {
    const clampedIdx =
      index >= 0 && index < this.flyingCurrency.length
        ? index
        : this.flyingCurrency.length - 1;
    if (clampedIdx < 0) return;
    const [removed] = this.flyingCurrency.splice(clampedIdx, 1);
    if (removed && !this.state.calmMode) {
      const mouth = this.getDrawerMouth();
      this.returningTokens.push({
        denomCents: removed.denomCents,
        isCoin: removed.isCoin,
        startX: removed.targetX,
        startY: removed.targetY,
        targetX: mouth.x,
        targetY: mouth.y,
        t: 0,
        duration: 0.2,
      });
    }
    // Re-pack remaining tokens cleanly onto the felt mat
    this.flyingCurrency.forEach((tok, idx) => {
      const slot = this.getChangeMatSlot(idx);
      tok.targetX = slot.x;
      tok.targetY = slot.y;
    });
    if (this.flyingCurrency.length === 0) {
      this.drawerOpenTarget = 0;
    }
  }

  public popLastCurrency() {
    this.removeCurrencyAt(this.flyingCurrency.length - 1);
  }

  public triggerCelebration(
    label: string,
    isGuidedCompletion: boolean,
    thanksText = 'Sharp sharp!',
    fastServe = false
  ) {
    if (this.state.order) {
      const snacksSnapshot = this.counterSnacks.map(s => ({
        itemId: s.itemId,
        x: s.targetX,
        y: s.targetY,
      }));
      const currencySnapshot = this.flyingCurrency.map(c => ({
        denomCents: c.denomCents,
        isCoin: c.isCoin,
        x: c.targetX,
        y: c.targetY,
      }));

      this.activeHandover = {
        elapsedMs: 0,
        order: this.state.order,
        customerX: this.customerX,
        snacks: snacksSnapshot,
        currency: currencySnapshot,
        thanksText,
        drawerCloseTriggered: false,
        changeSparkleTriggered: false,
      };
      this.counterSnacks = [];
      this.flyingCurrency = [];
      this.returningTokens = [];
      this.drawerOpenTarget = currencySnapshot.length > 0 ? 1 : 0.75;
    }

    this.delightedTimer = 0.85;
    this.registerPulse = 1;
    if (fastServe) this.bellRingTimer = 0.7;
    this.visualCuePill = {
      text: isGuidedCompletion ? '✓ Guided Win!' : '✓ Ka-Ching!',
      color: '#059669',
      life: 1.2,
    };

    // Anchor floater cleanly above the register (never overlapping patience bar)
    const counterY = this.height * 0.72;
    this.floaters.push({
      x: Math.max(82, this.width - 78),
      y: counterY - 58,
      text: label,
      color: isGuidedCompletion ? '#0284c7' : '#059669',
      life: 1.35,
    });

    if (!this.state.calmMode) {
      const mult = this.state.comboMultiplier;
      this.shakeTimer = mult >= 3 ? 0.11 : 0.04;
      const count = isGuidedCompletion ? 10 : mult >= 3 ? 20 : 12;
      this.spawnBurst(this.width - 58, counterY - 26, isGuidedCompletion ? '#38bdf8' : '#f5b700', count);
      this.spawnBurst(this.customerTargetX + 24, counterY - 38, '#10b981', 7);
    }
  }

  public triggerGuidedNudge(givenCents: number) {
    this.visualCuePill = {
      text: `Gave ${formatRand(givenCents)} • Check Steps`,
      color: '#d97706',
      life: 1.5,
    };
    const counterY = this.height * 0.72;
    this.floaters.push({
      x: Math.max(92, this.width - 84),
      y: counterY - 58,
      text: 'Bridge to 10!',
      color: '#b45309',
      life: 1.25,
    });
  }

  public triggerWalkout() {
    this.visualCuePill = { text: 'Patience Empty -1 ❤️', color: '#dc2626', life: 1.4 };
    const counterY = this.height * 0.72;
    this.floaters.push({
      x: Math.max(82, this.width - 78),
      y: counterY - 58,
      text: 'Too slow! -1 ❤️',
      color: '#dc2626',
      life: 1.3,
    });
    if (!this.state.calmMode) {
      this.shakeTimer = 0.2;
    }
  }

  private spawnBurst(x: number, y: number, color: string, count: number) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.35;
      const speed = 1.6 + Math.random() * 3.8;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.1,
        life: 1,
        size: 3 + Math.random() * 3.5,
        color,
        shape: i % 3 === 0 ? 'star' : 'circle',
      });
    }
  }

  private resolveExpression(): ExpressionState {
    if (this.delightedTimer > 0) return 'delighted';
    if (this.state.guidedRetryActive) return 'coaching';
    if (this.state.mode === 'cozy' || this.state.order?.isTutorial) return 'neutral';
    if (this.state.patience > 0.55) return 'neutral';
    if (this.state.patience > 0.25) return 'waiting';
    return 'sweating';
  }

  private draw(dt: number) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const calm = this.state.calmMode;
    const mult = this.state.comboMultiplier;
    const isSunset = this.state.phase === 'ritual' || this.state.phase === 'draft';

    // Animate corrugated metal shutter target based on phase
    const targetShutter =
      this.state.phase === 'title'
        ? 1
        : this.state.phase === 'ritual' || this.state.phase === 'draft'
          ? 0.44
          : 0;
    const shutterSpeed = this.state.phase === 'opening' ? 2.4 : 4.2;
    this.shutterProgress += (targetShutter - this.shutterProgress) * Math.min(1, dt * shutterSpeed);
    if (Math.abs(targetShutter - this.shutterProgress) < 0.005) {
      this.shutterProgress = targetShutter;
    }

    if (this.delightedTimer > 0) this.delightedTimer = Math.max(0, this.delightedTimer - dt);
    if (this.registerPulse > 0) this.registerPulse = Math.max(0, this.registerPulse - dt * 3);
    if (this.customerSquash > 0) this.customerSquash = Math.max(0, this.customerSquash - dt * 4);
    if (this.bellRingTimer > 0) this.bellRingTimer = Math.max(0, this.bellRingTimer - dt);

    // Smooth sliding wooden register cash drawer
    const drawerSpeed = this.drawerOpenTarget < this.drawerOpen ? 18 : 13;
    this.drawerOpen += (this.drawerOpenTarget - this.drawerOpen) * Math.min(1, dt * drawerSpeed);
    if (Math.abs(this.drawerOpenTarget - this.drawerOpen) < 0.008) {
      this.drawerOpen = this.drawerOpenTarget;
    }

    ctx.save();
    if (!calm && this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      const mag = this.shakeTimer * 14;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    // 1. Regional Sky & Horizon Backdrop
    this.drawRegionalBackdrop(ctx, w, h, dt, calm, mult, isSunset);

    // 2. Fever 2x+ Warm Sunbeams (calm-safe)
    if (!calm && mult >= 2 && this.state.phase === 'playing') {
      ctx.save();
      ctx.globalAlpha = mult >= 5 ? 0.24 : 0.14;
      ctx.fillStyle = '#fffbeb';
      for (let i = 0; i < 4; i++) {
        const bx = w * (0.12 + i * 0.24) + Math.sin(this.elapsed * 0.8 + i) * 10;
        ctx.beginPath();
        ctx.moveTo(bx, 0);
        ctx.lineTo(bx + 36, 0);
        ctx.lineTo(bx - 30, h * 0.72);
        ctx.lineTo(bx - 74, h * 0.72);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // 3. Daylight Sun Arc in Cozy Mode (visible in sky band 0%..100%)
    if (this.state.mode === 'cozy' && this.state.phase === 'playing') {
      const progress = Math.min(
        1,
        this.state.dayEarningsCents / Math.max(1, this.state.dayRentCents)
      );
      const arcCx = w * 0.5;
      const arcCy = h * 0.37;
      const arcRx = w * 0.34;
      const arcRy = h * 0.18;

      ctx.save();
      ctx.strokeStyle = 'rgba(217, 119, 6, 0.48)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.ellipse(arcCx, arcCy, arcRx, arcRy, 0, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      ctx.setLineDash([]);

      const angle = Math.PI * (1.12 + progress * 0.76);
      const sx = arcCx + Math.cos(angle) * arcRx;
      const sy = arcCy + Math.sin(angle) * arcRy;

      ctx.fillStyle = 'rgba(250, 204, 21, 0.42)';
      ctx.beginPath();
      ctx.arc(sx, sy, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 4. Tuckshop Back Wall, Chalkboard, Shelves & Physical Perk Props
    this.drawShopInterior(ctx, w, h, calm, mult);

    // 5. Thursday Rain Streaks (outside window, behind awning)
    if (this.state.weather === 'rain' && this.state.phase !== 'title') {
      ctx.save();
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
      ctx.lineWidth = 1.6;
      const dropCount = calm ? 10 : 24;
      for (let i = 0; i < dropCount; i++) {
        const rx = ((i * 53 + (calm ? 0 : this.elapsed * 90)) % (w + 40)) - 20;
        const ry = ((i * 37 + (calm ? 0 : this.elapsed * 210)) % (h * 0.36)) + 16;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 6, ry + 13);
        ctx.stroke();
      }
      ctx.restore();
    }

    const counterY = h * 0.72;
    let activeHandoverProgress = null;
    if (this.activeHandover) {
      this.activeHandover.elapsedMs += dt * 1000;
      activeHandoverProgress = computeHandoverProgress(this.activeHandover.elapsedMs, calm);
      if (activeHandoverProgress.drawerCloseT > 0.08 && !this.activeHandover.drawerCloseTriggered) {
        this.activeHandover.drawerCloseTriggered = true;
        this.drawerOpenTarget = 0;
        this.registerPulse = 1;
      }
      if (
        activeHandoverProgress.changeToHandT > 0.85 &&
        !this.activeHandover.changeSparkleTriggered &&
        !calm &&
        this.activeHandover.currency.length > 0
      ) {
        this.activeHandover.changeSparkleTriggered = true;
        this.spawnBurst(this.activeHandover.customerX + 34, counterY - 16, '#facc15', 8);
      }
    }

    // 6. Departing Happy Customers cradling their packed brown paper bag!
    let hasDepartingNearWindow = false;
    for (let i = this.departing.length - 1; i >= 0; i--) {
      const d = this.departing[i];
      d.x += dt * (calm ? 130 : 195);
      d.life -= dt;
      if (d.life <= 0 || d.x > w + 75) {
        this.departing.splice(i, 1);
        continue;
      }
      if (d.x < this.customerTargetX + 88) {
        hasDepartingNearWindow = true;
      }
      ctx.save();
      ctx.globalAlpha = Math.min(1, d.life * 1.45);
      const hop = calm ? 0 : Math.abs(Math.sin(this.elapsed * 12)) * 5;
      drawArticulatedPuppet(ctx, {
        puppet: d.puppet,
        cx: d.x,
        baseY: counterY - hop,
        scale: 0.94,
        expr: 'delighted',
        armPose: 'holding_bag',
        isVip: d.isVip,
        calm,
        elapsed: this.elapsed,
      });
      // Fade departing thank-you bubble cleanly so it never collides with incoming banter
      if (d.life > 0.5 && d.x > this.customerTargetX + 26) {
        this.drawSpeechBubble(ctx, d.x + 20, counterY - 98, d.thanksText, '#ecfdf5', '#047857');
      }
      ctx.restore();
    }

    // 7. Senior Dual-Customer Queue Preview
    if (
      this.state.grade === 'senior' &&
      this.state.phase === 'playing' &&
      this.state.nextOrder
    ) {
      ctx.save();
      ctx.globalAlpha = 0.62;
      drawArticulatedPuppet(ctx, {
        puppet: this.state.nextOrder.puppet,
        cx: 44,
        baseY: counterY,
        scale: 0.72,
        expr: 'neutral',
        armPose: 'waiting',
        isVip: false,
        calm,
        elapsed: this.elapsed,
      });
      ctx.restore();
    }

    // 8. Active Articulated Puppet Customer + Speech Bubble + Handed Banknote
    const activeOrder = this.activeHandover ? this.activeHandover.order : this.state.order;
    if (activeOrder && (this.state.phase === 'playing' || this.state.phase === 'opening')) {
      const speed = calm ? 18 : 9;
      if (!this.activeHandover) {
        this.customerX += (this.customerTargetX - this.customerX) * Math.min(1, dt * speed);
      }
      const expr = this.activeHandover ? 'delighted' : this.resolveExpression();
      const idleBob = calm
        ? 0
        : Math.sin(this.elapsed * (expr === 'delighted' ? 14 : 4.2)) *
          (expr === 'delighted' ? 5 : 2.0);

      const cx = this.activeHandover ? this.activeHandover.customerX : this.customerX;
      const cy = counterY + idleBob;
      const showHandedNote =
        !this.activeHandover && this.shutterProgress < 0.25 && this.state.phase === 'playing';
      const armPose: ArmPose = this.activeHandover
        ? activeHandoverProgress && activeHandoverProgress.changeToHandT < 0.96
          ? 'receiving_change'
          : 'waiting'
        : showHandedNote
          ? 'offering_note'
          : 'waiting';

      ctx.save();
      const sq = calm ? 0 : Math.sin(this.customerSquash * Math.PI) * 0.09;
      ctx.translate(cx, cy);
      ctx.scale(1 + sq, 1 - sq);
      ctx.translate(-cx, -cy);

      drawArticulatedPuppet(ctx, {
        puppet: activeOrder.puppet,
        cx,
        baseY: cy,
        scale: 1,
        expr,
        armPose,
        isVip: activeOrder.isVip,
        calm,
        elapsed: this.elapsed,
        paidCents: activeOrder.paidCents,
        showHandedNote,
      });
      ctx.restore();

      // In-World Speech Bubble (only after customer arrives & departing customer clears)
      if (
        !this.activeHandover &&
        !hasDepartingNearWindow &&
        cx >= this.customerTargetX - 24 &&
        this.state.banterLine &&
        this.shutterProgress < 0.25 &&
        !this.state.guidedRetryActive
      ) {
        this.drawSpeechBubble(ctx, cx + 32, cy - 92, this.state.banterLine, '#ffffff', '#1e1b18');
      }

      // Colorblind-safe Patience Bar
      if (
        !this.activeHandover &&
        (this.state.mode === 'rush' || this.state.guidedRetryActive) &&
        !activeOrder.isTutorial
      ) {
        this.drawPatienceBar(ctx, cx, cy - 114);
      }
    }

    // 9. Wooden Counter Foreground
    ctx.fillStyle = '#b45309';
    ctx.fillRect(0, counterY, w, h - counterY);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(0, counterY, w, 12);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(0, counterY + 12, w, 3);
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, counterY);
    ctx.lineTo(w, counterY);
    ctx.stroke();

    // Bevelled wooden Serving Tray + stitched emerald felt Change Mat
    drawServingTrayAndMat(ctx, counterY, w, this.state.activePerks.includes('golden_vip'));

    // Counter Companion (Spaza Cat / King Protea)
    this.drawCounterCompanion(ctx, w, counterY, calm, mult);

    // Physical Turbo Bell on counter (if perk owned)
    if (this.state.activePerks.includes('turbo_bell')) {
      this.drawTurboBellProp(ctx, w - 122, counterY - 2, calm);
    }

    // Physical Digital Scanner on counter (if perk owned)
    if (this.state.activePerks.includes('auto_calc')) {
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(w - 148, counterY - 16, 22, 16, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(w - 144, counterY - 12, 14, 6);
    }

    // 10. Shelf-to-Tray Snacks, Drawer-to-Mat Currency & Choreographed Handover Bag
    this.updateAndDrawCounterSnacks(ctx, dt, calm);
    this.updateAndDrawCurrency(ctx, dt);
    if (this.activeHandover && activeHandoverProgress) {
      this.drawActiveHandoverLayer(ctx, counterY, activeHandoverProgress, calm);
      if (activeHandoverProgress.done) {
        this.finalizeActiveHandover();
        this.customerX = -85;
      }
    }

    // 11. Animated Brass & Slate Register with Sliding Wooden Drawer
    drawAnimatedRegister(ctx, w - 92, counterY - 38, {
      earningsCents: this.state.dayEarningsCents,
      drawerOpen: this.drawerOpen,
      pulse: this.registerPulse,
      mult,
      calm,
      elapsed: this.elapsed,
      hasMagnetPerk: this.state.activePerks.includes('magnet_till'),
    });

    // 12. Corrugated Metal Roller Shutter (Title / Opening / End-of-Day Ritual)
    if (this.shutterProgress > 0.01) {
      this.drawCorrugatedShutter(ctx, w, h, counterY, calm);
    }

    // 13. Custom Awning Scallops & Sports/Market Bunting (always frames the top!)
    this.drawAwning(ctx, w, calm, mult);

    // Awning Hadeda Companion (if equipped)
    if (this.state.equipped.pet === 'awning_hadeda') {
      this.drawAwningHadeda(ctx, w - 34, 24, calm);
    }

    // 14. Particles & Floating Score Labels
    if (!calm) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.15;
        p.life -= dt * 1.5;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        if (p.shape === 'star') {
          this.drawStar(ctx, p.x, p.y, 4, p.size * 1.5, p.size * 0.65);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.y -= dt * (calm ? 18 : 36);
      f.life -= dt * 0.92;
      if (f.life <= 0) {
        this.floaters.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.min(1, Math.max(0, f.life));
      ctx.font = '800 17px Fredoka, Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#ffffff';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }

    if (this.visualCuePill && this.state.phase === 'playing') {
      this.visualCuePill.life -= dt;
      if (this.visualCuePill.life <= 0) {
        this.visualCuePill = null;
      } else {
        ctx.save();
        ctx.globalAlpha = Math.min(1, this.visualCuePill.life * 2);
        const text = this.visualCuePill.text;
        ctx.font = '700 11px Inter, sans-serif';
        const tw = ctx.measureText(text).width + 18;
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = this.visualCuePill.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(w - tw - 12, 34, tw, 24, 12);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = this.visualCuePill.color;
        ctx.textAlign = 'center';
        ctx.fillText(text, w - tw / 2 - 12, 50);
        ctx.restore();
      }
    }

    ctx.restore();
  }

  private drawRegionalBackdrop(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    dt: number,
    calm: boolean,
    mult: number,
    isSunset: boolean
  ) {
    const theme = this.state.equipped.theme;
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.45);

    if (isSunset || this.state.weather === 'golden_market') {
      sky.addColorStop(0, '#fb923c');
      sky.addColorStop(0.6, '#fde047');
      sky.addColorStop(1, '#fecdd3');
    } else if (this.state.weather === 'rain') {
      sky.addColorStop(0, '#64748b');
      sky.addColorStop(1, '#cbd5e1');
    } else if (!calm && mult >= 5 && this.state.phase === 'playing') {
      sky.addColorStop(0, '#fde047');
      sky.addColorStop(1, '#fdba74');
    } else if (theme === 'soweto_corner') {
      sky.addColorStop(0, '#fed7aa');
      sky.addColorStop(1, '#fef08a');
    } else if (theme === 'durban_beachfront') {
      sky.addColorStop(0, '#38bdf8');
      sky.addColorStop(1, '#bae6fd');
    } else if (theme === 'cape_bokaap') {
      sky.addColorStop(0, '#60a5fa');
      sky.addColorStop(1, '#e0f2fe');
    } else {
      sky.addColorStop(0, '#93c5fd');
      sky.addColorStop(1, '#fef3c7');
    }

    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Drifting clouds
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    this.clouds.forEach(c => {
      if (!calm) {
        c.x += dt * 10 * c.s;
        if (c.x > w + 65) c.x = -65;
      }
      ctx.beginPath();
      ctx.arc(c.x, c.y, 13 * c.s, 0, Math.PI * 2);
      ctx.arc(c.x + 13 * c.s, c.y - 4 * c.s, 16 * c.s, 0, Math.PI * 2);
      ctx.arc(c.x + 27 * c.s, c.y, 12 * c.s, 0, Math.PI * 2);
      ctx.fill();
    });

    // Regional Silhouettes in horizon window (above h * 0.36)
    const horizonY = h * 0.37;

    if (theme === 'highveld_jacaranda') {
      // Jacaranda purple blossoms framing left & right
      ctx.fillStyle = '#a855f7';
      ctx.beginPath();
      ctx.arc(28, horizonY - 8, 34, 0, Math.PI * 2);
      ctx.arc(64, horizonY - 2, 26, 0, Math.PI * 2);
      ctx.arc(w - 30, horizonY - 8, 36, 0, Math.PI * 2);
      ctx.arc(w - 68, horizonY, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c084fc';
      ctx.beginPath();
      ctx.arc(38, horizonY - 14, 18, 0, Math.PI * 2);
      ctx.arc(w - 40, horizonY - 12, 20, 0, Math.PI * 2);
      ctx.fill();

      // Soaring hadeda silhouettes
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.8;
      this.hadedas.forEach(b => {
        if (!calm) {
          b.x += dt * b.speed;
          if (b.x > w + 30) b.x = -30;
        }
        const wing = calm ? 3 : Math.sin(this.elapsed * 8 + b.x) * 4;
        ctx.beginPath();
        ctx.moveTo(b.x - 8, b.y + wing);
        ctx.quadraticCurveTo(b.x - 3, b.y - 3, b.x, b.y);
        ctx.quadraticCurveTo(b.x + 3, b.y - 3, b.x + 8, b.y + wing);
        ctx.stroke();
      });

      // Drifting jacaranda petals
      if (!calm) {
        ctx.fillStyle = 'rgba(192, 132, 252, 0.72)';
        this.petals.forEach(pt => {
          pt.x = (pt.x + pt.vx * dt) % (w + 10);
          pt.y = (pt.y + pt.vy * dt) % (horizonY + 8);
          ctx.beginPath();
          ctx.ellipse(pt.x, pt.y, pt.size, pt.size * 0.55, pt.rot + this.elapsed, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    } else if (theme === 'soweto_corner') {
      // Iconic Orlando Cooling Towers silhouette with painted bands
      const drawTower = (tx: number, bandColor: string) => {
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        ctx.moveTo(tx - 24, horizonY + 4);
        ctx.quadraticCurveTo(tx - 15, horizonY - 22, tx - 18, horizonY - 46);
        ctx.lineTo(tx + 18, horizonY - 46);
        ctx.quadraticCurveTo(tx + 15, horizonY - 22, tx + 24, horizonY + 4);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = bandColor;
        ctx.fillRect(tx - 17, horizonY - 30, 34, 12);
      };
      drawTower(w * 0.24, '#ea580c');
      drawTower(w * 0.36, '#eab308');
      // Distant warm roofs
      ctx.fillStyle = '#b45309';
      ctx.fillRect(w * 0.62, horizonY - 16, 48, 20);
      ctx.fillStyle = '#0f766e';
      ctx.fillRect(w * 0.73, horizonY - 22, 54, 26);
    } else if (theme === 'cape_bokaap') {
      // Iconic Table Mountain silhouette + white tablecloth cloud
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.moveTo(w * 0.1, horizonY + 4);
      ctx.lineTo(w * 0.28, horizonY - 48);
      ctx.lineTo(w * 0.68, horizonY - 48);
      ctx.lineTo(w * 0.86, horizonY + 4);
      ctx.closePath();
      ctx.fill();
      // Tablecloth cloud
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.beginPath();
      ctx.roundRect(w * 0.27, horizonY - 52, w * 0.42, 11, 6);
      ctx.fill();
      // Jewel-toned Bo-Kaap house tops
      const bkColors = ['#ec4899', '#14b8a6', '#f59e0b', '#8b5cf6', '#22c55e'];
      bkColors.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(14 + i * 38, horizonY - 14, 34, 18);
      });
    } else if (theme === 'durban_beachfront') {
      // Turquoise Indian Ocean strip + gentle waves
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(0, horizonY - 18, w, 24);
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 5; i++) {
        const wx = ((i * 120 + (calm ? 0 : this.elapsed * 22)) % (w + 60)) - 30;
        ctx.beginPath();
        ctx.moveTo(wx, horizonY - 9);
        ctx.lineTo(wx + 32, horizonY - 9);
        ctx.stroke();
      }
      // Swaying Palm Trees left & right
      const drawPalm = (px: number, lean: number) => {
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(px, horizonY + 4);
        ctx.quadraticCurveTo(px + lean * 0.5, horizonY - 22, px + lean, horizonY - 44);
        ctx.stroke();
        ctx.fillStyle = '#15803d';
        for (let a = 0; a < 5; a++) {
          const ang = -Math.PI + (a * Math.PI) / 4;
          ctx.beginPath();
          ctx.ellipse(
            px + lean + Math.cos(ang) * 14,
            horizonY - 44 + Math.sin(ang) * 8,
            15,
            5,
            ang,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      };
      drawPalm(36, 14);
      drawPalm(w - 36, -14);
    }
  }

  private drawShopInterior(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    calm: boolean,
    mult: number
  ) {
    const theme = this.state.equipped.theme;
    const wallTop = h * 0.36;
    const wallColors: Record<string, { main: string; trim: string }> = {
      highveld_jacaranda: { main: '#fde68a', trim: '#f59e0b' },
      soweto_corner: { main: '#fed7aa', trim: '#ea580c' },
      cape_bokaap: { main: '#fce7f3', trim: '#ec4899' },
      durban_beachfront: { main: '#fef9c3', trim: '#06b6d4' },
    };
    const wc = wallColors[theme] || wallColors.highveld_jacaranda;

    ctx.fillStyle = wc.main;
    ctx.fillRect(0, wallTop, w, h * 0.36);
    ctx.fillStyle = wc.trim;
    ctx.fillRect(0, wallTop, w, 5);

    // Warm interior pendant lamp glow during Thursday Rain or Golden Market
    if (this.state.weather === 'rain' || this.state.weather === 'golden_market') {
      const grad = ctx.createRadialGradient(w * 0.5, wallTop + 20, 8, w * 0.5, wallTop + 40, w * 0.42);
      grad.addColorStop(0, 'rgba(254, 240, 138, 0.45)');
      grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, wallTop, w, h * 0.36);
    }

    // Physical Shaded Awning Perk Prop: Potted Protea & Strelitzia Veranda Plants
    if (this.state.activePerks.includes('patient_queue')) {
      const drawPlant = (px: number) => {
        ctx.fillStyle = '#c2410c';
        ctx.strokeStyle = '#1e1b18';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(px - 8, h * 0.72 - 14, 16, 14, 3);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.ellipse(px - 6, h * 0.72 - 22, 5, 11, -0.4, 0, Math.PI * 2);
        ctx.ellipse(px + 6, h * 0.72 - 22, 5, 11, 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.arc(px, h * 0.72 - 28, 4.5, 0, Math.PI * 2);
        ctx.fill();
      };
      drawPlant(16);
      drawPlant(w - 16);
    }

    // Physical Hot Vetkoek Oven Prop (glowing fryer + steam curls!)
    if (this.state.activePerks.includes('hot_oven')) {
      const ox = 22;
      const oy = h * 0.53;
      ctx.fillStyle = '#991b1b';
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(ox, oy, 46, 32, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.roundRect(ox + 6, oy + 7, 34, 16, 4);
      ctx.fill();
      // Rising steam wisps
      if (!calm) {
        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.lineWidth = 2;
        for (let s = 0; s < 3; s++) {
          const sx = ox + 12 + s * 11;
          const sy = oy - 4 - ((this.elapsed * 18 + s * 7) % 16);
          ctx.beginPath();
          ctx.arc(sx, sy, 3.5, 0, Math.PI);
          ctx.stroke();
        }
      }
    }

    // Physical Fever Sign Marquee (if streak_igniter perk owned)
    const boardX = w - 122;
    const boardY = wallTop + 14;
    if (this.state.activePerks.includes('streak_igniter')) {
      ctx.fillStyle = mult >= 3 ? '#ea580c' : '#7c2d12';
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(boardX, boardY - 17, 102, 15, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.font = '800 8px Fredoka, Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★ FEVER MARQUEE ★', boardX + 51, boardY - 7);
    }

    // Chalkboard Menu Sign (positioned cleanly above cash register)
    ctx.fillStyle = '#1c3d2e';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(boardX, boardY - 12, 102, 38, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef9c3';
    ctx.font = '700 8.5px Fredoka, Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MZANSI TUCKSHOP', boardX + 51, boardY);
    ctx.fillStyle = '#86efac';
    ctx.font = '600 7.5px Inter, sans-serif';
    ctx.fillText('VETKOEK • PIE • FRESH!', boardX + 51, boardY + 14);

    // Snack Shelf positioned cleanly away from Senior queued customer
    const shelfX = this.state.grade === 'senior' ? Math.max(106, w * 0.19) : 80;
    const shelfY = h * 0.49;
    ctx.fillStyle = '#b45309';
    ctx.fillRect(shelfX, shelfY, Math.min(112, w * 0.21), 5);
    const jarColors = ['#ef4444', '#22c55e', '#3b82f6', '#f97316'];
    for (let i = 0; i < 4; i++) {
      const jx = shelfX + 5 + i * 25;
      const jy = shelfY - 17;
      ctx.fillStyle = jarColors[i];
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(jx, jy, 15, 17, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff8ed';
      ctx.fillRect(jx + 3, jy + 5, 9, 4);
    }
  }

  private drawAwning(ctx: CanvasRenderingContext2D, w: number, calm: boolean, mult: number) {
    const style = this.state.equipped.awning;
    const stripeW = 28;
    const stripes = Math.ceil(w / stripeW);

    for (let i = 0; i < stripes; i++) {
      let fill = i % 2 === 0 ? '#e85d2a' : '#fff8ed';
      if (style === 'protea_gold') {
        fill = i % 2 === 0 ? '#047857' : '#facc15';
      } else if (style === 'sunset_stripes') {
        const pal = ['#e11d48', '#f97316', '#facc15'];
        fill = pal[i % pal.length];
      } else if (style === 'ndebele_art') {
        fill = '#ffffff';
      }

      ctx.fillStyle = fill;
      ctx.fillRect(i * stripeW, 0, stripeW, 20);
      ctx.beginPath();
      ctx.arc(i * stripeW + stripeW / 2, 20, stripeW / 2, 0, Math.PI);
      ctx.fill();

      if (style === 'ndebele_art') {
        // Authentic bold geometric Ndebele motif
        ctx.strokeStyle = '#1e1b18';
        ctx.lineWidth = 2;
        ctx.strokeRect(i * stripeW, 0, stripeW, 20);
        const triColors = ['#2563eb', '#f59e0b', '#dc2626', '#10b981'];
        ctx.fillStyle = triColors[i % triColors.length];
        ctx.beginPath();
        ctx.moveTo(i * stripeW + 3, 18);
        ctx.lineTo(i * stripeW + stripeW / 2, 4);
        ctx.lineTo(i * stripeW + stripeW - 3, 18);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Sports Day / Friday Market / Fever 3x+ Swaying Pennants
    const showPennants =
      this.state.weather === 'sports' ||
      this.state.weather === 'golden_market' ||
      (!calm && mult >= 3 && this.state.phase === 'playing');

    if (showPennants) {
      const pennantColors = ['#f59e0b', '#10b981', '#ef4444', '#3b82f6'];
      for (let i = 0; i < Math.floor(w / 42); i++) {
        const px = 20 + i * 42;
        const sway = calm ? 0 : Math.sin(this.elapsed * 4.5 + i) * 3;
        ctx.fillStyle = pennantColors[i % pennantColors.length];
        ctx.beginPath();
        ctx.moveTo(px - 9, 25);
        ctx.lineTo(px + 9, 25);
        ctx.lineTo(px + sway, 40);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  private drawCorrugatedShutter(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    counterY: number,
    calm: boolean
  ) {
    const insetX = Math.min(84, w * 0.12);
    const shutterW = w - insetX * 2;
    const topY = h * 0.33;
    const fullH = counterY - topY;
    const curH = Math.max(0, fullH * this.shutterProgress);

    ctx.save();
    // Flanking tuckshop storefront pillars framing the shutter
    ctx.fillStyle = '#d97706';
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = 2.5;
    ctx.fillRect(0, topY, insetX, fullH);
    ctx.fillRect(w - insetX, topY, insetX, fullH);
    ctx.strokeRect(0, topY, insetX, fullH);
    ctx.strokeRect(w - insetX, topY, insetX, fullH);

    // Shutter metallic gradient body
    const grad = ctx.createLinearGradient(0, topY, 0, topY + curH);
    grad.addColorStop(0, '#64748b');
    grad.addColorStop(0.5, '#94a3b8');
    grad.addColorStop(1, '#475569');
    ctx.fillStyle = grad;
    ctx.fillRect(insetX, topY, shutterW, curH);
    ctx.strokeRect(insetX, topY, shutterW, curH);

    // Horizontal corrugated slats
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.lineWidth = 2;
    for (let y = topY + 10; y < topY + curH - 6; y += 11) {
      ctx.beginPath();
      ctx.moveTo(insetX, y);
      ctx.lineTo(insetX + shutterW, y);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.beginPath();
      ctx.moveTo(insetX, y + 2);
      ctx.lineTo(insetX + shutterW, y + 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
    }

    // Bottom heavy metal rail + pull handle
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(insetX, topY + curH - 8, shutterW, 9);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(w / 2 - 26, topY + curH - 6, 52, 6, 3);
    ctx.stroke();

    // Street-art painted shop title & swinging CLOSED/SUNSET sign on shutter
    if (curH > 72) {
      ctx.save();
      ctx.textAlign = 'center';
      const titleSize = Math.max(18, Math.min(26, Math.floor(shutterW * 0.095)));
      ctx.font = `700 ${titleSize}px Fredoka, Inter, sans-serif`;
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#1e1b18';
      ctx.strokeText('TUCKSHOP RUSH', w / 2, topY + curH * 0.44, shutterW - 16);
      ctx.fillStyle = '#fde047';
      ctx.fillText('TUCKSHOP RUSH', w / 2, topY + curH * 0.44, shutterW - 16);

      const sway = calm ? 0 : Math.sin(this.elapsed * 2.2) * 0.06;
      ctx.translate(w / 2, topY + curH * 0.58);
      ctx.rotate(sway);
      ctx.fillStyle = this.state.phase === 'title' ? '#e85d2a' : '#0f766e';
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-60, 0, 120, 26, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 11px Fredoka, Inter, sans-serif';
      ctx.fillText(
        this.state.phase === 'title' ? 'CLOSED • SUNRISE' : 'COUNTING RENT...',
        0,
        17
      );
      ctx.restore();
    }

    ctx.restore();
  }

  private drawCounterCompanion(
    ctx: CanvasRenderingContext2D,
    w: number,
    counterY: number,
    calm: boolean,
    mult: number
  ) {
    const pet = this.state.equipped.pet;
    if (pet === 'spaza_cat') {
      const cx = w - 134;
      const cy = counterY + 2;
      const breathe = calm ? 0 : Math.sin(this.elapsed * 3) * 1.2;
      const tailWag = calm ? 0 : Math.sin(this.elapsed * (mult >= 2 ? 9 : 2.5)) * 6;

      ctx.save();
      // Curled ginger tail
      ctx.strokeStyle = '#ea580c';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + 12, cy - 3);
      ctx.quadraticCurveTo(cx + 22, cy - 10 + tailWag, cx + 18, cy - 16 + tailWag);
      ctx.stroke();
      // Cat curled body
      ctx.fillStyle = '#f97316';
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy - 5, 16, 9 + breathe * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Cat head & ears
      ctx.beginPath();
      ctx.arc(cx - 10, cy - 12, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 16, cy - 18);
      ctx.lineTo(cx - 14, cy - 25);
      ctx.lineTo(cx - 10, cy - 19);
      ctx.moveTo(cx - 8, cy - 19);
      ctx.lineTo(cx - 4, cy - 25);
      ctx.lineTo(cx - 2, cy - 17);
      ctx.fill();
      ctx.stroke();
      // Happy closed cat eyes
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx - 13, cy - 12, 2, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.arc(cx - 7, cy - 12, 2, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
      ctx.restore();
    } else if (pet === 'king_protea') {
      const px = w - 132;
      const py = counterY + 2;
      ctx.save();
      ctx.fillStyle = '#c2410c';
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(px - 10, py - 14, 20, 15, 3);
      ctx.fill();
      ctx.stroke();
      // Crown of pink King Protea petals
      ctx.fillStyle = '#fb7185';
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.ellipse(px + i * 4, py - 21 + Math.abs(i) * 1.5, 4, 9, i * 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(px, py - 21, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawAwningHadeda(ctx: CanvasRenderingContext2D, x: number, y: number, calm: boolean) {
    const bob = calm ? 0 : Math.sin(this.elapsed * 3.5) * 1.5;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.fillStyle = '#64748b';
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 7, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-9, -7, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Signature curved hadeda beak
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-13, -7);
    ctx.quadraticCurveTo(-22, -6, -24, 1);
    ctx.stroke();
    ctx.restore();
  }

  private drawTurboBellProp(ctx: CanvasRenderingContext2D, x: number, y: number, calm: boolean) {
    const jiggle = !calm && this.bellRingTimer > 0 ? Math.sin(this.elapsed * 40) * 3 : 0;
    ctx.save();
    ctx.translate(x + jiggle, y);
    ctx.fillStyle = '#1e1b18';
    ctx.fillRect(-10, -3, 20, 4);
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, -3, 9, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#92400e';
    ctx.fillRect(-2, -14, 4, 3);
    ctx.restore();
  }

  private drawSpeechBubble(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    text: string,
    bg: string,
    border: string
  ) {
    ctx.save();
    const isNarrow = this.width < 420;
    ctx.font = `700 ${isNarrow ? 9.5 : 10.5}px Inter, sans-serif`;
    const maxW = isNarrow ? Math.min(138, this.width * 0.41) : 185;
    const tw = Math.min(maxW, ctx.measureText(text).width + 16);
    const bx = Math.max(8, Math.min(this.width - tw - 10, x));
    const by = Math.max(28, y + (isNarrow ? 12 : 0));

    ctx.fillStyle = bg;
    ctx.strokeStyle = border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, tw, isNarrow ? 21 : 24, 10);
    ctx.fill();
    ctx.stroke();

    // Speech pointer tail
    ctx.beginPath();
    ctx.moveTo(bx + 8, by + (isNarrow ? 20 : 23));
    ctx.lineTo(bx + 2, by + (isNarrow ? 26 : 30));
    ctx.lineTo(bx + 15, by + (isNarrow ? 20 : 23));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1e1b18';
    ctx.textAlign = 'left';
    ctx.fillText(text, bx + 8, by + (isNarrow ? 13.5 : 15.5), tw - 14);
    ctx.restore();
  }

  private drawPatienceBar(ctx: CanvasRenderingContext2D, cx: number, barY: number) {
    const barW = 76;
    const barX = cx - barW / 2;

    if (this.state.guidedRetryActive) {
      ctx.fillStyle = '#0284c7';
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(barX - 6, barY - 4, barW + 12, 18, 9);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 9px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⏸ PAUSED', cx, barY + 8);
      return;
    }

    const p = Math.max(0, Math.min(1, this.state.patience));
    ctx.fillStyle = '#1e1b18';
    ctx.beginPath();
    ctx.roundRect(barX - 2, barY - 2, barW + 4, 12, 6);
    ctx.fill();

    ctx.fillStyle = p > 0.55 ? '#22c55e' : p > 0.25 ? '#f59e0b' : '#ef4444';
    ctx.beginPath();
    ctx.roundRect(barX, barY, Math.max(0, barW * p), 8, 4);
    ctx.fill();

    ctx.strokeStyle = 'rgba(30,27,24,0.45)';
    ctx.lineWidth = 1.2;
    for (const frac of [0.25, 0.5, 0.75]) {
      const tx = barX + barW * frac;
      ctx.beginPath();
      ctx.moveTo(tx, barY);
      ctx.lineTo(tx, barY + 8);
      ctx.stroke();
    }
  }

  private updateAndDrawCounterSnacks(ctx: CanvasRenderingContext2D, dt: number, calm: boolean) {
    for (const s of this.counterSnacks) {
      if (!s.landed) {
        if (s.delay > 0) {
          s.delay -= dt;
          continue;
        }
        s.t = Math.min(1, s.t + dt / s.duration);
        if (s.t >= 1) {
          s.landed = true;
          if (!calm) {
            s.scaleX = 1.25;
            s.scaleY = 0.76;
          }
        }
      } else {
        s.scaleX += (1 - s.scaleX) * Math.min(1, dt * 14);
        s.scaleY += (1 - s.scaleY) * Math.min(1, dt * 14);
      }

      const ease = 1 - Math.pow(1 - s.t, 3);
      const x = s.startX + (s.targetX - s.startX) * ease;
      const arc = s.landed ? 0 : Math.sin(s.t * Math.PI) * 40;
      const y = s.startY + (s.targetY - s.startY) * ease - arc;

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(s.scaleX, s.scaleY);
      blitCelSnack(ctx, this.spriteCache, s.itemId, 28, this.dpr);
      ctx.restore();
    }
  }

  private updateAndDrawCurrency(ctx: CanvasRenderingContext2D, dt: number) {
    for (const c of this.flyingCurrency) {
      if (!c.settled) {
        c.t = Math.min(1, c.t + dt / c.duration);
        if (c.t >= 1) {
          c.settled = true;
          c.bouncePhase = 1;
        }
      } else if (c.bouncePhase > 0) {
        c.bouncePhase = Math.max(0, c.bouncePhase - dt * 5);
      }

      const ease = 1 - Math.pow(1 - c.t, 3);
      const x = c.startX + (c.targetX - c.startX) * ease;
      const arc = c.isCoin ? Math.sin(c.t * Math.PI) * 48 : Math.sin(c.t * Math.PI) * 14;
      const y = c.startY + (c.targetY - c.startY) * ease - arc;
      const squash = c.settled && !this.state.calmMode ? Math.sin(c.bouncePhase * Math.PI) * 0.22 : 0;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(c.rotation);
      ctx.scale(1 + squash, 1 - squash);

      if (c.isCoin) {
        const radius = c.denomCents === 500 ? 11.5 : c.denomCents === 50 ? 8.5 : 10;
        blitCelCoin(ctx, this.spriteCache, c.denomCents, radius, this.dpr);
      } else {
        blitCelBanknote(ctx, this.spriteCache, c.denomCents, 30, 16, this.dpr);
      }
      ctx.restore();
    }

    // Reverse arc for Undo / Clear tokens returning into the cash drawer
    for (let i = this.returningTokens.length - 1; i >= 0; i--) {
      const rt = this.returningTokens[i];
      rt.t = Math.min(1, rt.t + dt / rt.duration);
      if (rt.t >= 1) {
        this.returningTokens.splice(i, 1);
        continue;
      }
      const ease = rt.t * rt.t;
      const x = rt.startX + (rt.targetX - rt.startX) * ease;
      const arc = Math.sin(rt.t * Math.PI) * 26;
      const y = rt.startY + (rt.targetY - rt.startY) * ease - arc;
      ctx.save();
      ctx.globalAlpha = 1 - rt.t * 0.65;
      ctx.translate(x, y);
      if (rt.isCoin) {
        blitCelCoin(ctx, this.spriteCache, rt.denomCents, 9.5, this.dpr);
      } else {
        blitCelBanknote(ctx, this.spriteCache, rt.denomCents, 28, 15, this.dpr);
      }
      ctx.restore();
    }
  }

  private drawActiveHandoverLayer(
    ctx: CanvasRenderingContext2D,
    counterY: number,
    hp: ReturnType<typeof computeHandoverProgress>,
    calm: boolean
  ) {
    const ho = this.activeHandover;
    if (!ho) return;

    const bagX = Math.max(88, Math.min(118, this.width * 0.25));
    const bagY = counterY + 22;

    // Bag impact squash as snacks hop inside
    let bagSquash = 0;
    if (!calm) {
      ho.snacks.forEach((_, idx) => {
        const pt = hp.itemPackT(idx, ho.snacks.length);
        if (pt > 0.72 && pt < 1) {
          bagSquash = Math.max(bagSquash, Math.sin(((pt - 0.72) / 0.28) * Math.PI));
        }
      });
    }

    // 1. Draw kraft paper bag popping open -> crimping closed
    drawPaperBag(ctx, bagX, bagY, {
      scale: 0.7 + Math.min(0.3, hp.bagOpenT * 0.35),
      openProgress: hp.bagOpenT * (1 - hp.bagCrimpT),
      squash: bagSquash,
      crimpedClosed: hp.bagCrimpT > 0.4,
    });

    // 2. Snacks hop sequentially from tray into the open kraft bag mouth
    ho.snacks.forEach((sn, idx) => {
      const pt = hp.itemPackT(idx, ho.snacks.length);
      if (pt >= 1) return;
      const sx = sn.x + (bagX - sn.x) * pt;
      const hopArc = Math.sin(pt * Math.PI) * 34;
      const sy = sn.y + (bagY - 22 - sn.y) * pt - hopArc;
      const sc = 1 - pt * 0.38;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(sc, sc);
      blitCelSnack(ctx, this.spriteCache, sn.itemId, 26, this.dpr);
      ctx.restore();
    });

    // 3. Customer's handed banknote sweeps into the open register drawer
    if (hp.noteToTillT < 1) {
      const mouth = this.getDrawerMouth();
      const noteStartX = ho.customerX + 38;
      const noteStartY = counterY - 16;
      const nx = noteStartX + (mouth.x - noteStartX) * hp.noteToTillT;
      const ny = noteStartY + (mouth.y - noteStartY) * hp.noteToTillT - Math.sin(hp.noteToTillT * Math.PI) * 28;
      ctx.save();
      ctx.translate(nx, ny);
      ctx.rotate(-0.12 + hp.noteToTillT * 0.3);
      ctx.scale(1 - hp.noteToTillT * 0.35, 1 - hp.noteToTillT * 0.35);
      blitCelBanknote(ctx, this.spriteCache, ho.order.paidCents, 34, 18, this.dpr);
      ctx.restore();
    }

    // 4. Change coins & notes arc from felt mat into customer's outstretched palm
    if (hp.changeToHandT < 1 && ho.currency.length > 0) {
      const palmX = ho.customerX + 35;
      const palmY = counterY - 16;
      ho.currency.forEach((tok, idx) => {
        const localT = Math.max(0, Math.min(1, hp.changeToHandT * 1.15 - idx * 0.04));
        const cx = tok.x + (palmX - tok.x) * localT;
        const cy = tok.y + (palmY - tok.y) * localT - Math.sin(localT * Math.PI) * 32;
        ctx.save();
        ctx.translate(cx, cy);
        if (tok.isCoin) {
          blitCelCoin(ctx, this.spriteCache, tok.denomCents, 10, this.dpr);
        } else {
          blitCelBanknote(ctx, this.spriteCache, tok.denomCents, 28, 15, this.dpr);
        }
        ctx.restore();
      });
    }
  }

  private drawStar(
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
}
