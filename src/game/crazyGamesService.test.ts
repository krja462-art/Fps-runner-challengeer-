import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MIDGAME_MATCH_CADENCE,
  addCrazyGamesJoinRoomListener,
  cgDataGetItem,
  cgDataRemoveItem,
  cgDataSetItem,
  cgGameplayStart,
  cgGameplayStop,
  cgHappytime,
  cgLoadingStart,
  cgLoadingStop,
  cgUpdateMultiplayerRoom,
  createCrazyGamesInviteLink,
  getCrazyGamesEnvironment,
  getCrazyGamesInviteParam,
  getCrazyGamesInviteRoomCode,
  getCrazyGamesSettings,
  hideCrazyGamesInviteButton,
  initializeCrazyGames,
  isCrazyGamesHosted,
  isCrazyGamesInstantMultiplayer,
  isCrazyGamesSdkReady,
  maybeShowCrazyGamesMidgameAd,
  resetCrazyGamesForTest,
  setCrazyGamesLifecycleHooks,
  setCrazyGamesSdkProviderForTest,
  showCrazyGamesInviteButton,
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

  // Deduplicated lifecycle events (init auto-completed initial load handshake cleanly)
  assert.ok(events.includes('init'));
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

  // Midgame ad fires reliably on completed match cadence (1 = QA-ready; CrazyGames backend rate-limits production)
  shouldError = false;
  for (let i = 0; i < MIDGAME_MATCH_CADENCE - 1; i++) {
    const skipped = await maybeShowCrazyGamesMidgameAd();
    assert.equal(skipped.status, 'skipped');
  }
  const shown = await maybeShowCrazyGamesMidgameAd();
  assert.equal(shown.status, 'shown');
  assert.equal(shown.provider, 'crazygames');
});

test('CrazyGames multiplayer invite APIs support instant multiplayer, invite links, invite button, and joinRoom listener', async () => {
  resetCrazyGamesForTest();
  const calls: string[] = [];
  const joinListeners: Array<(params: Record<string, string>) => void> = [];

  const mockSdk: CrazyGamesRawSDK = {
    environment: 'crazygames',
    init: async () => {},
    game: {
      isInstantMultiplayer: true,
      inviteLink: (params) => {
        calls.push(`inviteLink:${params.roomId}`);
        return `https://www.crazygames.com/game/rgm?roomId=${params.roomId}`;
      },
      getInviteParam: (key) => (key === 'roomId' ? 'RGM777' : null),
      showInviteButton: (params) => {
        calls.push(`showInviteButton:${params.roomId}`);
        return `https://www.crazygames.com/game/rgm?roomId=${params.roomId}`;
      },
      hideInviteButton: () => {
        calls.push('hideInviteButton');
      },
      updateRoom: (params) => {
        calls.push(`updateRoom:${params.roomId ?? 'none'}:${String(params.isJoinable)}`);
      },
      addJoinRoomListener: (cb) => {
        joinListeners.push(cb);
      },
      removeJoinRoomListener: (cb) => {
        const idx = joinListeners.indexOf(cb);
        if (idx >= 0) joinListeners.splice(idx, 1);
      },
    },
  };

  setCrazyGamesSdkProviderForTest(() => mockSdk);
  await initializeCrazyGames();

  assert.equal(isCrazyGamesInstantMultiplayer(), true);
  assert.equal(getCrazyGamesInviteParam('roomId'), 'RGM777');
  assert.equal(getCrazyGamesInviteRoomCode({ roomName: 'RGM555' }), 'RGM555');
  assert.equal(
    createCrazyGamesInviteLink({ roomId: 'RGM492' }),
    'https://www.crazygames.com/game/rgm?roomId=RGM492',
  );
  assert.equal(
    showCrazyGamesInviteButton({ roomId: 'RGM492' }),
    'https://www.crazygames.com/game/rgm?roomId=RGM492',
  );
  cgUpdateMultiplayerRoom('RGM492', false);
  hideCrazyGamesInviteButton();

  const received: string[] = [];
  const unsubscribe = addCrazyGamesJoinRoomListener((params) => {
    received.push(params.roomId);
  });
  joinListeners.forEach((cb) => cb({ roomId: 'RGM888' }));
  unsubscribe();
  joinListeners.forEach((cb) => cb({ roomId: 'RGM999' }));

  assert.deepEqual(received, ['RGM888']);
  assert.deepEqual(calls, [
    'inviteLink:RGM492',
    'updateRoom:RGM492:true',
    'showInviteButton:RGM492',
    'updateRoom:RGM492:false',
    'updateRoom:none:false',
    'hideInviteButton',
  ]);
});

test('CrazyGames Data Module persists, reads, and removes guest save data safely', async () => {
  resetCrazyGamesForTest();
  const store = new Map<string, string>();
  const mockSdk: CrazyGamesRawSDK = {
    environment: 'crazygames',
    init: async () => {},
    data: {
      getItem: (k) => store.get(k) ?? null,
      setItem: (k, v) => {
        store.set(k, v);
      },
      removeItem: (k) => {
        store.delete(k);
      },
    },
  };

  setCrazyGamesSdkProviderForTest(() => mockSdk);
  assert.equal(cgDataSetItem('rgm_save', '{"coins":500}'), false);
  await initializeCrazyGames();

  assert.equal(cgDataSetItem('rgm_save', '{"coins":500}'), true);
  assert.equal(cgDataGetItem('rgm_save'), '{"coins":500}');
  cgDataRemoveItem('rgm_save');
  assert.equal(cgDataGetItem('rgm_save'), null);
});

test('isCrazyGamesHosted returns true in crazygames environment and false outside', async () => {
  resetCrazyGamesForTest();
  setCrazyGamesSdkProviderForTest(() => undefined);
  assert.equal(isCrazyGamesHosted(), false);

  setCrazyGamesSdkProviderForTest(() => ({
    environment: 'local',
    init: async () => {},
  }));
  await initializeCrazyGames();
  assert.equal(isCrazyGamesHosted(), false);

  resetCrazyGamesForTest();
  setCrazyGamesSdkProviderForTest(() => ({
    environment: 'crazygames',
    init: async () => {},
  }));
  await initializeCrazyGames();
  assert.equal(isCrazyGamesHosted(), true);
});

