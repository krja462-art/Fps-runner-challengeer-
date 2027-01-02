import React, { useEffect, useId, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { Check, Copy, Link2, RefreshCw, Wifi, X } from 'lucide-react';
import matchmakingArenaBgImg from '../assets/images/matchmaking_arena_bg_v2_1798874412780.jpg';
import type { OpenSquadRoomSummary } from '../firebase/squadMatchService';
import { isCrazyGamesHosted } from '../game/crazyGamesService';
import { soundEngine } from '../game/audio';
import {
  createCrazyGamesInviteLink,
  hideCrazyGamesInviteButton,
  showCrazyGamesInviteButton,
} from '../game/crazyGamesService';
import { sanitizePhotoUrl } from '../game/economy';
import { formatInviteRoomCountdown } from '../game/inviteRooms';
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
import { PlayerRankTag } from './PlayerRankTag';
import { LevelBadge } from './LevelBadge';
import { HardAchievementBadgeStrip } from './HardAchievementBadgeStrip';

type OnlineHubTab = 'quick' | 'rooms' | 'private';

interface SquadMatchModalProps {
  save: PersistentSaveData;
  roster: SquadMatchState;
  authUser: User | null;
  cgUser?: { userId: string; username: string; profilePictureUrl: string } | null;
  isCrazyGames?: boolean;
  connectingRoom: boolean;
  difficulty: DifficultyId;
  openRooms?: OpenSquadRoomSummary[];
  hostedPrivateCode?: string | null;
  hostedRoomCreatedAtMs?: number | null;
  privateBusy?: boolean;
  privateFeedback?: string | null;
  roomError?: string | null;
  onSelectTeamSlot: (team: SquadTeamId, slot: SquadSlot) => void;
  onLaunchMatch: () => void;
  onCancel: () => void;
  onSignIn: () => void;
  onSignInCrazyGames?: () => void;
  onRefreshSearch: () => void;
  onJoinOpenRoom?: (matchId: string) => void;
  onCreatePrivateCode?: () => void;
  onJoinPrivateCode?: (roomCode: string) => void;
  onCancelPrivateCode?: (roomCode: string) => void;
  initialTab?: OnlineHubTab;
  initialPrivateCode?: string | null;
}

const COUNTDOWN_START_SEC = 5;

function RgShieldCrestSvg({ className = 'w-10 h-10' }: { className?: string }) {
  const uid = `rgCrest_${useId().replace(/[:]/g, '_')}`;
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}_metal`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="45%" stopColor="#94a3b8" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
        <linearGradient id={`${uid}_inner`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#090d1b" />
        </linearGradient>
      </defs>
      <path
        d="M32 4 L54 14 L50 40 L32 58 L14 40 L10 14 Z"
        fill={`url(#${uid}_inner)`}
        stroke={`url(#${uid}_metal)`}
        strokeWidth="3.2"
      />
      <path d="M18 22 H30 V28 H23 V31 H29 L31 40 H26 L24 34 H23 V40 H18 Z" fill="#f1f5f9" />
      <path d="M46 22 H35 V40 H46 V30 H40 V34 H42 V36 H39 V26 H46 Z" fill="#cbd5e1" />
    </svg>
  );
}

function RunnerPortrait({
  member,
  save,
  authUser,
}: {
  member: SquadRunner;
  save: PersistentSaveData;
  authUser: User | null;
}) {
  if (member.isLocalPlayer) {
    const googlePhotoUrl = sanitizePhotoUrl(save.photoUrl || authUser?.photoURL);
    const livePhotoUrl = save.avatarSource === 'google' ? googlePhotoUrl : '';
    return (
      <div className="relative w-12 h-12 sm:w-16 sm:h-16 shrink-0">
        <PlayerAvatarSvg
          className="w-full h-full rounded-xl"
          avatarStyle={save.avatarStyle}
          avatarId={save.equippedAvatarId}
          frameId={save.equippedAvatarFrameId}
          photoUrl={livePhotoUrl}
        />
      </div>
    );
  }

  const remotePhotoUrl =
    member.avatarSource === 'preset' ? '' : sanitizePhotoUrl(member.photoUrl);
  const resolvedAvatarId = member.equippedAvatarId || member.aiCatalogAvatarId || undefined;
  const resolvedFrameId = member.equippedAvatarFrameId || member.aiFrameId || undefined;

  return (
    <div className="relative w-12 h-12 sm:w-16 sm:h-16 shrink-0">
      <PlayerAvatarSvg
        className="w-full h-full rounded-xl"
        avatarStyle={member.avatarId}
        avatarId={resolvedAvatarId}
        frameId={resolvedFrameId}
        photoUrl={remotePhotoUrl}
      />
    </div>
  );
}

