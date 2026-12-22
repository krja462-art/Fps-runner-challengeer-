import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultSaveData } from './economy';
import {
  buildDuelRosterFromInviteRoom,
  computeInviteCardUiState,
  extractInviteRoomCodeFromMessage,
  filterVisibleChatMessages,
  formatInviteChatMessageText,
  formatInviteRoomCountdown,
  generateInviteRoomCode,
  INVITE_ROOM_TTL_MS,
  isInviteChatMessageExpired,
  isInviteRoomExpired,
  isValidInviteRoomCode,
  normalizeRoomCode,
  validateInviteRoomJoinAttempt,
  type InviteRoomRecord,
} from './inviteRooms';
import {
  computeStuntComboBonusPoints,
  computeStuntComboMultiplier,
  createRunnerWorld,
  extractHUDState,
  STUNT_COMBO_DECAY_SEC,
} from './simulation';
import { computeSceneLightingPreset, computeSkyboxVisualPreset, DISTRICT_ZONES } from './zones';

test('generateInviteRoomCode and normalizeRoomCode produce valid 6-character uppercase codes', () => {
  for (let i = 0; i < 30; i++) {
    const code = generateInviteRoomCode();
    assert.equal(code.length, 6);
    assert.ok(code.startsWith('RGM'));
    assert.equal(isValidInviteRoomCode(code), true);
  }
  assert.equal(normalizeRoomCode(' rgm-492!! '), 'RGM492');
  assert.equal(normalizeRoomCode('rgm492extra'), 'RGM492');
  assert.equal(isValidInviteRoomCode('RGM492'), true);
  assert.equal(isValidInviteRoomCode('RGM49'), false);
  assert.equal(isValidInviteRoomCode('rgm492'), false);
});

test('formatInviteChatMessageText and extractInviteRoomCodeFromMessage round-trip invite cards cleanly', () => {
  const msgText = formatInviteChatMessageText('AARAV', 'RGM492', 'world');
  assert.equal(msgText, 'AARAV challenged you to a 1v1 Run! Room: RGM492');
  assert.equal(
    extractInviteRoomCodeFromMessage({ text: msgText, messageType: 'invite', roomCode: 'RGM492' }),
    'RGM492',
  );
  // Also parses from plain text even without structured roomCode field
  assert.equal(extractInviteRoomCodeFromMessage({ text: msgText }), 'RGM492');
  assert.equal(extractInviteRoomCodeFromMessage({ text: 'Good luck everyone!' }), null);
});

test('computeInviteCardUiState enforces host-disabled, joinable, match-started, cancelled, and 5-minute auto-expiry states', () => {
  assert.equal(INVITE_ROOM_TTL_MS, 300_000);
  const createdMs = 1_700_000_000_000;
  const baseRoom: InviteRoomRecord = {
    roomCode: 'RGM492',
    status: 'waiting',
    hostUid: 'uid_host',
    hostName: 'HOST1',
    hostLevel: 12,
    hostAvatarId: 'human',
    hostPhotoUrl: '',
    guestUid: '',
    guestName: '',
    guestLevel: 0,
    guestAvatarId: 'human',
    guestPhotoUrl: '',
    createdAtMs: createdMs,
    updatedAtMs: createdMs,
  };

  // Host sees disabled WAITING FOR RIVAL button with ~4m45s left
  const hostView = computeInviteCardUiState({
    room: baseRoom,
    messageCreatedAtMs: createdMs,
    hostUid: 'uid_host',
    selfUid: 'uid_host',
    nowMs: createdMs + 15_000,
  });
  assert.equal(hostView.status, 'host_waiting');
  assert.equal(hostView.disabled, true);
  assert.equal(hostView.remainingSec, 285);
  assert.equal(formatInviteRoomCountdown(createdMs, createdMs + 15_000), '04:45');

  // Cancelled room surfaces CANCELLED state
  const cancelledView = computeInviteCardUiState({
    room: { ...baseRoom, status: 'cancelled' },
    messageCreatedAtMs: createdMs,
    hostUid: 'uid_host',
    selfUid: 'uid_rival',
    nowMs: createdMs + 20_000,
  });
  assert.equal(cancelledView.status, 'cancelled');
  assert.equal(cancelledView.buttonLabel, 'CANCELLED');
  assert.equal(cancelledView.disabled, true);

  // Other player sees active JOIN MATCH button
  const rivalView = computeInviteCardUiState({
    room: baseRoom,
    messageCreatedAtMs: createdMs,
    hostUid: 'uid_host',
    selfUid: 'uid_rival',
    nowMs: createdMs + 15_000,
  });
  assert.equal(rivalView.status, 'joinable');
  assert.equal(rivalView.buttonLabel, 'JOIN MATCH');
  assert.equal(rivalView.disabled, false);

  // Full / ready / started room transitions to MATCH STARTED
  const startedView = computeInviteCardUiState({
    room: { ...baseRoom, status: 'ready', guestUid: 'uid_rival', guestName: 'RIVAL' },
    messageCreatedAtMs: createdMs,
    hostUid: 'uid_host',
    selfUid: 'uid_third',
    nowMs: createdMs + 25_000,
  });
  assert.equal(startedView.status, 'match_started');
  assert.equal(startedView.buttonLabel, 'MATCH STARTED');
  assert.equal(startedView.disabled, true);

  // Room older than 5 minutes transitions automatically to EXPIRED
  assert.equal(isInviteRoomExpired(createdMs, createdMs + INVITE_ROOM_TTL_MS - 1000), false);
  assert.equal(isInviteRoomExpired(createdMs, createdMs + INVITE_ROOM_TTL_MS + 1000), true);
  assert.equal(formatInviteRoomCountdown(createdMs, createdMs + INVITE_ROOM_TTL_MS + 5000), '00:00');
  const expiredView = computeInviteCardUiState({
    room: baseRoom,
    messageCreatedAtMs: createdMs,
    hostUid: 'uid_host',
    selfUid: 'uid_rival',
    nowMs: createdMs + INVITE_ROOM_TTL_MS + 5000,
  });
  assert.equal(expiredView.status, 'expired');
  assert.equal(expiredView.buttonLabel, 'EXPIRED');
  assert.equal(expiredView.disabled, true);
});

