import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { BoardSkinConfig } from './shopCatalog';
import type { HoverboardTrailConfig } from './types';

export const HOVERBOARD_GLB_DRIVE_FILE_ID = '1ePU0EiePoQRYuBw0DiacDC5XIXBrsWUS';
export const HOVERBOARD_GLB_LOCAL_URL = './assets/hoverboard.glb';

/** Target hoverboard length (meters) matching first-person camera framing & lane proportions. */
export const HOVERBOARD_GLB_TARGET_LENGTH = 2.40;
/** Mini pickup length (meters) used for floating hoverboard power-up icons on the road. */
export const HOVERBOARD_GLB_PICKUP_LENGTH = 0.96;

/**
 * In the downloaded hoverboard.glb:
 *   - Light_HeadlightBar_Emitter sits at +Z (z = +1.97..+2.26)
 *   - GripFront_Pad_* sits at +Z (z = +0.54..+0.78)
 *   - GripRear_Pad_* sits at -Z (z = -0.78..-0.54)
 * Rotating Y by Math.PI puts the nose/headlight bar facing straight forward along -Z.
 */
export const HOVERBOARD_GLB_YAW_RAD = Math.PI;

export interface HoverboardGlbAlignment {
  scale: number;
  yawRad: number;
  offsetX: number;
  offsetY: number;
  offsetZ: number;
  size: { x: number; y: number; z: number };
}

export interface HoverboardGlbRig {
  template: THREE.Group;
  alignment: HoverboardGlbAlignment;
  meshCount: number;
  textureCount: number;
  accentMaterials: THREE.MeshStandardMaterial[];
  warmAccentMaterials: THREE.MeshStandardMaterial[];
  textures: THREE.Texture[];
  materials: THREE.Material[];
  geometries: THREE.BufferGeometry[];
  createPlayerHoverboard: (trail: HoverboardTrailConfig, skin?: BoardSkinConfig) => {
    group: THREE.Group;
    glowMat: THREE.MeshStandardMaterial;
  };
  createPickupInstance: () => THREE.Group;
  applySkin: (primaryHex: number, secondaryHex?: number) => void;
  dispose: () => void;
}

