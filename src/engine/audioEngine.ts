import { formatRand } from './mathEngine';
import type { CustomerOrder, LanguageCode } from './types';

export type MusicMood = 'off' | 'title' | 'base' | 'fever2' | 'fever3' | 'guided';

// Pentatonic C-major / A-minor highveld marimba frequencies
const MARIMBA_LEAD = [
  523.25, 0, 659.25, 587.33, 783.99, 0, 659.25, 523.25,
  587.33, 0, 659.25, 783.99, 880.0, 0, 783.99, 659.25,
];
const MARIMBA_BASS = [
  130.81, 0, 0, 196.0, 146.83, 0, 196.0, 0,
  174.61, 0, 0, 196.0, 164.81, 0, 196.0, 0,
];
const KALIMBA_TITLE = [
  523.25, 0, 659.25, 0, 783.99, 0, 659.25, 0,
  587.33, 0, 783.99, 0, 659.25, 0, 0, 0,
];
const HIGH_SPARKLE = [
  0, 0, 1046.5, 0, 0, 1174.66, 0, 1318.51,
  0, 0, 1046.5, 0, 1318.51, 0, 1567.98, 0,
];

class AudioEngine {
  private ctx: AudioContext | null = null;
  private musicBus: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private stepTimer: number | null = null;
  private stepIndex = 0;

  public muted = false;
  public musicEnabled = true;
  private mood: MusicMood = 'off';
  private calmMode = false;

