import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Car,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Coins,
  Crosshair,
  FastForward,
  Flame,
  HeartHandshake,
  Magnet,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Moon,
  Orbit,
  Pause,
  Plane,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import type { DeviceControlMode } from '../game/deviceControls';
import { getTrailConfig } from '../game/economy';
import {
  computeTeamSummary,
  getOpponentTeam,
  type SquadMatchState,
  type SquadRunner,
} from '../game/squadMatch';
import type { HoverboardTrailId, HUDState } from '../game/types';
import {
  getVoiceStatusLabel,
  INITIAL_VOICE_CHAT_STATE,
  type VoiceChatState,
} from '../game/voiceChatService';
import {
  CoinSvgIcon,
  HoverboardSvgIcon,
  MagnetSvgIcon,
  MultiplierSvgIcon,
  PlayerAvatarSvg,
} from './GameIcons';
import { LevelBadge } from './LevelBadge';

export interface CoinEarnPopupEvent {
  id: number;
  amount: number;
  combo: number;
  multiplied: boolean;
}

export interface LiveAchievementToast {
  id: string;
  code: string;
  title: string;
  subtitle: string;
}

interface GameHUDProps {
  hud: HUDState;
  squadMatch: SquadMatchState;
  equippedTrail: HoverboardTrailId;
  localPhotoUrl?: string;
  localAvatarId?: string;
  localFrameId?: string;
  hitFlash: 'red' | 'cyan' | 'gold' | 'death' | null;
  coinEarnEvent?: CoinEarnPopupEvent | null;
  nearMissAlert?: boolean;
  recentAchievement?: LiveAchievementToast | null;
  localEliminatedWhileTeamAlive: boolean;
  revivedOnce: boolean;
  voiceState?: VoiceChatState;
  onToggleVoiceMic?: () => void;
  onToggleVoiceSpeaker?: () => void;
  onPause: () => void;
  onReviveInMatch: () => void;
  onFastForwardMatch: () => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  controlMode?: DeviceControlMode;
  onControlAction?: (action: 'left' | 'right' | 'jump' | 'slide' | 'hoverboard') => void;
}

