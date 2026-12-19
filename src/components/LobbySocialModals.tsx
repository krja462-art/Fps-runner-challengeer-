import React, { useMemo, useState } from 'react';
import {
  Bell,
  Check,
  Gift,
  Swords,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { DailyLeaderboardRow, LobbyChatMessage } from '../game/community';
import { formatChatTimestamp } from '../game/community';
import {
  isFriendInList,
  type FriendEntry,
  type LobbyNotificationItem,
} from '../game/friends';
import { computeLevelProgress } from '../game/squadMatch';
import type { PersistentSaveData } from '../game/types';
import { PlayerAvatarSvg } from './GameIcons';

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
      className="fixed inset-0 z-50 pointer-events-auto flex items-center justify-center bg-[#040916]/85 p-3 sm:p-5"
    >
      <div className="w-full max-w-md max-h-[82vh] flex flex-col rounded-2xl bg-[#081326] border border-cyan-400/55 shadow-[0_24px_64px_rgba(0,0,0,0.85)] overflow-hidden">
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
  leaderboardEntries: DailyLeaderboardRow[];
  chatMessages: LobbyChatMessage[];
  selfUid: string;
  inviteBusy: boolean;
  onAddFriend: (entry: Partial<FriendEntry> & { friendName: string }) => void;
  onRemoveFriend: (friendUid: string) => void;
  onChallengeFriend: (friend: FriendEntry) => void;
  onClose: () => void;
}

export function FriendsListModal({
  save,
  friends,
  leaderboardEntries,
  chatMessages,
  selfUid,
  inviteBusy,
  onAddFriend,
  onRemoveFriend,
  onChallengeFriend,
  onClose,
}: FriendsListModalProps) {
  const [nameInput, setNameInput] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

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

  const handleManualAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim();
    if (!cleaned) return;
    if (cleaned.toLowerCase() === save.playerName.trim().toLowerCase()) {
      setFeedback('Enter another player name or ID.');
      return;
    }
    if (isFriendInList(friends, cleaned)) {
      setFeedback(`${cleaned} is already in your friends list.`);
      return;
    }
    onAddFriend({
      friendName: cleaned,
      avatarId: 'human',
      level: computeLevelProgress(save.totalDistance).level,
    });
    setNameInput('');
    setFeedback(`Added ${cleaned} to friends.`);
  };

  return (
    <section
      data-testid="friends-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Friends List"
      className="fixed inset-0 z-50 pointer-events-auto flex items-center justify-center bg-[#040916]/85 p-3 sm:p-5"
    >
      <div className="w-full max-w-lg max-h-[85vh] flex flex-col rounded-2xl bg-[#081326] border border-cyan-400/55 shadow-[0_24px_64px_rgba(0,0,0,0.85)] overflow-hidden">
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

        {/* Add Friend Input Row */}
        <form
          onSubmit={handleManualAdd}
          className="px-3.5 py-2.5 border-b border-white/10 bg-[#071122] flex items-center gap-2 shrink-0"
        >
          <input
            type="text"
            data-testid="friends-add-input"
            value={nameInput}
            maxLength={24}
            onChange={(e) => {
              setNameInput(e.target.value);
              if (feedback) setFeedback(null);
            }}
            placeholder="Add friend by name..."
            aria-label="Friend player name"
            className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-[#040c1d] border border-cyan-500/40 focus:border-cyan-300 text-xs font-bold text-white placeholder:text-slate-500 focus:outline-none"
          />
          <button
            type="submit"
            data-testid="friends-add-submit-btn"
            disabled={!nameInput.trim()}
            className="px-3 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 disabled:opacity-45 text-slate-950 text-[11px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </form>

        {feedback && (
          <p className="px-4 py-1.5 text-[11px] font-bold text-emerald-300 bg-emerald-950/40 border-b border-emerald-400/20 shrink-0">
            {feedback}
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
                  Add players from Chat, Match Result cards, or enter a name above to invite them for a 1v1 duel.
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

                return (
                  <div
                    key={friend.friendUid}
                    data-testid="friend-list-row"
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#0a1a33] border border-cyan-400/35"
                  >
                    <PlayerAvatarSvg
                      className="w-11 h-11 rounded-lg shrink-0"
                      avatarStyle={live?.avatarId || friend.avatarId}
                      avatarId={resolvedAvatarId}
                      frameId={resolvedFrameId}
                      photoUrl={resolvedPhotoUrl}
                    />
                    <div className="min-w-0 flex-1 leading-tight">
                      <p className="text-xs sm:text-sm font-black uppercase tracking-wide text-white truncate">
                        {friend.friendName}
                      </p>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-cyan-200/80 tabular-nums">
                        LVL {friend.level}
                      </p>
                    </div>
                    <button
                      type="button"
                      data-testid="friend-challenge-btn"
                      disabled={inviteBusy}
                      onClick={() => onChallengeFriend(friend)}
                      className="px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-cyan-400 to-amber-300 hover:from-cyan-300 hover:to-amber-200 disabled:opacity-50 text-slate-950 text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1 whitespace-nowrap cursor-pointer shrink-0 active:scale-95 transition-transform"
                    >
                      <Swords className="w-3.5 h-3.5 shrink-0" />
                      <span>Invite 1v1</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${friend.friendName}`}
                      onClick={() => onRemoveFriend(friend.friendUid)}
                      className="w-8 h-8 rounded-lg bg-white/5 hover:bg-rose-500/25 border border-white/15 hover:border-rose-400/60 text-slate-400 hover:text-rose-200 flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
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
                      <p className="text-[10px] font-bold text-slate-400 tabular-nums">
                        LVL {runner.level}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={alreadyAdded}
                      onClick={() => {
                        onAddFriend(runner);
                        setFeedback(`Added ${runner.friendName} to friends.`);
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