export function SquadMatchModal({
  save,
  roster,
  authUser,
  cgUser = null,
  isCrazyGames = false,
  connectingRoom,
  difficulty,
  hostedPrivateCode = null,
  hostedRoomCreatedAtMs = null,
  privateFeedback = null,
  roomError = null,
  onSelectTeamSlot,
  onLaunchMatch,
  onCancel,
  onSignIn,
  onSignInCrazyGames,
  onRefreshSearch,
  onCancelPrivateCode,
}: SquadMatchModalProps) {
  const userSummary = computeTeamSummary(roster.runners, roster.userTeam);
  const oppTeamId: SquadTeamId = roster.userTeam === 'alpha' ? 'bravo' : 'alpha';
  const oppSummary = computeTeamSummary(roster.runners, oppTeamId);

  const isVerifiedOnline = Boolean(authUser && authUser.emailVerified);
  const hasRealOpponent = oppSummary.totalCount >= 1;
  const totalRealPlayers = roster.runners.length;

  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedInviteLink, setCopiedInviteLink] = useState(false);
  const [countdownSec, setCountdownSec] = useState(COUNTDOWN_START_SEC);
  const [roomNowMs, setRoomNowMs] = useState(() => Date.now());
  const launchedRef = useRef(false);
  const prevHasOpponentRef = useRef(hasRealOpponent);
  const launchFnRef = useRef(onLaunchMatch);
  launchFnRef.current = onLaunchMatch;

  useEffect(() => {
    if (!hostedPrivateCode || !hostedRoomCreatedAtMs) return undefined;
    setRoomNowMs(Date.now());
    const timer = window.setInterval(() => {
      setRoomNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [hostedPrivateCode, hostedRoomCreatedAtMs]);

  const roomExpiryClock =
    hostedPrivateCode && hostedRoomCreatedAtMs
      ? formatInviteRoomCountdown(hostedRoomCreatedAtMs, roomNowMs)
      : '05:00';

  // Report multiplayer room joinability via CrazyGames SDK v3 (`updateRoom` + invite button fallback)
  useEffect(() => {
    if (!hostedPrivateCode) {
      hideCrazyGamesInviteButton();
      return undefined;
    }
    showCrazyGamesInviteButton({ roomId: hostedPrivateCode });
    return () => {
      hideCrazyGamesInviteButton();
    };
  }, [hostedPrivateCode]);

  useEffect(() => {
    soundEngine.playMatchmakingOpen();
  }, []);

  useEffect(() => {
    if (!isVerifiedOnline || hasRealOpponent || connectingRoom) return undefined;
    const radarTimer = window.setInterval(() => {
      soundEngine.playMatchmakingRadarPing();
    }, 2600);
    return () => window.clearInterval(radarTimer);
  }, [isVerifiedOnline, hasRealOpponent, connectingRoom]);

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

  useEffect(() => {
    if (!hasRealOpponent || connectingRoom) {
      setCountdownSec(COUNTDOWN_START_SEC);
      return undefined;
    }
    if (countdownSec <= 0) {
      if (!launchedRef.current) {
        launchedRef.current = true;
        soundEngine.playMatchCountdownTick(true);
        const go = window.setTimeout(() => launchFnRef.current(), 60);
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
    soundEngine.playStartAction();
    launchFnRef.current();
  };

  const handleCopyCode = (code: string) => {
    soundEngine.playUiClick();
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        void navigator.clipboard.writeText(code).catch(() => {});
      }
    } catch {
      // Clipboard optional inside sandboxed iframe
    }
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleCopyInviteLink = (code: string) => {
    soundEngine.playUiClick();
    const inviteUrl = createCrazyGamesInviteLink({ roomId: code });
    const textToCopy = inviteUrl || code;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        void navigator.clipboard.writeText(textToCopy).catch(() => {});
      }
    } catch {
      // Clipboard optional inside sandboxed iframe
    }
    setCopiedInviteLink(true);
    window.setTimeout(() => setCopiedInviteLink(false), 2000);
  };

  const progressPct = hasRealOpponent
    ? Math.round(((COUNTDOWN_START_SEC - countdownSec) / COUNTDOWN_START_SEC) * 60 + 40)
    : isVerifiedOnline
      ? Math.max(25, Math.round((totalRealPlayers / 2) * 45))
      : 30;

  const renderUserCard = (member: SquadRunner) => {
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
          className={`relative overflow-hidden w-full flex items-center gap-3 sm:gap-3.5 px-3 py-3 sm:px-3.5 sm:py-3.5 rounded-2xl border text-left transition-all backdrop-blur-md ${
            isGoldCard
              ? 'bg-[#060d1b]/92 border-cyan-300/60 shadow-[0_14px_40px_rgba(0,0,0,0.72),0_0_24px_rgba(34,211,238,0.2)]'
              : 'bg-[#060c18]/92 border-white/[0.14] shadow-[0_10px_28px_rgba(0,0,0,0.65)]'
          } ${occupiedByOtherHuman ? 'cursor-default' : 'cursor-pointer'}`}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/65 to-transparent"
          />

          <RunnerPortrait member={member} save={save} authUser={authUser} />

          <div className="flex-1 min-w-0 flex flex-col justify-center leading-tight">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className={`shrink-0 px-1.5 py-0.5 rounded text-[9px] font-black leading-none tabular-nums ${
                    isGoldCard ? 'bg-amber-400 text-slate-950' : 'bg-[#0e203d] border border-cyan-400/70 text-cyan-200'
                  }`}
                >
                  #{member.slot}
                </span>
                <span className="text-sm sm:text-base font-black uppercase tracking-wide text-white truncate drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
                  {member.playerName}
                </span>
              </div>
              {isGoldCard && (
                <span className="shrink-0 px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[9px] font-black uppercase tracking-wider shadow-[0_2px_8px_rgba(0,0,0,0.45)]">
                  YOU
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 flex-wrap mt-1">
              <LevelBadge level={member.level} size="xs" />
              <span className="text-[10px] sm:text-xs font-extrabold text-cyan-300 tabular-nums">
                LVL. {member.level} · {member.title}
              </span>
              <PlayerRankTag level={member.level} compact />
            </div>

            <div className="w-full h-1.5 rounded-full bg-[#061126] overflow-hidden mt-2 border border-cyan-400/25">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-sky-300"
                style={{ width: `${Math.round(member.powerRatio * 100)}%` }}
              />
            </div>

            <div className="mt-1.5 flex items-center justify-between gap-2">
              <span
                className={`text-[10px] sm:text-[11px] font-black uppercase tracking-wider whitespace-nowrap ${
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
      </div>
    );
  };

  const renderOpponentCard = (member: SquadRunner) => (
    <div key={`${member.team}_${member.slot}`} className="relative">
      <div
        data-testid={`slot-${member.team}-${member.slot}`}
        className="relative overflow-hidden w-full flex items-center justify-end gap-3 sm:gap-3.5 px-3 py-3 sm:px-3.5 sm:py-3.5 rounded-2xl border text-right bg-[#150814]/92 backdrop-blur-md border-rose-400/55 shadow-[0_14px_40px_rgba(0,0,0,0.72),0_0_22px_rgba(244,63,94,0.22)]"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-rose-400/65 to-transparent"
        />

        <div className="flex-1 min-w-0 flex flex-col items-end justify-center leading-tight">
          <div className="flex items-center justify-between gap-2 w-full">
            <span className="shrink-0 px-2 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-black uppercase tracking-wider shadow-[0_2px_8px_rgba(0,0,0,0.45)]">
              RIVAL
            </span>
            <div className="flex items-center justify-end gap-1.5 min-w-0">
              <span className="text-sm sm:text-base font-black uppercase tracking-wide text-white truncate drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
                {member.playerName}
              </span>
              <span className="shrink-0 px-1.5 py-0.5 rounded text-[9px] font-black leading-none tabular-nums bg-rose-500 text-white">
                #{member.slot}
              </span>
            </div>
          </div>
          <div className="flex items-center justify-end gap-1.5 flex-wrap mt-1">
            <PlayerRankTag level={member.level} compact />
            <span className="text-[10px] sm:text-xs font-extrabold text-amber-300 tabular-nums">
              LVL. {member.level} · {member.title}
            </span>
            <LevelBadge level={member.level} size="xs" />
          </div>

          <div className="w-full h-1.5 rounded-full bg-[#240a16] overflow-hidden mt-2 border border-rose-400/25 flex justify-end">
            <div
              className="h-full rounded-full bg-gradient-to-l from-rose-500 to-orange-400"
              style={{ width: `${Math.round(member.powerRatio * 100)}%` }}
            />
          </div>

          <div className="mt-1.5 flex items-center justify-between gap-2 w-full">
            <HardAchievementBadgeStrip
              metrics={{
                level: member.level,
                bestDistance: Math.max(member.distance, member.level * 220),
              }}
              size="xs"
            />
            <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider whitespace-nowrap text-emerald-300">
              ONLINE RIVAL
            </span>
          </div>
        </div>

        <RunnerPortrait member={member} save={save} authUser={authUser} />
      </div>
    </div>
  );

  const formattedClock = formatCountdownClock(countdownSec);

  return (
    <div
      data-testid="matchmaking-modal"
      className="fixed inset-0 z-30 flex flex-col justify-between bg-[#03060f] px-3 pt-[max(0.9rem,env(safe-area-inset-top))] pb-[max(2.5rem,calc(env(safe-area-inset-bottom)+1.25rem))] sm:px-8 sm:py-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="squad-match-title"
    >
      {/* Full-Bleed AAA Cyberpunk 1v1 Esports Arena Backdrop */}
      <div aria-hidden="true" className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <img
          src={matchmakingArenaBgImg}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center scale-[1.01] select-none pointer-events-none"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(to bottom, rgba(3,7,18,0.72) 0%, rgba(3,7,18,0.18) 38%, rgba(3,7,18,0.28) 65%, rgba(2,5,14,0.84) 100%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 76% 64% at 50% 46%, transparent 30%, rgba(2,5,14,0.68) 100%)',
          }}
        />
      </div>

      <div className="relative z-10 w-full max-w-3xl mx-auto flex-1 flex flex-col justify-between gap-4">
        {/* Top Header */}
        <div className="flex flex-col gap-2">
          <div className="relative overflow-hidden flex items-center justify-between gap-2 px-3 py-2 sm:px-4 sm:py-2.5 rounded-2xl bg-[#050a14]/88 backdrop-blur-md border border-white/[0.12] shadow-[0_12px_32px_rgba(0,0,0,0.62)]">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/55 to-transparent"
            />
            <div className="flex items-center gap-2.5 min-w-0">
              <RgShieldCrestSvg className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 drop-shadow-[0_2px_12px_rgba(34,211,238,0.45)]" />
              <div className="leading-tight min-w-0">
                <h2
                  id="squad-match-title"
                  className="font-black uppercase tracking-[0.12em] text-sm sm:text-lg text-white truncate"
                >
                  RGM · 1V1 ARENA
                </h2>
                <p className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.16em] text-cyan-200/90 truncate">
                  <Wifi className="w-3 h-3 text-emerald-300 shrink-0" />
                  <span className="truncate">
                    {hostedPrivateCode
                      ? `PRIVATE ROOM ${hostedPrivateCode}`
                      : isVerifiedOnline
                        ? roster.matchId
                          ? `ROOM ${roster.matchId.slice(-6).toUpperCase()} · ${totalRealPlayers}/2`
                          : 'LIVE MATCHMAKING'
                        : `LVL ${computeRunnerLevel(save.totalDistance)} · ${difficulty.toUpperCase()}`}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div
                data-testid="matchmaking-top-timer"
                className="px-3 py-1.5 rounded-xl bg-[#040812]/95 border border-cyan-300/40 text-cyan-200 font-black text-xs sm:text-sm tracking-[0.18em] tabular-nums shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
              >
                {hasRealOpponent
                  ? formattedClock
                  : hostedPrivateCode
                    ? roomExpiryClock
                    : isVerifiedOnline
                      ? 'LIVE'
                      : 'READY'}
              </div>
              <button
                type="button"
                data-testid="cancel-matchmaking-btn"
                onClick={() => {
                  soundEngine.playUiBack();
                  onCancel();
                }}
                aria-label="Cancel Matchmaking"
                className="w-9 h-9 rounded-xl bg-[#091224]/92 hover:bg-[#132240] border border-white/20 hover:border-cyan-300/60 text-white flex items-center justify-center cursor-pointer shrink-0 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Compact Private Room Share Strip (only shown when player created a room from the lobby) */}
          {hostedPrivateCode && (
            <div
              data-testid="matchmaking-room-share-bar"
              className="mx-auto w-full max-w-md flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-950/92 border border-amber-300/55 shadow-[0_10px_28px_rgba(0,0,0,0.65)]"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[10px] font-black uppercase tracking-[0.16em] text-amber-300">
                  CODE
                </span>
                <span className="text-sm sm:text-base font-black tracking-[0.22em] text-white tabular-nums">
                  {hostedPrivateCode}
                </span>
                <span
                  data-testid="room-expiry-countdown"
                  className="px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-300/45 text-[10px] font-black text-amber-200 tabular-nums"
                >
                  {roomExpiryClock}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  data-testid="copy-invite-link-btn"
                  onClick={() => handleCopyInviteLink(hostedPrivateCode)}
                  className="px-2.5 py-1 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black text-[10px] uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedInviteLink ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
                  <span>{copiedInviteLink ? 'Copied' : 'Invite'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCopyCode(hostedPrivateCode)}
                  className="px-2.5 py-1 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black text-[10px] uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCode ? 'Copied' : 'Copy'}</span>
                </button>
                <button
                  type="button"
                  data-testid="cancel-private-room-btn"
                  onClick={() => onCancelPrivateCode?.(hostedPrivateCode)}
                  className="px-2 py-1 rounded-lg bg-rose-500/25 hover:bg-rose-500/45 border border-rose-400/55 text-rose-100 font-black text-[10px] uppercase cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Center Hero 1v1 VERSUS Showcase */}
        <div className="flex-1 flex flex-col justify-center py-2">
          <div className="hidden sm:grid sm:grid-cols-2 sm:gap-14 mb-2.5 px-1">
            <span className="text-left text-sm font-black uppercase tracking-[0.2em] text-cyan-300 [text-shadow:0_0_12px_rgba(34,211,238,0.85)]">
              YOU ({userSummary.totalCount}/1)
            </span>
            <span className="text-right text-sm font-black uppercase tracking-[0.2em] text-rose-400 [text-shadow:0_0_12px_rgba(244,63,94,0.85)]">
              OPPONENT ({oppSummary.totalCount}/1)
            </span>
          </div>

          <div className="relative flex flex-col gap-3 sm:grid sm:grid-cols-2 sm:gap-14 sm:items-stretch">
            {/* Desktop Vertical Metallic Center VS Divider */}
            <div
              className="pointer-events-none hidden sm:flex absolute inset-y-0 left-1/2 -translate-x-1/2 flex-col items-center justify-center z-10"
              aria-hidden="true"
            >
              <div className="w-[1.5px] flex-1 bg-gradient-to-b from-transparent via-cyan-300/75 to-white/90" />
              <div className="my-1.5 px-3 py-2 rounded-2xl bg-[#050a16]/96 border border-white/25 shadow-[0_12px_28px_rgba(0,0,0,0.85),0_0_24px_rgba(56,189,248,0.3)] flex items-center select-none">
                <span className="text-4xl font-black italic tracking-tighter text-cyan-300 drop-shadow-[0_0_10px_rgba(34,211,238,0.8)]">
                  V
                </span>
                <span className="text-4xl font-black italic tracking-tighter text-rose-400 drop-shadow-[0_0_10px_rgba(244,63,94,0.8)] -ml-0.5">
                  S
                </span>
              </div>
              <div className="w-[1.5px] flex-1 bg-gradient-to-t from-transparent via-rose-400/75 to-white/90" />
            </div>

            <div className="flex flex-col gap-1.5 justify-center">
              <span className="sm:hidden text-left px-1 text-[10px] font-black uppercase tracking-[0.2em] text-cyan-300 [text-shadow:0_0_12px_rgba(34,211,238,0.85)]">
                YOU ({userSummary.totalCount}/1)
              </span>
              {userSummary.members.map((member) => renderUserCard(member))}
            </div>

            {/* Mobile Horizontal Metallic Center VS Divider */}
            <div className="flex sm:hidden items-center justify-center my-0.5" aria-hidden="true">
              <div className="h-[1.5px] flex-1 bg-gradient-to-r from-transparent via-cyan-300/70 to-white/85" />
              <div className="mx-3 px-3 py-1 rounded-xl bg-[#050a16]/96 border border-white/25 shadow-[0_8px_20px_rgba(0,0,0,0.85),0_0_20px_rgba(56,189,248,0.28)] flex items-center select-none">
                <span className="text-xl font-black italic tracking-tighter text-cyan-300 drop-shadow-[0_0_8px_rgba(34,211,238,0.8)]">
                  V
                </span>
                <span className="text-xl font-black italic tracking-tighter text-rose-400 drop-shadow-[0_0_8px_rgba(244,63,94,0.8)] -ml-0.5">
                  S
                </span>
              </div>
              <div className="h-[1.5px] flex-1 bg-gradient-to-l from-transparent via-rose-400/70 to-white/85" />
            </div>

            <div className="flex flex-col gap-1.5 justify-center">
              <span className="sm:hidden text-right px-1 text-[10px] font-black uppercase tracking-[0.2em] text-rose-400 [text-shadow:0_0_12px_rgba(244,63,94,0.85)]">
                OPPONENT ({oppSummary.totalCount}/1)
              </span>
              {oppSummary.members.length > 0 ? (
                oppSummary.members.map((member) => renderOpponentCard(member))
              ) : (
                <div
                  data-testid="matchmaking-searching-opponents"
                  className="relative overflow-hidden w-full px-4 py-5 rounded-2xl border border-rose-400/35 bg-[#110814]/92 backdrop-blur-md shadow-[0_14px_38px_rgba(0,0,0,0.72)] flex flex-col items-center justify-center text-center gap-2"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-rose-400/60 to-transparent"
                  />
                  <div className="relative w-12 h-12 flex items-center justify-center" aria-hidden="true">
                    <svg viewBox="0 0 64 64" className="w-12 h-12 text-rose-400/55">
                      <circle cx="32" cy="32" r="28" fill="none" stroke="currentColor" strokeWidth="1.2" opacity="0.35" />
                      <circle cx="32" cy="32" r="18" fill="none" stroke="currentColor" strokeWidth="1.2" strokeDasharray="3 3" opacity="0.6" />
                      <circle cx="32" cy="32" r="8" fill="none" stroke="currentColor" strokeWidth="1.2" opacity="0.85" />
                      <line x1="32" y1="4" x2="32" y2="60" stroke="currentColor" strokeWidth="0.9" opacity="0.25" />
                      <line x1="4" y1="32" x2="60" y2="32" stroke="currentColor" strokeWidth="0.9" opacity="0.25" />
                    </svg>
                    <RefreshCw className="w-4 h-4 text-rose-300 animate-spin absolute" />
                  </div>
                  <span className="text-xs sm:text-sm font-black uppercase tracking-[0.14em] text-white">
                    {hostedPrivateCode
                      ? 'WAITING FOR FRIEND'
                      : isVerifiedOnline
                        ? 'FINDING RIVAL...'
                        : 'ARENA READY'}
                  </span>
                  <span className="text-[11px] font-semibold text-rose-100/80 leading-snug max-w-[220px]">
                    {hostedPrivateCode
                      ? `Share code · expires in ${roomExpiryClock}`
                      : isVerifiedOnline
                        ? 'Auto-launches when a rival joins'
                        : 'Tap Start 1v1 Duel below'}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Action Footer */}
        <div className="flex flex-col items-center gap-2.5">
          {(roomError || privateFeedback) && (
            <p
              className={`text-[11px] font-bold text-center px-3 py-1 rounded-lg bg-slate-950/75 border ${
                roomError
                  ? 'text-rose-200 border-rose-400/35'
                  : 'text-emerald-200 border-emerald-400/30'
              }`}
            >
              {roomError || privateFeedback}
            </p>
          )}

          {hasRealOpponent ? (
            <button
              type="button"
              data-testid="launch-squad-match-btn"
              data-start="true"
              onClick={triggerLaunch}
              className="w-full max-w-md py-3 sm:py-3.5 rounded-2xl bg-gradient-to-b from-[#ffe566] via-[#facc15] to-[#eab308] hover:from-[#fef08a] hover:via-[#fde047] hover:to-[#f59e0b] active:scale-[0.98] border-2 border-[#fef9c3] shadow-[0_0_28px_rgba(251,191,36,0.55),0_12px_28px_rgba(0,0,0,0.72)] flex items-center justify-center gap-3 cursor-pointer transition-all"
            >
              <span className="text-lg sm:text-2xl font-black tracking-[0.16em] text-slate-950 tabular-nums">
                START 1V1 · {formattedClock}
              </span>
            </button>
          ) : hostedPrivateCode ? (
            <div className="w-full max-w-md grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleCopyInviteLink(hostedPrivateCode)}
                className="py-3 px-3 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_0_20px_rgba(52,211,153,0.35)]"
              >
                {copiedInviteLink ? <Check className="w-4 h-4" /> : <Link2 className="w-4 h-4" />}
                <span>{copiedInviteLink ? 'Link Copied' : 'Invite Friend'}</span>
              </button>
              <button
                type="button"
                data-testid="footer-cancel-room-btn"
                onClick={() => onCancelPrivateCode?.(hostedPrivateCode)}
                className="py-3 px-3 rounded-xl bg-rose-500/25 hover:bg-rose-500/45 border border-rose-400/65 text-rose-100 font-black text-xs sm:text-sm uppercase tracking-wider cursor-pointer"
              >
                Cancel Room
              </button>
            </div>
          ) : isVerifiedOnline ? (
            <div className="w-full max-w-md grid grid-cols-2 gap-2.5">
              <button
                type="button"
                data-testid="refresh-matchmaking-btn"
                disabled={connectingRoom}
                onClick={() => {
                  soundEngine.playUiClick();
                  onRefreshSearch();
                }}
                className="py-3 px-3 rounded-xl bg-slate-950/92 hover:bg-slate-900 disabled:opacity-60 border border-cyan-300/65 text-cyan-100 font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${connectingRoom ? 'animate-spin' : ''}`} />
                <span>{connectingRoom ? 'Scanning...' : 'Scan Match'}</span>
              </button>
              <button
                type="button"
                data-testid="launch-squad-match-btn"
                data-start="true"
                onClick={triggerLaunch}
                className="py-3 px-3 rounded-xl bg-gradient-to-b from-[#ffe566] via-[#facc15] to-[#eab308] hover:from-[#fef08a] hover:via-[#fde047] hover:to-[#f59e0b] active:scale-[0.98] border-2 border-[#fef9c3] shadow-[0_0_22px_rgba(250,204,21,0.42)] text-slate-950 font-black text-xs sm:text-sm uppercase tracking-wider cursor-pointer"
              >
                Start Duel
              </button>
            </div>
          ) : (
            <div className="w-full max-w-md flex items-center gap-2.5">
              <button
                type="button"
                data-testid="launch-squad-match-btn"
                data-start="true"
                onClick={triggerLaunch}
                className="flex-1 py-3 px-4 rounded-2xl bg-gradient-to-b from-[#ffe566] via-[#facc15] to-[#eab308] hover:from-[#fef08a] hover:via-[#fde047] hover:to-[#f59e0b] active:scale-[0.98] border-2 border-[#fef9c3] shadow-[0_0_28px_rgba(250,204,21,0.52),0_12px_28px_rgba(0,0,0,0.72)] text-slate-950 font-black text-sm sm:text-base uppercase tracking-[0.16em] cursor-pointer"
              >
                Start 1v1 Duel
              </button>
              {isCrazyGames || isCrazyGamesHosted() ? (
                !cgUser && onSignInCrazyGames && (
                  <button
                    type="button"
                    data-testid="matchmaking-crazygames-btn"
                    onClick={() => {
                      soundEngine.playUiClick();
                      onSignInCrazyGames();
                    }}
                    title="Sign in with CrazyGames to sync progress"
                    className="px-3.5 py-3 rounded-2xl bg-[#6c47ff] hover:bg-[#7c5cff] text-white font-black text-xs uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 shadow-[0_8px_22px_rgba(0,0,0,0.65)]"
                  >
                    <span>CG Login</span>
                  </button>
                )
              ) : (
                <button
                  type="button"
                  data-testid="matchmaking-google-btn"
                  onClick={() => {
                    soundEngine.playUiClick();
                    onSignIn();
                  }}
                  title="Sign in with Google for online PvP"
                  className="px-3.5 py-3 rounded-2xl bg-white/95 hover:bg-white text-slate-950 font-black text-xs uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 shadow-[0_8px_22px_rgba(0,0,0,0.65)]"
                >
                  <GoogleMarkSvg className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">PvP Login</span>
                </button>
              )}
            </div>
          )}

          <div className="w-full max-w-sm h-1.5 rounded-full bg-white/10 border border-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-sky-300 to-rose-400 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
