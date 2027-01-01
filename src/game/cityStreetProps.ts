import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  CITY_CORRIDOR_LOCAL_MAX_Z,
  CITY_CORRIDOR_LOCAL_MIN_Z,
  CITY_SHOULDER_APRON_Y,
  CITY_TILE_WORLD_LENGTH,
  type CityCrossStreetBand,
} from './cityGlbLoader';
import { createStreetPropPbrSet } from './cityStreetPropsPbr';
import type { ActiveTimeOfDay, ActiveWeather } from './types';

export const STREET_LAMP_X = 6.36;
export const STREET_LAMP_SPACING_Z = 24.0;
export const STREET_LAMP_HEIGHT = 6.4;
export const TRAFFIC_SIGNAL_X = 6.34;
export const FOOTPATH_PROP_BASE_Y = CITY_SHOULDER_APRON_Y;
export const FOOTPATH_CAFE_X = 8.42;
export const FOOTPATH_FURNITURE_X = 8.65;
export const FOOTPATH_BOLLARD_X = 6.24;
export const FOOTPATH_TOTEM_X = 9.18;

/** Default cross-street turn intersections inside each 217m tile (used when GLB bands aren't provided). */
export const DEFAULT_CROSS_STREET_BANDS: readonly CityCrossStreetBand[] = [
  { minZ: -133.0, maxZ: -119.0 },
  { minZ: -59.0, maxZ: -45.0 },
  { minZ: 15.0, maxZ: 29.0 },
];

export interface StreetPropPlacementSummary {
  lampCount: number;
  trafficSignalCount: number;
  bollardLightCount: number;
  cafeTableCount: number;
  chairCount: number;
  umbrellaCount: number;
  benchCount: number;
  planterCount: number;
  trashBinCount: number;
  curbBollardCount: number;
  transitTotemCount: number;
}

export interface CityStreetPropsRig {
  corridorTemplate: THREE.Group;
  startCapGroup: THREE.Group;
  lampLensMat: THREE.MeshStandardMaterial;
  lampGlowPoolMat: THREE.MeshBasicMaterial;
  lampConeMat: THREE.MeshBasicMaterial;
  bollardLedMat: THREE.MeshStandardMaterial;
  totemScreenMat: THREE.MeshPhysicalMaterial;
  trafficRedLensMat?: THREE.MeshStandardMaterial;
  trafficRedHaloMat?: THREE.MeshBasicMaterial;
  trafficRedPoolMat?: THREE.MeshBasicMaterial;
  /** Materials that subtly pick up wet sheen during rain/storm weather. */
  weatherSurfaceMats: THREE.MeshStandardMaterial[];
  summary: StreetPropPlacementSummary;
  createTileProps: (tileIndex: number) => THREE.Group;
  dispose: () => void;
}

export interface BuildCityStreetPropsOptions {
  castShadow?: boolean;
  receiveShadow?: boolean;
  maxAnisotropy?: number;
  compactTextures?: boolean;
  crossStreetBands?: readonly CityCrossStreetBand[];
}

export interface TrafficSignalPlacement {
  z: number;
  bandMinZ: number;
  bandMaxZ: number;
}

/**
 * Computes deterministic, non-overlapping Z coordinates for urban streetlamps,
 * cross-street turn traffic signals (red light ON), footpath cafe tables, benches,
 * planters, trash bins, bollards, and bus-stop totems inside the clean X = ±6.1 .. ±9.5 promenade.
 */
export function computeStreetPropLayout(
  minZ: number,
  maxZ: number,
  crossStreetBands?: readonly CityCrossStreetBand[],
): {
  lampZs: number[];
  trafficSignalZs: number[];
  bollardLightZs: number[];
  cafeBayZs: number[];
  furnitureBayZs: number[];
  totemZs: number[];
  curbBollardZs: number[];
} {
  const effectiveBands: readonly CityCrossStreetBand[] =
    crossStreetBands && crossStreetBands.length > 0
      ? crossStreetBands
      : DEFAULT_CROSS_STREET_BANDS.filter((b) => b.maxZ >= minZ && b.minZ <= maxZ);

  const isInsideTurnOpening = (z: number, pad = 2.0): boolean => {
    for (let i = 0; i < effectiveBands.length; i++) {
      const b = effectiveBands[i];
      if (z >= b.minZ - pad && z <= b.maxZ + pad) return true;
    }
    return false;
  };

  // Place red traffic signals right at the approach corner of each cross-street turn road
  const trafficSignalZs: number[] = [];
  for (let i = 0; i < effectiveBands.length; i++) {
    const b = effectiveBands[i];
    const cornerZ = Math.min(maxZ - 1.2, b.maxZ + 0.9);
    const farCornerZ = Math.max(minZ + 1.2, b.minZ - 0.9);
    const chosenZ = cornerZ >= minZ + 1.2 && cornerZ <= maxZ - 1.2 ? cornerZ : farCornerZ;
    if (chosenZ >= minZ + 0.5 && chosenZ <= maxZ - 0.5) {
      if (!trafficSignalZs.some((existing) => Math.abs(existing - chosenZ) < 12.0)) {
        trafficSignalZs.push(chosenZ);
      }
    }
  }

  const lampZs: number[] = [];
  const bollardLightZs: number[] = [];
  const cafeBayZs: number[] = [];
  const furnitureBayZs: number[] = [];
  const totemZs: number[] = [];
  const curbBollardZs: number[] = [];

  for (let z = minZ + 12; z <= maxZ - 10; z += STREET_LAMP_SPACING_Z) {
    if (!isInsideTurnOpening(z, 1.5)) {
      lampZs.push(z);
    }
    const bollardZ = z + STREET_LAMP_SPACING_Z * 0.5;
    if (bollardZ <= maxZ - 8 && !isInsideTurnOpening(bollardZ, 1.0)) {
      bollardLightZs.push(bollardZ);
    }
  }

  // Alternate rich cafe terrace bays and urban bench/planter bays between lamps & clear of turns
  let bayIdx = 0;
  for (let z = minZ + 18; z <= maxZ - 14; z += 18) {
    if (!isInsideTurnOpening(z, 3.2)) {
      if (bayIdx % 3 === 0) {
        cafeBayZs.push(z);
      } else if (bayIdx % 3 === 1) {
        furnitureBayZs.push(z);
      } else {
        totemZs.push(z);
      }
    }
    bayIdx++;
  }

  // Safety steel curb bollards flanking pedestrian approaches every ~12m
  for (let z = minZ + 7; z <= maxZ - 6; z += 12) {
    if (!isInsideTurnOpening(z, 0.8)) {
      curbBollardZs.push(z);
    }
  }

  return {
    lampZs,
    trafficSignalZs,
    bollardLightZs,
    cafeBayZs,
    furnitureBayZs,
    totemZs,
    curbBollardZs,
  };
}

/**
 * Builds instanced realistic roadside LED streetlights, bollard path lights,
 * footpath bistro cafe tables/chairs/umbrellas, oak park benches, concrete planters,
 * stainless trash bins, safety bollards, and illuminated transit timetable totems.
 * All geometry sits cleanly on the flat promenade band (X = ±6.1 .. ±9.5), zero road blocking.
 */
