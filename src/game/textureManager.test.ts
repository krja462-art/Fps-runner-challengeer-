import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  computeDownscaledDimensions,
  detectDeviceMemoryProfile,
  TextureManager,
  type DownscaleCanvasLike,
  type TextureGpuUploader,
  type TexturePreloadProgress,
} from './textureManager';

function makeMockTexture(name: string): THREE.DataTexture {
  const data = new Uint8Array([255, 255, 255, 255]);
  const tex = new THREE.DataTexture(data, 1, 1);
  tex.name = name;
  return tex;
}

function makeHighResCanvasTexture(name: string, width: number, height: number): THREE.Texture {
  const fakeImage = { width, height, tag: name };
  const tex = new THREE.Texture(fakeImage as unknown as HTMLImageElement);
  tex.name = name;
  tex.anisotropy = 8;
  return tex;
}

function createMockCanvasFactory(drawCalls: Array<{ dw: number; dh: number }>) {
  return (width: number, height: number): DownscaleCanvasLike => ({
    width,
    height,
    getContext(contextId: '2d') {
      if (contextId !== '2d') return null;
      return {
        imageSmoothingEnabled: false,
        imageSmoothingQuality: 'low',
        drawImage(_image: unknown, _dx: number, _dy: number, dw: number, dh: number) {
          drawCalls.push({ dw, dh });
        },
      };
    },
  });
}

test('TextureManager uses THREE.LoadingManager to pre-cache and GPU-upload textures asynchronously', async () => {
  const managerEvents: string[] = [];
  const loadingManager = new THREE.LoadingManager(
    () => managerEvents.push('load'),
    (_url, loaded, total) => managerEvents.push(`progress:${loaded}/${total}`),
    (url) => managerEvents.push(`error:${url}`),
  );
  loadingManager.onStart = (_url, loaded, total) => managerEvents.push(`start:${loaded}/${total}`);

  const tm = new TextureManager(loadingManager);
  const roadTex = makeMockTexture('road');
  const glassTex = makeMockTexture('glass');
  const concreteTex = makeMockTexture('concrete');
  const billboardTex = makeMockTexture('billboard');

  tm.register({ key: 'roadAlbedo', label: 'HD Asphalt Road', texture: roadTex })
    .register({ key: 'buildingGlass', label: 'Skyscraper Glass', texture: glassTex })
    .register({
      key: 'buildingConcrete',
      label: 'Concrete Panels',
      factory: () => concreteTex,
      colorSpace: THREE.SRGBColorSpace,
      anisotropy: 4,
    })
    .register({ key: 'billboard', label: 'Hero Billboard', texture: billboardTex });

  const uploaded: THREE.Texture[] = [];
  const mockRenderer: TextureGpuUploader = {
    initTexture(texture: THREE.Texture) {
      uploaded.push(texture);
    },
  };

  const progressSnapshots: TexturePreloadProgress[] = [];
  let yieldCount = 0;

  const finalStats = await tm.preloadAll(mockRenderer, {
    batchSize: 2,
    onProgress: (snap) => progressSnapshots.push(snap),
    yieldFrame: async () => {
      yieldCount += 1;
    },
  });

  assert.equal(finalStats.ready, true);
  assert.equal(finalStats.progress, 1);
  assert.equal(finalStats.totalCount, 4);
  assert.equal(finalStats.loadedCount, 4);
  assert.equal(finalStats.gpuUploadedCount, 4);
  assert.equal(finalStats.errorCount, 0);

  // Verified THREE.LoadingManager lifecycle fired
  assert.ok(managerEvents.some((e) => e.startsWith('start:')));
  assert.ok(managerEvents.some((e) => e.startsWith('progress:')));
  assert.ok(managerEvents.includes('load'));

  // Verified all 4 textures were uploaded to GPU via initTexture across yielded batches
  assert.equal(uploaded.length, 4);
  assert.ok(yieldCount >= 2, `expected frame yields between batches, got ${yieldCount}`);
  assert.equal(tm.getTexture('buildingConcrete'), concreteTex);
  assert.equal(concreteTex.colorSpace, THREE.SRGBColorSpace);
  assert.equal(concreteTex.anisotropy, 4);

  // Monotonically non-decreasing progress ending at 1
  for (let i = 1; i < progressSnapshots.length; i++) {
    assert.ok(progressSnapshots[i].progress >= progressSnapshots[i - 1].progress);
  }
  assert.equal(progressSnapshots[progressSnapshots.length - 1].progress, 1);

  // Second call is an instant cache hit with zero duplicate GPU uploads
  const secondStats = await tm.preloadAll(mockRenderer, { batchSize: 2 });
  assert.equal(secondStats.ready, true);
  assert.equal(uploaded.length, 4);

  tm.dispose(true);
  assert.equal(tm.isReady(), false);
  assert.equal(tm.hasTexture('roadAlbedo'), false);
});

