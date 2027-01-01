import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {
  classifyTrainCrossingMaterialRole,
  resolveTrainCrossingAlignment,
  TRAIN_CROSSING_GLB_DRIVE_FILE_ID,
  TRAIN_CROSSING_TUNNEL_FLOOR_Y_M,
} from './trainCrossingGlbLoader';
import { batchStaticMeshesByMaterial } from './meshBatcher';

test('classifyTrainCrossingMaterialRole maps FreightCar_PassThrough materials accurately', () => {
  assert.equal(TRAIN_CROSSING_GLB_DRIVE_FILE_ID, '132NFdPJyleXOv7vmgD-6xc-_44MmVT1R');
  assert.equal(classifyTrainCrossingMaterialRole('Mat_Amber_ClearanceLamp'), 'amber_lamp');
  assert.equal(classifyTrainCrossingMaterialRole('Mat_Red_MarkerLamp'), 'red_lamp');
  assert.equal(classifyTrainCrossingMaterialRole('Mat_Door_WindowGlass'), 'glass');
  assert.equal(classifyTrainCrossingMaterialRole('Mat_Hazard_Chevron'), 'hazard');
  assert.equal(classifyTrainCrossingMaterialRole('Mat_Tunnel_DiamondFloor'), 'tunnel_floor');
  assert.equal(classifyTrainCrossingMaterialRole('Mat_Tunnel_InnerWall'), 'tunnel_wall');
  assert.equal(classifyTrainCrossingMaterialRole('Mat_NavyHull_Steel'), 'hull');
  assert.equal(classifyTrainCrossingMaterialRole('Mat_Wheel_ForgedSteel'), 'wheel');
  assert.equal(classifyTrainCrossingMaterialRole('Mat_Bogie_CastIron'), 'bogie');
});

test('resolveTrainCrossingAlignment grounds wheel bottoms cleanly at y=0 and computes tunnel floor height', () => {
  const bounds = new THREE.Box3(
    new THREE.Vector3(-7.241, -0.045, -1.725),
    new THREE.Vector3(7.241, 4.885, 1.725),
  );
  const aligned = resolveTrainCrossingAlignment(bounds, 1.0);
  assert.ok(Math.abs(aligned.offsetY - 0.045) < 1e-4);
  assert.ok(Math.abs(aligned.widthM - 14.482) < 1e-3);
  assert.ok(Math.abs(aligned.heightM - 4.93) < 1e-3);
  assert.ok(Math.abs(aligned.depthM - 3.45) < 1e-3);
  assert.ok(Math.abs(aligned.tunnelFloorYM - (TRAIN_CROSSING_TUNNEL_FLOOR_Y_M + 0.045)) < 1e-3);
});

test('batchStaticMeshesByMaterial merges identical-material meshes to slash draw calls while skipping animated subtrees', () => {
  const root = new THREE.Group();
  const matA = new THREE.MeshBasicMaterial({ color: 0xff0000 });
  const matB = new THREE.MeshBasicMaterial({ color: 0x00ff00 });

  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), i < 4 ? matA : matB);
    m.position.x = i * 2;
    root.add(m);
  }
  const spinGroup = new THREE.Group();
  spinGroup.name = 'Rotor_Spin';
  spinGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), matA));
  root.add(spinGroup);

  const result = batchStaticMeshesByMaterial(root, {
    shouldSkipSubtree: (obj) => obj.name === 'Rotor_Spin',
  });
  assert.equal(result.sourceMeshCount, 6);
  assert.equal(result.mergedMeshCount, 2);
  result.mergedGeometries.forEach((g) => g.dispose());
  matA.dispose();
  matB.dispose();
});
