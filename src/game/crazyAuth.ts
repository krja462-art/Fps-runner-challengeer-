import {
  getCrazyGamesRawSdk,
  initializeCrazyGames,
  isCrazyGamesHosted,
  isCrazyGamesSdkEnvironment,
  type CrazyGamesUserProfileRaw,
} from './crazyGamesService';

export interface CrazyGamesUser {
  userId: string;
  username: string;
  profilePictureUrl: string;
}

let debugEnabled = false;
let cachedUser: CrazyGamesUser | null = null;
let authListenerBound: ((raw: CrazyGamesUserProfileRaw | null) => void) | null = null;
const authSubscribers = new Set<(user: CrazyGamesUser | null) => void>();

function debugLog(message: string, detail?: unknown): void {
  if (!debugEnabled) return;
  if (detail !== undefined) {
    console.info(`[crazyAuth] ${message}`, detail);
  } else {
    console.info(`[crazyAuth] ${message}`);
  }
}

export function setCrazyGamesAuthDebug(enabled: boolean): void {
  debugEnabled = Boolean(enabled);
}

export function normalizeCrazyGamesUser(
  raw: CrazyGamesUserProfileRaw | null | undefined,
): CrazyGamesUser | null {
  if (!raw || typeof raw !== 'object') return null;
  const rawId = typeof raw.userId === 'string' && raw.userId.trim()
    ? raw.userId.trim()
    : typeof raw.id === 'string' && raw.id.trim()
      ? raw.id.trim()
      : '';
  const rawName = typeof raw.username === 'string' ? raw.username.trim() : '';
  if (!rawId && !rawName) return null;

  const rawPhoto = typeof raw.profilePictureUrl === 'string' ? raw.profilePictureUrl.trim() : '';
  const safePhoto =
    rawPhoto && /^https:\/\//i.test(rawPhoto) ? rawPhoto : '';

  return {
    userId: rawId || rawName.toLowerCase().replace(/[^a-z0-9_-]/g, '_'),
    username: rawName || 'CrazyPlayer',
    profilePictureUrl: safePhoto,
  };
}

function setCachedUser(next: CrazyGamesUser | null): void {
  const prevId = cachedUser?.userId ?? null;
  const prevName = cachedUser?.username ?? null;
  const prevPhoto = cachedUser?.profilePictureUrl ?? null;
  const changed =
    (next?.userId ?? null) !== prevId ||
    (next?.username ?? null) !== prevName ||
    (next?.profilePictureUrl ?? null) !== prevPhoto;
  cachedUser = next;
  if (changed) {
    authSubscribers.forEach((cb) => {
      try {
        cb(next);
      } catch {
        // Non-fatal subscriber error
      }
    });
  }
}

/**
 * Returns true when running inside the CrazyGames SDK environment.
 * Used to suppress standalone Google Sign-In UI and enable CrazyGames User/Data APIs.
 */
export function isInsideCrazyGames(): boolean {
  return isCrazyGamesSdkEnvironment() || isCrazyGamesHosted();
}

export function getCachedCrazyGamesUser(): CrazyGamesUser | null {
  return cachedUser;
}

export function subscribeCrazyGamesAuth(
  callback: (user: CrazyGamesUser | null) => void,
): () => void {
  authSubscribers.add(callback);
  callback(cachedUser);
  return () => {
    authSubscribers.delete(callback);
  };
}

/**
 * Checks whether the current CrazyGames environment supports user accounts.
 */
export function isCrazyGamesUserAccountAvailable(): boolean {
  const sdk = getCrazyGamesRawSdk();
  if (!sdk?.user) return false;
  if (typeof sdk.user.isUserAccountAvailable === 'boolean') {
    return sdk.user.isUserAccountAvailable;
  }
  return typeof sdk.user.getUser === 'function';
}

/**
 * Reads the signed-in CrazyGames player profile via `sdk.user.getUser()`.
 * Returns `null` cleanly for guests or when SDK is unavailable.
 */
