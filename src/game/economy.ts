import { computeRunnerLevel } from './squadMatch';
import { cgDataGetItem, cgDataSetItem } from './crazyGamesService';
import {
  AVATAR_FRAMES,
  AVATAR_ITEMS,
  DEFAULT_AVATAR_FRAME_ID,
  DEFAULT_AVATAR_ID,
  WELCOME_GIFT_AVATAR_ID,
  WELCOME_GIFT_FRAME_ID,
} from './avatarCatalog';
import {
  getLevelExclusiveAvatarById,
  getLevelExclusiveFrameById,
  isLevelExclusiveAvatarId,
  isLevelExclusiveFrameId,
  resolveRewardForLevel,
  type LevelUpRewardItem,
} from './levelRewards';
import {
  BOARD_SKINS,
  DEFAULT_BOARD_SKIN_ID,
  DEFAULT_HANDS_SKIN_ID,
  DEFAULT_LEGS_SKIN_ID,
  HANDS_SKINS,
  LEGS_SKINS,
  type ShopSkinCategory,
  type ShopSkinRarity,
} from './shopCatalog';
import type {
  AvatarSource,
  AvatarStyle,
  DifficultyConfig,
  DifficultyId,
  DifficultyMode,
  GameSettingsPatch,
  GraphicsQuality,
  HandStyle,
  HapticIntensity,
  HoverboardTrailConfig,
  HoverboardTrailId,
  MatchHistoryItem,
  PersistentSaveData,
  TargetFps,
  TimeOfDayMode,
  WeatherMode,
} from './types';

export const HAPTIC_INTENSITY_OPTIONS: Array<{ id: HapticIntensity; label: string }> = [
  { id: 'off', label: 'Off' },
  { id: 'low', label: 'Low' },
  { id: 'medium', label: 'Medium' },
  { id: 'high', label: 'High' },
];

export const DEFAULT_GAME_SETTINGS: Required<GameSettingsPatch> = {
  controlSensitivity: 50,
  graphicsQuality: 'high',
  targetFps: 60,
  musicEnabled: true,
  sfxEnabled: true,
  hapticIntensity: 'medium',
  handStyle: 'robot',
};

export const MAX_PLAYER_NAME_LENGTH = 16;

export function sanitizePlayerName(raw: unknown): string {
  if (typeof raw !== 'string') return 'PLAYER';
  const cleaned = raw.replace(/\s+/g, ' ').trim().slice(0, MAX_PLAYER_NAME_LENGTH);
  return cleaned.length > 0 ? cleaned : 'PLAYER';
}

export function getTodayDateKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export const CHAT_MESSAGE_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * Computes ISO-8601 week key (`YYYY-Www`) so weekly leaderboards automatically reset every Monday 00:00 UTC.
 */
export function getCurrentWeekKey(date = new Date()): string {
  const utc = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((utc.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getNextDailyResetLabel(now = new Date()): string {
  const nextUtcMidnight = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + 1,
    0,
    0,
    0,
  );
  const diffMin = Math.max(1, Math.floor((nextUtcMidnight - now.getTime()) / 60000));
  const hrs = Math.floor(diffMin / 60);
  const mins = diffMin % 60;
  return `${hrs}h ${String(mins).padStart(2, '0')}m`;
}

export function getNextWeeklyResetLabel(now = new Date()): string {
  const dayNum = now.getUTCDay() || 7; // Mon=1 .. Sun=7
  const daysToNextMonday = 8 - dayNum;
  const nextMondayUtc = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + daysToNextMonday,
    0,
    0,
    0,
  );
  const diffHrs = Math.max(1, Math.floor((nextMondayUtc - now.getTime()) / 3600000));
  const days = Math.floor(diffHrs / 24);
  const hrs = diffHrs % 24;
  return days > 0 ? `${days}d ${hrs}h` : `${hrs}h`;
}

/**
 * Upgrades tiny Google OAuth profile thumbnails (`=s96-c`, `=w96-h96`, `?sz=96`)
 * on `googleusercontent.com` / `ggpht.com` to crisp 512px HD portraits while
 * leaving non-Google or bare URLs untouched.
 */
export function enhanceGoogleAvatarUrl(url: string, targetSize = 512): string {
  const safeSize = Math.max(128, Math.min(1024, Math.round(targetSize)));
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    const isGooglePhotoHost =
      host.endsWith('googleusercontent.com') || host.endsWith('ggpht.com');
    if (!isGooglePhotoHost) return url;

    // Upgrade `=s96-c`, `=s64`, `=w96-h96-c`, etc. at the end of Google photo path
    if (/=(?:s\d+|w\d+-h\d+)(?:-[a-z0-9-]+)*$/i.test(parsed.pathname)) {
      parsed.pathname = parsed.pathname.replace(
        /=(?:s\d+|w\d+-h\d+)(?:-[a-z0-9-]+)*$/i,
        `=s${safeSize}-c`,
      );
      return parsed.toString();
    }

    // Upgrade legacy `?sz=96` query param on Google photo URLs
    if (parsed.searchParams.has('sz')) {
      parsed.searchParams.set('sz', String(safeSize));
      return parsed.toString();
    }

    return url;
  } catch {
    return url;
  }
}

export function sanitizePhotoUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 512) return '';
  try {
    const parsed = new URL(trimmed);
    const httpsProto = 'https:';
    if (parsed.protocol !== httpsProto) return '';
    return enhanceGoogleAvatarUrl(trimmed, 512);
  } catch {
    return '';
  }
}

export const STORAGE_KEY = 'neon_rail_fps_save_v1';
export const MAX_UPGRADE_LEVEL = 5;
export const AD_REWARD_COINS = 100;
export const DAILY_AD_REWARD_COINS = 200;
export const WELCOME_GIFT_COINS = 200;

export const FOOT_MAX_SPEED_KMH = 100;
export const HOVERBOARD_BASE_SPEED_KMH = 100;
export const MAX_BOOSTED_SPEED_KMH = 100;
export const KMH_TO_MPS = 1 / 3.6;
export const FOOT_MAX_SPEED_MPS = +(FOOT_MAX_SPEED_KMH * KMH_TO_MPS).toFixed(4);
export const HOVERBOARD_BASE_SPEED_MPS = +(HOVERBOARD_BASE_SPEED_KMH * KMH_TO_MPS).toFixed(4);
export const MAX_BOOSTED_SPEED_MPS = +(MAX_BOOSTED_SPEED_KMH * KMH_TO_MPS).toFixed(4);

export const DIFFICULTY_CONFIGS: DifficultyConfig[] = [
  {
    id: 'chill',
    label: 'Chill',
    tagline: '0–100 km/h · Smooth cruise',
    baseSpeed: 0,
    maxSpeed: FOOT_MAX_SPEED_MPS,
    accelPerSec: 0.30,
    trafficSpeedScale: 0.84,
    twoLaneBaseChance: 0.26,
    gapMin: 31,
    scoreMultiplier: 1.0,
    cssAccent: '#34d399',
  },
  {
    id: 'classic',
    label: 'Classic',
    tagline: '0–100 km/h · Standard',
    baseSpeed: 0,
    maxSpeed: FOOT_MAX_SPEED_MPS,
    accelPerSec: 0.42,
    trafficSpeedScale: 1.02,
    twoLaneBaseChance: 0.42,
    gapMin: 27,
    scoreMultiplier: 1.0,
    cssAccent: '#38bdf8',
  },
  {
    id: 'turbo',
    label: 'Turbo',
    tagline: '0–100 km/h · 1.35x Score',
    baseSpeed: 0,
    maxSpeed: FOOT_MAX_SPEED_MPS,
    accelPerSec: 0.56,
    trafficSpeedScale: 1.24,
    twoLaneBaseChance: 0.54,
    gapMin: 25,
    scoreMultiplier: 1.35,
    cssAccent: '#f59e0b',
  },
  {
    id: 'extreme',
    label: 'Extreme',
    tagline: '0–100 km/h · 1.75x Score',
    baseSpeed: 0,
    maxSpeed: FOOT_MAX_SPEED_MPS,
    accelPerSec: 0.70,
    trafficSpeedScale: 1.42,
    twoLaneBaseChance: 0.64,
    gapMin: 23,
    scoreMultiplier: 1.75,
    cssAccent: '#f43f5e',
  },
  {
    id: 'apex',
    label: 'Apex',
    tagline: '0–100 km/h · 2.25x Score',
    baseSpeed: 0,
    maxSpeed: FOOT_MAX_SPEED_MPS,
    accelPerSec: 0.85,
    trafficSpeedScale: 1.58,
    twoLaneBaseChance: 0.72,
    gapMin: 21,
    scoreMultiplier: 2.25,
    cssAccent: '#c084fc',
  },
];

export const DIFFICULTY_MODE_OPTIONS: Array<{
  id: DifficultyMode;
  label: string;
  multiplierLabel: string;
  cssAccent: string;
}> = [
  { id: 'auto', label: 'Auto', multiplierLabel: 'LVL', cssAccent: '#38bdf8' },
  { id: 'chill', label: 'Chill', multiplierLabel: '1.0x', cssAccent: '#34d399' },
  { id: 'classic', label: 'Classic', multiplierLabel: '1.0x', cssAccent: '#38bdf8' },
  { id: 'turbo', label: 'Turbo', multiplierLabel: '1.35x', cssAccent: '#f59e0b' },
  { id: 'extreme', label: 'Extreme', multiplierLabel: '1.75x', cssAccent: '#f43f5e' },
  { id: 'apex', label: 'Apex', multiplierLabel: '2.25x', cssAccent: '#c084fc' },
];

export const WEATHER_OPTIONS: Array<{ id: WeatherMode; label: string }> = [
  { id: 'auto', label: 'All (Auto)' },
  { id: 'clear', label: 'Clear' },
  { id: 'rain', label: 'Rain' },
  { id: 'storm', label: 'Storm' },
  { id: 'snow', label: 'Snow' },
  { id: 'fog', label: 'Fog' },
];

export const TIME_OF_DAY_OPTIONS: Array<{ id: TimeOfDayMode; label: string }> = [
  { id: 'auto', label: 'Auto' },
  { id: 'day', label: 'Day' },
  { id: 'evening', label: 'Evening' },
  { id: 'night', label: 'Night' },
];

export function getDifficultyConfig(id: DifficultyId): DifficultyConfig {
  return DIFFICULTY_CONFIGS.find((d) => d.id === id) ?? DIFFICULTY_CONFIGS[1];
}

export function getRunnerLevelFromSave(
  save: Pick<PersistentSaveData, 'totalDistance'>,
): number {
  return computeRunnerLevel(save.totalDistance);
}

/**
 * Automatically resolves difficulty tier and smoothly scales acceleration,
 * traffic intensity, obstacle gaps, and score multiplier across Runner Levels 1..100.
 * Running speed remains strictly capped at 0–100 km/h on foot (120–140 km/h on Hoverboard, 150 km/h MAX with Nitro).
 */
export function resolveDifficultyForLevel(level: number): DifficultyConfig {
  const safeLevel = Math.max(1, Math.min(100, Math.floor(level)));
  const tierId: DifficultyId =
    safeLevel <= 2
      ? 'chill'
      : safeLevel <= 5
        ? 'classic'
        : safeLevel <= 9
          ? 'turbo'
          : safeLevel <= 15
            ? 'extreme'
            : 'apex';
  const base = getDifficultyConfig(tierId);
  const normProgress = (safeLevel - 1) / 99; // 0.0 at Level 1 -> 1.0 at Level 100
  const baseSpeed = 0;
  const maxSpeed = FOOT_MAX_SPEED_MPS;
  const accelPerSec = Math.min(1.05, +(base.accelPerSec + normProgress * 0.22).toFixed(3));
  const trafficSpeedScale = Math.min(1.85, +(base.trafficSpeedScale + normProgress * 0.3).toFixed(3));
  const twoLaneBaseChance = Math.min(0.8, +(base.twoLaneBaseChance + normProgress * 0.1).toFixed(3));
  const gapMin = Math.max(19, +(base.gapMin - normProgress * 2.5).toFixed(2));
  const scoreMultiplier = +(base.scoreMultiplier + (safeLevel - 1) * 0.05).toFixed(2);
  return {
    ...base,
    tagline: `LVL ${safeLevel} · 0–100 km/h · ${scoreMultiplier.toFixed(2)}x Score`,
    baseSpeed,
    maxSpeed,
    accelPerSec,
    trafficSpeedScale,
    twoLaneBaseChance,
    gapMin,
    scoreMultiplier,
  };
}

/**
 * Resolves the active gameplay difficulty config from save data:
 * - 'auto' (default): dynamically scales with Runner Level 1..100.
 * - Explicit preset ('chill' | 'classic' | 'turbo' | 'extreme' | 'apex'): uses the chosen challenge tier.
 */
export function resolveEffectiveDifficulty(
  save: Pick<PersistentSaveData, 'totalDistance' | 'difficultyMode'>,
): DifficultyConfig {
  const mode = save.difficultyMode ?? 'auto';
  if (mode === 'auto') {
    return resolveDifficultyForLevel(computeRunnerLevel(save.totalDistance));
  }
  return getDifficultyConfig(mode);
}

export function setDifficultyMode(
  save: PersistentSaveData,
  mode: DifficultyMode,
): PersistentSaveData {
  const validMode: DifficultyMode =
    mode === 'auto' ||
    mode === 'chill' ||
    mode === 'classic' ||
    mode === 'turbo' ||
    mode === 'extreme' ||
    mode === 'apex'
      ? mode
      : 'auto';
  const resolved = resolveEffectiveDifficulty({
    totalDistance: save.totalDistance,
    difficultyMode: validMode,
  });
  return {
    ...save,
    difficultyMode: validMode,
    difficulty: resolved.id,
  };
}

export const HOVERBOARD_TRAILS: HoverboardTrailConfig[] = [
  {
    id: 'cyan_pulse',
    name: 'Cyan Pulse',
    tagline: 'Standard issue metro arc reactor trail',
    price: 0,
    primaryHex: 0x00f0ff,
    secondaryHex: 0x0ea5e9,
    cssColor: '#00f0ff',
    cssGlow: 'rgba(0, 240, 255, 0.35)',
  },
  {
    id: 'solar_flare',
    name: 'Solar Flare',
    tagline: 'Superheated amber-gold thruster wake',
    price: 150,
    primaryHex: 0xffaa00,
    secondaryHex: 0xff4500,
    cssColor: '#ffaa00',
    cssGlow: 'rgba(255, 170, 0, 0.38)',
  },
  {
    id: 'plasma_violet',
    name: 'Plasma Violet',
    tagline: 'Overclocked magenta-violet ion wake',
    price: 320,
    primaryHex: 0xd946ef,
    secondaryHex: 0x7c3aed,
    cssColor: '#e879f9',
    cssGlow: 'rgba(217, 70, 239, 0.38)',
  },
  {
    id: 'emerald_hyper',
    name: 'Emerald Hyper',
    tagline: 'High-efficiency toxic emerald flux stream',
    price: 550,
    primaryHex: 0x10b981,
    secondaryHex: 0x34d399,
    cssColor: '#34d399',
    cssGlow: 'rgba(16, 185, 129, 0.38)',
  },
];

export function createDefaultSaveData(): PersistentSaveData {
  return {
    playerName: 'PLAYER',
    avatarStyle: 'human',
    photoUrl: '',
    avatarSource: 'preset',
    todayDateKey: getTodayDateKey(),
    todayDistance: 0,
    coins: 120,
    highScore: 0,
    bestDistance: 0,
    bestTopSpeedKmh: 0,
    totalDistance: 0,
    matchesPlayed: 0,
    matchesWon: 0,
    recentMatches: [],
    magnetLevel: 1,
    multiplierLevel: 1,
    hoverboardLevel: 1,
    boardSpeedLevel: 1,
    unlockedTrails: ['cyan_pulse'],
    equippedTrail: 'cyan_pulse',
    unlockedHandsSkins: [DEFAULT_HANDS_SKIN_ID],
    equippedHandsSkin: DEFAULT_HANDS_SKIN_ID,
    unlockedLegsSkins: [DEFAULT_LEGS_SKIN_ID],
    equippedLegsSkin: DEFAULT_LEGS_SKIN_ID,
    unlockedBoardSkins: [DEFAULT_BOARD_SKIN_ID],
    equippedBoardSkin: DEFAULT_BOARD_SKIN_ID,
    unlockedAvatars: [DEFAULT_AVATAR_ID],
    equippedAvatarId: DEFAULT_AVATAR_ID,
    unlockedAvatarFrames: [DEFAULT_AVATAR_FRAME_ID],
    equippedAvatarFrameId: DEFAULT_AVATAR_FRAME_ID,
    difficulty: 'chill',
    difficultyMode: 'auto',
    weatherMode: 'auto',
    timeOfDay: 'auto',
    handStyle: DEFAULT_GAME_SETTINGS.handStyle,
    controlSensitivity: DEFAULT_GAME_SETTINGS.controlSensitivity,
    graphicsQuality: DEFAULT_GAME_SETTINGS.graphicsQuality,
    targetFps: DEFAULT_GAME_SETTINGS.targetFps,
    musicEnabled: DEFAULT_GAME_SETTINGS.musicEnabled,
    sfxEnabled: DEFAULT_GAME_SETTINGS.sfxEnabled,
    hapticIntensity: DEFAULT_GAME_SETTINGS.hapticIntensity,
    muted: false,
    hasEnteredLobby: false,
    dailyAdRewardDateKey: '',
    dailyRewardStreak: 0,
    welcomeCoinClaimed: false,
    welcomeBundleClaimed: false,
    welcomeRewardDismissed: false,
    totalNearMisses: 0,
    totalEventsSurvived: 0,
    bestStuntCombo: 0,
    totalCoinsCollected: 0,
    totalObstaclesJumped: 0,
    todayCoinsCollected: 0,
    todayObstaclesJumped: 0,
    claimedDailyMissionIds: [],
    claimedAchievementIds: [],
    claimedLevelRewards: [],
  };
}

