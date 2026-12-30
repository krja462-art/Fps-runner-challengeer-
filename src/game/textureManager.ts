import * as THREE from 'three';
import type { ProceduralTextures } from './textures';

export type TextureAssetCategory =
  | 'road'
  | 'architecture'
  | 'signage'
  | 'character'
  | 'environment'
  | 'fx'
  | 'custom';

export type DeviceMemoryTier = 'ultra-low' | 'low' | 'high';

export interface DeviceMemoryProfile {
  /** Reported `navigator.deviceMemory` in GiB, or null when unavailable. */
  deviceMemoryGb: number | null;
  /** Resolved memory budget tier for dynamic texture resolution scaling. */
  tier: DeviceMemoryTier;
  /** True when the device should downscale high-resolution textures to save VRAM. */
  isLowMemoryDevice: boolean;
  /** Maximum allowed texture width/height in pixels (512, 1024, or 2048). */
  maxTextureDimension: number;
  /** Recommended anisotropic filtering cap for this memory tier. */
  maxAnisotropyCap: number;
}

export interface TexturePreloadProgress {
  /** Normalized 0..1 overall completion (load + GPU upload). */
  progress: number;
  /** Number of registered assets loaded/prepared via THREE.LoadingManager. */
  loadedCount: number;
  /** Number of textures pre-uploaded to GPU memory via renderer.initTexture. */
  gpuUploadedCount: number;
  /** Total registered assets in the preload queue. */
  totalCount: number;
  /** Human-readable label of the current environment asset being cached/uploaded. */
  currentAssetLabel: string;
  /** Number of non-fatal texture load/upload errors encountered. */
  errorCount: number;
  /** Active device memory tier (`ultra-low` = 512px cap, `low` = 1024px cap, `high` = 2048px). */
  memoryTier: DeviceMemoryTier;
  /** Active maximum texture width/height cap in pixels. */
  maxTextureDimension: number;
  /** Count of oversized environment textures dynamically downscaled for low-memory protection. */
  downscaledCount: number;
  /** True once all assets are cached and GPU-uploaded. */
  ready: boolean;
}

export interface TextureDescriptor {
  key: string;
  label: string;
  category?: TextureAssetCategory;
  /** External or data URL to load via THREE.TextureLoader. */
  url?: string;
  /** Already constructed texture instance (e.g., procedural CanvasTexture). */
  texture?: THREE.Texture;
  /** Lazy factory that builds a procedural texture on demand during preload. */
  factory?: () => THREE.Texture;
  colorSpace?: THREE.ColorSpace;
  anisotropy?: number;
  wrapS?: THREE.Wrapping;
  wrapT?: THREE.Wrapping;
  repeat?: [number, number];
  generateMipmaps?: boolean;
  /** Skip automatic low-memory downscaling (e.g. tiny lookup maps or dynamic UI canvases). */
  preserveNativeResolution?: boolean;
}

export interface TextureManagerPreloadOptions {
  /** Number of textures to process/upload per async frame slice (default: 3). */
  batchSize?: number;
  /** Optional filter controlling which registered keys are pre-uploaded to GPU VRAM. */
  shouldUploadKey?: (key: string) => boolean;
  /** Optional progress listener for this preload invocation. */
  onProgress?: (snapshot: TexturePreloadProgress) => void;
  /** Optional custom frame yielder (useful for deterministic unit tests). */
  yieldFrame?: () => Promise<void>;
}

export interface DownscaleCanvasContextLike {
  imageSmoothingEnabled?: boolean;
  imageSmoothingQuality?: ImageSmoothingQuality;
  drawImage(
    image: unknown,
    dx: number,
    dy: number,
    dw: number,
    dh: number,
  ): void;
}

export interface DownscaleCanvasLike {
  width: number;
  height: number;
  getContext(contextId: '2d'): DownscaleCanvasContextLike | null;
}

export interface TextureManagerOptions {
  loadingManager?: THREE.LoadingManager;
  /** Optional override for `navigator.deviceMemory` (GiB) — useful for deterministic testing. */
  deviceMemoryGb?: number | null;
  /** Optional explicit max texture dimension override (512, 1024, or 2048). */
  maxTextureDimension?: number;
  /** Optional custom 2D canvas factory (defaults to `document.createElement('canvas')`). */
  createCanvas?: (width: number, height: number) => DownscaleCanvasLike | null;
}

