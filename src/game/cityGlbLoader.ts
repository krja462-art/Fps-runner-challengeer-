import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { ActiveTimeOfDay, ActiveWeather } from './types';
import { downscaleTexturesForSoftwareGl } from './softwareGlTextureCap';
import { buildGlbCandidateUrls, isValidGlbBuffer } from './glbFetch';

export const CITY_GLB_DRIVE_FILE_ID = '1xmUeC90nyOZTiRgYqLvBH26ZxIu5zj2y';
export const CITY_GLB_REMOTE_URL = `https://drive.usercontent.google.com/download?id=${CITY_GLB_DRIVE_FILE_ID}&export=download&confirm=t`;
export const CITY_GLB_STATIC_URL = './assets/city.glb';
export const CITY_GLB_LOCAL_URL = './api/city-glb';
export const CITY_GLB_META_URL = './api/city-glb/meta';
export const CITY_GLB_CHUNK_URL_PREFIX = './api/city-glb/chunk';

/**
 * Ordered direct-fetch fallback URLs for `city.glb` used whenever the chunked Express proxy
 * (`/api/city-glb/meta`) is unavailable — e.g. GitHub Pages, static hosts, Vercel/Netlify, or Capacitor.
 */
export function buildCityGlbFallbackUrls(customUrl?: string): string[] {
  if (customUrl) {
    return buildGlbCandidateUrls(customUrl);
  }
  const ordered: string[] = [];
  const pushUnique = (u: string) => {
    if (u && !ordered.includes(u)) ordered.push(u);
  };
  for (const u of buildGlbCandidateUrls(CITY_GLB_STATIC_URL)) pushUnique(u);
  for (const u of buildGlbCandidateUrls(CITY_GLB_LOCAL_URL)) pushUnique(u);
  pushUnique(CITY_GLB_REMOTE_URL);
  return ordered;
}

/** Full native 1:1 world scale for `new city.glb`. */
export const CITY_GLB_SCALE = 1.0;

/** Repeating Z interval in unscaled GLB space where cross-streets, sidewalks, and blocks tile flush. */
export const CITY_CORRIDOR_LOCAL_MIN_Z = -188.0;
export const CITY_CORRIDOR_LOCAL_MAX_Z = 29.0;
export const CITY_TILE_LOCAL_LENGTH = CITY_CORRIDOR_LOCAL_MAX_Z - CITY_CORRIDOR_LOCAL_MIN_Z; // 217.0
export const CITY_TILE_WORLD_LENGTH = CITY_TILE_LOCAL_LENGTH * CITY_GLB_SCALE;
export const CITY_CORRIDOR_WORLD_MAX_Z = CITY_CORRIDOR_LOCAL_MAX_Z * CITY_GLB_SCALE;
export const CITY_CORRIDOR_WORLD_MIN_Z = CITY_CORRIDOR_LOCAL_MIN_Z * CITY_GLB_SCALE;

/** Minimum X clearance from highway center so outer SKY-* skyscrapers flank both sides cleanly. */
export const CITY_SKYLINE_FLANK_CLEARANCE_X = 58.0;

/** Exact dimensions matching the previous city's 3-lane highway road centered around X = 0. */
export const CITY_THREE_LANE_ROAD_WIDTH = 11.4;
export const CITY_THREE_LANE_DIVIDER_X = 1.6;
export const CITY_FULL_AVENUE_HALF_WIDTH = 10.0;
export const CITY_THREE_LANE_ROAD_Y = 0.018;
export const CITY_SHOULDER_APRON_Y = 0.012;
export const CITY_THREE_LANE_CURB_X = 5.84;
export const CITY_THREE_LANE_REPEAT_PER_CORRIDOR = 7;

export type CityNodeClassification = 'skip' | 'start_cap' | 'corridor' | 'skyline_flank';

export interface CityTilePart {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  castShadow: boolean;
  receiveShadow: boolean;
}

export interface CityThreeLaneOverlayOptions {
  roadAlbedo: THREE.Texture;
  roadBump?: THREE.Texture;
  roadRoughness?: THREE.Texture;
  sidewalkAlbedo?: THREE.Texture;
  sidewalkBump?: THREE.Texture;
  receiveShadow?: boolean;
}

export interface CityCrossStreetBand {
  minZ: number;
  maxZ: number;
}

export interface CityGlbRig {
  corridorTemplate: THREE.Group;
  corridorParts: CityTilePart[];
  startCapGroup: THREE.Group;
  skylineGroup: THREE.Group;
  tileLocalLength: number;
  tileWorldLength: number;
  corridorWorldMaxZ: number;
  corridorWorldMinZ: number;
  scale: number;
  meshCount: number;
  textureCount: number;
  textures: THREE.Texture[];
  materials: THREE.Material[];
  roadMaterials: THREE.MeshStandardMaterial[];
  glassMaterials: THREE.MeshStandardMaterial[];
  emissiveMaterials: THREE.MeshStandardMaterial[];
  facadeMaterials: THREE.MeshStandardMaterial[];
  unlitMaterials?: THREE.MeshBasicMaterial[];
  crossStreetBands?: CityCrossStreetBand[];
  createTileInstance: (tileIndex: number) => THREE.Group;
  dispose: () => void;
}

export interface LoadCityGlbOptions {
  url?: string;
  maxAnisotropy?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
  isSoftwareGl?: boolean;
  onProgress?: (fraction: number, stageLabel?: string) => void;
}

