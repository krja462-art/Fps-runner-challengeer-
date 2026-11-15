import React from 'react';
import { Check, X } from 'lucide-react';
import {
  getHoverboardDuration,
  getMagnetDuration,
  getMultiplierDuration,
  getStartingHoverboardCharges,
  getUpgradeCost,
  HOVERBOARD_TRAILS,
  MAX_UPGRADE_LEVEL,
} from '../game/economy';
import type { HoverboardTrailId, PersistentSaveData } from '../game/types';
import { CoinSvgIcon, HoverboardSvgIcon, MagnetSvgIcon, MultiplierSvgIcon } from './GameIcons';

interface ShopModalProps {
  save: PersistentSaveData;
  onUpgrade: (kind: 'magnet' | 'multiplier' | 'hoverboard') => void;
  onSelectTrail: (trailId: HoverboardTrailId) => void;
  onClose: () => void;
}

export function ShopModal({ save, onUpgrade, onSelectTrail, onClose }: ShopModalProps) {
  const upgrades: Array<{
    kind: 'magnet' | 'multiplier' | 'hoverboard';
    title: string;
    detail: string;
    level: number;
    icon: React.ReactNode;
  }> = [
    {
      kind: 'magnet',
      title: 'Coin Magnet',
      detail: `Duration: ${getMagnetDuration(save.magnetLevel).toFixed(1)}s`,
      level: save.magnetLevel,
      icon: <MagnetSvgIcon className="w-6 h-6" />,
    },
    {
      kind: 'multiplier',
      title: '2x Multiplier',
      detail: `Duration: ${getMultiplierDuration(save.multiplierLevel).toFixed(1)}s`,
      level: save.multiplierLevel,
      icon: <MultiplierSvgIcon className="w-6 h-6" />,
    },
    {
      kind: 'hoverboard',
      title: 'Hoverboard Shield',
      detail: `${getStartingHoverboardCharges(save.hoverboardLevel)} Start Charge · ${getHoverboardDuration(save.hoverboardLevel)}s`,
      level: save.hoverboardLevel,
      icon: <HoverboardSvgIcon className="w-6 h-6" />,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/85 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shop-title"
    >
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-xl bg-[#090f22] border border-cyan-400/40 p-5 shadow-2xl flex flex-col gap-5">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h2 id="shop-title" className="text-xl sm:text-2xl font-black italic uppercase tracking-wide text-white">
              Upgrade & Hoverboard Shop
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Saved locally for offline play
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0d1630] border border-amber-400/45">
              <CoinSvgIcon className="w-4 h-4" />
              <span className="font-black text-amber-300 tabular-nums" data-testid="shop-coins">
                {save.coins.toLocaleString()}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Shop"
              className="flex items-center justify-center w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Power-Up Upgrades */}
        <section className="flex flex-col gap-2.5">
          <h3 className="text-xs font-black uppercase tracking-widest text-cyan-400">
            Power-Up Systems
          </h3>
          {upgrades.map((u) => {
            const isMax = u.level >= MAX_UPGRADE_LEVEL;
            const cost = getUpgradeCost(u.kind, u.level);
            const canAfford = save.coins >= cost;
            return (
              <div
                key={u.kind}
                className="flex items-center justify-between gap-3 rounded-lg bg-[#0d1630] border border-slate-700/70 p-3"
              >
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-slate-900 border border-slate-700">
                    {u.icon}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-sm text-white">{u.title}</span>
                      <span className="text-[11px] font-bold text-cyan-300 tabular-nums">
                        Lv.{u.level}/{MAX_UPGRADE_LEVEL}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 tabular-nums">{u.detail}</div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isMax || !canAfford}
                  onClick={() => onUpgrade(u.kind)}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg font-black text-xs uppercase tracking-wider shrink-0 ${
                    isMax
                      ? 'bg-slate-800 text-emerald-400 border border-emerald-500/30 cursor-default'
                      : canAfford
                        ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                        : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                  }`}
                >
                  {isMax ? (
                    <span>Maxed</span>
                  ) : (
                    <>
                      <CoinSvgIcon className="w-3.5 h-3.5" />
                      <span className="tabular-nums">{cost}</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </section>

        {/* Hoverboard Trails */}
        <section className="flex flex-col gap-2.5">
          <h3 className="text-xs font-black uppercase tracking-widest text-cyan-400">
            Hoverboard Ion Trails
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {HOVERBOARD_TRAILS.map((trail) => {
              const unlocked = save.unlockedTrails.includes(trail.id);
              const equipped = save.equippedTrail === trail.id;
              const canAfford = save.coins >= trail.price;

              return (
                <div
                  key={trail.id}
                  className={`flex flex-col justify-between gap-3 rounded-lg p-3 border ${
                    equipped
                      ? 'bg-[#111e3f] border-cyan-400'
                      : 'bg-[#0d1630] border-slate-700/70'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <span
                      className="w-4 h-4 rounded-sm mt-0.5 shrink-0"
                      style={{
                        backgroundColor: trail.cssColor,
                        boxShadow: `0 0 10px ${trail.cssGlow}`,
                      }}
                    />
                    <div>
                      <div className="font-extrabold text-sm text-white">{trail.name}</div>
                      <div className="text-xs text-slate-400 leading-snug mt-0.5">{trail.tagline}</div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!unlocked && !canAfford}
                    onClick={() => onSelectTrail(trail.id)}
                    className={`flex items-center justify-center gap-1.5 w-full py-2 rounded-lg font-black text-xs uppercase tracking-wider ${
                      equipped
                        ? 'bg-cyan-400/20 border border-cyan-400 text-cyan-300 cursor-default'
                        : unlocked
                          ? 'bg-slate-800 hover:bg-slate-700 text-white cursor-pointer'
                          : canAfford
                            ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                            : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                    }`}
                  >
                    {equipped ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Equipped</span>
                      </>
                    ) : unlocked ? (
                      <span>Equip Trail</span>
                    ) : (
                      <>
                        <CoinSvgIcon className="w-3.5 h-3.5" />
                        <span className="tabular-nums">Buy {trail.price}</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
