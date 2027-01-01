import test from 'node:test';
import assert from 'node:assert/strict';
import { getLevelBadgeSpec } from './levelBadges';

test('getLevelBadgeSpec generates a unique badge identity for every level 1..100', () => {
  const seenIds = new Set<string>();
  const seenTitles = new Set<string>();
  for (let lvl = 1; lvl <= 100; lvl++) {
    const spec = getLevelBadgeSpec(lvl);
    assert.equal(spec.level, lvl);
    assert.equal(spec.shortCode, `LV${lvl}`);
    assert.ok(!seenIds.has(spec.id), `duplicate id for level ${lvl}`);
    assert.ok(!seenTitles.has(spec.title), `duplicate title for level ${lvl}`);
    assert.ok(spec.pipCount >= 1 && spec.pipCount <= 5);
    seenIds.add(spec.id);
    seenTitles.add(spec.title);
  }
  assert.equal(seenIds.size, 100);
  assert.equal(seenTitles.size, 100);
});

test('adjacent levels have visibly distinct ring styles or color grading', () => {
  const lv1 = getLevelBadgeSpec(1);
  const lv2 = getLevelBadgeSpec(2);
  const lv11 = getLevelBadgeSpec(11);
  assert.notEqual(lv1.primaryHex, lv2.primaryHex);
  assert.notEqual(lv1.ringStyle, lv2.ringStyle);
  assert.notEqual(lv1.shape, lv11.shape);
  assert.notEqual(lv1.motif, lv11.motif);
});

test('clamps invalid, zero, negative, and oversized levels safely to 1..100', () => {
  assert.equal(getLevelBadgeSpec(0).level, 1);
  assert.equal(getLevelBadgeSpec(-9).level, 1);
  assert.equal(getLevelBadgeSpec(NaN).level, 1);
  assert.equal(getLevelBadgeSpec(250).level, 100);
  assert.equal(getLevelBadgeSpec(12.9).level, 12);
});
