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

      {motif === 'valkyrie_crest' && (
        <g>
          <path d="M24,6 L42,-5 L54,3 L60,-7 L66,3 L78,-5 L96,6 L82,9 L38,9 Z" fill={`url(#${gradId})`} stroke="#0f172a" strokeWidth="1.2" />
          <polygon points="4,36 -6,28 -2,48 4,52" fill={accentHex} />
          <polygon points="116,36 126,28 122,48 116,52" fill={accentHex} />
          <polygon points="46,115 60,122 74,115 60,111" fill={accentHex} />
        </g>
      )}

      {motif === 'plasma_turbine' && (
        <g fill="none" stroke={accentHex} strokeWidth="2.2">
          <path d="M3,32 L-3,44 L3,56 M3,64 L-3,76 L3,88" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M117,32 L123,44 L117,56 M117,64 L123,76 L117,88" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="38" y="1" width="44" height="5" rx="2.5" fill={primaryHex} stroke="none" />
          <rect x="38" y="114" width="44" height="5" rx="2.5" fill={primaryHex} stroke="none" />
        </g>
      )}

      {motif === 'mecha_visor' && (
        <g>
          <polygon points="14,1 48,1 42,7 18,7" fill={accentHex} />
          <polygon points="106,1 72,1 78,7 102,7" fill={accentHex} />
          <polygon points="14,119 48,119 42,113 18,113" fill={primaryHex} />
          <polygon points="106,119 72,119 78,113 102,113" fill={primaryHex} />
          <rect x="1" y="42" width="4" height="36" rx="1.5" fill={accentHex} />
          <rect x="115" y="42" width="4" height="36" rx="1.5" fill={accentHex} />
        </g>
      )}

      {motif === 'storm_conduit' && (
        <g fill="none" stroke={accentHex} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M40,3 L48,-3 L54,5 L60,-4 L66,5 L72,-3 L80,3" />
          <path d="M40,117 L48,123 L54,115 L60,124 L66,115 L72,123 L80,117" />
          <circle cx="8" cy="60" r="3.2" fill={primaryHex} stroke={accentHex} strokeWidth="1.4" />
          <circle cx="112" cy="60" r="3.2" fill={primaryHex} stroke={accentHex} strokeWidth="1.4" />
        </g>
      )}

      {motif === 'neon_katana' && (
        <g>
          <path d="M2,18 L20,2 L26,6 L6,24 Z" fill={accentHex} />
          <path d="M118,18 L100,2 L94,6 L114,24 Z" fill={accentHex} />
          <path d="M2,102 L20,118 L26,114 L6,96 Z" fill={primaryHex} />
          <path d="M118,102 L100,118 L94,114 L114,96 Z" fill={primaryHex} />
          <polygon points="48,3 60,-4 72,3 60,7" fill={accentHex} />
        </g>
      )}

      {motif === 'hyperion_ring' && (
        <g fill="none">
          <path d="M16,2 A60,60 0 0,1 104,2" stroke={`url(#${gradId})`} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M16,118 A60,60 0 0,0 104,118" stroke={`url(#${gradId})`} strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="60" cy="2" r="4" fill={accentHex} />
          <circle cx="60" cy="118" r="4" fill={primaryHex} />
        </g>
      )}

      {motif === 'chrono_dial' && (
        <g stroke={accentHex} strokeWidth="2" strokeLinecap="round">
          {[28, 44, 60, 76, 92].map((pos) => (
            <React.Fragment key={pos}>
              <line x1={pos} y1="1" x2={pos} y2="6" />
              <line x1={pos} y1="114" x2={pos} y2="119" />
              <line x1="1" y1={pos} x2="6" y2={pos} />
              <line x1="114" y1={pos} x2="119" y2={pos} />
            </React.Fragment>
          ))}
        </g>
      )}

      {motif === 'void_shatter' && (
        <g fill={`url(#${gradId})`} stroke="#0f172a" strokeWidth="1.1">
          <polygon points="-2,14 14,-2 18,8 8,18" />
          <polygon points="122,14 106,-2 102,8 112,18" />
          <polygon points="-2,106 14,122 18,112 8,102" />
          <polygon points="122,106 106,122 102,112 112,102" />
          <polygon points="60,-6 65,4 60,10 55,4" fill={accentHex} />
          <polygon points="60,126 65,116 60,110 55,116" fill={accentHex} />
        </g>
      )}

      {motif === 'aegis_bastion' && (
        <g>
          <path d="M42,2 L78,2 L72,10 L60,13 L48,10 Z" fill={`url(#${gradId})`} stroke="#0f172a" strokeWidth="1.2" />
          <path d="M46,118 L74,118 L60,124 Z" fill={accentHex} />
          <rect x="2" y="18" width="5" height="22" rx="1.5" fill={accentHex} />
          <rect x="113" y="18" width="5" height="22" rx="1.5" fill={accentHex} />
          <rect x="2" y="80" width="5" height="22" rx="1.5" fill={primaryHex} />
          <rect x="113" y="80" width="5" height="22" rx="1.5" fill={primaryHex} />
        </g>
      )}

      {motif === 'cyber_lotus' && (
        <g fill={`url(#${gradId})`} stroke="#500724" strokeWidth="1">
          <path d="M60,-6 C65,0 66,7 60,11 C54,7 55,0 60,-6 Z" fill={accentHex} />
          <path d="M46,6 C50,-2 56,1 58,9 C52,10 48,9 46,6 Z" />
          <path d="M74,6 C70,-2 64,1 62,9 C68,10 72,9 74,6 Z" />
          <path d="M60,126 C65,120 66,113 60,109 C54,113 55,120 60,126 Z" fill={accentHex} />
        </g>
      )}

      {motif === 'pulse_grid' && (
        <g stroke={accentHex} strokeWidth="1.8" fill={primaryHex}>
          <rect x="1" y="1" width="118" height="118" rx="17" fill="none" strokeDasharray="8 6" />
          <circle cx="24" cy="4" r="2.6" />
          <circle cx="96" cy="4" r="2.6" />
          <circle cx="24" cy="116" r="2.6" />
          <circle cx="96" cy="116" r="2.6" />
          <circle cx="4" cy="60" r="2.8" />
          <circle cx="116" cy="60" r="2.8" />
        </g>
      )}

      {motif === 'titan_plates' && (
        <g>
          <path d="M12,1 L42,1 L38,8 L8,8 Z M78,1 L108,1 L112,8 L82,8 Z" fill="#1e293b" stroke={accentHex} strokeWidth="1.4" />
          <path d="M12,119 L42,119 L38,112 L8,112 Z M78,119 L108,119 L112,112 L82,112 Z" fill="#1e293b" stroke={accentHex} strokeWidth="1.4" />
          <circle cx="16" cy="4.5" r="1.8" fill={accentHex} />
          <circle cx="104" cy="4.5" r="1.8" fill={accentHex} />
          <circle cx="16" cy="115.5" r="1.8" fill={accentHex} />
          <circle cx="104" cy="115.5" r="1.8" fill={accentHex} />
        </g>
      )}

      {motif === 'frost_crown' && (
        <g fill={`url(#${gradId})`} stroke="#0c4a6e" strokeWidth="1.1">
          <polygon points="34,7 44,-5 52,5 60,-9 68,5 76,-5 86,7 72,10 48,10" />
          <polygon points="2,42 -5,52 2,62 6,52" fill={accentHex} />
          <polygon points="118,42 125,52 118,62 114,52" fill={accentHex} />
          <polygon points="50,115 60,123 70,115 60,111" fill={accentHex} />
        </g>
      )}

      {motif === 'inferno_horns' && (
        <g fill={`url(#${gradId})`} stroke="#450a0a" strokeWidth="1.2">
          <path d="M22,12 C10,2 14,-8 32,-2 C22,2 22,6 28,10 Z" />
          <path d="M98,12 C110,2 106,-8 88,-2 C98,2 98,6 92,10 Z" />
          <polygon points="60,-6 66,4 60,10 54,4" fill={accentHex} />
          <path d="M38,116 L60,123 L82,116 L60,112 Z" fill={accentHex} />
        </g>
      )}

      {motif === 'orbital_halo' && (
        <g fill="none">
          <ellipse cx="60" cy="60" rx="60" ry="54" stroke={primaryHex} strokeOpacity="0.55" strokeWidth="1.6" />
          <ellipse cx="60" cy="60" rx="54" ry="60" stroke={accentHex} strokeOpacity="0.65" strokeWidth="1.6" />
          <polygon points="60,-5 64,2 60,8 56,2" fill={accentHex} />
          <polygon points="60,125 64,118 60,112 56,118" fill={accentHex} />
        </g>
      )}

      {motif === 'nova_starburst' && (
        <g fill={`url(#${gradId})`} stroke="#78350f" strokeWidth="1">
          <polygon points="60,-9 64,1 74,4 64,8 60,14 56,8 46,4 56,1" fill={accentHex} />
          <polygon points="-5,60 4,56 9,60 4,64" fill={accentHex} />
          <polygon points="125,60 116,56 111,60 116,64" fill={accentHex} />
          <polygon points="60,126 65,116 60,111 55,116" fill={primaryHex} />
        </g>
      )}

      {motif === 'diamond_cut' && (
        <g>
          <polygon points="20,0 100,0 120,20 120,100 100,120 20,120 0,100 0,20" fill="none" stroke={`url(#${accentGradId})`} strokeWidth="2.4" />
          {[
            [20, 4],
            [100, 4],
            [20, 116],
            [100, 116],
          ].map(([cx, cy], idx) => (
            <polygon
              key={idx}
              points={`${cx},${cy - 5} ${cx + 5},${cy} ${cx},${cy + 5} ${cx - 5},${cy}`}
              fill={accentHex}
              stroke={secondaryHex}
              strokeWidth="1.1"
            />
          ))}
        </g>
      )}

      {motif === 'stealth_radar' && (
        <g stroke={accentHex} strokeWidth="2" fill="none" strokeLinecap="round">
          <path d="M10,24 L10,10 L24,10 M96,10 L110,10 L110,24 M10,96 L10,110 L24,110 M96,110 L110,110 L110,96" />
          <line x1="54" y1="2" x2="66" y2="2" strokeWidth="3" />
          <line x1="54" y1="118" x2="66" y2="118" strokeWidth="3" />
          <line x1="2" y1="54" x2="2" y2="66" strokeWidth="3" />
          <line x1="118" y1="54" x2="118" y2="66" strokeWidth="3" />
        </g>
      )}

      {motif === 'seraph_feathers' && (
        <g fill={`url(#${gradId})`} stroke="#3b0764" strokeWidth="1.1">
          <path d="M4,34 C-8,26 -8,44 4,48 Z M4,52 C-9,50 -8,66 4,66 Z M4,70 C-7,74 -4,86 4,82 Z" />
          <path d="M116,34 C128,26 128,44 116,48 Z M116,52 C129,50 128,66 116,66 Z M116,70 C127,74 124,86 116,82 Z" />
          <polygon points="44,6 60,-7 76,6 60,11" fill={accentHex} />
        </g>
      )}

      {motif === 'omega_relic' && (
        <g>
          <polygon points="34,7 44,-6 53,2 60,-10 67,2 76,-6 86,7 72,11 48,11" fill={`url(#${gradId})`} stroke="#083344" strokeWidth="1.3" />
          <polygon points="4,44 -6,60 4,76 10,60" fill={accentHex} stroke="#083344" strokeWidth="1.1" />
          <polygon points="116,44 126,60 116,76 110,60" fill={accentHex} stroke="#083344" strokeWidth="1.1" />
          <polygon points="38,115 60,125 82,115 60,110" fill={`url(#${accentGradId})`} stroke="#083344" strokeWidth="1.1" />
        </g>
      )}

      {motif === 'titanium_visor' && (
        <g>
          <path d="M18,2 L102,2 L114,14 L106,18 L98,9 L22,9 L14,18 L6,14 Z" fill="#1e293b" stroke={primaryHex} strokeWidth="1.4" />
          <line x1="28" y1="5.5" x2="92" y2="5.5" stroke={accentHex} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M22,118 L98,118 L108,108 L99,108 L93,113 L27,113 L21,108 L12,108 Z" fill="#0f172a" stroke={accentHex} strokeWidth="1.3" />
          <rect x="0" y="44" width="6" height="32" rx="2" fill={primaryHex} stroke={secondaryHex} strokeWidth="1" />
          <rect x="114" y="44" width="6" height="32" rx="2" fill={primaryHex} stroke={secondaryHex} strokeWidth="1" />
        </g>
      )}

      {motif === 'solar_aegis' && (
        <g>
          <path d="M28,10 L46,-4 L60,4 L74,-4 L92,10 L78,13 L60,8 L42,13 Z" fill={`url(#${gradId})`} stroke={secondaryHex} strokeWidth="1.2" />
          <path d="M5,32 L-5,44 L2,60 L-5,76 L5,88 L9,74 L6,60 L9,46 Z" fill={primaryHex} stroke={secondaryHex} strokeWidth="1.1" />
          <path d="M115,32 L125,44 L118,60 L125,76 L115,88 L111,74 L114,60 L111,46 Z" fill={primaryHex} stroke={secondaryHex} strokeWidth="1.1" />
          <polygon points="44,114 60,124 76,114 60,110" fill={accentHex} stroke={secondaryHex} strokeWidth="1.1" />
        </g>
      )}

      {motif === 'recon_optics' && (
        <g fill="none" strokeLinecap="round">
          <path d="M6,28 L6,8 L26,8 M94,8 L114,8 L114,28 M6,92 L6,112 L26,112 M94,112 L114,112 L114,92" stroke={primaryHex} strokeWidth="2.6" />
          <path d="M16,18 L24,18 M96,18 L104,18 M16,102 L24,102 M96,102 L104,102" stroke={accentHex} strokeWidth="1.6" />
          <circle cx="60" cy="4" r="3" fill={accentHex} stroke={secondaryHex} strokeWidth="1" />
          <circle cx="60" cy="116" r="3" fill={accentHex} stroke={secondaryHex} strokeWidth="1" />
          <line x1="-2" y1="60" x2="11" y2="60" stroke={accentHex} strokeWidth="2.2" />
          <line x1="109" y1="60" x2="122" y2="60" stroke={accentHex} strokeWidth="2.2" />
        </g>
      )}

      {motif === 'android_core' && (
        <g>
          <path d="M16,8 Q60,-6 104,8" fill="none" stroke={primaryHex} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M16,112 Q60,126 104,112" fill="none" stroke={primaryHex} strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="6" cy="60" r="6" fill={secondaryHex} stroke={primaryHex} strokeWidth="1.8" />
          <circle cx="6" cy="60" r="2.6" fill={accentHex} />
          <circle cx="114" cy="60" r="6" fill={secondaryHex} stroke={primaryHex} strokeWidth="1.8" />
          <circle cx="114" cy="60" r="2.6" fill={accentHex} />
          <rect x="46" y="-1" width="28" height="5.5" rx="2.5" fill={accentHex} stroke={secondaryHex} strokeWidth="1" />
        </g>
      )}

      {motif === 'carbon_apex' && (
        <g>
          <path d="M10,2 L44,2 L36,10 L4,10 Z M76,2 L110,2 L116,10 L84,10 Z" fill="#1e293b" stroke={accentHex} strokeWidth="1.4" />
          <path d="M10,118 L44,118 L36,110 L4,110 Z M76,118 L110,118 L116,110 L84,110 Z" fill="#1e293b" stroke={accentHex} strokeWidth="1.4" />
          <polygon points="48,1 72,1 67,8 53,8" fill={accentHex} />
          <polygon points="48,119 72,119 67,112 53,112" fill={accentHex} />
          <line x1="2" y1="30" x2="2" y2="90" stroke={accentHex} strokeWidth="2.2" strokeDasharray="8 6" />
          <line x1="118" y1="30" x2="118" y2="90" stroke={accentHex} strokeWidth="2.2" strokeDasharray="8 6" />
        </g>
      )}

      {motif === 'crimson_sovereign' && (
        <g>
          <polygon points="24,9 36,-4 48,4 60,-10 72,4 84,-4 96,9 82,12 38,12" fill={`url(#${gradId})`} stroke={secondaryHex} strokeWidth="1.3" />
          <path d="M3,32 L-7,46 L0,60 L-7,74 L3,88 L9,74 L6,60 L9,46 Z" fill={secondaryHex} stroke={primaryHex} strokeWidth="1.5" />
          <path d="M117,32 L127,46 L120,60 L127,74 L117,88 L111,74 L114,60 L111,46 Z" fill={secondaryHex} stroke={primaryHex} strokeWidth="1.5" />
          <polygon points="36,114 60,126 84,114 60,108" fill={`url(#${accentGradId})`} stroke={secondaryHex} strokeWidth="1.2" />
          <circle cx="60" cy="4" r="2.6" fill="#ffffff" />
        </g>
      )}

      {motif === 'phoenix_wings' && (
        <g>
          <path d="M6,26 L-10,16 L-4,34 L-12,48 L-2,56 L-9,70 L6,82 L10,64 L7,44 Z" fill={`url(#${gradId})`} stroke={secondaryHex} strokeWidth="1.2" />
          <path d="M114,26 L130,16 L124,34 L132,48 L122,56 L129,70 L114,82 L110,64 L113,44 Z" fill={`url(#${gradId})`} stroke={secondaryHex} strokeWidth="1.2" />
          <polygon points="42,9 60,-9 78,9 66,11 60,5 54,11" fill={accentHex} stroke={secondaryHex} strokeWidth="1.1" />
          <polygon points="46,113 60,124 74,113 60,110" fill={primaryHex} stroke={secondaryHex} strokeWidth="1" />
        </g>
      )}

      {motif === 'glacier_spire' && (
        <g>
          <polygon points="22,8 28,-8 36,6 46,-10 54,6 60,-13 66,6 74,-10 84,6 92,-8 98,8 84,12 36,12" fill={`url(#${gradId})`} stroke={accentHex} strokeWidth="1.1" />
          <polygon points="3,40 -7,52 3,64 -6,78 6,86 10,60" fill={primaryHex} stroke={accentHex} strokeWidth="1" opacity="0.9" />
          <polygon points="117,40 127,52 117,64 126,78 114,86 110,60" fill={primaryHex} stroke={accentHex} strokeWidth="1" opacity="0.9" />
          <polygon points="42,115 60,125 78,115 60,111" fill={accentHex} stroke={secondaryHex} strokeWidth="1" />
        </g>
      )}

      {motif === 'viper_mandibles' && (
        <g>
          <path d="M12,10 L42,2 L28,16 L8,26 Z M108,10 L78,2 L92,16 L112,26 Z" fill={secondaryHex} stroke={primaryHex} strokeWidth="1.5" />
          <path d="M10,104 L28,122 L38,112 L18,96 Z M110,104 L92,122 L82,112 L102,96 Z" fill={`url(#${gradId})`} stroke={secondaryHex} strokeWidth="1.2" />
          <circle cx="60" cy="4" r="3.4" fill={accentHex} stroke={secondaryHex} strokeWidth="1" />
          <line x1="2" y1="36" x2="2" y2="84" stroke={accentHex} strokeWidth="2.2" strokeLinecap="round" />
          <line x1="118" y1="36" x2="118" y2="84" stroke={accentHex} strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}

      {motif === 'omega_crown' && (
        <g>
          <polygon points="20,11 28,-8 44,4 60,-14 76,4 92,-8 100,11 84,14 36,14" fill={`url(#${gradId})`} stroke={secondaryHex} strokeWidth="1.3" />
          <polygon points="56,-2 60,-8 64,-2 60,4" fill={accentHex} />
          <path d="M2,28 L-9,44 L-3,60 L-9,76 L2,92 L9,76 L6,60 L9,44 Z" fill={`url(#${accentGradId})`} stroke={secondaryHex} strokeWidth="1.2" />
          <path d="M118,28 L129,44 L123,60 L129,76 L118,92 L111,76 L114,60 L111,44 Z" fill={`url(#${accentGradId})`} stroke={secondaryHex} strokeWidth="1.2" />
          <polygon points="34,114 60,127 86,114 60,108" fill={`url(#${gradId})`} stroke={secondaryHex} strokeWidth="1.2" />
          <circle cx="60" cy="116" r="2.6" fill={accentHex} />
        </g>
      )}

      {EXTENDED_FRAME_MOTIFS[motif] && (() => {
        const spec = EXTENDED_FRAME_MOTIFS[motif];
        return (
          <g>
            {/* Outer architectural corner layer */}
            {spec.corner === 'chamfer' && (
              <polygon points="16,0 104,0 120,16 120,104 104,120 16,120 0,104 0,16" fill="none" stroke={`url(#${accentGradId})`} strokeWidth="2.1" />
            )}
            {spec.corner === 'blades' && (
              <g fill={`url(#${gradId})`} stroke={secondaryHex} strokeWidth="1.1">
                <polygon points="-2,16 18,-2 24,7 8,22" />
                <polygon points="122,16 102,-2 96,7 112,22" />
                <polygon points="-2,104 18,122 24,113 8,98" />
                <polygon points="122,104 102,122 96,113 112,98" />
              </g>
            )}
            {spec.corner === 'brackets' && (
              <g fill="none" stroke={accentHex} strokeWidth="2.8" strokeLinecap="round">
                <path d="M2,24 L2,8 Q2,2 8,2 L24,2 M96,2 L112,2 Q118,2 118,8 L118,24 M2,96 L2,112 Q2,118 8,118 L24,118 M96,118 L112,118 Q118,118 118,112 L118,96" />
              </g>
            )}
            {spec.corner === 'diamonds' && (
              <g fill={accentHex} stroke={secondaryHex} strokeWidth="1">
                <polygon points="16,0 22,6 16,12 10,6" />
                <polygon points="104,0 110,6 104,12 98,6" />
                <polygon points="16,108 22,114 16,120 10,114" />
                <polygon points="104,108 110,114 104,120 98,114" />
              </g>
            )}

            {/* Top crest silhouette */}
            {spec.crest === 'crown' && (
              <g>
                <polygon points="24,10 34,-8 47,3 60,-13 73,3 86,-8 96,10 80,13 40,13" fill={`url(#${gradId})`} stroke={secondaryHex} strokeWidth="1.2" strokeLinejoin="round" />
                <circle cx="60" cy="2" r="2.6" fill={accentHex} />
              </g>
            )}
            {spec.crest === 'horns' && (
              <g>
                <path d="M26,11 C16,-4 22,-12 40,-3 L48,8 L36,12 Z M94,11 C104,-4 98,-12 80,-3 L72,8 L84,12 Z" fill={`url(#${gradId})`} stroke={secondaryHex} strokeWidth="1.2" />
                <polygon points="60,-6 66,4 60,11 54,4" fill={accentHex} stroke={secondaryHex} strokeWidth="1" />
              </g>
            )}
            {spec.crest === 'ears' && (
              <g>
                <polygon points="18,12 14,-11 40,6 28,13" fill={`url(#${gradId})`} stroke={secondaryHex} strokeWidth="1.2" />
                <polygon points="102,12 106,-11 80,6 92,13" fill={`url(#${gradId})`} stroke={secondaryHex} strokeWidth="1.2" />
                <polygon points="22,6 20,-4 31,4" fill={accentHex} />
                <polygon points="98,6 100,-4 89,4" fill={accentHex} />
              </g>
            )}
            {spec.crest === 'halo' && (
              <g fill="none">
                <path d="M18,7 Q60,-11 102,7" stroke={`url(#${accentGradId})`} strokeWidth="3.2" strokeLinecap="round" />
                <polygon points="60,-9 66,1 60,9 54,1" fill={accentHex} stroke={secondaryHex} strokeWidth="1.1" />
              </g>
            )}
            {spec.crest === 'slits' && (
              <g>
                <polygon points="26,2 54,2 48,8 22,8" fill={accentHex} />
                <polygon points="94,2 66,2 72,8 98,8" fill={accentHex} />
                <polygon points="52,-1 60,-7 68,-1 60,6" fill={primaryHex} stroke={secondaryHex} strokeWidth="1" />
              </g>
            )}
            {spec.crest === 'monolith' && (
              <g>
                <path d="M20,4 L36,4 L42,-4 L78,-4 L84,4 L100,4 L94,10 L26,10 Z" fill={`url(#${gradId})`} stroke={secondaryHex} strokeWidth="1.2" />
                <rect x="48" y="-1" width="24" height="4" rx="2" fill={accentHex} />
              </g>
            )}

            {/* Side armor / wing embellishments */}
            {spec.sides === 'wings' && (
              <g fill={`url(#${gradId})`} stroke={secondaryHex} strokeWidth="1.1">
                <path d="M4,26 L-10,18 L-4,36 L-11,50 L-2,60 L-9,74 L4,84 L9,62 Z" />
                <path d="M116,26 L130,18 L124,36 L131,50 L122,60 L129,74 L116,84 L111,62 Z" />
              </g>
            )}
            {spec.sides === 'fins' && (
              <g fill={`url(#${accentGradId})`} stroke={secondaryHex} strokeWidth="1">
                <polygon points="3,28 -7,38 3,52 8,42" />
                <polygon points="3,68 -7,78 3,92 8,82" />
                <polygon points="117,28 127,38 117,52 112,42" />
                <polygon points="117,68 127,78 117,92 112,82" />
              </g>
            )}
            {spec.sides === 'nodes' && (
              <g>
                <circle cx="4" cy="40" r="4.5" fill={secondaryHex} stroke={primaryHex} strokeWidth="1.8" />
                <circle cx="4" cy="40" r="2" fill={accentHex} />
                <circle cx="4" cy="80" r="4.5" fill={secondaryHex} stroke={primaryHex} strokeWidth="1.8" />
                <circle cx="4" cy="80" r="2" fill={accentHex} />
                <circle cx="116" cy="40" r="4.5" fill={secondaryHex} stroke={primaryHex} strokeWidth="1.8" />
                <circle cx="116" cy="40" r="2" fill={accentHex} />
                <circle cx="116" cy="80" r="4.5" fill={secondaryHex} stroke={primaryHex} strokeWidth="1.8" />
                <circle cx="116" cy="80" r="2" fill={accentHex} />
              </g>
            )}
            {spec.sides === 'spikes' && (
              <g fill={`url(#${gradId})`} stroke={secondaryHex} strokeWidth="1.1">
                <polygon points="4,36 -9,48 4,60 -8,72 4,84 9,60" />
                <polygon points="116,36 129,48 116,60 128,72 116,84 111,60" />
              </g>
            )}
            {spec.sides === 'bars' && (
              <g>
                <rect x="0" y="34" width="5.5" height="52" rx="2.5" fill={`url(#${gradId})`} stroke={secondaryHex} strokeWidth="1" />
                <rect x="114.5" y="34" width="5.5" height="52" rx="2.5" fill={`url(#${gradId})`} stroke={secondaryHex} strokeWidth="1" />
                <line x1="2.8" y1="42" x2="2.8" y2="78" stroke={accentHex} strokeWidth="1.6" strokeLinecap="round" />
                <line x1="117.2" y1="42" x2="117.2" y2="78" stroke={accentHex} strokeWidth="1.6" strokeLinecap="round" />
              </g>
            )}

            {/* Bottom emblem anchor */}
            {spec.bottom === 'chevron' && (
              <polygon points="34,114 60,126 86,114 60,109" fill={`url(#${gradId})`} stroke={secondaryHex} strokeWidth="1.1" />
            )}
            {spec.bottom === 'gem' && (
              <g>
                <polygon points="46,115 60,126 74,115 60,108" fill={accentHex} stroke={secondaryHex} strokeWidth="1.1" />
                <circle cx="60" cy="116" r="2.2" fill="#ffffff" />
              </g>
            )}
            {spec.bottom === 'bar' && (
              <rect x="36" y="113" width="48" height="6" rx="3" fill={`url(#${accentGradId})`} stroke={secondaryHex} strokeWidth="1" />
            )}
            {spec.bottom === 'arc' && (
              <path d="M26,114 Q60,127 94,114" fill="none" stroke={`url(#${gradId})`} strokeWidth="3.2" strokeLinecap="round" />
            )}
          </g>
        );
      })()}
    </svg>
  );
}

