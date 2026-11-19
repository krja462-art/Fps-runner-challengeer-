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
import { CoinSvgIcon, HoverboardSvgIcon, MagnetSvgIcon, MultiplierSvgIcon } from './GameIcons';

interface GameHUDProps {
  hud: HUDState;
  squadMatch: SquadMatchState;
  equippedTrail: HoverboardTrailId;
  hitFlash: 'red' | 'cyan' | null;
  localEliminatedWhileTeamAlive: boolean;
  revivedOnce: boolean;
  onPause: () => void;
  onReviveInMatch: () => void;
  onFastForwardMatch: () => void;
}

function SquadMemberCard({
  runner,
  side,
}: {
  runner: SquadRunner;
  side: 'ally' | 'enemy';
}) {
  const isAlly = side === 'ally';
  const badgeClasses = !runner.alive
    ? 'bg-white/10 text-white/50 border border-white/20'
    : runner.isLocalPlayer
      ? 'bg-white text-slate-950 shadow-[0_1px_4px_rgba(0,0,0,0.35)]'
      : isAlly
        ? 'bg-white/85 text-slate-950'
        : 'bg-rose-400/90 text-white';

  const cardBorder = !runner.alive
    ? 'bg-white/8 border-white/20 opacity-60'
    : runner.isLocalPlayer
      ? 'bg-white/22 border-white/65 shadow-[inset_0_1px_0_rgba(255,255,255,0.55),0_6px_18px_rgba(0,0,0,0.32)]'
      : isAlly
        ? 'bg-white/15 border-white/38 shadow-[inset_0_1px_0_rgba(255,255,255,0.38),0_4px_14px_rgba(0,0,0,0.28)]'
        : 'bg-white/15 border-white/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_4px_14px_rgba(0,0,0,0.28)]';

  return (
    <div
      data-testid={`hud-card-${side}-${runner.slot}`}
      className={`flex items-center gap-1.5 sm:gap-2 px-1.5 py-1 sm:px-2 sm:py-1.5 rounded-xl border ${cardBorder}`}
    >
      <span
        className={`w-4 h-4 sm:w-5 sm:h-5 rounded-md flex items-center justify-center text-[10px] sm:text-xs font-black tabular-nums shrink-0 ${badgeClasses}`}
      >
        {runner.slot}
      </span>

      <div className="flex flex-col min-w-0 flex-1 leading-tight">
        <div className="flex items-center justify-between gap-1 min-w-0">
          <span
            className={`text-[10px] sm:text-xs font-black uppercase truncate [text-shadow:0_1px_3px_rgba(0,0,0,0.85)] ${
              !runner.alive ? 'text-white/55 line-through' : 'text-white'
            }`}
          >
            {runner.playerName}
          </span>
          {runner.isLocalPlayer && runner.alive && (
            <span className="hidden sm:inline-block px-1.5 py-0.2 rounded bg-white/25 border border-white/45 text-white text-[9px] font-black uppercase shrink-0 [text-shadow:0_1px_2px_rgba(0,0,0,0.75)]">
              YOU
            </span>
          )}
        </div>

        {/* Title & live Distance directly underneath player name */}
        <span
          className={`text-[9px] sm:text-[10px] font-bold truncate tabular-nums [text-shadow:0_1px_3px_rgba(0,0,0,0.85)] ${
            !runner.alive ? 'text-rose-200' : 'text-white/90'
          }`}
        >
          {runner.alive
            ? `${runner.title} · ${Math.round(runner.distance)}m`
            : `OUT · ${Math.round(runner.distance)}m`}
        </span>
      </div>
    </div>
  );
}

