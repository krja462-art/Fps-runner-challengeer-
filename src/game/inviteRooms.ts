import type { LobbyChatMessage } from './community';
import { sanitizePlayerName } from './economy';
import {
  computeRunnerLevel,
  getRunnerRankTitle,
  type SquadMatchState,
  type SquadRunner,
} from './squadMatch';
import type { AvatarSource, AvatarStyle, PersistentSaveData } from './types';

export const INVITE_ROOM_TTL_MS = 300_000; // 5 minutes
export const INVITE_ROOM_CODE_LENGTH = 6;
const ROOM_CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

export type InviteRoomStatus = 'waiting' | 'ready' | 'started' | 'expired' | 'cancelled';

export interface InviteRoomRecord {
  roomCode: string;
  matchId?: string;
  status: InviteRoomStatus;
  hostUid: string;
  hostName: string;
  hostLevel: number;
  hostAvatarId: AvatarStyle;
  hostPhotoUrl: string;
  hostAvatarSource?: AvatarSource;
  hostEquippedAvatarId?: string;
  hostEquippedAvatarFrameId?: string;
  guestUid: string;
  guestName: string;
  guestLevel: number;
  guestAvatarId: AvatarStyle;
  guestPhotoUrl: string;
  guestAvatarSource?: AvatarSource;
  guestEquippedAvatarId?: string;
  guestEquippedAvatarFrameId?: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export type InviteCardUiStatus =
  | 'joinable'
  | 'host_waiting'
  | 'match_started'
  | 'expired'
  | 'cancelled';

export interface InviteCardUiState {
  status: InviteCardUiStatus;
  buttonLabel: string;
  disabled: boolean;
  remainingSec: number;
}

export type InviteJoinErrorCode =
  | 'not_found'
  | 'cancelled'
  | 'expired'
  | 'already_joined'
  | 'full';

export type InviteJoinValidationResult =
  | { ok: true }
  | { ok: false; code: InviteJoinErrorCode; message: string };

/**
 * Pure validation helper returning exact user-facing messages when a player
 * tries to join a private room by 6-character code.
 */
export function validateInviteRoomJoinAttempt(params: {
  room?: InviteRoomRecord | null;
  roomCode: string;
  selfUid: string;
  nowMs?: number;
}): InviteJoinValidationResult {
  const { room, roomCode, selfUid, nowMs = Date.now() } = params;
  const cleanCode = normalizeRoomCode(roomCode);
  if (!room) {
    return {
      ok: false,
      code: 'not_found',
      message: `Room ${cleanCode} not found.`,
    };
  }
  if (room.status === 'cancelled') {
    return {
      ok: false,
      code: 'cancelled',
      message: 'Room was cancelled.',
    };
  }
  if (room.status === 'expired') {
    return {
      ok: false,
      code: 'expired',
      message: 'Room has expired.',
    };
  }
  if (
    (selfUid && room.hostUid === selfUid) ||
    (selfUid && room.guestUid && room.guestUid === selfUid)
  ) {
    return {
      ok: false,
      code: 'already_joined',
      message: 'Room already joined.',
    };
  }
  if (isInviteRoomExpired(room.createdAtMs, nowMs)) {
    return {
      ok: false,
      code: 'expired',
      message: 'Room has expired.',
    };
  }
  if (
    room.status !== 'waiting' ||
    (typeof room.guestUid === 'string' && room.guestUid.trim().length > 0)
  ) {
    return {
      ok: false,
      code: 'full',
      message: 'Room is already full.',
    };
  }
  return { ok: true };
}

/**
 * Formats remaining private room lifetime as MM:SS (clamped to 00:00..05:00).
 */
export function formatInviteRoomCountdown(createdAtMs: number, nowMs = Date.now()): string {
  if (!Number.isFinite(createdAtMs) || createdAtMs <= 0) return '05:00';
  const remainingMs = Math.max(0, createdAtMs + INVITE_ROOM_TTL_MS - nowMs);
  const totalSec = Math.ceil(remainingMs / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Generates a unique 6-character uppercase room code (e.g. "RGM492" or "RGM7K9")
 * avoiding visually ambiguous characters (0/O/1/I).
 */
export function generateInviteRoomCode(rng: () => number = Math.random): string {
  let suffix = '';
  for (let i = 0; i < 3; i++) {
    const raw = Math.max(0, Math.min(0.999999, rng()));
    const idx = Math.floor(raw * ROOM_CODE_ALPHABET.length);
    suffix += ROOM_CODE_ALPHABET[idx];
  }
  return `RGM${suffix}`;
}

export function normalizeRoomCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, INVITE_ROOM_CODE_LENGTH);
}

export function isValidInviteRoomCode(code: string): boolean {
  return /^[A-Z0-9]{6}$/.test(code);
}

export function formatInviteChatMessageText(
  hostName: string,
  roomCode: string,
  channelTab: 'world' | 'team' | 'friends' = 'world',
): string {
  const cleanHost = sanitizePlayerName(hostName);
  const cleanCode = normalizeRoomCode(roomCode);
  const prefix = channelTab === 'team' ? '[TEAM] ' : '';
  return `${prefix}${cleanHost} challenged you to a 1v1 Run! Room: ${cleanCode}`;
}

export function extractInviteRoomCodeFromMessage(
  msg: Pick<LobbyChatMessage, 'text' | 'roomCode' | 'messageType'>,
): string | null {
  if (msg.roomCode && isValidInviteRoomCode(msg.roomCode.toUpperCase())) {
    return msg.roomCode.toUpperCase();
  }
  const match = msg.text.match(/\bRoom:\s*([A-Z0-9]{6})\b/i);
  if (match && match[1]) {
    const code = match[1].toUpperCase();
    if (isValidInviteRoomCode(code)) return code;
  }
  return null;
}

export function isInviteRoomExpired(createdAtMs: number, nowMs: number): boolean {
  if (!Number.isFinite(createdAtMs) || createdAtMs <= 0) return false;
  return nowMs - createdAtMs >= INVITE_ROOM_TTL_MS;
}

export function computeInviteCardUiState(params: {
  room?: InviteRoomRecord | null;
  messageCreatedAtMs: number;
  hostUid: string;
  selfUid: string;
  nowMs: number;
}): InviteCardUiState {
  const { room, messageCreatedAtMs, hostUid, selfUid, nowMs } = params;

  if (room?.status === 'cancelled') {
    return {
      status: 'cancelled',
      buttonLabel: 'CANCELLED',
      disabled: true,
      remainingSec: 0,
    };
  }

  if (
    room &&
    (room.status === 'ready' ||
      room.status === 'started' ||
      (typeof room.guestUid === 'string' && room.guestUid.trim().length > 0))
  ) {
    return {
      status: 'match_started',
      buttonLabel: 'MATCH STARTED',
      disabled: true,
      remainingSec: 0,
    };
  }

  const effectiveCreatedMs =
    room && room.createdAtMs > 0 ? room.createdAtMs : messageCreatedAtMs;

  if (room?.status === 'expired' || isInviteRoomExpired(effectiveCreatedMs, nowMs)) {
    return {
      status: 'expired',
      buttonLabel: 'EXPIRED',
      disabled: true,
      remainingSec: 0,
    };
  }

  const elapsedMs = effectiveCreatedMs > 0 ? Math.max(0, nowMs - effectiveCreatedMs) : 0;
  const remainingSec = Math.max(0, Math.ceil((INVITE_ROOM_TTL_MS - elapsedMs) / 1000));
  const resolvedHostUid = room?.hostUid || hostUid;

  if (selfUid === resolvedHostUid) {
    return {
      status: 'host_waiting',
      buttonLabel: 'WAITING FOR RIVAL',
      disabled: true,
      remainingSec,
    };
  }

  return {
    status: 'joinable',
    buttonLabel: 'JOIN MATCH',
    disabled: false,
    remainingSec,
  };
}

/**
 * Builds a synchronized 1v1 SquadMatchState roster from a matched InviteRoomRecord
 * so both Host (Team Alpha) and Guest (Team Bravo) enter the 1v1 Duel HUD cleanly.
 */
export function buildDuelRosterFromInviteRoom(
  room: InviteRoomRecord,
  selfUid: string,
  selfSave: PersistentSaveData,
): SquadMatchState {
  const isHost = selfUid === room.hostUid;
  const selfLevel = computeRunnerLevel(selfSave.totalDistance);

  const hostPhoto = isHost
    ? (selfSave.avatarSource === 'google' ? (selfSave.photoUrl || room.hostPhotoUrl) : '')
    : (room.hostAvatarSource === 'preset' ? '' : room.hostPhotoUrl);
  const guestPhoto = !isHost
    ? (selfSave.avatarSource === 'google' ? (selfSave.photoUrl || room.guestPhotoUrl) : '')
    : (room.guestAvatarSource === 'preset' ? '' : room.guestPhotoUrl);

  const hostSource: AvatarSource = isHost
    ? selfSave.avatarSource
    : room.hostAvatarSource ?? (hostPhoto ? 'google' : 'preset');
  const guestSource: AvatarSource = !isHost
    ? selfSave.avatarSource
    : room.guestAvatarSource ?? (guestPhoto ? 'google' : 'preset');

  const hostRunner: SquadRunner = {
    id: room.hostUid,
    team: 'alpha',
    slot: 1,
    playerName: sanitizePlayerName(room.hostName),
    title: isHost
      ? getRunnerRankTitle(selfSave.matchesWon, selfSave.bestDistance)
      : `LVL ${Math.max(1, room.hostLevel)} HOST`,
    avatarId: room.hostAvatarId,
    photoUrl: hostPhoto,
    avatarSource: hostSource,
    equippedAvatarId: isHost ? selfSave.equippedAvatarId : (room.hostEquippedAvatarId || undefined),
    equippedAvatarFrameId: isHost ? selfSave.equippedAvatarFrameId : (room.hostEquippedAvatarFrameId || undefined),
    level: Math.max(1, room.hostLevel),
    badgeLabel: isHost ? 'YOU' : 'HOST',
    powerRatio: 1.0,
    isHuman: true,
    isLocalPlayer: isHost,
    distance: 0,
    alive: true,
    eliminatedAtSec: null,
  };

  const guestName = room.guestName ? sanitizePlayerName(room.guestName) : sanitizePlayerName(selfSave.playerName);
  const guestLevel = room.guestLevel > 0 ? room.guestLevel : selfLevel;

  const guestRunner: SquadRunner = {
    id: room.guestUid || selfUid,
    team: 'bravo',
    slot: 1,
    playerName: guestName,
    title: !isHost
      ? getRunnerRankTitle(selfSave.matchesWon, selfSave.bestDistance)
      : `LVL ${Math.max(1, guestLevel)} RIVAL`,
    avatarId: room.guestAvatarId || selfSave.avatarStyle,
    photoUrl: guestPhoto,
    avatarSource: guestSource,
    equippedAvatarId: !isHost ? selfSave.equippedAvatarId : (room.guestEquippedAvatarId || undefined),
    equippedAvatarFrameId: !isHost ? selfSave.equippedAvatarFrameId : (room.guestEquippedAvatarFrameId || undefined),
    level: Math.max(1, guestLevel),
    badgeLabel: !isHost ? 'YOU' : 'RIVAL',
    powerRatio: 1.0,
    isHuman: true,
    isLocalPlayer: !isHost,
    distance: 0,
    alive: true,
    eliminatedAtSec: null,
  };

  return {
    matchId: room.matchId && room.matchId.trim() ? room.matchId.trim() : `invite_${room.roomCode}`,
    userTeam: isHost ? 'alpha' : 'bravo',
    userSlot: 1,
    runners: [hostRunner, guestRunner],
    winningTeam: null,
    elapsedSec: 0,
  };
}

export interface ChatInviteMessageLike {
  text: string;
  createdAtMs: number;
  messageType?: 'text' | 'invite';
  roomCode?: string;
}

/**
 * Returns true if a chat message is a 1v1 invitation card whose room has expired or been cancelled
 * (either explicitly marked 'expired'/'cancelled' or older than INVITE_ROOM_TTL_MS = 5 minutes).
 * Regular non-invite chat messages always return false.
 */
export function isInviteChatMessageExpired(
  msg: ChatInviteMessageLike,
  inviteRoomsByCode: Record<string, InviteRoomRecord | undefined>,
  nowMs = Date.now(),
): boolean {
  const code = extractInviteRoomCodeFromMessage(msg);
  if (!code) return false;

  const room = inviteRoomsByCode[code];
  if (room) {
    if (room.status === 'expired' || room.status === 'cancelled') return true;
    const effectiveCreated = room.createdAtMs || msg.createdAtMs;
    if (isInviteRoomExpired(effectiveCreated, nowMs)) return true;
    return false;
  }

  return isInviteRoomExpired(msg.createdAtMs, nowMs);
}

/**
 * Filter chat messages so expired 1v1 invitation cards are automatically removed
 * while active invites and normal text chat messages remain visible.
 */
export function filterVisibleChatMessages<T extends ChatInviteMessageLike>(
  messages: readonly T[],
  inviteRoomsByCode: Record<string, InviteRoomRecord | undefined>,
  nowMs = Date.now(),
): T[] {
  return messages.filter((msg) => !isInviteChatMessageExpired(msg, inviteRoomsByCode, nowMs));
}

