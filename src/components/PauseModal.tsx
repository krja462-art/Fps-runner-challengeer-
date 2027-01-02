import React from 'react';
import { Keyboard, LogOut, Maximize2, Minimize2, Music, Play, RotateCcw, Smartphone, Volume2, VolumeX } from 'lucide-react';
import type { DeviceControlMode } from '../game/deviceControls';

interface PauseModalProps {
  muted: boolean;
  controlMode?: DeviceControlMode;
  musicVolume?: number;
  sfxVolume?: number;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onChangeMusicVolume?: (value: number) => void;
  onChangeSfxVolume?: (value: number) => void;
  onResume: () => void;
  onRestart: () => void;
  onToggleMute: () => void;
  onRequestExit: () => void;
}

const KEY_HINTS = [
  { keys: 'A/D · ←/→', label: 'Lane' },
  { keys: 'W · ↑', label: 'Jump' },
  { keys: 'S · ↓', label: 'Slide' },
  { keys: 'Space', label: 'Hoverboard' },
  { keys: 'P', label: 'Pause / Resume' },
  { keys: 'F', label: 'Fullscreen' },
] as const;

const TOUCH_HINTS = [
  { keys: 'Tap ◀ / ▶', label: 'Lane' },
  { keys: 'Tap ▲ / Swipe ↑', label: 'Jump' },
  { keys: 'Tap ▼ / Swipe ↓', label: 'Slide' },
  { keys: 'Board Button', label: 'Hoverboard' },
] as const;

export function PauseModal({
  muted,
  controlMode = 'desktop',
  musicVolume = 0.78,
  sfxVolume = 0.85,
  isFullscreen = false,
  onToggleFullscreen,
  onChangeMusicVolume,
  onChangeSfxVolume,
  onResume,
  onRestart,
  onToggleMute,
  onRequestExit,
}: PauseModalProps) {
  const isMobileControls = controlMode === 'mobile';
  const activeHints = isMobileControls ? TOUCH_HINTS : KEY_HINTS;
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/78 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
    >
      <div className="relative w-full max-w-md rounded-2xl bg-[#090e17] border border-white/14 p-5 sm:p-6 shadow-[0_24px_64px_rgba(0,0,0,0.82)] flex flex-col gap-4 overflow-hidden">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-amber-300/55 to-transparent"
        />
        <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-sky-300">City Transit · Live Run</p>
            <h2 id="pause-title" className="font-display text-2xl font-bold uppercase tracking-[0.06em] text-white leading-tight mt-0.5">
              Run Paused
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {onToggleFullscreen && (
              <button
                type="button"
                onClick={onToggleFullscreen}
                data-testid="pause-fullscreen-btn"
                aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
                className="flex items-center justify-center w-9 h-9 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/12 text-slate-200 hover:border-sky-300/50 cursor-pointer transition-colors"
              >
                {isFullscreen ? <Minimize2 className="w-4 h-4 text-sky-300" /> : <Maximize2 className="w-4 h-4 text-slate-200" />}
              </button>
            )}
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
              className="flex items-center justify-center w-9 h-9 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/12 text-slate-200 hover:border-sky-300/50 cursor-pointer transition-colors"
            >
              {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-sky-300" />}
            </button>
          </div>
        </div>

        {/* Live Music & SFX Volume Sliders */}
        <div className="rounded-xl bg-[#05080f] border border-white/10 p-3.5 flex flex-col gap-3">
          <label className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-200">
              <span className="flex items-center gap-1.5">
                <Music className="w-3.5 h-3.5 text-sky-300" />
                Music
              </span>
              <span className="font-display text-sky-300 tabular-nums">{muted ? '0%' : `${Math.round(musicVolume * 100)}%`}</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={muted ? 0 : Math.round(musicVolume * 100)}
              data-testid="pause-music-slider"
              onChange={(e) => onChangeMusicVolume?.(Number(e.target.value) / 100)}
              className="w-full accent-sky-400 cursor-pointer"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-200">
              <span className="flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 text-emerald-300" />
                SFX
              </span>
              <span className="font-display text-emerald-300 tabular-nums">{muted ? '0%' : `${Math.round(sfxVolume * 100)}%`}</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={muted ? 0 : Math.round(sfxVolume * 100)}
              data-testid="pause-sfx-slider"
              onChange={(e) => onChangeSfxVolume?.(Number(e.target.value) / 100)}
              className="w-full accent-emerald-400 cursor-pointer"
            />
          </label>
        </div>

        {/* Device-Specific Controls Cheat Sheet */}
        <div className="rounded-xl bg-[#05080f]/80 border border-white/10 p-3">
          <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400 mb-2">
            {isMobileControls ? (
              <Smartphone className="w-3.5 h-3.5 text-sky-300" />
            ) : (
              <Keyboard className="w-3.5 h-3.5 text-sky-300" />
            )}
            <span>{isMobileControls ? 'Mobile Touch Controls' : 'PC Keyboard Controls'}</span>
          </div>
          <div className={`grid gap-1.5 ${isMobileControls ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'}`}>
            {activeHints.map((item) => (
              <div
                key={item.label}
                className="rounded-lg bg-white/[0.04] border border-white/10 px-2.5 py-1.5 flex flex-col"
              >
                <span className="text-[9px] font-bold uppercase tracking-wide text-sky-300 truncate">
                  {item.keys}
                </span>
                <span className="text-[10px] font-medium text-slate-200">{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Primary Action Buttons */}
        <div className="flex flex-col gap-2 pt-0.5">
          <button
            type="button"
            onClick={onResume}
            className="font-display flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-slate-950 text-sm font-bold uppercase tracking-[0.16em] shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_10px_24px_rgba(0,0,0,0.45)] cursor-pointer transition-colors"
          >
            <Play className="w-4 h-4 fill-slate-950" />
            <span>Resume</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onRestart}
              className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/12 text-slate-100 font-semibold text-xs uppercase tracking-[0.12em] cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restart</span>
            </button>

            <button
              type="button"
              onClick={onRequestExit}
              className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-400/25 text-rose-200 font-semibold text-xs uppercase tracking-[0.12em] cursor-pointer transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Menu</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface ExitConfirmModalProps {
  onCancel: () => void;
  onConfirmExit: () => void;
}

export function ExitConfirmModal({ onCancel, onConfirmExit }: ExitConfirmModalProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exit-confirm-title"
    >
      <div className="w-full max-w-xs rounded-2xl bg-[#090e17] border border-white/14 p-5 shadow-[0_24px_60px_rgba(0,0,0,0.82)] flex flex-col gap-4">
        <div>
          <h2 id="exit-confirm-title" className="font-display text-lg font-bold uppercase tracking-[0.06em] text-white">
            Exit Current Run?
          </h2>
          <p className="text-sm text-slate-300 mt-1">
            Your coins collected in this run will not be banked if you quit early.
          </p>
        </div>

        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-2.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] border border-white/12 text-slate-100 font-semibold text-xs uppercase tracking-wider cursor-pointer transition-colors"
          >
            Keep Running
          </button>
          <button
            type="button"
            onClick={onConfirmExit}
            className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs uppercase tracking-wider cursor-pointer transition-colors"
          >
            Exit Run
          </button>
        </div>
      </div>
    </div>
  );
}
