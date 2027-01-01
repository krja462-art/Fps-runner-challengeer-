import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { ActiveTimeOfDay } from './types';
import { downscaleTexturesForSoftwareGl } from './softwareGlTextureCap';

export const BRIDGE_TRAIN_GLB_DRIVE_FILE_ID = '1IOFi4wJSNSWZsUBpRLIDe2bpykJ1260K';
export const BRIDGE_TRAIN_GLB_LOCAL_URL = './assets/city_bridge_train.glb';

/** Exact wheel tread min.y inside `metro_link_car` bogies so wheels sit dead flush on rails. */
export const BRIDGE_TRAIN_WHEEL_MIN_Y = 0.08;
/** Coupled rear-gangway half-offset (raw GLB car is Z: [-9.57 .. +9.86], bellows meet cleanly at X=0). */
export const BRIDGE_TRAIN_COUPLER_HALF_OFFSET = 9.52;
/** Coupled 2-car express scale inside `elevated-train-bridge` (4.92m inner parapet width, 1.50m gauge). */
export const BRIDGE_TRAIN_SCALE = 0.88;
/** Bridge deck horizontal travel half-span so train enters/exits smoothly behind flanking towers. */
export const BRIDGE_TRAIN_HALF_SPAN_X = 74;

export interface ElevatedBridgeTrackSpec {
  deck: 'lower' | 'upper';
  trackCenterZ: number;
  railTopY: number;
  direction: 1 | -1;
  speed: number;
  phaseOffset: number;
}

/**
 * Exact rail centerlines and rail-top heights extracted from `elevated-train-bridge` in `new city.glb`.
 * Each bridge deck has twin steel rails at ±0.75m around trackCenterZ (standard 1.50m gauge).
 */
export const ELEVATED_BRIDGE_TRACKS: readonly ElevatedBridgeTrackSpec[] = [
  {
    deck: 'lower',
    trackCenterZ: -110.2,
    railTopY: 8.16,
    direction: 1,
    speed: 15.5,
    phaseOffset: 0.48,
  },
  {
    deck: 'upper',
    trackCenterZ: -114.6,
    railTopY: 12.76,
    direction: -1,
    speed: 17.5,
    phaseOffset: 0.15,
  },
] as const;

export interface BridgeTrainPart {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  castShadow: boolean;
  receiveShadow: boolean;
  isGlass: boolean;
}

export interface BridgeTrainGlbRig {
  parts: BridgeTrainPart[];
  sourceMeshCount: number;
  mergedDrawCalls: number;
  textureCount: number;
  textures: THREE.Texture[];
  materials: THREE.Material[];
  emissiveMaterials: Array<{ mat: THREE.MeshStandardMaterial; baseIntensity: number }>;
  geometries: THREE.BufferGeometry[];
  scale: number;
  createTrainExpressInstance: (deckLabel?: string) => THREE.Group;
  dispose: () => void;
}

