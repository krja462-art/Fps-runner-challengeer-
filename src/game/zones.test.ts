import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SKYBOX_THEME_DISTANCE_METERS,
  SKYBOX_THEME_ORDER,
  SKYBOX_THEMES,
  ZONE_EVENT_ORDER,
  ZONE_EVENTS,
  pickRandomZoneEvent,
  resolveBaseSkyboxThemeForClock,
  resolveSkyboxThemeForRun,
} from './zones';
import { createDefaultSaveData } from './economy';
import { createRunnerWorld, stepRunnerSimulation, triggerZoneEvent } from './simulation';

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

test('all 5 professional gameplay events exist and avoid back-to-back repeats', () => {
  assert.equal(ZONE_EVENT_ORDER.length, 5);
  for (const id of ZONE_EVENT_ORDER) {
    const cfg = ZONE_EVENTS[id];
    assert.ok(cfg.name.length > 0);
    assert.ok(cfg.durationSec >= 10);
    assert.ok(cfg.scoreMultiplier >= 1.1);
    const next = pickRandomZoneEvent(0.4, id);
    assert.notEqual(next, id, `pickRandomZoneEvent must not repeat ${id}`);
  }
  assert.equal(ZONE_EVENTS.drone_blitz.scoreMultiplier, 2.5);
  assert.equal(ZONE_EVENTS.mag_rush.name, 'MAGNETIC RUSH');
});

test('mag_rush automatically magnetizes side-lane coins and grants 2x coin value without magnet powerup', () => {
  const world = createRunnerWorld(createDefaultSaveData(), 42);
  world.obstacles = [];
  world.coins = [];
  world.player.magnetTimer = 0;
  world.player.multiplierTimer = 0;

  triggerZoneEvent(world, 'mag_rush');
  assert.equal(world.player.activeZoneEvent, 'mag_rush');
  assert.ok(world.coins.length >= 12, 'mag_rush should immediately spawn side-lane coin trails');

  for (let i = 0; i < 90; i++) {
    world.player.invulnTimer = 2;
    stepRunnerSimulation(world, 1 / 60);
  }
  assert.ok(world.player.runCoins >= 4, 'mag_rush should pull and collect side-lane coins automatically');
  assert.equal(world.player.runCoins % 2, 0, 'mag_rush coins should award 2x value each');
});

test('drone_blitz accelerates tactical overhead drone strikes while keeping safe lanes', () => {
  const world = createRunnerWorld(createDefaultSaveData(), 99);
  world.obstacles = [];
  world.droneAttackCooldown = 9;
  triggerZoneEvent(world, 'drone_blitz');
  assert.ok(world.droneAttackCooldown <= 0.5, 'drone_blitz should prime an immediate tactical drone lock-on');

  let warned = false;
  for (let i = 0; i < 60; i++) {
    world.player.invulnTimer = 2;
    const ev = stepRunnerSimulation(world, 1 / 60);
    if (ev.droneLaserWarning) warned = true;
  }
  assert.ok(warned, 'drone_blitz should spawn an overhead drone strike within 1 second');
  assert.ok(world.droneLasers.length >= 1 && world.droneLasers.length <= 2, 'always leaves at least 1 safe escape lane');
});
