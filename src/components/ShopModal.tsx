import React, { useMemo, useState } from 'react';
import {
  Check,
  Footprints,
  Hand,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import {
  getHoverboardDuration,
  getMagnetDuration,
  getMultiplierDuration,
  getStartingHoverboardCharges,
  getUpgradeCost,
  MAX_UPGRADE_LEVEL,
} from '../game/economy';
import {
  BOARD_SKINS,
  getBoardSkinConfig,
  getHandsSkinConfig,
  getLegsSkinConfig,
  HANDS_SKINS,
  LEGS_SKINS,
  SHOP_RARITY_META,
  type ShopSkinCategory,
  type ShopSkinRarity,
} from '../game/shopCatalog';
import type { HandStyle, PersistentSaveData } from '../game/types';
import { CoinSvgIcon, HoverboardSvgIcon, MagnetSvgIcon, MultiplierSvgIcon } from './GameIcons';
import { Shop3DShowcase, type ShopShowcasePart } from './Shop3DShowcase';

interface ShopModalProps {
  save: PersistentSaveData;
  onUpgrade: (kind: 'magnet' | 'multiplier' | 'hoverboard') => void;
  onBuyOrEquipSkin: (
    category: ShopSkinCategory,
    skinId: string,
  ) => { success: boolean; purchased: boolean };
  onSelectHandStyle: (handStyle: HandStyle) => void;
  onClose: () => void;
}

type ShopTab = 'skins' | 'boosters';

interface UnifiedSkinCardItem {
  id: string;
  name: string;
  tagline: string;
  rarity: ShopSkinRarity;
  cost: number;
  swatchPrimary: string;
  swatchSecondary: string;
  swatchAccent: string;
}

export function ShopModal({
  save,
  onUpgrade,
  onBuyOrEquipSkin,
  onSelectHandStyle,
  onClose,
}: ShopModalProps) {
  const [activeTab, setActiveTab] = useState<ShopTab>('skins');
  const [selectedPart, setSelectedPart] = useState<ShopShowcasePart>('hands');
  const [previewSkinStyle, setPreviewSkinStyle] = useState<HandStyle>(save.handStyle ?? 'robot');
  const [previewHandsSkinId, setPreviewHandsSkinId] = useState<string>(save.equippedHandsSkin);
  const [previewLegsSkinId, setPreviewLegsSkinId] = useState<string>(save.equippedLegsSkin);
  const [previewBoardSkinId, setPreviewBoardSkinId] = useState<string>(save.equippedBoardSkin);
  const [autoSpin, setAutoSpin] = useState<boolean>(true);
  const [resetSignal, setResetSignal] = useState<number>(0);
  const [purchaseToast, setPurchaseToast] = useState<string | null>(null);

  const activeHandsSkin = useMemo(
    () => getHandsSkinConfig(previewHandsSkinId),
    [previewHandsSkinId],
  );
  const activeLegsSkin = useMemo(
    () => getLegsSkinConfig(previewLegsSkinId),
    [previewLegsSkinId],
  );
  const activeBoardSkin = useMemo(
    () => getBoardSkinConfig(previewBoardSkinId),
    [previewBoardSkinId],
  );

  const equippedHandStyle: HandStyle = save.handStyle ?? 'robot';

  const currentSkinsList: UnifiedSkinCardItem[] = useMemo(() => {
    if (selectedPart === 'hands') return HANDS_SKINS;
    if (selectedPart === 'legs') return LEGS_SKINS;
    return BOARD_SKINS;
  }, [selectedPart]);

  const activeSkinItem: UnifiedSkinCardItem = useMemo(() => {
    if (selectedPart === 'hands') return activeHandsSkin;
    if (selectedPart === 'legs') return activeLegsSkin;
    return activeBoardSkin;
  }, [selectedPart, activeHandsSkin, activeLegsSkin, activeBoardSkin]);

  const unlockedSet = useMemo(() => {
    if (selectedPart === 'hands') return new Set(save.unlockedHandsSkins);
    if (selectedPart === 'legs') return new Set(save.unlockedLegsSkins);
    return new Set(save.unlockedBoardSkins);
  }, [selectedPart, save.unlockedHandsSkins, save.unlockedLegsSkins, save.unlockedBoardSkins]);

  const equippedSkinId =
    selectedPart === 'hands'
      ? save.equippedHandsSkin
      : selectedPart === 'legs'
        ? save.equippedLegsSkin
        : save.equippedBoardSkin;

  const isSelectedSkinUnlocked =
    unlockedSet.has(activeSkinItem.id) || activeSkinItem.cost === 0;
  const isSelectedSkinEquipped =
    equippedSkinId === activeSkinItem.id &&
    (selectedPart === 'board' || equippedHandStyle === previewSkinStyle);
  const canAffordSelected = save.coins >= activeSkinItem.cost;

  const rarityMeta = SHOP_RARITY_META[activeSkinItem.rarity];

  const triggerToast = (msg: string) => {
    setPurchaseToast(msg);
    window.setTimeout(() => {
      setPurchaseToast((cur) => (cur === msg ? null : cur));
    }, 1800);
  };

  const handleSelectSkinCard = (skinId: string) => {
    if (selectedPart === 'hands') setPreviewHandsSkinId(skinId);
    else if (selectedPart === 'legs') setPreviewLegsSkinId(skinId);
    else setPreviewBoardSkinId(skinId);
  };

  const handlePrimaryAction = () => {
    if (isSelectedSkinEquipped) {
      onClose();
      return;
    }
    if (selectedPart !== 'board' && equippedHandStyle !== previewSkinStyle) {
      onSelectHandStyle(previewSkinStyle);
    }
    const res = onBuyOrEquipSkin(selectedPart, activeSkinItem.id);
    if (res.success) {
      triggerToast(
        res.purchased
          ? `UNLOCKED & EQUIPPED · ${activeSkinItem.name.toUpperCase()}`
          : `EQUIPPED · ${activeSkinItem.name.toUpperCase()}`,
      );
    }
  };

  const primaryAction = useMemo(() => {
    if (isSelectedSkinEquipped) {
      return {
        label: 'EQUIPPED',
        sublabel: 'ACTIVE IN GAMEPLAY',
        disabled: false,
        mode: 'equipped' as const,
      };
    }
    if (isSelectedSkinUnlocked) {
      return {
        label: 'EQUIP SKIN',
        sublabel: activeSkinItem.name.toUpperCase(),
        disabled: false,
        mode: 'equip' as const,
      };
    }
    if (canAffordSelected) {
      return {
        label: `BUY · ${activeSkinItem.cost.toLocaleString()} COINS`,
        sublabel: `UNLOCK ${activeSkinItem.name.toUpperCase()}`,
        disabled: false,
        mode: 'buy' as const,
      };
    }
    const needed = activeSkinItem.cost - save.coins;
    return {
      label: `LOCKED · ${activeSkinItem.cost.toLocaleString()} COINS`,
      sublabel: `NEED ${needed.toLocaleString()} MORE COINS`,
      disabled: true,
      mode: 'locked' as const,
    };
  }, [
    isSelectedSkinEquipped,
    isSelectedSkinUnlocked,
    canAffordSelected,
    activeSkinItem.cost,
    activeSkinItem.name,
    save.coins,
  ]);

  const ownedCountForCategory = useMemo(() => {
    return currentSkinsList.filter((s) => unlockedSet.has(s.id) || s.cost === 0).length;
  }, [currentSkinsList, unlockedSet]);

  const upgrades = [
    {
      kind: 'magnet' as const,
      title: 'Coin Magnet',
      desc: 'Pulls nearby coins across all 3 lanes automatically.',
      level: save.magnetLevel,
      stat: `${getMagnetDuration(save.magnetLevel).toFixed(1)}s duration`,
      icon: <MagnetSvgIcon className="w-7 h-7 shrink-0" />,
      accentBorder: 'border-cyan-400/50',
    },
    {
      kind: 'multiplier' as const,
      title: '2X Score Booster',
      desc: 'Doubles score & coin gains while active during runs.',
      level: save.multiplierLevel,
      stat: `${getMultiplierDuration(save.multiplierLevel).toFixed(1)}s duration`,
      icon: <MultiplierSvgIcon className="w-7 h-7 shrink-0" />,
      accentBorder: 'border-amber-400/50',
    },
    {
      kind: 'hoverboard' as const,
      title: 'Shield Hoverboard',
      desc: 'Absorbs 1 fatal crash & extends hoverboard duration.',
      level: save.hoverboardLevel,
      stat: `${getHoverboardDuration(save.hoverboardLevel)}s · ${getStartingHoverboardCharges(save.hoverboardLevel)} start`,
      icon: <HoverboardSvgIcon className="w-7 h-7 shrink-0" />,
      accentBorder: 'border-sky-400/50',
    },
  ];

  return (
    <div
      data-testid="shop-modal"
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#030916]/88 backdrop-blur-md p-2 sm:p-4 overflow-y-auto"
    >
      <div className="relative w-full max-w-[660px] max-h-[96vh] overflow-y-auto rounded-2xl border border-cyan-400/45 bg-gradient-to-b from-[#0b1833]/98 via-[#071126]/98 to-[#050b18]/98 shadow-[0_24px_80px_rgba(0,0,0,0.88),0_0_40px_rgba(14,165,233,0.22)] text-white">
        {/* Top Metallic Header Bar */}
        <div className="sticky top-0 z-20 flex items-center justify-between gap-2 px-4 sm:px-5 pt-3.5 pb-2.5 bg-[#081329]/95 border-b border-cyan-400/25">
          <h2
            className="text-xl sm:text-2xl font-black uppercase tracking-[0.14em] bg-gradient-to-b from-white via-slate-100 to-slate-400 bg-clip-text text-transparent drop-shadow-[0_2px_10px_rgba(56,189,248,0.35)]"
            style={{ fontStyle: 'italic' }}
          >
            ARMORY SHOP
          </h2>

          <div className="flex items-center gap-2">
            <div
              data-testid="shop-coin-balance"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0a1a36] border border-amber-400/55 shadow-[inset_0_0_12px_rgba(251,191,36,0.18)]"
            >
              <CoinSvgIcon className="w-4 h-4 shrink-0" />
              <span className="text-sm font-black text-amber-300 tabular-nums">
                {save.coins.toLocaleString()}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Shop"
              data-testid="shop-close-btn"
              className="w-9 h-9 rounded-xl bg-[#0d1d3c] hover:bg-[#162d59] border border-cyan-400/35 flex items-center justify-center text-slate-200 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Segmented Top Tabs: Skins | Boosters */}
        <div className="px-4 sm:px-5 pt-2.5">
          <div className="grid grid-cols-2 max-w-[300px] mx-auto p-1 rounded-xl bg-[#050e20] border border-cyan-500/30">
            <button
              type="button"
              onClick={() => setActiveTab('skins')}
              aria-pressed={activeTab === 'skins'}
              className={`py-1.5 rounded-lg text-xs sm:text-sm font-extrabold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === 'skins'
                  ? 'bg-gradient-to-b from-cyan-400/35 to-blue-600/30 text-white border border-cyan-300/75 shadow-[0_0_16px_rgba(34,211,238,0.35)]'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              3D Skins (30)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('boosters')}
              aria-pressed={activeTab === 'boosters'}
              className={`py-1.5 rounded-lg text-xs sm:text-sm font-extrabold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === 'boosters'
                  ? 'bg-gradient-to-b from-cyan-400/35 to-blue-600/30 text-white border border-cyan-300/75 shadow-[0_0_16px_rgba(34,211,238,0.35)]'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              Boosters
            </button>
          </div>
        </div>

        {activeTab === 'skins' ? (
          <div className="px-3.5 sm:px-5 pt-2.5 pb-4 flex flex-col gap-3">
            {/* Hero 3D Interactive 360° Turntable Showcase */}
            <div className="relative rounded-2xl border border-cyan-400/45 bg-gradient-to-b from-[#0a1c3d]/95 via-[#071530]/95 to-[#050d20]/95 overflow-hidden shadow-[inset_0_0_38px_rgba(14,165,233,0.18)]">
              {/* Top-left Active Skin Name + Rarity + Coin Cost Badge */}
              <div className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3 z-10 pointer-events-none max-w-[66%] bg-[#061124]/88 border border-cyan-400/45 rounded-xl px-2.5 py-1.5 sm:px-3 sm:py-2 shadow-[0_8px_24px_rgba(0,0,0,0.65)]">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span
                    className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider border ${rarityMeta.bgClass} ${rarityMeta.textClass} ${rarityMeta.borderClass}`}
                  >
                    {rarityMeta.label}
                  </span>
                  <span className="text-[9px] font-extrabold uppercase tracking-widest text-cyan-300">
                    {selectedPart === 'hands'
                      ? 'HANDS WEAR'
                      : selectedPart === 'legs'
                        ? 'LEGS GEAR'
                        : 'HOVERBOARD'}
                  </span>
                </div>
                <div
                  data-testid="shop-preview-skin-name"
                  className="text-sm sm:text-base font-black uppercase tracking-wide text-white leading-tight mt-0.5"
                >
                  {activeSkinItem.name}
                </div>
                <div className="text-[10px] text-slate-300/90 leading-snug">
                  {activeSkinItem.tagline}
                </div>
                <div className="mt-1 flex items-center gap-1.5">
                  {isSelectedSkinEquipped ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/60 text-emerald-300 text-[9px] font-black uppercase tracking-wider">
                      <Check className="w-3 h-3" /> Equipped
                    </span>
                  ) : isSelectedSkinUnlocked ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 text-[9px] font-black uppercase tracking-wider">
                      Owned
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/60 text-amber-300 text-[10px] font-black tabular-nums">
                      <CoinSvgIcon className="w-3 h-3" />
                      {activeSkinItem.cost.toLocaleString()} COINS
                    </span>
                  )}
                </div>
              </div>

              {/* Top-right 360° Auto-Spin & Reset Controls */}
              <div className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3 z-10 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setAutoSpin((s) => !s)}
                  aria-label={autoSpin ? 'Pause 360 spin' : 'Resume 360 spin'}
                  title={autoSpin ? 'Pause Auto-Spin' : 'Resume Auto-Spin'}
                  className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-[#07152e]/90 hover:bg-[#0e2652] border border-cyan-400/45 text-[10px] font-extrabold uppercase tracking-wider text-cyan-200 cursor-pointer"
                >
                  {autoSpin ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                  <span className="hidden sm:inline">{autoSpin ? 'Spin' : 'Hold'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setResetSignal((n) => n + 1)}
                  aria-label="Reset 3D angle"
                  title="Reset 3D View"
                  className="p-1.5 rounded-lg bg-[#07152e]/90 hover:bg-[#0e2652] border border-cyan-400/45 text-cyan-200 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Purchase Confirmation Toast inside 3D Stage */}
              {purchaseToast && (
                <div
                  data-testid="shop-purchase-toast"
                  className="absolute bottom-9 left-1/2 -translate-x-1/2 z-20 px-3.5 py-1.5 rounded-full bg-emerald-500/95 border border-emerald-200 text-slate-950 text-[11px] font-black uppercase tracking-wider shadow-[0_0_24px_rgba(16,185,129,0.75)] whitespace-nowrap"
                >
                  {purchaseToast}
                </div>
              )}

              {/* Live Three.js 360° Orbit Viewer */}
              <div className="h-[225px] sm:h-[255px] w-full">
                <Shop3DShowcase
                  part={selectedPart}
                  skinStyle={previewSkinStyle}
                  handsSkin={activeHandsSkin}
                  legsSkin={activeLegsSkin}
                  boardSkin={activeBoardSkin}
                  autoSpin={autoSpin}
                  resetSignal={resetSignal}
                  onUserDragStart={() => setAutoSpin(false)}
                />
              </div>
            </div>

            {/* Category Selector Row: Hands Skin (10) | Legs Skin (10) | Hoverboard (10) */}
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  {
                    id: 'hands' as ShopShowcasePart,
                    title: 'Hands Clothes',
                    count: `${save.unlockedHandsSkins.length}/10`,
                    icon: <Hand className="w-4 h-4 text-cyan-300" />,
                  },
                  {
                    id: 'legs' as ShopShowcasePart,
                    title: 'Legs Skin',
                    count: `${save.unlockedLegsSkins.length}/10`,
                    icon: <Footprints className="w-4 h-4 text-sky-300" />,
                  },
                  {
                    id: 'board' as ShopShowcasePart,
                    title: 'Hoverboard',
                    count: `${save.unlockedBoardSkins.length}/10`,
                    icon: <HoverboardSvgIcon className="w-5 h-5" />,
                  },
                ] as const
              ).map((cat) => {
                const active = selectedPart === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    data-testid={`shop-cat-${cat.id}`}
                    onClick={() => setSelectedPart(cat.id)}
                    aria-pressed={active}
                    className={`flex items-center justify-center sm:justify-start gap-2 rounded-xl px-2.5 py-2 border transition-all cursor-pointer ${
                      active
                        ? 'bg-gradient-to-b from-[#0f2c59] to-[#081938] border-cyan-300 shadow-[0_0_16px_rgba(34,211,238,0.28)]'
                        : 'bg-[#08152e]/90 border-cyan-400/25 hover:border-cyan-400/55'
                    }`}
                  >
                    <span className="w-8 h-8 rounded-lg bg-[#051024] border border-cyan-400/35 flex items-center justify-center shrink-0">
                      {cat.icon}
                    </span>
                    <div className="text-left min-w-0">
                      <div className="text-[11px] sm:text-xs font-black uppercase tracking-wide text-white truncate">
                        {cat.title}
                      </div>
                      <div className="text-[10px] font-bold uppercase text-cyan-300/90 tabular-nums">
                        {cat.count} Owned
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Rig Style Toggle (Robot Armor vs Human Wear) + Owned Counter */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="text-[11px] font-black uppercase tracking-wider text-slate-300">
                {selectedPart === 'hands'
                  ? '10 Hands Wear & Clothes Skins'
                  : selectedPart === 'legs'
                    ? '10 Legs & Footwear Skins'
                    : '10 Hoverboard Deck Skins'}{' '}
                <span className="text-cyan-300">({ownedCountForCategory}/10)</span>
              </div>

              {selectedPart !== 'board' && (
                <div className="inline-flex p-0.5 rounded-lg bg-[#050e20] border border-cyan-400/30">
                  {(
                    [
                      { id: 'robot' as HandStyle, label: 'Robot Rig' },
                      { id: 'human' as HandStyle, label: 'Human Rig' },
                    ] as const
                  ).map((rig) => (
                    <button
                      key={rig.id}
                      type="button"
                      onClick={() => {
                        setPreviewSkinStyle(rig.id);
                        onSelectHandStyle(rig.id);
                      }}
                      className={`px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer inline-flex items-center gap-1 ${
                        previewSkinStyle === rig.id
                          ? 'bg-cyan-400/25 text-cyan-200 border border-cyan-300/60'
                          : 'text-slate-400 hover:text-slate-200 border border-transparent'
                      }`}
                    >
                      <Sparkles className="w-3 h-3" />
                      {rig.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 10-Skin Professional Armory Grid (Buy with Coins + Instant 3D Preview) */}
            <div
              data-testid={`shop-skins-grid-${selectedPart}`}
              className="grid grid-cols-2 sm:grid-cols-5 gap-2 max-h-[320px] sm:max-h-none overflow-y-auto pr-0.5"
            >
              {currentSkinsList.map((skin) => {
                const isOwned = unlockedSet.has(skin.id) || skin.cost === 0;
                const isEquipped = equippedSkinId === skin.id;
                const isSelected = activeSkinItem.id === skin.id;
                const rMeta = SHOP_RARITY_META[skin.rarity];

                return (
                  <button
                    key={skin.id}
                    type="button"
                    data-testid={`shop-skin-card-${selectedPart}-${skin.id}`}
                    onClick={() => handleSelectSkinCard(skin.id)}
                    className={`relative flex flex-col justify-between gap-1 rounded-xl p-2 border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-gradient-to-b from-[#112c59] to-[#091836] border-amber-300 ring-1 ring-amber-300/60 shadow-[0_0_16px_rgba(251,191,36,0.28)]'
                        : 'bg-[#07132a]/92 border-cyan-400/25 hover:border-cyan-300/60'
                    }`}
                  >
                    {/* Top Row: Rarity Tag + Lock/Check Indicator */}
                    <div className="flex items-center justify-between gap-1 w-full">
                      <span
                        className={`px-1 py-0.5 rounded text-[8px] font-black uppercase tracking-wider border leading-none ${rMeta.bgClass} ${rMeta.textClass} ${rMeta.borderClass}`}
                      >
                        {rMeta.shortLabel}
                      </span>
                      {isEquipped ? (
                        <span className="w-4 h-4 rounded-full bg-emerald-400 text-slate-950 flex items-center justify-center">
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </span>
                      ) : !isOwned ? (
                        <Lock className="w-3 h-3 text-slate-400" />
                      ) : null}
                    </div>

                    {/* Dual-Tone 3D Swatch Crest */}
                    <div className="flex items-center justify-center py-0.5">
                      <div
                        className="relative w-10 h-10 rounded-xl border-2 border-white/25 overflow-hidden shadow-inner"
                        style={{
                          background: `linear-gradient(135deg, ${skin.swatchPrimary} 0%, ${skin.swatchPrimary} 52%, ${skin.swatchSecondary} 52%, ${skin.swatchSecondary} 100%)`,
                          boxShadow: `0 0 12px ${skin.swatchAccent}44`,
                        }}
                      >
                        <span
                          className="absolute bottom-1 right-1 w-2.5 h-2.5 rounded-full border border-white/75"
                          style={{
                            backgroundColor: skin.swatchAccent,
                            boxShadow: `0 0 8px ${skin.swatchAccent}`,
                          }}
                        />
                      </div>
                    </div>

                    {/* Skin Name + Price/Owned Footer */}
                    <div className="w-full min-w-0">
                      <div className="text-[11px] font-black uppercase tracking-tight text-white truncate">
                        {skin.name}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1 text-[10px] font-extrabold uppercase tabular-nums">
                        {isEquipped ? (
                          <span className="text-emerald-300">Equipped</span>
                        ) : isOwned ? (
                          <span className="text-cyan-300">Owned</span>
                        ) : (
                          <span
                            className={`inline-flex items-center gap-1 ${
                              save.coins >= skin.cost ? 'text-amber-300' : 'text-rose-300/90'
                            }`}
                          >
                            <CoinSvgIcon className="w-3 h-3 shrink-0" />
                            {skin.cost.toLocaleString()}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Bottom Twin Action Footer */}
            <div className="grid grid-cols-2 gap-2.5 pt-0.5">
              <button
                type="button"
                onClick={() => setResetSignal((n) => n + 1)}
                className="flex flex-col items-center justify-center py-2.5 px-3 rounded-xl bg-gradient-to-b from-[#1e2f4d] to-[#0e192e] hover:from-[#273d63] hover:to-[#13223d] border border-slate-400/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] transition-all cursor-pointer"
              >
                <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-white">
                  RESET VIEW
                </span>
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-300">
                  360° TURNTABLE
                </span>
              </button>

              <button
                type="button"
                data-testid="shop-primary-cta"
                disabled={primaryAction.disabled}
                onClick={handlePrimaryAction}
                className={`flex flex-col items-center justify-center py-2.5 px-3 rounded-xl border-2 transition-all ${
                  primaryAction.disabled
                    ? 'bg-slate-800/80 border-slate-600/60 text-slate-400 cursor-not-allowed'
                    : primaryAction.mode === 'buy'
                      ? 'bg-gradient-to-b from-amber-400 via-amber-500 to-orange-600 hover:brightness-110 border-amber-200 shadow-[0_0_24px_rgba(251,191,36,0.48)] text-slate-950 cursor-pointer'
                      : 'bg-gradient-to-b from-[#0b6ea8] via-[#074d80] to-[#052d52] hover:from-[#0e82c4] hover:to-[#073a69] border-amber-300 shadow-[0_0_22px_rgba(251,191,36,0.34),inset_0_0_14px_rgba(34,211,238,0.45)] text-white cursor-pointer'
                }`}
              >
                <span className="text-xs sm:text-sm font-black uppercase tracking-wider inline-flex items-center gap-1.5">
                  {primaryAction.mode === 'buy' && <CoinSvgIcon className="w-4 h-4 shrink-0" />}
                  {primaryAction.label}
                </span>
                <span
                  className={`text-[10px] font-extrabold uppercase tracking-widest ${
                    primaryAction.mode === 'buy' ? 'text-slate-900' : 'text-amber-200/95'
                  }`}
                >
                  {primaryAction.sublabel}
                </span>
              </button>
            </div>
          </div>
        ) : (
          /* Boosters Tab: Existing Power-Up Upgrades */
          <div className="px-4 sm:px-5 pt-3.5 pb-5 flex flex-col gap-3">
            {upgrades.map((u) => {
              const isMax = u.level >= MAX_UPGRADE_LEVEL;
              const cost = getUpgradeCost(u.kind, u.level);
              const canAfford = save.coins >= cost;
              return (
                <div
                  key={u.kind}
                  className={`flex items-center justify-between gap-3 rounded-xl bg-[#07152e]/95 border ${u.accentBorder} p-3.5 shadow-[0_6px_22px_rgba(0,0,0,0.4)]`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-xl bg-[#051024] border border-cyan-400/35 flex items-center justify-center shrink-0">
                      {u.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-black uppercase tracking-wide text-white truncate">
                          {u.title}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/45 text-[10px] font-black text-cyan-200 tabular-nums">
                          LV {u.level}/{MAX_UPGRADE_LEVEL}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300/85 mt-0.5">{u.desc}</p>
                      <div className="text-[11px] font-bold text-amber-300 mt-1">{u.stat}</div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isMax || !canAfford}
                    onClick={() => onUpgrade(u.kind)}
                    className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider border transition-all ${
                      isMax
                        ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300 cursor-default'
                        : canAfford
                          ? 'bg-gradient-to-b from-amber-400 to-amber-500 hover:brightness-110 border-amber-200 text-slate-950 shadow-[0_0_16px_rgba(251,191,36,0.35)] cursor-pointer'
                          : 'bg-slate-800/80 border-slate-600/60 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {isMax ? (
                      'MAXED'
                    ) : (
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <CoinSvgIcon className="w-3.5 h-3.5" />
                        {cost}
                      </span>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
