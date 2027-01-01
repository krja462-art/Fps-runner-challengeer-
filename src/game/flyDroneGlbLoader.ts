import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { fetchGlbArrayBuffer } from './glbFetch';
import { batchStaticMeshesByMaterial } from './meshBatcher';

export const FLY_DRONE_GLB_DRIVE_FILE_ID = '12hUlDjyzXugFYWtoPk5JQUW0-QvPfXEi';
export const FLY_DRONE_GLB_LOCAL_URL = './assets/fly_drone.glb';

/** Target full rotor-tip wingspan (meters) when carried overhead by the player's hands in FPS view. */
export const FLY_DRONE_CARRIED_TARGET_SPAN = 2.65;
/** Target full rotor-tip wingspan (meters) for the collectible spinning drone pickup on the track. */
export const FLY_DRONE_PICKUP_TARGET_SPAN = 1.65;

export type DroneMaterialRole =
  | 'led_cyan'
  | 'led_amber'
  | 'led_red'
  | 'led_green'
  | 'beacon'
  | 'spotlight'
  | 'carbon'
  | 'armor'
  | 'metal'
  | 'grip'
  | 'glass'
  | 'strap'
  | 'other';

export interface DroneAlignment {
  scale: number;
  yawRad: number;
  offsetX: number;
  offsetY: number;
  offsetZ: number;
}

export interface DroneRotorEntry {
  node: THREE.Object3D;
  /** Alternating +1 / -1 spin direction like a real hexacopter. */
  spinDir: 1 | -1;
}

export interface FlyDroneClone {
  group: THREE.Group;
  rotors: DroneRotorEntry[];
  leftGripLocal: THREE.Vector3;
  rightGripLocal: THREE.Vector3;
}

export interface FlyDroneGlbRig {
  template: THREE.Group;
  alignment: DroneAlignment;
  meshCount: number;
  textureCount: number;
  rotorCount: number;
  leftGripLocal: THREE.Vector3;
  rightGripLocal: THREE.Vector3;
  textures: THREE.Texture[];
  materials: THREE.Material[];
  geometries: THREE.BufferGeometry[];
  createCarriedClone: (targetSpan?: number) => FlyDroneClone;
  createPickupClone: (targetSpan?: number) => FlyDroneClone;
  dispose: () => void;
}

export interface LoadFlyDroneGlbOptions {
  url?: string;
  maxAnisotropy?: number;
}

/**
 * Classifies Mantis_H6_Drone GLB material names so LEDs, spotlights, carbon booms,
 * armor shell, chrome pistons, and knurled rubber grab-bar grips look realistic under PBR lighting.
 */
export function classifyDroneMaterialRole(materialName: string): DroneMaterialRole {
  const n = materialName.toLowerCase();
  if (n.includes('led_cyan')) return 'led_cyan';
  if (n.includes('led_amber')) return 'led_amber';
  if (n.includes('led_red')) return 'led_red';
  if (n.includes('led_green')) return 'led_green';
  if (n.includes('beacon_core') || n.includes('beacon_dome')) return 'beacon';
  if (n.includes('spotlight_lens')) return 'spotlight';
  if (n.includes('optical_lens')) return 'glass';
  if (n.includes('grip') || n.includes('rubber')) return 'grip';
  if (n.includes('strap')) return 'strap';
  if (n.includes('carbon')) return 'carbon';
  if (n.includes('steel') || n.includes('chrome') || n.includes('copper')) return 'metal';
  if (n.includes('armor') || n.includes('orange') || n.includes('caution')) return 'armor';
  return 'other';
}

/**
 * Computes the Y-axis rotation (radians) needed so the grab-bar axis from Left Grip to Right Grip
 * sits perfectly horizontal along +X (and the drone nose faces forward along -Z).
 */
export function resolveDroneYawAlignment(
  leftGrip: { x: number; z: number },
  rightGrip: { x: number; z: number },
): number {
  const dx = rightGrip.x - leftGrip.x;
  const dz = rightGrip.z - leftGrip.z;
  if (Math.abs(dx) < 1e-5 && Math.abs(dz) < 1e-5) return 0;
  // Rotating around +Y maps (dx, dz) -> (dx*cos + dz*sin, -dx*sin + dz*cos).
  // Setting resulting z' = 0 gives atan2(dz, dx).
  return Math.atan2(dz, dx);
}

