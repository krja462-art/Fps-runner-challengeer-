import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { normalizeGltfTemplate, RunnerAssetManager } from './assetManager';

function makeMockGltf(height: number): GLTF {
  const scene = new THREE.Group();
  const geo = new THREE.BoxGeometry(2, height, 4);
  const mat = new THREE.MeshStandardMaterial({ color: 0x38bdf8 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = height * 0.5 + 1.25; // offset so normalization must ground min.y to 0
  scene.add(mesh);
  return { scene } as unknown as GLTF;
}

test('normalizeGltfTemplate scales mesh to targetHeight and grounds base at y=0', () => {
  const gltf = makeMockGltf(10);
  const normalized = normalizeGltfTemplate(gltf.scene, 2.5, 4);
  const box = new THREE.Box3().setFromObject(normalized);
  const size = new THREE.Vector3();
  box.getSize(size);

  assert.ok(Math.abs(size.y - 2.5) < 1e-4, `expected height 2.5, got ${size.y}`);
  assert.ok(Math.abs(box.min.y) < 1e-4, `expected min.y ~ 0, got ${box.min.y}`);
});

test('RunnerAssetManager loads GLTF assets with deduplication, caching, fallback, and GPU disposal', async () => {
  let loadCalls = 0;
  const mockLoader = {
    loadAsync: async (url: string): Promise<GLTF> => {
      loadCalls += 1;
      if (url.includes('missing')) {
        throw new Error('404 Not Found');
      }
      await new Promise((r) => setTimeout(r, 10));
      return makeMockGltf(6);
    },
  };

  const manager = new RunnerAssetManager({ loader: mockLoader, maxAnisotropy: 4 });
  manager.registerAsset({ key: 'train', url: '/assets/models/train.glb', targetHeight: 3.1 });
  manager.registerAsset({ key: 'coin', url: '/assets/models/missing-coin.glb', targetHeight: 0.7 });
  manager.registerFallback('train', () => new THREE.Group());
  manager.registerFallback('coin', () => {
    const g = new THREE.Group();
    g.name = 'procedural_coin_fallback';
    return g;
  });
  manager.registerFallback('player', () => {
    const g = new THREE.Group();
    g.name = 'procedural_player_fallback';
    return g;
  });

  // Concurrent loads of the same asset key must deduplicate to a single loadAsync call
  const [t1, t2] = await Promise.all([manager.loadAsset('train'), manager.loadAsset('train')]);
  assert.ok(t1 !== null && t1 === t2);
  assert.equal(loadCalls, 1);
  assert.equal(manager.hasLoadedGltf('train'), true);

  // Subsequent load uses cache without re-fetching
  const t3 = await manager.loadAsset('train');
  assert.equal(t3, t1);
  assert.equal(loadCalls, 1);

  // Missing GLTF degrades cleanly to procedural fallback
  const preload = await manager.preloadRegisteredAssets(['train', 'coin', 'player']);
  assert.equal(preload.train, true);
  assert.equal(preload.coin, false);
  assert.equal(preload.player, false);

  const trainInstance = manager.instantiate('train');
  const coinInstance = manager.instantiate('coin');
  const playerInstance = manager.instantiate('player');
  assert.ok(trainInstance && trainInstance !== t1, 'loaded GLTF should return cloned instance');
  assert.equal(coinInstance?.name, 'procedural_coin_fallback');
  assert.equal(playerInstance?.name, 'procedural_player_fallback');

  const stats = manager.getStats();
  assert.deepEqual(stats.loadedGltfKeys, ['train']);
  assert.equal(stats.cloneCount, 3);
  assert.equal(stats.fallbackKeys.length, 3);

  manager.dispose();
  assert.equal(manager.hasLoadedGltf('train'), false);
});
