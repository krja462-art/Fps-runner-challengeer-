import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeRunnerAchievements,
  createDefaultSaveData,
  getFeaturedAchievements,
} from './economy';

test('computeRunnerAchievements returns 8 tiered badges with accurate unlock thresholds', () => {
  const defaultSave = createDefaultSaveData();
  const base = computeRunnerAchievements(defaultSave);
  assert.equal(base.length, 8);
  assert.equal(base.every((a) => !a.unlocked), true);

  const proSave = {
    ...defaultSave,
    bestDistance: 1200,
    bestTopSpeedKmh: 152,
    coins: 2000,
    highScore: 18500,
    matchesWon: 6,
    totalDistance: 12_000_000, // 12,000 km -> Level 2
    magnetLevel: 2,
    multiplierLevel: 2,
    hoverboardLevel: 2,
  };
  const unlocked = computeRunnerAchievements(proSave);
  assert.equal(unlocked.filter((a) => a.unlocked).length, 8);
  assert.equal(unlocked.find((a) => a.id === 'marathon_runner')?.rarity, 'mythic');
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
