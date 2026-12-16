import type { AcousticZoneType } from './types';

export class SoundEffectsEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private masterFilter: BiquadFilterNode | null = null;
  private masterInput: GainNode | null = null;
  private wetGain: GainNode | null = null;
  private echoFeedback: GainNode | null = null;
  private echoDelay: DelayNode | null = null;
  private currentZone: AcousticZoneType = 'plaza';
  private enabled = true;
  private volume = 0.5;

  public setEnabled(val: boolean) {
    this.enabled = val;
    this.applyMasterGain();
  }

  public setVolume(vol01: number) {
    const safe = Number.isFinite(vol01) ? Math.max(0, Math.min(1, vol01)) : 0.5;
    this.volume = safe;
    this.applyMasterGain();
  }

  private applyMasterGain() {
    if (!this.ctx || !this.masterInput) return;
    const target = this.enabled ? Math.max(0.0001, this.volume * 1.4) : 0.0001;
    try {
      this.masterInput.gain.setTargetAtTime(target, this.ctx.currentTime, 0.04);
    } catch {
      this.masterInput.gain.value = target;
    }
  }

  public unlock() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  public setAcousticZone(zone: AcousticZoneType) {
    if (this.currentZone === zone) return;
    this.currentZone = zone;
    if (!this.ctx || !this.masterFilter || !this.wetGain || !this.echoDelay || !this.echoFeedback) {
      return;
    }
    const now = this.ctx.currentTime;
    // Acoustic space character:
    // plaza  -> open crisp air reflection
    // castle -> grand luminous hall reverb
    // cozy   -> warm muffled fireside / cocoa nook
    // pine   -> dampened soft forest canopy
    let cutoff = 11500;
    let wet = 0.12;
    let delaySec = 0.085;
    let feedback = 0.22;
    if (zone === 'castle') {
      cutoff = 14500;
      wet = 0.34;
      delaySec = 0.165;
      feedback = 0.38;
    } else if (zone === 'cozy') {
      cutoff = 2900;
      wet = 0.07;
      delaySec = 0.05;
      feedback = 0.14;
    } else if (zone === 'pine') {
      cutoff = 2100;
      wet = 0.1;
      delaySec = 0.11;
      feedback = 0.18;
    }
    try {
      this.masterFilter.frequency.setTargetAtTime(cutoff, now, 0.28);
      this.wetGain.gain.setTargetAtTime(wet, now, 0.28);
      this.echoDelay.delayTime.setTargetAtTime(delaySec, now, 0.28);
      this.echoFeedback.gain.setTargetAtTime(feedback, now, 0.28);
    } catch {
      this.masterFilter.frequency.value = cutoff;
      this.wetGain.gain.value = wet;
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      try {
        const ctx = new AudioCtx();
        const input = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 11500;
        filter.Q.value = 0.55;

        const dry = ctx.createGain();
        dry.gain.value = 0.94;

        const delay = ctx.createDelay(0.4);
        delay.delayTime.value = 0.085;
        const fb = ctx.createGain();
        fb.gain.value = 0.22;
        const wet = ctx.createGain();
        wet.gain.value = 0.12;

        input.connect(filter);
        filter.connect(dry);
        dry.connect(ctx.destination);

        filter.connect(delay);
        delay.connect(fb);
        fb.connect(delay);
        delay.connect(wet);
        wet.connect(ctx.destination);

        input.gain.value = this.enabled ? Math.max(0.0001, this.volume * 1.4) : 0.0001;
        this.ctx = ctx;
        this.masterInput = input;
        this.masterFilter = filter;
        this.wetGain = wet;
        this.echoDelay = delay;
        this.echoFeedback = fb;
        const zone = this.currentZone;
        this.currentZone = zone === 'plaza' ? 'castle' : 'plaza';
        this.setAcousticZone(zone);
      } catch {
        return null;
      }
    }
    return this.ctx;
  }

  private getOutputNode(ctx: AudioContext): AudioNode {
    return this.masterInput || ctx.destination;
  }

  private getReadyContext(): AudioContext | null {
    if (!this.enabled) return null;
    const ctx = this.ensureContext();
    if (!ctx) return null;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
      return null;
    }
    if (ctx.state !== 'running') return null;
    return ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 0.6);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
    return buf;
  }

  public playSnowStep() {
    const ctx = this.getReadyContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(920 + Math.random() * 260, now);
    filter.Q.setValueAtTime(1.8, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.032, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.getOutputNode(ctx));

    src.start(now);
    src.stop(now + 0.15);
  }

  public playBellChime(pitchMultiplier = 1) {
    const ctx = this.getReadyContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const base = 784 * Math.max(0.65, Math.min(1.6, pitchMultiplier));
    const partials = [
      { ratio: 1, amp: 0.085, decay: 1.35 },
      { ratio: 2.0, amp: 0.038, decay: 0.9 },
      { ratio: 2.756, amp: 0.025, decay: 0.65 },
    ];

    partials.forEach((p) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base * p.ratio, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(p.amp, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);

      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(now);
      osc.stop(now + p.decay + 0.04);
    });
  }

  public playGiftFound(totalFound: number, isComplete: boolean) {
    const ctx = this.getReadyContext();
    if (!ctx) return;

    const notes = isComplete
      ? [523.25, 659.25, 783.99, 1046.5, 1318.51]
      : [523.25 + totalFound * 35, 659.25 + totalFound * 40, 783.99 + totalFound * 50];

    const now = ctx.currentTime;
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.085, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + (isComplete ? 0.9 : 0.45));

      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(start);
      osc.stop(start + 1.0);
    });
  }

  public playFireworkBurst() {
    const ctx = this.getReadyContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    // Soft launch whoosh
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.28);
    oscGain.gain.setValueAtTime(0.0001, now);
    oscGain.gain.exponentialRampToValueAtTime(0.04, now + 0.06);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
    osc.connect(oscGain);
    oscGain.connect(this.getOutputNode(ctx));
    osc.start(now);
    osc.stop(now + 0.32);

    // Burst bloom & gentle sparkle crackle
    const burstTime = now + 0.28;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1400, burstTime);
    lp.frequency.exponentialRampToValueAtTime(320, burstTime + 0.45);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, burstTime);
    nGain.gain.exponentialRampToValueAtTime(0.09, burstTime + 0.02);
    nGain.gain.exponentialRampToValueAtTime(0.0001, burstTime + 0.5);

    src.connect(lp);
    lp.connect(nGain);
    nGain.connect(this.getOutputNode(ctx));
    src.start(burstTime);
    src.stop(burstTime + 0.52);

    // Shimmer bell sparkles
    [1318.5, 1567.98, 1975.5].forEach((freq, i) => {
      const t = burstTime + 0.05 + i * 0.06;
      const spOsc = ctx.createOscillator();
      const spGain = ctx.createGain();
      spOsc.type = 'sine';
      spOsc.frequency.setValueAtTime(freq, t);
      spGain.gain.setValueAtTime(0.0001, t);
      spGain.gain.exponentialRampToValueAtTime(0.028, t + 0.01);
      spGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      spOsc.connect(spGain);
      spGain.connect(this.getOutputNode(ctx));
      spOsc.start(t);
      spOsc.stop(t + 0.38);
    });
  }

  public playSleighBells() {
    const ctx = this.getReadyContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [1760, 2093, 2349, 2637].forEach((freq, idx) => {
      const t = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.026, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playSparkleTap(isDouble = false) {
    const ctx = this.getReadyContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const freqs = isDouble ? [1318.5, 1760, 2093] : [1174.66, 1567.98];
    freqs.forEach((freq, idx) => {
      const t = now + idx * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.022, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  public playSecretDoorOpen() {
    const ctx = this.getReadyContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const freqs = [261.63, 329.63, 392.0, 523.25, 659.25];
    freqs.forEach((freq, idx) => {
      const t = now + idx * 0.095;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx < 2 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.065, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 1.0);
    });
  }

  public playGrandRevealFanfare() {
    const ctx = this.getReadyContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51, 1567.98];
    chord.forEach((freq, idx) => {
      const t = now + idx * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.075, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.45);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 1.5);
    });
  }

  public playAuroraArrivalShimmer() {
    const ctx = this.getReadyContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.095;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.048, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.85);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 1.9);
    });
  }

  public playSnowballThrow() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(650, now);
    bp.frequency.exponentialRampToValueAtTime(1600, now + 0.12);
    bp.Q.setValueAtTime(1.4, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.055, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    src.start(now);
    src.stop(now + 0.18);
  }

  public playTargetHit(combo = 1) {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const base = 660 * (1 + Math.min(combo, 6) * 0.08);
    [base, base * 1.5].forEach((freq, i) => {
      const t = now + i * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.075, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }

  public playMysteryUnlock() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [587.33, 739.99, 880, 1174.66, 1479.98].forEach((freq, i) => {
      const t = now + i * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.065, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.9);
    });
  }

  public playReindeerTreat() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [880, 1108.73, 1318.51, 1760].forEach((freq, i) => {
      const t = now + i * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.045, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  public playIceSkateGlide(intensity = 0.6) {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const amp = Math.max(0.008, Math.min(0.032, intensity * 0.028));
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(2400 + Math.random() * 600, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(amp, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    src.connect(hp);
    hp.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    src.start(now);
    src.stop(now + 0.26);
  }

  private lastFireZoneTime = 0;
  private lastCastleZoneTime = 0;
  private lastTrainZoneTime = 0;
  private lastIceZoneTime = 0;

  public updateProximityZones(
    nowSec: number,
    zones: {
      fireProximity: number;
      castleProximity: number;
      trainProximity: number;
      iceGlideSpeed: number;
    },
  ) {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Cozy Campfire wood crackle pop
    if (zones.fireProximity > 0.08 && nowSec - this.lastFireZoneTime > 0.36 + Math.random() * 0.35) {
      this.lastFireZoneTime = nowSec;
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1600 + Math.random() * 1900, now);
      bp.Q.setValueAtTime(4.2, now);
      const gain = ctx.createGain();
      const peak = 0.026 * zones.fireProximity;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(peak, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
      src.connect(bp);
      bp.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      src.start(now);
      src.stop(now + 0.08);
    }

    // 2. Castle & Wish Wall crystalline harp shimmer
    if (zones.castleProximity > 0.12 && nowSec - this.lastCastleZoneTime > 3.1) {
      this.lastCastleZoneTime = nowSec;
      const notes = [1046.5, 1318.51, 1567.98, 2093.0];
      const f = notes[Math.floor(Math.random() * notes.length)];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.016 * zones.castleProximity, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(now);
      osc.stop(now + 1.2);
    }

    // 3. Toy Train subtle rhythmic miniature chug & bell
    if (zones.trainProximity > 0.15 && nowSec - this.lastTrainZoneTime > 0.55) {
      this.lastTrainZoneTime = nowSec;
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(720, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.018 * zones.trainProximity, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
      src.connect(lp);
      lp.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      src.start(now);
      src.stop(now + 0.13);
    }

    // 4. Ice Rink gentle skate blade shimmer while moving on ice
    if (zones.iceGlideSpeed > 0.7 && nowSec - this.lastIceZoneTime > 0.34) {
      this.lastIceZoneTime = nowSec;
      this.playIceSkateGlide(Math.min(1, zones.iceGlideSpeed / 4.8));
    }
  }

  public playNiceScanJingle() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Cheerful ascending scanner sweep + certified 100% Nice chord
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === notes.length - 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.06, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.6);
    });
  }

  public playSteppingNote(stepIndex: number) {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Festive bright bell-chime scale (C5 D5 E5 G5 A5 C6 E6)
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1318.51];
    const freq = scale[((stepIndex % scale.length) + scale.length) % scale.length];

    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    overtone.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    overtone.frequency.setValueAtTime(freq * 2, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.075, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);

    const overGain = ctx.createGain();
    overGain.gain.setValueAtTime(0.0001, now);
    overGain.gain.exponentialRampToValueAtTime(0.02, now + 0.008);
    overGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);

    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    osc.start(now);
    overtone.start(now);
    osc.stop(now + 0.76);
    overtone.stop(now + 0.4);
  }

  public playCandyCanePickup(count: number, complete: boolean) {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const base = 659.25 + (count - 1) * 55;
    const seq = complete
      ? [659.25, 783.99, 987.77, 1318.51, 1567.98]
      : [base, base * 1.25];
    seq.forEach((freq, i) => {
      const t = now + i * 0.06;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.055, t + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.52);
    });
  }

  public playTelescopeClick(entering: boolean) {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(entering ? 420 : 620, now);
    osc.frequency.exponentialRampToValueAtTime(entering ? 760 : 340, now + 0.14);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.05, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playStampSeal() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.09);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.09, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    osc.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playClockTowerChimes() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Festive Westminster-inspired 4-chime cadence + deep golden "2027" strike
    const chimes = [
      { freq: 659.25, delay: 0.0, amp: 0.065, decay: 0.7 },
      { freq: 587.33, delay: 0.24, amp: 0.065, decay: 0.7 },
      { freq: 523.25, delay: 0.48, amp: 0.07, decay: 0.75 },
      { freq: 392.0, delay: 0.72, amp: 0.075, decay: 0.95 },
      { freq: 523.25, delay: 1.06, amp: 0.09, decay: 1.65 },
      { freq: 1046.5, delay: 1.06, amp: 0.04, decay: 1.35 },
    ];
    chimes.forEach((c) => {
      const t = now + c.delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(c.freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(c.amp, t + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + c.decay);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + c.decay + 0.05);
    });
  }

  public playSleighMagicSwoop() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Soft breeze whoosh
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(380, now);
    bp.frequency.exponentialRampToValueAtTime(1450, now + 0.36);
    bp.frequency.exponentialRampToValueAtTime(520, now + 0.72);
    bp.Q.setValueAtTime(1.5, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.exponentialRampToValueAtTime(0.045, now + 0.2);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.74);
    src.connect(bp);
    bp.connect(nGain);
    nGain.connect(this.getOutputNode(ctx));
    src.start(now);
    src.stop(now + 0.78);

    // Bright sleigh bells shimmer
    this.playSleighBells();
  }

  public playCocoaSipWarmth() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const t = now + idx * 0.08;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.045, t + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.7);
    });
  }

  public playConstellationStar(step: number, complete: boolean) {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const scale = [783.99, 987.77, 1174.66, 1318.51, 1567.98];
    const seq = complete
      ? [783.99, 987.77, 1174.66, 1567.98, 2093.0]
      : [scale[((step - 1) % scale.length + scale.length) % scale.length]];
    seq.forEach((freq, i) => {
      const t = now + i * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.055, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + (complete ? 1.15 : 0.65));
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 1.25);
    });
  }

  public playPassportStamp() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const thud = ctx.createOscillator();
    const tGain = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(220, now);
    thud.frequency.exponentialRampToValueAtTime(92, now + 0.08);
    tGain.gain.setValueAtTime(0.0001, now);
    tGain.gain.exponentialRampToValueAtTime(0.085, now + 0.01);
    tGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
    thud.connect(tGain);
    tGain.connect(this.getOutputNode(ctx));
    thud.start(now);
    thud.stop(now + 0.15);

    [987.77, 1318.51].forEach((freq, idx) => {
      const t = now + 0.06 + idx * 0.06;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.045, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.46);
    });
  }

  public playBoardingPassReady() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [659.25, 880, 1174.66, 1567.98].forEach((freq, i) => {
      const t = now + i * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.055, t + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.6);
    });
  }

  public playTrainWhistle() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Classic festive 2-tone steam locomotive whistle chord
    const bursts = [
      { start: 0, dur: 0.42 },
      { start: 0.52, dur: 0.72 },
    ];
    bursts.forEach((b) => {
      [349.23, 440.0, 523.25].forEach((freq, idx) => {
        const t = now + b.start;
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = idx === 0 ? 'triangle' : 'sawtooth';
        osc.frequency.setValueAtTime(freq * 0.985, t);
        osc.frequency.linearRampToValueAtTime(freq, t + 0.06);
        osc.frequency.linearRampToValueAtTime(freq * 0.99, t + b.dur);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1150, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(idx === 0 ? 0.045 : 0.022, t + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + b.dur);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.getOutputNode(ctx));
        osc.start(t);
        osc.stop(t + b.dur + 0.05);
      });
    });
  }

  private trainChugStep = 0;

  public playTrainChug(intensity = 1) {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.trainChugStep = (this.trainChugStep + 1) % 4;

    // Soft filtered steam chug puff
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(this.trainChugStep % 2 === 0 ? 480 : 540, now);
    bp.Q.setValueAtTime(1.25, now);
    const gain = ctx.createGain();
    const peak = Math.min(0.044, 0.028 * intensity);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    src.start(now);
    src.stop(now + 0.16);

    // Subtle rhythmic wooden carriage & iron rail clack ("clack-clack")
    if (this.trainChugStep === 0 || this.trainChugStep === 1) {
      const clackOffset = this.trainChugStep === 0 ? 0.01 : 0.095;
      const t = now + clackOffset;
      const osc = ctx.createOscillator();
      const clackGain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(this.trainChugStep === 0 ? 155 : 190, t);
      osc.frequency.exponentialRampToValueAtTime(72, t + 0.045);
      clackGain.gain.setValueAtTime(0.0001, t);
      clackGain.gain.exponentialRampToValueAtTime(Math.min(0.026, 0.018 * intensity), t + 0.006);
      clackGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
      osc.connect(clackGain);
      clackGain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.065);
    }
  }

  public playMountainSlideWhoosh() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(420, now);
    bp.frequency.exponentialRampToValueAtTime(1650, now + 0.8);
    bp.frequency.exponentialRampToValueAtTime(640, now + 1.8);
    bp.Q.setValueAtTime(0.95, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.055, now + 0.35);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.85);
    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    src.start(now);
    src.stop(now + 1.9);
  }

  public playPartyPalaceArrival() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((freq, i) => {
      const t = now + i * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.065, t + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.72);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.76);
    });
  }

  public playRoofSlideOpen() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Warm deep mechanical stone/wood slide whoosh
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(190, now);
    bp.frequency.exponentialRampToValueAtTime(620, now + 0.9);
    bp.frequency.exponentialRampToValueAtTime(280, now + 1.65);
    bp.Q.setValueAtTime(1.1, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.exponentialRampToValueAtTime(0.055, now + 0.22);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.65);
    src.connect(bp);
    bp.connect(nGain);
    nGain.connect(this.getOutputNode(ctx));
    src.start(now);
    src.stop(now + 1.7);

    // Celestial night-sky reveal shimmer
    [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((freq, i) => {
      const t = now + 0.28 + i * 0.11;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.042, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.95);
    });
  }

  public playSkyStarCollect() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [880, 1174.66, 1396.91, 1760, 2093, 2637.02];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.062, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 1.0);
    });
  }

  public playStarLevitateAscent() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 2093];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.24;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.048, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.72);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.78);
    });
  }

  public playVrScanTick() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1480, now);
    osc.frequency.exponentialRampToValueAtTime(1960, now + 0.045);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.014, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
    osc.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    osc.start(now);
    osc.stop(now + 0.075);
  }

  public playVrWordMatchChime() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [880, 1174.66, 1567.98].forEach((freq, idx) => {
      const t = now + idx * 0.05;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.048, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.52);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.56);
    });
  }

  public playBonusSketchSparkle() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [1046.5, 1318.51, 1567.98, 2093.0, 2637.02].forEach((freq, idx) => {
      const t = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.04, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.7);
    });
  }

  public playWrongWordNudge() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [293.66, 246.94].forEach((freq, idx) => {
      const t = now + idx * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.036, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.25);
    });
  }

  public playVrGiftRevealChime() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Ribbon untie shimmer + lid pop bell chord
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0];
    notes.forEach((freq, idx) => {
      const t = now + (idx < 3 ? idx * 0.08 : 0.42 + (idx - 3) * 0.065);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(idx >= 3 ? 0.068 : 0.044, t + 0.016);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.25);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 1.3);
    });
  }

  public playCarillonNote(noteIndex: number) {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [523.25, 587.33, 659.25, 783.99, 880.0];
    const base = freqs[((noteIndex % freqs.length) + freqs.length) % freqs.length];
    [base, base * 2.0, base * 3.01].forEach((freq, harmonic) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = harmonic === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      const peak = harmonic === 0 ? 0.075 : harmonic === 1 ? 0.032 : 0.014;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(peak, now + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + (harmonic === 0 ? 1.45 : 0.85));
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(now);
      osc.stop(now + 1.5);
    });
  }

  public playCarillonGoldenCascade() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const arpeggio = [523.25, 659.25, 783.99, 880.0, 1046.5, 1318.51, 1567.98, 2093.0];
    arpeggio.forEach((freq, idx) => {
      const t = now + idx * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.062, t + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 1.55);
    });
  }

  public playSleighDropLaunch() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.24);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.055, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    osc.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playTimeCapsuleSeal() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [783.99, 1046.5, 1318.51].forEach((freq, i) => {
      const t = now + i * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.052, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.95);
    });
  }

  public playTimeCapsuleUnlock() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((freq, i) => {
      const t = now + i * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.064, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.35);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 1.4);
    });
  }

  public playCoinCollect() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [987.77, 1318.51, 1760.0].forEach((freq, i) => {
      const t = now + i * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 2 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(i === 2 ? 0.05 : 0.058, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.4);
    });
  }

  public playTicketRedeem() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const t = now + i * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.06, t + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.9);
    });
  }

  public playTicketGateScan() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [880.0, 1174.66, 1567.98].forEach((freq, i) => {
      const t = now + i * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 2 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.055, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.46);
    });
  }

  public playTicketGateDenied() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [311.13, 246.94].forEach((freq, i) => {
      const t = now + i * 0.11;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.05, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.28);
    });
  }

  public playTheaterDoorOpen() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(290, now + 0.42);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.045, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
    osc.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    osc.start(now);
    osc.stop(now + 0.6);
  }

  public playSeatSitDown() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [440.0, 554.37, 659.25].forEach((freq, i) => {
      const t = now + i * 0.08;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.042, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.8);
    });
  }

  public playReactionPop() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const base = 740 + Math.random() * 140;
    [base, base * 1.25].forEach((freq, i) => {
      const t = now + i * 0.04;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.036, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.28);
    });
  }

  public playSnackWarmth() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25].forEach((freq, i) => {
      const t = now + i * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.038, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.46);
    });
  }

  public playLuckyChestOpen() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [659.25, 880.0, 1174.66, 1567.98].forEach((freq, i) => {
      const t = now + i * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.062, t + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.7);
    });
  }

  public playMilkBlasterShoot() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.14);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.11, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    osc.start(now);
    osc.stop(now + 0.18);

    // Creamy whoosh burst
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1400, now);
    bp.frequency.exponentialRampToValueAtTime(480, now + 0.15);
    bp.Q.value = 1.4;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.exponentialRampToValueAtTime(0.08, now + 0.01);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    src.connect(bp);
    bp.connect(nGain);
    nGain.connect(this.getOutputNode(ctx));
    src.start(now);
    src.stop(now + 0.18);
  }

  public playMilkSplashHit(isBoss: boolean) {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isBoss ? 2200 : 1500, now);
    filter.frequency.exponentialRampToValueAtTime(340, now + 0.2);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(isBoss ? 0.12 : 0.075, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    src.start(now);
    src.stop(now + 0.24);

    if (isBoss) {
      const osc = ctx.createOscillator();
      const oGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(92, now + 0.18);
      oGain.gain.setValueAtTime(0.0001, now);
      oGain.gain.exponentialRampToValueAtTime(0.09, now + 0.01);
      oGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
      osc.connect(oGain);
      oGain.connect(this.getOutputNode(ctx));
      osc.start(now);
      osc.stop(now + 0.22);
    }
  }

  public playMilkCratePickup() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [587.33, 783.99, 1046.5].forEach((freq, idx) => {
      const t = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.068, t + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.42);
    });
  }

  public playGateSwitchHit(gateUnlocked: boolean) {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = gateUnlocked ? [523.25, 659.25, 783.99, 1046.5] : [659.25, 880.0];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.085, t + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.6);
    });
  }

  public playBossThrow() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(86, now + 0.22);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 620;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.055, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    osc.connect(lp);
    lp.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    osc.start(now);
    osc.stop(now + 0.26);
  }

  public playBossShockwave() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.48);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.11, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);
    osc.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    osc.start(now);
    osc.stop(now + 0.56);
  }

  public playPlayerHit() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(175, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.18);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.085, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
    osc.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    osc.start(now);
    osc.stop(now + 0.22);
  }

  public playBossDefeatVictory() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((freq, idx) => {
      const t = now + idx * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.088, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.9);
    });
  }

  public playStarCollectVictory() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0].forEach((freq, idx) => {
      const t = now + idx * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.082, t + 0.016);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.05);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 1.1);
    });
  }

  public playChargedMilkShoot() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const sub = ctx.createOscillator();
    const sGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(220, now);
    sub.frequency.exponentialRampToValueAtTime(75, now + 0.24);
    sGain.gain.setValueAtTime(0.0001, now);
    sGain.gain.exponentialRampToValueAtTime(0.14, now + 0.015);
    sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    sub.connect(sGain);
    sGain.connect(this.getOutputNode(ctx));
    sub.start(now);
    sub.stop(now + 0.28);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.22);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.11, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    osc.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    osc.start(now);
    osc.stop(now + 0.26);

    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1850, now);
    bp.frequency.exponentialRampToValueAtTime(420, now + 0.24);
    bp.Q.value = 1.2;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.exponentialRampToValueAtTime(0.1, now + 0.014);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
    src.connect(bp);
    bp.connect(nGain);
    nGain.connect(this.getOutputNode(ctx));
    src.start(now);
    src.stop(now + 0.27);
  }

  public playCrystalRicochet() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [1318.51, 1760.0, 2349.32].forEach((freq, idx) => {
      const t = now + idx * 0.035;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.068, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  public playBossTelegraph(isShockwave: boolean) {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = isShockwave ? [330, 440, 220] : [523.25, 440];
    freqs.forEach((freq, idx) => {
      const t = now + idx * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.065, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  public playBossStagger() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [440, 349.23, 293.66].forEach((freq, idx) => {
      const t = now + idx * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.85, t + 0.18);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.095, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playComboTick(combo: number) {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const step = Math.min(8, Math.max(1, combo));
    const base = 523.25 * Math.pow(1.06, step);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.25, now + 0.09);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.06, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playLandmarkDiscover() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [659.25, 880, 1318.51].forEach((freq, idx) => {
      const t = now + idx * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.055, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.46);
    });
  }

  public playGreenCandyHeal() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const t = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 3 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.085, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.42);
    });
  }

  public playCheckpointUnlocked() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [587.33, 880, 1174.66].forEach((freq, idx) => {
      const t = now + idx * 0.08;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.078, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.52);
    });
  }

  public playEnemyHit() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.14);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.09, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playEnemyDefeat() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [440, 554.37, 783.99].forEach((freq, idx) => {
      const t = now + idx * 0.05;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.08, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  public playHazardSnap() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.22);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.11, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    osc.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    osc.start(now);
    osc.stop(now + 0.26);
  }

  public playLowHpHeartbeat() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [0, 0.18].forEach((offset) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(64, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.14);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.12, t + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  public playPlayerDefeat() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [392.0, 329.63, 261.63, 196.0].forEach((freq, idx) => {
      const t = now + idx * 0.14;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.9, t + 0.24);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.085, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  public playEscapeAlarm() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [659.25, 880, 1046.5, 880, 1318.51].forEach((freq, idx) => {
      const t = now + idx * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.09, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.32);
    });
  }

  public playKeyCollect(keyCount: number) {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const baseShift = 1 + (Math.min(3, Math.max(1, keyCount)) - 1) * 0.12;
    [587.33, 880, 1174.66, 1567.98].forEach((freq, idx) => {
      const t = now + idx * 0.06;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq * baseShift, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.088, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.52);
    });
  }

  public playCaveGateUnlock() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Deep stone rumble + ascending harmonic unlock
    const rumble = ctx.createOscillator();
    const rGain = ctx.createGain();
    rumble.type = 'sawtooth';
    rumble.frequency.setValueAtTime(78, now);
    rumble.frequency.exponentialRampToValueAtTime(48, now + 0.9);
    rGain.gain.setValueAtTime(0.0001, now);
    rGain.gain.exponentialRampToValueAtTime(0.09, now + 0.08);
    rGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);
    rumble.connect(rGain);
    rGain.connect(this.getOutputNode(ctx));
    rumble.start(now);
    rumble.stop(now + 1.0);

    [392.0, 523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const t = now + 0.16 + idx * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.085, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.7);
    });
  }

  public playCarrotCollect() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [659.25, 987.77].forEach((freq, idx) => {
      const t = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.075, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  public playDeerTameBond() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((freq, idx) => {
      const t = now + idx * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.082, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.56);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.6);
    });
  }

  public playDeerMount(mounted: boolean) {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = mounted ? [392.0, 587.33] : [587.33, 392.0];
    freqs.forEach((freq, idx) => {
      const t = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.078, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playEmptyMilkClick() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.06);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.05, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    osc.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playBossPhaseTwo() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [130.81, 174.61, 261.63].forEach((freq, idx) => {
      const t = now + idx * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.12, t + 0.28);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.085, t + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  public playBossPhaseThree() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [146.83, 196.0, 293.66, 440.0].forEach((freq, idx) => {
      const t = now + idx * 0.08;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx < 2 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.15, t + 0.35);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.09, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }

  public playDashWhoosh() {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(580, now);
    bp.frequency.exponentialRampToValueAtTime(2100, now + 0.14);
    bp.Q.value = 1.25;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.085, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    src.start(now);
    src.stop(now + 0.21);

    const osc = ctx.createOscillator();
    const oGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.12);
    oGain.gain.setValueAtTime(0.0001, now);
    oGain.gain.exponentialRampToValueAtTime(0.045, now + 0.012);
    oGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(oGain);
    oGain.connect(this.getOutputNode(ctx));
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public dispose() {
    this.ctx?.close().catch(() => {});
    this.ctx = null;
    this.masterInput = null;
    this.masterFilter = null;
    this.wetGain = null;
    this.echoDelay = null;
    this.echoFeedback = null;
    this.noiseBuffer = null;
  }
}
