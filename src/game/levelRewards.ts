import type { AvatarFrameConfig, AvatarItemConfig } from './avatarCatalog';
import type { ShopSkinRarity } from './shopCatalog';

export interface LevelExclusiveAvatarConfig extends AvatarItemConfig {
  unlockLevel: number;
  levelExclusive: true;
}

export interface LevelExclusiveFrameConfig extends AvatarFrameConfig {
  unlockLevel: number;
  levelExclusive: true;
}

export type LevelRewardKind = 'avatar' | 'frame' | 'coins';

export interface LevelUpRewardItem {
  level: number;
  kind: LevelRewardKind;
  rarity: ShopSkinRarity;
  title: string;
  subtitle: string;
  accentHex: string;
  avatar?: LevelExclusiveAvatarConfig;
  frame?: LevelExclusiveFrameConfig;
  coinAmount?: number;
}

/**
 * 12 Brand-New Exclusive Level-Up Runner Avatars.
 * Strictly NOT sold in the Shop — only unlockable by leveling up!
 */
export const LEVEL_EXCLUSIVE_AVATARS: readonly LevelExclusiveAvatarConfig[] = [
  {
    id: 'lvl_avatar_01',
    unlockLevel: 2,
    levelExclusive: true,
    name: 'Metro Phantom',
    tagline: 'Level 2 Exclusive · Emerald Rooftop Visor',
    rarity: 'rare',
    cost: 0,
    imageUrl: './assets/avatars/lvl_avatar_01.jpg',
    accentHex: '#34d399',
  },
  {
    id: 'lvl_avatar_02',
    unlockLevel: 5,
    levelExclusive: true,
    name: 'Aero Pulse',
    tagline: 'Level 5 Exclusive · Platinum Speedrunner',
    rarity: 'epic',
    cost: 0,
    imageUrl: './assets/avatars/lvl_avatar_02.jpg',
    accentHex: '#22d3ee',
  },
  {
    id: 'lvl_avatar_03',
    unlockLevel: 8,
    levelExclusive: true,
    name: 'Gilded Ronin',
    tagline: 'Level 8 Exclusive · Gunmetal Amber Helm',
    rarity: 'epic',
    cost: 0,
    imageUrl: './assets/avatars/lvl_avatar_03.jpg',
    accentHex: '#f59e0b',
  },
  {
    id: 'lvl_avatar_04',
    unlockLevel: 11,
    levelExclusive: true,
    name: 'Glacier Vanguard',
    tagline: 'Level 11 Exclusive · Alpine Cryo Hood',
    rarity: 'legendary',
    cost: 0,
    imageUrl: './assets/avatars/lvl_avatar_04.jpg',
    accentHex: '#7dd3fc',
  },
  {
    id: 'lvl_avatar_05',
    unlockLevel: 14,
    levelExclusive: true,
    name: 'Pearl Valkyrie',
    tagline: 'Level 14 Exclusive · Rose-Gold Flight Wing',
    rarity: 'legendary',
    cost: 0,
    imageUrl: './assets/avatars/lvl_avatar_05.jpg',
    accentHex: '#fda4af',
  },
  {
    id: 'lvl_avatar_06',
    unlockLevel: 17,
    levelExclusive: true,
    name: 'Nocturne Panther',
    tagline: 'Level 17 Exclusive · Carbon Violet Stealth',
    rarity: 'legendary',
    cost: 0,
    imageUrl: './assets/avatars/lvl_avatar_06.jpg',
    accentHex: '#c084fc',
  },
  {
    id: 'lvl_avatar_07',
    unlockLevel: 20,
    levelExclusive: true,
    name: 'Basalt Titan',
    tagline: 'Level 20 Exclusive · Molten Core Gladiator',
    rarity: 'mythic',
    cost: 0,
    imageUrl: './assets/avatars/lvl_avatar_07.jpg',
    accentHex: '#fb923c',
  },
  {
    id: 'lvl_avatar_08',
    unlockLevel: 23,
    levelExclusive: true,
    name: 'Crimson Shogun',
    tagline: 'Level 23 Exclusive · Lacquer Kabuto Legend',
    rarity: 'mythic',
    cost: 0,
    imageUrl: './assets/avatars/lvl_avatar_08.jpg',
    accentHex: '#f43f5e',
  },
  {
    id: 'lvl_avatar_09',
    unlockLevel: 26,
    levelExclusive: true,
    name: 'Solar Monarch',
    tagline: 'Level 26 Exclusive · 24K Obsidian Crown',
    rarity: 'mythic',
    cost: 0,
    imageUrl: './assets/avatars/lvl_avatar_09.jpg',
    accentHex: '#facc15',
  },
  {
    id: 'lvl_avatar_10',
    unlockLevel: 29,
    levelExclusive: true,
    name: 'Astral Weaver',
    tagline: 'Level 29 Exclusive · Starlight Prism Hood',
    rarity: 'mythic',
    cost: 0,
    imageUrl: './assets/avatars/lvl_avatar_10.jpg',
    accentHex: '#a5b4fc',
  },
  {
    id: 'lvl_avatar_11',
    unlockLevel: 32,
    levelExclusive: true,
    name: 'Jade Wyrm',
    tagline: 'Level 32 Exclusive · Dragon-Scale Racer',
    rarity: 'mythic',
    cost: 0,
    imageUrl: './assets/avatars/lvl_avatar_11.jpg',
    accentHex: '#10b981',
  },
  {
    id: 'lvl_avatar_12',
    unlockLevel: 35,
    levelExclusive: true,
    name: 'Horizon Mirror',
    tagline: 'Level 35 Exclusive · Omega Holo Chrome',
    rarity: 'mythic',
    cost: 0,
    imageUrl: './assets/avatars/lvl_avatar_12.jpg',
    accentHex: '#67e8f9',
  },
];

