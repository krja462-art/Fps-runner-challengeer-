export type ShopSkinCategory = 'hands' | 'legs' | 'board';

export type ShopSkinRarity = 'standard' | 'rare' | 'epic' | 'legendary' | 'mythic';

export interface RarityBadgeMeta {
  label: string;
  shortLabel: string;
  textClass: string;
  bgClass: string;
  borderClass: string;
  accentHex: string;
}

export const SHOP_RARITY_META: Record<ShopSkinRarity, RarityBadgeMeta> = {
  standard: {
    label: 'STANDARD',
    shortLabel: 'STD',
    textClass: 'text-slate-200',
    bgClass: 'bg-slate-700/80',
    borderClass: 'border-slate-500/70',
    accentHex: '#94a3b8',
  },
  rare: {
    label: 'RARE',
    shortLabel: 'RARE',
    textClass: 'text-cyan-200',
    bgClass: 'bg-cyan-500/20',
    borderClass: 'border-cyan-400/75',
    accentHex: '#22d3ee',
  },
  epic: {
    label: 'EPIC',
    shortLabel: 'EPIC',
    textClass: 'text-fuchsia-200',
    bgClass: 'bg-fuchsia-500/20',
    borderClass: 'border-fuchsia-400/75',
    accentHex: '#e879f9',
  },
  legendary: {
    label: 'LEGENDARY',
    shortLabel: 'LEGEND',
    textClass: 'text-amber-200',
    bgClass: 'bg-amber-500/20',
    borderClass: 'border-amber-400/85',
    accentHex: '#facc15',
  },
  mythic: {
    label: 'MYTHIC',
    shortLabel: 'MYTHIC',
    textClass: 'text-emerald-200',
    bgClass: 'bg-gradient-to-r from-cyan-500/30 via-amber-400/30 to-emerald-500/30',
    borderClass: 'border-amber-300',
    accentHex: '#34d399',
  },
};

export interface HandsSkinConfig {
  id: string;
  name: string;
  tagline: string;
  rarity: ShopSkinRarity;
  cost: number;
  /** Primary jacket sleeve / exo-armor plate color */
  sleeveHex: number;
  /** Knit cuff / inner mechanical chassis frame color */
  cuffHex: number;
  /** Accent trim / watch case / titanium-brass joint collar color */
  trimHex: number;
  /** Luminous cyber LED strip & smartwatch glow color */
  ledHex: number;
  /** Material surface finish tuning */
  roughness: number;
  metalness: number;
  /** CSS colors for crisp Shop UI swatches */
  swatchPrimary: string;
  swatchSecondary: string;
  swatchAccent: string;
}

export interface LegsSkinConfig {
  id: string;
  name: string;
  tagline: string;
  rarity: ShopSkinRarity;
  cost: number;
  /** Joggers fabric / robot thigh-shin armor primary color */
  pantsHex: number;
  /** Overlay patches / mechanical frame secondary color */
  overlayHex: number;
  /** Sneaker upper / exo-boot shell color */
  bootHex: number;
  /** Midsole foam / chrome hydraulic accent color */
  soleHex: number;
  /** Neon reflective piping / air-pod / shin LED glow color */
  ledHex: number;
  /** CSS colors for Shop UI swatches */
  swatchPrimary: string;
  swatchSecondary: string;
  swatchAccent: string;
}

export interface BoardSkinConfig {
  id: string;
  name: string;
  tagline: string;
  rarity: ShopSkinRarity;
  cost: number;
  /** Deck wood/composite outer body color */
  deckHex: number;
  /** Matte top grip tape surface color */
  gripHex: number;
  /** Edge rails, stance cleats & metallic trim color */
  railHex: number;
  /** Footpad accent color */
  footpadHex: number;
  /** Primary neon thruster & center spine glow hex */
  primaryHex: number;
  /** Secondary plasma spark & gradient hex */
  secondaryHex: number;
  /** CSS colors for Shop UI & HUD */
  cssColor: string;
  cssGlow: string;
  swatchPrimary: string;
  swatchSecondary: string;
  swatchAccent: string;
}

export const DEFAULT_HANDS_SKIN_ID = 'cyber_stealth';
export const DEFAULT_LEGS_SKIN_ID = 'metro_runner';
export const DEFAULT_BOARD_SKIN_ID = 'cyan_pulse';

/**
 * 10 Professional Hands Wear / Clothes & Exo-Gauntlet Skins
 */
