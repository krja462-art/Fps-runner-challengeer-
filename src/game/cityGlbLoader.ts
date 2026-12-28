import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const CITY_GLB_REMOTE_URL =
  'https://raw.githubusercontent.com/krja462-art/Fps-runner-challengeer-/main/public/assets/City.glb';
export const CITY_GLB_LOCAL_URL = './assets/City.glb';
export const CITY_GLB_URL = CITY_GLB_REMOTE_URL;
export const CITY_GLB_SCALE = 0.85;
export const CITY_TILE_LOCAL_MIN_Z = -188.0;
export const CITY_TILE_LOCAL_MAX_Z = 29.0;
export const CITY_TILE_LOCAL_LENGTH = CITY_TILE_LOCAL_MAX_Z - CITY_TILE_LOCAL_MIN_Z; // 217m
export const CITY_TILE_WORLD_LENGTH = CITY_TILE_LOCAL_LENGTH * CITY_GLB_SCALE; // 184.45m
export const CITY_ROAD_WORLD_Y = 0.004 * CITY_GLB_SCALE; // exact flush top surface of City.glb main road
// Exact painted centers of the 4 outer lanes on City.glb's 17.0m (6-lane) avenue at scale=0.85
export const CITY_OUTER_LANE_X: readonly number[] = [-7.08, -4.25, 4.25, 7.08];

export type CityNodeRole = 'corridor' | 'skyline' | 'start_cap' | 'baked_obstacle' | 'skip';

export interface CityGlbMaterialTrack {
  material: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial;
  baseColor: THREE.Color;
  baseEmissive: THREE.Color;
  baseEmissiveIntensity: number;
  baseRoughness: number;
  isEmissiveAccent: boolean;
  isRoad: boolean;
  isGlass: boolean;
  isFoliage: boolean;
}

export interface CityGlbRig {
  corridorTemplate: THREE.Group;
  skylineGroup: THREE.Group;
  startCapGroup: THREE.Group;
  materialTracks: CityGlbMaterialTrack[];
  tileWorldLength: number;
  tileLocalLength: number;
  scale: number;
  dispose: () => void;
}

export interface CityAtmosphereSettings {
  timeOfDay: 'day' | 'dusk' | 'night';
  wetness?: number;
  fogColor?: THREE.Color;
}

export interface CityTileRange {
  minIndex: number;
  maxIndex: number;
  indices: number[];
}

const BAKED_OBSTACLE_RE = /^obs[-_]/i;
const SKYLINE_BLOCK_RE = /^sky[-_]/i;
const START_CAP_BLOCK_RE = /[-_]near[-_]/i;

export function isBakedObstacleName(name: string): boolean {
  return BAKED_OBSTACLE_RE.test(name.trim());
}

export function classifyCityBlockName(name: string): CityNodeRole {
  const n = name.trim();
  if (!n) return 'corridor';
  if (isBakedObstacleName(n)) return 'baked_obstacle';
  if (SKYLINE_BLOCK_RE.test(n)) return 'skyline';
  if (START_CAP_BLOCK_RE.test(n)) return 'start_cap';
  return 'corridor';
}

export function classifyRoadMeshBounds(
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  minY: number,
  maxY: number,
): 'main_road' | 'ground_apron' | 'other' {
  const spanX = maxX - minX;
  const spanZ = maxZ - minZ;
  const spanY = maxY - minY;
  const flat = spanY < 0.08 && Math.abs(maxY) < 0.15;
  if (flat && spanX >= 250 && spanZ >= 250) {
    return 'ground_apron';
  }
  if (flat && spanX >= 18 && spanX <= 24 && spanZ >= 120 && Math.abs((minX + maxX) * 0.5) < 1.5) {
    return 'main_road';
  }
  return 'other';
}

