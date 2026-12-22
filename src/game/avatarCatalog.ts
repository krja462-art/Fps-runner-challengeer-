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
  | 'quantum_prism'
  | 'valkyrie_crest'
  | 'plasma_turbine'
  | 'mecha_visor'
  | 'storm_conduit'
  | 'neon_katana'
  | 'hyperion_ring'
  | 'chrono_dial'
  | 'void_shatter'
  | 'aegis_bastion'
  | 'cyber_lotus'
  | 'pulse_grid'
  | 'titan_plates'
  | 'frost_crown'
  | 'inferno_horns'
  | 'orbital_halo'
  | 'nova_starburst'
  | 'diamond_cut'
  | 'stealth_radar'
  | 'seraph_feathers'
  | 'omega_relic'
  | 'titanium_visor'
  | 'solar_aegis'
  | 'recon_optics'
  | 'android_core'
  | 'carbon_apex'
  | 'crimson_sovereign'
  | 'phoenix_wings'
  | 'glacier_spire'
  | 'viper_mandibles'
  | 'omega_crown'
  | 'shinobi_blades'
  | 'valkyrie_halo'
  | 'bronze_bastion'
  | 'void_thorns'
  | 'wolf_fangs'
  | 'prism_diadem'
  | 'pulse_wings'
  | 'ruby_slits'
  | 'emerald_optics'
  | 'cobalt_synapse'
  | 'shogun_horns'
  | 'cryo_howl'
  | 'kitsune_ears'
  | 'gold_monolith'
  | 'aero_fins'
  | 'jade_recon'
  | 'ember_plate'
  | 'indigo_ring'
  | 'ronin_edge'
  | 'scarlet_howl'
  | 'azure_kitsune'
  | 'orchid_crown'
  | 'teal_vector'
  | 'amethyst_cowl'
  | 'solar_guard'
  | 'ice_synapse'
  | 'sakura_blade'
  | 'forest_fang'
  | 'sunburst_ears'
  | 'ocean_diadem'
  | 'rose_interceptor'
  | 'nebula_hood'
  | 'cyan_prism_rig'
  | 'copper_android'
  | 'cosmic_kabuto'
  | 'quartz_wolf'
  | 'jade_kitsune'
  | 'crimson_diadem'
  | 'aurora_wings'
  | 'astral_sovereign';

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
export const WELCOME_GIFT_AVATAR_ID = 'shadow_strider';
export const WELCOME_GIFT_FRAME_ID = 'frame_valkyrie_crest';

/**
 * 50 Professional Runner Avatar Images (Series I–IV, rebalanced coin progression)
 */
