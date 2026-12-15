class SoundFX {
      constructor() { this.ctx = null; this.muted = false; }
      init() {
        if (!this.ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC) this.ctx = new AC();
        }
        if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      }
      playTone(freq, type = 'sine', dur = 0.14, gainVal = 0.08, delay = 0) {
        if (this.muted) return;
        try {
          this.init();
          if (!this.ctx) return;
          const now = this.ctx.currentTime + delay;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = type;
          osc.frequency.setValueAtTime(freq, now);
          gain.gain.setValueAtTime(gainVal, now);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + dur);
        } catch (e) {}
      }
      playHop() { this.playTone(460, 'triangle', 0.09, 0.09); }
      playSix() { [523, 659, 784, 1046].forEach((f, i) => this.playTone(f, 'triangle', 0.16, 0.1, i * 0.06)); }
      playJoin() { [587, 784, 987].forEach((f, i) => this.playTone(f, 'sine', 0.16, 0.09, i * 0.06)); }
      playBackflip() { [440, 660, 880, 1174].forEach((f, i) => this.playTone(f, 'sine', 0.13, 0.08, i * 0.04)); }
      playCharge() { this.playTone(720, 'sine', 0.1, 0.08); this.playTone(960, 'sine', 0.14, 0.08, 0.05); }
      playKick() { this.playTone(190, 'sawtooth', 0.25, 0.12); }
      playWin() { [523, 659, 784, 1046, 1318].forEach((f, i) => this.playTone(f, 'triangle', 0.28, 0.12, i * 0.08)); }
    }
    const sfx = new SoundFX();