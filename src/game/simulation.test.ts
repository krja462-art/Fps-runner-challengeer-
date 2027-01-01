import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  createDefaultSaveData,
  getDifficultyConfig,
  resolveDifficultyForLevel,
} from './economy';
import {
  COLLISION_PLAYER_SLIDE_HEIGHT,
  COLLISION_PLAYER_STAND_HEIGHT,
  computeObstacleBoundingBox,
  computePlayerBoundingBox,
  detectCoinPickupsBox3,
  detectObstacleCollisionBox3,
  detectPowerUpPickupsBox3,
} from './collision';
import {
  computeAfterburnerIntensity,
  computeCameraMotionBlurParams,
  computeDesktopBaseFov,
  computeFirstPersonArmsFraming,
  computeMotionBlurStrength,
  computePointerParallax,
  computeRoadDifficultyIntensity,
  computeScreenShakeIntensity,
  computeCrossTrainInterval,
  computeTargetSpeedForDistance,
  computeTrafficSpeedScaleForDistance,
  createObstacle,
  createRunnerWorld,
  computeCrossingGateOpenTarget,
  CROSS_TRAIN_CLEAR_AFTER_M,
  CROSS_TRAIN_CLEAR_BEFORE_M,
  CROSS_TRAIN_GATE_OPEN_DIST_M,
  isOutsideCrossTrainClearZone,
  detectTrackSurfaceBrush,
  extractHUDState,
  findVaultableLowBarrier,
  getPlayerEyeHeight,
  getSprintCameraMotion,
  laneToX,
  queueHoverboard,
  queueJump,
  queueLaneSwitch,
  queueSlide,
  resolveVaultProfileForDifficulty,
  revivePlayer,
  SLIDE_DURATION,
  stepRunnerSimulation,
  triggerZoneEvent,
} from './simulation';
import {
  computeHazardWarningActive,
  computeNeonGateZonePalette,
  computeSceneLightingPreset,
  computeSkyboxVisualPreset,
  computeTimeOfDayState,
  computeTrafficSignalState,
  computeTunnelVolumetricFogParams,
  DISTRICT_DISTANCE_METERS,
  DISTRICT_ZONES,
  getTrafficSignalSide,
  getZoneEventConfig,
  getZoneForDistance,
  getZoneIndexForDistance,
  pickRandomZoneEvent,
  resolveActiveWeather,
  resolveRealTimeTimeOfDay,
  shouldPlaceNeonGate,
  shouldPlaceTrafficSignal,
  TUNNEL_RUSH_SPEED_KMH,
  WEATHER_CHANGE_DISTANCE_METERS,
  WEATHER_CHANGE_INTERVAL_SEC,
  ZONE_EVENT_ORDER,
} from './zones';

test('runner survives first 1.5 seconds with zero input', () => {
  const world = createRunnerWorld(createDefaultSaveData(), 42);
  for (let i = 0; i < 90; i++) {
    stepRunnerSimulation(world, 1 / 60);
  }
  assert.equal(world.player.alive, true);
  assert.ok(world.player.distance > 9, `1.5s from 0 km/h covered ${world.player.distance.toFixed(1)}m`);
});

test('lane switching smoothly moves player to target lane', () => {
  const world = createRunnerWorld(createDefaultSaveData(), 42);
  queueLaneSwitch(world, 1);
  for (let i = 0; i < 30; i++) {
    stepRunnerSimulation(world, 1 / 60);
  }
  assert.equal(world.player.targetLane, 1);
  assert.ok(Math.abs(world.player.x - laneToX(1)) < 0.05);

  // Clamps at lane 1
  queueLaneSwitch(world, 1);
  stepRunnerSimulation(world, 1 / 60);
  assert.equal(world.player.targetLane, 1);
});

test('jumping clears low roadblocks and sliding clears high overhead barriers', () => {
  const save = createDefaultSaveData();

  // Test jump over low barrier
  const jumpWorld = createRunnerWorld(save, 99);
  jumpWorld.obstacles = [createObstacle(9001, 'low_barrier', 0, -6, 1)];
  queueJump(jumpWorld);
  for (let i = 0; i < 30; i++) {
    stepRunnerSimulation(jumpWorld, 1 / 60);
  }
  assert.equal(jumpWorld.player.alive, true);

  // Test slide under high barrier
  const slideWorld = createRunnerWorld(save, 99);
  slideWorld.obstacles = [createObstacle(9002, 'high_barrier', 0, -6, 1)];
  queueSlide(slideWorld);
  for (let i = 0; i < 25; i++) {
    stepRunnerSimulation(slideWorld, 1 / 60);
  }
  assert.equal(slideWorld.player.alive, true);

  // Standing upright hits high barrier
  const standWorld = createRunnerWorld(save, 99);
  standWorld.obstacles = [createObstacle(9003, 'high_barrier', 0, -4, 1)];
  for (let i = 0; i < 45; i++) {
    stepRunnerSimulation(standWorld, 1 / 60);
  }
  assert.equal(standWorld.player.alive, false);
});

test('hoverboard shield absorbs 1 crash and revive restores player safely', () => {
  const world = createRunnerWorld(createDefaultSaveData(), 101);
  world.obstacles = [createObstacle(9004, 'train', 0, -8, 0)];
  queueHoverboard(world);

  let saved = false;
  for (let i = 0; i < 40; i++) {
    const ev = stepRunnerSimulation(world, 1 / 60);
    if (ev.shieldSavedCrash) saved = true;
  }
  assert.equal(saved, true);
  assert.equal(world.player.alive, true);
  assert.equal(world.player.hoverboardTimer, 0);

  // Second crash without shield kills player, revive saves them
  world.player.invulnTimer = 0;
  world.obstacles = [createObstacle(9005, 'train', 0, world.player.z - 6, 0)];
  for (let i = 0; i < 30; i++) {
    stepRunnerSimulation(world, 1 / 60);
  }
  assert.equal(world.player.alive, false);

  revivePlayer(world);
  assert.equal(world.player.alive, true);
  assert.equal(world.player.revivedOnce, true);
  assert.ok(world.player.invulnTimer > 2.0);
});

test('coin magnet pulls nearby coins and 2x multiplier doubles coin value', () => {
  const world = createRunnerWorld(createDefaultSaveData(), 55);
  world.coins = [
    { id: 1, lane: 1, x: laneToX(1), y: 1.0, z: -5, collected: false, magnetized: false },
  ];
  world.player.magnetTimer = 5;
  world.player.multiplierTimer = 5;

  for (let i = 0; i < 20; i++) {
    stepRunnerSimulation(world, 1 / 60);
  }
  assert.equal(world.player.runCoins, 2);
});

test('oncoming traffic car and flying hover_car advance toward player and can be dodged', () => {
  const world = createRunnerWorld(createDefaultSaveData(), 77);
  const car = createObstacle(9010, 'car', 0, -18, 1);
  const hoverCar = createObstacle(9011, 'hover_car', -1, -24, 1);
  world.obstacles = [car, hoverCar];
  const initialCarZ = car.z;
  const initialHoverZ = hoverCar.z;

  // Dodge right before impact
  queueLaneSwitch(world, 1);
  for (let i = 0; i < 35; i++) {
    stepRunnerSimulation(world, 1 / 60);
  }

  assert.ok(car.z > initialCarZ, 'oncoming car should advance along +Z toward player');
  assert.ok(hoverCar.z > initialHoverZ, 'oncoming hover_car should advance along +Z toward player');
  assert.equal(world.player.alive, true);
});

test('no moving vehicle ever overlaps or clips through banners in the same lane', () => {
  const profiles = [
    { label: 'level-1', save: createDefaultSaveData() },
    {
      label: 'level-15-extreme',
      save: {
        ...createDefaultSaveData(),
        totalDistance: 140_000,
        bestDistance: 1050,
      },
    },
  ];
  for (const { label, save } of profiles) {
    const world = createRunnerWorld(save, 1337);
    // Keep player invincible so simulation runs long-distance continuously across districts
    for (let step = 0; step < 2000; step++) {
      world.player.invulnTimer = 5;
      stepRunnerSimulation(world, 1 / 60);

      for (let i = 0; i < world.obstacles.length; i++) {
        const a = world.obstacles[i];
        if (a.destroyed) continue;
        for (let j = i + 1; j < world.obstacles.length; j++) {
          const b = world.obstacles[j];
          if (b.destroyed || a.lane !== b.lane) continue;
          const minCenterSeparation = (a.length + b.length) * 0.5 + 0.5;
          const dist = Math.abs(a.z - b.z);
          assert.ok(
            dist >= minCenterSeparation,
            `Same-lane obstacle overlap (${label} step ${step}): ${a.type}@${a.z.toFixed(2)} vs ${b.type}@${b.z.toFixed(2)} (dist=${dist.toFixed(2)}, need>=${minCenterSeparation.toFixed(2)})`,
          );
        }
      }
    }
  }
});

test('districts progress cleanly, weather shifts dynamically in-game, and difficulty scales automatically with level', () => {
  assert.equal(getZoneIndexForDistance(0), 0);
  assert.equal(getZoneIndexForDistance(DISTRICT_DISTANCE_METERS), 1);
  assert.equal(getZoneIndexForDistance(DISTRICT_DISTANCE_METERS * 4), 4);
  assert.equal(getZoneIndexForDistance(DISTRICT_DISTANCE_METERS * DISTRICT_ZONES.length), 0);

  const z2 = getZoneForDistance(DISTRICT_DISTANCE_METERS * 2 + 10);
  assert.equal(z2.id, DISTRICT_ZONES[2].id);
  assert.equal(resolveActiveWeather('auto', 2, 0, 0), DISTRICT_ZONES[2].defaultWeather);
  assert.equal(resolveActiveWeather('snow', 2, 0, 0), 'snow');

  // Auto weather changes dynamically over elapsed time and run distance inside the same zone
  const wStart = resolveActiveWeather('auto', 0, 0, 0);
  const wAfterTime = resolveActiveWeather('auto', 0, WEATHER_CHANGE_INTERVAL_SEC + 1, 0);
  const wAfterDist = resolveActiveWeather('auto', 0, 0, WEATHER_CHANGE_DISTANCE_METERS * 2 + 5);
  assert.notEqual(wStart, wAfterTime, 'weather should automatically change over time during a run');
  assert.notEqual(wStart, wAfterDist, 'weather should automatically change with distance during a run');

  // Difficulty scales automatically based on Runner Level
  const lvl1 = resolveDifficultyForLevel(1);
  const lvl4 = resolveDifficultyForLevel(4);
  const lvl7 = resolveDifficultyForLevel(7);
  const lvl12 = resolveDifficultyForLevel(12);
  assert.equal(lvl1.id, 'chill');
  assert.equal(lvl4.id, 'classic');
  assert.equal(lvl7.id, 'turbo');
  assert.equal(lvl12.id, 'extreme');
  assert.equal(lvl1.baseSpeed, 0);
  assert.equal(lvl12.baseSpeed, 0);
  assert.ok(lvl1.maxSpeed <= 27.79 && lvl12.maxSpeed <= 27.79);
  assert.ok(lvl1.accelPerSec < lvl4.accelPerSec && lvl4.accelPerSec < lvl7.accelPerSec && lvl7.accelPerSec < lvl12.accelPerSec);
  assert.ok(lvl1.scoreMultiplier < lvl12.scoreMultiplier);
  assert.ok(lvl1.gapMin > lvl12.gapMin);

  const chillCfg = getDifficultyConfig('chill');
  const extremeCfg = getDifficultyConfig('extreme');
  assert.ok(extremeCfg.accelPerSec > chillCfg.accelPerSec);

  const highLevelSave = {
    ...createDefaultSaveData(),
    totalDistance: 110_000,
    bestDistance: 700,
  };
  const world = createRunnerWorld(highLevelSave, 5);
  assert.equal(world.player.difficulty, 'extreme');

  const hud = extractHUDState(world.player, 'storm', 'night', 0);
  assert.equal(hud.difficulty, 'extreme');
  assert.equal(hud.activeWeather, 'storm');
  assert.equal(hud.activeTimeOfDay, 'night');
  assert.equal(hud.zoneIndex, 0);
});

