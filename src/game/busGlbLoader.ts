import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { fetchGlbArrayBuffer } from './glbFetch';
import { batchStaticMeshesByMaterial } from './meshBatcher';
import type { SharedAssets } from './models';
import { downscaleTexturesForSoftwareGl } from './softwareGlTextureCap';

export const BUS_GLB_DRIVE_FILE_ID = '1Sslsb0BtGK7xqgsniGAuZ2lYQWQ6Ryh-';
export const BUS_GLB_LOCAL_URL = './assets/bus.glb';

/** Scaled slightly above 1.0 so the 12.1m transit bus sits wide inside a 3.2m lane cleanly. */
export const BUS_GLB_TARGET_SCALE = 1.02;

export const BUS_GLB_WHEEL_NAMES = [
  'Wheel_Front_Driver',
  'Wheel_Front_Curb',
  'Wheel_RearDual_Driver',
  'Wheel_RearDual_Curb',
] as const;

export interface BusGlbPaintSwatch {
  name: string;
  primaryHex: number;
  secondaryHex: number;
  accentHex: number;
  roofHex: number;
  metalnessScale?: number;
  roughness?: number;
  clearcoat?: number;
  clearcoatRoughness?: number;
  isOriginal?: boolean;
}

export const BUS_GLB_PAINT_PALETTE: readonly BusGlbPaintSwatch[] = [
  {
    name: 'Metro Sapphire & Pearl',
    primaryHex: 0xf0f4f8,
    secondaryHex: 0x164085,
    accentHex: 0x2692b8,
    roofHex: 0xe6ecf2,
    roughness: 0.28,
    clearcoat: 0.86,
    clearcoatRoughness: 0.12,
  },
  {
    name: 'London Scarlet Crimson',
    primaryHex: 0xf2ede6,
    secondaryHex: 0xb81d26,
    accentHex: 0xd9a838,
    roofHex: 0xebe6df,
    roughness: 0.27,
    clearcoat: 0.88,
    clearcoatRoughness: 0.11,
  },
  {
    name: 'Classic City Sunburst Gold',
    primaryHex: 0xe8b52c,
    secondaryHex: 0xb87d14,
    accentHex: 0x1f2630,
    roofHex: 0xeadfb8,
    roughness: 0.29,
    clearcoat: 0.82,
    clearcoatRoughness: 0.14,
  },
  {
    name: 'Alpine Emerald Express',
    primaryHex: 0xeaf2ee,
    secondaryHex: 0x126e49,
    accentHex: 0x5fb854,
    roofHex: 0xe2ece7,
    roughness: 0.28,
    clearcoat: 0.84,
    clearcoatRoughness: 0.12,
  },
  {
    name: 'Sunset Tangerine Transit',
    primaryHex: 0xf5efe8,
    secondaryHex: 0xd45a1e,
    accentHex: 0x1e5c8a,
    roofHex: 0xede6de,
    roughness: 0.28,
    clearcoat: 0.86,
    clearcoatRoughness: 0.12,
  },
  {
    name: 'Royal Cobalt & Silver',
    primaryHex: 0xe0e8f2,
    secondaryHex: 0x1f4ca8,
    accentHex: 0x4ca6e0,
    roofHex: 0xdce4ee,
    roughness: 0.27,
    clearcoat: 0.88,
    clearcoatRoughness: 0.11,
  },
  {
    name: 'Nordic Ocean Teal',
    primaryHex: 0xe8f2f2,
    secondaryHex: 0x0f7278,
    accentHex: 0x56c2a8,
    roofHex: 0xe0eceb,
    roughness: 0.28,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
  },
  {
    name: 'Express Burgundy Ivory',
    primaryHex: 0xf2ebe8,
    secondaryHex: 0x7d1935,
    accentHex: 0xc9a049,
    roofHex: 0xeae3e0,
    roughness: 0.28,
    clearcoat: 0.86,
    clearcoatRoughness: 0.12,
  },
  {
    name: 'Violet Metro Rapid',
    primaryHex: 0xf0edf5,
    secondaryHex: 0x532b85,
    accentHex: 0xb266d9,
    roofHex: 0xe7e3ee,
    roughness: 0.28,
    clearcoat: 0.86,
    clearcoatRoughness: 0.12,
  },
  {
    name: 'Lime Eco-City Transit',
    primaryHex: 0xf0f5ec,
    secondaryHex: 0x4d8a1e,
    accentHex: 0x99d138,
    roofHex: 0xe7eee2,
    roughness: 0.29,
    clearcoat: 0.83,
    clearcoatRoughness: 0.13,
  },
  {
    name: 'Civic Coral & Cream',
    primaryHex: 0xf5eeeb,
    secondaryHex: 0xc2434f,
    accentHex: 0x264b6e,
    roofHex: 0xede6e3,
    roughness: 0.28,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
  },
  {
    name: 'Executive Graphite Gold',
    primaryHex: 0x353c48,
    secondaryHex: 0x1a1f28,
    accentHex: 0xd4a438,
    roofHex: 0x2f3642,
    roughness: 0.26,
    clearcoat: 0.88,
    clearcoatRoughness: 0.11,
  },
  {
    name: 'Copper Canyon Coach',
    primaryHex: 0xf2ece6,
    secondaryHex: 0x9c4821,
    accentHex: 0x2b758c,
    roofHex: 0xeae3dd,
    roughness: 0.29,
    clearcoat: 0.84,
    clearcoatRoughness: 0.13,
  },
  {
    name: 'Steel Azure Highway',
    primaryHex: 0xdce6f0,
    secondaryHex: 0x2c6691,
    accentHex: 0xe08f26,
    roofHex: 0xd4dfe9,
    roughness: 0.29,
    clearcoat: 0.83,
    clearcoatRoughness: 0.13,
  },
] as const;

