import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  CURVE_START_DIST,
  CURVE_UNLOCK_DISTANCE_M,
  MAX_CURVE_FACTOR_X,
  computeCurveCameraResponse,
  computeRoadCurveOffset,
  createWorldCurveUniforms,
  installWorldCurveShader,
  sampleRoadCurvatureAtDistance,
  sampleRoadVerticalCurvature,
} from './roadCurve';

test('road stays straight through 1000m then smoothly activates progressive S-curves past 1000m', () => {
  // Strictly straight & flat expressway from 0m to 1000m
  for (let d = 0; d <= CURVE_UNLOCK_DISTANCE_M; d += 50) {
    assert.equal(sampleRoadCurvatureAtDistance(d), 0, `expected straight road at ${d}m`);
    assert.equal(sampleRoadVerticalCurvature(d), 0, `expected flat vertical profile at ${d}m`);
  }

  let prev = sampleRoadCurvatureAtDistance(CURVE_UNLOCK_DISTANCE_M);
  let sawPositive = false;
  let sawNegative = false;
  let peakEarly = 0;
  let peakLate = 0;
  for (let d = CURVE_UNLOCK_DISTANCE_M + 10; d <= 4200; d += 10) {
    const k = sampleRoadCurvatureAtDistance(d);
    assert.ok(Number.isFinite(k), `curvature at ${d}m must be finite`);
    assert.ok(Math.abs(k) <= MAX_CURVE_FACTOR_X + 1e-9, `curvature at ${d}m exceeded max`);
    // Smoothness check: no abrupt snap jumps between 10m samples
    assert.ok(Math.abs(k - prev) < 0.0004, `step jump too large at ${d}m`);
    if (k > 0.00025) sawPositive = true;
    if (k < -0.00025) sawNegative = true;
    if (d >= 1150 && d <= 1850) peakEarly = Math.max(peakEarly, Math.abs(k));
    if (d >= 2600 && d <= 4000) peakLate = Math.max(peakLate, Math.abs(k));
    prev = k;

    const vy = sampleRoadVerticalCurvature(d);
    assert.ok(Number.isFinite(vy) && vy >= -0.00012 && vy <= 0.00006);
  }
  assert.ok(sawPositive, 'must include sweeping right curves past 1000m');
  assert.ok(sawNegative, 'must include natural counter-sweeping left curves past 1000m');
  assert.ok(peakLate > peakEarly, 'curve difficulty should intensify smoothly beyond 1000m');
});

test('computeRoadCurveOffset keeps foreground locked at zero and matches tangent yaw', () => {
  for (const dist of [-10, 0, 5, CURVE_START_DIST]) {
    const s = computeRoadCurveOffset(dist, 0.0011, -0.00008);
    assert.equal(s.x, 0);
    assert.equal(s.y, 0);
    assert.equal(s.yaw, 0);
    assert.equal(s.bank, 0);
  }

  const near = computeRoadCurveOffset(60, 0.001, -0.00005);
  const far = computeRoadCurveOffset(150, 0.001, -0.00005);
  assert.ok(far.x > near.x && near.x > 0, 'positive curvature must sweep right monotonically');
  assert.ok(far.y < near.y && near.y < 0, 'negative vertical curvature must dip smoothly');
  assert.ok(far.yaw < near.yaw && near.yaw < 0, 'tangent yaw must turn right (-Y rotation)');
});

test('computeCurveCameraResponse steers look-ahead into apex, banks into turn, and boosts on hoverboard', () => {
  const rightTurnFoot = computeCurveCameraResponse({
    curvature: MAX_CURVE_FACTOR_X,
    verticalCurvature: -0.00008,
    speedRatio: 0.9,
    hoverboardBlend: 0,
    playerX: 0,
    isDesktopWide: true,
    dt: 0.25,
    prevSmoothCurve: MAX_CURVE_FACTOR_X,
    prevSmoothVertCurve: -0.00008,
  });
  assert.ok(rightTurnFoot.lookAheadX > 1.5, 'right bend should glance camera toward right apex');
  assert.ok(rightTurnFoot.bankRoll < -0.02, 'right bend should bank camera roll clockwise (-Z)');
  assert.ok(rightTurnFoot.fovBoostDeg > 1.2, 'fast bend should add subtle dynamic FOV widening');
  assert.ok(rightTurnFoot.horizonShiftX > 10, 'waterfall horizon should track sweeping right bend');

  const rightTurnBoard = computeCurveCameraResponse({
    curvature: MAX_CURVE_FACTOR_X,
    verticalCurvature: -0.00008,
    speedRatio: 0.9,
    hoverboardBlend: 1,
    playerX: 0,
    isDesktopWide: true,
    dt: 0.25,
    prevSmoothCurve: MAX_CURVE_FACTOR_X,
    prevSmoothVertCurve: -0.00008,
  });
  assert.ok(
    Math.abs(rightTurnBoard.bankRoll) > Math.abs(rightTurnFoot.bankRoll),
    'hoverboard should carve deeper into curves than foot sprint',
  );
  assert.ok(rightTurnBoard.fovBoostDeg > rightTurnFoot.fovBoostDeg);

  const leftTurn = computeCurveCameraResponse({
    curvature: -MAX_CURVE_FACTOR_X,
    verticalCurvature: 0.00002,
    speedRatio: 0.8,
    hoverboardBlend: 0,
    playerX: 0,
    isDesktopWide: true,
    dt: 0.25,
    prevSmoothCurve: -MAX_CURVE_FACTOR_X,
    prevSmoothVertCurve: 0.00002,
  });
  assert.ok(leftTurn.lookAheadX < -1.5);
  assert.ok(leftTurn.bankRoll > 0.02);
});

test('installWorldCurveShader patches standard materials once and skips ShaderMaterial', () => {
  const uniforms = createWorldCurveUniforms();
  const stdMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
  assert.equal(installWorldCurveShader(stdMat, uniforms), true);
  assert.equal(installWorldCurveShader(stdMat, uniforms), false, 'must be idempotent');
  assert.ok(stdMat.customProgramCacheKey().includes('_rgm_curve_v1'));

  const shaderMat = new THREE.ShaderMaterial({});
  assert.equal(installWorldCurveShader(shaderMat, uniforms), false, 'must skip ShaderMaterial');

  const optedOut = new THREE.MeshBasicMaterial({ color: 0xffffff });
  optedOut.userData.noWorldCurve = true;
  assert.equal(installWorldCurveShader(optedOut, uniforms), false, 'must respect opt-out flag');
});