function yieldMainThread(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

export function assembleGlbChunks(chunks: readonly Uint8Array[], totalBytes: number): ArrayBuffer {
  const safeTotal = Math.max(0, Math.floor(totalBytes));
  const combined = new Uint8Array(safeTotal);
  let offset = 0;
  for (let i = 0; i < chunks.length; i++) {
    const part = chunks[i];
    if (offset + part.byteLength > safeTotal) {
      throw new Error(
        `Chunked GLB size overflow: expected ${safeTotal} bytes, received >= ${offset + part.byteLength}`,
      );
    }
    combined.set(part, offset);
    offset += part.byteLength;
  }
  if (offset !== safeTotal) {
    throw new Error(`Incomplete chunked GLB: received ${offset} of ${safeTotal} bytes`);
  }
  return combined.buffer;
}

interface ClipVertex {
  px: number;
  py: number;
  pz: number;
  nx: number;
  ny: number;
  nz: number;
  u: number;
  v: number;
  hasColor: boolean;
  r: number;
  g: number;
  b: number;
  a: number;
}

export function isRoadCenterSkylineBlocker(
  minX: number,
  maxX: number,
  clearanceHalfWidth = 17.0,
): boolean {
  return maxX > -clearanceHalfWidth && minX < clearanceHalfWidth;
}

export function computeSkylineFlankShiftX(
  minX: number,
  maxX: number,
  flankClearanceX = CITY_SKYLINE_FLANK_CLEARANCE_X,
): number {
  const centerX = (minX + maxX) * 0.5;
  if (centerX < 0) {
    return maxX > -flankClearanceX ? -flankClearanceX - maxX : 0;
  }
  return minX < flankClearanceX ? flankClearanceX - minX : 0;
}

export function wrapLocalZIntoCorridor(
  minZ: number,
  maxZ: number,
  corridorMinZ = CITY_CORRIDOR_LOCAL_MIN_Z,
  corridorMaxZ = CITY_CORRIDOR_LOCAL_MAX_Z,
): number {
  const len = corridorMaxZ - corridorMinZ;
  const centerZ = (minZ + maxZ) * 0.5;
  if (centerZ >= corridorMinZ + 4 && centerZ <= corridorMaxZ - 4) {
    return 0;
  }
  let targetZ = ((((centerZ - corridorMinZ) % len) + len) % len) + corridorMinZ;
  if (targetZ < corridorMinZ + 8) targetZ = corridorMinZ + 8;
  if (targetZ > corridorMaxZ - 8) targetZ = corridorMaxZ - 8;
  return targetZ - centerZ;
}

export function classifyCityNodeKind(
  topGroupName: string,
  nodeName: string,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  minZ: number,
  maxZ: number,
): CityNodeClassification {
  const lower = nodeName.toLowerCase();
  if (
    lower.includes('ground') ||
    lower.includes('apron') ||
    (minX < -150 && maxX > 150 && maxY - minY < 0.6 && minZ < -300)
  ) {
    return 'skip';
  }

  if (topGroupName === 'city-blocks' && nodeName.startsWith('SKY-')) {
    return 'skyline_flank';
  }

  if (maxZ <= CITY_CORRIDOR_LOCAL_MIN_Z + 0.05) {
    return 'skip';
  }

  if (minZ >= CITY_CORRIDOR_LOCAL_MAX_Z - 0.15) {
    return 'start_cap';
  }

  return 'corridor';
}

/**
 * Identifies old 4-lane main-avenue paint markings inside `new city.glb`
 * (double/single yellow center line, amber/white reflector studs, ±5m dashed lane dividers,
 * ±2.5/±7.5m lane arrows, half-road stop bars, and main-avenue crosswalk stripes)
 * so the unified 3-lane highway road renders cleanly with zero yellow center line underneath.
 */
export function isOldFourLaneRoadMarking(
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  minZ: number,
  maxZ: number,
): boolean {
  if (minY < -0.05 || maxY > 0.09) return false;
  const widthX = maxX - minX;
  const lengthZ = maxZ - minZ;
  const centerX = (minX + maxX) * 0.5;
  const absCenterX = Math.abs(centerX);

  // Only target markings on the main north-south avenue between curbs (-10 .. +10)
  if (absCenterX > 9.6) return false;

  // 1. Solid yellow center line strips along X = 0
  if (widthX <= 0.45 && lengthZ >= 8.0 && absCenterX <= 0.35) {
    return true;
  }
  // 2. Old center amber studs (X = 0) & old ±5m lane studs
  if (widthX <= 0.25 && lengthZ <= 0.25 && (absCenterX <= 0.35 || Math.abs(absCenterX - 5.0) <= 0.4)) {
    return true;
  }
  // 3. Old 4-lane dashed white lines along X = ±5.0
  if (widthX <= 0.35 && lengthZ >= 1.8 && lengthZ <= 5.2 && Math.abs(absCenterX - 5.0) <= 0.45) {
    return true;
  }
  // 4. Old 4-lane painted arrows at X = ±2.5 and ±7.5
  if (
    widthX >= 1.1 &&
    widthX <= 2.1 &&
    lengthZ >= 2.8 &&
    lengthZ <= 4.4 &&
    (Math.abs(absCenterX - 2.5) <= 0.6 || Math.abs(absCenterX - 7.5) <= 0.6)
  ) {
    return true;
  }
  // 5. Old half-road stop bars centered near X = ±5.05
  if (widthX >= 7.5 && widthX <= 10.5 && lengthZ <= 0.8 && Math.abs(absCenterX - 5.05) <= 0.8) {
    return true;
  }
  // 6. Main-avenue crosswalk bars (so our unified 3-lane crosswalks never double-render)
  if (widthX >= 0.45 && widthX <= 0.95 && lengthZ >= 3.2 && lengthZ <= 4.4 && absCenterX <= 9.2) {
    return true;
  }
  // 7. Old flat manhole covers & drain plates underneath the unified 3-lane road (prevents Z-fighting poke-through)
  if (widthX <= 1.15 && lengthZ <= 2.0 && maxY <= 0.045 && absCenterX <= 9.6) {
    return true;
  }

  return false;
}

/**
 * Merges overlapping or closely adjacent horizontal cross-street road Z bands
 * detected from `new city.glb` into clean distinct intersection turn zones.
 */
export function mergeCrossStreetBands(
  raw: readonly CityCrossStreetBand[],
  mergeGap = 6.0,
): CityCrossStreetBand[] {
  if (raw.length === 0) return [];
  const sorted = raw
    .map((b) => ({ minZ: Math.min(b.minZ, b.maxZ), maxZ: Math.max(b.minZ, b.maxZ) }))
    .sort((a, b) => a.minZ - b.minZ);
  const merged: CityCrossStreetBand[] = [sorted[0]];
  for (let i = 1; i < sorted.length; i++) {
    const cur = sorted[i];
    const prev = merged[merged.length - 1];
    if (cur.minZ <= prev.maxZ + mergeGap) {
      prev.maxZ = Math.max(prev.maxZ, cur.maxZ);
    } else {
      merged.push({ ...cur });
    }
  }
  return merged;
}

/**
 * Computes active endless tile indices `k >= 0` for the current runner `refZ`.
 * Tile `k` is placed at `z = -k * tileWorldLength`, covering `[corridorWorldMaxZ - (k+1)*tileWorldLength, corridorWorldMaxZ - k*tileWorldLength]`.
 */
export function computeCityTileIndices(
  refZ: number,
  tileWorldLength = CITY_TILE_WORLD_LENGTH,
  corridorWorldMaxZ = CITY_CORRIDOR_WORLD_MAX_Z,
  lookAheadTiles = 2,
  lookBehindTiles = 1,
): number[] {
  const safeLen = Math.max(10, tileWorldLength);
  const currentTile = Math.max(0, Math.floor((corridorWorldMaxZ - refZ) / safeLen));
  const from = Math.max(0, currentTile - Math.max(0, lookBehindTiles));
  const to = currentTile + Math.max(1, lookAheadTiles);
  const indices: number[] = [];
  for (let i = from; i <= to; i++) {
    indices.push(i);
  }
  return indices;
}

function lerpClipVertex(a: ClipVertex, b: ClipVertex, t: number): ClipVertex {
  const clamped = Math.max(0, Math.min(1, t));
  let nx = a.nx + (b.nx - a.nx) * clamped;
  let ny = a.ny + (b.ny - a.ny) * clamped;
  let nz = a.nz + (b.nz - a.nz) * clamped;
  const nLen = Math.hypot(nx, ny, nz);
  if (nLen > 1e-6) {
    nx /= nLen;
    ny /= nLen;
    nz /= nLen;
  }
  return {
    px: a.px + (b.px - a.px) * clamped,
    py: a.py + (b.py - a.py) * clamped,
    pz: a.pz + (b.pz - a.pz) * clamped,
    nx,
    ny,
    nz,
    u: a.u + (b.u - a.u) * clamped,
    v: a.v + (b.v - a.v) * clamped,
    hasColor: a.hasColor,
    r: a.r + (b.r - a.r) * clamped,
    g: a.g + (b.g - a.g) * clamped,
    b: a.b + (b.b - a.b) * clamped,
    a: a.a + (b.a - a.a) * clamped,
  };
}

function clipPolygonToZPlane(poly: ClipVertex[], bound: number, isMin: boolean): ClipVertex[] {
  if (poly.length < 3) return [];
  const out: ClipVertex[] = [];
  const isInside = (v: ClipVertex) => (isMin ? v.pz >= bound : v.pz <= bound);
  let prev = poly[poly.length - 1];
  let prevInside = isInside(prev);

  for (let i = 0; i < poly.length; i++) {
    const curr = poly[i];
    const currInside = isInside(curr);
    if (currInside !== prevInside) {
      const denom = curr.pz - prev.pz;
      const t = Math.abs(denom) > 1e-7 ? (bound - prev.pz) / denom : 0;
      const intersection = lerpClipVertex(prev, curr, t);
      intersection.pz = bound;
      out.push(intersection);
    }
    if (currInside) {
      out.push(curr);
    }
    prev = curr;
    prevInside = currInside;
  }
  return out;
}

/**
 * Clips a baked-world non-indexed `BufferGeometry` cleanly against `[minZ, maxZ]`
 * with interpolated normals and UVs so endless tiles meet flush without Z-fighting.
 */
export function clipTriangleBufferGeometryToZRange(
  sourceGeo: THREE.BufferGeometry,
  minZ: number,
  maxZ: number,
): THREE.BufferGeometry | null {
  const geo = sourceGeo.index ? sourceGeo.toNonIndexed() : sourceGeo;
  const posAttr = geo.getAttribute('position');
  if (!posAttr || posAttr.count < 3) return null;

  let normAttr = geo.getAttribute('normal');
  if (!normAttr) {
    geo.computeVertexNormals();
    normAttr = geo.getAttribute('normal');
  }
  const uvAttr = geo.getAttribute('uv');
  const colorAttr = geo.getAttribute('color');
  const hasColor = Boolean(colorAttr);
  const colorSize = colorAttr ? colorAttr.itemSize : 3;

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];

  const readVert = (idx: number): ClipVertex => ({
    px: posAttr.getX(idx),
    py: posAttr.getY(idx),
    pz: posAttr.getZ(idx),
    nx: normAttr ? normAttr.getX(idx) : 0,
    ny: normAttr ? normAttr.getY(idx) : 1,
    nz: normAttr ? normAttr.getZ(idx) : 0,
    u: uvAttr ? uvAttr.getX(idx) : 0,
    v: uvAttr ? uvAttr.getY(idx) : 0,
    hasColor,
    r: colorAttr ? colorAttr.getX(idx) : 1,
    g: colorAttr ? colorAttr.getY(idx) : 1,
    b: colorAttr ? colorAttr.getZ(idx) : 1,
    a: colorAttr && colorSize >= 4 ? colorAttr.getW(idx) : 1,
  });

  const triCount = Math.floor(posAttr.count / 3);
  for (let t = 0; t < triCount; t++) {
    const i0 = t * 3;
    const v0 = readVert(i0);
    const v1 = readVert(i0 + 1);
    const v2 = readVert(i0 + 2);

    const triMinZ = Math.min(v0.pz, v1.pz, v2.pz);
    const triMaxZ = Math.max(v0.pz, v1.pz, v2.pz);
    if (triMaxZ < minZ - 1e-5 || triMinZ > maxZ + 1e-5) {
      continue;
    }

    let poly: ClipVertex[] = [v0, v1, v2];
    if (triMinZ < minZ) {
      poly = clipPolygonToZPlane(poly, minZ, true);
    }
    if (poly.length >= 3 && triMaxZ > maxZ) {
      poly = clipPolygonToZPlane(poly, maxZ, false);
    }
    if (poly.length < 3) continue;

    for (let k = 1; k < poly.length - 1; k++) {
      const tri = [poly[0], poly[k], poly[k + 1]];
      for (let m = 0; m < 3; m++) {
        const vx = tri[m];
        positions.push(vx.px, vx.py, vx.pz);
        normals.push(vx.nx, vx.ny, vx.nz);
        uvs.push(vx.u, vx.v);
        if (hasColor) {
          if (colorSize >= 4) colors.push(vx.r, vx.g, vx.b, vx.a);
          else colors.push(vx.r, vx.g, vx.b);
        }
      }
    }
  }

  if (positions.length < 9) {
    if (geo !== sourceGeo) geo.dispose();
    return null;
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  if (hasColor) {
    out.setAttribute('color', new THREE.Float32BufferAttribute(colors, colorSize));
  }
  out.computeBoundingBox();
  out.computeBoundingSphere();

  if (geo !== sourceGeo) geo.dispose();
  return out;
}

function bakeTemplateToWorldGeometry(
  nonIndexedTemplate: THREE.BufferGeometry,
  worldMatrix: THREE.Matrix4,
): THREE.BufferGeometry | null {
  const geo = nonIndexedTemplate.clone();
  const posAttr = geo.getAttribute('position');
  if (!posAttr || posAttr.count < 3) {
    geo.dispose();
    return null;
  }

  geo.applyMatrix4(worldMatrix);

  if (worldMatrix.determinant() < 0) {
    const pos = geo.getAttribute('position');
    const uv = geo.getAttribute('uv');
    const norm = geo.getAttribute('normal');
    const col = geo.getAttribute('color');
    const swapIdx = (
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
      swapIdx(pos, i + 1, i + 2);
      swapIdx(uv, i + 1, i + 2);
      swapIdx(norm, i + 1, i + 2);
      swapIdx(col, i + 1, i + 2);
    }
  }

  if (!geo.getAttribute('normal')) {
    geo.computeVertexNormals();
  }
  if (!geo.getAttribute('uv')) {
    const uvArr = new Float32Array(posAttr.count * 2);
    geo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  }
  if (!geo.getAttribute('normal')) {
    const normArr = new Float32Array(posAttr.count * 3);
    for (let i = 1; i < normArr.length; i += 3) normArr[i] = 1;
    geo.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
  }

  return geo;
}

function buildPreparedNonIndexedTemplate(sourceGeo: THREE.BufferGeometry): THREE.BufferGeometry | null {
  const nonIndexed = sourceGeo.index ? sourceGeo.toNonIndexed() : sourceGeo.clone();
  const posAttr = nonIndexed.getAttribute('position');
  if (!posAttr || posAttr.count < 3) {
    nonIndexed.dispose();
    return null;
  }

  // Strip auxiliary attributes so mergeGeometries never fails on mismatched vertex formats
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
  return nonIndexed;
}

/**
 * Expands a `THREE.Mesh` or `THREE.InstancedMesh` (`EXT_mesh_gpu_instancing`) into
 * world-baked non-indexed `BufferGeometry` instances so zero GPU-instanced city props are lost.
 */
export function expandMeshOrInstancedToWorldGeometries(mesh: THREE.Mesh): THREE.BufferGeometry[] {
  if (!mesh.geometry) return [];
  const template = buildPreparedNonIndexedTemplate(mesh.geometry);
  if (!template) return [];

  const results: THREE.BufferGeometry[] = [];
  if (mesh instanceof THREE.InstancedMesh && mesh.count > 0) {
    const instMat = new THREE.Matrix4();
    const worldMat = new THREE.Matrix4();
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, instMat);
      worldMat.multiplyMatrices(mesh.matrixWorld, instMat);
      const baked = bakeTemplateToWorldGeometry(template, worldMat);
      if (baked) results.push(baked);
    }
    template.dispose();
    return results;
  }

  const baked = bakeTemplateToWorldGeometry(template, mesh.matrixWorld);
  template.dispose();
  if (baked) results.push(baked);
  return results;
}

