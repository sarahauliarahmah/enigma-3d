/**
 * soundEngine.ts — procedural mechanical sounds with the Web Audio API.
 * No audio files: everything is synthesised (noise bursts + damped oscillators).
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  muted = false;

  private ensure(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.6;
      this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate * 0.5;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.6;
  }

  private burst(t: number, dur: number, freq: number, q: number, gain: number, type: BiquadFilterType = 'bandpass') {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.master!);
    src.start(t, Math.random() * 0.3);
    src.stop(t + dur + 0.02);
  }

  private tone(t: number, dur: number, f0: number, f1: number, gain: number, type: OscillatorType = 'sine') {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master!);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  /** Heavy key travel: bakelite cap hits the deck, spring compresses. */
  keyDown() {
    const ctx = this.ensure(); if (!ctx) return;
    const t = ctx.currentTime;
    this.tone(t, 0.09, 140, 55, 0.35);
    this.burst(t, 0.035, 2200, 1.4, 0.5);
    this.burst(t + 0.012, 0.05, 900, 2, 0.25);
  }

  /** Spring returning the key + switch contacts opening. */
  keyUp() {
    const ctx = this.ensure(); if (!ctx) return;
    const t = ctx.currentTime;
    this.burst(t, 0.025, 3600, 3, 0.22);
    this.tone(t, 0.05, 420, 260, 0.06, 'triangle');
  }

  /** Ratchet teeth clicking as rotors advance (n = number of rotors moved). */
  ratchet(n = 1) {
    const ctx = this.ensure(); if (!ctx) return;
    const t = ctx.currentTime + 0.01;
    for (let i = 0; i < n; i++) {
      const ti = t + i * 0.028;
      this.burst(ti, 0.02, 4200 - i * 500, 6, 0.35, 'bandpass');
      this.tone(ti, 0.03, 1900 - i * 200, 1200, 0.07, 'square');
    }
  }

  /** Thumb-wheel detent click (manual rotor turning). */
  detent() {
    const ctx = this.ensure(); if (!ctx) return;
    const t = ctx.currentTime;
    this.burst(t, 0.018, 5200, 5, 0.25);
  }

  /** Plug cable inserted / removed. */
  plug(inserting = true) {
    const ctx = this.ensure(); if (!ctx) return;
    const t = ctx.currentTime;
    this.burst(t, 0.06, inserting ? 700 : 1100, 1.2, 0.45, 'lowpass');
    this.tone(t, 0.07, inserting ? 220 : 320, inserting ? 90 : 160, 0.2);
    this.burst(t + 0.02, 0.02, 3000, 4, 0.15);
  }

  /** Generic UI tick. */
  tick() {
    const ctx = this.ensure(); if (!ctx) return;
    this.burst(ctx.currentTime, 0.012, 6000, 4, 0.12);
  }

  /** Schedules a Morse tone envelope; returns the AudioContext time base. */
  morseOscillator(): { start: (at: number, dur: number) => void; stop: () => void; now: () => number } | null {
    const ctx = this.ensure(); if (!ctx) return null;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = 640;
    const g = ctx.createGain();
    g.gain.value = 0;
    o.connect(g).connect(this.master!);
    o.start();
    return {
      start: (at, dur) => {
        g.gain.setValueAtTime(0, at);
        g.gain.linearRampToValueAtTime(0.28, at + 0.006);
        g.gain.setValueAtTime(0.28, at + dur - 0.006);
        g.gain.linearRampToValueAtTime(0, at + dur);
      },
      stop: () => {
        g.gain.cancelScheduledValues(ctx.currentTime);
        g.gain.setValueAtTime(0, ctx.currentTime);
        try { o.stop(ctx.currentTime + 0.05); } catch { /* already stopped */ }
      },
      now: () => ctx.currentTime,
    };
  }
}

export const sound = new SoundEngine();
