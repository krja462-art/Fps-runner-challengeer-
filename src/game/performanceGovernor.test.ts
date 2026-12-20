import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AdaptivePerformanceGovernor,
  resolveOptimalDpr,
  shouldRunBloomComposer,
  shouldRunComposerPass,
  shouldUpdateShadowMapThisFrame,
} from './performanceGovernor';

test('resolveOptimalDpr enforces crisp HD yet GPU-safe DPR caps per quality tier', () => {
  assert.equal(resolveOptimalDpr('high', 3.0, false), 2.0);
  assert.equal(resolveOptimalDpr('medium', 2.0, false), 1.5);
  assert.equal(resolveOptimalDpr('low', 2.0, false), 1.15);
  assert.equal(resolveOptimalDpr('high', 1.25, false), 1.25);
  assert.equal(resolveOptimalDpr('high', 2.0, true), 1);

  // Mobile / Android Capacitor APK budget-first locked 60 FPS caps
  assert.equal(resolveOptimalDpr('high', 3.0, false, true), 1.25);
  assert.equal(resolveOptimalDpr('medium', 3.0, false, true), 1.0);
  assert.equal(resolveOptimalDpr('low', 3.0, false, true), 0.9);
});

test('shouldRunComposerPass bypasses offscreen composer on mobile APK, low/medium, degraded, or idle blur', () => {
  assert.equal(
    shouldRunComposerPass({
      hasComposer: true,
      isPlaying: true,
      isSoftwareGl: false,
      isMobileOrCapacitor: false,
      quality: 'high',
      motionBlurStrength: 0.08,
      degraded: false,
    }),
    true,
  );
  assert.equal(
    shouldRunComposerPass({
      hasComposer: true,
      isPlaying: true,
      isSoftwareGl: false,
      isMobileOrCapacitor: true,
      quality: 'high',
      motionBlurStrength: 0.14,
      degraded: false,
    }),
    false,
  );
  assert.equal(
    shouldRunComposerPass({
      hasComposer: true,
      isPlaying: true,
      isSoftwareGl: false,
      quality: 'high',
      motionBlurStrength: 0.005,
      degraded: false,
    }),
    false,
  );
  assert.equal(
    shouldRunComposerPass({
      hasComposer: true,
      isPlaying: true,
      isSoftwareGl: false,
      quality: 'medium',
      motionBlurStrength: 0.12,
      degraded: false,
    }),
    false,
  );
  assert.equal(
    shouldRunComposerPass({
      hasComposer: true,
      isPlaying: true,
      isSoftwareGl: false,
      quality: 'high',
      motionBlurStrength: 0.12,
      degraded: true,
    }),
    false,
  );
});

test('shouldUpdateShadowMapThisFrame updates at half rate normally, 1/3 rate at high speed, 1/4 rate on mobile, and never on software GL', () => {
  assert.equal(shouldUpdateShadowMapThisFrame(0, true, false), true);
  assert.equal(shouldUpdateShadowMapThisFrame(1, true, false), false);
  assert.equal(shouldUpdateShadowMapThisFrame(2, true, false), true);
  assert.equal(shouldUpdateShadowMapThisFrame(0, true, false, true), true);
  assert.equal(shouldUpdateShadowMapThisFrame(1, true, false, true), false);
  assert.equal(shouldUpdateShadowMapThisFrame(2, true, false, true), false);
  assert.equal(shouldUpdateShadowMapThisFrame(3, true, false, true), true);
  assert.equal(shouldUpdateShadowMapThisFrame(0, true, false, false, true), true);
  assert.equal(shouldUpdateShadowMapThisFrame(2, true, false, false, true), false);
  assert.equal(shouldUpdateShadowMapThisFrame(4, true, false, false, true), true);
  assert.equal(shouldUpdateShadowMapThisFrame(0, false, false), false);
  assert.equal(shouldUpdateShadowMapThisFrame(0, true, true), false);
});

test('shouldRunBloomComposer runs strictly on non-degraded Desktop High and bypasses Mobile/Medium/Low/Lag/SessionLatch', () => {
  assert.equal(
    shouldRunBloomComposer({
      hasComposer: true,
      isSoftwareGl: false,
      isMobileOrCapacitor: false,
      quality: 'high',
      degraded: false,
    }),
    true,
  );
  assert.equal(
    shouldRunBloomComposer({
      hasComposer: true,
      isSoftwareGl: false,
      isMobileOrCapacitor: false,
      quality: 'medium',
      degraded: false,
    }),
    false,
  );
  assert.equal(
    shouldRunBloomComposer({
      hasComposer: true,
      isSoftwareGl: true,
      quality: 'high',
      degraded: false,
    }),
    false,
  );
  assert.equal(
    shouldRunBloomComposer({
      hasComposer: true,
      isSoftwareGl: false,
      quality: 'low',
      degraded: false,
    }),
    false,
  );
  assert.equal(
    shouldRunBloomComposer({
      hasComposer: true,
      isSoftwareGl: false,
      quality: 'high',
      degraded: true,
    }),
    false,
  );
  assert.equal(
    shouldRunBloomComposer({
      hasComposer: true,
      isSoftwareGl: false,
      isMobileOrCapacitor: false,
      quality: 'high',
      degraded: false,
      bloomDisabledForSession: true,
    }),
    false,
  );
  assert.equal(
    shouldRunBloomComposer({
      hasComposer: true,
      isSoftwareGl: false,
      isMobileOrCapacitor: true,
      quality: 'medium',
      degraded: false,
    }),
    false,
  );
  assert.equal(
    shouldRunBloomComposer({
      hasComposer: true,
      isSoftwareGl: false,
      isMobileOrCapacitor: true,
      quality: 'high',
      degraded: false,
    }),
    false,
  );
});

test('AdaptivePerformanceGovernor degrades on sustained lag and recovers on smooth frames', () => {
  const gov = new AdaptivePerformanceGovernor(16);
  assert.equal(gov.getSnapshot().degraded, false);

  for (let i = 0; i < 16; i++) {
    gov.recordFrameMs(28);
  }
  const lagged = gov.getSnapshot();
  assert.equal(lagged.degraded, true);
  assert.equal(lagged.weatherParticleScale, 0.55);
  assert.ok(lagged.lcdUpdateIntervalSec > 1.0);

  for (let i = 0; i < 20; i++) {
    gov.recordFrameMs(15);
  }
  const recovered = gov.getSnapshot();
  assert.equal(recovered.degraded, false);
  assert.equal(recovered.weatherParticleScale, 1.0);
});