export function computeCityTileIndices(
  refZ: number,
  tileWorldLength: number = CITY_TILE_WORLD_LENGTH,
  lookBehindTiles: number = 1,
  lookAheadTiles: number = 3,
): CityTileRange {
  const safeLen = tileWorldLength > 1 ? tileWorldLength : CITY_TILE_WORLD_LENGTH;
  const centerIdx = Math.round(refZ / safeLen);
  const minIndex = centerIdx - lookAheadTiles;
  const maxIndex = centerIdx + lookBehindTiles;
  const indices: number[] = [];
  for (let i = minIndex; i <= maxIndex; i++) {
    indices.push(i);
  }
  return { minIndex, maxIndex, indices };
}

function getAncestryNames(obj: THREE.Object3D): string[] {
  const names: string[] = [];
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (cur.name) names.push(cur.name);
    cur = cur.parent;
  }
  return names;
}

function hasBakedObstacleAncestor(obj: THREE.Object3D): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (cur.name && isBakedObstacleName(cur.name)) return true;
    cur = cur.parent;
  }
  return false;
}

function resolveTopGroup(obj: THREE.Object3D, root: THREE.Object3D): THREE.Object3D | null {
  let cur: THREE.Object3D | null = obj;
  while (cur && cur.parent && cur.parent !== root) {
    cur = cur.parent;
  }
  return cur && cur.parent === root ? cur : null;
}

function classifyRoleForObject(obj: THREE.Object3D, root: THREE.Object3D): CityNodeRole {
  if (hasBakedObstacleAncestor(obj)) return 'baked_obstacle';
  const top = resolveTopGroup(obj, root);
  if (top && top.name === 'city-blocks') {
    const names = getAncestryNames(obj);
    for (const nm of names) {
      if (nm === 'city-blocks') break;
      const role = classifyCityBlockName(nm);
      if (role !== 'corridor') return role;
    }
  }
  const names = getAncestryNames(obj);
  for (const nm of names) {
    if (SKYLINE_BLOCK_RE.test(nm)) return 'skyline';
  }
  return 'corridor';
}

function upgradeTexture(
  tex: THREE.Texture | null | undefined,
  isColor: boolean,
  maxAnisotropy: number,
): void {
  if (!tex) return;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.min(maxAnisotropy, 16);
  tex.needsUpdate = true;
}

function createNormalizedNonIndexedGeometry(
  rawGeom: THREE.BufferGeometry,
  worldMatrix: THREE.Matrix4,
): THREE.BufferGeometry | null {
  if (!rawGeom.getAttribute('position')) return null;
  let g = rawGeom.clone();
  g.applyMatrix4(worldMatrix);
  if (g.index) {
    const nonIdx = g.toNonIndexed();
    g.dispose();
    g = nonIdx;
  }
  if (!g.getAttribute('normal')) {
    g.computeVertexNormals();
  }
  const keep = new Set(['position', 'normal', 'uv']);
  for (const key of Object.keys(g.attributes)) {
    if (!keep.has(key)) {
      g.deleteAttribute(key);
    }
  }
  return g;
}

