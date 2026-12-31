import React, { useEffect, useState } from 'react';
import { LobbyPageBackdrop } from './LobbyBackdrop';
import { CalendarDays, Check, Flame, Gift, Play, Sparkles, X } from 'lucide-react';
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
      className="flex flex-col items-center justify-center gap-4 px-5 py-8 text-center bg-[#070b13] rounded-xl border border-sky-400/35"
    >
      <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-sky-300">
        Optional Rewarded Preview
      </div>
      <div className="w-14 h-14 rounded-2xl bg-sky-500/12 border border-sky-400/35 flex items-center justify-center">
        <Play className="w-6 h-6 text-sky-300 fill-sky-300/20" />
      </div>
      <div className="max-w-xs">
        <h4 className="font-display text-base font-extrabold text-white">
          Unlocking {rewardLabel}
        </h4>
        <p className="mt-1 text-xs text-slate-400">
          Your drop will be credited automatically in{' '}
          <span className="font-bold text-amber-300 tabular-nums">{secondsLeft}s</span>.
        </p>
      </div>
      <div className="w-full max-w-xs h-1.5 rounded-full bg-white/10 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-sky-400 to-amber-300 transition-[width] duration-700"
          style={{ width: `${Math.max(12, progressPct)}%` }}
        />
      </div>
      <button
        type="button"
        data-testid="rewarded-ad-cancel-btn"
        onClick={onCancel}
        className="mt-1 px-4 py-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/12 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer transition-colors"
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
        setWatchingAd(true);
      }
    } finally {
      setLoadingNativeAd(false);
    }
  };

  return (
    <div
      data-testid="welcome-gift-modal"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#04070d]/92 p-3 pb-[max(2.75rem,env(safe-area-inset-bottom))] sm:p-5 overflow-y-auto"
    >
      <LobbyPageBackdrop />
      <div className="relative z-10 w-full max-w-lg rounded-2xl border border-white/14 bg-[#080d16]/96 shadow-[0_32px_90px_rgba(0,0,0,0.92)] text-white overflow-hidden">
        {/* Hairline metallic cockpit top highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/60 to-transparent"
        />

        <header className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-white/10 bg-[#0b1220]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500/12 border border-amber-400/30 flex items-center justify-center shrink-0">
              <Gift className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-extrabold tracking-wide text-white truncate">
                Welcome Gift Pack
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                First-time login bonus · Optional claims
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="welcome-gift-close-btn"
            aria-label="Close Welcome Gifts"
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/12 flex items-center justify-center text-slate-400 hover:text-white cursor-pointer transition-colors shrink-0"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </header>

        <div className="p-4 sm:p-6 flex flex-col gap-3.5">
          {feedback && (
            <div
              data-testid="welcome-gift-feedback"
              className="px-3.5 py-2.5 rounded-xl bg-emerald-500/12 border border-emerald-400/35 text-emerald-200 text-xs font-semibold flex items-center gap-2"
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
              <div className="relative overflow-hidden rounded-xl border border-white/12 bg-[#0c1423] p-4 flex flex-col gap-3.5">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-sky-400/70 via-sky-300/30 to-transparent"
                />
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="shrink-0 p-1.5 rounded-xl bg-[#070b13] border border-sky-400/30">
                    <PlayerAvatarSvg
                      className="w-16 h-16 sm:w-18 sm:h-18"
                      avatarId={giftAvatar.id}
                      frameId={giftFrame.id}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-sky-300">
                      Series II Avatar + Frame
                    </div>
                    <h3 className="mt-0.5 font-display text-sm sm:text-base font-extrabold text-white truncate">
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
                  className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-extrabold uppercase tracking-[0.06em] transition-colors whitespace-nowrap ${
                    save.welcomeBundleClaimed
                      ? 'bg-emerald-500/12 border border-emerald-400/35 text-emerald-300 cursor-default'
                      : 'bg-sky-400 hover:bg-sky-300 text-slate-950 cursor-pointer'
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
                      <Play className="w-3.5 h-3.5 fill-slate-950 shrink-0" />
                      <span>Watch Ad · Claim Avatar &amp; Frame</span>
                    </>
                  )}
                </button>
              </div>

              {/* Reward 2: Starter +200 Coins Bonus */}
              <div className="relative overflow-hidden rounded-xl border border-white/12 bg-[#0c1423] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-amber-400/75 via-amber-300/30 to-transparent"
                />
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-amber-500/12 border border-amber-400/30 flex items-center justify-center shrink-0">
                    <CoinSvgIcon className="w-7 h-7" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-300">
                      Starter Wallet Bonus
                    </div>
                    <h3 className="mt-0.5 font-display text-sm sm:text-base font-extrabold text-white tabular-nums">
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
                  className={`w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-extrabold uppercase tracking-[0.06em] transition-colors whitespace-nowrap ${
                    save.welcomeCoinClaimed
                      ? 'bg-emerald-500/12 border border-emerald-400/35 text-emerald-300 cursor-default'
                      : 'bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-slate-950 cursor-pointer'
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

          <div className="flex items-center justify-between gap-3 pt-1.5 border-t border-white/8">
            <span className="text-[11px] text-slate-400">
              Unclaimed welcome gifts remain available in Daily Rewards.
            </span>
            <button
              type="button"
              data-testid="welcome-continue-lobby-btn"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/14 text-xs font-bold text-white cursor-pointer transition-colors whitespace-nowrap shrink-0"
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

function getRarityLabelColor(rarity: DailyRewardSlot['rarity']): string {
  if (rarity === 'mythic') return 'text-emerald-300';
  if (rarity === 'legendary') return 'text-amber-300';
  if (rarity === 'epic') return 'text-fuchsia-300';
  if (rarity === 'rare') return 'text-sky-300';
  return 'text-slate-400';
}

function getRarityAccentBar(rarity: DailyRewardSlot['rarity']): string {
  if (rarity === 'mythic') return 'bg-emerald-400';
  if (rarity === 'legendary') return 'bg-amber-400';
  if (rarity === 'epic') return 'bg-fuchsia-400';
  if (rarity === 'rare') return 'bg-sky-400';
  return 'bg-slate-600';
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
  const dim = size === 'lg' ? 'w-18 h-18 sm:w-20 sm:h-20' : 'w-9 h-9 sm:w-10 sm:h-10';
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
        size === 'lg' ? 'w-18 h-18 sm:w-20 sm:h-20 rounded-xl' : 'w-9 h-9 rounded-lg'
      } bg-amber-500/12 border border-amber-400/35 flex items-center justify-center shrink-0`}
    >
      <CoinSvgIcon className={size === 'lg' ? 'w-10 h-10 sm:w-11 sm:h-11' : 'w-5 h-5'} />
    </div>
  );
}

