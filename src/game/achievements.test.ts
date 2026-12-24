import test from 'node:test';
import assert from 'node:assert/strict';
import {
  claimAchievementReward,
  claimDailyMissionReward,
  computeDailyMissions,
  computeLevelScaledReward,
  computeRunnerAchievements,
  countClaimableShopRewards,
  createDefaultSaveData,
  getFeaturedAchievements,
  getPlayerRankTag,
  recordRunOutcome,
  resolveDifficultyForLevel,
  resolveEffectiveDifficulty,
  setDifficultyMode,
} from './economy';
import { computeHighwayStage } from './simulation';

test('computeRunnerAchievements returns 100 tiered badges with accurate unlock thresholds and coin rewards', () => {
  const defaultSave = createDefaultSaveData();
  const base = computeRunnerAchievements(defaultSave);
  assert.equal(base.length, 100);
  assert.equal(new Set(base.map((a) => a.id)).size, 100);
  assert.equal(new Set(base.map((a) => a.code)).size, 100);
  assert.equal(base.every((a) => !a.unlocked && !a.claimed && a.rewardCoins > 0), true);

  const proSave = {
    ...defaultSave,
    bestDistance: 15000,
    bestTopSpeedKmh: 170,
    coins: 2000,
    highScore: 105_000,
    matchesPlayed: 105,
    matchesWon: 28,
    totalDistance: 500_000, // Level 51
    magnetLevel: 4,
    multiplierLevel: 4,
    hoverboardLevel: 4,
    boardSpeedLevel: 2,
    totalNearMisses: 100,
    totalEventsSurvived: 35,
    bestStuntCombo: 12,
    totalCoinsCollected: 20_000,
    totalObstaclesJumped: 180,
    unlockedAvatars: Array.from({ length: 42 }, (_, i) => `av_${i}`),
    unlockedAvatarFrames: Array.from({ length: 42 }, (_, i) => `fr_${i}`),
  };
  const unlocked = computeRunnerAchievements(proSave);
  assert.equal(unlocked.filter((a) => a.unlocked).length, 100);
  assert.equal(unlocked.find((a) => a.id === 'marathon_runner')?.rarity, 'mythic');
  assert.equal(unlocked.find((a) => a.id === 'apex_unstoppable')?.rarity, 'mythic');
  assert.equal(unlocked.find((a) => a.id === 'king_sector')?.rarity, 'platinum');
  assert.equal(unlocked.find((a) => a.id === 'velocity_ace')?.code, 'BDG-21');
  assert.equal(unlocked.find((a) => a.id === 'iron_veteran')?.code, 'BDG-22');
  assert.equal(unlocked.find((a) => a.id === 'grand_master_score')?.code, 'BDG-23');
  assert.equal(unlocked.find((a) => a.id === 'highway_centurion')?.code, 'BDG-24');
  assert.equal(unlocked.find((a) => a.id === 'hurdle_jumper')?.code, 'BDG-25');
  assert.equal(unlocked.find((a) => a.id === 'parkour_legend')?.code, 'BDG-26');
  assert.equal(unlocked.find((a) => a.id === 'omega_grandmaster')?.code, 'BDG-50');
  assert.equal(unlocked.find((a) => a.id === 'eternal_monarch')?.code, 'BDG-90');
  assert.equal(unlocked.find((a) => a.id === 'centurion_apex')?.code, 'BDG-100');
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
  assert.equal(featured[2].id, 'duel_challenger');
});

