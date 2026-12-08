import * as THREE from 'three';
import type { Lane } from './types';

export type PooledLevelObjectKind = 'train' | 'low_barrier' | 'high_barrier' | 'coin';

export interface PooledLevelItem {
  id: number;
  kind: PooledLevelObjectKind;
  lane: Lane;
  x: number;
  y: number;
  z: number;
  mesh: THREE.Object3D;
}

export interface PooledProceduralLevelOptions {
  scene: THREE.Scene;
  laneWidth?: number;
  spawnAheadDistance?: number;
  cleanupBehindDistance?: number;
  /** Base spacing in meters at minimum running speed before speed scaling is applied. */
  baseInterval?: number;
  /** Additional meters of spacing per 1 m/s of running speed so faster runs have wider intervals. */
  speedIntervalFactor?: number;
  /** Pre-warmed pool capacities per entity kind for zero mid-run allocation spikes. */
  initialPoolSizes?: Partial<Record<PooledLevelObjectKind, number>>;
  /** Optional custom mesh factory for integrating HD studio meshes into the pool. */
  createMesh?: (kind: PooledLevelObjectKind) => THREE.Object3D;
  random?: () => number;
}

export interface PooledProceduralLevelStats {
  activeCount: number;
  activeTrains: number;
  activeBarriers: number;
  activeCoins: number;
  pooledTrains: number;
  pooledBarriers: number;
  pooledCoins: number;
  totalAllocated: number;
  totalSpawned: number;
  totalRecycled: number;
  currentInterval: number;
  furthestSpawnZ: number;
}

const LANES: readonly Lane[] = [-1, 0, 1];

/**
 * Computes longitudinal spawn spacing between procedural obstacle rows as a strictly
 * increasing function of the current running speed so reaction windows remain fair
 * and readable at extreme velocities.
 */
export function computeIncreasingSpeedInterval(
  runningSpeed: number,
  baseInterval = 11.5,
  speedIntervalFactor = 0.44,
): number {
  const safeSpeed = Math.max(10, Math.min(95, Number.isFinite(runningSpeed) ? runningSpeed : 22));
  const raw = baseInterval + safeSpeed * speedIntervalFactor;
  return Math.max(13, Math.min(54, raw));
}

/**
 * High-performance Object-Pooled Procedural Level Generator for the Three.js FPS Runner.
 * - Pre-warms and manages dedicated pools of trains, barriers (low/high), and coins.
 * - Spawns waves across the 3 lanes (-1, 0, +1) at increasing intervals driven by current speed,
 *   always preserving at least one navigable lane per row.
 * - Automatically recycles passed objects behind the player back into their pools with zero GC.
 */
export class PooledProceduralLevelGenerator {
  private readonly scene: THREE.Scene;
  private readonly laneWidth: number;
  private readonly spawnAheadDistance: number;
  private readonly cleanupBehindDistance: number;
  private readonly baseInterval: number;
  private readonly speedIntervalFactor: number;
  private readonly random: () => number;
  private readonly customCreateMesh?: (kind: PooledLevelObjectKind) => THREE.Object3D;

  // Shared GPU geometries & materials when using built-in meshes
  private readonly sharedGeometries: THREE.BufferGeometry[] = [];
  private readonly sharedMaterials: THREE.Material[] = [];
  private readonly trainGeo: THREE.BoxGeometry;
  private readonly trainMat: THREE.MeshStandardMaterial;
  private readonly lowBarrierGeo: THREE.BoxGeometry;
  private readonly lowBarrierMat: THREE.MeshStandardMaterial;
  private readonly highBarrierGeo: THREE.BoxGeometry;
  private readonly highBarrierMat: THREE.MeshStandardMaterial;
  private readonly coinGeo: THREE.CylinderGeometry;
  private readonly coinMat: THREE.MeshStandardMaterial;

  private readonly pools: Record<PooledLevelObjectKind, THREE.Object3D[]> = {
    train: [],
    low_barrier: [],
    high_barrier: [],
    coin: [],
  };

  private activeItems: PooledLevelItem[] = [];
  private nextItemId = 1;
  private nextSpawnZ = -28;
  private lastInterval = 18;
  private totalAllocated = 0;
  private totalSpawned = 0;
  private totalRecycled = 0;
  private coinSpinPhase = 0;

