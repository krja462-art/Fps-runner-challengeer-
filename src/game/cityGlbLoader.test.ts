import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  CITY_CORRIDOR_LOCAL_MAX_Z,
  CITY_CORRIDOR_LOCAL_MIN_Z,
  CITY_CORRIDOR_WORLD_MAX_Z,
  CITY_FULL_AVENUE_HALF_WIDTH,
  CITY_GLB_LOCAL_URL,
  CITY_GLB_META_URL,
  CITY_GLB_REMOTE_URL,
  CITY_GLB_STATIC_URL,
  CITY_SHOULDER_APRON_Y,
  CITY_THREE_LANE_CURB_X,
  CITY_THREE_LANE_DIVIDER_X,
  CITY_THREE_LANE_REPEAT_PER_CORRIDOR,
  CITY_THREE_LANE_ROAD_WIDTH,
  CITY_THREE_LANE_ROAD_Y,
  CITY_TILE_WORLD_LENGTH,
  assembleGlbChunks,
  buildCityGlbFallbackUrls,
  classifyCityNodeKind,
  clipTriangleBufferGeometryToZRange,
  computeCityTileIndices,
  computeSkylineFlankShiftX,
  expandMeshOrInstancedToWorldGeometries,
  isOldFourLaneRoadMarking,
  isRoadCenterSkylineBlocker,
} from './cityGlbLoader';

test('defines local downloaded asset path, static GitHub asset path, and ordered fallback URLs for city.glb', () => {
  assert.equal(CITY_GLB_STATIC_URL, './assets/city.glb');
  assert.equal(CITY_GLB_LOCAL_URL, './api/city-glb');
  assert.equal(CITY_GLB_META_URL, './api/city-glb/meta');
  assert.ok(CITY_GLB_REMOTE_URL.includes('1xmUeC90nyOZTiRgYqLvBH26ZxIu5zj2y'));
  assert.ok(CITY_GLB_REMOTE_URL.startsWith('https://drive.usercontent.google.com/download?'));

  const fallbacks = buildCityGlbFallbackUrls();
  const staticIdx = fallbacks.findIndex((u) => u.includes('./assets/city.glb') || u.endsWith('/assets/city.glb'));
  const proxyIdx = fallbacks.findIndex((u) => u.includes('/api/city-glb') || u === './api/city-glb');
  const remoteIdx = fallbacks.indexOf(CITY_GLB_REMOTE_URL);
  assert.ok(staticIdx >= 0, 'static ./assets/city.glb must be included');
  assert.ok(proxyIdx > staticIdx, 'static ./assets/city.glb should precede ./api/city-glb fallback');
  assert.ok(remoteIdx > proxyIdx, 'Google Drive URL must be the final fallback');
  assert.equal(new Set(fallbacks).size, fallbacks.length, 'fallback URLs must be deduplicated');
  assert.deepEqual(buildCityGlbFallbackUrls('https://example.com/custom.glb'), [
    'https://example.com/custom.glb',
  ]);
});

test('assembleGlbChunks concatenates binary chunks into an exact-length glTF buffer', () => {
  const c0 = new Uint8Array([0x67, 0x6c, 0x54, 0x46, 1, 2]);
  const c1 = new Uint8Array([3, 4, 5, 6]);
  const assembled = assembleGlbChunks([c0, c1], 10);
  assert.equal(assembled.byteLength, 10);
  const view = new DataView(assembled);
  assert.equal(view.getUint32(0, true), 0x46546c67);
  assert.deepEqual(Array.from(new Uint8Array(assembled)), [0x67, 0x6c, 0x54, 0x46, 1, 2, 3, 4, 5, 6]);
  assert.throws(() => assembleGlbChunks([c0], 10), /Incomplete/);
});

