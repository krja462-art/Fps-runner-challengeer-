import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AETHER_LOBBY_GLB_LOCAL_URL,
  AETHER_LOBBY_GLB_REMOTE_URL,
  computeAetherLobbyCameraPose,
  computeAetherLobbyDeckTopY,
  resolveAetherLobbyCandidateUrls,
} from './aetherLobbyLoader';

test('resolveAetherLobbyCandidateUrls prioritizes custom URL, remote GitHub URL, then local fallback', () => {
  assert.deepEqual(resolveAetherLobbyCandidateUrls(), [
    AETHER_LOBBY_GLB_REMOTE_URL,
    AETHER_LOBBY_GLB_LOCAL_URL,
  ]);
  assert.deepEqual(resolveAetherLobbyCandidateUrls('https://example.com/lobby.glb'), [
    'https://example.com/lobby.glb',
    AETHER_LOBBY_GLB_REMOTE_URL,
    AETHER_LOBBY_GLB_LOCAL_URL,
  ]);
  assert.deepEqual(resolveAetherLobbyCandidateUrls(`  ${AETHER_LOBBY_GLB_REMOTE_URL}  `), [
    AETHER_LOBBY_GLB_REMOTE_URL,
    AETHER_LOBBY_GLB_LOCAL_URL,
  ]);
});

test('computeAetherLobbyCameraPose frames desktop and portrait viewports cleanly outside the deck', () => {
  const desktop = computeAetherLobbyCameraPose(0, 0, 16 / 9);
  const portrait = computeAetherLobbyCameraPose(0, 0, 9 / 16);
  const desktopRadius = Math.hypot(desktop.position.x, desktop.position.z);
  const portraitRadius = Math.hypot(portrait.position.x, portrait.position.z);

  assert.ok(desktopRadius > 18 && desktopRadius < 25, `unexpected desktop radius ${desktopRadius}`);
  assert.ok(portraitRadius > desktopRadius, 'portrait framing should pull back further');
  assert.ok(desktop.position.y > 5 && desktop.position.y < 8);
  assert.equal(desktop.target.x, 0);
  assert.ok(portrait.fov > desktop.fov);

  const rotated = computeAetherLobbyCameraPose(0, Math.PI * 0.5, 16 / 9);
  assert.ok(rotated.position.x > 12, 'manual yaw of +90deg should swing camera to +X');
});

test('computeAetherLobbyDeckTopY returns grounded wooden deck height', () => {
  assert.equal(computeAetherLobbyDeckTopY(), 0.1);
  assert.equal(computeAetherLobbyDeckTopY({ minY: -6.2, maxY: 5.14 }), 0.1);
});
