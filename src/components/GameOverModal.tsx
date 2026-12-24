import React, { useEffect, useState } from 'react';
import { Check, Crown, Film, ShieldAlert, ShoppingBag, Skull, Trophy, UserPlus } from 'lucide-react';
import { showCrazyGamesRewardedAd } from '../game/crazyGamesService';
import { soundEngine } from '../game/audio';
import { AD_REWARD_COINS } from '../game/economy';
import { isFriendInList, type FriendEntry } from '../game/friends';
import {
  computeLevelProgress,
  computeMatchEndSummary,
  type MatchEndPlayerCard,
  type SquadMatchState,
} from '../game/squadMatch';
import type { PersistentSaveData, RunStats } from '../game/types';
import { CoinSvgIcon, PlayerAvatarSvg } from './GameIcons';
import { PlayerRankTag } from './PlayerRankTag';

interface GameOverModalProps {
  stats: RunStats;
  save: PersistentSaveData;
  squadMatch: SquadMatchState;
  localUid?: string;
  friends?: FriendEntry[];
  onAddFriend?: (entry: Partial<FriendEntry> & { friendName: string }) => void;
  onPlayAgain: () => void;
  onWatchAdCoins: () => void;
  onOpenShop: () => void;
  onMainMenu: () => void;
}

function RgShieldCornerSvg({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="rgResultMetal" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="50%" stopColor="#94a3b8" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
      </defs>
      <path
        d="M32 6 L54 16 L48 44 L32 58 L16 44 L10 16 Z"
        fill="#0b1328"
        stroke="url(#rgResultMetal)"
        strokeWidth="3.5"
      />
      <path
        d="M21 22 H33 C36 22 37 24 37 26.5 C37 29 35.5 30.5 33 31 L38 39 H32.5 L28 31.5 H25.5 V39 H21 Z M25.5 25.5 V28.5 H31.5 C32.5 28.5 33 27.9 33 27 C33 26.1 32.5 25.5 31.5 25.5 Z"
        fill="#e2e8f0"
      />
      <path
        d="M44 25 C41 25 39.5 27.2 39.5 30.5 C39.5 34 41 36 44 36 C45.8 36 47 35 47 33.2 H43.5 V30 H50.5 V38.5 H47.2 L46.8 36.8 C45.8 38.2 44.1 39.2 42.2 39.2 C37.8 39.2 35.2 35.6 35.2 30.6 C35.2 25.4 38.2 21.8 43.2 21.8 C46.4 21.8 49 23.3 50.2 25.8 L46.4 27.5 C45.8 26 45 25 44 25 Z"
        fill="#38bdf8"
      />
    </svg>
  );
}

function CyberWingsBackdropSvg({ isVictory }: { isVictory: boolean }) {
  const primary = isVictory ? '#facc15' : '#f43f5e';
  const secondary = isVictory ? '#38bdf8' : '#fb7185';
  return (
    <svg
      viewBox="0 0 320 120"
      className="w-64 sm:w-80 h-24 sm:h-28 pointer-events-none select-none opacity-85"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={isVictory ? 'wingWinGrad' : 'wingLoseGrad'} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={primary} stopOpacity="0.1" />
          <stop offset="40%" stopColor={primary} stopOpacity="0.85" />
          <stop offset="50%" stopColor={secondary} stopOpacity="0.95" />
          <stop offset="60%" stopColor={primary} stopOpacity="0.85" />
          <stop offset="100%" stopColor={primary} stopOpacity="0.1" />
        </linearGradient>
      </defs>
      {/* Left holographic energy wing */}
      <path
        d="M126 62 L24 20 L48 48 L14 48 L56 68 L32 82 L120 76 Z"
        fill={`url(#${isVictory ? 'wingWinGrad' : 'wingLoseGrad'})`}
      />
      {/* Right holographic energy wing */}
      <path
        d="M194 62 L296 20 L272 48 L306 48 L264 68 L288 82 L200 76 Z"
        fill={`url(#${isVictory ? 'wingWinGrad' : 'wingLoseGrad'})`}
      />
    </svg>
  );
}

