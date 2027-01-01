import React, { useId } from 'react';
import type { AchievementIconId, AchievementRarity } from '../game/economy';

interface AchievementBadgeSvgProps {
  id: string;
  rarity: AchievementRarity;
  icon: AchievementIconId;
  unlocked: boolean;
  className?: string;
}

interface RarityPalette {
  rimLight: string;
  rimMid: string;
  rimDark: string;
  coreTop: string;
  coreMid: string;
  coreBottom: string;
  accent: string;
  accentSoft: string;
  ribbon: string;
  ribbonDark: string;
  glow: string;
  stars: number;
}

const PALETTES: Record<AchievementRarity, RarityPalette> = {
  bronze: {
    rimLight: '#fed7aa',
    rimMid: '#c26d38',
    rimDark: '#5c2810',
    coreTop: '#2b160d',
    coreMid: '#180d0a',
    coreBottom: '#0a0606',
    accent: '#fdba74',
    accentSoft: '#fb923c',
    ribbon: '#9a4720',
    ribbonDark: '#58240c',
    glow: 'rgba(251, 146, 60, 0.34)',
    stars: 1,
  },
  silver: {
    rimLight: '#f8fafc',
    rimMid: '#94a3b8',
    rimDark: '#334155',
    coreTop: '#16243b',
    coreMid: '#0d1626',
    coreBottom: '#060b14',
    accent: '#bae6fd',
    accentSoft: '#7dd3fc',
    ribbon: '#475569',
    ribbonDark: '#1e293b',
    glow: 'rgba(125, 211, 252, 0.34)',
    stars: 2,
  },
  gold: {
    rimLight: '#fef9c3',
    rimMid: '#eab308',
    rimDark: '#713f12',
    coreTop: '#2c1f08',
    coreMid: '#191206',
    coreBottom: '#0a0803',
    accent: '#fef08a',
    accentSoft: '#facc15',
    ribbon: '#b45309',
    ribbonDark: '#5f2804',
    glow: 'rgba(250, 204, 21, 0.42)',
    stars: 3,
  },
  platinum: {
    rimLight: '#f0f9ff',
    rimMid: '#38bdf8',
    rimDark: '#075985',
    coreTop: '#0d2945',
    coreMid: '#081a2e',
    coreBottom: '#040b16',
    accent: '#a5f3fc',
    accentSoft: '#22d3ee',
    ribbon: '#0284c7',
    ribbonDark: '#083a5c',
    glow: 'rgba(56, 189, 248, 0.46)',
    stars: 4,
  },
  mythic: {
    rimLight: '#fae8ff',
    rimMid: '#c026d3',
    rimDark: '#4a044e',
    coreTop: '#260d3d',
    coreMid: '#140928',
    coreBottom: '#070512',
    accent: '#6ee7b7',
    accentSoft: '#d946ef',
    ribbon: '#7e22ce',
    ribbonDark: '#3b0764',
    glow: 'rgba(192, 38, 211, 0.48)',
    stars: 5,
  },
};

const LOCKED_PALETTE: RarityPalette = {
  rimLight: '#64748b',
  rimMid: '#334155',
  rimDark: '#161e2e',
  coreTop: '#101827',
  coreMid: '#0b111e',
  coreBottom: '#050810',
  accent: '#64748b',
  accentSoft: '#475569',
  ribbon: '#1e293b',
  ribbonDark: '#0f172a',
  glow: 'rgba(15, 23, 42, 0)',
  stars: 0,
};

