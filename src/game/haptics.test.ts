import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cancelHaptic,
  getLevelUpVibrationPattern,
  LEVEL_UP_HAPTIC_PATTERNS,
  triggerLevelUpHaptic,
} from './haptics';

test('getLevelUpVibrationPattern escalates pulse intensity across runner rank tiers', () => {
  const t2 = getLevelUpVibrationPattern({ kind: 'rank', tierIndex: 2, accentTheme: 'cyan' });
  const t3 = getLevelUpVibrationPattern({ kind: 'rank', tierIndex: 3, accentTheme: 'amber' });
  const t4 = getLevelUpVibrationPattern({ kind: 'rank', tierIndex: 4, accentTheme: 'violet' });
  const t5 = getLevelUpVibrationPattern({ kind: 'rank', tierIndex: 5, accentTheme: 'gold' });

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
  const lvl = getLevelUpVibrationPattern({ kind: 'level', tierIndex: 3, accentTheme: 'gold' });
  assert.deepEqual(lvl, [...LEVEL_UP_HAPTIC_PATTERNS.careerLevel]);
});

test('triggerLevelUpHaptic invokes navigator.vibrate when enabled and skips when disabled or unsupported', () => {
  const calls: Array<number | number[]> = [];
  const mockNav = {
    vibrate: (pattern: number | number[]) => {
      calls.push(pattern);
      return true;
    },
  };

  const fired = triggerLevelUpHaptic(
    { kind: 'rank', tierIndex: 3, accentTheme: 'amber' },
    { enabled: true, nav: mockNav },
  );
  assert.deepEqual(fired, [...LEVEL_UP_HAPTIC_PATTERNS.tier3Amber]);
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0], [...LEVEL_UP_HAPTIC_PATTERNS.tier3Amber]);

  const skipped = triggerLevelUpHaptic(
    { kind: 'rank', tierIndex: 4, accentTheme: 'violet' },
    { enabled: false, nav: mockNav },
  );
  assert.equal(skipped, null);
  assert.equal(calls.length, 1);

  const unsupported = triggerLevelUpHaptic(
    { kind: 'rank', tierIndex: 2, accentTheme: 'cyan' },
    { enabled: true, nav: {} },
  );
  assert.equal(unsupported, null);

  cancelHaptic(mockNav);
  assert.equal(calls[calls.length - 1], 0);
});
