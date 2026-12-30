import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  Car,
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
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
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
  const accentBar = !runner.alive
    ? 'bg-slate-600'
    : runner.isLocalPlayer
      ? 'bg-gradient-to-b from-amber-300 via-yellow-400 to-cyan-400'
      : isAlly
        ? 'bg-cyan-400'
        : 'bg-rose-500';

  const cardSurface = !runner.alive
    ? 'bg-[#070d1a]/92 border-slate-600/80 opacity-80'
    : runner.isLocalPlayer
      ? 'bg-gradient-to-r from-[#07152e]/94 via-[#0b1f40]/92 to-[#061126]/95 border-cyan-300/90 ring-1 ring-cyan-400/35 shadow-[0_8px_24px_rgba(0,0,0,0.72),0_0_18px_rgba(34,211,238,0.22),inset_0_1px_0_rgba(186,230,253,0.34)]'
      : isAlly
        ? 'bg-[#07142b]/92 border-cyan-400/80 ring-1 ring-cyan-400/25 shadow-[0_6px_20px_rgba(0,0,0,0.72)]'
        : 'bg-gradient-to-r from-[#190b22]/94 via-[#210f2a]/92 to-[#11081b]/95 border-rose-400/90 ring-1 ring-rose-500/30 shadow-[0_8px_24px_rgba(0,0,0,0.72),0_0_16px_rgba(244,63,94,0.2),inset_0_1px_0_rgba(253,164,175,0.28)]';

  const avatarBorder = !runner.alive
    ? 'border-slate-600 grayscale'
    : runner.isLocalPlayer
      ? 'border-amber-300'
      : isAlly
        ? 'border-cyan-400'
        : 'border-rose-400';

  return (
    <div
      data-testid={`hud-card-${side}-${runner.slot}`}
      className={`relative flex items-center gap-1.5 px-1.5 py-1 sm:gap-2 sm:px-2.5 sm:py-1.5 rounded-xl border min-w-0 ${cardSurface}`}
    >
      {/* Crisp Left/Right Pro Accent Stripe */}
      <span
        aria-hidden="true"
        className={`w-[3px] sm:w-1 self-stretch rounded-full shrink-0 ${accentBar}`}
      />

      {/* Sharp Framed Runner Avatar (Clean Frame — No Slot Number Badge) */}
      <div className="relative shrink-0">
        <PlayerAvatarSvg
          className={`w-[30px] h-[30px] sm:w-10 sm:h-10 rounded-lg ${(runner.isLocalPlayer && localFrameId) || runner.equippedAvatarFrameId || runner.aiFrameId ? '' : `border-2 ${avatarBorder}`} shadow-[0_2px_8px_rgba(0,0,0,0.65)]`}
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
        {speaking && (
          <span
            aria-label="Speaking"
            className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-400 border border-slate-950 flex items-center justify-center shadow-[0_0_8px_rgba(52,211,153,0.85)]"
          >
            <Mic className="w-2 h-2 text-slate-950" />
          </span>
        )}
      </div>

      {/* High-Contrast Player Name, Status Badge & Live Distance */}
      <div className="flex flex-col min-w-0 flex-1 leading-tight">
        <div className="flex items-center justify-between gap-1 min-w-0">
          <span
            className={`text-[11px] sm:text-xs font-black uppercase tracking-wide truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] ${
              !runner.alive ? 'text-slate-400 line-through' : 'text-white'
            }`}
          >
            {runner.playerName}
          </span>
          {runner.isLocalPlayer && runner.alive && (
            <span className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[8px] font-black uppercase tracking-wider shrink-0">
              YOU
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-1 mt-0.5 min-w-0">
          <span
            className={`text-[9px] sm:text-[10px] font-bold uppercase tracking-wide truncate ${
              !runner.alive
                ? 'text-rose-400'
                : isAlly
                  ? 'text-cyan-300'
                  : 'text-rose-300'
            }`}
          >
            {runner.alive ? runner.title : 'ELIMINATED'}
          </span>
          <span
            className={`text-[10px] sm:text-xs font-black tabular-nums shrink-0 ${
              !runner.alive
                ? 'text-slate-400'
                : runner.isLocalPlayer
                  ? 'text-amber-300'
                  : 'text-white'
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
}: GameHUDProps) {
  const trail = getTrailConfig(equippedTrail);
  const yourSummary = computeTeamSummary(squadMatch.runners, squadMatch.userTeam);
  const oppSummary = computeTeamSummary(squadMatch.runners, getOpponentTeam(squadMatch.userTeam));
  const speedPct = Math.max(4, Math.min(100, (hud.speedKmh / 100) * 100));
  const speedBarGradient =
    hud.nitroActive || hud.speedKmh >= 94
      ? 'from-orange-400 via-amber-300 to-cyan-300'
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
        (hud.nitroActive ? 0.25 : 0),
    ),
  );
  const airStreakDurationSec = Math.max(0.28, 0.92 - speedEdgeRatio * 0.56);
  const airRgb = hud.nitroActive
    ? '251,146,60'
    : hud.hoverboardActive
      ? '56,189,248'
      : '226,242,255';

  return (
    <div
      data-testid="game-hud-root"
      data-coin-pulse={coinPulseActive ? 'active' : 'idle'}
      data-combo-pulse={comboPulseActive ? 'active' : 'idle'}
      data-nitro-active={hud.nitroActive ? 'active' : 'idle'}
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

      {/* Perimeter-Only Hypersonic Nitro Edge Glow (0% center opacity — keeps oncoming 3D road crystal clear!) */}
      {hud.nitroActive && (
        <div
          data-testid="hud-nitro-aura"
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none hud-nitro-edge-pulse"
          style={{
            boxShadow:
              'inset 0 0 42px rgba(255, 107, 26, 0.62), inset 0 0 92px rgba(34, 211, 238, 0.34)',
          }}
        />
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
              <div
                className="px-5 py-2 rounded-xl bg-[#180712]/94 border-2 border-rose-500 text-center"
                style={{
                  boxShadow:
                    '-4px 0 18px rgba(244, 63, 94, 0.85), 4px 0 18px rgba(34, 211, 238, 0.75), 0 0 42px rgba(244, 63, 94, 0.65)',
                }}
              >
                <div className="text-[10px] font-black uppercase tracking-[0.28em] text-amber-300">
                  SIGNAL LOST · IMPACT DETECTED
                </div>
                <div
                  className="text-lg sm:text-2xl font-black uppercase tracking-widest text-white"
                  style={{
                    textShadow: '-2px 0 #f43f5e, 2px 0 #22d3ee',
                  }}
                >
                  ELIMINATED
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
              <div className="flex items-center justify-between px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg bg-[#061126]/92 border border-cyan-300/85 ring-1 ring-cyan-400/25 shadow-[0_4px_16px_rgba(0,0,0,0.72)] text-[9.5px] sm:text-[11px] font-black uppercase tracking-wider">
                <span className="text-cyan-200 truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">YOU</span>
                <span
                  className="px-1.5 py-0.2 rounded bg-cyan-400/20 text-cyan-100 tabular-nums shrink-0"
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
                className="relative flex flex-col gap-1 px-2.5 py-1.5 rounded-xl bg-[#050a14]/92 border border-white/14 shadow-[0_10px_24px_rgba(0,0,0,0.72)] overflow-hidden mt-0.5"
                style={{
                  borderLeftWidth: '3px',
                  borderLeftColor: hud.activeZoneEvent.cssAccent,
                }}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-3 top-0 h-[1px]"
                  style={{
                    background: `linear-gradient(90deg, ${hud.activeZoneEvent.cssAccent}90, transparent)`,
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
                    ) : hud.activeZoneEvent.id === 'nitro_rush' ? (
                      <FastForward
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
                className="relative overflow-hidden flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-[#091224]/96 to-[#050a16]/96 border border-white/15 border-l-[3px] border-l-amber-400 shadow-[0_12px_26px_rgba(0,0,0,0.82)]"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-2 top-0 h-px bg-gradient-to-r from-transparent via-amber-300/65 to-transparent"
                />
                <div className="w-6 h-6 rounded-lg bg-amber-500/18 border border-amber-300/45 flex items-center justify-center shrink-0">
                  <Award className="w-3.5 h-3.5 text-amber-300" />
                </div>
                <div className="flex flex-col text-left leading-tight min-w-0">
                  <span className="text-[7px] sm:text-[8px] font-black uppercase tracking-[0.16em] text-amber-300 truncate">
                    BADGE · {recentAchievement.code}
                  </span>
                  <span className="text-[9.5px] sm:text-[10.5px] font-black uppercase tracking-wide text-white truncate">
                    {recentAchievement.title}
                  </span>
                </div>
              </div>
            )}

            {/* Sector Distance Milestone Callout (Left-Perimeter Obsidian Dock) */}
            {milestoneBanner !== null && !hud.activeZoneEvent && !recentAchievement && (
              <div
                data-testid="hud-milestone-banner"
                className="relative overflow-hidden flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-[#091529]/96 to-[#050a16]/96 border border-white/15 border-l-[3px] border-l-cyan-400 shadow-[0_12px_26px_rgba(0,0,0,0.82)]"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-2 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/65 to-transparent"
                />
                <div className="w-6 h-6 rounded-lg bg-cyan-500/18 border border-cyan-300/45 flex items-center justify-center shrink-0">
                  <Award className="w-3.5 h-3.5 text-cyan-300" />
                </div>
                <div className="flex flex-col text-left leading-tight min-w-0">
                  <span className="text-[7px] sm:text-[8px] font-black uppercase tracking-[0.16em] text-cyan-300">
                    SECTOR CLEARED
                  </span>
                  <span className="text-[10px] sm:text-[10.5px] font-black uppercase tracking-wide text-white tabular-nums truncate">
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
              className={`relative flex-1 max-w-[300px] sm:flex-none sm:max-w-none sm:w-fit sm:min-w-[268px] flex flex-col items-center px-3 py-1.5 sm:px-6 sm:py-2 rounded-2xl bg-gradient-to-b from-[#0a1936]/95 via-[#050d20]/95 to-[#040916]/96 border ring-1 ring-white/10 shadow-[0_12px_32px_rgba(0,0,0,0.82),0_0_24px_rgba(14,165,233,0.22),inset_0_1px_0_rgba(224,242,254,0.38)] overflow-visible transition-colors duration-150 ${
                hud.nitroActive
                  ? 'border-orange-400/95 shadow-[0_12px_32px_rgba(0,0,0,0.84),0_0_28px_rgba(255,107,26,0.45)]'
                  : coinPulseActive
                    ? 'border-amber-300/90'
                    : 'border-cyan-300/75'
              }`}
            >
              {/* Crisp top metallic highlight beam */}
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-x-4 top-0 h-[2px] bg-gradient-to-r from-transparent ${
                  hud.nitroActive
                    ? 'via-orange-400'
                    : coinPulseActive
                      ? 'via-amber-300'
                      : 'via-cyan-300/90'
                } to-transparent`}
              />
              <div className="w-full flex items-center justify-center gap-2 sm:gap-3">
                <div className="flex items-center gap-1 sm:gap-3 shrink-0">
                  <span className="text-[11px] sm:text-base font-black text-cyan-300 tabular-nums drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
                    {yourSummary.aliveCount}
                  </span>
                  <span className="px-1 sm:px-1.5 py-0.5 rounded bg-white/8 text-[7.5px] sm:text-[10px] font-black uppercase tracking-[0.16em] sm:tracking-[0.2em] text-slate-200 border border-white/10">
                    VS
                  </span>
                  <span className="text-[11px] sm:text-base font-black text-rose-400 tabular-nums drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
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
                        hud.nitroActive
                          ? 'text-orange-300'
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
              <div className="hidden sm:flex items-center justify-center gap-6 mt-1">
                <div className="flex flex-col items-center leading-none shrink-0">
                  <span className="text-[9px] font-extrabold uppercase tracking-[0.14em] text-cyan-200/80 mb-0.5">
                    DIST
                  </span>
                  <span
                    className="text-2xl font-black text-cyan-300 tabular-nums tracking-tight whitespace-nowrap drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]"
                    data-testid="hud-distance"
                  >
                    {hud.distance.toLocaleString()}
                    <span className="text-xs font-extrabold text-cyan-200/85 ml-0.5">M</span>
                  </span>
                </div>

                <span aria-hidden="true" className="h-8 w-px bg-white/18 shrink-0" />

                <div className="flex flex-col items-center leading-none shrink-0">
                  <span className="text-[9px] font-extrabold uppercase tracking-[0.14em] text-slate-300/80 mb-0.5">
                    SPEED
                  </span>
                  <span
                    data-testid="hud-speed-value"
                    className={`text-2xl font-black tabular-nums tracking-tight whitespace-nowrap drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] ${
                      hud.nitroActive
                        ? 'text-orange-300'
                        : hud.activeZoneEvent && hud.activeZoneEvent.speedMultiplier > 1
                          ? 'text-cyan-200'
                          : 'text-white'
                    }`}
                  >
                    {hud.speedKmh}{' '}
                    <span className="text-xs font-extrabold text-slate-300">KM/H</span>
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

              {/* Integrated Live HD Velocity Telemetry Bar */}
              <div className="w-full h-[3px] mt-1.5 rounded-full bg-slate-800/90 overflow-hidden">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${speedBarGradient} transition-[width] duration-150`}
                  style={{ width: `${speedPct}%` }}
                />
              </div>

              {/* Live Highway Threat Escalation Stage (Stage 1..5, unboxed inline telemetry) */}
              {hud.highwayStageLabel && (
                <div
                  data-testid="hud-highway-stage"
                  className="mt-1 max-w-full truncate text-[7.5px] sm:text-[9px] font-black uppercase tracking-[0.08em] sm:tracking-[0.16em] text-cyan-200/85 tabular-nums whitespace-nowrap"
                >
                  {hud.nitroActive
                    ? 'NITRO · INVULN'
                    : `STG ${hud.highwayStage ?? 1} · ${hud.highwayStageLabel}`}
                </div>
              )}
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
                  className="flex items-center justify-center gap-1.5 w-10 h-10 sm:w-auto sm:px-3.5 sm:h-9 rounded-xl bg-[#07132b]/94 hover:bg-[#13254c]/95 border border-cyan-300/80 hover:border-amber-300 text-white cursor-pointer shadow-[0_6px_18px_rgba(0,0,0,0.75)] transition-colors"
                >
                  <Pause className="w-4 h-4 text-cyan-300" />
                  <span className="hidden sm:inline text-[11px] font-black uppercase tracking-wider">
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
                    className="hidden sm:flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#07132b]/94 hover:bg-[#13254c]/95 border border-cyan-300/65 hover:border-amber-300 text-cyan-200 cursor-pointer shadow-[0_6px_18px_rgba(0,0,0,0.75)] transition-colors"
                  >
                    {isFullscreen ? (
                      <Minimize2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    ) : (
                      <Maximize2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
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
              <div className="flex items-center justify-between px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg bg-[#190922]/92 border border-rose-400/85 ring-1 ring-rose-500/25 shadow-[0_4px_16px_rgba(0,0,0,0.72)] text-[9.5px] sm:text-[11px] font-black uppercase tracking-wider">
                <span className="text-rose-200 truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                  {oppSummary.totalCount > 0 ? 'OPPONENT' : 'SOLO RUN'}
                </span>
                <span
                  className="px-1.5 py-0.2 rounded bg-rose-500/25 text-rose-100 tabular-nums shrink-0"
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
                          className={`flex items-center justify-between gap-1 px-2 sm:px-2.5 py-0.5 rounded-lg border text-[8.5px] sm:text-[10px] font-black uppercase tracking-wider tabular-nums whitespace-nowrap ${
                            gapM > 0
                              ? 'bg-emerald-950/90 border-emerald-400/75 text-emerald-300'
                              : gapM < 0
                                ? 'bg-rose-950/90 border-rose-400/75 text-rose-300'
                                : 'bg-[#0b152a]/92 border-amber-300/65 text-amber-200'
                          }`}
                        >
                          <span>RACE GAP</span>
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
                  <div className="px-2.5 py-2 rounded-xl border-2 border-slate-700/90 bg-[#091224]/96 shadow-[0_6px_18px_rgba(0,0,0,0.72)] flex flex-col items-center text-center leading-tight">
                    <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-white">
                      Solo Practice
                    </span>
                    <span className="text-[9px] sm:text-[10px] font-bold text-cyan-300 mt-0.5">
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
                className={`flex flex-col gap-1 px-2 py-1.5 sm:px-2.5 rounded-xl bg-[#06132b]/92 border-2 border-cyan-300/90 ring-1 ring-amber-300/40 shadow-[0_6px_20px_rgba(0,0,0,0.78),0_0_16px_rgba(34,211,238,0.36)] mt-0.5 ${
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
            className="pointer-events-auto mx-auto mt-1 w-full max-w-md rounded-xl bg-[#091228]/95 border-2 border-amber-300/80 px-4 py-3 shadow-[0_12px_32px_rgba(0,0,0,0.85)] flex flex-col items-center gap-2 text-center"
          >
            <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-amber-300">
              YOU ARE ELIMINATED · {yourSummary.aliveCount} TEAMMATE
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

      {/* Bottom Perimeter Clusters (Solid High-Contrast Passive Readouts Only — No Buttons) */}
      <div className="flex items-end justify-between gap-3">
        {/* Bottom-Left: Mobile Coins + Active Power-Up Timers (including Hypersonic Nitro) & District Info */}
        <div className="flex flex-col gap-1.5 min-w-[140px]">
          <div className="relative inline-flex sm:hidden items-center gap-1.5 w-fit">
            <div
              key={`mob_coin_${coinPulseSeq}`}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#061024]/92 border border-amber-300/85 shadow-[0_4px_14px_rgba(0,0,0,0.72)] ${
                coinPulseSeq > 0 ? 'hud-coin-badge-pulse' : ''
              }`}
            >
              <CoinSvgIcon className="w-3.5 h-3.5" />
              <span className="text-xs font-black text-amber-300 tabular-nums drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                +{hud.runCoins}
              </span>
            </div>
            {coinEarnEvent && (
              <span
                key={`coin_delta_${coinEarnEvent.id}`}
                className="hud-coin-delta-pop text-[11px] font-black text-yellow-200 tabular-nums drop-shadow-[0_2px_6px_rgba(250,204,21,0.85)]"
              >
                +{coinEarnEvent.amount}
              </span>
            )}
          </div>
          <div className="w-fit max-w-[calc(100vw-180px)] sm:max-w-none truncate px-2.5 py-1.5 rounded-xl bg-[#050a14]/84 backdrop-blur-md border border-white/14 shadow-[0_8px_20px_rgba(0,0,0,0.68)] text-[9.5px] sm:text-[11px] font-extrabold uppercase tracking-wider text-slate-200 whitespace-nowrap">
            <span className="text-cyan-300" data-testid="hud-zone">{hud.zoneName}</span>
            <span className="hidden sm:inline mx-1.5 text-slate-600">·</span>
            <span className="hidden sm:inline text-slate-200" data-testid="hud-sky-theme">{hud.skyThemeName}</span>
            <span className="hidden sm:inline mx-1.5 text-slate-600">·</span>
            <span className="hidden sm:inline text-slate-300" data-testid="hud-weather">{hud.activeWeather}</span>
          </div>

          {hud.nitroActive && hud.nitroRemaining > 0 && (
            <div
              data-testid="hud-nitro-bar"
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#050a14]/88 backdrop-blur-md border border-white/14 border-l-[3px] border-l-orange-400 shadow-[0_10px_22px_rgba(0,0,0,0.75)]"
            >
              <div className="w-6 h-6 rounded-lg bg-orange-500/16 border border-orange-400/40 flex items-center justify-center shrink-0">
                <Flame className="w-3.5 h-3.5 text-orange-400" />
              </div>
              <div className="flex-1 min-w-[116px]">
                <div className="flex justify-between gap-2 text-[9.5px] font-black uppercase tracking-wider text-white tabular-nums">
                  <span className="text-orange-300">NITRO</span>
                  <span className="text-slate-200">{hud.nitroRemaining.toFixed(1)}s</span>
                </div>
                <div className="h-1 w-full bg-white/10 rounded-full overflow-hidden mt-1">
                  <div
                    className="h-full bg-gradient-to-r from-orange-400 to-amber-300 rounded-full"
                    style={{
                      width: `${Math.min(100, (hud.nitroRemaining / Math.max(0.1, hud.nitroMax)) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {hud.magnetRemaining > 0 && (
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#050a14]/88 backdrop-blur-md border border-white/14 border-l-[3px] border-l-cyan-400 shadow-[0_10px_22px_rgba(0,0,0,0.72)]">
              <div className="w-6 h-6 rounded-lg bg-cyan-500/14 border border-cyan-400/35 flex items-center justify-center shrink-0">
                <MagnetSvgIcon className="w-3.5 h-3.5" />
              </div>
              <div className="flex-1 min-w-[116px]">
                <div className="flex justify-between gap-2 text-[9.5px] font-black uppercase tracking-wider text-white tabular-nums">
                  <span className="text-cyan-300">Magnet</span>
                  <span className="text-slate-200">{hud.magnetRemaining.toFixed(1)}s</span>
                </div>
                <div className="h-1 w-full bg-white/10 rounded-full overflow-hidden mt-1">
                  <div
                    className="h-full bg-cyan-400 rounded-full"
                    style={{ width: `${Math.min(100, (hud.magnetRemaining / hud.magnetMax) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {hud.multiplierRemaining > 0 && (
            <div
              key={`mult_bar_${comboPulseSeq}`}
              className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#050a14]/88 backdrop-blur-md border border-white/14 border-l-[3px] border-l-amber-400 shadow-[0_10px_22px_rgba(0,0,0,0.72)] ${
                comboPulseSeq > 0 ? 'hud-combo-badge-pulse' : ''
              }`}
            >
              <div className="w-6 h-6 rounded-lg bg-amber-500/14 border border-amber-400/35 flex items-center justify-center shrink-0">
                <MultiplierSvgIcon className="w-3.5 h-3.5" />
              </div>
              <div className="flex-1 min-w-[116px]">
                <div className="flex justify-between gap-2 text-[9.5px] font-black uppercase tracking-wider text-white tabular-nums">
                  <span className="text-amber-300">2x Bonus</span>
                  <span className="text-slate-200">{hud.multiplierRemaining.toFixed(1)}s</span>
                </div>
                <div className="h-1 w-full bg-white/10 rounded-full overflow-hidden mt-1">
                  <div
                    className="h-full bg-amber-400 rounded-full"
                    style={{ width: `${Math.min(100, (hud.multiplierRemaining / hud.multiplierMax) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom-Right: Cohesive Obsidian Hoverboard Shield Status */}
        <div className="pointer-events-none">
          {hud.hoverboardActive ? (
            <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#050a14]/88 backdrop-blur-md border border-white/14 border-r-[3px] border-r-cyan-400 shadow-[0_10px_24px_rgba(0,0,0,0.78)]">
              <div className="w-7 h-7 rounded-lg bg-cyan-500/14 border border-cyan-400/40 flex items-center justify-center shrink-0">
                <HoverboardSvgIcon className="w-4 h-4" accent={trail.cssColor} />
              </div>
              <div className="w-24">
                <div className="flex justify-between text-[9.5px] font-black uppercase tracking-wider text-white tabular-nums">
                  <span className="text-cyan-300">Shield</span>
                  <span className="text-slate-200">{hud.hoverboardRemaining.toFixed(1)}s</span>
                </div>
                <div className="h-1 w-full bg-white/10 rounded-full overflow-hidden mt-1">
                  <div
                    className="h-full bg-cyan-400 rounded-full"
                    style={{
                      width: `${Math.min(100, (hud.hoverboardRemaining / hud.hoverboardMax) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div
              data-testid="hud-board-status"
              className={`flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#050a14]/86 backdrop-blur-md border font-bold text-xs uppercase tracking-wider shadow-[0_10px_22px_rgba(0,0,0,0.72)] ${
                hud.hoverboardCharges > 0
                  ? 'border-white/16 border-r-[3px] border-r-cyan-400/90 text-white'
                  : 'border-white/10 text-slate-400'
              }`}
            >
              <div
                className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${
                  hud.hoverboardCharges > 0
                    ? 'bg-cyan-500/14 border-cyan-400/35'
                    : 'bg-slate-900 border-white/10'
                }`}
              >
                <HoverboardSvgIcon
                  className="w-4 h-4"
                  accent={hud.hoverboardCharges > 0 ? '#38bdf8' : '#64748b'}
                />
              </div>
              <div className="text-left leading-tight">
                <div className="text-[11px] font-black tracking-wider">Board [{hud.hoverboardCharges}]</div>
                <div className="text-[9px] text-slate-400 font-semibold tracking-wider">
                  Space / 2x Tap
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Live in-run mini-tutorial prompt strip (fades away automatically after 180m) */}
      {!localEliminatedWhileTeamAlive && hud.distance < 180 && (
        <div
          data-testid="hud-mini-tutorial"
          className={`pointer-events-none fixed left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 sm:gap-2 px-3 py-1.5 rounded-xl bg-[#050a14]/82 backdrop-blur-md border border-white/14 text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-slate-100 whitespace-nowrap shadow-[0_8px_24px_rgba(0,0,0,0.68)] transition-all duration-300 ${
            hud.hoverboardActive ? 'bottom-16 sm:bottom-5' : hud.hoverboardRemaining > 0 ? 'bottom-28 sm:bottom-[124px]' : 'bottom-16 sm:bottom-5'
          }`}
          style={{ opacity: hud.distance > 140 ? Math.max(0, (180 - hud.distance) / 40) : 0.94 }}
        >
          <span className="text-cyan-300">←/→</span>
          <span className="text-slate-300/80">Lane</span>
          <span className="text-slate-600">·</span>
          <span className="text-emerald-300">↑</span>
          <span className="text-slate-300/80">Jump</span>
          {!hud.hoverboardActive && (
            <>
              <span className="text-slate-600">·</span>
              <span className="text-amber-300">↓</span>
              <span className="text-slate-300/80">Slide</span>
              <span className="text-slate-600">·</span>
              <span className="text-fuchsia-300">Space</span>
              <span className="text-slate-300/80">Board</span>
            </>
          )}
          {hud.hoverboardActive && (
            <>
              <span className="text-slate-600">·</span>
              <span className="text-cyan-300">Jump Only</span>
            </>
          )}
        </div>
      )}
    </div>
  );
});