test('oncoming cyber_bike advances toward player and can be dodged cleanly', () => {
  const world = createRunnerWorld(createDefaultSaveData(), 88);
  const bike = createObstacle(9020, 'cyber_bike', 0, -20, 1);
  world.obstacles = [bike];
  const initialBikeZ = bike.z;

  queueLaneSwitch(world, -1);
  for (let i = 0; i < 35; i++) {
    stepRunnerSimulation(world, 1 / 60);
  }
  assert.ok(bike.z > initialBikeZ, 'oncoming cyber_bike should advance toward player');
  assert.equal(world.player.alive, true);
});

test('real-time local clock sky cycle resolves Day, Evening, and Night accurately', () => {
  const morningDate = new Date(2026, 5, 15, 9, 30, 0);
  const noonDate = new Date(2026, 5, 15, 13, 0, 0);
  const eveningDate = new Date(2026, 5, 15, 18, 15, 0);
  const lateNightDate = new Date(2026, 5, 15, 22, 45, 0);
  const earlyNightDate = new Date(2026, 5, 15, 2, 15, 0);

  assert.equal(resolveRealTimeTimeOfDay(morningDate), 'day');
  assert.equal(resolveRealTimeTimeOfDay(noonDate), 'day');
  assert.equal(resolveRealTimeTimeOfDay(eveningDate), 'evening');
  assert.equal(resolveRealTimeTimeOfDay(lateNightDate), 'night');
  assert.equal(resolveRealTimeTimeOfDay(earlyNightDate), 'night');

  const autoDay = computeTimeOfDayState('auto', 0, 0, noonDate);
  assert.equal(autoDay.activeTimeOfDay, 'day');
  assert.ok(autoDay.sunOpacity > 0.8);
  assert.equal(autoDay.starOpacity, 0);

  const autoEvening = computeTimeOfDayState('auto', 0, 0, eveningDate);
  assert.equal(autoEvening.activeTimeOfDay, 'evening');
  assert.ok(autoEvening.sunOpacity > 0.3);
  assert.ok(autoEvening.eveningWeight > 0.4);

  const autoNight = computeTimeOfDayState('auto', 0, 0, lateNightDate);
  assert.equal(autoNight.activeTimeOfDay, 'night');
  assert.ok(autoNight.moonOpacity > 0.8);
  assert.ok(autoNight.starOpacity > 0.7);
  assert.ok(autoNight.neonBoost > autoDay.neonBoost);
});

test('sprint camera motion stays smooth and bounded without jittery vibration', () => {
  const world = createRunnerWorld(createDefaultSaveData(), 42);
  world.player.bobPhase = Math.PI * 0.5;
  const runMotion = getSprintCameraMotion(world.player, 1.0);
  assert.ok(Math.abs(runMotion.offsetY) > 0.005, 'running should keep subtle footstrike bounce');
  assert.ok(Math.abs(runMotion.offsetY) < 0.08, 'running bounce should stay comfortable and non-jarring');
  assert.ok(Math.abs(runMotion.shakeX) === 0, 'normal sprint should have zero jittery high-freq shake');
  assert.ok(Math.abs(runMotion.pitchOffset) > 0.002 && Math.abs(runMotion.pitchOffset) < 0.015);

  world.player.landingImpulse = 1.0;
  world.player.trauma = 0.25;
  const landMotion = getSprintCameraMotion(world.player, 1.0);
  assert.ok(landMotion.offsetY < runMotion.offsetY, 'landing impulse should dip camera downward');
  assert.ok(Math.abs(landMotion.shakeX) > 0 && Math.abs(landMotion.shakeX) < 0.05);
});

test('motion blur scales monotonically with speedKmh, boosts on hoverboard, stays gentle, and zeroes when crashed', () => {
  const slow = computeMotionBlurStrength(70, false, true);
  const medium = computeMotionBlurStrength(110, false, true);
  const fast = computeMotionBlurStrength(145, false, true);
  const board = computeMotionBlurStrength(145, true, true);
  const dead = computeMotionBlurStrength(145, false, false);

  assert.ok(slow > 0 && medium > slow && fast > medium);
  assert.ok(board > fast && board < 0.04, `side motion blur should remain subtle (got ${board})`);
  assert.equal(dead, 0);
});

test('slide physics animate smooth eye-height crouch and chain air fast-fall dive into ground slide', () => {
  const world = createRunnerWorld(createDefaultSaveData(), 42);
  const standEye = getPlayerEyeHeight(world.player);
  assert.ok(Math.abs(standEye - 1.75) < 0.01);

  // Trigger slide on ground: eye height should drop smoothly via slideBlend
  queueSlide(world);
  stepRunnerSimulation(world, 1 / 60);
  const earlySlideEye = getPlayerEyeHeight(world.player);
  assert.ok(earlySlideEye < standEye && earlySlideEye > 0.78, 'slideBlend should transition smoothly rather than snapping');
  for (let i = 0; i < 18; i++) {
    stepRunnerSimulation(world, 1 / 60);
  }
  const deepSlideEye = getPlayerEyeHeight(world.player);
  assert.ok(deepSlideEye < 0.8, `deep slide eye height should approach crouched 0.72m (got ${deepSlideEye.toFixed(3)})`);
  assert.ok(world.player.slideBlend > 0.9);

  // Now jump, then queue slide mid-air to trigger fast-fall dive that chains into slide on landing
  queueJump(world);
  for (let i = 0; i < 10; i++) {
    stepRunnerSimulation(world, 1 / 60);
  }
  assert.equal(world.player.isGrounded, false);
  const airEv = ((): ReturnType<typeof stepRunnerSimulation> => {
    queueSlide(world);
    return stepRunnerSimulation(world, 1 / 60);
  })();
  assert.equal(world.player.isFastFalling, true);
  assert.ok(world.player.vy <= -20);
  assert.equal(airEv.slid, false);

  let chainedSlide = false;
  for (let i = 0; i < 20; i++) {
    const ev = stepRunnerSimulation(world, 1 / 60);
    if (ev.slid) chainedSlide = true;
  }
  assert.equal(world.player.isGrounded, true);
  assert.equal(chainedSlide, true, 'fast-fall slam should chain into ground slide on touchdown');
});

test('asymmetric jump gravity provides apex hang-time and coyote time permits brief post-ledge jump', () => {
  const world = createRunnerWorld(createDefaultSaveData(), 42);
  // Coyote timer should start positive while grounded and allow buffered jump
  stepRunnerSimulation(world, 1 / 60);
  assert.ok(world.player.coyoteTimer > 0);

  // Simulate stepping off a brief ledge (< 0.095s) and still being able to jump via coyote time
  world.player.isGrounded = false;
  world.player.coyoteTimer = 0.06;
  queueJump(world);
  const ev = stepRunnerSimulation(world, 1 / 60);
  assert.equal(ev.jumped, true);
  assert.ok(world.player.vy > 10);

  // Compare deceleration near apex vs steeper descent acceleration
  world.player.y = 2.0;
  world.player.vy = 1.5; // near apex (|vy| < 3.4 => 0.72x gravity)
  stepRunnerSimulation(world, 1 / 60);
  const apexDv = 1.5 - world.player.vy;

  world.player.y = 2.0;
  world.player.vy = -6.0; // falling (vy < -3.4 => 1.22x gravity)
  stepRunnerSimulation(world, 1 / 60);
  const fallDv = -6.0 - world.player.vy;
  assert.ok(fallDv > apexDv, `descent delta-v (${fallDv.toFixed(4)}) should exceed apex hang delta-v (${apexDv.toFixed(4)})`);
});

test('screen-shake intensity scales monotonically with speedKmh, damps on hoverboard, and feeds sprint camera motion', () => {
  const idle = computeScreenShakeIntensity(70, true, false);
  const cruise = computeScreenShakeIntensity(105, true, false);
  const fast = computeScreenShakeIntensity(145, true, false);
  const board = computeScreenShakeIntensity(145, true, true);
  const crashed = computeScreenShakeIntensity(145, false, false);

  assert.equal(idle, 0);
  assert.ok(cruise > 0 && fast > cruise && fast <= 1);
  assert.ok(board > 0 && board < fast, 'hoverboard suspension should damp high-speed screen shake');
  assert.equal(crashed, 0);

  const world = createRunnerWorld(createDefaultSaveData(), 42);
  world.player.trauma = 0;
  const calmCam = getSprintCameraMotion(world.player, 1.25, 0);
  const fastCam = getSprintCameraMotion(world.player, 1.25, fast);
  assert.equal(calmCam.screenShakeIntensity, 0);
  assert.equal(calmCam.shakeX, 0);
  assert.ok(fastCam.screenShakeIntensity > 0.5);
  assert.ok(Math.abs(fastCam.shakeX) > 0 || Math.abs(fastCam.shakeY) > 0);
});

test('dynamic skybox preset visually differentiates day, night, and rain modes from HUD state', () => {
  const clearDay = computeSkyboxVisualPreset('day', 'clear');
  const clearNight = computeSkyboxVisualPreset('night', 'clear');
  const rainDay = computeSkyboxVisualPreset('day', 'rain');
  const rainNight = computeSkyboxVisualPreset('night', 'rain');

  assert.equal(clearDay.dayWeight, 1);
  assert.equal(clearDay.nightWeight, 0);
  assert.equal(clearDay.rainWeight, 0);
  assert.ok(clearDay.sunOpacity > 0.8 && clearDay.starOpacity === 0);

  assert.equal(clearNight.nightWeight, 1);
  assert.equal(clearNight.dayWeight, 0);
  assert.ok(clearNight.starOpacity > 0.8 && clearNight.moonOpacity > 0.8);
  assert.notEqual(clearDay.horizonHex, clearNight.horizonHex);

  assert.ok(rainDay.rainWeight >= 0.8 && rainDay.overcastWeight >= 0.6);
  assert.ok(rainDay.sunOpacity < clearDay.sunOpacity);
  assert.ok(rainDay.fogDensityMultiplier > clearDay.fogDensityMultiplier);
  assert.notEqual(rainDay.horizonHex, clearDay.horizonHex);

  assert.ok(rainNight.rainWeight >= 0.8 && rainNight.starOpacity < clearNight.starOpacity);
  assert.notEqual(rainNight.horizonHex, clearNight.horizonHex);
});

