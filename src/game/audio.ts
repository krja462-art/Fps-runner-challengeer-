import { scaleVibrationPattern } from './haptics';
import type { ZoneEventId } from './types';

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
export const LOBBY_MUSIC_URL = './assets/aistudio/Sector_Cleared_e8c1280c.mp3';
export const GAMEPLAY_MUSIC_URL = './assets/aistudio/Low_Light_in_Sector_Nine_298614ec.mp3';
export const WIN_MUSIC_URL = './assets/aistudio/Victory_Ascension_rgm.mp3';
export const DEFEAT_MUSIC_URL = './assets/aistudio/The_Last_Handshake_1d509164.mp3';

export const ZONE_AUDIO_PROFILES: Record<string, ZoneAudioProfile> = {
  'Cyber Downtown': {
    id: 'cyber_downtown',
    name: 'Cyber Downtown',
    chordFreqs: [110.0, 164.81, 220.0], // A2 - E3 - A3 warm dusk city air
    waveform: 'sine',
    subWaveform: 'sine',
    filterFreq: 340,
    lfoHz: 0.11,
    lfoDepthHz: 75,
    noiseGain: 0.24, // Smooth open-air boulevard breeze & distant city hush
    noiseFilterType: 'lowpass',
    noiseFilterFreq: 760,
    noiseQ: 0.55,
    droneGain: 0.12,
  },
  'Sakura Twilight': {
    id: 'sakura_twilight',
    name: 'Sakura Twilight',
    chordFreqs: [146.83, 220.0, 293.66], // D3 - A3 - D4 soft evening twilight breeze
    waveform: 'sine',
    subWaveform: 'triangle',
    filterFreq: 460,
    lfoHz: 0.13,
    lfoDepthHz: 90,
    noiseGain: 0.2, // Silky gentle petal wind
    noiseFilterType: 'lowpass',
    noiseFilterFreq: 980,
    noiseQ: 0.6,
    droneGain: 0.12,
  },
  'Solar Harbor': {
    id: 'solar_harbor',
    name: 'Solar Harbor',
    chordFreqs: [98.0, 146.83, 246.94], // G2 - D3 - B3 warm coastal highway breeze
    waveform: 'sine',
    subWaveform: 'sine',
    filterFreq: 400,
    lfoHz: 0.09,
    lfoDepthHz: 85,
    noiseGain: 0.23, // Warm harbor wind & distant ocean air
    noiseFilterType: 'lowpass',
    noiseFilterFreq: 620,
    noiseQ: 0.5,
    droneGain: 0.13,
  },
  'Emerald Bio-Sector': {
    id: 'emerald_sector',
    name: 'Emerald Bio-Sector',
    chordFreqs: [82.41, 123.47, 196.0], // E2 - B2 - G3 calm misty avenue resonance
    waveform: 'sine',
    subWaveform: 'triangle',
    filterFreq: 320,
    lfoHz: 0.14,
    lfoDepthHz: 95,
    noiseGain: 0.22, // Soft misty skyline air
    noiseFilterType: 'bandpass',
    noiseFilterFreq: 680,
    noiseQ: 0.75,
    droneGain: 0.12,
  },
  'Midnight Storm Spire': {
    id: 'midnight_storm',
    name: 'Midnight Storm Spire',
    chordFreqs: [65.41, 98.0, 155.56], // C2 - G2 - Eb3 deep smooth nocturnal thunder-air bed
    waveform: 'triangle',
    subWaveform: 'sine',
    filterFreq: 250,
    lfoHz: 0.16,
    lfoDepthHz: 80,
    noiseGain: 0.28, // Deep rolling storm wind rush (zero harsh static)
    noiseFilterType: 'lowpass',
    noiseFilterFreq: 460,
    noiseQ: 0.65,
    droneGain: 0.11,
  },
};

export function resolveZoneAudioProfile(zoneName: string): ZoneAudioProfile {
  return ZONE_AUDIO_PROFILES[zoneName] ?? ZONE_AUDIO_PROFILES['Cyber Downtown'];
}

/**
 * Physical acoustic Doppler frequency ratio: f_obs / f_src = c / (c - v_radial)
 * where c = 343 m/s, distanceZ < 0 is approaching ahead of listener, distanceZ > 0 is receding behind.
 */
export function computeDopplerFrequencyRatio(
  relativeSpeedMs: number,
  distanceZ: number,
  lateralOffsetM = 2.0,
): number {
  const safeSpeed = Number.isFinite(relativeSpeedMs) ? Math.max(0, relativeSpeedMs) : 0;
  const safeLat = Math.max(0.5, Number.isFinite(lateralOffsetM) ? Math.abs(lateralOffsetM) : 2.0);
  const safeDz = Number.isFinite(distanceZ) ? distanceZ : 0;
  const dist = Math.hypot(safeDz, safeLat);
  const radialSpeed = dist > 0.001 ? safeSpeed * (-safeDz / dist) : 0;
  const denom = Math.max(120, 343 - radialSpeed);
  return Math.max(0.64, Math.min(1.42, 343 / denom));
}

/**
 * Blends physical metro tunnel proximity (0..1) with active Tunnel Rush zone intensity.
 */
export function computeTunnelAcousticLevel(
  tunnelProximity: number,
  isTunnelRush: boolean,
): number {
  const prox = Number.isFinite(tunnelProximity) ? Math.max(0, Math.min(1, tunnelProximity)) : 0;
  return Math.max(0, Math.min(1, prox * 0.88 + (isTunnelRush ? 0.34 : 0)));
}