export function buildCityStreetPropsRig(
  options: BuildCityStreetPropsOptions = {},
): CityStreetPropsRig {
  const castShadow = Boolean(options.castShadow);
  const receiveShadow = Boolean(options.receiveShadow);

  const ownedGeos: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    ownedGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    ownedMats.push(m);
    return m;
  };

  const pbr = createStreetPropPbrSet({
    maxAnisotropy: options.maxAnisotropy ?? 4,
    compactTextures: options.compactTextures,
  });

  // Calibrated HD city-grade PBR materials (map + roughnessMap + bumpMap + Physical clearcoat/sheen)
  const poleMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: pbr.poleMetal.map,
      roughnessMap: pbr.poleMetal.roughnessMap,
      bumpMap: pbr.poleMetal.bumpMap,
      bumpScale: 0.012,
      metalness: 0.78,
      roughness: 1.0,
      envMapIntensity: 1.48,
    }),
  );
  poleMetalMat.userData.baseRoughness = 1.0;
  poleMetalMat.userData.baseEnvMapIntensity = 1.48;

  const castIronMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: pbr.castIron.map,
      roughnessMap: pbr.castIron.roughnessMap,
      bumpMap: pbr.castIron.bumpMap,
      bumpScale: 0.018,
      metalness: 0.68,
      roughness: 1.0,
      envMapIntensity: 1.15,
    }),
  );
  castIronMat.userData.baseRoughness = 1.0;
  castIronMat.userData.baseEnvMapIntensity = 1.15;

  const brushedSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: pbr.brushedSteel.map,
      roughnessMap: pbr.brushedSteel.roughnessMap,
      bumpMap: pbr.brushedSteel.bumpMap,
      bumpScale: 0.010,
      metalness: 0.90,
      roughness: 1.0,
      envMapIntensity: 1.65,
    }),
  );
  brushedSteelMat.userData.baseRoughness = 1.0;
  brushedSteelMat.userData.baseEnvMapIntensity = 1.65;

  const concreteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: pbr.urbanConcrete.map,
      roughnessMap: pbr.urbanConcrete.roughnessMap,
      bumpMap: pbr.urbanConcrete.bumpMap,
      bumpScale: 0.024,
      metalness: 0.03,
      roughness: 1.0,
      envMapIntensity: 0.30,
    }),
  );
  concreteMat.userData.baseRoughness = 1.0;
  concreteMat.userData.baseEnvMapIntensity = 0.30;

  const marbleTableMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: pbr.carraraMarble.map,
      roughnessMap: pbr.carraraMarble.roughnessMap,
      bumpMap: pbr.carraraMarble.bumpMap,
      bumpScale: 0.008,
      metalness: 0.04,
      roughness: 1.0,
      clearcoat: 0.58,
      clearcoatRoughness: 0.14,
      envMapIntensity: 1.15,
    }),
  );
  marbleTableMat.userData.baseRoughness = 1.0;
  marbleTableMat.userData.baseEnvMapIntensity = 1.15;

  const warmOakMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: pbr.warmOak.map,
      roughnessMap: pbr.warmOak.roughnessMap,
      bumpMap: pbr.warmOak.bumpMap,
      bumpScale: 0.020,
      metalness: 0.03,
      roughness: 1.0,
      envMapIntensity: 0.42,
    }),
  );
  warmOakMat.userData.baseRoughness = 1.0;
  warmOakMat.userData.baseEnvMapIntensity = 0.42;

  const darkSoilMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: pbr.darkMulch.map,
      roughnessMap: pbr.darkMulch.roughnessMap,
      bumpMap: pbr.darkMulch.bumpMap,
      bumpScale: 0.028,
      metalness: 0.0,
      roughness: 1.0,
      envMapIntensity: 0.16,
    }),
  );
  const foliageMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff, // Tinted per-instance with natural evergreen greens
      map: pbr.foliageLeaves.map,
      roughnessMap: pbr.foliageLeaves.roughnessMap,
      bumpMap: pbr.foliageLeaves.bumpMap,
      bumpScale: 0.024,
      metalness: 0.0,
      roughness: 1.0,
      envMapIntensity: 0.28,
    }),
  );
  const umbrellaCanvasMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff, // Tinted per-instance with urban cafe canvas tones
      map: pbr.umbrellaCanvas.map,
      roughnessMap: pbr.umbrellaCanvas.roughnessMap,
      bumpMap: pbr.umbrellaCanvas.bumpMap,
      bumpScale: 0.018,
      metalness: 0.0,
      roughness: 1.0,
      sheen: 0.14,
      sheenRoughness: 0.85,
      sheenColor: new THREE.Color(0x5a5e66),
      side: THREE.DoubleSide,
      envMapIntensity: 0.14,
    }),
  );
  const cupCeramicMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: pbr.ceramicCup,
      metalness: 0.04,
      roughness: 0.22,
      clearcoat: 0.75,
      clearcoatRoughness: 0.09,
      envMapIntensity: 1.2,
    }),
  );
  const lampLensMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff5e0,
      map: pbr.ledOptics.map,
      emissiveMap: pbr.ledOptics.emissiveMap,
      bumpMap: pbr.ledOptics.bumpMap,
      bumpScale: 0.012,
      emissive: 0xffd58a,
      emissiveIntensity: 0.55,
      roughness: 0.14,
      metalness: 0.12,
    }),
  );
  const bollardLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff2dc,
      map: pbr.bollardLouvers.map,
      emissiveMap: pbr.bollardLouvers.emissiveMap,
      bumpMap: pbr.bollardLouvers.bumpMap,
      bumpScale: 0.016,
      emissive: 0xffc870,
      emissiveIntensity: 0.48,
      roughness: 0.20,
      metalness: 0.18,
    }),
  );
  const lampGlowPoolMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: pbr.lightPool,
      color: 0xffdfa2,
      transparent: true,
      opacity: 0.05,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  const lampConeMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffe0a3,
      transparent: true,
      opacity: 0.012,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.FrontSide,
    }),
  );
  // Soft volumetric falloff: fade smoothly toward bottom and silhouette edges so cones never show hard flat triangles
  lampConeMat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying float vConeV;
        varying vec3 vConeViewNormal;
        varying vec3 vConeViewPos;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vConeV = clamp((position.y + 5.2) / 5.2, 0.0, 1.0);`,
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec3 _cn = normalize(vec3(position.x, 0.45, position.z));
        #ifdef USE_INSTANCING
          _cn = mat3(instanceMatrix) * _cn;
        #endif
        vConeViewNormal = normalize(mat3(modelViewMatrix) * _cn);
        vConeViewPos = -mvPosition.xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying float vConeV;
        varying vec3 vConeViewNormal;
        varying vec3 vConeViewPos;`,
      )
      .replace(
        '#include <dithering_fragment>',
        `float _edge = abs(dot(normalize(vConeViewNormal), normalize(vConeViewPos)));
        float _radialFade = pow(clamp(_edge, 0.0, 1.0), 2.15);
        float _topSoft = smoothstep(1.0, 0.88, vConeV);
        float _bottomSoft = pow(clamp(vConeV, 0.0, 1.0), 1.85);
        gl_FragColor.rgb *= _radialFade * _topSoft * _bottomSoft;
        gl_FragColor.a *= _radialFade * _topSoft * _bottomSoft;
        #include <dithering_fragment>`,
      );
  };
  lampConeMat.customProgramCacheKey = () => 'rgm-soft-lamp-cone-v1';
  const totemScreenMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xeaf4ff,
      map: pbr.transitMap,
      emissiveMap: pbr.transitMap,
      emissive: 0xcbe8ff,
      emissiveIntensity: 0.58,
      roughness: 0.16,
      metalness: 0.14,
      clearcoat: 0.85,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.38,
    }),
  );
  const amberReflectorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: pbr.amberReflector.map,
      emissiveMap: pbr.amberReflector.emissiveMap,
      roughnessMap: pbr.amberReflector.roughnessMap,
      bumpMap: pbr.amberReflector.bumpMap,
      bumpScale: 0.012,
      emissive: 0xd97706,
      emissiveIntensity: 0.34,
      roughness: 1.0,
      metalness: 0.42,
      envMapIntensity: 1.25,
    }),
  );

  // Realistic Turn/Intersection Traffic Signal Materials (RED ON day & night, dim unlit amber & green)
  const signalHousingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x161a22,
      roughness: 0.48,
      metalness: 0.55,
      envMapIntensity: 0.6,
    }),
  );
  const signalBackplateMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc99614,
      roughness: 0.42,
      metalness: 0.25,
      envMapIntensity: 0.5,
    }),
  );
  const trafficRedLensMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff2222,
      emissive: 0xff1010,
      emissiveIntensity: 3.6,
      roughness: 0.14,
      metalness: 0.08,
      toneMapped: false,
    }),
  );
  const trafficRedHaloMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: pbr.lightPool,
      color: 0xff2020,
      transparent: true,
      opacity: 0.56,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );
  const trafficRedPoolMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: pbr.lightPool,
      color: 0xff1818,
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  const trafficAmberOffMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3a2505,
      emissive: 0x1f1202,
      emissiveIntensity: 0.12,
      roughness: 0.2,
      metalness: 0.15,
    }),
  );
  const trafficGreenOffMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x072b1a,
      emissive: 0x021009,
      emissiveIntensity: 0.1,
      roughness: 0.2,
      metalness: 0.15,
    }),
  );

  const weatherSurfaceMats: THREE.MeshStandardMaterial[] = [
    poleMetalMat,
    castIronMat,
    brushedSteelMat,
    concreteMat,
    marbleTableMat,
    warmOakMat,
  ];

  const mergePartGeos = (geos: THREE.BufferGeometry[]): THREE.BufferGeometry => {
    const normalized = geos.map((g) => {
      const nonIdx = g.index ? g.toNonIndexed() : g.clone();
      if (!nonIdx.attributes.normal) nonIdx.computeVertexNormals();
      for (const attr of Object.keys(nonIdx.attributes)) {
        if (attr !== 'position' && attr !== 'normal' && attr !== 'uv') {
          nonIdx.deleteAttribute(attr);
        }
      }
      g.dispose();
      return nonIdx;
    });
    const merged = mergeGeometries(normalized, false);
    for (const n of normalized) n.dispose();
    if (!merged) throw new Error('Failed to merge cityStreetProps sub-geometries');
    return trackGeo(merged);
  };

  // Reusable architectural merged part geometries (pivot anchored cleanly at y = 0 bottom; ZERO extra draw calls!)
  // --- Streetlight (flanged base, inspection plate, tapered shaft, curved twin-arm, cobra-head cooling fins) ---
  const lampFlangeRaw = new THREE.CylinderGeometry(0.24, 0.30, 0.14, 10);
  lampFlangeRaw.translate(0, 0.07, 0);
  const lampPlinthRaw = new THREE.CylinderGeometry(0.145, 0.21, 0.78, 10);
  lampPlinthRaw.translate(0, 0.53, 0);
  const lampDoorRaw = new THREE.BoxGeometry(0.06, 0.36, 0.14);
  lampDoorRaw.translate(0.16, 0.58, 0);
  const lampHeadRaw = new THREE.BoxGeometry(0.82, 0.10, 0.38);
  lampHeadRaw.translate(1.86, 6.22, 0);
  const lampFin1 = new THREE.BoxGeometry(0.68, 0.045, 0.05);
  lampFin1.translate(1.82, 6.29, -0.11);
  const lampFin2 = new THREE.BoxGeometry(0.68, 0.045, 0.05);
  lampFin2.translate(1.82, 6.29, 0.0);
  const lampFin3 = new THREE.BoxGeometry(0.68, 0.045, 0.05);
  lampFin3.translate(1.82, 6.29, 0.11);
  const lampCastIronGeo = mergePartGeos([
    lampFlangeRaw,
    lampPlinthRaw,
    lampDoorRaw,
    lampHeadRaw,
    lampFin1,
    lampFin2,
    lampFin3,
  ]);

  const lampShaftRaw = new THREE.CylinderGeometry(0.068, 0.118, 5.42, 10);
  lampShaftRaw.translate(0, 3.60, 0);
  const lampArmA = new THREE.BoxGeometry(0.95, 0.09, 0.10);
  lampArmA.rotateZ(0.18);
  lampArmA.translate(0.45, 6.18, 0);
  const lampArmB = new THREE.BoxGeometry(1.06, 0.085, 0.10);
  lampArmB.translate(1.40, 6.265, 0);
  const lampPoleGeo = mergePartGeos([lampShaftRaw, lampArmA, lampArmB]);

  const lampCollarLow = new THREE.CylinderGeometry(0.112, 0.112, 0.08, 10);
  lampCollarLow.translate(0, 0.94, 0);
  const lampCollarTop = new THREE.CylinderGeometry(0.088, 0.088, 0.07, 10);
  lampCollarTop.translate(0, 5.95, 0);
  const lampBraceRaw = new THREE.BoxGeometry(1.08, 0.045, 0.055);
  lampBraceRaw.rotateZ(0.46);
  lampBraceRaw.translate(0.46, 5.95, 0);
  const lampSteelGeo = mergePartGeos([lampCollarLow, lampCollarTop, lampBraceRaw]);

  const lampLensGeo = trackGeo(new THREE.BoxGeometry(0.68, 0.032, 0.27));
  lampLensGeo.translate(1.86, 6.155, 0);
  const lampPoolGeo = trackGeo(new THREE.PlaneGeometry(7.6, 9.0));
  lampPoolGeo.rotateX(-Math.PI / 2);
  const lampConeGeo = trackGeo(new THREE.ConeGeometry(2.15, 5.2, 16, 1, true));
  lampConeGeo.translate(0, -2.6, 0);

  // --- Pedestrian Bollard Path Light ---
  const bLightBaseRaw = new THREE.CylinderGeometry(0.115, 0.138, 0.06, 10);
  bLightBaseRaw.translate(0, 0.03, 0);
  const bLightCapRaw = new THREE.CylinderGeometry(0.105, 0.098, 0.06, 10);
  bLightCapRaw.translate(0, 0.90, 0);
  const bLightTrimGeo = mergePartGeos([bLightBaseRaw, bLightCapRaw]);
  const bLightBodyGeo = trackGeo(new THREE.CylinderGeometry(0.082, 0.094, 0.72, 10));
  bLightBodyGeo.translate(0, 0.42, 0);
  const bLightLedGeo = trackGeo(new THREE.CylinderGeometry(0.080, 0.080, 0.115, 10));
  bLightLedGeo.translate(0, 0.815, 0);

  // --- Bistro Cafe Table (4-prong cast-iron spider base + turned collar + Carrara marble top + saucer/cup) ---
  const tblFootA = new THREE.BoxGeometry(0.56, 0.045, 0.065);
  tblFootA.translate(0, 0.025, 0);
  const tblFootB = new THREE.BoxGeometry(0.065, 0.045, 0.56);
  tblFootB.translate(0, 0.025, 0);
  const tblHub = new THREE.CylinderGeometry(0.095, 0.135, 0.12, 10);
  tblHub.translate(0, 0.09, 0);
  const tblStemRaw = new THREE.CylinderGeometry(0.036, 0.048, 0.62, 10);
  tblStemRaw.translate(0, 0.42, 0);
  const tblSpider = new THREE.BoxGeometry(0.36, 0.03, 0.36);
  tblSpider.translate(0, 0.715, 0);
  const tblBaseGeo = mergePartGeos([tblFootA, tblFootB, tblHub, tblStemRaw, tblSpider]);

  const tblTopGeo = trackGeo(new THREE.CylinderGeometry(0.47, 0.47, 0.044, 18));
  tblTopGeo.translate(0, 0.75, 0);

  const tblRimRaw = new THREE.TorusGeometry(0.472, 0.017, 6, 18);
  tblRimRaw.rotateX(Math.PI / 2);
  tblRimRaw.translate(0, 0.75, 0);
  const tblRingRaw = new THREE.TorusGeometry(0.056, 0.012, 6, 12);
  tblRingRaw.rotateX(Math.PI / 2);
  tblRingRaw.translate(0, 0.28, 0);
  const tblRimGeo = mergePartGeos([tblRimRaw, tblRingRaw]);

  const cupBodyRaw = new THREE.CylinderGeometry(0.044, 0.032, 0.082, 10);
  cupBodyRaw.translate(0, 0.816, 0);
  const saucerRaw = new THREE.CylinderGeometry(0.072, 0.056, 0.012, 10);
  saucerRaw.translate(0, 0.778, 0);
  const cupGeo = mergePartGeos([cupBodyRaw, saucerRaw]);

  // --- Cafe Chair (ergonomic dual-slat oak backrest + cast-iron stretcher braces) ---
  const chSeatRaw = new THREE.BoxGeometry(0.41, 0.042, 0.40);
  chSeatRaw.translate(0, 0.45, 0);
  const chBackLow = new THREE.BoxGeometry(0.41, 0.125, 0.032);
  chBackLow.rotateX(-0.08);
  chBackLow.translate(0, 0.62, -0.185);
  const chBackHigh = new THREE.BoxGeometry(0.41, 0.135, 0.032);
  chBackHigh.rotateX(-0.10);
  chBackHigh.translate(0, 0.785, -0.20);
  const chWoodGeo = mergePartGeos([chSeatRaw, chBackLow, chBackHigh]);

  const chIronParts: THREE.BufferGeometry[] = [];
  const chPostL = new THREE.CylinderGeometry(0.015, 0.015, 0.44, 6);
  chPostL.rotateX(-0.06);
  chPostL.translate(-0.175, 0.65, -0.19);
  const chPostR = new THREE.CylinderGeometry(0.015, 0.015, 0.44, 6);
  chPostR.rotateX(-0.06);
  chPostR.translate(0.175, 0.65, -0.19);
  const chCrossX = new THREE.CylinderGeometry(0.010, 0.010, 0.32, 6);
  chCrossX.rotateZ(Math.PI / 2);
  chCrossX.translate(0, 0.18, 0);
  const chCrossZL = new THREE.CylinderGeometry(0.010, 0.010, 0.32, 6);
  chCrossZL.rotateX(Math.PI / 2);
  chCrossZL.translate(-0.16, 0.18, 0);
  const chCrossZR = new THREE.CylinderGeometry(0.010, 0.010, 0.32, 6);
  chCrossZR.rotateX(Math.PI / 2);
  chCrossZR.translate(0.16, 0.18, 0);
  chIronParts.push(chPostL, chPostR, chCrossX, chCrossZL, chCrossZR);
  for (const lx of [-0.16, 0.16]) {
    for (const lz of [-0.16, 0.16]) {
      const leg = new THREE.CylinderGeometry(0.016, 0.015, 0.45, 6);
      leg.translate(lx, 0.225, lz);
      chIronParts.push(leg);
    }
  }
  const chIronGeo = mergePartGeos(chIronParts);

  // --- Cafe Market Umbrella (weighted cross-base + brushed mast/finial + scalloped valance canopy) ---
  const umbBaseDisc = new THREE.CylinderGeometry(0.24, 0.29, 0.075, 10);
  umbBaseDisc.translate(0, 0.037, 0);
  const umbBaseArmA = new THREE.BoxGeometry(0.76, 0.045, 0.08);
  umbBaseArmA.translate(0, 0.025, 0);
  const umbBaseArmB = new THREE.BoxGeometry(0.08, 0.045, 0.76);
  umbBaseArmB.translate(0, 0.025, 0);
  const umbBaseGeo = mergePartGeos([umbBaseDisc, umbBaseArmA, umbBaseArmB]);

  const umbPoleRaw = new THREE.CylinderGeometry(0.027, 0.029, 2.54, 10);
  umbPoleRaw.translate(0, 1.31, 0);
  const umbCapRaw = new THREE.ConeGeometry(0.115, 0.12, 10);
  umbCapRaw.translate(0, 2.75, 0);
  const umbSteelGeo = mergePartGeos([umbPoleRaw, umbCapRaw]);

  const umbConeRaw = new THREE.ConeGeometry(1.20, 0.46, 10, 1, true);
  umbConeRaw.translate(0, 2.49, 0);
  const umbValanceRaw = new THREE.CylinderGeometry(1.20, 1.20, 0.13, 10, 1, true);
  umbValanceRaw.translate(0, 2.20, 0);
  const umbCanopyGeo = mergePartGeos([umbConeRaw, umbValanceRaw]);

  // --- Oak Park Bench ---
  const bnSeatSlatGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.042, 1.74));
  const bnBackSlatGeo = trackGeo(new THREE.BoxGeometry(0.042, 0.14, 1.74));
  const bnLegMain = new THREE.BoxGeometry(0.54, 0.44, 0.062);
  bnLegMain.translate(0, 0.22, 0);
  const bnFootPad = new THREE.BoxGeometry(0.60, 0.035, 0.11);
  bnFootPad.translate(0, 0.018, 0);
  const bnFrameLegGeo = mergePartGeos([bnLegMain, bnFootPad]);
  const bnArmGeo = trackGeo(new THREE.BoxGeometry(0.50, 0.052, 0.058));

  // --- Concrete Planter (recessed shadow plinth + chamfered lip + mulch + layered shrubs) ---
  const plRevealRaw = new THREE.BoxGeometry(0.84, 0.08, 1.28);
  plRevealRaw.translate(0, 0.04, 0);
  const plBoxRaw = new THREE.BoxGeometry(0.92, 0.50, 1.36);
  plBoxRaw.translate(0, 0.33, 0);
  const plLipRaw = new THREE.BoxGeometry(1.02, 0.085, 1.46);
  plLipRaw.translate(0, 0.58, 0);
  const plConcreteGeo = mergePartGeos([plRevealRaw, plBoxRaw, plLipRaw]);
  const plSoilGeo = trackGeo(new THREE.BoxGeometry(0.86, 0.05, 1.30));
  plSoilGeo.translate(0, 0.56, 0);
  const plShrubGeo = trackGeo(new THREE.IcosahedronGeometry(0.32, 0));

  // --- Modern Stainless Trash / Recycling Bin ---
  const binBodyRaw = new THREE.CylinderGeometry(0.23, 0.21, 0.84, 12);
  binBodyRaw.translate(0, 0.44, 0);
  const binRingRaw = new THREE.TorusGeometry(0.232, 0.018, 6, 12);
  binRingRaw.rotateX(Math.PI / 2);
  binRingRaw.translate(0, 0.60, 0);
  const binBodyGeo = mergePartGeos([binBodyRaw, binRingRaw]);

  const binPlinthRaw = new THREE.CylinderGeometry(0.22, 0.235, 0.05, 12);
  binPlinthRaw.translate(0, 0.025, 0);
  const binCapRaw = new THREE.CylinderGeometry(0.25, 0.25, 0.11, 12);
  binCapRaw.translate(0, 0.90, 0);
  const binSlotRaw = new THREE.BoxGeometry(0.26, 0.12, 0.47);
  binSlotRaw.translate(0, 0.72, 0);
  const binTopGeo = mergePartGeos([binPlinthRaw, binCapRaw, binSlotRaw]);

  // --- Safety Curb Bollard ---
  const cBolGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.084, 0.84, 10));
  cBolGeo.translate(0, 0.42, 0);
  const cBolBandGeo = trackGeo(new THREE.CylinderGeometry(0.073, 0.073, 0.082, 10));
  cBolBandGeo.translate(0, 0.70, 0);

  // --- City Transit Bus-Stop Timetable Totem ---
  const tmBaseGeo = trackGeo(new THREE.BoxGeometry(0.54, 0.18, 1.22));
  tmBaseGeo.translate(0, 0.09, 0);
  const tmBodyCore = new THREE.BoxGeometry(0.18, 2.52, 0.96);
  tmBodyCore.translate(0, 1.40, 0);
  const tmBezelL = new THREE.BoxGeometry(0.22, 2.50, 0.055);
  tmBezelL.translate(0, 1.40, -0.50);
  const tmBezelR = new THREE.BoxGeometry(0.22, 2.50, 0.055);
  tmBezelR.translate(0, 1.40, 0.50);
  const tmBodyGeo = mergePartGeos([tmBodyCore, tmBezelL, tmBezelR]);
  const tmScreenGeo = trackGeo(new THREE.PlaneGeometry(0.80, 1.60));
  const tmRoofGeo = trackGeo(new THREE.BoxGeometry(0.52, 0.085, 1.32));
  tmRoofGeo.translate(0, 2.68, 0);

  // --- City Turn/Intersection Traffic Light (flanged steel pole, mast arm, overhead + side-turn 3-lens housings, glowing RED lenses) ---
  // Built in local space assuming left-side placement (-X); right-side mirrors via yaw = Math.PI? No! Keep Z facing +Z oncoming!
  // We construct a symmetric left/right arm via scale.x (-1 or +1) OR explicit local +X inward arm so lens faces +Z on BOTH sides!
  const sigBaseRaw = new THREE.CylinderGeometry(0.22, 0.28, 0.18, 10);
  sigBaseRaw.translate(0, 0.09, 0);
  const sigPlinthRaw = new THREE.CylinderGeometry(0.145, 0.19, 0.72, 10);
  sigPlinthRaw.translate(0, 0.54, 0);
  const sigPoleRaw = new THREE.CylinderGeometry(0.088, 0.128, 5.15, 10);
  sigPoleRaw.translate(0, 3.45, 0);
  const sigCapRaw = new THREE.CylinderGeometry(0.105, 0.095, 0.10, 10);
  sigCapRaw.translate(0, 6.06, 0);
  const sigArmRaw = new THREE.BoxGeometry(2.05, 0.12, 0.12);
  sigArmRaw.rotateZ(0.05);
  sigArmRaw.translate(1.02, 5.56, 0);
  const sigArmBrace = new THREE.BoxGeometry(1.15, 0.06, 0.06);
  sigArmBrace.rotateZ(0.46);
  sigArmBrace.translate(0.52, 5.20, 0);
  const sigPoleGeo = mergePartGeos([
    sigBaseRaw,
    sigPlinthRaw,
    sigPoleRaw,
    sigCapRaw,
    sigArmRaw,
    sigArmBrace,
  ]);

  const sigHeadMain = new THREE.BoxGeometry(0.42, 1.24, 0.34);
  sigHeadMain.translate(1.88, 5.22, 0.10);
  const sigHeadPole = new THREE.BoxGeometry(0.36, 1.04, 0.28);
  sigHeadPole.translate(0.0, 3.12, 0.22);
  const sigHeadSide = new THREE.BoxGeometry(0.26, 0.92, 0.34);
  sigHeadSide.translate(0.20, 3.65, -0.02);
  const sigVisorTopMain = new THREE.BoxGeometry(0.34, 0.04, 0.24);
  sigVisorTopMain.translate(1.88, 5.66, 0.35);
  const sigVisorMidMain = new THREE.BoxGeometry(0.34, 0.04, 0.20);
  sigVisorMidMain.translate(1.88, 5.28, 0.34);
  const sigVisorLowMain = new THREE.BoxGeometry(0.34, 0.04, 0.20);
  sigVisorLowMain.translate(1.88, 4.90, 0.34);
  const sigVisorTopPole = new THREE.BoxGeometry(0.28, 0.035, 0.18);
  sigVisorTopPole.translate(0.0, 3.50, 0.42);
  const sigHousingGeo = mergePartGeos([
    sigHeadMain,
    sigHeadPole,
    sigHeadSide,
    sigVisorTopMain,
    sigVisorMidMain,
    sigVisorLowMain,
    sigVisorTopPole,
  ]);

  const sigPlateMain = new THREE.BoxGeometry(0.54, 1.36, 0.04);
  sigPlateMain.translate(1.88, 5.22, -0.04);
  const sigPlatePole = new THREE.BoxGeometry(0.46, 1.14, 0.035);
  sigPlatePole.translate(0.0, 3.12, 0.09);
  const sigBackplateGeo = mergePartGeos([sigPlateMain, sigPlatePole]);

  const sigRedMain = new THREE.CylinderGeometry(0.145, 0.145, 0.07, 16);
  sigRedMain.rotateX(Math.PI / 2);
  sigRedMain.translate(1.88, 5.56, 0.26);
  const sigRedPole = new THREE.CylinderGeometry(0.118, 0.118, 0.06, 16);
  sigRedPole.rotateX(Math.PI / 2);
  sigRedPole.translate(0.0, 3.40, 0.35);
  const sigRedSide = new THREE.CylinderGeometry(0.105, 0.105, 0.06, 14);
  sigRedSide.rotateZ(Math.PI / 2);
  sigRedSide.translate(0.33, 3.90, -0.02);
  const sigRedLensGeo = mergePartGeos([sigRedMain, sigRedPole, sigRedSide]);

  const sigAmberMain = new THREE.CylinderGeometry(0.135, 0.135, 0.05, 14);
  sigAmberMain.rotateX(Math.PI / 2);
  sigAmberMain.translate(1.88, 5.22, 0.25);
  const sigAmberPole = new THREE.CylinderGeometry(0.11, 0.11, 0.045, 14);
  sigAmberPole.rotateX(Math.PI / 2);
  sigAmberPole.translate(0.0, 3.12, 0.34);
  const sigAmberSide = new THREE.CylinderGeometry(0.095, 0.095, 0.045, 12);
  sigAmberSide.rotateZ(Math.PI / 2);
  sigAmberSide.translate(0.32, 3.65, -0.02);
  const sigAmberLensGeo = mergePartGeos([sigAmberMain, sigAmberPole, sigAmberSide]);

  const sigGreenMain = new THREE.CylinderGeometry(0.135, 0.135, 0.05, 14);
  sigGreenMain.rotateX(Math.PI / 2);
  sigGreenMain.translate(1.88, 4.88, 0.25);
  const sigGreenPole = new THREE.CylinderGeometry(0.11, 0.11, 0.045, 14);
  sigGreenPole.rotateX(Math.PI / 2);
  sigGreenPole.translate(0.0, 2.84, 0.34);
  const sigGreenSide = new THREE.CylinderGeometry(0.095, 0.095, 0.045, 12);
  sigGreenSide.rotateZ(Math.PI / 2);
  sigGreenSide.translate(0.32, 3.40, -0.02);
  const sigGreenLensGeo = mergePartGeos([sigGreenMain, sigGreenPole, sigGreenSide]);

  const sigRedHaloMain = new THREE.PlaneGeometry(1.18, 1.18);
  sigRedHaloMain.translate(1.88, 5.56, 0.31);
  const sigRedHaloPole = new THREE.PlaneGeometry(0.88, 0.88);
  sigRedHaloPole.translate(0.0, 3.40, 0.40);
  const sigRedHaloGeo = mergePartGeos([sigRedHaloMain, sigRedHaloPole]);

  const sigRedPoolGeo = trackGeo(new THREE.PlaneGeometry(5.8, 7.2));
  sigRedPoolGeo.rotateX(-Math.PI / 2);

  // Build properly wound X-mirrored geometry for right-side (+X) curb traffic lights (avoids negative scale winding bugs)
  const mirrorGeoX = (src: THREE.BufferGeometry): THREE.BufferGeometry => {
    const g = src.index ? src.toNonIndexed() : src.clone();
    const pos = g.attributes.position as THREE.BufferAttribute;
    const norm = g.attributes.normal as THREE.BufferAttribute | undefined;
    const uv = g.attributes.uv as THREE.BufferAttribute | undefined;
    for (let i = 0; i < pos.count; i += 3) {
      // Negate X coordinates
      const x0 = -pos.getX(i), y0 = pos.getY(i), z0 = pos.getZ(i);
      const x1 = -pos.getX(i + 1), y1 = pos.getY(i + 1), z1 = pos.getZ(i + 1);
      const x2 = -pos.getX(i + 2), y2 = pos.getY(i + 2), z2 = pos.getZ(i + 2);
      // Swap vertex 1 and 2 to keep counter-clockwise outward winding
      pos.setXYZ(i, x0, y0, z0);
      pos.setXYZ(i + 1, x2, y2, z2);
      pos.setXYZ(i + 2, x1, y1, z1);
      if (norm) {
        const nx0 = -norm.getX(i), ny0 = norm.getY(i), nz0 = norm.getZ(i);
        const nx1 = -norm.getX(i + 1), ny1 = norm.getY(i + 1), nz1 = norm.getZ(i + 1);
        const nx2 = -norm.getX(i + 2), ny2 = norm.getY(i + 2), nz2 = norm.getZ(i + 2);
        norm.setXYZ(i, nx0, ny0, nz0);
        norm.setXYZ(i + 1, nx2, ny2, nz2);
        norm.setXYZ(i + 2, nx1, ny1, nz1);
      }
      if (uv) {
        const u1 = uv.getX(i + 1), v1 = uv.getY(i + 1);
        const u2 = uv.getX(i + 2), v2 = uv.getY(i + 2);
        uv.setXY(i + 1, u2, v2);
        uv.setXY(i + 2, u1, v1);
      }
    }
    pos.needsUpdate = true;
    if (norm) norm.needsUpdate = true;
    if (uv) uv.needsUpdate = true;
    g.computeBoundingSphere();
    return trackGeo(g);
  };

  const sigPoleGeoR = mirrorGeoX(sigPoleGeo);
  const sigHousingGeoR = mirrorGeoX(sigHousingGeo);
  const sigBackplateGeoR = mirrorGeoX(sigBackplateGeo);
  const sigRedLensGeoR = mirrorGeoX(sigRedLensGeo);
  const sigAmberLensGeoR = mirrorGeoX(sigAmberLensGeo);
  const sigGreenLensGeoR = mirrorGeoX(sigGreenLensGeo);
  const sigRedHaloGeoR = mirrorGeoX(sigRedHaloGeo);

  const umbrellaPalette = [0x1f3a34, 0x223047, 0x4b2a22, 0x3b2f2a, 0x2b3d4f];
  const shrubPalette = [0x2d5431, 0x38663a, 0x234427, 0x436f3e];

  const makeInstanced = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    matrices: THREE.Matrix4[],
    colors?: number[],
    shadowCast = castShadow,
    shadowRecv = receiveShadow,
  ): THREE.InstancedMesh | null => {
    if (matrices.length === 0) return null;
    const im = new THREE.InstancedMesh(geo, mat, matrices.length);
    const col = new THREE.Color();
    for (let i = 0; i < matrices.length; i++) {
      im.setMatrixAt(i, matrices[i]);
      if (colors) {
        col.setHex(colors[i % colors.length]);
        im.setColorAt(i, col);
      }
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
    im.castShadow = shadowCast;
    im.receiveShadow = shadowRecv;
    return im;
  };

  let totalSummary: StreetPropPlacementSummary = {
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
  };

  const buildSpan = (name: string, minZ: number, maxZ: number, trackStats: boolean): THREE.Group => {
    const group = new THREE.Group();
    group.name = name;
    const layout = computeStreetPropLayout(minZ, maxZ, options.crossStreetBands);
    const y0 = FOOTPATH_PROP_BASE_Y;

    const dummy = new THREE.Object3D();
    const compose = (
      x: number,
      y: number,
      z: number,
      rx = 0,
      ry = 0,
      rz = 0,
      sx = 1,
      sy = 1,
      sz = 1,
    ): THREE.Matrix4 => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(rx, ry, rz);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      return dummy.matrix.clone();
    };

    const lampRoots: THREE.Matrix4[] = [];
    const lampPools: THREE.Matrix4[] = [];
    const lampCones: THREE.Matrix4[] = [];

    for (let i = 0; i < layout.lampZs.length; i++) {
      const z = layout.lampZs[i];
      for (const side of [-1, 1] as const) {
        const px = side * STREET_LAMP_X;
        const yaw = side === -1 ? 0 : Math.PI; // Outreach arm always leans inward toward the road center!
        lampRoots.push(compose(px, y0, z, 0, yaw, 0));
        // Warm glow pool centered right beneath luminaire head on the asphalt edge
        const headX = px + -side * 1.82;
        lampPools.push(compose(headX, y0 + 0.025, z));
        lampCones.push(compose(headX, y0 + 6.14, z));
      }
    }

    // Turn/Intersection Red Traffic Lights mounted on both curb corners facing oncoming +Z traffic & side streets
    const sigRootsL: THREE.Matrix4[] = [];
    const sigRootsR: THREE.Matrix4[] = [];
    const sigPools: THREE.Matrix4[] = [];
    for (let i = 0; i < layout.trafficSignalZs.length; i++) {
      const tz = layout.trafficSignalZs[i];
      sigRootsL.push(compose(-TRAFFIC_SIGNAL_X, y0, tz));
      sigRootsR.push(compose(TRAFFIC_SIGNAL_X, y0, tz));
      sigPools.push(compose(-(TRAFFIC_SIGNAL_X - 2.1), y0 + 0.032, tz + 1.4));
      sigPools.push(compose(TRAFFIC_SIGNAL_X - 2.1, y0 + 0.032, tz + 1.4));
    }

    const bLightMats: THREE.Matrix4[] = [];
    for (const z of layout.bollardLightZs) {
      for (const side of [-1, 1] as const) {
        bLightMats.push(compose(side * 6.48, y0, z));
      }
    }

    const tblMats: THREE.Matrix4[] = [];
    const cupMats: THREE.Matrix4[] = [];
    const chairSeats: THREE.Matrix4[] = [];
    const umbMats: THREE.Matrix4[] = [];
    const umbCols: number[] = [];

    let cafeSeed = 0;
    for (const bayZ of layout.cafeBayZs) {
      for (const side of [-1, 1] as const) {
        // Two intimate cafe table sets per terrace bay
        for (const dz of [-2.2, 2.2]) {
          const tx = side * FOOTPATH_CAFE_X;
          const tz = bayZ + dz;
          tblMats.push(compose(tx, y0, tz));
          cupMats.push(compose(tx + side * 0.14, y0, tz + 0.12));
          cupMats.push(compose(tx - side * 0.12, y0, tz - 0.16));

          // Paired chairs facing table across Z with subtle natural yaw
          const yaw1 = (cafeSeed % 2 === 0 ? 0.18 : -0.14);
          const yaw2 = Math.PI + (cafeSeed % 2 === 0 ? -0.15 : 0.2);
          for (const [czOff, ry] of [
            [-0.68, yaw1],
            [0.68, yaw2],
          ] as const) {
            chairSeats.push(compose(tx, y0, tz + czOff, 0, ry, 0));
          }

          umbMats.push(compose(tx, y0, tz, 0, cafeSeed * 0.4, 0));
          umbCols.push(umbrellaPalette[cafeSeed % umbrellaPalette.length]);
          cafeSeed++;
        }
      }
    }

    const bnSeatMats: THREE.Matrix4[] = [];
    const bnBackMats: THREE.Matrix4[] = [];
    const bnLegMats: THREE.Matrix4[] = [];
    const bnArmMats: THREE.Matrix4[] = [];
    const plMats: THREE.Matrix4[] = [];
    const plShrubMats: THREE.Matrix4[] = [];
    const plShrubCols: number[] = [];
    const binMats: THREE.Matrix4[] = [];

    let furnSeed = 0;
    for (const bayZ of layout.furnitureBayZs) {
      for (const side of [-1, 1] as const) {
        const bx = side * FOOTPATH_FURNITURE_X;
        const faceSign = -side; // Bench faces inward toward the road

        // Oak slatted bench
        for (const ox of [-0.16, 0, 0.16]) {
          bnSeatMats.push(compose(bx + ox, y0 + 0.45, bayZ));
        }
        for (const oy of [0.64, 0.80]) {
          bnBackMats.push(compose(bx - faceSign * 0.22, y0 + oy, bayZ, 0, 0, faceSign * 0.12));
        }
        for (const lz of [-0.72, 0.72]) {
          bnLegMats.push(compose(bx, y0, bayZ + lz));
          bnArmMats.push(compose(bx, y0 + 0.62, bayZ + lz));
        }

        // Flanking tapered concrete planters with layered evergreen shrubs
        for (const pz of [bayZ - 2.35, bayZ + 2.35]) {
          plMats.push(compose(bx, y0, pz));
          for (const [sx, sy, sz, sc] of [
            [0.0, 0.84, -0.34, 0.96],
            [0.04, 0.88, 0.04, 1.08],
            [-0.03, 0.80, 0.38, 0.92],
          ] as const) {
            plShrubMats.push(
              compose(bx + sx, y0 + sy, pz + sz, furnSeed * 0.2, furnSeed * 0.7, 0, sc, sc * 0.85, sc),
            );
            plShrubCols.push(shrubPalette[furnSeed % shrubPalette.length]);
            furnSeed++;
          }
        }

        // Modern stainless trash / recycling bin next to bench
        binMats.push(compose(bx + faceSign * 0.18, y0, bayZ + 4.1));
      }
    }

    const cBolMats: THREE.Matrix4[] = [];
    for (const z of layout.curbBollardZs) {
      for (const side of [-1, 1] as const) {
        cBolMats.push(compose(side * FOOTPATH_BOLLARD_X, y0, z));
      }
    }

    const tmMats: THREE.Matrix4[] = [];
    const tmScreens: THREE.Matrix4[] = [];
    for (const z of layout.totemZs) {
      for (const side of [-1, 1] as const) {
        const tx = side * FOOTPATH_TOTEM_X;
        tmMats.push(compose(tx, y0, z));
        // Double-sided transit map screen facing road runners & pedestrians
        tmScreens.push(compose(tx - side * 0.098, y0 + 1.48, z, 0, side === -1 ? Math.PI / 2 : -Math.PI / 2, 0));
        tmScreens.push(compose(tx + side * 0.098, y0 + 1.48, z, 0, side === -1 ? -Math.PI / 2 : Math.PI / 2, 0));
      }
    }

    const addPart = (im: THREE.InstancedMesh | null) => {
      if (im) group.add(im);
    };

    // Streetlights + pools + cones (merged per material -> 6 draw calls instead of 10!)
    addPart(makeInstanced(lampCastIronGeo, castIronMat, lampRoots, undefined, false, receiveShadow));
    addPart(makeInstanced(lampPoleGeo, poleMetalMat, lampRoots, undefined, false, receiveShadow));
    addPart(makeInstanced(lampSteelGeo, brushedSteelMat, lampRoots, undefined, false, false));
    addPart(makeInstanced(lampLensGeo, lampLensMat, lampRoots, undefined, false, false));
    addPart(makeInstanced(lampPoolGeo, lampGlowPoolMat, lampPools, undefined, false, false));
    addPart(makeInstanced(lampConeGeo, lampConeMat, lampCones, undefined, false, false));

    // Pedestrian Bollard Lights
    addPart(makeInstanced(bLightTrimGeo, castIronMat, bLightMats, undefined, false, false));
    addPart(makeInstanced(bLightBodyGeo, poleMetalMat, bLightMats, undefined, false, false));
    addPart(makeInstanced(bLightLedGeo, bollardLedMat, bLightMats, undefined, false, false));

    // Bistro Cafe Tables, Cups, Chairs & Umbrellas (merged!)
    addPart(makeInstanced(tblBaseGeo, castIronMat, tblMats, undefined, false, receiveShadow));
    addPart(makeInstanced(tblTopGeo, marbleTableMat, tblMats, undefined, false, receiveShadow));
    addPart(makeInstanced(tblRimGeo, brushedSteelMat, tblMats, undefined, false, false));
    addPart(makeInstanced(cupGeo, cupCeramicMat, cupMats, undefined, false, false));

    addPart(makeInstanced(chWoodGeo, warmOakMat, chairSeats, undefined, false, receiveShadow));
    addPart(makeInstanced(chIronGeo, castIronMat, chairSeats, undefined, false, receiveShadow));

    addPart(makeInstanced(umbBaseGeo, castIronMat, umbMats, undefined, false, false));
    addPart(makeInstanced(umbSteelGeo, brushedSteelMat, umbMats, undefined, false, false));
    addPart(makeInstanced(umbCanopyGeo, umbrellaCanvasMat, umbMats, umbCols, false, receiveShadow));

    // Oak Benches, Concrete Planters & Bins
    addPart(makeInstanced(bnSeatSlatGeo, warmOakMat, bnSeatMats, undefined, false, receiveShadow));
    addPart(makeInstanced(bnBackSlatGeo, warmOakMat, bnBackMats, undefined, false, receiveShadow));
    addPart(makeInstanced(bnFrameLegGeo, castIronMat, bnLegMats, undefined, false, false));
    addPart(makeInstanced(bnArmGeo, castIronMat, bnArmMats, undefined, false, false));

    addPart(makeInstanced(plConcreteGeo, concreteMat, plMats, undefined, false, receiveShadow));
    addPart(makeInstanced(plSoilGeo, darkSoilMat, plMats, undefined, false, false));
    addPart(makeInstanced(plShrubGeo, foliageMat, plShrubMats, plShrubCols, false, receiveShadow));

    addPart(makeInstanced(binBodyGeo, brushedSteelMat, binMats, undefined, false, false));
    addPart(makeInstanced(binTopGeo, castIronMat, binMats, undefined, false, false));

    // Safety Curb Bollards
    addPart(makeInstanced(cBolGeo, poleMetalMat, cBolMats, undefined, false, false));
    addPart(makeInstanced(cBolBandGeo, amberReflectorMat, cBolMats, undefined, false, false));

    // Transit Timetable Totems
    addPart(makeInstanced(tmBaseGeo, concreteMat, tmMats, undefined, false, false));
    addPart(makeInstanced(tmBodyGeo, poleMetalMat, tmMats, undefined, false, false));
    addPart(makeInstanced(tmRoofGeo, brushedSteelMat, tmMats, undefined, false, false));
    addPart(makeInstanced(tmScreenGeo, totemScreenMat, tmScreens, undefined, false, false));

    // Turn/Intersection Red Traffic Lights (left & right properly wound outward meshes)
    addPart(makeInstanced(sigPoleGeo, poleMetalMat, sigRootsL, undefined, false, receiveShadow));
    addPart(makeInstanced(sigHousingGeo, signalHousingMat, sigRootsL, undefined, false, false));
    addPart(makeInstanced(sigBackplateGeo, signalBackplateMat, sigRootsL, undefined, false, false));
    addPart(makeInstanced(sigRedLensGeo, trafficRedLensMat, sigRootsL, undefined, false, false));
    addPart(makeInstanced(sigAmberLensGeo, trafficAmberOffMat, sigRootsL, undefined, false, false));
    addPart(makeInstanced(sigGreenLensGeo, trafficGreenOffMat, sigRootsL, undefined, false, false));
    addPart(makeInstanced(sigRedHaloGeo, trafficRedHaloMat, sigRootsL, undefined, false, false));

    addPart(makeInstanced(sigPoleGeoR, poleMetalMat, sigRootsR, undefined, false, receiveShadow));
    addPart(makeInstanced(sigHousingGeoR, signalHousingMat, sigRootsR, undefined, false, false));
    addPart(makeInstanced(sigBackplateGeoR, signalBackplateMat, sigRootsR, undefined, false, false));
    addPart(makeInstanced(sigRedLensGeoR, trafficRedLensMat, sigRootsR, undefined, false, false));
    addPart(makeInstanced(sigAmberLensGeoR, trafficAmberOffMat, sigRootsR, undefined, false, false));
    addPart(makeInstanced(sigGreenLensGeoR, trafficGreenOffMat, sigRootsR, undefined, false, false));
    addPart(makeInstanced(sigRedHaloGeoR, trafficRedHaloMat, sigRootsR, undefined, false, false));

    addPart(makeInstanced(sigRedPoolGeo, trafficRedPoolMat, sigPools, undefined, false, false));

    if (trackStats) {
      totalSummary = {
        lampCount: lampRoots.length,
        trafficSignalCount: sigRootsL.length + sigRootsR.length,
        bollardLightCount: bLightMats.length,
        cafeTableCount: tblMats.length,
        chairCount: chairSeats.length,
        umbrellaCount: umbMats.length,
        benchCount: layout.furnitureBayZs.length * 2,
        planterCount: plMats.length,
        trashBinCount: binMats.length,
        curbBollardCount: cBolMats.length,
        transitTotemCount: tmMats.length,
      };
    }

    return group;
  };

  const corridorTemplate = buildSpan(
    'cityStreetPropsCorridor',
    CITY_CORRIDOR_LOCAL_MIN_Z,
    CITY_CORRIDOR_LOCAL_MAX_Z,
    true,
  );
  const startCapGroup = buildSpan('cityStreetPropsStartCap', CITY_CORRIDOR_LOCAL_MAX_Z, 91.0, false);

  return {
    corridorTemplate,
    startCapGroup,
    lampLensMat,
    lampGlowPoolMat,
    lampConeMat,
    bollardLedMat,
    totemScreenMat,
    trafficRedLensMat,
    trafficRedHaloMat,
    trafficRedPoolMat,
    weatherSurfaceMats,
    summary: totalSummary,
    createTileProps: (tileIndex: number) => {
      const clone = corridorTemplate.clone(true);
      clone.name = `cityStreetPropsTile_${tileIndex}`;
      clone.position.set(0, 0, -tileIndex * CITY_TILE_WORLD_LENGTH);
      return clone;
    },
    dispose: () => {
      for (const g of ownedGeos) g.dispose();
      for (const m of ownedMats) m.dispose();
      pbr.dispose();
    },
  };
}