export const AVATAR_ITEMS: AvatarItemConfig[] = [
  {
    id: 'apex_striker',
    name: 'Apex Striker',
    tagline: 'Midnight Techwear · Sector Starter',
    rarity: 'standard',
    cost: 0,
    imageUrl: './assets/avatars/avatar_01.jpg',
    accentHex: '#22d3ee',
  },
  {
    id: 'nova_vanguard',
    name: 'Nova Vanguard',
    tagline: 'Sapphire AR Visor · Street Ace',
    rarity: 'rare',
    cost: 2200,
    imageUrl: './assets/avatars/avatar_02.jpg',
    accentHex: '#38bdf8',
  },
  {
    id: 'crimson_blade',
    name: 'Crimson Blade',
    tagline: 'Carbon Hood · Ruby Optical Lens',
    rarity: 'rare',
    cost: 2500,
    imageUrl: './assets/avatars/avatar_03.jpg',
    accentHex: '#f43f5e',
  },
  {
    id: 'cobalt_ghost',
    name: 'Cobalt Ghost',
    tagline: 'Armored Cyber Operative · Azure Core',
    rarity: 'rare',
    cost: 2900,
    imageUrl: './assets/avatars/avatar_04.jpg',
    accentHex: '#3b82f6',
  },
  {
    id: 'volt_valkyrie',
    name: 'Volt Valkyrie',
    tagline: 'Aero Gold Visor · Titanium Flight Suit',
    rarity: 'rare',
    cost: 3300,
    imageUrl: './assets/avatars/avatar_05.jpg',
    accentHex: '#f59e0b',
  },
  {
    id: 'jade_ronin',
    name: 'Jade Ronin',
    tagline: 'Brushed Steel Helm · Emerald Optic',
    rarity: 'epic',
    cost: 5300,
    imageUrl: './assets/avatars/avatar_06.jpg',
    accentHex: '#10b981',
  },
  {
    id: 'frost_zero',
    name: 'Frost Zero',
    tagline: 'Glacier Cryo Armor · Sub-Zero Visor',
    rarity: 'epic',
    cost: 5800,
    imageUrl: './assets/avatars/avatar_07.jpg',
    accentHex: '#7dd3fc',
  },
  {
    id: 'solar_titan',
    name: 'Solar Titan',
    tagline: 'Forged Copper Exo-Rig · Ember Core',
    rarity: 'epic',
    cost: 6300,
    imageUrl: './assets/avatars/avatar_08.jpg',
    accentHex: '#f97316',
  },
  {
    id: 'obsidian_mech',
    name: 'Obsidian Mech',
    tagline: 'Stealth Synthetic Android · Twin Cyan',
    rarity: 'epic',
    cost: 6800,
    imageUrl: './assets/avatars/avatar_09.jpg',
    accentHex: '#06b6d4',
  },
  {
    id: 'neon_kitsune',
    name: 'Neon Kitsune',
    tagline: 'Holographic Fox Mask · Synth Orchid',
    rarity: 'epic',
    cost: 7400,
    imageUrl: './assets/avatars/avatar_10.jpg',
    accentHex: '#e879f9',
  },
  {
    id: 'chrome_sentinel',
    name: 'Chrome Sentinel',
    tagline: 'Mirror Titanium Shell · Hyper Blue',
    rarity: 'epic',
    cost: 8000,
    imageUrl: './assets/avatars/avatar_11.jpg',
    accentHex: '#60a5fa',
  },
  {
    id: 'viper_scout',
    name: 'Viper Scout',
    tagline: 'Night-Vision Recon · Carbon Cowl',
    rarity: 'epic',
    cost: 8600,
    imageUrl: './assets/avatars/avatar_12.jpg',
    accentHex: '#34d399',
  },
  {
    id: 'gold_sovereign',
    name: 'Gold Sovereign',
    tagline: '24K Filigree Armor · Blazing Amber',
    rarity: 'legendary',
    cost: 13000,
    imageUrl: './assets/avatars/avatar_13.jpg',
    accentHex: '#facc15',
  },
  {
    id: 'phantom_specter',
    name: 'Phantom Specter',
    tagline: 'Ultraviolet Cloak · Holo Skull Visor',
    rarity: 'legendary',
    cost: 14750,
    imageUrl: './assets/avatars/avatar_14.jpg',
    accentHex: '#c084fc',
  },
  {
    id: 'inferno_reaper',
    name: 'Inferno Reaper',
    tagline: 'Volcanic Magma Plate · Scorched Core',
    rarity: 'legendary',
    cost: 16500,
    imageUrl: './assets/avatars/avatar_15.jpg',
    accentHex: '#fb923c',
  },
  {
    id: 'cyber_samurai',
    name: 'Cyber Samurai',
    tagline: 'Neo-Kabuto Crest · Crimson Gold',
    rarity: 'legendary',
    cost: 18500,
    imageUrl: './assets/avatars/avatar_16.jpg',
    accentHex: '#ef4444',
  },
  {
    id: 'emerald_dragon',
    name: 'Emerald Dragon',
    tagline: 'Imperial Jade Helm · Turquoise Gaze',
    rarity: 'legendary',
    cost: 21250,
    imageUrl: './assets/avatars/avatar_17.jpg',
    accentHex: '#2dd4bf',
  },
  {
    id: 'celestial_nova',
    name: 'Celestial Nova',
    tagline: 'Starlight Commander · Cosmic Visor',
    rarity: 'mythic',
    cost: 30500,
    imageUrl: './assets/avatars/avatar_18.jpg',
    accentHex: '#a5b4fc',
  },
  {
    id: 'apex_overlord',
    name: 'Apex Overlord',
    tagline: 'Crowned Grandmaster · Titanium Gold',
    rarity: 'mythic',
    cost: 35500,
    imageUrl: './assets/avatars/avatar_19.jpg',
    accentHex: '#fde047',
  },
  {
    id: 'quantum_prism',
    name: 'Quantum Prism',
    tagline: 'Iridescent Mythic Deity · Prism Core',
    rarity: 'mythic',
    cost: 42000,
    imageUrl: './assets/avatars/avatar_20.jpg',
    accentHex: '#67e8f9',
  },
  // ── Series II · 20 New Ultra-HD Studio Runner Avatars ──
  {
    id: 'shadow_strider',
    name: 'Shadow Strider',
    tagline: 'Stealth Carbon Hood · Cyan AR Optics',
    rarity: 'rare',
    cost: 2800,
    imageUrl: './assets/avatars/avatar_21.jpg',
    accentHex: '#22d3ee',
  },
  {
    id: 'tungsten_merc',
    name: 'Tungsten Merc',
    tagline: 'Brushed Alloy Helm · Solar Optic',
    rarity: 'rare',
    cost: 3100,
    imageUrl: './assets/avatars/avatar_22.jpg',
    accentHex: '#fb923c',
  },
  {
    id: 'violet_kunoichi',
    name: 'Violet Kunoichi',
    tagline: 'Synth Orchid Plate · Phantom Mask',
    rarity: 'rare',
    cost: 3500,
    imageUrl: './assets/avatars/avatar_23.jpg',
    accentHex: '#d946ef',
  },
  {
    id: 'emerald_drifter',
    name: 'Emerald Drifter',
    tagline: 'Midnight Street Jacket · Jade Pulse',
    rarity: 'rare',
    cost: 3700,
    imageUrl: './assets/avatars/avatar_24.jpg',
    accentHex: '#34d399',
  },
  {
    id: 'aero_paladin',
    name: 'Aero Paladin',
    tagline: 'Pearl Titanium Shell · Gold Visor',
    rarity: 'epic',
    cost: 5700,
    imageUrl: './assets/avatars/avatar_25.jpg',
    accentHex: '#f59e0b',
  },
  {
    id: 'cyber_tiger',
    name: 'Cyber Tiger',
    tagline: 'Carbon Predator Mask · Volt Stripes',
    rarity: 'epic',
    cost: 6200,
    imageUrl: './assets/avatars/avatar_26.jpg',
    accentHex: '#4ade80',
  },
  {
    id: 'valkyrie_frost',
    name: 'Valkyrie Frost',
    tagline: 'Tactical Cryo Lens · Platinum Ace',
    rarity: 'epic',
    cost: 6600,
    imageUrl: './assets/avatars/avatar_27.jpg',
    accentHex: '#38bdf8',
  },
  {
    id: 'crimson_core',
    name: 'Crimson Core',
    tagline: 'Ruby Chrome Android · Laser Optic',
    rarity: 'epic',
    cost: 7100,
    imageUrl: './assets/avatars/avatar_28.jpg',
    accentHex: '#f43f5e',
  },
  {
    id: 'glacier_recon',
    name: 'Glacier Recon',
    tagline: 'Sub-Zero Armor · Sapphire Visor',
    rarity: 'epic',
    cost: 7600,
    imageUrl: './assets/avatars/avatar_29.jpg',
    accentHex: '#60a5fa',
  },
  {
    id: 'molten_knight',
    name: 'Molten Knight',
    tagline: 'Obsidian Forge Plate · Magma Crest',
    rarity: 'epic',
    cost: 8200,
    imageUrl: './assets/avatars/avatar_30.jpg',
    accentHex: '#f97316',
  },
  {
    id: 'titanium_oni',
    name: 'Titanium Oni',
    tagline: 'Brushed Steel Demon · Crimson Veins',
    rarity: 'epic',
    cost: 8800,
    imageUrl: './assets/avatars/avatar_31.jpg',
    accentHex: '#ef4444',
  },
  {
    id: 'teal_operator',
    name: 'Teal Operator',
    tagline: 'Pearl Combat Collar · Holo Visor',
    rarity: 'epic',
    cost: 9400,
    imageUrl: './assets/avatars/avatar_32.jpg',
    accentHex: '#2dd4bf',
  },
  {
    id: 'nocturne_owl',
    name: 'Nocturne Owl',
    tagline: 'Cobalt Carbon Plumes · Gold Lenses',
    rarity: 'legendary',
    cost: 13750,
    imageUrl: './assets/avatars/avatar_33.jpg',
    accentHex: '#6366f1',
  },
  {
    id: 'kuro_empress',
    name: 'Kuro Empress',
    tagline: 'Gilded Tech Kimono · Scarlet Link',
    rarity: 'legendary',
    cost: 15500,
    imageUrl: './assets/avatars/avatar_34.jpg',
    accentHex: '#facc15',
  },
  {
    id: 'titan_breaker',
    name: 'Titan Breaker',
    tagline: 'Gunmetal Juggernaut · Plasma Cyan',
    rarity: 'legendary',
    cost: 17250,
    imageUrl: './assets/avatars/avatar_35.jpg',
    accentHex: '#06b6d4',
  },
  {
    id: 'hyper_violet',
    name: 'Hyper Violet',
    tagline: 'Supersonic Canopy · Neon Amethyst',
    rarity: 'legendary',
    cost: 19500,
    imageUrl: './assets/avatars/avatar_36.jpg',
    accentHex: '#c084fc',
  },
  {
    id: 'nebula_warden',
    name: 'Nebula Warden',
    tagline: 'Deep Space Visor · 24K Gold Trim',
    rarity: 'legendary',
    cost: 22000,
    imageUrl: './assets/avatars/avatar_37.jpg',
    accentHex: '#a855f7',
  },
  {
    id: 'jade_sovereign',
    name: 'Jade Sovereign',
    tagline: 'Emerald Crown Visor · Imperial Suit',
    rarity: 'mythic',
    cost: 32500,
    imageUrl: './assets/avatars/avatar_38.jpg',
    accentHex: '#10b981',
  },
  {
    id: 'storm_conduit',
    name: 'Storm Conduit',
    tagline: 'Arc Lightning Visor · Graphite Rig',
    rarity: 'mythic',
    cost: 37500,
    imageUrl: './assets/avatars/avatar_39.jpg',
    accentHex: '#38bdf8',
  },
  {
    id: 'prism_monarch',
    name: 'Prism Monarch',
    tagline: 'Faceted Diamond Chrome · Solar Aura',
    rarity: 'mythic',
    cost: 45000,
    imageUrl: './assets/avatars/avatar_40.jpg',
    accentHex: '#fde047',
  },
  // --- SERIES III: CINEMATIC PRO COLLECTION ---
  {
    id: 'unit_seven_visor',
    name: 'Unit Seven',
    tagline: 'Matte Titanium Helmet · Rain-Slick Spec',
    rarity: 'epic',
    cost: 9200,
    imageUrl: './assets/avatars/avatar_41.jpg',
    accentHex: '#38bdf8',
  },
  {
    id: 'aegis_gold_champion',
    name: 'Solar Strider',
    tagline: 'Brushed Gold Armor · Amber Optics',
    rarity: 'legendary',
    cost: 17500,
    imageUrl: './assets/avatars/avatar_42.jpg',
    accentHex: '#f59e0b',
  },
  {
    id: 'night_recon_ghost',
    name: 'Recon Phantom',
    tagline: 'Ballistic Half-Mask · Emerald Signal',
    rarity: 'legendary',
    cost: 21500,
    imageUrl: './assets/avatars/avatar_43.jpg',
    accentHex: '#10b981',
  },
  {
    id: 'pearl_android_mk9',
    name: 'Nexus Android',
    tagline: 'Pearl Titanium Chassis · Sapphire Iris',
    rarity: 'mythic',
    cost: 36000,
    imageUrl: './assets/avatars/avatar_44.jpg',
    accentHex: '#60a5fa',
  },
  {
    id: 'kinetic_apex_pilot',
    name: 'Kinetic Pilot',
    tagline: 'Carbon Aero Helmet · Iridescent Visor',
    rarity: 'mythic',
    cost: 44000,
    imageUrl: './assets/avatars/avatar_45.jpg',
    accentHex: '#fbbf24',
  },
  {
    id: 'crimson_exosuit_cmdr',
    name: 'Iron Commander',
    tagline: 'Obsidian Exosuit · Crimson Telemetry',
    rarity: 'mythic',
    cost: 52000,
    imageUrl: './assets/avatars/avatar_46.jpg',
    accentHex: '#ef4444',
  },
  // --- SERIES IV: APEX 50 COMPLETION EDITION ---
  {
    id: 'cyber_phoenix_px07',
    name: 'Cyber Phoenix',
    tagline: 'Carbon Flight Helm · Golden Amber HUD',
    rarity: 'legendary',
    cost: 23500,
    imageUrl: './assets/avatars/avatar_47.jpg',
    accentHex: '#f97316',
  },
  {
    id: 'arctic_wraith_cryo',
    name: 'Arctic Wraith',
    tagline: 'Glacier Cryo Plate · Ice-Blue Optics',
    rarity: 'legendary',
    cost: 26000,
    imageUrl: './assets/avatars/avatar_48.jpg',
    accentHex: '#38bdf8',
  },
  {
    id: 'emerald_viper_night',
    name: 'Emerald Viper',
    tagline: 'Ballistic Night Hood · Neon Jade Optics',
    rarity: 'mythic',
    cost: 39500,
    imageUrl: './assets/avatars/avatar_49.jpg',
    accentHex: '#10b981',
  },
  {
    id: 'omega_emperor_supreme',
    name: 'Omega Emperor',
    tagline: '24K Sovereign Crown · Prism Core Visor',
    rarity: 'mythic',
    cost: 58000,
    imageUrl: './assets/avatars/avatar_50.jpg',
    accentHex: '#fde047',
  },
];

