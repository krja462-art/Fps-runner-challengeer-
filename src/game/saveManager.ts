import { cgDataGetItem, cgDataSetItem } from './crazyGamesService';
import { isInsideCrazyGames } from './crazyAuth';
import { STORAGE_KEY as LEGACY_STORAGE_KEY } from './economy';
import type { DifficultyId, PersistentSaveData } from './types';

export const GUEST_SAVE_KEY = 'game_save_guest';
export const DEFAULT_COIN_SAVE_THROTTLE_MS = 2000;

export type SaveIdentityProvider = 'crazygames' | 'google' | 'guest';

export interface SaveIdentity {
  provider: SaveIdentityProvider;
  userId?: string | null;
}

export interface SyncedPlayerSettings {
  sound: boolean;
  music: boolean;
  difficulty: string;
  theme?: string;
}

export interface SyncedPlayerState {
  coins: number;
  highScore: number;
  settings: SyncedPlayerSettings;
  updatedAt: number;
  migrated?: boolean;
  migratedGuestUpdatedAt?: number;
}

export interface StoredPlayerEnvelope extends SyncedPlayerState {
  save: PersistentSaveData;
}

export type SaveLoadSource =
  | 'crazygames_cloud_data'
  | 'user_local_storage'
  | 'guest_storage'
  | 'legacy_local_storage'
  | 'default';

export interface LoadPlayerSaveResult {
  save: PersistentSaveData;
  state: SyncedPlayerState;
  source: SaveLoadSource;
  storageKey: string;
  migratedFromGuest: boolean;
}

export interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

let debugSaveEnabled = false;
let pendingTimer: ReturnType<typeof setTimeout> | null = null;
let lastWriteAtMs = 0;
let pendingSavePayload: {
  identity: SaveIdentity;
  save: PersistentSaveData;
  updatedAt: number;
  migrated?: boolean;
  migratedGuestUpdatedAt?: number;
} | null = null;

function debugLog(message: string, detail?: unknown): void {
  if (!debugSaveEnabled) return;
  if (detail !== undefined) {
    console.info(`[saveManager] ${message}`, detail);
  } else {
    console.info(`[saveManager] ${message}`);
  }
}

export function setSaveManagerDebug(enabled: boolean): void {
  debugSaveEnabled = Boolean(enabled);
}

function sanitizeKeySegment(raw: string): string {
  return raw.trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 96);
}

/**
 * Resolves the namespaced storage key for the current player identity:
 * - CrazyGames user: `game_save_cg_${userId}`
 * - Standalone Google user: `game_save_google_${uid}`
 * - Guest: `game_save_guest`
 */
export function getSaveStorageKey(identity: SaveIdentity): string {
  const cleanId = identity.userId ? sanitizeKeySegment(identity.userId) : '';
  if (identity.provider === 'crazygames' && cleanId) {
    return `game_save_cg_${cleanId}`;
  }
  if (identity.provider === 'google' && cleanId) {
    return `game_save_google_${cleanId}`;
  }
  return GUEST_SAVE_KEY;
}

function getDefaultLocalStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function normalizeSyncedSettings(
  raw: Partial<SyncedPlayerSettings> | undefined,
  fallbackSave: PersistentSaveData,
): SyncedPlayerSettings {
  return {
    sound:
      typeof raw?.sound === 'boolean'
        ? raw.sound
        : Boolean(fallbackSave.sfxEnabled && !fallbackSave.muted),
    music:
      typeof raw?.music === 'boolean'
        ? raw.music
        : Boolean(fallbackSave.musicEnabled && !fallbackSave.muted),
    difficulty:
      typeof raw?.difficulty === 'string' && raw.difficulty.trim().length > 0
        ? raw.difficulty.trim()
        : fallbackSave.difficulty,
    theme:
      typeof raw?.theme === 'string' && raw.theme.trim().length > 0
        ? raw.theme.trim()
        : fallbackSave.timeOfDay,
  };
}

/**
 * Extracts the compact CrazyGames/unified synced player state from a full game save.
 */
