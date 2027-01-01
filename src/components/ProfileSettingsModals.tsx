import React, { useEffect, useState } from 'react';
import { LobbyPageBackdrop } from './LobbyBackdrop';
import { PlayerRankTag } from './PlayerRankTag';
import { LevelBadge } from './LevelBadge';
import type { User } from 'firebase/auth';
import {
  Award,
  Check,
  Copy,
  Crown,
  Gauge,
  HelpCircle,
  Link2,
  Pencil,
  Settings,
  Shield,
  Trophy,
  X,
} from 'lucide-react';
import {
  computeRunnerAchievements,
  computeWinRatePct,
  DEFAULT_GAME_SETTINGS,
  HAPTIC_INTENSITY_OPTIONS,
  MAX_PLAYER_NAME_LENGTH,
  resolveDifficultyForLevel,
  sanitizePhotoUrl,
  type AchievementRarity,
} from '../game/economy';
import { soundEngine } from '../game/audio';
import { isCrazyGamesHosted } from '../game/crazyGamesService';
import { generatePlayerIdFromUid } from '../game/friends';
import { triggerPreviewHaptic } from '../game/haptics';
import { computeLevelProgress, getRunnerRankTitle } from '../game/squadMatch';
import { resolveRealTimeTimeOfDay } from '../game/zones';
import type {
  AvatarSource,
  AvatarStyle,
  GameSettingsPatch,
  GraphicsQuality,
  HapticIntensity,
  PersistentSaveData,
  TargetFps,
} from '../game/types';
import { AchievementBadgeSvg } from './AchievementBadgeSvg';
import {
  AVATAR_PORTRAITS,
  CoinSvgIcon,
  GoogleMarkSvg,
  PlayerAvatarSvg,
} from './GameIcons';
import { HardAchievementBadgeStrip } from './HardAchievementBadgeStrip';

export type ProfileTab = 'stats' | 'history' | 'achievements';

interface ProfileModalProps {
  save: PersistentSaveData;
  authUser: User | null;
  cgUser?: { userId: string; username: string; profilePictureUrl: string } | null;
  isCrazyGames?: boolean;
  initialTab?: ProfileTab;
  onUpdateProfile: (
    playerName: string,
    avatarStyle: AvatarStyle,
    avatarSource?: AvatarSource,
  ) => void;
  onOpenSettings: () => void;
  onSignIn: () => void;
  onSignInCrazyGames?: () => void;
  onSignOut: () => void;
  onReturnToLogin?: () => void;
  onClose: () => void;
}

const RARITY_STYLES: Record<
  AchievementRarity,
  {
    label: string;
    tag: string;
    cardUnlocked: string;
    bar: string;
  }
> = {
  bronze: {
    label: 'BRONZE',
    tag: 'bg-orange-500/20 border-orange-400/70 text-orange-200',
    cardUnlocked:
      'bg-gradient-to-br from-[#23140d]/95 via-[#130e1a]/95 to-[#081020]/96 border-orange-400/75 shadow-[0_6px_20px_rgba(251,146,60,0.16)]',
    bar: 'from-orange-400 to-amber-200',
  },
  silver: {
    label: 'SILVER',
    tag: 'bg-sky-500/20 border-slate-300/75 text-sky-100',
    cardUnlocked:
      'bg-gradient-to-br from-[#102036]/95 via-[#0b172b]/95 to-[#070f20]/96 border-sky-300/80 shadow-[0_6px_20px_rgba(125,211,252,0.18)]',
    bar: 'from-sky-300 to-slate-100',
  },
  gold: {
    label: 'GOLD',
    tag: 'bg-amber-400/20 border-amber-300/85 text-amber-200',
    cardUnlocked:
      'bg-gradient-to-br from-[#251c08]/95 via-[#131424]/95 to-[#071022]/96 border-amber-300/85 shadow-[0_6px_22px_rgba(250,204,21,0.22)]',
    bar: 'from-amber-400 to-yellow-200',
  },
  platinum: {
    label: 'PLATINUM',
    tag: 'bg-cyan-400/20 border-cyan-300/85 text-cyan-100',
    cardUnlocked:
      'bg-gradient-to-br from-[#08243b]/95 via-[#0a1a35]/95 to-[#060f22]/96 border-cyan-300/90 shadow-[0_6px_24px_rgba(34,211,238,0.25)]',
    bar: 'from-cyan-300 via-sky-200 to-white',
  },
  mythic: {
    label: 'MYTHIC',
    tag: 'bg-fuchsia-500/25 border-fuchsia-300/85 text-fuchsia-100',
    cardUnlocked:
      'bg-gradient-to-br from-[#220c38]/95 via-[#111330]/95 to-[#071426]/96 border-fuchsia-400/85 shadow-[0_6px_26px_rgba(217,70,239,0.28)]',
    bar: 'from-fuchsia-400 via-cyan-300 to-emerald-300',
  },
};

