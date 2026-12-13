import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Award, ChevronRight, X } from 'lucide-react';
import { soundEngine, triggerHaptic } from '../game/audio';
import type { AchievementRarity, RunnerAchievement } from '../game/economy';
import { AchievementBadgeSvg } from './AchievementBadgeSvg';

const SEEN_ACHIEVEMENTS_KEY = 'rgm_seen_achievements_v1';

const RARITY_THEMES: Record<
  AchievementRarity,
  {
    label: string;
    border: string;
    accentText: string;
    titleGradient: string;
    ctaGradient: string;
    ringBorder: string;
    rayPrimary: string;
    raySecondary: string;
    spotlight: string;
    glow: string;
  }
> = {
  bronze: {
    label: 'Bronze Medal',
    border: 'border-amber-500/70',
    accentText: 'text-amber-300',
    titleGradient: 'from-white via-amber-100 to-orange-300',
    ctaGradient: 'from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950',
    ringBorder: 'border-amber-400/80',
    rayPrimary: 'rgba(251, 146, 60, 0.44)',
    raySecondary: 'rgba(253, 186, 116, 0.28)',
    spotlight: 'radial-gradient(circle at 50% 34%, rgba(245,158,11,0.34), rgba(4,9,21,0.96) 66%)',
    glow: 'shadow-[0_0_64px_rgba(245,158,11,0.36)]',
  },
  silver: {
    label: 'Silver Medal',
    border: 'border-sky-300/75',
    accentText: 'text-sky-200',
    titleGradient: 'from-white via-sky-100 to-cyan-200',
    ctaGradient: 'from-sky-300 to-cyan-400 hover:from-sky-200 hover:to-cyan-300 text-slate-950',
    ringBorder: 'border-sky-300/80',
    rayPrimary: 'rgba(125, 211, 252, 0.42)',
    raySecondary: 'rgba(226, 232, 240, 0.26)',
    spotlight: 'radial-gradient(circle at 50% 34%, rgba(56,189,248,0.32), rgba(4,9,21,0.96) 66%)',
    glow: 'shadow-[0_0_64px_rgba(56,189,248,0.38)]',
  },
  gold: {
    label: 'Gold Medal',
    border: 'border-amber-300/85',
    accentText: 'text-amber-200',
    titleGradient: 'from-white via-yellow-100 to-amber-300',
    ctaGradient: 'from-amber-300 via-yellow-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-slate-950',
    ringBorder: 'border-amber-300/85',
    rayPrimary: 'rgba(250, 204, 21, 0.48)',
    raySecondary: 'rgba(34, 211, 238, 0.28)',
    spotlight: 'radial-gradient(circle at 50% 34%, rgba(250,204,21,0.36), rgba(4,9,21,0.96) 66%)',
    glow: 'shadow-[0_0_72px_rgba(250,204,21,0.44)]',
  },
  platinum: {
    label: 'Platinum Medal',
    border: 'border-cyan-300/85',
    accentText: 'text-cyan-200',
    titleGradient: 'from-white via-cyan-100 to-sky-300',
    ctaGradient: 'from-cyan-300 via-sky-300 to-cyan-400 hover:from-cyan-200 hover:to-sky-300 text-slate-950',
    ringBorder: 'border-cyan-300/85',
    rayPrimary: 'rgba(34, 211, 238, 0.5)',
    raySecondary: 'rgba(224, 242, 254, 0.34)',
    spotlight: 'radial-gradient(circle at 50% 34%, rgba(34,211,238,0.36), rgba(4,9,21,0.96) 66%)',
    glow: 'shadow-[0_0_76px_rgba(34,211,238,0.48)]',
  },
  mythic: {
    label: 'Mythic Medal',
    border: 'border-fuchsia-300/85',
    accentText: 'text-fuchsia-200',
    titleGradient: 'from-white via-fuchsia-100 to-emerald-300',
    ctaGradient: 'from-fuchsia-400 via-purple-400 to-cyan-300 hover:from-fuchsia-300 hover:to-cyan-200 text-slate-950',
    ringBorder: 'border-fuchsia-300/85',
    rayPrimary: 'rgba(217, 70, 239, 0.52)',
    raySecondary: 'rgba(52, 211, 153, 0.36)',
    spotlight: 'radial-gradient(circle at 50% 34%, rgba(192,38,211,0.38), rgba(4,9,21,0.96) 66%)',
    glow: 'shadow-[0_0_82px_rgba(192,38,211,0.52)]',
  },
};

function readSeenAchievementIds(): Set<string> | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(SEEN_ACHIEVEMENTS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return new Set(parsed.filter((v): v is string => typeof v === 'string'));
  } catch {
    return null;
  }
}

