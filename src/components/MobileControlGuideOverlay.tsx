import React from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Play,
  Shield,
  Smartphone,
} from 'lucide-react';

interface MobileControlGuideOverlayProps {
  onStartRun: () => void;
}

const CONTROL_ITEMS = [
  {
    id: 'lane',
    gesture: 'Swipe Left / Right',
    action: 'Switch Lanes',
    detail: 'Dodge oncoming cars, buses & trains',
    accentBorder: 'border-cyan-400/50',
    accentBg: 'bg-cyan-500/15',
    accentText: 'text-cyan-300',
    icon: (
      <div className="flex items-center gap-0.5 text-cyan-300">
        <ArrowLeft className="w-5 h-5" />
        <ArrowRight className="w-5 h-5" />
      </div>
    ),
    keyHint: 'A / D · ← →',
  },
  {
    id: 'jump',
    gesture: 'Swipe Up',
    action: 'Jump Over',
    detail: 'Vault barriers & low roadblocks cleanly',
    accentBorder: 'border-emerald-400/50',
    accentBg: 'bg-emerald-500/15',
    accentText: 'text-emerald-300',
    icon: <ArrowUp className="w-6 h-6 text-emerald-300" />,
    keyHint: 'W · ↑ · Space',
  },
  {
    id: 'slide',
    gesture: 'Swipe Down',
    action: 'Fast Slide',
    detail: 'Duck low beams & snap down from air',
    accentBorder: 'border-amber-400/50',
    accentBg: 'bg-amber-500/15',
    accentText: 'text-amber-300',
    icon: <ArrowDown className="w-6 h-6 text-amber-300" />,
    keyHint: 'S · ↓',
  },
  {
    id: 'board',
    gesture: 'Double Tap',
    action: 'Hoverboard Shield',
    detail: 'Speed surge + absorbs 1 fatal impact',
    accentBorder: 'border-fuchsia-400/50',
    accentBg: 'bg-fuchsia-500/15',
    accentText: 'text-fuchsia-300',
    icon: <Shield className="w-6 h-6 text-fuchsia-300" />,
    keyHint: 'Shift · H',
  },
] as const;

export function MobileControlGuideOverlay({ onStartRun }: MobileControlGuideOverlayProps) {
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
                <Smartphone className="w-5 h-5 text-cyan-300" />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-cyan-300">
                  First Run · Quick Briefing
                </p>
                <h2 className="text-lg sm:text-xl font-black uppercase tracking-wide text-white leading-tight">
                  Mobile Control Guide
                </h2>
              </div>
            </div>
            <span className="px-2 py-1 rounded-md bg-emerald-500/15 border border-emerald-400/40 text-[9px] font-black uppercase tracking-wider text-emerald-300 shrink-0">
              Touch Ready
            </span>
          </div>
          <p className="mt-2.5 text-xs text-slate-300 leading-relaxed">
            Swipe anywhere on the screen to dodge high-speed city traffic and robotic barriers. Your run is paused until you tap Start.
          </p>
        </div>

        {/* 4 Core Touch Controls Grid */}
        <div className="px-5 py-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {CONTROL_ITEMS.map((item) => (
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
                <p className="mt-1 text-[9px] font-bold uppercase tracking-wider text-slate-500">
                  PC: {item.keyHint}
                </p>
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
            Got It · Start Run
          </button>
          <p className="text-center text-[10px] font-semibold text-slate-400">
            Pro Tip: Swipe Down mid-jump to slam straight under overhead beams.
          </p>
        </div>
      </div>
    </div>
  );
}
