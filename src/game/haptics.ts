import type { LevelUpNotificationEvent } from './runnerRanks';
import type { HapticIntensity } from './types';

export interface VibrateNavigatorLike {
  vibrate?: (pattern: number | number[]) => boolean;
}

export type LevelUpHapticTarget = Pick<
  LevelUpNotificationEvent,
  'kind' | 'tierIndex' | 'accentTheme'
>;

export const HAPTIC_INTENSITY_MULTIPLIERS: Record<HapticIntensity, number> = {
  off: 0,
  low: 0.55,
  medium: 1.0,
  high: 1.45,
};

let globalHapticIntensity: HapticIntensity = 'medium';

export function setGlobalHapticIntensity(intensity: HapticIntensity): void {
  globalHapticIntensity = intensity;
}

export function getGlobalHapticIntensity(): HapticIntensity {
  return globalHapticIntensity;
}

/**
 * Scales a vibration duration or [vibrate, pause, ...] pattern by the user's selected
 * Haptic Feedback Intensity ('off' | 'low' | 'medium' | 'high').
 * Vibration ON-pulses scale by intensity while pause gaps remain crisp and rhythmic.
 * Returns null when intensity is 'off'.
 */
export function scaleVibrationPattern(
  pattern: number | readonly number[],
  intensity: HapticIntensity = globalHapticIntensity,
): number[] | null {
  const mult = HAPTIC_INTENSITY_MULTIPLIERS[intensity] ?? 1.0;
  if (mult <= 0) return null;

  const raw = typeof pattern === 'number' ? [pattern] : [...pattern];
  if (raw.length === 0) return null;

  return raw.map((ms, idx) => {
    const safe = Math.max(0, ms);
    if (safe === 0) return 0;
    // Even indices are vibration ON durations; odd indices are silent pause gaps
    if (idx % 2 === 0) {
      return Math.max(6, Math.round(safe * mult));
    }
    return Math.max(12, Math.round(safe));
  });
}

/**
 * Distinct tactile vibration patterns (in ms: [vibrate, pause, vibrate, ...])
 * scaled by runner rank tier and career level milestones so each tier feels
 * physically unmistakable on Android/mobile haptic actuators.
 */
export const LEVEL_UP_HAPTIC_PATTERNS = {
  tier2Cyan: [28, 36, 52] as readonly number[],
  tier3Amber: [32, 34, 48, 34, 72] as readonly number[],
  tier4Violet: [38, 32, 54, 32, 68, 36, 95] as readonly number[],
  tier5Gold: [45, 30, 60, 30, 75, 35, 110, 40, 145] as readonly number[],
  careerLevel: [40, 32, 55, 32, 95, 38, 125] as readonly number[],
} as const;

export function getLevelUpVibrationPattern(
  notification: LevelUpHapticTarget,
  intensity: HapticIntensity = 'medium',
): number[] {
  let base: readonly number[];
  if (notification.kind === 'level') {
    base = LEVEL_UP_HAPTIC_PATTERNS.careerLevel;
  } else {
    const tier = Math.max(1, Math.floor(notification.tierIndex || 2));
    if (tier >= 5 || notification.accentTheme === 'gold') {
      base = LEVEL_UP_HAPTIC_PATTERNS.tier5Gold;
    } else if (tier === 4 || notification.accentTheme === 'violet') {
      base = LEVEL_UP_HAPTIC_PATTERNS.tier4Violet;
    } else if (tier === 3 || notification.accentTheme === 'amber') {
      base = LEVEL_UP_HAPTIC_PATTERNS.tier3Amber;
    } else {
      base = LEVEL_UP_HAPTIC_PATTERNS.tier2Cyan;
    }
  }
  return scaleVibrationPattern(base, intensity) ?? [];
}

export function triggerLevelUpHaptic(
  notification: LevelUpHapticTarget,
  options?: {
    enabled?: boolean;
    intensity?: HapticIntensity;
    nav?: VibrateNavigatorLike | null;
  },
): number[] | null {
  const effectiveIntensity = options?.intensity ?? globalHapticIntensity;
  if (options?.enabled === false || effectiveIntensity === 'off') {
    return null;
  }

  const targetNav: VibrateNavigatorLike | undefined =
    options && 'nav' in options
      ? options.nav ?? undefined
      : typeof navigator !== 'undefined'
        ? (navigator as VibrateNavigatorLike)
        : undefined;

  if (!targetNav || typeof targetNav.vibrate !== 'function') {
    return null;
  }

  const pattern = getLevelUpVibrationPattern(notification, effectiveIntensity);
  if (pattern.length === 0) return null;
  try {
    targetNav.vibrate(pattern);
    return pattern;
  } catch {
    return null;
  }
}

export function triggerPreviewHaptic(
  intensity: HapticIntensity,
  nav?: VibrateNavigatorLike | null,
): number[] | null {
  if (intensity === 'off') return null;
  const scaled = scaleVibrationPattern([22, 26, 36], intensity);
  if (!scaled || scaled.length === 0) return null;
  const targetNav: VibrateNavigatorLike | undefined =
    nav !== undefined
      ? nav ?? undefined
      : typeof navigator !== 'undefined'
        ? (navigator as VibrateNavigatorLike)
        : undefined;
  if (!targetNav || typeof targetNav.vibrate !== 'function') return null;
  try {
    targetNav.vibrate(scaled);
    return scaled;
  } catch {
    return null;
  }
}

export function cancelHaptic(nav?: VibrateNavigatorLike | null): void {
  const targetNav: VibrateNavigatorLike | undefined =
    nav !== undefined
      ? nav ?? undefined
      : typeof navigator !== 'undefined'
        ? (navigator as VibrateNavigatorLike)
        : undefined;

  if (!targetNav || typeof targetNav.vibrate !== 'function') {
    return;
  }
  try {
    targetNav.vibrate(0);
  } catch {
    // Ignore unsupported or restricted vibration cancellation
  }
}