test('TextureManager handles procedural bundle arrays and non-fatal factory errors cleanly', async () => {
  const tm = new TextureManager();
  const fakeBundle = {
    roadAlbedo: makeMockTexture('roadAlbedo'),
    neonSigns: [makeMockTexture('sign0'), makeMockTexture('sign1')],
    lcdLoading: makeMockTexture('lcdLoading'),
  } as unknown as Parameters<TextureManager['registerProceduralBundle']>[0];

  tm.registerProceduralBundle(fakeBundle);
  tm.register({
    key: 'brokenOptionalMap',
    label: 'Broken Map',
    factory: () => {
      throw new Error('simulated procedural generation error');
    },
  });

  const uploaded: THREE.Texture[] = [];
  const stats = await tm.preloadAll(
    { initTexture: (t) => uploaded.push(t) },
    { batchSize: 2, yieldFrame: async () => {} },
  );

  assert.equal(stats.ready, true);
  assert.equal(stats.totalCount, 5);
  assert.equal(stats.errorCount, 1);
  assert.equal(uploaded.length, 4);
  assert.equal(tm.hasTexture('neonSigns_0'), true);
  assert.equal(tm.hasTexture('neonSigns_1'), true);
  assert.equal(tm.hasTexture('lcdLoading'), true);

  tm.dispose(true);
});

test('detectDeviceMemoryProfile resolves 512px (<=2GB), 1024px (<=4GB), and 2048px (>4GB) tiers', () => {
  const ultraLow = detectDeviceMemoryProfile(2);
  assert.equal(ultraLow.tier, 'ultra-low');
  assert.equal(ultraLow.isLowMemoryDevice, true);
  assert.equal(ultraLow.maxTextureDimension, 512);
  assert.equal(ultraLow.maxAnisotropyCap, 2);

  const low = detectDeviceMemoryProfile(4);
  assert.equal(low.tier, 'low');
  assert.equal(low.isLowMemoryDevice, true);
  assert.equal(low.maxTextureDimension, 1024);
  assert.equal(low.maxAnisotropyCap, 4);

  const high = detectDeviceMemoryProfile(8);
  assert.equal(high.tier, 'high');
  assert.equal(high.isLowMemoryDevice, false);
  assert.equal(high.maxTextureDimension, 2048);

  // Proportional downscale math preserves aspect ratios cleanly
  assert.deepEqual(computeDownscaledDimensions(2048, 2048, 1024), {
    width: 1024,
    height: 1024,
    scaled: true,
  });
  assert.deepEqual(computeDownscaledDimensions(1024, 2048, 1024), {
    width: 512,
    height: 1024,
    scaled: true,
  });
  assert.deepEqual(computeDownscaledDimensions(1024, 2048, 512), {
    width: 256,
    height: 512,
    scaled: true,
  });
  assert.deepEqual(computeDownscaledDimensions(512, 512, 512), {
    width: 512,
    height: 512,
    scaled: false,
  });
});