  constructor(options: PooledProceduralLevelOptions) {
    this.scene = options.scene;
    this.laneWidth = options.laneWidth ?? 3.2;
    this.spawnAheadDistance = Math.max(60, options.spawnAheadDistance ?? 175);
    this.cleanupBehindDistance = Math.max(8, options.cleanupBehindDistance ?? 22);
    this.baseInterval = Math.max(6, options.baseInterval ?? 11.5);
    this.speedIntervalFactor = Math.max(0.15, options.speedIntervalFactor ?? 0.44);
    this.random = options.random ?? Math.random;
    this.customCreateMesh = options.createMesh;

    this.trainGeo = new THREE.BoxGeometry(2.38, 3.15, 11.6);
    this.trainMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a5f,
      emissive: 0x0c2744,
      emissiveIntensity: 0.4,
      roughness: 0.34,
      metalness: 0.68,
    });
    this.lowBarrierGeo = new THREE.BoxGeometry(2.45, 1.05, 0.72);
    this.lowBarrierMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xb45309,
      emissiveIntensity: 0.42,
      roughness: 0.42,
      metalness: 0.35,
    });
    this.highBarrierGeo = new THREE.BoxGeometry(2.65, 0.92, 0.68);
    this.highBarrierMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xbe123c,
      emissiveIntensity: 0.48,
      roughness: 0.38,
      metalness: 0.45,
    });
    this.coinGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.14, 14);
    this.coinGeo.rotateX(Math.PI / 2);
    this.coinMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xd97706,
      emissiveIntensity: 0.58,
      roughness: 0.2,
      metalness: 0.88,
    });

    this.sharedGeometries.push(
      this.trainGeo,
      this.lowBarrierGeo,
      this.highBarrierGeo,
      this.coinGeo,
    );
    this.sharedMaterials.push(
      this.trainMat,
      this.lowBarrierMat,
      this.highBarrierMat,
      this.coinMat,
    );

    const defaults: Record<PooledLevelObjectKind, number> = {
      train: options.initialPoolSizes?.train ?? 10,
      low_barrier: options.initialPoolSizes?.low_barrier ?? 12,
      high_barrier: options.initialPoolSizes?.high_barrier ?? 10,
      coin: options.initialPoolSizes?.coin ?? 48,
    };

    (Object.keys(defaults) as PooledLevelObjectKind[]).forEach((kind) => {
      this.prewarmPool(kind, defaults[kind]);
    });
  }

  private buildMesh(kind: PooledLevelObjectKind): THREE.Object3D {
    this.totalAllocated += 1;
    if (this.customCreateMesh) {
      const custom = this.customCreateMesh(kind);
      custom.visible = false;
      custom.userData.poolKind = kind;
      return custom;
    }

    let mesh: THREE.Mesh;
    if (kind === 'train') {
      mesh = new THREE.Mesh(this.trainGeo, this.trainMat);
      mesh.name = 'pooled_train';
    } else if (kind === 'low_barrier') {
      mesh = new THREE.Mesh(this.lowBarrierGeo, this.lowBarrierMat);
      mesh.name = 'pooled_low_barrier';
    } else if (kind === 'high_barrier') {
      mesh = new THREE.Mesh(this.highBarrierGeo, this.highBarrierMat);
      mesh.name = 'pooled_high_barrier';
    } else {
      mesh = new THREE.Mesh(this.coinGeo, this.coinMat);
      mesh.name = 'pooled_coin';
    }
    mesh.visible = false;
    mesh.userData.poolKind = kind;
    return mesh;
  }

  private prewarmPool(kind: PooledLevelObjectKind, count: number): void {
    const target = Math.max(0, Math.floor(count));
    const pool = this.pools[kind];
    while (pool.length < target) {
      pool.push(this.buildMesh(kind));
    }
  }

  private acquire(kind: PooledLevelObjectKind, lane: Lane, y: number, z: number): PooledLevelItem {
    const pool = this.pools[kind];
    const mesh = pool.pop() ?? this.buildMesh(kind);
    const x = lane * this.laneWidth;
    mesh.visible = true;
    mesh.position.set(x, y, z);
    mesh.rotation.set(0, 0, 0);
    this.scene.add(mesh);

    const item: PooledLevelItem = {
      id: this.nextItemId++,
      kind,
      lane,
      x,
      y,
      z,
      mesh,
    };
    this.activeItems.push(item);
    this.totalSpawned += 1;
    return item;
  }

  private releaseItem(item: PooledLevelItem): void {
    item.mesh.visible = false;
    this.scene.remove(item.mesh);
    this.pools[item.kind].push(item.mesh);
    this.totalRecycled += 1;
  }

  private spawnRowAt(rowZ: number, runningSpeed: number): void {
    const speedNorm = Math.max(0, Math.min(1, (runningSpeed - 16) / 42));
    // Guarantee at least one completely navigable safe lane on every row
    const safeLane = LANES[Math.floor(this.random() * LANES.length)] ?? 0;
    const hazardCandidates = LANES.filter((lane) => lane !== safeLane);

    // Faster runs increase 2-lane wave tension while always preserving >= 1 escape lane
    const dualLaneProb = Math.min(0.76, 0.30 + speedNorm * 0.36);
    const hazardCount = this.random() < dualLaneProb ? 2 : 1;
    const hazardLanes =
      hazardCount === 2
        ? hazardCandidates
        : [hazardCandidates[Math.floor(this.random() * hazardCandidates.length)] ?? 1];

    let jumpBarrierLane: Lane | null = null;
    for (const lane of hazardLanes) {
      const roll = this.random();
      if (roll < 0.38) {
        this.acquire('train', lane, 1.58, rowZ);
      } else if (roll < 0.72) {
        this.acquire('low_barrier', lane, 0.525, rowZ);
        jumpBarrierLane = lane;
      } else {
        this.acquire('high_barrier', lane, 1.92, rowZ);
      }
    }

    // Spawn a crisp coin line in the safe lane or a jump arc over a low barrier
    const coinSpacing = Math.max(2.1, Math.min(3.5, runningSpeed * 0.095));
    if (jumpBarrierLane !== null && this.random() < 0.45) {
      for (let i = -2; i <= 2; i++) {
        const arc = 1 - Math.abs(i) / 2.25;
        this.acquire(
          'coin',
          jumpBarrierLane,
          1.0 + Math.max(0, arc) * 1.45,
          rowZ + i * (coinSpacing * 0.78),
        );
      }
    } else {
      const coinCount = 4;
      for (let i = 0; i < coinCount; i++) {
        this.acquire('coin', safeLane, 1.02, rowZ + (1.5 - i) * coinSpacing);
      }
    }
  }

  /**
   * Releases all currently active items back to their object pools and populates the initial
   * runway ahead of startZ.
   */
  public reset(startZ = 0, runningSpeed = 22): void {
    for (let i = 0; i < this.activeItems.length; i++) {
      this.releaseItem(this.activeItems[i]);
    }
    this.activeItems.length = 0;
    this.coinSpinPhase = 0;
    this.lastInterval = computeIncreasingSpeedInterval(
      runningSpeed,
      this.baseInterval,
      this.speedIntervalFactor,
    );
    this.nextSpawnZ = startZ - Math.max(24, this.lastInterval * 1.25);
    this.update(startZ, runningSpeed, 0);
  }

  /**
   * Cleans up passed objects behind playerZ back into their pools, rotates active coins,
   * and spawns upcoming obstacle/coin waves ahead at speed-scaled increasing intervals.
   */
  public update(playerZ: number, runningSpeed: number, dt = 0.016): void {
    const cleanupThresholdZ = playerZ + this.cleanupBehindDistance;
    this.coinSpinPhase += Math.max(0, dt) * 3.4;

    // 1. In-place cleanup of passed objects back to object pools (zero temporary arrays)
    let writeIdx = 0;
    for (let i = 0; i < this.activeItems.length; i++) {
      const item = this.activeItems[i];
      if (item.z > cleanupThresholdZ) {
        this.releaseItem(item);
      } else {
        if (item.kind === 'coin') {
          item.mesh.rotation.y = this.coinSpinPhase + item.z * 0.14;
        }
        this.activeItems[writeIdx++] = item;
      }
    }
    this.activeItems.length = writeIdx;

    // 2. Spawn upcoming waves ahead up to (playerZ - spawnAheadDistance) using increasing speed interval
    const interval = computeIncreasingSpeedInterval(
      runningSpeed,
      this.baseInterval,
      this.speedIntervalFactor,
    );
    this.lastInterval = interval;

    const horizonZ = playerZ - this.spawnAheadDistance;
    if (this.nextSpawnZ > playerZ - 12) {
      this.nextSpawnZ = playerZ - Math.max(22, interval);
    }

    while (this.nextSpawnZ >= horizonZ) {
      this.spawnRowAt(this.nextSpawnZ, runningSpeed);
      const jitter = 0.9 + this.random() * 0.22;
      this.nextSpawnZ -= interval * jitter;
    }
  }

  /**
   * Manually collects/recycles a specific active item (e.g., when player collects a coin).
   */
  public collectById(id: number): boolean {
    for (let i = 0; i < this.activeItems.length; i++) {
      if (this.activeItems[i].id === id) {
        const [removed] = this.activeItems.splice(i, 1);
        this.releaseItem(removed);
        return true;
      }
    }
    return false;
  }

  public getActiveItems(): readonly PooledLevelItem[] {
    return this.activeItems;
  }

  public getStats(): PooledProceduralLevelStats {
    let activeTrains = 0;
    let activeBarriers = 0;
    let activeCoins = 0;
    let furthestSpawnZ = 0;

    for (let i = 0; i < this.activeItems.length; i++) {
      const item = this.activeItems[i];
      if (item.kind === 'train') activeTrains++;
      else if (item.kind === 'coin') activeCoins++;
      else activeBarriers++;
      if (item.z < furthestSpawnZ) furthestSpawnZ = item.z;
    }

    return {
      activeCount: this.activeItems.length,
      activeTrains,
      activeBarriers,
      activeCoins,
      pooledTrains: this.pools.train.length,
      pooledBarriers: this.pools.low_barrier.length + this.pools.high_barrier.length,
      pooledCoins: this.pools.coin.length,
      totalAllocated: this.totalAllocated,
      totalSpawned: this.totalSpawned,
      totalRecycled: this.totalRecycled,
      currentInterval: this.lastInterval,
      furthestSpawnZ,
    };
  }

  public dispose(): void {
    for (let i = 0; i < this.activeItems.length; i++) {
      this.scene.remove(this.activeItems[i].mesh);
    }
    this.activeItems.length = 0;
    this.pools.train.length = 0;
    this.pools.low_barrier.length = 0;
    this.pools.high_barrier.length = 0;
    this.pools.coin.length = 0;

    for (const geo of this.sharedGeometries) geo.dispose();
    for (const mat of this.sharedMaterials) mat.dispose();
  }
}