export interface TextureGpuUploader {
  initTexture(texture: THREE.Texture): void;
}

export type TextureProgressListener = (snapshot: TexturePreloadProgress) => void;

export const ULTRA_LOW_MEMORY_GB_THRESHOLD = 2;
export const LOW_MEMORY_GB_THRESHOLD = 4;
export const ULTRA_LOW_MAX_TEXTURE_DIM = 512;
export const LOW_MEMORY_MAX_TEXTURE_DIM = 1024;
export const HIGH_MEMORY_MAX_TEXTURE_DIM = 2048;

const PROCEDURAL_TEXTURE_LABELS: Record<string, { label: string; category: TextureAssetCategory }> = {
  roadAlbedo: { label: 'HD Asphalt Road Albedo', category: 'road' },
  roadRoughness: { label: 'Asphalt Specular Roughness', category: 'road' },
  roadBump: { label: 'Asphalt Surface Micro-Relief', category: 'road' },
  sidewalkAlbedo: { label: 'Granite Sidewalk Paving', category: 'road' },
  sidewalkBump: { label: 'Sidewalk Grout Normal Relief', category: 'road' },
  busSide: { label: 'Transit Bus Livery', category: 'environment' },
  hazardStripe: { label: 'Hazard Barrier Chevrons', category: 'road' },
  buildingGlass: { label: 'Skyscraper Curtain-Wall Glass', category: 'architecture' },
  buildingGlassBump: { label: 'Glass Mullion Relief', category: 'architecture' },
  buildingGlassRoughness: { label: 'Glass Facade Reflectance', category: 'architecture' },
  buildingConcrete: { label: 'Architectural Concrete Panels', category: 'architecture' },
  buildingConcreteBump: { label: 'Concrete Seam Relief', category: 'architecture' },
  buildingConcreteRoughness: { label: 'Concrete Weathering Map', category: 'architecture' },
  sectorBillboard: { label: 'Sector Highway Gantry Sign', category: 'signage' },
  apexArenaBillboard: { label: 'Apex Arena Hero Billboard', category: 'signage' },
  skinAlbedo: { label: 'Runner Hand & Arm Detail', category: 'character' },
  skinBump: { label: 'Runner Micro-Relief Map', category: 'character' },
  skinRoughness: { label: 'Runner Specular Map', category: 'character' },
  nailAlbedo: { label: 'Runner Hand Finish', category: 'character' },
  sleeveAlbedo: { label: 'Tactical Sleeve Fabric', category: 'character' },
  watchFace: { label: 'HUD Chrono Watch Display', category: 'character' },
  barkAlbedo: { label: 'Urban Tree Bark', category: 'environment' },
  barkBump: { label: 'Tree Bark Relief', category: 'environment' },
  foliageAlbedo: { label: 'Tree Canopy Foliage', category: 'environment' },
  foliageBump: { label: 'Foliage Leaf Relief', category: 'environment' },
  robotArmorAlbedo: { label: 'Tactical Exosuit Armor', category: 'character' },
  robotArmorBump: { label: 'Exosuit Plate Relief', category: 'character' },
  moonAlbedo: { label: 'Lunar Surface Map', category: 'environment' },
  contactShadow: { label: 'Dynamic Contact Shadow', category: 'fx' },
  lightPool: { label: 'Streetlight Pool Falloff', category: 'fx' },
  lightBeam: { label: 'Volumetric Lamp Cone', category: 'fx' },
  runicGlyph: { label: 'Energy Shield Runes', category: 'fx' },
  cafeUmbrella: { label: 'Street Cafe Canopy', category: 'environment' },
  classicAwning: { label: 'Storefront Awning Fabric', category: 'architecture' },
  celestialGlow: { label: 'Celestial Sun & Moon Halo', category: 'environment' },
  starSprite: { label: 'Night Sky Star Sprites', category: 'environment' },
  holoKioskMap: { label: 'Street Holo-Kiosk Display', category: 'signage' },
  digitalBinMap: { label: 'Smart Street Bin Display', category: 'environment' },
  lcdLoading: { label: 'Broadcast LCD Channel 1', category: 'signage' },
  lcdIntro: { label: 'Broadcast LCD Channel 2', category: 'signage' },
  lcdLeaderboard: { label: 'Live Leaderboard LCD Feed', category: 'signage' },
  holoStreetSign: { label: 'Holographic Street Sign', category: 'signage' },
  monorailDigitalSide: { label: 'Elevated Monorail Trim', category: 'environment' },
  carbonWeave: { label: 'Carbon-Fiber Chassis Weave', category: 'character' },
  licensePlate: { label: 'Traffic Vehicle Plates', category: 'environment' },
};