interface BucketEntry {
  material: THREE.Material;
  castShadow: boolean;
  receiveShadow: boolean;
  hasColor: boolean;
  colorItemSize: number;
  geometries: THREE.BufferGeometry[];
}

function addGeometryToBuckets(
  buckets: Map<string, BucketEntry>,
  materialMap: Map<THREE.Material, number>,
  geo: THREE.BufferGeometry,
  material: THREE.Material,
  castShadow: boolean,
  receiveShadow: boolean,
): void {
  let matId = materialMap.get(material);
  if (matId === undefined) {
    matId = materialMap.size;
    materialMap.set(material, matId);
  }
  const colAttr = geo.getAttribute('color');
  const hasColor = Boolean(colAttr);
  const colorItemSize = colAttr ? colAttr.itemSize : 0;
  const key = `${matId}_${castShadow ? 1 : 0}_${receiveShadow ? 1 : 0}_${hasColor ? colorItemSize : 0}`;
  let entry = buckets.get(key);
  if (!entry) {
    entry = {
      material,
      castShadow,
      receiveShadow,
      hasColor,
      colorItemSize,
      geometries: [],
    };
    buckets.set(key, entry);
  }
  entry.geometries.push(geo);
}

async function buildPartsFromBucketsAsync(
  buckets: Map<string, BucketEntry>,
): Promise<CityTilePart[]> {
  const parts: CityTilePart[] = [];
  let sliceStart = typeof performance !== 'undefined' ? performance.now() : Date.now();
  for (const entry of buckets.values()) {
    if (entry.geometries.length === 0) continue;
    const merged =
      entry.geometries.length === 1
        ? entry.geometries[0]
        : mergeGeometries(entry.geometries, false);
    if (entry.geometries.length > 1) {
      for (const g of entry.geometries) g.dispose();
    }
    if (!merged) continue;
    merged.computeBoundingBox();
    merged.computeBoundingSphere();
    parts.push({
      geometry: merged,
      material: entry.material,
      castShadow: entry.castShadow,
      receiveShadow: entry.receiveShadow,
    });

    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - sliceStart >= 10) {
      await yieldMainThread();
      sliceStart = typeof performance !== 'undefined' ? performance.now() : Date.now();
    }
  }
  return parts;
}

