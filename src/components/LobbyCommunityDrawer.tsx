import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Check,
  Clock,
  Crown,
  Flame,
  Gift,
  Hash,
  Loader2,
  MessageSquare,
  Send,
  Smile,
  Swords,
  Trophy,
  UserPlus,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  formatChatTimestamp,
  getDailyTrophyForRow,
  getNextStreakRewardTier,
  LEADERBOARD_STREAK_REWARD_TIERS,
  MAX_CHAT_MESSAGE_LENGTH,
  resolveDailyTrophyTiers,
  resolveTop10StreakDays,
  resolveTop10StreakReward,
  type DailyLeaderboardRow,
  type DailyTrophyTier,
  type LeaderboardStreakRewardTier,
  type LobbyChatMessage,
} from '../game/community';
import {
  computeInviteCardUiState,
  extractInviteRoomCodeFromMessage,
  filterVisibleChatMessages,
  isValidInviteRoomCode,
  normalizeRoomCode,
  type InviteRoomRecord,
} from '../game/inviteRooms';
import {
  getNextDailyResetLabel,
  getNextWeeklyResetLabel,
} from '../game/economy';
import { isCrazyGamesHosted } from '../game/crazyGamesService';
import { isFriendInList, type FriendEntry } from '../game/friends';
import { AVATAR_FRAMES, AVATAR_ITEMS } from '../game/avatarCatalog';
import { computeLevelProgress } from '../game/squadMatch';
import type { PersistentSaveData } from '../game/types';
import { GoogleMarkSvg, PlayerAvatarSvg } from './GameIcons';
import { HardAchievementBadgeStrip } from './HardAchievementBadgeStrip';

interface LiveVisualEntry {
  avatarId?: string;
  frameId?: string;
  photoUrl?: string;
  avatarSource?: 'google' | 'preset';
}

function resolveCommunityAvatarAndFrame(
  seedKey: string,
  isLocal: boolean,
  save: PersistentSaveData,
  liveEntry?: LiveVisualEntry | null,
  explicitAvatarId?: string,
  explicitFrameId?: string,
  podiumRank?: 1 | 2 | 3,
): { avatarId: string; frameId: string } {
  if (isLocal) {
    return {
      avatarId: save.equippedAvatarId,
      frameId: save.equippedAvatarFrameId,
    };
  }
  const liveAvatar = liveEntry?.avatarId || explicitAvatarId;
  const liveFrame = liveEntry?.frameId || explicitFrameId;
  if (liveAvatar && liveFrame) {
    return { avatarId: liveAvatar, frameId: liveFrame };
  }
  let hash = 0;
  for (let i = 0; i < seedKey.length; i++) {
    hash = (hash * 31 + seedKey.charCodeAt(i)) >>> 0;
  }
  const avatarItem = AVATAR_ITEMS[hash % AVATAR_ITEMS.length];
  const frameCount = AVATAR_FRAMES.length;
  const frameItem =
    podiumRank === 1
      ? AVATAR_FRAMES[frameCount - 1]
      : podiumRank === 2
        ? AVATAR_FRAMES[Math.max(0, frameCount - 3)]
        : podiumRank === 3
          ? AVATAR_FRAMES[Math.max(0, frameCount - 5)]
          : AVATAR_FRAMES[(hash >>> 3) % frameCount];
  return {
    avatarId: liveAvatar || avatarItem.id,
    frameId: liveFrame || frameItem.id,
  };
}

function resolveLivePhotoUrl(
  isLocal: boolean,
  save: PersistentSaveData,
  liveEntry?: LiveVisualEntry | null,
  fallbackPhotoUrl = '',
  fallbackSource?: 'google' | 'preset',
): string {
  if (isLocal) {
    return save.avatarSource === 'google' ? save.photoUrl : '';
  }
  if (liveEntry?.avatarSource === 'preset') return '';
  if (liveEntry?.avatarSource === 'google' && liveEntry.photoUrl) return liveEntry.photoUrl;
  if (fallbackSource === 'preset') return '';
  return fallbackPhotoUrl || '';
}

export type ChatChannelTab = 'world' | 'team' | 'friends';

const QUICK_CHAT_PRESETS = ['Help!', 'Follow me', 'Good job!', 'Stay together'] as const;
const QUICK_EMOJIS = ['🔥', '⚡', '👍', '👑', '🚨', '🏁', '💪', '😎'] as const;

interface LobbyChatPanelProps {
  messages: LobbyChatMessage[];
  save: PersistentSaveData;
  authUser: User | null;
  chatError: string | null;
  sending: boolean;
  muted?: boolean;
  inviteRoomsByCode?: Record<string, InviteRoomRecord>;
  leaderboardEntries?: DailyLeaderboardRow[];
  friends?: FriendEntry[];
  hostedRoomCode?: string | null;
  inviteBusy?: boolean;
  inviteFeedback?: string | null;
  onToggleMute?: () => void;
  onSendMessage: (text: string) => Promise<void> | void;
  onCreate1v1Invite?: (channelTab: ChatChannelTab) => Promise<void> | void;
  onJoin1v1Room?: (roomCode: string) => Promise<void> | void;
  onCancelHostedRoom?: (roomCode: string) => Promise<void> | void;
  onAddFriend?: (entry: Partial<FriendEntry> & { friendName: string }) => void;
  onSignIn: () => void;
  onClose: () => void;
}

function estimateRunnerLevel(uid: string, selfUid: string, selfLevel: number): number {
  if (uid === selfUid) return selfLevel;
  let hash = 0;
  for (let i = 0; i < uid.length; i++) {
    hash = (hash * 31 + uid.charCodeAt(i)) >>> 0;
  }
  return 1 + (hash % 36);
}

function isAlertMessage(text: string): boolean {
  const lower = text.toLowerCase();
  return (
    text.includes('🚨') ||
    lower.includes('help!') ||
    lower.includes('backup') ||
    lower.includes('alert') ||
    lower.includes('danger')
  );
}