export const HANDS_SKINS: HandsSkinConfig[] = [
  {
    id: 'cyber_stealth',
    name: 'Prism Vanguard',
    tagline: 'Colorful Cobalt-Crimson Exo Armor · 24K Gold & Cyan Core',
    rarity: 'standard',
    cost: 0,
    sleeveHex: 0xffffff,
    cuffHex: 0x111827,
    trimHex: 0xfbbf24,
    ledHex: 0x00f0ff,
    roughness: 0.18,
    metalness: 0.88,
    swatchPrimary: '#0284c7',
    swatchSecondary: '#f43f5e',
    swatchAccent: '#fbbf24',
  },
  {
    id: 'crimson_viper',
    name: 'Crimson Viper',
    tagline: 'Scarlet Moto Bomber · Ruby Trim',
    rarity: 'rare',
    cost: 100,
    sleeveHex: 0x991b1b,
    cuffHex: 0x18181b,
    trimHex: 0xfca5a5,
    ledHex: 0xf43f5e,
    roughness: 0.48,
    metalness: 0.3,
    swatchPrimary: '#b91c1c',
    swatchSecondary: '#18181b',
    swatchAccent: '#fb7185',
  },
  {
    id: 'gold_sovereign',
    name: 'Gold Sovereign',
    tagline: 'Obsidian Tailored Coat · 24K Gold',
    rarity: 'rare',
    cost: 220,
    sleeveHex: 0x171c28,
    cuffHex: 0x272017,
    trimHex: 0xfacc15,
    ledHex: 0xfbbf24,
    roughness: 0.34,
    metalness: 0.58,
    swatchPrimary: '#1e2433',
    swatchSecondary: '#ca8a04',
    swatchAccent: '#fde047',
  },
  {
    id: 'arctic_phantom',
    name: 'Arctic Phantom',
    tagline: 'Glacier White Shell · Frost Chrome',
    rarity: 'rare',
    cost: 360,
    sleeveHex: 0xe2e8f0,
    cuffHex: 0x334155,
    trimHex: 0x93c5fd,
    ledHex: 0x38bdf8,
    roughness: 0.38,
    metalness: 0.42,
    swatchPrimary: '#e2e8f0',
    swatchSecondary: '#475569',
    swatchAccent: '#38bdf8',
  },
  {
    id: 'emerald_ronin',
    name: 'Emerald Ronin',
    tagline: 'Jade Ballistic Weave · Mint Core',
    rarity: 'epic',
    cost: 520,
    sleeveHex: 0x065f46,
    cuffHex: 0x0f1f1c,
    trimHex: 0x6ee7b7,
    ledHex: 0x10b981,
    roughness: 0.44,
    metalness: 0.38,
    swatchPrimary: '#047857',
    swatchSecondary: '#0f1f1c',
    swatchAccent: '#34d399',
  },
  {
    id: 'cobalt_striker',
    name: 'Cobalt Striker',
    tagline: 'Hyper Racing Jacket · Azure Strip',
    rarity: 'epic',
    cost: 700,
    sleeveHex: 0x1d4ed8,
    cuffHex: 0x0f172a,
    trimHex: 0xbfdbfe,
    ledHex: 0x60a5fa,
    roughness: 0.4,
    metalness: 0.44,
    swatchPrimary: '#1d4ed8',
    swatchSecondary: '#0f172a',
    swatchAccent: '#60a5fa',
  },
  {
    id: 'solar_blaze',
    name: 'Solar Blaze',
    tagline: 'Ember Carbon Jacket · Copper Coil',
    rarity: 'epic',
    cost: 900,
    sleeveHex: 0x9a3412,
    cuffHex: 0x1c1412,
    trimHex: 0xfdba74,
    ledHex: 0xf97316,
    roughness: 0.38,
    metalness: 0.52,
    swatchPrimary: '#c2410c',
    swatchSecondary: '#1c1917',
    swatchAccent: '#fb923c',
  },
  {
    id: 'violet_specter',
    name: 'Violet Specter',
    tagline: 'Ultraviolet Synth Silk · Neon Orchid',
    rarity: 'legendary',
    cost: 1250,
    sleeveHex: 0x581c87,
    cuffHex: 0x1a1026,
    trimHex: 0xf0abfc,
    ledHex: 0xe879f9,
    roughness: 0.32,
    metalness: 0.56,
    swatchPrimary: '#7e22ce',
    swatchSecondary: '#1e1030',
    swatchAccent: '#e879f9',
  },
  {
    id: 'obsidian_carbon',
    name: 'Obsidian Carbon',
    tagline: 'Forged Stealth Weave · Champagne Trim',
    rarity: 'legendary',
    cost: 1650,
    sleeveHex: 0x0b0f17,
    cuffHex: 0x05070c,
    trimHex: 0xeab308,
    ledHex: 0xfef08a,
    roughness: 0.26,
    metalness: 0.72,
    swatchPrimary: '#0f172a',
    swatchSecondary: '#eab308',
    swatchAccent: '#fef08a',
  },
  {
    id: 'apex_prism',
    name: 'Apex Prism',
    tagline: 'Titanium Pro Suit · Holographic Pulse',
    rarity: 'mythic',
    cost: 2200,
    sleeveHex: 0xdbeafe,
    cuffHex: 0x111c33,
    trimHex: 0xfacc15,
    ledHex: 0x00f0ff,
    roughness: 0.2,
    metalness: 0.82,
    swatchPrimary: '#dbeafe',
    swatchSecondary: '#facc15',
    swatchAccent: '#00f0ff',
  },
];

