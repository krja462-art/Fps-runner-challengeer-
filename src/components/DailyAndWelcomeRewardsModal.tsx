import React, { useEffect, useState } from 'react';
import { CalendarDays, Check, Gift, Play, Sparkles, X } from 'lucide-react';
import {
  getAvatarFrameConfig,
  getAvatarItemConfig,
  WELCOME_GIFT_AVATAR_ID,
  WELCOME_GIFT_FRAME_ID,
} from '../game/avatarCatalog';
import {
  canClaimDailyAdReward,
  DAILY_AD_REWARD_COINS,
  WELCOME_GIFT_COINS,
} from '../game/economy';
import { showNativeAdMobRewardedAd } from '../game/admobService';
import { soundEngine, triggerHaptic } from '../game/audio';
import type { PersistentSaveData } from '../game/types';
import { CoinSvgIcon, PlayerAvatarSvg } from './GameIcons';

const AD_PREVIEW_DURATION_SEC = 4;

interface RewardedAdOverlayProps {
  rewardLabel: string;
  onComplete: () => void;
  onCancel: () => void;
}

/**
 * Transparent, optional 4-second Rewarded Sponsor Preview with explicit Cancel control.
 * Fully compliant with Uptodown & Android store UX standards (never forces or traps users).
 */
function RewardedAdPreview({ rewardLabel, onComplete, onCancel }: RewardedAdOverlayProps) {
  const [secondsLeft, setSecondsLeft] = useState(AD_PREVIEW_DURATION_SEC);

  useEffect(() => {
    if (secondsLeft <= 0) {
      onComplete();
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [secondsLeft, onComplete]);

  const progressPct = Math.round(
    ((AD_PREVIEW_DURATION_SEC - secondsLeft) / AD_PREVIEW_DURATION_SEC) * 100,
  );

  return (
    <div
      data-testid="rewarded-ad-player"
      className="flex flex-col items-center justify-center gap-4 px-5 py-7 text-center bg-[#060e1f] rounded-xl border border-cyan-400/40"
    >
      <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-cyan-300">
        Optional Rewarded Preview
      </div>
      <div className="w-16 h-16 rounded-2xl bg-cyan-500/15 border border-cyan-400/50 flex items-center justify-center">
        <Play className="w-7 h-7 text-cyan-300 fill-cyan-300/20" />
      </div>
      <div className="max-w-xs">
        <h4 className="text-base font-black text-white">Unlocking {rewardLabel}</h4>
        <p className="mt-1 text-xs text-slate-300">
          Your reward will be credited automatically in{' '}
          <span className="font-black text-amber-300 tabular-nums">{secondsLeft}s</span>.
        </p>
      </div>
      <div className="w-full max-w-xs h-2 rounded-full bg-slate-800 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-cyan-400 to-amber-300 transition-[width] duration-700"
          style={{ width: `${Math.max(12, progressPct)}%` }}
        />
      </div>
      <button
        type="button"
        data-testid="rewarded-ad-cancel-btn"
        onClick={onCancel}
        className="mt-1 px-4 py-2 rounded-lg bg-slate-800/90 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-slate-300 hover:text-white cursor-pointer transition-colors"
      >
        Cancel (No Reward)
      </button>
    </div>
  );
}

interface WelcomeGiftModalProps {
  save: PersistentSaveData;
  onClaimCoins: () => boolean;
  onClaimAvatarBundle: () => boolean;
  onClose: () => void;
}

/**
 * First-Time Runner Welcome Gift Modal shown once after a new user logs in and enters the Lobby.
 * Lets the player claim +200 Starter Coins and unlock + equip an Exclusive Series II Avatar Image
 * & Matching Frame via an optional Watch Ad reward.
 */
export function WelcomeGiftModal({
  save,
  onClaimCoins,
  onClaimAvatarBundle,
  onClose,
}: WelcomeGiftModalProps) {
  const [watchingAd, setWatchingAd] = useState(false);
  const [loadingNativeAd, setLoadingNativeAd] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const giftAvatar = getAvatarItemConfig(WELCOME_GIFT_AVATAR_ID);
  const giftFrame = getAvatarFrameConfig(WELCOME_GIFT_FRAME_ID);
  const bothClaimed = save.welcomeCoinClaimed && save.welcomeBundleClaimed;

  const handleClaimStarterCoins = () => {
    if (save.welcomeCoinClaimed) return;
    const ok = onClaimCoins();
    if (ok) {
      soundEngine.playPowerUp();
      triggerHaptic([18, 25, 32]);
      setFeedback(`+${WELCOME_GIFT_COINS} Starter Coins added to your wallet!`);
    }
  };

  const handleCompleteBundleAd = () => {
    setWatchingAd(false);
    const ok = onClaimAvatarBundle();
    if (ok) {
      soundEngine.playPowerUp();
      triggerHaptic([24, 30, 45]);
      setFeedback(`Unlocked & Equipped ${giftAvatar.name} + ${giftFrame.name}!`);
    }
  };

  const handleStartBundleAd = async () => {
    if (save.welcomeBundleClaimed || loadingNativeAd) return;
    setFeedback(null);
    setLoadingNativeAd(true);
    try {
      const outcome = await showNativeAdMobRewardedAd();
      if (outcome.status === 'rewarded') {
        handleCompleteBundleAd();
      } else if (outcome.status === 'dismissed') {
        setFeedback('Ad closed early — finish the ad to unlock your Avatar & Frame.');
      } else {
        // Fallback cleanly to the optional 4s RewardedAdPreview when AdMob has no fill / offline / web mode
        setWatchingAd(true);
      }
    } finally {
      setLoadingNativeAd(false);
    }
  };

  return (
    <div
      data-testid="welcome-gift-modal"
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/88 p-3 pb-[max(2.75rem,env(safe-area-inset-bottom))] sm:p-5"
    >
      <div className="w-full max-w-lg rounded-2xl border border-cyan-400/50 bg-[#08101f] shadow-[0_28px_80px_rgba(0,0,0,0.88)] text-white overflow-hidden">
        <header className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-800 bg-[#0a1426]">
          <div className="flex items-center gap-2.5 min-w-0">
            <Gift className="w-5 h-5 text-amber-300 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-black tracking-wide text-white truncate">
                Welcome Runner Gift Pack
              </h2>
              <p className="text-xs text-slate-400 truncate">
                First-time login bonus · Optional claims
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="welcome-gift-close-btn"
            aria-label="Close Welcome Gifts"
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        <div className="p-5 flex flex-col gap-4">
          {feedback && (
            <div
              data-testid="welcome-gift-feedback"
              className="px-3.5 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/45 text-emerald-200 text-xs font-bold flex items-center gap-2"
            >
              <Check className="w-4 h-4 shrink-0 text-emerald-300" />
              <span>{feedback}</span>
            </div>
          )}

          {watchingAd ? (
            <RewardedAdPreview
              rewardLabel={`${giftAvatar.name} Avatar & ${giftFrame.name} Frame`}
              onComplete={handleCompleteBundleAd}
              onCancel={() => setWatchingAd(false)}
            />
          ) : (
            <>
              {/* Reward 1: Exclusive Avatar Image & Frame via Watch Ad */}
              <div className="rounded-xl border border-cyan-400/40 bg-[#0b162c] p-3.5 sm:p-4 flex flex-col gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="shrink-0 p-1.5 rounded-xl bg-slate-950 border border-slate-800">
                    <PlayerAvatarSvg
                      className="w-16 h-16 sm:w-20 sm:h-20"
                      avatarId={giftAvatar.id}
                      frameId={giftFrame.id}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[11px] font-bold text-cyan-300">
                      Series II Avatar + Matching Frame
                    </div>
                    <h3 className="text-sm sm:text-base font-black text-white truncate">
                      {giftAvatar.name} · {giftFrame.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-400 leading-snug">
                      Unlocks &amp; equips both on your lobby profile immediately.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="welcome-claim-avatar-ad-btn"
                  disabled={save.welcomeBundleClaimed || loadingNativeAd}
                  onClick={() => void handleStartBundleAd()}
                  className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-extrabold transition-colors whitespace-nowrap ${
                    save.welcomeBundleClaimed
                      ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 cursor-default'
                      : 'bg-cyan-400 hover:bg-cyan-300 text-slate-950 cursor-pointer'
                  }`}
                >
                  {save.welcomeBundleClaimed ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Avatar &amp; Frame Claimed</span>
                    </>
                  ) : loadingNativeAd ? (
                    <span>Loading AdMob Ad...</span>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-slate-950" />
                      <span>Watch Ad · Claim Avatar &amp; Frame</span>
                    </>
                  )}
                </button>
              </div>

              {/* Reward 2: Starter +200 Coins Bonus */}
              <div className="rounded-xl border border-amber-400/40 bg-[#121626] p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-amber-400/15 border border-amber-300/40 flex items-center justify-center shrink-0">
                    <CoinSvgIcon className="w-7 h-7" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-amber-300">Starter Wallet Gift</div>
                    <h3 className="text-sm sm:text-base font-black text-white tabular-nums">
                      +{WELCOME_GIFT_COINS} Free Coins
                    </h3>
                    <p className="text-xs text-slate-400">
                      Spend on avatars, frames, or turbo boosters.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="welcome-claim-coins-btn"
                  disabled={save.welcomeCoinClaimed}
                  onClick={handleClaimStarterCoins}
                  className={`w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-extrabold transition-colors whitespace-nowrap ${
                    save.welcomeCoinClaimed
                      ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 cursor-default'
                      : 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                  }`}
                >
                  {save.welcomeCoinClaimed ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Claimed</span>
                    </>
                  ) : (
                    <span>Claim +{WELCOME_GIFT_COINS}</span>
                  )}
                </button>
              </div>
            </>
          )}

          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="text-[11px] text-slate-400">
              Unclaimed welcome gifts remain available in Daily Rewards.
            </span>
            <button
              type="button"
              data-testid="welcome-continue-lobby-btn"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-white cursor-pointer whitespace-nowrap shrink-0"
            >
              {bothClaimed ? 'Enter Lobby' : 'Skip for Now'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface DailyRewardModalProps {
  save: PersistentSaveData;
  onClaimDailyAdCoins: () => { claimed: boolean; rewardCoins: number; streak: number };
  onOpenWelcomeGifts?: () => void;
  onClose: () => void;
}

/**
 * Daily Reward Modal granting +200 Coins once per day via an optional Watch Ad preview,
 * complete with 7-day check-in streak display.
 */
export function DailyRewardModal({
  save,
  onClaimDailyAdCoins,
  onOpenWelcomeGifts,
  onClose,
}: DailyRewardModalProps) {
  const [watchingAd, setWatchingAd] = useState(false);
  const [loadingNativeAd, setLoadingNativeAd] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const canClaimToday = canClaimDailyAdReward(save);
  const hasUnclaimedWelcome = !save.welcomeCoinClaimed || !save.welcomeBundleClaimed;
  const activeStreakSlot = save.dailyRewardStreak > 0 ? ((save.dailyRewardStreak - 1) % 7) + 1 : 0;

  const handleCompleteDailyAd = () => {
    setWatchingAd(false);
    const res = onClaimDailyAdCoins();
    if (res.claimed) {
      soundEngine.playPowerUp();
      triggerHaptic([20, 28, 36]);
      setFeedback(`Daily Reward Claimed: +${res.rewardCoins} Coins (Day ${res.streak} Streak)!`);
    }
  };

  const handleStartDailyAd = async () => {
    if (!canClaimToday || loadingNativeAd) return;
    setFeedback(null);
    setLoadingNativeAd(true);
    try {
      const outcome = await showNativeAdMobRewardedAd();
      if (outcome.status === 'rewarded') {
        handleCompleteDailyAd();
      } else if (outcome.status === 'dismissed') {
        setFeedback('Ad closed early — watch the full rewarded ad to claim +200 Coins.');
      } else {
        // Fallback cleanly to the optional 4s RewardedAdPreview when AdMob has no fill / offline / web mode
        setWatchingAd(true);
      }
    } finally {
      setLoadingNativeAd(false);
    }
  };

  return (
    <div
      data-testid="daily-reward-modal"
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/88 p-3 pb-[max(2.75rem,env(safe-area-inset-bottom))] sm:p-5"
    >
      <div className="w-full max-w-lg rounded-2xl border border-amber-400/50 bg-[#08101f] shadow-[0_28px_80px_rgba(0,0,0,0.88)] text-white overflow-hidden">
        <header className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-800 bg-[#0a1426]">
          <div className="flex items-center gap-2.5 min-w-0">
            <CalendarDays className="w-5 h-5 text-amber-300 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-black tracking-wide text-white truncate">
                Daily Runner Reward
              </h2>
              <p className="text-xs text-slate-400 tabular-nums">
                Current Streak: {save.dailyRewardStreak} {save.dailyRewardStreak === 1 ? 'Day' : 'Days'} · Wallet{' '}
                {save.coins.toLocaleString()} Coins
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="daily-reward-close-btn"
            aria-label="Close Daily Reward"
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        <div className="p-5 flex flex-col gap-4">
          {feedback && (
            <div
              data-testid="daily-reward-feedback"
              className="px-3.5 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/45 text-emerald-200 text-xs font-bold flex items-center gap-2"
            >
              <Check className="w-4 h-4 shrink-0 text-emerald-300" />
              <span>{feedback}</span>
            </div>
          )}

          {watchingAd ? (
            <RewardedAdPreview
              rewardLabel={`+${DAILY_AD_REWARD_COINS} Daily Coins`}
              onComplete={handleCompleteDailyAd}
              onCancel={() => setWatchingAd(false)}
            />
          ) : (
            <>
              {/* Hero +200 Coin Daily Watch Ad Card */}
              <div className="rounded-xl border border-amber-400/45 bg-gradient-to-b from-[#131d35] to-[#0a1224] p-5 flex flex-col items-center text-center gap-3">
                <div className="w-16 h-16 rounded-2xl bg-amber-400/15 border border-amber-300/45 flex items-center justify-center">
                  <CoinSvgIcon className="w-10 h-10" />
                </div>
                <div>
                  <div className="text-xs font-bold text-amber-300">
                    Today&apos;s Watch-Ad Bonus
                  </div>
                  <div className="mt-0.5 text-3xl font-black text-white tabular-nums">
                    +{DAILY_AD_REWARD_COINS} Coins
                  </div>
                  <p className="mt-1 text-xs text-slate-300 max-w-xs">
                    Watch a brief optional preview once every day to boost your runner coin vault.
                  </p>
                </div>

                <button
                  type="button"
                  data-testid="daily-watch-ad-claim-btn"
                  disabled={!canClaimToday || loadingNativeAd}
                  onClick={() => void handleStartDailyAd()}
                  className={`mt-1 w-full max-w-xs inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-black transition-colors whitespace-nowrap ${
                    canClaimToday
                      ? 'bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-slate-950 cursor-pointer shadow-[0_0_24px_rgba(251,191,36,0.38)]'
                      : 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 cursor-default'
                  }`}
                >
                  {canClaimToday ? (
                    loadingNativeAd ? (
                      <span>Loading AdMob Ad...</span>
                    ) : (
                      <>
                        <Play className="w-4 h-4 fill-slate-950" />
                        <span>Watch Ad · Claim +{DAILY_AD_REWARD_COINS} Coins</span>
                      </>
                    )
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Claimed Today · Return Tomorrow</span>
                    </>
                  )}
                </button>
              </div>

              {/* 7-Day Check-In Tracker */}
              <div className="grid grid-cols-7 gap-1.5">
                {[1, 2, 3, 4, 5, 6, 7].map((dayNum) => {
                  const completed = dayNum <= activeStreakSlot;
                  const isTodayTarget = canClaimToday && dayNum === (activeStreakSlot % 7) + 1;
                  return (
                    <div
                      key={dayNum}
                      className={`rounded-lg py-2 px-1 border flex flex-col items-center justify-center gap-1 text-center ${
                        completed
                          ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200'
                          : isTodayTarget
                            ? 'bg-amber-400/15 border-amber-300/70 text-amber-200'
                            : 'bg-slate-900/80 border-slate-800 text-slate-400'
                      }`}
                    >
                      <span className="text-[10px] font-bold tabular-nums">D{dayNum}</span>
                      {completed ? (
                        <Check className="w-3.5 h-3.5 text-emerald-300" />
                      ) : (
                        <span className="text-[10px] font-black tabular-nums">200</span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Quick Link to Unclaimed First-Time Welcome Gifts */}
              {hasUnclaimedWelcome && onOpenWelcomeGifts && (
                <button
                  type="button"
                  data-testid="daily-open-welcome-gifts-btn"
                  onClick={onOpenWelcomeGifts}
                  className="w-full px-4 py-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/45 text-cyan-200 text-xs font-extrabold flex items-center justify-between gap-2 cursor-pointer transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-cyan-300 shrink-0" />
                    <span>Welcome Gift Pack Available (Avatar + Frame + 200 Coins)</span>
                  </span>
                  <span className="text-white shrink-0">Open →</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