test('oncoming patrol drone advances toward player, hits standing runner, and can be cleared by sliding or lane switching', () => {
  const save = createDefaultSaveData();

  // Sliding underneath drone clears it safely
  const slideWorld = createRunnerWorld(save, 123);
  const drone = createObstacle(9101, 'drone', 0, -14, 1);
  const initialZ = drone.z;
  slideWorld.obstacles = [drone];
  queueSlide(slideWorld);
  for (let i = 0; i < 35; i++) {
    stepRunnerSimulation(slideWorld, 1 / 60);
  }
  assert.ok(drone.z > initialZ, 'oncoming drone should advance toward player');
  assert.equal(slideWorld.player.alive, true, 'sliding underneath aerial patrol drone should survive');

  // Lane-switching dodges drone cleanly
  const dodgeWorld = createRunnerWorld(save, 123);
  dodgeWorld.obstacles = [createObstacle(9102, 'drone', 0, -16, 1)];
  queueLaneSwitch(dodgeWorld, 1);
  for (let i = 0; i < 35; i++) {
    stepRunnerSimulation(dodgeWorld, 1 / 60);
  }
  assert.equal(dodgeWorld.player.alive, true);

  // Standing upright collides with drone
  const hitWorld = createRunnerWorld(save, 123);
  hitWorld.obstacles = [createObstacle(9103, 'drone', 0, -6, 1)];
  for (let i = 0; i < 25; i++) {
    stepRunnerSimulation(hitWorld, 1 / 60);
  }
  assert.equal(hitWorld.player.alive, false, 'standing upright in drone lane should collide');
});

test('computeAfterburnerIntensity stays inactive at low speeds, ramps cleanly to max speed, and zeroes when crashed', () => {
  const base = 24;
  const max = 46;
  const atBase = computeAfterburnerIntensity(base, base, max, true, false);
  const mid = computeAfterburnerIntensity(34, base, max, true, false);
  const nearMax = computeAfterburnerIntensity(42, base, max, true, false);
  const atMax = computeAfterburnerIntensity(max, base, max, true, false);
  const withBoard = computeAfterburnerIntensity(41, base, max, true, true);
  const dead = computeAfterburnerIntensity(max, base, max, false, true);

  assert.equal(atBase, 0);
  assert.equal(mid, 0, 'afterburner should only trigger near high/max speed levels');
  assert.ok(nearMax > 0.25 && nearMax < atMax);
  assert.ok(atMax >= 0.95 && atMax <= 1.0);
  assert.ok(withBoard >= nearMax * 0.7 && withBoard <= 1.0);
  assert.equal(dead, 0);
});

test('player speed launches from 0 km/h, ramps with distance up to 100 km/h, and strictly caps at 100 km/h MAX under every boost', () => {
  const footMaxMps = 100 / 3.6;

  const s0 = computeTargetSpeedForDistance(0, 0, footMaxMps, 1.0);
  const s60 = computeTargetSpeedForDistance(60, 0, footMaxMps, 1.0);
  const s350 = computeTargetSpeedForDistance(350, 0, footMaxMps, 1.0);
  const s1200 = computeTargetSpeedForDistance(1200, 0, footMaxMps, 1.0);
  const sMax = computeTargetSpeedForDistance(18000, 0, footMaxMps, 1.0);

  assert.equal(s0, 0, 'starts at 0 km/h');
  assert.ok(s60 > s0 + 10 && s60 < footMaxMps, `60m speed (${(s60 * 3.6).toFixed(1)} km/h) launches briskly`);
  assert.ok(s350 > s60, '350m speed climbs above 60m speed');
  assert.ok(s1200 > s350, '1200m speed climbs above 350m speed');
  assert.ok(sMax <= footMaxMps && sMax >= footMaxMps - 0.1, `long-run foot speed (${(sMax * 3.6).toFixed(1)} km/h) caps at 100 km/h`);

  // Live simulation launch from 0 km/h stays <= 100 km/h on foot
  const world = createRunnerWorld(createDefaultSaveData(), 2026);
  assert.equal(world.player.speed, 0);
  for (let i = 0; i < 600; i++) {
    world.player.invulnTimer = 5;
    stepRunnerSimulation(world, 1 / 60);
  }
  const footKmh = world.player.speed * 3.6;
  assert.ok(footKmh > 50 && footKmh <= 100.01, `10s foot speed (${footKmh.toFixed(1)} km/h) must stay within 0..100 km/h`);

  // Base hoverboard (Lv.1) boosts smoothly up to <= 100 km/h
  world.player.hoverboardCharges = 1;
  world.player.boardSpeedLevel = 1;
  world.pendingHoverboard = true;
  for (let i = 0; i < 180; i++) {
    world.player.invulnTimer = 5;
    stepRunnerSimulation(world, 1 / 60);
  }
  const boardLv1Kmh = world.player.speed * 3.6;
  assert.ok(boardLv1Kmh >= 85 && boardLv1Kmh <= 100.01, `Lv.1 hoverboard (${boardLv1Kmh.toFixed(1)} km/h) must stay <= 100 km/h`);

  // Maxed hoverboard (Lv.5) targets 100 km/h MAX
  world.player.boardSpeedLevel = 5;
  world.player.hoverboardTimer = 10;
  for (let i = 0; i < 180; i++) {
    world.player.invulnTimer = 5;
    stepRunnerSimulation(world, 1 / 60);
  }
  const boardLv5Kmh = world.player.speed * 3.6;
  assert.ok(boardLv5Kmh >= 97 && boardLv5Kmh <= 100.01, `Lv.5 hoverboard (${boardLv5Kmh.toFixed(1)} km/h) should target 100 km/h`);

  // Maxed hoverboard (Lv.5) + Sky Drone STILL strictly caps at 100 km/h MAX
  world.player.droneTimer = 6;
  for (let i = 0; i < 180; i++) {
    world.player.invulnTimer = 5;
    stepRunnerSimulation(world, 1 / 60);
  }
  assert.ok(world.player.speed <= footMaxMps + 0.001, `combined speed (${(world.player.speed * 3.6).toFixed(1)} km/h) must NEVER exceed 100 km/h`);
  assert.ok(world.player.speed * 3.6 >= 97, `maxed hoverboard + fly drone should ride at 100 km/h MAX`);
});

test('foot running speed increases strictly monotonically from 0 toward 100 km/h with zero drop after 50 km/h', () => {
  const world = createRunnerWorld(createDefaultSaveData(), 777);
  // Keep random zone events off so we verify the pure running speed ramp
  world.player.zoneEventCooldown = 9999;
  let prevSpeed = 0;
  let maxDrop = 0;
  for (let i = 0; i < 3600; i++) {
    world.powerUps = [];
    world.player.invulnTimer = 5;
    stepRunnerSimulation(world, 1 / 60);
    const drop = prevSpeed - world.player.speed;
    if (drop > maxDrop) maxDrop = drop;
    prevSpeed = world.player.speed;
  }
  const endKmh = world.player.speed * 3.6;
  assert.ok(maxDrop <= 0.0001, `running speed must never dip after 50 km/h (max drop: ${(maxDrop * 3.6).toFixed(4)} km/h)`);
  assert.ok(endKmh >= 92 && endKmh <= 100.01, `60s foot run should climb cleanly toward 100 km/h (got ${endKmh.toFixed(1)} km/h)`);
});

test('crossing train schedule starts strictly at 300m and tightens down to 100m with distance and difficulty', () => {
  const world = createRunnerWorld(createDefaultSaveData(), 303);
  assert.equal(world.nextCrossTrainDistance, 300, 'first crossing train spawns at 300m');

  // Classic / Chill schedule: 300m -> 200m (900m+) -> 100m (1500m+)
  assert.equal(computeCrossTrainInterval(0, 'classic'), 300);
  assert.equal(computeCrossTrainInterval(300, 'classic'), 300);
  assert.equal(computeCrossTrainInterval(900, 'classic'), 200);
  assert.equal(computeCrossTrainInterval(1500, 'classic'), 100);

  // Turbo tightens sooner
  assert.equal(computeCrossTrainInterval(300, 'turbo'), 300);
  assert.equal(computeCrossTrainInterval(600, 'turbo'), 200);
  assert.equal(computeCrossTrainInterval(1200, 'turbo'), 100);

  // Extreme / Apex tightens fastest down to 100m
  assert.equal(computeCrossTrainInterval(0, 'extreme'), 300);
  assert.equal(computeCrossTrainInterval(300, 'extreme'), 200);
  assert.equal(computeCrossTrainInterval(600, 'extreme'), 150);
  assert.equal(computeCrossTrainInterval(900, 'extreme'), 100);
});

test('crossing train collides on solid cars and allows jumping cleanly through the glowing center gap', () => {
  const crossObs = {
    id: 777,
    type: 'cross_train' as const,
    lane: 0 as const,
    z: -10,
    length: 2.55,
    width: 14.0,
    minY: 0,
    maxY: 3.35,
    speedZ: 0,
    destroyed: false,
    crossDir: 1 as const,
    gapCenterX: 0,
    gapWidth: 3.4,
    crossSpeed: 2.0,
    crossRange: 2.8,
  };

  // Solid left/right train car blocks even while jumping inside normal jump height
  const worldHitCar = createRunnerWorld(createDefaultSaveData(), 101);
  worldHitCar.obstacles = [{ ...crossObs }];
  worldHitCar.player.x = -3.2;
  worldHitCar.player.y = 1.2;
  worldHitCar.player.z = -10;
  worldHitCar.player.invulnTimer = 0;
  stepRunnerSimulation(worldHitCar, 1 / 60);
  assert.equal(worldHitCar.player.alive, false, 'solid crossing train car must crash player');

  // Inside center gap without jumping hits low coupler sill
  const worldHitSill = createRunnerWorld(createDefaultSaveData(), 102);
  worldHitSill.obstacles = [{ ...crossObs }];
  worldHitSill.player.x = 0;
  worldHitSill.player.y = 0;
  worldHitSill.player.z = -10;
  worldHitSill.player.invulnTimer = 0;
  stepRunnerSimulation(worldHitSill, 1 / 60);
  assert.equal(worldHitSill.player.alive, false, 'low coupler sill inside gap requires jumping');

  // Jumping cleanly through the center space clears safely!
  const worldClearGap = createRunnerWorld(createDefaultSaveData(), 103);
  worldClearGap.obstacles = [{ ...crossObs }];
  worldClearGap.player.x = 0;
  worldClearGap.player.y = 1.5;
  worldClearGap.player.z = -10;
  worldClearGap.player.isGrounded = false;
  worldClearGap.player.vy = 2;
  worldClearGap.player.invulnTimer = 0;
  stepRunnerSimulation(worldClearGap, 1 / 60);
  assert.equal(worldClearGap.player.alive, true, 'jumping inside crossing train center gap must clear safely');
});

test('crossing train moves slowly and strictly in one direction without bouncing back', () => {
  const world = createRunnerWorld(createDefaultSaveData(), 202);
  world.obstacles = [
    {
      id: 888,
      type: 'cross_train' as const,
      lane: 0 as const,
      z: -120,
      length: 2.55,
      width: 14.0,
      minY: 0,
      maxY: 3.35,
      speedZ: 0,
      destroyed: false,
      crossDir: 1 as const,
      gapCenterX: -2.0,
      gapWidth: 3.45,
      crossSpeed: 1.05,
      crossRange: 5.5,
    },
  ];
  let prevGap = world.obstacles[0].gapCenterX ?? 0;
  for (let i = 0; i < 600; i++) {
    world.obstacles[0].z = world.player.z - 120; // keep ahead of runner
    world.powerUps = [];
    stepRunnerSimulation(world, 1 / 60);
    const obs = world.obstacles[0];
    assert.equal(obs.crossDir, 1, 'crossDir must remain constant and never reverse');
    const curGap = obs.gapCenterX ?? 0;
    assert.ok(curGap >= prevGap - 1e-9, `gapCenterX must not reverse (${prevGap} -> ${curGap})`);
    prevGap = curGap;
  }
  assert.ok((world.obstacles[0].gapCenterX ?? 0) <= 5.5 + 1e-6);
  assert.ok((world.obstacles[0].gapCenterX ?? 0) > 2.0, 'crossing train should smoothly advance along one direction');
});

