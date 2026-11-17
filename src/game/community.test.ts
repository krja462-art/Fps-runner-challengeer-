import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDisplayLeaderboard,
  formatChatTimestamp,
  orderChatMessagesChronologically,
  sanitizeChatText,
  type DailyLeaderboardRow,
  type LobbyChatMessage,
} from './community';
import { createDefaultSaveData, getTodayDateKey } from './economy';

test('sanitizeChatText trims collapses whitespace and clamps to 240 chars', () => {
  assert.equal(sanitizeChatText('   '), '');
  assert.equal(sanitizeChatText('  GG   guys!  '), 'GG guys!');
  const longText = 'A'.repeat(280);
  assert.equal(sanitizeChatText(longText).length, 240);
});

test('orderChatMessagesChronologically deduplicates and orders oldest to newest', () => {
  const raw: LobbyChatMessage[] = [
    {
      messageId: 'm2',
      uid: 'u2',
      senderName: 'BETA',
      senderAvatarId: 'robot',
      senderPhotoUrl: '',
      text: 'Second',
      createdAtMs: 2000,
    },
    {
      messageId: 'm1',
      uid: 'u1',
      senderName: 'ALPHA',
      senderAvatarId: 'human',
      senderPhotoUrl: '',
      text: 'First',
      createdAtMs: 1000,
    },
    {
      messageId: 'm2',
      uid: 'u2',
      senderName: 'BETA',
      senderAvatarId: 'robot',
      senderPhotoUrl: '',
      text: 'Second updated',
      createdAtMs: 2000,
    },
  ];
  const ordered = orderChatMessagesChronologically(raw, 10);
  assert.equal(ordered.length, 2);
  assert.equal(ordered[0].messageId, 'm1');
  assert.equal(ordered[1].text, 'Second updated');
  assert.match(formatChatTimestamp(1_700_000_000_000), /^\d{2}:\d{2}$/);
});

test('buildDisplayLeaderboard ranks todayDistance descending and merges local runner', () => {
  const today = getTodayDateKey();
  const sampleGoogleAvatar = ['https:', '//lh3.googleusercontent.com/avatar.png'].join('');
  const save = {
    ...createDefaultSaveData(),
    playerName: 'Kartik',
    avatarSource: 'google' as const,
    photoUrl: sampleGoogleAvatar,
    todayDateKey: today,
    todayDistance: 1240,
    bestDistance: 2100,
  };

  const remote: DailyLeaderboardRow[] = [
    {
      entryId: `${today}_r1`,
      uid: 'r1',
      dayKey: today,
      playerName: 'NovaX',
      avatarId: 'robot',
      photoUrl: '',
      todayDistance: 1850,
      bestDistance: 3200,
      title: 'Apex Captain',
      updatedAtMs: 1000,
    },
    {
      entryId: `${today}_r2`,
      uid: 'r2',
      dayKey: today,
      playerName: 'OldDayRunner',
      avatarId: 'human',
      photoUrl: '',
      todayDistance: 9999,
      bestDistance: 9999,
      title: 'Phantom Runner',
      updatedAtMs: 1000,
    },
    {
      entryId: `1999-01-01_stale`,
      uid: 'stale',
      dayKey: '1999-01-01',
      playerName: 'StaleUser',
      avatarId: 'human',
      photoUrl: '',
      todayDistance: 99999,
      bestDistance: 99999,
      title: 'Legend',
      updatedAtMs: 500,
    },
  ];
  // Force r2 to have lower today distance cleanly
  remote[1].todayDistance = 420;

  const ranked = buildDisplayLeaderboard(remote, save, 'uid_kartik', today);
  assert.equal(ranked.length, 3);
  assert.equal(ranked[0].uid, 'r1');
  assert.equal(ranked[1].uid, 'uid_kartik');
  assert.equal(ranked[1].isLocal, true);
  assert.equal(ranked[1].photoUrl, sampleGoogleAvatar);
  assert.equal(ranked[2].uid, 'r2');
});