export const BUS_GLB_PAINT_MATERIAL_NAMES = new Set([
  'Mat_Body_Curb',
  'Mat_Body_Driver',
  'Mat_Body_Front',
  'Mat_Body_Rear',
  'Mat_Roof_HVAC_PBR',
]);

export interface BusGlbPaintVariant {
  name: string;
  hex: number;
  materials: THREE.Material[];
}

export interface BusGlbAlignment {
  scale: number;
  offsetX: number;
  offsetY: number;
  offsetZ: number;
}

export interface BusGlbRig {
  template: THREE.Group;
  alignment: BusGlbAlignment;
  meshCount: number;
  textureCount: number;
  wheelRadius: number;
  paintVariants: BusGlbPaintVariant[];
  textures: THREE.Texture[];
  materials: THREE.Material[];
  geometries: THREE.BufferGeometry[];
  createBusInstance: (variant: number, assets: SharedAssets) => THREE.Group;
  applyPaintVariant: (group: THREE.Group, variant: number) => void;
  dispose: () => void;
}

export interface LoadBusGlbOptions {
  url?: string;
  maxAnisotropy?: number;
  isSoftwareGl?: boolean;
  castShadow?: boolean;
  receiveShadow?: boolean;
}

let sharedBusShadowGeo: THREE.PlaneGeometry | null = null;
let sharedBusShadowMat: THREE.MeshBasicMaterial | null = null;
let sharedBusBeamConeGeo: THREE.ConeGeometry | null = null;
let sharedBusFlareGeo: THREE.PlaneGeometry | null = null;
let sharedBusGroundPoolGeo: THREE.PlaneGeometry | null = null;

/**
 * Resolves a deterministic positive palette index for any signed or unsigned variant seed.
 */
export function resolveBusGlbPaintIndex(
  variant: number,
  paletteLength = BUS_GLB_PAINT_PALETTE.length,
): number {
  const safeLen = Math.max(1, paletteLength);
  const n = Math.trunc(Number.isFinite(variant) ? variant : 0);
  return ((n % safeLen) + safeLen) % safeLen;
}

/**
 * Applies a multi-zone livery shader remap on a cloned MeshStandardMaterial
 * so white/silver panels, navy body regions, cyan/lime stripes, and roof panels
 * recolor crisply while preserving charcoal cutouts, panel seams, and PBR maps.
 */
