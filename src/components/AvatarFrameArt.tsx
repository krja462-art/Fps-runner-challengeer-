import React, { useId } from 'react';
import type { AvatarFrameConfig } from '../game/avatarCatalog';

interface AvatarFrameSvgProps {
  frame: AvatarFrameConfig;
  className?: string;
}

/**
 * Crisp scalable vector esports frame overlay rendered cleanly around any avatar portrait.
 * All 20 frames use distinct geometric silhouettes (chamfers, brackets, wings, laurels, crowns, prisms)
 * while preserving the entire inner portrait area unobstructed.
 */
export function AvatarFrameSvg({ frame, className = 'w-full h-full' }: AvatarFrameSvgProps) {
  const uid = useId().replace(/:/g, '');
  const gradId = `avf-g-${uid}`;
  const accentGradId = `avf-a-${uid}`;
  const { primaryHex, secondaryHex, accentHex, motif } = frame;

  return (
    <svg
      viewBox="0 0 120 120"
      className={`${className} pointer-events-none select-none overflow-visible`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={accentHex} />
          <stop offset="48%" stopColor={primaryHex} />
          <stop offset="100%" stopColor={secondaryHex} />
        </linearGradient>
        <linearGradient id={accentGradId} x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={primaryHex} />
          <stop offset="50%" stopColor={accentHex} />
          <stop offset="100%" stopColor={primaryHex} />
        </linearGradient>
      </defs>

      {/* Base outer metallic housing border */}
      <rect
        x="4"
        y="4"
        width="112"
        height="112"
        rx="16"
        fill="none"
        stroke="#050b16"
        strokeWidth="6.5"
      />
      <rect
        x="4"
        y="4"
        width="112"
        height="112"
        rx="16"
        fill="none"
        stroke={`url(#${gradId})`}
        strokeWidth="3.6"
      />
      {/* Crisp inner hairline highlight */}
      <rect
        x="8.5"
        y="8.5"
        width="103"
        height="103"
        rx="12.5"
        fill="none"
        stroke={accentHex}
        strokeOpacity="0.48"
        strokeWidth="1"
      />

      {/* Motif-specific bespoke architecture */}
      {motif === 'stealth_chamfer' && (
        <g stroke={accentHex} strokeWidth="2.4" fill="none" strokeLinecap="round">
          <path d="M18 4 L34 4 M86 4 L102 4 M18 116 L34 116 M86 116 L102 116" />
          <path d="M4 22 L4 34 M116 22 L116 34 M4 86 L4 98 M116 86 L116 98" />
        </g>
      )}

      {motif === 'titanium_brackets' && (
        <g>
          <path
            d="M2 24 L2 10 Q2 2 10 2 L24 2 M96 2 L110 2 Q118 2 118 10 L118 24 M2 96 L2 110 Q2 118 10 118 L24 118 M96 118 L110 118 Q118 118 118 110 L118 96"
            fill="none"
            stroke={accentHex}
            strokeWidth="3.2"
          />
          <circle cx="11" cy="11" r="2.2" fill={primaryHex} />
          <circle cx="109" cy="11" r="2.2" fill={primaryHex} />
          <circle cx="11" cy="109" r="2.2" fill={primaryHex} />
          <circle cx="109" cy="109" r="2.2" fill={primaryHex} />
        </g>
      )}

      {motif === 'crimson_racing' && (
        <g>
          <path d="M26 2 L44 2 L38 7 L20 7 Z" fill={accentHex} />
          <path d="M76 2 L94 2 L100 7 L82 7 Z" fill={accentHex} />
          <path d="M26 118 L44 118 L38 113 L20 113 Z" fill={primaryHex} />
          <path d="M76 118 L94 118 L100 113 L82 113 Z" fill={primaryHex} />
          <polygon points="60,1 66,6 60,10 54,6" fill={accentHex} />
        </g>
      )}

      {motif === 'cobalt_bevel' && (
        <g fill="none">
          <path
            d="M16 1 L104 1 L119 16 L119 104 L104 119 L16 119 L1 104 L1 16 Z"
            stroke={`url(#${accentGradId})`}
            strokeWidth="2.2"
          />
          <rect x="52" y="1" width="16" height="4" rx="1" fill={accentHex} />
          <rect x="52" y="115" width="16" height="4" rx="1" fill={accentHex} />
        </g>
      )}

      {motif === 'emerald_circuit' && (
        <g stroke={accentHex} strokeWidth="2" fill={primaryHex}>
          <path d="M24 4 L34 11 L46 11" fill="none" />
          <path d="M96 4 L86 11 L74 11" fill="none" />
          <path d="M24 116 L34 109 L46 109" fill="none" />
          <path d="M96 116 L86 109 L74 109" fill="none" />
          <circle cx="46" cy="11" r="2.2" />
          <circle cx="74" cy="11" r="2.2" />
          <circle cx="46" cy="109" r="2.2" />
          <circle cx="74" cy="109" r="2.2" />
        </g>
      )}

      {motif === 'arctic_shards' && (
        <g fill={`url(#${gradId})`} stroke="#0f172a" strokeWidth="1">
          <polygon points="2,2 22,2 8,8 2,22" />
          <polygon points="118,2 98,2 112,8 118,22" />
          <polygon points="2,118 22,118 8,112 2,98" />
          <polygon points="118,118 98,118 112,112 118,98" />
          <polygon points="60,-2 66,5 60,11 54,5" fill={accentHex} />
        </g>
      )}

      {motif === 'amber_chevrons' && (
        <g fill="none" stroke={accentHex} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M46 5 L53 1 L60 5 L67 1 L74 5" />
          <path d="M46 115 L53 119 L60 115 L67 119 L74 115" />
          <path d="M5 48 L1 54 L5 60 L1 66 L5 72" />
          <path d="M115 48 L119 54 L115 60 L119 66 L115 72" />
        </g>
      )}

      {motif === 'carbon_hex' && (
        <g>
          {[
            [11, 11],
            [109, 11],
            [11, 109],
            [109, 109],
          ].map(([cx, cy], idx) => (
            <polygon
              key={idx}
              points={`${cx},${cy - 6} ${cx + 5.2},${cy - 3} ${cx + 5.2},${cy + 3} ${cx},${cy + 6} ${cx - 5.2},${cy + 3} ${cx - 5.2},${cy - 3}`}
              fill="#0f172a"
              stroke={accentHex}
              strokeWidth="2"
            />
          ))}
          <rect x="40" y="1.5" width="40" height="4.5" rx="2" fill="#0f172a" stroke={accentHex} strokeWidth="1.4" />
        </g>
      )}

      {motif === 'neon_orchid' && (
        <g>
          <rect
            x="1.5"
            y="1.5"
            width="117"
            height="117"
            rx="18"
            fill="none"
            stroke={primaryHex}
            strokeOpacity="0.55"
            strokeWidth="1.8"
          />
          <polygon points="60,-3 68,5 60,12 52,5" fill={accentHex} stroke={secondaryHex} strokeWidth="1.4" />
          <polygon points="60,123 68,115 60,108 52,115" fill={accentHex} stroke={secondaryHex} strokeWidth="1.4" />
          <circle cx="7" cy="60" r="3" fill={accentHex} />
          <circle cx="113" cy="60" r="3" fill={accentHex} />
        </g>
      )}

      {motif === 'solar_flare' && (
        <g fill={`url(#${gradId})`} stroke="#431407" strokeWidth="1.2">
          <path d="M4,26 C0,10 8,0 26,4 C14,8 8,14 4,26 Z" />
          <path d="M116,26 C120,10 112,0 94,4 C106,8 112,14 116,26 Z" />
          <path d="M4,94 C0,110 8,120 26,116 C14,112 8,106 4,94 Z" />
          <path d="M116,94 C120,110 112,120 94,116 C106,112 112,106 116,94 Z" />
          <path d="M52,6 L60,-4 L68,6 L60,10 Z" fill={accentHex} />
        </g>
      )}

      {motif === 'cyber_wings' && (
        <g fill={`url(#${gradId})`} stroke="#082f49" strokeWidth="1.2">
          <polygon points="4,42 -5,34 -2,52 4,56" />
          <polygon points="4,58 -6,58 -2,72 4,72" />
          <polygon points="116,42 125,34 122,52 116,56" />
          <polygon points="116,58 126,58 122,72 116,72" />
          <polygon points="44,4 60,-3 76,4 60,8" fill={accentHex} />
        </g>
      )}

      {motif === 'venom_fang' && (
        <g fill={`url(#${gradId})`} stroke="#022c22" strokeWidth="1.2">
          <polygon points="4,4 28,2 12,12 2,28" />
          <polygon points="116,4 92,2 108,12 118,28" />
          <polygon points="4,116 28,118 12,108 2,92" />
          <polygon points="116,116 92,118 108,108 118,92" />
          <polygon points="50,114 60,122 70,114 60,111" fill={accentHex} />
        </g>
      )}

      {motif === 'royal_laurel' && (
        <g>
          <path
            d="M14,104 C2,84 1,42 16,18"
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M106,104 C118,84 119,42 104,18"
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          {[28, 44, 60, 76, 92].map((y) => (
            <React.Fragment key={y}>
              <ellipse cx="4" cy={y} rx="3.4" ry="1.8" transform={`rotate(-32 4 ${y})`} fill={accentHex} />
              <ellipse cx="116" cy={y} rx="3.4" ry="1.8" transform={`rotate(32 116 ${y})`} fill={accentHex} />
            </React.Fragment>
          ))}
          <polygon points="60,-4 65,3 73,4 66,9 60,12 54,9 47,4 55,3" fill={accentHex} stroke="#713f12" strokeWidth="1" />
        </g>
      )}

      {motif === 'obsidian_filigree' && (
        <g>
          <rect x="2" y="2" width="116" height="116" rx="18" fill="none" stroke="#090d16" strokeWidth="3.2" />
          <path
            d="M16,4 C28,4 28,10 40,10 L80,10 C92,10 92,4 104,4"
            fill="none"
            stroke={accentHex}
            strokeWidth="2.2"
          />
          <path
            d="M16,116 C28,116 28,110 40,110 L80,110 C92,110 92,116 104,116"
            fill="none"
            stroke={primaryHex}
            strokeWidth="2.2"
          />
          <polygon points="60,-1 67,5 60,11 53,5" fill={accentHex} stroke="#18181b" strokeWidth="1.2" />
          <polygon points="60,109 67,115 60,121 53,115" fill={primaryHex} stroke="#18181b" strokeWidth="1.2" />
        </g>
      )}

      {motif === 'samurai_crest' && (
        <g>
          {/* Golden Kabuto Crescent Horn Crown */}
          <path
            d="M34,8 C42,-4 52,0 60,4 C68,0 78,-4 86,8 C76,4 67,6 60,10 C53,6 44,4 34,8 Z"
            fill={accentHex}
            stroke="#7f1d1d"
            strokeWidth="1.3"
          />
          <polygon points="60,-5 65,4 60,10 55,4" fill={primaryHex} stroke={accentHex} strokeWidth="1" />
          <path d="M2,28 L8,20 L8,36 Z M118,28 L112,20 L112,36 Z" fill={accentHex} />
          <path d="M2,92 L8,84 L8,100 Z M118,92 L112,84 L112,100 Z" fill={primaryHex} />
        </g>
      )}

      {motif === 'phantom_eclipse' && (
        <g>
          <path d="M22,2 A58,58 0 0,1 98,2" fill="none" stroke={accentHex} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M22,118 A58,58 0 0,0 98,118" fill="none" stroke={primaryHex} strokeWidth="2.8" strokeLinecap="round" />
          <polygon points="60,-5 66,4 60,11 54,4" fill={accentHex} />
          <polygon points="-2,60 6,54 10,60 6,66" fill={accentHex} />
          <polygon points="122,60 114,54 110,60 114,66" fill={accentHex} />
        </g>
      )}

      {motif === 'dragon_scale' && (
        <g>
          <path d="M26,4 L36,-3 L44,4 L52,-3 L60,4 L68,-3 L76,4 L84,-3 L94,4" fill="none" stroke={accentHex} strokeWidth="2.2" strokeLinejoin="round" />
          <polygon points="60,-6 67,4 60,11 53,4" fill={accentHex} stroke="#064e3b" strokeWidth="1.2" />
          <polygon points="4,46 -4,56 4,66 8,56" fill={primaryHex} stroke={accentHex} strokeWidth="1" />
          <polygon points="116,46 124,56 116,66 112,56" fill={primaryHex} stroke={accentHex} strokeWidth="1" />
          <path d="M36,116 L60,122 L84,116" fill="none" stroke={accentHex} strokeWidth="2.4" strokeLinecap="round" />
        </g>
      )}

      {motif === 'celestial_halo' && (
        <g>
          <rect
            x="1"
            y="1"
            width="118"
            height="118"
            rx="19"
            fill="none"
            stroke={`url(#${accentGradId})`}
            strokeWidth="1.8"
            strokeDasharray="12 5"
          />
          {[
            [60, 2],
            [60, 118],
            [2, 60],
            [118, 60],
          ].map(([cx, cy], idx) => (
            <polygon
              key={idx}
              points={`${cx},${cy - 6} ${cx + 4},${cy} ${cx},${cy + 6} ${cx - 4},${cy}`}
              fill="#ffffff"
              stroke={secondaryHex}
              strokeWidth="1.2"
            />
          ))}
        </g>
      )}

      {motif === 'apex_crown' && (
        <g>
          {/* Sovereign 5-Point Crown Crest */}
          <polygon
            points="36,8 42,-4 51,3 60,-8 69,3 78,-4 84,8 74,10 46,10"
            fill={`url(#${gradId})`}
            stroke="#0f172a"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <polygon points="60,-2 63,3 60,7 57,3" fill={accentHex} />
          <polygon points="2,46 -4,60 2,74 7,60" fill={accentHex} stroke="#0f172a" strokeWidth="1" />
          <polygon points="118,46 124,60 118,74 113,60" fill={accentHex} stroke="#0f172a" strokeWidth="1" />
          <polygon points="44,115 60,122 76,115 60,111" fill={primaryHex} stroke="#0f172a" strokeWidth="1" />
        </g>
      )}

      {motif === 'quantum_prism' && (
        <g>
          <polygon
            points="16,0 104,0 120,16 120,104 104,120 16,120 0,104 0,16"
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="2.8"
          />
          <polygon points="60,-8 70,4 60,13 50,4" fill={accentHex} stroke="#083344" strokeWidth="1.3" />
          <polygon points="60,128 70,116 60,107 50,116" fill={primaryHex} stroke="#083344" strokeWidth="1.3" />
          <polygon points="-6,60 5,50 12,60 5,70" fill={secondaryHex} stroke={accentHex} strokeWidth="1.2" />
          <polygon points="126,60 115,50 108,60 115,70" fill={secondaryHex} stroke={accentHex} strokeWidth="1.2" />
          <circle cx="14" cy="14" r="3" fill={accentHex} />
          <circle cx="106" cy="14" r="3" fill={accentHex} />
          <circle cx="14" cy="106" r="3" fill={primaryHex} />
          <circle cx="106" cy="106" r="3" fill={primaryHex} />
        </g>
      )}
    </svg>
  );
}