test('crossing train rockets in, brakes smoothly to an exact 3-lane stop, rotates lanes, and towers at human scale', () => {
  const world = createRunnerWorld(createDefaultSaveData(), 404);
  const stopX = -3.2; // Exact Left road lane
  world.obstacles = [
    {
      id: 901,
      type: 'cross_train' as const,
      lane: -1 as const,
      z: world.player.z - 75,
      length: 3.05,
      width: 14.0,
      minY: 0,
      maxY: 4.2,
      speedZ: 0,
      destroyed: false,
      crossDir: 1 as const,
      gapCenterX: stopX - 15.5,
      targetGapX: stopX,
      gapWidth: 3.24,
      crossMaxSpeed: 16.5,
      crossSpeed: 16.5,
      crossStopped: false,
      crossRange: 20,
    },
  ];
  let sawBrakingDecel = false;
  let prevSpd = 16.5;
  for (let i = 0; i < 300; i++) {
    world.player.invulnTimer = 5;
    stepRunnerSimulation(world, 1 / 60);
    const ct = world.obstacles[0];
    if (!ct || ct.destroyed) break;
    // keep train ahead so it doesn't despawn before checking stop state
    if (!ct.crossStopped && (ct.crossSpeed ?? 0) > 0 && (ct.crossSpeed ?? 0) < prevSpd - 0.1) {
      sawBrakingDecel = true;
    }
    prevSpd = ct.crossSpeed ?? 0;
    if (ct.crossStopped) break;
  }
  const stopped = world.obstacles[0];
  assert.equal(sawBrakingDecel, true, 'crossing train must smoothly decelerate into its stop');
  assert.equal(stopped.crossStopped, true, 'crossing train must come to a full stop');
  assert.equal(stopped.crossSpeed, 0, 'stopped train speed must be exactly 0');
  assert.ok(Math.abs((stopped.gapCenterX ?? 99) - stopX) < 1e-4, 'gap must stop dead-center on exact road lane X');

  // Verify towering real human-scale dimensions (>= 4.0m vs 1.75m player eye height)
  const crossObs = createObstacle(902, 'cross_train', 0, -50, 1);
  const metroObs = createObstacle(903, 'train', 0, -50, 1);
  assert.ok(crossObs.maxY >= 4.0, 'crossing train must tower at human scale (>= 4.0m)');
  assert.ok(metroObs.maxY >= 4.0, 'metro train must tower at human scale (>= 4.0m)');
});

test('crossing train gap keeps generous obstacle-free buffer before and after, holds oncoming traffic, and pauses drone lasers', () => {
  const crossObs = createObstacle(950, 'cross_train', 0, -100, 1);
  assert.ok(CROSS_TRAIN_CLEAR_BEFORE_M >= 25, 'approach buffer before gap must be generous');
  assert.ok(CROSS_TRAIN_CLEAR_AFTER_M >= 25, 'landing buffer after gap must be generous');

  // Cars/barriers close in front of or behind the crossing gap are rejected
  assert.equal(isOutsideCrossTrainClearZone(-86, 5.15, crossObs.z, crossObs.length), false);
  assert.equal(isOutsideCrossTrainClearZone(-115, 5.15, crossObs.z, crossObs.length), false);
  assert.equal(isOutsideCrossTrainClearZone(-100 + 38, 5.15, crossObs.z, crossObs.length), true);
  assert.equal(isOutsideCrossTrainClearZone(-100 - 38, 5.15, crossObs.z, crossObs.length), true);

  // Oncoming car behind crossing train stops at CROSS_TRAIN_CLEAR_AFTER_M instead of parking at the gap
  const world = createRunnerWorld(createDefaultSaveData(), 505);
  const cross = { ...createObstacle(951, 'cross_train', 0, -60, 1), crossStopped: true, targetGapX: 0, gapCenterX: 0, crossSpeed: 0 };
  const carBehind = createObstacle(952, 'car', 0, -102, 1.2);
  world.obstacles = [cross, carBehind];
  world.player.z = -10;
  world.player.distance = 200;
  world.droneAttackCooldown = 0;
  world.player.invulnTimer = 5;
  for (let i = 0; i < 60; i++) {
    stepRunnerSimulation(world, 1 / 60);
  }
  const expectedStopZ = cross.z - cross.length * 0.5 - carBehind.length * 0.5 - CROSS_TRAIN_CLEAR_AFTER_M;
  assert.ok(
    carBehind.z <= expectedStopZ + 1e-4,
    `oncoming car (${carBehind.z.toFixed(2)}) must stop at or before crossing landing buffer (${expectedStopZ.toFixed(2)})`,
  );
  // Drone laser stays suppressed when approaching a crossing train
  world.player.z = cross.z + 30;
  world.droneAttackCooldown = 0;
  world.droneLasers = [];
  stepRunnerSimulation(world, 1 / 60);
  assert.equal(world.droneLasers.length, 0, 'drone laser must not fire into an approaching crossing train gap');

  // Automated boom-gate barriers stay closed far ahead and lift open automatically near the crossing
  assert.equal(computeCrossingGateOpenTarget(CROSS_TRAIN_GATE_OPEN_DIST_M + 15), 0);
  assert.equal(computeCrossingGateOpenTarget(CROSS_TRAIN_GATE_OPEN_DIST_M - 5), 1);
  assert.equal(computeCrossingGateOpenTarget(0), 1);
  assert.equal(computeCrossingGateOpenTarget(-10), 1);
  assert.equal(computeCrossingGateOpenTarget(-30), 0);
});

test('crossing train spawns reliably during a normal run past 300m, preserves clear buffer, and stops on a road lane', () => {
  const world = createRunnerWorld(createDefaultSaveData(), 777);
  world.player.invulnTimer = 999;

  let spawnedCrossTrain: (typeof world.obstacles)[number] | null = null;
  for (let i = 0; i < 60 * 35; i++) {
    stepRunnerSimulation(world, 1 / 60);
    const found = world.obstacles.find((o) => !o.destroyed && o.type === 'cross_train');
    if (found) {
      spawnedCrossTrain = found;
      break;
    }
  }

  assert.ok(spawnedCrossTrain, 'crossing train must actually spawn during a normal run past 300m');
  assert.ok(
    world.nextCrossTrainDistance > Math.max(0, -spawnedCrossTrain.z),
    'nextCrossTrainDistance must advance after spawning a crossing train',
  );
  // Every other obstacle stays outside the 30m clear runway around the crossing train
  for (const other of world.obstacles) {
    if (other.id === spawnedCrossTrain.id || other.destroyed) continue;
    assert.ok(
      isOutsideCrossTrainClearZone(other.z, other.length, spawnedCrossTrain.z, spawnedCrossTrain.length),
      `obstacle ${other.type} at z=${other.z.toFixed(1)} violates clear runway around cross_train at z=${spawnedCrossTrain.z.toFixed(1)}`,
    );
  }

  // Advancing the player toward the crossing train triggers lateral entry & dead stop at targetGapX
  for (let i = 0; i < 60 * 8 && !spawnedCrossTrain.crossStopped; i++) {
    world.player.invulnTimer = 999;
    stepRunnerSimulation(world, 1 / 60);
  }
  assert.equal(spawnedCrossTrain.crossStopped, true, 'spawned crossing train must cross and stop at targetGapX');
  assert.ok(
    Math.abs((spawnedCrossTrain.gapCenterX ?? 99) - (spawnedCrossTrain.targetGapX ?? -99)) < 0.05,
    'stopped crossing train gap must align squarely with its target road lane',
  );
});

test('camera-based motion blur scales with speed and camera velocity while protecting sharp central focal zone', () => {
  const cruise = computeCameraMotionBlurParams(80, 0, 0, false, true);
  const fast = computeCameraMotionBlurParams(175, 14, -8, false, true);
  const board = computeCameraMotionBlurParams(175, 14, -8, true, true);
  const dead = computeCameraMotionBlurParams(175, 14, -8, true, false);

  assert.ok(fast.strength > cruise.strength && fast.strength <= 0.024);
  assert.ok(board.strength >= fast.strength && board.strength <= 0.024);
  assert.ok(fast.velX > 0 && fast.velX <= 0.014);
  assert.ok(fast.velY < 0 && fast.velY >= -0.012);
  assert.ok(cruise.focalRadius >= 0.30 && fast.focalRadius >= 0.30, 'central focal zone must stay protected for asset clarity');
  assert.equal(dead.strength, 0);
  assert.equal(dead.velX, 0);
  assert.equal(dead.velY, 0);
});

test('computeSceneLightingPreset dynamically shifts scene lighting intensity and color across zones, activeTimeOfDay, and activeWeather', () => {
  const downtown = DISTRICT_ZONES[0];
  const sakura = DISTRICT_ZONES[1];
  const solar = DISTRICT_ZONES[2];

  const dayClear = computeSceneLightingPreset(downtown, 'day', 'clear');
  const eveningClear = computeSceneLightingPreset(downtown, 'evening', 'clear');
  const nightClear = computeSceneLightingPreset(downtown, 'night', 'clear');

  const dayRain = computeSceneLightingPreset(downtown, 'day', 'rain');
  const dayStorm = computeSceneLightingPreset(downtown, 'day', 'storm');
  const daySnow = computeSceneLightingPreset(downtown, 'day', 'snow');
  const dayFog = computeSceneLightingPreset(downtown, 'day', 'fog');

  const sakuraDay = computeSceneLightingPreset(sakura, 'day', 'clear');
  const solarDay = computeSceneLightingPreset(solar, 'day', 'clear');

  // Time-of-Day lighting hierarchy: Day brightest key/hemi -> Evening warm mid -> Night dramatic low key + high neon/road lamps
  assert.ok(dayClear.dirIntensity > eveningClear.dirIntensity);
  assert.ok(eveningClear.dirIntensity > nightClear.dirIntensity);
  assert.ok(dayClear.hemiIntensity > nightClear.hemiIntensity);
  assert.ok(dayClear.environmentIntensity > nightClear.environmentIntensity);
  assert.ok(nightClear.neonEmissiveScale > eveningClear.neonEmissiveScale);
  assert.ok(eveningClear.neonEmissiveScale > dayClear.neonEmissiveScale);
  assert.ok(nightClear.roadLightIntensity > dayClear.roadLightIntensity);

  // Weather shifts: Storm & Rain attenuate key light and boost rim/streetlamps; Snow lifts diffuse fill; Fog dims direct key
  assert.ok(dayStorm.dirIntensity < dayRain.dirIntensity);
  assert.ok(dayRain.dirIntensity < dayClear.dirIntensity);
  assert.ok(dayStorm.rimIntensity > dayClear.rimIntensity);
  assert.ok(daySnow.hemiIntensity > dayClear.hemiIntensity);
  assert.ok(dayFog.dirIntensity < dayClear.dirIntensity);
  assert.ok(dayFog.roadLightIntensity > dayClear.roadLightIntensity);
  assert.notEqual(dayClear.hemiSkyHex, dayStorm.hemiSkyHex);
  assert.notEqual(dayClear.dirColorHex, dayFog.dirColorHex);

  // Zone reactivity: Different districts produce unique lighting color signatures under identical HUD states
  assert.notEqual(dayClear.rimColorHex, sakuraDay.rimColorHex);
  assert.notEqual(dayClear.hemiSkyHex, sakuraDay.hemiSkyHex);
  assert.notEqual(dayClear.dirColorHex, solarDay.dirColorHex);
});

