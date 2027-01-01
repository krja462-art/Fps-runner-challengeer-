import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {
  buildAerialTrafficSlots,
  FLYING_CAR_GLB_TARGET_SCALE,
  FLYING_CAR_MIN_BRIDGE_CLEARANCE_Y,
  FLYING_CAR_PAINT_PALETTE,
  resolveFlyingCarAlignment,
  resolveFlyingCarVariantIndex,
} from './flyingCarGlbLoader.ts';

test('FLYING_CAR_PAINT_PALETTE provides 10 distinct two-tone metallic paint clones', () => {
  assert.equal(FLYING_CAR_PAINT_PALETTE.length, 10);
  const bodyHexes = new Set(FLYING_CAR_PAINT_PALETTE.map((s) => s.bodyHex));
  assert.equal(bodyHexes.size, 10, 'every flying car clone should have a unique body color');
  for (const swatch of FLYING_CAR_PAINT_PALETTE) {
    assert.ok(swatch.clearcoat >= 0.9, `${swatch.name} should have glossy clearcoat`);
    assert.notEqual(swatch.bodyHex, swatch.accentHex, `${swatch.name} should contrast body and accent`);
  }
});

test('resolveFlyingCarVariantIndex wraps positive and negative seeds cleanly', () => {
  assert.equal(resolveFlyingCarVariantIndex(0), 0);
  assert.equal(resolveFlyingCarVariantIndex(10), 0);
  assert.equal(resolveFlyingCarVariantIndex(-1), 9);
  assert.equal(resolveFlyingCarVariantIndex(13.8), 3);
  assert.equal(resolveFlyingCarVariantIndex(Number.NaN), 0);
});

test('resolveFlyingCarAlignment centers model bounding box around origin', () => {
  const box = new THREE.Box3(new THREE.Vector3(-2, 0, -3), new THREE.Vector3(2, 2, 1));
  const align = resolveFlyingCarAlignment(box, FLYING_CAR_GLB_TARGET_SCALE);
  assert.equal(align.scale, FLYING_CAR_GLB_TARGET_SCALE);
  assert.equal(align.offsetX, 0);
  assert.equal(align.offsetY, -1);
  assert.equal(align.offsetZ, 1);
});

test('buildAerialTrafficSlots keeps flying cars safely above the elevated train bridge and inside city canyon walls', () => {
  const slots = buildAerialTrafficSlots(10);
  assert.equal(slots.length, 10);
  const usedVariants = new Set(slots.map((s) => s.variantIndex));
  assert.equal(usedVariants.size, 10, '10 slots should cycle through all 10 distinct colors');
  for (const s of slots) {
    assert.ok(
      s.altitudeY >= FLYING_CAR_MIN_BRIDGE_CLEARANCE_Y && s.altitudeY <= 29.0,
      `flying car altitude ${s.altitudeY}m must cruise cleanly above the elevated train bridge (${FLYING_CAR_MIN_BRIDGE_CLEARANCE_Y}m+)`,
    );
    assert.ok(Math.abs(s.laneX) <= 6.0, 'flying cars must stay clear of ±10m building facades');
    assert.ok(s.direction === 1 || s.direction === -1);
    assert.ok(s.speed > 15);
  }
});