/**
 * Computes uniform scale and centering offset so the drone's grab bar midpoint sits cleanly at local (0, 0, 0)
 * when mounted overhead, or bounding-box center when displayed as a pickup.
 */
export function resolveDroneAlignment(
  bounds: THREE.Box3,
  targetSpan = FLY_DRONE_CARRIED_TARGET_SPAN,
  yawRad = 0,
): DroneAlignment {
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  bounds.getSize(size);
  bounds.getCenter(center);
  const rawSpan = Math.max(size.x, size.z, 0.001);
  const scale = targetSpan / rawSpan;
  return {
    scale,
    yawRad,
    offsetX: center.x === 0 ? 0 : -center.x,
    offsetY: center.y === 0 ? 0 : -center.y,
    offsetZ: center.z === 0 ? 0 : -center.z,
  };
}

/**
 * Identifies the 6 main hexacopter rotor blade assemblies (`Arm_*_Rotor_Blades`)
 * so they spin around their local vertical axis without detaching motor housings or guards.
 */
export function isDroneRotorBladeGroupName(nodeName: string): boolean {
  return /^Arm_[A-Z]{2}_Rotor_Blades$/i.test(nodeName.trim());
}

/**
 * Spins all extracted hexacopter rotor assemblies smoothly at high RPM with alternating CW/CCW direction.
 */
export function spinDroneRotors(
  rotors: readonly DroneRotorEntry[],
  dt: number,
  speedRadPerSec = 38,
): void {
  const step = Math.max(0, dt) * speedRadPerSec;
  for (let i = 0; i < rotors.length; i++) {
    const r = rotors[i];
    r.node.rotation.y += step * r.spinDir;
  }
}

function resolveClientUrl(relOrAbs: string): string {
  if (typeof window !== 'undefined' && window.location?.href) {
    try {
      return new URL(relOrAbs, window.location.href).toString();
    } catch {
      return relOrAbs;
    }
  }
  return relOrAbs;
}

function tuneDroneMaterial(mat: THREE.Material, maxAnisotropy: number): void {
  const std = mat as THREE.MeshStandardMaterial;
  const role = classifyDroneMaterialRole(mat.name || '');

  if (std.map) {
    std.map.colorSpace = THREE.SRGBColorSpace;
    std.map.anisotropy = Math.min(maxAnisotropy, 8);
    std.map.needsUpdate = true;
  }
  if (std.normalMap) {
    std.normalMap.anisotropy = Math.min(maxAnisotropy, 4);
  }

  switch (role) {
    case 'led_cyan':
      std.color.setHex(0x67e8f9);
      std.emissive?.setHex(0x06b6d4);
      std.emissiveIntensity = 3.2;
      std.roughness = 0.2;
      std.metalness = 0.0;
      break;
    case 'led_amber':
      std.color.setHex(0xfcd34d);
      std.emissive?.setHex(0xf59e0b);
      std.emissiveIntensity = 3.0;
      std.roughness = 0.22;
      std.metalness = 0.0;
      break;
    case 'led_red':
      std.color.setHex(0xf87171);
      std.emissive?.setHex(0xef4444);
      std.emissiveIntensity = 3.0;
      std.roughness = 0.22;
      std.metalness = 0.0;
      break;
    case 'led_green':
      std.color.setHex(0x4ade80);
      std.emissive?.setHex(0x22c55e);
      std.emissiveIntensity = 2.8;
      std.roughness = 0.22;
      std.metalness = 0.0;
      break;
    case 'beacon':
      std.color.setHex(0xfef08a);
      std.emissive?.setHex(0xf59e0b);
      std.emissiveIntensity = 3.6;
      std.roughness = 0.16;
      break;
    case 'spotlight':
      std.color.setHex(0xf8fafc);
      std.emissive?.setHex(0xfffbeb);
      std.emissiveIntensity = 2.8;
      std.roughness = 0.1;
      break;
    case 'glass':
      std.color.setHex(0x0a1322);
      std.roughness = 0.08;
      std.metalness = 0.25;
      break;
    case 'grip':
      std.roughness = Math.max(0.78, std.roughness ?? 0.85);
      std.metalness = Math.min(0.1, std.metalness ?? 0.05);
      break;
    case 'carbon':
      std.roughness = Math.min(0.42, std.roughness ?? 0.36);
      std.metalness = Math.max(0.32, std.metalness ?? 0.38);
      break;
    case 'metal':
      std.roughness = Math.min(0.36, std.roughness ?? 0.28);
      std.metalness = Math.max(0.78, std.metalness ?? 0.85);
      break;
    case 'armor':
      std.roughness = 0.38;
      std.metalness = 0.35;
      break;
    default:
      break;
  }
  std.needsUpdate = true;
}

