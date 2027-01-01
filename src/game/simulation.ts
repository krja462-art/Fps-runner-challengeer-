import {
  detectCoinPickupsBox3,
  detectObstacleCollisionBox3,
  detectPowerUpPickupsBox3,
} from './collision';
import {
  FOOT_MAX_SPEED_MPS,
  getDifficultyConfig,
  getHoverboardDuration,
  getHoverboardSpeedKmh,
  getHoverboardSpeedMultiplier,
  getMagnetDuration,
  getMultiplierDuration,
  getRunnerLevelFromSave,
  getStartingHoverboardCharges,
  KMH_TO_MPS,
  MAX_BOOSTED_SPEED_MPS,
  resolveDifficultyForLevel,
  resolveEffectiveDifficulty,
} from './economy';
import {
  type CoinEntity,
  type DifficultyId,
  DRONE_FLIGHT_ALTITUDE_M,
  DRONE_FLIGHT_DURATION_SEC,
  type HUDState,
  type Lane,
  type ObstacleEntity,
  type ObstacleType,
  type ParkourVaultStyle,
  type PersistentSaveData,
  type PlayerSimState,
  type PowerUpEntity,
  type PowerUpType,
  type SimStepEvents,
  type SkyCarObstacle,
  type TimeOfDayMode,
  type WeatherMode,
  type ZoneEventId,
} from './types';
import {
  buildActiveZoneEventState,
  computeTimeOfDayState,
  getZoneEventConfig,
  getZoneForDistance,
  getZoneIndexForDistance,
  pickRandomZoneEvent,
  resolveActiveWeather,
  resolveSkyboxThemeForRun,
} from './zones';

export const LANE_WIDTH = 3.2;
export const LANES: Lane[] = [-1, 0, 1];
export const PLAYER_EYE_HEIGHT_STAND = 1.75;
export const PLAYER_EYE_HEIGHT_SLIDE = 0.72;
export const PLAYER_STAND_HEIGHT = 1.85;
export const PLAYER_SLIDE_HEIGHT = 0.82;
export const PLAYER_HALF_WIDTH = 0.42;
export const PLAYER_HALF_DEPTH = 0.45;

// Zero-GC scratch index buffers for per-frame Three.js Box3 pickup detection
const _coinPickupScratch: number[] = [];
const _powerUpPickupScratch: number[] = [];

export const BASE_SPEED = 0;
export const MAX_SPEED = FOOT_MAX_SPEED_MPS;
export const SPEED_ACCEL_PER_SEC = 0.42;
export const JUMP_VELOCITY = 15.8;
export const GRAVITY = 47.5;
export const SLIDE_DURATION = 0.68;
export const LANE_SPRING_K = 24.0;
export const MAGNET_RADIUS = 15.0;
export const MAGNET_PULL_SPEED = 42.0;

export interface ParkourVaultProfile {
  style: Exclude<ParkourVaultStyle, 'none'>;
  durationSec: number;
  vaultVelocity: number;
  speedBoost: number;
  rollSign: -1 | 0 | 1;
}

/**
 * Resolves the real-life parkour barrier-vault technique & feel based on active difficulty tier.
 * Chill/Classic use crisp one-hand Speed Vaults; Turbo uses a two-hand Kong Vault;
 * Extreme uses a pro high-speed Double-Palm Dash Vault.
 */
export function resolveVaultProfileForDifficulty(
  difficulty: DifficultyId,
  barrierId: number,
): ParkourVaultProfile {
  const handSide: -1 | 1 = Math.abs(barrierId) % 2 === 0 ? 1 : -1;
  if (difficulty === 'apex') {
    return {
      style: 'dash_vault',
      durationSec: 0.24,
      vaultVelocity: 16.0,
      speedBoost: 3.8,
      rollSign: 0,
    };
  }
  if (difficulty === 'extreme') {
    return {
      style: 'dash_vault',
      durationSec: 0.26,
      vaultVelocity: 15.6,
      speedBoost: 3.2,
      rollSign: 0,
    };
  }
  if (difficulty === 'turbo') {
    return {
      style: 'kong',
      durationSec: 0.29,
      vaultVelocity: 15.1,
      speedBoost: 2.4,
      rollSign: 0,
    };
  }
  if (difficulty === 'classic') {
    return {
      style: handSide > 0 ? 'speed_right' : 'speed_left',
      durationSec: 0.32,
      vaultVelocity: 14.6,
      speedBoost: 1.8,
      rollSign: handSide,
    };
  }
  return {
    style: handSide > 0 ? 'speed_right' : 'speed_left',
    durationSec: 0.35,
    vaultVelocity: 14.2,
    speedBoost: 1.2,
    rollSign: handSide,
  };
}

/**
 * Detects an approaching jumpable low road barrier in the player's lane suitable for a hand-grab parkour vault.
 */
export function findVaultableLowBarrier(
  player: Pick<PlayerSimState, 'x' | 'z' | 'vaultBarrierId'>,
  obstacles: ReadonlyArray<ObstacleEntity>,
  maxAheadDist = 7.6,
): ObstacleEntity | null {
  let closest: ObstacleEntity | null = null;
  let closestDist = Infinity;
  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    if (obs.destroyed || obs.type !== 'low_barrier') continue;
    if (obs.id === player.vaultBarrierId) continue;
    const dx = Math.abs(laneToX(obs.lane) - player.x);
    if (dx > 1.65) continue;
    const distAhead = player.z - obs.z;
    if (distAhead >= -0.45 && distAhead <= maxAheadDist && distAhead < closestDist) {
      closestDist = distAhead;
      closest = obs;
    }
  }
  return closest;
}

export function laneToX(lane: Lane): number {
  return lane * LANE_WIDTH;
}

export function createInitialPlayerState(save: PersistentSaveData): PlayerSimState {
  const runnerLevel = getRunnerLevelFromSave(save);
  const diff = resolveEffectiveDifficulty(save);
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
    runnerLevel,
    difficulty: diff.id,
    difficultyScoreScale: diff.scoreMultiplier,
    distance: 0,
    runElapsedSec: 0,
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
    boardSpeedLevel: save.boardSpeedLevel ?? 1,
    boardSpeedMultiplier: getHoverboardSpeedMultiplier(save.boardSpeedLevel ?? 1),
    boardSpeedBlend: 0,
    droneTimer: 0,
    droneMaxDuration: DRONE_FLIGHT_DURATION_SEC,
    droneFlightBlend: 0,
    droneLandingGraceDone: true,
    invulnTimer: 0,
    hitstopTimer: 0,
    trauma: 0,
    landingImpulse: 0,
    landingPitchKick: 0,
    bobPhase: 0,
    cameraRoll: 0,
    slideSide: -1,
    jumpSide: 1,
    vaultTimer: 0,
    vaultDuration: 0.32,
    vaultStyle: 'none',
    vaultBarrierId: -1,
    jumpElapsed: 0,
    jumpTakeoffImpulse: 0,
    slideRecoveryTimer: 0,
    activeZoneEvent: null,
    zoneEventTimer: 0,
    zoneEventDuration: 0,
    zoneEventCooldown: 14.0,
    lastZoneEventId: null,
    zoneSpeedBlend: 0,
    lastSpeedMilestoneKmh: Math.floor((diff.baseSpeed * 3.6) / 20) * 20,
    revivedOnce: false,
    alive: true,
  };
}

export type DroneLaserPhase = 'locking' | 'firing' | 'departing';

export interface DroneLaserAttack {
  id: number;
  lane: Lane;
  x: number;
  y: number;
  z: number;
  phase: DroneLaserPhase;
  phaseTimer: number;
  lockDuration: number;
  fireDuration: number;
  beamLength: number;
  hitConsumed: boolean;
}

export interface RunnerWorld {
  player: PlayerSimState;
  weatherMode: WeatherMode;
  timeOfDay: TimeOfDayMode;
  obstacles: ObstacleEntity[];
  skyCars: SkyCarObstacle[];
  coins: CoinEntity[];
  powerUps: PowerUpEntity[];
  droneLasers: DroneLaserAttack[];
  droneAttackCooldown: number;
  eventsSurvived: number;
  nextEntityId: number;
  nextSpawnZ: number;
  nextSkyWaveZ: number;
  nextSkyCoinZ: number;
  nextCrossTrainDistance: number;
  lastCrossTrainLane?: Lane;
  rngState: number;
  pendingLaneDelta: -1 | 0 | 1;
  laneQueue: (-1 | 1)[];
  pendingJump: boolean;
  pendingSlide: boolean;
  pendingHoverboard: boolean;
  collectedCoinCoords: Float32Array;
  collectedCoinEventCount: number;
}

