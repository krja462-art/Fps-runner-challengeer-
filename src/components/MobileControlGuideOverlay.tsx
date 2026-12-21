import React, { useMemo } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Keyboard,
  Pause,
  Play,
  Shield,
  Smartphone,
} from 'lucide-react';

interface MobileControlGuideOverlayProps {
  onStartRun: () => void;
}

interface ControlPromptItem {
  id: string;
  gesture: string;
  action: string;
  detail: string;
  accentBorder: string;
  accentBg: string;
  accentText: string;
  icon: React.ReactNode;
}

const TOUCH_CONTROL_ITEMS: ControlPromptItem[] = [
  {
    id: 'lane',
    gesture: 'Swipe Left / Right',
    action: 'Switch Lanes',
    detail: 'Dodge oncoming cars, buses & bikes',
    accentBorder: 'border-cyan-400/50',
    accentBg: 'bg-cyan-500/15',
    accentText: 'text-cyan-300',
    icon: (
      <div className="flex items-center gap-0.5 text-cyan-300">
        <ArrowLeft className="w-5 h-5" />
        <ArrowRight className="w-5 h-5" />
      </div>
    ),
  },
  {
    id: 'jump',
    gesture: 'Swipe Up',
    action: 'Jump Over',
    detail: 'Clear barriers & roadblocks cleanly',
    accentBorder: 'border-emerald-400/50',
    accentBg: 'bg-emerald-500/15',
    accentText: 'text-emerald-300',
    icon: <ArrowUp className="w-6 h-6 text-emerald-300" />,
  },
  {
    id: 'slide',
    gesture: 'Swipe Down',
    action: 'Fast Slide',
    detail: 'Duck low beams & drop fast mid-air',
    accentBorder: 'border-amber-400/50',
    accentBg: 'bg-amber-500/15',
    accentText: 'text-amber-300',
    icon: <ArrowDown className="w-6 h-6 text-amber-300" />,
  },
  {
    id: 'board',
    gesture: 'Double Tap',
    action: 'Hoverboard',
    detail: 'Float boost + absorbs 1 crash',
    accentBorder: 'border-fuchsia-400/50',
    accentBg: 'bg-fuchsia-500/15',
    accentText: 'text-fuchsia-300',
    icon: <Shield className="w-6 h-6 text-fuchsia-300" />,
  },
];

const KEYBOARD_CONTROL_ITEMS: ControlPromptItem[] = [
  {
    id: 'lane',
    gesture: 'A/D · Q/D · ←/→',
    action: 'Switch Lanes',
    detail: 'QWERTY, AZERTY & Arrow keys',
    accentBorder: 'border-cyan-400/50',
    accentBg: 'bg-cyan-500/15',
    accentText: 'text-cyan-300',
    icon: (
      <div className="flex items-center gap-0.5 text-cyan-300">
        <ArrowLeft className="w-5 h-5" />
        <ArrowRight className="w-5 h-5" />
      </div>
    ),
  },
  {
    id: 'jump',
    gesture: 'W · Z · ↑',
    action: 'Jump Over',
    detail: 'Clear barriers & roadblocks',
    accentBorder: 'border-emerald-400/50',
    accentBg: 'bg-emerald-500/15',
    accentText: 'text-emerald-300',
    icon: <ArrowUp className="w-6 h-6 text-emerald-300" />,
  },
  {
    id: 'slide',
    gesture: 'S · ↓',
    action: 'Fast Slide',
    detail: 'Duck low beams & drop fast',
    accentBorder: 'border-amber-400/50',
    accentBg: 'bg-amber-500/15',
    accentText: 'text-amber-300',
    icon: <ArrowDown className="w-6 h-6 text-amber-300" />,
  },
  {
    id: 'board',
    gesture: 'Space',
    action: 'Hoverboard',
    detail: 'Float boost + crash shield',
    accentBorder: 'border-fuchsia-400/50',
    accentBg: 'bg-fuchsia-500/15',
    accentText: 'text-fuchsia-300',
    icon: <Shield className="w-6 h-6 text-fuchsia-300" />,
  },
];

