import React, { useEffect, useState } from 'react';
import { Crown, Film, HeartHandshake, Home, LogIn, RotateCcw, ShoppingBag, Trophy } from 'lucide-react';
import { AD_REWARD_COINS } from '../game/economy';
import type { PersistentSaveData, RunStats } from '../game/types';
import { CoinSvgIcon, PlayerAvatarSvg } from './GameIcons';

export type SectorSubmitStatus = 'idle' | 'submitting' | 'crowned' | 'posted' | 'signin_required' | 'error';

interface GameOverModalProps {
  stats: RunStats;
  save: PersistentSaveData;
  sectorSubmitStatus: SectorSubmitStatus;
  onPlayAgain: () => void;
  onRevive: () => void;
  onWatchAdCoins: () => void;
  onOpenShop: () => void;
  onOpenTurfWar: () => void;
  onSignInAndPost: () => void;
  onMainMenu: () => void;
}

export function GameOverModal({
  stats,
  save,
  sectorSubmitStatus,
  onPlayAgain,
  onRevive,
  onWatchAdCoins,
  onOpenShop,
  onOpenTurfWar,
  onSignInAndPost,
  onMainMenu,
}: GameOverModalProps) {
  const [adMode, setAdMode] = useState<'coins' | 'revive' | null>(null);
  const [adSecondsLeft, setAdSecondsLeft] = useState(2);
  const [coinsAdClaimed, setCoinsAdClaimed] = useState(false);

  useEffect(() => {
    if (!adMode) return;
    if (adSecondsLeft <= 0) {
      const mode = adMode;
      setAdMode(null);
      if (mode === 'coins') {
        setCoinsAdClaimed(true);
        onWatchAdCoins();
      } else {
        onRevive();
      }
      return;
    }
    const timer = window.setTimeout(() => {
      setAdSecondsLeft((s) => s - 1);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [adMode, adSecondsLeft, onWatchAdCoins, onRevive]);

  const startRewardedAd = (mode: 'coins' | 'revive') => {
    setAdSecondsLeft(2);
    setAdMode(mode);
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/82 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-title"
    >
      {/* Rewarded Video Ad Simulation Overlay (AdMob Integration Hook) */}
      {adMode && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950 p-6 text-center">
          <div className="w-full max-w-sm rounded-xl bg-[#0b1328] border border-amber-400/50 p-6 flex flex-col items-center gap-4">
            <Film className="w-10 h-10 text-amber-400" />
            <h3 className="text-lg font-black uppercase tracking-wide text-white">
              Rewarded Video Preview
            </h3>
            <p className="text-sm text-slate-300">
              {adMode === 'coins'
                ? `Claiming +${AD_REWARD_COINS} Bonus Coins...`
                : 'Deploying Emergency Revive Shield...'}
            </p>
            <div className="text-3xl font-black text-cyan-400 tabular-nums">{adSecondsLeft}s</div>
            <p className="text-[11px] uppercase tracking-wider text-slate-500">
              Capacitor AdMob Rewarded Hook Ready
            </p>
          </div>
        </div>
      )}

      <div className="w-full max-w-md rounded-xl bg-[#090f22] border border-rose-500/45 p-5 sm:p-6 shadow-2xl flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-3">
            <PlayerAvatarSvg className="w-11 h-11 shrink-0" avatarStyle={save.avatarStyle} />
            <div>
              <h2 id="gameover-title" className="text-xl sm:text-2xl font-black italic uppercase tracking-wide text-white leading-none">
                Crash Detected
              </h2>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mt-1">
                <span className="text-cyan-300">{save.playerName}</span> ·{' '}
                <span className="text-amber-300 tabular-nums">{save.coins.toLocaleString()}</span> Coins
              </p>
            </div>
          </div>
          {stats.isNewHighScore && (
            <span className="flex items-center gap-1 px-2.5 py-1 rounded bg-amber-400 text-slate-950 text-xs font-black uppercase">
              <Trophy className="w-3.5 h-3.5" />
              New Best
            </span>
          )}
        </div>

        {/* 3 Frozen Run Stat Tiles */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-lg bg-[#0d1630] border border-slate-700/70 p-3 text-center">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Score</div>
            <div className="text-xl font-black text-white tabular-nums mt-0.5" data-testid="gameover-score">
              {stats.score.toLocaleString()}
            </div>
          </div>
          <div className="rounded-lg bg-[#0d1630] border border-slate-700/70 p-3 text-center">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Distance</div>
            <div className="text-xl font-black text-cyan-300 tabular-nums mt-0.5">
              {stats.distance}m
            </div>
          </div>
          <div className="rounded-lg bg-[#0d1630] border border-slate-700/70 p-3 text-center">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Coins</div>
            <div className="flex items-center justify-center gap-1 text-xl font-black text-amber-300 tabular-nums mt-0.5">
              <CoinSvgIcon className="w-4 h-4" />
              <span>+{stats.coinsEarned}</span>
            </div>
          </div>
        </div>

        {/* Turf War / Sector Leaderboard Live Submission Strip */}
        <div className="rounded-lg bg-[#0c142c] border border-indigo-400/35 px-3 py-2 flex items-center justify-between gap-2 text-xs">
          {sectorSubmitStatus === 'crowned' ? (
            <>
              <span className="flex items-center gap-1.5 font-black uppercase text-amber-300">
                <Crown className="w-4 h-4 shrink-0" />
                NEW KING OF THE SECTOR LOCKED!
              </span>
              <button
                type="button"
                onClick={onOpenTurfWar}
                className="px-2.5 py-1 rounded bg-amber-400 text-slate-950 font-black uppercase text-[11px] cursor-pointer shrink-0"
              >
                View
              </button>
            </>
          ) : sectorSubmitStatus === 'posted' ? (
            <>
              <span className="flex items-center gap-1.5 font-bold uppercase text-cyan-300">
                <Crown className="w-4 h-4 text-amber-300 shrink-0" />
                Run posted ({stats.distance}m · {stats.topSpeedKmh} km/h)
              </span>
              <button
                type="button"
                onClick={onOpenTurfWar}
                className="px-2.5 py-1 rounded bg-cyan-400/20 border border-cyan-400/60 text-cyan-200 font-bold uppercase text-[11px] cursor-pointer shrink-0"
              >
                Turf War
              </button>
            </>
          ) : sectorSubmitStatus === 'submitting' ? (
            <span className="font-bold uppercase text-slate-300">
              Syncing Sector Turf War Leaderboard...
            </span>
          ) : sectorSubmitStatus === 'signin_required' ? (
            <>
              <span className="text-[11px] font-bold text-slate-300">
                Sign in with Google to post {stats.distance}m for Sector Crown
              </span>
              <button
                type="button"
                onClick={onSignInAndPost}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black uppercase text-[11px] cursor-pointer shrink-0"
              >
                <LogIn className="w-3 h-3" />
                Post
              </button>
            </>
          ) : (
            <>
              <span className="text-[11px] font-bold uppercase text-slate-400">
                Turf War Top Speed: {stats.topSpeedKmh} km/h
              </span>
              <button
                type="button"
                onClick={onOpenTurfWar}
                className="px-2.5 py-1 rounded bg-slate-800 border border-slate-600 text-amber-300 font-bold uppercase text-[11px] cursor-pointer shrink-0"
              >
                Turf War
              </button>
            </>
          )}
        </div>

        {/* Rewarded Ad & Revive Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {!stats.revivedOnce && (
            <button
              type="button"
              onClick={() => startRewardedAd('revive')}
              className="flex items-center justify-center gap-2 py-3 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm uppercase tracking-wide cursor-pointer"
            >
              <HeartHandshake className="w-4 h-4" />
              <span>Revive (Save Me)</span>
            </button>
          )}

          <button
            type="button"
            disabled={coinsAdClaimed}
            onClick={() => startRewardedAd('coins')}
            className={`flex items-center justify-center gap-2 py-3 px-3 rounded-lg font-black text-sm uppercase tracking-wide ${
              stats.revivedOnce ? 'sm:col-span-2' : ''
            } ${
              coinsAdClaimed
                ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                : 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
            }`}
          >
            <Film className="w-4 h-4" />
            <span>{coinsAdClaimed ? '+100 Coins Claimed' : `Watch Ad (+${AD_REWARD_COINS})`}</span>
          </button>
        </div>

        {/* Primary Play Again & Secondary Navigation */}
        <button
          type="button"
          data-start="true"
          onClick={onPlayAgain}
          className="flex items-center justify-center gap-2 w-full py-3.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black text-base uppercase tracking-wider cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Play Again</span>
        </button>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onOpenShop}
            className="flex items-center justify-center gap-2 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-amber-400/40 text-amber-200 font-bold text-sm uppercase cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-amber-400" />
            <span>Shop</span>
          </button>

          <button
            type="button"
            onClick={onMainMenu}
            className="flex items-center justify-center gap-2 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 font-bold text-sm uppercase cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
}
