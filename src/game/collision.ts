import * as THREE from 'three';
import type { CoinEntity, Lane, ObstacleEntity, PlayerSimState, PowerUpEntity } from './types';

// Canonical collision dimensions shared with simulation & Three.js BoundingBox checks
export const COLLISION_LANE_WIDTH = 3.2;
export const COLLISION_PLAYER_HALF_WIDTH = 0.42;
export const COLLISION_PLAYER_HALF_DEPTH = 0.45;
export const COLLISION_PLAYER_STAND_HEIGHT = 1.85;
export const COLLISION_PLAYER_SLIDE_HEIGHT = 0.82;

// Coin & Power-up pickup bounding half-extents (matches crisp arcade pickup envelope at high speed)
export const COIN_HALF_X = 0.73;
export const COIN_HALF_Y = 0.82;
export const COIN_HALF_Z = 0.9;

export const POWERUP_HALF_X = 0.83;
export const POWERUP_HALF_Y = 0.88;
export const POWERUP_HALF_Z = 0.95;

// Pre-allocated scratch Three.js Box3 & Vector3 instances (Zero GC per frame)
const _playerBox = new THREE.Box3();
const _entityBox = new THREE.Box3();
const _minVec = new THREE.Vector3();
const _maxVec = new THREE.Vector3();

export function collisionLaneToX(lane: Lane | number): number {
  return lane * COLLISION_LANE_WIDTH;
}

/**
 * Populates a Three.js Box3 representing the player's exact world-space collision hull
 * based on lateral lane coordinate (x), vertical jump elevation (y), and slide posture.
 */
export function computePlayerBoundingBox(
  player: Pick<PlayerSimState, 'x' | 'y' | 'z' | 'isSliding'>,
  target: THREE.Box3 = _playerBox,
): THREE.Box3 {
  const height = player.isSliding ? COLLISION_PLAYER_SLIDE_HEIGHT : COLLISION_PLAYER_STAND_HEIGHT;
  _minVec.set(
    player.x - COLLISION_PLAYER_HALF_WIDTH,
    player.y,
    player.z - COLLISION_PLAYER_HALF_DEPTH,
  );
  _maxVec.set(
    player.x + COLLISION_PLAYER_HALF_WIDTH,
    player.y + height,
    player.z + COLLISION_PLAYER_HALF_DEPTH,
  );
  return target.set(_minVec, _maxVec);
}

/**
 * Populates a Three.js Box3 representing an obstacle's exact world-space collision hull
 * from its lane center, width, length, and vertical clearance band (minY..maxY).
 */
export function computeObstacleBoundingBox(
  obs: Pick<ObstacleEntity, 'lane' | 'z' | 'width' | 'length' | 'minY' | 'maxY'>,
  target: THREE.Box3 = _entityBox,
): THREE.Box3 {
  const centerX = collisionLaneToX(obs.lane);
  const halfW = obs.width * 0.5;
  const halfL = obs.length * 0.5;
  _minVec.set(centerX - halfW, obs.minY, obs.z - halfL);
  _maxVec.set(centerX + halfW, obs.maxY, obs.z + halfL);
  return target.set(_minVec, _maxVec);
}

/**
 * Populates a Three.js Box3 for a collectible coin at its live world coordinates.
 */
export function computeCoinBoundingBox(
  coin: Pick<CoinEntity, 'x' | 'y' | 'z'>,
  target: THREE.Box3 = _entityBox,
): THREE.Box3 {
  _minVec.set(coin.x - COIN_HALF_X, coin.y - COIN_HALF_Y, coin.z - COIN_HALF_Z);
  _maxVec.set(coin.x + COIN_HALF_X, coin.y + COIN_HALF_Y, coin.z + COIN_HALF_Z);
  return target.set(_minVec, _maxVec);
}

/**
 * Populates a Three.js Box3 for a collectible power-up at its lane & height.
 */
export function computePowerUpBoundingBox(
  pu: Pick<PowerUpEntity, 'lane' | 'y' | 'z'>,
  target: THREE.Box3 = _entityBox,
): THREE.Box3 {
  const centerX = collisionLaneToX(pu.lane);
  _minVec.set(centerX - POWERUP_HALF_X, pu.y - POWERUP_HALF_Y, pu.z - POWERUP_HALF_Z);
  _maxVec.set(centerX + POWERUP_HALF_X, pu.y + POWERUP_HALF_Y, pu.z + POWERUP_HALF_Z);
  return target.set(_minVec, _maxVec);
}

export interface ObstacleCollisionHit {
  hit: boolean;
  obstacle: ObstacleEntity | null;
}