test('classifies giant ground apron and Block 4 void as skip, SKY-* as skyline_flank, front cap as start_cap', () => {
  assert.equal(
    classifyCityNodeKind('road-and-sidewalks', 'ground_apron', -270, 270, -0.06, -0.06, -430, 190),
    'skip',
  );
  assert.equal(
    classifyCityNodeKind('road-and-sidewalks', 'block4_sidewalk', -21.4, -10, 0, 0.2, -290, -200),
    'skip',
  );
  assert.equal(
    classifyCityNodeKind('city-blocks', 'L-near-0', -36, -16, 0, 32, 29.5, 48.42),
    'start_cap',
  );
  assert.equal(
    classifyCityNodeKind('city-blocks', 'SKY-deep-2', -5.35, 13.35, 0, 137.82, -282.2, -257.65),
    'skyline_flank',
  );
  assert.equal(
    classifyCityNodeKind('city-blocks', 'L-1-corner', -36, -16.1, 0, 44, -22, 14.7),
    'corridor',
  );
});

test('detects and shifts SKY-deep-2 / SKY-C-* center road blockers out to safe skyline flanks', () => {
  assert.equal(isRoadCenterSkylineBlocker(-5.35, 13.35), true);
  assert.equal(isRoadCenterSkylineBlocker(-24.35, -3.65), true);
  assert.equal(isRoadCenterSkylineBlocker(5.15, 24.85), true);
  assert.equal(isRoadCenterSkylineBlocker(-95.35, -62.0), false);

  const shiftRight = computeSkylineFlankShiftX(-5.35, 13.35);
  assert.ok(-5.35 + shiftRight >= 58.0);

  const shiftLeft = computeSkylineFlankShiftX(-24.35, -3.65);
  assert.ok(-3.65 + shiftLeft <= -58.0);
});

test('computeCityTileIndices covers endless forward run with lookbehind and zero gaps', () => {
  const atStart = computeCityTileIndices(0);
  assert.deepEqual(atStart, [0, 1, 2]);

  const midFirstTile = computeCityTileIndices(-170);
  assert.equal(midFirstTile[0], 0);
  assert.ok(midFirstTile.includes(1));
  assert.ok(midFirstTile.includes(2));

  const deepRun = computeCityTileIndices(-10000);
  const expectedCenter = Math.floor((CITY_CORRIDOR_WORLD_MAX_Z + 10000) / CITY_TILE_WORLD_LENGTH);
  assert.equal(deepRun[0], expectedCenter - 1);
  assert.equal(deepRun[deepRun.length - 1], expectedCenter + 2);
});

test('clipTriangleBufferGeometryToZRange trims long road quad flush to [-188, +29] with interpolated UVs', () => {
  const geo = new THREE.BufferGeometry();
  // One quad made of 2 triangles spanning x = [-10..10], z = [-290..56], uv.y = [0..1]
  const positions = new Float32Array([
    -10, 0, -290, 10, 0, -290, 10, 0, 56,
    -10, 0, -290, 10, 0, 56, -10, 0, 56,
  ]);
  const uvs = new Float32Array([
    0, 0, 1, 0, 1, 1,
    0, 0, 1, 1, 0, 1,
  ]);
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));

  const clipped = clipTriangleBufferGeometryToZRange(
    geo,
    CITY_CORRIDOR_LOCAL_MIN_Z,
    CITY_CORRIDOR_LOCAL_MAX_Z,
  );
  assert.ok(clipped, 'clipped corridor road should exist');
  clipped.computeBoundingBox();
  assert.ok(Math.abs((clipped.boundingBox?.min.z ?? 0) - CITY_CORRIDOR_LOCAL_MIN_Z) < 1e-4);
  assert.ok(Math.abs((clipped.boundingBox?.max.z ?? 0) - CITY_CORRIDOR_LOCAL_MAX_Z) < 1e-4);

  const uvAttr = clipped.getAttribute('uv');
  const minUvY = Math.min(...Array.from({ length: uvAttr.count }, (_, i) => uvAttr.getY(i)));
  const maxUvY = Math.max(...Array.from({ length: uvAttr.count }, (_, i) => uvAttr.getY(i)));
  assert.ok(minUvY > 0.25 && minUvY < 0.35);
  assert.ok(maxUvY > 0.88 && maxUvY < 0.96);

  geo.dispose();
  clipped.dispose();
});