function SquadMemberCard({
  runner,
  side,
  localPhotoUrl,
  localAvatarId,
  localFrameId,
  speaking = false,
}: {
  runner: SquadRunner;
  side: 'ally' | 'enemy';
  localPhotoUrl?: string;
  localAvatarId?: string;
  localFrameId?: string;
  speaking?: boolean;
}) {
  const isAlly = side === 'ally';
  const statusDot = !runner.alive
    ? 'bg-slate-500'
    : runner.isLocalPlayer
      ? 'bg-amber-400'
      : isAlly
        ? 'bg-sky-400'
        : 'bg-rose-500';

  const cardSurface = !runner.alive
    ? 'bg-[#060b14]/80 border-white/[0.07] opacity-70'
    : runner.isLocalPlayer
      ? 'bg-[#060b14]/90 border-sky-400/28 shadow-[0_6px_18px_rgba(0,0,0,0.42)]'
      : isAlly
        ? 'bg-[#060b14]/88 border-white/[0.10] shadow-[0_6px_18px_rgba(0,0,0,0.40)]'
        : 'bg-[#0e080e]/90 border-rose-400/26 shadow-[0_6px_18px_rgba(0,0,0,0.42)]';

  const avatarBorder = !runner.alive
    ? 'border-slate-600 grayscale'
    : runner.isLocalPlayer
      ? 'border-amber-300/70'
      : isAlly
        ? 'border-sky-400/60'
        : 'border-rose-400/60';

  return (
    <div
      data-testid={`hud-card-${side}-${runner.slot}`}
      className={`relative flex items-center gap-2 px-2 py-1.5 sm:gap-2.5 sm:px-2.5 sm:py-1.5 rounded-xl border min-w-0 overflow-hidden ${cardSurface}`}
    >
      {/* Subtle top metallic cockpit sheen */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-3 top-0 h-px ${
          !runner.alive
            ? 'bg-white/5'
            : runner.isLocalPlayer
              ? 'bg-gradient-to-r from-transparent via-amber-300/55 to-transparent'
              : isAlly
                ? 'bg-gradient-to-r from-transparent via-sky-300/45 to-transparent'
                : 'bg-gradient-to-r from-transparent via-rose-400/45 to-transparent'
        }`}
      />

      {/* Sharp Framed Runner Avatar */}
      <div className="relative shrink-0">
        <PlayerAvatarSvg
          className={`w-[30px] h-[30px] sm:w-9 sm:h-9 rounded-lg ${(runner.isLocalPlayer && localFrameId) || runner.equippedAvatarFrameId || runner.aiFrameId ? '' : `border ${avatarBorder}`} shadow-[0_2px_8px_rgba(0,0,0,0.55)]`}
          avatarStyle={runner.avatarId}
          avatarId={
            runner.isLocalPlayer
              ? localAvatarId
              : runner.equippedAvatarId || runner.aiCatalogAvatarId
          }
          frameId={
            runner.isLocalPlayer
              ? localFrameId
              : runner.equippedAvatarFrameId || runner.aiFrameId
          }
          photoUrl={
            runner.isLocalPlayer
              ? localPhotoUrl
              : runner.avatarSource === 'preset'
                ? ''
                : runner.photoUrl || ''
          }
        />
        <span
          aria-hidden="true"
          className={`absolute -top-0.5 -left-0.5 w-2 h-2 rounded-full border border-[#080d16] ${statusDot}`}
        />
        {speaking && (
          <span
            aria-label="Speaking"
            className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-400 border border-[#080d16] flex items-center justify-center"
          >
            <Mic className="w-2 h-2 text-slate-950" />
          </span>
        )}
      </div>

      {/* High-Contrast Player Name, Status Badge & Live Distance */}
      <div className="flex flex-col min-w-0 flex-1 leading-tight">
        <div className="flex items-center justify-between gap-1 min-w-0">
          <div className="flex items-center gap-1 min-w-0">
            <LevelBadge level={runner.level} size="xs" />
            <span
              className={`text-[11px] sm:text-xs font-bold uppercase tracking-wide truncate ${
                !runner.alive ? 'text-slate-400 line-through' : 'text-slate-50'
              }`}
            >
              {runner.playerName}
            </span>
          </div>
          {runner.isLocalPlayer && runner.alive && (
            <span className="hidden sm:inline text-[9px] font-bold uppercase tracking-[0.14em] text-amber-300/90 shrink-0">
              YOU
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-1 mt-0.5 min-w-0">
          <span
            className={`text-[9px] sm:text-[10px] font-semibold uppercase tracking-wide truncate ${
              !runner.alive
                ? 'text-rose-400/90'
                : isAlly
                  ? 'text-slate-300/85'
                  : 'text-rose-300/85'
            }`}
          >
            {runner.alive ? runner.title : 'ELIMINATED'}
          </span>
          <span
            className={`font-display text-[10.5px] sm:text-xs font-bold tabular-nums shrink-0 ${
              !runner.alive
                ? 'text-slate-500'
                : runner.isLocalPlayer
                  ? 'text-amber-300'
                  : 'text-slate-100'
            }`}
          >
            {Math.round(runner.distance)}m
          </span>
        </div>
      </div>
    </div>
  );
}

export const GameHUD = React.memo(function GameHUD({
  hud,
  squadMatch,
  equippedTrail,
  localPhotoUrl,
  localAvatarId,
  localFrameId,
  hitFlash,
  coinEarnEvent = null,
  nearMissAlert = false,
  recentAchievement = null,
  localEliminatedWhileTeamAlive,
  revivedOnce,
  voiceState = INITIAL_VOICE_CHAT_STATE,
  onToggleVoiceMic,
  onToggleVoiceSpeaker,
  onPause,
  onReviveInMatch,
  onFastForwardMatch,
  isFullscreen = false,
  onToggleFullscreen,
  controlMode = 'desktop',
  onControlAction,
}: GameHUDProps) {
  const isMobileControls = controlMode === 'mobile';
  const trail = getTrailConfig(equippedTrail);
  const yourSummary = computeTeamSummary(squadMatch.runners, squadMatch.userTeam);
  const oppSummary = computeTeamSummary(squadMatch.runners, getOpponentTeam(squadMatch.userTeam));
  const speedPct = Math.max(4, Math.min(100, (hud.speedKmh / 100) * 100));
  const speedBarGradient =
    hud.droneActive || hud.speedKmh >= 94
      ? 'from-cyan-400 via-sky-300 to-amber-300'
      : hud.hoverboardActive || hud.speedKmh >= 82
        ? 'from-amber-400 via-rose-500 to-fuchsia-400'
        : hud.speedKmh >= 60
          ? 'from-cyan-400 via-sky-300 to-amber-300'
          : 'from-sky-500 via-cyan-300 to-teal-200';
  const showImpactFlash = hitFlash === 'death' || hitFlash === 'red';
  const hasLiveHumanOpponent =
    Boolean(voiceState.hasOnlineOpponent) &&
    oppSummary.members.some((m) => !m.isLocalPlayer && !m.isAi);
  const voiceStatusLabel = hasLiveHumanOpponent ? getVoiceStatusLabel(voiceState) : null;

  // Responsive HUD pulse state for Coin Collection & Combo Multiplier Activations
  const [coinPulseSeq, setCoinPulseSeq] = useState(0);
  const [coinPulseActive, setCoinPulseActive] = useState(false);
  const lastCoinCountRef = useRef<number>(hud.runCoins);
  const lastCoinEventIdRef = useRef<number>(0);

  useEffect(() => {
    const eventId = coinEarnEvent?.id ?? 0;
    const coinIncreased = hud.runCoins > lastCoinCountRef.current;
    const newEvent = eventId > 0 && eventId !== lastCoinEventIdRef.current;
    lastCoinCountRef.current = hud.runCoins;
    if (eventId > 0) lastCoinEventIdRef.current = eventId;
    if (!coinIncreased && !newEvent) return;
    setCoinPulseSeq((n) => n + 1);
    setCoinPulseActive(true);
    const t = window.setTimeout(() => setCoinPulseActive(false), 320);
    return () => window.clearTimeout(t);
  }, [coinEarnEvent?.id, hud.runCoins]);

  const [comboPulseSeq, setComboPulseSeq] = useState(0);
  const [comboPulseActive, setComboPulseActive] = useState(false);
  const prevComboRef = useRef<{ stunt: number; mult: number }>({
    stunt: hud.stuntComboCount,
    mult: hud.multiplierValue,
  });

  useEffect(() => {
    const prev = prevComboRef.current;
    const stuntUp = hud.stuntComboCount > prev.stunt;
    const multUp = hud.multiplierValue > prev.mult;
    prevComboRef.current = { stunt: hud.stuntComboCount, mult: hud.multiplierValue };
    if (!stuntUp && !multUp) return;
    setComboPulseSeq((n) => n + 1);
    setComboPulseActive(true);
    const t = window.setTimeout(() => setComboPulseActive(false), 360);
    return () => window.clearTimeout(t);
  }, [hud.stuntComboCount, hud.multiplierValue]);

  // Professional 500m Sector Milestone Broadcast Toast (non-obstructive, auto-dismisses after 2.4s)
  const lastMilestoneRef = useRef<number>(0);
  const [milestoneBanner, setMilestoneBanner] = useState<number | null>(null);
  useEffect(() => {
    const currentStep = Math.floor(hud.distance / 500) * 500;
    if (hud.distance < 100) {
      lastMilestoneRef.current = 0;
      setMilestoneBanner(null);
      return;
    }
    if (currentStep >= 500 && currentStep > lastMilestoneRef.current) {
      lastMilestoneRef.current = currentStep;
      setMilestoneBanner(currentStep);
      const timer = window.setTimeout(() => {
        setMilestoneBanner((prev) => (prev === currentStep ? null : prev));
      }, 2400);
      return () => window.clearTimeout(timer);
    }
  }, [hud.distance]);

  const speedEdgeRatio = Math.max(
    0,
    Math.min(
      1,
      Math.max(0, hud.speedKmh - 42) / 108 +
        (hud.hoverboardActive ? 0.16 : 0) +
        (hud.droneActive ? 0.22 : 0),
    ),
  );
  const airStreakDurationSec = Math.max(0.28, 0.92 - speedEdgeRatio * 0.56);
  const airRgb = hud.droneActive
    ? '34,211,238'
    : hud.hoverboardActive
      ? '56,189,248'
      : '226,242,255';

  return (
    <div
      data-testid="game-hud-root"
      data-coin-pulse={coinPulseActive ? 'active' : 'idle'}
      data-combo-pulse={comboPulseActive ? 'active' : 'idle'}
      data-drone-active={hud.droneActive ? 'active' : 'idle'}
      className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] pl-[max(0.5rem,env(safe-area-inset-left))] pr-[max(0.5rem,env(safe-area-inset-right))] sm:p-4"
    >
      {/* Realistic Peripheral Side-Edge Air Flow & Speed-Rush Streaks (0% center opacity — keeps road & obstacles razor sharp!) */}
      {speedEdgeRatio > 0.04 && (
        <div
          data-testid="hud-speed-edge-blur"
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none overflow-hidden transition-opacity duration-200"
          style={{ opacity: Math.min(1, 0.26 + speedEdgeRatio * 0.74) }}
        >
          {/* Left peripheral aerodynamic rush veil */}
          <div
            className="absolute inset-y-0 left-0 w-[17%] sm:w-[15%]"
            style={{
              background: `linear-gradient(to right, rgba(6,16,34,${(0.22 + speedEdgeRatio * 0.22).toFixed(2)}) 0%, rgba(${airRgb},${(0.06 + speedEdgeRatio * 0.08).toFixed(2)}) 38%, transparent 100%)`,
            }}
          />
          {/* Right peripheral aerodynamic rush veil */}
          <div
            className="absolute inset-y-0 right-0 w-[17%] sm:w-[15%]"
            style={{
              background: `linear-gradient(to left, rgba(6,16,34,${(0.22 + speedEdgeRatio * 0.22).toFixed(2)}) 0%, rgba(${airRgb},${(0.06 + speedEdgeRatio * 0.08).toFixed(2)}) 38%, transparent 100%)`,
            }}
          />
          {/* Animated horizontal wind-stream wisps hugging left & right camera borders */}
          {[
            { top: '16%', w: '13%', h: '1.5px', delay: '0s', mul: 1.0, op: 0.42 },
            { top: '28%', w: '17%', h: '2px', delay: '-0.22s', mul: 0.84, op: 0.56 },
            { top: '41%', w: '11%', h: '1.5px', delay: '-0.46s', mul: 1.12, op: 0.36 },
            { top: '54%', w: '18%', h: '2px', delay: '-0.14s', mul: 0.78, op: 0.58 },
            { top: '67%', w: '14%', h: '1.5px', delay: '-0.38s', mul: 0.94, op: 0.44 },
            { top: '79%', w: '12%', h: '1.5px', delay: '-0.58s', mul: 1.08, op: 0.38 },
          ].map((st, idx) => (
            <div key={`air_pair_${idx}`}>
              <div
                className="absolute left-0 rounded-full hud-air-streak-left"
                style={{
                  top: st.top,
                  width: st.w,
                  height: st.h,
                  animationDuration: `${(airStreakDurationSec * st.mul).toFixed(2)}s`,
                  animationDelay: st.delay,
                  background: `linear-gradient(to right, rgba(${airRgb},${(st.op * (0.65 + speedEdgeRatio * 0.35)).toFixed(2)}), rgba(${airRgb},0.06) 62%, transparent)`,
                }}
              />
              <div
                className="absolute right-0 rounded-full hud-air-streak-right"
                style={{
                  top: `calc(${st.top} + 2%)`,
                  width: st.w,
                  height: st.h,
                  animationDuration: `${(airStreakDurationSec * st.mul * 1.05).toFixed(2)}s`,
                  animationDelay: `${(-0.18 - idx * 0.13).toFixed(2)}s`,
                  background: `linear-gradient(to left, rgba(${airRgb},${(st.op * (0.65 + speedEdgeRatio * 0.35)).toFixed(2)}), rgba(${airRgb},0.06) 62%, transparent)`,
                }}
              />
            </div>
          ))}
          {/* Subtle vertical slipstream dust filaments along extreme side edges */}
          <div
            className="absolute left-[1.6%] top-0 w-[1.5px] h-[22%] hud-air-drift-vert"
            style={{
              animationDuration: `${(airStreakDurationSec * 1.25).toFixed(2)}s`,
              background: `linear-gradient(to bottom, transparent, rgba(${airRgb},0.40), transparent)`,
            }}
          />
          <div
            className="absolute right-[1.6%] top-0 w-[1.5px] h-[22%] hud-air-drift-vert"
            style={{
              animationDuration: `${(airStreakDurationSec * 1.15).toFixed(2)}s`,
              animationDelay: '-0.35s',
              background: `linear-gradient(to bottom, transparent, rgba(${airRgb},0.40), transparent)`,
            }}
          />
        </div>
      )}

      {/* Perimeter-Only Sky Drone Flight Edge Glow + Oncoming Flying Car Warning */}
      {hud.droneActive && (
        <div
          data-testid="hud-drone-aura"
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none"
          style={{
            boxShadow:
              hud.droneWarningLane !== null
                ? 'inset 0 0 42px rgba(244, 63, 94, 0.45), inset 0 0 92px rgba(34, 211, 238, 0.36)'
                : 'inset 0 0 38px rgba(34, 211, 238, 0.42), inset 0 0 88px rgba(56, 189, 248, 0.25)',
          }}
        />
      )}
      {hud.droneActive && hud.droneWarningLane !== null && (
        <div
          data-testid="hud-sky-car-warning"
          className="fixed top-[20%] left-1/2 -translate-x-1/2 pointer-events-none flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-600/92 border border-rose-300/60 shadow-[0_8px_24px_rgba(244,63,94,0.45)]"
        >
          <AlertTriangle className="w-3.5 h-3.5 text-amber-200 shrink-0" />
          <span className="text-[10px] font-black uppercase tracking-[0.14em] text-white whitespace-nowrap">
            {hud.droneWarningLane === -1
              ? 'FLYING CAR · LEFT'
              : hud.droneWarningLane === 1
                ? 'FLYING CAR · RIGHT'
                : 'FLYING CAR · CENTER'}
          </span>
        </div>
      )}
      {/* Dramatic Impact / Chromatic Death Vignette (non-fatal coin/pickup flashes removed to keep 3D road 100% clear) */}
      {showImpactFlash && (
        <div
          data-testid={`hud-flash-${hitFlash}`}
          className={`fixed inset-0 pointer-events-none transition-opacity duration-150 ${
            hitFlash === 'death' ? 'hud-death-chroma-shake' : ''
          }`}
          style={{
            background:
              hitFlash === 'death'
                ? 'radial-gradient(circle at center, rgba(244,63,94,0.12) 34%, rgba(225,29,72,0.58) 100%)'
                : undefined,
            boxShadow:
              hitFlash === 'death'
                ? 'inset 10px 0 65px rgba(244, 63, 94, 0.92), inset -10px 0 65px rgba(34, 211, 238, 0.72), inset 0 0 120px rgba(251, 146, 60, 0.6)'
                : 'inset 0 0 90px rgba(244, 63, 94, 0.78)',
          }}
        >
          {hitFlash === 'death' && (
            <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 flex justify-center">
              <div className="relative overflow-hidden px-6 py-3 rounded-2xl bg-[#0b070e]/95 border border-rose-500/45 text-center shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-rose-400/80 to-transparent"
                />
                <div className="text-[10px] font-bold uppercase tracking-[0.26em] text-rose-300/90">
                  Impact Detected · Run Ended
                </div>
                <div className="font-display mt-0.5 text-xl sm:text-2xl font-bold uppercase tracking-[0.14em] text-white">
                  Eliminated
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Top 1v1 Duel Cards + Central Live Scoreboard */}
      <div className="flex flex-col gap-1.5 sm:gap-2">
        <div className="w-full grid grid-cols-2 sm:grid-cols-[232px_1fr_232px] items-start gap-1.5 sm:gap-3">
          {/* Top-Left: Local Player + Left-Perimeter Gameplay Event & Achievement Dock (keeps center 3D road 100% clear!) */}
          <div
            data-testid="hud-your-team"
            className="contents sm:flex sm:flex-col sm:gap-1 sm:min-w-0 sm:order-1"
          >
            <div className="order-1 flex flex-col gap-1 min-w-0 sm:order-none">
              <div className="flex items-center justify-between px-2.5 py-1 rounded-lg bg-[#060b14]/88 border border-white/[0.10] text-[9.5px] font-semibold uppercase tracking-[0.14em]">
                <span className="text-sky-300/95 truncate">YOU</span>
                <span
                  className="text-slate-300 tabular-nums shrink-0 text-[9px]"
                  data-testid="hud-your-alive"
                >
                  {yourSummary.aliveCount}/1
                </span>
              </div>
              <div className="flex flex-col gap-1">
                {yourSummary.members.map((member) => (
                  <SquadMemberCard
                    key={`ally_${member.slot}`}
                    runner={member}
                    side="ally"
                    localPhotoUrl={localPhotoUrl}
                    localAvatarId={localAvatarId}
                    localFrameId={localFrameId}
                    speaking={member.isLocalPlayer && voiceState.localSpeaking}
                  />
                ))}
              </div>
            </div>

            {/* Active Gameplay Event Docked Cleanly on Left Perimeter (Row 3 Left on mobile, Left Col on desktop) */}
            {(hud.activeZoneEvent || recentAchievement || milestoneBanner !== null) && (
              <div className="order-4 flex flex-col gap-1 min-w-0 sm:order-none">
            {hud.activeZoneEvent && (
              <div
                data-testid="hud-zone-event"
                data-zone-event-id={hud.activeZoneEvent.id}
                className="relative flex flex-col gap-1 px-2.5 py-1.5 rounded-xl bg-[#080d16]/90 border border-white/14 shadow-[0_10px_22px_rgba(0,0,0,0.58)] overflow-hidden mt-0.5"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-3 top-0 h-px"
                  style={{
                    background: `linear-gradient(90deg, transparent, ${hud.activeZoneEvent.cssAccent}b0, transparent)`,
                  }}
                />
                <div className="flex items-center justify-between gap-1.5 leading-none">
                  <div className="flex items-center gap-1.5 min-w-0">
                    {hud.activeZoneEvent.id === 'cyber_storm' ? (
                      <Zap
                        className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0"
                        style={{ color: hud.activeZoneEvent.cssAccent }}
                      />
                    ) : hud.activeZoneEvent.id === 'neon_leak' ? (
                      <Sparkles
                        className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0"
                        style={{ color: hud.activeZoneEvent.cssAccent }}
                      />
                    ) : hud.activeZoneEvent.id === 'drone_blitz' ? (
                      <Crosshair
                        className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0"
                        style={{ color: hud.activeZoneEvent.cssAccent }}
                      />
                    ) : hud.activeZoneEvent.id === 'mag_rush' ? (
                      <Magnet
                        className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0"
                        style={{ color: hud.activeZoneEvent.cssAccent }}
                      />
                    ) : hud.activeZoneEvent.id === 'traffic_frenzy' ? (
                      <Car
                        className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0"
                        style={{ color: hud.activeZoneEvent.cssAccent }}
                      />
                    ) : hud.activeZoneEvent.id === 'zero_g_surge' ? (
                      <Orbit
                        className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0"
                        style={{ color: hud.activeZoneEvent.cssAccent }}
                      />
                    ) : hud.activeZoneEvent.id === 'golden_jackpot' ? (
                      <Coins
                        className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0"
                        style={{ color: hud.activeZoneEvent.cssAccent }}
                      />
                    ) : hud.activeZoneEvent.id === 'drone_rush' ? (
                      <Plane
                        className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0"
                        style={{ color: hud.activeZoneEvent.cssAccent }}
                      />
                    ) : hud.activeZoneEvent.id === 'eclipse_blackout' ? (
                      <Moon
                        className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0"
                        style={{ color: hud.activeZoneEvent.cssAccent }}
                      />
                    ) : hud.activeZoneEvent.id === 'hyper_slipstream' ? (
                      <FastForward
                        className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0"
                        style={{ color: hud.activeZoneEvent.cssAccent }}
                      />
                    ) : hud.activeZoneEvent.id === 'solar_gold_rush' ? (
                      <Coins
                        className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0"
                        style={{ color: hud.activeZoneEvent.cssAccent }}
                      />
                    ) : hud.activeZoneEvent.id === 'cyber_phantom' ? (
                      <Sparkles
                        className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0"
                        style={{ color: hud.activeZoneEvent.cssAccent }}
                      />
                    ) : hud.activeZoneEvent.id === 'thunder_run' ? (
                      <Zap
                        className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0"
                        style={{ color: hud.activeZoneEvent.cssAccent }}
                      />
                    ) : (
                      <Flame
                        className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0"
                        style={{ color: hud.activeZoneEvent.cssAccent }}
                      />
                    )}
                    <span
                      data-testid="hud-zone-event-name"
                      className="text-[9px] sm:text-[10.5px] font-black uppercase tracking-wider text-white truncate"
                    >
                      {hud.activeZoneEvent.name}
                    </span>
                  </div>
                  <span
                    data-testid="hud-zone-event-timer"
                    className="text-[9px] sm:text-[10.5px] font-black tabular-nums shrink-0"
                    style={{ color: hud.activeZoneEvent.cssAccent }}
                  >
                    {hud.activeZoneEvent.remainingSec.toFixed(1)}s
                  </span>
                </div>
                <span
                  data-testid="hud-zone-event-buff"
                  className="text-[8px] sm:text-[9px] font-bold uppercase tracking-wider text-slate-300 truncate"
                >
                  {hud.activeZoneEvent.buffLabel}
                </span>
                <div className="w-full h-1 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-[width] duration-100"
                    style={{
                      backgroundColor: hud.activeZoneEvent.cssAccent,
                      width: `${Math.max(
                        0,
                        Math.min(
                          100,
                          (hud.activeZoneEvent.remainingSec /
                            Math.max(0.1, hud.activeZoneEvent.durationSec)) *
                            100,
                        ),
                      )}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {/* Live Achievement Unlocked Toast (Left-Perimeter Obsidian Dock) */}
            {recentAchievement && (
              <div
                data-testid="hud-achievement-toast"
                className="relative overflow-hidden flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl bg-[#080d16]/92 border border-amber-400/30 shadow-[0_12px_24px_rgba(0,0,0,0.62)]"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-3 top-0 h-px bg-gradient-to-r from-transparent via-amber-300/65 to-transparent"
                />
                <div className="w-6 h-6 rounded-lg bg-amber-500/15 border border-amber-400/35 flex items-center justify-center shrink-0">
                  <Award className="w-3.5 h-3.5 text-amber-300" />
                </div>
                <div className="flex flex-col text-left leading-tight min-w-0">
                  <span className="text-[7px] sm:text-[8px] font-bold uppercase tracking-[0.16em] text-amber-300 truncate">
                    BADGE · {recentAchievement.code}
                  </span>
                  <span className="text-[9.5px] sm:text-[10.5px] font-bold uppercase tracking-wide text-slate-50 truncate">
                    {recentAchievement.title}
                  </span>
                </div>
              </div>
            )}

            {/* Sector Distance Milestone Callout (Left-Perimeter Obsidian Dock) */}
            {milestoneBanner !== null && !hud.activeZoneEvent && !recentAchievement && (
              <div
                data-testid="hud-milestone-banner"
                className="relative overflow-hidden flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl bg-[#080d16]/92 border border-sky-400/30 shadow-[0_12px_24px_rgba(0,0,0,0.62)]"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-3 top-0 h-px bg-gradient-to-r from-transparent via-sky-300/65 to-transparent"
                />
                <div className="w-6 h-6 rounded-lg bg-sky-500/15 border border-sky-400/35 flex items-center justify-center shrink-0">
                  <Award className="w-3.5 h-3.5 text-sky-300" />
                </div>
                <div className="flex flex-col text-left leading-tight min-w-0">
                  <span className="text-[7px] sm:text-[8px] font-bold uppercase tracking-[0.16em] text-sky-300">
                    SECTOR CLEARED
                  </span>
                  <span className="font-display text-[10px] sm:text-[11px] font-bold uppercase tracking-wide text-slate-50 tabular-nums truncate">
                    {milestoneBanner.toLocaleString()}M REACHED
                  </span>
                </div>
              </div>
            )}
              </div>
            )}
          </div>

          {/* Top-Center: Clean Slim HD Distance & Speed Telemetry Card (Row 2 full-width strip + Pause on mobile; Center col on desktop!) */}
          <div className="order-3 col-span-2 flex flex-row items-center justify-center gap-1.5 w-full min-w-0 sm:order-2 sm:col-span-1 sm:flex-col sm:w-auto sm:justify-self-center">
            <div
              className={`relative flex-1 max-w-[300px] sm:flex-none sm:max-w-none sm:w-fit sm:min-w-[276px] flex flex-col items-center px-3.5 py-1.5 sm:px-5 sm:py-2 rounded-2xl bg-[#060b14]/90 border shadow-[0_12px_28px_rgba(0,0,0,0.46)] overflow-visible transition-colors duration-150 ${
                hud.droneActive
                  ? 'border-cyan-400/55'
                  : coinPulseActive
                    ? 'border-amber-300/45'
                    : 'border-white/[0.11]'
              }`}
            >
              {/* Crisp top metallic cockpit highlight */}
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent ${
                  hud.droneActive
                    ? 'via-cyan-400/90'
                    : coinPulseActive
                      ? 'via-amber-300/85'
                      : 'via-sky-300/60'
                } to-transparent`}
              />
              <div className="w-full flex items-center justify-center gap-2 sm:gap-3">
                <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
                  <span className="font-display text-[11px] sm:text-sm font-bold text-sky-300 tabular-nums">
                    {yourSummary.aliveCount}
                  </span>
                  <span className="px-1.5 py-px rounded bg-white/8 text-[7.5px] sm:text-[9px] font-bold uppercase tracking-[0.18em] text-slate-300 border border-white/10">
                    VS
                  </span>
                  <span className="font-display text-[11px] sm:text-sm font-bold text-rose-400 tabular-nums">
                    {oppSummary.aliveCount}
                  </span>
                </div>

                {/* Mobile inline divider separating VS from live telemetry */}
                <span aria-hidden="true" className="h-5 w-px bg-white/18 shrink-0 sm:hidden" />

                {/* Crisp, Uncluttered Twin Telemetry: Distance (m) & Speed (km/h) ONLY — zero truncation */}
                <div className="flex items-center justify-center gap-2 sm:gap-6 sm:hidden">
                  <div className="flex flex-col items-center leading-none shrink-0">
                    <span className="text-[6.5px] font-extrabold uppercase tracking-[0.12em] text-cyan-200/80 mb-0.5">
                      DIST
                    </span>
                    <span
                      className="text-[13px] font-black text-cyan-300 tabular-nums tracking-tight whitespace-nowrap drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]"
                      aria-hidden="true"
                    >
                      {hud.distance.toLocaleString()}
                      <span className="text-[8.5px] font-extrabold text-cyan-200/85 ml-0.5">M</span>
                    </span>
                  </div>

                  <span aria-hidden="true" className="h-5 w-px bg-white/18 shrink-0" />

                  <div className="flex flex-col items-center leading-none shrink-0">
                    <span className="text-[6.5px] font-extrabold uppercase tracking-[0.12em] text-slate-300/80 mb-0.5">
                      SPEED
                    </span>
                    <span
                      aria-hidden="true"
                      className={`text-[13px] font-black tabular-nums tracking-tight whitespace-nowrap drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] ${
                        hud.droneActive
                          ? 'text-cyan-300'
                          : hud.activeZoneEvent && hud.activeZoneEvent.speedMultiplier > 1
                            ? 'text-cyan-200'
                            : 'text-white'
                      }`}
                    >
                      {hud.speedKmh}{' '}
                      <span className="text-[8px] font-extrabold text-slate-300">KM/H</span>
                    </span>
                  </div>
                </div>
              </div>

                {/* Desktop Twin Telemetry Row */}
              <div className="hidden sm:flex items-center justify-center gap-5 mt-1">
                <div className="flex flex-col items-center leading-none shrink-0">
                  <span className="text-[8.5px] font-semibold uppercase tracking-[0.16em] text-slate-400 mb-0.5">
                    Distance
                  </span>
                  <span
                    className="font-display text-2xl font-bold text-white tabular-nums tracking-tight whitespace-nowrap"
                    data-testid="hud-distance"
                  >
                    {hud.distance.toLocaleString()}
                    <span className="text-[11px] font-semibold text-sky-300 ml-0.5">M</span>
                  </span>
                </div>

                <span aria-hidden="true" className="h-7 w-px bg-white/12 shrink-0" />

                <div className="flex flex-col items-center leading-none shrink-0">
                  <span className="text-[8.5px] font-semibold uppercase tracking-[0.16em] text-slate-400 mb-0.5">
                    Speed
                  </span>
                  <span
                    data-testid="hud-speed-value"
                    className={`font-display text-2xl font-bold tabular-nums tracking-tight whitespace-nowrap ${
                      hud.droneActive
                        ? 'text-cyan-300'
                        : hud.activeZoneEvent && hud.activeZoneEvent.speedMultiplier > 1
                          ? 'text-sky-300'
                          : 'text-white'
                    }`}
                  >
                    {hud.speedKmh}{' '}
                    <span className="text-[10px] font-semibold text-slate-400">KM/H</span>
                  </span>
                </div>
              </div>

              {/* Optional compact bonus indicator row when active */}
              {(hud.multiplierValue > 1 || hud.stuntComboMultiplier > 1) && (
                <div className="flex items-center gap-1 mt-1">
                  {hud.multiplierValue > 1 && (
                    <span
                      key={`mult_${comboPulseSeq}`}
                      className={`px-1 py-0.2 rounded bg-amber-400 text-slate-950 font-black text-[8px] sm:text-[9px] uppercase inline-block ${
                        comboPulseSeq > 0 ? 'hud-combo-badge-pulse' : ''
                      }`}
                    >
                      2X
                    </span>
                  )}
                  {hud.stuntComboMultiplier > 1 && (
                    <span
                      key={`score_combo_${comboPulseSeq}`}
                      data-testid="hud-score-combo-mult"
                      className={`px-1 py-0.2 rounded bg-cyan-400 text-slate-950 font-black text-[8px] sm:text-[9px] uppercase tabular-nums inline-block ${
                        comboPulseSeq > 0 ? 'hud-combo-badge-pulse' : ''
                      }`}
                    >
                      x{hud.stuntComboMultiplier % 1 === 0 ? hud.stuntComboMultiplier.toFixed(0) : hud.stuntComboMultiplier.toFixed(1)}
                    </span>
                  )}
                </div>
              )}

              {/* Integrated Live Velocity Telemetry Bar */}
              <div className="w-full h-[2.5px] mt-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${speedBarGradient} transition-[width] duration-150`}
                  style={{ width: `${speedPct}%` }}
                />
              </div>

              {/* 5-Segment Live Highway Threat Stage Bar + Distance-Scaled Traffic Speed Readout */}
              {hud.highwayStageLabel && (() => {
                const stg = Math.max(1, Math.min(5, hud.highwayStage ?? 1));
                const trafficBoost = Math.max(0, hud.trafficSpeedBoostPct ?? 0);
                return (
                  <div className="w-full flex flex-col items-center gap-1 mt-1">
                    <div
                      aria-hidden="true"
                      className="w-full max-w-[168px] grid grid-cols-5 gap-1"
                    >
                      {[1, 2, 3, 4, 5].map((n) => (
                        <span
                          key={n}
                          className={`h-[2.5px] rounded-full transition-colors duration-300 ${
                            n <= stg
                              ? stg >= 5
                                ? 'bg-rose-400'
                                : stg >= 4
                                  ? 'bg-orange-400'
                                  : stg >= 3
                                    ? 'bg-amber-300'
                                    : 'bg-sky-300'
                              : 'bg-white/[0.10]'
                          }`}
                        />
                      ))}
                    </div>
                    <div
                      data-testid="hud-highway-stage"
                      className="max-w-full truncate text-[8px] sm:text-[9px] font-semibold uppercase tracking-[0.14em] text-slate-300/85 tabular-nums whitespace-nowrap"
                    >
                      {hud.droneActive
                        ? `SKY DRONE · ALT ${Math.round(hud.droneAltitudeM)}M`
                        : trafficBoost > 0
                          ? `STG ${stg} · ${hud.highwayStageLabel} · TRAFFIC +${trafficBoost}%`
                          : `STG ${stg} · ${hud.highwayStageLabel}`}
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Live Voice Chat Controls (Left: Microphone, Center: Pause, Right: Speaker Volume) */}
            <div
              data-testid="hud-voice-pause-bar"
              className="flex flex-col items-center gap-1 pointer-events-auto shrink-0"
              onPointerDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-center gap-1 sm:gap-2">
                {/* Left of Pause: Live Microphone Toggle — active ONLY when matched with a live human opponent */}
                {hasLiveHumanOpponent && (
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.stopPropagation();
                      e.currentTarget.blur();
                      onToggleVoiceMic?.();
                    }}
                    aria-label={
                      voiceState.micEnabled
                        ? 'Turn Off Live Microphone'
                        : 'Turn On Live Microphone'
                    }
                    aria-pressed={voiceState.micEnabled}
                    data-testid="hud-voice-mic-btn"
                    className={`relative flex items-center justify-center w-9 h-9 rounded-xl border cursor-pointer shadow-[0_6px_18px_rgba(0,0,0,0.75)] transition-all ${
                      voiceState.micEnabled
                        ? 'bg-emerald-500/25 hover:bg-emerald-500/35 border-emerald-400 text-emerald-200 shadow-[0_0_16px_rgba(16,185,129,0.45)]'
                        : 'bg-[#07132b]/94 hover:bg-[#13254c]/95 border-slate-500/80 hover:border-cyan-300 text-slate-300'
                    }`}
                  >
                    {voiceState.micEnabled ? (
                      <Mic className="w-4 h-4 text-emerald-300" />
                    ) : (
                      <MicOff className="w-4 h-4 text-rose-400" />
                    )}
                    {voiceState.localSpeaking && (
                      <span
                        aria-hidden="true"
                        className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.95)]"
                      />
                    )}
                  </button>
                )}

                {/* Center: Pause Button */}
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.stopPropagation();
                    e.currentTarget.blur();
                    onPause();
                  }}
                  aria-label="Pause Game"
                  data-testid="hud-pause-btn"
                  className="flex items-center justify-center gap-1.5 w-10 h-10 sm:w-auto sm:px-3.5 sm:h-8 rounded-xl bg-[#080d16]/90 hover:bg-[#141c2b] border border-white/15 hover:border-amber-300/50 text-slate-100 cursor-pointer shadow-[0_6px_16px_rgba(0,0,0,0.52)] transition-colors"
                >
                  <Pause className="w-3.5 h-3.5 text-slate-200" />
                  <span className="hidden sm:inline text-[10.5px] font-bold uppercase tracking-[0.14em]">
                    Pause
                  </span>
                </button>

                {onToggleFullscreen && (
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.stopPropagation();
                      e.currentTarget.blur();
                      onToggleFullscreen();
                    }}
                    aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
                    title={isFullscreen ? 'Exit Fullscreen (F)' : 'Enter Fullscreen (F)'}
                    data-testid="hud-fullscreen-btn"
                    className="hidden sm:flex items-center justify-center w-8 h-8 rounded-xl bg-[#080d16]/90 hover:bg-[#141c2b] border border-white/15 hover:border-sky-300/50 text-slate-200 cursor-pointer shadow-[0_6px_16px_rgba(0,0,0,0.52)] transition-colors"
                  >
                    {isFullscreen ? (
                      <Minimize2 className="w-3.5 h-3.5" />
                    ) : (
                      <Maximize2 className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}

                {/* Right of Pause: Opponent Voice Speaker Toggle — active ONLY when matched with a live human opponent */}
                {hasLiveHumanOpponent && (
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.stopPropagation();
                      e.currentTarget.blur();
                      onToggleVoiceSpeaker?.();
                    }}
                    aria-label={
                      voiceState.speakerEnabled
                        ? 'Mute Live Voice Speaker'
                        : 'Enable Live Voice Speaker'
                    }
                    aria-pressed={voiceState.speakerEnabled}
                    data-testid="hud-voice-speaker-btn"
                    className={`relative flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-xl border cursor-pointer shadow-[0_6px_18px_rgba(0,0,0,0.75)] transition-all ${
                      voiceState.speakerEnabled
                        ? 'bg-cyan-500/22 hover:bg-cyan-500/32 border-cyan-300/85 text-cyan-200 shadow-[0_0_14px_rgba(34,211,238,0.35)]'
                        : 'bg-[#07132b]/94 hover:bg-[#13254c]/95 border-rose-400/75 text-rose-300'
                    }`}
                  >
                    {voiceState.speakerEnabled ? (
                      <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-300" />
                    ) : (
                      <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-400" />
                    )}
                    {voiceState.remoteSpeaking && voiceState.speakerEnabled && (
                      <span
                        aria-hidden="true"
                        className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(34,211,238,0.95)]"
                      />
                    )}
                  </button>
                )}
              </div>

              {voiceStatusLabel && (
                <div
                  data-testid="hud-voice-status"
                  className={`px-2 py-0.5 rounded-md text-[8px] sm:text-[9px] font-black uppercase tracking-[0.14em] border shadow-md whitespace-nowrap ${
                    voiceState.status === 'permission_denied' || voiceState.status === 'error'
                      ? 'bg-rose-950/90 border-rose-400/70 text-rose-200'
                      : voiceState.micEnabled
                        ? 'bg-emerald-950/90 border-emerald-400/70 text-emerald-200'
                        : 'bg-[#061126]/90 border-slate-600/80 text-slate-300'
                  }`}
                >
                  {voiceStatusLabel}
                </div>
              )}
            </div>
          </div>

          {/* Top-Right: Opponent / Solo Run Status + Right-Perimeter Combo & Near-Miss Dock (center road 100% clear!) */}
          <div
            data-testid="hud-opp-team"
            className="contents sm:flex sm:flex-col sm:gap-1 sm:min-w-0 sm:order-3"
          >
            <div className="order-2 flex flex-col gap-1 min-w-0 sm:order-none">
              <div className="flex items-center justify-between px-2.5 py-1 rounded-lg bg-[#0e080e]/86 border border-white/[0.10] text-[9.5px] font-semibold uppercase tracking-[0.14em]">
                <span className="text-rose-300/95 truncate">
                  {oppSummary.totalCount > 0 ? 'OPPONENT' : 'SOLO RUN'}
                </span>
                <span
                  className="text-slate-300 tabular-nums shrink-0 text-[9px]"
                  data-testid="hud-opp-alive"
                >
                  {oppSummary.totalCount > 0 ? `${oppSummary.aliveCount}/${oppSummary.totalCount}` : '1P'}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                {oppSummary.members.length > 0 ? (
                  <>
                    {oppSummary.members.map((member) => (
                      <SquadMemberCard
                        key={`enemy_${member.slot}`}
                        runner={member}
                        side="enemy"
                        speaking={voiceState.remoteSpeaking && voiceState.speakerEnabled}
                      />
                    ))}
                    {(() => {
                      const localRunner = yourSummary.members.find((m) => m.isLocalPlayer);
                      const rival = oppSummary.members[0];
                      if (!rival) return null;
                      const gapM = Math.round((localRunner?.distance ?? hud.distance) - rival.distance);
                      return (
                        <div
                          data-testid="hud-duel-gap"
                          className={`flex items-center justify-between gap-1.5 px-2.5 py-1 rounded-lg border text-[8.5px] sm:text-[9.5px] font-bold uppercase tracking-[0.12em] tabular-nums whitespace-nowrap ${
                            gapM > 0
                              ? 'bg-[#061412]/84 border-emerald-400/35 text-emerald-300'
                              : gapM < 0
                                ? 'bg-[#16080f]/84 border-rose-400/35 text-rose-300'
                                : 'bg-[#060b14]/84 border-white/[0.12] text-amber-200'
                          }`}
                        >
                          <span className="text-slate-400 font-semibold">GAP</span>
                          <span>
                            {gapM > 0
                              ? `+${gapM}m AHEAD`
                              : gapM < 0
                                ? `${gapM}m BEHIND`
                                : 'TIED'}
                          </span>
                        </div>
                      );
                    })()}
                  </>
                ) : (
                  <div className="relative overflow-hidden px-3 py-2 rounded-xl border border-white/[0.12] bg-[#060b14]/90 shadow-[0_8px_20px_rgba(0,0,0,0.45)] flex flex-col items-center text-center leading-tight">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-sky-300/45 to-transparent"
                    />
                    <span className="font-display text-[10.5px] sm:text-xs font-bold uppercase tracking-[0.08em] text-white">
                      Solo Practice
                    </span>
                    <span className="text-[8.5px] sm:text-[9.5px] font-semibold uppercase tracking-[0.12em] text-sky-300/90 mt-0.5">
                      Distance Run Active
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Visual Stunt Combo Multiplier Badge with Responsive Pulse Animation (Row 3 Right on mobile, Right Col on desktop) */}
            {(hud.stuntComboCount > 0 || (nearMissAlert && hud.stuntComboCount === 0)) && (
              <div className="order-5 flex flex-col gap-1 min-w-0 sm:order-none">
            {hud.stuntComboCount > 0 && (
              <div
                key={`combo_card_${comboPulseSeq}`}
                data-testid="hud-stunt-combo"
                className={`flex flex-col gap-1 px-2.5 py-1.5 rounded-xl bg-[#080d16]/90 border border-sky-400/35 shadow-[0_8px_20px_rgba(0,0,0,0.58)] mt-0.5 ${
                  comboPulseSeq > 0 ? 'hud-combo-badge-pulse' : ''
                }`}
              >
                <div className="w-full flex items-center justify-between gap-1.5 leading-none">
                  <div className="flex flex-col text-left min-w-0">
                    <span className="text-[7px] sm:text-[9px] font-black uppercase tracking-[0.14em] text-cyan-300 truncate">
                      {hud.stuntComboReason || 'STUNT STREAK'}
                    </span>
                    <span
                      data-testid="hud-stunt-combo-count"
                      className="text-[10px] sm:text-xs font-black uppercase tracking-wide text-white tabular-nums"
                    >
                      {hud.stuntComboCount} COMBO
                    </span>
                  </div>
                  <span
                    data-testid="hud-stunt-combo-multiplier"
                    className="px-1.5 py-0.5 rounded-md bg-gradient-to-r from-amber-300 via-yellow-300 to-cyan-300 text-slate-950 font-black text-[11px] sm:text-sm uppercase tracking-tight tabular-nums shadow-[0_0_12px_rgba(250,204,21,0.55)] shrink-0"
                  >
                    x{hud.stuntComboMultiplier % 1 === 0 ? hud.stuntComboMultiplier.toFixed(0) : hud.stuntComboMultiplier.toFixed(1)}
                  </span>
                </div>
                <div className="w-full h-1 rounded-full bg-slate-900/95 border border-cyan-400/35 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 via-sky-300 to-amber-300 transition-[width] duration-100"
                    style={{
                      width: `${Math.max(
                        0,
                        Math.min(
                          100,
                          (hud.stuntComboTimer / Math.max(0.1, hud.stuntComboMaxDuration)) * 100,
                        ),
                      )}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {/* Transient NEAR MISS! Sparks Callout (Right Perimeter Dock) */}
            {nearMissAlert && hud.stuntComboCount === 0 && (
              <div
                data-testid="hud-near-miss"
                className="hud-combo-badge-pulse self-end px-2.5 py-1 rounded-lg bg-gradient-to-r from-cyan-500/95 via-sky-400/95 to-amber-400/95 border border-white/80 text-slate-950 font-black text-[10px] sm:text-xs uppercase tracking-widest shadow-[0_0_18px_rgba(56,189,248,0.75)] mt-0.5"
              >
                NEAR MISS!
              </div>
            )}
              </div>
            )}
          </div>
        </div>

        {/* Spectate / Elimination Action Banner if local runner is out while teammates remain alive */}
        {localEliminatedWhileTeamAlive && (
          <div
            data-testid="squad-spectate-bar"
            className="pointer-events-auto relative overflow-hidden mx-auto mt-1 w-full max-w-md rounded-2xl bg-[#070c16]/94 border border-amber-300/35 px-4 py-3.5 shadow-[0_18px_44px_rgba(0,0,0,0.78)] flex flex-col items-center gap-2 text-center"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-amber-300/65 to-transparent"
            />
            <span className="font-display text-xs sm:text-sm font-bold uppercase tracking-[0.1em] text-amber-300">
              Eliminated · {yourSummary.aliveCount} Teammate
              {yourSummary.aliveCount > 1 ? 'S' : ''} STILL RUNNING
            </span>
            <p className="text-[11px] text-slate-300">
              Your squad is still in the match! Revive to keep running or fast-forward to see who wins.
            </p>
            <div className="flex items-center justify-center gap-2 w-full">
              {!revivedOnce && (
                <button
                  type="button"
                  onClick={onReviveInMatch}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wide cursor-pointer"
                >
                  <HeartHandshake className="w-4 h-4" />
                  <span>Revive (Save Me)</span>
                </button>
              )}
              <button
                type="button"
                data-testid="fast-forward-match-btn"
                onClick={onFastForwardMatch}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black text-xs uppercase tracking-wide cursor-pointer"
              >
                <FastForward className="w-4 h-4" />
                <span>Finish Match</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Mobile-Only Ergonomic Touch Action Controls (Never rendered on PC/desktop) */}
      {isMobileControls && !localEliminatedWhileTeamAlive && (
        <div
          data-testid="mobile-touch-controls"
          className="pointer-events-none flex items-end justify-between w-full mb-2 px-0.5"
        >
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              data-testid="mobile-btn-left"
              aria-label="Move Left"
              onTouchStart={(e) => e.stopPropagation()}
              onPointerDown={(e) => {
                e.stopPropagation();
                onControlAction?.('left');
              }}
              className="w-13 h-13 rounded-2xl bg-[#060c18]/72 active:bg-sky-500/35 border border-white/[0.18] active:border-sky-300/70 text-slate-100 flex items-center justify-center shadow-[0_8px_20px_rgba(0,0,0,0.45)] touch-none select-none active:scale-95 transition-transform"
            >
              <ChevronLeft className="w-7 h-7 stroke-[2.5]" />
            </button>
            <button
              type="button"
              data-testid="mobile-btn-right"
              aria-label="Move Right"
              onTouchStart={(e) => e.stopPropagation()}
              onPointerDown={(e) => {
                e.stopPropagation();
                onControlAction?.('right');
              }}
              className="w-13 h-13 rounded-2xl bg-[#060c18]/72 active:bg-sky-500/35 border border-white/[0.18] active:border-sky-300/70 text-slate-100 flex items-center justify-center shadow-[0_8px_20px_rgba(0,0,0,0.45)] touch-none select-none active:scale-95 transition-transform"
            >
              <ChevronRight className="w-7 h-7 stroke-[2.5]" />
            </button>
          </div>
          <div className="pointer-events-auto flex flex-col items-end gap-2">
            <button
              type="button"
              data-testid="mobile-btn-jump"
              aria-label="Jump"
              onTouchStart={(e) => e.stopPropagation()}
              onPointerDown={(e) => {
                e.stopPropagation();
                onControlAction?.('jump');
              }}
              className="w-13 h-13 rounded-2xl bg-[#060c18]/72 active:bg-emerald-500/35 border border-emerald-300/25 active:border-emerald-300/75 text-emerald-200 flex items-center justify-center shadow-[0_8px_20px_rgba(0,0,0,0.45)] touch-none select-none active:scale-95 transition-transform"
            >
              <ChevronUp className="w-7 h-7 stroke-[2.5]" />
            </button>
            {!hud.hoverboardActive && (
              <button
                type="button"
                data-testid="mobile-btn-slide"
                aria-label="Slide"
                onTouchStart={(e) => e.stopPropagation()}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onControlAction?.('slide');
                }}
                className="w-13 h-13 rounded-2xl bg-[#060c18]/72 active:bg-amber-500/35 border border-amber-300/25 active:border-amber-300/75 text-amber-200 flex items-center justify-center shadow-[0_8px_20px_rgba(0,0,0,0.45)] touch-none select-none active:scale-95 transition-transform"
              >
                <ChevronDown className="w-7 h-7 stroke-[2.5]" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Bottom Executive Obsidian Telemetry Footer (Zero Center Road Obstruction) */}
      <div className="relative flex items-end justify-between gap-2.5 sm:gap-4 w-full">
        {/* Bottom-Left: Active Power-Up Rails + Unified Environment & Run Coin Telemetry Module */}
        <div className="flex flex-col gap-1.5 min-w-0 max-w-[58vw] sm:max-w-[360px]">
          {hud.droneActive && hud.droneRemaining > 0 && (
            <div
              data-testid="hud-drone-bar"
              className="relative overflow-hidden flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-[#060b14]/90 border border-cyan-400/45 shadow-[0_10px_24px_rgba(0,0,0,0.55)]"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-3 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/80 to-transparent"
              />
              <div className="w-6 h-6 rounded-lg bg-cyan-500/18 border border-cyan-400/40 flex items-center justify-center shrink-0">
                <Plane className="w-3.5 h-3.5 text-cyan-300" />
              </div>
              <div className="flex-1 min-w-[108px] sm:min-w-[136px]">
                <div className="flex justify-between gap-2 text-[9px] font-bold uppercase tracking-[0.14em] tabular-nums">
                  <span className="text-cyan-300">Sky Drone · {Math.round(hud.droneAltitudeM)}m</span>
                  <span className="text-slate-100">{hud.droneRemaining.toFixed(1)}s</span>
                </div>
                <div className="h-[3px] w-full bg-white/[0.1] rounded-full overflow-hidden mt-1">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 via-sky-300 to-amber-300 rounded-full transition-[width] duration-75"
                    style={{
                      width: `${Math.min(100, (hud.droneRemaining / Math.max(0.1, hud.droneMax)) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {hud.magnetRemaining > 0 && (
            <div className="relative overflow-hidden flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-[#060b14]/90 border border-sky-400/30 shadow-[0_10px_24px_rgba(0,0,0,0.52)]">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-3 top-0 h-px bg-gradient-to-r from-transparent via-sky-300/70 to-transparent"
              />
              <div className="w-6 h-6 rounded-lg bg-sky-500/15 border border-sky-400/35 flex items-center justify-center shrink-0">
                <MagnetSvgIcon className="w-3.5 h-3.5" />
              </div>
              <div className="flex-1 min-w-[108px] sm:min-w-[132px]">
                <div className="flex justify-between gap-2 text-[9px] font-bold uppercase tracking-[0.14em] tabular-nums">
                  <span className="text-sky-300">Magnet</span>
                  <span className="text-slate-100">{hud.magnetRemaining.toFixed(1)}s</span>
                </div>
                <div className="h-[3px] w-full bg-white/[0.1] rounded-full overflow-hidden mt-1">
                  <div
                    className="h-full bg-gradient-to-r from-sky-400 to-cyan-200 rounded-full transition-[width] duration-75"
                    style={{ width: `${Math.min(100, (hud.magnetRemaining / hud.magnetMax) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {hud.multiplierRemaining > 0 && (
            <div
              key={`mult_bar_${comboPulseSeq}`}
              className={`relative overflow-hidden flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-[#060b14]/90 border border-amber-400/30 shadow-[0_10px_24px_rgba(0,0,0,0.52)] ${
                comboPulseSeq > 0 ? 'hud-combo-badge-pulse' : ''
              }`}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-3 top-0 h-px bg-gradient-to-r from-transparent via-amber-300/70 to-transparent"
              />
              <div className="w-6 h-6 rounded-lg bg-amber-500/15 border border-amber-400/35 flex items-center justify-center shrink-0">
                <MultiplierSvgIcon className="w-3.5 h-3.5" />
              </div>
              <div className="flex-1 min-w-[108px] sm:min-w-[132px]">
                <div className="flex justify-between gap-2 text-[9px] font-bold uppercase tracking-[0.14em] tabular-nums">
                  <span className="text-amber-300">2x Bonus</span>
                  <span className="text-slate-100">{hud.multiplierRemaining.toFixed(1)}s</span>
                </div>
                <div className="h-[3px] w-full bg-white/[0.1] rounded-full overflow-hidden mt-1">
                  <div
                    className="h-full bg-gradient-to-r from-amber-400 to-yellow-200 rounded-full transition-[width] duration-75"
                    style={{ width: `${Math.min(100, (hud.multiplierRemaining / hud.multiplierMax) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Unified Obsidian Bottom-Left Dock: Live Run Coins + District & Weather */}
          <div className="relative flex items-center rounded-xl bg-[#060b14]/90 border border-white/[0.12] shadow-[0_12px_28px_rgba(0,0,0,0.54)] overflow-hidden">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent"
            />
            <div
              key={`dock_coin_${coinPulseSeq}`}
              className={`relative flex items-center gap-1.5 px-2.5 sm:px-3 py-2 border-r border-white/[0.08] shrink-0 ${
                coinPulseSeq > 0 ? 'hud-coin-badge-pulse' : ''
              }`}
            >
              <CoinSvgIcon className="w-4 h-4 shrink-0" />
              <span
                data-testid="hud-run-coins"
                className="font-display text-xs sm:text-sm font-bold text-amber-300 tabular-nums leading-none"
              >
                +{hud.runCoins.toLocaleString()}
              </span>
              {coinEarnEvent && (
                <span
                  key={`coin_delta_${coinEarnEvent.id}`}
                  className="hud-coin-delta-pop absolute -top-4 right-1 text-[10px] font-bold text-amber-200 tabular-nums pointer-events-none"
                >
                  +{coinEarnEvent.amount}
                </span>
              )}
            </div>

            <div className="flex flex-col justify-center px-2.5 sm:px-3 py-1.5 min-w-0 leading-tight">
              <span
                className="text-[9.5px] sm:text-[10.5px] font-bold uppercase tracking-[0.12em] text-sky-300 truncate"
                data-testid="hud-zone"
              >
                {hud.zoneName}
              </span>
              <div className="hidden sm:flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-slate-400 truncate mt-0.5">
                <span className="text-slate-200" data-testid="hud-sky-theme">
                  {hud.skyThemeName}
                </span>
                <span aria-hidden="true" className="text-slate-600">
                  ·
                </span>
                <span data-testid="hud-weather">{hud.activeWeather}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom-Center (PC/Desktop ONLY): Refined Keycap Guide (Auto-fades after 220m) */}
        {!isMobileControls && !localEliminatedWhileTeamAlive && hud.distance < 220 && (
          <div
            data-testid="hud-mini-tutorial"
            className="pointer-events-none flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-[#060b14]/88 border border-white/[0.12] text-[9.5px] font-semibold uppercase tracking-[0.12em] text-slate-300 whitespace-nowrap shadow-[0_10px_24px_rgba(0,0,0,0.46)] transition-opacity duration-300 shrink-0"
            style={{ opacity: hud.distance > 165 ? Math.max(0, (220 - hud.distance) / 55) : 0.94 }}
          >
            <span className="inline-flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded bg-white/[0.08] border border-white/[0.14] text-[9px] font-bold text-sky-300 leading-none">
                A/D
              </kbd>
              <span className="text-slate-400">Lane</span>
            </span>
            <span aria-hidden="true" className="h-3 w-px bg-white/[0.1]" />
            <span className="inline-flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded bg-white/[0.08] border border-white/[0.14] text-[9px] font-bold text-emerald-300 leading-none">
                ↑
              </kbd>
              <span className="text-slate-400">Jump</span>
            </span>
            {!hud.hoverboardActive ? (
              <>
                <span aria-hidden="true" className="h-3 w-px bg-white/[0.1]" />
                <span className="inline-flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded bg-white/[0.08] border border-white/[0.14] text-[9px] font-bold text-amber-300 leading-none">
                    ↓
                  </kbd>
                  <span className="text-slate-400">Slide</span>
                </span>
                <span aria-hidden="true" className="h-3 w-px bg-white/[0.1]" />
                <span className="inline-flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded bg-white/[0.08] border border-white/[0.14] text-[9px] font-bold text-slate-100 leading-none">
                    Space
                  </kbd>
                  <span className="text-slate-400">Board</span>
                </span>
              </>
            ) : (
              <>
                <span aria-hidden="true" className="h-3 w-px bg-white/[0.1]" />
                <span className="text-sky-300 font-bold">Jump Active</span>
              </>
            )}
          </div>
        )}

        {/* Bottom-Right: Executive Obsidian Hoverboard Shield Module (Tappable on Mobile ONLY) */}
        <div className={`${isMobileControls ? 'pointer-events-auto' : 'pointer-events-none'} shrink-0`}>
          {hud.hoverboardActive ? (
            <div className="relative overflow-hidden flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#060b14]/92 border border-sky-400/40 shadow-[0_12px_28px_rgba(0,0,0,0.56)]">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-sky-300/75 to-transparent"
              />
              <div className="w-8 h-8 rounded-lg bg-sky-500/16 border border-sky-400/40 flex items-center justify-center shrink-0">
                <HoverboardSvgIcon className="w-4.5 h-4.5" accent={trail.cssColor} />
              </div>
              <div className="w-[96px] sm:w-[116px]">
                <div className="flex justify-between items-baseline text-[9.5px] font-bold uppercase tracking-[0.12em] tabular-nums">
                  <span className="text-sky-300">Shield On</span>
                  <span className="text-white">{hud.hoverboardRemaining.toFixed(1)}s</span>
                </div>
                <div className="h-[3.5px] w-full bg-white/[0.10] rounded-full overflow-hidden mt-1.5">
                  <div
                    className="h-full bg-gradient-to-r from-sky-400 to-cyan-200 rounded-full transition-[width] duration-75"
                    style={{
                      width: `${Math.min(100, (hud.hoverboardRemaining / hud.hoverboardMax) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          ) : isMobileControls ? (
            <button
              type="button"
              data-testid="hud-board-status"
              onTouchStart={(e) => e.stopPropagation()}
              onPointerDown={(e) => {
                e.stopPropagation();
                if (hud.hoverboardCharges > 0) onControlAction?.('hoverboard');
              }}
              className={`relative overflow-hidden flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#060b14]/90 border shadow-[0_12px_28px_rgba(0,0,0,0.54)] touch-none select-none active:scale-95 transition-transform ${
                hud.hoverboardCharges > 0
                  ? 'border-sky-400/40 text-slate-100 active:bg-sky-500/25'
                  : 'border-white/[0.08] text-slate-500'
              }`}
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent ${
                  hud.hoverboardCharges > 0 ? 'via-sky-300/60' : 'via-white/10'
                } to-transparent`}
              />
              <div
                className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${
                  hud.hoverboardCharges > 0
                    ? 'bg-sky-500/18 border-sky-400/40'
                    : 'bg-white/[0.04] border-white/[0.08]'
                }`}
              >
                <HoverboardSvgIcon
                  className="w-4.5 h-4.5"
                  accent={hud.hoverboardCharges > 0 ? '#38bdf8' : '#64748b'}
                />
              </div>
              <div className="flex flex-col text-left leading-tight">
                <div className="flex items-center gap-2">
                  <span className="font-display text-[11px] font-bold uppercase tracking-[0.08em]">
                    Board
                  </span>
                  <span
                    className="flex items-center gap-1"
                    aria-label={`${hud.hoverboardCharges} charges remaining`}
                  >
                    {[0, 1, 2].map((slot) => (
                      <span
                        key={slot}
                        className={`h-1.5 w-2.5 rounded-full transition-colors ${
                          slot < Math.min(3, hud.hoverboardCharges)
                            ? 'bg-sky-300'
                            : 'bg-white/[0.12]'
                        }`}
                      />
                    ))}
                  </span>
                  {hud.hoverboardCharges > 3 && (
                    <span className="text-[9.5px] font-bold text-sky-300 tabular-nums">
                      +{hud.hoverboardCharges - 3}
                    </span>
                  )}
                </div>
                <div className="mt-1 text-[8.5px] text-sky-300 font-semibold uppercase tracking-[0.12em]">
                  Tap · {hud.hoverboardCharges} Left
                </div>
              </div>
            </button>
          ) : (
            <div
              data-testid="hud-board-status"
              className={`relative overflow-hidden flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#060b14]/90 border shadow-[0_12px_28px_rgba(0,0,0,0.54)] ${
                hud.hoverboardCharges > 0
                  ? 'border-white/[0.14] text-slate-100'
                  : 'border-white/[0.08] text-slate-500'
              }`}
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent ${
                  hud.hoverboardCharges > 0 ? 'via-sky-300/50' : 'via-white/10'
                } to-transparent`}
              />
              <div
                className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${
                  hud.hoverboardCharges > 0
                    ? 'bg-sky-500/15 border-sky-400/35'
                    : 'bg-white/[0.04] border-white/[0.08]'
                }`}
              >
                <HoverboardSvgIcon
                  className="w-4.5 h-4.5"
                  accent={hud.hoverboardCharges > 0 ? '#38bdf8' : '#64748b'}
                />
              </div>
              <div className="flex flex-col text-left leading-tight">
                <div className="flex items-center gap-2">
                  <span className="font-display text-[11px] sm:text-xs font-bold uppercase tracking-[0.08em]">
                    Board
                  </span>
                  <span
                    className="flex items-center gap-1"
                    aria-label={`${hud.hoverboardCharges} charges remaining`}
                  >
                    {[0, 1, 2].map((slot) => (
                      <span
                        key={slot}
                        className={`h-1.5 w-2.5 rounded-full transition-colors ${
                          slot < Math.min(3, hud.hoverboardCharges)
                            ? 'bg-sky-300'
                            : 'bg-white/[0.12]'
                        }`}
                      />
                    ))}
                  </span>
                  {hud.hoverboardCharges > 3 && (
                    <span className="text-[9.5px] font-bold text-sky-300 tabular-nums">
                      +{hud.hoverboardCharges - 3}
                    </span>
                  )}
                </div>
                <div className="mt-1 text-[8.5px] text-slate-400 font-semibold uppercase tracking-[0.12em]">
                  Press Space
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

