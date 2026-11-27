import React from 'react';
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
  coreBottom: string;
  accent: string;
  ribbon: string;
  glow: string;
  stars: number;
}

const PALETTES: Record<AchievementRarity, RarityPalette> = {
  bronze: {
    rimLight: '#fdba74',
    rimMid: '#c26d38',
    rimDark: '#6b3216',
    coreTop: '#24140e',
    coreBottom: '#0d0807',
    accent: '#fb923c',
    ribbon: '#9a4720',
    glow: 'rgba(251, 146, 60, 0.36)',
    stars: 1,
  },
  silver: {
    rimLight: '#f1f5f9',
    rimMid: '#94a3b8',
    rimDark: '#475569',
    coreTop: '#111d30',
    coreBottom: '#070d18',
    accent: '#7dd3fc',
    ribbon: '#334155',
    glow: 'rgba(125, 211, 252, 0.38)',
    stars: 2,
  },
  gold: {
    rimLight: '#fef08a',
    rimMid: '#eab308',
    rimDark: '#854d0e',
    coreTop: '#241a08',
    coreBottom: '#0e0a04',
    accent: '#fde047',
    ribbon: '#a16207',
    glow: 'rgba(250, 204, 21, 0.45)',
    stars: 3,
  },
  platinum: {
    rimLight: '#e0f2fe',
    rimMid: '#38bdf8',
    rimDark: '#0369a1',
    coreTop: '#0b2239',
    coreBottom: '#050d1a',
    accent: '#67e8f9',
    ribbon: '#0284c7',
    glow: 'rgba(56, 189, 248, 0.5)',
    stars: 4,
  },
  mythic: {
    rimLight: '#f5d0fe',
    rimMid: '#c026d3',
    rimDark: '#581c87',
    coreTop: '#1f0d33',
    coreBottom: '#090616',
    accent: '#34d399',
    ribbon: '#7e22ce',
    glow: 'rgba(192, 38, 211, 0.52)',
    stars: 5,
  },
};

const LOCKED_PALETTE: RarityPalette = {
  rimLight: '#64748b',
  rimMid: '#334155',
  rimDark: '#1e293b',
  coreTop: '#0f172a',
  coreBottom: '#060a14',
  accent: '#64748b',
  ribbon: '#1e293b',
  glow: 'rgba(15, 23, 42, 0)',
  stars: 0,
};

