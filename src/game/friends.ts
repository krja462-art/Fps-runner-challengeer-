import { sanitizePhotoUrl, sanitizePlayerName } from './economy';
import type { AvatarSource, AvatarStyle } from './types';

export interface FriendEntry {
  friendUid: string;
  friendName: string;
  playerId?: string;
  avatarId: AvatarStyle;
  photoUrl: string;
  avatarSource?: AvatarSource;
  equippedAvatarId?: string;
  equippedAvatarFrameId?: string;
  level: number;
  addedAtMs: number;
  isAi?: boolean;
}

export const MAX_FRIENDS_LIST = 60;
const FRIEND_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;
export const PLAYER_ID_RE = /^RGM-[A-Z0-9]{6}$/;
const PLAYER_ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Generates a deterministic, human-readable Player ID (e.g. `RGM-7K4M2P`) from a Firebase UID.
 */
export function generatePlayerIdFromUid(uid: string): string {
  const clean = (uid ?? '').trim();
  if (!clean) return 'RGM-GUEST0';
  let h1 = 2166136261 >>> 0;
  let h2 = 3735928559 >>> 0;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 16777619) >>> 0;
    h2 = Math.imul(h2 ^ (ch + i * 31), 2246822507) >>> 0;
  }
  let code = '';
  for (let i = 0; i < 6; i++) {
    const mix = i < 3 ? (h1 >>> (i * 8)) : (h2 >>> ((i - 3) * 8));
    code += PLAYER_ID_ALPHABET[(mix + i * 7) % PLAYER_ID_ALPHABET.length];
  }
  return `RGM-${code}`;
}

export function normalizePlayerId(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (PLAYER_ID_RE.test(cleaned)) return cleaned;
  const alnum = cleaned.replace(/-/g, '');
  if (alnum.length === 9 && alnum.startsWith('RGM')) {
    return `RGM-${alnum.slice(3)}`;
  }
  if (/^[A-Z0-9]{6}$/.test(alnum)) {
    return `RGM-${alnum}`;
  }
  return cleaned;
}

export function isValidPlayerId(raw: unknown): boolean {
  if (typeof raw !== 'string') return false;
  return PLAYER_ID_RE.test(raw.trim().toUpperCase());
}

export function makeSafeFriendUid(rawUid: string | undefined, fallbackName: string): string {
  const candidate = (rawUid ?? '').trim();
  if (candidate && FRIEND_ID_RE.test(candidate)) {
    return candidate.slice(0, 128);
  }
  const slug = fallbackName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32);
  return `runner_${slug || 'friend'}`;
}

export function sanitizeFriendEntry(raw: Partial<FriendEntry> & { friendName?: string }): FriendEntry | null {
  const friendName = sanitizePlayerName(raw.friendName);
  const friendUid = makeSafeFriendUid(raw.friendUid, friendName);
  if (!friendUid || friendUid === 'local_runner') return null;
  const avatarId: AvatarStyle = raw.avatarId === 'robot' ? 'robot' : 'human';
  const avatarSource: AvatarSource | undefined =
    raw.avatarSource === 'google' || raw.avatarSource === 'preset' ? raw.avatarSource : undefined;
  const photoUrl = avatarSource === 'preset' ? '' : sanitizePhotoUrl(raw.photoUrl);
  const equippedAvatarId =
    typeof raw.equippedAvatarId === 'string' && /^[a-zA-Z0-9_-]{1,40}$/.test(raw.equippedAvatarId)
      ? raw.equippedAvatarId
      : undefined;
  const equippedAvatarFrameId =
    typeof raw.equippedAvatarFrameId === 'string' &&
    /^[a-zA-Z0-9_-]{1,40}$/.test(raw.equippedAvatarFrameId)
      ? raw.equippedAvatarFrameId
      : undefined;
  const level =
    typeof raw.level === 'number' && Number.isFinite(raw.level)
      ? Math.max(1, Math.min(100, Math.round(raw.level)))
      : 1;
  const addedAtMs =
    typeof raw.addedAtMs === 'number' && Number.isFinite(raw.addedAtMs) && raw.addedAtMs > 0
      ? Math.round(raw.addedAtMs)
      : Date.now();

  const playerId = isValidPlayerId(raw.playerId) ? normalizePlayerId(raw.playerId) : undefined;

  return {
    friendUid,
    friendName,
    ...(playerId ? { playerId } : {}),
    avatarId,
    photoUrl,
    ...(avatarSource ? { avatarSource } : {}),
    ...(equippedAvatarId ? { equippedAvatarId } : {}),
    ...(equippedAvatarFrameId ? { equippedAvatarFrameId } : {}),
    level,
    addedAtMs,
    ...(raw.isAi ? { isAi: true } : {}),
  };
}

export function normalizeFriendsList(raw: unknown): FriendEntry[] {
  if (!Array.isArray(raw)) return [];
  const byUid = new Map<string, FriendEntry>();
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const clean = sanitizeFriendEntry(item as Partial<FriendEntry>);
    if (!clean) continue;
    byUid.set(clean.friendUid, clean);
  }
  return Array.from(byUid.values())
    .sort((a, b) => b.addedAtMs - a.addedAtMs)
    .slice(0, MAX_FRIENDS_LIST);
}