type ExtendedFrameSpec = {
  crest: 'crown' | 'horns' | 'ears' | 'halo' | 'slits' | 'monolith';
  sides: 'wings' | 'fins' | 'nodes' | 'spikes' | 'bars';
  bottom: 'chevron' | 'gem' | 'bar' | 'arc';
  corner: 'chamfer' | 'blades' | 'brackets' | 'diamonds';
};

const EXTENDED_FRAME_MOTIFS: Partial<Record<AvatarFrameConfig['motif'], ExtendedFrameSpec>> = {
  shinobi_blades: { crest: 'slits', sides: 'spikes', bottom: 'chevron', corner: 'blades' },
  valkyrie_halo: { crest: 'halo', sides: 'wings', bottom: 'gem', corner: 'diamonds' },
  bronze_bastion: { crest: 'monolith', sides: 'bars', bottom: 'bar', corner: 'brackets' },
  void_thorns: { crest: 'horns', sides: 'spikes', bottom: 'gem', corner: 'blades' },
  wolf_fangs: { crest: 'ears', sides: 'spikes', bottom: 'chevron', corner: 'chamfer' },
  prism_diadem: { crest: 'crown', sides: 'wings', bottom: 'gem', corner: 'diamonds' },
  pulse_wings: { crest: 'slits', sides: 'wings', bottom: 'arc', corner: 'chamfer' },
  ruby_slits: { crest: 'slits', sides: 'bars', bottom: 'chevron', corner: 'blades' },
  emerald_optics: { crest: 'halo', sides: 'nodes', bottom: 'bar', corner: 'brackets' },
  cobalt_synapse: { crest: 'monolith', sides: 'nodes', bottom: 'arc', corner: 'diamonds' },
  shogun_horns: { crest: 'horns', sides: 'bars', bottom: 'chevron', corner: 'blades' },
  cryo_howl: { crest: 'ears', sides: 'fins', bottom: 'gem', corner: 'diamonds' },
  kitsune_ears: { crest: 'ears', sides: 'wings', bottom: 'arc', corner: 'chamfer' },
  gold_monolith: { crest: 'monolith', sides: 'bars', bottom: 'gem', corner: 'brackets' },
  aero_fins: { crest: 'slits', sides: 'fins', bottom: 'bar', corner: 'chamfer' },
  jade_recon: { crest: 'monolith', sides: 'nodes', bottom: 'chevron', corner: 'brackets' },
  ember_plate: { crest: 'horns', sides: 'bars', bottom: 'bar', corner: 'brackets' },
  indigo_ring: { crest: 'halo', sides: 'nodes', bottom: 'arc', corner: 'chamfer' },
  ronin_edge: { crest: 'horns', sides: 'spikes', bottom: 'chevron', corner: 'blades' },
  scarlet_howl: { crest: 'ears', sides: 'spikes', bottom: 'bar', corner: 'blades' },
  azure_kitsune: { crest: 'ears', sides: 'fins', bottom: 'arc', corner: 'diamonds' },
  orchid_crown: { crest: 'crown', sides: 'spikes', bottom: 'gem', corner: 'diamonds' },
  teal_vector: { crest: 'slits', sides: 'fins', bottom: 'chevron', corner: 'chamfer' },
  amethyst_cowl: { crest: 'halo', sides: 'wings', bottom: 'arc', corner: 'blades' },
  solar_guard: { crest: 'monolith', sides: 'wings', bottom: 'gem', corner: 'brackets' },
  ice_synapse: { crest: 'halo', sides: 'nodes', bottom: 'gem', corner: 'diamonds' },
  sakura_blade: { crest: 'slits', sides: 'wings', bottom: 'gem', corner: 'blades' },
  forest_fang: { crest: 'horns', sides: 'spikes', bottom: 'bar', corner: 'brackets' },
  sunburst_ears: { crest: 'ears', sides: 'wings', bottom: 'gem', corner: 'diamonds' },
  ocean_diadem: { crest: 'crown', sides: 'fins', bottom: 'arc', corner: 'diamonds' },
  rose_interceptor: { crest: 'slits', sides: 'wings', bottom: 'chevron', corner: 'chamfer' },
  nebula_hood: { crest: 'halo', sides: 'spikes', bottom: 'arc', corner: 'diamonds' },
  cyan_prism_rig: { crest: 'monolith', sides: 'fins', bottom: 'gem', corner: 'chamfer' },
  copper_android: { crest: 'monolith', sides: 'nodes', bottom: 'bar', corner: 'brackets' },
  cosmic_kabuto: { crest: 'horns', sides: 'wings', bottom: 'gem', corner: 'blades' },
  quartz_wolf: { crest: 'ears', sides: 'bars', bottom: 'chevron', corner: 'chamfer' },
  jade_kitsune: { crest: 'ears', sides: 'wings', bottom: 'gem', corner: 'diamonds' },
  crimson_diadem: { crest: 'crown', sides: 'spikes', bottom: 'chevron', corner: 'blades' },
  aurora_wings: { crest: 'halo', sides: 'wings', bottom: 'chevron', corner: 'chamfer' },
  astral_sovereign: { crest: 'crown', sides: 'wings', bottom: 'arc', corner: 'diamonds' },
};
