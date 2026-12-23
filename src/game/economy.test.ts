import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AD_REWARD_COINS,
  applyGameSettings,
  applyGoogleAuthToSave,
  canClaimDailyAdReward,
  claimDailyAdReward,
  claimWelcomeAvatarBundle,
  claimWelcomeCoinBonus,
  clearGoogleAvatarOnSignOut,
  computeTopHardBadgesForProfile,
  createDefaultSaveData,
  DAILY_AD_REWARD_COINS,
  DEFAULT_GAME_SETTINGS,
  dismissWelcomeGiftModal,
  generateDailyRewardSchedule,
  getHoverboardSpeedBoostPct,
  getHoverboardSpeedMultiplier,
  getMagnetDuration,
  getMultiplierDuration,
  getRunnerLevelFromSave,
  getTodayDateKey,
  getUpgradeCost,
  grantAdReward,
  HAPTIC_INTENSITY_OPTIONS,
  mergeCloudAndLocalSave,
  purchaseOrEquipAvatar,
  purchaseOrEquipTrail,
  purchaseUpgrade,
  recordRunOutcome,
  recordSquadMatchResult,
  resetGameSettings,
  resolveSignedInPlayerName,
  sanitizePhotoUrl,
  sanitizePlayerName,
  shouldShowWelcomeGiftModal,
  unequipAvatarToGoogle,
  updatePlayerProfile,
  WELCOME_GIFT_COINS,
} from './economy';
import { DEFAULT_AVATAR_ID, WELCOME_GIFT_AVATAR_ID, WELCOME_GIFT_FRAME_ID } from './avatarCatalog';
import type { PersistentSaveData } from './types';

test('upgrade duration and cost scaling', () => {
  assert.equal(getMagnetDuration(1), 10);
  assert.equal(getMagnetDuration(3), 15);
  assert.equal(getMultiplierDuration(1), 10);
  assert.equal(getMultiplierDuration(2), 12.5);
  assert.ok(getUpgradeCost('magnet', 2) > getUpgradeCost('magnet', 1));
});

test('purchaseUpgrade deducts coins and increments level', () => {
  const initial = { ...createDefaultSaveData(), coins: 500 };
  const cost = getUpgradeCost('magnet', 1);
  const { save, success } = purchaseUpgrade(initial, 'magnet');
  assert.equal(success, true);
  assert.equal(save.magnetLevel, 2);
  assert.equal(save.coins, 500 - cost);

  const broke = { ...createDefaultSaveData(), coins: 10 };
  const failRes = purchaseUpgrade(broke, 'multiplier');
  assert.equal(failRes.success, false);
  assert.equal(failRes.save.multiplierLevel, 1);
});

test('purchaseOrEquipTrail unlocks and equips hoverboard trails', () => {
  const initial = { ...createDefaultSaveData(), coins: 200 };
  const res = purchaseOrEquipTrail(initial, 'solar_flare');
  assert.equal(res.success, true);
  assert.equal(res.save.equippedTrail, 'solar_flare');
  assert.equal(res.save.coins, 50);
  assert.ok(res.save.unlockedTrails.includes('solar_flare'));

  // Equipping an already-unlocked trail costs 0
  const equipDefault = purchaseOrEquipTrail(res.save, 'cyan_pulse');
  assert.equal(equipDefault.success, true);
  assert.equal(equipDefault.save.equippedTrail, 'cyan_pulse');
  assert.equal(equipDefault.save.coins, 50);
});