test('expandMeshOrInstancedToWorldGeometries expands InstancedMesh instances with full world transforms', () => {
  const boxGeo = new THREE.BoxGeometry(2, 2, 2);
  const mat = new THREE.MeshBasicMaterial();
  const inst = new THREE.InstancedMesh(boxGeo, mat, 3);
  inst.position.set(10, 0, 0);
  inst.updateMatrixWorld(true);

  const dummy = new THREE.Matrix4();
  dummy.makeTranslation(0, 0, -20);
  inst.setMatrixAt(0, dummy);
  dummy.makeTranslation(5, 4, -50);
  inst.setMatrixAt(1, dummy);
  dummy.makeTranslation(-3, 2, -90);
  inst.setMatrixAt(2, dummy);

  const baked = expandMeshOrInstancedToWorldGeometries(inst);
  assert.equal(baked.length, 3);
  const centers = baked.map((g) => {
    g.computeBoundingBox();
    const c = new THREE.Vector3();
    g.boundingBox!.getCenter(c);
    return [Math.round(c.x), Math.round(c.y), Math.round(c.z)];
  });
  assert.deepEqual(centers, [
    [10, 0, -20],
    [15, 4, -50],
    [7, 2, -90],
  ]);

  for (const g of baked) g.dispose();
  boxGeo.dispose();
  mat.dispose();
});

test('isOldFourLaneRoadMarking strips yellow center line, studs, ±5m dashes, arrows, and stop bars while keeping road/sidewalks', () => {
  // Yellow center line strip along X = 0
  assert.equal(isOldFourLaneRoadMarking(-0.1, 0.1, 0.024, 0.024, -47, 10), true);
  // Center amber reflector stud at X = 0
  assert.equal(isOldFourLaneRoadMarking(-0.06, 0.06, -0.01, 0.01, -10.07, -9.93), true);
  // Old 4-lane white dashed divider at X = +5.0
  assert.equal(isOldFourLaneRoadMarking(4.91, 5.09, 0.02, 0.02, -16.65, -13.35), true);
  // Old 4-lane painted arrow at X = +2.5
  assert.equal(isOldFourLaneRoadMarking(1.73, 3.27, 0.028, 0.028, 0.7, 4.3), true);
  // Old half-road stop bar at X = +5.05
  assert.equal(isOldFourLaneRoadMarking(0.5, 9.6, 0.026, 0.026, 30.48, 30.92), true);
  // Old flat manhole cover poking through crosswalk
  assert.equal(isOldFourLaneRoadMarking(-2.46, -1.54, 0.0, 0.02, -0.46, 0.46), true);
  // Main asphalt road strip MUST be preserved
  assert.equal(isOldFourLaneRoadMarking(-10, 10, 0, 0, -290, 56), false);
  // Cross-street road MUST be preserved
  assert.equal(isOldFourLaneRoadMarking(-120, 120, 0.004, 0.004, 15, 29), false);
  // Sidewalks MUST be preserved
  assert.equal(isOldFourLaneRoadMarking(-21.4, -10, 0, 0.22, -29, 29), false);
  assert.equal(isOldFourLaneRoadMarking(10, 21.4, 0, 0.22, -29, 29), false);
});

test('unified 3-lane highway constants match previous city road and keep center lane strictly open', () => {
  assert.equal(CITY_THREE_LANE_ROAD_WIDTH, 11.4);
  assert.equal(CITY_THREE_LANE_DIVIDER_X, 1.6);
  assert.equal(CITY_FULL_AVENUE_HALF_WIDTH, 10.0);
  assert.ok(CITY_THREE_LANE_ROAD_Y > CITY_SHOULDER_APRON_Y);
  assert.ok(CITY_THREE_LANE_CURB_X > CITY_THREE_LANE_ROAD_WIDTH * 0.5);
  assert.equal(CITY_THREE_LANE_REPEAT_PER_CORRIDOR, 7);
});