test('validateInviteRoomJoinAttempt returns exact messages for cancelled, expired, already joined, full, and missing rooms', () => {
  const createdMs = 1_700_000_000_000;
  const waitingRoom: InviteRoomRecord = {
    roomCode: 'RGM555',
    status: 'waiting',
    hostUid: 'host_uid',
    hostName: 'HOST',
    hostLevel: 5,
    hostAvatarId: 'human',
    hostPhotoUrl: '',
    guestUid: '',
    guestName: '',
    guestLevel: 0,
    guestAvatarId: 'human',
    guestPhotoUrl: '',
    createdAtMs: createdMs,
    updatedAtMs: createdMs,
  };

  assert.deepEqual(
    validateInviteRoomJoinAttempt({ room: null, roomCode: 'RGM555', selfUid: 'guest_uid', nowMs: createdMs + 1000 }),
    { ok: false, code: 'not_found', message: 'Room RGM555 not found.' },
  );
  assert.deepEqual(
    validateInviteRoomJoinAttempt({ room: { ...waitingRoom, status: 'cancelled' }, roomCode: 'RGM555', selfUid: 'guest_uid', nowMs: createdMs + 1000 }),
    { ok: false, code: 'cancelled', message: 'Room was cancelled.' },
  );
  assert.deepEqual(
    validateInviteRoomJoinAttempt({ room: { ...waitingRoom, status: 'cancelled' }, roomCode: 'RGM555', selfUid: 'host_uid', nowMs: createdMs + 1000 }),
    { ok: false, code: 'cancelled', message: 'Room was cancelled.' },
  );
  assert.deepEqual(
    validateInviteRoomJoinAttempt({ room: waitingRoom, roomCode: 'RGM555', selfUid: 'host_uid', nowMs: createdMs + 1000 }),
    { ok: false, code: 'already_joined', message: 'Room already joined.' },
  );
  assert.deepEqual(
    validateInviteRoomJoinAttempt({
      room: { ...waitingRoom, status: 'ready', guestUid: 'guest_uid', guestName: 'GUEST' },
      roomCode: 'RGM555',
      selfUid: 'guest_uid',
      nowMs: createdMs + 2000,
    }),
    { ok: false, code: 'already_joined', message: 'Room already joined.' },
  );
  assert.deepEqual(
    validateInviteRoomJoinAttempt({
      room: { ...waitingRoom, status: 'ready', guestUid: 'guest_uid', guestName: 'GUEST' },
      roomCode: 'RGM555',
      selfUid: 'third_uid',
      nowMs: createdMs + 2000,
    }),
    { ok: false, code: 'full', message: 'Room is already full.' },
  );
  assert.deepEqual(
    validateInviteRoomJoinAttempt({
      room: waitingRoom,
      roomCode: 'RGM555',
      selfUid: 'guest_uid',
      nowMs: createdMs + INVITE_ROOM_TTL_MS + 1000,
    }),
    { ok: false, code: 'expired', message: 'Room has expired.' },
  );
  assert.deepEqual(
    validateInviteRoomJoinAttempt({
      room: waitingRoom,
      roomCode: 'RGM555',
      selfUid: 'guest_uid',
      nowMs: createdMs + 10_000,
    }),
    { ok: true },
  );
});