test('grantAdReward and recordRunOutcome accumulate todayDistance and roll over across dates', () => {
  const initial = createDefaultSaveData();
  const rewarded = grantAdReward(initial);
  assert.equal(rewarded.coins, initial.coins + AD_REWARD_COINS);

  const day1 = '2026-11-17';
  const day2 = '2026-11-18';
  const run1 = recordRunOutcome(rewarded, 2450, 410, 35, day1);
  assert.equal(run1.isNewHighScore, true);
  assert.equal(run1.save.highScore, 2450);
  assert.equal(run1.save.bestDistance, 410);
  assert.equal(run1.save.todayDateKey, day1);
  assert.equal(run1.save.todayDistance, 410);
  assert.equal(run1.save.coins, rewarded.coins + 35);

  // Same-day run accumulates todayDistance and totalDistance
  const run2 = recordRunOutcome(run1.save, 1200, 290, 20, day1);
  assert.equal(run2.save.todayDistance, 700);
  assert.equal(run2.save.totalDistance, 700);
  assert.equal(run2.save.bestDistance, 410);

  // Next-day run resets todayDistance while accumulating totalDistance and preserving bestDistance
  const runNextDay = recordRunOutcome(run2.save, 800, 150, 10, day2);
  assert.equal(runNextDay.save.todayDateKey, day2);
  assert.equal(runNextDay.save.todayDistance, 150);
  assert.equal(runNextDay.save.totalDistance, 850);
  assert.equal(runNextDay.save.bestDistance, 410);
  assert.equal(getRunnerLevelFromSave(runNextDay.save), 1);

  // Crossing 10,000 KM advances to Level 2, crossing 20,000 KM advances to Level 3
  const toL2 = recordRunOutcome(runNextDay.save, 5000, 9_150, 50, day2);
  assert.equal(toL2.save.totalDistance, 10_000);
  assert.equal(getRunnerLevelFromSave(toL2.save), 2);
  const toL3 = recordRunOutcome(toL2.save, 9000, 10_000, 100, day2);
  assert.equal(toL3.save.totalDistance, 20_000);
  assert.equal(getRunnerLevelFromSave(toL3.save), 3);

  assert.match(getTodayDateKey(new Date('2026-11-17T08:00:00Z')), /^2026-11-17$/);
});

test('sanitizePlayerName, updatePlayerProfile, and Google auto avatar/name resolve cleanly', () => {
  assert.equal(sanitizePlayerName('   '), 'PLAYER');
  assert.equal(sanitizePlayerName('  Apex   King  '), 'Apex King');
  assert.equal(sanitizePlayerName('SuperLongCyberRunner12345'), 'SuperLongCyberRu');

  const base = createDefaultSaveData();
  const updated = updatePlayerProfile(base, '  NeonAce  ', 'robot');
  assert.equal(updated.playerName, 'NeonAce');
  assert.equal(updated.avatarStyle, 'robot');

  assert.equal(resolveSignedInPlayerName('PLAYER', 'Kartik Runner'), 'Kartik Runner');
  assert.equal(resolveSignedInPlayerName('NeonAce', 'Kartik Runner'), 'NeonAce');
  assert.equal(resolveSignedInPlayerName('PLAYER', null), 'PLAYER');

  const sampleGoogleAvatar = ['https:', '//lh3.googleusercontent.com/photo.jpg'].join('');
  assert.equal(sanitizePhotoUrl(sampleGoogleAvatar), sampleGoogleAvatar);
  assert.equal(sanitizePhotoUrl('javascript:alert(1)'), '');

  const lowResGooglePhoto = 'https://lh3.googleusercontent.com/a/ACg8ocK12345=s96-c';
  assert.equal(
    sanitizePhotoUrl(lowResGooglePhoto),
    'https://lh3.googleusercontent.com/a/ACg8ocK12345=s512-c',
  );
  assert.equal(
    sanitizePhotoUrl('https://lh3.googleusercontent.com/a/ACg8ocK12345?sz=64'),
    'https://lh3.googleusercontent.com/a/ACg8ocK12345?sz=512',
  );

  const signedIn = applyGoogleAuthToSave(base, 'Kartik Pro', sampleGoogleAvatar, true);
  assert.equal(signedIn.playerName, 'Kartik Pro');
  assert.equal(signedIn.photoUrl, sampleGoogleAvatar);
  assert.equal(signedIn.avatarSource, 'google');

  const signedOut = clearGoogleAvatarOnSignOut(signedIn);
  assert.equal(signedOut.photoUrl, '');
  assert.equal(signedOut.avatarSource, 'preset');
});

