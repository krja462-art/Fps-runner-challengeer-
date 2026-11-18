import React from 'react';
import {
  CloudFog,
  CloudLightning,
  CloudRain,
  FastForward,
  HeartHandshake,
  Moon,
  Pause,
  Snowflake,
  Sun,
  Sunset,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getTrailConfig } from '../game/economy';
import {
  computeTeamSummary,
  getOpponentTeam,
  type SquadMatchState,
  type SquadRunner,
} from '../game/squadMatch';
import type {
  ActiveTimeOfDay,
  ActiveWeather,
  HoverboardTrailId,
  HUDState,
  TimeOfDayMode,
  WeatherMode,
} from '../game/types';
import { CoinSvgIcon, HoverboardSvgIcon, MagnetSvgIcon, MultiplierSvgIcon } from './GameIcons';

interface GameHUDProps {
  hud: HUDState;
  squadMatch: SquadMatchState;
  muted: boolean;
  weatherMode: WeatherMode;
  timeOfDayMode: TimeOfDayMode;
  equippedTrail: HoverboardTrailId;
  hitFlash: 'red' | 'cyan' | null;
  localEliminatedWhileTeamAlive: boolean;
  revivedOnce: boolean;
  onPause: () => void;
  onToggleMute: () => void;
  onCycleWeather: () => void;
  onCycleTimeOfDay: () => void;
  onActivateHoverboard: () => void;
  onReviveInMatch: () => void;
  onFastForwardMatch: () => void;
}

function WeatherIcon({ weather }: { weather: ActiveWeather }) {
  switch (weather) {
    case 'storm':
      return <CloudLightning className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-violet-300" />;
    case 'snow':
      return <Snowflake className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-200" />;
    case 'fog':
      return <CloudFog className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-300" />;
    case 'clear':
      return <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300" />;
    case 'rain':
    default:
      return <CloudRain className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-300" />;
  }
}