/**
 * 90 Professional Bespoke Vector Avatar Frames (Series I–VI)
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
    cost: 1200,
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
    cost: 2400,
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
    cost: 2800,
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
    cost: 3100,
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
    cost: 3500,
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
    cost: 3800,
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
    cost: 6000,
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
    cost: 6600,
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
    cost: 7400,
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
    cost: 8200,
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
    cost: 9000,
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
    cost: 13250,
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
    cost: 15000,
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
    cost: 17250,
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
    cost: 19500,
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
    cost: 22000,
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
    cost: 31500,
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
    cost: 35500,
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
    cost: 38500,
    primaryHex: '#67e8f9',
    secondaryHex: '#f472b6',
    accentHex: '#fef08a',
    glowRgba: 'rgba(103, 232, 249, 0.7)',
    motif: 'quantum_prism',
  },
  // ── Series II · 20 New Bespoke Esports Vector Avatar Frames ──
  {
    id: 'frame_valkyrie_crest',
    name: 'Valkyrie Crest',
    tagline: 'Winged Cyan Crown · Starter Gift Edition',
    rarity: 'rare',
    cost: 2800,
    primaryHex: '#22d3ee',
    secondaryHex: '#1d4ed8',
    accentHex: '#e0f2fe',
    glowRgba: 'rgba(34, 211, 238, 0.58)',
    motif: 'valkyrie_crest',
  },
  {
    id: 'frame_plasma_turbine',
    name: 'Plasma Turbine',
    tagline: 'Twin Intake Fins · Electric Cobalt',
    rarity: 'rare',
    cost: 3000,
    primaryHex: '#38bdf8',
    secondaryHex: '#0369a1',
    accentHex: '#bae6fd',
    glowRgba: 'rgba(56, 189, 248, 0.5)',
    motif: 'plasma_turbine',
  },
  {
    id: 'frame_mecha_visor',
    name: 'Mecha Visor',
    tagline: 'Segmented Armor Plates · Solar Trim',
    rarity: 'rare',
    cost: 3300,
    primaryHex: '#fb923c',
    secondaryHex: '#7c2d12',
    accentHex: '#ffedd5',
    glowRgba: 'rgba(251, 146, 60, 0.5)',
    motif: 'mecha_visor',
  },
  {
    id: 'frame_storm_conduit',
    name: 'Storm Conduit',
    tagline: 'Crackling Arc Bolts · High Voltage',
    rarity: 'rare',
    cost: 3700,
    primaryHex: '#60a5fa',
    secondaryHex: '#1e3a8a',
    accentHex: '#e0f2fe',
    glowRgba: 'rgba(96, 165, 250, 0.55)',
    motif: 'storm_conduit',
  },
  {
    id: 'frame_neon_katana',
    name: 'Neon Katana',
    tagline: 'Crossed Crimson Blades · Carbon Guard',
    rarity: 'epic',
    cost: 5700,
    primaryHex: '#f43f5e',
    secondaryHex: '#4c0519',
    accentHex: '#fecdd3',
    glowRgba: 'rgba(244, 63, 94, 0.55)',
    motif: 'neon_katana',
  },
  {
    id: 'frame_hyperion_ring',
    name: 'Hyperion Ring',
    tagline: 'Dual Orbital Arcs · Amber Plasma',
    rarity: 'epic',
    cost: 6200,
    primaryHex: '#f59e0b',
    secondaryHex: '#78350f',
    accentHex: '#fef3c7',
    glowRgba: 'rgba(245, 158, 11, 0.54)',
    motif: 'hyperion_ring',
  },
  {
    id: 'frame_chrono_dial',
    name: 'Chrono Dial',
    tagline: 'Precision Tachymeter Ticks · Silver Cyan',
    rarity: 'epic',
    cost: 6600,
    primaryHex: '#94a3b8',
    secondaryHex: '#0f172a',
    accentHex: '#38bdf8',
    glowRgba: 'rgba(148, 163, 184, 0.48)',
    motif: 'chrono_dial',
  },
  {
    id: 'frame_void_shatter',
    name: 'Void Shatter',
    tagline: 'Fractured Amethyst Shards · Dark Rift',
    rarity: 'epic',
    cost: 7200,
    primaryHex: '#c084fc',
    secondaryHex: '#3b0764',
    accentHex: '#f5d0fe',
    glowRgba: 'rgba(192, 132, 252, 0.58)',
    motif: 'void_shatter',
  },
  {
    id: 'frame_aegis_bastion',
    name: 'Aegis Bastion',
    tagline: 'Reinforced Shield Crest · Titanium Steel',
    rarity: 'epic',
    cost: 7800,
    primaryHex: '#e2e8f0',
    secondaryHex: '#334155',
    accentHex: '#38bdf8',
    glowRgba: 'rgba(226, 232, 240, 0.48)',
    motif: 'aegis_bastion',
  },
  {
    id: 'frame_cyber_lotus',
    name: 'Cyber Lotus',
    tagline: 'Geometric Neon Petals · Synth Rose',
    rarity: 'epic',
    cost: 8400,
    primaryHex: '#ec4899',
    secondaryHex: '#831843',
    accentHex: '#fbcfe8',
    glowRgba: 'rgba(236, 72, 153, 0.55)',
    motif: 'cyber_lotus',
  },
  {
    id: 'frame_pulse_grid',
    name: 'Pulse Grid',
    tagline: 'Matrix Signal Nodes · Neon Mint',
    rarity: 'epic',
    cost: 9100,
    primaryHex: '#34d399',
    secondaryHex: '#064e3b',
    accentHex: '#a7f3d0',
    glowRgba: 'rgba(52, 211, 153, 0.55)',
    motif: 'pulse_grid',
  },
  {
    id: 'frame_titan_plates',
    name: 'Titan Plates',
    tagline: 'Heavy Gunmetal Bolts · Amber Lock',
    rarity: 'legendary',
    cost: 13500,
    primaryHex: '#94a3b8',
    secondaryHex: '#1e293b',
    accentHex: '#f59e0b',
    glowRgba: 'rgba(245, 158, 11, 0.52)',
    motif: 'titan_plates',
  },
  {
    id: 'frame_frost_crown',
    name: 'Frost Crown',
    tagline: 'Crystalline Ice Spires · Glacial Rim',
    rarity: 'legendary',
    cost: 15250,
    primaryHex: '#7dd3fc',
    secondaryHex: '#0369a1',
    accentHex: '#ffffff',
    glowRgba: 'rgba(125, 211, 252, 0.6)',
    motif: 'frost_crown',
  },
  {
    id: 'frame_inferno_horns',
    name: 'Inferno Horns',
    tagline: 'Forged Obsidian Horns · Molten Core',
    rarity: 'legendary',
    cost: 17250,
    primaryHex: '#f97316',
    secondaryHex: '#7f1d1d',
    accentHex: '#fde047',
    glowRgba: 'rgba(249, 115, 22, 0.62)',
    motif: 'inferno_horns',
  },
  {
    id: 'frame_orbital_halo',
    name: 'Orbital Halo',
    tagline: 'Precision Gyro Rings · Sapphire Star',
    rarity: 'legendary',
    cost: 19500,
    primaryHex: '#818cf8',
    secondaryHex: '#312e81',
    accentHex: '#e0e7ff',
    glowRgba: 'rgba(129, 140, 248, 0.6)',
    motif: 'orbital_halo',
  },
  {
    id: 'frame_nova_starburst',
    name: 'Nova Starburst',
    tagline: 'Radiant Supernova Spikes · Gold Flame',
    rarity: 'legendary',
    cost: 21750,
    primaryHex: '#facc15',
    secondaryHex: '#b45309',
    accentHex: '#fef9c3',
    glowRgba: 'rgba(250, 204, 21, 0.64)',
    motif: 'nova_starburst',
  },
  {
    id: 'frame_diamond_cut',
    name: 'Diamond Cut',
    tagline: 'Faceted Platinum Bevel · Ice Prism',
    rarity: 'mythic',
    cost: 30500,
    primaryHex: '#e0f2fe',
    secondaryHex: '#0284c7',
    accentHex: '#ffffff',
    glowRgba: 'rgba(224, 242, 254, 0.65)',
    motif: 'diamond_cut',
  },
  {
    id: 'frame_stealth_radar',
    name: 'Stealth Radar',
    tagline: 'Tactical Target Reticles · Emerald HUD',
    rarity: 'mythic',
    cost: 34000,
    primaryHex: '#10b981',
    secondaryHex: '#022c22',
    accentHex: '#6ee7b7',
    glowRgba: 'rgba(16, 185, 129, 0.64)',
    motif: 'stealth_radar',
  },
  {
    id: 'frame_seraph_feathers',
    name: 'Seraph Feathers',
    tagline: 'Ascended Gold Plumes · Celestial Arc',
    rarity: 'mythic',
    cost: 38000,
    primaryHex: '#fde047',
    secondaryHex: '#9333ea',
    accentHex: '#ffffff',
    glowRgba: 'rgba(253, 224, 71, 0.68)',
    motif: 'seraph_feathers',
  },
  {
    id: 'frame_omega_relic',
    name: 'Omega Relic',
    tagline: 'Sovereign Apex Crest · Prism Gold-Cyan',
    rarity: 'mythic',
    cost: 43000,
    primaryHex: '#22d3ee',
    secondaryHex: '#eab308',
    accentHex: '#fef08a',
    glowRgba: 'rgba(34, 211, 238, 0.72)',
    motif: 'omega_relic',
  },
  // --- SERIES III: PRO ESPORTS VECTOR FRAMES ---
  {
    id: 'frame_titanium_visor',
    name: 'Titanium Visor',
    tagline: 'Machined Gunmetal Bezel · Tactical Cyan HUD',
    rarity: 'epic',
    cost: 8800,
    primaryHex: '#94a3b8',
    secondaryHex: '#0f172a',
    accentHex: '#38bdf8',
    glowRgba: 'rgba(56, 189, 248, 0.52)',
    motif: 'titanium_visor',
  },
  {
    id: 'frame_solar_aegis',
    name: 'Solar Aegis',
    tagline: 'Brushed Gold Wing Shield · Amber Core',
    rarity: 'legendary',
    cost: 16500,
    primaryHex: '#f59e0b',
    secondaryHex: '#78350f',
    accentHex: '#fef08a',
    glowRgba: 'rgba(245, 158, 11, 0.58)',
    motif: 'solar_aegis',
  },
  {
    id: 'frame_recon_optics',
    name: 'Recon Optics',
    tagline: 'Night-Spec Rangefinder · Emerald Crosshair',
    rarity: 'legendary',
    cost: 20500,
    primaryHex: '#10b981',
    secondaryHex: '#064e3b',
    accentHex: '#6ee7b7',
    glowRgba: 'rgba(16, 185, 129, 0.56)',
    motif: 'recon_optics',
  },
  {
    id: 'frame_android_core',
    name: 'Android Core',
    tagline: 'Brushed Alloy Ring · Dual Synapse Nodes',
    rarity: 'mythic',
    cost: 34500,
    primaryHex: '#cbd5e1',
    secondaryHex: '#1e3a8a',
    accentHex: '#60a5fa',
    glowRgba: 'rgba(96, 165, 250, 0.62)',
    motif: 'android_core',
  },
  {
    id: 'frame_carbon_apex',
    name: 'Carbon Apex',
    tagline: 'Aero Racing Louvers · Champagne Trim',
    rarity: 'mythic',
    cost: 42000,
    primaryHex: '#334155',
    secondaryHex: '#0f172a',
    accentHex: '#fbbf24',
    glowRgba: 'rgba(251, 191, 36, 0.56)',
    motif: 'carbon_apex',
  },
  {
    id: 'frame_crimson_sovereign',
    name: 'Crimson Sovereign',
    tagline: 'Anodized War-Plate · Ruby Command Crest',
    rarity: 'mythic',
    cost: 49500,
    primaryHex: '#ef4444',
    secondaryHex: '#450a0a',
    accentHex: '#fca5a5',
    glowRgba: 'rgba(239, 68, 68, 0.64)',
    motif: 'crimson_sovereign',
  },
  // --- SERIES IV: APEX 50 COMPLETION FRAMES ---
  {
    id: 'frame_phoenix_wings',
    name: 'Phoenix Wings',
    tagline: 'Blazing Ember Pinions · Forged Copper Crest',
    rarity: 'legendary',
    cost: 22500,
    primaryHex: '#f97316',
    secondaryHex: '#7c2d12',
    accentHex: '#fde047',
    glowRgba: 'rgba(249, 115, 22, 0.62)',
    motif: 'phoenix_wings',
  },
  {
    id: 'frame_glacier_spire',
    name: 'Glacier Spire',
    tagline: 'Frost Crystal Shards · Cryo Platinum Edge',
    rarity: 'legendary',
    cost: 25000,
    primaryHex: '#7dd3fc',
    secondaryHex: '#0c4a6e',
    accentHex: '#f0f9ff',
    glowRgba: 'rgba(125, 211, 252, 0.64)',
    motif: 'glacier_spire',
  },
  {
    id: 'frame_viper_mandibles',
    name: 'Viper Mandibles',
    tagline: 'Stealth Emerald Fangs · Night-Spec Guard',
    rarity: 'mythic',
    cost: 37500,
    primaryHex: '#10b981',
    secondaryHex: '#022c22',
    accentHex: '#6ee7b7',
    glowRgba: 'rgba(16, 185, 129, 0.66)',
    motif: 'viper_mandibles',
  },
  {
    id: 'frame_omega_crown',
    name: 'Omega Crown',
    tagline: 'Supreme 24K Monarch · Cyan Prism Diadem',
    rarity: 'mythic',
    cost: 54000,
    primaryHex: '#fde047',
    secondaryHex: '#1e1b4b',
    accentHex: '#22d3ee',
    glowRgba: 'rgba(253, 224, 71, 0.72)',
    motif: 'omega_crown',
  },
  // --- SERIES V & VI: 40 NEW BESPOKE VECTOR FRAMES (51..90) ---
  { id: 'frame_shinobi_blades', name: 'Shinobi Blades', tagline: 'Twin Carbon Kunai · Crimson Edge', rarity: 'legendary', cost: 23000, primaryHex: '#f43f5e', secondaryHex: '#4c0519', accentHex: '#fda4af', glowRgba: 'rgba(244,63,94,0.62)', motif: 'shinobi_blades' },
  { id: 'frame_valkyrie_halo', name: 'Valkyrie Halo', tagline: 'Pearl Flight Ring · Cyan Plumes', rarity: 'legendary', cost: 25500, primaryHex: '#22d3ee', secondaryHex: '#0c4a6e', accentHex: '#e0f2fe', glowRgba: 'rgba(34,211,238,0.62)', motif: 'valkyrie_halo' },
  { id: 'frame_bronze_bastion', name: 'Bronze Bastion', tagline: 'Forged War Plates · Amber Core', rarity: 'legendary', cost: 27800, primaryHex: '#f59e0b', secondaryHex: '#78350f', accentHex: '#fde68a', glowRgba: 'rgba(245,158,11,0.6)', motif: 'bronze_bastion' },
  { id: 'frame_void_thorns', name: 'Void Thorns', tagline: 'Rift Plasma Spires · Violet Edge', rarity: 'mythic', cost: 43500, primaryHex: '#a855f7', secondaryHex: '#3b0764', accentHex: '#f0abfc', glowRgba: 'rgba(168,85,247,0.68)', motif: 'void_thorns' },
  { id: 'frame_wolf_fangs', name: 'Wolf Fangs', tagline: 'Titanium Jaw Guard · Ice Optics', rarity: 'mythic', cost: 48000, primaryHex: '#38bdf8', secondaryHex: '#0f172a', accentHex: '#e0f2fe', glowRgba: 'rgba(56,189,248,0.66)', motif: 'wolf_fangs' },
  { id: 'frame_prism_diadem', name: 'Prism Diadem', tagline: 'Ceramic Gold Halo · Diamond Cut', rarity: 'mythic', cost: 60000, primaryHex: '#67e8f9', secondaryHex: '#a16207', accentHex: '#fef08a', glowRgba: 'rgba(103,232,249,0.74)', motif: 'prism_diadem' },
  { id: 'frame_pulse_wings', name: 'Pulse Wings', tagline: 'Aero Fin Sweeps · Cyan Arc', rarity: 'rare', cost: 3200, primaryHex: '#22d3ee', secondaryHex: '#155e75', accentHex: '#a5f3fc', glowRgba: 'rgba(34,211,238,0.52)', motif: 'pulse_wings' },
  { id: 'frame_ruby_slits', name: 'Ruby Slits', tagline: 'Laser Cut Bezel · Scarlet Beam', rarity: 'rare', cost: 3450, primaryHex: '#f43f5e', secondaryHex: '#881337', accentHex: '#fecdd3', glowRgba: 'rgba(244,63,94,0.54)', motif: 'ruby_slits' },
  { id: 'frame_emerald_optics', name: 'Emerald Optics', tagline: 'Recon Tri-Dots · Mint Trim', rarity: 'rare', cost: 3750, primaryHex: '#10b981', secondaryHex: '#064e3b', accentHex: '#6ee7b7', glowRgba: 'rgba(16,185,129,0.52)', motif: 'emerald_optics' },
  { id: 'frame_cobalt_synapse', name: 'Cobalt Synapse', tagline: 'Neural Link Nodes · Sapphire Arc', rarity: 'rare', cost: 4000, primaryHex: '#60a5fa', secondaryHex: '#1e3a8a', accentHex: '#dbeafe', glowRgba: 'rgba(96,165,250,0.54)', motif: 'cobalt_synapse' },
  { id: 'frame_shogun_horns', name: 'Shogun Horns', tagline: 'Gilded Crescent Crest · Iron Guard', rarity: 'epic', cost: 6100, primaryHex: '#f59e0b', secondaryHex: '#7f1d1d', accentHex: '#fde047', glowRgba: 'rgba(245,158,11,0.58)', motif: 'shogun_horns' },
  { id: 'frame_cryo_howl', name: 'Cryo Howl', tagline: 'Glacier Fang Bezel · Frost Sheen', rarity: 'epic', cost: 6500, primaryHex: '#38bdf8', secondaryHex: '#0c4a6e', accentHex: '#f0f9ff', glowRgba: 'rgba(56,189,248,0.58)', motif: 'cryo_howl' },
  { id: 'frame_kitsune_ears', name: 'Kitsune Ears', tagline: 'Fox Crest Tips · Orchid Pulse', rarity: 'epic', cost: 6950, primaryHex: '#e879f9', secondaryHex: '#6b21a8', accentHex: '#fae8ff', glowRgba: 'rgba(232,121,249,0.58)', motif: 'kitsune_ears' },
  { id: 'frame_gold_monolith', name: 'Gold Monolith', tagline: 'Stepped Royal Slabs · 24K Edge', rarity: 'epic', cost: 7450, primaryHex: '#facc15', secondaryHex: '#1e1b4b', accentHex: '#fef08a', glowRgba: 'rgba(250,204,21,0.58)', motif: 'gold_monolith' },
  { id: 'frame_aero_fins', name: 'Aero Fins', tagline: 'Twin Stabilizers · Titanium Trim', rarity: 'epic', cost: 7900, primaryHex: '#06b6d4', secondaryHex: '#334155', accentHex: '#cffafe', glowRgba: 'rgba(6,182,212,0.55)', motif: 'aero_fins' },
  { id: 'frame_jade_recon', name: 'Jade Tactical', tagline: 'Corner Brackets · Teal Signals', rarity: 'epic', cost: 8350, primaryHex: '#2dd4bf', secondaryHex: '#115e59', accentHex: '#ccfbf1', glowRgba: 'rgba(45,212,191,0.55)', motif: 'jade_recon' },
  { id: 'frame_ember_plate', name: 'Ember Plate', tagline: 'Forged Rivet Rail · Orange Spark', rarity: 'epic', cost: 8750, primaryHex: '#fb923c', secondaryHex: '#7c2d12', accentHex: '#ffedd5', glowRgba: 'rgba(251,146,60,0.56)', motif: 'ember_plate' },
  { id: 'frame_indigo_ring', name: 'Indigo Ring', tagline: 'Dual Gyro Arcs · Platinum Glow', rarity: 'epic', cost: 9250, primaryHex: '#818cf8', secondaryHex: '#312e81', accentHex: '#e0e7ff', glowRgba: 'rgba(129,140,248,0.58)', motif: 'indigo_ring' },
  { id: 'frame_ronin_edge', name: 'Ronin Edge', tagline: 'Crossed Jade Blades · Shadow Steel', rarity: 'legendary', cost: 13800, primaryHex: '#34d399', secondaryHex: '#022c22', accentHex: '#a7f3d0', glowRgba: 'rgba(52,211,153,0.6)', motif: 'ronin_edge' },
  { id: 'frame_scarlet_howl', name: 'Scarlet Howl', tagline: 'Crimson Wolf Guard · Iron Spikes', rarity: 'legendary', cost: 15200, primaryHex: '#ef4444', secondaryHex: '#450a0a', accentHex: '#fca5a5', glowRgba: 'rgba(239,68,68,0.62)', motif: 'scarlet_howl' },
  { id: 'frame_azure_kitsune', name: 'Azure Kitsune', tagline: 'Sapphire Ears · Twin Starlight', rarity: 'legendary', cost: 16800, primaryHex: '#38bdf8', secondaryHex: '#1d4ed8', accentHex: '#e0f2fe', glowRgba: 'rgba(56,189,248,0.62)', motif: 'azure_kitsune' },
  { id: 'frame_orchid_crown', name: 'Orchid Crown', tagline: 'Royal Amethyst Spires · Neon Core', rarity: 'legendary', cost: 18400, primaryHex: '#d946ef', secondaryHex: '#581c87', accentHex: '#f5d0fe', glowRgba: 'rgba(217,70,239,0.64)', motif: 'orchid_crown' },
  { id: 'frame_teal_vector', name: 'Teal Vector', tagline: 'Precision Speed Vanes · Mint Beam', rarity: 'legendary', cost: 19900, primaryHex: '#5eead4', secondaryHex: '#0f766e', accentHex: '#f0fdfa', glowRgba: 'rgba(94,234,212,0.6)', motif: 'teal_vector' },
  { id: 'frame_amethyst_cowl', name: 'Amethyst Cowl', tagline: 'Void Winged Frame · Violet Aura', rarity: 'legendary', cost: 21400, primaryHex: '#c084fc', secondaryHex: '#2e1065', accentHex: '#f3e8ff', glowRgba: 'rgba(192,132,252,0.64)', motif: 'amethyst_cowl' },
  { id: 'frame_solar_guard', name: 'Solar Guard', tagline: 'Gilded Shield Bevel · Sun Core', rarity: 'legendary', cost: 23200, primaryHex: '#fbbf24', secondaryHex: '#78350f', accentHex: '#fef3c7', glowRgba: 'rgba(251,191,36,0.62)', motif: 'solar_guard' },
  { id: 'frame_ice_synapse', name: 'Ice Synapse', tagline: 'Cryo Circuit Ring · White Prism', rarity: 'legendary', cost: 24900, primaryHex: '#7dd3fc', secondaryHex: '#0369a1', accentHex: '#ffffff', glowRgba: 'rgba(125,211,252,0.65)', motif: 'ice_synapse' },
  { id: 'frame_sakura_blade', name: 'Sakura Blade', tagline: 'Blossom Steel Crest · Pink Edge', rarity: 'legendary', cost: 26600, primaryHex: '#f472b6', secondaryHex: '#831843', accentHex: '#fce7f3', glowRgba: 'rgba(244,114,182,0.64)', motif: 'sakura_blade' },
  { id: 'frame_forest_fang', name: 'Forest Fang', tagline: 'Neon Predator Guard · Lime Bolts', rarity: 'legendary', cost: 28200, primaryHex: '#4ade80', secondaryHex: '#14532d', accentHex: '#dcfce7', glowRgba: 'rgba(74,222,128,0.62)', motif: 'forest_fang' },
  { id: 'frame_sunburst_ears', name: 'Sunburst Fox', tagline: 'Radiant Gold Pinions · Solar Tip', rarity: 'mythic', cost: 32800, primaryHex: '#fde047', secondaryHex: '#b45309', accentHex: '#ffffff', glowRgba: 'rgba(253,224,71,0.68)', motif: 'sunburst_ears' },
  { id: 'frame_ocean_diadem', name: 'Ocean Diadem', tagline: 'Cerulean Monarch · Aqua Diamonds', rarity: 'mythic', cost: 35900, primaryHex: '#22d3ee', secondaryHex: '#0c4a6e', accentHex: '#fef08a', glowRgba: 'rgba(34,211,238,0.68)', motif: 'ocean_diadem' },
  { id: 'frame_rose_interceptor', name: 'Rose Interceptor', tagline: 'Supersonic Wings · Neon Coral', rarity: 'mythic', cost: 38600, primaryHex: '#fb7185', secondaryHex: '#881337', accentHex: '#ffe4e6', glowRgba: 'rgba(251,113,133,0.68)', motif: 'rose_interceptor' },
  { id: 'frame_nebula_hood', name: 'Nebula Halo', tagline: 'Deep Space Arcs · Starlight Gems', rarity: 'mythic', cost: 41200, primaryHex: '#a5b4fc', secondaryHex: '#312e81', accentHex: '#e0e7ff', glowRgba: 'rgba(165,180,252,0.7)', motif: 'nebula_hood' },
  { id: 'frame_cyan_prism_rig', name: 'Cyan Prism Rig', tagline: 'Faceted Ice Octagon · Aqua Core', rarity: 'mythic', cost: 44000, primaryHex: '#67e8f9', secondaryHex: '#0e7490', accentHex: '#ecfeff', glowRgba: 'rgba(103,232,249,0.7)', motif: 'cyan_prism_rig' },
  { id: 'frame_copper_android', name: 'Copper Titan', tagline: 'Bronze Circuit Guard · Ember Gem', rarity: 'mythic', cost: 46800, primaryHex: '#fdba74', secondaryHex: '#431407', accentHex: '#ffedd5', glowRgba: 'rgba(253,186,116,0.68)', motif: 'copper_android' },
  { id: 'frame_cosmic_kabuto', name: 'Cosmic Shogun', tagline: 'Void Crescent Horns · Prism Gold', rarity: 'mythic', cost: 50000, primaryHex: '#e879f9', secondaryHex: '#1e1b4b', accentHex: '#22d3ee', glowRgba: 'rgba(232,121,249,0.72)', motif: 'cosmic_kabuto' },
  { id: 'frame_quartz_wolf', name: 'Quartz Alpha', tagline: 'Pearl Fang Armor · Solar Crest', rarity: 'mythic', cost: 53000, primaryHex: '#facc15', secondaryHex: '#44403c', accentHex: '#fef9c3', glowRgba: 'rgba(250,204,21,0.7)', motif: 'quartz_wolf' },
  { id: 'frame_jade_kitsune', name: 'Jade Spirit', tagline: 'Imperial Mint Ears · Emerald Rim', rarity: 'mythic', cost: 56200, primaryHex: '#10b981', secondaryHex: '#064e3b', accentHex: '#d1fae5', glowRgba: 'rgba(16,185,129,0.7)', motif: 'jade_kitsune' },
  { id: 'frame_crimson_diadem', name: 'Crimson Emperor', tagline: 'Ruby Sovereign Crown · Gold Trim', rarity: 'mythic', cost: 59500, primaryHex: '#f43f5e', secondaryHex: '#450a0a', accentHex: '#fde047', glowRgba: 'rgba(244,63,94,0.72)', motif: 'crimson_diadem' },
  { id: 'frame_aurora_wings', name: 'Aurora Wings', tagline: 'Skyline Pinions · Dual Neon Arc', rarity: 'mythic', cost: 63500, primaryHex: '#38bdf8', secondaryHex: '#6d28d9', accentHex: '#f0abfc', glowRgba: 'rgba(56,189,248,0.74)', motif: 'aurora_wings' },
  { id: 'frame_astral_sovereign', name: 'Astral Sovereign', tagline: 'Zenith Grand Crown · Eternal Halo', rarity: 'mythic', cost: 69000, primaryHex: '#fde047', secondaryHex: '#0e7490', accentHex: '#67e8f9', glowRgba: 'rgba(253,224,71,0.76)', motif: 'astral_sovereign' },
];

export function getAvatarItemConfig(id: string | undefined): AvatarItemConfig {
  return AVATAR_ITEMS.find((item) => item.id === id) ?? AVATAR_ITEMS[0];
}

export function getAvatarFrameConfig(id: string | undefined): AvatarFrameConfig {
  return AVATAR_FRAMES.find((frame) => frame.id === id) ?? AVATAR_FRAMES[0];
}
