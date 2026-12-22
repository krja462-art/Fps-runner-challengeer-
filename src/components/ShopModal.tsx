import React, { useMemo, useState } from 'react';
import {
  Check,
  Film,
  Frame,
  Gauge,
  Lock,
  Trophy,
  UserCircle2,
  X,
  Zap,
} from 'lucide-react';
import { showCrazyGamesRewardedAd } from '../game/crazyGamesService';
import {
  AVATAR_FRAMES,
  AVATAR_ITEMS,
  getAvatarFrameConfig,
  getAvatarItemConfig,
} from '../game/avatarCatalog';
import {
  AD_REWARD_COINS,
  computeDailyMissions,
  computeRunnerAchievements,
  getHoverboardDuration,
  getHoverboardSpeedBoostPct,
  getMagnetDuration,
  getMultiplierDuration,
  getStartingHoverboardCharges,
  getUpgradeCost,
  MAX_UPGRADE_LEVEL,
  type AchievementRarity,
  type UpgradeKind,
} from '../game/economy';
import { SHOP_RARITY_META, type ShopSkinRarity } from '../game/shopCatalog';
import type { PersistentSaveData } from '../game/types';
import { AvatarFrameSvg } from './AvatarFrameArt';
import {
  CoinSvgIcon,
  HoverboardSvgIcon,
  MagnetSvgIcon,
  MultiplierSvgIcon,
  PlayerAvatarSvg,
} from './GameIcons';

interface ShopModalProps {
  save: PersistentSaveData;
  googlePhotoUrl?: string;
  onUpgrade: (kind: UpgradeKind) => void;
  onBuyOrEquipAvatar: (avatarId: string) => { success: boolean; purchased: boolean };
  onUnequipAvatar?: () => { usedGooglePhoto: boolean };
  onBuyOrEquipAvatarFrame: (frameId: string) => { success: boolean; purchased: boolean };
  onClaimDailyMission: (missionId: string) => { claimed: boolean; rewardCoins: number };
  onClaimAchievement: (achievementId: string) => { claimed: boolean; rewardCoins: number };
  onWatchAdCoins?: () => void;
  onClose: () => void;
}

type ShopTab = 'avatars' | 'frames' | 'boosters' | 'missions';
type CatalogSeriesFilter = 'all' | 'series1' | 'series2' | 'series3' | 'series4';
type AchievementFilterTab = 'all' | 'claimable' | 'unlocked' | 'locked';

const RARITY_TEXT_COLORS: Record<ShopSkinRarity, string> = {
  standard: 'text-slate-400',
  rare: 'text-cyan-300',
  epic: 'text-fuchsia-300',
  legendary: 'text-amber-300',
  mythic: 'text-emerald-300',
};

const ACHIEVEMENT_RARITY_STYLES: Record<AchievementRarity, string> = {
  bronze: 'text-orange-300',
  silver: 'text-slate-300',
  gold: 'text-amber-300',
  platinum: 'text-cyan-300',
  mythic: 'text-emerald-300',
};

