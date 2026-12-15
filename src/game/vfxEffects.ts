export type CoinBurstTier = 'standard' | 'combo' | 'overdrive';

export interface CoinBurstVisualParams {
  showGoldBurst: boolean;
  triggerScreenPulse: boolean;
  pulseScale: number;
  burstTier: CoinBurstTier;
  goldGlowOpacity: number;
}

/**
 * Pure calculator for GameHUD gold-tinted coin collection burst & high-speed combo screen-scale pulse.
 */
export function computeCoinBurstIntensity(
  comboCount: number,
  speedKmh: number,
  multiplied: boolean,
): CoinBurstVisualParams {
  const safeCombo = Math.max(0, Math.floor(comboCount));
  const safeSpeed = Math.max(0, speedKmh);
  const isHighSpeed = safeSpeed >= 92;
  const isCombo = safeCombo >= 2 || multiplied;
  const triggerScreenPulse = isCombo || (safeCombo >= 1 && isHighSpeed);

  let burstTier: CoinBurstTier = 'standard';
  if (multiplied || safeCombo >= 6 || (safeCombo >= 3 && safeSpeed >= 120)) {
    burstTier = 'overdrive';
  } else if (safeCombo >= 2 || isHighSpeed) {
    burstTier = 'combo';
  }

  const pulseScale = !triggerScreenPulse
    ? 1.0
    : burstTier === 'overdrive'
      ? 1.022
      : 1.014;

  const goldGlowOpacity =
    burstTier === 'overdrive' ? 0.44 : burstTier === 'combo' ? 0.30 : 0.18;

  return {
    showGoldBurst: true,
    triggerScreenPulse,
    pulseScale,
    burstTier,
    goldGlowOpacity,
  };
}

export interface DeathChromaticShakeParams {
  aberrationStrength: number;
  offsetX: number;
  offsetY: number;
  ringScale: number;
  ringOpacity: number;
}

/**
 * Pure calculator for RunnerEngine screen-space chromatic aberration shake and additive shockwave blast.
 */
export function computeDeathChromaticShake(
  remainingSec: number,
  durationSec: number,
  timeSec: number,
): DeathChromaticShakeParams {
  if (remainingSec <= 0 || durationSec <= 0) {
    return {
      aberrationStrength: 0,
      offsetX: 0,
      offsetY: 0,
      ringScale: 0.001,
      ringOpacity: 0,
    };
  }

  const progress = Math.max(0, Math.min(1, 1 - remainingSec / durationSec));
  const decay = Math.max(0, Math.min(1, remainingSec / durationSec));
  const energy = decay * decay;

  // High-frequency decaying chromatic RGB split shake
  const aberrationStrength = Number((0.028 * energy + 0.005 * decay).toFixed(5));
  const jitterX = Math.sin(timeSec * 82.0) * 0.018 * energy;
  const jitterY = Math.cos(timeSec * 67.0 + 0.8) * 0.008 * energy;

  // Expanding additive shockwave ring (0.35 -> 6.8 units)
  const easeOut = 1 - Math.pow(1 - progress, 3);
  const ringScale = 0.35 + easeOut * 6.45;
  const ringOpacity = Math.max(0, (1 - progress) * 0.92);

  return {
    aberrationStrength,
    offsetX: Number(jitterX.toFixed(5)),
    offsetY: Number(jitterY.toFixed(5)),
    ringScale: Number(ringScale.toFixed(4)),
    ringOpacity: Number(ringOpacity.toFixed(4)),
  };
}

export interface CyberBloomParams {
  strength: number;
  radius: number;
  threshold: number;
}

/**
 * Pure calculator for UnrealBloomPass cyber-glow tuning across skybox themes, time-of-day,
 * hoverboard turbo boost, and graphics quality — intensifies neon lights & emissives without washing out daylight skies.
 */
export function computeCyberBloomParams(
  skyThemeId: 'morning_fog' | 'azure_daylight' | 'sunset_neon' | 'cyber_midnight',
  activeTimeOfDay: 'day' | 'evening' | 'night',
  hoverboardActive: boolean,
  graphicsQuality: 'low' | 'medium' | 'high' = 'high',
): CyberBloomParams {
  // Strict HDR emissive-only thresholds (> 1.12 linear) prevent sky dome, sun, clouds,
  // road speculars, and daytime buildings from blooming into camera-blocking glare.
  let strength = 0.12;
  let radius = 0.20;
  let threshold = 1.48;

  if (skyThemeId === 'cyber_midnight' || activeTimeOfDay === 'night') {
    strength = 0.24;
    radius = 0.28;
    threshold = 1.18;
  } else if (skyThemeId === 'sunset_neon' || activeTimeOfDay === 'evening') {
    strength = 0.18;
    radius = 0.24;
    threshold = 1.32;
  } else if (skyThemeId === 'morning_fog') {
    strength = 0.14;
    radius = 0.22;
    threshold = 1.42;
  }

  if (hoverboardActive) {
    strength += 0.05;
    radius = Math.min(0.36, radius + 0.03);
    threshold = Math.max(1.12, threshold - 0.04);
  }

  const qualityScale = graphicsQuality === 'high' ? 1.0 : graphicsQuality === 'medium' ? 0.82 : 0.65;

  return {
    strength: Number((strength * qualityScale).toFixed(3)),
    radius: Number(radius.toFixed(3)),
    threshold: Number(threshold.toFixed(3)),
  };
}