export interface LoadBridgeTrainGlbOptions {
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
 * Computes exact world Y position so bogie steel wheel treads (`wheelMinY * scale`)
 * rest flush on top of the bridge steel rail surface (`railTopY`).
 */
export function computeBridgeTrainTrackY(
  railTopY: number,
  scale = BRIDGE_TRAIN_SCALE,
  wheelMinY = BRIDGE_TRAIN_WHEEL_MIN_Y,
): number {
  return railTopY - wheelMinY * scale;
}

/**
 * Smooth periodic glide along bridge X span `[-halfSpan .. +halfSpan]` so trains emerge
 * cleanly from behind city towers on one flank and disappear on the opposite flank.
 */
export function computeBridgeTrainCycleX(
  timeSec: number,
  speed: number,
  direction: 1 | -1,
  phaseNormalized: number,
  halfSpan = BRIDGE_TRAIN_HALF_SPAN_X,
): number {
  const safeSpan = Math.max(20, halfSpan * 2);
  const offset = (phaseNormalized % 1 + 1) % 1;
  const dist = (Math.max(0, timeSec) * Math.max(1, speed) + offset * safeSpan) % safeSpan;
  const posAlongSpan = -halfSpan + dist;
  return direction === 1 ? posAlongSpan : -posAlongSpan;
}

function buildPreparedGeometry(sourceGeo: THREE.BufferGeometry): THREE.BufferGeometry | null {
  const nonIndexed = sourceGeo.index ? sourceGeo.toNonIndexed() : sourceGeo.clone();
  const posAttr = nonIndexed.getAttribute('position');
  if (!posAttr || posAttr.count < 3) {
    nonIndexed.dispose();
    return null;
  }

  for (const attrName of Object.keys(nonIndexed.attributes)) {
    if (
      attrName !== 'position' &&
      attrName !== 'normal' &&
      attrName !== 'uv' &&
      attrName !== 'color'
    ) {
      nonIndexed.deleteAttribute(attrName);
    }
  }

  if (!nonIndexed.getAttribute('normal')) {
    nonIndexed.computeVertexNormals();
  }
  if (!nonIndexed.getAttribute('uv')) {
    nonIndexed.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(posAttr.count * 2), 2));
  }
  return nonIndexed;
}

function bakeToTransform(
  templateGeo: THREE.BufferGeometry,
  matrix: THREE.Matrix4,
): THREE.BufferGeometry | null {
  const geo = templateGeo.clone();
  geo.applyMatrix4(matrix);
  if (matrix.determinant() < 0) {
    const pos = geo.getAttribute('position');
    const uv = geo.getAttribute('uv');
    const norm = geo.getAttribute('normal');
    const col = geo.getAttribute('color');
    const swap = (
      attr: THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined,
      a: number,
      b: number,
    ) => {
      if (!attr) return;
      for (let c = 0; c < attr.itemSize; c++) {
        const va = attr.array[a * attr.itemSize + c];
        attr.array[a * attr.itemSize + c] = attr.array[b * attr.itemSize + c];
        attr.array[b * attr.itemSize + c] = va;
      }
    };
    for (let i = 0; i + 2 < pos.count; i += 3) {
      swap(pos, i + 1, i + 2);
      swap(uv, i + 1, i + 2);
      swap(norm, i + 1, i + 2);
      swap(col, i + 1, i + 2);
    }
  }
  return geo;
}

/**
 * Loads `public/assets/city_bridge_train.glb`, couples two bidirectional `metro_link_car`
 * units seamlessly at their rear gangways, and merges meshes by material into an optimized
 * <=32-draw-call shared template ready to glide smoothly across both elevated bridge tracks.
 */