function TimeIcon({ timeOfDay }: { timeOfDay: ActiveTimeOfDay }) {
  if (timeOfDay === 'night') return <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-300" />;
  if (timeOfDay === 'evening') return <Sunset className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-orange-300" />;
  return <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300" />;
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
    ? 'bg-slate-800 text-slate-500 border border-slate-700'
    : runner.isLocalPlayer
      ? 'bg-amber-400 text-slate-950'
      : isAlly
        ? 'bg-cyan-400 text-slate-950'
        : 'bg-rose-500 text-white';

  const cardBorder = !runner.alive
    ? 'bg-[#070b17]/75 border-slate-800/80 opacity-65'
    : runner.isLocalPlayer
      ? 'bg-[#081933]/90 border-amber-300/75 shadow-[0_2px_12px_rgba(250,204,21,0.18)]'
      : isAlly
        ? 'bg-[#071124]/88 border-cyan-400/45'
        : 'bg-[#1a0b19]/88 border-rose-500/45';

  return (
    <div
      data-testid={`hud-card-${side}-${runner.slot}`}
      className={`flex items-center gap-1.5 sm:gap-2 px-1.5 py-1 sm:px-2 sm:py-1.5 rounded-lg border ${cardBorder}`}
    >
      <span
        className={`w-4 h-4 sm:w-5 sm:h-5 rounded flex items-center justify-center text-[10px] sm:text-xs font-black tabular-nums shrink-0 ${badgeClasses}`}
      >
        {runner.slot}
      </span>

      <div className="flex flex-col min-w-0 flex-1 leading-tight">
        <div className="flex items-center justify-between gap-1 min-w-0">
          <span
            className={`text-[10px] sm:text-xs font-black uppercase truncate ${
              !runner.alive
                ? 'text-slate-400 line-through'
                : runner.isLocalPlayer
                  ? 'text-amber-200'
                  : 'text-white'
            }`}
          >
            {runner.playerName}
          </span>
          {runner.isLocalPlayer && runner.alive && (
            <span className="hidden sm:inline-block px-1 py-0.2 rounded bg-amber-400/20 text-amber-300 text-[9px] font-black uppercase shrink-0">
              YOU
            </span>
          )}
        </div>

        {/* Title & live Distance directly underneath player name */}
        <span
          className={`text-[9px] sm:text-[10px] font-bold truncate tabular-nums ${
            !runner.alive
              ? 'text-rose-400'
              : isAlly
                ? 'text-cyan-300'
                : 'text-rose-200'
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
  muted,
  weatherMode,
  timeOfDayMode,
  equippedTrail,
  hitFlash,
  localEliminatedWhileTeamAlive,
  revivedOnce,
  onPause,
  onToggleMute,
  onCycleWeather,
  onCycleTimeOfDay,
  onActivateHoverboard,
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

      {/* Top PUBG-Style 4v4 Squad Cards + Central Live Match Scoreboard */}
      <div className="flex flex-col gap-2">
        <div className="w-full grid grid-cols-[minmax(122px,136px)_1fr_minmax(122px,136px)] sm:grid-cols-[204px_1fr_204px] items-start gap-1.5 sm:gap-3">
          {/* Top-Left: Your Team (1, 2, 3, 4) */}
          <div data-testid="hud-your-team" className="flex flex-col gap-1 min-w-0">
            <div className="flex items-center justify-between px-2 py-0.5 sm:py-1 rounded-md bg-[#061529]/92 border border-cyan-400/55 text-[9px] sm:text-[11px] font-black uppercase tracking-wider">
              <span className="text-cyan-300 truncate">YOUR TEAM</span>
              <span className="text-white tabular-nums shrink-0" data-testid="hud-your-alive">
                {yourSummary.aliveCount}/{Math.max(1, yourSummary.totalCount)}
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

          {/* Top-Center: Score, Alive Counter, Speed, Coins & Quick Controls */}
          <div className="flex flex-col items-center gap-1.5 min-w-0 w-full justify-self-center">
            <div className="w-full max-w-[104px] sm:w-auto sm:max-w-none flex flex-col items-center px-1.5 py-1.5 sm:px-4 sm:py-2 rounded-xl bg-[#070d1e]/90 border border-cyan-400/40 shadow-[0_6px_20px_rgba(0,0,0,0.65)]">
              <div className="flex items-center gap-1.5 sm:gap-3">
                <span className="text-xs sm:text-lg font-black text-cyan-300 tabular-nums">
                  {yourSummary.aliveCount}
                </span>
                <span className="text-[9px] sm:text-[11px] font-black uppercase tracking-widest text-slate-400">
                  VS
                </span>
                <span className="text-xs sm:text-lg font-black text-rose-400 tabular-nums">
                  {oppSummary.aliveCount}
                </span>
              </div>

              <div className="flex items-baseline gap-1 mt-0.5">
                <span
                  className="text-base sm:text-3xl font-black text-white tabular-nums tracking-tight leading-none"
                  data-testid="hud-score"
                >
                  {hud.score.toLocaleString()}
                </span>
                {hud.multiplierValue > 1 && (
                  <span className="px-1 py-0.2 rounded bg-sky-500 text-slate-950 font-black text-[9px] sm:text-[10px] uppercase">
                    2X
                  </span>
                )}
              </div>

              <div className="flex flex-col sm:flex-row items-center sm:gap-2 text-[9px] sm:text-[11px] font-bold uppercase text-slate-300 tabular-nums whitespace-nowrap mt-0.5 leading-tight">
                <span data-testid="hud-distance">{hud.distance}m</span>
                <span className="hidden sm:inline text-slate-500">·</span>
                <span className="text-cyan-300">{hud.speedKmh} km/h</span>
                <span className="hidden sm:inline text-slate-500">·</span>
                <span className="hidden sm:inline text-amber-300" data-testid="hud-coins">
                  +{hud.runCoins}c
                </span>
              </div>
            </div>

            {/* Compact Quick Controls (2x2 on narrow mobile so it never touches side squad cards, 1x4 on sm+) */}
            <div className="grid grid-cols-2 sm:flex items-center gap-1 pointer-events-auto">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onCycleTimeOfDay();
                }}
                aria-label={`Cycle Sky Time (Current: ${timeOfDayMode})`}
                title={`Sky: ${timeOfDayMode === 'auto' ? `Auto (${hud.activeTimeOfDay})` : timeOfDayMode}`}
                data-testid="hud-tod-cycle"
                className="flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#080e1f]/90 border border-slate-600/60 text-slate-100 hover:border-amber-400 cursor-pointer"
              >
                <TimeIcon timeOfDay={hud.activeTimeOfDay} />
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onCycleWeather();
                }}
                aria-label={`Cycle Weather (Current: ${weatherMode})`}
                title={`Weather: ${weatherMode === 'auto' ? `Auto (${hud.activeWeather})` : weatherMode}`}
                data-testid="hud-weather-cycle"
                className="flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#080e1f]/90 border border-slate-600/60 text-slate-100 hover:border-sky-400 cursor-pointer"
              >
                <WeatherIcon weather={hud.activeWeather} />
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleMute();
                }}
                aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
                className="flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#080e1f]/90 border border-slate-600/60 text-slate-100 hover:border-cyan-400 cursor-pointer"
              >
                {muted ? (
                  <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-400" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-400" />
                )}
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onPause();
                }}
                aria-label="Pause Game"
                className="flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#080e1f]/90 border border-slate-600/60 text-slate-100 hover:border-cyan-400 cursor-pointer"
              >
                <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            </div>
          </div>

          {/* Top-Right: Real Online Opponents (or Solo Run Badge if 0 opponents) */}
          <div data-testid="hud-opp-team" className="flex flex-col gap-1 min-w-0">
            <div className="flex items-center justify-between px-2 py-0.5 sm:py-1 rounded-md bg-[#240a1a]/92 border border-rose-500/55 text-[9px] sm:text-[11px] font-black uppercase tracking-wider">
              <span className="text-rose-300 truncate">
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
                <div className="px-2 py-1.5 rounded-lg border border-slate-700/70 bg-[#0b1020]/85 text-[9px] sm:text-[10px] font-bold uppercase tracking-wide text-slate-400 text-center">
                  No Real Opponents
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

      {/* Bottom Perimeter Clusters */}
      <div className="flex items-end justify-between gap-3">
        {/* Bottom-Left: Mobile Coins + Active Power-Up Timers & District Info */}
        <div className="flex flex-col gap-1.5 min-w-[140px]">
          <div className="inline-flex sm:hidden items-center gap-1.5 w-fit px-2 py-1 rounded-lg bg-[#080e1f]/90 border border-amber-400/40">
            <CoinSvgIcon className="w-3.5 h-3.5" />
            <span className="text-xs font-black text-amber-300 tabular-nums">
              +{hud.runCoins}
            </span>
          </div>
          <div className="text-[10px] sm:text-xs font-bold uppercase tracking-wide text-slate-300 hud-stroke whitespace-nowrap">
            <span className="text-white" data-testid="hud-zone">{hud.zoneName}</span>
            <span className="mx-1.5 text-slate-500">·</span>
            <span className="text-sky-300" data-testid="hud-weather">{hud.activeWeather}</span>
            <span className="mx-1.5 text-slate-500">·</span>
            <span className="text-amber-200" data-testid="hud-tod">{hud.activeTimeOfDay}</span>
          </div>

          {hud.magnetRemaining > 0 && (
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#080e1f]/90 border border-rose-500/45">
              <MagnetSvgIcon className="w-4 h-4 shrink-0" />
              <div className="flex-1">
                <div className="flex justify-between text-[10px] font-bold uppercase text-rose-200 tabular-nums">
                  <span>Magnet</span>
                  <span>{hud.magnetRemaining.toFixed(1)}s</span>
                </div>
                <div className="h-1.5 w-full bg-slate-800 rounded-sm overflow-hidden mt-0.5">
                  <div
                    className="h-full bg-rose-500"
                    style={{ width: `${Math.min(100, (hud.magnetRemaining / hud.magnetMax) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {hud.multiplierRemaining > 0 && (
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#080e1f]/90 border border-sky-400/45">
              <MultiplierSvgIcon className="w-4 h-4 shrink-0" />
              <div className="flex-1">
                <div className="flex justify-between text-[10px] font-bold uppercase text-sky-200 tabular-nums">
                  <span>2x Score & Coins</span>
                  <span>{hud.multiplierRemaining.toFixed(1)}s</span>
                </div>
                <div className="h-1.5 w-full bg-slate-800 rounded-sm overflow-hidden mt-0.5">
                  <div
                    className="h-full bg-sky-400"
                    style={{ width: `${Math.min(100, (hud.multiplierRemaining / hud.multiplierMax) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom-Right: Hoverboard Shield Trigger */}
        <div className="pointer-events-auto">
          {hud.hoverboardActive ? (
            <div
              className="flex items-center gap-2.5 px-3.5 py-2 rounded-lg bg-[#080e1f]/92 border-2"
              style={{ borderColor: trail.cssColor }}
            >
              <HoverboardSvgIcon className="w-5 h-5" accent={trail.cssColor} />
              <div className="w-24">
                <div className="flex justify-between text-[10px] font-black uppercase text-white tabular-nums">
                  <span>Shield On</span>
                  <span>{hud.hoverboardRemaining.toFixed(1)}s</span>
                </div>
                <div className="h-1.5 w-full bg-slate-800 rounded-sm overflow-hidden mt-0.5">
                  <div
                    className="h-full"
                    style={{
                      backgroundColor: trail.cssColor,
                      width: `${Math.min(100, (hud.hoverboardRemaining / hud.hoverboardMax) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          ) : (
            <button
              type="button"
              tabIndex={-1}
              disabled={hud.hoverboardCharges <= 0}
              onClick={(e) => {
                e.currentTarget.blur();
                onActivateHoverboard();
              }}
              aria-label="Activate Hoverboard Shield"
              className={`flex items-center gap-2 px-3.5 py-2.5 rounded-lg border font-bold text-xs uppercase tracking-wider transition-transform active:scale-95 ${
                hud.hoverboardCharges > 0
                  ? 'bg-[#080e1f]/92 border-emerald-400/60 text-emerald-200 hover:border-emerald-300 cursor-pointer'
                  : 'bg-[#080e1f]/75 border-slate-700/60 text-slate-500 cursor-not-allowed'
              }`}
            >
              <HoverboardSvgIcon
                className="w-5 h-5"
                accent={hud.hoverboardCharges > 0 ? trail.cssColor : '#64748b'}
              />
              <div className="text-left leading-tight">
                <div>Board [{hud.hoverboardCharges}]</div>
                <div className="text-[10px] text-slate-400 font-semibold">2x Tap / Space</div>
              </div>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
