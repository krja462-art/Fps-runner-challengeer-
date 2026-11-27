import type { ShopSkinRarity } from './shopCatalog';

export interface AvatarItemConfig {
  id: string;
  name: string;
  tagline: string;
  rarity: ShopSkinRarity;
  cost: number;
  imageUrl: string;
  accentHex: string;
}

export type AvatarFrameMotif =
  | 'stealth_chamfer'
  | 'titanium_brackets'
  | 'crimson_racing'
  | 'cobalt_bevel'
  | 'emerald_circuit'
  | 'arctic_shards'
  | 'amber_chevrons'
  | 'carbon_hex'
  | 'neon_orchid'
  | 'solar_flare'
  | 'cyber_wings'
  | 'venom_fang'
  | 'royal_laurel'
  | 'obsidian_filigree'
  | 'samurai_crest'
  | 'phantom_eclipse'
  | 'dragon_scale'
  | 'celestial_halo'
  | 'apex_crown'
  | 'quantum_prism';

export interface AvatarFrameConfig {
  id: string;
  name: string;
  tagline: string;
  rarity: ShopSkinRarity;
  cost: number;
  primaryHex: string;
  secondaryHex: string;
  accentHex: string;
  glowRgba: string;
  motif: AvatarFrameMotif;
}

export const DEFAULT_AVATAR_ID = 'apex_striker';
export const DEFAULT_AVATAR_FRAME_ID = 'frame_stealth_cyan';

/**
 * 20 Professional Runner Avatar Images (purchasable with in-game coins)
 */