test('procedural metro Neon Gates and Red Traffic Signals follow staggered periodic cadence and active-zone colors', () => {
  // Neon Gates spawn periodically on positive even track segments (every 64m), never overlapping segment 0 start
  assert.equal(shouldPlaceNeonGate(0), false);
  assert.equal(shouldPlaceNeonGate(1), false);
  assert.equal(shouldPlaceNeonGate(2), true);
  assert.equal(shouldPlaceNeonGate(3), false);
  assert.equal(shouldPlaceNeonGate(4), true);
  assert.equal(shouldPlaceNeonGate(6), true);

  // Roadside Red Traffic Signals spawn staggered on odd segments and alternate right (+1) and left (-1) curbs
  assert.equal(shouldPlaceTrafficSignal(0), false);
  assert.equal(shouldPlaceTrafficSignal(1), true);
  assert.equal(shouldPlaceTrafficSignal(2), false);
  assert.equal(shouldPlaceTrafficSignal(3), true);
  assert.equal(shouldPlaceTrafficSignal(5), true);
  assert.equal(getTrafficSignalSide(1), 1);
  assert.equal(getTrafficSignalSide(3), -1);
  assert.equal(getTrafficSignalSide(5), 1);
  assert.equal(getTrafficSignalSide(7), -1);

  // Active-zone Neon Gate color palette reflects each district zone's accent colors and scales with time/weather
  const palettes = DISTRICT_ZONES.map((z) => computeNeonGateZonePalette(z, 'night', 'clear'));
  const distinctPrimaries = new Set(palettes.map((p) => p.primaryHex));
  assert.equal(distinctPrimaries.size, DISTRICT_ZONES.length);
  for (let i = 0; i < DISTRICT_ZONES.length; i++) {
    assert.equal(palettes[i].primaryHex, DISTRICT_ZONES[i].accentHex);
    assert.equal(palettes[i].secondaryHex, DISTRICT_ZONES[i].secondaryAccentHex);
  }

  const cyberDay = computeNeonGateZonePalette(DISTRICT_ZONES[0], 'day', 'clear');
  const cyberEvening = computeNeonGateZonePalette(DISTRICT_ZONES[0], 'evening', 'clear');
  const cyberNight = computeNeonGateZonePalette(DISTRICT_ZONES[0], 'night', 'clear');
  const cyberNightStorm = computeNeonGateZonePalette(DISTRICT_ZONES[0], 'night', 'storm');
  assert.ok(cyberNight.emissiveIntensity > cyberEvening.emissiveIntensity);
  assert.ok(cyberEvening.emissiveIntensity > cyberDay.emissiveIntensity);
  assert.ok(cyberNightStorm.emissiveIntensity > cyberNight.emissiveIntensity);
});

test('traffic signals switch from rhythmic red_blink to urgent amber_caution in high-speed tunnel rush', () => {
  const cruiseLit = computeTrafficSignalState(72, 0.1);
  const cruiseOff = computeTrafficSignalState(72, 0.45);
  const cruiseNextPulse = computeTrafficSignalState(72, 0.7);
  assert.equal(cruiseLit.mode, 'red_blink');
  assert.equal(cruiseLit.isLit, true);
  assert.equal(cruiseLit.amberFactor, 0);
  assert.equal(cruiseLit.redFactor, 1.0);
  assert.equal(cruiseOff.isLit, false);
  assert.ok(cruiseOff.redFactor > 0.3 && cruiseOff.redFactor < 1.0);
  assert.ok(cruiseNextPulse.pulseIndex > cruiseLit.pulseIndex);

  const rushLit = computeTrafficSignalState(TUNNEL_RUSH_SPEED_KMH + 8, 0.05);
  const rushOff = computeTrafficSignalState(TUNNEL_RUSH_SPEED_KMH + 8, 0.28);
  assert.equal(rushLit.mode, 'amber_caution');
  assert.ok(rushLit.blinkHz > cruiseLit.blinkHz);
  assert.equal(rushLit.redFactor, 0);
  assert.equal(rushLit.amberFactor, 1.0);
  assert.equal(rushOff.isLit, false);
  assert.ok(rushOff.amberFactor < 0.25);
});

test('tunnel volumetric fog densifies smoothly during high-speed tunnel rush and hazard warning lights detect danger', () => {
  const calmOpen = computeTunnelVolumetricFogParams(0.0022, 70, 0);
  const calmInTunnel = computeTunnelVolumetricFogParams(0.0022, 70, 1);
  const rushInTunnel = computeTunnelVolumetricFogParams(0.0022, 118, 1);

  assert.equal(calmOpen.tunnelRushFactor, 0);
  assert.ok(calmInTunnel.sceneFogDensity > calmOpen.sceneFogDensity);
  assert.ok(rushInTunnel.sceneFogDensity > calmInTunnel.sceneFogDensity);
  assert.ok(rushInTunnel.mistOpacity > calmInTunnel.mistOpacity);
  assert.ok(rushInTunnel.mistDensityUniform > calmInTunnel.mistDensityUniform);
  assert.ok(rushInTunnel.sceneFogDensity <= 0.0062);

  // Hazard warning lights activate on narrowing tunnel segments or overlapping obstacle sets
  assert.equal(computeHazardWarningActive(-100, 36, false, [-20, -240]), false);
  assert.equal(computeHazardWarningActive(-100, 36, true, []), true);
  assert.equal(computeHazardWarningActive(-100, 36, false, [-112]), true);
});

test('track surface brush detects rail scraping, power-sliding, and close vehicle grazes for scrap metal sparks', () => {
  const basePlayer = {
    x: 0,
    y: 0,
    z: -100,
    speed: 28,
    alive: true,
    isGrounded: true,
    isSliding: false,
    hoverboardTimer: 0,
  };

  // Clear center lane: no brushing
  const none = detectTrackSurfaceBrush(basePlayer, []);
  assert.equal(none.brushing, false);
  assert.equal(none.source, 'none');

  // Outer track curb/rail brush at speed
  const rail = detectTrackSurfaceBrush({ ...basePlayer, x: laneToX(1) }, []);
  assert.equal(rail.brushing, true);
  assert.equal(rail.source, 'rail');
  assert.equal(rail.side, 1);
  assert.ok(rail.intensity > 0.4);

  // Power-slide scraping asphalt
  const slide = detectTrackSurfaceBrush({ ...basePlayer, isSliding: true }, []);
  assert.equal(slide.brushing, true);
  assert.equal(slide.source, 'slide');
  assert.ok(slide.intensity > 0.5);

  // Close graze beside adjacent vehicle/obstacle
  const graze = detectTrackSurfaceBrush(basePlayer, [
    { lane: 1, z: -100, length: 6, destroyed: false },
  ]);
  assert.equal(graze.brushing, true);
  assert.equal(graze.source, 'graze');
  assert.equal(graze.side, 1);

  // Dead player never emits brush sparks
  const dead = detectTrackSurfaceBrush({ ...basePlayer, x: laneToX(1), alive: false }, []);
  assert.equal(dead.brushing, false);
});

test('Three.js Box3 player bounding box updates accurately for lane X, jump elevation, and slide posture', () => {
  const standBox = computePlayerBoundingBox({ x: 0, y: 0, z: -10, isSliding: false }, new THREE.Box3());
  assert.ok(Math.abs(standBox.min.y - 0) < 1e-6);
  assert.ok(Math.abs(standBox.max.y - COLLISION_PLAYER_STAND_HEIGHT) < 1e-6);

  const slideBox = computePlayerBoundingBox({ x: laneToX(-1), y: 0, z: -10, isSliding: true }, new THREE.Box3());
  assert.ok(Math.abs(slideBox.min.y - 0) < 1e-6);
  assert.ok(Math.abs(slideBox.max.y - COLLISION_PLAYER_SLIDE_HEIGHT) < 1e-6);
  assert.ok(slideBox.max.y < standBox.max.y);

  const jumpBox = computePlayerBoundingBox({ x: laneToX(1), y: 2.1, z: -10, isSliding: false }, new THREE.Box3());
  assert.ok(Math.abs(jumpBox.min.y - 2.1) < 1e-6);
  assert.ok(Math.abs(jumpBox.max.y - (2.1 + COLLISION_PLAYER_STAND_HEIGHT)) < 1e-6);
});

test('Three.js Box3 obstacle collision respects lane, jump height over low barriers, and slide under high barriers', () => {
  const lowBarrier = createObstacle(9501, 'low_barrier', 0, -20, 1);
  const highBarrier = createObstacle(9502, 'high_barrier', 0, -35, 1);
  const lowBox = computeObstacleBoundingBox(lowBarrier);
  assert.ok(lowBox.max.y > 0.8 && lowBox.min.y === 0);

  // Adjacent lane avoids collision
  const adj = detectObstacleCollisionBox3(
    { x: laneToX(1), y: 0, z: -20, isSliding: false },
    [lowBarrier],
  );
  assert.equal(adj.hit, false);
  assert.equal(adj.obstacle, null);

  // Standing in same lane hits low barrier
  const hitLow = detectObstacleCollisionBox3(
    { x: 0, y: 0, z: -20, isSliding: false },
    [lowBarrier],
  );
  assert.equal(hitLow.hit, true);
  assert.equal(hitLow.obstacle?.id, 9501);

  // Jumping above low barrier clears it
  const clearedLow = detectObstacleCollisionBox3(
    { x: 0, y: lowBarrier.maxY + 0.15, z: -20, isSliding: false },
    [lowBarrier],
  );
  assert.equal(clearedLow.hit, false);

  // Standing hits high barrier, sliding clears high barrier
  const hitHigh = detectObstacleCollisionBox3(
    { x: 0, y: 0, z: -35, isSliding: false },
    [highBarrier],
  );
  assert.equal(hitHigh.hit, true);
  assert.equal(hitHigh.obstacle?.id, 9502);

  const clearedHigh = detectObstacleCollisionBox3(
    { x: 0, y: 0, z: -35, isSliding: true },
    [highBarrier],
  );
  assert.equal(clearedHigh.hit, false);
});

