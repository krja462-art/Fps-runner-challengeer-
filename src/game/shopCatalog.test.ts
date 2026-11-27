import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultSaveData, purchaseOrEquipShopSkin } from './economy';
import {
  BOARD_SKINS,
  DEFAULT_BOARD_SKIN_ID,
  DEFAULT_HANDS_SKIN_ID,
  DEFAULT_LEGS_SKIN_ID,
  getBoardSkinConfig,
  getHandsSkinConfig,
  getLegsSkinConfig,
  HANDS_SKINS,
  LEGS_SKINS,
} from './shopCatalog';

test('shop catalog ships exactly 10 hands, 10 legs, and 10 board skins with unique IDs', () => {
  assert.equal(HANDS_SKINS.length, 10);
  assert.equal(LEGS_SKINS.length, 10);
  assert.equal(BOARD_SKINS.length, 10);

  assert.equal(new Set(HANDS_SKINS.map((s) => s.id)).size, 10);
  assert.equal(new Set(LEGS_SKINS.map((s) => s.id)).size, 10);
  assert.equal(new Set(BOARD_SKINS.map((s) => s.id)).size, 10);

  assert.equal(HANDS_SKINS[0].id, DEFAULT_HANDS_SKIN_ID);
  assert.equal(HANDS_SKINS[0].cost, 0);
  assert.equal(LEGS_SKINS[0].id, DEFAULT_LEGS_SKIN_ID);
  assert.equal(LEGS_SKINS[0].cost, 0);
  assert.equal(BOARD_SKINS[0].id, DEFAULT_BOARD_SKIN_ID);
  assert.equal(BOARD_SKINS[0].cost, 0);

  // Paid skins 2..10 all have strictly positive ascending prices
  for (let i = 1; i < 10; i++) {
    assert.ok(HANDS_SKINS[i].cost > HANDS_SKINS[i - 1].cost);
    assert.ok(LEGS_SKINS[i].cost > LEGS_SKINS[i - 1].cost);
    assert.ok(BOARD_SKINS[i].cost > BOARD_SKINS[i - 1].cost);
  }
});

test('skin lookup helpers safely fall back to starter defaults for unknown IDs', () => {
  assert.equal(getHandsSkinConfig('nonexistent').id, DEFAULT_HANDS_SKIN_ID);
  assert.equal(getLegsSkinConfig(undefined).id, DEFAULT_LEGS_SKIN_ID);
  assert.equal(getBoardSkinConfig('unknown_board').id, DEFAULT_BOARD_SKIN_ID);
});

test('purchasing a locked skin deducts coins, unlocks it, equips it, and re-equipping is free', () => {
  const initial = { ...createDefaultSaveData(), coins: 500 };

  // Buy crimson_viper (100 coins)
  const buyHands = purchaseOrEquipShopSkin(initial, 'hands', 'crimson_viper');
  assert.equal(buyHands.success, true);
  assert.equal(buyHands.purchased, true);
  assert.equal(buyHands.save.coins, 400);
  assert.equal(buyHands.save.equippedHandsSkin, 'crimson_viper');
  assert.ok(buyHands.save.unlockedHandsSkins.includes('crimson_viper'));

  // Equip starter free, then re-equip owned crimson_viper with zero coin deduction
  const equipStarter = purchaseOrEquipShopSkin(buyHands.save, 'hands', DEFAULT_HANDS_SKIN_ID);
  assert.equal(equipStarter.success, true);
  assert.equal(equipStarter.purchased, false);
  assert.equal(equipStarter.save.coins, 400);

  const reEquip = purchaseOrEquipShopSkin(equipStarter.save, 'hands', 'crimson_viper');
  assert.equal(reEquip.success, true);
  assert.equal(reEquip.purchased, false);
  assert.equal(reEquip.save.coins, 400);
  assert.equal(reEquip.save.equippedHandsSkin, 'crimson_viper');

  // Buy legs and board skins with coins
  const buyLegs = purchaseOrEquipShopSkin(reEquip.save, 'legs', 'royal_gilded');
  assert.equal(buyLegs.success, true);
  assert.equal(buyLegs.save.coins, 180);
  assert.equal(buyLegs.save.equippedLegsSkin, 'royal_gilded');

  const buyBoard = purchaseOrEquipShopSkin(buyLegs.save, 'board', 'crimson_fury');
  assert.equal(buyBoard.success, true);
  assert.equal(buyBoard.save.coins, 80);
  assert.equal(buyBoard.save.equippedBoardSkin, 'crimson_fury');
});

test('purchasing a skin with insufficient coins fails cleanly without modifying save', () => {
  const poor = { ...createDefaultSaveData(), coins: 50 };
  const res = purchaseOrEquipShopSkin(poor, 'board', 'apex_aurora');
  assert.equal(res.success, false);
  assert.equal(res.purchased, false);
  assert.equal(res.save.coins, 50);
  assert.equal(res.save.equippedBoardSkin, DEFAULT_BOARD_SKIN_ID);
});