export function extractSyncedState(
  save: PersistentSaveData,
  options?: {
    updatedAt?: number;
    migrated?: boolean;
    migratedGuestUpdatedAt?: number;
  },
): SyncedPlayerState {
  return {
    coins: Math.max(0, Math.floor(Number.isFinite(save.coins) ? save.coins : 0)),
    highScore: Math.max(0, Math.floor(Number.isFinite(save.highScore) ? save.highScore : 0)),
    settings: {
      sound: Boolean(save.sfxEnabled && !save.muted),
      music: Boolean(save.musicEnabled && !save.muted),
      difficulty: save.difficultyMode || save.difficulty,
      theme: save.timeOfDay,
    },
    updatedAt:
      typeof options?.updatedAt === 'number' && Number.isFinite(options.updatedAt)
        ? Math.max(0, Math.floor(options.updatedAt))
        : Date.now(),
    ...(options?.migrated ? { migrated: true } : {}),
    ...(typeof options?.migratedGuestUpdatedAt === 'number'
      ? { migratedGuestUpdatedAt: Math.max(0, Math.floor(options.migratedGuestUpdatedAt)) }
      : {}),
  };
}

/**
 * Applies synced fields onto a base `PersistentSaveData` while preserving upgrades, avatars,
 * achievements, and profile metadata.
 */
export function applySyncedStateToSave(
  baseSave: PersistentSaveData,
  synced: SyncedPlayerState,
): PersistentSaveData {
  const difficulty = synced.settings.difficulty;
  const validDiff: DifficultyId =
    difficulty === 'chill' ||
    difficulty === 'classic' ||
    difficulty === 'turbo' ||
    difficulty === 'extreme' ||
    difficulty === 'apex'
      ? difficulty
      : baseSave.difficulty;
  const bothMuted = !synced.settings.sound && !synced.settings.music;
  return {
    ...baseSave,
    coins: Math.max(0, Math.floor(synced.coins)),
    highScore: Math.max(0, Math.floor(synced.highScore)),
    sfxEnabled: synced.settings.sound,
    musicEnabled: synced.settings.music,
    muted: bothMuted,
    difficulty: validDiff,
  };
}

/**
 * Safely merges guest progress into a signed-in user save without duplicating coins:
 * - Keeps the higher `highScore` (`Math.max(guest.highScore, user.highScore)`).
 * - Merges `coins` only once using the `migrated` flag (takes higher balance on first migration).
 * - Keeps whichever `settings` object has the newer `updatedAt` timestamp.
 */
export function mergeGuestIntoUserSave(
  guest: SyncedPlayerState,
  user: SyncedPlayerState,
  nowMs = Date.now(),
): { merged: SyncedPlayerState; migrated: boolean } {
  const highScore = Math.max(
    Math.max(0, Math.floor(guest.highScore || 0)),
    Math.max(0, Math.floor(user.highScore || 0)),
  );

  const alreadyMigratedThisGuest =
    Boolean(user.migrated) &&
    (user.migratedGuestUpdatedAt === undefined ||
      user.migratedGuestUpdatedAt >= guest.updatedAt);

  const guestHasProgress =
    guest.coins > 0 || guest.highScore > 0 || guest.updatedAt > 0;

  let coins = Math.max(0, Math.floor(user.coins || 0));
  let migrated = Boolean(user.migrated);
  let migratedGuestUpdatedAt = user.migratedGuestUpdatedAt;
  let didMigrateNow = false;

  if (!alreadyMigratedThisGuest && guestHasProgress) {
    coins = Math.max(coins, Math.max(0, Math.floor(guest.coins || 0)));
    migrated = true;
    migratedGuestUpdatedAt = guest.updatedAt;
    didMigrateNow = true;
  }

  const useGuestSettings = guest.updatedAt > user.updatedAt;
  const settings: SyncedPlayerSettings = useGuestSettings
    ? { ...guest.settings }
    : { ...user.settings };

  return {
    merged: {
      coins,
      highScore,
      settings,
      updatedAt: Math.max(nowMs, guest.updatedAt, user.updatedAt),
      ...(migrated ? { migrated: true } : {}),
      ...(typeof migratedGuestUpdatedAt === 'number' ? { migratedGuestUpdatedAt } : {}),
    },
    migrated: didMigrateNow,
  };
}

