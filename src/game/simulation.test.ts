import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultSaveData, getDifficultyConfig } from './economy';
import {
  computeMotionBlurStrength,
  computeScreenShakeIntensity,
  createObstacle,
  createRunnerWorld,
  extractHUDState,
  getPlayerEyeHeight,
  getSprintCameraMotion,
  laneToX,
  queueHoverboard,
  queueJump,
  queueLaneSwitch,
  queueSlide,
  revivePlayer,
  stepRunnerSimulation,
} from './simulation';
import {
  computeSkyboxVisualPreset,
  computeTimeOfDayState,
  DISTRICT_DISTANCE_METERS,
  DISTRICT_ZONES,
  getZoneForDistance,
  getZoneIndexForDistance,
  resolveActiveWeather,
} from './zones';

test('runner survives first 1.5 seconds with zero input', () => {
  const world = createRunnerWorld(createDefaultSaveData(), 42);
  for (let i = 0; i < 90; i++) {
    stepRunnerSimulation(world, 1 / 60);
  }
  assert.equal(world.player.alive, true);
  assert.ok(world.player.distance > 30);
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
  for (let i = 0; i < 20; i++) {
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
  for (const difficulty of ['classic', 'extreme'] as const) {
    const save = { ...createDefaultSaveData(), difficulty };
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
            `Same-lane obstacle overlap (${difficulty} step ${step}): ${a.type}@${a.z.toFixed(2)} vs ${b.type}@${b.z.toFixed(2)} (dist=${dist.toFixed(2)}, need>=${minCenterSeparation.toFixed(2)})`,
          );
        }
      }
    }
  }
});

test('districts progress cleanly by distance and resolve auto/manual weather', () => {
  assert.equal(getZoneIndexForDistance(0), 0);
  assert.equal(getZoneIndexForDistance(DISTRICT_DISTANCE_METERS), 1);
  assert.equal(getZoneIndexForDistance(DISTRICT_DISTANCE_METERS * 4), 4);
  assert.equal(getZoneIndexForDistance(DISTRICT_DISTANCE_METERS * DISTRICT_ZONES.length), 0);

  const z2 = getZoneForDistance(DISTRICT_DISTANCE_METERS * 2 + 10);
  assert.equal(z2.id, DISTRICT_ZONES[2].id);
  assert.equal(resolveActiveWeather('auto', 2), DISTRICT_ZONES[2].defaultWeather);
  assert.equal(resolveActiveWeather('snow', 2), 'snow');

  const world = createRunnerWorld({ ...createDefaultSaveData(), difficulty: 'extreme', weatherMode: 'storm' }, 5);
  const chillCfg = getDifficultyConfig('chill');
  const extremeCfg = getDifficultyConfig('extreme');
  assert.ok(extremeCfg.baseSpeed > chillCfg.baseSpeed);
  assert.ok(extremeCfg.scoreMultiplier > chillCfg.scoreMultiplier);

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

test('dynamic sun/moon day-evening-night cycle resolves elevations, stars, and neon boost', () => {
  const day = computeTimeOfDayState('day', 0, 0);
  assert.equal(day.activeTimeOfDay, 'day');
  assert.ok(day.sunOpacity > 0.8);
  assert.equal(day.starOpacity, 0);

  const evening = computeTimeOfDayState('evening', 0, 0);
  assert.equal(evening.activeTimeOfDay, 'evening');
  assert.ok(evening.sunOpacity > 0.3);
  assert.ok(evening.eveningWeight > 0.4);

  const night = computeTimeOfDayState('night', 0, 0);
  assert.equal(night.activeTimeOfDay, 'night');
  assert.ok(night.moonOpacity > 0.8);
  assert.ok(night.starOpacity > 0.7);
  assert.ok(night.neonBoost > day.neonBoost);

  // Auto mode cycles gently over long travel / time (not jarring over a few seconds)
  const autoStart = computeTimeOfDayState('auto', 0, 0);
  const autoShort = computeTimeOfDayState('auto', 260, 12);
  const autoDay = computeTimeOfDayState('auto', 600, 18);
  const autoNight = computeTimeOfDayState('auto', 1680, 68);
  assert.ok(
    Math.abs(autoStart.sunElevationDeg - autoShort.sunElevationDeg) < 18,
    'auto cycle should transition gently rather than snapping every few seconds',
  );
  assert.equal(autoDay.activeTimeOfDay, 'day');
  assert.equal(autoNight.activeTimeOfDay, 'night');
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
  const medium = computeMotionBlurStrength(125, false, true);
  const fast = computeMotionBlurStrength(190, false, true);
  const board = computeMotionBlurStrength(190, true, true);
  const dead = computeMotionBlurStrength(190, false, false);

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
  const cruise = computeScreenShakeIntensity(110, true, false);
  const fast = computeScreenShakeIntensity(185, true, false);
  const board = computeScreenShakeIntensity(185, true, true);
  const crashed = computeScreenShakeIntensity(185, false, false);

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