/**
 * High-performance Three.js Box3 obstacle collision check:
 * 1. Broad-phase Z-band rejection skips 95%+ of distant obstacles in O(1) float math.
 * 2. Narrow-phase Three.js Box3.intersectsBox() checks lane X, vertical jump/slide Y, and depth Z.
 */
export function detectObstacleCollisionBox3(
  player: Pick<PlayerSimState, 'x' | 'y' | 'z' | 'isSliding'>,
  obstacles: readonly ObstacleEntity[],
): ObstacleCollisionHit {
  const pBox = computePlayerBoundingBox(player, _playerBox);
  const pZ = player.z;
  const pX = player.x;

  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    if (obs.destroyed) continue;

    // Fast broad-phase Z culling
    const maxZDist = obs.length * 0.5 + COLLISION_PLAYER_HALF_DEPTH + 0.15;
    if (Math.abs(obs.z - pZ) > maxZDist) continue;

    if (obs.type === 'cross_train') {
      const gapCenter = obs.gapCenterX ?? 0;
      const gapHalf = (obs.gapWidth ?? 3.3) * 0.5;
      const safeGapHalf = Math.max(0.95, gapHalf - COLLISION_PLAYER_HALF_WIDTH * 0.45);
      const distFromGap = Math.abs(pX - gapCenter);

      // Inside the center gap between the two train cars: jump cleanly over low rail coupler sill (0.76m)
      if (distFromGap <= safeGapHalf) {
        if (player.y < 0.72) {
          return { hit: true, obstacle: obs };
        }
        continue;
      }

      // Left or right solid crossing train car body (full vertical height 0..3.35m)
      if (player.y < obs.maxY) {
        return { hit: true, obstacle: obs };
      }
      continue;
    }

    // Standard single-lane obstacle X check + Box3 narrow phase
    const oCenterX = collisionLaneToX(obs.lane);
    if (Math.abs(oCenterX - pX) > obs.width * 0.5 + COLLISION_PLAYER_HALF_WIDTH + 0.15) continue;

    const oBox = computeObstacleBoundingBox(obs, _entityBox);
    if (pBox.intersectsBox(oBox)) {
      return { hit: true, obstacle: obs };
    }
  }

  return { hit: false, obstacle: null };
}

/**
 * High-performance Three.js Box3 coin pickup detector.
 * Writes matched coin indices into caller-provided `outIndices` array to avoid per-frame allocations.
 */
export function detectCoinPickupsBox3(
  player: Pick<PlayerSimState, 'x' | 'y' | 'z' | 'isSliding'>,
  coins: readonly CoinEntity[],
  outIndices: number[],
): number {
  outIndices.length = 0;
  const pBox = computePlayerBoundingBox(player, _playerBox);
  const pZ = player.z;
  const pX = player.x;
  const broadZ = COLLISION_PLAYER_HALF_DEPTH + COIN_HALF_Z + 0.25;
  const broadX = COLLISION_PLAYER_HALF_WIDTH + COIN_HALF_X + 0.25;

  for (let i = 0; i < coins.length; i++) {
    const coin = coins[i];
    if (coin.collected) continue;
    if (Math.abs(coin.z - pZ) > broadZ) continue;
    if (Math.abs(coin.x - pX) > broadX) continue;

    const cBox = computeCoinBoundingBox(coin, _entityBox);
    if (pBox.intersectsBox(cBox)) {
      outIndices.push(i);
    }
  }

  return outIndices.length;
}

/**
 * High-performance Three.js Box3 power-up pickup detector.
 * Writes matched power-up indices into caller-provided `outIndices` array (zero GC).
 */
export function detectPowerUpPickupsBox3(
  player: Pick<PlayerSimState, 'x' | 'y' | 'z' | 'isSliding'>,
  powerUps: readonly PowerUpEntity[],
  outIndices: number[],
): number {
  outIndices.length = 0;
  const pBox = computePlayerBoundingBox(player, _playerBox);
  const pZ = player.z;
  const pX = player.x;
  const broadZ = COLLISION_PLAYER_HALF_DEPTH + POWERUP_HALF_Z + 0.25;
  const broadX = COLLISION_PLAYER_HALF_WIDTH + POWERUP_HALF_X + 0.25;

  for (let i = 0; i < powerUps.length; i++) {
    const pu = powerUps[i];
    if (pu.collected) continue;
    if (Math.abs(pu.z - pZ) > broadZ) continue;
    if (Math.abs(collisionLaneToX(pu.lane) - pX) > broadX) continue;

    const puBox = computePowerUpBoundingBox(pu, _entityBox);
    if (pBox.intersectsBox(puBox)) {
      outIndices.push(i);
    }
  }

  return outIndices.length;
}
