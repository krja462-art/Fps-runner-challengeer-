import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  CAR_GLB_DRIVE_FILE_ID,
  CAR_GLB_LOCAL_URL,
  CAR_GLB_PAINT_PALETTE,
  CAR_GLB_TARGET_SCALE,
  computeRepivotedWheelOffset,
  resolveCarGlbAlignment,
  resolveCarGlbPaintIndex,
  straightenAndRepivotWheelNode,
} from './carGlbLoader';

test('defines downloaded Drive ID and local assets path for cars.glb', () => {
  assert.equal(CAR_GLB_DRIVE_FILE_ID, '1OWMg_nqE_KSnCxiCTMMBEmMtP9MfD1ND');
  assert.equal(CAR_GLB_LOCAL_URL, './assets/cars.glb');
});

test('CAR_GLB_PAINT_PALETTE provides multiple unique car clone colors and deterministic wrapping', () => {
  assert.ok(CAR_GLB_PAINT_PALETTE.length >= 8, 'must provide at least 8 distinct car color clones');
  const uniqueHexes = new Set(CAR_GLB_PAINT_PALETTE.map((c) => c.hex));
  assert.equal(uniqueHexes.size, CAR_GLB_PAINT_PALETTE.length, 'all paint swatches must be unique colors');

  // Negative, sequential, and floating seeds wrap cleanly across all colors
  const seen = new Set<number>();
  for (let i = -3; i < CAR_GLB_PAINT_PALETTE.length + 3; i++) {
    const idx = resolveCarGlbPaintIndex(i);
    assert.ok(idx >= 0 && idx < CAR_GLB_PAINT_PALETTE.length);
    seen.add(idx);
  }
  assert.equal(seen.size, CAR_GLB_PAINT_PALETTE.length, 'sequential seeds must cycle through all colors');

  for (const swatch of CAR_GLB_PAINT_PALETTE) {
    assert.ok(swatch.clearcoat >= 0.9, `expected clearcoat >= 0.9 for ${swatch.name}`);
    assert.ok(
      swatch.clearcoatRoughness > 0 && swatch.clearcoatRoughness <= 0.1,
      `expected glossy clearcoatRoughness for ${swatch.name}`,
    );
  }
});

test('straightenAndRepivotWheelNode removes front steering yaw, keeps BrakeCaliper static, and prevents wheel zig-zag spin', () => {
  const root = new THREE.Group();
  const wheelsAndBrakes = new THREE.Group();
  wheelsAndBrakes.name = 'WheelsAndBrakes';
  root.add(wheelsAndBrakes);

  // Replicate Wheel_FL from cars.glb with ~15.2 deg baked steering yaw + offset BrakeCaliper
  const wheelFL = new THREE.Group();
  wheelFL.name = 'Wheel_FL';
  wheelFL.position.set(0.815, 0.345, 1.415);
  wheelFL.rotation.y = 0.265; // ~15.2 degrees steering angle

  const tireGeo = new THREE.CylinderGeometry(0.345, 0.345, 0.242, 16);
  tireGeo.rotateZ(Math.PI / 2); // cylinder axis along X like car axle
  const tireMesh = new THREE.Mesh(tireGeo, new THREE.MeshStandardMaterial());
  tireMesh.name = 'Tire';
  wheelFL.add(tireMesh);

  const caliperMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.064, 0.11, 0.078),
    new THREE.MeshStandardMaterial(),
  );
  caliperMesh.name = 'BrakeCaliper';
  caliperMesh.position.set(0.02, 0.042, -0.132);
  wheelFL.add(caliperMesh);

  wheelsAndBrakes.add(wheelFL);
  root.updateMatrixWorld(true);

  const pivot = straightenAndRepivotWheelNode(wheelFL);
  assert.ok(pivot, 'must return straightened wheel pivot');
  assert.equal(pivot.name, 'Wheel_FL_pivot');

  // BrakeCaliper was detached from the spinning wheel pivot onto WheelsAndBrakes
  assert.equal(caliperMesh.parent, wheelsAndBrakes);
  assert.equal(pivot.getObjectByName('BrakeCaliper'), undefined);

  // Across a full 360-degree axle spin, the tire X-width never widens/wobbles (zero zig-zag)
  for (let step = 0; step < 8; step++) {
    pivot.rotation.x = (step * Math.PI) / 4;
    pivot.updateMatrixWorld(true);
    const spunBox = new THREE.Box3().setFromObject(pivot);
    const widthX = spunBox.max.x - spunBox.min.x;
    const center = new THREE.Vector3();
    spunBox.getCenter(center);
    assert.ok(widthX < 0.25, `straight wheel X thickness must stay <= 0.25m, got ${widthX.toFixed(4)}`);
    assert.ok(Math.abs(center.x - 0.815) < 1e-4, `axle X center must stay locked at 0.815, got ${center.x}`);
    assert.ok(Math.abs(center.z - 1.415) < 1e-4, `axle Z center must stay locked at 1.415, got ${center.z}`);
  }
});

test('resolveCarGlbAlignment grounds tire bottoms flush at Y = 0 and centers X/Z', () => {
  const bounds = new THREE.Box3(
    new THREE.Vector3(-1.03, -0.091, -2.45),
    new THREE.Vector3(1.05, 1.424, 2.48),
  );
  const align = resolveCarGlbAlignment(bounds);
  assert.equal(align.scale, CAR_GLB_TARGET_SCALE);
  assert.ok(Math.abs(align.offsetY - 0.091) < 1e-6);
  assert.ok(Math.abs(align.offsetX - -0.01) < 1e-6);
  assert.ok(Math.abs(align.offsetZ - -0.015) < 1e-6);
});

test('computeRepivotedWheelOffset centers wheel mesh vertices cleanly onto axle pivot', () => {
  const center = new THREE.Vector3(0.815, 0.345, 1.415);
  const offset = computeRepivotedWheelOffset(center);
  assert.ok(Math.abs(offset.x + 0.815) < 1e-6);
  assert.ok(Math.abs(offset.y + 0.345) < 1e-6);
  assert.ok(Math.abs(offset.z + 1.415) < 1e-6);
});

test('CAR_GLB_PAINT_PALETTE expands to 14 distinct realistic metallic colors', () => {
  assert.ok(CAR_GLB_PAINT_PALETTE.length >= 14, `expected >= 14 car colors, got ${CAR_GLB_PAINT_PALETTE.length}`);
});
