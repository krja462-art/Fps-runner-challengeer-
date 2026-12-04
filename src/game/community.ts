import { getRunnerRankTitle } from './squadMatch';
import { getTodayDateKey, sanitizePhotoUrl, sanitizePlayerName } from './economy';
import type { AvatarStyle, PersistentSaveData } from './types';

export interface LobbyChatMessage {
  messageId: string;
  uid: string;
  senderName: string;
  senderAvatarId: AvatarStyle;
  senderPhotoUrl: string;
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
  todayDistance: number;
  bestDistance: number;
  title: string;
  updatedAtMs: number;
  matchesWon?: number;
  isLocal?: boolean;
}

export const MAX_CHAT_MESSAGE_LENGTH = 240;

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

export function orderChatMessagesChronologically(
  messages: LobbyChatMessage[],
  maxCount = 50,
): LobbyChatMessage[] {
  const byId = new Map<string, LobbyChatMessage>();
  for (const msg of messages) {
    if (!msg || !msg.messageId || !msg.text) continue;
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
    photoUrl: localPhoto || existingLocal?.photoUrl || '',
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
