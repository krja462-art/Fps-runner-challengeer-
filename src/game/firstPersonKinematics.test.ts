import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeCarriedDroneCameraTransform,
  computeDroneGripArmPose,
  createHandsPhysicsState,
  createSpringScalar,
  resetHandsPhysicsState,
  stepSpringScalar,
} from './firstPersonKinematics';

test('stepSpringScalar converges smoothly with momentum and stays finite on spikes', () => {
  const s = createSpringScalar(0);
  let sawVelocity = false;
  for (let i = 0; i < 60; i++) {
    stepSpringScalar(s, 1, 220, 22, 1 / 60);
    if (Math.abs(s.velocity) > 0.05) sawVelocity = true;
  }
  assert.equal(sawVelocity, true);
  assert.ok(Math.abs(s.value - 1) < 0.02, `expected convergence near 1, got ${s.value}`);

  // Large dt spike must remain bounded and finite
  stepSpringScalar(s, -2, 260, 20, 0.25);
  assert.equal(Number.isFinite(s.value), true);
  assert.equal(Number.isFinite(s.velocity), true);
});

test('computeCarriedDroneCameraTransform frames drone front nose clearly inside camera frustum', () => {
  for (const aspect of [0.46, 1.77]) {
    const tf = computeCarriedDroneCameraTransform({
      droneBlend: 1,
      aspect,
      laneCutVec: 0,
      speedRatio: 0.4,
      timeSec: 0,
    });
    // Must be placed far enough forward (-Z) and pitched nose-down (< 0) so the front chassis/nose stays visible
    assert.ok(tf.posZ <= -1.1, `expected drone pulled forward on aspect ${aspect}, got ${tf.posZ}`);
    assert.ok(tf.rotX < -0.1, `expected nose-down forward pitch on aspect ${aspect}, got ${tf.rotX}`);
    assert.ok(tf.fovKickDeg >= 9, `expected wider sky-flight FOV kick, got ${tf.fovKickDeg}`);
    // Verify top of drone body (+0.46m scaled above grab bar) stays cleanly inside vertical half-FOV (approx 32-35 deg)
    const bodyY = tf.posY + 0.46 * tf.scale;
    const elevRad = Math.atan2(bodyY, Math.abs(tf.posZ));
    assert.ok(elevRad < (28 * Math.PI) / 180, `drone body too high on aspect ${aspect}: ${elevRad} rad`);
  }
});

test('computeCarriedDroneCameraTransform banks and shifts into lane cuts while swooping smoothly on grab', () => {
  const start = computeCarriedDroneCameraTransform({
    droneBlend: 0.1,
    aspect: 1.6,
    laneCutVec: 0,
    speedRatio: 0,
    timeSec: 0,
  });
  const full = computeCarriedDroneCameraTransform({
    droneBlend: 1,
    aspect: 1.6,
    laneCutVec: 0.3,
    speedRatio: 0.5,
    timeSec: 0,
  });
  assert.ok(start.posY > full.posY, 'drone should swoop down from overhead when grabbed');
  assert.ok(full.rotZ < -0.1, 'drone should bank naturally into right lane cuts');
  assert.ok(full.posX < 0, 'drone should subtly lag laterally during lane cuts');
});

test('computeDroneGripArmPose angles arms forward-and-up and locks hands to drone roll tilt', () => {
  const desktop = computeDroneGripArmPose({
    droneBlend: 1,
    aspect: 1.77,
    laneCutVec: 0,
    speedRatio: 0.5,
    timeSec: 0,
    droneRollZ: 0.2,
  });
  assert.ok(desktop.leftShoulderX > 0.45 && desktop.leftShoulderX < 0.9, `unexpected shoulderX ${desktop.leftShoulderX}`);
  assert.ok(desktop.armGroupZ >= -0.05, 'sleeve cuffs should remain tucked below viewport edge');
  assert.ok(desktop.leftShoulderZ < 0, 'desktop shoulders should angle inward to meet narrow grab bar');
  assert.ok(desktop.rightShoulderX > desktop.leftShoulderX, 'right hand lifts when drone rolls CCW (+Z)');

  const state = createHandsPhysicsState();
  stepSpringScalar(state.leftShoulderX, desktop.leftShoulderX, 200, 20, 1 / 60);
  assert.ok(state.leftShoulderX.value > 0);
  resetHandsPhysicsState(state);
  assert.equal(state.leftShoulderX.value, 0);
});
