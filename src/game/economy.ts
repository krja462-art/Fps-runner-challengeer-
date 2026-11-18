import type {
  AvatarSource,
  AvatarStyle,
  DifficultyConfig,
  DifficultyId,
  HandStyle,
  HoverboardTrailConfig,
  HoverboardTrailId,
  PersistentSaveData,
  TimeOfDayMode,
  WeatherMode,
} from './types';

export const MAX_PLAYER_NAME_LENGTH = 16;

export function sanitizePlayerName(raw: unknown): string {
  if (typeof raw !== 'string') return 'PLAYER';
  const cleaned = raw.replace(/\s+/g, ' ').trim().slice(0, MAX_PLAYER_NAME_LENGTH);
  return cleaned.length > 0 ? cleaned : 'PLAYER';
}

export function getTodayDateKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function sanitizePhotoUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 512) return '';
  try {
    const parsed = new URL(trimmed);
    const httpsProto = 'https:';
    return parsed.protocol === httpsProto ? trimmed : '';
  } catch {
    return '';
  }
}

export const STORAGE_KEY = 'neon_rail_fps_save_v1';
export const MAX_UPGRADE_LEVEL = 5;
export const AD_REWARD_COINS = 100;

export const DIFFICULTY_CONFIGS: DifficultyConfig[] = [
  {
    id: 'chill',
    label: 'Chill',
    tagline: '72 km/h · Smooth cruise',
    baseSpeed: 20,
    maxSpeed: 46,
    accelPerSec: 0.25,
    trafficSpeedScale: 0.82,
    twoLaneBaseChance: 0.26,
    gapMin: 31,
    scoreMultiplier: 1.0,
    cssAccent: '#34d399',
  },
  {
    id: 'classic',
    label: 'Classic',
    tagline: '86 km/h · Standard',
    baseSpeed: 24,
    maxSpeed: 58,
    accelPerSec: 0.36,
    trafficSpeedScale: 1.0,
    twoLaneBaseChance: 0.42,
    gapMin: 27,
    scoreMultiplier: 1.0,
    cssAccent: '#38bdf8',
  },
  {
    id: 'turbo',
    label: 'Turbo',
    tagline: '104 km/h · 1.35x Score',
    baseSpeed: 29,
    maxSpeed: 68,
    accelPerSec: 0.48,
    trafficSpeedScale: 1.22,
    twoLaneBaseChance: 0.54,
    gapMin: 25,
    scoreMultiplier: 1.35,
    cssAccent: '#f59e0b',
  },
  {
    id: 'extreme',
    label: 'Extreme',
    tagline: '122 km/h · 1.75x Score',
    baseSpeed: 34,
    maxSpeed: 78,
    accelPerSec: 0.62,
    trafficSpeedScale: 1.4,
    twoLaneBaseChance: 0.64,
    gapMin: 23,
    scoreMultiplier: 1.75,
    cssAccent: '#f43f5e',
  },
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
    matchesPlayed: 0,
    matchesWon: 0,
    magnetLevel: 1,
    multiplierLevel: 1,
    hoverboardLevel: 1,
    unlockedTrails: ['cyan_pulse'],
    equippedTrail: 'cyan_pulse',
    difficulty: 'classic',
    weatherMode: 'auto',
    timeOfDay: 'auto',
    handStyle: 'robot',
    muted: false,
    hasEnteredLobby: false,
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

    const difficulty =
      parsed.difficulty && DIFFICULTY_CONFIGS.some((d) => d.id === parsed.difficulty)
        ? parsed.difficulty
        : defaults.difficulty;

    const weatherMode =
      parsed.weatherMode && WEATHER_OPTIONS.some((w) => w.id === parsed.weatherMode)
        ? parsed.weatherMode
        : defaults.weatherMode;

    const timeOfDay =
      parsed.timeOfDay && TIME_OF_DAY_OPTIONS.some((t) => t.id === parsed.timeOfDay)
        ? parsed.timeOfDay
        : defaults.timeOfDay;

    const handStyle: HandStyle =
      parsed.handStyle === 'human' || parsed.handStyle === 'robot'
        ? parsed.handStyle
        : defaults.handStyle;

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

    return {
      playerName: sanitizePlayerName(parsed.playerName),
      avatarStyle,
      photoUrl,
      avatarSource,
      todayDateKey: currentDayKey,
      todayDistance,
      coins: typeof parsed.coins === 'number' && Number.isFinite(parsed.coins) ? Math.max(0, Math.floor(parsed.coins)) : defaults.coins,
      highScore: typeof parsed.highScore === 'number' && Number.isFinite(parsed.highScore) ? Math.max(0, Math.floor(parsed.highScore)) : defaults.highScore,
      bestDistance: typeof parsed.bestDistance === 'number' && Number.isFinite(parsed.bestDistance) ? Math.max(0, Math.floor(parsed.bestDistance)) : defaults.bestDistance,
      matchesPlayed:
        typeof parsed.matchesPlayed === 'number' && Number.isFinite(parsed.matchesPlayed)
          ? Math.max(0, Math.floor(parsed.matchesPlayed))
          : defaults.matchesPlayed,
      matchesWon:
        typeof parsed.matchesWon === 'number' && Number.isFinite(parsed.matchesWon)
          ? Math.max(0, Math.floor(parsed.matchesWon))
          : defaults.matchesWon,
      magnetLevel: clampLevel(parsed.magnetLevel, defaults.magnetLevel),
      multiplierLevel: clampLevel(parsed.multiplierLevel, defaults.multiplierLevel),
      hoverboardLevel: clampLevel(parsed.hoverboardLevel, defaults.hoverboardLevel),
      unlockedTrails: validTrails,
      equippedTrail,
      difficulty,
      weatherMode,
      timeOfDay,
      handStyle,
      muted: Boolean(parsed.muted),
      hasEnteredLobby: Boolean(parsed.hasEnteredLobby),
    };
  } catch {
    return defaults;
  }
}