const DYNAMIC_LCD_KEYS = new Set<string>([
  'lcdLoading',
  'lcdIntro',
  'lcdLeaderboard',
  'apexArenaBillboard',
  'sectorBillboard',
]);

/**
 * Detects the host device's RAM tier using `navigator.deviceMemory` (with a safe
 * mobile CPU-core fallback when the API is unavailable) and resolves the optimal
 * maximum texture dimension (`512`, `1024`, or `2048`) to prevent GPU memory
 * pressure, stuttering, and OOM crashes on lower-end mobile devices.
 */
export function detectDeviceMemoryProfile(
  overrideDeviceMemoryGb?: number | null,
  explicitMaxDimension?: number,
): DeviceMemoryProfile {
  let reportedGb: number | null = null;
  if (typeof overrideDeviceMemoryGb === 'number' && Number.isFinite(overrideDeviceMemoryGb) && overrideDeviceMemoryGb > 0) {
    reportedGb = overrideDeviceMemoryGb;
  } else if (overrideDeviceMemoryGb === undefined && typeof navigator !== 'undefined') {
    const navMem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
    if (typeof navMem === 'number' && Number.isFinite(navMem) && navMem > 0) {
      reportedGb = navMem;
    }
  }

  let tier: DeviceMemoryTier = 'high';
  let maxTextureDimension = HIGH_MEMORY_MAX_TEXTURE_DIM;
  let maxAnisotropyCap = 8;

  if (reportedGb !== null) {
    if (reportedGb <= ULTRA_LOW_MEMORY_GB_THRESHOLD) {
      tier = 'ultra-low';
      maxTextureDimension = ULTRA_LOW_MAX_TEXTURE_DIM;
      maxAnisotropyCap = 2;
    } else if (reportedGb <= LOW_MEMORY_GB_THRESHOLD) {
      tier = 'low';
      maxTextureDimension = LOW_MEMORY_MAX_TEXTURE_DIM;
      maxAnisotropyCap = 4;
    }
  } else if (typeof navigator !== 'undefined') {
    const ua = navigator.userAgent || '';
    const isMobileUa = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
    const cores = typeof navigator.hardwareConcurrency === 'number' ? navigator.hardwareConcurrency : 8;
    if ((isMobileUa && cores <= 6) || (!isMobileUa && cores <= 2)) {
      tier = 'low';
      maxTextureDimension = LOW_MEMORY_MAX_TEXTURE_DIM;
      maxAnisotropyCap = 4;
    }
  }

  if (
    typeof explicitMaxDimension === 'number' &&
    Number.isFinite(explicitMaxDimension) &&
    explicitMaxDimension >= 128
  ) {
    maxTextureDimension = Math.round(explicitMaxDimension);
    if (maxTextureDimension <= ULTRA_LOW_MAX_TEXTURE_DIM) {
      tier = 'ultra-low';
      maxAnisotropyCap = Math.min(maxAnisotropyCap, 2);
    } else if (maxTextureDimension <= LOW_MEMORY_MAX_TEXTURE_DIM) {
      tier = 'low';
      maxAnisotropyCap = Math.min(maxAnisotropyCap, 4);
    } else {
      tier = 'high';
    }
  }

  return {
    deviceMemoryGb: reportedGb,
    tier,
    isLowMemoryDevice: tier !== 'high',
    maxTextureDimension,
    maxAnisotropyCap,
  };
}