function MatchPlayerSummaryCard({
  role,
  player,
  emptyLabel,
  localAvatarId,
  localFrameId,
  isAlreadyFriend,
  onAddFriend,
}: {
  role: 'winner' | 'defeated';
  player: MatchEndPlayerCard | null;
  emptyLabel: string;
  localAvatarId?: string;
  localFrameId?: string;
  isAlreadyFriend?: boolean;
  onAddFriend?: (entry: Partial<FriendEntry> & { friendName: string }) => void;
}) {
  const isWinner = role === 'winner';
  return (
    <div
      data-testid={isWinner ? 'result-winner-card' : 'result-defeated-card'}
      className={`relative rounded-xl border px-2.5 py-2 sm:px-3 sm:py-2.5 flex items-center gap-2.5 min-w-0 ${
        isWinner
          ? 'bg-gradient-to-br from-[#0e243d]/95 via-[#09182e]/95 to-[#071122]/96 border-amber-400/80 shadow-[0_0_18px_rgba(250,204,21,0.22)]'
          : 'bg-gradient-to-br from-[#29101c]/95 via-[#180d1d]/95 to-[#0c0a18]/96 border-rose-500/70 shadow-[0_0_18px_rgba(244,63,94,0.2)]'
      }`}
    >
      <span
        className={`absolute -top-2.5 left-2.5 px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider inline-flex items-center gap-1 ${
          isWinner
            ? 'bg-amber-400 text-slate-950 shadow-[0_2px_8px_rgba(250,204,21,0.5)]'
            : 'bg-rose-500 text-white shadow-[0_2px_8px_rgba(244,63,94,0.5)]'
        }`}
      >
        {isWinner ? (
          <Crown className="w-2.5 h-2.5 fill-slate-950 text-slate-950" />
        ) : (
          <Skull className="w-2.5 h-2.5 text-white" />
        )}
        <span>{isWinner ? 'WINNER' : 'DEFEATED'}</span>
      </span>

      {player ? (
        <>
          <PlayerAvatarSvg
            className={`w-11 h-11 sm:w-12 sm:h-12 rounded-lg shrink-0 ${
              (player.isLocal && localFrameId) || player.frameId
                ? ''
                : `border-2 ${isWinner ? 'border-amber-300/85' : 'border-rose-400/80'}`
            }`}
            avatarStyle={player.avatarStyle}
            avatarId={player.isLocal ? localAvatarId : player.avatarCatalogId}
            frameId={player.isLocal ? localFrameId : player.frameId}
            photoUrl={player.photoUrl}
          />
          <div className="min-w-0 flex-1 flex flex-col leading-tight pt-0.5">
            <span className="text-xs sm:text-sm font-black uppercase tracking-wide text-white truncate">
              {player.playerName}
              {player.isLocal ? ' (YOU)' : ''}
            </span>
            <span
              className={`text-xs sm:text-sm font-extrabold tabular-nums mt-0.5 ${
                isWinner ? 'text-amber-300' : 'text-rose-300'
              }`}
            >
              {player.distance.toLocaleString()} M
            </span>
            {!player.isLocal && onAddFriend && (
              <button
                type="button"
                data-testid="result-add-friend-btn"
                disabled={isAlreadyFriend}
                onClick={() =>
                  onAddFriend({
                    friendUid: player.uid,
                    friendName: player.playerName,
                    avatarId: player.avatarStyle,
                    photoUrl: player.photoUrl,
                    equippedAvatarId: player.avatarCatalogId,
                    equippedAvatarFrameId: player.frameId,
                  })
                }
                className={`mt-1 self-start inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[9px] font-black uppercase tracking-wider whitespace-nowrap transition-colors ${
                  isAlreadyFriend
                    ? 'bg-emerald-950/75 border-emerald-400/50 text-emerald-300 cursor-default'
                    : 'bg-cyan-500/20 hover:bg-cyan-400/35 border-cyan-300/70 text-cyan-200 cursor-pointer active:scale-95'
                }`}
              >
                {isAlreadyFriend ? (
                  <>
                    <Check className="w-2.5 h-2.5 shrink-0" />
                    <span>Friend</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-2.5 h-2.5 shrink-0" />
                    <span>Add Friend</span>
                  </>
                )}
              </button>
            )}
          </div>
        </>
      ) : (
        <div className="flex items-center gap-2.5 py-1 min-w-0 opacity-80">
          <div
            className={`w-11 h-11 sm:w-12 sm:h-12 rounded-lg border flex items-center justify-center shrink-0 ${
              isWinner
                ? 'bg-amber-400/10 border-amber-400/40 text-amber-300'
                : 'bg-rose-500/10 border-rose-500/40 text-rose-300'
            }`}
          >
            {isWinner ? <Trophy className="w-5 h-5" /> : <Skull className="w-5 h-5" />}
          </div>
          <div className="min-w-0 flex flex-col leading-tight pt-0.5">
            <span className="text-[11px] sm:text-xs font-black uppercase tracking-wide text-slate-200 truncate">
              {emptyLabel}
            </span>
            <span className="text-[10px] font-bold text-slate-400">— M</span>
          </div>
        </div>
      )}
    </div>
  );
}

