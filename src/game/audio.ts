export interface ZoneAudioProfile {
  id: string;
  name: string;
  chordFreqs: [number, number, number];
  waveform: OscillatorType;
  subWaveform: OscillatorType;
  filterFreq: number;
  lfoHz: number;
  lfoDepthHz: number;
  noiseGain: number;
  noiseFilterType: BiquadFilterType;
  noiseFilterFreq: number;
  noiseQ: number;
  droneGain: number;
}

export const ZONE_AMBIENCE_CROSSFADE_SEC = 1.4;

export const ZONE_AUDIO_PROFILES: Record<string, ZoneAudioProfile> = {
  'Cyber Downtown': {
    id: 'cyber_downtown',
    name: 'Cyber Downtown',
    chordFreqs: [110.0, 164.81, 220.0], // A2 - E3 - A3 neon dusk fifth
    waveform: 'triangle',
    subWaveform: 'sine',
    filterFreq: 420,
    lfoHz: 0.18,
    lfoDepthHz: 110,
    noiseGain: 0.22, // Urban neon rain texture
    noiseFilterType: 'bandpass',
    noiseFilterFreq: 1450,
    noiseQ: 0.9,
    droneGain: 0.16,
  },
  'Sakura Twilight': {
    id: 'sakura_twilight',
    name: 'Sakura Twilight',
    chordFreqs: [146.83, 220.0, 293.66], // D3 - A3 - D4 airy blossom wash
    waveform: 'sine',
    subWaveform: 'triangle',
    filterFreq: 680,
    lfoHz: 0.24,
    lfoDepthHz: 140,
    noiseGain: 0.14, // Soft snowfall petal breeze
    noiseFilterType: 'bandpass',
    noiseFilterFreq: 2100,
    noiseQ: 1.4,
    droneGain: 0.18,
  },
  'Solar Harbor': {
    id: 'solar_harbor',
    name: 'Solar Harbor',
    chordFreqs: [98.0, 146.83, 246.94], // G2 - D3 - B3 warm amber coastal pad
    waveform: 'triangle',
    subWaveform: 'sine',
    filterFreq: 560,
    lfoHz: 0.14,
    lfoDepthHz: 130,
    noiseGain: 0.17, // Harbor wind & distant surf
    noiseFilterType: 'lowpass',
    noiseFilterFreq: 680,
    noiseQ: 0.7,
    droneGain: 0.18,
  },
  'Emerald Bio-Sector': {
    id: 'emerald_sector',
    name: 'Emerald Bio-Sector',
    chordFreqs: [82.41, 123.47, 196.0], // E2 - B2 - G3 jade misty resonance
    waveform: 'sine',
    subWaveform: 'triangle',
    filterFreq: 380,
    lfoHz: 0.31,
    lfoDepthHz: 170,
    noiseGain: 0.19, // Bio-mist filtered hiss
    noiseFilterType: 'bandpass',
    noiseFilterFreq: 980,
    noiseQ: 1.8,
    droneGain: 0.17,
  },
  'Midnight Storm Spire': {
    id: 'midnight_storm',
    name: 'Midnight Storm Spire',
    chordFreqs: [65.41, 98.0, 155.56], // C2 - G2 - Eb3 high-voltage storm rumble
    waveform: 'sawtooth',
    subWaveform: 'sawtooth',
    filterFreq: 310,
    lfoHz: 0.42,
    lfoDepthHz: 150,
    noiseGain: 0.28, // Heavy storm wind & electrical static
    noiseFilterType: 'lowpass',
    noiseFilterFreq: 520,
    noiseQ: 1.2,
    droneGain: 0.14,
  },
};

export function resolveZoneAudioProfile(zoneName: string): ZoneAudioProfile {
  return ZONE_AUDIO_PROFILES[zoneName] ?? ZONE_AUDIO_PROFILES['Cyber Downtown'];
}

