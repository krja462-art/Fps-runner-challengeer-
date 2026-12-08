import React, { useEffect } from 'react';
import { cancelHaptic, getLevelUpVibrationPattern, triggerLevelUpHaptic } from '../game/haptics';
import type { LevelUpAccentTheme, LevelUpNotificationEvent } from '../game/runnerRanks';
import type { HapticIntensity } from '../game/types';

interface LevelUpBannerOverlayProps {
  notification: LevelUpNotificationEvent | null;
  hapticsEnabled?: boolean;
  hapticIntensity?: HapticIntensity;
}

const THEME_STYLES: Record<
  LevelUpAccentTheme,
  {
    border: string;
    glow: string;
    kicker: string;
    titleGradient: string;
    crestStroke: string;
    crestFill: string;
    barGradient: string;
    ringColor: string;
    auraRadial: string;
    chevronColor: string;
  }
> = {
  cyan: {
    border: 'border-cyan-300/80',
    glow: 'shadow-[0_14px_38px_rgba(0,0,0,0.72),0_0_28px_rgba(34,211,238,0.36),inset_0_1px_0_rgba(186,230,253,0.48)]',
    kicker: 'text-cyan-300',
    titleGradient: 'from-white via-cyan-100 to-cyan-300',
    crestStroke: '#67e8f9',
    crestFill: 'rgba(6, 182, 212, 0.24)',
    barGradient: 'from-cyan-400 via-sky-200 to-cyan-400',
    ringColor: 'border-cyan-300/75',
    auraRadial: 'radial-gradient(ellipse 68% 95% at 50% 0%, rgba(34, 211, 238, 0.28) 0%, rgba(14, 165, 233, 0.08) 46%, transparent 78%)',
    chevronColor: 'text-cyan-300/85',
  },
  amber: {
    border: 'border-amber-300/85',
    glow: 'shadow-[0_14px_38px_rgba(0,0,0,0.72),0_0_28px_rgba(245,158,11,0.38),inset_0_1px_0_rgba(253,230,138,0.5)]',
    kicker: 'text-amber-300',
    titleGradient: 'from-white via-amber-100 to-amber-300',
    crestStroke: '#fcd34d',
    crestFill: 'rgba(245, 158, 11, 0.24)',
    barGradient: 'from-amber-400 via-yellow-200 to-orange-400',
    ringColor: 'border-amber-300/80',
    auraRadial: 'radial-gradient(ellipse 68% 95% at 50% 0%, rgba(251, 191, 36, 0.28) 0%, rgba(245, 158, 11, 0.09) 46%, transparent 78%)',
    chevronColor: 'text-amber-300/85',
  },
  violet: {
    border: 'border-fuchsia-300/80',
    glow: 'shadow-[0_14px_38px_rgba(0,0,0,0.72),0_0_30px_rgba(217,70,239,0.38),inset_0_1px_0_rgba(245,208,254,0.48)]',
    kicker: 'text-fuchsia-300',
    titleGradient: 'from-white via-fuchsia-100 to-violet-300',
    crestStroke: '#f0abfc',
    crestFill: 'rgba(192, 38, 211, 0.24)',
    barGradient: 'from-fuchsia-400 via-pink-200 to-violet-400',
    ringColor: 'border-fuchsia-300/75',
    auraRadial: 'radial-gradient(ellipse 68% 95% at 50% 0%, rgba(217, 70, 239, 0.28) 0%, rgba(168, 85, 247, 0.09) 46%, transparent 78%)',
    chevronColor: 'text-fuchsia-300/85',
  },
  gold: {
    border: 'border-yellow-300/90',
    glow: 'shadow-[0_14px_42px_rgba(0,0,0,0.78),0_0_36px_rgba(250,204,21,0.45),inset_0_1px_0_rgba(254,249,195,0.58)]',
    kicker: 'text-yellow-300',
    titleGradient: 'from-white via-yellow-100 to-amber-300',
    crestStroke: '#fde047',
    crestFill: 'rgba(234, 179, 8, 0.26)',
    barGradient: 'from-yellow-300 via-white to-amber-400',
    ringColor: 'border-yellow-300/85',
    auraRadial: 'radial-gradient(ellipse 72% 95% at 50% 0%, rgba(250, 204, 21, 0.32) 0%, rgba(245, 158, 11, 0.11) 46%, transparent 78%)',
    chevronColor: 'text-yellow-300/90',
  },
};