function trackMaterial(
  mat: THREE.Material,
  tracks: Map<string, CityGlbMaterialTrack>,
  maxAnisotropy: number,
  isRoadHint = false,
): void {
  if (
    !(mat instanceof THREE.MeshStandardMaterial) &&
    !(mat instanceof THREE.MeshPhysicalMaterial)
  ) {
    return;
  }
  if (tracks.has(mat.uuid)) return;

  upgradeTexture(mat.map, true, maxAnisotropy);
  upgradeTexture(mat.emissiveMap, true, maxAnisotropy);
  upgradeTexture(mat.normalMap, false, maxAnisotropy);
  upgradeTexture(mat.roughnessMap, false, maxAnisotropy);
  upgradeTexture(mat.metalnessMap, false, maxAnisotropy);
  upgradeTexture(mat.aoMap, false, maxAnisotropy);

  const nm = (mat.name || '').toLowerCase();
  const isRoad = isRoadHint || /asphalt|road|street|pavement|tarmac|lane/.test(nm);
  const isGlass =
    /glass|window|facade_win|curtain/.test(nm) ||
    (mat instanceof THREE.MeshPhysicalMaterial && mat.transmission > 0.1) ||
    (mat.metalness >= 0.55 && mat.roughness <= 0.35);
  const isFoliage = /leaf|leaves|foliage|tree|bush|hedge|canopy|plant|grass/.test(nm);
  const emissiveLum =
    mat.emissive.r * 0.2126 + mat.emissive.g * 0.7152 + mat.emissive.b * 0.0722;
  const isEmissiveAccent =
    emissiveLum > 0.08 ||
    Boolean(mat.emissiveMap) ||
    /neon|sign|lamp|light|signal|led|glow|beacon|bulb|headlight|taillight/.test(nm);

  if (isFoliage && mat.transparent && mat.alphaTest <= 0) {
    mat.alphaTest = 0.35;
    mat.side = THREE.DoubleSide;
  }

  tracks.set(mat.uuid, {
    material: mat,
    baseColor: mat.color.clone(),
    baseEmissive: mat.emissive.clone(),
    baseEmissiveIntensity: mat.emissiveIntensity,
    baseRoughness: mat.roughness,
    isEmissiveAccent,
    isRoad,
    isGlass,
    isFoliage,
  });
}

function buildSubdividedRoadMesh(
  origMesh: THREE.Mesh,
  box: THREE.Box3,
  material: THREE.Material,
): THREE.Mesh {
  const width = Math.max(20.2, box.max.x - box.min.x);
  // Trim the main road quad to one seamless tile band (+0.35m seam overlap) so endless tiles never z-fight
  const overlap = 0.35;
  const tileMinZ = CITY_TILE_LOCAL_MIN_Z - overlap * 0.5;
  const tileMaxZ = CITY_TILE_LOCAL_MAX_Z + overlap * 0.5;
  const length = tileMaxZ - tileMinZ;
  const centerX = (box.min.x + box.max.x) * 0.5;
  const centerZ = (tileMinZ + tileMaxZ) * 0.5;
  const y = box.max.y + 0.004;

  const geom = new THREE.PlaneGeometry(width, length, 4, 64);
  geom.rotateX(-Math.PI / 2);

  // Preserve UV tiling ratio from original mesh proportionally across the trimmed Z band
  const origUv = origMesh.geometry.getAttribute('uv');
  if (origUv) {
    let minU = Infinity;
    let maxU = -Infinity;
    let minV = Infinity;
    let maxV = -Infinity;
    for (let i = 0; i < origUv.count; i++) {
      const u = origUv.getX(i);
      const v = origUv.getY(i);
      if (u < minU) minU = u;
      if (u > maxU) maxU = u;
      if (v < minV) minV = v;
      if (v > maxV) maxV = v;
    }
    const spanU = maxU - minU;
    const spanV = maxV - minV;
    const origSpanZ = Math.max(1e-3, box.max.z - box.min.z);
    const vStartRatio = THREE.MathUtils.clamp((tileMinZ - box.min.z) / origSpanZ, 0, 1);
    const vEndRatio = THREE.MathUtils.clamp((tileMaxZ - box.min.z) / origSpanZ, 0, 1);
    const mappedMinV = minV + spanV * vStartRatio;
    const mappedSpanV = spanV * Math.max(0.05, vEndRatio - vStartRatio);
    if (Number.isFinite(spanU) && Number.isFinite(spanV) && spanU > 0.01 && spanV > 0.01) {
      const uv = geom.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, minU + uv.getX(i) * spanU, mappedMinV + uv.getY(i) * mappedSpanV);
      }
      uv.needsUpdate = true;
    }
  }

  const mesh = new THREE.Mesh(geom, material);
  mesh.position.set(centerX, y, centerZ);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.name = 'city-glb-main-road-subdivided';
  return mesh;
}

interface BatchBucket {
  material: THREE.Material;
  hasUv: boolean;
  geometries: THREE.BufferGeometry[];
  castShadow: boolean;
  receiveShadow: boolean;
}

