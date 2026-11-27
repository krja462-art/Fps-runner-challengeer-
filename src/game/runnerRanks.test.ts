import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createRankUpPreviewEvent,
  detectRunnerRankUp,
  enqueueLevelUpEvents,
  getNextRunnerRankTier,
  getRunnerRankTierForDistance,
  RUNNER_RANK_TIERS,
} from './runnerRanks';
import { getRunnerRankTitle, LEVEL_DISTANCE_STEP_KM } from './squadMatch';

test('RUNNER_RANK_TIERS matches getRunnerRankTitle at every distance threshold', () => {
  const sampleDistances = [0, 50, 119, 120, 299, 300, 599, 600, 999, 1000, 1450];
  for (const dist of sampleDistances) {
    const tier = getRunnerRankTierForDistance(dist);
    assert.equal(tier.title, getRunnerRankTitle(dist, 0), `title mismatch at ${dist}m`);
  }
  assert.equal(RUNNER_RANK_TIERS.length, 5);
  assert.equal(getNextRunnerRankTier(1)?.title, 'Neon Sprinter');
  assert.equal(getNextRunnerRankTier(5), null);
});

test('detectRunnerRankUp triggers once per rank promotion and suppresses duplicates', () => {
  // Below first promotion threshold (120m): no notification
  const beforeThreshold = detectRunnerRankUp({
    runDistance: 119.4,
    baseTotalDistance: 0,
    lastAnnouncedRankTier: 1,
    lastAnnouncedLevel: 1,
    nowMs: 1000,
  });
  assert.equal(beforeThreshold.events.length, 0);
  assert.equal(beforeThreshold.nextAnnouncedRankTier, 1);

  // Crossing 120m -> Neon Sprinter
  const rank2 = detectRunnerRankUp({
    runDistance: 120.2,
    baseTotalDistance: 0,
    lastAnnouncedRankTier: beforeThreshold.nextAnnouncedRankTier,
    lastAnnouncedLevel: beforeThreshold.nextAnnouncedLevel,
    nowMs: 2000,
  });
  assert.equal(rank2.events.length, 1);
  assert.equal(rank2.events[0].kind, 'rank');
  assert.equal(rank2.events[0].previousLabel, 'Metro Runner');
  assert.equal(rank2.events[0].newTitle, 'Neon Sprinter');
  assert.equal(rank2.events[0].badgeCode, 'RANK II');
  assert.equal(rank2.nextAnnouncedRankTier, 2);

  // Staying inside tier 2 must not re-fire
  const repeatRank2 = detectRunnerRankUp({
    runDistance: 245,
    baseTotalDistance: 0,
    lastAnnouncedRankTier: rank2.nextAnnouncedRankTier,
    lastAnnouncedLevel: rank2.nextAnnouncedLevel,
    nowMs: 3000,
  });
  assert.equal(repeatRank2.events.length, 0);

  // Crossing 300m -> Cyber Striker, 600m -> Apex Vanguard, 1000m -> Rail Legend
  const rank3 = detectRunnerRankUp({
    runDistance: 305,
    baseTotalDistance: 0,
    lastAnnouncedRankTier: repeatRank2.nextAnnouncedRankTier,
    lastAnnouncedLevel: repeatRank2.nextAnnouncedLevel,
    nowMs: 4000,
  });
  assert.equal(rank3.events[0]?.newTitle, 'Cyber Striker');
  assert.equal(rank3.events[0]?.accentTheme, 'amber');

  const rank4 = detectRunnerRankUp({
    runDistance: 610,
    baseTotalDistance: 0,
    lastAnnouncedRankTier: rank3.nextAnnouncedRankTier,
    lastAnnouncedLevel: rank3.nextAnnouncedLevel,
    nowMs: 5000,
  });
  assert.equal(rank4.events[0]?.newTitle, 'Apex Vanguard');
  assert.equal(rank4.events[0]?.accentTheme, 'violet');

  const rank5 = detectRunnerRankUp({
    runDistance: 1005,
    baseTotalDistance: 0,
    lastAnnouncedRankTier: rank4.nextAnnouncedRankTier,
    lastAnnouncedLevel: rank4.nextAnnouncedLevel,
    nowMs: 6000,
  });
  assert.equal(rank5.events[0]?.newTitle, 'Rail Legend');
  assert.equal(rank5.events[0]?.accentTheme, 'gold');
});

test('detectRunnerRankUp detects cumulative Runner Level-Ups and queues cleanly alongside Rank-Ups', () => {
  const result = detectRunnerRankUp({
    runDistance: 130,
    baseTotalDistance: LEVEL_DISTANCE_STEP_KM - 100,
    lastAnnouncedRankTier: 1,
    lastAnnouncedLevel: 1,
    nowMs: 9000,
  });
  assert.equal(result.events.length, 2);
  assert.equal(result.events[0].kind, 'rank');
  assert.equal(result.events[0].newTitle, 'Neon Sprinter');
  assert.equal(result.events[1].kind, 'level');
  assert.equal(result.events[1].previousLabel, 'LVL 1');
  assert.equal(result.events[1].newTitle, 'Level 2');
  assert.equal(result.nextAnnouncedLevel, 2);

  // Deduplication in queue helper
  const q1 = enqueueLevelUpEvents([], result.events);
  const q2 = enqueueLevelUpEvents(q1, result.events);
  assert.equal(q2.length, 2);

  const preview = createRankUpPreviewEvent(3, 1234);
  assert.equal(preview.newTitle, 'Cyber Striker');
  assert.equal(preview.previousLabel, 'Neon Sprinter');
});
