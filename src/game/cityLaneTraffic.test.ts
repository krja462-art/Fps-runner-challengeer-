import assert from 'node:assert/strict';
import test from 'node:test';
import { CITY_OUTER_LANE_X, CITY_ROAD_WORLD_Y } from './cityGlbLoader.ts';
import { computeRecycledTrafficZ, getOuterLaneDirection } from './cityLaneTraffic.ts';

test('CITY_OUTER_LANE_X aligns dead-center inside City.glb painted 6-lane 17m avenue', () => {
  assert.equal(CITY_OUTER_LANE_X.length, 4);
  assert.deepEqual([...CITY_OUTER_LANE_X], [-7.08, -4.25, 4.25, 7.08]);
  assert.ok(CITY_ROAD_WORLD_Y > 0 && CITY_ROAD_WORLD_Y < 0.02);
  // All outer lanes sit strictly outside the playable [-3.2, +3.2] player lane centers and inside [-8.5, +8.5] curbs
  for (const x of CITY_OUTER_LANE_X) {
    assert.ok(Math.abs(x) > 4.0 && Math.abs(x) < 7.5);
  }
});

test('getOuterLaneDirection separates oncoming left lanes and forward right lanes', () => {
  assert.equal(getOuterLaneDirection(-7.08), 1);
  assert.equal(getOuterLaneDirection(-4.25), 1);
  assert.equal(getOuterLaneDirection(4.25), -1);
  assert.equal(getOuterLaneDirection(7.08), -1);
});

test('computeRecycledTrafficZ wraps vehicles seamlessly ahead for endless city runs', () => {
  const wrappedBehind = computeRecycledTrafficZ(-950, -1000, 1, -260, 26);
  assert.ok(wrappedBehind !== null && wrappedBehind <= -1260);

  const wrappedAhead = computeRecycledTrafficZ(-1400, -1000, -1, -260, 26);
  assert.ok(wrappedAhead !== null && wrappedAhead < -1000 && wrappedAhead > -1200);

  assert.equal(computeRecycledTrafficZ(-1080, -1000, -1, -260, 26), null);
});