export function ShopModal({
  save,
  googlePhotoUrl = '',
  onUpgrade,
  onBuyOrEquipAvatar,
  onUnequipAvatar,
  onBuyOrEquipAvatarFrame,
  onClaimDailyMission,
  onClaimAchievement,
  onWatchAdCoins,
  onClose,
}: ShopModalProps) {
  const [activeTab, setActiveTab] = useState<ShopTab>('avatars');
  const [seriesFilter, setSeriesFilter] = useState<CatalogSeriesFilter>('all');
  const [achievementFilter, setAchievementFilter] = useState<AchievementFilterTab>('all');
  const [previewAvatarId, setPreviewAvatarId] = useState<string>(save.equippedAvatarId);
  const [previewFrameId, setPreviewFrameId] = useState<string>(save.equippedAvatarFrameId);
  const [purchaseToast, setPurchaseToast] = useState<string | null>(null);
  const [adBusy, setAdBusy] = useState(false);

  const triggerToast = (msg: string) => {
    setPurchaseToast(msg);
    window.setTimeout(() => {
      setPurchaseToast((cur) => (cur === msg ? null : cur));
    }, 2000);
  };

  const handleShopRewardedAd = async () => {
    if (!onWatchAdCoins || adBusy) return;
    setAdBusy(true);
    try {
      const outcome = await showCrazyGamesRewardedAd();
      if (outcome.status === 'rewarded') {
        onWatchAdCoins();
        triggerToast(`+${AD_REWARD_COINS} Free Coins Added!`);
      } else if (outcome.status === 'unavailable') {
        triggerToast('Rewarded ads load inside CrazyGames.');
      } else if (outcome.errorCode === 'adblock') {
        triggerToast('Disable ad blocker to claim +100 Coins.');
      } else {
        triggerToast('Ad unavailable right now — try again shortly.');
      }
    } finally {
      setAdBusy(false);
    }
  };

  const activeAvatar = useMemo(() => getAvatarItemConfig(previewAvatarId), [previewAvatarId]);
  const activeFrame = useMemo(() => getAvatarFrameConfig(previewFrameId), [previewFrameId]);

  const unlockedAvatarsSet = useMemo(() => new Set(save.unlockedAvatars), [save.unlockedAvatars]);
  const unlockedFramesSet = useMemo(
    () => new Set(save.unlockedAvatarFrames),
    [save.unlockedAvatarFrames],
  );

  const hasGooglePhoto = Boolean(googlePhotoUrl);
  const isUsingGoogleAvatar = save.avatarSource === 'google' && hasGooglePhoto;

  const isAvatarOwned = unlockedAvatarsSet.has(activeAvatar.id) || activeAvatar.cost === 0;
  const isAvatarEquipped = !isUsingGoogleAvatar && save.equippedAvatarId === activeAvatar.id;
  const canAffordAvatar = save.coins >= activeAvatar.cost;

  const isFrameOwned = unlockedFramesSet.has(activeFrame.id) || activeFrame.cost === 0;
  const isFrameEquipped = save.equippedAvatarFrameId === activeFrame.id;
  const canAffordFrame = save.coins >= activeFrame.cost;

  const canUnequipActiveAvatar =
    activeTab === 'avatars' &&
    isAvatarEquipped &&
    Boolean(onUnequipAvatar) &&
    (hasGooglePhoto || activeAvatar.cost > 0);

  const handleAvatarPrimaryAction = () => {
    if (isAvatarEquipped) return;
    const res = onBuyOrEquipAvatar(activeAvatar.id);
    if (res.success) {
      triggerToast(
        res.purchased
          ? `Unlocked & Equipped ${activeAvatar.name}`
          : `Equipped ${activeAvatar.name}`,
      );
    }
  };

  const handleUnequipAvatarAction = () => {
    if (!onUnequipAvatar) return;
    const res = onUnequipAvatar();
    triggerToast(
      res.usedGooglePhoto
        ? 'Unequipped · Showing Google Avatar'
        : 'Unequipped · Reverted to Starter Avatar',
    );
  };

  const handleFramePrimaryAction = () => {
    if (isFrameEquipped) return;
    const res = onBuyOrEquipAvatarFrame(activeFrame.id);
    if (res.success) {
      triggerToast(
        res.purchased
          ? `Unlocked & Equipped ${activeFrame.name}`
          : `Equipped ${activeFrame.name}`,
      );
    }
  };

  const dailyMissions = useMemo(() => computeDailyMissions(save), [save]);
  const achievements = useMemo(() => {
    const list = computeRunnerAchievements(save);
    return [...list].sort((a, b) => {
      const aReady = a.unlocked && !a.claimed ? 2 : !a.unlocked ? 1 : 0;
      const bReady = b.unlocked && !b.claimed ? 2 : !b.unlocked ? 1 : 0;
      if (bReady !== aReady) return bReady - aReady;
      return b.current / Math.max(1, b.target) - a.current / Math.max(1, a.target);
    });
  }, [save]);

  const achievementCounts = useMemo(() => {
    let claimable = 0;
    let unlocked = 0;
    let locked = 0;
    for (const a of achievements) {
      if (a.unlocked) {
        unlocked += 1;
        if (!a.claimed) claimable += 1;
      } else {
        locked += 1;
      }
    }
    return { all: achievements.length, claimable, unlocked, locked };
  }, [achievements]);

  const filteredAchievements = useMemo(() => {
    if (achievementFilter === 'claimable') {
      return achievements.filter((a) => a.unlocked && !a.claimed);
    }
    if (achievementFilter === 'unlocked') {
      return achievements.filter((a) => a.unlocked);
    }
    if (achievementFilter === 'locked') {
      return achievements.filter((a) => !a.unlocked);
    }
    return achievements;
  }, [achievementFilter, achievements]);

  const claimableRewardsCount = useMemo(
    () =>
      dailyMissions.filter((m) => m.completed && !m.claimed).length + achievementCounts.claimable,
    [dailyMissions, achievementCounts.claimable],
  );

  const handleClaimMissionClick = (missionId: string, title: string) => {
    const res = onClaimDailyMission(missionId);
    if (res.claimed) {
      triggerToast(`Claimed +${res.rewardCoins.toLocaleString()} Coins · ${title}`);
    }
  };

  const handleClaimAchievementClick = (achievementId: string, title: string) => {
    const res = onClaimAchievement(achievementId);
    if (res.claimed) {
      triggerToast(`Claimed +${res.rewardCoins.toLocaleString()} Coins · ${title}`);
    }
  };

  const upgrades = [
    {
      kind: 'magnet' as const,
      title: 'Coin Magnet',
      desc: 'Pulls nearby coins across all 3 lanes automatically.',
      level: save.magnetLevel,
      stat: `${getMagnetDuration(save.magnetLevel).toFixed(1)}s duration`,
      icon: <MagnetSvgIcon className="w-7 h-7 shrink-0" />,
    },
    {
      kind: 'multiplier' as const,
      title: '2X Score Booster',
      desc: 'Doubles score & coin gains while active during runs.',
      level: save.multiplierLevel,
      stat: `${getMultiplierDuration(save.multiplierLevel).toFixed(1)}s duration`,
      icon: <MultiplierSvgIcon className="w-7 h-7 shrink-0" />,
    },
    {
      kind: 'hoverboard' as const,
      title: 'Shield Hoverboard',
      desc: 'Absorbs 1 fatal crash & extends hoverboard duration.',
      level: save.hoverboardLevel,
      stat: `${getHoverboardDuration(save.hoverboardLevel)}s · ${getStartingHoverboardCharges(save.hoverboardLevel)} start`,
      icon: <HoverboardSvgIcon className="w-7 h-7 shrink-0" />,
    },
    {
      kind: 'boardSpeed' as const,
      title: 'Board Turbo Speed',
      desc: 'Surges run speed immediately while riding the Hoverboard.',
      level: save.boardSpeedLevel ?? 1,
      stat: `+${getHoverboardSpeedBoostPct(save.boardSpeedLevel ?? 1)}% board speed`,
      icon: <Gauge className="w-7 h-7 shrink-0 text-cyan-300" />,
    },
  ];

  const filteredAvatars = useMemo(() => {
    if (seriesFilter === 'series1') return AVATAR_ITEMS.slice(0, 20);
    if (seriesFilter === 'series2') return AVATAR_ITEMS.slice(20, 40);
    if (seriesFilter === 'series3') return AVATAR_ITEMS.slice(40, 50);
    if (seriesFilter === 'series4') return AVATAR_ITEMS.slice(50);
    return AVATAR_ITEMS;
  }, [seriesFilter]);

  const filteredFrames = useMemo(() => {
    if (seriesFilter === 'series1') return AVATAR_FRAMES.slice(0, 20);
    if (seriesFilter === 'series2') return AVATAR_FRAMES.slice(20, 40);
    if (seriesFilter === 'series3') return AVATAR_FRAMES.slice(40, 50);
    if (seriesFilter === 'series4') return AVATAR_FRAMES.slice(50);
    return AVATAR_FRAMES;
  }, [seriesFilter]);

  const showcaseItem = activeTab === 'avatars' ? activeAvatar : activeFrame;
  const showcaseOwned = activeTab === 'avatars' ? isAvatarOwned : isFrameOwned;
  const showcaseEquipped = activeTab === 'avatars' ? isAvatarEquipped : isFrameEquipped;
  const showcaseAffordable = activeTab === 'avatars' ? canAffordAvatar : canAffordFrame;
  const showcaseOwnedCount =
    activeTab === 'avatars' ? save.unlockedAvatars.length : save.unlockedAvatarFrames.length;
  const showcaseTotalCount =
    activeTab === 'avatars' ? AVATAR_ITEMS.length : AVATAR_FRAMES.length;
  const showcaseAction =
    activeTab === 'avatars' ? handleAvatarPrimaryAction : handleFramePrimaryAction;
  const showcaseCategoryLabel = activeTab === 'avatars' ? 'Runner Avatar' : 'Avatar Frame';

  return (
    <div
      data-testid="shop-modal"
      className="fixed inset-0 z-[55] w-screen h-[100dvh] bg-[#08101f] text-white flex flex-col overflow-hidden"
    >
      <div className="relative w-full max-w-5xl mx-auto h-full flex flex-col bg-[#08101f] text-white overflow-hidden">
        {/* Clean Top Header */}
        <header className="flex items-center justify-between gap-3 px-4 sm:px-5 pt-[max(0.85rem,env(safe-area-inset-top))] pb-3.5 border-b border-slate-800/90 bg-[#0a1426] shrink-0">
          <div className="min-w-0">
            <h2 className="text-base sm:text-xl font-black tracking-wide text-white truncate">
              RGM Armory Shop
            </h2>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {onWatchAdCoins && (
              <button
                type="button"
                data-testid="shop-watch-ad-coins-btn"
                disabled={adBusy}
                onClick={() => void handleShopRewardedAd()}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 disabled:opacity-60 border border-amber-300/65 text-amber-200 text-xs font-black uppercase tracking-wider cursor-pointer transition-colors"
              >
                <Film className="w-3.5 h-3.5 shrink-0" />
                <span>{adBusy ? 'Loading...' : `+${AD_REWARD_COINS} Ad`}</span>
              </button>
            )}
            <div
              data-testid="shop-coin-balance"
              className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-lg bg-slate-900 border border-amber-400/40"
            >
              <CoinSvgIcon className="w-4 h-4 shrink-0" />
              <span className="text-xs sm:text-sm font-black text-amber-300 tabular-nums">
                {save.coins.toLocaleString()}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Shop"
              data-testid="shop-close-btn"
              className="w-9 h-9 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Clean Single-Line 4-Tab Navigation (Avatars, Frames, Boosters, Missions) */}
        <div className="px-4 sm:px-5 py-2.5 border-b border-slate-800/80 bg-[#091223] shrink-0">
          <div
            role="tablist"
            aria-label="Shop categories"
            className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-950/90 border border-slate-800"
          >
            {(
              [
                {
                  id: 'avatars' as ShopTab,
                  label: 'Avatars',
                  count: String(AVATAR_ITEMS.length),
                  highlightCount: false,
                  icon: <UserCircle2 className="w-4 h-4 shrink-0" />,
                },
                {
                  id: 'frames' as ShopTab,
                  label: 'Frames',
                  count: String(AVATAR_FRAMES.length),
                  highlightCount: false,
                  icon: <Frame className="w-4 h-4 shrink-0" />,
                },
                {
                  id: 'boosters' as ShopTab,
                  label: 'Boosters',
                  count: '4',
                  highlightCount: false,
                  icon: <Zap className="w-4 h-4 shrink-0" />,
                },
                {
                  id: 'missions' as ShopTab,
                  label: 'Missions',
                  count: claimableRewardsCount > 0 ? `${claimableRewardsCount}` : String(dailyMissions.length),
                  highlightCount: claimableRewardsCount > 0,
                  icon: <Trophy className="w-4 h-4 shrink-0" />,
                },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`shop-tab-${tab.id}`}
                  onClick={() => {
                    setActiveTab(tab.id);
                    if (tab.id === 'avatars' && seriesFilter === 'series4') {
                      setSeriesFilter('all');
                    }
                  }}
                  className={`flex items-center justify-center gap-1 sm:gap-1.5 py-2 px-1.5 sm:px-2 rounded-lg text-[11px] sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-cyan-500/20 text-white border border-cyan-400/60'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                  {tab.highlightCount ? (
                    <span className="px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[10px] font-black leading-none tabular-nums">
                      {tab.count}
                    </span>
                  ) : (
                    <span className="hidden md:inline text-xs font-semibold text-slate-400 tabular-nums">
                      ({tab.count})
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Purchase Toast Bar */}
        {purchaseToast && (
          <div
            data-testid="shop-purchase-toast"
            className="px-5 py-2 bg-emerald-500/15 border-b border-emerald-500/35 text-emerald-300 text-xs font-bold flex items-center justify-center gap-2 shrink-0"
          >
            <Check className="w-4 h-4 shrink-0" />
            <span>{purchaseToast}</span>
          </div>
        )}

        {/* Main Content Area: Pinned Spotlight + Scrollable Grid for Avatars & Frames */}
        {activeTab === 'avatars' || activeTab === 'frames' ? (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {/* Crisp Pinned Spotlight Stage: Live Combined Avatar + Frame Preview */}
            <div className="shrink-0 px-5 py-3.5 sm:py-4 border-b border-slate-800/90 bg-[#091223] flex flex-row items-center gap-4 sm:gap-5">
              <div className="relative flex items-center justify-center p-2.5 sm:p-3.5 rounded-2xl bg-slate-950/90 border border-slate-800 shrink-0">
                <PlayerAvatarSvg
                  className="w-20 h-20 sm:w-28 sm:h-28"
                  avatarId={activeAvatar.id}
                  frameId={activeFrame.id}
                  photoUrl={
                    isUsingGoogleAvatar &&
                    (activeTab === 'frames' || previewAvatarId === save.equippedAvatarId)
                      ? googlePhotoUrl
                      : ''
                  }
                />
                {isUsingGoogleAvatar && (
                  <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-md bg-cyan-500 text-slate-950 text-[9px] font-black uppercase tracking-wider whitespace-nowrap shadow">
                    Google Photo
                  </span>
                )}
              </div>

              <div className="flex-1 min-w-0 text-left flex flex-col items-start gap-1.5 sm:gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <span className={RARITY_TEXT_COLORS[showcaseItem.rarity]}>
                    {SHOP_RARITY_META[showcaseItem.rarity].label}
                  </span>
                  <span className="text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-slate-400">{showcaseCategoryLabel}</span>
                  <span className="text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-slate-300 tabular-nums">
                    {showcaseOwnedCount}/{showcaseTotalCount} Owned
                  </span>
                </div>

                <h3
                  data-testid="shop-preview-title"
                  className="text-xl sm:text-2xl font-black tracking-tight text-white leading-tight truncate max-w-full"
                >
                  {showcaseItem.name}
                </h3>
                <p className="text-xs sm:text-sm text-slate-400 truncate max-w-full">
                  {showcaseItem.tagline}
                </p>

                <div className="mt-1 flex items-center gap-3 flex-wrap justify-start">
                  <button
                    type="button"
                    data-testid="shop-primary-cta"
                    disabled={showcaseEquipped || (!showcaseOwned && !showcaseAffordable)}
                    onClick={showcaseAction}
                    className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-extrabold transition-colors whitespace-nowrap ${
                      showcaseEquipped
                        ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 cursor-default'
                        : showcaseOwned
                          ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 cursor-pointer'
                          : showcaseAffordable
                            ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                            : 'bg-slate-800 border border-slate-700 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {showcaseEquipped ? (
                      <>
                        <Check className="w-4 h-4 shrink-0" />
                        <span>Equipped</span>
                      </>
                    ) : showcaseOwned ? (
                      <span>
                        Equip {activeTab === 'avatars' ? 'Avatar' : 'Frame'}
                      </span>
                    ) : showcaseAffordable ? (
                      <>
                        <CoinSvgIcon className="w-4 h-4 shrink-0" />
                        <span className="tabular-nums">
                          Buy · {showcaseItem.cost.toLocaleString()} Coins
                        </span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-4 h-4 shrink-0" />
                        <span className="tabular-nums">
                          Need {(showcaseItem.cost - save.coins).toLocaleString()} More Coins
                        </span>
                      </>
                    )}
                  </button>

                  {activeTab === 'avatars' && isAvatarEquipped && (
                    <button
                      type="button"
                      data-testid="shop-unequip-avatar-btn"
                      disabled={!canUnequipActiveAvatar}
                      onClick={handleUnequipAvatarAction}
                      className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-extrabold border transition-colors whitespace-nowrap ${
                        canUnequipActiveAvatar
                          ? 'bg-rose-500/15 hover:bg-rose-500/25 border-rose-400/60 text-rose-200 cursor-pointer'
                          : 'bg-slate-900 border-slate-700 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <span>{hasGooglePhoto ? 'Unequip (Google)' : 'Unequip'}</span>
                    </button>
                  )}

                  {activeTab === 'avatars' && isUsingGoogleAvatar && (
                    <span
                      data-testid="shop-google-avatar-active"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/15 border border-cyan-400/45 text-[11px] font-bold text-cyan-200"
                    >
                      <Check className="w-3.5 h-3.5 text-cyan-300" />
                      <span>Google Avatar Live</span>
                    </span>
                  )}

                  <span className="hidden sm:inline text-xs text-slate-400">
                    {activeTab === 'avatars'
                      ? `Previewed with ${activeFrame.name} frame`
                      : `Previewed on ${isUsingGoogleAvatar ? 'Google Avatar' : activeAvatar.name}`}
                  </span>
                </div>
              </div>
            </div>

            {/* Series Filter Bar (All / Series I / Series II) — responsive zero-clip layout on APK */}
            <div className="shrink-0 px-3.5 sm:px-5 py-2 border-b border-slate-800/70 bg-[#081020] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Collection Filter
              </span>
              <div className="flex flex-wrap sm:inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-950 border border-slate-800 w-full sm:w-auto">
                {(
                  [
                    { id: 'all' as const, label: `All (${showcaseTotalCount})` },
                    { id: 'series1' as const, label: 'Series I' },
                    { id: 'series2' as const, label: 'Series II' },
                    { id: 'series3' as const, label: 'Series III' },
                    ...(showcaseTotalCount > 50
                      ? [
                          {
                            id: 'series4' as const,
                            label: `Series IV+ (${showcaseTotalCount - 50})`,
                          },
                        ]
                      : []),
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`shop-series-${opt.id}`}
                    onClick={() => setSeriesFilter(opt.id)}
                    className={`px-1.5 sm:px-2.5 py-1.5 sm:py-1 rounded-md text-[10px] sm:text-[11px] font-bold text-center whitespace-nowrap transition-colors cursor-pointer ${
                      seriesFilter === opt.id
                        ? 'bg-cyan-500/25 text-white border border-cyan-400/50'
                        : 'text-slate-400 hover:text-slate-200 border border-transparent'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 40-Item Scrollable Grid: Clean, Uncluttered Cards */}
            <div className="flex-1 min-h-0 overflow-y-auto px-3.5 sm:px-5 pt-4 pb-[max(2.5rem,env(safe-area-inset-bottom))]">
              {activeTab === 'avatars' ? (
                <div
                  data-testid="shop-avatars-grid"
                  className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3"
                >
                  {filteredAvatars.map((item) => {
                    const isOwned = unlockedAvatarsSet.has(item.id) || item.cost === 0;
                    const isEquipped = !isUsingGoogleAvatar && save.equippedAvatarId === item.id;
                    const isSelected = previewAvatarId === item.id;
                    const canAfford = save.coins >= item.cost;

                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-testid={`shop-avatar-card-${item.id}`}
                        onClick={() => setPreviewAvatarId(item.id)}
                        className={`group flex flex-col rounded-xl p-2 border text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-slate-900 border-amber-400 shadow-[0_0_0_1px_rgba(251,191,36,0.45)]'
                            : isEquipped
                              ? 'bg-slate-900/90 border-emerald-400/50 hover:border-emerald-300'
                              : 'bg-slate-950/75 border-slate-800 hover:border-slate-600'
                        }`}
                      >
                        <div className="relative w-full aspect-square rounded-lg overflow-hidden bg-slate-900">
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
                          />
                          {isEquipped ? (
                            <span
                              title="Equipped"
                              className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-emerald-400 text-slate-950 flex items-center justify-center shadow"
                            >
                              <Check className="w-3 h-3 stroke-[3]" />
                            </span>
                          ) : !isOwned ? (
                            <span
                              title="Locked"
                              className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-slate-950/85 border border-slate-700 text-slate-300 flex items-center justify-center"
                            >
                              <Lock className="w-2.5 h-2.5" />
                            </span>
                          ) : null}
                        </div>

                        <div className="mt-2 min-w-0">
                          <div className="text-xs font-bold text-white truncate">{item.name}</div>
                          <div className="mt-0.5 flex items-center justify-between gap-1 text-[11px] font-semibold">
                            <span className={RARITY_TEXT_COLORS[item.rarity]}>
                              {SHOP_RARITY_META[item.rarity].shortLabel}
                            </span>
                            {isEquipped ? (
                              <span className="text-emerald-400">Equipped</span>
                            ) : isOwned ? (
                              <span className="text-cyan-300">Owned</span>
                            ) : (
                              <span
                                className={`inline-flex items-center gap-1 tabular-nums ${
                                  canAfford ? 'text-amber-300' : 'text-slate-400'
                                }`}
                              >
                                <CoinSvgIcon className="w-3 h-3 shrink-0" />
                                {item.cost.toLocaleString()}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div
                  data-testid="shop-frames-grid"
                  className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3"
                >
                  {filteredFrames.map((frame) => {
                    const isOwned = unlockedFramesSet.has(frame.id) || frame.cost === 0;
                    const isEquipped = save.equippedAvatarFrameId === frame.id;
                    const isSelected = previewFrameId === frame.id;
                    const canAfford = save.coins >= frame.cost;

                    return (
                      <button
                        key={frame.id}
                        type="button"
                        data-testid={`shop-frame-card-${frame.id}`}
                        onClick={() => setPreviewFrameId(frame.id)}
                        className={`group flex flex-col rounded-xl p-2 border text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-slate-900 border-amber-400 shadow-[0_0_0_1px_rgba(251,191,36,0.45)]'
                            : isEquipped
                              ? 'bg-slate-900/90 border-emerald-400/50 hover:border-emerald-300'
                              : 'bg-slate-950/75 border-slate-800 hover:border-slate-600'
                        }`}
                      >
                        <div className="relative w-full aspect-square rounded-lg bg-[#060c18] flex items-center justify-center p-2">
                          <div className="relative w-full h-full">
                            <div className="absolute inset-[13%] rounded-lg overflow-hidden bg-slate-900">
                              <img
                                src={activeAvatar.imageUrl}
                                alt=""
                                loading="lazy"
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover object-top opacity-90"
                              />
                            </div>
                            <AvatarFrameSvg
                              frame={frame}
                              className="absolute inset-0 w-full h-full z-10"
                            />
                          </div>
                          {isEquipped ? (
                            <span
                              title="Equipped"
                              className="absolute top-1.5 right-1.5 z-20 w-5 h-5 rounded-full bg-emerald-400 text-slate-950 flex items-center justify-center shadow"
                            >
                              <Check className="w-3 h-3 stroke-[3]" />
                            </span>
                          ) : !isOwned ? (
                            <span
                              title="Locked"
                              className="absolute top-1.5 right-1.5 z-20 w-5 h-5 rounded-full bg-slate-950/85 border border-slate-700 text-slate-300 flex items-center justify-center"
                            >
                              <Lock className="w-2.5 h-2.5" />
                            </span>
                          ) : null}
                        </div>

                        <div className="mt-2 min-w-0">
                          <div className="text-xs font-bold text-white truncate">{frame.name}</div>
                          <div className="mt-0.5 flex items-center justify-between gap-1 text-[11px] font-semibold">
                            <span className={RARITY_TEXT_COLORS[frame.rarity]}>
                              {SHOP_RARITY_META[frame.rarity].shortLabel}
                            </span>
                            {isEquipped ? (
                              <span className="text-emerald-400">Equipped</span>
                            ) : isOwned ? (
                              <span className="text-cyan-300">Owned</span>
                            ) : (
                              <span
                                className={`inline-flex items-center gap-1 tabular-nums ${
                                  canAfford ? 'text-amber-300' : 'text-slate-400'
                                }`}
                              >
                                <CoinSvgIcon className="w-3 h-3 shrink-0" />
                                {frame.cost.toLocaleString()}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : activeTab === 'boosters' ? (
          /* Clean Boosters Tab */
          <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 pb-[max(2.5rem,env(safe-area-inset-bottom))]">
            <div className="flex flex-col gap-3">
              {upgrades.map((u) => {
                const isMax = u.level >= MAX_UPGRADE_LEVEL;
                const cost = getUpgradeCost(u.kind, u.level);
                const canAfford = save.coins >= cost;
                return (
                  <div
                    key={u.kind}
                    className="rounded-xl border border-slate-800 bg-slate-950/75 p-4 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-12 h-12 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0">
                        {u.icon}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-sm font-black text-white">
                          <span>{u.title}</span>
                          <span className="text-xs font-semibold text-cyan-300 tabular-nums">
                            Lv.{u.level}/{MAX_UPGRADE_LEVEL}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-400">{u.desc}</p>
                        <div className="mt-2 flex items-center gap-3">
                          <div className="flex gap-1">
                            {Array.from({ length: MAX_UPGRADE_LEVEL }).map((_, i) => (
                              <span
                                key={i}
                                className={`h-1.5 w-6 rounded-full ${
                                  i < u.level ? 'bg-cyan-400' : 'bg-slate-800'
                                }`}
                              />
                            ))}
                          </div>
                          <span className="text-[11px] font-semibold text-slate-300 tabular-nums">
                            {u.stat}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      data-testid={`shop-upgrade-${u.kind}`}
                      disabled={isMax || !canAfford}
                      onClick={() => onUpgrade(u.kind)}
                      className={`shrink-0 px-4 py-2 rounded-xl text-xs font-extrabold transition-colors whitespace-nowrap ${
                        isMax
                          ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 cursor-default'
                          : canAfford
                            ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                            : 'bg-slate-800 border border-slate-700 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      {isMax ? (
                        'Max Level'
                      ) : (
                        <span className="inline-flex items-center gap-1.5 tabular-nums">
                          <CoinSvgIcon className="w-3.5 h-3.5" />
                          <span>{cost.toLocaleString()}</span>
                        </span>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* Daily Missions & Claimable Achievements Tab */
          <div
            data-testid="shop-missions-panel"
            className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-5 py-4 pb-[max(2.5rem,env(safe-area-inset-bottom))] flex flex-col gap-5"
          >
            {/* Career Stats Telemetry Strip */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-slate-800 bg-slate-950/85 px-3 py-2.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Total Distance
                </div>
                <div className="mt-0.5 text-base sm:text-lg font-black text-cyan-300 tabular-nums">
                  {Math.round(save.totalDistance || 0).toLocaleString()} m
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/85 px-3 py-2.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Coins Collected
                </div>
                <div className="mt-0.5 text-base sm:text-lg font-black text-amber-300 tabular-nums">
                  {Math.floor(save.totalCoinsCollected ?? 0).toLocaleString()}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/85 px-3 py-2.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Obstacles Jumped
                </div>
                <div className="mt-0.5 text-base sm:text-lg font-black text-emerald-300 tabular-nums">
                  {Math.floor(save.totalObstaclesJumped ?? 0).toLocaleString()}
                </div>
              </div>
            </div>

            {/* Daily Missions Section */}
            <section className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black uppercase tracking-widest text-cyan-300">
                  Daily Missions
                </h3>
                <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                  Resets Daily · {dailyMissions.filter((m) => m.claimed).length}/{dailyMissions.length} Claimed
                </span>
              </div>

              <div className="flex flex-col gap-2.5">
                {dailyMissions.map((m) => {
                  const pct = Math.min(100, Math.round((m.current / Math.max(1, m.target)) * 100));
                  const canClaim = m.completed && !m.claimed;
                  return (
                    <div
                      key={m.id}
                      data-testid={`daily-mission-${m.id}`}
                      className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 ${
                        canClaim
                          ? 'border-amber-400/60 bg-slate-900/95'
                          : 'border-slate-800 bg-slate-950/75'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-black text-white truncate">{m.title}</span>
                          <span className="text-[11px] font-bold text-slate-400 tabular-nums shrink-0">
                            {m.current.toLocaleString()}/{m.target.toLocaleString()} {m.unit}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-400 truncate">{m.subtitle}</p>
                        <div className="mt-2 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              m.claimed
                                ? 'bg-emerald-400'
                                : canClaim
                                  ? 'bg-amber-400'
                                  : 'bg-cyan-400'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        data-testid={`claim-mission-${m.id}`}
                        disabled={!canClaim}
                        onClick={() => handleClaimMissionClick(m.id, m.title)}
                        className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition-colors ${
                          m.claimed
                            ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 cursor-default'
                            : canClaim
                              ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                              : 'bg-slate-900 border border-slate-700 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        {m.claimed ? (
                          <span className="inline-flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" />
                            <span>Claimed</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <CoinSvgIcon className="w-3.5 h-3.5" />
                            <span>+{m.rewardCoins.toLocaleString()}</span>
                          </span>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Achievements Section */}
            <section className="flex flex-col gap-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-black uppercase tracking-widest text-amber-300">
                    Career Achievements
                  </h3>
                  <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                    {achievementCounts.unlocked}/{achievementCounts.all} Unlocked
                  </span>
                </div>

                {/* Filter Tabs: All / Claimable / Unlocked / Locked */}
                <div
                  role="tablist"
                  aria-label="Filter career achievements"
                  data-testid="shop-achievement-filters"
                  className="grid grid-cols-4 sm:inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-950 border border-slate-800 w-full sm:w-auto"
                >
                  {(
                    [
                      { id: 'all' as const, label: 'All', count: achievementCounts.all },
                      {
                        id: 'claimable' as const,
                        label: 'Claimable',
                        count: achievementCounts.claimable,
                      },
                      {
                        id: 'unlocked' as const,
                        label: 'Unlocked',
                        count: achievementCounts.unlocked,
                      },
                      { id: 'locked' as const, label: 'Locked', count: achievementCounts.locked },
                    ] as const
                  ).map((f) => {
                    const isActive = achievementFilter === f.id;
                    const highlightClaim = f.id === 'claimable' && f.count > 0;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        data-testid={`shop-ach-filter-${f.id}`}
                        onClick={() => setAchievementFilter(f.id)}
                        className={`px-1.5 sm:px-2.5 py-1.5 sm:py-1 rounded-md text-[10px] sm:text-[11px] font-bold text-center whitespace-nowrap transition-colors cursor-pointer ${
                          isActive
                            ? highlightClaim
                              ? 'bg-amber-400/25 text-amber-200 border border-amber-400/60'
                              : 'bg-cyan-500/25 text-white border border-cyan-400/50'
                            : highlightClaim
                              ? 'text-amber-300 hover:text-amber-200 border border-transparent'
                              : 'text-slate-400 hover:text-slate-200 border border-transparent'
                        }`}
                      >
                        <span>{f.label}</span>
                        <span className="ml-1 tabular-nums opacity-85">({f.count})</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {filteredAchievements.length === 0 ? (
                <div
                  data-testid="shop-achievements-empty"
                  className="rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-7 text-center text-xs font-semibold text-slate-400"
                >
                  {achievementFilter === 'claimable'
                    ? 'No claimable milestone rewards right now. Keep running to unlock more!'
                    : achievementFilter === 'unlocked'
                      ? 'No milestones unlocked yet. Complete runs to earn your first badge.'
                      : 'Every milestone achievement is unlocked!'}
                </div>
              ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {filteredAchievements.map((ach) => {
                  const pct = Math.min(100, Math.round((ach.current / Math.max(1, ach.target)) * 100));
                  const canClaim = ach.unlocked && !ach.claimed;
                  return (
                    <div
                      key={ach.id}
                      data-testid={`shop-achievement-${ach.id}`}
                      className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 ${
                        canClaim
                          ? 'border-amber-400/60 bg-slate-900/95'
                          : ach.claimed
                            ? 'border-emerald-500/30 bg-slate-950/80'
                            : 'border-slate-800 bg-slate-950/75'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider">
                            <span className={ACHIEVEMENT_RARITY_STYLES[ach.rarity]}>
                              {ach.rarity}
                            </span>
                            <span className="text-slate-600">·</span>
                            <span className="text-slate-400 tabular-nums">{ach.code}</span>
                          </div>
                          <div className="mt-0.5 text-sm font-black text-white truncate">
                            {ach.title}
                          </div>
                          <p className="mt-0.5 text-[11px] text-slate-400 line-clamp-2">
                            {ach.subtitle}
                          </p>
                        </div>

                        <button
                          type="button"
                          data-testid={`claim-achievement-${ach.id}`}
                          disabled={!canClaim}
                          onClick={() => handleClaimAchievementClick(ach.id, ach.title)}
                          className={`shrink-0 px-3 py-1.5 rounded-lg text-[11px] font-extrabold whitespace-nowrap transition-colors ${
                            ach.claimed
                              ? 'bg-emerald-500/20 border border-emerald-400/45 text-emerald-300 cursor-default'
                              : canClaim
                                ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                                : 'bg-slate-900 border border-slate-700 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          {ach.claimed ? (
                            <span className="inline-flex items-center gap-1">
                              <Check className="w-3 h-3" />
                              <span>Claimed</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <CoinSvgIcon className="w-3 h-3" />
                              <span>+{ach.rewardCoins.toLocaleString()}</span>
                            </span>
                          )}
                        </button>
                      </div>

                      <div>
                        <div className="flex items-center justify-between text-[10px] font-semibold text-slate-400 tabular-nums mb-1">
                          <span>{ach.category}</span>
                          <span>
                            {ach.current.toLocaleString()}/{ach.target.toLocaleString()}
                            {ach.unit ? ` ${ach.unit}` : ''}
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              ach.claimed
                                ? 'bg-emerald-400'
                                : canClaim
                                  ? 'bg-amber-400'
                                  : 'bg-cyan-400/80'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