/**
 * Computes proportional downscaled dimensions clamped to `maxDimension` on both
 * axes so aspect ratios (e.g., 1024x2048 asphalt road -> 512x1024 or 256x512,
 * 2048x2048 skyline facade -> 1024x1024 or 512x512) stay distortion-free.
 */
export function computeDownscaledDimensions(
  width: number,
  height: number,
  maxDimension: number,
): { width: number; height: number; scaled: boolean } {
  const safeW = Math.max(1, Math.round(width));
  const safeH = Math.max(1, Math.round(height));
  const cap = Math.max(64, Math.round(maxDimension));
  const longestEdge = Math.max(safeW, safeH);

  if (longestEdge <= cap) {
    return { width: safeW, height: safeH, scaled: false };
  }

  const ratio = cap / longestEdge;
  const targetW = Math.max(2, Math.round(safeW * ratio));
  const targetH = Math.max(2, Math.round(safeH * ratio));
  return {
    width: Math.min(cap, targetW),
    height: Math.min(cap, targetH),
    scaled: true,
  };
}

function defaultCreateCanvas(width: number, height: number): DownscaleCanvasLike | null {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return null;
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas as unknown as DownscaleCanvasLike;
}

function defaultYieldFrame(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => resolve());
    } else {
      setTimeout(resolve, 0);
    }
  });
}

function isTextureObject(value: unknown): value is THREE.Texture {
  return (
    Boolean(value) &&
    typeof value === 'object' &&
    'isTexture' in (value as Record<string, unknown>) &&
    Boolean((value as THREE.Texture).isTexture)
  );
}

function getDrawableImageDimensions(
  image: unknown,
): { width: number; height: number } | null {
  if (!image || typeof image !== 'object') return null;
  // Skip raw DataTexture typed-array buffers (not drawable onto a 2D canvas via drawImage)
  if ('data' in (image as Record<string, unknown>) && ArrayBuffer.isView((image as { data?: unknown }).data)) {
    return null;
  }
  const imgObj = image as {
    naturalWidth?: unknown;
    naturalHeight?: unknown;
    width?: unknown;
    height?: unknown;
  };
  const width =
    typeof imgObj.naturalWidth === 'number' && imgObj.naturalWidth > 0
      ? imgObj.naturalWidth
      : typeof imgObj.width === 'number' && imgObj.width > 0
        ? imgObj.width
        : 0;
  const height =
    typeof imgObj.naturalHeight === 'number' && imgObj.naturalHeight > 0
      ? imgObj.naturalHeight
      : typeof imgObj.height === 'number' && imgObj.height > 0
        ? imgObj.height
        : 0;
  if (width <= 0 || height <= 0) return null;
  return { width, height };
}

/**
 * Coordinates asynchronous pre-caching, low-memory dynamic resolution scaling
 * (`navigator.deviceMemory` -> 1024x1024 or 512x512 cap), and GPU VRAM pre-uploading
 * of all game environment textures via Three.js `LoadingManager` + `TextureLoader`.
 */
export class TextureManager {
  readonly loadingManager: THREE.LoadingManager;
  private readonly textureLoader: THREE.TextureLoader;
  private readonly memoryProfile: DeviceMemoryProfile;
  private readonly createCanvas: (width: number, height: number) => DownscaleCanvasLike | null;
  private readonly descriptors = new Map<string, TextureDescriptor>();
  private readonly cache = new Map<string, THREE.Texture>();
  private readonly gpuUploadedFor = new WeakMap<TextureGpuUploader, Set<string>>();
  private readonly downscaledKeys = new Set<string>();
  private readonly listeners = new Set<TextureProgressListener>();

  private preloadPromise: Promise<TexturePreloadProgress> | null = null;
  private activePreloadUploader: TextureGpuUploader | null = null;
  private loadedKeys = new Set<string>();
  private errorKeys = new Set<string>();
  private currentAssetLabel = 'Initializing texture pipeline';
  private gpuUploadedCount = 0;
  private ready = false;
  private disposed = false;