export function loadSaveData(): PersistentSaveData {
  const defaults = createDefaultSaveData();
  const currentDayKey = getTodayDateKey();
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return defaults;
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PersistentSaveData>;
    const validTrails = Array.isArray(parsed.unlockedTrails)
      ? parsed.unlockedTrails.filter((t): t is HoverboardTrailId =>
          HOVERBOARD_TRAILS.some((cfg) => cfg.id === t),
        )
      : defaults.unlockedTrails;
    if (!validTrails.includes('cyan_pulse')) validTrails.unshift('cyan_pulse');

    const equippedTrail =
      parsed.equippedTrail && validTrails.includes(parsed.equippedTrail)
        ? parsed.equippedTrail
        : 'cyan_pulse';

    const validHandsSkins = Array.isArray(parsed.unlockedHandsSkins)
      ? parsed.unlockedHandsSkins.filter(
          (id): id is string => typeof id === 'string' && HANDS_SKINS.some((s) => s.id === id),
        )
      : [...defaults.unlockedHandsSkins];
    if (!validHandsSkins.includes(DEFAULT_HANDS_SKIN_ID)) {
      validHandsSkins.unshift(DEFAULT_HANDS_SKIN_ID);
    }
    const equippedHandsSkin =
      typeof parsed.equippedHandsSkin === 'string' && validHandsSkins.includes(parsed.equippedHandsSkin)
        ? parsed.equippedHandsSkin
        : DEFAULT_HANDS_SKIN_ID;

    const validLegsSkins = Array.isArray(parsed.unlockedLegsSkins)
      ? parsed.unlockedLegsSkins.filter(
          (id): id is string => typeof id === 'string' && LEGS_SKINS.some((s) => s.id === id),
        )
      : [...defaults.unlockedLegsSkins];
    if (!validLegsSkins.includes(DEFAULT_LEGS_SKIN_ID)) {
      validLegsSkins.unshift(DEFAULT_LEGS_SKIN_ID);
    }
    const equippedLegsSkin =
      typeof parsed.equippedLegsSkin === 'string' && validLegsSkins.includes(parsed.equippedLegsSkin)
        ? parsed.equippedLegsSkin
        : DEFAULT_LEGS_SKIN_ID;

    const validBoardSkins = Array.isArray(parsed.unlockedBoardSkins)
      ? parsed.unlockedBoardSkins.filter(
          (id): id is string => typeof id === 'string' && BOARD_SKINS.some((s) => s.id === id),
        )
      : [...defaults.unlockedBoardSkins];
    if (!validBoardSkins.includes(DEFAULT_BOARD_SKIN_ID)) {
      validBoardSkins.unshift(DEFAULT_BOARD_SKIN_ID);
    }
    const equippedBoardSkin =
      typeof parsed.equippedBoardSkin === 'string' && validBoardSkins.includes(parsed.equippedBoardSkin)
        ? parsed.equippedBoardSkin
        : DEFAULT_BOARD_SKIN_ID;

    const validAvatars = Array.isArray(parsed.unlockedAvatars)
      ? parsed.unlockedAvatars.filter(
          (id): id is string =>
            typeof id === 'string' &&
            (AVATAR_ITEMS.some((a) => a.id === id) || isLevelExclusiveAvatarId(id)),
        )
      : [...defaults.unlockedAvatars];
    if (!validAvatars.includes(DEFAULT_AVATAR_ID)) {
      validAvatars.unshift(DEFAULT_AVATAR_ID);
    }
    const equippedAvatarId =
      typeof parsed.equippedAvatarId === 'string' && validAvatars.includes(parsed.equippedAvatarId)
        ? parsed.equippedAvatarId
        : DEFAULT_AVATAR_ID;

    const validAvatarFrames = Array.isArray(parsed.unlockedAvatarFrames)
      ? parsed.unlockedAvatarFrames.filter(
          (id): id is string =>
            typeof id === 'string' &&
            (AVATAR_FRAMES.some((f) => f.id === id) || isLevelExclusiveFrameId(id)),
        )
      : [...defaults.unlockedAvatarFrames];
    if (!validAvatarFrames.includes(DEFAULT_AVATAR_FRAME_ID)) {
      validAvatarFrames.unshift(DEFAULT_AVATAR_FRAME_ID);
    }
    const equippedAvatarFrameId =
      typeof parsed.equippedAvatarFrameId === 'string' &&
      validAvatarFrames.includes(parsed.equippedAvatarFrameId)
        ? parsed.equippedAvatarFrameId
        : DEFAULT_AVATAR_FRAME_ID;

    const handStyle: HandStyle = 'robot';

    const avatarStyle: AvatarStyle =
      parsed.avatarStyle === 'human' || parsed.avatarStyle === 'robot'
        ? parsed.avatarStyle
        : defaults.avatarStyle;

    const photoUrl = sanitizePhotoUrl(parsed.photoUrl);
    const avatarSource: AvatarSource =
      parsed.avatarSource === 'google' && photoUrl ? 'google' : 'preset';

    const sameDay =
      typeof parsed.todayDateKey === 'string' && parsed.todayDateKey === currentDayKey;
    const todayDistance =
      sameDay && typeof parsed.todayDistance === 'number' && Number.isFinite(parsed.todayDistance)
        ? Math.max(0, Math.round(parsed.todayDistance))
        : 0;
    const todayCoinsCollected =
      sameDay &&
      typeof parsed.todayCoinsCollected === 'number' &&
      Number.isFinite(parsed.todayCoinsCollected)
        ? Math.max(0, Math.floor(parsed.todayCoinsCollected))
        : 0;
    const todayObstaclesJumped =
      sameDay &&
      typeof parsed.todayObstaclesJumped === 'number' &&
      Number.isFinite(parsed.todayObstaclesJumped)
        ? Math.max(0, Math.floor(parsed.todayObstaclesJumped))
        : 0;
    const claimedDailyMissionIds =
      sameDay && Array.isArray(parsed.claimedDailyMissionIds)
        ? parsed.claimedDailyMissionIds.filter((id): id is string => typeof id === 'string')
        : [];
    const claimedAchievementIds = Array.isArray(parsed.claimedAchievementIds)
      ? parsed.claimedAchievementIds.filter((id): id is string => typeof id === 'string')
      : [];
    const claimedLevelRewards = Array.isArray(parsed.claimedLevelRewards)
      ? Array.from(
          new Set(
            parsed.claimedLevelRewards
              .map((lv) => Number(lv))
              .filter((lv) => Number.isFinite(lv) && lv >= 2),
          ),
        )
          .map((lv) => Math.floor(lv))
          .sort((a, b) => a - b)
      : [];

    const bestDistance =
      typeof parsed.bestDistance === 'number' && Number.isFinite(parsed.bestDistance)
        ? Math.max(0, Math.floor(parsed.bestDistance))
        : defaults.bestDistance;
    const totalDistance =
      typeof parsed.totalDistance === 'number' && Number.isFinite(parsed.totalDistance)
        ? Math.max(bestDistance, Math.floor(parsed.totalDistance))
        : Math.max(bestDistance, todayDistance);
    const magnetLevel = clampLevel(parsed.magnetLevel, defaults.magnetLevel);
    const multiplierLevel = clampLevel(parsed.multiplierLevel, defaults.multiplierLevel);
    const hoverboardLevel = clampLevel(parsed.hoverboardLevel, defaults.hoverboardLevel);
    const boardSpeedLevel = clampLevel(parsed.boardSpeedLevel, defaults.boardSpeedLevel);
    const autoLevel = computeRunnerLevel(totalDistance);
    const difficultyMode: DifficultyMode =
      parsed.difficultyMode === 'auto' ||
      parsed.difficultyMode === 'chill' ||
      parsed.difficultyMode === 'classic' ||
      parsed.difficultyMode === 'turbo' ||
      parsed.difficultyMode === 'extreme' ||
      parsed.difficultyMode === 'apex'
        ? parsed.difficultyMode
        : 'auto';
    const difficulty =
      difficultyMode === 'auto'
        ? resolveDifficultyForLevel(autoLevel).id
        : difficultyMode;

    const controlSensitivity =
      typeof parsed.controlSensitivity === 'number' && Number.isFinite(parsed.controlSensitivity)
        ? Math.max(10, Math.min(100, Math.round(parsed.controlSensitivity)))
        : defaults.controlSensitivity;
    const graphicsQuality: GraphicsQuality =
      parsed.graphicsQuality === 'low' ||
      parsed.graphicsQuality === 'medium' ||
      parsed.graphicsQuality === 'high'
        ? parsed.graphicsQuality
        : defaults.graphicsQuality;
    const targetFps: TargetFps =
      parsed.targetFps === 30 || parsed.targetFps === 60 || parsed.targetFps === 90
        ? parsed.targetFps
        : defaults.targetFps;
    const legacyMuted = Boolean(parsed.muted);
    const musicEnabled =
      typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : !legacyMuted;
    const sfxEnabled =
      typeof parsed.sfxEnabled === 'boolean' ? parsed.sfxEnabled : !legacyMuted;
    const hapticIntensity: HapticIntensity =
      parsed.hapticIntensity === 'off' ||
      parsed.hapticIntensity === 'low' ||
      parsed.hapticIntensity === 'medium' ||
      parsed.hapticIntensity === 'high'
        ? parsed.hapticIntensity
        : defaults.hapticIntensity;
    const muted = !musicEnabled && !sfxEnabled;
    const bestTopSpeedKmh =
      typeof parsed.bestTopSpeedKmh === 'number' && Number.isFinite(parsed.bestTopSpeedKmh)
        ? Math.max(0, Math.min(400, Math.round(parsed.bestTopSpeedKmh)))
        : defaults.bestTopSpeedKmh;
    const recentMatches: MatchHistoryItem[] = Array.isArray(parsed.recentMatches)
      ? parsed.recentMatches
          .filter(
            (m): m is MatchHistoryItem =>
              Boolean(m) &&
              typeof m.id === 'string' &&
              (m.result === 'WIN' || m.result === 'DEFEAT' || m.result === 'SOLO') &&
              typeof m.distance === 'number',
          )
          .slice(0, 12)
      : [];

    return {
      playerName: sanitizePlayerName(parsed.playerName),
      avatarStyle,
      photoUrl,
      avatarSource,
      todayDateKey: currentDayKey,
      todayDistance,
      coins: typeof parsed.coins === 'number' && Number.isFinite(parsed.coins) ? Math.max(0, Math.floor(parsed.coins)) : defaults.coins,
      highScore: typeof parsed.highScore === 'number' && Number.isFinite(parsed.highScore) ? Math.max(0, Math.floor(parsed.highScore)) : defaults.highScore,
      bestDistance,
      bestTopSpeedKmh,
      totalDistance,
      matchesPlayed:
        typeof parsed.matchesPlayed === 'number' && Number.isFinite(parsed.matchesPlayed)
          ? Math.max(0, Math.floor(parsed.matchesPlayed))
          : defaults.matchesPlayed,
      matchesWon:
        typeof parsed.matchesWon === 'number' && Number.isFinite(parsed.matchesWon)
          ? Math.max(0, Math.floor(parsed.matchesWon))
          : defaults.matchesWon,
      recentMatches,
      magnetLevel,
      multiplierLevel,
      hoverboardLevel,
      boardSpeedLevel,
      unlockedTrails: validTrails,
      equippedTrail,
      unlockedHandsSkins: validHandsSkins,
      equippedHandsSkin,
      unlockedLegsSkins: validLegsSkins,
      equippedLegsSkin,
      unlockedBoardSkins: validBoardSkins,
      equippedBoardSkin,
      unlockedAvatars: validAvatars,
      equippedAvatarId,
      unlockedAvatarFrames: validAvatarFrames,
      equippedAvatarFrameId,
      difficulty,
      difficultyMode,
      weatherMode: 'auto',
      timeOfDay: 'auto',
      handStyle,
      controlSensitivity,
      graphicsQuality,
      targetFps,
      musicEnabled,
      sfxEnabled,
      hapticIntensity,
      muted,
      hasEnteredLobby: Boolean(parsed.hasEnteredLobby),
      dailyAdRewardDateKey:
        typeof parsed.dailyAdRewardDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.dailyAdRewardDateKey)
          ? parsed.dailyAdRewardDateKey
          : '',
      dailyRewardStreak:
        typeof parsed.dailyRewardStreak === 'number' && Number.isFinite(parsed.dailyRewardStreak)
          ? Math.max(0, Math.min(365, Math.floor(parsed.dailyRewardStreak)))
          : 0,
      welcomeCoinClaimed: Boolean(parsed.welcomeCoinClaimed),
      welcomeBundleClaimed: Boolean(parsed.welcomeBundleClaimed),
      welcomeRewardDismissed: Boolean(parsed.welcomeRewardDismissed),
      totalNearMisses:
        typeof parsed.totalNearMisses === 'number' && Number.isFinite(parsed.totalNearMisses)
          ? Math.max(0, Math.floor(parsed.totalNearMisses))
          : 0,
      totalEventsSurvived:
        typeof parsed.totalEventsSurvived === 'number' && Number.isFinite(parsed.totalEventsSurvived)
          ? Math.max(0, Math.floor(parsed.totalEventsSurvived))
          : 0,
      bestStuntCombo:
        typeof parsed.bestStuntCombo === 'number' && Number.isFinite(parsed.bestStuntCombo)
          ? Math.max(0, Math.floor(parsed.bestStuntCombo))
          : 0,
      totalCoinsCollected:
        typeof parsed.totalCoinsCollected === 'number' && Number.isFinite(parsed.totalCoinsCollected)
          ? Math.max(0, Math.floor(parsed.totalCoinsCollected))
          : 0,
      totalObstaclesJumped:
        typeof parsed.totalObstaclesJumped === 'number' && Number.isFinite(parsed.totalObstaclesJumped)
          ? Math.max(0, Math.floor(parsed.totalObstaclesJumped))
          : 0,
      todayCoinsCollected,
      todayObstaclesJumped,
      claimedDailyMissionIds,
      claimedAchievementIds,
      claimedLevelRewards,
    };
  } catch {
    return defaults;
  }
}

export function persistSaveData(data: PersistentSaveData): void {
  try {
    const serialized = JSON.stringify(data);
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, serialized);
    }
    cgDataSetItem(STORAGE_KEY, serialized);
  } catch {
    // Ignore storage quota errors in restricted WebViews
  }
}

/**
 * Hydrates guest save data from CrazyGames Data Module when present and richer than localStorage.
 */
export function loadSaveDataFromCrazyGames(currentLocal: PersistentSaveData): PersistentSaveData | null {
  try {
    const raw = cgDataGetItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistentSaveData>;
    if (!parsed || typeof parsed !== 'object') return null;
    const cgCoins = typeof parsed.coins === 'number' && Number.isFinite(parsed.coins) ? parsed.coins : 0;
    const cgDist =
      typeof parsed.totalDistance === 'number' && Number.isFinite(parsed.totalDistance)
        ? parsed.totalDistance
        : 0;
    const cgBest =
      typeof parsed.highScore === 'number' && Number.isFinite(parsed.highScore)
        ? parsed.highScore
        : 0;
    // Only replace localStorage when CrazyGames Data Module has equal or newer progress
    if (
      cgDist > currentLocal.totalDistance ||
      cgBest > currentLocal.highScore ||
      cgCoins > currentLocal.coins
    ) {
      const merged: PersistentSaveData = {
        ...currentLocal,
        ...parsed,
        coins: Math.max(currentLocal.coins, cgCoins),
        highScore: Math.max(currentLocal.highScore, cgBest),
        bestDistance: Math.max(
          currentLocal.bestDistance,
          typeof parsed.bestDistance === 'number' ? parsed.bestDistance : 0,
        ),
        totalDistance: Math.max(currentLocal.totalDistance, cgDist),
      };
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
      }
      return merged;
    }
    return null;
  } catch {
    return null;
  }
}

function clampLevel(val: unknown, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(1, Math.min(MAX_UPGRADE_LEVEL, Math.floor(val)));
}

export function getMagnetDuration(level: number): number {
  return 10 + (clampLevel(level, 1) - 1) * 2.5;
}

export function getMultiplierDuration(level: number): number {
  return 10 + (clampLevel(level, 1) - 1) * 2.5;
}

export function getHoverboardDuration(level: number): number {
  return 12 + (clampLevel(level, 1) - 1) * 3;
}

export function getStartingHoverboardCharges(level: number): number {
  return 1 + Math.floor((clampLevel(level, 1) - 1) / 2);
}

/**
 * Target Hoverboard speed in km/h across Shop upgrade levels:
 * Lv.1 = 120 km/h (base), Lv.2 = 125, Lv.3 = 130, Lv.4 = 135, Lv.5 = 140 km/h (Nitro hits 150 km/h MAX).
 */
export function getHoverboardSpeedKmh(level: number): number {
  const safe = clampLevel(level, 1);
  const tiers = [88, 91, 94, 97, 100];
  return tiers[safe - 1] ?? 100;
}

/**
 * Hoverboard overdrive speed multiplier relative to 100 km/h global max speed ceiling:
 * Lv.1 = 0.88x (88 km/h), Lv.2 = 0.91x (91), Lv.3 = 0.94x (94), Lv.4 = 0.97x (97), Lv.5 = 1.00x (100).
 */
export function getHoverboardSpeedMultiplier(level: number): number {
  return +(getHoverboardSpeedKmh(level) / FOOT_MAX_SPEED_KMH).toFixed(2);
}

export function getHoverboardSpeedBoostPct(level: number): number {
  return Math.round((getHoverboardSpeedMultiplier(level) - 1) * 100);
}

export type UpgradeKind = 'magnet' | 'multiplier' | 'hoverboard' | 'boardSpeed';

export function getUpgradeCost(kind: UpgradeKind, currentLevel: number): number {
  if (currentLevel >= MAX_UPGRADE_LEVEL) return 0;
  const base =
    kind === 'magnet'
      ? 100
      : kind === 'multiplier'
        ? 120
        : kind === 'hoverboard'
          ? 140
          : 150;
  return Math.round(base * Math.pow(1.65, currentLevel - 1));
}

