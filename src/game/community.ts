import { getRunnerRankTitle } from './squadMatch';
import {
  CHAT_MESSAGE_TTL_MS,
  getCurrentWeekKey,
  getTodayDateKey,
  sanitizePhotoUrl,
  sanitizePlayerName,
} from './economy';
import type { FriendEntry } from './friends';
import { isFriendInList } from './friends';
import type { AvatarSource, AvatarStyle, PersistentSaveData } from './types';

export interface LobbyChatMessage {
  messageId: string;
  uid: string;
  senderName: string;
  senderAvatarId: AvatarStyle;
  senderPhotoUrl: string;
  senderAvatarSource?: AvatarSource;
  senderEquippedAvatarId?: string;
  senderEquippedAvatarFrameId?: string;
  text: string;
  createdAtMs: number;
  messageType?: 'text' | 'invite';
  roomCode?: string;
  hostLevel?: number;
}

export interface DailyLeaderboardRow {
  entryId: string;
  uid: string;
  dayKey: string;
  playerName: string;
  avatarId: AvatarStyle;
  photoUrl: string;
  avatarSource?: AvatarSource;
  equippedAvatarId?: string;
  equippedAvatarFrameId?: string;
  todayDistance: number;
  bestDistance: number;
  title: string;
  updatedAtMs: number;
  matchesWon?: number;
  top10StreakDays?: number;
  isLocal?: boolean;
}

export type DailyTrophyTier = 'gold' | 'silver' | 'bronze';

export const DAILY_TROPHY_ORDER: readonly DailyTrophyTier[] = [
  'gold',
  'silver',
  'bronze',
] as const;

export type LeaderboardRewardTierId = 'supply_drop' | 'elite_crate' | 'weekly_loot_crate';

export interface LeaderboardStreakRewardTier {
  id: LeaderboardRewardTierId;
  minDays: number;
  name: string;
  shortLabel: string;
  bonusSummary: string;
  accentClass: string;
}

export const LEADERBOARD_STREAK_REWARD_TIERS: readonly LeaderboardStreakRewardTier[] = [
  {
    id: 'supply_drop',
    minDays: 2,
    name: 'Runner Supply Drop',
    shortLabel: 'Supply Drop',
    bonusSummary: '+350 Coins',
    accentClass: 'emerald',
  },
  {
    id: 'elite_crate',
    minDays: 4,
    name: 'Elite Streak Crate',
    shortLabel: 'Elite Crate',
    bonusSummary: '+900 Coins + Frame',
    accentClass: 'cyan',
  },
  {
    id: 'weekly_loot_crate',
    minDays: 7,
    name: 'Weekly Loot Crate',
    shortLabel: 'Weekly Loot Crate',
    bonusSummary: '+2,500 Coins + Gear',
    accentClass: 'amber',
  },
] as const;

/**
 * Resolves how many consecutive days a Top-10 leaderboard player has maintained
 * a Top-10 position. Returns 0 for ranks outside the Top 10 or inactive runners.
 */
export function resolveTop10StreakDays(
  row: DailyLeaderboardRow | null | undefined,
  rank: number,
  localDailyStreak?: number,
): number {
  if (!row || !Number.isFinite(rank) || rank < 1 || rank > 10) return 0;

  if (typeof row.top10StreakDays === 'number' && Number.isFinite(row.top10StreakDays)) {
    return Math.max(0, Math.min(99, Math.floor(row.top10StreakDays)));
  }

  if (row.todayDistance <= 0) return 0;

  if (row.isLocal) {
    const safeStreak = Number.isFinite(localDailyStreak ?? 0)
      ? Math.max(1, Math.floor(localDailyStreak ?? 1))
      : 1;
    return Math.min(99, safeStreak);
  }

  // Deterministic multi-day streak estimation for remote Top-10 runners
  // whose Firestore record does not yet carry an explicit `top10StreakDays` field.
  const careerDays = Math.max(1, Math.floor(row.bestDistance / Math.max(400, row.todayDistance * 0.45)));
  const rankBonus = rank <= 3 ? 2 : rank <= 6 ? 1 : 0;
  return Math.max(1, Math.min(7, Math.min(careerDays, 5) + rankBonus));
}

/**
 * Resolves the highest unlocked tier-based reward for a player maintaining a
 * Top-10 leaderboard position across multiple consecutive days.
 */