export function createRunnerWorld(save: PersistentSaveData, seed = 1337): RunnerWorld {
  const world: RunnerWorld = {
    player: createInitialPlayerState(save),
    weatherMode: 'auto',
    timeOfDay: 'auto',
    obstacles: [],
    skyCars: [],
    coins: [],
    powerUps: [],
    droneLasers: [],
    droneAttackCooldown: 9.5,
    eventsSurvived: 0,
    nextEntityId: 1,
    nextSpawnZ: -44,
    nextSkyWaveZ: -120,
    nextSkyCoinZ: -80,
    nextCrossTrainDistance: 300,
    rngState: seed >>> 0,
    pendingLaneDelta: 0,
    laneQueue: [],
    pendingJump: false,
    pendingSlide: false,
    pendingHoverboard: false,
    collectedCoinCoords: new Float32Array(24),
    collectedCoinEventCount: 0,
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
  if (world.laneQueue.length < 2) {
    world.laneQueue.push(delta);
  } else {
    world.laneQueue[1] = delta;
  }
}

export function queueJump(world: RunnerWorld): void {
  world.pendingJump = true;
  world.player.jumpBufferTimer = 0.16;
}

export function queueSlide(world: RunnerWorld): void {
  world.pendingSlide = true;
  world.player.slideBufferTimer = 0.16;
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
  p.landingPitchKick = 0;
  p.boardSpeedBlend = 0;
  p.hitstopTimer = 0;
  p.y = 0;
  p.vy = 0;
  p.isGrounded = true;
  p.isSliding = false;
  p.slideTimer = 0;
  p.slideBlend = 0;
  p.coyoteTimer = 0.095;
  p.isFastFalling = false;
  p.vaultTimer = 0;
  p.vaultStyle = 'none';
  p.vaultBarrierId = -1;
  p.jumpElapsed = 0;
  p.droneTimer = 0;
  p.droneFlightBlend = 0;
  p.droneLandingGraceDone = true;
  world.skyCars = [];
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
      length: 5.15,
      width: 2.22,
      minY: 0,
      maxY: 1.76,
      speedZ: 9.2 * speedScale, // full-size oncoming modern sedan (~1.76m tall)
      destroyed: false,
    };
  }
  if (type === 'hover_car') {
    return {
      id,
      type,
      lane,
      z,
      length: 5.04,
      width: 2.32,
      minY: 0.16,
      maxY: 1.75,
      speedZ: 11.6 * speedScale, // full-size flying aero coupe (~1.75m tall)
      destroyed: false,
    };
  }
  if (type === 'cyber_bike') {
    return {
      id,
      type,
      lane,
      z,
      length: 3.60,
      width: 1.56,
      minY: 0,
      maxY: 1.72,
      speedZ: 14.2 * speedScale, // full-size sportbike + rider (~1.72m tall)
      destroyed: false,
    };
  }
  if (type === 'drone') {
    return {
      id,
      type,
      lane,
      z,
      length: 2.42,
      width: 2.15,
      minY: 1.15, // Standing collides; sliding (0.82) ducks cleanly underneath or dodge by lane!
      maxY: 2.52,
      speedZ: 12.4 * speedScale, // heavy patrol quadcopter drone
      destroyed: false,
    };
  }
  if (type === 'train') {
    return {
      id,
      type,
      lane,
      z,
      length: 12.6,
      width: 2.66,
      minY: 0,
      maxY: 4.15,
      speedZ: 10.5 * speedScale, // full human-scale urban transit bus (~12.4m long)
      destroyed: false,
    };
  }
  if (type === 'cross_train') {
    const entrySpeed = 16.5 + Math.min(4.5, Math.max(0, (speedScale - 1) * 3.8));
    return {
      id,
      type,
      lane: 0,
      z,
      length: 3.45,
      width: 14.48,
      minY: 0,
      maxY: 4.88,
      speedZ: 0,
      destroyed: false,
      crossDir: id % 2 === 0 ? 1 : -1,
      gapCenterX: 0,
      gapWidth: 4.35,
      crossSpeed: entrySpeed,
      crossMaxSpeed: entrySpeed,
      crossRange: LANE_WIDTH * 1.65 + 14.0,
      targetGapX: 0,
      crossStopped: false,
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
  if (type === 'train') return 12.6;
  if (type === 'cross_train') return 3.45;
  if (type === 'car') return 5.15;
  if (type === 'hover_car') return 5.04;
  if (type === 'cyber_bike') return 3.60;
  if (type === 'drone') return 2.42;
  if (type === 'high_barrier') return 1.2;
  return 1.1;
}

function getObstacleBaseSpeed(type: ObstacleType, speedScale: number): number {
  if (type === 'car') return 9.2 * speedScale;
  if (type === 'hover_car') return 11.6 * speedScale;
  if (type === 'cyber_bike') return 14.2 * speedScale;
  if (type === 'drone') return 12.4 * speedScale;
  if (type === 'train') return 10.5 * speedScale;
  return 0;
}

export const CROSS_TRAIN_CLEAR_BEFORE_M = 30.0;
export const CROSS_TRAIN_CLEAR_AFTER_M = 30.0;

/**
 * Checks whether an obstacle at `obsZ` (length `obsLen`) respects the generous clear runway
 * in front of (+Z approach) and behind (-Z landing/exit) a crossing train gap at `crossZ`.
 */
export function isOutsideCrossTrainClearZone(
  obsZ: number,
  obsLen: number,
  crossZ: number,
  crossLen: number,
  beforeMargin = CROSS_TRAIN_CLEAR_BEFORE_M,
  afterMargin = CROSS_TRAIN_CLEAR_AFTER_M,
): boolean {
  const halfSum = (obsLen + crossLen) * 0.5;
  if (obsZ >= crossZ) {
    return obsZ - crossZ >= halfSum + beforeMargin;
  }
  return crossZ - obsZ >= halfSum + afterMargin;
}

export const CROSS_TRAIN_GATE_OPEN_DIST_M = 40.0;

/**
 * Computes the target open factor (0 = closed horizontal barrier, 1 = lifted vertical open)
 * for the automated railroad crossing boom-gate barriers on both sides of a crossing train.
 */
export function computeCrossingGateOpenTarget(distAhead: number): number {
  if (!Number.isFinite(distAhead)) return 0;
  if (distAhead <= CROSS_TRAIN_GATE_OPEN_DIST_M && distAhead >= -22) {
    return 1;
  }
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
    if (other.destroyed) continue;

    // Crossing trains span all 3 lanes — keep a generous clear runway before (+Z) and after (-Z) the gap
    // so no car, bike, drone, train, or barrier ever blocks the jump approach or landing zone.
    if (other.type === 'cross_train') {
      if (!isOutsideCrossTrainClearZone(z, newLen, other.z, other.length)) {
        return false;
      }
      // Prevent oncoming vehicles behind the crossing train from driving into its clear zone before player arrives
      if (newSpeed > 0 && z < other.z) {
        const distToCross = Math.max(0, world.player.z - other.z);
        const timeToCross = distToCross / pSpeed;
        const projectedZ = z + newSpeed * timeToCross;
        if (!isOutsideCrossTrainClearZone(projectedZ, newLen, other.z, other.length, 0, CROSS_TRAIN_CLEAR_AFTER_M * 0.85)) {
          return false;
        }
      }
      continue;
    }

    if (obsType === 'cross_train') {
      if (!isOutsideCrossTrainClearZone(other.z, other.length, z, newLen)) {
        return false;
      }
      if (other.speedZ > 0 && other.z < z) {
        const distToCross = Math.max(0, world.player.z - z);
        const timeToCross = distToCross / pSpeed;
        const projectedOtherZ = other.z + other.speedZ * timeToCross;
        if (!isOutsideCrossTrainClearZone(projectedOtherZ, other.length, z, newLen, 0, CROSS_TRAIN_CLEAR_AFTER_M * 0.85)) {
          return false;
        }
      }
      continue;
    }

    if (other.lane !== lane) continue;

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

/**
 * Activates a Zone Event (random if omitted) and immediately injects a bonus coin wave
 * when Neon-Leak starts so the player experiences the environmental surge right away.
 */
export function triggerZoneEvent(world: RunnerWorld, forcedId?: ZoneEventId): ZoneEventId {
  const p = world.player;
  const nextId = forcedId ?? pickRandomZoneEvent(nextRandom(world), p.lastZoneEventId);
  const cfg = getZoneEventConfig(nextId)!;
  p.activeZoneEvent = nextId;
  p.lastZoneEventId = nextId;
  p.zoneEventDuration = cfg.durationSec;
  p.zoneEventTimer = cfg.durationSec;
  p.zoneEventCooldown = 16 + nextRandom(world) * 8;

  if (nextId === 'neon_leak') {
    // Immediate Neon-Leak hyper-coin surge directly ahead across safe lanes
    const startZ = p.z - 16;
    spawnCoinLine(world, p.targetLane, startZ, 8, 2.0, false);
    const sideLane: Lane = p.targetLane === 0 ? 1 : 0;
    spawnCoinLine(world, sideLane, startZ - 14, 7, 2.1, false);
  } else if (nextId === 'mag_rush') {
    // Immediate Magnetic Rush coin wave pulled automatically into the runner
    const startZ = p.z - 15;
    spawnCoinLine(world, -1, startZ, 6, 2.2, false);
    spawnCoinLine(world, 1, startZ - 10, 6, 2.2, false);
  } else if (nextId === 'drone_blitz') {
    // Prime an immediate tactical overhead drone lock-on wave
    world.droneAttackCooldown = Math.min(world.droneAttackCooldown, 0.45);
  } else if (nextId === 'traffic_frenzy') {
    // Staggered express convoy ahead with a guaranteed safe coin-lined overtaking lane
    const startZ = p.z - 22;
    const safeLane: Lane = p.targetLane === 0 ? 1 : 0;
    const convoyLanes = LANES.filter((l) => l !== safeLane);
    convoyLanes.forEach((lane, idx) => {
      const carZ = startZ - 20 - idx * 9.5;
      if (canSpawnInLaneWithoutClipping(world, 'car', lane, carZ, 1.35)) {
        world.obstacles.push(createObstacle(world.nextEntityId++, 'car', lane, carZ, 1.35));
      }
    });
    spawnCoinLine(world, safeLane, startZ, 8, 2.2, false);
  } else if (nextId === 'zero_g_surge') {
    // Low-gravity aerial parkour coin arcs across all 3 lanes
    const startZ = p.z - 16;
    spawnCoinLine(world, p.targetLane, startZ, 7, 2.3, true);
    const altLane: Lane = p.targetLane === 0 ? -1 : 0;
    spawnCoinLine(world, altLane, startZ - 14, 7, 2.3, true);
  } else if (nextId === 'golden_jackpot') {
    // Highway vault breach: triple-lane coin shower + guaranteed power-up drop directly ahead!
    const startZ = p.z - 15;
    spawnCoinLine(world, -1, startZ, 6, 2.0, false);
    spawnCoinLine(world, 0, startZ - 4, 7, 2.0, false);
    spawnCoinLine(world, 1, startZ - 8, 6, 2.0, false);
    world.powerUps.push({
      id: world.nextEntityId++,
      type: nextRandom(world) < 0.5 ? 'magnet' : 'multiplier',
      lane: p.targetLane,
      y: 1.05,
      z: startZ - 20,
      collected: false,
    });
  } else if (nextId === 'drone_rush') {
    // Sky Drone Rush: guaranteed Fly Drone pickup ahead + twin coin guide lines!
    const startZ = p.z - 16;
    spawnCoinLine(world, p.targetLane, startZ, 7, 2.2, false);
    const sideLane: Lane = p.targetLane === 0 ? 1 : 0;
    spawnCoinLine(world, sideLane, startZ - 12, 7, 2.2, false);
    world.powerUps.push({
      id: world.nextEntityId++,
      type: 'drone',
      lane: p.targetLane,
      y: 1.25,
      z: startZ - 22,
      collected: false,
    });
  } else if (nextId === 'eclipse_blackout') {
    // Blackout Sprint: high-stakes expressway sprint with 3x score & twin 2x coin streams
    const startZ = p.z - 15;
    spawnCoinLine(world, p.targetLane, startZ, 8, 2.1, false);
    const altLane: Lane = p.targetLane === 0 ? -1 : 0;
    spawnCoinLine(world, altLane, startZ - 10, 7, 2.1, false);
  } else if (nextId === 'hyper_slipstream') {
    // Slipstream Express: high-velocity draft ribbon with guaranteed Hoverboard shield pickup ahead
    const startZ = p.z - 16;
    spawnCoinLine(world, p.targetLane, startZ, 9, 2.2, false);
    world.powerUps.push({
      id: world.nextEntityId++,
      type: 'hoverboard',
      lane: p.targetLane,
      y: 1.08,
      z: startZ - 23,
      collected: false,
    });
  } else if (nextId === 'solar_gold_rush') {
    // Solar Mirage: triple-lane golden ribbon across sunlit expressway
    const startZ = p.z - 15;
    spawnCoinLine(world, -1, startZ, 6, 2.0, false);
    spawnCoinLine(world, 0, startZ - 5, 7, 2.0, false);
    spawnCoinLine(world, 1, startZ - 10, 6, 2.0, false);
  } else if (nextId === 'cyber_phantom') {
    // Phantom Grid: alternating high-speed slalom coin trails with bonus multiplier pickup
    const startZ = p.z - 15;
    spawnCoinLine(world, -1, startZ, 6, 2.1, false);
    spawnCoinLine(world, 1, startZ - 12, 6, 2.1, false);
    world.powerUps.push({
      id: world.nextEntityId++,
      type: 'multiplier',
      lane: 0,
      y: 1.05,
      z: startZ - 19,
      collected: false,
    });
  } else if (nextId === 'thunder_run') {
    // Thunder Highway: electrified twin storm coin lines & bonus Fly Drone drop
    const startZ = p.z - 16;
    spawnCoinLine(world, p.targetLane, startZ, 8, 2.2, false);
    const sideLane: Lane = p.targetLane === 0 ? -1 : 0;
    spawnCoinLine(world, sideLane, startZ - 11, 7, 2.2, false);
    world.powerUps.push({
      id: world.nextEntityId++,
      type: 'drone',
      lane: sideLane,
      y: 1.25,
      z: startZ - 22,
      collected: false,
    });
  }
  return nextId;
}

export interface HighwayStageInfo {
  stage: number;
  label: string;
  scoreBonus: number;
}

const HIGHWAY_STAGE_LABELS: readonly string[] = [
  'METRO CRUISE',
  'EXPRESS RUSH',
  'TURBO LOCKDOWN',
  'EXTREME OVERDRIVE',
  'APEX HYPERDRIVE',
];

/**
 * Escalates live in-run highway difficulty every 350m (Stages 1..5), starting higher
 * when the player chooses Turbo, Extreme, or Apex difficulty modes.
 */
export function computeHighwayStage(distance: number, difficulty: DifficultyId): HighwayStageInfo {
  const safeDist = Math.max(0, Number.isFinite(distance) ? distance : 0);
  const baseStageOffset =
    difficulty === 'apex'
      ? 3
      : difficulty === 'extreme'
        ? 2
        : difficulty === 'turbo'
          ? 1
          : 0;
  const distStages = Math.floor(safeDist / 350);
  const stage = Math.max(1, Math.min(5, 1 + baseStageOffset + distStages));
  return {
    stage,
    label: HIGHWAY_STAGE_LABELS[stage - 1] ?? 'APEX HYPERDRIVE',
    scoreBonus: +((stage - 1) * 0.15).toFixed(2),
  };
}

function resolveActiveDifficultyConfig(player: Pick<PlayerSimState, 'runnerLevel' | 'difficulty'>) {
  const autoCfg = resolveDifficultyForLevel(player.runnerLevel);
  if (autoCfg.id === player.difficulty) {
    return autoCfg;
  }
  return getDifficultyConfig(player.difficulty);
}

/**
 * Smoothly ramps road difficulty intensity (0..1) based on current run distance
 * (strictly independent of runner level) so highway patterns escalate steadily without unfair walls.
 */
export function computeRoadDifficultyIntensity(distance: number, _runnerLevel: number): number {
  const safeDist = Math.max(0, Number.isFinite(distance) ? distance : 0);
  return Math.max(0, Math.min(1, safeDist / 1350));
}

/**
 * Computes the continuous distance-scaled speed multiplier for oncoming cars, buses (trains),
 * and drones so traffic steadily accelerates as the player pushes deeper into a run (0m -> 2800m+).
 */
export function computeTrafficSpeedScaleForDistance(
  distance: number,
  difficulty: DifficultyId,
  isTrafficFrenzy = false,
): number {
  const safeDist = Math.max(0, Number.isFinite(distance) ? distance : 0);
  const diffCfg = getDifficultyConfig(difficulty);
  const earlyRamp = Math.min(1, safeDist / 1100) * 0.50;
  const lateRamp = Math.min(1, Math.max(0, safeDist - 1100) / 1700) * 0.48;
  const frenzyMult = isTrafficFrenzy ? 1.24 : 1.0;
  return (1 + earlyRamp + lateRamp) * diffCfg.trafficSpeedScale * frenzyMult;
}

export function ensureSpawnedAhead(world: RunnerWorld): void {
  const diffCfg = resolveActiveDifficultyConfig(world.player);
  const roadIntensity = computeRoadDifficultyIntensity(world.player.distance, world.player.runnerLevel);
  const horizonZ = world.player.z - 165;
  while (world.nextSpawnZ > horizonZ) {
    spawnTrackPattern(world, world.nextSpawnZ);
    // Difficulty tightens strictly with distance (roadIntensity), never with player speed!
    const tightenedGap = Math.max(
      14.8,
      diffCfg.gapMin - roadIntensity * 9.6,
    );
    const gap = tightenedGap + nextRandom(world) * (5.2 - roadIntensity * 1.9);
    world.nextSpawnZ -= gap;
  }

  // Cull entities far behind player
  const cullZ = world.player.z + 24;
  world.obstacles = world.obstacles.filter((o) => !o.destroyed && o.z - o.length * 0.5 < cullZ);
  world.skyCars = world.skyCars.filter((sc) => !sc.destroyed && sc.z - sc.length * 0.5 < cullZ);
  world.coins = world.coins.filter((c) => !c.collected && c.z < cullZ);
  world.powerUps = world.powerUps.filter((p) => !p.collected && p.z < cullZ);
}

/** Spawns high-altitude aerial coin ribbons, magnet power-ups, and oncoming sky flying cars along player lanes. */
function spawnSkyCoinRibbon(
  world: RunnerWorld,
  lane: Lane,
  startZ: number,
  count: number,
  spacing: number,
  withMagnet: boolean,
): void {
  const x = laneToX(lane);
  for (let i = 0; i < count; i++) {
    const waveY = DRONE_FLIGHT_ALTITUDE_M + 0.85 + Math.sin((i / Math.max(1, count - 1)) * Math.PI) * 0.65;
    world.coins.push({
      id: world.nextEntityId++,
      lane,
      x,
      y: waveY,
      z: startZ - i * spacing,
      collected: false,
      magnetized: false,
    });
  }
  if (withMagnet) {
    world.powerUps.push({
      id: world.nextEntityId++,
      type: 'magnet',
      lane,
      y: DRONE_FLIGHT_ALTITUDE_M + 1.0,
      z: startZ - Math.max(6, (count * spacing) * 0.45),
      collected: false,
    });
  }
}

function spawnSkyCarWave(world: RunnerWorld, spawnZ: number): void {
  const lanes: Lane[] = [-1, 0, 1];
  // Always keep at least 1 guaranteed safe open sky lane so every oncoming wave is cleanly dodgeable
  const safeLane = lanes[Math.floor(nextRandom(world) * 3)] ?? 0;
  const candidateLanes = lanes.filter((l) => l !== safeLane);
  const roadIntensity = computeRoadDifficultyIntensity(world.player.distance, world.player.runnerLevel);
  const spawnTwoCars = nextRandom(world) < Math.min(0.68, 0.34 + roadIntensity * 0.32);
  const chosenLanes: Lane[] = spawnTwoCars
    ? candidateLanes
    : [candidateLanes[Math.floor(nextRandom(world) * candidateLanes.length)] ?? (safeLane === 0 ? 1 : 0)];

  const speedScale = computeTrafficSpeedScaleForDistance(
    world.player.distance,
    world.player.difficulty,
    false,
  );
  for (let i = 0; i < chosenLanes.length; i++) {
    const lane = chosenLanes[i];
    world.skyCars.push({
      id: world.nextEntityId++,
      lane,
      x: laneToX(lane),
      y: DRONE_FLIGHT_ALTITUDE_M + 0.55,
      z: spawnZ - i * 3.5,
      // Oncoming straight toward the player (+Z) in the player's sky lane
      speedZ: (16 + nextRandom(world) * 8) * Math.min(1.55, speedScale),
      width: 2.15,
      height: 1.9,
      length: 4.5,
      variantIndex: Math.floor(nextRandom(world) * 10),
      destroyed: false,
    });
  }
  // Place a tempting coin ribbon in the safe sky lane to guide players visually!
  spawnSkyCoinRibbon(world, safeLane, spawnZ + 8, 5, 2.8, false);
}

function pickSafeObstacleForLane(
  world: RunnerWorld,
  lane: Lane,
  z: number,
  speedScale: number,
  preferredRoll: number,
): { type: ObstacleType; spawnZ: number } | null {
  const preferred: ObstacleType =
    preferredRoll < 0.36
      ? 'car'
      : preferredRoll < 0.58
        ? 'train'
        : preferredRoll < 0.74
          ? 'drone'
          : preferredRoll < 0.87
            ? 'low_barrier'
            : 'high_barrier';

  const candidates: ObstacleType[] = [preferred, 'car', 'drone', 'low_barrier', 'high_barrier', 'train'];
  for (const cand of candidates) {
    const spawnZ = z - (cand === 'train' ? 4 : 0);
    if (canSpawnInLaneWithoutClipping(world, cand, lane, spawnZ, speedScale)) {
      return { type: cand, spawnZ };
    }
  }
  return null;
}

function spawnTrackPattern(world: RunnerWorld, z: number): void {
  const diffCfg = resolveActiveDifficultyConfig(world.player);
  const progress = Math.min(1, world.player.distance / 1100);
  const roadIntensity = computeRoadDifficultyIntensity(world.player.distance, world.player.runnerLevel);
  const isTrafficFrenzy = world.player.activeZoneEvent === 'traffic_frenzy';
  const speedScale = computeTrafficSpeedScaleForDistance(
    world.player.distance,
    diffCfg.id,
    isTrafficFrenzy,
  );
  const roll = nextRandom(world);

  // Deterministic distance-based Crossing Train schedule:
  // Starts strictly at 300m intervals, tightening down to 100m intervals as distance & difficulty increase.
  // Hold normal traffic spawning while waiting for the 30m approach buffer to clear so crossing trains
  // are ALWAYS spawned reliably instead of deadlocking against the previous row.
  const spawnDist = Math.max(0, -z);
  if (spawnDist >= world.nextCrossTrainDistance) {
    const hasNearbyCrossTrain = world.obstacles.some(
      (o) => !o.destroyed && o.type === 'cross_train' && Math.abs(o.z - z) < 52,
    );
    if (hasNearbyCrossTrain) {
      return;
    }

    const crossLen = getObstacleLength('cross_train');
    let safeCrossZ = z;
    for (const other of world.obstacles) {
      if (other.destroyed || other.type === 'cross_train') continue;
      if (other.z >= safeCrossZ) {
        const minCrossZ =
          other.z - (other.length + crossLen) * 0.5 - CROSS_TRAIN_CLEAR_BEFORE_M - 0.5;
        if (minCrossZ < safeCrossZ) {
          safeCrossZ = minCrossZ;
        }
      }
    }

    if (!canSpawnInLaneWithoutClipping(world, 'cross_train', 0, safeCrossZ, speedScale)) {
      // Wait cleanly without spawning normal traffic so the next step opens the full clear zone
      return;
    }

    const crossObs = createObstacle(
      world.nextEntityId++,
      'cross_train',
      0,
      safeCrossZ,
      1 + roadIntensity * 0.6,
    );
    // Rotate across all 3 road lanes (-1 Left, 0 Center, +1 Right) so each crossing stops on a different lane!
    const candidateLanes = LANES.filter((l) => l !== world.lastCrossTrainLane);
    const lanePool = candidateLanes.length > 0 ? candidateLanes : LANES;
    const targetLane = lanePool[Math.floor(nextRandom(world) * lanePool.length)] ?? 0;
    world.lastCrossTrainLane = targetLane;

    // Exact road lane center X (-3.2, 0, or +3.2) — ZERO offset!
    const targetGapX = laneToX(targetLane);
    const dir: -1 | 1 = nextRandom(world) < 0.5 ? -1 : 1;
    // Spawn crossing train completely off-track past sidewalks.
    // Right as the runner reaches 20m from the track, it blasts across and brakes to a crisp dead stop!
    const entryDist = 19.5;
    const entrySpeed = 44.0 + roadIntensity * 8.0;
    crossObs.lane = targetLane;
    crossObs.crossDir = dir;
    crossObs.targetGapX = targetGapX;
    crossObs.gapCenterX = targetGapX - dir * entryDist;
    crossObs.gapWidth = Math.max(4.1, 4.45 - roadIntensity * 0.25);
    crossObs.crossMaxSpeed = entrySpeed;
    crossObs.crossSpeed = 0;
    crossObs.crossStopped = false;
    crossObs.crossRange = Math.max(Math.abs(crossObs.gapCenterX), LANE_WIDTH * 1.65 + 14.0);
    world.obstacles.push(crossObs);

    // Arcing jump coins leading directly through the exact stopped road-lane gap!
    spawnCoinLine(world, targetLane, safeCrossZ + 5.2, 6, 2.05, true);
    // Reserve full open runway past the crossing train before next traffic pattern spawns
    world.nextSpawnZ = Math.min(
      world.nextSpawnZ,
      safeCrossZ - crossObs.length * 0.5 - CROSS_TRAIN_CLEAR_AFTER_M,
    );
    const spawnedDist = Math.max(spawnDist, Math.max(0, -safeCrossZ));
    const nextInterval = computeCrossTrainInterval(spawnedDist, diffCfg.id);
    world.nextCrossTrainDistance = spawnedDist + nextInterval;
    return;
  }

  // Pick a guaranteed clearable lane that NEVER gets blocked by an un-clearable vehicle wall
  const safeLaneIdx = Math.floor(nextRandom(world) * 3);
  const safeLane = LANES[safeLaneIdx];

  // Decide how many lanes have full obstacles (1 or 2, never 3 full vehicle walls at the same Z)
  const twoLanes =
    roll <
    Math.min(
      0.9,
      diffCfg.twoLaneBaseChance + progress * 0.34 + roadIntensity * 0.18 + (isTrafficFrenzy ? 0.14 : 0),
    );
  const blockedLanes = LANES.filter((l) => l !== safeLane);

  const activeEventCfg = getZoneEventConfig(world.player.activeZoneEvent);
  const coinBoostMult = activeEventCfg?.coinSpawnMultiplier ?? 1;
  const isCoinSurge = coinBoostMult > 1.25;
  const baseCoinCount = isCoinSurge ? 9 : 5;
  const safeLaneCoinCount = isCoinSurge ? 10 : 6;
  const coinSpacing = isCoinSurge ? 1.85 : 2.55;

  if (!twoLanes) {
    const targetLane = LANES[Math.floor(nextRandom(world) * 3)];
    const typeRoll = nextRandom(world);
    const chosen = pickSafeObstacleForLane(world, targetLane, z, speedScale, typeRoll);
    if (chosen) {
      world.obstacles.push(
        createObstacle(world.nextEntityId++, chosen.type, targetLane, chosen.spawnZ, speedScale),
      );

      // Staggered Split-Lane Weave Wave (after 135m): add an offset oncoming car/drone in an adjacent lane
      if (world.player.distance > 135 && nextRandom(world) < 0.38 + roadIntensity * 0.34) {
        const adjacentLanes = LANES.filter((l) => l !== targetLane);
        const weaveLane = adjacentLanes[Math.floor(nextRandom(world) * adjacentLanes.length)];
        const weaveZ = z - 12.8;
        const weaveSpeed = speedScale * (1 + roadIntensity * 0.1);
        const weavePick = pickSafeObstacleForLane(world, weaveLane, weaveZ, weaveSpeed, nextRandom(world) * 0.65);
        if (weavePick) {
          world.obstacles.push(
            createObstacle(world.nextEntityId++, weavePick.type, weaveLane, weavePick.spawnZ, weaveSpeed),
          );
        }
      }

      if (chosen.type === 'low_barrier') {
        spawnCoinLine(world, targetLane, z + 4.5, baseCoinCount, isCoinSurge ? 1.9 : 2.2, true);
      } else {
        const coinLane = targetLane === 0 ? 1 : 0;
        spawnCoinLine(world, coinLane as Lane, z + 3, baseCoinCount, coinSpacing, false);
        if (isCoinSurge) {
          const secondCoinLane = targetLane === -1 ? 1 : -1;
          spawnCoinLine(world, secondCoinLane as Lane, z + 2, 7, 1.95, false);
        }
      }
    }
  } else {
    // Express-lane boost on one of the two traffic lanes at higher road difficulty
    const expressIdx = roadIntensity > 0.32 ? Math.floor(nextRandom(world) * blockedLanes.length) : -1;
    blockedLanes.forEach((lane, idx) => {
      const laneSpeedScale = idx === expressIdx ? speedScale * 1.12 : speedScale;
      const typeRoll = nextRandom(world);
      const chosen = pickSafeObstacleForLane(world, lane, z, laneSpeedScale, typeRoll);
      if (chosen) {
        world.obstacles.push(
          createObstacle(world.nextEntityId++, chosen.type, lane, chosen.spawnZ, laneSpeedScale),
        );
      }
    });

    // Triple-Lane Parkour Action Gate (unlocked after 95m): 3rd lane carries a jumpable low_barrier or slideable high_barrier
    const actionGateChance = Math.min(0.72, 0.28 + roadIntensity * 0.44);
    if (world.player.distance > 95 && nextRandom(world) < actionGateChance) {
      const hurdleType: ObstacleType = nextRandom(world) < 0.54 ? 'low_barrier' : 'high_barrier';
      if (canSpawnInLaneWithoutClipping(world, hurdleType, safeLane, z, 1)) {
        world.obstacles.push(createObstacle(world.nextEntityId++, hurdleType, safeLane, z, 1));
        spawnCoinLine(world, safeLane, z + 4.5, baseCoinCount, isCoinSurge ? 1.9 : 2.2, hurdleType === 'low_barrier');

        // Parkour Combo Hurdle Chain (unlocked after 200m): follow vault/jump with slide (or vice versa) ~13.5m later
        if (world.player.distance > 200 && nextRandom(world) < 0.22 + roadIntensity * 0.32) {
          const followUpType: ObstacleType = hurdleType === 'low_barrier' ? 'high_barrier' : 'low_barrier';
          const followUpZ = z - 13.5;
          if (canSpawnInLaneWithoutClipping(world, followUpType, safeLane, followUpZ, 1)) {
            world.obstacles.push(createObstacle(world.nextEntityId++, followUpType, safeLane, followUpZ, 1));
          }
        }
      } else {
        spawnCoinLine(world, safeLane, z + 4, safeLaneCoinCount, coinSpacing, false);
      }
    } else {
      // Staggered Split-Lane Chicane in the open lane ~13m ahead after 155m for rhythmic S-curve dodging
      if (world.player.distance > 155 && nextRandom(world) < 0.26 + roadIntensity * 0.28) {
        const chicaneZ = z - 13.2;
        const chicaneType: ObstacleType = nextRandom(world) < 0.55 ? 'car' : 'drone';
        if (canSpawnInLaneWithoutClipping(world, chicaneType, safeLane, chicaneZ, speedScale)) {
          world.obstacles.push(
            createObstacle(world.nextEntityId++, chicaneType, safeLane, chicaneZ, speedScale),
          );
        }
      }
      spawnCoinLine(world, safeLane, z + 4, safeLaneCoinCount, coinSpacing, false);
    }

    // Neon-Leak bonus overhead arc coins along an alternate lane for risk/reward grabs
    if (isCoinSurge && blockedLanes.length > 0) {
      const bonusLane = blockedLanes[Math.floor(nextRandom(world) * blockedLanes.length)];
      spawnCoinLine(world, bonusLane, z - 6, 5, 2.0, true);
    }
  }

  // Power-up spawn chance (~21%, boosted during coin surges) including Fly Drone pickup replacing Nitro
  if (nextRandom(world) < (isCoinSurge ? 0.27 : 0.21)) {
    const pRoll = nextRandom(world);
    const pType: PowerUpType =
      pRoll < 0.26
        ? 'magnet'
        : pRoll < 0.50
          ? 'multiplier'
          : pRoll < 0.72
            ? 'hoverboard'
            : 'drone';
    world.powerUps.push({
      id: world.nextEntityId++,
      type: pType,
      lane: safeLane,
      y: pType === 'drone' ? 1.25 : 1.08,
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
    vaulted: false,
    vaultStyle: 'none',
    slid: false,
    landed: false,
    landingImpact: 0,
    fastFell: false,
    laneSwitched: false,
    hoverboardActivated: false,
    droneActivated: false,
    flyingCarCrash: false,
    zoneEventStarted: null,
    zoneEventEnded: null,
    speedSurgeTriggered: false,
    droneLaserWarning: false,
    droneLaserFired: false,
    shieldSavedCrash: false,
    crashed: false,
  };

  const p = world.player;
  if (!p.alive) return events;

  // Track total active run time for balanced Time + Distance speed progression
  p.runElapsedSec += dt;

  // Decay trauma, landing thud impulse, takeoff spring impulse, slide recovery, and knee-compression pitch kick
  p.trauma = Math.max(0, p.trauma - dt * 1.9);
  p.landingImpulse = Math.max(0, p.landingImpulse - dt * 4.8);
  p.landingPitchKick = Math.max(0, p.landingPitchKick - dt * 5.6);
  p.jumpTakeoffImpulse = Math.max(0, p.jumpTakeoffImpulse - dt * 7.2);
  p.slideRecoveryTimer = Math.max(0, p.slideRecoveryTimer - dt);

  if (p.hitstopTimer > 0) {
    p.hitstopTimer = Math.max(0, p.hitstopTimer - dt);
    return events;
  }

  // Buff & invulnerability timers
  if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  if (p.magnetTimer > 0) p.magnetTimer = Math.max(0, p.magnetTimer - dt);
  if (p.multiplierTimer > 0) p.multiplierTimer = Math.max(0, p.multiplierTimer - dt);
  if (p.hoverboardTimer > 0) p.hoverboardTimer = Math.max(0, p.hoverboardTimer - dt);
  if (p.droneTimer > 0) {
    p.droneTimer = Math.max(0, p.droneTimer - dt);
    if (p.droneTimer <= 0) {
      // Trigger gentle landing grace invulnerability so returning to street level never instant-crashes
      p.droneLandingGraceDone = false;
      p.invulnTimer = Math.max(p.invulnTimer, 2.0);
    }
  }

  // Dynamic Random Zone Event Scheduler (8 live highway events)
  if (p.activeZoneEvent) {
    p.zoneEventTimer = Math.max(0, p.zoneEventTimer - dt);
    if (p.zoneEventTimer <= 0) {
      events.zoneEventEnded = p.activeZoneEvent;
      world.eventsSurvived += 1;
      p.activeZoneEvent = null;
      p.zoneEventDuration = 0;
      p.zoneEventCooldown = 14 + nextRandom(world) * 7;
    }
  } else if (p.distance >= 110) {
    p.zoneEventCooldown = Math.max(0, p.zoneEventCooldown - dt);
    if (p.zoneEventCooldown <= 0) {
      const startedId = triggerZoneEvent(world);
      events.zoneEventStarted = startedId;
      const startedCfg = getZoneEventConfig(startedId);
      if (startedCfg && startedCfg.speedMultiplier > 1.0) {
        events.speedSurgeTriggered = true;
      }
    }
  }

  // Input buffers
  if (p.jumpBufferTimer > 0) p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
  if (p.slideBufferTimer > 0) p.slideBufferTimer = Math.max(0, p.slideBufferTimer - dt);

  // Activate Hoverboard shield (immediately cancels any active slide — hoverboard is jump-only!)
  if (world.pendingHoverboard) {
    world.pendingHoverboard = false;
    if (p.hoverboardCharges > 0 && p.hoverboardTimer <= 0) {
      p.hoverboardCharges -= 1;
      p.hoverboardTimer = p.hoverboardMaxDuration;
      p.isSliding = false;
      p.slideTimer = 0;
      p.slideBufferTimer = 0;
      p.isFastFalling = false;
      events.hoverboardActivated = true;
    }
  }

  // Responsive lane switching with rapid double-swipe input queue (so fast left->right double-swipes never drop)
  if (world.laneQueue.length > 0 || world.pendingLaneDelta !== 0) {
    const queuedDelta: -1 | 1 | 0 =
      world.laneQueue.length > 0 ? world.laneQueue.shift()! : world.pendingLaneDelta;
    world.pendingLaneDelta = world.laneQueue.length > 0 ? world.laneQueue[0] : 0;
    if (queuedDelta !== 0) {
      const nextLane = Math.max(-1, Math.min(1, p.targetLane + queuedDelta)) as Lane;
      if (nextLane !== p.targetLane) {
        p.targetLane = nextLane;
        p.lane = nextLane;
        // Crisp athletic cornering body lean (stronger when mid-slide or sprinting)
        p.cameraRoll += queuedDelta * (p.isSliding ? -0.17 : -0.145);
        p.slideSide = queuedDelta > 0 ? 1 : -1;
        events.laneSwitched = true;
      }
    }
  }

  // Coyote time tracks brief grace window after leaving ground for crisp athletic jump feel
  if (p.isGrounded) {
    p.coyoteTimer = 0.125;
  } else {
    p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
  }

  // Advance active parkour barrier hand-vault timer
  if (p.vaultTimer > 0) {
    p.vaultTimer = Math.max(0, p.vaultTimer - dt);
    if (p.vaultTimer <= 0) {
      p.vaultStyle = 'none';
    }
  }

  // Jump execution (locked out while flying on the drone; buffered + coyote time on ground)
  if (p.droneTimer <= 0 && (world.pendingJump || p.jumpBufferTimer > 0) && (p.isGrounded || p.coyoteTimer > 0)) {
    const wasSliding = p.isSliding;
    const vaultBarrier = findVaultableLowBarrier(p, world.obstacles, 8.4);
    if (vaultBarrier) {
      const profile = resolveVaultProfileForDifficulty(p.difficulty, vaultBarrier.id);
      p.vy = profile.vaultVelocity + (wasSliding ? 0.45 : 0);
      p.vaultDuration = profile.durationSec;
      p.vaultTimer = profile.durationSec;
      p.vaultStyle = profile.style;
      p.vaultBarrierId = vaultBarrier.id;
      p.speed = Math.min(p.maxSpeed, p.speed + profile.speedBoost);
      if (profile.rollSign !== 0) {
        p.cameraRoll += profile.rollSign * -0.095;
      }
      events.vaulted = true;
      events.vaultStyle = profile.style;
    } else {
      // Difficulty-tuned athletic human jump pop (crisper at higher speeds/difficulties)
      const diffPop =
        p.difficulty === 'apex'
          ? 0.72
          : p.difficulty === 'extreme'
            ? 0.55
            : p.difficulty === 'turbo'
              ? 0.35
              : p.difficulty === 'classic'
                ? 0.15
                : 0;
      // Crouched slide-to-jump parkour spring cancel adds explosive athletic takeoff snap
      const slideSpringPop = wasSliding ? 0.62 : 0;
      p.vy = JUMP_VELOCITY + diffPop + slideSpringPop;
      if (wasSliding) {
        p.speed = Math.min(p.maxSpeed, p.speed + 1.35);
      }
      p.vaultTimer = 0;
      p.vaultStyle = 'none';
    }
    p.isGrounded = false;
    p.isSliding = false;
    p.isFastFalling = false;
    p.slideTimer = 0;
    p.coyoteTimer = 0;
    p.jumpBufferTimer = 0;
    p.jumpElapsed = 0;
    p.jumpTakeoffImpulse = wasSliding ? 1.28 : 1.12;
    p.slideRecoveryTimer = 0;
    // Alternate lead takeoff leg for authentic human jump asymmetry
    p.jumpSide = p.jumpSide === 1 ? -1 : 1;
    if (p.vaultTimer <= 0) {
      p.cameraRoll += p.jumpSide * -0.032;
    }
    events.jumped = true;
  } else if (!p.isGrounded && p.vaultTimer <= 0 && !p.isFastFalling && p.y > 0.12 && p.y < 1.55) {
    // Mid-air early-jump parkour grab: if player jumped slightly early before a low barrier, reach down and vault off its top rail!
    const midAirBarrier = findVaultableLowBarrier(p, world.obstacles, 3.8);
    if (midAirBarrier) {
      const profile = resolveVaultProfileForDifficulty(p.difficulty, midAirBarrier.id);
      p.vy = Math.max(p.vy, profile.vaultVelocity * 0.68);
      p.vaultDuration = profile.durationSec;
      p.vaultTimer = profile.durationSec;
      p.vaultStyle = profile.style;
      p.vaultBarrierId = midAirBarrier.id;
      p.speed = Math.min(p.maxSpeed, p.speed + profile.speedBoost * 0.75);
      if (profile.rollSign !== 0) {
        p.cameraRoll += profile.rollSign * -0.085;
      }
      events.vaulted = true;
      events.vaultStyle = profile.style;
    }
  }
  world.pendingJump = false;

  // Hoverboard strictly allows jumping & carving — never sliding!
  if (p.hoverboardTimer > 0) {
    p.isSliding = false;
    p.slideTimer = 0;
    p.slideBufferTimer = 0;
    world.pendingSlide = false;
  }

  // Slide execution (real athletic parkour hip-slide on ground with momentum entry lunge, or aerodynamic fast-fall slam dive in mid-air!)
  if (p.hoverboardTimer <= 0 && (world.pendingSlide || p.slideBufferTimer > 0)) {
    if (p.isGrounded) {
      if (!p.isSliding) {
        p.isSliding = true;
        p.slideTimer = SLIDE_DURATION;
        // Authentic athletic slide drop-in forward lunge momentum, hip-roll impulse & tarmac contact thump
        p.speed = Math.min(p.maxSpeed, p.speed + 2.15);
        p.cameraRoll += p.slideSide * -0.165;
        p.landingImpulse = Math.max(p.landingImpulse, 0.44);
        p.trauma = Math.max(p.trauma, 0.11);
        events.slid = true;
      } else {
        p.slideTimer = SLIDE_DURATION;
      }
      p.isFastFalling = false;
      p.slideBufferTimer = 0;
    } else if (world.pendingSlide) {
      // Mid-air slam dive pulls runner briskly to asphalt and chains cleanly into ground slide
      if (!p.isFastFalling) {
        events.fastFell = true;
      }
      p.isFastFalling = true;
      p.vy = Math.min(p.vy, -32.5);
      p.slideBufferTimer = 0.38;
    }
  }
  world.pendingSlide = false;

  // Slide timer with progressive kinetic asphalt friction scrub & crisp athletic push-up stand recovery
  if (p.isSliding) {
    p.slideTimer -= dt;
    if (p.isGrounded && p.speed > p.baseSpeed + 1.0) {
      const slideProgress = 1 - Math.max(0, p.slideTimer) / SLIDE_DURATION;
      const frictionRate = 0.45 + slideProgress * 1.45;
      p.speed = Math.max(p.baseSpeed, p.speed - frictionRate * dt);
    }
    if (p.slideTimer <= 0) {
      p.isSliding = false;
      p.slideTimer = 0;
      p.slideRecoveryTimer = 0.26;
    }
  }

  // Smooth exponential crouch blend for weighty physical camera drop & athletic stand-up recovery
  const targetSlideBlend = p.hoverboardTimer > 0 ? 0 : p.isSliding ? 1 : p.isFastFalling ? 0.38 : 0;
  const slideRate = targetSlideBlend > p.slideBlend ? 28 : 20;
  p.slideBlend += (targetSlideBlend - p.slideBlend) * (1 - Math.exp(-slideRate * dt));

  // Speed-adaptive athletic lateral spring damping & natural body-lean recovery
  const speedNormForSpring = Math.max(
    0,
    Math.min(1, (p.speed - p.baseSpeed) / Math.max(1, p.maxSpeed - p.baseSpeed)),
  );
  const dynamicLaneK = LANE_SPRING_K + speedNormForSpring * 5.2;
  const targetX = laneToX(p.targetLane);
  const lateralBlend = 1 - Math.exp(-dynamicLaneK * dt);
  const prevX = p.x;
  p.x += (targetX - p.x) * lateralBlend;
  // Subtle lateral traction counter-lean as the runner plants feet into the new lane
  const lateralSpeed = dt > 0.0001 ? (p.x - prevX) / dt : 0;
  const targetRollFromVel = Math.max(-0.045, Math.min(0.045, -lateralSpeed * 0.0022));
  p.cameraRoll += (targetRollFromVel - p.cameraRoll) * (1 - Math.exp(-12.5 * dt));

  // Fly Drone vertical flight envelope vs. grounded ballistic jump physics
  const targetDroneBlend = p.droneTimer > 0 ? 1 : 0;
  const droneBlendRate = targetDroneBlend > p.droneFlightBlend ? 2.8 : 2.6;
  p.droneFlightBlend +=
    (targetDroneBlend - p.droneFlightBlend) * (1 - Math.exp(-droneBlendRate * dt));
  if (p.droneFlightBlend < 0.002 && targetDroneBlend === 0) {
    p.droneFlightBlend = 0;
  }

  if (p.droneTimer > 0 || p.droneFlightBlend > 0.015) {
    const hoverWave = p.droneTimer > 0 ? Math.sin(p.runElapsedSec * 3.4) * 0.18 : 0;
    const targetFlightY = p.droneTimer > 0 ? DRONE_FLIGHT_ALTITUDE_M + hoverWave : 0;
    const verticalRate = p.droneTimer > 0 ? 3.2 : 3.5;
    p.y += (targetFlightY - p.y) * (1 - Math.exp(-verticalRate * dt));
    p.vy = 0;
    p.isSliding = false;
    p.slideTimer = 0;
    p.isFastFalling = false;
    p.isGrounded = p.droneTimer <= 0 && p.y <= 0.08;
    if (p.isGrounded) {
      p.y = 0;
      p.droneFlightBlend = 0;
      if (!p.droneLandingGraceDone) {
        p.droneLandingGraceDone = true;
        p.invulnTimer = Math.max(p.invulnTimer, 1.4);
      }
    }
  } else if (!p.isGrounded) {
    p.jumpElapsed += dt;
    let gravityScale = 1.0;
    if (p.isFastFalling) {
      gravityScale = 2.08;
    } else if (Math.abs(p.vy) < 3.9) {
      // Graceful athletic hang-time poise at jump apex for crisp obstacle clearance & parkour flow
      gravityScale = 0.60;
    } else if (p.vy < 0) {
      // Weighted, grounded downward pull on descent
      gravityScale = 1.46;
    } else {
      // Crisp, energetic upward launch phase
      gravityScale = 1.04;
    }
    if (p.activeZoneEvent === 'zero_g_surge' && !p.isFastFalling) {
      gravityScale *= 0.70;
    }
    p.y += p.vy * dt;
    p.vy -= GRAVITY * gravityScale * dt;
    if (p.y <= 0) {
      const impactIntensity = Math.min(1.25, Math.max(0.40, Math.abs(p.vy) / 19.5));
      const wasFastFall = p.isFastFalling;
      p.y = 0;
      p.vy = 0;
      p.isGrounded = true;
      p.isFastFalling = false;
      p.jumpElapsed = 0;
      p.coyoteTimer = 0.125;
      // Authentic human knee-compression shock absorption + natural forward head-nod on landing
      const slamBoost = wasFastFall ? 0.28 : 0;
      p.landingImpulse = Math.max(p.landingImpulse, 0.54 + impactIntensity * 0.48 + slamBoost);
      p.landingPitchKick = Math.max(p.landingPitchKick, 0.48 + impactIntensity * 0.48 + slamBoost);
      p.trauma = Math.max(p.trauma, 0.12 + impactIntensity * 0.12 + slamBoost * 0.55);
      events.landed = true;
      events.landingImpact = Math.min(1.25, impactIntensity + slamBoost);
    }
  }

  // Realistic strictly monotonic distance-based running speed curve (0 → 100 km/h on foot — ZERO dip ever!)
  // Hoverboard rides at 120 km/h base (Shop Lv.1..5 scales up to 140 km/h)
  // Nitro boost strictly caps at 150 km/h MAX (41.67 m/s)
  const accelScale = p.accelPerSec / 0.42;
  // Decaying standing-start kick guarantees fast, punchy launch from 0 km/h while remaining strictly monotonic at every meter
  const launchKickMps = 9.0 * Math.exp(-p.distance / 18);
  const cruiseTargetSpeed = Math.min(
    FOOT_MAX_SPEED_MPS,
    computeTargetSpeedForDistance(p.distance, p.baseSpeed, p.maxSpeed, accelScale) + launchKickMps,
  );

  const activeZoneCfg = getZoneEventConfig(p.activeZoneEvent);
  const targetZoneBlend = activeZoneCfg ? 1 : 0;
  const zoneBlendRate = targetZoneBlend > p.zoneSpeedBlend ? 5.2 : 3.2;
  p.zoneSpeedBlend += (targetZoneBlend - p.zoneSpeedBlend) * (1 - Math.exp(-zoneBlendRate * dt));
  if (p.zoneSpeedBlend < 0.002 && targetZoneBlend === 0) {
    p.zoneSpeedBlend = 0;
  }

  const targetBoardBlend = p.hoverboardTimer > 0 ? 1 : 0;
  const boardBlendRate = targetBoardBlend > p.boardSpeedBlend ? 7.5 : 4.2;
  p.boardSpeedBlend +=
    (targetBoardBlend - p.boardSpeedBlend) * (1 - Math.exp(-boardBlendRate * dt));
  if (p.boardSpeedBlend < 0.002 && targetBoardBlend === 0) {
    p.boardSpeedBlend = 0;
  }

  const boardTargetMps = Math.min(
    MAX_BOOSTED_SPEED_MPS,
    getHoverboardSpeedKmh(p.boardSpeedLevel ?? 1) * KMH_TO_MPS,
  );
  const rawZoneSpeedMult = activeZoneCfg?.speedMultiplier ?? 1;
  const activeZoneSpeedMult = 1 + (rawZoneSpeedMult - 1) * p.zoneSpeedBlend;

  let desiredSpeedMps = cruiseTargetSpeed * activeZoneSpeedMult;
  if (p.hoverboardTimer > 0) {
    desiredSpeedMps = Math.max(desiredSpeedMps, boardTargetMps);
  }
  if (p.droneTimer > 0) {
    desiredSpeedMps = Math.max(desiredSpeedMps, MAX_BOOSTED_SPEED_MPS * 0.96);
  }
  // Strict global ceiling: NEVER exceeds 100 km/h MAX (foot, hoverboard, fly drone, or zone surge)!
  desiredSpeedMps = Math.min(FOOT_MAX_SPEED_MPS, Math.max(0, desiredSpeedMps));

  if (p.droneTimer > 0) {
    p.speed += (desiredSpeedMps - p.speed) * (1 - Math.exp(-4.2 * dt));
  } else if (p.hoverboardTimer > 0) {
    p.speed += (desiredSpeedMps - p.speed) * (1 - Math.exp(-5.4 * dt));
  } else if (activeZoneCfg && activeZoneCfg.speedMultiplier > 1) {
    p.speed += (desiredSpeedMps - p.speed) * (1 - Math.exp(-4.6 * dt));
  } else if (p.speed > desiredSpeedMps + 0.15) {
    const excessSpeed = p.speed - desiredSpeedMps;
    const easeRate = excessSpeed > 2.4 ? 3.2 : 0.85;
    p.speed += (desiredSpeedMps - p.speed) * (1 - Math.exp(-easeRate * dt));
  } else if (p.speed < 18.0) {
    // Fast, responsive sprinter acceleration rising strictly monotonically from 0 km/h (never overshoots desiredSpeedMps)
    const sprintAccel = (26.0 - p.speed * 0.45) * Math.max(0.9, Math.min(1.5, accelScale));
    p.speed = Math.min(desiredSpeedMps, p.speed + Math.max(4.8, sprintAccel) * dt);
  } else {
    p.speed += (desiredSpeedMps - p.speed) * (1 - Math.exp(-5.2 * dt));
  }

  // Final strict speed ceiling enforcement (never exceeds 100 km/h MAX)
  p.speed = Math.min(FOOT_MAX_SPEED_MPS, Math.max(0, p.speed));

  // Detect natural high-speed tier crossings (every +25 km/h) so speed increase sound FX fire dynamically
  const liveSpeedKmh = p.speed * 3.6;
  const currentMilestone = Math.floor(liveSpeedKmh / 25) * 25;
  if (currentMilestone >= p.lastSpeedMilestoneKmh + 25 && liveSpeedKmh >= 75) {
    p.lastSpeedMilestoneKmh = currentMilestone;
    events.speedSurgeTriggered = true;
  }

  const dz = p.speed * dt;
  p.z -= dz;
  p.distance += dz;

  // Authentic real-world running cadence: crisp athletic footfalls that stretch naturally with speed (3.0 -> 4.3 steps/s)
  if (p.isGrounded && !p.isSliding && p.hoverboardTimer <= 0 && p.droneTimer <= 0) {
    const strideFreqScale = 1.48 / (1 + speedNormForSpring * 0.22);
    p.bobPhase += dz * strideFreqScale;
  }

  // Score accumulation (with 2x multiplier, Drone Sky 2x bonus, Zone Event bonus, Highway Stage & difficulty bonus)
  const mult = p.multiplierTimer > 0 ? 2 : 1;
  const droneScoreMult = p.droneTimer > 0 ? 2 : 1;
  const zoneScoreMult = activeZoneCfg?.scoreMultiplier ?? 1;
  const stageInfo = computeHighwayStage(p.distance, p.difficulty);
  p.score +=
    dz * 2.5 * mult * droneScoreMult * zoneScoreMult * (p.difficultyScoreScale + stageInfo.scoreBonus);

  // Advance moving vehicles toward +Z & laterally oscillate crossing trains across the road
  for (const obs of world.obstacles) {
    if (obs.destroyed) continue;
    if (obs.type === 'cross_train') {
      if (obs.targetGapX !== undefined) {
        if (obs.crossStopped) {
          obs.gapCenterX = obs.targetGapX;
          obs.crossSpeed = 0;
          continue;
        }
        const dir = obs.crossDir ?? 1;
        const distAhead = p.z - obs.z;
        // Trigger strictly when the character is at 20m distance from the track!
        // Train crosses rapidly from off-screen and air-brakes cleanly onto targetGapX before arrival.
        const triggerDist = 20.0;
        if (distAhead > triggerDist) {
          // Stay completely hidden off-track until the 20m crossing trigger fires
          obs.crossSpeed = 0;
          continue;
        }
        const maxSpd = Math.max(obs.crossMaxSpeed ?? 44.0, p.speed * 1.65 + 14.0);
        const curGap = obs.gapCenterX ?? 0;
        const remaining = (obs.targetGapX - curGap) * dir;
        if (remaining <= 0.03) {
          obs.gapCenterX = obs.targetGapX;
          obs.crossSpeed = 0;
          obs.crossStopped = true;
          continue;
        }
        // High-speed entry -> smooth kinematic air-brake deceleration to a dead stop at exact targetGapX
        const brakeZone = 5.5;
        const speedFactor = remaining < brakeZone ? Math.max(0.16, Math.sqrt(remaining / brakeZone)) : 1.0;
        const liveSpd = maxSpd * speedFactor;
        const step = liveSpd * dt;
        if (step >= remaining) {
          obs.gapCenterX = obs.targetGapX;
          obs.crossSpeed = 0;
          obs.crossStopped = true;
        } else {
          obs.gapCenterX = curGap + dir * step;
          obs.crossSpeed = liveSpd;
        }
        continue;
      }

      // Legacy fallback: strictly one-directional glide (never reverses/bounces!)
      const maxTravel = obs.crossRange ?? LANE_WIDTH * 1.65 + 4.0;
      const spd = obs.crossSpeed ?? 1.05;
      const dir = obs.crossDir ?? 1;
      const prevGap = obs.gapCenterX ?? 0;
      let nextGap = prevGap + dir * spd * dt;
      if (dir > 0 && nextGap > maxTravel) {
        nextGap = maxTravel;
      } else if (dir < 0 && nextGap < -maxTravel) {
        nextGap = -maxTravel;
      }
      obs.gapCenterX = nextGap;
      continue;
    }
    if (obs.speedZ === 0) continue;
    if (obs.z <= p.z - 140) continue;

    // Continuously escalate approaching cars and buses (trains) smoothly with run distance
    if (obs.type === 'car' || obs.type === 'train') {
      const liveTrafficScale = computeTrafficSpeedScaleForDistance(
        p.distance,
        p.difficulty,
        p.activeZoneEvent === 'traffic_frenzy',
      );
      const targetObsSpeed = getObstacleBaseSpeed(obs.type, liveTrafficScale);
      if (targetObsSpeed > obs.speedZ) {
        obs.speedZ += (targetObsSpeed - obs.speedZ) * (1 - Math.exp(-1.4 * dt));
      }
    }

    let nextZ = obs.z + obs.speedZ * dt;
    let maxAllowedZ = Infinity;

    for (const other of world.obstacles) {
      if (other.id === obs.id || other.destroyed) continue;
      if (other.type === 'cross_train') {
        if (other.z > obs.z) {
          // Hold oncoming traffic well behind the crossing train landing zone until the runner clears it
          const buffer = p.z >= other.z ? CROSS_TRAIN_CLEAR_AFTER_M : 3.5;
          const limitZ = other.z - other.length * 0.5 - obs.length * 0.5 - buffer;
          if (limitZ < maxAllowedZ) maxAllowedZ = limitZ;
        }
        continue;
      }
      if (other.lane !== obs.lane) continue;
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

  // Magnet attraction & Three.js Box3 Coin collection (pull toward hip/waist height so coins NEVER block camera lens!)
  const playerCenterY = p.y + (p.isSliding ? 0.38 : 0.52);
  const magnetFieldActive = p.magnetTimer > 0 || p.activeZoneEvent === 'mag_rush';
  for (const coin of world.coins) {
    if (coin.collected) continue;

    if (magnetFieldActive) {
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
  }

  const pickedCoinCount = detectCoinPickupsBox3(p, world.coins, _coinPickupScratch);
  world.collectedCoinEventCount = 0;
  for (let i = 0; i < pickedCoinCount; i++) {
    const coin = world.coins[_coinPickupScratch[i]];
    coin.collected = true;
    if (world.collectedCoinEventCount < 8) {
      const base = world.collectedCoinEventCount * 3;
      world.collectedCoinCoords[base] = coin.x;
      world.collectedCoinCoords[base + 1] = coin.y;
      world.collectedCoinCoords[base + 2] = coin.z;
      world.collectedCoinEventCount += 1;
    }
    const coinValue =
      p.activeZoneEvent === 'golden_jackpot'
        ? 3
        : p.multiplierTimer > 0 ||
            p.activeZoneEvent === 'mag_rush' ||
            p.activeZoneEvent === 'eclipse_blackout' ||
            p.activeZoneEvent === 'solar_gold_rush' ||
            p.activeZoneEvent === 'cyber_phantom'
          ? 2
          : 1;
    p.runCoins += coinValue;
    p.score += 15 * coinValue * p.difficultyScoreScale;
    p.comboCount += 1;
    events.coinsCollected += coinValue;
  }

  // Three.js Box3 Power-Up pickups
  const pickedPuCount = detectPowerUpPickupsBox3(p, world.powerUps, _powerUpPickupScratch);
  for (let i = 0; i < pickedPuCount; i++) {
    const pu = world.powerUps[_powerUpPickupScratch[i]];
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
        p.isSliding = false;
        p.slideTimer = 0;
        p.slideBufferTimer = 0;
        p.isFastFalling = false;
        events.hoverboardActivated = true;
      }
    } else if (pu.type === 'drone') {
      // Grab Fly Drone: lift player into the sky corridor above bridges with oncoming flying cars, coins & magnets!
      p.droneTimer = p.droneMaxDuration;
      p.droneLandingGraceDone = false;
      p.isSliding = false;
      p.slideTimer = 0;
      p.isFastFalling = false;
      p.isGrounded = false;
      p.trauma = Math.max(p.trauma, 0.25);
      // Clear previous sky wave schedule and immediately spawn lush sky coins + a sky Magnet + first flying car wave!
      world.skyCars = [];
      world.nextSkyCoinZ = p.z - 28;
      world.nextSkyWaveZ = p.z - 68;
      spawnSkyCoinRibbon(world, p.targetLane, p.z - 24, 9, 2.8, true);
      spawnSkyCoinRibbon(world, p.targetLane === 0 ? 1 : 0, p.z - 46, 7, 2.8, false);
      spawnSkyCarWave(world, p.z - 76);
      events.droneActivated = true;
    }
  }

  // Advance sky flying cars heading straight toward the player (+Z) & spawn sky coins/magnets during Drone Flight
  if (p.droneTimer > 0) {
    while (world.nextSkyCoinZ > p.z - 150) {
      const coinLane: Lane = ([-1, 0, 1] as Lane[])[Math.floor(nextRandom(world) * 3)] ?? 0;
      const dropMagnet = nextRandom(world) < 0.34;
      spawnSkyCoinRibbon(world, coinLane, world.nextSkyCoinZ, 7, 2.8, dropMagnet);
      world.nextSkyCoinZ -= 26 + nextRandom(world) * 14;
    }
    while (world.nextSkyWaveZ > p.z - 175) {
      spawnSkyCarWave(world, world.nextSkyWaveZ);
      world.nextSkyWaveZ -= 42 + nextRandom(world) * 16;
    }
  }
  for (const sc of world.skyCars) {
    if (sc.destroyed) continue;
    sc.z += sc.speedZ * dt;
  }

  // Sky Flying Car Collision -> Game Over (only when actually flying near flight altitude!)
  if (p.y >= DRONE_FLIGHT_ALTITUDE_M - 3.6 && p.invulnTimer <= 0) {
    for (const sc of world.skyCars) {
      if (sc.destroyed) continue;
      if (Math.abs(sc.z - p.z) <= sc.length * 0.5 + 0.55 && Math.abs(sc.x - p.x) <= sc.width * 0.5 + 0.42) {
        sc.destroyed = true;
        p.alive = false;
        p.hitstopTimer = 0.095;
        p.trauma = 1.0;
        events.crashed = true;
        events.flyingCarCrash = true;
        break;
      }
    }
  }

  // High-performance Three.js Box3 Ground Obstacle collision check (skipped while soaring high above street level)
  if (p.alive && p.y < 4.5) {
    for (let guard = 0; guard < 4; guard++) {
      const collision = detectObstacleCollisionBox3(p, world.obstacles);
      if (!collision.hit || !collision.obstacle) break;
      const obs = collision.obstacle;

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
      p.hitstopTimer = 0.095;
      p.trauma = 1.0;
      events.crashed = true;
      break;
    }
  }

  // Overhead Tactical Drone Laser Beam Attacks (escalating difficulty, always leaves safe escape lanes!)
  if (p.alive) {
    const roadIntensity = computeRoadDifficultyIntensity(p.distance, p.runnerLevel);
    world.droneAttackCooldown = Math.max(0, world.droneAttackCooldown - dt);

    const isDroneBlitz = p.activeZoneEvent === 'drone_blitz';
    const nearCrossTrain = world.obstacles.some(
      (o) => !o.destroyed && o.type === 'cross_train' && o.z >= p.z - 52 && o.z <= p.z + 10,
    );
    if (
      !nearCrossTrain &&
      p.droneTimer <= 0 &&
      p.y < 4.5 &&
      (p.distance >= 75 || isDroneBlitz) &&
      world.droneAttackCooldown <= 0 &&
      world.droneLasers.length === 0
    ) {
      const dualStrike = (isDroneBlitz || roadIntensity >= 0.45) && nextRandom(world) < (isDroneBlitz ? 0.55 : 0.42);
      const targetLanes: Lane[] = [p.targetLane];
      if (dualStrike) {
        const otherLanes = ([-1, 0, 1] as Lane[]).filter((l) => l !== p.targetLane);
        const secondLane = otherLanes[Math.floor(nextRandom(world) * otherLanes.length)] ?? 0;
        targetLanes.push(secondLane);
      }
      const lockDur = Math.max(0.88, 1.32 - roadIntensity * 0.36);
      const fireDur = 0.82;
      targetLanes.forEach((lane, idx) => {
        world.droneLasers.push({
          id: world.nextEntityId++,
          lane,
          x: laneToX(lane),
          y: 3.75,
          z: p.z - (26 + idx * 5.5),
          phase: 'locking',
          phaseTimer: lockDur + idx * 0.16,
          lockDuration: lockDur + idx * 0.16,
          fireDuration: fireDur,
          beamLength: 8.5,
          hitConsumed: false,
        });
      });
      world.droneAttackCooldown = isDroneBlitz
        ? Math.max(2.6, 4.2 - roadIntensity * 1.4) + nextRandom(world) * 1.0
        : Math.max(5.5, 11.5 - roadIntensity * 5.2) + nextRandom(world) * 2.5;
      events.droneLaserWarning = true;
    }

    for (const strike of world.droneLasers) {
      strike.phaseTimer -= dt;
      if (strike.phase === 'locking') {
        // Swoop clearly into the player's upper-middle sightline below the top HUD while locking onto lane
        const desiredZ = p.z - Math.max(16.0, p.speed * 0.68);
        strike.z += (desiredZ - strike.z) * (1 - Math.exp(-7.5 * dt));
        strike.y += (3.05 - strike.y) * (1 - Math.exp(-6.5 * dt));
        if (strike.phaseTimer <= 0) {
          strike.phase = 'firing';
          strike.phaseTimer = strike.fireDuration;
          events.droneLaserFired = true;
        }
      } else if (strike.phase === 'firing') {
        // Hold beam position on the track so the player can dodge out of the lane!
        if (!strike.hitConsumed && p.invulnTimer <= 0) {
          const zDiff = Math.abs(p.z - strike.z);
          const xDiff = Math.abs(p.x - strike.x);
          if (zDiff <= strike.beamLength * 0.5 && xDiff <= 0.92) {
            strike.hitConsumed = true;
            if (p.hoverboardTimer > 0) {
              p.hoverboardTimer = 0;
              p.invulnTimer = 1.4;
              p.hitstopTimer = 0.05;
              p.trauma = 0.7;
              events.shieldSavedCrash = true;
            } else {
              p.alive = false;
              p.hitstopTimer = 0.095;
              p.trauma = 1.0;
              events.crashed = true;
            }
          }
        }
        if (strike.phaseTimer <= 0 || strike.z > p.z + 8) {
          strike.phase = 'departing';
          strike.phaseTimer = 0.65;
        }
      } else {
        strike.y += dt * 7.5;
        strike.z -= dt * 10;
      }
    }

    world.droneLasers = world.droneLasers.filter(
      (s) => !(s.phase === 'departing' && s.phaseTimer <= 0) && s.z <= p.z + 18,
    );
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
 * Deterministic Crossing Train distance interval:
 * Starts every 300m, then steps smoothly down toward 100m as distance & difficulty increase.
 */
export function computeCrossTrainInterval(
  distance: number,
  difficulty: DifficultyId,
): number {
  const d = Math.max(0, Number.isFinite(distance) ? distance : 0);
  if (difficulty === 'apex' || difficulty === 'extreme') {
    if (d >= 900) return 100;
    if (d >= 600) return 150;
    if (d >= 300) return 200;
    return 300;
  }
  if (difficulty === 'turbo') {
    if (d >= 1200) return 100;
    if (d >= 600) return 200;
    return 300;
  }
  // chill / classic: strictly every 300m -> 200m at 900m -> 100m at 1500m+
  if (d >= 1500) return 100;
  if (d >= 900) return 200;
  return 300;
}

/**
 * Realistic strictly monotonic distance-driven running speed curve (0 → maxSpeed, capped at 100 km/h on foot):
 * Smooth athletic sprint acceleration that rises continuously from 0 to 100 km/h with ZERO dip after 50 km/h
 * (Hoverboard rides at 120–140 km/h, Nitro caps at 150 km/h MAX).
 */
export function computeTargetSpeedForDistance(
  distance: number,
  baseSpeed: number,
  maxSpeed: number,
  accelScale = 1.0,
  _elapsedSec?: number,
): number {
  const d = Math.max(0, Number.isFinite(distance) ? distance : 0);
  const safeBase = Math.max(0, baseSpeed);
  const safeMax = Math.max(safeBase, maxSpeed);
  if (d <= 0) return safeBase;
  const span = safeMax - safeBase;
  const rate = Math.max(0.75, Math.min(1.65, accelScale));
  // Strictly monotonic fast ramp: brisk launch (0→67 km/h by ~60m) + punchy climb (67→98+ km/h by ~650m, 100 km/h cap)
  const launchFactor = 1 - Math.exp(-(d / 14) * rate);
  const cruiseFactor = 1 - Math.exp(-(d / 200) * rate);
  const progress = Math.min(1, launchFactor * 0.56 + cruiseFactor * 0.44);
  return Math.min(safeMax, safeBase + span * progress);
}

export interface CameraMotionBlurParams {
  strength: number;
  velX: number;
  velY: number;
  focalRadius: number;
}

/**
 * Pure speed-scaled motion blur strength curve used by the camera-based peripheral motion blur shader.
 */
export function computeMotionBlurStrength(
  speedKmh: number,
  hoverboardActive: boolean,
  alive: boolean,
): number {
  if (!alive) return 0;
  const speedFactor = Math.max(0, Math.min(1, (speedKmh - 55) / 95));
  const curved = Math.pow(speedFactor, 1.25);
  return 0.0015 + curved * 0.028 + (hoverboardActive ? 0.007 : 0);
}

/**
 * Pure camera-velocity motion blur parameters that simulate high-speed movement along outer
 * peripheral edges while keeping the central focal zone (focalRadius) crystal clear for all assets.
 */
export function computeCameraMotionBlurParams(
  speedKmh: number,
  lateralCamVel: number,
  verticalCamVel: number,
  hoverboardActive: boolean,
  alive: boolean,
): CameraMotionBlurParams {
  if (!alive) {
    return { strength: 0, velX: 0, velY: 0, focalRadius: 0.42 };
  }
  const baseStrength = computeMotionBlurStrength(speedKmh, hoverboardActive, alive);
  // Crisp peripheral side-edge blur that ramps smoothly above 76 km/h without muddying the center highway
  const highSpeedFactor = Math.max(0, Math.min(1, (speedKmh - 70) / 80));
  const strength = Math.min(0.024, baseStrength * (0.38 + highSpeedFactor * 0.62));
  // Subtle screen-space camera motion vector for lateral lane switches and jump/slide dives
  const velX = Math.max(-0.014, Math.min(0.014, lateralCamVel * 0.00055));
  const velY = Math.max(-0.012, Math.min(0.012, verticalCamVel * 0.00045));
  // Protected central focal zone keeps cars, bikes, drones, buildings, LCD TVs, and coins 100% razor sharp
  const focalRadius = Math.max(0.42, 0.48 - highSpeedFactor * 0.06);
  return { strength, velX, velY, focalRadius };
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
  const normalized = Math.max(0, Math.min(1, (speedKmh - 72) / 78));
  const curved = Math.pow(normalized, 1.2);
  const hoverDamp = hoverboardActive ? 0.72 : 1.0;
  return Math.max(0, Math.min(1, curved * hoverDamp));
}

/**
 * Pure Afterburner visual intensity [0..1] that ignites when the runner approaches and hits maximum speed.
 * Emits neon plasma trails behind the player character during top-speed overdrive.
 */
export function computeAfterburnerIntensity(
  speed: number,
  baseSpeed: number,
  maxSpeed: number,
  alive: boolean,
  hoverboardActive = false,
): number {
  if (!alive) return 0;
  const range = Math.max(1, maxSpeed - baseSpeed);
  const ratio = Math.max(0, Math.min(1, (speed - baseSpeed) / range));
  // Activates smoothly as the runner reaches high/maximum velocity (72%..100% of speed envelope),
  // with an immediate subtle overdrive ignition when hoverboard boost is active near high speed.
  const speedTrigger = Math.max(0, Math.min(1, (ratio - 0.72) / 0.28));
  const boostFloor = hoverboardActive && ratio >= 0.45 ? 0.45 : 0;
  return Math.max(boostFloor, Math.pow(speedTrigger, 1.15));
}

/**
 * Realistic biomechanical FPS running, human jump, parkour slide & speed-scaled camera shake:
 * - Asymmetric heel-strike footstep dip + spring push-off + figure-8 horizontal hip sway
 * - Natural human jump takeoff chin-lift, apex tuck sway, landing knee-compression drop & head-nod
 * - Authentic parkour hip-slide sideways roll, forward sightline chin-up pitch & asphalt micro-vibration
 * - Multi-octave speed-scaled camera shake & wind buffet (damped smoothly on hoverboard)
 */
export function getSprintCameraMotion(
  p: PlayerSimState,
  timeSec: number,
  screenShakeIntensity = 0,
): SprintCameraMotion {
  const speedRatio = Math.max(
    0,
    Math.min(1.25, (p.speed - p.baseSpeed) / Math.max(1, p.maxSpeed - p.baseSpeed)),
  );
  const sprinting = p.alive && p.isGrounded && !p.isSliding && p.hoverboardTimer <= 0;
  const strideAmp = sprinting ? 0.96 + Math.min(1.15, speedRatio) * 0.68 : 0;

  // Authentic real-world biomechanical running stride (GoPro chest/head-cam physics):
  // 1) Asymmetric sharp heel-strike ground-contact compression (steep impact trough)
  // 2) Elastic knee-spring & toe push-off rebound slightly delayed after impact
  // 3) Subtle left/right cadence weight transfer + counter-phase torso shoulder roll
  // 4) Natural athletic breathing micro-sway so the camera feels genuinely alive
  const stride = p.bobPhase * 0.5;
  const sinStride = Math.sin(stride);
  const cosStride = Math.cos(stride);
  // Steep asymmetric foot-plant impact spike (hits sharply twice per full L/R cycle)
  const rawStrike = Math.abs(sinStride);
  const footPlantStrike = Math.pow(rawStrike, 2.15);
  // Natural left/right foot dominance asymmetry (~8%) so strides feel organically human
  const footAsymmetry = 1 + 0.08 * sinStride;
  const footImpactBounce = -footPlantStrike * footAsymmetry * 0.102 * strideAmp;
  // Elastic knee-rebound & mid-flight stride lift slightly trailing the heel strike
  const strideLift =
    (Math.sin(p.bobPhase - 0.52) * 0.036 + Math.sin(p.bobPhase * 2 - 1.08) * 0.0085) * strideAmp;
  // Natural pelvic lateral weight shift + slight torso counter-sway on each planted foot
  const lateralSway =
    (cosStride * 0.072 + Math.sin(stride * 3 + 0.25) * 0.008) * strideAmp;
  // Slow non-periodic organic breathing & stabilizer float so the lens feels hand-held / chest-rigged
  const breathY = p.alive
    ? (Math.sin(timeSec * 2.71) * 0.0045 + Math.cos(timeSec * 1.63 + 0.7) * 0.0022)
    : 0;
  // Weighted grounded knee-compression shock absorption + subtle elastic rebound on jump landing
  const clampedLanding = Math.max(0, Math.min(1.5, p.landingImpulse));
  const landingDip = -clampedLanding * (0.295 + clampedLanding * 0.065);

  // Air arc pitch + realistic human parkour vault lean-in/push-off + real athletic hip-slide
  let vaultPitch = 0;
  let vaultRoll = 0;
  let vaultDipY = 0;
  if (p.vaultTimer > 0 && p.vaultDuration > 0) {
    const vp = Math.max(0, Math.min(1, 1 - p.vaultTimer / p.vaultDuration));
    const plantWave = Math.sin(vp * Math.PI);
    // Slight forward look-down as hand plants onto barrier, then athletic upward push-off lift
    vaultPitch =
      vp < 0.45
        ? -0.078 * Math.sin((vp / 0.45) * Math.PI)
        : 0.052 * Math.sin(((vp - 0.45) / 0.55) * Math.PI);
    vaultDipY =
      vp < 0.4
        ? -0.072 * Math.sin((vp / 0.4) * Math.PI)
        : 0.05 * Math.sin(((vp - 0.4) / 0.6) * Math.PI);
    if (p.vaultStyle === 'speed_left') {
      vaultRoll = 0.112 * plantWave;
    } else if (p.vaultStyle === 'speed_right') {
      vaultRoll = -0.112 * plantWave;
    } else if (p.vaultStyle === 'kong' || p.vaultStyle === 'dash_vault') {
      vaultPitch -= 0.038 * plantWave;
    }
  }

  // Real human jump arc camera feel:
  // Explosive takeoff chin-lift -> subtle athletic knee-tuck poise at apex -> gravity-weighted landing glance -> aerodynamic dive tuck
  const onHoverboard = p.alive && p.hoverboardTimer > 0;
  let airPitch = 0;
  let airRoll = 0;
  if (!p.isGrounded) {
    const vyNorm = Math.max(-1, Math.min(1, p.vy / JUMP_VELOCITY));
    const apexMask = 1 - Math.min(1, Math.abs(vyNorm) * 1.35);
    if (onHoverboard) {
      // Hoverboard ollie lift-off -> buoyant apex -> nose-down cushion catch
      airPitch = vyNorm > 0 ? vyNorm * 0.145 : vyNorm * 0.098;
      airRoll = (p.jumpSide || 1) * (0.042 * apexMask + 0.024 * vyNorm);
    } else {
      airPitch = p.isFastFalling
        ? -0.132
        : vyNorm > 0
          ? vyNorm * 0.122
          : vyNorm * 0.092;
      airRoll = (p.jumpSide || 1) * (0.064 * apexMask + 0.032 * vyNorm);
    }
  }

  // Stylish athletic parkour hip-slide (disabled while on hoverboard)
  const slideDir = p.slideSide || -1;
  const slidePitch = onHoverboard ? 0 : p.slideBlend * 0.142;
  const slideRoll = onHoverboard ? 0 : p.slideBlend * slideDir * -0.245;
  const slideRumbleAmp =
    !onHoverboard && p.alive && p.isGrounded && p.slideBlend > 0.1
      ? p.slideBlend * (1.25 + Math.min(1, speedRatio) * 0.85)
      : 0;
  const slideSkidX =
    slideRumbleAmp > 0
      ? (Math.sin(timeSec * 31.7 + 0.4) * 0.48 +
          Math.cos(timeSec * 57.3 + 1.2) * 0.34 +
          Math.sin(timeSec * 83.9 + 2.1) * 0.18) *
        0.029 *
        slideRumbleAmp
      : 0;
  const slideSkidY =
    slideRumbleAmp > 0
      ? (Math.cos(timeSec * 41.3 + 0.9) * 0.52 +
          Math.sin(timeSec * 67.1 + 1.7) * 0.30 +
          Math.cos(timeSec * 97.4 + 0.3) * 0.18) *
        0.024 *
        slideRumbleAmp
      : 0;

  // Hoverboard realistic magnetic floating buoyancy + smooth aerodynamic carving bank roll
  const boardFloatY =
    onHoverboard && p.isGrounded
      ? Math.sin(timeSec * 5.2) * 0.032 +
        Math.cos(timeSec * 2.3) * 0.014 +
        Math.sin(timeSec * 9.1) * 0.006
      : 0;
  const boardCarveRoll = onHoverboard
    ? Math.sin(timeSec * 2.6) * 0.022 + (laneToX(p.targetLane) - p.x) * -0.042
    : 0;

  // Real human jump takeoff upward plantar spring push-off + athletic slide stand-up push recovery
  const clampedTakeoff = Math.min(1, Math.max(0, p.jumpTakeoffImpulse));
  const takeoffSpringY =
    clampedTakeoff > 0
      ? Math.sin(clampedTakeoff * Math.PI) * (onHoverboard ? 0.112 : 0.095) +
        (1 - clampedTakeoff) * (onHoverboard ? 0.038 : 0.030)
      : 0;
  const slideRecoveryLiftY =
    p.slideRecoveryTimer > 0
      ? Math.sin((p.slideRecoveryTimer / 0.24) * Math.PI) * 0.076
      : 0;
  const slideRecoveryPitch =
    p.slideRecoveryTimer > 0
      ? Math.sin((p.slideRecoveryTimer / 0.24) * Math.PI) * -0.056
      : 0;

  const landingNod = -(p.landingPitchKick || clampedLanding) * (onHoverboard ? 0.105 : 0.132);
  // Crisp heel-strike head nod + progressive athletic forward sprint lean + nitro aerodynamic tuck
  const sprintHeadNod =
    (Math.sin(p.bobPhase - 0.32) * 0.021 - footPlantStrike * footAsymmetry * 0.0165) * strideAmp;
  const sprintForwardLean = p.droneTimer > 0
    ? -0.04
    : sprinting
      ? -0.0165 * Math.min(1.15, speedRatio)
      : onHoverboard
        ? -0.028 - p.slideBlend * 0.055
        : 0;
  const pitchOffset =
    sprintHeadNod +
    sprintForwardLean +
    landingNod +
    airPitch +
    vaultPitch +
    slidePitch +
    slideRecoveryPitch;
  // Counter-phase shoulder roll coupled with subtle heel-strike torque impulse, speed cadence & board carving
  const rollOffset =
    (cosStride * (0.031 + Math.min(1, speedRatio) * 0.014) +
      sinStride * footPlantStrike * 0.0115) *
      strideAmp +
    boardCarveRoll +
    airRoll +
    slideRoll +
    vaultRoll;

  // Organic non-periodic action-cam / GoPro motion:
  // Incommensurate low/mid-frequency wind & tarmac harmonics modulated by a slow breathing envelope
  // and each heel-strike plant so high-speed running feels powerfully visceral and cinema-real.
  const traumaSq = p.trauma * p.trauma;
  const clampedSpeedShake = p.alive ? Math.max(0, Math.min(1, screenShakeIntensity)) : 0;
  const footStepPulse = sprinting
    ? 0.58 + Math.pow(rawStrike, 2.1) * 0.92
    : p.slideBlend > 0.15
      ? 0.92
      : 0.54;
  const windGustEnvelope =
    0.84 + 0.16 * Math.sin(timeSec * 1.93 + 0.4) * Math.cos(timeSec * 0.87 + 1.1);
  const droneWindAmp = 1 + (p.droneFlightBlend || 0) * 0.28;
  const totalShakeLevel = clampedSpeedShake * footStepPulse * windGustEnvelope * droneWindAmp;

  // Slow weighted road drift + crisp mid-frequency step/wind shock (avoids repetitive buzz)
  const speedShakeX =
    totalShakeLevel > 0
      ? (Math.sin(timeSec * 9.73 + 0.4) * 0.46 +
          Math.sin(timeSec * 19.17 + 1.9) * 0.31 +
          Math.cos(timeSec * 31.41 + 0.8) * 0.16 +
          Math.sin(timeSec * 47.29 + 2.3) * 0.07) *
        0.036 *
        totalShakeLevel
      : 0;
  const speedShakeY =
    totalShakeLevel > 0
      ? (Math.cos(timeSec * 11.29 + 0.3) * 0.48 +
          Math.cos(timeSec * 22.83 + 1.4) * 0.30 +
          Math.sin(timeSec * 36.13 + 2.1) * 0.15 +
          Math.cos(timeSec * 53.67 + 0.6) * 0.07) *
        0.034 *
        totalShakeLevel
      : 0;
  const speedShakeRoll =
    totalShakeLevel > 0
      ? (Math.sin(timeSec * 8.47 + 0.6) * 0.54 +
          Math.cos(timeSec * 17.63 + 1.7) * 0.30 +
          Math.sin(timeSec * 29.91 + 0.2) * 0.16) *
        0.0165 *
        totalShakeLevel
      : 0;

  // Heavy weighted directional trauma jolt (impacts, hard landings, near-miss shockwaves, nitro smashes)
  const traumaX =
    (Math.sin(timeSec * 37.9 + 0.3) * 0.56 +
      Math.cos(timeSec * 61.3 + 1.1) * 0.30 +
      Math.sin(timeSec * 89.7 + 2.0) * 0.14) *
    0.215 *
    traumaSq;
  const traumaY =
    (Math.cos(timeSec * 43.1 + 0.5) * 0.56 +
      Math.sin(timeSec * 71.9 + 1.4) * 0.30 +
      Math.cos(timeSec * 97.3 + 0.8) * 0.14) *
    0.205 *
    traumaSq;
  const traumaRoll =
    (Math.sin(timeSec * 31.7 + 0.7) * 0.62 + Math.cos(timeSec * 54.9 + 1.2) * 0.38) *
    0.068 *
    traumaSq;

  return {
    offsetX: lateralSway + slideSkidX,
    offsetY:
      footImpactBounce +
      strideLift +
      breathY +
      landingDip +
      vaultDipY +
      slideSkidY +
      boardFloatY +
      takeoffSpringY +
      slideRecoveryLiftY,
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

export interface FirstPersonArmsFraming {
  shoulderX: number;
  shoulderY: number;
  shoulderZ: number;
  inwardYaw: number;
  armScale: number;
  hipX: number;
  hipY: number;
  hipZ: number;
}

/**
 * Aspect-aware first-person arms & legs framing so hands read naturally and
 * never clip off-screen on portrait mobile, standard 16:9 desktop, or ultrawide monitors.
 */
export function computeFirstPersonArmsFraming(aspect: number): FirstPersonArmsFraming {
  const safeAspect = Number.isFinite(aspect) && aspect > 0.2 ? aspect : 16 / 9;
  if (safeAspect < 0.85) {
    return {
      shoulderX: 0.19,
      shoulderY: -0.258,
      shoulderZ: -0.155,
      inwardYaw: 0.24,
      armScale: 0.90,
      hipX: 0.12,
      hipY: -0.49,
      hipZ: -0.18,
    };
  }
  if (safeAspect >= 1.95) {
    return {
      shoulderX: 0.36,
      shoulderY: -0.236,
      shoulderZ: -0.168,
      inwardYaw: 0.28,
      armScale: 0.99,
      hipX: 0.16,
      hipY: -0.45,
      hipZ: -0.175,
    };
  }
  if (safeAspect >= 1.25) {
    return {
      shoulderX: 0.325,
      shoulderY: -0.242,
      shoulderZ: -0.165,
      inwardYaw: 0.27,
      armScale: 0.98,
      hipX: 0.155,
      hipY: -0.455,
      hipZ: -0.172,
    };
  }
  return {
    shoulderX: 0.292,
    shoulderY: -0.262,
    shoulderZ: -0.145,
    inwardYaw: 0.24,
    armScale: 0.94,
    hipX: 0.145,
    hipY: -0.465,
    hipZ: -0.17,
  };
}

/**
 * Cinema optical base vertical FOV tailored for portrait mobile, square embeds, and widescreen PC.
 */
export function computeDesktopBaseFov(aspect: number): number {
  const safeAspect = Number.isFinite(aspect) && aspect > 0.2 ? aspect : 16 / 9;
  if (safeAspect < 1) return 58;
  if (safeAspect >= 1.95) return 66;
  if (safeAspect >= 1.25) return 64;
  return 62;
}

export interface PointerParallaxTarget {
  lookX: number;
  lookY: number;
  handShiftX: number;
  handShiftY: number;
}

/**
 * Computes subtle bounded head & hand parallax offsets for desktop mouse movement
 * so the first-person PC camera feels alive without shifting lane perception.
 */
export function computePointerParallax(
  normX: number,
  normY: number,
  active: boolean,
): PointerParallaxTarget {
  if (!active || !Number.isFinite(normX) || !Number.isFinite(normY)) {
    return { lookX: 0, lookY: 0, handShiftX: 0, handShiftY: 0 };
  }
  const cx = Math.max(-1, Math.min(1, normX));
  const cy = Math.max(-1, Math.min(1, normY));
  return {
    lookX: cx * 0.26,
    lookY: -cy * 0.14,
    handShiftX: -cx * 0.022,
    handShiftY: cy * 0.014,
  };
}

export const STUNT_COMBO_DECAY_SEC = 5.5;

export type StuntComboReason = '' | 'NEAR MISS' | 'OBSTACLE JUMP';

export interface StuntComboSnapshot {
  count: number;
  timer: number;
  reason: StuntComboReason;
}

/**
 * Computes the stepped visual combo multiplier for consecutive near-misses or obstacle jumps.
 */
export function computeStuntComboMultiplier(comboCount: number): number {
  const n = Math.max(0, Math.floor(comboCount));
  if (n <= 0) return 1.0;
  if (n === 1) return 1.2;
  if (n === 2) return 1.5;
  if (n === 3) return 2.0;
  if (n === 4) return 2.5;
  if (n <= 6) return 3.0;
  if (n <= 9) return 4.0;
  return 5.0;
}

/**
 * Calculates immediate bonus score awarded for a Near-Miss or Obstacle Jump stunt at the active streak.
 */
export function computeStuntComboBonusPoints(
  reason: Exclude<StuntComboReason, ''>,
  comboCount: number,
  has2xPowerUp: boolean,
): number {
  const base = reason === 'OBSTACLE JUMP' ? 60 : 45;
  const stuntMult = computeStuntComboMultiplier(comboCount);
  const powerUpMult = has2xPowerUp ? 2 : 1;
  return Math.round(base * stuntMult * powerUpMult);
}

export function extractHUDState(
  p: PlayerSimState,
  weatherMode: WeatherMode = 'auto',
  timeOfDayMode: TimeOfDayMode = 'auto',
  elapsedSec = 0,
  now: Date = new Date(),
  stuntCombo?: StuntComboSnapshot,
  eventsSurvived = 0,
  skyCars?: ReadonlyArray<SkyCarObstacle>,
): HUDState {
  const zoneIndex = getZoneIndexForDistance(p.distance);
  const zone = getZoneForDistance(p.distance);
  const tod = computeTimeOfDayState(timeOfDayMode, p.distance, elapsedSec, now);
  const skyTheme = resolveSkyboxThemeForRun(now, p.distance);
  const activeZoneEvent = buildActiveZoneEventState(
    p.activeZoneEvent,
    p.zoneEventTimer,
    p.zoneEventDuration,
  );
  const stageInfo = computeHighwayStage(p.distance, p.difficulty);
  const baseWeather = resolveActiveWeather(weatherMode, zoneIndex, elapsedSec, p.distance);
  const effectiveWeather = activeZoneEvent?.weatherOverride ?? baseWeather;
  const comboCount = Math.max(0, Math.floor(stuntCombo?.count ?? 0));
  const comboTimer = comboCount > 0 ? Math.max(0, Math.min(STUNT_COMBO_DECAY_SEC, stuntCombo?.timer ?? 0)) : 0;
  const liveTrafficBoostScale = computeTrafficSpeedScaleForDistance(
    p.distance,
    p.difficulty,
    p.activeZoneEvent === 'traffic_frenzy',
  );
  const baseTrafficScale = getDifficultyConfig(p.difficulty).trafficSpeedScale;
  const trafficSpeedBoostPct = Math.max(
    0,
    Math.round((liveTrafficBoostScale / Math.max(0.1, baseTrafficScale) - 1) * 100),
  );
  return {
    score: Math.round(p.score),
    distance: Math.round(p.distance),
    runCoins: p.runCoins,
    speedKmh: Math.round(p.speed * 3.6),
    multiplierValue: p.multiplierTimer > 0 ? 2 : 1,
    stuntComboCount: comboCount,
    stuntComboMultiplier: computeStuntComboMultiplier(comboCount),
    stuntComboTimer: comboTimer,
    stuntComboMaxDuration: STUNT_COMBO_DECAY_SEC,
    stuntComboReason: comboCount > 0 ? (stuntCombo?.reason ?? '') : '',
    magnetRemaining: p.magnetTimer,
    magnetMax: p.magnetMaxDuration,
    multiplierRemaining: p.multiplierTimer,
    multiplierMax: p.multiplierMaxDuration,
    hoverboardActive: p.hoverboardTimer > 0,
    hoverboardRemaining: p.hoverboardTimer,
    hoverboardMax: p.hoverboardMaxDuration,
    hoverboardCharges: p.hoverboardCharges,
    droneActive: p.droneTimer > 0,
    droneRemaining: p.droneTimer,
    droneMax: p.droneMaxDuration,
    droneAltitudeM: Math.max(0, Math.round(p.y)),
    droneWarningLane: (() => {
      if (p.droneTimer <= 0 || !skyCars) return null;
      let nearestDist = Infinity;
      let warningLane: Lane | null = null;
      for (const sc of skyCars) {
        if (sc.destroyed) continue;
        const ahead = p.z - sc.z;
        if (ahead > 2 && ahead < 64 && ahead < nearestDist) {
          nearestDist = ahead;
          warningLane = sc.lane;
        }
      }
      return warningLane;
    })(),
    invulnActive: p.invulnTimer > 0,
    zoneName: zone.name,
    zoneSubtitle: zone.subtitle,
    zoneIndex,
    activeWeather: effectiveWeather,
    activeTimeOfDay: tod.activeTimeOfDay,
    skyThemeId: skyTheme.id,
    skyThemeName: skyTheme.name,
    activeZoneEvent,
    difficulty: p.difficulty,
    highwayStage: stageInfo.stage,
    highwayStageLabel: stageInfo.label,
    trafficSpeedBoostPct,
    eventsSurvived,
  };
}

export interface TrackSurfaceBrushResult {
  brushing: boolean;
  source: 'none' | 'rail' | 'slide' | 'graze';
  side: -1 | 0 | 1;
  intensity: number;
  worldX: number;
  worldY: number;
  worldZ: number;
}

/**
 * Detects when the runner is brushing against track surfaces (outer curb/rail wall,
 * power-sliding along the asphalt, or grazing closely beside an oncoming vehicle/barrier)
 * so RunnerEngine can emit directional sparking scrap-metal debris.
 */
export function detectTrackSurfaceBrush(
  player: Pick<
    PlayerSimState,
    'x' | 'y' | 'z' | 'speed' | 'alive' | 'isGrounded' | 'isSliding' | 'hoverboardTimer'
  >,
  obstacles: ReadonlyArray<Pick<ObstacleEntity, 'lane' | 'z' | 'length' | 'destroyed'>>,
): TrackSurfaceBrushResult {
  if (!player.alive) {
    return {
      brushing: false,
      source: 'none',
      side: 0,
      intensity: 0,
      worldX: player.x,
      worldY: player.y,
      worldZ: player.z,
    };
  }

  const speedNorm = Math.max(0.25, Math.min(1, (player.speed - 14) / 28));

  // 1. Close high-speed graze alongside an oncoming vehicle, train, or barrier surface
  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    if (obs.destroyed) continue;
    const dz = Math.abs(obs.z - player.z);
    const halfLen = obs.length * 0.55 + 1.35;
    if (dz > halfLen) continue;
    const obsX = laneToX(obs.lane);
    const dx = obsX - player.x;
    const absDx = Math.abs(dx);
    if (absDx >= 1.25 && absDx <= 3.75) {
      const side: -1 | 1 = dx >= 0 ? 1 : -1;
      const closeness = Math.max(0.35, Math.min(1, 1 - (absDx - 1.25) / 2.6));
      return {
        brushing: true,
        source: 'graze',
        side,
        intensity: Number(Math.min(1, closeness * (0.65 + speedNorm * 0.4)).toFixed(3)),
        worldX: player.x + side * 0.95,
        worldY: Math.max(0.25, player.y + 0.58),
        worldZ: player.z - 0.55,
      };
    }
  }

  // 2. Ground power-slide friction scraping boots/chassis along the track surface
  if (player.isSliding && player.isGrounded) {
    const side: -1 | 0 | 1 = player.x > 0.4 ? 1 : player.x < -0.4 ? -1 : 0;
    return {
      brushing: true,
      source: 'slide',
      side,
      intensity: Number(Math.min(1, 0.58 + speedNorm * 0.42).toFixed(3)),
      worldX: player.x,
      worldY: 0.08,
      worldZ: player.z - 0.72,
    };
  }

  // 3. Outer-lane track edge / metro rail curb brush at speed
  if (Math.abs(player.x) >= 3.05 && player.speed >= 18) {
    const side: -1 | 1 = player.x > 0 ? 1 : -1;
    const railIntensity = Math.min(1, 0.42 + speedNorm * 0.52);
    return {
      brushing: true,
      source: 'rail',
      side,
      intensity: Number(railIntensity.toFixed(3)),
      worldX: side * 5.38,
      worldY: player.hoverboardTimer > 0 ? 0.32 : 0.22,
      worldZ: player.z - 1.15,
    };
  }

  return {
    brushing: false,
    source: 'none',
    side: 0,
    intensity: 0,
    worldX: player.x,
    worldY: player.y,
    worldZ: player.z,
  };
}