export const AVATAR_ITEMS: AvatarItemConfig[] = [
  {
    id: 'apex_striker',
    name: 'Apex Striker',
    tagline: 'Midnight Techwear · Sector Starter',
    rarity: 'standard',
    cost: 0,
    imageUrl: '/assets/avatars/avatar_01.jpg',
    accentHex: '#22d3ee',
  },
  {
    id: 'nova_vanguard',
    name: 'Nova Vanguard',
    tagline: 'Sapphire AR Visor · Street Ace',
    rarity: 'rare',
    cost: 120,
    imageUrl: '/assets/avatars/avatar_02.jpg',
    accentHex: '#38bdf8',
  },
  {
    id: 'crimson_blade',
    name: 'Crimson Blade',
    tagline: 'Carbon Hood · Ruby Optical Lens',
    rarity: 'rare',
    cost: 180,
    imageUrl: '/assets/avatars/avatar_03.jpg',
    accentHex: '#f43f5e',
  },
  {
    id: 'cobalt_ghost',
    name: 'Cobalt Ghost',
    tagline: 'Armored Cyber Operative · Azure Core',
    rarity: 'rare',
    cost: 240,
    imageUrl: '/assets/avatars/avatar_04.jpg',
    accentHex: '#3b82f6',
  },
  {
    id: 'volt_valkyrie',
    name: 'Volt Valkyrie',
    tagline: 'Aero Gold Visor · Titanium Flight Suit',
    rarity: 'rare',
    cost: 320,
    imageUrl: '/assets/avatars/avatar_05.jpg',
    accentHex: '#f59e0b',
  },
  {
    id: 'jade_ronin',
    name: 'Jade Ronin',
    tagline: 'Brushed Steel Helm · Emerald Optic',
    rarity: 'epic',
    cost: 400,
    imageUrl: '/assets/avatars/avatar_06.jpg',
    accentHex: '#10b981',
  },
  {
    id: 'frost_zero',
    name: 'Frost Zero',
    tagline: 'Glacier Cryo Armor · Sub-Zero Visor',
    rarity: 'epic',
    cost: 480,
    imageUrl: '/assets/avatars/avatar_07.jpg',
    accentHex: '#7dd3fc',
  },
  {
    id: 'solar_titan',
    name: 'Solar Titan',
    tagline: 'Forged Copper Exo-Rig · Ember Core',
    rarity: 'epic',
    cost: 560,
    imageUrl: '/assets/avatars/avatar_08.jpg',
    accentHex: '#f97316',
  },
  {
    id: 'obsidian_mech',
    name: 'Obsidian Mech',
    tagline: 'Stealth Synthetic Android · Twin Cyan',
    rarity: 'epic',
    cost: 650,
    imageUrl: '/assets/avatars/avatar_09.jpg',
    accentHex: '#06b6d4',
  },
  {
    id: 'neon_kitsune',
    name: 'Neon Kitsune',
    tagline: 'Holographic Fox Mask · Synth Orchid',
    rarity: 'epic',
    cost: 750,
    imageUrl: '/assets/avatars/avatar_10.jpg',
    accentHex: '#e879f9',
  },
  {
    id: 'chrome_sentinel',
    name: 'Chrome Sentinel',
    tagline: 'Mirror Titanium Shell · Hyper Blue',
    rarity: 'epic',
    cost: 850,
    imageUrl: '/assets/avatars/avatar_11.jpg',
    accentHex: '#60a5fa',
  },
  {
    id: 'viper_scout',
    name: 'Viper Scout',
    tagline: 'Night-Vision Recon · Carbon Cowl',
    rarity: 'epic',
    cost: 950,
    imageUrl: '/assets/avatars/avatar_12.jpg',
    accentHex: '#34d399',
  },
  {
    id: 'gold_sovereign',
    name: 'Gold Sovereign',
    tagline: '24K Filigree Armor · Blazing Amber',
    rarity: 'legendary',
    cost: 1150,
    imageUrl: '/assets/avatars/avatar_13.jpg',
    accentHex: '#facc15',
  },
  {
    id: 'phantom_specter',
    name: 'Phantom Specter',
    tagline: 'Ultraviolet Cloak · Holo Skull Visor',
    rarity: 'legendary',
    cost: 1350,
    imageUrl: '/assets/avatars/avatar_14.jpg',
    accentHex: '#c084fc',
  },
  {
    id: 'inferno_reaper',
    name: 'Inferno Reaper',
    tagline: 'Volcanic Magma Plate · Scorched Core',
    rarity: 'legendary',
    cost: 1550,
    imageUrl: '/assets/avatars/avatar_15.jpg',
    accentHex: '#fb923c',
  },
  {
    id: 'cyber_samurai',
    name: 'Cyber Samurai',
    tagline: 'Neo-Kabuto Crest · Crimson Gold',
    rarity: 'legendary',
    cost: 1800,
    imageUrl: '/assets/avatars/avatar_16.jpg',
    accentHex: '#ef4444',
  },
  {
    id: 'emerald_dragon',
    name: 'Emerald Dragon',
    tagline: 'Imperial Jade Helm · Turquoise Gaze',
    rarity: 'legendary',
    cost: 2100,
    imageUrl: '/assets/avatars/avatar_17.jpg',
    accentHex: '#2dd4bf',
  },
  {
    id: 'celestial_nova',
    name: 'Celestial Nova',
    tagline: 'Starlight Commander · Cosmic Visor',
    rarity: 'mythic',
    cost: 2450,
    imageUrl: '/assets/avatars/avatar_18.jpg',
    accentHex: '#a5b4fc',
  },
  {
    id: 'apex_overlord',
    name: 'Apex Overlord',
    tagline: 'Crowned Grandmaster · Titanium Gold',
    rarity: 'mythic',
    cost: 2900,
    imageUrl: '/assets/avatars/avatar_19.jpg',
    accentHex: '#fde047',
  },
  {
    id: 'quantum_prism',
    name: 'Quantum Prism',
    tagline: 'Iridescent Mythic Deity · Prism Core',
    rarity: 'mythic',
    cost: 3500,
    imageUrl: '/assets/avatars/avatar_20.jpg',
    accentHex: '#67e8f9',
  },
];

/**
 * 20 Professional Bespoke Vector Avatar Frames (purchasable with in-game coins)
 */