/**
 * Automated 7-Day Rotating Daily Reward Modal:
 * Executive smoked-obsidian automotive cockpit styling matching the city runner UI.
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
  const claimedCount = schedule.slots.filter((s) => s.claimed).length;
  const progressRatio = Math.min(1, Math.max(0.06, claimedCount / 7));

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
      ? `Watch Ad · +${todaySlot.coins}`
      : todaySlot.kind === 'mega_bundle'
        ? `Watch Ad · Day 7 Drop`
        : `Watch Ad · Claim Drop`;

  return (
    <div
      data-testid="daily-reward-modal"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#04070d]/92 p-2.5 pb-[max(2.5rem,env(safe-area-inset-bottom))] sm:p-5 overflow-y-auto"
    >
      <LobbyPageBackdrop />
      <div className="relative z-10 w-full max-w-2xl max-h-[92dvh] flex flex-col rounded-2xl border border-white/14 bg-[#080d16]/96 shadow-[0_32px_90px_rgba(0,0,0,0.92)] text-white overflow-hidden">
        {/* Hairline metallic cockpit top highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/60 to-transparent"
        />

        {/* Executive Header Bar */}
        <header className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-white/10 bg-[#0b1220] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500/12 border border-amber-400/30 flex items-center justify-center shrink-0">
              <CalendarDays className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <h2 className="font-display text-base sm:text-lg font-extrabold tracking-wide text-white truncate">
                  Daily Rewards
                </h2>
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-300/90 border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 rounded-md shrink-0">
                  Cycle {schedule.cycleNumber}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                7-day check-in · Coins, avatars &amp; frames
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="daily-reward-close-btn"
            aria-label="Close Daily Reward"
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/12 flex items-center justify-center text-slate-400 hover:text-white cursor-pointer transition-colors shrink-0"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </header>

        {/* Compact Telemetry Strip (Streak · Wallet · 7-Day Progress) */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 sm:px-6 py-2.5 border-b border-white/8 bg-[#070b13] shrink-0">
          <div className="flex items-center gap-4 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1.5 text-slate-300 tabular-nums">
              <Flame className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-slate-400">Streak</span>
              <strong className="text-white font-bold">
                {save.dailyRewardStreak} {save.dailyRewardStreak === 1 ? 'Day' : 'Days'}
              </strong>
            </span>
            <span className="w-px h-3.5 bg-white/12" aria-hidden="true" />
            <span className="inline-flex items-center gap-1.5 text-slate-300 tabular-nums">
              <CoinSvgIcon className="w-3.5 h-3.5" />
              <span className="text-slate-400">Wallet</span>
              <strong className="text-white font-bold">{save.coins.toLocaleString()}</strong>
            </span>
          </div>
          <div className="flex items-center gap-2.5 w-full sm:w-auto sm:min-w-[140px]">
            <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-amber-300 rounded-full transition-[width] duration-500"
                style={{ width: `${Math.round(progressRatio * 100)}%` }}
              />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 tabular-nums shrink-0">
              D{todaySlot.day}/7
            </span>
          </div>
        </div>

        {/* Scrollable Content Body */}
        <div className="p-4 sm:p-6 flex flex-col gap-4 overflow-y-auto">
          {feedback && !claimShowcase && (
            <div
              data-testid="daily-reward-feedback"
              className="px-3.5 py-2.5 rounded-xl bg-emerald-500/12 border border-emerald-400/35 text-emerald-200 text-xs font-semibold flex items-center gap-2"
            >
              <Check className="w-4 h-4 shrink-0 text-emerald-300" />
              <span>{feedback}</span>
            </div>
          )}

          {claimShowcase && claimShowcase.claimedSlot ? (
            /* Refined Claim Reveal */
            <div
              data-testid="daily-reward-claim-celebration"
              className="daily-claim-pop relative overflow-hidden rounded-xl border border-amber-400/40 bg-[#0b1322] px-6 py-8 flex flex-col items-center text-center gap-4"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(ellipse 70% 55% at 50% 0%, rgba(245,158,11,0.16), transparent 72%)',
                }}
              />
              <div
                aria-hidden="true"
                className="levelup-sheen-sweep pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/15 to-transparent"
              />

              <div className="relative z-10 text-[10px] font-bold uppercase tracking-[0.22em] text-amber-300">
                Day {claimShowcase.dayInCycle} Unlocked · Cycle {claimShowcase.cycleNumber}
              </div>

              <div className="relative z-10 p-2 rounded-2xl bg-[#070b13] border border-amber-400/35 shadow-[0_12px_36px_rgba(0,0,0,0.55)]">
                <DailySlotThumbnail
                  slot={claimShowcase.claimedSlot}
                  equippedAvatarId={save.equippedAvatarId}
                  size="lg"
                />
              </div>

              <div className="relative z-10 flex flex-col items-center gap-1">
                <h3 className="font-display text-xl sm:text-2xl font-extrabold tracking-wide text-white">
                  {claimShowcase.claimedSlot.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-300">
                  {claimShowcase.unlockedAvatarId && claimShowcase.unlockedFrameId
                    ? 'Added to your Avatar & Frame Collection.'
                    : claimShowcase.unlockedAvatarId
                      ? 'New HD Avatar unlocked in your Collection.'
                      : claimShowcase.unlockedFrameId
                        ? claimShowcase.rewardCoins > 0
                          ? `New Avatar Frame + ${claimShowcase.rewardCoins.toLocaleString()} Bonus Coins added.`
                          : 'New Avatar Frame unlocked in your Collection.'
                        : `+${claimShowcase.rewardCoins.toLocaleString()} Coins credited to your wallet.`}
                </p>
              </div>

              <div className="relative z-10 flex flex-wrap items-center justify-center gap-2.5 pt-2 w-full">
                {(claimShowcase.unlockedAvatarId || claimShowcase.unlockedFrameId) && (
                  <button
                    type="button"
                    data-testid="daily-claim-equip-btn"
                    disabled={equippedUnlocked}
                    onClick={handleEquipClaimedCosmetic}
                    className={`px-5 py-2.5 rounded-lg text-xs font-extrabold uppercase tracking-[0.08em] transition-colors cursor-pointer whitespace-nowrap ${
                      equippedUnlocked
                        ? 'bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 cursor-default'
                        : 'bg-sky-400 hover:bg-sky-300 text-slate-950'
                    }`}
                  >
                    {equippedUnlocked ? 'Equipped on Profile ✓' : 'Equip Now'}
                  </button>
                )}
                <button
                  type="button"
                  data-testid="daily-claim-continue-btn"
                  onClick={() => setClaimShowcase(null)}
                  className="px-6 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold uppercase tracking-[0.08em] cursor-pointer transition-colors whitespace-nowrap"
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
              {/* Hero Today's Check-In Feature Card */}
              <div className="relative overflow-hidden rounded-xl border border-white/14 bg-[#0c1423] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'radial-gradient(ellipse 65% 90% at 10% 50%, rgba(245,158,11,0.10), transparent 68%)',
                  }}
                />
                <div className="relative z-10 flex items-center gap-4 flex-1 min-w-0">
                  <div className="shrink-0 p-1.5 rounded-2xl bg-[#070b13] border border-amber-400/35 shadow-[0_8px_24px_rgba(0,0,0,0.45)]">
                    <DailySlotThumbnail
                      slot={todaySlot}
                      equippedAvatarId={save.equippedAvatarId}
                      size="lg"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-300 whitespace-nowrap">
                        Today · Day {todaySlot.day} of 7
                      </span>
                      <span
                        className={`text-[10px] font-bold uppercase tracking-[0.12em] whitespace-nowrap ${getRarityLabelColor(todaySlot.rarity)}`}
                      >
                        {todaySlot.rarity}
                      </span>
                    </div>
                    <h3 className="mt-1 font-display text-xl sm:text-2xl font-extrabold text-white tabular-nums truncate">
                      {todaySlot.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                      {todaySlot.subtitle}. Watch a short rewarded ad to credit today&apos;s drop
                      instantly.
                    </p>
                  </div>
                </div>

                <div className="relative z-10 sm:shrink-0 sm:min-w-[205px]">
                  <button
                    type="button"
                    data-testid="daily-watch-ad-claim-btn"
                    disabled={!canClaimToday || loadingNativeAd}
                    onClick={() => void handleStartDailyAd()}
                    className={`w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-xs font-extrabold uppercase tracking-[0.06em] transition-colors whitespace-nowrap ${
                      canClaimToday
                        ? 'bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-slate-950 cursor-pointer shadow-[0_6px_20px_rgba(245,158,11,0.28)]'
                        : 'bg-emerald-500/12 border border-emerald-400/35 text-emerald-300 cursor-default'
                    }`}
                  >
                    {canClaimToday ? (
                      loadingNativeAd ? (
                        <span>Loading Ad...</span>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5 fill-slate-950 shrink-0" />
                          <span className="truncate">{todayRewardCtaLabel}</span>
                        </>
                      )
                    ) : (
                      <>
                        <Check className="w-4 h-4 shrink-0" />
                        <span>Claimed Today</span>
                      </>
                    )}
                  </button>
                  {!canClaimToday && (
                    <div className="mt-1.5 text-center text-[10px] font-medium text-slate-400">
                      Next drop unlocks tomorrow
                    </div>
                  )}
                </div>
              </div>

              {/* 7-Day Automated Rotating Calendar Grid */}
              <div>
                <div className="flex items-center justify-between mb-2 px-0.5">
                  <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                    7-Day Rotation
                  </span>
                  <span className="text-[10px] font-medium text-slate-500">
                    Auto-refreshes every cycle
                  </span>
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-7 gap-2" data-testid="daily-7day-grid">
                  {schedule.slots.map((slot) => {
                    const isDay7 = slot.day === 7;
                    return (
                      <div
                        key={slot.day}
                        data-testid={`daily-slot-${slot.day}`}
                        className={`relative overflow-hidden rounded-xl p-2.5 border flex flex-col items-center justify-between gap-2 text-center transition-colors ${
                          isDay7 ? 'col-span-2 sm:col-span-1' : ''
                        } ${
                          slot.claimed
                            ? 'bg-emerald-500/[0.07] border-emerald-400/35 text-emerald-200'
                            : slot.isToday
                              ? 'bg-[#121c2e] border-amber-400/75 text-white shadow-[0_8px_22px_rgba(0,0,0,0.45)]'
                              : 'bg-[#0b1220] border-white/10 text-slate-200'
                        }`}
                      >
                        <div className="w-full flex items-center justify-between gap-1">
                          <span
                            className={`text-[10px] font-extrabold uppercase tracking-wider tabular-nums ${
                              slot.isToday
                                ? 'text-amber-300'
                                : slot.claimed
                                  ? 'text-emerald-300'
                                  : 'text-slate-400'
                            }`}
                          >
                            D{slot.day}
                          </span>
                          {slot.claimed && (
                            <span className="w-4 h-4 rounded-full bg-emerald-400 text-slate-950 flex items-center justify-center">
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            </span>
                          )}
                        </div>
                        <DailySlotThumbnail
                          slot={slot}
                          equippedAvatarId={save.equippedAvatarId}
                          size="sm"
                        />
                        <span className="text-[10px] font-bold leading-tight line-clamp-2 w-full tabular-nums">
                          {slot.kind === 'coins'
                            ? `+${slot.coins}`
                            : slot.kind === 'avatar'
                              ? 'Avatar'
                              : slot.kind === 'frame'
                                ? 'Frame'
                                : `Drop+${slot.coins}`}
                        </span>
                        {/* Crisp 2px Rarity Floor Accent Bar */}
                        <div
                          aria-hidden="true"
                          className={`pointer-events-none absolute inset-x-0 bottom-0 h-[2px] ${
                            slot.claimed ? 'bg-emerald-400/70' : getRarityAccentBar(slot.rarity)
                          }`}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Quick Link to Unclaimed First-Time Welcome Gifts */}
              {hasUnclaimedWelcome && onOpenWelcomeGifts && (
                <button
                  type="button"
                  data-testid="daily-open-welcome-gifts-btn"
                  onClick={onOpenWelcomeGifts}
                  className="w-full px-4 py-3 rounded-xl bg-sky-500/[0.08] hover:bg-sky-500/[0.14] border border-sky-400/30 text-sky-200 text-xs font-bold flex items-center justify-between gap-2 cursor-pointer transition-colors"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Sparkles className="w-4 h-4 text-sky-300 shrink-0" />
                    <span className="truncate">
                      Welcome Gift Pack Available · Avatar + Frame + 200 Coins
                    </span>
                  </span>
                  <span className="text-white text-[11px] font-extrabold uppercase tracking-wider shrink-0">
                    Open →
                  </span>
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
