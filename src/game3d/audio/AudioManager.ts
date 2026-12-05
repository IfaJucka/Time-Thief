import type { GameEvent, TimelineEra, WorldId } from '../../shared';

export type FootstepSurface = 'grass' | 'wood' | 'stone' | 'metal' | 'water';

export interface AudioVolumeSettings {
  readonly soundVolume: number;
  readonly musicVolume: number;
  readonly muted: boolean;
}

export interface AudioManagerSnapshot {
  readonly unlocked: boolean;
  readonly activeWorldId: WorldId;
  readonly activeEra: TimelineEra;
  readonly isPlaying: boolean;
  readonly muted: boolean;
  readonly musicVolume: number;
  readonly soundVolume: number;
  readonly lastSfx: string | null;
}

const WORLD_BASE_FREQS: Record<WorldId, readonly [number, number]> = {
  'world-1': [110.0, 164.81], // A2 + E3 warm medieval fifth
  'world-2': [98.0, 146.83],  // G2 + D3 industrial urban resonance
  'world-3': [82.41, 123.47], // E2 + B2 deep underwater swell
  'world-4': [130.81, 196.0], // C3 + G3 synthetic cyber pulse
  'world-5': [146.83, 220.0], // D3 + A3 cosmic void drone
};

const ERA_CUTOFF_HZ: Record<TimelineEra, number> = {
  PAST: 540,
  PRESENT: 920,
  FUTURE: 1550,
};

function clamp01(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
}

function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const win = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

