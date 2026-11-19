import {
  getDifficultyConfig,
  getHoverboardDuration,
  getMagnetDuration,
  getMultiplierDuration,
  getStartingHoverboardCharges,
} from './economy';
import type {
  CoinEntity,
  HUDState,
  Lane,
  ObstacleEntity,
  ObstacleType,
  PersistentSaveData,
  PlayerSimState,
  PowerUpEntity,
  PowerUpType,
  SimStepEvents,
  TimeOfDayMode,
  WeatherMode,
} from './types';
import {
  computeTimeOfDayState,
  getZoneForDistance,
  getZoneIndexForDistance,
  resolveActiveWeather,
} from './zones';

export const LANE_WIDTH = 3.2;
export const LANES: Lane[] = [-1, 0, 1];
export const PLAYER_EYE_HEIGHT_STAND = 1.75;
export const PLAYER_EYE_HEIGHT_SLIDE = 0.72;
export const PLAYER_STAND_HEIGHT = 1.85;
export const PLAYER_SLIDE_HEIGHT = 0.82;
export const PLAYER_HALF_WIDTH = 0.42;
export const PLAYER_HALF_DEPTH = 0.45;

export const BASE_SPEED = 24;
export const MAX_SPEED = 58;
export const SPEED_ACCEL_PER_SEC = 0.36;
export const JUMP_VELOCITY = 14.6;
export const GRAVITY = 38.0;
export const SLIDE_DURATION = 0.68;
export const LANE_SPRING_K = 18.5;
export const MAGNET_RADIUS = 15.0;
export const MAGNET_PULL_SPEED = 42.0;

export function laneToX(lane: Lane): number {
  return lane * LANE_WIDTH;
}

export function createInitialPlayerState(save: PersistentSaveData): PlayerSimState {
  const diff = getDifficultyConfig(save.difficulty);
  return {
    lane: 0,
    targetLane: 0,
    x: 0,
    y: 0,
    z: 0,
    vy: 0,
    isGrounded: true,
    isSliding: false,
    slideTimer: 0,
    slideBlend: 0,
    coyoteTimer: 0.095,
    isFastFalling: false,
    jumpBufferTimer: 0,
    slideBufferTimer: 0,
    speed: diff.baseSpeed,
    baseSpeed: diff.baseSpeed,
    maxSpeed: diff.maxSpeed,
    accelPerSec: diff.accelPerSec,
    difficulty: diff.id,
    difficultyScoreScale: diff.scoreMultiplier,
    distance: 0,
    score: 0,
    runCoins: 0,
    comboCount: 0,
    magnetTimer: 0,
    magnetMaxDuration: getMagnetDuration(save.magnetLevel),
    multiplierTimer: 0,
    multiplierMaxDuration: getMultiplierDuration(save.multiplierLevel),
    hoverboardCharges: getStartingHoverboardCharges(save.hoverboardLevel),
    hoverboardTimer: 0,
    hoverboardMaxDuration: getHoverboardDuration(save.hoverboardLevel),
    invulnTimer: 0,
    hitstopTimer: 0,
    trauma: 0,
    landingImpulse: 0,
    bobPhase: 0,
    cameraRoll: 0,
    revivedOnce: false,
    alive: true,
  };
}

export interface RunnerWorld {
  player: PlayerSimState;
  weatherMode: WeatherMode;
  timeOfDay: TimeOfDayMode;
  obstacles: ObstacleEntity[];
  coins: CoinEntity[];
  powerUps: PowerUpEntity[];
  nextEntityId: number;
  nextSpawnZ: number;
  rngState: number;
  pendingLaneDelta: -1 | 0 | 1;
  pendingJump: boolean;
  pendingSlide: boolean;
  pendingHoverboard: boolean;
}

export function createRunnerWorld(save: PersistentSaveData, seed = 1337): RunnerWorld {
  const world: RunnerWorld = {
    player: createInitialPlayerState(save),
    weatherMode: save.weatherMode ?? 'auto',
    timeOfDay: save.timeOfDay ?? 'auto',
    obstacles: [],
    coins: [],
    powerUps: [],
    nextEntityId: 1,
    nextSpawnZ: -44,
    rngState: seed >>> 0,
    pendingLaneDelta: 0,
    pendingJump: false,
    pendingSlide: false,
    pendingHoverboard: false,
  };
  // Spawn initial runway coins so the player immediately sees gleaming rewards ahead,
  // while keeping the first ~44m completely safe so the opening 1.8s survives without input.
  spawnCoinLine(world, 0, -16, 6, 3.0, false);
  ensureSpawnedAhead(world);
  return world;
}

