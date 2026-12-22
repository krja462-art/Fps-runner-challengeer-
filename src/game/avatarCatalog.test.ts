import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  AVATAR_FRAMES,
  AVATAR_ITEMS,
  DEFAULT_AVATAR_FRAME_ID,
  DEFAULT_AVATAR_ID,
  getAvatarFrameConfig,
  getAvatarItemConfig,
  WELCOME_GIFT_AVATAR_ID,
  WELCOME_GIFT_FRAME_ID,
} from './avatarCatalog';
import {
  createDefaultSaveData,
  purchaseOrEquipAvatar,
  purchaseOrEquipAvatarFrame,
} from './economy';

test('avatar catalog defines 90 unique professional avatars with valid disk assets and costs', () => {
  assert.equal(AVATAR_ITEMS.length, 90);
  const ids = new Set(AVATAR_ITEMS.map((a) => a.id));
  assert.equal(ids.size, 90);
  assert.equal(AVATAR_ITEMS[0].id, DEFAULT_AVATAR_ID);
  assert.equal(AVATAR_ITEMS[0].cost, 0);
  assert.ok(ids.has(WELCOME_GIFT_AVATAR_ID), 'Welcome gift avatar must exist in catalog');

  const publicDir = path.join(process.cwd(), 'public');
  for (const item of AVATAR_ITEMS) {
    assert.ok(item.imageUrl.startsWith('./assets/avatars/avatar_'));
    assert.ok(item.imageUrl.endsWith('.jpg') || item.imageUrl.endsWith('.svg'));
    assert.ok(item.name.length > 2);
    assert.ok(item.cost >= 0);
    const absPath = path.join(publicDir, item.imageUrl.replace(/^\//, ''));
    assert.ok(fs.existsSync(absPath), `Missing avatar portrait asset on disk: ${item.imageUrl}`);
  }
  assert.equal(getAvatarItemConfig('unknown_id').id, DEFAULT_AVATAR_ID);
});

test('avatar frame catalog defines 90 unique bespoke vector frames with distinct motifs', () => {
  assert.equal(AVATAR_FRAMES.length, 90);
  const ids = new Set(AVATAR_FRAMES.map((f) => f.id));
  const motifs = new Set(AVATAR_FRAMES.map((f) => f.motif));
  assert.equal(ids.size, 90);
  assert.equal(motifs.size, 90);
  assert.equal(AVATAR_FRAMES[0].id, DEFAULT_AVATAR_FRAME_ID);
  assert.equal(AVATAR_FRAMES[0].cost, 0);
  assert.ok(ids.has(WELCOME_GIFT_FRAME_ID), 'Welcome gift frame must exist in catalog');
  assert.equal(getAvatarFrameConfig('unknown_frame').id, DEFAULT_AVATAR_FRAME_ID);
});

test('rebalanced coin economy prevents instant starter purchases and rewards progression', () => {
  const fresh = createDefaultSaveData();
  const rare = AVATAR_ITEMS[1];
  const mythic = AVATAR_ITEMS[AVATAR_ITEMS.length - 1];
  assert.ok(rare.cost >= 2000, `Expected rare avatar >= 2000 coins, got ${rare.cost}`);
  assert.ok(mythic.cost >= 40000, `Expected mythic avatar >= 40000 coins, got ${mythic.cost}`);
  assert.equal(purchaseOrEquipAvatar(fresh, rare.id).success, false);
});

test('purchaseOrEquipAvatar deducts coins, unlocks, equips, and blocks insufficient coins', () => {
  const target = AVATAR_ITEMS[1];
  const base = { ...createDefaultSaveData(), coins: target.cost };
  assert.equal(base.equippedAvatarId, DEFAULT_AVATAR_ID);
  assert.ok(base.unlockedAvatars.includes(DEFAULT_AVATAR_ID));

  const bought = purchaseOrEquipAvatar(base, target.id);
  assert.equal(bought.success, true);
  assert.equal(bought.purchased, true);
  assert.equal(bought.save.coins, 0);
  assert.equal(bought.save.equippedAvatarId, target.id);
  assert.ok(bought.save.unlockedAvatars.includes(target.id));

  // Cannot buy expensive mythic avatar with 0 coins
  const mythic = AVATAR_ITEMS[AVATAR_ITEMS.length - 1];
  const blocked = purchaseOrEquipAvatar(bought.save, mythic.id);
  assert.equal(blocked.success, false);
  assert.equal(blocked.purchased, false);
  assert.equal(blocked.save.equippedAvatarId, target.id);

  // Re-equipping starter avatar costs 0 and marks purchased = false
  const swapped = purchaseOrEquipAvatar(bought.save, DEFAULT_AVATAR_ID);
  assert.equal(swapped.success, true);
  assert.equal(swapped.purchased, false);
  assert.equal(swapped.save.equippedAvatarId, DEFAULT_AVATAR_ID);
});

test('purchaseOrEquipAvatarFrame deducts coins, unlocks, equips, and blocks insufficient coins', () => {
  const frame = AVATAR_FRAMES[2];
  const base = { ...createDefaultSaveData(), coins: frame.cost + 400 };
  const bought = purchaseOrEquipAvatarFrame(base, frame.id);
  assert.equal(bought.success, true);
  assert.equal(bought.purchased, true);
  assert.equal(bought.save.coins, 400);
  assert.equal(bought.save.equippedAvatarFrameId, frame.id);
  assert.ok(bought.save.unlockedAvatarFrames.includes(frame.id));

  const blocked = purchaseOrEquipAvatarFrame(bought.save, AVATAR_FRAMES[AVATAR_FRAMES.length - 1].id);
  assert.equal(blocked.success, false);
  assert.equal(blocked.purchased, false);
  assert.equal(blocked.save.equippedAvatarFrameId, frame.id);
});
