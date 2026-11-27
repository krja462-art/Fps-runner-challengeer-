import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Gauge,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Skull,
  Zap,
} from 'lucide-react';
import type { DeathReplayData } from '../game/deathReplay';
import type { ObstacleType } from '../game/types';

interface DeathReplayModalProps {
  replay: DeathReplayData;
  onContinue: () => void;
}

function FatalObstacleVectorIcon({
  type,
  accentColor,
}: {
  type: ObstacleType;
  accentColor: string;
}) {
  return (
    <svg viewBox="0 0 64 64" className="w-12 h-12 shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id="fatalIconBg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1e1024" />
          <stop offset="100%" stopColor="#090d1a" />
        </linearGradient>
      </defs>
      <rect
        x="3"
        y="3"
        width="58"
        height="58"
        rx="12"
        fill="url(#fatalIconBg)"
        stroke={accentColor}
        strokeWidth="2.5"
      />
      {type === 'train' && (
        <g>
          <rect x="16" y="13" width="32" height="36" rx="6" fill="#1e293b" stroke="#cbd5e1" strokeWidth="2" />
          <rect x="20" y="18" width="24" height="12" rx="3" fill="#0ea5e9" opacity="0.88" />
          <circle cx="23" cy="39" r="3.5" fill={accentColor} />
          <circle cx="41" cy="39" r="3.5" fill={accentColor} />
          <path d="M18 52 L14 57 M46 52 L50 57" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}
      {(type === 'car' || type === 'hover_car') && (
        <g>
          <path
            d="M14 38 L19 24 H45 L50 38 V46 H14 Z"
            fill="#1e293b"
            stroke="#e2e8f0"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M21 27 H43 L46 34 H18 Z" fill="#38bdf8" opacity="0.85" />
          <rect x="17" y="38" width="8" height="4" rx="1.5" fill={accentColor} />
          <rect x="39" y="38" width="8" height="4" rx="1.5" fill={accentColor} />
          {type === 'hover_car' ? (
            <path d="M18 50 H46" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
          ) : (
            <>
              <rect x="16" y="46" width="7" height="5" rx="1.5" fill="#64748b" />
              <rect x="41" y="46" width="7" height="5" rx="1.5" fill="#64748b" />
            </>
          )}
        </g>
      )}
      {type === 'cyber_bike' && (
        <g>
          <ellipse cx="32" cy="46" rx="6" ry="9" fill="#0f172a" stroke={accentColor} strokeWidth="2.5" />
          <path d="M24 22 L32 14 L40 22 L37 38 H27 Z" fill="#1e293b" stroke="#f8fafc" strokeWidth="2" />
          <path d="M27 24 H37 L35 30 H29 Z" fill={accentColor} />
        </g>
      )}
      {type === 'drone' && (
        <g>
          <circle cx="32" cy="32" r="10" fill="#1e293b" stroke="#e2e8f0" strokeWidth="2" />
          <circle cx="32" cy="32" r="4.5" fill={accentColor} />
          <path d="M12 22 L23 28 M52 22 L41 28 M12 42 L23 36 M52 42 L41 36" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="13" cy="21" rx="5" ry="2" fill="#38bdf8" />
          <ellipse cx="51" cy="21" rx="5" ry="2" fill="#38bdf8" />
        </g>
      )}
      {type === 'low_barrier' && (
        <g>
          <rect x="12" y="32" width="40" height="14" rx="2.5" fill="#facc15" stroke="#0f172a" strokeWidth="2" />
          <path d="M18 32 L14 46 M28 32 L24 46 M38 32 L34 46 M48 32 L44 46" stroke="#0f172a" strokeWidth="3.5" />
          <rect x="16" y="46" width="5" height="7" fill="#94a3b8" />
          <rect x="43" y="46" width="5" height="7" fill="#94a3b8" />
        </g>
      )}
      {type === 'high_barrier' && (
        <g>
          <rect x="12" y="15" width="40" height="15" rx="2.5" fill={accentColor} stroke="#fff" strokeWidth="1.5" />
          <path d="M18 15 L14 30 M28 15 L24 30 M38 15 L34 30 M48 15 L44 30" stroke="#1e1024" strokeWidth="3" />
          <rect x="14" y="30" width="4.5" height="22" fill="#94a3b8" />
          <rect x="45.5" y="30" width="4.5" height="22" fill="#94a3b8" />
        </g>
      )}
    </svg>
  );
}

export function DeathReplayModal({ replay, onContinue }: DeathReplayModalProps) {
  const [isPlaying, setIsPlaying] = useState(true);
  // 0..1 playback progress across the last 2.0 seconds (plays in smooth 0.65x tactical slow-motion!)
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTs = performance.now();
    // 2.0s real movement rendered at ~3.0s slow-motion playback for crisp tactical readability
    const playbackDurationMs = Math.max(2200, replay.durationSec * 1500);

    const tick = (now: number) => {
      const dtMs = Math.min(80, now - lastTs);
      lastTs = now;
      setProgress((prev) => {
        const next = prev + dtMs / playbackDurationMs;
        if (next >= 1) {
          setIsPlaying(false);
          return 1;
        }
        return next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, replay.durationSec]);

  const samples = replay.samples;
  const activeIndex = useMemo(() => {
    if (samples.length <= 1) return 0;
    return Math.min(samples.length - 1, Math.max(0, Math.round(progress * (samples.length - 1))));
  }, [progress, samples.length]);

  const activeSample = samples[activeIndex] ?? samples[samples.length - 1];
  const finalSample = samples[samples.length - 1];
  const minZ = finalSample ? finalSample.z : 0;
  const startZ = samples[0] ? samples[0].z : minZ + 40;
  const zSpan = Math.max(12, startZ - minZ);

  // Map world coordinates (x in [-4.8..4.8], z in [startZ..minZ]) into SVG viewport (320 x 190)
  const mapX = (worldX: number) => 160 + (worldX / 3.2) * 86;
  const mapY = (worldZ: number) => {
    // Bottom (y=164) is -2.0s start; Top (y=36) is 0.0s IMPACT
    const frac = (startZ - worldZ) / zSpan;
    return 164 - Math.max(0, Math.min(1, frac)) * 124;
  };

  const fullPathPoints = useMemo(() => {
    return samples.map((s) => `${mapX(s.x).toFixed(1)},${mapY(s.z).toFixed(1)}`).join(' ');
  }, [samples, startZ, zSpan]);

  const activeTrailPoints = useMemo(() => {
    return samples
      .slice(0, activeIndex + 1)
      .map((s) => `${mapX(s.x).toFixed(1)},${mapY(s.z).toFixed(1)}`)
      .join(' ');
  }, [samples, activeIndex, startZ, zSpan]);

  const currentRelSec = activeSample ? activeSample.tSec : 0;
  const fatal = replay.fatalObstacle;
  const impactX = finalSample ? mapX(finalSample.x) : mapX(fatal.lane * 3.2);
  const impactY = finalSample ? mapY(finalSample.z) : 40;
  const runnerX = activeSample ? mapX(activeSample.x) : impactX;
  const runnerY = activeSample ? mapY(activeSample.z) : impactY;
  const isAtImpact = progress >= 0.97;

  const handleRestartReplay = () => {
    setProgress(0);
    setIsPlaying(true);
  };

  return (
    <div
      data-testid="death-replay-modal"
      className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-4 bg-[#030712]/92 overflow-y-auto"
    >
      <div className="relative w-full max-w-[540px] rounded-2xl border-2 border-rose-500/80 bg-gradient-to-b from-[#110c1c] via-[#091124] to-[#060a16] shadow-[0_24px_70px_rgba(0,0,0,0.92),0_0_45px_rgba(244,63,94,0.28)] overflow-hidden my-auto">
        {/* Top Crimson Tactical Strip */}
        <div className="h-1.5 w-full bg-gradient-to-r from-rose-600 via-amber-400 to-cyan-400" />

        {/* Header */}
        <div className="px-4 pt-3.5 pb-2.5 flex items-center justify-between gap-2 border-b border-rose-500/25 bg-[#12091b]/70">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-rose-500/20 border border-rose-400/70 flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(244,63,94,0.4)]">
              <Skull className="w-5 h-5 text-rose-400" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="inline-block w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-rose-300">
                  DEATH REPLAY · LAST {replay.durationSec.toFixed(1)}s
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-black uppercase tracking-wide text-white truncate">
                Crash Telemetry Summary
              </h2>
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className="text-[9px] font-black uppercase tracking-widest text-slate-400">
              SECTOR
            </div>
            <div className="text-xs font-black uppercase text-cyan-300">{replay.zoneName}</div>
          </div>
        </div>

        {/* Body */}
        <div className="p-3.5 sm:p-4 flex flex-col gap-3">
          {/* Interactive 2-Second Movement Trajectory Canvas */}
          <div className="rounded-xl border border-cyan-500/40 bg-[#050b18] overflow-hidden shadow-[inset_0_0_28px_rgba(6,182,212,0.12)]">
            <div className="px-3 py-1.5 bg-[#091429] border-b border-cyan-500/25 flex items-center justify-between text-[10px] font-black uppercase tracking-wider">
              <span className="text-cyan-300">3-LANE MOVEMENT TRACKER</span>
              <span
                data-testid="death-replay-timestamp"
                className={`tabular-nums px-1.5 py-0.5 rounded ${
                  isAtImpact
                    ? 'bg-rose-500 text-white'
                    : 'bg-cyan-500/15 text-cyan-200 border border-cyan-400/35'
                }`}
              >
                {isAtImpact ? 'IMPACT 0.00s' : `${currentRelSec.toFixed(2)}s`}
              </span>
            </div>

            <div className="relative px-2 py-2">
              <svg
                viewBox="0 0 320 190"
                className="w-full h-44 sm:h-48 select-none"
                role="img"
                aria-label="Last 2 seconds player movement replay before crash"
              >
                <defs>
                  <linearGradient id="replayTrailGrad" x1="0%" y1="100%" x2="0%" y2="0%">
                    <stop offset="0%" stopColor="#22d3ee" />
                    <stop offset="72%" stopColor="#38bdf8" />
                    <stop offset="100%" stopColor="#f43f5e" />
                  </linearGradient>
                </defs>

                {/* Metro Track Lanes */}
                <rect x="28" y="14" width="264" height="162" rx="10" fill="#091326" stroke="#1e293b" strokeWidth="1.5" />
                <line x1="116" y1="14" x2="116" y2="176" stroke="#1e3a5f" strokeWidth="1.5" strokeDasharray="5 5" />
                <line x1="204" y1="14" x2="204" y2="176" stroke="#1e3a5f" strokeWidth="1.5" strokeDasharray="5 5" />

                {/* Lane Labels */}
                <text x="72" y="186" textAnchor="middle" fill="#64748b" fontSize="8.5" fontWeight="800">
                  LEFT
                </text>
                <text x="160" y="186" textAnchor="middle" fill="#64748b" fontSize="8.5" fontWeight="800">
                  CENTER
                </text>
                <text x="248" y="186" textAnchor="middle" fill="#64748b" fontSize="8.5" fontWeight="800">
                  RIGHT
                </text>

                {/* Faint Full 2s Path Reference */}
                {samples.length > 1 && (
                  <polyline
                    points={fullPathPoints}
                    fill="none"
                    stroke="#1e293b"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {/* Nearby Obstacles visible at active replay timestamp */}
                {activeSample?.nearbyObstacles.map((obs) => {
                  const obsWorldZ = activeSample.z + obs.relZ;
                  const oy = mapY(obsWorldZ);
                  if (oy < 16 || oy > 172) return null;
                  const ox = mapX(obs.lane * 3.2);
                  const isKiller = obs.id === fatal.id;
                  const boxH = Math.max(12, Math.min(34, (obs.length / zSpan) * 124));
                  return (
                    <g key={`obs_${obs.id}`}>
                      <rect
                        x={ox - 24}
                        y={oy - boxH / 2}
                        width={48}
                        height={boxH}
                        rx="4"
                        fill={isKiller ? 'rgba(244,63,94,0.34)' : 'rgba(148,163,184,0.2)'}
                        stroke={isKiller ? '#f43f5e' : '#64748b'}
                        strokeWidth={isKiller ? '2' : '1'}
                      />
                    </g>
                  );
                })}

                {/* Highlighted Fatal Obstacle Target Box at Impact Point */}
                <g>
                  <rect
                    x={mapX(fatal.lane * 3.2) - 27}
                    y={impactY - 14}
                    width={54}
                    height={26}
                    rx="5"
                    fill="rgba(244, 63, 94, 0.28)"
                    stroke="#f43f5e"
                    strokeWidth="2"
                  />
                  <text
                    x={mapX(fatal.lane * 3.2)}
                    y={impactY - 18}
                    textAnchor="middle"
                    fill="#fda4af"
                    fontSize="8.5"
                    fontWeight="900"
                  >
                    FATAL IMPACT
                  </text>
                </g>

                {/* Animated Active Runner Movement Path */}
                {samples.length > 1 && (
                  <polyline
                    points={activeTrailPoints}
                    fill="none"
                    stroke="url(#replayTrailGrad)"
                    strokeWidth="4.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {/* Jump / Slide Posture Waypoints along Active Trail */}
                {samples.slice(0, activeIndex + 1).map((s, idx) => {
                  if (idx % 3 !== 0) return null;
                  if (!s.isJumping && !s.isSliding) return null;
                  return (
                    <circle
                      key={`pt_${idx}`}
                      cx={mapX(s.x)}
                      cy={mapY(s.z)}
                      r={s.isJumping ? 4.2 : 3.4}
                      fill={s.isJumping ? '#38bdf8' : '#facc15'}
                      stroke="#050b18"
                      strokeWidth="1"
                    />
                  );
                })}

                {/* Active Runner Marker */}
                <g transform={`translate(${runnerX}, ${runnerY})`}>
                  {isAtImpact && (
                    <>
                      <circle r="18" fill="rgba(244,63,94,0.22)" stroke="#f43f5e" strokeWidth="1.8" />
                      <circle r="11" fill="rgba(251,146,60,0.34)" />
                    </>
                  )}
                  <circle
                    r={activeSample?.isJumping ? 8.5 : 6.8}
                    fill={
                      isAtImpact
                        ? '#f43f5e'
                        : activeSample?.isSliding
                          ? '#facc15'
                          : activeSample?.isJumping
                            ? '#38bdf8'
                            : '#22d3ee'
                    }
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                </g>
              </svg>

              {/* Live Playback Controls + Telemetry Bar */}
              <div className="mt-1.5 px-1.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (progress >= 0.99) {
                      handleRestartReplay();
                    } else {
                      setIsPlaying((p) => !p);
                    }
                  }}
                  aria-label={isPlaying ? 'Pause Replay' : 'Play Replay'}
                  data-testid="death-replay-play-toggle"
                  className="px-2.5 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/60 text-cyan-200 text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="w-3 h-3" />
                      <span>Pause</span>
                    </>
                  ) : progress >= 0.99 ? (
                    <>
                      <RotateCcw className="w-3 h-3" />
                      <span>Replay</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3 h-3" />
                      <span>Play</span>
                    </>
                  )}
                </button>

                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(progress * 100)}
                  onChange={(e) => {
                    setIsPlaying(false);
                    setProgress(Number(e.target.value) / 100);
                  }}
                  aria-label="Replay timeline scrubber"
                  className="flex-1 accent-rose-500 cursor-pointer h-1.5"
                />

                <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tabular-nums shrink-0">
                  <span className="px-1.5 py-0.5 rounded bg-slate-800/90 border border-slate-700 text-amber-300">
                    {activeSample?.speedKmh ?? fatal.impactSpeedKmh} KM/H
                  </span>
                  <span className="hidden sm:inline px-1.5 py-0.5 rounded bg-slate-800/90 border border-slate-700 text-cyan-300">
                    {activeSample?.isSliding
                      ? 'SLIDING'
                      : activeSample?.isJumping
                        ? 'JUMPING'
                        : 'RUNNING'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Specific Object That Ended The Run */}
          <div
            data-testid="death-replay-fatal-object"
            className="rounded-xl border-2 border-rose-500/65 bg-gradient-to-r from-[#220b18] via-[#170c22] to-[#0c1124] p-3 flex items-start gap-3 shadow-[0_0_24px_rgba(244,63,94,0.2)]"
          >
            <FatalObstacleVectorIcon type={fatal.type} accentColor={fatal.accentColor} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[10px] font-black uppercase tracking-[0.18em] text-rose-400 inline-flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" />
                  ELIMINATED BY · {fatal.categoryLabel}
                </span>
                <span className="px-2 py-0.5 rounded bg-rose-500/20 border border-rose-400/50 text-[10px] font-black uppercase text-rose-200">
                  {fatal.laneLabel}
                </span>
              </div>
              <div
                data-testid="death-replay-obstacle-name"
                className="text-base sm:text-lg font-black uppercase tracking-wide text-white mt-0.5"
              >
                {fatal.displayName}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-bold text-slate-300">
                <span className="inline-flex items-center gap-1 text-amber-300">
                  <Gauge className="w-3.5 h-3.5" />
                  Impact: {fatal.impactSpeedKmh} KM/H
                </span>
                <span className="text-slate-600">·</span>
                <span className="inline-flex items-center gap-1 text-cyan-300">
                  <Zap className="w-3.5 h-3.5" />
                  Posture: {fatal.playerPosture}
                </span>
              </div>
              <p className="mt-1.5 text-[11px] text-slate-200 bg-slate-950/65 border border-slate-700/70 rounded-lg px-2.5 py-1.5 inline-flex items-start gap-1.5 w-full">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
                <span>{fatal.dodgeHint}</span>
              </p>
            </div>
          </div>

          {/* Primary Action -> Transition to Game Over Modal */}
          <button
            type="button"
            onClick={onContinue}
            data-testid="death-replay-continue-btn"
            className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-cyan-300 hover:brightness-110 active:scale-[0.99] text-slate-950 font-black text-sm uppercase tracking-[0.14em] flex items-center justify-center gap-2 shadow-[0_10px_28px_rgba(250,204,21,0.32)] cursor-pointer transition"
          >
            <span>Continue to Game Over</span>
            <ArrowRight className="w-4 h-4 stroke-[3]" />
          </button>
        </div>
      </div>
    </div>
  );
}
