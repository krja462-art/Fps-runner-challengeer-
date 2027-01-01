import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Check,
  Copy,
  Gift,
  Loader2,
  Send,
  Swords,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { lookupPlayerByPlayerId } from '../firebase/squadMatchService';
import type { DailyLeaderboardRow, LobbyChatMessage } from '../game/community';
import { isInsideCrazyGames } from '../game/crazyAuth';
import { formatChatTimestamp } from '../game/community';
import {
  DEFAULT_GAME_INVITE_MESSAGE,
  generatePlayerIdFromUid,
  isFriendCurrentlyOnline,
  isFriendInList,
  isValidPlayerId,
  normalizePlayerId,
  sanitizeInviteMessage,
  type FriendEntry,
  type FriendPresenceRecord,
  type GameInviteRecord,
  type LobbyNotificationItem,
} from '../game/friends';
import type { PersistentSaveData } from '../game/types';
import { PlayerAvatarSvg } from './GameIcons';
import { LobbyPageBackdrop } from './LobbyBackdrop';
import { PlayerRankTag } from './PlayerRankTag';
import { LevelBadge } from './LevelBadge';

interface NotificationsModalProps {
  notifications: LobbyNotificationItem[];
  onAcceptInvite: (roomCode: string) => void;
  onOpenDailyReward: () => void;
  onOpenFriends: () => void;
  onDismissNotification: (id: string) => void;
  onClose: () => void;
}

