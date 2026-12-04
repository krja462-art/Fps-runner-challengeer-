import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';

export type ManagedAssetKey = 'train' | 'coin' | 'player';

export interface ManagedAssetSpec {
  key: ManagedAssetKey;
  url?: string;
  targetHeight?: number;
  maxAnisotropy?: number;
}

export interface AssetManagerStats {
  loadedGltfKeys: ManagedAssetKey[];
  registeredUrls: Partial<Record<ManagedAssetKey, string>>;
  fallbackKeys: ManagedAssetKey[];
  cloneCount: number;
}

type FallbackBuilder = () => THREE.Object3D;

interface CachedGltfEntry {
  template: THREE.Group;
  url: string;
}

/**
 * Normalizes a loaded GLTF scene to a predictable upright bounding height
 * and upgrades textures to sharp mipmapped filtering for HD rendering.
 */
export function normalizeGltfTemplate(
  root: THREE.Object3D,
  targetHeight?: number,
  maxAnisotropy = 4,
): THREE.Group {
  const wrapper = new THREE.Group();
  wrapper.name = 'gltf_normalized_asset';
  wrapper.add(root);

  root.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of materials) {
      if (!mat) continue;
      const stdMat = mat as THREE.MeshStandardMaterial;
      if (stdMat.map) {
        stdMat.map.colorSpace = THREE.SRGBColorSpace;
        stdMat.map.minFilter = THREE.LinearMipmapLinearFilter;
        stdMat.map.magFilter = THREE.LinearFilter;
        stdMat.map.anisotropy = Math.max(1, maxAnisotropy);
        stdMat.map.needsUpdate = true;
      }
      if (stdMat.emissiveMap) {
        stdMat.emissiveMap.colorSpace = THREE.SRGBColorSpace;
        stdMat.emissiveMap.minFilter = THREE.LinearMipmapLinearFilter;
        stdMat.emissiveMap.needsUpdate = true;
      }
    }
  });

  if (typeof targetHeight === 'number' && Number.isFinite(targetHeight) && targetHeight > 0) {
    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3();
    box.getSize(size);
    if (size.y > 0.0001) {
      const scale = targetHeight / size.y;
      root.scale.multiplyScalar(scale);
      const scaledBox = new THREE.Box3().setFromObject(root);
      const center = new THREE.Vector3();
      scaledBox.getCenter(center);
      root.position.x -= center.x;
      root.position.z -= center.z;
      root.position.y -= scaledBox.min.y;
    }
  }

  return wrapper;
}

/**
 * Robust GLTFLoader-backed 3D Asset Manager for trains, coins, and player models.
 * - Deduplicates concurrent GLTF loads and caches templates so meshes are parsed once.
 * - Shares geometries & materials across clones to keep Android GPU memory & draw overhead low.
 * - Automatically falls back to crisp procedural Three.js builders when offline or when no
 *   external .glb/.gltf URL is configured, ensuring zero stalls or missing meshes.
 */
export class RunnerAssetManager {
  private readonly loader: Pick<GLTFLoader, 'loadAsync'>;
  private readonly specs = new Map<ManagedAssetKey, ManagedAssetSpec>();
  private readonly gltfCache = new Map<ManagedAssetKey, CachedGltfEntry>();
  private readonly inflight = new Map<ManagedAssetKey, Promise<THREE.Group | null>>();
  private readonly fallbackBuilders = new Map<ManagedAssetKey, FallbackBuilder>();
  private cloneCounter = 0;
  private maxAnisotropy: number;

  constructor(options?: {
    loader?: Pick<GLTFLoader, 'loadAsync'>;
    maxAnisotropy?: number;
  }) {
    this.loader = options?.loader ?? new GLTFLoader();
    this.maxAnisotropy = Math.max(1, Math.min(8, options?.maxAnisotropy ?? 4));
  }

  public setMaxAnisotropy(anisotropy: number): void {
    this.maxAnisotropy = Math.max(1, Math.min(8, Math.floor(anisotropy)));
  }

