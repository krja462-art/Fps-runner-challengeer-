import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BRIDGE_TRAIN_COUPLER_HALF_OFFSET,
  BRIDGE_TRAIN_GLB_DRIVE_FILE_ID,
  BRIDGE_TRAIN_GLB_LOCAL_URL,
  BRIDGE_TRAIN_HALF_SPAN_X,
  BRIDGE_TRAIN_SCALE,
  BRIDGE_TRAIN_WHEEL_MIN_Y,
  computeBridgeTrainCycleX,
  computeBridgeTrainTrackY,
  ELEVATED_BRIDGE_TRACKS,
} from './bridgeTrainGlbLoader';

test('bridgeTrainGlbLoader exports valid Drive ID, local asset path, and twin-track bridge specs', () => {
  assert.equal(BRIDGE_TRAIN_GLB_DRIVE_FILE_ID, '1IOFi4wJSNSWZsUBpRLIDe2bpykJ1260K');
  assert.equal(BRIDGE_TRAIN_GLB_LOCAL_URL, './assets/city_bridge_train.glb');
  assert.equal(ELEVATED_BRIDGE_TRACKS.length, 2);

  const [lower, upper] = ELEVATED_BRIDGE_TRACKS;
  assert.equal(lower.deck, 'lower');
  assert.equal(lower.trackCenterZ, -110.2);
  assert.equal(lower.railTopY, 8.16);
  assert.equal(lower.direction, 1);

  assert.equal(upper.deck, 'upper');
  assert.equal(upper.trackCenterZ, -114.6);
  assert.equal(upper.railTopY, 12.76);
  assert.equal(upper.direction, -1);
  assert.ok(BRIDGE_TRAIN_COUPLER_HALF_OFFSET > 9);
});

test('computeBridgeTrainTrackY aligns bogie wheel treads dead flush onto steel rails', () => {
  const lowerY = computeBridgeTrainTrackY(8.16);
  const upperY = computeBridgeTrainTrackY(12.76);
  // Placed wheel bottom worldY = y + wheelMinY * scale === railTopY
  assert.ok(Math.abs(lowerY + BRIDGE_TRAIN_WHEEL_MIN_Y * BRIDGE_TRAIN_SCALE - 8.16) < 1e-6);
  assert.ok(Math.abs(upperY + BRIDGE_TRAIN_WHEEL_MIN_Y * BRIDGE_TRAIN_SCALE - 12.76) < 1e-6);
});

test('computeBridgeTrainCycleX glides continuously Eastbound and Westbound across the bridge span', () => {
  const x0 = computeBridgeTrainCycleX(0, 15, 1, 0, BRIDGE_TRAIN_HALF_SPAN_X);
  const x1 = computeBridgeTrainCycleX(2, 15, 1, 0, BRIDGE_TRAIN_HALF_SPAN_X);
  assert.equal(x0, -BRIDGE_TRAIN_HALF_SPAN_X);
  assert.equal(x1, -BRIDGE_TRAIN_HALF_SPAN_X + 30);

  const w0 = computeBridgeTrainCycleX(0, 15, -1, 0, BRIDGE_TRAIN_HALF_SPAN_X);
  const w1 = computeBridgeTrainCycleX(2, 15, -1, 0, BRIDGE_TRAIN_HALF_SPAN_X);
  assert.equal(w0, BRIDGE_TRAIN_HALF_SPAN_X);
  assert.equal(w1, BRIDGE_TRAIN_HALF_SPAN_X - 30);

  // Full period wraps cleanly back to exact start X
  const fullPeriodSec = (BRIDGE_TRAIN_HALF_SPAN_X * 2) / 16;
  const start = computeBridgeTrainCycleX(0, 16, 1, 0.25, BRIDGE_TRAIN_HALF_SPAN_X);
  const wrapped = computeBridgeTrainCycleX(fullPeriodSec, 16, 1, 0.25, BRIDGE_TRAIN_HALF_SPAN_X);
  assert.ok(Math.abs(start - wrapped) < 1e-6);
});