export function isFriendInList(
  friends: readonly FriendEntry[],
  uidOrName: string | undefined,
): boolean {
  if (!uidOrName) return false;
  const needle = uidOrName.trim().toLowerCase();
  return friends.some(
    (f) =>
      f.friendUid.toLowerCase() === needle ||
      f.friendName.toLowerCase() === needle ||
      (typeof f.playerId === 'string' && f.playerId.toLowerCase() === needle),
  );
}

export function upsertFriendInList(
  friends: readonly FriendEntry[],
  entry: Partial<FriendEntry> & { friendName?: string },
): { list: FriendEntry[]; added: FriendEntry | null } {
  const clean = sanitizeFriendEntry(entry);
  if (!clean) return { list: [...friends], added: null };
  const filtered = friends.filter((f) => f.friendUid !== clean.friendUid);
  return {
    list: [clean, ...filtered].slice(0, MAX_FRIENDS_LIST),
    added: clean,
  };
}

export function removeFriendFromList(
  friends: readonly FriendEntry[],
  friendUid: string,
): FriendEntry[] {
  return friends.filter((f) => f.friendUid !== friendUid);
}

const FRIENDS_STORAGE_KEY = 'rgm_friends_list_v1';

export function loadLocalFriends(): FriendEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(FRIENDS_STORAGE_KEY);
    if (!raw) return [];
    return normalizeFriendsList(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function saveLocalFriends(list: readonly FriendEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(FRIENDS_STORAGE_KEY, JSON.stringify(list.slice(0, MAX_FRIENDS_LIST)));
  } catch {
    // Storage optional
  }
}

export type LobbyNotificationKind = 'invite' | 'daily_reward' | 'welcome_gift' | 'friend';

export interface LobbyNotificationItem {
  id: string;
  kind: LobbyNotificationKind;
  title: string;
  message: string;
  timestampMs: number;
  roomCode?: string;
  senderName?: string;
  senderUid?: string;
  actionLabel: string;
}

export type PresenceStatus = 'online' | 'in_match' | 'offline';

export interface FriendPresenceRecord {
  uid: string;
  online: boolean;
  status: PresenceStatus;
  lastSeenAtMs: number;
}

export const PRESENCE_HEARTBEAT_MS = 45_000; // 45s heartbeat
export const PRESENCE_STALE_MS = 120_000; // 2 min freshness cutoff

/**
 * Returns true ONLY when a friend has an active online presence record with a fresh heartbeat.
 * Offline or stale players return false so the UI shows no online indicator and disables Invite.
 */
export function isFriendCurrentlyOnline(
  record: FriendPresenceRecord | undefined | null,
  nowMs = Date.now(),
): boolean {
  if (!record || !record.online || record.status === 'offline') return false;
  if (!Number.isFinite(record.lastSeenAtMs) || record.lastSeenAtMs <= 0) return false;
  return nowMs - record.lastSeenAtMs <= PRESENCE_STALE_MS;
}

export type GameInviteStatus = 'pending' | 'accepted' | 'declined' | 'expired' | 'cancelled';

export const GAME_INVITE_TTL_MS = 60_000; // 60 seconds invite card lifetime
export const DEFAULT_GAME_INVITE_MESSAGE = 'Join me for a 1v1 sprint duel!';

export interface GameInviteRecord {
  inviteId: string;
  fromUid: string;
  fromName: string;
  fromLevel: number;
  fromAvatarId: AvatarStyle;
  fromPhotoUrl: string;
  fromAvatarSource?: AvatarSource;
  fromEquippedAvatarId?: string;
  fromEquippedAvatarFrameId?: string;
  toUid: string;
  toName: string;
  message: string;
  status: GameInviteStatus;
  matchId: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export function sanitizeInviteMessage(raw: unknown): string {
  if (typeof raw !== 'string') return DEFAULT_GAME_INVITE_MESSAGE;
  const cleaned = raw
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 140);
  return cleaned || DEFAULT_GAME_INVITE_MESSAGE;
}

export function isGameInviteExpired(
  invite: Pick<GameInviteRecord, 'status' | 'createdAtMs'>,
  nowMs = Date.now(),
): boolean {
  if (invite.status === 'expired') return true;
  if (!Number.isFinite(invite.createdAtMs) || invite.createdAtMs <= 0) return false;
  return nowMs - invite.createdAtMs >= GAME_INVITE_TTL_MS;
}

export function formatGameInviteCountdown(createdAtMs: number, nowMs = Date.now()): string {
  if (!Number.isFinite(createdAtMs) || createdAtMs <= 0) return '01:00';
  const remainingMs = Math.max(0, createdAtMs + GAME_INVITE_TTL_MS - nowMs);
  const secs = Math.ceil(remainingMs / 1000);
  return `00:${String(Math.min(59, Math.max(0, secs))).padStart(2, '0')}`;
}