function RankCrestEmblem({
  tierIndex,
  stroke,
  fill,
  ringColor,
}: {
  tierIndex: number;
  stroke: string;
  fill: string;
  ringColor: string;
}) {
  const chevrons = Math.max(1, Math.min(3, tierIndex - 1));
  return (
    <div className="relative flex items-center justify-center w-11 h-11 sm:w-13 sm:h-13 shrink-0">
      <span
        aria-hidden="true"
        className={`ach-ring-expand absolute inset-0 rounded-full border-2 ${ringColor}`}
      />
      <span
        aria-hidden="true"
        className={`ach-ring-expand-delayed absolute inset-0 rounded-full border ${ringColor}`}
      />
      <span
        aria-hidden="true"
        className={`levelup-crest-ring absolute inset-0 rounded-xl border ${ringColor}`}
      />
      <svg
        viewBox="0 0 48 48"
        className="relative z-10 w-11 h-11 sm:w-12 sm:h-12 drop-shadow-[0_0_12px_rgba(255,255,255,0.36)]"
        aria-hidden="true"
      >
        <polygon
          points="24,3 42,13 42,35 24,45 6,35 6,13"
          fill={fill}
          stroke={stroke}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <polygon
          points="24,8 37,15.5 37,32.5 24,40 11,32.5 11,15.5"
          fill="rgba(4, 10, 24, 0.68)"
          stroke={stroke}
          strokeOpacity="0.45"
          strokeWidth="1"
        />
        {Array.from({ length: chevrons }).map((_, idx) => {
          const offsetY = (idx - (chevrons - 1) / 2) * 6.5;
          return (
            <polyline
              key={idx}
              points={`16,${26.5 + offsetY} 24,${19.5 + offsetY} 32,${26.5 + offsetY}`}
              fill="none"
              stroke={stroke}
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          );
        })}
      </svg>
    </div>
  );
}