export function NotificationsModal({
  notifications,
  onAcceptInvite,
  onOpenDailyReward,
  onOpenFriends,
  onDismissNotification,
  onClose,
}: NotificationsModalProps) {
  const [filter, setFilter] = useState<'all' | 'invites' | 'rewards'>('all');

  const inviteCount = notifications.filter((n) => n.kind === 'invite').length;
  const rewardCount = notifications.filter(
    (n) => n.kind === 'daily_reward' || n.kind === 'welcome_gift',
  ).length;
  const visible = notifications.filter((n) => {
    if (filter === 'invites') return n.kind === 'invite';
    if (filter === 'rewards') return n.kind === 'daily_reward' || n.kind === 'welcome_gift';
    return true;
  });

  return (
    <section
      data-testid="notifications-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Notifications"
      className="fixed inset-0 z-50 pointer-events-auto flex flex-col items-center justify-between bg-[#040a18] overflow-hidden"
    >
      <LobbyPageBackdrop />

      <div className="relative z-10 w-full max-w-2xl h-full flex flex-col px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(2.75rem,calc(env(safe-area-inset-bottom)+1.25rem))] sm:px-5 sm:pt-4 sm:pb-3 gap-2.5 overflow-hidden">
        {/* Authoritative Header */}
        <header className="flex items-center justify-between gap-3 pb-2.5 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative w-10 h-10 rounded-xl bg-amber-500/12 border border-amber-400/35 flex items-center justify-center shadow-[0_0_20px_rgba(245,158,11,0.14)] shrink-0">
              <Bell className={`w-5 h-5 text-amber-300 ${notifications.length > 0 ? 'rgm-bell-ring' : ''}`} />
            </div>
            <div className="min-w-0 leading-none">
              <span className="text-[10px] font-black uppercase tracking-[0.22em] text-amber-300/85">
                Command Alerts
              </span>
              <h2 className="mt-0.5 text-xl sm:text-2xl font-black uppercase tracking-[0.1em] bg-gradient-to-b from-white via-slate-100 to-slate-400 bg-clip-text text-transparent truncate">
                Notifications
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {notifications.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  notifications.forEach((item) => onDismissNotification(item.id));
                }}
                className="px-2.5 py-2 rounded-xl bg-white/[0.06] hover:bg-rose-500/18 border border-white/15 hover:border-rose-400/45 text-[10px] font-black uppercase tracking-[0.14em] text-slate-300 hover:text-rose-200 transition-colors cursor-pointer whitespace-nowrap"
              >
                Clear All
              </button>
            )}
            <button
              type="button"
              data-testid="close-notifications-btn"
              aria-label="Close Notifications"
              onClick={onClose}
              className="w-10 h-10 rounded-xl bg-white/[0.07] hover:bg-white/[0.14] border border-white/20 text-white flex items-center justify-center cursor-pointer transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Clean Tactical Filter Strip */}
        <div className="flex items-center gap-1.5 shrink-0">
          {(
            [
              { id: 'all', label: 'All', count: notifications.length },
              { id: 'invites', label: 'Invites', count: inviteCount },
              { id: 'rewards', label: 'Rewards', count: rewardCount },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[11px] font-black uppercase tracking-[0.12em] transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-cyan-500/20 border-cyan-300/60 text-white'
                    : 'bg-[#071022]/85 border-white/12 text-slate-400 hover:text-white hover:border-white/25'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] font-black tabular-nums ${
                    active ? 'text-cyan-200' : 'text-slate-500'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Alert Feed */}
        <div className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-2.5 pr-0.5">
          {visible.length === 0 ? (
            <div className="flex-1 min-h-[220px] rounded-2xl bg-[#071022]/80 border border-white/10 p-8 text-center flex flex-col items-center justify-center gap-2.5">
              <div className="w-12 h-12 rounded-2xl bg-white/[0.04] border border-white/12 flex items-center justify-center">
                <Bell className="w-6 h-6 text-slate-400" />
              </div>
              <p className="text-sm font-black uppercase tracking-[0.14em] text-white">
                All Caught Up
              </p>
              <p className="text-xs font-medium text-slate-400 max-w-xs leading-relaxed">
                New 1v1 duels, daily reward drops, and friend activity alerts will appear here.
              </p>
            </div>
          ) : (
            visible.map((item) => {
              const isInvite = item.kind === 'invite';
              const isReward = item.kind === 'daily_reward' || item.kind === 'welcome_gift';
              const railClass = isInvite
                ? 'border-cyan-400/30'
                : isReward
                  ? 'border-amber-400/30'
                  : 'border-emerald-400/30';
              const topGlowClass = isInvite
                ? 'via-cyan-300/60'
                : isReward
                  ? 'via-amber-300/60'
                  : 'via-emerald-300/60';
              const iconBoxClass = isInvite
                ? 'bg-cyan-500/14 border-cyan-300/40 text-cyan-200'
                : isReward
                  ? 'bg-amber-500/14 border-amber-300/40 text-amber-200'
                  : 'bg-emerald-500/14 border-emerald-300/40 text-emerald-200';
              const tagLabel = isInvite ? '1V1 DUEL' : isReward ? 'REWARD' : 'SQUAD';
              const tagColor = isInvite
                ? 'text-cyan-300'
                : isReward
                  ? 'text-amber-300'
                  : 'text-emerald-300';

              return (
                <article
                  key={item.id}
                  data-testid={`notification-item-${item.kind}`}
                  className={`rgm-notif-in relative overflow-hidden rounded-2xl bg-[#070e1c]/92 backdrop-blur-sm border ${railClass} px-3.5 py-3 shadow-[0_12px_28px_rgba(0,0,0,0.52)] flex items-start gap-3`}
                >
                  {/* Specular top hairline sheen + subtle reward gleam sweep */}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent ${topGlowClass} to-transparent`}
                  />
                  {isReward && (
                    <span
                      aria-hidden="true"
                      className="rgm-badge-gleam pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-amber-200/14 to-transparent"
                    />
                  )}

                  <div
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${iconBoxClass}`}
                  >
                    {isInvite ? (
                      <Swords className="w-4.5 h-4.5" />
                    ) : isReward ? (
                      <Gift className="w-4.5 h-4.5" />
                    ) : (
                      <Users className="w-4.5 h-4.5" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={`text-[9px] font-black uppercase tracking-[0.18em] shrink-0 ${tagColor}`}
                        >
                          {tagLabel}
                        </span>
                        <span className="text-slate-600 text-[10px]">·</span>
                        <span className="text-xs sm:text-sm font-black uppercase tracking-wide text-white truncate">
                          {item.title}
                        </span>
                      </div>
                      <span className="text-[10px] font-bold text-slate-400 tabular-nums shrink-0">
                        {formatChatTimestamp(item.timestampMs)}
                      </span>
                    </div>

                    <p className="mt-1 text-xs font-medium text-slate-300 leading-snug">
                      {item.message}
                    </p>

                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        data-testid={`notification-action-${item.kind}`}
                        onClick={() => {
                          if (isInvite && item.roomCode) {
                            onClose();
                            onAcceptInvite(item.roomCode);
                          } else if (isReward) {
                            onClose();
                            onOpenDailyReward();
                          } else {
                            onClose();
                            onOpenFriends();
                          }
                        }}
                        className={`px-3 py-1.5 rounded-xl text-[10.5px] font-black uppercase tracking-[0.12em] whitespace-nowrap cursor-pointer transition-all active:scale-[0.98] ${
                          isInvite
                            ? 'bg-gradient-to-r from-cyan-400 to-sky-400 hover:from-cyan-300 hover:to-sky-300 text-slate-950 shadow-[0_4px_16px_rgba(34,211,238,0.28)]'
                            : isReward
                              ? 'bg-gradient-to-r from-amber-400 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 text-slate-950 shadow-[0_4px_16px_rgba(245,158,11,0.28)]'
                              : 'bg-emerald-500/20 hover:bg-emerald-500/32 border border-emerald-300/50 text-emerald-200'
                        }`}
                      >
                        {item.actionLabel}
                      </button>

                      <button
                        type="button"
                        onClick={() => onDismissNotification(item.id)}
                        className="px-2.5 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 hover:text-white hover:bg-white/[0.06] cursor-pointer whitespace-nowrap transition-colors"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}

interface FriendsListModalProps {
  save: PersistentSaveData;
  friends: FriendEntry[];
  presenceByUid?: Record<string, FriendPresenceRecord>;
  outgoingInvite?: GameInviteRecord | null;
  leaderboardEntries: DailyLeaderboardRow[];
  chatMessages: LobbyChatMessage[];
  selfUid: string;
  inviteBusy: boolean;
  onAddFriend: (entry: Partial<FriendEntry> & { friendName: string }) => void;
  onRemoveFriend: (friendUid: string) => void;
  onSendDirectInvite?: (friend: FriendEntry, message: string) => Promise<void> | void;
  onCancelDirectInvite?: (inviteId: string) => void;
  onChallengeFriend?: (friend: FriendEntry) => void;
  onClose: () => void;
}

export function FriendsListModal({
  save,
  friends,
  presenceByUid = {},
  outgoingInvite = null,
  leaderboardEntries,
  chatMessages,
  selfUid,
  inviteBusy,
  onAddFriend,
  onRemoveFriend,
  onSendDirectInvite,
  onCancelDirectInvite,
  onChallengeFriend,
  onClose,
}: FriendsListModalProps) {
  const [idInput, setIdInput] = useState('');
  const [searching, setSearching] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [composingUid, setComposingUid] = useState<string | null>(null);
  const [inviteMessage, setInviteMessage] = useState(DEFAULT_GAME_INVITE_MESSAGE);
  const [sendingInviteUid, setSendingInviteUid] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 15_000);
    return () => window.clearInterval(id);
  }, []);

  const isSignedInReal = Boolean(selfUid && selfUid !== 'local_guest');
  const myPlayerId = isSignedInReal ? generatePlayerIdFromUid(selfUid) : '';

  const handleCopyMyId = () => {
    if (!myPlayerId) return;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        void navigator.clipboard.writeText(myPlayerId).catch(() => {});
      }
    } catch {
      // Clipboard optional inside sandboxed iframe
    }
    setCopiedId(true);
    window.setTimeout(() => setCopiedId(false), 1800);
  };

  // Pull live avatar/frame updates from leaderboard for existing friends
  const liveByUid = useMemo(() => {
    const map = new Map<string, DailyLeaderboardRow>();
    for (const row of leaderboardEntries) {
      if (row?.uid) map.set(row.uid, row);
    }
    return map;
  }, [leaderboardEntries]);

  // Suggest recent players seen in leaderboard / chat who aren't already added
  const suggestions = useMemo(() => {
    const seen = new Set<string>();
    const result: FriendEntry[] = [];
    for (const row of leaderboardEntries) {
      if (!row || row.isLocal || row.uid === selfUid) continue;
      if (seen.has(row.uid) || isFriendInList(friends, row.uid) || isFriendInList(friends, row.playerName)) {
        continue;
      }
      seen.add(row.uid);
      result.push({
        friendUid: row.uid,
        friendName: row.playerName,
        avatarId: row.avatarId,
        photoUrl: row.avatarSource === 'preset' ? '' : row.photoUrl,
        avatarSource: row.avatarSource,
        equippedAvatarId: row.equippedAvatarId,
        equippedAvatarFrameId: row.equippedAvatarFrameId,
        level: Math.max(1, 1 + Math.floor(row.bestDistance / 600)),
        addedAtMs: Date.now(),
      });
      if (result.length >= 6) return result;
    }
    for (const msg of chatMessages) {
      if (!msg || msg.uid === selfUid || msg.uid === 'local_guest') continue;
      if (seen.has(msg.uid) || isFriendInList(friends, msg.uid) || isFriendInList(friends, msg.senderName)) {
        continue;
      }
      seen.add(msg.uid);
      result.push({
        friendUid: msg.uid,
        friendName: msg.senderName,
        avatarId: msg.senderAvatarId,
        photoUrl: msg.senderAvatarSource === 'preset' ? '' : msg.senderPhotoUrl,
        avatarSource: msg.senderAvatarSource,
        equippedAvatarId: msg.senderEquippedAvatarId,
        equippedAvatarFrameId: msg.senderEquippedAvatarFrameId,
        level: msg.hostLevel ?? 1,
        addedAtMs: Date.now(),
      });
      if (result.length >= 6) break;
    }
    return result;
  }, [chatMessages, friends, leaderboardEntries, selfUid]);

  const handleAddByPlayerId = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = idInput.trim();
    if (!raw || searching) return;

    const normalizedId = normalizePlayerId(raw);
    if (!isSignedInReal) {
      setFeedback({
        kind: 'err',
        text: isInsideCrazyGames()
          ? 'Sign in with your CrazyGames account to search and add friends by Player ID.'
          : 'Sign in with Google first to search and add real friends by Player ID.',
      });
      return;
    }
    if (!isValidPlayerId(normalizedId)) {
      setFeedback({
        kind: 'err',
        text: 'Enter a valid Player ID (example: RGM-7K4M2P).',
      });
      return;
    }
    if (normalizedId === myPlayerId) {
      setFeedback({
        kind: 'err',
        text: 'That is your own Player ID. Share it with a friend!',
      });
      return;
    }
    if (isFriendInList(friends, normalizedId)) {
      setFeedback({
        kind: 'err',
        text: `${normalizedId} is already in your friends list.`,
      });
      return;
    }

    setSearching(true);
    setFeedback(null);
    try {
      const found = await lookupPlayerByPlayerId(normalizedId);
      if (!found) {
        setFeedback({
          kind: 'err',
          text: `No player found with ID ${normalizedId}. Check the ID and try again.`,
        });
        return;
      }
      if (found.friendUid === selfUid) {
        setFeedback({
          kind: 'err',
          text: 'That Player ID belongs to your own account.',
        });
        return;
      }
      if (isFriendInList(friends, found.friendUid)) {
        setFeedback({
          kind: 'err',
          text: `${found.friendName} is already in your friends list.`,
        });
        return;
      }
      onAddFriend(found);
      setIdInput('');
      setFeedback({
        kind: 'ok',
        text: `Added ${found.friendName} (${normalizedId}) to your friends!`,
      });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Unable to look up Player ID right now.',
      });
    } finally {
      setSearching(false);
    }
  };

  const onlineFriendCount = friends.filter((f) =>
    isFriendCurrentlyOnline(presenceByUid[f.friendUid], nowMs),
  ).length;

  return (
    <section
      data-testid="friends-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Friends List"
      className="fixed inset-0 z-50 pointer-events-auto flex flex-col items-center justify-between bg-[#040a18] overflow-hidden"
    >
      <LobbyPageBackdrop />

      {/* Full-Screen Centered Friends Roster Workspace */}
      <div className="relative z-10 w-full max-w-2xl h-full flex flex-col px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(2.75rem,calc(env(safe-area-inset-bottom)+1.25rem))] sm:px-5 sm:pt-4 sm:pb-3 gap-2.5 overflow-hidden">
        {/* Authoritative Header */}
        <header className="flex items-center justify-between gap-3 pb-2.5 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/12 border border-cyan-400/35 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5 text-cyan-300" />
            </div>
            <div className="min-w-0 leading-none">
              <span className="text-[10px] font-black uppercase tracking-[0.22em] text-cyan-300/80">
                Squad Network
              </span>
              <h2 className="mt-0.5 text-xl sm:text-2xl font-black uppercase tracking-[0.1em] bg-gradient-to-b from-white via-slate-100 to-slate-400 bg-clip-text text-transparent truncate">
                FRIENDS
              </h2>
              <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400 tabular-nums">
                {friends.length} {friends.length === 1 ? 'Friend' : 'Friends'} ·{' '}
                <span className={onlineFriendCount > 0 ? 'text-emerald-300' : 'text-slate-400'}>
                  {onlineFriendCount} Online
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="close-friends-btn"
            aria-label="Close Friends List"
            onClick={onClose}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#0a1426]/95 hover:bg-[#132340] border border-white/20 text-white flex items-center justify-center cursor-pointer transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {/* Unified Player ID + Add Friend Tactical Dock */}
        <div className="rounded-xl bg-[#071122]/94 border border-white/12 p-3 flex flex-col gap-2.5 shrink-0">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
            <div className="min-w-0 flex flex-col leading-tight">
              <span className="text-[9px] font-black uppercase tracking-[0.18em] text-slate-400">
                Your Player ID
              </span>
              <span
                data-testid="friends-my-player-id"
                className="mt-0.5 text-xs sm:text-sm font-black tracking-[0.14em] text-white font-mono tabular-nums truncate"
              >
                {isSignedInReal
                  ? myPlayerId
                  : isInsideCrazyGames()
                    ? 'CrazyGames Profile · Guest Mode'
                    : 'Sign in with Google to get your ID'}
              </span>
            </div>
            {isSignedInReal && (
              <button
                type="button"
                data-testid="friends-copy-my-id-btn"
                onClick={handleCopyMyId}
                className="px-3 py-1.5 rounded-lg bg-[#0d2240] hover:bg-[#15325c] border border-cyan-400/45 text-cyan-100 text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
              >
                {copiedId ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedId ? 'Copied' : 'Copy ID'}</span>
              </button>
            )}
          </div>

          <form
            onSubmit={(e) => void handleAddByPlayerId(e)}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              data-testid="friends-add-input"
              value={idInput}
              maxLength={12}
              onChange={(e) => {
                setIdInput(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''));
                if (feedback) setFeedback(null);
              }}
              placeholder="Enter Player ID (e.g. RGM-7K4M2P)"
              aria-label="Friend Player ID"
              className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#040c1d] border border-white/15 focus:border-cyan-400/75 text-xs font-black tracking-[0.12em] uppercase text-white placeholder:tracking-normal placeholder:font-medium placeholder:text-slate-500 focus:outline-none transition-colors"
            />
            <button
              type="submit"
              data-testid="friends-add-submit-btn"
              disabled={!idInput.trim() || searching}
              className="px-3.5 py-2 rounded-lg bg-cyan-400 hover:bg-cyan-300 disabled:opacity-45 text-slate-950 text-[11px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0 transition-colors"
            >
              {searching ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <UserPlus className="w-3.5 h-3.5" />
              )}
              <span>{searching ? 'Finding' : 'Add ID'}</span>
            </button>
          </form>

          {feedback && (
            <p
              data-testid="friends-feedback-msg"
              className={`text-[11px] font-bold px-2.5 py-1.5 rounded-lg border ${
                feedback.kind === 'ok'
                  ? 'text-emerald-200 bg-emerald-950/50 border-emerald-400/30'
                  : 'text-rose-200 bg-rose-950/50 border-rose-400/30'
              }`}
            >
              {feedback.text}
            </p>
          )}
        </div>

        {/* Full-Height Scrollable Roster */}
        <div className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-3 pr-0.5">
          {/* Saved Friends */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between px-0.5">
              <span className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">
                Your Roster ({friends.length})
              </span>
              {friends.length > 0 && (
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-300/85 tabular-nums">
                  {onlineFriendCount} Active Now
                </span>
              )}
            </div>

            {friends.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/15 bg-[#071122]/80 px-5 py-10 text-center flex flex-col items-center gap-2">
                <Users className="w-8 h-8 text-slate-500" />
                <p className="text-sm font-black uppercase tracking-wider text-slate-100">
                  No Friends Added Yet
                </p>
                <p className="text-xs text-slate-400 max-w-sm">
                  Add runners from World Chat, Match Results, or enter a Player ID above to invite them for a live 1v1 duel and private chat.
                </p>
              </div>
            ) : (
              friends.map((friend) => {
                const live = liveByUid.get(friend.friendUid);
                const resolvedAvatarId = live?.equippedAvatarId || friend.equippedAvatarId;
                const resolvedFrameId = live?.equippedAvatarFrameId || friend.equippedAvatarFrameId;
                const resolvedPhotoUrl =
                  live?.avatarSource === 'preset'
                    ? ''
                    : live?.photoUrl || (friend.avatarSource === 'preset' ? '' : friend.photoUrl);
                const presence = presenceByUid[friend.friendUid];
                const isOnline = isFriendCurrentlyOnline(presence, nowMs);
                const isInMatch = isOnline && presence?.status === 'in_match';
                const isComposing = composingUid === friend.friendUid;
                const hasPendingInviteToThis =
                  outgoingInvite?.status === 'pending' && outgoingInvite.toUid === friend.friendUid;
                const isSendingThis = sendingInviteUid === friend.friendUid;
                const canInvite = isOnline && isSignedInReal && !inviteBusy && !isSendingThis;

                const handleConfirmSend = async (e: React.FormEvent) => {
                  e.preventDefault();
                  if (!canInvite) return;
                  const cleanMsg = sanitizeInviteMessage(inviteMessage);
                  setSendingInviteUid(friend.friendUid);
                  setFeedback(null);
                  try {
                    if (onSendDirectInvite) {
                      await onSendDirectInvite(friend, cleanMsg);
                      setFeedback({
                        kind: 'ok',
                        text: `Direct match invite sent to ${friend.friendName}. Waiting for Accept or Decline.`,
                      });
                    } else if (onChallengeFriend) {
                      onChallengeFriend(friend);
                    }
                    setComposingUid(null);
                    setInviteMessage(DEFAULT_GAME_INVITE_MESSAGE);
                  } catch (err) {
                    setFeedback({
                      kind: 'err',
                      text: err instanceof Error ? err.message : 'Unable to send invite right now.',
                    });
                  } finally {
                    setSendingInviteUid(null);
                  }
                };

                return (
                  <div
                    key={friend.friendUid}
                    data-testid="friend-list-row"
                    className={`rounded-xl border transition-colors ${
                      isOnline
                        ? 'bg-[#081726]/92 border-emerald-400/35'
                        : 'bg-[#060c18]/92 border-white/[0.09] hover:border-white/20'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 px-3 py-2.5">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="relative shrink-0">
                          <PlayerAvatarSvg
                            className="w-12 h-12 rounded-xl shrink-0"
                            avatarStyle={live?.avatarId || friend.avatarId}
                            avatarId={resolvedAvatarId}
                            frameId={resolvedFrameId}
                            photoUrl={resolvedPhotoUrl}
                          />
                          {isOnline && (
                            <span
                              data-testid="friend-online-dot"
                              aria-hidden="true"
                              className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-[#081326] ${
                                isInMatch ? 'bg-amber-400' : 'bg-emerald-400'
                              }`}
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1 leading-tight">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p
                              data-testid="friend-list-name"
                              className="text-sm font-black uppercase tracking-wide text-white break-words whitespace-normal leading-snug"
                            >
                              {friend.friendName}
                            </p>
                            {isOnline && (
                              <span
                                data-testid="friend-online-badge"
                                className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-[0.12em] shrink-0 whitespace-nowrap ${
                                  isInMatch
                                    ? 'bg-amber-400/18 text-amber-200 border border-amber-300/45'
                                    : 'bg-emerald-400/18 text-emerald-200 border border-emerald-300/45'
                                }`}
                              >
                                {isInMatch ? 'In Match' : 'Online'}
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            <LevelBadge level={friend.level} size="xs" />
                            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-300/80 tabular-nums whitespace-nowrap">
                              LVL {friend.level}
                              {friend.playerId ? ` · ${friend.playerId}` : ''}
                            </p>
                            <PlayerRankTag level={friend.level} compact />
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2 shrink-0">
                        {hasPendingInviteToThis && outgoingInvite && onCancelDirectInvite ? (
                          <button
                            type="button"
                            data-testid="friend-cancel-invite-btn"
                            onClick={() => onCancelDirectInvite(outgoingInvite.inviteId)}
                            className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/55 text-rose-100 text-[10px] font-black uppercase tracking-wider whitespace-nowrap cursor-pointer shrink-0"
                          >
                            Cancel Invite
                          </button>
                        ) : (
                          <button
                            type="button"
                            data-testid="friend-challenge-btn"
                            disabled={!canInvite}
                            title={
                              isOnline
                                ? 'Send a direct 1v1 match invite card'
                                : 'Friend must be online to invite'
                            }
                            onClick={() => {
                              if (!canInvite) return;
                              if (isComposing) {
                                setComposingUid(null);
                              } else {
                                setComposingUid(friend.friendUid);
                                setInviteMessage(DEFAULT_GAME_INVITE_MESSAGE);
                              }
                            }}
                            className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all ${
                              canInvite
                                ? 'bg-cyan-400 hover:bg-cyan-300 text-slate-950 cursor-pointer active:scale-[0.98]'
                                : 'bg-white/5 border border-white/10 text-slate-400 opacity-60 cursor-not-allowed'
                            }`}
                          >
                            <Swords className="w-3.5 h-3.5 shrink-0" />
                            <span>Invite to Play</span>
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label={`Remove ${friend.friendName}`}
                          onClick={() => onRemoveFriend(friend.friendUid)}
                          className="w-8 h-8 rounded-lg bg-white/5 hover:bg-rose-500/25 border border-white/12 hover:border-rose-400/55 text-slate-400 hover:text-rose-200 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {isComposing && isOnline && (
                      <form
                        data-testid="friend-invite-composer"
                        onSubmit={(e) => void handleConfirmSend(e)}
                        className="px-3 pb-2.5 pt-2 border-t border-white/10 flex items-center gap-2"
                      >
                        <input
                          type="text"
                          data-testid="friend-invite-message-input"
                          value={inviteMessage}
                          maxLength={80}
                          onChange={(e) => setInviteMessage(e.target.value)}
                          placeholder={DEFAULT_GAME_INVITE_MESSAGE}
                          aria-label="Invite message"
                          className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-[#040c1d] border border-white/15 focus:border-cyan-400/70 text-[11px] font-semibold text-white placeholder:text-slate-500 focus:outline-none"
                        />
                        <button
                          type="submit"
                          data-testid="friend-invite-send-btn"
                          disabled={isSendingThis}
                          className="px-3 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 text-slate-950 text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1 whitespace-nowrap cursor-pointer shrink-0"
                        >
                          {isSendingThis ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Send className="w-3 h-3" />
                          )}
                          <span>Send</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setComposingUid(null)}
                          className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/12 border border-white/12 text-slate-300 text-[10px] font-bold uppercase tracking-wider cursor-pointer shrink-0"
                        >
                          Cancel
                        </button>
                      </form>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Suggested Active Runners */}
          {suggestions.length > 0 && (
            <div className="flex flex-col gap-2 pt-2 border-t border-white/10">
              <span className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400 px-0.5">
                Active Runners
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {suggestions.map((runner) => {
                  const alreadyAdded = isFriendInList(friends, runner.friendUid);
                  return (
                    <div
                      key={runner.friendUid}
                      className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-[#071224]/92 border border-white/10 hover:border-white/20 transition-colors"
                    >
                      <PlayerAvatarSvg
                        className="w-10 h-10 rounded-lg shrink-0"
                        avatarStyle={runner.avatarId}
                        avatarId={runner.equippedAvatarId}
                        frameId={runner.equippedAvatarFrameId}
                        photoUrl={runner.photoUrl}
                      />
                      <div className="min-w-0 flex-1 leading-tight">
                        <p className="text-xs font-black uppercase tracking-wide text-slate-100 truncate">
                          {runner.friendName}
                        </p>
                        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                          <LevelBadge level={runner.level} size="xs" />
                          <p className="text-[10px] font-bold text-slate-400 tabular-nums">
                            LVL {runner.level}
                          </p>
                          <PlayerRankTag level={runner.level} compact />
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={alreadyAdded}
                        onClick={() => {
                          onAddFriend(runner);
                          setFeedback({ kind: 'ok', text: `Added ${runner.friendName} to friends.` });
                        }}
                        className={`px-2.5 py-1.5 rounded-lg border text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                          alreadyAdded
                            ? 'bg-emerald-950/60 border-emerald-400/35 text-emerald-300 cursor-default'
                            : 'bg-cyan-500/15 hover:bg-cyan-400/25 border-cyan-400/45 text-cyan-200 cursor-pointer'
                        }`}
                      >
                        {alreadyAdded ? (
                          <>
                            <Check className="w-3 h-3" />
                            <span>Added</span>
                          </>
                        ) : (
                          <>
                            <UserPlus className="w-3 h-3" />
                            <span>Add</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Clean Studio Footer */}
        <footer className="text-center text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400/80 shrink-0">
          © 2026 RGM STUDIO. ALL RIGHTS RESERVED.
        </footer>
      </div>
    </section>
  );
}
