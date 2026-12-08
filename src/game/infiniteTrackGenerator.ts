import * as THREE from 'three';
import type { Lane, ObstacleType } from './types';

export interface GeneratedSegmentObstacle {
  type: ObstacleType;
  lane: Lane;
  z: number;
  speedBonus: number;
}

export interface GeneratedSegmentCoin {
  lane: Lane;
  x: number;
  y: number;
  z: number;
}

export interface GeneratedArchway {
  z: number;
  style: 'neon_gate' | 'overpass_arch';
  accentHex: number;
}

export interface SpeedDistributionOptions {
  segmentStartZ: number;
  segmentLength: number;
  playerSpeed: number;
  laneWidth?: number;
  difficultyIntensity?: number;
  neonLeakActive?: boolean;
  random?: () => number;
}

export interface SpeedDistributionResult {
  obstacles: GeneratedSegmentObstacle[];
  coins: GeneratedSegmentCoin[];
  archways: GeneratedArchway[];
  minRowSpacing: number;
}

export interface TrackSegmentRecord {
  index: number;
  z: number;
  group: THREE.Group;
}

export interface InfiniteTrackGeneratorOptions {
  scene: THREE.Scene;
  segmentLength: number;
  spawnAheadDistance: number;
  despawnBehindDistance: number;
  createSegment: (segmentIndex: number) => THREE.Group;
  onSegmentActivated?: (group: THREE.Group, segmentIndex: number, worldZ: number) => void;
  /**
   * When true, segments removed behind the player are disposed from GPU memory instead of pooled.
   * Defaults to false (zero-GC object pooling for rock-solid Android FPS).
   */
  disposeOnRemove?: boolean;
}

export interface TrackGeneratorStats {
  activeCount: number;
  pooledCount: number;
  spawnedTotal: number;
  removedTotal: number;
  furthestFrontZ: number;
}

const ALL_LANES: readonly Lane[] = [-1, 0, 1];
const ARCHWAY_ACCENTS = [0x22d3ee, 0xf43f5e, 0xfacc15, 0xa855f7, 0x34d399];

/**
 * Computes speed-scaled longitudinal spacing between obstacle rows so faster runs stay fair
 * and readable while ramping challenge smoothly.
 */
export function computeSpeedScaledRowSpacing(
  playerSpeed: number,
  difficultyIntensity = 0.25,
): number {
  const safeSpeed = Math.max(14, Math.min(80, Number.isFinite(playerSpeed) ? playerSpeed : 22));
  const clampedDiff = Math.max(0, Math.min(1, difficultyIntensity));
  const reactionWindowSec = 0.68 - clampedDiff * 0.18;
  return Math.max(11.5, Math.min(34, safeSpeed * reactionWindowSec));
}

/**
 * Randomly distributes obstacles (trains, low/high barriers, oncoming traffic), overhead archways,
 * and coins across the three lanes (-1, 0, +1) based on current player speed.
 * Always preserves at least one open escape lane on every obstacle row.
 */
