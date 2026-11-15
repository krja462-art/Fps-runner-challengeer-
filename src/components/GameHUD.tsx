import React from 'react';
import {
  CloudFog,
  CloudLightning,
  CloudRain,
  Crown,
  Moon,
  Pause,
  Snowflake,
  Sparkles,
  Sun,
  Sunset,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getTrailConfig } from '../game/economy';
import { getDethroneTargetDistance, type SectorKingState } from '../game/turfWar';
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
  muted: boolean;
  weatherMode: WeatherMode;
  timeOfDayMode: TimeOfDayMode;
  equippedTrail: HoverboardTrailId;
  hitFlash: 'red' | 'cyan' | null;
  sectorKing: SectorKingState;
  dethronedThisRun: boolean;
  dethronedBanner: boolean;
  onPause: () => void;
  onToggleMute: () => void;
  onCycleWeather: () => void;
  onCycleTimeOfDay: () => void;
  onActivateHoverboard: () => void;
}

function WeatherIcon({ weather }: { weather: ActiveWeather }) {
  switch (weather) {
    case 'storm':
      return <CloudLightning className="w-4 h-4 text-violet-300" />;
    case 'snow':
      return <Snowflake className="w-4 h-4 text-sky-200" />;
    case 'fog':
      return <CloudFog className="w-4 h-4 text-emerald-300" />;
    case 'clear':
      return <Sun className="w-4 h-4 text-amber-300" />;
    case 'rain':
    default:
      return <CloudRain className="w-4 h-4 text-cyan-300" />;
  }
}

function TimeIcon({ timeOfDay }: { timeOfDay: ActiveTimeOfDay }) {
  if (timeOfDay === 'night') return <Moon className="w-4 h-4 text-indigo-300" />;
  if (timeOfDay === 'evening') return <Sunset className="w-4 h-4 text-orange-300" />;
  return <Sun className="w-4 h-4 text-amber-300" />;
}