test('recordSquadMatchResult tracks wins, matches played, and bonus coins', () => {
  const base = createDefaultSaveData();
  const afterWin = recordSquadMatchResult(base, true, 250);
  assert.equal(afterWin.matchesPlayed, 1);
  assert.equal(afterWin.matchesWon, 1);
  assert.equal(afterWin.coins, base.coins + 250);

  const afterLoss = recordSquadMatchResult(afterWin, false, 250);
  assert.equal(afterLoss.matchesPlayed, 2);
  assert.equal(afterLoss.matchesWon, 1);
  assert.equal(afterLoss.coins, afterWin.coins);
});

test('applyGameSettings always enforces HD robot hands', () => {
  const base = createDefaultSaveData();
  const updated = applyGameSettings(base, { handStyle: 'human', graphicsQuality: 'medium' });
  assert.equal(updated.handStyle, 'robot');
  assert.equal(updated.graphicsQuality, 'medium');
});

test('boardSpeed upgrade increases hoverboard speed from 150 km/h base up to 200 km/h MAX and persists in shop purchases', () => {
  assert.equal(getHoverboardSpeedMultiplier(1), 1.5);
  assert.equal(getHoverboardSpeedMultiplier(5), 2.0);
  assert.equal(getHoverboardSpeedBoostPct(1), 50);
  assert.equal(getHoverboardSpeedBoostPct(5), 100);

  const initial = { ...createDefaultSaveData(), coins: 600 };
  const cost1 = getUpgradeCost('boardSpeed', 1);
  const res1 = purchaseUpgrade(initial, 'boardSpeed');
  assert.equal(res1.success, true);
  assert.equal(res1.save.boardSpeedLevel, 2);
  assert.equal(res1.save.coins, 600 - cost1);
  assert.ok(getHoverboardSpeedMultiplier(res1.save.boardSpeedLevel) > getHoverboardSpeedMultiplier(1));
});

test('hapticIntensity defaults to medium, accepts off/low/medium/high, and resets cleanly', () => {
  assert.equal(DEFAULT_GAME_SETTINGS.hapticIntensity, 'medium');
  assert.deepEqual(
    HAPTIC_INTENSITY_OPTIONS.map((o) => o.id),
    ['off', 'low', 'medium', 'high'],
  );

  const base = createDefaultSaveData();
  assert.equal(base.hapticIntensity, 'medium');

  const highSave = applyGameSettings(base, { hapticIntensity: 'high' });
  assert.equal(highSave.hapticIntensity, 'high');

  const offSave = applyGameSettings(highSave, { hapticIntensity: 'off' });
  assert.equal(offSave.hapticIntensity, 'off');

  const reset = resetGameSettings(offSave);
  assert.equal(reset.hapticIntensity, 'medium');
});

test('daily Watch Ad reward grants 200 coins once per day and tracks consecutive streak', () => {
  const base = createDefaultSaveData();
  const day1 = '2026-11-30';
  const day2 = '2026-12-01';
  const day5 = '2026-12-04';

  assert.equal(DAILY_AD_REWARD_COINS, 200);
  assert.equal(canClaimDailyAdReward(base, day1), true);

  const claim1 = claimDailyAdReward(base, day1);
  assert.equal(claim1.claimed, true);
  assert.equal(claim1.rewardCoins, 200);
  assert.equal(claim1.save.coins, base.coins + 200);
  assert.equal(claim1.save.dailyRewardStreak, 1);
  assert.equal(canClaimDailyAdReward(claim1.save, day1), false);

  // Duplicate claim on the same day is blocked
  const dup = claimDailyAdReward(claim1.save, day1);
  assert.equal(dup.claimed, false);
  assert.equal(dup.rewardCoins, 0);
  assert.equal(dup.save.coins, claim1.save.coins);

  // Consecutive next day increments streak
  const claim2 = claimDailyAdReward(claim1.save, day2);
  assert.equal(claim2.claimed, true);
  assert.equal(claim2.save.dailyRewardStreak, 2);

  // Skipping days resets streak to 1
  const claimGap = claimDailyAdReward(claim2.save, day5);
  assert.equal(claimGap.claimed, true);
  assert.equal(claimGap.save.dailyRewardStreak, 1);
});

