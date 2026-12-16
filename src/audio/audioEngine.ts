import type { AudioSettings } from '../core/types';

/**
 * 100% procedural Web Audio API music & sound effects synthesizer.
 * Zero external MP3/WAV dependencies.
 */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicInterval: number | null = null;
  private noteStep = 0;
  private inCombat = false;
  private settings: AudioSettings;

  constructor(initial: AudioSettings) {
    this.settings = { ...initial };
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applySettings(this.settings);
      this.startMusicLoop();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public applySettings(next: AudioSettings): void {
    this.settings = { ...next };
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(next.muted ? 0 : next.masterVolume, now, 0.04);
    this.musicGain.gain.setTargetAtTime(next.musicVolume * 0.35, now, 0.06);
    this.sfxGain.gain.setTargetAtTime(next.sfxVolume * 0.55, now, 0.04);
  }

  public setCombatMode(combat: boolean): void {
    this.inCombat = combat;
  }

  private startMusicLoop(): void {
    if (this.musicInterval !== null) return;
    // Anime fantasy pentatonic scales (calm A minor9 vs intense D minor)
    const calmNotes = [220, 261.63, 329.63, 392, 440, 523.25, 493.88, 392];
    const combatNotes = [146.83, 220, 261.63, 293.66, 349.23, 329.63, 293.66, 220];

    this.musicInterval = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || this.ctx.state !== 'running' || this.settings.muted) return;
      const scale = this.inCombat ? combatNotes : calmNotes;
      const freq = scale[this.noteStep % scale.length];
      this.noteStep++;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = this.inCombat ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);

      const dur = this.inCombat ? 0.36 : 0.72;
      env.gain.setValueAtTime(0.001, now);
      env.gain.linearRampToValueAtTime(this.inCombat ? 0.14 : 0.09, now + 0.04);
      env.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc.connect(env);
      env.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }, 440);
  }

  public playSfx(kind: string): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running' || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    if (kind === 'sword') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.14);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.16);
      return;
    }

    if (kind === 'fire' || kind === 'explosion') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(kind === 'explosion' ? 140 : 240, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.35);
      gain.gain.setValueAtTime(kind === 'explosion' ? 0.35 : 0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.38);
      return;
    }

    if (kind === 'ice' || kind === 'light' || kind === 'levelup' || kind === 'arcane') {
      osc.type = 'sine';
      const base = kind === 'levelup' ? 523.25 : kind === 'light' ? 660 : kind === 'arcane' ? 740 : 880;
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 1.5, now + 0.28);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.34);
      return;
    }

    if (kind === 'lightning') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.18);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.21);
      return;
    }

    if (kind === 'void_sever' || kind === 'afterimage') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(kind === 'void_sever' ? 760 : 940, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.24);
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.28);
      return;
    }

    if (kind === 'phoenix' || kind === 'dragon') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(kind === 'phoenix' ? 520 : 190, now);
      osc.frequency.exponentialRampToValueAtTime(kind === 'phoenix' ? 210 : 420, now + 0.42);
      gain.gain.setValueAtTime(0.26, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.46);
      return;
    }

    if (kind === 'domain' || kind === 'ascension' || kind === 'barrier' || kind === 'discovery') {
      osc.type = 'sine';
      const startFreq = kind === 'domain' ? 130 : kind === 'ascension' ? 392 : 440;
      const endFreq = kind === 'domain' ? 260 : kind === 'ascension' ? 880 : 660;
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.45);
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.5);
      return;
    }

    if (kind === 'void' || kind === 'darkness') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.linearRampToValueAtTime(58, now + 0.48);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.52);
      return;
    }

    // Wind, UI click, hit
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(kind === 'ui' ? 620 : 320, now);
    osc.frequency.exponentialRampToValueAtTime(kind === 'ui' ? 740 : 140, now + 0.1);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public dispose(): void {
    if (this.musicInterval !== null) {
      window.clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
