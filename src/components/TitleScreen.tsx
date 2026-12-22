import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Award,
  Bell,
  Gift,
  Maximize2,
  MessageSquare,
  Minimize2,
  Pencil,
  Settings,
  ShoppingBag,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getAvatarFrameConfig, getAvatarItemConfig } from '../game/avatarCatalog';
import { computeLevelProgress } from '../game/squadMatch';
import type { DailyLeaderboardRow, LobbyChatMessage } from '../game/community';
import {
  canClaimDailyAdReward,
  computeRunnerAchievements,
  DIFFICULTY_MODE_OPTIONS,
  resolveEffectiveDifficulty,
  sanitizePhotoUrl,
} from '../game/economy';
import { filterVisibleChatMessages, type InviteRoomRecord } from '../game/inviteRooms';
import { SHOP_RARITY_META } from '../game/shopCatalog';
import type {
  AvatarSource,
  AvatarStyle,
  DifficultyMode,
  GameSettingsPatch,
  PersistentSaveData,
} from '../game/types';
import { AvatarFrameSvg } from './AvatarFrameArt';
import {
  CoinSvgIcon,
  PlayerAvatarSvg,
  TitleLockupSvg,
} from './GameIcons';
import { HardAchievementBadgeStrip } from './HardAchievementBadgeStrip';
import { LobbyAchievementUnlockOverlay } from './LobbyAchievementUnlockOverlay';
import { LobbyLevelUpOverlay } from './LobbyLevelUpOverlay';
import { DailyLeaderboardModal, LobbyChatPanel, type ChatChannelTab } from './LobbyCommunityDrawer';
import { FriendsListModal, NotificationsModal } from './LobbySocialModals';
import { ProfileModal, SettingsModal, type ProfileTab } from './ProfileSettingsModals';
import type { FriendEntry, LobbyNotificationItem } from '../game/friends';
import lobbyMetroBackdropImg from '../assets/images/lobby_metro_backdrop_1796398259719.jpg';

interface TitleScreenProps {
  save: PersistentSaveData;
  authUser: User | null;
  cloudSynced?: boolean;
  chatMessages: LobbyChatMessage[];
  chatError: string | null;
  sendingChat: boolean;
  inviteRoomsByCode: Record<string, InviteRoomRecord>;
  hostedRoomCode: string | null;
  inviteBusy: boolean;
  inviteFeedback: string | null;
  leaderboardEntries: DailyLeaderboardRow[];
  weeklyLeaderboardEntries?: DailyLeaderboardRow[];
  weekKey?: string;
  friends?: FriendEntry[];
  notifications?: LobbyNotificationItem[];
  onSignIn: () => void;
  onSignOut: () => void;
  onReturnToLogin?: () => void;
  onStart: () => void;
  onOpenShop: () => void;
  onOpenDailyReward: () => void;
  onToggleMute: () => void;
  onApplySettings: (patch: GameSettingsPatch) => void;
  onResetSettings: () => void;
  onChangeDifficultyMode: (mode: DifficultyMode) => void;
  onUpdateProfile: (
    playerName: string,
    avatarStyle: AvatarStyle,
    avatarSource?: AvatarSource,
  ) => void;
  onSendChatMessage: (text: string) => Promise<void> | void;
  onCreate1v1Invite: (channelTab: ChatChannelTab) => Promise<void> | void;
  onJoin1v1Room: (roomCode: string) => Promise<void> | void;
  onCancelHostedRoom: (roomCode: string) => Promise<void> | void;
  onAddFriend?: (entry: Partial<FriendEntry> & { friendName: string }) => void;
  onRemoveFriend?: (friendUid: string) => void;
  onChallengeFriend?: (friend: FriendEntry) => void;
  onDismissNotification?: (id: string) => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
}

type ActivePanel = 'profile' | 'settings' | 'leaderboard' | 'chat' | 'friends' | 'notifications' | null;