function parseStoredEnvelope(
  raw: string | null,
  fallbackSave: PersistentSaveData,
): StoredPlayerEnvelope | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<StoredPlayerEnvelope & PersistentSaveData>;
    if (!parsed || typeof parsed !== 'object') return null;

    const embeddedSave =
      parsed.save && typeof parsed.save === 'object'
        ? ({ ...fallbackSave, ...parsed.save } as PersistentSaveData)
        : ({ ...fallbackSave, ...parsed } as PersistentSaveData);

    const coins =
      typeof parsed.coins === 'number' && Number.isFinite(parsed.coins)
        ? Math.max(0, Math.floor(parsed.coins))
        : Math.max(0, Math.floor(embeddedSave.coins || 0));
    const highScore =
      typeof parsed.highScore === 'number' && Number.isFinite(parsed.highScore)
        ? Math.max(0, Math.floor(parsed.highScore))
        : Math.max(0, Math.floor(embeddedSave.highScore || 0));
    const updatedAt =
      typeof parsed.updatedAt === 'number' && Number.isFinite(parsed.updatedAt)
        ? Math.max(0, Math.floor(parsed.updatedAt))
        : 0;
    const settings = normalizeSyncedSettings(parsed.settings, embeddedSave);

    const save = applySyncedStateToSave(embeddedSave, {
      coins,
      highScore,
      settings,
      updatedAt,
    });

    return {
      coins,
      highScore,
      settings,
      updatedAt,
      ...(parsed.migrated ? { migrated: true } : {}),
      ...(typeof parsed.migratedGuestUpdatedAt === 'number'
        ? { migratedGuestUpdatedAt: Math.max(0, Math.floor(parsed.migratedGuestUpdatedAt)) }
        : {}),
      save,
    };
  } catch {
    return null;
  }
}

function mergeFullSaveData(
  base: PersistentSaveData,
  guestSave: PersistentSaveData,
  mergedState: SyncedPlayerState,
): PersistentSaveData {
  const unlockedBoards = Array.from(
    new Set([...(base.unlockedBoardSkins ?? []), ...(guestSave.unlockedBoardSkins ?? [])]),
  );
  const unlockedAvatars = Array.from(
    new Set([...(base.unlockedAvatars ?? []), ...(guestSave.unlockedAvatars ?? [])]),
  );
  const unlockedFrames = Array.from(
    new Set([...(base.unlockedAvatarFrames ?? []), ...(guestSave.unlockedAvatarFrames ?? [])]),
  );
  const claimedMissions = Array.from(
    new Set([...(base.claimedDailyMissionIds ?? []), ...(guestSave.claimedDailyMissionIds ?? [])]),
  );
  const claimedAchievements = Array.from(
    new Set([...(base.claimedAchievementIds ?? []), ...(guestSave.claimedAchievementIds ?? [])]),
  );

  return applySyncedStateToSave(
    {
      ...base,
      bestDistance: Math.max(base.bestDistance, guestSave.bestDistance),
      totalDistance: Math.max(base.totalDistance, guestSave.totalDistance),
      matchesPlayed: Math.max(base.matchesPlayed, guestSave.matchesPlayed),
      matchesWon: Math.max(base.matchesWon, guestSave.matchesWon),
      unlockedBoardSkins: unlockedBoards,
      unlockedAvatars,
      unlockedAvatarFrames: unlockedFrames,
      claimedDailyMissionIds: claimedMissions,
      claimedAchievementIds: claimedAchievements,
      totalNearMisses: Math.max(base.totalNearMisses ?? 0, guestSave.totalNearMisses ?? 0),
      totalEventsSurvived: Math.max(base.totalEventsSurvived ?? 0, guestSave.totalEventsSurvived ?? 0),
      bestStuntCombo: Math.max(base.bestStuntCombo ?? 0, guestSave.bestStuntCombo ?? 0),
      totalCoinsCollected: Math.max(base.totalCoinsCollected ?? 0, guestSave.totalCoinsCollected ?? 0),
      totalObstaclesJumped: Math.max(base.totalObstaclesJumped ?? 0, guestSave.totalObstaclesJumped ?? 0),
    },
    mergedState,
  );
}