/**
 * 12 Brand-New Exclusive Level-Up Avatar Frames.
 * Strictly NOT sold in the Shop — only unlockable by leveling up!
 */
export const LEVEL_EXCLUSIVE_FRAMES: readonly LevelExclusiveFrameConfig[] = [
  {
    id: 'lvl_frame_01',
    unlockLevel: 4,
    levelExclusive: true,
    name: 'Velocity Alloy',
    tagline: 'Level 4 Exclusive · Brushed Emerald Rim',
    rarity: 'rare',
    cost: 0,
    primaryHex: '#34d399',
    secondaryHex: '#064e3b',
    accentHex: '#d1fae5',
    glowRgba: 'rgba(52,211,153,0.58)',
    motif: 'aero_fins',
  },
  {
    id: 'lvl_frame_02',
    unlockLevel: 7,
    levelExclusive: true,
    name: 'Solar Meridian',
    tagline: 'Level 7 Exclusive · Forged Amber Chevrons',
    rarity: 'epic',
    cost: 0,
    primaryHex: '#fbbf24',
    secondaryHex: '#78350f',
    accentHex: '#fef3c7',
    glowRgba: 'rgba(251,191,36,0.62)',
    motif: 'amber_chevrons',
  },
  {
    id: 'lvl_frame_03',
    unlockLevel: 10,
    levelExclusive: true,
    name: 'Sapphire Apex',
    tagline: 'Level 10 Exclusive · Glacier Crest Halo',
    rarity: 'legendary',
    cost: 0,
    primaryHex: '#38bdf8',
    secondaryHex: '#1e3a8a',
    accentHex: '#e0f2fe',
    glowRgba: 'rgba(56,189,248,0.66)',
    motif: 'glacier_spire',
  },
  {
    id: 'lvl_frame_04',
    unlockLevel: 13,
    levelExclusive: true,
    name: 'Crimson Overlord',
    tagline: 'Level 13 Exclusive · Sovereign Ruby Blade',
    rarity: 'legendary',
    cost: 0,
    primaryHex: '#f43f5e',
    secondaryHex: '#4c0519',
    accentHex: '#ffe4e6',
    glowRgba: 'rgba(244,63,94,0.68)',
    motif: 'crimson_sovereign',
  },
  {
    id: 'lvl_frame_05',
    unlockLevel: 16,
    levelExclusive: true,
    name: 'Emerald Zenith',
    tagline: 'Level 16 Exclusive · Imperial Mint Crest',
    rarity: 'legendary',
    cost: 0,
    primaryHex: '#10b981',
    secondaryHex: '#022c22',
    accentHex: '#6ee7b7',
    glowRgba: 'rgba(16,185,129,0.68)',
    motif: 'royal_laurel',
  },
  {
    id: 'lvl_frame_06',
    unlockLevel: 19,
    levelExclusive: true,
    name: 'Obsidian Monarch',
    tagline: 'Level 19 Exclusive · Violet Rift Filigree',
    rarity: 'mythic',
    cost: 0,
    primaryHex: '#c084fc',
    secondaryHex: '#2e1065',
    accentHex: '#f3e8ff',
    glowRgba: 'rgba(192,132,252,0.72)',
    motif: 'obsidian_filigree',
  },
  {
    id: 'lvl_frame_07',
    unlockLevel: 22,
    levelExclusive: true,
    name: 'Ignis Crown',
    tagline: 'Level 22 Exclusive · Molten Copper Spires',
    rarity: 'mythic',
    cost: 0,
    primaryHex: '#fb923c',
    secondaryHex: '#431407',
    accentHex: '#ffedd5',
    glowRgba: 'rgba(251,146,60,0.72)',
    motif: 'inferno_horns',
  },
  {
    id: 'lvl_frame_08',
    unlockLevel: 25,
    levelExclusive: true,
    name: 'Ronin Eclipse',
    tagline: 'Level 25 Exclusive · Silver Kabuto Halo',
    rarity: 'mythic',
    cost: 0,
    primaryHex: '#e2e8f0',
    secondaryHex: '#1e293b',
    accentHex: '#38bdf8',
    glowRgba: 'rgba(148,163,184,0.74)',
    motif: 'phantom_eclipse',
  },
  {
    id: 'lvl_frame_09',
    unlockLevel: 28,
    levelExclusive: true,
    name: 'Golden Sovereign',
    tagline: 'Level 28 Exclusive · 24K Eternal Laurel',
    rarity: 'mythic',
    cost: 0,
    primaryHex: '#facc15',
    secondaryHex: '#451a03',
    accentHex: '#fef9c3',
    glowRgba: 'rgba(250,204,21,0.78)',
    motif: 'apex_crown',
  },
  {
    id: 'lvl_frame_10',
    unlockLevel: 31,
    levelExclusive: true,
    name: 'Astral Prism',
    tagline: 'Level 31 Exclusive · Celestial Starlight',
    rarity: 'mythic',
    cost: 0,
    primaryHex: '#818cf8',
    secondaryHex: '#1e1b4b',
    accentHex: '#c7d2fe',
    glowRgba: 'rgba(129,140,248,0.76)',
    motif: 'celestial_halo',
  },
  {
    id: 'lvl_frame_11',
    unlockLevel: 34,
    levelExclusive: true,
    name: 'Wyrm Citadel',
    tagline: 'Level 34 Exclusive · Scaled Emerald Relic',
    rarity: 'mythic',
    cost: 0,
    primaryHex: '#2dd4bf',
    secondaryHex: '#042f2e',
    accentHex: '#ccfbf1',
    glowRgba: 'rgba(45,212,191,0.76)',
    motif: 'dragon_scale',
  },
  {
    id: 'lvl_frame_12',
    unlockLevel: 37,
    levelExclusive: true,
    name: 'Omega Horizon',
    tagline: 'Level 37 Exclusive · Iridescent Mythic Ring',
    rarity: 'mythic',
    cost: 0,
    primaryHex: '#67e8f9',
    secondaryHex: '#3b0764',
    accentHex: '#fde047',
    glowRgba: 'rgba(103,232,249,0.82)',
    motif: 'astral_sovereign',
  },
];