test('first-time login Welcome Gift claims 200 starter coins and unlocks+equips exclusive Avatar & Frame', () => {
  const fresh = createDefaultSaveData();
  assert.equal(WELCOME_GIFT_COINS, 200);
  assert.equal(shouldShowWelcomeGiftModal(fresh), true);

  const afterCoins = claimWelcomeCoinBonus(fresh);
  assert.equal(afterCoins.claimed, true);
  assert.equal(afterCoins.save.coins, fresh.coins + 200);
  assert.equal(afterCoins.save.welcomeCoinClaimed, true);
  // Still open until avatar bundle claimed or dismissed
  assert.equal(shouldShowWelcomeGiftModal(afterCoins.save), true);

  const afterBundle = claimWelcomeAvatarBundle(afterCoins.save);
  assert.equal(afterBundle.claimed, true);
  assert.equal(afterBundle.save.welcomeBundleClaimed, true);
  assert.equal(afterBundle.save.equippedAvatarId, WELCOME_GIFT_AVATAR_ID);
  assert.equal(afterBundle.save.equippedAvatarFrameId, WELCOME_GIFT_FRAME_ID);
  assert.ok(afterBundle.save.unlockedAvatars.includes(WELCOME_GIFT_AVATAR_ID));
  assert.ok(afterBundle.save.unlockedAvatarFrames.includes(WELCOME_GIFT_FRAME_ID));
  assert.equal(shouldShowWelcomeGiftModal(afterBundle.save), false);

  // Dismissing hides modal immediately even without claiming
  const dismissed = dismissWelcomeGiftModal(fresh);
  assert.equal(shouldShowWelcomeGiftModal(dismissed), false);
});

test('computeTopHardBadgesForProfile returns up to 3 hardest badges ordered by runner level and distance', () => {
  const rookie = computeTopHardBadgesForProfile({
    level: 1,
    bestDistance: 120,
    totalDistance: 250,
    matchesWon: 0,
  });
  assert.equal(rookie.length, 3);

  const legend = computeTopHardBadgesForProfile({
    level: 25,
    bestDistance: 3500,
    totalDistance: 250_000,
    matchesWon: 30,
  });
  assert.equal(legend.length, 3);
  assert.ok(legend.every((b) => b.unlocked), 'legend runner should unlock all top 3 hard badges');
  assert.ok(
    legend.some((b) => b.rarity === 'mythic'),
    'legend runner top 3 hard badges should include mythic tier badges',
  );
  assert.notDeepEqual(
    rookie.map((b) => b.id),
    legend.map((b) => b.id),
    'hard badges should scale dynamically with user level and distance',
  );
});