export function distributeObstaclesAndCoinsForSpeed(
  options: SpeedDistributionOptions,
): SpeedDistributionResult {
  const {
    segmentStartZ,
    segmentLength,
    playerSpeed,
    laneWidth = 3.2,
    difficultyIntensity = 0.25,
    neonLeakActive = false,
    random = Math.random,
  } = options;

  const safeSpeed = Math.max(14, Math.min(80, Number.isFinite(playerSpeed) ? playerSpeed : 22));
  const speedRatio = Math.max(0, Math.min(1, (safeSpeed - 18) / 36));
  const diff = Math.max(0, Math.min(1, difficultyIntensity));
  const minRowSpacing = computeSpeedScaledRowSpacing(safeSpeed, diff);

  const obstacles: GeneratedSegmentObstacle[] = [];
  const coins: GeneratedSegmentCoin[] = [];
  const archways: GeneratedArchway[] = [];

  const margin = 4.0;
  let cursorZ = segmentStartZ - margin;
  const endZ = segmentStartZ - Math.max(margin + 2, segmentLength - margin);

  // Spawn 1–2 overhead cyber archways per track segment at randomized intervals
  const archwayCount = segmentLength >= 48 ? 2 : 1;
  for (let a = 0; a < archwayCount; a++) {
    const frac = (a + 0.35 + random() * 0.35) / archwayCount;
    const archZ = segmentStartZ - frac * segmentLength;
    archways.push({
      z: archZ,
      style: random() < 0.55 ? 'neon_gate' : 'overpass_arch',
      accentHex: ARCHWAY_ACCENTS[Math.floor(random() * ARCHWAY_ACCENTS.length)] ?? 0x22d3ee,
    });
  }

  while (cursorZ > endZ) {
    // Always preserve at least one fully safe escape lane on each row
    const safeLane = ALL_LANES[Math.floor(random() * ALL_LANES.length)] ?? 0;
    const candidateLanes = ALL_LANES.filter((l) => l !== safeLane);

    // Higher speeds/difficulty raise the probability of a 2-lane hazard pattern
    const dualLaneChance = Math.min(0.78, 0.26 + speedRatio * 0.32 + diff * 0.22);
    const blockedCount = random() < dualLaneChance ? 2 : 1;
    const chosenLanes =
      blockedCount === 2
        ? candidateLanes
        : [candidateLanes[Math.floor(random() * candidateLanes.length)] ?? 1];

    let lowBarrierLane: Lane | null = null;
    for (const lane of chosenLanes) {
      const roll = random();
      let type: ObstacleType;
      if (roll < 0.24) {
        type = 'low_barrier';
        lowBarrierLane = lane;
      } else if (roll < 0.42) {
        type = 'high_barrier';
      } else if (roll < 0.62) {
        type = 'train';
      } else if (roll < 0.78) {
        type = 'car';
      } else if (roll < 0.88 && speedRatio > 0.15) {
        type = 'cyber_bike';
      } else if (roll < 0.95 && speedRatio > 0.2) {
        type = 'hover_car';
      } else {
        type = 'drone';
      }

      obstacles.push({
        type,
        lane,
        z: cursorZ,
        speedBonus:
          type === 'car' || type === 'cyber_bike' || type === 'hover_car' || type === 'drone'
            ? +(safeSpeed * (0.28 + speedRatio * 0.18)).toFixed(2)
            : 0,
      });
    }

    // Distribute coins: jump-arc over low barriers OR smooth sprint ribbon down the safe lane
    const coinSpacing = Math.max(2.1, Math.min(3.4, safeSpeed * 0.095));
    const baseCoinCount = neonLeakActive ? 6 : 4;
    if (lowBarrierLane !== null && random() < 0.55) {
      for (let i = -2; i <= 2; i++) {
        const arcNorm = 1 - Math.abs(i) / 2.2;
        coins.push({
          lane: lowBarrierLane,
          x: lowBarrierLane * laneWidth,
          y: 1.05 + Math.max(0, arcNorm) * 1.45,
          z: cursorZ + i * (coinSpacing * 0.78),
        });
      }
    } else {
      for (let i = 0; i < baseCoinCount; i++) {
        coins.push({
          lane: safeLane,
          x: safeLane * laneWidth,
          y: 1.0,
          z: cursorZ + (baseCoinCount * 0.5 - i) * coinSpacing,
        });
      }
    }

    // Extra side coin stream during Neon-Leak events
    if (neonLeakActive && blockedCount === 1) {
      const openSide = candidateLanes.find((l) => !chosenLanes.includes(l));
      if (openSide !== undefined) {
        for (let i = 0; i < 4; i++) {
          coins.push({
            lane: openSide,
            x: openSide * laneWidth,
            y: 1.0,
            z: cursorZ + (2 - i) * coinSpacing,
          });
        }
      }
    }

    const jitter = 0.85 + random() * 0.35;
    cursorZ -= minRowSpacing * jitter;
  }

  return { obstacles, coins, archways, minRowSpacing };
}

function disposeObject3DResources(root: THREE.Object3D): void {
  const geos = new Set<THREE.BufferGeometry>();
  const mats = new Set<THREE.Material>();
  root.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (mesh.geometry) geos.add(mesh.geometry);
    if (Array.isArray(mesh.material)) {
      for (const m of mesh.material) if (m) mats.add(m);
    } else if (mesh.material) {
      mats.add(mesh.material);
    }
  });
  for (const g of geos) g.dispose();
  for (const m of mats) m.dispose();
}

/**
 * Three.js Infinite Track Generator.
 * Spawns road segments continuously ahead of the camera/player along -Z and removes
 * (pooling or disposing) segments once they pass behind the player with zero per-frame GC.
 */