export const AVATAR_FRAMES: AvatarFrameConfig[] = [
  {
    id: 'frame_stealth_cyan',
    name: 'Stealth Cyan',
    tagline: 'Chamfered Tactical Steel · Cyan Trim',
    rarity: 'standard',
    cost: 0,
    primaryHex: '#22d3ee',
    secondaryHex: '#0e7490',
    accentHex: '#a5f3fc',
    glowRgba: 'rgba(34, 211, 238, 0.45)',
    motif: 'stealth_chamfer',
  },
  {
    id: 'frame_titanium_edge',
    name: 'Titanium Edge',
    tagline: 'Brushed Silver Brackets · Pro Rivets',
    rarity: 'standard',
    cost: 100,
    primaryHex: '#cbd5e1',
    secondaryHex: '#475569',
    accentHex: '#f8fafc',
    glowRgba: 'rgba(203, 213, 225, 0.4)',
    motif: 'titanium_brackets',
  },
  {
    id: 'frame_crimson_pulse',
    name: 'Crimson Pulse',
    tagline: 'Twin Scarlet Stripes · Corner Bolts',
    rarity: 'rare',
    cost: 160,
    primaryHex: '#f43f5e',
    secondaryHex: '#881337',
    accentHex: '#fda4af',
    glowRgba: 'rgba(244, 63, 94, 0.5)',
    motif: 'crimson_racing',
  },
  {
    id: 'frame_cobalt_grid',
    name: 'Cobalt Grid',
    tagline: 'Azure Double Bevel · Optical Corner',
    rarity: 'rare',
    cost: 220,
    primaryHex: '#3b82f6',
    secondaryHex: '#1d4ed8',
    accentHex: '#93c5fd',
    glowRgba: 'rgba(59, 130, 246, 0.5)',
    motif: 'cobalt_bevel',
  },
  {
    id: 'frame_emerald_circuit',
    name: 'Emerald Circuit',
    tagline: 'Jade Micro-Circuit · Luminous Nodes',
    rarity: 'rare',
    cost: 280,
    primaryHex: '#10b981',
    secondaryHex: '#065f46',
    accentHex: '#6ee7b7',
    glowRgba: 'rgba(16, 185, 129, 0.48)',
    motif: 'emerald_circuit',
  },
  {
    id: 'frame_arctic_frost',
    name: 'Arctic Frost',
    tagline: 'Glacier Crystal Shards · Cryo Rim',
    rarity: 'rare',
    cost: 350,
    primaryHex: '#7dd3fc',
    secondaryHex: '#0284c7',
    accentHex: '#f0f9ff',
    glowRgba: 'rgba(125, 211, 252, 0.52)',
    motif: 'arctic_shards',
  },
  {
    id: 'frame_amber_volt',
    name: 'Amber Volt',
    tagline: 'High-Voltage Chevrons · Gold Rail',
    rarity: 'rare',
    cost: 420,
    primaryHex: '#f59e0b',
    secondaryHex: '#92400e',
    accentHex: '#fde68a',
    glowRgba: 'rgba(245, 158, 11, 0.5)',
    motif: 'amber_chevrons',
  },
  {
    id: 'frame_carbon_hex',
    name: 'Carbon Hex',
    tagline: 'Forged Matte Bezel · Alloy Hexes',
    rarity: 'epic',
    cost: 520,
    primaryHex: '#64748b',
    secondaryHex: '#0f172a',
    accentHex: '#38bdf8',
    glowRgba: 'rgba(56, 189, 248, 0.45)',
    motif: 'carbon_hex',
  },
  {
    id: 'frame_neon_orchid',
    name: 'Neon Orchid',
    tagline: 'Ultraviolet Halo · Corner Crystals',
    rarity: 'epic',
    cost: 620,
    primaryHex: '#e879f9',
    secondaryHex: '#7e22ce',
    accentHex: '#fae8ff',
    glowRgba: 'rgba(232, 121, 249, 0.55)',
    motif: 'neon_orchid',
  },
  {
    id: 'frame_solar_flare',
    name: 'Solar Flare',
    tagline: 'Molten Flame Crests · Copper Alloy',
    rarity: 'epic',
    cost: 740,
    primaryHex: '#f97316',
    secondaryHex: '#9a3412',
    accentHex: '#fed7aa',
    glowRgba: 'rgba(249, 115, 22, 0.55)',
    motif: 'solar_flare',
  },
  {
    id: 'frame_cyber_wings',
    name: 'Cyber Wings',
    tagline: 'Twin Aero Winglets · Plasma Cyan',
    rarity: 'epic',
    cost: 880,
    primaryHex: '#06b6d4',
    secondaryHex: '#1e3a8a',
    accentHex: '#67e8f9',
    glowRgba: 'rgba(6, 182, 212, 0.55)',
    motif: 'cyber_wings',
  },
  {
    id: 'frame_venom_fang',
    name: 'Venom Fang',
    tagline: 'Razor Emerald Fangs · Dark Steel',
    rarity: 'epic',
    cost: 1020,
    primaryHex: '#34d399',
    secondaryHex: '#064e3b',
    accentHex: '#a7f3d0',
    glowRgba: 'rgba(52, 211, 153, 0.55)',
    motif: 'venom_fang',
  },
  {
    id: 'frame_royal_laurel',
    name: 'Royal Laurel',
    tagline: '24K Gold Wreath · Champion Crest',
    rarity: 'legendary',
    cost: 1200,
    primaryHex: '#facc15',
    secondaryHex: '#a16207',
    accentHex: '#fef08a',
    glowRgba: 'rgba(250, 204, 21, 0.58)',
    motif: 'royal_laurel',
  },
  {
    id: 'frame_obsidian_gold',
    name: 'Obsidian Gold',
    tagline: 'Stealth Armor · 24K Gold Filigree',
    rarity: 'legendary',
    cost: 1400,
    primaryHex: '#eab308',
    secondaryHex: '#18181b',
    accentHex: '#fef9c3',
    glowRgba: 'rgba(234, 179, 8, 0.58)',
    motif: 'obsidian_filigree',
  },
  {
    id: 'frame_samurai_crest',
    name: 'Samurai Crest',
    tagline: 'Kabuto Crescent Crown · Crimson Gold',
    rarity: 'legendary',
    cost: 1650,
    primaryHex: '#ef4444',
    secondaryHex: '#ca8a04',
    accentHex: '#fde047',
    glowRgba: 'rgba(239, 68, 68, 0.58)',
    motif: 'samurai_crest',
  },
  {
    id: 'frame_phantom_eclipse',
    name: 'Phantom Eclipse',
    tagline: 'Dark Void Arcs · Orchid Plasma',
    rarity: 'legendary',
    cost: 1900,
    primaryHex: '#a855f7',
    secondaryHex: '#3b0764',
    accentHex: '#f0abfc',
    glowRgba: 'rgba(168, 85, 247, 0.6)',
    motif: 'phantom_eclipse',
  },
  {
    id: 'frame_dragon_scale',
    name: 'Dragon Scale',
    tagline: 'Imperial Jade Scales · Gold Horns',
    rarity: 'legendary',
    cost: 2200,
    primaryHex: '#2dd4bf',
    secondaryHex: '#0f766e',
    accentHex: '#facc15',
    glowRgba: 'rgba(45, 212, 191, 0.6)',
    motif: 'dragon_scale',
  },
  {
    id: 'frame_celestial_halo',
    name: 'Celestial Halo',
    tagline: 'Starlight Platinum · Cosmic Diamonds',
    rarity: 'mythic',
    cost: 2550,
    primaryHex: '#c7d2fe',
    secondaryHex: '#4f46e5',
    accentHex: '#ffffff',
    glowRgba: 'rgba(165, 180, 252, 0.65)',
    motif: 'celestial_halo',
  },
  {
    id: 'frame_apex_crown',
    name: 'Apex Crown',
    tagline: 'Sovereign Crown · Radiant Gold-Cyan',
    rarity: 'mythic',
    cost: 2900,
    primaryHex: '#fde047',
    secondaryHex: '#0891b2',
    accentHex: '#67e8f9',
    glowRgba: 'rgba(253, 224, 71, 0.68)',
    motif: 'apex_crown',
  },
  {
    id: 'frame_quantum_prism',
    name: 'Quantum Prism',
    tagline: 'Iridescent Mythic Diamond Aura',
    rarity: 'mythic',
    cost: 3200,
    primaryHex: '#67e8f9',
    secondaryHex: '#f472b6',
    accentHex: '#fef08a',
    glowRgba: 'rgba(103, 232, 249, 0.7)',
    motif: 'quantum_prism',
  },
];

export function getAvatarItemConfig(id: string | undefined): AvatarItemConfig {
  return AVATAR_ITEMS.find((item) => item.id === id) ?? AVATAR_ITEMS[0];
}

export function getAvatarFrameConfig(id: string | undefined): AvatarFrameConfig {
  return AVATAR_FRAMES.find((frame) => frame.id === id) ?? AVATAR_FRAMES[0];
}
