import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { PlayerArmsRig } from './models';
import type { HandsSkinBindings } from './skinMaterials';

export const HANDS_GLB_DRIVE_FILE_ID = '1y1qas-rWjlLAiNDbZmMejDHjD8ZH-adq';
export const HANDS_GLB_LOCAL_URL = './assets/hands.glb';

/** Default uniform scale bringing the GLB elbow-to-fingertip length (~0.473m) into crisp FPS framing. */
export const HANDS_GLB_DEFAULT_SCALE = 1.12;
/** Local elbow pivot offset relative to left/right shoulder pivot (matches RunnerEngine kinematics). */
export const HANDS_GLB_FOREARM_OFFSET = { x: 0, y: -0.015, z: -0.215 } as const;

export type HandsMaterialRole =
  | 'watch_dial'
  | 'watch_crystal'
  | 'watch_metal'
  | 'sleeve_cuff'
  | 'glove_fabric'
  | 'glove_leather'
  | 'skin'
  | 'other';

export interface HandsGlbRig {
  armsRig: PlayerArmsRig;
  meshCount: number;
  textureCount: number;
  hasWatchDial: boolean;
  textures: THREE.Texture[];
  materials: THREE.Material[];
  geometries: THREE.BufferGeometry[];
  dispose: () => void;
}