  constructor(existingManagerOrOptions?: THREE.LoadingManager | TextureManagerOptions) {
    THREE.Cache.enabled = true;

    const isLoadingManager =
      existingManagerOrOptions !== undefined &&
      existingManagerOrOptions instanceof THREE.LoadingManager;
    const options: TextureManagerOptions = isLoadingManager
      ? { loadingManager: existingManagerOrOptions }
      : (existingManagerOrOptions ?? {});

    this.loadingManager = options.loadingManager ?? new THREE.LoadingManager();
    this.textureLoader = new THREE.TextureLoader(this.loadingManager);
    this.memoryProfile = detectDeviceMemoryProfile(
      options.deviceMemoryGb,
      options.maxTextureDimension,
    );
    this.createCanvas = options.createCanvas ?? defaultCreateCanvas;

    const prevOnStart = this.loadingManager.onStart;
    const prevOnProgress = this.loadingManager.onProgress;
    const prevOnLoad = this.loadingManager.onLoad;
    const prevOnError = this.loadingManager.onError;

    this.loadingManager.onStart = (url, itemsLoaded, itemsTotal) => {
      prevOnStart?.(url, itemsLoaded, itemsTotal);
      this.currentAssetLabel = this.resolveLabelFromUrl(url);
      this.emitProgress();
    };

    this.loadingManager.onProgress = (url, itemsLoaded, itemsTotal) => {
      prevOnProgress?.(url, itemsLoaded, itemsTotal);
      this.currentAssetLabel = this.resolveLabelFromUrl(url);
      this.emitProgress();
    };

    this.loadingManager.onLoad = () => {
      prevOnLoad?.();
      this.emitProgress();
    };

    this.loadingManager.onError = (url) => {
      prevOnError?.(url);
      const key = this.resolveKeyFromUrl(url);
      this.errorKeys.add(key);
      this.emitProgress();
    };
  }

  /** Return detected device memory tier & maximum texture dimension policy. */
  getMemoryProfile(): DeviceMemoryProfile {
    return { ...this.memoryProfile };
  }

  /** Convenience getter for active max texture dimension (512, 1024, or 2048). */
  getMaxTextureDimension(): number {
    return this.memoryProfile.maxTextureDimension;
  }

  /** Count of registered textures dynamically downscaled to fit the device's memory budget. */
  getDownscaledCount(): number {
    return this.downscaledKeys.size;
  }

  /** Register a single texture (procedural instance, factory, or URL) for pre-caching. */
  register(descriptor: TextureDescriptor): this {
    if (this.disposed) return this;
    const existing = this.descriptors.get(descriptor.key);
    this.descriptors.set(descriptor.key, descriptor);
    if (descriptor.texture) {
      this.applyTextureOptions(descriptor.texture, descriptor);
      this.downscaleTextureIfNeeded(descriptor.key, descriptor.texture, descriptor);
      this.cache.set(descriptor.key, descriptor.texture);
    }
    if (!existing || existing.texture !== descriptor.texture || existing.url !== descriptor.url) {
      this.ready = false;
    }
    return this;
  }

  /**
   * Register all textures contained in a `ProceduralTextures` bundle (including
   * array pools like `neonSigns`) so they are tracked by `THREE.LoadingManager`,
   * downscaled cleanly on low-memory devices, and pre-uploaded to GPU memory.
   */
  registerProceduralBundle(bundle: ProceduralTextures): this {
    if (this.disposed) return this;

    for (const [propName, value] of Object.entries(bundle)) {
      if (isTextureObject(value)) {
        const meta = PROCEDURAL_TEXTURE_LABELS[propName] ?? {
          label: `Environment Map (${propName})`,
          category: 'environment' as TextureAssetCategory,
        };
        this.register({
          key: propName,
          label: meta.label,
          category: meta.category,
          texture: value,
          preserveNativeResolution: DYNAMIC_LCD_KEYS.has(propName),
        });
      } else if (Array.isArray(value)) {
        value.forEach((entry, index) => {
          if (isTextureObject(entry)) {
            const labelBase =
              propName === 'neonSigns'
                ? 'District Neon Signage'
                : 'Environment Array';
            this.register({
              key: `${propName}_${index}`,
              label: `${labelBase} #${index + 1}`,
              category: propName === 'neonSigns' ? 'signage' : 'environment',
              texture: entry,
            });
          }
        });
      }
    }

    return this;
  }

