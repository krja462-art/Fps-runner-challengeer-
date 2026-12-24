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
  return (
    <section
      data-testid="notifications-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Notifications"
      className="fixed inset-0 z-50 pointer-events-auto flex items-center justify-center bg-[#040916]/90 p-3 sm:p-5"
    >
      <LobbyPageBackdrop />
      <div className="relative z-10 w-full max-w-md max-h-[82vh] flex flex-col rounded-2xl bg-[#081326]/95 border border-white/18 shadow-[0_24px_64px_rgba(0,0,0,0.85)] overflow-hidden">
        <header className="flex items-center justify-between gap-2 px-4 py-3 border-b border-white/12 bg-[#0a1830] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Bell className="w-5 h-5 text-amber-300 shrink-0" />
            <div className="min-w-0 leading-tight">
              <h2 className="text-sm sm:text-base font-black uppercase tracking-wider text-white truncate">
                Notifications
              </h2>
              <p className="text-[10px] font-bold uppercase tracking-wider text-cyan-200/75">
                {notifications.length} active · Invites &amp; Rewards
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="close-notifications-btn"
            aria-label="Close Notifications"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="flex-1 min-h-0 overflow-y-auto p-3 flex flex-col gap-2">
          {notifications.length === 0 ? (
            <div className="py-10 px-4 text-center flex flex-col items-center gap-2 text-slate-300">
              <Bell className="w-8 h-8 text-slate-500" />
              <p className="text-xs font-black uppercase tracking-wider text-white">
                All Caught Up
              </p>
              <p className="text-[11px] font-medium text-slate-400 max-w-xs">
                New 1v1 player invites, daily rewards, and friend updates appear here.
              </p>
            </div>
          ) : (
            notifications.map((item) => {
              const isInvite = item.kind === 'invite';
              const isReward = item.kind === 'daily_reward' || item.kind === 'welcome_gift';
              return (
                <article
                  key={item.id}
                  data-testid={`notification-item-${item.kind}`}
                  className={`rounded-xl border px-3 py-2.5 flex items-start gap-2.5 ${
                    isInvite
                      ? 'bg-[#09203c] border-cyan-300/65'
                      : isReward
                        ? 'bg-[#241b0b] border-amber-300/60'
                        : 'bg-[#0b1a30] border-white/20'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${
                      isInvite
                        ? 'bg-cyan-500/20 border-cyan-300/60 text-cyan-200'
                        : isReward
                          ? 'bg-amber-400/20 border-amber-300/60 text-amber-200'
                          : 'bg-emerald-500/20 border-emerald-300/50 text-emerald-200'
                    }`}
                  >
                    {isInvite ? (
                      <Swords className="w-4 h-4" />
                    ) : isReward ? (
                      <Gift className="w-4 h-4" />
                    ) : (
                      <Users className="w-4 h-4" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black uppercase tracking-wide text-white truncate">
                        {item.title}
                      </span>
                      <span className="text-[10px] font-bold text-slate-400 tabular-nums shrink-0">
                        {formatChatTimestamp(item.timestampMs)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] font-medium text-slate-200 leading-snug">
                      {item.message}
                    </p>
                    <div className="mt-2 flex items-center gap-2">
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
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider whitespace-nowrap cursor-pointer transition-colors ${
                          isInvite
                            ? 'bg-cyan-400 hover:bg-cyan-300 text-slate-950'
                            : isReward
                              ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                              : 'bg-emerald-400/20 hover:bg-emerald-400/35 border border-emerald-300/60 text-emerald-200'
                        }`}
                      >
                        {item.actionLabel}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDismissNotification(item.id)}
                        className="px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider text-slate-400 hover:text-white cursor-pointer whitespace-nowrap"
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

  return (
    <section
      data-testid="friends-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Friends List"
      className="fixed inset-0 z-50 pointer-events-auto flex items-center justify-center bg-[#040916]/90 p-3 sm:p-5"
    >
      <LobbyPageBackdrop />
      <div className="relative z-10 w-full max-w-lg max-h-[85vh] flex flex-col rounded-2xl bg-[#081326]/95 border border-white/18 shadow-[0_24px_64px_rgba(0,0,0,0.85)] overflow-hidden">
        <header className="flex items-center justify-between gap-2 px-4 py-3 border-b border-white/12 bg-[#0a1830] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Users className="w-5 h-5 text-cyan-300 shrink-0" />
            <div className="min-w-0 leading-tight">
              <h2 className="text-sm sm:text-base font-black uppercase tracking-wider text-white truncate">
                Friends List
              </h2>
              <p className="text-[10px] font-bold uppercase tracking-wider text-cyan-200/75">
                {friends.length} {friends.length === 1 ? 'Friend' : 'Friends'} · Challenge to 1v1
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="close-friends-btn"
            aria-label="Close Friends List"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Your Unique Player ID Bar */}
        <div className="px-3.5 py-2 border-b border-cyan-400/20 bg-[#061224] flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0 flex flex-col leading-tight">
            <span className="text-[9px] font-black uppercase tracking-[0.16em] text-cyan-300/85">
              Your Player ID
            </span>
            <span
              data-testid="friends-my-player-id"
              className="text-xs sm:text-sm font-black tracking-[0.14em] text-white tabular-nums truncate"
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
              className="px-2.5 py-1.5 rounded-lg bg-cyan-400/18 hover:bg-cyan-400/30 border border-cyan-300/55 text-cyan-100 text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              {copiedId ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedId ? 'Copied' : 'Copy ID'}</span>
            </button>
          )}
        </div>

        {/* Add Real Friend by Player ID Input Row */}
        <form
          onSubmit={(e) => void handleAddByPlayerId(e)}
          className="px-3.5 py-2.5 border-b border-white/10 bg-[#071122] flex items-center gap-2 shrink-0"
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
            className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-[#040c1d] border border-cyan-500/40 focus:border-cyan-300 text-xs font-black tracking-[0.12em] uppercase text-white placeholder:tracking-normal placeholder:font-semibold placeholder:text-slate-500 focus:outline-none"
          />
          <button
            type="submit"
            data-testid="friends-add-submit-btn"
            disabled={!idInput.trim() || searching}
            className="px-3 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 disabled:opacity-45 text-slate-950 text-[11px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0"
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
            className={`px-4 py-1.5 text-[11px] font-bold border-b shrink-0 ${
              feedback.kind === 'ok'
                ? 'text-emerald-300 bg-emerald-950/40 border-emerald-400/20'
                : 'text-rose-200 bg-rose-950/45 border-rose-400/25'
            }`}
          >
            {feedback.text}
          </p>
        )}

        <div className="flex-1 min-h-0 overflow-y-auto p-3 flex flex-col gap-3">
          {/* Saved Friends */}
          <div className="flex flex-col gap-2">
            <span className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-400 px-1">
              Your Friends ({friends.length})
            </span>

            {friends.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/15 bg-[#061020] px-4 py-6 text-center flex flex-col items-center gap-1.5">
                <Users className="w-7 h-7 text-slate-500" />
                <p className="text-xs font-black uppercase tracking-wider text-slate-200">
                  No Friends Added Yet
                </p>
                <p className="text-[11px] text-slate-400 max-w-xs">
                  Add players from Chat, Match Result cards, or enter a Player ID above to invite them for a 1v1 duel.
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
                        ? 'bg-[#0b1f3b] border-emerald-400/45'
                        : 'bg-[#0a1a33] border-cyan-400/25'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-2.5 px-3 py-2.5">
                      <div className="flex items-start sm:items-center gap-2.5 min-w-0 flex-1">
                        <div className="relative shrink-0">
                          <PlayerAvatarSvg
                            className="w-11 h-11 rounded-lg shrink-0"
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
                          <p
                            data-testid="friend-list-name"
                            className="text-xs sm:text-sm font-black uppercase tracking-wide text-white break-words whitespace-normal leading-snug"
                          >
                            {friend.friendName}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-cyan-200/80 tabular-nums whitespace-nowrap">
                              LVL {friend.level}
                              {friend.playerId ? ` · ${friend.playerId}` : ''}
                            </p>
                            <PlayerRankTag level={friend.level} compact />
                            {isOnline && (
                              <span
                                data-testid="friend-online-badge"
                                className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-[0.12em] shrink-0 whitespace-nowrap ${
                                  isInMatch
                                    ? 'bg-amber-400/20 text-amber-200 border border-amber-300/50'
                                    : 'bg-emerald-400/20 text-emerald-200 border border-emerald-300/55'
                                }`}
                              >
                                {isInMatch ? 'In Match' : 'Online'}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-end gap-2 shrink-0 pt-0.5 sm:pt-0">
                        {hasPendingInviteToThis && outgoingInvite && onCancelDirectInvite ? (
                          <button
                            type="button"
                            data-testid="friend-cancel-invite-btn"
                            onClick={() => onCancelDirectInvite(outgoingInvite.inviteId)}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/60 text-rose-100 text-[10px] font-black uppercase tracking-wider whitespace-nowrap cursor-pointer shrink-0"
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
                            className={`px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-transform ${
                              canInvite
                                ? 'bg-gradient-to-r from-cyan-400 to-amber-300 hover:from-cyan-300 hover:to-amber-200 text-slate-950 cursor-pointer active:scale-95'
                                : 'bg-slate-800/70 border border-slate-600/40 text-slate-400 opacity-50 cursor-not-allowed'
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
                          className="w-8 h-8 rounded-lg bg-white/5 hover:bg-rose-500/25 border border-white/15 hover:border-rose-400/60 text-slate-400 hover:text-rose-200 flex items-center justify-center cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {isComposing && isOnline && (
                      <form
                        data-testid="friend-invite-composer"
                        onSubmit={(e) => void handleConfirmSend(e)}
                        className="px-3 pb-2.5 pt-2 border-t border-cyan-400/20 flex items-center gap-2"
                      >
                        <input
                          type="text"
                          data-testid="friend-invite-message-input"
                          value={inviteMessage}
                          maxLength={80}
                          onChange={(e) => setInviteMessage(e.target.value)}
                          placeholder={DEFAULT_GAME_INVITE_MESSAGE}
                          aria-label="Invite message"
                          className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-[#040c1d] border border-cyan-400/45 focus:border-amber-300 text-[11px] font-semibold text-white placeholder:text-slate-500 focus:outline-none"
                        />
                        <button
                          type="submit"
                          data-testid="friend-invite-send-btn"
                          disabled={isSendingThis}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 text-slate-950 text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1 whitespace-nowrap cursor-pointer shrink-0"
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
                          className="px-2 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/15 text-slate-300 text-[10px] font-bold uppercase tracking-wider cursor-pointer shrink-0"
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
              <span className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-400 px-1">
                Active Runners
              </span>
              {suggestions.map((runner) => {
                const alreadyAdded = isFriendInList(friends, runner.friendUid);
                return (
                  <div
                    key={runner.friendUid}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#071428] border border-white/12"
                  >
                    <PlayerAvatarSvg
                      className="w-9 h-9 rounded-lg shrink-0"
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
                      className={`px-2.5 py-1 rounded-lg border text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                        alreadyAdded
                          ? 'bg-emerald-950/60 border-emerald-400/40 text-emerald-300 cursor-default'
                          : 'bg-cyan-500/20 hover:bg-cyan-400/35 border-cyan-300/60 text-cyan-200 cursor-pointer'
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
          )}
        </div>
      </div>
    </section>
  );
}