export class InfiniteTrackGenerator {
  private readonly scene: THREE.Scene;
  private readonly segmentLength: number;
  private readonly spawnAheadDistance: number;
  private readonly despawnBehindDistance: number;
  private readonly createSegment: (segmentIndex: number) => THREE.Group;
  private readonly onSegmentActivated?: (
    group: THREE.Group,
    segmentIndex: number,
    worldZ: number,
  ) => void;
  private readonly disposeOnRemove: boolean;

  private activeSegments: TrackSegmentRecord[] = [];
  private cachedActiveGroups: THREE.Group[] = [];
  private segmentPool: THREE.Group[] = [];
  private nextSpawnIndex = 0;
  private spawnedTotal = 0;
  private removedTotal = 0;

  constructor(options: InfiniteTrackGeneratorOptions) {
    this.scene = options.scene;
    this.segmentLength = Math.max(4, options.segmentLength);
    this.spawnAheadDistance = Math.max(this.segmentLength * 2, options.spawnAheadDistance);
    this.despawnBehindDistance = Math.max(this.segmentLength * 0.5, options.despawnBehindDistance);
    this.createSegment = options.createSegment;
    this.onSegmentActivated = options.onSegmentActivated;
    this.disposeOnRemove = Boolean(options.disposeOnRemove);
  }

  private syncActiveGroupCache(): void {
    this.cachedActiveGroups.length = this.activeSegments.length;
    for (let i = 0; i < this.activeSegments.length; i++) {
      this.cachedActiveGroups[i] = this.activeSegments[i].group;
    }
  }

  /**
   * Resets track state and immediately populates road segments starting from startZ forward.
   */
  public reset(startZ = 0): void {
    for (const rec of this.activeSegments) {
      this.scene.remove(rec.group);
      if (this.disposeOnRemove) {
        disposeObject3DResources(rec.group);
      } else {
        rec.group.visible = false;
        this.segmentPool.push(rec.group);
      }
    }
    this.activeSegments = [];
    this.cachedActiveGroups.length = 0;
    this.nextSpawnIndex = Math.max(0, Math.floor(-startZ / this.segmentLength));
    this.update(startZ);
  }

  /**
   * Advances the infinite track window relative to playerZ / cameraZ (moving toward -Z):
   * 1. Removes segments behind (playerZ + despawnBehindDistance).
   * 2. Spawns road segments ahead until covering (playerZ - spawnAheadDistance).
   */
  public update(playerZ: number): void {
    const cullThresholdZ = playerZ + this.despawnBehindDistance;
    let dirty = false;

    // 1. Remove road segments that have passed behind the player
    let writeIdx = 0;
    for (let i = 0; i < this.activeSegments.length; i++) {
      const rec = this.activeSegments[i];
      if (rec.z > cullThresholdZ) {
        this.scene.remove(rec.group);
        this.removedTotal += 1;
        dirty = true;
        if (this.disposeOnRemove) {
          disposeObject3DResources(rec.group);
        } else {
          rec.group.visible = false;
          this.segmentPool.push(rec.group);
        }
      } else {
        this.activeSegments[writeIdx++] = rec;
      }
    }
    this.activeSegments.length = writeIdx;

    // 2. Spawn new road segments in front of the camera to cover spawnAheadDistance
    const targetFrontZ = playerZ - this.spawnAheadDistance;
    let nextZ = -this.nextSpawnIndex * this.segmentLength;

    if (this.activeSegments.length === 0 && nextZ > playerZ + this.segmentLength) {
      this.nextSpawnIndex = Math.max(0, Math.floor(-playerZ / this.segmentLength));
      nextZ = -this.nextSpawnIndex * this.segmentLength;
    }

    while (nextZ >= targetFrontZ) {
      const segIndex = this.nextSpawnIndex++;
      const segZ = -segIndex * this.segmentLength;
      const group = this.segmentPool.pop() ?? this.createSegment(segIndex);
      group.visible = true;
      group.position.set(0, 0, segZ);
      group.userData.segmentIndex = segIndex;
      if (this.onSegmentActivated) {
        this.onSegmentActivated(group, segIndex, segZ);
      }
      this.scene.add(group);
      this.activeSegments.push({ index: segIndex, z: segZ, group });
      this.spawnedTotal += 1;
      dirty = true;
      nextZ = -this.nextSpawnIndex * this.segmentLength;
    }

    if (dirty) {
      this.syncActiveGroupCache();
    }
  }

  /**
   * Returns a zero-allocation cached array of active road segment THREE.Groups.
   */
  public getActiveSegments(): THREE.Group[] {
    return this.cachedActiveGroups;
  }