test('Three.js Box3 coin & power-up detectors trigger pickups, increment score/coins, and crash sets impact trauma', () => {
  const coins = [
    { id: 1, lane: 0 as const, x: 0, y: 1.0, z: -12, collected: false, magnetized: false },
    { id: 2, lane: 1 as const, x: laneToX(1), y: 1.0, z: -12, collected: false, magnetized: false },
    { id: 3, lane: 0 as const, x: 0, y: 1.0, z: -12, collected: true, magnetized: false },
  ];
  const scratch: number[] = [];
  const count = detectCoinPickupsBox3(
    { x: 0, y: 0, z: -12, isSliding: false },
    coins,
    scratch,
  );
  assert.equal(count, 1);
  assert.deepEqual(scratch, [0]);

  const powerUps = [
    { id: 10, type: 'magnet' as const, lane: -1 as const, y: 1.1, z: -15, collected: false },
    { id: 11, type: 'multiplier' as const, lane: 1 as const, y: 1.1, z: -40, collected: false },
  ];
  const puScratch: number[] = [];
  const puCount = detectPowerUpPickupsBox3(
    { x: laneToX(-1), y: 0, z: -15, isSliding: false },
    powerUps,
    puScratch,
  );
  assert.equal(puCount, 1);
  assert.deepEqual(puScratch, [0]);

  // Verify live simulation integrates Box3 coin pickup -> score + coin increment and Box3 crash -> trauma spike
  const world = createRunnerWorld(createDefaultSaveData(), 303);
  world.obstacles = [];
  world.coins = [
    { id: 99, lane: 0, x: 0, y: 1.0, z: -1.2, collected: false, magnetized: false },
  ];
  const scoreBefore = world.player.score;
  let pickedUp = 0;
  for (let i = 0; i < 10; i++) {
    const ev = stepRunnerSimulation(world, 1 / 60);
    pickedUp += ev.coinsCollected;
  }
  assert.equal(pickedUp, 1);
  assert.equal(world.player.runCoins, 1);
  assert.ok(world.player.score >= scoreBefore + 15, 'coin pickup should increment score');

  world.obstacles = [createObstacle(9600, 'low_barrier', 0, world.player.z - 1.5, 1)];
  let crashed = false;
  for (let i = 0; i < 15; i++) {
    const ev = stepRunnerSimulation(world, 1 / 60);
    if (ev.crashed) {
      crashed = true;
      break;
    }
  }
  assert.equal(crashed, true);
  assert.equal(world.player.alive, false);
  assert.ok(world.player.trauma >= 0.9, 'obstacle collision should trigger full impact trauma for screen shake');
});

test('jump and slide timings are realistic and athletic while preserving full obstacle clearance', () => {
  assert.ok(
    SLIDE_DURATION >= 0.62 && SLIDE_DURATION <= 0.78,
    `SLIDE_DURATION (${SLIDE_DURATION}) should feel like a realistic athletic hip-slide (0.62s..0.78s)`,
  );

  // Measure full jump airtime from takeoff to landing (realistic parkour leap ~0.64s..0.80s)
  const world = createRunnerWorld(createDefaultSaveData(), 777);
  world.obstacles = [];
  queueJump(world);
  let airtime = 0;
  let maxY = 0;
  let landed = false;
  for (let i = 0; i < 75; i++) {
    const ev = stepRunnerSimulation(world, 1 / 60);
    if (!world.player.isGrounded) {
      airtime += 1 / 60;
      maxY = Math.max(maxY, world.player.y);
    }
    if (ev.landed) {
      landed = true;
      break;
    }
  }
  assert.equal(landed, true, 'realistic jump should land cleanly within 1.25s');
  assert.ok(airtime >= 0.62 && airtime <= 0.80, `jump airtime (${airtime.toFixed(3)}s) should feel realistic and athletic`);
  assert.ok(maxY >= 2.2, `jump peak (${maxY.toFixed(2)}m) should comfortably clear low barriers and cars`);
});

test('jumping over a low road barrier triggers difficulty-adaptive parkour hand-grab vault with authentic camera motion', () => {
  // Verify difficulty-based vault styles
  const chillEven = resolveVaultProfileForDifficulty('chill', 2);
  const classicOdd = resolveVaultProfileForDifficulty('classic', 3);
  const turboVault = resolveVaultProfileForDifficulty('turbo', 4);
  const extremeVault = resolveVaultProfileForDifficulty('extreme', 5);

  assert.equal(chillEven.style, 'speed_right');
  assert.equal(classicOdd.style, 'speed_left');
  assert.equal(turboVault.style, 'kong');
  assert.equal(extremeVault.style, 'dash_vault');
  assert.ok(extremeVault.speedBoost > chillEven.speedBoost);

  // Verify live simulation triggers a hand-grab barrier vault on low_barrier and clears it cleanly
  const world = createRunnerWorld(createDefaultSaveData(), 808);
  world.player.difficulty = 'turbo';
  const barrier = createObstacle(9801, 'low_barrier', 0, -2.8, 1);
  world.obstacles = [barrier];

  const found = findVaultableLowBarrier(world.player, world.obstacles);
  assert.equal(found?.id, 9801);

  const speedBefore = world.player.speed;
  queueJump(world);
  let vaulted = false;
  let vaultStyle = 'none';
  let sawVaultCameraDip = false;
  for (let i = 0; i < 36; i++) {
    const ev = stepRunnerSimulation(world, 1 / 60);
    if (ev.vaulted) {
      vaulted = true;
      vaultStyle = ev.vaultStyle;
    }
    if (world.player.vaultTimer > 0) {
      const cam = getSprintCameraMotion(world.player, i / 60, 0);
      if (Math.abs(cam.pitchOffset) > 0.005) {
        sawVaultCameraDip = true;
      }
    }
  }

  assert.equal(vaulted, true, 'jumping near low_barrier should trigger parkour hand-grab vault');
  assert.equal(vaultStyle, 'kong', 'turbo difficulty should perform two-hand kong vault');
  assert.equal(world.player.alive, true, 'player should cleanly vault over the low barrier');
  assert.ok(world.player.speed >= speedBefore + 0.5, 'vault push-off should provide forward momentum surge');
  assert.equal(sawVaultCameraDip, true, 'vaulting should impart realistic parkour pitch/push-off camera feel');
});

test('riding hoverboard visibly increases runner speed and scales with shop boardSpeedLevel upgrade', () => {
  const lv1Save = { ...createDefaultSaveData(), boardSpeedLevel: 1 };
  const lv5Save = { ...createDefaultSaveData(), boardSpeedLevel: 5 };

  const footWorld = createRunnerWorld(lv1Save, 404);
  const boardLv1World = createRunnerWorld(lv1Save, 404);
  const boardLv5World = createRunnerWorld(lv5Save, 404);
  footWorld.obstacles = [];
  boardLv1World.obstacles = [];
  boardLv5World.obstacles = [];

  queueHoverboard(boardLv1World);
  queueHoverboard(boardLv5World);

  for (let i = 0; i < 60; i++) {
    stepRunnerSimulation(footWorld, 1 / 60);
    stepRunnerSimulation(boardLv1World, 1 / 60);
    stepRunnerSimulation(boardLv5World, 1 / 60);
  }

  assert.ok(
    boardLv1World.player.speed > footWorld.player.speed * 1.12,
    `Lv1 hoverboard speed (${boardLv1World.player.speed.toFixed(2)}) should significantly exceed on-foot speed (${footWorld.player.speed.toFixed(2)})`,
  );
  assert.ok(
    boardLv5World.player.speed > boardLv1World.player.speed * 1.12,
    `Lv5 upgraded hoverboard speed (${boardLv5World.player.speed.toFixed(2)}) should exceed Lv1 hoverboard speed (${boardLv1World.player.speed.toFixed(2)})`,
  );
});

test('human jump, athletic hip-slide, and high-speed sprint camera shake deliver realistic biomechanical motion', () => {
  const world = createRunnerWorld(createDefaultSaveData(), 909);
  world.obstacles = [];

  // 1. High-speed sprint produces realistic micro-shake & biomechanical stride bounce
  world.player.speed = 36;
  const sprintCam = getSprintCameraMotion(world.player, 1.25, 1.0);
  assert.ok(Math.abs(sprintCam.shakeX) > 0 || Math.abs(sprintCam.shakeY) > 0);
  assert.ok(Math.abs(sprintCam.shakeRoll) > 0);

  // 2. Athletic hip-slide imparts hip-side roll & forward sightline pitch
  queueSlide(world);
  for (let i = 0; i < 8; i++) {
    stepRunnerSimulation(world, 1 / 60);
  }
  const slideCam = getSprintCameraMotion(world.player, 1.5, 1.0);
  assert.ok(Math.abs(slideCam.rollOffset) > 0.04, 'athletic hip-slide should roll camera naturally');
  assert.ok(slideCam.pitchOffset > 0.02, 'athletic slide should keep forward sightline chin-up pitch');

  // 3. Human jump takeoff -> landing produces alternating jumpSide and grounded landing compression pitch kick
  const jumpWorld = createRunnerWorld(createDefaultSaveData(), 910);
  jumpWorld.obstacles = [];
  const firstJumpSide = jumpWorld.player.jumpSide;
  queueJump(jumpWorld);
  let sawLandingPitchKick = false;
  for (let i = 0; i < 60; i++) {
    const ev = stepRunnerSimulation(jumpWorld, 1 / 60);
    if (ev.landed) {
      assert.ok(jumpWorld.player.landingPitchKick > 0.02, 'touchdown should trigger realistic knee-absorption pitch kick');
      sawLandingPitchKick = true;
      break;
    }
  }
  assert.equal(sawLandingPitchKick, true);
  assert.notEqual(jumpWorld.player.jumpSide, firstJumpSide, 'consecutive jumps should alternate takeoff leg drive');
});

test('road difficulty ramps strictly across distance (independent of level) while always keeping a fair clearable path', () => {
  const startIntensity = computeRoadDifficultyIntensity(0, 1);
  const midIntensity = computeRoadDifficultyIntensity(400, 1);
  const lateIntensity = computeRoadDifficultyIntensity(1000, 1);
  const proIntensity = computeRoadDifficultyIntensity(400, 10);

  assert.equal(startIntensity, 0);
  assert.ok(midIntensity > startIntensity && lateIntensity > midIntensity);
  assert.equal(proIntensity, midIntensity, 'runner level must not alter distance-based road difficulty intensity');
  assert.ok(lateIntensity <= 1 && proIntensity <= 1);

  // Run 1200 frames (~500m+) and verify we never spawn 3 full-height vehicles at the exact same Z slice
  const world = createRunnerWorld({ ...createDefaultSaveData(), totalDistance: 60_000 }, 2026);
  let sawTripleLaneActionGate = false;
  for (let step = 0; step < 1200; step++) {
    world.player.invulnTimer = 5;
    stepRunnerSimulation(world, 1 / 60);

    // Check every obstacle Z-slice (within 2.0m) has at most 2 non-hurdle full blockers
    for (const obs of world.obstacles) {
      if (obs.destroyed) continue;
      const nearbyFullBlockers = new Set<number>();
      const nearbyAllLanes = new Set<number>();
      for (const other of world.obstacles) {
        if (other.destroyed) continue;
        if (Math.abs(other.z - obs.z) <= 2.0) {
          nearbyAllLanes.add(other.lane);
          if (other.type !== 'low_barrier' && other.type !== 'high_barrier') {
            nearbyFullBlockers.add(other.lane);
          }
        }
      }
      assert.ok(
        nearbyFullBlockers.size <= 2,
        `Unfair 3-lane full vehicle wall detected at z=${obs.z.toFixed(1)}`,
      );
      if (nearbyAllLanes.size === 3 && nearbyFullBlockers.size <= 2) {
        sawTripleLaneActionGate = true;
      }
    }
  }
  assert.equal(sawTripleLaneActionGate, true, 'road difficulty should spawn fair triple-lane parkour action gates');
});

