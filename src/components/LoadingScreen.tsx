import React, { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { computeRunnerLevel } from '../game/squadMatch';
import { sanitizePhotoUrl } from '../game/economy';
import type { PersistentSaveData } from '../game/types';
import { PlayerAvatarSvg, TitleLockupSvg } from './GameIcons';

interface LoadingScreenProps {
  save: PersistentSaveData;
  authUser: User | null;
  mode?: 'startup' | 'return-lobby';
  onComplete: () => void;
}

interface LoadingStage {
  statusText: string;
  tipText: string;
}

const STARTUP_LOADING_STAGES: LoadingStage[] = [
  {
    statusText: 'PREPARING THE CYBER DOWNTOWN ARENA...',
    tipText: 'USE JUMP & DOUBLE-TAP TO EVADE BARRIERS AND ACTIVATE HOVERBOARD SHIELD!',
  },
  {
    statusText: 'SYNCING 1V1 LIVE ONLINE DUEL ARENA...',
    tipText: 'OUTRUN YOUR RIVAL IN 1V1 HEAD-TO-HEAD DUELS TO CLAIM THE VICTORY BONUS!',
  },
  {
    statusText: 'LOADING BMW, DZIRE & R15 TRAFFIC FLEET...',
    tipText: 'SWIPE LEFT OR RIGHT EARLY TO WEAVE BETWEEN ONCOMING CARS AND CYBER-BIKES!',
  },
  {
    statusText: 'ILLUMINATING GLASS TOWERS & STREET KIOSKS...',
    tipText: 'COLLECT MAGNETS AND 2X MULTIPLIERS TO PUSH YOUR DAILY LEADERBOARD DISTANCE!',
  },
];

const RETURN_LOBBY_STAGES: LoadingStage[] = [
  {
    statusText: 'RETURNING TO HERO LOBBY...',
    tipText: 'VISIT THE SHOP TO EQUIP 20 PRO AVATARS & CUSTOM FRAMES FOR YOUR FULL-SCREEN LOBBY!',
  },
  {
    statusText: 'SYNCING RUNNER COINS, RANK & BADGES...',
    tipText: 'DOUBLE-TAP OR PRESS SPACE DURING RUNS TO ACTIVATE YOUR SHIELD HOVERBOARD!',
  },
  {
    statusText: 'PREPARING AVATAR SHOWCASE...',
    tipText: 'CHALLENGE FRIENDS TO LIVE 1V1 DUELS ANYTIME FROM THE LOBBY CHAT!',
  },
];

const STARTUP_LOAD_DURATION_MS = 2200;
const RETURN_LOBBY_DURATION_MS = 1150;

export function LoadingScreen({
  save,
  authUser,
  mode = 'startup',
  onComplete,
}: LoadingScreenProps) {
  const [progress, setProgress] = useState(0);
  const [stageIndex, setStageIndex] = useState(0);
  const [exiting, setExiting] = useState(false);
  const [artFailed, setArtFailed] = useState(false);
  const completedRef = useRef(false);
  const finishTimerRef = useRef<number>(0);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const stages = mode === 'return-lobby' ? RETURN_LOBBY_STAGES : STARTUP_LOADING_STAGES;
  const durationMs = mode === 'return-lobby' ? RETURN_LOBBY_DURATION_MS : STARTUP_LOAD_DURATION_MS;

  const runnerLevel = computeRunnerLevel(save.totalDistance);
  const googlePhotoUrl = sanitizePhotoUrl(save.photoUrl || authUser?.photoURL);
  const displayAvatarPhoto = save.avatarSource === 'google' ? googlePhotoUrl : '';

  const finishLoading = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setExiting(true);
    finishTimerRef.current = window.setTimeout(() => {
      onCompleteRef.current();
    }, 260);
  };

  useEffect(() => {
    completedRef.current = false;
    setExiting(false);
    setProgress(0);
    setStageIndex(0);
    const startMs = performance.now();
    let rafId = 0;
    let endTimerId = 0;

    const step = (now: number) => {
      const elapsed = Math.max(0, now - startMs);
      const ratio = Math.max(0, Math.min(1, elapsed / durationMs));
      const eased = 1 - Math.pow(1 - ratio, 2.1);
      const pct = Math.max(0, Math.min(100, Math.round(eased * 100)));
      setProgress(pct);

      const nextStage = Math.max(
        0,
        Math.min(stages.length - 1, Math.floor(ratio * stages.length)),
      );
      setStageIndex(nextStage);

      if (ratio >= 1) {
        endTimerId = window.setTimeout(() => finishLoading(), 180);
        return;
      }
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(endTimerId);
      window.clearTimeout(finishTimerRef.current);
    };
  }, [durationMs, stages.length]);

  const safeStageIndex = Math.max(0, Math.min(stages.length - 1, stageIndex));
  const activeStage = stages[safeStageIndex] ?? stages[0];

  return (
    <div
      data-testid="loading-screen"
      data-loading-mode={mode}
      className={`fixed inset-0 z-40 overflow-hidden bg-[#050812] flex flex-col justify-between transition-opacity duration-300 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Full-Height Split Red/Cyan RGM Loading Artwork Backdrop (Baked Text & Watermark Masked Cleanly) */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none flex items-center justify-center overflow-hidden"
        style={{
          background:
            'radial-gradient(circle at 38% 48%, rgba(239, 68, 68, 0.14) 0%, rgba(15, 23, 42, 0.25) 45%, #050812 85%), radial-gradient(circle at 64% 48%, rgba(34, 211, 238, 0.16) 0%, rgba(5, 8, 18, 0.92) 72%)',
        }}
      >
        {!artFailed ? (
          <div
            style={{
              width: 'min(100vw, calc(100vh * 1536 / 2752))',
              aspectRatio: '1536 / 2752',
            }}
            className="relative max-w-full max-h-full flex items-center justify-center sm:[mask-image:linear-gradient(to_right,transparent_0%,black_10%,black_90%,transparent_100%)] sm:[-webkit-mask-image:linear-gradient(to_right,transparent_0%,black_10%,black_90%,transparent_100%)]"
          >
            <img
              src="/assets/clean/loading_backdrop.jpg"
              alt="RGM Runner Ground Mobile Loading"
              referrerPolicy="no-referrer"
              onError={() => setArtFailed(true)}
              style={{
                maskImage:
                  'linear-gradient(to bottom, black 0%, black 66%, transparent 74%, transparent 100%)',
                WebkitMaskImage:
                  'linear-gradient(to bottom, black 0%, black 66%, transparent 74%, transparent 100%)',
              }}
              className="w-full h-full object-cover select-none pointer-events-none"
            />
            {/* Seamless bottom cover over baked static progress text, bar & corner watermark */}
            <div
              className="absolute inset-x-0 bottom-0 h-[31%] pointer-events-none"
              style={{
                background:
                  'linear-gradient(to top, #050812 0%, #050812 72%, rgba(5,8,18,0.88) 88%, transparent 100%)',
              }}
            />
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center px-6">
            <TitleLockupSvg />
          </div>
        )}
      </div>

      {/* Top Overlay: Compact Runner Profile Chip */}
      <header className="relative z-10 w-full max-w-5xl mx-auto px-3 pt-3 sm:px-6 sm:pt-5 flex items-center justify-start gap-3">
        <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#080e1f]/88 border border-cyan-400/40 shadow-lg min-w-0">
          <PlayerAvatarSvg
            className="w-9 h-9 shrink-0"
            avatarStyle={save.avatarStyle}
            avatarId={save.equippedAvatarId}
            frameId={save.equippedAvatarFrameId}
            photoUrl={displayAvatarPhoto}
          />
          <div className="min-w-0 leading-tight">
            <div className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-white truncate">
              {save.playerName}
            </div>
            <div className="text-[9px] sm:text-[10px] font-bold uppercase text-cyan-300 tabular-nums">
              LVL {runnerLevel} · {authUser ? 'ONLINE SYNCED' : 'GUEST RUNNER'}
            </div>
          </div>
        </div>
      </header>

      {/* Center Window Reserved for RGM Logo & Split Red/Cyan Runners */}
      <div className="flex-1 min-h-[160px]" aria-hidden="true" />

      {/* Bottom Live Loading Bar Overlay Matching Reference Layout (Zero Watermark) */}
      <footer className="relative z-10 w-full max-w-[540px] mx-auto px-4 pb-4 sm:pb-6 flex flex-col gap-2">
        <div className="flex items-end justify-between gap-3">
          <p className="text-[11px] sm:text-xs font-extrabold uppercase tracking-wide text-slate-100 leading-tight drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
            {activeStage.statusText} ({progress}%)
          </p>

          <div className="flex flex-col items-end shrink-0 leading-none">
            <span
              data-testid="loading-progress-pct"
              className="text-lg sm:text-2xl font-black text-cyan-300 tabular-nums drop-shadow-[0_0_10px_rgba(34,211,238,0.55)]"
            >
              {progress}%
            </span>
            <span className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-amber-400 mt-0.5">
              LOADING...
            </span>
          </div>
        </div>

        {/* Gold-Trimmed Glowing Cyan Progress Bar */}
        <div className="w-full h-4 sm:h-[18px] rounded-full bg-[#070d1b]/95 border-2 border-amber-400/85 p-[2px] shadow-[0_0_18px_rgba(245,158,11,0.28)] overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-sky-300 to-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.8)]"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Gameplay Pro Tip */}
        <p className="text-center text-[10px] sm:text-[11px] font-bold uppercase tracking-wide text-slate-200 leading-snug pt-0.5">
          <span className="text-amber-400 font-black">TIP: </span>
          {activeStage.tipText}
        </p>

        {/* Clean Version & Studio Footer (Zero Watermark) */}
        <p className="text-center text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500 pt-1">
          v1.0.4 · © 2026 RGM STUDIO. ALL RIGHTS RESERVED.
        </p>
      </footer>
    </div>
  );
}