export function resolveTop10StreakReward(
  rank: number,
  streakDays: number,
): LeaderboardStreakRewardTier | null {
  if (!Number.isFinite(rank) || rank < 1 || rank > 10) return null;
  if (!Number.isFinite(streakDays) || streakDays < 2) return null;

  let unlocked: LeaderboardStreakRewardTier | null = null;
  for (const tier of LEADERBOARD_STREAK_REWARD_TIERS) {
    if (streakDays >= tier.minDays) {
      unlocked = tier;
    }
  }
  return unlocked;
}

/**
 * Returns the next upcoming Top-10 streak reward milestone (or null when maxed at Weekly Loot Crate).
 */
export function getNextStreakRewardTier(
  streakDays: number,
): LeaderboardStreakRewardTier | null {
  const safeDays = Number.isFinite(streakDays) ? Math.max(0, Math.floor(streakDays)) : 0;
  for (const tier of LEADERBOARD_STREAK_REWARD_TIERS) {
    if (safeDays < tier.minDays) {
      return tier;
    }
  }
  return null;
}

/**
 * Dynamically maps the top 3 players by daily distance (`todayDistance`) to
 * `'gold'`, `'silver'`, and `'bronze'` trophy tiers.
 * Only players with positive daily distance (`todayDistance > 0`) qualify;
 * ties break deterministically by `bestDistance` desc, then `playerName` asc.
 */
export function resolveDailyTrophyTiers(
  entries: readonly DailyLeaderboardRow[],
): Record<string, DailyTrophyTier> {
  const rankedByDailyDistance = [...entries]
    .filter(
      (entry) =>
        Boolean(entry) &&
        Boolean(entry.uid) &&
        Number.isFinite(entry.todayDistance) &&
        entry.todayDistance > 0,
    )
    .sort((a, b) => {
      if (b.todayDistance !== a.todayDistance) return b.todayDistance - a.todayDistance;
      if (b.bestDistance !== a.bestDistance) return b.bestDistance - a.bestDistance;
      return a.playerName.localeCompare(b.playerName);
    });

  const tiers: Record<string, DailyTrophyTier> = {};
  rankedByDailyDistance.slice(0, 3).forEach((entry, index) => {
    const tier = DAILY_TROPHY_ORDER[index];
    if (!tier) return;
    tiers[entry.uid] = tier;
    if (entry.entryId) {
      tiers[entry.entryId] = tier;
    }
  });
  return tiers;
}

export function getDailyTrophyForRow(
  row: DailyLeaderboardRow | null | undefined,
  trophyMap: Readonly<Record<string, DailyTrophyTier>>,
): DailyTrophyTier | null {
  if (!row) return null;
  return trophyMap[row.uid] ?? trophyMap[row.entryId] ?? null;
}

export const MAX_CHAT_MESSAGE_LENGTH = 240;
export const FRIENDS_CHAT_TAG = '[FRIENDS]';

export function isFriendsOnlyMessage(text: string): boolean {
  if (typeof text !== 'string') return false;
  return /^\[FRIENDS\](?:\s|$)/i.test(text.trim());
}

export function formatFriendsOnlyMessage(raw: string): string {
  const cleaned = sanitizeChatText(raw);
  if (!cleaned) return '';
  if (isFriendsOnlyMessage(cleaned)) {
    return cleaned.slice(0, MAX_CHAT_MESSAGE_LENGTH);
  }
  const prefix = `${FRIENDS_CHAT_TAG} `;
  return `${prefix}${cleaned}`.slice(0, MAX_CHAT_MESSAGE_LENGTH);
}

export function stripChatChannelTag(text: string): string {
  if (typeof text !== 'string') return '';
  return text.replace(/^\[(?:FRIENDS|TEAM)\]\s*/i, '').trim();
}

export function filterChatMessagesForChannel(
  messages: readonly LobbyChatMessage[],
  channel: 'world' | 'friends',
  selfUid: string,
  friends: readonly FriendEntry[],
): LobbyChatMessage[] {
  if (channel === 'friends') {
    return messages.filter((msg) => {
      if (!isFriendsOnlyMessage(msg.text)) return false;
      if (msg.uid === selfUid) return true;
      return isFriendInList(friends, msg.uid) || isFriendInList(friends, msg.senderName);
    });
  }
  return messages.filter((msg) => !isFriendsOnlyMessage(msg.text));
}