test('random Zone Events trigger during runs, avoid back-to-back repeats, boost speed in Cyber-Storm, and flood coins in Neon-Leak', () => {
  // 1. Random picker never repeats previous event and covers all Zone Event types
  for (const prev of ZONE_EVENT_ORDER) {
    for (const r of [0, 0.25, 0.5, 0.75, 0.99]) {
      const picked = pickRandomZoneEvent(r, prev);
      assert.notEqual(picked, prev, `pickRandomZoneEvent should not immediately repeat ${prev}`);
      assert.ok(getZoneEventConfig(picked), 'picked event should have valid config');
    }
  }

  // 2. Natural random trigger & clean expiration during a sustained run
  const runWorld = createRunnerWorld(createDefaultSaveData(), 777);
  let startedCount = 0;
  let endedCount = 0;
  let sawSpeedSurge = false;
  for (let i = 0; i < 2400; i++) {
    runWorld.player.invulnTimer = 5;
    const ev = stepRunnerSimulation(runWorld, 1 / 60);
    if (ev.zoneEventStarted) startedCount += 1;
    if (ev.zoneEventEnded) endedCount += 1;
    if (ev.speedSurgeTriggered) sawSpeedSurge = true;
  }
  assert.ok(startedCount >= 1, 'a random Zone Event should automatically trigger during a run');
  assert.ok(endedCount >= 1, 'an active Zone Event should cleanly expire after its duration');
  assert.equal(sawSpeedSurge, true, 'speed surge audio/effect flag should fire on Zone Event or speed tier increase');

  // 3. Cyber-Storm boosts player speed significantly and overrides activeWeather to storm
  const baseWorld = createRunnerWorld(createDefaultSaveData(), 512);
  const stormWorld = createRunnerWorld(createDefaultSaveData(), 512);
  baseWorld.obstacles = [];
  stormWorld.obstacles = [];
  baseWorld.player.zoneEventCooldown = 999;
  triggerZoneEvent(stormWorld, 'cyber_storm');

  for (let i = 0; i < 90; i++) {
    stepRunnerSimulation(baseWorld, 1 / 60);
    stepRunnerSimulation(stormWorld, 1 / 60);
  }
  assert.ok(
    stormWorld.player.speed > baseWorld.player.speed * 1.16,
    `Cyber-Storm speed (${stormWorld.player.speed.toFixed(2)}) should significantly exceed baseline (${baseWorld.player.speed.toFixed(2)})`,
  );
  const stormHud = extractHUDState(stormWorld.player);
  assert.equal(stormHud.activeZoneEvent?.id, 'cyber_storm');
  assert.equal(stormHud.activeWeather, 'storm');

  // 4. Neon-Leak spawns dramatically more coins than normal baseline
  const normalCoinWorld = createRunnerWorld(createDefaultSaveData(), 808);
  const neonLeakWorld = createRunnerWorld(createDefaultSaveData(), 808);
  normalCoinWorld.player.zoneEventCooldown = 999;
  triggerZoneEvent(neonLeakWorld, 'neon_leak');

  const normalCoinIds = new Set<number>();
  const neonCoinIds = new Set<number>();
  for (let i = 0; i < 300; i++) {
    normalCoinWorld.player.invulnTimer = 5;
    neonLeakWorld.player.invulnTimer = 5;
    stepRunnerSimulation(normalCoinWorld, 1 / 60);
    stepRunnerSimulation(neonLeakWorld, 1 / 60);
    for (const c of normalCoinWorld.coins) normalCoinIds.add(c.id);
    for (const c of neonLeakWorld.coins) neonCoinIds.add(c.id);
  }
  assert.ok(
    neonCoinIds.size > normalCoinIds.size * 1.6,
    `Neon-Leak spawned coins (${neonCoinIds.size}) should far exceed normal baseline (${normalCoinIds.size})`,
  );
  const neonHud = extractHUDState(neonLeakWorld.player);
  assert.equal(neonHud.activeZoneEvent?.id, 'neon_leak');
});

test('overhead tactical drone lasers spawn at distance, lock on, fire, always leave a safe lane, and interact with hoverboard shield', () => {
  // 1. Natural drone laser spawning & safe-lane guarantee
  const runWorld = createRunnerWorld({ ...createDefaultSaveData(), totalDistance: 80_000 }, 2027);
  let sawLaserWarning = false;
  let sawLaserFired = false;
  for (let i = 0; i < 900; i++) {
    runWorld.player.invulnTimer = 5;
    const ev = stepRunnerSimulation(runWorld, 1 / 60);
    if (ev.droneLaserWarning) sawLaserWarning = true;
    if (ev.droneLaserFired) sawLaserFired = true;
    const activeDrones = runWorld.droneLasers.filter(
      (d) => d.phase === 'locking' || d.phase === 'firing',
    );
    const activeLanes = new Set(activeDrones.map((d) => d.lane));
    assert.ok(activeLanes.size <= 2, 'overhead drone lasers must always leave at least one safe escape lane');
    for (const drone of activeDrones) {
      assert.ok(
        drone.y >= 2.5 && drone.y <= 4.1,
        `overhead attack drone altitude (${drone.y}) must remain clearly visible below the top HUD`,
      );
    }
  }
  assert.equal(sawLaserWarning, true, 'overhead tactical drones should trigger warning lock-on during runs');
  assert.equal(sawLaserFired, true, 'locked-on overhead drones should transition into firing laser beam');

  // 2. Dodging to an adjacent lane survives a firing drone laser beam cleanly
  const dodgeWorld = createRunnerWorld(createDefaultSaveData(), 707);
  dodgeWorld.obstacles = [];
  dodgeWorld.droneLasers = [
    {
      id: 9901,
      lane: 0,
      x: laneToX(0),
      y: 4.35,
      z: dodgeWorld.player.z - 12,
      phase: 'firing',
      phaseTimer: 0.65,
      lockDuration: 0.9,
      fireDuration: 0.65,
      beamLength: 8.5,
      hitConsumed: false,
    },
  ];
  queueLaneSwitch(dodgeWorld, 1);
  for (let i = 0; i < 35; i++) {
    stepRunnerSimulation(dodgeWorld, 1 / 60);
  }
  assert.equal(dodgeWorld.player.alive, true, 'switching out of laser lane should dodge the beam');

  // 3. Standing directly in an active firing laser beam triggers shield save or lethal crash
  const shieldWorld = createRunnerWorld(createDefaultSaveData(), 708);
  shieldWorld.obstacles = [];
  queueHoverboard(shieldWorld);
  shieldWorld.droneLasers = [
    {
      id: 9902,
      lane: 0,
      x: laneToX(0),
      y: 4.35,
      z: shieldWorld.player.z - 0.5,
      phase: 'firing',
      phaseTimer: 0.5,
      lockDuration: 0.9,
      fireDuration: 0.65,
      beamLength: 8.5,
      hitConsumed: false,
    },
  ];
  const shieldEv = stepRunnerSimulation(shieldWorld, 1 / 60);
  assert.equal(shieldEv.shieldSavedCrash, true, 'hoverboard shield should absorb an overhead drone laser strike');
  assert.equal(shieldWorld.player.alive, true);

  const lethalWorld = createRunnerWorld(createDefaultSaveData(), 709);
  lethalWorld.obstacles = [];
  lethalWorld.droneLasers = [
    {
      id: 9903,
      lane: 0,
      x: laneToX(0),
      y: 4.35,
      z: lethalWorld.player.z - 0.5,
      phase: 'firing',
      phaseTimer: 0.5,
      lockDuration: 0.9,
      fireDuration: 0.65,
      beamLength: 8.5,
      hitConsumed: false,
    },
  ];
  const lethalEv = stepRunnerSimulation(lethalWorld, 1 / 60);
  assert.equal(lethalEv.crashed, true, 'unshielded runner hit by firing drone laser should crash');
  assert.equal(lethalWorld.player.alive, false);
});

test('real athletic jump triggers takeoff spring impulse and slide exit triggers push-up recovery timer', () => {
  const world = createRunnerWorld(createDefaultSaveData(), 412);
  world.obstacles = [];
  queueJump(world);
  stepRunnerSimulation(world, 1 / 60);
  assert.ok(world.player.jumpTakeoffImpulse > 0.5, 'jump takeoff should populate jumpTakeoffImpulse');

  // Land and perform slide, verify slideRecoveryTimer engages on slide exit
  for (let i = 0; i < 60; i++) {
    stepRunnerSimulation(world, 1 / 60);
  }
  assert.equal(world.player.isGrounded, true);
  queueSlide(world);
  let sawSlideRecovery = false;
  for (let i = 0; i < 65; i++) {
    stepRunnerSimulation(world, 1 / 60);
    if (!world.player.isSliding && world.player.slideRecoveryTimer > 0.05) {
      sawSlideRecovery = true;
      break;
    }
  }
  assert.equal(sawSlideRecovery, true, 'exiting a slide should trigger athletic push-up slideRecoveryTimer');
});

test('rapid double-swipe lane queue, slide-to-jump spring cancel, and fast-fall slam landingImpact work smoothly', () => {
  // 1. Rapid double-swipe from left (-1) to right (+1) via laneQueue never drops the second swipe
  const laneWorld = createRunnerWorld(createDefaultSaveData(), 501);
  laneWorld.obstacles = [];
  laneWorld.player.lane = -1;
  laneWorld.player.targetLane = -1;
  laneWorld.player.x = laneToX(-1);
  queueLaneSwitch(laneWorld, 1);
  queueLaneSwitch(laneWorld, 1);
  stepRunnerSimulation(laneWorld, 1 / 60);
  assert.equal(laneWorld.player.targetLane, 0, 'first queued swipe shifts from left to center');
  stepRunnerSimulation(laneWorld, 1 / 60);
  assert.equal(laneWorld.player.targetLane, 1, 'second queued swipe shifts from center to right without dropping');

  // 2. Jumping out of a ground slide cancels slide with athletic spring pop & forward burst
  const comboWorld = createRunnerWorld(createDefaultSaveData(), 502);
  comboWorld.obstacles = [];
  queueSlide(comboWorld);
  stepRunnerSimulation(comboWorld, 1 / 60);
  assert.equal(comboWorld.player.isSliding, true);
  const speedWhileSliding = comboWorld.player.speed;
  queueJump(comboWorld);
  const jumpEv = stepRunnerSimulation(comboWorld, 1 / 60);
  assert.equal(jumpEv.jumped, true);
  assert.equal(comboWorld.player.isSliding, false);
  assert.ok(comboWorld.player.speed > speedWhileSliding, 'slide-to-jump cancel should add athletic forward momentum');
  assert.ok(comboWorld.player.jumpTakeoffImpulse > 1.0, 'slide-to-jump cancel should amplify takeoff spring impulse');

  // 3. Mid-air fast-fall slam from jump height emits fastFell event and produces stronger landingImpact on touchdown
  for (let i = 0; i < 8; i++) {
    stepRunnerSimulation(comboWorld, 1 / 60);
  }
  assert.ok(comboWorld.player.y > 1.0, 'runner should be cleanly mid-air before fast-fall dive');
  queueSlide(comboWorld);
  const diveEv = stepRunnerSimulation(comboWorld, 1 / 60);
  assert.equal(diveEv.fastFell, true, 'mid-air slide input should trigger aerodynamic fast-fall dive');
  let landImpact = diveEv.landed ? diveEv.landingImpact : 0;
  for (let i = 0; i < 40 && landImpact === 0; i++) {
    const ev = stepRunnerSimulation(comboWorld, 1 / 60);
    if (ev.landed) {
      landImpact = ev.landingImpact;
      break;
    }
  }
  assert.ok(landImpact >= 0.9, `fast-fall slam landingImpact (${landImpact.toFixed(2)}) should reflect high-energy touchdown`);
});

