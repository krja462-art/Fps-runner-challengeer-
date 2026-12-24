import type { GraphicsQuality } from './types';

export interface ComposerDecisionInput {
  hasComposer: boolean;
  isPlaying: boolean;
  isSoftwareGl: boolean;
  isMobileOrCapacitor?: boolean;
  quality: GraphicsQuality;
  motionBlurStrength: number;
  degraded: boolean;
}

/**
 * Resolve crisp Full HD yet GPU-friendly DPR caps so mobile & Retina GPUs stay razor-sharp without 4K fill-rate stalls.
 * - Software WebGL: 1.0
 * - Mobile / Capacitor Android APK: Low 0.9, Medium 1.0, High 1.25 (locked 60 FPS on budget Android GPUs first)
 * - Desktop GPU: Low 1.15, Medium 1.5, High 2.0 (true Retina HD clarity)
 */
export function resolveOptimalDpr(
  quality: GraphicsQuality,
  devicePixelRatio: number,
  isSoftwareGl: boolean,
  isMobileOrCapacitor = false,
): number {
  if (isSoftwareGl) return 1;
  const safeDeviceDpr = Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1;
  const maxDpr = isMobileOrCapacitor
    ? quality === 'low'
      ? 0.9
      : quality === 'medium'
        ? 1.0
        : 1.25
    : quality === 'low'
      ? 1.15
      : quality === 'medium'
        ? 1.5
        : 2.0;
  return Math.min(safeDeviceDpr, maxDpr);
}

/**
 * Decide whether the offscreen post-processing EffectComposer should run this frame.
 * Bypassing the extra render-target pass on Mobile/Capacitor APK, Low/Medium, or under thermal/FPS
 * pressure eliminates stutter while keeping native ACES Filmic lighting crisp.
 */
export function shouldRunComposerPass(input: ComposerDecisionInput): boolean {
  if (!input.hasComposer || !input.isPlaying || input.isSoftwareGl || input.isMobileOrCapacitor) {
    return false;
  }
  if (input.quality !== 'high') return false;
  if (input.degraded) return false;
  return input.motionBlurStrength >= 0.012;
}

export interface BloomComposerDecisionInput {
  hasComposer: boolean;
  isSoftwareGl: boolean;
  isMobileOrCapacitor?: boolean;
  quality: GraphicsQuality;
  degraded: boolean;
  bloomDisabledForSession?: boolean;
  deathChromaticActive?: boolean;
}

/**
 * Decide whether the quarter-resolution UnrealBloomPass EffectComposer should run this frame.
 * - NEVER runs on Mobile/Android APK, Software WebGL, Low/Medium quality, degraded GPUs, or after
 *   a session lag latch (`bloomDisabledForSession`) — keeping gameplay locked at silky 60 FPS with
 *   zero ON/OFF bloom oscillation.
 */
export function shouldRunBloomComposer(input: BloomComposerDecisionInput): boolean {
  if (
    !input.hasComposer ||
    input.isSoftwareGl ||
    input.isMobileOrCapacitor ||
    input.degraded ||
    input.bloomDisabledForSession
  ) {
    return false;
  }
  return input.quality === 'high';
}

/**
 * Half-rate shadow map refresh halves directional shadow pass draw calls while keeping
 * moving shadows visually fluid at 60 FPS; at extreme high speed (> 118 km/h) refreshes
 * every 3rd frame to eliminate GPU shadow-pass stutter.
 */
export function shouldUpdateShadowMapThisFrame(
  frameIndex: number,
  shadowsEnabled: boolean,
  isSoftwareGl: boolean,
  highSpeed = false,
  isMobileOrCapacitor = false,
): boolean {
  if (!shadowsEnabled || isSoftwareGl) return false;
  const cadence = isMobileOrCapacitor ? 4 : highSpeed ? 3 : 2;
  return frameIndex % cadence === 0;
}

export interface PerformanceGovernorSnapshot {
  avgFrameMs: number;
  degraded: boolean;
  weatherParticleScale: number;
  lcdUpdateIntervalSec: number;
}

/**
 * Rolling-window adaptive frame-time governor with hysteresis.
 * Smoothly detects sustained frame drops (> 22.5ms avg) to disable heavy post-processing
 * and trim weather particle load, then restores full fidelity when frame times recover (< 16.8ms).
 */
export class AdaptivePerformanceGovernor {
  private readonly samples: number[] = [];
  private readonly maxSamples: number;
  private cursor = 0;
  private sampleSum = 0;
  private degraded = false;

  constructor(windowSize = 24) {
    this.maxSamples = Math.max(8, windowSize);
  }

  public recordFrameMs(rawFrameMs: number): PerformanceGovernorSnapshot {
    if (!Number.isFinite(rawFrameMs) || rawFrameMs <= 0) {
      return this.getSnapshot();
    }
    // Clamp extreme tab-switch spikes so a single backgrounded frame does not poison the window
    const clampedMs = Math.min(rawFrameMs, 80);

    if (this.samples.length < this.maxSamples) {
      this.samples.push(clampedMs);
      this.sampleSum += clampedMs;
    } else {
      this.sampleSum -= this.samples[this.cursor];
      this.samples[this.cursor] = clampedMs;
      this.sampleSum += clampedMs;
      this.cursor = (this.cursor + 1) % this.maxSamples;
    }

    if (this.samples.length >= Math.min(12, this.maxSamples)) {
      const avg = this.sampleSum / this.samples.length;
      if (!this.degraded && avg > 18.8) {
        this.degraded = true;
      } else if (this.degraded && avg < 15.6) {
        this.degraded = false;
      }
    }

    return this.getSnapshot();
  }

  public getSnapshot(): PerformanceGovernorSnapshot {
    const avgFrameMs =
      this.samples.length > 0 ? this.sampleSum / this.samples.length : 16.67;
    return {
      avgFrameMs,
      degraded: this.degraded,
      weatherParticleScale: this.degraded ? 0.55 : 1.0,
      lcdUpdateIntervalSec: this.degraded ? 2.4 : 1.2,
    };
  }

  public reset(): void {
    this.samples.length = 0;
    this.cursor = 0;
    this.sampleSum = 0;
    this.degraded = false;
  }
}