function buildGroupFromParts(parts: CityTilePart[], name: string, scale: number): THREE.Group {
  const group = new THREE.Group();
  group.name = name;
  group.scale.setScalar(scale);
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    const mesh = new THREE.Mesh(p.geometry, p.material);
    mesh.castShadow = p.castShadow;
    mesh.receiveShadow = p.receiveShadow;
    mesh.matrixAutoUpdate = true;
    group.add(mesh);
  }
  return group;
}

function findTopGroupName(obj: THREE.Object3D, root: THREE.Object3D): string {
  let curr: THREE.Object3D | null = obj;
  while (curr && curr.parent && curr.parent !== root) {
    curr = curr.parent;
  }
  return curr?.name || '';
}

function findBlockNodeForMesh(mesh: THREE.Object3D, root: THREE.Object3D): THREE.Object3D {
  const topName = findTopGroupName(mesh, root);
  let curr: THREE.Object3D | null = mesh;
  while (curr && curr.parent && curr.parent.parent && curr.parent.parent !== root) {
    curr = curr.parent;
  }
  if (
    topName === 'city-blocks' ||
    topName === 'street-trees' ||
    topName === 'street-props' ||
    topName === 'traffic-signals'
  ) {
    return curr || mesh;
  }
  return mesh;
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

async function fetchBufferWithRetry(url: string, attempts = 3): Promise<Uint8Array> {
  let lastErr: unknown;
  for (let a = 0; a < attempts; a++) {
    try {
      const res = await fetch(url, { credentials: 'same-origin' });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} fetching ${url}`);
      }
      const ctype = (res.headers.get('content-type') || '').toLowerCase();
      if (ctype.includes('text/html')) {
        throw new Error(`Unexpected HTML response instead of binary GLB chunk at ${url}`);
      }
      const ab = await res.arrayBuffer();
      if (ab.byteLength === 0) {
        throw new Error(`Empty chunk response from ${url}`);
      }
      return new Uint8Array(ab);
    } catch (err) {
      lastErr = err;
      if (a < attempts - 1) {
        await new Promise((r) => setTimeout(r, 350 * (a + 1)));
      }
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}

async function downloadCityGlbBuffer(
  customUrl?: string,
  onProgress?: (fraction: number, stageLabel?: string) => void,
): Promise<ArrayBuffer> {
  if (!customUrl) {
    try {
      const metaUrl = resolveClientUrl(CITY_GLB_META_URL);
      const metaRes = await fetch(metaUrl, { credentials: 'same-origin', cache: 'no-store' });
      const metaType = (metaRes.headers.get('content-type') || '').toLowerCase();
      if (metaRes.ok && metaType.includes('application/json')) {
        const meta = (await metaRes.json()) as {
          totalBytes?: number;
          chunkSize?: number;
          chunkCount?: number;
        };
        if (
          typeof meta.totalBytes === 'number' &&
          meta.totalBytes >= 1024 &&
          typeof meta.chunkCount === 'number' &&
          meta.chunkCount >= 1
        ) {
          const chunks: Uint8Array[] = new Array(meta.chunkCount);
          let loadedBytes = 0;
          let nextIdx = 0;
          const workerCount = Math.min(2, meta.chunkCount);
          const workers = Array.from({ length: workerCount }, async () => {
            while (nextIdx < meta.chunkCount!) {
              const i = nextIdx++;
              const chunkUrl = resolveClientUrl(`${CITY_GLB_CHUNK_URL_PREFIX}/${i}`);
              const chunkBytes = await fetchBufferWithRetry(chunkUrl, 3);
              chunks[i] = chunkBytes;
              loadedBytes += chunkBytes.byteLength;
              const pct = Math.min(1, loadedBytes / meta.totalBytes!);
              onProgress?.(pct * 0.42, `DOWNLOADING CITY MODEL (${Math.round(pct * 100)}%)`);
            }
          });
          await Promise.all(workers);
          const assembled = assembleGlbChunks(chunks, meta.totalBytes);
          onProgress?.(0.44, 'PARSING 3D CITY GEOMETRY...');
          return assembled;
        }
      }
    } catch (chunkErr) {
      console.warn('[CityGLB] Chunked proxy download failed, attempting fallback fetch:', chunkErr);
    }
  }

  const fallbackUrls = buildCityGlbFallbackUrls(customUrl);
  let lastError: unknown = new Error('Failed to download new city.glb from all candidate sources');
  for (let i = 0; i < fallbackUrls.length; i++) {
    const candidate = fallbackUrls[i];
    const isRemote = /^https?:\/\//i.test(candidate) && candidate === CITY_GLB_REMOTE_URL;
    try {
      const response = await fetch(candidate, {
        credentials: isRemote ? 'omit' : 'same-origin',
        cache: 'default',
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} from ${candidate}`);
      }
      const ctype = (response.headers.get('content-type') || '').toLowerCase();
      if (ctype.includes('text/html')) {
        throw new Error(`Received HTML instead of binary city GLB from ${candidate}`);
      }
      const buffer = await response.arrayBuffer();
      if (!isValidGlbBuffer(buffer, 1024)) {
        throw new Error(`Invalid or truncated city GLB buffer (${buffer.byteLength} bytes) from ${candidate}`);
      }
      onProgress?.(0.44, 'PARSING 3D CITY GEOMETRY...');
      return buffer;
    } catch (err) {
      lastError = err;
      console.warn(`[CityGLB] Fallback source failed (${candidate}):`, err);
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

export async function loadCityGlbRig(options: LoadCityGlbOptions = {}): Promise<CityGlbRig> {
  const maxAniso = Math.min(16, Math.max(1, options.maxAnisotropy ?? 8));
  const isSoftwareGl = Boolean(options.isSoftwareGl);
  const castShadowDefault = options.castShadow ?? false;
  const receiveShadowDefault = options.receiveShadow ?? true;

  const buffer = await downloadCityGlbBuffer(options.url, options.onProgress);
  if (buffer.byteLength < 1024) {
    throw new Error(`Downloaded new city.glb too small (${buffer.byteLength} bytes)`);
  }

  // Validate glTF binary magic header ('glTF' = 0x46546C67 little-endian)
  const magic = new DataView(buffer).getUint32(0, true);
  if (magic !== 0x46546c67) {
    throw new Error(`Invalid new city.glb header (0x${magic.toString(16)})`);
  }

  const loader = new GLTFLoader();
  loader.setCrossOrigin('anonymous');
  const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
    loader.parse(buffer, '', (parsed) => resolve(parsed), reject);
  });
  options.onProgress?.(0.55, 'PREPARING 3D CITY ARCHITECTURE...');
  await yieldMainThread();

  const root = gltf.scene;
  root.updateMatrixWorld(true);

  const uniqueMaterials = new Set<THREE.Material>();
  const uniqueTextures = new Set<THREE.Texture>();
  const roadMaterials: THREE.MeshStandardMaterial[] = [];
  const glassMaterials: THREE.MeshStandardMaterial[] = [];
  const rawCrossStreetBands: CityCrossStreetBand[] = [];
  const emissiveMaterials: THREE.MeshStandardMaterial[] = [];
  const facadeMaterials: THREE.MeshStandardMaterial[] = [];
  const unlitMaterials: THREE.MeshBasicMaterial[] = [];

  const corridorBuckets = new Map<string, BucketEntry>();
  const startCapBuckets = new Map<string, BucketEntry>();
  const materialIds = new Map<THREE.Material, number>();
  const blockBoundsCache = new Map<THREE.Object3D, THREE.Box3>();
  const tempBox = new THREE.Box3();

  // Pass 1: Collect meshes & classify materials via real PBR properties
  // (all 105 materials in new city.glb have undefined names, so classify by metalness/roughness/emissive)
  const collectedMeshes: Array<{ obj: THREE.Mesh; primaryMat: THREE.Material }> = [];
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh) || !obj.geometry) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    const primaryMat = mats[0];
    if (!primaryMat) return;
    collectedMeshes.push({ obj, primaryMat });

    if (!uniqueMaterials.has(primaryMat)) {
      uniqueMaterials.add(primaryMat);
      if (primaryMat instanceof THREE.MeshStandardMaterial) {
        const matLower = (primaryMat.name || '').toLowerCase();
        const texKeys: Array<
          'map' | 'emissiveMap' | 'roughnessMap' | 'normalMap' | 'bumpMap' | 'metalnessMap'
        > = ['map', 'emissiveMap', 'roughnessMap', 'normalMap', 'bumpMap', 'metalnessMap'];
        for (const k of texKeys) {
          const tex = primaryMat[k];
          if (tex) {
            uniqueTextures.add(tex);
            tex.anisotropy = Math.max(tex.anisotropy || 1, maxAniso);
            tex.minFilter = THREE.LinearMipmapLinearFilter;
            tex.magFilter = THREE.LinearFilter;
            tex.needsUpdate = true;
          }
        }
        if (primaryMat.map) {
          primaryMat.map.colorSpace = THREE.SRGBColorSpace;
        }
        if (primaryMat.emissiveMap) {
          primaryMat.emissiveMap.colorSpace = THREE.SRGBColorSpace;
        }
        if (primaryMat.bumpMap) {
          primaryMat.bumpScale = Math.max(primaryMat.bumpScale || 0.04, 0.18);
        }
        if (primaryMat.normalMap) {
          primaryMat.normalScale.set(
            Math.max(Math.abs(primaryMat.normalScale.x), 1.42),
            Math.max(Math.abs(primaryMat.normalScale.y), 1.42),
          );
        }

        const hasEmissive = Boolean(primaryMat.emissive && primaryMat.emissive.getHex() !== 0x000000);
        const isGlassByPbr =
          matLower.includes('glass') ||
          matLower.includes('window') ||
          (!hasEmissive && primaryMat.roughness <= 0.25 && primaryMat.metalness >= 0.15);
        const isMetalByPbr =
          matLower.includes('metal') ||
          matLower.includes('steel') ||
          matLower.includes('pole') ||
          matLower.includes('hydrant') ||
          matLower.includes('chrome') ||
          matLower.includes('iron') ||
          matLower.includes('alu') ||
          (!hasEmissive && primaryMat.metalness >= 0.52);

        if (matLower.includes('road') || matLower.includes('asphalt') || matLower.includes('street')) {
          primaryMat.roughness = Math.max(primaryMat.roughness, 0.86);
          primaryMat.metalness = Math.min(primaryMat.metalness, 0.04);
          primaryMat.envMapIntensity = 0.24;
          primaryMat.userData.baseEnvMapIntensity = 0.24;
          primaryMat.userData.baseRoughness = primaryMat.roughness;
          primaryMat.userData.baseColor = primaryMat.color.clone();
          roadMaterials.push(primaryMat);
          facadeMaterials.push(primaryMat);
        } else if (isGlassByPbr) {
          // Architectural windows reflect sky naturally by day without blinding night glare
          primaryMat.roughness = Math.min(primaryMat.roughness, 0.14);
          primaryMat.envMapIntensity = 1.15;
          primaryMat.userData.baseEnvMapIntensity = 1.15;
          primaryMat.userData.baseRoughness = primaryMat.roughness;
          primaryMat.userData.baseEmissiveIntensity = primaryMat.emissiveIntensity || 0;
          glassMaterials.push(primaryMat);
        } else if (isMetalByPbr) {
          // Street poles, hydrants, steel frames & hardware catch clean specular highlights
          primaryMat.roughness = Math.min(primaryMat.roughness, 0.34);
          primaryMat.envMapIntensity = 1.05;
          primaryMat.userData.baseEnvMapIntensity = 1.05;
          primaryMat.userData.baseColor = primaryMat.color.clone();
          facadeMaterials.push(primaryMat);
        } else if (
          matLower.includes('leaf') ||
          matLower.includes('foliage') ||
          matLower.includes('tree') ||
          matLower.includes('bush') ||
          matLower.includes('canopy')
        ) {
          primaryMat.roughness = Math.max(primaryMat.roughness, 0.92);
          primaryMat.metalness = 0.0;
          primaryMat.envMapIntensity = 0.16;
          primaryMat.userData.baseEnvMapIntensity = 0.16;
          primaryMat.userData.baseColor = primaryMat.color.clone();
          facadeMaterials.push(primaryMat);
        } else if (!hasEmissive) {
          // Matte architectural brick, limestone, plaster, concrete, awnings & sidewalks
          primaryMat.roughness = Math.max(primaryMat.roughness, 0.86);
          primaryMat.metalness = Math.min(primaryMat.metalness, 0.03);
          primaryMat.envMapIntensity = 0.18;
          primaryMat.userData.baseEnvMapIntensity = 0.18;
          primaryMat.userData.baseColor = primaryMat.color.clone();
          facadeMaterials.push(primaryMat);
        }
        if (hasEmissive) {
          primaryMat.userData.baseEmissiveIntensity = primaryMat.emissiveIntensity || 1.0;
          emissiveMaterials.push(primaryMat);
        }
        primaryMat.needsUpdate = true;
      } else if (primaryMat instanceof THREE.MeshBasicMaterial) {
        if (primaryMat.map) {
          uniqueTextures.add(primaryMat.map);
          primaryMat.map.anisotropy = Math.max(primaryMat.map.anisotropy || 1, maxAniso);
          primaryMat.map.minFilter = THREE.LinearMipmapLinearFilter;
          primaryMat.map.magFilter = THREE.LinearFilter;
          primaryMat.map.colorSpace = THREE.SRGBColorSpace;
          primaryMat.map.needsUpdate = true;
        }
        primaryMat.userData.baseColor = primaryMat.color.clone();
        unlitMaterials.push(primaryMat);
        primaryMat.needsUpdate = true;
      }
    }
  });

  if (isSoftwareGl && uniqueTextures.size > 0) {
    downscaleTexturesForSoftwareGl(uniqueTextures, 256);
  }

  // Pass 2: Time-sliced async geometry baking, Z-clipping, instancing expansion & material bucketing
  let sliceStart = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const totalMeshes = Math.max(1, collectedMeshes.length);
  for (let i = 0; i < collectedMeshes.length; i++) {
    const { obj, primaryMat } = collectedMeshes[i];
    const topName = findTopGroupName(obj, root);
    const bakedGeos = expandMeshOrInstancedToWorldGeometries(obj);
    if (bakedGeos.length === 0) continue;

    // Road & sidewalks layer: exact Sutherland-Hodgman Z clipping so Block 0/1/2/3 seams match flush
    if (topName === 'road-and-sidewalks') {
      const objLower = (obj.name || '').toLowerCase();
      const matLower = (primaryMat.name || '').toLowerCase();
      if (matLower.includes('road') || objLower.includes('road')) {
        if (primaryMat instanceof THREE.MeshStandardMaterial && !roadMaterials.includes(primaryMat)) {
          primaryMat.userData.baseRoughness = primaryMat.roughness;
          roadMaterials.push(primaryMat);
        }
      }

      for (let gIdx = 0; gIdx < bakedGeos.length; gIdx++) {
        const bakedGeo = bakedGeos[gIdx];
        bakedGeo.computeBoundingBox();
        const meshBox = bakedGeo.boundingBox;
        const isGroundApron =
          !meshBox ||
          objLower.includes('apron') ||
          objLower.includes('ground') ||
          matLower.includes('apron') ||
          (meshBox.min.x < -150 &&
            meshBox.max.x > 150 &&
            meshBox.max.y - meshBox.min.y < 0.6 &&
            meshBox.min.z < -300);

        const isOldLaneMark =
          Boolean(meshBox) &&
          isOldFourLaneRoadMarking(
            meshBox!.min.x,
            meshBox!.max.x,
            meshBox!.min.y,
            meshBox!.max.y,
            meshBox!.min.z,
            meshBox!.max.z,
          );

        if (isGroundApron || isOldLaneMark) {
          bakedGeo.dispose();
          continue;
        }

        // Detect horizontal cross-street road turns intersecting the main 3-lane avenue
        if (
          meshBox &&
          meshBox.min.x < -18 &&
          meshBox.max.x > 18 &&
          meshBox.max.y - meshBox.min.y < 0.35 &&
          meshBox.min.y >= -0.2 &&
          meshBox.max.y <= 0.28 &&
          meshBox.max.z - meshBox.min.z >= 4.0 &&
          meshBox.max.z - meshBox.min.z <= 30.0 &&
          meshBox.max.z >= CITY_CORRIDOR_LOCAL_MIN_Z &&
          meshBox.min.z <= CITY_CORRIDOR_LOCAL_MAX_Z
        ) {
          rawCrossStreetBands.push({
            minZ: Math.max(CITY_CORRIDOR_LOCAL_MIN_Z, meshBox.min.z),
            maxZ: Math.min(CITY_CORRIDOR_LOCAL_MAX_Z, meshBox.max.z),
          });
        }

        const corridorClipped = clipTriangleBufferGeometryToZRange(
          bakedGeo,
          CITY_CORRIDOR_LOCAL_MIN_Z,
          CITY_CORRIDOR_LOCAL_MAX_Z,
        );
        if (corridorClipped) {
          addGeometryToBuckets(
            corridorBuckets,
            materialIds,
            corridorClipped,
            primaryMat,
            false,
            receiveShadowDefault,
          );
        }

        const capClipped = clipTriangleBufferGeometryToZRange(
          bakedGeo,
          CITY_CORRIDOR_LOCAL_MAX_Z,
          80.0,
        );
        if (capClipped) {
          addGeometryToBuckets(
            startCapBuckets,
            materialIds,
            capClipped,
            primaryMat,
            false,
            receiveShadowDefault,
          );
        }

        bakedGeo.dispose();
      }
    } else {
      const blockNode = findBlockNodeForMesh(obj, root);
      let blockBox = blockBoundsCache.get(blockNode);
      if (!blockBox) {
        tempBox.setFromObject(blockNode);
        blockBox = tempBox.clone();
        blockBoundsCache.set(blockNode, blockBox);
      }

      const kind = classifyCityNodeKind(
        topName,
        blockNode.name || obj.name || '',
        blockBox.min.x,
        blockBox.max.x,
        blockBox.min.y,
        blockBox.max.y,
        blockBox.min.z,
        blockBox.max.z,
      );

      if (kind === 'skip') {
        for (const g of bakedGeos) g.dispose();
      } else {
        const isLowProp =
          topName === 'elevated-train-bridge' ||
          topName === 'traffic-signals' ||
          topName === 'street-trees' ||
          topName === 'street-props';
        const cast = castShadowDefault && isLowProp;

        for (let gIdx = 0; gIdx < bakedGeos.length; gIdx++) {
          const bakedGeo = bakedGeos[gIdx];
          if (kind === 'skyline_flank') {
            const shiftX = computeSkylineFlankShiftX(blockBox.min.x, blockBox.max.x);
            const shiftZ = wrapLocalZIntoCorridor(blockBox.min.z, blockBox.max.z);
            if (shiftX !== 0 || shiftZ !== 0) {
              bakedGeo.translate(shiftX, 0, shiftZ);
            }
            addGeometryToBuckets(corridorBuckets, materialIds, bakedGeo, primaryMat, false, false);
          } else if (kind === 'start_cap') {
            addGeometryToBuckets(
              startCapBuckets,
              materialIds,
              bakedGeo,
              primaryMat,
              cast,
              receiveShadowDefault,
            );
          } else {
            addGeometryToBuckets(
              corridorBuckets,
              materialIds,
              bakedGeo,
              primaryMat,
              cast,
              receiveShadowDefault,
            );
          }
        }
      }
    }

    if ((i & 31) === 31) {
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (now - sliceStart >= 10) {
        const buildRatio = (i + 1) / totalMeshes;
        options.onProgress?.(
          0.55 + buildRatio * 0.25,
          'BUILDING 3D CITY...',
        );
        await yieldMainThread();
        sliceStart = typeof performance !== 'undefined' ? performance.now() : Date.now();
      }
    }
  }

  // Free raw unmerged source geometries cleanly
  for (let i = 0; i < collectedMeshes.length; i++) {
    collectedMeshes[i].obj.geometry?.dispose();
  }

  options.onProgress?.(0.82, 'MERGING CITY DISTRICT MESHES...');
  const corridorParts = await buildPartsFromBucketsAsync(corridorBuckets);
  const startCapParts = await buildPartsFromBucketsAsync(startCapBuckets);
  options.onProgress?.(0.88, 'PREPARING CITY TEXTURES...');

  const corridorTemplate = buildGroupFromParts(
    corridorParts,
    'cityGlbCorridorTemplate',
    CITY_GLB_SCALE,
  );
  const startCapGroup = buildGroupFromParts(startCapParts, 'cityGlbStartCap', CITY_GLB_SCALE);
  const skylineGroup = new THREE.Group();
  skylineGroup.name = 'cityGlbSkyline';

  const materialsList = Array.from(uniqueMaterials);
  const texturesList = Array.from(uniqueTextures);

  return {
    corridorTemplate,
    corridorParts,
    startCapGroup,
    skylineGroup,
    tileLocalLength: CITY_TILE_LOCAL_LENGTH,
    tileWorldLength: CITY_TILE_WORLD_LENGTH,
    corridorWorldMaxZ: CITY_CORRIDOR_WORLD_MAX_Z,
    corridorWorldMinZ: CITY_CORRIDOR_WORLD_MIN_Z,
    scale: CITY_GLB_SCALE,
    meshCount: collectedMeshes.length,
    textureCount: texturesList.length,
    textures: texturesList,
    materials: materialsList,
    roadMaterials,
    glassMaterials,
    emissiveMaterials,
    facadeMaterials,
    unlitMaterials,
    crossStreetBands: mergeCrossStreetBands(rawCrossStreetBands),
    createTileInstance: (tileIndex: number) => {
      const tile = buildGroupFromParts(
        corridorParts,
        `cityGlbTile_${tileIndex}`,
        CITY_GLB_SCALE,
      );
      tile.position.set(0, 0, -tileIndex * CITY_TILE_WORLD_LENGTH);
      return tile;
    },
    dispose: () => {
      for (const p of corridorParts) p.geometry.dispose();
      for (const p of startCapParts) p.geometry.dispose();
      for (const t of texturesList) t.dispose();
      for (const m of materialsList) m.dispose();
    },
  };
}

