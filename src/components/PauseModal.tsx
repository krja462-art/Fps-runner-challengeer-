import React from 'react';
import { Keyboard, LogOut, Maximize2, Minimize2, Music, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';

interface PauseModalProps {
  muted: boolean;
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
  { keys: 'A/D · Q/D · ←/→', label: 'Lane' },
  { keys: 'W · Z · ↑', label: 'Jump' },
  { keys: 'S · ↓', label: 'Slide' },
  { keys: 'Space', label: 'Hoverboard' },
  { keys: 'P', label: 'Pause / Resume' },
  { keys: 'F', label: 'Fullscreen' },
] as const;

export function PauseModal({
  muted,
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
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/78 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#090f22] border border-cyan-400/45 p-5 sm:p-6 shadow-2xl flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-cyan-300">RGM</p>
            <h2 id="pause-title" className="text-2xl font-black italic uppercase tracking-wide text-white leading-tight">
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
                className="flex items-center justify-center w-10 h-10 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 hover:border-cyan-400 cursor-pointer"
              >
                {isFullscreen ? <Minimize2 className="w-4 h-4 text-cyan-300" /> : <Maximize2 className="w-4 h-4 text-slate-200" />}
              </button>
            )}
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
              className="flex items-center justify-center w-10 h-10 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 hover:border-cyan-400 cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-cyan-400" />}
            </button>
          </div>
        </div>

        {/* Live Music & SFX Volume Sliders */}
        <div className="rounded-xl bg-slate-950/75 border border-slate-800 p-3 flex flex-col gap-2.5">
          <label className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider text-slate-200">
              <span className="flex items-center gap-1.5">
                <Music className="w-3.5 h-3.5 text-cyan-300" />
                Music
              </span>
              <span className="text-cyan-300 tabular-nums">{muted ? '0%' : `${Math.round(musicVolume * 100)}%`}</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={muted ? 0 : Math.round(musicVolume * 100)}
              data-testid="pause-music-slider"
              onChange={(e) => onChangeMusicVolume?.(Number(e.target.value) / 100)}
              className="w-full accent-cyan-400 cursor-pointer"
            />
          </label>

          <label className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider text-slate-200">
              <span className="flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 text-emerald-300" />
                SFX
              </span>
              <span className="text-emerald-300 tabular-nums">{muted ? '0%' : `${Math.round(sfxVolume * 100)}%`}</span>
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

        {/* Compact Keybindings Cheat Sheet */}
        <div className="rounded-xl bg-slate-950/60 border border-slate-800/90 p-2.5">
          <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-slate-400 mb-2">
            <Keyboard className="w-3.5 h-3.5 text-cyan-300" />
            <span>Controls (Desktop & Touch)</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {KEY_HINTS.map((item) => (
              <div
                key={item.label}
                className="rounded-lg bg-slate-900/90 border border-slate-700/70 px-2 py-1 flex flex-col"
              >
                <span className="text-[9px] font-black uppercase tracking-wide text-cyan-300 truncate">
                  {item.keys}
                </span>
                <span className="text-[10px] font-bold text-slate-200">{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Primary Action Buttons */}
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={onResume}
            className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black uppercase tracking-wider cursor-pointer"
          >
            <Play className="w-4 h-4 fill-slate-950" />
            <span>Resume</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onRestart}
              className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-bold text-xs uppercase tracking-wider cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restart</span>
            </button>

            <button
              type="button"
              onClick={onRequestExit}
              className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 border border-rose-500/40 text-rose-200 font-bold text-xs uppercase tracking-wider cursor-pointer"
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
      <div className="w-full max-w-xs rounded-xl bg-[#0b1228] border border-rose-500/50 p-5 shadow-2xl flex flex-col gap-4">
        <div>
          <h2 id="exit-confirm-title" className="text-lg font-black uppercase tracking-wide text-white">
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
            className="flex-1 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm uppercase cursor-pointer"
          >
            Keep Running
          </button>
          <button
            type="button"
            onClick={onConfirmExit}
            className="flex-1 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-black text-sm uppercase cursor-pointer"
          >
            Exit Run
          </button>
        </div>
      </div>
    </div>
  );
}
