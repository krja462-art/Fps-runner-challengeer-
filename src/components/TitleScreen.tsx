import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Bell,
  CalendarCheck,
  Check,
  Copy,
  Gift,
  KeyRound,
  Link2,
  Maximize2,
  MessageSquare,
  Minimize2,
  Play,
  Plus,
  Settings,
  ShoppingCart,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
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
import type {
  AvatarSource,
  AvatarStyle,
  DifficultyMode,
  GameSettingsPatch,
  PersistentSaveData,
} from '../game/types';
import { AetherLobby3D } from './AetherLobby3D';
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
  /** Optional custom 3D lobby GLB URL override. */
  lobbyGlbUrl?: string;
}

type ActivePanel =
  | 'profile'
  | 'settings'
  | 'leaderboard'
  | 'chat'
  | 'friends'
  | 'notifications'
  | null;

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
  lobbyGlbUrl,
}: TitleScreenProps) {
  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const [profileInitialTab, setProfileInitialTab] = useState<ProfileTab>('stats');
  const [seenMsgCount, setSeenMsgCount] = useState(chatMessages.length);
  const [lobbyLevelUpActive, setLobbyLevelUpActive] = useState(false);
  const [roomDrawerOpen, setRoomDrawerOpen] = useState(false);
  const [lobbyRoomCodeInput, setLobbyRoomCodeInput] = useState('');
  const [copiedLobbyCode, setCopiedLobbyCode] = useState(false);
  const [copiedLobbyLink, setCopiedLobbyLink] = useState(false);

  const lobbyDailyMissions = useMemo(() => computeDailyMissions(save), [save]);
  const achievements = useMemo(() => computeRunnerAchievements(save), [save]);
  const lobbyClaimableTotal = useMemo(() => {
    const dailyReady = lobbyDailyMissions.filter((m) => m.completed && !m.claimed).length;
    const achReady = achievements.filter((a) => a.unlocked && !a.claimed).length;
    return dailyReady + achReady;
  }, [lobbyDailyMissions, achievements]);

  const googlePhotoUrl = sanitizePhotoUrl(save.photoUrl || authUser?.photoURL);
  const displayAvatarPhoto = cgUser?.profilePictureUrl
    ? cgUser.profilePictureUrl
    : save.avatarSource === 'google'
      ? googlePhotoUrl
      : '';
  const displayProfileName = cgUser?.username || save.playerName;
  const levelProgress = computeLevelProgress(save.totalDistance);
  const runnerLevel = levelProgress.level;
  const activeVisibleChatMessages = filterVisibleChatMessages(chatMessages, inviteRoomsByCode);
  const unreadChatCount =
    activePanel === 'chat' ? 0 : Math.max(0, activeVisibleChatMessages.length - seenMsgCount);

  useEffect(() => {
    if (activePanel === 'chat') {
      setSeenMsgCount(activeVisibleChatMessages.length);
    }
  }, [activePanel, activeVisibleChatMessages.length]);

  useEffect(() => {
    if (!activePanel && !roomDrawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setRoomDrawerOpen(false);
        setActivePanel(null);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [activePanel, roomDrawerOpen]);

  const togglePanel = (panel: Exclude<ActivePanel, null>) => {
    setRoomDrawerOpen(false);
    setActivePanel((prev) => (prev === panel ? null : panel));
  };

  const hasDailyRewardAvailable =
    canClaimDailyAdReward(save) || !save.welcomeCoinClaimed || !save.welcomeBundleClaimed;

  const xpPercent = Math.max(4, Math.round(levelProgress.progressRatio * 100));

  const dockBtnClass =
    'relative flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2 px-2.5 sm:px-3.5 py-2 rounded-xl bg-[#120e24]/82 hover:bg-[#1f173b]/92 border border-amber-200/25 hover:border-amber-300/60 text-amber-50 transition-colors cursor-pointer active:scale-[0.97] shrink-0';

  const topIconBtnClass =
    'relative flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#120e24]/82 hover:bg-[#1f173b]/92 border border-amber-200/25 hover:border-amber-300/60 text-amber-100 transition-colors cursor-pointer active:scale-[0.96] shrink-0';

  return (
    <div
      data-testid="home-lobby-screen"
      className="fixed inset-0 z-20 flex flex-col justify-between overflow-hidden bg-[#191738] select-none"
    >
      {/* Full-Screen Live 3D Aether Arena Lobby (aether-arena-lobby.glb) */}
      <AetherLobby3D lobbyGlbUrl={lobbyGlbUrl} />

      {/* Minimal Top Edge Fade for Crisp Readability (Center stays 100% unobstructed) */}
      <div
        aria-hidden="true"
        className="fixed inset-x-0 top-0 h-24 z-[1] pointer-events-none"
        style={{
          background: 'linear-gradient(to bottom, rgba(16,12,30,0.52) 0%, transparent 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="fixed inset-x-0 bottom-0 h-28 z-[1] pointer-events-none"
        style={{
          background: 'linear-gradient(to top, rgba(16,12,30,0.62) 0%, transparent 100%)',
        }}
      />

      {/* ======================== CLEAN MINIMAL TOP BAR ======================== */}
      <header className="relative z-10 w-full flex items-center justify-between gap-2 px-3 pt-[max(0.65rem,env(safe-area-inset-top))] sm:px-5 sm:pt-4 pointer-events-none">
        {/* Top-Left: Compact Player Profile Chip */}
        <button
          type="button"
          data-testid="player-profile-btn"
          aria-label={`Open Player Profile (${save.playerName})`}
          onClick={(e) => {
            e.currentTarget.blur();
            setProfileInitialTab('stats');
            togglePanel('profile');
          }}
          className="pointer-events-auto flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-2xl bg-[#120e24]/84 hover:bg-[#1f173b]/92 border border-amber-200/30 hover:border-amber-300/65 transition-colors cursor-pointer max-w-[58%] sm:max-w-[300px] min-w-0 text-left"
        >
          <PlayerAvatarSvg
            className="w-9 h-9 sm:w-10 sm:h-10 shrink-0"
            avatarStyle={save.avatarStyle}
            avatarId={save.equippedAvatarId}
            frameId={save.equippedAvatarFrameId}
            photoUrl={displayAvatarPhoto}
          />
          <div className="flex flex-col min-w-0 flex-1 gap-0.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                data-testid="player-nickname"
                className="font-display text-xs sm:text-sm font-black uppercase tracking-wide text-amber-50 truncate"
              >
                {displayProfileName}
              </span>
              <span
                data-testid="player-level-badge"
                className="font-display px-1.5 py-[1px] rounded bg-amber-400/90 text-[8.5px] font-black text-slate-950 whitespace-nowrap tabular-nums shrink-0"
              >
                LV.{runnerLevel}
              </span>
              {cloudSynced && (
                <span
                  title="Progress synced to Cloud"
                  className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"
                />
              )}
            </div>
            <div className="flex items-center gap-2">
              <div className="w-16 sm:w-20 h-1 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-300 to-orange-500"
                  style={{ width: `${xpPercent}%` }}
                />
              </div>
              <span className="hidden sm:inline text-[9.5px] font-bold text-amber-200/90 tabular-nums whitespace-nowrap">
                BEST <span data-testid="high-score">{save.highScore.toLocaleString()}</span>
              </span>
            </div>
          </div>
        </button>

        {/* Top-Right: Coins + Clean Utility Icons */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenShop();
            }}
            aria-label="Open Coin Shop"
            className="flex items-center gap-1.5 pl-2.5 pr-2 py-1.5 h-9 sm:h-10 rounded-xl bg-[#120e24]/84 hover:bg-[#1f173b]/92 border border-amber-300/45 transition-colors cursor-pointer"
          >
            <CoinSvgIcon className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
            <span
              data-testid="wallet-coins"
              className="font-display text-xs sm:text-sm font-black text-amber-200 tabular-nums"
            >
              {save.coins.toLocaleString()}
            </span>
          </button>

          <button
            type="button"
            data-testid="leaderboard-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              togglePanel('leaderboard');
            }}
            aria-label="Leaderboard Ranks"
            className={topIconBtnClass}
          >
            <Trophy className="w-4 h-4 text-amber-300" />
          </button>

          <button
            type="button"
            data-testid="notifications-toggle-btn"
            aria-label={`Notifications (${notifications.length})`}
            onClick={(e) => {
              e.currentTarget.blur();
              togglePanel('notifications');
            }}
            className={topIconBtnClass}
          >
            <Bell className="w-4 h-4 text-amber-200" />
            {notifications.length > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 border border-[#120e24] text-[9px] font-black text-white flex items-center justify-center">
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
            className={topIconBtnClass}
          >
            <Settings className="w-4 h-4" />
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
              className={`hidden sm:flex ${topIconBtnClass}`}
            >
              {isFullscreen ? (
                <Minimize2 className="w-4 h-4 text-amber-300" />
              ) : (
                <Maximize2 className="w-4 h-4" />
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
            className={topIconBtnClass}
          >
            {save.muted ? (
              <VolumeX className="w-4 h-4 text-rose-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-amber-200" />
            )}
          </button>
        </div>
      </header>

      {/* ======================== UNOBSTRUCTED 3D ARENA VIEWPORT ======================== */}
      <div className="relative z-10 flex-1 pointer-events-none" />

      {/* ======================== CLEAN UNIFIED BOTTOM DOCK ======================== */}
      <footer className="relative z-10 w-full px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 sm:px-5 sm:pb-4 pointer-events-none">
        {/* Compact Room Popover (Only opens when user taps Room) */}
        {roomDrawerOpen && (
          <div
            data-testid="lobby-room-controls"
            className="pointer-events-auto mb-2.5 ml-auto mr-auto sm:ml-0 w-full max-w-[300px] p-3 rounded-2xl bg-[#120e24]/94 border border-amber-300/40 flex flex-col gap-2"
          >
            <div className="flex items-center justify-between">
              <span className="font-display text-[11px] font-black uppercase tracking-wider text-amber-200">
                Private Room
              </span>
              <button
                type="button"
                aria-label="Close Room Menu"
                onClick={() => setRoomDrawerOpen(false)}
                className="p-0.5 text-amber-100/70 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {hostedRoomCode ? (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-black/35 border border-amber-300/35">
                  <span className="text-[10px] font-bold uppercase text-amber-200/80">Code</span>
                  <span className="font-display text-sm font-black tracking-[0.16em] text-white tabular-nums">
                    {hostedRoomCode}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      try {
                        void navigator.clipboard?.writeText(hostedRoomCode).catch(() => {});
                      } catch {}
                      setCopiedLobbyCode(true);
                      window.setTimeout(() => setCopiedLobbyCode(false), 1800);
                    }}
                    className="px-2 py-1.5 rounded-lg bg-amber-500/20 border border-amber-300/50 text-amber-100 text-[10px] font-black uppercase inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    {copiedLobbyCode ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    {copiedLobbyCode ? 'Copied' : 'Copy Code'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const link =
                        createCrazyGamesInviteLink({ roomId: hostedRoomCode }) || hostedRoomCode;
                      try {
                        void navigator.clipboard?.writeText(link).catch(() => {});
                      } catch {}
                      setCopiedLobbyLink(true);
                      window.setTimeout(() => setCopiedLobbyLink(false), 1800);
                    }}
                    className="px-2 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-300/50 text-emerald-100 text-[10px] font-black uppercase inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    {copiedLobbyLink ? <Check className="w-3 h-3" /> : <Link2 className="w-3 h-3" />}
                    {copiedLobbyLink ? 'Copied' : 'Copy Link'}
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
                  className="w-full py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-300/55 text-amber-100 text-[11px] font-black uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {inviteBusy ? 'Creating...' : 'Create Room'}
                </button>

                <form
                  data-testid="lobby-join-room-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const clean = lobbyRoomCodeInput.trim().toUpperCase();
                    if (clean.length < 6) return;
                    if (onJoinRoomFromLobby) onJoinRoomFromLobby(clean);
                    else void onJoin1v1Room(clean);
                  }}
                  className="flex items-center gap-1.5"
                >
                  <input
                    type="text"
                    data-testid="lobby-join-room-input"
                    maxLength={6}
                    value={lobbyRoomCodeInput}
                    onChange={(e) =>
                      setLobbyRoomCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
                    }
                    placeholder="ROOM CODE"
                    className="flex-1 min-w-0 px-2.5 py-2 rounded-xl bg-black/45 border border-white/15 text-white text-[11px] font-black tracking-[0.14em] uppercase outline-none focus:border-amber-300/60"
                  />
                  <button
                    type="submit"
                    data-testid="lobby-join-room-submit-btn"
                    disabled={inviteBusy || lobbyRoomCodeInput.trim().length < 6}
                    className="px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-slate-950 text-[11px] font-black uppercase cursor-pointer"
                  >
                    Join
                  </button>
                </form>
              </>
            )}

            {(chatError || inviteFeedback) && (
              <div className="px-2 py-1 rounded-lg bg-black/40 text-[10px] font-bold text-amber-100 text-center">
                {chatError || inviteFeedback}
              </div>
            )}
          </div>
        )}

        <div className="pointer-events-auto w-full flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          {/* Left: Clean Navigation Bar */}
          <nav
            aria-label="Lobby menu"
            className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-0.5 sm:pb-0"
          >
            <button
              type="button"
              data-testid="inventory-shop-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                setActivePanel(null);
                setRoomDrawerOpen(false);
                onOpenShop();
              }}
              className={dockBtnClass}
            >
              <ShoppingCart className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider">
                Shop
              </span>
            </button>

            <button
              type="button"
              data-testid="lobby-missions-ticker"
              onClick={(e) => {
                e.currentTarget.blur();
                setRoomDrawerOpen(false);
                onOpenMissions?.();
              }}
              className={dockBtnClass}
            >
              <CalendarCheck className="w-4 h-4 text-emerald-300 shrink-0" />
              <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider">
                Missions
              </span>
              {lobbyClaimableTotal > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-amber-400 text-slate-950 text-[9px] font-black flex items-center justify-center">
                  {lobbyClaimableTotal}
                </span>
              )}
            </button>

            <button
              type="button"
              data-testid="daily-reward-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                setRoomDrawerOpen(false);
                onOpenDailyReward();
              }}
              className={dockBtnClass}
            >
              <Gift className="w-4 h-4 text-orange-300 shrink-0" />
              <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider">
                Rewards
              </span>
              {hasDailyRewardAvailable && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 border border-[#120e24] text-[9px] font-black text-white flex items-center justify-center">
                  !
                </span>
              )}
            </button>

            <button
              type="button"
              data-testid="friends-toggle-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                togglePanel('friends');
              }}
              className={dockBtnClass}
            >
              <Users className="w-4 h-4 text-sky-300 shrink-0" />
              <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider">
                Friends
              </span>
            </button>

            <button
              type="button"
              data-testid="chat-toggle-btn"
              aria-pressed={activePanel === 'chat'}
              onClick={(e) => {
                e.currentTarget.blur();
                togglePanel('chat');
              }}
              className={dockBtnClass}
            >
              <MessageSquare className="w-4 h-4 text-violet-300 shrink-0" />
              <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider">
                Chat
              </span>
              {unreadChatCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-[9px] text-white font-black flex items-center justify-center">
                  {unreadChatCount}
                </span>
              )}
            </button>

            <button
              type="button"
              data-testid="lobby-join-room-toggle-btn"
              aria-expanded={roomDrawerOpen}
              onClick={(e) => {
                e.currentTarget.blur();
                setActivePanel(null);
                setRoomDrawerOpen((prev) => !prev);
              }}
              className={`${dockBtnClass} ${
                roomDrawerOpen || hostedRoomCode ? 'border-amber-300/80 bg-[#261b40]/92' : ''
              }`}
            >
              <KeyRound className="w-4 h-4 text-amber-200 shrink-0" />
              <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider">
                {hostedRoomCode ? hostedRoomCode : 'Room'}
              </span>
            </button>
          </nav>

          {/* Right: Single Hero PLAY Button */}
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart();
            }}
            className="sm:min-w-[190px] px-7 py-3 rounded-2xl bg-gradient-to-b from-amber-200 via-amber-400 to-orange-600 hover:from-yellow-100 hover:via-amber-300 hover:to-orange-500 active:scale-[0.97] border border-amber-100/95 shadow-[0_6px_28px_rgba(245,158,11,0.42)] flex items-center justify-center gap-2 transition-all cursor-pointer shrink-0"
          >
            <Play className="w-5 h-5 text-slate-950 fill-slate-950 shrink-0" />
            <span className="font-display text-lg sm:text-xl font-black italic tracking-[0.1em] uppercase text-slate-950">
              PLAY
            </span>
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
