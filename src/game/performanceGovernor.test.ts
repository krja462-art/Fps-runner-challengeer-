import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AdaptivePerformanceGovernor,
  resolveOptimalDpr,
  shouldRunComposerPass,
  shouldUpdateShadowMapThisFrame,
} from './performanceGovernor';

test('resolveOptimalDpr enforces crisp HD yet GPU-safe DPR caps per quality tier', () => {
  assert.equal(resolveOptimalDpr('high', 3.0, false), 2.0);
  assert.equal(resolveOptimalDpr('medium', 2.0, false), 1.5);
  assert.equal(resolveOptimalDpr('low', 2.0, false), 1.15);
  assert.equal(resolveOptimalDpr('high', 1.25, false), 1.25);
  assert.equal(resolveOptimalDpr('high', 2.0, true), 1);

  // Mobile / Android Capacitor APK razor-sharp native HD yet fill-rate-safe caps
  assert.equal(resolveOptimalDpr('high', 3.0, false, true), 2.0);
  assert.equal(resolveOptimalDpr('medium', 3.0, false, true), 1.6);
  assert.equal(resolveOptimalDpr('low', 3.0, false, true), 1.15);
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

test('shouldUpdateShadowMapThisFrame updates at half rate on GPU and never on software GL', () => {
  assert.equal(shouldUpdateShadowMapThisFrame(0, true, false), true);
  assert.equal(shouldUpdateShadowMapThisFrame(1, true, false), false);
  assert.equal(shouldUpdateShadowMapThisFrame(2, true, false), true);
  assert.equal(shouldUpdateShadowMapThisFrame(0, false, false), false);
  assert.equal(shouldUpdateShadowMapThisFrame(0, true, true), false);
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