  private ensureCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctor) {
        this.ctx = new Ctor();
        this.musicFilter = this.ctx.createBiquadFilter();
        this.musicFilter.type = 'lowpass';
        this.musicFilter.frequency.value = 3800;

        this.musicBus = this.ctx.createGain();
        this.musicBus.gain.value = 0.28;

        this.musicFilter.connect(this.musicBus);
        this.musicBus.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureCtx();
  }

  public setMusicMood(nextMood: MusicMood, calmMode: boolean) {
    this.mood = nextMood;
    this.calmMode = calmMode;

    if (this.musicFilter && this.ctx) {
      const targetFreq =
        nextMood === 'guided' ? 680 : calmMode || nextMood === 'title' ? 1800 : 4200;
      this.musicFilter.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.14);
    }

    if (this.muted || !this.musicEnabled || nextMood === 'off') {
      this.stopSequencer();
      return;
    }

    if (this.stepTimer === null && typeof window !== 'undefined') {
      // ~108 BPM sixteenth-ish groove (275ms per eighth note)
      this.stepTimer = window.setInterval(() => this.tickMusic(), 265);
    }
  }

  public stopSequencer() {
    if (this.stepTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
  }

  private playMarimbaNote(freq: number, gainVal: number, dur = 0.24) {
    const ctx = this.ctx;
    if (!ctx || !this.musicFilter || ctx.state !== 'running') return;
    const now = ctx.currentTime;

    // Warm wooden bar fundamental
    const osc1 = ctx.createOscillator();
    const g1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    g1.gain.setValueAtTime(0.001, now);
    g1.gain.linearRampToValueAtTime(gainVal, now + 0.008);
    g1.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc1.connect(g1);
    g1.connect(this.musicFilter);
    osc1.start(now);
    osc1.stop(now + dur + 0.02);

    // Classic rosewood 4th-harmonic overtone
    const osc2 = ctx.createOscillator();
    const g2 = ctx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 3.98, now);
    g2.gain.setValueAtTime(gainVal * 0.22, now);
    g2.gain.exponentialRampToValueAtTime(0.0006, now + dur * 0.35);
    osc2.connect(g2);
    g2.connect(this.musicFilter);
    osc2.start(now);
    osc2.stop(now + dur * 0.4);
  }

  private playShaker(gainVal: number) {
    const ctx = this.ctx;
    if (!ctx || !this.musicFilter || ctx.state !== 'running') return;
    const bufSize = Math.floor(ctx.sampleRate * 0.032);
    const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 5200;

    const g = ctx.createGain();
    g.gain.value = gainVal;
    src.connect(hp);
    hp.connect(g);
    g.connect(this.musicFilter);
    src.start();
  }

  private tickMusic() {
    if (this.muted || !this.musicEnabled || this.mood === 'off') {
      this.stopSequencer();
      return;
    }
    if (!this.ctx || this.ctx.state !== 'running') return;

    const i = this.stepIndex % 16;
    this.stepIndex += 1;

    if (this.mood === 'title') {
      const note = KALIMBA_TITLE[i];
      if (note) this.playMarimbaNote(note, 0.14, 0.34);
      return;
    }

    if (this.mood === 'guided') {
      // Soft calm root pad pulse without percussion
      if (i % 4 === 0) {
        const note = i % 8 === 0 ? 261.63 : 329.63;
        this.playMarimbaNote(note, 0.12, 0.45);
      }
      return;
    }

    // Active Gameplay Groove
    const lead = MARIMBA_LEAD[i];
    if (lead) {
      this.playMarimbaNote(lead, this.calmMode ? 0.12 : 0.17, 0.22);
    }

    if (!this.calmMode) {
      if (i % 2 === 1) this.playShaker(this.mood === 'fever3' ? 0.065 : 0.038);

      if (this.mood === 'fever2' || this.mood === 'fever3') {
        const bass = MARIMBA_BASS[i];
        if (bass) this.playMarimbaNote(bass, 0.22, 0.28);
      }

      if (this.mood === 'fever3') {
        const high = HIGH_SPARKLE[i];
        if (high) this.playMarimbaNote(high, 0.11, 0.18);
        if (i === 4 || i === 12) this.playShaker(0.11);
      }
    }
  }

  private tone(
    freq: number,
    dur: number,
    type: OscillatorType = 'sine',
    gainVal = 0.11,
    delay = 0
  ) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(gainVal, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  private noiseBurst(dur: number, filterFreq: number, gainVal: number, delay = 0) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const bufSize = Math.max(64, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = filterFreq;
    bp.Q.value = 1.8;

    const g = ctx.createGain();
    g.gain.setValueAtTime(gainVal, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    src.start(now);
  }

  // --- Rich Layered Foley SFX ---
  shutterRoll(opening: boolean) {
    if (this.muted) return;
    for (let i = 0; i < 9; i++) {
      const pitch = opening ? 320 + i * 48 : 680 - i * 42;
      this.noiseBurst(0.045, pitch * 2.5, 0.08, i * 0.065);
      this.tone(pitch, 0.04, 'square', 0.032, i * 0.065);
    }
    // Latch thunk at end
    this.tone(opening ? 190 : 120, 0.14, 'triangle', 0.14, 0.6);
  }

  schoolBell() {
    if (this.muted) return;
    for (let i = 0; i < 6; i++) {
      const t = i * 0.055;
      this.tone(1480, 0.12, 'triangle', 0.09, t);
      this.tone(2217, 0.1, 'sine', 0.06, t);
    }
  }

  drawerClunk() {
    if (this.muted) return;
    this.noiseBurst(0.07, 900, 0.09, 0);
    this.tone(180, 0.09, 'triangle', 0.12, 0.03);
  }

  paperBag() {
    if (this.muted) return;
    this.noiseBurst(0.11, 2400, 0.08, 0.04);
  }

  rentStamp() {
    if (this.muted) return;
    this.tone(110, 0.14, 'triangle', 0.18, 0);
    this.noiseBurst(0.06, 600, 0.12, 0);
    this.tone(523.25, 0.16, 'triangle', 0.11, 0.1);
    this.tone(783.99, 0.24, 'sine', 0.12, 0.18);
  }

  coinTick(step: number) {
    const f = 780 + Math.min(step, 14) * 45;
    this.tone(f, 0.055, 'triangle', 0.07);
  }

  stickerUnlock() {
    [659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
      this.tone(f, 0.18, 'triangle', 0.12, i * 0.07)
    );
  }

  coin(denomCents: number) {
    if (denomCents <= 500) {
      const base = 920 + (denomCents / 50) * 42;
      this.tone(base, 0.08, 'triangle', 0.1);
      this.tone(base * 1.52, 0.06, 'sine', 0.06, 0.025);
    } else {
      // Crisp banknote paper snap
      this.noiseBurst(0.045, 3100, 0.08, 0);
      this.tone(390 + Math.min(280, denomCents / 50), 0.055, 'sine', 0.07);
    }
  }

  undo() {
    this.tone(310, 0.07, 'sine', 0.07);
  }

  kaching(streak: number) {
    this.drawerClunk();
    this.paperBag();
    const boost = Math.min(streak, 8) * 32;
    this.tone(659 + boost, 0.1, 'triangle', 0.12, 0.02);
    this.tone(880 + boost, 0.12, 'triangle', 0.12, 0.07);
    this.tone(1318 + boost, 0.2, 'sine', 0.14, 0.13);
  }

  guidedComplete() {
    this.paperBag();
    this.tone(523, 0.11, 'sine', 0.11, 0);
    this.tone(659, 0.12, 'sine', 0.11, 0.07);
    this.tone(784, 0.18, 'triangle', 0.12, 0.14);
  }

  guidedNudge() {
    this.tone(330, 0.12, 'triangle', 0.09, 0);
    this.tone(294, 0.16, 'sine', 0.08, 0.09);
  }

  walkout() {
    this.tone(220, 0.16, 'sawtooth', 0.07, 0);
    this.tone(165, 0.22, 'sawtooth', 0.07, 0.11);
  }

  dayWin() {
    [523, 659, 784, 1046].forEach((f, i) =>
      this.tone(f, 0.18, 'triangle', 0.12, i * 0.08)
    );
  }

  perk() {
    this.tone(587, 0.1, 'sine', 0.11, 0);
    this.tone(880, 0.17, 'triangle', 0.13, 0.07);
  }

  speakOrder(order: CustomerOrder, lang: LanguageCode) {
    if (this.muted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const parts = order.lines.map(
        l => `${l.qty} ${l.item.name} at ${formatRand(l.unitPriceCents).replace('R', 'Rand ')}`
      );
      const paidSpoken = formatRand(order.paidCents).replace('R', 'Rand ');
      const text = `${order.puppet.name} wants ${parts.join(' and ')}, and pays ${paidSpoken}.`;
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = lang === 'af' ? 'af-ZA' : lang === 'zu' ? 'zu-ZA' : 'en-ZA';
      utter.rate = 0.94;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore unsupported speech engines
    }
  }
}

export const sound = new AudioEngine();