export function persistSaveData(data: PersistentSaveData): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }
  } catch {
    // Ignore storage quota errors in restricted WebViews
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

export function getUpgradeCost(kind: 'magnet' | 'multiplier' | 'hoverboard', currentLevel: number): number {
  if (currentLevel >= MAX_UPGRADE_LEVEL) return 0;
  const base = kind === 'magnet' ? 100 : kind === 'multiplier' ? 120 : 140;
  return Math.round(base * Math.pow(1.65, currentLevel - 1));
}

export function purchaseUpgrade(
  save: PersistentSaveData,
  kind: 'magnet' | 'multiplier' | 'hoverboard',
): { save: PersistentSaveData; success: boolean } {
  const currentLevel =
    kind === 'magnet'
      ? save.magnetLevel
      : kind === 'multiplier'
        ? save.multiplierLevel
        : save.hoverboardLevel;
  if (currentLevel >= MAX_UPGRADE_LEVEL) {
    return { save, success: false };
  }
  const cost = getUpgradeCost(kind, currentLevel);
  if (save.coins < cost) {
    return { save, success: false };
  }
  const next: PersistentSaveData = {
    ...save,
    coins: save.coins - cost,
    magnetLevel: kind === 'magnet' ? currentLevel + 1 : save.magnetLevel,
    multiplierLevel: kind === 'multiplier' ? currentLevel + 1 : save.multiplierLevel,
    hoverboardLevel: kind === 'hoverboard' ? currentLevel + 1 : save.hoverboardLevel,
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

export function grantAdReward(save: PersistentSaveData, amount = AD_REWARD_COINS): PersistentSaveData {
  return {
    ...save,
    coins: save.coins + Math.max(0, Math.floor(amount)),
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

export function recordRunOutcome(
  save: PersistentSaveData,
  score: number,
  distance: number,
  coinsEarned: number,
  todayKey = getTodayDateKey(),
): { save: PersistentSaveData; isNewHighScore: boolean } {
  const cleanScore = Math.max(0, Math.round(score));
  const cleanDist = Math.max(0, Math.round(distance));
  const cleanCoins = Math.max(0, Math.floor(coinsEarned));
  const isNewHighScore = cleanScore > save.highScore && cleanScore > 0;
  const baseTodayDist = save.todayDateKey === todayKey ? save.todayDistance : 0;
  return {
    save: {
      ...save,
      todayDateKey: todayKey,
      todayDistance: baseTodayDist + cleanDist,
      coins: save.coins + cleanCoins,
      highScore: Math.max(save.highScore, cleanScore),
      bestDistance: Math.max(save.bestDistance, cleanDist),
    },
    isNewHighScore,
  };
}
