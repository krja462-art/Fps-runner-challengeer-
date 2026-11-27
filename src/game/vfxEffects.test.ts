import test from 'node:test';
import assert from 'node:assert/strict';
import { computeCoinBurstIntensity, computeDeathChromaticShake } from './vfxEffects';

test('computeCoinBurstIntensity scales gold burst and triggers screen-scale pulse on high-speed combos', () => {
  const singleLowSpeed = computeCoinBurstIntensity(1, 75, false);
  assert.equal(singleLowSpeed.showGoldBurst, true);
  assert.equal(singleLowSpeed.triggerScreenPulse, false);
  assert.equal(singleLowSpeed.pulseScale, 1.0);
  assert.equal(singleLowSpeed.burstTier, 'standard');

  const comboRun = computeCoinBurstIntensity(3, 105, false);
  assert.equal(comboRun.triggerScreenPulse, true);
  assert.ok(comboRun.pulseScale > 1.01 && comboRun.pulseScale <= 1.025);
  assert.equal(comboRun.burstTier, 'combo');

  const overdriveRun = computeCoinBurstIntensity(7, 130, true);
  assert.equal(overdriveRun.triggerScreenPulse, true);
  assert.equal(overdriveRun.burstTier, 'overdrive');
  assert.ok(overdriveRun.pulseScale > comboRun.pulseScale);
  assert.ok(overdriveRun.goldGlowOpacity > comboRun.goldGlowOpacity);
});

test('computeDeathChromaticShake peaks at impact, expands shockwave ring, and zeroes after expiry', () => {
  const atImpact = computeDeathChromaticShake(0.62, 0.62, 1.0);
  const midDecay = computeDeathChromaticShake(0.31, 0.62, 1.31);
  const expired = computeDeathChromaticShake(0, 0.62, 1.62);

  assert.ok(atImpact.aberrationStrength > midDecay.aberrationStrength);
  assert.ok(midDecay.aberrationStrength > 0);
  assert.ok(midDecay.ringScale > atImpact.ringScale);
  assert.ok(atImpact.ringOpacity > midDecay.ringOpacity);

  assert.equal(expired.aberrationStrength, 0);
  assert.equal(expired.offsetX, 0);
  assert.equal(expired.offsetY, 0);
  assert.equal(expired.ringOpacity, 0);
});
