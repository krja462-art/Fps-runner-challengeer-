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
  // Visible Sun/Moon azimuths must face straight ahead (-Z, ~130-230 deg)
  assert.ok(SKYBOX_THEMES.morning_fog.sunAzimuthDeg >= 130 && SKYBOX_THEMES.morning_fog.sunAzimuthDeg <= 230);
  assert.ok(SKYBOX_THEMES.azure_daylight.sunAzimuthDeg >= 130 && SKYBOX_THEMES.azure_daylight.sunAzimuthDeg <= 230);
  assert.ok(SKYBOX_THEMES.sunset_neon.sunAzimuthDeg >= 130 && SKYBOX_THEMES.sunset_neon.sunAzimuthDeg <= 230);
  assert.ok(SKYBOX_THEMES.cyber_midnight.moonAzimuthDeg >= 130 && SKYBOX_THEMES.cyber_midnight.moonAzimuthDeg <= 230);
});

test('all 14 professional gameplay events exist and avoid back-to-back repeats', () => {
  assert.equal(ZONE_EVENT_ORDER.length, 14);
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
  assert.equal(ZONE_EVENTS.traffic_frenzy.name, 'RUSH HOUR CONVOY');
  assert.equal(ZONE_EVENTS.zero_g_surge.name, 'ZERO-G PARKOUR');
  assert.equal(ZONE_EVENTS.golden_jackpot.name, 'GOLDEN JACKPOT');
  assert.equal(ZONE_EVENTS.nitro_rush.name, 'NITRO EXPRESSWAY');
  assert.equal(ZONE_EVENTS.eclipse_blackout.name, 'BLACKOUT SPRINT');
  assert.equal(ZONE_EVENTS.eclipse_blackout.scoreMultiplier, 3.0);
  assert.equal(ZONE_EVENTS.hyper_slipstream.name, 'SLIPSTREAM EXPRESS');
  assert.equal(ZONE_EVENTS.solar_gold_rush.name, 'SOLAR MIRAGE');
  assert.equal(ZONE_EVENTS.cyber_phantom.name, 'PHANTOM GRID');
  assert.equal(ZONE_EVENTS.thunder_run.name, 'THUNDER HIGHWAY');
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

test('golden_jackpot spawns a triple-lane coin shower and awards 3x coin value per coin', () => {
  const world = createRunnerWorld(createDefaultSaveData(), 123);
  world.obstacles = [];
  world.coins = [];
  world.player.magnetTimer = 0;
  world.player.multiplierTimer = 0;

  triggerZoneEvent(world, 'golden_jackpot');
  assert.equal(world.player.activeZoneEvent, 'golden_jackpot');
  assert.ok(world.coins.length >= 18, 'golden_jackpot should spawn dense 3-lane coin shower');
  assert.ok(world.powerUps.length >= 1, 'golden_jackpot should drop a guaranteed bonus power-up');

  for (let i = 0; i < 160; i++) {
    world.player.invulnTimer = 2;
    stepRunnerSimulation(world, 1 / 60);
  }
  assert.ok(world.player.runCoins >= 6, 'golden_jackpot should collect jackpot shower coins');
  assert.equal(world.player.runCoins % 3, 0, 'golden_jackpot coins should award 3x value each');
});

test('traffic_frenzy spawns an oncoming convoy with a guaranteed escape lane and increments eventsSurvived on completion', () => {
  const world = createRunnerWorld(createDefaultSaveData(), 202);
  world.obstacles = [];
  triggerZoneEvent(world, 'traffic_frenzy');
  assert.equal(world.player.activeZoneEvent, 'traffic_frenzy');
  assert.ok(world.obstacles.length >= 2, 'traffic_frenzy should spawn a staggered express convoy');
  assert.ok(world.obstacles.length <= 2, 'traffic_frenzy always leaves a guaranteed open escape lane');

  // Fast-forward event timer near expiration and verify eventsSurvived increments when alive
  world.player.zoneEventTimer = 0.05;
  world.player.invulnTimer = 2;
  stepRunnerSimulation(world, 0.1);
  assert.equal(world.player.activeZoneEvent, null);
  assert.equal(world.eventsSurvived, 1);
});

test('zero_g_surge spawns aerial coin arcs and reduces effective gravity during jumps', () => {
  const normalWorld = createRunnerWorld(createDefaultSaveData(), 303);
  normalWorld.obstacles = [];
  normalWorld.player.vy = 12;
  normalWorld.player.y = 0.2;
  normalWorld.player.isGrounded = false;

  const zeroGWorld = createRunnerWorld(createDefaultSaveData(), 303);
  zeroGWorld.obstacles = [];
  triggerZoneEvent(zeroGWorld, 'zero_g_surge');
  assert.ok(zeroGWorld.coins.some((c) => c.y >= 2.2), 'zero_g_surge should spawn elevated aerial coin arcs');
  zeroGWorld.player.vy = 12;
  zeroGWorld.player.y = 0.2;
  zeroGWorld.player.isGrounded = false;

  for (let i = 0; i < 30; i++) {
    normalWorld.player.invulnTimer = 2;
    zeroGWorld.player.invulnTimer = 2;
    stepRunnerSimulation(normalWorld, 1 / 60);
    stepRunnerSimulation(zeroGWorld, 1 / 60);
  }
  assert.ok(
    zeroGWorld.player.y > normalWorld.player.y,
    'zero_g_surge should give noticeably higher floaty jump altitude',
  );
});

test('nitro_rush drops a guaranteed Nitro booster ahead and spawns hypersonic coin trails', () => {
  const world = createRunnerWorld(createDefaultSaveData(), 404);
  world.obstacles = [];
  world.coins = [];
  world.powerUps = [];

  triggerZoneEvent(world, 'nitro_rush');
  assert.equal(world.player.activeZoneEvent, 'nitro_rush');
  assert.ok(world.coins.length >= 14, 'nitro_rush should spawn twin coin lines ahead');
  assert.ok(
    world.powerUps.some((pu) => pu.type === 'nitro' && pu.lane === world.player.targetLane),
    'nitro_rush should drop a guaranteed Nitro Booster canister on the player lane',
  );
});

test('eclipse_blackout awards 2x coin value and 3x score multiplier during sprint', () => {
  const world = createRunnerWorld(createDefaultSaveData(), 505);
  world.obstacles = [];
  world.coins = [];
  world.player.multiplierTimer = 0;

  triggerZoneEvent(world, 'eclipse_blackout');
  assert.equal(world.player.activeZoneEvent, 'eclipse_blackout');
  assert.ok(world.coins.length >= 15, 'eclipse_blackout should spawn dense twin express coin streams');

  for (let i = 0; i < 150; i++) {
    world.player.invulnTimer = 2;
    stepRunnerSimulation(world, 1 / 60);
  }
  assert.ok(world.player.runCoins >= 4, 'eclipse_blackout should collect spawned expressway coins');
  assert.equal(world.player.runCoins % 2, 0, 'eclipse_blackout coins should award 2x value each');
});

test('hyper_slipstream, solar_gold_rush, cyber_phantom, and thunder_run spawn signature pickups and coin surges', () => {
  const w1 = createRunnerWorld(createDefaultSaveData(), 601);
  w1.obstacles = [];
  w1.coins = [];
  w1.powerUps = [];
  triggerZoneEvent(w1, 'hyper_slipstream');
  assert.ok(w1.powerUps.some((pu) => pu.type === 'hoverboard'));

  const w2 = createRunnerWorld(createDefaultSaveData(), 602);
  w2.obstacles = [];
  w2.coins = [];
  w2.player.multiplierTimer = 0;
  triggerZoneEvent(w2, 'solar_gold_rush');
  assert.ok(w2.coins.length >= 19);

  const w3 = createRunnerWorld(createDefaultSaveData(), 603);
  w3.obstacles = [];
  w3.coins = [];
  w3.powerUps = [];
  triggerZoneEvent(w3, 'cyber_phantom');
  assert.ok(w3.powerUps.some((pu) => pu.type === 'multiplier'));

  const w4 = createRunnerWorld(createDefaultSaveData(), 604);
  w4.obstacles = [];
  w4.coins = [];
  w4.powerUps = [];
  triggerZoneEvent(w4, 'thunder_run');
  assert.ok(w4.powerUps.some((pu) => pu.type === 'nitro'));
});