/**
 * Procedural Web Audio synthesizer for TIME THIEF.
 * Generates world/era ambient beds, water proximity ambience, surface footsteps,
 * and Chrono Core feedback with zero external audio network requests.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private droneOscA: OscillatorNode | null = null;
  private droneOscB: OscillatorNode | null = null;
  private droneFilter: BiquadFilterNode | null = null;
  private droneGain: GainNode | null = null;

  private waterSource: AudioBufferSourceNode | null = null;
  private waterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private unlocked = false;
  private disposed = false;
  private muted = false;
  private musicVolume = 0.7;
  private soundVolume = 0.85;
  private activeWorldId: WorldId = 'world-1';
  private activeEra: TimelineEra = 'PAST';
  private isPlaying = false;
  private waterProximity = 0;
  private lastSfx: string | null = null;

  getSnapshot(): AudioManagerSnapshot {
    return {
      unlocked: this.unlocked,
      activeWorldId: this.activeWorldId,
      activeEra: this.activeEra,
      isPlaying: this.isPlaying,
      muted: this.muted,
      musicVolume: this.musicVolume,
      soundVolume: this.soundVolume,
      lastSfx: this.lastSfx,
    };
  }

  unlock(): boolean {
    if (this.disposed) {
      return false;
    }
    this.ensureGraph();
    if (!this.ctx) {
      return false;
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    this.unlocked = true;
    this.syncGains();
    return true;
  }

  setSettings(settings: AudioVolumeSettings): void {
    this.muted = Boolean(settings.muted);
    this.musicVolume = clamp01(settings.musicVolume);
    this.soundVolume = clamp01(settings.soundVolume);
    this.syncGains();
  }

  updateAtmosphere(
    worldId: WorldId,
    era: TimelineEra,
    isPlaying: boolean,
  ): void {
    this.activeWorldId = worldId;
    this.activeEra = era;
    this.isPlaying = isPlaying;

    if (!this.ctx) {
      return;
    }

    const now = this.ctx.currentTime;
    const [freqA, freqB] = WORLD_BASE_FREQS[worldId];
    const eraDetune = era === 'PAST' ? 0 : era === 'PRESENT' ? 4 : 9;
    this.droneOscA?.frequency.setTargetAtTime(freqA, now, 0.35);
    this.droneOscB?.frequency.setTargetAtTime(freqB, now, 0.35);
    this.droneOscB?.detune.setTargetAtTime(eraDetune, now, 0.35);
    this.droneFilter?.frequency.setTargetAtTime(ERA_CUTOFF_HZ[era], now, 0.35);
    this.syncGains();
  }

  setWaterProximity(proximity: number): void {
    this.waterProximity = clamp01(proximity);
    if (!this.ctx || !this.waterGain) {
      return;
    }
    const targetGain = this.isPlaying ? this.waterProximity * 0.08 : 0;
    this.waterGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.2);
  }

  playFootstep(surface: FootstepSurface, sprinting: boolean): void {
    this.lastSfx = `footstep:${surface}`;
    if (!this.canEmitSfx()) {
      return;
    }
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const gainScale = sprinting ? 0.14 : 0.09;

    // Tactile filtered noise transient
    const noise = this.noiseBuffer ? ctx.createBufferSource() : null;
    if (noise && this.noiseBuffer) {
      noise.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      const env = ctx.createGain();
      filter.type = surface === 'water' ? 'bandpass' : 'lowpass';
      filter.frequency.value =
        surface === 'metal'
          ? 2100
          : surface === 'stone'
            ? 1450
            : surface === 'wood'
              ? 780
              : surface === 'water'
                ? 1100
                : 520;
      filter.Q.value = surface === 'metal' ? 3.5 : 1.1;

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(gainScale, now + 0.008);
      env.gain.exponentialRampToValueAtTime(
        0.0001,
        now + (surface === 'water' ? 0.14 : 0.08),
      );

      noise.connect(filter);
      filter.connect(env);
      env.connect(this.sfxGain!);
      noise.start(now);
      noise.stop(now + 0.16);
    }

    // Subtle body thump for wood/stone/metal
    const bodyOsc = ctx.createOscillator();
    const bodyEnv = ctx.createGain();
    bodyOsc.type = surface === 'metal' ? 'triangle' : 'sine';
    const basePitch =
      surface === 'metal'
        ? 230
        : surface === 'wood'
          ? 142
          : surface === 'stone'
            ? 175
            : 95;
    bodyOsc.frequency.setValueAtTime(basePitch * (0.95 + Math.random() * 0.1), now);
    bodyOsc.frequency.exponentialRampToValueAtTime(Math.max(45, basePitch * 0.55), now + 0.06);
    bodyEnv.gain.setValueAtTime(gainScale * 0.7, now);
    bodyEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    bodyOsc.connect(bodyEnv);
    bodyEnv.connect(this.sfxGain!);
    bodyOsc.start(now);
    bodyOsc.stop(now + 0.075);
  }

  playJump(): void {
    this.lastSfx = 'jump';
    this.playToneSweep(180, 340, 0.11, 'sine', 0.09);
  }

  playTimelineSwitch(era: TimelineEra): void {
    this.lastSfx = `timeline:${era}`;
    if (!this.canEmitSfx()) {
      return;
    }
    const base = era === 'PAST' ? 293.66 : era === 'PRESENT' ? 392.0 : 523.25;
    this.playToneSweep(base * 0.75, base * 1.25, 0.28, 'triangle', 0.14);
    this.playChime([base, base * 1.5], 0.06, 0.11);
  }

  playChronoExtract(): void {
    this.lastSfx = 'chrono:extract';
    if (!this.canEmitSfx()) return;
    this.playToneSweep(280, 620, 0.24, 'sine', 0.14);
    this.playChime([587.33, 880], 0.07, 0.1);
  }

  playChronoTransfer(): void {
    this.lastSfx = 'chrono:transfer';
    if (!this.canEmitSfx()) return;
    this.playToneSweep(560, 300, 0.26, 'triangle', 0.14);
    this.playChime([440, 659.25], 0.07, 0.11);
  }

  playEnergyWell(): void {
    this.lastSfx = 'well:collect';
    if (!this.canEmitSfx()) return;
    this.playChime([440, 587.33, 880], 0.08, 0.12);
  }

  playPuzzleCompleted(): void {
    this.lastSfx = 'puzzle:completed';
    if (!this.canEmitSfx()) return;
    this.playChime([293.66, 369.99, 440, 587.33], 0.11, 0.14);
  }

  playEndingSelected(): void {
    this.lastSfx = 'ending:selected';
    if (!this.canEmitSfx()) return;
    this.playChime([220, 293.66, 440, 587.33, 880], 0.14, 0.15);
  }

  playRejection(): void {
    this.lastSfx = 'action:rejected';
    if (!this.canEmitSfx()) return;
    this.playToneSweep(145, 92, 0.15, 'sawtooth', 0.07);
  }

  handleGameEvent(event: GameEvent): void {
    switch (event.type) {
      case 'TIMELINE_CHANGED':
        this.playTimelineSwitch(event.transition.toEra);
        break;
      case 'CHRONO_ACTION':
        if (event.action === 'EXTRACT_TIME') {
          this.playChronoExtract();
        } else {
          this.playChronoTransfer();
        }
        break;
      case 'ENERGY_WELL_COLLECTED':
        this.playEnergyWell();
        break;
      case 'PUZZLE_COMPLETED':
      case 'CHRONO_FRAGMENT_COLLECTED':
        this.playPuzzleCompleted();
        break;
      case 'ENDING_SELECTED':
        this.playEndingSelected();
        break;
      default:
        break;
    }
  }

  dispose(): void {
    this.disposed = true;
    try {
      this.droneOscA?.stop();
      this.droneOscB?.stop();
      this.waterSource?.stop();
      void this.ctx?.close();
    } catch {
      // Safe cleanup in restricted contexts
    }
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.droneOscA = null;
    this.droneOscB = null;
    this.droneFilter = null;
    this.droneGain = null;
    this.waterSource = null;
    this.waterGain = null;
    this.noiseBuffer = null;
  }

  private ensureGraph(): void {
    if (this.ctx || this.disposed) {
      return;
    }
    const Ctor = getAudioContextConstructor();
    if (!Ctor) {
      return;
    }

    try {
      const ctx = new Ctor();
      const master = ctx.createGain();
      const music = ctx.createGain();
      const sfx = ctx.createGain();
      music.connect(master);
      sfx.connect(master);
      master.connect(ctx.destination);

      // Ambient two-oscillator pad with warm lowpass filter
      const droneFilter = ctx.createBiquadFilter();
      droneFilter.type = 'lowpass';
      droneFilter.frequency.value = ERA_CUTOFF_HZ[this.activeEra];
      droneFilter.Q.value = 0.8;

      const droneGain = ctx.createGain();
      droneGain.gain.value = 0;

      const [freqA, freqB] = WORLD_BASE_FREQS[this.activeWorldId];
      const oscA = ctx.createOscillator();
      oscA.type = 'sine';
      oscA.frequency.value = freqA;

      const oscB = ctx.createOscillator();
      oscB.type = 'triangle';
      oscB.frequency.value = freqB;

      oscA.connect(droneFilter);
      oscB.connect(droneFilter);
      droneFilter.connect(droneGain);
      droneGain.connect(music);
      oscA.start();
      oscB.start();

      // Reusable noise buffer for footsteps & water ambience
      const sampleRate = ctx.sampleRate;
      const buffer = ctx.createBuffer(1, sampleRate, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }

      const waterSource = ctx.createBufferSource();
      waterSource.buffer = buffer;
      waterSource.loop = true;
      const waterFilter = ctx.createBiquadFilter();
      waterFilter.type = 'bandpass';
      waterFilter.frequency.value = 620;
      waterFilter.Q.value = 0.9;
      const waterGain = ctx.createGain();
      waterGain.gain.value = 0;
      waterSource.connect(waterFilter);
      waterFilter.connect(waterGain);
      waterGain.connect(music);
      waterSource.start();

      this.ctx = ctx;
      this.masterGain = master;
      this.musicGain = music;
      this.sfxGain = sfx;
      this.droneOscA = oscA;
      this.droneOscB = oscB;
      this.droneFilter = droneFilter;
      this.droneGain = droneGain;
      this.waterSource = waterSource;
      this.waterGain = waterGain;
      this.noiseBuffer = buffer;
    } catch {
      this.ctx = null;
    }
  }

  private syncGains(): void {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) {
      return;
    }
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, now, 0.04);
    this.musicGain.gain.setTargetAtTime(this.musicVolume, now, 0.08);
    this.sfxGain.gain.setTargetAtTime(this.soundVolume, now, 0.04);
    if (this.droneGain) {
      const targetDrone = this.isPlaying ? 0.045 : 0.022;
      this.droneGain.gain.setTargetAtTime(targetDrone, now, 0.25);
    }
  }

  private canEmitSfx(): boolean {
    if (this.disposed || this.muted || this.soundVolume <= 0.001) {
      return false;
    }
    return Boolean(this.ctx && this.sfxGain && this.unlocked);
  }

  private playToneSweep(
    startHz: number,
    endHz: number,
    durationSec: number,
    type: OscillatorType,
    peakGain: number,
  ): void {
    const ctx = this.ctx;
    const sfx = this.sfxGain;
    if (!ctx || !sfx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endHz), now + durationSec);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peakGain, now + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(env);
    env.connect(sfx);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  private playChime(
    notesHz: readonly number[],
    stepSec: number,
    peakGain: number,
  ): void {
    const ctx = this.ctx;
    const sfx = this.sfxGain;
    if (!ctx || !sfx) return;

    const baseNow = ctx.currentTime;
    notesHz.forEach((hz, index) => {
      const start = baseNow + index * stepSec;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(hz, start);
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(peakGain, start + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);
      osc.connect(env);
      env.connect(sfx);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }
}

let sharedAudioManager: AudioManager | null = null;

export function getSharedAudioManager(): AudioManager {
  if (!sharedAudioManager) {
    sharedAudioManager = new AudioManager();
  }
  return sharedAudioManager;
}
