import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generatePlayerIdFromUid,
  isFriendInList,
  isValidPlayerId,
  makeSafeFriendUid,
  normalizeFriendsList,
  normalizePlayerId,
  removeFriendFromList,
  sanitizeFriendEntry,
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