function flushBuckets(buckets: Map<string, BatchBucket>, target: THREE.Group, prefix: string): void {
  let idx = 0;
  for (const bucket of buckets.values()) {
    if (bucket.geometries.length === 0) continue;
    let merged: THREE.BufferGeometry | null = null;
    if (bucket.geometries.length === 1) {
      merged = bucket.geometries[0];
    } else {
      merged = mergeGeometries(bucket.geometries, false);
      for (const g of bucket.geometries) g.dispose();
    }
    if (!merged) continue;
    merged.computeBoundingSphere();
    const mesh = new THREE.Mesh(merged, bucket.material);
    mesh.name = `${prefix}-batch-${idx++}`;
    mesh.castShadow = bucket.castShadow;
    mesh.receiveShadow = bucket.receiveShadow;
    target.add(mesh);
  }
}

export async function loadCityGlbRig(
  renderer?: THREE.WebGLRenderer,
  url: string = CITY_GLB_URL,
  scale: number = CITY_GLB_SCALE,
): Promise<CityGlbRig> {
  const loader = new GLTFLoader();
  loader.setCrossOrigin('anonymous');
  const loadFrom = (src: string) =>
    new Promise<GLTF>((resolve, reject) => {
      loader.load(src, resolve, undefined, reject);
    });

  let gltf: GLTF;
  try {
    gltf = await loadFrom(url);
  } catch (err) {
    if (url !== CITY_GLB_LOCAL_URL) {
      gltf = await loadFrom(CITY_GLB_LOCAL_URL);
    } else {
      throw err;
    }
  }

  const maxAnisotropy = renderer ? renderer.capabilities.getMaxAnisotropy() : 4;
  const root = gltf.scene;
  root.updateMatrixWorld(true);

  const corridorTemplate = new THREE.Group();
  corridorTemplate.name = 'city-glb-corridor-template';
  corridorTemplate.scale.setScalar(scale);

  const skylineGroup = new THREE.Group();
  skylineGroup.name = 'city-glb-skyline-group';
  skylineGroup.scale.setScalar(scale);

  const startCapGroup = new THREE.Group();
  startCapGroup.name = 'city-glb-start-cap-group';
  startCapGroup.scale.setScalar(scale);

  const materialTrackMap = new Map<string, CityGlbMaterialTrack>();
  const allMaterials = new Set<THREE.Material>();
  const allGeometries = new Set<THREE.BufferGeometry>();

  const corridorBuckets = new Map<string, BatchBucket>();
  const skylineBuckets = new Map<string, BatchBucket>();
  const startCapBuckets = new Map<string, BatchBucket>();

  const tmpBox = new THREE.Box3();
  const tmpMat = new THREE.Matrix4();

  const addToBucket = (
    map: Map<string, BatchBucket>,
    mat: THREE.Material,
    geom: THREE.BufferGeometry,
    castShadow: boolean,
    receiveShadow: boolean,
  ): void => {
    const hasUv = Boolean(geom.getAttribute('uv'));
    const key = `${mat.uuid}|${hasUv ? 1 : 0}|${castShadow ? 1 : 0}|${receiveShadow ? 1 : 0}`;
    let b = map.get(key);
    if (!b) {
      b = { material: mat, hasUv, geometries: [], castShadow, receiveShadow };
      map.set(key, b);
    }
    b.geometries.push(geom);
  };

  const instancedClones: Array<{ role: CityNodeRole; mesh: THREE.InstancedMesh }> = [];
  const customMeshes: Array<{ role: CityNodeRole; mesh: THREE.Mesh }> = [];

  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (obj.name && isBakedObstacleName(obj.name)) return;
    const role = classifyRoleForObject(obj, root);
    if (role === 'baked_obstacle' || role === 'skip') return;

    const topGroup = resolveTopGroup(obj, root);
    const inRoadGroup = topGroup?.name === 'road-and-sidewalks';
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    const primaryMat = mats[0];
    if (!primaryMat) return;

    trackMaterial(primaryMat, materialTrackMap, maxAnisotropy, inRoadGroup);
    allMaterials.add(primaryMat);

    if (obj instanceof THREE.InstancedMesh) {
      const cloneGeom = obj.geometry.clone();
      allGeometries.add(cloneGeom);
      const cloned = new THREE.InstancedMesh(cloneGeom, primaryMat, obj.count);
      cloned.castShadow = false;
      cloned.receiveShadow = true;
      for (let i = 0; i < obj.count; i++) {
        obj.getMatrixAt(i, tmpMat);
        tmpMat.premultiply(obj.matrixWorld);
        cloned.setMatrixAt(i, tmpMat);
      }
      cloned.instanceMatrix.needsUpdate = true;
      cloned.computeBoundingSphere();
      instancedClones.push({ role, mesh: cloned });
      return;
    }

    if (inRoadGroup) {
      tmpBox.setFromBufferAttribute(
        obj.geometry.getAttribute('position') as THREE.BufferAttribute,
      );
      tmpBox.applyMatrix4(obj.matrixWorld);
      const roadKind = classifyRoadMeshBounds(
        tmpBox.min.x,
        tmpBox.max.x,
        tmpBox.min.z,
        tmpBox.max.z,
        tmpBox.min.y,
        tmpBox.max.y,
      );
      if (roadKind === 'ground_apron') {
        return;
      }
      if (roadKind === 'main_road') {
        const subRoad = buildSubdividedRoadMesh(obj, tmpBox, primaryMat);
        allGeometries.add(subRoad.geometry);
        customMeshes.push({ role: 'corridor', mesh: subRoad });
        return;
      }
    }

    const normGeom = createNormalizedNonIndexedGeometry(obj.geometry, obj.matrixWorld);
    if (!normGeom) return;

    const isSkyline = role === 'skyline';
    const isStartCap = role === 'start_cap';
    const isSmallProp =
      topGroup?.name === 'street-props' || topGroup?.name === 'traffic-signals';
    const isTree = topGroup?.name === 'street-trees';
    const castShadow =
      !isSkyline &&
      !inRoadGroup &&
      !isSmallProp &&
      (topGroup?.name === 'city-blocks' ||
        topGroup?.name === 'elevated-train-bridge' ||
        isTree);
    const receiveShadow = !isSkyline;

    if (isSkyline) {
      addToBucket(skylineBuckets, primaryMat, normGeom, false, false);
    } else if (isStartCap) {
      addToBucket(startCapBuckets, primaryMat, normGeom, castShadow, receiveShadow);
    } else {
      addToBucket(corridorBuckets, primaryMat, normGeom, castShadow, receiveShadow);
    }
  });

  flushBuckets(corridorBuckets, corridorTemplate, 'corridor');
  flushBuckets(skylineBuckets, skylineGroup, 'skyline');
  flushBuckets(startCapBuckets, startCapGroup, 'startcap');

  corridorTemplate.traverse((o) => {
    if (o instanceof THREE.Mesh) allGeometries.add(o.geometry);
  });
  skylineGroup.traverse((o) => {
    if (o instanceof THREE.Mesh) allGeometries.add(o.geometry);
  });
  startCapGroup.traverse((o) => {
    if (o instanceof THREE.Mesh) allGeometries.add(o.geometry);
  });

  for (const item of customMeshes) {
    if (item.role === 'skyline') skylineGroup.add(item.mesh);
    else if (item.role === 'start_cap') startCapGroup.add(item.mesh);
    else corridorTemplate.add(item.mesh);
  }
  for (const item of instancedClones) {
    if (item.role === 'skyline') skylineGroup.add(item.mesh);
    else if (item.role === 'start_cap') startCapGroup.add(item.mesh);
    else corridorTemplate.add(item.mesh);
  }

  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.geometry && !allGeometries.has(obj.geometry)) {
      obj.geometry.dispose();
    }
  });

  const materialTracks = Array.from(materialTrackMap.values());

  const dispose = (): void => {
    for (const g of allGeometries) g.dispose();
    for (const m of allMaterials) {
      const std = m as THREE.MeshStandardMaterial;
      std.map?.dispose();
      std.emissiveMap?.dispose();
      std.normalMap?.dispose();
      std.roughnessMap?.dispose();
      std.metalnessMap?.dispose();
      std.aoMap?.dispose();
      m.dispose();
    }
    allGeometries.clear();
    allMaterials.clear();
    materialTrackMap.clear();
  };

  return {
    corridorTemplate,
    skylineGroup,
    startCapGroup,
    materialTracks,
    tileWorldLength: CITY_TILE_LOCAL_LENGTH * scale,
    tileLocalLength: CITY_TILE_LOCAL_LENGTH,
    scale,
    dispose,
  };
}

