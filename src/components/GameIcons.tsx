import React from 'react';
import humanAvatarImg from '../assets/images/avatar_human_runner_1794735600842.jpg';
import robotAvatarImg from '../assets/images/avatar_robot_runner_1794735602319.jpg';
import { getAvatarFrameConfig, getAvatarItemConfig } from '../game/avatarCatalog';
import { sanitizePhotoUrl } from '../game/economy';
import type { AvatarStyle } from '../game/types';
import { AvatarFrameSvg } from './AvatarFrameArt';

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
  photoUrl = '',
  avatarId,
  frameId,
}: {
  className?: string;
  avatarStyle?: AvatarStyle;
  photoUrl?: string | null;
  avatarId?: string | null;
  frameId?: string | null;
}) {
  const [imgFailed, setImgFailed] = React.useState(false);

  const shopAvatar = avatarId ? getAvatarItemConfig(avatarId) : null;
  const shopFrame = frameId ? getAvatarFrameConfig(frameId) : null;
  const hdPhotoUrl = React.useMemo(() => sanitizePhotoUrl(photoUrl), [photoUrl]);

  React.useEffect(() => {
    setImgFailed(false);
  }, [hdPhotoUrl, avatarId]);

  const fallbackSrc = shopAvatar ? shopAvatar.imageUrl : AVATAR_PORTRAITS[avatarStyle];
  const isShowingGooglePhoto = Boolean(hdPhotoUrl) && !imgFailed;
  const resolvedSrc = isShowingGooglePhoto ? hdPhotoUrl : fallbackSrc;

  return (
    <div
      className={`${className} relative rounded-xl bg-[#071122] shrink-0`}
      style={
        shopFrame
          ? { boxShadow: `0 0 14px ${shopFrame.glowRgba}` }
          : { boxShadow: '0 0 12px rgba(34,211,238,0.28)' }
      }
    >
      <div
        className={`w-full h-full rounded-xl overflow-hidden ${
          shopFrame ? 'p-[3px]' : 'border border-cyan-400/75'
        }`}
      >
        <img
          key={resolvedSrc}
          src={resolvedSrc}
          alt={
            isShowingGooglePhoto
              ? 'Player Profile Avatar'
              : shopAvatar
                ? `${shopAvatar.name} Runner Avatar`
                : avatarStyle === 'robot'
                  ? 'Cyber Visor Runner Avatar'
                  : 'Pro Runner Avatar'
          }
          referrerPolicy="no-referrer"
          decoding="async"
          onError={() => setImgFailed(true)}
          className={`w-full h-full object-cover rounded-[9px] select-none ${
            isShowingGooglePhoto
              ? 'object-center contrast-[1.06] saturate-[1.08] brightness-[1.03]'
              : 'object-top'
          }`}
        />
      </div>
      {shopFrame && (
        <AvatarFrameSvg
          frame={shopFrame}
          className="absolute inset-0 w-full h-full z-10"
        />
      )}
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

export function GoogleMarkSvg({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  );
}
