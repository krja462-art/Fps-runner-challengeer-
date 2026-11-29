import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AD_REWARD_COINS,
  applyGameSettings,
  applyGoogleAuthToSave,
  clearGoogleAvatarOnSignOut,
  createDefaultSaveData,
  getHoverboardSpeedBoostPct,
  getHoverboardSpeedMultiplier,
  getMagnetDuration,
  getMultiplierDuration,
  getRunnerLevelFromSave,
  getTodayDateKey,
  getUpgradeCost,
  grantAdReward,
  purchaseOrEquipTrail,
  purchaseUpgrade,
  recordRunOutcome,
  recordSquadMatchResult,
  resolveSignedInPlayerName,
  sanitizePhotoUrl,
  sanitizePlayerName,
  updatePlayerProfile,
} from './economy';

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

