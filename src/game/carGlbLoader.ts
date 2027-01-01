import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { fetchGlbArrayBuffer } from './glbFetch';
import { batchStaticMeshesByMaterial } from './meshBatcher';
import type { SharedAssets } from './models';

export const CAR_GLB_DRIVE_FILE_ID = '1OWMg_nqE_KSnCxiCTMMBEmMtP9MfD1ND';
export const CAR_GLB_LOCAL_URL = './assets/cars.glb';

/** Slightly larger than 1.0 so the GLB sedan matches 1.75m player eye height & lane scale. */
export const CAR_GLB_TARGET_SCALE = 1.06;

export interface CarGlbPaintSwatch {
  name: string;
  hex: number;
  metalness: number;
  roughness: number;
  clearcoat: number;
  clearcoatRoughness: number;
}

export const CAR_GLB_PAINT_PALETTE: readonly CarGlbPaintSwatch[] = [
  { name: 'Rosso Corsa Metallic', hex: 0xc41e2a, metalness: 0.72, roughness: 0.21, clearcoat: 1.0, clearcoatRoughness: 0.045 },
  { name: 'Miami Riviera Blue', hex: 0x1b6ec2, metalness: 0.70, roughness: 0.20, clearcoat: 1.0, clearcoatRoughness: 0.045 },
  { name: 'Emerald Racing Green', hex: 0x146b48, metalness: 0.74, roughness: 0.21, clearcoat: 1.0, clearcoatRoughness: 0.05 },
  { name: 'Papaya Sunset Orange', hex: 0xd95f18, metalness: 0.68, roughness: 0.21, clearcoat: 1.0, clearcoatRoughness: 0.05 },
  { name: 'Sunburst Racing Yellow', hex: 0xdcb01c, metalness: 0.58, roughness: 0.20, clearcoat: 1.0, clearcoatRoughness: 0.05 },
  { name: 'Mineral Glacier White', hex: 0xe8edf2, metalness: 0.42, roughness: 0.20, clearcoat: 1.0, clearcoatRoughness: 0.045 },
  { name: 'Obsidian Black Metallic', hex: 0x14171d, metalness: 0.84, roughness: 0.18, clearcoat: 1.0, clearcoatRoughness: 0.04 },
  { name: 'Royal Amethyst Pearl', hex: 0x5b2d7a, metalness: 0.76, roughness: 0.21, clearcoat: 1.0, clearcoatRoughness: 0.05 },
  { name: 'Electric Lagoon Teal', hex: 0x127885, metalness: 0.72, roughness: 0.21, clearcoat: 1.0, clearcoatRoughness: 0.05 },
  { name: 'Guards Cobalt Blue', hex: 0x1e438a, metalness: 0.78, roughness: 0.20, clearcoat: 1.0, clearcoatRoughness: 0.045 },
  { name: 'Crimson Burgundy Pearl', hex: 0x7a162d, metalness: 0.76, roughness: 0.21, clearcoat: 1.0, clearcoatRoughness: 0.05 },
  { name: 'Champagne Bronze Metallic', hex: 0xb09168, metalness: 0.78, roughness: 0.22, clearcoat: 0.98, clearcoatRoughness: 0.055 },
  { name: 'Iridium Liquid Silver', hex: 0xb4bcc7, metalness: 0.88, roughness: 0.19, clearcoat: 1.0, clearcoatRoughness: 0.045 },
  { name: 'Porsche Chalk Grey', hex: 0xc0c6cc, metalness: 0.48, roughness: 0.22, clearcoat: 1.0, clearcoatRoughness: 0.05 },
] as const;

export interface CarGlbPaintVariant {
  name: string;
  hex: number;
  materials: THREE.Material[];
}

export interface CarGlbAlignment {
  scale: number;
  offsetX: number;
  offsetY: number;
  offsetZ: number;
}

export interface CarGlbRig {
  template: THREE.Group;
  alignment: CarGlbAlignment;
  meshCount: number;
  textureCount: number;
  paintVariants: CarGlbPaintVariant[];
  textures: THREE.Texture[];
  materials: THREE.Material[];
  geometries: THREE.BufferGeometry[];
  createCarInstance: (variant: number, assets: SharedAssets) => THREE.Group;
  applyPaintVariant: (group: THREE.Group, variant: number) => void;
  dispose: () => void;
}