test('buildDuelRosterFromInviteRoom constructs balanced 1v1 Alpha vs Bravo roster for host and guest', () => {
  const save = createDefaultSaveData();
  const room: InviteRoomRecord = {
    roomCode: 'RGM777',
    status: 'ready',
    hostUid: 'host_1',
    hostName: 'NEO',
    hostLevel: 15,
    hostAvatarId: 'robot',
    hostPhotoUrl: 'https://lh3.googleusercontent.com/stale-host.png',
    hostAvatarSource: 'preset',
    hostEquippedAvatarId: 'cyber_knight',
    hostEquippedAvatarFrameId: 'frame_solar',
    guestUid: 'guest_2',
    guestName: 'VEX',
    guestLevel: 9,
    guestAvatarId: 'human',
    guestPhotoUrl: 'https://lh3.googleusercontent.com/guest.png',
    guestAvatarSource: 'google',
    guestEquippedAvatarId: 'apex_runner',
    guestEquippedAvatarFrameId: 'frame_emerald',
    createdAtMs: Date.now(),
    updatedAtMs: Date.now(),
  };

  const hostRoster = buildDuelRosterFromInviteRoom(room, 'host_1', save);
  assert.equal(hostRoster.userTeam, 'alpha');
  assert.equal(hostRoster.runners.length, 2);
  assert.equal(hostRoster.runners[0].isLocalPlayer, true);
  assert.equal(hostRoster.runners[1].playerName, 'VEX');
  assert.equal(hostRoster.runners[1].equippedAvatarId, 'apex_runner');
  assert.equal(hostRoster.runners[1].equippedAvatarFrameId, 'frame_emerald');
  assert.equal(hostRoster.runners[1].avatarSource, 'google');
  assert.equal(hostRoster.runners[1].photoUrl, 'https://lh3.googleusercontent.com/guest.png');

  const guestRoster = buildDuelRosterFromInviteRoom(room, 'guest_2', save);
  assert.equal(guestRoster.userTeam, 'bravo');
  assert.equal(guestRoster.runners[1].isLocalPlayer, true);
  assert.equal(guestRoster.runners[0].playerName, 'NEO');
  assert.equal(guestRoster.runners[0].equippedAvatarId, 'cyber_knight');
  assert.equal(guestRoster.runners[0].equippedAvatarFrameId, 'frame_solar');
  assert.equal(guestRoster.runners[0].avatarSource, 'preset');
  assert.equal(guestRoster.runners[0].photoUrl, '');
});

test('stunt combo multiplier scales monotonically with consecutive near-misses/jumps and populates HUDState', () => {
  assert.equal(computeStuntComboMultiplier(0), 1.0);
  assert.equal(computeStuntComboMultiplier(1), 1.2);
  assert.equal(computeStuntComboMultiplier(2), 1.5);
  assert.equal(computeStuntComboMultiplier(3), 2.0);
  assert.equal(computeStuntComboMultiplier(5), 3.0);
  assert.equal(computeStuntComboMultiplier(7), 4.0);
  assert.equal(computeStuntComboMultiplier(10), 5.0);

  const nearMissBonus = computeStuntComboBonusPoints('NEAR MISS', 3, false);
  const jumpBonus2x = computeStuntComboBonusPoints('OBSTACLE JUMP', 3, true);
  assert.equal(nearMissBonus, 90);
  assert.equal(jumpBonus2x, 240);

  const world = createRunnerWorld(createDefaultSaveData(), 42);
  const hud = extractHUDState(world.player, 'clear', 'day', 5, new Date(), {
    count: 4,
    timer: 3.2,
    reason: 'OBSTACLE JUMP',
  });
  assert.equal(hud.stuntComboCount, 4);
  assert.equal(hud.stuntComboMultiplier, 2.5);
  assert.equal(hud.stuntComboTimer, 3.2);
  assert.equal(hud.stuntComboMaxDuration, STUNT_COMBO_DECAY_SEC);
  assert.equal(hud.stuntComboReason, 'OBSTACLE JUMP');
});

