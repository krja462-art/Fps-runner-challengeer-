import React from 'react';
import humanAvatarImg from '../assets/images/avatar_human_runner_1794735600842.jpg';
import robotAvatarImg from '../assets/images/avatar_robot_runner_1794735602319.jpg';
import type { AvatarStyle } from '../game/types';

export const AVATAR_PORTRAITS: Record<AvatarStyle, string> = {
  human: humanAvatarImg,
  robot: robotAvatarImg,
};

export function TitleLockupSvg() {
  return (
    <svg
      viewBox="0 0 640 190"
      className="w-[290px] sm:w-[440px] md:w-[500px] h-auto select-none drop-shadow-[0_6px_18px_rgba(0,0,0,0.75)]"
      aria-label="Neon Rail FPS"
      role="img"
    >
      <defs>
        <linearGradient id="neonCyanText" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="52%" stopColor="#bae6fd" />
          <stop offset="100%" stopColor="#22d3ee" />
        </linearGradient>
        <linearGradient id="neonGoldText" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="50%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
        <filter id="cyanOuterGlow" x="-15%" y="-20%" width="130%" height="140%">
          <feDropShadow dx="0" dy="0" stdDeviation="6" floodColor="#00f0ff" floodOpacity="0.85" />
          <feDropShadow dx="0" dy="4" stdDeviation="3" floodColor="#020617" floodOpacity="0.9" />
        </filter>
        <filter id="goldOuterGlow" x="-15%" y="-20%" width="130%" height="140%">
          <feDropShadow dx="0" dy="0" stdDeviation="5" floodColor="#fbbf24" floodOpacity="0.75" />
          <feDropShadow dx="0" dy="4" stdDeviation="3" floodColor="#020617" floodOpacity="0.9" />
        </filter>
      </defs>

      {/* Subtle speed-streak accent lines flanking title */}
      <line x1="22" y1="54" x2="78" y2="54" stroke="#38bdf8" strokeWidth="3" strokeOpacity="0.75" />
      <line x1="8" y1="68" x2="64" y2="68" stroke="#f59e0b" strokeWidth="2.5" strokeOpacity="0.7" />
      <line x1="562" y1="54" x2="618" y2="54" stroke="#38bdf8" strokeWidth="3" strokeOpacity="0.75" />
      <line x1="576" y1="68" x2="632" y2="68" stroke="#f59e0b" strokeWidth="2.5" strokeOpacity="0.7" />

      {/* Main Hero Line: NEON RAIL */}
      <text
        x="320"
        y="94"
        textAnchor="middle"
        fill="url(#neonCyanText)"
        stroke="#0369a1"
        strokeWidth="6"
        paintOrder="stroke fill"
        fontSize="82"
        fontWeight="900"
        fontStyle="italic"
        letterSpacing="4"
        filter="url(#cyanOuterGlow)"
      >
        NEON RAIL
      </text>

      {/* Sub-Hero Line: FPS RUNNER */}
      <text
        x="320"
        y="162"
        textAnchor="middle"
        fill="url(#neonGoldText)"
        stroke="#78350f"
        strokeWidth="5"
        paintOrder="stroke fill"
        fontSize="54"
        fontWeight="900"
        fontStyle="italic"
        letterSpacing="5"
        filter="url(#goldOuterGlow)"
      >
        FPS RUNNER
      </text>
    </svg>
  );
}

export function PlayerAvatarSvg({
  className = 'w-9 h-9',
  avatarStyle = 'human',
}: {
  className?: string;
  avatarStyle?: AvatarStyle;
}) {
  return (
    <div
      className={`${className} rounded-lg overflow-hidden border border-cyan-400/75 bg-[#071122] shadow-[0_0_12px_rgba(34,211,238,0.3)]`}
    >
      <img
        src={AVATAR_PORTRAITS[avatarStyle]}
        alt={avatarStyle === 'robot' ? 'Cyber Visor Runner Avatar' : 'Pro Runner Avatar'}
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover object-top select-none"
      />
    </div>
  );
}

export function CoinSvgIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="#92400e" stroke="#090d1a" strokeWidth="1.5" />
      <circle cx="12" cy="12" r="8.5" fill="#fbbf24" />
      <circle cx="12" cy="12" r="6" fill="#d97706" />
      <path d="M12 7.5 L14.5 12 L12 16.5 L9.5 12 Z" fill="#fef3c7" />
    </svg>
  );
}

export function MagnetSvgIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M6 4v8a6 6 0 0 0 12 0V4"
        fill="none"
        stroke="#ef4444"
        strokeWidth="4.2"
        strokeLinecap="butt"
      />
      <rect x="3.9" y="3" width="4.2" height="3.5" fill="#e2e8f0" stroke="#090d1a" strokeWidth="0.8" />
      <rect x="15.9" y="3" width="4.2" height="3.5" fill="#e2e8f0" stroke="#090d1a" strokeWidth="0.8" />
    </svg>
  );
}

export function MultiplierSvgIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <polygon
        points="12,2 21,12 12,22 3,12"
        fill="#0284c7"
        stroke="#e0f2fe"
        strokeWidth="1.5"
      />
      <text
        x="12"
        y="15.5"
        textAnchor="middle"
        fill="#ffffff"
        fontSize="9.5"
        fontWeight="900"
      >
        2X
      </text>
    </svg>
  );
}

export function HoverboardSvgIcon({
  className = 'w-5 h-5',
  accent = '#10b981',
}: {
  className?: string;
  accent?: string;
}) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M4 14 L8 8 L20 8 L16 14 Z"
        fill="#0f172a"
        stroke={accent}
        strokeWidth="2"
      />
      <line x1="3" y1="18" x2="17" y2="18" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}
