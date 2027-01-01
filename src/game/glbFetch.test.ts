import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildGlbCandidateUrls,
  GLTF_BINARY_MAGIC,
  isValidGlbBuffer,
} from './glbFetch';

function makeGlbBuffer(byteLength: number, magic = GLTF_BINARY_MAGIC): ArrayBuffer {
  const buf = new ArrayBuffer(byteLength);
  if (byteLength >= 4) {
    new DataView(buf).setUint32(0, magic, true);
  }
  return buf;
}

test('isValidGlbBuffer accepts valid glTF binary buffers above minimum length', () => {
  assert.equal(isValidGlbBuffer(makeGlbBuffer(2048)), true);
  assert.equal(isValidGlbBuffer(makeGlbBuffer(64), 32), true);
});

test('isValidGlbBuffer rejects truncated, HTML, or wrong-magic buffers', () => {
  assert.equal(isValidGlbBuffer(makeGlbBuffer(512)), false);
  assert.equal(isValidGlbBuffer(makeGlbBuffer(2048, 0x3c21444f)), false); // "<!DO"
  assert.equal(isValidGlbBuffer(new ArrayBuffer(0), 0), false);
});

test('buildGlbCandidateUrls preserves absolute URLs and deduplicates relative paths', () => {
  assert.deepEqual(
    buildGlbCandidateUrls('https://example.com/assets/cars.glb'),
    ['https://example.com/assets/cars.glb'],
  );
  assert.deepEqual(buildGlbCandidateUrls('blob:http://localhost/abc'), [
    'blob:http://localhost/abc',
  ]);
  const relCandidates = buildGlbCandidateUrls('./assets/hands.glb');
  assert.equal(relCandidates.includes('./assets/hands.glb'), true);
  assert.equal(new Set(relCandidates).size, relCandidates.length);
});