const COIN_MILESTONES: Record<number, { amount: number; rarity: ShopSkinRarity; title: string }> = {
  3: { amount: 750, rarity: 'rare', title: 'Rookie Coin Cache' },
  6: { amount: 1250, rarity: 'rare', title: 'Express Coin Vault' },
  9: { amount: 2000, rarity: 'epic', title: 'Turbo Gold Reserve' },
  12: { amount: 3000, rarity: 'epic', title: 'Vanguard Treasury' },
  15: { amount: 4500, rarity: 'legendary', title: 'Apex Bullion Drop' },
  18: { amount: 6000, rarity: 'legendary', title: 'Skyline Gold Chest' },
  21: { amount: 7500, rarity: 'legendary', title: 'Titan Coin Reserve' },
  24: { amount: 9000, rarity: 'mythic', title: 'Imperial Gold Crate' },
  27: { amount: 11000, rarity: 'mythic', title: 'Sovereign Bullion' },
  30: { amount: 13500, rarity: 'mythic', title: 'Monarch Coin Vault' },
  33: { amount: 16000, rarity: 'mythic', title: 'Astral Fortune Drop' },
  36: { amount: 20000, rarity: 'mythic', title: 'Omega Legend Treasury' },
};

const AVATAR_BY_LEVEL = new Map(LEVEL_EXCLUSIVE_AVATARS.map((a) => [a.unlockLevel, a]));
const FRAME_BY_LEVEL = new Map(LEVEL_EXCLUSIVE_FRAMES.map((f) => [f.unlockLevel, f]));
const AVATAR_BY_ID = new Map(LEVEL_EXCLUSIVE_AVATARS.map((a) => [a.id, a]));
const FRAME_BY_ID = new Map(LEVEL_EXCLUSIVE_FRAMES.map((f) => [f.id, f]));

