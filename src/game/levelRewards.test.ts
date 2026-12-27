import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { AVATAR_FRAMES, AVATAR_ITEMS, getAvatarFrameConfig, getAvatarItemConfig } from './avatarCatalog';
import {
  claimPendingLevelRewards,
  createDefaultSaveData,
  purchaseOrEquipAvatar,
  purchaseOrEquipAvatarFrame,
} from './economy';
import {
  LEVEL_EXCLUSIVE_AVATARS,
  LEVEL_EXCLUSIVE_FRAMES,
  resolveRewardForLevel,
} from './levelRewards';

test('level-exclusive avatars and frames are completely separate from Shop catalogs and exist on disk', () => {
  assert.equal(LEVEL_EXCLUSIVE_AVATARS.length, 12);
  assert.equal(LEVEL_EXCLUSIVE_FRAMES.length, 12);

  const shopAvatarIds = new Set(AVATAR_ITEMS.map((a) => a.id));
  const shopAvatarUrls = new Set(AVATAR_ITEMS.map((a) => a.imageUrl));
  const shopFrameIds = new Set(AVATAR_FRAMES.map((f) => f.id));

  const publicDir = path.join(process.cwd(), 'public');
  for (const avatar of LEVEL_EXCLUSIVE_AVATARS) {
    assert.equal(shopAvatarIds.has(avatar.id), false, `Level avatar ${avatar.id} must NOT be in Shop`);
    assert.equal(shopAvatarUrls.has(avatar.imageUrl), false, `Level avatar URL ${avatar.imageUrl} must NOT duplicate Shop`);
    const absPath = path.join(publicDir, avatar.imageUrl.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(absPath), `Missing level-exclusive avatar asset: ${absPath}`);
    assert.equal(getAvatarItemConfig(avatar.id).id, avatar.id);
  }

  for (const frame of LEVEL_EXCLUSIVE_FRAMES) {
    assert.equal(shopFrameIds.has(frame.id), false, `Level frame ${frame.id} must NOT be in Shop`);
    assert.equal(getAvatarFrameConfig(frame.id).id, frame.id);
  }
});

test('resolveRewardForLevel rotates Avatar -> Coins -> Frame uniquely across levels and scales coins beyond L37', () => {
  assert.equal(resolveRewardForLevel(2).kind, 'avatar');
  assert.equal(resolveRewardForLevel(3).kind, 'coins');
  assert.equal(resolveRewardForLevel(4).kind, 'frame');
  assert.equal(resolveRewardForLevel(5).kind, 'avatar');
  assert.equal(resolveRewardForLevel(6).kind, 'coins');
  assert.equal(resolveRewardForLevel(7).kind, 'frame');

  const seenAvatars = new Set<string>();
  const seenFrames = new Set<string>();
  for (let lv = 2; lv <= 37; lv++) {
    const r = resolveRewardForLevel(lv);
    if (r.kind === 'avatar' && r.avatar) {
      assert.equal(seenAvatars.has(r.avatar.id), false);
      seenAvatars.add(r.avatar.id);
    } else if (r.kind === 'frame' && r.frame) {
      assert.equal(seenFrames.has(r.frame.id), false);
      seenFrames.add(r.frame.id);
    } else {
      assert.ok((r.coinAmount ?? 0) > 0);
    }
  }
  assert.equal(seenAvatars.size, 12);
  assert.equal(seenFrames.size, 12);

  const highLv = resolveRewardForLevel(42);
  assert.equal(highLv.kind, 'coins');
  assert.ok((highLv.coinAmount ?? 0) >= 15000);
});

test('claimPendingLevelRewards idempotently unlocks avatars, frames, and coins and blocks unowned equip', () => {
  const fresh = createDefaultSaveData();
  // Unowned level-exclusive items cannot be equipped or bought
  assert.equal(purchaseOrEquipAvatar(fresh, 'lvl_avatar_01').success, false);
  assert.equal(purchaseOrEquipAvatarFrame(fresh, 'lvl_frame_01').success, false);

  // Ascending to Level 4 unlocks L2 Avatar, L3 Coins (+750), and L4 Frame
  const first = claimPendingLevelRewards(fresh, 4);
  assert.equal(first.rewards.length, 3);
  assert.equal(first.save.coins, fresh.coins + 750);
  assert.ok(first.save.unlockedAvatars.includes('lvl_avatar_01'));
  assert.ok(first.save.unlockedAvatarFrames.includes('lvl_frame_01'));
  assert.deepEqual(first.save.claimedLevelRewards, [2, 3, 4]);

  // Re-running claim at Level 4 is strictly idempotent (zero double-grant!)
  const second = claimPendingLevelRewards(first.save, 4);
  assert.equal(second.rewards.length, 0);
  assert.equal(second.save.coins, first.save.coins);

  // Now owned level-exclusive items equip cleanly with cost 0
  const equipAv = purchaseOrEquipAvatar(first.save, 'lvl_avatar_01');
  assert.equal(equipAv.success, true);
  assert.equal(equipAv.purchased, false);
  assert.equal(equipAv.save.equippedAvatarId, 'lvl_avatar_01');

  const equipFr = purchaseOrEquipAvatarFrame(equipAv.save, 'lvl_frame_01');
  assert.equal(equipFr.success, true);
  assert.equal(equipFr.purchased, false);
  assert.equal(equipFr.save.equippedAvatarFrameId, 'lvl_frame_01');
});
