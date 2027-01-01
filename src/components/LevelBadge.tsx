import React from 'react';
import { getLevelBadgeSpec, type LevelBadgeShape, type LevelBadgeMotif } from '../game/levelBadges';

export type LevelBadgeSize = 'xs' | 'sm' | 'md' | 'lg';

interface LevelBadgeProps {
  level: number;
  size?: LevelBadgeSize;
  showTitle?: boolean;
  className?: string;
}

const SIZE_MAP: Record<LevelBadgeSize, { svg: number; fontSize: number; titleCls: string; gap: string }> = {
  xs: { svg: 22, fontSize: 13.5, titleCls: 'text-[7px]', gap: 'gap-1' },
  sm: { svg: 26, fontSize: 13, titleCls: 'text-[7.5px]', gap: 'gap-1' },
  md: { svg: 32, fontSize: 12.5, titleCls: 'text-[8.5px]', gap: 'gap-1.5' },
  lg: { svg: 42, fontSize: 12, titleCls: 'text-[9.5px]', gap: 'gap-2' },
};

function getShieldPath(shape: LevelBadgeShape): string {
  switch (shape) {
    case 'hex':
      return 'M20 2 L35 10 L35 30 L20 38 L5 30 L5 10 Z';
    case 'chevron':
      return 'M5 6 L20 2 L35 6 L36 24 L20 38 L4 24 Z';
    case 'shield':
      return 'M6 4 L34 4 L35 21 Q33 32 20 38 Q7 32 5 21 Z';
    case 'diamond':
      return 'M20 2 L37 20 L20 38 L3 20 Z';
    case 'octagon':
      return 'M12 3 L28 3 L37 12 L37 28 L28 37 L12 37 L3 28 L3 12 Z';
    case 'crest':
      return 'M4 5 L12 3 L20 6 L28 3 L36 5 L35 24 L20 38 L5 24 Z';
    case 'star_shield':
      return 'M20 1.5 L27 7 L36 6 L35 22 L20 38.5 L5 22 L4 6 L13 7 Z';
    case 'crown_crest':
      return 'M5 9 L11 3 L16 8 L20 2 L24 8 L29 3 L35 9 L35 26 L20 38 L5 26 Z';
    case 'wings_hex':
      return 'M1 12 L8 10 L12 4 L28 4 L32 10 L39 12 L35 26 L20 38 L5 26 Z';
    case 'apex_aegis':
      return 'M2 7 L10 5 L20 1.5 L30 5 L38 7 L36 25 L20 39 L4 25 Z';
  }
}

function getInnerMotif(motif: LevelBadgeMotif, accentHex: string): React.ReactNode {
  switch (motif) {
    case 'spark':
      return <path d="M20 6 L21.4 9.5 L25 10.2 L21.4 11.2 L20 14.5 L18.6 11.2 L15 10.2 L18.6 9.5 Z" fill={accentHex} opacity="0.88" />;
    case 'bolt':
      return <path d="M21 5.5 L16 11.5 L19.8 11.5 L18.8 15.5 L24 9.5 L20.2 9.5 Z" fill={accentHex} opacity="0.92" />;
    case 'chevron':
      return <path d="M13 11.5 L20 6.8 L27 11.5 L25.6 13.2 L20 9.4 L14.4 13.2 Z" fill={accentHex} opacity="0.9" />;
    case 'star':
      return <path d="M20 5.5 L21.6 9.2 L25.5 9.5 L22.5 11.8 L23.5 15.2 L20 13.2 L16.5 15.2 L17.5 11.8 L14.5 9.5 L18.4 9.2 Z" fill={accentHex} opacity="0.92" />;
    case 'gem':
      return <path d="M16 7 L24 7 L26.5 10.2 L20 14.6 L13.5 10.2 Z" fill={accentHex} opacity="0.85" />;
    case 'wings':
      return (
        <g fill={accentHex} opacity="0.9">
          <path d="M7.5 10.5 L15 12.2 L13.5 14 L8.5 13 Z" />
          <path d="M32.5 10.5 L25 12.2 L26.5 14 L31.5 13 Z" />
        </g>
      );
    case 'laurel':
      return (
        <g stroke={accentHex} strokeWidth="1.4" fill="none" strokeLinecap="round" opacity="0.9">
          <path d="M10.5 23 C8.5 18 10 12.5 14 9.5" />
          <path d="M29.5 23 C31.5 18 30 12.5 26 9.5" />
        </g>
      );
    case 'prism':
      return <path d="M20 5 L26 11 L20 14.5 L14 11 Z" fill="none" stroke={accentHex} strokeWidth="1.5" opacity="0.92" />;
    case 'crown':
      return <path d="M12.5 12.2 L14 7.5 L17.5 10.2 L20 6.2 L22.5 10.2 L26 7.5 L27.5 12.2 Z" fill={accentHex} opacity="0.95" />;
    case 'phoenix':
      return (
        <g fill={accentHex} opacity="0.96">
          <path d="M20 5 L23.5 10.5 L20 13.5 L16.5 10.5 Z" />
          <path d="M7 9 L15.5 11.8 L13.8 14 L7.8 12.2 Z" />
          <path d="M33 9 L24.5 11.8 L26.2 14 L32.2 12.2 Z" />
        </g>
      );
  }
}

