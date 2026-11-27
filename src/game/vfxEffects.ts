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
