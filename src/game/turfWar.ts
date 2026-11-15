import type { AvatarStyle } from './types';

export const ACTIVE_SECTOR_ID = 'cyber_downtown';
export const JACKPOT_COINS = 5000;
export const CYBER_CROWN_BADGE = 'cyber_crown';
export const MIN_OPEN_CROWN_DISTANCE = 150;

export interface SectorDescriptor {
  id: string;
  name: string;
  subtitle: string;
}

export const TURF_SECTORS: SectorDescriptor[] = [
  {
    id: 'cyber_downtown',
    name: 'Cyber Downtown',
    subtitle: 'Sector 01 · 24-Hour Neon Turf War',
  },
  {
    id: 'sakura_skyline',
    name: 'Sakura Skyline',
    subtitle: 'Sector 02 · High-Altitude Turf War',
  },
  {
    id: 'apex_reactor',
    name: 'Apex Reactor',
    subtitle: 'Sector 03 · Overclock Turf War',
  },
];

export function getSectorDescriptor(sectorId: string): SectorDescriptor {
  return TURF_SECTORS.find((s) => s.id === sectorId) ?? TURF_SECTORS[0];
}

export interface SectorKingState {
  sectorId: string;
  sectorName: string;
  dayKey: string;
  kingUid: string;
  kingName: string;
  kingAvatar: AvatarStyle;
  kingScore: number; // Distance in meters
  kingTopSpeed: number; // km/h
  updatedAtMs: number;
}

export interface SectorRunEntry {
  uid: string;
  sectorId: string;
  dayKey: string;
  playerName: string;
  avatarId: AvatarStyle;
  highScore: number; // Distance in meters
  topSpeed: number; // km/h
  timestampMs: number;
}

export interface SectorArchiveState {
  sectorId: string;
  dayKey: string;
  winnerUid: string;
  winnerName: string;
  winnerAvatar: AvatarStyle;
  highScore: number;
  topSpeed: number;
  jackpotCoins: number;
  badgeId: string;
  jackpotClaimed: boolean;
}

export interface RunnerCrownProfile {
  uid: string;
  playerName: string;
  avatarId: AvatarStyle;
  crownsWon: number;
  jackpotCoinsEarned: number;
  badges: string[];
  lastClaimSector?: string;
  lastClaimDay?: string;
}

/**
 * Formats an epoch timestamp (ms) into UTC YYYY-MM-DD used for daily midnight resets.
 */
export function getUtcDayKey(nowMs = Date.now()): string {
  const d = new Date(nowMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Computes previous UTC YYYY-MM-DD day key from a given YYYY-MM-DD key.
 */
export function getPreviousUtcDayKey(dayKey: string): string {
  const parts = dayKey.split('-').map((n) => Number(n));
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return getUtcDayKey(Date.now() - 86_400_000);
  }
  const [y, m, d] = parts;
  const prevMs = Date.UTC(y, m - 1, d) - 86_400_000;
  return getUtcDayKey(prevMs);
}

/**
 * Milliseconds remaining until next 00:00:00 UTC midnight daily jackpot payout & reset.
 */
export function getMsUntilNextUtcMidnight(nowMs = Date.now()): number {
  const d = new Date(nowMs);
  const nextMidnight = Date.UTC(
    d.getUTCFullYear(),
    d.getUTCMonth(),
    d.getUTCDate() + 1,
    0,
    0,
    0,
    0,
  );
  return Math.max(0, nextMidnight - nowMs);
}

/**
 * Formats milliseconds countdown into crisp HH:MM:SS display.
 */
export function formatCountdownHms(msRemaining: number): string {
  const totalSec = Math.max(0, Math.floor(msRemaining / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function createEmptySectorKing(
  sectorId = ACTIVE_SECTOR_ID,
  nowMs = Date.now(),
): SectorKingState {
  const meta = getSectorDescriptor(sectorId);
  return {
    sectorId: meta.id,
    sectorName: meta.name,
    dayKey: getUtcDayKey(nowMs),
    kingUid: '',
    kingName: 'CROWN OPEN',
    kingAvatar: 'robot',
    kingScore: 0,
    kingTopSpeed: 0,
    updatedAtMs: nowMs,
  };
}

/**
 * Determines whether an existing Firestore sector doc belongs to a prior UTC day
 * and must be archived & reset cleanly on midnight rollover.
 */
export function shouldResetSectorForNewDay(
  storedDayKey: string | null | undefined,
  currentDayKey: string,
): boolean {
  if (!storedDayKey || !currentDayKey) return false;
  return storedDayKey < currentDayKey;
}

/**
 * Returns the exact road target distance (meters) where the Gold/Cyan Dethrone Gate spawns.
 * If nobody has claimed the crown yet today, spawns at MIN_OPEN_CROWN_DISTANCE (150m).
 */
export function getDethroneTargetDistance(
  king: Pick<SectorKingState, 'kingScore' | 'kingUid'> | null | undefined,
): number {
  if (!king || !king.kingUid || king.kingScore <= 0) {
    return MIN_OPEN_CROWN_DISTANCE;
  }
  return Math.max(10, Math.round(king.kingScore));
}

/**
 * Edge-triggered check returning true on the exact simulation step when player passes the Crown Target line.
 */
export function hasCrossedCrownTarget(
  currentDistance: number,
  targetDistance: number,
  alreadyDethroned: boolean,
): boolean {
  if (alreadyDethroned || targetDistance <= 0) return false;
  return currentDistance >= targetDistance;
}

/**
 * Builds crisp dynamic billboard text strings matching 'SECTOR KING: PLAYER_X - 4,520M'.
 */
export function formatBillboardCrownText(
  king: Pick<SectorKingState, 'kingUid' | 'kingName' | 'kingScore' | 'kingTopSpeed' | 'sectorName'> | null | undefined,
): {
  header: string;
  headline: string;
  subline: string;
  isOpen: boolean;
} {
  if (!king || !king.kingUid || king.kingScore <= 0) {
    return {
      header: `${(king?.sectorName ?? 'CYBER DOWNTOWN').toUpperCase()} · 24H TURF WAR`,
      headline: `CROWN OPEN · TARGET ${MIN_OPEN_CROWN_DISTANCE}M`,
      subline: 'JACKPOT: 5,000 COINS + CYBER CROWN',
      isOpen: true,
    };
  }
  const cleanName = king.kingName.toUpperCase().slice(0, 16);
  const formattedScore = Math.round(king.kingScore).toLocaleString('en-US');
  return {
    header: `${king.sectorName.toUpperCase()} · KING OF THE SECTOR`,
    headline: `SECTOR KING: ${cleanName} - ${formattedScore}M`,
    subline: `TOP SPEED ${Math.round(king.kingTopSpeed)} KM/H · BEAT TO CLAIM CROWN`,
    isOpen: false,
  };
}
