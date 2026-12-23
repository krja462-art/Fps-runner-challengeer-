export type CrazyGamesEnvironment = 'local' | 'crazygames' | 'disabled' | 'unknown';

export interface CrazyGamesGameSettings {
  muteAudio: boolean;
  disableChat: boolean;
}

export interface CrazyGamesAdCallbacks {
  adStarted?: () => void;
  adFinished?: () => void;
  adError?: (error?: { code?: string; message?: string }) => void;
}

export interface CrazyGamesUserProfileRaw {
  id?: string;
  userId?: string;
  username?: string;
  profilePictureUrl?: string;
}

export interface CrazyGamesRawSDK {
  environment?: string;
  init: () => Promise<void>;
  game?: {
    loadingStart?: () => void;
    loadingStop?: () => void;
    gameplayStart?: () => void;
    gameplayStop?: () => void;
    happytime?: () => void;
    isInstantMultiplayer?: boolean;
    inviteLink?: (params: Record<string, string | number>) => string;
    getInviteParam?: (key: string) => string | null;
    showInviteButton?: (params: Record<string, string | number>) => string;
    hideInviteButton?: () => void;
    updateRoom?: (params: { roomId?: string; isJoinable?: boolean }) => void;
    addJoinRoomListener?: (listener: (inviteParams: Record<string, string>) => void) => void;
    removeJoinRoomListener?: (listener: (inviteParams: Record<string, string>) => void) => void;
    settings?: {
      muteAudio?: boolean;
      disableChat?: boolean;
    };
    addSettingsChangeListener?: (listener: (settings: { muteAudio?: boolean; disableChat?: boolean }) => void) => void;
    removeSettingsChangeListener?: (listener: (settings: { muteAudio?: boolean; disableChat?: boolean }) => void) => void;
  };
  ad?: {
    requestAd: (type: 'midgame' | 'rewarded', callbacks: CrazyGamesAdCallbacks) => void;
    hasAdblock?: () => Promise<boolean>;
  };
  data?: {
    getItem: (key: string) => string | null;
    setItem: (key: string, value: string) => void;
    removeItem: (key: string) => void;
    clear?: () => void;
  };
  user?: {
    isUserAccountAvailable?: boolean;
    getUser?: () => Promise<CrazyGamesUserProfileRaw | null>;
    showAuthPrompt?: () => Promise<CrazyGamesUserProfileRaw | null>;
    getUserToken?: () => Promise<string | null>;
    addAuthListener?: (listener: (user: CrazyGamesUserProfileRaw | null) => void) => void;
    removeAuthListener?: (listener: (user: CrazyGamesUserProfileRaw | null) => void) => void;
  };
}

export interface CrazyGamesAdOutcome {
  status: 'rewarded' | 'shown' | 'skipped' | 'unavailable' | 'error';
  provider: 'crazygames' | 'none';
  errorCode?: string;
  errorMessage?: string;
}

export interface CrazyGamesLifecycleHooks {
  onAdPause?: (paused: boolean) => void;
  onPlatformMuteChange?: (muted: boolean) => void;
  onDisableChatChange?: (disabled: boolean) => void;
}

declare global {
  interface Window {
    CrazyGames?: {
      SDK?: CrazyGamesRawSDK;
    };
  }
}

export const MIDGAME_MATCH_CADENCE = 1;
export const CRAZYGAMES_INIT_TIMEOUT_MS = 6000;
const CRAZYGAMES_SCRIPT_WAIT_MS = 3000;
const CRAZYGAMES_AD_SAFETY_TIMEOUT_MS = 90000;

let sdkInitPromise: Promise<boolean> | null = null;
let sdkInitialized = false;
let sdkEnvironment: CrazyGamesEnvironment = 'unknown';
let gameplayActive = false;
let loadingActive = false;
let loadingFailsafeTimer: ReturnType<typeof setTimeout> | null = null;
let pendingLoadingStartBeforeInit = false;
let hasCompletedInitialLoad = false;
let adInFlight = false;
let completedMatchesSinceMidgame = 0;
let platformMuteAudio = false;
let platformDisableChat = false;
let hooks: CrazyGamesLifecycleHooks = {};
let settingsListenerBound: ((next: { muteAudio?: boolean; disableChat?: boolean }) => void) | null =
  null;
const settingsSubscribers = new Set<(settings: CrazyGamesGameSettings) => void>();

