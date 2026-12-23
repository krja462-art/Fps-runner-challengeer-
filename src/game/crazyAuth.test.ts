import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resetCrazyGamesForTest,
  setCrazyGamesSdkProviderForTest,
  type CrazyGamesRawSDK,
} from './crazyGamesService';
import {
  getCrazyGamesUser,
  getCrazyGamesUserToken,
  initCrazyGamesAuth,
  isInsideCrazyGames,
  normalizeCrazyGamesUser,
  resetCrazyGamesAuthForTest,
  showCrazyGamesAuthPrompt,
} from './crazyAuth';

function makeMockSdk(overrides: Partial<CrazyGamesRawSDK> = {}): CrazyGamesRawSDK {
  return {
    environment: 'crazygames',
    init: async () => {},
    game: {},
    ad: { requestAd: () => {} },
    data: {
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {},
    },
    user: {
      isUserAccountAvailable: true,
      getUser: async () => ({
        userId: 'cg_12345',
        username: 'NeonRider',
        profilePictureUrl: 'https://images.crazygames.com/avatars/neon.png',
      }),
      showAuthPrompt: async () => ({
        id: 'cg_999',
        username: 'PromptHero',
        profilePictureUrl: 'https://images.crazygames.com/avatars/hero.png',
      }),
      getUserToken: async () => 'jwt.mock.token',
    },
    ...overrides,
  };
}

test('normalizeCrazyGamesUser supports userId/id and drops unsafe avatar URLs', () => {
  const fromUserId = normalizeCrazyGamesUser({
    userId: 'u_abc',
    username: 'Alpha',
    profilePictureUrl: 'https://cdn.crazygames.com/a.png',
  });
  assert.deepEqual(fromUserId, {
    userId: 'u_abc',
    username: 'Alpha',
    profilePictureUrl: 'https://cdn.crazygames.com/a.png',
  });

  const fromId = normalizeCrazyGamesUser({
    id: 'id_xyz',
    username: 'Beta',
    profilePictureUrl: 'javascript:alert(1)',
  });
  assert.deepEqual(fromId, {
    userId: 'id_xyz',
    username: 'Beta',
    profilePictureUrl: '',
  });

  assert.equal(normalizeCrazyGamesUser(null), null);
});

test('crazyAuth detects CrazyGames SDK, loads profile, prompts auth, and returns token', async () => {
  resetCrazyGamesForTest();
  resetCrazyGamesAuthForTest();
  setCrazyGamesSdkProviderForTest(() => makeMockSdk());

  assert.equal(isInsideCrazyGames(), true);
  const user = await initCrazyGamesAuth();
  assert.deepEqual(user, {
    userId: 'cg_12345',
    username: 'NeonRider',
    profilePictureUrl: 'https://images.crazygames.com/avatars/neon.png',
  });

  const token = await getCrazyGamesUserToken();
  assert.equal(token, 'jwt.mock.token');

  const prompted = await showCrazyGamesAuthPrompt();
  assert.equal(prompted?.userId, 'cg_999');
  assert.equal(prompted?.username, 'PromptHero');

  resetCrazyGamesAuthForTest();
  resetCrazyGamesForTest();
});

test('crazyAuth falls back safely to guest when SDK is missing or throws', async () => {
  resetCrazyGamesForTest();
  resetCrazyGamesAuthForTest();
  setCrazyGamesSdkProviderForTest(() => undefined);

  assert.equal(isInsideCrazyGames(), false);
  assert.equal(await initCrazyGamesAuth(), null);
  assert.equal(await getCrazyGamesUser(), null);
  assert.equal(await showCrazyGamesAuthPrompt(), null);
  assert.equal(await getCrazyGamesUserToken(), null);

  setCrazyGamesSdkProviderForTest(() =>
    makeMockSdk({
      user: {
        isUserAccountAvailable: true,
        getUser: async () => {
          throw new Error('blocked');
        },
        showAuthPrompt: async () => {
          throw new Error('cancelled');
        },
        getUserToken: async () => {
          throw new Error('no token');
        },
      },
    }),
  );

  assert.equal(await getCrazyGamesUser(), null);
  assert.equal(await showCrazyGamesAuthPrompt(), null);
  assert.equal(await getCrazyGamesUserToken(), null);

  resetCrazyGamesAuthForTest();
  resetCrazyGamesForTest();
});