  /** Subscribe to async loading & GPU upload progress updates. Returns an unsubscribe fn. */
  onProgress(listener: TextureProgressListener): () => void {
    this.listeners.add(listener);
    listener(this.getStats());
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Retrieve a cached texture by registration key. */
  getTexture(key: string): THREE.Texture | undefined {
    return this.cache.get(key);
  }

  /** Check whether a key is currently cached. */
  hasTexture(key: string): boolean {
    return this.cache.has(key);
  }

  /** True once all registered textures are loaded and uploaded for the last renderer. */
  isReady(): boolean {
    return this.ready && !this.disposed;
  }

  /** Return an immutable snapshot of current caching, downscaling & GPU upload progress. */
  getStats(): TexturePreloadProgress {
    const totalCount = this.descriptors.size;
    if (totalCount === 0) {
      return {
        progress: 1,
        loadedCount: 0,
        gpuUploadedCount: 0,
        totalCount: 0,
        currentAssetLabel: 'Environment textures ready',
        errorCount: this.errorKeys.size,
        memoryTier: this.memoryProfile.tier,
        maxTextureDimension: this.memoryProfile.maxTextureDimension,
        downscaledCount: this.downscaledKeys.size,
        ready: true,
      };
    }

    const loadedRatio = Math.min(1, this.loadedKeys.size / totalCount);
    const gpuRatio = Math.min(1, this.gpuUploadedCount / totalCount);
    // Weight 50% asset load/preparation + 50% GPU VRAM mipmap upload
    const rawProgress = this.ready ? 1 : loadedRatio * 0.5 + gpuRatio * 0.5;

    return {
      progress: Math.max(0, Math.min(1, rawProgress)),
      loadedCount: this.loadedKeys.size,
      gpuUploadedCount: this.gpuUploadedCount,
      totalCount,
      currentAssetLabel: this.ready ? 'Environment textures cached in GPU' : this.currentAssetLabel,
      errorCount: this.errorKeys.size,
      memoryTier: this.memoryProfile.tier,
      maxTextureDimension: this.memoryProfile.maxTextureDimension,
      downscaledCount: this.downscaledKeys.size,
      ready: this.ready,
    };
  }

  /**
   * Asynchronously pre-caches all registered textures through `THREE.LoadingManager`,
   * downscales any oversized textures on low-memory devices before GPU upload,
   * and pre-uploads every texture + mipmap to GPU memory in small frame-yielding
   * batches via `renderer.initTexture(tex)`.
   */
  preloadAll(
    renderer?: TextureGpuUploader | null,
    options: TextureManagerPreloadOptions = {},
  ): Promise<TexturePreloadProgress> {
    if (this.disposed) {
      return Promise.resolve(this.getStats());
    }

    const unsubscribe = options.onProgress ? this.onProgress(options.onProgress) : null;

    const alreadyUploadedForRenderer =
      this.ready && (!renderer || this.isRendererFullyUploaded(renderer));
    if (alreadyUploadedForRenderer) {
      const snap = this.getStats();
      unsubscribe?.();
      return Promise.resolve(snap);
    }

    if (this.preloadPromise && this.activePreloadUploader === (renderer ?? null)) {
      return this.preloadPromise.finally(() => {
        unsubscribe?.();
      });
    }

    this.activePreloadUploader = renderer ?? null;
    const batchSize = Math.max(1, options.batchSize ?? (this.memoryProfile.isLowMemoryDevice ? 2 : 3));
    const yieldFrame = options.yieldFrame ?? defaultYieldFrame;

    const run = async (): Promise<TexturePreloadProgress> => {
      const entries = Array.from(this.descriptors.values());
      if (entries.length === 0) {
        this.ready = true;
        this.emitProgress();
        return this.getStats();
      }

      this.ready = false;
      const uploadedSet = renderer ? this.getOrCreateUploadSet(renderer) : null;
      this.gpuUploadedCount = uploadedSet ? uploadedSet.size : this.loadedKeys.size;
      this.emitProgress();

      const shouldUploadKey = options.shouldUploadKey;
      let skippedUploadCount = 0;

      // Phase 1: Prepare / asynchronously load & memory-optimize textures through THREE.LoadingManager
      for (let i = 0; i < entries.length; i += batchSize) {
        if (this.disposed) break;
        const slice = entries.slice(i, i + batchSize);
        await Promise.all(slice.map((desc) => this.loadSingleDescriptor(desc)));
        this.emitProgress();
        if (i + batchSize < entries.length) {
          await yieldFrame();
        }
      }

      // Phase 2: Pre-upload every active texture + mipmap to GPU memory in micro-batches
      // so zero late gl.texImage2D / gl.generateMipmap stalls happen mid-gameplay.
      for (let i = 0; i < entries.length; i += batchSize) {
        if (this.disposed) break;
        const slice = entries.slice(i, i + batchSize);

        for (const desc of slice) {
          const tex = this.cache.get(desc.key);
          const allowUpload = !shouldUploadKey || shouldUploadKey(desc.key);

          if (!allowUpload) {
            skippedUploadCount += 1;
            this.gpuUploadedCount = uploadedSet
              ? Math.min(entries.length, uploadedSet.size + skippedUploadCount)
              : Math.min(entries.length, this.gpuUploadedCount + 1);
            continue;
          }

          this.currentAssetLabel = `Uploading ${desc.label}`;

          if (tex) {
            this.downscaleTextureIfNeeded(desc.key, tex, desc);
          }

          if (tex && renderer && uploadedSet) {
            if (!uploadedSet.has(desc.key)) {
              try {
                renderer.initTexture(tex);
                uploadedSet.add(desc.key);
              } catch {
                this.errorKeys.add(desc.key);
              }
            }
            this.gpuUploadedCount = Math.min(entries.length, uploadedSet.size + skippedUploadCount);
          } else {
            this.gpuUploadedCount = Math.min(entries.length, this.gpuUploadedCount + 1);
          }
        }

        this.emitProgress();
        if (i + batchSize < entries.length) {
          await yieldFrame();
        }
      }

      if (!this.disposed) {
        this.ready = true;
        this.currentAssetLabel = 'Environment textures cached in GPU';
        this.emitProgress();
      }

      return this.getStats();
    };

    const promise = run().finally(() => {
      if (this.preloadPromise === promise) {
        this.preloadPromise = null;
        this.activePreloadUploader = null;
      }
      unsubscribe?.();
    });

    this.preloadPromise = promise;
    return promise;
  }

  /**
   * Dynamically downscales a high-resolution texture's backing image to fit within
   * the resolved low-memory maximum dimension (`512x512` or `1024x1024`) before
   * WebGL texture upload. Returns `true` when the texture was downscaled.
   */
  downscaleTextureIfNeeded(
    key: string,
    tex: THREE.Texture,
    desc?: TextureDescriptor,
  ): boolean {
    if (desc?.preserveNativeResolution) return false;
    if (!this.memoryProfile.isLowMemoryDevice) return false;

    // Cap anisotropy to save mobile GPU texture bandwidth on low-RAM devices
    if (tex.anisotropy > this.memoryProfile.maxAnisotropyCap) {
      tex.anisotropy = this.memoryProfile.maxAnisotropyCap;
    }

    const dims = getDrawableImageDimensions(tex.image);
    if (!dims) return false;

    const target = computeDownscaledDimensions(
      dims.width,
      dims.height,
      this.memoryProfile.maxTextureDimension,
    );
    if (!target.scaled) return false;

    const canvas = this.createCanvas(target.width, target.height);
    if (!canvas) return false;

    const ctx = canvas.getContext('2d');
    if (!ctx) return false;

    try {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(tex.image, 0, 0, target.width, target.height);
      tex.image = canvas;
      tex.needsUpdate = true;
      this.downscaledKeys.add(key);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Release references. Set `disposeTextures: true` only when TextureManager
   * owns the texture lifetimes (e.g., URL-loaded textures); leave false when
   * `disposeProceduralTextures()` owns procedural texture disposal.
   */
  dispose(disposeTextures = false): void {
    if (this.disposed) return;
    this.disposed = true;
    if (disposeTextures) {
      for (const tex of this.cache.values()) {
        tex.dispose();
      }
    }
    this.cache.clear();
    this.descriptors.clear();
    this.loadedKeys.clear();
    this.errorKeys.clear();
    this.downscaledKeys.clear();
    this.listeners.clear();
    this.preloadPromise = null;
    this.activePreloadUploader = null;
    this.gpuUploadedCount = 0;
    this.ready = false;
  }

  private async loadSingleDescriptor(desc: TextureDescriptor): Promise<THREE.Texture | null> {
    if (this.disposed) return null;
    const itemId = `rgm-tex://${desc.key}`;

    // Already loaded and tracked in this manager
    const cached = this.cache.get(desc.key);
    if (cached && this.loadedKeys.has(desc.key)) {
      return cached;
    }

    // URL-based texture loaded asynchronously via THREE.TextureLoader(loadingManager)
    if (desc.url && !cached) {
      this.currentAssetLabel = `Loading ${desc.label}`;
      return new Promise<THREE.Texture | null>((resolve) => {
        this.textureLoader.load(
          desc.url!,
          (loadedTex) => {
            if (this.disposed) {
              loadedTex.dispose();
              resolve(null);
              return;
            }
            this.applyTextureOptions(loadedTex, desc);
            this.downscaleTextureIfNeeded(desc.key, loadedTex, desc);
            this.cache.set(desc.key, loadedTex);
            this.loadedKeys.add(desc.key);
            resolve(loadedTex);
          },
          undefined,
          () => {
            this.errorKeys.add(desc.key);
            this.loadedKeys.add(desc.key);
            resolve(null);
          },
        );
      });
    }

    // Procedural texture (already instantiated or lazy factory) — track through THREE.LoadingManager
    this.loadingManager.itemStart(itemId);
    try {
      let tex = cached;
      if (!tex && desc.factory) {
        tex = desc.factory();
        this.applyTextureOptions(tex, desc);
        this.cache.set(desc.key, tex);
      }
      if (tex) {
        this.downscaleTextureIfNeeded(desc.key, tex, desc);
      }
      this.loadedKeys.add(desc.key);
      this.loadingManager.itemEnd(itemId);
      return tex ?? null;
    } catch {
      this.errorKeys.add(desc.key);
      this.loadedKeys.add(desc.key);
      this.loadingManager.itemError(itemId);
      this.loadingManager.itemEnd(itemId);
      return null;
    }
  }

  private applyTextureOptions(tex: THREE.Texture, desc: TextureDescriptor): void {
    if (desc.colorSpace !== undefined) tex.colorSpace = desc.colorSpace;
    if (desc.anisotropy !== undefined) {
      tex.anisotropy = Math.min(desc.anisotropy, this.memoryProfile.maxAnisotropyCap);
    }
    if (desc.wrapS !== undefined) tex.wrapS = desc.wrapS;
    if (desc.wrapT !== undefined) tex.wrapT = desc.wrapT;
    if (desc.repeat !== undefined) tex.repeat.set(desc.repeat[0], desc.repeat[1]);
    if (desc.generateMipmaps !== undefined) tex.generateMipmaps = desc.generateMipmaps;
  }

  private getOrCreateUploadSet(renderer: TextureGpuUploader): Set<string> {
    let set = this.gpuUploadedFor.get(renderer);
    if (!set) {
      set = new Set<string>();
      this.gpuUploadedFor.set(renderer, set);
    }
    return set;
  }

  private isRendererFullyUploaded(renderer: TextureGpuUploader): boolean {
    const uploaded = this.gpuUploadedFor.get(renderer);
    if (!uploaded) return false;
    for (const key of this.descriptors.keys()) {
      if (this.cache.has(key) && !uploaded.has(key)) return false;
    }
    return true;
  }

  private resolveKeyFromUrl(url: string): string {
    if (url.startsWith('rgm-tex://')) {
      return url.slice('rgm-tex://'.length);
    }
    for (const desc of this.descriptors.values()) {
      if (desc.url === url) return desc.key;
    }
    return url;
  }

  private resolveLabelFromUrl(url: string): string {
    const key = this.resolveKeyFromUrl(url);
    return this.descriptors.get(key)?.label ?? key;
  }

  private emitProgress(): void {
    if (this.listeners.size === 0) return;
    const snap = this.getStats();
    for (const listener of this.listeners) {
      listener(snap);
    }
  }
}
