import type { LevelUpNotificationEvent } from './runnerRanks';

export interface VibrateNavigatorLike {
  vibrate?: (pattern: number | number[]) => boolean;
}

export type LevelUpHapticTarget = Pick<
  LevelUpNotificationEvent,
  'kind' | 'tierIndex' | 'accentTheme'
>;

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

export function getLevelUpVibrationPattern(notification: LevelUpHapticTarget): number[] {
  if (notification.kind === 'level') {
    return [...LEVEL_UP_HAPTIC_PATTERNS.careerLevel];
  }

  const tier = Math.max(1, Math.floor(notification.tierIndex || 2));
  if (tier >= 5 || notification.accentTheme === 'gold') {
    return [...LEVEL_UP_HAPTIC_PATTERNS.tier5Gold];
  }
  if (tier === 4 || notification.accentTheme === 'violet') {
    return [...LEVEL_UP_HAPTIC_PATTERNS.tier4Violet];
  }
  if (tier === 3 || notification.accentTheme === 'amber') {
    return [...LEVEL_UP_HAPTIC_PATTERNS.tier3Amber];
  }
  return [...LEVEL_UP_HAPTIC_PATTERNS.tier2Cyan];
}

export function triggerLevelUpHaptic(
  notification: LevelUpHapticTarget,
  options?: {
    enabled?: boolean;
    nav?: VibrateNavigatorLike | null;
  },
): number[] | null {
  if (options?.enabled === false) {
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

  const pattern = getLevelUpVibrationPattern(notification);
  try {
    targetNav.vibrate(pattern);
    return pattern;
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