let customSdkProviderForTest: (() => CrazyGamesRawSDK | undefined) | null = null;

function getRawSdk(): CrazyGamesRawSDK | undefined {
  if (customSdkProviderForTest) {
    return customSdkProviderForTest();
  }
  if (typeof window === 'undefined') return undefined;
  return window.CrazyGames?.SDK;
}

export function getCrazyGamesRawSdk(): CrazyGamesRawSDK | undefined {
  return getRawSdk();
}

function normalizeEnvironment(raw?: string): CrazyGamesEnvironment {
  if (raw === 'crazygames' || raw === 'local' || raw === 'disabled') {
    return raw;
  }
  return 'unknown';
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${label} timed out after ${ms}ms`));
    }, ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

function applySdkSettings(rawSettings?: { muteAudio?: boolean; disableChat?: boolean }): void {
  const nextMute = Boolean(rawSettings?.muteAudio);
  const nextDisableChat = Boolean(rawSettings?.disableChat);
  const muteChanged = nextMute !== platformMuteAudio;
  const chatChanged = nextDisableChat !== platformDisableChat;
  platformMuteAudio = nextMute;
  platformDisableChat = nextDisableChat;

  if (muteChanged && !adInFlight) {
    hooks.onPlatformMuteChange?.(platformMuteAudio);
  }
  if (chatChanged) {
    hooks.onDisableChatChange?.(platformDisableChat);
  }
  if (muteChanged || chatChanged) {
    const snapshot: CrazyGamesGameSettings = {
      muteAudio: platformMuteAudio,
      disableChat: platformDisableChat,
    };
    settingsSubscribers.forEach((cb) => cb(snapshot));
  }
}

export function setCrazyGamesLifecycleHooks(nextHooks: CrazyGamesLifecycleHooks): void {
  hooks = { ...hooks, ...nextHooks };
  if (nextHooks.onPlatformMuteChange) {
    nextHooks.onPlatformMuteChange(platformMuteAudio || adInFlight);
  }
  if (nextHooks.onDisableChatChange) {
    nextHooks.onDisableChatChange(platformDisableChat);
  }
}

export function subscribeCrazyGamesSettings(
  listener: (settings: CrazyGamesGameSettings) => void,
): () => void {
  settingsSubscribers.add(listener);
  listener({
    muteAudio: platformMuteAudio,
    disableChat: platformDisableChat,
  });
  return () => {
    settingsSubscribers.delete(listener);
  };
}

export function getCrazyGamesSettings(): CrazyGamesGameSettings {
  return {
    muteAudio: platformMuteAudio,
    disableChat: platformDisableChat,
  };
}

export function getCrazyGamesEnvironment(): CrazyGamesEnvironment {
  return sdkEnvironment;
}

export function isCrazyGamesSdkReady(): boolean {
  return sdkInitialized && sdkEnvironment !== 'disabled';
}

export function isCrazyGamesAdInFlight(): boolean {
  return adInFlight;
}

/**
 * Returns true strictly when running inside CrazyGames (live/QA iframe or game-files host).
 * Keeps external login options visible on standalone web (Vercel) and Android APK.
 */
export function isCrazyGamesHosted(): boolean {
  if (sdkEnvironment === 'crazygames') return true;
  if (customSdkProviderForTest) return false;
  if (typeof window === 'undefined') return false;
  try {
    const host = window.location.hostname || '';
    const ref = typeof document !== 'undefined' ? document.referrer || '' : '';
    if (/(^|\.)crazygames\.[a-z.]+$/i.test(host)) return true;
    if (/(^|\.)game-files\.crazygames\.com$/i.test(host)) return true;
    if (/^https?:\/\/([a-z0-9-]+\.)*crazygames\.[a-z.]+(\/|$)/i.test(ref)) return true;
  } catch {
    return false;
  }
  return false;
}

/**
 * Returns true when running inside a CrazyGames SDK environment
 * (`window.CrazyGames?.SDK` active & not disabled, OR hosted on CrazyGames domain).
 */
export function isCrazyGamesSdkEnvironment(): boolean {
  const sdk = getRawSdk();
  if (sdk) {
    const rawEnv = sdk.environment;
    if (rawEnv === 'disabled') return false;
    if (rawEnv === 'crazygames' || rawEnv === 'local') return true;
    if (sdkEnvironment === 'crazygames' || sdkEnvironment === 'local') return true;
    // Detect SDK object even before init finishes when inside CrazyGames host
    if (isCrazyGamesHosted()) return true;
    if (customSdkProviderForTest && rawEnv !== 'disabled') return true;
    return true;
  }
  return isCrazyGamesHosted();
}

async function waitForCrazyGamesSdk(timeoutMs: number): Promise<CrazyGamesRawSDK | undefined> {
  const existing = getRawSdk();
  if (existing) return existing;
  if (customSdkProviderForTest || typeof window === 'undefined' || typeof document === 'undefined') {
    return undefined;
  }
  // Only poll when the CrazyGames SDK script tag is actually present in the document
  const hasScriptTag = Boolean(document.querySelector('script[src*="crazygames-sdk"]'));
  if (!hasScriptTag) return undefined;

  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 120));
    const sdk = getRawSdk();
    if (sdk) return sdk;
  }
  return getRawSdk();
}

/**
 * Safely initializes the CrazyGames HTML5 SDK v3.
 * Never throws or blocks startup when running outside CrazyGames (offline / standalone / adblock).
 */
export async function initializeCrazyGames(): Promise<boolean> {
  if (sdkInitialized && sdkEnvironment !== 'disabled') return true;
  if (sdkInitPromise) return sdkInitPromise;

  sdkInitPromise = (async () => {
    const sdk = await waitForCrazyGamesSdk(CRAZYGAMES_SCRIPT_WAIT_MS);
    if (!sdk || typeof sdk.init !== 'function') {
      sdkInitialized = false;
      sdkEnvironment = 'disabled';
      return false;
    }

    try {
      await withTimeout(sdk.init(), CRAZYGAMES_INIT_TIMEOUT_MS, 'CrazyGames.SDK.init');
      sdkEnvironment = normalizeEnvironment(sdk.environment);
      sdkInitialized = true;

      if (sdkEnvironment === 'disabled') {
        return false;
      }

      if (sdk.game?.settings) {
        applySdkSettings(sdk.game.settings);
      }
      if (sdk.game?.addSettingsChangeListener && !settingsListenerBound) {
        settingsListenerBound = (updated) => applySdkSettings(updated);
        sdk.game.addSettingsChangeListener(settingsListenerBound);
      }
      // Flush any loadingStart/loadingStop that happened before async SDK init finished
      if (!hasCompletedInitialLoad) {
        if (pendingLoadingStartBeforeInit) {
          cgLoadingStart();
          pendingLoadingStartBeforeInit = false;
        } else if (!loadingActive && sdk.game?.loadingStart && sdk.game?.loadingStop) {
          // Record crisp startup load handshake immediately if app is already interactive
          try {
            sdk.game.loadingStart();
            sdk.game.loadingStop();
            hasCompletedInitialLoad = true;
          } catch {
            // Non-fatal
          }
        }
      }
      console.info(`[CrazyGames SDK] ready (env=${sdkEnvironment})`);
      return true;
    } catch (err) {
      console.warn('CrazyGames SDK init skipped:', err);
      sdkInitialized = false;
      sdkEnvironment = 'disabled';
      return false;
    } finally {
      sdkInitPromise = null;
    }
  })();

  return sdkInitPromise;
}

/**
 * Signals CrazyGames loading screen start (deduplicated) with a 4.5s hard failsafe
 * so CrazyGames QA never records inflated load times if a user idles on intro/splash.
 */
export function cgLoadingStart(): void {
  if (loadingActive) return;
  const sdk = getRawSdk();
  if (!sdkInitialized || sdkEnvironment === 'disabled' || !sdk?.game?.loadingStart) {
    pendingLoadingStartBeforeInit = true;
    return;
  }
  try {
    sdk.game.loadingStart();
    loadingActive = true;
    pendingLoadingStartBeforeInit = false;
    if (loadingFailsafeTimer) clearTimeout(loadingFailsafeTimer);
    loadingFailsafeTimer = setTimeout(() => {
      loadingFailsafeTimer = null;
      cgLoadingStop();
    }, 4500);
  } catch {
    // Non-fatal
  }
}

/**
 * Signals CrazyGames loading screen complete (deduplicated).
 */
export function cgLoadingStop(): void {
  pendingLoadingStartBeforeInit = false;
  if (loadingFailsafeTimer) {
    clearTimeout(loadingFailsafeTimer);
    loadingFailsafeTimer = null;
  }
  if (!loadingActive) return;
  const sdk = getRawSdk();
  if (!sdkInitialized || sdkEnvironment === 'disabled' || !sdk?.game?.loadingStop) {
    loadingActive = false;
    hasCompletedInitialLoad = true;
    return;
  }
  try {
    sdk.game.loadingStop();
  } catch {
    // Non-fatal
  } finally {
    loadingActive = false;
    hasCompletedInitialLoad = true;
  }
}

/**
 * Signals active gameplay start/resume to CrazyGames (strictly deduplicated).
 */
export function cgGameplayStart(): void {
  if (gameplayActive || adInFlight) return;
  const sdk = getRawSdk();
  if (!sdkInitialized || sdkEnvironment === 'disabled' || !sdk?.game?.gameplayStart) return;
  try {
    sdk.game.gameplayStart();
    gameplayActive = true;
  } catch {
    // Non-fatal
  }
}

/**
 * Signals active gameplay pause/stop/gameover/lobby exit to CrazyGames (strictly deduplicated).
 */
export function cgGameplayStop(): void {
  if (!gameplayActive) return;
  const sdk = getRawSdk();
  if (!sdkInitialized || sdkEnvironment === 'disabled' || !sdk?.game?.gameplayStop) {
    gameplayActive = false;
    return;
  }
  try {
    sdk.game.gameplayStop();
  } catch {
    // Non-fatal
  } finally {
    gameplayActive = false;
  }
}

/**
 * Celebrates major wins or personal-best milestones on CrazyGames.
 */
export function cgHappytime(): void {
  const sdk = getRawSdk();
  if (!sdkInitialized || sdkEnvironment === 'disabled' || !sdk?.game?.happytime) return;
  try {
    sdk.game.happytime();
  } catch {
    // Non-fatal
  }
}

/**
 * Returns true when CrazyGames launched the player through Instant Multiplayer
 * so the game should open/create a private lobby directly.
 */
export function isCrazyGamesInstantMultiplayer(): boolean {
  const sdk = getRawSdk();
  if (!sdkInitialized || sdkEnvironment === 'disabled') return false;
  return Boolean(sdk?.game?.isInstantMultiplayer);
}

/**
 * Reads an invite parameter (e.g. `roomId`) from CrazyGames SDK or URL search params fallback.
 */
export function getCrazyGamesInviteParam(key: string): string | null {
  const sdk = getRawSdk();
  if (sdkInitialized && sdkEnvironment !== 'disabled' && typeof sdk?.game?.getInviteParam === 'function') {
    try {
      const value = sdk.game.getInviteParam(key);
      if (typeof value === 'string' && value.trim().length > 0) {
        return value.trim();
      }
    } catch {
      // Fall through to URL search params
    }
  }
  if (typeof window !== 'undefined' && window.location?.search) {
    try {
      const params = new URLSearchParams(window.location.search);
      const fromUrl = params.get(key);
      if (fromUrl && fromUrl.trim().length > 0) {
        return fromUrl.trim();
      }
    } catch {
      return null;
    }
  }
  return null;
}

/**
 * Generates a CrazyGames shareable invite link for a private lobby room,
 * falling back to the current page URL with query parameters outside CrazyGames.
 */
export function createCrazyGamesInviteLink(params: Record<string, string | number>): string {
  const sdk = getRawSdk();
  if (sdkInitialized && sdkEnvironment !== 'disabled' && typeof sdk?.game?.inviteLink === 'function') {
    try {
      const link = sdk.game.inviteLink(params);
      if (typeof link === 'string' && link.trim().length > 0) {
        return link.trim();
      }
    } catch {
      // Fall through to URL fallback
    }
  }
  if (typeof window !== 'undefined' && window.location?.href) {
    try {
      const url = new URL(window.location.href);
      for (const [k, v] of Object.entries(params)) {
        url.searchParams.set(k, String(v));
      }
      return url.toString();
    } catch {
      return '';
    }
  }
  return '';
}

/**
 * Updates CrazyGames SDK v3 multiplayer room state (`updateRoom({ roomId, isJoinable })`).
 * Falls back gracefully when unavailable in older environments.
 */
export function cgUpdateMultiplayerRoom(roomId: string | null, isJoinable: boolean): void {
  const sdk = getRawSdk();
  if (!sdkInitialized || sdkEnvironment === 'disabled') return;
  if (typeof sdk?.game?.updateRoom === 'function') {
    try {
      sdk.game.updateRoom({
        ...(roomId ? { roomId } : {}),
        isJoinable,
      });
    } catch {
      // Non-fatal
    }
  }
}

/**
 * Reads either `roomId` or `roomName` invite parameter from CrazyGames SDK / URL query string.
 */
export function getCrazyGamesInviteRoomCode(params?: Record<string, string | undefined>): string | null {
  if (params) {
    const direct = (params.roomId || params.roomName || '').trim();
    if (direct) return direct;
  }
  return getCrazyGamesInviteParam('roomId') || getCrazyGamesInviteParam('roomName');
}

/**
 * Shows the native CrazyGames overlay Invite button when hosting a private lobby.
 * Also reports room state via v3 `updateRoom({ roomId, isJoinable: true })`.
 */
export function showCrazyGamesInviteButton(params: Record<string, string | number>): string | null {
  const sdk = getRawSdk();
  if (!sdkInitialized || sdkEnvironment === 'disabled') {
    return null;
  }
  const roomId = typeof params.roomId === 'string' || typeof params.roomId === 'number' ? String(params.roomId) : null;
  if (roomId) {
    cgUpdateMultiplayerRoom(roomId, true);
  }
  if (typeof sdk?.game?.showInviteButton !== 'function') {
    return createCrazyGamesInviteLink(params) || null;
  }
  try {
    const link = sdk.game.showInviteButton(params);
    return typeof link === 'string' && link.trim().length > 0 ? link.trim() : null;
  } catch {
    return null;
  }
}

/**
 * Hides the native CrazyGames overlay Invite button when leaving or starting the lobby.
 * Also marks room non-joinable via v3 `updateRoom({ isJoinable: false })`.
 */
export function hideCrazyGamesInviteButton(): void {
  const sdk = getRawSdk();
  if (!sdkInitialized || sdkEnvironment === 'disabled') {
    return;
  }
  cgUpdateMultiplayerRoom(null, false);
  if (typeof sdk?.game?.hideInviteButton !== 'function') {
    return;
  }
  try {
    sdk.game.hideInviteButton();
  } catch {
    // Non-fatal
  }
}

/**
 * Subscribes to CrazyGames join-room events when a player clicks an invite link while the game is already loaded.
 */
export function addCrazyGamesJoinRoomListener(
  listener: (inviteParams: Record<string, string>) => void,
): () => void {
  const sdk = getRawSdk();
  if (
    !sdkInitialized ||
    sdkEnvironment === 'disabled' ||
    typeof sdk?.game?.addJoinRoomListener !== 'function'
  ) {
    return () => {};
  }
  try {
    sdk.game.addJoinRoomListener(listener);
  } catch {
    return () => {};
  }
  return () => {
    try {
      sdk.game?.removeJoinRoomListener?.(listener);
    } catch {
      // Non-fatal
    }
  };
}

/**
 * Reads a persisted save string from CrazyGames Data Module (`SDK.data`) when active.
 */
export function cgDataGetItem(key: string): string | null {
  const sdk = getRawSdk();
  if (!sdkInitialized || sdkEnvironment === 'disabled' || typeof sdk?.data?.getItem !== 'function') {
    return null;
  }
  try {
    const val = sdk.data.getItem(key);
    return typeof val === 'string' && val.length > 0 ? val : null;
  } catch {
    return null;
  }
}

/**
 * Mirrors a persisted save string into CrazyGames Data Module (`SDK.data`) when active.
 */
export function cgDataSetItem(key: string, value: string): boolean {
  const sdk = getRawSdk();
  if (!sdkInitialized || sdkEnvironment === 'disabled' || typeof sdk?.data?.setItem !== 'function') {
    return false;
  }
  try {
    sdk.data.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/**
 * Removes a persisted key from CrazyGames Data Module (`SDK.data`) when active.
 */
export function cgDataRemoveItem(key: string): void {
  const sdk = getRawSdk();
  if (!sdkInitialized || sdkEnvironment === 'disabled' || typeof sdk?.data?.removeItem !== 'function') {
    return;
  }
  try {
    sdk.data.removeItem(key);
  } catch {
    // Non-fatal
  }
}

function runCrazyGamesAd(type: 'midgame' | 'rewarded'): Promise<CrazyGamesAdOutcome> {
  return new Promise<CrazyGamesAdOutcome>((resolve) => {
    const sdk = getRawSdk();
    if (!sdkInitialized || sdkEnvironment === 'disabled' || !sdk?.ad?.requestAd) {
      resolve({ status: 'unavailable', provider: 'none' });
      return;
    }
    if (adInFlight) {
      resolve({ status: 'skipped', provider: 'crazygames' });
      return;
    }

    adInFlight = true;
    let settled = false;
    const wasGameplayActive = gameplayActive;

    const finish = (outcome: CrazyGamesAdOutcome) => {
      if (settled) return;
      settled = true;
      clearTimeout(safetyTimer);
      adInFlight = false;
      hooks.onPlatformMuteChange?.(platformMuteAudio);
      hooks.onAdPause?.(false);
      if (wasGameplayActive && type === 'rewarded') {
        cgGameplayStart();
      }
      resolve(outcome);
    };

    const safetyTimer = setTimeout(() => {
      finish({
        status: 'error',
        provider: 'crazygames',
        errorCode: 'timeout',
        errorMessage: 'Ad timed out before completing.',
      });
    }, CRAZYGAMES_AD_SAFETY_TIMEOUT_MS);

    try {
      console.info(`[CrazyGames SDK] requesting ${type} ad (env=${sdkEnvironment})`);
      sdk.ad.requestAd(type, {
        adStarted: () => {
          console.info(`[CrazyGames SDK] ${type} adStarted`);
          // CrazyGames mandatory rule: mute audio & pause gameplay during every ad
          cgGameplayStop();
          hooks.onAdPause?.(true);
          hooks.onPlatformMuteChange?.(true);
        },
        adFinished: () => {
          console.info(`[CrazyGames SDK] ${type} adFinished`);
          finish({
            status: type === 'rewarded' ? 'rewarded' : 'shown',
            provider: 'crazygames',
          });
        },
        adError: (error) => {
          console.info(`[CrazyGames SDK] ${type} adError`, error);
          finish({
            status: 'error',
            provider: 'crazygames',
            errorCode: error?.code,
            errorMessage: error?.message ?? 'Ad could not be loaded.',
          });
        },
      });
    } catch (err) {
      finish({
        status: 'error',
        provider: 'crazygames',
        errorMessage: err instanceof Error ? err.message : 'Unable to request CrazyGames ad.',
      });
    }
  });
}

/**
 * Displays a CrazyGames Rewarded Video Ad.
 * Reward is strictly granted ONLY when `status === 'rewarded'` (`adFinished` fired).
 */
export async function showCrazyGamesRewardedAd(): Promise<CrazyGamesAdOutcome> {
  if (!sdkInitialized) {
    await initializeCrazyGames();
  }
  if (!isCrazyGamesSdkReady()) {
    return { status: 'unavailable', provider: 'none' };
  }
  return runCrazyGamesAd('rewarded');
}

/**
 * Displays a CrazyGames Midgame Video Ad only at natural post-match breaks.
 * Skips the player's very first match to follow CrazyGames onboarding guidelines.
 */
export async function maybeShowCrazyGamesMidgameAd(): Promise<CrazyGamesAdOutcome> {
  completedMatchesSinceMidgame += 1;
  if (completedMatchesSinceMidgame < MIDGAME_MATCH_CADENCE) {
    return { status: 'skipped', provider: isCrazyGamesSdkReady() ? 'crazygames' : 'none' };
  }
  completedMatchesSinceMidgame = 0;

  if (!sdkInitialized) {
    await initializeCrazyGames();
  }
  if (!isCrazyGamesSdkReady()) {
    return { status: 'unavailable', provider: 'none' };
  }
  return runCrazyGamesAd('midgame');
}

export function isGameplayActiveForTest(): boolean {
  return gameplayActive;
}

export function setCrazyGamesSdkProviderForTest(
  provider: (() => CrazyGamesRawSDK | undefined) | null,
): void {
  customSdkProviderForTest = provider;
}

export function resetCrazyGamesForTest(): void {
  if (loadingFailsafeTimer) {
    clearTimeout(loadingFailsafeTimer);
    loadingFailsafeTimer = null;
  }
  sdkInitPromise = null;
  sdkInitialized = false;
  sdkEnvironment = 'unknown';
  gameplayActive = false;
  loadingActive = false;
  pendingLoadingStartBeforeInit = false;
  hasCompletedInitialLoad = false;
  adInFlight = false;
  completedMatchesSinceMidgame = 0;
  platformMuteAudio = false;
  platformDisableChat = false;
  hooks = {};
  settingsListenerBound = null;
  settingsSubscribers.clear();
  customSdkProviderForTest = null;
}