export interface LoadCarGlbOptions {
  url?: string;
  maxAnisotropy?: number;
  isSoftwareGl?: boolean;
  castShadow?: boolean;
  receiveShadow?: boolean;
}

let sharedCarGlbShadowGeo: THREE.PlaneGeometry | null = null;
let sharedCarGlbShadowMat: THREE.MeshBasicMaterial | null = null;
let sharedBeamConeGeo: THREE.ConeGeometry | null = null;
let sharedFlareGeo: THREE.PlaneGeometry | null = null;
let sharedGroundPoolGeo: THREE.PlaneGeometry | null = null;

/**
 * Resolves a deterministic positive palette index for any signed or unsigned variant seed.
 */
export function resolveCarGlbPaintIndex(
  variant: number,
  paletteLength = CAR_GLB_PAINT_PALETTE.length,
): number {
  const safeLen = Math.max(1, paletteLength);
  const n = Math.trunc(Number.isFinite(variant) ? variant : 0);
  return ((n % safeLen) + safeLen) % safeLen;
}

/**
 * Computes centering & grounding offsets for the downloaded GLB car template
 * so tire bottoms sit flush at `y = 0` and X/Z are centered on the lane origin.
 */
export function resolveCarGlbAlignment(
  bounds: THREE.Box3,
  targetScale = CAR_GLB_TARGET_SCALE,
): CarGlbAlignment {
  const center = new THREE.Vector3();
  bounds.getCenter(center);
  return {
    scale: targetScale,
    offsetX: -center.x,
    offsetY: -bounds.min.y,
    offsetZ: -center.z,
  };
}

/**
 * Translates all child mesh geometries inside a wheel group so the group's local origin
 * sits directly at its bounding-box center `(cx, cy, cz)`, enabling true axle spin.
 */
export function computeRepivotedWheelOffset(wheelCenter: THREE.Vector3): THREE.Vector3 {
  return new THREE.Vector3(-wheelCenter.x, -wheelCenter.y, -wheelCenter.z);
}

/**
 * Straightens any baked steering rotation on a GLB wheel node (`Wheel_FL` / `Wheel_FR`),
 * detaches stationary `BrakeCaliper` meshes so they do not spin, and aligns the
 * spinning wheel pivot onto the exact `Tire` axle center so `rotation.x` rolls purely straight
 * along +Z with zero zig-zag or lateral wobble.
 */
export function straightenAndRepivotWheelNode(wheelObj: THREE.Object3D): THREE.Group | null {
  const parent = wheelObj.parent;
  if (!parent) return null;

  // 1. Remove baked steering yaw/toe (cars.glb has ~15 deg / ~12 deg baked on front wheels)
  wheelObj.rotation.set(0, 0, 0);
  wheelObj.quaternion.identity();
  wheelObj.updateMatrixWorld(true);

  // 2. Keep BrakeCalipers stationary on the hub carrier instead of spinning with the tire
  const calipers: THREE.Object3D[] = [];
  wheelObj.traverse((child) => {
    if (child.name && child.name.toLowerCase().includes('caliper')) {
      calipers.push(child);
    }
  });
  for (let i = 0; i < calipers.length; i++) {
    parent.attach(calipers[i]);
  }
  wheelObj.updateMatrixWorld(true);

  // 3. Measure true rotation center from the symmetric Tire mesh (falls back to whole wheel minus caliper)
  const tireObj = wheelObj.getObjectByName('Tire') ?? wheelObj;
  const box = new THREE.Box3().setFromObject(tireObj);
  if (box.isEmpty()) return null;

  const worldCenter = new THREE.Vector3();
  box.getCenter(worldCenter);

  const localCenter = parent.worldToLocal(worldCenter.clone());
  const pivot = new THREE.Group();
  pivot.name = `${wheelObj.name}_pivot`;
  pivot.position.copy(localCenter);
  parent.add(pivot);

  // 4. Transfer spinning wheel meshes (tire, rim, spokes, rotor) into straight pivot space
  wheelObj.updateMatrixWorld(true);
  const invWorldCenter = worldCenter.clone().negate();
  const meshes: THREE.Mesh[] = [];
  wheelObj.traverse((child) => {
    if (child instanceof THREE.Mesh && child.geometry) {
      meshes.push(child);
    }
  });

  for (let i = 0; i < meshes.length; i++) {
    const m = meshes[i];
    m.geometry = m.geometry.clone();
    m.geometry.applyMatrix4(m.matrixWorld);
    m.geometry.translate(invWorldCenter.x, invWorldCenter.y, invWorldCenter.z);
    m.position.set(0, 0, 0);
    m.rotation.set(0, 0, 0);
    m.quaternion.identity();
    m.scale.set(1, 1, 1);
    pivot.add(m);
  }

  parent.remove(wheelObj);
  pivot.updateMatrixWorld(true);
  return pivot;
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

function isBodyShellPaintMesh(obj: THREE.Object3D): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (cur.name === 'BodyShell' || cur.name === 'RoofAndPillars') {
      return true;
    }
    cur = cur.parent;
  }
  return false;
}

