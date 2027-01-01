import { MAX_RUNNER_LEVEL } from './squadMatch';

export type LevelBadgeShape =
  | 'hex'
  | 'shield'
  | 'diamond'
  | 'chevron'
  | 'octagon'
  | 'crest'
  | 'star_shield'
  | 'crown_crest'
  | 'wings_hex'
  | 'apex_aegis';

export type LevelBadgeMotif =
  | 'spark'
  | 'bolt'
  | 'chevron'
  | 'star'
  | 'wings'
  | 'gem'
  | 'laurel'
  | 'crown'
  | 'prism'
  | 'phoenix';

export interface LevelBadgeSpec {
  level: number;
  id: string;
  title: string;
  shortCode: string;
  shape: LevelBadgeShape;
  motif: LevelBadgeMotif;
  tierBand: number; // 0..9 across levels 1..100
  pipCount: number; // 0..5 decorative tier pips/stars unique per level
  ringStyle: 'solid' | 'double' | 'dashed' | 'beveled' | 'notched';
  primaryHex: string;
  secondaryHex: string;
  accentHex: string;
  bgHex: string;
  textHex: string;
  glowRgba: string;
  borderClass: string;
}

interface TierBandConfig {
  tierBand: number;
  minLevel: number;
  maxLevel: number;
  shape: LevelBadgeShape;
  motif: LevelBadgeMotif;
  prefix: string;
  primaryHex: string;
  secondaryHex: string;
  accentHex: string;
  bgHex: string;
  textHex: string;
  borderClass: string;
}

const TIER_BANDS: readonly TierBandConfig[] = [
  { tierBand: 0, minLevel: 1, maxLevel: 10, shape: 'hex', motif: 'spark', prefix: 'STRIDER', primaryHex: '#38bdf8', secondaryHex: '#0284c7', accentHex: '#bae6fd', bgHex: '#0a1929', textHex: '#e0f2fe', borderClass: 'border-sky-400/70' },
  { tierBand: 1, minLevel: 11, maxLevel: 20, shape: 'chevron', motif: 'bolt', prefix: 'VANGUARD', primaryHex: '#34d399', secondaryHex: '#059669', accentHex: '#a7f3d0', bgHex: '#072018', textHex: '#d1fae5', borderClass: 'border-emerald-400/75' },
  { tierBand: 2, minLevel: 21, maxLevel: 30, shape: 'shield', motif: 'chevron', prefix: 'SPRINTER', primaryHex: '#22d3ee', secondaryHex: '#0891b2', accentHex: '#a5f3fc', bgHex: '#061c24', textHex: '#cffafe', borderClass: 'border-cyan-400/75' },
  { tierBand: 3, minLevel: 31, maxLevel: 40, shape: 'diamond', motif: 'star', prefix: 'PHANTOM', primaryHex: '#818cf8', secondaryHex: '#4f46e5', accentHex: '#c7d2fe', bgHex: '#10122c', textHex: '#e0e7ff', borderClass: 'border-indigo-400/75' },
  { tierBand: 4, minLevel: 41, maxLevel: 50, shape: 'octagon', motif: 'gem', prefix: 'TITAN', primaryHex: '#c084fc', secondaryHex: '#7e22ce', accentHex: '#e9d5ff', bgHex: '#1a0c2b', textHex: '#f3e8ff', borderClass: 'border-purple-400/75' },
  { tierBand: 5, minLevel: 51, maxLevel: 60, shape: 'crest', motif: 'wings', prefix: 'SENTINEL', primaryHex: '#f472b6', secondaryHex: '#be185d', accentHex: '#fbcfe8', bgHex: '#240b19', textHex: '#fce7f3', borderClass: 'border-pink-400/75' },
  { tierBand: 6, minLevel: 61, maxLevel: 70, shape: 'star_shield', motif: 'laurel', prefix: 'VALKYRIE', primaryHex: '#fb923c', secondaryHex: '#c2410c', accentHex: '#fed7aa', bgHex: '#261206', textHex: '#ffedd5', borderClass: 'border-orange-400/80' },
  { tierBand: 7, minLevel: 71, maxLevel: 80, shape: 'crown_crest', motif: 'prism', prefix: 'SOVEREIGN', primaryHex: '#facc15', secondaryHex: '#a16207', accentHex: '#fef08a', bgHex: '#241a05', textHex: '#fef9c3', borderClass: 'border-yellow-300/80' },
  { tierBand: 8, minLevel: 81, maxLevel: 90, shape: 'wings_hex', motif: 'crown', prefix: 'MYTHIC', primaryHex: '#fb7185', secondaryHex: '#be123c', accentHex: '#fecdd3', bgHex: '#26080f', textHex: '#ffe4e6', borderClass: 'border-rose-400/85' },
  { tierBand: 9, minLevel: 91, maxLevel: 100, shape: 'apex_aegis', motif: 'phoenix', prefix: 'APEX', primaryHex: '#fde047', secondaryHex: '#f97316', accentHex: '#67e8f9', bgHex: '#1d1208', textHex: '#fefce8', borderClass: 'border-amber-300/90' },
];

