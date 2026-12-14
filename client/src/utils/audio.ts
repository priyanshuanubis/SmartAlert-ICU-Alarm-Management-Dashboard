// Web Audio API clinical tone synthesizer (non-jarring IEC-inspired chimes)
class ClinicalAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(freq: number, startOffset: number, duration: number, gainPeak: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playCritical() {
    if (this.muted) return;
    // Urgent yet non-harsh 3-pulse clinical chime
    this.playTone(880, 0, 0.16, 0.12);
    this.playTone(659.25, 0.18, 0.16, 0.12);
    this.playTone(880, 0.36, 0.22, 0.14);
  }

  playWarning() {
    if (this.muted) return;
    // Soft 2-tone advisory/warning chime
    this.playTone(523.25, 0, 0.18, 0.08);
    this.playTone(440, 0.2, 0.2, 0.07);
  }
}

export const clinicalAudio = new ClinicalAudioEngine();