test('collectible fly drone lifts runner high above city bridges, spawns sky coins/magnets & oncoming flying cars, and crashes on collision', () => {
  const world = createRunnerWorld(createDefaultSaveData(), 777);
  world.obstacles = [];
  world.coins = [];
  world.powerUps = [
    {
      id: 9001,
      type: 'drone',
      lane: 0,
      y: 1.25,
      z: world.player.z - 0.5,
      collected: false,
    },
  ];

  // Collect the Fly Drone pickup on track
  const pickupEvents = stepRunnerSimulation(world, 1 / 60);
  assert.equal(pickupEvents.droneActivated, true, 'collecting fly drone should emit droneActivated');
  assert.ok(pickupEvents.powerUpsCollected.includes('drone'));
  assert.ok(world.player.droneTimer > 8.0, 'fly drone should activate multi-second aerial flight');
  assert.ok(
    world.coins.some((c) => c.y >= 18),
    'collecting fly drone should spawn sky coin ribbons at flight altitude',
  );
  assert.ok(
    world.powerUps.some((pu) => pu.type === 'magnet' && pu.y >= 18),
    'collecting fly drone should spawn a sky Magnet pickup at flight altitude',
  );
  assert.ok(world.skyCars.length >= 1, 'collecting fly drone should spawn oncoming flying car traffic');

  // Advance ~1.4s so the player climbs smoothly to sky flight altitude (~22m above city bridges)
  for (let i = 0; i < 85; i++) {
    world.skyCars = [];
    stepRunnerSimulation(world, 1 / 60);
  }
  assert.ok(
    world.player.y >= 18,
    `fly drone altitude (${world.player.y.toFixed(1)}m) should soar high above bridges`,
  );

  // Ground obstacle directly below player must be safely cleared overhead
  world.obstacles = [
    {
      id: 9002,
      type: 'car',
      lane: 0,
      z: world.player.z - 0.4,
      length: 4.2,
      width: 1.9,
      minY: 0,
      maxY: 1.6,
      speedZ: 0,
      destroyed: false,
    },
  ];
  const groundCheck = stepRunnerSimulation(world, 1 / 60);
  assert.equal(groundCheck.crashed, false, 'flying runner must soar safely over street traffic');

  // Verify HUD snapshot reports active Fly Drone state before crash
  const hud = extractHUDState(world.player, 'auto', 'auto', 0, new Date(), undefined, 0, [
    {
      id: 9100,
      lane: 1,
      x: 3.2,
      y: world.player.y,
      z: world.player.z - 28,
      speedZ: 20,
      width: 2.1,
      height: 1.2,
      length: 4.5,
      variantIndex: 1,
      destroyed: false,
    },
  ]);
  assert.equal(hud.droneActive, true);
  assert.ok(hud.droneRemaining > 0 && hud.droneMax >= 8.0);
  assert.ok(hud.droneAltitudeM >= 18);
  assert.equal(hud.droneWarningLane, 1);

  // Oncoming flying car in the player's sky lane MUST trigger Game Over!
  world.player.invulnTimer = 0;
  world.skyCars = [
    {
      id: 9101,
      lane: 0,
      x: world.player.x,
      y: world.player.y,
      z: world.player.z - 0.4,
      speedZ: 20,
      width: 2.1,
      height: 1.2,
      length: 4.5,
      variantIndex: 0,
      destroyed: false,
    },
  ];
  const crashEvents = stepRunnerSimulation(world, 1 / 60);
  assert.equal(crashEvents.crashed, true, 'colliding with an oncoming flying car must crash');
  assert.equal(crashEvents.flyingCarCrash, true, 'flying car collision must emit flyingCarCrash');
  assert.equal(world.player.alive, false);
});

test('jump takeoff delivers upward plantar push-off and hip-slide applies realistic roll and crouch pitch', () => {
  const world = createRunnerWorld(createDefaultSaveData(), 42);
  queueJump(world);
  for (let i = 0; i < 4; i++) stepRunnerSimulation(world, 1 / 60);
  assert.equal(world.player.isGrounded, false);
  assert.ok(world.player.jumpTakeoffImpulse > 0);
  const takeoffCam = getSprintCameraMotion(world.player, 1.0, 0);
  assert.ok(takeoffCam.offsetY > 0.03, `jump takeoff offsetY should push upward, got ${takeoffCam.offsetY}`);
  assert.ok(takeoffCam.pitchOffset > 0.02, `jump ascent should pitch upward cleanly, got ${takeoffCam.pitchOffset}`);

  // Fast-forward back to ground and trigger hip slide
  for (let i = 0; i < 90; i++) stepRunnerSimulation(world, 1 / 60);
  assert.equal(world.player.isGrounded, true);
  queueSlide(world);
  for (let i = 0; i < 16; i++) stepRunnerSimulation(world, 1 / 60);
  const slideCam = getSprintCameraMotion(world.player, 1.0, 0);
  assert.ok(slideCam.pitchOffset > 0.06, `slide should keep forward horizon pitch (${slideCam.pitchOffset})`);
  assert.ok(Math.abs(slideCam.rollOffset) > 0.08, `hip slide should tilt camera roll (${slideCam.rollOffset})`);
});

test('desktop arms framing, widescreen FOV, and pointer parallax scale cleanly across viewports', () => {
  const mobile = computeFirstPersonArmsFraming(390 / 844);
  const desktop = computeFirstPersonArmsFraming(16 / 9);
  const ultrawide = computeFirstPersonArmsFraming(21 / 9);
  assert.ok(mobile.shoulderX < desktop.shoulderX);
  assert.ok(desktop.shoulderX < ultrawide.shoulderX);
  assert.ok(desktop.shoulderY > mobile.shoulderY, 'desktop arms should sit slightly higher for widescreen visibility');
  assert.ok(desktop.armScale >= 0.94 && ultrawide.armScale <= 1.0);

  assert.equal(computeDesktopBaseFov(9 / 16), 58);
  assert.equal(computeDesktopBaseFov(16 / 9), 64);
  assert.equal(computeDesktopBaseFov(21 / 9), 66);

  const idle = computePointerParallax(0.8, -0.5, false);
  assert.equal(idle.lookX, 0);
  assert.equal(idle.handShiftX, 0);

  const rightLook = computePointerParallax(5, -5, true);
  assert.ok(rightLook.lookX > 0 && rightLook.lookX <= 0.3, 'pointer lookX must be clamped');
  assert.ok(rightLook.handShiftX < 0, 'hands should subtly counter-shift for depth feel');
});

test('hoverboard strictly disables sliding while allowing smooth upright jumping and carving', () => {
  const world = createRunnerWorld(createDefaultSaveData(), 42);
  world.player.hoverboardTimer = 20;

  // Grounded slide input while on hoverboard must NEVER trigger a slide
  queueSlide(world);
  for (let i = 0; i < 16; i++) stepRunnerSimulation(world, 1 / 60);
  assert.equal(world.player.isSliding, false, 'hoverboard must never enter slide state');
  assert.equal(world.player.slideTimer, 0, 'hoverboard slideTimer must stay 0');
  assert.equal(world.player.slideBlend, 0, 'hoverboard slideBlend must stay 0');

  const hbRideCam = getSprintCameraMotion(world.player, 1.0, 0);
  assert.ok(
    Math.abs(hbRideCam.rollOffset) < 0.09,
    `hoverboard ride should stay balanced without sideways hip-roll, got ${hbRideCam.rollOffset}`,
  );

  // Activating hoverboard while mid-slide immediately cancels the slide
  const footWorld = createRunnerWorld(createDefaultSaveData(), 42);
  queueSlide(footWorld);
  for (let i = 0; i < 5; i++) stepRunnerSimulation(footWorld, 1 / 60);
  assert.equal(footWorld.player.isSliding, true);
  queueHoverboard(footWorld);
  stepRunnerSimulation(footWorld, 1 / 60);
  assert.equal(footWorld.player.isSliding, false, 'activating hoverboard must cancel active slide');
  assert.equal(footWorld.player.slideTimer, 0);

  // Jump while on hoverboard works cleanly with nose-up ollie lift
  queueJump(world);
  for (let i = 0; i < 4; i++) stepRunnerSimulation(world, 1 / 60);
  const freshJumpCam = getSprintCameraMotion(world.player, 1.5, 0);
  assert.equal(world.player.isGrounded, false);
  assert.ok(
    freshJumpCam.pitchOffset > 0.06,
    `fresh hoverboard jump ascent should pitch upward realistically, got ${freshJumpCam.pitchOffset}`,
  );

  // Airborne slide input on hoverboard must NOT buffer a slide on touchdown
  queueSlide(world);
  for (let i = 0; i < 90; i++) stepRunnerSimulation(world, 1 / 60);
  assert.equal(world.player.isGrounded, true);
  assert.equal(world.player.isSliding, false, 'landing after hoverboard air input must not slide');
});

test('gameplay spawning never generates flying cars (hover_car) or bikes (cyber_bike) while actively spawning cars and buses (train)', () => {
  const seenTypes = new Set<string>();
  let carCount = 0;
  let busCount = 0;
  for (const seed of [101, 202, 303]) {
    const world = createRunnerWorld(createDefaultSaveData(), seed);
    world.player.invulnTimer = 9999;
    for (let i = 0; i < 2400; i++) {
      stepRunnerSimulation(world, 1 / 60);
      for (const obs of world.obstacles) {
        seenTypes.add(obs.type);
        if (obs.type === 'car') carCount++;
        if (obs.type === 'train') busCount++;
        assert.notEqual(obs.type, 'hover_car', 'flying cars (hover_car) must never spawn');
        assert.notEqual(obs.type, 'cyber_bike', 'bikes (cyber_bike) must never spawn');
      }
    }
  }
  assert.ok(carCount > 0, 'road cars must actively spawn during runs');
  assert.ok(busCount > 0, 'transit buses (train) must actively spawn during runs');
  assert.equal(seenTypes.has('hover_car'), false);
  assert.equal(seenTypes.has('cyber_bike'), false);
});

test('computeTrafficSpeedScaleForDistance escalates smoothly with distance, amplifies in traffic_frenzy, and exposes HUD boost percentage', () => {
  const s0 = computeTrafficSpeedScaleForDistance(0, 'classic', false);
  const s600 = computeTrafficSpeedScaleForDistance(600, 'classic', false);
  const s1200 = computeTrafficSpeedScaleForDistance(1200, 'classic', false);
  const s2400 = computeTrafficSpeedScaleForDistance(2400, 'classic', false);
  const sFrenzy = computeTrafficSpeedScaleForDistance(1200, 'classic', true);

  assert.ok(s600 > s0, `traffic speed at 600m (${s600}) should exceed 0m (${s0})`);
  assert.ok(s1200 > s600, `traffic speed at 1200m (${s1200}) should exceed 600m (${s600})`);
  assert.ok(s2400 > s1200, `traffic speed at 2400m (${s2400}) should exceed 1200m (${s1200})`);
  assert.ok(sFrenzy > s1200 * 1.15, `traffic_frenzy should significantly amplify traffic speed (${sFrenzy} vs ${s1200})`);

  const world = createRunnerWorld(createDefaultSaveData(), 111);
  world.player.distance = 1400;
  const hud = extractHUDState(world.player);
  assert.ok(
    typeof hud.trafficSpeedBoostPct === 'number' && hud.trafficSpeedBoostPct > 0,
    `HUD trafficSpeedBoostPct should report positive boost at 1400m, got ${hud.trafficSpeedBoostPct}`,
  );
});

