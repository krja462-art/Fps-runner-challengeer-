import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { batchStaticSegmentGroup } from './models';

test('batchStaticSegmentGroup collapses repeated static meshes by material while preserving animated meshes', () => {
  const root = new THREE.Group();
  const matA = new THREE.MeshStandardMaterial({ color: 0x00f0ff });
  const matB = new THREE.MeshStandardMaterial({ color: 0xf59e0b });

  // 20 static meshes sharing 2 materials nested in child groups
  for (let i = 0; i < 12; i++) {
    const holder = new THREE.Group();
    holder.position.set(i * 2, 0.5, -i);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), matA);
    holder.add(mesh);
    root.add(holder);
  }
  for (let i = 0; i < 8; i++) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 2, 6), matB);
    mesh.position.set(-i, 1, i);
    root.add(mesh);
  }

  // 1 animated rotor mesh that must stay unmerged & accessible
  const rotor = new THREE.Mesh(new THREE.BoxGeometry(2, 0.1, 0.2), matA);
  rotor.userData = { animated: true, animKind: 'rotor', spinSpeed: 4 };
  root.add(rotor);

  const countMeshes = (obj: THREE.Object3D): number => {
    let n = 0;
    obj.traverse((child) => {
      if (child instanceof THREE.Mesh) n++;
    });
    return n;
  };

  assert.equal(countMeshes(root), 21);

  batchStaticSegmentGroup(root);

  // 20 static meshes collapse to 2 batched draw calls + 1 preserved animated rotor = 3 meshes total!
  assert.equal(countMeshes(root), 3);
  assert.equal((root.userData.animatedRotors as THREE.Mesh[]).length, 1);
  assert.equal((root.userData.animatedRotors as THREE.Mesh[])[0], rotor);

  // Verify material references are preserved intact so live district/lighting updates still apply
  const materials = new Set<THREE.Material>();
  root.traverse((child) => {
    if (child instanceof THREE.Mesh && !Array.isArray(child.material)) {
      materials.add(child.material);
    }
  });
  assert.equal(materials.has(matA), true);
  assert.equal(materials.has(matB), true);
});