interface AmbientChannelHandle {
  zoneName: string;
  profileId: string;
  gainNode: GainNode;
  cleanup: () => void;
  cleanupTimer: number | null;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private musicPlaying = false;
  private stepTimer: number | null = null;
  private stepIndex = 0;
  private targetZoneName = 'Cyber Downtown';
  private activeAmbientChannel: AmbientChannelHandle | null = null;
  private fadingAmbientChannels = new Set<AmbientChannelHandle>();

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.72;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.24;
      this.musicGain.connect(this.masterGain);

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = 0.28;
      this.ambientGain.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getAmbientNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    // 3-second seamless soft pink-tinted noise loop
    const length = Math.floor(ctx.sampleRate * 3);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.08) * 0.55;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private spawnAmbientChannel(profile: ZoneAudioProfile): AmbientChannelHandle | null {
    const ctx = this.ensureContext();
    if (!ctx || !this.ambientGain) return null;

    const now = ctx.currentTime;
    const channelGain = ctx.createGain();
    channelGain.gain.setValueAtTime(0.0001, now);
    channelGain.gain.linearRampToValueAtTime(1.0, now + ZONE_AMBIENCE_CROSSFADE_SEC);
    channelGain.connect(this.ambientGain);

    const stoppableNodes: Array<{ stop: () => void; disconnect: () => void }> = [];
    const disconnectNodes: AudioNode[] = [channelGain];

    // 1. Looping atmospheric noise layer tailored per zone weather/texture
    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = this.getAmbientNoiseBuffer(ctx);
    noiseSource.loop = true;

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = profile.noiseFilterType;
    noiseFilter.frequency.setValueAtTime(profile.noiseFilterFreq, now);
    noiseFilter.Q.setValueAtTime(profile.noiseQ, now);

    const noiseGainNode = ctx.createGain();
    noiseGainNode.gain.setValueAtTime(profile.noiseGain, now);

    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseGainNode);
    noiseGainNode.connect(channelGain);
    noiseSource.start(now);

    stoppableNodes.push(noiseSource);
    disconnectNodes.push(noiseFilter, noiseGainNode);

    // 2. Warm harmonic zone drone pad with slow LFO filter sweep
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.setValueAtTime(profile.filterFreq, now);
    droneFilter.Q.setValueAtTime(1.3, now);

    const droneGainNode = ctx.createGain();
    droneGainNode.gain.setValueAtTime(profile.droneGain, now);

    droneFilter.connect(droneGainNode);
    droneGainNode.connect(channelGain);
    disconnectNodes.push(droneFilter, droneGainNode);

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(profile.lfoHz, now);
    lfoGain.gain.setValueAtTime(profile.lfoDepthHz, now);
    lfo.connect(lfoGain);
    lfoGain.connect(droneFilter.frequency);
    lfo.start(now);
    stoppableNodes.push(lfo);
    disconnectNodes.push(lfoGain);

    profile.chordFreqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? profile.subWaveform : profile.waveform;
      osc.frequency.setValueAtTime(freq, now);
      // Subtle stereo-less analog shimmer detune across voices
      osc.detune.setValueAtTime((idx - 1) * 6, now);

      const voiceGain = ctx.createGain();
      voiceGain.gain.setValueAtTime(idx === 0 ? 0.52 : 0.28, now);

      osc.connect(voiceGain);
      voiceGain.connect(droneFilter);
      osc.start(now);
      stoppableNodes.push(osc);
      disconnectNodes.push(voiceGain);
    });

    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      for (const node of stoppableNodes) {
        try {
          node.stop();
        } catch {
          // Ignore already-stopped nodes
        }
        try {
          node.disconnect();
        } catch {
          // Ignore disconnect errors
        }
      }
      for (const node of disconnectNodes) {
        try {
          node.disconnect();
        } catch {
          // Ignore disconnect errors
        }
      }
    };

    return {
      zoneName: profile.name,
      profileId: profile.id,
      gainNode: channelGain,
      cleanup,
      cleanupTimer: null,
    };
  }

  private fadeOutAndDisposeChannel(channel: AmbientChannelHandle, durationSec: number): void {
    const ctx = this.ctx;
    if (channel.cleanupTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(channel.cleanupTimer);
      channel.cleanupTimer = null;
    }
    this.fadingAmbientChannels.add(channel);

    if (ctx) {
      const now = ctx.currentTime;
      try {
        channel.gainNode.gain.cancelScheduledValues(now);
        const currentVal = Math.max(0.0001, channel.gainNode.gain.value);
        channel.gainNode.gain.setValueAtTime(currentVal, now);
        channel.gainNode.gain.linearRampToValueAtTime(0.0001, now + durationSec);
      } catch {
        // Ignore automation errors on teardown
      }
    }

    if (typeof window !== 'undefined') {
      channel.cleanupTimer = window.setTimeout(() => {
        channel.cleanupTimer = null;
        this.fadingAmbientChannels.delete(channel);
        channel.cleanup();
      }, Math.ceil((durationSec + 0.12) * 1000));
    } else {
      this.fadingAmbientChannels.delete(channel);
      channel.cleanup();
    }
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, this.ctx.currentTime, 0.02);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setZoneAmbience(zoneName: string): void {
    const profile = resolveZoneAudioProfile(zoneName);
    this.targetZoneName = profile.name;

    if (!this.musicPlaying) return;
    if (this.activeAmbientChannel?.profileId === profile.id) return;

    if (this.activeAmbientChannel) {
      this.fadeOutAndDisposeChannel(this.activeAmbientChannel, ZONE_AMBIENCE_CROSSFADE_SEC);
      this.activeAmbientChannel = null;
    }

    const nextChannel = this.spawnAmbientChannel(profile);
    if (nextChannel) {
      this.activeAmbientChannel = nextChannel;
    }
  }

  public getZoneAmbienceState(): {
    targetZoneName: string;
    activeProfileId: string | null;
    isMusicPlaying: boolean;
    fadingCount: number;
  } {
    return {
      targetZoneName: this.targetZoneName,
      activeProfileId: this.activeAmbientChannel?.profileId ?? null,
      isMusicPlaying: this.musicPlaying,
      fadingCount: this.fadingAmbientChannels.size,
    };
  }

  private stopZoneAmbience(): void {
    if (this.activeAmbientChannel) {
      this.fadeOutAndDisposeChannel(this.activeAmbientChannel, 0.22);
      this.activeAmbientChannel = null;
    }
    for (const channel of Array.from(this.fadingAmbientChannels)) {
      this.fadeOutAndDisposeChannel(channel, 0.18);
    }
  }

  public startMusic(): void {
    if (this.musicPlaying) return;
    this.ensureContext();
    this.musicPlaying = true;
    this.stepIndex = 0;

    // Start ambient loop matching current HUD district zone immediately
    this.setZoneAmbience(this.targetZoneName);

    const stepMs = 115; // ~130 BPM 16th-note pulse
    const schedule = () => {
      if (!this.musicPlaying) return;
      this.triggerBeatStep(this.stepIndex++);
      this.stepTimer = window.setTimeout(schedule, stepMs);
    };
    this.stepTimer = window.setTimeout(schedule, 30);
  }

  public stopMusic(): void {
    this.musicPlaying = false;
    if (this.stepTimer !== null) {
      window.clearTimeout(this.stepTimer);
      this.stepTimer = null;
    }
    this.stopZoneAmbience();
  }

  private triggerBeatStep(step: number): void {
    if (this.muted || !this.ctx || !this.musicGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const barStep = step % 16;

    // Driving cyber-bass pulse on 8th notes
    if (barStep % 2 === 0) {
      const rootNotes = [55.0, 55.0, 65.41, 73.42]; // A1, A1, C2, D2
      const barIdx = Math.floor(step / 16) % rootNotes.length;
      const freq = rootNotes[barIdx] * (barStep === 14 ? 1.5 : 1);
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(520, now);
      filter.frequency.exponentialRampToValueAtTime(140, now + 0.1);
      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.115);
    }

    // Kick on 0, 4, 8, 12
    if (barStep % 4 === 0) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(135, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.09);
      gain.gain.setValueAtTime(0.55, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.105);
    }

    // Crisp off-beat hi-hat
    if (barStep % 4 === 2) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(6400, now);
      filter.type = 'highpass';
      filter.frequency.value = 5000;
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.05);
    }

    // Subtle cyber arpeggio accent
    if (barStep % 4 === 1 || barStep === 11) {
      const arpFreqs = [440, 523.25, 659.25, 783.99];
      const f = arpFreqs[(step + barStep) % arpFreqs.length];
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.09);
    }
  }

  public playCoin(combo = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const pitchBoost = 1 + Math.min(8, combo % 10) * 0.035;

    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(987.77 * pitchBoost, now);
    osc.frequency.setValueAtTime(1318.51 * pitchBoost, now + 0.045);
    osc2.frequency.setValueAtTime(1975.53 * pitchBoost, now + 0.045);

    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc2.start(now + 0.045);
    osc.stop(now + 0.19);
    osc2.stop(now + 0.19);
  }

  public playLaneSwitch(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.055);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playJump(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(580, now + 0.16);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playSlide(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(85, now + 0.18);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + 0.18);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playPowerUp(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.045;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  }

  public playShieldSave(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.28);
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.31);
  }

  public playCrownDethrone(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    // Triumphant cyber-gold royal fanfare (C5 - E5 - G5 - B5 - C6 - E6)
    const fanfare = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51];
    fanfare.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + idx * 0.065;
      const dur = idx >= fanfare.length - 2 ? 0.36 : 0.19;
      osc.type = 'triangle';
      sub.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      sub.frequency.setValueAtTime(freq * 0.5, t);
      gain.gain.setValueAtTime(0.24, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      sub.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      sub.start(t);
      osc.stop(t + dur + 0.02);
      sub.stop(t + dur + 0.02);
    });
  }

  public playCrash(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;

    // Low impact boom
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.35);
    gain.gain.setValueAtTime(0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.37);

    // Metallic crunch noise burst
    const bufferSize = Math.floor(ctx.sampleRate * 0.24);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1200;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.36, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.masterGain);
    noise.start(now);
  }
}

export const soundEngine = new SoundEngine();

export function triggerHaptic(pattern: number | number[]): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore on unsupported browsers
  }
}