const LEVEL_RANK_MARKS = [
  'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X',
] as const;

const RING_STYLES: readonly LevelBadgeSpec['ringStyle'][] = [
  'solid',
  'beveled',
  'double',
  'notched',
  'dashed',
];

const SUB_HUE_SHIFTS = [
  { p: 0, s: 0 },
  { p: 14, s: -10 },
  { p: -14, s: 12 },
  { p: 24, s: 8 },
  { p: -24, s: -8 },
  { p: 32, s: -14 },
  { p: -32, s: 16 },
  { p: 18, s: 20 },
  { p: -18, s: -18 },
  { p: 40, s: 0 },
] as const;

function shiftHexColor(hex: string, delta: number): string {
  const clean = hex.replace('#', '');
  const r = Math.max(0, Math.min(255, parseInt(clean.slice(0, 2), 16) + delta));
  const g = Math.max(0, Math.min(255, parseInt(clean.slice(2, 4), 16) + Math.round(delta * 0.7)));
  const b = Math.max(0, Math.min(255, parseInt(clean.slice(4, 6), 16) - Math.round(delta * 0.5)));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Generates a unique tactical SVG crest badge specification for every single runner level (1..100).
 * Every level has a distinct ID, title, color grading, ring style, emblem shape, and tier pip count.
 */
export function getLevelBadgeSpec(rawLevel: number): LevelBadgeSpec {
  const level = Math.max(
    1,
    Math.min(MAX_RUNNER_LEVEL, Math.floor(Number.isFinite(rawLevel) ? rawLevel : 1)),
  );
  const bandIdx = Math.min(TIER_BANDS.length - 1, Math.floor((level - 1) / 10));
  const band = TIER_BANDS[bandIdx];
  const stepInBand = (level - 1) % 10; // 0..9
  const shift = SUB_HUE_SHIFTS[stepInBand];

  // Ensure every single level in a band rotates slightly in tone, rim style, and pip count
  const primaryHex = stepInBand === 0 ? band.primaryHex : shiftHexColor(band.primaryHex, shift.p);
  const secondaryHex = stepInBand === 0 ? band.secondaryHex : shiftHexColor(band.secondaryHex, shift.s);
  const ringStyle = RING_STYLES[(level - 1) % RING_STYLES.length];
  const pipCount = (stepInBand % 5) + 1; // 1..5 stars/pips
  const numeral = LEVEL_RANK_MARKS[stepInBand];

  return {
    level,
    id: `lvl_badge_${level}`,
    title: `${band.prefix} ${numeral}`,
    shortCode: `LV${level}`,
    shape: band.shape,
    motif: band.motif,
    tierBand: band.tierBand,
    pipCount,
    ringStyle,
    primaryHex,
    secondaryHex,
    accentHex: band.accentHex,
    bgHex: band.bgHex,
    textHex: band.textHex,
    glowRgba: hexToRgba(primaryHex, 0.42),
    borderClass: band.borderClass,
  };
}
