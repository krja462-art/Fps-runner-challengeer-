import assert from 'node:assert/strict';
import test from 'node:test';
import { CITY_CORRIDOR_LOCAL_MAX_Z, CITY_CORRIDOR_LOCAL_MIN_Z } from './cityGlbLoader.ts';
import * as THREE from 'three';
import {
  computeStreetPropLayout,
  FOOTPATH_CAFE_X,
  FOOTPATH_FURNITURE_X,
  STREET_LAMP_X,
  TRAFFIC_SIGNAL_X,
  updateStreetPropsAtmosphere,
  type CityStreetPropsRig,
} from './cityStreetProps.ts';

test('streetlamp, traffic signal, and footpath prop X coordinates stay clear of the 3-lane playable road (±5.7m) and buildings (±10m)', () => {
  assert.ok(STREET_LAMP_X > 5.95 && STREET_LAMP_X < 7.2, 'streetlamp poles sit outside road curbs');
  assert.ok(TRAFFIC_SIGNAL_X > 5.95 && TRAFFIC_SIGNAL_X < 7.2, 'traffic signal poles sit outside road curbs');
  assert.ok(FOOTPATH_CAFE_X > 7.6 && FOOTPATH_CAFE_X < 9.4, 'cafe tables sit cleanly on wide footpath promenade');
  assert.ok(FOOTPATH_FURNITURE_X > 7.6 && FOOTPATH_FURNITURE_X < 9.6, 'benches & planters sit cleanly on footpath');
});

test('computeStreetPropLayout populates the entire GLB corridor with lamps, turn traffic signals, cafe terraces, benches, and totems', () => {
  const layout = computeStreetPropLayout(CITY_CORRIDOR_LOCAL_MIN_Z, CITY_CORRIDOR_LOCAL_MAX_Z);

  assert.ok(layout.lampZs.length >= 6, 'expected regular LED streetlights along 217m corridor');
  assert.ok(layout.trafficSignalZs.length >= 3, 'expected red traffic signals at city turn intersections');
  assert.ok(layout.bollardLightZs.length >= 4, 'expected bollard path lights between streetlamps');
  assert.ok(layout.cafeBayZs.length >= 2, 'expected footpath cafe terrace bays');
  assert.ok(layout.furnitureBayZs.length >= 2, 'expected bench/planter furniture bays');
  assert.ok(layout.totemZs.length >= 1, 'expected transit timetable totems');
  assert.ok(layout.curbBollardZs.length >= 10, 'expected safety curb bollards along promenade');

  for (const z of [
    ...layout.lampZs,
    ...layout.trafficSignalZs,
    ...layout.cafeBayZs,
    ...layout.furnitureBayZs,
    ...layout.totemZs,
  ]) {
    assert.ok(z >= CITY_CORRIDOR_LOCAL_MIN_Z && z <= CITY_CORRIDOR_LOCAL_MAX_Z);
  }
});

test('updateStreetPropsAtmosphere boosts night LEDs and applies rain-wet PBR roughness sheen', () => {
  const surfaceMat = new THREE.MeshStandardMaterial({ roughness: 1.0, envMapIntensity: 1.0 });
  surfaceMat.userData.baseRoughness = 1.0;
  surfaceMat.userData.baseEnvMapIntensity = 1.0;

  const mockRig: CityStreetPropsRig = {
    corridorTemplate: new THREE.Group(),
    startCapGroup: new THREE.Group(),
    lampLensMat: new THREE.MeshStandardMaterial({ emissiveIntensity: 0.45 }),
    lampGlowPoolMat: new THREE.MeshBasicMaterial({ opacity: 0.03 }),
    lampConeMat: new THREE.MeshBasicMaterial({ opacity: 0.008 }),
    bollardLedMat: new THREE.MeshStandardMaterial({ emissiveIntensity: 0.35 }),
    totemScreenMat: new THREE.MeshPhysicalMaterial({ emissiveIntensity: 0.52 }),
    weatherSurfaceMats: [surfaceMat],
    summary: {
      lampCount: 0,
      trafficSignalCount: 0,
      bollardLightCount: 0,
      cafeTableCount: 0,
      chairCount: 0,
      umbrellaCount: 0,
      benchCount: 0,
      planterCount: 0,
      trashBinCount: 0,
      curbBollardCount: 0,
      transitTotemCount: 0,
    },
    createTileProps: () => new THREE.Group(),
    dispose: () => {},
  };

  updateStreetPropsAtmosphere(mockRig, 'storm', 'night', 1.0);
  assert.ok(mockRig.lampLensMat.emissiveIntensity > 3.5, 'night storm lights should shine brightly');
  assert.ok(mockRig.lampGlowPoolMat.opacity > 0.35, 'asphalt light pools should intensify at night');
  assert.ok(surfaceMat.roughness < 0.65, 'storm rain should make PBR prop surfaces glossy/wet');
  assert.ok(surfaceMat.envMapIntensity > 1.2, 'wet surfaces should catch stronger sky/city reflections');

  updateStreetPropsAtmosphere(mockRig, 'clear', 'day', 1.0);
  assert.equal(surfaceMat.roughness, 1.0, 'clear weather restores dry base roughness');
  assert.equal(surfaceMat.envMapIntensity, 1.0, 'clear weather restores dry base envMapIntensity');
});