test('recordRunOutcome accumulates nearMisses, eventsSurvived, bestStuntCombo, obstaclesJumped, and daily mission stats', () => {
  const day1 = '2026-12-15';
  const start = { ...createDefaultSaveData(), todayDateKey: day1 };
  const { save } = recordRunOutcome(start, 6200, 1600, 140, day1, 142, {
    nearMisses: 18,
    eventsSurvived: 11,
    bestStuntCombo: 7,
    obstaclesJumped: 26,
  });
  assert.equal(save.totalNearMisses, 18);
  assert.equal(save.totalEventsSurvived, 11);
  assert.equal(save.bestStuntCombo, 7);
  assert.equal(save.totalCoinsCollected, 140);
  assert.equal(save.totalObstaclesJumped, 26);
  assert.equal(save.todayDistance, 1600);
  assert.equal(save.todayCoinsCollected, 140);
  assert.equal(save.todayObstaclesJumped, 26);

  const badges = computeRunnerAchievements(save);
  assert.equal(badges.find((b) => b.id === 'near_miss_ace')?.unlocked, true);
  assert.equal(badges.find((b) => b.id === 'storm_survivor')?.unlocked, true);
  assert.equal(badges.find((b) => b.id === 'stunt_virtuoso')?.unlocked, true);
  assert.equal(badges.find((b) => b.id === 'hurdle_jumper')?.unlocked, true);
  assert.equal(badges.find((b) => b.id === 'parkour_legend')?.unlocked, false);

  // Daily missions complete and pay coins cleanly once per day
  const missions = computeDailyMissions(save, day1);
  assert.equal(missions.find((m) => m.id === 'daily_distance_1500')?.completed, true);
  assert.equal(missions.find((m) => m.id === 'daily_coins_100')?.completed, true);
  assert.equal(missions.find((m) => m.id === 'daily_jumps_12')?.completed, true);
  assert.equal(missions.find((m) => m.id === 'daily_distance_4000')?.completed, false);
  assert.ok(countClaimableShopRewards(save, day1) >= 4);

  const claimRes = claimDailyMissionReward(save, 'daily_jumps_12', day1);
  assert.equal(claimRes.claimed, true);
  assert.equal(claimRes.rewardCoins, 40);
  assert.equal(claimRes.save.coins, save.coins + 40);

  // Double-claim prevented on same day
  const dupMission = claimDailyMissionReward(claimRes.save, 'daily_jumps_12', day1);
  assert.equal(dupMission.claimed, false);
  assert.equal(dupMission.rewardCoins, 0);

  // Achievement reward claimable once (rebalanced silver base = 50 at Lv.1)
  const achClaim = claimAchievementReward(claimRes.save, 'hurdle_jumper');
  assert.equal(achClaim.claimed, true);
  assert.equal(achClaim.rewardCoins, 50);
  assert.equal(achClaim.save.coins, claimRes.save.coins + 50);

  const dupAch = claimAchievementReward(achClaim.save, 'hurdle_jumper');
  assert.equal(dupAch.claimed, false);

  // New calendar day resets daily missions while preserving lifetime stats & claimed achievements
  const nextDayMissions = computeDailyMissions(achClaim.save, '2026-12-16');
  assert.equal(nextDayMissions.every((m) => m.current === 0 && !m.completed && !m.claimed), true);
  assert.equal(
    computeRunnerAchievements(achClaim.save).find((b) => b.id === 'hurdle_jumper')?.claimed,
    true,
  );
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

test('getPlayerRankTag maps levels across Beginner through Apex Legend and rewards scale modestly with level', () => {
  assert.equal(getPlayerRankTag(1).label, 'BEGINNER');
  assert.equal(getPlayerRankTag(3).label, 'ROOKIE');
  assert.equal(getPlayerRankTag(6).label, 'RUNNER');
  assert.equal(getPlayerRankTag(9).label, 'PRO');
  assert.equal(getPlayerRankTag(14).label, 'VETERAN');
  assert.equal(getPlayerRankTag(20).label, 'ELITE');
  assert.equal(getPlayerRankTag(25).label, 'MASTER');
  assert.equal(getPlayerRankTag(35).label, 'GRANDMASTER');
  assert.equal(getPlayerRankTag(44).label, 'LEGEND');
  assert.equal(getPlayerRankTag(60).label, 'APEX LEGEND');

  assert.equal(computeLevelScaledReward(40, 1), 40);
  assert.ok(computeLevelScaledReward(40, 10) > 40);
  assert.ok(computeLevelScaledReward(40, 40) > computeLevelScaledReward(40, 10));
  assert.ok(computeLevelScaledReward(40, 100) <= 75, 'reward scaling must stay capped so shop progression stays balanced');

  const highLvSave = { ...createDefaultSaveData(), totalDistance: 120_000 }; // Lv.13
  const lowLvMissions = computeDailyMissions(createDefaultSaveData(), '2026-12-20');
  const highLvMissions = computeDailyMissions(highLvSave, '2026-12-20');
  assert.ok(highLvMissions[0].rewardCoins > lowLvMissions[0].rewardCoins);
  assert.ok(lowLvMissions[0].rewardCoins <= 50);
});

