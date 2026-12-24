import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDisplayLeaderboard,
  buildDisplayWeeklyLeaderboard,
  filterChatMessagesForChannel,
  filterFreshChatMessages,
  formatChatTimestamp,
  formatFriendsOnlyMessage,
  FRIENDS_CHAT_TAG,
  getDailyTrophyForRow,
  getNextStreakRewardTier,
  isFriendsOnlyMessage,
  orderChatMessagesChronologically,
  resolveDailyTrophyTiers,
  resolveTop10StreakDays,
  resolveTop10StreakReward,
  sanitizeChatText,
  stripChatChannelTag,
  type DailyLeaderboardRow,
  type LobbyChatMessage,
  type WeeklyLeaderboardRow,
} from './community';
import {
  CHAT_MESSAGE_TTL_MS,
  createDefaultSaveData,
  getCurrentWeekKey,
  getTodayDateKey,
} from './economy';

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
  const ordered = orderChatMessagesChronologically(raw, 10, 5000);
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
      avatarSource: 'preset',
      equippedAvatarId: 'neon_pilot',
      equippedAvatarFrameId: 'frame_gold_crown',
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
  assert.equal(ranked[0].equippedAvatarId, 'neon_pilot');
  assert.equal(ranked[0].equippedAvatarFrameId, 'frame_gold_crown');
  assert.equal(ranked[0].avatarSource, 'preset');
  assert.equal(ranked[1].uid, 'uid_kartik');
  assert.equal(ranked[1].isLocal, true);
  assert.equal(ranked[1].photoUrl, sampleGoogleAvatar);
  assert.equal(ranked[1].equippedAvatarId, save.equippedAvatarId);
  assert.equal(ranked[1].equippedAvatarFrameId, save.equippedAvatarFrameId);
  assert.equal(ranked[2].uid, 'r2');

  // Switching to preset clears stale remote Google photo immediately
  const presetSave = { ...save, avatarSource: 'preset' as const };
  const rankedPreset = buildDisplayLeaderboard(
    [{ ...remote[0], uid: 'uid_kartik', entryId: `${today}_uid_kartik`, photoUrl: sampleGoogleAvatar }],
    presetSave,
    'uid_kartik',
    today,
  );
  assert.equal(rankedPreset[0].avatarSource, 'preset');
  assert.equal(rankedPreset[0].photoUrl, '');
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

test('filterFreshChatMessages auto-expires messages older than 24 hours', () => {
  const now = 1_800_000_000_000;
  const messages: LobbyChatMessage[] = [
    {
      messageId: 'old',
      uid: 'u1',
      senderName: 'OldRunner',
      senderAvatarId: 'human',
      senderPhotoUrl: '',
      text: 'Expired yesterday',
      createdAtMs: now - CHAT_MESSAGE_TTL_MS - 1_000,
    },
    {
      messageId: 'fresh',
      uid: 'u2',
      senderName: 'FreshRunner',
      senderAvatarId: 'robot',
      senderPhotoUrl: '',
      text: 'Still live today',
      createdAtMs: now - 30_000,
    },
  ];
  const fresh = filterFreshChatMessages(messages, now);
  assert.equal(fresh.length, 1);
  assert.equal(fresh[0].messageId, 'fresh');

  const ordered = orderChatMessagesChronologically(messages, 50, now);
  assert.equal(ordered.length, 1);
  assert.equal(ordered[0].messageId, 'fresh');
});

test('getCurrentWeekKey and buildDisplayWeeklyLeaderboard scope entries by ISO week', () => {
  const wk = getCurrentWeekKey(new Date('2026-12-19T12:00:00Z'));
  assert.match(wk, /^\d{4}-W\d{2}$/);

  const save = {
    ...createDefaultSaveData(),
    playerName: 'Kartik',
    todayDistance: 450,
    bestDistance: 1200,
  };
  const remote: WeeklyLeaderboardRow[] = [
    {
      entryId: `${wk}_r1`,
      uid: 'r1',
      weekKey: wk,
      playerName: 'ApexBot',
      avatarId: 'robot',
      photoUrl: '',
      weeklyDistance: 2800,
      bestDistance: 3500,
      title: 'Apex Captain',
      updatedAtMs: 1000,
    },
    {
      entryId: '2020-W01_old',
      uid: 'old',
      weekKey: '2020-W01',
      playerName: 'StaleWeek',
      avatarId: 'human',
      photoUrl: '',
      weeklyDistance: 99999,
      bestDistance: 99999,
      title: 'Old',
      updatedAtMs: 100,
    },
  ];

  const weekly = buildDisplayWeeklyLeaderboard(remote, save, 'u_local', wk, 1100);
  assert.equal(weekly.length, 2);
  assert.equal(weekly[0].uid, 'r1');
  assert.equal(weekly[0].todayDistance, 2800);
  assert.equal(weekly[1].uid, 'u_local');
  assert.equal(weekly[1].todayDistance, 1100);
  assert.equal(weekly[1].isLocal, true);
});

test('private Friends chat messages are hidden from World and visible only to self and friends', () => {
  assert.equal(isFriendsOnlyMessage(`${FRIENDS_CHAT_TAG} Yo squad!`), true);
  assert.equal(isFriendsOnlyMessage('[friends] lowercase works'), true);
  assert.equal(isFriendsOnlyMessage('Normal world message'), false);

  const tagged = formatFriendsOnlyMessage('Meet me at checkpoint!');
  assert.equal(tagged, '[FRIENDS] Meet me at checkpoint!');
  assert.equal(formatFriendsOnlyMessage(tagged), tagged);
  assert.equal(formatFriendsOnlyMessage('X'.repeat(280)).length, 240);
  assert.equal(stripChatChannelTag(tagged), 'Meet me at checkpoint!');
  assert.equal(stripChatChannelTag('[TEAM] Legacy msg'), 'Legacy msg');

  const friends = [
    {
      friendUid: 'u_friend',
      friendName: 'ARJUN',
      avatarId: 'human' as const,
      photoUrl: '',
      level: 8,
      addedAtMs: 1000,
    },
  ];
  const messages: LobbyChatMessage[] = [
    {
      messageId: 'w1',
      uid: 'u_stranger',
      senderName: 'STRANGER',
      senderAvatarId: 'robot',
      senderPhotoUrl: '',
      text: 'Hello World!',
      createdAtMs: 1000,
    },
    {
      messageId: 'f_self',
      uid: 'u_me',
      senderName: 'ME',
      senderAvatarId: 'human',
      senderPhotoUrl: '',
      text: '[FRIENDS] Private hello from me',
      createdAtMs: 2000,
    },
    {
      messageId: 'f_friend',
      uid: 'u_friend',
      senderName: 'ARJUN',
      senderAvatarId: 'human',
      senderPhotoUrl: '',
      text: '[FRIENDS] Saw your private msg!',
      createdAtMs: 3000,
    },
    {
      messageId: 'f_stranger',
      uid: 'u_stranger',
      senderName: 'STRANGER',
      senderAvatarId: 'robot',
      senderPhotoUrl: '',
      text: '[FRIENDS] Secret from non-friend',
      createdAtMs: 4000,
    },
  ];

  const worldMsgs = filterChatMessagesForChannel(messages, 'world', 'u_me', friends);
  assert.deepEqual(
    worldMsgs.map((m) => m.messageId),
    ['w1'],
  );

  const friendMsgs = filterChatMessagesForChannel(messages, 'friends', 'u_me', friends);
  assert.deepEqual(
    friendMsgs.map((m) => m.messageId),
    ['f_self', 'f_friend'],
  );
});

