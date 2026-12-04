import React, { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { RefreshCw, Wifi, X } from 'lucide-react';
import { soundEngine } from '../game/audio';
import { AVATAR_FRAMES, AVATAR_ITEMS } from '../game/avatarCatalog';
import {
  computeRunnerLevel,
  computeTeamSummary,
  formatCountdownClock,
  type SquadMatchState,
  type SquadRunner,
  type SquadSlot,
  type SquadTeamId,
} from '../game/squadMatch';
import type { DifficultyId, PersistentSaveData } from '../game/types';
import { GoogleMarkSvg, PlayerAvatarSvg } from './GameIcons';
import { HardAchievementBadgeStrip } from './HardAchievementBadgeStrip';

interface SquadMatchModalProps {
  save: PersistentSaveData;
  roster: SquadMatchState;
  authUser: User | null;
  connectingRoom: boolean;
  difficulty: DifficultyId;
  onSelectTeamSlot: (team: SquadTeamId, slot: SquadSlot) => void;
  onLaunchMatch: () => void;
  onCancel: () => void;
  onSignIn: () => void;
  onRefreshSearch: () => void;
}

const COUNTDOWN_START_SEC = 5;

function RgShieldCrestSvg({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="rgCrestMetal" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="45%" stopColor="#94a3b8" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
        <linearGradient id="rgCrestInner" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#090d1b" />
        </linearGradient>
      </defs>
      <path
        d="M32 4 L54 14 L50 40 L32 58 L14 40 L10 14 Z"
        fill="url(#rgCrestInner)"
        stroke="url(#rgCrestMetal)"
        strokeWidth="3.2"
      />
      <path d="M18 22 H30 V28 H23 V31 H29 L31 40 H26 L24 34 H23 V40 H18 Z" fill="#f1f5f9" />
      <path d="M46 22 H35 V40 H46 V30 H40 V34 H42 V36 H39 V26 H46 Z" fill="#cbd5e1" />
    </svg>
  );
}

function resolveRivalVisual(seedKey: string, variantIndex: number): {
  avatarId: string;
  frameId: string;
} {
  let hash = variantIndex * 17;
  for (let i = 0; i < seedKey.length; i++) {
    hash = (hash * 31 + seedKey.charCodeAt(i)) >>> 0;
  }
  return {
    avatarId: AVATAR_ITEMS[hash % AVATAR_ITEMS.length].id,
    frameId: AVATAR_FRAMES[(hash >>> 3) % AVATAR_FRAMES.length].id,
  };
}

function RunnerPortrait({
  member,
  save,
  mirrored,
  variantIndex,
}: {
  member: SquadRunner;
  save: PersistentSaveData;
  mirrored: boolean;
  variantIndex: number;
}) {
  if (member.isLocalPlayer) {
    return (
      <div className="relative w-11 h-11 sm:w-14 sm:h-14 shrink-0">
        <PlayerAvatarSvg
          className={`w-full h-full rounded-lg ${mirrored ? '-scale-x-100' : ''}`}
          avatarStyle={member.avatarId}
          avatarId={save.equippedAvatarId}
          frameId={save.equippedAvatarFrameId}
          photoUrl={save.avatarSource === 'google' ? save.photoUrl : ''}
        />
      </div>
    );
  }

  const visual = resolveRivalVisual(member.id || member.playerName, variantIndex);

  return (
    <div className="relative w-11 h-11 sm:w-14 sm:h-14 shrink-0">
      <PlayerAvatarSvg
        className={`w-full h-full rounded-lg ${mirrored ? '-scale-x-100' : ''}`}
        avatarStyle={member.avatarId}
        avatarId={visual.avatarId}
        frameId={visual.frameId}
      />
    </div>
  );
}

export function SquadMatchModal({
  save,
  roster,
  authUser,
  connectingRoom,
  difficulty,
  onSelectTeamSlot,
  onLaunchMatch,
  onCancel,
  onSignIn,
  onRefreshSearch,
}: SquadMatchModalProps) {
  const userSummary = computeTeamSummary(roster.runners, roster.userTeam);
  const oppTeamId: SquadTeamId = roster.userTeam === 'alpha' ? 'bravo' : 'alpha';
  const oppSummary = computeTeamSummary(roster.runners, oppTeamId);

  const isVerifiedOnline = Boolean(authUser && authUser.emailVerified);
  const hasRealOpponent = oppSummary.totalCount >= 1;
  const totalRealPlayers = roster.runners.length;

  const [countdownSec, setCountdownSec] = useState(COUNTDOWN_START_SEC);
  const launchedRef = useRef(false);
  const prevHasOpponentRef = useRef(hasRealOpponent);
  const launchFnRef = useRef(onLaunchMatch);
  launchFnRef.current = onLaunchMatch;

  // Play matchmaking arena entry SFX when modal opens
  useEffect(() => {
    soundEngine.playMatchmakingOpen();
  }, []);

  // Periodic subtle radar ping while actively searching for a real online 1v1 opponent
  useEffect(() => {
    if (!isVerifiedOnline || hasRealOpponent || connectingRoom) return undefined;
    const radarTimer = window.setInterval(() => {
      soundEngine.playMatchmakingRadarPing();
    }, 2600);
    return () => window.clearInterval(radarTimer);
  }, [isVerifiedOnline, hasRealOpponent, connectingRoom]);

  // Play opponent-found chime when a real rival joins the match
  useEffect(() => {
    if (hasRealOpponent && !prevHasOpponentRef.current) {
      soundEngine.playOpponentFound();
    }
    prevHasOpponentRef.current = hasRealOpponent;
  }, [hasRealOpponent]);

  useEffect(() => {
    launchedRef.current = false;
    setCountdownSec(COUNTDOWN_START_SEC);
  }, [roster.matchId]);

  // Countdown starts ONLY once at least one real online opponent joins the opposite team
  useEffect(() => {
    if (!hasRealOpponent || connectingRoom) {
      setCountdownSec(COUNTDOWN_START_SEC);
      return undefined;
    }
    if (countdownSec <= 0) {
      if (!launchedRef.current) {
        launchedRef.current = true;
        soundEngine.playMatchCountdownTick(true);
        const go = window.setTimeout(() => launchFnRef.current(), 220);
        return () => window.clearTimeout(go);
      }
      return undefined;
    }
    if (countdownSec <= 3) {
      soundEngine.playMatchCountdownTick(false);
    }
    const tick = window.setTimeout(() => {
      setCountdownSec((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearTimeout(tick);
  }, [hasRealOpponent, connectingRoom, countdownSec]);

  const triggerLaunch = () => {
    if (launchedRef.current) return;
    launchedRef.current = true;
    soundEngine.playMatchCountdownTick(true);
    launchFnRef.current();
  };

  const handleCancelClick = () => {
    soundEngine.playUiBack();
    onCancel();
  };

  const handleRefreshClick = () => {
    soundEngine.playUiClick();
    onRefreshSearch();
  };

  const handleSignInClick = () => {
    soundEngine.playUiClick();
    onSignIn();
  };

  const progressPct = hasRealOpponent
    ? Math.round(((COUNTDOWN_START_SEC - countdownSec) / COUNTDOWN_START_SEC) * 60 + 40)
    : isVerifiedOnline
      ? Math.max(25, Math.round((totalRealPlayers / 2) * 45))
      : 15;

  const renderUserCard = (member: SquadRunner, idx: number) => {
    const isGoldCard = member.isLocalPlayer;
    const occupiedByOtherHuman = !member.isLocalPlayer;

    return (
      <div key={`${member.team}_${member.slot}`} className="relative">
        <button
          type="button"
          disabled={occupiedByOtherHuman}
          data-testid={`slot-${member.team}-${member.slot}`}
          onClick={() => {
            soundEngine.playUiClick();
            onSelectTeamSlot(member.team, member.slot);
          }}
          className={`relative w-full flex items-center gap-2 sm:gap-2.5 px-2 pt-1.5 sm:px-2.5 sm:pt-2 rounded-xl border text-left transition-colors ${
            isGoldCard
              ? 'pb-3 sm:pb-3.5 bg-[#121933]/96 border-amber-400 shadow-[0_0_18px_rgba(251,191,36,0.42)]'
              : 'pb-1.5 sm:pb-2 bg-[#0b132b]/95 border-cyan-400/75 shadow-[0_0_12px_rgba(34,211,238,0.22)]'
          } ${occupiedByOtherHuman ? 'cursor-default' : 'cursor-pointer'}`}
        >
          <span
            className={`absolute -top-1.5 -left-1.5 px-1.5 py-0.5 rounded text-[9px] sm:text-[10px] font-black leading-none tabular-nums shadow ${
              isGoldCard ? 'bg-amber-400 text-slate-950' : 'bg-[#0e203d] border border-cyan-400/70 text-cyan-200'
            }`}
          >
            #{member.slot}
          </span>

          <RunnerPortrait
            member={member}
            save={save}
            mirrored={false}
            variantIndex={idx}
          />

          <div className="flex-1 min-w-0 flex flex-col justify-center leading-tight">
            <span className="text-[11px] sm:text-sm font-black uppercase tracking-wide text-white truncate pr-2">
              {member.playerName}
            </span>
            <span className="text-[10px] sm:text-xs font-extrabold text-cyan-300 tabular-nums mt-0.5">
              LVL. {member.level} · {member.title}
            </span>

            <div className="w-full h-1.5 rounded-full bg-[#061126] overflow-hidden mt-1 border border-cyan-400/20">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-sky-300"
                style={{ width: `${Math.round(member.powerRatio * 100)}%` }}
              />
            </div>

            <div className="mt-1 flex items-center justify-between gap-1.5">
              <span
                className={`text-[9px] sm:text-[11px] font-black uppercase tracking-wider truncate ${
                  isGoldCard ? 'text-amber-300' : 'text-emerald-300'
                }`}
              >
                {isGoldCard ? member.badgeLabel : 'ONLINE PLAYER'}
              </span>
              <HardAchievementBadgeStrip
                metrics={
                  isGoldCard
                    ? {
                        level: member.level,
                        bestDistance: save.bestDistance,
                        totalDistance: save.totalDistance,
                        matchesWon: save.matchesWon,
                      }
                    : {
                        level: member.level,
                        bestDistance: Math.max(member.distance, member.level * 220),
                      }
                }
                size="xs"
              />
            </div>
          </div>
        </button>

        {isGoldCard && (
          <span className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[9px] sm:text-[10px] font-black uppercase tracking-widest shadow">
            YOU
          </span>
        )}
      </div>
    );
  };

  const renderOpponentCard = (member: SquadRunner, idx: number) => {
    const isLeader = member.slot === 1;

    return (
      <div key={`${member.team}_${member.slot}`} className="relative">
        <div
          data-testid={`slot-${member.team}-${member.slot}`}
          className={`relative w-full flex items-center justify-end gap-2 sm:gap-2.5 px-2 pt-1.5 sm:px-2.5 sm:pt-2 rounded-xl border text-right bg-[#150c21]/95 border-rose-500/80 shadow-[0_0_14px_rgba(244,63,94,0.28)] ${
            isLeader ? 'pb-3 sm:pb-3.5' : 'pb-1.5 sm:pb-2'
          }`}
        >
          <span
            className={`absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded text-[9px] sm:text-[10px] font-black leading-none tabular-nums shadow ${
              isLeader
                ? 'bg-rose-500 text-white'
                : 'bg-[#2a0e1d] border border-rose-400/70 text-rose-200'
            }`}
          >
            #{member.slot}
          </span>

          <div className="flex-1 min-w-0 flex flex-col items-end justify-center leading-tight">
            <span className="text-[11px] sm:text-sm font-black uppercase tracking-wide text-white truncate max-w-full pl-2">
              {member.playerName}
            </span>
            <span className="text-[10px] sm:text-xs font-extrabold text-amber-300 tabular-nums mt-0.5">
              LVL. {member.level} · {member.title}
            </span>

            <div className="w-full h-1.5 rounded-full bg-[#240a16] overflow-hidden mt-1 border border-rose-400/20 flex justify-end">
              <div
                className="h-full rounded-full bg-gradient-to-l from-rose-500 to-orange-400"
                style={{ width: `${Math.round(member.powerRatio * 100)}%` }}
              />
            </div>

            <div className="mt-1 flex items-center justify-end gap-1.5">
              <HardAchievementBadgeStrip
                metrics={{
                  level: member.level,
                  bestDistance: Math.max(member.distance, member.level * 220),
                }}
                size="xs"
              />
              <span className="text-[9px] sm:text-[11px] font-black uppercase tracking-wider truncate text-emerald-300">
                ONLINE RIVAL
              </span>
            </div>
          </div>

          <RunnerPortrait
            member={member}
            save={save}
            mirrored={true}
            variantIndex={idx + 4}
          />
        </div>

        <span className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded bg-rose-500 text-white text-[9px] sm:text-[10px] font-black uppercase tracking-widest shadow">
          RIVAL
        </span>
      </div>
    );
  };

  const formattedClock = formatCountdownClock(countdownSec);

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col justify-between bg-[#050816]/88 px-2.5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(3rem,calc(env(safe-area-inset-bottom)+1.5rem))] sm:px-6 sm:py-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="squad-match-title"
    >
      <div className="w-full max-w-2xl mx-auto flex-1 flex flex-col justify-between gap-2 sm:gap-3">
        {/* Top Row: Crest + Header + Live Status Timer & Cancel */}
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2">
            <RgShieldCrestSvg className="w-9 h-9 sm:w-11 sm:h-11 shrink-0 drop-shadow-[0_2px_10px_rgba(34,211,238,0.3)]" />

            <h2
              id="squad-match-title"
              className="text-center font-black uppercase tracking-wider text-sm sm:text-2xl text-slate-100 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] leading-tight"
            >
              RGM - 1V1 ONLINE DUEL
            </h2>

            <div className="flex items-center gap-1.5 shrink-0">
              <div
                data-testid="matchmaking-top-timer"
                className="px-2.5 py-1 rounded-lg bg-[#08132b] border border-cyan-400/65 text-cyan-200 font-black text-xs sm:text-base tracking-widest tabular-nums shadow-[0_0_12px_rgba(34,211,238,0.28)]"
              >
                {hasRealOpponent ? formattedClock : isVerifiedOnline ? 'LIVE' : 'GUEST'}
              </div>
              <button
                type="button"
                data-testid="cancel-matchmaking-btn"
                onClick={handleCancelClick}
                aria-label="Cancel Matchmaking"
                className="w-8 h-8 rounded-lg bg-slate-800/95 hover:bg-slate-700 border border-slate-600/70 text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="text-center">
            <p className="font-black uppercase tracking-wider text-base sm:text-2xl text-white drop-shadow-[0_3px_10px_rgba(0,0,0,0.9)] leading-none">
              CYBER DOWNTOWN - 1V1 DUEL
            </p>
            <div className="mt-1 flex items-center justify-between gap-2 px-1">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                <Wifi className="w-3 h-3" />
                {isVerifiedOnline
                  ? roster.matchId
                    ? `1V1 ROOM · ${totalRealPlayers}/2 PLAYERS`
                    : 'CONNECTING 1V1 ROOM...'
                  : '1V1 ONLINE MATCHMAKING'}
              </span>
              <span className="text-[10px] sm:text-xs font-extrabold uppercase tracking-widest text-slate-300">
                1V1 | LVL {computeRunnerLevel(save.totalDistance)} · {difficulty.toUpperCase()}
              </span>
            </div>
          </div>
        </div>

        {/* Column Labels + 1v1 Duel Slots with Center VS Bolt */}
        <div className="flex-1 flex flex-col justify-center">
          <div className="grid grid-cols-2 gap-6 sm:gap-10 mb-2 px-1">
            <span className="text-left text-xs sm:text-base font-black uppercase tracking-wider text-cyan-300 drop-shadow-[0_0_8px_rgba(34,211,238,0.5)]">
              YOU ({userSummary.totalCount}/1)
            </span>
            <span className="text-right text-xs sm:text-base font-black uppercase tracking-wider text-rose-400 drop-shadow-[0_0_8px_rgba(244,63,94,0.5)]">
              OPPONENT ({oppSummary.totalCount}/1)
            </span>
          </div>

          <div className="relative grid grid-cols-2 gap-6 sm:gap-10 items-stretch">
            <div
              className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 flex flex-col items-center justify-center z-10"
              aria-hidden="true"
            >
              <div className="w-[3px] flex-1 bg-gradient-to-b from-cyan-400/15 via-cyan-300 to-white shadow-[0_0_14px_rgba(34,211,238,0.85)]" />
              <div className="relative my-1 flex items-center justify-center">
                <div className="px-2 py-1 rounded-xl bg-[#070d20]/95 border border-slate-500/40 shadow-[0_0_24px_rgba(56,189,248,0.5)] flex items-center select-none">
                  <span className="text-2xl sm:text-4xl font-black italic tracking-tighter text-cyan-300 drop-shadow-[0_0_12px_rgba(34,211,238,0.9)]">
                    V
                  </span>
                  <span className="text-2xl sm:text-4xl font-black italic tracking-tighter text-rose-400 drop-shadow-[0_0_12px_rgba(244,63,94,0.9)] -ml-1">
                    S
                  </span>
                </div>
              </div>
              <div className="w-[3px] flex-1 bg-gradient-to-t from-rose-500/15 via-rose-400 to-white shadow-[0_0_14px_rgba(244,63,94,0.85)]" />
            </div>

            <div className="flex flex-col gap-3 sm:gap-3.5 justify-center min-h-[112px]">
              {userSummary.members.map((member, idx) => renderUserCard(member, idx))}
            </div>

            <div className="flex flex-col gap-3 sm:gap-3.5 justify-center min-h-[112px]">
              {oppSummary.members.length > 0 ? (
                oppSummary.members.map((member, idx) => renderOpponentCard(member, idx))
              ) : (
                <div
                  data-testid="matchmaking-searching-opponents"
                  className="w-full px-3 py-4 rounded-xl border border-rose-400/35 bg-[#140a1d]/75 flex flex-col items-center justify-center text-center gap-1.5"
                >
                  <RefreshCw className="w-5 h-5 text-rose-300 animate-spin" />
                  <span className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-white">
                    FINDING OPPONENT...
                  </span>
                  <span className="text-[9px] sm:text-[11px] font-semibold text-rose-200/80">
                    Your 1v1 rival appears automatically when matched
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Online Status & Launch Actions */}
        <div className="flex flex-col items-center gap-2 pb-1">
          <div className="text-center leading-tight">
            <p className="text-xs sm:text-base font-black uppercase tracking-wider text-amber-300 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
              {hasRealOpponent
                ? '1V1 OPPONENT MATCHED · STARTING IN...'
                : isVerifiedOnline
                  ? 'SEARCHING FOR 1V1 OPPONENT...'
                  : 'GOOGLE LOGIN REQUIRED FOR 1V1 ONLINE'}
            </p>
            <p className="text-[11px] sm:text-sm font-extrabold uppercase tracking-wider text-slate-200">
              {hasRealOpponent
                ? '1V1 HEAD-TO-HEAD DUEL READY'
                : isVerifiedOnline
                  ? 'DUEL STARTS AUTOMATICALLY WHEN AN OPPONENT JOINS'
                  : 'PLAY SOLO PRACTICE NOW OR SIGN IN FOR 1V1 ONLINE'}
            </p>
          </div>

          {hasRealOpponent ? (
            <button
              type="button"
              data-testid="launch-squad-match-btn"
              data-start="true"
              onClick={triggerLaunch}
              className="w-full max-w-md py-2 sm:py-2.5 rounded-2xl bg-gradient-to-b from-[#ffe566] via-[#facc15] to-[#eab308] hover:from-[#fef08a] hover:via-[#fde047] hover:to-[#f59e0b] active:scale-[0.99] border-2 border-[#fef9c3] shadow-[0_0_24px_rgba(251,191,36,0.48)] flex items-center justify-center gap-3 cursor-pointer transition-transform"
            >
              <span className="text-xl sm:text-2xl font-black tracking-widest text-slate-950 tabular-nums">
                START 1V1 · {formattedClock}
              </span>
            </button>
          ) : isVerifiedOnline ? (
            <div className="w-full max-w-md grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="refresh-matchmaking-btn"
                disabled={connectingRoom}
                onClick={handleRefreshClick}
                className="py-2.5 px-3 rounded-xl bg-[#0e203d] hover:bg-[#152d54] disabled:opacity-60 border border-cyan-400/60 text-cyan-200 font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${connectingRoom ? 'animate-spin' : ''}`} />
                <span>{connectingRoom ? 'Scanning...' : 'Scan Match'}</span>
              </button>
              <button
                type="button"
                data-testid="launch-squad-match-btn"
                data-start="true"
                onClick={triggerLaunch}
                className="py-2.5 px-3 rounded-xl bg-gradient-to-b from-[#ffe566] via-[#facc15] to-[#eab308] hover:from-[#fef08a] hover:via-[#fde047] hover:to-[#f59e0b] border-2 border-[#fef9c3] text-slate-950 font-black text-xs sm:text-sm uppercase tracking-wider cursor-pointer"
              >
                Solo Practice
              </button>
            </div>
          ) : (
            <div className="w-full max-w-md grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="matchmaking-google-btn"
                onClick={handleSignInClick}
                className="py-2.5 px-3 rounded-xl bg-white hover:bg-cyan-50 text-slate-950 font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <GoogleMarkSvg className="w-4 h-4 shrink-0" />
                <span>Google Sign-In</span>
              </button>
              <button
                type="button"
                data-testid="launch-squad-match-btn"
                data-start="true"
                onClick={triggerLaunch}
                className="py-2.5 px-3 rounded-xl bg-gradient-to-b from-[#ffe566] via-[#facc15] to-[#eab308] hover:from-[#fef08a] hover:via-[#fde047] hover:to-[#f59e0b] border-2 border-[#fef9c3] text-slate-950 font-black text-xs sm:text-sm uppercase tracking-wider cursor-pointer"
              >
                Solo Practice
              </button>
            </div>
          )}

          <div className="w-full max-w-xs flex flex-col items-center gap-1">
            <div className="w-full h-1 rounded-full bg-slate-800/90 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-sky-300 to-amber-300 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="text-[9px] sm:text-[10px] font-semibold tracking-wider text-slate-400">
              LIVE 1V1 ONLINE MATCHMAKING
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