export interface LoadHandsGlbOptions {
  url?: string;
  maxAnisotropy?: number;
  isSoftwareGl?: boolean;
  castShadow?: boolean;
  receiveShadow?: boolean;
  scale?: number;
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

/**
 * Creates a lightweight, mesh-free placeholder PlayerArmsRig so RunnerEngine can safely run
 * arm kinematics during the brief non-blocking load of public/assets/hands.glb.
 */
export function createEmptyHandsRigPlaceholder(): PlayerArmsRig {
  const group = new THREE.Group();
  group.name = 'handsGlbPlaceholder';
  const leftShoulder = new THREE.Group();
  const rightShoulder = new THREE.Group();
  const leftForearm = new THREE.Group();
  const rightForearm = new THREE.Group();
  const leftHand = new THREE.Group();
  const rightHand = new THREE.Group();
  leftForearm.position.set(
    HANDS_GLB_FOREARM_OFFSET.x,
    HANDS_GLB_FOREARM_OFFSET.y,
    HANDS_GLB_FOREARM_OFFSET.z,
  );
  rightForearm.position.set(
    HANDS_GLB_FOREARM_OFFSET.x,
    HANDS_GLB_FOREARM_OFFSET.y,
    HANDS_GLB_FOREARM_OFFSET.z,
  );
  leftForearm.add(leftHand);
  rightForearm.add(rightHand);
  leftShoulder.add(leftForearm);
  rightShoulder.add(rightForearm);
  group.add(leftShoulder, rightShoulder);
  return {
    group,
    leftShoulder,
    rightShoulder,
    leftForearm,
    rightForearm,
    leftHand,
    rightHand,
  };
}

/**
 * Classifies each GLB mesh name so PBR tuning (watch sapphire crystal, emissive dial,
 * soft matte skin/suede vs coated leather knuckle guard & brushed titanium watch bezel)
 * stays realistic under city daylight, sunset, and night lighting.
 */
export function classifyHandsMaterialRole(meshName: string): HandsMaterialRole {
  const n = meshName.toLowerCase();
  if (n.includes('watch_dial_display')) return 'watch_dial';
  if (n.includes('watch_sapphire_crystal')) return 'watch_crystal';
  if (n.includes('watch_titanium') || n.includes('watch_bezel_screw') || n.includes('watch_pusher')) {
    return 'watch_metal';
  }
  if (n.includes('jacket_sleeve_cuff')) return 'sleeve_cuff';
  if (n.includes('finger_') && n.includes('skin')) return 'skin';
  if (n.includes('forearm_and_hand_skin')) return 'skin';
  if (n.includes('knuckle_guard') || n.includes('leather_wing') || n.includes('velcro_strap')) {
    return 'glove_leather';
  }
  if (n.includes('glove_') || n.includes('seam_') || n.includes('collar')) {
    return 'glove_fabric';
  }
  return 'other';
}

/**
 * Computes a clean uniform scale for an arm mesh group based on its raw Z forearm-to-fingertip length.
 * Falls back to HANDS_GLB_DEFAULT_SCALE if bounds are degenerate.
 */
export function resolveHandsGlbScale(rawLengthZ: number, desiredLength = 0.53): number {
  if (!Number.isFinite(rawLengthZ) || rawLengthZ <= 0.05) {
    return HANDS_GLB_DEFAULT_SCALE;
  }
  return THREE.MathUtils.clamp(desiredLength / rawLengthZ, 0.6, 1.8);
}

/**
 * Resets baked preview-pose rotations on internal elbow/forearm bone nodes (`*_elbow`, `*_forearm`)
 * while preserving their local translations (e.g. `left_forearm.z = -0.1`) so nested attachments
 * such as `GPS_Smartwatch` remain aligned with the dorsal (+Y) surface of the forearm meshes.
 */
export function resetInternalElbowPose(armRoot: THREE.Object3D): void {
  armRoot.traverse((obj) => {
    const name = obj.name;
    if (
      name === 'left_elbow' ||
      name === 'left_forearm' ||
      name === 'right_elbow' ||
      name === 'right_forearm'
    ) {
      obj.quaternion.identity();
    }
  });
}

/**
 * Loads public/assets/hands.glb and mounts Arm_left / Arm_right rigidly onto a standard
 * PlayerArmsRig (elbow pivots aligned straight along -Z, dorsal side & GPS smartwatch facing +Y).
 */
export async function loadHandsGlbRig(
  options: LoadHandsGlbOptions = {},
): Promise<HandsGlbRig> {
  const url = resolveClientUrl(options.url ?? HANDS_GLB_LOCAL_URL);
  const maxAniso = Math.min(16, Math.max(1, options.maxAnisotropy ?? 8));
  const isSoftwareGl = Boolean(options.isSoftwareGl);
  const castShadow = options.castShadow ?? false;
  const receiveShadow = options.receiveShadow ?? !isSoftwareGl;

  const response = await fetch(url, { credentials: 'same-origin' });
  if (!response.ok) {
    throw new Error(`Failed to fetch hands.glb (HTTP ${response.status})`);
  }
  const buffer = await response.arrayBuffer();
  if (buffer.byteLength < 1024) {
    throw new Error(`hands.glb too small (${buffer.byteLength} bytes)`);
  }

  const magic = new DataView(buffer).getUint32(0, true);
  if (magic !== 0x46546c67) {
    throw new Error(`Invalid hands.glb binary header (0x${magic.toString(16)})`);
  }

  const loader = new GLTFLoader();
  loader.setCrossOrigin('anonymous');
  const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
    loader.parse(buffer, '', (parsed) => resolve(parsed), reject);
  });

  const root = gltf.scene;
  const armLeft = root.getObjectByName('Arm_left');
  const armRight = root.getObjectByName('Arm_right');
  if (!armLeft || !armRight) {
    throw new Error('hands.glb missing Arm_left or Arm_right node');
  }

  // Detach from FPS_Viewmodel_Rig and reset root transforms so RunnerEngine's shoulder/elbow pivots
  // drive each forearm + glove + fingers + GPS smartwatch rigidly along -Z with zero seam tearing.
  armLeft.parent?.remove(armLeft);
  armRight.parent?.remove(armRight);
  armLeft.position.set(0, 0, 0);
  armLeft.quaternion.identity();
  armRight.position.set(0, 0, 0);
  armRight.quaternion.identity();

  // Zero internal elbow/forearm rotations so GPS_Smartwatch aligns squarely on dorsal (+Y) left wrist
  resetInternalElbowPose(armLeft);
  resetInternalElbowPose(armRight);

  // Subtle inward FPS pronation roll (~25 deg) matching natural thumb-inward sprint posture
  // while tilting the dorsal knuckle guard & left GPS smartwatch display toward the camera.
  armLeft.rotation.z = -0.44;
  armRight.rotation.z = 0.44;

  const sampleBounds = new THREE.Box3().setFromObject(armLeft);
  const sampleSize = new THREE.Vector3();
  sampleBounds.getSize(sampleSize);
  // Raw forearm-to-fingertip reach is ~0.473m; cuff extends ~0.22m behind elbow -> total ~0.693m
  const forwardReach = Math.max(0.05, -sampleBounds.min.z);
  const armScale = options.scale ?? resolveHandsGlbScale(forwardReach, 0.53);
  armLeft.scale.setScalar(armScale);
  armRight.scale.setScalar(armScale);

  const uniqueMaterials = new Set<THREE.Material>();
  const uniqueTextures = new Set<THREE.Texture>();
  const uniqueGeometries = new Set<THREE.BufferGeometry>();
  const sleeveMats: THREE.MeshStandardMaterial[] = [];
  const cuffMats: THREE.MeshStandardMaterial[] = [];
  const trimMats: THREE.MeshStandardMaterial[] = [];
  const ledMats: THREE.MeshStandardMaterial[] = [];
  let meshCount = 0;
  let hasWatchDial = false;

  const tuneArm = (armRoot: THREE.Object3D): void => {
    armRoot.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) || !obj.geometry) {
        return;
      }
      meshCount += 1;
      uniqueGeometries.add(obj.geometry);
      obj.castShadow = castShadow;
      obj.receiveShadow = receiveShadow;
      // First-person viewmodel sits right near the camera; prevent accidental frustum pop
      obj.frustumCulled = false;

      const role = classifyHandsMaterialRole(obj.name || '');
      if (role === 'watch_dial') hasWatchDial = true;

      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of mats) {
        if (!mat) continue;
        const alreadyTuned = uniqueMaterials.has(mat);
        uniqueMaterials.add(mat);

        if (!(mat instanceof THREE.MeshStandardMaterial)) continue;

        if (!alreadyTuned) {
          const texKeys: Array<
            'map' | 'emissiveMap' | 'roughnessMap' | 'normalMap' | 'metalnessMap' | 'aoMap'
          > = ['map', 'emissiveMap', 'roughnessMap', 'normalMap', 'metalnessMap', 'aoMap'];
          for (const k of texKeys) {
            const tex = mat[k];
            if (tex) {
              uniqueTextures.add(tex);
              tex.anisotropy = Math.max(tex.anisotropy || 1, maxAniso);
              tex.minFilter = THREE.LinearMipmapLinearFilter;
              tex.needsUpdate = true;
            }
          }
          if (mat.map) mat.map.colorSpace = THREE.SRGBColorSpace;
          if (mat.emissiveMap) mat.emissiveMap.colorSpace = THREE.SRGBColorSpace;
        }

        if (role === 'watch_crystal') {
          mat.transparent = true;
          mat.opacity = 0.22;
          mat.depthWrite = false;
          mat.roughness = 0.05;
          mat.metalness = 0.1;
          mat.envMapIntensity = 1.9;
          obj.renderOrder = 2;
        } else if (role === 'watch_dial') {
          mat.emissive.setHex(0xffffff);
          mat.emissiveMap = mat.map;
          mat.emissiveIntensity = 0.78;
          mat.roughness = 0.28;
          mat.metalness = 0.05;
        } else if (role === 'watch_metal') {
          mat.envMapIntensity = Math.max(mat.envMapIntensity ?? 1, 1.65);
          if (!alreadyTuned && !trimMats.includes(mat)) trimMats.push(mat);
        } else if (role === 'sleeve_cuff') {
          mat.envMapIntensity = Math.max(mat.envMapIntensity ?? 1, 0.9);
          if (!alreadyTuned && !sleeveMats.includes(mat)) sleeveMats.push(mat);
        } else if (role === 'glove_leather') {
          mat.envMapIntensity = Math.max(mat.envMapIntensity ?? 1, 1.15);
          if (!alreadyTuned && !cuffMats.includes(mat)) cuffMats.push(mat);
        } else if (role === 'skin') {
          mat.envMapIntensity = 0.75;
        } else {
          mat.envMapIntensity = Math.max(mat.envMapIntensity ?? 1, 0.95);
        }

        mat.needsUpdate = true;
      }
    });
  };

  tuneArm(armLeft);
  tuneArm(armRight);

  const group = new THREE.Group();
  group.name = 'playerHandsGlb';

  const leftShoulder = new THREE.Group();
  leftShoulder.name = 'glbLeftShoulder';
  const rightShoulder = new THREE.Group();
  rightShoulder.name = 'glbRightShoulder';

  const leftForearm = new THREE.Group();
  leftForearm.name = 'glbLeftForearm';
  leftForearm.position.set(
    HANDS_GLB_FOREARM_OFFSET.x,
    HANDS_GLB_FOREARM_OFFSET.y,
    HANDS_GLB_FOREARM_OFFSET.z,
  );
  const rightForearm = new THREE.Group();
  rightForearm.name = 'glbRightForearm';
  rightForearm.position.set(
    HANDS_GLB_FOREARM_OFFSET.x,
    HANDS_GLB_FOREARM_OFFSET.y,
    HANDS_GLB_FOREARM_OFFSET.z,
  );

  // Rigid empty hand anchor nodes so RunnerEngine's wrist rotation hooks stay safe
  const leftHand = new THREE.Group();
  leftHand.name = 'glbLeftHandAnchor';
  const rightHand = new THREE.Group();
  rightHand.name = 'glbRightHandAnchor';

  leftForearm.add(armLeft, leftHand);
  rightForearm.add(armRight, rightHand);
  leftShoulder.add(leftForearm);
  rightShoulder.add(rightForearm);
  group.add(leftShoulder, rightShoulder);

  // Store skin bindings metadata without mutating authentic GLB textures unless skin changed
  const bindings: HandsSkinBindings = {
    sleeveMats,
    cuffMats,
    trimMats,
    ledMats,
  };
  group.userData.isGlbHands = true;
  group.userData.handsSkinBindings = bindings;

  const armsRig: PlayerArmsRig = {
    group,
    leftShoulder,
    rightShoulder,
    leftForearm,
    rightForearm,
    leftHand,
    rightHand,
  };

  const textures = Array.from(uniqueTextures);
  const materials = Array.from(uniqueMaterials);
  const geometries = Array.from(uniqueGeometries);

  return {
    armsRig,
    meshCount,
    textureCount: textures.length,
    hasWatchDial,
    textures,
    materials,
    geometries,
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const t of textures) t.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
