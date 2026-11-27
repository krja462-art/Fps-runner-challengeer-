import React from 'react';
import { FastForward, HeartHandshake, Pause } from 'lucide-react';
import { getTrailConfig } from '../game/economy';
import {
  computeTeamSummary,
  getOpponentTeam,
  type SquadMatchState,
  type SquadRunner,
} from '../game/squadMatch';
import type { HoverboardTrailId, HUDState } from '../game/types';
import { computeCoinBurstIntensity } from '../game/vfxEffects';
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
  localEliminatedWhileTeamAlive: boolean;
  revivedOnce: boolean;
  onPause: () => void;
  onReviveInMatch: () => void;
  onFastForwardMatch: () => void;
}

function SquadMemberCard({
  runner,
  side,
  localPhotoUrl,
  localAvatarId,
  localFrameId,
}: {
  runner: SquadRunner;
  side: 'ally' | 'enemy';
  localPhotoUrl?: string;
  localAvatarId?: string;
  localFrameId?: string;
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
      className={`relative flex items-center gap-2 px-2 py-1.5 sm:px-2.5 sm:py-2 rounded-xl border-2 overflow-hidden ${cardSurface}`}
    >
      {/* Crisp Left/Right Pro Accent Stripe */}
      <span
        aria-hidden="true"
        className={`w-1 self-stretch rounded-full shrink-0 ${accentBar}`}
      />

      {/* Sharp Framed Runner Avatar */}
      <div className="relative shrink-0">
        <PlayerAvatarSvg
          className={`w-8 h-8 sm:w-10 sm:h-10 rounded-lg ${runner.isLocalPlayer && localFrameId ? '' : `border-2 ${avatarBorder}`} shadow-[0_2px_8px_rgba(0,0,0,0.65)]`}
          avatarStyle={runner.avatarId}
          avatarId={runner.isLocalPlayer ? localAvatarId : undefined}
          frameId={runner.isLocalPlayer ? localFrameId : undefined}
          photoUrl={runner.isLocalPlayer ? localPhotoUrl : ''}
        />
        <span
          className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded text-[8px] font-black flex items-center justify-center tabular-nums shadow ${
            !runner.alive
              ? 'bg-slate-700 text-slate-300'
              : runner.isLocalPlayer
                ? 'bg-amber-400 text-slate-950'
                : isAlly
                  ? 'bg-cyan-400 text-slate-950'
                  : 'bg-rose-500 text-white'
          }`}
        >
          {runner.slot}
        </span>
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

export function GameHUD({
  hud,
  squadMatch,
  equippedTrail,
  localPhotoUrl,
  localAvatarId,
  localFrameId,
  hitFlash,
  coinEarnEvent = null,
  nearMissAlert = false,
  localEliminatedWhileTeamAlive,
  revivedOnce,
  onPause,
  onReviveInMatch,
  onFastForwardMatch,
}: GameHUDProps) {
  const trail = getTrailConfig(equippedTrail);
  const yourSummary = computeTeamSummary(squadMatch.runners, squadMatch.userTeam);
  const oppSummary = computeTeamSummary(squadMatch.runners, getOpponentTeam(squadMatch.userTeam));
  const coinBurst = coinEarnEvent
    ? computeCoinBurstIntensity(coinEarnEvent.combo, hud.speedKmh, coinEarnEvent.multiplied)
    : null;
  const screenPulseActive = Boolean(coinEarnEvent && coinBurst?.triggerScreenPulse);

  return (
    <div
      data-testid="game-hud-root"
      data-coin-pulse={screenPulseActive ? coinBurst?.burstTier : 'idle'}
      className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-2 sm:p-4 transition-transform duration-150 ease-out"
      style={{
        transform: screenPulseActive
          ? `scale(${coinBurst?.pulseScale ?? 1.015})`
          : 'scale(1)',
      }}
    >
      {/* Gold-Tinted Radial UI Burst Overlay on Coin Collection & High-Speed Combos */}
      {coinEarnEvent && coinBurst && (
        <div
          key={`gold-burst-${coinEarnEvent.id}`}
          data-testid="hud-coin-gold-burst"
          className="fixed inset-0 pointer-events-none hud-coin-gold-burst"
          style={
            {
              '--hud-gold-opacity': String(coinBurst.goldGlowOpacity),
              background:
                coinBurst.burstTier === 'overdrive'
                  ? 'radial-gradient(circle at 50% 14%, rgba(254, 240, 138, 0.52) 0%, rgba(250, 204, 21, 0.24) 36%, rgba(245, 158, 11, 0.0) 74%)'
                  : 'radial-gradient(circle at 50% 14%, rgba(253, 224, 71, 0.36) 0%, rgba(250, 204, 21, 0.14) 32%, rgba(245, 158, 11, 0.0) 68%)',
              boxShadow:
                coinBurst.triggerScreenPulse
                  ? 'inset 0 0 85px rgba(250, 204, 21, 0.42), inset 0 0 26px rgba(254, 249, 195, 0.35)'
                  : 'inset 0 0 42px rgba(250, 204, 21, 0.22)',
            } as React.CSSProperties
          }
        />
      )}

      {/* Screen Hit / Shield / Coin Gold / Dramatic Chromatic Death Shatter Vignette */}
      {hitFlash && (
        <div
          data-testid={`hud-flash-${hitFlash}`}
          className={`fixed inset-0 pointer-events-none transition-opacity duration-150 ${
            hitFlash === 'death' ? 'hud-death-chroma-shake' : ''
          }`}
          style={{
            background:
              hitFlash === 'death'
                ? 'radial-gradient(circle at center, rgba(244,63,94,0.12) 34%, rgba(225,29,72,0.58) 100%)'
                : hitFlash === 'gold'
                  ? 'radial-gradient(circle at center, rgba(250,204,21,0) 54%, rgba(250,204,21,0.28) 100%)'
                  : undefined,
            boxShadow:
              hitFlash === 'death'
                ? 'inset 10px 0 65px rgba(244, 63, 94, 0.92), inset -10px 0 65px rgba(34, 211, 238, 0.72), inset 0 0 120px rgba(251, 146, 60, 0.6)'
                : hitFlash === 'red'
                  ? 'inset 0 0 90px rgba(244, 63, 94, 0.78)'
                  : hitFlash === 'gold'
                    ? 'inset 0 0 70px rgba(250, 204, 21, 0.5)'
                    : 'inset 0 0 90px rgba(0, 240, 255, 0.72)',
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
      <div className="flex flex-col gap-2">
        <div className="w-full grid grid-cols-[minmax(130px,146px)_1fr_minmax(130px,146px)] sm:grid-cols-[232px_1fr_232px] items-start gap-1.5 sm:gap-3">
          {/* Top-Left: Local Player (Glassmorphic High-Contrast Pro Esports Card) */}
          <div data-testid="hud-your-team" className="flex flex-col gap-1 min-w-0">
            <div className="flex items-center justify-between px-2.5 py-1 rounded-lg bg-[#061126]/92 border border-cyan-300/85 ring-1 ring-cyan-400/25 shadow-[0_4px_16px_rgba(0,0,0,0.72)] text-[9px] sm:text-[11px] font-black uppercase tracking-wider">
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
                />
              ))}
            </div>
          </div>

          {/* Top-Center: Glassmorphic High-Contrast Live Scoreboard & Pause Button */}
          <div className="flex flex-col items-center gap-1.5 min-w-0 w-full justify-self-center">
            <div className="w-full max-w-[114px] sm:w-auto sm:max-w-none flex flex-col items-center px-2 py-1.5 sm:px-5 sm:py-2 rounded-xl bg-[#061024]/92 border-2 border-cyan-400/60 ring-1 ring-white/10 shadow-[0_8px_28px_rgba(0,0,0,0.8),0_0_20px_rgba(14,165,233,0.18),inset_0_1px_0_rgba(255,255,255,0.2)]">
              <div className="flex items-center gap-1.5 sm:gap-3">
                <span className="text-xs sm:text-lg font-black text-cyan-300 tabular-nums drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
                  {yourSummary.aliveCount}
                </span>
                <span className="text-[9px] sm:text-[11px] font-black uppercase tracking-widest text-slate-300">
                  VS
                </span>
                <span className="text-xs sm:text-lg font-black text-rose-400 tabular-nums drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
                  {oppSummary.aliveCount}
                </span>
              </div>

              <div className="flex items-baseline gap-1 mt-0.5">
                <span
                  className="text-base sm:text-3xl font-black text-white tabular-nums tracking-tight leading-none drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]"
                  data-testid="hud-score"
                >
                  {hud.score.toLocaleString()}
                </span>
                {hud.multiplierValue > 1 && (
                  <span className="px-1 py-0.2 rounded bg-amber-400 text-slate-950 font-black text-[9px] sm:text-[10px] uppercase">
                    2X
                  </span>
                )}
                {hud.stuntComboMultiplier > 1 && (
                  <span
                    data-testid="hud-score-combo-mult"
                    className="px-1 py-0.2 rounded bg-cyan-400 text-slate-950 font-black text-[9px] sm:text-[10px] uppercase tabular-nums"
                  >
                    x{hud.stuntComboMultiplier % 1 === 0 ? hud.stuntComboMultiplier.toFixed(0) : hud.stuntComboMultiplier.toFixed(1)}
                  </span>
                )}
              </div>

              <div className="flex flex-col sm:flex-row items-center sm:gap-2 text-[9px] sm:text-[11px] font-bold uppercase text-slate-100 tabular-nums whitespace-nowrap mt-0.5 leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                <span className="text-cyan-300 font-extrabold" data-testid="hud-distance">
                  {hud.distance}m
                </span>
                <span className="hidden sm:inline text-slate-400">·</span>
                <span className="text-white">{hud.speedKmh} km/h</span>
                <span className="hidden sm:inline text-slate-400">·</span>
                <span
                  className={`hidden sm:inline font-extrabold transition-transform duration-150 ${
                    coinEarnEvent ? 'text-yellow-200 scale-110' : 'text-amber-300'
                  }`}
                  data-testid="hud-coins"
                >
                  +{hud.runCoins}c
                </span>
              </div>
            </div>

            {/* Professional Gold-Tinted Coin Earn Burst Popup + Expanding Ring */}
            {coinEarnEvent && (
              <div
                key={coinEarnEvent.id}
                data-testid="hud-coin-earn-popup"
                className="relative flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-[#3a2505]/96 via-[#593808]/96 to-[#291a04]/96 border border-amber-300 shadow-[0_0_26px_rgba(250,204,21,0.75)] hud-coin-popup-pop"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-1/2 w-16 h-16 rounded-full border-2 border-amber-300/90 hud-coin-gold-ring"
                />
                <CoinSvgIcon className="w-4 h-4 shrink-0 drop-shadow-[0_0_8px_rgba(250,204,21,0.95)]" />
                <span className="text-[11px] sm:text-xs font-black text-amber-100 tabular-nums tracking-wide">
                  +{coinEarnEvent.amount} {coinEarnEvent.multiplied ? '2X GOLD' : 'COIN'}
                </span>
                {coinEarnEvent.combo >= 2 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-gradient-to-r from-yellow-300 to-amber-400 text-slate-950 text-[9px] font-black uppercase tabular-nums shadow-[0_0_10px_rgba(250,204,21,0.85)]">
                    x{coinEarnEvent.combo}
                  </span>
                )}
              </div>
            )}

            {/* Only Pause Button on Gameplay HUD */}
            <div className="flex items-center justify-center pointer-events-auto">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onPause();
                }}
                aria-label="Pause Game"
                data-testid="hud-pause-btn"
                className="flex items-center justify-center gap-1.5 px-3.5 h-8 sm:h-9 rounded-xl bg-[#07132b]/94 hover:bg-[#13254c]/95 border border-cyan-300/80 hover:border-amber-300 text-white cursor-pointer shadow-[0_6px_18px_rgba(0,0,0,0.75)] transition-colors"
              >
                <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-300" />
                <span className="hidden sm:inline text-[11px] font-black uppercase tracking-wider">
                  Pause
                </span>
              </button>
            </div>

            {/* Visual Stunt Combo Multiplier Badge (Consecutive Near-Misses & Obstacle Jumps) */}
            {hud.stuntComboCount > 0 && (
              <div
                data-testid="hud-stunt-combo"
                className="flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl bg-[#06132b]/94 border-2 border-cyan-300/90 ring-1 ring-amber-300/40 shadow-[0_6px_22px_rgba(0,0,0,0.78),0_0_18px_rgba(34,211,238,0.38)] min-w-[132px] sm:min-w-[168px]"
              >
                <div className="w-full flex items-center justify-between gap-2 leading-none">
                  <div className="flex flex-col text-left">
                    <span className="text-[8px] sm:text-[9px] font-black uppercase tracking-[0.16em] text-cyan-300">
                      {hud.stuntComboReason || 'STUNT STREAK'}
                    </span>
                    <span
                      data-testid="hud-stunt-combo-count"
                      className="text-xs sm:text-sm font-black uppercase tracking-wider text-white tabular-nums"
                    >
                      {hud.stuntComboCount} COMBO
                    </span>
                  </div>
                  <span
                    data-testid="hud-stunt-combo-multiplier"
                    className="px-2 py-0.5 rounded-lg bg-gradient-to-r from-amber-300 via-yellow-300 to-cyan-300 text-slate-950 font-black text-xs sm:text-base uppercase tracking-tight tabular-nums shadow-[0_0_14px_rgba(250,204,21,0.55)]"
                  >
                    x{hud.stuntComboMultiplier % 1 === 0 ? hud.stuntComboMultiplier.toFixed(0) : hud.stuntComboMultiplier.toFixed(1)}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-900/95 border border-cyan-400/35 overflow-hidden">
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

            {/* Transient NEAR MISS! Sparks Callout */}
            {nearMissAlert && hud.stuntComboCount === 0 && (
              <div
                data-testid="hud-near-miss"
                className="px-3 py-1 rounded-lg bg-gradient-to-r from-cyan-500/95 via-sky-400/95 to-amber-400/95 border border-white/80 text-slate-950 font-black text-[11px] sm:text-xs uppercase tracking-widest shadow-[0_0_22px_rgba(56,189,248,0.8)] animate-pulse"
              >
                NEAR MISS!
              </div>
            )}
          </div>

          {/* Top-Right: Opponent / Solo Run Status (High-Contrast Pro Card) */}
          <div data-testid="hud-opp-team" className="flex flex-col gap-1 min-w-0">
            <div className="flex items-center justify-between px-2.5 py-1 rounded-lg bg-[#190922]/92 border border-rose-400/85 ring-1 ring-rose-500/25 shadow-[0_4px_16px_rgba(0,0,0,0.72)] text-[9px] sm:text-[11px] font-black uppercase tracking-wider">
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
                oppSummary.members.map((member) => (
                  <SquadMemberCard
                    key={`enemy_${member.slot}`}
                    runner={member}
                    side="enemy"
                  />
                ))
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
        {/* Bottom-Left: Mobile Coins + Active Power-Up Timers & District Info */}
        <div className="flex flex-col gap-1.5 min-w-[140px]">
          <div className="inline-flex sm:hidden items-center gap-1.5 w-fit px-2.5 py-1 rounded-xl bg-[#061024]/92 border border-amber-300/80 shadow-[0_4px_14px_rgba(0,0,0,0.72)]">
            <CoinSvgIcon className="w-3.5 h-3.5" />
            <span className="text-xs font-black text-amber-300 tabular-nums drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
              +{hud.runCoins}
            </span>
          </div>
          <div className="w-fit px-2.5 py-1 rounded-lg bg-[#061024]/92 border border-cyan-400/45 shadow-[0_4px_14px_rgba(0,0,0,0.68)] text-[10px] sm:text-xs font-extrabold uppercase tracking-wide text-slate-100 whitespace-nowrap drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
            <span className="text-cyan-300" data-testid="hud-zone">{hud.zoneName}</span>
            <span className="mx-1.5 text-slate-400">·</span>
            <span className="text-white" data-testid="hud-weather">{hud.activeWeather}</span>
            <span className="mx-1.5 text-slate-400">·</span>
            <span className="text-amber-300" data-testid="hud-tod">{hud.activeTimeOfDay}</span>
          </div>

          {hud.magnetRemaining > 0 && (
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#071126]/96 border border-cyan-400/75 shadow-[0_6px_16px_rgba(0,0,0,0.72)]">
              <MagnetSvgIcon className="w-4 h-4 shrink-0" />
              <div className="flex-1">
                <div className="flex justify-between text-[10px] font-bold uppercase text-white tabular-nums">
                  <span>Magnet</span>
                  <span className="text-cyan-300">{hud.magnetRemaining.toFixed(1)}s</span>
                </div>
                <div className="h-1.5 w-full bg-slate-800 rounded-sm overflow-hidden mt-0.5">
                  <div
                    className="h-full bg-cyan-400"
                    style={{ width: `${Math.min(100, (hud.magnetRemaining / hud.magnetMax) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {hud.multiplierRemaining > 0 && (
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#071126]/96 border border-amber-400/75 shadow-[0_6px_16px_rgba(0,0,0,0.72)]">
              <MultiplierSvgIcon className="w-4 h-4 shrink-0" />
              <div className="flex-1">
                <div className="flex justify-between text-[10px] font-bold uppercase text-white tabular-nums">
                  <span>2x Score & Coins</span>
                  <span className="text-amber-300">{hud.multiplierRemaining.toFixed(1)}s</span>
                </div>
                <div className="h-1.5 w-full bg-slate-800 rounded-sm overflow-hidden mt-0.5">
                  <div
                    className="h-full bg-amber-400"
                    style={{ width: `${Math.min(100, (hud.multiplierRemaining / hud.multiplierMax) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom-Right: Passive Hoverboard Shield Status */}
        <div className="pointer-events-none">
          {hud.hoverboardActive ? (
            <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-[#07142a]/96 border-2 border-cyan-400 shadow-[0_6px_20px_rgba(0,0,0,0.78)]">
              <HoverboardSvgIcon className="w-5 h-5" accent={trail.cssColor} />
              <div className="w-24">
                <div className="flex justify-between text-[10px] font-black uppercase text-white tabular-nums">
                  <span className="text-cyan-300">Shield On</span>
                  <span>{hud.hoverboardRemaining.toFixed(1)}s</span>
                </div>
                <div className="h-1.5 w-full bg-slate-800 rounded-sm overflow-hidden mt-0.5">
                  <div
                    className="h-full bg-cyan-400"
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
              className={`flex items-center gap-2 px-3 py-2 rounded-xl border-2 font-bold text-xs uppercase tracking-wider shadow-[0_6px_20px_rgba(0,0,0,0.75)] ${
                hud.hoverboardCharges > 0
                  ? 'bg-[#061126]/92 border-cyan-300/85 ring-1 ring-cyan-400/25 text-white'
                  : 'bg-[#070d1c]/90 border-slate-600/80 text-slate-400'
              }`}
            >
              <HoverboardSvgIcon
                className="w-5 h-5"
                accent={hud.hoverboardCharges > 0 ? '#38bdf8' : '#64748b'}
              />
              <div className="text-left leading-tight">
                <div>Board [{hud.hoverboardCharges}]</div>
                <div className="text-[10px] text-cyan-300/90 font-semibold">2x Tap / Space</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

