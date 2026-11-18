import React, { useEffect, useState } from 'react';
import { Film, Home, RotateCcw, ShoppingBag, Skull, Trophy } from 'lucide-react';
import { AD_REWARD_COINS } from '../game/economy';
import {
  computeTeamSummary,
  getOpponentTeam,
  SQUAD_WIN_BONUS_COINS,
  type SquadMatchState,
} from '../game/squadMatch';
import type { PersistentSaveData, RunStats } from '../game/types';
import { CoinSvgIcon, PlayerAvatarSvg } from './GameIcons';

interface GameOverModalProps {
  stats: RunStats;
  save: PersistentSaveData;
  squadMatch: SquadMatchState;
  onPlayAgain: () => void;
  onWatchAdCoins: () => void;
  onOpenShop: () => void;
  onMainMenu: () => void;
}

export function GameOverModal({
  stats,
  save,
  squadMatch,
  onPlayAgain,
  onWatchAdCoins,
  onOpenShop,
  onMainMenu,
}: GameOverModalProps) {
  const [adActive, setAdActive] = useState(false);
  const [adSecondsLeft, setAdSecondsLeft] = useState(2);
  const [coinsAdClaimed, setCoinsAdClaimed] = useState(false);

  const yourSummary = computeTeamSummary(squadMatch.runners, squadMatch.userTeam);
  const oppSummary = computeTeamSummary(squadMatch.runners, getOpponentTeam(squadMatch.userTeam));
  const isSoloPractice = oppSummary.totalCount === 0;
  const userWon = !isSoloPractice && squadMatch.winningTeam === squadMatch.userTeam;

  useEffect(() => {
    if (!adActive) return;
    if (adSecondsLeft <= 0) {
      setAdActive(false);
      setCoinsAdClaimed(true);
      onWatchAdCoins();
      return;
    }
    const timer = window.setTimeout(() => {
      setAdSecondsLeft((s) => s - 1);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [adActive, adSecondsLeft, onWatchAdCoins]);

  const startCoinsAd = () => {
    setAdSecondsLeft(2);
    setAdActive(true);
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/84 p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-title"
    >
      {/* Rewarded Video Ad Simulation Overlay */}
      {adActive && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950 p-6 text-center">
          <div className="w-full max-w-sm rounded-xl bg-[#0b1328] border border-amber-400/50 p-6 flex flex-col items-center gap-4">
            <Film className="w-10 h-10 text-amber-400" />
            <h3 className="text-lg font-black uppercase tracking-wide text-white">
              Rewarded Video Preview
            </h3>
            <p className="text-sm text-slate-300">
              Claiming +{AD_REWARD_COINS} Bonus Coins...
            </p>
            <div className="text-3xl font-black text-cyan-400 tabular-nums">{adSecondsLeft}s</div>
            <p className="text-[11px] uppercase tracking-wider text-slate-500">
              Capacitor AdMob Rewarded Hook Ready
            </p>
          </div>
        </div>
      )}

      <div
        className={`w-full max-w-2xl rounded-2xl bg-[#090f22] border p-4 sm:p-6 shadow-2xl flex flex-col gap-3.5 my-auto ${
          userWon ? 'border-emerald-400/65' : 'border-rose-500/55'
        }`}
      >
        {/* Match Outcome Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-3 min-w-0">
            <PlayerAvatarSvg
              className="w-11 h-11 shrink-0"
              avatarStyle={save.avatarStyle}
              photoUrl={save.avatarSource === 'google' ? save.photoUrl : ''}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2
                  id="gameover-title"
                  data-testid="match-result-title"
                  className={`text-xl sm:text-2xl font-black italic uppercase tracking-wide leading-none ${
                    isSoloPractice
                      ? 'text-cyan-300'
                      : userWon
                        ? 'text-emerald-300'
                        : 'text-rose-400'
                  }`}
                >
                  {isSoloPractice
                    ? 'Solo Practice Complete'
                    : userWon
                      ? 'Victory · Your Team Wins!'
                      : 'Defeat · Opponent Wins'}
                </h2>
                {userWon && (
                  <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 text-[11px] font-black uppercase">
                    +{SQUAD_WIN_BONUS_COINS} Win Bonus
                  </span>
                )}
              </div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mt-1 truncate">
                {isSoloPractice
                  ? 'Solo cyber metro practice run · Sign in with Google to match real players'
                  : userWon
                    ? `${oppSummary.label} eliminated first (${yourSummary.aliveCount}/${yourSummary.totalCount} surviving)`
                    : `${yourSummary.label} eliminated first (${oppSummary.aliveCount}/${oppSummary.totalCount} surviving)`}
              </p>
            </div>
          </div>

          <div className="flex flex-col items-end shrink-0">
            {userWon ? (
              <Trophy className="w-6 h-6 text-amber-300" />
            ) : (
              <Skull className="w-6 h-6 text-rose-400" />
            )}
            <span className="text-[11px] font-black text-amber-300 tabular-nums mt-0.5">
              {save.coins.toLocaleString()} Coins
            </span>
          </div>
        </div>

        {/* 3 Frozen Personal Stat Tiles */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-lg bg-[#0d1630] border border-slate-700/70 p-2.5 text-center">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Your Score</div>
            <div className="text-lg sm:text-xl font-black text-white tabular-nums mt-0.5" data-testid="gameover-score">
              {stats.score.toLocaleString()}
            </div>
          </div>
          <div className="rounded-lg bg-[#0d1630] border border-slate-700/70 p-2.5 text-center">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Your Distance</div>
            <div className="text-lg sm:text-xl font-black text-cyan-300 tabular-nums mt-0.5">
              {stats.distance}m
            </div>
          </div>
          <div className="rounded-lg bg-[#0d1630] border border-slate-700/70 p-2.5 text-center">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Coins Earned</div>
            <div className="flex items-center justify-center gap-1 text-lg sm:text-xl font-black text-amber-300 tabular-nums mt-0.5">
              <CoinSvgIcon className="w-4 h-4" />
              <span>+{stats.coinsEarned + (userWon ? SQUAD_WIN_BONUS_COINS : 0)}</span>
            </div>
          </div>
        </div>

        {/* Real Squad Scoreboard: Your Team vs Opponent Team */}
        <div className={`grid grid-cols-1 ${isSoloPractice ? '' : 'sm:grid-cols-2'} gap-2.5`}>
          {(isSoloPractice
            ? [{ summary: yourSummary, label: `Your Run (${yourSummary.label})`, isYourSide: true }]
            : [
                { summary: yourSummary, label: `Your Team (${yourSummary.label})`, isYourSide: true },
                { summary: oppSummary, label: `Opponent (${oppSummary.label})`, isYourSide: false },
              ]
          ).map(({ summary, label, isYourSide }) => {
            const sideWon = !isSoloPractice && squadMatch.winningTeam === summary.team;
            return (
              <div
                key={summary.team}
                className={`rounded-xl p-2.5 border ${
                  sideWon
                    ? 'bg-[#081b29] border-emerald-400/50'
                    : 'bg-[#120b1e] border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider pb-1.5 mb-1.5 border-b border-slate-800">
                  <span className={isYourSide ? 'text-cyan-300' : 'text-rose-300'}>{label}</span>
                  <span className={sideWon ? 'text-emerald-300' : 'text-rose-400'}>
                    {isSoloPractice
                      ? 'FINISHED'
                      : sideWon
                        ? `WIN (${summary.aliveCount}/${summary.totalCount})`
                        : `OUT (0/${summary.totalCount})`}
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  {summary.members.map((m) => (
                    <div
                      key={`${summary.team}_${m.slot}`}
                      className="flex items-center justify-between gap-2 text-xs px-1.5 py-1 rounded bg-[#070d1d]"
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="w-4 h-4 rounded bg-slate-800 text-slate-200 text-[10px] font-black flex items-center justify-center shrink-0">
                          {m.slot}
                        </span>
                        <div className="flex flex-col min-w-0 leading-tight">
                          <span className={`font-extrabold uppercase truncate text-[11px] ${m.isLocalPlayer ? 'text-amber-300' : 'text-white'}`}>
                            {m.playerName}
                            {m.isLocalPlayer ? ' (YOU)' : ''}
                          </span>
                          <span className="text-[10px] text-slate-400 truncate">{m.title}</span>
                        </div>
                      </div>
                      <div className="text-right shrink-0 tabular-nums leading-tight">
                        <div className="text-[11px] font-black text-cyan-200">{Math.round(m.distance)}m</div>
                        <div className={`text-[9px] font-bold uppercase ${m.alive ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {m.alive ? 'ALIVE' : 'OUT'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Rewarded Ad Coins & Primary Navigation */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={coinsAdClaimed}
            onClick={startCoinsAd}
            className={`flex items-center justify-center gap-2 py-3 px-3 rounded-lg font-black text-sm uppercase tracking-wide ${
              coinsAdClaimed
                ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                : 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
            }`}
          >
            <Film className="w-4 h-4" />
            <span>{coinsAdClaimed ? '+100 Coins Claimed' : `Watch Ad (+${AD_REWARD_COINS})`}</span>
          </button>

          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="flex items-center justify-center gap-2 py-3 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black text-sm sm:text-base uppercase tracking-wider cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Play New Match</span>
          </button>
        </div>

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
