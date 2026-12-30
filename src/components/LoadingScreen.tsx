import React, { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { computeRunnerLevel } from '../game/squadMatch';
import { sanitizePhotoUrl } from '../game/economy';
import type { TexturePreloadProgress } from '../game/textureManager';
import type { PersistentSaveData } from '../game/types';
import { PlayerAvatarSvg, TitleLockupSvg } from './GameIcons';

interface LoadingScreenProps {
  save: PersistentSaveData;
  authUser: User | null;
  mode?: 'startup' | 'return-lobby';
  preloadAssets?: (
    onProgress: (snapshot: TexturePreloadProgress) => void,
  ) => Promise<TexturePreloadProgress | void>;
  onComplete: () => void;
}

interface LoadingStage {
  statusText: string;
  tipText: string;
}

const STARTUP_LOADING_STAGES: LoadingStage[] = [
  {
    statusText: 'PRE-CACHING HD ENVIRONMENT TEXTURES...',
    tipText: 'USE JUMP & DOUBLE-TAP TO EVADE BARRIERS AND ACTIVATE HOVERBOARD SHIELD!',
  },
  {
    statusText: 'SYNCING 1V1 LIVE ONLINE DUEL ARENA...',
    tipText: 'OUTRUN YOUR RIVAL IN 1V1 HEAD-TO-HEAD DUELS TO CLAIM THE VICTORY BONUS!',
  },
  {
    statusText: 'LOADING SUPERCAR, SEDAN & SUPERBIKE TRAFFIC FLEET...',
    tipText: 'SWIPE OR PRESS A/D EARLY TO WEAVE BETWEEN ONCOMING CARS AND CYBER-BIKES!',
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

const STARTUP_LOAD_DURATION_MS = 1150;
const RETURN_LOBBY_DURATION_MS = 550;
const PRELOAD_FAILSAFE_MS = 45000;

export function LoadingScreen({
  save,
  authUser,
  mode = 'startup',
  preloadAssets,
  onComplete,
}: LoadingScreenProps) {
  const [progress, setProgress] = useState(0);
  const [stageIndex, setStageIndex] = useState(0);
  const [activeAssetStatus, setActiveAssetStatus] = useState<string>('');
  const [exiting, setExiting] = useState(false);
  const [artFailed, setArtFailed] = useState(false);
  const completedRef = useRef(false);
  const finishTimerRef = useRef<number>(0);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const preloadAssetsRef = useRef(preloadAssets);
  preloadAssetsRef.current = preloadAssets;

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
    }, 240);
  };

  useEffect(() => {
    completedRef.current = false;
    setExiting(false);
    setProgress(0);
    setStageIndex(0);
    setActiveAssetStatus('');
    const startMs = performance.now();
    let rafId = 0;
    let endTimerId = 0;
    let cancelled = false;

    let assetProgress = preloadAssetsRef.current ? 0 : 1;
    let assetDone = !preloadAssetsRef.current;

    const failsafeTimerId = window.setTimeout(() => {
      assetProgress = 1;
      assetDone = true;
    }, PRELOAD_FAILSAFE_MS);

    if (preloadAssetsRef.current) {
      Promise.resolve(
        preloadAssetsRef.current((snap) => {
          if (cancelled) return;
          assetProgress = Math.max(assetProgress, snap.progress);
          if (snap.ready) {
            assetDone = true;
            setActiveAssetStatus('');
          } else if (mode === 'startup' && snap.currentAssetLabel) {
            const label = snap.currentAssetLabel.toUpperCase();
            setActiveAssetStatus(
              label.includes('DOWNLOADING') ||
                label.includes('BUILDING') ||
                label.includes('PARSING') ||
                label.includes('PREPARING') ||
                label.includes('MERGING') ||
                label.includes('UPLOADING') ||
                label.includes('COMPILING')
                ? label
                : `CACHING ${label}...`,
            );
          }
        }),
      )
        .catch(() => {
          // Non-fatal fallback: never block entry if WebGL initTexture throws on exotic GPUs
        })
        .finally(() => {
          if (cancelled) return;
          assetProgress = 1;
          assetDone = true;
          setActiveAssetStatus('');
        });
    }

    const step = (now: number) => {
      if (cancelled) return;
      const elapsed = Math.max(0, now - startMs);
      const timeRatio = Math.max(0, Math.min(1, elapsed / durationMs));
      const combinedRatio = assetDone
        ? timeRatio
        : Math.min(0.94, timeRatio * 0.45 + assetProgress * 0.55);
      const eased = 1 - Math.pow(1 - combinedRatio, 2.0);
      const pct = Math.max(0, Math.min(100, Math.round(eased * 100)));
      setProgress(pct);

      const nextStage = Math.max(
        0,
        Math.min(stages.length - 1, Math.floor(combinedRatio * stages.length)),
      );
      setStageIndex(nextStage);

      if (timeRatio >= 1 && assetDone) {
        setProgress(100);
        endTimerId = window.setTimeout(() => finishLoading(), 140);
        return;
      }
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(endTimerId);
      window.clearTimeout(failsafeTimerId);
      window.clearTimeout(finishTimerRef.current);
    };
  }, [durationMs, mode, stages.length]);

  const safeStageIndex = Math.max(0, Math.min(stages.length - 1, stageIndex));
  const activeStage = stages[safeStageIndex] ?? stages[0];
  const displayStatusText = activeAssetStatus || activeStage.statusText;

  return (
    <div
      data-testid="loading-screen"
      data-loading-mode={mode}
      className={`fixed inset-0 z-40 h-dvh w-screen overflow-hidden bg-[#071126] flex flex-col justify-between transition-opacity duration-300 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Full-Bleed Edge-to-Edge Split Red/Cyan RGM Loading Artwork Backdrop (Zero Top Black Void) */}
      <div
        aria-hidden="true"
        data-testid="loading-backdrop-stage"
        className="fixed inset-0 w-full h-full pointer-events-none overflow-hidden"
        style={{
          background:
            'radial-gradient(ellipse 85% 58% at 24% 26%, rgba(239, 68, 68, 0.32) 0%, rgba(15, 23, 42, 0.25) 48%, transparent 80%), radial-gradient(ellipse 85% 58% at 78% 24%, rgba(34, 211, 238, 0.34) 0%, rgba(12, 26, 54, 0.35) 52%, transparent 82%), linear-gradient(180deg, #0b1c3a 0%, #09152c 42%, #050a18 100%)',
        }}
      >
        {!artFailed ? (
          <>
            {/* Ambient full-bleed wide fill for desktop/tablet wings so edges stay rich & luminous */}
            <img
              src="./assets/clean/loading_backdrop.jpg"
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setArtFailed(true)}
              className="hidden sm:block absolute inset-0 w-full h-full object-cover object-[50%_24%] scale-[1.24] opacity-42 saturate-125 select-none pointer-events-none"
            />

            {/* Primary Razor-Sharp Hero Plate: Full-Height & Top-Bleed Scaled to Crop Raw Corner Artifacts */}
            <div className="absolute inset-0 flex items-stretch justify-center overflow-hidden">
              <div className="relative w-full sm:w-auto sm:min-w-[540px] sm:max-w-[680px] h-full overflow-hidden sm:[mask-image:linear-gradient(to_right,transparent_0%,black_12%,black_88%,transparent_100%)] sm:[-webkit-mask-image:linear-gradient(to_right,transparent_0%,black_12%,black_88%,transparent_100%)]">
                <img
                  src="./assets/clean/loading_backdrop.jpg"
                  alt="RGM Runner Ground Mobile Loading"
                  referrerPolicy="no-referrer"
                  onError={() => setArtFailed(true)}
                  style={{
                    maskImage:
                      'linear-gradient(to bottom, black 0%, black 70%, transparent 82%, transparent 100%)',
                    WebkitMaskImage:
                      'linear-gradient(to bottom, black 0%, black 70%, transparent 82%, transparent 100%)',
                  }}
                  className="w-full h-full object-cover object-[50%_24%] scale-[1.16] -translate-y-[2.5%] select-none pointer-events-none"
                />
              </div>
            </div>

            {/* Luminous Top Cyber Horizon Atmospheric Wash (replaces dark top void & masks top-right artifact) */}
            <div
              className="absolute inset-x-0 top-0 h-32 sm:h-36 pointer-events-none"
              style={{
                background:
                  'linear-gradient(180deg, rgba(14, 34, 68, 0.82) 0%, rgba(12, 28, 58, 0.36) 54%, transparent 100%)',
              }}
            />
            <div
              className="absolute right-0 top-0 w-44 h-24 sm:w-64 sm:h-28 pointer-events-none"
              style={{
                background:
                  'radial-gradient(ellipse at 92% 8%, rgba(14, 165, 233, 0.28) 0%, rgba(11, 28, 58, 0.65) 48%, transparent 82%)',
              }}
            />

            {/* Seamless bottom cover over baked static footer region */}
            <div
              className="absolute inset-x-0 bottom-0 h-[34%] pointer-events-none"
              style={{
                background:
                  'linear-gradient(to top, #050a18 0%, #060d1f 68%, rgba(6,13,31,0.82) 86%, transparent 100%)',
              }}
            />
          </>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center px-6">
            <TitleLockupSvg />
          </div>
        )}
      </div>

      {/* Top Overlay: Compact Runner Profile Chip with Android Display Cutout Safe-Area Padding */}
      <header className="relative z-10 w-full max-w-5xl mx-auto px-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6 sm:pt-5 flex items-center justify-start gap-3">
        <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#09162f]/90 border border-cyan-400/50 shadow-lg min-w-0">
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
      <footer className="relative z-10 w-full max-w-[540px] mx-auto px-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-6 flex flex-col gap-2">
        <div className="flex items-end justify-between gap-3">
          <p className="text-[11px] sm:text-xs font-extrabold uppercase tracking-wide text-slate-100 leading-tight drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
            {displayStatusText} ({progress}%)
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
        <p className="text-center text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 pt-1">
          v1.4.0 · © 2026 RGM STUDIO
        </p>
      </footer>
    </div>
  );
}
