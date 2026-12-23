import React, { useEffect, useState } from 'react';
import { LobbyPageBackdrop } from './LobbyBackdrop';
import { CalendarDays, Check, Gift, Play, Sparkles, X } from 'lucide-react';
import {
  getAvatarFrameConfig,
  getAvatarItemConfig,
  WELCOME_GIFT_AVATAR_ID,
  WELCOME_GIFT_FRAME_ID,
} from '../game/avatarCatalog';
import {
  generateDailyRewardSchedule,
  WELCOME_GIFT_COINS,
  type DailyRewardClaimResult,
  type DailyRewardSlot,
} from '../game/economy';
import { showCrazyGamesRewardedAd } from '../game/crazyGamesService';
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
      const outcome = await showCrazyGamesRewardedAd();
      if (outcome.status === 'rewarded') {
        handleCompleteBundleAd();
      } else if (outcome.status === 'error' || outcome.status === 'skipped') {
        setFeedback(
          outcome.errorCode === 'adblock'
            ? 'Ad blocked — disable ad blocker to unlock your Avatar & Frame.'
            : 'Ad unavailable right now — please try again in a moment.',
        );
      } else {
        // Local standalone preview outside CrazyGames iframe
        setWatchingAd(true);
      }
    } finally {
      setLoadingNativeAd(false);
    }
  };

  return (
    <div
      data-testid="welcome-gift-modal"
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/92 p-3 pb-[max(2.75rem,env(safe-area-inset-bottom))] sm:p-5"
    >
      <LobbyPageBackdrop />
      <div className="relative z-10 w-full max-w-lg rounded-2xl border border-white/18 bg-[#08101f]/95 shadow-[0_28px_80px_rgba(0,0,0,0.88)] text-white overflow-hidden">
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
                    <span>Loading Ad...</span>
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
  onClaimDailyAdCoins: () => DailyRewardClaimResult;
  onEquipAvatar?: (avatarId: string) => void;
  onEquipFrame?: (frameId: string) => void;
  onOpenWelcomeGifts?: () => void;
  onClose: () => void;
}

function getSlotRarityRing(rarity: DailyRewardSlot['rarity']): string {
  if (rarity === 'mythic') return 'border-emerald-300/85 bg-emerald-500/15 text-emerald-200';
  if (rarity === 'legendary') return 'border-amber-300/80 bg-amber-500/15 text-amber-200';
  if (rarity === 'epic') return 'border-fuchsia-400/70 bg-fuchsia-500/15 text-fuchsia-200';
  if (rarity === 'rare') return 'border-cyan-400/70 bg-cyan-500/15 text-cyan-200';
  return 'border-slate-600/75 bg-slate-800/70 text-slate-200';
}

function DailySlotThumbnail({
  slot,
  equippedAvatarId,
  size = 'sm',
}: {
  slot: DailyRewardSlot;
  equippedAvatarId: string;
  size?: 'sm' | 'lg';
}) {
  const dim = size === 'lg' ? 'w-20 h-20 sm:w-24 sm:h-24' : 'w-9 h-9 sm:w-10 sm:h-10';
  if (slot.kind === 'avatar' && slot.avatarId) {
    return (
      <PlayerAvatarSvg
        className={`${dim} shrink-0`}
        avatarId={slot.avatarId}
        frameId="frame_neon_cyan"
      />
    );
  }
  if ((slot.kind === 'frame' || slot.kind === 'mega_bundle') && slot.frameId) {
    return (
      <PlayerAvatarSvg
        className={`${dim} shrink-0`}
        avatarId={equippedAvatarId}
        frameId={slot.frameId}
      />
    );
  }
  return (
    <div
      className={`${
        size === 'lg' ? 'w-20 h-20 rounded-2xl' : 'w-9 h-9 rounded-lg'
      } bg-amber-400/15 border border-amber-300/45 flex items-center justify-center shrink-0`}
    >
      <CoinSvgIcon className={size === 'lg' ? 'w-12 h-12' : 'w-5 h-5'} />
    </div>
  );
}

/**
 * Automated 7-Day Rotating Daily Reward Modal:
 * Automatically rotates Coins, HD Avatar Images, Avatar Frames, and Day 7 Mega Drops
 * across continuous 7-day cycles, unlocked via Watch Ad with a studio claim celebration.
 */