  public getActiveRecords(): readonly TrackSegmentRecord[] {
    return this.activeSegments;
  }

  public getStats(): TrackGeneratorStats {
    let furthestFrontZ = 0;
    for (const rec of this.activeSegments) {
      if (rec.z < furthestFrontZ) furthestFrontZ = rec.z;
    }
    return {
      activeCount: this.activeSegments.length,
      pooledCount: this.segmentPool.length,
      spawnedTotal: this.spawnedTotal,
      removedTotal: this.removedTotal,
      furthestFrontZ,
    };
  }

  public dispose(): void {
    for (const rec of this.activeSegments) {
      this.scene.remove(rec.group);
      if (this.disposeOnRemove) {
        disposeObject3DResources(rec.group);
      }
    }
    if (this.disposeOnRemove) {
      for (const pooled of this.segmentPool) {
        disposeObject3DResources(pooled);
      }
    }
    this.activeSegments = [];
    this.cachedActiveGroups = [];
    this.segmentPool = [];
  }
}

export interface ProceduralLevelGeneratorOptions {
  scene: THREE.Scene;
  segmentLength?: number;
  laneWidth?: number;
  spawnAheadDistance?: number;
  despawnBehindDistance?: number;
  random?: () => number;
}

export interface ProceduralLevelStats extends TrackGeneratorStats {
  activeObstacleMeshes: number;
  activeArchwayMeshes: number;
  activeCoinMeshes: number;
}

/**
 * Self-contained Three.js Procedural Level Generator that infinitely generates 3-lane track segments,
 * trains, low/high barriers, overhead archways, and coin lines at randomized speed-scaled intervals,
 * recycling objects behind the player for lag-free performance.
 */
export class ProceduralLevelGenerator {
  private readonly scene: THREE.Scene;
  private readonly segmentLength: number;
  private readonly laneWidth: number;
  private readonly random: () => number;
  private readonly trackGenerator: InfiniteTrackGenerator;

  private readonly roadGeo: THREE.BoxGeometry;
  private readonly roadMat: THREE.MeshStandardMaterial;
  private readonly laneLineGeo: THREE.BoxGeometry;
  private readonly laneLineMat: THREE.MeshStandardMaterial;
  private readonly trainGeo: THREE.BoxGeometry;
  private readonly trainMat: THREE.MeshStandardMaterial;
  private readonly lowBarrierGeo: THREE.BoxGeometry;
  private readonly lowBarrierMat: THREE.MeshStandardMaterial;
  private readonly highBarrierGeo: THREE.BoxGeometry;
  private readonly highBarrierMat: THREE.MeshStandardMaterial;
  private readonly archwayPillarGeo: THREE.BoxGeometry;
  private readonly archwayBeamGeo: THREE.BoxGeometry;
  private readonly archwayMat: THREE.MeshStandardMaterial;
  private readonly coinGeo: THREE.CylinderGeometry;
  private readonly coinMat: THREE.MeshStandardMaterial;

  private readonly entityPools: {
    train: THREE.Mesh[];
    low_barrier: THREE.Mesh[];
    high_barrier: THREE.Mesh[];
    archway: THREE.Group[];
    coin: THREE.Mesh[];
  } = {
    train: [],
    low_barrier: [],
    high_barrier: [],
    archway: [],
    coin: [],
  };

  private currentPlayerSpeed = 24;
  private currentDifficulty = 0.25;
  private activeObstacles = 0;
  private activeArchways = 0;
  private activeCoins = 0;

