import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Award,
  Clock,
  Crown,
  Gauge,
  LogIn,
  LogOut,
  Play,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import {
  formatCountdownHms,
  getMsUntilNextUtcMidnight,
  JACKPOT_COINS,
  TURF_SECTORS,
  type RunnerCrownProfile,
  type SectorArchiveState,
  type SectorKingState,
  type SectorRunEntry,
} from '../game/turfWar';
import type { PersistentSaveData } from '../game/types';
import { CoinSvgIcon, PlayerAvatarSvg } from './GameIcons';

interface SectorLeaderboardModalProps {
  save: PersistentSaveData;
  activeSectorId: string;
  sectorKing: SectorKingState;
  topRuns: SectorRunEntry[];
  previousArchive: SectorArchiveState | null;
  authUser: User | null;
  runnerProfile: RunnerCrownProfile | null;
  claimingJackpot: boolean;
  claimFeedback: string | null;
  onSelectSector: (sectorId: string) => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onClaimJackpot: () => void;
  onPlaySector: () => void;
  onClose: () => void;
}

export function SectorLeaderboardModal({
  save,
  activeSectorId,
  sectorKing,
  topRuns,
  previousArchive,
  authUser,
  runnerProfile,
  claimingJackpot,
  claimFeedback,
  onSelectSector,
  onSignIn,
  onSignOut,
  onClaimJackpot,
  onPlaySector,
  onClose,
}: SectorLeaderboardModalProps) {
  const [countdown, setCountdown] = useState(() => formatCountdownHms(getMsUntilNextUtcMidnight()));

  useEffect(() => {
    const tick = () => setCountdown(formatCountdownHms(getMsUntilNextUtcMidnight()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  const archiveKey = previousArchive ? `${previousArchive.sectorId}_${previousArchive.dayKey}` : '';
  const canClaimYesterdayJackpot = Boolean(
    previousArchive &&
      !previousArchive.jackpotClaimed &&
      authUser &&
      previousArchive.winnerUid === authUser.uid &&
      !save.claimedArchiveIds.includes(archiveKey),
  );

  const crownsCount = runnerProfile?.crownsWon ?? save.cyberCrownsWon;
  const hasCyberCrownBadge =
    crownsCount > 0 || Boolean(runnerProfile?.badges.includes('cyber_crown'));

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/86 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="turf-war-modal-title"
      data-testid="sector-leaderboard-modal"
    >
      <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl bg-gradient-to-br from-[#070b1e] via-[#140e32] to-[#07182c] border border-cyan-400/50 shadow-[0_0_48px_rgba(56,189,248,0.28)] p-4 sm:p-6 flex flex-col gap-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-indigo-500/35 pb-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-400/25 via-purple-500/25 to-cyan-400/25 border border-amber-300/60 flex items-center justify-center shrink-0">
              <Crown className="w-6 h-6 text-amber-300" />
            </div>
            <div>
              <h2
                id="turf-war-modal-title"
                className="text-lg sm:text-2xl font-black uppercase tracking-wider bg-gradient-to-r from-cyan-300 via-purple-300 to-amber-300 bg-clip-text text-transparent leading-none"
              >
                King of the Sector
              </h2>
              <p className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-300 mt-1">
                24-Hour Turf War · Daily {JACKPOT_COINS.toLocaleString()} Coin Jackpot + Cyber Crown
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close Turf War Leaderboard"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-900/90 border border-slate-700 hover:border-cyan-400 text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sector Switcher Tabs */}
        <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
          {TURF_SECTORS.map((sec) => {
            const active = activeSectorId === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                data-testid={`sector-tab-${sec.id}`}
                onClick={() => onSelectSector(sec.id)}
                className={`px-2 py-2 rounded-xl border text-center transition-colors cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-cyan-500/25 via-purple-500/25 to-amber-400/20 border-cyan-300 text-white'
                    : 'bg-[#090f24]/90 border-slate-700/80 text-slate-400 hover:text-slate-200 hover:border-slate-500'
                }`}
              >
                <span className="block text-[11px] sm:text-xs font-black uppercase tracking-wide truncate">
                  {sec.name}
                </span>
              </button>
            );
          })}
        </div>

        {/* Google Auth & Runner Crown Status Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#090f24]/92 border border-indigo-400/35">
          <div className="flex items-center gap-2.5 min-w-0">
            <PlayerAvatarSvg className="w-9 h-9 shrink-0" avatarStyle={save.avatarStyle} />
            <div className="flex flex-col leading-tight min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs sm:text-sm font-black uppercase text-white truncate">
                  {save.playerName}
                </span>
                {hasCyberCrownBadge && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-300/60 text-amber-200 text-[10px] font-black uppercase">
                    <Award className="w-3 h-3" />
                    Cyber Crown ×{Math.max(1, crownsCount)}
                  </span>
                )}
              </div>
              <span className="text-[11px] text-slate-400 truncate">
                {authUser
                  ? `Verified Runner (${authUser.email ?? authUser.displayName ?? 'Google'})`
                  : 'Guest Mode · Sign in with Google to compete & claim jackpots'}
              </span>
            </div>
          </div>

          {authUser ? (
            <button
              type="button"
              onClick={onSignOut}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 border border-slate-600 text-slate-200 text-xs font-bold uppercase cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          ) : (
            <button
              type="button"
              data-testid="turf-google-signin-btn"
              onClick={onSignIn}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-gradient-to-r from-cyan-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 text-slate-950 text-xs font-black uppercase tracking-wide cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In with Google</span>
            </button>
          )}
        </div>

        {/* Previous Day Winner Claim Jackpot CTA */}
        {canClaimYesterdayJackpot && previousArchive && (
          <div className="rounded-xl bg-gradient-to-r from-amber-500/25 via-purple-600/25 to-cyan-500/25 border-2 border-amber-300 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-6 h-6 text-amber-300 shrink-0" />
              <div>
                <div className="text-xs sm:text-sm font-black uppercase text-amber-200">
                  Yesterday&apos;s Sector Champion ({previousArchive.dayKey})!
                </div>
                <div className="text-[11px] font-bold text-slate-200">
                  Won with {previousArchive.highScore.toLocaleString()}m · +Cyber Crown Badge Ready
                </div>
              </div>
            </div>
            <button
              type="button"
              data-testid="claim-jackpot-btn"
              disabled={claimingJackpot}
              onClick={onClaimJackpot}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-300 via-yellow-300 to-amber-400 hover:brightness-105 text-slate-950 font-black text-xs sm:text-sm uppercase tracking-wider shadow-[0_0_24px_rgba(250,204,21,0.5)] cursor-pointer shrink-0"
            >
              {claimingJackpot ? 'CLAIMING...' : 'CLAIM 5,000 COINS JACKPOT'}
            </button>
          </div>
        )}

        {claimFeedback && (
          <div className="px-3.5 py-2 rounded-lg bg-emerald-500/20 border border-emerald-400/60 text-emerald-200 text-xs font-bold uppercase tracking-wide text-center">
            {claimFeedback}
          </div>
        )}

        {/* Current Sector King Spotlight + Live 24-Hour Countdown */}
        <div className="grid grid-cols-1 sm:grid-cols-[1.4fr_1fr] gap-3">
          <div className="rounded-xl bg-gradient-to-br from-[#0d193d] via-[#1c1146] to-[#0d2239] border border-amber-300/60 p-3.5 flex items-center gap-3 shadow-[0_0_24px_rgba(250,204,21,0.14)]">
            <div className="relative shrink-0">
              <PlayerAvatarSvg className="w-14 h-14" avatarStyle={sectorKing.kingAvatar} />
              <div className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-amber-400 border border-slate-950 flex items-center justify-center">
                <Crown className="w-3.5 h-3.5 text-slate-950" />
              </div>
            </div>

            <div className="flex flex-col min-w-0">
              <span className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                Current Sector King
              </span>
              <span
                data-testid="sector-king-name"
                className="text-base sm:text-lg font-black uppercase tracking-wide text-white truncate"
              >
                {sectorKing.kingUid ? sectorKing.kingName : 'CROWN OPEN TODAY'}
              </span>
              <div className="flex items-center gap-2.5 text-xs font-extrabold tabular-nums mt-0.5">
                <span data-testid="sector-king-score" className="text-cyan-300">
                  {sectorKing.kingScore > 0
                    ? `${Math.round(sectorKing.kingScore).toLocaleString()}m`
                    : 'Beat 150m Target'}
                </span>
                {sectorKing.kingTopSpeed > 0 && (
                  <span className="flex items-center gap-1 text-purple-300">
                    <Gauge className="w-3.5 h-3.5" />
                    {Math.round(sectorKing.kingTopSpeed)} km/h
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-[#090f24]/95 border border-cyan-400/45 p-3.5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-cyan-300">
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                Jackpot Payout In
              </span>
              <span className="text-slate-400">UTC 00:00</span>
            </div>
            <div
              data-testid="turf-countdown"
              className="text-2xl font-black tracking-widest text-white tabular-nums my-1"
            >
              {countdown}
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase text-amber-300">
              <CoinSvgIcon className="w-4 h-4" />
              <span>5,000 Coins + Cyber Crown</span>
            </div>
          </div>
        </div>

        {/* Top 10 Runners List */}
        <div className="rounded-xl bg-[#070c1e]/95 border border-slate-700/80 overflow-hidden">
          <div className="flex items-center justify-between px-3.5 py-2 border-b border-slate-800 text-[11px] font-black uppercase tracking-wider text-slate-300">
            <span className="flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-amber-300" />
              Today&apos;s Top 10 Runners ({sectorKing.sectorName})
            </span>
            <span className="text-cyan-300">Distance · Top Speed</span>
          </div>

          {topRuns.length === 0 ? (
            <div className="px-4 py-6 text-center text-xs font-bold uppercase tracking-wide text-slate-400">
              No verified runs recorded yet today — Start a run and blast past 150m to claim the Crown!
            </div>
          ) : (
            <div className="divide-y divide-slate-800/80 max-h-60 overflow-y-auto">
              {topRuns.map((entry, idx) => {
                const isMe = authUser?.uid === entry.uid;
                const isFirst = idx === 0;
                return (
                  <div
                    key={`${entry.uid}_${entry.dayKey}`}
                    className={`flex items-center justify-between px-3.5 py-2 text-xs ${
                      isFirst
                        ? 'bg-amber-400/10'
                        : isMe
                          ? 'bg-cyan-500/12'
                          : 'hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-6 text-center font-black tabular-nums ${
                          isFirst
                            ? 'text-amber-300'
                            : idx === 1
                              ? 'text-slate-200'
                              : idx === 2
                                ? 'text-orange-300'
                                : 'text-slate-500'
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <PlayerAvatarSvg className="w-7 h-7 shrink-0" avatarStyle={entry.avatarId} />
                      <span className="font-extrabold uppercase text-white truncate">
                        {entry.playerName}
                        {isMe && <span className="ml-1.5 text-[10px] text-cyan-300">(YOU)</span>}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 tabular-nums shrink-0">
                      <span className="text-[11px] font-bold text-purple-300">
                        {Math.round(entry.topSpeed)} km/h
                      </span>
                      <span className="font-black text-cyan-300 min-w-[60px] text-right">
                        {Math.round(entry.highScore).toLocaleString()}m
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer Action */}
        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-xs font-black uppercase tracking-wider cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={onPlaySector}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-amber-300 hover:brightness-105 text-slate-950 text-xs sm:text-sm font-black uppercase tracking-wider cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Run For Crown</span>
          </button>
        </div>
      </div>
    </div>
  );
}