/**
 * Loads player progress from:
 * 1) CrazyGames Cloud Data (`sdk.data.getItem`) when inside CrazyGames
 * 2) User-namespaced `localStorage` (`game_save_cg_${userId}` / `game_save_google_${uid}`)
 * 3) Guest storage (`game_save_guest`) or legacy `neon_rail_fps_save_v1`
 * Automatically performs a one-time safe guest-to-user merge when signed in.
 */
export function loadPlayerSave(params: {
  identity: SaveIdentity;
  fallbackSave: PersistentSaveData;
  storage?: StorageLike | null;
  useCrazyGamesData?: boolean;
  readCgItem?: (key: string) => string | null;
  writeCgItem?: (key: string, value: string) => boolean;
  debug?: boolean;
  nowMs?: number;
}): LoadPlayerSaveResult {
  if (typeof params.debug === 'boolean') {
    setSaveManagerDebug(params.debug);
  }
  const storage = params.storage === undefined ? getDefaultLocalStorage() : params.storage;
  const storageKey = getSaveStorageKey(params.identity);
  const useCgData = params.useCrazyGamesData ?? isInsideCrazyGames();
  const readCg = params.readCgItem ?? cgDataGetItem;
  const writeCg = params.writeCgItem ?? cgDataSetItem;
  const nowMs = params.nowMs ?? Date.now();

  const isSignedIn = params.identity.provider !== 'guest' && Boolean(params.identity.userId);

  let loadedEnvelope: StoredPlayerEnvelope | null = null;
  let source: SaveLoadSource = 'default';

  // 1) Inside CrazyGames: prefer SDK Cloud Data keyed by player identity
  if (useCgData) {
    const cgRaw = readCg(storageKey);
    const cgParsed = parseStoredEnvelope(cgRaw, params.fallbackSave);
    if (cgParsed) {
      loadedEnvelope = cgParsed;
      source = 'crazygames_cloud_data';
    }
  }

  // 2) User-namespaced localStorage fallback (or pick newer between CG Cloud & localStorage)
  const localRaw = storage?.getItem(storageKey) ?? null;
  const localParsed = parseStoredEnvelope(localRaw, params.fallbackSave);
  if (localParsed) {
    if (!loadedEnvelope) {
      loadedEnvelope = localParsed;
      source = isSignedIn ? 'user_local_storage' : 'guest_storage';
    } else if (localParsed.updatedAt > loadedEnvelope.updatedAt) {
      loadedEnvelope = {
        ...localParsed,
        highScore: Math.max(localParsed.highScore, loadedEnvelope.highScore),
        coins: Math.max(localParsed.coins, loadedEnvelope.coins),
        migrated: Boolean(localParsed.migrated || loadedEnvelope.migrated),
        migratedGuestUpdatedAt:
          localParsed.migratedGuestUpdatedAt ?? loadedEnvelope.migratedGuestUpdatedAt,
      };
    }
  }

  // 3) Guest storage & legacy save key fallback
  const guestRaw = storage?.getItem(GUEST_SAVE_KEY) ?? null;
  const cgGuestRaw = useCgData && isSignedIn ? readCg(GUEST_SAVE_KEY) : null;
  const guestParsed =
    parseStoredEnvelope(guestRaw, params.fallbackSave) ??
    parseStoredEnvelope(cgGuestRaw, params.fallbackSave);

  const legacyRaw = storage?.getItem(LEGACY_STORAGE_KEY) ?? null;
  const legacyParsed = parseStoredEnvelope(legacyRaw, params.fallbackSave);

  let migratedFromGuest = false;

  if (isSignedIn) {
    const candidateGuest = guestParsed ?? legacyParsed;
    if (loadedEnvelope && candidateGuest) {
      const { merged, migrated } = mergeGuestIntoUserSave(candidateGuest, loadedEnvelope, nowMs);
      migratedFromGuest = migrated;
      const mergedFull = mergeFullSaveData(loadedEnvelope.save, candidateGuest.save, merged);
      loadedEnvelope = { ...merged, save: mergedFull };
      if (migrated) {
        savePlayerSaveImmediate(params.identity, mergedFull, {
          storage,
          useCrazyGamesData: useCgData,
          writeCgItem: writeCg,
          updatedAt: merged.updatedAt,
          migrated: merged.migrated,
          migratedGuestUpdatedAt: merged.migratedGuestUpdatedAt,
        });
      }
    } else if (!loadedEnvelope && candidateGuest) {
      const baseUser = extractSyncedState(params.fallbackSave, { updatedAt: 0 });
      const { merged, migrated } = mergeGuestIntoUserSave(candidateGuest, baseUser, nowMs);
      migratedFromGuest = migrated;
      const mergedFull = mergeFullSaveData(params.fallbackSave, candidateGuest.save, merged);
      loadedEnvelope = { ...merged, save: mergedFull };
      source = guestParsed ? 'guest_storage' : 'legacy_local_storage';
      savePlayerSaveImmediate(params.identity, mergedFull, {
        storage,
        useCrazyGamesData: useCgData,
        writeCgItem: writeCg,
        updatedAt: merged.updatedAt,
        migrated: merged.migrated,
        migratedGuestUpdatedAt: merged.migratedGuestUpdatedAt,
      });
    }
  } else if (!loadedEnvelope) {
    if (guestParsed) {
      loadedEnvelope = guestParsed;
      source = 'guest_storage';
    } else if (legacyParsed) {
      loadedEnvelope = legacyParsed;
      source = 'legacy_local_storage';
    }
  }

  const finalState: SyncedPlayerState = loadedEnvelope
    ? {
        coins: loadedEnvelope.coins,
        highScore: loadedEnvelope.highScore,
        settings: loadedEnvelope.settings,
        updatedAt: loadedEnvelope.updatedAt,
        ...(loadedEnvelope.migrated ? { migrated: true } : {}),
        ...(typeof loadedEnvelope.migratedGuestUpdatedAt === 'number'
          ? { migratedGuestUpdatedAt: loadedEnvelope.migratedGuestUpdatedAt }
          : {}),
      }
    : extractSyncedState(params.fallbackSave, { updatedAt: 0 });

  const finalSave = loadedEnvelope ? loadedEnvelope.save : params.fallbackSave;

  debugLog(
    `Loaded save from ${
      source === 'crazygames_cloud_data'
        ? 'CrazyGames Cloud Data'
        : source === 'user_local_storage'
          ? 'user-namespaced localStorage'
          : source === 'guest_storage'
            ? 'guest storage'
            : source === 'legacy_local_storage'
              ? 'legacy localStorage'
              : 'default state'
    }`,
    {
      key: storageKey,
      coins: finalState.coins,
      highScore: finalState.highScore,
      migratedFromGuest,
    },
  );

  return {
    save: finalSave,
    state: finalState,
    source,
    storageKey,
    migratedFromGuest,
  };
}

