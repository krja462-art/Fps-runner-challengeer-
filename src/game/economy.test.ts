import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AD_REWARD_COINS,
  createDefaultSaveData,
  getMagnetDuration,
  getMultiplierDuration,
  getUpgradeCost,
  grantAdReward,
  purchaseOrEquipTrail,
  purchaseUpgrade,
  recordRunOutcome,
  recordSquadMatchResult,
  resolveSignedInPlayerName,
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

test('grantAdReward and recordRunOutcome update wallet and high score', () => {
  const initial = createDefaultSaveData();
  const rewarded = grantAdReward(initial);
  assert.equal(rewarded.coins, initial.coins + AD_REWARD_COINS);

  const runRes = recordRunOutcome(rewarded, 2450, 410, 35);
  assert.equal(runRes.isNewHighScore, true);
  assert.equal(runRes.save.highScore, 2450);
  assert.equal(runRes.save.bestDistance, 410);
  assert.equal(runRes.save.coins, rewarded.coins + 35);
});

test('sanitizePlayerName and updatePlayerProfile clamp and fallback cleanly', () => {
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
