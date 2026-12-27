import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLobbyCyberGarage,
  buildLobbyHeroCharacter,
  sampleHeroIdlePose,
} from './lobbyHeroRig';

test('sampleHeroIdlePose produces smooth breathing, head glance, and natural blinking', () => {
  const openSample = sampleHeroIdlePose(0.5);
  const blinkSample = sampleHeroIdlePose(3.33);

  assert.equal(openSample.eyelidClose, 0, 'eyelids should stay open between blinks');
  assert.ok(blinkSample.eyelidClose > 0.7, 'eyelids should close naturally during blink cycle');
  assert.ok(Number.isFinite(openSample.breathOffset) && openSample.breathOffset >= 0);
  assert.ok(Math.abs(openSample.headYaw) <= 0.25, 'head yaw should stay natural and subtle');
});

test('buildLobbyHeroCharacter constructs ONE rigged adult male hero with bones and full-body proportions', () => {
  const hero = buildLobbyHeroCharacter(0x00e5ff);
  assert.equal(hero.skeleton.bones.length, 15, 'hero must include full 15-bone skeletal rig');
  assert.ok(hero.bones.hips && hero.bones.chest && hero.bones.head);
  assert.ok(hero.bones.leftEyelid && hero.bones.rightEyelid);
  hero.update(0.016, 1.2);
  hero.update(0.016, 3.33);
  hero.setAccentColor(0xa855f7);
  hero.dispose();
});

test('buildLobbyCyberGarage mounts the single hero onto the circular neon pedestal with animated backdrop', () => {
  const stage = buildLobbyCyberGarage(true);
  assert.ok(stage.heroRig);
  assert.ok(stage.turntableGroup.children.includes(stage.heroRig.group));
  stage.update(0.016, 2.5, true, 0.4);
  stage.dispose();
});