function detectIsTouchPrimary(): boolean {
  if (typeof window === 'undefined') return false;
  if (typeof window.matchMedia === 'function') {
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    if (coarse) return true;
  }
  return (navigator.maxTouchPoints ?? 0) > 1 && window.innerWidth <= 900;
}

export function MobileControlGuideOverlay({ onStartRun }: MobileControlGuideOverlayProps) {
  const isTouchDevice = useMemo(() => detectIsTouchPrimary(), []);
  const items = isTouchDevice ? TOUCH_CONTROL_ITEMS : KEYBOARD_CONTROL_ITEMS;

  return (
    <div
      data-testid="mobile-control-guide"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040914]/84 px-4 py-6 overflow-y-auto"
    >
      <div className="w-full max-w-md sm:max-w-lg rounded-2xl bg-[#0a1326] border border-cyan-400/45 shadow-[0_24px_80px_rgba(0,0,0,0.85),0_0_40px_rgba(34,211,238,0.16)] overflow-hidden">
        {/* Header */}
        <div className="px-5 pt-5 pb-4 bg-gradient-to-b from-cyan-500/15 via-[#0d1933] to-transparent border-b border-white/10">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-400/50 flex items-center justify-center shrink-0">
                {isTouchDevice ? (
                  <Smartphone className="w-5 h-5 text-cyan-300" />
                ) : (
                  <Keyboard className="w-5 h-5 text-cyan-300" />
                )}
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-cyan-300">
                  {isTouchDevice ? 'Touch Controls' : 'Desktop & Touch Controls'}
                </p>
                <h2 className="text-lg sm:text-xl font-black uppercase tracking-wide text-white leading-tight">
                  How to Play RGM
                </h2>
              </div>
            </div>
            <button
              type="button"
              data-testid="control-guide-skip"
              onClick={(e) => {
                e.currentTarget.blur();
                onStartRun();
              }}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 border border-slate-600/70 text-[10px] font-black uppercase tracking-wider text-slate-200 shrink-0 cursor-pointer"
            >
              Skip
            </button>
          </div>
        </div>

        {/* 4 Core Controls Grid */}
        <div className="px-5 py-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {items.map((item) => (
            <div
              key={item.id}
              className={`rounded-xl border ${item.accentBorder} bg-slate-950/75 p-3 flex items-start gap-3`}
            >
              <div
                className={`w-11 h-11 rounded-lg border ${item.accentBorder} ${item.accentBg} flex items-center justify-center shrink-0`}
              >
                {item.icon}
              </div>
              <div className="min-w-0 flex-1">
                <p className={`text-[10px] font-black uppercase tracking-wider ${item.accentText}`}>
                  {item.gesture}
                </p>
                <p className="text-sm font-black text-white leading-snug">{item.action}</p>
                <p className="mt-0.5 text-[11px] text-slate-400 leading-snug">{item.detail}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Footer CTA */}
        <div className="px-5 pb-5 pt-1 flex flex-col gap-2">
          <button
            type="button"
            data-testid="mobile-control-guide-start"
            onClick={(e) => {
              e.currentTarget.blur();
              onStartRun();
            }}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-emerald-400 hover:from-cyan-300 hover:to-emerald-300 text-slate-950 font-black text-sm uppercase tracking-[0.14em] flex items-center justify-center gap-2 shadow-[0_8px_28px_rgba(34,211,238,0.4)] transition-transform active:scale-[0.98] cursor-pointer"
          >
            <Play className="w-4 h-4 fill-slate-950" />
            Start Run
          </button>
          <p className="flex items-center justify-center gap-1.5 text-center text-[10px] font-semibold text-slate-400">
            {isTouchDevice ? (
              'Swipe down mid-jump to slam under low beams.'
            ) : (
              <>
                <Pause className="w-3 h-3 text-slate-400" />
                <span>Press P to pause · Swipe gestures also work on touchscreens</span>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