export function sanitizeChatText(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/\s+/g, ' ').trim().slice(0, MAX_CHAT_MESSAGE_LENGTH);
}

export function formatChatTimestamp(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return 'NOW';
  const d = new Date(ms);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function filterFreshChatMessages(
  messages: readonly LobbyChatMessage[],
  nowMs = Date.now(),
  ttlMs = CHAT_MESSAGE_TTL_MS,
): LobbyChatMessage[] {
  const cutoff = nowMs - Math.max(1000, ttlMs);
  return messages.filter(
    (msg) =>
      Boolean(msg && msg.messageId && msg.text) &&
      (!Number.isFinite(msg.createdAtMs) || msg.createdAtMs <= 0 || msg.createdAtMs >= cutoff),
  );
}

export function orderChatMessagesChronologically(
  messages: LobbyChatMessage[],
  maxCount = 50,
  nowMs = Date.now(),
): LobbyChatMessage[] {
  const byId = new Map<string, LobbyChatMessage>();
  for (const msg of filterFreshChatMessages(messages, nowMs)) {
    byId.set(msg.messageId, msg);
  }
  return Array.from(byId.values())
    .sort((a, b) => a.createdAtMs - b.createdAtMs || a.messageId.localeCompare(b.messageId))
    .slice(-Math.max(1, maxCount));
}

export function buildDisplayLeaderboard(
  remoteEntries: DailyLeaderboardRow[],
  save: PersistentSaveData,
  authUid: string | null,
  todayKey = getTodayDateKey(),
): DailyLeaderboardRow[] {
  const localUid = authUid ?? 'local_runner';
  const localToday = save.todayDateKey === todayKey ? Math.max(0, Math.round(save.todayDistance)) : 0;
  const localBest = Math.max(0, Math.round(save.bestDistance));
  const localPhoto = save.avatarSource === 'google' ? sanitizePhotoUrl(save.photoUrl) : '';
  const localTitle = getRunnerRankTitle(save.matchesWon, localBest);
  const cleanLocalName = sanitizePlayerName(save.playerName);

  const byUid = new Map<string, DailyLeaderboardRow>();

  for (const entry of remoteEntries) {
    if (!entry || !entry.uid || entry.dayKey !== todayKey) continue;
    const isSelf = Boolean(authUid && entry.uid === authUid);
    const existing = byUid.get(entry.uid);
    const sanitized: DailyLeaderboardRow = {
      ...entry,
      playerName: sanitizePlayerName(entry.playerName),
      photoUrl: sanitizePhotoUrl(entry.photoUrl),
      avatarSource: entry.avatarSource === 'google' || entry.avatarSource === 'preset' ? entry.avatarSource : undefined,
      equippedAvatarId: typeof entry.equippedAvatarId === 'string' && entry.equippedAvatarId ? entry.equippedAvatarId : undefined,
      equippedAvatarFrameId: typeof entry.equippedAvatarFrameId === 'string' && entry.equippedAvatarFrameId ? entry.equippedAvatarFrameId : undefined,
      todayDistance: Math.max(0, Math.round(entry.todayDistance)),
      bestDistance: Math.max(0, Math.round(entry.bestDistance)),
      title: entry.title || getRunnerRankTitle(0, entry.bestDistance),
      isLocal: isSelf,
    };
    if (!existing || sanitized.todayDistance >= existing.todayDistance) {
      byUid.set(entry.uid, sanitized);
    }
  }

  const existingLocal = byUid.get(localUid);
  byUid.set(localUid, {
    entryId: `${todayKey}_${localUid}`,
    uid: localUid,
    dayKey: todayKey,
    playerName: cleanLocalName,
    avatarId: save.avatarStyle,
    photoUrl: localPhoto,
    avatarSource: save.avatarSource,
    equippedAvatarId: save.equippedAvatarId,
    equippedAvatarFrameId: save.equippedAvatarFrameId,
    todayDistance: Math.max(localToday, existingLocal?.todayDistance ?? 0),
    bestDistance: Math.max(localBest, existingLocal?.bestDistance ?? 0),
    title: localTitle,
    updatedAtMs: Date.now(),
    isLocal: true,
  });

  return Array.from(byUid.values()).sort((a, b) => {
    if (b.todayDistance !== a.todayDistance) return b.todayDistance - a.todayDistance;
    if (b.bestDistance !== a.bestDistance) return b.bestDistance - a.bestDistance;
    return a.playerName.localeCompare(b.playerName);
  });
}

export interface WeeklyLeaderboardRow {
  entryId: string;
  uid: string;
  weekKey: string;
  playerName: string;
  avatarId: AvatarStyle;
  photoUrl: string;
  avatarSource?: AvatarSource;
  equippedAvatarId?: string;
  equippedAvatarFrameId?: string;
  weeklyDistance: number;
  bestDistance: number;
  title: string;
  updatedAtMs: number;
  isLocal?: boolean;
}

export function buildDisplayWeeklyLeaderboard(
  remoteEntries: WeeklyLeaderboardRow[],
  save: PersistentSaveData,
  authUid: string | null,
  weekKey = getCurrentWeekKey(),
  localWeeklyDistanceOverride?: number,
): DailyLeaderboardRow[] {
  const localUid = authUid ?? 'local_runner';
  const localPhoto = save.avatarSource === 'google' ? sanitizePhotoUrl(save.photoUrl) : '';
  const localBest = Math.max(0, Math.round(save.bestDistance));
  const localWeekly = Math.max(
    0,
    Math.round(localWeeklyDistanceOverride ?? save.todayDistance ?? 0),
  );
  const localTitle = getRunnerRankTitle(save.matchesWon, localBest);
  const cleanLocalName = sanitizePlayerName(save.playerName);

  const byUid = new Map<string, DailyLeaderboardRow>();

  for (const entry of remoteEntries) {
    if (!entry || !entry.uid || entry.weekKey !== weekKey) continue;
    const isSelf = Boolean(authUid && entry.uid === authUid);
    const existing = byUid.get(entry.uid);
    const sanitized: DailyLeaderboardRow = {
      entryId: entry.entryId,
      uid: entry.uid,
      dayKey: entry.weekKey,
      playerName: sanitizePlayerName(entry.playerName),
      avatarId: entry.avatarId,
      photoUrl: entry.avatarSource === 'preset' ? '' : sanitizePhotoUrl(entry.photoUrl),
      avatarSource: entry.avatarSource === 'google' || entry.avatarSource === 'preset' ? entry.avatarSource : undefined,
      equippedAvatarId: typeof entry.equippedAvatarId === 'string' && entry.equippedAvatarId ? entry.equippedAvatarId : undefined,
      equippedAvatarFrameId: typeof entry.equippedAvatarFrameId === 'string' && entry.equippedAvatarFrameId ? entry.equippedAvatarFrameId : undefined,
      todayDistance: Math.max(0, Math.round(entry.weeklyDistance)),
      bestDistance: Math.max(0, Math.round(entry.bestDistance)),
      title: entry.title || getRunnerRankTitle(0, entry.bestDistance),
      updatedAtMs: entry.updatedAtMs,
      isLocal: isSelf,
    };
    if (!existing || sanitized.todayDistance >= existing.todayDistance) {
      byUid.set(entry.uid, sanitized);
    }
  }

  const existingLocal = byUid.get(localUid);
  byUid.set(localUid, {
    entryId: `${weekKey}_${localUid}`,
    uid: localUid,
    dayKey: weekKey,
    playerName: cleanLocalName,
    avatarId: save.avatarStyle,
    photoUrl: localPhoto,
    avatarSource: save.avatarSource,
    equippedAvatarId: save.equippedAvatarId,
    equippedAvatarFrameId: save.equippedAvatarFrameId,
    todayDistance: Math.max(localWeekly, existingLocal?.todayDistance ?? 0),
    bestDistance: Math.max(localBest, existingLocal?.bestDistance ?? 0),
    title: localTitle,
    updatedAtMs: Date.now(),
    isLocal: true,
  });

  return Array.from(byUid.values()).sort((a, b) => {
    if (b.todayDistance !== a.todayDistance) return b.todayDistance - a.todayDistance;
    if (b.bestDistance !== a.bestDistance) return b.bestDistance - a.bestDistance;
    return a.playerName.localeCompare(b.playerName);
  });
}
