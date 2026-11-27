import type { Lane, ObstacleType } from './types';

export const DEATH_REPLAY_WINDOW_SEC = 2.0;
export const DEATH_REPLAY_SAMPLE_INTERVAL_SEC = 0.05;

export interface ReplayNearbyObstacle {
  id: number;
  type: ObstacleType;
  lane: Lane;
  /** Relative Z position from player at sample time (negative = ahead, 0 = colliding, positive = passed) */
  relZ: number;
  length: number;
}

export interface DeathReplaySample {
  /** Monotonic elapsed run seconds when captured (normalized to [-2.0 .. 0] in summary) */
  tSec: number;
  x: number;
  y: number;
  z: number;
  lane: Lane;
  speedKmh: number;
  isJumping: boolean;
  isSliding: boolean;
  hoverboardActive: boolean;
  nearbyObstacles: ReplayNearbyObstacle[];
}

export type PlayerImpactPosture = 'RUNNING' | 'MID-AIR JUMP' | 'LOW SLIDE' | 'HOVERBOARD';

export interface FatalObstacleInfo {
  id: number;
  type: ObstacleType;
  lane: Lane;
  z: number;
  length: number;
}

export interface FatalObstacleSummary {
  id: number;
  type: ObstacleType;
  displayName: string;
  categoryLabel: string;
  lane: Lane;
  laneLabel: 'LEFT LANE' | 'CENTER LANE' | 'RIGHT LANE';
  accentColor: string;
  dodgeHint: string;
  impactSpeedKmh: number;
  playerPosture: PlayerImpactPosture;
}

export interface DeathReplayData {
  durationSec: number;
  /** Chronological samples with tSec normalized to [-durationSec .. 0.0] */
  samples: DeathReplaySample[];
  fatalObstacle: FatalObstacleSummary;
  distanceMeters: number;
  scoreAtImpact: number;
  coinsAtImpact: number;
  zoneName: string;
}

interface ObstacleMeta {
  displayName: string;
  categoryLabel: string;
  accentColor: string;
  dodgeHint: string;
}

const OBSTACLE_METADATA: Record<ObstacleType, ObstacleMeta> = {
  train: {
    displayName: 'Cyber Metro Train',
    categoryLabel: 'HEAVY TRANSIT',
    accentColor: '#f43f5e',
    dodgeHint: 'Switch lanes early when track hazard lights blink ahead.',
  },
  car: {
    displayName: 'Street Cyber Sedan',
    categoryLabel: 'ROAD TRAFFIC',
    accentColor: '#fb7185',
    dodgeHint: 'Strafe left or right into an open lane before closing distance.',
  },
  hover_car: {
    displayName: 'Hover Interceptor',
    categoryLabel: 'AIR-LANE CRUISER',
    accentColor: '#38bdf8',
    dodgeHint: 'Watch thruster headlights and switch lanes cleanly.',
  },
  cyber_bike: {
    displayName: 'Neon Cyber Bike',
    categoryLabel: 'FAST INTERCEPTOR',
    accentColor: '#f97316',
    dodgeHint: 'React fast to oncoming lane weavers or deploy Hoverboard shield.',
  },
  drone: {
    displayName: 'Security Patrol Drone',
    categoryLabel: 'AERIAL HAZARD',
    accentColor: '#e879f9',
    dodgeHint: 'Swipe DOWN to slide smoothly underneath low-hovering drones.',
  },
  low_barrier: {
    displayName: 'Low Track Barrier',
    categoryLabel: 'GROUND BLOCKADE',
    accentColor: '#facc15',
    dodgeHint: 'Swipe UP (or Space) to vault cleanly over low track barriers.',
  },
  high_barrier: {
    displayName: 'Overhead Neon Gate',
    categoryLabel: 'HIGH CLEARANCE HAZARD',
    accentColor: '#fb7185',
    dodgeHint: 'Swipe DOWN (or S/Down) to tuck and slide beneath overhead gates.',
  },
};

export function getLaneLabel(lane: Lane): 'LEFT LANE' | 'CENTER LANE' | 'RIGHT LANE' {
  if (lane < 0) return 'LEFT LANE';
  if (lane > 0) return 'RIGHT LANE';
  return 'CENTER LANE';
}

