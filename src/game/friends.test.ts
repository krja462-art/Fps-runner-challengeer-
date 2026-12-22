import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_GAME_INVITE_MESSAGE,
  formatGameInviteCountdown,
  GAME_INVITE_TTL_MS,
  generatePlayerIdFromUid,
  isFriendCurrentlyOnline,
  isFriendInList,
  isGameInviteExpired,
  isValidPlayerId,
  makeSafeFriendUid,
  normalizeFriendsList,
  normalizePlayerId,
  PRESENCE_STALE_MS,
  removeFriendFromList,
  sanitizeFriendEntry,
  sanitizeInviteMessage,
  upsertFriendInList,
} from './friends';

test('makeSafeFriendUid preserves safe IDs and slugs arbitrary display names', () => {
  assert.equal(makeSafeFriendUid('uid_abc-123', 'Nova'), 'uid_abc-123');
  assert.equal(makeSafeFriendUid('', 'Cyber Blitz!'), 'runner_cyber_blitz');
  assert.equal(makeSafeFriendUid(undefined, '   '), 'runner_friend');
});

test('Player ID generator produces stable valid RGM-XXXXXX codes and normalizes inputs', () => {
  const idA1 = generatePlayerIdFromUid('uid_alpha_123');
  const idA2 = generatePlayerIdFromUid('uid_alpha_123');
  const idB = generatePlayerIdFromUid('uid_beta_456');

  assert.equal(idA1, idA2);
  assert.notEqual(idA1, idB);
  assert.equal(isValidPlayerId(idA1), true);
  assert.equal(isValidPlayerId(idB), true);
  assert.equal(isValidPlayerId('INVALID'), false);

  assert.equal(normalizePlayerId(' rgm7k4m2p '), 'RGM-7K4M2P');
  assert.equal(normalizePlayerId('7k4m2p'), 'RGM-7K4M2P');
  assert.equal(normalizePlayerId('RGM-7K4M2P'), 'RGM-7K4M2P');
});

test('sanitizeFriendEntry, upsertFriendInList, isFriendInList, and removeFriendFromList work deterministically', () => {
  const clean = sanitizeFriendEntry({
    friendUid: 'u_nova',
    friendName: '  Nova   X  ',
    playerId: 'RGM-7K4M2P',
    avatarId: 'robot',
    level: 145,
    avatarSource: 'preset',
    photoUrl: 'https://example.com/should-be-cleared.png',
    equippedAvatarId: 'nova_vanguard',
    equippedAvatarFrameId: 'frame_gold_crown',
    addedAtMs: 123456,
  });
  assert.ok(clean);
  assert.equal(clean.friendName, 'Nova X');
  assert.equal(clean.playerId, 'RGM-7K4M2P');
  assert.equal(clean.level, 100);
  assert.equal(clean.photoUrl, '');
  assert.equal(clean.equippedAvatarId, 'nova_vanguard');

  assert.equal(sanitizeFriendEntry({ friendUid: 'local_runner', friendName: 'ME' }), null);

  const first = upsertFriendInList([], {
    friendUid: 'u_nova',
    friendName: 'Nova X',
    playerId: 'RGM-7K4M2P',
    avatarId: 'robot',
    level: 12,
    addedAtMs: 1000,
  });
  assert.equal(first.list.length, 1);
  assert.equal(isFriendInList(first.list, 'u_nova'), true);
  assert.equal(isFriendInList(first.list, 'nova x'), true);
  assert.equal(isFriendInList(first.list, 'rgm-7k4m2p'), true);
  assert.equal(isFriendInList(first.list, 'unknown'), false);

  const updated = upsertFriendInList(first.list, {
    friendUid: 'u_nova',
    friendName: 'Nova Prime',
    avatarId: 'human',
    level: 18,
    addedAtMs: 2000,
  });
  assert.equal(updated.list.length, 1);
  assert.equal(updated.list[0].friendName, 'Nova Prime');

  const removed = removeFriendFromList(updated.list, 'u_nova');
  assert.equal(removed.length, 0);

  const normalized = normalizeFriendsList([
    { friendUid: 'a', friendName: 'Alpha', addedAtMs: 100 },
    { friendUid: 'b', friendName: 'Beta', addedAtMs: 500 },
    { friendUid: 'a', friendName: 'Alpha New', addedAtMs: 900 },
    null,
  ]);
  assert.equal(normalized.length, 2);
  assert.equal(normalized[0].friendUid, 'a');
  assert.equal(normalized[0].friendName, 'Alpha New');
});

test('isFriendCurrentlyOnline requires online flag and fresh heartbeat within PRESENCE_STALE_MS', () => {
  const now = 1_700_000_000_000;
  assert.equal(isFriendCurrentlyOnline(undefined, now), false);
  assert.equal(
    isFriendCurrentlyOnline({ uid: 'u1', online: false, status: 'offline', lastSeenAtMs: now }, now),
    false,
  );
  assert.equal(
    isFriendCurrentlyOnline({ uid: 'u1', online: true, status: 'offline', lastSeenAtMs: now }, now),
    false,
  );
  assert.equal(
    isFriendCurrentlyOnline(
      { uid: 'u1', online: true, status: 'online', lastSeenAtMs: now - PRESENCE_STALE_MS - 1 },
      now,
    ),
    false,
  );
  assert.equal(
    isFriendCurrentlyOnline(
      { uid: 'u1', online: true, status: 'online', lastSeenAtMs: now - 15_000 },
      now,
    ),
    true,
  );
  assert.equal(
    isFriendCurrentlyOnline(
      { uid: 'u1', online: true, status: 'in_match', lastSeenAtMs: now - 5_000 },
      now,
    ),
    true,
  );
});

test('direct game invite helpers sanitize messages, enforce 60s expiry, and format countdown', () => {
  const createdMs = 1_700_000_000_000;
  assert.equal(sanitizeInviteMessage('   '), DEFAULT_GAME_INVITE_MESSAGE);
  assert.equal(sanitizeInviteMessage('  Aaja   1v1\n sprint!  '), 'Aaja 1v1 sprint!');
  assert.equal(isGameInviteExpired({ status: 'pending', createdAtMs: createdMs }, createdMs + 10_000), false);
  assert.equal(
    isGameInviteExpired({ status: 'pending', createdAtMs: createdMs }, createdMs + GAME_INVITE_TTL_MS + 1),
    true,
  );
  assert.equal(isGameInviteExpired({ status: 'expired', createdAtMs: createdMs }, createdMs + 1000), true);
  assert.equal(formatGameInviteCountdown(createdMs, createdMs + 15_000), '00:45');
  assert.equal(formatGameInviteCountdown(createdMs, createdMs + GAME_INVITE_TTL_MS + 2000), '00:00');
});

