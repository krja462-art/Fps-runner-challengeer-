import test from 'node:test';
import assert from 'node:assert/strict';
import { computeCappedTextureDimensions } from './softwareGlTextureCap';

test('downscales square 2048x2048 textures to 256x256', () => {
  const res = computeCappedTextureDimensions(2048, 2048, 256);
  assert.deepEqual(res, { width: 256, height: 256, resized: true });
});

test('preserves aspect ratio for rectangular 2048x1024 textures', () => {
  const res = computeCappedTextureDimensions(2048, 1024, 256);
  assert.deepEqual(res, { width: 256, height: 128, resized: true });
});

test('preserves aspect ratio for tall 512x1024 textures', () => {
  const res = computeCappedTextureDimensions(512, 1024, 256);
  assert.deepEqual(res, { width: 128, height: 256, resized: true });
});

test('does not upscale textures already within maxDim', () => {
  assert.deepEqual(computeCappedTextureDimensions(256, 128, 256), {
    width: 256,
    height: 128,
    resized: false,
  });
  assert.deepEqual(computeCappedTextureDimensions(64, 64, 256), {
    width: 64,
    height: 64,
    resized: false,
  });
});

test('handles zero dimensions safely', () => {
  assert.deepEqual(computeCappedTextureDimensions(0, 512, 256), {
    width: 0,
    height: 512,
    resized: false,
  });
});
