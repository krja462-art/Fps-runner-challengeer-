import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeRunnerAchievements,
  createDefaultSaveData,
  getFeaturedAchievements,
  recordRunOutcome,
  resolveDifficultyForLevel,
  resolveEffectiveDifficulty,
  setDifficultyMode,
} from './economy';
import { computeHighwayStage } from './simulation';

test('computeRunnerAchievements returns 20 tiered badges with accurate unlock thresholds', () => {
  const defaultSave = createDefaultSaveData();
  const base = computeRunnerAchievements(defaultSave);
  assert.equal(base.length, 20);
  assert.equal(base.every((a) => !a.unlocked), true);

  const proSave = {
    ...defaultSave,
    bestDistance: 15000,
    bestTopSpeedKmh: 152,
    coins: 2000,
    highScore: 18500,
    matchesWon: 12,
    totalDistance: 500_000, // Level 51
    magnetLevel: 2,
    multiplierLevel: 2,
    hoverboardLevel: 2,
    totalNearMisses: 100,
    totalEventsSurvived: 35,
    bestStuntCombo: 12,
    totalCoinsCollected: 6000,
  };
  const unlocked = computeRunnerAchievements(proSave);
  assert.equal(unlocked.filter((a) => a.unlocked).length, 20);
  assert.equal(unlocked.find((a) => a.id === 'marathon_runner')?.rarity, 'mythic');
  assert.equal(unlocked.find((a) => a.id === 'apex_unstoppable')?.rarity, 'mythic');
  assert.equal(unlocked.find((a) => a.id === 'king_sector')?.rarity, 'platinum');
});

test('getFeaturedAchievements prioritizes highest-rarity unlocked badges first', () => {
  const mixedSave = {
    ...createDefaultSaveData(),
    bestDistance: 350, // unlocks bronze first_sprint
    matchesWon: 5, // unlocks platinum king_sector
    coins: 1500, // unlocks gold coin_collector_3
  };
  const all = computeRunnerAchievements(mixedSave);
  const featured = getFeaturedAchievements(all, 3);
  assert.equal(featured.length, 3);
  assert.equal(featured[0].id, 'king_sector');
  assert.equal(featured[1].id, 'coin_collector_3');
  assert.equal(featured[2].id, 'first_sprint');
});

test('recordRunOutcome accumulates nearMisses, eventsSurvived, bestStuntCombo, and lifetime coins for BDG-15..20', () => {
  const start = createDefaultSaveData();
  const { save } = recordRunOutcome(start, 6200, 950, 140, undefined, 142, {
    nearMisses: 18,
    eventsSurvived: 11,
    bestStuntCombo: 7,
  });
  assert.equal(save.totalNearMisses, 18);
  assert.equal(save.totalEventsSurvived, 11);
  assert.equal(save.bestStuntCombo, 7);
  assert.equal(save.totalCoinsCollected, 140);

  const badges = computeRunnerAchievements(save);
  assert.equal(badges.find((b) => b.id === 'near_miss_ace')?.unlocked, true);
  assert.equal(badges.find((b) => b.id === 'storm_survivor')?.unlocked, true);
  assert.equal(badges.find((b) => b.id === 'stunt_virtuoso')?.unlocked, true);
  assert.equal(badges.find((b) => b.id === 'phantom_drifter')?.unlocked, false);
});

test('DifficultyMode supports manual Apex selection and Auto progression while Highway Stage escalates with distance', () => {
  assert.equal(resolveDifficultyForLevel(12).id, 'extreme');
  assert.equal(resolveDifficultyForLevel(16).id, 'apex');

  const base = createDefaultSaveData();
  assert.equal(resolveEffectiveDifficulty(base).id, 'chill');

  const apexSave = setDifficultyMode(base, 'apex');
  assert.equal(apexSave.difficultyMode, 'apex');
  assert.equal(resolveEffectiveDifficulty(apexSave).id, 'apex');
  assert.equal(resolveEffectiveDifficulty(apexSave).scoreMultiplier, 2.25);

  assert.equal(computeHighwayStage(100, 'classic').stage, 1);
  assert.equal(computeHighwayStage(400, 'classic').stage, 2);
  assert.equal(computeHighwayStage(750, 'classic').stage, 3);
  assert.equal(computeHighwayStage(1100, 'classic').stage, 4);
  assert.equal(computeHighwayStage(1500, 'classic').stage, 5);
  assert.equal(computeHighwayStage(0, 'apex').stage, 4);
  assert.equal(computeHighwayStage(360, 'apex').stage, 5);
});
