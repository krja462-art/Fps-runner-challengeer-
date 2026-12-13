import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronRight, ChevronsUp, X } from 'lucide-react';
import { soundEngine } from '../game/audio';
import { triggerLevelUpHaptic } from '../game/haptics';
import { resolveDifficultyForLevel } from '../game/economy';
import type { HapticIntensity } from '../game/types';

const SEEN_RUNNER_LEVEL_KEY = 'rgm_seen_runner_level_v1';

function readSeenRunnerLevel(): number | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(SEEN_RUNNER_LEVEL_KEY);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed >= 1 ? Math.floor(parsed) : null;
  } catch {
    return null;
  }
}

function writeSeenRunnerLevel(level: number): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(SEEN_RUNNER_LEVEL_KEY, String(Math.max(1, Math.floor(level))));
  } catch {
    // Ignore restricted WebView storage errors
  }
}

interface LevelUpCelebrationState {
  fromLevel: number;
  toLevel: number;
  tierIndex: number;
  difficultyLabel: string;
  difficultyTagline: string;
  totalDistanceKm: number;
}

interface LobbyLevelUpOverlayProps {
  runnerLevel: number;
  totalDistanceKm: number;
  hapticsEnabled?: boolean;
  hapticIntensity?: HapticIntensity;
  onActiveChange?: (active: boolean) => void;
}

/**
 * Full-Screen Professional Lobby Career Level-Up Celebration Takeover.
 * Fires whenever the runner ascends to a higher Career Level upon entering or updating the Lobby,
 * featuring an animated hexagonal level crest, dual kinetic shockwave rings, difficulty tier callout,
 * and heroic multi-layer Web Audio fanfare.
 */