export function TitleScreen({
  save,
  authUser,
  cloudSynced = false,
  chatMessages,
  chatError,
  sendingChat,
  inviteRoomsByCode,
  hostedRoomCode,
  inviteBusy,
  inviteFeedback,
  leaderboardEntries,
  weeklyLeaderboardEntries,
  weekKey,
  friends = [],
  notifications = [],
  onSignIn,
  onSignOut,
  onReturnToLogin,
  onStart,
  onOpenShop,
  onOpenDailyReward,
  onToggleMute,
  onApplySettings,
  onResetSettings,
  onChangeDifficultyMode,
  onUpdateProfile,
  onSendChatMessage,
  onCreate1v1Invite,
  onJoin1v1Room,
  onCancelHostedRoom,
  onAddFriend,
  onRemoveFriend,
  onChallengeFriend,
  onDismissNotification,
  isFullscreen = false,
  onToggleFullscreen,
}: TitleScreenProps) {
  const activeDifficultyMode: DifficultyMode = save.difficultyMode ?? 'auto';
  const effectiveDifficulty = resolveEffectiveDifficulty(save);
  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const [profileInitialTab, setProfileInitialTab] = useState<ProfileTab>('stats');
  const [seenMsgCount, setSeenMsgCount] = useState(chatMessages.length);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [lobbyLevelUpActive, setLobbyLevelUpActive] = useState(false);

  const googlePhotoUrl = sanitizePhotoUrl(save.photoUrl || authUser?.photoURL);
  const displayAvatarPhoto = save.avatarSource === 'google' ? googlePhotoUrl : '';
  const equippedAvatar = getAvatarItemConfig(save.equippedAvatarId);
  const equippedFrame = getAvatarFrameConfig(save.equippedAvatarFrameId);
  const heroAvatarImageUrl = displayAvatarPhoto || equippedAvatar.imageUrl;

  useEffect(() => {
    setHeroImgFailed(false);
  }, [heroAvatarImageUrl]);

  const levelProgress = computeLevelProgress(save.totalDistance);
  const runnerLevel = levelProgress.level;
  const achievements = computeRunnerAchievements(save);
  const unlockedBadgesCount = achievements.filter((a) => a.unlocked).length;
  const activeVisibleChatMessages = filterVisibleChatMessages(chatMessages, inviteRoomsByCode);

  const unreadChatCount =
    activePanel === 'chat' ? 0 : Math.max(0, activeVisibleChatMessages.length - seenMsgCount);

  useEffect(() => {
    if (activePanel === 'chat') {
      setSeenMsgCount(activeVisibleChatMessages.length);
    }
  }, [activePanel, activeVisibleChatMessages.length]);

  useEffect(() => {
    if (!activePanel) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setActivePanel(null);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [activePanel]);

  const togglePanel = (panel: Exclude<ActivePanel, null>) => {
    setActivePanel((prev) => (prev === panel ? null : panel));
  };

  const hasDailyRewardAvailable =
    canClaimDailyAdReward(save) || !save.welcomeCoinClaimed || !save.welcomeBundleClaimed;

  return (
    <div
      data-testid="home-lobby-screen"
      className="fixed inset-0 z-20 flex flex-col justify-between px-2.5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(4.25rem,calc(env(safe-area-inset-bottom)+2.25rem))] sm:px-6 sm:pt-5 sm:pb-5 overflow-hidden bg-[#040814]"
    >
      {/* Atmospheric Cyber-Metro Lobby Stage Backdrop (Zero Stretched Portrait Artifacts) */}
      <div
        aria-hidden="true"
        data-testid="home-bg-layer"
        className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#040814]"
      >
        <img
          src={lobbyMetroBackdropImg}
          alt=""
          className="w-full h-full object-cover object-center opacity-65 scale-[1.02] select-none pointer-events-none"
        />
        {/* Studio Spotlight & Equipped-Avatar Accent Atmosphere */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `radial-gradient(ellipse 68% 58% at 50% 45%, ${equippedAvatar.accentHex}34 0%, rgba(10,18,38,0.68) 48%, rgba(4,8,18,0.92) 86%, rgba(2,5,12,0.98) 100%)`,
          }}
        />
        {/* Crisp Top & Bottom Readability Scrims */}
        <div
          className="absolute inset-x-0 top-0 h-[24%] pointer-events-none"
          style={{
            background:
              'linear-gradient(to bottom, rgba(3,7,16,0.88) 0%, rgba(3,7,16,0.38) 60%, transparent 100%)',
          }}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-[36%] pointer-events-none"
          style={{
            background:
              'linear-gradient(to top, rgba(3,7,16,0.95) 0%, rgba(3,7,16,0.62) 55%, transparent 100%)',
          }}
        />
      </div>

      {/* Top Bar */}
      <div className="relative z-10 flex flex-col items-center w-full">
        <div className="w-full flex flex-wrap sm:flex-nowrap items-start justify-between gap-2">
          {/* Top-Left: Crisp Unclipped Player Profile Card */}
          <button
            type="button"
            data-testid="player-profile-btn"
            aria-label={`Open Player Profile (${save.playerName})`}
            onClick={(e) => {
              e.currentTarget.blur();
              togglePanel('profile');
            }}
            className="pointer-events-auto w-full sm:w-auto sm:min-w-[300px] sm:max-w-[390px] flex flex-col gap-1.5 px-2.5 py-2 sm:px-3.5 sm:py-2.5 rounded-xl bg-slate-950/65 hover:bg-slate-900/75 border border-white/30 hover:border-cyan-300/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_10px_28px_rgba(0,0,0,0.55)] transition-colors text-left cursor-pointer group order-1"
          >
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <div className="relative shrink-0 p-0.5 overflow-visible">
                <PlayerAvatarSvg
                  className="w-12 h-12 sm:w-14 sm:h-14 shrink-0"
                  avatarStyle={save.avatarStyle}
                  avatarId={save.equippedAvatarId}
                  frameId={save.equippedAvatarFrameId}
                  photoUrl={displayAvatarPhoto}
                />
                <span
                  data-testid="player-level-badge"
                  className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 z-20 px-1.5 py-[1px] rounded-md bg-gradient-to-r from-cyan-500 to-blue-600 border border-white/80 text-[9px] font-black leading-tight tracking-wider text-white shadow-[0_2px_10px_rgba(0,0,0,0.92)] whitespace-nowrap tabular-nums"
                >
                  LVL {runnerLevel}
                </span>
              </div>

              <div className="flex flex-col justify-center gap-1 min-w-0 flex-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    data-testid="player-nickname"
                    className="text-sm sm:text-[15px] font-black tracking-wide uppercase text-white [text-shadow:0_1px_4px_rgba(0,0,0,0.9)] truncate min-w-0"
                  >
                    {save.playerName}
                  </span>
                  {cloudSynced && (
                    <span
                      data-testid="lobby-cloud-sync-badge"
                      title="Progress synced to Cloud"
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-[8px] font-black uppercase tracking-wider text-emerald-300 shrink-0 whitespace-nowrap"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      CLOUD
                    </span>
                  )}
                  <Pencil className="w-3 h-3 text-white/75 opacity-80 group-hover:opacity-100 shrink-0" />
                </div>

                <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold tracking-wide text-slate-200 tabular-nums">
                  <span className="whitespace-nowrap">
                    BEST{' '}
                    <span data-testid="high-score" className="text-amber-300">
                      {save.highScore.toLocaleString()}
                    </span>
                  </span>
                  <span className="text-[10px] font-bold text-cyan-200/95 whitespace-nowrap">
                    {levelProgress.isMaxLevel
                      ? 'MAX LVL'
                      : `${levelProgress.totalDistanceKm.toLocaleString()}/${levelProgress.nextLevelTargetKm.toLocaleString()} km`}
                  </span>
                </div>

                <div className="w-full h-1.5 rounded-full bg-slate-900/90 border border-white/20 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-sky-300 to-amber-300 transition-all duration-300"
                    style={{ width: `${Math.max(4, levelProgress.progressRatio * 100)}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="pt-1 border-t border-white/15 flex items-center justify-between gap-2 min-w-0">
              <HardAchievementBadgeStrip
                metrics={{
                  level: runnerLevel,
                  bestDistance: save.bestDistance,
                  totalDistance: save.totalDistance,
                  matchesWon: save.matchesWon,
                }}
                size="xs"
                className="flex-wrap gap-1 min-w-0"
              />
              <span className="text-[9px] font-bold uppercase tracking-wider text-white/60 shrink-0 whitespace-nowrap group-hover:text-cyan-200 transition-colors">
                Profile ›
              </span>
            </div>
          </button>

          {/* Top-Right: Daily Reward (+200), Coin Wallet, Settings Gear & Audio Mute */}
          <div className="pointer-events-auto flex items-center gap-1 sm:gap-2 shrink-0 ml-auto order-2">
            <button
              type="button"
              data-testid="daily-reward-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenDailyReward();
              }}
              aria-label="Open Daily Reward (+200 Coins)"
              className="relative flex items-center gap-1 sm:gap-1.5 px-2 py-1.5 sm:px-3 sm:py-2 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/70 hover:border-amber-200 text-amber-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_8px_24px_rgba(0,0,0,0.52)] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Gift className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300 shrink-0" />
              <span className="text-[10px] sm:text-xs font-black uppercase tracking-wide text-white [text-shadow:0_1px_4px_rgba(0,0,0,0.9)]">
                DAILY
              </span>
              {hasDailyRewardAvailable && (
                <span
                  aria-hidden="true"
                  className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-300 border border-slate-950 shadow-[0_0_8px_rgba(250,204,21,0.9)]"
                />
              )}
            </button>
            <button
              type="button"
              data-testid="notifications-toggle-btn"
              aria-label={`Notifications (${notifications.length})`}
              aria-pressed={activePanel === 'notifications'}
              onClick={(e) => {
                e.currentTarget.blur();
                togglePanel('notifications');
              }}
              className={`relative flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-xl border shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_8px_24px_rgba(0,0,0,0.52)] transition-colors cursor-pointer shrink-0 ${
                activePanel === 'notifications'
                  ? 'bg-cyan-400/30 border-cyan-200 text-white'
                  : 'bg-white/15 hover:bg-white/25 border-white/40 hover:border-white/75 text-white'
              }`}
            >
              <Bell className="w-4 h-4 sm:w-5 sm:h-5 text-amber-200 drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]" />
              {notifications.length > 0 && (
                <span
                  data-testid="notifications-count-badge"
                  className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 border border-slate-950 text-[9px] font-black text-white flex items-center justify-center tabular-nums"
                >
                  {notifications.length > 9 ? '9+' : notifications.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenShop();
              }}
              aria-label="Open Coin Shop"
              className="flex items-center gap-1 sm:gap-2 px-2 py-1.5 sm:px-3.5 sm:py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/40 hover:border-white/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_8px_24px_rgba(0,0,0,0.52)] transition-colors cursor-pointer"
            >
              <CoinSvgIcon className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
              <span
                className="text-xs sm:text-base font-black text-white [text-shadow:0_1px_4px_rgba(0,0,0,0.9)] tabular-nums"
                data-testid="wallet-coins"
              >
                {save.coins.toLocaleString()}
              </span>
            </button>

            <button
              type="button"
              data-testid="lobby-settings-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                togglePanel('settings');
              }}
              aria-label="Open Settings"
              className={`flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-xl border shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_8px_24px_rgba(0,0,0,0.52)] transition-colors cursor-pointer ${
                activePanel === 'settings'
                  ? 'bg-white/30 border-white text-white'
                  : 'bg-white/15 hover:bg-white/25 border-white/40 hover:border-white/75 text-white'
              }`}
            >
              <Settings className="w-4 h-4 sm:w-5 sm:h-5 text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]" />
            </button>

            {onToggleFullscreen && (
              <button
                type="button"
                data-testid="lobby-fullscreen-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleFullscreen();
                }}
                aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
                title={isFullscreen ? 'Exit Fullscreen (F)' : 'Enter Fullscreen (F)'}
                className="flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-white/15 hover:bg-white/25 border border-white/40 hover:border-white/75 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_8px_24px_rgba(0,0,0,0.52)] transition-colors cursor-pointer"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-200 drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]" />
                ) : (
                  <Maximize2 className="w-4 h-4 sm:w-5 sm:h-5 text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              aria-label={save.muted ? 'Unmute Audio' : 'Mute Audio'}
              className="flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-white/15 hover:bg-white/25 border border-white/40 hover:border-white/75 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_8px_24px_rgba(0,0,0,0.52)] transition-colors cursor-pointer"
            >
              {save.muted ? (
                <VolumeX className="w-4 h-4 sm:w-5 sm:h-5 text-rose-300 drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]" />
              ) : (
                <Volume2 className="w-4 h-4 sm:w-5 sm:h-5 text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]" />
              )}
            </button>
          </div>
        </div>

      </div>

      {/* Center Studio-Lit Ultra-HD Character / Verified Google Profile Showcase Pedestal */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center py-2 pointer-events-none">
        {!heroImgFailed ? (
          <div className="relative flex flex-col items-center">
            {/* Soft Studio Rim Backlight Behind Framed Avatar */}
            <div
              aria-hidden="true"
              className="absolute -inset-6 rounded-full opacity-70 blur-2xl pointer-events-none"
              style={{
                background: `radial-gradient(circle, ${equippedAvatar.accentHex}66 0%, ${equippedFrame.glowRgba} 45%, transparent 72%)`,
              }}
            />

            {/* Crisp Native-Resolution HD Square Portrait Inside Equipped Avatar Frame */}
            <div
              data-testid="lobby-avatar-showcase"
              className="relative w-[220px] h-[220px] sm:w-[276px] sm:h-[276px] rounded-2xl bg-[#071122] p-[6px] shadow-[0_24px_60px_rgba(0,0,0,0.85)]"
              style={{
                boxShadow: `0 22px 54px rgba(0,0,0,0.86), 0 0 38px ${equippedFrame.glowRgba}, 0 0 1px ${equippedAvatar.accentHex}`,
              }}
            >
              <div className="relative w-full h-full rounded-[13px] overflow-hidden bg-[#060c1a] border border-white/20">
                <img
                  key={`hero-${save.equippedAvatarId}-${heroAvatarImageUrl}`}
                  data-testid="lobby-avatar-hero-img"
                  src={heroAvatarImageUrl}
                  alt={displayAvatarPhoto ? `${save.playerName} Profile Photo` : equippedAvatar.name}
                  referrerPolicy="no-referrer"
                  decoding="async"
                  loading="eager"
                  onError={(e) => {
                    if (displayAvatarPhoto && e.currentTarget.src !== equippedAvatar.imageUrl) {
                      e.currentTarget.src = equippedAvatar.imageUrl;
                    } else {
                      setHeroImgFailed(true);
                    }
                  }}
                  className={`w-full h-full object-cover select-none pointer-events-none ${
                    displayAvatarPhoto
                      ? 'object-center contrast-[1.07] saturate-[1.08] brightness-[1.03]'
                      : 'object-top contrast-[1.04] saturate-[1.06]'
                  }`}
                />
                {/* Clean Studio Edge Lighting & Subtle Depth Vignette */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: displayAvatarPhoto
                      ? 'radial-gradient(circle at 50% 42%, transparent 56%, rgba(4,8,18,0.34) 100%), linear-gradient(155deg, rgba(255,255,255,0.16) 0%, transparent 28%, transparent 78%, rgba(4,8,18,0.36) 100%)'
                      : 'linear-gradient(155deg, rgba(255,255,255,0.14) 0%, transparent 32%, transparent 76%, rgba(4,8,18,0.42) 100%)',
                  }}
                />
              </div>

              <AvatarFrameSvg
                frame={equippedFrame}
                className="absolute inset-0 w-full h-full z-10 pointer-events-none"
              />
            </div>

            {/* Crisp Metallic Studio Floor Pedestal Reflection Line */}
            <div
              aria-hidden="true"
              className="mt-2.5 h-[2px] w-44 sm:w-56 rounded-full"
              style={{
                background: `linear-gradient(90deg, transparent 0%, ${equippedAvatar.accentHex}cc 50%, transparent 100%)`,
              }}
            />
          </div>
        ) : (
          <div className="flex items-center justify-center">
            <TitleLockupSvg />
          </div>
        )}

        <div className="mt-2.5 flex flex-col items-center text-center px-4 select-none">
          <span
            data-testid="lobby-equipped-avatar-name"
            className="text-lg sm:text-2xl font-black uppercase tracking-[0.14em] text-white [text-shadow:0_2px_14px_rgba(0,0,0,0.95)]"
          >
            {displayAvatarPhoto ? save.playerName : equippedAvatar.name}
          </span>
          <span className="mt-0.5 text-[10px] sm:text-xs font-bold uppercase tracking-[0.2em] text-cyan-200/90 [text-shadow:0_1px_8px_rgba(0,0,0,0.95)]">
            {displayAvatarPhoto ? 'VERIFIED PROFILE' : SHOP_RARITY_META[equippedAvatar.rarity].label}{' '}
            · {equippedFrame.name}
          </span>
        </div>
      </div>

      {/* Professional Frosted Action Dock Layered Cleanly Above the Live Video Background */}
      <div className="relative z-10 w-full max-w-5xl mx-auto flex flex-col items-center gap-2 sm:grid sm:grid-cols-[1fr_auto_1fr] sm:items-end sm:gap-5">
        {/* Center Column: Difficulty Mode Selector + Hero START 1V1 MATCH / PLAY Button */}
        <div className="order-1 sm:order-2 pointer-events-auto w-full max-w-[340px] sm:w-auto sm:max-w-none flex flex-col items-center gap-2">
          <div
            data-testid="lobby-difficulty-selector"
            className="flex flex-col items-center gap-1 w-full"
          >
            <div className="flex items-center justify-center gap-1 p-1 rounded-xl bg-slate-950/80 border border-white/20 shadow-[0_6px_18px_rgba(0,0,0,0.65)]">
              {DIFFICULTY_MODE_OPTIONS.map((opt) => {
                const selected = activeDifficultyMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`difficulty-btn-${opt.id}`}
                    aria-pressed={selected}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onChangeDifficultyMode(opt.id);
                    }}
                    className={`px-2 py-1 sm:px-2.5 sm:py-1 rounded-lg text-[9px] sm:text-[10px] font-black uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer ${
                      selected
                        ? 'text-slate-950 shadow-[0_0_12px_rgba(255,255,255,0.28)]'
                        : 'text-slate-200/85 hover:text-white hover:bg-white/10'
                    }`}
                    style={
                      selected
                        ? { backgroundColor: opt.cssAccent }
                        : undefined
                    }
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <span
              data-testid="lobby-difficulty-caption"
              className="text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.16em] text-slate-200/90 [text-shadow:0_1px_6px_rgba(0,0,0,0.95)] whitespace-nowrap"
            >
              {activeDifficultyMode === 'auto'
                ? `AUTO · ${effectiveDifficulty.label.toUpperCase()} (${effectiveDifficulty.tagline})`
                : `${effectiveDifficulty.label.toUpperCase()} · ${effectiveDifficulty.tagline}`}
            </span>
          </div>

          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart();
            }}
            className="w-full max-w-[270px] sm:w-auto sm:min-w-[244px] sm:max-w-none px-6 py-3 sm:px-10 sm:py-4 rounded-2xl bg-gradient-to-b from-[#ffe566] via-[#facc15] to-[#eab308] hover:from-[#fef08a] hover:via-[#fde047] hover:to-[#f59e0b] active:scale-[0.98] border-2 border-[#fef9c3] shadow-[inset_0_2px_0_rgba(255,255,255,0.85),inset_0_-3px_0_rgba(161,98,7,0.55),0_0_28px_rgba(250,204,21,0.55),0_10px_28px_rgba(0,0,0,0.68)] flex flex-col items-center justify-center leading-none transition-all cursor-pointer"
          >
            <span className="text-[10px] sm:text-xs font-black tracking-[0.18em] uppercase text-amber-950/90 whitespace-nowrap">
              START 1V1 MATCH
            </span>
            <span className="mt-1 text-xl sm:text-2xl font-black tracking-[0.16em] uppercase text-slate-950 drop-shadow-[0_1px_0_rgba(255,255,255,0.55)]">
              PLAY
            </span>
          </button>
        </div>

        {/* Bottom-Left (Desktop) / Bottom Row (Portrait): INVENTORY / SHOP */}
        <div className="order-3 sm:order-1 pointer-events-auto w-full sm:w-auto sm:min-w-[196px] sm:justify-self-start grid grid-cols-2 gap-2 sm:flex sm:flex-col">
          <button
            type="button"
            data-testid="badges-achievements-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              setProfileInitialTab('achievements');
              setActivePanel('profile');
            }}
            className="px-3 py-2.5 sm:px-4 rounded-xl bg-white/15 hover:bg-white/25 border border-amber-300/60 hover:border-amber-200 text-white font-black uppercase tracking-wide text-xs [text-shadow:0_1px_4px_rgba(0,0,0,0.9)] shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_8px_22px_rgba(0,0,0,0.55)] flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
          >
            <Award className="w-3.5 h-3.5 text-amber-300 drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)] shrink-0" />
            <span>BADGES</span>
            <span className="px-1.5 py-0.5 rounded text-[9px] font-black [text-shadow:none] bg-amber-400/25 text-amber-200 border border-amber-300/45 tabular-nums shrink-0">
              {unlockedBadgesCount}/{achievements.length}
            </span>
          </button>

          <button
            type="button"
            data-testid="inventory-shop-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              setActivePanel(null);
              onOpenShop();
            }}
            className="px-3 py-2.5 sm:px-4 rounded-xl bg-white/15 hover:bg-white/25 border border-white/40 hover:border-white/75 text-white font-black uppercase tracking-wide text-xs [text-shadow:0_1px_4px_rgba(0,0,0,0.9)] shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_8px_22px_rgba(0,0,0,0.55)] flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)] shrink-0" />
            <span>SHOP</span>
          </button>
        </div>

        {/* Bottom-Right (Desktop) / 3-Col Row (Portrait): FRIENDS, CHAT & LEADERBOARD */}
        <div className="order-2 sm:order-3 pointer-events-auto w-full grid grid-cols-3 gap-1.5 sm:flex sm:flex-col sm:w-auto sm:min-w-[196px] sm:justify-self-end">
          <button
            type="button"
            data-testid="friends-toggle-btn"
            aria-pressed={activePanel === 'friends'}
            onClick={(e) => {
              e.currentTarget.blur();
              togglePanel('friends');
            }}
            className={`px-2 sm:px-4 py-2.5 rounded-xl border font-black uppercase tracking-wide text-[11px] sm:text-xs [text-shadow:0_1px_4px_rgba(0,0,0,0.9)] shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_8px_22px_rgba(0,0,0,0.55)] flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
              activePanel === 'friends'
                ? 'bg-cyan-400/30 border-cyan-200 text-white'
                : 'bg-white/15 hover:bg-white/25 border-white/40 hover:border-white/75 text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5 text-cyan-200 drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)] shrink-0" />
            <span>FRIENDS</span>
            {friends.length > 0 && (
              <span className="px-1 py-0.5 rounded text-[9px] font-black [text-shadow:none] bg-cyan-400/25 text-cyan-100 border border-cyan-300/40 tabular-nums shrink-0">
                {friends.length}
              </span>
            )}
          </button>

          <button
            type="button"
            data-testid="chat-toggle-btn"
            aria-pressed={activePanel === 'chat'}
            onClick={(e) => {
              e.currentTarget.blur();
              togglePanel('chat');
            }}
            className={`relative px-2 sm:px-4 py-2.5 rounded-xl border font-black uppercase tracking-wider text-[11px] sm:text-xs [text-shadow:0_1px_4px_rgba(0,0,0,0.9)] shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_8px_22px_rgba(0,0,0,0.55)] flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
              activePanel === 'chat'
                ? 'bg-white/30 border-white text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_0_20px_rgba(255,255,255,0.28)]'
                : 'bg-white/15 hover:bg-white/25 border-white/40 hover:border-white/75 text-white'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5 text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)] shrink-0" />
            <span>CHAT</span>
            <span
              className={`px-1.5 py-0.5 rounded text-[9px] font-black [text-shadow:none] shrink-0 ${
                activePanel === 'chat'
                  ? 'bg-white text-slate-950'
                  : 'bg-white/20 text-white border border-white/30'
              }`}
            >
              {activePanel === 'chat' ? 'ON' : unreadChatCount > 0 ? unreadChatCount : 'OFF'}
            </span>
          </button>

          <button
            type="button"
            data-testid="leaderboard-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              togglePanel('leaderboard');
            }}
            className={`px-2 sm:px-4 py-2.5 rounded-xl border font-black uppercase tracking-wider text-[11px] sm:text-xs [text-shadow:0_1px_4px_rgba(0,0,0,0.9)] shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_8px_22px_rgba(0,0,0,0.55)] flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
              activePanel === 'leaderboard'
                ? 'bg-white/30 border-white text-white'
                : 'bg-white/15 hover:bg-white/25 border-white/40 hover:border-white/75 text-white'
            }`}
          >
            <Trophy className="w-3.5 h-3.5 text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)] shrink-0" />
            <span className="truncate">RANKS</span>
          </button>
        </div>
      </div>

      {/* Full-Screen Profile Modal */}
      {activePanel === 'profile' && (
        <ProfileModal
          save={save}
          authUser={authUser}
          initialTab={profileInitialTab}
          onUpdateProfile={onUpdateProfile}
          onOpenSettings={() => setActivePanel('settings')}
          onSignIn={onSignIn}
          onSignOut={onSignOut}
          onReturnToLogin={onReturnToLogin}
          onClose={() => {
            setProfileInitialTab('stats');
            setActivePanel(null);
          }}
        />
      )}

      {/* Full-Screen Settings Modal */}
      {activePanel === 'settings' && (
        <SettingsModal
          save={save}
          onApplySettings={onApplySettings}
          onResetDefaults={onResetSettings}
          onLogOut={() => {
            if (onReturnToLogin) onReturnToLogin();
            else onSignOut();
          }}
          onClose={() => setActivePanel(null)}
        />
      )}

      {/* Full-Screen Chat Communications Modal */}
      {activePanel === 'chat' && (
        <LobbyChatPanel
          messages={chatMessages}
          save={save}
          authUser={authUser}
          chatError={chatError}
          sending={sendingChat}
          muted={save.muted}
          inviteRoomsByCode={inviteRoomsByCode}
          leaderboardEntries={leaderboardEntries}
          friends={friends}
          hostedRoomCode={hostedRoomCode}
          inviteBusy={inviteBusy}
          inviteFeedback={inviteFeedback}
          onToggleMute={onToggleMute}
          onSendMessage={onSendChatMessage}
          onCreate1v1Invite={onCreate1v1Invite}
          onJoin1v1Room={onJoin1v1Room}
          onCancelHostedRoom={onCancelHostedRoom}
          onAddFriend={onAddFriend}
          onSignIn={onSignIn}
          onClose={() => setActivePanel(null)}
        />
      )}

      {/* Full-Screen Leaderboard Modal */}
      {activePanel === 'leaderboard' && (
        <DailyLeaderboardModal
          entries={leaderboardEntries}
          weeklyEntries={weeklyLeaderboardEntries}
          save={save}
          todayDateKey={save.todayDateKey}
          weekKey={weekKey}
          authUser={authUser}
          onSignIn={onSignIn}
          onClose={() => setActivePanel(null)}
        />
      )}

      {/* Notifications Drawer (Invites + Daily Rewards + Friend Alerts) */}
      {activePanel === 'notifications' && (
        <NotificationsModal
          notifications={notifications}
          onAcceptInvite={(roomCode) => void onJoin1v1Room(roomCode)}
          onOpenDailyReward={onOpenDailyReward}
          onOpenFriends={() => setActivePanel('friends')}
          onDismissNotification={(id) => onDismissNotification?.(id)}
          onClose={() => setActivePanel(null)}
        />
      )}

      {/* Friends List Modal (Live Avatar/Frame + Add Friend + 1v1 Challenge Invite) */}
      {activePanel === 'friends' && (
        <FriendsListModal
          save={save}
          friends={friends}
          leaderboardEntries={leaderboardEntries}
          chatMessages={chatMessages}
          selfUid={authUser?.uid ?? 'local_guest'}
          inviteBusy={inviteBusy}
          onAddFriend={(entry) => onAddFriend?.(entry)}
          onRemoveFriend={(uid) => onRemoveFriend?.(uid)}
          onChallengeFriend={(friend) => {
            onChallengeFriend?.(friend);
            setActivePanel('chat');
          }}
          onClose={() => setActivePanel(null)}
        />
      )}
      {/* Full-Screen Career Level-Up Celebration Takeover */}
      <LobbyLevelUpOverlay
        runnerLevel={runnerLevel}
        totalDistanceKm={levelProgress.totalDistanceKm}
        hapticsEnabled={!save.muted && save.sfxEnabled && save.hapticIntensity !== 'off'}
        hapticIntensity={save.hapticIntensity}
        onActiveChange={setLobbyLevelUpActive}
      />
      {/* Full-Screen Lobby Achievement Unlock Celebration Effect + Action SFX */}
      <LobbyAchievementUnlockOverlay
        achievements={achievements}
        paused={lobbyLevelUpActive}
        onInspectAchievements={() => {
          setProfileInitialTab('achievements');
          setActivePanel('profile');
        }}
      />
    </div>
  );
}
