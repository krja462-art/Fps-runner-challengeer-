import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDisplayLeaderboard,
  formatChatTimestamp,
  getDailyTrophyForRow,
  getNextStreakRewardTier,
  orderChatMessagesChronologically,
  resolveDailyTrophyTiers,
  resolveTop10StreakDays,
  resolveTop10StreakReward,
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

test('resolveDailyTrophyTiers dynamically assigns gold, silver, and bronze strictly by daily distance', () => {
  const today = getTodayDateKey();
  const makeRow = (
    uid: string,
    playerName: string,
    todayDistance: number,
    bestDistance: number,
  ): DailyLeaderboardRow => ({
    entryId: `${today}_${uid}`,
    uid,
    dayKey: today,
    playerName,
    avatarId: 'human',
    photoUrl: '',
    todayDistance,
    bestDistance,
    title: 'Neon Runner',
    updatedAtMs: 1000,
  });

  // Intentionally unsorted order; high all-time bestDistance must NOT override higher todayDistance
  const rows: DailyLeaderboardRow[] = [
    makeRow('p4', 'FourthPlace', 500, 99999),
    makeRow('p2', 'SilverRunner', 2400, 3000),
    makeRow('p0', 'ZeroToday', 0, 50000),
    makeRow('p1', 'GoldRunner', 3900, 4100),
    makeRow('p3', 'BronzeRunner', 1450, 1800),
  ];

  const trophyMap = resolveDailyTrophyTiers(rows);
  assert.equal(getDailyTrophyForRow(rows[3], trophyMap), 'gold');
  assert.equal(getDailyTrophyForRow(rows[1], trophyMap), 'silver');
  assert.equal(getDailyTrophyForRow(rows[4], trophyMap), 'bronze');
  assert.equal(getDailyTrophyForRow(rows[0], trophyMap), null);
  assert.equal(getDailyTrophyForRow(rows[2], trophyMap), null);

  // When a 4th player overtakes daily distance, trophies dynamically reassign
  const updatedRows = rows.map((row) =>
    row.uid === 'p4' ? { ...row, todayDistance: 4500 } : row,
  );
  const updatedMap = resolveDailyTrophyTiers(updatedRows);
  assert.equal(updatedMap.p4, 'gold');
  assert.equal(updatedMap.p1, 'silver');
  assert.equal(updatedMap.p2, 'bronze');
  assert.equal(updatedMap.p3, undefined);
});

test('resolveTop10StreakDays and resolveTop10StreakReward grant tier rewards for multi-day Top 10 streaks', () => {
  const today = getTodayDateKey();
  const baseRow: DailyLeaderboardRow = {
    entryId: `${today}_u1`,
    uid: 'u1',
    dayKey: today,
    playerName: 'APEX',
    avatarId: 'robot',
    photoUrl: '',
    todayDistance: 3200,
    bestDistance: 9500,
    title: 'Neon Legend',
    updatedAtMs: 1000,
    top10StreakDays: 7,
  };

  assert.equal(resolveTop10StreakDays(baseRow, 1), 7);
  assert.equal(resolveTop10StreakDays(baseRow, 10), 7);
  // Outside Top 10 receives no streak or tier reward
  assert.equal(resolveTop10StreakDays(baseRow, 11), 0);
  assert.equal(resolveTop10StreakReward(11, 7), null);

  // Multi-day reward tiers for Top-10 positions
  assert.equal(resolveTop10StreakReward(5, 1), null);
  assert.equal(resolveTop10StreakReward(8, 2)?.id, 'supply_drop');
  assert.equal(resolveTop10StreakReward(4, 4)?.id, 'elite_crate');
  assert.equal(resolveTop10StreakReward(1, 7)?.id, 'weekly_loot_crate');
  assert.equal(resolveTop10StreakReward(1, 7)?.name, 'Weekly Loot Crate');

  // Next milestone progression
  assert.equal(getNextStreakRewardTier(1)?.id, 'supply_drop');
  assert.equal(getNextStreakRewardTier(3)?.id, 'elite_crate');
  assert.equal(getNextStreakRewardTier(5)?.id, 'weekly_loot_crate');
  assert.equal(getNextStreakRewardTier(7), null);
});
