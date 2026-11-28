import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SKYBOX_THEME_DISTANCE_METERS,
  SKYBOX_THEME_ORDER,
  SKYBOX_THEMES,
  resolveBaseSkyboxThemeForClock,
  resolveSkyboxThemeForRun,
} from './zones';

test('resolveBaseSkyboxThemeForClock maps local clock hours to Morning Fog, Azure Daylight, Sunset Neon, and Cyber Midnight', () => {
  assert.equal(resolveBaseSkyboxThemeForClock(new Date(2026, 5, 10, 7, 30)), 'morning_fog');
  assert.equal(resolveBaseSkyboxThemeForClock(new Date(2026, 5, 10, 13, 0)), 'azure_daylight');
  assert.equal(resolveBaseSkyboxThemeForClock(new Date(2026, 5, 10, 18, 45)), 'sunset_neon');
  assert.equal(resolveBaseSkyboxThemeForClock(new Date(2026, 5, 10, 22, 15)), 'cyber_midnight');
  assert.equal(resolveBaseSkyboxThemeForClock(new Date(2026, 5, 10, 2, 0)), 'cyber_midnight');
});

test('resolveSkyboxThemeForRun smoothly advances environmental skybox themes across long-run distance progression', () => {
  const morningDate = new Date(2026, 5, 10, 8, 0);
  const t0 = resolveSkyboxThemeForRun(morningDate, 0);
  const t1 = resolveSkyboxThemeForRun(morningDate, SKYBOX_THEME_DISTANCE_METERS);
  const t2 = resolveSkyboxThemeForRun(morningDate, SKYBOX_THEME_DISTANCE_METERS * 2);
  const t3 = resolveSkyboxThemeForRun(morningDate, SKYBOX_THEME_DISTANCE_METERS * 3);
  const t4 = resolveSkyboxThemeForRun(morningDate, SKYBOX_THEME_DISTANCE_METERS * 4);

  assert.equal(t0.id, 'morning_fog');
  assert.equal(t0.name, 'Morning Fog');
  assert.equal(t1.id, 'azure_daylight');
  assert.equal(t2.id, 'sunset_neon');
  assert.equal(t3.id, 'cyber_midnight');
  assert.equal(t4.id, 'morning_fog');
});

test('all 4 environmental skybox themes have distinct palettes and valid fog/lighting parameters', () => {
  const zenithSet = new Set<number>();
  for (const id of SKYBOX_THEME_ORDER) {
    const theme = SKYBOX_THEMES[id];
    assert.ok(theme.name.length > 0);
    assert.ok(theme.fogDensity > 0 && theme.fogDensity < 0.005);
    assert.ok(theme.exposure >= 0.85 && theme.exposure <= 1.25);
    zenithSet.add(theme.zenithHex);
  }
  assert.equal(zenithSet.size, 4);
  assert.ok(SKYBOX_THEMES.morning_fog.fogMistBand > SKYBOX_THEMES.azure_daylight.fogMistBand);
  assert.ok(SKYBOX_THEMES.cyber_midnight.starOpacity > SKYBOX_THEMES.sunset_neon.starOpacity);
});