function writeSeenAchievementIds(ids: Iterable<string>): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(SEEN_ACHIEVEMENTS_KEY, JSON.stringify(Array.from(ids)));
  } catch {
    // Ignore restricted WebView storage errors
  }
}

interface LobbyAchievementUnlockOverlayProps {
  achievements: readonly RunnerAchievement[];
  paused?: boolean;
  onInspectAchievements: () => void;
}

/**
 * Full-Screen Celebratory Lobby Achievement Unlock Takeover.
 * Renders over the entire Lobby when new runner achievements are earned,
 * featuring rotating rarity spotlight rays, dual shockwave crest rings,
 * hero medal presentation, and high-impact studio action sound effects.
 */
export function LobbyAchievementUnlockOverlay({
  achievements,
  paused = false,
  onInspectAchievements,
}: LobbyAchievementUnlockOverlayProps) {
  const [queue, setQueue] = useState<RunnerAchievement[]>([]);
  const seenRef = useRef<Set<string> | null>(null);
  const lastSoundIdRef = useRef<string | null>(null);

  useEffect(() => {
    const unlockedNow = achievements.filter((a) => a.unlocked);

    if (seenRef.current === null) {
      const stored = readSeenAchievementIds();
      if (stored !== null) {
        seenRef.current = stored;
      } else {
        const initialSeen = new Set<string>(unlockedNow.map((a) => a.id));
        seenRef.current = initialSeen;
        writeSeenAchievementIds(initialSeen);
        return;
      }
    }

    const newlyUnlocked = unlockedNow.filter((a) => !seenRef.current!.has(a.id));
    if (newlyUnlocked.length === 0) return;

    for (const item of newlyUnlocked) {
      seenRef.current.add(item.id);
    }
    writeSeenAchievementIds(seenRef.current);

    setQueue((prev) => {
      const existingIds = new Set(prev.map((p) => p.id));
      const toAdd = newlyUnlocked.filter((n) => !existingIds.has(n.id));
      return toAdd.length > 0 ? [...prev, ...toAdd] : prev;
    });
  }, [achievements]);

  // Support programmatic verification via CustomEvent without adding debug UI
  useEffect(() => {
    const onPreview = () => {
      const sample = achievements.find((a) => a.unlocked) ?? achievements[0];
      if (!sample) return;
      setQueue((prev) => [
        ...prev,
        { ...sample, unlocked: true, id: `${sample.id}_preview_${Date.now()}` },
      ]);
    };
    window.addEventListener('rgm:achievement-preview', onPreview);
    return () => window.removeEventListener('rgm:achievement-preview', onPreview);
  }, [achievements]);

  const active = paused ? null : (queue[0] ?? null);
  const activeId = active?.id ?? null;
  const activeRarity = active?.rarity ?? 'gold';

  useEffect(() => {
    if (!activeId) return;
    if (lastSoundIdRef.current === activeId) return;
    lastSoundIdRef.current = activeId;
    soundEngine.unlock();
    soundEngine.playAchievementUnlock(activeRarity);
    triggerHaptic([28, 36, 62]);
  }, [activeId, activeRarity]);

  const handleAdvance = useCallback(() => {
    setQueue((prev) => prev.slice(1));
  }, []);

  useEffect(() => {
    if (!active) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleAdvance();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [active, handleAdvance]);

  if (!active) return null;

  const theme = RARITY_THEMES[active.rarity];
  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const totalCount = achievements.length;
  const remainingCount = queue.length - 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Achievement Unlocked: ${active.title}`}
      data-testid="lobby-achievement-unlock-overlay"
      className="ach-backdrop-fade fixed inset-0 z-[60] w-screen h-[100dvh] flex flex-col items-center justify-center px-5 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(2.25rem,env(safe-area-inset-bottom))] overflow-hidden"
      style={{ background: theme.spotlight }}
    >
      {/* Top-right touch-safe close control */}
      <button
        type="button"
        aria-label="Close Achievement Celebration"
        data-testid="lobby-achievement-close-btn"
        onClick={handleAdvance}
        className="absolute top-[max(1.1rem,env(safe-area-inset-top))] right-4 sm:right-6 z-20 w-11 h-11 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-white/20 flex items-center justify-center text-slate-200 hover:text-white cursor-pointer transition-colors"
      >
        <X className="w-5 h-5" />
      </button>

      {/* Ambient full-screen rotating spotlight rays */}
      <div
        aria-hidden="true"
        className="daily-claim-rays pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[150vmax] h-[150vmax] opacity-35"
        style={{
          background: `conic-gradient(from 0deg, ${theme.rayPrimary}, transparent 16%, ${theme.raySecondary}, transparent 34%, ${theme.rayPrimary}, transparent 52%, ${theme.raySecondary}, transparent 72%, ${theme.rayPrimary}, transparent 90%)`,
        }}
      />

      {/* Full-screen upper-center heroic celebration stage */}
      <div
        key={active.id}
        className="ach-fullscreen-pop relative z-10 w-full max-w-lg flex flex-col items-center text-center"
      >
        {/* Clean unboxed top kicker */}
        <div className={`flex items-center justify-center gap-2 text-xs sm:text-sm font-black uppercase tracking-[0.26em] ${theme.accentText}`}>
          <Award className="w-4 h-4 shrink-0" />
          <span>Achievement Unlocked</span>
        </div>

        {/* Hero Medal Crest with dual shockwave pulse rings */}
        <div className="relative mt-6 mb-6 flex items-center justify-center">
          <div
            aria-hidden="true"
            className={`ach-ring-expand pointer-events-none absolute w-36 h-36 sm:w-44 sm:h-44 rounded-full border-2 ${theme.ringBorder}`}
          />
          <div
            aria-hidden="true"
            className={`ach-ring-expand-delayed pointer-events-none absolute w-36 h-36 sm:w-44 sm:h-44 rounded-full border ${theme.ringBorder}`}
          />
          <div
            className={`relative rounded-full p-3 bg-slate-950/70 border ${theme.border} ${theme.glow}`}
          >
            <AchievementBadgeSvg
              id={active.id}
              rarity={active.rarity}
              icon={active.icon}
              unlocked
              className="w-28 h-28 sm:w-36 sm:h-36"
            />
          </div>
          {/* Kinetic floating corner sparks */}
          <span
            aria-hidden="true"
            className="levelup-spark-float pointer-events-none absolute -top-2 -right-3 w-2.5 h-2.5 rotate-45 bg-white/90"
          />
          <span
            aria-hidden="true"
            className="levelup-spark-float-delayed pointer-events-none absolute -bottom-1 -left-4 w-2 h-2 rotate-45 bg-amber-200/90"
          />
        </div>

        {/* Unboxed metallic title & clean metadata separators */}
        <div className="text-xs font-bold tracking-[0.18em] uppercase text-slate-300">
          <span>{theme.label}</span>
          <span aria-hidden="true" className="mx-2 text-slate-500">·</span>
          <span>{active.category}</span>
          <span aria-hidden="true" className="mx-2 text-slate-500">·</span>
          <span className="tabular-nums">{active.code}</span>
        </div>

        <h2
          className={`mt-2.5 text-3xl sm:text-4xl font-black italic uppercase tracking-wide leading-tight bg-gradient-to-b ${theme.titleGradient} bg-clip-text text-transparent drop-shadow-[0_4px_20px_rgba(0,0,0,0.85)] text-balance`}
        >
          {active.title}
        </h2>

        <p className="mt-3 max-w-md text-sm sm:text-base font-medium text-slate-200 leading-relaxed">
          {active.subtitle}
        </p>

        {/* Clean career medal tally */}
        <div className="mt-5 w-full max-w-xs flex flex-col items-center gap-2">
          <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className={`h-full rounded-full bg-gradient-to-r ${theme.ctaGradient}`}
              style={{ width: `${Math.max(8, Math.round((unlockedCount / Math.max(1, totalCount)) * 100))}%` }}
            />
          </div>
          <span className="text-xs font-bold text-slate-300 tabular-nums">
            {unlockedCount} of {totalCount} Career Medals Unlocked
          </span>
        </div>

        {/* High-contrast action buttons */}
        <div className="mt-7 w-full max-w-sm flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            data-testid="lobby-achievement-continue-btn"
            onClick={handleAdvance}
            className={`relative overflow-hidden w-full sm:flex-1 py-3 px-6 rounded-xl bg-gradient-to-b ${theme.ctaGradient} font-black text-sm uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition-transform active:scale-[0.98] shadow-[0_12px_32px_rgba(0,0,0,0.5)] whitespace-nowrap`}
          >
            <span
              aria-hidden="true"
              className="levelup-sheen-sweep pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent"
            />
            <span>{remainingCount > 0 ? `Next Medal (${remainingCount})` : 'Continue'}</span>
            <ChevronRight className="w-4 h-4 shrink-0" />
          </button>

          <button
            type="button"
            data-testid="lobby-achievement-inspect-btn"
            onClick={() => {
              setQueue([]);
              onInspectAchievements();
            }}
            className="w-full sm:w-auto py-3 px-5 rounded-xl bg-white/10 hover:bg-white/18 border border-white/25 text-white font-extrabold text-sm uppercase tracking-wider cursor-pointer transition-colors whitespace-nowrap"
          >
            View Medals
          </button>
        </div>
      </div>
    </div>
  );
}