test('TextureManager dynamically downscales high-res environment textures on low-memory devices before GPU upload', async () => {
  // 1) 4 GB device -> downscales 2048x2048 and 1024x2048 down to max 1024px
  const drawCalls4Gb: Array<{ dw: number; dh: number }> = [];
  const tm4Gb = new TextureManager({
    deviceMemoryGb: 4,
    createCanvas: createMockCanvasFactory(drawCalls4Gb),
  });

  const road2k = makeHighResCanvasTexture('roadAlbedo', 1024, 2048);
  const skyline2k = makeHighResCanvasTexture('buildingGlass', 2048, 2048);
  const alreadySmall = makeHighResCanvasTexture('carbonWeave', 256, 256);

  tm4Gb
    .register({ key: 'roadAlbedo', label: 'Road Albedo', texture: road2k })
    .register({ key: 'buildingGlass', label: 'Building Glass', factory: () => skyline2k })
    .register({ key: 'carbonWeave', label: 'Carbon Weave', texture: alreadySmall });

  const uploadedDims4Gb: Array<{ w: number; h: number }> = [];
  const stats4Gb = await tm4Gb.preloadAll(
    {
      initTexture(t) {
        const img = t.image as { width: number; height: number };
        uploadedDims4Gb.push({ w: img.width, h: img.height });
      },
    },
    { batchSize: 2, yieldFrame: async () => {} },
  );

  assert.equal(stats4Gb.memoryTier, 'low');
  assert.equal(stats4Gb.maxTextureDimension, 1024);
  assert.equal(stats4Gb.downscaledCount, 2);
  assert.deepEqual(uploadedDims4Gb, [
    { w: 512, h: 1024 },
    { w: 1024, h: 1024 },
    { w: 256, h: 256 },
  ]);
  assert.ok(road2k.anisotropy <= 4);
  assert.equal(drawCalls4Gb.length, 2);

  // 2) 2 GB ultra-low device -> downscales to max 512x512
  const drawCalls2Gb: Array<{ dw: number; dh: number }> = [];
  const tm2Gb = new TextureManager({
    deviceMemoryGb: 2,
    createCanvas: createMockCanvasFactory(drawCalls2Gb),
  });
  const facade1k = makeHighResCanvasTexture('buildingConcrete', 1024, 1024);
  tm2Gb.register({ key: 'buildingConcrete', label: 'Building Concrete', texture: facade1k });
  const stats2Gb = await tm2Gb.preloadAll(
    { initTexture() {} },
    { batchSize: 2, yieldFrame: async () => {} },
  );
  assert.equal(stats2Gb.memoryTier, 'ultra-low');
  assert.equal(stats2Gb.maxTextureDimension, 512);
  assert.equal(stats2Gb.downscaledCount, 1);
  assert.equal((facade1k.image as { width: number }).width, 512);
  assert.equal((facade1k.image as { height: number }).height, 512);
  assert.ok(facade1k.anisotropy <= 2);

  // 3) 8 GB high-memory device -> keeps native high resolution with zero downscaling
  const drawCalls8Gb: Array<{ dw: number; dh: number }> = [];
  const tm8Gb = new TextureManager({
    deviceMemoryGb: 8,
    createCanvas: createMockCanvasFactory(drawCalls8Gb),
  });
  const native2k = makeHighResCanvasTexture('buildingGlassHigh', 2048, 2048);
  tm8Gb.register({ key: 'buildingGlassHigh', label: 'Building Glass High', texture: native2k });
  const stats8Gb = await tm8Gb.preloadAll(
    { initTexture() {} },
    { batchSize: 2, yieldFrame: async () => {} },
  );
  assert.equal(stats8Gb.memoryTier, 'high');
  assert.equal(stats8Gb.downscaledCount, 0);
  assert.equal((native2k.image as { width: number }).width, 2048);
  assert.equal(drawCalls8Gb.length, 0);

  tm4Gb.dispose(true);
  tm2Gb.dispose(true);
  tm8Gb.dispose(true);
});