function collectCloneRotors(root: THREE.Object3D): DroneRotorEntry[] {
  const rotors: DroneRotorEntry[] = [];
  let idx = 0;
  root.traverse((obj) => {
    if (isDroneRotorBladeGroupName(obj.name || '')) {
      rotors.push({ node: obj, spinDir: idx % 2 === 0 ? 1 : -1 });
      idx += 1;
    }
  });
  return rotors;
}

/**
 * Loads the downloaded Mantis H6 Heavy Grab Drone (`public/assets/fly_drone.glb`),
 * aligns its grab bar horizontally along X facing forward (-Z), tunes PBR LEDs & carbon materials,
 * and exposes helpers for both the overhead carried drone rig and the rotating track pickup.
 */
export async function loadFlyDroneGlbRig(
  options: LoadFlyDroneGlbOptions = {},
): Promise<FlyDroneGlbRig> {
  const maxAnisotropy = Math.max(1, options.maxAnisotropy ?? 4);
  const buffer = await fetchGlbArrayBuffer(options.url ?? FLY_DRONE_GLB_LOCAL_URL, {
    label: 'fly_drone.glb',
    priority: 1,
    attempts: 3,
    timeoutMs: 30_000,
  });
  const loader = new GLTFLoader();
  loader.setCrossOrigin('anonymous');
  const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
    loader.parse(buffer, '', (parsed) => resolve(parsed), reject);
  });

  const rawRoot = gltf.scene;
  rawRoot.updateMatrixWorld(true);

  const textures = new Set<THREE.Texture>();
  const materials = new Set<THREE.Material>();
  const geometries = new Set<THREE.BufferGeometry>();
  let meshCount = 0;

  rawRoot.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      meshCount += 1;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.frustumCulled = false;
      if (mesh.geometry) geometries.add(mesh.geometry);
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if (!m) continue;
        if (!materials.has(m)) {
          materials.add(m);
          tuneDroneMaterial(m, maxAnisotropy);
        }
        const std = m as THREE.MeshStandardMaterial;
        if (std.map) textures.add(std.map);
        if (std.normalMap) textures.add(std.normalMap);
        if (std.roughnessMap) textures.add(std.roughnessMap);
        if (std.metalnessMap) textures.add(std.metalnessMap);
        if (std.emissiveMap) textures.add(std.emissiveMap);
      }
    }
  });

  // Measure Grab Bar grip endpoints in rawRoot world space to compute exact yaw alignment
  const gripLObj = rawRoot.getObjectByName('Grab_Bar_Grip_L');
  const gripRObj = rawRoot.getObjectByName('Grab_Bar_Grip_R');
  const rawGripL = new THREE.Vector3(-0.34, -1.04, -0.19);
  const rawGripR = new THREE.Vector3(0.38, -1.04, 0.11);
  if (gripLObj) {
    new THREE.Box3().setFromObject(gripLObj).getCenter(rawGripL);
  }
  if (gripRObj) {
    new THREE.Box3().setFromObject(gripRObj).getCenter(rawGripR);
  }

  const yawRad = resolveDroneYawAlignment(rawGripL, rawGripR);

  // Build normalized template wrapper where Grab Bar is horizontal across X, facing -Z
  const alignedRoot = new THREE.Group();
  alignedRoot.name = 'MantisH6DroneAligned';
  alignedRoot.rotation.y = yawRad;
  alignedRoot.add(rawRoot);
  alignedRoot.updateMatrixWorld(true);

  const bounds = new THREE.Box3().setFromObject(alignedRoot);
  const alignment = resolveDroneAlignment(bounds, FLY_DRONE_CARRIED_TARGET_SPAN, yawRad);

  // Compute exact aligned grab bar center & grip positions (unit-scale aligned space)
  const unitGripL = new THREE.Vector3(-0.36, -1.04, 0);
  const unitGripR = new THREE.Vector3(0.36, -1.04, 0);
  if (gripLObj) new THREE.Box3().setFromObject(gripLObj).getCenter(unitGripL);
  if (gripRObj) new THREE.Box3().setFromObject(gripRObj).getCenter(unitGripR);
  const unitGripMid = unitGripL.clone().add(unitGripR).multiplyScalar(0.5);

  // Collect rotor blade assemblies in aligned space so they stay independently animated
  const rotorClonesRoot = new THREE.Group();
  rotorClonesRoot.name = 'BatchedDroneRotors';
  const alignedInv = new THREE.Matrix4().copy(alignedRoot.matrixWorld).invert();
  rawRoot.traverse((obj) => {
    if (!isDroneRotorBladeGroupName(obj.name || '')) return;
    const rotorClone = obj.clone(true);
    const localMat = new THREE.Matrix4().multiplyMatrices(alignedInv, obj.matrixWorld);
    localMat.decompose(rotorClone.position, rotorClone.quaternion, rotorClone.scale);
    rotorClone.name = obj.name;
    rotorClonesRoot.add(rotorClone);
  });

  // Batch all static non-rotor meshes by material (~287 meshes -> ~15 draw calls per drone!)
  const batchedBody = batchStaticMeshesByMaterial(alignedRoot, {
    shouldSkipSubtree: (obj) => isDroneRotorBladeGroupName(obj.name || ''),
    castShadow: false,
    receiveShadow: false,
  });
  batchedBody.mergedGeometries.forEach((g) => geometries.add(g));

  const optimizedTemplate = new THREE.Group();
  optimizedTemplate.name = 'MantisH6DroneBatched';
  optimizedTemplate.add(batchedBody.mergedGroup, rotorClonesRoot);

  const rotorNames = collectCloneRotors(optimizedTemplate).length;

  const buildClone = (targetSpan: number, anchorAtGripBar: boolean): FlyDroneClone => {
    const rawSize = new THREE.Vector3();
    bounds.getSize(rawSize);
    const span = Math.max(rawSize.x, rawSize.z, 0.001);
    const s = targetSpan / span;

    const cloneGroup = new THREE.Group();
    cloneGroup.name = anchorAtGripBar ? 'FlyDroneCarriedClone' : 'FlyDronePickupClone';

    const inner = optimizedTemplate.clone(true);
    inner.scale.setScalar(s);
    if (anchorAtGripBar) {
      // Anchor directly at the midpoint of the player's grab bar (0, 0, 0) so hands grip it tightly!
      inner.position.set(-unitGripMid.x * s, -unitGripMid.y * s, -unitGripMid.z * s);
    } else {
      const c = new THREE.Vector3();
      bounds.getCenter(c);
      inner.position.set(-c.x * s, -c.y * s, -c.z * s);
    }
    cloneGroup.add(inner);

    const rotors = collectCloneRotors(inner);
    const leftGripLocal = unitGripL.clone().sub(unitGripMid).multiplyScalar(s);
    const rightGripLocal = unitGripR.clone().sub(unitGripMid).multiplyScalar(s);

    return {
      group: cloneGroup,
      rotors,
      leftGripLocal,
      rightGripLocal,
    };
  };

  return {
    template: optimizedTemplate,
    alignment,
    meshCount: batchedBody.mergedMeshCount + rotorNames,
    textureCount: textures.size,
    rotorCount: rotorNames,
    leftGripLocal: unitGripL.clone().sub(unitGripMid).multiplyScalar(alignment.scale),
    rightGripLocal: unitGripR.clone().sub(unitGripMid).multiplyScalar(alignment.scale),
    textures: Array.from(textures),
    materials: Array.from(materials),
    geometries: Array.from(geometries),
    createCarriedClone: (targetSpan = FLY_DRONE_CARRIED_TARGET_SPAN) =>
      buildClone(targetSpan, true),
    createPickupClone: (targetSpan = FLY_DRONE_PICKUP_TARGET_SPAN) =>
      buildClone(targetSpan, false),
    dispose: () => {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
      geometries.forEach((g) => g.dispose());
    },
  };
}
