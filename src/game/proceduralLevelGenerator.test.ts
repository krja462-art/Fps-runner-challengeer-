import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  computeIncreasingSpeedInterval,
  PooledProceduralLevelGenerator,
} from './proceduralLevelGenerator';

function makeRng(seed = 777): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

test('computeIncreasingSpeedInterval increases monotonically with running speed', () => {
  const slow = computeIncreasingSpeedInterval(18);
  const medium = computeIncreasingSpeedInterval(32);
  const fast = computeIncreasingSpeedInterval(52);

  assert.ok(medium > slow, `expected medium interval (${medium}) > slow (${slow})`);
  assert.ok(fast > medium, `expected fast interval (${fast}) > medium (${medium})`);
});

test('PooledProceduralLevelGenerator pools trains, barriers, and coins across 3 lanes and recycles passed objects with bounded allocations', () => {
  const scene = new THREE.Scene();
  const gen = new PooledProceduralLevelGenerator({
    scene,
    laneWidth: 3.2,
    spawnAheadDistance: 160,
    cleanupBehindDistance: 18,
    initialPoolSizes: {
      train: 8,
      low_barrier: 8,
      high_barrier: 8,
      coin: 40,
    },
    random: makeRng(2026),
  });

  gen.reset(0, 20);
  const initialStats = gen.getStats();
  assert.ok(initialStats.activeCount > 0, 'should spawn initial objects ahead');
  assert.equal(scene.children.length, initialStats.activeCount);

  const seenLanes = new Set<number>();
  const seenKinds = new Set<string>();
  let slowInterval = initialStats.currentInterval;

  // Simulate 1,500m high-speed run with continuously rising running speed
  for (let playerZ = 0; playerZ >= -1500; playerZ -= 12) {
    const runningSpeed = 20 + Math.min(36, (-playerZ / 1500) * 36);
    gen.update(playerZ, runningSpeed, 0.016);

    const stats = gen.getStats();
    assert.equal(
      scene.children.length,
      stats.activeCount,
      'THREE.Scene children must stay strictly synced with active pooled items',
    );

    // Every active item must be ahead of cleanup threshold (passed objects cleaned up)
    const active = gen.getActiveItems();
    const rowBuckets = new Map<number, Set<number>>();
    for (const item of active) {
      assert.ok(
        item.z <= playerZ + 18,
        `passed item at z=${item.z} was not cleaned up behind playerZ=${playerZ}`,
      );
      seenLanes.add(item.lane);
      seenKinds.add(item.kind);
      if (item.kind !== 'coin') {
        const bucket = Math.round(item.z * 5);
        const lanes = rowBuckets.get(bucket) ?? new Set<number>();
        lanes.add(item.lane);
        rowBuckets.set(bucket, lanes);
      }
    }
    // Every obstacle row must leave at least 1 clear navigable lane
    for (const lanes of rowBuckets.values()) {
      assert.ok(lanes.size <= 2, 'obstacle row blocked all 3 lanes');
    }
  }

  const finalStats = gen.getStats();
  assert.ok(finalStats.currentInterval > slowInterval * 1.4, 'spawn interval must widen as speed climbs');
  assert.ok(finalStats.totalRecycled >= 120, 'passed objects must be recycled back into pools');
  assert.ok(
    finalStats.totalAllocated < finalStats.totalSpawned * 0.45,
    `object pooling must reuse meshes heavily (allocated=${finalStats.totalAllocated}, spawned=${finalStats.totalSpawned})`,
  );
  assert.deepEqual(Array.from(seenLanes).sort((a, b) => a - b), [-1, 0, 1]);
  assert.ok(seenKinds.has('train'), 'should spawn trains');
  assert.ok(seenKinds.has('low_barrier') || seenKinds.has('high_barrier'), 'should spawn barriers');
  assert.ok(seenKinds.has('coin'), 'should spawn coins');

  // Verify collecting a single coin returns it directly to pool
  const sampleCoin = gen.getActiveItems().find((it) => it.kind === 'coin');
  assert.ok(sampleCoin, 'expected an active coin');
  const beforeRecycled = gen.getStats().totalRecycled;
  assert.equal(gen.collectById(sampleCoin.id), true);
  assert.equal(gen.getStats().totalRecycled, beforeRecycled + 1);

  gen.dispose();
  assert.equal(scene.children.length, 0);
});
