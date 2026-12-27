import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  buildDaylightRollingHillsRig,
  buildLushDaylightTree,
  buildPetrolPumpStation,
  buildRgmWaterTower,
  buildSkyPlaneAndParachuteRig,
  buildTownBellTower,
  createDaylightCityMaterials,
  createDaylightCityTextures,
  sampleHillHeight,
} from './daylightCity';

test('sampleHillHeight forms smooth rolling hills with flat foreground highway corridor', () => {
  const foreCenter = sampleHillHeight(0, -20);
  const backPeak = sampleHillHeight(16, -255);
  const leftHill = sampleHillHeight(-150, -185);
  const rightHill = sampleHillHeight(185, -195);

  assert.equal(foreCenter, 0, 'foreground town corridor must stay flat');
  assert.ok(backPeak > 40, 'central hill peak should rise prominently in distance');
  assert.ok(leftHill > 30 && rightHill > 30, 'flanking sunlit hills should frame the town');

  for (let z = 0; z >= -320; z -= 20) {
    const h = sampleHillHeight(20, z);
    assert.ok(Number.isFinite(h) && h >= 0);
  }
});

test('daylight city landmark builders produce valid composite 3D groups with matte non-neon materials', () => {
  const tex = createDaylightCityTextures(1);
  const mats = createDaylightCityMaterials(tex);

  for (const pm of mats.plasterMats) {
    assert.equal(pm.emissiveIntensity, 0, 'plaster walls must have zero neon emissive glow');
  }
  assert.equal(mats.fuelFasciaMat.emissiveIntensity, 0);

  const fuel = buildPetrolPumpStation(mats);
  const tower = buildRgmWaterTower(mats);
  const spire = buildTownBellTower(mats);
  const tree = buildLushDaylightTree(mats, 1);
  const hills = buildDaylightRollingHillsRig(mats, true);
  const planeRig = buildSkyPlaneAndParachuteRig();

  assert.ok(fuel.children.length >= 8, 'FUEL petrol pump must be a rich multi-part group');
  assert.ok(tower.children.length >= 8, 'RGM water tower must be a rich multi-part group');
  assert.ok(spire.children.length >= 5, 'bell tower spire must be composite');
  assert.ok(tree.children.length >= 5, 'daylight tree must have multi-cluster canopy');
  assert.ok(hills.group.children.length >= 3, 'rolling hills must include terrain, mast, and trees');
  assert.equal(planeRig.group.children.length, 2, 'sky rig must include cargo plane and parachutist');

  planeRig.update(0.016, 12.5, -40);
  hills.update(0.016, 12.5);
  hills.dispose();
  planeRig.dispose();
  tex.dispose();
});