interface AmbientChannelHandle {
  zoneName: string;
  profileId: string;
  gainNode: GainNode;
  cleanup: () => void;
  cleanupTimer: number | null;
}

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private sfxNoiseBuffer: AudioBuffer | null = null;
  private audioUnlockAttached = false;
  private muted = false;
  private userMuted = false;
  private platformMuted = false;
  private musicEnabled = true;
  private sfxEnabled = true;
  private musicVolume = 0.78;
  private sfxVolume = 0.85;
  private musicPlaying = false;
  private stepTimer: number | null = null;
  private stepIndex = 0;
  private footstepVariantCounter = 0;
  private targetZoneName = 'Cyber Downtown';
  private activeAmbientChannel: AmbientChannelHandle | null = null;
  private fadingAmbientChannels = new Set<AmbientChannelHandle>();
  private rainChannel: {
    gainNode: GainNode;
    cleanup: () => void;
    cleanupTimer: number | null;
  } | null = null;
  private rainIntensity = 0;
  private waterfallChannel: {
    gainNode: GainNode;
    cleanup: () => void;
    cleanupTimer: number | null;
  } | null = null;
  private waterfallIntensity = 0;
  private lastWaterfallScheduledGain = -1;
  private speedWindChannel: {
    gainNode: GainNode;
    windFilter: BiquadFilterNode;
    humOsc: OscillatorNode;
    humGain: GainNode;
    cleanup: () => void;
  } | null = null;
  private speedWindLevel = 0;
  private hoverHumChannel: {
    gainNode: GainNode;
    oscA: OscillatorNode;
    oscB: OscillatorNode;
    cleanup: () => void;
  } | null = null;
  private lobbyAudio: HTMLAudioElement | null = null;
  private lobbyMusicRequested = false;
  private lobbyMusicPlaying = false;
  private lobbyUnlockListenerAttached = false;
  private gameplayAudio: HTMLAudioElement | null = null;
  private gameplayMusicRequested = false;
  private gameplayMusicPlaying = false;
  private winAudio: HTMLAudioElement | null = null;
  private winMusicRequested = false;
  private winMusicPlaying = false;
  private winFadeTimer: number | null = null;
  private defeatAudio: HTMLAudioElement | null = null;
  private defeatMusicRequested = false;
  private defeatMusicPlaying = false;
  private defeatFadeTimer: number | null = null;
  private lastSfxTimeByKey = new Map<string, number>();
  private stereoPanPool: Array<{ pan: number; node: StereoPannerNode }> = [];
  private lastRainScheduledGain = -1;
  private lastSpeedParamScheduleTime = -1;
  private lastSpeedScheduledFactor = -1;
  private lastHoverParamScheduleTime = -1;
  private lastHoverScheduledRatio = -1;
  private tunnelSendGain: GainNode | null = null;
  private tunnelWetGain: GainNode | null = null;
  private tunnelReverbBuffer: AudioBuffer | null = null;
  private tunnelReverbLevel = 0;
  private lastTunnelScheduleTime = -1;
  private lastTunnelScheduledLevel = -1;

  /**
   * Prevents overlapping identical SFX voices from stacking and clipping on mobile speakers.
   */
  private allowSfxVoice(key: string, ctx: AudioContext, minGapSec: number): boolean {
    const now = ctx.currentTime;
    const prev = this.lastSfxTimeByKey.get(key);
    if (prev !== undefined && now >= prev && now - prev < minGapSec) {
      return false;
    }
    this.lastSfxTimeByKey.set(key, now);
    return true;
  }

  private attachAudioUnlockListeners(): void {
    if (this.audioUnlockAttached || typeof window === 'undefined') return;
    if (typeof window.addEventListener !== 'function') return;
    this.audioUnlockAttached = true;
    window.addEventListener('pointerdown', this.handleGlobalAudioUnlock, true);
    window.addEventListener('touchstart', this.handleGlobalAudioUnlock, true);
    window.addEventListener('keydown', this.handleGlobalAudioUnlock, true);
  }

  private detachAudioUnlockListeners(): void {
    if (!this.audioUnlockAttached || typeof window === 'undefined') return;
    this.audioUnlockAttached = false;
    window.removeEventListener('pointerdown', this.handleGlobalAudioUnlock, true);
    window.removeEventListener('touchstart', this.handleGlobalAudioUnlock, true);
    window.removeEventListener('keydown', this.handleGlobalAudioUnlock, true);
  }

  private handleGlobalAudioUnlock = (): void => {
    this.unlock();
    if (this.ctx && this.ctx.state === 'running') {
      this.detachAudioUnlockListeners();
    }
  };

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      // Use 'playback' latencyHint so Android WebView / mobile Chromium allocates a smooth hardware ring buffer (zero SFX buffering/crackling under 60 FPS WebGL)
      try {
        this.ctx = new AudioCtx({ latencyHint: 'playback' });
      } catch {
        this.ctx = new AudioCtx();
      }
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.80;

      // Studio 2-stage mastering bus: warm ultrasonic rolloff + transparent soft-knee limiter (zero clipping or pumping artifacts)
      const masterWarmth = this.ctx.createBiquadFilter();
      masterWarmth.type = 'lowpass';
      masterWarmth.frequency.value = 14200;
      masterWarmth.Q.value = 0.5;
      this.masterGain.connect(masterWarmth);

      if (typeof this.ctx.createDynamicsCompressor === 'function') {
        const limiter = this.ctx.createDynamicsCompressor();
        limiter.threshold.value = -12;
        limiter.knee.value = 18;
        limiter.ratio.value = 4.5;
        limiter.attack.value = 0.005;
        limiter.release.value = 0.10;
        masterWarmth.connect(limiter);
        limiter.connect(this.ctx.destination);
      } else {
        masterWarmth.connect(this.ctx.destination);
      }

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicEnabled ? 0.10 : 0;
      this.musicGain.connect(this.masterGain);

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = this.musicEnabled ? 0.20 : 0;
      this.ambientGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxEnabled ? 0.78 : 0;
      this.sfxGain.connect(this.masterGain);

      // Parallel Tunnel Acoustic Reverb Bus (stereo concrete IR ConvolverNode + warm wall-absorption filter)
      this.tunnelSendGain = this.ctx.createGain();
      this.tunnelSendGain.gain.value = 0;
      this.tunnelWetGain = this.ctx.createGain();
      this.tunnelWetGain.gain.value = 0.74;
      const tunnelDamp = this.ctx.createBiquadFilter();
      tunnelDamp.type = 'lowpass';
      tunnelDamp.frequency.value = 3100;
      tunnelDamp.Q.value = 0.65;

      this.sfxGain.connect(this.tunnelSendGain);
      this.tunnelSendGain.connect(tunnelDamp);
      if (typeof this.ctx.createConvolver === 'function') {
        const convolver = this.ctx.createConvolver();
        convolver.buffer = this.getTunnelImpulseResponse(this.ctx);
        tunnelDamp.connect(convolver);
        convolver.connect(this.tunnelWetGain);
      } else {
        tunnelDamp.connect(this.tunnelWetGain);
      }
      this.tunnelWetGain.connect(this.masterGain);

      // Pre-allocate 7 static stereo panner buses once so spatial SFX never leak permanent StereoPannerNodes into the audio graph
      this.stereoPanPool = [];
      if (typeof this.ctx.createStereoPanner === 'function') {
        const panSlots = [-0.75, -0.45, -0.18, 0, 0.18, 0.45, 0.75];
        for (const panVal of panSlots) {
          const panner = this.ctx.createStereoPanner();
          panner.pan.value = panVal;
          panner.connect(this.sfxGain);
          this.stereoPanPool.push({ pan: panVal, node: panner });
        }
      }
    }
    if (this.ctx.state === 'suspended') {
      this.attachAudioUnlockListeners();
      void this.ctx.resume().then(() => {
        if (this.ctx?.state === 'running') {
          this.detachAudioUnlockListeners();
          if (this.rainIntensity > 0.01 && !this.rainChannel && !this.muted && this.sfxEnabled) {
            this.setRainAmbience(this.rainIntensity);
          }
          if (this.waterfallIntensity > 0.01 && !this.waterfallChannel && !this.muted && this.sfxEnabled) {
            this.setWaterfallAmbience(this.waterfallIntensity);
          }
        }
      }).catch(() => {});
    }
    return this.ctx;
  }

  private getAmbientNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    // 3-second seamless soft pink-tinted noise loop for zone ambient wash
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

  private getSfxNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.sfxNoiseBuffer && this.sfxNoiseBuffer.sampleRate === ctx.sampleRate) {
      return this.sfxNoiseBuffer;
    }
    // 2.5-second full-amplitude crisp white noise buffer for punchy footsteps, pass-by whoosh, slides & rain
    const length = Math.floor(ctx.sampleRate * 2.5);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.sfxNoiseBuffer = buffer;
    return buffer;
  }

  /**
   * Procedural stereo concrete metro-tunnel Impulse Response (1.15s) with discrete
   * early wall/ceiling slap reflections plus warm low-passed diffuse decay tail.
   */
  private getTunnelImpulseResponse(ctx: AudioContext): AudioBuffer {
    if (this.tunnelReverbBuffer && this.tunnelReverbBuffer.sampleRate === ctx.sampleRate) {
      return this.tunnelReverbBuffer;
    }
    const sr = ctx.sampleRate;
    const duration = 1.15;
    const length = Math.max(1, Math.floor(sr * duration));
    const buffer = ctx.createBuffer(2, length, sr);

    const earlyReflectionsMs: Array<[number, number, number]> = [
      [11, 0.46, 0.34],
      [19, 0.32, 0.44],
      [31, 0.28, 0.22],
      [47, 0.18, 0.24],
      [68, 0.14, 0.13],
    ];

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let lpState = 0;
      for (let i = 0; i < length; i++) {
        const t = i / sr;
        const env = Math.exp(-t * 4.2) * Math.min(1, t / 0.015);
        const white = (Math.random() * 2 - 1) * env * 0.36;
        lpState = lpState * 0.64 + white * 0.36;
        data[i] = lpState;
      }
      for (const [ms, ampL, ampR] of earlyReflectionsMs) {
        const idx = Math.min(length - 1, Math.floor(((ms + ch * 2.5) / 1000) * sr));
        data[idx] += ch === 0 ? ampL : ampR;
      }
    }

    this.tunnelReverbBuffer = buffer;
    return buffer;
  }

  /**
   * Smoothly drives real-time concrete tunnel reverb wet send across all SFX (pass-bys,
   * footsteps, jumps, slides, horns) when entering or racing past Metro Neon Tunnel sections.
   */
  public setTunnelReverb(level: number): void {
    const clamped = Number.isFinite(level) ? Math.max(0, Math.min(1, level)) : 0;
    this.tunnelReverbLevel = this.muted || !this.sfxEnabled ? 0 : clamped;
    const ctx = this.ctx;
    if (!ctx || !this.tunnelSendGain || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const targetSend = this.muted || !this.sfxEnabled ? 0 : this.tunnelReverbLevel * 0.78;
    if (
      this.lastTunnelScheduleTime >= 0 &&
      now >= this.lastTunnelScheduleTime &&
      now - this.lastTunnelScheduleTime < 0.08 &&
      Math.abs(targetSend - this.lastTunnelScheduledLevel) < 0.03
    ) {
      return;
    }
    this.lastTunnelScheduleTime = now;
    this.lastTunnelScheduledLevel = targetSend;
    this.tunnelSendGain.gain.setTargetAtTime(targetSend, now, 0.085);
  }

  public getTunnelReverbLevel(): number {
    return this.tunnelReverbLevel;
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

    // 1. Looping natural outdoor skyline air/wind layer with gentle organic wind-swell modulation
    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = this.getAmbientNoiseBuffer(ctx);
    noiseSource.loop = true;

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = profile.noiseFilterType;
    noiseFilter.frequency.setValueAtTime(profile.noiseFilterFreq, now);
    noiseFilter.Q.setValueAtTime(profile.noiseQ, now);

    // Slow organic wind-breathing LFO makes the city air feel alive and natural rather than static hiss
    const windLfo = ctx.createOscillator();
    const windLfoGain = ctx.createGain();
    windLfo.type = 'sine';
    windLfo.frequency.setValueAtTime(Math.max(0.07, profile.lfoHz * 0.72), now);
    windLfoGain.gain.setValueAtTime(profile.noiseFilterFreq * 0.24, now);
    windLfo.connect(windLfoGain);
    windLfoGain.connect(noiseFilter.frequency);
    windLfo.start(now);

    const noiseGainNode = ctx.createGain();
    noiseGainNode.gain.setValueAtTime(profile.noiseGain, now);

    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseGainNode);
    noiseGainNode.connect(channelGain);
    noiseSource.start(now);

    stoppableNodes.push(noiseSource, windLfo);
    disconnectNodes.push(noiseFilter, windLfoGain, noiseGainNode);

    // 2. Silky warm atmospheric harmonic bed with gentle non-resonant lowpass breathing
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.setValueAtTime(profile.filterFreq, now);
    droneFilter.Q.setValueAtTime(0.65, now);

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

  private ensureLobbyAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.lobbyAudio) {
      const audio = new Audio(LOBBY_MUSIC_URL);
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = 0.42;
      audio.muted = this.muted || !this.musicEnabled;
      audio.addEventListener?.('play', () => {
        this.lobbyMusicPlaying = true;
      });
      audio.addEventListener?.('pause', () => {
        this.lobbyMusicPlaying = false;
      });
      this.lobbyAudio = audio;
    }
    return this.lobbyAudio;
  }

  private detachLobbyUnlockListeners(): void {
    if (!this.lobbyUnlockListenerAttached || typeof window === 'undefined') return;
    this.lobbyUnlockListenerAttached = false;
    window.removeEventListener('pointerdown', this.handleLobbyUserGesture, true);
    window.removeEventListener('keydown', this.handleLobbyUserGesture, true);
  }

  private attachLobbyUnlockListeners(): void {
    if (this.lobbyUnlockListenerAttached || typeof window === 'undefined') return;
    if (typeof window.addEventListener !== 'function') return;
    this.lobbyUnlockListenerAttached = true;
    window.addEventListener('pointerdown', this.handleLobbyUserGesture, true);
    window.addEventListener('keydown', this.handleLobbyUserGesture, true);
  }

  private handleLobbyUserGesture = (): void => {
    if (!this.lobbyMusicRequested || this.muted || !this.musicEnabled || this.musicPlaying) {
      this.detachLobbyUnlockListeners();
      return;
    }
    this.tryPlayLobbyAudio();
  };

  private tryPlayLobbyAudio(): void {
    const audio = this.ensureLobbyAudio();
    if (!audio || this.muted || !this.musicEnabled || !this.lobbyMusicRequested || this.musicPlaying) return;
    audio.muted = false;
    audio.volume = 0.42;
    try {
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            if (!this.lobbyMusicRequested || this.muted || !this.musicEnabled || this.musicPlaying) {
              try {
                audio.pause();
              } catch {
                // Ignore pause errors
              }
              this.lobbyMusicPlaying = false;
              return;
            }
            this.lobbyMusicPlaying = true;
            this.detachLobbyUnlockListeners();
          })
          .catch(() => {
            // Browser autoplay policy requires first user gesture; retry automatically on interaction
            this.lobbyMusicPlaying = false;
            this.attachLobbyUnlockListeners();
          });
      } else {
        this.lobbyMusicPlaying = true;
        this.detachLobbyUnlockListeners();
      }
    } catch {
      this.lobbyMusicPlaying = false;
      this.attachLobbyUnlockListeners();
    }
  }

  public startLobbyMusic(): void {
    this.stopWinMusic();
    this.stopDefeatMusic();
    this.lobbyMusicRequested = true;
    if (this.musicPlaying) return;
    if (this.muted || !this.musicEnabled) {
      if (this.lobbyAudio) {
        this.lobbyAudio.muted = true;
      }
      return;
    }
    this.tryPlayLobbyAudio();
  }

  public stopLobbyMusic(): void {
    this.lobbyMusicRequested = false;
    this.detachLobbyUnlockListeners();
    if (this.lobbyAudio) {
      try {
        this.lobbyAudio.pause();
      } catch {
        // Ignore pause errors in non-DOM test shims
      }
    }
    this.lobbyMusicPlaying = false;
  }

  private ensureGameplayAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.gameplayAudio) {
      const audio = new Audio(GAMEPLAY_MUSIC_URL);
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = 0.46;
      audio.muted = this.muted || !this.musicEnabled;
      audio.addEventListener?.('play', () => {
        this.gameplayMusicPlaying = true;
      });
      audio.addEventListener?.('pause', () => {
        this.gameplayMusicPlaying = false;
      });
      this.gameplayAudio = audio;
    }
    return this.gameplayAudio;
  }

  private tryPlayGameplayAudio(): void {
    const audio = this.ensureGameplayAudio();
    if (!audio || this.muted || !this.musicEnabled || !this.gameplayMusicRequested || !this.musicPlaying) {
      return;
    }
    audio.muted = false;
    audio.volume = 0.46;
    try {
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            if (!this.gameplayMusicRequested || !this.musicPlaying || this.muted || !this.musicEnabled) {
              try {
                audio.pause();
              } catch {
                // Ignore pause errors
              }
              this.gameplayMusicPlaying = false;
              return;
            }
            this.gameplayMusicPlaying = true;
          })
          .catch(() => {
            this.gameplayMusicPlaying = false;
            this.attachAudioUnlockListeners();
          });
      } else {
        this.gameplayMusicPlaying = true;
      }
    } catch {
      this.gameplayMusicPlaying = false;
      this.attachAudioUnlockListeners();
    }
  }

  private stopGameplayAudio(resetTime = false): void {
    this.gameplayMusicRequested = false;
    if (this.gameplayAudio) {
      try {
        this.gameplayAudio.pause();
        if (resetTime) this.gameplayAudio.currentTime = 0;
      } catch {
        // Ignore pause errors in non-DOM test shims
      }
    }
    this.gameplayMusicPlaying = false;
  }

  public getGameplayMusicState(): {
    url: string;
    isRequested: boolean;
    isPlaying: boolean;
    muted: boolean;
  } {
    return {
      url: GAMEPLAY_MUSIC_URL,
      isRequested: this.gameplayMusicRequested,
      isPlaying: this.gameplayMusicPlaying,
      muted: this.muted || !this.musicEnabled,
    };
  }

  private ensureWinAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.winAudio) {
      const audio = new Audio(WIN_MUSIC_URL);
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = 0.52;
      audio.muted = this.muted || !this.musicEnabled;
      audio.addEventListener?.('play', () => {
        this.winMusicPlaying = true;
      });
      audio.addEventListener?.('pause', () => {
        this.winMusicPlaying = false;
      });
      this.winAudio = audio;
    }
    return this.winAudio;
  }

  private clearWinFadeTimer(): void {
    if (this.winFadeTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.winFadeTimer);
    }
    this.winFadeTimer = null;
  }

  private fadeWinAudioTo(audio: HTMLAudioElement, targetVol: number, durationMs = 950): void {
    this.clearWinFadeTimer();
    if (typeof window === 'undefined') {
      audio.volume = targetVol;
      return;
    }
    const startVol = 0.05;
    const steps = 16;
    const stepMs = Math.max(25, Math.floor(durationMs / steps));
    let idx = 0;
    audio.volume = startVol;
    this.winFadeTimer = window.setInterval(() => {
      if (!this.winMusicRequested || this.muted || !this.musicEnabled) {
        this.clearWinFadeTimer();
        return;
      }
      idx += 1;
      const t = Math.min(1, idx / steps);
      // Smooth ease-out curve for cinematic anthem bloom
      const eased = 1 - Math.pow(1 - t, 2.2);
      audio.volume = Math.max(0, Math.min(1, startVol + (targetVol - startVol) * eased));
      if (t >= 1) {
        this.clearWinFadeTimer();
      }
    }, stepMs);
  }

  /**
   * Studio Orchestral Victory Fanfare (layered immediately over Victory Anthem MP3):
   * - Concert timpani / sub-bass triumph hit
   * - Stereo-detuned warm brass power-chord swell (C major 9)
   * - Heroic ascending horn melody + crystalline shimmer arpeggio tail
   */
  public playVictoryFanfare(): void {
    const ctx = this.ensureContext();
    const out = this.sfxGain ?? this.masterGain;
    if (!ctx || !out || this.muted || (!this.musicEnabled && !this.sfxEnabled)) return;
    const now = ctx.currentTime;

    // 1. Concert Timpani / Sub-Bass Triumph Impact
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(130.81, now); // C3
    subOsc.frequency.exponentialRampToValueAtTime(49.0, now + 0.52); // G1 punch
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.32, now + 0.025);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
    subOsc.connect(subGain);
    subGain.connect(out);
    subOsc.start(now);
    subOsc.stop(now + 1.5);

    // 2. Warm Stereo-Detuned Brass Power Chord Swell (C4 - G4 - C5 - E5 - D5)
    const chord = [261.63, 392.0, 523.25, 659.25, 587.33];
    const brassFilter = ctx.createBiquadFilter();
    brassFilter.type = 'lowpass';
    brassFilter.frequency.setValueAtTime(440, now);
    brassFilter.frequency.exponentialRampToValueAtTime(3200, now + 0.58);
    brassFilter.frequency.exponentialRampToValueAtTime(1450, now + 2.4);
    brassFilter.Q.setValueAtTime(1.1, now);
    const brassBus = ctx.createGain();
    brassBus.gain.setValueAtTime(0.001, now);
    brassBus.gain.linearRampToValueAtTime(0.16, now + 0.22);
    brassBus.gain.setValueAtTime(0.15, now + 0.95);
    brassBus.gain.exponentialRampToValueAtTime(0.0008, now + 2.55);
    brassFilter.connect(brassBus);
    brassBus.connect(out);

    chord.forEach((freq, i) => {
      const detuneSpread = (i - 2) * 5.5;
      [-1, 1].forEach((side) => {
        const osc = ctx.createOscillator();
        osc.type = i === 0 ? 'triangle' : 'sawtooth';
        osc.frequency.setValueAtTime(freq, now + 0.02);
        osc.detune.setValueAtTime(detuneSpread + side * 4.5, now + 0.02);
        osc.connect(brassFilter);
        osc.start(now + 0.02);
        osc.stop(now + 2.6);
      });
    });

    // 3. Heroic Rising Melody (G4 -> C5 -> E5 -> G5 -> B5 -> C6)
    const melody: Array<{ freq: number; t: number; dur: number; vel: number }> = [
      { freq: 392.0, t: 0.06, dur: 0.20, vel: 0.14 },
      { freq: 523.25, t: 0.20, dur: 0.20, vel: 0.16 },
      { freq: 659.25, t: 0.34, dur: 0.22, vel: 0.18 },
      { freq: 783.99, t: 0.48, dur: 0.26, vel: 0.20 },
      { freq: 987.77, t: 0.68, dur: 0.28, vel: 0.19 },
      { freq: 1046.5, t: 0.90, dur: 1.35, vel: 0.22 },
    ];
    melody.forEach((n) => {
      const lead = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const lpf = ctx.createBiquadFilter();
      const g = ctx.createGain();
      lead.type = 'sawtooth';
      overtone.type = 'triangle';
      lead.frequency.setValueAtTime(n.freq, now + n.t);
      overtone.frequency.setValueAtTime(n.freq * 2, now + n.t);
      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(2400, now + n.t);
      lpf.frequency.exponentialRampToValueAtTime(1100, now + n.t + n.dur);
      g.gain.setValueAtTime(0.001, now + n.t);
      g.gain.linearRampToValueAtTime(n.vel, now + n.t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0008, now + n.t + n.dur);
      lead.connect(lpf);
      overtone.connect(lpf);
      lpf.connect(g);
      g.connect(out);
      lead.start(now + n.t);
      overtone.start(now + n.t);
      lead.stop(now + n.t + n.dur + 0.04);
      overtone.stop(now + n.t + n.dur + 0.04);
    });

    // 4. Crystalline Stardust Shimmer Arpeggio Tail
    const shimmer = [1318.51, 1567.98, 1975.53, 2093.0];
    shimmer.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const t = now + 0.96 + idx * 0.085;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0008, t);
      g.gain.linearRampToValueAtTime(0.065, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0006, t + 0.95);
      osc.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + 1.0);
    });
  }

  private tryPlayWinAudio(resetTime = false): void {
    const audio = this.ensureWinAudio();
    if (!audio || this.muted || !this.musicEnabled || !this.winMusicRequested) {
      return;
    }
    audio.muted = false;
    if (resetTime) {
      try {
        audio.currentTime = 0;
      } catch {
        // Ignore seek errors before metadata loads
      }
    }
    this.fadeWinAudioTo(audio, 0.62, 950);
    try {
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            if (!this.winMusicRequested || this.muted || !this.musicEnabled) {
              this.clearWinFadeTimer();
              try {
                audio.pause();
              } catch {
                // Ignore pause errors
              }
              this.winMusicPlaying = false;
              return;
            }
            this.winMusicPlaying = true;
          })
          .catch(() => {
            this.winMusicPlaying = false;
            this.attachAudioUnlockListeners();
          });
      } else {
        this.winMusicPlaying = true;
      }
    } catch {
      this.winMusicPlaying = false;
      this.attachAudioUnlockListeners();
    }
  }

  public startWinMusic(): void {
    this.stopLobbyMusic();
    this.stopGameplayAudio(false);
    this.stopDefeatMusic();
    this.winMusicRequested = true;
    if (this.muted || !this.musicEnabled) {
      if (this.winAudio) {
        this.winAudio.muted = true;
      }
      return;
    }
    this.playVictoryFanfare();
    this.tryPlayWinAudio(true);
  }

  public stopWinMusic(): void {
    this.winMusicRequested = false;
    this.clearWinFadeTimer();
    if (this.winAudio) {
      try {
        this.winAudio.pause();
        this.winAudio.currentTime = 0;
      } catch {
        // Ignore pause errors in non-DOM test shims
      }
    }
    this.winMusicPlaying = false;
  }

  public getWinMusicState(): {
    url: string;
    isRequested: boolean;
    isPlaying: boolean;
    muted: boolean;
  } {
    return {
      url: WIN_MUSIC_URL,
      isRequested: this.winMusicRequested,
      isPlaying: this.winMusicPlaying,
      muted: this.muted || !this.musicEnabled,
    };
  }

  private ensureDefeatAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.defeatAudio) {
      const audio = new Audio(DEFEAT_MUSIC_URL);
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = 0.54;
      audio.muted = this.muted || !this.musicEnabled;
      audio.addEventListener?.('play', () => {
        this.defeatMusicPlaying = true;
      });
      audio.addEventListener?.('pause', () => {
        this.defeatMusicPlaying = false;
      });
      this.defeatAudio = audio;
    }
    return this.defeatAudio;
  }

  private clearDefeatFadeTimer(): void {
    if (this.defeatFadeTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.defeatFadeTimer);
    }
    this.defeatFadeTimer = null;
  }

  private fadeDefeatAudioTo(audio: HTMLAudioElement, targetVol: number, durationMs = 850): void {
    this.clearDefeatFadeTimer();
    if (typeof window === 'undefined') {
      audio.volume = targetVol;
      return;
    }
    const startVol = 0.05;
    const steps = 14;
    const stepMs = Math.max(25, Math.floor(durationMs / steps));
    let idx = 0;
    audio.volume = startVol;
    this.defeatFadeTimer = window.setInterval(() => {
      if (!this.defeatMusicRequested || this.muted || !this.musicEnabled) {
        this.clearDefeatFadeTimer();
        return;
      }
      idx += 1;
      const t = Math.min(1, idx / steps);
      audio.volume = Math.max(0, Math.min(1, startVol + (targetVol - startVol) * t));
      if (t >= 1) {
        this.clearDefeatFadeTimer();
      }
    }, stepMs);
  }

  /**
   * Composed Orchestral Defeat Sting: deep low brass minor chord descending gently into sub-bass resonance.
   */
  public playDefeatSting(): void {
    const ctx = this.ensureContext();
    const out = this.sfxGain ?? this.masterGain;
    if (!ctx || !out || this.muted || (!this.musicEnabled && !this.sfxEnabled)) return;
    const now = ctx.currentTime;

    const sub = ctx.createOscillator();
    const subG = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(98.0, now);
    sub.frequency.exponentialRampToValueAtTime(41.2, now + 0.85);
    subG.gain.setValueAtTime(0.001, now);
    subG.gain.linearRampToValueAtTime(0.24, now + 0.04);
    subG.gain.exponentialRampToValueAtTime(0.0008, now + 1.6);
    sub.connect(subG);
    subG.connect(out);
    sub.start(now);
    sub.stop(now + 1.65);

    const lowFilter = ctx.createBiquadFilter();
    lowFilter.type = 'lowpass';
    lowFilter.frequency.setValueAtTime(760, now);
    lowFilter.frequency.exponentialRampToValueAtTime(240, now + 1.6);
    const padGain = ctx.createGain();
    padGain.gain.setValueAtTime(0.001, now);
    padGain.gain.linearRampToValueAtTime(0.11, now + 0.14);
    padGain.gain.exponentialRampToValueAtTime(0.0008, now + 1.75);
    lowFilter.connect(padGain);
    padGain.connect(out);

    [110.0, 130.81, 164.81].forEach((freq) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.89, now + 1.45);
      osc.connect(lowFilter);
      osc.start(now);
      osc.stop(now + 1.8);
    });
  }

  private tryPlayDefeatAudio(resetTime = false): void {
    const audio = this.ensureDefeatAudio();
    if (!audio || this.muted || !this.musicEnabled || !this.defeatMusicRequested) {
      return;
    }
    audio.muted = false;
    if (resetTime) {
      try {
        audio.currentTime = 0;
      } catch {
        // Ignore seek errors before metadata loads
      }
    }
    this.fadeDefeatAudioTo(audio, 0.54, 850);
    try {
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            if (!this.defeatMusicRequested || this.muted || !this.musicEnabled) {
              this.clearDefeatFadeTimer();
              try {
                audio.pause();
              } catch {
                // Ignore pause errors
              }
              this.defeatMusicPlaying = false;
              return;
            }
            this.defeatMusicPlaying = true;
          })
          .catch(() => {
            this.defeatMusicPlaying = false;
            this.attachAudioUnlockListeners();
          });
      } else {
        this.defeatMusicPlaying = true;
      }
    } catch {
      this.defeatMusicPlaying = false;
      this.attachAudioUnlockListeners();
    }
  }

  public startDefeatMusic(): void {
    this.stopLobbyMusic();
    this.stopGameplayAudio(false);
    this.stopWinMusic();
    this.defeatMusicRequested = true;
    if (this.muted || !this.musicEnabled) {
      if (this.defeatAudio) {
        this.defeatAudio.muted = true;
      }
      return;
    }
    this.playDefeatSting();
    this.tryPlayDefeatAudio(true);
  }

  public stopDefeatMusic(): void {
    this.defeatMusicRequested = false;
    this.clearDefeatFadeTimer();
    if (this.defeatAudio) {
      try {
        this.defeatAudio.pause();
        this.defeatAudio.currentTime = 0;
      } catch {
        // Ignore pause errors in non-DOM test shims
      }
    }
    this.defeatMusicPlaying = false;
  }

  public getDefeatMusicState(): {
    url: string;
    isRequested: boolean;
    isPlaying: boolean;
    muted: boolean;
  } {
    return {
      url: DEFEAT_MUSIC_URL,
      isRequested: this.defeatMusicRequested,
      isPlaying: this.defeatMusicPlaying,
      muted: this.muted || !this.musicEnabled,
    };
  }

  public getLobbyMusicState(): {
    url: string;
    isRequested: boolean;
    isPlaying: boolean;
    muted: boolean;
  } {
    return {
      url: LOBBY_MUSIC_URL,
      isRequested: this.lobbyMusicRequested,
      isPlaying: this.lobbyMusicPlaying,
      muted: this.muted || !this.musicEnabled,
    };
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().then(() => {
        if (ctx.state === 'running' && this.rainIntensity > 0.01 && !this.rainChannel && !this.muted && this.sfxEnabled) {
          this.setRainAmbience(this.rainIntensity);
        }
        if (ctx.state === 'running' && this.waterfallIntensity > 0.01 && !this.waterfallChannel && !this.muted && this.sfxEnabled) {
          this.setWaterfallAmbience(this.waterfallIntensity);
        }
      }).catch(() => {});
    } else if (ctx && this.rainIntensity > 0.01 && !this.rainChannel && !this.muted && this.sfxEnabled) {
      this.setRainAmbience(this.rainIntensity);
    }
    if (ctx && ctx.state !== 'suspended' && this.waterfallIntensity > 0.01 && !this.waterfallChannel && !this.muted && this.sfxEnabled) {
      this.setWaterfallAmbience(this.waterfallIntensity);
    }
    if (
      this.gameplayMusicRequested &&
      this.musicPlaying &&
      !this.muted &&
      this.musicEnabled &&
      !this.gameplayMusicPlaying
    ) {
      this.tryPlayGameplayAudio();
    }
    if (
      this.lobbyMusicRequested &&
      !this.muted &&
      this.musicEnabled &&
      !this.musicPlaying &&
      !this.lobbyMusicPlaying
    ) {
      this.tryPlayLobbyAudio();
    }
    if (
      this.winMusicRequested &&
      !this.muted &&
      this.musicEnabled &&
      !this.winMusicPlaying
    ) {
      this.tryPlayWinAudio(false);
    }
    if (
      this.defeatMusicRequested &&
      !this.muted &&
      this.musicEnabled &&
      !this.defeatMusicPlaying
    ) {
      this.tryPlayDefeatAudio(false);
    }
  }

  private syncAudioBusGains(): void {
    const musicActive = !this.muted && this.musicEnabled && this.musicVolume > 0.001;
    const sfxActive = !this.muted && this.sfxEnabled && this.sfxVolume > 0.001;
    if (this.ctx) {
      const now = this.ctx.currentTime;
      if (this.masterGain) {
        this.masterGain.gain.setTargetAtTime(musicActive || sfxActive ? 0.80 : 0, now, 0.02);
      }
      if (this.musicGain) {
        this.musicGain.gain.setTargetAtTime(
          musicActive ? 0.13 * this.musicVolume : 0,
          now,
          0.04,
        );
      }
      if (this.ambientGain) {
        this.ambientGain.gain.setTargetAtTime(
          musicActive ? 0.18 * this.musicVolume : 0,
          now,
          0.04,
        );
      }
      if (this.sfxGain) {
        this.sfxGain.gain.setTargetAtTime(sfxActive ? 0.92 * this.sfxVolume : 0, now, 0.02);
      }
    }
    if (!sfxActive) {
      this.stopSpeedWindChannel();
      this.setHoverboardHum(false, 0);
    }
    const htmlMusicVol = musicActive ? Math.max(0.01, Math.min(1, 0.42 * this.musicVolume)) : 0;
    if (this.gameplayAudio) {
      this.gameplayAudio.volume = htmlMusicVol;
      this.gameplayAudio.muted = !musicActive;
      if (!musicActive) {
        try {
          this.gameplayAudio.pause();
        } catch {
          // Ignore pause errors
        }
        this.gameplayMusicPlaying = false;
      } else if (this.gameplayMusicRequested && this.musicPlaying) {
        this.tryPlayGameplayAudio();
      }
    } else if (musicActive && this.gameplayMusicRequested && this.musicPlaying) {
      this.tryPlayGameplayAudio();
    }
    if (this.lobbyAudio) {
      this.lobbyAudio.volume = htmlMusicVol;
      this.lobbyAudio.muted = !musicActive;
      if (!musicActive) {
        try {
          this.lobbyAudio.pause();
        } catch {
          // Ignore pause errors
        }
        this.lobbyMusicPlaying = false;
      } else if (this.lobbyMusicRequested && !this.musicPlaying) {
        this.tryPlayLobbyAudio();
      }
    } else if (musicActive && this.lobbyMusicRequested && !this.musicPlaying) {
      this.tryPlayLobbyAudio();
    }
    if (this.winAudio) {
      this.winAudio.volume = htmlMusicVol;
      this.winAudio.muted = !musicActive;
      if (!musicActive) {
        try {
          this.winAudio.pause();
        } catch {
          // Ignore pause errors
        }
        this.winMusicPlaying = false;
      } else if (this.winMusicRequested) {
        this.tryPlayWinAudio(false);
      }
    } else if (musicActive && this.winMusicRequested) {
      this.tryPlayWinAudio(false);
    }
    if (this.defeatAudio) {
      this.defeatAudio.volume = htmlMusicVol;
      this.defeatAudio.muted = !musicActive;
      if (!musicActive) {
        try {
          this.defeatAudio.pause();
        } catch {
          // Ignore pause errors
        }
        this.defeatMusicPlaying = false;
      } else if (this.defeatMusicRequested) {
        this.tryPlayDefeatAudio(false);
      }
    } else if (musicActive && this.defeatMusicRequested) {
      this.tryPlayDefeatAudio(false);
    }
  }

  public setAudioPreferences(musicEnabled: boolean, sfxEnabled: boolean): void {
    this.musicEnabled = musicEnabled;
    this.sfxEnabled = sfxEnabled;
    this.userMuted = !musicEnabled && !sfxEnabled;
    this.muted = this.userMuted || this.platformMuted;
    this.syncAudioBusGains();
  }

  public setMusicVolume(volume: number): void {
    this.musicVolume = Number.isFinite(volume) ? Math.max(0, Math.min(1, volume)) : 0.78;
    this.musicEnabled = this.musicVolume > 0.001;
    this.userMuted = !this.musicEnabled && !this.sfxEnabled;
    this.muted = this.userMuted || this.platformMuted;
    this.syncAudioBusGains();
  }

  public setSfxVolume(volume: number): void {
    this.sfxVolume = Number.isFinite(volume) ? Math.max(0, Math.min(1, volume)) : 0.85;
    this.sfxEnabled = this.sfxVolume > 0.001;
    this.userMuted = !this.musicEnabled && !this.sfxEnabled;
    this.muted = this.userMuted || this.platformMuted;
    this.syncAudioBusGains();
  }

  public getMusicVolume(): number {
    return this.musicVolume;
  }

  public getSfxVolume(): number {
    return this.sfxVolume;
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    this.userMuted = !this.musicEnabled && !this.sfxEnabled;
    this.muted = this.userMuted || this.platformMuted;
    this.syncAudioBusGains();
  }

  public setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
    this.userMuted = !this.musicEnabled && !this.sfxEnabled;
    this.muted = this.userMuted || this.platformMuted;
    this.syncAudioBusGains();
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled && !this.muted;
  }

  public isSfxEnabled(): boolean {
    return this.sfxEnabled && !this.muted;
  }

  public setMuted(muted: boolean): void {
    this.userMuted = muted;
    if (!muted && !this.musicEnabled && !this.sfxEnabled) {
      this.musicEnabled = true;
      this.sfxEnabled = true;
    }
    this.muted = this.userMuted || this.platformMuted;
    this.syncAudioBusGains();
  }

  public setPlatformMuted(muted: boolean): void {
    this.platformMuted = muted;
    this.muted = this.userMuted || this.platformMuted;
    this.syncAudioBusGains();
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
    this.stopLobbyMusic();
    this.stopWinMusic();
    this.stopDefeatMusic();
    this.gameplayMusicRequested = true;
    if (this.musicPlaying) {
      if (!this.muted && this.musicEnabled && !this.gameplayMusicPlaying) {
        this.tryPlayGameplayAudio();
      }
      return;
    }
    this.ensureContext();
    this.musicPlaying = true;
    this.stepIndex = 0;

    // Play the uploaded RGM gameplay soundtrack (Low Light in Sector Nine) on loop
    this.tryPlayGameplayAudio();

    // Start subtle zone atmosphere bed matching current HUD district zone
    this.setZoneAmbience(this.targetZoneName);

    // Only run synthetic beat fallback in headless/non-Audio environments
    if (typeof Audio === 'undefined') {
      const stepMs = 115;
      const schedule = () => {
        if (!this.musicPlaying) return;
        this.triggerBeatStep(this.stepIndex++);
        this.stepTimer = window.setTimeout(schedule, stepMs);
      };
      this.stepTimer = window.setTimeout(schedule, 30);
    }
  }

  public stopMusic(): void {
    this.musicPlaying = false;
    this.stopGameplayAudio(false);
    if (this.stepTimer !== null) {
      window.clearTimeout(this.stepTimer);
      this.stepTimer = null;
    }
    this.stopZoneAmbience();
    this.setRainAmbience(0);
    this.setWaterfallAmbience(0);
    this.stopSpeedWindChannel();
    this.setHoverboardHum(false, 0);
  }

  /**
   * Smoothly controls realistic continuous procedural rainfall sound FX (0 = silent, 0.55 = steady rain, 0.9 = storm).
   */
  public setRainAmbience(intensity: number): void {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(intensity) ? intensity : 0));
    this.rainIntensity = clamped;

    if (clamped <= 0.01) {
      if (this.rainChannel) {
        const ch = this.rainChannel;
        this.rainChannel = null;
        if (this.ctx) {
          const now = this.ctx.currentTime;
          try {
            ch.gainNode.gain.cancelScheduledValues(now);
            ch.gainNode.gain.setValueAtTime(Math.max(0.0001, ch.gainNode.gain.value), now);
            ch.gainNode.gain.linearRampToValueAtTime(0.0001, now + 0.45);
          } catch {
            // Ignore teardown errors
          }
        }
        if (typeof window !== 'undefined') {
          ch.cleanupTimer = window.setTimeout(() => {
            ch.cleanupTimer = null;
            ch.cleanup();
          }, 520);
        } else {
          ch.cleanup();
        }
      }
      return;
    }

    if (this.muted || !this.sfxEnabled) return;
    const ctx = this.ensureContext();
    const out = this.sfxGain ?? this.masterGain;
    if (!ctx || !out) return;

    const now = ctx.currentTime;
    const targetGain = 0.36 * clamped;

    if (!this.rainChannel) {
      const channelGain = ctx.createGain();
      channelGain.gain.setValueAtTime(0.0001, now);
      channelGain.gain.linearRampToValueAtTime(targetGain, now + 0.65);
      channelGain.connect(out);

      const noiseBuf = this.getSfxNoiseBuffer(ctx);

      // Layer 1: Natural smooth asphalt rainfall patter (warm low-Q bandpass ~920 Hz)
      const patterSrc = ctx.createBufferSource();
      patterSrc.buffer = noiseBuf;
      patterSrc.loop = true;
      const patterFilter = ctx.createBiquadFilter();
      patterFilter.type = 'bandpass';
      patterFilter.frequency.setValueAtTime(920, now);
      patterFilter.Q.setValueAtTime(0.45, now);
      const patterGain = ctx.createGain();
      patterGain.gain.setValueAtTime(0.72, now);
      patterSrc.connect(patterFilter);
      patterFilter.connect(patterGain);
      patterGain.connect(channelGain);
      patterSrc.start(now);

      // Layer 2: Silky fine raindrop air shimmer (soft bandpass ~3100 Hz, zero harsh hiss)
      const mistSrc = ctx.createBufferSource();
      mistSrc.buffer = noiseBuf;
      mistSrc.loop = true;
      const mistFilter = ctx.createBiquadFilter();
      mistFilter.type = 'bandpass';
      mistFilter.frequency.setValueAtTime(3100, now);
      mistFilter.Q.setValueAtTime(0.65, now);
      const mistGain = ctx.createGain();
      mistGain.gain.setValueAtTime(0.22, now);
      mistSrc.connect(mistFilter);
      mistFilter.connect(mistGain);
      mistGain.connect(channelGain);
      mistSrc.start(now);

      let cleaned = false;
      const cleanup = () => {
        if (cleaned) return;
        cleaned = true;
        for (const s of [patterSrc, mistSrc]) {
          try {
            s.stop();
          } catch {
            // Ignore
          }
          try {
            s.disconnect();
          } catch {
            // Ignore
          }
        }
        for (const n of [patterFilter, patterGain, mistFilter, mistGain, channelGain]) {
          try {
            n.disconnect();
          } catch {
            // Ignore
          }
        }
      };

      this.rainChannel = { gainNode: channelGain, cleanup, cleanupTimer: null };
      this.lastRainScheduledGain = targetGain;
    } else if (Math.abs(targetGain - this.lastRainScheduledGain) > 0.008) {
      this.lastRainScheduledGain = targetGain;
      this.rainChannel.gainNode.gain.setTargetAtTime(targetGain, now, 0.25);
    }
  }

  public getRainAmbienceIntensity(): number {
    return this.rainIntensity;
  }

  /**
   * Smoothly controls realistic stereo multi-layer rushing Waterfall ambience sound FX
   * (deep canyon rumble + dual stereo rushing water sheets + airy plunge-pool mist spray).
   */
  public setWaterfallAmbience(intensity: number): void {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(intensity) ? intensity : 0));
    this.waterfallIntensity = clamped;

    if (clamped <= 0.01) {
      if (this.waterfallChannel) {
        const ch = this.waterfallChannel;
        this.waterfallChannel = null;
        this.lastWaterfallScheduledGain = -1;
        if (this.ctx) {
          const now = this.ctx.currentTime;
          try {
            ch.gainNode.gain.cancelScheduledValues(now);
            ch.gainNode.gain.setValueAtTime(Math.max(0.0001, ch.gainNode.gain.value), now);
            ch.gainNode.gain.linearRampToValueAtTime(0.0001, now + 0.55);
          } catch {
            // Ignore teardown errors
          }
        }
        if (typeof window !== 'undefined') {
          ch.cleanupTimer = window.setTimeout(() => {
            ch.cleanupTimer = null;
            ch.cleanup();
          }, 620);
        } else {
          ch.cleanup();
        }
      }
      return;
    }

    if (this.muted || !this.sfxEnabled) return;
    const ctx = this.ensureContext();
    const out = this.sfxGain ?? this.masterGain;
    if (!ctx || !out) return;

    const now = ctx.currentTime;
    const targetGain = 0.24 * clamped;

    if (!this.waterfallChannel) {
      const channelGain = ctx.createGain();
      channelGain.gain.setValueAtTime(0.0001, now);
      channelGain.gain.linearRampToValueAtTime(targetGain, now + 0.9);
      channelGain.connect(out);

      const noiseBuf = this.getSfxNoiseBuffer(ctx);
      const sources: AudioBufferSourceNode[] = [];
      const nodes: AudioNode[] = [channelGain];
      const oscNodes: OscillatorNode[] = [];

      // Layer 1: Deep distant alpine gorge bass rumble (smooth low-pass ~185 Hz + gentle natural swell LFO)
      const rumbleSrc = ctx.createBufferSource();
      rumbleSrc.buffer = noiseBuf;
      rumbleSrc.loop = true;
      const rumbleFilter = ctx.createBiquadFilter();
      rumbleFilter.type = 'lowpass';
      rumbleFilter.frequency.setValueAtTime(185, now);
      rumbleFilter.Q.setValueAtTime(0.7, now);
      const rumbleGain = ctx.createGain();
      rumbleGain.gain.setValueAtTime(0.85, now);
      rumbleSrc.connect(rumbleFilter);
      rumbleFilter.connect(rumbleGain);
      rumbleGain.connect(channelGain);
      rumbleSrc.start(now);
      sources.push(rumbleSrc);
      nodes.push(rumbleFilter, rumbleGain);

      // Organic slow swell LFO emulating fluctuating waterfall flow gusts
      const swellLfo = ctx.createOscillator();
      swellLfo.type = 'sine';
      swellLfo.frequency.setValueAtTime(0.16, now);
      const swellDepth = ctx.createGain();
      swellDepth.gain.setValueAtTime(0.18, now);
      swellLfo.connect(swellDepth);
      swellDepth.connect(rumbleGain.gain);
      swellLfo.start(now);
      oscNodes.push(swellLfo);
      nodes.push(swellDepth);

      // Layer 2: Stereo dual-band rushing water cascade curtain (L ~640 Hz, R ~860 Hz)
      const cascadeSpecs = [
        { freq: 640, q: 0.42, gain: 0.56, pan: -0.35 },
        { freq: 860, q: 0.46, gain: 0.52, pan: 0.35 },
      ];
      for (const spec of cascadeSpecs) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        src.loop = true;
        src.playbackRate?.setValueAtTime?.(spec.pan < 0 ? 0.94 : 1.04, now);
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(spec.freq, now);
        filter.Q.setValueAtTime(spec.q, now);
        const g = ctx.createGain();
        g.gain.setValueAtTime(spec.gain, now);
        src.connect(filter);
        filter.connect(g);
        if (typeof ctx.createStereoPanner === 'function') {
          const panner = ctx.createStereoPanner();
          panner.pan.setValueAtTime(spec.pan, now);
          g.connect(panner);
          panner.connect(channelGain);
          nodes.push(panner);
        } else {
          g.connect(channelGain);
        }
        src.start(now);
        sources.push(src);
        nodes.push(filter, g);
      }

      // Layer 3: Fine misty plunge-pool spray shimmer (silky ~2850 Hz, zero harsh hiss)
      const spraySrc = ctx.createBufferSource();
      spraySrc.buffer = noiseBuf;
      spraySrc.loop = true;
      const sprayFilter = ctx.createBiquadFilter();
      sprayFilter.type = 'bandpass';
      sprayFilter.frequency.setValueAtTime(2850, now);
      sprayFilter.Q.setValueAtTime(0.62, now);
      const sprayGain = ctx.createGain();
      sprayGain.gain.setValueAtTime(0.24, now);
      spraySrc.connect(sprayFilter);
      sprayFilter.connect(sprayGain);
      sprayGain.connect(channelGain);
      spraySrc.start(now);
      sources.push(spraySrc);
      nodes.push(sprayFilter, sprayGain);

      let cleaned = false;
      const cleanup = () => {
        if (cleaned) return;
        cleaned = true;
        for (const s of [...sources, ...oscNodes]) {
          try {
            s.stop();
          } catch {
            // Ignore
          }
          try {
            s.disconnect();
          } catch {
            // Ignore
          }
        }
        for (const n of nodes) {
          try {
            n.disconnect();
          } catch {
            // Ignore
          }
        }
      };

      this.waterfallChannel = { gainNode: channelGain, cleanup, cleanupTimer: null };
      this.lastWaterfallScheduledGain = targetGain;
    } else if (Math.abs(targetGain - this.lastWaterfallScheduledGain) > 0.006) {
      this.lastWaterfallScheduledGain = targetGain;
      this.waterfallChannel.gainNode.gain.setTargetAtTime(targetGain, now, 0.35);
    }
  }

  public getWaterfallAmbienceIntensity(): number {
    return this.waterfallIntensity;
  }

  private stopSpeedWindChannel(): void {
    this.speedWindLevel = 0;
    this.lastSpeedParamScheduleTime = -1;
    this.lastSpeedScheduledFactor = -1;
    if (!this.speedWindChannel) return;
    const ch = this.speedWindChannel;
    this.speedWindChannel = null;
    ch.cleanup();
  }

  /**
   * Continuous futuristic city hum + aerodynamic speed wind ambience that scales smoothly
   * in pitch (filter cutoff + turbine city resonance) and volume as player speed rises above 70 KM/H.
   */
  public updateSpeedAmbience(
    speedKmh: number,
    isPlaying: boolean,
    zoneBoostActive = false,
  ): void {
    const clampedSpeed = Number.isFinite(speedKmh) ? Math.max(0, speedKmh) : 0;
    const baseFactor = isPlaying ? Math.max(0, Math.min(1, (clampedSpeed - 70) / 115)) : 0;
    const speedFactor = isPlaying
      ? Math.min(1.25, baseFactor + (zoneBoostActive ? 0.28 : 0))
      : 0;
    this.speedWindLevel = Math.min(1, speedFactor);

    if (!isPlaying || this.muted || !this.sfxEnabled) {
      this.stopSpeedWindChannel();
      return;
    }

    const ctx = this.ensureContext();
    const out = this.sfxGain ?? this.masterGain;
    if (!ctx || !out || ctx.state !== 'running') return;
    const now = ctx.currentTime;

    if (!this.speedWindChannel) {
      const channelGain = ctx.createGain();
      channelGain.gain.setValueAtTime(0.0005, now);
      channelGain.connect(out);

      // Layer 1: Aerodynamic slipstream speed wind
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = this.getAmbientNoiseBuffer(ctx);
      windSrc.loop = true;
      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.setValueAtTime(420, now);
      windFilter.Q.setValueAtTime(0.9, now);
      const windGain = ctx.createGain();
      windGain.gain.setValueAtTime(0.75, now);
      windSrc.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(channelGain);
      windSrc.start(now);

      // Layer 2: Kept muted (zero continuous pitch-drone hum during high-speed runs)
      const humOsc = ctx.createOscillator();
      humOsc.type = 'sine';
      humOsc.frequency.setValueAtTime(60, now);
      const humFilter = ctx.createBiquadFilter();
      humFilter.type = 'lowpass';
      humFilter.frequency.setValueAtTime(120, now);
      const humGain = ctx.createGain();
      humGain.gain.setValueAtTime(0, now);
      humOsc.connect(humFilter);
      humFilter.connect(humGain);
      humGain.connect(channelGain);
      humOsc.start(now);

      let cleaned = false;
      const cleanup = () => {
        if (cleaned) return;
        cleaned = true;
        for (const s of [windSrc, humOsc]) {
          try {
            s.stop();
          } catch {
            // Ignore
          }
          try {
            s.disconnect();
          } catch {
            // Ignore
          }
        }
        for (const n of [windFilter, windGain, humFilter, humGain, channelGain]) {
          try {
            n.disconnect();
          } catch {
            // Ignore
          }
        }
      };

      this.speedWindChannel = { gainNode: channelGain, windFilter, humOsc, humGain, cleanup };
    }

    const ch = this.speedWindChannel;
    // Throttle continuous audio-thread AudioParam scheduling to ~12 Hz (every 80ms) to prevent mobile audio buffer underruns
    if (
      this.lastSpeedParamScheduleTime >= 0 &&
      now >= this.lastSpeedParamScheduleTime &&
      now - this.lastSpeedParamScheduleTime < 0.08 &&
      Math.abs(speedFactor - this.lastSpeedScheduledFactor) < 0.03
    ) {
      return;
    }
    this.lastSpeedParamScheduleTime = now;
    this.lastSpeedScheduledFactor = speedFactor;
    const tunnelBoost = this.tunnelReverbLevel;
    // Natural airy slipstream wind only (zero synthetic rising-pitch hum drone)
    const targetGain = 0.045 + speedFactor * 0.20 + tunnelBoost * 0.04;
    const targetCutoff = Math.max(260, 420 + speedFactor * 1650 - tunnelBoost * 180);
    ch.gainNode.gain.setTargetAtTime(targetGain, now, 0.14);
    ch.windFilter.frequency.setTargetAtTime(targetCutoff, now, 0.14);
    ch.humGain.gain.setTargetAtTime(0, now, 0.14);
  }

  public getSpeedWindLevel(): number {
    return this.speedWindLevel;
  }

  /**
   * Continuous sci-fi magnetic hover-hum while Hoverboard shield is active.
   */
  public setHoverboardHum(active: boolean, speedRatio = 0.5): void {
    if (!active || this.muted || !this.sfxEnabled) {
      this.lastHoverParamScheduleTime = -1;
      this.lastHoverScheduledRatio = -1;
      if (this.hoverHumChannel) {
        const ch = this.hoverHumChannel;
        this.hoverHumChannel = null;
        ch.cleanup();
      }
      return;
    }
    const ctx = this.ensureContext();
    const out = this.sfxGain ?? this.masterGain;
    if (!ctx || !out || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const clamped = Math.max(0, Math.min(1, speedRatio));

    if (!this.hoverHumChannel) {
      const gainNode = ctx.createGain();
      gainNode.gain.setValueAtTime(0.001, now);
      gainNode.gain.linearRampToValueAtTime(0.038, now + 0.18);
      gainNode.connect(out);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(220, now);
      filter.Q.setValueAtTime(0.65, now);
      filter.connect(gainNode);

      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      oscA.type = 'sine';
      oscB.type = 'sine';
      oscA.frequency.setValueAtTime(78, now);
      oscB.frequency.setValueAtTime(118, now);
      oscA.connect(filter);
      oscB.connect(filter);
      oscA.start(now);
      oscB.start(now);

      let cleaned = false;
      const cleanup = () => {
        if (cleaned) return;
        cleaned = true;
        for (const o of [oscA, oscB]) {
          try {
            o.stop();
          } catch {
            // Ignore
          }
          try {
            o.disconnect();
          } catch {
            // Ignore
          }
        }
        for (const n of [filter, gainNode]) {
          try {
            n.disconnect();
          } catch {
            // Ignore
          }
        }
      };

      this.hoverHumChannel = { gainNode, oscA, oscB, cleanup };
    }

    const ch = this.hoverHumChannel;
    if (
      this.lastHoverParamScheduleTime >= 0 &&
      now >= this.lastHoverParamScheduleTime &&
      now - this.lastHoverParamScheduleTime < 0.08 &&
      Math.abs(clamped - this.lastHoverScheduledRatio) < 0.03
    ) {
      return;
    }
    this.lastHoverParamScheduleTime = now;
    this.lastHoverScheduledRatio = clamped;
    ch.oscA.frequency.setTargetAtTime(78 + clamped * 20, now, 0.1);
    ch.oscB.frequency.setTargetAtTime(118 + clamped * 32, now, 0.1);
    ch.gainNode.gain.setTargetAtTime(0.028 + clamped * 0.016, now, 0.12);
  }

  private createStereoOut(_ctx: AudioContext, out: AudioNode, pan: number): AudioNode {
    const clampedPan = Math.max(-1, Math.min(1, Number.isFinite(pan) ? pan : 0));
    if (Math.abs(clampedPan) < 0.05 || this.stereoPanPool.length === 0 || out !== this.sfxGain) {
      return out;
    }
    // Route through pre-allocated static stereo panner bus (zero node allocation & zero permanent graph leaks)
    let best = this.stereoPanPool[0];
    let bestDist = Math.abs(clampedPan - best.pan);
    for (let i = 1; i < this.stereoPanPool.length; i++) {
      const dist = Math.abs(clampedPan - this.stereoPanPool[i].pan);
      if (dist < bestDist) {
        best = this.stereoPanPool[i];
        bestDist = dist;
      }
    }
    return best.node;
  }

  private triggerBeatStep(step: number): void {
    if (this.muted || !this.musicEnabled || !this.ctx || !this.musicGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const barStep = step % 16;

    // Smooth warm sub-bass momentum pulse (silky triangle + lowpass, zero harsh synth buzz)
    if (barStep % 2 === 0) {
      const rootNotes = [55.0, 55.0, 65.41, 73.42]; // A1, A1, C2, D2
      const barIdx = Math.floor(step / 16) % rootNotes.length;
      const freq = rootNotes[barIdx] * (barStep === 14 ? 1.5 : 1);
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(260, now);
      filter.frequency.exponentialRampToValueAtTime(95, now + 0.11);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.14);
    }

    // Deep muted heartbeat kick on 0, 4, 8, 12
    if (barStep % 4 === 0) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(108, now);
      osc.frequency.exponentialRampToValueAtTime(40, now + 0.095);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.38, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.115);
    }

    // Soft filtered air-brush shaker on off-beats (replaces harsh square arcade hi-hat)
    if (barStep % 4 === 2) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.getAmbientNoiseBuffer(this.ctx);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(3400, now);
      filter.Q.setValueAtTime(1.2, now);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.048);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);
      src.start(now);
      src.stop(now + 0.055);
    }

    // Delicate atmospheric ambient chime pluck
    if (barStep === 1 || barStep === 11) {
      const arpFreqs = [329.63, 392.0, 440.0, 523.25];
      const f = arpFreqs[(step + barStep) % arpFreqs.length];
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.065, now + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.16);
    }
  }

  public playCoin(combo = 0): void {
    const ctx = this.ensureContext();
    const out = this.sfxGain ?? this.masterGain;
    if (!ctx || !out || this.muted || !this.sfxEnabled) return;
    if (!this.allowSfxVoice('coin', ctx, 0.038)) return;
    const now = ctx.currentTime;
    // Musical pentatonic sparkle progression as combo builds
    const pentatonicSteps = [0, 2, 4, 7, 9, 12, 14, 16];
    const semitone = pentatonicSteps[Math.max(0, combo) % pentatonicSteps.length] * 0.5;
    const pitchBoost = Math.pow(2, semitone / 12);

    // 1. Crisp metallic gold coin strike transient with warm organic body
    const bodyOsc = ctx.createOscillator();
    const bodyFilt = ctx.createBiquadFilter();
    const bodyGain = ctx.createGain();
    bodyOsc.type = 'sine';
    bodyOsc.frequency.setValueAtTime(1046.5 * pitchBoost, now); // C6 warm gold clink
    bodyOsc.frequency.exponentialRampToValueAtTime(1567.98 * pitchBoost, now + 0.036); // G6
    bodyFilt.type = 'lowpass';
    bodyFilt.frequency.setValueAtTime(4800, now);
    bodyGain.gain.setValueAtTime(0.0008, now);
    bodyGain.gain.linearRampToValueAtTime(0.155, now + 0.004);
    bodyGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.22);
    bodyOsc.connect(bodyFilt);
    bodyFilt.connect(bodyGain);
    bodyGain.connect(out);
    bodyOsc.start(now);
    bodyOsc.stop(now + 0.235);

    // 2. Soft metallic rim ring harmonic (subtle gold shimmer resonance)
    const chimeOsc = ctx.createOscillator();
    const chimeGain = ctx.createGain();
    chimeOsc.type = 'triangle';
    chimeOsc.frequency.setValueAtTime(2093.0 * pitchBoost, now + 0.028);
    chimeOsc.frequency.exponentialRampToValueAtTime(2349.32 * pitchBoost, now + 0.11);
    chimeGain.gain.setValueAtTime(0.0008, now + 0.028);
    chimeGain.gain.linearRampToValueAtTime(0.068, now + 0.038);
    chimeGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.21);
    chimeOsc.connect(chimeGain);
    chimeGain.connect(out);
    chimeOsc.start(now + 0.028);
    chimeOsc.stop(now + 0.225);

    // 3. Subtle brushed-metal contact glint
    const glintOsc = ctx.createOscillator();
    const glintGain = ctx.createGain();
    glintOsc.type = 'sine';
    glintOsc.frequency.setValueAtTime(3135.96 * pitchBoost, now);
    glintGain.gain.setValueAtTime(0.0008, now);
    glintGain.gain.linearRampToValueAtTime(0.038, now + 0.004);
    glintGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.066);
    glintOsc.connect(glintGain);
    glintGain.connect(out);
    glintOsc.start(now);
    glintOsc.stop(now + 0.072);
  }

  /**
   * Studio-grade 4-layer physical runner footstep foley on urban asphalt
   * (heel-strike weight, mid-sole concrete knock, rubber tread micro-grit / wet splash,
   * and delayed toe-off push scuff) with subtle L/R stereo placement and organic micro-variation.
   */
  public playFootstep(isLeft: boolean, speedRatio = 0.3, isWet = false): void {
    const ctx = this.ensureContext();
    const baseOut = this.sfxGain ?? this.masterGain;
    if (!ctx || !baseOut || this.muted || !this.sfxEnabled) return;
    if (!this.allowSfxVoice('footstep', ctx, 0.085)) return;

    const now = ctx.currentTime;
    const clampedSpeed = Math.max(0, Math.min(1, speedRatio));
    const stepSeq = this.footstepVariantCounter++;
    // Subtle deterministic organic variation (±4%) so consecutive strides sound naturally human
    const microVar = 0.96 + ((stepSeq * 37) % 9) * 0.01;
    const footPitch = (isLeft ? 0.98 : 1.05) * microVar;
    const pan = isLeft ? -0.14 : 0.14;
    const out = this.createStereoOut(ctx, baseOut, pan);

    // 1. Heel-Strike Grounded Sub-Impact (warm rubber-on-asphalt weight through lowpass)
    const heelOsc = ctx.createOscillator();
    const heelFilter = ctx.createBiquadFilter();
    const heelGain = ctx.createGain();
    heelOsc.type = 'sine';
    heelOsc.frequency.setValueAtTime((112 + clampedSpeed * 20) * footPitch, now);
    heelOsc.frequency.exponentialRampToValueAtTime(38, now + 0.058);
    heelFilter.type = 'lowpass';
    heelFilter.frequency.setValueAtTime(310, now);
    heelGain.gain.setValueAtTime(0.0008, now);
    heelGain.gain.linearRampToValueAtTime(0.145 + clampedSpeed * 0.045, now + 0.005);
    heelGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.068);
    heelOsc.connect(heelFilter);
    heelFilter.connect(heelGain);
    heelGain.connect(out);
    heelOsc.start(now);
    heelOsc.stop(now + 0.072);

    // 2. Mid-Sole Pavement Contact Knock (gives tangible shoe-sole body on real concrete)
    const soleOsc = ctx.createOscillator();
    const soleFilter = ctx.createBiquadFilter();
    const soleGain = ctx.createGain();
    soleOsc.type = 'triangle';
    soleOsc.frequency.setValueAtTime((255 + clampedSpeed * 38) * footPitch, now + 0.003);
    soleOsc.frequency.exponentialRampToValueAtTime(118, now + 0.036);
    soleFilter.type = 'bandpass';
    soleFilter.frequency.setValueAtTime(420 * footPitch, now + 0.003);
    soleFilter.Q.setValueAtTime(1.1, now + 0.003);
    soleGain.gain.setValueAtTime(0.0008, now + 0.003);
    soleGain.gain.linearRampToValueAtTime(0.075 + clampedSpeed * 0.025, now + 0.008);
    soleGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.042);
    soleOsc.connect(soleFilter);
    soleFilter.connect(soleGain);
    soleGain.connect(out);
    soleOsc.start(now + 0.003);
    soleOsc.stop(now + 0.046);

    // 3. Asphalt Micro-Grit Rubber Tread Transient (crisp concrete grain texture)
    const gritSrc = ctx.createBufferSource();
    gritSrc.buffer = this.getSfxNoiseBuffer(ctx);
    const gritFilter = ctx.createBiquadFilter();
    gritFilter.type = 'bandpass';
    gritFilter.frequency.setValueAtTime((1650 + clampedSpeed * 380) * footPitch, now);
    gritFilter.Q.setValueAtTime(1.45, now);
    const gritGain = ctx.createGain();
    gritGain.gain.setValueAtTime(0.0008, now);
    gritGain.gain.linearRampToValueAtTime(0.095 + clampedSpeed * 0.03, now + 0.004);
    gritGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.044);
    gritSrc.connect(gritFilter);
    gritFilter.connect(gritGain);
    gritGain.connect(out);
    gritSrc.start(now);
    gritSrc.stop(now + 0.05);

    // 4. Toe-Off Push Scuff (+24ms stride roll) OR Wet Rainwater Puddle Splash Spray
    const tailStart = now + (isWet ? 0.008 : 0.024);
    const tailDur = isWet ? 0.095 : 0.038;
    const tailSrc = ctx.createBufferSource();
    tailSrc.buffer = this.getSfxNoiseBuffer(ctx);
    const tailFilter = ctx.createBiquadFilter();
    tailFilter.type = isWet ? 'highpass' : 'bandpass';
    tailFilter.frequency.setValueAtTime(
      isWet ? 2850 * microVar : (1180 + clampedSpeed * 420) * footPitch,
      tailStart,
    );
    if (!isWet) {
      tailFilter.Q.setValueAtTime(1.2, tailStart);
    }
    const tailGain = ctx.createGain();
    tailGain.gain.setValueAtTime(0.0008, tailStart);
    tailGain.gain.linearRampToValueAtTime(
      isWet ? 0.125 + clampedSpeed * 0.035 : 0.048 + clampedSpeed * 0.032,
      tailStart + 0.006,
    );
    tailGain.gain.exponentialRampToValueAtTime(0.0008, tailStart + tailDur);
    tailSrc.connect(tailFilter);
    tailFilter.connect(tailGain);
    tailGain.connect(out);
    tailSrc.start(tailStart);
    tailSrc.stop(tailStart + tailDur + 0.008);
  }

  /**
   * Realistic automotive dual-tone oncoming warning horn synchronized 1:1 with high-beam dipper flashes.
   */
  public playCarHorn(variant = 0): void {
    const ctx = this.ensureContext();
    const out = this.sfxGain ?? this.masterGain;
    if (!ctx || !out || this.muted || !this.sfxEnabled) return;
    if (!this.allowSfxVoice('car_horn', ctx, 0.24)) return;
    const now = ctx.currentTime;
    // Authentic dual-tone automotive diaphragm horn intervals (F4+A4, G#4+C5, G4+B4)
    const pairs: Array<[number, number]> = [
      [349.23, 440.0],
      [415.3, 523.25],
      [392.0, 493.88],
    ];
    const [f1, f2] = pairs[Math.abs(variant) % pairs.length];

    // Two unmistakable warning honk pulses ("BEEP-BEEP!") paired 1:1 with double high-beam dipper flash
    const pulses = [
      { offset: 0, dur: 0.14 },
      { offset: 0.18, dur: 0.20 },
    ];
    for (const pulse of pulses) {
      const t = now + pulse.offset;

      // Resonant automotive horn trumpet formant (bandpass + warm high-frequency rolloff)
      const formant = ctx.createBiquadFilter();
      formant.type = 'bandpass';
      formant.frequency.setValueAtTime(940, t);
      formant.Q.setValueAtTime(0.95, t);

      const warmth = ctx.createBiquadFilter();
      warmth.type = 'lowpass';
      warmth.frequency.setValueAtTime(1850, t);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0008, t);
      gain.gain.linearRampToValueAtTime(0.22, t + 0.018);
      gain.gain.setValueAtTime(0.19, t + pulse.dur - 0.032);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + pulse.dur);

      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      o1.type = 'triangle';
      o2.type = 'sawtooth';
      // Realistic slight approaching-to-passing Doppler pitch drop across the honk
      o1.frequency.setValueAtTime(f1 * 1.022, t);
      o1.frequency.linearRampToValueAtTime(f1 * 0.982, t + pulse.dur);
      o2.frequency.setValueAtTime(f2 * 1.022, t);
      o2.frequency.linearRampToValueAtTime(f2 * 0.982, t + pulse.dur);

      o1.connect(formant);
      o2.connect(formant);
      formant.connect(warmth);
      warmth.connect(gain);
      gain.connect(out);
      o1.start(t);
      o2.start(t);
      o1.stop(t + pulse.dur + 0.025);
      o2.stop(t + pulse.dur + 0.025);

      // Subtle pneumatic diaphragm breath attack for authentic automotive horn realism
      const puffSrc = ctx.createBufferSource();
      puffSrc.buffer = this.getSfxNoiseBuffer(ctx);
      const puffFilt = ctx.createBiquadFilter();
      puffFilt.type = 'bandpass';
      puffFilt.frequency.setValueAtTime(1180, t);
      puffFilt.Q.setValueAtTime(1.6, t);
      const puffGain = ctx.createGain();
      puffGain.gain.setValueAtTime(0.0008, t);
      puffGain.gain.linearRampToValueAtTime(0.055, t + 0.012);
      puffGain.gain.exponentialRampToValueAtTime(0.0008, t + 0.065);
      puffSrc.connect(puffFilt);
      puffFilt.connect(puffGain);
      puffGain.connect(out);
      puffSrc.start(t);
      puffSrc.stop(t + 0.075);
    }
  }

  /**
   * Authentic multi-chime locomotive / bullet-train air horn with compressed-air valve transient,
   * Doppler pitch glide, stereo panning, and soft urban echo tail.
   * - 'metro': Express oncoming Nathan K3LA 3-chime blast ("HOOOONK!")
   * - 'crossing': Grade-crossing dual-stage warning blast ("HOOOONK — hoonk!")
   */
  public playTrainHorn(
    kind: 'metro' | 'crossing' = 'metro',
    pan = 0,
    variant = 0,
  ): void {
    const ctx = this.ensureContext();
    const baseOut = this.sfxGain ?? this.masterGain;
    if (!ctx || !baseOut || this.muted || !this.sfxEnabled) return;
    if (!this.allowSfxVoice(`train_horn_${kind}`, ctx, kind === 'crossing' ? 0.72 : 0.55)) return;
    const out = this.createStereoOut(ctx, baseOut, pan);
    const now = ctx.currentTime;
    const noiseBuf = this.getSfxNoiseBuffer(ctx);

    // Real-world railway 3-chime horn voicings (Nathan K3LA / K5LA express chords)
    const chords: Array<[number, number, number]> =
      kind === 'crossing'
        ? [
            [369.99, 466.16, 554.37], // F#4 + A#4 + C#5 bold crossing chime
            [329.63, 415.30, 493.88], // E4 + G#4 + B4 express chime
          ]
        : [
            [277.18, 329.63, 440.0], // C#4 + E4 + A4 classic K3LA locomotive chord
            [311.13, 369.99, 493.88], // D#4 + F#4 + B4 heavy metro chord
          ];
    const chord = chords[Math.abs(variant) % chords.length];

    const blasts =
      kind === 'crossing'
        ? [
            { offset: 0, dur: 0.72, vol: 0.58 },
            { offset: 0.80, dur: 0.44, vol: 0.48 },
          ]
        : [{ offset: 0, dur: 0.88, vol: 0.62 }];

    for (const blast of blasts) {
      const t = now + blast.offset;
      const formant = ctx.createBiquadFilter();
      formant.type = 'lowshelf';
      formant.frequency.setValueAtTime(340, t);
      formant.gain?.setValueAtTime(5.5, t);

      const warmth = ctx.createBiquadFilter();
      warmth.type = 'lowpass';
      warmth.frequency.setValueAtTime(kind === 'crossing' ? 3150 : 2850, t);
      warmth.Q.setValueAtTime(0.65, t);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0008, t);
      gain.gain.linearRampToValueAtTime(blast.vol, t + 0.042);
      gain.gain.setValueAtTime(blast.vol * 0.92, t + Math.max(0.08, blast.dur - 0.13));
      gain.gain.exponentialRampToValueAtTime(0.0008, t + blast.dur);

      // Authentic Doppler drop across the horn duration as train closes in
      const pitchStart = kind === 'metro' ? 1.038 : 1.014;
      const pitchEnd = kind === 'metro' ? 0.948 : 0.984;

      for (let i = 0; i < chord.length; i++) {
        const osc = ctx.createOscillator();
        osc.type = i === 0 ? 'sawtooth' : i === 1 ? 'sawtooth' : 'triangle';
        const baseFreq = chord[i];
        osc.frequency.setValueAtTime(baseFreq * pitchStart, t);
        osc.frequency.linearRampToValueAtTime(baseFreq * pitchEnd, t + blast.dur);
        const voiceGain = ctx.createGain();
        voiceGain.gain.setValueAtTime(i === 0 ? 0.42 : 0.30, t);
        osc.connect(voiceGain);
        voiceGain.connect(formant);
        osc.start(t);
        osc.stop(t + blast.dur + 0.05);
      }

      formant.connect(warmth);
      warmth.connect(gain);
      gain.connect(out);

      // Real atmospheric city-canyon echo tail (using DelayNode when available)
      const echoFilt = ctx.createBiquadFilter();
      echoFilt.type = 'lowpass';
      echoFilt.frequency.setValueAtTime(1120, t);
      const echoGain = ctx.createGain();
      echoGain.gain.setValueAtTime(0.26, t);
      if (typeof ctx.createDelay === 'function') {
        const delay = ctx.createDelay(0.6);
        delay.delayTime.setValueAtTime(0.21, t);
        gain.connect(delay);
        delay.connect(echoFilt);
      } else {
        gain.connect(echoFilt);
      }
      echoFilt.connect(echoGain);
      echoGain.connect(out);

      // Real compressed-air horn valve hiss attack transient
      const airSrc = ctx.createBufferSource();
      airSrc.buffer = noiseBuf;
      const airFilt = ctx.createBiquadFilter();
      airFilt.type = 'bandpass';
      airFilt.frequency.setValueAtTime(1480, t);
      airFilt.Q.setValueAtTime(1.0, t);
      const airGain = ctx.createGain();
      airGain.gain.setValueAtTime(0.0008, t);
      airGain.gain.linearRampToValueAtTime(0.22, t + 0.022);
      airGain.gain.exponentialRampToValueAtTime(0.0008, t + Math.min(0.22, blast.dur * 0.44));
      airSrc.connect(airFilt);
      airFilt.connect(airGain);
      airGain.connect(out);
      airSrc.start(t);
      airSrc.stop(t + Math.min(0.24, blast.dur * 0.46));
    }
  }

  /**
   * Authentic metallic railroad grade-crossing warning bell ("DING-DING") clearly audible over music.
   */
  public playRailCrossingBell(pan = 0): void {
    const ctx = this.ensureContext();
    const baseOut = this.sfxGain ?? this.masterGain;
    if (!ctx || !baseOut || this.muted || !this.sfxEnabled) return;
    if (!this.allowSfxVoice('rail_bell', ctx, 0.34)) return;
    const out = this.createStereoOut(ctx, baseOut, pan);
    const now = ctx.currentTime;
    const partials: Array<[number, number]> = [
      [660, 0.17],
      [1320, 0.082],
      [1980, 0.036],
      [2640, 0.022],
    ];
    for (const [freq, amp] of partials) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0008, now);
      gain.gain.linearRampToValueAtTime(amp, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.36);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.40);
    }
  }

  /**
   * Heavy rhythmic steel-track approach rumble & rail-joint clack ("ta-dum ... ta-dum")
   * so players clearly HEAR oncoming & crossing trains before they arrive.
   */
  public playTrainApproachRumble(intensity = 0.7, pan = 0, isCrossing = false): void {
    const ctx = this.ensureContext();
    const baseOut = this.sfxGain ?? this.masterGain;
    if (!ctx || !baseOut || this.muted || !this.sfxEnabled) return;
    if (!this.allowSfxVoice('train_rumble', ctx, 0.38)) return;
    const out = this.createStereoOut(ctx, baseOut, pan);
    const now = ctx.currentTime;
    const lvl = Math.max(0.18, Math.min(1.0, Number.isFinite(intensity) ? intensity : 0.7));
    const noiseBuf = this.getSfxNoiseBuffer(ctx);

    // 1. Deep diesel-electric traction & ground-vibration track rumble
    const rumbleSrc = ctx.createBufferSource();
    rumbleSrc.buffer = noiseBuf;
    const rumbleFilt = ctx.createBiquadFilter();
    rumbleFilt.type = 'lowpass';
    rumbleFilt.frequency.setValueAtTime(isCrossing ? 260 : 220, now);
    rumbleFilt.Q.setValueAtTime(0.8, now);
    const rumbleGain = ctx.createGain();
    rumbleGain.gain.setValueAtTime(0.001, now);
    rumbleGain.gain.linearRampToValueAtTime(0.36 * lvl, now + 0.06);
    rumbleGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    rumbleSrc.connect(rumbleFilt);
    rumbleFilt.connect(rumbleGain);
    rumbleGain.connect(out);
    rumbleSrc.start(now);
    rumbleSrc.stop(now + 0.40);

    // 2. Classic double steel-wheel rail-joint clack ("CLACK-clack")
    const clackOffsets = isCrossing ? [0, 0.13] : [0, 0.11];
    for (let i = 0; i < clackOffsets.length; i++) {
      const t = now + clackOffsets[i];
      const clack = ctx.createOscillator();
      clack.type = 'triangle';
      clack.frequency.setValueAtTime(i === 0 ? 128 : 112, t);
      clack.frequency.exponentialRampToValueAtTime(48, t + 0.065);
      const cGain = ctx.createGain();
      cGain.gain.setValueAtTime(0.001, t);
      cGain.gain.linearRampToValueAtTime((i === 0 ? 0.28 : 0.22) * lvl, t + 0.006);
      cGain.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
      clack.connect(cGain);
      cGain.connect(out);
      clack.start(t);
      clack.stop(t + 0.09);
    }
  }

  /**
   * Authentic pneumatic heavy-transit air-brake dump & steel brake-shoe rumble ("PSSSSHHHT").
   */
  public playAirBrakeHiss(pan = 0): void {
    const ctx = this.ensureContext();
    const baseOut = this.sfxGain ?? this.masterGain;
    if (!ctx || !baseOut || this.muted || !this.sfxEnabled) return;
    if (!this.allowSfxVoice('air_brake', ctx, 0.8)) return;
    const out = this.createStereoOut(ctx, baseOut, pan);
    const now = ctx.currentTime;
    const noiseBuf = this.getSfxNoiseBuffer(ctx);

    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const filt = ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(3100, now);
    filt.frequency.exponentialRampToValueAtTime(1180, now + 0.56);
    filt.Q.setValueAtTime(0.75, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.linearRampToValueAtTime(0.34, now + 0.022);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.58);
    src.connect(filt);
    filt.connect(gain);
    gain.connect(out);
    src.start(now);
    src.stop(now + 0.60);

    // Subtle heavy brake-pad friction rumble underneath
    const padSrc = ctx.createBufferSource();
    padSrc.buffer = noiseBuf;
    const padFilt = ctx.createBiquadFilter();
    padFilt.type = 'bandpass';
    padFilt.frequency.setValueAtTime(520, now);
    padFilt.frequency.exponentialRampToValueAtTime(220, now + 0.52);
    padFilt.Q.setValueAtTime(1.1, now);
    const padGain = ctx.createGain();
    padGain.gain.setValueAtTime(0.0008, now);
    padGain.gain.linearRampToValueAtTime(0.24, now + 0.04);
    padGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.54);
    padSrc.connect(padFilt);
    padFilt.connect(padGain);
    padGain.connect(out);
    padSrc.start(now);
    padSrc.stop(now + 0.56);
  }

  /**
   * Realistic high-revving 4-cylinder superbike Doppler pass-by ("NEEEOOOWW!").
   */
  public playBikePassBy(speedRatio = 0.5, isWet = false, pan = 0): void {
    const ctx = this.ensureContext();
    const baseOut = this.sfxGain ?? this.masterGain;
    if (!ctx || !baseOut || this.muted || !this.sfxEnabled) return;
    if (!this.allowSfxVoice('bike_pass', ctx, 0.14)) return;
    const out = this.createStereoOut(ctx, baseOut, pan);
    const now = ctx.currentTime;
    const clamped = Math.max(0, Math.min(1, speedRatio));
    const dur = 0.42 - clamped * 0.05;
    const peakT = now + dur * 0.32;
    const endT = now + dur;
    const relSpeedMs = 30 + clamped * 34;
    const dApp = computeDopplerFrequencyRatio(relSpeedMs, -12, 1.9);
    const dCpa = computeDopplerFrequencyRatio(relSpeedMs, 0, 1.9);
    const dRec = computeDopplerFrequencyRatio(relSpeedMs, 14, 1.9);

    const eng1 = ctx.createOscillator();
    const eng2 = ctx.createOscillator();
    eng1.type = 'triangle';
    eng2.type = 'sine';
    const baseHz = 122 + clamped * 38;
    eng1.frequency.setValueAtTime(baseHz * dApp, now);
    eng1.frequency.exponentialRampToValueAtTime(baseHz * dCpa, peakT);
    eng1.frequency.exponentialRampToValueAtTime(baseHz * dRec * 0.85, endT);
    eng2.frequency.setValueAtTime(baseHz * 1.50 * dApp, now);
    eng2.frequency.exponentialRampToValueAtTime(baseHz * 1.50 * dCpa, peakT);
    eng2.frequency.exponentialRampToValueAtTime(baseHz * 1.50 * dRec * 0.85, endT);

    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(520, now);
    filt.frequency.exponentialRampToValueAtTime(620, peakT);
    filt.frequency.exponentialRampToValueAtTime(220, endT);
    filt.Q.setValueAtTime(0.75, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, peakT);
    gain.gain.exponentialRampToValueAtTime(0.001, endT);
    eng1.connect(filt);
    eng2.connect(filt);
    filt.connect(gain);
    gain.connect(out);
    eng1.start(now);
    eng2.start(now);
    eng1.stop(endT + 0.02);
    eng2.stop(endT + 0.02);

    const airSrc = ctx.createBufferSource();
    airSrc.buffer = this.getSfxNoiseBuffer(ctx);
    const airFilt = ctx.createBiquadFilter();
    airFilt.type = 'bandpass';
    airFilt.frequency.setValueAtTime((isWet ? 1450 : 760) * dApp, now);
    airFilt.frequency.exponentialRampToValueAtTime((isWet ? 2800 : 1920) * dCpa, peakT);
    airFilt.frequency.exponentialRampToValueAtTime(420 * dRec, endT);
    airFilt.Q.setValueAtTime(0.85, now);
    const airGain = ctx.createGain();
    airGain.gain.setValueAtTime(0.001, now);
    airGain.gain.linearRampToValueAtTime(isWet ? 0.30 : 0.24, peakT);
    airGain.gain.exponentialRampToValueAtTime(0.001, endT);
    airSrc.connect(airFilt);
    airFilt.connect(airGain);
    airGain.connect(out);
    airSrc.start(now);
    airSrc.stop(endT + 0.03);
  }

  /**
   * Realistic electric eVTOL ducted-fan turbine whoosh Doppler pass-by for flying cars.
   */
  public playFlyingCarPassBy(speedRatio = 0.5, pan = 0): void {
    const ctx = this.ensureContext();
    const baseOut = this.sfxGain ?? this.masterGain;
    if (!ctx || !baseOut || this.muted || !this.sfxEnabled) return;
    if (!this.allowSfxVoice('evtol_pass', ctx, 0.16)) return;
    const out = this.createStereoOut(ctx, baseOut, pan);
    const now = ctx.currentTime;
    const clamped = Math.max(0, Math.min(1, speedRatio));
    const dur = 0.48 - clamped * 0.06;
    const peakT = now + dur * 0.35;
    const endT = now + dur;

    const airSrc = ctx.createBufferSource();
    airSrc.buffer = this.getSfxNoiseBuffer(ctx);
    const airFilt = ctx.createBiquadFilter();
    airFilt.type = 'bandpass';
    airFilt.frequency.setValueAtTime(420 + clamped * 120, now);
    airFilt.frequency.exponentialRampToValueAtTime(1650 + clamped * 320, peakT);
    airFilt.frequency.exponentialRampToValueAtTime(220, endT);
    airFilt.Q.setValueAtTime(0.75, now);
    const airGain = ctx.createGain();
    airGain.gain.setValueAtTime(0.001, now);
    airGain.gain.linearRampToValueAtTime(0.32, peakT);
    airGain.gain.exponentialRampToValueAtTime(0.001, endT);
    airSrc.connect(airFilt);
    airFilt.connect(airGain);
    airGain.connect(out);
    airSrc.start(now);
    airSrc.stop(endT + 0.03);

    // Subtle low air-displacement thrum (no high-pitched sine whistle)
    const wh = ctx.createOscillator();
    wh.type = 'sine';
    const baseHz = 98 + clamped * 22;
    wh.frequency.setValueAtTime(baseHz * 1.06, now);
    wh.frequency.exponentialRampToValueAtTime(baseHz * 0.92, peakT);
    wh.frequency.exponentialRampToValueAtTime(baseHz * 0.62, endT);
    const whGain = ctx.createGain();
    whGain.gain.setValueAtTime(0.001, now);
    whGain.gain.linearRampToValueAtTime(0.028, peakT);
    whGain.gain.exponentialRampToValueAtTime(0.001, endT);
    wh.connect(whGain);
    whGain.connect(out);
    wh.start(now);
    wh.stop(endT + 0.02);
  }

  /**
   * Ultra-realistic multi-layered highway Doppler car/drone pass-by sound FX:
   * - Cars: Tire-on-asphalt road roar (+ wet spray hiss in rain/storm), aerodynamic slipstream air whoosh,
   *   warm dual-detuned engine/exhaust Doppler pitch drop, and subtle sub-bass pressure thump.
   * - Drones: Twin-rotor Doppler propeller whine + crisp airflow wash.
   */
  public playCarPassBy(speedRatio = 0.5, isDrone = false, isWet = false, pan = 0): void {
    const ctx = this.ensureContext();
    const baseOut = this.sfxGain ?? this.masterGain;
    if (!ctx || !baseOut || this.muted || !this.sfxEnabled) return;
    const passKey = `car_pass_${isDrone ? 'drone' : isWet ? 'wet' : 'dry'}`;
    if (!this.allowSfxVoice(passKey, ctx, 0.14)) return;
    const out = this.createStereoOut(ctx, baseOut, pan);
    const now = ctx.currentTime;
    const clamped = Math.max(0, Math.min(1, speedRatio));
    const dur = isDrone ? 0.38 : 0.50 - clamped * 0.07;
    const peakT = now + dur * 0.36;
    const endT = now + dur;
    const noiseBuf = this.getSfxNoiseBuffer(ctx);
    const relSpeedMs = 28 + clamped * 32;
    const dopplerApproach = computeDopplerFrequencyRatio(relSpeedMs, -12, 2.1);
    const dopplerCpa = computeDopplerFrequencyRatio(relSpeedMs, 0, 2.1);
    const dopplerRecede = computeDopplerFrequencyRatio(relSpeedMs, 14, 2.1);

    if (isDrone) {
      // Drone Layer 1: High-velocity aerodynamic rotor prop-wash swoosh
      const washSrc = ctx.createBufferSource();
      washSrc.buffer = noiseBuf;
      const washFilter = ctx.createBiquadFilter();
      washFilter.type = 'bandpass';
      washFilter.frequency.setValueAtTime(1150 * dopplerApproach, now);
      washFilter.frequency.exponentialRampToValueAtTime((2050 + clamped * 380) * dopplerCpa, peakT);
      washFilter.frequency.exponentialRampToValueAtTime(620 * dopplerRecede, endT);
      washFilter.Q.setValueAtTime(1.5, now);
      const washGain = ctx.createGain();
      washGain.gain.setValueAtTime(0.001, now);
      washGain.gain.linearRampToValueAtTime(0.25, peakT);
      washGain.gain.exponentialRampToValueAtTime(0.001, endT);
      washSrc.connect(washFilter);
      washFilter.connect(washGain);
      washGain.connect(out);
      washSrc.start(now);
      washSrc.stop(endT + 0.03);

      // Drone Layer 2: Twin brushless quad-rotor harmonic blade-pass Doppler drop
      const r1 = ctx.createOscillator();
      const r2 = ctx.createOscillator();
      r1.type = 'sawtooth';
      r2.type = 'triangle';
      const baseHz = 192 + clamped * 68;
      r1.frequency.setValueAtTime(baseHz * dopplerApproach, now);
      r1.frequency.exponentialRampToValueAtTime(baseHz * dopplerCpa, peakT);
      r1.frequency.exponentialRampToValueAtTime(baseHz * dopplerRecede, endT);
      r2.frequency.setValueAtTime(baseHz * 2.02 * dopplerApproach, now);
      r2.frequency.exponentialRampToValueAtTime(baseHz * 2.02 * dopplerCpa, peakT);
      r2.frequency.exponentialRampToValueAtTime(baseHz * 2.02 * dopplerRecede, endT);
      const rFilter = ctx.createBiquadFilter();
      rFilter.type = 'lowpass';
      rFilter.frequency.setValueAtTime(980, now);
      rFilter.frequency.exponentialRampToValueAtTime(420, endT);
      const rGain = ctx.createGain();
      rGain.gain.setValueAtTime(0.001, now);
      rGain.gain.linearRampToValueAtTime(0.15, peakT);
      rGain.gain.exponentialRampToValueAtTime(0.001, endT);
      r1.connect(rFilter);
      r2.connect(rFilter);
      rFilter.connect(rGain);
      rGain.connect(out);
      r1.start(now);
      r2.start(now);
      r1.stop(endT + 0.02);
      r2.stop(endT + 0.02);
      return;
    }

    // Car Layer 1: Tire-on-asphalt road roar (or wet tire spray hiss during rain/storm)
    const tireSrc = ctx.createBufferSource();
    tireSrc.buffer = noiseBuf;
    const tireFilter = ctx.createBiquadFilter();
    tireFilter.type = 'bandpass';
    tireFilter.frequency.setValueAtTime((isWet ? 1050 : 620 + clamped * 200) * dopplerApproach, now);
    tireFilter.frequency.exponentialRampToValueAtTime(
      (isWet ? 2450 + clamped * 520 : 1480 + clamped * 420) * dopplerCpa,
      peakT,
    );
    tireFilter.frequency.exponentialRampToValueAtTime((isWet ? 520 : 280) * dopplerRecede, endT);
    tireFilter.Q.setValueAtTime(isWet ? 0.72 : 0.85, now);

    const tireGain = ctx.createGain();
    tireGain.gain.setValueAtTime(0.001, now);
    tireGain.gain.linearRampToValueAtTime(isWet ? 0.44 : 0.36, peakT);
    tireGain.gain.exponentialRampToValueAtTime(0.001, endT);

    tireSrc.connect(tireFilter);
    tireFilter.connect(tireGain);
    tireGain.connect(out);
    tireSrc.start(now);
    tireSrc.stop(endT + 0.03);

    // Car Layer 2: Deep aerodynamic slipstream air displacement whoosh ("FFFF-WOOOSH")
    const airSrc = ctx.createBufferSource();
    airSrc.buffer = noiseBuf;
    const airFilter = ctx.createBiquadFilter();
    airFilter.type = 'bandpass';
    airFilter.frequency.setValueAtTime((240 + clamped * 90) * dopplerApproach, now);
    airFilter.frequency.exponentialRampToValueAtTime((820 + clamped * 240) * dopplerCpa, peakT);
    airFilter.frequency.exponentialRampToValueAtTime(145 * dopplerRecede, endT);
    airFilter.Q.setValueAtTime(0.7, now);

    const airGain = ctx.createGain();
    airGain.gain.setValueAtTime(0.001, now);
    airGain.gain.linearRampToValueAtTime(0.46, peakT);
    airGain.gain.exponentialRampToValueAtTime(0.001, endT);

    airSrc.connect(airFilter);
    airFilter.connect(airGain);
    airGain.connect(out);
    airSrc.start(now);
    airSrc.stop(endT + 0.03);

    // Car Layer 3: Warm dual-detuned real engine/exhaust Doppler pitch curve
    const engFund = ctx.createOscillator();
    const engHarm = ctx.createOscillator();
    engFund.type = 'triangle';
    engHarm.type = 'sawtooth';
    const baseCarHz = 112 + clamped * 38;
    const startHz = baseCarHz * dopplerApproach;
    const midHz = baseCarHz * dopplerCpa;
    const endHz = baseCarHz * dopplerRecede * 0.78;
    engFund.frequency.setValueAtTime(startHz, now);
    engFund.frequency.exponentialRampToValueAtTime(midHz, peakT);
    engFund.frequency.exponentialRampToValueAtTime(endHz, endT);

    engHarm.frequency.setValueAtTime(startHz * 2.008, now);
    engHarm.frequency.exponentialRampToValueAtTime(midHz * 2.006, peakT);
    engHarm.frequency.exponentialRampToValueAtTime(endHz * 2.004, endT);

    const engFilter = ctx.createBiquadFilter();
    engFilter.type = 'lowpass';
    engFilter.frequency.setValueAtTime(380 + clamped * 130, now);
    engFilter.frequency.exponentialRampToValueAtTime(145, endT);
    engFilter.Q.setValueAtTime(0.9, now);

    const fundGain = ctx.createGain();
    fundGain.gain.setValueAtTime(0.72, now);
    const harmGain = ctx.createGain();
    harmGain.gain.setValueAtTime(0.28, now);

    const engMaster = ctx.createGain();
    engMaster.gain.setValueAtTime(0.001, now);
    engMaster.gain.linearRampToValueAtTime(0.26, peakT);
    engMaster.gain.exponentialRampToValueAtTime(0.001, endT);

    engFund.connect(fundGain);
    engHarm.connect(harmGain);
    fundGain.connect(engFilter);
    harmGain.connect(engFilter);
    engFilter.connect(engMaster);
    engMaster.connect(out);
    engFund.start(now);
    engHarm.start(now);
    engFund.stop(endT + 0.025);
    engHarm.stop(endT + 0.025);

    // Car Layer 4: Visceral sub-bass aerodynamic pressure thump right at closest approach
    const thump = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(84, now + dur * 0.16);
    thump.frequency.exponentialRampToValueAtTime(38, peakT + 0.14);
    thumpGain.gain.setValueAtTime(0.001, now + dur * 0.16);
    thumpGain.gain.linearRampToValueAtTime(0.24, peakT);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, Math.min(endT, peakT + 0.16));
    thump.connect(thumpGain);
    thumpGain.connect(out);
    thump.start(now + dur * 0.16);
    thump.stop(Math.min(endT, peakT + 0.17));
  }

  /**
   * Dedicated 4-layer High-Speed Oncoming Express Coach / Metro Car Doppler Pass-By:
   * - Bow-wave sub-bass tunnel piston pressure boom
   * - Heavy multi-axle chassis & steel/asphalt bed roar (+ wet spray in rain)
   * - Dual-detuned traction turbine / diesel-electric Doppler pitch curve
   * - Crisp pneumatic air-release whoosh (amplified inside metro tunnels)
   */
  public playMetroPassBy(
    speedRatio = 0.6,
    isWet = false,
    pan = 0,
    tunnelAmount = this.tunnelReverbLevel,
  ): void {
    const ctx = this.ensureContext();
    const baseOut = this.sfxGain ?? this.masterGain;
    if (!ctx || !baseOut || this.muted || !this.sfxEnabled) return;
    if (!this.allowSfxVoice('metro_pass', ctx, 0.16)) return;
    const out = this.createStereoOut(ctx, baseOut, pan);
    const now = ctx.currentTime;
    const clamped = Math.max(0, Math.min(1, speedRatio));
    const tunnel = Math.max(0, Math.min(1, Number.isFinite(tunnelAmount) ? tunnelAmount : 0));
    const dur = 0.68 - clamped * 0.10;
    const peakT = now + dur * 0.34;
    const endT = now + dur;
    const noiseBuf = this.getSfxNoiseBuffer(ctx);
    const relSpeedMs = 38 + clamped * 40;
    const dApp = computeDopplerFrequencyRatio(relSpeedMs, -14, 2.4);
    const dCpa = computeDopplerFrequencyRatio(relSpeedMs, 0, 2.4);
    const dRec = computeDopplerFrequencyRatio(relSpeedMs, 16, 2.4);

    // 1. Heavy multi-axle coach chassis & track-bed airflow roar
    const bodySrc = ctx.createBufferSource();
    bodySrc.buffer = noiseBuf;
    const bodyFilter = ctx.createBiquadFilter();
    bodyFilter.type = 'bandpass';
    bodyFilter.frequency.setValueAtTime((isWet ? 640 : 340) * dApp, now);
    bodyFilter.frequency.exponentialRampToValueAtTime((isWet ? 1420 : 880 + clamped * 240) * dCpa, peakT);
    bodyFilter.frequency.exponentialRampToValueAtTime((isWet ? 240 : 120) * dRec, endT);
    bodyFilter.Q.setValueAtTime(0.62, now);
    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.001, now);
    bodyGain.gain.linearRampToValueAtTime(0.68 + tunnel * 0.14, peakT);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, endT);
    bodySrc.connect(bodyFilter);
    bodyFilter.connect(bodyGain);
    bodyGain.connect(out);
    bodySrc.start(now);
    bodySrc.stop(endT + 0.03);

    // 2. Bow-wave piston compression sub-bass boom (stronger inside tunnels)
    const boom = ctx.createOscillator();
    const boomGain = ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(98, now + dur * 0.10);
    boom.frequency.exponentialRampToValueAtTime(52, peakT);
    boom.frequency.exponentialRampToValueAtTime(28, endT);
    boomGain.gain.setValueAtTime(0.001, now + dur * 0.10);
    boomGain.gain.linearRampToValueAtTime(0.52 + tunnel * 0.16, peakT);
    boomGain.gain.exponentialRampToValueAtTime(0.001, endT);
    boom.connect(boomGain);
    boomGain.connect(out);
    boom.start(now + dur * 0.10);
    boom.stop(endT + 0.02);

    // 3. Deep steel-rail mechanical rumble (zero howling high-pitch whine)
    const tracA = ctx.createOscillator();
    const tracB = ctx.createOscillator();
    tracA.type = 'triangle';
    tracB.type = 'sine';
    const baseHz = 86 + clamped * 18;
    tracA.frequency.setValueAtTime(baseHz * dApp, now);
    tracA.frequency.exponentialRampToValueAtTime(baseHz * dCpa, peakT);
    tracA.frequency.exponentialRampToValueAtTime(baseHz * dRec * 0.84, endT);
    tracB.frequency.setValueAtTime(baseHz * 1.25 * dApp, now);
    tracB.frequency.exponentialRampToValueAtTime(baseHz * 1.25 * dCpa, peakT);
    tracB.frequency.exponentialRampToValueAtTime(baseHz * 1.25 * dRec * 0.84, endT);

    const tracFilter = ctx.createBiquadFilter();
    tracFilter.type = 'lowpass';
    tracFilter.frequency.setValueAtTime(280 + clamped * 70, now);
    tracFilter.frequency.exponentialRampToValueAtTime(110, endT);
    const tracGain = ctx.createGain();
    tracGain.gain.setValueAtTime(0.001, now);
    tracGain.gain.linearRampToValueAtTime(0.19, peakT);
    tracGain.gain.exponentialRampToValueAtTime(0.001, endT);
    tracA.connect(tracFilter);
    tracB.connect(tracFilter);
    tracFilter.connect(tracGain);
    tracGain.connect(out);
    tracA.start(now);
    tracB.start(now);
    tracA.stop(endT + 0.02);
    tracB.stop(endT + 0.02);

    // 4. Pneumatic air-brake / tunnel pressure-relief hiss trailing past the cab
    const hissSrc = ctx.createBufferSource();
    hissSrc.buffer = noiseBuf;
    const hissFilt = ctx.createBiquadFilter();
    hissFilt.type = 'bandpass';
    hissFilt.frequency.setValueAtTime(1650 * dCpa, peakT);
    hissFilt.frequency.exponentialRampToValueAtTime(680 * dRec, endT);
    hissFilt.Q.setValueAtTime(1.0, peakT);
    const hissGain = ctx.createGain();
    hissGain.gain.setValueAtTime(0.001, peakT);
    hissGain.gain.linearRampToValueAtTime(0.28 + tunnel * 0.16, peakT + 0.04);
    hissGain.gain.exponentialRampToValueAtTime(0.001, endT);
    hissSrc.connect(hissFilt);
    hissFilt.connect(hissGain);

    // 5. Rhythmic dual-bogie steel rail-joint clacks ("clack-clack ... clack-clack")
    for (const frac of [0.22, 0.34, 0.56, 0.68]) {
      const ct = now + dur * frac;
      const clack = ctx.createOscillator();
      clack.type = 'triangle';
      clack.frequency.setValueAtTime(132, ct);
      clack.frequency.exponentialRampToValueAtTime(48, ct + 0.055);
      const cGain = ctx.createGain();
      cGain.gain.setValueAtTime(0.001, ct);
      cGain.gain.linearRampToValueAtTime(0.32, ct + 0.005);
      cGain.gain.exponentialRampToValueAtTime(0.001, ct + 0.065);
      clack.connect(cGain);
      cGain.connect(out);
      clack.start(ct);
      clack.stop(ct + 0.08);
    }
    hissGain.connect(out);
    hissSrc.start(peakT);
    hissSrc.stop(endT + 0.02);
  }

  /**
   * Professional Hoverboard double-tap deployment sound FX:
   * Magnetic deck lock-in + anti-grav turbine spool-up + luminous cyber chord + air-cushion whoosh.
   */
  public playHoverboardActivate(): void {
    const ctx = this.ensureContext();
    const out = this.sfxGain ?? this.masterGain;
    if (!ctx || !out || this.muted || !this.sfxEnabled) return;
    const now = ctx.currentTime;

    // 1. Magnetic snap-lock sub punch
    const snap = ctx.createOscillator();
    const snapGain = ctx.createGain();
    snap.type = 'sine';
    snap.frequency.setValueAtTime(210, now);
    snap.frequency.exponentialRampToValueAtTime(56, now + 0.12);
    snapGain.gain.setValueAtTime(0.36, now);
    snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    snap.connect(snapGain);
    snapGain.connect(out);
    snap.start(now);
    snap.stop(now + 0.14);

    // 2. Anti-grav dual turbine spool-up sweep
    const turbine = ctx.createOscillator();
    const tFilter = ctx.createBiquadFilter();
    const tGain = ctx.createGain();
    turbine.type = 'sawtooth';
    turbine.frequency.setValueAtTime(140, now + 0.02);
    turbine.frequency.exponentialRampToValueAtTime(720, now + 0.34);
    tFilter.type = 'bandpass';
    tFilter.frequency.setValueAtTime(420, now + 0.02);
    tFilter.frequency.exponentialRampToValueAtTime(2400, now + 0.34);
    tFilter.Q.setValueAtTime(2.2, now);
    tGain.gain.setValueAtTime(0.001, now + 0.02);
    tGain.gain.linearRampToValueAtTime(0.24, now + 0.12);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    turbine.connect(tFilter);
    tFilter.connect(tGain);
    tGain.connect(out);
    turbine.start(now + 0.02);
    turbine.stop(now + 0.46);

    // 3. Luminous energy lock-in harmonic triad (C5 - G5 - D6)
    const chord = [523.25, 783.99, 1174.66];
    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const t = now + 0.04 + idx * 0.035;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + 0.38);
    });

    // 4. Aerodynamic hover-lift air burst
    const airSrc = ctx.createBufferSource();
    airSrc.buffer = this.getSfxNoiseBuffer(ctx);
    const airFilter = ctx.createBiquadFilter();
    airFilter.type = 'highpass';
    airFilter.frequency.setValueAtTime(1500, now);
    const airGain = ctx.createGain();
    airGain.gain.setValueAtTime(0.001, now);
    airGain.gain.linearRampToValueAtTime(0.22, now + 0.08);
    airGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    airSrc.connect(airFilter);
    airFilter.connect(airGain);
    airGain.connect(out);
    airSrc.start(now);
    airSrc.stop(now + 0.34);
  }

  /**
   * Hypersonic Nitro Booster Ignition FX:
   * Sub-bass sonic boom punch + jet afterburner roar + rising plasma turbine sweep + shimmering overdrive triad.
   */
  public playNitroBoost(): void {
    const ctx = this.ensureContext();
    const out = this.sfxGain ?? this.masterGain;
    if (!ctx || !out || this.muted || !this.sfxEnabled) return;
    const now = ctx.currentTime;

    // 1. Sonic-boom sub-bass ignition drop
    const boom = ctx.createOscillator();
    const boomGain = ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(165, now);
    boom.frequency.exponentialRampToValueAtTime(36, now + 0.26);
    boomGain.gain.setValueAtTime(0.46, now);
    boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    boom.connect(boomGain);
    boomGain.connect(out);
    boom.start(now);
    boom.stop(now + 0.3);

    // 2. Hypersonic dual afterburner turbine spool-up
    const jet = ctx.createOscillator();
    const jetFilter = ctx.createBiquadFilter();
    const jetGain = ctx.createGain();
    jet.type = 'sawtooth';
    jet.frequency.setValueAtTime(128, now + 0.02);
    jet.frequency.exponentialRampToValueAtTime(980, now + 0.48);
    jetFilter.type = 'bandpass';
    jetFilter.frequency.setValueAtTime(380, now + 0.02);
    jetFilter.frequency.exponentialRampToValueAtTime(3200, now + 0.48);
    jetFilter.Q.setValueAtTime(2.6, now);
    jetGain.gain.setValueAtTime(0.001, now + 0.02);
    jetGain.gain.linearRampToValueAtTime(0.26, now + 0.14);
    jetGain.gain.exponentialRampToValueAtTime(0.001, now + 0.56);
    jet.connect(jetFilter);
    jetFilter.connect(jetGain);
    jetGain.connect(out);
    jet.start(now + 0.02);
    jet.stop(now + 0.58);

    // 3. Afterburner flame ignition roar (bandpass noise burst)
    const roarSrc = ctx.createBufferSource();
    roarSrc.buffer = this.getSfxNoiseBuffer(ctx);
    const roarFilter = ctx.createBiquadFilter();
    roarFilter.type = 'bandpass';
    roarFilter.frequency.setValueAtTime(950, now);
    roarFilter.frequency.exponentialRampToValueAtTime(2800, now + 0.36);
    roarFilter.Q.setValueAtTime(1.1, now);
    const roarGain = ctx.createGain();
    roarGain.gain.setValueAtTime(0.001, now);
    roarGain.gain.linearRampToValueAtTime(0.32, now + 0.05);
    roarGain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
    roarSrc.connect(roarFilter);
    roarFilter.connect(roarGain);
    roarGain.connect(out);
    roarSrc.start(now);
    roarSrc.stop(now + 0.48);

    // 4. Invulnerable overdrive power triad (E5 - B5 - E6)
    const triad = [659.25, 987.77, 1318.51];
    triad.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const t = now + 0.04 + idx * 0.04;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + 0.44);
    });
  }

  /**
   * Kinetic Nitro Obstacle Smash FX:
   * Punchy low-end bash + metallic shatter burst when blasting through traffic during Nitro invulnerability.
   */
  public playNitroSmash(): void {
    const ctx = this.ensureContext();
    const out = this.sfxGain ?? this.masterGain;
    if (!ctx || !out || this.muted || !this.sfxEnabled) return;
    const now = ctx.currentTime;

    const thump = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thump.type = 'triangle';
    thump.frequency.setValueAtTime(150, now);
    thump.frequency.exponentialRampToValueAtTime(42, now + 0.14);
    thumpGain.gain.setValueAtTime(0.36, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    thump.connect(thumpGain);
    thumpGain.connect(out);
    thump.start(now);
    thump.stop(now + 0.17);

    const crunch = ctx.createBufferSource();
    crunch.buffer = this.getSfxNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2200, now);
    filter.Q.setValueAtTime(1.5, now);
    const cGain = ctx.createGain();
    cGain.gain.setValueAtTime(0.28, now);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    crunch.connect(filter);
    filter.connect(cGain);
    cGain.connect(out);
    crunch.start(now);
    crunch.stop(now + 0.2);
  }

  /**
   * Supersonic Speed-Increase Boost FX:
   * Rising sub-turbine acceleration spool + swept bandpass aerodynamic jet whoosh + bright overdrive chime.
   */
  public playSpeedBoostSurge(intensity = 1.0): void {
    const ctx = this.ensureContext();
    const out = this.sfxGain ?? this.masterGain;
    if (!ctx || !out || this.muted || !this.sfxEnabled) return;
    const now = ctx.currentTime;
    const power = Math.max(0.55, Math.min(1.35, intensity));

    // 1. Sub-bass turbo kick + rising jet turbine spool
    const turbine = ctx.createOscillator();
    const tFilter = ctx.createBiquadFilter();
    const tGain = ctx.createGain();
    turbine.type = 'sawtooth';
    turbine.frequency.setValueAtTime(115, now);
    turbine.frequency.exponentialRampToValueAtTime(540 * power, now + 0.42);
    tFilter.type = 'bandpass';
    tFilter.frequency.setValueAtTime(360, now);
    tFilter.frequency.exponentialRampToValueAtTime(2900, now + 0.44);
    tFilter.Q.setValueAtTime(2.6, now);
    tGain.gain.setValueAtTime(0.001, now);
    tGain.gain.linearRampToValueAtTime(0.24 * power, now + 0.08);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
    turbine.connect(tFilter);
    tFilter.connect(tGain);
    tGain.connect(out);
    turbine.start(now);
    turbine.stop(now + 0.54);

    // 2. Aerodynamic velocity air-rush sweep
    const rushSrc = ctx.createBufferSource();
    rushSrc.buffer = this.getSfxNoiseBuffer(ctx);
    const rushFilter = ctx.createBiquadFilter();
    rushFilter.type = 'bandpass';
    rushFilter.Q.setValueAtTime(1.5, now);
    rushFilter.frequency.setValueAtTime(520, now);
    rushFilter.frequency.exponentialRampToValueAtTime(4200, now + 0.38);
    const rushGain = ctx.createGain();
    rushGain.gain.setValueAtTime(0.001, now);
    rushGain.gain.linearRampToValueAtTime(0.26 * power, now + 0.1);
    rushGain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
    rushSrc.connect(rushFilter);
    rushFilter.connect(rushGain);
    rushGain.connect(out);
    rushSrc.start(now);
    rushSrc.stop(now + 0.48);

    // 3. Bright overdrive speed-tier harmonic triad (E5 -> B5 -> E6)
    const notes = [659.25, 987.77, 1318.51];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const t = now + 0.03 + idx * 0.045;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.03, t + 0.24);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.14 * power, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      osc.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + 0.32);
    });
  }

  /**
   * Signature Procedural Audio Stinger for Random Zone Events:
   * - Cyber-Storm: Electric lightning crack + sub thunder boom + high-velocity overdrive surge
   * - Neon-Leak: Shimmering hyper-coin crystalline synth cascade + turbo flow whoosh
   * - Solar Overdrive: Dual afterburner ignition + triumphant power sweep
   */
  public playZoneEventStart(eventId: ZoneEventId): void {
    const ctx = this.ensureContext();
    const out = this.sfxGain ?? this.masterGain;
    if (!ctx || !out || this.muted || !this.sfxEnabled) return;
    const now = ctx.currentTime;

    if (eventId === 'cyber_storm') {
      // Electric thunder crack + sub impact
      const thunder = ctx.createOscillator();
      const thGain = ctx.createGain();
      thunder.type = 'sine';
      thunder.frequency.setValueAtTime(118, now);
      thunder.frequency.exponentialRampToValueAtTime(34, now + 0.55);
      thGain.gain.setValueAtTime(0.38, now);
      thGain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      thunder.connect(thGain);
      thGain.connect(out);
      thunder.start(now);
      thunder.stop(now + 0.6);

      // Electric plasma crackle burst
      const zapSrc = ctx.createBufferSource();
      zapSrc.buffer = this.getSfxNoiseBuffer(ctx);
      const zapFilter = ctx.createBiquadFilter();
      zapFilter.type = 'highpass';
      zapFilter.frequency.setValueAtTime(2200, now);
      const zapGain = ctx.createGain();
      zapGain.gain.setValueAtTime(0.001, now);
      zapGain.gain.linearRampToValueAtTime(0.28, now + 0.025);
      zapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      zapSrc.connect(zapFilter);
      zapFilter.connect(zapGain);
      zapGain.connect(out);
      zapSrc.start(now);
      zapSrc.stop(now + 0.34);

      // Layered supersonic speed-boost turbine surge!
      this.playSpeedBoostSurge(1.22);
      return;
    }

    if (eventId === 'neon_leak') {
      // Liquid-neon shimmering pentatonic coin cascade + light speed whoosh
      const cascade = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
      cascade.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        const t = now + idx * 0.048;
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.16, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
        osc.connect(g);
        g.connect(out);
        osc.start(t);
        osc.stop(t + 0.34);
      });
      this.playSpeedBoostSurge(0.85);
      return;
    }

    if (eventId === 'drone_blitz') {
      // Tactical radar lock-on triple chirp + sub-bass threat pulse
      const lockNotes = [880, 1318.51, 1760];
      lockNotes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        const t = now + idx * 0.085;
        osc.type = 'sawtooth';
        const flt = ctx.createBiquadFilter();
        flt.type = 'bandpass';
        flt.frequency.setValueAtTime(freq, t);
        flt.Q.setValueAtTime(3.2, t);
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.18, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        osc.connect(flt);
        flt.connect(g);
        g.connect(out);
        osc.start(t);
        osc.stop(t + 0.16);
      });
      const sub = ctx.createOscillator();
      const subG = ctx.createGain();
      sub.type = 'triangle';
      sub.frequency.setValueAtTime(110, now);
      sub.frequency.exponentialRampToValueAtTime(52, now + 0.42);
      subG.gain.setValueAtTime(0.28, now);
      subG.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      sub.connect(subG);
      subG.connect(out);
      sub.start(now);
      sub.stop(now + 0.46);
      this.playSpeedBoostSurge(0.95);
      return;
    }

    if (eventId === 'mag_rush') {
      // Harmonic magnetic field activation chord + crystalline upward sweep
      const magNotes = [392.0, 587.33, 783.99, 1174.66, 1567.98];
      magNotes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        const t = now + idx * 0.042;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq * 0.92, t);
        osc.frequency.exponentialRampToValueAtTime(freq, t + 0.12);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.16, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
        osc.connect(g);
        g.connect(out);
        osc.start(t);
        osc.stop(t + 0.38);
      });
      this.playSpeedBoostSurge(0.92);
      return;
    }

    if (eventId === 'traffic_frenzy') {
      // Twin-tone expressway convoy horn + turbocharged rev sweep
      const hornFreqs = [349.23, 440.0];
      hornFreqs.forEach((freq) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        const flt = ctx.createBiquadFilter();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        flt.type = 'lowpass';
        flt.frequency.setValueAtTime(1400, now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.14, now + 0.025);
        g.gain.setValueAtTime(0.13, now + 0.24);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
        osc.connect(flt);
        flt.connect(g);
        g.connect(out);
        osc.start(now);
        osc.stop(now + 0.44);
      });
      this.playSpeedBoostSurge(1.06);
      return;
    }

    if (eventId === 'zero_g_surge') {
      // Anti-gravity ethereal harmonic lift shimmer + sub swell
      const liftNotes = [293.66, 440.0, 587.33, 880.0, 1174.66];
      liftNotes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        const t = now + idx * 0.045;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq * 0.86, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.12, t + 0.36);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.14, t + 0.04);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.44);
        osc.connect(g);
        g.connect(out);
        osc.start(t);
        osc.stop(t + 0.46);
      });
      this.playSpeedBoostSurge(0.95);
      return;
    }

    if (eventId === 'golden_jackpot') {
      // Vault breach golden triad chime + cascading high-register sparkle
      const jackpotNotes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0];
      jackpotNotes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        const t = now + idx * 0.038;
        osc.type = idx < 4 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.15, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
        osc.connect(g);
        g.connect(out);
        osc.start(t);
        osc.stop(t + 0.4);
      });
      this.playSpeedBoostSurge(1.0);
      return;
    }

    if (eventId === 'drone_rush') {
      // Heavy hexacopter rotor spool-up sweep + crisp aerial confirmation tone
      const spool = ctx.createOscillator();
      const spoolGain = ctx.createGain();
      spool.type = 'sawtooth';
      const flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(380, now);
      flt.frequency.exponentialRampToValueAtTime(2100, now + 0.42);
      spool.frequency.setValueAtTime(95, now);
      spool.frequency.exponentialRampToValueAtTime(360, now + 0.44);
      spoolGain.gain.setValueAtTime(0.001, now);
      spoolGain.gain.linearRampToValueAtTime(0.16, now + 0.06);
      spoolGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      spool.connect(flt);
      flt.connect(spoolGain);
      spoolGain.connect(out);
      spool.start(now);
      spool.stop(now + 0.5);
      this.playSpeedBoostSurge(1.1);
      return;
    }

    if (eventId === 'eclipse_blackout') {
      // Deep metropolitan power-grid sub-bass drop + crisp tactical radar pulse
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(145, now);
      sub.frequency.exponentialRampToValueAtTime(42, now + 0.45);
      subGain.gain.setValueAtTime(0.001, now);
      subGain.gain.linearRampToValueAtTime(0.24, now + 0.03);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      sub.connect(subGain);
      subGain.connect(out);
      sub.start(now);
      sub.stop(now + 0.52);

      const ping = ctx.createOscillator();
      const pingGain = ctx.createGain();
      ping.type = 'triangle';
      ping.frequency.setValueAtTime(987.77, now + 0.09);
      pingGain.gain.setValueAtTime(0.001, now + 0.09);
      pingGain.gain.linearRampToValueAtTime(0.14, now + 0.11);
      pingGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      ping.connect(pingGain);
      pingGain.connect(out);
      ping.start(now + 0.09);
      ping.stop(now + 0.5);
      return;
    }

    // 'overdrive_surge': Solar flare ignition chord + speed surge
    const flareNotes = [440, 659.25, 880, 1108.73];
    flareNotes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const t = now + idx * 0.04;
      osc.type = 'sawtooth';
      const flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(1600, t);
      flt.frequency.exponentialRampToValueAtTime(4200, t + 0.25);
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.12, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(flt);
      flt.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + 0.45);
    });
    this.playSpeedBoostSurge(1.12);
  }

  /**
   * Clean descending synth glide when a Zone Event expires and environment normalizes.
   */
  public playZoneEventEnd(): void {
    const ctx = this.ensureContext();
    const out = this.sfxGain ?? this.masterGain;
    if (!ctx || !out || this.muted || !this.sfxEnabled) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.32);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.36);
  }

  public playLaneSwitch(pan = 0): void {
    const ctx = this.ensureContext();
    const baseOut = this.sfxGain ?? this.masterGain;
    if (!ctx || !baseOut || this.muted || !this.sfxEnabled) return;
    if (!this.allowSfxVoice('lane_switch', ctx, 0.055)) return;
    const out = this.createStereoOut(ctx, baseOut, pan);
    const now = ctx.currentTime;

    // 1. Crisp athletic rubber-sole lateral pivot push
    const pivotOsc = ctx.createOscillator();
    const pivotFilt = ctx.createBiquadFilter();
    const pivotGain = ctx.createGain();
    pivotOsc.type = 'triangle';
    pivotOsc.frequency.setValueAtTime(210, now);
    pivotOsc.frequency.exponentialRampToValueAtTime(440, now + 0.048);
    pivotFilt.type = 'lowpass';
    pivotFilt.frequency.setValueAtTime(920, now);
    pivotGain.gain.setValueAtTime(0.0008, now);
    pivotGain.gain.linearRampToValueAtTime(0.14, now + 0.006);
    pivotGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.068);
    pivotOsc.connect(pivotFilt);
    pivotFilt.connect(pivotGain);
    pivotGain.connect(out);
    pivotOsc.start(now);
    pivotOsc.stop(now + 0.072);

    // 2. Tight lateral cloth & slipstream air-cut whoosh
    const air = ctx.createBufferSource();
    air.buffer = this.getSfxNoiseBuffer(ctx);
    const filt = ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(980, now);
    filt.frequency.exponentialRampToValueAtTime(2350, now + 0.055);
    filt.Q.setValueAtTime(1.25, now);
    const aGain = ctx.createGain();
    aGain.gain.setValueAtTime(0.0008, now);
    aGain.gain.linearRampToValueAtTime(0.15, now + 0.008);
    aGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.075);
    air.connect(filt);
    filt.connect(aGain);
    aGain.connect(out);
    air.start(now);
    air.stop(now + 0.082);
  }

  /**
   * Realistic athletic parkour jump launch: shoe-sole concrete push-off + speed-scaled upward air lift whoosh.
   */
  public playJump(speedRatio = 0.4): void {
    const ctx = this.ensureContext();
    const out = this.sfxGain ?? this.masterGain;
    if (!ctx || !out || this.muted || !this.sfxEnabled) return;
    if (!this.allowSfxVoice('jump', ctx, 0.08)) return;
    const now = ctx.currentTime;
    const sp = Math.max(0, Math.min(1, speedRatio));
    const jitter = 0.94 + Math.random() * 0.12;

    // 1. Grounded forefoot push-off thump + crisp kinetic rise (pitch-varied per jump)
    const pushOsc = ctx.createOscillator();
    const pushGain = ctx.createGain();
    pushOsc.type = 'sine';
    pushOsc.frequency.setValueAtTime((138 + sp * 20) * jitter, now);
    pushOsc.frequency.exponentialRampToValueAtTime((390 + sp * 80) * jitter, now + 0.125);
    pushGain.gain.setValueAtTime(0.0008, now);
    pushGain.gain.linearRampToValueAtTime(0.24, now + 0.007);
    pushGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.155);
    pushOsc.connect(pushGain);
    pushGain.connect(out);
    pushOsc.start(now);
    pushOsc.stop(now + 0.165);

    // 2. Concrete tread grip launch scuff
    const gripSrc = ctx.createBufferSource();
    gripSrc.buffer = this.getSfxNoiseBuffer(ctx);
    const gripFilt = ctx.createBiquadFilter();
    gripFilt.type = 'bandpass';
    gripFilt.frequency.setValueAtTime(1450 + sp * 260, now);
    gripFilt.Q.setValueAtTime(1.5, now);
    const gripGain = ctx.createGain();
    gripGain.gain.setValueAtTime(0.0008, now);
    gripGain.gain.linearRampToValueAtTime(0.13, now + 0.005);
    gripGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.048);
    gripSrc.connect(gripFilt);
    gripFilt.connect(gripGain);
    gripGain.connect(out);
    gripSrc.start(now);
    gripSrc.stop(now + 0.055);

    // 3. Natural upward jacket/air wind whoosh
    const air = ctx.createBufferSource();
    air.buffer = this.getSfxNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(680 + sp * 140, now + 0.01);
    filter.frequency.exponentialRampToValueAtTime(2200 + sp * 450, now + 0.145);
    filter.Q.setValueAtTime(1.15, now + 0.01);
    const aGain = ctx.createGain();
    aGain.gain.setValueAtTime(0.0008, now + 0.01);
    aGain.gain.linearRampToValueAtTime(0.17, now + 0.032);
    aGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);
    air.connect(filter);
    filter.connect(aGain);
    aGain.connect(out);
    air.start(now + 0.01);
    air.stop(now + 0.17);
  }

  /**
   * Tactile parkour hand-grab palm slap on barrier steel rail + cinematic athletic push-off sub-punch & air-cut whoosh.
   */
  public playBarrierVault(isTwoHand = false): void {
    const ctx = this.ensureContext();
    const out = this.sfxGain ?? this.masterGain;
    if (!ctx || !out || this.muted || !this.sfxEnabled) return;
    const now = ctx.currentTime;

    // 1. Crisp palm-on-metal grip contact slap + athletic air-cut whoosh
    const slap = ctx.createBufferSource();
    slap.buffer = this.getSfxNoiseBuffer(ctx);
    const slapFilter = ctx.createBiquadFilter();
    slapFilter.type = 'bandpass';
    slapFilter.frequency.setValueAtTime(isTwoHand ? 1450 : 1750, now);
    slapFilter.frequency.exponentialRampToValueAtTime(2800, now + 0.11);
    slapFilter.Q.setValueAtTime(1.6, now);
    const slapGain = ctx.createGain();
    slapGain.gain.setValueAtTime(0.0008, now);
    slapGain.gain.linearRampToValueAtTime(isTwoHand ? 0.28 : 0.23, now + 0.008);
    slapGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.12);
    slap.connect(slapFilter);
    slapFilter.connect(slapGain);
    slapGain.connect(out);
    slap.start(now);
    slap.stop(now + 0.13);

    // 2. Solid metallic rail resonance + cinematic kinetic sub-punch
    const rail = ctx.createOscillator();
    const railGain = ctx.createGain();
    rail.type = 'triangle';
    rail.frequency.setValueAtTime(isTwoHand ? 220 : 268, now);
    rail.frequency.exponentialRampToValueAtTime(64, now + 0.11);
    railGain.gain.setValueAtTime(0.0008, now);
    railGain.gain.linearRampToValueAtTime(0.24, now + 0.008);
    railGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.125);
    rail.connect(railGain);
    railGain.connect(out);
    rail.start(now);
    rail.stop(now + 0.135);

    // 3. Athletic upward vault push-off surge
    const surge = ctx.createOscillator();
    const surgeGain = ctx.createGain();
    surge.type = 'sine';
    surge.frequency.setValueAtTime(240, now + 0.025);
    surge.frequency.exponentialRampToValueAtTime(isTwoHand ? 780 : 690, now + 0.18);
    surgeGain.gain.setValueAtTime(0.0008, now + 0.025);
    surgeGain.gain.linearRampToValueAtTime(0.18, now + 0.042);
    surgeGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.2);
    surge.connect(surgeGain);
    surgeGain.connect(out);
    surge.start(now + 0.025);
    surge.stop(now + 0.21);
  }

  /**
   * Realistic two-stage runner boot/sneaker landing thud on urban asphalt upon jump touchdown.
   */
  public playLandingThud(impactStrength = 0.85): void {
    const ctx = this.ensureContext();
    const out = this.sfxGain ?? this.masterGain;
    if (!ctx || !out || this.muted || !this.sfxEnabled) return;
    if (!this.allowSfxVoice('landing', ctx, 0.08)) return;
    const now = ctx.currentTime;
    const amp = Math.max(0.35, Math.min(1.15, impactStrength));
    const jitter = 0.92 + Math.random() * 0.16;

    // 1. Deep grounded heel/body absorption thud with organic variance
    const sub = ctx.createOscillator();
    const subFilter = ctx.createBiquadFilter();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(106 * jitter, now);
    sub.frequency.exponentialRampToValueAtTime(32 * jitter, now + 0.11);
    subFilter.type = 'lowpass';
    subFilter.frequency.setValueAtTime(240, now);
    subGain.gain.setValueAtTime(0.0008, now);
    subGain.gain.linearRampToValueAtTime(0.31 * amp, now + 0.005);
    subGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.135);
    sub.connect(subFilter);
    subFilter.connect(subGain);
    subGain.connect(out);
    sub.start(now);
    sub.stop(now + 0.145);

    // 2. Secondary staggered front-foot stabilization slap (+18ms realism)
    const body = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(215, now + 0.016);
    body.frequency.exponentialRampToValueAtTime(86, now + 0.07);
    bodyGain.gain.setValueAtTime(0.0008, now + 0.016);
    bodyGain.gain.linearRampToValueAtTime(0.11 * amp, now + 0.022);
    bodyGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.082);
    body.connect(bodyGain);
    bodyGain.connect(out);
    body.start(now + 0.016);
    body.stop(now + 0.088);

    // 3. Crisp rubber-sole & fine asphalt gravel scatter transient
    const grit = ctx.createBufferSource();
    grit.buffer = this.getSfxNoiseBuffer(ctx);
    const filt = ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(1380, now);
    filt.frequency.exponentialRampToValueAtTime(420, now + 0.09);
    filt.Q.setValueAtTime(1.05, now);
    const gGain = ctx.createGain();
    gGain.gain.setValueAtTime(0.0008, now);
    gGain.gain.linearRampToValueAtTime(0.2 * amp, now + 0.005);
    gGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.098);
    grit.connect(filt);
    filt.connect(gGain);
    gGain.connect(out);
    grit.start(now);
    grit.stop(now + 0.105);
  }

  /**
   * Stereo-panned high-tech Near-Miss wind-whoosh + spark snap when dodging tight past an obstacle or roadside pole.
   */
  public playNearMissWhoosh(pan = 0, speedRatio = 0.5): void {
    const ctx = this.ensureContext();
    const baseOut = this.sfxGain ?? this.masterGain;
    if (!ctx || !baseOut || this.muted || !this.sfxEnabled) return;
    if (!this.allowSfxVoice('near_miss', ctx, 0.12)) return;
    const out = this.createStereoOut(ctx, baseOut, pan);
    const now = ctx.currentTime;
    const clamped = Math.max(0, Math.min(1, speedRatio));
    const dur = 0.28 - clamped * 0.04;
    const peakT = now + dur * 0.32;
    const endT = now + dur;

    // 1. Stereo Doppler high-tech slipstream whoosh
    const src = ctx.createBufferSource();
    src.buffer = this.getSfxNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(980, now);
    bp.frequency.exponentialRampToValueAtTime(3200 + clamped * 600, peakT);
    bp.frequency.exponentialRampToValueAtTime(420, endT);
    bp.Q.setValueAtTime(1.8, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.32, peakT);
    g.gain.exponentialRampToValueAtTime(0.001, endT);
    src.connect(bp);
    bp.connect(g);
    g.connect(out);
    src.start(now);
    src.stop(endT + 0.02);

    // 2. Cinematic Doppler air-pressure sub-thump (gives thrilling movie close-call punch)
    const pressure = ctx.createOscillator();
    const prGain = ctx.createGain();
    pressure.type = 'sine';
    pressure.frequency.setValueAtTime(118 + clamped * 28, now + 0.01);
    pressure.frequency.exponentialRampToValueAtTime(42, now + 0.16);
    prGain.gain.setValueAtTime(0.0008, now + 0.01);
    prGain.gain.linearRampToValueAtTime(0.18, now + 0.025);
    prGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.175);
    pressure.connect(prGain);
    prGain.connect(out);
    pressure.start(now + 0.01);
    pressure.stop(now + 0.185);

    // 3. Crisp aerodynamic vortex / jacket-flap turbulence snap (realistic close-call air shear)
    const shearSrc = ctx.createBufferSource();
    shearSrc.buffer = this.getSfxNoiseBuffer(ctx);
    const shearFilter = ctx.createBiquadFilter();
    shearFilter.type = 'bandpass';
    shearFilter.frequency.setValueAtTime(2200 + clamped * 450, now + 0.018);
    shearFilter.frequency.exponentialRampToValueAtTime(840, now + 0.14);
    shearFilter.Q.setValueAtTime(1.4, now + 0.018);
    const shearGain = ctx.createGain();
    shearGain.gain.setValueAtTime(0.001, now + 0.018);
    shearGain.gain.linearRampToValueAtTime(0.18, now + 0.032);
    shearGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    shearSrc.connect(shearFilter);
    shearFilter.connect(shearGain);
    shearGain.connect(out);
    shearSrc.start(now + 0.018);
    shearSrc.stop(now + 0.16);
  }

  public playSlide(speedRatio = 0.4): void {
    const ctx = this.ensureContext();
    const out = this.sfxGain ?? this.masterGain;
    if (!ctx || !out || this.muted || !this.sfxEnabled) return;
    if (!this.allowSfxVoice('slide', ctx, 0.1)) return;
    const now = ctx.currentTime;
    const sp = Math.max(0, Math.min(1, speedRatio));
    const durScale = 1 + sp * 0.24;

    // 1. Initial drop-in knee/heel contact weight thump
    const dropOsc = ctx.createOscillator();
    const dropFilter = ctx.createBiquadFilter();
    const dropGain = ctx.createGain();
    dropOsc.type = 'triangle';
    dropOsc.frequency.setValueAtTime(158 + sp * 16, now);
    dropOsc.frequency.exponentialRampToValueAtTime(48, now + 0.12);
    dropFilter.type = 'lowpass';
    dropFilter.frequency.setValueAtTime(340, now);
    dropGain.gain.setValueAtTime(0.0008, now);
    dropGain.gain.linearRampToValueAtTime(0.19, now + 0.008);
    dropGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.145);
    dropOsc.connect(dropFilter);
    dropFilter.connect(dropGain);
    dropGain.connect(out);
    dropOsc.start(now);
    dropOsc.stop(now + 0.155);

    // 2. Low-mid asphalt slide body rumble
    const rumble = ctx.createBufferSource();
    rumble.buffer = this.getSfxNoiseBuffer(ctx);
    const rFilt = ctx.createBiquadFilter();
    rFilt.type = 'lowpass';
    rFilt.frequency.setValueAtTime(680 + sp * 180, now);
    rFilt.frequency.exponentialRampToValueAtTime(210, now + 0.26 * durScale);
    const rGain = ctx.createGain();
    rGain.gain.setValueAtTime(0.0008, now);
    rGain.gain.linearRampToValueAtTime(0.17, now + 0.018);
    rGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.28 * durScale);
    rumble.connect(rFilt);
    rFilt.connect(rGain);
    rGain.connect(out);
    rumble.start(now);
    rumble.stop(now + 0.29 * durScale);

    // 3. Crisp rubber & tactical fabric-on-asphalt skid friction hiss
    const skid = ctx.createBufferSource();
    skid.buffer = this.getSfxNoiseBuffer(ctx);
    const sFilt = ctx.createBiquadFilter();
    sFilt.type = 'bandpass';
    const slideJitter = 0.93 + Math.random() * 0.14;
    sFilt.frequency.setValueAtTime((2420 + sp * 520) * slideJitter, now);
    sFilt.frequency.exponentialRampToValueAtTime(760 * slideJitter, now + 0.27 * durScale);
    sFilt.Q.setValueAtTime(1.25, now);
    const sGain = ctx.createGain();
    sGain.gain.setValueAtTime(0.0008, now);
    sGain.gain.linearRampToValueAtTime(0.21 + sp * 0.04, now + 0.014);
    sGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.30 * durScale);
    skid.connect(sFilt);
    sFilt.connect(sGain);
    sGain.connect(out);
    skid.start(now);
    skid.stop(now + 0.31 * durScale);
  }

  /**
   * Crisp downward aerodynamic dive whoosh when slamming down out of a jump into a fast-fall slide.
   */
  public playFastFallDive(): void {
    const ctx = this.ensureContext();
    const out = this.sfxGain ?? this.masterGain;
    if (!ctx || !out || this.muted || !this.sfxEnabled) return;
    if (!this.allowSfxVoice('fast_fall', ctx, 0.12)) return;
    const now = ctx.currentTime;

    // 1. Downward air-cut pressure sweep
    const src = ctx.createBufferSource();
    src.buffer = this.getSfxNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2400, now);
    bp.frequency.exponentialRampToValueAtTime(520, now + 0.15);
    bp.Q.setValueAtTime(1.3, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0008, now);
    g.gain.linearRampToValueAtTime(0.19, now + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);
    src.connect(bp);
    bp.connect(g);
    g.connect(out);
    src.start(now);
    src.stop(now + 0.17);

    // 2. Crisp downward kinetic pitch drop
    const osc = ctx.createOscillator();
    const oGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(310, now);
    osc.frequency.exponentialRampToValueAtTime(88, now + 0.13);
    oGain.gain.setValueAtTime(0.0008, now);
    oGain.gain.linearRampToValueAtTime(0.14, now + 0.01);
    oGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.14);
    osc.connect(oGain);
    oGain.connect(out);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  /**
   * Realistic distant commercial airliner overhead flyby hum & atmospheric jetwash Doppler sweep.
   * Gently mixed beneath gameplay audio with cooldown gating so it feels cinematic without clutter.
   */
  public playJetFlyby(pan = 0): void {
    const ctx = this.ensureContext();
    const baseOut = this.sfxGain ?? this.masterGain;
    if (!ctx || !baseOut || this.muted || !this.sfxEnabled) return;
    if (!this.allowSfxVoice('jet_flyby', ctx, 11.5)) return;
    const now = ctx.currentTime;
    const clampedPan = Math.max(-0.75, Math.min(0.75, pan));
    const out = this.createStereoOut(ctx, baseOut, clampedPan);

    // 1. Distant high-altitude turbofan jetwash roar (warm band-shaped noise swell)
    const jetSrc = ctx.createBufferSource();
    jetSrc.buffer = this.getSfxNoiseBuffer(ctx);
    jetSrc.loop = true;
    const jetFilt = ctx.createBiquadFilter();
    jetFilt.type = 'bandpass';
    jetFilt.frequency.setValueAtTime(340, now);
    jetFilt.frequency.exponentialRampToValueAtTime(620, now + 0.65);
    jetFilt.frequency.exponentialRampToValueAtTime(210, now + 1.85);
    jetFilt.Q.setValueAtTime(0.85, now);
    const jetGain = ctx.createGain();
    jetGain.gain.setValueAtTime(0.0006, now);
    jetGain.gain.linearRampToValueAtTime(0.075, now + 0.58);
    jetGain.gain.exponentialRampToValueAtTime(0.0006, now + 1.92);
    jetSrc.connect(jetFilt);
    jetFilt.connect(jetGain);
    jetGain.connect(out);
    jetSrc.start(now);
    jetSrc.stop(now + 1.96);

    // 2. Subtle twin-engine low turbine Doppler hum
    const humOsc = ctx.createOscillator();
    const humFilt = ctx.createBiquadFilter();
    const humGain = ctx.createGain();
    humOsc.type = 'sawtooth';
    humOsc.frequency.setValueAtTime(118, now);
    humOsc.frequency.exponentialRampToValueAtTime(82, now + 1.82);
    humFilt.type = 'lowpass';
    humFilt.frequency.setValueAtTime(220, now);
    humGain.gain.setValueAtTime(0.0005, now);
    humGain.gain.linearRampToValueAtTime(0.032, now + 0.55);
    humGain.gain.exponentialRampToValueAtTime(0.0005, now + 1.86);
    humOsc.connect(humFilt);
    humFilt.connect(humGain);
    humGain.connect(out);
    humOsc.start(now);
    humOsc.stop(now + 1.9);
  }

  public playPowerUp(): void {
    const ctx = this.ensureContext();
    const out = this.sfxGain ?? this.masterGain;
    if (!ctx || !out || this.muted || !this.sfxEnabled) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.045;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  public playShieldSave(): void {
    const ctx = this.ensureContext();
    const out = this.sfxGain ?? this.masterGain;
    if (!ctx || !out || this.muted || !this.sfxEnabled) return;
    if (!this.allowSfxVoice('shield_save', ctx, 0.15)) return;
    const now = ctx.currentTime;

    // 1. Cinematic plasma shockwave sub-boom
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(148, now);
    sub.frequency.exponentialRampToValueAtTime(38, now + 0.34);
    subGain.gain.setValueAtTime(0.0008, now);
    subGain.gain.linearRampToValueAtTime(0.26, now + 0.01);
    subGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.36);
    sub.connect(subGain);
    subGain.connect(out);
    sub.start(now);
    sub.stop(now + 0.38);

    // 2. Filtered resonant energy-shield deflection sweep (zero raw clipping)
    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(118, now + 0.3);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2400, now);
    lp.frequency.exponentialRampToValueAtTime(360, now + 0.3);
    lp.Q.setValueAtTime(2.2, now);
    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.32);
    osc.connect(lp);
    lp.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.34);

    // 3. Crystalline plasma-glass disperse shimmer
    const disperse = ctx.createBufferSource();
    disperse.buffer = this.getSfxNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(3200, now + 0.02);
    bp.frequency.exponentialRampToValueAtTime(980, now + 0.28);
    bp.Q.setValueAtTime(1.8, now + 0.02);
    const dGain = ctx.createGain();
    dGain.gain.setValueAtTime(0.0008, now + 0.02);
    dGain.gain.linearRampToValueAtTime(0.14, now + 0.038);
    dGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.3);
    disperse.connect(bp);
    bp.connect(dGain);
    dGain.connect(out);
    disperse.start(now + 0.02);
    disperse.stop(now + 0.32);
  }

  public playCrownDethrone(): void {
    const ctx = this.ensureContext();
    const out = this.sfxGain ?? this.masterGain;
    if (!ctx || !out || this.muted || !this.sfxEnabled) return;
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
      gain.connect(out);
      osc.start(t);
      sub.start(t);
      osc.stop(t + dur + 0.02);
      sub.stop(t + dur + 0.02);
    });
  }

  /**
   * Studio Action-Cinematic Level-Up / Rank-Up Fanfare SFX:
   * - Tight ascending air riser slamming into a Hollywood theatrical sub-bass drop
   * - Detuned filtered orchestral brass fifth/octave power swell
   * - Ascending heroic major-9th victory arpeggio scaled by rank tier
   * - Triumphant power-chord bloom + crystalline stardust shimmer tail
   */
  public playLevelUpFanfare(tierIndex = 2): void {
    const ctx = this.ensureContext();
    const out = this.sfxGain ?? this.masterGain;
    if (!ctx || !out || this.muted || !this.sfxEnabled) return;
    const now = ctx.currentTime;
    const clampedTier = Math.max(2, Math.min(6, Math.floor(tierIndex)));
    const pitchShift = 1 + (clampedTier - 2) * 0.038;

    // 0a. Tight cinematic air riser leading into Beat-1 impact
    const riser = ctx.createBufferSource();
    riser.buffer = this.getSfxNoiseBuffer(ctx);
    const riserBp = ctx.createBiquadFilter();
    riserBp.type = 'bandpass';
    riserBp.frequency.setValueAtTime(420, now);
    riserBp.frequency.exponentialRampToValueAtTime(2800, now + 0.085);
    riserBp.Q.setValueAtTime(1.8, now);
    const riserGain = ctx.createGain();
    riserGain.gain.setValueAtTime(0.0008, now);
    riserGain.gain.linearRampToValueAtTime(0.11, now + 0.072);
    riserGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.11);
    riser.connect(riserBp);
    riserBp.connect(riserGain);
    riserGain.connect(out);
    riser.start(now);
    riser.stop(now + 0.12);

    // 0b. Blockbuster theatrical sub-bass drop boom on Beat 1
    const hitT = now + 0.055;
    const impact = ctx.createOscillator();
    const impactGain = ctx.createGain();
    impact.type = 'sine';
    impact.frequency.setValueAtTime(172 * pitchShift, hitT);
    impact.frequency.exponentialRampToValueAtTime(38, hitT + 0.34);
    impactGain.gain.setValueAtTime(0.0008, hitT);
    impactGain.gain.linearRampToValueAtTime(0.24, hitT + 0.012);
    impactGain.gain.exponentialRampToValueAtTime(0.0008, hitT + 0.38);
    impact.connect(impactGain);
    impactGain.connect(out);
    impact.start(hitT);
    impact.stop(hitT + 0.4);

    // 1. Warm Orchestral Brass Power Swell (filtered detuned fifth + octave)
    const brassFreqs = [146.83, 220.0, 293.66]; // D3, A3, D4
    brassFreqs.forEach((bf, idx) => {
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const g = ctx.createGain();
      const dest = this.createStereoOut(ctx, out, idx === 0 ? 0 : idx === 1 ? -0.32 : 0.32);
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(bf * pitchShift, hitT);
      osc.detune.setValueAtTime(idx === 1 ? -6 : idx === 2 ? 6 : 0, hitT);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(420, hitT);
      lp.frequency.exponentialRampToValueAtTime(2100, hitT + 0.24);
      lp.frequency.exponentialRampToValueAtTime(980, hitT + 0.72);
      lp.Q.setValueAtTime(1.1, hitT);
      g.gain.setValueAtTime(0.0008, hitT);
      g.gain.linearRampToValueAtTime(idx === 0 ? 0.075 : 0.055, hitT + 0.07);
      g.gain.exponentialRampToValueAtTime(0.0008, hitT + 0.76);
      osc.connect(lp);
      lp.connect(g);
      g.connect(dest);
      osc.start(hitT);
      osc.stop(hitT + 0.78);
    });

    // 2. Ascending heroic major-9th arpeggio (D5 -> F#5 -> A5 -> C#6 -> D6 -> F#6)
    const arpeggio = [587.33, 739.99, 880.0, 1108.73, 1174.66, 1479.98];
    arpeggio.forEach((baseFreq, idx) => {
      const freq = baseFreq * pitchShift;
      const t = hitT + 0.03 + idx * 0.068;
      const isFinalChord = idx >= arpeggio.length - 2;
      const dur = isFinalChord ? 0.64 : 0.24;
      const pan = ((idx % 2 === 0 ? -1 : 1) * (0.14 + idx * 0.05));
      const dest = this.createStereoOut(ctx, out, pan);

      const lead = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const noteGain = ctx.createGain();

      lead.type = 'triangle';
      harmonic.type = 'sine';
      lead.frequency.setValueAtTime(freq, t);
      harmonic.frequency.setValueAtTime(freq * 0.5, t);

      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(4400, t);
      lp.frequency.exponentialRampToValueAtTime(1900, t + dur);

      noteGain.gain.setValueAtTime(0.0008, t);
      noteGain.gain.linearRampToValueAtTime(isFinalChord ? 0.2 : 0.155, t + 0.014);
      noteGain.gain.exponentialRampToValueAtTime(0.0008, t + dur);

      lead.connect(lp);
      harmonic.connect(lp);
      lp.connect(noteGain);
      noteGain.connect(dest);

      lead.start(t);
      harmonic.start(t);
      lead.stop(t + dur + 0.03);
      harmonic.stop(t + dur + 0.03);
    });

    // 3. Celebratory octave power-chord & crystalline bell bloom on final crest
    const bloomTime = hitT + 0.36;
    const bloomNotes = [293.66, 440.0, 587.33, 880.0, 1760.0];
    bloomNotes.forEach((baseFreq, idx) => {
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = idx === bloomNotes.length - 1 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(baseFreq * pitchShift, bloomTime);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(3400, bloomTime);
      lp.frequency.exponentialRampToValueAtTime(1200, bloomTime + 0.68);
      g.gain.setValueAtTime(0.0008, bloomTime);
      g.gain.linearRampToValueAtTime(idx === bloomNotes.length - 1 ? 0.048 : 0.052, bloomTime + 0.035);
      g.gain.exponentialRampToValueAtTime(0.0008, bloomTime + 0.72);
      osc.connect(lp);
      lp.connect(g);
      g.connect(out);
      osc.start(bloomTime);
      osc.stop(bloomTime + 0.75);
    });

    // 4. Crisp ascending holographic shimmer burst (zero-GC pooled noise buffer)
    const shimmerSrc = ctx.createBufferSource();
    shimmerSrc.buffer = this.getSfxNoiseBuffer(ctx);
    const shimmerFilter = ctx.createBiquadFilter();
    shimmerFilter.type = 'bandpass';
    shimmerFilter.Q.value = 2.6;
    shimmerFilter.frequency.setValueAtTime(1600, hitT + 0.14);
    shimmerFilter.frequency.exponentialRampToValueAtTime(5800, hitT + 0.68);
    const shimmerGain = ctx.createGain();
    shimmerGain.gain.setValueAtTime(0.0008, hitT + 0.14);
    shimmerGain.gain.linearRampToValueAtTime(0.085, hitT + 0.34);
    shimmerGain.gain.exponentialRampToValueAtTime(0.0008, hitT + 0.74);

    shimmerSrc.connect(shimmerFilter);
    shimmerFilter.connect(shimmerGain);
    shimmerGain.connect(out);
    shimmerSrc.start(hitT + 0.14);
    shimmerSrc.stop(hitT + 0.76);
  }

  public playCrash(): void {
    const ctx = this.ensureContext();
    const out = this.sfxGain ?? this.masterGain;
    if (!ctx || !out || this.muted || !this.sfxEnabled) return;
    if (!this.allowSfxVoice('crash', ctx, 0.16)) return;
    const now = ctx.currentTime;

    // 1. Deep cinematic impact boom (warm filtered triangle+sub, smooth attack — zero harsh sawtooth clipping)
    const osc = ctx.createOscillator();
    const boomFilter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(132, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.34);
    boomFilter.type = 'lowpass';
    boomFilter.frequency.setValueAtTime(360, now);
    boomFilter.frequency.exponentialRampToValueAtTime(95, now + 0.34);
    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.linearRampToValueAtTime(0.26, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.36);
    osc.connect(boomFilter);
    boomFilter.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.38);

    // 2. Smooth filtered metallic crunch impact burst (reuses pooled noise buffer — zero GC allocation)
    const noise = ctx.createBufferSource();
    noise.buffer = this.getSfxNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1150, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + 0.24);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0008, now);
    nGain.gain.linearRampToValueAtTime(0.22, now + 0.01);
    nGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.25);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(out);
    noise.start(now);
    noise.stop(now + 0.26);

    // 3. Clean cybernetic visor power-down chime stutter (smooth triangle instead of harsh clipping square)
    const glitchFreqs = [740, 440, 587.33];
    glitchFreqs.forEach((f, idx) => {
      const gOsc = ctx.createOscillator();
      const gFilter = ctx.createBiquadFilter();
      const gGain = ctx.createGain();
      const t = now + idx * 0.045;
      gOsc.type = 'triangle';
      gOsc.frequency.setValueAtTime(f, t);
      gFilter.type = 'lowpass';
      gFilter.frequency.setValueAtTime(1600, t);
      gGain.gain.setValueAtTime(0.0008, t);
      gGain.gain.linearRampToValueAtTime(0.06, t + 0.008);
      gGain.gain.exponentialRampToValueAtTime(0.0008, t + 0.042);
      gOsc.connect(gFilter);
      gFilter.connect(gGain);
      gGain.connect(out);
      gOsc.start(t);
      gOsc.stop(t + 0.048);
    });
  }

  /**
   * High-impact console Start / Play button tap action SFX:
   * crisp mechanical trigger click + warm sub-bass ignition punch + ascending harmonic fifth chord + air shimmer.
   */
  public playStartAction(): void {
    const ctx = this.ensureContext();
    const baseOut = this.sfxGain ?? this.masterGain;
    if (!ctx || !baseOut || this.muted || !this.sfxEnabled) return;
    if (!this.allowSfxVoice('start_action', ctx, 0.12)) return;
    const now = ctx.currentTime;

    // 1. Crisp tactile switch snap transient
    const snapSrc = ctx.createBufferSource();
    snapSrc.buffer = this.getSfxNoiseBuffer(ctx);
    const snapBp = ctx.createBiquadFilter();
    snapBp.type = 'bandpass';
    snapBp.frequency.setValueAtTime(2400, now);
    snapBp.frequency.exponentialRampToValueAtTime(4200, now + 0.045);
    snapBp.Q.setValueAtTime(2.0, now);
    const snapGain = ctx.createGain();
    snapGain.gain.setValueAtTime(0.0008, now);
    snapGain.gain.linearRampToValueAtTime(0.16, now + 0.003);
    snapGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.06);
    snapSrc.connect(snapBp);
    snapBp.connect(snapGain);
    snapGain.connect(baseOut);
    snapSrc.start(now);
    snapSrc.stop(now + 0.07);

    // 2. Warm chest-punch sub ignition thump
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(165, now);
    sub.frequency.exponentialRampToValueAtTime(48, now + 0.22);
    subGain.gain.setValueAtTime(0.0008, now);
    subGain.gain.linearRampToValueAtTime(0.24, now + 0.007);
    subGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.25);
    sub.connect(subGain);
    subGain.connect(baseOut);
    sub.start(now);
    sub.stop(now + 0.26);

    // 3. Sleek ascending power-fifth confirmation chime (D5 -> A5 -> D6 stereo sheen)
    const chord = [
      { freq: 587.33, t: 0.012, pan: -0.22, dur: 0.24, peak: 0.125 },
      { freq: 880.0, t: 0.052, pan: 0.22, dur: 0.28, peak: 0.135 },
      { freq: 1174.66, t: 0.092, pan: 0.0, dur: 0.34, peak: 0.105 },
    ];
    chord.forEach((n) => {
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const g = ctx.createGain();
      const dest = this.createStereoOut(ctx, baseOut, n.pan);
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n.freq, now + n.t);
      osc.frequency.exponentialRampToValueAtTime(n.freq * 1.006, now + n.t + n.dur);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(4200, now + n.t);
      lp.frequency.exponentialRampToValueAtTime(1600, now + n.t + n.dur);
      g.gain.setValueAtTime(0.0008, now + n.t);
      g.gain.linearRampToValueAtTime(n.peak, now + n.t + 0.009);
      g.gain.exponentialRampToValueAtTime(0.0008, now + n.t + n.dur);
      osc.connect(lp);
      lp.connect(g);
      g.connect(dest);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.dur + 0.02);
    });

    // 4. Subtle upward turbine air-release sheen
    const air = ctx.createBufferSource();
    air.buffer = this.getSfxNoiseBuffer(ctx);
    const airBp = ctx.createBiquadFilter();
    airBp.type = 'bandpass';
    airBp.frequency.setValueAtTime(900, now + 0.02);
    airBp.frequency.exponentialRampToValueAtTime(3400, now + 0.24);
    airBp.Q.setValueAtTime(1.5, now + 0.02);
    const airGain = ctx.createGain();
    airGain.gain.setValueAtTime(0.0008, now + 0.02);
    airGain.gain.linearRampToValueAtTime(0.085, now + 0.06);
    airGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.28);
    air.connect(airBp);
    airBp.connect(airGain);
    airGain.connect(baseOut);
    air.start(now + 0.02);
    air.stop(now + 0.3);
  }

  public playMatchmakingOpen(): void {
    const ctx = this.ensureContext();
    const baseOut = this.sfxGain ?? this.masterGain;
    if (!ctx || !baseOut || this.muted || !this.sfxEnabled) return;
    const now = ctx.currentTime;

    // 1. Theatrical low sub-bass arena lock-in swell
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(128, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.38);
    subGain.gain.setValueAtTime(0.0008, now);
    subGain.gain.linearRampToValueAtTime(0.21, now + 0.018);
    subGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.42);
    sub.connect(subGain);
    subGain.connect(baseOut);
    sub.start(now);
    sub.stop(now + 0.44);

    // 2. Futuristic stereo-filtered radar activation sweep
    const sweep = ctx.createOscillator();
    const sweepFilter = ctx.createBiquadFilter();
    const sweepGain = ctx.createGain();
    sweep.type = 'sawtooth';
    sweep.frequency.setValueAtTime(140, now);
    sweep.frequency.exponentialRampToValueAtTime(620, now + 0.28);
    sweepFilter.type = 'bandpass';
    sweepFilter.frequency.setValueAtTime(680, now);
    sweepFilter.frequency.exponentialRampToValueAtTime(2200, now + 0.28);
    sweepFilter.Q.setValueAtTime(2.0, now);
    sweepGain.gain.setValueAtTime(0.0008, now);
    sweepGain.gain.linearRampToValueAtTime(0.115, now + 0.03);
    sweepGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.32);
    sweep.connect(sweepFilter);
    sweepFilter.connect(sweepGain);
    sweepGain.connect(baseOut);
    sweep.start(now);
    sweep.stop(now + 0.34);

    // 3. Stereo cyber-esports arena lock-in triad (D5 -> A5 -> F#6)
    const chimeNotes = [
      { freq: 587.33, t: 0.055, pan: -0.28, dur: 0.32 },
      { freq: 880.0, t: 0.135, pan: 0.28, dur: 0.36 },
      { freq: 1174.66, t: 0.215, pan: 0.0, dur: 0.48 },
    ];
    chimeNotes.forEach((n) => {
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      const dest = this.createStereoOut(ctx, baseOut, n.pan);
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n.freq, now + n.t);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(3600, now + n.t);
      lp.frequency.exponentialRampToValueAtTime(1400, now + n.t + n.dur);
      gain.gain.setValueAtTime(0.0008, now + n.t);
      gain.gain.linearRampToValueAtTime(0.135, now + n.t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + n.t + n.dur);
      osc.connect(lp);
      lp.connect(gain);
      gain.connect(dest);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.dur + 0.02);
    });

    // 4. Crisp holographic air-cut shimmer opening the arena
    const shimmer = ctx.createBufferSource();
    shimmer.buffer = this.getSfxNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1200, now + 0.02);
    bp.frequency.exponentialRampToValueAtTime(4600, now + 0.34);
    bp.Q.setValueAtTime(2.2, now + 0.02);
    const sGain = ctx.createGain();
    sGain.gain.setValueAtTime(0.0008, now + 0.02);
    sGain.gain.linearRampToValueAtTime(0.095, now + 0.09);
    sGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.38);
    shimmer.connect(bp);
    bp.connect(sGain);
    sGain.connect(baseOut);
    shimmer.start(now + 0.02);
    shimmer.stop(now + 0.4);
  }

  public playMatchmakingRadarPing(): void {
    const ctx = this.ensureContext();
    const out = this.sfxGain ?? this.masterGain;
    if (!ctx || !out || this.muted || !this.sfxEnabled) return;
    const now = ctx.currentTime;

    // Single-oscillator tactical sonar pulse through resonant filter (realistic echo tail, zero click)
    const osc = ctx.createOscillator();
    const bp = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1174.66, now);
    osc.frequency.exponentialRampToValueAtTime(880.0, now + 0.28);
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1120, now);
    bp.frequency.exponentialRampToValueAtTime(840, now + 0.28);
    bp.Q.setValueAtTime(2.4, now);
    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.linearRampToValueAtTime(0.115, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.32);
    osc.connect(bp);
    bp.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.34);
  }

  public playOpponentFound(): void {
    const ctx = this.ensureContext();
    const baseOut = this.sfxGain ?? this.masterGain;
    if (!ctx || !baseOut || this.muted || !this.sfxEnabled) return;
    const now = ctx.currentTime;

    // Triumphant filtered 3-note VS rival lock-in stinger with stereo spread + metallic confirm burst
    const lockNoise = ctx.createBufferSource();
    lockNoise.buffer = this.getSfxNoiseBuffer(ctx);
    const lBp = ctx.createBiquadFilter();
    lBp.type = 'bandpass';
    lBp.frequency.setValueAtTime(2600, now);
    lBp.Q.setValueAtTime(2.1, now);
    const lGain = ctx.createGain();
    lGain.gain.setValueAtTime(0.0008, now);
    lGain.gain.linearRampToValueAtTime(0.13, now + 0.006);
    lGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.085);
    lockNoise.connect(lBp);
    lBp.connect(lGain);
    lGain.connect(baseOut);
    lockNoise.start(now);
    lockNoise.stop(now + 0.095);

    const notes = [523.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      const dest = this.createStereoOut(ctx, baseOut, idx === 0 ? -0.24 : idx === 1 ? 0.24 : 0);
      const t = now + idx * 0.062;
      const dur = idx === notes.length - 1 ? 0.42 : 0.18;
      osc.type = 'triangle';
      sub.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      sub.frequency.setValueAtTime(freq * 0.5, t);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(3800, t);
      lp.frequency.exponentialRampToValueAtTime(1450, t + dur);
      gain.gain.setValueAtTime(0.0008, t);
      gain.gain.linearRampToValueAtTime(idx === notes.length - 1 ? 0.21 : 0.175, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      osc.connect(lp);
      sub.connect(lp);
      lp.connect(gain);
      gain.connect(dest);
      osc.start(t);
      sub.start(t);
      osc.stop(t + dur + 0.02);
      sub.stop(t + dur + 0.02);
    });
  }

  public playMatchCountdownTick(isGo = false): void {
    const ctx = this.ensureContext();
    const out = this.sfxGain ?? this.masterGain;
    if (!ctx || !out || this.muted || !this.sfxEnabled) return;
    const now = ctx.currentTime;

    if (isGo) {
      // Cinematic action launch surge: dual filtered oscillators + high-velocity air-cut punch
      const osc = ctx.createOscillator();
      const hi = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      hi.type = 'triangle';
      osc.frequency.setValueAtTime(196, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.28);
      hi.frequency.setValueAtTime(587.33, now);
      hi.frequency.exponentialRampToValueAtTime(1318.51, now + 0.28);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(980, now);
      lp.frequency.exponentialRampToValueAtTime(4200, now + 0.16);
      lp.Q.setValueAtTime(1.4, now);
      gain.gain.setValueAtTime(0.0008, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.36);
      osc.connect(lp);
      hi.connect(lp);
      lp.connect(gain);
      gain.connect(out);
      osc.start(now);
      hi.start(now);
      osc.stop(now + 0.38);
      hi.stop(now + 0.38);

      const air = ctx.createBufferSource();
      air.buffer = this.getSfxNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(680, now);
      bp.frequency.exponentialRampToValueAtTime(3600, now + 0.2);
      bp.Q.setValueAtTime(1.5, now);
      const aGain = ctx.createGain();
      aGain.gain.setValueAtTime(0.0008, now);
      aGain.gain.linearRampToValueAtTime(0.15, now + 0.025);
      aGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.28);
      air.connect(bp);
      bp.connect(aGain);
      aGain.connect(out);
      air.start(now);
      air.stop(now + 0.3);
      return;
    }

    // Crisp single-oscillator esports chronometer pulse
    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(740, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.095);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2400, now);
    lp.frequency.exponentialRampToValueAtTime(980, now + 0.1);
    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.linearRampToValueAtTime(0.185, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.12);
    osc.connect(lp);
    lp.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  /**
   * Premium console-grade tactile button tap SFX (subtle warm knock + crisp glass harmonic click).
   */
  public playUiClick(): void {
    const ctx = this.ensureContext();
    const out = this.sfxGain ?? this.masterGain;
    if (!ctx || !out || this.muted || !this.sfxEnabled) return;
    if (!this.allowSfxVoice('ui_click', ctx, 0.045)) return;
    const now = ctx.currentTime;

    // 1. Tactile low-mid micro-thump (gives satisfying physical switch feel)
    const body = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    body.type = 'sine';
    body.frequency.setValueAtTime(255, now);
    body.frequency.exponentialRampToValueAtTime(112, now + 0.03);
    bodyGain.gain.setValueAtTime(0.0008, now);
    bodyGain.gain.linearRampToValueAtTime(0.125, now + 0.0025);
    bodyGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.038);
    body.connect(bodyGain);
    bodyGain.connect(out);
    body.start(now);
    body.stop(now + 0.042);

    // 2. Crisp crystalline tick harmonic
    const tick = ctx.createOscillator();
    const tickFilter = ctx.createBiquadFilter();
    const tickGain = ctx.createGain();
    tick.type = 'triangle';
    tick.frequency.setValueAtTime(1080, now);
    tick.frequency.exponentialRampToValueAtTime(1680, now + 0.024);
    tickFilter.type = 'bandpass';
    tickFilter.frequency.setValueAtTime(2150, now);
    tickFilter.Q.setValueAtTime(1.5, now);
    tickGain.gain.setValueAtTime(0.0008, now);
    tickGain.gain.linearRampToValueAtTime(0.125, now + 0.002);
    tickGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.044);
    tick.connect(tickFilter);
    tickFilter.connect(tickGain);
    tickGain.connect(out);
    tick.start(now);
    tick.stop(now + 0.05);
  }

  /**
   * Soft matte descending glass release SFX for Back / Close / Cancel actions.
   */
  public playUiBack(): void {
    const ctx = this.ensureContext();
    const out = this.sfxGain ?? this.masterGain;
    if (!ctx || !out || this.muted || !this.sfxEnabled) return;
    if (!this.allowSfxVoice('ui_back', ctx, 0.055)) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(215, now + 0.088);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1500, now);
    lp.frequency.exponentialRampToValueAtTime(460, now + 0.09);
    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.linearRampToValueAtTime(0.135, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.1);
    osc.connect(lp);
    lp.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  /**
   * Sleek modern lobby chat message pop SFX (warm glass-marimba blip).
   * Higher/tighter chirp for own sent messages; warmer dual-note pop for incoming messages.
   */
  public playChatMessage(isOwn = false): void {
    const ctx = this.ensureContext();
    const baseOut = this.sfxGain ?? this.masterGain;
    if (!ctx || !baseOut || this.muted || !this.sfxEnabled) return;
    if (!this.allowSfxVoice('chat_msg', ctx, 0.11)) return;
    const now = ctx.currentTime;
    const out = this.createStereoOut(ctx, baseOut, isOwn ? 0.16 : -0.14);

    if (isOwn) {
      const pop = ctx.createOscillator();
      const g = ctx.createGain();
      pop.type = 'sine';
      pop.frequency.setValueAtTime(587.33, now); // D5
      pop.frequency.exponentialRampToValueAtTime(880.0, now + 0.06); // A5
      g.gain.setValueAtTime(0.0008, now);
      g.gain.linearRampToValueAtTime(0.11, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.11);
      pop.connect(g);
      g.connect(out);
      pop.start(now);
      pop.stop(now + 0.12);
      return;
    }

    const notes = [523.25, 659.25]; // C5 -> E5 soft incoming marimba pop
    notes.forEach((freq, i) => {
      const t = now + i * 0.055;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.03, t + 0.09);
      g.gain.setValueAtTime(0.0008, t);
      g.gain.linearRampToValueAtTime(i === 0 ? 0.11 : 0.095, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.14);
      osc.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  /**
   * Clean crystalline notification alert SFX tailored by kind (info, 1v1 invite, or reward).
   */
  public playNotification(kind: 'info' | 'invite' | 'reward' = 'info'): void {
    const ctx = this.ensureContext();
    const out = this.sfxGain ?? this.masterGain;
    if (!ctx || !out || this.muted || !this.sfxEnabled) return;
    if (!this.allowSfxVoice('lobby_notification', ctx, 0.28)) return;
    const now = ctx.currentTime;

    const pattern =
      kind === 'invite'
        ? [659.25, 880.0, 1174.66] // E5 -> A5 -> D6 urgent duel ping
        : kind === 'reward'
          ? [587.33, 739.99, 1108.73] // D5 -> F#5 -> C#6 warm reward chime
          : [587.33, 880.0]; // D5 -> A5 clean lobby chime

    pattern.forEach((freq, idx) => {
      const t = now + idx * 0.072;
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      harmonic.type = 'triangle';
      harmonic.frequency.setValueAtTime(freq * 2, t);
      const hg = ctx.createGain();
      hg.gain.setValueAtTime(0.18, t);
      g.gain.setValueAtTime(0.0008, t);
      g.gain.linearRampToValueAtTime(kind === 'invite' ? 0.125 : 0.105, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0008, t + (idx === pattern.length - 1 ? 0.34 : 0.18));
      osc.connect(g);
      harmonic.connect(hg);
      hg.connect(g);
      g.connect(out);
      osc.start(t);
      harmonic.start(t);
      osc.stop(t + 0.36);
      harmonic.stop(t + 0.36);
    });
  }

  /**
   * Gleaming metallic emblem stamp + glittering bell triad SFX for earning badges / ranks.
   */
  public playBadgeEarn(
    rarity: 'bronze' | 'silver' | 'gold' | 'platinum' | 'mythic' = 'gold',
  ): void {
    const ctx = this.ensureContext();
    const baseOut = this.sfxGain ?? this.masterGain;
    if (!ctx || !baseOut || this.muted || !this.sfxEnabled) return;
    if (!this.allowSfxVoice('badge_earn', ctx, 0.25)) return;
    const now = ctx.currentTime;
    const shift = rarity === 'mythic' ? 1.12 : rarity === 'platinum' ? 1.06 : rarity === 'gold' ? 1.0 : 0.94;

    // 1. Metallic emblem stamp snap
    const snapSrc = ctx.createBufferSource();
    snapSrc.buffer = this.getSfxNoiseBuffer(ctx);
    const snapBp = ctx.createBiquadFilter();
    snapBp.type = 'bandpass';
    snapBp.frequency.setValueAtTime(2800 * shift, now);
    snapBp.Q.setValueAtTime(2.6, now);
    const snapGain = ctx.createGain();
    snapGain.gain.setValueAtTime(0.0008, now);
    snapGain.gain.linearRampToValueAtTime(0.14, now + 0.005);
    snapGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.07);
    snapSrc.connect(snapBp);
    snapBp.connect(snapGain);
    snapGain.connect(baseOut);
    snapSrc.start(now);
    snapSrc.stop(now + 0.08);

    // 2. Warm chest thump locking the badge into place
    const thump = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(145 * shift, now);
    thump.frequency.exponentialRampToValueAtTime(48, now + 0.16);
    thumpGain.gain.setValueAtTime(0.0008, now);
    thumpGain.gain.linearRampToValueAtTime(0.17, now + 0.008);
    thumpGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.19);
    thump.connect(thumpGain);
    thumpGain.connect(baseOut);
    thump.start(now);
    thump.stop(now + 0.2);

    // 3. Stereo glittering bell arpeggio scaled by rarity
    const notes = [659.25, 830.61, 987.77, 1318.51]; // E5 G#5 B5 E6
    notes.forEach((n, idx) => {
      const t = now + 0.04 + idx * 0.068;
      const pan = idx % 2 === 0 ? -0.2 : 0.2;
      const out = this.createStereoOut(ctx, baseOut, pan);
      const bell = ctx.createOscillator();
      const over = ctx.createOscillator();
      const g = ctx.createGain();
      const og = ctx.createGain();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(n * shift, t);
      over.type = 'triangle';
      over.frequency.setValueAtTime(n * shift * 2.002, t);
      og.gain.setValueAtTime(0.22, t);
      g.gain.setValueAtTime(0.0008, t);
      g.gain.linearRampToValueAtTime(0.115, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0008, t + (idx === notes.length - 1 ? 0.52 : 0.28));
      bell.connect(g);
      over.connect(og);
      og.connect(g);
      g.connect(out);
      bell.start(t);
      over.start(t);
      bell.stop(t + 0.54);
      over.stop(t + 0.54);
    });
  }

  /**
   * Synchronized rhythmic electronic traffic-signal beep/buzz locked 1:1 to signal blink pulses:
   * - 'red_blink': crisp metro signal electronic beep + subtle 120Hz relay buzz.
   * - 'amber_caution': urgent higher-pitch flashing amber caution chirp during high-speed tunnel rush.
   */
  public playTrafficSignalBeep(
    mode: 'red_blink' | 'amber_caution' = 'red_blink',
    proximity = 0.75,
  ): void {
    const ctx = this.ensureContext();
    const out = this.sfxGain ?? this.masterGain;
    if (!ctx || !out || this.muted || !this.sfxEnabled) return;
    const prox = Math.max(0, Math.min(1, proximity));
    if (prox <= 0.04) return;
    if (!this.allowSfxVoice('traffic_beep', ctx, 0.18)) return;

    const now = ctx.currentTime;
    const isCaution = mode === 'amber_caution';
    const dur = isCaution ? 0.085 : 0.115;
    const peakGain = (isCaution ? 0.14 : 0.12) * (0.28 + prox * 0.72);

    // Layer 1: Clean electronic indicator beep (sine + triangle harmonic, never harsh)
    const toneFilter = ctx.createBiquadFilter();
    toneFilter.type = 'bandpass';
    toneFilter.frequency.setValueAtTime(isCaution ? 1520 : 1120, now);
    toneFilter.Q.setValueAtTime(1.6, now);

    const beepGain = ctx.createGain();
    beepGain.gain.setValueAtTime(0.0008, now);
    beepGain.gain.linearRampToValueAtTime(peakGain, now + 0.008);
    beepGain.gain.setValueAtTime(peakGain * 0.85, now + dur * 0.62);
    beepGain.gain.exponentialRampToValueAtTime(0.0008, now + dur);

    const mainOsc = ctx.createOscillator();
    mainOsc.type = 'triangle';
    mainOsc.frequency.setValueAtTime(isCaution ? 1046.5 : 880, now);
    if (isCaution) {
      mainOsc.frequency.linearRampToValueAtTime(1244.5, now + dur);
    }

    const harmOsc = ctx.createOscillator();
    harmOsc.type = 'sine';
    harmOsc.frequency.setValueAtTime(isCaution ? 1567.98 : 1318.51, now);

    mainOsc.connect(toneFilter);
    harmOsc.connect(toneFilter);
    toneFilter.connect(beepGain);
    beepGain.connect(out);
    mainOsc.start(now);
    harmOsc.start(now);
    mainOsc.stop(now + dur + 0.015);
    harmOsc.stop(now + dur + 0.015);

    // Layer 2: Subtle 120Hz electromagnetic signal-box relay buzz underpinning the beep
    const buzzFilter = ctx.createBiquadFilter();
    buzzFilter.type = 'lowpass';
    buzzFilter.frequency.setValueAtTime(420, now);
    const buzzGain = ctx.createGain();
    buzzGain.gain.setValueAtTime(0.0008, now);
    buzzGain.gain.linearRampToValueAtTime(peakGain * 0.34, now + 0.01);
    buzzGain.gain.exponentialRampToValueAtTime(0.0008, now + dur * 0.92);

    const buzzOsc = ctx.createOscillator();
    buzzOsc.type = 'sawtooth';
    buzzOsc.frequency.setValueAtTime(isCaution ? 150 : 120, now);
    buzzOsc.connect(buzzFilter);
    buzzFilter.connect(buzzGain);
    buzzGain.connect(out);
    buzzOsc.start(now);
    buzzOsc.stop(now + dur + 0.015);
  }

  /**
   * Short metallic scrape & spark crackle when the runner brushes rails, curbs, or slides across track surfaces.
   */
  public playMetalScrapeSpark(intensity = 0.65): void {
    const ctx = this.ensureContext();
    const out = this.sfxGain ?? this.masterGain;
    if (!ctx || !out || this.muted || !this.sfxEnabled) return;
    if (!this.allowSfxVoice('metal_scrape', ctx, 0.14)) return;
    const clamped = Math.max(0.15, Math.min(1, intensity));
    const now = ctx.currentTime;
    const dur = 0.095 + clamped * 0.06;

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = this.getSfxNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(3400 + clamped * 1600, now);
    hp.frequency.exponentialRampToValueAtTime(2100, now + dur);
    hp.Q.setValueAtTime(2.6, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(0.13 * clamped, now + 0.012);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noiseSrc.connect(hp);
    hp.connect(nGain);
    nGain.connect(out);
    noiseSrc.start(now);
    noiseSrc.stop(now + dur + 0.02);

    // Subtle metallic harmonic ring
    const ping = ctx.createOscillator();
    ping.type = 'triangle';
    ping.frequency.setValueAtTime(1850 + Math.random() * 420, now);
    ping.frequency.exponentialRampToValueAtTime(1180, now + dur);
    const pGain = ctx.createGain();
    pGain.gain.setValueAtTime(0.045 * clamped, now);
    pGain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    ping.connect(pGain);
    pGain.connect(out);
    ping.start(now);
    ping.stop(now + dur + 0.015);
  }

  /**
   * Smooth studio-grade overhead drone optical laser lock-on sweep (silky sine + harmonic triangle, zero sawtooth buzz).
   */
  public playDroneLaserCharge(pan = 0): void {
    const ctx = this.ensureContext();
    const baseOut = this.sfxGain ?? this.masterGain;
    if (!ctx || !baseOut || this.muted || !this.sfxEnabled) return;
    if (!this.allowSfxVoice('drone_charge', ctx, 0.22)) return;
    const now = ctx.currentTime;
    const dest = this.createStereoOut(ctx, baseOut, pan * 0.85);

    // Shared warm lowpass resonator so the rising sweep stays lush and smooth on phone speakers
    const toneFilter = ctx.createBiquadFilter();
    toneFilter.type = 'lowpass';
    toneFilter.frequency.setValueAtTime(720, now);
    toneFilter.frequency.exponentialRampToValueAtTime(2400, now + 0.42);
    toneFilter.Q.setValueAtTime(1.5, now);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0008, now);
    env.gain.linearRampToValueAtTime(0.115, now + 0.08);
    env.gain.setValueAtTime(0.105, now + 0.34);
    env.gain.exponentialRampToValueAtTime(0.0008, now + 0.48);

    // Layer 1: Pure smooth optical carrier sine sweep
    const carrier = ctx.createOscillator();
    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(310, now);
    carrier.frequency.exponentialRampToValueAtTime(940, now + 0.44);

    // Layer 2: Soft triangle fifth overtone for futuristic sci-fi sheen
    const harmonic = ctx.createOscillator();
    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(465, now);
    harmonic.frequency.exponentialRampToValueAtTime(1410, now + 0.44);
    const harmGain = ctx.createGain();
    harmGain.gain.setValueAtTime(0.32, now);

    carrier.connect(toneFilter);
    harmonic.connect(harmGain);
    harmGain.connect(toneFilter);
    toneFilter.connect(env);
    env.connect(dest);

    carrier.start(now);
    harmonic.start(now);
    carrier.stop(now + 0.5);
    harmonic.stop(now + 0.5);

    // Layer 3: Crisp subtle target-lock chime confirmation near end of charge
    const ping = ctx.createOscillator();
    const pingGain = ctx.createGain();
    ping.type = 'sine';
    ping.frequency.setValueAtTime(1318.51, now + 0.28); // E6
    pingGain.gain.setValueAtTime(0.0008, now + 0.28);
    pingGain.gain.linearRampToValueAtTime(0.065, now + 0.30);
    pingGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.45);
    ping.connect(pingGain);
    pingGain.connect(dest);
    ping.start(now + 0.28);
    ping.stop(now + 0.46);
  }

  /**
   * Cinematic, distortion-free overhead drone plasma laser beam discharge SFX.
   * Layered filtered triangle plasma core + silky bandpass ion shimmer + tight sub-bass pulse.
   */
  public playDroneLaserFire(pan = 0): void {
    const ctx = this.ensureContext();
    const baseOut = this.sfxGain ?? this.masterGain;
    if (!ctx || !baseOut || this.muted || !this.sfxEnabled) return;
    if (!this.allowSfxVoice('drone_fire', ctx, 0.18)) return;
    const now = ctx.currentTime;
    const dest = this.createStereoOut(ctx, baseOut, pan * 0.85);

    // 1. Silky filtered plasma beam core (triangle + sine octave through warm rolling lowpass — zero harsh buzz)
    const beamCore = ctx.createOscillator();
    const beamSub = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const beamGain = ctx.createGain();

    beamCore.type = 'triangle';
    beamCore.frequency.setValueAtTime(860, now);
    beamCore.frequency.exponentialRampToValueAtTime(170, now + 0.36);

    beamSub.type = 'sine';
    beamSub.frequency.setValueAtTime(430, now);
    beamSub.frequency.exponentialRampToValueAtTime(92, now + 0.36);

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2200, now);
    lp.frequency.exponentialRampToValueAtTime(440, now + 0.36);
    lp.Q.setValueAtTime(1.1, now);

    beamGain.gain.setValueAtTime(0.0008, now);
    beamGain.gain.linearRampToValueAtTime(0.145, now + 0.014);
    beamGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.38);

    beamCore.connect(lp);
    beamSub.connect(lp);
    lp.connect(beamGain);
    beamGain.connect(dest);
    beamCore.start(now);
    beamSub.start(now);
    beamCore.stop(now + 0.4);
    beamSub.stop(now + 0.4);

    // 2. Smooth bandpass-filtered ion air hiss shimmer (adds AAA sci-fi energy polish without harshness)
    const ionSrc = ctx.createBufferSource();
    ionSrc.buffer = this.getSfxNoiseBuffer(ctx);
    const ionBp = ctx.createBiquadFilter();
    ionBp.type = 'bandpass';
    ionBp.frequency.setValueAtTime(1950, now);
    ionBp.frequency.exponentialRampToValueAtTime(680, now + 0.30);
    ionBp.Q.setValueAtTime(1.5, now);
    const ionGain = ctx.createGain();
    ionGain.gain.setValueAtTime(0.0008, now);
    ionGain.gain.linearRampToValueAtTime(0.085, now + 0.016);
    ionGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.32);
    ionSrc.connect(ionBp);
    ionBp.connect(ionGain);
    ionGain.connect(dest);
    ionSrc.start(now);
    ionSrc.stop(now + 0.34);

    // 3. Tight, click-free sub-bass plasma pulse
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(128, now);
    sub.frequency.exponentialRampToValueAtTime(44, now + 0.26);
    subGain.gain.setValueAtTime(0.0008, now);
    subGain.gain.linearRampToValueAtTime(0.16, now + 0.012);
    subGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.28);
    sub.connect(subGain);
    subGain.connect(dest);
    sub.start(now);
    sub.stop(now + 0.3);
  }

  /**
   * Blockbuster Action-Cinematic Achievement Unlock Fanfare SFX.
   * Layered theatrical sub-boom + warm brass "Braaam" swell + metallic crest lock-in +
   * rarity-scaled heroic victory arpeggio + airy stereo shimmer (zero clipping).
   */
  public playAchievementUnlock(
    rarity: 'bronze' | 'silver' | 'gold' | 'platinum' | 'mythic' = 'gold',
  ): void {
    const ctx = this.ensureContext();
    const baseOut = this.sfxGain ?? this.masterGain;
    if (!ctx || !baseOut || this.muted || !this.sfxEnabled) return;
    if (!this.allowSfxVoice('achievement_unlock', ctx, 0.32)) return;
    const now = ctx.currentTime;
    const isElite = rarity === 'gold' || rarity === 'platinum' || rarity === 'mythic';
    const isMythic = rarity === 'platinum' || rarity === 'mythic';

    // 1. Theatrical action sub-bass impact drop (movie trailer boom)
    const punch = ctx.createOscillator();
    const punchGain = ctx.createGain();
    punch.type = 'sine';
    punch.frequency.setValueAtTime(158, now);
    punch.frequency.exponentialRampToValueAtTime(36, now + 0.34);
    punchGain.gain.setValueAtTime(0.0008, now);
    punchGain.gain.linearRampToValueAtTime(isMythic ? 0.25 : 0.22, now + 0.012);
    punchGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.38);
    punch.connect(punchGain);
    punchGain.connect(baseOut);
    punch.start(now);
    punch.stop(now + 0.4);

    // 1b. Crisp metallic crest lock-in snap + high sheen chime
    const snap = ctx.createBufferSource();
    snap.buffer = this.getSfxNoiseBuffer(ctx);
    const snapBp = ctx.createBiquadFilter();
    snapBp.type = 'bandpass';
    snapBp.frequency.setValueAtTime(2200, now);
    snapBp.Q.setValueAtTime(2.2, now);
    const snapGain = ctx.createGain();
    snapGain.gain.setValueAtTime(0.0008, now);
    snapGain.gain.linearRampToValueAtTime(0.14, now + 0.006);
    snapGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.075);
    snap.connect(snapBp);
    snapBp.connect(snapGain);
    snapGain.connect(baseOut);
    snap.start(now);
    snap.stop(now + 0.085);

    const lockChime = ctx.createOscillator();
    const lockGain = ctx.createGain();
    lockChime.type = 'sine';
    lockChime.frequency.setValueAtTime(1760, now + 0.012);
    lockChime.frequency.exponentialRampToValueAtTime(2349.32, now + 0.085);
    lockGain.gain.setValueAtTime(0.0008, now + 0.012);
    lockGain.gain.linearRampToValueAtTime(0.072, now + 0.022);
    lockGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);
    lockChime.connect(lockGain);
    lockGain.connect(baseOut);
    lockChime.start(now + 0.012);
    lockChime.stop(now + 0.175);

    // 1c. Warm Cinematic Brass "Braaam" Fifth Swell (D3 + A3 + D4, stereo detuned & smoothly lowpass-swept)
    const brassNotes = [146.83, 220.0, 293.66];
    brassNotes.forEach((bf, idx) => {
      const bOsc = ctx.createOscillator();
      const bLp = ctx.createBiquadFilter();
      const bGain = ctx.createGain();
      const dest = this.createStereoOut(ctx, baseOut, idx === 0 ? 0 : idx === 1 ? -0.35 : 0.35);
      bOsc.type = 'sawtooth';
      bOsc.frequency.setValueAtTime(bf, now + 0.01);
      bOsc.detune.setValueAtTime(idx === 1 ? -7 : idx === 2 ? 7 : 0, now + 0.01);
      bLp.type = 'lowpass';
      bLp.frequency.setValueAtTime(520, now + 0.01);
      bLp.frequency.exponentialRampToValueAtTime(2400, now + 0.26);
      bLp.frequency.exponentialRampToValueAtTime(920, now + 0.72);
      bLp.Q.setValueAtTime(1.15, now + 0.01);
      bGain.gain.setValueAtTime(0.0008, now + 0.01);
      bGain.gain.linearRampToValueAtTime(idx === 0 ? 0.078 : 0.056, now + 0.065);
      bGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.76);
      bOsc.connect(bLp);
      bLp.connect(bGain);
      bGain.connect(dest);
      bOsc.start(now + 0.01);
      bOsc.stop(now + 0.78);
    });

    // 2. Heroic rising brassy-synth arpeggio scaled by achievement rarity
    const notes = isMythic
      ? [587.33, 739.99, 880.0, 1174.66, 1479.98, 1760.0]
      : isElite
        ? [587.33, 739.99, 880.0, 1174.66, 1479.98]
        : [587.33, 739.99, 880.0, 1174.66];
    notes.forEach((freq, idx) => {
      const t = now + 0.045 + idx * 0.072;
      const isLast = idx === notes.length - 1;
      const dur = isLast ? 0.66 : 0.23;
      const pan = (idx % 2 === 0 ? -1 : 1) * (0.14 + idx * 0.05);
      const dest = this.createStereoOut(ctx, baseOut, pan);

      const osc = ctx.createOscillator();
      const harm = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const g = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      harm.type = 'sine';
      harm.frequency.setValueAtTime(freq * 2, t);

      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(4200, t);
      lp.frequency.exponentialRampToValueAtTime(1750, t + dur);

      const peak = isLast ? 0.155 : 0.105;
      g.gain.setValueAtTime(0.0008, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, t + dur);

      const harmGain = ctx.createGain();
      harmGain.gain.setValueAtTime(0.28, t);

      osc.connect(lp);
      harm.connect(harmGain);
      harmGain.connect(lp);
      lp.connect(g);
      g.connect(dest);

      osc.start(t);
      harm.start(t);
      osc.stop(t + dur + 0.03);
      harm.stop(t + dur + 0.03);
    });

    // 2b. Bright triumphant crystalline fifth sparkle on final crest (A6 + D7 soft sine bell)
    const crestTime = now + 0.045 + (notes.length - 1) * 0.072;
    [1760.0, 2349.32].forEach((freq, idx) => {
      const bell = ctx.createOscillator();
      const bellGain = ctx.createGain();
      const dest = this.createStereoOut(ctx, baseOut, idx === 0 ? -0.25 : 0.25);
      const t = crestTime + idx * 0.03;
      bell.type = 'sine';
      bell.frequency.setValueAtTime(freq, t);
      bellGain.gain.setValueAtTime(0.0008, t);
      bellGain.gain.linearRampToValueAtTime(isMythic ? 0.065 : 0.052, t + 0.015);
      bellGain.gain.exponentialRampToValueAtTime(0.0008, t + 0.52);
      bell.connect(bellGain);
      bellGain.connect(dest);
      bell.start(t);
      bell.stop(t + 0.54);
    });

    // 3. Crisp metallic sweep shimmer on final crest
    const shimmerSrc = ctx.createBufferSource();
    shimmerSrc.buffer = this.getSfxNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2200, now + 0.22);
    bp.frequency.exponentialRampToValueAtTime(5600, now + 0.68);
    bp.Q.setValueAtTime(2.5, now + 0.22);
    const sGain = ctx.createGain();
    sGain.gain.setValueAtTime(0.0008, now + 0.22);
    sGain.gain.linearRampToValueAtTime(0.065, now + 0.31);
    sGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.72);
    shimmerSrc.connect(bp);
    bp.connect(sGain);
    sGain.connect(baseOut);
    shimmerSrc.start(now + 0.22);
    shimmerSrc.stop(now + 0.75);
  }

  /**
   * Hollywood Action-Cinema Stinger SFX for match launch, epic transitions & dramatic milestones.
   * Layered sub-bass theatrical drop + filtered brass braaam + stereo high-velocity air-cut whoosh.
   */
  public playCinematicActionStinger(intensity = 0.85): void {
    const ctx = this.ensureContext();
    const baseOut = this.sfxGain ?? this.masterGain;
    if (!ctx || !baseOut || this.muted || !this.sfxEnabled) return;
    if (!this.allowSfxVoice('cinematic_stinger', ctx, 0.28)) return;
    const now = ctx.currentTime;
    const amp = Math.max(0.4, Math.min(1.15, intensity));

    // 1. Deep action trailer sub-bass impact drop
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(142, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.42);
    subGain.gain.setValueAtTime(0.0008, now);
    subGain.gain.linearRampToValueAtTime(0.24 * amp, now + 0.012);
    subGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.46);
    sub.connect(subGain);
    subGain.connect(baseOut);
    sub.start(now);
    sub.stop(now + 0.48);

    // 2. Warm lowpass-filtered cinematic brass fifth braaam (D2 + A2)
    [73.42, 110.0].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const g = ctx.createGain();
      const dest = this.createStereoOut(ctx, baseOut, idx === 0 ? -0.22 : 0.22);
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + 0.01);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(980, now + 0.01);
      lp.frequency.exponentialRampToValueAtTime(240, now + 0.52);
      lp.Q.setValueAtTime(1.3, now + 0.01);
      g.gain.setValueAtTime(0.0008, now + 0.01);
      g.gain.linearRampToValueAtTime(0.085 * amp, now + 0.045);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.56);
      osc.connect(lp);
      lp.connect(g);
      g.connect(dest);
      osc.start(now + 0.01);
      osc.stop(now + 0.58);
    });

    // 3. Stereo high-velocity metallic air-cut whoosh
    const whoosh = ctx.createBufferSource();
    whoosh.buffer = this.getSfxNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(620, now);
    bp.frequency.exponentialRampToValueAtTime(3400, now + 0.18);
    bp.frequency.exponentialRampToValueAtTime(740, now + 0.38);
    bp.Q.setValueAtTime(1.6, now);
    const wGain = ctx.createGain();
    wGain.gain.setValueAtTime(0.0008, now);
    wGain.gain.linearRampToValueAtTime(0.14 * amp, now + 0.06);
    wGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.4);
    whoosh.connect(bp);
    bp.connect(wGain);
    wGain.connect(baseOut);
    whoosh.start(now);
    whoosh.stop(now + 0.42);
  }

  /**
   * Escalating Action-Cinema Stunt Combo Accent SFX (Near Miss / Obstacle Jump / Parkour Vault streaks).
   * Climbs cleanly along a heroic D-major pentatonic scale with cinematic sub-punch & brass stab.
   */
  public playStuntComboCinematic(comboCount = 1): void {
    const ctx = this.ensureContext();
    const baseOut = this.sfxGain ?? this.masterGain;
    if (!ctx || !baseOut || this.muted || !this.sfxEnabled) return;
    if (!this.allowSfxVoice('stunt_combo', ctx, 0.14)) return;
    const now = ctx.currentTime;
    const step = Math.max(0, Math.min(9, Math.floor(comboCount) - 1));
    // Heroic D-major pentatonic climb (D5 -> E5 -> F#5 -> A5 -> B5 -> D6 -> E6 -> F#6 -> A6 -> B6)
    const scale = [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66, 1318.51, 1479.98, 1760.0, 1975.53];
    const leadFreq = scale[step];
    const isMilestone = comboCount >= 3;

    // 1. Tight cinematic sub-punch
    const punch = ctx.createOscillator();
    const pGain = ctx.createGain();
    punch.type = 'sine';
    punch.frequency.setValueAtTime(132 + step * 6, now);
    punch.frequency.exponentialRampToValueAtTime(46, now + 0.14);
    pGain.gain.setValueAtTime(0.0008, now);
    pGain.gain.linearRampToValueAtTime(isMilestone ? 0.18 : 0.13, now + 0.008);
    pGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);
    punch.connect(pGain);
    pGain.connect(baseOut);
    punch.start(now);
    punch.stop(now + 0.175);

    // 2. Heroic filtered synth/brass combo stab + octave sheen
    const stab = ctx.createOscillator();
    const harm = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const sGain = ctx.createGain();
    const dest = this.createStereoOut(ctx, baseOut, (step % 2 === 0 ? -1 : 1) * 0.24);
    stab.type = 'triangle';
    harm.type = 'sine';
    stab.frequency.setValueAtTime(leadFreq, now + 0.01);
    harm.frequency.setValueAtTime(leadFreq * (isMilestone ? 1.5 : 0.5), now + 0.01);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(3600, now + 0.01);
    lp.frequency.exponentialRampToValueAtTime(1400, now + 0.24);
    sGain.gain.setValueAtTime(0.0008, now + 0.01);
    sGain.gain.linearRampToValueAtTime(isMilestone ? 0.145 : 0.11, now + 0.02);
    sGain.gain.exponentialRampToValueAtTime(0.0008, now + (isMilestone ? 0.28 : 0.2));
    stab.connect(lp);
    harm.connect(lp);
    lp.connect(sGain);
    sGain.connect(dest);
    stab.start(now + 0.01);
    harm.start(now + 0.01);
    stab.stop(now + 0.3);
    harm.stop(now + 0.3);

    // 3. Extra air-shimmer swoosh on 3+ combo streak milestones
    if (isMilestone) {
      const air = ctx.createBufferSource();
      air.buffer = this.getSfxNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1600, now);
      bp.frequency.exponentialRampToValueAtTime(4200, now + 0.18);
      bp.Q.setValueAtTime(2.0, now);
      const aGain = ctx.createGain();
      aGain.gain.setValueAtTime(0.0008, now);
      aGain.gain.linearRampToValueAtTime(0.075, now + 0.03);
      aGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.2);
      air.connect(bp);
      bp.connect(aGain);
      aGain.connect(baseOut);
      air.start(now);
      air.stop(now + 0.22);
    }
  }

  /**
   * Celebratory Daily Reward claim reveal SFX — rising crystalline sparkle + warm chord bloom.
   */
  public playDailyRewardClaim(): void {
    const ctx = this.ensureContext();
    const baseOut = this.sfxGain ?? this.masterGain;
    if (!ctx || !baseOut || this.muted || !this.sfxEnabled) return;
    if (!this.allowSfxVoice('daily_reward_claim', ctx, 0.25)) return;
    const now = ctx.currentTime;

    const sparkleNotes = [523.25, 659.25, 783.99, 1046.5, 1318.51]; // C5 E5 G5 C6 E6
    sparkleNotes.forEach((freq, idx) => {
      const t = now + idx * 0.062;
      const dur = idx === sparkleNotes.length - 1 ? 0.52 : 0.2;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0008, t);
      g.gain.linearRampToValueAtTime(idx === sparkleNotes.length - 1 ? 0.145 : 0.105, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      osc.connect(g);
      g.connect(baseOut);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    });

    // Warm celebratory bass bloom underneath final sparkle
    const bloom = ctx.createOscillator();
    const bloomGain = ctx.createGain();
    bloom.type = 'sine';
    bloom.frequency.setValueAtTime(130.81, now + 0.16); // C3
    bloomGain.gain.setValueAtTime(0.0008, now + 0.16);
    bloomGain.gain.linearRampToValueAtTime(0.13, now + 0.2);
    bloomGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.62);
    bloom.connect(bloomGain);
    bloomGain.connect(baseOut);
    bloom.start(now + 0.16);
    bloom.stop(now + 0.65);
  }
}

export const soundEngine = new SoundEngine();

export function triggerHaptic(pattern: number | number[]): void {
  try {
    const scaled = scaleVibrationPattern(pattern);
    if (!scaled || scaled.length === 0) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      const activation = (navigator as Navigator & { userActivation?: { hasBeenActive?: boolean } })
        .userActivation;
      if (activation && activation.hasBeenActive === false) return;
      navigator.vibrate(scaled.length === 1 ? scaled[0] : scaled);
    }
  } catch {
    // Ignore on unsupported browsers
  }
}