export function nextRandom(world: RunnerWorld): number {
  let t = (world.rngState += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function queueLaneSwitch(world: RunnerWorld, delta: -1 | 1): void {
  world.pendingLaneDelta = delta;
}

export function queueJump(world: RunnerWorld): void {
  world.pendingJump = true;
  world.player.jumpBufferTimer = 0.14;
}

export function queueSlide(world: RunnerWorld): void {
  world.pendingSlide = true;
  world.player.slideBufferTimer = 0.14;
}

export function queueHoverboard(world: RunnerWorld): void {
  world.pendingHoverboard = true;
}

export function revivePlayer(world: RunnerWorld): void {
  const p = world.player;
  p.alive = true;
  p.revivedOnce = true;
  p.invulnTimer = 2.6;
  p.trauma = 0;
  p.landingImpulse = 0;
  p.hitstopTimer = 0;
  p.y = 0;
  p.vy = 0;
  p.isGrounded = true;
  p.isSliding = false;
  p.slideTimer = 0;
  p.slideBlend = 0;
  p.coyoteTimer = 0.095;
  p.isFastFalling = false;
  // Clear nearby obstacles so revive never drops player inside an obstacle
  for (const obs of world.obstacles) {
    if (obs.z > p.z - 28 && obs.z < p.z + 12) {
      obs.destroyed = true;
    }
  }
}

export function createObstacle(
  id: number,
  type: ObstacleType,
  lane: Lane,
  z: number,
  speedScale = 1,
): ObstacleEntity {
  if (type === 'car') {
    return {
      id,
      type,
      lane,
      z,
      length: 4.6,
      width: 2.05,
      minY: 0,
      maxY: 1.58,
      speedZ: 9.2 * speedScale, // oncoming modern sedan
      destroyed: false,
    };
  }
  if (type === 'hover_car') {
    return {
      id,
      type,
      lane,
      z,
      length: 4.5,
      width: 2.15,
      minY: 0.15,
      maxY: 1.56,
      speedZ: 11.6 * speedScale, // sleek modern flying cyber hover-car
      destroyed: false,
    };
  }
  if (type === 'cyber_bike') {
    return {
      id,
      type,
      lane,
      z,
      length: 3.1,
      width: 1.35,
      minY: 0,
      maxY: 1.48,
      speedZ: 14.2 * speedScale, // fast futuristic cyber-bike
      destroyed: false,
    };
  }
  if (type === 'train') {
    return {
      id,
      type,
      lane,
      z,
      length: 13.0,
      width: 2.35,
      minY: 0,
      maxY: 3.35,
      speedZ: 10.5 * speedScale, // city transit bus / express shuttle
      destroyed: false,
    };
  }
  if (type === 'low_barrier') {
    return {
      id,
      type,
      lane,
      z,
      length: 1.1,
      width: 2.3,
      minY: 0,
      maxY: 1.05, // Jumpable!
      speedZ: 0,
      destroyed: false,
    };
  }
  // high_barrier (slideable overhead neon banner gantry)
  return {
    id,
    type,
    lane,
    z,
    length: 1.2,
    width: 2.5,
    minY: 1.22, // Standing height 1.85 collides; sliding height 0.82 clears cleanly!
    maxY: 3.3,
    speedZ: 0,
    destroyed: false,
  };
}

function getObstacleLength(type: ObstacleType): number {
  if (type === 'train') return 13.0;
  if (type === 'car') return 4.6;
  if (type === 'hover_car') return 4.5;
  if (type === 'cyber_bike') return 3.1;
  if (type === 'high_barrier') return 1.2;
  return 1.1;
}

function getObstacleBaseSpeed(type: ObstacleType, speedScale: number): number {
  if (type === 'car') return 9.2 * speedScale;
  if (type === 'hover_car') return 11.6 * speedScale;
  if (type === 'cyber_bike') return 14.2 * speedScale;
  if (type === 'train') return 10.5 * speedScale;
  return 0;
}

/**
 * Ensures a newly spawned obstacle in `lane` at `z` will NEVER collide with or pass through
 * any static barrier/banner or slower vehicle ahead/behind it in the same lane before reaching the player.
 */
function canSpawnInLaneWithoutClipping(
  world: RunnerWorld,
  obsType: ObstacleType,
  lane: Lane,
  z: number,
  speedScale: number,
): boolean {
  const newLen = getObstacleLength(obsType);
  const newSpeed = getObstacleBaseSpeed(obsType, speedScale);
  const pSpeed = Math.max(18, world.player.speed);

  for (const other of world.obstacles) {
    if (other.destroyed || other.lane !== lane) continue;

    // 1. Direct Z overlap check with generous bumper margin
    const minDist = (newLen + other.length) * 0.5 + 4.5;
    if (Math.abs(z - other.z) < minDist) {
      return false;
    }

    // 2. Projected path check: if spawning a moving vehicle behind an existing static barrier/banner (or slower car)
    if (newSpeed > 0 && other.z > z) {
      const distToPlayer = Math.max(0, world.player.z - z);
      const timeToPass = distToPlayer / (pSpeed + newSpeed);
      const projectedZ = z + newSpeed * timeToPass;
      if (projectedZ + newLen * 0.5 + 4.0 >= other.z - other.length * 0.5) {
        return false;
      }
    }

    // 3. Projected path check: if spawning a static barrier/banner in front of an incoming moving vehicle
    if (newSpeed === 0 && other.speedZ > 0 && other.z < z) {
      const distToPlayer = Math.max(0, world.player.z - other.z);
      const timeToPass = distToPlayer / (pSpeed + other.speedZ);
      const projectedOtherZ = other.z + other.speedZ * timeToPass;
      if (projectedOtherZ + other.length * 0.5 + 4.0 >= z - newLen * 0.5) {
        return false;
      }
    }
  }

  return true;
}

function spawnCoinLine(
  world: RunnerWorld,
  lane: Lane,
  startZ: number,
  count: number,
  spacing: number,
  arc: boolean,
): void {
  const x = laneToX(lane);
  for (let i = 0; i < count; i++) {
    const t = count > 1 ? i / (count - 1) : 0.5;
    const y = arc ? 0.95 + Math.sin(t * Math.PI) * 1.45 : 0.85;
    world.coins.push({
      id: world.nextEntityId++,
      lane,
      x,
      y,
      z: startZ - i * spacing,
      collected: false,
      magnetized: false,
    });
  }
}

export function ensureSpawnedAhead(world: RunnerWorld): void {
  const diffCfg = getDifficultyConfig(world.player.difficulty);
  const horizonZ = world.player.z - 165;
  while (world.nextSpawnZ > horizonZ) {
    spawnTrackPattern(world, world.nextSpawnZ);
    const progressRatio = Math.min(
      1,
      Math.max(0, world.player.speed - world.player.baseSpeed) /
        Math.max(1, world.player.maxSpeed - world.player.baseSpeed),
    );
    const gap = diffCfg.gapMin - progressRatio * 6 + nextRandom(world) * 6;
    world.nextSpawnZ -= gap;
  }

  // Cull entities far behind player
  const cullZ = world.player.z + 24;
  world.obstacles = world.obstacles.filter((o) => !o.destroyed && o.z - o.length * 0.5 < cullZ);
  world.coins = world.coins.filter((c) => !c.collected && c.z < cullZ);
  world.powerUps = world.powerUps.filter((p) => !p.collected && p.z < cullZ);
}

function pickSafeObstacleForLane(
  world: RunnerWorld,
  lane: Lane,
  z: number,
  speedScale: number,
  preferredRoll: number,
): { type: ObstacleType; spawnZ: number } | null {
  const preferred: ObstacleType =
    preferredRoll < 0.2
      ? 'car'
      : preferredRoll < 0.39
        ? 'hover_car'
        : preferredRoll < 0.57
          ? 'cyber_bike'
          : preferredRoll < 0.71
            ? 'train'
            : preferredRoll < 0.85
              ? 'low_barrier'
              : 'high_barrier';

  const candidates: ObstacleType[] = [preferred, 'low_barrier', 'high_barrier', 'car', 'hover_car', 'cyber_bike'];
  for (const cand of candidates) {
    const spawnZ = z - (cand === 'train' ? 4 : 0);
    if (canSpawnInLaneWithoutClipping(world, cand, lane, spawnZ, speedScale)) {
      return { type: cand, spawnZ };
    }
  }
  return null;
}

function spawnTrackPattern(world: RunnerWorld, z: number): void {
  const diffCfg = getDifficultyConfig(world.player.difficulty);
  const progress = Math.min(1, world.player.distance / 1400);
  const speedScale = (1 + progress * 0.35) * diffCfg.trafficSpeedScale;
  const roll = nextRandom(world);

  // Pick a guaranteed safe lane that never gets blocked by an un-clearable vehicle wall
  const safeLaneIdx = Math.floor(nextRandom(world) * 3);
  const safeLane = LANES[safeLaneIdx];

  // Decide how many lanes have obstacles (1 or 2, never 3 full vehicle walls)
  const twoLanes = roll < diffCfg.twoLaneBaseChance + progress * 0.3;
  const blockedLanes = LANES.filter((l) => l !== safeLane);

  if (!twoLanes) {
    const targetLane = LANES[Math.floor(nextRandom(world) * 3)];
    const typeRoll = nextRandom(world);
    const chosen = pickSafeObstacleForLane(world, targetLane, z, speedScale, typeRoll);
    if (chosen) {
      world.obstacles.push(
        createObstacle(world.nextEntityId++, chosen.type, targetLane, chosen.spawnZ, speedScale),
      );
      if (chosen.type === 'low_barrier') {
        spawnCoinLine(world, targetLane, z + 4.5, 5, 2.2, true);
      } else {
        const coinLane = targetLane === 0 ? 1 : 0;
        spawnCoinLine(world, coinLane as Lane, z + 3, 5, 2.6, false);
      }
    }
  } else {
    for (const lane of blockedLanes) {
      const typeRoll = nextRandom(world);
      const chosen = pickSafeObstacleForLane(world, lane, z, speedScale, typeRoll);
      if (chosen) {
        world.obstacles.push(
          createObstacle(world.nextEntityId++, chosen.type, lane, chosen.spawnZ, speedScale),
        );
      }
    }
    // Optional hurdle on safe lane (only after 180m) if path is clear from moving cars
    if (world.player.distance > 180 && nextRandom(world) < 0.35) {
      const hurdleType: ObstacleType = nextRandom(world) < 0.5 ? 'low_barrier' : 'high_barrier';
      if (canSpawnInLaneWithoutClipping(world, hurdleType, safeLane, z, speedScale)) {
        world.obstacles.push(createObstacle(world.nextEntityId++, hurdleType, safeLane, z, 1));
        spawnCoinLine(world, safeLane, z + 4.5, 5, 2.2, hurdleType === 'low_barrier');
      } else {
        spawnCoinLine(world, safeLane, z + 4, 6, 2.6, false);
      }
    } else {
      spawnCoinLine(world, safeLane, z + 4, 6, 2.6, false);
    }
  }

  // Power-up spawn chance (~16%)
  if (nextRandom(world) < 0.16) {
    const pRoll = nextRandom(world);
    const pType: PowerUpType =
      pRoll < 0.38 ? 'magnet' : pRoll < 0.74 ? 'multiplier' : 'hoverboard';
    world.powerUps.push({
      id: world.nextEntityId++,
      type: pType,
      lane: safeLane,
      y: 1.05,
      z: z - 12,
      collected: false,
    });
  }
}

export function stepRunnerSimulation(world: RunnerWorld, rawDt: number): SimStepEvents {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  const events: SimStepEvents = {
    coinsCollected: 0,
    powerUpsCollected: [],
    jumped: false,
    slid: false,
    landed: false,
    laneSwitched: false,
    hoverboardActivated: false,
    shieldSavedCrash: false,
    crashed: false,
  };

  const p = world.player;
  if (!p.alive) return events;

  // Decay trauma and landing thud impulse even during hitstop
  p.trauma = Math.max(0, p.trauma - dt * 1.9);
  p.landingImpulse = Math.max(0, p.landingImpulse - dt * 5.2);

  if (p.hitstopTimer > 0) {
    p.hitstopTimer = Math.max(0, p.hitstopTimer - dt);
    return events;
  }

  // Buff & invulnerability timers
  if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  if (p.magnetTimer > 0) p.magnetTimer = Math.max(0, p.magnetTimer - dt);
  if (p.multiplierTimer > 0) p.multiplierTimer = Math.max(0, p.multiplierTimer - dt);
  if (p.hoverboardTimer > 0) p.hoverboardTimer = Math.max(0, p.hoverboardTimer - dt);

  // Input buffers
  if (p.jumpBufferTimer > 0) p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
  if (p.slideBufferTimer > 0) p.slideBufferTimer = Math.max(0, p.slideBufferTimer - dt);

  // Activate Hoverboard shield
  if (world.pendingHoverboard) {
    world.pendingHoverboard = false;
    if (p.hoverboardCharges > 0 && p.hoverboardTimer <= 0) {
      p.hoverboardCharges -= 1;
      p.hoverboardTimer = p.hoverboardMaxDuration;
      events.hoverboardActivated = true;
    }
  }

  // Lane switching
  if (world.pendingLaneDelta !== 0) {
    const nextLane = Math.max(-1, Math.min(1, p.targetLane + world.pendingLaneDelta)) as Lane;
    if (nextLane !== p.targetLane) {
      p.targetLane = nextLane;
      p.lane = nextLane;
      p.cameraRoll += world.pendingLaneDelta * -0.14;
      events.laneSwitched = true;
    }
    world.pendingLaneDelta = 0;
  }

  // Coyote time tracks brief grace window after leaving ground
  if (p.isGrounded) {
    p.coyoteTimer = 0.095;
  } else {
    p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
  }

  // Jump execution (buffered + coyote time)
  if ((world.pendingJump || p.jumpBufferTimer > 0) && (p.isGrounded || p.coyoteTimer > 0)) {
    p.vy = JUMP_VELOCITY;
    p.isGrounded = false;
    p.isSliding = false;
    p.isFastFalling = false;
    p.slideTimer = 0;
    p.coyoteTimer = 0;
    p.jumpBufferTimer = 0;
    events.jumped = true;
  }
  world.pendingJump = false;

  // Slide execution (also acts as aerodynamic fast-fall dive in mid-air!)
  if (world.pendingSlide || p.slideBufferTimer > 0) {
    if (p.isGrounded) {
      if (!p.isSliding) {
        p.isSliding = true;
        p.slideTimer = SLIDE_DURATION;
        events.slid = true;
      } else {
        p.slideTimer = SLIDE_DURATION;
      }
      p.isFastFalling = false;
      p.slideBufferTimer = 0;
    } else if (world.pendingSlide) {
      // Mid-air slam dive smoothly pulls runner down and chains into slide on touchdown
      p.isFastFalling = true;
      p.vy = Math.min(p.vy, -25.5);
      p.slideBufferTimer = 0.28;
    }
  }
  world.pendingSlide = false;

  // Slide timer
  if (p.isSliding) {
    p.slideTimer -= dt;
    if (p.slideTimer <= 0) {
      p.isSliding = false;
      p.slideTimer = 0;
    }
  }

  // Smooth exponential crouch blend for physical camera drop & first-person sliding legs
  const targetSlideBlend = p.isSliding ? 1 : p.isFastFalling ? 0.32 : 0;
  const slideRate = targetSlideBlend > p.slideBlend ? 22 : 15;
  p.slideBlend += (targetSlideBlend - p.slideBlend) * (1 - Math.exp(-slideRate * dt));

  // Lateral exponential damping & camera roll recovery
  const targetX = laneToX(p.targetLane);
  const lateralBlend = 1 - Math.exp(-LANE_SPRING_K * dt);
  p.x += (targetX - p.x) * lateralBlend;
  p.cameraRoll += (0 - p.cameraRoll) * (1 - Math.exp(-12 * dt));

  // Realistic ballistic jump arc: lighter gravity at apex hang-time, heavier descent, fast-fall slam
  if (!p.isGrounded) {
    let gravityScale = 1.0;
    if (p.isFastFalling) {
      gravityScale = 1.65;
    } else if (Math.abs(p.vy) < 3.4) {
      gravityScale = 0.72;
    } else if (p.vy < 0) {
      gravityScale = 1.22;
    }
    p.y += p.vy * dt;
    p.vy -= GRAVITY * gravityScale * dt;
    if (p.y <= 0) {
      const impactIntensity = Math.min(1, Math.abs(p.vy) / 22);
      p.y = 0;
      p.vy = 0;
      p.isGrounded = true;
      p.isFastFalling = false;
      p.coyoteTimer = 0.095;
      p.landingImpulse = Math.max(p.landingImpulse, 0.34 + impactIntensity * 0.32);
      p.trauma = Math.max(p.trauma, 0.08 + impactIntensity * 0.08);
      events.landed = true;
    }
  }

  // Forward speed ramp & travel
  p.speed = Math.min(p.maxSpeed, p.speed + p.accelPerSec * dt);
  const dz = p.speed * dt;
  p.z -= dz;
  p.distance += dz;

  // Distance-synced FPS head-bobbing phase
  if (p.isGrounded && !p.isSliding && p.hoverboardTimer <= 0) {
    p.bobPhase += dz * 1.45;
  }

  // Score accumulation (with 2x multiplier & difficulty bonus)
  const mult = p.multiplierTimer > 0 ? 2 : 1;
  p.score += dz * 2.5 * mult * p.difficultyScoreScale;

  // Advance moving vehicles toward +Z while strictly preventing clipping through banners/barriers or slower cars
  for (const obs of world.obstacles) {
    if (obs.destroyed || obs.speedZ === 0) continue;
    if (obs.z <= p.z - 140) continue;

    let nextZ = obs.z + obs.speedZ * dt;
    let maxAllowedZ = Infinity;

    for (const other of world.obstacles) {
      if (other.id === obs.id || other.destroyed || other.lane !== obs.lane) continue;
      if (other.z > obs.z) {
        const limitZ = other.z - other.length * 0.5 - obs.length * 0.5 - 2.0;
        if (limitZ < maxAllowedZ) {
          maxAllowedZ = limitZ;
        }
      }
    }

    if (nextZ > maxAllowedZ) {
      nextZ = Math.max(obs.z, maxAllowedZ);
    }
    obs.z = nextZ;
  }

  // Magnet attraction & Coin collection
  const playerCenterY = p.y + (p.isSliding ? 0.55 : 0.95);
  for (const coin of world.coins) {
    if (coin.collected) continue;

    if (p.magnetTimer > 0) {
      const dx = p.x - coin.x;
      const dy = playerCenterY - coin.y;
      const dzCoin = p.z - coin.z;
      const distSq = dx * dx + dy * dy + dzCoin * dzCoin;
      if (distSq < MAGNET_RADIUS * MAGNET_RADIUS) {
        coin.magnetized = true;
      }
    }

    if (coin.magnetized) {
      const dx = p.x - coin.x;
      const dy = playerCenterY - coin.y;
      const dzCoin = p.z - coin.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dzCoin * dzCoin) || 0.001;
      const step = Math.min(dist, MAGNET_PULL_SPEED * dt);
      coin.x += (dx / dist) * step;
      coin.y += (dy / dist) * step;
      coin.z += (dzCoin / dist) * step;
    }

    const hitX = Math.abs(coin.x - p.x) < 1.15;
    const hitZ = Math.abs(coin.z - p.z) < 1.35;
    const hitY = Math.abs(coin.y - playerCenterY) < 1.35;
    if (hitX && hitZ && hitY) {
      coin.collected = true;
      const coinValue = p.multiplierTimer > 0 ? 2 : 1;
      p.runCoins += coinValue;
      p.score += 15 * coinValue * p.difficultyScoreScale;
      p.comboCount += 1;
      events.coinsCollected += coinValue;
    }
  }

  // Power-Up pickups
  for (const pu of world.powerUps) {
    if (pu.collected) continue;
    const puX = laneToX(pu.lane);
    if (
      Math.abs(puX - p.x) < 1.25 &&
      Math.abs(pu.z - p.z) < 1.4 &&
      Math.abs(pu.y - playerCenterY) < 1.45
    ) {
      pu.collected = true;
      events.powerUpsCollected.push(pu.type);
      if (pu.type === 'magnet') {
        p.magnetTimer = p.magnetMaxDuration;
      } else if (pu.type === 'multiplier') {
        p.multiplierTimer = p.multiplierMaxDuration;
      } else if (pu.type === 'hoverboard') {
        p.hoverboardCharges = Math.min(3, p.hoverboardCharges + 1);
        if (p.hoverboardTimer <= 0) {
          p.hoverboardCharges -= 1;
          p.hoverboardTimer = p.hoverboardMaxDuration;
          events.hoverboardActivated = true;
        }
      }
    }
  }

  // Obstacle AABB collision check
  const pMinY = p.y;
  const pMaxY = p.y + (p.isSliding ? PLAYER_SLIDE_HEIGHT : PLAYER_STAND_HEIGHT);
  const pMinX = p.x - PLAYER_HALF_WIDTH;
  const pMaxX = p.x + PLAYER_HALF_WIDTH;
  const pMinZ = p.z - PLAYER_HALF_DEPTH;
  const pMaxZ = p.z + PLAYER_HALF_DEPTH;

  for (const obs of world.obstacles) {
    if (obs.destroyed) continue;
    const oCenterX = laneToX(obs.lane);
    const oMinX = oCenterX - obs.width * 0.5;
    const oMaxX = oCenterX + obs.width * 0.5;
    const oMinZ = obs.z - obs.length * 0.5;
    const oMaxZ = obs.z + obs.length * 0.5;

    const overlapX = pMaxX > oMinX && pMinX < oMaxX;
    const overlapY = pMaxY > obs.minY && pMinY < obs.maxY;
    const overlapZ = pMaxZ > oMinZ && pMinZ < oMaxZ;

    if (overlapX && overlapY && overlapZ) {
      if (p.invulnTimer > 0) {
        obs.destroyed = true;
        continue;
      }

      if (p.hoverboardTimer > 0) {
        // Hoverboard shield protects from 1 crash!
        p.hoverboardTimer = 0;
        p.invulnTimer = 1.6;
        p.hitstopTimer = 0.055;
        p.trauma = 0.75;
        obs.destroyed = true;
        // Blast nearby obstacles in shockwave
        for (const other of world.obstacles) {
          if (Math.abs(other.z - p.z) < 18) {
            other.destroyed = true;
          }
        }
        events.shieldSavedCrash = true;
        break;
      }

      // Fatal crash
      p.alive = false;
      p.hitstopTimer = 0.06;
      p.trauma = 1.0;
      events.crashed = true;
      break;
    }
  }

  ensureSpawnedAhead(world);
  return events;
}

export interface SprintCameraMotion {
  offsetX: number;
  offsetY: number;
  pitchOffset: number;
  rollOffset: number;
  shakeX: number;
  shakeY: number;
  shakeRoll: number;
  screenShakeIntensity: number;
}

/**
 * Pure speed-scaled motion blur strength curve used by the post-processing radial blur shader.
 */
export function computeMotionBlurStrength(
  speedKmh: number,
  hoverboardActive: boolean,
  alive: boolean,
): number {
  if (!alive) return 0;
  const speedFactor = Math.max(0, Math.min(1, (speedKmh - 55) / 145));
  const curved = Math.pow(speedFactor, 1.25);
  return 0.0015 + curved * 0.028 + (hoverboardActive ? 0.007 : 0);
}

/**
 * Pure screen-shake intensity parameter [0..1] scaling smoothly with the runner's speedKmh.
 * Returns 0 when crashed or below baseline cruising speed, ramping smoothly during high-speed overdrive.
 */
export function computeScreenShakeIntensity(
  speedKmh: number,
  alive: boolean,
  hoverboardActive = false,
): number {
  if (!alive) return 0;
  const normalized = Math.max(0, Math.min(1, (speedKmh - 75) / 135));
  const curved = Math.pow(normalized, 1.35);
  const hoverDamp = hoverboardActive ? 0.72 : 1.0;
  return Math.max(0, Math.min(1, curved * hoverDamp));
}

/**
 * Balanced FPS sprinting camera motion: smooth footstrike bounce, lateral weight shift,
 * subtle head-nod, controlled landing dip, speed-scaled screen-shake intensity, and impact trauma.
 */
export function getSprintCameraMotion(
  p: PlayerSimState,
  timeSec: number,
  screenShakeIntensity = 0,
): SprintCameraMotion {
  const speedRatio = Math.max(0, Math.min(1, (p.speed - p.baseSpeed) / Math.max(1, p.maxSpeed - p.baseSpeed)));
  const sprinting = p.alive && p.isGrounded && !p.isSliding && p.hoverboardTimer <= 0;
  const strideAmp = sprinting ? 0.72 + speedRatio * 0.35 : 0;

  // Dual-axis sprint stride cadence: smooth hip sway + controlled footstep bounce
  const stride = p.bobPhase * 0.5;
  const footImpactBounce = -Math.abs(Math.sin(stride)) * 0.036 * strideAmp;
  const strideLift = Math.sin(p.bobPhase) * 0.018 * strideAmp;
  const lateralSway = Math.cos(stride) * 0.022 * strideAmp;
  const landingDip = -p.landingImpulse * 0.072;

  // Air arc pitch + parkour slide lean-back pitch & hip angle roll
  const airPitch = !p.isGrounded ? Math.max(-0.024, Math.min(0.028, p.vy * 0.002)) : 0;
  const slidePitch = p.slideBlend * 0.032;
  const slideRoll = p.slideBlend * -0.052;

  const pitchOffset =
    (Math.sin(p.bobPhase) * 0.0065 - p.landingImpulse * 0.02) * (sprinting ? 1 : 0.4) +
    airPitch +
    slidePitch;
  const rollOffset = Math.cos(stride) * 0.007 * strideAmp + slideRoll;

  // Impact trauma + optional speed-scaled high-velocity camera vibration
  const traumaSq = p.trauma * p.trauma;
  const clampedSpeedShake = p.alive ? Math.max(0, Math.min(1, screenShakeIntensity)) : 0;
  const speedShakeX =
    clampedSpeedShake > 0
      ? (Math.sin(timeSec * 31.7) * 0.65 + Math.sin(timeSec * 53.3) * 0.35) * 0.022 * clampedSpeedShake
      : 0;
  const speedShakeY =
    clampedSpeedShake > 0
      ? (Math.cos(timeSec * 37.1) * 0.65 + Math.cos(timeSec * 61.9) * 0.35) * 0.018 * clampedSpeedShake
      : 0;
  const speedShakeRoll =
    clampedSpeedShake > 0 ? Math.sin(timeSec * 29.3) * 0.0065 * clampedSpeedShake : 0;

  const traumaX = Math.sin(timeSec * 48) * 0.16 * traumaSq;
  const traumaY = Math.cos(timeSec * 56) * 0.16 * traumaSq;
  const traumaRoll = Math.sin(timeSec * 43) * 0.045 * traumaSq;

  return {
    offsetX: lateralSway,
    offsetY: footImpactBounce + strideLift + landingDip,
    pitchOffset,
    rollOffset,
    shakeX: traumaX + speedShakeX,
    shakeY: traumaY + speedShakeY,
    shakeRoll: traumaRoll + speedShakeRoll,
    screenShakeIntensity: clampedSpeedShake,
  };
}

export function getPlayerEyeHeight(p: PlayerSimState): number {
  const baseHeight =
    PLAYER_EYE_HEIGHT_STAND + (PLAYER_EYE_HEIGHT_SLIDE - PLAYER_EYE_HEIGHT_STAND) * p.slideBlend;
  const hoverLift = p.hoverboardTimer > 0 ? 0.24 : 0;
  return p.y + baseHeight + hoverLift;
}

export function extractHUDState(
  p: PlayerSimState,
  weatherMode: WeatherMode = 'auto',
  timeOfDayMode: TimeOfDayMode = 'auto',
  elapsedSec = 0,
): HUDState {
  const zoneIndex = getZoneIndexForDistance(p.distance);
  const zone = getZoneForDistance(p.distance);
  const tod = computeTimeOfDayState(timeOfDayMode, p.distance, elapsedSec);
  return {
    score: Math.round(p.score),
    distance: Math.round(p.distance),
    runCoins: p.runCoins,
    speedKmh: Math.round(p.speed * 3.6),
    multiplierValue: p.multiplierTimer > 0 ? 2 : 1,
    magnetRemaining: p.magnetTimer,
    magnetMax: p.magnetMaxDuration,
    multiplierRemaining: p.multiplierTimer,
    multiplierMax: p.multiplierMaxDuration,
    hoverboardActive: p.hoverboardTimer > 0,
    hoverboardRemaining: p.hoverboardTimer,
    hoverboardMax: p.hoverboardMaxDuration,
    hoverboardCharges: p.hoverboardCharges,
    invulnActive: p.invulnTimer > 0,
    zoneName: zone.name,
    zoneSubtitle: zone.subtitle,
    zoneIndex,
    activeWeather: resolveActiveWeather(weatherMode, zoneIndex),
    activeTimeOfDay: tod.activeTimeOfDay,
    difficulty: p.difficulty,
  };
}
