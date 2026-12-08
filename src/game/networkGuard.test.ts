import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAdaptiveSyncIntervalMs,
  isSlowNetworkConnection,
  shouldSuspendLobbyNetworkSync,
} from './networkGuard';

test('shouldSuspendLobbyNetworkSync suspends lobby Firestore listeners only during active gameplay', () => {
  assert.equal(shouldSuspendLobbyNetworkSync('playing'), true);
  assert.equal(shouldSuspendLobbyNetworkSync('title'), false);
  assert.equal(shouldSuspendLobbyNetworkSync('matchmaking'), false);
  assert.equal(shouldSuspendLobbyNetworkSync('gameover'), false);
  assert.equal(shouldSuspendLobbyNetworkSync('paused'), false);
});

test('isSlowNetworkConnection detects constrained cellular/high-RTT links accurately', () => {
  assert.equal(isSlowNetworkConnection(null), false);
  assert.equal(isSlowNetworkConnection({ effectiveType: '4g', rtt: 80, downlink: 12 }), false);
  assert.equal(isSlowNetworkConnection({ effectiveType: '2g', rtt: 400 }), true);
  assert.equal(isSlowNetworkConnection({ effectiveType: '3g', rtt: 220 }), true);
  assert.equal(isSlowNetworkConnection({ effectiveType: '4g', rtt: 500 }), true);
  assert.equal(isSlowNetworkConnection({ effectiveType: '4g', saveData: true }), true);
  assert.equal(isSlowNetworkConnection({ effectiveType: '4g', downlink: 0.7 }), true);
});

test('computeAdaptiveSyncIntervalMs pauses writes offline and backs off cleanly on slow links', () => {
  assert.equal(
    computeAdaptiveSyncIntervalMs({
      isOnline: false,
      isSlowConnection: false,
      lastWriteDurationMs: 120,
      consecutiveFailures: 0,
    }),
    Number.POSITIVE_INFINITY,
  );

  assert.equal(
    computeAdaptiveSyncIntervalMs({
      isOnline: true,
      isSlowConnection: false,
      lastWriteDurationMs: 180,
      consecutiveFailures: 0,
    }),
    1800,
  );

  assert.equal(
    computeAdaptiveSyncIntervalMs({
      isOnline: true,
      isSlowConnection: true,
      lastWriteDurationMs: 250,
      consecutiveFailures: 0,
    }),
    3400,
  );

  assert.ok(
    computeAdaptiveSyncIntervalMs({
      isOnline: true,
      isSlowConnection: false,
      lastWriteDurationMs: 1850,
      consecutiveFailures: 2,
    }) >= 6000,
  );
});
