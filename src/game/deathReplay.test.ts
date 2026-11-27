import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEATH_REPLAY_WINDOW_SEC,
  DeathReplayRecorder,
  describeFatalObstacle,
  getLaneLabel,
  resolveImpactPosture,
} from './deathReplay';
import type { ObstacleType } from './types';

test('DeathReplayRecorder retains strictly the last 2.0 seconds of motion samples', () => {
  const recorder = new DeathReplayRecorder(2.0, 0.05);

  // Simulate 5 seconds of running at 20 Hz
  for (let i = 0; i <= 100; i++) {
    const tSec = Number((i * 0.05).toFixed(3));
    const lane = tSec < 3.8 ? 0 : 1;
    recorder.record({
      tSec,
      x: lane * 3.2,
      y: tSec > 4.2 && tSec < 4.6 ? 1.4 : 0,
      z: -tSec * 28,
      lane: lane as -1 | 0 | 1,
      speedKmh: 95 + tSec * 2,
      isJumping: tSec > 4.2 && tSec < 4.6,
      isSliding: false,
      hoverboardActive: false,
      nearbyObstacles: [{ id: 77, type: 'train', lane: 1, relZ: (tSec - 5.0) * 28, length: 16 }],
    });
  }

  const summary = recorder.buildSummary({
    impactTimeSec: 5.0,
    finalSample: {
      tSec: 5.0,
      x: 3.2,
      y: 0,
      z: -140,
      lane: 1,
      speedKmh: 105,
      isJumping: false,
      isSliding: false,
      hoverboardActive: false,
      nearbyObstacles: [{ id: 77, type: 'train', lane: 1, relZ: 0, length: 16 }],
    },
    fatalObstacle: {
      id: 77,
      type: 'train',
      lane: 1,
      z: -140,
      length: 16,
    },
    distanceMeters: 140,
    scoreAtImpact: 2450,
    coinsAtImpact: 32,
    zoneName: 'NEON DISTRICT',
  });

  assert.ok(summary.samples.length >= 35, 'Should contain dense samples for 2s playback');
  assert.ok(summary.samples[0].tSec >= -DEATH_REPLAY_WINDOW_SEC - 0.01);
  assert.equal(summary.samples[summary.samples.length - 1].tSec, 0);
  assert.equal(summary.durationSec, 2);
  assert.equal(summary.fatalObstacle.type, 'train');
  assert.equal(summary.fatalObstacle.displayName, 'Cyber Metro Train');
  assert.equal(summary.fatalObstacle.laneLabel, 'RIGHT LANE');
  assert.equal(summary.fatalObstacle.playerPosture, 'RUNNING');
});

test('describeFatalObstacle classifies every obstacle type with actionable dodge tips', () => {
  const allTypes: ObstacleType[] = [
    'train',
    'car',
    'hover_car',
    'cyber_bike',
    'drone',
    'low_barrier',
    'high_barrier',
  ];

  for (const type of allTypes) {
    const info = describeFatalObstacle({
      obstacle: { id: 10, type, lane: -1, z: -50, length: 4 },
      impactSpeedKmh: 112.4,
      isJumping: type === 'high_barrier',
      isSliding: type === 'low_barrier',
      hoverboardActive: false,
    });
    assert.ok(info.displayName.length > 3);
    assert.ok(info.dodgeHint.length > 10);
    assert.equal(info.laneLabel, 'LEFT LANE');
    assert.equal(info.impactSpeedKmh, 112);
  }

  assert.equal(getLaneLabel(-1), 'LEFT LANE');
  assert.equal(getLaneLabel(0), 'CENTER LANE');
  assert.equal(getLaneLabel(1), 'RIGHT LANE');
  assert.equal(resolveImpactPosture({ isJumping: true, isSliding: false, hoverboardActive: false }), 'MID-AIR JUMP');
  assert.equal(resolveImpactPosture({ isJumping: false, isSliding: true, hoverboardActive: false }), 'LOW SLIDE');
});
