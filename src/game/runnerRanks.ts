import { computeRunnerLevel } from './squadMatch';

export type LevelUpAccentTheme = 'cyan' | 'amber' | 'violet' | 'gold';

export interface RunnerRankTier {
  tier: number;
  minDistance: number;
  title: string;
  badgeCode: string;
  accentTheme: LevelUpAccentTheme;
  tagline: string;
}

export interface LevelUpNotificationEvent {
  id: string;
  kind: 'rank' | 'level';
  previousLabel: string;
  newTitle: string;
  tierIndex: number;
  subtitle: string;
  accentTheme: LevelUpAccentTheme;
  badgeCode: string;
  milestoneDistance: number;
}

export interface RankUpCheckInput {
  runDistance: number;
  baseTotalDistance: number;
  lastAnnouncedRankTier: number;
  lastAnnouncedLevel: number;
  nowMs?: number;
}

export interface RankUpCheckResult {
  events: LevelUpNotificationEvent[];
  nextAnnouncedRankTier: number;
  nextAnnouncedLevel: number;
  currentRank: RunnerRankTier;
  currentLevel: number;
}

export const LEVEL_UP_DISPLAY_MS = 3600;

export const RUNNER_RANK_TIERS: readonly RunnerRankTier[] = [
  {
    tier: 1,
    minDistance: 0,
    title: 'Metro Runner',
    badgeCode: 'RANK I',
    accentTheme: 'cyan',
    tagline: 'Sector Entry Pace',
  },
  {
    tier: 2,
    minDistance: 120,
    title: 'Neon Sprinter',
    badgeCode: 'RANK II',
    accentTheme: 'cyan',
    tagline: '120m Velocity Milestone',
  },
  {
    tier: 3,
    minDistance: 300,
    title: 'Cyber Striker',
    badgeCode: 'RANK III',
    accentTheme: 'amber',
    tagline: '300m Overdrive Milestone',
  },
  {
    tier: 4,
    minDistance: 600,
    title: 'Apex Vanguard',
    badgeCode: 'RANK IV',
    accentTheme: 'violet',
    tagline: '600m Elite Sector Milestone',
  },
  {
    tier: 5,
    minDistance: 1000,
    title: 'Rail Legend',
    badgeCode: 'RANK V',
    accentTheme: 'gold',
    tagline: '1,000m Legendary Milestone',
  },
] as const;

export function getRunnerRankTierForDistance(distanceMeters: number): RunnerRankTier {
  const safeDistance = Number.isFinite(distanceMeters) ? Math.max(0, distanceMeters) : 0;
  let matched = RUNNER_RANK_TIERS[0];
  for (let i = 1; i < RUNNER_RANK_TIERS.length; i++) {
    if (safeDistance >= RUNNER_RANK_TIERS[i].minDistance) {
      matched = RUNNER_RANK_TIERS[i];
    } else {
      break;
    }
  }
  return matched;
}

export function getRunnerRankTierByNumber(tierNumber: number): RunnerRankTier {
  const clamped = Math.max(1, Math.min(RUNNER_RANK_TIERS.length, Math.floor(tierNumber)));
  return RUNNER_RANK_TIERS[clamped - 1];
}

export function getNextRunnerRankTier(currentTier: number): RunnerRankTier | null {
  const idx = RUNNER_RANK_TIERS.findIndex((t) => t.tier === currentTier);
  if (idx < 0 || idx >= RUNNER_RANK_TIERS.length - 1) return null;
  return RUNNER_RANK_TIERS[idx + 1];
}

/**
 * Pure detector that compares a runner's live run distance and cumulative total
 * distance against the previously announced rank tier and runner level.
 * Emits zero duplicate notifications and handles multi-tier jumps cleanly.
 */
export function detectRunnerRankUp(input: RankUpCheckInput): RankUpCheckResult {
  const safeRunDist = Number.isFinite(input.runDistance) ? Math.max(0, input.runDistance) : 0;
  const safeBaseDist = Number.isFinite(input.baseTotalDistance)
    ? Math.max(0, input.baseTotalDistance)
    : 0;
  const nowMs = input.nowMs ?? Date.now();

  const currentRank = getRunnerRankTierForDistance(safeRunDist);
  const currentLevel = computeRunnerLevel(safeBaseDist + safeRunDist);

  const safeLastRank = Math.max(1, Math.min(RUNNER_RANK_TIERS.length, Math.floor(input.lastAnnouncedRankTier)));
  const safeLastLevel = Math.max(1, Math.floor(input.lastAnnouncedLevel));

  const events: LevelUpNotificationEvent[] = [];
  let nextAnnouncedRankTier = safeLastRank;
  let nextAnnouncedLevel = safeLastLevel;

  if (currentRank.tier > safeLastRank) {
    const prevRank = getRunnerRankTierByNumber(safeLastRank);
    events.push({
      id: `rank-${currentRank.tier}-${nowMs}`,
      kind: 'rank',
      previousLabel: prevRank.title,
      newTitle: currentRank.title,
      tierIndex: currentRank.tier,
      subtitle: currentRank.tagline,
      accentTheme: currentRank.accentTheme,
      badgeCode: currentRank.badgeCode,
      milestoneDistance: Math.round(safeRunDist),
    });
    nextAnnouncedRankTier = currentRank.tier;
  }

  if (currentLevel > safeLastLevel) {
    events.push({
      id: `level-${currentLevel}-${nowMs}`,
      kind: 'level',
      previousLabel: `LVL ${safeLastLevel}`,
      newTitle: `Level ${currentLevel}`,
      tierIndex: Math.min(6, Math.max(2, currentLevel)),
      subtitle: 'Career Runner Level Unlocked',
      accentTheme: 'gold',
      badgeCode: `LVL ${currentLevel}`,
      milestoneDistance: Math.round(safeBaseDist + safeRunDist),
    });
    nextAnnouncedLevel = currentLevel;
  }

  return {
    events,
    nextAnnouncedRankTier,
    nextAnnouncedLevel,
    currentRank,
    currentLevel,
  };
}

export function enqueueLevelUpEvents(
  queue: readonly LevelUpNotificationEvent[],
  incoming: readonly LevelUpNotificationEvent[],
): LevelUpNotificationEvent[] {
  if (incoming.length === 0) return [...queue];
  const seenIds = new Set(queue.map((item) => item.id));
  const merged = [...queue];
  for (const ev of incoming) {
    if (!seenIds.has(ev.id)) {
      merged.push(ev);
      seenIds.add(ev.id);
    }
  }
  return merged;
}

export function createRankUpPreviewEvent(tierNumber = 2, nowMs = Date.now()): LevelUpNotificationEvent {
  const targetTier = Math.max(2, Math.min(RUNNER_RANK_TIERS.length, Math.floor(tierNumber)));
  const target = getRunnerRankTierByNumber(targetTier);
  const previous = getRunnerRankTierByNumber(targetTier - 1);
  return {
    id: `rank-preview-${target.tier}-${nowMs}`,
    kind: 'rank',
    previousLabel: previous.title,
    newTitle: target.title,
    tierIndex: target.tier,
    subtitle: target.tagline,
    accentTheme: target.accentTheme,
    badgeCode: target.badgeCode,
    milestoneDistance: target.minDistance,
  };
}