function renderBadgeIcon(icon: AchievementIconId, stroke: string, fill: string) {
  switch (icon) {
    case 'crown':
      return (
        <g>
          <path
            d="M21 44 L24 27 L32 34 L40 23 L48 34 L56 27 L59 44 Z"
            fill={fill}
            fillOpacity="0.22"
            stroke={stroke}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <line x1="21" y1="49" x2="59" y2="49" stroke={stroke} strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="40" cy="21" r="2.3" fill={stroke} />
          <circle cx="24" cy="25" r="1.9" fill={stroke} />
          <circle cx="56" cy="25" r="1.9" fill={stroke} />
        </g>
      );
    case 'bolt':
      return (
        <path
          d="M44 18 L26 40 H39 L35 56 L54 33 H41 Z"
          fill={fill}
          fillOpacity="0.25"
          stroke={stroke}
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
      );
    case 'coins':
      return (
        <g>
          <ellipse cx="36" cy="31" rx="12" ry="5.5" fill={fill} fillOpacity="0.24" stroke={stroke} strokeWidth="2.4" />
          <path d="M24 31 V40 C24 43 29.4 45.5 36 45.5 C42.6 45.5 48 43 48 40 V31" fill="none" stroke={stroke} strokeWidth="2.4" />
          <path d="M28 43 V49 C28 52 33.4 54.5 40 54.5 C46.6 54.5 52 52 52 49 V39" fill="none" stroke={stroke} strokeWidth="2.2" />
          <circle cx="36" cy="31" r="2.2" fill={stroke} />
        </g>
      );
    case 'speed':
      return (
        <g>
          <path
            d="M22 45 A19 19 0 1 1 58 45"
            fill="none"
            stroke={stroke}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <line x1="40" y1="42" x2="52" y2="30" stroke={stroke} strokeWidth="3" strokeLinecap="round" />
          <circle cx="40" cy="42" r="3.4" fill={stroke} />
          <line x1="27" y1="49" x2="53" y2="49" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeOpacity="0.7" />
        </g>
      );
    case 'shield':
      return (
        <g>
          <path
            d="M40 20 L55 26 V38 C55 47 48.5 53 40 56 C31.5 53 25 47 25 38 V26 Z"
            fill={fill}
            fillOpacity="0.22"
            stroke={stroke}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <polyline
            points="33,38 38,43 48,32"
            fill="none"
            stroke={stroke}
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      );
    case 'flame':
      return (
        <path
          d="M40 18 C46 25 53 31 53 41 C53 49 47.2 55 40 55 C32.8 55 27 49 27 41 C27 35 30 31 33 28 C33 32 35.5 34 37.5 33 C36 28 37.5 22 40 18 Z"
          fill={fill}
          fillOpacity="0.24"
          stroke={stroke}
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
      );
    case 'compass':
      return (
        <g>
          <circle cx="40" cy="37" r="16" fill={fill} fillOpacity="0.16" stroke={stroke} strokeWidth="2.4" />
          <polygon points="40,24 44.5,37 40,50 35.5,37" fill={fill} fillOpacity="0.32" stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
          <circle cx="40" cy="37" r="2.2" fill={stroke} />
        </g>
      );
    case 'trophy':
    default:
      return (
        <g>
          <path
            d="M28 22 H52 V32 C52 39 46.8 44 40 44 C33.2 44 28 39 28 32 Z"
            fill={fill}
            fillOpacity="0.24"
            stroke={stroke}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path d="M28 25 H22 V30 C22 33.5 24.6 36 28 36" fill="none" stroke={stroke} strokeWidth="2.3" />
          <path d="M52 25 H58 V30 C58 33.5 55.4 36 52 36" fill="none" stroke={stroke} strokeWidth="2.3" />
          <line x1="40" y1="44" x2="40" y2="51" stroke={stroke} strokeWidth="2.8" />
          <line x1="31" y1="52" x2="49" y2="52" stroke={stroke} strokeWidth="3" strokeLinecap="round" />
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
  const palette = unlocked ? PALETTES[rarity] : LOCKED_PALETTE;
  const uid = `bdg_${id}_${unlocked ? 'on' : 'off'}`;
  const starCount = unlocked ? Math.min(5, palette.stars) : 0;

  return (
    <svg
      viewBox="0 0 80 86"
      className={className}
      aria-hidden="true"
      style={
        unlocked
          ? { filter: `drop-shadow(0 4px 12px ${palette.glow})` }
          : undefined
      }
    >
      <defs>
        <linearGradient id={`${uid}_rim`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={palette.rimLight} />
          <stop offset="48%" stopColor={palette.rimMid} />
          <stop offset="100%" stopColor={palette.rimDark} />
        </linearGradient>
        <linearGradient id={`${uid}_core`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={palette.coreTop} />
          <stop offset="100%" stopColor={palette.coreBottom} />
        </linearGradient>
        <linearGradient id={`${uid}_sheen`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity={unlocked ? 0.32 : 0.08} />
          <stop offset="45%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Outer winged tactical crest ears */}
      <polygon
        points="11,22 20,17 20,53 11,48"
        fill={palette.ribbon}
        stroke={palette.rimMid}
        strokeWidth="1.2"
        opacity={unlocked ? 0.92 : 0.45}
      />
      <polygon
        points="69,22 60,17 60,53 69,48"
        fill={palette.ribbon}
        stroke={palette.rimMid}
        strokeWidth="1.2"
        opacity={unlocked ? 0.92 : 0.45}
      />

      {/* Primary beveled metallic shield-hexagon frame */}
      <polygon
        points="40,4 67,18 67,52 40,72 13,52 13,18"
        fill={`url(#${uid}_rim)`}
        stroke={palette.rimLight}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* Recessed dark metallic enamel core */}
      <polygon
        points="40,10 61,21 61,49 40,65 19,49 19,21"
        fill={`url(#${uid}_core)`}
        stroke={palette.rimDark}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />

      {/* Inner hairline tech-circuit ring */}
      <polygon
        points="40,14 57,23 57,47 40,60 23,47 23,23"
        fill="none"
        stroke={palette.accent}
        strokeOpacity={unlocked ? 0.42 : 0.16}
        strokeWidth="1"
        strokeDasharray="3 2.5"
      />

      {/* Specular diagonal crystal reflection */}
      <polygon
        points="40,10 61,21 40,42 19,21"
        fill={`url(#${uid}_sheen)`}
      />

      {/* Center Achievement Vector Emblem */}
      <g opacity={unlocked ? 1 : 0.48}>
        {renderBadgeIcon(icon, palette.accent, palette.accent)}
      </g>

      {/* Bottom metallic tier chevron ribbon */}
      <polygon
        points="20,68 60,68 55,80 40,83 25,80"
        fill={palette.ribbon}
        stroke={palette.rimLight}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />

      {/* Tier Pips / Stars on Ribbon */}
      {starCount > 0 ? (
        Array.from({ length: starCount }).map((_, idx) => {
          const spacing = 7.2;
          const cx = 40 + (idx - (starCount - 1) / 2) * spacing;
          return (
            <polygon
              key={idx}
              points={`${cx},71.5 ${cx + 2.2},75 ${cx},78.5 ${cx - 2.2},75`}
              fill={palette.rimLight}
            />
          );
        })
      ) : (
        <line
          x1="31"
          y1="75"
          x2="49"
          y2="75"
          stroke="#64748b"
          strokeWidth="2"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}
