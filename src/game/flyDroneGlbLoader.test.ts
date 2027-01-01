import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {
  classifyDroneMaterialRole,
  FLY_DRONE_CARRIED_TARGET_SPAN,
  FLY_DRONE_PICKUP_TARGET_SPAN,
  isDroneRotorBladeGroupName,
  resolveDroneAlignment,
  resolveDroneYawAlignment,
  spinDroneRotors,
} from './flyDroneGlbLoader';

test('resolveDroneYawAlignment levels the angled grab bar strictly horizontal along X', () => {
  // Real coordinates extracted from public/assets/fly_drone.glb
  const left = { x: -0.343, z: -0.189 };
  const right = { x: 0.375, z: 0.115 };
  const yaw = resolveDroneYawAlignment(left, right);
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const leftZAfter = -left.x * sin + left.z * cos;
  const rightZAfter = -right.x * sin + right.z * cos;
  const leftXAfter = left.x * cos + left.z * sin;
  const rightXAfter = right.x * cos + right.z * sin;

  assert.ok(Math.abs(leftZAfter - rightZAfter) < 1e-4, 'left and right grips must share exact Z');
  assert.ok(rightXAfter > leftXAfter, 'right grip must sit on +X side of left grip');
});

test('resolveDroneAlignment scales carried and pickup drones to requested wingspan', () => {
  const box = new THREE.Box3(
    new THREE.Vector3(-3.05, -1.2, -2.95),
    new THREE.Vector3(2.96, 0.8, 2.98),
  );
  const carried = resolveDroneAlignment(box, FLY_DRONE_CARRIED_TARGET_SPAN, 0.4);
  const pickup = resolveDroneAlignment(box, FLY_DRONE_PICKUP_TARGET_SPAN, 0.4);
  assert.ok(carried.scale > pickup.scale);
  assert.ok(Math.abs(carried.scale * 6.01 - FLY_DRONE_CARRIED_TARGET_SPAN) < 0.02);
  assert.ok(Math.abs(pickup.scale * 6.01 - FLY_DRONE_PICKUP_TARGET_SPAN) < 0.02);
});

test('classifyDroneMaterialRole maps LEDs, carbon, armor, metal, and grip roles', () => {
  assert.equal(classifyDroneMaterialRole('Mat_LED_Cyan'), 'led_cyan');
  assert.equal(classifyDroneMaterialRole('Mat_LED_Amber'), 'led_amber');
  assert.equal(classifyDroneMaterialRole('Mat_LED_Red'), 'led_red');
  assert.equal(classifyDroneMaterialRole('Mat_Beacon_Core'), 'beacon');
  assert.equal(classifyDroneMaterialRole('Mat_Spotlight_Lens'), 'spotlight');
  assert.equal(classifyDroneMaterialRole('Mat_Carbon_Fiber'), 'carbon');
  assert.equal(classifyDroneMaterialRole('Mat_Yellow_Black_Grip'), 'grip');
  assert.equal(classifyDroneMaterialRole('Mat_Forged_Steel'), 'metal');
  assert.equal(classifyDroneMaterialRole('Mat_Caution_Orange'), 'armor');
});

test('isDroneRotorBladeGroupName matches all 6 hexacopter rotor groups only', () => {
  assert.equal(isDroneRotorBladeGroupName('Arm_FR_Rotor_Blades'), true);
  assert.equal(isDroneRotorBladeGroupName('Arm_MR_Rotor_Blades'), true);
  assert.equal(isDroneRotorBladeGroupName('Arm_RR_Rotor_Blades'), true);
  assert.equal(isDroneRotorBladeGroupName('Arm_RL_Rotor_Blades'), true);
  assert.equal(isDroneRotorBladeGroupName('Arm_ML_Rotor_Blades'), true);
  assert.equal(isDroneRotorBladeGroupName('Arm_FL_Rotor_Blades'), true);
  assert.equal(isDroneRotorBladeGroupName('Arm_FR_Rotor_Guard'), false);
  assert.equal(isDroneRotorBladeGroupName('Arm_FR_Motor_Pod'), false);
});

test('spinDroneRotors alternates clockwise and counter-clockwise rotation', () => {
  const r0 = new THREE.Group();
  const r1 = new THREE.Group();
  spinDroneRotors(
    [
      { node: r0, spinDir: 1 },
      { node: r1, spinDir: -1 },
    ],
    0.1,
    30,
  );
  assert.ok(r0.rotation.y > 2.9);
  assert.ok(r1.rotation.y < -2.9);
});
