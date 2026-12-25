// Procedural Web Audio API synthesizer for holiday UI SFX & ambient piano pad
// Requires zero external audio assets and respects browser autoplay policies.

class SoundEngine {
  private ctx: AudioContext | null = null;
  private ambientTimer: number | null = null;
  private ambientPlaying = false;
  private chordIndex = 0;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = "sine",
    volume = 0.08,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  startAmbientMusic() {
    if (this.muted || this.ambientPlaying || typeof window === "undefined") return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.ambientPlaying = true;
    // Warm Lo-Fi holiday chord progression: Cmaj7 -> Am7 -> Fmaj7 -> G6
    const chords = [
      [261.63, 329.63, 392.0, 493.88],
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 329.63],
    ];

    const playNextChord = () => {
      if (!this.ambientPlaying || this.muted) return;
      const chord = chords[this.chordIndex % chords.length];
      this.chordIndex++;
      chord.forEach((freq, idx) => {
        this.playTone(freq, 3.2, "sine", 0.022, idx * 0.14);
      });
    };

    playNextChord();
    this.ambientTimer = window.setInterval(playNextChord, 3400);
  }

  stopAmbientMusic() {
    this.ambientPlaying = false;
    if (this.ambientTimer !== null && typeof window !== "undefined") {
      window.clearInterval(this.ambientTimer);
      this.ambientTimer = null;
    }
  }

  setMuted(isMuted: boolean) {
    this.muted = isMuted;
    if (isMuted) {
      this.stopAmbientMusic();
    }
  }

  playKey() {
    this.playTone(540 + Math.random() * 140, 0.045, "triangle", 0.03);
  }

  playCompileSuccess() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => this.playTone(n, 0.4, "sine", 0.075, idx * 0.09));
  }

  playSnowChime() {
    this.playTone(880, 0.24, "sine", 0.055, 0);
    this.playTone(1318.5, 0.32, "sine", 0.045, 0.08);
  }

  playCatchGift() {
    this.playTone(660, 0.1, "sine", 0.07, 0);
    this.playTone(990, 0.16, "triangle", 0.07, 0.06);
  }

  playBugHit() {
    this.playTone(170, 0.18, "sawtooth", 0.06, 0);
    this.playTone(120, 0.22, "sawtooth", 0.05, 0.08);
  }

  playUnlockVictory() {
    const melody = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5];
    melody.forEach((freq, i) => {
      this.playTone(freq, 0.28, "triangle", 0.08, i * 0.11);
    });
  }
}

export const sound = new SoundEngine();
