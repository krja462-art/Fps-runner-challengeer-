import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveCityThemeForScore,
  resolveDynamicHighSpeedWeather,
  SCORE_MILESTONE_CITY_THEMES,
} from './zones';

test('resolveCityThemeForScore advances skyscraper, signage, and lighting milestones monotonically', () => {
  assert.equal(resolveCityThemeForScore(0).id, 'metro_steel');
  assert.equal(resolveCityThemeForScore(1499).id, 'metro_steel');
  assert.equal(resolveCityThemeForScore(1500).id, 'neon_district');
  assert.equal(resolveCityThemeForScore(4000).id, 'amber_overdrive');
  assert.equal(resolveCityThemeForScore(8000).id, 'crimson_pulse');
  assert.equal(resolveCityThemeForScore(15000).id, 'apex_ultraviolet');
  assert.equal(resolveCityThemeForScore(999999).id, 'apex_ultraviolet');

  for (let i = 1; i < SCORE_MILESTONE_CITY_THEMES.length; i++) {
    assert.ok(
      SCORE_MILESTONE_CITY_THEMES[i].minScore > SCORE_MILESTONE_CITY_THEMES[i - 1].minScore,
    );
    assert.ok(
      SCORE_MILESTONE_CITY_THEMES[i].neonEmissiveBoost >
        SCORE_MILESTONE_CITY_THEMES[i - 1].neonEmissiveBoost,
    );
  }
});

test('resolveDynamicHighSpeedWeather triggers sudden cyber-storms only during high-speed runs', () => {
  // Low cruising speed never triggers sudden cyber-storm surge
  const slow = resolveDynamicHighSpeedWeather('clear', 55, 22, 0);
  assert.equal(slow.weather, 'clear');
  assert.equal(slow.isCyberStormSurge, false);

  // High speed inside storm cycle window (20..28.5s mod 34) triggers sudden cyber-storm
  const surge = resolveDynamicHighSpeedWeather('clear', 95, 22, 5000);
  assert.equal(surge.weather, 'storm');
  assert.equal(surge.isCyberStormSurge, true);

  // Pre-storm buildup window (15..20s mod 34) shifts clear -> rain
  const buildup = resolveDynamicHighSpeedWeather('clear', 90, 17, 1000);
  assert.equal(buildup.weather, 'rain');
  assert.equal(buildup.isCyberStormSurge, false);
});