export function GameHUD({
  hud,
  squadMatch,
  equippedTrail,
  hitFlash,
  localEliminatedWhileTeamAlive,
  revivedOnce,
  onPause,
  onReviveInMatch,
  onFastForwardMatch,
}: GameHUDProps) {
  const trail = getTrailConfig(equippedTrail);
  const yourSummary = computeTeamSummary(squadMatch.runners, squadMatch.userTeam);
  const oppSummary = computeTeamSummary(squadMatch.runners, getOpponentTeam(squadMatch.userTeam));

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-2 sm:p-4">
      {/* Screen Hit / Shield Flash Vignette */}
      {hitFlash && (
        <div
          className="fixed inset-0 pointer-events-none transition-opacity duration-150"
          style={{
            boxShadow:
              hitFlash === 'red'
                ? 'inset 0 0 90px rgba(244, 63, 94, 0.78)'
                : 'inset 0 0 90px rgba(0, 240, 255, 0.72)',
          }}
        />
      )}

      {/* Top 1v1 Duel Cards + Central Live Scoreboard */}
      <div className="flex flex-col gap-2">
        <div className="w-full grid grid-cols-[minmax(122px,136px)_1fr_minmax(122px,136px)] sm:grid-cols-[204px_1fr_204px] items-start gap-1.5 sm:gap-3">
          {/* Top-Left: Local Player (1v1 White-Transparent Player Card) */}
          <div data-testid="hud-your-team" className="flex flex-col gap-1 min-w-0">
            <div className="flex items-center justify-between px-2 py-0.5 sm:py-1 rounded-lg bg-white/18 border border-white/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_4px_14px_rgba(0,0,0,0.28)] text-[9px] sm:text-[11px] font-black uppercase tracking-wider [text-shadow:0_1px_3px_rgba(0,0,0,0.85)]">
              <span className="text-white truncate">YOU</span>
              <span className="text-white tabular-nums shrink-0" data-testid="hud-your-alive">
                {yourSummary.aliveCount}/1
              </span>
            </div>
            <div className="flex flex-col gap-1">
              {yourSummary.members.map((member) => (
                <SquadMemberCard
                  key={`ally_${member.slot}`}
                  runner={member}
                  side="ally"
                />
              ))}
            </div>
          </div>

          {/* Top-Center: White-Transparent Live Scoreboard & Pause Button Only */}
          <div className="flex flex-col items-center gap-1.5 min-w-0 w-full justify-self-center">
            <div className="w-full max-w-[104px] sm:w-auto sm:max-w-none flex flex-col items-center px-1.5 py-1.5 sm:px-4 sm:py-2 rounded-xl bg-white/18 border border-white/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.5),0_8px_22px_rgba(0,0,0,0.35)]">
              <div className="flex items-center gap-1.5 sm:gap-3 [text-shadow:0_1px_4px_rgba(0,0,0,0.85)]">
                <span className="text-xs sm:text-lg font-black text-white tabular-nums">
                  {yourSummary.aliveCount}
                </span>
                <span className="text-[9px] sm:text-[11px] font-black uppercase tracking-widest text-white/80">
                  VS
                </span>
                <span className="text-xs sm:text-lg font-black text-rose-200 tabular-nums">
                  {oppSummary.aliveCount}
                </span>
              </div>

              <div className="flex items-baseline gap-1 mt-0.5">
                <span
                  className="text-base sm:text-3xl font-black text-white [text-shadow:0_2px_6px_rgba(0,0,0,0.85)] tabular-nums tracking-tight leading-none"
                  data-testid="hud-score"
                >
                  {hud.score.toLocaleString()}
                </span>
                {hud.multiplierValue > 1 && (
                  <span className="px-1 py-0.2 rounded bg-white text-slate-950 font-black text-[9px] sm:text-[10px] uppercase">
                    2X
                  </span>
                )}
              </div>

              <div className="flex flex-col sm:flex-row items-center sm:gap-2 text-[9px] sm:text-[11px] font-bold uppercase text-white/95 [text-shadow:0_1px_3px_rgba(0,0,0,0.85)] tabular-nums whitespace-nowrap mt-0.5 leading-tight">
                <span data-testid="hud-distance">{hud.distance}m</span>
                <span className="hidden sm:inline text-white/60">·</span>
                <span className="text-white">{hud.speedKmh} km/h</span>
                <span className="hidden sm:inline text-white/60">·</span>
                <span className="hidden sm:inline text-amber-200" data-testid="hud-coins">
                  +{hud.runCoins}c
                </span>
              </div>
            </div>

            {/* Only Pause Button on Gameplay HUD (White-Transparent Glass) */}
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
                className="flex items-center justify-center gap-1.5 px-3 h-8 sm:h-9 rounded-xl bg-white/18 hover:bg-white/30 border border-white/50 hover:border-white text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.85)] cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.55),0_6px_18px_rgba(0,0,0,0.35)] transition-colors"
              >
                <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4 drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]" />
                <span className="hidden sm:inline text-[11px] font-black uppercase tracking-wider">
                  Pause
                </span>
              </button>
            </div>
          </div>

          {/* Top-Right: Real Online Opponents (White-Transparent Player Cards) */}
          <div data-testid="hud-opp-team" className="flex flex-col gap-1 min-w-0">
            <div className="flex items-center justify-between px-2 py-0.5 sm:py-1 rounded-lg bg-white/18 border border-white/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_4px_14px_rgba(0,0,0,0.28)] text-[9px] sm:text-[11px] font-black uppercase tracking-wider [text-shadow:0_1px_3px_rgba(0,0,0,0.85)]">
              <span className="text-white truncate">
                {oppSummary.totalCount > 0 ? 'OPPONENT' : 'SOLO RUN'}
              </span>
              <span className="text-white tabular-nums shrink-0" data-testid="hud-opp-alive">
                {oppSummary.totalCount > 0 ? `${oppSummary.aliveCount}/${oppSummary.totalCount}` : '0v1'}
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
                <div className="px-2 py-1.5 rounded-xl border border-white/35 bg-white/14 shadow-[inset_0_1px_0_rgba(255,255,255,0.32)] text-[9px] sm:text-[10px] font-bold uppercase tracking-wide text-white/90 [text-shadow:0_1px_3px_rgba(0,0,0,0.85)] text-center">
                  Solo Run Active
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

      {/* Bottom Perimeter Clusters (Passive White-Transparent Readouts Only — No Buttons) */}
      <div className="flex items-end justify-between gap-3">
        {/* Bottom-Left: Mobile Coins + Active Power-Up Timers & District Info */}
        <div className="flex flex-col gap-1.5 min-w-[140px]">
          <div className="inline-flex sm:hidden items-center gap-1.5 w-fit px-2 py-1 rounded-xl bg-white/18 border border-white/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.4)]">
            <CoinSvgIcon className="w-3.5 h-3.5" />
            <span className="text-xs font-black text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.85)] tabular-nums">
              +{hud.runCoins}
            </span>
          </div>
          <div className="text-[10px] sm:text-xs font-bold uppercase tracking-wide text-white/95 [text-shadow:0_1px_4px_rgba(0,0,0,0.9)] whitespace-nowrap">
            <span className="text-white" data-testid="hud-zone">{hud.zoneName}</span>
            <span className="mx-1.5 text-white/60">·</span>
            <span className="text-white/90" data-testid="hud-weather">{hud.activeWeather}</span>
            <span className="mx-1.5 text-white/60">·</span>
            <span className="text-white/90" data-testid="hud-tod">{hud.activeTimeOfDay}</span>
          </div>

          {hud.magnetRemaining > 0 && (
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-white/18 border border-white/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.4)]">
              <MagnetSvgIcon className="w-4 h-4 shrink-0" />
              <div className="flex-1">
                <div className="flex justify-between text-[10px] font-bold uppercase text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.85)] tabular-nums">
                  <span>Magnet</span>
                  <span>{hud.magnetRemaining.toFixed(1)}s</span>
                </div>
                <div className="h-1.5 w-full bg-black/35 rounded-sm overflow-hidden mt-0.5">
                  <div
                    className="h-full bg-white"
                    style={{ width: `${Math.min(100, (hud.magnetRemaining / hud.magnetMax) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {hud.multiplierRemaining > 0 && (
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-white/18 border border-white/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.4)]">
              <MultiplierSvgIcon className="w-4 h-4 shrink-0" />
              <div className="flex-1">
                <div className="flex justify-between text-[10px] font-bold uppercase text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.85)] tabular-nums">
                  <span>2x Score & Coins</span>
                  <span>{hud.multiplierRemaining.toFixed(1)}s</span>
                </div>
                <div className="h-1.5 w-full bg-black/35 rounded-sm overflow-hidden mt-0.5">
                  <div
                    className="h-full bg-white"
                    style={{ width: `${Math.min(100, (hud.multiplierRemaining / hud.multiplierMax) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom-Right: Passive Hoverboard Shield Status (White-Transparent Glass) */}
        <div className="pointer-events-none">
          {hud.hoverboardActive ? (
            <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-white/22 border-2 border-white/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_6px_18px_rgba(0,0,0,0.32)]">
              <HoverboardSvgIcon className="w-5 h-5" accent={trail.cssColor} />
              <div className="w-24">
                <div className="flex justify-between text-[10px] font-black uppercase text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.85)] tabular-nums">
                  <span>Shield On</span>
                  <span>{hud.hoverboardRemaining.toFixed(1)}s</span>
                </div>
                <div className="h-1.5 w-full bg-black/35 rounded-sm overflow-hidden mt-0.5">
                  <div
                    className="h-full bg-white"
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
              className={`flex items-center gap-2 px-3 py-2 rounded-xl border font-bold text-xs uppercase tracking-wider [text-shadow:0_1px_3px_rgba(0,0,0,0.85)] shadow-[inset_0_1px_0_rgba(255,255,255,0.42),0_6px_18px_rgba(0,0,0,0.3)] ${
                hud.hoverboardCharges > 0
                  ? 'bg-white/18 border-white/45 text-white'
                  : 'bg-white/10 border-white/25 text-white/60'
              }`}
            >
              <HoverboardSvgIcon
                className="w-5 h-5"
                accent={hud.hoverboardCharges > 0 ? '#ffffff' : '#94a3b8'}
              />
              <div className="text-left leading-tight">
                <div>Board [{hud.hoverboardCharges}]</div>
                <div className="text-[10px] text-white/80 font-semibold">2x Tap / Space</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
