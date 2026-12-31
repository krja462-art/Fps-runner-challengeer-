import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {
  classifyHandsMaterialRole,
  createEmptyHandsRigPlaceholder,
  HANDS_GLB_DEFAULT_SCALE,
  HANDS_GLB_DRIVE_FILE_ID,
  HANDS_GLB_FOREARM_OFFSET,
  HANDS_GLB_LOCAL_URL,
  resetInternalElbowPose,
  resolveHandsGlbScale,
} from './handsGlbLoader';

test('handsGlbLoader exports valid local asset URL and Drive ID', () => {
  assert.equal(HANDS_GLB_DRIVE_FILE_ID, '1y1qas-rWjlLAiNDbZmMejDHjD8ZH-adq');
  assert.equal(HANDS_GLB_LOCAL_URL, './assets/hands.glb');
});

test('createEmptyHandsRigPlaceholder creates valid hierarchy with zero old procedural meshes', () => {
  const rig = createEmptyHandsRigPlaceholder();
  assert.equal(rig.group.name, 'handsGlbPlaceholder');
  assert.equal(rig.leftShoulder.parent, rig.group);
  assert.equal(rig.rightShoulder.parent, rig.group);
  assert.equal(rig.leftForearm.parent, rig.leftShoulder);
  assert.equal(rig.rightForearm.parent, rig.rightShoulder);
  assert.equal(rig.leftHand?.parent, rig.leftForearm);
  assert.equal(rig.rightHand?.parent, rig.rightForearm);
  assert.equal(rig.leftForearm.position.z, HANDS_GLB_FOREARM_OFFSET.z);
  assert.equal(rig.rightForearm.position.z, HANDS_GLB_FOREARM_OFFSET.z);
  let meshCount = 0;
  rig.group.traverse((obj) => {
    if (obj.type === 'Mesh') meshCount += 1;
  });
  assert.equal(meshCount, 0);
});

test('classifyHandsMaterialRole routes watch, glove, leather, sleeve, and skin meshes accurately', () => {
  assert.equal(classifyHandsMaterialRole('Watch_Dial_Display'), 'watch_dial');
  assert.equal(classifyHandsMaterialRole('Watch_Sapphire_Crystal'), 'watch_crystal');
  assert.equal(classifyHandsMaterialRole('Watch_Titanium_Bezel'), 'watch_metal');
  assert.equal(classifyHandsMaterialRole('Watch_Bezel_Screw_0'), 'watch_metal');
  assert.equal(classifyHandsMaterialRole('left_Jacket_Sleeve_Cuff'), 'sleeve_cuff');
  assert.equal(classifyHandsMaterialRole('left_Glove_Leather_Knuckle_Guard'), 'glove_leather');
  assert.equal(classifyHandsMaterialRole('right_Glove_Velcro_Strap'), 'glove_leather');
  assert.equal(classifyHandsMaterialRole('left_Glove_Suede_Base'), 'glove_fabric');
  assert.equal(classifyHandsMaterialRole('left_Forearm_And_Hand_Skin'), 'skin');
  assert.equal(classifyHandsMaterialRole('right_Finger_index_Skin'), 'skin');
  assert.equal(classifyHandsMaterialRole('unknown_part'), 'other');
});

test('resolveHandsGlbScale normalizes forearm reach safely with clamping', () => {
  const s = resolveHandsGlbScale(0.473, 0.53);
  assert.ok(s > 1.0 && s < 1.25, `expected ~1.12, got ${s}`);
  assert.equal(resolveHandsGlbScale(0, 0.53), HANDS_GLB_DEFAULT_SCALE);
  assert.equal(resolveHandsGlbScale(Number.NaN, 0.53), HANDS_GLB_DEFAULT_SCALE);
  assert.equal(resolveHandsGlbScale(10, 0.53), 0.6);
  assert.equal(resolveHandsGlbScale(0.1, 0.53), 1.8);
});

test('resetInternalElbowPose clears elbow/forearm preview rotations while preserving watch position', () => {
  const armLeft = new THREE.Group();
  armLeft.name = 'Arm_left';
  const leftElbow = new THREE.Group();
  leftElbow.name = 'left_elbow';
  leftElbow.rotation.set(-0.21, -0.21, -0.04);
  const leftForearm = new THREE.Group();
  leftForearm.name = 'left_forearm';
  leftForearm.position.set(0, 0, -0.1);
  leftForearm.rotation.set(0, 0, -0.33);
  const watch = new THREE.Group();
  watch.name = 'GPS_Smartwatch';
  watch.position.set(0, 0.001, -0.128);
  watch.rotation.set(0, 0, 0.24);
  const dial = new THREE.Group();
  dial.name = 'Watch_Dial_Display';
  dial.position.set(0, 0.0311, 0);

  watch.add(dial);
  leftForearm.add(watch);
  leftElbow.add(leftForearm);
  armLeft.add(leftElbow);

  resetInternalElbowPose(armLeft);
  armLeft.updateMatrixWorld(true);

  assert.equal(leftElbow.quaternion.w, 1);
  assert.equal(leftForearm.quaternion.w, 1);
  assert.equal(leftForearm.position.z, -0.1);
  const worldPos = new THREE.Vector3();
  dial.getWorldPosition(worldPos);
  assert.ok(worldPos.y > 0.028, `expected dorsal (+Y) dial placement, got y=${worldPos.y}`);
  assert.ok(worldPos.z < -0.22, `expected forward wrist Z placement, got z=${worldPos.z}`);
});