export function resolveImpactPosture(params: {
  isJumping: boolean;
  isSliding: boolean;
  hoverboardActive: boolean;
}): PlayerImpactPosture {
  if (params.isSliding) return 'LOW SLIDE';
  if (params.isJumping) return 'MID-AIR JUMP';
  if (params.hoverboardActive) return 'HOVERBOARD';
  return 'RUNNING';
}

export function describeFatalObstacle(params: {
  obstacle: FatalObstacleInfo;
  impactSpeedKmh: number;
  isJumping: boolean;
  isSliding: boolean;
  hoverboardActive: boolean;
}): FatalObstacleSummary {
  const meta = OBSTACLE_METADATA[params.obstacle.type] ?? OBSTACLE_METADATA.low_barrier;
  return {
    id: params.obstacle.id,
    type: params.obstacle.type,
    displayName: meta.displayName,
    categoryLabel: meta.categoryLabel,
    lane: params.obstacle.lane,
    laneLabel: getLaneLabel(params.obstacle.lane),
    accentColor: meta.accentColor,
    dodgeHint: meta.dodgeHint,
    impactSpeedKmh: Math.max(0, Math.round(params.impactSpeedKmh)),
    playerPosture: resolveImpactPosture({
      isJumping: params.isJumping,
      isSliding: params.isSliding,
      hoverboardActive: params.hoverboardActive,
    }),
  };
}

/**
 * Pure rolling ring-buffer recorder keeping strictly the last 2.0 seconds of player motion & nearby hazards.
 */
export class DeathReplayRecorder {
  private readonly windowSec: number;
  private readonly minIntervalSec: number;
  private samples: DeathReplaySample[] = [];
  private lastSampleTime = -Infinity;

  constructor(
    windowSec = DEATH_REPLAY_WINDOW_SEC,
    minIntervalSec = DEATH_REPLAY_SAMPLE_INTERVAL_SEC,
  ) {
    this.windowSec = windowSec;
    this.minIntervalSec = minIntervalSec;
  }

  public reset(): void {
    this.samples = [];
    this.lastSampleTime = -Infinity;
  }

  public record(sample: DeathReplaySample, force = false): void {
    if (!force && sample.tSec - this.lastSampleTime < this.minIntervalSec - 1e-4) {
      return;
    }
    this.lastSampleTime = sample.tSec;
    this.samples.push({
      ...sample,
      nearbyObstacles: sample.nearbyObstacles.map((o) => ({ ...o })),
    });
    const cutoff = sample.tSec - this.windowSec;
    while (this.samples.length > 2 && this.samples[0].tSec < cutoff) {
      this.samples.shift();
    }
  }

  public getSampleCount(): number {
    return this.samples.length;
  }

  public buildSummary(params: {
    impactTimeSec: number;
    finalSample: DeathReplaySample;
    fatalObstacle: FatalObstacleInfo;
    distanceMeters: number;
    scoreAtImpact: number;
    coinsAtImpact: number;
    zoneName: string;
  }): DeathReplayData {
    // Ensure the exact impact instant is captured as the final frame
    this.record(params.finalSample, true);
    const impactTime = params.impactTimeSec;
    const earliestAllowed = impactTime - this.windowSec;
    const filtered = this.samples.filter((s) => s.tSec >= earliestAllowed - 0.06);
    const normalized = filtered.map((s) => ({
      ...s,
      tSec: Math.max(-this.windowSec, Math.min(0, Number((s.tSec - impactTime).toFixed(3)))),
      nearbyObstacles: s.nearbyObstacles.map((o) => ({ ...o })),
    }));

    const actualSpan =
      normalized.length >= 2
        ? Math.min(this.windowSec, Math.max(0.25, -normalized[0].tSec))
        : this.windowSec;

    return {
      durationSec: Number(actualSpan.toFixed(2)),
      samples: normalized,
      fatalObstacle: describeFatalObstacle({
        obstacle: params.fatalObstacle,
        impactSpeedKmh: params.finalSample.speedKmh,
        isJumping: params.finalSample.isJumping,
        isSliding: params.finalSample.isSliding,
        hoverboardActive: params.finalSample.hoverboardActive,
      }),
      distanceMeters: Math.max(0, Math.floor(params.distanceMeters)),
      scoreAtImpact: Math.max(0, Math.floor(params.scoreAtImpact)),
      coinsAtImpact: Math.max(0, Math.floor(params.coinsAtImpact)),
      zoneName: params.zoneName,
    };
  }
}