/**
 * Immediately persists player state to namespaced `localStorage` (plus legacy key for compatibility)
 * and CrazyGames Cloud Data (`sdk.data.setItem`) when inside CrazyGames.
 */
export function savePlayerSaveImmediate(
  identity: SaveIdentity,
  save: PersistentSaveData,
  options?: {
    storage?: StorageLike | null;
    useCrazyGamesData?: boolean;
    writeCgItem?: (key: string, value: string) => boolean;
    updatedAt?: number;
    migrated?: boolean;
    migratedGuestUpdatedAt?: number;
  },
): StoredPlayerEnvelope {
  if (pendingTimer) {
    clearTimeout(pendingTimer);
    pendingTimer = null;
  }
  pendingSavePayload = null;

  const storage = options?.storage === undefined ? getDefaultLocalStorage() : options.storage;
  const storageKey = getSaveStorageKey(identity);
  const useCgData = options?.useCrazyGamesData ?? isInsideCrazyGames();
  const writeCg = options?.writeCgItem ?? cgDataSetItem;
  const updatedAt = options?.updatedAt ?? Date.now();
  const synced = extractSyncedState(save, {
    updatedAt,
    migrated: options?.migrated,
    migratedGuestUpdatedAt: options?.migratedGuestUpdatedAt,
  });

  const envelope: StoredPlayerEnvelope = {
    ...synced,
    save,
  };

  try {
    const serialized = JSON.stringify(envelope);
    storage?.setItem(storageKey, serialized);
    // Keep legacy key mirrored so existing helpers & upgrades never lose progress
    storage?.setItem(LEGACY_STORAGE_KEY, JSON.stringify(save));
    if (useCgData) {
      const ok = writeCg(storageKey, serialized);
      debugLog(
        ok ? 'Saved to CrazyGames Cloud Data + localStorage' : 'Saved to localStorage (CG Data unavailable)',
        { key: storageKey, coins: envelope.coins, highScore: envelope.highScore },
      );
    } else {
      debugLog('Saved to namespaced localStorage', {
        key: storageKey,
        coins: envelope.coins,
        highScore: envelope.highScore,
      });
    }
    lastWriteAtMs = updatedAt;
  } catch {
    // Ignore storage quota errors in restricted WebViews
  }

  return envelope;
}

