import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cancelHaptic,
  getGlobalHapticIntensity,
  getLevelUpVibrationPattern,
  LEVEL_UP_HAPTIC_PATTERNS,
  scaleVibrationPattern,
  setGlobalHapticIntensity,
  triggerLevelUpHaptic,
  triggerPreviewHaptic,
} from './haptics';

test('getLevelUpVibrationPattern escalates pulse intensity across runner rank tiers', () => {
  const t2 = getLevelUpVibrationPattern({ kind: 'rank', tierIndex: 2, accentTheme: 'cyan' }, 'medium');
  const t3 = getLevelUpVibrationPattern({ kind: 'rank', tierIndex: 3, accentTheme: 'amber' }, 'medium');
  const t4 = getLevelUpVibrationPattern({ kind: 'rank', tierIndex: 4, accentTheme: 'violet' }, 'medium');
  const t5 = getLevelUpVibrationPattern({ kind: 'rank', tierIndex: 5, accentTheme: 'gold' }, 'medium');

  assert.deepEqual(t2, [...LEVEL_UP_HAPTIC_PATTERNS.tier2Cyan]);
  assert.deepEqual(t3, [...LEVEL_UP_HAPTIC_PATTERNS.tier3Amber]);
  assert.deepEqual(t4, [...LEVEL_UP_HAPTIC_PATTERNS.tier4Violet]);
  assert.deepEqual(t5, [...LEVEL_UP_HAPTIC_PATTERNS.tier5Gold]);

  const sum = (arr: number[]) => arr.reduce((a, b) => a + b, 0);
  assert.ok(sum(t3) > sum(t2));
  assert.ok(sum(t4) > sum(t3));
  assert.ok(sum(t5) > sum(t4));
});

test('getLevelUpVibrationPattern returns dedicated celebration cadence for career level ups', () => {
  const lvl = getLevelUpVibrationPattern({ kind: 'level', tierIndex: 3, accentTheme: 'gold' }, 'medium');
  assert.deepEqual(lvl, [...LEVEL_UP_HAPTIC_PATTERNS.careerLevel]);
});

test('scaleVibrationPattern scales vibration durations across Off, Low, Medium, and High intensity', () => {
  assert.equal(scaleVibrationPattern([40, 50, 80], 'off'), null);
  assert.equal(scaleVibrationPattern(30, 'off'), null);

  const low = scaleVibrationPattern([40, 50, 80], 'low') as number[];
  const med = scaleVibrationPattern([40, 50, 80], 'medium') as number[];
  const high = scaleVibrationPattern([40, 50, 80], 'high') as number[];

  assert.ok(low[0] < med[0] && med[0] < high[0], 'pulse duration should increase from low -> medium -> high');
  assert.equal(low[1], 50, 'pause gaps between vibration pulses should stay preserved');
  assert.equal(high[1], 50);
  assert.ok(low[2] < med[2] && med[2] < high[2]);

  setGlobalHapticIntensity('high');
  assert.equal(getGlobalHapticIntensity(), 'high');
  setGlobalHapticIntensity('medium');
  assert.equal(getGlobalHapticIntensity(), 'medium');
});

test('triggerLevelUpHaptic and triggerPreviewHaptic obey intensity settings and skip when off/disabled', () => {
  const calls: Array<number | number[]> = [];
  const mockNav = {
    vibrate: (pattern: number | number[]) => {
      calls.push(pattern);
      return true;
    },
  };

  const fired = triggerLevelUpHaptic(
    { kind: 'rank', tierIndex: 3, accentTheme: 'amber' },
    { enabled: true, intensity: 'medium', nav: mockNav },
  );
  assert.deepEqual(fired, [...LEVEL_UP_HAPTIC_PATTERNS.tier3Amber]);
  assert.equal(calls.length, 1);

  const offSkipped = triggerLevelUpHaptic(
    { kind: 'rank', tierIndex: 4, accentTheme: 'violet' },
    { enabled: true, intensity: 'off', nav: mockNav },
  );
  assert.equal(offSkipped, null);
  assert.equal(calls.length, 1);

  const skipped = triggerLevelUpHaptic(
    { kind: 'rank', tierIndex: 4, accentTheme: 'violet' },
    { enabled: false, intensity: 'high', nav: mockNav },
  );
  assert.equal(skipped, null);
  assert.equal(calls.length, 1);

  assert.equal(triggerPreviewHaptic('off', mockNav), null);
  const previewHigh = triggerPreviewHaptic('high', mockNav);
  assert.ok(Array.isArray(previewHigh) && previewHigh.length === 3);
  assert.equal(calls.length, 2);

  const unsupported = triggerLevelUpHaptic(
    { kind: 'rank', tierIndex: 2, accentTheme: 'cyan' },
    { enabled: true, intensity: 'medium', nav: {} },
  );
  assert.equal(unsupported, null);

  cancelHaptic(mockNav);
  assert.equal(calls[calls.length - 1], 0);
});