test('balanced daytime/evening lighting avoids overexposed washout while keeping clear visibility', () => {
  const daySky = computeSkyboxVisualPreset('day', 'clear');
  const eveningSky = computeSkyboxVisualPreset('evening', 'clear');
  assert.ok(daySky.exposure >= 0.85 && daySky.exposure <= 0.96, `day exposure ${daySky.exposure} should stay crisp and not blown out`);
  assert.ok(eveningSky.exposure >= 0.85 && eveningSky.exposure <= 0.96);

  const dayLight = computeSceneLightingPreset(DISTRICT_ZONES[0], 'day', 'clear');
  assert.ok(dayLight.environmentIntensity <= 0.85, 'daytime environment intensity should stay controlled for crisp asset readability');
});

test('filterVisibleChatMessages automatically removes expired 1v1 invite cards while keeping active invites and normal chat', () => {
  const nowMs = 1_700_000_500_000;
  const freshMs = nowMs - 45_000;
  const expiredMs = nowMs - INVITE_ROOM_TTL_MS - 5_000;

  const rooms: Record<string, InviteRoomRecord> = {
    RGM111: {
      roomCode: 'RGM111',
      status: 'waiting',
      hostUid: 'h1',
      hostName: 'NOVA',
      hostLevel: 5,
      hostAvatarId: 'human',
      hostPhotoUrl: '',
      guestUid: '',
      guestName: '',
      guestLevel: 0,
      guestAvatarId: 'human',
      guestPhotoUrl: '',
      createdAtMs: freshMs,
      updatedAtMs: freshMs,
    },
    RGM222: {
      roomCode: 'RGM222',
      status: 'waiting',
      hostUid: 'h2',
      hostName: 'OLDHOST',
      hostLevel: 7,
      hostAvatarId: 'robot',
      hostPhotoUrl: '',
      guestUid: '',
      guestName: '',
      guestLevel: 0,
      guestAvatarId: 'human',
      guestPhotoUrl: '',
      createdAtMs: expiredMs,
      updatedAtMs: expiredMs,
    },
    RGM333: {
      roomCode: 'RGM333',
      status: 'cancelled',
      hostUid: 'h3',
      hostName: 'CANCELLED',
      hostLevel: 9,
      hostAvatarId: 'human',
      hostPhotoUrl: '',
      guestUid: '',
      guestName: '',
      guestLevel: 0,
      guestAvatarId: 'human',
      guestPhotoUrl: '',
      createdAtMs: freshMs,
      updatedAtMs: nowMs,
    },
  };

  const messages = [
    { id: 'm1', text: 'Welcome to Cyber Downtown!', createdAtMs: expiredMs },
    { id: 'm2', text: formatInviteChatMessageText('NOVA', 'RGM111', 'world'), createdAtMs: freshMs, messageType: 'invite' as const, roomCode: 'RGM111' },
    { id: 'm3', text: formatInviteChatMessageText('OLDHOST', 'RGM222', 'world'), createdAtMs: expiredMs, messageType: 'invite' as const, roomCode: 'RGM222' },
    { id: 'm4', text: formatInviteChatMessageText('CANCELLED', 'RGM333', 'world'), createdAtMs: freshMs, messageType: 'invite' as const, roomCode: 'RGM333' },
    { id: 'm5', text: formatInviteChatMessageText('ORPHAN', 'RGM444', 'world'), createdAtMs: expiredMs, messageType: 'invite' as const, roomCode: 'RGM444' },
  ];

  assert.equal(isInviteChatMessageExpired(messages[0], rooms, nowMs), false);
  assert.equal(isInviteChatMessageExpired(messages[1], rooms, nowMs), false);
  assert.equal(isInviteChatMessageExpired(messages[2], rooms, nowMs), true);
  assert.equal(isInviteChatMessageExpired(messages[3], rooms, nowMs), true);
  assert.equal(isInviteChatMessageExpired(messages[4], rooms, nowMs), true);

  const visible = filterVisibleChatMessages(messages, rooms, nowMs);
  assert.deepEqual(
    visible.map((m) => m.id),
    ['m1', 'm2'],
  );
});