function formatCountdownSec(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function LobbyChatPanel({
  messages,
  save,
  authUser,
  chatError,
  sending,
  muted = false,
  inviteRoomsByCode = {},
  leaderboardEntries = [],
  friends = [],
  hostedRoomCode = null,
  inviteBusy = false,
  inviteFeedback = null,
  onToggleMute,
  onSendMessage,
  onCreate1v1Invite,
  onJoin1v1Room,
  onCancelHostedRoom,
  onAddFriend,
  onSignIn,
  onClose,
}: LobbyChatPanelProps) {
  const liveVisualByUid = useMemo(() => {
    const map = new Map<string, LiveVisualEntry>();
    for (const room of Object.values(inviteRoomsByCode)) {
      if (!room) continue;
      if (room.hostUid && (room.hostEquippedAvatarId || room.hostEquippedAvatarFrameId)) {
        map.set(room.hostUid, {
          avatarId: room.hostEquippedAvatarId,
          frameId: room.hostEquippedAvatarFrameId,
          photoUrl: room.hostPhotoUrl,
          avatarSource: room.hostAvatarSource,
        });
      }
      if (room.guestUid && (room.guestEquippedAvatarId || room.guestEquippedAvatarFrameId)) {
        map.set(room.guestUid, {
          avatarId: room.guestEquippedAvatarId,
          frameId: room.guestEquippedAvatarFrameId,
          photoUrl: room.guestPhotoUrl,
          avatarSource: room.guestAvatarSource,
        });
      }
    }
    // Live leaderboard entries (subscribed via onSnapshot) take highest priority for real-time equip sync!
    for (const row of leaderboardEntries) {
      if (!row?.uid) continue;
      if (row.equippedAvatarId || row.equippedAvatarFrameId || row.avatarSource) {
        map.set(row.uid, {
          avatarId: row.equippedAvatarId,
          frameId: row.equippedAvatarFrameId,
          photoUrl: row.photoUrl,
          avatarSource: row.avatarSource,
        });
      }
    }
    return map;
  }, [inviteRoomsByCode, leaderboardEntries]);

  const [draft, setDraft] = useState('');
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [joiningRoomCode, setJoiningRoomCode] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ChatChannelTab>('world');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [friendInviteEnabled, setFriendInviteEnabled] = useState<boolean>(() => {
    try {
      const stored = window.localStorage.getItem('rgm_chat_friend_invites_enabled');
      return stored === null ? true : stored !== '0';
    } catch {
      return true;
    }
  });
  const [nowMs, setNowMs] = useState(() => Date.now());
  const listRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const isVerifiedGoogle = Boolean(authUser?.emailVerified);
  const selfUid = authUser?.uid ?? 'local_guest';
  const selfLevel = computeLevelProgress(save.totalDistance).level;

  const toggleFriendInviteMode = () => {
    setFriendInviteEnabled((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('rgm_chat_friend_invites_enabled', next ? '1' : '0');
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  };

  // Live 1-second tick so invite cards automatically transition to EXPIRED at 3 minutes
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const activeInviteMessages = useMemo(
    () =>
      filterVisibleChatMessages(messages, inviteRoomsByCode, nowMs).filter((msg) =>
        Boolean(extractInviteRoomCodeFromMessage(msg)),
      ),
    [inviteRoomsByCode, messages, nowMs],
  );

  const joinableFriendInvitesCount = useMemo(
    () =>
      activeInviteMessages.filter((msg) => {
        const code = extractInviteRoomCodeFromMessage(msg);
        if (!code) return false;
        const cardState = computeInviteCardUiState({
          room: inviteRoomsByCode[code] ?? null,
          messageCreatedAtMs: msg.createdAtMs,
          hostUid: msg.uid,
          selfUid,
          nowMs,
        });
        return cardState.status === 'joinable';
      }).length,
    [activeInviteMessages, inviteRoomsByCode, nowMs, selfUid],
  );

  const visibleMessages = useMemo(() => {
    const activeOnly = filterVisibleChatMessages(messages, inviteRoomsByCode, nowMs);
    if (activeTab === 'friends') {
      if (!friendInviteEnabled) return [];
      return activeOnly.filter((msg) => Boolean(extractInviteRoomCodeFromMessage(msg)));
    }
    const chatOnly = activeOnly.filter((msg) => !extractInviteRoomCodeFromMessage(msg));
    if (activeTab === 'team') {
      return chatOnly.filter((msg) => msg.uid === selfUid || msg.text.includes('[TEAM]'));
    }
    return chatOnly;
  }, [activeTab, friendInviteEnabled, inviteRoomsByCode, messages, nowMs, selfUid]);

  useEffect(() => {
    const el = listRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [visibleMessages.length, activeTab]);

  const sendPayload = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || sending) return;
    setShowEmojiPicker(false);
    const tagged = activeTab === 'team' && !trimmed.startsWith('[TEAM]') ? `[TEAM] ${trimmed}` : trimmed;
    await onSendMessage(tagged);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || sending) return;
    setDraft('');
    await sendPayload(trimmed);
  };

  const handleQuickPreset = (preset: string) => {
    if (sending) return;
    void sendPayload(preset);
  };

  const handleEmojiAppend = (emoji: string) => {
    setDraft((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}${emoji}`.slice(0, MAX_CHAT_MESSAGE_LENGTH));
    inputRef.current?.focus();
  };

  const handleJoinCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeRoomCode(roomCodeInput);
    if (!isValidInviteRoomCode(normalized) || !onJoin1v1Room || inviteBusy) return;
    setJoiningRoomCode(normalized);
    try {
      await onJoin1v1Room(normalized);
      setRoomCodeInput('');
    } finally {
      setJoiningRoomCode(null);
    }
  };

  const handleCardJoinClick = async (roomCode: string) => {
    if (!onJoin1v1Room || inviteBusy || joiningRoomCode) return;
    setJoiningRoomCode(roomCode);
    try {
      await onJoin1v1Room(roomCode);
    } finally {
      setJoiningRoomCode(null);
    }
  };

  const activeHostedRoom = hostedRoomCode ? inviteRoomsByCode[hostedRoomCode] : null;
  const hostedCardState =
    hostedRoomCode && activeHostedRoom
      ? computeInviteCardUiState({
          room: activeHostedRoom,
          messageCreatedAtMs: activeHostedRoom.createdAtMs,
          hostUid: activeHostedRoom.hostUid,
          selfUid,
          nowMs,
        })
      : null;

  return (
    <section
      data-testid="lobby-chat-drawer"
      role="dialog"
      aria-modal="true"
      aria-label="Chat Communications"
      className="fixed inset-0 z-50 pointer-events-auto flex flex-col items-center justify-between bg-[#040a18] overflow-hidden"
    >
      {/* Immersive Cyber-City Street Backdrop */}
      <div aria-hidden="true" className="fixed inset-0 z-0 pointer-events-none">
        <img
          src="./assets/aistudio/Gemini_Generated_Image_argaqdargaqdarga_764fcfeb.png"
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-35 scale-105 select-none"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(4,10,24,0.9) 0%, rgba(6,15,34,0.74) 36%, rgba(5,12,28,0.88) 76%, rgba(3,8,20,0.98) 100%)',
          }}
        />
      </div>

      {/* Main Centered Chat Communications Container */}
      <div className="relative z-10 w-full max-w-2xl h-full flex flex-col px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(2.75rem,calc(env(safe-area-inset-bottom)+1.25rem))] sm:px-5 sm:pt-4 sm:pb-3 gap-2.5 overflow-hidden">
        {/* Top Metallic Header + Right Stacked Close & Mute Buttons */}
        <header className="relative flex items-center justify-center pt-0.5 pb-1 shrink-0 min-h-[76px] sm:min-h-[84px]">
          <div className="flex flex-col items-center text-center leading-none px-12">
            <span className="text-3xl sm:text-4xl font-black uppercase tracking-[0.1em] bg-gradient-to-b from-white via-slate-100 to-slate-400 bg-clip-text text-transparent drop-shadow-[0_4px_12px_rgba(0,0,0,0.95)]">
              CHAT
            </span>
            <h2 className="mt-0.5 text-xl sm:text-3xl font-black uppercase tracking-[0.08em] bg-gradient-to-b from-white via-slate-200 to-slate-400 bg-clip-text text-transparent drop-shadow-[0_4px_12px_rgba(0,0,0,0.95)]">
              COMMUNICATIONS
            </h2>
            <span
              data-testid="chat-auto-clear-hint"
              className="mt-1 text-[10px] font-bold uppercase tracking-[0.14em] text-cyan-200/75 whitespace-nowrap"
            >
              Auto-clears every 24h · Live sync
            </span>
          </div>

          <div className="absolute right-0 top-0 flex flex-col gap-1.5">
            <button
              type="button"
              aria-label="Close Chat"
              data-testid="close-chat-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onClose();
              }}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#0b1834]/95 hover:bg-[#142852] border-2 border-cyan-400/55 text-white flex items-center justify-center cursor-pointer shadow-[0_0_14px_rgba(34,211,238,0.22)]"
            >
              <X className="w-5 h-5" />
            </button>

            {onToggleMute && (
              <button
                type="button"
                aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
                data-testid="chat-mute-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleMute();
                }}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#0b1834]/95 hover:bg-[#142852] border-2 border-cyan-400/45 text-slate-200 hover:text-white flex items-center justify-center cursor-pointer shadow-[0_0_12px_rgba(0,0,0,0.55)]"
              >
                {muted ? <VolumeX className="w-4 h-4 text-rose-300" /> : <Volume2 className="w-4 h-4 text-cyan-300" />}
              </button>
            )}
          </div>
        </header>

        {/* Channel Tabs: WORLD | TEAM | FRIENDS */}
        <div
          role="tablist"
          aria-label="Chat Channels"
          className="grid grid-cols-3 gap-2 shrink-0 pb-1 border-b border-cyan-400/35"
        >
          {(
            [
              { id: 'world', label: 'WORLD' },
              { id: 'team', label: 'TEAM' },
              {
                id: 'friends',
                label:
                  activeInviteMessages.length > 0
                    ? `FRIENDS (${activeInviteMessages.length})`
                    : 'FRIENDS',
              },
            ] as const
          ).map((tabItem) => {
            const active = activeTab === tabItem.id;
            return (
              <button
                key={tabItem.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`chat-tab-${tabItem.id}`}
                onClick={() => {
                  setActiveTab(tabItem.id);
                  if (tabItem.id === 'friends') setShowEmojiPicker(false);
                }}
                className={`relative py-2 px-2 rounded-xl font-black uppercase tracking-[0.09em] text-xs sm:text-sm transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-b from-sky-500/85 via-cyan-600/80 to-blue-900/95 border-2 border-cyan-300 text-white shadow-[0_0_18px_rgba(34,211,238,0.48),inset_0_1px_0_rgba(255,255,255,0.45)]'
                    : 'bg-[#081328]/90 hover:bg-[#0e1f3f]/95 border border-cyan-500/35 text-slate-300 hover:text-white'
                }`}
              >
                <span className="truncate block">{tabItem.label}</span>
                {tabItem.id === 'friends' && joinableFriendInvitesCount > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-amber-400 border border-amber-100 shadow-[0_0_8px_rgba(251,191,36,0.85)]"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Dedicated Friend Invite-to-Play Controls (Friends Tab Only) + Active Hosted Room Banner */}
        {(activeTab === 'friends' || (hostedRoomCode && hostedCardState?.status === 'host_waiting')) && (
          <div className="flex flex-col gap-1.5 shrink-0">
            {activeTab === 'friends' && (
              <div
                data-testid="chat-friend-invite-bar"
                className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-[#07152e]/95 border border-cyan-400/55 shadow-[0_4px_16px_rgba(0,0,0,0.45)]"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-cyan-500/15 border border-cyan-400/50 flex items-center justify-center shrink-0">
                    <UserPlus className="w-3.5 h-3.5 text-cyan-300" />
                  </div>
                  <div className="min-w-0 flex flex-col leading-tight">
                    <span className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-white truncate">
                      Friend Invite to Play
                    </span>
                    <span className="text-[9px] sm:text-[10px] font-semibold text-cyan-200/80 truncate">
                      {friendInviteEnabled
                        ? 'Send or accept 1v1 invites to start a match'
                        : 'Paused · Toggle ON to send or accept play invites'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={friendInviteEnabled}
                    aria-label="Toggle Friend Invite to Play"
                    data-testid="chat-friend-invite-toggle"
                    onClick={toggleFriendInviteMode}
                    className={`relative inline-flex items-center w-12 h-7 rounded-full border transition-colors cursor-pointer shrink-0 ${
                      friendInviteEnabled
                        ? 'bg-cyan-500/90 border-cyan-200'
                        : 'bg-slate-800 border-slate-600'
                    }`}
                  >
                    <span
                      className={`inline-block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                        friendInviteEnabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'friends' && friendInviteEnabled && (
              <form
                onSubmit={(e) => void handleJoinCodeSubmit(e)}
                data-testid="chat-enter-code-bar"
                className="flex items-center gap-1.5 sm:gap-2 px-2.5 py-1.5 rounded-xl bg-[#07142b]/92 border border-cyan-400/45 shadow-[0_4px_14px_rgba(0,0,0,0.4)]"
              >
                <div className="flex items-center gap-1.5 text-cyan-300 shrink-0">
                  <Hash className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider whitespace-nowrap">
                    ENTER CODE
                  </span>
                </div>
                <input
                  type="text"
                  data-testid="chat-room-code-input"
                  value={roomCodeInput}
                  maxLength={6}
                  onChange={(e) => setRoomCodeInput(normalizeRoomCode(e.target.value))}
                  placeholder="RGM492"
                  aria-label="Enter 6-character 1v1 room code"
                  className="flex-1 min-w-0 px-2.5 py-1 rounded-lg bg-[#040c1d]/95 border border-cyan-500/45 focus:border-amber-300 text-xs sm:text-sm font-black font-mono uppercase tracking-[0.2em] text-amber-200 placeholder:text-slate-500 focus:outline-none"
                />
                <button
                  type="submit"
                  data-testid="chat-join-code-btn"
                  disabled={
                    !isValidInviteRoomCode(roomCodeInput) ||
                    inviteBusy ||
                    Boolean(joiningRoomCode)
                  }
                  className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-cyan-400 via-sky-400 to-amber-300 hover:from-cyan-300 hover:to-amber-200 disabled:opacity-45 text-slate-950 font-black text-[10px] sm:text-xs uppercase tracking-wider shrink-0 cursor-pointer active:scale-95 transition-all whitespace-nowrap"
                >
                  {joiningRoomCode && joiningRoomCode === roomCodeInput ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    'ACCEPT & PLAY'
                  )}
                </button>
              </form>
            )}

            {hostedRoomCode && hostedCardState?.status === 'host_waiting' && (
              <div
                data-testid="chat-hosted-room-banner"
                className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-gradient-to-r from-cyan-950/92 via-[#0a1d3d]/94 to-amber-950/75 border border-amber-300/65"
              >
                <div className="flex items-center gap-2 min-w-0 text-[10px] sm:text-xs font-extrabold uppercase tracking-wide text-cyan-100">
                  <Swords className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span className="truncate">
                    1V1 INVITE LIVE · ROOM{' '}
                    <strong className="text-amber-300 font-mono tracking-widest">
                      {hostedRoomCode}
                    </strong>{' '}
                    · {formatCountdownSec(hostedCardState.remainingSec)}
                  </span>
                </div>
                {onCancelHostedRoom && (
                  <button
                    type="button"
                    data-testid="chat-cancel-hosted-btn"
                    onClick={() => void onCancelHostedRoom(hostedRoomCode)}
                    className="px-2.5 py-1 rounded-md bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/60 text-rose-200 text-[10px] font-black uppercase tracking-wider shrink-0 cursor-pointer"
                  >
                    CANCEL
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Scrollable Glowing Neon Message Cards / Friend Invite Cards */}
        <div
          ref={listRef}
          data-testid="chat-messages-list"
          className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-2.5 pr-0.5 py-0.5"
        >
          {visibleMessages.length === 0 ? (
            <div className="my-auto rounded-2xl bg-[#081326]/90 border-2 border-cyan-400/45 px-5 py-7 flex flex-col items-center justify-center text-center gap-2 shadow-[0_0_20px_rgba(34,211,238,0.14)]">
              {activeTab === 'friends' ? (
                <Swords className="w-8 h-8 text-amber-300/90" />
              ) : (
                <MessageSquare className="w-8 h-8 text-cyan-300/80" />
              )}
              <p className="text-sm sm:text-base font-black uppercase tracking-wider text-white">
                {activeTab === 'world'
                  ? 'WORLD COMMS CHANNEL OPEN'
                  : activeTab === 'team'
                    ? 'TEAM COMMS READY'
                    : friendInviteEnabled
                      ? 'INVITE FRIENDS TO PLAY 1V1'
                      : 'FRIEND PLAY INVITES PAUSED'}
              </p>
              <p className="text-xs sm:text-sm font-medium text-slate-300 max-w-sm">
                {activeTab === 'friends'
                  ? friendInviteEnabled
                    ? 'Tap Invite Friend to Play below to post a 1v1 match card, or enter a 6-character room code above.'
                    : 'Turn on the Friend Invite to Play toggle above to create or accept 1v1 match invitations.'
                  : 'Send a message or tap a quick preset below to chat with other runners.'}
              </p>
            </div>
          ) : (
            visibleMessages.map((msg) => {
              const isSelf =
                Boolean(authUser && msg.uid === authUser.uid) ||
                (!authUser && msg.uid === 'local_guest');
              const inviteCode = extractInviteRoomCodeFromMessage(msg);
              const displayLevel =
                msg.hostLevel ?? estimateRunnerLevel(msg.uid, selfUid, selfLevel);
              const cleanText = msg.text.replace(/^\[TEAM\]\s*/i, '');

              // Glowing Interactive 1v1 Challenge Card
              if (inviteCode) {
                const roomDoc = inviteRoomsByCode[inviteCode] ?? null;
                const cardUi = computeInviteCardUiState({
                  room: roomDoc,
                  messageCreatedAtMs: msg.createdAtMs,
                  hostUid: msg.uid,
                  selfUid,
                  nowMs,
                });
                const isJoiningThis = joiningRoomCode === inviteCode;
                const isActiveChallenge =
                  cardUi.status === 'joinable' || cardUi.status === 'host_waiting';

                return (
                  <article
                    key={msg.messageId}
                    data-testid="chat-invite-card"
                    data-room-code={inviteCode}
                    className={`relative flex flex-col gap-2 rounded-2xl border-2 px-3 py-2.5 backdrop-blur-md transition-all ${
                      isActiveChallenge
                        ? 'bg-gradient-to-r from-[#07213e]/95 via-[#0d1c3d]/96 to-[#241b0b]/94 border-cyan-300/95 ring-1 ring-amber-300/45 shadow-[0_0_24px_rgba(34,211,238,0.34),inset_0_1px_0_rgba(254,240,138,0.35)]'
                        : 'bg-[#091224]/90 border-slate-600/80 opacity-85'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="relative shrink-0">
                        {isSelf && (
                          <span
                            aria-hidden="true"
                            className="absolute -top-2.5 -left-2 z-10 pointer-events-none drop-shadow-[0_2px_6px_rgba(250,204,21,0.9)]"
                          >
                            <Crown className="w-4 h-4 text-amber-300 fill-amber-400 -rotate-12" />
                          </span>
                        )}
                        {(() => {
                          const liveEntry = liveVisualByUid.get(msg.uid);
                          const visual = resolveCommunityAvatarAndFrame(
                            msg.uid || msg.senderName,
                            isSelf,
                            save,
                            liveEntry,
                            msg.senderEquippedAvatarId || roomDoc?.hostEquippedAvatarId,
                            msg.senderEquippedAvatarFrameId || roomDoc?.hostEquippedAvatarFrameId,
                          );
                          return (
                            <PlayerAvatarSvg
                              className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl"
                              avatarStyle={msg.senderAvatarId}
                              avatarId={visual.avatarId}
                              frameId={visual.frameId}
                              photoUrl={resolveLivePhotoUrl(
                                isSelf,
                                save,
                                liveEntry,
                                msg.senderPhotoUrl,
                                msg.senderAvatarSource,
                              )}
                            />
                          );
                        })()}
                      </div>

                      <div className="min-w-0 flex-1 flex flex-col leading-tight">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-400/20 border border-amber-300/70 text-amber-200 text-[9px] sm:text-[10px] font-black uppercase tracking-wider">
                            <Swords className="w-3 h-3" />
                            <span>1V1 DUEL</span>
                          </span>
                          <span className="text-xs sm:text-sm font-black uppercase tracking-wide text-white truncate max-w-[140px]">
                            {msg.senderName}
                          </span>
                          <span className="text-[10px] sm:text-xs font-extrabold text-amber-300">
                            [LVL {displayLevel}]
                          </span>
                          <HardAchievementBadgeStrip
                            metrics={
                              isSelf
                                ? {
                                    level: selfLevel,
                                    bestDistance: save.bestDistance,
                                    totalDistance: save.totalDistance,
                                    matchesWon: save.matchesWon,
                                  }
                                : {
                                    level: displayLevel,
                                    bestDistance: displayLevel * 220,
                                  }
                            }
                            size="xs"
                          />
                          <span className="ml-auto text-[10px] sm:text-xs font-bold text-slate-300/80 tabular-nums shrink-0">
                            {formatChatTimestamp(msg.createdAtMs)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs sm:text-sm font-bold text-cyan-50 leading-snug break-words">
                          {cleanText}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-cyan-400/25 flex-wrap">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-lg bg-[#040d20] border border-cyan-300/75 font-mono text-xs sm:text-sm font-black tracking-[0.2em] text-amber-300">
                          {inviteCode}
                        </span>
                        {isActiveChallenge && (
                          <span className="inline-flex items-center gap-1 text-[10px] sm:text-xs font-bold text-cyan-200/90 tabular-nums">
                            <Clock className="w-3 h-3 text-cyan-300" />
                            <span>{formatCountdownSec(cardUi.remainingSec)}</span>
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap justify-end">
                        {!isSelf && onAddFriend && (() => {
                          const isAlreadyFriend = isFriendInList(friends, msg.uid || msg.senderName);
                          return (
                            <button
                              type="button"
                              data-testid="chat-add-friend-btn"
                              disabled={isAlreadyFriend}
                              onClick={() =>
                                onAddFriend({
                                  friendUid: msg.uid,
                                  friendName: msg.senderName,
                                  avatarId: msg.senderAvatarId,
                                  photoUrl: msg.senderAvatarSource === 'preset' ? '' : msg.senderPhotoUrl,
                                  avatarSource: msg.senderAvatarSource,
                                  equippedAvatarId: msg.senderEquippedAvatarId || roomDoc?.hostEquippedAvatarId,
                                  equippedAvatarFrameId: msg.senderEquippedAvatarFrameId || roomDoc?.hostEquippedAvatarFrameId,
                                  level: displayLevel,
                                })
                              }
                              className={`px-2 py-1.5 rounded-xl border text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                                isAlreadyFriend
                                  ? 'bg-emerald-950/70 border-emerald-400/50 text-emerald-300 cursor-default'
                                  : 'bg-cyan-500/15 hover:bg-cyan-400/30 border-cyan-300/60 text-cyan-200 cursor-pointer'
                              }`}
                            >
                              {isAlreadyFriend ? <Check className="w-3 h-3" /> : <UserPlus className="w-3 h-3" />}
                              <span>{isAlreadyFriend ? 'Friend' : 'Add'}</span>
                            </button>
                          );
                        })()}
                        {cardUi.status === 'host_waiting' && onCancelHostedRoom && (
                          <button
                            type="button"
                            onClick={() => void onCancelHostedRoom(inviteCode)}
                            className="px-2.5 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 border border-rose-400/60 text-rose-200 font-black text-[10px] sm:text-xs uppercase tracking-wider cursor-pointer"
                          >
                            Cancel
                          </button>
                        )}
                        <button
                          type="button"
                          data-testid="chat-invite-join-btn"
                          disabled={cardUi.disabled || inviteBusy || Boolean(joiningRoomCode)}
                          onClick={() => void handleCardJoinClick(inviteCode)}
                          className={`px-3.5 py-1.5 rounded-xl font-black text-[11px] sm:text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shrink-0 transition-all ${
                            cardUi.status === 'joinable'
                              ? 'bg-gradient-to-r from-emerald-400 via-cyan-300 to-amber-300 hover:from-emerald-300 hover:to-amber-200 text-slate-950 border border-white/80 shadow-[0_0_16px_rgba(34,211,238,0.45)] cursor-pointer active:scale-95'
                              : cardUi.status === 'host_waiting'
                                ? 'bg-cyan-950/80 border border-cyan-400/55 text-cyan-200 cursor-not-allowed'
                                : cardUi.status === 'match_started'
                                  ? 'bg-emerald-950/75 border border-emerald-400/45 text-emerald-300 cursor-not-allowed'
                                  : 'bg-slate-800/85 border border-slate-600 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          {isJoiningThis ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <>
                              {cardUi.status === 'joinable' && <Check className="w-3.5 h-3.5" />}
                              <span>
                                {cardUi.status === 'joinable'
                                  ? 'ACCEPT & PLAY 1V1'
                                  : cardUi.status === 'host_waiting'
                                    ? 'WAITING FOR ACCEPT'
                                    : cardUi.buttonLabel}
                              </span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              }

              const isAlert = !isSelf && isAlertMessage(msg.text);
              const cardStyle = isSelf
                ? 'bg-gradient-to-r from-[#241c12]/94 via-[#14172a]/95 to-[#0b1326]/95 border-amber-400/90 shadow-[0_0_18px_rgba(251,191,36,0.28),inset_0_1px_0_rgba(254,240,138,0.3)]'
                : isAlert
                  ? 'bg-gradient-to-r from-[#2a1019]/94 via-[#171225]/95 to-[#0c1224]/95 border-rose-500/85 shadow-[0_0_18px_rgba(244,63,94,0.28),inset_0_1px_0_rgba(253,164,175,0.24)]'
                  : 'bg-gradient-to-r from-[#0a1b34]/94 via-[#09152b]/95 to-[#081226]/95 border-cyan-400/75 shadow-[0_0_16px_rgba(34,211,238,0.2),inset_0_1px_0_rgba(165,243,252,0.2)]';

              const avatarBorder = isSelf
                ? 'border-amber-300/90'
                : isAlert
                  ? 'border-rose-400/90'
                  : 'border-cyan-300/80';

              return (
                <article
                  key={msg.messageId}
                  data-testid="chat-message-item"
                  className={`relative flex items-center gap-3 rounded-2xl border-2 px-2.5 py-2 sm:px-3 sm:py-2.5 ${cardStyle}`}
                >
                  {/* Framed Square Runner Avatar + Floating Gold Crown for YOU */}
                  <div className="relative shrink-0">
                    {isSelf && (
                      <span
                        aria-hidden="true"
                        className="absolute -top-3 -left-2 z-10 pointer-events-none drop-shadow-[0_2px_6px_rgba(250,204,21,0.9)]"
                      >
                        <Crown className="w-5 h-5 text-amber-300 fill-amber-400 -rotate-12" />
                      </span>
                    )}
                    {(() => {
                      const liveEntry = liveVisualByUid.get(msg.uid);
                      const visual = resolveCommunityAvatarAndFrame(
                        msg.uid || msg.senderName,
                        isSelf,
                        save,
                        liveEntry,
                        msg.senderEquippedAvatarId,
                        msg.senderEquippedAvatarFrameId,
                      );
                      return (
                        <PlayerAvatarSvg
                          className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl"
                          avatarStyle={msg.senderAvatarId}
                          avatarId={visual.avatarId}
                          frameId={visual.frameId}
                          photoUrl={resolveLivePhotoUrl(
                            isSelf,
                            save,
                            liveEntry,
                            msg.senderPhotoUrl,
                            msg.senderAvatarSource,
                          )}
                        />
                      );
                    })()}
                  </div>

                  {/* Sender Header Row + Crisp Message Text */}
                  <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                    <div className="flex items-center gap-1.5 flex-wrap leading-tight">
                      <span
                        className={`text-sm sm:text-base font-black uppercase tracking-wide truncate max-w-[165px] sm:max-w-[230px] ${
                          isSelf ? 'text-amber-300' : 'text-white'
                        }`}
                      >
                        {msg.senderName}
                      </span>
                      {isSelf && (
                        <span className="text-xs sm:text-sm font-black uppercase tracking-wide text-cyan-300">
                          [YOU]
                        </span>
                      )}
                      <span className="text-[11px] sm:text-xs font-extrabold uppercase tracking-wide text-amber-300/95">
                        [LVL {displayLevel}]
                      </span>
                      <HardAchievementBadgeStrip
                        metrics={
                          isSelf
                            ? {
                                level: selfLevel,
                                bestDistance: save.bestDistance,
                                totalDistance: save.totalDistance,
                                matchesWon: save.matchesWon,
                              }
                            : {
                                level: displayLevel,
                                bestDistance: displayLevel * 220,
                              }
                        }
                        size="xs"
                      />
                      <span className="ml-auto text-[11px] sm:text-xs font-bold text-slate-300/80 tabular-nums shrink-0">
                        {formatChatTimestamp(msg.createdAtMs)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm sm:text-[15px] font-semibold text-white leading-snug break-words min-w-0 flex-1">
                        {cleanText}
                      </p>
                      {!isSelf && (
                        <div className="flex items-center gap-1 shrink-0">
                          {onAddFriend && (() => {
                            const isAlreadyFriend = isFriendInList(friends, msg.uid || msg.senderName);
                            return (
                              <button
                                type="button"
                                data-testid="chat-add-friend-btn"
                                disabled={isAlreadyFriend}
                                onClick={() =>
                                  onAddFriend({
                                    friendUid: msg.uid,
                                    friendName: msg.senderName,
                                    avatarId: msg.senderAvatarId,
                                    photoUrl: msg.senderAvatarSource === 'preset' ? '' : msg.senderPhotoUrl,
                                    avatarSource: msg.senderAvatarSource,
                                    equippedAvatarId: msg.senderEquippedAvatarId,
                                    equippedAvatarFrameId: msg.senderEquippedAvatarFrameId,
                                    level: displayLevel,
                                  })
                                }
                                className={`px-2 py-1 rounded-lg border font-black text-[10px] uppercase tracking-wider inline-flex items-center gap-1 whitespace-nowrap ${
                                  isAlreadyFriend
                                    ? 'bg-emerald-950/65 border-emerald-400/45 text-emerald-300 cursor-default'
                                    : 'bg-white/10 hover:bg-cyan-400/25 border-cyan-300/50 text-cyan-200 cursor-pointer'
                                }`}
                              >
                                {isAlreadyFriend ? <Check className="w-3 h-3" /> : <UserPlus className="w-3 h-3" />}
                                <span>{isAlreadyFriend ? 'Friend' : 'Add'}</span>
                              </button>
                            );
                          })()}
                          {friendInviteEnabled && onCreate1v1Invite && (
                            <button
                              type="button"
                              data-testid="chat-player-invite-btn"
                              disabled={inviteBusy || sending}
                              onClick={() => {
                                setActiveTab('friends');
                                setShowEmojiPicker(false);
                                void onCreate1v1Invite('friends');
                              }}
                              className="px-2 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-400/30 border border-cyan-300/70 text-cyan-200 font-black text-[10px] uppercase tracking-wider flex items-center gap-1 shrink-0 cursor-pointer active:scale-95 transition-transform"
                            >
                              <Swords className="w-3 h-3" />
                              <span>1v1</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>

        {/* Compact Google Live-Sync Bar (only when not signed in & outside CrazyGames) */}
        {!isVerifiedGoogle && !isCrazyGamesHosted() && (
          <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[#0d1c36]/90 border border-amber-400/45 shrink-0">
            <span className="text-[11px] font-semibold text-amber-200 leading-tight truncate">
              Sign in with Google for live cross-player sync.
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onSignIn();
              }}
              className="px-2.5 py-1 rounded-lg bg-white hover:bg-cyan-50 text-slate-950 text-[10px] font-black uppercase tracking-wide flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <GoogleMarkSvg className="w-3 h-3" />
              <span>Google</span>
            </button>
          </div>
        )}

        {(chatError || inviteFeedback) && (
          <p
            data-testid="chat-invite-feedback"
            className={`text-[11px] font-bold px-2 shrink-0 ${
              chatError ? 'text-rose-300' : 'text-cyan-200'
            }`}
          >
            {chatError || inviteFeedback}
          </p>
        )}

        {activeTab === 'friends' ? (
          /* Dedicated Friend Invite-to-Play Primary Action Bar (No Chat Composer) */
          <div
            data-testid="friends-invite-action-bar"
            className="flex items-center gap-2 shrink-0"
          >
            {onCreate1v1Invite && (
              <button
                type="button"
                data-testid="chat-1v1-invite-btn"
                disabled={!friendInviteEnabled || inviteBusy || sending}
                aria-label="Invite Friend to Play 1v1"
                onClick={() => void onCreate1v1Invite('friends')}
                className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-cyan-400 via-sky-400 to-amber-300 hover:from-cyan-300 hover:to-amber-200 disabled:opacity-45 border-2 border-white/85 text-slate-950 font-black text-xs sm:text-sm uppercase tracking-[0.12em] flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_24px_rgba(34,211,238,0.42)] active:scale-[0.99] transition-all whitespace-nowrap"
              >
                {inviteBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <Swords className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                    <span>INVITE FRIEND TO PLAY 1V1</span>
                  </>
                )}
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Quick-Chat Speech-Bubble Preset Bar */}
            <div className="grid grid-cols-[0.76fr_1.02fr_0.98fr_1.24fr] gap-1 sm:gap-2 shrink-0" data-testid="chat-quick-presets">
              {QUICK_CHAT_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={sending}
                  onClick={() => handleQuickPreset(preset)}
                  className="relative px-1 sm:px-2 py-1.5 rounded-lg bg-[#081832]/92 hover:bg-[#102a54] border border-cyan-400/60 text-white text-[10px] sm:text-xs font-bold tracking-tight whitespace-nowrap cursor-pointer shadow-[0_0_10px_rgba(34,211,238,0.16)] active:scale-95 transition-transform"
                >
                  &ldquo;{preset}&rdquo;
                </button>
              ))}
            </div>

            {/* Optional Inline Emoji Bar */}
            {showEmojiPicker && (
              <div className="flex items-center justify-between gap-1 px-2.5 py-1.5 rounded-xl bg-[#091833]/95 border border-cyan-400/60 shrink-0">
                {QUICK_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => handleEmojiAppend(emoji)}
                    className="w-8 h-8 rounded-lg hover:bg-cyan-500/25 flex items-center justify-center text-base cursor-pointer"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}

            {/* Bottom Cyber-Framed Input Composer + Tall Glowing SEND Button */}
            <form onSubmit={(e) => void handleSubmit(e)} className="flex items-stretch gap-1.5 sm:gap-2 shrink-0">
              <div className="flex-1 min-w-0 rounded-2xl bg-[#07152c]/95 border-2 border-cyan-400/80 shadow-[0_0_18px_rgba(34,211,238,0.22),inset_0_1px_0_rgba(165,243,252,0.25)] px-3 pt-2 pb-1.5 flex flex-col gap-1.5">
                <input
                  ref={inputRef}
                  type="text"
                  data-testid="chat-message-input"
                  value={draft}
                  maxLength={MAX_CHAT_MESSAGE_LENGTH}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Type a message here..."
                  className="w-full bg-transparent text-sm sm:text-base font-medium text-white placeholder:text-slate-400/80 focus:outline-none"
                />
                <div className="flex items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    aria-label="Insert Emoji"
                    data-testid="chat-emoji-btn"
                    onClick={() => setShowEmojiPicker((v) => !v)}
                    className={`w-7 h-7 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                      showEmojiPicker
                        ? 'bg-amber-400 border-amber-200 text-slate-950'
                        : 'bg-[#0d2244] hover:bg-[#153463] border-cyan-400/60 text-amber-300'
                    }`}
                  >
                    <Smile className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <button
                type="submit"
                data-testid="chat-send-btn"
                disabled={sending || !draft.trim()}
                aria-label="Send Message"
                className="px-3.5 sm:px-5 rounded-2xl bg-gradient-to-b from-sky-400 via-cyan-600 to-blue-800 hover:from-sky-300 hover:via-cyan-500 hover:to-blue-700 disabled:opacity-90 border-2 border-amber-300/95 text-white font-black text-sm sm:text-lg uppercase tracking-wider flex items-center justify-center gap-1.5 shrink-0 cursor-pointer shadow-[0_0_24px_rgba(34,211,238,0.5),inset_0_1px_0_rgba(255,255,255,0.55)] active:scale-95 transition-transform"
              >
                {sending ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <span>SEND</span>
                    <Send className="w-4 h-4 sm:w-5 sm:h-5 fill-cyan-200 text-cyan-100" />
                  </>
                )}
              </button>
            </form>
          </>
        )}

        {/* Clean Studio Footer */}
        <footer className="text-center text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400/80 shrink-0">
          © 2026 RGM STUDIO. ALL RIGHTS RESERVED.
        </footer>
      </div>
    </section>
  );
}

interface DailyLeaderboardModalProps {
  entries: DailyLeaderboardRow[];
  weeklyEntries?: DailyLeaderboardRow[];
  save: PersistentSaveData;
  todayDateKey: string;
  weekKey?: string;
  authUser: User | null;
  onSignIn: () => void;
  onClose: () => void;
}

function RgShieldBadgeSvg({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="rgLbMetal" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="50%" stopColor="#94a3b8" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
      </defs>
      <path
        d="M32 6 L54 16 L48 44 L32 58 L16 44 L10 16 Z"
        fill="#0b1328"
        stroke="url(#rgLbMetal)"
        strokeWidth="3.5"
      />
      <path
        d="M21 22 H33 C36 22 37 24 37 26.5 C37 29 35.5 30.5 33 31 L38 39 H32.5 L28 31.5 H25.5 V39 H21 Z M25.5 25.5 V28.5 H31.5 C32.5 28.5 33 27.9 33 27 C33 26.1 32.5 25.5 31.5 25.5 Z"
        fill="#e2e8f0"
      />
      <path
        d="M44 25 C41 25 39.5 27.2 39.5 30.5 C39.5 34 41 36 44 36 C45.8 36 47 35 47 33.2 H43.5 V30 H50.5 V38.5 H47.2 L46.8 36.8 C45.8 38.2 44.1 39.2 42.2 39.2 C37.8 39.2 35.2 35.6 35.2 30.6 C35.2 25.4 38.2 21.8 43.2 21.8 C46.4 21.8 49 23.3 50.2 25.8 L46.4 27.5 C45.8 26 45 25 44 25 Z"
        fill="#38bdf8"
      />
    </svg>
  );
}

function CyberRankCrestSvg({ rank }: { rank: number }) {
  const isElite = rank <= 5;
  return (
    <svg viewBox="0 0 36 36" className="w-7 h-7 sm:w-8 sm:h-8 shrink-0" aria-hidden="true">
      <path
        d="M18 3 L30 9 L27 25 L18 33 L9 25 L6 9 Z"
        fill="#0b152b"
        stroke={isElite ? '#cbd5e1' : '#94a3b8'}
        strokeWidth="1.8"
      />
      <path
        d="M11 12 L18 16 L25 12 L23 22 L18 26 L13 22 Z"
        fill={isElite ? '#e2e8f0' : '#94a3b8'}
        fillOpacity="0.9"
      />
      <circle cx="15" cy="17.5" r="1.4" fill="#0b152b" />
      <circle cx="21" cy="17.5" r="1.4" fill="#0b152b" />
      <path d="M15.5 22 H20.5" stroke="#0b152b" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

const DAILY_TROPHY_STYLE: Record<
  DailyTrophyTier,
  {
    rank: 1 | 2 | 3;
    label: string;
    textClass: string;
    glowClass: string;
    cupStops: [string, string, string, string];
    rimColor: string;
    baseColor: string;
    engravingColor: string;
  }
> = {
  gold: {
    rank: 1,
    label: 'Gold',
    textClass: 'text-amber-300',
    glowClass: 'drop-shadow-[0_0_8px_rgba(250,204,21,0.72)]',
    cupStops: ['#fef9c3', '#facc15', '#d97706', '#92400e'],
    rimColor: '#fef08a',
    baseColor: '#b45309',
    engravingColor: '#451a03',
  },
  silver: {
    rank: 2,
    label: 'Silver',
    textClass: 'text-slate-200',
    glowClass: 'drop-shadow-[0_0_8px_rgba(226,232,240,0.65)]',
    cupStops: ['#ffffff', '#e2e8f0', '#94a3b8', '#475569'],
    rimColor: '#f8fafc',
    baseColor: '#64748b',
    engravingColor: '#0f172a',
  },
  bronze: {
    rank: 3,
    label: 'Bronze',
    textClass: 'text-orange-300',
    glowClass: 'drop-shadow-[0_0_8px_rgba(234,140,68,0.65)]',
    cupStops: ['#ffedd5', '#f59e56', '#c25e1e', '#7c2d12'],
    rimColor: '#fed7aa',
    baseColor: '#9a3412',
    engravingColor: '#431407',
  },
};

function DailyTrophySvg({
  tier,
  className = 'w-5 h-5',
}: {
  tier: DailyTrophyTier;
  className?: string;
}) {
  const uid = useId();
  const metal = DAILY_TROPHY_STYLE[tier];
  const cupGradId = `trophy-cup-${tier}-${uid}`;
  const handleGradId = `trophy-handle-${tier}-${uid}`;

  return (
    <svg
      viewBox="0 0 36 36"
      className={`${className} ${metal.glowClass} shrink-0`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={cupGradId} x1="12%" y1="6%" x2="88%" y2="94%">
          <stop offset="0%" stopColor={metal.cupStops[0]} />
          <stop offset="38%" stopColor={metal.cupStops[1]} />
          <stop offset="76%" stopColor={metal.cupStops[2]} />
          <stop offset="100%" stopColor={metal.cupStops[3]} />
        </linearGradient>
        <linearGradient id={handleGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={metal.cupStops[0]} />
          <stop offset="100%" stopColor={metal.cupStops[2]} />
        </linearGradient>
      </defs>

      {/* Left & Right Sculpted Trophy Handles */}
      <path
        d="M10 9.5 H6.5 C5 9.5 4.2 10.8 4.6 12.6 C5.3 15.8 7.6 18.2 11.2 18.8"
        fill="none"
        stroke={`url(#${handleGradId})`}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M26 9.5 H29.5 C31 9.5 31.8 10.8 31.4 12.6 C30.7 15.8 28.4 18.2 24.8 18.8"
        fill="none"
        stroke={`url(#${handleGradId})`}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Main Chalice Bowl */}
      <path
        d="M9.5 6.5 H26.5 L25.4 15.8 C24.9 20.1 21.8 23.1 18 23.1 C14.2 23.1 11.1 20.1 10.6 15.8 Z"
        fill={`url(#${cupGradId})`}
        stroke={metal.rimColor}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />

      {/* Specular Sheen Reflection */}
      <path
        d="M12.3 9.2 H14.8 L14.4 15.8 C14.2 17.5 14.8 19 15.6 20 C13.5 19.1 12.6 17.4 12.4 15.4 Z"
        fill="#ffffff"
        fillOpacity="0.32"
      />

      {/* Stem & Pedestal Base */}
      <rect x="16" y="22.8" width="4" height="4.4" rx="1" fill={`url(#${cupGradId})`} />
      <path
        d="M12.2 27.2 H23.8 L25 30.8 H11 Z"
        fill={metal.baseColor}
        stroke={metal.rimColor}
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <rect x="10.2" y="30.8" width="15.6" height="2.4" rx="1.1" fill={`url(#${cupGradId})`} />

      {/* Engraved Podium Rank Number */}
      <text
        x="18"
        y="17.8"
        textAnchor="middle"
        fontSize="9.5"
        fontWeight="900"
        fill={metal.engravingColor}
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        {metal.rank}
      </text>
    </svg>
  );
}

function DailyTrophyIndicator({
  tier,
  size = 'md',
  showLabel = true,
}: {
  tier: DailyTrophyTier;
  size?: 'sm' | 'md';
  showLabel?: boolean;
}) {
  const metal = DAILY_TROPHY_STYLE[tier];
  const iconClass = size === 'sm' ? 'w-4 h-4 sm:w-5 sm:h-5' : 'w-5 h-5 sm:w-6 sm:h-6';
  const labelClass =
    size === 'sm'
      ? 'text-[9px] sm:text-[10px] font-black uppercase tracking-[0.09em]'
      : 'text-[10px] sm:text-[11px] font-black uppercase tracking-[0.11em]';

  return (
    <span
      data-testid={`daily-trophy-${tier}`}
      data-trophy-tier={tier}
      title={`${metal.label} Trophy · #${metal.rank} Daily Distance`}
      aria-label={`${metal.label} Trophy, Rank #${metal.rank} Daily Distance`}
      className={`inline-flex items-center gap-1 shrink-0 whitespace-nowrap leading-none ${metal.textClass}`}
    >
      <DailyTrophySvg tier={tier} className={iconClass} />
      {showLabel && <span className={labelClass}>{metal.label}</span>}
    </span>
  );
}

const REWARD_TIER_STYLES: Record<
  LeaderboardStreakRewardTier['id'],
  { streakText: string; rewardText: string; rewardBg: string; flameText: string }
> = {
  supply_drop: {
    streakText: 'text-emerald-200',
    rewardText: 'text-emerald-200',
    rewardBg: 'bg-emerald-950/75 border-emerald-400/55',
    flameText: 'text-emerald-300',
  },
  elite_crate: {
    streakText: 'text-cyan-200',
    rewardText: 'text-cyan-100',
    rewardBg: 'bg-cyan-950/80 border-cyan-400/65',
    flameText: 'text-cyan-300',
  },
  weekly_loot_crate: {
    streakText: 'text-amber-200',
    rewardText: 'text-amber-200',
    rewardBg: 'bg-amber-950/85 border-amber-400/75 shadow-[0_0_12px_rgba(251,191,36,0.28)]',
    flameText: 'text-amber-300',
  },
};

function Top10StreakBadge({
  rank,
  streakDays,
  compact = false,
}: {
  rank: number;
  streakDays: number;
  compact?: boolean;
}) {
  if (rank < 1 || rank > 10 || streakDays <= 0) return null;
  const reward = resolveTop10StreakReward(rank, streakDays);
  const style = reward
    ? REWARD_TIER_STYLES[reward.id]
    : {
        streakText: 'text-slate-300',
        rewardText: 'text-slate-300',
        rewardBg: 'bg-slate-900/80 border-slate-600/60',
        flameText: 'text-orange-300',
      };

  return (
    <span
      data-testid="top10-streak-indicator"
      data-streak-days={streakDays}
      data-reward-tier={reward?.id ?? 'none'}
      title={
        reward
          ? `Top 10 Streak: ${streakDays} day${streakDays === 1 ? '' : 's'} · Unlocked ${reward.name} (${reward.bonusSummary})`
          : `Top 10 Streak: ${streakDays} day · Hold Top 10 for 2+ days to unlock tier rewards`
      }
      className={`inline-flex items-center gap-1 min-w-0 max-w-full ${compact ? 'flex-wrap justify-center' : ''}`}
    >
      <span
        className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#0c1b36]/90 border border-orange-400/40 text-[9px] sm:text-[10px] font-black tabular-nums leading-none shrink-0 ${style.streakText}`}
      >
        <Flame className={`w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0 ${style.flameText}`} />
        <span>{streakDays}d</span>
      </span>
      {reward && (
        <span
          data-testid="top10-reward-tag"
          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wide leading-none truncate max-w-[132px] sm:max-w-[164px] ${style.rewardBg} ${style.rewardText}`}
        >
          <Gift className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" />
          <span className="truncate">{compact ? reward.shortLabel : reward.name}</span>
        </span>
      )}
    </span>
  );
}

export function DailyLeaderboardModal({
  entries,
  weeklyEntries,
  save,
  todayDateKey,
  weekKey,
  authUser,
  onSignIn,
  onClose,
}: DailyLeaderboardModalProps) {
  const [tab, setTab] = useState<'daily' | 'weekly' | 'alltime'>('daily');
  const [highlightLocal, setHighlightLocal] = useState(false);
  const listContainerRef = useRef<HTMLDivElement | null>(null);
  const localRowRef = useRef<HTMLDivElement | null>(null);

  const activeSourceEntries = useMemo(() => {
    if (tab === 'weekly' && weeklyEntries && weeklyEntries.length > 0) {
      return weeklyEntries;
    }
    return entries;
  }, [entries, tab, weeklyEntries]);

  const dailyTrophyMap = useMemo(
    () => resolveDailyTrophyTiers(activeSourceEntries),
    [activeSourceEntries],
  );

  const sortedEntries = [...activeSourceEntries].sort((a, b) => {
    const aVal = tab === 'alltime' ? a.bestDistance : a.todayDistance;
    const bVal = tab === 'alltime' ? b.bestDistance : b.todayDistance;
    if (bVal !== aVal) return bVal - aVal;
    if (b.bestDistance !== a.bestDistance) return b.bestDistance - a.bestDistance;
    return a.playerName.localeCompare(b.playerName);
  });

  const top1 = sortedEntries[0] ?? null;
  const top2 = sortedEntries[1] ?? null;
  const top3 = sortedEntries[2] ?? null;
  const top1Trophy = getDailyTrophyForRow(top1, dailyTrophyMap);
  const top2Trophy = getDailyTrophyForRow(top2, dailyTrophyMap);
  const top3Trophy = getDailyTrophyForRow(top3, dailyTrophyMap);
  const localStreakBase = Math.max(1, save.dailyRewardStreak || 1);
  const top1Streak = resolveTop10StreakDays(top1, 1, localStreakBase);
  const top2Streak = resolveTop10StreakDays(top2, 2, localStreakBase);
  const top3Streak = resolveTop10StreakDays(top3, 3, localStreakBase);
  const restEntries = sortedEntries.slice(3);

  const localIndex = sortedEntries.findIndex((e) => e.isLocal);
  const localRank = localIndex >= 0 ? localIndex + 1 : sortedEntries.length + 1;
  const localEntry = localIndex >= 0 ? sortedEntries[localIndex] : null;
  const localTrophy = getDailyTrophyForRow(localEntry, dailyTrophyMap);
  const localStreakDays = resolveTop10StreakDays(localEntry, localRank, localStreakBase);
  const localStreakReward = resolveTop10StreakReward(localRank, localStreakDays);
  const nextLocalReward = getNextStreakRewardTier(localStreakDays);
  const localMetric = localEntry
    ? tab === 'alltime'
      ? localEntry.bestDistance
      : localEntry.todayDistance
    : tab === 'alltime'
      ? save.bestDistance
      : save.todayDistance;

  const levelStep = 10_000;
  const safeTotalDist = Math.max(0, Math.floor(save.totalDistance || 0));
  const runnerLevel = Math.min(100, 1 + Math.floor(safeTotalDist / levelStep));
  const isMaxLevel = runnerLevel >= 100;
  const nextLevelTarget = isMaxLevel ? 99 * levelStep : runnerLevel * levelStep;
  const levelProgressPct = isMaxLevel
    ? 100
    : Math.min(100, ((safeTotalDist - (runnerLevel - 1) * levelStep) / levelStep) * 100);

  const handleViewMyRank = () => {
    setHighlightLocal(true);
    window.setTimeout(() => setHighlightLocal(false), 1200);
    if (localRowRef.current) {
      localRowRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else if (listContainerRef.current) {
      listContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const getMetric = (row: DailyLeaderboardRow) =>
    tab === 'alltime' ? row.bestDistance : row.todayDistance;

  const resetLabel =
    tab === 'daily'
      ? `Resets in ${getNextDailyResetLabel()}`
      : tab === 'weekly'
        ? `Resets in ${getNextWeeklyResetLabel()}`
        : 'All-Time Best';

  return (
    <section
      data-testid="leaderboard-modal"
      role="dialog"
      aria-modal="true"
      aria-label="King of the Sector Leaderboard"
      className="fixed inset-0 z-50 pointer-events-auto flex flex-col items-center justify-between bg-[#050b18] overflow-hidden"
    >
      {/* Immersive Cyber-City Street Backdrop */}
      <div aria-hidden="true" className="fixed inset-0 z-0 pointer-events-none">
        <img
          src="./assets/aistudio/Gemini_Generated_Image_argaqdargaqdarga_764fcfeb.png"
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-35 scale-105 select-none"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(4,10,24,0.88) 0%, rgba(6,14,32,0.72) 38%, rgba(5,12,28,0.9) 76%, rgba(3,8,20,0.97) 100%)',
          }}
        />
      </div>

      {/* Main Centered Leaderboard Column */}
      <div className="relative z-10 w-full max-w-2xl h-full flex flex-col px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(2.75rem,calc(env(safe-area-inset-bottom)+1.25rem))] sm:px-5 sm:pt-4 sm:pb-3 gap-2.5 overflow-hidden">
        {/* Top Header: RG Emblem | KING OF THE SECTOR / LEADERBOARD | Close X */}
        <header className="flex items-start justify-between gap-2 shrink-0">
          <div className="w-10 h-10 flex items-center justify-center shrink-0">
            <RgShieldBadgeSvg className="w-9 h-9 drop-shadow-[0_2px_10px_rgba(56,189,248,0.4)]" />
          </div>

          <div className="flex flex-col items-center text-center leading-none min-w-0">
            <span className="text-xs sm:text-base font-black uppercase tracking-[0.2em] text-slate-100 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
              KING OF THE SECTOR
            </span>
            <h2
              className="mt-0.5 text-2xl sm:text-4xl font-black uppercase tracking-[0.12em] bg-gradient-to-b from-white via-slate-100 to-slate-400 bg-clip-text text-transparent drop-shadow-[0_4px_12px_rgba(0,0,0,0.9)]"
            >
              LEADERBOARD
            </h2>
            <span className="mt-1 text-[10px] sm:text-xs font-extrabold uppercase tracking-[0.18em] text-slate-300/90 whitespace-nowrap">
              {tab === 'weekly' && weekKey ? weekKey : todayDateKey} · {resetLabel}
            </span>
          </div>

          <button
            type="button"
            aria-label="Close Leaderboard"
            data-testid="close-leaderboard-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onClose();
            }}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#0c1730]/90 hover:bg-[#152548] border border-cyan-400/45 text-white flex items-center justify-center cursor-pointer shadow-[0_4px_14px_rgba(0,0,0,0.6)] shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {/* Top-10 Multi-Day Streak Tier Rewards + Daily / All-Time Filter Switch */}
        <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div
            data-testid="leaderboard-tier-rewards-strip"
            className="flex items-center gap-1.5 flex-wrap px-2.5 py-1.5 rounded-xl bg-[#08152e]/90 border border-amber-400/35 shadow-[0_4px_14px_rgba(0,0,0,0.45)] min-w-0 flex-1"
          >
            <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-amber-300 shrink-0">
              <Gift className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>Top 10 Streak</span>
            </span>
            <div className="flex items-center gap-1 flex-wrap min-w-0">
              {LEADERBOARD_STREAK_REWARD_TIERS.map((tier) => {
                const isUnlocked = localRank <= 10 && localStreakDays >= tier.minDays;
                const tierColor =
                  tier.id === 'weekly_loot_crate'
                    ? isUnlocked
                      ? 'bg-amber-500/25 border-amber-300 text-amber-100'
                      : 'bg-amber-950/45 border-amber-400/35 text-amber-200/85'
                    : tier.id === 'elite_crate'
                      ? isUnlocked
                        ? 'bg-cyan-500/25 border-cyan-300 text-cyan-100'
                        : 'bg-cyan-950/45 border-cyan-400/35 text-cyan-200/85'
                      : isUnlocked
                        ? 'bg-emerald-500/25 border-emerald-300 text-emerald-100'
                        : 'bg-emerald-950/45 border-emerald-400/35 text-emerald-200/85';
                return (
                  <span
                    key={tier.id}
                    data-testid={`tier-reward-pill-${tier.id}`}
                    title={`${tier.minDays}+ Days in Top 10: ${tier.name} (${tier.bonusSummary})`}
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[9px] sm:text-[10px] font-extrabold leading-none whitespace-nowrap ${tierColor}`}
                  >
                    <span className="tabular-nums opacity-90">{tier.minDays}d+</span>
                    <span>{tier.shortLabel}</span>
                  </span>
                );
              })}
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Leaderboard timeframe"
            className="inline-flex items-center p-0.5 rounded-lg bg-[#09142b]/90 border border-cyan-400/45 shadow-[0_4px_14px_rgba(0,0,0,0.5)] shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'daily'}
              data-testid="lb-tab-daily"
              onClick={() => setTab('daily')}
              className={`px-2.5 sm:px-3 py-1 rounded-md text-[11px] sm:text-xs font-extrabold tracking-wide whitespace-nowrap transition-colors cursor-pointer ${
                tab === 'daily'
                  ? 'bg-gradient-to-b from-sky-500 to-blue-700 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.4)]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Daily
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'weekly'}
              data-testid="lb-tab-weekly"
              onClick={() => setTab('weekly')}
              className={`px-2.5 sm:px-3 py-1 rounded-md text-[11px] sm:text-xs font-extrabold tracking-wide whitespace-nowrap transition-colors cursor-pointer ${
                tab === 'weekly'
                  ? 'bg-gradient-to-b from-sky-500 to-blue-700 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.4)]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Weekly
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'alltime'}
              data-testid="lb-tab-alltime"
              onClick={() => setTab('alltime')}
              className={`px-2.5 sm:px-3 py-1 rounded-md text-[11px] sm:text-xs font-extrabold tracking-wide whitespace-nowrap transition-colors cursor-pointer ${
                tab === 'alltime'
                  ? 'bg-gradient-to-b from-sky-500 to-blue-700 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.4)]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              All-Time
            </button>
          </div>
        </div>

        {/* Top-3 Neon Podium (#2 Silver Left, #1 Elevated Gold Center, #3 Bronze Right) */}
        <div className="grid grid-cols-3 items-end gap-2 sm:gap-3 pt-6 sm:pt-7 shrink-0" data-testid="leaderboard-podium">
          {/* #2 Podium Card */}
          <div
            data-testid="podium-rank-2"
            data-trophy-tier={top2Trophy ?? 'none'}
            className={`relative rounded-xl bg-gradient-to-b from-[#17253a]/94 via-[#0d192d]/96 to-[#071122]/96 border-2 p-2 sm:p-2.5 flex flex-col items-center text-center shadow-[0_0_20px_rgba(203,213,225,0.2)] ${
              top2?.isLocal && highlightLocal
                ? 'border-white shadow-[0_0_28px_rgba(226,232,240,0.75)]'
                : top2Trophy === 'silver'
                  ? 'border-slate-300/85'
                  : 'border-cyan-400/75'
            }`}
          >
            {/* Subtle brushed-silver top sheen */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-3 top-0 h-[2px] rounded-full bg-gradient-to-r from-transparent via-slate-200 to-transparent opacity-80"
            />
            <div className="w-full flex items-center justify-between gap-1 text-[11px] sm:text-xs font-black leading-none mb-1.5">
              <span className="text-slate-200 tabular-nums">#2</span>
              {top2Trophy ? (
                <DailyTrophyIndicator tier={top2Trophy} size="sm" />
              ) : (
                <span className="text-[10px] font-bold text-slate-400 tabular-nums">2nd</span>
              )}
            </div>
            {top2 ? (
              <>
                {(() => {
                  const visual = resolveCommunityAvatarAndFrame(
                    top2.entryId || top2.playerName,
                    Boolean(top2.isLocal),
                    save,
                    {
                      avatarId: top2.equippedAvatarId,
                      frameId: top2.equippedAvatarFrameId,
                      photoUrl: top2.photoUrl,
                      avatarSource: top2.avatarSource,
                    },
                    top2.equippedAvatarId,
                    top2.equippedAvatarFrameId,
                    2,
                  );
                  return (
                    <PlayerAvatarSvg
                      className="w-14 h-14 sm:w-[72px] sm:h-[72px] rounded-xl"
                      avatarStyle={top2.avatarId}
                      avatarId={visual.avatarId}
                      frameId={visual.frameId}
                      photoUrl={resolveLivePhotoUrl(
                        Boolean(top2.isLocal),
                        save,
                        undefined,
                        top2.photoUrl,
                        top2.avatarSource,
                      )}
                    />
                  );
                })()}
                <span className="mt-1.5 text-[11px] sm:text-sm font-black uppercase tracking-wide text-white truncate w-full">
                  {top2.playerName}
                </span>
                <HardAchievementBadgeStrip
                  metrics={
                    top2.isLocal
                      ? {
                          level: runnerLevel,
                          bestDistance: save.bestDistance,
                          totalDistance: save.totalDistance,
                          matchesWon: save.matchesWon,
                        }
                      : {
                          level: Math.max(1, 1 + Math.floor(top2.bestDistance / 600)),
                          bestDistance: top2.bestDistance,
                          matchesWon: top2.matchesWon,
                        }
                  }
                  size="xs"
                  className="mt-0.5"
                />
                <span className="text-xs sm:text-sm font-black text-slate-100 tabular-nums">
                  {getMetric(top2).toLocaleString()} M
                </span>
                <div className="mt-1">
                  <Top10StreakBadge rank={2} streakDays={top2Streak} compact />
                </div>
              </>
            ) : (
              <div className="py-5 flex flex-col items-center justify-center opacity-60">
                <DailyTrophySvg tier="silver" className="w-7 h-7 opacity-65 mb-1" />
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-300">
                  Open #2
                </span>
                <span className="text-[10px] font-bold text-slate-400">— M</span>
              </div>
            )}
          </div>

          {/* #1 Podium Card (Elevated Center with Subtle Pulsing Aura & Floating Gold Crown) */}
          <div
            data-testid="podium-rank-1"
            data-trophy-tier={top1Trophy ?? 'none'}
            className={`lb-top-player-pulse relative -mt-4 rounded-xl bg-gradient-to-b from-[#33240a]/96 via-[#181726]/98 to-[#0a1122]/98 border-2 p-2.5 sm:p-3 flex flex-col items-center text-center transition-colors ${
              top1?.isLocal && highlightLocal
                ? 'border-yellow-200 shadow-[0_0_40px_rgba(250,204,21,0.9)]'
                : 'border-amber-400'
            }`}
          >
            {/* Subtle top-edge golden sheen inside #1 card */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-3 top-0 h-[2px] rounded-full bg-gradient-to-r from-transparent via-yellow-200 to-transparent opacity-90"
            />

            {/* Glowing Floating Crown Above #1 Frame */}
            <div className="absolute -top-5 left-1/2 -translate-x-1/2 flex items-center justify-center pointer-events-none">
              <Crown className="lb-crown-float w-8 h-8 sm:w-9 sm:h-9 text-amber-300 fill-amber-400" />
            </div>

            <div className="w-full flex items-center justify-between gap-1 text-xs sm:text-sm font-black leading-none mb-1.5">
              <span className="text-amber-200 text-[11px] sm:text-xs tabular-nums">#1</span>
              {top1Trophy ? (
                <DailyTrophyIndicator tier={top1Trophy} size="sm" />
              ) : (
                <span className="text-[10px] font-bold text-amber-200/75 tabular-nums">1st</span>
              )}
            </div>

            {top1 ? (
              <>
                <div className="relative">
                  <div
                    aria-hidden="true"
                    className="lb-avatar-ring-pulse pointer-events-none absolute -inset-1 rounded-2xl border border-amber-300/75"
                  />
                  {(() => {
                    const visual = resolveCommunityAvatarAndFrame(
                      top1.entryId || top1.playerName,
                      Boolean(top1.isLocal),
                      save,
                      {
                        avatarId: top1.equippedAvatarId,
                        frameId: top1.equippedAvatarFrameId,
                        photoUrl: top1.photoUrl,
                        avatarSource: top1.avatarSource,
                      },
                      top1.equippedAvatarId,
                      top1.equippedAvatarFrameId,
                      1,
                    );
                    return (
                      <PlayerAvatarSvg
                        className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl"
                        avatarStyle={top1.avatarId}
                        avatarId={visual.avatarId}
                        frameId={visual.frameId}
                        photoUrl={resolveLivePhotoUrl(
                          Boolean(top1.isLocal),
                          save,
                          undefined,
                          top1.photoUrl,
                          top1.avatarSource,
                        )}
                      />
                    );
                  })()}
                </div>
                <span className="mt-1.5 text-xs sm:text-base font-black uppercase tracking-wide text-white truncate w-full">
                  {top1.playerName}
                </span>
                <HardAchievementBadgeStrip
                  metrics={
                    top1.isLocal
                      ? {
                          level: runnerLevel,
                          bestDistance: save.bestDistance,
                          totalDistance: save.totalDistance,
                          matchesWon: save.matchesWon,
                        }
                      : {
                          level: Math.max(1, 1 + Math.floor(top1.bestDistance / 600)),
                          bestDistance: top1.bestDistance,
                          matchesWon: top1.matchesWon,
                        }
                  }
                  size="xs"
                  className="mt-0.5"
                />
                <span className="text-sm sm:text-lg font-black text-amber-300 tabular-nums leading-tight">
                  {getMetric(top1).toLocaleString()} M
                </span>
                <span className="text-[9px] sm:text-[10px] font-bold text-amber-200/85 tabular-nums truncate w-full">
                  HighScore: {top1.bestDistance.toLocaleString()} M
                </span>
                <div className="mt-1">
                  <Top10StreakBadge rank={1} streakDays={top1Streak} compact />
                </div>
              </>
            ) : (
              <div className="py-6 flex flex-col items-center justify-center opacity-70">
                <DailyTrophySvg tier="gold" className="w-8 h-8 opacity-70 mb-1" />
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-200">
                  Claim #1
                </span>
              </div>
            )}
          </div>

          {/* #3 Podium Card */}
          <div
            data-testid="podium-rank-3"
            data-trophy-tier={top3Trophy ?? 'none'}
            className={`relative rounded-xl bg-gradient-to-b from-[#2b1812]/92 via-[#151526]/95 to-[#091122]/96 border-2 p-2 sm:p-2.5 flex flex-col items-center text-center shadow-[0_0_20px_rgba(251,146,60,0.24)] ${
              top3?.isLocal && highlightLocal
                ? 'border-orange-200 shadow-[0_0_28px_rgba(251,146,60,0.7)]'
                : 'border-orange-400/80'
            }`}
          >
            {/* Subtle burnished-bronze top sheen */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-3 top-0 h-[2px] rounded-full bg-gradient-to-r from-transparent via-orange-300 to-transparent opacity-80"
            />
            <div className="w-full flex items-center justify-between gap-1 text-[11px] sm:text-xs font-black leading-none mb-1.5">
              <span className="text-orange-200 tabular-nums">#3</span>
              {top3Trophy ? (
                <DailyTrophyIndicator tier={top3Trophy} size="sm" />
              ) : (
                <span className="text-[10px] font-bold text-orange-200/70 tabular-nums">3rd</span>
              )}
            </div>
            {top3 ? (
              <>
                {(() => {
                  const visual = resolveCommunityAvatarAndFrame(
                    top3.entryId || top3.playerName,
                    Boolean(top3.isLocal),
                    save,
                    {
                      avatarId: top3.equippedAvatarId,
                      frameId: top3.equippedAvatarFrameId,
                      photoUrl: top3.photoUrl,
                      avatarSource: top3.avatarSource,
                    },
                    top3.equippedAvatarId,
                    top3.equippedAvatarFrameId,
                    3,
                  );
                  return (
                    <PlayerAvatarSvg
                      className="w-14 h-14 sm:w-[72px] sm:h-[72px] rounded-xl"
                      avatarStyle={top3.avatarId}
                      avatarId={visual.avatarId}
                      frameId={visual.frameId}
                      photoUrl={resolveLivePhotoUrl(
                        Boolean(top3.isLocal),
                        save,
                        undefined,
                        top3.photoUrl,
                        top3.avatarSource,
                      )}
                    />
                  );
                })()}
                <span className="mt-1.5 text-[11px] sm:text-sm font-black uppercase tracking-wide text-white truncate w-full">
                  {top3.playerName}
                </span>
                <HardAchievementBadgeStrip
                  metrics={
                    top3.isLocal
                      ? {
                          level: runnerLevel,
                          bestDistance: save.bestDistance,
                          totalDistance: save.totalDistance,
                          matchesWon: save.matchesWon,
                        }
                      : {
                          level: Math.max(1, 1 + Math.floor(top3.bestDistance / 600)),
                          bestDistance: top3.bestDistance,
                          matchesWon: top3.matchesWon,
                        }
                  }
                  size="xs"
                  className="mt-0.5"
                />
                <span className="text-xs sm:text-sm font-black text-orange-300 tabular-nums">
                  {getMetric(top3).toLocaleString()} M
                </span>
                <div className="mt-1">
                  <Top10StreakBadge rank={3} streakDays={top3Streak} compact />
                </div>
              </>
            ) : (
              <div className="py-5 flex flex-col items-center justify-center opacity-60">
                <DailyTrophySvg tier="bronze" className="w-7 h-7 opacity-65 mb-1" />
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-300">
                  Open #3
                </span>
                <span className="text-[10px] font-bold text-slate-400">— M</span>
              </div>
            )}
          </div>
        </div>

        {/* Scrollable #4+ Cyber Rank Bars */}
        <div
          ref={listContainerRef}
          className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-2 pr-0.5"
        >
          {restEntries.length > 0 ? (
            restEntries.map((row, idx) => {
              const rank = idx + 4;
              const isLocal = Boolean(row.isLocal);
              const rowTrophy = getDailyTrophyForRow(row, dailyTrophyMap);
              const rowStreakDays = resolveTop10StreakDays(row, rank, localStreakBase);
              return (
                <div
                  key={row.entryId}
                  ref={isLocal ? localRowRef : undefined}
                  data-testid="leaderboard-row"
                  data-trophy-tier={rowTrophy ?? 'none'}
                  data-streak-days={rowStreakDays}
                  className={`flex items-center gap-2.5 sm:gap-3 px-3 py-2 rounded-xl border transition-all duration-150 ${
                    isLocal
                      ? 'bg-[#0c2648]/96 border-cyan-300 shadow-[0_0_18px_rgba(34,211,238,0.35),inset_0_1px_0_rgba(255,255,255,0.22)]'
                      : 'bg-[#09152c]/92 border-cyan-400/40 hover:bg-[#0e1f3f]/95 hover:border-cyan-300/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                  }`}
                >
                  <span className="w-9 sm:w-11 text-sm sm:text-lg font-black text-cyan-200/90 tabular-nums shrink-0">
                    #{rank}
                  </span>

                  {(() => {
                    const visual = resolveCommunityAvatarAndFrame(
                      row.entryId || row.playerName,
                      isLocal,
                      save,
                      {
                        avatarId: row.equippedAvatarId,
                        frameId: row.equippedAvatarFrameId,
                        photoUrl: row.photoUrl,
                        avatarSource: row.avatarSource,
                      },
                      row.equippedAvatarId,
                      row.equippedAvatarFrameId,
                    );
                    return (
                      <PlayerAvatarSvg
                        className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl shrink-0"
                        avatarStyle={row.avatarId}
                        avatarId={visual.avatarId}
                        frameId={visual.frameId}
                        photoUrl={resolveLivePhotoUrl(
                          isLocal,
                          save,
                          undefined,
                          row.photoUrl,
                          row.avatarSource,
                        )}
                      />
                    );
                  })()}

                  <div className="min-w-0 flex-1 flex flex-col leading-tight">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs sm:text-base font-black uppercase tracking-wider text-white truncate">
                        {row.playerName}
                      </span>
                      {isLocal && (
                        <span className="text-[10px] font-black uppercase tracking-wider text-cyan-300 shrink-0">
                          · YOU
                        </span>
                      )}
                      {rowTrophy && <DailyTrophyIndicator tier={rowTrophy} size="sm" />}
                      <HardAchievementBadgeStrip
                        metrics={
                          isLocal
                            ? {
                                level: runnerLevel,
                                bestDistance: save.bestDistance,
                                totalDistance: save.totalDistance,
                                matchesWon: save.matchesWon,
                              }
                            : {
                                level: Math.max(1, 1 + Math.floor(row.bestDistance / 600)),
                                bestDistance: row.bestDistance,
                                matchesWon: row.matchesWon,
                              }
                        }
                        size="xs"
                      />
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">
                        {row.title}
                      </span>
                      {rowStreakDays > 0 && (
                        <Top10StreakBadge rank={rank} streakDays={rowStreakDays} />
                      )}
                    </div>
                  </div>

                  {rowTrophy ? (
                    <DailyTrophySvg tier={rowTrophy} className="w-7 h-7 sm:w-8 sm:h-8" />
                  ) : (
                    <CyberRankCrestSvg rank={rank} />
                  )}

                  <span className="text-sm sm:text-lg font-black text-white tabular-nums shrink-0 ml-1">
                    {getMetric(row).toLocaleString()} M
                  </span>
                </div>
              );
            })
          ) : (
            <div className="flex-1 min-h-[92px] rounded-xl bg-[#09152c]/78 border border-cyan-400/35 px-4 py-4 flex flex-col items-center justify-center text-center gap-1.5">
              <Trophy className="w-6 h-6 text-cyan-300/80" />
              <p className="text-xs sm:text-sm font-black uppercase tracking-wider text-white">
                {sortedEntries.length} Active Runner{sortedEntries.length === 1 ? '' : 's'} Ranked
              </p>
              <p className="text-[11px] font-semibold text-slate-300 max-w-sm">
                Run longer distances to climb the Sector Podium. Online runners appear here live as they complete runs.
              </p>
            </div>
          )}
        </div>

        {/* Pinned Bottom Glowing Cyan YOU Card (Matches Reference Image Bottom Bar) */}
        <div
          data-testid="leaderboard-you-card"
          data-trophy-tier={localTrophy ?? 'none'}
          className="relative mt-1 rounded-2xl bg-gradient-to-r from-[#092344]/96 via-[#0c2a50]/96 to-[#081d3a]/96 border-2 border-cyan-400 px-3 py-2.5 sm:px-4 sm:py-3 shadow-[0_0_26px_rgba(34,211,238,0.42),inset_0_1px_0_rgba(255,255,255,0.35)] shrink-0"
        >
          <span className="absolute -top-3 left-3 px-2.5 py-0.5 rounded-md bg-cyan-300 text-slate-950 text-[10px] font-black uppercase tracking-wider shadow-[0_2px_8px_rgba(34,211,238,0.6)]">
            YOU
          </span>

          <div className="flex items-center gap-2 sm:gap-3.5">
            <span className="text-lg sm:text-3xl font-black text-white tabular-nums shrink-0 min-w-[32px] sm:min-w-[54px]">
              #{localRank}
            </span>

            <PlayerAvatarSvg
              className="w-11 h-11 sm:w-14 sm:h-14 rounded-xl shrink-0 shadow-[0_4px_12px_rgba(0,0,0,0.6)]"
              avatarStyle={save.avatarStyle}
              avatarId={save.equippedAvatarId}
              frameId={save.equippedAvatarFrameId}
              photoUrl={save.avatarSource === 'google' ? save.photoUrl : ''}
            />

            <div className="min-w-0 flex-1 flex flex-col leading-tight">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs sm:text-lg font-black uppercase tracking-wide text-amber-300 truncate">
                  YOU ({save.playerName})
                </span>
                {localTrophy && <DailyTrophyIndicator tier={localTrophy} size="sm" />}
                {localStreakDays > 0 && (
                  <Top10StreakBadge rank={localRank} streakDays={localStreakDays} />
                )}
                <HardAchievementBadgeStrip
                  metrics={{
                    level: runnerLevel,
                    bestDistance: save.bestDistance,
                    totalDistance: save.totalDistance,
                    matchesWon: save.matchesWon,
                  }}
                  size="xs"
                />
              </div>
              <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                <span className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-cyan-300">
                  LEVEL <span className="text-amber-300">{runnerLevel}</span>
                  <span className="text-slate-400">/100</span>
                </span>
                <span className="text-[10px] sm:text-[11px] font-bold text-slate-200 tabular-nums">
                  Score: <span className="text-amber-200">{localMetric.toLocaleString()} M</span>
                </span>
                {localRank <= 10 && nextLocalReward && (
                  <span className="text-[9px] sm:text-[10px] font-bold text-amber-200/90 whitespace-nowrap">
                    Next: {nextLocalReward.name} ({nextLocalReward.minDays}d)
                  </span>
                )}
                {localRank <= 10 && !nextLocalReward && localStreakReward && (
                  <span className="text-[9px] sm:text-[10px] font-extrabold text-amber-300 whitespace-nowrap">
                    {localStreakReward.name} Active
                  </span>
                )}
              </div>
              {/* Distance Level Progress Bar */}
              <div className="mt-1.5 flex items-center gap-2">
                <div className="flex-1 h-1.5 rounded-full bg-slate-900/90 border border-cyan-400/30 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 to-amber-300 transition-all duration-300"
                    style={{ width: `${Math.max(2, levelProgressPct)}%` }}
                  />
                </div>
                <span className="text-[9px] sm:text-[10px] font-extrabold text-cyan-200 tabular-nums whitespace-nowrap">
                  {isMaxLevel
                    ? 'MAX LVL'
                    : `${safeTotalDist.toLocaleString()} / ${nextLevelTarget.toLocaleString()} KM`}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-1.5 shrink-0">
              <button
                type="button"
                data-testid="lb-view-rank-btn"
                onClick={handleViewMyRank}
                className="px-2.5 sm:px-3.5 py-1.5 rounded-lg bg-[#0d1f3d] hover:bg-[#14305c] border border-cyan-400/70 text-white text-[10px] sm:text-[11px] font-black uppercase tracking-wider whitespace-nowrap cursor-pointer"
              >
                VIEW RANK
              </button>
              {!authUser?.emailVerified && !isCrazyGamesHosted() && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSignIn();
                  }}
                  className="px-2.5 sm:px-3.5 py-1.5 rounded-lg bg-white hover:bg-cyan-50 text-slate-950 text-[10px] sm:text-[11px] font-black uppercase tracking-wider flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  <GoogleMarkSvg className="w-3 h-3 shrink-0" />
                  <span>SYNC RANK</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Clean Footer */}
        <footer className="text-center text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400/80 shrink-0">
          © 2026 RGM STUDIO. ALL RIGHTS RESERVED.
        </footer>
      </div>
    </section>
  );
}
