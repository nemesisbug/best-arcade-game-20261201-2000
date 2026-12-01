// Starfall Harvest — SoundEngine.
// Every sound is synthesised live with the Web Audio API: no audio files,
// no network, nothing to load. A tiny ambient pad hums under the game;
// short blips mark catches, chimes mark novas, and a low thud marks a hit.
export class SoundEngine {
  constructor() {
    this.context = null;
    this.master = null;
    this.padNodes = null;
    this.muted = false;
    this.unlocked = false;
  }

  // Browsers only let audio start after a user gesture; call from the
  // first key press or click so the pad and blips can play afterwards.
  unlock() {
    if (this.unlocked) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.context.destination);
      this.unlocked = true;
      this.startPad();
    } catch (err) {
      this.context = null;
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.context) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.5, this.context.currentTime, 0.05);
    }
  }

  // A slow two-oscillator pad, quiet enough to sit behind the game.
  startPad() {
    const ctx = this.context;
    if (!ctx || this.padNodes) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const gain = ctx.createGain();
    gain.gain.value = 0.045;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 640;
    const oscA = ctx.createOscillator();
    oscA.type = 'sine';
    oscA.frequency.value = 110;
    const oscB = ctx.createOscillator();
    oscB.type = 'triangle';
    oscB.frequency.value = 164.81;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.08;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.02;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    oscA.start();
    oscB.start();
    lfo.start();
    this.padNodes = { oscA, oscB, lfo };
  }

  tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (!this.context || !this.master) return;
    const ctx = this.context;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  // Catch blip: the pitch climbs with the combo, so a hot streak sings higher.
  catchBlip(combo) {
    const step = Math.min(combo, 12);
    const base = 520 * Math.pow(1.059463, step);
    this.tone(base, 0.12, 'sine', 0.22);
    this.tone(base * 1.5, 0.16, 'sine', 0.12, 0.03);
  }

  novaChime() {
    this.tone(880, 0.22, 'sine', 0.22);
    this.tone(1318.5, 0.26, 'sine', 0.18, 0.07);
    this.tone(1760, 0.34, 'sine', 0.14, 0.14);
  }

  powerupSound() {
    this.tone(392, 0.14, 'triangle', 0.2);
    this.tone(523.25, 0.14, 'triangle', 0.2, 0.08);
    this.tone(783.99, 0.2, 'triangle', 0.18, 0.16);
  }

  hitThud() {
    this.tone(140, 0.3, 'sawtooth', 0.28, 0, 55);
    this.tone(70, 0.35, 'sine', 0.3, 0, 40);
  }

  waveFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => this.tone(freq, 0.22, 'triangle', 0.18, i * 0.09));
  }

  gameOverSound() {
    const notes = [392, 329.63, 261.63, 196];
    notes.forEach((freq, i) => this.tone(freq, 0.4, 'triangle', 0.2, i * 0.16));
  }

  clickSound() {
    this.tone(660, 0.07, 'square', 0.1);
  }
}