export function LevelUpBannerOverlay({
  notification,
  hapticsEnabled = true,
  hapticIntensity = 'medium',
}: LevelUpBannerOverlayProps) {
  const notificationId = notification?.id ?? null;
  const notificationKind = notification?.kind ?? 'rank';
  const notificationTier = notification?.tierIndex ?? 2;
  const notificationAccent = notification?.accentTheme ?? 'cyan';

  useEffect(() => {
    if (!notificationId || !hapticsEnabled || hapticIntensity === 'off') return undefined;
    triggerLevelUpHaptic(
      {
        kind: notificationKind,
        tierIndex: notificationTier,
        accentTheme: notificationAccent,
      },
      { enabled: hapticsEnabled, intensity: hapticIntensity },
    );
    return () => {
      cancelHaptic();
    };
  }, [
    notificationId,
    notificationKind,
    notificationTier,
    notificationAccent,
    hapticsEnabled,
    hapticIntensity,
  ]);

  if (!notification) return null;

  const theme = THEME_STYLES[notification.accentTheme];
  const hapticPattern = getLevelUpVibrationPattern(notification, hapticIntensity);
  const headerKicker =
    notification.kind === 'level' ? 'Level Up · Career Milestone' : 'Level Up · New Runner Rank';

  return (
    <>
      {/* Subtle top-viewport radial celebratory aura flash — unobtrusive during live run */}
      <div
        key={`aura-${notification.id}`}
        aria-hidden="true"
        className="levelup-aura-flash pointer-events-none fixed inset-x-0 top-0 z-[29] h-52 sm:h-60"
        style={{ background: theme.auraRadial }}
      />

      <div
        key={notification.id}
        role="status"
        aria-live="polite"
        aria-atomic="true"
        data-testid="level-up-banner"
        data-rank-title={notification.newTitle}
        data-rank-kind={notification.kind}
        data-haptic-pattern={hapticPattern.join(',')}
        className="fixed inset-x-0 top-[158px] sm:top-[172px] z-30 pointer-events-none flex justify-center px-3"
      >
        <div
          className={`levelup-banner-cycle relative w-full max-w-[356px] sm:max-w-[440px] overflow-hidden rounded-2xl border ${theme.border} bg-[#060f22]/96 ${theme.glow}`}
        >
          {/* Inner metallic hairline bevel */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[3px] rounded-[13px] border border-white/10"
          />

          {/* Animated metallic light sheen sweep */}
          <span
            aria-hidden="true"
            className="levelup-sheen-sweep pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/24 to-transparent skew-x-[-22deg]"
          />

          {/* Rising kinetic chevron accents */}
          <svg
            aria-hidden="true"
            viewBox="0 0 16 12"
            className={`levelup-chevron-rise pointer-events-none absolute right-14 bottom-2 h-3 w-4 ${theme.chevronColor}`}
          >
            <polyline
              points="2,9 8,3 14,9"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <svg
            aria-hidden="true"
            viewBox="0 0 16 12"
            className={`levelup-chevron-rise pointer-events-none absolute right-6 bottom-3 h-2.5 w-3.5 ${theme.chevronColor}`}
            style={{ animationDelay: '0.18s' }}
          >
            <polyline
              points="2,9 8,3 14,9"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          {/* Subtle kinetic spark accents */}
          <span
            aria-hidden="true"
            className="levelup-spark-float pointer-events-none absolute right-5 top-2.5 h-1.5 w-1.5 rotate-45 bg-white/85"
          />
          <span
            aria-hidden="true"
            className="levelup-spark-float-delayed pointer-events-none absolute left-16 bottom-3 h-1 w-1 rotate-45 bg-cyan-200/85"
          />

          <div className="relative flex items-center gap-3 sm:gap-4 px-4 py-3 sm:px-5 sm:py-3.5">
            <RankCrestEmblem
              tierIndex={notification.tierIndex}
              stroke={theme.crestStroke}
              fill={theme.crestFill}
              ringColor={theme.ringColor}
            />

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p
                  className={`text-[11px] sm:text-xs font-extrabold tracking-[0.14em] uppercase ${theme.kicker}`}
                >
                  {headerKicker}
                </p>
                <span className="text-[11px] sm:text-xs font-black tracking-wider text-white/95 tabular-nums shrink-0">
                  {notification.badgeCode}
                </span>
              </div>

              <h2
                className={`mt-0.5 text-xl sm:text-2xl font-black italic tracking-wide uppercase leading-tight bg-gradient-to-b ${theme.titleGradient} bg-clip-text text-transparent drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] truncate`}
              >
                {notification.newTitle}
              </h2>

              <div className="mt-1 flex items-center gap-1.5 text-[11px] sm:text-xs text-slate-200/90 font-semibold truncate">
                <span className="text-slate-400 truncate">{notification.previousLabel}</span>
                <span aria-hidden="true" className={theme.kicker}>
                  →
                </span>
                <span className="text-white truncate">{notification.newTitle}</span>
                <span aria-hidden="true" className="text-slate-500">
                  ·
                </span>
                <span className="text-slate-300 tabular-nums shrink-0">
                  {notification.milestoneDistance.toLocaleString()}m
                </span>
              </div>
            </div>
          </div>

          {/* Bottom animated duration progress beam */}
          <div className="h-[3px] w-full bg-white/10 overflow-hidden">
            <div
              className={`levelup-progress-beam h-full w-full origin-left bg-gradient-to-r ${theme.barGradient}`}
            />
          </div>
        </div>
      </div>
    </>
  );
}
