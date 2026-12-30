// Lightweight Web Audio API sound effects synthesizer (no external assets required)

const SoundFX = {
  ctx: null,
  enabled: true,

  ensure() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  },

  tone(freq, endFreq, duration, type = "sine", gainVal = 0.08, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  },

  playPlace() {
    this.tone(240, 420, 0.09, "triangle", 0.1);
  },

  playSynergy() {
    this.tone(523.25, 523.25, 0.22, "sine", 0.08, 0);
    this.tone(659.25, 659.25, 0.26, "sine", 0.08, 0.06);
    this.tone(783.99, 1046.5, 0.34, "triangle", 0.07, 0.12);
  },

  playAttack(typeId) {
    if (typeId === "pulse") this.tone(620, 320, 0.05, "triangle", 0.03);
    else if (typeId === "frost") this.tone(920, 620, 0.07, "sine", 0.03);
    else if (typeId === "spark") this.tone(480, 180, 0.08, "sawtooth", 0.025);
    else if (typeId === "flare") this.tone(180, 70, 0.12, "square", 0.035);
    else if (typeId === "prism") this.tone(740, 1080, 0.07, "sine", 0.03);
    else if (typeId === "vortex") this.tone(220, 95, 0.14, "sine", 0.04);
  },

  playVictory() {
    this.tone(523.25, 523.25, 0.22, "triangle", 0.09, 0);
    this.tone(659.25, 659.25, 0.22, "triangle", 0.09, 0.1);
    this.tone(783.99, 783.99, 0.25, "triangle", 0.09, 0.2);
    this.tone(1046.5, 1046.5, 0.45, "triangle", 0.1, 0.3);
  },

  playDefeat() {
    this.tone(330, 260, 0.24, "sawtooth", 0.06, 0);
    this.tone(260, 170, 0.38, "sawtooth", 0.06, 0.18);
  },
};