function configureBusLiveryMaterial(
  mat: THREE.MeshStandardMaterial,
  swatch: BusGlbPaintSwatch,
  isRoofMat: boolean,
): void {
  const primary = new THREE.Color().setHex(swatch.primaryHex);
  const secondary = new THREE.Color().setHex(swatch.secondaryHex);
  const accent = new THREE.Color().setHex(swatch.accentHex);
  const roof = new THREE.Color().setHex(swatch.roofHex);

  mat.envMapIntensity = Math.max(mat.envMapIntensity ?? 1, 1.05);
  mat.userData.baseEnvMapIntensity = mat.envMapIntensity;
  if (typeof swatch.roughness === 'number') {
    mat.roughness = swatch.roughness;
  }
  if (mat instanceof THREE.MeshPhysicalMaterial) {
    mat.clearcoat = swatch.clearcoat ?? 0.72;
    mat.clearcoatRoughness = swatch.clearcoatRoughness ?? 0.16;
    mat.reflectivity = 0.68;
  }
  mat.customProgramCacheKey = () => 'bus-livery-remap-v2';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uBusPrimary = { value: primary };
    shader.uniforms.uBusSecondary = { value: secondary };
    shader.uniforms.uBusAccent = { value: accent };
    shader.uniforms.uBusRoof = { value: roof };
    shader.uniforms.uBusIsRoof = { value: isRoofMat ? 1.0 : 0.0 };

    shader.fragmentShader =
      `
uniform vec3 uBusPrimary;
uniform vec3 uBusSecondary;
uniform vec3 uBusAccent;
uniform vec3 uBusRoof;
uniform float uBusIsRoof;
` + shader.fragmentShader;

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
#include <map_fragment>
{
  vec3 busTex = diffuseColor.rgb;
  float maxC = max(busTex.r, max(busTex.g, busTex.b));
  float minC = min(busTex.r, min(busTex.g, busTex.b));
  float sat = (maxC - minC) / max(maxC, 0.0001);
  float luma = dot(busTex, vec3(0.2126, 0.7152, 0.0722));

  // Keep dark charcoal window frames, wheel arches, rivets, and grille slats untouched
  float nonCharcoal = smoothstep(0.022, 0.052, maxC);

  // Light neutral body panels & roof panels (preserving subtle ambient occlusion & seam darkening)
  float whiteMask = (1.0 - smoothstep(0.18, 0.42, sat)) * smoothstep(0.16, 0.38, minC);
  // Saturated cyan / lime livery accent stripes
  float accentMask = smoothstep(0.12, 0.28, luma) * smoothstep(0.54, 0.80, sat);
  // Remaining painted surface is the navy body wrap
  float navyMask = clamp(1.0 - whiteMask - accentMask, 0.0, 1.0) * smoothstep(0.022, 0.052, busTex.b);

  float lightShade = clamp(luma / 0.86, 0.34, 1.06);
  float bodyShade = clamp(luma / 0.14, 0.48, 1.15);
  vec3 targetLight = mix(uBusPrimary, uBusRoof, uBusIsRoof);

  vec3 remapped = busTex;
  remapped = mix(remapped, uBusSecondary * bodyShade, navyMask);
  remapped = mix(remapped, targetLight * lightShade, whiteMask);
  remapped = mix(remapped, uBusAccent * clamp(luma / 0.36, 0.65, 1.12), accentMask);
  diffuseColor.rgb = mix(busTex, remapped, nonCharcoal);
}
`,
    );
  };
  mat.needsUpdate = true;
}

/**
 * Computes centering & grounding offsets for the downloaded GLB transit bus template
 * so tire bottoms sit flush at `y = 0` and X/Z are centered on the highway lane origin.
 */
export function resolveBusGlbAlignment(
  bounds: THREE.Box3,
  targetScale = BUS_GLB_TARGET_SCALE,
): BusGlbAlignment {
  const center = new THREE.Vector3();
  bounds.getCenter(center);
  return {
    scale: targetScale,
    offsetX: -center.x,
    offsetY: -bounds.min.y,
    offsetZ: -center.z,
  };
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

export async function loadBusGlbRig(options: LoadBusGlbOptions = {}): Promise<BusGlbRig> {
  const maxAniso = Math.min(16, Math.max(1, options.maxAnisotropy ?? 8));
  const isSoftwareGl = Boolean(options.isSoftwareGl);
  const castShadow = options.castShadow ?? !isSoftwareGl;
  const receiveShadow = options.receiveShadow ?? true;

  const buffer = await fetchGlbArrayBuffer(options.url ?? BUS_GLB_LOCAL_URL, {
    label: 'bus.glb',
    priority: 2,
    attempts: 3,
    timeoutMs: 40_000,
  });

  const loader = new GLTFLoader();
  loader.setCrossOrigin('anonymous');
  const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
    loader.parse(buffer, '', (parsed) => resolve(parsed), reject);
  });

  const root = gltf.scene;
  root.updateMatrixWorld(true);

  // Guarantee all 4 wheel groups roll straight around the X axle with zero steering yaw
  for (const wheelName of BUS_GLB_WHEEL_NAMES) {
    const wheelObj = root.getObjectByName(wheelName);
    if (wheelObj) {
      wheelObj.rotation.set(0, 0, 0);
      wheelObj.quaternion.identity();
    }
  }
  root.updateMatrixWorld(true);

  const bounds = new THREE.Box3().setFromObject(root);
  const alignment = resolveBusGlbAlignment(bounds, BUS_GLB_TARGET_SCALE);

  const wrapper = new THREE.Group();
  wrapper.name = 'busGlbTemplate';
  root.position.set(alignment.offsetX, alignment.offsetY, alignment.offsetZ);
  wrapper.add(root);
  wrapper.scale.setScalar(alignment.scale);
  wrapper.updateMatrixWorld(true);

  const uniqueMaterials = new Set<THREE.Material>();
  const uniqueTextures = new Set<THREE.Texture>();
  const uniqueGeometries = new Set<THREE.BufferGeometry>();
  const sourcePaintMaterials: Array<{ mat: THREE.Material; isRoof: boolean }> = [];
  const sourcePaintSlotByMat = new Map<THREE.Material, number>();
  let meshCount = 0;

  wrapper.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh) || !obj.geometry) return;
    meshCount += 1;
    uniqueGeometries.add(obj.geometry);
    obj.castShadow = castShadow;
    obj.receiveShadow = receiveShadow;

    const singleMat = !Array.isArray(obj.material) ? obj.material : null;
    if (singleMat && BUS_GLB_PAINT_MATERIAL_NAMES.has(singleMat.name)) {
      let slot = sourcePaintSlotByMat.get(singleMat);
      if (slot === undefined) {
        slot = sourcePaintMaterials.length;
        sourcePaintMaterials.push({
          mat: singleMat,
          isRoof: singleMat.name === 'Mat_Roof_HVAC_PBR',
        });
        sourcePaintSlotByMat.set(singleMat, slot);
      }
      obj.userData.glbBusPaintSlot = slot;
    }

    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      if (!mat || uniqueMaterials.has(mat)) continue;
      uniqueMaterials.add(mat);

      const matLowerCheck = (mat.name || '').toLowerCase();
      const isGlassByName =
        matLowerCheck.includes('glass') ||
        matLowerCheck.includes('window') ||
        matLowerCheck.includes('windshield') ||
        matLowerCheck.includes('glazing') ||
        matLowerCheck.includes('tinted');
      const isTransmissiveGlass =
        mat instanceof THREE.MeshPhysicalMaterial && mat.transmission > 0;

      if (isTransmissiveGlass || (isGlassByName && mat instanceof THREE.MeshStandardMaterial)) {
        // Glossy limo-black opaque tinted glass: hides bus seats/interior & removes transmission double-render pass
        if (mat instanceof THREE.MeshPhysicalMaterial) {
          mat.transmission = 0;
          mat.clearcoat = 1.0;
          mat.clearcoatRoughness = 0.05;
          mat.reflectivity = 0.90;
        }
        mat.transparent = false;
        mat.opacity = 1.0;
        mat.depthWrite = true;
        mat.map = null;
        mat.alphaMap = null;
        mat.color.setHex(0x05070c);
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0;
        mat.metalness = 0.74;
        mat.roughness = 0.10;
        mat.envMapIntensity = 0.88;
        mat.userData.baseEnvMapIntensity = 0.88;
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
            Math.max(Math.abs(mat.normalScale.x), 1.25),
            Math.max(Math.abs(mat.normalScale.y), 1.25),
          );
        }
        if (mat.map) mat.map.colorSpace = THREE.SRGBColorSpace;
        if (mat.emissiveMap) mat.emissiveMap.colorSpace = THREE.SRGBColorSpace;

        const matLower = (mat.name || '').toLowerCase();
        if (matLower.includes('tire') || matLower.includes('rubber')) {
          mat.roughness = Math.max(mat.roughness, 0.84);
          mat.metalness = Math.min(mat.metalness, 0.05);
          mat.envMapIntensity = 0.36;
        } else if (matLower.includes('rim') || matLower.includes('chrome') || matLower.includes('steel')) {
          mat.envMapIntensity = 1.15;
        } else {
          mat.envMapIntensity = Math.min(mat.envMapIntensity ?? 1, 1.0);
        }
        mat.userData.baseEnvMapIntensity = mat.envMapIntensity;
        mat.needsUpdate = true;
      }
    }
  });

  if (isSoftwareGl && uniqueTextures.size > 0) {
    downscaleTexturesForSoftwareGl(uniqueTextures, 256);
  }

  // Pre-build shared clearcoat multi-color transit bus livery material variants preserving all textures & PBR maps
  const paintVariants: BusGlbPaintVariant[] = BUS_GLB_PAINT_PALETTE.map((swatch) => {
    const slotMaterials = sourcePaintMaterials.map(({ mat: baseMat, isRoof }) => {
      if (baseMat instanceof THREE.MeshPhysicalMaterial) {
        const cloned = baseMat.clone();
        configureBusLiveryMaterial(cloned, swatch, isRoof);
        return cloned;
      }
      if (baseMat instanceof THREE.MeshStandardMaterial) {
        const physical = new THREE.MeshPhysicalMaterial({
          name: `${baseMat.name}_${swatch.name}`,
          color: baseMat.color.clone(),
          map: baseMat.map,
          normalMap: baseMat.normalMap,
          normalScale: baseMat.normalScale?.clone(),
          roughnessMap: baseMat.roughnessMap,
          metalnessMap: baseMat.metalnessMap,
          aoMap: baseMat.aoMap,
          aoMapIntensity: baseMat.aoMapIntensity,
          bumpMap: baseMat.bumpMap,
          bumpScale: baseMat.bumpScale,
          emissive: baseMat.emissive.clone(),
          emissiveMap: baseMat.emissiveMap,
          emissiveIntensity: baseMat.emissiveIntensity,
          metalness: baseMat.metalness,
          roughness: swatch.roughness ?? baseMat.roughness,
          clearcoat: swatch.clearcoat ?? 0.8,
          clearcoatRoughness: swatch.clearcoatRoughness ?? 0.14,
          reflectivity: 0.78,
          side: baseMat.side,
        });
        configureBusLiveryMaterial(physical, swatch, isRoof);
        return physical;
      }
      return baseMat.clone();
    });
    return {
      name: swatch.name,
      hex: swatch.secondaryHex,
      materials: slotMaterials,
    };
  });

  const materials = Array.from(uniqueMaterials);
  const textures = Array.from(uniqueTextures);
  const geometries = Array.from(uniqueGeometries);

  const applyPaintVariant = (group: THREE.Group, variant: number): void => {
    if (paintVariants.length === 0) return;
    const paintTargets = group.userData.glbBusPaintTargets as
      | Array<{ mesh: THREE.Mesh; slot: number }>
      | undefined;
    if (!paintTargets || paintTargets.length === 0) return;

    const paletteIdx = resolveBusGlbPaintIndex(variant, paintVariants.length);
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

  // Extract the 4 wheel groups into wrapper-relative space so they spin cleanly around X axle
  const wheelNameSet = new Set<string>(BUS_GLB_WHEEL_NAMES);
  const wheelsTemplateRoot = new THREE.Group();
  wheelsTemplateRoot.name = 'BatchedBusWheels';
  wrapper.updateMatrixWorld(true);
  const wrapperInv = new THREE.Matrix4().copy(wrapper.matrixWorld).invert();
  for (const wheelName of BUS_GLB_WHEEL_NAMES) {
    const wObj = wrapper.getObjectByName(wheelName);
    if (!wObj) continue;
    const wheelClone = new THREE.Group();
    wheelClone.name = wheelName;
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

  // Batch all static non-wheel meshes by material + paint slot (~1,363 meshes -> ~30 draw calls!)
  const batchedBody = batchStaticMeshesByMaterial(wrapper, {
    shouldSkipSubtree: (obj) => wheelNameSet.has(obj.name || ''),
    getBucketTag: (mesh) =>
      typeof mesh.userData.glbBusPaintSlot === 'number'
        ? `buspaint_${mesh.userData.glbBusPaintSlot}`
        : undefined,
    onMergedMesh: (mesh, sampleData) => {
      if (typeof sampleData.glbBusPaintSlot === 'number') {
        mesh.userData.glbBusPaintSlot = sampleData.glbBusPaintSlot;
      }
    },
    castShadow,
    receiveShadow,
  });
  batchedBody.mergedGeometries.forEach((g) => geometries.push(g));

  const optimizedWrapper = new THREE.Group();
  optimizedWrapper.name = 'busGlbBatchedTemplate';
  optimizedWrapper.scale.setScalar(alignment.scale);
  optimizedWrapper.add(batchedBody.mergedGroup, wheelsTemplateRoot);

  return {
    template: optimizedWrapper,
    alignment,
    meshCount: batchedBody.mergedMeshCount,
    textureCount: textures.length,
    wheelRadius: 0.5 * alignment.scale,
    paintVariants,
    textures,
    materials,
    geometries,
    applyPaintVariant,
    createBusInstance: (variant: number, assets: SharedAssets) => {
      const group = new THREE.Group();
      group.name = 'busGlbInstance';

      if (!sharedBusShadowGeo) {
        sharedBusShadowGeo = new THREE.PlaneGeometry(2.86, 12.6);
        sharedBusShadowGeo.rotateX(-Math.PI / 2);
      }
      if (!sharedBusShadowMat) {
        sharedBusShadowMat = new THREE.MeshBasicMaterial({
          color: 0x02040a,
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
        });
      }
      const contactShadow = new THREE.Mesh(sharedBusShadowGeo, sharedBusShadowMat);
      contactShadow.position.set(0, 0.024, 0);
      group.add(contactShadow);

      const chassis = optimizedWrapper.clone(true);
      group.add(chassis);

      // Map all body & roof meshes so bus livery paint clones swap cleanly & zero-GC
      const glbBusPaintTargets: Array<{ mesh: THREE.Mesh; slot: number }> = [];
      chassis.traverse((child) => {
        if (child instanceof THREE.Mesh && typeof child.userData.glbBusPaintSlot === 'number') {
          glbBusPaintTargets.push({ mesh: child, slot: child.userData.glbBusPaintSlot });
        }
      });

      // Collect all 4 wheel groups so RunnerEngine spins them smoothly around their true X axles
      const wheels: THREE.Group[] = [];
      for (const wheelName of BUS_GLB_WHEEL_NAMES) {
        const w = chassis.getObjectByName(wheelName);
        if (w instanceof THREE.Group) {
          wheels.push(w);
        }
      }

      // Twin projector headlight beam cones + flares + road wash pool at front fascia (+Z)
      const flashConeMat = new THREE.MeshBasicMaterial({
        color: 0xfff3d6,
        transparent: true,
        opacity: 0.09,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      });
      const flashFlareMat = new THREE.MeshBasicMaterial({
        map: assets.celestialGlowTex,
        color: 0xffecc2,
        transparent: true,
        opacity: 0.38,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });
      const flashGroundMat = new THREE.MeshBasicMaterial({
        map: assets.celestialGlowTex,
        color: 0xfef3c7,
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });

      if (!sharedBusBeamConeGeo) {
        sharedBusBeamConeGeo = new THREE.ConeGeometry(0.74, 6.8, 14, 1, true);
        sharedBusBeamConeGeo.rotateX(-Math.PI / 2);
        sharedBusBeamConeGeo.translate(0, 0, 3.4);
      }
      if (!sharedBusFlareGeo) {
        sharedBusFlareGeo = new THREE.PlaneGeometry(1.18, 0.56);
      }
      if (!sharedBusGroundPoolGeo) {
        sharedBusGroundPoolGeo = new THREE.PlaneGeometry(3.6, 10.2);
        sharedBusGroundPoolGeo.rotateX(-Math.PI / 2);
      }

      const flashFlares: THREE.Mesh[] = [];
      for (const side of [-1, 1] as const) {
        const lensX = side * 0.96;
        const lensY = 0.58;
        const lensZ = 6.18;

        const beam = new THREE.Mesh(sharedBusBeamConeGeo, flashConeMat);
        beam.position.set(lensX, lensY, lensZ);
        beam.rotation.x = 0.075;
        group.add(beam);

        const flare = new THREE.Mesh(sharedBusFlareGeo, flashFlareMat);
        flare.position.set(lensX, lensY, lensZ + 0.04);
        group.add(flare);
        flashFlares.push(flare);
      }

      const groundPool = new THREE.Mesh(sharedBusGroundPoolGeo, flashGroundMat);
      groundPool.position.set(0, 0.04, 10.8);
      group.add(groundPool);

      group.userData.wheels = wheels;
      group.userData.chassis = chassis;
      group.userData.flashConeMat = flashConeMat;
      group.userData.flashFlareMat = flashFlareMat;
      group.userData.flashGroundMat = flashGroundMat;
      group.userData.flashFlares = flashFlares;
      group.userData.glbBusPaintTargets = glbBusPaintTargets;
      group.userData.isGlbBus = true;

      applyPaintVariant(group, variant);
      return group;
    },
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const t of textures) t.dispose();
      for (const m of materials) m.dispose();
      for (const v of paintVariants) {
        for (const vm of v.materials) {
          if (!uniqueMaterials.has(vm)) vm.dispose();
        }
      }
    },
  };
}
