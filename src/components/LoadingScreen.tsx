import React, { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { Building2, CloudRain, Shield, Users, Zap } from 'lucide-react';
import { computeRunnerLevel } from '../game/squadMatch';
import { sanitizePhotoUrl } from '../game/economy';
import type { PersistentSaveData } from '../game/types';
import { PlayerAvatarSvg, TitleLockupSvg } from './GameIcons';

interface LoadingScreenProps {
  save: PersistentSaveData;
  authUser: User | null;
  onComplete: () => void;
}

interface FeatureHighlight {
  id: string;
  tag: string;
  title: string;
  description: string;
  accentColor: string;
  borderClass: string;
  stageLabel: string;
  icon: React.ReactNode;
}

const FEATURE_HIGHLIGHTS: FeatureHighlight[] = [
  {
    id: 'squad',
    tag: 'LIVE MULTIPLAYER',
    title: '4v4 Real-Player Online Squads',
    description:
      'Match directly with real runners online across Team Alpha and Team Bravo. Outlast the opposing squad to claim victory rewards.',
    accentColor: '#22d3ee',
    borderClass: 'border-cyan-400/55',
    stageLabel: 'SYNCING ONLINE SQUAD ARENA...',
    icon: <Users className="w-6 h-6 text-cyan-300" />,
  },
  {
    id: 'traffic',
    tag: 'HIGH-SPEED TRAFFIC',
    title: 'BMW, Dzire Cruisers & R15 Cyber-Bikes',
    description:
      'Weave between animated street sedans, VTOL flying vehicles, and twin-exhaust racing bikes across three glowing metro lanes.',
    accentColor: '#f59e0b',
    borderClass: 'border-amber-400/55',
    stageLabel: 'WARMING TRAFFIC & R15 LANE FLEET...',
    icon: <Zap className="w-6 h-6 text-amber-300" />,
  },
  {
    id: 'city',
    tag: 'CYBER METROPOLIS',
    title: 'Animated Glass Towers & Street Glows',
    description:
      'Race past reflective skyscrapers, holographic info kiosks, neon benches, and color-matched sidewalk point lights.',
    accentColor: '#38bdf8',
    borderClass: 'border-sky-400/55',
    stageLabel: 'ILLUMINATING GLASS TOWERS & KIOSKS...',
    icon: <Building2 className="w-6 h-6 text-sky-300" />,
  },
  {
    id: 'weather',
    tag: 'GEAR & ATMOSPHERE',
    title: 'Dynamic Sky Cycles & Hoverboard Shields',
    description:
      'Adapt through Day, Evening, and Night under Rain, Storm, Snow, or Fog while deploying Hoverboard Shields on impact.',
    accentColor: '#34d399',
    borderClass: 'border-emerald-400/55',
    stageLabel: 'CALIBRATING WEATHER & HOVERBOARD WAKE...',
    icon: <CloudRain className="w-6 h-6 text-emerald-300" />,
  },
];

const LOAD_DURATION_MS = 2200;

export function LoadingScreen({ save, authUser, onComplete }: LoadingScreenProps) {
  const [progress, setProgress] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [exiting, setExiting] = useState(false);
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const runnerLevel = computeRunnerLevel(
    save.magnetLevel,
    save.multiplierLevel,
    save.hoverboardLevel,
    save.bestDistance,
  );
  const googlePhotoUrl = sanitizePhotoUrl(save.photoUrl || authUser?.photoURL);
  const displayAvatarPhoto = save.avatarSource === 'google' ? googlePhotoUrl : '';

  const finishLoading = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setExiting(true);
    window.setTimeout(() => {
      onCompleteRef.current();
    }, 260);
  };

  useEffect(() => {
    completedRef.current = false;
    const startMs = performance.now();
    let rafId = 0;

    const step = (now: number) => {
      const elapsed = now - startMs;
      const ratio = Math.min(1, elapsed / LOAD_DURATION_MS);
      // Smooth easeOutCubic curve for crisp visual feedback
      const eased = 1 - Math.pow(1 - ratio, 2.2);
      const pct = Math.min(100, Math.round(eased * 100));
      setProgress(pct);

      const featureStep = Math.min(
        FEATURE_HIGHLIGHTS.length - 1,
        Math.floor(ratio * FEATURE_HIGHLIGHTS.length),
      );
      setActiveIndex((prev) => (ratio < 0.99 ? featureStep : prev));

      if (ratio >= 1) {
        window.setTimeout(() => finishLoading(), 220);
        return;
      }
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const activeFeature = FEATURE_HIGHLIGHTS[activeIndex];

  return (
    <div
      data-testid="loading-screen"
      className={`fixed inset-0 z-40 overflow-y-auto bg-[#060914] flex flex-col justify-between px-4 py-4 sm:px-8 sm:py-6 transition-opacity duration-300 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Subtle Neon Street Perspective Backdrop */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 34%, rgba(34, 211, 238, 0.16) 0%, rgba(245, 158, 11, 0.08) 34%, #060914 72%, #04060d 100%)',
        }}
      />

      {/* Top Row: Compact Runner Badge & Mode */}
      <header className="relative z-10 w-full max-w-4xl mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-[#0a1224]/92 border border-cyan-400/45 shadow-lg min-w-0">
          <PlayerAvatarSvg
            className="w-9 h-9 shrink-0"
            avatarStyle={save.avatarStyle}
            photoUrl={displayAvatarPhoto}
          />
          <div className="min-w-0 leading-tight">
            <div className="text-xs sm:text-sm font-black uppercase tracking-wider text-white truncate">
              {save.playerName}
            </div>
            <div className="text-[10px] sm:text-xs font-bold uppercase text-cyan-300 tabular-nums">
              LVL {runnerLevel} · {authUser ? 'GOOGLE SYNCED' : 'GUEST RUNNER'}
            </div>
          </div>
        </div>

        <button
          type="button"
          data-testid="loading-skip-btn"
          onClick={finishLoading}
          className="px-3.5 py-2 rounded-lg bg-[#0d172e]/90 hover:bg-[#142344] border border-slate-500/45 hover:border-cyan-300 text-[11px] font-black uppercase tracking-wider text-slate-200 cursor-pointer shrink-0 transition-colors"
        >
          Skip
        </button>
      </header>

      {/* Center Section: Game Emblem + Interactive Game-Features Showcase */}
      <section className="relative z-10 w-full max-w-3xl mx-auto my-auto py-4 flex flex-col items-center gap-4 sm:gap-5">
        <TitleLockupSvg />

        {/* Active Spotlight Card */}
        <div
          className={`w-full rounded-2xl bg-[#091124]/95 border-2 ${activeFeature.borderClass} p-4 sm:p-6 shadow-[0_14px_40px_rgba(0,0,0,0.75)] flex flex-col gap-3 transition-colors duration-300`}
        >
          <div className="flex items-start gap-3.5">
            <div
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-[#0d1934] border border-slate-600/50 flex items-center justify-center shrink-0"
              style={{ boxShadow: `0 0 18px ${activeFeature.accentColor}33` }}
            >
              {activeFeature.icon}
            </div>

            <div className="flex-1 min-w-0">
              <span
                className="text-[10px] sm:text-xs font-black uppercase tracking-[0.2em]"
                style={{ color: activeFeature.accentColor }}
              >
                {activeFeature.tag}
              </span>
              <h2 className="text-base sm:text-2xl font-black uppercase tracking-wide text-white leading-tight mt-0.5">
                {activeFeature.title}
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mt-1.5">
                {activeFeature.description}
              </p>
            </div>
          </div>

          {/* Interactive Feature Pills */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-800/80">
            {FEATURE_HIGHLIGHTS.map((item, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`px-2.5 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#0f1f3d] border-cyan-400/75 text-white'
                      : 'bg-[#070d1c] border-slate-800 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 text-[9px] font-black uppercase tracking-wider">
                    <span style={{ color: selected ? item.accentColor : undefined }}>
                      0{idx + 1}
                    </span>
                    <Shield className="w-3 h-3 opacity-70" />
                  </div>
                  <div className="text-[10px] sm:text-[11px] font-bold uppercase truncate mt-0.5">
                    {item.tag}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bottom: Animated Arena Preparation Progress Bar */}
      <footer className="relative z-10 w-full max-w-2xl mx-auto flex flex-col gap-2 pb-1">
        <div className="flex items-center justify-between text-[11px] sm:text-xs font-black uppercase tracking-wider">
          <span className="text-cyan-300 truncate pr-2">{activeFeature.stageLabel}</span>
          <span
            data-testid="loading-progress-pct"
            className="text-amber-300 tabular-nums shrink-0"
          >
            {progress}%
          </span>
        </div>

        <div className="w-full h-3 rounded-full bg-[#091224] border border-cyan-400/35 p-0.5 overflow-hidden shadow-[0_0_18px_rgba(34,211,238,0.22)]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-sky-300 to-amber-300 transition-[width] duration-75"
            style={{ width: `${progress}%` }}
          />
        </div>

        <p className="text-center text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
          RUNNER GROUND MOBILE · CYBER DOWNTOWN ARENA
        </p>
      </footer>
    </div>
  );
}