export function ProfileModal({
  save,
  authUser,
  cgUser = null,
  isCrazyGames = false,
  initialTab = 'stats',
  onUpdateProfile,
  onOpenSettings,
  onSignIn,
  onSignInCrazyGames,
  onSignOut,
  onReturnToLogin,
  onClose,
}: ProfileModalProps) {
  const [activeTab, setActiveTab] = useState<ProfileTab>(initialTab);
  const [badgeFilter, setBadgeFilter] = useState<'all' | 'unlocked' | 'locked'>('all');
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(save.playerName);
  const [draftAvatar, setDraftAvatar] = useState<AvatarStyle>(save.avatarStyle);
  const [draftSource, setDraftSource] = useState<AvatarSource>(save.avatarSource);
  const [copiedShare, setCopiedShare] = useState(false);
  const [copiedPlayerId, setCopiedPlayerId] = useState(false);

  const playerId = authUser?.uid ? generatePlayerIdFromUid(authUser.uid) : '';
  const googlePhotoUrl = sanitizePhotoUrl(save.photoUrl || authUser?.photoURL);
  const displayAvatarPhoto = save.avatarSource === 'google' ? googlePhotoUrl : '';
  const levelProgress = computeLevelProgress(save.totalDistance);
  const rankTitle = getRunnerRankTitle(save.bestDistance, save.highScore);
  const winRate = computeWinRatePct(save.matchesPlayed, save.matchesWon);
  const achievements = computeRunnerAchievements(save);
  const unlockedBadgeCount = achievements.filter((a) => a.unlocked).length;
  const filteredAchievements = achievements.filter((a) => {
    if (badgeFilter === 'unlocked') return a.unlocked;
    if (badgeFilter === 'locked') return !a.unlocked;
    return true;
  });
  const diffConfig = resolveDifficultyForLevel(levelProgress.level);
  const topSpeedDisplay =
    save.bestTopSpeedKmh > 0
      ? save.bestTopSpeedKmh
      : Math.round(diffConfig.baseSpeed * 3.6);
  const totalKmDisplay = (Math.max(0, save.totalDistance) / 1000).toFixed(1);
  const levelPct = Math.round(levelProgress.progressRatio * 100);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setDraftName(save.playerName);
    setDraftAvatar(save.avatarStyle);
    setDraftSource(save.avatarSource);
  }, [save.playerName, save.avatarStyle, save.avatarSource]);

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile(draftName, draftAvatar, draftSource);
    setEditing(false);
  };

  const handleShareProfile = () => {
    const summary = `RGM Runner Ground Mobile | ${save.playerName} (LVL ${levelProgress.level}) | Best: ${save.bestDistance.toLocaleString()} M | Victories: ${save.matchesWon}/${save.matchesPlayed} (${winRate}%) | Top Speed: ${topSpeedDisplay} KM/H`;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        void navigator.clipboard.writeText(summary).catch(() => {});
      }
    } catch {
      // Clipboard may be restricted in sandboxed iframes
    }
    setCopiedShare(true);
    window.setTimeout(() => setCopiedShare(false), 2000);
  };

  return (
    <div
      role="dialog"
      aria-label="Runner Profile"
      data-testid="profile-modal"
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#040814] overflow-hidden"
    >
      <LobbyPageBackdrop />

      {/* Responsive Centered Container */}
      <div className="relative z-10 w-full max-w-[490px] h-full max-h-[960px] flex flex-col px-3.5 sm:px-5 pt-3.5 pb-[max(3rem,calc(env(safe-area-inset-bottom)+1.5rem))] sm:pb-4 gap-2.5 overflow-hidden">
        {/* Header: Metallic PROFILE Title + Cyber Close [X] */}
        <div className="flex items-center justify-between shrink-0">
          <h2 className="text-3xl sm:text-4xl font-black uppercase tracking-[0.06em] bg-gradient-to-b from-white via-slate-100 to-slate-400 bg-clip-text text-transparent drop-shadow-[0_3px_14px_rgba(56,189,248,0.35)]">
            PROFILE
          </h2>
          <button
            type="button"
            data-testid="close-profile-btn"
            aria-label="Close Profile"
            onClick={onClose}
            className="w-10 h-10 rounded-xl bg-[#091834]/95 hover:bg-[#102956] border border-cyan-400/75 text-white flex items-center justify-center shadow-[0_0_14px_rgba(34,211,238,0.28)] cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 3-Tab Navigation Bar: STATS | MATCH HISTORY | ACHIEVEMENTS */}
        <div
          role="tablist"
          aria-label="Profile sections"
          className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#040812]/94 backdrop-blur-md border border-white/[0.1] shrink-0 shadow-[0_6px_18px_rgba(0,0,0,0.45)]"
        >
          {(
            [
              { id: 'stats', label: 'STATS' },
              { id: 'history', label: 'MATCH HISTORY' },
              { id: 'achievements', label: 'ACHIEVEMENTS' },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`profile-tab-${tab.id}`}
                onClick={() => {
                  soundEngine.playUiClick();
                  setActiveTab(tab.id);
                }}
                className={`relative py-2 px-1.5 rounded-lg text-[10px] sm:text-xs font-black uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer border ${
                  active
                    ? 'bg-gradient-to-b from-cyan-500/25 to-sky-500/12 border-cyan-300/60 text-white shadow-[0_2px_10px_rgba(34,211,238,0.2)]'
                    : 'bg-transparent border-transparent text-slate-400 hover:text-slate-100 hover:bg-white/[0.04]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Scrollable Content Region */}
        <div className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-2.5 pr-0.5">
          {/* Hero Runner Identity Card */}
          <div className="relative shrink-0 overflow-hidden rounded-2xl bg-[#060c18]/92 backdrop-blur-md border border-white/[0.12] p-3 sm:p-3.5 shadow-[0_14px_38px_rgba(0,0,0,0.65)] flex flex-col gap-2.5">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/45 to-transparent"
            />
            <div className="flex items-start gap-3">
              {/* Avatar Frame with Top Hard Achievement Badge + LEVEL Badge Positioned Cleanly Above Frame */}
              <button
                type="button"
                aria-label="Edit Runner Avatar"
                onClick={() => setEditing((v) => !v)}
                className="relative shrink-0 flex flex-col items-center gap-1.5 group cursor-pointer"
              >
                <span
                  data-testid="profile-level-badge"
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-[#0a162d] border border-amber-300/85 text-[10px] font-black uppercase tracking-wider text-amber-200 whitespace-nowrap shadow-[0_2px_10px_rgba(0,0,0,0.85)]"
                >
                  <HardAchievementBadgeStrip
                    metrics={{
                      level: levelProgress.level,
                      bestDistance: save.bestDistance,
                      totalDistance: save.totalDistance,
                      matchesWon: save.matchesWon,
                    }}
                    size="xs"
                    maxBadges={1}
                  />
                  <LevelBadge level={levelProgress.level} size="xs" />
                  <span>LEVEL {levelProgress.level}</span>
                </span>
                <PlayerRankTag level={levelProgress.level} />
                <div
                  data-testid="profile-avatar-frame"
                  className="w-[84px] h-[84px] sm:w-[94px] sm:h-[94px] rounded-xl bg-[#0a1935] shadow-[0_0_18px_rgba(250,204,21,0.22)]"
                >
                  <PlayerAvatarSvg
                    className="w-full h-full"
                    avatarStyle={save.avatarStyle}
                    avatarId={save.equippedAvatarId}
                    frameId={save.equippedAvatarFrameId}
                    photoUrl={displayAvatarPhoto}
                  />
                </div>
              </button>

              {/* Player Name, Rank Title, Progress Bar + Gear/Pencil Actions */}
              <div className="flex-1 min-w-0 flex flex-col gap-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        data-testid="profile-hero-name"
                        className="text-lg sm:text-xl font-black uppercase tracking-wide text-white truncate max-w-[140px] sm:max-w-[190px]"
                      >
                        {save.playerName}
                      </span>
                      <span className="text-sm sm:text-base font-black text-amber-300">
                        [YOU]
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                      <Shield className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                      <span className="text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-slate-200 truncate">
                        {rankTitle}
                      </span>
                      <HardAchievementBadgeStrip
                        metrics={{
                          level: levelProgress.level,
                          bestDistance: save.bestDistance,
                          totalDistance: save.totalDistance,
                          matchesWon: save.matchesWon,
                        }}
                        size="xs"
                      />
                    </div>
                    {playerId && (
                      <button
                        type="button"
                        data-testid="profile-copy-player-id-btn"
                        onClick={() => {
                          try {
                            if (typeof navigator !== 'undefined' && navigator.clipboard) {
                              void navigator.clipboard.writeText(playerId).catch(() => {});
                            }
                          } catch {
                            // Clipboard optional inside sandboxed iframe
                          }
                          setCopiedPlayerId(true);
                          window.setTimeout(() => setCopiedPlayerId(false), 1800);
                        }}
                        className="mt-1.5 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-cyan-500/15 hover:bg-cyan-500/28 border border-cyan-300/45 text-[10px] font-black tracking-[0.12em] text-cyan-100 cursor-pointer transition-colors"
                      >
                        <span>ID: {playerId}</span>
                        {copiedPlayerId ? (
                          <Check className="w-3 h-3 text-emerald-300 shrink-0" />
                        ) : (
                          <Copy className="w-3 h-3 text-cyan-300 shrink-0" />
                        )}
                      </button>
                    )}
                  </div>

                  {/* Stacked Settings Gear & Edit Pencil Action Buttons */}
                  <div className="flex flex-col gap-1.5 shrink-0">
                    <button
                      type="button"
                      data-testid="profile-open-settings-btn"
                      aria-label="Open Settings"
                      onClick={onOpenSettings}
                      className="w-8 h-8 rounded-lg bg-[#0b1f42] hover:bg-[#133268] border border-cyan-400/70 text-cyan-300 flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <Settings className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      data-testid="profile-edit-toggle-btn"
                      aria-label="Edit Nickname and Avatar"
                      onClick={() => setEditing((v) => !v)}
                      className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                        editing
                          ? 'bg-cyan-400 border-cyan-200 text-slate-950'
                          : 'bg-[#0b1f42] hover:bg-[#133268] border-cyan-400/70 text-cyan-300'
                      }`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Level & Best Distance Row */}
                <div className="flex items-center justify-between mt-1">
                  <span className="text-base sm:text-lg font-black uppercase tracking-wide text-white">
                    LEVEL {levelProgress.level}
                  </span>
                  <span className="flex items-center gap-1 text-sm font-black text-amber-300 tabular-nums">
                    <Trophy className="w-4 h-4 text-amber-400 fill-amber-400/30 shrink-0" />
                    {save.bestDistance.toLocaleString()} M
                  </span>
                </div>

                {/* Glowing Cyan Progress Track */}
                <div
                  data-testid="profile-level-progress"
                  className="relative h-2.5 w-full rounded-full bg-[#040c1c] border border-cyan-500/40 overflow-visible"
                >
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-500 via-cyan-400 to-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.8)] transition-all duration-300"
                    style={{ width: `${Math.max(4, levelPct)}%` }}
                  />
                  <div
                    className="w-3.5 h-3.5 rounded-full bg-cyan-200 border-2 border-cyan-400 shadow-[0_0_12px_rgba(56,189,248,0.95)] absolute top-1/2 -translate-y-1/2 -translate-x-1/2 pointer-events-none"
                    style={{ left: `${Math.max(4, Math.min(98, levelPct))}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] font-bold tabular-nums mt-0.5">
                  <span className="text-slate-300">
                    DIST: {levelProgress.distanceIntoLevelKm.toLocaleString()} / 10,000 KM
                  </span>
                  <span className="text-cyan-300 font-black">
                    {levelProgress.isMaxLevel ? 'MAX' : `${levelPct}%`}
                  </span>
                </div>
              </div>
            </div>

            {/* Inline Edit Profile Drawer (Nickname, Avatar Picker & Account Actions) */}
            {editing && (
              <form
                onSubmit={handleSaveEdit}
                data-testid="profile-edit-form"
                className="pt-2.5 mt-1 border-t border-cyan-400/35 flex flex-col gap-2.5"
              >
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="profile-nickname-edit"
                      className="text-[11px] font-bold uppercase tracking-wider text-cyan-200"
                    >
                      Runner Nickname
                    </label>
                    <span className="text-[10px] font-bold text-slate-400 tabular-nums">
                      {draftName.trim().length}/{MAX_PLAYER_NAME_LENGTH}
                    </span>
                  </div>
                  <input
                    id="profile-nickname-edit"
                    data-testid="nickname-input"
                    type="text"
                    value={draftName}
                    maxLength={MAX_PLAYER_NAME_LENGTH}
                    placeholder="Enter your nickname"
                    onChange={(e) => setDraftName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#050e20] border border-cyan-400/65 focus:border-amber-300 focus:outline-none text-sm font-extrabold uppercase tracking-wider text-white"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-200">
                    Select Avatar
                  </span>
                  <div className={`grid gap-2 ${googlePhotoUrl ? 'grid-cols-3' : 'grid-cols-2'}`}>
                    {googlePhotoUrl && (
                      <button
                        type="button"
                        data-testid="avatar-google"
                        onClick={() => setDraftSource('google')}
                        className={`flex items-center gap-2 p-2 rounded-xl border cursor-pointer ${
                          draftSource === 'google'
                            ? 'bg-cyan-500/25 border-cyan-300 text-white'
                            : 'bg-[#050e20] border-slate-700 text-slate-300'
                        }`}
                      >
                        <PlayerAvatarSvg
                          className="w-9 h-9 shrink-0"
                          avatarStyle={draftAvatar}
                          frameId={save.equippedAvatarFrameId}
                          photoUrl={googlePhotoUrl}
                        />
                        <span className="text-[10px] font-extrabold uppercase">Google</span>
                      </button>
                    )}
                    {(
                      [
                        { id: 'human', label: 'Pro Runner' },
                        { id: 'robot', label: 'Cyber Helmet' },
                      ] as const
                    ).map((opt) => {
                      const active = draftSource === 'preset' && draftAvatar === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          data-testid={`avatar-${opt.id}`}
                          onClick={() => {
                            setDraftSource('preset');
                            setDraftAvatar(opt.id);
                          }}
                          className={`flex items-center gap-2 p-2 rounded-xl border cursor-pointer ${
                            active
                              ? 'bg-cyan-500/25 border-cyan-300 text-white'
                              : 'bg-[#050e20] border-slate-700 text-slate-300'
                          }`}
                        >
                          <img
                            src={AVATAR_PORTRAITS[opt.id]}
                            alt={opt.label}
                            referrerPolicy="no-referrer"
                            className="w-9 h-9 rounded-lg object-cover object-top border border-slate-600 shrink-0"
                          />
                          <span className="text-[10px] font-extrabold uppercase">{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    data-testid="save-profile-btn"
                    className="flex-1 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-400 hover:from-cyan-300 hover:to-sky-300 text-slate-950 font-black text-xs uppercase tracking-wider cursor-pointer"
                  >
                    Save Profile
                  </button>
                  {!authUser && !cgUser ? (
                    isCrazyGames || isCrazyGamesHosted() ? (
                      onSignInCrazyGames && (
                        <button
                          type="button"
                          onClick={onSignInCrazyGames}
                          className="px-3 py-2 rounded-xl bg-[#6c47ff] hover:bg-[#7c5cff] text-white font-black text-xs uppercase flex items-center gap-1.5 cursor-pointer"
                        >
                          <span>CrazyGames</span>
                        </button>
                      )
                    ) : (
                      <button
                        type="button"
                        onClick={onSignIn}
                        className="px-3 py-2 rounded-xl bg-white hover:bg-cyan-50 text-slate-950 font-black text-xs uppercase flex items-center gap-1.5 cursor-pointer"
                      >
                        <GoogleMarkSvg className="w-3.5 h-3.5" />
                        <span>Google</span>
                      </button>
                    )
                  ) : cgUser ? (
                    <span className="px-2.5 py-2 rounded-xl bg-violet-500/20 border border-violet-300/60 text-violet-200 font-black text-[10px] uppercase">
                      CG Connected
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={onSignOut}
                      className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 font-bold text-xs uppercase cursor-pointer"
                    >
                      Guest Mode
                    </button>
                  )}
                  {onReturnToLogin && (
                    <button
                      type="button"
                      data-testid="logout-to-login-btn"
                      onClick={() => {
                        onClose();
                        onReturnToLogin();
                      }}
                      className="px-3 py-2 rounded-xl bg-rose-950/90 hover:bg-rose-900 border border-rose-500/60 text-rose-200 font-bold text-xs uppercase cursor-pointer"
                    >
                      Login
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>

          {/* TAB 1: STATS (Strictly Pure Career Metrics — Zero Achievements / History Mixed In) */}
          {activeTab === 'stats' && (
            <div data-testid="profile-stats-panel" className="flex flex-col gap-2.5 pb-3">
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-xl bg-[#060c18]/92 backdrop-blur-sm border border-white/[0.11] p-2.5 flex flex-col items-center justify-center text-center min-h-[96px]">
                  <span className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-slate-300 leading-tight">
                    MATCHES
                    <br />
                    PLAYED
                  </span>
                  <span
                    data-testid="stat-matches-played"
                    className="mt-1.5 text-2xl sm:text-3xl font-black text-white tabular-nums"
                  >
                    {save.matchesPlayed.toLocaleString()}
                  </span>
                </div>

                <div className="rounded-xl bg-[#060c18]/92 backdrop-blur-sm border border-white/[0.11] p-2.5 flex flex-col items-center justify-center text-center min-h-[96px]">
                  <span className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-slate-300">
                    VICTORIES
                  </span>
                  <span
                    data-testid="stat-victories"
                    className="mt-1 text-2xl sm:text-3xl font-black text-amber-300 tabular-nums"
                  >
                    {save.matchesWon.toLocaleString()}
                  </span>
                  <div className="flex items-center justify-center gap-2 mt-1">
                    <Trophy className="w-3.5 h-3.5 text-sky-300 fill-sky-400/25" />
                    <Trophy className="w-3.5 h-3.5 text-amber-400 fill-amber-400/35" />
                  </div>
                </div>

                <div className="rounded-xl bg-[#060c18]/92 backdrop-blur-sm border border-white/[0.11] p-2.5 flex flex-col items-center justify-center text-center min-h-[96px]">
                  <span className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-slate-300">
                    TOP SPEED
                  </span>
                  <span
                    data-testid="stat-top-speed"
                    className="mt-1.5 text-lg sm:text-xl font-black text-white tabular-nums whitespace-nowrap"
                  >
                    {topSpeedDisplay} <span className="text-xs sm:text-sm text-cyan-200">KM/H</span>
                  </span>
                </div>

                <div className="rounded-xl bg-[#060c18]/92 backdrop-blur-sm border border-white/[0.11] p-2.5 flex flex-col items-center justify-center text-center min-h-[92px]">
                  <span className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-slate-300">
                    TOTAL COINS
                  </span>
                  <div className="mt-1.5 flex items-center justify-center gap-1.5">
                    <CoinSvgIcon className="w-5 h-5 shrink-0" />
                    <span
                      data-testid="stat-total-coins"
                      className="text-lg sm:text-xl font-black text-amber-300 tabular-nums"
                    >
                      {save.coins.toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl bg-[#060c18]/92 backdrop-blur-sm border border-white/[0.11] p-2.5 flex flex-col items-center justify-center text-center min-h-[92px]">
                  <span className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-slate-300">
                    TOTAL DISTANCE
                  </span>
                  <span
                    data-testid="stat-total-distance"
                    className="mt-1.5 text-lg sm:text-xl font-black text-white tabular-nums whitespace-nowrap"
                  >
                    {totalKmDisplay} <span className="text-xs sm:text-sm text-cyan-200">KM</span>
                  </span>
                </div>

                <div className="rounded-xl bg-[#060c18]/92 backdrop-blur-sm border border-white/[0.11] p-2.5 flex flex-col items-center justify-center text-center min-h-[92px]">
                  <span className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-slate-300">
                    WIN RATE
                  </span>
                  <span
                    data-testid="stat-win-rate"
                    className="mt-1.5 text-xl sm:text-2xl font-black text-emerald-300 tabular-nums"
                  >
                    {winRate.toFixed(1)}%
                  </span>
                </div>
              </div>

              {/* Career Performance Telemetry Card (Strictly Performance Stats) */}
              <div className="relative overflow-hidden rounded-2xl bg-[#060c18]/94 backdrop-blur-md border border-white/[0.12] px-4 py-3.5 flex flex-col gap-3 shadow-[0_14px_34px_rgba(0,0,0,0.58)]">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/45 to-transparent"
                />
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Gauge className="w-4 h-4 text-cyan-300 shrink-0" />
                    <span className="text-[11px] sm:text-xs font-black uppercase tracking-[0.14em] text-cyan-200">
                      CAREER TELEMETRY
                    </span>
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-300">
                    {diffConfig.label} TIER
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-white/[0.08]">
                  <div className="flex flex-col gap-0.5 rounded-xl bg-white/[0.03] border border-white/[0.06] px-3 py-2">
                    <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                      Best Score
                    </span>
                    <span className="font-black text-white tabular-nums text-sm">
                      {save.highScore.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5 rounded-xl bg-white/[0.03] border border-white/[0.06] px-3 py-2">
                    <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                      Best Run
                    </span>
                    <span className="font-black text-cyan-200 tabular-nums text-sm">
                      {save.bestDistance.toLocaleString()} M
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5 rounded-xl bg-white/[0.03] border border-white/[0.06] px-3 py-2">
                    <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                      Current Rank
                    </span>
                    <span className="font-black text-amber-200 uppercase text-[11px] sm:text-xs leading-snug">
                      {rankTitle}
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5 rounded-xl bg-white/[0.03] border border-white/[0.06] px-3 py-2">
                    <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                      Defeats
                    </span>
                    <span className="font-black text-slate-200 tabular-nums text-sm">
                      {Math.max(0, save.matchesPlayed - save.matchesWon).toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="pt-1 flex justify-center">
                  <button
                    type="button"
                    data-testid="share-profile-btn"
                    onClick={() => {
                      soundEngine.playUiClick();
                      handleShareProfile();
                    }}
                    className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-white/[0.06] hover:bg-cyan-500/18 border border-cyan-400/45 text-white font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    {copiedShare ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-300" />
                        <span>PROFILE COPIED</span>
                      </>
                    ) : (
                      <>
                        <span>SHARE PROFILE</span>
                        <Link2 className="w-4 h-4 text-cyan-300" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: MATCH HISTORY (Real Persisted Recent Runs & 1v1 Matches) */}
          {activeTab === 'history' && (
            <div className="flex flex-col gap-2.5 pb-3" data-testid="profile-history-list">
              {/* Compact History Overview Bar */}
              <div className="relative overflow-hidden rounded-2xl bg-[#060c18]/94 backdrop-blur-md border border-white/[0.12] px-3.5 py-3 flex items-center justify-between gap-2 shadow-[0_10px_26px_rgba(0,0,0,0.5)]">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/45 to-transparent"
                />
                <div className="flex flex-col">
                  <span className="text-[10px] font-black uppercase tracking-[0.14em] text-cyan-200">
                    RECENT DUELS
                  </span>
                  <span className="text-xs font-bold text-slate-300 tabular-nums">
                    {save.recentMatches.length} Recorded Matches
                  </span>
                </div>
                <div className="flex items-center gap-3 text-right tabular-nums">
                  <div>
                    <div className="text-[9px] font-bold uppercase text-slate-400">WINS</div>
                    <div className="text-sm font-black text-amber-300">{save.matchesWon}</div>
                  </div>
                  <div className="w-px h-6 bg-white/10" />
                  <div>
                    <div className="text-[9px] font-bold uppercase text-slate-400">WIN RATE</div>
                    <div className="text-sm font-black text-emerald-300">{winRate.toFixed(0)}%</div>
                  </div>
                </div>
              </div>

              {save.recentMatches.length === 0 ? (
                <div className="rounded-2xl bg-[#060c18]/92 border border-white/[0.11] p-7 text-center flex flex-col items-center gap-2.5">
                  <div className="w-12 h-12 rounded-2xl bg-cyan-500/12 border border-cyan-400/35 flex items-center justify-center">
                    <Trophy className="w-6 h-6 text-cyan-300" />
                  </div>
                  <p className="text-sm font-black uppercase tracking-wider text-white">
                    No Matches Recorded Yet
                  </p>
                  <p className="text-xs text-slate-400 max-w-xs leading-relaxed">
                    Complete a 1v1 Head-to-Head Match to log victories, distance, score, and top speed here.
                  </p>
                </div>
              ) : (
                save.recentMatches.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-xl px-3.5 py-2.5 border flex items-center justify-between gap-2 backdrop-blur-sm ${
                      m.result === 'WIN'
                        ? 'bg-[#081526]/92 border-amber-400/45'
                        : m.result === 'DEFEAT'
                          ? 'bg-[#170b16]/92 border-rose-500/40'
                          : 'bg-[#060c18]/92 border-white/[0.12]'
                    }`}
                  >
                    <div className="min-w-0 flex items-center gap-2.5">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider border shrink-0 ${
                          m.result === 'WIN'
                            ? 'bg-amber-400/18 border-amber-300/60 text-amber-200'
                            : m.result === 'DEFEAT'
                              ? 'bg-rose-500/18 border-rose-400/55 text-rose-200'
                              : 'bg-cyan-500/18 border-cyan-400/55 text-cyan-200'
                        }`}
                      >
                        {m.result}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-white truncate">
                          vs {m.opponentName}
                        </div>
                        <span className="text-[10px] font-semibold text-slate-400 tabular-nums">
                          {m.topSpeedKmh} KM/H · +{m.coinsEarned} COINS
                        </span>
                      </div>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <div className="text-sm font-black text-white">
                        {m.distance.toLocaleString()} M
                      </div>
                      <div className="text-[10px] font-bold text-cyan-300">
                        {m.score.toLocaleString()} PTS
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 3: ACHIEVEMENTS & PROFESSIONAL METALLIC BADGES */}
          {activeTab === 'achievements' && (
            <div className="flex flex-col gap-3" data-testid="profile-achievements-list">
              {/* Summary Mastery Banner + Filter Controls */}
              <div className="rounded-2xl bg-gradient-to-r from-[#081733]/96 via-[#0c2147]/95 to-[#07152e]/96 border border-cyan-400/65 p-3.5 flex flex-col gap-2.5 shadow-[0_6px_20px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(165,243,252,0.2)]">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Award className="w-5 h-5 text-amber-300 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-black uppercase tracking-wider text-white">
                        RUNNER ACHIEVEMENT BADGES
                      </div>
                      <div className="text-[10px] sm:text-[11px] font-bold text-cyan-200/90 tabular-nums">
                        {unlockedBadgeCount} OF {achievements.length} HONOR CRESTS EARNED
                      </div>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-amber-400/15 border border-amber-300/70 text-amber-200 font-black text-xs tabular-nums shrink-0">
                    {Math.round((unlockedBadgeCount / Math.max(1, achievements.length)) * 100)}%
                  </span>
                </div>

                <div className="h-2 w-full rounded-full bg-slate-950/90 border border-cyan-400/30 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 via-sky-300 to-amber-300 transition-[width] duration-300"
                    style={{
                      width: `${Math.max(
                        4,
                        Math.round((unlockedBadgeCount / Math.max(1, achievements.length)) * 100),
                      )}%`,
                    }}
                  />
                </div>

                {/* Filter Buttons */}
                <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Filter achievement badges">
                  {(
                    [
                      { id: 'all', label: `ALL (${achievements.length})` },
                      { id: 'unlocked', label: `EARNED (${unlockedBadgeCount})` },
                      {
                        id: 'locked',
                        label: `LOCKED (${achievements.length - unlockedBadgeCount})`,
                      },
                    ] as const
                  ).map((f) => {
                    const active = badgeFilter === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        data-testid={`badge-filter-${f.id}`}
                        onClick={() => setBadgeFilter(f.id)}
                        className={`py-1.5 px-2 rounded-lg text-[10px] sm:text-[11px] font-black uppercase tracking-wider border cursor-pointer transition-colors ${
                          active
                            ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                            : 'bg-[#050d1e]/85 text-slate-300 border-slate-700/80 hover:border-cyan-400/60'
                        }`}
                      >
                        {f.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Professional Metallic Badge Cards */}
              {filteredAchievements.length === 0 ? (
                <div className="rounded-2xl bg-[#07152e]/90 border border-cyan-400/40 p-6 text-center flex flex-col items-center gap-2">
                  <Crown className="w-7 h-7 text-cyan-300/75" />
                  <p className="text-xs sm:text-sm font-black uppercase tracking-wider text-white">
                    {badgeFilter === 'unlocked'
                      ? 'No Badges Earned Yet'
                      : 'Every Runner Badge Unlocked'}
                  </p>
                  <p className="text-[11px] text-slate-300 max-w-xs">
                    {badgeFilter === 'unlocked'
                      ? 'Sprint through Cyber Downtown, collect coins, and win 1v1 duels to forge your first metallic crest.'
                      : 'You have mastered every career milestone across the RGM sector.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2.5">
                  {filteredAchievements.map((ach) => {
                    const pct = Math.min(
                      100,
                      Math.round((ach.current / Math.max(1, ach.target)) * 100),
                    );
                    const rarityStyle = RARITY_STYLES[ach.rarity];
                    return (
                      <div
                        key={ach.id}
                        data-testid={`achievement-badge-${ach.id}`}
                        className={`rounded-2xl p-3 border flex items-center gap-3 transition-colors ${
                          ach.unlocked
                            ? rarityStyle.cardUnlocked
                            : 'bg-[#071328]/92 border-slate-700/85'
                        }`}
                      >
                        {/* Metallic Crest Emblem */}
                        <div className="shrink-0 flex flex-col items-center">
                          <AchievementBadgeSvg
                            id={ach.id}
                            rarity={ach.rarity}
                            icon={ach.icon}
                            unlocked={ach.unlocked}
                            className="w-14 h-15 sm:w-16 sm:h-17"
                          />
                          <span className="mt-0.5 text-[8px] font-mono font-bold tracking-widest text-slate-400">
                            {ach.code}
                          </span>
                        </div>

                        {/* Badge Metadata & Progress */}
                        <div className="flex-1 min-w-0 flex flex-col gap-1">
                          <div className="flex items-center justify-between gap-1.5">
                            <span
                              className={`px-1.5 py-0.5 rounded border text-[9px] font-black uppercase tracking-wider ${
                                ach.unlocked
                                  ? rarityStyle.tag
                                  : 'bg-slate-800/90 border-slate-600/80 text-slate-400'
                              }`}
                            >
                              {rarityStyle.label}
                            </span>
                            <span
                              className={`text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded tabular-nums ${
                                ach.unlocked
                                  ? 'bg-emerald-400/20 text-emerald-200 border border-emerald-400/55'
                                  : 'bg-slate-900/90 text-cyan-300 border border-slate-700'
                              }`}
                            >
                              {ach.unlocked ? 'EARNED' : `${pct}%`}
                            </span>
                          </div>

                          <h3
                            className={`text-xs sm:text-[13px] font-black uppercase tracking-wide leading-tight truncate ${
                              ach.unlocked ? 'text-white' : 'text-slate-200'
                            }`}
                          >
                            {ach.title}
                          </h3>

                          <p className="text-[10px] sm:text-[11px] font-medium text-slate-300/90 leading-snug line-clamp-2">
                            {ach.subtitle}
                          </p>

                          <div className="mt-0.5 flex flex-col gap-1">
                            <div className="h-1.5 w-full rounded-full bg-slate-950/95 border border-white/10 overflow-hidden">
                              <div
                                className={`h-full bg-gradient-to-r ${
                                  ach.unlocked
                                    ? rarityStyle.bar
                                    : 'from-cyan-500 to-sky-300'
                                }`}
                                style={{ width: `${Math.max(4, pct)}%` }}
                              />
                            </div>
                            <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 tabular-nums">
                              <span>{ach.category}</span>
                              <span className={ach.unlocked ? 'text-amber-200' : 'text-cyan-200'}>
                                {ach.current.toLocaleString()} / {ach.target.toLocaleString()}
                                {ach.unit ? ` ${ach.unit}` : ''}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Clean Studio Footer */}
        <footer className="text-center text-[10px] font-bold tracking-[0.14em] uppercase text-slate-400/85 shrink-0 pt-1">
          &copy; 2026 RGM STUDIO. ALL RIGHTS RESERVED.
        </footer>
      </div>
    </div>
  );
}

interface SettingsModalProps {
  save: PersistentSaveData;
  onApplySettings: (patch: GameSettingsPatch) => void;
  onResetDefaults: () => void;
  onLogOut: () => void;
  onClose: () => void;
}

export function SettingsModal({
  save,
  onApplySettings,
  onResetDefaults,
  onLogOut,
  onClose,
}: SettingsModalProps) {
  const [sensitivity, setSensitivity] = useState(save.controlSensitivity);
  const [quality, setQuality] = useState<GraphicsQuality>(save.graphicsQuality);
  const [targetFps, setTargetFps] = useState<TargetFps>(save.targetFps);
  const [musicEnabled, setMusicEnabled] = useState(save.musicEnabled);
  const [sfxEnabled, setSfxEnabled] = useState(save.sfxEnabled);
  const [hapticIntensity, setHapticIntensity] = useState<HapticIntensity>(
    save.hapticIntensity ?? DEFAULT_GAME_SETTINGS.hapticIntensity,
  );
  const [showHelp, setShowHelp] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);

  const levelProgress = computeLevelProgress(save.totalDistance);
  const diffConfig = resolveDifficultyForLevel(levelProgress.level);
  const liveTimeOfDay = resolveRealTimeTimeOfDay();

  const handleReset = () => {
    setSensitivity(DEFAULT_GAME_SETTINGS.controlSensitivity);
    setQuality(DEFAULT_GAME_SETTINGS.graphicsQuality);
    setTargetFps(DEFAULT_GAME_SETTINGS.targetFps);
    setMusicEnabled(DEFAULT_GAME_SETTINGS.musicEnabled);
    setSfxEnabled(DEFAULT_GAME_SETTINGS.sfxEnabled);
    setHapticIntensity(DEFAULT_GAME_SETTINGS.hapticIntensity);
    onResetDefaults();
  };

  const handleSaveAndApply = () => {
    onApplySettings({
      controlSensitivity: sensitivity,
      graphicsQuality: quality,
      targetFps,
      musicEnabled,
      sfxEnabled,
      hapticIntensity,
      handStyle: 'robot',
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-label="Game Settings"
      data-testid="settings-modal"
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#040814] overflow-hidden"
    >
      <LobbyPageBackdrop />

      <div className="relative z-10 w-full max-w-[490px] h-full max-h-[940px] flex flex-col px-3.5 sm:px-5 pt-[max(0.9rem,env(safe-area-inset-top))] pb-[max(2.75rem,calc(env(safe-area-inset-bottom)+1.25rem))] sm:pb-3 gap-2.5 overflow-hidden">
        {/* Top Header: Metallic SETTINGS + Close [X] */}
        <div className="flex items-center justify-between shrink-0">
          <h2 className="text-3xl sm:text-4xl font-black uppercase tracking-[0.06em] bg-gradient-to-b from-white via-slate-100 to-slate-400 bg-clip-text text-transparent drop-shadow-[0_3px_14px_rgba(56,189,248,0.35)]">
            SETTINGS
          </h2>
          <button
            type="button"
            data-testid="close-settings-btn"
            aria-label="Close Settings"
            onClick={onClose}
            className="w-10 h-10 rounded-xl bg-[#091834]/95 hover:bg-[#102956] border border-cyan-400/75 text-white flex items-center justify-center shadow-[0_0_14px_rgba(34,211,238,0.28)] cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Centered Active GENERAL Tab Pill */}
        <div className="flex justify-center shrink-0">
          <div className="px-7 py-1.5 rounded-t-xl rounded-b-md bg-gradient-to-b from-sky-500/70 via-cyan-600/65 to-blue-950/90 border border-cyan-300/90 text-white text-xs sm:text-sm font-black uppercase tracking-[0.14em] shadow-[0_0_18px_rgba(34,211,238,0.45)]">
            GENERAL
          </div>
        </div>

        {/* Main Glowing Cyan-Framed Settings Card */}
        <div
          data-testid="settings-panel-body"
          className="flex-1 min-h-0 overflow-y-auto rounded-2xl bg-[#07142b]/92 border-2 border-cyan-400/75 shadow-[0_0_26px_rgba(34,211,238,0.22),inset_0_1px_0_rgba(165,243,252,0.22)] flex flex-col divide-y divide-cyan-400/35"
        >
          {/* Section 1: CONTROLS */}
          <div className="p-3.5 sm:p-4 flex flex-col gap-3">
            <h3 className="text-base sm:text-lg font-black uppercase tracking-wider text-white">
              CONTROLS
            </h3>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="settings-sensitivity-slider"
                  className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-slate-200"
                >
                  SENSITIVITY
                </label>
                <span
                  data-testid="settings-sensitivity-value"
                  className="text-sm sm:text-base font-black text-cyan-300 tabular-nums"
                >
                  {sensitivity}%
                </span>
              </div>
              <input
                id="settings-sensitivity-slider"
                data-testid="settings-sensitivity-slider"
                type="range"
                min={10}
                max={100}
                step={5}
                value={sensitivity}
                onChange={(e) => setSensitivity(Number(e.target.value))}
                className="w-full h-2.5 rounded-full appearance-none cursor-pointer accent-cyan-400 bg-slate-800/95"
                style={{
                  background: `linear-gradient(to right, #38bdf8 0%, #22d3ee ${((sensitivity - 10) / 90) * 100}%, #1e293b ${((sensitivity - 10) / 90) * 100}%, #1e293b 100%)`,
                }}
              />
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-slate-200">
                  HAPTIC FEEDBACK
                </span>
                <span
                  data-testid="settings-haptic-value"
                  className="text-xs sm:text-sm font-black uppercase tracking-wider text-cyan-300"
                >
                  {hapticIntensity}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {HAPTIC_INTENSITY_OPTIONS.map((opt) => {
                  const active = hapticIntensity === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`settings-haptic-${opt.id}`}
                      aria-pressed={active}
                      onClick={() => {
                        setHapticIntensity(opt.id);
                        triggerPreviewHaptic(opt.id);
                      }}
                      className={`py-2 px-1 rounded-lg text-[11px] sm:text-xs font-black uppercase tracking-wider border transition-all cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-gradient-to-b from-sky-500/85 via-cyan-600/80 to-blue-900/90 border-cyan-300 text-white shadow-[0_0_14px_rgba(34,211,238,0.5)]'
                          : 'bg-[#061126] border-cyan-500/40 text-slate-300 hover:text-white hover:border-cyan-400/75'
                      }`}
                    >
                      {opt.label.toUpperCase()}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Section 2: GRAPHICS QUALITY */}
          <div className="p-3.5 sm:p-4 flex flex-col gap-3">
            <h3 className="text-base sm:text-lg font-black uppercase tracking-wider text-white">
              GRAPHICS QUALITY
            </h3>

            <div className="flex items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-slate-200 shrink-0">
                QUALITY
              </span>
              <div className="grid grid-cols-3 gap-1.5 flex-1 max-w-[260px]">
                {(['low', 'medium', 'high'] as const).map((q) => {
                  const active = quality === q;
                  return (
                    <button
                      key={q}
                      type="button"
                      data-testid={`settings-quality-${q}`}
                      onClick={() => setQuality(q)}
                      className={`py-2 px-1.5 rounded-lg text-[11px] sm:text-xs font-black uppercase tracking-wider border transition-all cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-gradient-to-b from-sky-500/85 via-cyan-600/80 to-blue-900/90 border-cyan-300 text-white shadow-[0_0_14px_rgba(34,211,238,0.5)]'
                          : 'bg-[#061126] border-cyan-500/40 text-slate-300 hover:text-white hover:border-cyan-400/75'
                      }`}
                    >
                      {q.toUpperCase()}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-slate-200 shrink-0">
                FRAME RATE
              </span>
              <div className="grid grid-cols-3 gap-1.5 flex-1 max-w-[260px]">
                {([30, 60, 90] as const).map((fps) => {
                  const active = targetFps === fps;
                  return (
                    <button
                      key={fps}
                      type="button"
                      data-testid={`settings-fps-${fps}`}
                      onClick={() => setTargetFps(fps)}
                      className={`py-2 px-1.5 rounded-lg text-[11px] sm:text-xs font-black uppercase tracking-wider border transition-all cursor-pointer whitespace-nowrap tabular-nums ${
                        active
                          ? 'bg-gradient-to-b from-sky-500/85 via-cyan-600/80 to-blue-900/90 border-cyan-300 text-white shadow-[0_0_14px_rgba(34,211,238,0.5)]'
                          : 'bg-[#061126] border-cyan-500/40 text-slate-300 hover:text-white hover:border-cyan-400/75'
                      }`}
                    >
                      {fps} FPS
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Section 3: AUDIO (Separate Music & SFX ON/OFF) */}
          <div className="p-3.5 sm:p-4 flex flex-col gap-3">
            <h3 className="text-base sm:text-lg font-black uppercase tracking-wider text-white">
              AUDIO
            </h3>

            <div className="flex items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-slate-200">
                MUSIC
              </span>
              <div className="grid grid-cols-2 gap-1.5 w-[156px]">
                {([true, false] as const).map((onVal) => {
                  const active = musicEnabled === onVal;
                  return (
                    <button
                      key={onVal ? 'on' : 'off'}
                      type="button"
                      data-testid={`settings-music-${onVal ? 'on' : 'off'}`}
                      onClick={() => setMusicEnabled(onVal)}
                      className={`py-1.5 rounded-lg text-xs font-black uppercase tracking-wider border transition-all cursor-pointer ${
                        active
                          ? 'bg-gradient-to-b from-sky-500/85 via-cyan-600/80 to-blue-900/90 border-cyan-300 text-white shadow-[0_0_14px_rgba(34,211,238,0.5)]'
                          : 'bg-[#061126] border-cyan-500/40 text-slate-300 hover:text-white hover:border-cyan-400/75'
                      }`}
                    >
                      {onVal ? 'ON' : 'OFF'}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-slate-200">
                SFX
              </span>
              <div className="grid grid-cols-2 gap-1.5 w-[156px]">
                {([true, false] as const).map((onVal) => {
                  const active = sfxEnabled === onVal;
                  return (
                    <button
                      key={onVal ? 'on' : 'off'}
                      type="button"
                      data-testid={`settings-sfx-${onVal ? 'on' : 'off'}`}
                      onClick={() => setSfxEnabled(onVal)}
                      className={`py-1.5 rounded-lg text-xs font-black uppercase tracking-wider border transition-all cursor-pointer ${
                        active
                          ? 'bg-gradient-to-b from-sky-500/85 via-cyan-600/80 to-blue-900/90 border-cyan-300 text-white shadow-[0_0_14px_rgba(34,211,238,0.5)]'
                          : 'bg-[#061126] border-cyan-500/40 text-slate-300 hover:text-white hover:border-cyan-400/75'
                      }`}
                    >
                      {onVal ? 'ON' : 'OFF'}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Section 4: ACCOUNT & HELP / HELP & SUPPORT */}
          <div className="p-3.5 sm:p-4 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm sm:text-base font-black uppercase tracking-wider text-white">
                ACCOUNT &amp; HELP
              </h3>
              <span className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-slate-300">
                HELP &amp; SUPPORT
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                data-testid="settings-logout-btn"
                onClick={() => {
                  onClose();
                  onLogOut();
                }}
                className="py-2.5 px-2 rounded-xl bg-gradient-to-b from-rose-900/80 to-red-950/95 hover:from-rose-800/85 hover:to-red-900 border-2 border-rose-500/75 text-white text-[11px] sm:text-xs font-black uppercase tracking-wider shadow-[0_0_14px_rgba(244,63,94,0.28)] cursor-pointer transition-all whitespace-nowrap"
              >
                LOG OUT
              </button>
              <button
                type="button"
                data-testid="settings-help-btn"
                onClick={() => setShowHelp((v) => !v)}
                className="py-2.5 px-2 rounded-xl bg-gradient-to-b from-slate-500/55 to-slate-700/80 hover:from-slate-400/65 hover:to-slate-600/85 border-2 border-slate-300/70 text-white text-[11px] sm:text-xs font-black uppercase tracking-wider shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] cursor-pointer transition-all whitespace-nowrap"
              >
                HELP
              </button>
              <button
                type="button"
                data-testid="settings-privacy-btn"
                onClick={() => setShowPrivacy((v) => !v)}
                className="py-2.5 px-2 rounded-xl bg-gradient-to-b from-cyan-800/70 to-blue-950/90 hover:from-cyan-700/75 hover:to-blue-900 border-2 border-cyan-400/70 text-cyan-100 text-[11px] sm:text-xs font-black uppercase tracking-wider cursor-pointer transition-all whitespace-nowrap"
              >
                PRIVACY
              </button>
            </div>

            {/* Inline Help & Auto World System Readout */}
            {showHelp && (
              <div
                data-testid="settings-help-guide"
                className="mt-1 p-3 rounded-xl bg-[#050d20] border border-cyan-400/50 text-xs text-slate-200 flex flex-col gap-1.5"
              >
                <div className="flex items-center gap-1.5 font-black uppercase text-cyan-300">
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>Runner Controls &amp; Auto Systems</span>
                </div>
                <p>Swipe left, right, up, or down to switch lanes, jump, and slide. Double-tap anywhere for Hoverboard shield.</p>
                <p className="text-slate-300 flex items-center gap-1.5 flex-wrap">
                  <Gauge className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span>
                    Auto Systems: Difficulty LVL {levelProgress.level} ({diffConfig.label}) · Sky{' '}
                    {liveTimeOfDay.toUpperCase()} (Real Time) · Dynamic Weather.
                  </span>
                </p>
              </div>
            )}

            {/* In-App Privacy Policy & Store Compliance Notice */}
            {showPrivacy && (
              <div
                data-testid="settings-privacy-panel"
                className="mt-1 p-3 rounded-xl bg-[#050d20] border border-emerald-400/50 text-xs text-slate-200 flex flex-col gap-1.5"
              >
                <div className="flex items-center gap-1.5 font-black uppercase text-emerald-300">
                  <Shield className="w-3.5 h-3.5" />
                  <span>Privacy Policy &amp; Data Safety</span>
                </div>
                <p>
                  {isCrazyGamesHosted()
                    ? 'RGM - Runner Ground Mobile stores your game progress with CrazyGames cloud storage and locally on your device. Multiplayer room codes and daily rankings sync over encrypted HTTPS.'
                    : 'RGM - Runner Ground Mobile stores game progress locally on your device. Optional Google Sign-In syncs only your runner nickname, avatar choice, and daily distance leaderboard stats over encrypted HTTPS.'}
                </p>
                <p className="text-slate-400">
                  Permissions used: Internet access (online 1v1 duels &amp; leaderboard) and Vibration
                  (rank-up tactile feedback). No location, contacts, camera, or microphone access is
                  requested.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Dual Action Bar: RESET TO DEFAULT & SAVE CHANGES / APPLY */}
        <div className="grid grid-cols-2 gap-2.5 shrink-0">
          <button
            type="button"
            data-testid="settings-reset-btn"
            onClick={handleReset}
            className="py-2.5 px-3 rounded-xl bg-gradient-to-b from-slate-500/75 via-slate-600/85 to-slate-800/95 hover:from-slate-400/80 hover:to-slate-700 border-2 border-slate-300/80 text-white font-black text-xs sm:text-sm uppercase tracking-wider leading-tight shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_6px_18px_rgba(0,0,0,0.55)] cursor-pointer transition-all active:scale-95"
          >
            RESET TO
            <br />
            <span className="text-slate-200">DEFAULT</span>
          </button>

          <button
            type="button"
            data-testid="settings-save-apply-btn"
            onClick={handleSaveAndApply}
            className="py-2.5 px-3 rounded-xl bg-gradient-to-b from-sky-400 via-cyan-600 to-blue-900 hover:from-sky-300 hover:via-cyan-500 hover:to-blue-800 border-2 border-amber-300/95 text-amber-200 font-black text-xs sm:text-sm uppercase tracking-wider leading-tight shadow-[0_0_22px_rgba(34,211,238,0.45),inset_0_1px_0_rgba(255,255,255,0.5)] cursor-pointer transition-all active:scale-95"
          >
            SAVE CHANGES
            <br />
            <span className="text-white">APPLY</span>
          </button>
        </div>

        {/* Clean Studio Footer */}
        <footer className="text-center text-[10px] font-bold tracking-[0.14em] uppercase text-slate-400/85 shrink-0">
          v1.3.0 · &copy; 2026 RGM STUDIO. ALL RIGHTS RESERVED.
        </footer>
      </div>
    </div>
  );
}
