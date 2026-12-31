import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {
  HOVERBOARD_GLB_LOCAL_URL,
  HOVERBOARD_GLB_TARGET_LENGTH,
  HOVERBOARD_GLB_YAW_RAD,
  isHoverboardAccentMaterial,
  resolveHoverboardGlbAlignment,
} from './hoverboardGlbLoader.ts';

test('resolveHoverboardGlbAlignment scales length to target and centers origin cleanly', () => {
  // Raw downloaded hoverboard.glb bounds: X [-0.643..0.643], Y [-0.105..0.314], Z [-2.204..2.265]
  const rawBounds = new THREE.Box3(
    new THREE.Vector3(-0.643, -0.105, -2.204),
    new THREE.Vector3(0.643, 0.314, 2.265),
  );
  const alignment = resolveHoverboardGlbAlignment(rawBounds, HOVERBOARD_GLB_TARGET_LENGTH);

  assert.equal(alignment.yawRad, HOVERBOARD_GLB_YAW_RAD);
  assert.equal(alignment.yawRad, Math.PI, 'nose (+Z in raw GLB) must rotate 180° to face -Z');
  assert.ok(Math.abs(alignment.size.z - HOVERBOARD_GLB_TARGET_LENGTH) < 1e-6);
  assert.ok(alignment.size.x > 0.6 && alignment.size.x < 0.8, 'hoverboard width should stay lane-proportioned');
  assert.ok(alignment.size.y > 0.18 && alignment.size.y < 0.30, 'hoverboard thickness should stay sleek');
  assert.ok(Math.abs(alignment.offsetX) < 1e-6);
  assert.ok(Math.abs(alignment.offsetY - -0.1045) < 1e-4);
  assert.ok(Math.abs(alignment.offsetZ - -0.0305) < 1e-4);
});

test('isHoverboardAccentMaterial distinguishes skin-tintable cool LEDs from warm amber indicators and textured maps', () => {
  assert.equal(
    isHoverboardAccentMaterial({
      emissive: new THREE.Color(0.014, 0.597, 1.0),
      emissiveMap: null,
    }),
    'cool_accent',
  );
  assert.equal(
    isHoverboardAccentMaterial({
      emissive: new THREE.Color(0.624, 0.888, 1.0),
      emissiveMap: null,
    }),
    'cool_accent',
  );
  assert.equal(
    isHoverboardAccentMaterial({
      emissive: new THREE.Color(1.0, 0.198, 0.01),
      emissiveMap: null,
    }),
    'warm_marker',
  );
  assert.equal(
    isHoverboardAccentMaterial({
      emissive: new THREE.Color(1.0, 1.0, 1.0),
      emissiveMap: new THREE.Texture(),
    }),
    'none',
  );
  assert.equal(
    isHoverboardAccentMaterial({
      emissive: new THREE.Color(0, 0, 0),
      emissiveMap: null,
    }),
    'none',
  );
});

test('hoverboard local URL points to bundled optimized GLB asset', () => {
  assert.equal(HOVERBOARD_GLB_LOCAL_URL, './assets/hoverboard.glb');
});
