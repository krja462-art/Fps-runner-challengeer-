import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  computeSpeedScaledRowSpacing,
  distributeObstaclesAndCoinsForSpeed,
  InfiniteTrackGenerator,
} from './infiniteTrackGenerator';

function makeDeterministicRng(seed = 12345): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

test('InfiniteTrackGenerator spawns segments ahead of camera and removes segments behind player to keep count bounded', () => {
  const scene = new THREE.Scene();
  const createdIndices: number[] = [];
  const activatedWorldZs: number[] = [];

  const gen = new InfiniteTrackGenerator({
    scene,
    segmentLength: 32,
    spawnAheadDistance: 160,
    despawnBehindDistance: 48,
    createSegment: (idx) => {
      createdIndices.push(idx);
      const g = new THREE.Group();
      g.name = `road_seg_${idx}`;
      return g;
    },
    onSegmentActivated: (_g, _idx, worldZ) => {
      activatedWorldZs.push(worldZ);
    },
  });

  gen.reset(0);
  const initialStats = gen.getStats();
  assert.ok(initialStats.activeCount >= 6 && initialStats.activeCount <= 8);
  assert.equal(scene.children.length, initialStats.activeCount);
  assert.ok(initialStats.furthestFrontZ <= -160);

  // Move player forward along -Z for 1,200 meters in 20m steps
  for (let playerZ = 0; playerZ >= -1200; playerZ -= 20) {
    gen.update(playerZ);
    const stats = gen.getStats();
    assert.ok(
      stats.activeCount <= 9,
      `active segment count (${stats.activeCount}) must remain strictly bounded for high performance`,
    );
    assert.equal(
      scene.children.length,
      stats.activeCount,
      'removed segments behind player must be detached from THREE.Scene',
    );
    // Every active segment must stay within [playerZ - spawnAhead - segLen, playerZ + despawnBehind]
    for (const rec of gen.getActiveRecords()) {
      assert.ok(
        rec.z <= playerZ + 48,
        `segment at z=${rec.z} should have been removed behind playerZ=${playerZ}`,
      );
    }
  }

  const finalStats = gen.getStats();
  assert.ok(finalStats.removedTotal >= 30, 'segments behind the player should be continuously removed');
  assert.ok(
    createdIndices.length <= 10,
    `pooling should reuse segment instances (created ${createdIndices.length} over 1200m)`,
  );
  assert.ok(activatedWorldZs.length > 35);

  gen.dispose();
  assert.equal(scene.children.length, 0);
});

test('distributeObstaclesAndCoinsForSpeed scales row spacing with player speed and always keeps an open escape lane', () => {
  const slowSpacing = computeSpeedScaledRowSpacing(20, 0.2);
  const fastSpacing = computeSpeedScaledRowSpacing(46, 0.2);
  assert.ok(fastSpacing > slowSpacing * 1.6, 'higher player speed should increase longitudinal obstacle spacing');

  const slowPlan = distributeObstaclesAndCoinsForSpeed({
    segmentStartZ: -100,
    segmentLength: 64,
    playerSpeed: 20,
    difficultyIntensity: 0.2,
    random: makeDeterministicRng(42),
  });
  const fastPlan = distributeObstaclesAndCoinsForSpeed({
    segmentStartZ: -100,
    segmentLength: 64,
    playerSpeed: 48,
    difficultyIntensity: 0.85,
    random: makeDeterministicRng(42),
  });

  assert.ok(slowPlan.obstacles.length > 0 && fastPlan.obstacles.length > 0);
  assert.ok(slowPlan.coins.length > 0 && fastPlan.coins.length > 0);
  assert.ok(fastPlan.minRowSpacing > slowPlan.minRowSpacing);

  // Verify no row ever blocks all 3 lanes simultaneously
  for (const plan of [slowPlan, fastPlan]) {
    const byRow = new Map<number, Set<number>>();
    for (const obs of plan.obstacles) {
      const bucket = Math.round(obs.z * 10);
      const lanes = byRow.get(bucket) ?? new Set<number>();
      lanes.add(obs.lane);
      byRow.set(bucket, lanes);
    }
    for (const [bucket, lanes] of byRow.entries()) {
      assert.ok(lanes.size <= 2, `Row ${bucket} blocked all 3 lanes with no escape path`);
    }
  }

  // Verify Neon-Leak boosts coin count substantially
  const normalCoins = distributeObstaclesAndCoinsForSpeed({
    segmentStartZ: -200,
    segmentLength: 64,
    playerSpeed: 28,
    neonLeakActive: false,
    random: makeDeterministicRng(99),
  }).coins.length;
  const leakCoins = distributeObstaclesAndCoinsForSpeed({
    segmentStartZ: -200,
    segmentLength: 64,
    playerSpeed: 28,
    neonLeakActive: true,
    random: makeDeterministicRng(99),
  }).coins.length;
  assert.ok(leakCoins > normalCoins, 'Neon-Leak should distribute more coins per segment');
});

test('ProceduralLevelGenerator infinitely spawns trains, barriers, archways, and coins across 3 lanes while culling behind player', async () => {
  const { ProceduralLevelGenerator } = await import('./infiniteTrackGenerator');
  const scene = new THREE.Scene();
  const levelGen = new ProceduralLevelGenerator({
    scene,
    segmentLength: 36,
    laneWidth: 3.2,
    spawnAheadDistance: 180,
    despawnBehindDistance: 54,
    random: makeDeterministicRng(2026),
  });

  levelGen.reset(0, 24, 0.3);
  const startStats = levelGen.getStats();
  assert.ok(startStats.activeCount >= 5);
  assert.ok(startStats.activeObstacleMeshes > 0, 'should spawn obstacle meshes (trains/barriers)');
  assert.ok(startStats.activeArchwayMeshes > 0, 'should spawn overhead archway meshes');
  assert.ok(startStats.activeCoinMeshes > 0, 'should spawn randomized coin meshes');

  // Advance player 900m forward at rising speed
  for (let z = 0; z >= -900; z -= 18) {
    const speed = 24 + Math.min(24, (-z / 900) * 24);
    levelGen.update(z, speed, 0.5);
    const stats = levelGen.getStats();
    assert.ok(stats.activeCount <= 9, 'active track chunks must remain bounded');
    assert.equal(scene.children.length, stats.activeCount);
  }

  const endStats = levelGen.getStats();
  assert.ok(endStats.removedTotal >= 20, 'passed chunks behind player must be removed');
  assert.ok(endStats.activeObstacleMeshes > 0);
  assert.ok(endStats.activeArchwayMeshes > 0);
  assert.ok(endStats.activeCoinMeshes > 0);

  levelGen.dispose();
  assert.equal(scene.children.length, 0);
});
