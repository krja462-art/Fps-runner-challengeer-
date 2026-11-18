import React, { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { RefreshCw, UserPlus, Wifi, X } from 'lucide-react';
import {
  computeTeamSummary,
  formatCountdownClock,
  SQUAD_SLOTS,
  type SquadMatchState,
  type SquadRunner,
  type SquadSlot,
  type SquadTeamId,
} from '../game/squadMatch';
import type { DifficultyId, PersistentSaveData } from '../game/types';
import { AVATAR_PORTRAITS, GoogleMarkSvg } from './GameIcons';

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

const PORTRAIT_FILTERS = [
  'none',
  'hue-rotate(-14deg) saturate(1.15)',
  'hue-rotate(18deg) saturate(1.18)',
  'hue-rotate(150deg) saturate(1.1)',
  'hue-rotate(-36deg) contrast(1.06)',
  'hue-rotate(38deg) contrast(1.05)',
  'hue-rotate(195deg) saturate(1.15)',
  'hue-rotate(-55deg) saturate(1.15)',
];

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
  const [imgErr, setImgErr] = useState(false);
  const googleSrc =
    member.isLocalPlayer && save.avatarSource === 'google' && save.photoUrl ? save.photoUrl : '';
  const src = googleSrc && !imgErr ? googleSrc : AVATAR_PORTRAITS[member.avatarId];

  useEffect(() => {
    setImgErr(false);
  }, [googleSrc]);

  const customFilter =
    member.isLocalPlayer || googleSrc
      ? undefined
      : PORTRAIT_FILTERS[variantIndex % PORTRAIT_FILTERS.length];

  return (
    <div
      className={`relative w-11 h-11 sm:w-14 sm:h-14 rounded-lg overflow-hidden border shrink-0 bg-[#081024] ${
        member.isLocalPlayer
          ? 'border-amber-300'
          : mirrored
            ? 'border-rose-400/75'
            : 'border-cyan-400/75'
      }`}
    >
      <img
        src={src}
        alt={member.playerName}
        referrerPolicy="no-referrer"
        onError={() => setImgErr(true)}
        style={{ filter: customFilter }}
        className={`w-full h-full object-cover object-top select-none ${
          mirrored ? '-scale-x-100' : ''
        }`}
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
  const launchFnRef = useRef(onLaunchMatch);
  launchFnRef.current = onLaunchMatch;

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
        const go = window.setTimeout(() => launchFnRef.current(), 220);
        return () => window.clearTimeout(go);
      }
      return undefined;
    }
    const tick = window.setTimeout(() => {
      setCountdownSec((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearTimeout(tick);
  }, [hasRealOpponent, connectingRoom, countdownSec]);

  const triggerLaunch = () => {
    if (launchedRef.current) return;
    launchedRef.current = true;
    launchFnRef.current();
  };

  const progressPct = hasRealOpponent
    ? Math.round(((COUNTDOWN_START_SEC - countdownSec) / COUNTDOWN_START_SEC) * 65 + 35)
    : isVerifiedOnline
      ? Math.max(18, Math.round((totalRealPlayers / 8) * 35))
      : 10;

  const renderUserSideSlot = (slot: SquadSlot, idx: number) => {
    const member = userSummary.members.find((m) => m.slot === slot);

    if (!member) {
      return (
        <div key={`${roster.userTeam}_${slot}`} className="relative">
          <button
            type="button"
            data-testid={`slot-${roster.userTeam}-${slot}`}
            onClick={() => onSelectTeamSlot(roster.userTeam, slot)}
            className="relative w-full flex items-center gap-2 sm:gap-2.5 px-2 py-2 sm:px-2.5 sm:py-2.5 rounded-xl border border-dashed border-cyan-500/40 bg-[#081022]/85 hover:border-cyan-300/80 hover:bg-[#0d1933]/90 text-left transition-colors cursor-pointer"
          >
            <span className="absolute -top-1.5 -left-1.5 px-1.5 py-0.5 rounded bg-[#0e203d] border border-cyan-400/50 text-cyan-200 text-[9px] sm:text-[10px] font-black leading-none tabular-nums">
              #{slot}
            </span>
            <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-lg border border-cyan-500/30 bg-[#060c1a] flex items-center justify-center shrink-0">
              <UserPlus className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-400/60" />
            </div>
            <div className="flex-1 min-w-0 leading-tight">
              <span className="block text-[10px] sm:text-xs font-black uppercase tracking-wider text-slate-300 truncate">
                OPEN SLOT
              </span>
              <span className="block text-[9px] sm:text-[11px] font-bold uppercase text-cyan-300/75 truncate mt-0.5">
                {isVerifiedOnline ? 'WAITING FOR PLAYER' : 'TAP TO MOVE HERE'}
              </span>
            </div>
          </button>
        </div>
      );
    }

    const isGoldCard = member.isLocalPlayer;
    const occupiedByOtherHuman = !member.isLocalPlayer;

    return (
      <div key={`${member.team}_${member.slot}`} className="relative">
        <button
          type="button"
          disabled={occupiedByOtherHuman}
          data-testid={`slot-${member.team}-${member.slot}`}
          onClick={() => onSelectTeamSlot(member.team, member.slot)}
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

          {isGoldCard && (
            <span className="absolute -top-1 right-2 px-1.5 py-0.5 rounded-b bg-amber-400 text-slate-950 text-[8px] sm:text-[9px] font-black tracking-wider shadow">
              MVP
            </span>
          )}

          <RunnerPortrait
            member={member}
            save={save}
            mirrored={false}
            variantIndex={idx}
          />

          <div className="flex-1 min-w-0 flex flex-col justify-center leading-tight">
            <span className="text-[11px] sm:text-sm font-black uppercase tracking-wide text-white truncate pr-4">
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

            <span
              className={`mt-1 text-[9px] sm:text-[11px] font-black uppercase tracking-wider truncate ${
                isGoldCard ? 'text-amber-300' : 'text-emerald-300'
              }`}
            >
              {isGoldCard ? member.badgeLabel : 'ONLINE PLAYER'}
            </span>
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

  const renderOpponentSideSlot = (slot: SquadSlot, idx: number) => {
    const member = oppSummary.members.find((m) => m.slot === slot);

    if (!member) {
      return (
        <div key={`${oppTeamId}_${slot}`} className="relative">
          <button
            type="button"
            data-testid={`slot-${oppTeamId}-${slot}`}
            onClick={() => onSelectTeamSlot(oppTeamId, slot)}
            className="relative w-full flex items-center justify-end gap-2 sm:gap-2.5 px-2 py-2 sm:px-2.5 sm:py-2.5 rounded-xl border border-dashed border-rose-500/40 bg-[#140a1d]/85 hover:border-rose-400/80 hover:bg-[#1f0e2c]/90 text-right transition-colors cursor-pointer"
          >
            <span className="absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded bg-[#2a0e1d] border border-rose-400/50 text-rose-200 text-[9px] sm:text-[10px] font-black leading-none tabular-nums">
              #{slot}
            </span>
            <div className="flex-1 min-w-0 leading-tight">
              <span className="block text-[10px] sm:text-xs font-black uppercase tracking-wider text-slate-300 truncate">
                OPEN SLOT
              </span>
              <span className="block text-[9px] sm:text-[11px] font-bold uppercase text-rose-300/75 truncate mt-0.5">
                {isVerifiedOnline ? 'FINDING OPPONENT' : 'TAP TO SWITCH SIDE'}
              </span>
            </div>
            <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-lg border border-rose-500/30 bg-[#0d0714] flex items-center justify-center shrink-0">
              <UserPlus className="w-4 h-4 sm:w-5 sm:h-5 text-rose-400/60" />
            </div>
          </button>
        </div>
      );
    }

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

            <span className="mt-1 text-[9px] sm:text-[11px] font-black uppercase tracking-wider truncate text-emerald-300">
              ONLINE PLAYER
            </span>
          </div>

          <RunnerPortrait
            member={member}
            save={save}
            mirrored={true}
            variantIndex={idx + 4}
          />
        </div>

        {isLeader && (
          <span className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded bg-rose-500 text-white text-[9px] sm:text-[10px] font-black uppercase tracking-widest shadow">
            LEADER
          </span>
        )}
      </div>
    );
  };

  const formattedClock = formatCountdownClock(countdownSec);

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col justify-between bg-[#050816]/88 px-2.5 py-2.5 sm:px-6 sm:py-4 overflow-y-auto"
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
              RGM - REAL ONLINE VS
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
                onClick={onCancel}
                aria-label="Cancel Matchmaking"
                className="w-8 h-8 rounded-lg bg-slate-800/95 hover:bg-slate-700 border border-slate-600/70 text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="text-center">
            <p className="font-black uppercase tracking-wider text-base sm:text-2xl text-white drop-shadow-[0_3px_10px_rgba(0,0,0,0.9)] leading-none">
              CYBER DOWNTOWN - BATTLE
            </p>
            <div className="mt-1 flex items-center justify-between gap-2 px-1">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                <Wifi className="w-3 h-3" />
                {isVerifiedOnline
                  ? roster.matchId
                    ? `REAL ROOM · ${totalRealPlayers}/8 ONLINE`
                    : 'CONNECTING ROOM...'
                  : 'REAL PLAYERS ONLY (NO BOTS)'}
              </span>
              <span className="text-[10px] sm:text-xs font-extrabold uppercase tracking-widest text-slate-300">
                4v4 | {difficulty.toUpperCase()}
              </span>
            </div>
          </div>
        </div>

        {/* Column Labels + 4v4 Real-Player Slots with Center VS Bolt */}
        <div className="flex-1 flex flex-col justify-center">
          <div className="grid grid-cols-2 gap-6 sm:gap-10 mb-2 px-1">
            <span className="text-left text-xs sm:text-base font-black uppercase tracking-wider text-cyan-300 drop-shadow-[0_0_8px_rgba(34,211,238,0.5)]">
              YOUR TEAM ({userSummary.totalCount}/4)
            </span>
            <span className="text-right text-xs sm:text-base font-black uppercase tracking-wider text-rose-400 drop-shadow-[0_0_8px_rgba(244,63,94,0.5)]">
              OPPONENTS ({oppSummary.totalCount}/4)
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

            <div className="flex flex-col gap-3 sm:gap-3.5">
              {SQUAD_SLOTS.map((slot, idx) => renderUserSideSlot(slot, idx))}
            </div>

            <div className="flex flex-col gap-3 sm:gap-3.5">
              {SQUAD_SLOTS.map((slot, idx) => renderOpponentSideSlot(slot, idx))}
            </div>
          </div>
        </div>

        {/* Bottom Honest Online Status & Launch Actions */}
        <div className="flex flex-col items-center gap-2 pb-1">
          <div className="text-center leading-tight">
            <p className="text-xs sm:text-base font-black uppercase tracking-wider text-amber-300 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
              {hasRealOpponent
                ? 'REAL OPPONENT MATCHED · STARTING IN...'
                : isVerifiedOnline
                  ? 'SEARCHING FOR REAL ONLINE PLAYERS...'
                  : 'GOOGLE LOGIN REQUIRED FOR REAL-USER 4V4'}
            </p>
            <p className="text-[11px] sm:text-sm font-extrabold uppercase tracking-wider text-slate-200">
              {hasRealOpponent
                ? `${userSummary.totalCount}v${oppSummary.totalCount} LIVE MATCH READY`
                : isVerifiedOnline
                  ? 'NO AI BOTS · MATCH STARTS WHEN AN OPPONENT JOINS'
                  : 'PLAY SOLO PRACTICE NOW OR SIGN IN TO MATCH ONLINE'}
            </p>
          </div>

          {hasRealOpponent ? (
            <button
              type="button"
              data-testid="launch-squad-match-btn"
              data-start="true"
              onClick={triggerLaunch}
              className="w-full max-w-md py-2 sm:py-2.5 rounded-2xl bg-gradient-to-b from-[#0b69b8] to-[#083c7a] hover:from-[#1279ce] hover:to-[#0a4992] active:scale-[0.99] border-2 border-amber-400 shadow-[0_0_24px_rgba(251,191,36,0.42),0_0_24px_rgba(14,165,233,0.4)] flex items-center justify-center gap-3 cursor-pointer transition-transform"
            >
              <span className="text-xl sm:text-2xl font-black tracking-widest text-white tabular-nums">
                START NOW · {formattedClock}
              </span>
            </button>
          ) : isVerifiedOnline ? (
            <div className="w-full max-w-md grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="refresh-matchmaking-btn"
                disabled={connectingRoom}
                onClick={onRefreshSearch}
                className="py-2.5 px-3 rounded-xl bg-[#0e203d] hover:bg-[#152d54] disabled:opacity-60 border border-cyan-400/60 text-cyan-200 font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${connectingRoom ? 'animate-spin' : ''}`} />
                <span>{connectingRoom ? 'Scanning...' : 'Scan Rooms'}</span>
              </button>
              <button
                type="button"
                data-testid="launch-squad-match-btn"
                data-start="true"
                onClick={triggerLaunch}
                className="py-2.5 px-3 rounded-xl bg-gradient-to-b from-[#0b69b8] to-[#083c7a] hover:from-[#1279ce] hover:to-[#0a4992] border-2 border-amber-400 text-white font-black text-xs sm:text-sm uppercase tracking-wider cursor-pointer"
              >
                Solo Practice
              </button>
            </div>
          ) : (
            <div className="w-full max-w-md grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="matchmaking-google-btn"
                onClick={onSignIn}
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
                className="py-2.5 px-3 rounded-xl bg-gradient-to-b from-[#0b69b8] to-[#083c7a] hover:from-[#1279ce] hover:to-[#0a4992] border-2 border-amber-400 text-white font-black text-xs sm:text-sm uppercase tracking-wider cursor-pointer"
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
              REAL ONLINE MATCHMAKING · ZERO AI BOTS
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
