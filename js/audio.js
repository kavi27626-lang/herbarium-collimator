/* Gentle Web Audio API Synthesizer for Magical Botanical Sound Effects */

class SoundManager {
  constructor(enabled = true) {
    this.enabled = enabled;
    this.ctx = null;
  }

  unlock() {
    if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }

  tone(freq, duration = 0.14, type = "sine", gainVal = 0.08, delay = 0) {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  select() {
    this.tone(523.25, 0.1, "sine", 0.06);
  }

  rotate() {
    this.tone(659.25, 0.12, "triangle", 0.07);
  }

  slide() {
    this.tone(440, 0.12, "sine", 0.06);
    this.tone(554.37, 0.12, "sine", 0.05, 0.05);
  }

  conflict() {
    this.tone(190, 0.2, "sawtooth", 0.05);
  }

  complete() {
    this.tone(523.25, 0.24, "triangle", 0.08, 0);
    this.tone(659.25, 0.26, "triangle", 0.08, 0.1);
    this.tone(783.99, 0.34, "triangle", 0.09, 0.2);
    this.tone(1046.5, 0.5, "sine", 0.09, 0.32);
  }

  victory() {
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5];
    notes.forEach((f, idx) => this.tone(f, 0.48, "triangle", 0.08, idx * 0.1));
  }
}

window.SoundManager = SoundManager;