export async function loadBridgeTrainGlbRig(
  options: LoadBridgeTrainGlbOptions = {},
): Promise<BridgeTrainGlbRig> {
  const url = resolveClientUrl(options.url ?? BRIDGE_TRAIN_GLB_LOCAL_URL);
  const maxAniso = Math.min(16, Math.max(1, options.maxAnisotropy ?? 8));
  const isSoftwareGl = Boolean(options.isSoftwareGl);
  const castShadow = options.castShadow ?? false;
  const receiveShadow = options.receiveShadow ?? !isSoftwareGl;
  const scale = options.scale ?? BRIDGE_TRAIN_SCALE;

  const response = await fetch(url, { credentials: 'same-origin' });
  if (!response.ok) {
    throw new Error(`Failed to fetch city_bridge_train.glb (HTTP ${response.status})`);
  }
  const buffer = await response.arrayBuffer();
  if (buffer.byteLength < 1024) {
    throw new Error(`city_bridge_train.glb too small (${buffer.byteLength} bytes)`);
  }
  const magic = new DataView(buffer).getUint32(0, true);
  if (magic !== 0x46546c67) {
    throw new Error(`Invalid city_bridge_train.glb binary header (0x${magic.toString(16)})`);
  }

  const loader = new GLTFLoader();
  loader.setCrossOrigin('anonymous');
  const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
    loader.parse(buffer, '', (parsed) => resolve(parsed), reject);
  });

  const root = gltf.scene;
  root.updateMatrixWorld(true);

  const uniqueTextures = new Set<THREE.Texture>();
  const uniqueMaterials = new Set<THREE.Material>();
  const emissiveMaterials: Array<{ mat: THREE.MeshStandardMaterial; baseIntensity: number }> = [];
  const matIndexMap = new Map<THREE.Material, number>();

  interface Bucket {
    material: THREE.Material;
    hasColor: boolean;
    isGlass: boolean;
    geometries: THREE.BufferGeometry[];
  }
  const buckets = new Map<string, Bucket>();

  // Orient Car 1 (+X leading cab) and Car 2 (-X leading cab) joined at their rear_gangway
  const carPlacements = [
    new THREE.Matrix4()
      .makeTranslation(BRIDGE_TRAIN_COUPLER_HALF_OFFSET, 0, 0)
      .multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)),
    new THREE.Matrix4()
      .makeTranslation(-BRIDGE_TRAIN_COUPLER_HALF_OFFSET, 0, 0)
      .multiply(new THREE.Matrix4().makeRotationY(-Math.PI / 2)),
  ];

  let sourceMeshCount = 0;
  const sourceGeosToDispose = new Set<THREE.BufferGeometry>();

  const instMat = new THREE.Matrix4();
  const carWorldMat = new THREE.Matrix4();
  const placedMat = new THREE.Matrix4();

  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh) || !obj.geometry) return;
    sourceMeshCount += 1;
    sourceGeosToDispose.add(obj.geometry);

    const template = buildPreparedGeometry(obj.geometry);
    if (!template) return;

    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    const primaryMat = mats[0];
    if (!primaryMat) {
      template.dispose();
      return;
    }

    if (!uniqueMaterials.has(primaryMat)) {
      uniqueMaterials.add(primaryMat);
      if (primaryMat instanceof THREE.MeshStandardMaterial) {
        const texKeys: Array<
          'map' | 'emissiveMap' | 'roughnessMap' | 'normalMap' | 'metalnessMap' | 'aoMap'
        > = ['map', 'emissiveMap', 'roughnessMap', 'normalMap', 'metalnessMap', 'aoMap'];
        for (const k of texKeys) {
          const tex = primaryMat[k];
          if (tex) {
            uniqueTextures.add(tex);
            tex.anisotropy = Math.max(tex.anisotropy || 1, maxAniso);
            tex.minFilter = THREE.LinearMipmapLinearFilter;
            tex.needsUpdate = true;
          }
        }
        if (primaryMat.map) primaryMat.map.colorSpace = THREE.SRGBColorSpace;
        if (primaryMat.emissiveMap) primaryMat.emissiveMap.colorSpace = THREE.SRGBColorSpace;
        if (primaryMat.transparent) {
          primaryMat.depthWrite = false;
          primaryMat.envMapIntensity = 1.6;
        } else {
          primaryMat.envMapIntensity = Math.max(primaryMat.envMapIntensity ?? 1, 1.15);
        }
        const lum =
          primaryMat.emissive.r * 0.299 +
          primaryMat.emissive.g * 0.587 +
          primaryMat.emissive.b * 0.114;
        if (lum > 0.05 || primaryMat.emissiveMap) {
          primaryMat.emissiveIntensity = Math.max(primaryMat.emissiveIntensity ?? 1, 1.35);
          emissiveMaterials.push({
            mat: primaryMat,
            baseIntensity: primaryMat.emissiveIntensity,
          });
        }
        primaryMat.needsUpdate = true;
      }
    }

    let matId = matIndexMap.get(primaryMat);
    if (matId === undefined) {
      matId = matIndexMap.size;
      matIndexMap.set(primaryMat, matId);
    }

    const colAttr = template.getAttribute('color');
    const colorKey = colAttr ? colAttr.itemSize : 0;
    const isGlass = Boolean(primaryMat.transparent);
    const key = `${matId}_${colorKey}`;
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = {
        material: primaryMat,
        hasColor: Boolean(colAttr),
        isGlass,
        geometries: [],
      };
      buckets.set(key, bucket);
    }

    const pushInstance = (worldMat: THREE.Matrix4) => {
      for (let c = 0; c < carPlacements.length; c++) {
        placedMat.multiplyMatrices(carPlacements[c], worldMat);
        const baked = bakeToTransform(template, placedMat);
        if (baked) bucket!.geometries.push(baked);
      }
    };

    if (obj instanceof THREE.InstancedMesh && obj.count > 0) {
      for (let i = 0; i < obj.count; i++) {
        obj.getMatrixAt(i, instMat);
        carWorldMat.multiplyMatrices(obj.matrixWorld, instMat);
        pushInstance(carWorldMat);
      }
    } else {
      pushInstance(obj.matrixWorld);
    }

    template.dispose();
  });

  for (const g of sourceGeosToDispose) g.dispose();

  if (isSoftwareGl && uniqueTextures.size > 0) {
    downscaleTexturesForSoftwareGl(uniqueTextures, 256);
  }

  const parts: BridgeTrainPart[] = [];
  const mergedGeos: THREE.BufferGeometry[] = [];
  for (const bucket of buckets.values()) {
    if (bucket.geometries.length === 0) continue;
    const merged =
      bucket.geometries.length === 1
        ? bucket.geometries[0]
        : mergeGeometries(bucket.geometries, false);
    if (bucket.geometries.length > 1) {
      for (const g of bucket.geometries) g.dispose();
    }
    if (!merged) continue;
    merged.computeBoundingBox();
    merged.computeBoundingSphere();
    mergedGeos.push(merged);
    parts.push({
      geometry: merged,
      material: bucket.material,
      castShadow,
      receiveShadow: receiveShadow && !bucket.isGlass,
      isGlass: bucket.isGlass,
    });
  }

  const textures = Array.from(uniqueTextures);
  const materials = Array.from(uniqueMaterials);

  return {
    parts,
    sourceMeshCount,
    mergedDrawCalls: parts.length,
    textureCount: textures.length,
    textures,
    materials,
    emissiveMaterials,
    geometries: mergedGeos,
    scale,
    createTrainExpressInstance: (deckLabel = 'lower') => {
      const group = new THREE.Group();
      group.name = `cityBridgeTrain_${deckLabel}`;
      group.scale.setScalar(scale);
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        const mesh = new THREE.Mesh(p.geometry, p.material);
        mesh.castShadow = p.castShadow;
        mesh.receiveShadow = p.receiveShadow;
        if (p.isGlass) mesh.renderOrder = 2;
        mesh.frustumCulled = true;
        group.add(mesh);
      }
      return group;
    },
    dispose: () => {
      for (const g of mergedGeos) g.dispose();
      for (const t of textures) t.dispose();
      for (const m of materials) m.dispose();
    },
  };
}

/**
 * Scales cab headlights, LED destination signs, and passenger window interior glow
 * smoothly between bright daylight and dramatic dusk/night atmospheres.
 */
export function updateBridgeTrainAtmosphere(
  rig: BridgeTrainGlbRig | null,
  timeOfDay: ActiveTimeOfDay,
  blend = 1,
): void {
  if (!rig) return;
  const targetBoost =
    timeOfDay === 'night'
      ? 1.75
      : timeOfDay === 'evening'
        ? 1.35
        : 0.95;
  const safeBlend = THREE.MathUtils.clamp(blend, 0, 1);
  for (let i = 0; i < rig.emissiveMaterials.length; i++) {
    const entry = rig.emissiveMaterials[i];
    const target = entry.baseIntensity * targetBoost;
    entry.mat.emissiveIntensity = THREE.MathUtils.lerp(
      entry.mat.emissiveIntensity,
      target,
      safeBlend,
    );
  }
}
