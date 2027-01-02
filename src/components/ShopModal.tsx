import React, { useMemo, useState } from 'react';
import shopArmoryBackdropImg from '../assets/images/shop_armory_backdrop_1798874413174.jpg';
import {
  Check,
  Film,
  Frame,
  Gauge,
  Lock,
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
  getHoverboardDuration,
  getHoverboardSpeedKmh,
  getMagnetDuration,
  getMultiplierDuration,
  getStartingHoverboardCharges,
  getUpgradeCost,
  MAX_UPGRADE_LEVEL,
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
  onWatchAdCoins?: () => void;
  onClose: () => void;
}

type ShopTab = 'avatars' | 'frames' | 'boosters';
type CatalogSeriesFilter = 'all' | 'series1' | 'series2' | 'series3' | 'series4';

const RARITY_TEXT_COLORS: Record<ShopSkinRarity, string> = {
  standard: 'text-slate-400',
  rare: 'text-cyan-300',
  epic: 'text-fuchsia-300',
  legendary: 'text-amber-300',
  mythic: 'text-emerald-300',
};

export function ShopModal({
  save,
  googlePhotoUrl = '',
  onUpgrade,
  onBuyOrEquipAvatar,
  onUnequipAvatar,
  onBuyOrEquipAvatarFrame,
  onWatchAdCoins,
  onClose,
}: ShopModalProps) {
  const [activeTab, setActiveTab] = useState<ShopTab>('avatars');
  const [seriesFilter, setSeriesFilter] = useState<CatalogSeriesFilter>('all');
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
        ? 'Unequipped · Showing Default Avatar'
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
      desc: 'Boosts Hoverboard speed from 120 km/h up to 140 km/h (Nitro hits 150 MAX).',
      level: save.boardSpeedLevel ?? 1,
      stat: `${getHoverboardSpeedKmh(save.boardSpeedLevel ?? 1)} km/h (150 MAX)`,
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
      className="fixed inset-0 z-[55] w-screen h-[100dvh] bg-[#050914] text-white flex flex-col overflow-hidden"
    >
      <div aria-hidden="true" className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#040812]">
        <img
          src={shopArmoryBackdropImg}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center scale-[1.01] select-none pointer-events-none"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(to bottom, rgba(4,8,18,0.82) 0%, rgba(4,8,18,0.44) 36%, rgba(4,8,18,0.56) 68%, rgba(3,6,14,0.88) 100%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 76% 62% at 50% 42%, transparent 24%, rgba(2,5,14,0.74) 100%)',
          }}
        />
      </div>
      <div className="relative z-10 w-full max-w-5xl mx-auto h-full flex flex-col bg-[#050a14]/56 backdrop-blur-[3px] border-x border-white/[0.10] shadow-[0_0_60px_rgba(0,0,0,0.65)] text-white overflow-hidden">
        {/* Clean Top Header */}
        <header className="flex items-center justify-between gap-3 px-4 sm:px-5 pt-[max(0.85rem,env(safe-area-inset-top))] pb-3.5 border-b border-white/[0.10] bg-[#040811]/72 shrink-0">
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
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-400/18 hover:bg-amber-400/28 disabled:opacity-60 border border-amber-300/50 text-amber-200 text-xs font-black uppercase tracking-wider cursor-pointer transition-colors"
              >
                <Film className="w-3.5 h-3.5 shrink-0" />
                <span>{adBusy ? 'Loading...' : `+${AD_REWARD_COINS} Ad`}</span>
              </button>
            )}
            <div
              data-testid="shop-coin-balance"
              className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#080f1d] border border-amber-400/35"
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
              className="w-9 h-9 rounded-lg bg-white/[0.05] hover:bg-white/[0.11] border border-white/[0.12] flex items-center justify-center text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Clean Single-Line 3-Tab Navigation (Avatars, Frames, Boosters) */}
        <div className="px-4 sm:px-5 py-2.5 border-b border-white/[0.08] bg-[#050b16]/62 shrink-0">
          <div
            role="tablist"
            aria-label="Shop categories"
            className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#04070f] border border-white/[0.09]"
          >
            {(
              [
                {
                  id: 'avatars' as ShopTab,
                  label: 'Avatars',
                  count: String(AVATAR_ITEMS.length),
                  icon: <UserCircle2 className="w-4 h-4 shrink-0" />,
                },
                {
                  id: 'frames' as ShopTab,
                  label: 'Frames',
                  count: String(AVATAR_FRAMES.length),
                  icon: <Frame className="w-4 h-4 shrink-0" />,
                },
                {
                  id: 'boosters' as ShopTab,
                  label: 'Boosters',
                  count: '4',
                  icon: <Zap className="w-4 h-4 shrink-0" />,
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
                  <span className="hidden md:inline text-xs font-semibold text-slate-400 tabular-nums">
                    ({tab.count})
                  </span>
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
            <div className="shrink-0 px-5 py-3.5 sm:py-4 border-b border-white/[0.09] bg-[#060c18]/52 flex flex-row items-center gap-4 sm:gap-5">
              <div className="relative flex items-center justify-center p-2.5 sm:p-3.5 rounded-2xl bg-[#04070f]/75 border border-cyan-300/20 shadow-[0_12px_32px_rgba(0,0,0,0.45)] shrink-0">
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
                      <span>Unequip</span>
                    </button>
                  )}

                  <span className="hidden sm:inline text-xs text-slate-400">
                    {activeTab === 'avatars'
                      ? `Previewed with ${activeFrame.name} frame`
                      : `Previewed on ${isUsingGoogleAvatar ? 'Profile Avatar' : activeAvatar.name}`}
                  </span>
                </div>
              </div>
            </div>

            {/* Series Filter Bar (All / Series I / Series II) — responsive zero-clip layout on APK */}
            <div className="shrink-0 px-3.5 sm:px-5 py-2 border-b border-white/[0.08] bg-[#040913]/62 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Collection Filter
              </span>
              <div className="flex flex-wrap sm:inline-flex items-center gap-1 p-0.5 rounded-lg bg-[#04070f] border border-white/[0.09] w-full sm:w-auto">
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
        ) : (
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
                    className="rounded-xl border border-white/[0.1] bg-[#050a14]/88 p-4 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-12 h-12 rounded-xl bg-[#091224] border border-white/[0.1] flex items-center justify-center shrink-0">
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
        )}
      </div>
    </div>
  );
}
