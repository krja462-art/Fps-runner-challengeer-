import React, { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { X } from 'lucide-react';
import {
  computeTeamSummary,
  formatCountdownClock,
  type SquadMatchState,
  type SquadRunner,
  type SquadSlot,
  type SquadTeamId,
} from '../game/squadMatch';
import type { DifficultyId, PersistentSaveData } from '../game/types';
import { AVATAR_PORTRAITS } from './GameIcons';

interface SquadMatchModalProps {
  save: PersistentSaveData;
  roster: SquadMatchState;
  authUser: User | null;
  connectingRoom: boolean;
  difficulty: DifficultyId;
  onSelectTeamSlot: (team: SquadTeamId, slot: SquadSlot) => void;
  onLaunchMatch: () => void;
  onCancel: () => void;
}

const SEARCH_STEP_MS = 180;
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
      <path
        d="M46 22 H35 V40 H46 V30 H40 V34 H42 V36 H39 V26 H46 Z"
        fill="#cbd5e1"
      />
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
  locked,
  variantIndex,
}: {
  member: SquadRunner;
  save: PersistentSaveData;
  mirrored: boolean;
  locked: boolean;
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
        style={{
          filter: locked ? customFilter : 'brightness(0.42) saturate(0.4)',
        }}
        className={`w-full h-full object-cover object-top select-none transition-opacity duration-200 ${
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
}: SquadMatchModalProps) {
  const userSummary = computeTeamSummary(roster.runners, roster.userTeam);
  const oppTeamId: SquadTeamId = roster.userTeam === 'alpha' ? 'bravo' : 'alpha';
  const oppSummary = computeTeamSummary(roster.runners, oppTeamId);

  // Staggered online runner lock animation followed by automatic 00:05 -> 00:00 launch countdown
  const [lockedSlotsCount, setLockedSlotsCount] = useState(1);
  const [countdownSec, setCountdownSec] = useState(COUNTDOWN_START_SEC);
  const launchedRef = useRef(false);
  const launchFnRef = useRef(onLaunchMatch);
  launchFnRef.current = onLaunchMatch;

  useEffect(() => {
    launchedRef.current = false;
    setLockedSlotsCount(1);
    setCountdownSec(COUNTDOWN_START_SEC);
  }, [roster.matchId]);

  // Step through finding/locking the 7 other online runners
  useEffect(() => {
    if (lockedSlotsCount >= 8) return undefined;
    const timer = window.setTimeout(
      () => {
        setLockedSlotsCount((c) => Math.min(8, c + (connectingRoom && c >= 6 ? 0 : 1)));
      },
      SEARCH_STEP_MS,
    );
    return () => window.clearTimeout(timer);
  }, [lockedSlotsCount, connectingRoom]);

  // Once connectingRoom finishes and we paused at 6, lock remaining slots cleanly
  useEffect(() => {
    if (!connectingRoom && lockedSlotsCount >= 6 && lockedSlotsCount < 8) {
      const t = window.setTimeout(() => setLockedSlotsCount(8), 160);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [connectingRoom, lockedSlotsCount]);

  const allLocked = lockedSlotsCount >= 8 && !connectingRoom;

  // Automatic 00:05 -> 00:00 match start countdown once 8/8 runners locked
  useEffect(() => {
    if (!allLocked) return undefined;
    if (countdownSec <= 0) {
      if (!launchedRef.current) {
        launchedRef.current = true;
        const go = window.setTimeout(() => launchFnRef.current(), 240);
        return () => window.clearTimeout(go);
      }
      return undefined;
    }
    const tick = window.setTimeout(() => {
      setCountdownSec((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearTimeout(tick);
  }, [allLocked, countdownSec]);

  const triggerImmediateLaunch = () => {
    if (launchedRef.current) return;
    launchedRef.current = true;
    launchFnRef.current();
  };

  const progressPct = allLocked
    ? Math.round(((COUNTDOWN_START_SEC - countdownSec) / COUNTDOWN_START_SEC) * 65 + 35)
    : Math.round((lockedSlotsCount / 8) * 35);

  const renderUserSideCard = (member: SquadRunner, idx: number) => {
    const revealOrder = member.isLocalPlayer ? 0 : idx + 1;
    const isLocked = member.isLocalPlayer || lockedSlotsCount > revealOrder;
    const isGoldCard = member.isLocalPlayer;
    const occupiedByOtherHuman = member.isHuman && !member.isLocalPlayer;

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
              : 'pb-1.5 sm:pb-2 bg-[#0b132b]/95 border-cyan-400/75 hover:border-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.22)]'
          } ${occupiedByOtherHuman ? 'cursor-default' : 'cursor-pointer'}`}
        >
          {/* Corner Slot Tag (#1 - #4) */}
          <span
            className={`absolute -top-1.5 -left-1.5 px-1.5 py-0.5 rounded text-[9px] sm:text-[10px] font-black leading-none tabular-nums shadow ${
              isGoldCard ? 'bg-amber-400 text-slate-950' : 'bg-[#0e203d] border border-cyan-400/70 text-cyan-200'
            }`}
          >
            #{member.slot}
          </span>

          {/* Top-right MVP ribbon on User Card */}
          {isGoldCard && (
            <span className="absolute -top-1 right-2 px-1.5 py-0.5 rounded-b bg-amber-400 text-slate-950 text-[8px] sm:text-[9px] font-black tracking-wider shadow">
              MVP
            </span>
          )}

          {/* Left Portrait */}
          <RunnerPortrait
            member={member}
            save={save}
            mirrored={false}
            locked={isLocked}
            variantIndex={idx}
          />

          {/* Card Details */}
          <div className="flex-1 min-w-0 flex flex-col justify-center leading-tight">
            <span className="text-[11px] sm:text-sm font-black uppercase tracking-wide text-white truncate pr-4">
              {isLocked ? member.playerName : 'SEARCHING...'}
            </span>
            <span className="text-[10px] sm:text-xs font-extrabold text-cyan-300 tabular-nums mt-0.5">
              {isLocked ? `LVL. ${member.level}` : 'ONLINE SCAN'}
            </span>

            {/* Cyan Status Bar */}
            <div className="w-full h-1.5 rounded-full bg-[#061126] overflow-hidden mt-1 border border-cyan-400/20">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-sky-300 transition-all duration-300"
                style={{ width: `${isLocked ? Math.round(member.powerRatio * 100) : 28}%` }}
              />
            </div>

            <span
              className={`mt-1 text-[9px] sm:text-[11px] font-black uppercase tracking-wider truncate ${
                isGoldCard || member.badgeLabel.startsWith('STREAK')
                  ? 'text-amber-300'
                  : member.isHuman
                    ? 'text-emerald-300'
                    : 'text-cyan-300'
              }`}
            >
              {isLocked ? (member.isHuman && !member.isLocalPlayer ? 'ONLINE' : member.badgeLabel) : 'MATCHING...'}
            </span>
          </div>
        </button>

        {/* Bottom Overlapping Gold YOU Tab matching Reference Image */}
        {isGoldCard && (
          <span className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[9px] sm:text-[10px] font-black uppercase tracking-widest shadow">
            YOU
          </span>
        )}
      </div>
    );
  };

  const renderOpponentCard = (member: SquadRunner, idx: number) => {
    const revealOrder = idx + 3;
    const isLocked = lockedSlotsCount > revealOrder;
    const isLeader = member.slot === 1;
    const occupiedByOtherHuman = member.isHuman && !member.isLocalPlayer;

    return (
      <div key={`${member.team}_${member.slot}`} className="relative">
        <button
          type="button"
          disabled={occupiedByOtherHuman}
          data-testid={`slot-${member.team}-${member.slot}`}
          onClick={() => onSelectTeamSlot(member.team, member.slot)}
          className={`relative w-full flex items-center justify-end gap-2 sm:gap-2.5 px-2 pt-1.5 sm:px-2.5 sm:pt-2 rounded-xl border text-right transition-colors bg-[#150c21]/95 border-rose-500/80 hover:border-rose-400 shadow-[0_0_14px_rgba(244,63,94,0.28)] ${
            isLeader ? 'pb-3 sm:pb-3.5' : 'pb-1.5 sm:pb-2'
          } ${
            occupiedByOtherHuman ? 'cursor-default' : 'cursor-pointer'
          }`}
        >
          {/* Corner Slot Tag (#1 - #4) on top-right */}
          <span
            className={`absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded text-[9px] sm:text-[10px] font-black leading-none tabular-nums shadow ${
              isLeader
                ? 'bg-rose-500 text-white'
                : 'bg-[#2a0e1d] border border-rose-400/70 text-rose-200'
            }`}
          >
            #{member.slot}
          </span>

          {/* Card Details (Right-aligned) */}
          <div className="flex-1 min-w-0 flex flex-col items-end justify-center leading-tight">
            <span className="text-[11px] sm:text-sm font-black uppercase tracking-wide text-white truncate max-w-full pl-2">
              {isLocked ? member.playerName : 'SEARCHING...'}
            </span>
            <span className="text-[10px] sm:text-xs font-extrabold text-amber-300 tabular-nums mt-0.5">
              {isLocked ? `LVL. ${member.level}` : 'ONLINE SCAN'}
            </span>

            {/* Crimson Status Bar */}
            <div className="w-full h-1.5 rounded-full bg-[#240a16] overflow-hidden mt-1 border border-rose-400/20 flex justify-end">
              <div
                className="h-full rounded-full bg-gradient-to-l from-rose-500 to-orange-400 transition-all duration-300"
                style={{ width: `${isLocked ? Math.round(member.powerRatio * 100) : 28}%` }}
              />
            </div>

            <span
              className={`mt-1 text-[9px] sm:text-[11px] font-black uppercase tracking-wider truncate ${
                member.isHuman ? 'text-emerald-300' : 'text-rose-400'
              }`}
            >
              {isLocked ? (member.isHuman ? 'ONLINE' : member.badgeLabel) : 'MATCHING...'}
            </span>
          </div>

          {/* Right-side Mirrored Portrait */}
          <RunnerPortrait
            member={member}
            save={save}
            mirrored={true}
            locked={isLocked}
            variantIndex={idx + 4}
          />
        </button>

        {/* Bottom Overlapping Crimson LEADER Tab matching Reference Image */}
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
      className="fixed inset-0 z-30 flex flex-col justify-between bg-[#050816]/86 px-2.5 py-2.5 sm:px-6 sm:py-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="squad-match-title"
    >
      <div className="w-full max-w-2xl mx-auto flex-1 flex flex-col justify-between gap-2 sm:gap-3">
        {/* Top Row: Left RG Shield Crest + Center Metallic Header + Right Digital Timer & Cancel */}
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2">
            <RgShieldCrestSvg className="w-9 h-9 sm:w-11 sm:h-11 shrink-0 drop-shadow-[0_2px_10px_rgba(34,211,238,0.3)]" />

            <h2
              id="squad-match-title"
              className="text-center font-black uppercase tracking-wider text-sm sm:text-2xl text-slate-100 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] leading-tight"
            >
              RGM - MULTIPLAYER VS
            </h2>

            <div className="flex items-center gap-1.5 shrink-0">
              <div
                data-testid="matchmaking-top-timer"
                className="px-2.5 py-1 rounded-lg bg-[#08132b] border border-cyan-400/65 text-cyan-200 font-black text-sm sm:text-base tracking-widest tabular-nums shadow-[0_0_12px_rgba(34,211,238,0.28)]"
              >
                {allLocked ? formattedClock : 'SCAN'}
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
            <div className="mt-1 flex items-center justify-between sm:justify-end gap-2 px-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-300/90 sm:hidden">
                {authUser ? (roster.matchId ? 'ONLINE ROOM' : 'FIREBASE SYNC') : 'ONLINE ARENA'}
              </span>
              <span className="text-[10px] sm:text-xs font-extrabold uppercase tracking-widest text-slate-300">
                4v4 | METRO RUNNER | {difficulty.toUpperCase()}
              </span>
            </div>
          </div>
        </div>

        {/* Column Labels + 4v4 Split Cards with Vertical Center VS Bolt */}
        <div className="flex-1 flex flex-col justify-center">
          <div className="grid grid-cols-2 gap-6 sm:gap-10 mb-2 px-1">
            <span className="text-left text-xs sm:text-base font-black uppercase tracking-wider text-cyan-300 drop-shadow-[0_0_8px_rgba(34,211,238,0.5)]">
              YOUR TEAM
            </span>
            <span className="text-right text-xs sm:text-base font-black uppercase tracking-wider text-rose-400 drop-shadow-[0_0_8px_rgba(244,63,94,0.5)]">
              OPPONENTS
            </span>
          </div>

          <div className="relative grid grid-cols-2 gap-6 sm:gap-10 items-stretch">
            {/* Vertical Glowing Blue/Red Lightning Energy Beam + Center VS Emblem */}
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

            {/* Left Column: YOUR TEAM (#1-#4) */}
            <div className="flex flex-col gap-3.5 sm:gap-4">
              {userSummary.members.map((m, idx) => renderUserSideCard(m, idx))}
            </div>

            {/* Right Column: OPPONENTS (#1-#4) */}
            <div className="flex flex-col gap-3.5 sm:gap-4">
              {oppSummary.members.map((m, idx) => renderOpponentCard(m, idx))}
            </div>
          </div>
        </div>

        {/* Bottom Matchmaking Countdown + Gold-Framed Blue CTA Box */}
        <div className="flex flex-col items-center gap-1.5 pb-1">
          <div className="text-center leading-tight">
            <p className="text-xs sm:text-base font-black uppercase tracking-wider text-amber-300 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
              {allLocked ? 'MATCH STARTING IN...' : 'FINDING ONLINE RUNNERS...'}
            </p>
            <p className="text-[11px] sm:text-sm font-extrabold uppercase tracking-wider text-white">
              {allLocked
                ? 'PREPARING BATTLEFIELD...'
                : `SYNCING 4V4 SQUAD (${lockedSlotsCount}/8)...`}
            </p>
          </div>

          <button
            type="button"
            data-testid="launch-squad-match-btn"
            data-start="true"
            onClick={triggerImmediateLaunch}
            aria-label={allLocked ? `Start 4v4 Match (${formattedClock})` : 'Enter 4v4 Match'}
            className="w-full max-w-md py-2 sm:py-2.5 rounded-2xl bg-gradient-to-b from-[#0b69b8] to-[#083c7a] hover:from-[#1279ce] hover:to-[#0a4992] active:scale-[0.99] border-2 border-amber-400 shadow-[0_0_24px_rgba(251,191,36,0.42),0_0_24px_rgba(14,165,233,0.4)] flex items-center justify-center cursor-pointer transition-transform"
          >
            <span className="text-2xl sm:text-3xl font-black tracking-widest text-white tabular-nums drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
              {allLocked ? formattedClock : `${lockedSlotsCount} / 8`}
            </span>
          </button>

          <div className="w-full max-w-xs flex flex-col items-center gap-1">
            <span className="text-[10px] sm:text-xs font-extrabold uppercase tracking-wider text-slate-300">
              {allLocked ? 'LOADING RESOURCES...' : 'CONNECTING ONLINE SQUADS...'}
            </span>
            <div className="w-full h-1 rounded-full bg-slate-800/90 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-sky-300 to-amber-300 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="text-[9px] sm:text-[10px] font-semibold tracking-wider text-slate-400">
              © 2026 RGM STUDIO. ALL RIGHTS RESERVED.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
