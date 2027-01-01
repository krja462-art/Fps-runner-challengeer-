import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  BUS_GLB_DRIVE_FILE_ID,
  BUS_GLB_LOCAL_URL,
  BUS_GLB_PAINT_MATERIAL_NAMES,
  BUS_GLB_PAINT_PALETTE,
  BUS_GLB_TARGET_SCALE,
  BUS_GLB_WHEEL_NAMES,
  resolveBusGlbAlignment,
  resolveBusGlbPaintIndex,
} from './busGlbLoader';

test('defines downloaded Drive ID, local asset path, and all 4 wheel axle names for bus.glb', () => {
  assert.equal(BUS_GLB_DRIVE_FILE_ID, '1Sslsb0BtGK7xqgsniGAuZ2lYQWQ6Ryh-');
  assert.equal(BUS_GLB_LOCAL_URL, './assets/bus.glb');
  assert.equal(BUS_GLB_WHEEL_NAMES.length, 4);
});

test('defines distinct multi-color bus livery clones and maps exterior body/roof material slots', () => {
  assert.ok(BUS_GLB_PAINT_PALETTE.length >= 8);
  const uniqueSecondaryColors = new Set(BUS_GLB_PAINT_PALETTE.map((s) => s.secondaryHex));
  const uniqueNames = new Set(BUS_GLB_PAINT_PALETTE.map((s) => s.name));
  assert.equal(uniqueSecondaryColors.size, BUS_GLB_PAINT_PALETTE.length);
  assert.equal(uniqueNames.size, BUS_GLB_PAINT_PALETTE.length);

  for (const name of [
    'Mat_Body_Curb',
    'Mat_Body_Driver',
    'Mat_Body_Front',
    'Mat_Body_Rear',
    'Mat_Roof_HVAC_PBR',
  ]) {
    assert.ok(BUS_GLB_PAINT_MATERIAL_NAMES.has(name), `Expected ${name} to be recolorable`);
  }

  for (const swatch of BUS_GLB_PAINT_PALETTE) {
    assert.ok((swatch.clearcoat ?? 0) >= 0.65, `Expected realistic clearcoat for ${swatch.name}`);
    assert.ok(
      (swatch.clearcoatRoughness ?? 1) <= 0.25,
      `Expected realistic clearcoatRoughness for ${swatch.name}`,
    );
  }
});

test('resolveBusGlbPaintIndex wraps positive, negative, and non-finite seeds cleanly', () => {
  const n = BUS_GLB_PAINT_PALETTE.length;
  assert.equal(resolveBusGlbPaintIndex(0), 0);
  assert.equal(resolveBusGlbPaintIndex(n), 0);
  assert.equal(resolveBusGlbPaintIndex(-1), n - 1);
  assert.equal(resolveBusGlbPaintIndex(-n - 2), n - 2);
  assert.equal(resolveBusGlbPaintIndex(Number.NaN), 0);
  assert.equal(resolveBusGlbPaintIndex(3.9), 3);
});

test('resolveBusGlbAlignment grounds bus tires flush at Y = 0 and centers X/Z', () => {
  const bounds = new THREE.Box3(
    new THREE.Vector3(-1.588, 0.0, -6.063),
    new THREE.Vector3(1.608, 3.315, 6.225),
  );
  const align = resolveBusGlbAlignment(bounds);
  assert.equal(align.scale, BUS_GLB_TARGET_SCALE);
  assert.ok(Math.abs(align.offsetY) < 1e-6);
  assert.ok(Math.abs(align.offsetX - -0.01) < 1e-6);
  assert.ok(Math.abs(align.offsetZ - -0.081) < 1e-6);
});

test('BUS_GLB_PAINT_PALETTE expands to 14 distinct colorful transit liveries', () => {
  assert.ok(BUS_GLB_PAINT_PALETTE.length >= 14, `expected >= 14 bus liveries, got ${BUS_GLB_PAINT_PALETTE.length}`);
});