/**
 * Extra per-level SVG tactical crest badge displayed on player cards according to exact level (1..100).
 */
export const LevelBadge: React.FC<LevelBadgeProps> = ({
  level,
  size = 'sm',
  showTitle = false,
  className = '',
}) => {
  const spec = getLevelBadgeSpec(level);
  const dim = SIZE_MAP[size];
  const shieldPath = getShieldPath(spec.shape);
  const gradId = `lvl_grad_${spec.level}_${size}`;
  const isTwoDigits = spec.level >= 10 && spec.level < 100;
  const isThreeDigits = spec.level >= 100;
  const numFontSize = isThreeDigits ? dim.fontSize - 2.2 : isTwoDigits ? dim.fontSize - 0.8 : dim.fontSize;

  const dashAttr = spec.ringStyle === 'dashed' ? '3.5 2' : undefined;
  const pipStartX = 20 - ((spec.pipCount - 1) * 4.2) / 2;

  return (
    <span
      data-testid="player-level-badge"
      data-level-badge-id={spec.id}
      data-level={spec.level}
      title={`Level ${spec.level} · ${spec.title}`}
      className={`inline-flex items-center shrink-0 select-none ${dim.gap} ${className}`}
    >
      <svg
        width={dim.svg}
        height={dim.svg}
        viewBox="0 0 40 40"
        fill="none"
        aria-label={`Level ${spec.level} ${spec.title} badge`}
        className="shrink-0 drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={spec.primaryHex} />
            <stop offset="100%" stopColor={spec.secondaryHex} />
          </linearGradient>
        </defs>

        {/* Outer metallic bevel rim */}
        <path
          d={shieldPath}
          fill={spec.bgHex}
          stroke={`url(#${gradId})`}
          strokeWidth={spec.ringStyle === 'beveled' ? 3.2 : spec.ringStyle === 'double' ? 2.8 : 2.3}
          strokeDasharray={dashAttr}
          strokeLinejoin="round"
        />

        {/* Secondary inner outline for double/notched ring variants */}
        {(spec.ringStyle === 'double' || spec.ringStyle === 'notched') && (
          <path
            d={shieldPath}
            transform="translate(20 20) scale(0.84) translate(-20 -20)"
            fill="none"
            stroke={spec.accentHex}
            strokeWidth={spec.ringStyle === 'notched' ? 1.1 : 0.9}
            strokeDasharray={spec.ringStyle === 'notched' ? '2 2.5' : undefined}
            opacity="0.58"
          />
        )}

        {/* Inner crest motif */}
        {getInnerMotif(spec.motif, spec.accentHex)}

        {/* Bold level number */}
        <text
          x="20"
          y="23.5"
          textAnchor="middle"
          dominantBaseline="central"
          fill={spec.textHex}
          fontSize={numFontSize}
          fontWeight="900"
          fontFamily="ui-sans-serif, system-ui, sans-serif"
          style={{ letterSpacing: '-0.03em' }}
        >
          {spec.level}
        </text>

        {/* Unique tier pips (1..5) along bottom rim */}
        {Array.from({ length: spec.pipCount }).map((_, idx) => (
          <circle
            key={idx}
            cx={pipStartX + idx * 4.2}
            cy="31.5"
            r="1.3"
            fill={spec.accentHex}
            opacity="0.92"
          />
        ))}
      </svg>

      {showTitle && (
        <span
          className={`inline-flex items-center px-1.5 py-[2px] rounded-[4px] border font-black uppercase tracking-[0.08em] leading-none whitespace-nowrap ${spec.borderClass} bg-[#060d18]/85 ${dim.titleCls}`}
          style={{ color: spec.textHex }}
        >
          LV.{spec.level} {spec.title}
        </span>
      )}
    </span>
  );
};