test('automated 7-day Daily Reward system rotates Coins, HD Avatars, Avatar Frames, and scales across Cycle 2+', () => {
  let state = createDefaultSaveData();
  const days = [
    '2026-12-01',
    '2026-12-02',
    '2026-12-03',
    '2026-12-04',
    '2026-12-05',
    '2026-12-06',
    '2026-12-07',
    '2026-12-08',
  ];

  const scheduleCycle1 = generateDailyRewardSchedule(state, days[0]);
  assert.equal(scheduleCycle1.cycleNumber, 1);
  assert.equal(scheduleCycle1.slots.length, 7);
  assert.equal(scheduleCycle1.slots[0].kind, 'coins');
  assert.equal(scheduleCycle1.slots[1].kind, 'avatar');
  assert.equal(scheduleCycle1.slots[2].kind, 'coins');
  assert.equal(scheduleCycle1.slots[3].kind, 'frame');
  assert.equal(scheduleCycle1.slots[4].kind, 'coins');
  assert.equal(scheduleCycle1.slots[5].kind, 'avatar');
  assert.equal(scheduleCycle1.slots[6].kind, 'mega_bundle');
  assert.notEqual(
    scheduleCycle1.slots[1].avatarId,
    scheduleCycle1.slots[5].avatarId,
    'Day 2 and Day 6 should auto-select distinct HD Avatars',
  );
  assert.notEqual(
    scheduleCycle1.slots[3].frameId,
    scheduleCycle1.slots[6].frameId,
    'Day 4 and Day 7 should auto-select distinct Avatar Frames',
  );

  // Claim all 7 days consecutively
  const d1 = claimDailyAdReward(state, days[0]);
  assert.equal(d1.claimed, true);
  assert.equal(d1.rewardCoins, 200);
  state = d1.save;

  const d2 = claimDailyAdReward(state, days[1]);
  assert.equal(d2.claimed, true);
  assert.ok(d2.unlockedAvatarId, 'Day 2 should unlock an HD Avatar portrait');
  assert.ok(d2.save.unlockedAvatars.includes(d2.unlockedAvatarId!));
  state = d2.save;

  const d3 = claimDailyAdReward(state, days[2]);
  assert.equal(d3.rewardCoins, 300);
  state = d3.save;

  const d4 = claimDailyAdReward(state, days[3]);
  assert.ok(d4.unlockedFrameId, 'Day 4 should unlock an Avatar Frame');
  assert.ok(d4.save.unlockedAvatarFrames.includes(d4.unlockedFrameId!));
  state = d4.save;

  const d5 = claimDailyAdReward(state, days[4]);
  assert.equal(d5.rewardCoins, 400);
  state = d5.save;

  const d6 = claimDailyAdReward(state, days[5]);
  assert.ok(d6.unlockedAvatarId, 'Day 6 should unlock a second distinct HD Avatar');
  assert.notEqual(d6.unlockedAvatarId, d2.unlockedAvatarId);
  state = d6.save;

  const d7 = claimDailyAdReward(state, days[6]);
  assert.ok(d7.unlockedFrameId, 'Day 7 Mega Drop should unlock a Legendary/Epic Frame');
  assert.ok(d7.rewardCoins >= 500, 'Day 7 Mega Drop should also grant 500+ bonus coins');
  assert.equal(d7.streak, 7);
  state = d7.save;

  // Day 8 automatically starts Cycle 2 with scaled Day 1 coins (+250) and fresh unowned cosmetics
  const d8 = claimDailyAdReward(state, days[7]);
  assert.equal(d8.cycleNumber, 2);
  assert.equal(d8.dayInCycle, 1);
  assert.equal(d8.rewardCoins, 250);
});

test('mergeCloudAndLocalSave preserves higher career stats, union unlocks, upgrades, and same-day daily progress', () => {
  const todayKey = '2026-12-17';
  const local: PersistentSaveData = {
    ...createDefaultSaveData(),
    todayDateKey: todayKey,
    todayDistance: 450,
    todayCoinsCollected: 35,
    coins: 180,
    highScore: 3100,
    bestDistance: 610,
    totalDistance: 2400,
    magnetLevel: 3,
    unlockedTrails: ['cyan_pulse', 'solar_flare'],
    claimedDailyMissionIds: ['daily_dist_500'],
    claimedAchievementIds: ['ach_dist_500'],
  };

  const cloud = {
    playerName: 'APEX_RAVI',
    todayDateKey: todayKey,
    todayDistance: 820,
    todayCoinsCollected: 20,
    coins: 940,
    highScore: 9500,
    bestDistance: 1450,
    totalDistance: 8900,
    matchesPlayed: 12,
    matchesWon: 8,
    magnetLevel: 2,
    multiplierLevel: 4,
    unlockedTrails: ['cyan_pulse', 'plasma_violet'],
    equippedTrail: 'plasma_violet',
    claimedAchievementIds: ['ach_coins_500'],
    welcomeCoinClaimed: true,
  };

  const merged = mergeCloudAndLocalSave(
    local,
    cloud as unknown as Partial<typeof local>,
    todayKey,
  );

  assert.equal(merged.playerName, 'APEX_RAVI');
  assert.equal(merged.coins, 940);
  assert.equal(merged.highScore, 9500);
  assert.equal(merged.bestDistance, 1450);
  assert.equal(merged.totalDistance, 8900);
  assert.equal(merged.matchesPlayed, 12);
  assert.equal(merged.matchesWon, 8);
  assert.equal(merged.magnetLevel, 3, 'higher local magnet upgrade should be kept');
  assert.equal(merged.multiplierLevel, 4, 'higher cloud multiplier upgrade should be merged');
  assert.equal(merged.todayDistance, 820);
  assert.equal(merged.todayCoinsCollected, 35);
  assert.ok(merged.unlockedTrails.includes('solar_flare'));
  assert.ok(merged.unlockedTrails.includes('plasma_violet'));
  assert.ok(merged.claimedAchievementIds?.includes('ach_dist_500'));
  assert.ok(merged.claimedAchievementIds?.includes('ach_coins_500'));
  assert.equal(merged.welcomeCoinClaimed, true);

  // Stale cloud day should not overwrite fresh today counts
  const nextDayMerged = mergeCloudAndLocalSave(
    local,
    cloud as unknown as Partial<typeof local>,
    '2026-12-18',
  );
  assert.equal(nextDayMerged.todayDistance, 0);
  assert.deepEqual(nextDayMerged.claimedDailyMissionIds, []);
  assert.equal(mergeCloudAndLocalSave(local, null, todayKey).highScore, 3100);
});