const _atmTmpColor = new THREE.Color();

export function updateCityGlbAtmosphere(
  rig: CityGlbRig | null,
  settings: CityAtmosphereSettings,
): void {
  if (!rig) return;
  const { timeOfDay, wetness = 0 } = settings;

  const facadeTintHex =
    timeOfDay === 'night' ? 0x56688f : timeOfDay === 'dusk' ? 0xdba98c : 0xf2efe9;
  const roadTintHex =
    timeOfDay === 'night' ? 0x3b4458 : timeOfDay === 'dusk' ? 0x796762 : 0x9aa2ad;
  const foliageTintHex =
    timeOfDay === 'night' ? 0x435763 : timeOfDay === 'dusk' ? 0xbc9b76 : 0xe6efe0;

  const glassEnvBoost = timeOfDay === 'night' ? 0.85 : timeOfDay === 'dusk' ? 1.32 : 1.12;
  const accentScale = timeOfDay === 'night' ? 1.95 : timeOfDay === 'dusk' ? 1.45 : 0.42;
  const windowGlow = timeOfDay === 'night' ? 0.56 : timeOfDay === 'dusk' ? 0.28 : 0.0;

  for (const track of rig.materialTracks) {
    const mat = track.material;
    if (track.isRoad) {
      _atmTmpColor.setHex(roadTintHex);
      mat.color.copy(track.baseColor).multiply(_atmTmpColor);
      const wetFactor = Math.max(0, Math.min(1, wetness));
      const dryRough = Math.max(track.baseRoughness, 0.72);
      mat.roughness = THREE.MathUtils.lerp(dryRough, 0.14, wetFactor * 0.86);
      mat.envMapIntensity = THREE.MathUtils.lerp(0.35, 1.15, wetFactor);
    } else if (track.isFoliage) {
      _atmTmpColor.setHex(foliageTintHex);
      mat.color.copy(track.baseColor).multiply(_atmTmpColor);
      mat.roughness = Math.max(track.baseRoughness, 0.82);
    } else {
      _atmTmpColor.setHex(facadeTintHex);
      mat.color.copy(track.baseColor).multiply(_atmTmpColor);
      if (!track.isGlass && mat.metalness < 0.35) {
        mat.roughness = Math.max(track.baseRoughness, 0.76);
      }
    }

    if (track.isGlass) {
      mat.envMapIntensity = glassEnvBoost;
      if (!track.isEmissiveAccent) {
        if (windowGlow > 0.01) {
          mat.emissive.setHex(timeOfDay === 'night' ? 0xffd796 : 0xffbe7b);
          mat.emissiveIntensity = windowGlow;
        } else {
          mat.emissive.copy(track.baseEmissive);
          mat.emissiveIntensity = track.baseEmissiveIntensity;
        }
      }
    }

    if (track.isEmissiveAccent) {
      mat.emissive.copy(track.baseEmissive);
      const baseInt = track.baseEmissiveIntensity > 0 ? track.baseEmissiveIntensity : 0.65;
      mat.emissiveIntensity = baseInt * accentScale;
    }
  }
}