export function GameHUD({
  hud,
  muted,
  weatherMode,
  timeOfDayMode,
  equippedTrail,
  hitFlash,
  sectorKing,
  dethronedThisRun,
  dethronedBanner,
  onPause,
  onToggleMute,
  onCycleWeather,
  onCycleTimeOfDay,
  onActivateHoverboard,
}: GameHUDProps) {
  const trail = getTrailConfig(equippedTrail);
  const targetDistance = getDethroneTargetDistance(sectorKing);
  const progressPct = Math.min(100, Math.round((hud.distance / Math.max(1, targetDistance)) * 100));
  const targetLabelName = sectorKing.kingUid ? sectorKing.kingName : 'OPEN CROWN';

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3.5 sm:p-5">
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

      {/* Top Perimeter Clusters + Sleek Dark-Neon Crown Target HUD */}
      <div className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          {/* Top-Left: Score, Distance, Speed, District & Weather */}
          <div className="flex flex-col items-start gap-0.5 min-w-0">
            <div className="flex items-baseline gap-2">
              <span
                className="text-3xl sm:text-4xl font-black text-white tabular-nums tracking-tight hud-stroke leading-none"
                data-testid="hud-score"
              >
                {hud.score.toLocaleString()}
              </span>
              {hud.multiplierValue > 1 && (
                <span className="px-2 py-0.5 rounded bg-sky-500 text-slate-950 font-black text-xs uppercase tracking-wider">
                  2X
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2.5 text-[11px] sm:text-xs font-bold uppercase tracking-wide text-slate-200 hud-stroke tabular-nums whitespace-nowrap">
              <span data-testid="hud-distance">{hud.distance}m</span>
              <span className="text-slate-500">·</span>
              <span className="text-cyan-300">{hud.speedKmh} km/h</span>
              <span className="text-slate-500">·</span>
              <span className="text-amber-300" data-testid="hud-difficulty">{hud.difficulty}</span>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-[11px] font-bold uppercase tracking-wide text-slate-300 hud-stroke whitespace-nowrap">
              <span className="text-white" data-testid="hud-zone">{hud.zoneName}</span>
              <span className="text-slate-500">·</span>
              <span className="text-sky-300" data-testid="hud-weather">{hud.activeWeather}</span>
              <span className="text-slate-500">·</span>
              <span className="text-amber-200" data-testid="hud-tod">{hud.activeTimeOfDay}</span>
            </div>
          </div>

          {/* Top-Center (Desktop): Live Dethrone Crown Target Pill */}
          <div
            data-testid="hud-crown-target"
            className={`hidden md:flex flex-col gap-1 px-3.5 py-2 rounded-xl border shadow-[0_6px_22px_rgba(0,0,0,0.65)] min-w-[260px] max-w-sm ${
              dethronedThisRun
                ? 'bg-gradient-to-r from-[#1a1338]/92 via-[#092738]/92 to-[#2a1d06]/92 border-amber-300/80'
                : 'bg-[#070d1c]/88 border-cyan-400/45'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-[11px] font-black uppercase tracking-wider">
              <span className="flex items-center gap-1.5 text-amber-300 truncate">
                <Crown className="w-3.5 h-3.5 shrink-0 text-amber-300" />
                {dethronedThisRun ? (
                  <span className="text-amber-200">SECTOR CROWN HOLDER!</span>
                ) : (
                  <span className="truncate">
                    Crown Target: {targetDistance.toLocaleString()}m ({targetLabelName})
                  </span>
                )}
              </span>
              <span className="text-cyan-300 tabular-nums shrink-0">{progressPct}%</span>
            </div>
            <div className="h-1.5 w-full rounded-sm bg-slate-800/90 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 via-violet-400 to-amber-300 transition-[width] duration-100"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Top-Right: Run Coins + Utility Buttons */}
          <div className="flex items-center gap-1 sm:gap-2 pointer-events-auto shrink-0">
            <div className="flex items-center gap-1.5 px-2 py-1.5 sm:px-3 sm:py-2 rounded-lg bg-[#080e1f]/88 border border-amber-400/40">
              <CoinSvgIcon className="w-4 h-4" />
              <span
                className="text-sm sm:text-base font-black text-amber-300 tabular-nums"
                data-testid="hud-coins"
              >
                {hud.runCoins}
              </span>
            </div>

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
              className="flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-[#080e1f]/88 border border-slate-600/60 text-slate-100 hover:border-amber-400 cursor-pointer"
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
              className="flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-[#080e1f]/88 border border-slate-600/60 text-slate-100 hover:border-sky-400 cursor-pointer"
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
              className="flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-[#080e1f]/88 border border-slate-600/60 text-slate-100 hover:border-cyan-400 cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-cyan-400" />}
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              aria-label="Pause Game"
              className="flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-[#080e1f]/88 border border-slate-600/60 text-slate-100 hover:border-cyan-400 cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile Compact Crown Target Strip */}
        <div className="flex md:hidden items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-[#070d1c]/88 border border-cyan-400/40 text-[10px] font-black uppercase tracking-wider">
          <span className="flex items-center gap-1.5 text-amber-300 truncate">
            <Crown className="w-3 h-3 shrink-0" />
            {dethronedThisRun
              ? 'SECTOR CROWN HOLDER!'
              : `Crown Target: ${targetDistance.toLocaleString()}m (${targetLabelName})`}
          </span>
          <span className="text-cyan-300 tabular-nums shrink-0">{progressPct}%</span>
        </div>

        {/* Instant Celebratory Cyber Banner when Crossing Dethrone Finish Line Gate */}
        {dethronedBanner && (
          <div
            data-testid="dethrone-celebration-banner"
            className="mx-auto mt-1 flex items-center gap-2.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#1e1042]/95 via-[#092944]/95 to-[#312106]/95 border-2 border-amber-300 shadow-[0_0_28px_rgba(250,204,21,0.55)]"
          >
            <Crown className="w-5 h-5 text-amber-300 shrink-0" />
            <div className="flex flex-col leading-tight">
              <span className="text-xs sm:text-sm font-black uppercase tracking-widest text-amber-300">
                NEW KING OF THE SECTOR!
              </span>
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wide text-cyan-200 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-cyan-300" />
                Passed {targetDistance.toLocaleString()}m Target · Finish run to push record
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Perimeter Clusters */}
      <div className="flex items-end justify-between gap-3">
        {/* Bottom-Left: Active Power-Up Timers */}
        <div className="flex flex-col gap-2 min-w-[155px]">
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
