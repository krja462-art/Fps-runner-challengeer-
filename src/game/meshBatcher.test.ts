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

test('batchStaticSegmentGroup preserves child meshes inside animated ancestor groups', () => {
  const vehicle = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1f2836 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9 });

  // 10 static fuselage parts across 2 materials
  for (let i = 0; i < 6; i++) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1, 0.2, 1), bodyMat);
    panel.position.set(i * 0.5, 0, 0);
    vehicle.add(panel);
  }
  for (let i = 0; i < 4; i++) {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 1), accentMat);
    trim.position.set(0, 0.3, i * 0.4);
    vehicle.add(trim);
  }

  // Animated spinning rotor assembly where the ancestor group is marked animated
  const rotorAssembly = new THREE.Group();
  rotorAssembly.userData = { animated: true };
  const blade1 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.04, 0.14), bodyMat);
  const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 1.4), bodyMat);
  rotorAssembly.add(blade1, blade2);
  vehicle.add(rotorAssembly);

  const countMeshes = (obj: THREE.Object3D): number => {
    let n = 0;
    obj.traverse((child) => {
      if (child instanceof THREE.Mesh) n++;
    });
    return n;
  };

  assert.equal(countMeshes(vehicle), 12);

  batchStaticSegmentGroup(vehicle);

  // 10 static meshes collapse into 2 batched meshes + 2 preserved animated rotor blades = 4 meshes total
  assert.equal(countMeshes(vehicle), 4);
  assert.equal(rotorAssembly.children.length, 2);
  assert.equal(rotorAssembly.children.includes(blade1), true);
  assert.equal(rotorAssembly.children.includes(blade2), true);
});

