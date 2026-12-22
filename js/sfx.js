// Monopoly Türkiye - Web Audio API Ses Efektleri (Harici ses dosyası gerektirmez)

class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem('monopoly_tr_muted') === '1';
  }

  _ensureCtx() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    localStorage.setItem('monopoly_tr_muted', this.muted ? '1' : '0');
    return this.muted;
  }

  _tone(freq, dur, type = 'sine', vol = 0.08, delay = 0) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  dice() {
    [190, 270, 220, 340, 260, 390, 310].forEach((f, i) => this._tone(f, 0.045, 'triangle', 0.055, i * 0.065));
  }

  diceLand(isDouble = false) {
    this._tone(isDouble ? 520 : 340, 0.11, 'triangle', 0.085, 0);
    if (isDouble) this._tone(780, 0.16, 'sine', 0.09, 0.06);
  }

  step(stepIdx = 0) {
    const pitch = 320 + (stepIdx % 6) * 28;
    this._tone(pitch, 0.055, 'sine', 0.05, 0);
  }

  buy() {
    this._tone(523.25, 0.12, 'triangle', 0.09, 0);
    this._tone(659.25, 0.12, 'triangle', 0.09, 0.08);
    this._tone(783.99, 0.22, 'triangle', 0.1, 0.16);
  }

  cash(positive = true) {
    if (positive) {
      this._tone(660, 0.1, 'sine', 0.08, 0);
      this._tone(880, 0.18, 'sine', 0.09, 0.08);
    } else {
      this._tone(360, 0.12, 'sawtooth', 0.05, 0);
      this._tone(270, 0.18, 'sawtooth', 0.05, 0.09);
    }
  }

  card() {
    this._tone(440, 0.08, 'sine', 0.07, 0);
    this._tone(587, 0.14, 'sine', 0.07, 0.07);
  }

  jail() {
    this._tone(300, 0.18, 'sawtooth', 0.07, 0);
    this._tone(220, 0.28, 'sawtooth', 0.07, 0.16);
  }

  build() {
    this._tone(400, 0.07, 'square', 0.04, 0);
    this._tone(600, 0.12, 'triangle', 0.08, 0.07);
  }

  win() {
    [523, 659, 784, 1046].forEach((f, i) => this._tone(f, 0.25, 'triangle', 0.1, i * 0.11));
  }
}

export const sfx = new SoundFX();