  public registerAsset(spec: ManagedAssetSpec): void {
    this.specs.set(spec.key, { ...spec });
  }

  public registerFallback(key: ManagedAssetKey, builder: FallbackBuilder): void {
    this.fallbackBuilders.set(key, builder);
  }

  public hasLoadedGltf(key: ManagedAssetKey): boolean {
    return this.gltfCache.has(key);
  }

  public async loadAsset(key: ManagedAssetKey): Promise<THREE.Group | null> {
    const cached = this.gltfCache.get(key);
    if (cached) return cached.template;

    const existingPromise = this.inflight.get(key);
    if (existingPromise) return existingPromise;

    const spec = this.specs.get(key);
    if (!spec?.url) {
      return null;
    }

    const loadPromise = this.loader
      .loadAsync(spec.url)
      .then((gltf: GLTF) => {
        const normalized = normalizeGltfTemplate(
          gltf.scene,
          spec.targetHeight,
          spec.maxAnisotropy ?? this.maxAnisotropy,
        );
        this.gltfCache.set(key, { template: normalized, url: spec.url! });
        return normalized;
      })
      .catch(() => {
        // Gracefully degrade to high-detail procedural model if remote/local GLB is unavailable
        return null;
      })
      .finally(() => {
        this.inflight.delete(key);
      });

    this.inflight.set(key, loadPromise);
    return loadPromise;
  }

  public async preloadRegisteredAssets(
    keys: readonly ManagedAssetKey[] = ['train', 'coin', 'player'],
  ): Promise<Partial<Record<ManagedAssetKey, boolean>>> {
    const results: Partial<Record<ManagedAssetKey, boolean>> = {};
    await Promise.all(
      keys.map(async (key) => {
        const loaded = await this.loadAsset(key);
        results[key] = loaded !== null;
      }),
    );
    return results;
  }

  /**
   * Returns a ready-to-mount 3D instance (cloned from cached GLTF with shared geometries/materials,
   * or created via the registered procedural fallback builder).
   */
  public instantiate(key: ManagedAssetKey): THREE.Object3D | null {
    const cached = this.gltfCache.get(key);
    if (cached) {
      this.cloneCounter += 1;
      return cached.template.clone(true);
    }
    const fallback = this.fallbackBuilders.get(key);
    if (fallback) {
      this.cloneCounter += 1;
      return fallback();
    }
    return null;
  }

  public getStats(): AssetManagerStats {
    const registeredUrls: Partial<Record<ManagedAssetKey, string>> = {};
    for (const [key, spec] of this.specs.entries()) {
      if (spec.url) registeredUrls[key] = spec.url;
    }
    return {
      loadedGltfKeys: Array.from(this.gltfCache.keys()),
      registeredUrls,
      fallbackKeys: Array.from(this.fallbackBuilders.keys()),
      cloneCount: this.cloneCounter,
    };
  }

  public dispose(): void {
    const disposedGeos = new Set<THREE.BufferGeometry>();
    const disposedMats = new Set<THREE.Material>();
    const disposedTex = new Set<THREE.Texture>();

    for (const entry of this.gltfCache.values()) {
      entry.template.traverse((node) => {
        const mesh = node as THREE.Mesh;
        if (!mesh.isMesh) return;
        if (mesh.geometry && !disposedGeos.has(mesh.geometry)) {
          disposedGeos.add(mesh.geometry);
          mesh.geometry.dispose();
        }
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const mat of mats) {
          if (!mat || disposedMats.has(mat)) continue;
          disposedMats.add(mat);
          const std = mat as THREE.MeshStandardMaterial;
          for (const tex of [std.map, std.emissiveMap, std.normalMap, std.roughnessMap, std.metalnessMap]) {
            if (tex && !disposedTex.has(tex)) {
              disposedTex.add(tex);
              tex.dispose();
            }
          }
          mat.dispose();
        }
      });
    }

    this.gltfCache.clear();
    this.inflight.clear();
  }
}