export function LobbyLevelUpOverlay({
  runnerLevel,
  totalDistanceKm,
  hapticsEnabled = true,
  hapticIntensity = 'medium',
  onActiveChange,
}: LobbyLevelUpOverlayProps) {
  const [celebration, setCelebration] = useState<LevelUpCelebrationState | null>(null);
  const seenLevelRef = useRef<number | null>(null);

  useEffect(() => {
    const safeLevel = Math.max(1, Math.floor(runnerLevel || 1));
    if (seenLevelRef.current === null) {
      const stored = readSeenRunnerLevel();
      if (stored !== null) {
        seenLevelRef.current = stored;
      } else {
        seenLevelRef.current = safeLevel;
        writeSeenRunnerLevel(safeLevel);
        return;
      }
    }

    if (safeLevel > seenLevelRef.current) {
      const fromLevel = seenLevelRef.current;
      seenLevelRef.current = safeLevel;
      writeSeenRunnerLevel(safeLevel);
      const diffCfg = resolveDifficultyForLevel(safeLevel);
      setCelebration({
        fromLevel,
        toLevel: safeLevel,
        tierIndex: Math.min(6, Math.max(2, safeLevel)),
        difficultyLabel: diffCfg.label,
        difficultyTagline: diffCfg.tagline,
        totalDistanceKm,
      });
    }
  }, [runnerLevel, totalDistanceKm]);

  // Programmatic preview trigger for QA without adding any visible debug controls
  useEffect(() => {
    const onPreview = () => {
      const nextLv = Math.max(2, runnerLevel + 1);
      const diffCfg = resolveDifficultyForLevel(nextLv);
      setCelebration({
        fromLevel: Math.max(1, nextLv - 1),
        toLevel: nextLv,
        tierIndex: Math.min(6, Math.max(2, nextLv)),
        difficultyLabel: diffCfg.label,
        difficultyTagline: diffCfg.tagline,
        totalDistanceKm,
      });
    };
    window.addEventListener('rgm:lobby-levelup-preview', onPreview);
    return () => window.removeEventListener('rgm:lobby-levelup-preview', onPreview);
  }, [runnerLevel, totalDistanceKm]);

  useEffect(() => {
    onActiveChange?.(Boolean(celebration));
  }, [celebration, onActiveChange]);

  useEffect(() => {
    if (!celebration) return;
    soundEngine.unlock();
    soundEngine.playLevelUpFanfare(celebration.tierIndex);
    if (hapticsEnabled && hapticIntensity !== 'off') {
      triggerLevelUpHaptic(
        {
          kind: 'level',
          tierIndex: celebration.tierIndex,
          accentTheme: 'gold',
        },
        { enabled: hapticsEnabled, intensity: hapticIntensity },
      );
    }
  }, [celebration, hapticsEnabled, hapticIntensity]);

  const handleClose = useCallback(() => {
    setCelebration(null);
  }, []);

  useEffect(() => {
    if (!celebration) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [celebration, handleClose]);

  if (!celebration) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Level Up! Reached Level ${celebration.toLevel}`}
      data-testid="lobby-levelup-overlay"
      className="ach-backdrop-fade fixed inset-0 z-[62] w-screen h-[100dvh] flex flex-col items-center justify-center px-5 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(2.25rem,env(safe-area-inset-bottom))] overflow-hidden"
      style={{
        background:
          'radial-gradient(circle at 50% 34%, rgba(250,204,21,0.34), rgba(6,182,212,0.14) 36%, rgba(4,9,21,0.96) 70%)',
      }}
    >
      {/* Top-right touch-safe close button */}
      <button
        type="button"
        aria-label="Close Level Up Celebration"
        data-testid="lobby-levelup-close-btn"
        onClick={handleClose}
        className="absolute top-[max(1.1rem,env(safe-area-inset-top))] right-4 sm:right-6 z-20 w-11 h-11 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-white/20 flex items-center justify-center text-slate-200 hover:text-white cursor-pointer transition-colors"
      >
        <X className="w-5 h-5" />
      </button>

      {/* Rotating golden-cyan energy rays */}
      <div
        aria-hidden="true"
        className="daily-claim-rays pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[150vmax] h-[150vmax] opacity-35"
        style={{
          background:
            'conic-gradient(from 0deg, rgba(250,204,21,0.48), transparent 16%, rgba(34,211,238,0.34), transparent 34%, rgba(250,204,21,0.48), transparent 52%, rgba(34,211,238,0.34), transparent 72%, rgba(250,204,21,0.48), transparent 90%)',
        }}
      />

      {/* Center heroic promotion stage */}
      <div className="ach-fullscreen-pop relative z-10 w-full max-w-lg flex flex-col items-center text-center">
        <div className="flex items-center justify-center gap-2 text-xs sm:text-sm font-black uppercase tracking-[0.28em] text-amber-300">
          <ChevronsUp className="w-4 h-4 shrink-0" />
          <span>Runner Level Up</span>
        </div>

        {/* Hexagonal Level Crest Emblem with dual expanding shockwave rings */}
        <div className="relative mt-6 mb-6 flex items-center justify-center">
          <div
            aria-hidden="true"
            className="ach-ring-expand pointer-events-none absolute w-40 h-40 sm:w-48 sm:h-48 rounded-full border-2 border-amber-300/85"
          />
          <div
            aria-hidden="true"
            className="ach-ring-expand-delayed pointer-events-none absolute w-40 h-40 sm:w-48 sm:h-48 rounded-full border border-cyan-300/75"
          />

          <div className="relative w-36 h-36 sm:w-44 sm:h-44 flex items-center justify-center drop-shadow-[0_0_40px_rgba(250,204,21,0.52)]">
            <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
              <defs>
                <linearGradient id="lvlCrestRim" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#fef9c3" />
                  <stop offset="50%" stopColor="#facc15" />
                  <stop offset="100%" stopColor="#22d3ee" />
                </linearGradient>
                <linearGradient id="lvlCrestCore" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1e293b" />
                  <stop offset="100%" stopColor="#050b18" />
                </linearGradient>
              </defs>
              <polygon
                points="60,5 108,32 108,88 60,115 12,88 12,32"
                fill="url(#lvlCrestCore)"
                stroke="url(#lvlCrestRim)"
                strokeWidth="4.5"
                strokeLinejoin="round"
              />
              <polygon
                points="60,15 99,37 99,83 60,105 21,83 21,37"
                fill="none"
                stroke="#fde047"
                strokeOpacity="0.45"
                strokeWidth="1.5"
              />
              <polyline
                points="44,36 60,24 76,36"
                fill="none"
                stroke="#fde047"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center pt-3">
              <span className="text-[11px] font-black uppercase tracking-[0.24em] text-amber-300">
                LEVEL
              </span>
              <span className="text-4xl sm:text-5xl font-black italic tracking-tight text-white tabular-nums leading-none drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)]">
                {celebration.toLevel}
              </span>
            </div>
          </div>

          <span
            aria-hidden="true"
            className="levelup-chevron-rise pointer-events-none absolute -left-5 top-6 text-amber-300 text-sm font-black"
          >
            ▲
          </span>
          <span
            aria-hidden="true"
            className="levelup-chevron-rise pointer-events-none absolute -right-5 bottom-6 text-cyan-300 text-sm font-black"
            style={{ animationDelay: '0.45s' }}
          >
            ▲
          </span>
        </div>

        {/* Clean promotion comparison & career metrics */}
        <div className="flex items-center justify-center gap-2.5 text-sm sm:text-base font-extrabold tabular-nums text-slate-200">
          <span className="text-slate-400">LVL {celebration.fromLevel}</span>
          <span aria-hidden="true" className="text-amber-300">→</span>
          <span className="text-amber-200">LVL {celebration.toLevel}</span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="text-cyan-200">{celebration.difficultyLabel} Pace</span>
        </div>

        <h2 className="mt-2.5 text-3xl sm:text-4xl font-black italic uppercase tracking-wide leading-tight bg-gradient-to-b from-white via-yellow-100 to-amber-300 bg-clip-text text-transparent drop-shadow-[0_4px_20px_rgba(0,0,0,0.85)] text-balance">
          Level {celebration.toLevel} Achieved
        </h2>

        <p className="mt-2.5 max-w-md text-sm sm:text-base font-medium text-slate-200 leading-relaxed">
          {celebration.difficultyTagline} · {celebration.totalDistanceKm.toLocaleString()} km logged across your career runs.
        </p>

        {/* High-contrast Continue action */}
        <div className="mt-7 w-full max-w-xs">
          <button
            type="button"
            data-testid="lobby-levelup-continue-btn"
            onClick={handleClose}
            className="relative overflow-hidden w-full py-3.5 px-6 rounded-xl bg-gradient-to-b from-amber-300 via-yellow-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-slate-950 font-black text-sm uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition-transform active:scale-[0.98] shadow-[0_12px_36px_rgba(250,204,21,0.42)] whitespace-nowrap"
          >
            <span
              aria-hidden="true"
              className="levelup-sheen-sweep pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/45 to-transparent"
            />
            <span>Continue to Lobby</span>
            <ChevronRight className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </div>
    </div>
  );
}
