"use client";

/* Sound for onboarding: soft ambient music and small effects, all made in the browser with the
   Web Audio API, so there is no music file to license or download.

   To use a recorded track instead, put it in public/audio/ (for example onboarding.mp3, a
   royalty-free loop of 1–2 minutes, about 1–2 MB) and set MUSIC_SRC to "/audio/onboarding.mp3".

   Browsers only allow sound after the person taps or clicks, so start() must be called from a
   click handler. */

export const MUSIC_SRC: string | null = null;

const PREF_KEY = "onboarding-sound";
const MUSIC_VOLUME = 0.32;
const SFX_VOLUME = 0.5;
const CHORD_SECONDS = 8;

export type Effect = "tap" | "page" | "pop" | "chime" | "tick" | "swell";

const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

// Cmaj7 → Am7 → Fmaj7 → G6sus: warm, unresolved, loops forever without feeling repetitive.
const CHORDS = [
  [48, 55, 59, 64],
  [45, 52, 55, 60],
  [41, 48, 52, 57],
  [43, 50, 57, 62],
];
// C major pentatonic, high and gentle, for the sparkles over the pads.
const SPARKLE = [72, 74, 76, 79, 81, 84, 86, 88];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private music: GainNode | null = null;
  private sfx: GainNode | null = null;
  private reverb: ConvolverNode | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private nextChord = 0;
  private chordIndex = 0;
  private nextSparkle = 0;
  private element: HTMLAudioElement | null = null;
  private level = 1;
  private muted = false;
  private onVisibility = () => {
    if (!this.ctx) return;
    if (document.hidden) this.ctx.suspend().catch(() => {});
    else this.ctx.resume().catch(() => {});
  };

  constructor() {
    try {
      this.muted = typeof localStorage !== "undefined" && localStorage.getItem(PREF_KEY) === "off";
    } catch {}
  }

  get started() {
    return !!this.ctx;
  }

  isMuted() {
    return this.muted;
  }

  /** Call from a click or tap. Safe to call more than once. */
  async start() {
    if (this.ctx) {
      await this.ctx.resume().catch(() => {});
      return;
    }
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    this.ctx = ctx;

    const compressor = ctx.createDynamicsCompressor();
    compressor.connect(ctx.destination);
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 1;
    this.master.connect(compressor);

    this.reverb = ctx.createConvolver();
    this.reverb.buffer = this.impulse(3);
    const wet = ctx.createGain();
    wet.gain.value = 0.55;
    this.reverb.connect(wet).connect(this.master);

    this.music = ctx.createGain();
    this.music.gain.value = 0;
    this.music.connect(this.master);
    this.music.connect(this.reverb);

    this.sfx = ctx.createGain();
    this.sfx.gain.value = SFX_VOLUME;
    this.sfx.connect(this.master);
    this.sfx.connect(this.reverb);

    await ctx.resume().catch(() => {});
    // Fade the music in over 3 seconds.
    this.music.gain.setTargetAtTime(MUSIC_VOLUME * this.level, ctx.currentTime, 1);

    if (MUSIC_SRC) {
      this.element = new Audio(MUSIC_SRC);
      this.element.loop = true;
      ctx.createMediaElementSource(this.element).connect(this.music);
      this.element.play().catch(() => {});
    } else {
      this.nextChord = ctx.currentTime + 0.05;
      this.nextSparkle = ctx.currentTime + 2.5;
      this.schedule();
      this.timer = setInterval(() => this.schedule(), 500);
    }
    document.addEventListener("visibilitychange", this.onVisibility);
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    try {
      localStorage.setItem(PREF_KEY, muted ? "off" : "on");
    } catch {}
    if (this.ctx && this.master) this.master.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, 0.15);
  }

  /** Turn the music down (0–1) without touching effects, e.g. while someone is writing. */
  setLevel(level: number) {
    this.level = level;
    if (this.ctx && this.music) this.music.gain.setTargetAtTime(MUSIC_VOLUME * level, this.ctx.currentTime, 0.6);
  }

  fadeOut(ms = 900) {
    if (!this.ctx || !this.master) return Promise.resolve();
    this.master.gain.setTargetAtTime(0, this.ctx.currentTime, ms / 4000);
    return new Promise<void>((r) => setTimeout(r, ms));
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.element?.pause();
    this.element = null;
    document.removeEventListener("visibilitychange", this.onVisibility);
    this.ctx?.close().catch(() => {});
    this.ctx = this.master = this.music = this.sfx = this.reverb = null;
  }

  /** A short effect. `pitch` (0–1) shifts tick and pop, e.g. by score. */
  play(effect: Effect, pitch = 0.5) {
    const ctx = this.ctx;
    const out = this.sfx;
    if (!ctx || !out || this.muted) return;
    const t = ctx.currentTime + 0.01;
    switch (effect) {
      case "tap":
        this.tone(out, hz(84), t, 0.07, 0.18, "sine");
        break;
      case "tick":
        this.tone(out, hz(SPARKLE[Math.round(pitch * (SPARKLE.length - 1))]), t, 0.12, 0.16, "triangle");
        break;
      case "pop": {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(380 + pitch * 200, t);
        o.frequency.exponentialRampToValueAtTime(900 + pitch * 300, t + 0.09);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.35, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
        o.connect(g).connect(out);
        o.start(t);
        o.stop(t + 0.2);
        break;
      }
      case "page": {
        const src = ctx.createBufferSource();
        src.buffer = this.noise(0.25);
        const band = ctx.createBiquadFilter();
        band.type = "bandpass";
        band.frequency.setValueAtTime(1800, t);
        band.frequency.exponentialRampToValueAtTime(700, t + 0.22);
        band.Q.value = 0.8;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.12, t + 0.04);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
        src.connect(band).connect(g).connect(out);
        src.start(t);
        break;
      }
      case "chime":
        [76, 83, 88].forEach((m, i) => this.bell(out, hz(m), t + i * 0.09, 1.4, 0.16));
        break;
      case "swell":
        [60, 64, 67, 71, 72, 76, 79, 84].forEach((m, i) => this.bell(out, hz(m), t + i * 0.11, 2.2, 0.12));
        this.pad(out, [48, 55, 59, 64], t, 6, 0.08);
        break;
    }
  }

  private schedule() {
    const ctx = this.ctx;
    const music = this.music;
    if (!ctx || !music) return;
    while (this.nextChord < ctx.currentTime + 2) {
      this.pad(music, CHORDS[this.chordIndex % CHORDS.length], this.nextChord, CHORD_SECONDS + 3, 0.05);
      this.chordIndex++;
      this.nextChord += CHORD_SECONDS;
    }
    while (this.nextSparkle < ctx.currentTime + 2) {
      const note = SPARKLE[Math.floor(Math.random() * SPARKLE.length)];
      this.bell(music, hz(note), this.nextSparkle, 2.5, 0.05 + Math.random() * 0.03);
      this.nextSparkle += 1.4 + Math.random() * 3;
    }
  }

  /** A slow chord: two slightly detuned oscillators per note through a soft low-pass. */
  private pad(out: AudioNode, notes: number[], t: number, length: number, volume: number) {
    const ctx = this.ctx!;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 1100;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(volume, t + 2.5);
    g.gain.setValueAtTime(volume, t + length - 3);
    g.gain.linearRampToValueAtTime(0.0001, t + length);
    filter.connect(g).connect(out);
    for (const m of notes) {
      for (const [type, detune] of [["sine", -6], ["triangle", 6]] as const) {
        const o = ctx.createOscillator();
        o.type = type;
        o.frequency.value = hz(m);
        o.detune.value = detune;
        o.connect(filter);
        o.start(t);
        o.stop(t + length + 0.1);
      }
    }
  }

  /** A soft bell: a sine with one quiet overtone and a long decay. */
  private bell(out: AudioNode, freq: number, t: number, decay: number, volume: number) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volume, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    g.connect(out);
    for (const [mult, amp] of [[1, 1], [2.01, 0.25]] as const) {
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.type = "sine";
      o.frequency.value = freq * mult;
      og.gain.value = amp;
      o.connect(og).connect(g);
      o.start(t);
      o.stop(t + decay + 0.1);
    }
  }

  private tone(out: AudioNode, freq: number, t: number, length: number, volume: number, type: OscillatorType) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volume, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + length + 0.05);
  }

  private noise(seconds: number) {
    const ctx = this.ctx!;
    const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  /** A made-up room: stereo noise that dies away, for a soft reverb. */
  private impulse(seconds: number) {
    const ctx = this.ctx!;
    const len = Math.ceil(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const data = buf.getChannelData(c);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.5);
    }
    return buf;
  }
}

let engine: SoundEngine | null = null;

/** The one sound engine for the page (created on first use, in the browser only). */
export function sound() {
  if (!engine) engine = new SoundEngine();
  return engine;
}

/** A tiny vibration on phones that support it (Android; iPhones ignore it). */
export function buzz(ms = 10) {
  try {
    navigator.vibrate?.(ms);
  } catch {}
}