export function purchaseUpgrade(
  save: PersistentSaveData,
  kind: UpgradeKind,
): { save: PersistentSaveData; success: boolean } {
  const currentLevel =
    kind === 'magnet'
      ? save.magnetLevel
      : kind === 'multiplier'
        ? save.multiplierLevel
        : kind === 'hoverboard'
          ? save.hoverboardLevel
          : save.boardSpeedLevel;
  if (currentLevel >= MAX_UPGRADE_LEVEL) {
    return { save, success: false };
  }
  const cost = getUpgradeCost(kind, currentLevel);
  if (save.coins < cost) {
    return { save, success: false };
  }
  const nextMagnet = kind === 'magnet' ? currentLevel + 1 : save.magnetLevel;
  const nextMult = kind === 'multiplier' ? currentLevel + 1 : save.multiplierLevel;
  const nextBoard = kind === 'hoverboard' ? currentLevel + 1 : save.hoverboardLevel;
  const nextBoardSpeed = kind === 'boardSpeed' ? currentLevel + 1 : save.boardSpeedLevel;
  const nextLevel = computeRunnerLevel(save.totalDistance);
  const next: PersistentSaveData = {
    ...save,
    coins: save.coins - cost,
    magnetLevel: nextMagnet,
    multiplierLevel: nextMult,
    hoverboardLevel: nextBoard,
    boardSpeedLevel: nextBoardSpeed,
    difficulty: resolveDifficultyForLevel(nextLevel).id,
    weatherMode: 'auto',
    timeOfDay: 'auto',
  };
  return { save: next, success: true };
}

export function purchaseOrEquipTrail(
  save: PersistentSaveData,
  trailId: HoverboardTrailId,
): { save: PersistentSaveData; success: boolean } {
  const config = HOVERBOARD_TRAILS.find((t) => t.id === trailId);
  if (!config) return { save, success: false };

  if (save.unlockedTrails.includes(trailId)) {
    return {
      save: { ...save, equippedTrail: trailId },
      success: true,
    };
  }

  if (save.coins < config.price) {
    return { save, success: false };
  }

  return {
    save: {
      ...save,
      coins: save.coins - config.price,
      unlockedTrails: [...save.unlockedTrails, trailId],
      equippedTrail: trailId,
    },
    success: true,
  };
}

export function purchaseOrEquipShopSkin(
  save: PersistentSaveData,
  category: ShopSkinCategory,
  skinId: string,
): { save: PersistentSaveData; success: boolean; purchased: boolean } {
  const catalog =
    category === 'hands' ? HANDS_SKINS : category === 'legs' ? LEGS_SKINS : BOARD_SKINS;
  const skin = catalog.find((item) => item.id === skinId);
  if (!skin) {
    return { save, success: false, purchased: false };
  }

  const unlockedList =
    category === 'hands'
      ? save.unlockedHandsSkins
      : category === 'legs'
        ? save.unlockedLegsSkins
        : save.unlockedBoardSkins;

  const isOwned = unlockedList.includes(skinId) || skin.cost === 0;
  if (isOwned) {
    const nextUnlocked = unlockedList.includes(skinId) ? unlockedList : [...unlockedList, skinId];
    if (category === 'hands') {
      return {
        save: { ...save, unlockedHandsSkins: nextUnlocked, equippedHandsSkin: skinId },
        success: true,
        purchased: false,
      };
    }
    if (category === 'legs') {
      return {
        save: { ...save, unlockedLegsSkins: nextUnlocked, equippedLegsSkin: skinId },
        success: true,
        purchased: false,
      };
    }
    return {
      save: { ...save, unlockedBoardSkins: nextUnlocked, equippedBoardSkin: skinId },
      success: true,
      purchased: false,
    };
  }

  if (save.coins < skin.cost) {
    return { save, success: false, purchased: false };
  }

  const nextCoins = save.coins - skin.cost;
  if (category === 'hands') {
    return {
      save: {
        ...save,
        coins: nextCoins,
        unlockedHandsSkins: [...save.unlockedHandsSkins, skinId],
        equippedHandsSkin: skinId,
      },
      success: true,
      purchased: true,
    };
  }
  if (category === 'legs') {
    return {
      save: {
        ...save,
        coins: nextCoins,
        unlockedLegsSkins: [...save.unlockedLegsSkins, skinId],
        equippedLegsSkin: skinId,
      },
      success: true,
      purchased: true,
    };
  }
  return {
    save: {
      ...save,
      coins: nextCoins,
      unlockedBoardSkins: [...save.unlockedBoardSkins, skinId],
      equippedBoardSkin: skinId,
    },
    success: true,
    purchased: true,
  };
}

export function purchaseOrEquipAvatar(
  save: PersistentSaveData,
  avatarId: string,
): { save: PersistentSaveData; success: boolean; purchased: boolean } {
  const exclusiveItem = getLevelExclusiveAvatarById(avatarId);
  if (exclusiveItem) {
    if (!save.unlockedAvatars.includes(avatarId)) {
      return { save, success: false, purchased: false };
    }
    return {
      save: {
        ...save,
        equippedAvatarId: avatarId,
        avatarSource: 'preset',
      },
      success: true,
      purchased: false,
    };
  }
  const item = AVATAR_ITEMS.find((a) => a.id === avatarId);
  if (!item) {
    return { save, success: false, purchased: false };
  }

  const isOwned = save.unlockedAvatars.includes(avatarId) || item.cost === 0;
  if (isOwned) {
    const nextUnlocked = save.unlockedAvatars.includes(avatarId)
      ? save.unlockedAvatars
      : [...save.unlockedAvatars, avatarId];
    return {
      save: {
        ...save,
        unlockedAvatars: nextUnlocked,
        equippedAvatarId: avatarId,
        avatarSource: 'preset',
      },
      success: true,
      purchased: false,
    };
  }

  if (save.coins < item.cost) {
    return { save, success: false, purchased: false };
  }

  return {
    save: {
      ...save,
      coins: save.coins - item.cost,
      unlockedAvatars: [...save.unlockedAvatars, avatarId],
      equippedAvatarId: avatarId,
      avatarSource: 'preset',
    },
    success: true,
    purchased: true,
  };
}

export function unequipAvatarToGoogle(
  save: PersistentSaveData,
  googlePhotoUrl?: string | null,
): { save: PersistentSaveData; usedGooglePhoto: boolean } {
  const cleanPhoto = sanitizePhotoUrl(googlePhotoUrl || save.photoUrl);
  if (cleanPhoto) {
    return {
      save: {
        ...save,
        photoUrl: cleanPhoto,
        avatarSource: 'google',
      },
      usedGooglePhoto: true,
    };
  }
  return {
    save: {
      ...save,
      equippedAvatarId: DEFAULT_AVATAR_ID,
      avatarSource: 'preset',
    },
    usedGooglePhoto: false,
  };
}

export function purchaseOrEquipAvatarFrame(
  save: PersistentSaveData,
  frameId: string,
): { save: PersistentSaveData; success: boolean; purchased: boolean } {
  const exclusiveFrame = getLevelExclusiveFrameById(frameId);
  if (exclusiveFrame) {
    if (!save.unlockedAvatarFrames.includes(frameId)) {
      return { save, success: false, purchased: false };
    }
    return {
      save: {
        ...save,
        equippedAvatarFrameId: frameId,
      },
      success: true,
      purchased: false,
    };
  }
  const frame = AVATAR_FRAMES.find((f) => f.id === frameId);
  if (!frame) {
    return { save, success: false, purchased: false };
  }

  const isOwned = save.unlockedAvatarFrames.includes(frameId) || frame.cost === 0;
  if (isOwned) {
    const nextUnlocked = save.unlockedAvatarFrames.includes(frameId)
      ? save.unlockedAvatarFrames
      : [...save.unlockedAvatarFrames, frameId];
    return {
      save: {
        ...save,
        unlockedAvatarFrames: nextUnlocked,
        equippedAvatarFrameId: frameId,
      },
      success: true,
      purchased: false,
    };
  }

  if (save.coins < frame.cost) {
    return { save, success: false, purchased: false };
  }

  return {
    save: {
      ...save,
      coins: save.coins - frame.cost,
      unlockedAvatarFrames: [...save.unlockedAvatarFrames, frameId],
      equippedAvatarFrameId: frameId,
    },
    success: true,
    purchased: true,
  };
}

export function grantAdReward(save: PersistentSaveData, amount = AD_REWARD_COINS): PersistentSaveData {
  return {
    ...save,
    coins: save.coins + Math.max(0, Math.floor(amount)),
  };
}