/**
 * 10 Professional Legs Wear / Joggers, Exo-Greaves & Footwear Skins
 */
export const LEGS_SKINS: LegsSkinConfig[] = [
  {
    id: 'metro_runner',
    name: 'Metro Runner',
    tagline: 'Slate Tech Joggers · Cyan Air-Pod',
    rarity: 'standard',
    cost: 0,
    pantsHex: 0x1c2536,
    overlayHex: 0x1e293b,
    bootHex: 0xf1f5f9,
    soleHex: 0xf8fafc,
    ledHex: 0x38bdf8,
    swatchPrimary: '#1c2536',
    swatchSecondary: '#f1f5f9',
    swatchAccent: '#38bdf8',
  },
  {
    id: 'crimson_stride',
    name: 'Crimson Stride',
    tagline: 'Ruby Cargo Pants · Onyx Track Kicks',
    rarity: 'rare',
    cost: 100,
    pantsHex: 0x7f1d1d,
    overlayHex: 0x18181b,
    bootHex: 0x27272a,
    soleHex: 0xfecdd3,
    ledHex: 0xf43f5e,
    swatchPrimary: '#991b1b',
    swatchSecondary: '#27272a',
    swatchAccent: '#fb7185',
  },
  {
    id: 'royal_gilded',
    name: 'Royal Gilded',
    tagline: 'Jet Tactical Pants · Gold Runners',
    rarity: 'rare',
    cost: 220,
    pantsHex: 0x111827,
    overlayHex: 0x422006,
    bootHex: 0xca8a04,
    soleHex: 0xfef3c7,
    ledHex: 0xfacc15,
    swatchPrimary: '#111827',
    swatchSecondary: '#ca8a04',
    swatchAccent: '#fde047',
  },
  {
    id: 'frost_glide',
    name: 'Frost Glide',
    tagline: 'Glacier White Joggers · Ice Trainers',
    rarity: 'rare',
    cost: 360,
    pantsHex: 0xdbe5f1,
    overlayHex: 0x475569,
    bootHex: 0xf8fafc,
    soleHex: 0xbae6fd,
    ledHex: 0x38bdf8,
    swatchPrimary: '#cbd5e1',
    swatchSecondary: '#f8fafc',
    swatchAccent: '#38bdf8',
  },
  {
    id: 'jade_dash',
    name: 'Jade Dash',
    tagline: 'Emerald Stealth Cargo · Venom Soles',
    rarity: 'epic',
    cost: 520,
    pantsHex: 0x064e3b,
    overlayHex: 0x0f172a,
    bootHex: 0x10b981,
    soleHex: 0xd1fae5,
    ledHex: 0x34d399,
    swatchPrimary: '#065f46',
    swatchSecondary: '#10b981',
    swatchAccent: '#6ee7b7',
  },
  {
    id: 'cobalt_sprint',
    name: 'Cobalt Sprint',
    tagline: 'Electric Blue Greaves · Velocity Kicks',
    rarity: 'epic',
    cost: 700,
    pantsHex: 0x1e3a8a,
    overlayHex: 0x0f172a,
    bootHex: 0x2563eb,
    soleHex: 0xe0f2fe,
    ledHex: 0x60a5fa,
    swatchPrimary: '#1d4ed8',
    swatchSecondary: '#2563eb',
    swatchAccent: '#60a5fa',
  },
  {
    id: 'inferno_tread',
    name: 'Inferno Tread',
    tagline: 'Charcoal Exo-Greaves · Solar Boots',
    rarity: 'epic',
    cost: 900,
    pantsHex: 0x292524,
    overlayHex: 0x7c2d12,
    bootHex: 0xea580c,
    soleHex: 0xffedd5,
    ledHex: 0xf97316,
    swatchPrimary: '#292524',
    swatchSecondary: '#ea580c',
    swatchAccent: '#fb923c',
  },
  {
    id: 'neon_phantom',
    name: 'Neon Phantom',
    tagline: 'Plum Shadow Joggers · Orchid Pulse',
    rarity: 'legendary',
    cost: 1250,
    pantsHex: 0x3b0764,
    overlayHex: 0x1e1b4b,
    bootHex: 0x9333ea,
    soleHex: 0xf5d0fe,
    ledHex: 0xe879f9,
    swatchPrimary: '#581c87',
    swatchSecondary: '#9333ea',
    swatchAccent: '#f0abfc',
  },
  {
    id: 'stealth_carbon',
    name: 'Stealth Carbon',
    tagline: 'Forged Matte Greaves · Gold Heel Core',
    rarity: 'legendary',
    cost: 1650,
    pantsHex: 0x090d16,
    overlayHex: 0x1e293b,
    bootHex: 0x111827,
    soleHex: 0xeab308,
    ledHex: 0xfde047,
    swatchPrimary: '#090d16',
    swatchSecondary: '#1f2937',
    swatchAccent: '#facc15',
  },
  {
    id: 'hyper_apex',
    name: 'Hyper Apex',
    tagline: 'Platinum Exo-Legs · Prism Thruster Sole',
    rarity: 'mythic',
    cost: 2200,
    pantsHex: 0xe2e8f0,
    overlayHex: 0x0f172a,
    bootHex: 0xf8fafc,
    soleHex: 0xfacc15,
    ledHex: 0x00f0ff,
    swatchPrimary: '#e2e8f0',
    swatchSecondary: '#facc15',
    swatchAccent: '#00f0ff',
  },
];

