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
  getHoverboardSpeedBoostPct,
  getHoverboardSpeedMultiplier,
  getMagnetDuration,
  getMultiplierDuration,
  getRunnerLevelFromSave,
  getTodayDateKey,
  getUpgradeCost,
  grantAdReward,
  HAPTIC_INTENSITY_OPTIONS,
  purchaseOrEquipTrail,
  purchaseUpgrade,
  recordRunOutcome,
  recordSquadMatchResult,
  resetGameSettings,
  resolveSignedInPlayerName,
  sanitizePhotoUrl,
  sanitizePlayerName,
  shouldShowWelcomeGiftModal,
  updatePlayerProfile,
  WELCOME_GIFT_COINS,
} from './economy';
import { WELCOME_GIFT_AVATAR_ID, WELCOME_GIFT_FRAME_ID } from './avatarCatalog';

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

test('boardSpeed upgrade increases hoverboard speed multiplier and persists in shop purchases', () => {
  assert.equal(getHoverboardSpeedMultiplier(1), 1.18);
  assert.equal(getHoverboardSpeedMultiplier(5), 1.46);
  assert.equal(getHoverboardSpeedBoostPct(1), 18);
  assert.equal(getHoverboardSpeedBoostPct(5), 46);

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