/**
 * Dynamically adjusts LED road streetlamps, asphalt light pools, bollard lights,
 * transit timetable totems, and rain-wet PBR roughness sheen for Day, Evening, and Night.
 */
export function updateStreetPropsAtmosphere(
  rig: CityStreetPropsRig | null,
  weather: ActiveWeather,
  timeOfDay: ActiveTimeOfDay,
  blend = 1.0,
): void {
  if (!rig) return;
  const alpha = Math.max(0, Math.min(1, blend));
  const isNight = timeOfDay === 'night';
  const isEvening = timeOfDay === 'evening';
  const rainBoost = weather === 'storm' ? 1.35 : weather === 'rain' ? 1.18 : 1.0;
  const wetRoughFactor = weather === 'storm' ? 0.56 : weather === 'rain' ? 0.72 : 1.0;
  const wetEnvBoost = weather === 'storm' ? 1.32 : weather === 'rain' ? 1.18 : 1.0;

  const targetLensEmissive = (isNight ? 2.8 : isEvening ? 1.65 : 0.45) * rainBoost;
  const targetBollardEmissive = (isNight ? 1.85 : isEvening ? 1.15 : 0.35) * rainBoost;
  const targetPoolOpacity = Math.min(0.42, (isNight ? 0.27 : isEvening ? 0.14 : 0.03) * rainBoost);
  const targetConeOpacity = Math.min(0.08, (isNight ? 0.048 : isEvening ? 0.022 : 0.0) * rainBoost);
  const targetTotemEmissive = isNight ? 1.25 : isEvening ? 0.92 : 0.52;
  const targetTrafficRedEmissive = (isNight ? 3.8 : isEvening ? 4.2 : 3.4) * (weather === 'storm' ? 1.15 : 1.0);
  const targetTrafficRedHalo = isNight ? 0.72 : isEvening ? 0.62 : 0.44;
  const targetTrafficRedPool = (isNight ? 0.24 : isEvening ? 0.14 : 0.04) * rainBoost;

  const firstSurf = rig.weatherSurfaceMats[0];
  const targetFirstRough = firstSurf ? (firstSurf.userData.baseRoughness ?? 1.0) * wetRoughFactor : 1.0;
  if (
    alpha < 1.0 &&
    Math.abs(targetLensEmissive - rig.lampLensMat.emissiveIntensity) < 0.004 &&
    Math.abs(targetBollardEmissive - rig.bollardLedMat.emissiveIntensity) < 0.004 &&
    Math.abs(targetPoolOpacity - rig.lampGlowPoolMat.opacity) < 0.003 &&
    Math.abs(targetConeOpacity - rig.lampConeMat.opacity) < 0.002 &&
    Math.abs(targetTotemEmissive - rig.totemScreenMat.emissiveIntensity) < 0.004 &&
    (!rig.trafficRedLensMat ||
      Math.abs(targetTrafficRedEmissive - rig.trafficRedLensMat.emissiveIntensity) < 0.01) &&
    (!firstSurf || Math.abs(targetFirstRough - firstSurf.roughness) < 0.005)
  ) {
    return;
  }

  rig.lampLensMat.emissiveIntensity += (targetLensEmissive - rig.lampLensMat.emissiveIntensity) * alpha;
  rig.bollardLedMat.emissiveIntensity +=
    (targetBollardEmissive - rig.bollardLedMat.emissiveIntensity) * alpha;
  rig.lampGlowPoolMat.opacity += (targetPoolOpacity - rig.lampGlowPoolMat.opacity) * alpha;
  rig.lampConeMat.opacity += (targetConeOpacity - rig.lampConeMat.opacity) * alpha;
  rig.totemScreenMat.emissiveIntensity +=
    (targetTotemEmissive - rig.totemScreenMat.emissiveIntensity) * alpha;
  if (rig.trafficRedLensMat) {
    rig.trafficRedLensMat.emissiveIntensity +=
      (targetTrafficRedEmissive - rig.trafficRedLensMat.emissiveIntensity) * alpha;
  }
  if (rig.trafficRedHaloMat) {
    rig.trafficRedHaloMat.opacity += (targetTrafficRedHalo - rig.trafficRedHaloMat.opacity) * alpha;
  }
  if (rig.trafficRedPoolMat) {
    rig.trafficRedPoolMat.opacity += (targetTrafficRedPool - rig.trafficRedPoolMat.opacity) * alpha;
  }

  for (const mat of rig.weatherSurfaceMats) {
    const baseR = mat.userData.baseRoughness ?? 1.0;
    const baseEnv = mat.userData.baseEnvMapIntensity ?? 1.0;
    mat.roughness += (baseR * wetRoughFactor - mat.roughness) * alpha;
    mat.envMapIntensity += (baseEnv * wetEnvBoost - mat.envMapIntensity) * alpha;
  }
}
