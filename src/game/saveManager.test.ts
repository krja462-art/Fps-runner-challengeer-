import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultSaveData } from './economy';
import {
  flushPendingSave,
  getSaveStorageKey,
  GUEST_SAVE_KEY,
  loadPlayerSave,
  mergeGuestIntoUserSave,
  resetSaveManagerForTest,
  savePlayerSaveImmediate,
  scheduleThrottledCoinSave,
  type StorageLike,
} from './saveManager';

function makeMemoryStorage(): StorageLike & { data: Record<string, string> } {
  const data: Record<string, string> = {};
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => {
      data[k] = v;
    },
  };
}

test('getSaveStorageKey namespaces CrazyGames, Google, and guest saves properly', () => {
  assert.equal(getSaveStorageKey({ provider: 'crazygames', userId: 'cg-42' }), 'game_save_cg_cg-42');
  assert.equal(getSaveStorageKey({ provider: 'google', userId: 'g_100' }), 'game_save_google_g_100');
  assert.equal(getSaveStorageKey({ provider: 'guest' }), GUEST_SAVE_KEY);
});

test('mergeGuestIntoUserSave keeps max highScore, migrates coins once without duplication, and picks latest settings', () => {
  const guest = {
    coins: 600,
    highScore: 1400,
    settings: { sound: false, music: true, difficulty: 'hard' },
    updatedAt: 2000,
  };
  const user = {
    coins: 300,
    highScore: 900,
    settings: { sound: true, music: true, difficulty: 'easy' },
    updatedAt: 1000,
  };

  const first = mergeGuestIntoUserSave(guest, user, 3000);
  assert.equal(first.migrated, true);
  assert.equal(first.merged.highScore, 1400);
  assert.equal(first.merged.coins, 600);
  assert.equal(first.merged.settings.sound, false);
  assert.equal(first.merged.settings.difficulty, 'hard');
  assert.equal(first.merged.migrated, true);

  // Repeated login with same guest save MUST NOT overwrite user coins that were spent later
  const userAfterSpending = {
    ...first.merged,
    coins: 120,
    settings: { sound: true, music: false, difficulty: 'medium' },
    updatedAt: 5000,
  };
  const second = mergeGuestIntoUserSave(guest, userAfterSpending, 6000);
  assert.equal(second.migrated, false);
  assert.equal(second.merged.coins, 120);
  assert.equal(second.merged.highScore, 1400);
  assert.equal(second.merged.settings.music, false);
  assert.equal(second.merged.settings.difficulty, 'medium');
});

test('loadPlayerSave prefers CrazyGames Cloud Data and falls back cleanly to namespaced localStorage and guest', () => {
  resetSaveManagerForTest();
  const storage = makeMemoryStorage();
  const cgStore: Record<string, string> = {};
  const defaults = createDefaultSaveData();

  // Save guest progress first
  savePlayerSaveImmediate(
    { provider: 'guest' },
    { ...defaults, coins: 450, highScore: 2200 },
    { storage, useCrazyGamesData: false, updatedAt: 1500 },
  );

  // Cloud data for CrazyGames user exists with lower highScore but higher coins
  cgStore['game_save_cg_user77'] = JSON.stringify({
    coins: 900,
    highScore: 1800,
    settings: { sound: true, music: false, difficulty: 'medium' },
    updatedAt: 2000,
    save: { ...defaults, coins: 900, highScore: 1800 },
  });

  const loaded = loadPlayerSave({
    identity: { provider: 'crazygames', userId: 'user77' },
    fallbackSave: defaults,
    storage,
    useCrazyGamesData: true,
    readCgItem: (k) => cgStore[k] ?? null,
    writeCgItem: (k, v) => {
      cgStore[k] = v;
      return true;
    },
    nowMs: 2500,
  });

  assert.equal(loaded.source, 'crazygames_cloud_data');
  assert.equal(loaded.migratedFromGuest, true);
  assert.equal(loaded.state.coins, 900);
  assert.equal(loaded.state.highScore, 2200);
  assert.equal(loaded.state.settings.music, false);

  // Fallback when CrazyGames Cloud Data returns null
  const localOnly = loadPlayerSave({
    identity: { provider: 'crazygames', userId: 'user77' },
    fallbackSave: defaults,
    storage,
    useCrazyGamesData: true,
    readCgItem: () => null,
    writeCgItem: () => false,
  });
  assert.equal(localOnly.source, 'user_local_storage');
  assert.equal(localOnly.state.highScore, 2200);
});

test('scheduleThrottledCoinSave writes max once per 2s and flushPendingSave persists immediately', () => {
  resetSaveManagerForTest();
  const storage = makeMemoryStorage();
  const writes: string[] = [];
  const defaults = createDefaultSaveData();
  const identity = { provider: 'crazygames' as const, userId: 'throttle_u1' };

  const write1 = scheduleThrottledCoinSave(
    identity,
    { ...defaults, coins: 10 },
    {
      throttleMs: 2000,
      nowMs: 1000,
      storage,
      useCrazyGamesData: true,
      writeCgItem: (k) => {
        writes.push(k);
        return true;
      },
    },
  );
  assert.equal(write1, true);
  assert.equal(writes.length, 1);

  const write2 = scheduleThrottledCoinSave(
    identity,
    { ...defaults, coins: 20 },
    {
      throttleMs: 2000,
      nowMs: 1500,
      storage,
      useCrazyGamesData: true,
      writeCgItem: (k) => {
        writes.push(k);
        return true;
      },
    },
  );
  assert.equal(write2, false);
  assert.equal(writes.length, 1);

  const flushed = flushPendingSave({
    storage,
    useCrazyGamesData: true,
    writeCgItem: (k) => {
      writes.push(k);
      return true;
    },
  });
  assert.equal(flushed, true);
  assert.equal(writes.length, 2);

  const savedRaw = JSON.parse(storage.data['game_save_cg_throttle_u1']);
  assert.equal(savedRaw.coins, 20);
  resetSaveManagerForTest();
});