/**
 * 10 Professional 3D Hoverboard Skins
 */
export const BOARD_SKINS: BoardSkinConfig[] = [
  {
    id: 'cyan_pulse',
    name: 'Cyan Pulse',
    tagline: 'Classic Walnut-Carbon · Cyan Thrusters',
    rarity: 'standard',
    cost: 0,
    deckHex: 0xb86f3b,
    gripHex: 0x161b26,
    railHex: 0xdbe4f0,
    footpadHex: 0x263144,
    primaryHex: 0x00f0ff,
    secondaryHex: 0x38bdf8,
    cssColor: '#00f0ff',
    cssGlow: 'rgba(0, 240, 255, 0.55)',
    swatchPrimary: '#b86f3b',
    swatchSecondary: '#161b26',
    swatchAccent: '#00f0ff',
  },
  {
    id: 'crimson_fury',
    name: 'Crimson Fury',
    tagline: 'Scarlet Aero Deck · Ruby Plasma Jets',
    rarity: 'rare',
    cost: 100,
    deckHex: 0x991b1b,
    gripHex: 0x141418,
    railHex: 0xfecdd3,
    footpadHex: 0x2d1419,
    primaryHex: 0xf43f5e,
    secondaryHex: 0xfb7185,
    cssColor: '#f43f5e',
    cssGlow: 'rgba(244, 63, 94, 0.58)',
    swatchPrimary: '#b91c1c',
    swatchSecondary: '#18181b',
    swatchAccent: '#fb7185',
  },
  {
    id: 'solar_gold',
    name: 'Solar Gold',
    tagline: '24K Gilded Cruiser · Amber Ion Core',
    rarity: 'rare',
    cost: 240,
    deckHex: 0xb45309,
    gripHex: 0x171412,
    railHex: 0xfacc15,
    footpadHex: 0x292117,
    primaryHex: 0xfacc15,
    secondaryHex: 0xf97316,
    cssColor: '#facc15',
    cssGlow: 'rgba(250, 204, 21, 0.58)',
    swatchPrimary: '#b45309',
    swatchSecondary: '#1c1917',
    swatchAccent: '#fde047',
  },
  {
    id: 'arctic_zero',
    name: 'Arctic Zero',
    tagline: 'Glacier Composite · Cryo Frost Drive',
    rarity: 'rare',
    cost: 380,
    deckHex: 0xe2e8f0,
    gripHex: 0x1e293b,
    railHex: 0x93c5fd,
    footpadHex: 0x334155,
    primaryHex: 0x38bdf8,
    secondaryHex: 0xbae6fd,
    cssColor: '#38bdf8',
    cssGlow: 'rgba(56, 189, 248, 0.58)',
    swatchPrimary: '#e2e8f0',
    swatchSecondary: '#1e293b',
    swatchAccent: '#38bdf8',
  },
  {
    id: 'emerald_surge',
    name: 'Emerald Surge',
    tagline: 'Jade Carbon Hull · Venom Plasma Trail',
    rarity: 'epic',
    cost: 550,
    deckHex: 0x065f46,
    gripHex: 0x0b1614,
    railHex: 0x6ee7b7,
    footpadHex: 0x122b25,
    primaryHex: 0x10b981,
    secondaryHex: 0x34d399,
    cssColor: '#10b981',
    cssGlow: 'rgba(16, 185, 129, 0.58)',
    swatchPrimary: '#047857',
    swatchSecondary: '#0f1f1c',
    swatchAccent: '#34d399',
  },
  {
    id: 'cobalt_nova',
    name: 'Cobalt Nova',
    tagline: 'Deep Azure Wing · Hyper Blue Afterburn',
    rarity: 'epic',
    cost: 750,
    deckHex: 0x1d4ed8,
    gripHex: 0x0f172a,
    railHex: 0x93c5fd,
    footpadHex: 0x1e3a8a,
    primaryHex: 0x3b82f6,
    secondaryHex: 0x60a5fa,
    cssColor: '#3b82f6',
    cssGlow: 'rgba(59, 130, 246, 0.58)',
    swatchPrimary: '#1d4ed8',
    swatchSecondary: '#0f172a',
    swatchAccent: '#60a5fa',
  },
  {
    id: 'molten_core',
    name: 'Molten Core',
    tagline: 'Volcanic Forged Deck · Solar Blaze',
    rarity: 'epic',
    cost: 950,
    deckHex: 0x7c2d12,
    gripHex: 0x141010,
    railHex: 0xfb923c,
    footpadHex: 0x3b170b,
    primaryHex: 0xf97316,
    secondaryHex: 0xfde047,
    cssColor: '#f97316',
    cssGlow: 'rgba(249, 115, 22, 0.6)',
    swatchPrimary: '#9a3412',
    swatchSecondary: '#1c1917',
    swatchAccent: '#fb923c',
  },
  {
    id: 'violet_rift',
    name: 'Violet Rift',
    tagline: 'Synth-Violet Shell · Orchid Warp Core',
    rarity: 'legendary',
    cost: 1300,
    deckHex: 0x581c87,
    gripHex: 0x120a1f,
    railHex: 0xf0abfc,
    footpadHex: 0x2e1065,
    primaryHex: 0xe879f9,
    secondaryHex: 0xa855f7,
    cssColor: '#e879f9',
    cssGlow: 'rgba(232, 121, 249, 0.6)',
    swatchPrimary: '#7e22ce',
    swatchSecondary: '#1e1030',
    swatchAccent: '#f0abfc',
  },
  {
    id: 'obsidian_prime',
    name: 'Obsidian Prime',
    tagline: 'Stealth Black Carbon · Champagne Rails',
    rarity: 'legendary',
    cost: 1750,
    deckHex: 0x0b0f17,
    gripHex: 0x05070c,
    railHex: 0xeab308,
    footpadHex: 0x1e2433,
    primaryHex: 0xfde047,
    secondaryHex: 0xf59e0b,
    cssColor: '#fde047',
    cssGlow: 'rgba(253, 224, 71, 0.58)',
    swatchPrimary: '#0b0f17',
    swatchSecondary: '#eab308',
    swatchAccent: '#fef08a',
  },
  {
    id: 'apex_aurora',
    name: 'Apex Aurora',
    tagline: 'Platinum Pro Cruiser · Aurora Plasma',
    rarity: 'mythic',
    cost: 2400,
    deckHex: 0xf1f5f9,
    gripHex: 0x0f172a,
    railHex: 0xfacc15,
    footpadHex: 0x164e63,
    primaryHex: 0x22d3ee,
    secondaryHex: 0xfacc15,
    cssColor: '#22d3ee',
    cssGlow: 'rgba(34, 211, 238, 0.65)',
    swatchPrimary: '#f1f5f9',
    swatchSecondary: '#facc15',
    swatchAccent: '#22d3ee',
  },
];

export function getHandsSkinConfig(id: string | undefined): HandsSkinConfig {
  return HANDS_SKINS.find((s) => s.id === id) ?? HANDS_SKINS[0];
}

export function getLegsSkinConfig(id: string | undefined): LegsSkinConfig {
  return LEGS_SKINS.find((s) => s.id === id) ?? LEGS_SKINS[0];
}

export function getBoardSkinConfig(id: string | undefined): BoardSkinConfig {
  return BOARD_SKINS.find((s) => s.id === id) ?? BOARD_SKINS[0];
}

export function getShopSkinsByCategory(category: ShopSkinCategory) {
  if (category === 'hands') return HANDS_SKINS;
  if (category === 'legs') return LEGS_SKINS;
  return BOARD_SKINS;
}