test('unequipAvatarToGoogle switches to Google photo live, allows re-equipping custom avatar, and preserves choice on refresh', () => {
  const googlePhoto = 'https://lh3.googleusercontent.com/a/runner-avatar=s512-c';
  const base = createDefaultSaveData();

  // Signed-in player equips welcome/custom avatar
  const signedIn = applyGoogleAuthToSave(base, 'Kartik Runner', googlePhoto, true);
  assert.equal(signedIn.avatarSource, 'google');

  const bundled = claimWelcomeAvatarBundle(signedIn).save;
  const equipped = purchaseOrEquipAvatar(bundled, WELCOME_GIFT_AVATAR_ID);
  assert.equal(equipped.success, true);
  assert.equal(equipped.save.avatarSource, 'preset');
  assert.equal(equipped.save.equippedAvatarId, WELCOME_GIFT_AVATAR_ID);

  // Page refresh (forceGoogleAvatar=false) keeps equipped custom avatar
  const refreshedEquipped = applyGoogleAuthToSave(equipped.save, 'Kartik Runner', googlePhoto, false);
  assert.equal(refreshedEquipped.avatarSource, 'preset');
  assert.equal(refreshedEquipped.equippedAvatarId, WELCOME_GIFT_AVATAR_ID);

  // Unequip switches live back to Google photo
  const unequipped = unequipAvatarToGoogle(refreshedEquipped, googlePhoto);
  assert.equal(unequipped.usedGooglePhoto, true);
  assert.equal(unequipped.save.avatarSource, 'google');
  assert.equal(unequipped.save.photoUrl, googlePhoto);

  // Page refresh after unequip keeps Google photo active
  const refreshedGoogle = applyGoogleAuthToSave(unequipped.save, 'Kartik Runner', googlePhoto, false);
  assert.equal(refreshedGoogle.avatarSource, 'google');
  assert.equal(refreshedGoogle.photoUrl, googlePhoto);

  // Re-equipping an already-owned custom avatar switches back to preset
  const reEquipped = purchaseOrEquipAvatar(refreshedGoogle, WELCOME_GIFT_AVATAR_ID);
  assert.equal(reEquipped.success, true);
  assert.equal(reEquipped.save.avatarSource, 'preset');
  assert.equal(reEquipped.save.equippedAvatarId, WELCOME_GIFT_AVATAR_ID);

  // Guest without Google photo falls back to default avatar on unequip
  const guestBase = { ...base, equippedAvatarId: WELCOME_GIFT_AVATAR_ID, unlockedAvatars: [DEFAULT_AVATAR_ID, WELCOME_GIFT_AVATAR_ID] };
  const guestUnequip = unequipAvatarToGoogle(guestBase, null);
  assert.equal(guestUnequip.usedGooglePhoto, false);
  assert.equal(guestUnequip.save.avatarSource, 'preset');
  assert.equal(guestUnequip.save.equippedAvatarId, DEFAULT_AVATAR_ID);
});