function renderBadgeIcon(icon: AchievementIconId, stroke: string, accentSoft: string, gradId: string) {
  switch (icon) {
    case 'crown':
      return (
        <g>
          <path
            d="M21 44 L24 27 L32 34 L40 22 L48 34 L56 27 L59 44 Z"
            fill={`url(#${gradId})`}
            fillOpacity="0.34"
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <rect x="21" y="47.5" width="38" height="3.2" rx="1.6" fill={accentSoft} fillOpacity="0.55" stroke={stroke} strokeWidth="1.2" />
          <circle cx="40" cy="20.5" r="2.2" fill={stroke} />
          <circle cx="24" cy="25" r="1.8" fill={stroke} />
          <circle cx="56" cy="25" r="1.8" fill={stroke} />
          <circle cx="40" cy="36.5" r="2.3" fill="#ffffff" fillOpacity="0.9" />
        </g>
      );
    case 'bolt':
      return (
        <g>
          <path
            d="M44 17 L25 40 H38.5 L34.5 57 L55 32.5 H41.5 Z"
            fill={`url(#${gradId})`}
            fillOpacity="0.42"
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M41.5 23 L31 37 H38" fill="none" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );
    case 'coins':
      return (
        <g>
          <ellipse cx="36" cy="30.5" rx="12" ry="5.2" fill={`url(#${gradId})`} fillOpacity="0.36" stroke={stroke} strokeWidth="2.2" />
          <path d="M24 30.5 V39.5 C24 42.5 29.4 45 36 45 C42.6 45 48 42.5 48 39.5 V30.5" fill={accentSoft} fillOpacity="0.16" stroke={stroke} strokeWidth="2.1" />
          <path d="M28 42.5 V49 C28 52 33.4 54.5 40 54.5 C46.6 54.5 52 52 52 49 V38.5" fill={accentSoft} fillOpacity="0.18" stroke={stroke} strokeWidth="2" />
          <circle cx="36" cy="30.5" r="2" fill="#ffffff" fillOpacity="0.88" />
        </g>
      );
    case 'speed':
      return (
        <g>
          <path
            d="M22 45 A19 19 0 1 1 58 45"
            fill="none"
            stroke={accentSoft}
            strokeOpacity="0.32"
            strokeWidth="5.2"
            strokeLinecap="round"
          />
          <path
            d="M22 45 A19 19 0 1 1 58 45"
            fill="none"
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <line x1="40" y1="42" x2="52" y2="29.5" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="40" cy="42" r="3.6" fill={stroke} />
          <circle cx="40" cy="42" r="1.5" fill="#060b14" />
          <line x1="27" y1="49.5" x2="53" y2="49.5" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeOpacity="0.65" />
        </g>
      );
    case 'shield':
      return (
        <g>
          <path
            d="M40 19 L55.5 25.5 V38 C55.5 47.2 48.8 53.4 40 56.5 C31.2 53.4 24.5 47.2 24.5 38 V25.5 Z"
            fill={`url(#${gradId})`}
            fillOpacity="0.32"
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <polyline
            points="33,38 38,43 48,31.5"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      );
    case 'flame':
      return (
        <g>
          <path
            d="M40 17.5 C46.5 24.8 53.5 31 53.5 41.2 C53.5 49.4 47.5 55.5 40 55.5 C32.5 55.5 26.5 49.4 26.5 41.2 C26.5 34.8 29.8 30.8 33 27.6 C33 31.8 35.5 33.8 37.5 32.8 C36 27.8 37.5 21.8 40 17.5 Z"
            fill={`url(#${gradId})`}
            fillOpacity="0.38"
            stroke={stroke}
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <path
            d="M40 34.5 C42.8 38.5 45.2 41 45.2 45 C45.2 48.2 42.9 50.8 40 50.8 C37.1 50.8 34.8 48.2 34.8 45 C34.8 41.2 37.2 38.6 40 34.5 Z"
            fill="#ffffff"
            fillOpacity="0.72"
          />
        </g>
      );
    case 'compass':
      return (
        <g>
          <circle cx="40" cy="37" r="16.2" fill={`url(#${gradId})`} fillOpacity="0.2" stroke={stroke} strokeWidth="2.2" />
          <line x1="40" y1="21.5" x2="40" y2="24.5" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          <line x1="40" y1="49.5" x2="40" y2="52.5" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          <line x1="24.5" y1="37" x2="27.5" y2="37" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          <line x1="52.5" y1="37" x2="55.5" y2="37" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          <polygon points="40,24.5 44.2,37 40,49.5 35.8,37" fill={`url(#${gradId})`} fillOpacity="0.52" stroke={stroke} strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points="40,24.5 44.2,37 40,37" fill="#ffffff" fillOpacity="0.72" />
          <circle cx="40" cy="37" r="2.1" fill="#ffffff" />
        </g>
      );
    case 'trophy':
    default:
      return (
        <g>
          <path
            d="M27.5 21.5 H52.5 V31.5 C52.5 38.8 47 44 40 44 C33 44 27.5 38.8 27.5 31.5 Z"
            fill={`url(#${gradId})`}
            fillOpacity="0.36"
            stroke={stroke}
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <path d="M27.5 24.5 H21.5 V29.8 C21.5 33.4 24.2 36 27.5 36" fill="none" stroke={stroke} strokeWidth="2.1" strokeLinecap="round" />
          <path d="M52.5 24.5 H58.5 V29.8 C58.5 33.4 55.8 36 52.5 36" fill="none" stroke={stroke} strokeWidth="2.1" strokeLinecap="round" />
          <line x1="40" y1="44" x2="40" y2="51" stroke={stroke} strokeWidth="2.8" />
          <rect x="30.5" y="50.5" width="19" height="3.2" rx="1.6" fill={accentSoft} stroke={stroke} strokeWidth="1.2" />
          <polygon points="40,27 41.8,31 46,31.5 42.9,34.4 43.7,38.5 40,36.5 36.3,38.5 37.1,34.4 34,31.5 38.2,31" fill="#ffffff" fillOpacity="0.88" />
        </g>
      );
  }
}

/**
 * Professional metallic esports crest SVG emblem for Runner Achievements & Badges.
 */
export function AchievementBadgeSvg({
  id,
  rarity,
  icon,
  unlocked,
  className = 'w-16 h-16',
}: AchievementBadgeSvgProps) {
  const reactUid = useId().replace(/[:]/g, '_');
  const palette = unlocked ? PALETTES[rarity] : LOCKED_PALETTE;
  const uid = `bdg_${reactUid}_${id.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
  const starCount = unlocked ? Math.min(5, palette.stars) : 0;

  return (
    <svg
      viewBox="0 0 80 86"
      className={className}
      aria-hidden="true"
      style={
        unlocked
          ? { filter: `drop-shadow(0 5px 14px ${palette.glow})` }
          : undefined
      }
    >
      <defs>
        <linearGradient id={`${uid}_rim`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={palette.rimLight} />
          <stop offset="42%" stopColor={palette.rimMid} />
          <stop offset="76%" stopColor={palette.rimDark} />
          <stop offset="100%" stopColor={palette.rimMid} />
        </linearGradient>
        <linearGradient id={`${uid}_core`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={palette.coreTop} />
          <stop offset="52%" stopColor={palette.coreMid} />
          <stop offset="100%" stopColor={palette.coreBottom} />
        </linearGradient>
        <linearGradient id={`${uid}_ribbon`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={palette.ribbon} />
          <stop offset="100%" stopColor={palette.ribbonDark} />
        </linearGradient>
        <linearGradient id={`${uid}_glyph`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={palette.accent} />
          <stop offset="100%" stopColor={palette.accentSoft} />
        </linearGradient>
        <linearGradient id={`${uid}_sheen`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity={unlocked ? 0.34 : 0.08} />
          <stop offset="44%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Outer winged tactical crest ears */}
      <polygon
        points="10,22 20,16 20,53 10,48"
        fill={`url(#${uid}_ribbon)`}
        stroke={palette.rimMid}
        strokeWidth="1.2"
        strokeLinejoin="round"
        opacity={unlocked ? 0.94 : 0.45}
      />
      <polygon
        points="70,22 60,16 60,53 70,48"
        fill={`url(#${uid}_ribbon)`}
        stroke={palette.rimMid}
        strokeWidth="1.2"
        strokeLinejoin="round"
        opacity={unlocked ? 0.94 : 0.45}
      />

      {/* Primary beveled metallic shield-hexagon frame */}
      <polygon
        points="40,3.5 67.5,17.5 67.5,52.5 40,72.5 12.5,52.5 12.5,17.5"
        fill={`url(#${uid}_rim)`}
        stroke={palette.rimLight}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />

      {/* Subtle chamfered inner bevel */}
      <polygon
        points="40,7.5 63.5,19.8 63.5,50.5 40,68 16.5,50.5 16.5,19.8"
        fill={palette.rimDark}
        opacity="0.72"
      />

      {/* Recessed dark metallic enamel core */}
      <polygon
        points="40,10 61,21 61,49 40,65 19,49 19,21"
        fill={`url(#${uid}_core)`}
        stroke={palette.rimDark}
        strokeWidth="1.3"
        strokeLinejoin="round"
      />

      {/* Inner hairline tech-circuit ring */}
      <polygon
        points="40,14 57,23 57,47 40,60 23,47 23,23"
        fill="none"
        stroke={palette.accent}
        strokeOpacity={unlocked ? 0.36 : 0.14}
        strokeWidth="0.9"
        strokeDasharray="3 2.5"
      />

      {/* Micro corner rivets */}
      <circle cx="40" cy="12.5" r="1.1" fill={palette.rimLight} opacity={unlocked ? 0.75 : 0.25} />
      <circle cx="20.5" cy="22.8" r="1" fill={palette.rimLight} opacity={unlocked ? 0.65 : 0.2} />
      <circle cx="59.5" cy="22.8" r="1" fill={palette.rimLight} opacity={unlocked ? 0.65 : 0.2} />

      {/* Specular diagonal crystal reflection */}
      <polygon
        points="40,10 61,21 40,41 19,21"
        fill={`url(#${uid}_sheen)`}
      />

      {/* Center Achievement Vector Emblem */}
      <g opacity={unlocked ? 1 : 0.45}>
        {renderBadgeIcon(icon, palette.accent, palette.accentSoft, `${uid}_glyph`)}
      </g>

      {/* Bottom metallic tier chevron ribbon */}
      <polygon
        points="19.5,67.5 60.5,67.5 55.5,80.5 40,83.5 24.5,80.5"
        fill={`url(#${uid}_ribbon)`}
        stroke={palette.rimLight}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />

      {/* Tier Pips / Diamonds on Ribbon */}
      {starCount > 0 ? (
        Array.from({ length: starCount }).map((_, idx) => {
          const spacing = 7.2;
          const cx = 40 + (idx - (starCount - 1) / 2) * spacing;
          return (
            <polygon
              key={idx}
              points={`${cx},71.5 ${cx + 2.3},75 ${cx},78.5 ${cx - 2.3},75`}
              fill={palette.rimLight}
            />
          );
        })
      ) : (
        <line
          x1="31"
          y1="75.2"
          x2="49"
          y2="75.2"
          stroke="#64748b"
          strokeWidth="2"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}