export interface LoadHoverboardGlbOptions {
  url?: string;
  maxAnisotropy?: number;
  isSoftwareGl?: boolean;
  castShadow?: boolean;
  receiveShadow?: boolean;
  targetLength?: number;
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
 * Computes uniform scale and centering offsets for the hoverboard GLB after rotating nose toward -Z.
 * Keeps the deck center at `(0, 0, 0)` so roll/pitch/yaw pivoting feels balanced underfoot.
 */
export function resolveHoverboardGlbAlignment(
  rawBounds: THREE.Box3,
  targetLength = HOVERBOARD_GLB_TARGET_LENGTH,
  yawRad = HOVERBOARD_GLB_YAW_RAD,
): HoverboardGlbAlignment {
  const sizeVec = new THREE.Vector3();
  const centerVec = new THREE.Vector3();
  rawBounds.getSize(sizeVec);
  rawBounds.getCenter(centerVec);

  const rawLength = Math.max(0.001, sizeVec.z);
  const scale = targetLength / rawLength;

  return {
    scale,
    yawRad,
    offsetX: -centerVec.x,
    offsetY: -centerVec.y,
    offsetZ: -centerVec.z,
    size: {
      x: sizeVec.x * scale,
      y: sizeVec.y * scale,
      z: sizeVec.z * scale,
    },
  };
}

/**
 * Classifies whether a GLB material is a glowing cyan/cool LED accent that should
 * dynamically match the equipped hoverboard skin color.
 */
export function isHoverboardAccentMaterial(
  mat: Pick<THREE.MeshStandardMaterial, 'emissive' | 'emissiveMap'>,
): 'cool_accent' | 'warm_marker' | 'none' {
  if (mat.emissiveMap) return 'none';
  const r = mat.emissive?.r ?? 0;
  const g = mat.emissive?.g ?? 0;
  const b = mat.emissive?.b ?? 0;
  const strength = Math.max(r, g, b);
  if (strength < 0.25) return 'none';
  // Warm amber/orange rear indicators keep their authentic aviation-amber tone
  if (r > b * 1.4 && r > 0.5) return 'warm_marker';
  // Cool cyan/white LED trims, plasma rings & emitters follow the equipped board skin
  return 'cool_accent';
}

export async function loadHoverboardGlbRig(
  options: LoadHoverboardGlbOptions = {},
): Promise<HoverboardGlbRig> {
  const url = resolveClientUrl(options.url ?? HOVERBOARD_GLB_LOCAL_URL);
  const maxAniso = Math.min(16, Math.max(1, options.maxAnisotropy ?? 8));
  const isSoftwareGl = Boolean(options.isSoftwareGl);
  const castShadow = options.castShadow ?? !isSoftwareGl;
  const receiveShadow = options.receiveShadow ?? true;
  const targetLength = options.targetLength ?? HOVERBOARD_GLB_TARGET_LENGTH;

  const response = await fetch(url, { credentials: 'same-origin' });
  if (!response.ok) {
    throw new Error(`Failed to fetch hoverboard.glb (HTTP ${response.status})`);
  }
  const buffer = await response.arrayBuffer();
  if (buffer.byteLength < 1024) {
    throw new Error(`hoverboard.glb too small (${buffer.byteLength} bytes)`);
  }

  const magic = new DataView(buffer).getUint32(0, true);
  if (magic !== 0x46546c67) {
    throw new Error(`Invalid hoverboard.glb binary header (0x${magic.toString(16)})`);
  }

  const loader = new GLTFLoader();
  loader.setCrossOrigin('anonymous');
  const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
    loader.parse(buffer, '', (parsed) => resolve(parsed), reject);
  });

  const root = gltf.scene;
  // Orient front headlight bar & front grip pads along -Z (player's forward direction)
  root.rotation.y = HOVERBOARD_GLB_YAW_RAD;
  root.updateMatrixWorld(true);

  const rawBounds = new THREE.Box3().setFromObject(root);
  const alignment = resolveHoverboardGlbAlignment(rawBounds, targetLength, HOVERBOARD_GLB_YAW_RAD);

  const template = new THREE.Group();
  template.name = 'hoverboardGlbTemplate';
  const pivot = new THREE.Group();
  pivot.position.set(alignment.offsetX, alignment.offsetY, alignment.offsetZ);
  pivot.add(root);
  template.add(pivot);
  template.scale.setScalar(alignment.scale);
  template.updateMatrixWorld(true);

  const uniqueMaterials = new Set<THREE.Material>();
  const uniqueTextures = new Set<THREE.Texture>();
  const uniqueGeometries = new Set<THREE.BufferGeometry>();
  const accentMaterials: THREE.MeshStandardMaterial[] = [];
  const warmAccentMaterials: THREE.MeshStandardMaterial[] = [];
  let meshCount = 0;

  template.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) || !obj.geometry) return;
    meshCount += 1;
    uniqueGeometries.add(obj.geometry);
    obj.castShadow = castShadow;
    obj.receiveShadow = receiveShadow;

    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      if (!mat || uniqueMaterials.has(mat)) continue;
      uniqueMaterials.add(mat);

      if (mat instanceof THREE.MeshStandardMaterial) {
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

        const accentRole = isHoverboardAccentMaterial(mat);
        if (accentRole === 'cool_accent') {
          accentMaterials.push(mat);
          mat.emissiveIntensity = Math.max(mat.emissiveIntensity || 1, 1.85);
          mat.toneMapped = false;
        } else if (accentRole === 'warm_marker') {
          warmAccentMaterials.push(mat);
          mat.emissiveIntensity = Math.max(mat.emissiveIntensity || 1, 1.45);
          mat.toneMapped = false;
        } else if (mat.emissiveMap) {
          mat.emissiveIntensity = Math.max(mat.emissiveIntensity || 1, 1.25);
          mat.envMapIntensity = Math.max(mat.envMapIntensity ?? 1, 1.6);
        } else {
          mat.envMapIntensity = Math.max(mat.envMapIntensity ?? 1, 1.45);
        }

        if (mat instanceof THREE.MeshPhysicalMaterial) {
          mat.clearcoat = Math.max(mat.clearcoat ?? 0, 0.45);
          mat.envMapIntensity = Math.max(mat.envMapIntensity ?? 1, 1.65);
        }

        mat.needsUpdate = true;
      }
    }
  });

  const materials = Array.from(uniqueMaterials);
  const textures = Array.from(uniqueTextures);
  const geometries = Array.from(uniqueGeometries);

  const applySkin = (primaryHex: number, _secondaryHex?: number): void => {
    for (let i = 0; i < accentMaterials.length; i++) {
      const m = accentMaterials[i];
      m.emissive.setHex(primaryHex);
      m.color.setHex(primaryHex).lerp(new THREE.Color(0xffffff), 0.35);
    }
  };

  return {
    template,
    alignment,
    meshCount,
    textureCount: textures.length,
    accentMaterials,
    warmAccentMaterials,
    textures,
    materials,
    geometries,
    applySkin,
    createPlayerHoverboard: (trail: HoverboardTrailConfig, skin?: BoardSkinConfig) => {
      const primaryHex = skin?.primaryHex ?? trail.primaryHex;
      const secondaryHex = skin?.secondaryHex ?? trail.secondaryHex;

      const group = new THREE.Group();
      group.name = 'playerHoverboardGlb';

      const modelClone = template.clone(true);
      group.add(modelClone);

      // Sync the glow material hook used by RunnerEngine & BoardSkin updater
      const glowMat = new THREE.MeshStandardMaterial({
        color: primaryHex,
        emissive: primaryHex,
        emissiveIntensity: 2.0,
        roughness: 0.16,
      });

      // Lightweight plasma exhaust flames anchored cleanly at rear nacelle outlets (+Z)
      const plasmaMat = new THREE.MeshBasicMaterial({
        color: primaryHex,
        transparent: true,
        opacity: 0.82,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });
      const plasmaCoreMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });

      const flameGeo = new THREE.ConeGeometry(0.068, 0.56, 12);
      flameGeo.rotateX(Math.PI / 2);
      const innerFlameGeo = new THREE.ConeGeometry(0.036, 0.32, 10);
      innerFlameGeo.rotateX(Math.PI / 2);
      const thrusterFlames: THREE.Mesh[] = [];
      const rearZ = alignment.size.z * 0.44;
      const outletSpreadX = alignment.size.x * 0.28;
      for (const sx of [-outletSpreadX, outletSpreadX]) {
        const flame = new THREE.Mesh(flameGeo, plasmaMat);
        flame.position.set(sx, -0.025, rearZ + 0.24);
        const innerFlame = new THREE.Mesh(innerFlameGeo, plasmaCoreMat);
        innerFlame.position.set(sx, -0.025, rearZ + 0.12);
        group.add(flame, innerFlame);
        thrusterFlames.push(flame);
      }

      // Soft anti-grav magnetic halo & asphalt cushion glow
      const activeAuraGeo = new THREE.TorusGeometry(0.68, 0.018, 8, 32);
      activeAuraGeo.rotateX(Math.PI / 2);
      const activeAuraMat = new THREE.MeshBasicMaterial({
        color: primaryHex,
        transparent: true,
        opacity: 0.58,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });
      const activeAuraRing = new THREE.Mesh(activeAuraGeo, activeAuraMat);
      activeAuraRing.position.set(0, -alignment.size.y * 0.45, 0);
      activeAuraRing.scale.set(0.76, 1, 1.66);
      group.add(activeAuraRing);

      const groundCushionGeo = new THREE.RingGeometry(0.24, 0.58, 28);
      groundCushionGeo.rotateX(-Math.PI / 2);
      const groundCushionMat = new THREE.MeshBasicMaterial({
        color: secondaryHex,
        transparent: true,
        opacity: 0.46,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });
      const groundCushion = new THREE.Mesh(groundCushionGeo, groundCushionMat);
      groundCushion.position.set(0, -0.29, 0);
      groundCushion.scale.set(0.84, 1, 1.62);
      group.add(groundCushion);

      // Subtle front headlight bloom cores flanking the GLB nose bar (-Z)
      const noseCoreGeo = new THREE.SphereGeometry(0.045, 10, 8);
      const noseFlareMat = new THREE.MeshBasicMaterial({
        color: primaryHex,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });
      const noseZ = -alignment.size.z * 0.48;
      const noseFlareL = new THREE.Mesh(noseCoreGeo, noseFlareMat);
      noseFlareL.position.set(-alignment.size.x * 0.24, 0.01, noseZ);
      const noseFlareR = new THREE.Mesh(noseCoreGeo, noseFlareMat);
      noseFlareR.position.set(alignment.size.x * 0.24, 0.01, noseZ);
      group.add(noseFlareL, noseFlareR);

      applySkin(primaryHex, secondaryHex);

      group.userData.isGlbHoverboard = true;
      group.userData.thrusterFlames = thrusterFlames;
      group.userData.activeAuraRing = activeAuraRing;
      group.userData.groundCushion = groundCushion;
      group.userData.activeAuraMat = activeAuraMat;
      group.userData.groundCushionMat = groundCushionMat;
      group.userData.noseFlareMat = noseFlareMat;
      group.userData.plasmaMat = plasmaMat;
      group.userData.hoverboardAccentMaterials = accentMaterials;

      return { group, glowMat };
    },
    createPickupInstance: () => {
      const pickupGroup = new THREE.Group();
      pickupGroup.name = 'hoverboardGlbPickup';
      const clone = template.clone(true);
      const pickupScale = HOVERBOARD_GLB_PICKUP_LENGTH / Math.max(0.001, alignment.size.z);
      clone.scale.multiplyScalar(pickupScale);
      clone.rotation.set(0.28, -0.35, 0.24);
      pickupGroup.add(clone);
      pickupGroup.userData.isGlbHoverboardPickup = true;
      return pickupGroup;
    },
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const t of textures) t.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