  constructor(options: ProceduralLevelGeneratorOptions) {
    this.scene = options.scene;
    this.segmentLength = options.segmentLength ?? 36;
    this.laneWidth = options.laneWidth ?? 3.2;
    this.random = options.random ?? Math.random;

    // Shared geometries & materials across all spawned level chunks (minimal GPU draw memory)
    this.roadGeo = new THREE.BoxGeometry(this.laneWidth * 3 + 2.4, 0.3, this.segmentLength);
    this.roadMat = new THREE.MeshStandardMaterial({ color: 0x161d2e, roughness: 0.78, metalness: 0.15 });
    this.laneLineGeo = new THREE.BoxGeometry(0.14, 0.04, this.segmentLength);
    this.laneLineMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.9,
      roughness: 0.3,
    });
    this.trainGeo = new THREE.BoxGeometry(2.35, 3.1, 11.5);
    this.trainMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.35, metalness: 0.65 });
    this.lowBarrierGeo = new THREE.BoxGeometry(2.4, 1.05, 0.7);
    this.lowBarrierMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.35,
      roughness: 0.45,
    });
    this.highBarrierGeo = new THREE.BoxGeometry(2.6, 0.9, 0.65);
    this.highBarrierMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xe11d48,
      emissiveIntensity: 0.45,
      roughness: 0.4,
    });
    this.archwayPillarGeo = new THREE.BoxGeometry(0.65, 6.4, 0.85);
    this.archwayBeamGeo = new THREE.BoxGeometry(this.laneWidth * 3 + 2.6, 0.75, 0.95);
    this.archwayMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: 0x22d3ee,
      emissiveIntensity: 0.65,
      roughness: 0.3,
      metalness: 0.7,
    });
    this.coinGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.14, 12);
    this.coinGeo.rotateX(Math.PI / 2);
    this.coinMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.55,
      roughness: 0.2,
      metalness: 0.85,
    });

    this.trackGenerator = new InfiniteTrackGenerator({
      scene: this.scene,
      segmentLength: this.segmentLength,
      spawnAheadDistance: options.spawnAheadDistance ?? this.segmentLength * 5,
      despawnBehindDistance: options.despawnBehindDistance ?? this.segmentLength * 1.5,
      createSegment: () => this.buildBaseRoadChunk(),
      onSegmentActivated: (group, segIdx) => {
        this.populateSegmentEntities(group, segIdx);
      },
    });
  }

  private buildBaseRoadChunk(): THREE.Group {
    const group = new THREE.Group();
    const deck = new THREE.Mesh(this.roadGeo, this.roadMat);
    deck.position.set(0, -0.15, -this.segmentLength * 0.5);
    group.add(deck);

    for (const laneDividerX of [-this.laneWidth * 0.5, this.laneWidth * 0.5]) {
      const divider = new THREE.Mesh(this.laneLineGeo, this.laneLineMat);
      divider.position.set(laneDividerX, 0.02, -this.segmentLength * 0.5);
      group.add(divider);
    }

    const dynamicHolder = new THREE.Group();
    dynamicHolder.name = 'procedural_entities';
    group.add(dynamicHolder);
    group.userData.dynamicHolder = dynamicHolder;
    return group;
  }

  private releaseHolderEntities(holder: THREE.Group): void {
    while (holder.children.length > 0) {
      const child = holder.children[holder.children.length - 1];
      holder.remove(child);
      child.visible = false;
      const kind = child.userData.poolKind as keyof typeof this.entityPools | undefined;
      if (kind === 'archway') {
        this.entityPools.archway.push(child as THREE.Group);
      } else if (kind && kind in this.entityPools) {
        (this.entityPools[kind] as THREE.Mesh[]).push(child as THREE.Mesh);
      }
    }
  }

  private acquireArchway(): THREE.Group {
    const pooled = this.entityPools.archway.pop();
    if (pooled) {
      pooled.visible = true;
      return pooled;
    }
    const archGroup = new THREE.Group();
    archGroup.name = 'archway';
    archGroup.userData.poolKind = 'archway';
    const halfSpan = this.laneWidth * 1.5 + 0.9;
    const leftPillar = new THREE.Mesh(this.archwayPillarGeo, this.archwayMat);
    leftPillar.position.set(-halfSpan, 3.2, 0);
    const rightPillar = new THREE.Mesh(this.archwayPillarGeo, this.archwayMat);
    rightPillar.position.set(halfSpan, 3.2, 0);
    const topBeam = new THREE.Mesh(this.archwayBeamGeo, this.archwayMat);
    topBeam.position.set(0, 6.2, 0);
    archGroup.add(leftPillar, rightPillar, topBeam);
    return archGroup;
  }

  private acquirePooledMesh(kind: 'train' | 'low_barrier' | 'high_barrier' | 'coin'): THREE.Mesh {
    const pooled = this.entityPools[kind].pop();
    if (pooled) {
      pooled.visible = true;
      return pooled;
    }
    let mesh: THREE.Mesh;
    if (kind === 'low_barrier') {
      mesh = new THREE.Mesh(this.lowBarrierGeo, this.lowBarrierMat);
    } else if (kind === 'high_barrier') {
      mesh = new THREE.Mesh(this.highBarrierGeo, this.highBarrierMat);
    } else if (kind === 'coin') {
      mesh = new THREE.Mesh(this.coinGeo, this.coinMat);
      mesh.name = 'coin';
    } else {
      mesh = new THREE.Mesh(this.trainGeo, this.trainMat);
    }
    mesh.userData.poolKind = kind;
    return mesh;
  }

  private populateSegmentEntities(group: THREE.Group, segIdx: number): void {
    const holder = group.userData.dynamicHolder as THREE.Group;
    this.releaseHolderEntities(holder);
    if (segIdx === 0) {
      // Keep starting runway clean for immediate launch visibility
      this.recountActiveEntities();
      return;
    }

    const plan = distributeObstaclesAndCoinsForSpeed({
      segmentStartZ: 0,
      segmentLength: this.segmentLength,
      playerSpeed: this.currentPlayerSpeed,
      laneWidth: this.laneWidth,
      difficultyIntensity: this.currentDifficulty,
      random: this.random,
    });

    // Acquire pooled 3-lane overhead archways
    for (const arch of plan.archways) {
      const archGroup = this.acquireArchway();
      archGroup.position.set(0, 0, arch.z);
      holder.add(archGroup);
    }

    // Acquire pooled trains & barriers across the 3 lanes
    for (const obs of plan.obstacles) {
      const x = obs.lane * this.laneWidth;
      if (obs.type === 'low_barrier') {
        const mesh = this.acquirePooledMesh('low_barrier');
        mesh.name = 'obstacle_low_barrier';
        mesh.position.set(x, 0.525, obs.z);
        holder.add(mesh);
      } else if (obs.type === 'high_barrier') {
        const mesh = this.acquirePooledMesh('high_barrier');
        mesh.name = 'obstacle_high_barrier';
        mesh.position.set(x, 1.85, obs.z);
        holder.add(mesh);
      } else {
        const mesh = this.acquirePooledMesh('train');
        mesh.name = `obstacle_${obs.type}`;
        mesh.position.set(x, 1.55, obs.z);
        holder.add(mesh);
      }
    }

    // Acquire pooled coins along safe paths & jump arcs
    for (const c of plan.coins) {
      const coin = this.acquirePooledMesh('coin');
      coin.name = 'coin';
      coin.position.set(c.x, c.y, c.z);
      holder.add(coin);
    }

    this.recountActiveEntities();
  }

  private recountActiveEntities(): void {
    let obs = 0;
    let arch = 0;
    let coins = 0;
    for (const seg of this.trackGenerator.getActiveSegments()) {
      const holder = seg.userData.dynamicHolder as THREE.Group | undefined;
      if (!holder) continue;
      for (const child of holder.children) {
        if (child.name === 'archway') arch++;
        else if (child.name === 'coin') coins++;
        else if (child.name.startsWith('obstacle_')) obs++;
      }
    }
    this.activeObstacles = obs;
    this.activeArchways = arch;
    this.activeCoins = coins;
  }

  public reset(startZ = 0, playerSpeed = 24, difficultyIntensity = 0.25): void {
    this.currentPlayerSpeed = playerSpeed;
    this.currentDifficulty = difficultyIntensity;
    this.trackGenerator.reset(startZ);
    this.recountActiveEntities();
  }

  public update(playerZ: number, playerSpeed: number, difficultyIntensity = 0.25): void {
    this.currentPlayerSpeed = playerSpeed;
    this.currentDifficulty = difficultyIntensity;
    this.trackGenerator.update(playerZ);
    this.recountActiveEntities();
  }

  public getStats(): ProceduralLevelStats {
    return {
      ...this.trackGenerator.getStats(),
      activeObstacleMeshes: this.activeObstacles,
      activeArchwayMeshes: this.activeArchways,
      activeCoinMeshes: this.activeCoins,
    };
  }

  public dispose(): void {
    this.trackGenerator.dispose();
    this.entityPools.train.length = 0;
    this.entityPools.low_barrier.length = 0;
    this.entityPools.high_barrier.length = 0;
    this.entityPools.archway.length = 0;
    this.entityPools.coin.length = 0;
    this.roadGeo.dispose();
    this.roadMat.dispose();
    this.laneLineGeo.dispose();
    this.laneLineMat.dispose();
    this.trainGeo.dispose();
    this.trainMat.dispose();
    this.lowBarrierGeo.dispose();
    this.lowBarrierMat.dispose();
    this.highBarrierGeo.dispose();
    this.highBarrierMat.dispose();
    this.archwayPillarGeo.dispose();
    this.archwayBeamGeo.dispose();
    this.archwayMat.dispose();
    this.coinGeo.dispose();
    this.coinMat.dispose();
  }
}