export function isVehicleGlassMaterialName(name?: string | null): boolean {
  const lower = (name || '').toLowerCase();
  return (
    lower.includes('glass') ||
    lower.includes('window') ||
    lower.includes('windshield') ||
    lower.includes('glazing') ||
    lower.includes('tinted')
  );
}

export async function loadCarGlbRig(options: LoadCarGlbOptions = {}): Promise<CarGlbRig> {
  const maxAniso = Math.min(16, Math.max(1, options.maxAnisotropy ?? 8));
  const isSoftwareGl = Boolean(options.isSoftwareGl);
  const castShadow = options.castShadow ?? !isSoftwareGl;
  const receiveShadow = options.receiveShadow ?? true;

  const buffer = await fetchGlbArrayBuffer(options.url ?? CAR_GLB_LOCAL_URL, {
    label: 'cars.glb',
    priority: 1,
    attempts: 3,
    timeoutMs: 30_000,
  });

  const loader = new GLTFLoader();
  loader.setCrossOrigin('anonymous');
  const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
    loader.parse(buffer, '', (parsed) => resolve(parsed), reject);
  });

  const root = gltf.scene;
  root.updateMatrixWorld(true);

  // Straighten baked front steering yaw and re-pivot wheels cleanly around true Tire axle centers
  for (const wheelName of ['Wheel_FL', 'Wheel_FR', 'Wheel_RL', 'Wheel_RR']) {
    const wheelObj = root.getObjectByName(wheelName);
    if (wheelObj) {
      straightenAndRepivotWheelNode(wheelObj);
    }
  }
  root.updateMatrixWorld(true);

  const bounds = new THREE.Box3().setFromObject(root);
  const alignment = resolveCarGlbAlignment(bounds, CAR_GLB_TARGET_SCALE);

  const wrapper = new THREE.Group();
  wrapper.name = 'carGlbTemplate';
  root.position.set(alignment.offsetX, alignment.offsetY, alignment.offsetZ);
  wrapper.add(root);
  wrapper.scale.setScalar(alignment.scale);
  wrapper.updateMatrixWorld(true);

  const uniqueMaterials = new Set<THREE.Material>();
  const uniqueTextures = new Set<THREE.Texture>();
  const uniqueGeometries = new Set<THREE.BufferGeometry>();
  const sourcePaintMaterials: THREE.Material[] = [];
  const sourcePaintSlotByMat = new Map<THREE.Material, number>();
  let meshCount = 0;

  wrapper.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh) || !obj.geometry) return;
    meshCount += 1;
    uniqueGeometries.add(obj.geometry);
    obj.castShadow = castShadow;
    obj.receiveShadow = receiveShadow;

    const isBodyPaint = isBodyShellPaintMesh(obj);
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];

    if (isBodyPaint && !Array.isArray(obj.material) && obj.material) {
      let slot = sourcePaintSlotByMat.get(obj.material);
      if (slot === undefined) {
        slot = sourcePaintMaterials.length;
        sourcePaintMaterials.push(obj.material);
        sourcePaintSlotByMat.set(obj.material, slot);
      }
      obj.userData.glbPaintSlot = slot;
    }

    for (const mat of mats) {
      if (!mat || uniqueMaterials.has(mat)) continue;
      uniqueMaterials.add(mat);

      const isGlassByName = isVehicleGlassMaterialName(mat.name);
      const isTransmissiveGlass =
        mat instanceof THREE.MeshPhysicalMaterial && mat.transmission > 0;

      if (isTransmissiveGlass || (isGlassByName && mat instanceof THREE.MeshStandardMaterial)) {
        // Glossy limo-black opaque tinted glass: hides interior details & eliminates transmission double-render pass
        if (mat instanceof THREE.MeshPhysicalMaterial) {
          mat.transmission = 0;
          mat.clearcoat = 1.0;
          mat.clearcoatRoughness = 0.04;
          mat.reflectivity = 0.92;
        }
        mat.transparent = false;
        mat.opacity = 1.0;
        mat.depthWrite = true;
        mat.map = null;
        mat.alphaMap = null;
        mat.color.setHex(0x05070c);
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0;
        mat.metalness = 0.78;
        mat.roughness = 0.08;
        mat.envMapIntensity = 0.94;
        mat.userData.baseEnvMapIntensity = 0.94;
        mat.needsUpdate = true;
        continue;
      }

      if (mat instanceof THREE.MeshStandardMaterial) {
        const texKeys: Array<
          'map' | 'emissiveMap' | 'roughnessMap' | 'normalMap' | 'bumpMap' | 'metalnessMap' | 'aoMap'
        > = ['map', 'emissiveMap', 'roughnessMap', 'normalMap', 'bumpMap', 'metalnessMap', 'aoMap'];
        for (const k of texKeys) {
          const tex = mat[k];
          if (tex) {
            uniqueTextures.add(tex);
            tex.anisotropy = Math.max(tex.anisotropy || 1, maxAniso);
            tex.minFilter = THREE.LinearMipmapLinearFilter;
            tex.magFilter = THREE.LinearFilter;
            tex.needsUpdate = true;
          }
        }
        if (mat.normalMap) {
          mat.normalScale.set(
            Math.max(Math.abs(mat.normalScale.x), 1.28),
            Math.max(Math.abs(mat.normalScale.y), 1.28),
          );
        }
        if (mat.map) mat.map.colorSpace = THREE.SRGBColorSpace;
        if (mat.emissiveMap) mat.emissiveMap.colorSpace = THREE.SRGBColorSpace;

        const matLower = (mat.name || '').toLowerCase();
        if (matLower.includes('tire') || matLower.includes('rubber')) {
          mat.roughness = Math.max(mat.roughness, 0.84);
          mat.metalness = Math.min(mat.metalness, 0.06);
          mat.envMapIntensity = 0.36;
        } else if (
          matLower.includes('chrome') ||
          matLower.includes('rim') ||
          matLower.includes('alloy') ||
          matLower.includes('brake') ||
          matLower.includes('disc')
        ) {
          mat.metalness = Math.max(mat.metalness, 0.84);
          mat.roughness = Math.min(mat.roughness, 0.22);
          mat.envMapIntensity = 1.18;
        } else {
          mat.envMapIntensity = Math.min(mat.envMapIntensity ?? 1, 1.05);
        }
        mat.userData.baseEnvMapIntensity = mat.envMapIntensity;
        mat.needsUpdate = true;
      }
    }
  });

  // Pre-build shared MeshPhysicalMaterial OEM automotive clearcoat metallic paint variants
  // preserving each slot's normal/roughness/AO maps for authentic specular clearcoat reflections
  const paintVariants: CarGlbPaintVariant[] = CAR_GLB_PAINT_PALETTE.map((swatch) => {
    const slotMaterials = sourcePaintMaterials.map((baseMat) => {
      if (baseMat instanceof THREE.MeshPhysicalMaterial) {
        const cloned = baseMat.clone();
        cloned.color.setHex(swatch.hex);
        cloned.metalness = swatch.metalness;
        cloned.roughness = swatch.roughness;
        cloned.clearcoat = swatch.clearcoat;
        cloned.clearcoatRoughness = swatch.clearcoatRoughness;
        cloned.reflectivity = 0.78;
        cloned.envMapIntensity = 1.24;
        cloned.userData.baseEnvMapIntensity = 1.24;
        cloned.needsUpdate = true;
        return cloned;
      }
      if (baseMat instanceof THREE.MeshStandardMaterial) {
        const physical = new THREE.MeshPhysicalMaterial({
          name: `${baseMat.name}_${swatch.name}`,
          color: swatch.hex,
          map: baseMat.map,
          normalMap: baseMat.normalMap,
          normalScale: baseMat.normalScale?.clone(),
          roughnessMap: baseMat.roughnessMap,
          metalnessMap: baseMat.metalnessMap,
          aoMap: baseMat.aoMap,
          aoMapIntensity: baseMat.aoMapIntensity,
          bumpMap: baseMat.bumpMap,
          bumpScale: baseMat.bumpScale,
          metalness: swatch.metalness,
          roughness: swatch.roughness,
          clearcoat: swatch.clearcoat,
          clearcoatRoughness: swatch.clearcoatRoughness,
          reflectivity: 0.78,
          envMapIntensity: 1.24,
          side: baseMat.side,
        });
        physical.userData.baseEnvMapIntensity = 1.24;
        physical.needsUpdate = true;
        return physical;
      }
      return baseMat.clone();
    });
    return {
      name: swatch.name,
      hex: swatch.hex,
      materials: slotMaterials,
    };
  });

  const materials = Array.from(uniqueMaterials);
  const textures = Array.from(uniqueTextures);
  const geometries = Array.from(uniqueGeometries);

  const applyPaintVariant = (group: THREE.Group, variant: number): void => {
    if (paintVariants.length === 0) return;
    const paintTargets = group.userData.glbPaintTargets as
      | Array<{ mesh: THREE.Mesh; slot: number }>
      | undefined;
    if (!paintTargets || paintTargets.length === 0) return;

    const paletteIdx = resolveCarGlbPaintIndex(variant, paintVariants.length);
    const chosen = paintVariants[paletteIdx];
    for (let i = 0; i < paintTargets.length; i++) {
      const target = paintTargets[i];
      const mat = chosen.materials[target.slot];
      if (mat) {
        target.mesh.material = mat;
      }
    }
    group.userData.paintVariantIndex = paletteIdx;
    group.userData.paintVariantName = chosen.name;
  };

  // Extract the 4 wheel pivots into wrapper-relative space so they rotate smoothly on X axle
  const carWheelNames = ['Wheel_FL_pivot', 'Wheel_FR_pivot', 'Wheel_RL_pivot', 'Wheel_RR_pivot'];
  const carWheelSet = new Set<string>(carWheelNames);
  const wheelsTemplateRoot = new THREE.Group();
  wheelsTemplateRoot.name = 'BatchedCarWheels';
  wrapper.updateMatrixWorld(true);
  const wrapperInv = new THREE.Matrix4().copy(wrapper.matrixWorld).invert();
  for (const wheelPivotName of carWheelNames) {
    const wObj = wrapper.getObjectByName(wheelPivotName);
    if (!wObj) continue;
    const wheelClone = new THREE.Group();
    wheelClone.name = wheelPivotName;
    const localMat = new THREE.Matrix4().multiplyMatrices(wrapperInv, wObj.matrixWorld);
    localMat.decompose(wheelClone.position, wheelClone.quaternion, wheelClone.scale);
    const wheelBatched = batchStaticMeshesByMaterial(wObj, {
      castShadow,
      receiveShadow,
    });
    wheelBatched.mergedGeometries.forEach((g) => geometries.push(g));
    wheelClone.add(wheelBatched.mergedGroup);
    wheelsTemplateRoot.add(wheelClone);
  }

  // Batch all static non-wheel meshes by material + paint slot (~224 meshes -> ~20 draw calls!)
  const batchedBody = batchStaticMeshesByMaterial(wrapper, {
    shouldSkipSubtree: (obj) => carWheelSet.has(obj.name || ''),
    getBucketTag: (mesh) =>
      typeof mesh.userData.glbPaintSlot === 'number'
        ? `carpaint_${mesh.userData.glbPaintSlot}`
        : undefined,
    onMergedMesh: (mesh, sampleData) => {
      if (typeof sampleData.glbPaintSlot === 'number') {
        mesh.userData.glbPaintSlot = sampleData.glbPaintSlot;
      }
    },
    castShadow,
    receiveShadow,
  });
  batchedBody.mergedGeometries.forEach((g) => geometries.push(g));

  const optimizedWrapper = new THREE.Group();
  optimizedWrapper.name = 'carGlbBatchedTemplate';
  optimizedWrapper.scale.setScalar(alignment.scale);
  optimizedWrapper.add(batchedBody.mergedGroup, wheelsTemplateRoot);

  return {
    template: optimizedWrapper,
    alignment,
    meshCount: batchedBody.mergedMeshCount,
    textureCount: textures.length,
    paintVariants,
    textures,
    materials,
    geometries,
    applyPaintVariant,
    createCarInstance: (variant: number, assets: SharedAssets) => {
      const group = new THREE.Group();
      group.name = 'carGlbInstance';

      if (!sharedCarGlbShadowGeo) {
        sharedCarGlbShadowGeo = new THREE.PlaneGeometry(2.34, 5.15);
        sharedCarGlbShadowGeo.rotateX(-Math.PI / 2);
      }
      if (!sharedCarGlbShadowMat) {
        sharedCarGlbShadowMat = new THREE.MeshBasicMaterial({
          color: 0x02040a,
          transparent: true,
          opacity: 0.68,
          depthWrite: false,
        });
      }
      const contactShadow = new THREE.Mesh(sharedCarGlbShadowGeo, sharedCarGlbShadowMat);
      contactShadow.position.set(0, 0.025, 0);
      group.add(contactShadow);

      const chassis = optimizedWrapper.clone(true);
      group.add(chassis);

      // Map all cloned BodyShell / RoofAndPillars meshes so paint variants swap cleanly & zero-GC
      const glbPaintTargets: Array<{ mesh: THREE.Mesh; slot: number }> = [];
      chassis.traverse((child) => {
        if (child instanceof THREE.Mesh && typeof child.userData.glbPaintSlot === 'number') {
          glbPaintTargets.push({ mesh: child, slot: child.userData.glbPaintSlot });
        }
      });

      // Collect repivoted wheel pivots for smooth axle rotation
      const wheels: THREE.Group[] = [];
      for (const wheelPivotName of [
        'Wheel_FL_pivot',
        'Wheel_FR_pivot',
        'Wheel_RL_pivot',
        'Wheel_RR_pivot',
      ]) {
        const pivot = chassis.getObjectByName(wheelPivotName);
        if (pivot instanceof THREE.Group) {
          wheels.push(pivot);
        }
      }

      // Attach volumetric high-beam headlight flares & ground light wash matching the GLB front lenses (+Z)
      const flashConeMat = new THREE.MeshBasicMaterial({
        color: 0xf4f8ff,
        transparent: true,
        opacity: 0.08,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      });
      const flashFlareMat = new THREE.MeshBasicMaterial({
        map: assets.celestialGlowTex,
        color: 0xe6f2ff,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });
      const flashGroundMat = new THREE.MeshBasicMaterial({
        map: assets.celestialGlowTex,
        color: 0xdbeafe,
        transparent: true,
        opacity: 0.14,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });

      if (!sharedBeamConeGeo) {
        sharedBeamConeGeo = new THREE.ConeGeometry(0.64, 5.8, 14, 1, true);
        sharedBeamConeGeo.rotateX(-Math.PI / 2);
        sharedBeamConeGeo.translate(0, 0, 2.9);
      }
      if (!sharedFlareGeo) {
        sharedFlareGeo = new THREE.PlaneGeometry(1.05, 0.5);
      }
      if (!sharedGroundPoolGeo) {
        sharedGroundPoolGeo = new THREE.PlaneGeometry(3.2, 8.6);
        sharedGroundPoolGeo.rotateX(-Math.PI / 2);
      }

      const flashFlares: THREE.Mesh[] = [];
      for (const side of [-1, 1] as const) {
        const lensX = side * 0.72;
        const lensY = 0.74;
        const lensZ = 2.42;

        const beam = new THREE.Mesh(sharedBeamConeGeo, flashConeMat);
        beam.position.set(lensX, lensY, lensZ);
        beam.rotation.x = 0.08;
        group.add(beam);

        const flare = new THREE.Mesh(sharedFlareGeo, flashFlareMat);
        flare.position.set(lensX, lensY, lensZ + 0.04);
        group.add(flare);
        flashFlares.push(flare);
      }

      const groundPool = new THREE.Mesh(sharedGroundPoolGeo, flashGroundMat);
      groundPool.position.set(0, 0.04, 6.8);
      group.add(groundPool);

      const sprungBody = chassis.getObjectByName('SprungChassisBody');
      group.userData.wheels = wheels;
      group.userData.chassis = sprungBody instanceof THREE.Group ? sprungBody : chassis;
      group.userData.flashConeMat = flashConeMat;
      group.userData.flashFlareMat = flashFlareMat;
      group.userData.flashGroundMat = flashGroundMat;
      group.userData.flashFlares = flashFlares;
      group.userData.glbPaintTargets = glbPaintTargets;
      group.userData.isGlbCar = true;

      applyPaintVariant(group, variant);
      return group;
    },
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const t of textures) t.dispose();
      for (const m of materials) m.dispose();
      for (const v of paintVariants) {
        for (const vm of v.materials) vm.dispose();
      }
    },
  };
}
