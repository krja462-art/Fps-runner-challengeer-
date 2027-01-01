import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export interface BatchStaticOptions {
  /**
   * Optional predicate returning true for subtrees whose meshes must remain separate
   * (e.g., spinning rotor blades or wheel groups).
   */
  shouldSkipSubtree?: (obj: THREE.Object3D) => boolean;
  /**
   * Optional bucket discriminator string for a mesh (e.g., paint clone slot)
   * so meshes needing independent runtime material swaps stay in dedicated merged buckets.
   */
  getBucketTag?: (mesh: THREE.Mesh) => string | undefined;
  /** Copy matching `userData` fields onto the merged mesh produced for each bucket tag. */
  onMergedMesh?: (mesh: THREE.Mesh, sampleUserData: Record<string, unknown>) => void;
  /** Whether merged meshes cast/receive shadows (defaults to false for high FPS). */
  castShadow?: boolean;
  receiveShadow?: boolean;
}

export interface BatchStaticResult {
  mergedGroup: THREE.Group;
  sourceMeshCount: number;
  mergedMeshCount: number;
  mergedGeometries: THREE.BufferGeometry[];
}

function normalizeGeometryForMerge(
  source: THREE.BufferGeometry,
  worldMatrix: THREE.Matrix4,
): THREE.BufferGeometry | null {
  const posAttr = source.getAttribute('position');
  if (!posAttr || posAttr.count === 0) return null;

  const nonIndexed = source.index ? source.toNonIndexed() : source.clone();
  nonIndexed.applyMatrix4(worldMatrix);

  if (!nonIndexed.getAttribute('normal')) {
    nonIndexed.computeVertexNormals();
  }

  // Keep only consistent standard PBR attributes (position, normal, uv) so mergeGeometries never fails
  const uv = nonIndexed.getAttribute('uv');
  if (!uv) {
    const zeros = new Float32Array(nonIndexed.getAttribute('position').count * 2);
    nonIndexed.setAttribute('uv', new THREE.BufferAttribute(zeros, 2));
  }

  for (const attrName of Object.keys(nonIndexed.attributes)) {
    if (attrName !== 'position' && attrName !== 'normal' && attrName !== 'uv') {
      nonIndexed.deleteAttribute(attrName);
    }
  }

  return nonIndexed;
}

/**
 * Merges static non-animated meshes inside a GLB subtree by material (and optional bucket tag)
 * to drastically slash WebGL draw calls while preserving exact world-space geometry, UVs, and PBR materials.
 */
export function batchStaticMeshesByMaterial(
  root: THREE.Object3D,
  options: BatchStaticOptions = {},
): BatchStaticResult {
  root.updateMatrixWorld(true);
  const rootInverse = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const relMatrix = new THREE.Matrix4();

  const matIdMap = new Map<THREE.Material, number>();
  const buckets = new Map<
    string,
    {
      material: THREE.Material;
      geometries: THREE.BufferGeometry[];
      sampleUserData: Record<string, unknown>;
    }
  >();

  let sourceMeshCount = 0;

  const instMat = new THREE.Matrix4();
  const bakedMat = new THREE.Matrix4();

  const flipWindingIfMirrored = (geo: THREE.BufferGeometry, mat: THREE.Matrix4) => {
    if (mat.determinant() >= 0) return;
    const pos = geo.getAttribute('position');
    const norm = geo.getAttribute('normal');
    const uv = geo.getAttribute('uv');
    const swap = (
      attr: THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined,
      a: number,
      b: number,
    ) => {
      if (!attr) return;
      for (let c = 0; c < attr.itemSize; c++) {
        const tmp = attr.array[a * attr.itemSize + c];
        attr.array[a * attr.itemSize + c] = attr.array[b * attr.itemSize + c];
        attr.array[b * attr.itemSize + c] = tmp;
      }
    };
    for (let i = 0; i + 2 < pos.count; i += 3) {
      swap(pos, i + 1, i + 2);
      swap(norm, i + 1, i + 2);
      swap(uv, i + 1, i + 2);
    }
  };

  const pushGeometry = (mesh: THREE.Mesh, matrix: THREE.Matrix4) => {
    const normalized = normalizeGeometryForMerge(mesh.geometry, matrix);
    if (!normalized) return;
    flipWindingIfMirrored(normalized, matrix);

    const mat = mesh.material as THREE.Material;
    let matId = matIdMap.get(mat);
    if (matId === undefined) {
      matId = matIdMap.size;
      matIdMap.set(mat, matId);
    }
    const tag = options.getBucketTag?.(mesh) ?? '';
    const key = `${matId}|${tag}`;
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = {
        material: mat,
        geometries: [],
        sampleUserData: { ...mesh.userData },
      };
      buckets.set(key, bucket);
    }
    bucket.geometries.push(normalized);
  };

  const visit = (obj: THREE.Object3D) => {
    if (options.shouldSkipSubtree?.(obj)) return;

    if (
      obj instanceof THREE.Mesh &&
      !(obj instanceof THREE.SkinnedMesh) &&
      obj.geometry &&
      !Array.isArray(obj.material) &&
      obj.material
    ) {
      sourceMeshCount += 1;
      if (obj instanceof THREE.InstancedMesh && obj.count > 0) {
        for (let i = 0; i < obj.count; i++) {
          obj.getMatrixAt(i, instMat);
          bakedMat.multiplyMatrices(obj.matrixWorld, instMat);
          relMatrix.multiplyMatrices(rootInverse, bakedMat);
          pushGeometry(obj, relMatrix);
        }
      } else {
        relMatrix.multiplyMatrices(rootInverse, obj.matrixWorld);
        pushGeometry(obj, relMatrix);
      }
    }

    const children = obj.children;
    for (let i = 0; i < children.length; i++) {
      visit(children[i]);
    }
  };

  visit(root);

  const mergedGroup = new THREE.Group();
  mergedGroup.name = 'BatchedStaticMeshes';
  const mergedGeometries: THREE.BufferGeometry[] = [];
  let mergedMeshCount = 0;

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
    mergedGeometries.push(merged);

    const mesh = new THREE.Mesh(merged, bucket.material);
    mesh.castShadow = Boolean(options.castShadow);
    mesh.receiveShadow = Boolean(options.receiveShadow);
    mesh.frustumCulled = true;
    options.onMergedMesh?.(mesh, bucket.sampleUserData);
    mergedGroup.add(mesh);
    mergedMeshCount += 1;
  }

  return {
    mergedGroup,
    sourceMeshCount,
    mergedMeshCount,
    mergedGeometries,
  };
}