const _cityFacadeGoalColor = new THREE.Color();

export function updateCityGlbAtmosphere(
  rig: CityGlbRig | null,
  weather: ActiveWeather,
  timeOfDay: ActiveTimeOfDay,
  blend = 1.0,
): void {
  if (!rig) return;
  const alpha = Math.max(0, Math.min(1, blend));
  const targetWetRoadRoughness =
    weather === 'storm' ? 0.52 : weather === 'rain' ? 0.62 : null;
  const envReflectMult = timeOfDay === 'night' ? 0.34 : timeOfDay === 'evening' ? 0.68 : 1.0;

  const tintR = timeOfDay === 'night' ? 0.17 : timeOfDay === 'evening' ? 0.74 : 1.0;
  const tintG = timeOfDay === 'night' ? 0.22 : timeOfDay === 'evening' ? 0.56 : 1.0;
  const tintB = timeOfDay === 'night' ? 0.35 : timeOfDay === 'evening' ? 0.46 : 1.0;
  const key = `${weather}:${timeOfDay}`;
  const anyRig = rig as unknown as { __settledAtmKey?: string };
  if (alpha < 1.0 && anyRig.__settledAtmKey === key) {
    return;
  }

  let maxDelta = 0;
  for (let i = 0; i < rig.roadMaterials.length; i++) {
    const mat = rig.roadMaterials[i];
    const baseR = typeof mat.userData.baseRoughness === 'number' ? mat.userData.baseRoughness : 0.82;
    const goalR = targetWetRoadRoughness !== null ? Math.min(baseR, targetWetRoadRoughness) : baseR;
    const d = Math.abs(goalR - mat.roughness);
    if (d > maxDelta) maxDelta = d;
    mat.roughness += (goalR - mat.roughness) * alpha;
  }

  for (let i = 0; i < rig.facadeMaterials.length; i++) {
    const mat = rig.facadeMaterials[i];
    const baseCol = mat.userData.baseColor as THREE.Color | undefined;
    if (!baseCol) continue;
    _cityFacadeGoalColor.setRGB(baseCol.r * tintR, baseCol.g * tintG, baseCol.b * tintB);
    maxDelta = Math.max(
      maxDelta,
      Math.abs(_cityFacadeGoalColor.r - mat.color.r),
      Math.abs(_cityFacadeGoalColor.g - mat.color.g),
      Math.abs(_cityFacadeGoalColor.b - mat.color.b),
    );
    mat.color.lerp(_cityFacadeGoalColor, alpha);
  }
  const roadTintR = timeOfDay === 'night' ? 0.38 : timeOfDay === 'evening' ? 0.84 : 1.0;
  const roadTintG = timeOfDay === 'night' ? 0.42 : timeOfDay === 'evening' ? 0.72 : 1.0;
  const roadTintB = timeOfDay === 'night' ? 0.54 : timeOfDay === 'evening' ? 0.66 : 1.0;
  const cacheRig = rig as unknown as {
    __roadOnlyMats?: THREE.MeshStandardMaterial[];
  };
  let roadOnlyMats = cacheRig.__roadOnlyMats;
  if (!roadOnlyMats) {
    const facadeSet = new Set<THREE.MeshStandardMaterial>(rig.facadeMaterials);
    roadOnlyMats = rig.roadMaterials.filter((m) => !facadeSet.has(m));
    cacheRig.__roadOnlyMats = roadOnlyMats;
  }
  for (let i = 0; i < roadOnlyMats.length; i++) {
    const mat = roadOnlyMats[i];
    const baseCol = mat.userData.baseColor as THREE.Color | undefined;
    if (!baseCol) continue;
    _cityFacadeGoalColor.setRGB(baseCol.r * roadTintR, baseCol.g * roadTintG, baseCol.b * roadTintB);
    maxDelta = Math.max(
      maxDelta,
      Math.abs(_cityFacadeGoalColor.r - mat.color.r),
      Math.abs(_cityFacadeGoalColor.g - mat.color.g),
      Math.abs(_cityFacadeGoalColor.b - mat.color.b),
    );
    mat.color.lerp(_cityFacadeGoalColor, alpha);
  }
  const unlitMats = rig.unlitMaterials;
  if (unlitMats) {
    const unlitR = timeOfDay === 'night' ? 0.24 : timeOfDay === 'evening' ? 0.82 : 1.0;
    const unlitG = timeOfDay === 'night' ? 0.28 : timeOfDay === 'evening' ? 0.68 : 1.0;
    const unlitB = timeOfDay === 'night' ? 0.40 : timeOfDay === 'evening' ? 0.60 : 1.0;
    for (let i = 0; i < unlitMats.length; i++) {
      const mat = unlitMats[i];
      const baseCol = mat.userData.baseColor as THREE.Color | undefined;
      if (!baseCol) continue;
      _cityFacadeGoalColor.setRGB(baseCol.r * unlitR, baseCol.g * unlitG, baseCol.b * unlitB);
      maxDelta = Math.max(
        maxDelta,
        Math.abs(_cityFacadeGoalColor.r - mat.color.r),
        Math.abs(_cityFacadeGoalColor.g - mat.color.g),
        Math.abs(_cityFacadeGoalColor.b - mat.color.b),
      );
      mat.color.lerp(_cityFacadeGoalColor, alpha);
    }
  }

  for (let i = 0; i < rig.glassMaterials.length; i++) {
    const mat = rig.glassMaterials[i];
    const baseEnv = typeof mat.userData.baseEnvMapIntensity === 'number' ? mat.userData.baseEnvMapIntensity : 1.15;
    const goalEnv = baseEnv * envReflectMult;
    maxDelta = Math.max(maxDelta, Math.abs(goalEnv - mat.envMapIntensity));
    mat.envMapIntensity += (goalEnv - mat.envMapIntensity) * alpha;
  }

  for (let i = 0; i < rig.facadeMaterials.length; i++) {
    const mat = rig.facadeMaterials[i];
    if (typeof mat.userData.baseEnvMapIntensity === 'number') {
      const goalEnv = mat.userData.baseEnvMapIntensity * envReflectMult;
      maxDelta = Math.max(maxDelta, Math.abs(goalEnv - mat.envMapIntensity));
      mat.envMapIntensity += (goalEnv - mat.envMapIntensity) * alpha;
    }
  }

  const nightBoost = timeOfDay === 'night' ? 1.16 : timeOfDay === 'evening' ? 1.06 : 0.72;
  for (let i = 0; i < rig.emissiveMaterials.length; i++) {
    const mat = rig.emissiveMaterials[i];
    const baseE =
      typeof mat.userData.baseEmissiveIntensity === 'number'
        ? mat.userData.baseEmissiveIntensity
        : 1.0;
    const goalE = baseE * nightBoost;
    maxDelta = Math.max(maxDelta, Math.abs(goalE - mat.emissiveIntensity));
    mat.emissiveIntensity += (goalE - mat.emissiveIntensity) * alpha;
  }

  if (maxDelta < 0.004 || alpha >= 0.999) {
    anyRig.__settledAtmKey = key;
  } else {
    anyRig.__settledAtmKey = undefined;
  }
}