function getPreviousDateKey(dateKey: string): string {
  const parsed = new Date(`${dateKey}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) return '';
  parsed.setUTCDate(parsed.getUTCDate() - 1);
  return parsed.toISOString().slice(0, 10);
}

export type DailyRewardKind = 'coins' | 'avatar' | 'frame' | 'mega_bundle';

export interface DailyRewardSlot {
  day: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  kind: DailyRewardKind;
  title: string;
  subtitle: string;
  coins: number;
  avatarId?: string;
  frameId?: string;
  fallbackCoins: number;
  rarity: ShopSkinRarity;
  claimed: boolean;
  isToday: boolean;
}

export interface DailyRewardSchedule {
  cycleNumber: number;
  completedDaysInCycle: number;
  nextDayToClaim: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  canClaimToday: boolean;
  slots: DailyRewardSlot[];
  todaySlot: DailyRewardSlot;
}

export interface DailyRewardClaimResult {
  save: PersistentSaveData;
  claimed: boolean;
  rewardCoins: number;
  streak: number;
  dayInCycle: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  cycleNumber: number;
  claimedSlot: DailyRewardSlot | null;
  unlockedAvatarId: string | null;
  unlockedFrameId: string | null;
}

const DAILY_RARITY_ORDER: Record<ShopSkinRarity, number> = {
  standard: 1,
  rare: 2,
  epic: 3,
  legendary: 4,
  mythic: 5,
};

function pickRotatingDailyAvatar(
  unlockedAvatars: readonly string[],
  cycleIndex: number,
  slotSeed: number,
  excludeIds: ReadonlySet<string>,
  preferHighRarity: boolean,
): { id: string; alreadyOwned: boolean } {
  const pool = AVATAR_ITEMS.filter(
    (item) => item.id !== DEFAULT_AVATAR_ID && !excludeIds.has(item.id),
  );
  const locked = pool.filter((item) => !unlockedAvatars.includes(item.id));
  const candidates = locked.length > 0 ? locked : pool;
  const sorted = [...candidates].sort((a, b) => {
    const diff = preferHighRarity
      ? DAILY_RARITY_ORDER[b.rarity] - DAILY_RARITY_ORDER[a.rarity]
      : DAILY_RARITY_ORDER[a.rarity] - DAILY_RARITY_ORDER[b.rarity];
    if (diff !== 0) return diff;
    return a.cost - b.cost;
  });
  const pickIndex =
    sorted.length > 0 ? Math.abs(cycleIndex * 3 + slotSeed) % sorted.length : 0;
  const chosen = sorted[pickIndex] ?? AVATAR_ITEMS[1] ?? AVATAR_ITEMS[0];
  return {
    id: chosen.id,
    alreadyOwned: unlockedAvatars.includes(chosen.id),
  };
}

function pickRotatingDailyFrame(
  unlockedFrames: readonly string[],
  cycleIndex: number,
  slotSeed: number,
  excludeIds: ReadonlySet<string>,
  preferHighRarity: boolean,
): { id: string; alreadyOwned: boolean } {
  const pool = AVATAR_FRAMES.filter(
    (frame) => frame.id !== DEFAULT_AVATAR_FRAME_ID && !excludeIds.has(frame.id),
  );
  const locked = pool.filter((frame) => !unlockedFrames.includes(frame.id));
  const candidates = locked.length > 0 ? locked : pool;
  const sorted = [...candidates].sort((a, b) => {
    const diff = preferHighRarity
      ? DAILY_RARITY_ORDER[b.rarity] - DAILY_RARITY_ORDER[a.rarity]
      : DAILY_RARITY_ORDER[a.rarity] - DAILY_RARITY_ORDER[b.rarity];
    if (diff !== 0) return diff;
    return a.cost - b.cost;
  });
  const pickIndex =
    sorted.length > 0 ? Math.abs(cycleIndex * 2 + slotSeed) % sorted.length : 0;
  const chosen = sorted[pickIndex] ?? AVATAR_FRAMES[1] ?? AVATAR_FRAMES[0];
  return {
    id: chosen.id,
    alreadyOwned: unlockedFrames.includes(chosen.id),
  };
}

function buildSevenDaySlotsForCycle(
  save: Pick<PersistentSaveData, 'unlockedAvatars' | 'unlockedAvatarFrames'>,
  cycleIndex: number,
  completedDaysInCycle: number,
  nextDayToClaim: 1 | 2 | 3 | 4 | 5 | 6 | 7,
  canClaimToday: boolean,
): DailyRewardSlot[] {
  const usedAvatars = new Set<string>();
  const usedFrames = new Set<string>();

  const day2AvatarPick = pickRotatingDailyAvatar(
    save.unlockedAvatars,
    cycleIndex,
    1,
    usedAvatars,
    false,
  );
  usedAvatars.add(day2AvatarPick.id);
  const day2AvatarMeta =
    AVATAR_ITEMS.find((a) => a.id === day2AvatarPick.id) ?? AVATAR_ITEMS[0];

  const day4FramePick = pickRotatingDailyFrame(
    save.unlockedAvatarFrames,
    cycleIndex,
    2,
    usedFrames,
    false,
  );
  usedFrames.add(day4FramePick.id);
  const day4FrameMeta =
    AVATAR_FRAMES.find((f) => f.id === day4FramePick.id) ?? AVATAR_FRAMES[0];

  const day6AvatarPick = pickRotatingDailyAvatar(
    save.unlockedAvatars,
    cycleIndex,
    5,
    usedAvatars,
    true,
  );
  usedAvatars.add(day6AvatarPick.id);
  const day6AvatarMeta =
    AVATAR_ITEMS.find((a) => a.id === day6AvatarPick.id) ?? AVATAR_ITEMS[0];

  const day7FramePick = pickRotatingDailyFrame(
    save.unlockedAvatarFrames,
    cycleIndex,
    6,
    usedFrames,
    true,
  );
  usedFrames.add(day7FramePick.id);
  const day7FrameMeta =
    AVATAR_FRAMES.find((f) => f.id === day7FramePick.id) ?? AVATAR_FRAMES[0];

  const day1Coins = DAILY_AD_REWARD_COINS + cycleIndex * 50;
  const day3Coins = 300 + cycleIndex * 50;
  const day5Coins = 400 + cycleIndex * 50;
  const day7BonusCoins = 500 + cycleIndex * 100;

  const rawSlots: Array<Omit<DailyRewardSlot, 'claimed' | 'isToday'>> = [
    {
      day: 1,
      kind: 'coins',
      title: `+${day1Coins} Coins`,
      subtitle: 'Vault Coin Drop',
      coins: day1Coins,
      fallbackCoins: day1Coins,
      rarity: 'standard',
    },
    {
      day: 2,
      kind: 'avatar',
      title: day2AvatarMeta.name,
      subtitle: day2AvatarPick.alreadyOwned ? '+320 Bonus Coins' : 'HD Avatar Image',
      coins: day2AvatarPick.alreadyOwned ? 320 : 0,
      avatarId: day2AvatarMeta.id,
      fallbackCoins: 320,
      rarity: day2AvatarMeta.rarity,
    },
    {
      day: 3,
      kind: 'coins',
      title: `+${day3Coins} Coins`,
      subtitle: 'Boost Coin Stash',
      coins: day3Coins,
      fallbackCoins: day3Coins,
      rarity: 'rare',
    },
    {
      day: 4,
      kind: 'frame',
      title: day4FrameMeta.name,
      subtitle: day4FramePick.alreadyOwned ? '+350 Bonus Coins' : 'Avatar Frame',
      coins: day4FramePick.alreadyOwned ? 350 : 0,
      frameId: day4FrameMeta.id,
      fallbackCoins: 350,
      rarity: day4FrameMeta.rarity,
    },
    {
      day: 5,
      kind: 'coins',
      title: `+${day5Coins} Coins`,
      subtitle: 'Turbo Coin Cache',
      coins: day5Coins,
      fallbackCoins: day5Coins,
      rarity: 'epic',
    },
    {
      day: 6,
      kind: 'avatar',
      title: day6AvatarMeta.name,
      subtitle: day6AvatarPick.alreadyOwned ? '+450 Bonus Coins' : 'Elite HD Avatar',
      coins: day6AvatarPick.alreadyOwned ? 450 : 0,
      avatarId: day6AvatarMeta.id,
      fallbackCoins: 450,
      rarity: day6AvatarMeta.rarity,
    },
    {
      day: 7,
      kind: 'mega_bundle',
      title: `${day7FrameMeta.name} + ${day7BonusCoins}c`,
      subtitle: day7FramePick.alreadyOwned
        ? `+${day7BonusCoins + 250} Mega Coins`
        : 'Day 7 Frame + Coins',
      coins: day7FramePick.alreadyOwned ? day7BonusCoins + 250 : day7BonusCoins,
      frameId: day7FrameMeta.id,
      fallbackCoins: day7BonusCoins + 250,
      rarity: 'legendary',
    },
  ];

  return rawSlots.map((slot) => ({
    ...slot,
    claimed: slot.day <= completedDaysInCycle,
    isToday: canClaimToday && slot.day === nextDayToClaim,
  }));
}

/**
 * Checks whether the daily Watch-Ad reward is available to claim today.
 */
export function canClaimDailyAdReward(
  save: Pick<PersistentSaveData, 'dailyAdRewardDateKey'>,
  todayKey = getTodayDateKey(),
): boolean {
  return save.dailyAdRewardDateKey !== todayKey;
}

/**
 * Generates an automatic 7-day rotating Daily Reward schedule that mixes scaling Coins,
 * locked HD Avatar portraits, Avatar Frames, and a Day 7 Mega Jackpot across infinite cycles.
 */
export function generateDailyRewardSchedule(
  save: Pick<
    PersistentSaveData,
    'dailyAdRewardDateKey' | 'dailyRewardStreak' | 'unlockedAvatars' | 'unlockedAvatarFrames'
  >,
  todayKey = getTodayDateKey(),
): DailyRewardSchedule {
  const canClaimToday = canClaimDailyAdReward(save, todayKey);
  const yesterdayKey = getPreviousDateKey(todayKey);

  let projectedStreak = save.dailyRewardStreak;
  if (canClaimToday) {
    projectedStreak =
      save.dailyAdRewardDateKey && save.dailyAdRewardDateKey === yesterdayKey
        ? Math.min(365, save.dailyRewardStreak + 1)
        : 1;
  } else {
    projectedStreak = Math.max(1, save.dailyRewardStreak);
  }

  const cycleIndex = Math.floor((projectedStreak - 1) / 7);
  const dayInCycle = (((projectedStreak - 1) % 7) + 1) as 1 | 2 | 3 | 4 | 5 | 6 | 7;
  const completedDaysInCycle = canClaimToday ? dayInCycle - 1 : dayInCycle;

  const slots = buildSevenDaySlotsForCycle(
    save,
    cycleIndex,
    completedDaysInCycle,
    dayInCycle,
    canClaimToday,
  );
  const todaySlot = slots[dayInCycle - 1] ?? slots[0];

  return {
    cycleNumber: cycleIndex + 1,
    completedDaysInCycle,
    nextDayToClaim: dayInCycle,
    canClaimToday,
    slots,
    todaySlot,
  };
}

/**
 * Claims today's Watch-Ad Daily Reward (Coins, HD Avatar Image, Avatar Frame, or Day 7 Mega Bundle)
 * once per calendar day and tracks consecutive 7-day rotating cycles.
 */
export function claimDailyAdReward(
  save: PersistentSaveData,
  todayKey = getTodayDateKey(),
): DailyRewardClaimResult {
  const schedule = generateDailyRewardSchedule(save, todayKey);
  if (!schedule.canClaimToday) {
    return {
      save,
      claimed: false,
      rewardCoins: 0,
      streak: save.dailyRewardStreak,
      dayInCycle: schedule.nextDayToClaim,
      cycleNumber: schedule.cycleNumber,
      claimedSlot: null,
      unlockedAvatarId: null,
      unlockedFrameId: null,
    };
  }

  const yesterdayKey = getPreviousDateKey(todayKey);
  const nextStreak =
    save.dailyAdRewardDateKey && save.dailyAdRewardDateKey === yesterdayKey
      ? Math.min(365, save.dailyRewardStreak + 1)
      : 1;

  const slot = schedule.todaySlot;
  let rewardCoins = slot.coins;
  let unlockedAvatarId: string | null = null;
  let unlockedFrameId: string | null = null;
  let nextUnlockedAvatars = save.unlockedAvatars;
  let nextUnlockedFrames = save.unlockedAvatarFrames;

  if (slot.avatarId) {
    if (!save.unlockedAvatars.includes(slot.avatarId)) {
      nextUnlockedAvatars = [...save.unlockedAvatars, slot.avatarId];
      unlockedAvatarId = slot.avatarId;
    } else if (rewardCoins <= 0) {
      rewardCoins = slot.fallbackCoins;
    }
  }

  if (slot.frameId) {
    if (!save.unlockedAvatarFrames.includes(slot.frameId)) {
      nextUnlockedFrames = [...save.unlockedAvatarFrames, slot.frameId];
      unlockedFrameId = slot.frameId;
    } else if (slot.kind === 'frame' && rewardCoins <= 0) {
      rewardCoins = slot.fallbackCoins;
    }
  }

  return {
    save: {
      ...save,
      coins: save.coins + rewardCoins,
      unlockedAvatars: nextUnlockedAvatars,
      unlockedAvatarFrames: nextUnlockedFrames,
      dailyAdRewardDateKey: todayKey,
      dailyRewardStreak: nextStreak,
    },
    claimed: true,
    rewardCoins,
    streak: nextStreak,
    dayInCycle: schedule.nextDayToClaim,
    cycleNumber: schedule.cycleNumber,
    claimedSlot: { ...slot, claimed: true, isToday: false },
    unlockedAvatarId,
    unlockedFrameId,
  };
}

/**
 * Returns true when a first-time logged-in user still has unclaimed Welcome Starter gifts
 * and has not dismissed the onboarding Welcome modal.
 */
export function shouldShowWelcomeGiftModal(
  save: Pick<
    PersistentSaveData,
    'welcomeRewardDismissed' | 'welcomeCoinClaimed' | 'welcomeBundleClaimed'
  >,
): boolean {
  if (save.welcomeRewardDismissed) return false;
  return !save.welcomeCoinClaimed || !save.welcomeBundleClaimed;
}

/**
 * Claims the First-Time Starter +200 Coins Welcome Bonus (one-time per profile).
 */
export function claimWelcomeCoinBonus(
  save: PersistentSaveData,
): { save: PersistentSaveData; claimed: boolean; rewardCoins: number } {
  if (save.welcomeCoinClaimed) {
    return { save, claimed: false, rewardCoins: 0 };
  }
  return {
    save: {
      ...save,
      coins: save.coins + WELCOME_GIFT_COINS,
      welcomeCoinClaimed: true,
    },
    claimed: true,
    rewardCoins: WELCOME_GIFT_COINS,
  };
}

/**
 * Claims the First-Time Watch-Ad Exclusive Avatar + Matching Frame Bundle
 * and immediately equips both so the player sees their new HD avatar live in the Lobby.
 */
export function claimWelcomeAvatarBundle(
  save: PersistentSaveData,
): { save: PersistentSaveData; claimed: boolean; avatarId: string; frameId: string } {
  if (save.welcomeBundleClaimed) {
    return {
      save,
      claimed: false,
      avatarId: WELCOME_GIFT_AVATAR_ID,
      frameId: WELCOME_GIFT_FRAME_ID,
    };
  }
  const nextUnlockedAvatars = save.unlockedAvatars.includes(WELCOME_GIFT_AVATAR_ID)
    ? save.unlockedAvatars
    : [...save.unlockedAvatars, WELCOME_GIFT_AVATAR_ID];
  const nextUnlockedFrames = save.unlockedAvatarFrames.includes(WELCOME_GIFT_FRAME_ID)
    ? save.unlockedAvatarFrames
    : [...save.unlockedAvatarFrames, WELCOME_GIFT_FRAME_ID];

  return {
    save: {
      ...save,
      unlockedAvatars: nextUnlockedAvatars,
      equippedAvatarId: WELCOME_GIFT_AVATAR_ID,
      unlockedAvatarFrames: nextUnlockedFrames,
      equippedAvatarFrameId: WELCOME_GIFT_FRAME_ID,
      avatarSource: 'preset',
      welcomeBundleClaimed: true,
    },
    claimed: true,
    avatarId: WELCOME_GIFT_AVATAR_ID,
    frameId: WELCOME_GIFT_FRAME_ID,
  };
}

export function dismissWelcomeGiftModal(save: PersistentSaveData): PersistentSaveData {
  if (save.welcomeRewardDismissed) return save;
  return {
    ...save,
    welcomeRewardDismissed: true,
  };
}

export function recordSquadMatchResult(
  save: PersistentSaveData,
  won: boolean,
  winBonusCoins = 250,
): PersistentSaveData {
  return {
    ...save,
    coins: save.coins + (won ? Math.max(0, Math.floor(winBonusCoins)) : 0),
    matchesPlayed: save.matchesPlayed + 1,
    matchesWon: save.matchesWon + (won ? 1 : 0),
  };
}

export function getTrailConfig(trailId: HoverboardTrailId): HoverboardTrailConfig {
  return HOVERBOARD_TRAILS.find((t) => t.id === trailId) ?? HOVERBOARD_TRAILS[0];
}

export function updatePlayerProfile(
  save: PersistentSaveData,
  playerName: string,
  avatarStyle: AvatarStyle = save.avatarStyle,
  avatarSource: AvatarSource = save.avatarSource,
  photoUrl: string = save.photoUrl,
): PersistentSaveData {
  const cleanPhoto = sanitizePhotoUrl(photoUrl);
  const nextSource: AvatarSource = avatarSource === 'google' && cleanPhoto ? 'google' : 'preset';
  return {
    ...save,
    playerName: sanitizePlayerName(playerName),
    avatarStyle,
    avatarSource: nextSource,
    photoUrl: cleanPhoto,
  };
}

export function resolveSignedInPlayerName(
  currentName: string,
  googleDisplayName: string | null | undefined,
): string {
  const cleanCurrent = sanitizePlayerName(currentName);
  if (cleanCurrent !== 'PLAYER') {
    return cleanCurrent;
  }
  const cleanGoogle = sanitizePlayerName(googleDisplayName);
  return cleanGoogle || 'PLAYER';
}

export function applyGoogleAuthToSave(
  save: PersistentSaveData,
  googleDisplayName: string | null | undefined,
  googlePhotoUrl: string | null | undefined,
  forceGoogleAvatar = false,
): PersistentSaveData {
  const nextName = resolveSignedInPlayerName(save.playerName, googleDisplayName);
  const cleanPhoto = sanitizePhotoUrl(googlePhotoUrl);
  const nextPhoto = cleanPhoto || save.photoUrl;
  const shouldUseGoogleAvatar =
    Boolean(nextPhoto) && (forceGoogleAvatar || !save.photoUrl || save.avatarSource === 'google');

  return {
    ...save,
    playerName: nextName,
    photoUrl: nextPhoto,
    avatarSource: shouldUseGoogleAvatar ? 'google' : save.avatarSource,
  };
}

export function clearGoogleAvatarOnSignOut(save: PersistentSaveData): PersistentSaveData {
  return {
    ...save,
    photoUrl: '',
    avatarSource: 'preset',
    hasEnteredLobby: false,
  };
}

export function markLobbySessionEntered(save: PersistentSaveData): PersistentSaveData {
  if (save.hasEnteredLobby) return save;
  return {
    ...save,
    hasEnteredLobby: true,
  };
}

export function applyGameSettings(
  save: PersistentSaveData,
  patch: GameSettingsPatch,
): PersistentSaveData {
  const controlSensitivity =
    typeof patch.controlSensitivity === 'number' && Number.isFinite(patch.controlSensitivity)
      ? Math.max(10, Math.min(100, Math.round(patch.controlSensitivity)))
      : save.controlSensitivity;
  const graphicsQuality: GraphicsQuality =
    patch.graphicsQuality === 'low' ||
    patch.graphicsQuality === 'medium' ||
    patch.graphicsQuality === 'high'
      ? patch.graphicsQuality
      : save.graphicsQuality;
  const targetFps: TargetFps =
    patch.targetFps === 30 || patch.targetFps === 60 || patch.targetFps === 90
      ? patch.targetFps
      : save.targetFps;
  const musicEnabled =
    typeof patch.musicEnabled === 'boolean' ? patch.musicEnabled : save.musicEnabled;
  const sfxEnabled =
    typeof patch.sfxEnabled === 'boolean' ? patch.sfxEnabled : save.sfxEnabled;
  const hapticIntensity: HapticIntensity =
    patch.hapticIntensity === 'off' ||
    patch.hapticIntensity === 'low' ||
    patch.hapticIntensity === 'medium' ||
    patch.hapticIntensity === 'high'
      ? patch.hapticIntensity
      : save.hapticIntensity ?? DEFAULT_GAME_SETTINGS.hapticIntensity;
  const handStyle: HandStyle = 'robot';
  return {
    ...save,
    controlSensitivity,
    graphicsQuality,
    targetFps,
    musicEnabled,
    sfxEnabled,
    hapticIntensity,
    muted: !musicEnabled && !sfxEnabled,
    handStyle,
  };
}

export function resetGameSettings(save: PersistentSaveData): PersistentSaveData {
  return applyGameSettings(save, DEFAULT_GAME_SETTINGS);
}

export function appendMatchHistory(
  save: PersistentSaveData,
  entry: Omit<MatchHistoryItem, 'id' | 'timestamp'> & { id?: string; timestamp?: number },
): PersistentSaveData {
  const item: MatchHistoryItem = {
    id: entry.id ?? `m-${Date.now()}-${Math.floor(Math.random() * 9999)}`,
    result: entry.result,
    score: Math.max(0, Math.round(entry.score)),
    distance: Math.max(0, Math.round(entry.distance)),
    topSpeedKmh: Math.max(0, Math.round(entry.topSpeedKmh)),
    coinsEarned: Math.max(0, Math.floor(entry.coinsEarned)),
    opponentName: entry.opponentName.trim().slice(0, 20) || 'SOLO ARENA',
    timestamp: entry.timestamp ?? Date.now(),
  };
  return {
    ...save,
    bestTopSpeedKmh: Math.max(save.bestTopSpeedKmh || 0, item.topSpeedKmh),
    recentMatches: [item, ...(save.recentMatches ?? [])].slice(0, 12),
  };
}

export function computeWinRatePct(matchesPlayed: number, matchesWon: number): number {
  const played = Math.max(0, Math.floor(matchesPlayed));
  if (played <= 0) return 0;
  const won = Math.max(0, Math.min(played, Math.floor(matchesWon)));
  return +((won / played) * 100).toFixed(1);
}

export type AchievementRarity = 'bronze' | 'silver' | 'gold' | 'platinum' | 'mythic';

export type AchievementIconId =
  | 'bolt'
  | 'trophy'
  | 'coins'
  | 'crown'
  | 'speed'
  | 'shield'
  | 'flame'
  | 'compass';

export interface RunnerAchievement {
  id: string;
  title: string;
  subtitle: string;
  category: 'SPRINT' | 'COMBAT' | 'WEALTH' | 'MASTERY';
  rarity: AchievementRarity;
  icon: AchievementIconId;
  code: string;
  current: number;
  target: number;
  unit?: string;
  unlocked: boolean;
  claimed: boolean;
  rewardCoins: number;
  tier: 'gold' | 'cyan' | 'emerald';
}

export interface DailyMission {
  id: string;
  title: string;
  subtitle: string;
  metric: 'distance' | 'coins' | 'jumps';
  current: number;
  target: number;
  unit: string;
  rewardCoins: number;
  completed: boolean;
  claimed: boolean;
}

export interface PlayerRankTag {
  id: string;
  label: string;
  shortLabel: string;
  minLevel: number;
  maxLevel: number | null;
  textClass: string;
  borderClass: string;
  bgClass: string;
  accentHex: string;
}

export const PLAYER_RANK_TAGS: readonly PlayerRankTag[] = [
  { id: 'beginner', label: 'BEGINNER', shortLabel: 'BEG', minLevel: 1, maxLevel: 2, textClass: 'text-slate-200', borderClass: 'border-slate-400/50', bgClass: 'bg-slate-800/80', accentHex: '#94a3b8' },
  { id: 'rookie', label: 'ROOKIE', shortLabel: 'RKI', minLevel: 3, maxLevel: 4, textClass: 'text-emerald-200', borderClass: 'border-emerald-400/55', bgClass: 'bg-emerald-950/75', accentHex: '#34d399' },
  { id: 'runner', label: 'RUNNER', shortLabel: 'RUN', minLevel: 5, maxLevel: 7, textClass: 'text-cyan-200', borderClass: 'border-cyan-400/60', bgClass: 'bg-cyan-950/75', accentHex: '#22d3ee' },
  { id: 'pro', label: 'PRO', shortLabel: 'PRO', minLevel: 8, maxLevel: 11, textClass: 'text-sky-200', borderClass: 'border-sky-400/65', bgClass: 'bg-sky-950/80', accentHex: '#38bdf8' },
  { id: 'veteran', label: 'VETERAN', shortLabel: 'VET', minLevel: 12, maxLevel: 16, textClass: 'text-indigo-200', borderClass: 'border-indigo-400/65', bgClass: 'bg-indigo-950/80', accentHex: '#818cf8' },
  { id: 'elite', label: 'ELITE', shortLabel: 'ELT', minLevel: 17, maxLevel: 22, textClass: 'text-violet-200', borderClass: 'border-violet-400/70', bgClass: 'bg-violet-950/80', accentHex: '#a78bfa' },
  { id: 'master', label: 'MASTER', shortLabel: 'MST', minLevel: 23, maxLevel: 29, textClass: 'text-amber-200', borderClass: 'border-amber-400/70', bgClass: 'bg-amber-950/75', accentHex: '#fbbf24' },
  { id: 'grandmaster', label: 'GRANDMASTER', shortLabel: 'GM', minLevel: 30, maxLevel: 39, textClass: 'text-orange-200', borderClass: 'border-orange-400/75', bgClass: 'bg-orange-950/80', accentHex: '#fb923c' },
  { id: 'legend', label: 'LEGEND', shortLabel: 'LGD', minLevel: 40, maxLevel: 49, textClass: 'text-rose-200', borderClass: 'border-rose-400/75', bgClass: 'bg-rose-950/80', accentHex: '#fb7185' },
  { id: 'apex_legend', label: 'APEX LEGEND', shortLabel: 'APX', minLevel: 50, maxLevel: null, textClass: 'text-amber-100', borderClass: 'border-amber-300/85', bgClass: 'bg-gradient-to-r from-amber-950/90 via-rose-950/85 to-cyan-950/90', accentHex: '#fde047' },
];

export function getPlayerRankTag(level: number): PlayerRankTag {
  const safeLevel = Math.max(1, Math.floor(Number.isFinite(level) ? level : 1));
  for (let i = PLAYER_RANK_TAGS.length - 1; i >= 0; i--) {
    if (safeLevel >= PLAYER_RANK_TAGS[i].minLevel) {
      return PLAYER_RANK_TAGS[i];
    }
  }
  return PLAYER_RANK_TAGS[0];
}

/**
 * Scales mission & achievement coin rewards gently with the player's runner level
 * so rewards stay balanced against Shop prices and reward genuine progression.
 */
export function computeLevelScaledReward(baseCoins: number, runnerLevel: number): number {
  const safeBase = Math.max(5, Number.isFinite(baseCoins) ? baseCoins : 5);
  const safeLevel = Math.max(1, Math.floor(Number.isFinite(runnerLevel) ? runnerLevel : 1));
  const bonusPct = Math.min(0.85, Math.floor((safeLevel - 1) / 3) * 0.08);
  return Math.max(10, Math.round(safeBase * (1 + bonusPct)));
}

const ACHIEVEMENT_REWARD_BY_RARITY: Record<AchievementRarity, number> = {
  bronze: 25,
  silver: 50,
  gold: 85,
  platinum: 140,
  mythic: 220,
};

const RARITY_WEIGHT: Record<AchievementRarity, number> = {
  mythic: 5,
  platinum: 4,
  gold: 3,
  silver: 2,
  bronze: 1,
};

export function computeRunnerAchievements(save: PersistentSaveData): RunnerAchievement[] {
  const level = computeRunnerLevel(save.totalDistance);
  const totalKm = Math.round((Math.max(0, save.totalDistance) / 1000) * 10) / 10;
  const upgradeSum =
    (save.magnetLevel ?? 0) +
    (save.multiplierLevel ?? 0) +
    (save.hoverboardLevel ?? 0) +
    (save.boardSpeedLevel ?? 1);
  const topSpeed = Math.round(save.bestTopSpeedKmh || 0);
  const totalJumped = Math.max(0, Math.floor(save.totalObstaclesJumped ?? 0));
  const claimedSet = new Set(save.claimedAchievementIds ?? []);

  const rawAchievements: Array<Omit<RunnerAchievement, 'claimed' | 'rewardCoins'>> = [
    {
      id: 'first_sprint',
      title: 'SECTOR INITIATE',
      subtitle: 'Complete a 250 m dash through Cyber Downtown',
      category: 'SPRINT',
      rarity: 'bronze',
      icon: 'compass',
      code: 'BDG-01',
      current: Math.min(250, Math.round(save.bestDistance)),
      target: 250,
      unit: 'm',
      unlocked: save.bestDistance >= 250,
      tier: 'cyan',
    },
    {
      id: 'neon_sprinter',
      title: 'NEON SPRINTER',
      subtitle: 'Reach 1,000 m in a single run or hit 110+ km/h',
      category: 'SPRINT',
      rarity: 'silver',
      icon: 'bolt',
      code: 'BDG-02',
      current: Math.min(1000, Math.max(Math.round(save.bestDistance), topSpeed * 10)),
      target: 1000,
      unit: 'm',
      unlocked: save.bestDistance >= 1000 || topSpeed >= 110,
      tier: 'cyan',
    },
    {
      id: 'velocity_breaker',
      title: 'OVERDRIVE VELOCITY',
      subtitle: 'Hit 145 km/h top velocity on the metro expressway',
      category: 'SPRINT',
      rarity: 'gold',
      icon: 'speed',
      code: 'BDG-03',
      current: Math.min(145, topSpeed),
      target: 145,
      unit: 'km/h',
      unlocked: topSpeed >= 145,
      tier: 'gold',
    },
    {
      id: 'coin_collector_3',
      title: 'COIN COLLECTOR III',
      subtitle: 'Amass 1,500+ total coins in your runner vault',
      category: 'WEALTH',
      rarity: 'gold',
      icon: 'coins',
      code: 'BDG-04',
      current: Math.min(1500, Math.floor(save.coins)),
      target: 1500,
      unit: 'c',
      unlocked: save.coins >= 1500,
      tier: 'gold',
    },
    {
      id: 'gear_architect',
      title: 'CYBER ARCHITECT',
      subtitle: 'Install 6+ total hoverboard & rig upgrades',
      category: 'MASTERY',
      rarity: 'silver',
      icon: 'shield',
      code: 'BDG-05',
      current: Math.min(6, upgradeSum),
      target: 6,
      unit: 'lv',
      unlocked: upgradeSum >= 6,
      tier: 'cyan',
    },
    {
      id: 'high_score_ace',
      title: 'APEX SCORE TITAN',
      subtitle: 'Post a single-run score of 15,000+ points',
      category: 'MASTERY',
      rarity: 'platinum',
      icon: 'flame',
      code: 'BDG-06',
      current: Math.min(15000, Math.round(save.highScore)),
      target: 15000,
      unit: 'pts',
      unlocked: save.highScore >= 15000,
      tier: 'gold',
    },
    {
      id: 'king_sector',
      title: 'KING OF THE SECTOR',
      subtitle: 'Win 5 Head-to-Head 1v1 Sector Duel Matches',
      category: 'COMBAT',
      rarity: 'platinum',
      icon: 'crown',
      code: 'BDG-07',
      current: Math.min(5, save.matchesWon),
      target: 5,
      unit: 'wins',
      unlocked: save.matchesWon >= 5,
      tier: 'gold',
    },
    {
      id: 'marathon_runner',
      title: 'SECTOR MARATHONER',
      subtitle: 'Log 10,000 KM career distance to advance Runner Level',
      category: 'MASTERY',
      rarity: 'mythic',
      icon: 'trophy',
      code: 'BDG-08',
      current: Math.min(10000, totalKm),
      target: 10000,
      unit: 'km',
      unlocked: level >= 2,
      tier: 'emerald',
    },
    {
      id: 'iron_marathon',
      title: 'IRON MARATHON',
      subtitle: 'Survive 3,000 m in a single high-speed run',
      category: 'SPRINT',
      rarity: 'gold',
      icon: 'flame',
      code: 'BDG-09',
      current: Math.min(3000, Math.round(save.bestDistance)),
      target: 3000,
      unit: 'm',
      unlocked: save.bestDistance >= 3000,
      tier: 'gold',
    },
    {
      id: 'cyber_veteran',
      title: 'CYBER VETERAN',
      subtitle: 'Reach Runner Level 5 across career runs',
      category: 'MASTERY',
      rarity: 'platinum',
      icon: 'shield',
      code: 'BDG-10',
      current: Math.min(5, level),
      target: 5,
      unit: 'lvl',
      unlocked: level >= 5,
      tier: 'cyan',
    },
    {
      id: 'hyper_odyssey',
      title: 'HYPER ODYSSEY',
      subtitle: 'Sprint 8,000 m in one run through lethal laser zones',
      category: 'SPRINT',
      rarity: 'platinum',
      icon: 'bolt',
      code: 'BDG-11',
      current: Math.min(8000, Math.round(save.bestDistance)),
      target: 8000,
      unit: 'm',
      unlocked: save.bestDistance >= 8000,
      tier: 'gold',
    },
    {
      id: 'apex_phantom',
      title: 'APEX PHANTOM',
      subtitle: 'Ascend to Runner Level 15 elite mastery',
      category: 'MASTERY',
      rarity: 'mythic',
      icon: 'crown',
      code: 'BDG-12',
      current: Math.min(15, level),
      target: 15,
      unit: 'lvl',
      unlocked: level >= 15,
      tier: 'gold',
    },
    {
      id: 'quantum_legend',
      title: 'QUANTUM LEGEND',
      subtitle: 'Ascend to Runner Level 30 supreme tier',
      category: 'MASTERY',
      rarity: 'mythic',
      icon: 'speed',
      code: 'BDG-13',
      current: Math.min(30, level),
      target: 30,
      unit: 'lvl',
      unlocked: level >= 30,
      tier: 'emerald',
    },
    {
      id: 'cyber_immortal',
      title: 'CYBER IMMORTAL',
      subtitle: 'Reach Runner Level 50 or 15,000 m single-run distance',
      category: 'COMBAT',
      rarity: 'mythic',
      icon: 'trophy',
      code: 'BDG-14',
      current: Math.min(50, level),
      target: 50,
      unit: 'lvl',
      unlocked: level >= 50 || save.bestDistance >= 15000,
      tier: 'emerald',
    },
    {
      id: 'near_miss_ace',
      title: 'RAZOR REFLEX',
      subtitle: 'Pull off 15 close-call Near Misses past oncoming traffic',
      category: 'COMBAT',
      rarity: 'silver',
      icon: 'bolt',
      code: 'BDG-15',
      current: Math.min(15, Math.floor(save.totalNearMisses ?? 0)),
      target: 15,
      unit: 'evades',
      unlocked: (save.totalNearMisses ?? 0) >= 15,
      tier: 'cyan',
    },
    {
      id: 'phantom_drifter',
      title: 'PHANTOM DRIFTER',
      subtitle: 'Weave through 75 highway Near Misses at top speed',
      category: 'COMBAT',
      rarity: 'gold',
      icon: 'speed',
      code: 'BDG-16',
      current: Math.min(75, Math.floor(save.totalNearMisses ?? 0)),
      target: 75,
      unit: 'evades',
      unlocked: (save.totalNearMisses ?? 0) >= 75,
      tier: 'gold',
    },
    {
      id: 'storm_survivor',
      title: 'STORM SURVIVOR',
      subtitle: 'Survive 10 Live Highway Zone Events in career runs',
      category: 'MASTERY',
      rarity: 'gold',
      icon: 'shield',
      code: 'BDG-17',
      current: Math.min(10, Math.floor(save.totalEventsSurvived ?? 0)),
      target: 10,
      unit: 'events',
      unlocked: (save.totalEventsSurvived ?? 0) >= 10,
      tier: 'gold',
    },
    {
      id: 'stunt_virtuoso',
      title: 'STUNT VIRTUOSO',
      subtitle: 'Chain a 6x Stunt Combo of near-misses & barrier vaults',
      category: 'SPRINT',
      rarity: 'platinum',
      icon: 'flame',
      code: 'BDG-18',
      current: Math.min(6, Math.floor(save.bestStuntCombo ?? 0)),
      target: 6,
      unit: 'combo',
      unlocked: (save.bestStuntCombo ?? 0) >= 6,
      tier: 'cyan',
    },
    {
      id: 'gold_baron',
      title: 'HIGHWAY GOLD BARON',
      subtitle: 'Collect 5,000 lifetime coins across highway sprints',
      category: 'WEALTH',
      rarity: 'platinum',
      icon: 'coins',
      code: 'BDG-19',
      current: Math.min(5000, Math.floor(save.totalCoinsCollected ?? 0)),
      target: 5000,
      unit: 'c',
      unlocked: (save.totalCoinsCollected ?? 0) >= 5000,
      tier: 'gold',
    },
    {
      id: 'apex_unstoppable',
      title: 'APEX UNSTOPPABLE',
      subtitle: 'Survive 30 Zone Events & hit a 10x Stunt Combo chain',
      category: 'COMBAT',
      rarity: 'mythic',
      icon: 'crown',
      code: 'BDG-20',
      current: Math.min(30, Math.floor(save.totalEventsSurvived ?? 0)),
      target: 30,
      unit: 'events',
      unlocked: (save.totalEventsSurvived ?? 0) >= 30 && (save.bestStuntCombo ?? 0) >= 10,
      tier: 'emerald',
    },
    {
      id: 'velocity_ace',
      title: 'VELOCITY ACE',
      subtitle: 'Clock 135 km/h peak highway sprint velocity',
      category: 'SPRINT',
      rarity: 'gold',
      icon: 'speed',
      code: 'BDG-21',
      current: Math.min(135, Math.round(save.bestTopSpeedKmh ?? 0)),
      target: 135,
      unit: 'km/h',
      unlocked: (save.bestTopSpeedKmh ?? 0) >= 135,
      tier: 'cyan',
    },
    {
      id: 'iron_veteran',
      title: 'IRON VETERAN',
      subtitle: 'Complete 25 career expressway runs',
      category: 'COMBAT',
      rarity: 'platinum',
      icon: 'shield',
      code: 'BDG-22',
      current: Math.min(25, Math.floor(save.matchesPlayed ?? 0)),
      target: 25,
      unit: 'runs',
      unlocked: (save.matchesPlayed ?? 0) >= 25,
      tier: 'cyan',
    },
    {
      id: 'grand_master_score',
      title: 'GRANDMASTER 50K',
      subtitle: 'Break 50,000 points in a single highway run',
      category: 'MASTERY',
      rarity: 'mythic',
      icon: 'trophy',
      code: 'BDG-23',
      current: Math.min(50_000, Math.floor(save.highScore ?? 0)),
      target: 50_000,
      unit: 'pts',
      unlocked: (save.highScore ?? 0) >= 50_000,
      tier: 'gold',
    },
    {
      id: 'highway_centurion',
      title: 'HIGHWAY CENTURION',
      subtitle: 'Accumulate 50,000 m total career distance',
      category: 'SPRINT',
      rarity: 'mythic',
      icon: 'crown',
      code: 'BDG-24',
      current: Math.min(50_000, Math.floor(save.totalDistance ?? 0)),
      target: 50_000,
      unit: 'm',
      unlocked: (save.totalDistance ?? 0) >= 50_000,
      tier: 'emerald',
    },
    {
      id: 'hurdle_jumper',
      title: 'HURDLE VAULTER',
      subtitle: 'Clear 25 obstacles by jumping or vaulting on the expressway',
      category: 'SPRINT',
      rarity: 'silver',
      icon: 'bolt',
      code: 'BDG-25',
      current: Math.min(25, totalJumped),
      target: 25,
      unit: 'jumps',
      unlocked: totalJumped >= 25,
      tier: 'cyan',
    },
    {
      id: 'parkour_legend',
      title: 'SKYLINE PARKOUR ACE',
      subtitle: 'Clear 150 total obstacles jumped across career runs',
      category: 'MASTERY',
      rarity: 'platinum',
      icon: 'flame',
      code: 'BDG-26',
      current: Math.min(150, totalJumped),
      target: 150,
      unit: 'jumps',
      unlocked: totalJumped >= 150,
      tier: 'gold',
    },
    {
      id: 'street_rookie',
      title: 'STREET ROOKIE',
      subtitle: 'Complete 3 career runs on the Neon Expressway',
      category: 'SPRINT',
      rarity: 'bronze',
      icon: 'compass',
      code: 'BDG-27',
      current: Math.min(3, Math.floor(save.matchesPlayed ?? 0)),
      target: 3,
      unit: 'runs',
      unlocked: (save.matchesPlayed ?? 0) >= 3,
      tier: 'cyan',
    },
    {
      id: 'coin_pocket',
      title: 'POCKET FORTUNE',
      subtitle: 'Collect 500 lifetime coins during highway runs',
      category: 'WEALTH',
      rarity: 'bronze',
      icon: 'coins',
      code: 'BDG-28',
      current: Math.min(500, Math.floor(save.totalCoinsCollected ?? 0)),
      target: 500,
      unit: 'c',
      unlocked: (save.totalCoinsCollected ?? 0) >= 500,
      tier: 'gold',
    },
    {
      id: 'first_victory',
      title: 'FIRST DUEL WIN',
      subtitle: 'Claim your very first 1v1 Duel Victory',
      category: 'COMBAT',
      rarity: 'bronze',
      icon: 'trophy',
      code: 'BDG-29',
      current: Math.min(1, save.matchesWon),
      target: 1,
      unit: 'win',
      unlocked: save.matchesWon >= 1,
      tier: 'gold',
    },
    {
      id: 'jump_starter',
      title: 'AIRBORNE ROOKIE',
      subtitle: 'Jump over 10 obstacles on the highway',
      category: 'SPRINT',
      rarity: 'bronze',
      icon: 'bolt',
      code: 'BDG-30',
      current: Math.min(10, totalJumped),
      target: 10,
      unit: 'jumps',
      unlocked: totalJumped >= 10,
      tier: 'cyan',
    },
    {
      id: 'close_shave',
      title: 'CLOSE SHAVE',
      subtitle: 'Score 5 Near Miss dodges past oncoming traffic',
      category: 'COMBAT',
      rarity: 'bronze',
      icon: 'speed',
      code: 'BDG-31',
      current: Math.min(5, Math.floor(save.totalNearMisses ?? 0)),
      target: 5,
      unit: 'evades',
      unlocked: (save.totalNearMisses ?? 0) >= 5,
      tier: 'cyan',
    },
    {
      id: 'combo_spark',
      title: 'COMBO SPARK',
      subtitle: 'Reach a 3x Stunt Combo chain in a run',
      category: 'SPRINT',
      rarity: 'silver',
      icon: 'flame',
      code: 'BDG-32',
      current: Math.min(3, Math.floor(save.bestStuntCombo ?? 0)),
      target: 3,
      unit: 'combo',
      unlocked: (save.bestStuntCombo ?? 0) >= 3,
      tier: 'cyan',
    },
    {
      id: 'duel_challenger',
      title: 'DUEL CHALLENGER',
      subtitle: 'Win 3 Head-to-Head 1v1 Duel Matches',
      category: 'COMBAT',
      rarity: 'silver',
      icon: 'shield',
      code: 'BDG-33',
      current: Math.min(3, save.matchesWon),
      target: 3,
      unit: 'wins',
      unlocked: save.matchesWon >= 3,
      tier: 'cyan',
    },
    {
      id: 'event_scout',
      title: 'ZONE SCOUT',
      subtitle: 'Survive 3 Live Highway Zone Events',
      category: 'MASTERY',
      rarity: 'silver',
      icon: 'compass',
      code: 'BDG-34',
      current: Math.min(3, Math.floor(save.totalEventsSurvived ?? 0)),
      target: 3,
      unit: 'events',
      unlocked: (save.totalEventsSurvived ?? 0) >= 3,
      tier: 'emerald',
    },
    {
      id: 'avatar_collector',
      title: 'STYLE COLLECTOR',
      subtitle: 'Unlock 5 unique Runner Avatars in the Armory',
      category: 'WEALTH',
      rarity: 'silver',
      icon: 'crown',
      code: 'BDG-35',
      current: Math.min(5, (save.unlockedAvatars ?? []).length),
      target: 5,
      unit: 'skins',
      unlocked: (save.unlockedAvatars ?? []).length >= 5,
      tier: 'gold',
    },
    {
      id: 'frame_stylist',
      title: 'FRAME STYLIST',
      subtitle: 'Unlock 5 unique Profile Avatar Frames',
      category: 'WEALTH',
      rarity: 'silver',
      icon: 'shield',
      code: 'BDG-36',
      current: Math.min(5, (save.unlockedAvatarFrames ?? []).length),
      target: 5,
      unit: 'frames',
      unlocked: (save.unlockedAvatarFrames ?? []).length >= 5,
      tier: 'cyan',
    },
    {
      id: 'score_hunter',
      title: 'SCORE HUNTER',
      subtitle: 'Post a single-run score of 7,500+ points',
      category: 'SPRINT',
      rarity: 'silver',
      icon: 'trophy',
      code: 'BDG-37',
      current: Math.min(7500, Math.round(save.highScore)),
      target: 7500,
      unit: 'pts',
      unlocked: save.highScore >= 7500,
      tier: 'gold',
    },
    {
      id: 'distance_cruiser',
      title: 'HIGHWAY CRUISER',
      subtitle: 'Accumulate 10,000 m total career distance',
      category: 'SPRINT',
      rarity: 'gold',
      icon: 'compass',
      code: 'BDG-38',
      current: Math.min(10_000, Math.floor(save.totalDistance ?? 0)),
      target: 10_000,
      unit: 'm',
      unlocked: (save.totalDistance ?? 0) >= 10_000,
      tier: 'emerald',
    },
    {
      id: 'treasure_seeker',
      title: 'TREASURE SEEKER',
      subtitle: 'Collect 2,500 lifetime coins on the highway',
      category: 'WEALTH',
      rarity: 'gold',
      icon: 'coins',
      code: 'BDG-39',
      current: Math.min(2500, Math.floor(save.totalCoinsCollected ?? 0)),
      target: 2500,
      unit: 'c',
      unlocked: (save.totalCoinsCollected ?? 0) >= 2500,
      tier: 'gold',
    },
    {
      id: 'evasion_pro',
      title: 'EVASION PRO',
      subtitle: 'Thread 35 Near Misses past expressway vehicles',
      category: 'COMBAT',
      rarity: 'gold',
      icon: 'bolt',
      code: 'BDG-40',
      current: Math.min(35, Math.floor(save.totalNearMisses ?? 0)),
      target: 35,
      unit: 'evades',
      unlocked: (save.totalNearMisses ?? 0) >= 35,
      tier: 'cyan',
    },
    {
      id: 'sky_vaulter',
      title: 'SKY VAULTER',
      subtitle: 'Clear 75 obstacles by jumping across career runs',
      category: 'SPRINT',
      rarity: 'gold',
      icon: 'flame',
      code: 'BDG-41',
      current: Math.min(75, totalJumped),
      target: 75,
      unit: 'jumps',
      unlocked: totalJumped >= 75,
      tier: 'gold',
    },
    {
      id: 'duel_gladiator',
      title: 'DUEL GLADIATOR',
      subtitle: 'Win 12 Head-to-Head 1v1 Duel Matches',
      category: 'COMBAT',
      rarity: 'platinum',
      icon: 'crown',
      code: 'BDG-42',
      current: Math.min(12, save.matchesWon),
      target: 12,
      unit: 'wins',
      unlocked: save.matchesWon >= 12,
      tier: 'gold',
    },
    {
      id: 'tech_engineer',
      title: 'RIG ENGINEER',
      subtitle: 'Install 12+ total hoverboard & gear upgrades',
      category: 'MASTERY',
      rarity: 'platinum',
      icon: 'shield',
      code: 'BDG-43',
      current: Math.min(12, upgradeSum),
      target: 12,
      unit: 'lv',
      unlocked: upgradeSum >= 12,
      tier: 'cyan',
    },
    {
      id: 'coin_mogul',
      title: 'NEON COIN MOGUL',
      subtitle: 'Collect 15,000 lifetime coins in your career',
      category: 'WEALTH',
      rarity: 'platinum',
      icon: 'coins',
      code: 'BDG-44',
      current: Math.min(15_000, Math.floor(save.totalCoinsCollected ?? 0)),
      target: 15_000,
      unit: 'c',
      unlocked: (save.totalCoinsCollected ?? 0) >= 15_000,
      tier: 'gold',
    },
    {
      id: 'mach_runner',
      title: 'MACH RUNNER',
      subtitle: 'Reach 165 km/h peak hoverboard velocity',
      category: 'SPRINT',
      rarity: 'platinum',
      icon: 'speed',
      code: 'BDG-45',
      current: Math.min(165, topSpeed),
      target: 165,
      unit: 'km/h',
      unlocked: topSpeed >= 165,
      tier: 'cyan',
    },
    {
      id: 'wardrobe_elite',
      title: 'WARDROBE ELITE',
      subtitle: 'Unlock 15 unique Runner Avatars in your vault',
      category: 'WEALTH',
      rarity: 'platinum',
      icon: 'crown',
      code: 'BDG-46',
      current: Math.min(15, (save.unlockedAvatars ?? []).length),
      target: 15,
      unit: 'skins',
      unlocked: (save.unlockedAvatars ?? []).length >= 15,
      tier: 'emerald',
    },
    {
      id: 'duel_warlord',
      title: 'DUEL WARLORD',
      subtitle: 'Dominate 25 Head-to-Head 1v1 Duel Victories',
      category: 'COMBAT',
      rarity: 'mythic',
      icon: 'trophy',
      code: 'BDG-47',
      current: Math.min(25, save.matchesWon),
      target: 25,
      unit: 'wins',
      unlocked: save.matchesWon >= 25,
      tier: 'gold',
    },
    {
      id: 'century_runner',
      title: 'CENTURY RUNNER',
      subtitle: 'Complete 100 career runs on the expressway',
      category: 'MASTERY',
      rarity: 'mythic',
      icon: 'flame',
      code: 'BDG-48',
      current: Math.min(100, Math.floor(save.matchesPlayed ?? 0)),
      target: 100,
      unit: 'runs',
      unlocked: (save.matchesPlayed ?? 0) >= 100,
      tier: 'emerald',
    },
    {
      id: 'apex_collector',
      title: 'APEX CURATOR',
      subtitle: 'Unlock 25 unique Avatars across all series',
      category: 'WEALTH',
      rarity: 'mythic',
      icon: 'crown',
      code: 'BDG-49',
      current: Math.min(25, (save.unlockedAvatars ?? []).length),
      target: 25,
      unit: 'skins',
      unlocked: (save.unlockedAvatars ?? []).length >= 25,
      tier: 'gold',
    },
    {
      id: 'omega_grandmaster',
      title: 'OMEGA GRANDMASTER',
      subtitle: 'Break 100,000 points or 100,000 m career distance',
      category: 'MASTERY',
      rarity: 'mythic',
      icon: 'trophy',
      code: 'BDG-50',
      current: Math.min(100_000, Math.max(Math.round(save.highScore), Math.floor(save.totalDistance ?? 0))),
      target: 100_000,
      unit: 'pts',
      unlocked: save.highScore >= 100_000 || (save.totalDistance ?? 0) >= 100_000,
      tier: 'emerald',
    },
    // --- EXTRA 40 ACHIEVEMENT BADGES (BDG-51 .. BDG-90) ---
    { id: 'sprint_spark', title: 'SPARK IGNITION', subtitle: 'Run 150 m in a single expressway sprint', category: 'SPRINT', rarity: 'bronze', icon: 'bolt', code: 'BDG-51', current: Math.min(150, save.bestDistance), target: 150, unit: 'm', unlocked: save.bestDistance >= 150, tier: 'cyan' },
    { id: 'first_hundred_pts', title: 'POINT BREAKER', subtitle: 'Score 500+ points in a single run', category: 'SPRINT', rarity: 'bronze', icon: 'trophy', code: 'BDG-52', current: Math.min(500, Math.round(save.highScore)), target: 500, unit: 'pts', unlocked: save.highScore >= 500, tier: 'gold' },
    { id: 'quick_evader', title: 'LANE SHIFTER', subtitle: 'Perform 5 Near Misses past traffic', category: 'COMBAT', rarity: 'bronze', icon: 'bolt', code: 'BDG-53', current: Math.min(5, Math.floor(save.totalNearMisses ?? 0)), target: 5, unit: 'evades', unlocked: (save.totalNearMisses ?? 0) >= 5, tier: 'cyan' },
    { id: 'air_hopper_pro', title: 'AIR HOPPER', subtitle: 'Jump over 5 obstacles across runs', category: 'SPRINT', rarity: 'bronze', icon: 'flame', code: 'BDG-54', current: Math.min(5, totalJumped), target: 5, unit: 'jumps', unlocked: totalJumped >= 5, tier: 'emerald' },
    { id: 'pocket_coins', title: 'COIN SCOUT', subtitle: 'Collect 50 lifetime highway coins', category: 'WEALTH', rarity: 'bronze', icon: 'coins', code: 'BDG-55', current: Math.min(50, Math.floor(save.totalCoinsCollected ?? 0)), target: 50, unit: 'c', unlocked: (save.totalCoinsCollected ?? 0) >= 50, tier: 'gold' },
    { id: 'rookie_runs_3', title: 'METRO REGULAR', subtitle: 'Finish 3 career expressway runs', category: 'MASTERY', rarity: 'bronze', icon: 'compass', code: 'BDG-56', current: Math.min(3, Math.floor(save.matchesPlayed ?? 0)), target: 3, unit: 'runs', unlocked: (save.matchesPlayed ?? 0) >= 3, tier: 'cyan' },
    { id: 'combo_igniter', title: 'COMBO IGNITER', subtitle: 'Reach a 2x stunt combo multiplier', category: 'COMBAT', rarity: 'bronze', icon: 'flame', code: 'BDG-57', current: Math.min(2, Math.floor(save.bestStuntCombo ?? 0)), target: 2, unit: 'x', unlocked: (save.bestStuntCombo ?? 0) >= 2, tier: 'gold' },
    { id: 'weather_scout', title: 'SKY WATCHER', subtitle: 'Survive 3 dynamic weather events', category: 'MASTERY', rarity: 'bronze', icon: 'shield', code: 'BDG-58', current: Math.min(3, Math.floor(save.totalEventsSurvived ?? 0)), target: 3, unit: 'events', unlocked: (save.totalEventsSurvived ?? 0) >= 3, tier: 'emerald' },
    { id: 'avatar_collector_3', title: 'STYLE PICKER', subtitle: 'Unlock 3 unique Runner Avatars', category: 'WEALTH', rarity: 'silver', icon: 'crown', code: 'BDG-59', current: Math.min(3, (save.unlockedAvatars ?? []).length), target: 3, unit: 'skins', unlocked: (save.unlockedAvatars ?? []).length >= 3, tier: 'cyan' },
    { id: 'frame_collector_3', title: 'BORDER CURATOR', subtitle: 'Unlock 3 unique Avatar Frames', category: 'WEALTH', rarity: 'silver', icon: 'shield', code: 'BDG-60', current: Math.min(3, (save.unlockedAvatarFrames ?? []).length), target: 3, unit: 'frames', unlocked: (save.unlockedAvatarFrames ?? []).length >= 3, tier: 'cyan' },
    { id: 'speed_95', title: 'EXPRESS CRUISER', subtitle: 'Hit 95 km/h top velocity on a run', category: 'SPRINT', rarity: 'silver', icon: 'speed', code: 'BDG-61', current: Math.min(95, topSpeed), target: 95, unit: 'km/h', unlocked: topSpeed >= 95, tier: 'cyan' },
    { id: 'speed_115', title: 'NITRO STREAM', subtitle: 'Hit 115 km/h top velocity on a run', category: 'SPRINT', rarity: 'silver', icon: 'speed', code: 'BDG-62', current: Math.min(115, topSpeed), target: 115, unit: 'km/h', unlocked: topSpeed >= 115, tier: 'emerald' },
    { id: 'dist_1200', title: 'CITY STRIDER', subtitle: 'Reach 1,200 m in one nonstop run', category: 'SPRINT', rarity: 'silver', icon: 'compass', code: 'BDG-63', current: Math.min(1200, save.bestDistance), target: 1200, unit: 'm', unlocked: save.bestDistance >= 1200, tier: 'emerald' },
    { id: 'runs_10', title: 'HIGHWAY REGULAR', subtitle: 'Complete 10 career expressway runs', category: 'MASTERY', rarity: 'silver', icon: 'compass', code: 'BDG-64', current: Math.min(10, Math.floor(save.matchesPlayed ?? 0)), target: 10, unit: 'runs', unlocked: (save.matchesPlayed ?? 0) >= 10, tier: 'cyan' },
    { id: 'wins_2', title: 'DOUBLE VICTORY', subtitle: 'Win 2 Head-to-Head 1v1 Duel Matches', category: 'COMBAT', rarity: 'silver', icon: 'trophy', code: 'BDG-65', current: Math.min(2, save.matchesWon), target: 2, unit: 'wins', unlocked: save.matchesWon >= 2, tier: 'gold' },
    { id: 'score_3000', title: 'SCORE BREAKER', subtitle: 'Post a 3,000+ single-run score', category: 'SPRINT', rarity: 'silver', icon: 'trophy', code: 'BDG-66', current: Math.min(3000, Math.round(save.highScore)), target: 3000, unit: 'pts', unlocked: save.highScore >= 3000, tier: 'gold' },
    { id: 'coins_500', title: 'CREDIT HOARDER', subtitle: 'Collect 500 lifetime highway coins', category: 'WEALTH', rarity: 'silver', icon: 'coins', code: 'BDG-67', current: Math.min(500, Math.floor(save.totalCoinsCollected ?? 0)), target: 500, unit: 'c', unlocked: (save.totalCoinsCollected ?? 0) >= 500, tier: 'gold' },
    { id: 'upgrades_6', title: 'GEAR TINKERER', subtitle: 'Reach 6+ combined upgrade levels', category: 'MASTERY', rarity: 'silver', icon: 'shield', code: 'BDG-68', current: Math.min(6, upgradeSum), target: 6, unit: 'lv', unlocked: upgradeSum >= 6, tier: 'cyan' },
    { id: 'events_10', title: 'TEMPEST RUNNER', subtitle: 'Survive 10 dynamic weather events', category: 'MASTERY', rarity: 'gold', icon: 'shield', code: 'BDG-69', current: Math.min(10, Math.floor(save.totalEventsSurvived ?? 0)), target: 10, unit: 'events', unlocked: (save.totalEventsSurvived ?? 0) >= 10, tier: 'emerald' },
    { id: 'near_miss_50', title: 'GHOST WEAVER', subtitle: 'Thread 50 Near Misses past traffic', category: 'COMBAT', rarity: 'gold', icon: 'bolt', code: 'BDG-70', current: Math.min(50, Math.floor(save.totalNearMisses ?? 0)), target: 50, unit: 'evades', unlocked: (save.totalNearMisses ?? 0) >= 50, tier: 'cyan' },
    { id: 'jumps_50', title: 'GRAVITY DANCER', subtitle: 'Jump over 50 obstacles career-wide', category: 'SPRINT', rarity: 'gold', icon: 'flame', code: 'BDG-71', current: Math.min(50, totalJumped), target: 50, unit: 'jumps', unlocked: totalJumped >= 50, tier: 'gold' },
    { id: 'combo_5', title: 'STUNT ACE', subtitle: 'Hit a 5x stunt combo multiplier', category: 'COMBAT', rarity: 'gold', icon: 'flame', code: 'BDG-72', current: Math.min(5, Math.floor(save.bestStuntCombo ?? 0)), target: 5, unit: 'x', unlocked: (save.bestStuntCombo ?? 0) >= 5, tier: 'gold' },
    { id: 'total_dist_25k', title: 'SECTOR NOMAD', subtitle: 'Accumulate 25,000 m total distance', category: 'SPRINT', rarity: 'gold', icon: 'compass', code: 'BDG-73', current: Math.min(25_000, Math.floor(save.totalDistance ?? 0)), target: 25_000, unit: 'm', unlocked: (save.totalDistance ?? 0) >= 25_000, tier: 'emerald' },
    { id: 'avatar_collector_8', title: 'VAULT STYLIST', subtitle: 'Unlock 8 unique Runner Avatars', category: 'WEALTH', rarity: 'gold', icon: 'crown', code: 'BDG-74', current: Math.min(8, (save.unlockedAvatars ?? []).length), target: 8, unit: 'skins', unlocked: (save.unlockedAvatars ?? []).length >= 8, tier: 'gold' },
    { id: 'frame_collector_10', title: 'FRAME SMITH', subtitle: 'Unlock 10 unique Avatar Frames', category: 'WEALTH', rarity: 'gold', icon: 'shield', code: 'BDG-75', current: Math.min(10, (save.unlockedAvatarFrames ?? []).length), target: 10, unit: 'frames', unlocked: (save.unlockedAvatarFrames ?? []).length >= 10, tier: 'cyan' },
    { id: 'runs_25', title: 'STREET VETERAN', subtitle: 'Complete 25 career expressway runs', category: 'MASTERY', rarity: 'gold', icon: 'compass', code: 'BDG-76', current: Math.min(25, Math.floor(save.matchesPlayed ?? 0)), target: 25, unit: 'runs', unlocked: (save.matchesPlayed ?? 0) >= 25, tier: 'emerald' },
    { id: 'wins_8', title: 'ARENA CONTENDER', subtitle: 'Win 8 Head-to-Head 1v1 Duel Matches', category: 'COMBAT', rarity: 'gold', icon: 'trophy', code: 'BDG-77', current: Math.min(8, save.matchesWon), target: 8, unit: 'wins', unlocked: save.matchesWon >= 8, tier: 'gold' },
    { id: 'score_18k', title: 'APEX SCORER', subtitle: 'Post an 18,000+ single-run score', category: 'SPRINT', rarity: 'gold', icon: 'trophy', code: 'BDG-78', current: Math.min(18_000, Math.round(save.highScore)), target: 18_000, unit: 'pts', unlocked: save.highScore >= 18_000, tier: 'gold' },
    { id: 'coins_6000', title: 'GOLDEN VAULT', subtitle: 'Collect 6,000 lifetime highway coins', category: 'WEALTH', rarity: 'gold', icon: 'coins', code: 'BDG-79', current: Math.min(6000, Math.floor(save.totalCoinsCollected ?? 0)), target: 6000, unit: 'c', unlocked: (save.totalCoinsCollected ?? 0) >= 6000, tier: 'gold' },
    { id: 'speed_145', title: 'SONIC BLITZ', subtitle: 'Hit 145 km/h peak board velocity', category: 'SPRINT', rarity: 'platinum', icon: 'speed', code: 'BDG-80', current: Math.min(145, topSpeed), target: 145, unit: 'km/h', unlocked: topSpeed >= 145, tier: 'cyan' },
    { id: 'dist_6000', title: 'MARATHON ACE', subtitle: 'Reach 6,000 m in a single run', category: 'SPRINT', rarity: 'platinum', icon: 'compass', code: 'BDG-81', current: Math.min(6000, save.bestDistance), target: 6000, unit: 'm', unlocked: save.bestDistance >= 6000, tier: 'emerald' },
    { id: 'near_miss_80', title: 'PHANTOM DRIFT', subtitle: 'Thread 80 Near Misses past vehicles', category: 'COMBAT', rarity: 'platinum', icon: 'bolt', code: 'BDG-82', current: Math.min(80, Math.floor(save.totalNearMisses ?? 0)), target: 80, unit: 'evades', unlocked: (save.totalNearMisses ?? 0) >= 80, tier: 'cyan' },
    { id: 'jumps_120', title: 'CLOUD JUMPER', subtitle: 'Jump over 120 obstacles career-wide', category: 'SPRINT', rarity: 'platinum', icon: 'flame', code: 'BDG-83', current: Math.min(120, totalJumped), target: 120, unit: 'jumps', unlocked: totalJumped >= 120, tier: 'gold' },
    { id: 'events_25', title: 'STORM COMMANDER', subtitle: 'Survive 25 dynamic weather events', category: 'MASTERY', rarity: 'platinum', icon: 'shield', code: 'BDG-84', current: Math.min(25, Math.floor(save.totalEventsSurvived ?? 0)), target: 25, unit: 'events', unlocked: (save.totalEventsSurvived ?? 0) >= 25, tier: 'emerald' },
    { id: 'wins_18', title: 'DUEL MASTER', subtitle: 'Win 18 Head-to-Head 1v1 Duel Matches', category: 'COMBAT', rarity: 'platinum', icon: 'crown', code: 'BDG-85', current: Math.min(18, save.matchesWon), target: 18, unit: 'wins', unlocked: save.matchesWon >= 18, tier: 'gold' },
    { id: 'frame_collector_20', title: 'FRAME ARCHITECT', subtitle: 'Unlock 20 unique Avatar Frames', category: 'WEALTH', rarity: 'platinum', icon: 'shield', code: 'BDG-86', current: Math.min(20, (save.unlockedAvatarFrames ?? []).length), target: 20, unit: 'frames', unlocked: (save.unlockedAvatarFrames ?? []).length >= 20, tier: 'emerald' },
    { id: 'avatar_collector_40', title: 'ICON COLLECTOR', subtitle: 'Unlock 40 unique Runner Avatars', category: 'WEALTH', rarity: 'mythic', icon: 'crown', code: 'BDG-87', current: Math.min(40, (save.unlockedAvatars ?? []).length), target: 40, unit: 'skins', unlocked: (save.unlockedAvatars ?? []).length >= 40, tier: 'gold' },
    { id: 'frame_collector_40', title: 'CROWN ARCHIVIST', subtitle: 'Unlock 40 unique Avatar Frames', category: 'WEALTH', rarity: 'mythic', icon: 'crown', code: 'BDG-88', current: Math.min(40, (save.unlockedAvatarFrames ?? []).length), target: 40, unit: 'frames', unlocked: (save.unlockedAvatarFrames ?? []).length >= 40, tier: 'emerald' },
    { id: 'grand_horizon', title: 'GRAND HORIZON', subtitle: 'Accumulate 250,000 m total career distance', category: 'MASTERY', rarity: 'mythic', icon: 'compass', code: 'BDG-89', current: Math.min(250_000, Math.floor(save.totalDistance ?? 0)), target: 250_000, unit: 'm', unlocked: (save.totalDistance ?? 0) >= 250_000, tier: 'emerald' },
    { id: 'eternal_monarch', title: 'ETERNAL MONARCH', subtitle: 'Break 500,000 m distance or collect 60 Avatars', category: 'MASTERY', rarity: 'mythic', icon: 'trophy', code: 'BDG-90', current: Math.min(60, Math.max((save.unlockedAvatars ?? []).length, Math.floor((save.totalDistance ?? 0) / 8500))), target: 60, unit: 'tier', unlocked: (save.totalDistance ?? 0) >= 500_000 || (save.unlockedAvatars ?? []).length >= 60, tier: 'gold' },
    // --- EXTRA 10 PRO ACHIEVEMENT BADGES (BDG-91 .. BDG-100) ---
    { id: 'slipstream_pilot', title: 'SLIPSTREAM PILOT', subtitle: 'Hit 128 km/h velocity during highway sprint', category: 'SPRINT', rarity: 'silver', icon: 'speed', code: 'BDG-91', current: Math.min(128, topSpeed), target: 128, unit: 'km/h', unlocked: topSpeed >= 128, tier: 'cyan' },
    { id: 'drift_reflex', title: 'DRIFT REFLEX', subtitle: 'Thread 15 Near Misses past traffic', category: 'COMBAT', rarity: 'silver', icon: 'bolt', code: 'BDG-92', current: Math.min(15, Math.floor(save.totalNearMisses ?? 0)), target: 15, unit: 'evades', unlocked: (save.totalNearMisses ?? 0) >= 15, tier: 'emerald' },
    { id: 'event_challenger_5', title: 'EVENT CHALLENGER', subtitle: 'Survive 5 dynamic highway Zone Events', category: 'MASTERY', rarity: 'silver', icon: 'shield', code: 'BDG-93', current: Math.min(5, Math.floor(save.totalEventsSurvived ?? 0)), target: 5, unit: 'events', unlocked: (save.totalEventsSurvived ?? 0) >= 5, tier: 'cyan' },
    { id: 'hover_tuner', title: 'HOVER TUNER', subtitle: 'Upgrade Hoverboard Speed to Level 2+', category: 'MASTERY', rarity: 'gold', icon: 'flame', code: 'BDG-94', current: Math.min(2, save.boardSpeedLevel ?? 1), target: 2, unit: 'lv', unlocked: (save.boardSpeedLevel ?? 1) >= 2, tier: 'gold' },
    { id: 'combo_surge_8', title: 'COMBO SURGE', subtitle: 'Reach an 8x stunt combo multiplier', category: 'COMBAT', rarity: 'gold', icon: 'flame', code: 'BDG-95', current: Math.min(8, Math.floor(save.bestStuntCombo ?? 0)), target: 8, unit: 'x', unlocked: (save.bestStuntCombo ?? 0) >= 8, tier: 'emerald' },
    { id: 'jump_master_80', title: 'SKYLINE VAULTER', subtitle: 'Jump over 80 obstacles career-wide', category: 'SPRINT', rarity: 'gold', icon: 'flame', code: 'BDG-96', current: Math.min(80, totalJumped), target: 80, unit: 'jumps', unlocked: totalJumped >= 80, tier: 'cyan' },
    { id: 'coin_baron_12k', title: 'COIN BARON', subtitle: 'Collect 12,000 lifetime highway coins', category: 'WEALTH', rarity: 'platinum', icon: 'coins', code: 'BDG-97', current: Math.min(12_000, Math.floor(save.totalCoinsCollected ?? 0)), target: 12_000, unit: 'c', unlocked: (save.totalCoinsCollected ?? 0) >= 12_000, tier: 'gold' },
    { id: 'runs_50', title: 'HALF-CENTURY RUNNER', subtitle: 'Complete 50 career expressway runs', category: 'MASTERY', rarity: 'platinum', icon: 'compass', code: 'BDG-98', current: Math.min(50, Math.floor(save.matchesPlayed ?? 0)), target: 50, unit: 'runs', unlocked: (save.matchesPlayed ?? 0) >= 50, tier: 'emerald' },
    { id: 'event_legend_30', title: 'STORM SOVEREIGN', subtitle: 'Survive 30 dynamic highway Zone Events', category: 'MASTERY', rarity: 'platinum', icon: 'shield', code: 'BDG-99', current: Math.min(30, Math.floor(save.totalEventsSurvived ?? 0)), target: 30, unit: 'events', unlocked: (save.totalEventsSurvived ?? 0) >= 30, tier: 'gold' },
    { id: 'centurion_apex', title: 'CENTURION APEX', subtitle: 'Hit 150 km/h speed & 20+ career duel wins', category: 'MASTERY', rarity: 'mythic', icon: 'crown', code: 'BDG-100', current: Math.min(20, save.matchesWon), target: 20, unit: 'wins', unlocked: topSpeed >= 150 && save.matchesWon >= 20, tier: 'emerald' },
  ];

  return rawAchievements.map((item) => ({
    ...item,
    claimed: claimedSet.has(item.id),
    rewardCoins: computeLevelScaledReward(ACHIEVEMENT_REWARD_BY_RARITY[item.rarity], level),
  }));
}

export function computeDailyMissions(
  save: PersistentSaveData,
  todayKey = getTodayDateKey(),
): DailyMission[] {
  const isToday = save.todayDateKey === todayKey;
  const todayDist = isToday ? Math.max(0, Math.round(save.todayDistance || 0)) : 0;
  const todayCoins = isToday ? Math.max(0, Math.floor(save.todayCoinsCollected ?? 0)) : 0;
  const todayJumps = isToday ? Math.max(0, Math.floor(save.todayObstaclesJumped ?? 0)) : 0;
  const claimedSet = new Set(isToday ? (save.claimedDailyMissionIds ?? []) : []);

  const runnerLevel = computeRunnerLevel(save.totalDistance);
  const defs: Array<{
    id: string;
    title: string;
    subtitle: string;
    metric: 'distance' | 'coins' | 'jumps';
    value: number;
    target: number;
    unit: string;
    rewardCoins: number;
  }> = [
    {
      id: 'daily_distance_1500',
      title: 'Expressway Runner',
      subtitle: 'Run 1,500 m across highway runs today',
      metric: 'distance',
      value: todayDist,
      target: 1500,
      unit: 'm',
      rewardCoins: 35,
    },
    {
      id: 'daily_coins_100',
      title: 'Credit Sweep',
      subtitle: 'Collect 100 coins on the tracks today',
      metric: 'coins',
      value: todayCoins,
      target: 100,
      unit: 'c',
      rewardCoins: 45,
    },
    {
      id: 'daily_jumps_12',
      title: 'Obstacle Vaulter',
      subtitle: 'Jump or vault over 12 obstacles today',
      metric: 'jumps',
      value: todayJumps,
      target: 12,
      unit: 'jumps',
      rewardCoins: 40,
    },
    {
      id: 'daily_distance_4000',
      title: 'Overdrive Marathon',
      subtitle: 'Cover 4,000 m total distance today',
      metric: 'distance',
      value: todayDist,
      target: 4000,
      unit: 'm',
      rewardCoins: 75,
    },
  ];

  return defs.map((def) => ({
    id: def.id,
    title: def.title,
    subtitle: def.subtitle,
    metric: def.metric,
    current: Math.min(def.target, def.value),
    target: def.target,
    unit: def.unit,
    rewardCoins: computeLevelScaledReward(def.rewardCoins, runnerLevel),
    completed: def.value >= def.target,
    claimed: claimedSet.has(def.id),
  }));
}

export function claimDailyMissionReward(
  save: PersistentSaveData,
  missionId: string,
  todayKey = getTodayDateKey(),
): {
  save: PersistentSaveData;
  claimed: boolean;
  rewardCoins: number;
  mission: DailyMission | null;
} {
  const missions = computeDailyMissions(save, todayKey);
  const target = missions.find((m) => m.id === missionId) ?? null;
  if (!target || !target.completed || target.claimed) {
    return { save, claimed: false, rewardCoins: 0, mission: target };
  }
  const baseClaimed =
    save.todayDateKey === todayKey ? [...(save.claimedDailyMissionIds ?? [])] : [];
  if (!baseClaimed.includes(missionId)) {
    baseClaimed.push(missionId);
  }
  return {
    save: {
      ...save,
      todayDateKey: todayKey,
      coins: save.coins + target.rewardCoins,
      claimedDailyMissionIds: baseClaimed,
    },
    claimed: true,
    rewardCoins: target.rewardCoins,
    mission: { ...target, claimed: true },
  };
}

export function claimAchievementReward(
  save: PersistentSaveData,
  achievementId: string,
): {
  save: PersistentSaveData;
  claimed: boolean;
  rewardCoins: number;
  achievement: RunnerAchievement | null;
} {
  const achievements = computeRunnerAchievements(save);
  const target = achievements.find((a) => a.id === achievementId) ?? null;
  if (!target || !target.unlocked || target.claimed) {
    return { save, claimed: false, rewardCoins: 0, achievement: target };
  }
  const nextClaimed = [...(save.claimedAchievementIds ?? [])];
  if (!nextClaimed.includes(achievementId)) {
    nextClaimed.push(achievementId);
  }
  return {
    save: {
      ...save,
      coins: save.coins + target.rewardCoins,
      claimedAchievementIds: nextClaimed,
    },
    claimed: true,
    rewardCoins: target.rewardCoins,
    achievement: { ...target, claimed: true },
  };
}

export function countClaimableShopRewards(
  save: PersistentSaveData,
  todayKey = getTodayDateKey(),
): number {
  const dailyReady = computeDailyMissions(save, todayKey).filter(
    (m) => m.completed && !m.claimed,
  ).length;
  const achReady = computeRunnerAchievements(save).filter(
    (a) => a.unlocked && !a.claimed,
  ).length;
  return dailyReady + achReady;
}

export interface ProfileBadgeMetrics {
  level: number;
  bestDistance?: number;
  totalDistance?: number;
  matchesWon?: number;
  highScore?: number;
  topSpeedKmh?: number;
  coins?: number;
}

/**
 * Selects up to 3 hardest achievement badges earned by any runner based on their level & distance
 * for display alongside their Avatar + Frame on Leaderboard, Chat, Matchmaking, and Profile cards.
 */
export function computeTopHardBadgesForProfile(
  metrics: ProfileBadgeMetrics,
  limit = 3,
): RunnerAchievement[] {
  const safeLevel = Math.max(1, Math.min(100, Math.floor(metrics.level || 1)));
  const bestDist = Math.max(0, Math.round(metrics.bestDistance ?? 0));
  const totalDist = Math.max(
    bestDist,
    Math.round(metrics.totalDistance ?? Math.max(0, (safeLevel - 1) * 10_000_000)),
  );
  const wins = Math.max(0, Math.floor(metrics.matchesWon ?? (safeLevel >= 4 ? 5 : 0)));
  const score = Math.max(0, Math.round(metrics.highScore ?? bestDist * 3.8));
  const topSpeed = Math.max(0, Math.round(metrics.topSpeedKmh ?? (bestDist >= 1000 ? 148 : bestDist >= 400 ? 115 : 85)));

  const syntheticSave: PersistentSaveData = {
    ...createDefaultSaveData(),
    totalDistance: totalDist,
    bestDistance: bestDist,
    matchesWon: wins,
    highScore: score,
    bestTopSpeedKmh: topSpeed,
    coins: Math.max(0, Math.floor(metrics.coins ?? (safeLevel >= 3 ? 1600 : 120))),
  };

  const all = computeRunnerAchievements(syntheticSave);
  const unlocked = all
    .filter((a) => a.unlocked)
    .sort((a, b) => {
      const rarityDiff = RARITY_WEIGHT[b.rarity] - RARITY_WEIGHT[a.rarity];
      if (rarityDiff !== 0) return rarityDiff;
      return b.target - a.target;
    });

  if (unlocked.length >= limit) {
    return unlocked.slice(0, limit);
  }

  // Fill remaining slots with highest-tier milestone badges closest to unlocking so 3 badges always render
  const remaining = all
    .filter((a) => !a.unlocked)
    .sort((a, b) => {
      const rarityDiff = RARITY_WEIGHT[b.rarity] - RARITY_WEIGHT[a.rarity];
      if (rarityDiff !== 0) return rarityDiff;
      return b.current / Math.max(1, b.target) - a.current / Math.max(1, a.target);
    });

  return [...unlocked, ...remaining].slice(0, limit);
}

/**
 * Selects top unlocked badges (sorted by highest rarity first) for Profile showcase;
 * fills remaining slots with closest-to-unlock badges so the shelf always feels alive.
 */
export function getFeaturedAchievements(
  achievements: readonly RunnerAchievement[],
  limit = 3,
): RunnerAchievement[] {
  const unlocked = achievements
    .filter((a) => a.unlocked)
    .sort((a, b) => RARITY_WEIGHT[b.rarity] - RARITY_WEIGHT[a.rarity]);
  if (unlocked.length >= limit) {
    return unlocked.slice(0, limit);
  }
  const locked = achievements
    .filter((a) => !a.unlocked)
    .sort((a, b) => b.current / Math.max(1, b.target) - a.current / Math.max(1, a.target));
  return [...unlocked, ...locked].slice(0, limit);
}

export interface RunAchievementMetrics {
  nearMisses?: number;
  eventsSurvived?: number;
  bestStuntCombo?: number;
  obstaclesJumped?: number;
}

export function recordRunOutcome(
  save: PersistentSaveData,
  score: number,
  distance: number,
  coinsEarned: number,
  todayKey = getTodayDateKey(),
  topSpeedKmh = 0,
  runMetrics?: RunAchievementMetrics,
): { save: PersistentSaveData; isNewHighScore: boolean } {
  const cleanScore = Math.max(0, Math.round(score));
  const cleanDist = Math.max(0, Math.round(distance));
  const cleanCoins = Math.max(0, Math.floor(coinsEarned));
  const cleanTopSpeed = Math.max(0, Math.round(topSpeedKmh));
  const cleanNearMisses = Math.max(0, Math.floor(runMetrics?.nearMisses ?? 0));
  const cleanEventsSurvived = Math.max(0, Math.floor(runMetrics?.eventsSurvived ?? 0));
  const cleanBestCombo = Math.max(0, Math.floor(runMetrics?.bestStuntCombo ?? 0));
  const cleanObstaclesJumped = Math.max(0, Math.floor(runMetrics?.obstaclesJumped ?? 0));
  const isNewHighScore = cleanScore > save.highScore && cleanScore > 0;
  const isSameDay = save.todayDateKey === todayKey;
  const baseTodayDist = isSameDay ? save.todayDistance : 0;
  const baseTodayCoins = isSameDay ? Math.max(0, Math.floor(save.todayCoinsCollected ?? 0)) : 0;
  const baseTodayJumps = isSameDay ? Math.max(0, Math.floor(save.todayObstaclesJumped ?? 0)) : 0;
  const baseClaimedDaily = isSameDay ? (save.claimedDailyMissionIds ?? []) : [];
  const nextBestDistance = Math.max(save.bestDistance, cleanDist);
  const nextTotalDistance = Math.max(0, Math.floor(save.totalDistance || 0)) + cleanDist;
  const effectiveDiff = resolveEffectiveDifficulty({
    totalDistance: nextTotalDistance,
    difficultyMode: save.difficultyMode ?? 'auto',
  });
  return {
    save: {
      ...save,
      todayDateKey: todayKey,
      todayDistance: baseTodayDist + cleanDist,
      todayCoinsCollected: baseTodayCoins + cleanCoins,
      todayObstaclesJumped: baseTodayJumps + cleanObstaclesJumped,
      claimedDailyMissionIds: baseClaimedDaily,
      coins: save.coins + cleanCoins,
      highScore: Math.max(save.highScore, cleanScore),
      bestDistance: nextBestDistance,
      bestTopSpeedKmh: Math.max(save.bestTopSpeedKmh || 0, cleanTopSpeed),
      totalDistance: nextTotalDistance,
      difficulty: effectiveDiff.id,
      difficultyMode: save.difficultyMode ?? 'auto',
      weatherMode: 'auto',
      timeOfDay: 'auto',
      totalNearMisses: Math.max(0, Math.floor(save.totalNearMisses ?? 0)) + cleanNearMisses,
      totalEventsSurvived: Math.max(0, Math.floor(save.totalEventsSurvived ?? 0)) + cleanEventsSurvived,
      bestStuntCombo: Math.max(Math.floor(save.bestStuntCombo ?? 0), cleanBestCombo),
      totalCoinsCollected: Math.max(0, Math.floor(save.totalCoinsCollected ?? 0)) + cleanCoins,
      totalObstaclesJumped:
        Math.max(0, Math.floor(save.totalObstaclesJumped ?? 0)) + cleanObstaclesJumped,
    },
    isNewHighScore,
  };
}

function mergeStringUnion(
  localArr: readonly string[] | undefined,
  cloudArr: unknown,
  fallback: string[],
  allowed?: ReadonlySet<string>,
): string[] {
  const out: string[] = [];
  const pushValid = (item: unknown) => {
    if (typeof item !== 'string' || !item) return;
    if (allowed && !allowed.has(item)) return;
    if (!out.includes(item)) out.push(item);
  };
  for (const x of fallback) pushValid(x);
  if (Array.isArray(localArr)) {
    for (const x of localArr) pushValid(x);
  }
  if (Array.isArray(cloudArr)) {
    for (const x of cloudArr) pushValid(x);
  }
  return out;
}

const VALID_TRAIL_IDS = new Set<string>(HOVERBOARD_TRAILS.map((t) => t.id));
const VALID_HANDS_IDS = new Set<string>(HANDS_SKINS.map((s) => s.id));
const VALID_LEGS_IDS = new Set<string>(LEGS_SKINS.map((s) => s.id));
const VALID_BOARD_IDS = new Set<string>(BOARD_SKINS.map((s) => s.id));
const VALID_AVATAR_IDS = new Set<string>(AVATAR_ITEMS.map((a) => a.id));
const VALID_FRAME_IDS = new Set<string>(AVATAR_FRAMES.map((f) => f.id));

export function mergeCloudAndLocalSave(
  local: PersistentSaveData,
  cloud: Partial<PersistentSaveData> | null | undefined,
  todayKey = getTodayDateKey(),
): PersistentSaveData {
  if (!cloud || typeof cloud !== 'object') return local;

  const nonNegInt = (v: unknown, fallback = 0): number =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : fallback;

  const bestDistance = Math.max(nonNegInt(local.bestDistance), nonNegInt(cloud.bestDistance));
  const totalDistance = Math.max(
    bestDistance,
    nonNegInt(local.totalDistance),
    nonNegInt(cloud.totalDistance),
  );
  const highScore = Math.max(nonNegInt(local.highScore), nonNegInt(cloud.highScore));
  const bestTopSpeedKmh = Math.max(
    nonNegInt(local.bestTopSpeedKmh),
    Math.min(400, nonNegInt(cloud.bestTopSpeedKmh)),
  );
  const matchesPlayed = Math.max(nonNegInt(local.matchesPlayed), nonNegInt(cloud.matchesPlayed));
  const matchesWon = Math.min(
    matchesPlayed,
    Math.max(nonNegInt(local.matchesWon), nonNegInt(cloud.matchesWon)),
  );

  const unlockedTrails = mergeStringUnion(
    local.unlockedTrails,
    cloud.unlockedTrails,
    ['cyan_pulse'],
    VALID_TRAIL_IDS,
  ) as HoverboardTrailId[];
  const unlockedHandsSkins = mergeStringUnion(
    local.unlockedHandsSkins,
    cloud.unlockedHandsSkins,
    [DEFAULT_HANDS_SKIN_ID],
    VALID_HANDS_IDS,
  );
  const unlockedLegsSkins = mergeStringUnion(
    local.unlockedLegsSkins,
    cloud.unlockedLegsSkins,
    [DEFAULT_LEGS_SKIN_ID],
    VALID_LEGS_IDS,
  );
  const unlockedBoardSkins = mergeStringUnion(
    local.unlockedBoardSkins,
    cloud.unlockedBoardSkins,
    [DEFAULT_BOARD_SKIN_ID],
    VALID_BOARD_IDS,
  );
  const unlockedAvatars = mergeStringUnion(
    local.unlockedAvatars,
    cloud.unlockedAvatars,
    [DEFAULT_AVATAR_ID],
    VALID_AVATAR_IDS,
  );
  const unlockedAvatarFrames = mergeStringUnion(
    local.unlockedAvatarFrames,
    cloud.unlockedAvatarFrames,
    [DEFAULT_AVATAR_FRAME_ID],
    VALID_FRAME_IDS,
  );

  const localSameDay = local.todayDateKey === todayKey;
  const cloudSameDay = cloud.todayDateKey === todayKey;
  const todayDistance = Math.max(
    localSameDay ? nonNegInt(local.todayDistance) : 0,
    cloudSameDay ? nonNegInt(cloud.todayDistance) : 0,
  );
  const todayCoinsCollected = Math.max(
    localSameDay ? nonNegInt(local.todayCoinsCollected) : 0,
    cloudSameDay ? nonNegInt(cloud.todayCoinsCollected) : 0,
  );
  const todayObstaclesJumped = Math.max(
    localSameDay ? nonNegInt(local.todayObstaclesJumped) : 0,
    cloudSameDay ? nonNegInt(cloud.todayObstaclesJumped) : 0,
  );
  const claimedDailyMissionIds = mergeStringUnion(
    localSameDay ? (local.claimedDailyMissionIds ?? []) : [],
    cloudSameDay ? cloud.claimedDailyMissionIds : [],
    [],
  );
  const claimedAchievementIds = mergeStringUnion(
    local.claimedAchievementIds ?? [],
    cloud.claimedAchievementIds,
    [],
  );
  const claimedLevelRewards = Array.from(
    new Set([
      ...(Array.isArray(local.claimedLevelRewards) ? local.claimedLevelRewards : []),
      ...(Array.isArray(cloud.claimedLevelRewards) ? cloud.claimedLevelRewards : []),
    ]),
  )
    .map((lv) => Math.floor(Number(lv)))
    .filter((lv) => Number.isFinite(lv) && lv >= 2)
    .sort((a, b) => a - b);

  const matchMap = new Map<string, MatchHistoryItem>();
  const addMatch = (m: unknown) => {
    if (!m || typeof m !== 'object') return;
    const item = m as Partial<MatchHistoryItem>;
    if (
      typeof item.id !== 'string' ||
      (item.result !== 'WIN' && item.result !== 'DEFEAT' && item.result !== 'SOLO') ||
      typeof item.distance !== 'number'
    ) {
      return;
    }
    matchMap.set(item.id, {
      id: item.id,
      result: item.result,
      score: nonNegInt(item.score),
      distance: nonNegInt(item.distance),
      topSpeedKmh: nonNegInt(item.topSpeedKmh),
      coinsEarned: nonNegInt(item.coinsEarned),
      opponentName: sanitizePlayerName(item.opponentName),
      timestamp: typeof item.timestamp === 'number' && Number.isFinite(item.timestamp) ? item.timestamp : 0,
    });
  };
  if (Array.isArray(cloud.recentMatches)) {
    for (const m of cloud.recentMatches) addMatch(m);
  }
  for (const m of local.recentMatches) addMatch(m);
  const recentMatches = Array.from(matchMap.values())
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 12);

  const cloudHasName =
    typeof cloud.playerName === 'string' && sanitizePlayerName(cloud.playerName) !== 'PLAYER';
  const localIsDefaultName = sanitizePlayerName(local.playerName) === 'PLAYER';
  const playerName =
    localIsDefaultName && cloudHasName ? sanitizePlayerName(cloud.playerName) : local.playerName;

  const difficultyMode: DifficultyMode =
    local.difficultyMode && local.difficultyMode !== 'auto'
      ? local.difficultyMode
      : cloud.difficultyMode &&
          (cloud.difficultyMode === 'chill' ||
            cloud.difficultyMode === 'classic' ||
            cloud.difficultyMode === 'turbo' ||
            cloud.difficultyMode === 'extreme' ||
            cloud.difficultyMode === 'apex')
        ? cloud.difficultyMode
        : 'auto';

  const resolvedDiff = resolveEffectiveDifficulty({ totalDistance, difficultyMode });

  const localHasNonDefaultAvatar = local.equippedAvatarId !== DEFAULT_AVATAR_ID;
  const equippedAvatarId =
    !localHasNonDefaultAvatar &&
    typeof cloud.equippedAvatarId === 'string' &&
    unlockedAvatars.includes(cloud.equippedAvatarId)
      ? cloud.equippedAvatarId
      : unlockedAvatars.includes(local.equippedAvatarId)
        ? local.equippedAvatarId
        : DEFAULT_AVATAR_ID;

  const localHasNonDefaultFrame = local.equippedAvatarFrameId !== DEFAULT_AVATAR_FRAME_ID;
  const equippedAvatarFrameId =
    !localHasNonDefaultFrame &&
    typeof cloud.equippedAvatarFrameId === 'string' &&
    unlockedAvatarFrames.includes(cloud.equippedAvatarFrameId)
      ? cloud.equippedAvatarFrameId
      : unlockedAvatarFrames.includes(local.equippedAvatarFrameId)
        ? local.equippedAvatarFrameId
        : DEFAULT_AVATAR_FRAME_ID;

  const equippedTrail = (
    local.equippedTrail !== 'cyan_pulse' && unlockedTrails.includes(local.equippedTrail)
      ? local.equippedTrail
      : typeof cloud.equippedTrail === 'string' && unlockedTrails.includes(cloud.equippedTrail as HoverboardTrailId)
        ? (cloud.equippedTrail as HoverboardTrailId)
        : local.equippedTrail
  );

  return {
    ...local,
    playerName,
    todayDateKey: todayKey,
    todayDistance,
    todayCoinsCollected,
    todayObstaclesJumped,
    claimedDailyMissionIds,
    claimedAchievementIds,
    claimedLevelRewards,
    coins: Math.max(nonNegInt(local.coins), nonNegInt(cloud.coins)),
    highScore,
    bestDistance,
    bestTopSpeedKmh,
    totalDistance,
    matchesPlayed,
    matchesWon,
    recentMatches,
    magnetLevel: Math.max(clampLevel(local.magnetLevel, 1), clampLevel(cloud.magnetLevel, 1)),
    multiplierLevel: Math.max(
      clampLevel(local.multiplierLevel, 1),
      clampLevel(cloud.multiplierLevel, 1),
    ),
    hoverboardLevel: Math.max(
      clampLevel(local.hoverboardLevel, 1),
      clampLevel(cloud.hoverboardLevel, 1),
    ),
    boardSpeedLevel: Math.max(
      clampLevel(local.boardSpeedLevel, 1),
      clampLevel(cloud.boardSpeedLevel, 1),
    ),
    unlockedTrails,
    equippedTrail,
    unlockedHandsSkins,
    equippedHandsSkin: unlockedHandsSkins.includes(local.equippedHandsSkin)
      ? local.equippedHandsSkin
      : DEFAULT_HANDS_SKIN_ID,
    unlockedLegsSkins,
    equippedLegsSkin: unlockedLegsSkins.includes(local.equippedLegsSkin)
      ? local.equippedLegsSkin
      : DEFAULT_LEGS_SKIN_ID,
    unlockedBoardSkins,
    equippedBoardSkin: unlockedBoardSkins.includes(local.equippedBoardSkin)
      ? local.equippedBoardSkin
      : DEFAULT_BOARD_SKIN_ID,
    unlockedAvatars,
    equippedAvatarId,
    unlockedAvatarFrames,
    equippedAvatarFrameId,
    difficulty: resolvedDiff.id,
    difficultyMode,
    hasEnteredLobby: Boolean(local.hasEnteredLobby) || Boolean(cloud.hasEnteredLobby),
    dailyRewardStreak: Math.max(
      nonNegInt(local.dailyRewardStreak),
      Math.min(365, nonNegInt(cloud.dailyRewardStreak)),
    ),
    welcomeCoinClaimed: Boolean(local.welcomeCoinClaimed) || Boolean(cloud.welcomeCoinClaimed),
    welcomeBundleClaimed: Boolean(local.welcomeBundleClaimed) || Boolean(cloud.welcomeBundleClaimed),
    welcomeRewardDismissed:
      Boolean(local.welcomeRewardDismissed) || Boolean(cloud.welcomeRewardDismissed),
    totalNearMisses: Math.max(
      nonNegInt(local.totalNearMisses),
      nonNegInt(cloud.totalNearMisses),
    ),
    totalEventsSurvived: Math.max(
      nonNegInt(local.totalEventsSurvived),
      nonNegInt(cloud.totalEventsSurvived),
    ),
    bestStuntCombo: Math.max(
      nonNegInt(local.bestStuntCombo),
      nonNegInt(cloud.bestStuntCombo),
    ),
    totalCoinsCollected: Math.max(
      nonNegInt(local.totalCoinsCollected),
      nonNegInt(cloud.totalCoinsCollected),
    ),
    totalObstaclesJumped: Math.max(
      nonNegInt(local.totalObstaclesJumped),
      nonNegInt(cloud.totalObstaclesJumped),
    ),
  };
}

/**
 * Idempotently unlocks every unclaimed Career Level reward in 2..targetLevel:
 * - Exclusive Level-Up Avatars (never sold in Shop)
 * - Exclusive Level-Up Avatar Frames (never sold in Shop)
 * - Escalating Coin Vault Bonuses
 */
export function claimPendingLevelRewards(
  save: PersistentSaveData,
  targetLevel: number,
): { save: PersistentSaveData; rewards: LevelUpRewardItem[] } {
  const safeTarget = Math.max(1, Math.floor(targetLevel));
  if (safeTarget < 2) {
    return { save, rewards: [] };
  }
  const claimedSet = new Set<number>(
    Array.isArray(save.claimedLevelRewards) ? save.claimedLevelRewards : [],
  );
  const rewards: LevelUpRewardItem[] = [];
  let nextCoins = save.coins;
  let nextAvatars = save.unlockedAvatars;
  let nextFrames = save.unlockedAvatarFrames;

  for (let lv = 2; lv <= safeTarget; lv++) {
    if (claimedSet.has(lv)) continue;
    const reward = resolveRewardForLevel(lv);
    claimedSet.add(lv);
    rewards.push(reward);
    if (reward.kind === 'avatar' && reward.avatar) {
      if (!nextAvatars.includes(reward.avatar.id)) {
        nextAvatars = [...nextAvatars, reward.avatar.id];
      }
    } else if (reward.kind === 'frame' && reward.frame) {
      if (!nextFrames.includes(reward.frame.id)) {
        nextFrames = [...nextFrames, reward.frame.id];
      }
    } else if (reward.kind === 'coins' && reward.coinAmount) {
      nextCoins += reward.coinAmount;
    }
  }

  if (rewards.length === 0) {
    return { save, rewards: [] };
  }

  return {
    save: {
      ...save,
      coins: nextCoins,
      unlockedAvatars: nextAvatars,
      unlockedAvatarFrames: nextFrames,
      claimedLevelRewards: Array.from(claimedSet).sort((a, b) => a - b),
    },
    rewards,
  };
}


