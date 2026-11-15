import React from 'react';
import { LogOut, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';

interface PauseModalProps {
  muted: boolean;
  onResume: () => void;
  onRestart: () => void;
  onToggleMute: () => void;
  onRequestExit: () => void;
}

export function PauseModal({
  muted,
  onResume,
  onRestart,
  onToggleMute,
  onRequestExit,
}: PauseModalProps) {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
    >
      <div className="w-full max-w-sm rounded-xl bg-[#090f22] border border-cyan-400/40 p-6 shadow-2xl flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h2 id="pause-title" className="text-2xl font-black italic uppercase tracking-wide text-white">
            Run Paused
          </h2>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
            className="flex items-center justify-center w-9 h-9 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 hover:border-cyan-400 cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-cyan-400" />}
          </button>
        </div>

        <button
          type="button"
          onClick={onResume}
          className="flex items-center justify-center gap-2 w-full py-3.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black uppercase tracking-wider cursor-pointer"
        >
          <Play className="w-4 h-4 fill-slate-950" />
          <span>Resume</span>
        </button>

        <button
          type="button"
          onClick={onRestart}
          className="flex items-center justify-center gap-2 w-full py-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-bold uppercase tracking-wider cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Restart Run</span>
        </button>

        <button
          type="button"
          onClick={onRequestExit}
          className="flex items-center justify-center gap-2 w-full py-3 rounded-lg bg-rose-950/60 hover:bg-rose-900/70 border border-rose-500/40 text-rose-200 font-bold uppercase tracking-wider cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Exit to Menu</span>
        </button>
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
