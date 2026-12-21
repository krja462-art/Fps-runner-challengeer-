import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MIDGAME_MATCH_CADENCE,
  cgGameplayStart,
  cgGameplayStop,
  cgHappytime,
  cgLoadingStart,
  cgLoadingStop,
  getCrazyGamesEnvironment,
  getCrazyGamesSettings,
  initializeCrazyGames,
  isCrazyGamesSdkReady,
  maybeShowCrazyGamesMidgameAd,
  resetCrazyGamesForTest,
  setCrazyGamesLifecycleHooks,
  setCrazyGamesSdkProviderForTest,
  showCrazyGamesRewardedAd,
  type CrazyGamesAdCallbacks,
  type CrazyGamesRawSDK,
} from './crazyGamesService';

test('CrazyGames SDK degrades cleanly when running outside CrazyGames', async () => {
  resetCrazyGamesForTest();
  setCrazyGamesSdkProviderForTest(() => undefined);

  const ok = await initializeCrazyGames();
  assert.equal(ok, false);
  assert.equal(isCrazyGamesSdkReady(), false);
  assert.equal(getCrazyGamesEnvironment(), 'disabled');

  const rewarded = await showCrazyGamesRewardedAd();
  assert.equal(rewarded.status, 'unavailable');
  assert.equal(rewarded.provider, 'none');

  cgLoadingStart();
  cgLoadingStop();
  cgGameplayStart();
  cgGameplayStop();
  cgHappytime();
});

test('CrazyGames SDK deduplicates lifecycle calls and enforces muteAudio/disableChat settings', async () => {
  resetCrazyGamesForTest();
  const events: string[] = [];
  const settingsListeners: Array<(s: { muteAudio?: boolean; disableChat?: boolean }) => void> = [];
  const muteHistory: boolean[] = [];
  const chatHistory: boolean[] = [];

  const mockSdk: CrazyGamesRawSDK = {
    environment: 'crazygames',
    init: async () => {
      events.push('init');
    },
    game: {
      settings: { muteAudio: true, disableChat: false },
      loadingStart: () => events.push('loadingStart'),
      loadingStop: () => events.push('loadingStop'),
      gameplayStart: () => events.push('gameplayStart'),
      gameplayStop: () => events.push('gameplayStop'),
      happytime: () => events.push('happytime'),
      addSettingsChangeListener: (cb) => {
        settingsListeners.push(cb);
      },
    },
  };

  setCrazyGamesSdkProviderForTest(() => mockSdk);
  setCrazyGamesLifecycleHooks({
    onPlatformMuteChange: (m) => muteHistory.push(m),
    onDisableChatChange: (d) => chatHistory.push(d),
  });

  const ok = await initializeCrazyGames();
  assert.equal(ok, true);
  assert.equal(isCrazyGamesSdkReady(), true);
  assert.deepEqual(getCrazyGamesSettings(), { muteAudio: true, disableChat: false });
  assert.equal(muteHistory.at(-1), true);

  // Live settings change from CrazyGames portal
  settingsListeners.forEach((cb) => cb({ muteAudio: false, disableChat: true }));
  assert.deepEqual(getCrazyGamesSettings(), { muteAudio: false, disableChat: true });
  assert.equal(muteHistory.at(-1), false);
  assert.equal(chatHistory.at(-1), true);

  // Deduplicated lifecycle events
  cgLoadingStart();
  cgLoadingStart();
  cgLoadingStop();
  cgLoadingStop();
  cgGameplayStart();
  cgGameplayStart();
  cgGameplayStop();
  cgGameplayStop();
  cgHappytime();

  assert.deepEqual(events, [
    'init',
    'loadingStart',
    'loadingStop',
    'gameplayStart',
    'gameplayStop',
    'happytime',
  ]);
});

test('CrazyGames rewarded ad mutes audio during ad, rewards only on adFinished, and never rewards on adError', async () => {
  resetCrazyGamesForTest();
  let capturedCallbacks: CrazyGamesAdCallbacks | null = null;
  let shouldError = false;
  const muteStates: boolean[] = [];
  const pauseStates: boolean[] = [];

  const mockSdk: CrazyGamesRawSDK = {
    environment: 'crazygames',
    init: async () => {},
    game: {
      settings: { muteAudio: false, disableChat: false },
      gameplayStart: () => {},
      gameplayStop: () => {},
    },
    ad: {
      requestAd: (_type, cbs) => {
        capturedCallbacks = cbs;
        cbs.adStarted?.();
        if (shouldError) {
          cbs.adError?.({ code: 'adblock', message: 'Ad blocker detected' });
        } else {
          cbs.adFinished?.();
        }
      },
    },
  };

  setCrazyGamesSdkProviderForTest(() => mockSdk);
  setCrazyGamesLifecycleHooks({
    onPlatformMuteChange: (m) => muteStates.push(m),
    onAdPause: (p) => pauseStates.push(p),
  });
  await initializeCrazyGames();
  muteStates.length = 0;
  pauseStates.length = 0;

  const success = await showCrazyGamesRewardedAd();
  assert.ok(capturedCallbacks);
  assert.equal(success.status, 'rewarded');
  assert.equal(success.provider, 'crazygames');
  assert.deepEqual(muteStates, [true, false]);
  assert.deepEqual(pauseStates, [true, false]);

  shouldError = true;
  muteStates.length = 0;
  pauseStates.length = 0;
  const failed = await showCrazyGamesRewardedAd();
  assert.equal(failed.status, 'error');
  assert.equal(failed.errorCode, 'adblock');
  assert.deepEqual(muteStates, [true, false]);
  assert.deepEqual(pauseStates, [true, false]);

  // Midgame cadence skips before reaching threshold
  shouldError = false;
  for (let i = 0; i < MIDGAME_MATCH_CADENCE - 1; i++) {
    const skipped = await maybeShowCrazyGamesMidgameAd();
    assert.equal(skipped.status, 'skipped');
  }
  const shown = await maybeShowCrazyGamesMidgameAd();
  assert.equal(shown.status, 'shown');
});