export function DailyRewardModal({
  save,
  onClaimDailyAdCoins,
  onEquipAvatar,
  onEquipFrame,
  onOpenWelcomeGifts,
  onClose,
}: DailyRewardModalProps) {
  const [watchingAd, setWatchingAd] = useState(false);
  const [loadingNativeAd, setLoadingNativeAd] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [claimShowcase, setClaimShowcase] = useState<DailyRewardClaimResult | null>(null);
  const [equippedUnlocked, setEquippedUnlocked] = useState(false);

  const schedule = generateDailyRewardSchedule(save);
  const canClaimToday = schedule.canClaimToday;
  const todaySlot = schedule.todaySlot;
  const hasUnclaimedWelcome = !save.welcomeCoinClaimed || !save.welcomeBundleClaimed;

  const handleCompleteDailyAd = () => {
    setWatchingAd(false);
    const res = onClaimDailyAdCoins();
    if (res.claimed) {
      soundEngine.playDailyRewardClaim();
      triggerHaptic([22, 30, 48]);
      setEquippedUnlocked(false);
      setClaimShowcase(res);
      const parts: string[] = [];
      if (res.unlockedAvatarId) {
        parts.push(getAvatarItemConfig(res.unlockedAvatarId).name);
      }
      if (res.unlockedFrameId) {
        parts.push(`${getAvatarFrameConfig(res.unlockedFrameId).name} Frame`);
      }
      if (res.rewardCoins > 0) {
        parts.push(`+${res.rewardCoins} Coins`);
      }
      setFeedback(
        `Day ${res.dayInCycle} Claimed: ${parts.join(' + ')} (Cycle ${res.cycleNumber})`,
      );
    }
  };

  const handleStartDailyAd = async () => {
    if (!canClaimToday || loadingNativeAd) return;
    setFeedback(null);
    setLoadingNativeAd(true);
    try {
      const outcome = await showCrazyGamesRewardedAd();
      if (outcome.status === 'rewarded') {
        handleCompleteDailyAd();
      } else if (outcome.status === 'error' || outcome.status === 'skipped') {
        setFeedback(
          outcome.errorCode === 'adblock'
            ? 'Ad blocked — disable ad blocker to claim today’s reward.'
            : 'Ad unavailable right now — please try again in a moment.',
        );
      } else {
        setWatchingAd(true);
      }
    } finally {
      setLoadingNativeAd(false);
    }
  };

  const handleEquipClaimedCosmetic = () => {
    if (!claimShowcase) return;
    if (claimShowcase.unlockedAvatarId && onEquipAvatar) {
      onEquipAvatar(claimShowcase.unlockedAvatarId);
    }
    if (claimShowcase.unlockedFrameId && onEquipFrame) {
      onEquipFrame(claimShowcase.unlockedFrameId);
    }
    soundEngine.playCoin(3);
    triggerHaptic([16, 22]);
    setEquippedUnlocked(true);
  };

  const todayRewardCtaLabel =
    todaySlot.kind === 'coins'
      ? `Watch Ad · Claim +${todaySlot.coins} Coins`
      : todaySlot.kind === 'mega_bundle'
        ? `Watch Ad · Claim Day 7 Mega Drop`
        : `Watch Ad · Claim ${todaySlot.title}`;

  return (
    <div
      data-testid="daily-reward-modal"
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/92 p-2.5 pb-[max(2.5rem,env(safe-area-inset-bottom))] sm:p-5 overflow-y-auto"
    >
      <LobbyPageBackdrop />
      <div className="relative z-10 w-full max-w-xl max-h-[92dvh] flex flex-col rounded-2xl border border-white/18 bg-[#08101f]/95 shadow-[0_28px_80px_rgba(0,0,0,0.92)] text-white overflow-hidden">
        <header className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-slate-800 bg-[#0a1426] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <CalendarDays className="w-5 h-5 text-amber-300 shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-lg font-black tracking-wide text-white truncate">
                  7-Day Daily Rewards
                </h2>
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 shrink-0">
                  Cycle {schedule.cycleNumber}
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-400 tabular-nums truncate">
                Streak: {save.dailyRewardStreak} {save.dailyRewardStreak === 1 ? 'Day' : 'Days'} · Wallet{' '}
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

        <div className="p-4 sm:p-5 flex flex-col gap-3.5 overflow-y-auto">
          {feedback && !claimShowcase && (
            <div
              data-testid="daily-reward-feedback"
              className="px-3.5 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/45 text-emerald-200 text-xs font-bold flex items-center gap-2"
            >
              <Check className="w-4 h-4 shrink-0 text-emerald-300" />
              <span>{feedback}</span>
            </div>
          )}

          {claimShowcase && claimShowcase.claimedSlot ? (
            /* Professional Daily Reward Claim Celebration Reveal */
            <div
              data-testid="daily-reward-claim-celebration"
              className="daily-claim-pop relative overflow-hidden rounded-2xl border border-amber-300/75 bg-gradient-to-b from-[#17233f] via-[#0d162c] to-[#080f1f] px-5 py-7 flex flex-col items-center text-center gap-4 shadow-[0_0_48px_rgba(251,191,36,0.28)]"
            >
              {/* Rotating radial energy rays */}
              <div
                aria-hidden="true"
                className="daily-claim-rays pointer-events-none absolute -top-24 w-72 h-72 rounded-full opacity-35"
                style={{
                  background:
                    'conic-gradient(from 0deg, rgba(251,191,36,0.45), transparent 22%, rgba(34,211,238,0.4), transparent 48%, rgba(251,191,36,0.45), transparent 76%, rgba(34,211,238,0.35), transparent)',
                }}
              />
              {/* Crisp sheen sweep */}
              <div
                aria-hidden="true"
                className="levelup-sheen-sweep pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent"
              />

              <div className="relative z-10 text-[11px] font-black uppercase tracking-[0.22em] text-amber-300">
                DAY {claimShowcase.dayInCycle} REWARD UNLOCKED · CYCLE {claimShowcase.cycleNumber}
              </div>

              <div className="relative z-10 flex items-center justify-center">
                <div
                  aria-hidden="true"
                  className="levelup-crest-ring absolute inset-0 rounded-full border-2 border-amber-300/70"
                />
                <DailySlotThumbnail
                  slot={claimShowcase.claimedSlot}
                  equippedAvatarId={save.equippedAvatarId}
                  size="lg"
                />
              </div>

              <div className="relative z-10 flex flex-col items-center gap-1">
                <h3 className="text-xl sm:text-2xl font-black tracking-wide text-white">
                  {claimShowcase.claimedSlot.title}
                </h3>
                <p className="text-xs sm:text-sm font-bold text-cyan-200">
                  {claimShowcase.unlockedAvatarId && claimShowcase.unlockedFrameId
                    ? 'Added to your Avatar & Frame Armory'
                    : claimShowcase.unlockedAvatarId
                      ? 'New HD Avatar Image unlocked in your Armory!'
                      : claimShowcase.unlockedFrameId
                        ? claimShowcase.rewardCoins > 0
                          ? `New Avatar Frame + ${claimShowcase.rewardCoins} Bonus Coins unlocked!`
                          : 'New Avatar Frame unlocked in your Armory!'
                        : `+${claimShowcase.rewardCoins.toLocaleString()} Coins credited to your vault!`}
                </p>
              </div>

              <div className="relative z-10 flex flex-wrap items-center justify-center gap-2.5 pt-1 w-full">
                {(claimShowcase.unlockedAvatarId || claimShowcase.unlockedFrameId) && (
                  <button
                    type="button"
                    data-testid="daily-claim-equip-btn"
                    disabled={equippedUnlocked}
                    onClick={handleEquipClaimedCosmetic}
                    className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-black transition-colors cursor-pointer whitespace-nowrap ${
                      equippedUnlocked
                        ? 'bg-emerald-500/20 border border-emerald-400/55 text-emerald-200 cursor-default'
                        : 'bg-cyan-400 hover:bg-cyan-300 text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.45)]'
                    }`}
                  >
                    {equippedUnlocked ? 'Equipped on Profile ✓' : 'Equip Now'}
                  </button>
                )}
                <button
                  type="button"
                  data-testid="daily-claim-continue-btn"
                  onClick={() => setClaimShowcase(null)}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-slate-950 text-xs sm:text-sm font-black cursor-pointer shadow-[0_0_24px_rgba(251,191,36,0.42)] whitespace-nowrap"
                >
                  Collect &amp; Continue
                </button>
              </div>
            </div>
          ) : watchingAd ? (
            <RewardedAdPreview
              rewardLabel={`Day ${todaySlot.day}: ${todaySlot.title}`}
              onComplete={handleCompleteDailyAd}
              onCancel={() => setWatchingAd(false)}
            />
          ) : (
            <>
              {/* Hero Today's Auto-Generated Watch-Ad Reward Card */}
              <div className="rounded-xl border border-amber-400/45 bg-gradient-to-b from-[#131d35] to-[#0a1224] p-4 sm:p-5 flex flex-col items-center text-center gap-3">
                <DailySlotThumbnail
                  slot={todaySlot}
                  equippedAvatarId={save.equippedAvatarId}
                  size="lg"
                />
                <div>
                  <div className="text-[11px] font-black uppercase tracking-[0.16em] text-amber-300">
                    Day {todaySlot.day} of 7 · {todaySlot.subtitle}
                  </div>
                  <div className="mt-0.5 text-xl sm:text-2xl font-black text-white tabular-nums">
                    {todaySlot.title}
                  </div>
                  <p className="mt-1 text-xs text-slate-300 max-w-sm">
                    Watch a short rewarded ad to claim today&apos;s drop. Rewards automatically rotate
                    Coins, HD Avatar Images, and Avatar Frames every week.
                  </p>
                </div>

                <button
                  type="button"
                  data-testid="daily-watch-ad-claim-btn"
                  disabled={!canClaimToday || loadingNativeAd}
                  onClick={() => void handleStartDailyAd()}
                  className={`mt-1 w-full max-w-sm inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs sm:text-sm font-black transition-colors whitespace-nowrap ${
                    canClaimToday
                      ? 'bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-slate-950 cursor-pointer shadow-[0_0_24px_rgba(251,191,36,0.38)]'
                      : 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 cursor-default'
                  }`}
                >
                  {canClaimToday ? (
                    loadingNativeAd ? (
                      <span>Loading Ad...</span>
                    ) : (
                      <>
                        <Play className="w-4 h-4 fill-slate-950 shrink-0" />
                        <span className="truncate">{todayRewardCtaLabel}</span>
                      </>
                    )
                  ) : (
                    <>
                      <Check className="w-4 h-4 shrink-0" />
                      <span>Claimed Today · Return Tomorrow</span>
                    </>
                  )}
                </button>
              </div>

              {/* 7-Day Automated Rotating Calendar Grid */}
              <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5" data-testid="daily-7day-grid">
                {schedule.slots.map((slot) => {
                  const isDay7 = slot.day === 7;
                  return (
                    <div
                      key={slot.day}
                      data-testid={`daily-slot-${slot.day}`}
                      className={`relative rounded-xl p-2 border flex flex-col items-center justify-between gap-1.5 text-center transition-colors ${
                        isDay7 ? 'col-span-2 sm:col-span-1' : ''
                      } ${
                        slot.claimed
                          ? 'bg-emerald-500/12 border-emerald-400/50 text-emerald-200'
                          : slot.isToday
                            ? 'bg-amber-400/16 border-amber-300 text-amber-100 shadow-[0_0_16px_rgba(251,191,36,0.22)]'
                            : getSlotRarityRing(slot.rarity)
                      }`}
                    >
                      <span className="text-[10px] font-black uppercase tracking-wider tabular-nums">
                        D{slot.day}
                      </span>
                      <div className="relative flex items-center justify-center">
                        <DailySlotThumbnail
                          slot={slot}
                          equippedAvatarId={save.equippedAvatarId}
                          size="sm"
                        />
                        {slot.claimed && (
                          <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center border border-slate-950">
                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                          </span>
                        )}
                      </div>
                      <span className="text-[9px] font-extrabold leading-tight line-clamp-2 w-full">
                        {slot.kind === 'coins'
                          ? `+${slot.coins}`
                          : slot.kind === 'avatar'
                            ? 'Avatar'
                            : slot.kind === 'frame'
                              ? 'Frame'
                              : `Frame+${slot.coins}`}
                      </span>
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
                  <span className="flex items-center gap-2 min-w-0">
                    <Sparkles className="w-4 h-4 text-cyan-300 shrink-0" />
                    <span className="truncate">
                      Welcome Gift Pack Available (Avatar + Frame + 200 Coins)
                    </span>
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
