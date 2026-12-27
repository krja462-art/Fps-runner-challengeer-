import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronRight,
  Film,
  Frame,
  Gauge,
  Lock,
  ShieldCheck,
  UserCircle2,
  X,
  Zap,
} from 'lucide-react';
import { soundEngine } from '../game/audio';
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
import { LobbyPageBackdrop } from './LobbyBackdrop';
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
type QuickStatusFilter = 'all' | 'owned' | 'legendary_plus';

interface RarityTheme {
  text: string;
  accentHex: string;
  topBar: string;
  selectedBorder: string;
  pedestalGlow: string;
  stageBg: string;
  audioRarity: 'bronze' | 'silver' | 'gold' | 'platinum' | 'mythic';
}

const RARITY_THEMES: Record<ShopSkinRarity, RarityTheme> = {
  standard: {
    text: 'text-slate-300',
    accentHex: '#94a3b8',
    topBar: 'bg-slate-400/80',
    selectedBorder: 'border-slate-300 shadow-[0_0_0_1px_rgba(203,213,225,0.45),0_10px_28px_-12px_rgba(148,163,184,0.35)]',
    pedestalGlow: 'radial-gradient(circle, rgba(148,163,184,0.22) 0%, rgba(15,23,42,0) 70%)',
    stageBg: 'radial-gradient(ellipse at 50% 34%, rgba(71,85,105,0.28) 0%, rgba(7,12,24,0.96) 68%)',
    audioRarity: 'bronze',
  },
  rare: {
    text: 'text-sky-300',
    accentHex: '#38bdf8',
    topBar: 'bg-sky-400',
    selectedBorder: 'border-sky-300 shadow-[0_0_0_1px_rgba(56,189,248,0.55),0_10px_28px_-12px_rgba(14,165,233,0.45)]',
    pedestalGlow: 'radial-gradient(circle, rgba(56,189,248,0.28) 0%, rgba(15,23,42,0) 70%)',
    stageBg: 'radial-gradient(ellipse at 50% 34%, rgba(14,165,233,0.26) 0%, rgba(7,12,24,0.96) 68%)',
    audioRarity: 'silver',
  },
  epic: {
    text: 'text-fuchsia-300',
    accentHex: '#e879f9',
    topBar: 'bg-gradient-to-r from-violet-400 to-fuchsia-400',
    selectedBorder: 'border-fuchsia-300 shadow-[0_0_0_1px_rgba(232,121,249,0.55),0_10px_28px_-12px_rgba(192,38,211,0.48)]',
    pedestalGlow: 'radial-gradient(circle, rgba(217,70,239,0.30) 0%, rgba(15,23,42,0) 70%)',
    stageBg: 'radial-gradient(ellipse at 50% 34%, rgba(168,85,247,0.28) 0%, rgba(7,12,24,0.96) 68%)',
    audioRarity: 'platinum',
  },
  legendary: {
    text: 'text-amber-300',
    accentHex: '#fbbf24',
    topBar: 'bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-500',
    selectedBorder: 'border-amber-300 shadow-[0_0_0_1px_rgba(251,191,36,0.65),0_12px_30px_-12px_rgba(245,158,11,0.55)]',
    pedestalGlow: 'radial-gradient(circle, rgba(251,191,36,0.32) 0%, rgba(15,23,42,0) 70%)',
    stageBg: 'radial-gradient(ellipse at 50% 34%, rgba(217,119,6,0.28) 0%, rgba(7,12,24,0.96) 68%)',
    audioRarity: 'gold',
  },
  mythic: {
    text: 'text-emerald-300',
    accentHex: '#34d399',
    topBar: 'bg-gradient-to-r from-emerald-300 via-teal-200 to-cyan-400',
    selectedBorder: 'border-emerald-300 shadow-[0_0_0_1px_rgba(52,211,153,0.65),0_12px_32px_-12px_rgba(16,185,129,0.58)]',
    pedestalGlow: 'radial-gradient(circle, rgba(52,211,153,0.34) 0%, rgba(15,23,42,0) 70%)',
    stageBg: 'radial-gradient(ellipse at 50% 34%, rgba(16,185,129,0.28) 0%, rgba(7,12,24,0.96) 68%)',
    audioRarity: 'mythic',
  },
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
  const [statusFilter, setStatusFilter] = useState<QuickStatusFilter>('all');
  const [previewAvatarId, setPreviewAvatarId] = useState<string>(save.equippedAvatarId);
  const [previewFrameId, setPreviewFrameId] = useState<string>(save.equippedAvatarFrameId);
  const [purchaseToast, setPurchaseToast] = useState<{ msg: string; tone: 'success' | 'info' } | null>(null);
  const [stagePulseKey, setStagePulseKey] = useState(0);
  const [adBusy, setAdBusy] = useState(false);

  const triggerToast = (msg: string, tone: 'success' | 'info' = 'success') => {
    setPurchaseToast({ msg, tone });
    window.setTimeout(() => {
      setPurchaseToast((cur) => (cur?.msg === msg ? null : cur));
    }, 2400);
  };

  const handleShopRewardedAd = async () => {
    if (!onWatchAdCoins || adBusy) return;
    setAdBusy(true);
    try {
      const outcome = await showCrazyGamesRewardedAd();
      if (outcome.status === 'rewarded') {
        onWatchAdCoins();
        soundEngine.playCoin(4);
        triggerToast(`+${AD_REWARD_COINS} Coins Added to Vault`, 'success');
      } else if (outcome.status === 'unavailable') {
        triggerToast('Rewarded ads load inside CrazyGames.', 'info');
      } else if (outcome.errorCode === 'adblock') {
        triggerToast('Disable ad blocker to claim +100 Coins.', 'info');
      } else {
        triggerToast('Ad unavailable right now — try again shortly.', 'info');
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

  const handleSelectAvatar = (id: string) => {
    setPreviewAvatarId(id);
    setStagePulseKey((k) => k + 1);
    soundEngine.playUiClick();
  };

  const handleSelectFrame = (id: string) => {
    setPreviewFrameId(id);
    setStagePulseKey((k) => k + 1);
    soundEngine.playUiClick();
  };

  const handleAvatarPrimaryAction = () => {
    if (isAvatarEquipped) return;
    const res = onBuyOrEquipAvatar(activeAvatar.id);
    if (res.success) {
      setStagePulseKey((k) => k + 1);
      if (res.purchased) {
        soundEngine.playBadgeEarn(RARITY_THEMES[activeAvatar.rarity].audioRarity);
        triggerToast(`Unlocked & Equipped ${activeAvatar.name}`, 'success');
      } else {
        soundEngine.playCoin(2);
        triggerToast(`Equipped ${activeAvatar.name}`, 'success');
      }
    }
  };

  const handleUnequipAvatarAction = () => {
    if (!onUnequipAvatar) return;
    const res = onUnequipAvatar();
    soundEngine.playUiBack();
    triggerToast(
      res.usedGooglePhoto
        ? 'Unequipped · Showing Profile Photo'
        : 'Unequipped · Reverted to Starter Avatar',
      'info',
    );
  };

  const handleFramePrimaryAction = () => {
    if (isFrameEquipped) return;
    const res = onBuyOrEquipAvatarFrame(activeFrame.id);
    if (res.success) {
      setStagePulseKey((k) => k + 1);
      if (res.purchased) {
        soundEngine.playBadgeEarn(RARITY_THEMES[activeFrame.rarity].audioRarity);
        triggerToast(`Unlocked & Equipped ${activeFrame.name}`, 'success');
      } else {
        soundEngine.playCoin(2);
        triggerToast(`Equipped ${activeFrame.name}`, 'success');
      }
    }
  };

  const upgrades = useMemo(
    () => [
      {
        kind: 'magnet' as const,
        title: 'Coin Magnet',
        subtitle: 'Electromagnetic Lane Pull',
        desc: 'Automatically attracts nearby coins across all 3 highway lanes during high-speed runs.',
        level: save.magnetLevel,
        currentStat: `${getMagnetDuration(save.magnetLevel).toFixed(1)}s`,
        nextStat:
          save.magnetLevel < MAX_UPGRADE_LEVEL
            ? `${getMagnetDuration(save.magnetLevel + 1).toFixed(1)}s`
            : 'MAX',
        metricLabel: 'Duration',
        accent: 'from-cyan-400 to-sky-500',
        glow: 'rgba(56,189,248,0.22)',
        icon: <MagnetSvgIcon className="w-10 h-10 shrink-0" />,
      },
      {
        kind: 'multiplier' as const,
        title: '2X Score Booster',
        subtitle: 'Telemetry Score Overclock',
        desc: 'Doubles live distance score and coin pickup payouts throughout active booster charge.',
        level: save.multiplierLevel,
        currentStat: `${getMultiplierDuration(save.multiplierLevel).toFixed(1)}s`,
        nextStat:
          save.multiplierLevel < MAX_UPGRADE_LEVEL
            ? `${getMultiplierDuration(save.multiplierLevel + 1).toFixed(1)}s`
            : 'MAX',
        metricLabel: 'Duration',
        accent: 'from-fuchsia-400 to-purple-500',
        glow: 'rgba(217,70,239,0.22)',
        icon: <MultiplierSvgIcon className="w-10 h-10 shrink-0" />,
      },
      {
        kind: 'hoverboard' as const,
        title: 'Shield Hoverboard',
        subtitle: 'Impact Absorber Deck',
        desc: 'Absorbs one lethal collision automatically while extending airborne hoverboard endurance.',
        level: save.hoverboardLevel,
        currentStat: `${getHoverboardDuration(save.hoverboardLevel)}s · ${getStartingHoverboardCharges(save.hoverboardLevel)} start`,
        nextStat:
          save.hoverboardLevel < MAX_UPGRADE_LEVEL
            ? `${getHoverboardDuration(save.hoverboardLevel + 1)}s · ${getStartingHoverboardCharges(save.hoverboardLevel + 1)} start`
            : 'MAX',
        metricLabel: 'Shield Rig',
        accent: 'from-emerald-400 to-teal-500',
        glow: 'rgba(52,211,153,0.22)',
        icon: <HoverboardSvgIcon className="w-10 h-10 shrink-0" />,
      },
      {
        kind: 'boardSpeed' as const,
        title: 'Board Turbo Speed',
        subtitle: 'Mag-Lev Thruster Calibration',
        desc: 'Calibrates hoverboard cruise velocity from 120 km/h up to 140 km/h (150 km/h peak with Nitro).',
        level: save.boardSpeedLevel ?? 1,
        currentStat: `${getHoverboardSpeedKmh(save.boardSpeedLevel ?? 1)} km/h`,
        nextStat:
          (save.boardSpeedLevel ?? 1) < MAX_UPGRADE_LEVEL
            ? `${getHoverboardSpeedKmh((save.boardSpeedLevel ?? 1) + 1)} km/h`
            : 'MAX',
        metricLabel: 'Top Cruise',
        accent: 'from-amber-300 to-orange-500',
        glow: 'rgba(251,191,36,0.24)',
        icon: <Gauge className="w-10 h-10 shrink-0 text-amber-300" />,
      },
    ],
    [save.magnetLevel, save.multiplierLevel, save.hoverboardLevel, save.boardSpeedLevel],
  );

  const filteredAvatars = useMemo(() => {
    let base = AVATAR_ITEMS;
    if (seriesFilter === 'series1') base = AVATAR_ITEMS.slice(0, 20);
    else if (seriesFilter === 'series2') base = AVATAR_ITEMS.slice(20, 40);
    else if (seriesFilter === 'series3') base = AVATAR_ITEMS.slice(40, 50);
    else if (seriesFilter === 'series4') base = AVATAR_ITEMS.slice(50);

    if (statusFilter === 'owned') {
      return base.filter((item) => unlockedAvatarsSet.has(item.id) || item.cost === 0);
    }
    if (statusFilter === 'legendary_plus') {
      return base.filter((item) => item.rarity === 'legendary' || item.rarity === 'mythic');
    }
    return base;
  }, [seriesFilter, statusFilter, unlockedAvatarsSet]);

  const filteredFrames = useMemo(() => {
    let base = AVATAR_FRAMES;
    if (seriesFilter === 'series1') base = AVATAR_FRAMES.slice(0, 20);
    else if (seriesFilter === 'series2') base = AVATAR_FRAMES.slice(20, 40);
    else if (seriesFilter === 'series3') base = AVATAR_FRAMES.slice(40, 50);
    else if (seriesFilter === 'series4') base = AVATAR_FRAMES.slice(50);

    if (statusFilter === 'owned') {
      return base.filter((frame) => unlockedFramesSet.has(frame.id) || frame.cost === 0);
    }
    if (statusFilter === 'legendary_plus') {
      return base.filter((frame) => frame.rarity === 'legendary' || frame.rarity === 'mythic');
    }
    return base;
  }, [seriesFilter, statusFilter, unlockedFramesSet]);

  const showcaseItem = activeTab === 'avatars' ? activeAvatar : activeFrame;
  const showcaseRarityTheme = RARITY_THEMES[showcaseItem.rarity];
  const showcaseOwned = activeTab === 'avatars' ? isAvatarOwned : isFrameOwned;
  const showcaseEquipped = activeTab === 'avatars' ? isAvatarEquipped : isFrameEquipped;
  const showcaseAffordable = activeTab === 'avatars' ? canAffordAvatar : canAffordFrame;
  const showcaseOwnedCount = useMemo(() => {
    if (activeTab === 'avatars') {
      return AVATAR_ITEMS.filter((a) => unlockedAvatarsSet.has(a.id) || a.cost === 0).length;
    }
    return AVATAR_FRAMES.filter((f) => unlockedFramesSet.has(f.id) || f.cost === 0).length;
  }, [activeTab, unlockedAvatarsSet, unlockedFramesSet]);
  const showcaseTotalCount =
    activeTab === 'avatars' ? AVATAR_ITEMS.length : AVATAR_FRAMES.length;
  const showcaseAction =
    activeTab === 'avatars' ? handleAvatarPrimaryAction : handleFramePrimaryAction;
  const showcaseCategoryLabel = activeTab === 'avatars' ? 'Runner Avatar' : 'Avatar Frame';

  const handleUpgradeClick = (kind: UpgradeKind, currentLevel: number) => {
    onUpgrade(kind);
    const nextLv = Math.min(MAX_UPGRADE_LEVEL, currentLevel + 1);
    soundEngine.playBadgeEarn(nextLv >= MAX_UPGRADE_LEVEL ? 'mythic' : 'gold');
    triggerToast(
      nextLv >= MAX_UPGRADE_LEVEL ? 'System Overclocked to MAX Level!' : `Upgraded to Lv.${nextLv}`,
      'success',
    );
  };

  return (
    <div
      data-testid="shop-modal"
      className="fixed inset-0 z-[55] w-screen h-[100dvh] bg-[#040812] text-white flex flex-col overflow-hidden"
    >
      <LobbyPageBackdrop />

      <div className="relative z-10 w-full h-full flex flex-col overflow-hidden bg-[radial-gradient(ellipse_at_top,#0f1c36_0%,#050a16_62%,#03060f_100%)]/92">
        {/* Top Armory Command Bar */}
        <header className="shrink-0 w-full border-b border-white/10 bg-[#060c1a]/92 px-4 sm:px-6 lg:px-8 pt-[max(0.7rem,env(safe-area-inset-top))] pb-3">
          <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-4">
            {/* Brand & Inline Tab Rail */}
            <div className="flex items-center gap-6 lg:gap-8 min-w-0">
              <div className="min-w-0 shrink-0">
                <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.22em] text-cyan-300/80">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>Runner Armory</span>
                </div>
                <h2 className="text-lg sm:text-xl lg:text-2xl font-black tracking-[0.04em] uppercase text-white leading-tight truncate">
                  RGM Supply Store
                </h2>
              </div>

              {/* Desktop Underline Navigation Rail */}
              <nav
                role="tablist"
                aria-label="Shop categories"
                className="hidden md:flex items-center gap-1"
              >
                {(
                  [
                    {
                      id: 'avatars' as ShopTab,
                      label: 'Avatars',
                      count: AVATAR_ITEMS.length,
                      icon: <UserCircle2 className="w-4 h-4 shrink-0" />,
                    },
                    {
                      id: 'frames' as ShopTab,
                      label: 'Frames',
                      count: AVATAR_FRAMES.length,
                      icon: <Frame className="w-4 h-4 shrink-0" />,
                    },
                    {
                      id: 'boosters' as ShopTab,
                      label: 'Boosters',
                      count: 4,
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
                        soundEngine.playUiClick();
                      }}
                      className={`relative px-4 py-2.5 flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider transition-colors whitespace-nowrap cursor-pointer ${
                        active ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {tab.icon}
                      <span>{tab.label}</span>
                      <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                        {tab.count}
                      </span>
                      <span
                        className={`absolute left-3 right-3 bottom-0 h-[2.5px] transition-opacity ${
                          active
                            ? 'bg-gradient-to-r from-cyan-400 via-sky-300 to-amber-300 opacity-100'
                            : 'opacity-0'
                        }`}
                      />
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Right Balance Vault & Close */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {onWatchAdCoins && (
                <button
                  type="button"
                  data-testid="shop-watch-ad-coins-btn"
                  disabled={adBusy}
                  onClick={() => void handleShopRewardedAd()}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-gradient-to-b from-amber-300/22 to-amber-500/12 hover:from-amber-300/32 hover:to-amber-500/20 disabled:opacity-60 border border-amber-300/55 text-amber-200 text-xs font-black uppercase tracking-wider cursor-pointer transition-colors"
                >
                  <Film className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">
                    {adBusy ? 'Loading...' : `+${AD_REWARD_COINS} Free`}
                  </span>
                  <span className="sm:hidden">{adBusy ? '...' : `+${AD_REWARD_COINS}`}</span>
                </button>
              )}

              <div
                data-testid="shop-coin-balance"
                className="flex items-center gap-2 px-3 sm:px-3.5 py-2 rounded-lg bg-gradient-to-b from-[#131d32] to-[#0a1120] border border-amber-400/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
              >
                <CoinSvgIcon className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                <span className="text-xs sm:text-sm font-black text-amber-300 tabular-nums tracking-wide">
                  {save.coins.toLocaleString()}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiBack();
                  onClose();
                }}
                aria-label="Close Shop"
                data-testid="shop-close-btn"
                className="w-10 h-10 rounded-lg bg-gradient-to-b from-[#162038] to-[#0c1324] hover:from-[#1f2c4a] hover:to-[#111b31] border border-white/15 flex items-center justify-center text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Mobile 3-Tab Segmented Bar */}
          <div
            role="tablist"
            aria-label="Shop categories mobile"
            className="mt-2.5 grid md:hidden grid-cols-3 gap-1 p-1 rounded-lg bg-[#040914] border border-white/10"
          >
            {(
              [
                { id: 'avatars' as ShopTab, label: 'Avatars', icon: <UserCircle2 className="w-3.5 h-3.5" /> },
                { id: 'frames' as ShopTab, label: 'Frames', icon: <Frame className="w-3.5 h-3.5" /> },
                { id: 'boosters' as ShopTab, label: 'Boosters', icon: <Zap className="w-3.5 h-3.5" /> },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setActiveTab(tab.id);
                    soundEngine.playUiClick();
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-md text-[11px] font-extrabold uppercase tracking-wider transition-colors cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-cyan-500/30 to-sky-500/20 text-white border border-cyan-400/50'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </header>

        {/* Subtle Floating Unlock Notification Banner */}
        {purchaseToast && (
          <div
            data-testid="shop-purchase-toast"
            className={`rgm-notif-in shrink-0 w-full px-5 py-2 border-b text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 ${
              purchaseToast.tone === 'success'
                ? 'bg-emerald-500/18 border-emerald-400/40 text-emerald-200'
                : 'bg-cyan-500/15 border-cyan-400/35 text-cyan-200'
            }`}
          >
            <Check className="w-4 h-4 shrink-0" />
            <span>{purchaseToast.msg}</span>
          </div>
        )}

        {/* Main Showroom Body */}
        {activeTab === 'avatars' || activeTab === 'frames' ? (
          <div className="flex-1 min-h-0 max-w-[1440px] w-full mx-auto flex flex-col lg:grid lg:grid-cols-[360px_1fr] xl:grid-cols-[400px_1fr] overflow-hidden">
            {/* Hero Showroom Pedestal (Left Column on Desktop, Compact Top Strip on Mobile) */}
            <aside
              style={{ backgroundImage: showcaseRarityTheme.stageBg }}
              className="relative shrink-0 lg:h-full border-b lg:border-b-0 lg:border-r border-white/10 px-4 sm:px-6 lg:px-7 py-4 lg:py-8 flex flex-row lg:flex-col items-center lg:justify-between gap-4 lg:gap-5 overflow-hidden"
            >
              {/* Top Rarity Illumination Bar */}
              <div
                aria-hidden="true"
                className={`absolute top-0 left-0 right-0 h-[3px] ${showcaseRarityTheme.topBar}`}
              />

              {/* Subtle Architectural Corner Reticles (Desktop) */}
              <span
                aria-hidden="true"
                className="hidden lg:block pointer-events-none absolute top-5 left-5 w-4 h-4 border-l border-t border-white/25"
              />
              <span
                aria-hidden="true"
                className="hidden lg:block pointer-events-none absolute top-5 right-5 w-4 h-4 border-r border-t border-white/25"
              />
              <span
                aria-hidden="true"
                className="hidden lg:block pointer-events-none absolute bottom-5 left-5 w-4 h-4 border-l border-b border-white/25"
              />
              <span
                aria-hidden="true"
                className="hidden lg:block pointer-events-none absolute bottom-5 right-5 w-4 h-4 border-r border-b border-white/25"
              />

              {/* Top Unboxed Metadata (Desktop) */}
              <div className="hidden lg:flex w-full items-center justify-between text-[11px] font-bold uppercase tracking-[0.16em]">
                <span className={showcaseRarityTheme.text}>
                  {SHOP_RARITY_META[showcaseItem.rarity].label}
                </span>
                <span className="text-slate-400 tabular-nums">
                  {showcaseOwnedCount} / {showcaseTotalCount} Owned
                </span>
              </div>

              {/* Pedestal Display Stage */}
              <div className="relative flex flex-col items-center justify-center shrink-0 lg:my-auto">
                <div
                  aria-hidden="true"
                  style={{ background: showcaseRarityTheme.pedestalGlow }}
                  className="pointer-events-none absolute -inset-8 lg:-inset-14 rounded-full"
                />
                <div
                  key={stagePulseKey}
                  className="rgm-badge-gleam relative p-2 sm:p-3 lg:p-4 rounded-2xl bg-gradient-to-b from-[#0d1629]/90 to-[#060b16]/95 border border-white/15 shadow-[0_24px_48px_-16px_rgba(0,0,0,0.85)]"
                >
                  <PlayerAvatarSvg
                    className="w-20 h-20 sm:w-24 sm:h-24 lg:w-44 lg:h-44 xl:w-48 xl:h-48 drop-shadow-[0_12px_24px_rgba(0,0,0,0.65)]"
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
                {/* Grounded Holographic Floor Ring (Desktop) */}
                <div
                  aria-hidden="true"
                  style={{
                    borderColor: `${showcaseRarityTheme.accentHex}55`,
                    boxShadow: `0 0 28px ${showcaseRarityTheme.accentHex}40`,
                  }}
                  className="hidden lg:block -mt-2 w-48 xl:w-56 h-4 rounded-[100%] border bg-white/[0.02]"
                />
              </div>

              {/* Item Details & Forged Action Plate */}
              <div className="flex-1 lg:flex-none lg:w-full min-w-0 flex flex-col items-start lg:items-center lg:text-center gap-1.5 lg:gap-2.5">
                <div className="flex lg:hidden items-center gap-2 text-[11px] font-bold uppercase tracking-wider">
                  <span className={showcaseRarityTheme.text}>
                    {SHOP_RARITY_META[showcaseItem.rarity].label}
                  </span>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span className="text-slate-400">{showcaseCategoryLabel}</span>
                </div>

                <h3
                  data-testid="shop-preview-title"
                  className="text-lg sm:text-xl lg:text-2xl font-black tracking-tight uppercase text-white leading-tight truncate max-w-full"
                >
                  {showcaseItem.name}
                </h3>

                <p className="text-xs sm:text-sm text-slate-300/85 line-clamp-2 max-w-sm">
                  {showcaseItem.tagline}
                </p>

                <div className="hidden lg:flex items-center gap-2 text-[11px] font-semibold text-slate-400 pt-1">
                  <span>{showcaseCategoryLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {activeTab === 'avatars'
                      ? `Frame: ${activeFrame.name}`
                      : `Avatar: ${isUsingGoogleAvatar ? 'Profile Photo' : activeAvatar.name}`}
                  </span>
                </div>

                {/* Primary Forged-Metal CTA */}
                <div className="mt-1.5 lg:mt-3 w-full flex items-center lg:flex-col gap-2">
                  <button
                    type="button"
                    data-testid="shop-primary-cta"
                    disabled={showcaseEquipped || (!showcaseOwned && !showcaseAffordable)}
                    onClick={showcaseAction}
                    className={`w-auto lg:w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 lg:py-3 rounded-lg text-xs sm:text-sm font-black uppercase tracking-wider transition-all whitespace-nowrap ${
                      showcaseEquipped
                        ? 'bg-emerald-500/18 border border-emerald-400/55 text-emerald-300 cursor-default'
                        : showcaseOwned
                          ? 'bg-gradient-to-b from-cyan-300 to-sky-500 hover:from-cyan-200 hover:to-sky-400 text-slate-950 shadow-[0_8px_22px_-8px_rgba(14,165,233,0.75)] cursor-pointer'
                          : showcaseAffordable
                            ? 'bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-slate-950 shadow-[0_8px_22px_-8px_rgba(245,158,11,0.75)] cursor-pointer'
                            : 'bg-[#12192b] border border-white/12 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {showcaseEquipped ? (
                      <>
                        <Check className="w-4 h-4 shrink-0" />
                        <span>Equipped</span>
                      </>
                    ) : showcaseOwned ? (
                      <span>Equip {activeTab === 'avatars' ? 'Avatar' : 'Frame'}</span>
                    ) : showcaseAffordable ? (
                      <>
                        <CoinSvgIcon className="w-4 h-4 shrink-0" />
                        <span className="tabular-nums">
                          Buy · {showcaseItem.cost.toLocaleString()}
                        </span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-4 h-4 shrink-0" />
                        <span className="tabular-nums">
                          Need {(showcaseItem.cost - save.coins).toLocaleString()}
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
                      className={`lg:w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-extrabold uppercase tracking-wider border transition-colors whitespace-nowrap ${
                        canUnequipActiveAvatar
                          ? 'bg-rose-500/14 hover:bg-rose-500/24 border-rose-400/50 text-rose-200 cursor-pointer'
                          : 'bg-slate-900/70 border-white/10 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <span>Unequip</span>
                    </button>
                  )}
                </div>

                {/* Live Hint */}
                <p className="hidden lg:block text-[11px] text-slate-400/80 pt-1">
                  Exclusive level-up rewards unlock separately via progression.
                </p>
              </div>
            </aside>

            {/* Right Vault Catalog Column */}
            <section className="flex-1 min-h-0 flex flex-col overflow-hidden bg-[#050b18]/65">
              {/* Crisp Filter & Series Toolbar */}
              <div className="shrink-0 px-4 sm:px-6 py-2.5 border-b border-white/10 bg-[#070e1f]/90 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1">
                  {(
                    [
                      { id: 'all' as const, label: `All (${showcaseTotalCount})` },
                      { id: 'series1' as const, label: 'Series I' },
                      { id: 'series2' as const, label: 'Series II' },
                      { id: 'series3' as const, label: 'Series III' },
                      ...(showcaseTotalCount > 50
                        ? [{ id: 'series4' as const, label: `Series IV+ (${showcaseTotalCount - 50})` }]
                        : []),
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`shop-series-${opt.id}`}
                      onClick={() => {
                        setSeriesFilter(opt.id);
                        soundEngine.playUiClick();
                      }}
                      className={`px-2.5 py-1.5 rounded-md text-[11px] font-bold uppercase tracking-wide whitespace-nowrap transition-colors cursor-pointer ${
                        seriesFilter === opt.id
                          ? 'bg-cyan-500/22 text-white border border-cyan-400/55'
                          : 'text-slate-400 hover:text-slate-200 border border-transparent hover:bg-white/5'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {/* Quick Status / Rarity Filter */}
                <div className="flex items-center gap-1 border-l border-white/10 pl-2">
                  {(
                    [
                      { id: 'all' as const, label: 'Any' },
                      { id: 'owned' as const, label: 'Owned' },
                      { id: 'legendary_plus' as const, label: 'Gold+' },
                    ] as const
                  ).map((sf) => (
                    <button
                      key={sf.id}
                      type="button"
                      onClick={() => {
                        setStatusFilter(sf.id);
                        soundEngine.playUiClick();
                      }}
                      className={`px-2.5 py-1.5 rounded-md text-[11px] font-bold uppercase tracking-wide transition-colors cursor-pointer ${
                        statusFilter === sf.id
                          ? 'bg-amber-400/20 text-amber-200 border border-amber-300/50'
                          : 'text-slate-400 hover:text-slate-200 border border-transparent'
                      }`}
                    >
                      {sf.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Scrollable Armored Item Grid */}
              <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 pt-4 pb-[max(2.5rem,env(safe-area-inset-bottom))]">
                {activeTab === 'avatars' ? (
                  filteredAvatars.length === 0 ? (
                    <div className="py-16 text-center text-sm text-slate-400">
                      No avatars match this filter yet.
                    </div>
                  ) : (
                    <div
                      data-testid="shop-avatars-grid"
                      className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 xl:grid-cols-6 gap-3"
                    >
                      {filteredAvatars.map((item) => {
                        const isOwned = unlockedAvatarsSet.has(item.id) || item.cost === 0;
                        const isEquipped = !isUsingGoogleAvatar && save.equippedAvatarId === item.id;
                        const isSelected = previewAvatarId === item.id;
                        const canAfford = save.coins >= item.cost;
                        const theme = RARITY_THEMES[item.rarity];

                        return (
                          <button
                            key={item.id}
                            type="button"
                            data-testid={`shop-avatar-card-${item.id}`}
                            onClick={() => handleSelectAvatar(item.id)}
                            className={`group relative flex flex-col rounded-xl overflow-hidden border text-left transition-all duration-150 cursor-pointer bg-gradient-to-b from-[#0e172c] to-[#070d1b] hover:-translate-y-0.5 ${
                              isSelected
                                ? theme.selectedBorder
                                : isEquipped
                                  ? 'border-emerald-400/55 hover:border-emerald-300'
                                  : 'border-white/10 hover:border-white/25'
                            }`}
                          >
                            {/* Rarity Top Light Strip */}
                            <div className={`h-[2.5px] w-full shrink-0 ${theme.topBar}`} />

                            <div className="p-2 pb-0">
                              <div className="relative w-full aspect-square rounded-lg overflow-hidden bg-[#040914] ring-1 ring-white/5">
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
                                    className="absolute top-1.5 right-1.5 w-5 h-5 rounded-md bg-emerald-400 text-slate-950 flex items-center justify-center shadow-md"
                                  >
                                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                                  </span>
                                ) : !isOwned ? (
                                  <span
                                    title="Locked"
                                    className="absolute top-1.5 right-1.5 w-5 h-5 rounded-md bg-slate-950/85 border border-white/15 text-slate-300 flex items-center justify-center"
                                  >
                                    <Lock className="w-2.5 h-2.5" />
                                  </span>
                                ) : null}
                              </div>
                            </div>

                            <div className="px-2.5 py-2 min-w-0">
                              <div className="text-xs font-extrabold text-white truncate tracking-tight">
                                {item.name}
                              </div>
                              <div className="mt-0.5 flex items-center justify-between gap-1 text-[10px] font-bold uppercase tracking-wide">
                                <span className={theme.text}>
                                  {SHOP_RARITY_META[item.rarity].shortLabel}
                                </span>
                                {isEquipped ? (
                                  <span className="text-emerald-300">Active</span>
                                ) : isOwned ? (
                                  <span className="text-sky-300">Owned</span>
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
                  )
                ) : filteredFrames.length === 0 ? (
                  <div className="py-16 text-center text-sm text-slate-400">
                    No frames match this filter yet.
                  </div>
                ) : (
                  <div
                    data-testid="shop-frames-grid"
                    className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 xl:grid-cols-6 gap-3"
                  >
                    {filteredFrames.map((frame) => {
                      const isOwned = unlockedFramesSet.has(frame.id) || frame.cost === 0;
                      const isEquipped = save.equippedAvatarFrameId === frame.id;
                      const isSelected = previewFrameId === frame.id;
                      const canAfford = save.coins >= frame.cost;
                      const theme = RARITY_THEMES[frame.rarity];

                      return (
                        <button
                          key={frame.id}
                          type="button"
                          data-testid={`shop-frame-card-${frame.id}`}
                          onClick={() => handleSelectFrame(frame.id)}
                          className={`group relative flex flex-col rounded-xl overflow-hidden border text-left transition-all duration-150 cursor-pointer bg-gradient-to-b from-[#0e172c] to-[#070d1b] hover:-translate-y-0.5 ${
                            isSelected
                              ? theme.selectedBorder
                              : isEquipped
                                ? 'border-emerald-400/55 hover:border-emerald-300'
                                : 'border-white/10 hover:border-white/25'
                          }`}
                        >
                          <div className={`h-[2.5px] w-full shrink-0 ${theme.topBar}`} />

                          <div className="p-2 pb-0">
                            <div className="relative w-full aspect-square rounded-lg bg-[#040914] ring-1 ring-white/5 flex items-center justify-center p-2">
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
                                  className="absolute inset-0 w-full h-full z-10 group-hover:scale-105 transition-transform duration-300"
                                />
                              </div>
                              {isEquipped ? (
                                <span
                                  title="Equipped"
                                  className="absolute top-1.5 right-1.5 z-20 w-5 h-5 rounded-md bg-emerald-400 text-slate-950 flex items-center justify-center shadow-md"
                                >
                                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                                </span>
                              ) : !isOwned ? (
                                <span
                                  title="Locked"
                                  className="absolute top-1.5 right-1.5 z-20 w-5 h-5 rounded-md bg-slate-950/85 border border-white/15 text-slate-300 flex items-center justify-center"
                                >
                                  <Lock className="w-2.5 h-2.5" />
                                </span>
                              ) : null}
                            </div>
                          </div>

                          <div className="px-2.5 py-2 min-w-0">
                            <div className="text-xs font-extrabold text-white truncate tracking-tight">
                              {frame.name}
                            </div>
                            <div className="mt-0.5 flex items-center justify-between gap-1 text-[10px] font-bold uppercase tracking-wide">
                              <span className={theme.text}>
                                {SHOP_RARITY_META[frame.rarity].shortLabel}
                              </span>
                              {isEquipped ? (
                                <span className="text-emerald-300">Active</span>
                              ) : isOwned ? (
                                <span className="text-sky-300">Owned</span>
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
            </section>
          </div>
        ) : (
          /* Tactical 2x2 Tech Bay Upgrades Grid */
          <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6 pb-[max(2.5rem,env(safe-area-inset-bottom))]">
            <div className="max-w-5xl mx-auto">
              <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h3 className="text-xl sm:text-2xl font-black uppercase tracking-wide text-white">
                    Runner Tech Bay
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-400">
                    Permanent performance upgrades calibrated across every race.
                  </p>
                </div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 tabular-nums">
                  {save.magnetLevel + save.multiplierLevel + save.hoverboardLevel + (save.boardSpeedLevel ?? 1)} / {MAX_UPGRADE_LEVEL * 4} Total Tiers
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {upgrades.map((u) => {
                  const isMax = u.level >= MAX_UPGRADE_LEVEL;
                  const cost = getUpgradeCost(u.kind, u.level);
                  const canAfford = save.coins >= cost;
                  return (
                    <div
                      key={u.kind}
                      className="relative rounded-2xl overflow-hidden border border-white/12 bg-gradient-to-b from-[#0d172c] to-[#070d1a] p-5 flex flex-col justify-between gap-5 shadow-[0_18px_40px_-20px_rgba(0,0,0,0.8)]"
                    >
                      <div className={`absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r ${u.accent}`} />
                      <div
                        aria-hidden="true"
                        style={{ background: `radial-gradient(circle, ${u.glow} 0%, transparent 72%)` }}
                        className="pointer-events-none absolute -top-10 -left-10 w-44 h-44 rounded-full"
                      />

                      <div className="relative flex items-start gap-4">
                        <div className="w-16 h-16 rounded-xl bg-[#050a16] border border-white/12 flex items-center justify-center shrink-0 shadow-inner">
                          {u.icon}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                            {u.subtitle}
                          </div>
                          <div className="mt-0.5 flex items-center justify-between gap-2">
                            <h4 className="text-lg font-black uppercase tracking-tight text-white truncate">
                              {u.title}
                            </h4>
                            <span className="text-xs font-black text-cyan-300 tabular-nums shrink-0">
                              Lv.{u.level}/{MAX_UPGRADE_LEVEL}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-300/80 leading-relaxed">
                            {u.desc}
                          </p>
                        </div>
                      </div>

                      <div className="relative flex flex-col gap-3">
                        {/* Illuminated 5-Segment Power Bar */}
                        <div className="grid grid-cols-5 gap-1.5">
                          {Array.from({ length: MAX_UPGRADE_LEVEL }).map((_, i) => (
                            <span
                              key={i}
                              style={i < u.level ? { boxShadow: `0 0 10px ${u.glow}` } : undefined}
                              className={`h-2 rounded-sm ${
                                i < u.level ? `bg-gradient-to-r ${u.accent}` : 'bg-slate-800/90'
                              }`}
                            />
                          ))}
                        </div>

                        <div className="flex items-center justify-between gap-3 pt-1">
                          <div className="text-xs font-bold text-slate-300 flex items-center gap-1.5 min-w-0">
                            <span className="text-slate-500 uppercase text-[10px] tracking-wider">
                              {u.metricLabel}:
                            </span>
                            <span className="tabular-nums text-white">{u.currentStat}</span>
                            {!isMax && (
                              <>
                                <ChevronRight className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                                <span className="tabular-nums text-emerald-300">{u.nextStat}</span>
                              </>
                            )}
                          </div>

                          <button
                            type="button"
                            data-testid={`shop-upgrade-${u.kind}`}
                            disabled={isMax || !canAfford}
                            onClick={() => handleUpgradeClick(u.kind, u.level)}
                            className={`shrink-0 px-4 py-2.5 rounded-lg text-xs font-black uppercase tracking-wider transition-all whitespace-nowrap ${
                              isMax
                                ? 'bg-emerald-500/18 border border-emerald-400/50 text-emerald-300 cursor-default'
                                : canAfford
                                  ? 'bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-slate-950 shadow-[0_6px_18px_-8px_rgba(245,158,11,0.75)] cursor-pointer'
                                  : 'bg-[#12192b] border border-white/12 text-slate-400 cursor-not-allowed'
                            }`}
                          >
                            {isMax ? (
                              'Maxed Out'
                            ) : (
                              <span className="inline-flex items-center gap-1.5 tabular-nums">
                                <CoinSvgIcon className="w-3.5 h-3.5" />
                                <span>Upgrade · {cost.toLocaleString()}</span>
                              </span>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