export async function getCrazyGamesUser(): Promise<CrazyGamesUser | null> {
  const sdk = getCrazyGamesRawSdk();
  if (!sdk?.user?.getUser) {
    debugLog('sdk.user.getUser unavailable; falling back to guest');
    setCachedUser(null);
    return null;
  }
  if (sdk.user.isUserAccountAvailable === false) {
    debugLog('CrazyGames user accounts unavailable in this environment');
    setCachedUser(null);
    return null;
  }
  try {
    const raw = await sdk.user.getUser();
    const normalized = normalizeCrazyGamesUser(raw);
    debugLog(
      normalized ? 'Loaded CrazyGames user profile' : 'Player is a CrazyGames guest',
      normalized ? { userId: normalized.userId, username: normalized.username } : undefined,
    );
    setCachedUser(normalized);
    return normalized;
  } catch (err) {
    debugLog('getUser failed; continuing as guest', err);
    setCachedUser(null);
    return null;
  }
}

/**
 * Opens the native CrazyGames sign-in prompt (`sdk.user.showAuthPrompt()`).
 * Reuses the player's CrazyGames account without showing external Google login UI.
 */
export async function showCrazyGamesAuthPrompt(): Promise<CrazyGamesUser | null> {
  const sdk = getCrazyGamesRawSdk();
  if (!sdk?.user?.showAuthPrompt) {
    debugLog('sdk.user.showAuthPrompt unavailable');
    return null;
  }
  if (sdk.user.isUserAccountAvailable === false) {
    debugLog('CrazyGames user accounts unavailable for auth prompt');
    return null;
  }
  try {
    const raw = await sdk.user.showAuthPrompt();
    const normalized = normalizeCrazyGamesUser(raw);
    if (normalized) {
      debugLog('CrazyGames auth prompt succeeded', {
        userId: normalized.userId,
        username: normalized.username,
      });
      setCachedUser(normalized);
    }
    return normalized;
  } catch (err) {
    debugLog('CrazyGames auth prompt dismissed or failed', err);
    return null;
  }
}

/**
 * Fetches the CrazyGames JWT user token (`sdk.user.getUserToken()`)
 * for future backend verification / leaderboard anti-cheat checks.
 */
export async function getCrazyGamesUserToken(): Promise<string | null> {
  const sdk = getCrazyGamesRawSdk();
  if (!sdk?.user?.getUserToken) {
    debugLog('sdk.user.getUserToken unavailable');
    return null;
  }
  try {
    const token = await sdk.user.getUserToken();
    const clean = typeof token === 'string' && token.trim().length > 0 ? token.trim() : null;
    debugLog(clean ? 'Fetched CrazyGames user token' : 'CrazyGames user token is empty/null');
    return clean;
  } catch (err) {
    debugLog('getUserToken failed', err);
    return null;
  }
}

/**
 * Initializes CrazyGames authentication on startup, attaches auth-state listener,
 * and checks `sdk.user.getUser()` safely without crashing outside CrazyGames.
 */
export async function initCrazyGamesAuth(options?: {
  debug?: boolean;
  onChange?: (user: CrazyGamesUser | null) => void;
}): Promise<CrazyGamesUser | null> {
  if (typeof options?.debug === 'boolean') {
    setCrazyGamesAuthDebug(options.debug);
  }
  if (options?.onChange) {
    authSubscribers.add(options.onChange);
  }

  const sdkReady = await initializeCrazyGames();
  if (!sdkReady || !isInsideCrazyGames()) {
    debugLog('Not inside CrazyGames SDK environment; skipping CrazyGames auth');
    setCachedUser(null);
    return null;
  }

  const sdk = getCrazyGamesRawSdk();
  if (sdk?.user?.addAuthListener && !authListenerBound) {
    authListenerBound = (raw) => {
      const normalized = normalizeCrazyGamesUser(raw);
      debugLog('CrazyGames auth listener updated', normalized?.userId ?? 'guest');
      setCachedUser(normalized);
    };
    try {
      sdk.user.addAuthListener(authListenerBound);
    } catch {
      // Non-fatal
    }
  }

  return getCrazyGamesUser();
}

export function resetCrazyGamesAuthForTest(): void {
  const sdk = getCrazyGamesRawSdk();
  if (sdk?.user?.removeAuthListener && authListenerBound) {
    try {
      sdk.user.removeAuthListener(authListenerBound);
    } catch {
      // Ignore
    }
  }
  authListenerBound = null;
  cachedUser = null;
  debugEnabled = false;
  authSubscribers.clear();
}