export interface CityThreeLaneRoadOverlayRig {
  corridorTemplate: THREE.Group;
  startCapGroup: THREE.Group;
  roadMaterials: THREE.MeshStandardMaterial[];
  createTileOverlay: (tileIndex: number) => THREE.Group;
  dispose: () => void;
}

/**
 * Builds the seamless unified 3-lane highway road overlay (matching the previous city's
 * 11.4m weathered charcoal asphalt road with left amber / right white shoulders, two pure-white
 * dashed lane dividers at X = ±1.6, raised 3D Cat's-Eye reflector studs, concrete curbs, and
 * clean outer paved shoulder aprons meeting the GLB city sidewalks flush at X = ±10.0).
 * Character runs straight down the open center lane (X = 0) with NO center yellow line.
 */
export function buildCityThreeLaneRoadOverlay(
  options: CityThreeLaneOverlayOptions,
): CityThreeLaneRoadOverlayRig {
  const receiveShadow = Boolean(options.receiveShadow);
  const ownedGeos: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];
  const ownedTextures: THREE.Texture[] = [];
  const roadMaterials: THREE.MeshStandardMaterial[] = [];

  const makeClonedTex = (
    src: THREE.Texture | undefined,
    repeatX: number,
    repeatY: number,
    isSrgb: boolean,
  ) => {
    if (!src) return undefined;
    const tex = src.clone();
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = Math.min(8, Math.max(src.anisotropy || 1, 4));
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    if (isSrgb) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    ownedTextures.push(tex);
    return tex;
  };

  const makeRoadMat = (repeatY: number): THREE.MeshStandardMaterial => {
    const map = makeClonedTex(options.roadAlbedo, 1, repeatY, true);
    const bumpMap = makeClonedTex(options.roadBump, 1, repeatY, false);
    const roughnessMap = makeClonedTex(options.roadRoughness, 1, repeatY, false);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xe6eaf0,
      map,
      bumpMap,
      bumpScale: 0.26,
      roughnessMap,
      roughness: 0.86,
      metalness: 0.08,
      envMapIntensity: 0.52,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    mat.userData.baseRoughness = 0.86;
    mat.userData.baseColor = mat.color.clone();
    ownedMats.push(mat);
    roadMaterials.push(mat);
    return mat;
  };

  const shoulderMap = makeClonedTex(options.sidewalkAlbedo, 1.5, 22, true);
  const shoulderBump = makeClonedTex(options.sidewalkBump, 1.5, 22, false);
  const shoulderMat = new THREE.MeshStandardMaterial({
    color: shoulderMap ? 0x5c6674 : 0x424a56,
    map: shoulderMap,
    bumpMap: shoulderBump,
    bumpScale: 0.22,
    roughness: 0.92,
    metalness: 0.04,
    envMapIntensity: 0.20,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  shoulderMat.userData.baseColor = shoulderMat.color.clone();
  const curbBump = makeClonedTex(options.sidewalkBump, 0.35, 26, false);
  const curbMat = new THREE.MeshStandardMaterial({
    color: 0x76808e,
    bumpMap: curbBump,
    bumpScale: 0.16,
    roughness: 0.84,
    metalness: 0.05,
    envMapIntensity: 0.24,
  });
  curbMat.userData.baseColor = curbMat.color.clone();
  roadMaterials.push(shoulderMat, curbMat);
  const studBodyMat = new THREE.MeshStandardMaterial({
    color: 0x1e2530,
    roughness: 0.48,
    metalness: 0.65,
  });
  const studWhiteLensMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0x94a3b8,
    emissiveIntensity: 0.28,
    roughness: 0.18,
    metalness: 0.35,
  });
  const studAmberLensMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.32,
    roughness: 0.2,
    metalness: 0.2,
  });
  ownedMats.push(shoulderMat, curbMat, studBodyMat, studWhiteLensMat, studAmberLensMat);

  const shoulderWidth = CITY_FULL_AVENUE_HALF_WIDTH - CITY_THREE_LANE_ROAD_WIDTH * 0.5; // 4.3m
  const shoulderOffsetX = CITY_THREE_LANE_ROAD_WIDTH * 0.5 + shoulderWidth * 0.5; // 7.85m
  const studBodyGeo = new THREE.BoxGeometry(0.16, 0.022, 0.18);
  const studLensGeo = new THREE.BoxGeometry(0.11, 0.012, 0.055);
  const curbTabGeo = new THREE.BoxGeometry(0.08, 0.05, 0.26);
  ownedGeos.push(studBodyGeo, studLensGeo, curbTabGeo);

  const buildSpan = (
    name: string,
    minZ: number,
    maxZ: number,
    repeatY: number,
  ): THREE.Group => {
    const group = new THREE.Group();
    group.name = name;
    const len = maxZ - minZ;
    const centerZ = (minZ + maxZ) * 0.5;
    const roadMat = makeRoadMat(repeatY);

    // 1. Unified 3-lane highway deck (11.4m wide, X = [-5.7, +5.7])
    const roadGeo = new THREE.PlaneGeometry(CITY_THREE_LANE_ROAD_WIDTH, len);
    roadGeo.rotateX(-Math.PI / 2);
    ownedGeos.push(roadGeo);
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.position.set(0, CITY_THREE_LANE_ROAD_Y, centerZ);
    roadMesh.receiveShadow = receiveShadow;
    group.add(roadMesh);

    // 2. Clean outer paved shoulder aprons meeting city sidewalks flush at X = ±10.0
    const flankGeo = new THREE.PlaneGeometry(shoulderWidth, len);
    flankGeo.rotateX(-Math.PI / 2);
    ownedGeos.push(flankGeo);
    for (const side of [-1, 1] as const) {
      const flank = new THREE.Mesh(flankGeo, shoulderMat);
      flank.position.set(side * shoulderOffsetX, CITY_SHOULDER_APRON_Y, centerZ);
      flank.receiveShadow = receiveShadow;
      group.add(flank);
    }

    // 3. Low beveled concrete highway curbs cleanly framing the 3 playable lanes
    const curbGeo = new THREE.BoxGeometry(0.28, 0.11, len);
    ownedGeos.push(curbGeo);
    for (const side of [-1, 1] as const) {
      const curb = new THREE.Mesh(curbGeo, curbMat);
      curb.position.set(side * CITY_THREE_LANE_CURB_X, CITY_SHOULDER_APRON_Y + 0.055, centerZ);
      curb.receiveShadow = receiveShadow;
      group.add(curb);
    }

    // 4. Instanced raised Cat's-Eye highway reflector studs along the two lane dividers (X = ±1.6)
    const studZs: number[] = [];
    for (let z = minZ + 3.875; z < maxZ - 1; z += 7.75) {
      studZs.push(z);
    }
    const studCount = studZs.length * 2;
    if (studCount > 0) {
      const bodies = new THREE.InstancedMesh(studBodyGeo, studBodyMat, studCount);
      const lensF = new THREE.InstancedMesh(studLensGeo, studWhiteLensMat, studCount);
      const lensR = new THREE.InstancedMesh(studLensGeo, studAmberLensMat, studCount);
      const mat4 = new THREE.Matrix4();
      let idx = 0;
      for (let i = 0; i < studZs.length; i++) {
        const z = studZs[i];
        for (const sx of [-CITY_THREE_LANE_DIVIDER_X, CITY_THREE_LANE_DIVIDER_X] as const) {
          mat4.makeTranslation(sx, CITY_THREE_LANE_ROAD_Y + 0.011, z);
          bodies.setMatrixAt(idx, mat4);
          mat4.makeTranslation(sx, CITY_THREE_LANE_ROAD_Y + 0.02, z + 0.04);
          lensF.setMatrixAt(idx, mat4);
          mat4.makeTranslation(sx, CITY_THREE_LANE_ROAD_Y + 0.02, z - 0.04);
          lensR.setMatrixAt(idx, mat4);
          idx++;
        }
      }
      bodies.instanceMatrix.needsUpdate = true;
      lensF.instanceMatrix.needsUpdate = true;
      lensR.instanceMatrix.needsUpdate = true;
      bodies.computeBoundingSphere();
      lensF.computeBoundingSphere();
      lensR.computeBoundingSphere();
      group.add(bodies, lensF, lensR);
    }

    // 5. Instanced reflective curb delineator tabs along X = ±5.7
    const tabZs: number[] = [];
    for (let z = minZ + 4; z < maxZ - 2; z += 12) {
      tabZs.push(z);
    }
    const tabCount = tabZs.length * 2;
    if (tabCount > 0) {
      const tabs = new THREE.InstancedMesh(curbTabGeo, studAmberLensMat, tabCount);
      const tabsR = new THREE.InstancedMesh(curbTabGeo, studWhiteLensMat, tabCount);
      const mat4 = new THREE.Matrix4();
      let idxL = 0;
      let idxR = 0;
      for (let i = 0; i < tabZs.length; i++) {
        const z = tabZs[i];
        mat4.makeTranslation(-5.69, CITY_SHOULDER_APRON_Y + 0.085, z);
        tabs.setMatrixAt(idxL++, mat4);
        mat4.makeTranslation(5.69, CITY_SHOULDER_APRON_Y + 0.085, z);
        tabsR.setMatrixAt(idxR++, mat4);
      }
      tabs.count = idxL;
      tabsR.count = idxR;
      tabs.instanceMatrix.needsUpdate = true;
      tabsR.instanceMatrix.needsUpdate = true;
      tabs.computeBoundingSphere();
      tabsR.computeBoundingSphere();
      group.add(tabs, tabsR);
    }

    return group;
  };

  const corridorTemplate = buildSpan(
    'cityThreeLaneRoadCorridor',
    CITY_CORRIDOR_LOCAL_MIN_Z,
    CITY_CORRIDOR_LOCAL_MAX_Z,
    CITY_THREE_LANE_REPEAT_PER_CORRIDOR,
  );
  // Seamless continuation across starting cap [29 .. 91] (62m = 2 × 31m exact repeat unit!)
  const startCapGroup = buildSpan('cityThreeLaneRoadStartCap', CITY_CORRIDOR_LOCAL_MAX_Z, 91.0, 2);

  return {
    corridorTemplate,
    startCapGroup,
    roadMaterials,
    createTileOverlay: (tileIndex: number) => {
      const clone = corridorTemplate.clone(true);
      clone.name = `cityThreeLaneRoadTile_${tileIndex}`;
      clone.position.set(0, 0, -tileIndex * CITY_TILE_WORLD_LENGTH);
      return clone;
    },
    dispose: () => {
      for (const g of ownedGeos) g.dispose();
      for (const m of ownedMats) m.dispose();
      for (const t of ownedTextures) t.dispose();
    },
  };
}
