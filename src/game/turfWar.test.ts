import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createEmptySectorKing,
  formatBillboardCrownText,
  formatCountdownHms,
  getDethroneTargetDistance,
  getMsUntilNextUtcMidnight,
  getPreviousUtcDayKey,
  getUtcDayKey,
  hasCrossedCrownTarget,
  MIN_OPEN_CROWN_DISTANCE,
  shouldResetSectorForNewDay,
} from './turfWar';

test('UTC day keys and previous day computation handle month and year boundaries cleanly', () => {
  const jan1Ms = Date.UTC(2026, 0, 1, 14, 30, 0);
  const dayKey = getUtcDayKey(jan1Ms);
  assert.equal(dayKey, '2026-01-01');
  assert.equal(getPreviousUtcDayKey(dayKey), '2025-12-31');

  const mar1Leap = Date.UTC(2024, 2, 1, 0, 15, 0);
  assert.equal(getPreviousUtcDayKey(getUtcDayKey(mar1Leap)), '2024-02-29');
});

test('24-hour UTC midnight countdown computes exact HH:MM:SS remaining', () => {
  const sampleMs = Date.UTC(2026, 4, 10, 22, 15, 45);
  const remaining = getMsUntilNextUtcMidnight(sampleMs);
  assert.equal(formatCountdownHms(remaining), '01:44:15');
  assert.equal(formatCountdownHms(0), '00:00:00');
});

test('Daily midnight rollover check detects prior day keys accurately', () => {
  assert.equal(shouldResetSectorForNewDay('2026-05-09', '2026-05-10'), true);
  assert.equal(shouldResetSectorForNewDay('2026-05-10', '2026-05-10'), false);
  assert.equal(shouldResetSectorForNewDay('', '2026-05-10'), false);
});

test('Dethrone target distance defaults to 150m when open and tracks active Sector King score', () => {
  const emptyKing = createEmptySectorKing('cyber_downtown');
  assert.equal(getDethroneTargetDistance(emptyKing), MIN_OPEN_CROWN_DISTANCE);

  const rankedKing = { ...emptyKing, kingUid: 'uid-99', kingName: 'VEX_99', kingScore: 4520 };
  assert.equal(getDethroneTargetDistance(rankedKing), 4520);
});

test('hasCrossedCrownTarget fires exactly once upon passing target distance', () => {
  assert.equal(hasCrossedCrownTarget(149, 150, false), false);
  assert.equal(hasCrossedCrownTarget(150, 150, false), true);
  assert.equal(hasCrossedCrownTarget(180, 150, true), false);
});

test('formatBillboardCrownText formats Sector King headline and open state cleanly', () => {
  const openText = formatBillboardCrownText(createEmptySectorKing('cyber_downtown'));
  assert.equal(openText.isOpen, true);
  assert.match(openText.headline, /CROWN OPEN/);

  const crowned = formatBillboardCrownText({
    sectorName: 'Cyber Downtown',
    kingUid: 'user-1',
    kingName: 'player_x',
    kingScore: 4520,
    kingTopSpeed: 192,
  });
  assert.equal(crowned.isOpen, false);
  assert.equal(crowned.headline, 'SECTOR KING: PLAYER_X - 4,520M');
});