/**
 * Throttles/debounces frequent coin updates (default: max once every 2000ms)
 * to avoid excessive CrazyGames SDK or localStorage writes.
 */
export function scheduleThrottledCoinSave(
  identity: SaveIdentity,
  save: PersistentSaveData,
  options?: {
    throttleMs?: number;
    nowMs?: number;
    storage?: StorageLike | null;
    useCrazyGamesData?: boolean;
    writeCgItem?: (key: string, value: string) => boolean;
    migrated?: boolean;
    migratedGuestUpdatedAt?: number;
  },
): boolean {
  const throttleMs = options?.throttleMs ?? DEFAULT_COIN_SAVE_THROTTLE_MS;
  const nowMs = options?.nowMs ?? Date.now();
  pendingSavePayload = {
    identity,
    save,
    updatedAt: nowMs,
    migrated: options?.migrated,
    migratedGuestUpdatedAt: options?.migratedGuestUpdatedAt,
  };

  const elapsed = nowMs - lastWriteAtMs;
  if (lastWriteAtMs === 0 || elapsed >= throttleMs) {
    savePlayerSaveImmediate(identity, save, {
      storage: options?.storage,
      useCrazyGamesData: options?.useCrazyGamesData,
      writeCgItem: options?.writeCgItem,
      updatedAt: nowMs,
      migrated: options?.migrated,
      migratedGuestUpdatedAt: options?.migratedGuestUpdatedAt,
    });
    return true;
  }

  if (!pendingTimer) {
    const delay = Math.max(0, throttleMs - elapsed);
    pendingTimer = setTimeout(() => {
      pendingTimer = null;
      const queued = pendingSavePayload;
      if (!queued) return;
      savePlayerSaveImmediate(queued.identity, queued.save, {
        storage: options?.storage,
        useCrazyGamesData: options?.useCrazyGamesData,
        writeCgItem: options?.writeCgItem,
        updatedAt: queued.updatedAt,
        migrated: queued.migrated,
        migratedGuestUpdatedAt: queued.migratedGuestUpdatedAt,
      });
    }, delay);
  }
  return false;
}

/**
 * Immediately flushes any pending throttled save (called on round end, setting change,
 * `visibilitychange`, and `beforeunload`).
 */
export function flushPendingSave(options?: {
  storage?: StorageLike | null;
  useCrazyGamesData?: boolean;
  writeCgItem?: (key: string, value: string) => boolean;
}): boolean {
  const queued = pendingSavePayload;
  if (!queued) return false;
  savePlayerSaveImmediate(queued.identity, queued.save, {
    storage: options?.storage,
    useCrazyGamesData: options?.useCrazyGamesData,
    writeCgItem: options?.writeCgItem,
    updatedAt: Date.now(),
    migrated: queued.migrated,
    migratedGuestUpdatedAt: queued.migratedGuestUpdatedAt,
  });
  return true;
}

export function resetSaveManagerForTest(): void {
  if (pendingTimer) {
    clearTimeout(pendingTimer);
    pendingTimer = null;
  }
  pendingSavePayload = null;
  lastWriteAtMs = 0;
  debugSaveEnabled = false;
}
