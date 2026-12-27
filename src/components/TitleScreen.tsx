import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Award,
  Bell,
  CalendarCheck,
  Check,
  ChevronRight,
  Copy,
  Crown,
  Diamond,
  Gift,
  Globe,
  KeyRound,
  Link2,
  Maximize2,
  Megaphone,
  MessageSquare,
  Minimize2,
  Pencil,
  Play,
  Plus,
  Settings,
  ShoppingCart,
  Sparkles,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getAvatarItemConfig } from '../game/avatarCatalog';
import { computeLevelProgress } from '../game/squadMatch';
import { createCrazyGamesInviteLink } from '../game/crazyGamesService';
import type { CrazyGamesUser } from '../game/crazyAuth';
import type { DailyLeaderboardRow, LobbyChatMessage } from '../game/community';
import {
  canClaimDailyAdReward,
  computeDailyMissions,
  computeRunnerAchievements,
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
import { PlayerRankTag } from './PlayerRankTag';
import { CoinSvgIcon, PlayerAvatarSvg } from './GameIcons';
import { LobbyAchievementUnlockOverlay } from './LobbyAchievementUnlockOverlay';
import { LobbyLevelUpOverlay } from './LobbyLevelUpOverlay';
import { DailyLeaderboardModal, LobbyChatPanel, type ChatChannelTab } from './LobbyCommunityDrawer';
import { FriendsListModal, NotificationsModal } from './LobbySocialModals';
import { ProfileModal, SettingsModal, type ProfileTab } from './ProfileSettingsModals';
import type {
  FriendEntry,
  FriendPresenceRecord,
  GameInviteRecord,
  LobbyNotificationItem,
} from '../game/friends';

interface TitleScreenProps {
  save: PersistentSaveData;
  authUser: User | null;
  cgUser?: CrazyGamesUser | null;
  isCrazyGames?: boolean;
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
  presenceByUid?: Record<string, FriendPresenceRecord>;
  outgoingInvite?: GameInviteRecord | null;
  notifications?: LobbyNotificationItem[];
  onSignIn: () => void;
  onSignInCrazyGames?: () => void;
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
  onSendDirectInvite?: (friend: FriendEntry, message: string) => Promise<void> | void;
  onCancelDirectInvite?: (inviteId: string) => void;
  onChallengeFriend?: (friend: FriendEntry) => void;
  onDismissNotification?: (id: string) => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onCreateRoomFromLobby?: () => void;
  onJoinRoomFromLobby?: (roomCode: string) => void;
  onOpenMissions?: () => void;
  onEquipLevelReward?: (kind: 'avatar' | 'frame', id: string) => void;
  /** Optional external rigged Blender/Unreal GLB hero model URL. */
  heroGlbUrl?: string;
}

type ActivePanel = 'profile' | 'settings' | 'leaderboard' | 'chat' | 'friends' | 'notifications' | null;

export function TitleScreen({
  save,
  authUser,
  cgUser = null,
  isCrazyGames = false,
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
  presenceByUid = {},
  outgoingInvite = null,
  notifications = [],
  onSignIn,
  onSignInCrazyGames,
  onSignOut,
  onReturnToLogin,
  onStart,
  onOpenShop,
  onOpenDailyReward,
  onToggleMute,
  onApplySettings,
  onResetSettings,
  onChangeDifficultyMode: _onChangeDifficultyMode,
  onUpdateProfile,
  onSendChatMessage,
  onCreate1v1Invite,
  onJoin1v1Room,
  onCancelHostedRoom,
  onAddFriend,
  onRemoveFriend,
  onSendDirectInvite,
  onCancelDirectInvite,
  onChallengeFriend,
  onDismissNotification,
  isFullscreen = false,
  onToggleFullscreen,
  onCreateRoomFromLobby,
  onJoinRoomFromLobby,
  onOpenMissions,
  onEquipLevelReward,
  heroGlbUrl,
}: TitleScreenProps) {
  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const [profileInitialTab, setProfileInitialTab] = useState<ProfileTab>('stats');
  const [seenMsgCount, setSeenMsgCount] = useState(chatMessages.length);
  const [lobbyLevelUpActive, setLobbyLevelUpActive] = useState(false);
  const [showJoinRoomInput, setShowJoinRoomInput] = useState(false);
  const [lobbyRoomCodeInput, setLobbyRoomCodeInput] = useState('');
  const [copiedLobbyCode, setCopiedLobbyCode] = useState(false);
  const [copiedLobbyLink, setCopiedLobbyLink] = useState(false);
  const [chatCaptionIdx, setChatCaptionIdx] = useState(0);
  const [missionTickerIdx, setMissionTickerIdx] = useState(0);

  const lobbyDailyMissions = useMemo(() => computeDailyMissions(save), [save]);
  const achievements = useMemo(() => computeRunnerAchievements(save), [save]);
  const unlockedBadgesCount = useMemo(
    () => achievements.filter((a) => a.unlocked).length,
    [achievements],
  );
  const lobbyClaimableTotal = useMemo(() => {
    const dailyReady = lobbyDailyMissions.filter((m) => m.completed && !m.claimed).length;
    const achReady = achievements.filter((a) => a.unlocked && !a.claimed).length;
    return dailyReady + achReady;
  }, [lobbyDailyMissions, achievements]);

  useEffect(() => {
    if (lobbyDailyMissions.length <= 1) return;
    const timer = window.setInterval(() => {
      setMissionTickerIdx((prev) => (prev + 1) % lobbyDailyMissions.length);
    }, 3600);
    return () => window.clearInterval(timer);
  }, [lobbyDailyMissions.length]);

  const activeTickerMission =
    lobbyDailyMissions[missionTickerIdx % Math.max(1, lobbyDailyMissions.length)] ?? null;

  const googlePhotoUrl = sanitizePhotoUrl(save.photoUrl || authUser?.photoURL);
  const displayAvatarPhoto = cgUser?.profilePictureUrl
    ? cgUser.profilePictureUrl
    : save.avatarSource === 'google'
      ? googlePhotoUrl
      : '';
  const displayProfileName = cgUser?.username || save.playerName;
  const equippedAvatar = getAvatarItemConfig(save.equippedAvatarId);
  const levelProgress = computeLevelProgress(save.totalDistance);
  const runnerLevel = levelProgress.level;
  const activeVisibleChatMessages = filterVisibleChatMessages(chatMessages, inviteRoomsByCode);
  const unreadChatCount =
    activePanel === 'chat' ? 0 : Math.max(0, activeVisibleChatMessages.length - seenMsgCount);
  const latestChatText =
    activeVisibleChatMessages[activeVisibleChatMessages.length - 1]?.text || 'Welcome to RGM!';
  const recentWorldMessages = activeVisibleChatMessages
    .filter((m) => m.messageType !== 'invite' && m.text.trim().length > 0)
    .slice(-6);
  const activeCaptionMsg =
    recentWorldMessages.length > 0
      ? recentWorldMessages[recentWorldMessages.length - 1 - (chatCaptionIdx % recentWorldMessages.length)]
      : null;

  useEffect(() => {
    if (recentWorldMessages.length <= 1) return;
    const t = window.setInterval(() => {
      setChatCaptionIdx((n) => (n + 1) % recentWorldMessages.length);
    }, 4500);
    return () => window.clearInterval(t);
  }, [recentWorldMessages.length]);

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

  const xpPercent = Math.max(4, Math.round(levelProgress.progressRatio * 100));
  const expText = levelProgress.isMaxLevel
    ? 'MAX LEVEL'
    : `EXP: ${Math.round(levelProgress.progressRatio * 100)} / 100`;

  const leftNavBtnClass =
    'group relative w-full flex items-center gap-2.5 px-3 py-2 rounded-xl border transition-all duration-150 cursor-pointer active:scale-[0.98] hover:translate-x-[2px] shadow-[inset_0_1px_0_rgba(255,255,255,0.26),inset_0_-1px_0_rgba(0,0,0,0.45),0_10px_26px_rgba(0,0,0,0.62)] overflow-hidden';

  return (
    <div
      data-testid="home-lobby-screen"
      className="fixed inset-0 z-20 flex flex-col justify-between overflow-hidden bg-[#050c1d] select-none"
    >
      {/* Classic Full-Screen Uploaded Hero City Background Image */}
      <img
        src="/assets/aistudio/Urban_Runner__City_of_Champions_d534052a.png"
        alt="RGM Runner Ground Mobile Lobby Background"
        draggable={false}
        className="fixed inset-0 z-0 w-full h-full object-cover object-[50%_22%] sm:object-center select-none pointer-events-none"
      />

      {/* Subtle Edge Readability Vignettes (Center stays 100% open & vivid for the Hero!) */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-[1] pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 58% 68% at 50% 46%, transparent 45%, rgba(4,12,26,0.38) 100%), linear-gradient(to bottom, rgba(3,9,22,0.52) 0%, transparent 18%, transparent 78%, rgba(3,8,18,0.68) 100%)',
        }}
      />

      {/* ======================== TOP BAR ======================== */}
      <header className="relative z-10 w-full flex items-center justify-between gap-2 px-3 pt-[max(0.6rem,env(safe-area-inset-top))] sm:px-5 sm:pt-3.5 pointer-events-none">
        {/* Top-Left: Glassmorphic Player Profile Card */}
        <button
          type="button"
          data-testid="player-profile-btn"
          aria-label={`Open Player Profile (${save.playerName})`}
          onClick={(e) => {
            e.currentTarget.blur();
            setProfileInitialTab('stats');
            togglePanel('profile');
          }}
          className="pointer-events-auto flex items-center gap-2 sm:gap-3 px-2 py-1.5 sm:px-3.5 sm:py-2 rounded-2xl bg-[#050d20]/88 hover:bg-[#091836]/92 border border-cyan-400/55 hover:border-cyan-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_0_24px_rgba(0,229,255,0.18),0_12px_28px_rgba(0,0,0,0.68)] transition-all cursor-pointer max-w-[54%] sm:max-w-[404px] min-w-0 text-left group"
        >
          <div className="relative shrink-0">
            <PlayerAvatarSvg
              className="w-9 h-9 sm:w-12 sm:h-12 shrink-0"
              avatarStyle={save.avatarStyle}
              avatarId={save.equippedAvatarId}
              frameId={save.equippedAvatarFrameId}
              photoUrl={displayAvatarPhoto}
            />
          </div>

          <div className="flex flex-col min-w-0 flex-1 gap-0.5">
            <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
              <span
                data-testid="player-nickname"
                className="font-display text-[11px] sm:text-sm font-black uppercase tracking-wider text-white truncate"
              >
                {displayProfileName}
              </span>
              <span
                data-testid="player-level-badge"
                className="font-display px-1.5 py-[1px] rounded-md bg-gradient-to-r from-cyan-400 to-blue-600 border border-sky-100/80 text-[8px] sm:text-[9.5px] font-black tracking-wider text-white whitespace-nowrap tabular-nums shrink-0 shadow-[0_2px_8px_rgba(14,165,233,0.45)]"
              >
                LVL.{runnerLevel}
              </span>
              <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0 hidden sm:inline" />
              <span className="hidden sm:inline-flex shrink-0">
                <PlayerRankTag level={runnerLevel} />
              </span>
              {cgUser && (
                <span className="hidden sm:inline px-1 py-0.5 rounded bg-violet-500/40 border border-violet-300/70 text-[8px] font-black text-violet-100 shrink-0">
                  CG
                </span>
              )}
              {cloudSynced && (
                <span
                  title="Progress synced to Cloud"
                  className="w-2 h-2 rounded-full bg-emerald-400 shrink-0 shadow-[0_0_8px_#34d399]"
                />
              )}
              <Pencil className="w-3 h-3 text-cyan-300/80 shrink-0 hidden sm:inline group-hover:text-white" />
            </div>

            <div className="flex items-center justify-between gap-2 text-[9px] sm:text-[10px] font-bold text-slate-200 tabular-nums">
              <span className="truncate">{expText}</span>
              <span className="hidden sm:inline text-amber-300">
                BEST <span data-testid="high-score">{save.highScore.toLocaleString()}</span>
              </span>
            </div>

            <div className="w-full h-1.5 rounded-full bg-slate-900 border border-white/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-400 transition-all duration-300"
                style={{ width: `${xpPercent}%` }}
              />
            </div>
          </div>
        </button>

        {/* Top-Center: Coins & Gems Glassmorphic Pills */}
        <div className="pointer-events-auto hidden md:flex items-center gap-2.5">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenShop();
            }}
            aria-label="Open Coin Shop"
            className="flex items-center gap-2 pl-2.5 pr-1.5 py-1 rounded-full bg-[#061026]/90 hover:bg-[#0a1b3d]/95 border border-amber-400/65 shadow-[inset_0_1px_0_rgba(255,244,214,0.25),0_0_18px_rgba(251,191,36,0.2),0_8px_20px_rgba(0,0,0,0.58)] transition-all cursor-pointer"
          >
            <CoinSvgIcon className="w-5 h-5 shrink-0" />
            <span
              data-testid="wallet-coins"
              className="font-display text-sm font-black text-amber-200 tabular-nums min-w-[38px] text-center"
            >
              {save.coins.toLocaleString()}
            </span>
            <span className="w-6 h-6 rounded-full bg-gradient-to-b from-cyan-400 to-blue-600 flex items-center justify-center text-white shadow">
              <Plus className="w-3.5 h-3.5 stroke-[3]" />
            </span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenShop();
            }}
            aria-label="Open Shop Gems"
            className="flex items-center gap-2 pl-2.5 pr-1.5 py-1 rounded-full bg-[#061026]/90 hover:bg-[#0a1b3d]/95 border border-cyan-400/65 shadow-[inset_0_1px_0_rgba(214,248,255,0.25),0_0_18px_rgba(0,229,255,0.2),0_8px_20px_rgba(0,0,0,0.58)] transition-all cursor-pointer"
          >
            <Diamond className="w-4 h-4 text-cyan-300 fill-cyan-400/40 shrink-0" />
            <span className="font-display text-sm font-black text-cyan-100 tabular-nums min-w-[28px] text-center">
              0
            </span>
            <span className="w-6 h-6 rounded-full bg-gradient-to-b from-cyan-400 to-blue-600 flex items-center justify-center text-white shadow">
              <Plus className="w-3.5 h-3.5 stroke-[3]" />
            </span>
          </button>
        </div>

        {/* Top-Right: Ranks, Notifications, Settings, Fullscreen, Mute */}
        <div className="pointer-events-auto flex items-center gap-1 sm:gap-2 shrink-0">
          {/* Compact mobile coin wallet */}
          <button
            type="button"
            onClick={onOpenShop}
            className="md:hidden flex items-center gap-1 px-1.5 py-1 rounded-full bg-slate-950/80 border border-amber-400/55 text-amber-200 text-[10px] font-black tabular-nums cursor-pointer"
          >
            <CoinSvgIcon className="w-3.5 h-3.5" />
            <span>{save.coins.toLocaleString()}</span>
          </button>

          <button
            type="button"
            data-testid="leaderboard-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              togglePanel('leaderboard');
            }}
            aria-label="Leaderboard Ranks"
            className="hidden sm:flex flex-col items-center justify-center w-11 h-11 rounded-full bg-[#061026]/90 hover:bg-[#0b1c3e]/95 border border-amber-300/65 text-amber-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_0_18px_rgba(250,204,21,0.22),0_8px_18px_rgba(0,0,0,0.58)] transition-all cursor-pointer"
          >
            <Trophy className="w-4 h-4" />
            <span className="text-[7px] font-black tracking-wider text-white mt-0.5">RANKS</span>
          </button>

          <button
            type="button"
            data-testid="notifications-toggle-btn"
            aria-label={`Notifications (${notifications.length})`}
            onClick={(e) => {
              e.currentTarget.blur();
              togglePanel('notifications');
            }}
            className="relative flex items-center justify-center w-8 h-8 sm:w-11 sm:h-11 rounded-full bg-[#061026]/90 hover:bg-[#0b1c3e]/95 border border-cyan-300/55 text-amber-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_8px_18px_rgba(0,0,0,0.55)] transition-all cursor-pointer"
          >
            <Bell className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            {notifications.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[15px] h-[15px] px-1 rounded-full bg-rose-500 border border-slate-950 text-[8px] font-black text-white flex items-center justify-center">
                {notifications.length > 9 ? '9+' : notifications.length}
              </span>
            )}
          </button>

          <button
            type="button"
            data-testid="lobby-settings-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              togglePanel('settings');
            }}
            aria-label="Open Settings"
            className="flex flex-col items-center justify-center w-8 h-8 sm:w-11 sm:h-11 rounded-full bg-[#061026]/90 hover:bg-[#0b1c3e]/95 border border-cyan-300/60 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_8px_18px_rgba(0,0,0,0.55)] transition-all cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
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
              className="hidden sm:flex items-center justify-center w-11 h-11 rounded-full bg-[#061026]/90 hover:bg-[#0b1c3e]/95 border border-cyan-300/60 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_8px_18px_rgba(0,0,0,0.55)] transition-all cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4 text-cyan-300" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={save.muted ? 'Unmute Audio' : 'Mute Audio'}
            className="flex items-center justify-center w-8 h-8 sm:w-11 sm:h-11 rounded-full bg-[#061026]/90 hover:bg-[#0b1c3e]/95 border border-cyan-300/60 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_8px_18px_rgba(0,0,0,0.55)] transition-all cursor-pointer"
          >
            {save.muted ? <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-200" />}
          </button>
        </div>
      </header>

      {/* ======================== MAIN 3-COLUMN STAGE ======================== */}
      <div className="relative z-10 flex-1 w-full flex flex-col lg:grid lg:grid-cols-[248px_1fr_258px] xl:grid-cols-[270px_1fr_276px] items-stretch justify-between px-3 sm:px-5 py-2 gap-2 pointer-events-none min-h-0">
        {/* ---------- LEFT COLUMN (Desktop Full Stack) ---------- */}
        <aside className="hidden lg:flex flex-col justify-center gap-2 pointer-events-auto min-w-0">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart();
            }}
            className="group relative w-full flex items-center gap-3 px-4 py-2.5 rounded-xl bg-gradient-to-b from-amber-300 via-amber-500 to-orange-600 hover:from-yellow-200 hover:via-amber-400 hover:to-orange-500 border border-amber-100/95 shadow-[0_0_28px_rgba(245,158,11,0.48),inset_0_2px_0_rgba(255,255,255,0.72),0_10px_24px_rgba(0,0,0,0.55)] transition-all cursor-pointer active:scale-[0.98]"
          >
            <Play className="w-6 h-6 text-slate-950 fill-slate-950 shrink-0" />
            <div className="text-left leading-tight">
              <div className="font-display text-lg font-black uppercase tracking-wider text-slate-950">
                PLAY
              </div>
              <div className="text-[10px] font-bold text-amber-950/90">Start Your Adventure</div>
            </div>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              if (onCreateRoomFromLobby) onCreateRoomFromLobby();
              else onStart();
            }}
            className={`${leftNavBtnClass} bg-gradient-to-r from-blue-950/85 via-sky-900/72 to-slate-950/80 border-cyan-400/55 hover:border-cyan-200`}
          >
            <Users className="w-5 h-5 text-cyan-300 shrink-0" />
            <div className="text-left leading-tight min-w-0">
              <div className="font-display text-xs font-black uppercase tracking-wider text-white">
                Multiplayer
              </div>
              <div className="text-[9px] text-cyan-200/85 truncate">Create / Join Room</div>
            </div>
          </button>

          <button
            type="button"
            data-testid="inventory-shop-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              setActivePanel(null);
              onOpenShop();
            }}
            className={`${leftNavBtnClass} bg-gradient-to-r from-purple-950/85 via-fuchsia-950/70 to-slate-950/80 border-purple-400/55 hover:border-purple-200`}
          >
            <ShoppingCart className="w-5 h-5 text-purple-300 shrink-0" />
            <div className="text-left leading-tight min-w-0">
              <div className="font-display text-xs font-black uppercase tracking-wider text-white">
                Shop
              </div>
              <div className="text-[9px] text-purple-200/85 truncate">Buy Items &amp; Skins</div>
            </div>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              togglePanel('leaderboard');
            }}
            className={`${leftNavBtnClass} bg-gradient-to-r from-amber-950/85 via-yellow-950/65 to-slate-950/80 border-amber-400/55 hover:border-amber-200`}
          >
            <Trophy className="w-5 h-5 text-amber-300 shrink-0" />
            <div className="text-left leading-tight min-w-0">
              <div className="font-display text-xs font-black uppercase tracking-wider text-white">
                Leaderboard
              </div>
              <div className="text-[9px] text-amber-200/85 truncate">Top Players</div>
            </div>
          </button>

          <button
            type="button"
            data-testid="lobby-missions-ticker"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenMissions?.();
            }}
            className={`${leftNavBtnClass} bg-gradient-to-r from-emerald-950/85 via-teal-950/70 to-slate-950/80 border-emerald-400/55 hover:border-emerald-200`}
          >
            <CalendarCheck className="w-5 h-5 text-emerald-300 shrink-0" />
            <div className="text-left leading-tight min-w-0 flex-1">
              <div className="font-display text-xs font-black uppercase tracking-wider text-white truncate">
                Daily Missions
              </div>
              <div className="text-[9px] text-emerald-200/85 truncate">
                {activeTickerMission ? `${activeTickerMission.title}` : 'Complete & Earn'}
              </div>
            </div>
            {lobbyClaimableTotal > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[9px] font-black shrink-0">
                {lobbyClaimableTotal}
              </span>
            )}
          </button>

          <button
            type="button"
            data-testid="badges-achievements-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              setProfileInitialTab('achievements');
              setActivePanel('profile');
            }}
            className={`${leftNavBtnClass} bg-gradient-to-r from-violet-950/85 via-indigo-950/70 to-slate-950/80 border-violet-400/55 hover:border-violet-200`}
          >
            <Award className="w-5 h-5 text-violet-300 shrink-0" />
            <div className="text-left leading-tight min-w-0 flex-1">
              <div className="font-display text-xs font-black uppercase tracking-wider text-white">
                Badges
              </div>
              <div className="text-[9px] text-violet-200/85 truncate">
                {unlockedBadgesCount}/{achievements.length} Unlocked
              </div>
            </div>
          </button>

          <button
            type="button"
            data-testid="friends-toggle-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              togglePanel('friends');
            }}
            className={`${leftNavBtnClass} bg-gradient-to-r from-cyan-950/85 via-sky-950/70 to-slate-950/80 border-cyan-400/55 hover:border-cyan-200`}
          >
            <Users className="w-5 h-5 text-cyan-300 shrink-0" />
            <div className="text-left leading-tight min-w-0 flex-1">
              <div className="font-display text-xs font-black uppercase tracking-wider text-white">
                Friends
              </div>
              <div className="text-[9px] text-cyan-200/85 truncate">
                {friends.length > 0 ? `${friends.length} Connected` : 'Connect & Play'}
              </div>
            </div>
          </button>

          {/* Compact Hoverboard Promo Card */}
          <button
            type="button"
            onClick={onOpenShop}
            className="mt-1 w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-gradient-to-r from-cyan-950/85 via-purple-950/80 to-slate-950/85 border border-cyan-300/60 hover:border-cyan-200 shadow-[0_0_18px_rgba(0,229,255,0.22)] cursor-pointer transition-all"
          >
            <div className="text-left leading-tight">
              <span className="inline-block px-1 py-[1px] rounded bg-rose-500 text-[7px] font-black text-white uppercase tracking-wider">
                NEW
              </span>
              <div className="font-display text-[11px] font-black uppercase text-white tracking-wider">
                HOVERBOARD
              </div>
              <div className="text-[9px] font-bold text-amber-300">UNLOCK NOW »</div>
            </div>
            <ChevronRight className="w-4 h-4 text-cyan-300 shrink-0" />
          </button>
        </aside>

        {/* ---------- CENTER: OPEN HERO ARTWORK SHOWCASE ---------- */}
        <div className="flex-1 flex flex-col items-center justify-end pb-2 sm:pb-4 min-h-[220px] pointer-events-none">
          <div className="pointer-events-auto inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#061026]/86 border border-cyan-300/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_8px_20px_rgba(0,0,0,0.55)]">
            <span className="text-[9px] font-black uppercase tracking-[0.2em] text-cyan-200">
              {displayAvatarPhoto ? displayProfileName : equippedAvatar.name} ·{' '}
              {SHOP_RARITY_META[equippedAvatar.rarity].label}
            </span>
          </div>
        </div>

        {/* ---------- RIGHT COLUMN (Desktop Full Stack) ---------- */}
        <aside className="hidden lg:flex flex-col justify-center gap-2.5 pointer-events-auto min-w-0">
          {/* Daily Rewards Card */}
          <button
            type="button"
            data-testid="daily-reward-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenDailyReward();
            }}
            className="relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-[#2c1908]/92 via-[#24130b]/90 to-[#060f24]/92 border border-amber-400/75 hover:border-amber-200 shadow-[inset_0_1px_0_rgba(255,235,180,0.28),0_0_22px_rgba(251,191,36,0.24),0_10px_24px_rgba(0,0,0,0.6)] cursor-pointer transition-all hover:-translate-x-[2px] active:scale-[0.98]"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-amber-500 flex items-center justify-center shadow-inner shrink-0">
              <Gift className="w-5 h-5 text-white" />
            </div>
            <div className="text-left leading-tight">
              <div className="font-display text-xs font-black uppercase tracking-wider text-amber-300">
                Daily Rewards
              </div>
              <div className="text-[10px] font-bold text-white">Claim Now!</div>
            </div>
            {hasDailyRewardAvailable && (
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-500 border-2 border-slate-950 text-[10px] font-black text-white flex items-center justify-center shadow-[0_0_10px_#f43f5e]">
                !
              </span>
            )}
          </button>

          {/* Special Event Banner */}
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenMissions?.();
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-[#1f103d]/92 via-[#151538]/90 to-[#071f33]/92 border border-purple-400/70 hover:border-cyan-200 shadow-[inset_0_1px_0_rgba(220,200,255,0.25),0_0_20px_rgba(168,85,247,0.24),0_10px_24px_rgba(0,0,0,0.6)] cursor-pointer transition-all hover:-translate-x-[2px] active:scale-[0.98]"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-purple-600 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div className="text-left leading-tight">
              <div className="font-display text-xs font-black uppercase tracking-wider text-cyan-200">
                Special Event
              </div>
              <div className="text-[10px] font-bold text-amber-300">Live Challenges »</div>
            </div>
          </button>

          {/* Tournament Banner */}
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              togglePanel('leaderboard');
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-[#291a08]/92 via-[#141736]/90 to-[#1f1036]/92 border border-amber-300/75 hover:border-amber-100 shadow-[inset_0_1px_0_rgba(255,240,190,0.28),0_0_20px_rgba(250,204,21,0.22),0_10px_24px_rgba(0,0,0,0.6)] cursor-pointer transition-all hover:-translate-x-[2px] active:scale-[0.98]"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-300 to-orange-600 flex items-center justify-center shrink-0">
              <Trophy className="w-5 h-5 text-slate-950" />
            </div>
            <div className="text-left leading-tight">
              <div className="font-display text-xs font-black uppercase tracking-wider text-amber-300">
                Tournament
              </div>
              <div className="text-[10px] font-bold text-white">Join Now!</div>
            </div>
          </button>

          {/* Create / Join Room Controls */}
          <div data-testid="lobby-room-controls" className="flex flex-col gap-2">
            {hostedRoomCode ? (
              <div className="w-full p-2.5 rounded-xl bg-slate-950/90 border border-amber-300/75 shadow-[0_0_20px_rgba(250,204,21,0.2)]">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-black uppercase tracking-[0.16em] text-amber-300">
                    Room Live
                  </span>
                  <span className="font-display text-sm font-black tracking-[0.16em] text-white tabular-nums">
                    {hostedRoomCode}
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      try {
                        void navigator.clipboard?.writeText(hostedRoomCode).catch(() => {});
                      } catch {}
                      setCopiedLobbyCode(true);
                      window.setTimeout(() => setCopiedLobbyCode(false), 1800);
                    }}
                    className="px-2 py-1.5 rounded-lg bg-cyan-500/25 border border-cyan-300/60 text-cyan-100 text-[9px] font-black uppercase inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    {copiedLobbyCode ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    {copiedLobbyCode ? 'Copied' : 'Code'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const link = createCrazyGamesInviteLink({ roomId: hostedRoomCode }) || hostedRoomCode;
                      try {
                        void navigator.clipboard?.writeText(link).catch(() => {});
                      } catch {}
                      setCopiedLobbyLink(true);
                      window.setTimeout(() => setCopiedLobbyLink(false), 1800);
                    }}
                    className="px-2 py-1.5 rounded-lg bg-emerald-500/25 border border-emerald-300/60 text-emerald-100 text-[9px] font-black uppercase inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    {copiedLobbyLink ? <Check className="w-3 h-3" /> : <Link2 className="w-3 h-3" />}
                    {copiedLobbyLink ? 'Link!' : 'Link'}
                  </button>
                </div>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  data-testid="lobby-create-room-btn"
                  disabled={inviteBusy}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    if (onCreateRoomFromLobby) onCreateRoomFromLobby();
                    else void onCreate1v1Invite('world');
                  }}
                  className={`${leftNavBtnClass} bg-gradient-to-r from-sky-900/88 via-blue-900/80 to-slate-950/88 border-cyan-300/75 hover:border-white disabled:opacity-50`}
                >
                  <Plus className="w-5 h-5 text-cyan-300 shrink-0" />
                  <div className="text-left leading-tight">
                    <div className="font-display text-xs font-black uppercase tracking-wider text-white">
                      {inviteBusy ? 'Creating...' : 'Create Room'}
                    </div>
                    <div className="text-[9px] text-cyan-200/85">Start a Private Room</div>
                  </div>
                </button>

                <button
                  type="button"
                  data-testid="lobby-join-room-toggle-btn"
                  aria-expanded={showJoinRoomInput}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setShowJoinRoomInput((prev) => !prev);
                  }}
                  className={`${leftNavBtnClass} bg-gradient-to-r from-purple-950/88 via-violet-900/78 to-slate-950/88 border-purple-400/75 hover:border-purple-200`}
                >
                  <KeyRound className="w-5 h-5 text-purple-300 shrink-0" />
                  <div className="text-left leading-tight">
                    <div className="font-display text-xs font-black uppercase tracking-wider text-white">
                      Join Room
                    </div>
                    <div className="text-[9px] text-purple-200/85">Enter Room Code</div>
                  </div>
                </button>
              </>
            )}

            {showJoinRoomInput && !hostedRoomCode && (
              <form
                data-testid="lobby-join-room-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  const clean = lobbyRoomCodeInput.trim().toUpperCase();
                  if (clean.length < 6) return;
                  if (onJoinRoomFromLobby) onJoinRoomFromLobby(clean);
                  else void onJoin1v1Room(clean);
                }}
                className="flex items-center gap-1.5 p-1.5 rounded-xl bg-slate-950/92 border border-emerald-400/65"
              >
                <input
                  type="text"
                  data-testid="lobby-join-room-input"
                  maxLength={6}
                  value={lobbyRoomCodeInput}
                  onChange={(e) =>
                    setLobbyRoomCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
                  }
                  placeholder="RGM492"
                  className="flex-1 min-w-0 px-2 py-1.5 rounded-lg bg-[#050c1b] border border-white/15 text-white text-[11px] font-black tracking-[0.16em] uppercase outline-none"
                />
                <button
                  type="submit"
                  data-testid="lobby-join-room-submit-btn"
                  disabled={inviteBusy || lobbyRoomCodeInput.trim().length < 6}
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 disabled:opacity-45 text-slate-950 text-[10px] font-black uppercase cursor-pointer"
                >
                  Join
                </button>
              </form>
            )}

            {(chatError || inviteFeedback) && (
              <div className="px-2.5 py-1 rounded-lg bg-slate-950/90 border border-cyan-300/60 text-[10px] font-bold text-cyan-100 text-center">
                {chatError || inviteFeedback}
              </div>
            )}
          </div>

          {/* Bottom-Right Hero Gold 1v1 PLAY CTA */}
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart();
            }}
            className="mt-1 w-full px-5 py-3.5 rounded-2xl bg-gradient-to-b from-yellow-200 via-amber-400 to-orange-600 hover:from-yellow-100 hover:via-amber-300 hover:to-orange-500 active:scale-[0.97] border-2 border-amber-100 shadow-[0_0_36px_rgba(245,158,11,0.58),inset_0_2px_0_rgba(255,255,255,0.82),inset_0_-3px_0_rgba(120,53,15,0.45),0_14px_28px_rgba(0,0,0,0.6)] flex flex-col items-center justify-center leading-none transition-all cursor-pointer"
          >
            <span className="font-display text-2xl font-black italic tracking-[0.12em] uppercase text-slate-950">
              PLAY »
            </span>
            <span className="mt-1 text-[10px] font-black uppercase tracking-[0.16em] text-amber-950">
              Start 1v1 Match
            </span>
          </button>
        </aside>

        {/* ---------- MOBILE / TABLET COMPACT QUICK DOCK (< 1024px) ---------- */}
        <div className="lg:hidden pointer-events-auto flex flex-col gap-2 w-full max-w-md mx-auto">
          <div className="grid grid-cols-4 gap-1.5">
            <button
              type="button"
              onClick={onOpenShop}
              className="flex flex-col items-center py-1.5 rounded-xl bg-gradient-to-b from-[#113158]/86 to-[#08192e]/92 border border-sky-200/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.26),0_6px_16px_rgba(0,0,0,0.45)] text-white text-[9px] font-black uppercase cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4 text-sky-300 mb-0.5" />
              Shop
            </button>
            <button
              type="button"
              onClick={() => onOpenMissions?.()}
              className="flex flex-col items-center py-1.5 rounded-xl bg-gradient-to-b from-[#113158]/86 to-[#08192e]/92 border border-sky-200/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.26),0_6px_16px_rgba(0,0,0,0.45)] text-white text-[9px] font-black uppercase cursor-pointer"
            >
              <CalendarCheck className="w-4 h-4 text-emerald-300 mb-0.5" />
              Missions
            </button>
            <button
              type="button"
              onClick={() => togglePanel('friends')}
              className="flex flex-col items-center py-1.5 rounded-xl bg-gradient-to-b from-[#113158]/86 to-[#08192e]/92 border border-sky-200/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.26),0_6px_16px_rgba(0,0,0,0.45)] text-white text-[9px] font-black uppercase cursor-pointer"
            >
              <Users className="w-4 h-4 text-sky-300 mb-0.5" />
              Friends
            </button>
            <button
              type="button"
              onClick={() => togglePanel('leaderboard')}
              className="flex flex-col items-center py-1.5 rounded-xl bg-gradient-to-b from-[#2f230d]/86 to-[#161208]/92 border border-amber-300/55 shadow-[inset_0_1px_0_rgba(255,244,200,0.26),0_6px_16px_rgba(0,0,0,0.45)] text-white text-[9px] font-black uppercase cursor-pointer"
            >
              <Trophy className="w-4 h-4 text-amber-300 mb-0.5" />
              Ranks
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => (onCreateRoomFromLobby ? onCreateRoomFromLobby() : void onCreate1v1Invite('world'))}
              className="py-2 rounded-xl bg-gradient-to-b from-[#0f4c8f]/90 to-[#0a2d5a]/94 border border-sky-200/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.32),0_8px_18px_rgba(0,0,0,0.45)] text-white text-[10px] font-black uppercase flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Create Room
            </button>
            <button
              type="button"
              onClick={() => setShowJoinRoomInput((p) => !p)}
              className="py-2 rounded-xl bg-gradient-to-b from-[#1e293b]/90 to-[#0c1421]/94 border border-white/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_8px_18px_rgba(0,0,0,0.45)] text-slate-100 text-[10px] font-black uppercase flex items-center justify-center gap-1 cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" /> Join Room
            </button>
          </div>

          {showJoinRoomInput && !hostedRoomCode && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const clean = lobbyRoomCodeInput.trim().toUpperCase();
                if (clean.length < 6) return;
                if (onJoinRoomFromLobby) onJoinRoomFromLobby(clean);
                else void onJoin1v1Room(clean);
              }}
              className="flex items-center gap-1.5 p-1.5 rounded-xl bg-[#0c1c33]/92 border border-sky-300/55"
            >
              <input
                type="text"
                maxLength={6}
                value={lobbyRoomCodeInput}
                onChange={(e) =>
                  setLobbyRoomCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
                }
                placeholder="RGM492"
                className="flex-1 min-w-0 px-2 py-1.5 rounded-lg bg-[#061020] border border-white/20 text-white text-[11px] font-black tracking-[0.16em] uppercase outline-none"
              />
              <button
                type="submit"
                disabled={inviteBusy || lobbyRoomCodeInput.trim().length < 6}
                className="px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-slate-950 text-[10px] font-black uppercase cursor-pointer"
              >
                Join
              </button>
            </form>
          )}

          <button
            type="button"
            onClick={onStart}
            className="w-full py-3 rounded-2xl bg-gradient-to-b from-[#ffe066] via-[#f5b41e] to-[#d97706] border-2 border-[#fff3bf] shadow-[inset_0_2px_0_rgba(255,255,255,0.75),0_10px_28px_rgba(0,0,0,0.5)] font-display text-xl font-black italic uppercase tracking-wider text-slate-950 cursor-pointer"
          >
            PLAY · START 1V1 »
          </button>
        </div>
      </div>

      {/* ======================== BOTTOM BAR (WORLD CHAT CAPTION + CHAT + REWARDS) ======================== */}
      <footer className="relative z-10 w-full flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-1.5 sm:gap-3 px-3 pb-[max(0.65rem,env(safe-area-inset-bottom))] pt-2 sm:px-5 sm:pb-3.5 bg-gradient-to-t from-[#081526]/86 via-[#0d223b]/48 to-transparent pointer-events-none">
        {/* Mobile + Desktop: CHAT Button + Live World Chat Caption Bar */}
        <div className="pointer-events-auto flex items-center gap-2 min-w-0 flex-1 sm:max-w-[600px]">
          <button
            type="button"
            data-testid="chat-toggle-btn"
            aria-pressed={activePanel === 'chat'}
            onClick={(e) => {
              e.currentTarget.blur();
              togglePanel('chat');
            }}
            className="relative shrink-0 flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-xl bg-gradient-to-b from-[#1a66d2]/90 to-[#0e408f]/94 hover:from-[#2476ea]/95 hover:to-[#124ca8]/96 border border-sky-100/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.42),0_8px_20px_rgba(14,64,143,0.46)] text-white text-[10px] sm:text-xs font-black uppercase tracking-wider cursor-pointer transition-all active:scale-[0.97]"
          >
            <Megaphone className="w-3.5 h-3.5 text-sky-100" />
            <span>CHAT</span>
            {unreadChatCount > 0 && (
              <span className="px-1.5 rounded-full bg-rose-500 text-[9px] text-white font-black">
                {unreadChatCount}
              </span>
            )}
          </button>

          {/* World Chat Live Caption Preview (with Sender Name + Message) */}
          <button
            type="button"
            data-testid="world-chat-caption"
            onClick={() => togglePanel('chat')}
            aria-label="Open World Chat"
            className="flex items-center gap-2 px-3 py-1.5 sm:py-2 rounded-xl bg-gradient-to-b from-[#132b4a]/88 to-[#0a192e]/92 hover:from-[#1a3b66]/92 hover:to-[#0f2442]/96 border border-sky-200/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_10px_24px_rgba(0,0,0,0.46)] text-left min-w-0 flex-1 cursor-pointer transition-all"
          >
            <span className="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-sky-500/25 border border-sky-300/45 text-[8.5px] sm:text-[9px] font-black uppercase tracking-wider text-sky-200">
              <Globe className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-sky-300" />
              WORLD
            </span>
            <div className="min-w-0 flex-1 flex items-center gap-1.5 text-[10.5px] sm:text-[11.5px] leading-tight truncate">
              {activeCaptionMsg ? (
                <>
                  <span className="font-black text-amber-300 shrink-0 max-w-[110px] truncate">
                    {activeCaptionMsg.senderName}:
                  </span>
                  <span className="font-semibold text-slate-100 truncate">
                    {activeCaptionMsg.text}
                  </span>
                </>
              ) : (
                <>
                  <MessageSquare className="w-3 h-3 text-sky-300 shrink-0" />
                  <span className="font-semibold text-slate-200 truncate">
                    {latestChatText === 'Welcome to RGM!'
                      ? 'Tap to send a World Chat message…'
                      : latestChatText}
                  </span>
                </>
              )}
            </div>
            <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-200/85 shrink-0" />
          </button>
        </div>

        {/* Bottom-Right: Champion-Gold Daily Rewards Action (INVITE removed) */}
        <div className="pointer-events-auto flex items-center justify-end shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenDailyReward();
            }}
            className="relative w-full sm:w-auto flex items-center justify-center gap-2 px-4 sm:px-5 py-2 rounded-xl bg-gradient-to-b from-[#ffd447] via-[#f5a916] to-[#cc7504] hover:from-[#ffe066] hover:via-[#fbbf24] hover:to-[#d97706] border border-[#fff3bf] shadow-[inset_0_1px_0_rgba(255,255,255,0.72),0_8px_22px_rgba(0,0,0,0.46)] text-slate-950 text-[10.5px] sm:text-xs font-black uppercase tracking-wider cursor-pointer transition-all active:scale-[0.97]"
          >
            <Gift className="w-3.5 h-3.5 text-slate-950" />
            <span>REWARDS</span>
            {hasDailyRewardAvailable && (
              <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-rose-500 border-2 border-white text-[9px] font-black text-white flex items-center justify-center shadow">
                !
              </span>
            )}
          </button>
        </div>
      </footer>

      {/* ======================== MODALS & OVERLAYS (100% PRESERVED) ======================== */}
      {activePanel === 'profile' && (
        <ProfileModal
          save={save}
          authUser={authUser}
          cgUser={cgUser}
          isCrazyGames={isCrazyGames}
          initialTab={profileInitialTab}
          onUpdateProfile={onUpdateProfile}
          onOpenSettings={() => setActivePanel('settings')}
          onSignIn={onSignIn}
          onSignInCrazyGames={onSignInCrazyGames}
          onSignOut={onSignOut}
          onReturnToLogin={onReturnToLogin}
          onClose={() => {
            setProfileInitialTab('stats');
            setActivePanel(null);
          }}
        />
      )}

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

      {activePanel === 'friends' && (
        <FriendsListModal
          save={save}
          friends={friends}
          presenceByUid={presenceByUid}
          outgoingInvite={outgoingInvite}
          leaderboardEntries={leaderboardEntries}
          chatMessages={chatMessages}
          selfUid={authUser?.uid ?? 'local_guest'}
          inviteBusy={inviteBusy}
          onAddFriend={(entry) => onAddFriend?.(entry)}
          onRemoveFriend={(uid) => onRemoveFriend?.(uid)}
          onSendDirectInvite={onSendDirectInvite}
          onCancelDirectInvite={onCancelDirectInvite}
          onChallengeFriend={(friend) => onChallengeFriend?.(friend)}
          onClose={() => setActivePanel(null)}
        />
      )}

      <LobbyLevelUpOverlay
        runnerLevel={runnerLevel}
        totalDistanceKm={levelProgress.totalDistanceKm}
        hapticsEnabled={!save.muted && save.sfxEnabled && save.hapticIntensity !== 'off'}
        hapticIntensity={save.hapticIntensity}
        onActiveChange={setLobbyLevelUpActive}
        onEquipLevelReward={onEquipLevelReward}
      />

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
