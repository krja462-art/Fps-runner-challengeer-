import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Crown,
  Film,
  Play,
  ShieldAlert,
  ShoppingBag,
  Skull,
  Trophy,
  UserPlus,
} from 'lucide-react';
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
import { LevelBadge } from './LevelBadge';
import winVictoryBackdropImg from '../assets/images/win_victory_backdrop_1798780722282.jpg';
import defeatCityBackdropImg from '../assets/images/defeat_city_backdrop_1798780722115.jpg';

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

function RgShieldCornerSvg({ className = 'w-8 h-8' }: { className?: string }) {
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

function CrestWingBackdropSvg({ isVictory }: { isVictory: boolean }) {
  const accent = isVictory ? '#f5c542' : '#f43f5e';
  const secondary = isVictory ? '#38bdf8' : '#fb7185';
  return (
    <svg
      viewBox="0 0 320 96"
      className="w-60 sm:w-72 h-20 sm:h-24 pointer-events-none select-none opacity-65"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={isVictory ? 'rgWinWing' : 'rgLoseWing'} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={accent} stopOpacity="0" />
          <stop offset="38%" stopColor={accent} stopOpacity="0.6" />
          <stop offset="50%" stopColor={secondary} stopOpacity="0.85" />
          <stop offset="62%" stopColor={accent} stopOpacity="0.6" />
          <stop offset="100%" stopColor={accent} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M124 44 L22 22 L52 44 L18 52 L64 62 L118 54 Z" fill={`url(#${isVictory ? 'rgWinWing' : 'rgLoseWing'})`} />
      <path d="M196 44 L298 22 L268 44 L302 52 L256 62 L202 54 Z" fill={`url(#${isVictory ? 'rgWinWing' : 'rgLoseWing'})`} />
    </svg>
  );
}

function MatchPlayerSummaryCard({
  role,
  player,
  emptyLabel,
  localAvatarId,
  localFrameId,
  localLevel,
  isAlreadyFriend,
  onAddFriend,
}: {
  role: 'winner' | 'defeated';
  player: MatchEndPlayerCard | null;
  emptyLabel: string;
  localAvatarId?: string;
  localFrameId?: string;
  localLevel: number;
  isAlreadyFriend?: boolean;
  onAddFriend?: (entry: Partial<FriendEntry> & { friendName: string }) => void;
}) {
  const isWinner = role === 'winner';
  return (
    <div
      data-testid={isWinner ? 'result-winner-card' : 'result-defeated-card'}
      className={`relative rounded-xl border px-3 py-2.5 flex items-center gap-2.5 min-w-0 transition-colors ${
        isWinner
          ? 'bg-amber-400/[0.06] border-amber-300/35'
          : 'bg-rose-500/[0.06] border-rose-400/30'
      }`}
    >
      {player ? (
        <>
          <PlayerAvatarSvg
            className={`w-10 h-10 sm:w-11 sm:h-11 rounded-lg shrink-0 ${
              (player.isLocal && localFrameId) || player.frameId
                ? ''
                : `border ${isWinner ? 'border-amber-300/60' : 'border-rose-400/55'}`
            }`}
            avatarStyle={player.avatarStyle}
            avatarId={player.isLocal ? localAvatarId : player.avatarCatalogId}
            frameId={player.isLocal ? localFrameId : player.frameId}
            photoUrl={player.photoUrl}
          />
          <div className="min-w-0 flex-1 flex flex-col leading-tight">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em]">
              {isWinner ? (
                <Crown className="w-3 h-3 text-amber-300 fill-amber-400 shrink-0" />
              ) : (
                <Skull className="w-3 h-3 text-rose-400 shrink-0" />
              )}
              <span className={isWinner ? 'text-amber-300' : 'text-rose-300'}>
                {isWinner ? 'Winner' : 'Defeated'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
              {player.isLocal && <LevelBadge level={localLevel} size="xs" />}
              <span className="text-xs sm:text-[13px] font-bold text-slate-50 truncate">
                {player.playerName}
                {player.isLocal ? ' · You' : ''}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 mt-0.5">
              <span
                className={`text-xs font-bold tabular-nums ${
                  isWinner ? 'text-amber-200' : 'text-rose-200'
                }`}
              >
                {player.distance.toLocaleString()} m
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
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-semibold whitespace-nowrap transition-colors ${
                    isAlreadyFriend
                      ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-300 cursor-default'
                      : 'bg-white/[0.06] hover:bg-white/[0.12] border-white/15 text-slate-100 cursor-pointer'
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
                      <span>Add</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </>
      ) : (
        <div className="flex items-center gap-2.5 py-0.5 min-w-0 opacity-75">
          <div
            className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${
              isWinner
                ? 'bg-amber-400/10 border-amber-300/30 text-amber-300'
                : 'bg-rose-500/10 border-rose-400/30 text-rose-300'
            }`}
          >
            {isWinner ? <Trophy className="w-4 h-4" /> : <Skull className="w-4 h-4" />}
          </div>
          <div className="min-w-0 flex flex-col leading-tight">
            <span className="text-[11px] font-bold uppercase tracking-wide text-slate-200 truncate">
              {emptyLabel}
            </span>
            <span className="text-[11px] font-medium text-slate-400 tabular-nums">— m</span>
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

  const marginM =
    summary.winner && summary.defeated
      ? Math.max(0, Math.round(summary.winner.distance - summary.defeated.distance))
      : null;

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
      className="fixed inset-0 z-40 flex flex-col items-center justify-between bg-[#050912] overflow-y-auto overflow-x-hidden pb-[max(1.5rem,env(safe-area-inset-bottom))]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-title"
    >
      {/* Rewarded Video Ad Preview Overlay */}
      {adActive && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/95 p-6 text-center backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl bg-[#0a111f] border border-white/15 p-6 flex flex-col items-center gap-4">
            <Film className="w-9 h-9 text-amber-300" />
            <h3 className="text-lg font-bold tracking-tight text-white">
              Rewarded Video Preview
            </h3>
            <p className="text-sm text-slate-300">
              Claiming +{AD_REWARD_COINS} Bonus Coins
            </p>
            <div className="text-3xl font-bold text-sky-300 tabular-nums">{adSecondsLeft}s</div>
            <button
              type="button"
              onClick={() => setAdActive(false)}
              className="px-4 py-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Cinematic Bespoke Victory / Defeat Metropolitan Backdrop */}
      <div aria-hidden="true" className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#04070e]">
        <img
          src={isVictory ? winVictoryBackdropImg : defeatCityBackdropImg}
          alt=""
          referrerPolicy="no-referrer"
          className={`w-full h-full object-cover object-center scale-[1.03] select-none transition-opacity duration-500 ${
            isVictory ? 'opacity-58 contrast-[1.05] saturate-[1.08]' : 'opacity-52 contrast-[1.06]'
          }`}
        />
        <div
          className="absolute inset-0"
          style={{
            background: isVictory
              ? 'radial-gradient(ellipse 76% 62% at 28% 36%, rgba(245,197,66,0.16) 0%, rgba(14,165,233,0.10) 42%, rgba(4,8,18,0.82) 82%, rgba(3,6,14,0.94) 100%)'
              : 'radial-gradient(ellipse 74% 60% at 30% 38%, rgba(244,63,94,0.15) 0%, rgba(15,23,42,0.52) 48%, rgba(4,7,15,0.86) 84%, rgba(3,5,12,0.96) 100%)',
          }}
        />
        <div
          className="absolute inset-x-0 top-0 h-[28%]"
          style={{
            background: 'linear-gradient(to bottom, rgba(4,7,14,0.85) 0%, transparent 100%)',
          }}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-[34%]"
          style={{
            background: 'linear-gradient(to top, rgba(3,6,13,0.94) 0%, rgba(3,6,13,0.55) 55%, transparent 100%)',
          }}
        />
        <div
          className={`absolute inset-x-0 top-0 h-px ${
            isVictory
              ? 'bg-gradient-to-r from-transparent via-amber-300/45 to-transparent'
              : 'bg-gradient-to-r from-transparent via-rose-400/40 to-transparent'
          }`}
        />
      </div>

      {/* Main Content Container */}
      <div className="relative z-10 w-full max-w-xl lg:max-w-[1040px] flex flex-col justify-between px-4 py-4 sm:px-6 sm:py-5 lg:px-8 lg:py-6 gap-4 lg:gap-5 my-auto">
        {/* Top Bar */}
        <header className="flex items-center justify-between gap-4 pb-3 border-b border-white/[0.08]">
          <div className="flex items-center gap-2.5 min-w-0">
            <RgShieldCornerSvg className="w-7 h-7 sm:w-8 sm:h-8 shrink-0" />
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-300 truncate">
              <span className="text-white font-bold">RGM</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="text-slate-400">
                {summary.isSoloPractice ? 'Solo Run Report' : '1v1 Match Report'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-sm font-bold text-slate-100 tabular-nums shrink-0">
            <CoinSvgIcon className="w-4 h-4 shrink-0" />
            <span>{save.coins.toLocaleString()}</span>
          </div>
        </header>

        {/* Main 2-Column Editorial Match Report */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-center">
          {/* LEFT: Outcome Hero & Runner Showcase */}
          <div className="lg:col-span-5 flex flex-col items-center text-center">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.22em]">
              {isVictory ? (
                <Crown className="w-4 h-4 text-amber-300 fill-amber-400" />
              ) : (
                <ShieldAlert className="w-4 h-4 text-rose-400" />
              )}
              <span className={isVictory ? 'text-amber-300' : 'text-rose-300'}>
                {isVictory
                  ? 'Match Victory'
                  : summary.isSoloPractice
                    ? 'Run Complete'
                    : 'Match Defeat'}
              </span>
            </div>

            <h2
              id="gameover-title"
              data-testid="match-result-title"
              className={`mt-1.5 font-display text-5xl sm:text-6xl lg:text-[64px] font-bold tracking-[0.06em] leading-none bg-clip-text text-transparent ${
                isVictory
                  ? 'bg-gradient-to-b from-[#fef3c7] via-[#facc15] to-[#d97706]'
                  : 'bg-gradient-to-b from-[#ffe4e6] via-[#fb7185] to-[#be123c]'
              }`}
            >
              {isVictory ? 'VICTORY' : 'DEFEAT'}
            </h2>

            <div
              className={`mt-3 h-px w-28 ${
                isVictory
                  ? 'bg-gradient-to-r from-transparent via-amber-300/75 to-transparent'
                  : 'bg-gradient-to-r from-transparent via-rose-400/75 to-transparent'
              }`}
            />

            <p className="mt-2.5 text-xs font-medium tracking-wide text-slate-300">
              {isVictory
                ? marginM !== null
                  ? `Won by ${marginM.toLocaleString()} m margin`
                  : 'Finished ahead of opponent'
                : summary.isSoloPractice
                  ? 'Obstacle collision ended this run'
                  : marginM !== null
                    ? `Trailed opponent by ${marginM.toLocaleString()} m`
                    : 'Outrun by opponent'}
            </p>

            {/* Runner Showcase */}
            <div className="relative flex flex-col items-center justify-center mt-4">
              <div className="relative flex items-center justify-center">
                <CrestWingBackdropSvg isVictory={isVictory} />
                <div
                  className={`absolute rounded-2xl p-1 border shadow-[0_14px_36px_rgba(0,0,0,0.75)] ${
                    isVictory
                      ? 'border-amber-300/75 bg-amber-400/10'
                      : 'border-rose-400/65 bg-rose-500/10'
                  }`}
                >
                  <PlayerAvatarSvg
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl"
                    avatarStyle={save.avatarStyle}
                    avatarId={save.equippedAvatarId}
                    frameId={save.equippedAvatarFrameId}
                    photoUrl={localPhotoUrl}
                  />
                </div>
              </div>

              <span className="mt-2 text-lg sm:text-xl font-bold tracking-wide text-white">
                {save.playerName}
              </span>

              <div className="mt-1.5 flex items-center justify-center gap-2 flex-wrap">
                <LevelBadge level={levelProgress.level} size="sm" />
                <span className="text-xs font-semibold text-slate-300 tabular-nums">
                  Level {levelProgress.level}
                </span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <PlayerRankTag level={levelProgress.level} />
              </div>

              <div
                data-testid="gameover-level-progress"
                className="mt-3 w-full max-w-[260px] flex flex-col gap-1"
              >
                <div className="h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isVictory
                        ? 'bg-gradient-to-r from-sky-400 to-amber-300'
                        : 'bg-gradient-to-r from-rose-500 to-amber-300'
                    }`}
                    style={{ width: `${Math.max(4, levelProgress.progressRatio * 100)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] font-medium text-slate-400 tabular-nums">
                  <span>{isVictory ? 'XP Progress' : 'Next Level'}</span>
                  <span>
                    {levelProgress.isMaxLevel
                      ? 'MAX LVL 100'
                      : `${levelProgress.totalDistanceKm.toLocaleString()} / ${levelProgress.nextLevelTargetKm.toLocaleString()} KM`}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Unified Match Report Card (Single Elevation + Hairline Dividers) */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <div
              data-testid="match-rewards-stats-panel"
              className="rounded-2xl bg-[#0a101d]/86 backdrop-blur-md border border-white/[0.11] overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.55)]"
            >
              {/* Top Specular Hairline */}
              <div
                className={`h-px w-full ${
                  isVictory
                    ? 'bg-gradient-to-r from-transparent via-amber-300/65 to-transparent'
                    : 'bg-gradient-to-r from-transparent via-rose-400/65 to-transparent'
                }`}
              />

              {/* Primary Telemetry Metrics Strip */}
              <div className="grid grid-cols-3 divide-x divide-white/[0.08] px-2 py-4 sm:py-5">
                <div className="flex flex-col items-center text-center px-2">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                    Distance
                  </span>
                  <span
                    data-testid="gameover-distance"
                    className="mt-1 font-display text-lg sm:text-2xl font-bold text-white tabular-nums"
                  >
                    {summary.realLocalDistance.toLocaleString()}
                    <span className="text-xs font-semibold text-slate-400 ml-0.5">m</span>
                  </span>
                </div>

                <div className="flex flex-col items-center text-center px-2">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                    Top Speed
                  </span>
                  <span className="mt-1 font-display text-lg sm:text-2xl font-bold text-sky-300 tabular-nums">
                    {Math.round(stats.topSpeedKmh)}
                    <span className="text-xs font-semibold text-slate-400 ml-0.5">km/h</span>
                  </span>
                </div>

                <div className="flex flex-col items-center text-center px-2">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                    Score
                  </span>
                  <span
                    data-testid="gameover-score"
                    className="mt-1 font-display text-lg sm:text-2xl font-bold text-white tabular-nums"
                  >
                    {stats.score.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Match Rewards Strip */}
              <div className="grid grid-cols-2 divide-x divide-white/[0.08] border-t border-white/[0.08] bg-white/[0.02] px-4 py-3 sm:py-3.5">
                <div className="flex items-center justify-center gap-2.5 pr-3">
                  <CoinSvgIcon className="w-5 h-5 shrink-0" />
                  <div className="flex items-baseline gap-1.5">
                    <span
                      data-testid="gameover-coins-reward"
                      className="font-display text-lg sm:text-xl font-bold text-amber-300 tabular-nums"
                    >
                      +{summary.coinsReward.toLocaleString()}
                    </span>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Coins
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-center gap-2.5 pl-3">
                  <Trophy
                    className={`w-4 h-4 shrink-0 ${
                      isVictory ? 'text-amber-300' : 'text-sky-300'
                    }`}
                  />
                  <div className="flex items-baseline gap-1.5">
                    <span
                      data-testid="gameover-leaderboard-points"
                      className={`font-display text-lg sm:text-xl font-bold tabular-nums ${
                        isVictory ? 'text-amber-300' : 'text-sky-300'
                      }`}
                    >
                      +{summary.leaderboardPoints.toLocaleString()}
                    </span>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Pts
                    </span>
                  </div>
                </div>
              </div>

              {/* 1v1 Head-to-Head Summary */}
              <div className="border-t border-white/[0.08] p-3.5 sm:p-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <MatchPlayerSummaryCard
                    role="winner"
                    player={summary.winner}
                    emptyLabel="1v1 Winner"
                    localAvatarId={save.equippedAvatarId}
                    localFrameId={save.equippedAvatarFrameId}
                    localLevel={levelProgress.level}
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
                    emptyLabel="Defeated"
                    localAvatarId={save.equippedAvatarId}
                    localFrameId={save.equippedAvatarFrameId}
                    localLevel={levelProgress.level}
                    isAlreadyFriend={Boolean(
                      summary.defeated &&
                        !summary.defeated.isLocal &&
                        isFriendInList(friends, summary.defeated.uid || summary.defeated.playerName),
                    )}
                    onAddFriend={onAddFriend}
                  />
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col gap-2.5">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  data-testid="gameover-lobby-btn"
                  onClick={onMainMenu}
                  className="min-h-[48px] px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/15 text-slate-100 text-sm font-bold tracking-wide inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ArrowLeft className="w-4 h-4 text-slate-300 shrink-0" />
                  <span>Lobby</span>
                </button>

                <button
                  type="button"
                  data-start="true"
                  data-testid="gameover-play-again-btn"
                  onClick={onPlayAgain}
                  className={`min-h-[48px] px-4 py-2.5 rounded-xl text-sm font-bold tracking-wide inline-flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.99] whitespace-nowrap shadow-[0_10px_28px_rgba(0,0,0,0.45)] ${
                    isVictory
                      ? 'bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-slate-950'
                      : 'bg-gradient-to-b from-sky-400 to-sky-600 hover:from-sky-300 hover:to-sky-500 text-slate-950'
                  }`}
                >
                  <Play className="w-4 h-4 fill-current shrink-0" />
                  <span>Play Again</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  data-testid="gameover-bonus-ad-btn"
                  disabled={coinsAdClaimed || loadingAd}
                  onClick={() => void startCoinsAd()}
                  className={`min-h-[40px] px-3 py-2 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                    coinsAdClaimed
                      ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-300 cursor-default'
                      : loadingAd
                        ? 'bg-amber-500/10 border-amber-300/30 text-amber-200 cursor-wait'
                        : 'bg-amber-400/[0.08] hover:bg-amber-400/[0.15] border-amber-300/30 text-amber-200 cursor-pointer'
                  }`}
                >
                  <Film className="w-3.5 h-3.5 shrink-0" />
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
                  className="min-h-[40px] px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/12 text-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ShoppingBag className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                  <span>Shop</span>
                </button>
              </div>

              {adFeedback && (
                <div
                  data-testid="gameover-ad-feedback"
                  className={`text-center text-xs font-medium px-3 py-1.5 rounded-lg border ${
                    coinsAdClaimed
                      ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-200'
                      : 'bg-amber-500/10 border-amber-400/30 text-amber-200'
                  }`}
                >
                  {adFeedback}
                </div>
              )}
            </div>
          </div>
        </div>

        <footer className="flex items-center justify-between gap-4 pt-2 border-t border-white/[0.06] text-[10px] font-medium tracking-[0.14em] text-slate-500">
          <span className="uppercase">© 2026 RGM Studio</span>
          <span className="hidden sm:inline uppercase">Press Enter or Space to replay</span>
        </footer>
      </div>
    </section>
  );
}