export function GameOverModal({
  stats,
  save,
  squadMatch,
  localUid,
  friends = [],
  onAddFriend,
  onPlayAgain,
  onWatchAdCoins,
  onOpenShop,
  onMainMenu,
}: GameOverModalProps) {
  const [adActive, setAdActive] = useState(false);
  const [adSecondsLeft, setAdSecondsLeft] = useState(3);
  const [coinsAdClaimed, setCoinsAdClaimed] = useState(false);
  const [loadingAd, setLoadingAd] = useState(false);
  const [adFeedback, setAdFeedback] = useState<string | null>(null);

  const localPhotoUrl = save.avatarSource === 'google' ? save.photoUrl : '';
  const summary = computeMatchEndSummary({
    squadMatch,
    distance: stats.distance,
    coinsEarned: stats.coinsEarned,
    localPlayerName: save.playerName,
    localAvatarStyle: save.avatarStyle,
    localPhotoUrl,
    localUid,
    localAvatarCatalogId: save.equippedAvatarId,
    localFrameId: save.equippedAvatarFrameId,
  });
  const isVictory = summary.outcome === 'victory';
  const levelProgress = computeLevelProgress(save.totalDistance);

  // Play the uploaded RGM Victory Anthem on Win screens and Defeat Anthem on Defeat screens
  useEffect(() => {
    if (isVictory) {
      soundEngine.stopDefeatMusic();
      soundEngine.startWinMusic();
    } else {
      soundEngine.stopWinMusic();
      soundEngine.startDefeatMusic();
    }
    return () => {
      soundEngine.stopWinMusic();
      soundEngine.stopDefeatMusic();
    };
  }, [isVictory]);

  // Instant desktop replay hotkey (Enter / Space / R) when not watching an ad preview
  useEffect(() => {
    if (adActive) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyR') {
        e.preventDefault();
        onPlayAgain();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [adActive, onPlayAgain]);

  useEffect(() => {
    if (!adActive) return;
    if (adSecondsLeft <= 0) {
      setAdActive(false);
      setCoinsAdClaimed(true);
      setAdFeedback(`+${AD_REWARD_COINS} Bonus Coins added!`);
      onWatchAdCoins();
      return;
    }
    const timer = window.setTimeout(() => {
      setAdSecondsLeft((s) => s - 1);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [adActive, adSecondsLeft, onWatchAdCoins]);

  const startCoinsAd = async () => {
    if (coinsAdClaimed || adActive || loadingAd) return;
    setAdFeedback(null);
    setLoadingAd(true);
    try {
      const outcome = await showCrazyGamesRewardedAd();
      if (outcome.status === 'rewarded') {
        setCoinsAdClaimed(true);
        setAdFeedback(`+${AD_REWARD_COINS} Bonus Coins added!`);
        onWatchAdCoins();
        return;
      }
      if (outcome.status === 'error' || outcome.status === 'skipped') {
        setAdFeedback(
          outcome.errorCode === 'adblock'
            ? 'Ad blocked — disable ad blocker to claim +100 Bonus Coins.'
            : 'Ad unavailable right now — please try again in a moment.',
        );
        return;
      }
      // Fallback preview only when running outside CrazyGames (standalone/local dev)
      setAdSecondsLeft(3);
      setAdActive(true);
    } catch {
      setAdFeedback('Ad unavailable right now — please try again in a moment.');
    } finally {
      setLoadingAd(false);
    }
  };

  return (
    <section
      data-testid="match-result-screen"
      data-outcome={summary.outcome}
      className="fixed inset-0 z-40 flex flex-col items-center justify-between bg-[#050a16] overflow-y-auto overflow-x-hidden pb-[max(2.75rem,env(safe-area-inset-bottom))] lg:pb-3"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-title"
    >
      {/* Rewarded Video Ad Preview Overlay (local standalone fallback outside CrazyGames iframe) */}
      {adActive && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950 p-6 text-center">
          <div className="w-full max-w-sm rounded-xl bg-[#0b1328] border border-amber-400/50 p-6 flex flex-col items-center gap-4">
            <Film className="w-10 h-10 text-amber-400" />
            <h3 className="text-lg font-black uppercase tracking-wide text-white">
              Rewarded Video Preview
            </h3>
            <p className="text-sm text-slate-300">
              Claiming +{AD_REWARD_COINS} Bonus Coins...
            </p>
            <div className="text-3xl font-black text-cyan-400 tabular-nums">{adSecondsLeft}s</div>
            <button
              type="button"
              onClick={() => setAdActive(false)}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-slate-300 hover:text-white cursor-pointer"
            >
              Cancel (No Reward)
            </button>
          </div>
        </div>
      )}

      {/* Full-Screen Cyber Street Backdrop with Victory Gold/Cyan or Defeat Crimson Glow */}
      <div aria-hidden="true" className="fixed inset-0 z-0 pointer-events-none">
        <img
          src="./assets/aistudio/Gemini_Generated_Image_argaqdargaqdarga_764fcfeb.png"
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-40 scale-105 select-none"
        />
        <div
          className="absolute inset-0"
          style={{
            background: isVictory
              ? 'radial-gradient(circle at 50% 18%, rgba(250,204,21,0.34) 0%, rgba(14,165,233,0.22) 32%, rgba(5,11,26,0.86) 72%, rgba(3,7,18,0.97) 100%)'
              : 'radial-gradient(circle at 50% 18%, rgba(244,63,94,0.32) 0%, rgba(127,29,29,0.24) 34%, rgba(6,10,22,0.88) 72%, rgba(3,6,16,0.98) 100%)',
          }}
        />
      </div>

      {/* Main Centered Result Container: compact stacked portrait on mobile, zero-scroll 2-column grid at 1280x720 */}
      <div className="relative z-10 w-full max-w-xl lg:max-w-5xl min-h-full lg:min-h-0 flex flex-col justify-between px-3.5 py-2.5 sm:px-5 sm:py-3 lg:px-7 lg:py-4 gap-2.5 lg:gap-3 my-auto">
        {/* Top Bar: RG Shield Emblem & Coin Balance */}
        <div className="flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <RgShieldCornerSvg className="w-8 h-8 lg:w-9 lg:h-9 drop-shadow-[0_2px_10px_rgba(56,189,248,0.45)]" />
            <span className="hidden lg:inline text-xs font-black uppercase tracking-[0.22em] text-cyan-200/90">
              RGM · {summary.isSoloPractice ? 'SOLO RUN' : '1V1 MATCH RESULT'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/10 border border-white/25 text-white shadow-[0_4px_14px_rgba(0,0,0,0.45)]">
            <CoinSvgIcon className="w-4 h-4 shrink-0" />
            <span className="text-xs sm:text-sm font-black tabular-nums">
              {save.coins.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Widescreen 2-Column Body */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 lg:gap-6 items-center">
          {/* LEFT COLUMN: Outcome Banner + Runner Showcase */}
          <div className="lg:col-span-5 flex flex-col items-center text-center leading-none">
            {isVictory ? (
              <Crown className="w-10 h-10 sm:w-12 sm:h-12 text-amber-300 fill-amber-400 drop-shadow-[0_0_20px_rgba(250,204,21,0.9)]" />
            ) : (
              <ShieldAlert className="w-10 h-10 sm:w-12 sm:h-12 text-rose-400 drop-shadow-[0_0_20px_rgba(244,63,94,0.85)]" />
            )}

            <span
              className={`mt-1 px-3 py-0.5 rounded-md border text-[10px] sm:text-xs font-black uppercase tracking-[0.2em] ${
                isVictory
                  ? 'bg-[#09152b]/85 border-amber-300/80 text-amber-200 shadow-[0_0_14px_rgba(250,204,21,0.3)]'
                  : 'bg-[#220914]/85 border-rose-400/80 text-rose-200 shadow-[0_0_14px_rgba(244,63,94,0.3)]'
              }`}
            >
              {isVictory ? 'WINNER WINNER!' : summary.isSoloPractice ? 'RUN COMPLETE' : 'MATCH DEFEAT'}
            </span>

            <h2
              id="gameover-title"
              data-testid="match-result-title"
              className={`mt-1 text-4xl sm:text-5xl lg:text-6xl font-black uppercase tracking-[0.08em] bg-clip-text text-transparent ${
                isVictory
                  ? 'bg-gradient-to-b from-[#fef08a] via-[#facc15] to-[#38bdf8] drop-shadow-[0_4px_18px_rgba(250,204,21,0.45)]'
                  : 'bg-gradient-to-b from-[#fecdd3] via-[#fb7185] to-[#e11d48] drop-shadow-[0_4px_18px_rgba(244,63,94,0.45)]'
              }`}
            >
              {isVictory ? 'VICTORY' : 'DEFEAT'}
            </h2>

            <p className="mt-1 text-sm sm:text-lg font-black uppercase tracking-[0.08em] text-white [text-shadow:0_2px_10px_rgba(0,0,0,0.9)]">
              {isVictory ? '“KING OF THE SECTOR”' : '“SECTOR LOST”'}
            </p>

            <p className="mt-0.5 text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.16em] text-slate-200/90">
              {isVictory
                ? 'DEFEATED THE OPPONENT'
                : summary.isSoloPractice
                  ? 'OBSTACLE COLLISION · SOLO RUN'
                  : 'OUTRUN BY OPPONENT'}
            </p>

            {/* Runner Showcase with Cyber Energy Wings */}
            <div className="relative flex flex-col items-center justify-center pt-1">
              <div className="relative flex items-center justify-center">
                <CyberWingsBackdropSvg isVictory={isVictory} />
                <div
                  className={`absolute rounded-2xl p-1 border-2 shadow-[0_10px_30px_rgba(0,0,0,0.8)] ${
                    isVictory
                      ? 'border-amber-300 bg-gradient-to-b from-amber-300/30 to-cyan-400/20 shadow-[0_0_26px_rgba(250,204,21,0.45)]'
                      : 'border-rose-400 bg-gradient-to-b from-rose-500/30 to-slate-900/60 shadow-[0_0_24px_rgba(244,63,94,0.4)]'
                  }`}
                >
                  <PlayerAvatarSvg
                    className="w-16 h-16 sm:w-20 sm:h-20 lg:w-24 lg:h-24 rounded-xl"
                    avatarStyle={save.avatarStyle}
                    avatarId={save.equippedAvatarId}
                    frameId={save.equippedAvatarFrameId}
                    photoUrl={localPhotoUrl}
                  />
                </div>
              </div>

              <span className="text-base sm:text-xl font-black uppercase tracking-[0.12em] text-white [text-shadow:0_2px_10px_rgba(0,0,0,0.95)]">
                {save.playerName}
              </span>
              <div className="flex items-center justify-center gap-2 flex-wrap">
                <span
                  className={`text-xs font-black uppercase tracking-[0.18em] ${
                    isVictory ? 'text-amber-300' : 'text-rose-300'
                  }`}
                >
                  LVL. {levelProgress.level}
                </span>
                <PlayerRankTag level={levelProgress.level} />
              </div>

              <div
                data-testid="gameover-level-progress"
                className="mt-1.5 w-full max-w-[260px] flex items-center gap-2"
              >
                <div className="flex-1 h-1.5 rounded-full bg-slate-900/90 border border-white/20 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      isVictory
                        ? 'bg-gradient-to-r from-cyan-400 to-amber-300'
                        : 'bg-gradient-to-r from-rose-500 to-amber-300'
                    }`}
                    style={{ width: `${Math.max(4, levelProgress.progressRatio * 100)}%` }}
                  />
                </div>
                <span className="text-[10px] font-extrabold text-slate-200 tabular-nums whitespace-nowrap">
                  {levelProgress.isMaxLevel
                    ? 'MAX LVL 100'
                    : `${levelProgress.totalDistanceKm.toLocaleString()} / ${levelProgress.nextLevelTargetKm.toLocaleString()} KM`}
                </span>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Rewards & Stats + 1v1 Cards + All CTA Buttons */}
          <div className="lg:col-span-7 flex flex-col gap-2.5 lg:gap-3">
            {/* REWARDS & STATS Panel */}
            <div
              data-testid="match-rewards-stats-panel"
              className={`rounded-2xl border-2 px-3.5 py-2.5 sm:px-5 sm:py-3.5 shadow-[0_12px_34px_rgba(0,0,0,0.75)] ${
                isVictory
                  ? 'bg-[#09142b]/90 border-amber-400/80 shadow-[0_0_24px_rgba(250,204,21,0.22)]'
                  : 'bg-[#170c1e]/92 border-rose-500/75 shadow-[0_0_24px_rgba(244,63,94,0.22)]'
              }`}
            >
              <div className="grid grid-cols-2 gap-3 sm:gap-5 items-start">
                <div className="flex flex-col gap-1.5">
                  <span
                    className={`text-xs font-black uppercase tracking-[0.16em] ${
                      isVictory ? 'text-amber-300' : 'text-rose-300'
                    }`}
                  >
                    REWARDS
                  </span>

                  <div className="flex items-center gap-2">
                    <CoinSvgIcon className="w-5 h-5 shrink-0" />
                    <div className="leading-tight">
                      <span
                        data-testid="gameover-coins-reward"
                        className="text-sm sm:text-lg font-black text-amber-300 tabular-nums"
                      >
                        +{summary.coinsReward.toLocaleString()}
                      </span>{' '}
                      <span className="text-[11px] font-extrabold uppercase tracking-wide text-white">
                        COINS
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Trophy
                      className={`w-5 h-5 shrink-0 ${
                        isVictory ? 'text-amber-300' : 'text-cyan-300'
                      }`}
                    />
                    <div className="leading-tight">
                      <span
                        data-testid="gameover-leaderboard-points"
                        className={`text-sm sm:text-lg font-black tabular-nums ${
                          isVictory ? 'text-amber-300' : 'text-cyan-300'
                        }`}
                      >
                        +{summary.leaderboardPoints.toLocaleString()}
                      </span>{' '}
                      <span className="text-[10px] font-extrabold uppercase tracking-wide text-white">
                        POINTS
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-1 border-l border-white/15 pl-3 sm:pl-5">
                  <span
                    className={`text-xs font-black uppercase tracking-[0.16em] ${
                      isVictory ? 'text-amber-300' : 'text-rose-300'
                    }`}
                  >
                    STATS
                  </span>

                  <div className="text-xs sm:text-sm font-black uppercase tracking-wide text-white tabular-nums">
                    DIST:{' '}
                    <span data-testid="gameover-distance" className="text-amber-200">
                      {summary.realLocalDistance.toLocaleString()} M
                    </span>
                  </div>

                  <div className="text-xs sm:text-sm font-black uppercase tracking-wide text-white tabular-nums">
                    SPEED:{' '}
                    <span className="text-cyan-200">{Math.round(stats.topSpeedKmh)} KM/H</span>
                  </div>

                  <div className="text-xs sm:text-sm font-black uppercase tracking-wide text-white tabular-nums">
                    SCORE:{' '}
                    <span data-testid="gameover-score" className="text-white">
                      {stats.score.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 1v1 Head-to-Head Cards */}
            <div className="flex flex-col gap-1.5 pt-1">
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                <MatchPlayerSummaryCard
                  role="winner"
                  player={summary.winner}
                  emptyLabel="1V1 WINNER"
                  localAvatarId={save.equippedAvatarId}
                  localFrameId={save.equippedAvatarFrameId}
                  isAlreadyFriend={Boolean(
                    summary.winner &&
                      !summary.winner.isLocal &&
                      isFriendInList(friends, summary.winner.uid || summary.winner.playerName),
                  )}
                  onAddFriend={onAddFriend}
                />
                <MatchPlayerSummaryCard
                  role="defeated"
                  player={summary.defeated}
                  emptyLabel="DEFEATED"
                  localAvatarId={save.equippedAvatarId}
                  localFrameId={save.equippedAvatarFrameId}
                  isAlreadyFriend={Boolean(
                    summary.defeated &&
                      !summary.defeated.isLocal &&
                      isFriendInList(friends, summary.defeated.uid || summary.defeated.playerName),
                  )}
                  onAddFriend={onAddFriend}
                />
              </div>
            </div>

            {/* Primary Bottom Buttons: LOBBY & PLAY AGAIN */}
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
              <button
                type="button"
                data-testid="gameover-lobby-btn"
                onClick={onMainMenu}
                className="py-2.5 sm:py-3 px-3 rounded-xl bg-gradient-to-b from-[#334155]/95 via-[#1e293b]/95 to-[#0f172a]/98 hover:from-[#475569] hover:to-[#1e293b] border-2 border-slate-300/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_8px_22px_rgba(0,0,0,0.65)] flex flex-col items-center justify-center leading-none transition-colors cursor-pointer"
              >
                <span className="text-base sm:text-lg font-black uppercase tracking-[0.12em] text-white">
                  LOBBY
                </span>
                <span className="mt-1 text-[10px] font-extrabold uppercase tracking-[0.2em] text-slate-200/90">
                  HOME
                </span>
              </button>

              <button
                type="button"
                data-start="true"
                data-testid="gameover-play-again-btn"
                onClick={onPlayAgain}
                className="py-2.5 sm:py-3 px-3 rounded-xl bg-gradient-to-b from-[#0ea5e9] via-[#0284c7] to-[#0369a1] hover:from-[#38bdf8] hover:to-[#0284c7] border-2 border-amber-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.55),0_0_24px_rgba(14,165,233,0.45),0_8px_22px_rgba(0,0,0,0.65)] flex flex-col items-center justify-center leading-none transition-colors cursor-pointer"
              >
                <span className="text-base sm:text-lg font-black uppercase tracking-[0.1em] text-amber-200 drop-shadow-[0_1px_4px_rgba(0,0,0,0.7)]">
                  PLAY AGAIN
                </span>
                <span className="mt-1 text-[10px] font-extrabold uppercase tracking-[0.18em] text-white">
                  ENTER / SPACE
                </span>
              </button>
            </div>

            {/* Utility Actions (+100 Bonus Ad Coins & Shop) */}
            <div className="flex flex-col items-center gap-1.5">
              <div className="w-full grid grid-cols-2 gap-2.5 sm:gap-3">
                <button
                  type="button"
                  data-testid="gameover-bonus-ad-btn"
                  disabled={coinsAdClaimed || loadingAd}
                  onClick={() => void startCoinsAd()}
                  className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-black uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-all ${
                    coinsAdClaimed
                      ? 'bg-emerald-950/70 border-emerald-400/50 text-emerald-300 cursor-default'
                      : loadingAd
                        ? 'bg-amber-500/20 border-amber-300/60 text-amber-200 cursor-wait'
                        : 'bg-gradient-to-b from-amber-400/25 to-amber-500/15 hover:from-amber-400/35 hover:to-amber-500/25 active:scale-[0.98] border-amber-300/75 text-amber-200 shadow-[0_6px_18px_rgba(245,158,11,0.22)] cursor-pointer'
                  }`}
                >
                  <Film className="w-4 h-4 shrink-0" />
                  <span>
                    {coinsAdClaimed
                      ? `+${AD_REWARD_COINS} Claimed`
                      : loadingAd
                        ? 'Loading Ad...'
                        : `+${AD_REWARD_COINS} Bonus Coins`}
                  </span>
                </button>
                <button
                  type="button"
                  data-testid="gameover-shop-btn"
                  onClick={onOpenShop}
                  className="min-h-[42px] px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 active:scale-[0.98] border border-cyan-300/60 text-white text-xs font-black uppercase tracking-wider inline-flex items-center justify-center gap-2 shadow-[0_6px_18px_rgba(0,0,0,0.45)] transition-all cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4 text-cyan-300 shrink-0" />
                  <span>Shop</span>
                </button>
              </div>

              {adFeedback && (
                <div
                  data-testid="gameover-ad-feedback"
                  className={`text-[11px] font-bold tracking-wide px-3 py-1 rounded-lg border ${
                    coinsAdClaimed
                      ? 'bg-emerald-950/70 border-emerald-400/50 text-emerald-200'
                      : 'bg-amber-950/70 border-amber-400/50 text-amber-200'
                  }`}
                >
                  {adFeedback}
                </div>
              )}
            </div>
          </div>
        </div>

        <footer className="text-center text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400/80 shrink-0">
          © 2026 RGM STUDIO. ALL RIGHTS RESERVED.
        </footer>
      </div>
    </section>
  );
}