export function getLevelExclusiveAvatarById(id: string | undefined): LevelExclusiveAvatarConfig | undefined {
  return id ? AVATAR_BY_ID.get(id) : undefined;
}

export function getLevelExclusiveFrameById(id: string | undefined): LevelExclusiveFrameConfig | undefined {
  return id ? FRAME_BY_ID.get(id) : undefined;
}

export function isLevelExclusiveAvatarId(id: string | undefined): boolean {
  return Boolean(id && AVATAR_BY_ID.has(id));
}

export function isLevelExclusiveFrameId(id: string | undefined): boolean {
  return Boolean(id && FRAME_BY_ID.has(id));
}

/**
 * Resolves the unique rotating reward for any Career Level >= 2:
 * - Exclusive Level-Up Avatar (NOT in Shop) -> Coins Vault -> Exclusive Level-Up Frame (NOT in Shop)
 */
export function resolveRewardForLevel(level: number): LevelUpRewardItem {
  const safeLv = Math.max(2, Math.floor(level));
  const avatar = AVATAR_BY_LEVEL.get(safeLv);
  if (avatar) {
    return {
      level: safeLv,
      kind: 'avatar',
      rarity: avatar.rarity,
      title: avatar.name,
      subtitle: 'Exclusive Level-Up Avatar · Not in Shop',
      accentHex: avatar.accentHex,
      avatar,
    };
  }
  const frame = FRAME_BY_LEVEL.get(safeLv);
  if (frame) {
    return {
      level: safeLv,
      kind: 'frame',
      rarity: frame.rarity,
      title: frame.name,
      subtitle: 'Exclusive Level-Up Frame · Not in Shop',
      accentHex: frame.primaryHex,
      frame,
    };
  }
  const presetCoin = COIN_MILESTONES[safeLv];
  const amount = presetCoin ? presetCoin.amount : Math.round((safeLv * 450) / 50) * 50;
  return {
    level: safeLv,
    kind: 'coins',
    rarity: presetCoin ? presetCoin.rarity : 'mythic',
    title: presetCoin ? presetCoin.title : `Level ${safeLv} Gold Vault`,
    subtitle: `+${amount.toLocaleString()} Bonus Coins Credited`,
    accentHex: '#facc15',
    coinAmount: amount,
  };
}
