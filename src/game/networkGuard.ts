import type { GameState } from './types';

export interface NetworkConnectionLike {
  effectiveType?: string;
  rtt?: number;
  downlink?: number;
  saveData?: boolean;
}

export interface AdaptiveSyncParams {
  isOnline: boolean;
  isSlowConnection: boolean;
  lastWriteDurationMs: number;
  consecutiveFailures: number;
}

/**
 * Suspends non-essential lobby cloud listeners (global chat, invite rooms,
 * daily leaderboard snapshots) while the player is actively inside 3D gameplay.
 * This ensures slow/flaky networks and Firestore reconnect bursts never trigger
 * React re-renders or WebGL frame stutters during active runs.
 */
export function shouldSuspendLobbyNetworkSync(gameState: GameState): boolean {
  return gameState === 'playing';
}

export function isBrowserOffline(): boolean {
  if (typeof navigator === 'undefined') return false;
  return navigator.onLine === false;
}

export function getRuntimeNetworkConnection(): NetworkConnectionLike | null {
  if (typeof navigator === 'undefined') return null;
  const nav = navigator as Navigator & {
    connection?: NetworkConnectionLike;
    mozConnection?: NetworkConnectionLike;
    webkitConnection?: NetworkConnectionLike;
  };
  return nav.connection ?? nav.mozConnection ?? nav.webkitConnection ?? null;
}

export function isSlowNetworkConnection(
  conn: NetworkConnectionLike | null = getRuntimeNetworkConnection(),
): boolean {
  if (!conn) return false;
  if (conn.saveData) return true;
  if (
    conn.effectiveType === 'slow-2g' ||
    conn.effectiveType === '2g' ||
    conn.effectiveType === '3g'
  ) {
    return true;
  }
  if (typeof conn.rtt === 'number' && Number.isFinite(conn.rtt) && conn.rtt >= 350) {
    return true;
  }
  if (
    typeof conn.downlink === 'number' &&
    Number.isFinite(conn.downlink) &&
    conn.downlink > 0 &&
    conn.downlink < 1.2
  ) {
    return true;
  }
  return false;
}

/**
 * Computes a non-blocking adaptive sync interval for active multiplayer progress
 * writes so slow or unstable connections gracefully back off instead of stacking
 * in-flight network promises and causing GC/main-thread stutter.
 */
export function computeAdaptiveSyncIntervalMs(params: AdaptiveSyncParams): number {
  if (!params.isOnline) {
    return Number.POSITIVE_INFINITY;
  }

  const failures = Math.max(0, Math.floor(params.consecutiveFailures || 0));
  const lastMs = Math.max(0, Number.isFinite(params.lastWriteDurationMs) ? params.lastWriteDurationMs : 0);

  let intervalMs = params.isSlowConnection ? 3400 : 1800;

  if (lastMs >= 1600) {
    intervalMs = Math.max(intervalMs, 4600);
  } else if (lastMs >= 900) {
    intervalMs = Math.max(intervalMs, 3200);
  }

  if (failures > 0) {
    intervalMs = Math.min(8000, intervalMs + failures * 1500);
  }

  return intervalMs;
}
