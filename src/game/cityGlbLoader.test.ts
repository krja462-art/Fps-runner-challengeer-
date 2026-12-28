import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CITY_GLB_LOCAL_URL,
  CITY_GLB_REMOTE_URL,
  CITY_GLB_URL,
  CITY_TILE_WORLD_LENGTH,
  classifyCityBlockName,
  classifyRoadMeshBounds,
  computeCityTileIndices,
  isBakedObstacleName,
} from './cityGlbLoader.ts';

test('CITY_GLB_URL points to the full-size remote City.glb with local fallback', () => {
  assert.equal(CITY_GLB_URL, CITY_GLB_REMOTE_URL);
  assert.ok(CITY_GLB_REMOTE_URL.endsWith('/public/assets/City.glb'));
  assert.equal(CITY_GLB_LOCAL_URL, './assets/City.glb');
});

test('isBakedObstacleName identifies baked roadway props', () => {
  assert.equal(isBakedObstacleName('obs-bar-1'), true);
  assert.equal(isBakedObstacleName('obs-cone-12'), true);
  assert.equal(isBakedObstacleName('OBS_drum_3'), true);
  assert.equal(isBakedObstacleName('lamp-left-1'), false);
  assert.equal(isBakedObstacleName('L-1'), false);
});

test('classifyCityBlockName separates corridor, skyline, and start cap blocks', () => {
  assert.equal(classifyCityBlockName('SKY-tower-01'), 'skyline');
  assert.equal(classifyCityBlockName('L-near-0'), 'start_cap');
  assert.equal(classifyCityBlockName('R-near-0'), 'start_cap');
  assert.equal(classifyCityBlockName('L-3'), 'corridor');
  assert.equal(classifyCityBlockName('obs-hur-2'), 'baked_obstacle');
});

test('classifyRoadMeshBounds detects main road and ground apron quads', () => {
  assert.equal(classifyRoadMeshBounds(-270, 270, -430, 190, -0.05, 0.0), 'ground_apron');
  assert.equal(classifyRoadMeshBounds(-10, 10, -290, 56, 0.0, 0.0), 'main_road');
  assert.equal(classifyRoadMeshBounds(-30, 30, -64, -52, 0.0, 0.02), 'other');
});

test('computeCityTileIndices returns endless contiguous sliding window ahead and behind runner', () => {
  const start = computeCityTileIndices(0, CITY_TILE_WORLD_LENGTH, 1, 3);
  assert.deepEqual(start.indices, [-3, -2, -1, 0, 1]);

  const ahead = computeCityTileIndices(-CITY_TILE_WORLD_LENGTH * 3, CITY_TILE_WORLD_LENGTH, 1, 3);
  assert.deepEqual(ahead.indices, [-6, -5, -4, -3, -2]);

  const far = computeCityTileIndices(-50000, CITY_TILE_WORLD_LENGTH);
  assert.equal(far.indices.length, 5);
  assert.ok(far.minIndex * CITY_TILE_WORLD_LENGTH < -50000 - 460);
  assert.ok(far.maxIndex * CITY_TILE_WORLD_LENGTH >= -50000);
});
