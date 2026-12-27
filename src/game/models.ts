import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { ProceduralTextures } from './textures';
import type { HoverboardTrailConfig, PowerUpType } from './types';

export interface SharedAssets {
  busBodyMat: THREE.MeshPhysicalMaterial;
  busBodyMats: THREE.MeshPhysicalMaterial[];
  busShellMat: THREE.MeshPhysicalMaterial;
  busShellMats: THREE.MeshPhysicalMaterial[];
  busStripeMats: THREE.MeshPhysicalMaterial[];
  busRoofMat: THREE.MeshStandardMaterial;
  roadMat: THREE.MeshStandardMaterial;
  carPaintMats: THREE.MeshPhysicalMaterial[];
  bikePaintMats: THREE.MeshPhysicalMaterial[];
  hoverCarPaintMats: THREE.MeshPhysicalMaterial[];
  carGlassMat: THREE.MeshStandardMaterial;
  carGrilleMat: THREE.MeshStandardMaterial;
  carbonFiberMat: THREE.MeshStandardMaterial;
  licensePlateMat: THREE.MeshStandardMaterial;
  brakeCaliperMat: THREE.MeshStandardMaterial;
  tireRubberMat: THREE.MeshStandardMaterial;
  alloyRimMat: THREE.MeshStandardMaterial;
  headlightMat: THREE.MeshStandardMaterial;
  taillightMat: THREE.MeshStandardMaterial;
  bogieMat: THREE.MeshStandardMaterial;
  concreteMat: THREE.MeshStandardMaterial;
  sidewalkMat: THREE.MeshStandardMaterial;
  darkTrimMat: THREE.MeshStandardMaterial;
  hazardMat: THREE.MeshStandardMaterial;
  steelMat: THREE.MeshStandardMaterial;
  neonCyanMat: THREE.MeshStandardMaterial;
  neonAmberMat: THREE.MeshStandardMaterial;
  neonMagentaMat: THREE.MeshStandardMaterial;
  neonEmeraldMat: THREE.MeshStandardMaterial;
  neonSignMats: THREE.MeshStandardMaterial[];
  sectorBillboardMat: THREE.MeshBasicMaterial;
  lcdLoadingMat: THREE.MeshBasicMaterial;
  lcdIntroMat: THREE.MeshBasicMaterial;
  lcdLeaderboardMat: THREE.MeshBasicMaterial;
  apexArenaBillboardMat: THREE.MeshBasicMaterial;
  holoStreetSignMat: THREE.MeshBasicMaterial;
  monorailDigitalMat: THREE.MeshStandardMaterial;
  monorailHullMat: THREE.MeshStandardMaterial;
  monorailMaglevMat: THREE.MeshStandardMaterial;
  coinRimMat: THREE.MeshStandardMaterial;
  coinCoreMat: THREE.MeshStandardMaterial;
  glassTowerMat: THREE.MeshStandardMaterial;
  glassTowerMats: THREE.MeshStandardMaterial[];
  concreteTowerMat: THREE.MeshStandardMaterial;
  classicBuildingMats: THREE.MeshStandardMaterial[];
  podiumMats: THREE.MeshStandardMaterial[];
  highwaySignMat: THREE.MeshStandardMaterial;
  classicAwningMats: THREE.MeshStandardMaterial[];
  flowerBloomMats: THREE.MeshStandardMaterial[];
  terracottaMat: THREE.MeshStandardMaterial;
  creamTrimMat: THREE.MeshStandardMaterial;
  rotorBlurMat: THREE.MeshBasicMaterial;
  celestialGlowTex: THREE.CanvasTexture;
  starSpriteTex: THREE.CanvasTexture;
  skinMat: THREE.MeshStandardMaterial;
  nailMat: THREE.MeshStandardMaterial;
  sleeveMat: THREE.MeshStandardMaterial;
  watchFaceMat: THREE.MeshStandardMaterial;
  robotArmorMat: THREE.MeshStandardMaterial;
  robotFrameMat: THREE.MeshStandardMaterial;
  robotChromeMat: THREE.MeshStandardMaterial;
  moonMat: THREE.MeshBasicMaterial;
  treeBarkMat: THREE.MeshStandardMaterial;
  treeSoilMat: THREE.MeshStandardMaterial;
  treeFoliagePalettes: Array<{
    base: THREE.MeshStandardMaterial;
    highlight: THREE.MeshStandardMaterial;
  }>;
  cloudMat: THREE.MeshStandardMaterial;
  cloudShadowMat: THREE.MeshStandardMaterial;
  shadowMat: THREE.MeshBasicMaterial;
  runicMat: THREE.MeshStandardMaterial;
  cafeUmbrellaMat: THREE.MeshStandardMaterial;
  benchWoodMat: THREE.MeshStandardMaterial;
  hydrantRedMat: THREE.MeshStandardMaterial;
  safetyOrangeMat: THREE.MeshStandardMaterial;
  copperCoilMat: THREE.MeshStandardMaterial;
  dustbinGreenMat: THREE.MeshStandardMaterial;
  vendingGlowMat: THREE.MeshStandardMaterial;
  plasmaJetMat: THREE.MeshBasicMaterial;
  magnetBodyMat: THREE.MeshStandardMaterial;
  multiplierCoreMat: THREE.MeshStandardMaterial;
  hoverSkillMat: THREE.MeshStandardMaterial;
  nitroCoreMat: THREE.MeshStandardMaterial;
  nitroShellMat: THREE.MeshStandardMaterial;
  holoKioskMat: THREE.MeshBasicMaterial;
  digitalBinMat: THREE.MeshStandardMaterial;
  shadowGeo: THREE.PlaneGeometry;
  coinRimGeo: THREE.TorusGeometry;
  coinDiscGeo: THREE.CylinderGeometry;
  coinEmblemGeo: THREE.OctahedronGeometry;
  coinMetalGeo: THREE.BufferGeometry;
  carBodyGeo: THREE.ExtrudeGeometry;
  sedanCabinGeo: THREE.ExtrudeGeometry;
  suvCabinGeo: THREE.ExtrudeGeometry;
  coachBodyGeo: THREE.ExtrudeGeometry;
  wBeamRailGeo: THREE.ExtrudeGeometry;
  hoverCarBodyGeo: THREE.ExtrudeGeometry;
  bikeBodyGeo: THREE.ExtrudeGeometry;
}

function createModernCarBodyGeometry(): THREE.ExtrudeGeometry {
  // Lower sculpted automotive hull up to beltline shoulder (X = length, Y = height)
  // Separating the lower fenders/hood/beltline from the inward-tapered upper greenhouse creates authentic car stance & tumblehome.
  // After rotateY(+PI/2), local -X maps to oncoming +Z (front nose toward the player).
  const shape = new THREE.Shape();
  shape.moveTo(-2.22, 0.28); // front splitter lip
  shape.lineTo(-2.26, 0.54); // front bumper fascia
  shape.lineTo(-2.12, 0.78); // nose crest
  shape.lineTo(-1.02, 0.96); // sculpted hood to windshield cowl
  shape.lineTo(-0.42, 1.01); // front beltline shoulder
  shape.lineTo(1.16, 1.02); // rear quarter haunch shoulder
  shape.lineTo(2.14, 0.97); // sculpted rear trunk deck
  shape.lineTo(2.24, 0.44); // rear bumper
  shape.lineTo(2.10, 0.28); // rear diffuser exit

  // Rear wheel-arch cutout (centered around X = +1.34 -> Z = -1.34)
  shape.lineTo(1.80, 0.28);
  shape.absarc(1.34, 0.35, 0.45, 0.08, Math.PI - 0.08, false);
  shape.lineTo(0.88, 0.28);

  // Rocker panel / side sill between axles
  shape.lineTo(-0.90, 0.28);

  // Front wheel-arch cutout (centered around X = -1.36 -> Z = +1.36)
  shape.absarc(-1.36, 0.35, 0.45, 0.08, Math.PI - 0.08, false);
  shape.lineTo(-1.82, 0.28);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.66,
    bevelEnabled: true,
    bevelSize: 0.085,
    bevelThickness: 0.085,
    bevelSegments: 4,
  });
  // Center along Z then rotate +90 deg Y so aerodynamic hood/nose face oncoming +Z toward the runner
  geo.translate(0, 0, -0.83);
  geo.rotateY(Math.PI / 2);
  return geo;
}

function createCarGreenhouseGeometry(isSuv: boolean): THREE.ExtrudeGeometry {
  // Continuous inward-tapered tumblehome greenhouse glass core (eliminates A/C-pillar corner gaps)
  const shape = new THREE.Shape();
  if (isSuv) {
    shape.moveTo(-0.98, 1.00);
    shape.lineTo(-0.34, 1.66);
    shape.lineTo(1.56, 1.66);
    shape.lineTo(2.04, 1.02);
  } else {
    shape.moveTo(-0.98, 1.00);
    shape.lineTo(-0.32, 1.46);
    shape.lineTo(0.76, 1.46);
    shape.lineTo(1.56, 1.00);
  }
  shape.closePath();

  const halfW = isSuv ? 0.82 : 0.80;
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: halfW * 2,
    bevelEnabled: false,
    curveSegments: 1,
  });
  geo.translate(0, 0, -halfW);
  geo.rotateY(Math.PI / 2);

  // Taper width inward smoothly from beltline (y=1.00) to roof crest for authentic automotive tumblehome
  const pos = geo.attributes.position;
  const topY = isSuv ? 1.66 : 1.46;
  const taperRatio = isSuv ? 0.16 : 0.20;
  for (let i = 0; i < pos.count; i++) {
    const py = pos.getY(i);
    const t = Math.max(0, Math.min(1, (py - 1.0) / (topY - 1.0)));
    pos.setX(i, pos.getX(i) * (1.0 - t * taperRatio));
  }
  geo.computeVertexNormals();
  return geo;
}

function createCoachBodyGeometry(): THREE.ExtrudeGeometry {
  // Aerodynamic Metropolitan Express Coach hull with sloped panoramic windshield nose, curved brow,
  // and 3 genuine carved wheel-arch cutouts (front steer Z=+4.1, rear drive Z=-2.6, rear tag Z=-4.4).
  // After rotateY(+PI/2), local -X maps to oncoming +Z (front of coach).
  const shape = new THREE.Shape();
  shape.moveTo(-6.10, 0.42); // front bumper chin
  shape.lineTo(-6.18, 0.92); // lower front grille fascia
  shape.lineTo(-6.14, 1.32); // sculpted nose brow
  shape.lineTo(-5.90, 2.52); // raked panoramic windshield plane
  shape.lineTo(-5.66, 2.86); // curved aerodynamic roof brow
  shape.lineTo(-5.22, 2.96); // roof leading crest
  shape.lineTo(5.88, 2.96); // roof length
  shape.lineTo(6.14, 2.84); // rear roof spoiler bevel
  shape.lineTo(6.16, 0.48); // rear engine bay bulkhead
  shape.lineTo(5.96, 0.38); // rear diffuser undertray

  // Rear tag axle wheel-arch cutout (wz = -4.4 -> X = +4.4)
  shape.lineTo(4.94, 0.38);
  shape.absarc(4.4, 0.44, 0.52, 0.08, Math.PI - 0.08, false);
  shape.lineTo(3.86, 0.38);

  // Rear drive axle wheel-arch cutout (wz = -2.6 -> X = +2.6)
  shape.lineTo(3.14, 0.38);
  shape.absarc(2.6, 0.44, 0.52, 0.08, Math.PI - 0.08, false);
  shape.lineTo(2.06, 0.38);

  // Underfloor baggage bay sill between rear drive & front steer axles
  shape.lineTo(-3.56, 0.38);

  // Front steer axle wheel-arch cutout (wz = +4.1 -> X = -4.1)
  shape.absarc(-4.1, 0.44, 0.52, 0.08, Math.PI - 0.08, false);
  shape.lineTo(-4.64, 0.38);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 2.18,
    bevelEnabled: true,
    bevelSize: 0.09,
    bevelThickness: 0.09,
    bevelSegments: 3,
  });
  geo.translate(0, 0, -1.09);
  geo.rotateY(Math.PI / 2);
  return geo;
}

function createWBeamRailGeometry(): THREE.ExtrudeGeometry {
  // Authentic corrugated highway W-beam guardrail cross-section extruded 1 unit along Z (scaled to segmentLength)
  const wShape = new THREE.Shape();
  wShape.moveTo(0.0, -0.155);
  wShape.lineTo(0.055, -0.115);
  wShape.lineTo(0.055, -0.045);
  wShape.lineTo(-0.015, 0.0); // central corrugation trough
  wShape.lineTo(0.055, 0.045);
  wShape.lineTo(0.055, 0.115);
  wShape.lineTo(0.0, 0.155);
  wShape.lineTo(-0.025, 0.14);
  wShape.lineTo(0.028, 0.10);
  wShape.lineTo(0.028, 0.05);
  wShape.lineTo(-0.042, 0.0);
  wShape.lineTo(0.028, -0.05);
  wShape.lineTo(0.028, -0.10);
  wShape.lineTo(-0.025, -0.14);
  wShape.closePath();

  const geo = new THREE.ExtrudeGeometry(wShape, {
    depth: 1.0,
    steps: 16,
    bevelEnabled: false,
    curveSegments: 1,
  });
  geo.translate(0, 0, -0.5);
  return geo;
}



function createModernHoverCarBodyGeometry(): THREE.ExtrudeGeometry {
  // Sleek wedge hyper-aero flying car fuselage (X = length, Y = height)
  const shape = new THREE.Shape();
  shape.moveTo(-2.18, 0.36); // razor front splitter nose
  shape.lineTo(-2.22, 0.56); // aerodynamic front lip
  shape.lineTo(-1.82, 0.78); // low hood slope
  shape.lineTo(-0.78, 0.94); // canopy front cowl
  shape.lineTo(0.05, 1.32); // sleek canopy peak
  shape.lineTo(1.22, 1.12); // fastback aero deck
  shape.lineTo(2.08, 0.92); // twin-tail rear deck
  shape.lineTo(2.2, 0.54); // rear thruster diffuser
  shape.lineTo(1.86, 0.36); // underbelly venturi
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.62,
    bevelEnabled: true,
    bevelSize: 0.09,
    bevelThickness: 0.09,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.81);
  geo.rotateY(Math.PI / 2);
  return geo;
}

function createCyberBikeBodyGeometry(): THREE.ExtrudeGeometry {
  // Sculpted MotoGP / SuperSport aerodynamic fairing silhouette (X = length, Y = height)
  const shape = new THREE.Shape();
  shape.moveTo(-1.42, 0.58); // razor nose beak tip
  shape.quadraticCurveTo(-1.40, 0.78, -1.24, 0.90); // swept ram-air nose cowl
  shape.quadraticCurveTo(-1.02, 1.03, -0.82, 1.06); // upper headlight fairing crown
  shape.quadraticCurveTo(-0.62, 1.13, -0.44, 1.10); // high sculpted fuel tank crest
  shape.quadraticCurveTo(-0.22, 1.05, -0.08, 0.87); // knee-tuck tank cutout slope
  shape.quadraticCurveTo(0.08, 0.79, 0.28, 0.82); // dipped rider Alcantara saddle
  shape.quadraticCurveTo(0.56, 0.90, 0.84, 1.05); // aggressive upswept tail subframe
  shape.quadraticCurveTo(1.14, 1.10, 1.38, 1.02); // floating aero split-tail wingtip
  shape.lineTo(1.26, 0.84); // tail underside undercut
  shape.quadraticCurveTo(1.06, 0.70, 0.84, 0.62); // rear wheel clearance arch
  shape.lineTo(0.46, 0.42); // lower rear fairing sweep
  shape.quadraticCurveTo(0.18, 0.34, -0.20, 0.33); // sculpted race belly pan
  shape.quadraticCurveTo(-0.64, 0.34, -0.94, 0.39); // lower fairing chin keel
  shape.quadraticCurveTo(-1.22, 0.44, -1.42, 0.58); // front splitter return
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.46,
    bevelEnabled: true,
    bevelSize: 0.068,
    bevelThickness: 0.068,
    bevelSegments: 4,
    curveSegments: 14,
  });
  geo.translate(0, 0, -0.23);
  geo.rotateY(Math.PI / 2);
  return geo;
}

export function createSharedAssets(textures: ProceduralTextures): SharedAssets {
  // Authentic Real-World Showroom Automotive Metallic & Pearl Clearcoat Paints (Cars)
  const carPaintColors = [
    0xf2f5f9, // Glacier Pearl White
    0x161b24, // Obsidian Metallic Black
    0x9aa4b2, // Titanium Liquid Silver
    0x525c6b, // Nardo Slate Grey
    0x0e3b7e, // Midnight Sapphire Blue
    0x9b111e, // Rosso Scuderia Metallic Red
    0x0f5132, // British Racing Emerald
    0x1c69d4, // Alpine Estoril Blue
    0x8c5a32, // Burnt Copper Bronze
    0xc5a880, // Champagne Quartz Metallic
    0x164e63, // Deep Petrol Teal
    0x6b1d34, // Burgundy Bordeaux Pearl
  ];
  const carPaintMats = carPaintColors.map(
    (hex) =>
      new THREE.MeshPhysicalMaterial({
        color: hex,
        roughness: 0.14,
        metalness: 0.68,
        clearcoat: 1.0,
        clearcoatRoughness: 0.02,
        reflectivity: 1.0,
        envMapIntensity: 2.25,
      }),
  );

  // Authentic SuperSport Factory Racing Liveries (Motorcycles / Bikes)
  const bikePaintColors = [
    0xb91c1c, // Ducati Rosso Corsa
    0x1d4ed8, // Yamaha Racing Blue
    0x15803d, // Kawasaki Lime Emerald
    0xf3f6fa, // BMW Alpine White
    0x2d3748, // Aprilia Matte Graphite
    0xd9531e, // KTM Racing Orange
    0x9aa5b1, // Suzuki Ice Silver
    0x181c24, // Carbon Stealth Black
  ];
  const bikePaintMats = bikePaintColors.map(
    (hex) =>
      new THREE.MeshPhysicalMaterial({
        color: hex,
        roughness: 0.15,
        metalness: 0.64,
        clearcoat: 1.0,
        clearcoatRoughness: 0.022,
        reflectivity: 1.0,
        envMapIntensity: 2.2,
      }),
  );

  // Aerospace eVTOL Hypercar Metallic Finishes for Realistic Flying Cars
  const hoverCarColors = [
    0xe8eef5, // Liquid Platinum
    0x8e99a6, // Porsche GT Silver
    0x0e4f3c, // Aston Racing Green
    0x0c3c78, // Bugatti Atlantic Blue
    0xb84a1b, // McLaren Volcano Copper
    0xa61c28, // Ferrari Chiaro Red
    0x374151, // Stealth Gunmetal
    0xf4f7fb, // Pearl Ice White
  ];
  const hoverCarPaintMats = hoverCarColors.map(
    (hex) =>
      new THREE.MeshPhysicalMaterial({
        color: hex,
        roughness: 0.13,
        metalness: 0.72,
        clearcoat: 1.0,
        clearcoatRoughness: 0.018,
        reflectivity: 1.0,
        envMapIntensity: 2.35,
      }),
  );

  // International Express Coach & Metro Transit Full-Body Liveries (shell + soft-tinted cladding + express stripe)
  const busLiveries: Array<{
    shell: number;
    sideTint: number;
    stripe: number;
    stripeEmissive: number;
  }> = [
    { shell: 0xeef3f8, sideTint: 0xf4f8fc, stripe: 0x0b5cab, stripeEmissive: 0x07407a }, // Pearl Arctic White + Cobalt
    { shell: 0x162b4a, sideTint: 0xaabed8, stripe: 0xc8a24a, stripeEmissive: 0x7c5f1f }, // Executive Navy + Champagne Gold
    { shell: 0x9e1b26, sideTint: 0xe8b6ba, stripe: 0xd8dee6, stripeEmissive: 0x475569 }, // Swiss Crimson + Brushed Silver
    { shell: 0x144d38, sideTint: 0xacd0c2, stripe: 0xe2e8f0, stripeEmissive: 0x334155 }, // Forest Emerald + Platinum
    { shell: 0x3b4654, sideTint: 0xbac3cf, stripe: 0x0ea5e9, stripeEmissive: 0x0369a1 }, // Graphite Titanium + Sky Cyan
    { shell: 0x8f6b47, sideTint: 0xdfd0be, stripe: 0x1e293b, stripeEmissive: 0x0f172a }, // Champagne Bronze + Obsidian
    { shell: 0x9a4626, sideTint: 0xe4bfa9, stripe: 0xf5f0e6, stripeEmissive: 0x57534e }, // Terracotta Transit + Ivory
    { shell: 0x123663, sideTint: 0xa8c0dc, stripe: 0x94a3b8, stripeEmissive: 0x334155 }, // Midnight Sapphire + Chrome
  ];
  const busShellMats = busLiveries.map(
    (l) =>
      new THREE.MeshPhysicalMaterial({
        color: l.shell,
        roughness: 0.16,
        metalness: 0.68,
        clearcoat: 1.0,
        clearcoatRoughness: 0.024,
        reflectivity: 1.0,
        envMapIntensity: 2.25,
      }),
  );
  const busBodyMats = busLiveries.map(
    (l) =>
      new THREE.MeshPhysicalMaterial({
        color: l.sideTint,
        map: textures.busSide,
        bumpMap: textures.busSideBump,
        bumpScale: 0.018,
        roughnessMap: textures.busSideRoughness,
        roughness: 0.56,
        metalness: 0.34,
        clearcoat: 0.90,
        clearcoatRoughness: 0.028,
        reflectivity: 0.95,
        envMapIntensity: 1.68,
      }),
  );
  const busStripeMats = busLiveries.map(
    (l) =>
      new THREE.MeshPhysicalMaterial({
        color: l.stripe,
        emissive: l.stripeEmissive,
        emissiveIntensity: 0.22,
        metalness: 0.66,
        roughness: 0.14,
        clearcoat: 1.0,
        clearcoatRoughness: 0.024,
        envMapIntensity: 1.95,
      }),
  );

  // Realistic sunlit European/Metropolitan brick, limestone, sandstone, copper & slate facades
  const classicBuildingHexes = [
    0xb57258, // Sunlit Terracotta Masonry
    0x945247, // Warm Heritage Red Brick
    0x4d7e76, // Aged Verdigris Architectural Copper
    0xcbc0aa, // Honed Limestone Travertine
    0x4f6885, // Metropolitan Architectural Slate
    0xc09b6c, // Warm Roman Ochre Stone
    0x668070, // Natural Sage Limestone
    0x786878, // Brushed Dusk Granite
  ];
  const classicBuildingMats = classicBuildingHexes.map(
    (hex) =>
      new THREE.MeshStandardMaterial({
        color: hex,
        map: textures.buildingConcrete,
        bumpMap: textures.buildingConcreteBump,
        bumpScale: 0.36,
        roughnessMap: textures.buildingConcreteRoughness,
        emissive: 0xffe8c2,
        emissiveMap: textures.buildingConcrete,
        emissiveIntensity: 0.015,
        roughness: 0.84,
        metalness: 0.08,
        envMapIntensity: 0.72,
      }),
  );

  // Authentic Human-Scale Street-Level Granite / Limestone Building Podiums (grounded architectural bounce)
  const podiumHexes = [
    0xd6cfc2, // Honed Limestone Travertine
    0xa5aeb9, // Architectural Granite
    0x7e776f, // Warm Basalt Ashlar
    0xc4ac92, // Sunlit Roman Sandstone
  ];
  const podiumMats = podiumHexes.map(
    (hex) =>
      new THREE.MeshStandardMaterial({
        color: hex,
        map: textures.podiumFacade,
        bumpMap: textures.podiumFacadeBump,
        bumpScale: 0.24,
        roughnessMap: textures.podiumFacadeRoughness,
        emissive: 0xffdfa8,
        emissiveMap: textures.podiumFacade,
        emissiveIntensity: 0.012,
        roughness: 0.80,
        metalness: 0.10,
        envMapIntensity: 0.68,
      }),
  );

  const highwaySignMat = new THREE.MeshStandardMaterial({
    color: 0x90b9a3,
    map: textures.highwaySign,
    emissive: 0x059669,
    emissiveMap: textures.highwaySign,
    emissiveIntensity: 0.08,
    roughness: 0.72,
    metalness: 0.04,
  });

  const classicAwningMats = [0xb3262e, 0x1b5299, 0x226e4e, 0xc97b1e, 0x6e326d].map(
    (hex) =>
      new THREE.MeshStandardMaterial({
        color: hex,
        map: textures.classicAwning,
        roughness: 0.76,
        metalness: 0.04,
      }),
  );

  const flowerBloomMats = [0x8c343c, 0xa8764c, 0x7e425e, 0x5c476e].map(
    (hex) =>
      new THREE.MeshStandardMaterial({
        color: hex,
        roughness: 0.9,
        metalness: 0.0,
      }),
  );

  return {
    busBodyMat: new THREE.MeshPhysicalMaterial({
      color: 0xf4f8fc,
      map: textures.busSide,
      bumpMap: textures.busSideBump,
      bumpScale: 0.018,
      roughnessMap: textures.busSideRoughness,
      roughness: 0.56,
      metalness: 0.34,
      clearcoat: 0.90,
      clearcoatRoughness: 0.028,
      reflectivity: 0.95,
      envMapIntensity: 1.68,
    }),
    busBodyMats,
    busShellMat: new THREE.MeshPhysicalMaterial({
      color: 0xdbe4ee,
      roughness: 0.16,
      metalness: 0.70,
      clearcoat: 1.0,
      clearcoatRoughness: 0.024,
      reflectivity: 1.0,
      envMapIntensity: 2.25,
    }),
    busShellMats,
    busStripeMats,
    busRoofMat: new THREE.MeshStandardMaterial({
      color: 0x9aa4b2,
      roughness: 0.44,
      metalness: 0.46,
      envMapIntensity: 1.38,
    }),
    roadMat: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.roadAlbedo,
      bumpMap: textures.roadBump,
      bumpScale: 0.18,
      roughnessMap: textures.roadRoughness,
      roughness: 0.92,
      metalness: 0.04,
      envMapIntensity: 0.52,
    }),
    carPaintMats,
    bikePaintMats,
    hoverCarPaintMats,
    carGlassMat: new THREE.MeshPhysicalMaterial({
      color: 0x02060e,
      roughness: 0.015,
      metalness: 0.97,
      clearcoat: 1.0,
      clearcoatRoughness: 0.01,
      envMapIntensity: 2.9,
    }),
    carGrilleMat: new THREE.MeshStandardMaterial({
      color: 0x0c1322,
      roughness: 0.52,
      metalness: 0.54,
    }),
    carbonFiberMat: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.carbonWeave,
      roughness: 0.18,
      metalness: 0.62,
      envMapIntensity: 1.65,
    }),
    licensePlateMat: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.licensePlate,
      emissive: 0xe2e8f0,
      emissiveMap: textures.licensePlate,
      emissiveIntensity: 0.18,
      roughness: 0.22,
      metalness: 0.45,
    }),
    brakeCaliperMat: new THREE.MeshStandardMaterial({
      color: 0xe11d48,
      roughness: 0.2,
      metalness: 0.72,
      envMapIntensity: 1.45,
    }),
    tireRubberMat: new THREE.MeshStandardMaterial({
      color: 0x0f1217,
      roughness: 0.80,
      metalness: 0.08,
    }),
    alloyRimMat: new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.08,
      metalness: 0.98,
      envMapIntensity: 2.25,
    }),
    headlightMat: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xf5f9ff,
      emissiveIntensity: 2.65,
      roughness: 0.06,
    }),
    taillightMat: new THREE.MeshStandardMaterial({
      color: 0xd91b3a,
      emissive: 0xf43f5e,
      emissiveIntensity: 2.15,
      roughness: 0.1,
    }),
    bogieMat: new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.85,
      metalness: 0.3,
    }),
    concreteMat: new THREE.MeshStandardMaterial({
      color: 0x838b96,
      roughness: 0.84,
      metalness: 0.06,
      envMapIntensity: 0.65,
    }),
    sidewalkMat: new THREE.MeshStandardMaterial({
      color: 0xa2aab4,
      map: textures.sidewalkAlbedo,
      bumpMap: textures.sidewalkBump,
      bumpScale: 0.15,
      roughness: 0.78,
      metalness: 0.06,
      envMapIntensity: 0.75,
    }),
    darkTrimMat: new THREE.MeshStandardMaterial({
      color: 0x1a202c,
      roughness: 0.48,
      metalness: 0.56,
    }),
    hazardMat: new THREE.MeshStandardMaterial({
      color: 0xd8dee6,
      map: textures.hazardStripe,
      emissive: 0xd97706,
      emissiveMap: textures.hazardStripe,
      emissiveIntensity: 0.04,
      roughness: 0.38,
      metalness: 0.32,
      envMapIntensity: 1.15,
    }),
    steelMat: new THREE.MeshStandardMaterial({
      color: 0x5c6673,
      roughness: 0.48,
      metalness: 0.72,
      envMapIntensity: 0.78,
    }),
    neonCyanMat: new THREE.MeshStandardMaterial({
      color: 0x1e8bb8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.42,
      roughness: 0.18,
      metalness: 0.44,
    }),
    neonAmberMat: new THREE.MeshStandardMaterial({
      color: 0xd98720,
      emissive: 0xb45309,
      emissiveIntensity: 0.48,
      roughness: 0.18,
      metalness: 0.42,
    }),
    neonMagentaMat: new THREE.MeshStandardMaterial({
      color: 0xb93852,
      emissive: 0x9f1239,
      emissiveIntensity: 0.40,
      roughness: 0.20,
      metalness: 0.40,
    }),
    neonEmeraldMat: new THREE.MeshStandardMaterial({
      color: 0x0e9f6e,
      emissive: 0x047857,
      emissiveIntensity: 0.40,
      roughness: 0.18,
      metalness: 0.42,
    }),
    neonSignMats: textures.neonSigns.map(
      (tex) =>
        new THREE.MeshStandardMaterial({
          color: 0xedf2f7,
          map: tex,
          emissive: 0xf1f5f9,
          emissiveMap: tex,
          emissiveIntensity: 0.74,
          roughness: 0.34,
        }),
    ),
    sectorBillboardMat: new THREE.MeshBasicMaterial({
      map: textures.sectorBillboard,
      toneMapped: false,
    }),
    lcdLoadingMat: new THREE.MeshBasicMaterial({
      map: textures.lcdLoading,
      toneMapped: false,
    }),
    lcdIntroMat: new THREE.MeshBasicMaterial({
      map: textures.lcdIntro,
      toneMapped: false,
    }),
    lcdLeaderboardMat: new THREE.MeshBasicMaterial({
      map: textures.lcdLeaderboard,
      toneMapped: false,
    }),
    apexArenaBillboardMat: new THREE.MeshBasicMaterial({
      map: textures.apexArenaBillboard,
      toneMapped: false,
    }),
    holoStreetSignMat: new THREE.MeshBasicMaterial({
      map: textures.holoStreetSign,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
    coinRimMat: new THREE.MeshStandardMaterial({
      color: 0xeec653,
      emissive: 0x7c4a00,
      emissiveIntensity: 0.08,
      roughness: 0.14,
      metalness: 0.99,
      envMapIntensity: 2.5,
    }),
    coinCoreMat: new THREE.MeshStandardMaterial({
      color: 0xcf9b1c,
      emissive: 0x5c3400,
      emissiveIntensity: 0.06,
      roughness: 0.22,
      metalness: 0.97,
      envMapIntensity: 2.25,
    }),
    glassTowerMat: new THREE.MeshPhysicalMaterial({
      color: 0xa2c6e6,
      map: textures.buildingGlass,
      bumpMap: textures.buildingGlassBump,
      bumpScale: 0.32,
      roughnessMap: textures.buildingGlassRoughness,
      emissive: 0xfff0d4,
      emissiveMap: textures.buildingGlass,
      emissiveIntensity: 0.18,
      roughness: 0.06,
      metalness: 0.90,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 2.55,
    }),
    glassTowerMats: [0x8eb8dc, 0x70b2a4, 0xcab08a, 0x7d9bc2, 0xb8c8d8, 0x5d82a3].map(
      (hex) =>
        new THREE.MeshPhysicalMaterial({
          color: hex,
          map: textures.buildingGlass,
          bumpMap: textures.buildingGlassBump,
          bumpScale: 0.32,
          roughnessMap: textures.buildingGlassRoughness,
          emissive: 0xfff0d4,
          emissiveMap: textures.buildingGlass,
          emissiveIntensity: 0.18,
          roughness: 0.06,
          metalness: 0.90,
          clearcoat: 1.0,
          clearcoatRoughness: 0.02,
          envMapIntensity: 2.52,
        }),
    ),
    concreteTowerMat: new THREE.MeshStandardMaterial({
      color: 0xdcd5c8,
      map: textures.buildingConcrete,
      bumpMap: textures.buildingConcreteBump,
      bumpScale: 0.36,
      roughnessMap: textures.buildingConcreteRoughness,
      emissive: 0xffe8ba,
      emissiveMap: textures.buildingConcrete,
      emissiveIntensity: 0.05,
      roughness: 0.74,
      metalness: 0.12,
      envMapIntensity: 1.24,
    }),
    classicBuildingMats,
    podiumMats,
    highwaySignMat,
    classicAwningMats,
    flowerBloomMats,
    monorailDigitalMat: new THREE.MeshStandardMaterial({
      color: 0xe6edf5,
      map: textures.monorailDigitalSide,
      emissive: 0xe6edf5,
      emissiveMap: textures.monorailDigitalSide,
      emissiveIntensity: 0.48,
      roughness: 0.24,
      metalness: 0.64,
    }),
    monorailHullMat: new THREE.MeshStandardMaterial({
      color: 0x1b2432,
      roughness: 0.2,
      metalness: 0.86,
      envMapIntensity: 1.5,
    }),
    monorailMaglevMat: new THREE.MeshStandardMaterial({
      color: 0x1e8bb8,
      emissive: 0x0369a1,
      emissiveIntensity: 0.42,
      roughness: 0.20,
      metalness: 0.52,
    }),
    terracottaMat: new THREE.MeshStandardMaterial({
      color: 0xb55e3d,
      roughness: 0.84,
      metalness: 0.06,
    }),
    creamTrimMat: new THREE.MeshStandardMaterial({
      color: 0xddd4c5,
      roughness: 0.74,
      metalness: 0.08,
    }),
    rotorBlurMat: new THREE.MeshBasicMaterial({
      map: textures.rotorBlur,
      transparent: true,
      opacity: 0.76,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    celestialGlowTex: textures.celestialGlow,
    starSpriteTex: textures.starSprite,
    skinMat: new THREE.MeshStandardMaterial({
      color: 0xffe9dc,
      map: textures.skinAlbedo,
      bumpMap: textures.skinBump,
      bumpScale: 0.011,
      roughnessMap: textures.skinRoughness,
      roughness: 0.56,
      metalness: 0.0,
    }),
    nailMat: new THREE.MeshStandardMaterial({
      color: 0xfff5ee,
      map: textures.nailAlbedo,
      roughness: 0.24,
      metalness: 0.04,
    }),
    sleeveMat: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.sleeveAlbedo,
      roughness: 0.76,
      metalness: 0.12,
    }),
    watchFaceMat: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.watchFace,
      emissive: 0xffffff,
      emissiveMap: textures.watchFace,
      emissiveIntensity: 1.2,
      roughness: 0.14,
    }),
    // HD Aerospace Dark Forged Gunmetal Titanium Cyber-Mecha Armor Plating (fast single-BRDF MeshStandardMaterial)
    robotArmorMat: new THREE.MeshStandardMaterial({
      color: 0x3b4452,
      map: textures.robotArmorAlbedo,
      bumpMap: textures.robotArmorBump,
      bumpScale: 0.028,
      roughness: 0.36,
      metalness: 0.86,
      envMapIntensity: 0.92,
    }),
    // Matte Obsidian Carbon-Fiber Inner Exo-Chassis (crisp roughness contrast against satin gunmetal)
    robotFrameMat: new THREE.MeshStandardMaterial({
      color: 0x0b0f16,
      bumpMap: textures.robotArmorBump,
      bumpScale: 0.010,
      roughness: 0.68,
      metalness: 0.38,
    }),
    // Machined Dark Titanium Actuator Steel
    robotChromeMat: new THREE.MeshStandardMaterial({
      color: 0x6f7f94,
      roughness: 0.26,
      metalness: 0.92,
      envMapIntensity: 0.96,
    }),
    moonMat: new THREE.MeshBasicMaterial({
      color: 0xffffff,
      map: textures.moonAlbedo,
      fog: false,
      toneMapped: false,
    }),
    treeBarkMat: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.barkAlbedo,
      bumpMap: textures.barkBump,
      bumpScale: 0.06,
      roughness: 0.92,
      metalness: 0.02,
    }),
    treeSoilMat: new THREE.MeshStandardMaterial({
      color: 0x261f1a,
      roughness: 0.96,
      metalness: 0.02,
    }),
    treeFoliagePalettes: [
      // 0: Natural Urban Oak Canopy (deep muted photorealistic greens)
      {
        base: new THREE.MeshStandardMaterial({
          color: 0x1e3824,
          map: textures.foliageAlbedo,
          bumpMap: textures.foliageBump,
          bumpScale: 0.08,
          roughness: 0.9,
          metalness: 0.0,
        }),
        highlight: new THREE.MeshStandardMaterial({
          color: 0x2f5233,
          map: textures.foliageAlbedo,
          bumpMap: textures.foliageBump,
          bumpScale: 0.08,
          roughness: 0.86,
          metalness: 0.0,
        }),
      },
      // 1: Mediterranean Olive & Sage Boulevard Canopy
      {
        base: new THREE.MeshStandardMaterial({
          color: 0x2b3e2c,
          map: textures.foliageAlbedo,
          bumpMap: textures.foliageBump,
          bumpScale: 0.08,
          roughness: 0.92,
          metalness: 0.0,
        }),
        highlight: new THREE.MeshStandardMaterial({
          color: 0x425b3d,
          map: textures.foliageAlbedo,
          bumpMap: textures.foliageBump,
          bumpScale: 0.08,
          roughness: 0.88,
          metalness: 0.0,
        }),
      },
      // 2: Weathered Urban Linden Canopy
      {
        base: new THREE.MeshStandardMaterial({
          color: 0x2f4224,
          map: textures.foliageAlbedo,
          bumpMap: textures.foliageBump,
          bumpScale: 0.08,
          roughness: 0.92,
          metalness: 0.0,
        }),
        highlight: new THREE.MeshStandardMaterial({
          color: 0x4a6134,
          map: textures.foliageAlbedo,
          bumpMap: textures.foliageBump,
          bumpScale: 0.08,
          roughness: 0.76,
          metalness: 0.02,
        }),
      },
      // 3: Deep Evergreen Cypress Pine
      {
        base: new THREE.MeshStandardMaterial({
          color: 0x244737,
          map: textures.foliageAlbedo,
          bumpMap: textures.foliageBump,
          bumpScale: 0.06,
          roughness: 0.82,
          metalness: 0.02,
        }),
        highlight: new THREE.MeshStandardMaterial({
          color: 0x3b6b54,
          map: textures.foliageAlbedo,
          bumpMap: textures.foliageBump,
          bumpScale: 0.06,
          roughness: 0.74,
          metalness: 0.02,
        }),
      },
    ],
    cloudMat: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xe6effa,
      emissiveIntensity: 0.12,
      roughness: 0.94,
      metalness: 0.0,
      transparent: false,
      depthWrite: true,
    }),
    cloudShadowMat: new THREE.MeshStandardMaterial({
      color: 0x7c95b4,
      emissive: 0x5c7698,
      emissiveIntensity: 0.08,
      roughness: 1.0,
      metalness: 0.0,
      transparent: false,
      depthWrite: true,
    }),
    shadowMat: new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    }),
    runicMat: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.runicGlyph,
      emissive: 0x38bdf8,
      emissiveMap: textures.runicGlyph,
      emissiveIntensity: 1.55,
      roughness: 0.25,
      metalness: 0.55,
    }),
    cafeUmbrellaMat: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.cafeUmbrella,
      roughness: 0.72,
      metalness: 0.05,
      side: THREE.DoubleSide,
    }),
    benchWoodMat: new THREE.MeshStandardMaterial({
      color: 0x5c3c24,
      roughness: 0.82,
      metalness: 0.06,
    }),
    hydrantRedMat: new THREE.MeshStandardMaterial({
      color: 0x881f24,
      roughness: 0.48,
      metalness: 0.42,
    }),
    safetyOrangeMat: new THREE.MeshStandardMaterial({
      color: 0xc84b18,
      roughness: 0.68,
      metalness: 0.04,
      envMapIntensity: 0.72,
    }),
    copperCoilMat: new THREE.MeshStandardMaterial({
      color: 0xa45e20,
      emissive: 0x452006,
      emissiveIntensity: 0.16,
      roughness: 0.26,
      metalness: 0.92,
    }),
    dustbinGreenMat: new THREE.MeshStandardMaterial({
      color: 0x1e4d3b,
      roughness: 0.56,
      metalness: 0.28,
    }),
    vendingGlowMat: new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.25,
      roughness: 0.18,
    }),
    plasmaJetMat: new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.76,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    magnetBodyMat: new THREE.MeshStandardMaterial({
      color: 0xb91c1c,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.26,
      roughness: 0.22,
      metalness: 0.86,
      envMapIntensity: 1.45,
    }),
    multiplierCoreMat: new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      emissive: 0x0369a1,
      emissiveIntensity: 0.58,
      roughness: 0.18,
      metalness: 0.88,
      envMapIntensity: 1.55,
    }),
    hoverSkillMat: new THREE.MeshStandardMaterial({
      color: 0x0f766e,
      emissive: 0x047857,
      emissiveIntensity: 0.54,
      roughness: 0.22,
      metalness: 0.84,
      envMapIntensity: 1.45,
    }),
    nitroCoreMat: new THREE.MeshStandardMaterial({
      color: 0xea580c,
      emissive: 0xc2410c,
      emissiveIntensity: 1.15,
      roughness: 0.18,
      metalness: 0.78,
      envMapIntensity: 1.5,
    }),
    nitroShellMat: new THREE.MeshStandardMaterial({
      color: 0x1e3a5f,
      emissive: 0x0c4a6e,
      emissiveIntensity: 0.22,
      roughness: 0.18,
      metalness: 0.92,
      envMapIntensity: 1.65,
    }),
    holoKioskMat: new THREE.MeshBasicMaterial({
      color: 0xffffff,
      map: textures.holoKioskMap,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    digitalBinMat: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.digitalBinMap,
      emissive: 0xffffff,
      emissiveMap: textures.digitalBinMap,
      emissiveIntensity: 1.35,
      roughness: 0.22,
      metalness: 0.2,
    }),
    shadowGeo: new THREE.PlaneGeometry(1, 1),
    coinRimGeo: new THREE.TorusGeometry(0.22, 0.052, 10, 22),
    coinDiscGeo: new THREE.CylinderGeometry(0.195, 0.195, 0.048, 20),
    coinEmblemGeo: new THREE.OctahedronGeometry(0.105, 0),
    coinMetalGeo: (() => {
      const rawRim = new THREE.TorusGeometry(0.22, 0.052, 10, 22);
      const rim = rawRim.index ? rawRim.toNonIndexed() : rawRim;
      const rawEmb = new THREE.OctahedronGeometry(0.105, 0);
      const emb = rawEmb.index ? rawEmb.toNonIndexed() : rawEmb;
      emb.scale(0.75, 1.18, 0.48);
      if (!rim.attributes.normal) rim.computeVertexNormals();
      if (!emb.attributes.normal) emb.computeVertexNormals();
      for (const g of [rim, emb]) {
        if (!g.attributes.uv) {
          g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
        }
      }
      const merged = mergeGeometries([rim, emb], false);
      if (merged) {
        rim.dispose();
        emb.dispose();
        return merged;
      }
      return rim;
    })(),
    carBodyGeo: createModernCarBodyGeometry(),
    sedanCabinGeo: createCarGreenhouseGeometry(false),
    suvCabinGeo: createCarGreenhouseGeometry(true),
    coachBodyGeo: createCoachBodyGeometry(),
    wBeamRailGeo: createWBeamRailGeometry(),
    hoverCarBodyGeo: createModernHoverCarBodyGeometry(),
    bikeBodyGeo: createCyberBikeBodyGeometry(),
  };
}

export interface PlayerArmsRig {
  group: THREE.Group;
  leftShoulder: THREE.Group;
  rightShoulder: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  leftHand?: THREE.Group;
  rightHand?: THREE.Group;
  ledStatusMat?: THREE.MeshStandardMaterial;
}

function createForearmLatheGeometry(): THREE.LatheGeometry {
  const points = [
    new THREE.Vector2(0.044, 0.0), // elbow
    new THREE.Vector2(0.05, 0.068), // flexor/extensor forearm muscle belly
    new THREE.Vector2(0.044, 0.14), // mid taper
    new THREE.Vector2(0.0365, 0.205), // lower wrist
    new THREE.Vector2(0.0315, 0.25), // wrist joint end
  ];
  const geo = new THREE.LatheGeometry(points, 20);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

/**
 * Classic Realistic Anatomical First-Person Running Human Arms & Smooth Sculpted 3D Hands
 * Smooth organic sculpted palm (zero boxy edges), tapered 3-phalanx fingers, dorsal metacarpal tendons,
 * ulnar styloid bone, embedded lunula fingernails, colorful sporty sleeve cuff & cyber smartwatch.
 */
export function buildPlayerArmsGroup(assets: SharedAssets): PlayerArmsRig {
  const group = new THREE.Group();

  const forearmGeo = createForearmLatheGeometry();
  const localSleeveMat = assets.sleeveMat.clone();

  const cuffAccentMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.05,
    roughness: 0.32,
    metalness: 0.35,
  });
  const knitCuffMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.9,
    metalness: 0.04,
  });
  const watchBandMat = new THREE.MeshStandardMaterial({
    color: 0x171d29,
    roughness: 0.62,
    metalness: 0.18,
  });
  const watchCaseMat = new THREE.MeshStandardMaterial({
    color: 0xdbe4ef,
    roughness: 0.16,
    metalness: 0.92,
  });
  const veinTintMat = new THREE.MeshStandardMaterial({
    color: 0xc99c8c,
    roughness: 0.66,
    metalness: 0.0,
  });
  const creaseMat = new THREE.MeshStandardMaterial({
    color: 0xc48b72,
    roughness: 0.78,
    metalness: 0.0,
  });

  const buildSideArm = (side: -1 | 1) => {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(side * 0.3, -0.32, -0.06);
    shoulderPivot.rotation.y = side * 0.22;
    shoulderPivot.scale.setScalar(0.92);

    // Tailored athletic runner jacket sleeve with folded knit wrist rib & clean contrast piping
    const upperSleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.062, 0.23, 20),
      localSleeveMat,
    );
    upperSleeve.rotation.x = Math.PI / 2;
    upperSleeve.position.set(0, -0.015, -0.095);

    const sleeveSeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.053, 0.053, 0.012, 20),
      cuffAccentMat,
    );
    sleeveSeam.rotation.x = Math.PI / 2;
    sleeveSeam.position.set(0, -0.015, -0.203);

    const innerCuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0455, 0.049, 0.028, 20),
      knitCuffMat,
    );
    innerCuff.rotation.x = Math.PI / 2;
    innerCuff.position.set(0, -0.015, -0.224);
    shoulderPivot.add(upperSleeve, sleeveSeam, innerCuff);

    // Forearm + Hand Pivot at elbow
    const forearmPivot = new THREE.Group();
    forearmPivot.position.set(0, -0.015, -0.215);
    shoulderPivot.add(forearmPivot);

    // Sculpted anatomical Lathe forearm with subtle brachioradialis muscle fullness
    const forearm = new THREE.Mesh(forearmGeo, assets.skinMat);
    forearmPivot.add(forearm);

    const muscleBelly = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 10), assets.skinMat);
    muscleBelly.scale.set(0.86, 0.72, 2.35);
    muscleBelly.position.set(side * 0.008, 0.008, -0.092);
    forearmPivot.add(muscleBelly);

    // Natural tapered wrist with ulnar styloid bone & radial tendon contour
    const wristJoint = new THREE.Mesh(new THREE.SphereGeometry(0.032, 16, 12), assets.skinMat);
    wristJoint.scale.set(1.06, 0.7, 1.0);
    wristJoint.position.set(0, 0, -0.245);
    const styloidBone = new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 10), assets.skinMat);
    styloidBone.position.set(side * 0.024, 0.008, -0.234);
    const radialTendon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0045, 0.006, 0.14, 8).rotateX(-Math.PI / 2),
      veinTintMat,
    );
    radialTendon.position.set(-side * 0.01, -0.022, -0.17);
    forearmPivot.add(wristJoint, styloidBone, radialTendon);

    // Realistic brushed-steel athletic chronograph smartwatch on left wrist
    if (side === -1) {
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0415, 0.0425, 0.023, 22),
        watchBandMat,
      );
      band.rotation.x = Math.PI / 2;
      band.position.set(0, 0, -0.194);
      const caseBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.024, 0.023, 0.011, 24),
        watchCaseMat,
      );
      caseBody.position.set(0, 0.039, -0.194);
      const bezelRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.0232, 0.0024, 8, 24),
        assets.robotChromeMat,
      );
      bezelRing.rotation.x = Math.PI / 2;
      bezelRing.position.set(0, 0.0445, -0.194);
      const crown = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0036, 0.0036, 0.0065, 10),
        watchCaseMat,
      );
      crown.rotation.z = Math.PI / 2;
      crown.position.set(0.0255, 0.0405, -0.194);
      const pusher = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0026, 0.0026, 0.005, 8),
        watchCaseMat,
      );
      pusher.rotation.z = Math.PI / 2;
      pusher.position.set(0.024, 0.0405, -0.207);
      const face = new THREE.Mesh(new THREE.CircleGeometry(0.021, 24), assets.watchFaceMat);
      face.rotation.x = -Math.PI / 2;
      face.position.set(0, 0.0452, -0.194);
      forearmPivot.add(band, caseBody, bezelRing, crown, pusher, face);
    }

    // Anatomical Human Hand Group at Wrist
    const handGroup = new THREE.Group();
    handGroup.position.set(0, 0, -0.244);
    handGroup.rotation.z = -side * 0.56;
    forearmPivot.add(handGroup);

    // Sculpted organic palm, wrist bridge, and arched metacarpal contour
    const wristBridgeGeo = new THREE.CylinderGeometry(0.0335, 0.028, 0.032, 18);
    wristBridgeGeo.rotateX(-Math.PI / 2);
    const wristBridge = new THREE.Mesh(wristBridgeGeo, assets.skinMat);
    wristBridge.scale.set(1.04, 0.55, 1.0);
    wristBridge.position.set(0, 0, -0.015);

    const palmBody = new THREE.Mesh(new THREE.SphereGeometry(0.0385, 20, 16), assets.skinMat);
    palmBody.scale.set(1.05, 0.43, 1.27);
    palmBody.position.set(0, 0.0, -0.044);

    // Natural gently arched knuckle ridge across MCP bases
    const knuckleBar = new THREE.Mesh(new THREE.SphereGeometry(0.0345, 16, 12), assets.skinMat);
    knuckleBar.scale.set(1.13, 0.35, 0.46);
    knuckleBar.position.set(0, 0.0025, -0.072);

    // Subtle palm crease line + realistic Thenar & Hypothenar fleshy pads
    const thenarPad = new THREE.Mesh(new THREE.SphereGeometry(0.0215, 14, 12), assets.skinMat);
    thenarPad.scale.set(0.88, 0.68, 1.42);
    thenarPad.position.set(-side * 0.021, -0.007, -0.032);
    const hypoPad = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 10), assets.skinMat);
    hypoPad.scale.set(0.76, 0.62, 1.68);
    hypoPad.position.set(side * 0.024, -0.0055, -0.041);
    const palmCrease = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0014, 6, 16, Math.PI * 0.65), creaseMat);
    palmCrease.rotation.x = Math.PI / 2;
    palmCrease.rotation.z = side === -1 ? 0.3 : -0.3;
    palmCrease.position.set(0, -0.0155, -0.047);

    handGroup.add(wristBridge, palmBody, knuckleBar, thenarPad, hypoPad, palmCrease);

    // 4 Articulated 3-phalanx fingers with realistic graduated ergonomic curl, interdigital webbing & natural lunula nails
    const fingerSpecs = [
      { len1: 0.03, len2: 0.021, len3: 0.015, r1: 0.0092, r2: 0.0081, r3: 0.0068, curl1: -0.34, curl2: -0.5, curl3: -0.38, splay: -0.07 },
      { len1: 0.034, len2: 0.023, len3: 0.016, r1: 0.0095, r2: 0.0084, r3: 0.0071, curl1: -0.44, curl2: -0.58, curl3: -0.44, splay: -0.015 },
      { len1: 0.031, len2: 0.021, len3: 0.015, r1: 0.0089, r2: 0.0078, r3: 0.0066, curl1: -0.52, curl2: -0.64, curl3: -0.48, splay: 0.035 },
      { len1: 0.024, len2: 0.016, len3: 0.013, r1: 0.0078, r2: 0.0068, r3: 0.0058, curl1: -0.6, curl2: -0.7, curl3: -0.52, splay: 0.09 },
    ];

    for (let f = 0; f < 4; f++) {
      const fx = (-0.0255 + f * 0.017) * (side === -1 ? 1 : -1);
      const spec = fingerSpecs[f];

      // Subtle dorsal metacarpal tendon ridge on back of hand
      const tendonGeo = new THREE.CylinderGeometry(0.0022, 0.0033, 0.064, 8);
      tendonGeo.rotateX(-Math.PI / 2);
      const tendon = new THREE.Mesh(tendonGeo, veinTintMat);
      tendon.position.set(fx * 0.8, 0.012, -0.041);
      tendon.rotation.y = Math.atan2(-(fx - fx * 0.62), 0.064);
      handGroup.add(tendon);

      // Interdigital skin web bridge between adjacent finger roots
      if (f < 3) {
        const nextFx = (-0.0255 + (f + 1) * 0.017) * (side === -1 ? 1 : -1);
        const web = new THREE.Mesh(new THREE.SphereGeometry(0.0072, 8, 6), assets.skinMat);
        web.scale.set(1.1, 0.55, 1.3);
        web.position.set((fx + nextFx) * 0.5, -0.001, -0.075);
        handGroup.add(web);
      }

      // Sculpted MCP knuckle dome
      const mcpKnuckle = new THREE.Mesh(new THREE.SphereGeometry(spec.r1 * 1.14, 12, 10), assets.skinMat);
      mcpKnuckle.scale.set(1.0, 0.86, 1.04);
      mcpKnuckle.position.set(fx, 0.0032, -0.075);
      handGroup.add(mcpKnuckle);

      // Phalanx 1 (Proximal)
      const proximalPivot = new THREE.Group();
      proximalPivot.position.set(fx, 0.002, -0.077);
      proximalPivot.rotation.set(spec.curl1, spec.splay * (side === -1 ? 1 : -1), 0);
      handGroup.add(proximalPivot);

      const proxGeo = new THREE.CylinderGeometry(spec.r2, spec.r1, spec.len1 + 0.001, 14);
      proxGeo.rotateX(-Math.PI / 2);
      const proxMesh = new THREE.Mesh(proxGeo, assets.skinMat);
      proxMesh.position.set(0, 0, -spec.len1 * 0.5);
      const pipJoint = new THREE.Mesh(new THREE.SphereGeometry(spec.r2 * 1.04, 12, 10), assets.skinMat);
      pipJoint.position.set(0, 0, -spec.len1);
      const pipCrease = new THREE.Mesh(
        new THREE.TorusGeometry(spec.r2 * 0.92, 0.0009, 5, 12, Math.PI * 0.7),
        creaseMat,
      );
      pipCrease.position.set(0, 0.001, -spec.len1);
      proximalPivot.add(proxMesh, pipJoint, pipCrease);

      // Phalanx 2 (Middle)
      const middlePivot = new THREE.Group();
      middlePivot.position.set(0, 0, -spec.len1);
      middlePivot.rotation.x = spec.curl2;
      proximalPivot.add(middlePivot);

      const midGeo = new THREE.CylinderGeometry(spec.r3, spec.r2, spec.len2 + 0.001, 14);
      midGeo.rotateX(-Math.PI / 2);
      const midMesh = new THREE.Mesh(midGeo, assets.skinMat);
      midMesh.position.set(0, 0, -spec.len2 * 0.5);
      const dipJoint = new THREE.Mesh(new THREE.SphereGeometry(spec.r3 * 1.02, 12, 10), assets.skinMat);
      dipJoint.position.set(0, 0, -spec.len2);
      middlePivot.add(midMesh, dipJoint);

      // Phalanx 3 (Distal) + fleshy fingertip pad + realistic curved fingernail
      const distalPivot = new THREE.Group();
      distalPivot.position.set(0, 0, -spec.len2);
      distalPivot.rotation.x = spec.curl3;
      middlePivot.add(distalPivot);

      const distGeo = new THREE.CylinderGeometry(spec.r3 * 0.76, spec.r3, spec.len3 + 0.001, 14);
      distGeo.rotateX(-Math.PI / 2);
      const distMesh = new THREE.Mesh(distGeo, assets.skinMat);
      distMesh.position.set(0, 0, -spec.len3 * 0.5);
      const tipPad = new THREE.Mesh(new THREE.SphereGeometry(spec.r3 * 0.8, 12, 10), assets.skinMat);
      tipPad.scale.set(1.0, 0.88, 1.1);
      tipPad.position.set(0, -0.0008, -spec.len3);

      const nailGeo = new THREE.CylinderGeometry(
        spec.r3 * 0.76,
        spec.r3 * 0.9,
        spec.len3 * 0.72,
        12,
      );
      nailGeo.rotateX(-Math.PI / 2);
      const nail = new THREE.Mesh(nailGeo, assets.nailMat);
      nail.scale.set(0.9, 0.22, 1.0);
      nail.position.set(0, spec.r3 * 0.62, -spec.len3 * 0.54);
      distalPivot.add(distMesh, tipPad, nail);
    }

    // Articulated 3-segment opposable human thumb + natural thumbnail
    const thumbBase = new THREE.Group();
    thumbBase.position.set(-side * 0.031, 0.006, -0.032);
    thumbBase.rotation.y = side * 0.46;
    thumbBase.rotation.x = -0.26;
    handGroup.add(thumbBase);

    const tProxGeo = new THREE.CylinderGeometry(0.0098, 0.0118, 0.028, 14);
    tProxGeo.rotateX(-Math.PI / 2);
    const thumbProx = new THREE.Mesh(tProxGeo, assets.skinMat);
    thumbProx.position.set(0, 0, -0.013);
    const thumbKnuckle = new THREE.Mesh(new THREE.SphereGeometry(0.01, 12, 10), assets.skinMat);
    thumbKnuckle.position.set(0, 0, -0.026);
    thumbBase.add(thumbProx, thumbKnuckle);

    const thumbDistal = new THREE.Group();
    thumbDistal.position.set(0, 0, -0.026);
    thumbDistal.rotation.x = -0.4;
    thumbBase.add(thumbDistal);

    const tDistGeo = new THREE.CylinderGeometry(0.0078, 0.0098, 0.023, 14);
    tDistGeo.rotateX(-Math.PI / 2);
    const thumbTip = new THREE.Mesh(tDistGeo, assets.skinMat);
    thumbTip.position.set(0, 0, -0.0105);
    const thumbPad = new THREE.Mesh(new THREE.SphereGeometry(0.008, 12, 10), assets.skinMat);
    thumbPad.scale.set(1.0, 0.88, 1.12);
    thumbPad.position.set(0, -0.0008, -0.0215);

    const tNailGeo = new THREE.CylinderGeometry(0.007, 0.0082, 0.0125, 12);
    tNailGeo.rotateX(-Math.PI / 2);
    const thumbNail = new THREE.Mesh(tNailGeo, assets.nailMat);
    thumbNail.scale.set(0.92, 0.22, 1.0);
    thumbNail.position.set(0, 0.0064, -0.012);
    thumbDistal.add(thumbTip, thumbPad, thumbNail);

    return { shoulderPivot, forearmPivot };
  };

  const left = buildSideArm(-1);
  const right = buildSideArm(1);
  group.add(left.shoulderPivot, right.shoulderPivot);

  group.userData.handsSkinBindings = {
    sleeveMats: [localSleeveMat],
    cuffMats: [knitCuffMat, watchBandMat],
    trimMats: [watchCaseMat],
    ledMats: [cuffAccentMat],
  };

  return {
    group,
    leftShoulder: left.shoulderPivot,
    rightShoulder: right.shoulderPivot,
    leftForearm: left.forearmPivot,
    rightForearm: right.forearmPivot,
    ledStatusMat: cuffAccentMat,
  };
}

/**
 * Classic-Professional Precision Aerospace 3D Robot Arms & Mechanical Hands
 * Satin-titanium sculpted contoured armor shells, machined gunmetal endoskeleton,
 * anodized champagne-brass joint collars & fasteners, mirror-chrome hydraulic pistons,
 * dual-axis gimbal wrist with braided hydraulic hoses, rubberized inner grip pads,
 * and refined hairline cyan telemetry accents.
 */
export function buildRobotArmsGroup(assets: SharedAssets): PlayerArmsRig {
  const group = new THREE.Group();

  // Machined dark brushed steel fasteners, joint collars & precision mechanical locks
  const brassAccentMat = new THREE.MeshStandardMaterial({
    color: 0x6b788a,
    roughness: 0.28,
    metalness: 0.92,
    envMapIntensity: 1.25,
  });
  // Dark anodized carbon-gunmetal secondary aero armor plates (cinematic realism, zero toy plastic)
  const crimsonArmorAccentMat = new THREE.MeshStandardMaterial({
    color: 0x262f3d,
    roughness: 0.28,
    metalness: 0.88,
    envMapIntensity: 1.35,
  });
  // Muted brushed slate-cobalt dorsal inlay accent
  const violetPlasmaAccentMat = new THREE.MeshStandardMaterial({
    color: 0x2b3f5e,
    emissive: 0x0f172a,
    emissiveIntensity: 0.18,
    roughness: 0.26,
    metalness: 0.88,
  });
  const gripRubberMat = new THREE.MeshStandardMaterial({
    color: 0x10141b,
    roughness: 0.9,
    metalness: 0.06,
  });
  const subtleCyanLedMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.85,
    roughness: 0.2,
    metalness: 0.22,
  });

  // Sculpted beveled dorsal forearm armor shell (classic ergonomic aerospace profile)
  const forearmShellShape = new THREE.Shape();
  forearmShellShape.moveTo(-0.036, 0);
  forearmShellShape.lineTo(0.036, 0);
  forearmShellShape.lineTo(0.028, -0.19);
  forearmShellShape.lineTo(-0.028, -0.19);
  forearmShellShape.closePath();
  const forearmShellGeo = new THREE.ExtrudeGeometry(forearmShellShape, {
    depth: 0.02,
    bevelEnabled: true,
    bevelSize: 0.006,
    bevelThickness: 0.006,
    bevelSegments: 3,
  });
  forearmShellGeo.rotateX(Math.PI / 2);

  const buildSideRobotArm = (side: -1 | 1) => {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(side * 0.3, -0.32, -0.06);
    shoulderPivot.rotation.y = side * 0.22;
    shoulderPivot.scale.setScalar(0.92);

    // 1. Machined Upper-Arm Titanium Cylinder + Precision Brass Collar + Rotary Elbow Bearing
    const upperCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.044, 0.052, 0.22, 16),
      assets.robotFrameMat,
    );
    upperCore.rotation.x = Math.PI / 2;
    upperCore.position.set(0, -0.015, -0.095);

    const upperArmorCowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.051, 0.058, 0.16, 16, 1, false, -Math.PI * 0.65, Math.PI * 1.3),
      assets.robotArmorMat,
    );
    upperArmorCowl.rotation.x = Math.PI / 2;
    upperArmorCowl.position.set(0, -0.013, -0.092);

    const elbowBearing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 0.032, 20),
      assets.robotChromeMat,
    );
    elbowBearing.rotation.x = Math.PI / 2;
    elbowBearing.position.set(0, -0.015, -0.208);

    const elbowBrassCollar = new THREE.Mesh(
      new THREE.TorusGeometry(0.047, 0.0045, 10, 24),
      brassAccentMat,
    );
    elbowBrassCollar.position.set(0, -0.015, -0.198);

    const elbowTelemetryRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.0445, 0.0024, 8, 24),
      subtleCyanLedMat,
    );
    elbowTelemetryRing.position.set(0, -0.015, -0.214);
    shoulderPivot.add(upperCore, upperArmorCowl, elbowBearing, elbowBrassCollar, elbowTelemetryRing);

    // 2. Forearm Precision Hydraulic Actuator Chassis
    const forearmPivot = new THREE.Group();
    forearmPivot.position.set(0, -0.015, -0.215);
    shoulderPivot.add(forearmPivot);

    // Tapered machined gunmetal endo-skeleton core
    const endoShaftGeo = new THREE.CylinderGeometry(0.025, 0.034, 0.235, 16);
    endoShaftGeo.rotateX(-Math.PI / 2);
    const endoShaft = new THREE.Mesh(endoShaftGeo, assets.robotFrameMat);
    endoShaft.position.set(0, -0.002, -0.118);
    forearmPivot.add(endoShaft);

    // Contoured beveled satin-titanium dorsal armor cowl + lower protective spline
    const dorsalPlate = new THREE.Mesh(forearmShellGeo, assets.robotArmorMat);
    dorsalPlate.position.set(0, 0.031, -0.018);
    forearmPivot.add(dorsalPlate);

    const ventralGuard = new THREE.Mesh(
      new THREE.CylinderGeometry(0.029, 0.036, 0.16, 12, 1, false, Math.PI * 0.65, Math.PI * 0.7),
      assets.robotArmorMat,
    );
    ventralGuard.rotation.x = Math.PI / 2;
    ventralGuard.position.set(0, -0.006, -0.105);
    forearmPivot.add(ventralGuard);

    // Recessed milled cooling louvers + glowing micro-plasma spine along dorsal armor cowl
    const ventFrameGeo = new THREE.BoxGeometry(0.036, 0.004, 0.008);
    const ventGlowGeo = new THREE.BoxGeometry(0.026, 0.0026, 0.0036);
    for (let v = 0; v < 3; v++) {
      const vent = new THREE.Mesh(ventFrameGeo, assets.robotFrameMat);
      vent.position.set(0, 0.037, -0.055 - v * 0.024);
      const ventGlow = new THREE.Mesh(
        ventGlowGeo,
        v === 1 ? violetPlasmaAccentMat : subtleCyanLedMat,
      );
      ventGlow.position.set(0, 0.0394, -0.055 - v * 0.024);
      forearmPivot.add(vent, ventGlow);
    }

    // Layered HD dorsal anodized crimson racing crest + electric plasma core + sleek side aero winglets
    const dorsalCrest = new THREE.Mesh(
      new THREE.BoxGeometry(0.024, 0.0085, 0.098),
      crimsonArmorAccentMat,
    );
    dorsalCrest.position.set(0, 0.0375, -0.145);
    const dorsalCoreGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.008, 0.0045, 0.076),
      subtleCyanLedMat,
    );
    dorsalCoreGlow.position.set(0, 0.0422, -0.145);
    forearmPivot.add(dorsalCrest, dorsalCoreGlow);

    // Dual recessed cyan & magenta plasma conduits + crimson aero blades along BOTH flanks of the forearm
    const flankLedGeo = new THREE.BoxGeometry(0.005, 0.0055, 0.156);
    const flankBladeGeo = new THREE.BoxGeometry(0.006, 0.012, 0.115);
    for (const fSide of [-1, 1]) {
      const flankLed = new THREE.Mesh(flankLedGeo, subtleCyanLedMat);
      flankLed.position.set(fSide * 0.0362, 0.021, -0.112);
      const flankBlade = new THREE.Mesh(flankBladeGeo, crimsonArmorAccentMat);
      flankBlade.position.set(fSide * 0.0395, 0.011, -0.118);
      forearmPivot.add(flankLed, flankBlade);
    }

    // Dual exposed brushed-chrome hydraulic cylinders with anodized brass retaining collars
    const pistonCylinderGeo = new THREE.CylinderGeometry(0.0072, 0.0072, 0.105, 12);
    pistonCylinderGeo.rotateX(-Math.PI / 2);
    const pistonRodGeo = new THREE.CylinderGeometry(0.0042, 0.0042, 0.115, 10);
    pistonRodGeo.rotateX(-Math.PI / 2);
    const collarGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.012, 12);
    collarGeo.rotateX(-Math.PI / 2);
    for (const pSide of [-1, 1]) {
      const cyl = new THREE.Mesh(pistonCylinderGeo, assets.robotFrameMat);
      cyl.position.set(pSide * 0.034, -0.005, -0.075);
      const collar = new THREE.Mesh(collarGeo, brassAccentMat);
      collar.position.set(pSide * 0.034, -0.005, -0.126);
      const rod = new THREE.Mesh(pistonRodGeo, assets.robotChromeMat);
      rod.position.set(pSide * 0.034, -0.005, -0.17);
      forearmPivot.add(cyl, collar, rod);
    }

    // Precision dual-axis spherical gimbal wrist joint + machined titanium collar
    const wristCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.031, 0.035, 0.024, 18),
      assets.robotChromeMat,
    );
    wristCollar.rotation.x = Math.PI / 2;
    wristCollar.position.set(0, 0, -0.228);
    const wristBrassRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.032, 0.0032, 8, 20),
      brassAccentMat,
    );
    wristBrassRing.position.set(0, 0, -0.236);
    const wristBall = new THREE.Mesh(new THREE.SphereGeometry(0.025, 14, 12), assets.robotFrameMat);
    wristBall.position.set(0, 0, -0.244);
    forearmPivot.add(wristCollar, wristBrassRing, wristBall);

    // Classic-professional recessed tactical telemetry instrument on left cyber forearm
    if (side === -1) {
      const mount = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.01, 0.05), assets.robotFrameMat);
      mount.position.set(0, 0.039, -0.172);
      const frameBezel = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.003, 0.046), assets.robotChromeMat);
      frameBezel.position.set(0, 0.044, -0.172);
      const hudScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.036, 0.04), assets.watchFaceMat);
      hudScreen.rotation.x = -Math.PI / 2;
      hudScreen.position.set(0, 0.046, -0.172);
      forearmPivot.add(mount, frameBezel, hudScreen);
    }

    // 3. Sculpted Classic-Professional Mechanical Palm Chassis
    const handGroup = new THREE.Group();
    handGroup.position.set(0, 0, -0.246);
    handGroup.rotation.z = -side * 0.56;
    forearmPivot.add(handGroup);

    const palmShape = new THREE.Shape();
    palmShape.moveTo(-0.024, 0.0);
    palmShape.lineTo(0.024, 0.0);
    palmShape.lineTo(0.036, -0.052);
    palmShape.lineTo(0.031, -0.073);
    palmShape.lineTo(-0.031, -0.073);
    palmShape.lineTo(-0.036, -0.052);
    palmShape.closePath();
    const palmArmorGeo = new THREE.ExtrudeGeometry(palmShape, {
      depth: 0.015,
      bevelEnabled: true,
      bevelSize: 0.0055,
      bevelThickness: 0.0055,
      bevelSegments: 3,
    });
    palmArmorGeo.rotateX(Math.PI / 2);
    const palmArmor = new THREE.Mesh(palmArmorGeo, assets.robotArmorMat);
    palmArmor.position.set(0, 0.011, 0);

    // Tactile rubberized dark inner-palm grip pad
    const innerGripPad = new THREE.Mesh(
      new THREE.BoxGeometry(0.052, 0.007, 0.052),
      gripRubberMat,
    );
    innerGripPad.position.set(0, -0.011, -0.042);

    // Sculpted palm arch + rounded thenar thumb-pad muscle mound for realistic human hand silhouette
    const thenarMound = new THREE.Mesh(
      new THREE.SphereGeometry(0.022, 12, 10),
      gripRubberMat,
    );
    thenarMound.scale.set(0.88, 0.62, 1.38);
    thenarMound.position.set(-side * 0.022, -0.009, -0.032);
    handGroup.add(thenarMound);

    // HD dorsal anodized metacarpal plates + beveled core bezel
    const dorsalInlay = new THREE.Mesh(
      new THREE.BoxGeometry(0.038, 0.0052, 0.042),
      crimsonArmorAccentMat,
    );
    dorsalInlay.position.set(0, 0.017, -0.039);
    const dorsalBezel = new THREE.Mesh(
      new THREE.BoxGeometry(0.030, 0.0032, 0.032),
      brassAccentMat,
    );
    dorsalBezel.position.set(0, 0.0195, -0.039);
    const handStatusBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.024, 0.0038, 0.008),
      subtleCyanLedMat,
    );
    handStatusBar.position.set(0, 0.0216, -0.039);
    const handSecondaryBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.016, 0.0032, 0.0044),
      violetPlasmaAccentMat,
    );
    handSecondaryBar.position.set(0, 0.0212, -0.053);

    // Precision brushed-chrome knuckle bridge + 4 individually sculpted rounded knuckle domes
    const knuckleBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0088, 0.0088, 0.072, 14),
      assets.robotChromeMat,
    );
    knuckleBar.rotation.z = Math.PI / 2;
    knuckleBar.position.set(0, 0.0045, -0.072);
    const knuckleGuard = new THREE.Mesh(
      new THREE.BoxGeometry(0.066, 0.0055, 0.012),
      crimsonArmorAccentMat,
    );
    knuckleGuard.position.set(0, 0.012, -0.071);
    const knuckleLedBridge = new THREE.Mesh(
      new THREE.BoxGeometry(0.058, 0.0032, 0.004),
      subtleCyanLedMat,
    );
    knuckleLedBridge.position.set(0, 0.0155, -0.071);
    const knuckleDomeGeo = new THREE.SphereGeometry(0.0096, 12, 10);
    for (let k = 0; k < 4; k++) {
      const kx = (-0.0255 + k * 0.017) * (side === -1 ? 1 : -1);
      const domeScale = k === 1 ? 1.12 : k === 3 ? 0.86 : 0.98;
      const dome = new THREE.Mesh(knuckleDomeGeo, assets.robotArmorMat);
      dome.scale.set(0.95 * domeScale, 0.72 * domeScale, 1.05 * domeScale);
      dome.position.set(kx, 0.0135, -0.072);
      handGroup.add(dome);
    }
    const knuckleCapGeo = new THREE.CylinderGeometry(0.0078, 0.0078, 0.006, 10);
    knuckleCapGeo.rotateZ(Math.PI / 2);
    for (const bx of [-0.037, 0.037]) {
      const cap = new THREE.Mesh(knuckleCapGeo, brassAccentMat);
      cap.position.set(bx, 0.0045, -0.072);
      handGroup.add(cap);
    }
    handGroup.add(
      palmArmor,
      innerGripPad,
      dorsalInlay,
      dorsalBezel,
      handStatusBar,
      handSecondaryBar,
      knuckleBar,
      knuckleGuard,
      knuckleLedBridge,
    );

    // 4. Five Articulated Precision Fingers with Satin-Titanium Armor, Chrome Hinge Pins & Silicone Grip Tips
    const fingerSpecs = [
      { len1: 0.029, len2: 0.02, len3: 0.015, r: 0.0082, curl1: -0.36, curl2: -0.52, curl3: -0.4 },
      { len1: 0.033, len2: 0.022, len3: 0.016, r: 0.0086, curl1: -0.45, curl2: -0.6, curl3: -0.45 },
      { len1: 0.03, len2: 0.02, len3: 0.015, r: 0.008, curl1: -0.52, curl2: -0.64, curl3: -0.48 },
      { len1: 0.024, len2: 0.016, len3: 0.013, r: 0.007, curl1: -0.58, curl2: -0.68, curl3: -0.5 },
    ];

    const hingeGeo = new THREE.CylinderGeometry(0.0064, 0.0064, 0.016, 12);
    hingeGeo.rotateZ(Math.PI / 2);

    for (let f = 0; f < 4; f++) {
      const fx = (-0.0255 + f * 0.017) * (side === -1 ? 1 : -1);
      const spec = fingerSpecs[f];

      const mcpHinge = new THREE.Mesh(hingeGeo, brassAccentMat);
      mcpHinge.position.set(fx, 0.003, -0.075);
      handGroup.add(mcpHinge);

      // Phalanx 1 (Contoured Satin-Titanium Shell)
      const proxPivot = new THREE.Group();
      proxPivot.position.set(fx, 0.002, -0.077);
      proxPivot.rotation.x = spec.curl1;
      handGroup.add(proxPivot);

      const proxCore = new THREE.Mesh(
        new THREE.CylinderGeometry(spec.r * 0.85, spec.r * 0.95, spec.len1, 10).rotateX(-Math.PI / 2),
        assets.robotFrameMat,
      );
      proxCore.position.set(0, -0.001, -spec.len1 * 0.5);
      const proxArmor = new THREE.Mesh(
        new THREE.BoxGeometry(spec.r * 1.75, spec.r * 1.1, spec.len1 * 0.86),
        assets.robotArmorMat,
      );
      proxArmor.position.set(0, spec.r * 0.32, -spec.len1 * 0.5);
      const pipPin = new THREE.Mesh(hingeGeo, assets.robotChromeMat);
      pipPin.scale.setScalar(0.82);
      pipPin.position.set(0, 0, -spec.len1);
      proxPivot.add(proxCore, proxArmor, pipPin);

      // Phalanx 2 (Precision Gunmetal + Titanium Cap)
      const midPivot = new THREE.Group();
      midPivot.position.set(0, 0, -spec.len1);
      midPivot.rotation.x = spec.curl2;
      proxPivot.add(midPivot);

      const midCore = new THREE.Mesh(
        new THREE.CylinderGeometry(spec.r * 0.74, spec.r * 0.84, spec.len2, 10).rotateX(-Math.PI / 2),
        assets.robotFrameMat,
      );
      midCore.position.set(0, 0, -spec.len2 * 0.5);
      const midArmor = new THREE.Mesh(
        new THREE.BoxGeometry(spec.r * 1.55, spec.r * 0.98, spec.len2 * 0.84),
        crimsonArmorAccentMat,
      );
      midArmor.position.set(0, spec.r * 0.28, -spec.len2 * 0.5);
      const dipPin = new THREE.Mesh(hingeGeo, brassAccentMat);
      dipPin.scale.setScalar(0.74);
      dipPin.position.set(0, 0, -spec.len2);
      midPivot.add(midCore, midArmor, dipPin);

      // Phalanx 3 (Sculpted Tactile Fingertip + Silicone Pad + Hairline Cyan Sensor)
      const distPivot = new THREE.Group();
      distPivot.position.set(0, 0, -spec.len2);
      distPivot.rotation.x = spec.curl3;
      midPivot.add(distPivot);

      const distArm = new THREE.Mesh(
        new THREE.CylinderGeometry(spec.r * 0.62, spec.r * 0.78, spec.len3, 10).rotateX(-Math.PI / 2),
        assets.robotArmorMat,
      );
      distArm.position.set(0, 0, -spec.len3 * 0.5);
      const gripTip = new THREE.Mesh(new THREE.SphereGeometry(spec.r * 0.68, 10, 8), gripRubberMat);
      gripTip.position.set(0, -0.0012, -spec.len3 * 0.92);
      const tipSensor = new THREE.Mesh(
        new THREE.BoxGeometry(spec.r * 0.95, 0.003, spec.len3 * 0.42),
        subtleCyanLedMat,
      );
      tipSensor.position.set(0, spec.r * 0.6, -spec.len3 * 0.52);
      distPivot.add(distArm, gripTip, tipSensor);
    }

    // 5. Articulated Precision Mechanical Thumb
    const thumbBase = new THREE.Group();
    thumbBase.position.set(-side * 0.032, 0.006, -0.032);
    thumbBase.rotation.y = side * 0.48;
    thumbBase.rotation.x = -0.26;
    handGroup.add(thumbBase);

    const thumbHinge = new THREE.Mesh(hingeGeo, brassAccentMat);
    const thumbProx = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0082, 0.0095, 0.026, 10).rotateX(-Math.PI / 2),
      assets.robotArmorMat,
    );
    thumbProx.position.set(0, 0, -0.013);
    const thumbKnuckle = new THREE.Mesh(hingeGeo, assets.robotChromeMat);
    thumbKnuckle.scale.setScalar(0.84);
    thumbKnuckle.position.set(0, 0, -0.026);
    thumbBase.add(thumbHinge, thumbProx, thumbKnuckle);

    const thumbDist = new THREE.Group();
    thumbDist.position.set(0, 0, -0.026);
    thumbDist.rotation.x = -0.4;
    thumbBase.add(thumbDist);

    const thumbTip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0066, 0.0082, 0.022, 10).rotateX(-Math.PI / 2),
      assets.robotArmorMat,
    );
    thumbTip.position.set(0, 0, -0.0105);
    const thumbPad = new THREE.Mesh(new THREE.SphereGeometry(0.0072, 10, 8), gripRubberMat);
    thumbPad.position.set(0, -0.001, -0.021);
    const thumbSensor = new THREE.Mesh(
      new THREE.BoxGeometry(0.009, 0.003, 0.01),
      subtleCyanLedMat,
    );
    thumbSensor.position.set(0, 0.0062, -0.012);
    thumbDist.add(thumbTip, thumbPad, thumbSensor);

    return { shoulderPivot, forearmPivot, handGroup };
  };

  const left = buildSideRobotArm(-1);
  const right = buildSideRobotArm(1);
  group.add(left.shoulderPivot, right.shoulderPivot);

  const localRobotArmorMat = assets.robotArmorMat.clone();
  const localRobotFrameMat = assets.robotFrameMat.clone();
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      if (obj.material === assets.robotArmorMat) obj.material = localRobotArmorMat;
      else if (obj.material === assets.robotFrameMat) obj.material = localRobotFrameMat;
    }
  });
  group.userData.handsSkinBindings = {
    sleeveMats: [localRobotArmorMat],
    cuffMats: [localRobotFrameMat, gripRubberMat],
    trimMats: [brassAccentMat],
    ledMats: [subtleCyanLedMat],
  };

  return {
    group,
    leftShoulder: left.shoulderPivot,
    rightShoulder: right.shoulderPivot,
    leftForearm: left.forearmPivot,
    rightForearm: right.forearmPivot,
    leftHand: left.handGroup,
    rightHand: right.handGroup,
    ledStatusMat: subtleCyanLedMat,
  };
}

export interface PlayerLegsRig {
  group: THREE.Group;
  leftHip: THREE.Group;
  rightHip: THREE.Group;
  leftKnee: THREE.Group;
  rightKnee: THREE.Group;
}

/**
 * Realistic Sculpted 3D Human Runner Legs & Modern Athletic Sneakers
 * Anatomical Lathe-sculpted quad/calf track joggers, stitched reflective side stripe,
 * ribbed ankle socks, and multi-part curved sneakers (foam midsole, air heel cushion,
 * contoured toe cap, crisscross laces, padded collar, and rubber grip outsole).
 */
export function buildHumanLegsGroup(assets: SharedAssets): PlayerLegsRig {
  const group = new THREE.Group();

  const joggerFabricMat = new THREE.MeshStandardMaterial({
    color: 0x1c2536,
    roughness: 0.88,
    metalness: 0.04,
  });
  const sockMat = new THREE.MeshStandardMaterial({
    color: 0xe6ecf5,
    roughness: 0.92,
    metalness: 0.02,
  });
  const shoeMeshMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.72,
    metalness: 0.06,
  });
  const shoeOverlayMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.56,
    metalness: 0.14,
  });
  const midsoleFoamMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.45,
    metalness: 0.04,
  });
  const outsoleRubberMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.92,
    metalness: 0.04,
  });
  const airPodMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.48,
    roughness: 0.12,
    metalness: 0.25,
  });
  const pipingMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.25,
    roughness: 0.48,
    metalness: 0.2,
  });

  // Sculpted anatomical Lathe thigh profile (wider hip/quad -> tapered knee)
  const thighPoints = [
    new THREE.Vector2(0.056, 0.0),
    new THREE.Vector2(0.064, 0.05),
    new THREE.Vector2(0.078, 0.16),
    new THREE.Vector2(0.088, 0.3),
    new THREE.Vector2(0.092, 0.4),
  ];
  const thighLatheGeo = new THREE.LatheGeometry(thighPoints, 18);
  thighLatheGeo.rotateX(Math.PI / 2);

  // Sculpted anatomical Lathe calf profile (narrow ankle -> muscular calf belly -> knee)
  const calfPoints = [
    new THREE.Vector2(0.041, 0.0),
    new THREE.Vector2(0.045, 0.06),
    new THREE.Vector2(0.066, 0.2),
    new THREE.Vector2(0.064, 0.31),
    new THREE.Vector2(0.058, 0.36),
  ];
  const calfLatheGeo = new THREE.LatheGeometry(calfPoints, 18);
  calfLatheGeo.rotateX(Math.PI / 2);

  const buildSideLeg = (side: -1 | 1) => {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(side * 0.145, -0.43, -0.18);

    const thigh = new THREE.Mesh(thighLatheGeo, joggerFabricMat);
    thigh.scale.set(0.95, 1.06, 1.0);
    thigh.position.set(0, 0, -0.4);

    // Reflective athletic side seam running down outer thigh
    const thighPiping = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.014, 0.34), pipingMat);
    thighPiping.position.set(side * 0.076, 0.008, -0.2);

    // Sculpted ergonomic fabric knee joint + subtle articulated knee reinforcement
    const kneeJoint = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 12), joggerFabricMat);
    kneeJoint.scale.set(0.94, 0.98, 1.06);
    kneeJoint.position.set(0, 0.006, -0.4);
    const kneePatch = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), shoeOverlayMat);
    kneePatch.scale.set(1.0, 0.38, 1.25);
    kneePatch.position.set(0, 0.052, -0.4);
    hipPivot.add(thigh, thighPiping, kneeJoint, kneePatch);

    // Lower Leg (Sculpted Calf + Ribbed Athletic Sock)
    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, 0, -0.4);
    hipPivot.add(kneePivot);

    const calf = new THREE.Mesh(calfLatheGeo, joggerFabricMat);
    calf.scale.set(0.96, 1.04, 1.0);
    calf.position.set(0, 0, -0.36);

    const calfPiping = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.012, 0.26), pipingMat);
    calfPiping.position.set(side * 0.058, 0.004, -0.16);

    // Elastic jogger ankle cuff + exposed ribbed athletic sock
    const ankleCuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.044, 0.047, 0.036, 16).rotateX(Math.PI / 2),
      shoeOverlayMat,
    );
    ankleCuff.position.set(0, 0, -0.315);
    const sock = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.042, 0.046, 16).rotateX(Math.PI / 2),
      sockMat,
    );
    sock.position.set(0, 0, -0.352);
    kneePivot.add(calf, calfPiping, ankleCuff, sock);

    // Sculpted Modern Athletic Running Sneaker (zero boxy cubes!)
    const bootPivot = new THREE.Group();
    bootPivot.position.set(0, 0, -0.372);
    bootPivot.rotation.x = 0.22;
    kneePivot.add(bootPivot);

    // Padded sneaker collar hugging the ankle
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.046, 0.015, 10, 18),
      shoeOverlayMat,
    );
    collar.position.set(0, 0.004, 0.004);

    // Sculpted knitted upper vamp & rounded aerodynamic toe box
    const heelCounter = new THREE.Mesh(new THREE.SphereGeometry(0.052, 16, 12), shoeOverlayMat);
    heelCounter.scale.set(0.98, 1.08, 1.05);
    heelCounter.position.set(0, -0.006, -0.018);

    const midUpper = new THREE.Mesh(new THREE.SphereGeometry(0.054, 18, 14), shoeMeshMat);
    midUpper.scale.set(0.96, 1.55, 0.94);
    midUpper.position.set(0, 0.068, -0.012);

    const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), shoeOverlayMat);
    toeCap.scale.set(0.98, 1.05, 0.72);
    toeCap.position.set(0, 0.145, -0.018);

    // Curved tongue + 4 crisp athletic laces across the vamp
    const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.095, 0.016), shoeOverlayMat);
    tongue.rotation.x = 0.16;
    tongue.position.set(0, 0.062, 0.036);

    for (let l = 0; l < 4; l++) {
      const lace = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.056, 8), sockMat);
      lace.rotation.z = Math.PI / 2 + (l % 2 === 0 ? 0.14 : -0.14);
      lace.position.set(0, 0.042 + l * 0.02, 0.045 - l * 0.004);
      bootPivot.add(lace);
    }

    // Layered sculpted running midsole + visible cyan heel air-cushion pod + textured outsole
    const midsoleShape = new THREE.Shape();
    midsoleShape.moveTo(-0.048, -0.045);
    midsoleShape.quadraticCurveTo(-0.058, 0.055, -0.05, 0.165);
    midsoleShape.quadraticCurveTo(0, 0.215, 0.05, 0.165);
    midsoleShape.quadraticCurveTo(0.058, 0.055, 0.048, -0.045);
    midsoleShape.quadraticCurveTo(0, -0.068, -0.048, -0.045);
    const midsoleGeo = new THREE.ExtrudeGeometry(midsoleShape, {
      depth: 0.024,
      bevelEnabled: true,
      bevelSize: 0.005,
      bevelThickness: 0.004,
      bevelSegments: 2,
    });
    const midsole = new THREE.Mesh(midsoleGeo, midsoleFoamMat);
    midsole.position.set(0, 0, -0.062);

    const outsoleGeo = new THREE.ExtrudeGeometry(midsoleShape, {
      depth: 0.01,
      bevelEnabled: true,
      bevelSize: 0.003,
      bevelThickness: 0.002,
      bevelSegments: 1,
    });
    const outsole = new THREE.Mesh(outsoleGeo, outsoleRubberMat);
    outsole.position.set(0, 0, -0.072);

    const airPod = new THREE.Mesh(new THREE.BoxGeometry(0.106, 0.046, 0.015), airPodMat);
    airPod.position.set(0, -0.008, -0.05);

    const sideAccent = new THREE.Mesh(
      new THREE.BoxGeometry(0.108, 0.062, 0.012),
      pipingMat,
    );
    sideAccent.rotation.x = 0.2;
    sideAccent.position.set(0, 0.068, 0.0);

    bootPivot.add(collar, heelCounter, midUpper, toeCap, tongue, midsole, outsole, airPod, sideAccent);

    return { hipPivot, kneePivot };
  };

  const left = buildSideLeg(-1);
  const right = buildSideLeg(1);
  group.add(left.hipPivot, right.hipPivot);

  group.userData.legsSkinBindings = {
    pantsMats: [joggerFabricMat],
    overlayMats: [shoeOverlayMat],
    bootMats: [shoeMeshMat],
    soleMats: [midsoleFoamMat],
    ledMats: [airPodMat, pipingMat],
  };

  return {
    group,
    leftHip: left.hipPivot,
    rightHip: right.hipPivot,
    leftKnee: left.kneePivot,
    rightKnee: right.kneePivot,
  };
}

/**
 * Classic-Professional Precision Aerospace 3D Robot Legs & Exo-Runner Boots
 * Sculpted satin-titanium beveled thigh & shin plates, machined gunmetal chassis,
 * twin chrome hydraulic dampers with champagne-brass collars, circular rotary
 * precision knee joints, and contoured multi-part mechanical runner boots.
 */
export function buildRobotLegsGroup(assets: SharedAssets): PlayerLegsRig {
  const group = new THREE.Group();

  const localRobotArmorMat = assets.robotArmorMat.clone();
  const localRobotFrameMat = assets.robotFrameMat.clone();
  const localRobotBootMat = assets.robotArmorMat.clone();

  const brassAccentMat = new THREE.MeshStandardMaterial({
    color: 0xc9a36a,
    roughness: 0.22,
    metalness: 0.92,
  });
  const subtleCyanLedMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.35,
    roughness: 0.18,
    metalness: 0.2,
  });

  // Sculpted beveled thigh armor plate
  const thighPlateShape = new THREE.Shape();
  thighPlateShape.moveTo(-0.062, 0);
  thighPlateShape.lineTo(0.062, 0);
  thighPlateShape.lineTo(0.052, -0.31);
  thighPlateShape.lineTo(-0.052, -0.31);
  thighPlateShape.closePath();
  const thighPlateGeo = new THREE.ExtrudeGeometry(thighPlateShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelSize: 0.008,
    bevelThickness: 0.008,
    bevelSegments: 3,
  });
  thighPlateGeo.rotateX(Math.PI / 2);

  // Sculpted aerodynamic tapered shin greave plate
  const shinPlateShape = new THREE.Shape();
  shinPlateShape.moveTo(-0.048, 0);
  shinPlateShape.lineTo(0.048, 0);
  shinPlateShape.lineTo(0.036, -0.28);
  shinPlateShape.lineTo(-0.036, -0.28);
  shinPlateShape.closePath();
  const shinPlateGeo = new THREE.ExtrudeGeometry(shinPlateShape, {
    depth: 0.026,
    bevelEnabled: true,
    bevelSize: 0.007,
    bevelThickness: 0.007,
    bevelSegments: 3,
  });
  shinPlateGeo.rotateX(Math.PI / 2);

  const buildSideRobotLeg = (side: -1 | 1) => {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(side * 0.15, -0.43, -0.18);

    // 1. Machined Gunmetal Femur Chassis + Sculpted Satin-Titanium Thigh Shell
    const innerThigh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.054, 0.068, 0.39, 16),
      assets.robotFrameMat,
    );
    innerThigh.rotation.x = Math.PI / 2;
    innerThigh.position.set(0, 0, -0.195);

    const thighArmor = new THREE.Mesh(thighPlateGeo, assets.robotArmorMat);
    thighArmor.position.set(0, 0.054, -0.035);

    // Side structural chrome hydraulic damper piston + anodized brass collar
    const thighDamper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.011, 0.28, 12).rotateX(Math.PI / 2),
      assets.robotChromeMat,
    );
    thighDamper.position.set(side * 0.066, 0.005, -0.2);
    const thighCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 0.024, 12).rotateX(Math.PI / 2),
      brassAccentMat,
    );
    thighCollar.position.set(side * 0.066, 0.005, -0.13);

    const thighHairlineLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.005, 0.006, 0.22),
      subtleCyanLedMat,
    );
    thighHairlineLed.position.set(side * 0.064, 0.04, -0.195);

    // Precision Rotary Mechanical Knee Joint Assembly
    const kneeCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.052, 0.118, 20),
      assets.robotChromeMat,
    );
    kneeCore.rotation.z = Math.PI / 2;
    kneeCore.position.set(0, 0, -0.4);

    const kneeArmorCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.052, 16, 12),
      assets.robotArmorMat,
    );
    kneeArmorCap.scale.set(0.95, 0.65, 1.05);
    kneeArmorCap.position.set(0, 0.044, -0.4);

    const kneeBrassHub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.026, 0.128, 16),
      brassAccentMat,
    );
    kneeBrassHub.rotation.z = Math.PI / 2;
    kneeBrassHub.position.set(0, 0, -0.4);

    const kneeLed = new THREE.Mesh(
      new THREE.TorusGeometry(0.044, 0.0036, 8, 22),
      subtleCyanLedMat,
    );
    kneeLed.rotation.y = Math.PI / 2;
    kneeLed.position.set(side * 0.062, 0, -0.4);
    hipPivot.add(
      innerThigh,
      thighArmor,
      thighDamper,
      thighCollar,
      thighHairlineLed,
      kneeCore,
      kneeArmorCap,
      kneeBrassHub,
      kneeLed,
    );

    // 2. Precision Titanium Shin Greave + Dual Hydraulic Shock Pistons
    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, 0, -0.4);
    hipPivot.add(kneePivot);

    const shinShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.038, 0.05, 0.35, 16),
      assets.robotFrameMat,
    );
    shinShaft.rotation.x = Math.PI / 2;
    shinShaft.position.set(0, 0, -0.175);

    const shinGreave = new THREE.Mesh(shinPlateGeo, assets.robotArmorMat);
    shinGreave.position.set(0, 0.05, -0.035);

    // Twin chrome hydraulic stabilizer struts flanking the lower leg
    for (const sSide of [-1, 1]) {
      const piston = new THREE.Mesh(
        new THREE.CylinderGeometry(0.009, 0.009, 0.25, 10).rotateX(Math.PI / 2),
        assets.robotChromeMat,
      );
      piston.position.set(sSide * 0.048, -0.012, -0.175);
      const springRing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0125, 0.0125, 0.02, 10).rotateX(Math.PI / 2),
        brassAccentMat,
      );
      springRing.position.set(sSide * 0.048, -0.012, -0.12);
      kneePivot.add(piston, springRing);
    }

    const shinHairlineLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.008, 0.005, 0.2),
      subtleCyanLedMat,
    );
    shinHairlineLed.position.set(0, 0.06, -0.17);
    kneePivot.add(shinShaft, shinGreave, shinHairlineLed);

    // 3. Sculpted Aerospace Mechanical Runner Boot (beveled titanium armor + chrome ankle gimbal + carbon shock sole)
    const bootPivot = new THREE.Group();
    bootPivot.position.set(0, 0, -0.365);
    bootPivot.rotation.x = 0.22;
    kneePivot.add(bootPivot);

    const ankleJoint = new THREE.Mesh(
      new THREE.CylinderGeometry(0.034, 0.034, 0.11, 16),
      assets.robotChromeMat,
    );
    ankleJoint.rotation.z = Math.PI / 2;
    ankleJoint.position.set(0, 0.005, -0.004);

    const ankleBrassBolt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.118, 12),
      brassAccentMat,
    );
    ankleBrassBolt.rotation.z = Math.PI / 2;
    ankleBrassBolt.position.set(0, 0.005, -0.004);

    // Sculpted multi-part armored boot upper & beveled instep shield
    const bootMid = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 12), localRobotBootMat);
    bootMid.scale.set(0.98, 1.48, 0.92);
    bootMid.position.set(0, 0.066, -0.016);

    const bootToeShield = new THREE.Mesh(
      new THREE.SphereGeometry(0.052, 16, 12),
      assets.robotChromeMat,
    );
    bootToeShield.scale.set(0.96, 0.95, 0.72);
    bootToeShield.position.set(0, 0.142, -0.02);

    const bootHeelStabilizer = new THREE.Mesh(
      new THREE.BoxGeometry(0.088, 0.056, 0.055),
      assets.robotFrameMat,
    );
    bootHeelStabilizer.position.set(0, -0.022, -0.026);

    // Sculpted carbon-titanium shock-absorbing runner sole
    const soleShape = new THREE.Shape();
    soleShape.moveTo(-0.05, -0.052);
    soleShape.lineTo(-0.056, 0.155);
    soleShape.quadraticCurveTo(0, 0.212, 0.056, 0.155);
    soleShape.lineTo(0.05, -0.052);
    soleShape.closePath();
    const bootSoleGeo = new THREE.ExtrudeGeometry(soleShape, {
      depth: 0.024,
      bevelEnabled: true,
      bevelSize: 0.004,
      bevelThickness: 0.004,
      bevelSegments: 2,
    });
    const bootSole = new THREE.Mesh(bootSoleGeo, assets.robotFrameMat);
    bootSole.position.set(0, 0, -0.068);

    const heelLedBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.072, 0.012, 0.012),
      subtleCyanLedMat,
    );
    heelLedBar.position.set(0, -0.044, -0.052);

    bootPivot.add(
      ankleJoint,
      ankleBrassBolt,
      bootMid,
      bootToeShield,
      bootHeelStabilizer,
      bootSole,
      heelLedBar,
    );

    return { hipPivot, kneePivot };
  };

  const left = buildSideRobotLeg(-1);
  const right = buildSideRobotLeg(1);
  group.add(left.hipPivot, right.hipPivot);

  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      if (obj.material === assets.robotArmorMat) obj.material = localRobotArmorMat;
      else if (obj.material === assets.robotFrameMat) obj.material = localRobotFrameMat;
    }
  });
  group.userData.legsSkinBindings = {
    pantsMats: [localRobotArmorMat],
    overlayMats: [localRobotFrameMat],
    bootMats: [localRobotBootMat],
    soleMats: [brassAccentMat],
    ledMats: [subtleCyanLedMat],
  };

  return {
    group,
    leftHip: left.hipPivot,
    rightHip: right.hipPivot,
    leftKnee: left.kneePivot,
    rightKnee: right.kneePivot,
  };
}

function buildWheelMesh(assets: SharedAssets, radius: number, width: number): THREE.Group {
  const wheel = new THREE.Group();
  wheel.userData.animated = true;

  // Sculpted matte rubber tire carcass with smoother 22-segment radial profile
  const carcassWidth = width * 0.84;
  const tireGeo = new THREE.CylinderGeometry(radius, radius, carcassWidth, 22);
  tireGeo.rotateZ(Math.PI / 2);
  const tire = new THREE.Mesh(tireGeo, assets.tireRubberMat);
  tire.castShadow = false;
  wheel.add(tire);

  // Plump rounded pneumatic tire sidewall shoulders so wheels read like real radial tires from every angle
  const sidewallGeo = new THREE.TorusGeometry(radius * 0.83, width * 0.14, 8, 22);
  sidewallGeo.rotateY(Math.PI / 2);
  const sidewallL = new THREE.Mesh(sidewallGeo, assets.tireRubberMat);
  sidewallL.position.x = -carcassWidth * 0.42;
  const sidewallR = new THREE.Mesh(sidewallGeo, assets.tireRubberMat);
  sidewallR.position.x = carcassWidth * 0.42;
  wheel.add(sidewallL, sidewallR);

  // Flush subtle tread-block ribs around tire circumference (smooth round silhouette, zero blocky notches)
  const treadCount = 12;
  const treadGeo = new THREE.BoxGeometry(carcassWidth * 0.86, radius * 0.032, radius * 0.08);
  for (let i = 0; i < treadCount; i++) {
    const angle = (i / treadCount) * Math.PI * 2;
    const lug = new THREE.Mesh(treadGeo, assets.darkTrimMat);
    lug.position.set(0, Math.cos(angle) * (radius - 0.010), Math.sin(angle) * (radius - 0.010));
    lug.rotation.x = angle;
    wheel.add(lug);
  }

  // Deep dark inner wheel barrel / brake cavity for authentic automotive rim contrast
  const barrelGeo = new THREE.CylinderGeometry(radius * 0.68, radius * 0.68, width + 0.012, 18);
  barrelGeo.rotateZ(Math.PI / 2);
  const barrel = new THREE.Mesh(barrelGeo, assets.carGrilleMat);
  wheel.add(barrel);

  // Ventilated machined metallic brake rotor disc + anodized crimson performance brake caliper inside rim
  const rotorGeo = new THREE.CylinderGeometry(radius * 0.52, radius * 0.52, width * 0.72, 18);
  rotorGeo.rotateZ(Math.PI / 2);
  const rotor = new THREE.Mesh(rotorGeo, assets.alloyRimMat);
  const caliperGeo = new THREE.BoxGeometry(width * 0.86, radius * 0.26, radius * 0.18);
  const caliper = new THREE.Mesh(caliperGeo, assets.brakeCaliperMat);
  caliper.position.set(0, radius * 0.22, -radius * 0.36);
  caliper.rotation.x = 0.52;
  wheel.add(rotor, caliper);

  // Machined metallic outer rim lip rings on both wheel faces
  const lipGeo = new THREE.TorusGeometry(radius * 0.665, radius * 0.044, 8, 22);
  lipGeo.rotateY(Math.PI / 2);
  const lipL = new THREE.Mesh(lipGeo, assets.alloyRimMat);
  lipL.position.x = -width * 0.49;
  const lipR = new THREE.Mesh(lipGeo, assets.alloyRimMat);
  lipR.position.x = width * 0.49;
  wheel.add(lipL, lipR);

  // Deep-dish 5-twin-spoke forged alloy Y-star wheel
  const spokeCount = 5;
  const twinSpokeGeo = new THREE.BoxGeometry(width + 0.028, radius * 0.56, radius * 0.050);
  const lugBoltGeo = new THREE.CylinderGeometry(radius * 0.032, radius * 0.032, width + 0.05, 6);
  lugBoltGeo.rotateZ(Math.PI / 2);
  for (let i = 0; i < spokeCount; i++) {
    const baseAngle = (i / spokeCount) * Math.PI * 2;
    for (const spread of [-0.14, 0.14] as const) {
      const a = baseAngle + spread;
      const spoke = new THREE.Mesh(twinSpokeGeo, assets.alloyRimMat);
      spoke.position.set(0, Math.cos(a) * (radius * 0.35), Math.sin(a) * (radius * 0.35));
      spoke.rotation.x = baseAngle + spread * 1.45;
      wheel.add(spoke);
    }
    const lugBolt = new THREE.Mesh(lugBoltGeo, assets.carGrilleMat);
    lugBolt.position.set(
      0,
      Math.cos(baseAngle + 0.31) * (radius * 0.145),
      Math.sin(baseAngle + 0.31) * (radius * 0.145),
    );
    wheel.add(lugBolt);
  }

  // Metallic center-lock hub ring & dark center cap
  const hubGeo = new THREE.CylinderGeometry(radius * 0.21, radius * 0.21, width + 0.036, 14);
  hubGeo.rotateZ(Math.PI / 2);
  const hub = new THREE.Mesh(hubGeo, assets.alloyRimMat);
  const capGeo = new THREE.CylinderGeometry(radius * 0.105, radius * 0.105, width + 0.048, 12);
  capGeo.rotateZ(Math.PI / 2);
  const cap = new THREE.Mesh(capGeo, assets.carGrilleMat);
  wheel.add(hub, cap);

  batchStaticSegmentGroup(wheel);
  return wheel;
}

/**
 * Composite Showroom-Grade Realistic 3D Traffic Cars (facing oncoming +Z toward the runner):
 * - Style 0: Executive M-Sport Performance Coupe (sculpted hood dome, twin kidney grilles,
 *   quad angel-eye projectors + LED DRLs, forged carbon aero splitter, ducktail, quad exhausts)
 * - Style 1: Modern Executive Notchback Sedan (3-box notchback rear boot, slatted chrome grille,
 *   smoked projector headlamps, fog lights, full chrome beltline & DLO window surrounds)
 * - Style 2: Modern Performance Urban SUV / Hyper-Crossover (raised greenhouse, brushed alloy
 *   roof rails, muscular wheel-arch cladding, full-width front crystalline LED lightbar + split
 *   matrix headlamps, front/rear skid diffusers & roof spoiler)
 */
let sharedCarContactShadowGeo: THREE.PlaneGeometry | null = null;
let sharedCarContactShadowMat: THREE.MeshBasicMaterial | null = null;

interface HeadlightOpticTextures {
  beamConeTex: THREE.CanvasTexture;
  flareTex: THREE.CanvasTexture;
  roadWashTex: THREE.CanvasTexture;
}
let _headlightOpticCache: HeadlightOpticTextures | null = null;

function getHeadlightOpticTextures(): HeadlightOpticTextures {
  if (_headlightOpticCache) return _headlightOpticCache;

  // 1. Axial-faded volumetric light beam cone texture (bright at lens tip, feathered to 0 in air)
  const beamCanvas = document.createElement('canvas');
  beamCanvas.width = 64;
  beamCanvas.height = 256;
  const bctx = beamCanvas.getContext('2d');
  if (bctx) {
    const grad = bctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, 'rgba(255, 252, 240, 0.92)');
    grad.addColorStop(0.14, 'rgba(244, 249, 255, 0.62)');
    grad.addColorStop(0.42, 'rgba(220, 238, 255, 0.24)');
    grad.addColorStop(0.75, 'rgba(195, 224, 255, 0.06)');
    grad.addColorStop(1.0, 'rgba(180, 215, 255, 0.0)');
    bctx.fillStyle = grad;
    bctx.fillRect(0, 0, 64, 256);
  }
  const beamConeTex = new THREE.CanvasTexture(beamCanvas);
  beamConeTex.colorSpace = THREE.SRGBColorSpace;

  // 2. Photographic anamorphic automotive LED headlight flare (crisp star core + subtle horizontal lens streak)
  const flareCanvas = document.createElement('canvas');
  flareCanvas.width = 256;
  flareCanvas.height = 128;
  const fctx = flareCanvas.getContext('2d');
  if (fctx) {
    fctx.clearRect(0, 0, 256, 128);
    // Outer soft cool-white halo
    const halo = fctx.createRadialGradient(128, 64, 2, 128, 64, 62);
    halo.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    halo.addColorStop(0.18, 'rgba(245, 250, 255, 0.72)');
    halo.addColorStop(0.46, 'rgba(205, 228, 255, 0.20)');
    halo.addColorStop(1.0, 'rgba(180, 215, 255, 0.0)');
    fctx.fillStyle = halo;
    fctx.fillRect(0, 0, 256, 128);

    // Subtle horizontal optical anamorphic flare streak (real cinema camera lens look)
    fctx.save();
    fctx.translate(128, 64);
    fctx.scale(1.0, 0.09);
    const streak = fctx.createRadialGradient(0, 0, 2, 0, 0, 124);
    streak.addColorStop(0.0, 'rgba(255, 255, 255, 0.95)');
    streak.addColorStop(0.28, 'rgba(218, 236, 255, 0.45)');
    streak.addColorStop(0.65, 'rgba(165, 205, 255, 0.14)');
    streak.addColorStop(1.0, 'rgba(140, 190, 255, 0.0)');
    fctx.fillStyle = streak;
    fctx.beginPath();
    fctx.arc(0, 0, 124, 0, Math.PI * 2);
    fctx.fill();
    fctx.restore();
  }
  const flareTex = new THREE.CanvasTexture(flareCanvas);
  flareTex.colorSpace = THREE.SRGBColorSpace;

  // 3. Twin projector low-beam asphalt road wash with crisp automotive cutoff pattern
  const washCanvas = document.createElement('canvas');
  washCanvas.width = 256;
  washCanvas.height = 256;
  const wctx = washCanvas.getContext('2d');
  if (wctx) {
    wctx.clearRect(0, 0, 256, 256);
    for (const cx of [78, 178]) {
      const g = wctx.createRadialGradient(cx, 214, 4, cx, 122, 114);
      g.addColorStop(0.0, 'rgba(255, 250, 232, 0.88)');
      g.addColorStop(0.24, 'rgba(248, 248, 255, 0.50)');
      g.addColorStop(0.60, 'rgba(214, 232, 255, 0.16)');
      g.addColorStop(1.0, 'rgba(180, 210, 255, 0.0)');
      wctx.fillStyle = g;
      wctx.beginPath();
      wctx.ellipse(cx, 128, 68, 118, 0, 0, Math.PI * 2);
      wctx.fill();
    }
    // Fade top and bottom cleanly to zero so zero rectangular plane edge ever appears
    wctx.globalCompositeOperation = 'destination-in';
    const mask = wctx.createLinearGradient(0, 0, 0, 256);
    mask.addColorStop(0.0, 'rgba(0,0,0,0)');
    mask.addColorStop(0.24, 'rgba(0,0,0,1)');
    mask.addColorStop(0.88, 'rgba(0,0,0,1)');
    mask.addColorStop(1.0, 'rgba(0,0,0,0)');
    wctx.fillStyle = mask;
    wctx.fillRect(0, 0, 256, 256);
    wctx.globalCompositeOperation = 'source-over';
  }
  const roadWashTex = new THREE.CanvasTexture(washCanvas);
  roadWashTex.colorSpace = THREE.SRGBColorSpace;

  _headlightOpticCache = { beamConeTex, flareTex, roadWashTex };
  return _headlightOpticCache;
}

export function buildModernCarGroup(assets: SharedAssets, variant: number): THREE.Group {
  const group = new THREE.Group();
  const carStyle = Math.abs(variant) % 3;
  const isBmwLook = carStyle === 0;
  const isSuvLook = carStyle === 2;
  const paintMat = assets.carPaintMats[Math.abs(variant) % assets.carPaintMats.length];

  // Grounded ambient-occlusion contact shadow decal anchoring chassis onto wet asphalt
  if (!sharedCarContactShadowGeo) {
    sharedCarContactShadowGeo = new THREE.PlaneGeometry(2.26, 4.9);
    sharedCarContactShadowGeo.rotateX(-Math.PI / 2);
  }
  if (!sharedCarContactShadowMat) {
    sharedCarContactShadowMat = new THREE.MeshBasicMaterial({
      color: 0x010308,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
  }
  const contactShadow = new THREE.Mesh(sharedCarContactShadowGeo, sharedCarContactShadowMat);
  contactShadow.position.set(0, 0.03, 0.02);
  group.add(contactShadow);

  // Separate sprung chassis group above wheels so suspension bounce animates cleanly
  const chassis = new THREE.Group();
  group.add(chassis);

  // 1. Sculpted aerodynamic clearcoat body with genuine carved wheel arches
  const body = new THREE.Mesh(assets.carBodyGeo, paintMat);
  body.castShadow = true;
  body.receiveShadow = true;
  chassis.add(body);

  // Sculpted hood power-dome bulge, twin bonnet character creases, nose emblem, ADAS radar & dark underbody pan
  const hoodDome = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.06, 1.06), paintMat);
  hoodDome.position.set(0, 0.90, 1.48);
  hoodDome.rotation.x = 0.11;
  const hoodCreaseGeo = new THREE.BoxGeometry(0.055, 0.035, 1.18);
  const hoodCreaseL = new THREE.Mesh(hoodCreaseGeo, paintMat);
  hoodCreaseL.position.set(-0.56, 0.885, 1.47);
  hoodCreaseL.rotation.set(0.115, 0.07, 0);
  const hoodCreaseR = new THREE.Mesh(hoodCreaseGeo, paintMat);
  hoodCreaseR.position.set(0.56, 0.885, 1.47);
  hoodCreaseR.rotation.set(0.115, -0.07, 0);
  const noseEmblemRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.062, 0.062, 0.025, 12),
    assets.alloyRimMat,
  );
  noseEmblemRing.position.set(0, 0.815, 2.13);
  noseEmblemRing.rotation.x = 0.26;
  const noseEmblemCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.042, 0.03, 10),
    assets.carGrilleMat,
  );
  noseEmblemCore.position.set(0, 0.817, 2.132);
  noseEmblemCore.rotation.x = 0.26;
  const adasRadar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.05), assets.carGrilleMat);
  adasRadar.position.set(0, 0.42, 2.28);
  const underbody = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.14, 3.92), assets.carGrilleMat);
  underbody.position.set(0, 0.34, 0.02);
  chassis.add(
    hoodDome,
    hoodCreaseL,
    hoodCreaseR,
    noseEmblemRing,
    noseEmblemCore,
    adasRadar,
    underbody,
  );

  // Dark matte wheel-well inner liners & smooth contoured arch flare lips around all 4 carved wheel arches
  const linerGeo = new THREE.CylinderGeometry(0.43, 0.43, 0.34, 16, 1, false, 0, Math.PI);
  linerGeo.rotateZ(Math.PI / 2);
  const archFlareGeo = new THREE.TorusGeometry(0.455, isSuvLook ? 0.044 : 0.030, 8, 18, Math.PI);
  archFlareGeo.rotateY(Math.PI / 2);
  const paintedLipGeo = new THREE.TorusGeometry(0.482, 0.024, 8, 18, Math.PI);
  paintedLipGeo.rotateY(Math.PI / 2);
  const tumbleZ = isSuvLook ? 0.22 : 0.34;
  for (const side of [-1, 1] as const) {
    for (const wz of [1.36, -1.34]) {
      const liner = new THREE.Mesh(linerGeo, assets.carGrilleMat);
      liner.position.set(side * 0.78, 0.36, wz);
      const archFlare = new THREE.Mesh(archFlareGeo, assets.darkTrimMat);
      archFlare.position.set(side * (isSuvLook ? 0.915 : 0.905), 0.35, wz);
      const paintedLip = new THREE.Mesh(paintedLipGeo, paintMat);
      paintedLip.position.set(side * 0.895, 0.355, wz);
      chassis.add(liner, archFlare, paintedLip);
    }

    // Forged carbon-fiber / rugged lower side aero skirt, chrome DLO window trim, amber fender marker & flush handles
    const sideSkirt = new THREE.Mesh(
      new THREE.BoxGeometry(isSuvLook ? 0.13 : 0.11, isSuvLook ? 0.15 : 0.11, 1.72),
      isSuvLook ? assets.darkTrimMat : assets.carbonFiberMat,
    );
    sideSkirt.position.set(side * 0.91, 0.30, 0.0);
    const sideSkirtTrim = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.024, 1.66), assets.alloyRimMat);
    sideSkirtTrim.position.set(side * 0.96, 0.29, 0.0);
    const fenderVent = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.18), assets.carbonFiberMat);
    fenderVent.position.set(side * 0.92, 0.70, 0.84);
    const sideMarker = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.038, 0.12), assets.neonAmberMat);
    sideMarker.position.set(side * 0.926, 0.56, 1.78);
    const doorHandleF = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.035, 0.18), assets.alloyRimMat);
    doorHandleF.position.set(side * 0.925, 0.93, 0.22);
    const doorHandleR = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.035, 0.18), assets.alloyRimMat);
    doorHandleR.position.set(side * 0.925, 0.94, -0.58);
    // Sculpted side body-line crease & dark shadow sill molding so doors catch crisp specular highlights
    const doorCrease = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.040, 1.60), paintMat);
    doorCrease.position.set(side * 0.922, 0.82, -0.14);
    const doorShadowGap = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.018, 1.46), assets.carGrilleMat);
    doorShadowGap.position.set(side * 0.918, 0.44, -0.12);

    // Genuine inward-canted tumblehome pillars, body-colored roof cant-rails & C-pillars + DLO chrome window trim
    const aPillarTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.065, isSuvLook ? 0.86 : 0.78, 0.08),
      paintMat,
    );
    aPillarTrim.position.set(side * (isSuvLook ? 0.75 : 0.72), isSuvLook ? 1.33 : 1.23, 0.66);
    aPillarTrim.rotation.set(isSuvLook ? -0.76 : -0.94, 0, side * tumbleZ);
    const bPillar = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, isSuvLook ? 0.64 : 0.44, 0.11),
      assets.carGrilleMat,
    );
    bPillar.position.set(side * (isSuvLook ? 0.77 : 0.74), isSuvLook ? 1.34 : 1.23, -0.22);
    bPillar.rotation.z = side * tumbleZ;

    const cPillar = new THREE.Mesh(
      new THREE.BoxGeometry(0.075, isSuvLook ? 0.78 : 0.90, 0.16),
      paintMat,
    );
    cPillar.position.set(side * (isSuvLook ? 0.75 : 0.72), isSuvLook ? 1.34 : 1.23, isSuvLook ? -1.80 : -1.16);
    cPillar.rotation.set(isSuvLook ? 0.64 : 1.00, 0, side * tumbleZ);

    const cantRail = new THREE.Mesh(
      new THREE.BoxGeometry(0.075, 0.065, isSuvLook ? 1.98 : 1.16),
      paintMat,
    );
    cantRail.position.set(side * (isSuvLook ? 0.67 : 0.63), isSuvLook ? 1.66 : 1.46, isSuvLook ? -0.60 : -0.22);

    const dloLower = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.022, isSuvLook ? 2.48 : 1.88),
      assets.alloyRimMat,
    );
    dloLower.position.set(side * 0.84, 1.04, isSuvLook ? -0.44 : -0.22);
    const dloUpper = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.022, isSuvLook ? 1.88 : 1.14),
      assets.alloyRimMat,
    );
    dloUpper.position.set(side * (isSuvLook ? 0.70 : 0.65), isSuvLook ? 1.64 : 1.44, isSuvLook ? -0.58 : -0.22);
    const roofRail = new THREE.Mesh(
      new THREE.BoxGeometry(isSuvLook ? 0.055 : 0.042, isSuvLook ? 0.055 : 0.028, isSuvLook ? 1.86 : 1.06),
      assets.alloyRimMat,
    );
    roofRail.position.set(side * (isSuvLook ? 0.60 : 0.56), isSuvLook ? 1.72 : 1.52, isSuvLook ? -0.58 : -0.22);
    chassis.add(
      sideSkirt,
      sideSkirtTrim,
      fenderVent,
      sideMarker,
      doorHandleF,
      doorHandleR,
      doorCrease,
      doorShadowGap,
      aPillarTrim,
      bPillar,
      cPillar,
      cantRail,
      dloLower,
      dloUpper,
      roofRail,
    );
  }

  // 2. Seamless Tapered Extruded Tumblehome Greenhouse + Wipers & Hood Vents
  const cabinGlass = new THREE.Mesh(
    isSuvLook ? assets.suvCabinGeo : assets.sedanCabinGeo,
    assets.carGlassMat,
  );
  cabinGlass.castShadow = true;
  chassis.add(cabinGlass);

  const sunStrip = new THREE.Mesh(
    new THREE.BoxGeometry(1.26, 0.08, 0.06),
    assets.carGrilleMat,
  );
  sunStrip.position.set(0, isSuvLook ? 1.56 : 1.40, isSuvLook ? 0.44 : 0.40);
  sunStrip.rotation.x = isSuvLook ? -0.76 : -0.94;
  chassis.add(sunStrip);
  const wiperGeo = new THREE.BoxGeometry(0.46, 0.022, 0.024);
  const wiperL = new THREE.Mesh(wiperGeo, assets.darkTrimMat);
  wiperL.position.set(-0.28, 1.04, 0.94);
  wiperL.rotation.set(-0.32, 0.08, 0.16);
  const wiperR = new THREE.Mesh(wiperGeo, assets.darkTrimMat);
  wiperR.position.set(0.26, 1.04, 0.94);
  wiperR.rotation.set(-0.32, -0.05, 0.14);
  const hoodVentGeo = new THREE.BoxGeometry(0.26, 0.026, 0.24);
  const hoodVentL = new THREE.Mesh(hoodVentGeo, assets.carGrilleMat);
  hoodVentL.position.set(-0.42, 0.91, 1.54);
  hoodVentL.rotation.x = 0.11;
  const hoodVentR = new THREE.Mesh(hoodVentGeo, assets.carGrilleMat);
  hoodVentR.position.set(0.42, 0.91, 1.54);
  hoodVentR.rotation.x = 0.11;
  chassis.add(wiperL, wiperR, hoodVentL, hoodVentR);

  if (isSuvLook) {
    // Tapered Performance SUV painted roof cap, panoramic sunroof & roof spoiler
    const suvRoofCap = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.07, 1.94), paintMat);
    suvRoofCap.position.set(0, 1.66, -0.60);
    suvRoofCap.castShadow = true;
    const suvSunroof = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.035, 1.42), assets.carGlassMat);
    suvSunroof.position.set(0, 1.69, -0.52);
    const suvSharkFin = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.12, 0.22), paintMat);
    suvSharkFin.position.set(0, 1.74, -1.42);
    const suvRoofWing = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.075, 0.24), assets.carbonFiberMat);
    suvRoofWing.position.set(0, 1.66, -1.64);
    chassis.add(suvRoofCap, suvSunroof, suvSharkFin, suvRoofWing);
  } else {
    // Tapered coupe/sedan painted roof panel, sunroof & shark-fin antenna
    const sedanRoofCap = new THREE.Mesh(
      new THREE.BoxGeometry(1.26, 0.07, isBmwLook ? 1.12 : 1.14),
      paintMat,
    );
    sedanRoofCap.position.set(0, 1.46, -0.22);
    sedanRoofCap.castShadow = true;
    const sunroof = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.035, 0.82), assets.carGlassMat);
    sunroof.position.set(0, 1.49, -0.18);
    const sharkFin = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.12, 0.22), paintMat);
    sharkFin.position.set(0, 1.54, -0.66);
    chassis.add(sedanRoofCap, sunroof, sharkFin);
  }

  if (isBmwLook) {
    // --- STYLE 0: EXECUTIVE M-SPORT PERFORMANCE COUPE ---
    for (const gx of [-0.26, 0.26]) {
      const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.32, 0.10), assets.alloyRimMat);
      bezel.position.set(gx, 0.56, 2.26);
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.25, 0.12), assets.carGrilleMat);
      core.position.set(gx, 0.56, 2.27);
      const kidneyAccent = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.025, 0.13), assets.alloyRimMat);
      kidneyAccent.position.set(gx, 0.70, 2.27);
      chassis.add(bezel, core, kidneyAccent);
      for (const sx of [-0.10, 0.0, 0.10]) {
        const vSlat = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.23, 0.13), assets.darkTrimMat);
        vSlat.position.set(gx + sx, 0.56, 2.275);
        chassis.add(vSlat);
      }
    }

    const splitter = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.10, 0.24), assets.carbonFiberMat);
    splitter.position.set(0, 0.29, 2.24);
    const splitterLip = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.026, 0.26), assets.alloyRimMat);
    splitterLip.position.set(0, 0.25, 2.25);
    const mIntakeL = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.17, 0.11), assets.carGrilleMat);
    mIntakeL.position.set(-0.68, 0.43, 2.25);
    const mIntakeR = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.17, 0.11), assets.carGrilleMat);
    mIntakeR.position.set(0.68, 0.43, 2.25);
    const fangGeo = new THREE.BoxGeometry(0.045, 0.22, 0.14);
    const fangL = new THREE.Mesh(fangGeo, assets.alloyRimMat);
    fangL.position.set(-0.84, 0.44, 2.26);
    const fangR = new THREE.Mesh(fangGeo, assets.alloyRimMat);
    fangR.position.set(0.84, 0.44, 2.26);
    chassis.add(splitter, splitterLip, mIntakeL, mIntakeR, fangL, fangR);

    const innerLensGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.05, 10);
    innerLensGeo.rotateX(Math.PI / 2);
    for (const side of [-1, 1] as const) {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.18, 0.08), assets.carGrilleMat);
      pod.position.set(side * 0.67, 0.69, 2.24);
      chassis.add(pod);
      for (const offset of [0.57, 0.77]) {
        const halo = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.017, 8, 16), assets.headlightMat);
        halo.position.set(side * offset, 0.68, 2.27);
        const lens = new THREE.Mesh(innerLensGeo, assets.alloyRimMat);
        lens.position.set(side * offset, 0.68, 2.255);
        chassis.add(halo, lens);
      }
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.036, 0.10), assets.headlightMat);
      brow.position.set(side * 0.67, 0.76, 2.26);
      brow.rotation.z = side * 0.07;
      chassis.add(brow);
    }

    const frontPlate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.04), assets.licensePlateMat);
    frontPlate.position.set(0, 0.36, 2.31);
    const rearPlate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.04), assets.licensePlateMat);
    rearPlate.position.set(0, 0.56, -2.26);
    const ducktail = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.10, 0.20), assets.carbonFiberMat);
    ducktail.position.set(0, 1.04, -2.18);
    const rearDiffuser = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.18, 0.14), assets.carbonFiberMat);
    rearDiffuser.position.set(0, 0.34, -2.23);
    const rearBadge = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.03, 10), assets.alloyRimMat);
    rearBadge.rotation.x = Math.PI / 2;
    rearBadge.position.set(0, 0.90, -2.25);
    chassis.add(frontPlate, rearPlate, ducktail, rearDiffuser, rearBadge);
    for (const fx of [-0.28, -0.10, 0.10, 0.28]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.15, 0.16), assets.carbonFiberMat);
      fin.position.set(fx, 0.33, -2.26);
      chassis.add(fin);
    }

    const exhGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.15, 10);
    exhGeo.rotateX(Math.PI / 2);
    for (const ex of [-0.62, -0.47, 0.47, 0.62]) {
      const tip = new THREE.Mesh(exhGeo, assets.alloyRimMat);
      tip.position.set(ex, 0.31, -2.26);
      chassis.add(tip);
    }
  } else if (isSuvLook) {
    // --- STYLE 2: MODERN PERFORMANCE URBAN SUV / HYPER-CROSSOVER ---
    // Full-width crystalline LED DRL lightbar + lower split matrix projector headlamps
    const drlLightbar = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.045, 0.09), assets.headlightMat);
    drlLightbar.position.set(0, 0.77, 2.265);
    const grilleFrame = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.38, 0.09), assets.darkTrimMat);
    grilleFrame.position.set(0, 0.52, 2.255);
    const grilleMesh = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.32, 0.11), assets.carGrilleMat);
    grilleMesh.position.set(0, 0.52, 2.265);
    const frontSkid = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.12, 0.22), assets.alloyRimMat);
    frontSkid.position.set(0, 0.29, 2.23);
    const suvPlate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.04), assets.licensePlateMat);
    suvPlate.position.set(0, 0.39, 2.32);
    chassis.add(drlLightbar, grilleFrame, grilleMesh, frontSkid, suvPlate);
    for (const gx of [-0.36, -0.18, 0.0, 0.18, 0.36]) {
      const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.28, 0.12), assets.alloyRimMat);
      vBar.position.set(gx, 0.52, 2.275);
      chassis.add(vBar);
    }
    for (const side of [-1, 1] as const) {
      const lowerPod = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.09), assets.carGrilleMat);
      lowerPod.position.set(side * 0.74, 0.54, 2.25);
      const matrixTop = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.055, 0.11), assets.headlightMat);
      matrixTop.position.set(side * 0.74, 0.58, 2.265);
      const matrixBot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.11), assets.headlightMat);
      matrixBot.position.set(side * 0.74, 0.49, 2.265);
      const amberSignal = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.028, 0.105), assets.neonAmberMat);
      amberSignal.position.set(side * 0.78, 0.73, 2.265);
      chassis.add(lowerPod, matrixTop, matrixBot, amberSignal);
    }

    // Muscular SUV tailgate, brushed alloy skid diffuser & dual wide sport exhausts
    const tailgate = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.68, 0.42), paintMat);
    tailgate.position.set(0, 0.88, -2.04);
    const rearSkid = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.16, 0.16), assets.alloyRimMat);
    rearSkid.position.set(0, 0.34, -2.26);
    const rearPlate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.04), assets.licensePlateMat);
    rearPlate.position.set(0, 0.58, -2.27);
    const rearBadge = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.03, 10), assets.alloyRimMat);
    rearBadge.rotation.x = Math.PI / 2;
    rearBadge.position.set(0, 1.06, -2.26);
    chassis.add(tailgate, rearSkid, rearPlate, rearBadge);
    for (const ex of [-0.58, 0.58]) {
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.13), assets.alloyRimMat);
      tip.position.set(ex, 0.32, -2.29);
      chassis.add(tip);
    }
  } else {
    // --- STYLE 1: MODERN EXECUTIVE NOTCHBACK SEDAN ---
    const bootDeck = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.52, 0.68), paintMat);
    bootDeck.position.set(0, 0.74, -1.94);
    bootDeck.castShadow = true;
    const chromeTrimBar = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.048, 0.05), assets.alloyRimMat);
    chromeTrimBar.position.set(0, 0.85, -2.28);
    const chromeBelt = new THREE.Mesh(new THREE.BoxGeometry(1.83, 0.036, 1.54), assets.alloyRimMat);
    chromeBelt.position.set(0, 1.03, -0.22);
    const sedanValance = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.15, 0.14), assets.carbonFiberMat);
    sedanValance.position.set(0, 0.34, -2.27);
    const rearPlate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.04), assets.licensePlateMat);
    rearPlate.position.set(0, 0.58, -2.30);
    const rearBadge = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.03, 10), assets.alloyRimMat);
    rearBadge.rotation.x = Math.PI / 2;
    rearBadge.position.set(0, 0.91, -2.29);
    chassis.add(bootDeck, chromeTrimBar, chromeBelt, sedanValance, rearPlate, rearBadge);
    for (const ex of [-0.56, 0.56]) {
      const trapTip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.068, 0.12), assets.alloyRimMat);
      trapTip.position.set(ex, 0.32, -2.31);
      chassis.add(trapTip);
    }

    const grilleBox = new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.32, 0.10), assets.carGrilleMat);
    grilleBox.position.set(0, 0.52, 2.26);
    const grilleSurround = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.36, 0.08), assets.alloyRimMat);
    grilleSurround.position.set(0, 0.52, 2.25);
    const chinDam = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.10, 0.20), assets.carbonFiberMat);
    chinDam.position.set(0, 0.29, 2.22);
    chassis.add(grilleSurround, grilleBox, chinDam);
    for (const sy of [0.43, 0.49, 0.55, 0.61]) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.022, 0.12), assets.alloyRimMat);
      slat.position.set(0, sy, 2.27);
      chassis.add(slat);
    }

    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.05), assets.licensePlateMat);
    plate.position.set(0, 0.35, 2.31);
    const hlPodGeo = new THREE.BoxGeometry(0.44, 0.16, 0.08);
    const hlGeo = new THREE.BoxGeometry(0.36, 0.075, 0.10);
    const drlGeo = new THREE.BoxGeometry(0.40, 0.028, 0.105);
    const fogGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.09, 10);
    fogGeo.rotateX(Math.PI / 2);
    const wingBladeGeo = new THREE.BoxGeometry(0.28, 0.028, 0.08);
    for (const side of [-1, 1] as const) {
      const pod = new THREE.Mesh(hlPodGeo, assets.carGrilleMat);
      pod.position.set(side * 0.68, 0.69, 2.24);
      pod.rotation.z = side * -0.05;
      const hl = new THREE.Mesh(hlGeo, assets.headlightMat);
      hl.position.set(side * 0.68, 0.68, 2.26);
      hl.rotation.z = side * -0.05;
      const drl = new THREE.Mesh(drlGeo, assets.headlightMat);
      drl.position.set(side * 0.68, 0.75, 2.265);
      drl.rotation.z = side * -0.05;
      const fog = new THREE.Mesh(fogGeo, assets.headlightMat);
      fog.position.set(side * 0.69, 0.40, 2.26);
      const wingBlade = new THREE.Mesh(wingBladeGeo, assets.alloyRimMat);
      wingBlade.position.set(side * 0.72, 0.45, 2.255);
      chassis.add(pod, hl, drl, fog, wingBlade);
    }
    chassis.add(plate);
  }

  // Multi-element smoked rear LED taillight housings, ruby blades, amber indicators & white reverse optics (rear -Z)
  const tlZ = isBmwLook ? -2.25 : isSuvLook ? -2.27 : -2.30;
  const tlY = isSuvLook ? 0.90 : 0.79;
  const tlHousing = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.145, 0.065), assets.carGrilleMat);
  tlHousing.position.set(0, tlY - 0.005, tlZ + 0.012);
  const tlBar = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.042, 0.074), assets.taillightMat);
  tlBar.position.set(0, tlY + 0.01, tlZ);
  const tlGeo = new THREE.BoxGeometry(0.44, 0.11, 0.088);
  const tlL = new THREE.Mesh(tlGeo, assets.taillightMat);
  tlL.position.set(-0.61, tlY - 0.012, tlZ);
  const tlR = new THREE.Mesh(tlGeo, assets.taillightMat);
  tlR.position.set(0.61, tlY - 0.012, tlZ);
  const revGeo = new THREE.BoxGeometry(0.22, 0.032, 0.092);
  const revL = new THREE.Mesh(revGeo, assets.alloyRimMat);
  revL.position.set(-0.52, tlY - 0.046, tlZ - 0.004);
  const revR = new THREE.Mesh(revGeo, assets.alloyRimMat);
  revR.position.set(0.52, tlY - 0.046, tlZ - 0.004);
  const indGeo = new THREE.BoxGeometry(0.18, 0.026, 0.094);
  const indL = new THREE.Mesh(indGeo, assets.neonAmberMat);
  indL.position.set(-0.74, tlY - 0.046, tlZ - 0.004);
  const indR = new THREE.Mesh(indGeo, assets.neonAmberMat);
  indR.position.set(0.74, tlY - 0.046, tlZ - 0.004);
  chassis.add(tlHousing, tlBar, tlL, tlR, revL, revR, indL, indR);

  // Stalk-mounted aerodynamic side wing mirrors with amber/white LED turn-signal strip
  const mirrorStalkGeo = new THREE.BoxGeometry(0.14, 0.04, 0.08);
  const mirrorCapGeo = new THREE.BoxGeometry(0.18, 0.09, 0.13);
  const mirrorLedGeo = new THREE.BoxGeometry(0.12, 0.02, 0.025);
  for (const side of [-1, 1] as const) {
    const stalk = new THREE.Mesh(mirrorStalkGeo, assets.carGrilleMat);
    stalk.position.set(side * 0.90, 1.01, 0.56);
    const cap = new THREE.Mesh(mirrorCapGeo, paintMat);
    cap.position.set(side * 1.01, 1.04, 0.54);
    const led = new THREE.Mesh(mirrorLedGeo, assets.neonAmberMat);
    led.position.set(side * 1.02, 1.04, 0.61);
    chassis.add(stalk, cap, led);
  }

  // Four high-contrast 5-spoke rotating wheels seated flush inside the carved wheel arches (grounded at Y = 0)
  const wheelRadius = 0.37;
  const wheelWidth = 0.28;
  const wheelOffsets: Array<[number, number]> = [
    [-0.92, 1.36],
    [0.92, 1.36],
    [-0.92, -1.34],
    [0.92, -1.34],
  ];
  const wheels: THREE.Group[] = [];
  for (const [wx, wz] of wheelOffsets) {
    const wheel = buildWheelMesh(assets, wheelRadius, wheelWidth);
    wheel.position.set(wx, wheelRadius, wz);
    group.add(wheel);
    wheels.push(wheel);
  }

  // Ground contact shadow disc
  const shadow = new THREE.Mesh(assets.shadowGeo, assets.shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(2.55, 5.2, 1);
  shadow.position.set(0, 0.015, 0);
  group.add(shadow);

  // Realistic optical LED projector headlight cones, anamorphic lens flares & twin-beam asphalt road wash
  const hlOptics = getHeadlightOpticTextures();
  const flashConeMat = new THREE.MeshBasicMaterial({
    map: hlOptics.beamConeTex,
    color: 0xf4f8ff,
    transparent: true,
    opacity: 0.03,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const flashFlareMat = new THREE.MeshBasicMaterial({
    map: hlOptics.flareTex,
    color: 0xfafcff,
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const flashGroundMat = new THREE.MeshBasicMaterial({
    map: hlOptics.roadWashTex,
    color: 0xfff8e6,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const brakeGroundMat = new THREE.MeshBasicMaterial({
    map: assets.celestialGlowTex,
    color: 0xff2b4a,
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  // Tilted ground-skimming volumetric projector beam cones (tip anchored precisely at headlight lens!)
  const beamConeGeo = new THREE.ConeGeometry(0.68, 6.2, 16, 1, true);
  beamConeGeo.rotateX(-Math.PI / 2); // Tip at -Z, flares forward along +Z
  beamConeGeo.translate(0, 0, 3.1); // Pivot at lens tip!
  const flareGeo = new THREE.PlaneGeometry(1.18, 0.56);
  const lensCoreGeo = new THREE.SphereGeometry(0.052, 12, 10);
  const lensCoreMat = new THREE.MeshBasicMaterial({ color: 0xf7fbff, toneMapped: false });
  const flashFlares: THREE.Mesh[] = [];

  for (const side of [-1, 1] as const) {
    // Crisp glowing convex xenon projector dome inside each headlamp housing
    const lensY = isSuvLook ? 0.55 : 0.68;
    const lensX = side * (isSuvLook ? 0.74 : 0.68);
    const projectorDome = new THREE.Mesh(lensCoreGeo, lensCoreMat);
    projectorDome.scale.set(1.3, 0.9, 0.7);
    projectorDome.position.set(lensX, lensY, 2.30);
    chassis.add(projectorDome);

    const beam = new THREE.Mesh(beamConeGeo, flashConeMat);
    beam.position.set(lensX, lensY, 2.31);
    beam.rotation.x = 0.085; // Natural low-beam downward rake onto asphalt
    chassis.add(beam);

    const flare = new THREE.Mesh(flareGeo, flashFlareMat);
    flare.position.set(lensX, lensY, 2.35);
    flare.userData.animated = true;
    chassis.add(flare);
    flashFlares.push(flare);
  }

  // Batch static meshes inside the sprung car chassis by material (cuts ~36 draw calls -> ~8!)
  batchStaticSegmentGroup(chassis);

  // Twin-beam asphalt headlight light pool stretching crisply ahead of the car
  const groundPool = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 9.2), flashGroundMat);
  groundPool.rotation.x = -Math.PI / 2;
  groundPool.position.set(0, 0.048, 6.85);
  group.add(groundPool);

  // Subtle ruby asphalt reflection behind rear LED brake lights
  const brakePool = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.4), brakeGroundMat);
  brakePool.rotation.x = -Math.PI / 2;
  brakePool.position.set(0, 0.042, -3.2);
  group.add(brakePool);

  // Realistic full-size sedan/SUV scale relative to 1.75m human eye height (y === z keeps tires circular)
  group.scale.set(1.08, 1.12, 1.12);
  group.userData.wheels = wheels;
  group.userData.chassis = chassis;
  group.userData.flashConeMat = flashConeMat;
  group.userData.flashFlareMat = flashFlareMat;
  group.userData.flashGroundMat = flashGroundMat;
  group.userData.flashFlares = flashFlares;
  // Collect painted meshes so pooled vehicles swap skins cleanly on reuse
  const skinPaintMeshes: THREE.Mesh[] = [];
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.material === paintMat) {
      skinPaintMeshes.push(obj);
    }
  });
  group.userData.skinPaintMeshes = skinPaintMeshes;
  return group;
}

/**
 * Photorealistic Industrial / Police Patrol Quadcopter UAV
 * Features chamfered carbon-composite fuselage, brushed metallic paint fairing, 3-axis stabilized
 * coated-glass optical gimbal turret, copper-coil brushless motors, pitched airfoil blades,
 * realistic motion-blur rotor discs, aluminum skids, and crisp FAA nav strobes.
 */
export function buildClassicDroneGroup(
  assets: SharedAssets,
  variant: number,
  includeGroundShadow = true,
): THREE.Group {
  const group = new THREE.Group();
  const hoverRoot = new THREE.Group();
  hoverRoot.position.y = includeGroundShadow ? 1.72 : 0;
  group.add(hoverRoot);

  const cowlColors = [0x1e3554, 0x8f5d1e, 0x7c1d2c, 0x1e4d40, 0x3b4656];
  const cowlMat = new THREE.MeshPhysicalMaterial({
    color: cowlColors[Math.abs(variant) % cowlColors.length],
    roughness: 0.22,
    metalness: 0.78,
    clearcoat: 0.85,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.75,
  });
  const carbonMat = assets.carbonFiberMat;
  const redLedMat = new THREE.MeshBasicMaterial({ color: 0xef4444, toneMapped: false });
  const greenLedMat = new THREE.MeshBasicMaterial({ color: 0x22c55e, toneMapped: false });

  // 1. Sculpted chamfered aerodynamic UAV airframe (ExtrudeGeometry silhouette)
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-0.58, -0.06);
  hullShape.lineTo(-0.42, 0.14);
  hullShape.lineTo(0.18, 0.18);
  hullShape.lineTo(0.56, 0.05);
  hullShape.lineTo(0.52, -0.10);
  hullShape.lineTo(-0.36, -0.13);
  hullShape.closePath();
  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.56,
    bevelEnabled: true,
    bevelSize: 0.05,
    bevelThickness: 0.05,
    bevelSegments: 2,
  });
  hullGeo.translate(0, 0, -0.28);
  hullGeo.rotateY(Math.PI / 2);

  const hull = new THREE.Mesh(hullGeo, carbonMat);
  hull.castShadow = true;
  const upperFairing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.74), cowlMat);
  upperFairing.position.set(0, 0.16, -0.03);
  const batteryPack = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.54), assets.darkTrimMat);
  batteryPack.position.set(0, -0.13, -0.08);
  const gpsPuck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.05, 12), assets.steelMat);
  gpsPuck.position.set(0, 0.24, -0.18);
  hoverRoot.add(hull, upperFairing, batteryPack, gpsPuck);

  // 2. 3-Axis Stabilized Coated-Glass Optical Gimbal Camera (facing +Z oncoming toward runner)
  const gimbalYoke = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.18), assets.steelMat);
  gimbalYoke.position.set(0, -0.16, 0.38);
  const camSphere = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 10), assets.darkTrimMat);
  camSphere.position.set(0, -0.22, 0.48);
  const camGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.068, 0.05, 14),
    assets.carGlassMat,
  );
  camGlass.rotation.x = Math.PI / 2;
  camGlass.position.set(0, -0.22, 0.59);
  const lensBezel = new THREE.Mesh(new THREE.TorusGeometry(0.076, 0.015, 8, 16), assets.alloyRimMat);
  lensBezel.position.set(0, -0.22, 0.60);
  const lensPinpoint = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), assets.headlightMat);
  lensPinpoint.position.set(0.03, -0.20, 0.62);
  hoverRoot.add(gimbalYoke, camSphere, camGlass, lensBezel, lensPinpoint);

  // 3. Tubular Aluminum Carbon Landing Skids
  const skidGeo = new THREE.CylinderGeometry(0.020, 0.020, 0.94, 8);
  skidGeo.rotateX(Math.PI / 2);
  const strutGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.28, 6);
  for (const sx of [-0.36, 0.36]) {
    const skid = new THREE.Mesh(skidGeo, assets.alloyRimMat);
    skid.position.set(sx, -0.34, 0.0);
    const strutF = new THREE.Mesh(strutGeo, carbonMat);
    strutF.position.set(sx * 0.85, -0.2, 0.24);
    strutF.rotation.z = sx > 0 ? 0.25 : -0.25;
    const strutR = new THREE.Mesh(strutGeo, carbonMat);
    strutR.position.set(sx * 0.85, -0.2, -0.24);
    strutR.rotation.z = sx > 0 ? 0.25 : -0.25;
    hoverRoot.add(skid, strutF, strutR);
  }

  // 4. Four Diagonal Carbon Motor Booms, Vented Copper-Coil Motors, Pitched Airfoil Blades & Radial Blur Discs
  const armSpecs: Array<{ x: number; z: number; angle: number; front: boolean }> = [
    { x: -0.80, z: 0.64, angle: -0.68, front: true },
    { x: 0.80, z: 0.64, angle: 0.68, front: true },
    { x: -0.80, z: -0.64, angle: 0.68, front: false },
    { x: 0.80, z: -0.64, angle: -0.68, front: false },
  ];
  const boomGeo = new THREE.CylinderGeometry(0.032, 0.042, 0.98, 8);
  boomGeo.rotateX(Math.PI / 2);
  const motorStatorGeo = new THREE.CylinderGeometry(0.088, 0.098, 0.09, 12);
  const motorBellGeo = new THREE.CylinderGeometry(0.098, 0.098, 0.075, 12);
  const guardRingGeo = new THREE.TorusGeometry(0.36, 0.018, 6, 20);
  guardRingGeo.rotateX(Math.PI / 2);
  const bladeGeo = new THREE.BoxGeometry(0.66, 0.012, 0.068);
  const discGeo = new THREE.CircleGeometry(0.34, 20);
  discGeo.rotateX(-Math.PI / 2);

  const rotors: THREE.Group[] = [];
  for (const arm of armSpecs) {
    const boom = new THREE.Mesh(boomGeo, carbonMat);
    boom.position.set(arm.x * 0.5, 0.04, arm.z * 0.5);
    boom.rotation.y = arm.angle;
    hoverRoot.add(boom);

    const stator = new THREE.Mesh(motorStatorGeo, assets.copperCoilMat);
    stator.position.set(arm.x, 0.045, arm.z);
    const motorBell = new THREE.Mesh(motorBellGeo, assets.alloyRimMat);
    motorBell.position.set(arm.x, 0.11, arm.z);
    const guard = new THREE.Mesh(guardRingGeo, assets.darkTrimMat);
    guard.position.set(arm.x, 0.13, arm.z);
    hoverRoot.add(stator, motorBell, guard);

    // Subtle aviation strobe LED under each motor nacelle (red port, green starboard)
    const led = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 8, 8),
      arm.x < 0 ? redLedMat : greenLedMat,
    );
    led.position.set(arm.x, -0.02, arm.z);
    hoverRoot.add(led);

    // Spinning pitched airfoil propeller + realistic motion-blur rotor sweep disc
    const rotorGroup = new THREE.Group();
    rotorGroup.position.set(arm.x, 0.16, arm.z);
    rotorGroup.userData.animated = true;
    const blade1 = new THREE.Mesh(bladeGeo, assets.darkTrimMat);
    blade1.rotation.x = 0.12;
    const blade2 = new THREE.Mesh(bladeGeo, assets.darkTrimMat);
    blade2.rotation.y = Math.PI / 2;
    blade2.rotation.z = 0.12;
    const disc = new THREE.Mesh(discGeo, assets.rotorBlurMat);
    disc.position.y = 0.008;
    rotorGroup.add(blade1, blade2, disc);
    batchStaticSegmentGroup(rotorGroup);
    hoverRoot.add(rotorGroup);
    rotors.push(rotorGroup);
  }

  // 5. Understated Optical Searchlight Cone + Grounded Shadow
  if (includeGroundShadow) {
    const scanBeamMat = new THREE.MeshBasicMaterial({
      color: 0xfef3c7,
      transparent: true,
      opacity: 0.065,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const scanBeam = new THREE.Mesh(new THREE.ConeGeometry(0.76, 1.65, 12, 1, true), scanBeamMat);
    scanBeam.position.set(0, -1.00, 0.35);
    hoverRoot.add(scanBeam);

    const shadow = new THREE.Mesh(assets.shadowGeo, assets.shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.scale.set(2.1, 2.1, 1);
    shadow.position.set(0, 0.015, 0);
    group.add(shadow);
  }

  // Batch static drone chassis, booms, gimbal, skids & guards while keeping spinning rotors separate
  batchStaticSegmentGroup(hoverRoot);

  // Beefier real-world heavy patrol quadcopter scale (keeps bottom clearance safe for sliding)
  hoverRoot.scale.setScalar(1.10);
  group.userData.hoverRoot = hoverRoot;
  group.userData.rotors = rotors;
  return group;
}

/**
 * Photorealistic Stealth Interceptor Tactical Laser UAV (centered cleanly at local Y = 0 so it sits
 * inside the player's upper-middle camera view and fires its plasma beam cleanly from its ventral
 * turret barrel at local Y = -0.44, Z = 0.08 onto the asphalt target reticle).
 */
export function buildAttackLaserDroneGroup(
  assets: SharedAssets,
  variant = 0,
): THREE.Group {
  const group = new THREE.Group();
  const hullRoot = new THREE.Group();
  group.add(hullRoot);

  const armorPalette = [0x1c2536, 0x2a2630, 0x1a2c38, 0x2c2420];
  const armorMat = new THREE.MeshPhysicalMaterial({
    color: armorPalette[Math.abs(variant) % armorPalette.length],
    roughness: 0.24,
    metalness: 0.84,
    clearcoat: 0.65,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.85,
  });
  const trimArmorMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.24,
    metalness: 0.90,
    envMapIntensity: 1.75,
  });
  const carbonMat = assets.carbonFiberMat;
  const visorGlowMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xef4444,
    emissiveIntensity: 2.4,
    roughness: 0.12,
    metalness: 0.35,
  });

  // 1. Sculpted Stealth Interceptor Fuselage (ExtrudeGeometry) + Dorsal Turbine Spine + Nose Sensor Hood
  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-0.82, 0.02); // forward radar nose cone
  bodyShape.lineTo(-0.56, 0.18); // angled stealth brow
  bodyShape.lineTo(-0.08, 0.26); // dorsal avionics bay
  bodyShape.lineTo(0.68, 0.14); // aft tail deck
  bodyShape.lineTo(0.76, -0.06); // rear exhaust diffuser
  bodyShape.lineTo(0.24, -0.15); // belly turret collar
  bodyShape.lineTo(-0.52, -0.12); // chin intake
  bodyShape.closePath();
  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 0.82,
    bevelEnabled: true,
    bevelSize: 0.065,
    bevelThickness: 0.065,
    bevelSegments: 2,
  });
  bodyGeo.translate(0, 0, -0.41);
  bodyGeo.rotateY(Math.PI / 2);

  const mainHull = new THREE.Mesh(bodyGeo, armorMat);
  const spinePlate = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.075, 1.08), carbonMat);
  spinePlate.position.set(0, 0.28, -0.04);
  const intakeL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.42), assets.carGrilleMat);
  intakeL.position.set(-0.44, 0.04, 0.34);
  const intakeR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.42), assets.carGrilleMat);
  intakeR.position.set(0.44, 0.04, 0.34);
  hullRoot.add(mainHull, spinePlate, intakeL, intakeR);

  // Recessed armored glass targeting sensor pod + sharp ruby laser-designator optic facing +Z
  const sensorHousing = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.18), assets.darkTrimMat);
  sensorHousing.position.set(0, 0.04, 0.72);
  const sensorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.08, 0.06), assets.carGlassMat);
  sensorGlass.position.set(0, 0.04, 0.79);
  const eyeCore = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.06, 12), visorGlowMat);
  eyeCore.rotation.x = Math.PI / 2;
  eyeCore.position.set(0, 0.04, 0.80);
  hullRoot.add(sensorHousing, sensorGlass, eyeCore);

  // 2. Swept Carbon-Composite Wings + Canted Stealth V-Tails
  for (const side of [-1, 1] as const) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.07, 0.48), armorMat);
    wing.position.set(side * 0.76, 0.04, 0.0);
    wing.rotation.z = side * -0.12;
    wing.rotation.y = side * -0.22;
    const leadingEdge = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.036, 0.10), carbonMat);
    leadingEdge.position.set(side * 0.76, 0.05, 0.23);
    leadingEdge.rotation.z = side * -0.12;
    leadingEdge.rotation.y = side * -0.22;
    const navTip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.04, 0.12), visorGlowMat);
    navTip.position.set(side * 1.15, -0.02, 0.12);
    const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.30, 0.34), trimArmorMat);
    tailFin.position.set(side * 0.32, 0.24, -0.56);
    tailFin.rotation.z = side * 0.30;
    hullRoot.add(wing, leadingEdge, navTip, tailFin);
  }

  // 3. Four Ducted Coaxial Shrouded Propellers (aerospace shrouds, copper stators, motion-blur sweep — NO cartoon rings)
  const turbineCoords: Array<{ x: number; z: number; angle: number }> = [
    { x: -1.04, z: 0.56, angle: -0.52 },
    { x: 1.04, z: 0.56, angle: 0.52 },
    { x: -0.96, z: -0.62, angle: 0.58 },
    { x: 0.96, z: -0.62, angle: -0.58 },
  ];
  const strutGeo = new THREE.BoxGeometry(0.10, 0.075, 0.92);
  const shroudGeo = new THREE.TorusGeometry(0.39, 0.046, 10, 22);
  shroudGeo.rotateX(Math.PI / 2);
  const lipRingGeo = new THREE.TorusGeometry(0.35, 0.016, 8, 20);
  lipRingGeo.rotateX(Math.PI / 2);
  const statorGeo = new THREE.CylinderGeometry(0.095, 0.105, 0.09, 12);
  const motorHubGeo = new THREE.CylinderGeometry(0.105, 0.115, 0.08, 12);
  const bladeGeo = new THREE.BoxGeometry(0.68, 0.015, 0.072);
  const discGeo = new THREE.CircleGeometry(0.35, 20);
  discGeo.rotateX(-Math.PI / 2);

  const rotors: THREE.Group[] = [];
  for (const t of turbineCoords) {
    const strut = new THREE.Mesh(strutGeo, carbonMat);
    strut.position.set(t.x * 0.52, 0.06, t.z * 0.52);
    strut.rotation.y = t.angle;
    const shroud = new THREE.Mesh(shroudGeo, armorMat);
    shroud.position.set(t.x, 0.09, t.z);
    const lipRing = new THREE.Mesh(lipRingGeo, trimArmorMat);
    lipRing.position.set(t.x, 0.04, t.z);
    const stator = new THREE.Mesh(statorGeo, assets.copperCoilMat);
    stator.position.set(t.x, 0.06, t.z);
    const hub = new THREE.Mesh(motorHubGeo, trimArmorMat);
    hub.position.set(t.x, 0.12, t.z);
    hullRoot.add(strut, shroud, lipRing, stator, hub);

    const rotorGroup = new THREE.Group();
    rotorGroup.position.set(t.x, 0.14, t.z);
    rotorGroup.userData.animated = true;
    const b1 = new THREE.Mesh(bladeGeo, assets.darkTrimMat);
    b1.rotation.x = 0.14;
    const b2 = new THREE.Mesh(bladeGeo, assets.darkTrimMat);
    b2.rotation.y = Math.PI / 2;
    b2.rotation.z = 0.14;
    const disc = new THREE.Mesh(discGeo, assets.rotorBlurMat);
    disc.position.y = -0.01;
    rotorGroup.add(b1, b2, disc);
    batchStaticSegmentGroup(rotorGroup);
    hullRoot.add(rotorGroup);
    rotors.push(rotorGroup);
  }

  // 4. Articulated Ventral CNC Laser Cannon Turret (muzzle tip directly at local Y = -0.44, Z = 0.08)
  const turretBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.18, 12), carbonMat);
  turretBase.position.set(0, -0.20, 0.08);
  const turretRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 16), trimArmorMat);
  turretRing.rotation.x = Math.PI / 2;
  turretRing.position.set(0, -0.26, 0.08);
  const coilGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.24, 8);
  const coilL = new THREE.Mesh(coilGeo, assets.copperCoilMat);
  coilL.position.set(-0.22, -0.26, 0.08);
  const coilR = new THREE.Mesh(coilGeo, assets.copperCoilMat);
  coilR.position.set(0.22, -0.26, 0.08);
  hullRoot.add(turretBase, turretRing, coilL, coilR);

  // Batch static armored fuselage & turbine shrouds while preserving dynamic spinning rotors
  batchStaticSegmentGroup(hullRoot);

  // Dedicated dynamic focusing emitter barrel + lens (kept unbatched so emissiveIntensity animates cleanly!)
  const nozzleMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xff1e4d,
    emissiveIntensity: 2.2,
    roughness: 0.14,
    metalness: 0.70,
  });
  const nozzleBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.18, 0.22, 12), nozzleMat);
  nozzleBarrel.position.set(0, -0.35, 0.08);
  const emitterCrystal = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), nozzleMat);
  emitterCrystal.position.set(0, -0.44, 0.08);
  group.add(nozzleBarrel, emitterCrystal);

  group.userData.rotors = rotors;
  group.userData.nozzleMat = nozzleMat;
  group.userData.muzzleLocalY = -0.44;
  group.userData.muzzleLocalZ = 0.08;
  return group;
}

/**
 * Composite Classic-Realistic 3D Commercial / Executive Sky Airplane
 * Features tapered pearl-white fuselage, airline livery stripe, dark cockpit windshield,
 * swept main wings with upturned winglets, twin under-wing turbofan engines, vertical/horizontal
 * tail stabilizers, blinking port/starboard/tail navigation strobes, and twin white contrails.
 */
export function buildSkyAirplaneGroup(assets: SharedAssets, variant = 0): THREE.Group {
  const group = new THREE.Group();

  const fuselageMat = new THREE.MeshStandardMaterial({
    color: 0xf4f7fc,
    emissive: 0x64748b,
    emissiveIntensity: 0.42,
    roughness: 0.20,
    metalness: 0.32,
    fog: false,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    emissive: 0x475569,
    emissiveIntensity: 0.28,
    roughness: 0.30,
    metalness: 0.48,
    fog: false,
  });
  const liveryColors = [0x1d4ed8, 0xb91c1c, 0x0f766e];
  const liveryAccents = [0xf59e0b, 0xfef08a, 0x38bdf8];
  const vIdx = Math.abs(variant) % liveryColors.length;
  const liveryMat = new THREE.MeshStandardMaterial({
    color: liveryColors[vIdx],
    emissive: liveryColors[vIdx],
    emissiveIntensity: 0.32,
    roughness: 0.28,
    metalness: 0.38,
    fog: false,
  });
  const liveryAccentMat = new THREE.MeshStandardMaterial({
    color: liveryAccents[vIdx],
    emissive: liveryAccents[vIdx],
    emissiveIntensity: 0.42,
    roughness: 0.24,
    metalness: 0.35,
    fog: false,
  });
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0x475569,
    emissiveIntensity: 0.36,
    roughness: 0.24,
    metalness: 0.54,
    fog: false,
  });
  const cockpitMat = new THREE.MeshStandardMaterial({
    color: 0x0b1220,
    roughness: 0.10,
    metalness: 0.65,
    fog: false,
  });
  const contrailCoreMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    fog: false,
  });
  const contrailOuterMat = new THREE.MeshBasicMaterial({
    color: 0xe2ecfa,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    fog: false,
  });
  const cabinWindowMat = new THREE.MeshBasicMaterial({
    color: 0xfef3c7,
    toneMapped: false,
    fog: false,
  });
  const exhaustGlowMat = new THREE.MeshBasicMaterial({
    color: 0xfdba74,
    transparent: true,
    opacity: 0.72,
    toneMapped: false,
    fog: false,
  });

  // Aircraft oriented facing +Z along its local forward axis (rotated cleanly in world space along flight heading)
  // 1. Wide-body commercial jetliner fuselage, silver belly fairing, aerodynamic nose radome & tapered tail cone
  const mainBodyGeo = new THREE.CylinderGeometry(0.76, 0.76, 9.8, 18);
  mainBodyGeo.rotateX(Math.PI / 2);
  const mainBody = new THREE.Mesh(mainBodyGeo, fuselageMat);

  const bellyFairing = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.44, 5.2), bellyMat);
  bellyFairing.position.set(0, -0.58, 0.15);

  const noseGeo = new THREE.ConeGeometry(0.76, 2.75, 18);
  noseGeo.rotateX(Math.PI / 2);
  const nose = new THREE.Mesh(noseGeo, fuselageMat);
  nose.position.set(0, -0.05, 6.26);

  const tailConeGeo = new THREE.ConeGeometry(0.76, 3.65, 18);
  tailConeGeo.rotateX(-Math.PI / 2);
  const tailCone = new THREE.Mesh(tailConeGeo, fuselageMat);
  tailCone.position.set(0, 0.16, -6.72);
  group.add(mainBody, bellyFairing, nose, tailCone);

  // 2. Classic real-world airline livery cheatline, warm illuminated passenger window strip & wrap-around cockpit glass
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.18, 9.6), liveryMat);
  stripe.position.set(0, 0.04, 0.15);
  const accentStripe = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.06, 9.2), liveryAccentMat);
  accentStripe.position.set(0, -0.08, 0.1);
  const cabinWindows = new THREE.Mesh(new THREE.BoxGeometry(1.57, 0.12, 8.6), cabinWindowMat);
  cabinWindows.position.set(0, 0.27, 0.25);
  const cockpitVisor = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.26, 0.84), cockpitMat);
  cockpitVisor.position.set(0, 0.36, 5.15);
  cockpitVisor.rotation.x = 0.28;
  group.add(stripe, accentStripe, cabinWindows, cockpitVisor);

  // 3. Swept High-Aspect-Ratio Commercial Wings with upturned winglets & under-wing flap track fairings
  const buildSweptWing = (side: -1 | 1) => {
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 1.55);
    wingShape.lineTo(side * 7.8, -1.55);
    wingShape.lineTo(side * 7.8, -2.42);
    wingShape.lineTo(0, -0.95);
    wingShape.closePath();
    const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
      depth: 0.18,
      bevelEnabled: true,
      bevelSize: 0.03,
      bevelThickness: 0.03,
      bevelSegments: 1,
    });
    wingGeo.rotateX(-Math.PI / 2);
    const wingMesh = new THREE.Mesh(wingGeo, wingMat);
    wingMesh.position.set(0, -0.20, 0.55);
    wingMesh.rotation.z = side * 0.055; // authentic commercial jet wing dihedral

    // Swept aerodynamic winglet painted in airline livery
    const winglet = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.12, 0.88), liveryMat);
    winglet.position.set(side * 7.82, 0.66, -1.42);
    winglet.rotation.z = -side * 0.20;

    // Under-wing flap track canoe fairings (visible silhouette detail from ground camera looking up!)
    const fairingGeo = new THREE.BoxGeometry(0.18, 0.20, 1.25);
    const fairing1 = new THREE.Mesh(fairingGeo, bellyMat);
    fairing1.position.set(side * 4.4, -0.34, -0.82);
    const fairing2 = new THREE.Mesh(fairingGeo, bellyMat);
    fairing2.position.set(side * 6.0, -0.26, -1.48);

    group.add(wingMesh, winglet, fairing1, fairing2);
  };
  buildSweptWing(-1);
  buildSweptWing(1);

  // 4. Twin Under-Wing High-Bypass Turbofan Engines + Exhaust Core + Dual-Layer Realistic Jet Contrails
  const nacelleGeo = new THREE.CylinderGeometry(0.48, 0.40, 2.15, 16);
  nacelleGeo.rotateX(Math.PI / 2);
  const intakeGeo = new THREE.CylinderGeometry(0.41, 0.41, 0.16, 14);
  intakeGeo.rotateX(Math.PI / 2);
  const nozzleGeo = new THREE.CylinderGeometry(0.28, 0.22, 0.42, 12);
  nozzleGeo.rotateX(Math.PI / 2);
  const contrailCoreGeo = new THREE.CylinderGeometry(0.12, 0.44, 42.0, 8, 1, true);
  contrailCoreGeo.rotateX(Math.PI / 2);
  const contrailOuterGeo = new THREE.CylinderGeometry(0.24, 0.96, 46.0, 8, 1, true);
  contrailOuterGeo.rotateX(Math.PI / 2);

  for (const side of [-1, 1] as const) {
    const nacelle = new THREE.Mesh(nacelleGeo, fuselageMat);
    nacelle.position.set(side * 2.85, -0.66, 0.65);
    const nacelleStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.47, 0.42, 16), liveryMat);
    nacelleStripe.rotation.x = Math.PI / 2;
    nacelleStripe.position.set(side * 2.85, -0.66, 0.95);
    const intake = new THREE.Mesh(intakeGeo, assets.carGrilleMat);
    intake.position.set(side * 2.85, -0.66, 1.70);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.04, 8, 16), assets.alloyRimMat);
    ring.position.set(side * 2.85, -0.66, 1.72);
    const nozzle = new THREE.Mesh(nozzleGeo, assets.darkTrimMat);
    nozzle.position.set(side * 2.85, -0.66, -0.52);
    const exhaustCore = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), exhaustGlowMat);
    exhaustCore.position.set(side * 2.85, -0.66, -0.70);
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.50, 1.45), wingMat);
    pylon.position.set(side * 2.85, -0.30, 0.42);

    const contrailCore = new THREE.Mesh(contrailCoreGeo, contrailCoreMat);
    contrailCore.position.set(side * 2.85, -0.66, -22.2);
    const contrailOuter = new THREE.Mesh(contrailOuterGeo, contrailOuterMat);
    contrailOuter.position.set(side * 2.85, -0.66, -24.4);
    group.add(nacelle, nacelleStripe, intake, ring, nozzle, exhaustCore, pylon, contrailCore, contrailOuter);
  }

  // 5. Tall Swept Vertical Tail Stabilizer with Airline Crest + Twin Horizontal Tailplanes
  const vTailShape = new THREE.Shape();
  vTailShape.moveTo(0, 0);
  vTailShape.lineTo(2.15, 0);
  vTailShape.lineTo(0.55, 3.25);
  vTailShape.lineTo(-0.62, 3.25);
  vTailShape.closePath();
  const vTailGeo = new THREE.ExtrudeGeometry(vTailShape, {
    depth: 0.18,
    bevelEnabled: true,
    bevelSize: 0.02,
    bevelThickness: 0.02,
    bevelSegments: 1,
  });
  vTailGeo.translate(0, 0, -0.09);
  vTailGeo.rotateY(-Math.PI / 2);
  const vTail = new THREE.Mesh(vTailGeo, liveryMat);
  vTail.position.set(0, 0.42, -6.75);
  const vTailCrest = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.52, 1.25), liveryAccentMat);
  vTailCrest.position.set(0, 2.25, -6.95);
  vTailCrest.rotation.x = -0.32;
  group.add(vTail, vTailCrest);

  for (const side of [-1, 1] as const) {
    const hTail = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.13, 1.05), wingMat);
    hTail.position.set(side * 1.65, 0.34, -6.3);
    hTail.rotation.y = side * -0.28;
    group.add(hTail);
  }

  // 6. Wingtip Navigation Beacons (Red Port, Green Starboard) + Flashing White Tail & Red Belly Anti-Collision Strobes
  const portBeacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xff2233, toneMapped: false, fog: false }),
  );
  portBeacon.position.set(-7.88, 1.05, -1.36);

  const stbdBeacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0x22ff66, toneMapped: false, fog: false }),
  );
  stbdBeacon.position.set(7.88, 1.05, -1.36);

  const tailStrobe = new THREE.Mesh(
    new THREE.SphereGeometry(0.30, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, fog: false }),
  );
  tailStrobe.position.set(0, 3.68, -7.1);

  const bellyBeacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.25, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xff3b30, toneMapped: false, fog: false }),
  );
  bellyBeacon.position.set(0, -0.92, 0.2);

  portBeacon.userData.animated = true;
  stbdBeacon.userData.animated = true;
  tailStrobe.userData.animated = true;
  bellyBeacon.userData.animated = true;
  group.add(portBeacon, stbdBeacon, tailStrobe, bellyBeacon);
  batchStaticSegmentGroup(group);
  group.userData.strobeMeshes = [portBeacon, stbdBeacon, tailStrobe, bellyBeacon];
  return group;
}

/**
/**
 * Reference-Faithful 3D Cyber-Supercar Flying Hover-Car
 * Dark metallic carbon-graphite coupe fuselage, aggressive cyan LED hexagonal front grille
 * & corner air intakes, razor-thin LED headlights, holographic cockpit HUD screens,
 * sculpted wide fenders, high-downforce dual-strut rear GT wing spoiler, and 4 iconic
 * articulated downward-tilted VTOL jet thruster wheel nacelles with amber side vents
 * and blazing blue-white + warm amber downward plasma exhaust jets.
 */
export function buildFlyingCarGroup(
  assets: SharedAssets,
  variant: number,
  includeGroundShadow = true,
): THREE.Group {
  const group = new THREE.Group();
  const hoverRoot = new THREE.Group();
  hoverRoot.position.y = includeGroundShadow ? 0.36 : 0;
  group.add(hoverRoot);

  const paintMat = assets.hoverCarPaintMats[Math.abs(variant) % assets.hoverCarPaintMats.length];
  const carbonMat = assets.carbonFiberMat;
  const titaniumMat = assets.alloyRimMat;
  const chromeMat = assets.robotChromeMat;
  const darkMetalMat = assets.robotFrameMat;
  const drlAmberMat = assets.neonAmberMat;

  // Ultra-subtle cinema-grade translucent turbine heat-wash (zero cartoon neon flames)
  const ionCoreMat = new THREE.MeshBasicMaterial({
    color: 0xe2ecff,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const ionWashMat = new THREE.MeshBasicMaterial({
    color: 0x60a5fa,
    transparent: true,
    opacity: 0.11,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const heatRingMat = new THREE.MeshStandardMaterial({
    color: 0x5c4f47,
    emissive: 0xb45309,
    emissiveIntensity: 0.22,
    roughness: 0.28,
    metalness: 0.94,
  });

  // 1. Sculpted Clearcoat Aerospace eVTOL Hypercar Fuselage + Aerodynamic Haunches
  const body = new THREE.Mesh(assets.hoverCarBodyGeo, paintMat);
  body.scale.set(1.06, 0.96, 1.04);
  body.castShadow = includeGroundShadow;
  body.receiveShadow = includeGroundShadow;
  hoverRoot.add(body);

  // Forged carbon hood aero extractor + brushed titanium center spine
  const hoodScoop = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 1.18), carbonMat);
  hoodScoop.position.set(0, 0.84, 1.06);
  hoodScoop.rotation.x = 0.14;
  const hoodVentRecess = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.04, 0.44), assets.carGrilleMat);
  hoodVentRecess.position.set(0, 0.875, 1.18);
  hoodVentRecess.rotation.x = 0.14;
  const underPan = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.11, 3.88), carbonMat);
  underPan.position.set(0, 0.24, 0.0);
  hoverRoot.add(hoodScoop, hoodVentRecess, underPan);

  for (const side of [-1, 1] as const) {
    // Wide sculpted front & rear wheel-arch fender haunches
    const fenderFront = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 1.25), paintMat);
    fenderFront.position.set(side * 0.96, 0.64, 1.12);
    const fenderRear = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.38, 1.4), paintMat);
    fenderRear.position.set(side * 0.98, 0.72, -1.18);

    // Real-world sculpted carbon air-curtain intake & brushed titanium lower aero blade
    const sideScoop = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 1.34), carbonMat);
    sideScoop.position.set(side * 1.0, 0.56, -0.08);
    const sideIntakeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.52), assets.carGrilleMat);
    sideIntakeMesh.position.set(side * 1.06, 0.56, -0.44);
    const sideAeroBlade = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.036, 1.52), titaniumMat);
    sideAeroBlade.position.set(side * 1.07, 0.38, -0.04);
    const sideIntakeVane = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.32, 0.05), titaniumMat);
    sideIntakeVane.position.set(side * 1.07, 0.56, -0.66);
    sideIntakeVane.rotation.x = 0.42;

    // Subtle machined hood character ridge
    const hoodRidge = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.032, 1.18), titaniumMat);
    hoodRidge.position.set(side * 0.54, 0.87, 1.08);
    hoodRidge.rotation.set(0.14, side * -0.1, 0);

    // Aerodynamic digital wing-camera stalk + crisp amber turn signal indicator
    const mirrorArm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.042, 0.11), carbonMat);
    mirrorArm.position.set(side * 0.94, 0.95, 0.56);
    const mirrorCap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.075, 0.14), paintMat);
    mirrorCap.position.set(side * 1.06, 0.97, 0.54);
    const mirrorIndicator = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.018, 0.025), drlAmberMat);
    mirrorIndicator.position.set(side * 1.07, 0.97, 0.615);

    // Sculpted A-pillar structural canopy rails
    const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.56, 0.07), darkMetalMat);
    aPillar.position.set(side * 0.72, 1.06, 0.7);
    aPillar.rotation.set(-0.96, 0, side * 0.14);

    hoverRoot.add(
      fenderFront,
      fenderRear,
      sideScoop,
      sideIntakeMesh,
      sideAeroBlade,
      sideIntakeVane,
      hoodRidge,
      mirrorArm,
      mirrorCap,
      mirrorIndicator,
      aPillar,
    );
  }

  // 2. Panoramic Smoked Aerospace Canopy + Realistic Dark Cockpit Interior
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.34, 1.72), assets.carGlassMat);
  canopy.position.set(0, 1.12, -0.2);
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.52, 0.08), assets.carGlassMat);
  windshield.position.set(0, 1.05, 0.72);
  windshield.rotation.x = -0.96;
  const rearLouvreGlass = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.42, 0.08), assets.carGlassMat);
  rearLouvreGlass.position.set(0, 1.06, -1.24);
  rearLouvreGlass.rotation.x = 1.06;
  const roofSpine = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 1.62), carbonMat);
  roofSpine.position.set(0, 1.295, -0.22);

  // Subtle dark interior dash cowl & dual sport headrests visible inside smoked glass
  const cockpitDash = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.12, 0.34), darkMetalMat);
  cockpitDash.position.set(0, 0.95, 0.54);
  const seatL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.09), assets.darkTrimMat);
  seatL.position.set(-0.32, 1.03, -0.02);
  const seatR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.09), assets.darkTrimMat);
  seatR.position.set(0.32, 1.03, -0.02);
  hoverRoot.add(canopy, windshield, rearLouvreGlass, roofSpine, cockpitDash, seatL, seatR);

  // 3. Real-World Hypercar Front Fascia (+Z facing player): Titanium Mesh Grille, Laser Headlamps & Carbon Splitter
  const grilleRecess = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.28, 0.14), assets.carGrilleMat);
  grilleRecess.position.set(0, 0.48, 2.24);
  const grilleTopTrim = new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.035, 0.055), titaniumMat);
  grilleTopTrim.position.set(0, 0.62, 2.31);
  const grilleBotTrim = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.032, 0.055), titaniumMat);
  grilleBotTrim.position.set(0, 0.34, 2.31);
  const grilleCenterBar = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.024, 0.06), darkMetalMat);
  grilleCenterBar.position.set(0, 0.48, 2.305);

  const frontSplitter = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.075, 0.36), carbonMat);
  frontSplitter.position.set(0, 0.27, 2.18);
  const splitterLip = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.022, 0.38), titaniumMat);
  splitterLip.position.set(0, 0.235, 2.19);
  const noseBadge = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), chromeMat);
  noseBadge.scale.set(0.8, 1.0, 0.35);
  noseBadge.position.set(0, 0.72, 2.26);

  hoverRoot.add(
    grilleRecess,
    grilleTopTrim,
    grilleBotTrim,
    grilleCenterBar,
    frontSplitter,
    splitterLip,
    noseBadge,
  );

  for (const side of [-1, 1] as const) {
    // Machined titanium hexagonal grille bezel side struts
    const grilleSideTrim = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.28, 0.05), titaniumMat);
    grilleSideTrim.position.set(side * 0.52, 0.48, 2.31);
    grilleSideTrim.rotation.z = side * -0.24;

    // Multi-element HD Laser-Matrix LED Headlamp housing + crisp amber DRL signature brow
    const lampHousing = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.13, 0.12), assets.carGrilleMat);
    lampHousing.position.set(side * 0.74, 0.66, 2.19);
    lampHousing.rotation.y = side * -0.22;
    const headlight = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.055, 0.125), assets.headlightMat);
    headlight.position.set(side * 0.74, 0.67, 2.21);
    headlight.rotation.y = side * -0.22;
    const drlBlade = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.022, 0.125), drlAmberMat);
    drlBlade.position.set(side * 0.78, 0.625, 2.21);
    drlBlade.rotation.y = side * -0.22;

    // Sculpted lower corner brake/turbine cooling duct + brushed titanium aero canard
    const cornerIntake = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.14), assets.carGrilleMat);
    cornerIntake.position.set(side * 0.82, 0.44, 2.18);
    const cornerBezelOuter = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.23, 0.05), titaniumMat);
    cornerBezelOuter.position.set(side * 1.0, 0.44, 2.23);
    const cornerCanard = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.032, 0.085), paintMat);
    cornerCanard.position.set(side * 0.83, 0.34, 2.25);
    cornerCanard.rotation.z = side * -0.14;

    // Precision chrome front splitter tie-rod
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.16, 6), chromeMat);
    strut.position.set(side * 0.42, 0.34, 2.3);

    hoverRoot.add(
      grilleSideTrim,
      lampHousing,
      headlight,
      drlBlade,
      cornerIntake,
      cornerBezelOuter,
      cornerCanard,
      strut,
    );
  }

  // 4. Active Carbon-Fiber Rear GT Aero Wing & Full-Width Smoked LED Taillight Bar
  const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.06, 0.38), carbonMat);
  wingBlade.position.set(0, 1.32, -2.02);
  wingBlade.rotation.x = 0.12;
  const wingGurneyFlap = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.022, 0.036), titaniumMat);
  wingGurneyFlap.position.set(0, 1.335, -2.21);
  hoverRoot.add(wingBlade, wingGurneyFlap);

  for (const side of [-1, 1] as const) {
    const wingStrut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.38, 0.24), carbonMat);
    wingStrut.position.set(side * 0.56, 1.12, -1.94);
    wingStrut.rotation.x = -0.22;
    const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.24, 0.44), paintMat);
    endplate.position.set(side * 0.98, 1.32, -2.02);
    hoverRoot.add(wingStrut, endplate);
  }

  const rearBarHousing = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.11, 0.07), assets.carGrilleMat);
  rearBarHousing.position.set(0, 0.84, -2.23);
  const rearBar = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.055, 0.085), assets.taillightMat);
  rearBar.position.set(0, 0.84, -2.245);
  hoverRoot.add(rearBarHousing, rearBar);

  // 5. FOUR ULTRA-REALISTIC ARTICULATED VECTORED DUCTED-FAN VTOL TURBINE NACELLES
  const strutArmGeo = new THREE.CylinderGeometry(0.095, 0.125, 0.44, 10);
  const shroudGeo = new THREE.CylinderGeometry(0.36, 0.4, 0.24, 18);
  const exhaustRingGeo = new THREE.TorusGeometry(0.32, 0.034, 8, 18);
  exhaustRingGeo.rotateX(Math.PI / 2);
  const bladeGeo = new THREE.BoxGeometry(0.54, 0.022, 0.078);
  const downCoreGeo = new THREE.ConeGeometry(0.13, 0.68, 12);
  downCoreGeo.rotateX(Math.PI);
  const downOuterGeo = new THREE.ConeGeometry(0.22, 0.94, 12);
  downOuterGeo.rotateX(Math.PI);

  const nacelleCoords: Array<[number, number, number]> = [
    [-1.08, 0.29, 1.28],
    [1.08, 0.29, 1.28],
    [-1.1, 0.31, -1.32],
    [1.1, 0.31, -1.32],
  ];

  const rotors: THREE.Group[] = [];
  const jets: THREE.Mesh[] = [];

  for (const [nx, ny, nz] of nacelleCoords) {
    const sideSign = nx < 0 ? -1 : 1;
    const nacellePivot = new THREE.Group();
    nacellePivot.position.set(nx, ny, nz);
    // Authentic slight outward vectored gimbal angle for stability & real-world eVTOL silhouette
    nacellePivot.rotation.z = sideSign * 0.36;
    nacellePivot.rotation.x = 0.18;
    hoverRoot.add(nacellePivot);

    // Forged titanium hydraulic gimbal suspension arm
    const suspArm = new THREE.Mesh(strutArmGeo, darkMetalMat);
    suspArm.position.set(-sideSign * 0.06, 0.28, 0);
    suspArm.rotation.z = -sideSign * 0.25;
    nacellePivot.add(suspArm);

    // Armored carbon-fiber ducted-fan shroud + brushed titanium lip + heat-tinted exhaust stator ring
    const shroud = new THREE.Mesh(shroudGeo, carbonMat);
    const chromeRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.375, 0.026, 8, 18).rotateX(Math.PI / 2),
      titaniumMat,
    );
    chromeRim.position.y = 0.1;
    const navMarker = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.045, 0.22), drlAmberMat);
    navMarker.position.set(sideSign * 0.38, 0.02, 0);
    const heatRing = new THREE.Mesh(exhaustRingGeo, heatRingMat);
    heatRing.position.y = -0.115;
    nacellePivot.add(shroud, chromeRim, navMarker, heatRing);

    // Multi-blade carbon-titanium VTOL turbine fan rotor (batched & smoothly spun per frame)
    const rotor = new THREE.Group();
    rotor.position.y = -0.04;
    rotor.userData.animated = true;
    const b1 = new THREE.Mesh(bladeGeo, titaniumMat);
    const b2 = new THREE.Mesh(bladeGeo, titaniumMat);
    b2.rotation.y = Math.PI / 3;
    const b3 = new THREE.Mesh(bladeGeo, titaniumMat);
    b3.rotation.y = (Math.PI * 2) / 3;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.1, 10), chromeMat);
    rotor.add(b1, b2, b3, hub);
    batchStaticSegmentGroup(rotor);
    nacellePivot.add(rotor);
    rotors.push(rotor);

    // Subtle focused translucent ion-turbine downwash plume (clean & realistic in both day and night)
    const coreFlame = new THREE.Mesh(downCoreGeo, ionCoreMat);
    coreFlame.position.y = -0.44;
    const outerFlame = new THREE.Mesh(downOuterGeo, ionWashMat);
    outerFlame.position.y = -0.56;
    if (includeGroundShadow) {
      coreFlame.userData.animated = true;
      outerFlame.userData.animated = true;
      jets.push(coreFlame, outerFlame);
    }
    nacellePivot.add(coreFlame, outerFlame);
  }

  // Twin rear heat-tinted titanium vectored cruise-thruster nozzles + subtle blue-white core wash
  const rearJetGeo = new THREE.CylinderGeometry(0.135, 0.165, 0.24, 14);
  rearJetGeo.rotateX(Math.PI / 2);
  const rearRingGeo = new THREE.TorusGeometry(0.14, 0.022, 8, 14);
  const rearFlameGeo = new THREE.ConeGeometry(0.11, 0.64, 10);
  rearFlameGeo.rotateX(-Math.PI / 2);
  for (const jx of [-0.46, 0.46]) {
    const nozzle = new THREE.Mesh(rearJetGeo, darkMetalMat);
    nozzle.position.set(jx, 0.62, -2.26);
    const nozzleRing = new THREE.Mesh(rearRingGeo, heatRingMat);
    nozzleRing.position.set(jx, 0.62, -2.37);
    const flame = new THREE.Mesh(rearFlameGeo, ionWashMat);
    flame.position.set(jx, 0.62, -2.66);
    flame.userData.animated = true;
    hoverRoot.add(nozzle, nozzleRing, flame);
    jets.push(flame);
  }

  // 6. Ground Contact Shadow Disc & Oncoming Dipper High-Beam Flash Rig (road traffic mode)
  if (includeGroundShadow) {
    const shadow = new THREE.Mesh(assets.shadowGeo, assets.shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.scale.set(3.1, 5.6, 1);
    shadow.position.set(0, 0.015, 0);
    group.add(shadow);

    const hlOptics = getHeadlightOpticTextures();
    const flashConeMat = new THREE.MeshBasicMaterial({
      map: hlOptics.beamConeTex,
      color: 0xe6f4ff,
      transparent: true,
      opacity: 0.04,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const flashFlareMat = new THREE.MeshBasicMaterial({
      map: hlOptics.flareTex,
      color: 0xf4f9ff,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const flashGroundMat = new THREE.MeshBasicMaterial({
      map: hlOptics.roadWashTex,
      color: 0xd9f2ff,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beamGeo = new THREE.ConeGeometry(0.66, 6.4, 14, 1, true);
    beamGeo.rotateX(-Math.PI / 2);
    beamGeo.translate(0, 0, 3.2);
    const flareGeo = new THREE.PlaneGeometry(0.96, 0.44);
    const flashFlares: THREE.Mesh[] = [];
    for (const side of [-1, 1] as const) {
      const beam = new THREE.Mesh(beamGeo, flashConeMat);
      beam.position.set(side * 0.72, 0.66, 2.34);
      beam.rotation.x = 0.08;
      hoverRoot.add(beam);
      const flare = new THREE.Mesh(flareGeo, flashFlareMat);
      flare.position.set(side * 0.72, 0.66, 2.36);
      flare.userData.animated = true;
      hoverRoot.add(flare);
      flashFlares.push(flare);
    }
    const groundPool = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 8.2), flashGroundMat);
    groundPool.rotation.x = -Math.PI / 2;
    groundPool.position.set(0, 0.045, 5.9);
    group.add(groundPool);

    group.userData.flashConeMat = flashConeMat;
    group.userData.flashFlareMat = flashFlareMat;
    group.userData.flashGroundMat = flashGroundMat;
    group.userData.flashFlares = flashFlares;
  }

  // Glowing dual neon light-trails behind sky-traffic flying cars for dynamic sky speed streaks
  if (!includeGroundShadow) {
    const trailColors = [0x22d3ee, 0xe11d48, 0xd97706, 0x38bdf8];
    const trailCol = trailColors[Math.abs(variant) % trailColors.length];
    const trailMat = new THREE.MeshBasicMaterial({
      color: trailCol,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const trailGeo = new THREE.PlaneGeometry(0.28, 7.6);
    trailGeo.rotateX(-Math.PI / 2);
    for (const side of [-1, 1] as const) {
      const ribbonH = new THREE.Mesh(trailGeo, trailMat);
      ribbonH.position.set(side * 0.62, 0.78, -5.85);
      hoverRoot.add(ribbonH);
    }
  }

  // Collapse all static hull, wing, grille, nacelle & trail meshes into minimal draw calls
  batchStaticSegmentGroup(hoverRoot);

  // Full-size aero coupe / flying car proportions relative to human runner
  group.scale.set(1.08, 1.12, 1.12);
  group.userData.hoverRoot = hoverRoot;
  group.userData.rotors = rotors;
  group.userData.jets = jets;
  // Collect painted meshes (post-batching) so pooled hover cars swap skins cleanly on reuse
  const skinPaintMeshes: THREE.Mesh[] = [];
  hoverRoot.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.material === paintMat) {
      skinPaintMeshes.push(obj);
    }
  });
  group.userData.skinPaintMeshes = skinPaintMeshes;
  return group;
}

/**
 * Yamaha R15 (R1-Five V4 M) SuperSport Bike (road traffic & sky air-corridor modes)
 * Features signature central M1 RAM-air intake duct, twin angled razor eyebrow DRLs + central
 * projector headlamp, tall aero racing bubble visor, anodized gold USD front forks, sculpted
 * supersport fairing, stepped pillion tail, upswept sport exhaust + pulsing flame, and spinning spoked wheels.
 */
export function buildCyberBikeGroup(
  assets: SharedAssets,
  variant: number,
  flyingMode = false,
): THREE.Group {
  const group = new THREE.Group();
  const root = new THREE.Group();
  root.position.y = flyingMode ? 0.22 : 0;
  group.add(root);

  const paintMat = assets.bikePaintMats[Math.abs(variant) % assets.bikePaintMats.length];
  const glowMat = variant % 2 === 0 ? assets.neonCyanMat : assets.neonAmberMat;

  // 1. Sculpted SuperSport aerodynamic fairing chassis (nose facing oncoming +Z)
  const hull = new THREE.Mesh(assets.bikeBodyGeo, paintMat);
  hull.castShadow = !flyingMode;
  hull.receiveShadow = !flyingMode;
  root.add(hull);

  // Recessed carbon engine casing, lower aero belly pan & radiator intake mesh
  const bellyPan = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.19, 1.08), assets.carbonFiberMat);
  bellyPan.position.set(0, 0.36, 0.02);
  const engineBlock = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.32, 0.62), assets.darkTrimMat);
  engineBlock.position.set(0, 0.56, 0.08);
  const radiator = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.06), assets.carGrilleMat);
  radiator.position.set(0, 0.56, 0.66);
  radiator.rotation.x = -0.22;
  // Twin perimeter frame spars connecting steering head to swingarm pivot
  for (const side of [-1, 1] as const) {
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.09, 0.94), assets.alloyRimMat);
    spar.position.set(side * 0.245, 0.78, 0.06);
    spar.rotation.x = 0.22;
    root.add(spar);
  }
  root.add(bellyPan, engineBlock, radiator);

  // 2. Front 120-section & wider rear 190-section multi-spoke SuperSport wheels + dual drilled brake discs & Brembo calipers
  const wheels: THREE.Group[] = [];
  if (!flyingMode) {
    const wheelSpecs = [
      { z: 1.06, r: 0.34, w: 0.15, dualDisc: true },
      { z: -0.98, r: 0.35, w: 0.21, dualDisc: false },
    ];
    for (const spec of wheelSpecs) {
      const wheel = buildWheelMesh(assets, spec.r, spec.w);
      wheel.position.set(0, spec.r, spec.z);
      wheel.userData.animated = true;
      const discOffsets = spec.dualDisc ? [-0.088, 0.088] : [0.115];
      for (const dx of discOffsets) {
        const disc = new THREE.Mesh(
          new THREE.CylinderGeometry(0.195, 0.195, 0.018, 20),
          assets.alloyRimMat,
        );
        disc.rotation.z = Math.PI / 2;
        disc.position.x = dx;
        wheel.add(disc);
        const carrier = new THREE.Mesh(
          new THREE.CylinderGeometry(0.115, 0.115, 0.022, 16),
          assets.darkTrimMat,
        );
        carrier.rotation.z = Math.PI / 2;
        carrier.position.x = dx;
        wheel.add(carrier);
      }
      root.add(wheel);
      wheels.push(wheel);
    }

    // Red Brembo radial brake calipers mounted statically on front forks & rear swingarm
    for (const side of [-1, 1] as const) {
      const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.095, 0.075), assets.brakeCaliperMat);
      caliper.position.set(side * 0.098, 0.44, 0.92);
      caliper.rotation.x = -0.35;
      root.add(caliper);
    }

    // Sculpted carbon-fiber front wheel mudguard fender
    const frontFender = new THREE.Mesh(
      new THREE.CylinderGeometry(0.378, 0.378, 0.17, 16, 1, true, -Math.PI * 0.38, Math.PI * 0.72),
      assets.carbonFiberMat,
    );
    frontFender.rotation.z = Math.PI / 2;
    frontFender.position.set(0, 0.34, 1.06);
    root.add(frontFender);

    // Rear aluminum swingarm + bright monoshock coil spring
    for (const side of [-1, 1] as const) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.09, 0.74), assets.alloyRimMat);
      arm.position.set(side * 0.155, 0.39, -0.64);
      arm.rotation.x = -0.14;
      root.add(arm);
    }
    const shock = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.042, 0.32, 10),
      assets.brakeCaliperMat,
    );
    shock.position.set(0, 0.56, -0.46);
    shock.rotation.x = 0.52;
    root.add(shock);
  } else {
    const gravGeo = new THREE.CylinderGeometry(0.26, 0.32, 0.1, 16);
    for (const wz of [0.98, -0.95]) {
      const grav = new THREE.Mesh(gravGeo, glowMat);
      grav.position.set(0, 0.28, wz);
      root.add(grav);
    }
  }

  // 3. Anodized Gold USD Telescopic Front Forks + Lower Chrome Stanchions + Machined Triple-Clamp Crown
  const forkOuterGeo = new THREE.CylinderGeometry(0.036, 0.034, 0.48, 12);
  const forkInnerGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.34, 12);
  for (const fx of [-0.155, 0.155]) {
    const forkUpper = new THREE.Mesh(forkOuterGeo, assets.coinRimMat);
    forkUpper.position.set(fx, 0.76, 0.84);
    forkUpper.rotation.x = -0.36;
    const forkLower = new THREE.Mesh(forkInnerGeo, assets.alloyRimMat);
    forkLower.position.set(fx, 0.46, 0.99);
    forkLower.rotation.x = -0.36;
    root.add(forkUpper, forkLower);
  }
  const tripleClamp = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.045, 0.12), assets.alloyRimMat);
  tripleClamp.position.set(0, 0.99, 0.71);
  tripleClamp.rotation.x = -0.34;
  root.add(tripleClamp);

  // 4. Curved Smoked Racing Bubble Windscreen + Sculpted MotoGP Carbon Side Winglets
  const screenGeo = new THREE.CylinderGeometry(
    0.26,
    0.29,
    0.44,
    18,
    1,
    true,
    Math.PI * 0.18,
    Math.PI * 0.64,
  );
  const screen = new THREE.Mesh(screenGeo, assets.carGlassMat);
  screen.position.set(0, 1.07, 0.78);
  screen.rotation.x = -0.78;
  screen.rotation.y = Math.PI;
  root.add(screen);

  // Glowing TFT Digital Cockpit Instrument Screen + Crisp White MotoGP Race Number Plate
  const tftDash = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.02), assets.neonCyanMat);
  tftDash.position.set(0, 0.99, 0.83);
  tftDash.rotation.x = -0.58;
  const racePlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.12, 0.025),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.1 }),
  );
  racePlate.position.set(0, 0.86, 1.045);
  racePlate.rotation.x = -0.52;
  root.add(tftDash, racePlate);

  // Sculpted MotoGP bi-plane carbon side winglets + shark-gill heat extractor vents + contoured tank pads
  for (const side of [-1, 1] as const) {
    const wingUpper = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.026, 0.38), assets.carbonFiberMat);
    wingUpper.position.set(side * 0.33, 0.84, 0.82);
    wingUpper.rotation.z = -side * 0.16;
    wingUpper.rotation.y = side * 0.18;
    const wingLower = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.022, 0.28), assets.carbonFiberMat);
    wingLower.position.set(side * 0.31, 0.72, 0.72);
    wingLower.rotation.z = -side * 0.22;
    wingLower.rotation.y = side * 0.14;
    const wingTip = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.11, 0.24), paintMat);
    wingTip.position.set(side * 0.41, 0.80, 0.84);
    for (let g = 0; g < 3; g++) {
      const gill = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.095, 0.032), assets.carGrilleMat);
      gill.position.set(side * 0.295, 0.68 - g * 0.015, 0.44 - g * 0.095);
      gill.rotation.x = 0.42;
      root.add(gill);
    }
    const tankPad = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.16, 0.36), assets.tireRubberMat);
    tankPad.position.set(side * 0.28, 0.94, 0.24);
    tankPad.rotation.z = side * 0.22;
    root.add(wingUpper, wingLower, wingTip, tankPad);
  }

  // 5. Angled Clip-On Racing Handlebars + Brake/Clutch Levers + Aerodynamic Fairing Mirrors
  for (const side of [-1, 1] as const) {
    const clip = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.26, 10), assets.darkTrimMat);
    clip.rotation.z = Math.PI / 2 - side * 0.16;
    clip.rotation.y = -side * 0.24;
    clip.position.set(side * 0.26, 0.99, 0.64);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.13, 10), assets.tireRubberMat);
    grip.rotation.z = Math.PI / 2 - side * 0.16;
    grip.rotation.y = -side * 0.24;
    grip.position.set(side * 0.34, 0.97, 0.62);
    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.012, 0.016), assets.alloyRimMat);
    lever.position.set(side * 0.33, 0.975, 0.68);
    lever.rotation.y = -side * 0.22;
    // Fairing-mounted aero stalk + mirror housing
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.18, 0.036), assets.carbonFiberMat);
    stalk.position.set(side * 0.28, 1.07, 0.98);
    stalk.rotation.z = -side * 0.58;
    const mirrorPod = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.068, 0.055), paintMat);
    mirrorPod.position.set(side * 0.37, 1.13, 0.96);
    mirrorPod.rotation.y = -side * 0.24;
    const mirrorLens = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.048, 0.012), assets.carGlassMat);
    mirrorLens.position.set(side * 0.37, 1.13, 0.93);
    mirrorLens.rotation.y = -side * 0.24;
    root.add(clip, grip, lever, stalk, mirrorPod, mirrorLens);
  }

  // 6. Iconic SuperSport Nose: Carbon Chin Splitter + RAM-Air Duct + Twin LED Projectors + Halo Rings + Swept V-DRLs
  const chinSplitter = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.026, 0.26), assets.carbonFiberMat);
  chinSplitter.position.set(0, 0.59, 1.33);
  chinSplitter.rotation.x = 0.08;
  const ramIntake = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.14), assets.carGrilleMat);
  ramIntake.position.set(0, 0.78, 1.40);
  const projectorGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.10, 16);
  projectorGeo.rotateX(Math.PI / 2);
  const haloRingGeo = new THREE.TorusGeometry(0.058, 0.008, 8, 18);
  for (const side of [-1, 1] as const) {
    const projectorEye = new THREE.Mesh(projectorGeo, assets.headlightMat);
    projectorEye.position.set(side * 0.135, 0.82, 1.37);
    const haloRing = new THREE.Mesh(haloRingGeo, glowMat);
    haloRing.position.set(side * 0.135, 0.82, 1.425);
    const drl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.026, 0.09), assets.headlightMat);
    drl.position.set(side * 0.175, 0.91, 1.33);
    drl.rotation.z = side * 0.30;
    drl.rotation.y = side * 0.22;
    root.add(projectorEye, haloRing, drl);
  }
  root.add(chinSplitter, ramIntake);

  // 7. Sculpted Full-Leathers Crouched Sportbike Rider + Rounded Aero Helmet & Wrap-Around Iridium Visor
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.165, 0.34, 10, 16), assets.darkTrimMat);
  torso.position.set(0, 1.14, 0.05);
  torso.rotation.x = 0.86;
  torso.scale.set(1.12, 1.0, 0.82);

  const spineHump = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.20, 8, 12), paintMat);
  spineHump.position.set(0, 1.24, -0.14);
  spineHump.rotation.x = 0.88;

  for (const side of [-1, 1] as const) {
    // Upper arm + forearm reaching directly onto the clip-on handlebar grips
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.092, 12, 10), paintMat);
    shoulder.position.set(side * 0.22, 1.19, 0.24);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.32, 6, 12), assets.darkTrimMat);
    arm.position.set(side * 0.28, 1.06, 0.45);
    arm.rotation.x = 0.88;
    arm.rotation.z = side * 0.18;
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), paintMat);
    glove.position.set(side * 0.33, 0.975, 0.62);

    // Tucked knee slider & leg gripping the sculpted fuel tank
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.30, 6, 12), assets.darkTrimMat);
    thigh.position.set(side * 0.24, 0.88, -0.02);
    thigh.rotation.x = 0.62;
    const kneePuck = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), paintMat);
    kneePuck.position.set(side * 0.275, 0.77, 0.16);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.10, 0.24), assets.carbonFiberMat);
    boot.position.set(side * 0.22, 0.46, -0.26);
    boot.rotation.x = -0.3;
    root.add(shoulder, arm, glove, thigh, kneePuck, boot);
  }

  // Smooth aerodynamic full-face helmet + curved wrap-around dark-iridium visor + rear spoiler lip
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.165, 22, 16), assets.alloyRimMat);
  helmet.scale.set(0.94, 0.98, 1.14);
  helmet.position.set(0, 1.36, 0.28);
  const helmetSpoiler = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.036, 0.14), assets.carbonFiberMat);
  helmetSpoiler.position.set(0, 1.44, 0.10);
  helmetSpoiler.rotation.x = -0.28;
  const visorGeo = new THREE.CylinderGeometry(
    0.158,
    0.154,
    0.095,
    18,
    1,
    true,
    -Math.PI * 0.34,
    Math.PI * 0.68,
  );
  const visor = new THREE.Mesh(visorGeo, assets.carGlassMat);
  visor.position.set(0, 1.365, 0.305);
  const visorTint = new THREE.Mesh(visorGeo, glowMat);
  visorTint.scale.setScalar(1.01);
  visorTint.position.set(0, 1.365, 0.307);
  visorTint.visible = false; // subtle optional cyber variant preserved cleanly
  root.add(torso, spineHump, helmet, helmetSpoiler, visor, visorTint);

  // 8. Split Boomerang LED Tail-Light + Dual Stacked Titanium Racing Exhaust Canisters + Carbon End-Caps
  for (const side of [-1, 1] as const) {
    const tailBlade = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.042, 0.065), assets.taillightMat);
    tailBlade.position.set(side * 0.12, 1.03, -1.33);
    tailBlade.rotation.z = -side * 0.26;
    root.add(tailBlade);
  }

  const exhaustPipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.036, 0.44, 12),
    assets.steelMat,
  );
  exhaustPipe.rotation.x = Math.PI / 2 - 0.28;
  exhaustPipe.position.set(0.24, 0.48, -0.58);
  const exhaustTipMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    metalness: 0.92,
    roughness: 0.20,
  });
  for (const sy of [0, 0.115]) {
    const muffler = new THREE.Mesh(
      new THREE.CylinderGeometry(0.056, 0.046, 0.56, 16),
      assets.alloyRimMat,
    );
    muffler.rotation.x = Math.PI / 2 - 0.34;
    muffler.position.set(0.26, 0.56 + sy, -0.96);
    const endCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.058, 0.056, 0.085, 16),
      exhaustTipMat,
    );
    endCap.rotation.x = Math.PI / 2 - 0.34;
    endCap.position.set(0.26, 0.65 + sy, -1.21);
    root.add(muffler, endCap);
  }
  const heatShield = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 0.22, 0.34),
    assets.carbonFiberMat,
  );
  heatShield.position.set(0.305, 0.57, -0.78);
  heatShield.rotation.x = -0.32;

  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.34, 10), assets.plasmaJetMat);
  flame.rotation.x = -Math.PI / 2 + 0.34;
  flame.position.set(0.26, 0.72, -1.34);
  flame.userData.animated = true;

  root.add(exhaustPipe, heatShield, flame);
  batchStaticSegmentGroup(root);

  // 9. Grounded asphalt contact shadow, oncoming headlight beam pool & rear ruby brake-light glow
  if (!flyingMode) {
    const bikeShadowMat = assets.shadowMat.clone();
    bikeShadowMat.opacity = 0.72;
    const shadow = new THREE.Mesh(assets.shadowGeo, bikeShadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.scale.set(1.55, 3.65, 1);
    shadow.position.set(0, 0.016, 0.04);
    group.add(shadow);

    const headPoolMat = new THREE.MeshBasicMaterial({
      color: 0xeef6ff,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const headPool = new THREE.Mesh(assets.shadowGeo, headPoolMat);
    headPool.rotation.x = -Math.PI / 2;
    headPool.scale.set(2.1, 6.2, 1);
    headPool.position.set(0, 0.022, 4.15);
    group.add(headPool);

    const brakePoolMat = new THREE.MeshBasicMaterial({
      color: 0xff2b4a,
      transparent: true,
      opacity: 0.15,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const brakePool = new THREE.Mesh(assets.shadowGeo, brakePoolMat);
    brakePool.rotation.x = -Math.PI / 2;
    brakePool.scale.set(1.6, 2.4, 1);
    brakePool.position.set(0, 0.02, -1.95);
    group.add(brakePool);
  }

  // Realistic full-size sportbike + rider proportions (~1.72m tall, uniform keeps wheels circular)
  group.scale.setScalar(1.16);
  group.userData.wheels = wheels;
  group.userData.jets = [flame];
  // Collect painted meshes so pooled bikes swap factory racing liveries cleanly on reuse
  const skinPaintMeshes: THREE.Mesh[] = [];
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.material === paintMat) {
      skinPaintMeshes.push(obj);
    }
  });
  group.userData.skinPaintMeshes = skinPaintMeshes;
  return group;
}

export interface CelestialRig {
  group: THREE.Group;
  sunGroup: THREE.Group;
  sunMat: THREE.MeshBasicMaterial;
  sunInnerGlowMat: THREE.MeshBasicMaterial;
  sunHaloMat: THREE.MeshBasicMaterial;
  moonGroup: THREE.Group;
  moonHaloMat: THREE.MeshBasicMaterial;
  starsMesh: THREE.Points;
  starsMat: THREE.PointsMaterial;
}

/**
 * Crystal-Clear 3D Celestial Sky Rig:
 * - Razor-sharp un-fogged Sun disc + textured radial corona (no flat orange circle haze)
 * - Razor-sharp 512px Cratered Full Moon (fog:false, toneMapped:false) + back-layered silver corona
 * - 560 multi-magnitude & multi-color twinkling stars rendered with crisp 4-point star sprites
 */
export function buildCelestialRig(assets: SharedAssets): CelestialRig {
  const group = new THREE.Group();

  // 1. Photorealistic 3D Sun Disc + Dual-Layer Atmospheric Corona (inner solar photosphere + soft scattering aureole)
  const sunGroup = new THREE.Group();
  const sunMat = new THREE.MeshBasicMaterial({
    color: 0xfffef4,
    fog: false,
    toneMapped: false,
  });
  const sunMesh = new THREE.Mesh(new THREE.SphereGeometry(5.8, 32, 24), sunMat);
  sunMesh.renderOrder = -4;

  const sunInnerGlowMat = new THREE.MeshBasicMaterial({
    color: 0xfff3cc,
    map: assets.celestialGlowTex,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  const sunInnerGlow = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), sunInnerGlowMat);
  sunInnerGlow.position.z = -1.2;
  sunInnerGlow.renderOrder = -4;

  const sunHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffd27a,
    map: assets.celestialGlowTex,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  const sunHalo = new THREE.Mesh(new THREE.PlaneGeometry(66, 66), sunHaloMat);
  sunHalo.position.z = -1.9;
  sunHalo.renderOrder = -5;
  sunGroup.add(sunHalo, sunInnerGlow, sunMesh);
  group.add(sunGroup);

  // 2. Photographic 3D Cratered Full Moon + Atmospheric Ice-Crystal Moon Halo Ring
  const moonGroup = new THREE.Group();
  const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(6.4, 36, 28), assets.moonMat);
  moonMesh.rotation.y = -Math.PI * 0.48; // Face the iconic lunar maria toward the runner
  moonMesh.renderOrder = -4;

  const moonHaloMat = new THREE.MeshBasicMaterial({
    color: 0xcbe0ff,
    map: assets.celestialGlowTex,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  const moonHalo = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), moonHaloMat);
  moonHalo.position.z = -1.8;
  moonHalo.renderOrder = -5;

  const moonRingMat = new THREE.MeshBasicMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    toneMapped: false,
    side: THREE.DoubleSide,
  });
  const moonRing = new THREE.Mesh(new THREE.RingGeometry(10.5, 12.2, 48), moonRingMat);
  moonRing.position.z = -2.2;
  moonRing.renderOrder = -5;

  moonGroup.add(moonRing, moonHalo, moonMesh);
  group.add(moonGroup);

  // 3. 740-Star Astronomical Starfield with Authentic Spectral Color Temperatures (zero fog washout)
  const starCount = 740;
  const starPositions = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  const palette = [
    new THREE.Color(0xffffff), // A-type pure diamond white
    new THREE.Color(0xdbeafe), // B-type blue-white
    new THREE.Color(0xfef3c7), // G-type warm solar white
    new THREE.Color(0xe0f2fe), // O/B crisp ice white
    new THREE.Color(0xfde68a), // K-type subtle amber star
  ];

  for (let i = 0; i < starCount; i++) {
    const t = (i + 0.5) / starCount;
    const phi = Math.acos(1 - t * 0.86); // upper hemisphere cleanly above city skyline
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    const r = 212 + (i % 11) * 2.0;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi);
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const brightness = i % 9 === 0 ? 1.0 : i % 3 === 0 ? 0.82 : 0.62;
    const col = palette[i % palette.length];
    starColors[i * 3] = col.r * brightness;
    starColors[i * 3 + 1] = col.g * brightness;
    starColors[i * 3 + 2] = col.b * brightness;
  }

  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));

  const starsMat = new THREE.PointsMaterial({
    size: 4.2,
    sizeAttenuation: true,
    map: assets.starSpriteTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  const starsMesh = new THREE.Points(starGeo, starsMat);
  starsMesh.frustumCulled = false;
  starsMesh.renderOrder = -5;
  group.add(starsMesh);

  return {
    group,
    sunGroup,
    sunMat,
    sunInnerGlowMat,
    sunHaloMat,
    moonGroup,
    moonHaloMat,
    starsMesh,
    starsMat,
  };
}

export interface HorizonMountainWaterfallRig {
  group: THREE.Group;
  update: (dt: number, timeSec: number) => void;
  setAtmosphereTint: (
    horizonHex: number,
    zenithHex: number,
    rockTintHex: number,
    waterTintHex: number,
    mistHex: number,
    sunGlowHex: number,
    skyBrightness: number,
    isNight: boolean,
  ) => void;
  dispose: () => void;
}

/**
 * Always-visible photorealistic Distant Alpine Mountain & Cascading Waterfall horizon rig.
 * Uses a single-draw-call GLSL ShaderMaterial with multi-octave ridged-fBm mountain silhouettes,
 * soft aerial-perspective distant blur (never harsh black), natural valley mist, sunlight/moonlight
 * ridge rim lighting, and an animated multi-layer cascading waterfall emerging organically from the gorge.
 */
export function buildHorizonMountainWaterfallGroup(
  maxAnisotropy = 4,
  _isLowMemory = false,
  backdropImageUrl?: string,
): HorizonMountainWaterfallRig {
  const group = new THREE.Group();

  // Safe 1x1 transparent fallback texture while the real panoramic photograph loads (or in headless tests)
  const fallbackData = new Uint8Array([198, 222, 240, 0]);
  const fallbackTex = new THREE.DataTexture(fallbackData, 1, 1, THREE.RGBAFormat);
  fallbackTex.needsUpdate = true;

  const uniforms = {
    uTime: { value: 0 },
    uBackdropTex: { value: fallbackTex as THREE.Texture },
    uHasBackdrop: { value: 0.0 },
    uHorizonColor: { value: new THREE.Color(0xc8e0f2) },
    uZenithColor: { value: new THREE.Color(0x529ae0) },
    uRockColor: { value: new THREE.Color(0x8fb0cf) },
    uWaterColor: { value: new THREE.Color(0xf7fbff) },
    uMistColor: { value: new THREE.Color(0xe3f1fc) },
    uSunGlowColor: { value: new THREE.Color(0xf4f9ff) },
    uSkyBrightness: { value: 1.0 },
    uNightFactor: { value: 0.0 },
  };

  let loadedTex: THREE.Texture | null = null;
  if (backdropImageUrl && typeof Image !== 'undefined') {
    const loader = new THREE.TextureLoader();
    loader.load(
      backdropImageUrl,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
        tex.needsUpdate = true;
        loadedTex = tex;
        uniforms.uBackdropTex.value = tex;
        uniforms.uHasBackdrop.value = 1.0;
      },
      undefined,
      () => {
        // Keep seamless procedural fallback if image ever fails to load
      },
    );
  }

  const vertexShader = /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;

  const fragmentShader = /* glsl */ `
    precision highp float;
    varying vec2 vUv;

    uniform float uTime;
    uniform sampler2D uBackdropTex;
    uniform float uHasBackdrop;
    uniform vec3 uHorizonColor;
    uniform vec3 uZenithColor;
    uniform vec3 uRockColor;
    uniform vec3 uWaterColor;
    uniform vec3 uMistColor;
    uniform vec3 uSunGlowColor;
    uniform float uSkyBrightness;
    uniform float uNightFactor;

    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float noise2D(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }

    float fbm2D(vec2 p) {
      float sum = 0.0;
      float amp = 0.5;
      for (int i = 0; i < 4; i++) {
        sum += noise2D(p) * amp;
        p = p * 2.03 + vec2(17.1, 31.7);
        amp *= 0.5;
      }
      return sum;
    }

    void main() {
      vec2 uv = vUv;
      float x = uv.x;
      float y = uv.y;

      // Soft horizontal & vertical edge feathering so backdrop dissolves seamlessly into live sky dome
      float edgeFade = smoothstep(0.0, 0.14, x) * smoothstep(1.0, 0.86, x);
      float bottomSeat = smoothstep(0.0, 0.14, y);
      float topFade = smoothstep(1.0, 0.78, y);

      vec3 finalCol = uHorizonColor;
      float alpha = 0.0;

      if (uHasBackdrop > 0.5) {
        // Sample ultra-HD photorealistic Swiss Alps mountain & monumental waterfall photograph
        // Framed cleanly at existing horizon position so full jagged ridge & glowing turquoise pool sit behind highway
        vec2 photoUv = vec2(x, clamp(y * 0.96 + 0.02, 0.0, 1.0));
        vec3 photo = texture2D(uBackdropTex, photoUv).rgb;

        // Subtle unsharp micro-detail enhancement keeps granite ridges, pines & waterfall foam tack-sharp HD
        vec3 pL = texture2D(uBackdropTex, photoUv + vec2(-0.0012, 0.0)).rgb;
        vec3 pR = texture2D(uBackdropTex, photoUv + vec2(0.0012, 0.0)).rgb;
        vec3 pU = texture2D(uBackdropTex, photoUv + vec2(0.0, 0.0016)).rgb;
        vec3 pD = texture2D(uBackdropTex, photoUv + vec2(0.0, -0.0016)).rgb;
        vec3 localAvg = (pL + pR + pU + pD) * 0.25;
        photo = clamp(photo + (photo - localAvg) * mix(0.45, 0.20, uNightFactor), 0.0, 1.0);

        // Surgical clear-blue sky removal above mountain ridge:
        // Strictly removes pure royal-blue sky pixels ONLY — keeps white snow caps, dark cliffs, pines,
        // white water foam, and the turquoise plunge pool 100% solid and razor-sharp HD!
        float skyBlueExcess = photo.b - max(photo.r * 1.15, photo.g * 1.03);
        float upperZone = smoothstep(0.42, 0.58, y);
        float isPureSkyBlue = smoothstep(0.05, 0.16, skyBlueExcess) * upperZone;
        float farTopClear = smoothstep(0.84, 0.97, y) * smoothstep(0.01, 0.10, photo.b - photo.r);
        float photoSkyMask = clamp(max(isPureSkyBlue, farTopClear), 0.0, 1.0);

        // Preserve crisp Ultra-HD DSLR contrast, sculpted rock strata, sunlit glaciers & emerald river
        float lum = dot(photo, vec3(0.299, 0.587, 0.114));
        vec3 graded = mix(vec3(lum), photo, mix(1.12, 0.66, uNightFactor));
        // Punchy natural S-curve contrast keeps cliffs & white waterfall foam crystal-clear
        graded = clamp((graded - 0.46) * mix(1.14, 1.00, uNightFactor) + 0.47, 0.0, 1.0);
        // Gentle real-time atmospheric color grading matched to time-of-day sky
        vec3 atmosTint = mix(uHorizonColor, uRockColor, 0.50);
        graded *= mix(vec3(1.0), atmosTint * 1.12, mix(0.06, 0.50, uNightFactor));
        // Minimal crisp aerial perspective (keeps monumental peaks ultra-detailed instead of washed out)
        float distHaze = mix(0.06, 0.16, uNightFactor) + smoothstep(0.70, 0.96, y) * 0.08;
        graded = mix(graded, uHorizonColor, clamp(distHaze, 0.0, 0.30));
        graded *= mix(0.78, 1.02, uSkyBrightness);

        // Live cascading waterfall shimmer locked accurately over the central monumental cascade
        float wfCenter = 0.494 + sin(y * 26.0 - uTime * 1.25) * 0.0020;
        float wfHalfW = mix(0.017, 0.048, smoothstep(0.56, 0.18, y));
        float wfMask = smoothstep(wfHalfW * 1.48, wfHalfW * 0.25, abs(x - wfCenter))
          * smoothstep(0.59, 0.52, y)
          * smoothstep(0.14, 0.26, y);
        float flowA = fbm2D(vec2((x - 0.494) * 185.0, y * 21.0 + uTime * 3.4));
        float flowB = fbm2D(vec2((x - 0.494) * 265.0 + 5.3, y * 31.0 + uTime * 4.8));
        float shimmer = smoothstep(0.32, 0.86, flowA * 0.56 + flowB * 0.54);
        vec3 liveWater = mix(uWaterColor * 0.90, uWaterColor * 1.08, shimmer);
        graded = mix(graded, liveWater, wfMask * shimmer * 0.50);

        // Fine sunlit spray sparkle droplets rising around the plunge pool
        float sprayNoise = noise2D(vec2((x - 0.494) * 95.0, y * 55.0 - uTime * 1.4));
        float sprayZone = exp(-pow((x - 0.494) * 11.0, 2.0)) * exp(-pow((y - 0.23) * 10.5, 2.0));
        graded += uWaterColor * smoothstep(0.68, 0.96, sprayNoise) * sprayZone * 0.18 * (1.0 - uNightFactor * 0.65);

        // Dual drifting cool mist plumes rising smoothly off the turquoise waterfall basin & pine valley
        float mistDriftA = fbm2D(vec2(x * 8.2 + uTime * 0.046, y * 6.8 - uTime * 0.024));
        float mistDriftB = fbm2D(vec2(x * 13.5 - uTime * 0.032, y * 9.0 - uTime * 0.018));
        float plungeMist = exp(-pow((x - 0.494) * 7.2, 2.0)) * exp(-pow((y - 0.20) * 8.2, 2.0)) * (0.45 + 0.55 * mistDriftA);
        float valleyMist = smoothstep(0.24, 0.04, y) * (0.20 + 0.34 * mistDriftB);
        vec3 mistCol = mix(uMistColor, uHorizonColor, 0.36);
        graded = mix(graded, mistCol, clamp(plungeMist * 0.42 + valleyMist * 0.32, 0.0, 0.56));

        // Seamless bottom blend into the highway horizon fog
        graded = mix(uHorizonColor, graded, smoothstep(0.0, 0.12, y));

        finalCol = graded;
        alpha = (1.0 - photoSkyMask) * edgeFade * topFade * smoothstep(0.0, 0.05, y);
        alpha = clamp(max(alpha, plungeMist * 0.26 * edgeFade * bottomSeat), 0.0, 1.0);
      } else {
        // Lightweight natural atmospheric silhouette fallback (only shown before photo finishes loading)
        float cx = x - 0.5;
        float ridge = 0.28 + 0.18 * fbm2D(vec2(x * 4.6, 1.2)) - exp(-cx * cx * 36.0) * 0.08;
        float ridgeMask = smoothstep(ridge + 0.04, ridge - 0.02, y);
        finalCol = mix(uRockColor, uHorizonColor, 0.58);
        alpha = ridgeMask * edgeFade * topFade * 0.85;
      }

      gl_FragColor = vec4(finalCol, alpha);
    }
  `;

  const geo = new THREE.PlaneGeometry(278, 118, 1, 1);
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 44.5, 0);
  mesh.renderOrder = -2;
  mesh.frustumCulled = false;
  group.add(mesh);

  const hTmp = new THREE.Color();
  const zTmp = new THREE.Color();
  const rTmp = new THREE.Color();
  const wTmp = new THREE.Color();
  const mTmp = new THREE.Color();
  const sTmp = new THREE.Color();

  return {
    group,
    update: (_dt: number, timeSec: number) => {
      uniforms.uTime.value = timeSec;
    },
    setAtmosphereTint: (
      horizonHex: number,
      zenithHex: number,
      rockTintHex: number,
      waterTintHex: number,
      mistHex: number,
      sunGlowHex: number,
      skyBrightness: number,
      isNight: boolean,
    ) => {
      uniforms.uHorizonColor.value.lerp(hTmp.setHex(horizonHex), 0.14);
      uniforms.uZenithColor.value.lerp(zTmp.setHex(zenithHex), 0.14);
      uniforms.uRockColor.value.lerp(rTmp.setHex(rockTintHex), 0.14);
      uniforms.uWaterColor.value.lerp(wTmp.setHex(waterTintHex), 0.14);
      uniforms.uMistColor.value.lerp(mTmp.setHex(mistHex), 0.14);
      uniforms.uSunGlowColor.value.lerp(sTmp.setHex(sunGlowHex), 0.14);
      uniforms.uSkyBrightness.value += (THREE.MathUtils.clamp(skyBrightness, 0.45, 1.15) - uniforms.uSkyBrightness.value) * 0.14;
      uniforms.uNightFactor.value += ((isNight ? 1.0 : 0.0) - uniforms.uNightFactor.value) * 0.14;
    },
    dispose: () => {
      geo.dispose();
      mat.dispose();
      fallbackTex.dispose();
      loadedTex?.dispose();
    },
  };
}

export interface RealisticSkyDome {
  mesh: THREE.Mesh;
  uniforms: {
    uTime: { value: number };
    uSunDir: { value: THREE.Vector3 };
    uMoonDir: { value: THREE.Vector3 };
    uDayWeight: { value: number };
    uEveningWeight: { value: number };
    uNightWeight: { value: number };
    uRainWeight: { value: number };
    uOvercastWeight: { value: number };
    uHorizonColor: { value: THREE.Color };
    uThemeZenith: { value: THREE.Color };
    uThemeMid: { value: THREE.Color };
    uThemeHorizon: { value: THREE.Color };
    uThemeGlow: { value: THREE.Color };
    uFogMistBand: { value: number };
    uThemeBlend: { value: number };
    uLightning: { value: number };
  };
}

/**
 * Procedural Classic Realistic Sky Dome blending smoothly between:
 *  - Crystal-Clear Starlit Midnight Sapphire (Night)
 *  - Classic Warm Golden-Rose Sunset (Evening)
 *  - Crisp Classic Royal-Azure Blue Daylight (Day)
 *  - Dramatic Steel-Blue Rainstorm Deck (Rain / Storm)
 * with bright sculpted cumulus clouds, tight solar/lunar glow, Milky Way, and razor-sharp pinpoint stars.
 */
export function buildRealisticSkyDome(): RealisticSkyDome {
  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.15, 0.35, -0.92).normalize() },
    uMoonDir: { value: new THREE.Vector3(-0.15, 0.35, -0.92).normalize() },
    uDayWeight: { value: 1.0 },
    uEveningWeight: { value: 0.0 },
    uNightWeight: { value: 0.0 },
    uRainWeight: { value: 0.0 },
    uOvercastWeight: { value: 0.0 },
    uHorizonColor: { value: new THREE.Color(0x87cbff) },
    uThemeZenith: { value: new THREE.Color(0x0b58dc) },
    uThemeMid: { value: new THREE.Color(0x38a4ff) },
    uThemeHorizon: { value: new THREE.Color(0xb5e2ff) },
    uThemeGlow: { value: new THREE.Color(0xfff8dc) },
    uFogMistBand: { value: 0.04 },
    uThemeBlend: { value: 0.0 },
    uLightning: { value: 0.0 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */ `
      uniform vec3 uSunDir;
      uniform float uDayWeight;
      uniform float uEveningWeight;
      uniform float uNightWeight;
      varying vec3 vLocalDir;
      varying vec3 vVertexSkyColor;

      void main() {
        vec3 dir = normalize(position);
        vLocalDir = dir;

        float y = clamp(dir.y, 0.0, 1.0);
        float horizonBand = pow(1.0 - y, 2.15);
        float midBand = smoothstep(0.05, 0.62, y);
        float sunAzimuthFocus = pow(max(dot(dir, normalize(uSunDir)), 0.0), 2.4);

        // 1. Night: Rich Velvet Midnight Sapphire -> Crisp Starlit Indigo Horizon
        vec3 spaceZenith = vec3(0.005, 0.011, 0.038);
        vec3 spaceMid = vec3(0.015, 0.032, 0.092);
        vec3 spaceHorizon = vec3(0.038, 0.072, 0.160);
        vec3 nightGrad = mix(spaceHorizon, mix(spaceMid, spaceZenith, midBand), smoothstep(0.0, 0.50, y));

        // 2. Evening: Cinematic Twilight Cobalt Zenith -> Warm Rose-Violet -> Luminous Sunset Horizon
        vec3 sunsetZenith = vec3(0.065, 0.115, 0.245);
        vec3 sunsetRose = vec3(0.54, 0.29, 0.34);
        vec3 sunsetGold = vec3(0.86, 0.56, 0.42);
        vec3 eveningGrad = mix(
          mix(sunsetZenith, sunsetRose, pow(1.0 - y, 1.3)),
          sunsetGold,
          clamp(pow(1.0 - y, 2.8) + sunAzimuthFocus * (1.0 - y) * 0.32, 0.0, 1.0)
        );

        // 3. Day: Photographic Open-World Sky (deep Rayleigh sapphire -> vivid cerulean -> crisp azure horizon)
        vec3 dayZenith = vec3(0.016, 0.135, 0.47);
        vec3 daySky = vec3(0.115, 0.41, 0.84);
        vec3 dayHorizon = vec3(0.66, 0.84, 0.98);
        vec3 dayGrad = mix(mix(dayZenith, daySky, horizonBand * 0.82), dayHorizon, pow(1.0 - y, 3.25));

        vVertexSkyColor = dayGrad * uDayWeight + eveningGrad * uEveningWeight + nightGrad * uNightWeight;

        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uMoonDir;
      uniform float uDayWeight;
      uniform float uEveningWeight;
      uniform float uNightWeight;
      uniform float uRainWeight;
      uniform float uOvercastWeight;
      uniform vec3 uHorizonColor;
      uniform vec3 uThemeZenith;
      uniform vec3 uThemeMid;
      uniform vec3 uThemeHorizon;
      uniform vec3 uThemeGlow;
      uniform float uFogMistBand;
      uniform float uThemeBlend;
      uniform float uLightning;
      varying vec3 vLocalDir;
      varying vec3 vVertexSkyColor;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2D(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbm4(vec2 p) {
        float val = 0.0;
        float amp = 0.52;
        mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
        for (int i = 0; i < 4; i++) {
          val += amp * noise2D(p);
          p = rot * p * 2.07 + vec2(13.1, 7.7);
          amp *= 0.49;
        }
        return val;
      }

      float fbm2(vec2 p) {
        mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
        float v = 0.64 * noise2D(p);
        p = rot * p * 2.05 + vec2(13.1, 7.7);
        v += 0.36 * noise2D(p);
        return v;
      }

      void main() {
        vec3 dir = normalize(vLocalDir);
        float y = clamp(dir.y, 0.0, 1.0);

        // Smooth Theme Palette Gradient (Natural Morning / Daylight / Dusk / Midnight — zero yellow wash!)
        vec3 themeGrad = mix(
          uThemeHorizon,
          mix(uThemeMid, uThemeZenith, smoothstep(0.24, 0.90, y)),
          smoothstep(0.0, 0.46, y)
        );
        float horizonGlowBand = exp(-pow((y - 0.06) * 10.5, 2.0));
        themeGrad += uThemeGlow * horizonGlowBand * mix(0.055, 0.10, uEveningWeight);
        // Subtle natural atmospheric horizon mist (keeps sky crystal clear with zero milky fog washout)
        float mistAz = atan(dir.x, -dir.z);
        float mistWaveA = fbm2(vec2(mistAz * 2.4 + uTime * 0.012, y * 10.5));
        float lowMistMask = exp(-pow(y * 12.5, 2.0)) * smoothstep(0.32, 0.88, mistWaveA) * (0.05 + uFogMistBand * 0.38);
        float sunForwardScatter = pow(max(dot(dir, normalize(uSunDir)), 0.0), 8.0);
        vec3 mistTint = mix(uThemeHorizon, uThemeGlow, sunForwardScatter * (0.08 + uEveningWeight * 0.22));
        mistTint = mix(mistTint, vec3(0.14, 0.22, 0.36), uNightWeight * 0.55);
        themeGrad = mix(themeGrad, mistTint, clamp(lowMistMask, 0.0, 0.14));

        vec3 skyCol = mix(vVertexSkyColor, themeGrad, clamp(uThemeBlend, 0.0, 1.0));

        // Rain/Overcast crisp atmospheric steel-blue tint (preserves clarity without muddy washout)
        vec3 rainZenith = mix(vec3(0.16, 0.24, 0.34), vec3(0.03, 0.05, 0.10), uNightWeight);
        vec3 rainHorizon = mix(vec3(0.36, 0.44, 0.54), vec3(0.07, 0.11, 0.18), uNightWeight);
        vec3 rainSky = mix(rainHorizon, rainZenith, smoothstep(0.0, 0.68, y));
        skyCol = mix(skyCol, rainSky, clamp(uRainWeight * 0.56 + uOvercastWeight * 0.18, 0.0, 0.72));

        float clearFactor = clamp(1.0 - uRainWeight * 0.55, 0.35, 1.0);

        // 1. Clean Natural Rayleigh Atmosphere & Restrained Tight Sun Halo (no wide yellow sky bleed!)
        vec3 sunNorm = normalize(uSunDir);
        vec3 moonNorm = normalize(uMoonDir);
        float sunDot = max(dot(dir, sunNorm), 0.0);
        float antiSunDot = max(dot(dir, -sunNorm), 0.0);
        float horizonOpticalDepth = clamp(1.0 / (y + 0.18) - 0.85, 0.0, 2.0);
        vec3 zenithDeepen = mix(vec3(1.0), vec3(0.95, 0.98, 1.04), smoothstep(0.38, 0.95, y) * uDayWeight);
        skyCol *= zenithDeepen;
        vec3 rayleighScatterDay = vec3(0.20, 0.40, 0.66) * horizonOpticalDepth * 0.08 * uDayWeight;
        vec3 beltOfVenus = vec3(0.46, 0.22, 0.38) * exp(-pow((y - 0.11) * 7.8, 2.0)) * (0.35 + 0.55 * antiSunDot) * uEveningWeight * 0.34;
        skyCol += (rayleighScatterDay + beltOfVenus) * clearFactor;

        // Photographic solar aureole: crisp neutral white at noon, vivid molten golden-coral scattering at dusk
        float mieWide = pow(sunDot, 7.5) * 0.26;
        float miePhase = pow(sunDot, 20.0) * 0.22 + pow(sunDot, 84.0) * 0.34;
        float sunTight = pow(sunDot, 260.0);
        vec3 sunGlowDay = vec3(0.98, 0.99, 1.0) * (miePhase * 0.44 + sunTight * 0.42);
        vec3 sunGlowEve = vec3(0.98, 0.44, 0.18) * (mieWide * 0.72)
          + vec3(1.0, 0.68, 0.32) * (miePhase * 0.85)
          + vec3(1.0, 0.94, 0.78) * (sunTight * 0.78);
        skyCol += (sunGlowDay * uDayWeight + sunGlowEve * uEveningWeight) * clearFactor;

        // Subtle cool-neutral horizon glow at night
        float cityGlow = exp(-pow(y * 10.5, 2.0)) * uNightWeight * 0.12;
        skyCol += vec3(0.16, 0.26, 0.42) * cityGlow;

        // 2. Crisp Lunar Glow, Subtle Milky Way, Dual-Layer Pinpoint Stars & Distant Shooting Star
        float moonDot = max(dot(dir, moonNorm), 0.0);
        float moonGlow = pow(moonDot, 24.0) * 0.17 + pow(moonDot, 120.0) * 0.30;
        float moonRingHalo = exp(-pow((acos(clamp(moonDot, 0.0, 1.0)) - 0.14) * 32.0, 2.0)) * 0.055;
        skyCol += vec3(0.76, 0.86, 1.0) * (moonGlow + moonRingHalo) * (uNightWeight + uEveningWeight * 0.22) * clearFactor;

        if ((uNightWeight > 0.04 || uEveningWeight > 0.25) && dir.y > 0.02) {
          float starVis = clamp(uNightWeight + uEveningWeight * 0.24, 0.0, 1.0);
          float starClarity = clamp(1.0 - uRainWeight * 0.62, 0.32, 1.0);
          float milkyBand = exp(-pow((dir.x * 0.65 + dir.y * 0.75 - 0.34) * 4.2, 2.0));
          float dust = fbm2(dir.xz * 4.5 + vec2(2.4, 5.1));
          float dustCore = smoothstep(0.36, 0.86, dust);
          skyCol += vec3(0.14, 0.22, 0.40) * milkyBand * dustCore * uNightWeight * 0.44 * starClarity;

          // Layer A: Crisp bright hero stars with warm/cool spectral tint
          vec2 starGridA = (dir.xz / (dir.y + 0.35)) * 78.0;
          vec2 starIdA = floor(starGridA);
          vec2 starFA = fract(starGridA) - 0.5;
          float seedA = hash21(starIdA);
          if (seedA > 0.952) {
            vec2 jitterA = (vec2(hash21(starIdA + vec2(1.3, 4.7)), hash21(starIdA + vec2(7.9, 2.1))) - 0.5) * 0.52;
            float distA = length(starFA - jitterA);
            float pinA = smoothstep(0.072, 0.011, distA);
            float twinkleA = 0.72 + 0.28 * sin(uTime * 2.9 + seedA * 140.0);
            vec3 tintA = mix(vec3(0.84, 0.92, 1.0), vec3(1.0, 0.94, 0.78), fract(seedA * 17.3));
            skyCol += tintA * pinA * 1.48 * twinkleA * starVis * starClarity * smoothstep(0.02, 0.16, y);
          }

          // Layer B: Fine crisp background starfield
          vec2 starGridB = (dir.xz / (dir.y + 0.35)) * 165.0;
          vec2 starIdB = floor(starGridB);
          vec2 starFB = fract(starGridB) - 0.5;
          float seedB = hash21(starIdB + vec2(31.7, 19.3));
          if (seedB > 0.938) {
            vec2 jitterB = (vec2(hash21(starIdB + vec2(2.9, 6.1)), hash21(starIdB + vec2(5.3, 8.7))) - 0.5) * 0.55;
            float distB = length(starFB - jitterB);
            float pinB = smoothstep(0.065, 0.009, distB);
            float twinkleB = 0.68 + 0.32 * sin(uTime * 2.2 + seedB * 210.0);
            skyCol += vec3(0.92, 0.96, 1.0) * pinB * 1.08 * twinkleB * starVis * starClarity * smoothstep(0.03, 0.18, y);
          }

          // Layer C: Subtle natural distant shooting star gliding periodically across clear night skies
          if (uNightWeight > 0.55 && dir.z < -0.2) {
            float meteorCycle = fract(uTime * 0.085);
            float meteorEpoch = floor(uTime * 0.085);
            if (meteorCycle < 0.11) {
              float mProg = meteorCycle / 0.11;
              vec2 mStart = vec2(mix(-0.42, 0.42, hash21(vec2(meteorEpoch, 3.7))), mix(0.38, 0.68, hash21(vec2(meteorEpoch, 9.1))));
              vec2 mVel = vec2(mix(-0.26, 0.26, hash21(vec2(meteorEpoch, 5.2))), -0.18);
              vec2 mHead = mStart + mVel * mProg;
              vec2 skyProj = vec2(dir.x / max(0.25, -dir.z), dir.y);
              vec2 rel = skyProj - mHead;
              vec2 mDir = normalize(mVel);
              float along = dot(rel, -mDir);
              float perp = length(rel + mDir * along);
              float trail = smoothstep(0.0045, 0.0005, perp) * smoothstep(0.0, 0.015, along) * (1.0 - smoothstep(0.015, 0.13, along));
              float fadeEnv = sin(mProg * 3.14159);
              skyCol += vec3(0.88, 0.95, 1.0) * trail * fadeEnv * 1.35 * uNightWeight * starClarity;
            }
          }
        }

        // 3. HD Realistic Animated Open-World Sky Deck (Wind-Shear Evolving Cumulus + High Cirrus Wisps + Crepuscular Rays)
        if (dir.y > 0.008) {
          float windSpeed = 1.05 + uRainWeight * 1.25;
          float horizonFade = smoothstep(0.014, 0.125, y);
          float celestialClear = 1.0 - smoothstep(0.986, 0.9985, max(sunDot * (uDayWeight + uEveningWeight), moonDot * uNightWeight)) * 0.72;

          vec2 skyPlane = dir.xz / (dir.y + 0.17);

          // Layer 3A: High-altitude sweeping silk cirrus wisps gliding across upper sky
          vec2 cirrusWarp = vec2(sin(uTime * 0.14 + skyPlane.y * 1.4), cos(uTime * 0.11 + skyPlane.x * 1.1)) * 0.045;
          vec2 cirrusUv = skyPlane * vec2(0.55, 1.45) + cirrusWarp + vec2(uTime * 0.011 * windSpeed, -uTime * 0.014 * windSpeed);
          float cirrusNoise = fbm2(cirrusUv * 1.85 + vec2(4.2, -2.1));
          float cirrusMask = smoothstep(0.52, 0.84, cirrusNoise) * smoothstep(0.08, 0.34, y) * (1.0 - uOvercastWeight * 0.5) * 0.32;
          vec3 cirrusCol = mix(vec3(0.97, 0.99, 1.0), vec3(0.99, 0.82, 0.68), uEveningWeight * 0.85);
          cirrusCol = mix(cirrusCol, vec3(0.26, 0.36, 0.54), uNightWeight * 0.88);
          skyCol = mix(skyCol, cirrusCol, cirrusMask * clearFactor);

          // Layer 3B: Sculpted photorealistic cumulus clouds with rolling boil advection & sunlit crowns
          vec2 cloudUv = skyPlane * 0.88 + vec2(uTime * 0.022 * windSpeed, -uTime * 0.028 * windSpeed);
          vec2 billowWarp = vec2(
            fbm2(cloudUv * 0.75 + vec2(uTime * 0.026, -uTime * 0.018)) - 0.5,
            fbm2(cloudUv * 0.75 + vec2(-uTime * 0.020, uTime * 0.024) + vec2(5.2, 1.7)) - 0.5
          ) * 0.18;
          vec2 cloudEvalUv = cloudUv + billowWarp;
          float cMacro = fbm4(cloudEvalUv * 1.02);
          float cPuff = fbm2(cloudEvalUv * 2.45 + vec2(3.1 + uTime * 0.015, -1.7));
          float cRidge = 1.0 - abs(noise2D(cloudEvalUv * 4.2 + vec2(-1.8 - uTime * 0.012, 5.4)) * 2.0 - 1.0);
          float baseDensity = cMacro * 0.64 + cPuff * 0.26 + cRidge * 0.10;

          float cloudLow = mix(0.45, 0.27, uOvercastWeight);
          float cloudHigh = mix(0.66, 0.49, uOvercastWeight);
          float cloudDensity = smoothstep(cloudLow, cloudHigh, baseDensity);
          cloudDensity = cloudDensity * (1.22 - 0.22 * cloudDensity);

          vec2 lightDir2D = normalize(mix(sunNorm.xz, moonNorm.xz, uNightWeight) + vec2(0.001, 0.001));
          float cLight = fbm2((cloudEvalUv + lightDir2D * 0.095) * 1.08);
          float selfLit = clamp(0.64 + (baseDensity - cLight) * 3.1, 0.0, 1.0);

          float hgG = 0.72;
          float hgForward = (1.0 - hgG * hgG) / pow(max(0.18, 1.0 + hgG * hgG - 2.0 * hgG * sunDot), 1.5);
          float silverLining = clamp(hgForward * 0.18, 0.0, 1.25) * smoothstep(0.06, 0.40, cloudDensity) * (1.0 - smoothstep(0.58, 0.94, cloudDensity)) * (uDayWeight + uEveningWeight * 1.3) * clearFactor;

          float cloudMask = clamp(cloudDensity, 0.0, 1.0) * horizonFade * celestialClear * clamp((0.95 - uNightWeight * 0.28) + uOvercastWeight * 0.08, 0.42, 0.97);

          float lightSide = clamp(selfLit * 0.78 + cPuff * 0.22, 0.0, 1.0);
          vec3 dayShadow = vec3(0.38, 0.52, 0.72);
          vec3 dayMid = vec3(0.80, 0.89, 0.98);
          vec3 dayLit = vec3(1.0, 0.995, 0.98);
          vec3 cloudDay = mix(mix(dayShadow, dayMid, smoothstep(0.0, 0.44, lightSide)), dayLit, smoothstep(0.38, 0.90, lightSide))
            + vec3(1.0, 0.99, 0.96) * silverLining * 0.52;
          vec3 cloudEve = mix(vec3(0.18, 0.18, 0.34), vec3(1.0, 0.72, 0.54), lightSide)
            + vec3(1.0, 0.80, 0.60) * silverLining * 0.66;
          vec3 cloudNight = mix(vec3(0.018, 0.032, 0.072), vec3(0.19, 0.30, 0.50), lightSide * 0.62 + moonGlow * 1.65);
          vec3 cloudRain = mix(vec3(0.10, 0.15, 0.22), vec3(0.38, 0.46, 0.58), lightSide * (1.0 - uNightWeight * 0.58));

          vec3 cloudCol = cloudDay * uDayWeight + cloudEve * uEveningWeight + cloudNight * uNightWeight;
          cloudCol = mix(cloudCol, cloudRain, uRainWeight * 0.82);
          skyCol = mix(skyCol, cloudCol, cloudMask);

          // Layer 3B-Rays: Subtle animated volumetric crepuscular sunbeams fanning through drifting clouds
          float rayAngle = atan(dir.x - sunNorm.x * 0.65, max(0.05, dir.y - sunNorm.y * 0.35 + 0.22));
          float rayBands = pow(max(0.0, sin(rayAngle * 14.0 + uTime * 0.28) * 0.5 + 0.5), 3.2)
            * pow(max(0.0, cos(rayAngle * 7.0 - uTime * 0.19) * 0.5 + 0.5), 2.0);
          float rayMask = rayBands * pow(sunDot, 3.2) * (1.0 - cloudMask * 0.55) * smoothstep(0.04, 0.26, y) * (1.0 - smoothstep(0.55, 0.92, y));
          vec3 rayCol = mix(vec3(1.0, 0.96, 0.86), vec3(1.0, 0.72, 0.48), uEveningWeight);
          skyCol += rayCol * rayMask * (uDayWeight * 0.13 + uEveningWeight * 0.18) * clearFactor;

          // Layer 3C: Seamless 360-degree distant open-world city horizon silhouette (zero mountain blocker!)
          float ridgeAz = atan(dir.x, -dir.z);
          float cityCell = floor(ridgeAz * 52.0);
          float cityTowerH = 0.004 + 0.022 * pow(hash21(vec2(cityCell, 11.7)), 1.75);
          float cityMask = (1.0 - smoothstep(cityTowerH - 0.0018, cityTowerH + 0.0018, y)) * smoothstep(-0.015, 0.003, vLocalDir.y);
          vec3 cityDayCol = mix(uHorizonColor * 0.78, uThemeMid * 0.68, 0.36);
          vec3 cityNightCol = vec3(0.05, 0.08, 0.14);
          float cityPin = step(0.86, hash21(vec2(cityCell, floor(y * 320.0)))) * (uNightWeight * 0.75 + uEveningWeight * 0.35);
          vec3 citySilCol = mix(cityDayCol, cityNightCol, uNightWeight) + vec3(1.0, 0.84, 0.55) * cityPin * 0.35;
          skyCol = mix(skyCol, citySilCol, cityMask * 0.42 * (1.0 - uRainWeight * 0.35));

          // Soft realistic aerial perspective horizon glow uniting road & open sky seamlessly
          float baseHaze = exp(-pow(max(0.0, y) * 18.0, 1.8)) * (0.14 + uFogMistBand * 0.26);
          skyCol = mix(skyCol, mix(uHorizonColor, uThemeHorizon, 0.5), clamp(baseHaze, 0.0, 0.34));
        }

        // Storm lightning atmospheric flash
        skyCol += vec3(0.65, 0.75, 1.0) * uLightning * 0.38;

        // Smooth blend below horizon into fog color so skyline gaps are seamless
        float belowHorizon = smoothstep(-0.08, 0.025, vLocalDir.y);
        skyCol = mix(uHorizonColor, skyCol, belowHorizon);

        // Micro ordered dithering eliminates 8-bit sky gradient banding on mobile & desktop panels
        float dither = (hash21(gl_FragCoord.xy) - 0.5) * (1.6 / 255.0);
        gl_FragColor = vec4(max(skyCol + dither, vec3(0.0)), 1.0);
      }
    `,
  });

  // Render skybox at end of opaque pass (renderOrder = 100, depthWrite = false, depthTest = true)
  // so hardware Early-Z skips ~70% of sky pixels occluded by road, cars & skyscrapers.
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(235, 36, 22), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 100;
  return { mesh, uniforms };
}

function createCoachSidePanelGeometry(side: -1 | 1): THREE.ShapeGeometry {
  const shape = new THREE.Shape();
  if (side === 1) {
    // Right flank (+X): rotated +PI/2 so shape.x = -z (-5.65 front -> +5.65 rear)
    shape.moveTo(-5.65, 0.44);
    shape.lineTo(-4.64, 0.44);
    shape.absarc(-4.1, 0.44, 0.54, Math.PI, 0, true);
    shape.lineTo(2.06, 0.44);
    shape.absarc(2.6, 0.44, 0.54, Math.PI, 0, true);
    shape.lineTo(3.86, 0.44);
    shape.absarc(4.4, 0.44, 0.54, Math.PI, 0, true);
  } else {
    // Left flank (-X): rotated -PI/2 so shape.x = +z (-5.65 rear -> +5.65 front)
    shape.moveTo(-5.65, 0.44);
    shape.lineTo(-4.94, 0.44);
    shape.absarc(-4.4, 0.44, 0.54, Math.PI, 0, true);
    shape.lineTo(-3.14, 0.44);
    shape.absarc(-2.6, 0.44, 0.54, Math.PI, 0, true);
    shape.lineTo(3.56, 0.44);
    shape.absarc(4.1, 0.44, 0.54, Math.PI, 0, true);
  }
  shape.lineTo(5.65, 0.44);
  shape.lineTo(5.65, 2.78);
  shape.lineTo(-5.65, 2.78);
  shape.closePath();

  const geo = new THREE.ShapeGeometry(shape, 14);
  const pos = geo.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    uvs[i * 2] = side === 1 ? (px + 5.65) / 11.3 : (5.65 - px) / 11.3;
    uvs[i * 2 + 1] = (py - 0.44) / 2.34;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.rotateY(side === 1 ? Math.PI / 2 : -Math.PI / 2);
  return geo;
}

/**
 * Composite Aerodynamic Modern Metropolitan Express Transit Coach (replaces legacy train slot on the road)
 * Built with sculpted ExtrudeGeometry coach hull, 3 genuine carved wheel arches per side, UV-matched HD side
 * cladding, 3D window mullions, sloped panoramic windshield, dual-element crystal headlamps, and rear engine louvers.
 */
export function buildMetroTrainGroup(assets: SharedAssets, variant = 0): THREE.Group {
  const group = new THREE.Group();

  // 1. Structural underframe chassis & sculpted aerodynamic metallic coach body shell
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.24, 12.1), assets.carGrilleMat);
  chassis.position.set(0, 0.36, 0);
  group.add(chassis);

  const busVariantIdx = Math.abs(variant) % assets.busShellMats.length;
  const busShellMat = assets.busShellMats[busVariantIdx];
  const busSideMat = assets.busBodyMats[busVariantIdx];
  const expressStripeMat = assets.busStripeMats[busVariantIdx];

  const hull = new THREE.Mesh(assets.coachBodyGeo, busShellMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  group.add(hull);

  // 2. Dedicated flush left/right side livery & recessed window cladding (1:1 UV-mapped, zero front/rear stretching)
  const sideGeoL = createCoachSidePanelGeometry(-1);
  const sideGeoR = createCoachSidePanelGeometry(1);
  const sidePanelL = new THREE.Mesh(sideGeoL, busSideMat);
  sidePanelL.position.x = -1.186;
  sidePanelL.castShadow = true;
  sidePanelL.receiveShadow = true;
  const sidePanelR = new THREE.Mesh(sideGeoR, busSideMat);
  sidePanelR.position.x = 1.186;
  sidePanelR.castShadow = true;
  sidePanelR.receiveShadow = true;
  group.add(sidePanelL, sidePanelR);

  // 3D anodized side window mullions, brushed-chrome express ribs, glowing route accent strips & marker lights
  const mullionGeo = new THREE.BoxGeometry(0.036, 1.02, 0.075);
  const cabinGlowMat = new THREE.MeshBasicMaterial({
    color: 0xfef3c7,
    transparent: true,
    opacity: 0.34,
  });
  for (const side of [-1, 1] as const) {
    const rubRail = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.07, 11.35), assets.darkTrimMat);
    rubRail.position.set(side * 1.195, 1.08, 0.0);
    const expressBand = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.20, 11.32), expressStripeMat);
    expressBand.position.set(side * 1.193, 1.24, 0.0);
    const chromeBelt = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.038, 11.32), assets.alloyRimMat);
    chromeBelt.position.set(side * 1.196, 1.48, 0.0);
    const lowerRib = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.028, 11.2), assets.alloyRimMat);
    lowerRib.position.set(side * 1.194, 0.88, 0.0);
    const cabinStrip = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.04, 10.9), cabinGlowMat);
    cabinStrip.position.set(side * 1.194, 2.45, 0.0);
    const topWindowRail = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.05, 11.32), assets.darkTrimMat);
    topWindowRail.position.set(side * 1.193, 2.53, 0.0);
    const cantRail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.048, 11.18), assets.alloyRimMat);
    cantRail.position.set(side * 1.12, 2.98, -0.05);
    group.add(rubRail, expressBand, chromeBelt, lowerRib, cabinStrip, topWindowRail, cantRail);

    for (const mz of [3.72, 2.04, 0.36, -1.32, -3.0, -4.68]) {
      const mullion = new THREE.Mesh(mullionGeo, assets.carGrilleMat);
      mullion.position.set(side * 1.193, 2.0, mz);
      group.add(mullion);
    }
    for (const sz of [5.2, 2.6, 0, -2.6, -5.2]) {
      const sideMarker = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.036, 0.16), assets.neonAmberMat);
      sideMarker.position.set(side * 1.206, 0.62, sz);
      group.add(sideMarker);
    }
  }

  // 3. Sculpted aerodynamic roof cap, leading fairing, dual-fan HVAC pods, dorsal rail spine, copper HV busbars & pantograph insulator base
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.10, 0.12, 11.1), assets.busRoofMat);
  roof.position.set(0, 3.06, -0.2);
  const frontRoofFairing = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.16, 0.84), assets.darkTrimMat);
  frontRoofFairing.position.set(0, 2.98, 5.42);
  frontRoofFairing.rotation.x = 0.24;

  const acPodFront = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.22, 2.65), assets.busRoofMat);
  acPodFront.position.set(0, 3.21, 1.65);
  const acFanGrilleFront = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.04, 2.08), assets.carGrilleMat);
  acFanGrilleFront.position.set(0, 3.32, 1.65);
  const acPodRear = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.22, 2.65), assets.busRoofMat);
  acPodRear.position.set(0, 3.21, -2.05);
  const acFanGrilleRear = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.04, 2.08), assets.carGrilleMat);
  acFanGrilleRear.position.set(0, 3.32, -2.05);

  const copperBusMat = new THREE.MeshStandardMaterial({
    color: 0xb45309,
    metalness: 0.78,
    roughness: 0.28,
  });
  const ceramicInsMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.12,
    roughness: 0.28,
  });
  const hvBusbarGeo = new THREE.BoxGeometry(0.036, 0.034, 9.2);
  const hvBusbarL = new THREE.Mesh(hvBusbarGeo, copperBusMat);
  hvBusbarL.position.set(-0.76, 3.15, -0.2);
  const hvBusbarR = new THREE.Mesh(hvBusbarGeo, copperBusMat);
  hvBusbarR.position.set(0.76, 3.15, -0.2);
  const insulatorGeo = new THREE.CylinderGeometry(0.055, 0.072, 0.12, 10);
  const insL = new THREE.Mesh(insulatorGeo, ceramicInsMat);
  insL.position.set(-0.42, 3.18, -0.2);
  const insR = new THREE.Mesh(insulatorGeo, ceramicInsMat);
  insR.position.set(0.42, 3.18, -0.2);

  // Dorsal aerodynamic roof spine & recessed LED cyan transit beacon bar
  const roofSpine = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 9.6), assets.alloyRimMat);
  roofSpine.position.set(0, 3.16, -0.18);
  const roofBeaconBase = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.06, 0.24), assets.darkTrimMat);
  roofBeaconBase.position.set(0, 3.14, 4.9);
  const roofBeaconBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.50, 0.045, 0.14),
    assets.neonAmberMat,
  );
  roofBeaconBar.position.set(0, 3.17, 4.9);
  group.add(roofBeaconBase);
  // Roof-mounted Twin Chrome Locomotive Air-Horn Trumpets (matches Nathan K3LA train horn SFX!)
  const trainHornGeo = new THREE.CylinderGeometry(0.068, 0.030, 0.42, 12);
  trainHornGeo.rotateX(Math.PI / 2);
  for (const hx of [-0.54, 0.54]) {
    const hornBell = new THREE.Mesh(trainHornGeo, assets.alloyRimMat);
    hornBell.position.set(hx, 3.18, 4.78);
    group.add(hornBell);
  }
  // Folded high-speed pantograph bar between HVAC pods
  const pantoBase = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 0.85), assets.darkTrimMat);
  pantoBase.position.set(0, 3.15, -0.2);
  const pantoPan = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.04, 0.12), copperBusMat);
  pantoPan.position.set(0, 3.31, -0.2);
  const pantoArm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.56), assets.alloyRimMat);
  pantoArm.position.set(0, 3.23, -0.2);
  pantoArm.rotation.x = 0.65;
  group.add(
    roof,
    frontRoofFairing,
    acPodFront,
    acFanGrilleFront,
    acPodRear,
    acFanGrilleRear,
    hvBusbarL,
    hvBusbarR,
    insL,
    insR,
    roofSpine,
    roofBeaconBar,
    pantoBase,
    pantoPan,
    pantoArm,
  );

  for (const cx of [-0.90, 0, 0.90]) {
    const frontClear = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.04, 0.06), assets.neonAmberMat);
    frontClear.position.set(cx, 3.01, 5.84);
    const rearClear = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.04, 0.06), assets.taillightMat);
    rearClear.position.set(cx, 3.01, -6.16);
    group.add(frontClear, rearClear);
  }

  // 4. Aerodynamic sloped front panoramic windshield, cockpit dash/wheel, sunband, twin wipers & LED route header (+Z)
  // ExtrudeGeometry bevelSize=0.09 puts outer front glass plane at z~6.11 (at y=1.94) & brow at z~5.86 (at y=2.70).
  const frontMask = new THREE.Mesh(new THREE.BoxGeometry(2.14, 1.28, 0.10), assets.carGrilleMat);
  frontMask.position.set(0, 1.96, 6.09);
  frontMask.rotation.x = -0.20;

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.02, 1.14, 0.08), assets.carGlassMat);
  windshield.position.set(0, 1.93, 6.125);
  windshield.rotation.x = -0.20;

  const driverDash = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.22, 0.42), assets.darkTrimMat);
  driverDash.position.set(0, 1.44, 5.96);
  const busWheel = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.025, 6, 14), assets.darkTrimMat);
  busWheel.position.set(-0.56, 1.56, 5.92);
  busWheel.rotation.x = 0.65;

  const sunBand = new THREE.Mesh(new THREE.BoxGeometry(2.00, 0.16, 0.08), assets.darkTrimMat);
  sunBand.position.set(0, 2.40, 6.035);
  sunBand.rotation.x = -0.20;

  const destBezel = new THREE.Mesh(new THREE.BoxGeometry(1.90, 0.24, 0.10), assets.carGrilleMat);
  destBezel.position.set(0, 2.70, 5.88);
  destBezel.rotation.x = -0.58;
  const destLed = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.13, 0.11), assets.neonAmberMat);
  destLed.position.set(0, 2.70, 5.895);
  destLed.rotation.x = -0.58;

  // Sculpted front eyebrow divider bar, cyan express fascia wrap & pantograph twin windshield wipers
  const cowlTrim = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.065, 0.16), assets.alloyRimMat);
  cowlTrim.position.set(0, 1.33, 6.21);
  const frontExpressBand = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.11, 0.12), expressStripeMat);
  frontExpressBand.position.set(0, 1.24, 6.22);
  const wiperGeo = new THREE.BoxGeometry(0.84, 0.032, 0.04);
  const wiperHubGeo = new THREE.CylinderGeometry(0.038, 0.044, 0.06, 8);
  wiperHubGeo.rotateX(Math.PI / 2);
  const wiperL = new THREE.Mesh(wiperGeo, assets.darkTrimMat);
  wiperL.position.set(-0.48, 1.44, 6.20);
  wiperL.rotation.set(-0.20, 0, 0.08);
  const wiperR = new THREE.Mesh(wiperGeo, assets.darkTrimMat);
  wiperR.position.set(0.48, 1.44, 6.20);
  wiperR.rotation.set(-0.20, 0, -0.08);
  const hubL = new THREE.Mesh(wiperHubGeo, assets.alloyRimMat);
  hubL.position.set(-0.84, 1.39, 6.22);
  const hubR = new THREE.Mesh(wiperHubGeo, assets.alloyRimMat);
  hubR.position.set(0.84, 1.39, 6.22);
  group.add(
    frontMask,
    windshield,
    driverDash,
    busWheel,
    sunBand,
    destBezel,
    destLed,
    cowlTrim,
    frontExpressBand,
    wiperL,
    wiperR,
    hubL,
    hubR,
  );

  // 5. Sculpted two-tone front bumper, corner air-curtain ducts, grille slats, crystal bi-LED headlamps & twin-arm coach mirrors
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.44, 0.30), assets.darkTrimMat);
  bumper.position.set(0, 0.56, 6.22);
  const lowerLip = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.07, 0.34), assets.carbonFiberMat);
  lowerLip.position.set(0, 0.36, 6.22);
  const lowerAirDam = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.22, 0.10), assets.carGrilleMat);
  lowerAirDam.position.set(0, 0.54, 6.34);
  const frontGrille = new THREE.Mesh(new THREE.BoxGeometry(1.30, 0.30, 0.12), assets.carGrilleMat);
  frontGrille.position.set(0, 1.04, 6.23);
  const frontPlate = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.12, 0.04), assets.licensePlateMat);
  frontPlate.position.set(0, 0.54, 6.39);
  const noseBadge = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.075, 0.05), assets.alloyRimMat);
  noseBadge.position.set(0, 1.20, 6.26);
  // Heavy angled steel rail-guard deflector & twin hanging pneumatic coupler brake hoses
  const deflector = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.18, 0.18), assets.bogieMat);
  deflector.position.set(0, 0.28, 6.26);
  deflector.rotation.x = 0.32;
  const hoseGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.34, 8);
  for (const hx of [-0.42, 0.42]) {
    const hose = new THREE.Mesh(hoseGeo, assets.tireRubberMat);
    hose.position.set(hx, 0.36, 6.38);
    hose.rotation.z = hx > 0 ? -0.18 : 0.18;
    group.add(hose);
  }
  // Vertical brushed-steel cab boarding grab handles flanking front body corners
  const cabGrabGeo = new THREE.BoxGeometry(0.032, 0.72, 0.045);
  for (const side of [-1, 1] as const) {
    const cg = new THREE.Mesh(cabGrabGeo, assets.alloyRimMat);
    cg.position.set(side * 1.195, 1.48, 5.54);
    group.add(cg);
  }
  group.add(bumper, lowerLip, lowerAirDam, frontGrille, frontPlate, noseBadge, deflector);

  for (const gy of [0.96, 1.04, 1.12]) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.022, 0.14), assets.alloyRimMat);
    slat.position.set(0, gy, 6.24);
    group.add(slat);
  }

  const hlPodGeo = new THREE.BoxGeometry(0.50, 0.23, 0.12);
  const hlProjGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.14, 12);
  hlProjGeo.rotateX(Math.PI / 2);
  const hlRingGeo = new THREE.TorusGeometry(0.064, 0.012, 8, 14);
  const drlGeo = new THREE.BoxGeometry(0.44, 0.032, 0.145);
  const airCurtainGeo = new THREE.BoxGeometry(0.24, 0.26, 0.12);
  const fogGeo = new THREE.BoxGeometry(0.20, 0.06, 0.14);
  const mirrorArmGeo = new THREE.BoxGeometry(0.26, 0.04, 0.20);
  const mirrorShellGeo = new THREE.BoxGeometry(0.16, 0.36, 0.12);
  const mirrorGlassGeo = new THREE.BoxGeometry(0.12, 0.30, 0.025);
  const mirrorLedGeo = new THREE.BoxGeometry(0.04, 0.18, 0.13);
  for (const side of [-1, 1] as const) {
    const pod = new THREE.Mesh(hlPodGeo, assets.carGrilleMat);
    pod.position.set(side * 0.85, 0.94, 6.22);
    const projInner = new THREE.Mesh(hlProjGeo, assets.headlightMat);
    projInner.position.set(side * 0.77, 0.95, 6.23);
    const projOuter = new THREE.Mesh(hlProjGeo, assets.headlightMat);
    projOuter.position.set(side * 0.93, 0.95, 6.23);
    const ringInner = new THREE.Mesh(hlRingGeo, assets.alloyRimMat);
    ringInner.position.set(side * 0.77, 0.95, 6.30);
    const ringOuter = new THREE.Mesh(hlRingGeo, assets.alloyRimMat);
    ringOuter.position.set(side * 0.93, 0.95, 6.30);
    const drl = new THREE.Mesh(drlGeo, assets.headlightMat);
    drl.position.set(side * 0.85, 0.84, 6.245);
    const airCurtain = new THREE.Mesh(airCurtainGeo, assets.carGrilleMat);
    airCurtain.position.set(side * 0.98, 0.56, 6.32);
    const fog = new THREE.Mesh(fogGeo, assets.neonAmberMat);
    fog.position.set(side * 0.98, 0.49, 6.34);

    // Authentic long-stalk exterior coach side-view mirrors with reflective inner face
    const mirrorArmTop = new THREE.Mesh(mirrorArmGeo, assets.darkTrimMat);
    mirrorArmTop.position.set(side * 1.24, 2.38, 6.10);
    const mirrorArmBot = new THREE.Mesh(mirrorArmGeo, assets.darkTrimMat);
    mirrorArmBot.position.set(side * 1.24, 2.08, 6.10);
    const mirrorShell = new THREE.Mesh(mirrorShellGeo, assets.darkTrimMat);
    mirrorShell.position.set(side * 1.35, 2.22, 6.16);
    const mirrorGlass = new THREE.Mesh(mirrorGlassGeo, assets.alloyRimMat);
    mirrorGlass.position.set(side * 1.35, 2.22, 6.10);
    const mirrorLed = new THREE.Mesh(mirrorLedGeo, assets.neonAmberMat);
    mirrorLed.position.set(side * 1.41, 2.22, 6.16);
    group.add(
      pod,
      projInner,
      projOuter,
      ringInner,
      ringOuter,
      drl,
      airCurtain,
      fog,
      mirrorArmTop,
      mirrorArmBot,
      mirrorShell,
      mirrorGlass,
      mirrorLed,
    );
  }

  // 5b. Detailed Rear Coach Engine Hatch Louvers, High 3rd Brake Light, Taillight Clusters & Dual Exhausts (-Z)
  const rearWindow = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.64, 0.10), assets.carGlassMat);
  rearWindow.position.set(0, 2.24, -6.22);
  const thirdBrake = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.055, 0.08), assets.taillightMat);
  thirdBrake.position.set(0, 2.74, -6.23);
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.38, 0.26), assets.darkTrimMat);
  rearBumper.position.set(0, 0.56, -6.20);
  const rearPlate = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.04), assets.licensePlateMat);
  rearPlate.position.set(0, 1.54, -6.25);
  group.add(rearWindow, thirdBrake, rearBumper, rearPlate);

  for (let ly = 0.86; ly <= 1.30; ly += 0.11) {
    const louver = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.038, 0.07), assets.carGrilleMat);
    louver.position.set(0, ly, -6.24);
    group.add(louver);
  }
  const exhaustGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.20, 10);
  exhaustGeo.rotateX(Math.PI / 2);
  for (const side of [-1, 1] as const) {
    const rPod = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, 0.10), assets.carGrilleMat);
    rPod.position.set(side * 0.98, 1.24, -6.22);
    const rTail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.54, 0.12), assets.taillightMat);
    rTail.position.set(side * 0.98, 1.30, -6.23);
    const rAmber = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.10, 0.125), assets.neonAmberMat);
    rAmber.position.set(side * 0.98, 0.96, -6.23);
    const exhaust = new THREE.Mesh(exhaustGeo, assets.alloyRimMat);
    exhaust.position.set(side * 0.76, 0.36, -6.26);
    group.add(rPod, rTail, rAmber, exhaust);
  }

  // 6. 6 Rubber wheels with alloy rims seated cleanly in carved wheel-arch housings + 3D arch flares + mudflaps (animated separately)
  const busWheelR = 0.44;
  const busArchGeo = new THREE.CylinderGeometry(0.51, 0.51, 0.20, 16, 1, false, 0, Math.PI);
  busArchGeo.rotateZ(Math.PI / 2);
  const busArchFlareGeo = new THREE.TorusGeometry(0.53, 0.042, 8, 18, Math.PI);
  busArchFlareGeo.rotateY(Math.PI / 2);
  const mudFlapGeo = new THREE.BoxGeometry(0.32, 0.30, 0.04);
  const wheels: THREE.Group[] = [];
  for (const wz of [4.1, -2.6, -4.4]) {
    const archL = new THREE.Mesh(busArchGeo, assets.carGrilleMat);
    archL.position.set(-1.08, 0.44, wz);
    const archR = new THREE.Mesh(busArchGeo, assets.carGrilleMat);
    archR.position.set(1.08, 0.44, wz);
    const flareL = new THREE.Mesh(busArchFlareGeo, assets.darkTrimMat);
    flareL.position.set(-1.19, 0.44, wz);
    const flareR = new THREE.Mesh(busArchFlareGeo, assets.darkTrimMat);
    flareR.position.set(1.19, 0.44, wz);
    group.add(archL, archR, flareL, flareR);
    if (wz < 0) {
      const flapL = new THREE.Mesh(mudFlapGeo, assets.darkTrimMat);
      flapL.position.set(-1.10, 0.24, wz - 0.52);
      const flapR = new THREE.Mesh(mudFlapGeo, assets.darkTrimMat);
      flapR.position.set(1.10, 0.24, wz - 0.52);
      group.add(flapL, flapR);
    }

    const wL = buildWheelMesh(assets, busWheelR, 0.30);
    wL.position.set(-1.12, busWheelR, wz);
    wL.userData.animated = true;
    const wR = buildWheelMesh(assets, busWheelR, 0.30);
    wR.position.set(1.12, busWheelR, wz);
    wR.userData.animated = true;
    group.add(wL, wR);
    wheels.push(wL, wR);
  }

  // 7. Contact shadow & oncoming high-beam bus dipper flash rig
  const shadow = new THREE.Mesh(assets.shadowGeo, assets.shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(3.2, 14.2, 1);
  shadow.position.set(0, 0.015, 0);
  group.add(shadow);

  const busHlOptics = getHeadlightOpticTextures();
  const flashConeMat = new THREE.MeshBasicMaterial({
    map: busHlOptics.beamConeTex,
    color: 0xfff7e2,
    transparent: true,
    opacity: 0.03,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const flashFlareMat = new THREE.MeshBasicMaterial({
    map: busHlOptics.flareTex,
    color: 0xfefdf7,
    transparent: true,
    opacity: 0.11,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const flashGroundMat = new THREE.MeshBasicMaterial({
    map: busHlOptics.roadWashTex,
    color: 0xfff3c8,
    transparent: true,
    opacity: 0.12,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const busBeamGeo = new THREE.ConeGeometry(0.76, 6.8, 14, 1, true);
  busBeamGeo.rotateX(-Math.PI / 2);
  busBeamGeo.translate(0, 0, 3.4);
  const busFlareGeo = new THREE.PlaneGeometry(1.06, 0.48);
  const flashFlares: THREE.Mesh[] = [];
  for (const side of [-1, 1] as const) {
    const beam = new THREE.Mesh(busBeamGeo, flashConeMat);
    beam.position.set(side * 0.85, 0.88, 6.24);
    beam.rotation.x = 0.08;
    group.add(beam);
    const flare = new THREE.Mesh(busFlareGeo, flashFlareMat);
    flare.position.set(side * 0.85, 0.94, 6.32);
    flare.userData.animated = true;
    group.add(flare);
    flashFlares.push(flare);
  }
  const groundPool = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 9.2), flashGroundMat);
  groundPool.rotation.x = -Math.PI / 2;
  groundPool.position.set(0, 0.045, 10.6);
  group.add(groundPool);

  batchStaticSegmentGroup(group);

  // Realistic human-scale metro train (~4.1m roof towering over 1.75m runner, 2.72m wide inside 3.2m lane, circular wheels)
  group.scale.set(1.14, 1.24, 1.24);
  group.userData.wheels = wheels;
  group.userData.flashConeMat = flashConeMat;
  group.userData.flashFlareMat = flashFlareMat;
  group.userData.flashGroundMat = flashGroundMat;
  group.userData.flashFlares = flashFlares;

  // Collect livery meshes (post-batching) so pooled buses/trains swap full-body color skins cleanly on reuse
  const skinPaintMeshes: THREE.Mesh[] = [];
  const skinSideMeshes: THREE.Mesh[] = [];
  const skinStripeMeshes: THREE.Mesh[] = [];
  group.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (obj.material === busShellMat) skinPaintMeshes.push(obj);
    else if (obj.material === busSideMat) skinSideMeshes.push(obj);
    else if (obj.material === expressStripeMat) skinStripeMeshes.push(obj);
  });
  group.userData.skinPaintMeshes = skinPaintMeshes;
  group.userData.skinSideMeshes = skinSideMeshes;
  group.userData.skinStripeMeshes = skinStripeMeshes;

  return group;
}

// Cached HD procedural CanvasTextures for crossing metro train (zero runtime GC across pooled instances)
interface HDTrainTexturePack {
  sideAlbedo: THREE.CanvasTexture;
  sideBump: THREE.CanvasTexture;
  sideRoughness: THREE.CanvasTexture;
  hazardTex: THREE.CanvasTexture;
  jumpPadTex: THREE.CanvasTexture;
  crossbuckTex: THREE.CanvasTexture;
  gateArmTex: THREE.CanvasTexture;
}
let _hdTrainTexCache: HDTrainTexturePack | null = null;

function getHDTrainTexturePack(maxAnisotropy = 8, isLowMemory = false): HDTrainTexturePack {
  if (_hdTrainTexCache) return _hdTrainTexCache;
  const sideScale = isLowMemory ? 1 : 2;
  const mapAniso = Math.max(1, Math.min(isLowMemory ? 4 : 12, maxAnisotropy));

  // 1. Brushed Stainless Steel + Cobalt/Gold Express Livery (2048x1024 High-RAM / 1024x512 crisp HD Low-RAM)
  const sideCanvas = document.createElement('canvas');
  sideCanvas.width = 1024 * sideScale;
  sideCanvas.height = 512 * sideScale;
  const sctx = sideCanvas.getContext('2d');
  if (sctx) {
    sctx.scale(sideScale, sideScale);
    // Ultra-HD brushed titanium & pearl-silver multi-band reflection gradient (realistic sunlit express hull)
    const metalGrad = sctx.createLinearGradient(0, 0, 0, 512);
    metalGrad.addColorStop(0.0, '#141d2b');
    metalGrad.addColorStop(0.08, '#b8c7d9');
    metalGrad.addColorStop(0.18, '#eef3f8');
    metalGrad.addColorStop(0.24, '#8b9db2');
    metalGrad.addColorStop(0.49, '#f3f7fb');
    metalGrad.addColorStop(0.57, '#a7b7ca');
    metalGrad.addColorStop(0.75, '#728397');
    metalGrad.addColorStop(0.89, '#3d4a5c');
    metalGrad.addColorStop(1.0, '#1b232e');
    sctx.fillStyle = metalGrad;
    sctx.fillRect(0, 0, 1024, 512);

    // Subtle horizontal brushed-aluminum micro-grain & fluted lower body ribs
    sctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let y = 0; y < 512; y += 3) {
      sctx.fillRect(0, y, 1024, 1);
    }
    for (let y = 344; y < 452; y += 14) {
      sctx.fillStyle = 'rgba(255,255,255,0.24)';
      sctx.fillRect(0, y, 1024, 2.5);
      sctx.fillStyle = 'rgba(15,23,42,0.28)';
      sctx.fillRect(0, y + 2.5, 1024, 2.5);
    }

    // Dark tinted panoramic upper window band with crisp architectural bevel mask
    sctx.fillStyle = '#09111c';
    sctx.fillRect(14, 114, 996, 166);
    sctx.fillStyle = 'rgba(148, 197, 253, 0.14)';
    sctx.fillRect(14, 116, 996, 26);

    // Luxury Deep Sapphire, Crimson Flash & Champagne-Gold Bullet-Express Livery Stripes
    const stripeGrad = sctx.createLinearGradient(0, 288, 1024, 336);
    stripeGrad.addColorStop(0, '#0f2d59');
    stripeGrad.addColorStop(0.5, '#1d4ed8');
    stripeGrad.addColorStop(1, '#0f2d59');
    sctx.fillStyle = stripeGrad;
    sctx.fillRect(0, 288, 1024, 42);
    sctx.fillStyle = '#dc2626';
    sctx.fillRect(0, 280, 1024, 8);
    sctx.fillStyle = '#eab308';
    sctx.fillRect(0, 330, 1024, 7);
    sctx.fillStyle = '#0f172a';
    sctx.fillRect(0, 337, 1024, 5);

    // Aerodynamic roof cant-rail shoulder + sleek brushed pearl fascia line
    sctx.fillStyle = '#182230';
    sctx.fillRect(0, 0, 1024, 50);
    sctx.fillStyle = '#dc2626';
    sctx.fillRect(0, 50, 1024, 5);
    sctx.fillStyle = '#e2e8f0';
    sctx.fillRect(0, 55, 1024, 3);

    // Route Branding Typography & Car Number Stencil on brushed steel band
    sctx.fillStyle = '#f8fafc';
    sctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
    sctx.textAlign = 'center';
    sctx.fillText('TRANS-METRO EXPRESS · RGM-09', 512, 319);
    sctx.fillStyle = '#fef3c7';
    sctx.font = 'bold 14px monospace';
    sctx.textAlign = 'left';
    sctx.fillText('CAR 01 · 320 KM/H', 54, 314);
    sctx.textAlign = 'right';
    sctx.fillText('EXPRESS LINE', 970, 316);
    sctx.textAlign = 'center';

    // 4 Illuminated Panoramic Passenger Windows with warm cabin interior, seats & LED ceiling strip
    const winXs = [52, 232, 628, 808];
    for (const wx of winXs) {
      const ww = 160;
      const wh = 128;
      const wy = 134;
      // Outer gasket bevel
      sctx.fillStyle = '#1e293b';
      sctx.fillRect(wx - 6, wy - 6, ww + 12, wh + 12);
      // Warm interior cabin glow gradient
      const intGrad = sctx.createLinearGradient(0, wy, 0, wy + wh);
      intGrad.addColorStop(0, '#fef3c7');
      intGrad.addColorStop(0.28, '#fde68a');
      intGrad.addColorStop(0.62, '#64748b');
      intGrad.addColorStop(1, '#1e293b');
      sctx.fillStyle = intGrad;
      sctx.fillRect(wx, wy, ww, wh);
      // Overhead LED cabin light bar
      sctx.fillStyle = '#ffffff';
      sctx.fillRect(wx + 12, wy + 8, ww - 24, 6);
      // Subtle seat headrest silhouettes inside cabin
      sctx.fillStyle = '#0f172a';
      for (const sx of [wx + 24, wx + 68, wx + 112]) {
        sctx.fillRect(sx, wy + 68, 26, 60);
        sctx.fillRect(sx + 4, wy + 52, 18, 18);
      }
      // Diagonal sky specular glass reflection streak
      const glare = sctx.createLinearGradient(wx, wy, wx + ww, wy + wh);
      glare.addColorStop(0, 'rgba(255,255,255,0.28)');
      glare.addColorStop(0.42, 'rgba(255,255,255,0.04)');
      glare.addColorStop(0.5, 'rgba(255,255,255,0.18)');
      glare.addColorStop(1, 'rgba(15,23,42,0.10)');
      sctx.fillStyle = glare;
      sctx.fillRect(wx, wy, ww, wh);
    }

    // Center Twin Bi-Parting Sliding Pocket Doors with Chrome Grab Rails & Door Status Lamp
    const dx = 420;
    const dw = 184;
    const dy = 114;
    const dh = 326;
    sctx.fillStyle = '#334155';
    sctx.fillRect(dx - 8, dy - 8, dw + 16, dh + 8);
    sctx.fillStyle = '#cbd5e1';
    sctx.fillRect(dx, dy, dw / 2 - 3, dh);
    sctx.fillRect(dx + dw / 2 + 3, dy, dw / 2 - 3, dh);
    // Door center rubber seal
    sctx.fillStyle = '#0f172a';
    sctx.fillRect(dx + dw / 2 - 3, dy, 6, dh);
    // Door windows
    for (const sideX of [dx + 14, dx + dw / 2 + 16]) {
      const dg = sctx.createLinearGradient(0, dy + 22, 0, dy + 178);
      dg.addColorStop(0, '#fef3c7');
      dg.addColorStop(0.5, '#94a3b8');
      dg.addColorStop(1, '#1e293b');
      sctx.fillStyle = dg;
      sctx.fillRect(sideX, dy + 22, 58, 152);
      // Chrome vertical grab bar
      sctx.fillStyle = '#e2e8f0';
      sctx.fillRect(sideX + 26, dy + 32, 6, 132);
    }
    // Glowing green DOOR status indicator lamp above doors
    sctx.fillStyle = '#22c55e';
    sctx.fillRect(dx + dw / 2 - 18, dy - 22, 36, 10);
    // Warning amber floor edge stripe
    sctx.fillStyle = '#f59e0b';
    sctx.fillRect(dx, dy + dh - 14, dw, 14);

    // Subtle vertical aluminum panel seams & crisp metallic rivet rows
    sctx.fillStyle = 'rgba(15,23,42,0.38)';
    for (const px of [24, 218, 412, 612, 796, 1000]) {
      sctx.fillRect(px, 56, 2, 424);
      sctx.fillStyle = 'rgba(255,255,255,0.28)';
      sctx.fillRect(px + 2, 56, 1, 424);
      sctx.fillStyle = 'rgba(15,23,42,0.38)';
      for (let ry = 76; ry < 460; ry += 22) {
        sctx.fillRect(px - 4, ry, 2, 2);
        sctx.fillRect(px + 5, ry, 2, 2);
      }
    }
    // Lower cooling louver vents flanking underframe
    for (const vx of [110, 290, 680, 860]) {
      sctx.fillStyle = '#0b1220';
      sctx.fillRect(vx, 376, 62, 50);
      sctx.fillStyle = '#334155';
      for (let ly = 381; ly < 422; ly += 6) {
        sctx.fillRect(vx + 4, ly, 54, 2);
      }
    }
    // Amber LED route indicator matrix box above passenger door header
    sctx.fillStyle = '#020617';
    sctx.fillRect(422, 64, 180, 28);
    sctx.fillStyle = '#fbbf24';
    sctx.font = 'bold 14px monospace';
    sctx.textAlign = 'center';
    sctx.fillText('RGM-09 EXPRESS', 512, 83);

    // Lower skirt dark brake/chassis line
    sctx.fillStyle = '#0f172a';
    sctx.fillRect(0, 456, 1024, 56);
    // Amber LED side clearance markers
    for (const mx of [88, 320, 704, 936]) {
      sctx.fillStyle = '#f59e0b';
      sctx.fillRect(mx, 466, 28, 10);
    }
  }
  const sideAlbedo = new THREE.CanvasTexture(sideCanvas);
  sideAlbedo.colorSpace = THREE.SRGBColorSpace;
  sideAlbedo.generateMipmaps = true;
  sideAlbedo.minFilter = THREE.LinearMipmapLinearFilter;
  sideAlbedo.magFilter = THREE.LinearFilter;
  sideAlbedo.anisotropy = mapAniso;

  // 1b. Crisp Brushed Stainless Steel + Corrugated Rib + Window Recess Bump Map (1024x512 High-RAM / 512x256 Low-RAM)
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 512 * sideScale;
  bumpCanvas.height = 256 * sideScale;
  const bctx = bumpCanvas.getContext('2d');
  if (bctx) {
    bctx.scale(sideScale, sideScale);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, 512, 256);
    // Horizontal brushed micro-grain
    for (let y = 0; y < 256; y += 2) {
      bctx.fillStyle = y % 4 === 0 ? '#8c8c8c' : '#747474';
      bctx.fillRect(0, y, 512, 1);
    }
    // Raised corrugated stainless steel lower body ribs
    for (let y = 171; y < 224; y += 8) {
      bctx.fillStyle = '#d4d4d4';
      bctx.fillRect(0, y, 512, 2);
      bctx.fillStyle = '#383838';
      bctx.fillRect(0, y + 2, 512, 2);
    }
    // Deep recessed panoramic windows
    for (const wx of [26, 116, 314, 404]) {
      bctx.fillStyle = '#181818';
      bctx.fillRect(wx, 67, 80, 64);
    }
    // Recessed pocket door seam + louvers
    bctx.fillStyle = '#282828';
    bctx.fillRect(210, 57, 92, 163);
    bctx.fillStyle = '#9c9c9c';
    bctx.fillRect(212, 59, 43, 159);
    bctx.fillRect(257, 59, 43, 159);
    // Vertical panel seam grooves
    bctx.fillStyle = '#2e2e2e';
    for (const px of [12, 109, 206, 306, 398, 500]) {
      bctx.fillRect(px, 28, 2, 212);
    }
  }
  const sideBump = new THREE.CanvasTexture(bumpCanvas);
  sideBump.generateMipmaps = true;
  sideBump.minFilter = THREE.LinearMipmapLinearFilter;
  sideBump.magFilter = THREE.LinearFilter;
  sideBump.anisotropy = mapAniso;

  // 1c. Crisp PBR Roughness Map (1024x512 High-RAM / 512x256 Low-RAM)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 512 * sideScale;
  roughCanvas.height = 256 * sideScale;
  const rctx = roughCanvas.getContext('2d');
  if (rctx) {
    rctx.scale(sideScale, sideScale);
    // Satin brushed steel base
    rctx.fillStyle = '#5c5c5c';
    rctx.fillRect(0, 0, 512, 256);
    // Ultra-glossy panoramic glass windows (low roughness = sharp reflections)
    rctx.fillStyle = '#0d0d0d';
    for (const wx of [26, 116, 314, 404]) {
      rctx.fillRect(wx, 67, 80, 64);
    }
    // Glossy cobalt express racing stripe
    rctx.fillStyle = '#282828';
    rctx.fillRect(0, 145, 512, 25);
    // Matte dark brake/chassis lower skirt
    rctx.fillStyle = '#c8c8c8';
    rctx.fillRect(0, 228, 512, 28);
  }
  const sideRoughness = new THREE.CanvasTexture(roughCanvas);
  sideRoughness.generateMipmaps = true;
  sideRoughness.minFilter = THREE.LinearMipmapLinearFilter;
  sideRoughness.magFilter = THREE.LinearFilter;
  sideRoughness.anisotropy = mapAniso;

  // 2. Yellow/Black Diagonal Safety Hazard Stripe Texture (cowcatchers & gate arms)
  const hazCanvas = document.createElement('canvas');
  hazCanvas.width = 256;
  hazCanvas.height = 64;
  const hctx = hazCanvas.getContext('2d');
  if (hctx) {
    hctx.fillStyle = '#facc15';
    hctx.fillRect(0, 0, 256, 64);
    hctx.fillStyle = '#0f172a';
    for (let x = -64; x < 320; x += 32) {
      hctx.beginPath();
      hctx.moveTo(x, 0);
      hctx.lineTo(x + 16, 0);
      hctx.lineTo(x - 16, 64);
      hctx.lineTo(x - 32, 64);
      hctx.closePath();
      hctx.fill();
    }
  }
  const hazardTex = new THREE.CanvasTexture(hazCanvas);
  hazardTex.colorSpace = THREE.SRGBColorSpace;
  hazardTex.generateMipmaps = true;
  hazardTex.minFilter = THREE.LinearMipmapLinearFilter;
  hazardTex.magFilter = THREE.LinearFilter;
  hazardTex.anisotropy = mapAniso;
  hazardTex.wrapS = THREE.RepeatWrapping;
  hazardTex.repeat.set(2, 1);

  // 3. Sleek Road-Stenciled Tactical Jump Chevron Guide (crisp realistic asphalt marking, zero toy glow)
  const jumpCanvas = document.createElement('canvas');
  jumpCanvas.width = 512;
  jumpCanvas.height = 512;
  const jctx = jumpCanvas.getContext('2d');
  if (jctx) {
    jctx.clearRect(0, 0, 512, 512);
    const bg = jctx.createLinearGradient(0, 512, 0, 0);
    bg.addColorStop(0, 'rgba(14, 165, 233, 0.0)');
    bg.addColorStop(0.55, 'rgba(14, 165, 233, 0.14)');
    bg.addColorStop(1, 'rgba(226, 232, 240, 0.34)');
    jctx.fillStyle = bg;
    jctx.fillRect(28, 0, 456, 512);

    // Side painted lane border dashes
    jctx.fillStyle = 'rgba(248, 250, 252, 0.55)';
    for (let y = 24; y < 500; y += 64) {
      jctx.fillRect(34, y, 10, 38);
      jctx.fillRect(468, y, 10, 38);
    }

    // Crisp stenciled white-cyan directional chevrons pointing straight through the crossing gap
    jctx.strokeStyle = 'rgba(224, 242, 254, 0.90)';
    jctx.lineWidth = 22;
    jctx.lineCap = 'butt';
    jctx.lineJoin = 'miter';
    for (const cy of [154, 290, 420]) {
      jctx.beginPath();
      jctx.moveTo(114, cy + 48);
      jctx.lineTo(256, cy - 30);
      jctx.lineTo(398, cy + 48);
      jctx.stroke();
    }

    jctx.fillStyle = 'rgba(248, 250, 252, 0.94)';
    jctx.font = '900 66px system-ui, -apple-system, sans-serif';
    jctx.textAlign = 'center';
    jctx.fillText('JUMP', 256, 82);
  }
  const jumpPadTex = new THREE.CanvasTexture(jumpCanvas);
  jumpPadTex.colorSpace = THREE.SRGBColorSpace;
  jumpPadTex.generateMipmaps = true;
  jumpPadTex.minFilter = THREE.LinearMipmapLinearFilter;
  jumpPadTex.magFilter = THREE.LinearFilter;
  jumpPadTex.anisotropy = mapAniso;

  // 4. Crisp Railroad Crossing Crossbuck Sign Texture
  const cbCanvas = document.createElement('canvas');
  cbCanvas.width = 256;
  cbCanvas.height = 64;
  const cctx = cbCanvas.getContext('2d');
  if (cctx) {
    cctx.fillStyle = '#f8fafc';
    cctx.fillRect(0, 0, 256, 64);
    cctx.strokeStyle = '#b91c1c';
    cctx.lineWidth = 8;
    cctx.strokeRect(4, 4, 248, 56);
    cctx.fillStyle = '#0f172a';
    cctx.font = '900 30px system-ui, -apple-system, sans-serif';
    cctx.textAlign = 'center';
    cctx.fillText('RAIL CROSS', 128, 42);
  }
  const crossbuckTex = new THREE.CanvasTexture(cbCanvas);
  crossbuckTex.colorSpace = THREE.SRGBColorSpace;
  crossbuckTex.generateMipmaps = true;
  crossbuckTex.minFilter = THREE.LinearMipmapLinearFilter;
  crossbuckTex.magFilter = THREE.LinearFilter;
  crossbuckTex.anisotropy = mapAniso;

  // 5. Realistic Reflective Red-and-White Diagonal Railroad Crossing Boom-Gate Arm Texture
  const gateCanvas = document.createElement('canvas');
  gateCanvas.width = 512;
  gateCanvas.height = 64;
  const gctx = gateCanvas.getContext('2d');
  if (gctx) {
    gctx.fillStyle = '#f1f5f9';
    gctx.fillRect(0, 0, 512, 64);
    gctx.fillStyle = '#c81e1e';
    for (let x = -64; x < 576; x += 96) {
      gctx.beginPath();
      gctx.moveTo(x, 0);
      gctx.lineTo(x + 48, 0);
      gctx.lineTo(x + 18, 64);
      gctx.lineTo(x - 30, 64);
      gctx.closePath();
      gctx.fill();
    }
    // Thin brushed-aluminum upper/lower edge trim + subtle rubber wear strip
    gctx.fillStyle = '#475569';
    gctx.fillRect(0, 0, 512, 6);
    gctx.fillStyle = '#0f172a';
    gctx.fillRect(0, 56, 512, 8);
  }
  const gateArmTex = new THREE.CanvasTexture(gateCanvas);
  gateArmTex.colorSpace = THREE.SRGBColorSpace;
  gateArmTex.generateMipmaps = true;
  gateArmTex.minFilter = THREE.LinearMipmapLinearFilter;
  gateArmTex.magFilter = THREE.LinearFilter;
  gateArmTex.anisotropy = mapAniso;

  _hdTrainTexCache = { sideAlbedo, sideBump, sideRoughness, hazardTex, jumpPadTex, crossbuckTex, gateArmTex };
  return _hdTrainTexCache;
}

/**
 * AAA HD Realistic Lateral Crossing High-Speed Bullet Metro Train Assembly (`cross_train`).
 * Twin sculpted aerodynamic steel rail cars with 1024x512 brushed-aluminum PBR livery, glowing
 * warm passenger interiors, sliding pocket doors, beveled bullet noses with crystal LED headlamps,
 * industrial coil-spring rail bogies, roof diamond pantographs, crossbuck warning signals, and a
 * bright glowing cyan JUMP chevron center space (`gapWidth ~3.4m`).
 */
export function buildCrossingTrainGroup(
  assets: SharedAssets,
  maxAnisotropy = 8,
  isLowMemory = false,
): THREE.Group {
  const group = new THREE.Group();
  const texPack = getHDTrainTexturePack(maxAnisotropy, isLowMemory);

  const sideLiveryMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: texPack.sideAlbedo,
    bumpMap: texPack.sideBump,
    bumpScale: 0.042,
    roughnessMap: texPack.sideRoughness,
    roughness: 0.28,
    metalness: 0.84,
    clearcoat: 1.0,
    clearcoatRoughness: 0.015,
    reflectivity: 1.0,
    envMapIntensity: 2.6,
  });
  const hazardMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: texPack.hazardTex,
    roughness: 0.42,
    metalness: 0.22,
  });
  const railSteelMat = new THREE.MeshStandardMaterial({
    color: 0xb0bec5,
    metalness: 0.94,
    roughness: 0.18,
  });
  const bogieMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.78,
    roughness: 0.46,
  });
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    metalness: 0.88,
    roughness: 0.28,
  });
  const ceramicMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.22,
    metalness: 0.1,
  });

  // 1. Wide Cross-road Heavy Ballast Bed, Concrete Sleepers & Gleaming Vignoles Steel I-Beam Rails
  const trackBed = new THREE.Group();
  const ballast = new THREE.Mesh(
    new THREE.BoxGeometry(30.0, 0.02, 2.7),
    new THREE.MeshStandardMaterial({ color: 0x1e242e, roughness: 0.96, metalness: 0.04 }),
  );
  ballast.position.set(0, 0.01, 0);
  trackBed.add(ballast);

  const railTopSheenMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.98,
    roughness: 0.12,
  });
  const railGeo = new THREE.BoxGeometry(30.0, 0.075, 0.11);
  const railTopGeo = new THREE.BoxGeometry(30.0, 0.012, 0.075);
  const railBaseGeo = new THREE.BoxGeometry(30.0, 0.022, 0.22);
  for (const rz of [-0.88, 0.88]) {
    const railHead = new THREE.Mesh(railGeo, railSteelMat);
    railHead.position.set(0, 0.055, rz);
    const railTop = new THREE.Mesh(railTopGeo, railTopSheenMat);
    railTop.position.set(0, 0.095, rz);
    const railFoot = new THREE.Mesh(railBaseGeo, bogieMat);
    railFoot.position.set(0, 0.025, rz);
    trackBed.add(railHead, railTop, railFoot);
  }
  const sleeperGeo = new THREE.BoxGeometry(0.28, 0.036, 2.38);
  const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x3b4452, roughness: 0.92, metalness: 0.06 });
  for (let sx = -14.2; sx <= 14.2; sx += 0.88) {
    const tie = new THREE.Mesh(sleeperGeo, sleeperMat);
    tie.position.set(sx, 0.02, 0);
    trackBed.add(tie);
  }
  trackBed.scale.set(1.0, 1.0, 1.24);
  group.add(trackBed);

  // Helper to construct one HD articulated bullet metro rail car facing the crossing gap
  const buildRailCar = (side: -1 | 1): THREE.Group => {
    const car = new THREE.Group();
    const carLen = 10.6;
    const bodyLen = 9.15;
    const carDepth = 2.32;
    const noseDir = side === -1 ? 1 : -1;
    // Shift body slightly away from gap so tapered aerodynamic bullet nose fills up to +/- carLen*0.5
    const bodyOffsetX = -noseDir * 0.72;

    // Chamfered ExtrudeGeometry cross-section profile along X for smooth beveled roof shoulders
    const bodyShape = new THREE.Shape();
    const hw = carDepth * 0.5;
    bodyShape.moveTo(-hw + 0.08, 0.56);
    bodyShape.lineTo(hw - 0.08, 0.56);
    bodyShape.lineTo(hw, 0.72);
    bodyShape.lineTo(hw, 2.86);
    bodyShape.quadraticCurveTo(hw - 0.06, 3.22, hw - 0.44, 3.28);
    bodyShape.lineTo(-hw + 0.44, 3.28);
    bodyShape.quadraticCurveTo(-hw + 0.06, 3.22, -hw, 2.86);
    bodyShape.lineTo(-hw, 0.72);
    bodyShape.closePath();

    const shellGeo = new THREE.ExtrudeGeometry(bodyShape, {
      depth: bodyLen,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.04,
      bevelSegments: 2,
    });
    // Center along X (extrusion starts on Z, rotate Y by +90 deg so extrusion maps to X!)
    shellGeo.translate(0, 0, -bodyLen * 0.5);
    shellGeo.rotateY(Math.PI / 2);

    const shell = new THREE.Mesh(shellGeo, assets.busShellMat);
    shell.position.set(bodyOffsetX, 0, 0);
    shell.castShadow = true;
    shell.receiveShadow = true;
    car.add(shell);

    // Flush 1024x512 HD brushed stainless-steel livery + illuminated cabin windows + sliding doors on both faces
    const sidePlaneGeo = new THREE.PlaneGeometry(bodyLen, 2.54);
    const sideFaceF = new THREE.Mesh(sidePlaneGeo, sideLiveryMat);
    sideFaceF.position.set(bodyOffsetX, 1.88, carDepth * 0.5 + 0.046);
    const sideFaceB = new THREE.Mesh(sidePlaneGeo, sideLiveryMat);
    sideFaceB.position.set(bodyOffsetX, 1.88, -(carDepth * 0.5 + 0.046));
    sideFaceB.rotation.y = Math.PI;
    car.add(sideFaceF, sideFaceB);

    // 3D Stainless Extruded Beltlines, Window Mullions, Cyan Express Accent Strip & Cant-Rail Gutter
    const expressAccentMat = new THREE.MeshPhysicalMaterial({
      color: 0xdc2626,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.25,
      metalness: 0.72,
      roughness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    });
    const chromeStripGeo = new THREE.BoxGeometry(bodyLen - 0.16, 0.048, 0.045);
    const accentStripGeo = new THREE.BoxGeometry(bodyLen - 0.24, 0.06, 0.036);
    const cantRailGeo = new THREE.BoxGeometry(bodyLen - 0.12, 0.055, 0.06);
    const doorGrabGeo = new THREE.BoxGeometry(0.035, 0.85, 0.045);
    const mullionGeo = new THREE.BoxGeometry(0.08, 0.72, 0.045);
    for (const sideZ of [-1, 1] as const) {
      const zOut = sideZ * (carDepth * 0.5 + 0.056);
      const upperBelt = new THREE.Mesh(chromeStripGeo, railSteelMat);
      upperBelt.position.set(bodyOffsetX, 2.55, zOut);
      const midBelt = new THREE.Mesh(chromeStripGeo, railSteelMat);
      midBelt.position.set(bodyOffsetX, 1.56, zOut);
      const cyanBand = new THREE.Mesh(accentStripGeo, expressAccentMat);
      cyanBand.position.set(bodyOffsetX, 1.38, zOut);
      const lowerBelt = new THREE.Mesh(chromeStripGeo, bogieMat);
      lowerBelt.position.set(bodyOffsetX, 0.72, zOut);
      const cantRail = new THREE.Mesh(cantRailGeo, assets.alloyRimMat);
      cantRail.position.set(bodyOffsetX, 2.98, sideZ * (carDepth * 0.5 + 0.02));
      car.add(upperBelt, midBelt, cyanBand, lowerBelt, cantRail);
      // 3D chrome door grab bars flanking center pocket doors
      for (const gx of [-0.94, 0.94]) {
        const grab = new THREE.Mesh(doorGrabGeo, railSteelMat);
        grab.position.set(bodyOffsetX + gx, 1.48, zOut + sideZ * 0.014);
        car.add(grab);
      }
      // 3D vertical window pillar mullions
      for (const mx of [-3.9, -2.35, -0.82, 0.82, 2.35, 3.9]) {
        const mullion = new THREE.Mesh(mullionGeo, bogieMat);
        mullion.position.set(bodyOffsetX + mx, 2.08, zOut);
        car.add(mullion);
      }
    }

    // Underbody aerodynamic fairing skirt, traction-inverter cooling boxes & chassis frame
    const underChassis = new THREE.Mesh(new THREE.BoxGeometry(bodyLen - 0.3, 0.28, 2.04), bogieMat);
    underChassis.position.set(bodyOffsetX, 0.50, 0);
    car.add(underChassis);
    for (const ux of [-1.05, 1.05]) {
      const inverter = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.36, 2.02), assets.carGrilleMat);
      inverter.position.set(bodyOffsetX + ux, 0.42, 0);
      car.add(inverter);
    }

    // 2 Detailed Industrial Rail Bogies (Trucks) with Side-Frames, Coil Springs, Disc Brakes & Flanged Wheels
    const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.16, 20);
    wheelGeo.rotateX(Math.PI / 2);
    const flangeGeo = new THREE.CylinderGeometry(0.415, 0.415, 0.036, 20);
    flangeGeo.rotateX(Math.PI / 2);
    const discGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.19, 14);
    discGeo.rotateX(Math.PI / 2);
    const springGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.28, 10);
    const bogieFrameGeo = new THREE.BoxGeometry(1.94, 0.20, 0.15);
    const axleBoxGeo = new THREE.BoxGeometry(0.24, 0.22, 0.18);

    for (const bx of [bodyOffsetX - 2.9, bodyOffsetX + 2.9]) {
      for (const sideZ of [-1, 1] as const) {
        const bFrame = new THREE.Mesh(bogieFrameGeo, bogieMat);
        bFrame.position.set(bx, 0.44, sideZ * 1.03);
        const spring = new THREE.Mesh(springGeo, copperMat);
        spring.position.set(bx, 0.48, sideZ * 0.99);
        car.add(bFrame, spring);
        for (const ax of [-0.58, 0.58]) {
          const wheel = new THREE.Mesh(wheelGeo, railSteelMat);
          wheel.position.set(bx + ax, 0.36, sideZ * 0.88);
          const flange = new THREE.Mesh(flangeGeo, railSteelMat);
          flange.position.set(bx + ax, 0.36, sideZ * 0.79);
          const disc = new THREE.Mesh(discGeo, assets.darkTrimMat);
          disc.position.set(bx + ax, 0.36, sideZ * 0.88);
          const axleBox = new THREE.Mesh(axleBoxGeo, railSteelMat);
          axleBox.position.set(bx + ax, 0.38, sideZ * 1.06);
          wheel.userData.isCrossWheel = true;
          car.add(wheel, flange, disc, axleBox);
        }
      }
    }

    // Sculpted Roof Equipment Deck: Dual Ribbed HVAC Pods, High-Voltage Busbar Rails & Articulated Diamond Pantograph!
    const hvacGeo = new THREE.BoxGeometry(2.15, 0.24, 1.52);
    const grilleGeo = new THREE.BoxGeometry(1.72, 0.04, 1.18);
    for (const hx of [-2.45, 2.45]) {
      const pod = new THREE.Mesh(hvacGeo, assets.busRoofMat);
      pod.position.set(bodyOffsetX + hx, 3.38, 0);
      const fanGrille = new THREE.Mesh(grilleGeo, assets.carGrilleMat);
      fanGrille.position.set(bodyOffsetX + hx, 3.51, 0);
      car.add(pod, fanGrille);
    }
    for (const bz of [-0.62, 0.62]) {
      const hvBusbar = new THREE.Mesh(new THREE.BoxGeometry(bodyLen - 0.8, 0.032, 0.035), copperMat);
      hvBusbar.position.set(bodyOffsetX, 3.33, bz);
      car.add(hvBusbar);
    }
    // Roof Pantograph on ceramic insulators with twin copper collector bows
    const pantoX = bodyOffsetX;
    for (const iz of [-0.45, 0.45]) {
      const insulator = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.22, 10), ceramicMat);
      insulator.position.set(pantoX, 3.39, iz);
      car.add(insulator);
    }
    const lowerArm = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.055, 0.06), assets.alloyRimMat);
    lowerArm.position.set(pantoX + noseDir * 0.26, 3.58, 0);
    lowerArm.rotation.z = noseDir * 0.42;
    const upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.05, 0.055), assets.alloyRimMat);
    upperArm.position.set(pantoX - noseDir * 0.02, 3.86, 0);
    upperArm.rotation.z = -noseDir * 0.36;
    const collectorBow = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.048, 1.54), copperMat);
    collectorBow.position.set(pantoX + noseDir * 0.36, 4.04, 0);
    car.add(lowerArm, upperArm, collectorBow);

    // Aerodynamic Sculpted Shinkansen-Grade Bullet Cab Nose facing the Jumpable Center Gap!
    const noseRootX = noseDir * (carLen * 0.5 - 1.42);
    const noseGroup = new THREE.Group();
    noseGroup.position.set(noseRootX, 0, 0);

    // Smooth chamfered metallic bullet shell + lower splitter apron
    const noseBody = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.98, 2.22), assets.busShellMat);
    noseBody.position.set(noseDir * 0.64, 1.66, 0);
    noseBody.castShadow = true;
    const noseCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 1.12, 1.16, 16),
      assets.busShellMat,
    );
    noseCap.rotation.z = noseDir * (-Math.PI / 2);
    noseCap.scale.set(0.90, 1, 1.02);
    noseCap.position.set(noseDir * 1.24, 1.56, 0);

    // Glowing express cobalt shoulder wrap tying nose to side livery
    const noseStripe = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.22, 2.26), expressAccentMat);
    noseStripe.position.set(noseDir * 0.68, 1.38, 0);

    // Sculpted dark panoramic driver cab windshield visor + chrome surround + wiper arm
    const cabBezel = new THREE.Mesh(new THREE.BoxGeometry(1.04, 1.08, 2.08), bogieMat);
    cabBezel.position.set(noseDir * 0.99, 2.38, 0);
    cabBezel.rotation.z = noseDir * 0.40;
    const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.94, 1.92), assets.carGlassMat);
    cabGlass.position.set(noseDir * 1.05, 2.39, 0);
    cabGlass.rotation.z = noseDir * 0.40;
    const cabWiper = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.72, 0.04), railSteelMat);
    cabWiper.position.set(noseDir * 1.32, 2.25, 0.28);
    cabWiper.rotation.z = noseDir * 0.40;
    cabWiper.rotation.x = 0.24;
    const cabWiperL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.72, 0.04), railSteelMat);
    cabWiperL.position.set(noseDir * 1.32, 2.25, -0.28);
    cabWiperL.rotation.z = noseDir * 0.40;
    cabWiperL.rotation.x = -0.18;
    const wiperCowl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 2.02), bogieMat);
    wiperCowl.position.set(noseDir * 1.24, 1.90, 0);
    noseGroup.add(cabWiperL, wiperCowl);

    // LED Route Destination Header above cab windshield + Twin Chrome Roof Air-Horn Trumpets
    const destFrame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 1.52), bogieMat);
    destFrame.position.set(noseDir * 0.72, 2.98, 0);
    const destBar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 1.36), assets.neonAmberMat);
    destBar.position.set(noseDir * 0.78, 2.98, 0);
    const crossHornGeo = new THREE.CylinderGeometry(0.062, 0.028, 0.38, 12);
    crossHornGeo.rotateZ(noseDir * (-Math.PI / 2));
    for (const hz of [-0.46, 0.46]) {
      const ch = new THREE.Mesh(crossHornGeo, railSteelMat);
      ch.position.set(noseDir * 0.44, 3.30, hz);
      noseGroup.add(ch);
    }

    // Sculpted yellow/black striped cowcatcher snowplow apron + pneumatic coupler horn + side ditch lamps
    const plow = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.54, 2.26), hazardMat);
    plow.position.set(noseDir * 1.24, 0.52, 0);
    plow.rotation.z = noseDir * 0.26;
    const coupler = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.28, 0.46), bogieMat);
    coupler.position.set(noseDir * 1.60, 0.64, 0);

    // Dual Bi-LED Crystal Projector Headlamps, Amber Ditch Lights, Volumetric Rail Beam Cones & Upper Red Safety Brow Bar
    const trainOptics = getHeadlightOpticTextures();
    const hlGeo = new THREE.CylinderGeometry(0.118, 0.118, 0.20, 16);
    hlGeo.rotateZ(Math.PI / 2);
    const hlBezelGeo = new THREE.TorusGeometry(0.132, 0.024, 10, 18);
    hlBezelGeo.rotateY(Math.PI / 2);
    const ditchGeo = new THREE.CylinderGeometry(0.072, 0.072, 0.15, 12);
    ditchGeo.rotateZ(Math.PI / 2);
    const trainBeamGeo = new THREE.ConeGeometry(0.76, 7.6, 16, 1, true);
    trainBeamGeo.rotateZ(noseDir * (-Math.PI / 2));
    trainBeamGeo.translate(noseDir * 3.8, 0, 0);
    const trainBeamMat = new THREE.MeshBasicMaterial({
      map: trainOptics.beamConeTex,
      color: 0xf4f9ff,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const trainFlareMat = new THREE.MeshBasicMaterial({
      map: trainOptics.flareTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const trainFlareGeo = new THREE.PlaneGeometry(1.42, 0.68);
    for (const sz of [-0.66, 0.66]) {
      const hl = new THREE.Mesh(hlGeo, assets.headlightMat);
      hl.position.set(noseDir * 1.56, 1.18, sz);
      const bezel = new THREE.Mesh(hlBezelGeo, railSteelMat);
      bezel.position.set(noseDir * 1.65, 1.18, sz);
      const ditch = new THREE.Mesh(ditchGeo, assets.neonAmberMat);
      ditch.position.set(noseDir * 1.52, 0.88, sz * 1.18);
      const beam = new THREE.Mesh(trainBeamGeo, trainBeamMat);
      beam.position.set(noseDir * 1.66, 1.16, sz);
      beam.rotation.z = noseDir * -0.06;
      const flare = new THREE.Mesh(trainFlareGeo, trainFlareMat);
      flare.position.set(noseDir * 1.72, 1.18, sz);
      flare.rotation.y = noseDir * (Math.PI / 2);
      noseGroup.add(hl, bezel, ditch, beam, flare);
    }
    // Roof-mounted high-visibility amber safety strobe dome on leading bullet cab
    const strobeDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 12, 10),
      assets.neonAmberMat,
    );
    strobeDome.position.set(noseDir * 0.46, 3.36, 0);
    noseGroup.add(strobeDome);

    const tailBrow = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.13, 1.78), assets.taillightMat);
    tailBrow.position.set(noseDir * 0.90, 2.75, 0);

    noseGroup.add(
      noseBody,
      noseCap,
      noseStripe,
      cabBezel,
      cabGlass,
      cabWiper,
      destFrame,
      destBar,
      plow,
      coupler,
      tailBrow,
    );
    car.add(noseGroup);

    // Rear articulated rubber corridor gangway bellows on outer trailing end
    const bellow = new THREE.Mesh(new THREE.BoxGeometry(0.46, 2.32, 1.92), assets.darkTrimMat);
    bellow.position.set(-noseDir * (carLen * 0.5 + 0.08), 1.84, 0);
    car.add(bellow);

    return car;
  };

  const leftCar = buildRailCar(-1);
  const rightCar = buildRailCar(1);
  // Real human-scale bullet train proportions: uniform 1.24x keeps circular wheels & crisp textures while towering at ~4.1m body / ~5.0m pantograph!
  leftCar.scale.setScalar(1.24);
  rightCar.scale.setScalar(1.24);
  group.add(leftCar, rightCar);

  // 2. Center Jumpable Coupler Deck & Bright Glowing Cyan JUMP >> Chevron Pad
  const gapGroup = new THREE.Group();
  const couplerDeck = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.44, 0.96), bogieMat);
  couplerDeck.position.set(0, 0.22, 0);
  const hazardEdge = new THREE.Mesh(new THREE.BoxGeometry(3.38, 0.12, 1.0), hazardMat);
  hazardEdge.position.set(0, 0.14, 0);
  const jumpStripMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.92,
  });
  const couplerGlowTop = new THREE.Mesh(new THREE.BoxGeometry(3.28, 0.075, 0.44), jumpStripMat);
  couplerGlowTop.position.set(0, 0.47, 0);
  // Twin brushed-steel rail tread ribs framing the crisp cyan LED jump deck
  const deckRibGeo = new THREE.BoxGeometry(3.36, 0.055, 0.10);
  const deckRibF = new THREE.Mesh(deckRibGeo, railSteelMat);
  deckRibF.position.set(0, 0.46, 0.34);
  const deckRibB = new THREE.Mesh(deckRibGeo, railSteelMat);
  deckRibB.position.set(0, 0.46, -0.34);

  // Crisp road-stenciled "JUMP" chevron approach guide (clean subtle asphalt marking)
  const approachPadMat = new THREE.MeshBasicMaterial({
    map: texPack.jumpPadTex,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const approachPad = new THREE.Mesh(new THREE.PlaneGeometry(3.10, 3.6), approachPadMat);
  approachPad.rotation.x = -Math.PI / 2;
  approachPad.position.set(0, 0.048, 2.65);

  const edgePostGeo = new THREE.BoxGeometry(0.14, 0.68, 0.14);
  const postL = new THREE.Mesh(edgePostGeo, assets.neonAmberMat);
  postL.position.set(-1.62, 0.36, 0.95);
  const postR = new THREE.Mesh(edgePostGeo, assets.neonAmberMat);
  postR.position.set(1.62, 0.36, 0.95);
  gapGroup.add(couplerDeck, hazardEdge, couplerGlowTop, deckRibF, deckRibB, approachPad, postL, postR);
  group.add(gapGroup);

  // 3. Professional Railroad Crossing Warning Masts, X Crossbucks & Hooded Flashing LED Beacons
  const crossbuckMat = new THREE.MeshBasicMaterial({ map: texPack.crossbuckTex });
  const beaconMatL = new THREE.MeshBasicMaterial({ color: 0xff2b45 });
  const beaconMatR = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
  const beaconGeo = new THREE.SphereGeometry(0.22, 14, 12);
  const hoodGeo = new THREE.CylinderGeometry(0.27, 0.27, 0.22, 14, 1, true);
  hoodGeo.rotateX(Math.PI / 2);
  const crossingBeacons: THREE.Mesh[] = [];
  for (const side of [-1, 1] as const) {
    const poleX = side * 6.45;
    const poleZ = 1.76;
    const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.44, 0.76), bogieMat);
    basePlinth.position.set(poleX, 0.22, poleZ);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 5.75, 12), assets.alloyRimMat);
    pole.position.set(poleX, 2.88, poleZ);

    // Classic Railroad X Crossbuck Blades (scaled cleanly above tall human-scale train deck)
    const cb1 = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.28, 0.06), crossbuckMat);
    cb1.position.set(poleX, 5.12, poleZ + 0.10);
    cb1.rotation.z = 0.56;
    const cb2 = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.28, 0.06), crossbuckMat);
    cb2.position.set(poleX, 5.12, poleZ + 0.12);
    cb2.rotation.z = -0.56;

    // Twin Hooded Red / Amber Alternating Flashing Signals
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.15, 0.16), bogieMat);
    bar.position.set(poleX - side * 0.48, 4.24, poleZ);
    const lampL = new THREE.Mesh(beaconGeo, beaconMatL);
    lampL.position.set(poleX - side * 0.22, 4.24, poleZ + 0.16);
    const hoodL = new THREE.Mesh(hoodGeo, bogieMat);
    hoodL.position.set(poleX - side * 0.22, 4.24, poleZ + 0.18);
    const lampR = new THREE.Mesh(beaconGeo, beaconMatR);
    lampR.position.set(poleX - side * 0.84, 4.24, poleZ + 0.16);
    const hoodR = new THREE.Mesh(hoodGeo, bogieMat);
    hoodR.position.set(poleX - side * 0.84, 4.24, poleZ + 0.18);

    crossingBeacons.push(lampL, lampR);
    group.add(basePlinth, pole, cb1, cb2, bar, lampL, hoodL, lampR, hoodR);
  }

  // 4. HD Motorized Automated Railroad Crossing Boom-Gate Barriers on BOTH sides (+Z approach & -Z exit)
  // Arms sit lowered horizontally across the crossing while the train arrives, and automatically lift UP (~80°) as the runner approaches!
  const gateArmMat = new THREE.MeshStandardMaterial({
    map: texPack.gateArmTex,
    roughness: 0.34,
    metalness: 0.38,
    envMapIntensity: 1.35,
  });
  const gateLampMat = new THREE.MeshBasicMaterial({ color: 0xff2238 });
  const gateLampGeo = new THREE.SphereGeometry(0.068, 10, 8);
  const gateCabinetGeo = new THREE.BoxGeometry(0.46, 0.92, 0.38);
  const gatePlinthGeo = new THREE.BoxGeometry(0.68, 0.24, 0.62);
  const gateCounterGeo = new THREE.BoxGeometry(0.86, 0.18, 0.16);
  const gateWeightGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.22, 12);
  gateWeightGeo.rotateX(Math.PI / 2);
  const gateArmGeo = new THREE.BoxGeometry(4.95, 0.14, 0.085);
  const gateTipGeo = new THREE.BoxGeometry(0.24, 0.16, 0.095);
  const gateYokeGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.22, 14);
  gateYokeGeo.rotateX(Math.PI / 2);

  const crossingGateArms: Array<{ pivot: THREE.Group; side: -1 | 1; zSide: -1 | 1 }> = [];
  for (const zSide of [-1, 1] as const) {
    const gateZ = zSide * 2.48;
    for (const side of [-1, 1] as const) {
      const gx = side * 5.55;
      const plinth = new THREE.Mesh(gatePlinthGeo, assets.concreteMat);
      plinth.position.set(gx, 0.12, gateZ);
      const hazardCollar = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.09, 0.48), hazardMat);
      hazardCollar.position.set(gx, 0.27, gateZ);
      const cabinet = new THREE.Mesh(gateCabinetGeo, assets.steelMat);
      cabinet.position.set(gx, 0.76, gateZ);
      cabinet.castShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.08, 0.42), bogieMat);
      cap.position.set(gx, 1.24, gateZ);
      const hub = new THREE.Mesh(gateYokeGeo, bogieMat);
      hub.position.set(gx, 1.22, gateZ + zSide * 0.20);
      group.add(plinth, hazardCollar, cabinet, cap, hub);

      // Hinged motorized boom-arm pivot (rotates around Z to lift UP automatically!)
      const pivot = new THREE.Group();
      pivot.position.set(gx, 1.22, gateZ + zSide * 0.24);
      const inward = -side; // Left (-1) reaches +X, Right (+1) reaches -X

      const arm = new THREE.Mesh(gateArmGeo, gateArmMat);
      arm.position.set(inward * 2.475, 0, 0);
      arm.castShadow = true;
      const tipCap = new THREE.Mesh(gateTipGeo, bogieMat);
      tipCap.position.set(inward * 4.92, 0, 0);
      const counterArm = new THREE.Mesh(gateCounterGeo, bogieMat);
      counterArm.position.set(-inward * 0.43, 0, 0);
      const counterWeight = new THREE.Mesh(gateWeightGeo, hazardMat);
      counterWeight.position.set(-inward * 0.78, 0, 0);
      pivot.add(arm, tipCap, counterArm, counterWeight);

      // 3 crisp glowing red LED marker lamps along the reflective barrier arm
      for (const frac of [1.45, 3.05, 4.55]) {
        const marker = new THREE.Mesh(gateLampGeo, gateLampMat);
        marker.position.set(inward * frac, 0.10, 0);
        pivot.add(marker);
      }
      group.add(pivot);
      crossingGateArms.push({ pivot, side, zSide });
    }
  }

  const crossWheels: THREE.Object3D[] = [];
  leftCar.traverse((obj) => {
    if (obj.userData.isCrossWheel) crossWheels.push(obj);
  });
  rightCar.traverse((obj) => {
    if (obj.userData.isCrossWheel) crossWheels.push(obj);
  });
  group.userData.leftCar = leftCar;
  group.userData.rightCar = rightCar;
  group.userData.gapGroup = gapGroup;
  group.userData.jumpStripMat = jumpStripMat;
  group.userData.crossingBeacons = crossingBeacons;
  group.userData.beaconMatL = beaconMatL;
  group.userData.beaconMatR = beaconMatR;
  group.userData.crossWheels = crossWheels;
  group.userData.crossingGateArms = crossingGateArms;
  group.userData.gateLampMat = gateLampMat;

  return group;
}

/**
 * Composite 9-part Pro Parkour-Ready Highway Low Barrier (Hand-Vaultable & Jumpable, Y: 0..1.05m)
 * Features weighted steel stanchion feet, ribbed top vault-grip handrail, and dual neon hand-target zones.
 */
export function buildLowBarrierGroup(assets: SharedAssets): THREE.Group {
  const group = new THREE.Group();

  // 1. Sloped Cast-Concrete New Jersey Ballast Feet + Bolted Steel Anchor Shoes
  const njShape = new THREE.Shape();
  njShape.moveTo(-0.52, 0.0);
  njShape.lineTo(0.52, 0.0);
  njShape.lineTo(0.34, 0.16);
  njShape.lineTo(-0.34, 0.16);
  njShape.closePath();
  const footGeo = new THREE.ExtrudeGeometry(njShape, { depth: 0.42, bevelEnabled: false });
  footGeo.translate(0, 0, -0.21);
  footGeo.rotateY(Math.PI / 2);

  const footL = new THREE.Mesh(footGeo, assets.concreteMat);
  footL.position.set(-0.98, 0.0, 0);
  footL.receiveShadow = true;
  const footR = new THREE.Mesh(footGeo, assets.concreteMat);
  footR.position.set(0.98, 0.0, 0);
  footR.receiveShadow = true;

  const shoeGeo = new THREE.BoxGeometry(0.28, 0.07, 0.36);
  const boltGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.04, 6);
  for (const sx of [-0.98, 0.98]) {
    const shoe = new THREE.Mesh(shoeGeo, assets.bogieMat);
    shoe.position.set(sx, 0.19, 0);
    group.add(shoe);
    for (const bx of [-0.09, 0.09]) {
      for (const bz of [-0.12, 0.12]) {
        const bolt = new THREE.Mesh(boltGeo, assets.alloyRimMat);
        bolt.position.set(sx + bx, 0.23, bz);
        group.add(bolt);
      }
    }
  }
  group.add(footL, footR);

  // 2. Galvanized Steel Vertical Stanchion I-Posts + Diagonal Stability Gussets
  const postGeo = new THREE.BoxGeometry(0.14, 0.84, 0.18);
  const postL = new THREE.Mesh(postGeo, assets.steelMat);
  postL.position.set(-0.98, 0.54, 0);
  const postR = new THREE.Mesh(postGeo, assets.steelMat);
  postR.position.set(0.98, 0.54, 0);

  const strutGeo = new THREE.BoxGeometry(0.08, 0.36, 0.10);
  for (const sx of [-0.98, 0.98]) {
    const strutF = new THREE.Mesh(strutGeo, assets.darkTrimMat);
    strutF.position.set(sx, 0.28, 0.26);
    strutF.rotation.x = -0.62;
    const strutB = new THREE.Mesh(strutGeo, assets.darkTrimMat);
    strutB.position.set(sx, 0.28, -0.26);
    strutB.rotation.x = 0.62;
    group.add(strutF, strutB);
  }
  group.add(postL, postR);

  // 3. Lower Structural Crossbar & High-Visibility Reflective Highway Chevron Plank
  const lowerBar = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.08, 0.10), assets.darkTrimMat);
  lowerBar.position.set(0, 0.32, 0);
  const beam = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.44, 0.20), assets.hazardMat);
  beam.position.set(0, 0.66, 0);
  beam.castShadow = true;
  const beamRibTop = new THREE.Mesh(new THREE.BoxGeometry(2.30, 0.035, 0.22), assets.steelMat);
  beamRibTop.position.set(0, 0.87, 0);
  const beamRibBot = new THREE.Mesh(new THREE.BoxGeometry(2.30, 0.035, 0.22), assets.steelMat);
  beamRibBot.position.set(0, 0.45, 0);
  group.add(lowerBar, beam, beamRibTop, beamRibBot);

  // 4. Powder-Coated Steel Frame Collar + Brushed Steel Cylindrical Parkour Hand-Vault Top Rail (Y ~ 1.00m)
  const railFrame = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.09, 0.24), assets.darkTrimMat);
  railFrame.position.set(0, 0.91, 0);
  const gripRail = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.068, 2.40, 14),
    assets.alloyRimMat,
  );
  gripRail.rotation.z = Math.PI / 2;
  gripRail.position.set(0, 1.0, 0);
  group.add(railFrame, gripRail);

  // 5. Caged Roadwork Amber Hazard Beacons (L/R) + Knurled Matte-Rubber Parkour Hand-Vault Grip
  const padGeo = new THREE.CylinderGeometry(0.078, 0.078, 0.42, 12);
  padGeo.rotateZ(Math.PI / 2);
  const centerGrip = new THREE.Mesh(padGeo, assets.tireRubberMat);
  centerGrip.position.set(0, 1.0, 0);
  const collarGeo = new THREE.CylinderGeometry(0.084, 0.084, 0.06, 12);
  collarGeo.rotateZ(Math.PI / 2);
  const collarL = new THREE.Mesh(collarGeo, assets.steelMat);
  collarL.position.set(-0.22, 1.0, 0);
  const collarR = new THREE.Mesh(collarGeo, assets.steelMat);
  collarR.position.set(0.22, 1.0, 0);

  const beaconBaseGeo = new THREE.BoxGeometry(0.22, 0.12, 0.24);
  const beaconLensGeo = new THREE.CylinderGeometry(0.072, 0.072, 0.12, 10);
  beaconLensGeo.rotateX(Math.PI / 2);
  const beaconCageGeo = new THREE.TorusGeometry(0.088, 0.012, 6, 12);
  for (const sx of [-1.02, 1.02]) {
    const base = new THREE.Mesh(beaconBaseGeo, assets.darkTrimMat);
    base.position.set(sx, 0.97, 0);
    const lens = new THREE.Mesh(beaconLensGeo, assets.neonAmberMat);
    lens.position.set(sx, 1.07, 0.01);
    const cage = new THREE.Mesh(beaconCageGeo, assets.steelMat);
    cage.position.set(sx, 1.07, 0.01);
    group.add(base, lens, cage);
  }
  group.add(centerGrip, collarL, collarR);

  // Weighted rubber-base reflective highway traffic cones flanking both ends of the roadwork barrier
  const coneLeft = buildTrafficCone(assets);
  coneLeft.position.set(-1.26, 0, 0.34);
  const coneRight = buildTrafficCone(assets);
  coneRight.position.set(1.26, 0, 0.34);
  group.add(coneLeft, coneRight);

  const shadow = new THREE.Mesh(assets.shadowGeo, assets.shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(3.2, 1.55, 1);
  shadow.position.set(0, 0.015, 0);
  group.add(shadow);

  batchStaticSegmentGroup(group);
  return group;
}

/**
 * Real-World HD Metropolitan Highway Overhead Truss Gantry (Slideable underneath, clearance Y: 0..1.22m)
 */
export function buildHighBarrierGroup(assets: SharedAssets, variant = 0): THREE.Group {
  const group = new THREE.Group();

  // 1. Concrete Anchor Plinths + Bolted Galvanized Steel Gantry Columns + Corner Gussets
  const padGeo = new THREE.BoxGeometry(0.50, 0.18, 0.64);
  const padL = new THREE.Mesh(padGeo, assets.concreteMat);
  padL.position.set(-1.18, 0.09, 0);
  const padR = new THREE.Mesh(padGeo, assets.concreteMat);
  padR.position.set(1.18, 0.09, 0);
  group.add(padL, padR);

  const legGeo = new THREE.BoxGeometry(0.22, 3.22, 0.28);
  const legL = new THREE.Mesh(legGeo, assets.steelMat);
  legL.position.set(-1.18, 1.62, 0);
  legL.castShadow = true;
  const legR = new THREE.Mesh(legGeo, assets.steelMat);
  legR.position.set(1.18, 1.62, 0);
  legR.castShadow = true;

  const boltPlateGeo = new THREE.BoxGeometry(0.34, 0.10, 0.40);
  const nutGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.05, 6);
  const gussetGeo = new THREE.BoxGeometry(0.10, 0.38, 0.14);
  for (const lx of [-1.18, 1.18]) {
    const plate = new THREE.Mesh(boltPlateGeo, assets.bogieMat);
    plate.position.set(lx, 0.22, 0);
    group.add(plate);
    for (const bx of [-0.12, 0.12]) {
      for (const bz of [-0.14, 0.14]) {
        const nut = new THREE.Mesh(nutGeo, assets.alloyRimMat);
        nut.position.set(lx + bx, 0.275, bz);
        group.add(nut);
      }
    }
    const knee = new THREE.Mesh(gussetGeo, assets.steelMat);
    knee.position.set(lx > 0 ? 0.96 : -0.96, 2.74, 0);
    knee.rotation.z = lx > 0 ? 0.78 : -0.78;
    group.add(knee);
  }
  group.add(legL, legR);

  // 2. HD 3D Beveled Anodized Overhead Sign Cabinet + Recessed LED Display + Steel Corner Gussets + Glass Sheen
  const panel = new THREE.Mesh(new THREE.BoxGeometry(2.68, 1.54, 0.34), assets.darkTrimMat);
  panel.position.set(0, 2.04, 0);
  panel.castShadow = true;
  const outerBezelTop = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.08, 0.40), assets.alloyRimMat);
  outerBezelTop.position.set(0, 2.80, 0.02);
  const outerBezelBot = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.08, 0.40), assets.alloyRimMat);
  outerBezelBot.position.set(0, 1.28, 0.02);
  for (const bx of [-1.34, 1.34]) {
    const sideCap = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.60, 0.40), assets.alloyRimMat);
    sideCap.position.set(bx, 2.04, 0.02);
    group.add(sideCap);
  }
  const ledEdgeTop = new THREE.Mesh(new THREE.BoxGeometry(2.50, 0.028, 0.036), assets.alloyRimMat);
  ledEdgeTop.position.set(0, 2.71, 0.19);
  const ledEdgeBot = new THREE.Mesh(new THREE.BoxGeometry(2.50, 0.028, 0.036), assets.alloyRimMat);
  ledEdgeBot.position.set(0, 1.37, 0.19);
  group.add(panel, outerBezelTop, outerBezelBot, ledEdgeTop, ledEdgeBot);

  if (assets.neonSignMats.length > 0) {
    const signMat = assets.neonSignMats[Math.abs(variant) % assets.neonSignMats.length];
    const bannerFace = new THREE.Mesh(new THREE.PlaneGeometry(2.44, 1.28), signMat);
    bannerFace.position.set(0, 2.04, 0.175);
    const glassSheenMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.09,
      roughness: 0.08,
      metalness: 0.35,
      depthWrite: false,
    });
    const glassOverlay = new THREE.Mesh(new THREE.PlaneGeometry(2.44, 1.28), glassSheenMat);
    glassOverlay.position.set(0, 2.04, 0.188);
    group.add(bannerFace, glassOverlay);
  }

  // 3. Open Diagonal Steel Lattice Truss Frame + Dual Sign Floodlight Hoods
  const trussBotChord = new THREE.Mesh(new THREE.BoxGeometry(2.78, 0.10, 0.34), assets.steelMat);
  trussBotChord.position.set(0, 2.90, 0);
  const trussTopChord = new THREE.Mesh(new THREE.BoxGeometry(2.82, 0.10, 0.38), assets.bogieMat);
  trussTopChord.position.set(0, 3.24, 0);
  group.add(trussBotChord, trussTopChord);

  const diagGeo = new THREE.BoxGeometry(0.065, 0.44, 0.26);
  for (let i = -3; i <= 3; i++) {
    const diag = new THREE.Mesh(diagGeo, assets.steelMat);
    diag.position.set(i * 0.34, 3.07, 0);
    diag.rotation.z = i % 2 === 0 ? 0.56 : -0.56;
    group.add(diag);
  }

  const hoodArmGeo = new THREE.BoxGeometry(0.08, 0.08, 0.42);
  const hoodLampGeo = new THREE.BoxGeometry(0.32, 0.10, 0.18);
  for (const lx of [-0.68, 0.68]) {
    const arm = new THREE.Mesh(hoodArmGeo, assets.darkTrimMat);
    arm.position.set(lx, 2.84, 0.30);
    const hood = new THREE.Mesh(hoodLampGeo, assets.bogieMat);
    hood.position.set(lx, 2.82, 0.50);
    hood.rotation.x = 0.22;
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.12), assets.headlightMat);
    lamp.position.set(lx, 2.76, 0.50);
    lamp.rotation.x = 0.22;
    group.add(arm, hood, lamp);
  }

  // 4. High-Contrast Low-Clearance Highway Warning Strip (Yellow/Black Chevron + Crisp LED Edge)
  const clearanceBar = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.16, 0.30), assets.hazardMat);
  clearanceBar.position.set(0, 1.29, 0);
  const laserBar = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.055, 0.32), assets.neonAmberMat);
  laserBar.position.set(0, 1.20, 0);
  group.add(clearanceBar, laserBar);

  // Soft grounded contact shadows beneath gantry legs & overhead banner span
  const shadowSpan = new THREE.Mesh(assets.shadowGeo, assets.shadowMat);
  shadowSpan.rotation.x = -Math.PI / 2;
  shadowSpan.scale.set(3.25, 1.30, 1);
  shadowSpan.position.set(0, 0.016, 0);
  group.add(shadowSpan);

  batchStaticSegmentGroup(group);
  return group;
}

/**
 * Composite 4-part Embossed 3D Gold Tech-Credit Coin (uses shared GPU geometries)
 */
export function buildCoinGroup(assets: SharedAssets): THREE.Group {
  const group = new THREE.Group();

  const rim = new THREE.Mesh(assets.coinRimGeo, assets.coinRimMat);
  rim.castShadow = true;
  group.add(rim);

  const disc = new THREE.Mesh(assets.coinDiscGeo, assets.coinCoreMat);
  disc.rotation.x = Math.PI / 2;
  group.add(disc);

  const emblem = new THREE.Mesh(assets.coinEmblemGeo, assets.coinRimMat);
  emblem.scale.set(0.75, 1.18, 0.48);
  group.add(emblem);

  // Soft grounded road contact shadow (kept pinned to asphalt y=0.024 in RunnerEngine)
  const groundShadow = new THREE.Mesh(assets.shadowGeo, assets.shadowMat);
  groundShadow.rotation.x = -Math.PI / 2;
  groundShadow.scale.set(1.05, 1.05, 1);
  groundShadow.position.set(0, -0.95, 0);
  group.add(groundShadow);
  group.userData.groundShadow = groundShadow;

  return group;
}

/**
 * Detailed Real 3D Hardware & Runic Containment Power-Up Skills
 */
export function buildPowerUpGroup(type: PowerUpType, assets: SharedAssets): THREE.Group {
  const group = new THREE.Group();

  const accentMat =
    type === 'magnet'
      ? assets.magnetBodyMat
      : type === 'multiplier'
        ? assets.multiplierCoreMat
        : type === 'nitro'
          ? assets.nitroCoreMat
          : assets.hoverSkillMat;

  // Outer machined metallic containment bezel + subtle precision indicator collar
  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(type === 'nitro' ? 0.68 : 0.62, 0.044, 10, 28),
    accentMat,
  );
  const innerCollarRing = new THREE.Mesh(
    new THREE.TorusGeometry(type === 'nitro' ? 0.56 : 0.5, 0.018, 8, 24),
    assets.steelMat,
  );
  innerCollarRing.rotation.x = Math.PI * 0.16;
  group.add(outerRing, innerCollarRing);

  if (type === 'magnet') {
    // Realistic 3D Electromagnetic Horseshoe Magnet with copper induction coils & brushed steel pole tips
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.075, 10, 18, Math.PI), accentMat);
    arc.rotation.z = Math.PI;
    arc.position.y = -0.02;

    const legGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.22, 10);
    const legL = new THREE.Mesh(legGeo, accentMat);
    legL.position.set(-0.24, 0.09, 0);
    const legR = new THREE.Mesh(legGeo, accentMat);
    legR.position.set(0.24, 0.09, 0);

    const coilGeo = new THREE.CylinderGeometry(0.092, 0.092, 0.11, 12);
    const coilL = new THREE.Mesh(coilGeo, assets.copperCoilMat);
    coilL.position.set(-0.24, 0.05, 0);
    const coilR = new THREE.Mesh(coilGeo, assets.copperCoilMat);
    coilR.position.set(0.24, 0.05, 0);

    const tipGeo = new THREE.BoxGeometry(0.16, 0.13, 0.16);
    const tipL = new THREE.Mesh(tipGeo, assets.alloyRimMat);
    tipL.position.set(-0.24, 0.25, 0);
    const tipR = new THREE.Mesh(tipGeo, assets.alloyRimMat);
    tipR.position.set(0.24, 0.25, 0);

    const bridgeBar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.045, 0.09), assets.steelMat);
    bridgeBar.position.set(0, 0.22, 0);
    group.add(arc, legL, legR, coilL, coilR, tipL, tipR, bridgeBar);
  } else if (type === 'multiplier') {
    // Precision Brass & Sapphire Chronometer Gyroscope Core inside dual machined gimbal rings
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), assets.multiplierCoreMat);
    core.scale.set(0.88, 1.22, 0.88);
    const gimbalA = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.036, 10, 24), assets.coinRimMat);
    gimbalA.rotation.x = Math.PI / 3;
    const gimbalB = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.026, 10, 24), assets.steelMat);
    gimbalB.rotation.y = Math.PI / 3;
    const bearingGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.08, 10);
    bearingGeo.rotateZ(Math.PI / 2);
    for (const sx of [-0.38, 0.38]) {
      const node = new THREE.Mesh(bearingGeo, assets.alloyRimMat);
      node.position.set(sx, 0, 0);
      group.add(node);
    }
    group.add(core, gimbalA, gimbalB);
  } else if (type === 'nitro') {
    // High-Detail 3D Twin-Tank Pressurized NOS Hypersonic Booster Canister with molten plasma core & jet nozzles
    const nitroRig = new THREE.Group();
    nitroRig.rotation.z = -0.22;

    const tankGeo = new THREE.CylinderGeometry(0.135, 0.135, 0.56, 14);
    const capGeo = new THREE.SphereGeometry(0.135, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5);
    const nozzleGeo = new THREE.CylinderGeometry(0.075, 0.115, 0.14, 12);
    const clampGeo = new THREE.BoxGeometry(0.38, 0.065, 0.17);
    const valveGeo = new THREE.CylinderGeometry(0.042, 0.052, 0.09, 10);

    for (const sx of [-0.155, 0.155]) {
      const tank = new THREE.Mesh(tankGeo, assets.nitroShellMat);
      tank.position.set(sx, 0.02, 0);
      const topDome = new THREE.Mesh(capGeo, assets.alloyRimMat);
      topDome.position.set(sx, 0.30, 0);
      const valve = new THREE.Mesh(valveGeo, assets.steelMat);
      valve.position.set(sx, 0.43, 0);
      const nozzle = new THREE.Mesh(nozzleGeo, assets.darkTrimMat);
      nozzle.position.set(sx, -0.31, 0);
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.088, 0.24, 10),
        assets.nitroCoreMat,
      );
      flame.rotation.x = Math.PI;
      flame.position.set(sx, -0.48, 0);
      nitroRig.add(tank, topDome, valve, nozzle, flame);
    }

    const clampTop = new THREE.Mesh(clampGeo, assets.steelMat);
    clampTop.position.set(0, 0.17, 0);
    const clampBot = new THREE.Mesh(clampGeo, assets.steelMat);
    clampBot.position.set(0, -0.14, 0);

    // Central luminous plasma accelerator crystal between the twin NOS tanks
    const plasmaCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), assets.nitroCoreMat);
    plasmaCore.scale.set(0.85, 1.55, 0.85);
    plasmaCore.position.set(0, 0.02, 0);

    // Secondary tilted supersonic shock-ring (anodized steel alloy, non-cartoonish)
    const shockRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.020, 8, 22), assets.alloyRimMat);
    shockRing.rotation.set(Math.PI * 0.42, 0.35, 0);

    nitroRig.add(clampTop, clampBot, plasmaCore, shockRing);
    group.add(nitroRig);
  } else {
    // Detailed 3D Mini Anti-Grav Hoverboard Skill Artifact with twin rear thrusters
    const boardGroup = new THREE.Group();
    boardGroup.rotation.set(0.28, -0.35, 0.24);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.72), assets.darkTrimMat);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.04, 0.66), accentMat);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.075, 0.44), assets.alloyRimMat);
    const thrusterGeo = new THREE.CylinderGeometry(0.048, 0.062, 0.16, 10);
    thrusterGeo.rotateX(Math.PI / 2);
    const tL = new THREE.Mesh(thrusterGeo, assets.steelMat);
    tL.position.set(-0.1, -0.02, 0.34);
    const tR = new THREE.Mesh(thrusterGeo, assets.steelMat);
    tR.position.set(0.1, -0.02, 0.34);
    boardGroup.add(deck, trim, pad, tL, tR);
    group.add(boardGroup);
  }

  return group;
}

/**
 * Classic-Realistic Multi-Part 3D Street-Cruiser Hoverboard
 * Sculpted laminated maple-wood & carbon deck silhouette, black anti-slip grip tape top surface,
 * dual ergonomic footpads where the player stands, brushed-chrome edge rails, underside twin
 * anti-grav repulsor discs, front warm LED nose bar, and twin rear turbine plasma thrusters.
 */
interface HDHoverboardTexturePack {
  carbonMap: THREE.CanvasTexture;
  carbonBump: THREE.CanvasTexture;
  gripMap: THREE.CanvasTexture;
}
let cachedHoverboardTextures: HDHoverboardTexturePack | null = null;
function getHDHoverboardTexturePack(): HDHoverboardTexturePack {
  if (cachedHoverboardTextures) return cachedHoverboardTextures;
  const makeCanvas = (w: number, h: number) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };
  // 1. Neutral twill carbon-fiber + racing aero livery map (tints cleanly with every Shop board skin)
  const carbonCanvas = makeCanvas(256, 512);
  const cCtx = carbonCanvas.getContext('2d');
  if (cCtx) {
    cCtx.fillStyle = '#c8d0dc';
    cCtx.fillRect(0, 0, 256, 512);
    // Twill weave diagonal checker
    for (let y = 0; y < 512; y += 8) {
      for (let x = 0; x < 256; x += 8) {
        const phase = ((x + y) / 8) % 2;
        cCtx.fillStyle = phase === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(20,28,42,0.28)';
        cCtx.fillRect(x, y, 6, 4);
        cCtx.fillStyle = phase === 0 ? 'rgba(30,40,56,0.20)' : 'rgba(255,255,255,0.10)';
        cCtx.fillRect(x, y + 4, 6, 4);
      }
    }
    // High-speed racing flank stripes & brushed edge highlight
    cCtx.fillStyle = 'rgba(255,255,255,0.34)';
    cCtx.fillRect(16, 0, 10, 512);
    cCtx.fillRect(230, 0, 10, 512);
    cCtx.fillStyle = 'rgba(15,23,42,0.35)';
    cCtx.fillRect(34, 0, 6, 512);
    cCtx.fillRect(216, 0, 6, 512);
    // Subtle aero forward chevrons
    cCtx.strokeStyle = 'rgba(255,255,255,0.38)';
    cCtx.lineWidth = 7;
    for (const cy of [120, 152, 360, 392]) {
      cCtx.beginPath();
      cCtx.moveTo(64, cy + 28);
      cCtx.lineTo(128, cy);
      cCtx.lineTo(192, cy + 28);
      cCtx.stroke();
    }
  }
  const carbonMap = new THREE.CanvasTexture(carbonCanvas);
  carbonMap.wrapS = THREE.RepeatWrapping;
  carbonMap.wrapT = THREE.RepeatWrapping;
  carbonMap.colorSpace = THREE.SRGBColorSpace;
  carbonMap.anisotropy = 4;

  // 2. Micro twill bump map for realistic anisotropic carbon sheen
  const bumpCanvas = makeCanvas(128, 128);
  const bCtx = bumpCanvas.getContext('2d');
  if (bCtx) {
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 8) {
      for (let x = 0; x < 128; x += 8) {
        const odd = ((x + y) / 8) % 2 === 0;
        bCtx.fillStyle = odd ? '#b8b8b8' : '#4a4a4a';
        bCtx.fillRect(x, y, 7, 4);
        bCtx.fillStyle = odd ? '#555555' : '#a8a8a8';
        bCtx.fillRect(x, y + 4, 7, 4);
      }
    }
  }
  const carbonBump = new THREE.CanvasTexture(bumpCanvas);
  carbonBump.wrapS = THREE.RepeatWrapping;
  carbonBump.wrapT = THREE.RepeatWrapping;
  carbonBump.repeat.set(3, 6);

  // 3. Pro hex-traction grip-tape surface texture
  const gripCanvas = makeCanvas(256, 512);
  const gCtx = gripCanvas.getContext('2d');
  if (gCtx) {
    gCtx.fillStyle = '#d4dce6';
    gCtx.fillRect(0, 0, 256, 512);
    // Fine stippled grit grain
    for (let i = 0; i < 2400; i++) {
      const gx = (i * 73) % 256;
      const gy = (i * 197) % 512;
      gCtx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.16)';
      gCtx.fillRect(gx, gy, 2, 2);
    }
    // Diagonal racing grip channels
    gCtx.strokeStyle = 'rgba(0,0,0,0.34)';
    gCtx.lineWidth = 4;
    for (let y = 24; y < 500; y += 28) {
      gCtx.beginPath();
      gCtx.moveTo(18, y + 14);
      gCtx.lineTo(128, y);
      gCtx.lineTo(238, y + 14);
      gCtx.stroke();
    }
    // Subtle RGM-PRO deck stencil
    gCtx.fillStyle = 'rgba(255,255,255,0.55)';
    gCtx.font = 'bold 24px sans-serif';
    gCtx.textAlign = 'center';
    gCtx.fillText('RGM PRO', 128, 266);
  }
  const gripMap = new THREE.CanvasTexture(gripCanvas);
  gripMap.colorSpace = THREE.SRGBColorSpace;
  gripMap.anisotropy = 4;

  cachedHoverboardTextures = { carbonMap, carbonBump, gripMap };
  return cachedHoverboardTextures;
}

export function buildPlayerHoverboardGroup(trail: HoverboardTrailConfig): {
  group: THREE.Group;
  glowMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const hbTex = getHDHoverboardTexturePack();

  // HD Woven Carbon-Fiber Composite Chassis (tintable cleanly by Shop board skins)
  const woodCoreMat = new THREE.MeshStandardMaterial({
    color: 0x3b485c,
    map: hbTex.carbonMap,
    bumpMap: hbTex.carbonBump,
    bumpScale: 0.018,
    roughness: 0.26,
    metalness: 0.62,
    envMapIntensity: 1.45,
  });
  // High-traction hex-stippled pro grip-tape top deck
  const gripTapeMat = new THREE.MeshStandardMaterial({
    color: 0x1a2232,
    map: hbTex.gripMap,
    bumpMap: hbTex.carbonBump,
    bumpScale: 0.025,
    roughness: 0.86,
    metalness: 0.14,
  });
  // Machined brushed titanium rails, nozzles & stabilizer hardware
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.18,
    metalness: 0.94,
    envMapIntensity: 1.65,
  });
  const footpadMat = new THREE.MeshStandardMaterial({
    color: 0x263449,
    roughness: 0.68,
    metalness: 0.32,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: trail.primaryHex,
    emissive: trail.primaryHex,
    emissiveIntensity: 2.0,
    roughness: 0.16,
  });
  const noseLedMat = new THREE.MeshBasicMaterial({
    color: 0xf8fbff,
    toneMapped: false,
  });
  const plasmaMat = new THREE.MeshBasicMaterial({
    color: trail.primaryHex,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const plasmaCoreMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });

  // 1. Sculpted Aero Carbon-Fiber Hoverboard Silhouette (tapered hyper-nose + sculpted kicktail)
  const deckShape = new THREE.Shape();
  deckShape.moveTo(0, 1.09); // sculpted aerodynamic front nose
  deckShape.bezierCurveTo(0.28, 1.02, 0.41, 0.68, 0.41, 0.22);
  deckShape.lineTo(0.39, -0.50);
  deckShape.bezierCurveTo(0.37, -0.82, 0.24, -1.00, 0, -1.00); // sculpted tail
  deckShape.bezierCurveTo(-0.24, -1.00, -0.37, -0.82, -0.39, -0.50);
  deckShape.lineTo(-0.41, 0.22);
  deckShape.bezierCurveTo(-0.41, 0.68, -0.28, 1.02, 0, 1.09);
  deckShape.closePath();

  const woodDeckGeo = new THREE.ExtrudeGeometry(deckShape, {
    depth: 0.068,
    bevelEnabled: true,
    bevelSize: 0.022,
    bevelThickness: 0.016,
    bevelSegments: 3,
  });
  woodDeckGeo.rotateX(-Math.PI / 2);
  const woodDeck = new THREE.Mesh(woodDeckGeo, woodCoreMat);
  woodDeck.position.set(0, -0.034, 0);
  group.add(woodDeck);

  // 2. Inset Pro Hex-Grip Top Deck + Illuminated Energy Spine + 5-Segment Boost LED Bar
  const gripGeo = new THREE.ExtrudeGeometry(deckShape, {
    depth: 0.014,
    bevelEnabled: false,
  });
  gripGeo.rotateX(-Math.PI / 2);
  gripGeo.scale(0.89, 1.0, 0.92);
  const gripSurface = new THREE.Mesh(gripGeo, gripTapeMat);
  gripSurface.position.set(0, 0.044, 0.0);
  group.add(gripSurface);

  // Machined center energy spine with twin titanium pinstripes
  const spineGlow = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.018, 1.56), glowMat);
  spineGlow.position.set(0, 0.056, -0.02);
  group.add(spineGlow);
  for (const sx of [-0.068, 0.068]) {
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.016, 1.52), chromeMat);
    pin.position.set(sx, 0.055, -0.02);
    group.add(pin);
  }
  // 5-segment boost charge indicator array between the rider stance pads
  for (let i = 0; i < 5; i++) {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.012, 0.026), noseLedMat);
    seg.position.set(0, 0.062, -0.10 + i * 0.048);
    group.add(seg);
  }

  // 3. Sculpted Ergonomic Stance Footpads (anodized trim frames + raised rubber chevron cleats)
  const buildFootpad = (zPos: number, yaw: number) => {
    const padGroup = new THREE.Group();
    padGroup.position.set(0, 0.062, zPos);
    padGroup.rotation.y = yaw;

    const padBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.022, 0.28), footpadMat);
    const padTrim = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.014, 0.32), chromeMat);
    padTrim.position.y = -0.005;
    for (let r = -2; r <= 2; r++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.011, 0.022), gripTapeMat);
      rib.position.set(0, 0.014, r * 0.05);
      padGroup.add(rib);
    }
    const edgeLed = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.009, 0.016), glowMat);
    edgeLed.position.set(0, 0.013, 0.13);
    padGroup.add(padBase, padTrim, edgeLed);
    group.add(padGroup);
  };
  buildFootpad(-0.36, -0.14); // Front lead foot stance pad
  buildFootpad(0.34, 0.14); // Rear kick foot stance pad

  // 4. Anodized Titanium Side Rail Armor + Luminous Plasma Channels + Split Rear Aero Winglets + Nose Bi-LED Bar
  for (const side of [-1, 1] as const) {
    const chromeRail = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.056, 1.28), chromeMat);
    chromeRail.position.set(side * 0.412, 0.004, 0.04);
    const neonRail = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.028, 1.20), glowMat);
    neonRail.position.set(side * 0.432, 0.01, 0.04);
    // Sleek angled carbon-titanium rear stabilizer winglet
    const winglet = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.022, 0.36), woodCoreMat);
    winglet.position.set(side * 0.42, 0.042, 0.72);
    winglet.rotation.z = side * 0.42;
    winglet.rotation.y = side * -0.18;
    const wingTipLed = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.022, 0.32), glowMat);
    wingTipLed.position.set(side * 0.48, 0.068, 0.72);
    wingTipLed.rotation.y = side * -0.18;
    group.add(chromeRail, neonRail, winglet, wingTipLed);
  }
  const noseBar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.028, 0.048), noseLedMat);
  noseBar.position.set(0, 0.015, -1.05);
  const noseCowling = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.046, 0.055), chromeMat);
  noseCowling.position.set(0, 0.012, -1.015);
  group.add(noseBar, noseCowling);

  // 5. Underside Twin Machined Anti-Grav Turbine Shrouds & Glowing Stator Rings
  const repulsorHousingGeo = new THREE.CylinderGeometry(0.23, 0.27, 0.06, 20);
  const repulsorRingGeo = new THREE.TorusGeometry(0.21, 0.024, 8, 24);
  repulsorRingGeo.rotateX(Math.PI / 2);
  const repulsorCoreGeo = new THREE.CircleGeometry(0.17, 18);
  repulsorCoreGeo.rotateX(Math.PI / 2);
  for (const rz of [-0.42, 0.38]) {
    const housing = new THREE.Mesh(repulsorHousingGeo, chromeMat);
    housing.position.set(0, -0.058, rz);
    const ring = new THREE.Mesh(repulsorRingGeo, glowMat);
    ring.position.set(0, -0.09, rz);
    const coreDisc = new THREE.Mesh(repulsorCoreGeo, plasmaCoreMat);
    coreDisc.position.set(0, -0.088, rz);
    group.add(housing, ring, coreDisc);
  }

  // 6. Twin Rear Brushed-Titanium Jet Turbine Thrusters + Dual-Core Plasma Exhaust Cones
  const podGeo = new THREE.CylinderGeometry(0.082, 0.102, 0.36, 18);
  podGeo.rotateX(Math.PI / 2);
  const flameGeo = new THREE.ConeGeometry(0.086, 0.62, 14);
  flameGeo.rotateX(Math.PI / 2);
  const innerFlameGeo = new THREE.ConeGeometry(0.044, 0.38, 10);
  innerFlameGeo.rotateX(Math.PI / 2);
  const thrusterFlames: THREE.Mesh[] = [];
  for (const sx of [-0.20, 0.20]) {
    const pod = new THREE.Mesh(podGeo, chromeMat);
    pod.position.set(sx, -0.028, 0.85);
    const intakeRing = new THREE.Mesh(new THREE.TorusGeometry(0.090, 0.018, 8, 20), glowMat);
    intakeRing.position.set(sx, -0.028, 1.02);
    const flame = new THREE.Mesh(flameGeo, plasmaMat);
    flame.position.set(sx, -0.028, 1.31);
    const innerFlame = new THREE.Mesh(innerFlameGeo, plasmaCoreMat);
    innerFlame.position.set(sx, -0.028, 1.19);
    group.add(pod, intakeRing, flame, innerFlame);
    thrusterFlames.push(flame);
  }

  // 7. Active Hoverboard Magnetic Cushion Halo & Perimeter Energy Aura (visible & pulsing while riding!)
  const activeAuraGeo = new THREE.TorusGeometry(0.68, 0.022, 10, 32);
  activeAuraGeo.rotateX(Math.PI / 2);
  const activeAuraMat = new THREE.MeshBasicMaterial({
    color: trail.primaryHex,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const activeAuraRing = new THREE.Mesh(activeAuraGeo, activeAuraMat);
  activeAuraRing.position.set(0, -0.055, 0.02);
  activeAuraRing.scale.set(0.82, 1, 1.56);
  group.add(activeAuraRing);

  const groundCushionGeo = new THREE.RingGeometry(0.28, 0.62, 28);
  groundCushionGeo.rotateX(-Math.PI / 2);
  const groundCushionMat = new THREE.MeshBasicMaterial({
    color: trail.secondaryHex,
    transparent: true,
    opacity: 0.52,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const groundCushion = new THREE.Mesh(groundCushionGeo, groundCushionMat);
  groundCushion.position.set(0, -0.29, 0.02);
  groundCushion.scale.set(0.86, 1, 1.52);
  group.add(groundCushion);

  const noseCoreGeo = new THREE.SphereGeometry(0.055, 10, 8);
  const noseFlareMat = new THREE.MeshBasicMaterial({
    color: trail.primaryHex,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const noseFlareL = new THREE.Mesh(noseCoreGeo, noseFlareMat);
  noseFlareL.position.set(-0.24, -0.03, -0.96);
  const noseFlareR = new THREE.Mesh(noseCoreGeo, noseFlareMat);
  noseFlareR.position.set(0.24, -0.03, -0.96);
  group.add(noseFlareL, noseFlareR);

  // 8. Articulated Standing Rider Boots & Legs Locked Flush onto the Footpads
  // (Front lead boot at z=-0.36, rear stability boot at z=+0.34 — snowboard carving stance)
  const riderSuitMat = new THREE.MeshStandardMaterial({
    color: 0x161f31,
    roughness: 0.62,
    metalness: 0.28,
  });
  const riderArmorMat = new THREE.MeshStandardMaterial({
    color: 0xc8d3e3,
    roughness: 0.28,
    metalness: 0.82,
  });
  const riderAccentMat = new THREE.MeshStandardMaterial({
    color: trail.primaryHex,
    emissive: trail.primaryHex,
    emissiveIntensity: 1.45,
    roughness: 0.22,
    metalness: 0.3,
  });

  const riderStanceGroup = new THREE.Group();
  const riderDarkCarbonMat = new THREE.MeshStandardMaterial({
    color: 0x162033,
    roughness: 0.42,
    metalness: 0.58,
  });

  const makeSegment = (
    from: THREE.Vector3,
    to: THREE.Vector3,
    rTop: number,
    rBot: number,
    withArmor: boolean,
    withLed: boolean,
  ) => {
    const segGroup = new THREE.Group();
    const dir = new THREE.Vector3().subVectors(to, from);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(from, to).multiplyScalar(0.5);
    segGroup.position.copy(mid);
    segGroup.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir.clone().normalize(),
    );

    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(rTop, rBot, len, 14),
      riderSuitMat,
    );
    segGroup.add(core);

    if (withArmor) {
      const armor = new THREE.Mesh(
        new THREE.BoxGeometry(rTop * 1.75, len * 0.72, rTop * 0.9),
        riderArmorMat,
      );
      armor.position.set(0, 0, -rTop * 0.72);
      segGroup.add(armor);
    }
    if (withLed) {
      const led = new THREE.Mesh(
        new THREE.BoxGeometry(0.018, len * 0.58, 0.012),
        riderAccentMat,
      );
      led.position.set(0, 0, -rTop * 1.18);
      segGroup.add(led);
    }
    return segGroup;
  };

  const buildExactBootAndLeg = (
    anklePos: THREE.Vector3,
    kneePos: THREE.Vector3,
    hipPos: THREE.Vector3,
    footYaw: number,
  ) => {
    const legRoot = new THREE.Group();

    // Sculpted armored boot planted solidly onto the deck grip pad (y=0.068)
    const bootGroup = new THREE.Group();
    bootGroup.position.set(anklePos.x, 0.068, anklePos.z);
    bootGroup.rotation.y = footYaw;

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.036, 0.295), riderDarkCarbonMat);
    sole.position.set(0, 0.018, -0.025);
    const bootUpper = new THREE.Mesh(new THREE.BoxGeometry(0.132, 0.088, 0.235), riderArmorMat);
    bootUpper.position.set(0, 0.072, -0.012);
    const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.066, 12, 10), chromeMat);
    toeCap.scale.set(1.0, 0.65, 1.16);
    toeCap.position.set(0, 0.052, -0.12);
    const heelCup = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), riderDarkCarbonMat);
    heelCup.scale.set(1.0, 0.72, 0.88);
    heelCup.position.set(0, 0.062, 0.09);
    const bootLed = new THREE.Mesh(new THREE.BoxGeometry(0.138, 0.016, 0.048), riderAccentMat);
    bootLed.position.set(0, 0.052, -0.065);
    bootGroup.add(sole, bootUpper, toeCap, heelCup, bootLed);

    const ankleJoint = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), riderDarkCarbonMat);
    ankleJoint.position.copy(anklePos);

    const shinSeg = makeSegment(anklePos, kneePos, 0.058, 0.05, true, true);
    const kneeJoint = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), chromeMat);
    kneeJoint.position.copy(kneePos);
    const kneePad = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.088, 0.048), riderArmorMat);
    kneePad.position.set(kneePos.x, kneePos.y, kneePos.z - 0.052);

    const thighSeg = makeSegment(kneePos, hipPos, 0.074, 0.062, true, false);
    const hipBall = new THREE.Mesh(new THREE.SphereGeometry(0.078, 14, 12), riderDarkCarbonMat);
    hipBall.position.copy(hipPos);

    legRoot.add(bootGroup, ankleJoint, shinSeg, kneeJoint, kneePad, thighSeg, hipBall);
    return { legRoot, shinPivot: shinSeg, thighPivot: thighSeg };
  };

  const frontLeg = buildExactBootAndLeg(
    new THREE.Vector3(-0.125, 0.16, -0.34),
    new THREE.Vector3(-0.155, 0.44, -0.22),
    new THREE.Vector3(-0.11, 0.68, -0.04),
    -0.22,
  );
  const rearLeg = buildExactBootAndLeg(
    new THREE.Vector3(0.125, 0.16, 0.30),
    new THREE.Vector3(0.155, 0.44, 0.20),
    new THREE.Vector3(0.11, 0.68, 0.04),
    0.22,
  );

  // Sleek dark carbon-fiber lower waist & tactical hip armor wrapping BOTH hip balls flush
  const pelvisShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.165, 18, 14),
    riderDarkCarbonMat,
  );
  pelvisShell.scale.set(1.18, 0.62, 1.05);
  pelvisShell.position.set(0, 0.695, 0.0);

  const beltRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.178, 0.19, 0.058, 22),
    riderArmorMat,
  );
  beltRing.scale.set(1.12, 1, 0.94);
  beltRing.position.set(0, 0.725, 0.0);

  const beltTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.184, 0.011, 8, 28),
    riderAccentMat,
  );
  beltTrim.rotation.x = Math.PI / 2;
  beltTrim.scale.set(1.12, 0.94, 1);
  beltTrim.position.set(0, 0.725, 0.0);

  const waistCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.168, 16, 12),
    riderDarkCarbonMat,
  );
  waistCap.scale.set(1.06, 0.28, 0.88);
  waistCap.position.set(0, 0.742, 0.0);

  riderStanceGroup.add(
    frontLeg.legRoot,
    rearLeg.legRoot,
    pelvisShell,
    beltRing,
    beltTrim,
    waistCap,
  );
  // Mount rider legs structurally on top of the hoverboard on layer 2 so the FPS camera (layer 0) never sees them
  riderStanceGroup.traverse((obj) => {
    obj.layers.set(2);
  });
  group.add(riderStanceGroup);

  group.userData.thrusterFlames = thrusterFlames;
  group.userData.activeAuraRing = activeAuraRing;
  group.userData.groundCushion = groundCushion;
  group.userData.activeAuraMat = activeAuraMat;
  group.userData.groundCushionMat = groundCushionMat;
  group.userData.noseFlareMat = noseFlareMat;
  group.userData.riderLegRig = {
    group: riderStanceGroup,
    frontShin: frontLeg.shinPivot,
    frontThigh: frontLeg.thighPivot,
    rearShin: rearLeg.shinPivot,
    rearThigh: rearLeg.thighPivot,
  };
  group.userData.boardSkinBindings = {
    deckMat: woodCoreMat,
    gripMat: gripTapeMat,
    railMat: chromeMat,
    footpadMat,
    glowMat,
    plasmaMat,
  };
  return { group, glowMat };
}

function buildStreetLamp(
  assets: SharedAssets,
  textures: ProceduralTextures,
  side: -1 | 1,
  index: number,
  bulbMat: THREE.MeshStandardMaterial,
  coneMat: THREE.MeshBasicMaterial,
  poolMat: THREE.MeshBasicMaterial,
): THREE.Group {
  const lamp = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.135, 6.05, 10), assets.steelMat);
  pole.position.y = 3.05;
  pole.castShadow = true;

  // Bolted square steel base flange + octagonal cast plinth
  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.46), assets.bogieMat);
  basePlate.position.y = 0.03;
  const basePlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.23, 0.34, 8), assets.darkTrimMat);
  basePlinth.position.y = 0.21;
  const boltGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.05, 6);
  for (const bx of [-0.16, 0.16]) {
    for (const bz of [-0.16, 0.16]) {
      const bolt = new THREE.Mesh(boltGeo, assets.alloyRimMat);
      bolt.position.set(bx, 0.075, bz);
      lamp.add(bolt);
    }
  }

  // Angled upswept cobra-head mast arm + tapered neck gusset + sculpted die-cast luminaire head
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.076, 1.78, 8), assets.steelMat);
  arm.position.set(-side * 0.82, 6.18, 0);
  arm.rotation.z = side * (Math.PI / 2 - 0.16);

  const neckCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.115, 0.22, 10), assets.darkTrimMat);
  neckCollar.position.y = 6.04;

  const housing = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.13, 0.34), assets.darkTrimMat);
  housing.position.set(-side * 1.62, 6.32, 0);
  housing.rotation.z = side * 0.06;
  const housingFin = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.05, 0.28), assets.steelMat);
  housingFin.position.set(-side * 1.56, 6.40, 0);
  housingFin.rotation.z = side * 0.06;

  // Night-activated high-output LED streetlamp optics lens
  const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.06, 0.25), bulbMat);
  bulb.position.set(-side * 1.64, 6.24, 0);

  // Volumetric downward light beam cone (additive, visible at evening/night)
  const lightCone = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 2.25, 6.15, 12, 1, true),
    coneMat,
  );
  lightCone.position.set(-side * 1.66, 3.12, 0);

  // Warm radial streetlight pool cast onto the asphalt shoulder (world y ~= 0.028)
  const lightPool = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 5.8), poolMat);
  lightPool.rotation.x = -Math.PI / 2;
  lightPool.position.set(-side * 1.78, -0.132, 0);

  const bannerMat = assets.classicAwningMats[Math.abs(index) % assets.classicAwningMats.length];
  const poleCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.118, 0.118, 0.2, 10),
    assets.darkTrimMat,
  );
  poleCollar.position.y = 4.25;

  // Vertical architectural municipal banner cloth with brushed steel spreader brackets
  const banner = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.18, 0.36), bannerMat);
  banner.position.set(-side * 0.26, 4.7, 0);
  const bracketTop = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.035, 0.045), assets.steelMat);
  bracketTop.position.set(-side * 0.22, 5.31, 0);
  const bracketBot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.035, 0.045), assets.steelMat);
  bracketBot.position.set(-side * 0.22, 4.09, 0);

  // Soft grounded contact shadow beneath streetlamp base plinth
  const poleShadow = new THREE.Mesh(assets.shadowGeo, assets.shadowMat);
  poleShadow.rotation.x = -Math.PI / 2;
  poleShadow.scale.set(1.35, 1.35, 1);
  poleShadow.position.set(0, 0.018, 0);

  if (!poolMat.map) poolMat.map = textures.lightPool;

  lamp.add(
    poleShadow,
    basePlate,
    basePlinth,
    pole,
    neckCollar,
    arm,
    housing,
    housingFin,
    bulb,
    lightCone,
    lightPool,
    poleCollar,
    banner,
    bracketTop,
    bracketBot,
  );
  return lamp;
}

function createTreeTrunkLathe(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.36, 0.0), // flared root collar
    new THREE.Vector2(0.24, 0.42),
    new THREE.Vector2(0.19, 1.15),
    new THREE.Vector2(0.15, 1.9),
    new THREE.Vector2(0.11, 2.65),
  ];
  return new THREE.LatheGeometry(pts, 10);
}

/**
 * Realistic Organic Avenue Tree with Terracotta/Limestone Planter, Cast-Iron Root Grate,
 * Forked Bark Limbs & Secondary Twigs, and Natural Layered Foliage Crown
 */
function buildStreetTree(assets: SharedAssets, seed: number): THREE.Group {
  const tree = new THREE.Group();
  const palette = assets.treeFoliagePalettes[Math.abs(seed) % assets.treeFoliagePalettes.length];

  // 1. Raised warm terracotta & limestone planter + soil bed + cast-iron root guard grate + flowers
  const planterBox = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.32, 2.15), assets.terracottaMat);
  planterBox.position.y = 0.16;
  planterBox.receiveShadow = true;
  const planterTrim = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.075, 2.26), assets.creamTrimMat);
  planterTrim.position.y = 0.31;
  const soilBed = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.31, 1.86), assets.treeSoilMat);
  soilBed.position.y = 0.16;
  const rootGrate = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.03, 0.92), assets.darkTrimMat);
  rootGrate.position.y = 0.33;
  tree.add(planterBox, planterTrim, soilBed, rootGrate);

  // Natural low shrub & flower tufts nestled inside the planter around the trunk
  const flowerGeo = new THREE.IcosahedronGeometry(0.095, 1);
  const flowerOffsets: Array<[number, number]> = [
    [-0.64, -0.64],
    [0.64, -0.62],
    [-0.62, 0.64],
    [0.64, 0.62],
    [0.0, -0.72],
    [0.0, 0.72],
  ];
  for (let f = 0; f < flowerOffsets.length; f++) {
    const [fx, fz] = flowerOffsets[f];
    const bloomMat = assets.flowerBloomMats[(Math.abs(seed) + f) % assets.flowerBloomMats.length];
    const bloom = new THREE.Mesh(flowerGeo, bloomMat);
    bloom.position.set(fx, 0.37, fz);
    bloom.scale.set(1.22, 0.58, 1.18);
    tree.add(bloom);
  }

  // 2. Soft grounded ambient canopy shadow cast beneath the tree across the footpath
  const canopyShadow = new THREE.Mesh(assets.shadowGeo, assets.shadowMat);
  canopyShadow.rotation.x = -Math.PI / 2;
  canopyShadow.scale.set(6.8, 6.8, 1);
  canopyShadow.position.set(0.35, 0.035, 0.25);
  tree.add(canopyShadow);

  // 3. Tall, mature real-world root-flared furrowed bark trunk (rises ~2.2x taller than before)
  const treeScaleH = 1.48 + (Math.abs(seed) % 3) * 0.14;
  const trunk = new THREE.Mesh(createTreeTrunkLathe(), assets.treeBarkMat);
  trunk.scale.set(1.28, treeScaleH, 1.28);
  trunk.position.y = 0.24;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  // 4. 5 spreading forked primary wooden boughs + secondary structural twigs reaching up into the wide crown
  const branchGeo = new THREE.CylinderGeometry(0.068, 0.135, 2.25, 7);
  const twigGeo = new THREE.CylinderGeometry(0.032, 0.062, 1.38, 6);
  const limbBaseY = 3.25 * (treeScaleH / 1.55);
  for (let b = 0; b < 5; b++) {
    const yaw = (b * Math.PI * 2) / 5 + (seed % 7) * 0.38;
    const branchPivot = new THREE.Group();
    branchPivot.position.set(0, limbBaseY, 0);
    branchPivot.rotation.y = yaw;
    branchPivot.rotation.z = 0.56 + (b % 2) * 0.10;
    const limb = new THREE.Mesh(branchGeo, assets.treeBarkMat);
    limb.position.y = 1.05;
    limb.castShadow = true;
    const twigL = new THREE.Mesh(twigGeo, assets.treeBarkMat);
    twigL.position.set(0.36, 1.92, 0.22);
    twigL.rotation.set(0.34, 0.24, -0.46);
    const twigR = new THREE.Mesh(twigGeo, assets.treeBarkMat);
    twigR.position.set(-0.30, 1.80, -0.24);
    twigR.rotation.set(-0.30, -0.22, 0.44);
    branchPivot.add(limb, twigL, twigR);
    tree.add(branchPivot);
  }

  // 5. Lush HD multi-tier botanical leaf crown (firmly grounded & static — zero sliding/swaying!)
  const canopyGeo = new THREE.IcosahedronGeometry(1, 2);
  const posAttr = canopyGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vy = posAttr.getY(i);
    const vz = posAttr.getZ(i);
    const n =
      Math.sin(vx * 6.8 + vy * 5.2 + seed) * Math.cos(vz * 6.1 - vy * 4.4) * 0.11 +
      Math.sin(vx * 13.0 - vz * 11.0) * 0.045;
    const s = 1.0 + n;
    posAttr.setXYZ(i, vx * s, vy * s, vz * s);
  }
  canopyGeo.computeVertexNormals();

  const crownBaseY = 4.95 * (treeScaleH / 1.55);
  const clusters = [
    { x: 0.0, y: 0.45, z: 0.0, sx: 2.35, sy: 1.05, sz: 2.25, hi: false },
    { x: -1.72, y: 0.12, z: 0.92, sx: 1.65, sy: 0.95, sz: 1.58, hi: false },
    { x: 1.78, y: 0.22, z: -0.82, sx: 1.70, sy: 0.98, sz: 1.62, hi: false },
    { x: 0.65, y: 0.08, z: 1.68, sx: 1.55, sy: 0.92, sz: 1.58, hi: false },
    { x: -0.78, y: 0.24, z: -1.58, sx: 1.62, sy: 0.95, sz: 1.52, hi: false },
    { x: -1.42, y: 0.85, z: -1.08, sx: 1.48, sy: 0.86, sz: 1.42, hi: false },
    { x: 1.42, y: 0.80, z: 1.12, sx: 1.52, sy: 0.86, sz: 1.40, hi: false },
    { x: -1.02, y: 1.55, z: 0.68, sx: 1.56, sy: 0.92, sz: 1.48, hi: true },
    { x: 1.10, y: 1.62, z: -0.52, sx: 1.52, sy: 0.90, sz: 1.50, hi: true },
    { x: -0.22, y: 2.32, z: -0.24, sx: 1.46, sy: 0.86, sz: 1.42, hi: true },
    { x: 0.54, y: 2.08, z: 0.58, sx: 1.38, sy: 0.82, sz: 1.38, hi: true },
    { x: 0.24, y: 1.32, z: -1.12, sx: 1.42, sy: 0.84, sz: 1.36, hi: true },
  ];

  // Statically attached directly to the tree group (batched cleanly, zero sliding/swinging motion!)
  for (let c = 0; c < clusters.length; c++) {
    const cl = clusters[c];
    const leaf = new THREE.Mesh(canopyGeo, cl.hi ? palette.highlight : palette.base);
    leaf.position.set(cl.x, crownBaseY + cl.y, cl.z);
    leaf.scale.set(cl.sx, cl.sy, cl.sz);
    leaf.rotation.set(((seed + c) % 4) * 0.26, ((seed + c) % 7) * 0.62, 0.12);
    leaf.castShadow = true;
    leaf.receiveShadow = true;
    tree.add(leaf);
  }

  tree.rotation.y = (seed * 1.1) % (Math.PI * 2);
  return tree;
}

/**
 * Modern Architectural Glass & Brushed-Steel Urban Transit Information Kiosk
 */
function buildHolographicKiosk(
  assets: SharedAssets,
  facingSide: -1 | 1,
  primaryMat: THREE.MeshStandardMaterial,
  secondaryMat: THREE.MeshStandardMaterial,
  _seed: number,
): THREE.Group {
  const kiosk = new THREE.Group();

  // 1. Grounded dark granite plinth + brushed stainless collar
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(1.16, 0.24, 1.46),
    assets.darkTrimMat,
  );
  plinth.position.y = 0.12;
  plinth.castShadow = true;
  plinth.receiveShadow = true;

  const baseRing = new THREE.Mesh(
    new THREE.BoxGeometry(1.20, 0.05, 1.50),
    assets.steelMat,
  );
  baseRing.position.y = 0.03;

  // 2. Central anodized chassis + brushed stainless steel architectural uprights
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.05, 0.62), assets.darkTrimMat);
  spine.position.y = 0.74;
  for (const sz of [-0.56, 0.56]) {
    const stanchion = new THREE.Mesh(new THREE.BoxGeometry(0.13, 2.48, 0.12), assets.steelMat);
    stanchion.position.set(0, 1.46, sz);
    stanchion.castShadow = true;
    const trimBead = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.85, 0.04), assets.creamTrimMat);
    trimBead.position.set(-facingSide * 0.07, 1.62, sz);
    kiosk.add(stanchion, trimBead);
  }

  // 3. Inclined brushed-steel touchscreen transit map lectern
  const consoleDeck = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.94), assets.steelMat);
  consoleDeck.position.set(-facingSide * 0.22, 1.12, 0);
  consoleDeck.rotation.z = facingSide * 0.42;

  const consolePad = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.78), assets.darkTrimMat);
  consolePad.position.set(-facingSide * 0.25, 1.17, 0);
  consolePad.rotation.z = facingSide * 0.42;

  // 4. Backlit Glass City Map Display Cabinet (framed architectural housing, no floating holograms)
  const mapPanel = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 1.50), assets.holoKioskMat);
  mapPanel.position.set(-facingSide * 0.06, 2.02, 0);
  mapPanel.rotation.y = -facingSide * (Math.PI / 2);

  const lowerBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 1.2), assets.darkTrimMat);
  lowerBar.position.set(-facingSide * 0.06, 1.25, 0);
  const upperBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 1.2), assets.darkTrimMat);
  upperBar.position.set(-facingSide * 0.06, 2.78, 0);

  // 5. Sleek cantilevered steel rain canopy + clean city header fascia
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.12, 1.54), assets.darkTrimMat);
  canopy.position.set(-facingSide * 0.10, 2.92, 0);
  const canopyTrim = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.04, 1.58), primaryMat);
  canopyTrim.position.set(-facingSide * 0.10, 2.99, 0);
  const roofCrest = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 1.05), secondaryMat);
  roofCrest.position.set(-facingSide * 0.06, 3.09, 0);

  kiosk.add(
    plinth,
    baseRing,
    spine,
    consoleDeck,
    consolePad,
    mapPanel,
    lowerBar,
    upperBar,
    canopy,
    canopyTrim,
    roofCrest,
  );
  return kiosk;
}

/**
 * Giant High-Tech Architectural Building LCD TV Screen Assembly
 * Displays Live Loading Page, Live Intro Page, or Live Leaderboard on skyscraper walls.
 */
function buildGiantBuildingLcdTv(
  assets: SharedAssets,
  screenMat: THREE.MeshBasicMaterial,
  roadSide: -1 | 1,
  accentMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const tv = new THREE.Group();
  const screenW = 10.6;
  const screenH = 6.5;

  // Heavy dark brushed-titanium bezel housing
  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(screenW + 0.9, screenH + 0.85, 0.52),
    assets.darkTrimMat,
  );
  chassis.position.z = -0.28;

  // Structural rear steel mounting trusses connecting LCD cabinet to building facade
  const strutGeo = new THREE.BoxGeometry(0.42, 0.42, 1.35);
  for (const sx of [-screenW * 0.36, screenW * 0.36]) {
    for (const sy of [-screenH * 0.32, screenH * 0.32]) {
      const strut = new THREE.Mesh(strutGeo, assets.steelMat);
      strut.position.set(sx, sy, -0.95);
      tv.add(strut);
    }
  }

  // Brushed metallic structural frame rails
  const hRailGeo = new THREE.BoxGeometry(screenW + 1.0, 0.16, 0.58);
  const topRail = new THREE.Mesh(hRailGeo, assets.steelMat);
  topRail.position.set(0, screenH * 0.5 + 0.44, -0.18);
  const botRail = new THREE.Mesh(hRailGeo, accentMat);
  botRail.position.set(0, -screenH * 0.5 - 0.44, -0.18);

  // Side vertical titanium edge brackets
  const vRailGeo = new THREE.BoxGeometry(0.18, screenH + 0.86, 0.58);
  const leftRail = new THREE.Mesh(vRailGeo, assets.steelMat);
  leftRail.position.set(-screenW * 0.5 - 0.44, 0, -0.18);
  const rightRail = new THREE.Mesh(vRailGeo, assets.steelMat);
  rightRail.position.set(screenW * 0.5 + 0.44, 0, -0.18);

  // Crisp self-illuminated giant widescreen architectural LED billboard
  const displayPlane = new THREE.Mesh(new THREE.PlaneGeometry(screenW, screenH), screenMat);
  displayPlane.position.z = 0.02;

  tv.add(chassis, topRail, botRail, leftRail, rightRail, displayPlane);
  // Orient facing the boulevard and angle slightly toward the oncoming runner (+Z)
  tv.rotation.y = -roadSide * (Math.PI * 0.41);
  return tv;
}

function buildRealisticBuilding(
  assets: SharedAssets,
  width: number,
  height: number,
  depth: number,
  isGlass: boolean,
  seed: number,
  roadSide: -1 | 1,
  districtPrimaryMat: THREE.MeshStandardMaterial,
  _districtSecondaryMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const bGroup = new THREE.Group();
  // Rich real-world metropolitan variety: ~62% colorful brick/terracotta/sandstone/copper masonry + ~38% tinted curtain glass towers
  const useClassicFacade = !isGlass || Math.abs(seed) % 3 !== 0;
  const mainMat = useClassicFacade
    ? assets.classicBuildingMats[Math.abs(seed) % assets.classicBuildingMats.length]
    : assets.glassTowerMats[Math.abs(seed) % assets.glassTowerMats.length];
  const trimMat = useClassicFacade ? assets.creamTrimMat : assets.steelMat;
  const awningMat = assets.classicAwningMats[Math.abs(seed) % assets.classicAwningMats.length];
  const accentMat = districtPrimaryMat;

  const podiumH = 4.4;
  const podiumStoneMat = useClassicFacade
    ? assets.podiumMats[(Math.abs(seed) + 1) % assets.podiumMats.length]
    : assets.podiumMats[2];
  const podium = new THREE.Mesh(
    new THREE.BoxGeometry(width + 1.2, podiumH, depth + 1.2),
    podiumStoneMat,
  );
  podium.position.set(0, podiumH * 0.5, 0);
  podium.castShadow = true;
  podium.receiveShadow = true;
  // Architectural polished granite base plinth skirt anchored flush onto the sidewalk
  const podiumPlinth = new THREE.Mesh(
    new THREE.BoxGeometry(width + 1.44, 0.42, depth + 1.44),
    assets.darkTrimMat,
  );
  podiumPlinth.position.set(0, 0.21, 0);
  const podiumCornice = new THREE.Mesh(
    new THREE.BoxGeometry(width + 1.72, 0.52, depth + 1.72),
    trimMat,
  );
  podiumCornice.position.set(0, podiumH, 0);
  const storefrontGlass = new THREE.Mesh(
    new THREE.BoxGeometry(width + 1.32, 2.85, depth * 0.84),
    assets.glassTowerMat,
  );
  storefrontGlass.position.set(0, 1.75, 0);
  const sfMullionGeo = new THREE.BoxGeometry(width + 1.36, 2.88, 0.14);
  for (const mz of [-depth * 0.28, 0, depth * 0.28]) {
    const sfMullion = new THREE.Mesh(sfMullionGeo, assets.darkTrimMat);
    sfMullion.position.set(0, 1.75, mz);
    bGroup.add(sfMullion);
  }
  // Street-facing horizontal storefront transom lintel
  const sfTransom = new THREE.Mesh(
    new THREE.BoxGeometry(width + 1.38, 0.12, depth * 0.85),
    assets.darkTrimMat,
  );
  sfTransom.position.set(0, 2.65, 0);
  bGroup.add(podium, podiumPlinth, podiumCornice, storefrontGlass, sfTransom);

  // Classic colorful sloped striped storefront awning + architectural retail signage facing the footpath
  const facingX = -roadSide * (width * 0.5 + 0.92);
  const awning = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.24, depth * 0.84), awningMat);
  awning.position.set(facingX, 3.28, 0);
  awning.rotation.z = roadSide * 0.24;
  bGroup.add(awning);

  if (assets.neonSignMats.length > 0) {
    const signMat = assets.neonSignMats[Math.abs(seed) % assets.neonSignMats.length];
    const signBoard = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 2.65), signMat);
    signBoard.position.set(facingX - roadSide * 0.18, podiumH + 2.4, 0);
    signBoard.rotation.y = -roadSide * (Math.PI / 2);
    bGroup.add(signBoard);
  }

  // Giant Live Building LCD TV mounted high on commercial skyscraper facade
  const lcdChannels = [
    assets.apexArenaBillboardMat,
    assets.lcdLeaderboardMat,
    assets.apexArenaBillboardMat,
    assets.lcdLoadingMat,
    assets.lcdIntroMat,
  ];
  const lcdMat = lcdChannels[Math.abs(seed) % lcdChannels.length];
  const giantLcd = buildGiantBuildingLcdTv(assets, lcdMat, roadSide, assets.steelMat);
  giantLcd.position.set(-roadSide * (width * 0.5 + 1.25), Math.min(height * 0.52 + 5.2, 13.8), 0.2);
  bGroup.add(giantLcd);

  // Deep grounded ambient contact shadow skirt extending naturally past the skyscraper podium
  const podiumShadow = new THREE.Mesh(assets.shadowGeo, assets.shadowMat);
  podiumShadow.rotation.x = -Math.PI / 2;
  podiumShadow.scale.set(width + 5.8, depth + 5.2, 1);
  podiumShadow.position.set(-roadSide * 1.1, 0.188, 0);
  bGroup.add(podiumShadow);

  // Primary colorful architectural shaft with limestone stringcourse cornices & steel pilasters
  const shaftH = height * 0.72;
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(width, shaftH, depth), mainMat);
  shaft.position.set(0, podiumH + shaftH * 0.5, 0);
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  bGroup.add(shaft);

  const ledgeGeo = new THREE.BoxGeometry(width + 0.95, 0.52, depth + 0.95);
  const midLedge = new THREE.Mesh(ledgeGeo, trimMat);
  midLedge.position.set(0, podiumH + shaftH * 0.52, 0);
  const midFascia = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.98, 0.18, depth + 0.98),
    assets.darkTrimMat,
  );
  midFascia.position.set(0, podiumH + shaftH * 0.52 + 0.32, 0);
  const topLedge = new THREE.Mesh(ledgeGeo, trimMat);
  topLedge.position.set(0, podiumH + shaftH, 0);
  const crownFascia = new THREE.Mesh(
    new THREE.BoxGeometry(width + 1.02, 0.24, depth + 1.02),
    useClassicFacade ? assets.creamTrimMat : accentMat,
  );
  crownFascia.position.set(0, podiumH + shaftH + 0.38, 0);
  bGroup.add(midLedge, midFascia, topLedge, crownFascia);

  // Architectural vertical pilaster ribs along all facades
  const finGeo = new THREE.BoxGeometry(0.42, shaftH, 0.42);
  const finOffsets = [-depth * 0.34, 0, depth * 0.34];
  for (const zOff of finOffsets) {
    const finL = new THREE.Mesh(finGeo, useClassicFacade ? assets.creamTrimMat : assets.steelMat);
    finL.position.set(-width * 0.5 - 0.12, podiumH + shaftH * 0.5, zOff);
    const finR = new THREE.Mesh(finGeo, useClassicFacade ? assets.creamTrimMat : assets.steelMat);
    finR.position.set(width * 0.5 + 0.12, podiumH + shaftH * 0.5, zOff);
    bGroup.add(finL, finR);
  }

  // Animated Glass Scenic Exterior Elevator Shaft on select towers
  if (seed % 2 === 0) {
    const railX = -roadSide * (width * 0.5 + 0.32);
    const elevRail = new THREE.Mesh(new THREE.BoxGeometry(0.14, shaftH * 0.92, 0.28), assets.steelMat);
    elevRail.position.set(railX, podiumH + shaftH * 0.5, -depth * 0.22);
    bGroup.add(elevRail);

    const elevPod = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 1.5, 0.94),
      assets.glassTowerMat,
    );
    elevPod.position.set(railX - roadSide * 0.12, podiumH + shaftH * 0.5, -depth * 0.22);
    elevPod.userData.animated = true;
    elevPod.userData.animKind = 'elevator';
    elevPod.userData.baseY = podiumH + 2.2;
    elevPod.userData.travelY = Math.max(6, shaftH - 3.5);
    elevPod.userData.speed = 0.42 + (Math.abs(seed) % 4) * 0.12;
    elevPod.userData.phase = (seed * 1.7) % (Math.PI * 2);
    bGroup.add(elevPod);
  }

  // Setback Upper Architectural Crown & Glazed Atrium Penthouse
  const upperH = height * 0.28;
  const upperW = width * 0.72;
  const upperD = depth * 0.72;
  const upper = new THREE.Mesh(new THREE.BoxGeometry(upperW, upperH, upperD), mainMat);
  upper.position.set(0, podiumH + shaftH + upperH * 0.5, 0);
  bGroup.add(upper);

  const roofY = podiumH + shaftH + upperH;
  const roofParapet = new THREE.Mesh(
    new THREE.BoxGeometry(upperW + 0.42, 0.34, upperD + 0.42),
    trimMat,
  );
  roofParapet.position.set(0, roofY + 0.17, 0);

  // Realistic rooftop mechanical HVAC penthouse, twin chiller fan shrouds & skylight atrium
  const hvacPenthouse = new THREE.Mesh(
    new THREE.BoxGeometry(upperW * 0.46, 1.4, upperD * 0.44),
    assets.darkTrimMat,
  );
  hvacPenthouse.position.set(upperW * 0.14, roofY + 0.70, -upperD * 0.12);
  const chillerFanA = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.62, 0.34, 12),
    assets.steelMat,
  );
  chillerFanA.position.set(upperW * 0.14, roofY + 1.54, -upperD * 0.20);
  const chillerFanB = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.62, 0.34, 12),
    assets.steelMat,
  );
  chillerFanB.position.set(upperW * 0.14, roofY + 1.54, -upperD * 0.04);
  const hvacUnitB = new THREE.Mesh(
    new THREE.BoxGeometry(upperW * 0.28, 0.9, upperD * 0.28),
    assets.steelMat,
  );
  hvacUnitB.position.set(-upperW * 0.22, roofY + 0.45, upperD * 0.18);
  const skylightRoof = new THREE.Mesh(
    new THREE.BoxGeometry(upperW * 0.42, 0.42, upperD * 0.32),
    assets.glassTowerMat,
  );
  skylightRoof.position.set(-upperW * 0.12, roofY + 0.21, -upperD * 0.20);
  bGroup.add(roofParapet, hvacPenthouse, chillerFanA, chillerFanB, hvacUnitB, skylightRoof);

  // Tapered Stainless Telecom Spire + Small Crimson FAA Aviation Strobe Beacon (zero floating cartoon rings)
  const spireBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 1.2, 8), assets.darkTrimMat);
  spireBase.position.set(0, roofY + 0.6, 0);
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.20, 5.4, 8), assets.steelMat);
  spire.position.set(0, roofY + 3.4, 0);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), assets.taillightMat);
  beacon.position.set(0, roofY + 6.18, 0);
  beacon.userData.animated = true;
  beacon.userData.animKind = 'beacon';
  beacon.userData.phase = (seed * 1.1) % (Math.PI * 2);
  bGroup.add(spireBase, spire, beacon);

  return bGroup;
}

/**
 * Real-World Sidewalk Cafe Table, 2 Chairs, Lantern & Colorful Striped Patio Umbrella
 */
function buildSidewalkCafeSet(assets: SharedAssets, seed: number): THREE.Group {
  const cafe = new THREE.Group();

  // Cast-iron pedestal table + circular bistro tabletop + glowing lantern
  const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.06, 12), assets.darkTrimMat);
  basePlate.position.y = 0.03;
  const tableStem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.74, 8), assets.darkTrimMat);
  tableStem.position.y = 0.4;
  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.06, 14), assets.busRoofMat);
  tableTop.position.y = 0.78;
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.085, 0.18, 8), assets.neonAmberMat);
  lantern.position.set(0.16, 0.9, 0.12);

  // Tall umbrella pole + colorful striped patio umbrella canopy
  const umbPole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 2.38, 8), assets.steelMat);
  umbPole.position.y = 1.2;
  const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.18, 0.56, 12, 1, false), assets.cafeUmbrellaMat);
  canopy.position.y = 2.42;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), assets.coinRimMat);
  finial.position.y = 2.72;
  cafe.add(basePlate, tableStem, tableTop, lantern, umbPole, canopy, finial);

  // 2 Bistro chairs facing the table
  const chairMat = seed % 2 === 0 ? assets.benchWoodMat : assets.dustbinGreenMat;
  const legGeo = new THREE.CylinderGeometry(0.022, 0.018, 0.44, 6);
  const seatGeo = new THREE.BoxGeometry(0.42, 0.05, 0.42);
  const backGeo = new THREE.BoxGeometry(0.42, 0.42, 0.05);
  for (const cz of [-0.74, 0.74]) {
    const chair = new THREE.Group();
    chair.position.set(0, 0, cz);
    chair.rotation.y = cz < 0 ? 0 : Math.PI;
    const seat = new THREE.Mesh(seatGeo, chairMat);
    seat.position.y = 0.45;
    const back = new THREE.Mesh(backGeo, chairMat);
    back.position.set(0, 0.68, -0.19);
    for (const lx of [-0.16, 0.16]) {
      for (const lz of [-0.16, 0.16]) {
        const leg = new THREE.Mesh(legGeo, assets.darkTrimMat);
        leg.position.set(lx, 0.22, lz);
        chair.add(leg);
      }
    }
    chair.add(seat, back);
    cafe.add(chair);
  }

  return cafe;
}

/**
 * Low-Poly Composite 9-Part Smart Digital Dustbin & E-Waste Recycling Station
 * Faceted hexagonal canisters, slanted intake chutes, central telemetry tower with digital display screen,
 * glowing fill-status bands, and pulsing solar sensor dome.
 */
function buildDigitalDustbin(
  assets: SharedAssets,
  facingSide: -1 | 1,
  primaryMat: THREE.MeshStandardMaterial,
  seed: number,
): THREE.Group {
  const bin = new THREE.Group();

  // 1. Anchored matte plinth pad
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 1.04), assets.darkTrimMat);
  plinth.position.y = 0.04;
  plinth.receiveShadow = true;

  // 2. Twin low-poly 6-sided tapered recycling & e-waste pods (roughness contrast)
  const podGeo = new THREE.CylinderGeometry(0.21, 0.24, 0.84, 6);
  const podRecycle = new THREE.Mesh(podGeo, assets.dustbinGreenMat);
  podRecycle.position.set(0, 0.5, -0.25);
  podRecycle.castShadow = true;

  const podEWaste = new THREE.Mesh(podGeo, assets.steelMat);
  podEWaste.position.set(0, 0.5, 0.25);
  podEWaste.castShadow = true;

  // 3. Beveled dark sensor hoods & recessed intake mouth chutes
  const hoodGeo = new THREE.CylinderGeometry(0.18, 0.23, 0.18, 6);
  const hoodL = new THREE.Mesh(hoodGeo, assets.darkTrimMat);
  hoodL.position.set(0, 1.01, -0.25);
  const hoodR = new THREE.Mesh(hoodGeo, assets.darkTrimMat);
  hoodR.position.set(0, 1.01, 0.25);

  const slotGeo = new THREE.BoxGeometry(0.14, 0.11, 0.22);
  const slotL = new THREE.Mesh(slotGeo, assets.carGrilleMat);
  slotL.position.set(-facingSide * 0.17, 0.86, -0.25);
  const slotR = new THREE.Mesh(slotGeo, assets.carGrilleMat);
  slotR.position.set(-facingSide * 0.17, 0.86, 0.25);

  // 4. Glowing green/cyan smart status collar strips around each pod top
  const ledRingGeo = new THREE.CylinderGeometry(0.225, 0.225, 0.04, 6);
  const ledL = new THREE.Mesh(ledRingGeo, assets.neonEmeraldMat);
  ledL.position.set(0, 0.92, -0.25);
  const ledR = new THREE.Mesh(ledRingGeo, primaryMat);
  ledR.position.set(0, 0.92, 0.25);

  // 5. Elevated Central Digital Telemetry Pylon + Glowing Display Face + Pulsing Sensor Crown
  const mast = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.48, 0.22), assets.darkTrimMat);
  mast.position.set(facingSide * 0.06, 0.78, 0);

  const screenFrame = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.5, 0.46), assets.steelMat);
  screenFrame.position.set(facingSide * 0.02, 1.42, 0);
  const screenFaceRoad = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.42), assets.digitalBinMat);
  screenFaceRoad.position.set(facingSide * 0.02 - facingSide * 0.236, 1.42, 0);
  screenFaceRoad.rotation.y = -facingSide * (Math.PI / 2);
  const screenFaceFront = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.42), assets.digitalBinMat);
  screenFaceFront.position.set(facingSide * 0.02, 1.42, 0.236);

  const sensorBeacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), assets.neonEmeraldMat);
  sensorBeacon.position.set(facingSide * 0.02, 1.78, 0);
  sensorBeacon.userData.animated = true;
  sensorBeacon.userData.animKind = 'beacon';
  sensorBeacon.userData.phase = (seed * 0.9) % (Math.PI * 2);

  bin.add(
    plinth,
    podRecycle,
    podEWaste,
    hoodL,
    hoodR,
    slotL,
    slotR,
    ledL,
    ledR,
    mast,
    screenFrame,
    screenFaceRoad,
    screenFaceFront,
    sensorBeacon,
  );
  return bin;
}

/**
 * Low-Poly Composite 8-Part Futuristic Neon Avenue Bench
 * Cantilevered matte titanium C-frames, contoured slate-wood slats, under-seat & backrest neon strips,
 * and glowing wireless charging dock pylon.
 */
function buildNeonBench(
  assets: SharedAssets,
  side: -1 | 1,
  primaryMat: THREE.MeshStandardMaterial,
  secondaryMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const bench = new THREE.Group();

  // 1. Contoured seat & tilted ergonomic backrest with dark cyber-frame shell
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.09, 1.88), assets.benchWoodMat);
  seat.position.set(0, 0.47, 0);
  seat.castShadow = true;
  seat.receiveShadow = true;

  const backShell = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.52, 1.94), assets.darkTrimMat);
  backShell.position.set(side * 0.31, 0.77, 0);
  backShell.rotation.z = side * -0.15;

  const back = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.44, 1.84), assets.benchWoodMat);
  back.position.set(side * 0.27, 0.77, 0);
  back.rotation.z = side * -0.15;
  back.castShadow = true;

  // 2. Continuous Glowing Neon Light Tubing under front lip + top & center backrest rails
  const seatNeon = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 1.88), primaryMat);
  seatNeon.position.set(-side * 0.28, 0.43, 0);

  const backNeon = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 1.9), primaryMat);
  backNeon.position.set(side * 0.3, 1.04, 0);

  const backStripe = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 1.56), secondaryMat);
  backStripe.position.set(side * 0.22, 0.78, 0);
  backStripe.rotation.z = side * -0.15;

  // 3. Cantilevered Dark Metallic C-Frame Pedestals + Neon Armrest Accent Blades
  const footGeo = new THREE.BoxGeometry(0.62, 0.08, 0.14);
  const legGeo = new THREE.BoxGeometry(0.48, 0.42, 0.11);
  const armGeo = new THREE.BoxGeometry(0.56, 0.07, 0.09);
  const armNeonGeo = new THREE.BoxGeometry(0.44, 0.035, 0.1);
  for (const lz of [-0.8, 0.8]) {
    const foot = new THREE.Mesh(footGeo, assets.darkTrimMat);
    foot.position.set(0, 0.04, lz);
    const leg = new THREE.Mesh(legGeo, assets.steelMat);
    leg.position.set(side * 0.04, 0.25, lz);
    const arm = new THREE.Mesh(armGeo, assets.darkTrimMat);
    arm.position.set(0, 0.66, lz);
    const armNeon = new THREE.Mesh(armNeonGeo, secondaryMat);
    armNeon.position.set(-side * 0.03, 0.7, lz);
    bench.add(foot, leg, arm, armNeon);
  }

  // 4. Side Charging / Transit Info End-Bollard integrated on bench flank
  const dockPost = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.88, 0.18), assets.darkTrimMat);
  dockPost.position.set(side * 0.1, 0.44, 1.04);
  const dockGlow = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.2), secondaryMat);
  dockGlow.position.set(side * 0.1, 0.76, 1.04);

  bench.add(seat, backShell, back, seatNeon, backNeon, backStripe, dockPost, dockGlow);
  return bench;
}

/**
 * Iconic Roadside Fire Hydrant + Reflective Safety Bollard
 */
function buildFireHydrant(assets: SharedAssets): THREE.Group {
  const hyd = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.14, 10), assets.hydrantRedMat);
  base.position.y = 0.07;
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.56, 10), assets.hydrantRedMat);
  barrel.position.y = 0.42;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), assets.hydrantRedMat);
  dome.position.y = 0.7;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.1, 6), assets.alloyRimMat);
  cap.position.y = 0.84;
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.36, 8), assets.alloyRimMat);
  nozzle.rotation.z = Math.PI / 2;
  nozzle.position.y = 0.54;
  hyd.add(base, barrel, dome, cap, nozzle);
  return hyd;
}

function buildCurbBollard(assets: SharedAssets, useCyan: boolean): THREE.Group {
  const bol = new THREE.Group();
  const baseFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.04, 10), assets.steelMat);
  baseFlange.position.y = 0.02;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.80, 12), assets.darkTrimMat);
  post.position.y = 0.42;
  const domeCap = new THREE.Mesh(new THREE.SphereGeometry(0.086, 10, 8), assets.alloyRimMat);
  domeCap.position.y = 0.82;
  const bandMat = useCyan ? assets.neonCyanMat : assets.neonAmberMat;
  const bandUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.09, 12), bandMat);
  bandUpper.position.y = 0.69;
  const bandLower = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.05, 12), assets.alloyRimMat);
  bandLower.position.y = 0.56;
  bol.add(baseFlange, post, domeCap, bandUpper, bandLower);
  return bol;
}

/**
 * Weighted Rubber-Base Highway Traffic Cone with Twin Reflective Silver Collars
 */
function buildTrafficCone(assets: SharedAssets): THREE.Group {
  const cone = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.045, 0.38), assets.tireRubberMat);
  base.position.y = 0.0225;
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.175, 0.035, 10), assets.tireRubberMat);
  plinth.position.y = 0.055;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.132, 0.62, 12), assets.safetyOrangeMat);
  body.position.y = 0.37;
  body.castShadow = true;
  const collarLow = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.098, 0.09, 12), assets.alloyRimMat);
  collarLow.position.y = 0.34;
  const collarHigh = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.070, 0.08, 12), assets.alloyRimMat);
  collarHigh.position.y = 0.50;
  cone.add(base, plinth, body, collarLow, collarHigh);
  return cone;
}

/**
 * Flush Cast-Iron Municipal Manhole Cover with Recessed Outer Collar & Ribbed Hatch
 */
function buildManholeCover(assets: SharedAssets): THREE.Group {
  const mh = new THREE.Group();
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.49, 0.016, 16), assets.concreteMat);
  collar.position.y = 0.006;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.02, 16), assets.carGrilleMat);
  rim.position.y = 0.009;
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.024, 16), assets.bogieMat);
  lid.position.y = 0.011;
  const centerRing = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.012, 6, 16), assets.steelMat);
  centerRing.rotation.x = Math.PI / 2;
  centerRing.position.y = 0.023;
  const slotBar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.012, 0.03), assets.steelMat);
  slotBar.position.y = 0.021;
  mh.add(collar, rim, lid, centerRing, slotBar);
  return mh;
}

/**
 * Grounded Municipal Traffic Signal / Electrical Utility Controller Cabinet
 */
function buildUtilityCabinet(assets: SharedAssets, side: -1 | 1): THREE.Group {
  const cab = new THREE.Group();
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.16, 1.38), assets.concreteMat);
  plinth.position.y = 0.08;
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.48, 1.18), assets.steelMat);
  body.position.y = 0.90;
  body.castShadow = true;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.08, 1.26), assets.darkTrimMat);
  roof.position.y = 1.66;
  const doorSeam = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.32, 0.03), assets.carGrilleMat);
  doorSeam.position.set(-side * 0.38, 0.90, 0);
  const ventGeo = new THREE.BoxGeometry(0.03, 0.04, 0.38);
  for (let i = 0; i < 4; i++) {
    const vent = new THREE.Mesh(ventGeo, assets.carGrilleMat);
    vent.position.set(-side * 0.38, 0.50 + i * 0.075, -0.28);
    cab.add(vent);
  }
  const warningPlate = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.18, 0.22), assets.hazardMat);
  warningPlate.position.set(-side * 0.385, 1.24, 0.28);
  const meterGlow = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.06, 0.12), assets.neonCyanMat);
  meterGlow.position.set(-side * 0.385, 1.46, 0.28);
  cab.add(plinth, body, roof, doorSeam, warningPlate, meterGlow);
  return cab;
}

/**
 * Expressway Emergency SOS Call-Box Stanchion with Safety-Orange Housing & Blue Beacon
 */
function buildEmergencyCallBox(assets: SharedAssets, side: -1 | 1): THREE.Group {
  const sos = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.12, 0.40), assets.concreteMat);
  base.position.y = 0.06;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.35, 10), assets.darkTrimMat);
  mast.position.y = 1.22;
  const housing = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.52, 0.28), assets.safetyOrangeMat);
  housing.position.set(-side * 0.06, 1.42, 0);
  housing.castShadow = true;
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.20, 0.18), assets.carGrilleMat);
  grille.position.set(-side * 0.21, 1.48, 0);
  const button = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 10), assets.hydrantRedMat);
  button.rotation.z = Math.PI / 2;
  button.position.set(-side * 0.21, 1.28, 0);
  const beaconCap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.16, 10), assets.neonCyanMat);
  beaconCap.position.y = 2.46;
  sos.add(base, mast, housing, grille, button, beaconCap);
  return sos;
}

/**
 * Roadside Highway Reflector Chevron Delineator Post (amplifies real high-speed optical flow)
 */
function buildChevronDelineator(assets: SharedAssets, side: -1 | 1): THREE.Group {
  const post = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.05, 0.06), assets.steelMat);
  stem.position.y = 0.525;
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.04), assets.darkTrimMat);
  board.position.y = 0.92;
  board.rotation.y = side * -0.18;
  const chevronPlate = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.36, 0.05), assets.hazardMat);
  chevronPlate.position.set(0, 0.92, 0.008);
  chevronPlate.rotation.y = side * -0.18;
  const topCap = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.04, 0.06), assets.alloyRimMat);
  topCap.position.y = 1.15;
  topCap.rotation.y = side * -0.18;
  post.add(stem, board, chevronPlate, topCap);
  return post;
}

/**
 * Illuminated Smart Sidewalk Vending Machine
 */
function buildVendingMachine(assets: SharedAssets, side: -1 | 1, seed: number): THREE.Group {
  const vm = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 2.05, 1.15),
    seed % 2 === 0 ? assets.hydrantRedMat : assets.steelMat,
  );
  body.position.y = 1.025;
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.18, 0.88), assets.vendingGlowMat);
  glass.position.set(-side * 0.41, 1.24, 0);
  const chute = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.32, 0.8), assets.darkTrimMat);
  chute.position.set(-side * 0.41, 0.38, 0);
  const topSign = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.16, 1.18), assets.neonCyanMat);
  topSign.position.y = 2.1;
  vm.add(body, glass, chute, topSign);
  return vm;
}

/**
 * Modern Architectural City Transit Wayfinding Totem (grounded monolith with stainless steel cap)
 */
function buildRunicPylon(
  assets: SharedAssets,
  primaryMat: THREE.MeshStandardMaterial,
  _secondaryMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const pylon = new THREE.Group();
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.26, 0.72), assets.darkTrimMat);
  plinth.position.y = 0.13;
  const plinthTrim = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.06, 0.78), assets.steelMat);
  plinthTrim.position.y = 0.27;

  const column = new THREE.Mesh(new THREE.BoxGeometry(0.76, 2.55, 0.42), assets.darkTrimMat);
  column.position.y = 1.56;

  const mapFace = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.85, 0.44), assets.holoKioskMat);
  mapFace.position.y = 1.68;

  const ribGeo = new THREE.BoxGeometry(0.84, 0.08, 0.48);
  for (const ry of [0.72, 2.66]) {
    const rib = new THREE.Mesh(ribGeo, assets.steelMat);
    rib.position.y = ry;
    pylon.add(rib);
  }

  const crestBand = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.18, 0.46), primaryMat);
  crestBand.position.y = 2.94;
  const topCap = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.10, 0.56), assets.steelMat);
  topCap.position.y = 3.08;

  pylon.add(plinth, plinthTrim, column, mapFace, crestBand, topCap);
  return pylon;
}

/**
 * Merges static child meshes sharing identical (material, castShadow, receiveShadow) into single
 * BufferGeometry batches so each 32m segment renders in ~10x fewer WebGL draw calls.
 */
export function batchStaticSegmentGroup(
  group: THREE.Group,
  ignoreShadowFlags = false,
): void {
  group.updateMatrixWorld(true);
  const buckets = new Map<
    string,
    {
      material: THREE.Material;
      castShadow: boolean;
      receiveShadow: boolean;
      geometries: THREE.BufferGeometry[];
    }
  >();
  const matIds = new Map<THREE.Material, number>();
  let nextMatId = 1;
  const meshesToRemove: THREE.Mesh[] = [];
  const animatedElevators: THREE.Mesh[] = [];
  const animatedRotors: THREE.Mesh[] = [];
  const animatedBeacons: THREE.Mesh[] = [];
  const animatedFoliageSet = new Set<THREE.Object3D>();

  group.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    // Skip any mesh marked animated OR living inside an animated ancestor sub-group (rotors, wheels, strobes, wind-swaying foliage)
    let cursor: THREE.Object3D | null = obj;
    while (cursor && cursor !== group) {
      if (cursor.userData?.animated) {
        if (cursor === obj) {
          if (obj.userData.animKind === 'elevator') animatedElevators.push(obj);
          else if (obj.userData.animKind === 'rotor') animatedRotors.push(obj);
          else if (obj.userData.animKind === 'beacon') animatedBeacons.push(obj);
        } else if (cursor.userData.animKind === 'foliage') {
          animatedFoliageSet.add(cursor);
        }
        return;
      }
      cursor = cursor.parent;
    }
    if (Array.isArray(obj.material)) return;
    const mat = obj.material;
    const geom = obj.geometry;
    if (!geom || !geom.attributes.position) return;

    let mId = matIds.get(mat);
    if (!mId) {
      mId = nextMatId++;
      matIds.set(mat, mId);
    }

    const cloned = geom.index ? geom.toNonIndexed() : geom.clone();
    // Ensure consistent position/normal/uv attributes across merged shapes
    if (!cloned.attributes.normal) cloned.computeVertexNormals();
    if (!cloned.attributes.uv) {
      const count = cloned.attributes.position.count;
      cloned.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    for (const attrName of Object.keys(cloned.attributes)) {
      if (attrName !== 'position' && attrName !== 'normal' && attrName !== 'uv') {
        cloned.deleteAttribute(attrName);
      }
    }
    cloned.applyMatrix4(obj.matrixWorld);

    const cast = ignoreShadowFlags ? false : obj.castShadow;
    const recv = ignoreShadowFlags ? false : obj.receiveShadow;
    const key = ignoreShadowFlags ? `${mId}` : `${mId}|${cast ? 1 : 0}|${recv ? 1 : 0}`;
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = {
        material: mat,
        castShadow: cast,
        receiveShadow: recv,
        geometries: [],
      };
      buckets.set(key, bucket);
    }
    bucket.geometries.push(cloned);
    meshesToRemove.push(obj);
  });

  // Remove original individual static meshes and prune now-empty static ancestor Groups
  for (const m of meshesToRemove) {
    m.parent?.remove(m);
  }
  const pruneEmptyGroups = (node: THREE.Object3D): boolean => {
    for (let i = node.children.length - 1; i >= 0; i--) {
      const child = node.children[i];
      if (pruneEmptyGroups(child)) {
        node.remove(child);
      }
    }
    return (
      node !== group &&
      node instanceof THREE.Group &&
      node.children.length === 0 &&
      !node.userData?.animated
    );
  };
  pruneEmptyGroups(group);

  for (const b of buckets.values()) {
    const merged = b.geometries.length === 1 ? b.geometries[0] : mergeGeometries(b.geometries, false);
    if (merged) {
      merged.computeBoundingSphere();
      const batchMesh = new THREE.Mesh(merged, b.material);
      batchMesh.castShadow = b.castShadow;
      batchMesh.receiveShadow = b.receiveShadow;
      batchMesh.matrixAutoUpdate = false;
      batchMesh.updateMatrix();
      group.add(batchMesh);
      if (b.geometries.length > 1) {
        for (const g of b.geometries) g.dispose();
      }
    } else {
      for (const g of b.geometries) {
        const m = new THREE.Mesh(g, b.material);
        m.castShadow = b.castShadow;
        m.receiveShadow = b.receiveShadow;
        m.matrixAutoUpdate = false;
        m.updateMatrix();
        group.add(m);
      }
    }
  }

  group.userData.animatedElevators = animatedElevators;
  group.userData.animatedRotors = animatedRotors;
  group.userData.animatedBeacons = animatedBeacons;
  group.userData.animatedFoliage = Array.from(animatedFoliageSet);
}

export function buildCloudCluster(assets: SharedAssets, seed: number): THREE.Group {
  // Sculpted 3D Volumetric Multi-Layered Cumulus Formation:
  // Soft opaque cumulus deck with zero overlapping translucent oval seams (merged into just 2 draw calls)
  const cloud = new THREE.Group();
  const puffGeo = new THREE.IcosahedronGeometry(1, 3);
  const s1 = Math.sin(seed * 2.13) * 0.22;
  const s2 = Math.cos(seed * 1.47) * 0.2;

  // Lower flat-bottom shaded cumulus base puffs (wide atmospheric condensation deck)
  const basePuffs = [
    { x: 0, y: -0.92, z: 0, sx: 10.6, sy: 1.25, sz: 7.0 },
    { x: -7.2, y: -1.02, z: 1.5, sx: 7.4, sy: 1.08, sz: 5.4 },
    { x: 7.4, y: -0.98, z: -1.3, sx: 7.8, sy: 1.12, sz: 5.6 },
    { x: 0.9 + s1 * 4, y: -0.84, z: 3.1, sx: 6.4, sy: 1.02, sz: 4.5 },
  ];
  for (const pf of basePuffs) {
    const m = new THREE.Mesh(puffGeo, assets.cloudShadowMat);
    m.position.set(pf.x, pf.y, pf.z);
    m.scale.set(pf.sx, pf.sy, pf.sz);
    cloud.add(m);
  }

  // Upper sunlit billowing 3D cumulus towers & rounded crowns
  const crownPuffs = [
    { x: -0.6 + s1 * 3, y: 0.62, z: -0.3, sx: 7.4, sy: 2.35, sz: 5.4 },
    { x: 2.5, y: 1.42 + s2, z: 0.5, sx: 5.4, sy: 2.25, sz: 4.2 },
    { x: -4.8, y: 0.22, z: 0.9, sx: 5.8, sy: 1.85, sz: 4.4 },
    { x: 5.4, y: 0.14, z: -0.8, sx: 5.9, sy: 1.75, sz: 4.5 },
    { x: -1.9, y: 1.78, z: -1.1, sx: 4.1, sy: 1.95, sz: 3.6 },
    { x: 0.6, y: 0.32, z: 2.6, sx: 5.1, sy: 1.55, sz: 3.8 },
  ];
  for (const pf of crownPuffs) {
    const m = new THREE.Mesh(puffGeo, assets.cloudMat);
    m.position.set(pf.x, pf.y, pf.z);
    m.scale.set(pf.sx, pf.sy, pf.sz);
    cloud.add(m);
  }

  batchStaticSegmentGroup(cloud);
  cloud.rotation.y = (seed * 0.97) % (Math.PI * 2);
  return cloud;
}

export interface FurnitureLightAnchor {
  x: number;
  y: number;
  z: number;
  kind: 'kiosk' | 'bench' | 'bin';
  useSecondary: boolean;
}

/**
 * Autonomous 6-Wheel Sidewalk Delivery Robot (composite aerospace shell, LIDAR mast, optical visor & LED beacon).
 */
function buildDeliveryRobot(assets: SharedAssets, seed: number): THREE.Group {
  const bot = new THREE.Group();
  const shellMat = seed % 2 === 0 ? assets.robotArmorMat : assets.alloyRimMat;
  const trimMat = assets.robotFrameMat;
  const visorMat = seed % 2 === 0 ? assets.neonCyanMat : assets.neonAmberMat;

  // Lower battery skid chassis
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.96), trimMat);
  chassis.position.set(0, 0.23, 0);
  // Sloped cargo body pod
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.34, 0.84), shellMat);
  body.position.set(0, 0.49, -0.02);
  // Chamfered upper hatch lid
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.72), assets.carbonFiberMat);
  lid.position.set(0, 0.69, -0.04);
  // Glowing front optical visor & dual sensor headlamps
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.04), visorMat);
  visor.position.set(0, 0.52, 0.41);
  const headL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.045, 0.04), assets.headlightMat);
  headL.position.set(-0.22, 0.36, 0.47);
  const headR = headL.clone();
  headR.position.x = 0.22;
  // Rear brake strip
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.03), assets.taillightMat);
  tailBar.position.set(0, 0.46, -0.45);
  // Tall flexible flag/LIDAR safety mast
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.52, 8), assets.robotChromeMat);
  mast.position.set(0, 0.94, -0.28);
  const lidar = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.07, 12), trimMat);
  lidar.position.set(0, 0.75, 0.22);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), assets.neonAmberMat);
  beacon.position.set(0, 1.21, -0.28);
  bot.add(chassis, body, lid, visor, headL, headR, tailBar, mast, lidar, beacon);

  // 4-wheel all-terrain curb-climbing bogie hubs
  const wheelGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.09, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.105, 8);
  hubGeo.rotateZ(Math.PI / 2);
  for (const sx of [-0.36, 0.36]) {
    for (const sz of [-0.3, 0, 0.3]) {
      const tire = new THREE.Mesh(wheelGeo, assets.darkTrimMat);
      tire.position.set(sx, 0.13, sz);
      const hub = new THREE.Mesh(hubGeo, assets.alloyRimMat);
      hub.position.set(sx, 0.13, sz);
      bot.add(tire, hub);
    }
  }
  return bot;
}

/**
 * Sleek Biped City Traffic / Service Robotic Sentinel on armored plaza plinth.
 */
function buildRoboticSentinel(
  assets: SharedAssets,
  accentMat: THREE.MeshStandardMaterial,
  facingSide: -1 | 1,
): THREE.Group {
  const unit = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 0.14, 12), assets.darkTrimMat);
  base.position.set(0, 0.07, 0);
  const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.018, 6, 20), accentMat);
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.set(0, 0.14, 0);
  unit.add(base, baseRing);

  // Articulated twin legs with metallic knee actuators
  for (const side of [-1, 1] as const) {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.32), assets.robotFrameMat);
    foot.position.set(side * 0.17, 0.18, 0.05);
    const shin = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.56, 0.16), assets.robotArmorMat);
    shin.position.set(side * 0.17, 0.49, 0);
    const knee = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.17, 10), assets.robotChromeMat);
    knee.rotation.z = Math.PI / 2;
    knee.position.set(side * 0.17, 0.79, 0.03);
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.54, 0.19), assets.robotArmorMat);
    thigh.position.set(side * 0.17, 1.07, 0);
    unit.add(foot, shin, knee, thigh);
  }

  // Pelvis, articulated waist gimbal & armored chest torso with core readout
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.28), assets.robotFrameMat);
  pelvis.position.set(0, 1.38, 0);
  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.22, 10), assets.robotChromeMat);
  waist.position.set(0, 1.56, 0);
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.54, 0.34), assets.robotArmorMat);
  torso.position.set(0, 1.9, 0);
  const chestCore = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.04), accentMat);
  chestCore.position.set(0, 1.98, 0.18);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.14, 8), assets.robotFrameMat);
  neck.position.set(0, 2.24, 0);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.28), assets.robotArmorMat);
  head.position.set(0, 2.4, 0.02);
  const opticVisor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.065, 0.04), accentMat);
  opticVisor.position.set(0, 2.42, 0.16);
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.26, 6), assets.robotChromeMat);
  antenna.position.set(0.12, 2.62, -0.06);
  unit.add(pelvis, waist, torso, chestCore, neck, head, opticVisor, antenna);

  // Shoulder pauldrons & raised traffic-control arm
  for (const side of [-1, 1] as const) {
    const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 0.28), assets.robotArmorMat);
    pauldron.position.set(side * 0.38, 2.1, 0);
    const upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.42, 0.13), assets.robotFrameMat);
    upperArm.position.set(side * 0.41, 1.82, side === 1 ? 0.08 : 0);
    upperArm.rotation.x = side === 1 ? -0.45 : 0.12;
    unit.add(pauldron, upperArm);
  }
  const wand = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.42, 8), assets.neonAmberMat);
  wand.position.set(0.41, 1.72, 0.32);
  wand.rotation.x = 0.85;
  unit.add(wand);

  unit.rotation.y = facingSide === -1 ? Math.PI * 0.36 : -Math.PI * 0.36;
  return unit;
}

/**
 * Robotic Fast-Charge Docking Station & Telemetry Kiosk for EVs / Delivery Bots.
 */
function buildCyberChargeDock(
  assets: SharedAssets,
  accentMat: THREE.MeshStandardMaterial,
  facingSide: -1 | 1,
): THREE.Group {
  const dock = new THREE.Group();
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.16, 0.72), assets.darkTrimMat);
  plinth.position.set(0, 0.08, 0);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.95, 0.44), assets.robotFrameMat);
  body.position.set(0, 1.13, 0);
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.12, 0.64), assets.carbonFiberMat);
  canopy.position.set(0, 2.15, 0.04);
  const screen = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.48, 0.04), accentMat);
  screen.position.set(0, 1.52, 0.23);
  const sideRailL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.78, 0.06), accentMat);
  sideRailL.position.set(-0.44, 1.12, 0.21);
  const sideRailR = sideRailL.clone();
  sideRailR.position.x = 0.44;
  // Dual coiled charging arms
  for (const s of [-1, 1] as const) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.14), assets.robotChromeMat);
    arm.position.set(s * 0.49, 1.18, 0.08);
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.18, 8), assets.alloyRimMat);
    nozzle.position.set(s * 0.49, 0.86, 0.14);
    nozzle.rotation.x = 0.4;
    dock.add(arm, nozzle);
  }
  dock.add(plinth, body, canopy, screen, sideRailL, sideRailR);
  dock.rotation.y = facingSide === -1 ? Math.PI * 0.5 : -Math.PI * 0.5;
  return dock;
}

/**
 * Recycled 3-Lane Photorealistic Metropolitan Asphalt Highway & City Avenue Segment (32m long)
 */
export function buildTrackSegmentGroup(
  segmentLength: number,
  textures: ProceduralTextures,
  assets: SharedAssets,
  index: number,
  isMobile = false,
): THREE.Group {
  const group = new THREE.Group();

  // Per-segment architectural LED accent materials (realistic muted urban intensity, zero cartoon neon glare)
  const districtPrimaryMat = new THREE.MeshStandardMaterial({
    color: 0x60a5fa,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.42,
    roughness: 0.26,
    metalness: 0.25,
  });
  const districtSecondaryMat = new THREE.MeshStandardMaterial({
    color: 0xd99443,
    emissive: 0xd97706,
    emissiveIntensity: 0.38,
    roughness: 0.26,
    metalness: 0.25,
  });
  group.userData.districtPrimaryMat = districtPrimaryMat;
  group.userData.districtSecondaryMat = districtSecondaryMat;

  const furniturePrimaryPoolMat = new THREE.MeshBasicMaterial({
    color: 0x93c5fd,
    map: textures.lightPool,
    transparent: true,
    opacity: 0.06,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const furnitureSecondaryPoolMat = new THREE.MeshBasicMaterial({
    color: 0xf5c07a,
    map: textures.lightPool,
    transparent: true,
    opacity: 0.06,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const furnitureBinPoolMat = new THREE.MeshBasicMaterial({
    color: 0x6ee7b7,
    map: textures.lightPool,
    transparent: true,
    opacity: 0.05,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  group.userData.furniturePrimaryPoolMat = furniturePrimaryPoolMat;
  group.userData.furnitureSecondaryPoolMat = furnitureSecondaryPoolMat;
  group.userData.furnitureBinPoolMat = furnitureBinPoolMat;

  const roadMat = assets.roadMat;
  group.userData.roadMat = roadMat;

  // 1. 3-Lane Weathered Charcoal Asphalt Highway Surface (subdivided along Z for seamless GPU road curvature)
  const road = new THREE.Mesh(new THREE.PlaneGeometry(11.4, segmentLength, 4, 24), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.receiveShadow = true;
  group.add(road);

  // Authentic Two-Piece Raised Highway Cat's-Eye Reflector Studs along dashed lane lines (x = +/- 1.72)
  const studBodyGeo = new THREE.BoxGeometry(0.15, 0.024, 0.18);
  const studLensGeo = new THREE.BoxGeometry(0.10, 0.014, 0.05);
  for (const sz of [-12, -4, 4, 12]) {
    for (const sx of [-1.72, 1.72]) {
      const body = new THREE.Mesh(studBodyGeo, assets.darkTrimMat);
      body.position.set(sx, 0.012, sz);
      const lensF = new THREE.Mesh(studLensGeo, assets.alloyRimMat);
      lensF.position.set(sx, 0.022, sz + 0.04);
      const lensR = new THREE.Mesh(studLensGeo, assets.neonAmberMat);
      lensR.position.set(sx, 0.022, sz - 0.04);
      group.add(body, lensF, lensR);
    }
  }

  // 3D Recessed Cast-Iron Slatted Storm-Drain Catch Basins & Concrete Curb Aprons along both road gutters
  const basinCollarGeo = new THREE.BoxGeometry(0.56, 0.018, 1.06);
  const basinRecessGeo = new THREE.BoxGeometry(0.42, 0.022, 0.86);
  const grateBarGeo = new THREE.BoxGeometry(0.38, 0.028, 0.065);
  for (const dz of [-8, 8]) {
    for (const side of [-1, 1] as const) {
      const gx = side * 5.36;
      const collar = new THREE.Mesh(basinCollarGeo, assets.concreteMat);
      collar.position.set(gx, 0.008, dz);
      const recess = new THREE.Mesh(basinRecessGeo, assets.carGrilleMat);
      recess.position.set(gx, 0.012, dz);
      group.add(collar, recess);
      for (const bz of [-0.30, -0.15, 0.0, 0.15, 0.30]) {
        const bar = new THREE.Mesh(grateBarGeo, assets.bogieMat);
        bar.position.set(gx, 0.018, dz + bz);
        group.add(bar);
      }
    }
  }

  // Flush cast-iron municipal manhole covers & subtle highway shoulder rumble strips for authentic road surface detail
  const manholePositions: Array<[number, number]> =
    index % 2 === 0
      ? [
          [-2.65, -5.5],
          [2.45, 7.2],
        ]
      : [
          [0.85, -10.8],
          [-3.05, 3.8],
        ];
  for (const [mx, mz] of manholePositions) {
    const mh = buildManholeCover(assets);
    mh.position.set(mx, 0, mz);
    group.add(mh);
  }

  const rumbleGeo = new THREE.BoxGeometry(0.30, 0.012, 0.16);
  for (let rz = -14; rz <= 14; rz += 2.0) {
    const rL = new THREE.Mesh(rumbleGeo, assets.carGrilleMat);
    rL.position.set(-5.02, 0.007, rz);
    const rR = new THREE.Mesh(rumbleGeo, assets.carGrilleMat);
    rR.position.set(5.02, 0.007, rz);
    group.add(rL, rR);
  }

  // 2. Raised Weathered Concrete Road Curbs, Expansion Joints & Highway Delineator Reflector Tabs
  const curbGeo = new THREE.BoxGeometry(0.55, 0.32, segmentLength, 1, 1, 16);
  const curbL = new THREE.Mesh(curbGeo, assets.concreteMat);
  curbL.position.set(-5.95, 0.14, 0);
  curbL.receiveShadow = true;
  const curbR = new THREE.Mesh(curbGeo, assets.concreteMat);
  curbR.position.set(5.95, 0.14, 0);
  curbR.receiveShadow = true;
  group.add(curbL, curbR);

  const curbJointGeo = new THREE.BoxGeometry(0.565, 0.326, 0.04);
  for (const jz of [-12, -4, 4, 12]) {
    const jL = new THREE.Mesh(curbJointGeo, assets.carGrilleMat);
    jL.position.set(-5.95, 0.14, jz);
    const jR = new THREE.Mesh(curbJointGeo, assets.carGrilleMat);
    jR.position.set(5.95, 0.14, jz);
    group.add(jL, jR);
  }

  const curbMarkerGeo = new THREE.BoxGeometry(0.05, 0.08, 0.24);
  for (const cz of [-10, 2]) {
    const caL = new THREE.Mesh(curbMarkerGeo, assets.neonAmberMat);
    caL.position.set(-5.68, 0.24, cz);
    const caR = new THREE.Mesh(curbMarkerGeo, assets.alloyRimMat);
    caR.position.set(5.68, 0.24, cz);
    group.add(caL, caR);
  }

  // Photorealistic Corrugated Galvanized Steel W-Beam Highway Safety Guardrails + Spacer Blockouts & I-Posts
  const guardRailL = new THREE.Mesh(assets.wBeamRailGeo, assets.steelMat);
  guardRailL.position.set(-6.05, 0.66, 0);
  guardRailL.scale.set(1, 1, segmentLength);
  const guardRailR = new THREE.Mesh(assets.wBeamRailGeo, assets.steelMat);
  guardRailR.position.set(6.05, 0.66, 0);
  guardRailR.rotation.y = Math.PI;
  guardRailR.scale.set(1, 1, segmentLength);
  group.add(guardRailL, guardRailR);

  const guardPostGeo = new THREE.BoxGeometry(0.10, 0.66, 0.12);
  const spacerGeo = new THREE.BoxGeometry(0.09, 0.24, 0.12);
  const railDelineatorGeo = new THREE.BoxGeometry(0.035, 0.085, 0.10);
  for (const pz of [-12, -4, 4, 12]) {
    const postL = new THREE.Mesh(guardPostGeo, assets.darkTrimMat);
    postL.position.set(-6.20, 0.45, pz);
    const spacerL = new THREE.Mesh(spacerGeo, assets.bogieMat);
    spacerL.position.set(-6.12, 0.66, pz);
    const tabL = new THREE.Mesh(railDelineatorGeo, assets.neonAmberMat);
    tabL.position.set(-5.99, 0.66, pz);

    const postR = new THREE.Mesh(guardPostGeo, assets.darkTrimMat);
    postR.position.set(6.20, 0.45, pz);
    const spacerR = new THREE.Mesh(spacerGeo, assets.bogieMat);
    spacerR.position.set(6.12, 0.66, pz);
    const tabR = new THREE.Mesh(railDelineatorGeo, assets.alloyRimMat);
    tabR.position.set(5.99, 0.66, pz);

    group.add(postL, spacerL, tabL, postR, spacerR, tabR);
  }

  // Overhead Metropolitan Expressway Lattice Truss Lane-Control Gantry Arch on alternating segments (y=6.95)
  if (index % 2 === 1) {
    const gantryPillarGeo = new THREE.BoxGeometry(0.36, 7.35, 0.40);
    const gantryPillarL = new THREE.Mesh(gantryPillarGeo, assets.darkTrimMat);
    gantryPillarL.position.set(-6.55, 3.67, -6);
    const gantryPillarR = new THREE.Mesh(gantryPillarGeo, assets.darkTrimMat);
    gantryPillarR.position.set(6.55, 3.67, -6);
    const pillarFootGeo = new THREE.BoxGeometry(0.58, 0.28, 0.58);
    const footL = new THREE.Mesh(pillarFootGeo, assets.concreteMat);
    footL.position.set(-6.55, 0.14, -6);
    const footR = new THREE.Mesh(pillarFootGeo, assets.concreteMat);
    footR.position.set(6.55, 0.14, -6);

    const gantryBotChord = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.16, 0.44), assets.steelMat);
    gantryBotChord.position.set(0, 6.86, -6);
    const gantryTopChord = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.16, 0.44), assets.darkTrimMat);
    gantryTopChord.position.set(0, 7.46, -6);
    group.add(gantryPillarL, gantryPillarR, footL, footR, gantryBotChord, gantryTopChord);

    const webDiagGeo = new THREE.BoxGeometry(0.08, 0.80, 0.34);
    for (let wi = -8; wi <= 8; wi++) {
      const webDiag = new THREE.Mesh(webDiagGeo, assets.steelMat);
      webDiag.position.set(wi * 0.72, 7.16, -6);
      webDiag.rotation.z = wi % 2 === 0 ? 0.66 : -0.66;
      group.add(webDiag);
    }

    // Crisp Real-World Emerald Expressway Overhead Directional Sign Board mounted across truss
    const hwFrame = new THREE.Mesh(new THREE.BoxGeometry(8.8, 2.55, 0.24), assets.darkTrimMat);
    hwFrame.position.set(0, 8.52, -5.72);
    const hwTrim = new THREE.Mesh(new THREE.BoxGeometry(8.96, 0.14, 0.28), assets.steelMat);
    hwTrim.position.set(0, 9.82, -5.72);
    const hwFace = new THREE.Mesh(new THREE.PlaneGeometry(8.45, 2.28), assets.highwaySignMat);
    hwFace.position.set(0, 8.52, -5.58);
    group.add(hwFrame, hwTrim, hwFace);

    // 3 Crisp Overhead Lane-Status Signal Boards aligned directly over the 3 running lanes (-3.2, 0, +3.2)
    const laneBoardGeo = new THREE.BoxGeometry(1.15, 0.62, 0.16);
    const laneLedGeo = new THREE.BoxGeometry(0.76, 0.12, 0.04);
    for (const lx of [-3.2, 0, 3.2]) {
      const board = new THREE.Mesh(laneBoardGeo, assets.darkTrimMat);
      board.position.set(lx, 6.66, -5.7);
      const led = new THREE.Mesh(laneLedGeo, lx === 0 ? districtPrimaryMat : districtSecondaryMat);
      led.position.set(lx, 6.66, -5.6);
      group.add(board, led);
    }
  }

  const sidewalkGeo = new THREE.BoxGeometry(10.5, 0.24, segmentLength, 2, 1, 16);
  const sideL = new THREE.Mesh(sidewalkGeo, assets.sidewalkMat);
  sideL.position.set(-11.4, 0.05, 0);
  sideL.receiveShadow = true;
  const sideR = new THREE.Mesh(sidewalkGeo, assets.sidewalkMat);
  sideR.position.set(11.4, 0.05, 0);
  sideR.receiveShadow = true;
  // Tactile high-visibility yellow crosswalk curb warning pads aligned with asphalt zebra crossing (z ~ +12.5)
  const tactilePadGeo = new THREE.BoxGeometry(0.68, 0.025, 2.85);
  const tactileL = new THREE.Mesh(tactilePadGeo, assets.neonAmberMat);
  tactileL.position.set(-6.45, 0.18, 12.55);
  const tactileR = new THREE.Mesh(tactilePadGeo, assets.neonAmberMat);
  tactileR.position.set(6.45, 0.18, 12.55);
  group.add(sideL, sideR, tactileL, tactileR);

  // 3. Night-Activated Roadside Streetlamps along Both Road Edges (4 per 32m segment)
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xffc864,
    emissiveIntensity: 0.0,
    roughness: 0.15,
  });
  const lampConeMat = new THREE.MeshBasicMaterial({
    color: 0xffd27d,
    map: textures.lightBeam,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const lampPoolMat = new THREE.MeshBasicMaterial({
    color: 0xffd27d,
    map: textures.lightPool,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  group.userData.lampBulbMat = lampBulbMat;
  group.userData.lampConeMat = lampConeMat;
  group.userData.lampPoolMat = lampPoolMat;

  for (const lz of [-8, 8]) {
    const lampL = buildStreetLamp(assets, textures, -1, index + (lz > 0 ? 1 : 0), lampBulbMat, lampConeMat, lampPoolMat);
    lampL.position.set(-6.35, 0.16, lz);
    const lampR = buildStreetLamp(assets, textures, 1, index + (lz > 0 ? 2 : 1), lampBulbMat, lampConeMat, lampPoolMat);
    lampR.position.set(6.35, 0.16, lz);
    group.add(lampL, lampR);
  }

  // Architectural stone tree planter curbs grounding street trees flush into the sidewalk
  const planterWallGeo = new THREE.BoxGeometry(2.15, 0.28, 2.15);
  const planterSoilGeo = new THREE.BoxGeometry(1.86, 0.30, 1.86);
  const planterL = new THREE.Mesh(planterWallGeo, assets.concreteMat);
  planterL.position.set(-9.3, 0.26, 0);
  const soilL = new THREE.Mesh(planterSoilGeo, assets.treeSoilMat);
  soilL.position.set(-9.3, 0.27, 0);
  const planterR = new THREE.Mesh(planterWallGeo, assets.concreteMat);
  planterR.position.set(9.3, 0.26, 0);
  const soilR = new THREE.Mesh(planterSoilGeo, assets.treeSoilMat);
  soilR.position.set(9.3, 0.27, 0);

  const treeL = buildStreetTree(assets, index);
  treeL.position.set(-9.3, 0.17, 0);
  const treeR = buildStreetTree(assets, index + 1);
  treeR.position.set(9.3, 0.17, 0);
  group.add(planterL, soilL, planterR, soilR, treeL, treeR);

  // 3b. Dense Low-Poly Cyber-Metro Street Furniture: Holographic Info Kiosks, Neon Benches & Digital Dustbins
  // Holographic Information Kiosks angled diagonally toward oncoming runners along mid-promenade
  const holoLeftA = buildHolographicKiosk(assets, -1, districtPrimaryMat, districtSecondaryMat, index);
  holoLeftA.position.set(-10.6, 0.17, -9.6);
  holoLeftA.rotation.y = 0.46;

  const holoRightA = buildHolographicKiosk(assets, 1, districtSecondaryMat, districtPrimaryMat, index + 1);
  holoRightA.position.set(10.6, 0.17, 4.4);
  holoRightA.rotation.y = -0.46;
  group.add(holoLeftA, holoRightA);

  const furnitureLightAnchors: FurnitureLightAnchor[] = [
    { x: -10.6, y: 0.17, z: -9.6, kind: 'kiosk', useSecondary: false },
    { x: 10.6, y: 0.17, z: 4.4, kind: 'kiosk', useSecondary: true },
  ];

  if (!isMobile) {
    if (index % 2 === 0) {
      const holoRightB = buildHolographicKiosk(assets, 1, districtPrimaryMat, districtSecondaryMat, index + 2);
      holoRightB.position.set(10.6, 0.17, -4.4);
      holoRightB.rotation.y = -0.42;
      group.add(holoRightB);
      furnitureLightAnchors.push({ x: 10.6, y: 0.17, z: -4.4, kind: 'kiosk', useSecondary: false });
    } else {
      const holoLeftB = buildHolographicKiosk(assets, -1, districtSecondaryMat, districtPrimaryMat, index + 3);
      holoLeftB.position.set(-10.6, 0.17, 4.4);
      holoLeftB.rotation.y = 0.42;
      group.add(holoLeftB);
      furnitureLightAnchors.push({ x: -10.6, y: 0.17, z: 4.4, kind: 'kiosk', useSecondary: true });
    }
  }

  // Paired Neon Benches & Digital Dustbins creating lived-in seating pockets on both footpaths every segment
  const benchLeftA = buildNeonBench(assets, -1, districtPrimaryMat, districtSecondaryMat);
  benchLeftA.position.set(-7.55, 0.17, -4.6);
  const binLeftA = buildDigitalDustbin(assets, -1, districtPrimaryMat, index);
  binLeftA.position.set(-7.15, 0.17, -2.5);
  binLeftA.rotation.y = 0.24;

  const benchRightA = buildNeonBench(assets, 1, districtSecondaryMat, districtPrimaryMat);
  benchRightA.position.set(7.55, 0.17, -4.6);
  const binRightA = buildDigitalDustbin(assets, 1, districtSecondaryMat, index + 2);
  binRightA.position.set(7.15, 0.17, -2.5);
  binRightA.rotation.y = -0.24;

  group.add(benchLeftA, binLeftA, benchRightA, binRightA);

  furnitureLightAnchors.push(
    { x: -7.55, y: 0.17, z: -4.6, kind: 'bench', useSecondary: false },
    { x: -7.15, y: 0.17, z: -2.5, kind: 'bin', useSecondary: false },
    { x: 7.55, y: 0.17, z: -4.6, kind: 'bench', useSecondary: true },
    { x: 7.15, y: 0.17, z: -2.5, kind: 'bin', useSecondary: true },
  );

  if (!isMobile) {
    const benchLeftB = buildNeonBench(assets, -1, districtSecondaryMat, districtPrimaryMat);
    benchLeftB.position.set(-7.55, 0.17, -12.0);
    const binLeftB = buildDigitalDustbin(assets, -1, districtSecondaryMat, index + 1);
    binLeftB.position.set(-7.15, 0.17, 6.2);
    binLeftB.rotation.y = 0.24;

    const benchRightB = buildNeonBench(assets, 1, districtPrimaryMat, districtSecondaryMat);
    benchRightB.position.set(7.55, 0.17, -12.0);
    const binRightB = buildDigitalDustbin(assets, 1, districtPrimaryMat, index + 3);
    binRightB.position.set(7.15, 0.17, 6.2);
    binRightB.rotation.y = -0.24;

    group.add(benchLeftB, binLeftB, benchRightB, binRightB);
    furnitureLightAnchors.push(
      { x: -7.55, y: 0.17, z: -12.0, kind: 'bench', useSecondary: true },
      { x: -7.15, y: 0.17, z: 6.2, kind: 'bin', useSecondary: true },
      { x: 7.55, y: 0.17, z: -12.0, kind: 'bench', useSecondary: false },
      { x: 7.15, y: 0.17, z: 6.2, kind: 'bin', useSecondary: false },
    );
  }
  group.userData.furnitureLightAnchors = furnitureLightAnchors;

  // Soft color-matched radial ground glow pools under street furniture (skipped on mobile to eliminate heavy alpha overdraw)
  if (!isMobile) {
    const kioskPoolGeo = new THREE.PlaneGeometry(4.6, 4.6);
    const benchPoolGeo = new THREE.PlaneGeometry(3.8, 4.2);
    const binPoolGeo = new THREE.PlaneGeometry(3.1, 3.3);
    for (const anchor of furnitureLightAnchors) {
      const poolGeo =
        anchor.kind === 'kiosk'
          ? kioskPoolGeo
          : anchor.kind === 'bench'
            ? benchPoolGeo
            : binPoolGeo;
      const poolMat =
        anchor.kind === 'bin'
          ? furnitureBinPoolMat
          : anchor.useSecondary
            ? furnitureSecondaryPoolMat
            : furniturePrimaryPoolMat;
      const poolMesh = new THREE.Mesh(poolGeo, poolMat);
      poolMesh.rotation.x = -Math.PI / 2;
      // Slight inward offset toward curb so soft ambient glow kisses the footpath and curb edge
      const poolX = anchor.kind === 'kiosk' ? anchor.x * 0.94 : anchor.x * 0.92;
      poolMesh.position.set(poolX, 0.19, anchor.z);
      group.add(poolMesh);
    }
  }

  // Curbside reflective safety bollards & classic red fire hydrant (trimmed on mobile for locked 60 FPS)
  if (!isMobile) {
    for (const bz of [-12, -3.2, 5.2, 12.6]) {
      const bolL = buildCurbBollard(assets, bz < 0);
      bolL.position.set(-6.05, 0.17, bz);
      const bolR = buildCurbBollard(assets, bz > 0);
      bolR.position.set(6.05, 0.17, -bz);
      group.add(bolL, bolR);
    }
    const hydrant = buildFireHydrant(assets);
    hydrant.position.set(index % 2 === 0 ? -6.32 : 6.32, 0.17, -11.5);
    group.add(hydrant);

    // Outdoor footpath Cafe Table & Striped Umbrella + Smart Vending Machines along storefront zone
    if (index % 2 === 0) {
      const cafeL = buildSidewalkCafeSet(assets, index);
      cafeL.position.set(-12.2, 0.17, 10.6);
      const vmR = buildVendingMachine(assets, 1, index);
      vmR.position.set(12.6, 0.17, -9.8);
      group.add(cafeL, vmR);
    } else {
      const cafeR = buildSidewalkCafeSet(assets, index + 1);
      cafeR.position.set(12.2, 0.17, -10.6);
      const vmL = buildVendingMachine(assets, -1, index + 1);
      vmL.position.set(-12.6, 0.17, 9.8);
      group.add(cafeR, vmL);
    }

    // Real-world expressway roadside infrastructure: utility control cabinet, SOS call box, traffic cones & chevron delineators
    const cabSide: -1 | 1 = index % 2 === 0 ? 1 : -1;
    const cabinet = buildUtilityCabinet(assets, cabSide);
    cabinet.position.set(cabSide * 6.95, 0.17, 10.4);
    const sosSide: -1 | 1 = cabSide === 1 ? -1 : 1;
    const sosBox = buildEmergencyCallBox(assets, sosSide);
    sosBox.position.set(sosSide * 6.65, 0.17, -6.2);
    group.add(cabinet, sosBox);

    if (index % 2 === 0) {
      const shoulderConeA = buildTrafficCone(assets);
      shoulderConeA.position.set(-5.42, 0.0, 2.4);
      const shoulderConeB = buildTrafficCone(assets);
      shoulderConeB.position.set(-5.42, 0.0, 4.1);
      group.add(shoulderConeA, shoulderConeB);
    }
  }

  // Highway reflector chevron delineator posts flanking outer shoulders for unmistakable real-world speed flow
  for (const cz of [-14, 14]) {
    const chevL = buildChevronDelineator(assets, -1);
    chevL.position.set(-6.48, 0.16, cz);
    const chevR = buildChevronDelineator(assets, 1);
    chevR.position.set(6.48, 0.16, cz);
    group.add(chevL, chevR);
  }

  // Futuristic Cyber-Runic Energy Pylons flanking avenue plazas
  if (index % 2 === 1) {
    const pylonL = buildRunicPylon(assets, districtPrimaryMat, districtSecondaryMat);
    pylonL.position.set(-7.8, 0.17, 12.2);
    const pylonR = buildRunicPylon(assets, districtSecondaryMat, districtPrimaryMat);
    pylonR.position.set(7.8, 0.17, 12.2);
    group.add(pylonL, pylonR);
  }

  // Holographic Cyber Bus Shelter & Sleek Parked Hover-Car along sidewalk promenade
  const shelterSide: -1 | 1 = index % 2 === 0 ? -1 : 1;
  const busShelter = buildHoloBusShelter(
    assets,
    shelterSide,
    districtPrimaryMat,
    districtSecondaryMat,
  );
  busShelter.position.set(shelterSide * 10.2, 0.17, -1.8);
  group.add(busShelter);

  const parkedSide: -1 | 1 = shelterSide === -1 ? 1 : -1;
  const parkedCar = buildParkedHoverCar(assets, index, parkedSide);
  parkedCar.position.set(parkedSide * 8.55, 0.17, 2.2);
  group.add(parkedCar);

  // Realistic street-level parked sedan/SUV bay tucked directly beneath building storefronts
  const realCarL = buildRealisticParkedCar(assets, index * 3 + 1, -1);
  realCarL.position.set(-11.4, 0.17, index % 2 === 0 ? -9.5 : 8.8);
  const realCarR = buildRealisticParkedCar(assets, index * 3 + 2, 1);
  realCarR.position.set(11.4, 0.17, index % 2 === 0 ? 8.8 : -9.5);
  group.add(realCarL, realCarR);

  // Manicured storefront planter hedges + modern glass EV parking bollards beneath buildings
  if (!isMobile) {
    const hedgeL = buildStorefrontPlanterHedge(assets, index);
    hedgeL.position.set(-12.8, 0.17, 3.6);
    const hedgeR = buildStorefrontPlanterHedge(assets, index + 1);
    hedgeR.position.set(12.8, 0.17, -3.6);
    const evL = buildSmartParkingMeter(assets, -1);
    evL.position.set(-10.1, 0.17, index % 2 === 0 ? -7.2 : 11.1);
    const evR = buildSmartParkingMeter(assets, 1);
    evR.position.set(10.1, 0.17, index % 2 === 0 ? 11.1 : -7.2);
    group.add(hedgeL, hedgeR, evL, evR);
  }

  // Real-world Robotic City Infrastructure: autonomous sidewalk delivery robots, biped traffic sentinels & charge docks
  if (!isMobile) {
    const botSide: -1 | 1 = index % 2 === 0 ? -1 : 1;
    const deliveryBot = buildDeliveryRobot(assets, index);
    deliveryBot.position.set(botSide * 7.25, 0.17, -9.2);
    deliveryBot.rotation.y = index % 2 === 0 ? 0 : Math.PI;
    group.add(deliveryBot);

    const sentinelSide: -1 | 1 = botSide === -1 ? 1 : -1;
    const sentinel = buildRoboticSentinel(
      assets,
      index % 2 === 0 ? districtPrimaryMat : districtSecondaryMat,
      sentinelSide,
    );
    sentinel.position.set(sentinelSide * 6.9, 0.17, -2.6);
    group.add(sentinel);

    if (index % 2 === 1) {
      const dockSide: -1 | 1 = index % 4 === 1 ? -1 : 1;
      const chargeDock = buildCyberChargeDock(assets, districtPrimaryMat, dockSide);
      chargeDock.position.set(dockSide * 10.6, 0.17, 8.8);
      group.add(chargeDock);
    }
  }

  // 4. Foreground Stepped 3D Cyber-Metro Buildings + Dense Infill Flanking Apartments/Shops (zero side gaps!)
  const leftH = 22 + ((index * 13) % 24);
  const rightH = 26 + ((index * 19) % 22);
  const leftTower = buildRealisticBuilding(
    assets,
    11.5,
    leftH,
    16,
    index % 2 === 0,
    index,
    -1,
    districtPrimaryMat,
    districtSecondaryMat,
  );
  leftTower.position.set(-19.5, 0, -4);
  const rightTower = buildRealisticBuilding(
    assets,
    11.5,
    rightH,
    16,
    index % 2 !== 0,
    index + 1,
    1,
    districtPrimaryMat,
    districtSecondaryMat,
  );
  rightTower.position.set(19.5, 0, 4);
  group.add(leftTower, rightTower);

  // Dense flanking storefront infill buildings eliminating empty gaps between main towers
  const infillLeft = buildRealisticBuilding(
    assets,
    10.4,
    15 + ((index * 11) % 15),
    12.5,
    index % 3 !== 1,
    index + 7,
    -1,
    districtPrimaryMat,
    districtSecondaryMat,
  );
  infillLeft.position.set(-20.4, 0, 10.8);
  const infillRight = buildRealisticBuilding(
    assets,
    10.4,
    16 + ((index * 17) % 16),
    12.5,
    index % 3 === 1,
    index + 9,
    1,
    districtPrimaryMat,
    districtSecondaryMat,
  );
  infillRight.position.set(20.4, 0, -10.8);
  infillLeft.traverse((o) => {
    if (o instanceof THREE.Mesh) o.castShadow = false;
  });
  infillRight.traverse((o) => {
    if (o instanceof THREE.Mesh) o.castShadow = false;
  });
  group.add(infillLeft, infillRight);

  // 5. Second-Row & Third-Row Background Mega-Skyline Towers (rich dense metropolis canyon)
  if (!isMobile || index % 2 === 0) {
    const bgLeftH = 44 + ((index * 23) % 30);
    const bgLeft = buildRealisticBuilding(
      assets,
      15.5,
      bgLeftH,
      20,
      index % 3 === 0,
      index + 3,
      -1,
      districtPrimaryMat,
      districtSecondaryMat,
    );
    bgLeft.position.set(-37, 0, 6);
    bgLeft.traverse((o) => {
      if (o instanceof THREE.Mesh) o.castShadow = false;
    });
    group.add(bgLeft);
  }
  if (!isMobile || index % 2 === 1) {
    const bgRightH = 48 + ((index * 29) % 28);
    const bgRight = buildRealisticBuilding(
      assets,
      15.5,
      bgRightH,
      20,
      index % 3 !== 0,
      index + 5,
      1,
      districtPrimaryMat,
      districtSecondaryMat,
    );
    bgRight.position.set(37, 0, -6);
    bgRight.traverse((o) => {
      if (o instanceof THREE.Mesh) o.castShadow = false;
    });
    group.add(bgRight);
  }

  // Third-row towering skyline silhouettes framing the open sky corridor smoothly
  if (!isMobile) {
    const farSide: -1 | 1 = index % 2 === 0 ? -1 : 1;
    const farTower = buildRealisticBuilding(
      assets,
      18,
      62 + ((index * 31) % 30),
      22,
      true,
      index + 13,
      farSide,
      districtPrimaryMat,
      districtSecondaryMat,
    );
    farTower.position.set(farSide * 56, 0, index % 2 === 0 ? -4 : 4);
    farTower.traverse((o) => {
      if (o instanceof THREE.Mesh) o.castShadow = false;
    });
    group.add(farTower);
  }

  // 6. Real-World Glazed Steel-Truss Skybridge & Highway Overhead Banner Gantry
  if (index % 3 === 1) {
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(28, 2.8, 3.8), assets.glassTowerMat);
    bridge.position.set(0, 16.5, -10);
    bridge.castShadow = true;
    const bridgeTrimTop = new THREE.Mesh(new THREE.BoxGeometry(28.4, 0.48, 4.15), assets.creamTrimMat);
    bridgeTrimTop.position.set(0, 18.0, -10);
    const bridgeTrimBot = new THREE.Mesh(new THREE.BoxGeometry(28.4, 0.48, 4.15), assets.concreteMat);
    bridgeTrimBot.position.set(0, 15.0, -10);
    const deckFascia = new THREE.Mesh(new THREE.BoxGeometry(28.5, 0.22, 4.22), assets.steelMat);
    deckFascia.position.set(0, 18.30, -10);
    // Steel structural vertical truss ribs across glazed pedestrian skybridge
    const trussGeo = new THREE.BoxGeometry(0.24, 2.85, 4.02);
    for (let tx = -10.5; tx <= 10.5; tx += 3.5) {
      const rib = new THREE.Mesh(trussGeo, assets.darkTrimMat);
      rib.position.set(tx, 16.5, -10);
      group.add(rib);
    }
    group.add(bridge, bridgeTrimTop, bridgeTrimBot, deckFascia);
  } else if (index % 2 === 0 && assets.neonSignMats.length > 0) {
    // Grounded steel highway sign gantry across road avenue (high clearance Y = 8.4m)
    const pillarGeo = new THREE.BoxGeometry(0.45, 9.6, 0.45);
    const pL = new THREE.Mesh(pillarGeo, assets.steelMat);
    pL.position.set(-6.8, 4.8, 4);
    const pR = new THREE.Mesh(pillarGeo, assets.steelMat);
    pR.position.set(6.8, 4.8, 4);
    const topSpan = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.42, 0.52), assets.darkTrimMat);
    topSpan.position.set(0, 9.6, 4);
    const spanCap = new THREE.Mesh(new THREE.BoxGeometry(14.7, 0.14, 0.56), assets.steelMat);
    spanCap.position.set(0, 9.85, 4);

    const signFrame = new THREE.Mesh(new THREE.BoxGeometry(9.0, 2.72, 0.44), assets.darkTrimMat);
    signFrame.position.set(0, 8.35, 4);
    const frameCapTop = new THREE.Mesh(new THREE.BoxGeometry(9.16, 0.14, 0.50), assets.alloyRimMat);
    frameCapTop.position.set(0, 9.72, 4.02);
    const useSectorBillboard = index % 4 === 0;
    const signMat = useSectorBillboard
      ? assets.sectorBillboardMat
      : assets.neonSignMats[Math.abs(index) % assets.neonSignMats.length];
    const bannerFront = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 2.28), signMat);
    bannerFront.position.set(0, 8.35, 4.23);
    const gantryRim = new THREE.Mesh(
      new THREE.BoxGeometry(9.16, 0.14, 0.50),
      assets.alloyRimMat,
    );
    gantryRim.position.set(0, 6.98, 4.02);
    const gantryLedStrip = new THREE.Mesh(
      new THREE.BoxGeometry(8.6, 0.06, 0.08),
      assets.neonCyanMat,
    );
    gantryLedStrip.position.set(0, 7.12, 4.26);
    for (const fx of [-2.8, 0, 2.8]) {
      const lampArm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.62), assets.steelMat);
      lampArm.position.set(fx, 9.64, 4.48);
      const lampHead = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.10, 0.24), assets.bogieMat);
      lampHead.position.set(fx, 9.56, 4.74);
      lampHead.rotation.x = 0.26;
      const lampLed = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.16), assets.headlightMat);
      lampLed.position.set(fx, 9.50, 4.74);
      lampLed.rotation.x = 0.26;
      group.add(lampArm, lampHead, lampLed);
    }
    for (const sx of [-4.52, 4.52]) {
      const sideCollar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.86, 0.50), assets.alloyRimMat);
      sideCollar.position.set(sx, 8.35, 4.02);
      group.add(sideCollar);
    }

    group.add(pL, pR, topSpan, spanCap, signFrame, frameCapTop, bannerFront, gantryRim, gantryLedStrip);
  }

  // Dedicated HD 3D Roadside Commercial Street Billboards anchored on flanged steel masts
  if (index % 2 === 0) {
    for (const side of [-1, 1] as const) {
      const boardPivot = new THREE.Group();
      boardPivot.position.set(side * 8.15, 0.16, side > 0 ? -15.5 : -14.2);
      boardPivot.rotation.y = -side * 0.26;

      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 3.88, 12), assets.steelMat);
      mast.position.set(0, 1.94, -0.14);
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.26, 0.68), assets.concreteMat);
      plinth.position.set(0, 0.13, -0.14);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(4.55, 1.72, 0.30), assets.darkTrimMat);
      frame.position.y = 4.65;
      const topTrim = new THREE.Mesh(new THREE.BoxGeometry(4.68, 0.12, 0.36), assets.alloyRimMat);
      topTrim.position.y = 5.54;
      const botTrim = new THREE.Mesh(new THREE.BoxGeometry(4.68, 0.12, 0.36), assets.alloyRimMat);
      botTrim.position.y = 3.76;
      const accentLed = new THREE.Mesh(new THREE.BoxGeometry(4.32, 0.045, 0.06), assets.neonCyanMat);
      accentLed.position.set(0, 3.86, 0.18);
      const faceFront = new THREE.Mesh(new THREE.PlaneGeometry(4.26, 1.44), assets.sectorBillboardMat);
      faceFront.position.set(0, 4.65, 0.16);

      boardPivot.add(mast, plinth, frame, topTrim, botTrim, accentLed, faceFront);
      group.add(boardPivot);
    }
  }

  // Grounded Cantilevered Municipal Avenue Street Sign Posts (static-batched cleanly onto sidewalk)
  for (const sSide of [-1, 1] as const) {
    if ((index + (sSide > 0 ? 1 : 0)) % 2 === 0) {
      const signGroup = buildFloatingHoloStreetSign(assets, sSide, index);
      signGroup.position.set(sSide * 7.25, 0.17, sSide > 0 ? -7.2 : 7.8);
      group.add(signGroup);
    }
  }

  // Batch all static meshes in the segment by material & shadow state for ultra-smooth 60fps rendering
  batchStaticSegmentGroup(group, isMobile);
  group.userData.floatingSigns = [];

  // Animated Professional Digital Overhead Monorail Express gliding across skybridges
  if (index % 3 === 1) {
    const monorailTrain = buildMonorailTrainGroup(assets);
    const dir = index % 2 === 0 ? 1 : -1;
    // Ride cleanly atop the Y=18.28 skybridge maglev track and proud of the front fascia
    monorailTrain.position.set(0, 19.35, -9.2);
    monorailTrain.rotation.y = dir >= 0 ? 0 : Math.PI;
    monorailTrain.userData.phase = (index * 1.45) % (Math.PI * 2);
    monorailTrain.userData.direction = dir;
    group.add(monorailTrain);
    group.userData.monorailTrain = monorailTrain;
  }

  return group;
}

/**
 * Futuristic Holographic Bus Shelter (glass canopy, neon roof strip, cyber bench, holo route board)
 */
function buildHoloBusShelter(
  assets: SharedAssets,
  side: -1 | 1,
  primaryMat: THREE.MeshStandardMaterial,
  secondaryMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const shelter = new THREE.Group();

  const shadow = new THREE.Mesh(assets.shadowGeo, assets.shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(2.8, 6.2, 1);
  shadow.position.set(0, 0.015, 0);

  const postGeo = new THREE.BoxGeometry(0.14, 2.75, 0.14);
  const p1 = new THREE.Mesh(postGeo, assets.steelMat);
  p1.position.set(side * 0.72, 1.38, -2.1);
  p1.castShadow = true;
  const p2 = new THREE.Mesh(postGeo, assets.steelMat);
  p2.position.set(side * 0.72, 1.38, 2.1);
  p2.castShadow = true;

  const backGlass = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.35, 4.1), assets.glassTowerMat);
  backGlass.position.set(side * 0.72, 1.32, 0);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.14, 4.9), assets.darkTrimMat);
  roof.position.set(0, 2.8, 0);
  roof.castShadow = true;

  const roofNeon = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 4.94), primaryMat);
  roofNeon.position.set(-side * 1.0, 2.8, 0);

  const holoBoard = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.85), assets.holoKioskMat);
  holoBoard.position.set(0, 1.48, -2.14);
  holoBoard.rotation.y = Math.PI;
  const holoFrame = new THREE.Mesh(new THREE.BoxGeometry(1.26, 1.98, 0.09), assets.darkTrimMat);
  holoFrame.position.set(0, 1.48, -2.08);
  const holoTrim = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.07, 0.12), secondaryMat);
  holoTrim.position.set(0, 2.5, -2.08);

  const bench = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.09, 2.55), assets.benchWoodMat);
  bench.position.set(side * 0.3, 0.52, 0.35);
  const legA = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 0.1), assets.steelMat);
  legA.position.set(side * 0.3, 0.24, -0.65);
  const legB = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 0.1), assets.steelMat);
  legB.position.set(side * 0.3, 0.24, 1.35);

  shelter.add(shadow, p1, p2, backGlass, roof, roofNeon, holoFrame, holoBoard, holoTrim, bench, legA, legB);
  return shelter;
}

/**
 * Sleek Parked Cyberpunk Hover-Car along sidewalk bay with glowing headlights, taillights & underglow
 */
function buildParkedHoverCar(
  assets: SharedAssets,
  seed: number,
  side: -1 | 1,
): THREE.Group {
  const car = new THREE.Group();
  const paintMat =
    assets.hoverCarPaintMats[Math.abs(seed) % assets.hoverCarPaintMats.length] ?? assets.steelMat;

  const shadow = new THREE.Mesh(assets.shadowGeo, assets.shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(2.55, 5.2, 1);
  shadow.position.set(0, 0.018, 0);

  const body = new THREE.Mesh(assets.hoverCarBodyGeo, paintMat);
  body.position.set(0, 0.14, 0);
  body.castShadow = true;

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.42, 1.85), assets.carGlassMat);
  canopy.position.set(0, 1.06, -0.05);

  const underGlow = new THREE.Mesh(
    new THREE.BoxGeometry(1.62, 0.06, 3.65),
    seed % 2 === 0 ? assets.neonCyanMat : assets.neonAmberMat,
  );
  underGlow.position.set(0, 0.26, 0);

  // Glowing dual headlights (+Z) & red rear taillight bar (-Z)
  const headL = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.12), assets.headlightMat);
  headL.position.set(-0.58, 0.64, 2.08);
  const headR = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.12), assets.headlightMat);
  headR.position.set(0.58, 0.64, 2.08);
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.12, 0.12), assets.taillightMat);
  tailBar.position.set(0, 0.72, -2.06);

  // Slight natural curb-parking yaw
  car.rotation.y = side > 0 ? 0.06 : Math.PI - 0.06;
  car.add(shadow, body, canopy, underGlow, headL, headR, tailBar);
  return car;
}

/**
 * Grounded Municipal Galvanized Steel Avenue Wayfinding Street Sign Mast
 */
function buildFloatingHoloStreetSign(
  assets: SharedAssets,
  side: -1 | 1,
  _index: number,
): THREE.Group {
  const sign = new THREE.Group();

  // Base flange + vertical steel mast bolted cleanly onto sidewalk
  const baseFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.08, 10), assets.darkTrimMat);
  baseFlange.position.y = 0.04;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 3.55, 10), assets.steelMat);
  mast.position.y = 1.775;

  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.07, 0.07), assets.steelMat);
  arm.position.set(-side * 0.56, 3.36, 0);

  const housing = new THREE.Mesh(new THREE.BoxGeometry(2.38, 1.18, 0.09), assets.darkTrimMat);
  housing.position.set(-side * 0.85, 3.05, 0);
  housing.rotation.y = -side * 0.36;

  const panelFront = new THREE.Mesh(new THREE.PlaneGeometry(2.30, 1.10), assets.holoStreetSignMat);
  panelFront.position.set(-side * 0.85, 3.05, 0.052);
  panelFront.rotation.y = -side * 0.36;

  const panelBack = new THREE.Mesh(new THREE.PlaneGeometry(2.30, 1.10), assets.holoStreetSignMat);
  panelBack.position.set(-side * 0.85, 3.05, -0.052);
  panelBack.rotation.y = -side * 0.36 + Math.PI;

  sign.add(baseFlange, mast, arm, housing, panelFront, panelBack);
  return sign;
}

/**
 * Professional 3-Car Digital Maglev Bullet Express gliding across overhead skybridges.
 * Features panoramic LED-matrix digital side panels, aerospace titanium roof shrouds,
 * articulated inter-car energy couplings, tapered bullet nose cockpits, and maglev underglow.
 */
function buildMonorailTrainGroup(assets: SharedAssets): THREE.Group {
  const train = new THREE.Group();

  // Shared lightweight geometries across the 3 articulated carriages
  const carCoreGeo = new THREE.BoxGeometry(5.8, 1.54, 1.84);
  const sideDisplayGeo = new THREE.PlaneGeometry(5.68, 1.38);
  const roofPodGeo = new THREE.BoxGeometry(5.4, 0.24, 1.46);
  const roofSpineGeo = new THREE.BoxGeometry(5.25, 0.08, 0.22);
  const maglevRailGeo = new THREE.BoxGeometry(5.72, 0.14, 1.56);
  const bogieSkirtGeo = new THREE.BoxGeometry(5.5, 0.26, 1.9);

  for (const cx of [-6.35, 0, 6.35]) {
    // Sleek satin-titanium chassis core
    const carCore = new THREE.Mesh(carCoreGeo, assets.monorailHullMat);
    carCore.position.set(cx, 0, 0);

    // High-contrast backlit digital LED-matrix & panoramic window displays on both sides
    const frontDisplay = new THREE.Mesh(sideDisplayGeo, assets.monorailDigitalMat);
    frontDisplay.position.set(cx, 0.03, 0.935);

    const backDisplay = new THREE.Mesh(sideDisplayGeo, assets.monorailDigitalMat);
    backDisplay.position.set(cx, 0.03, -0.935);
    backDisplay.rotation.y = Math.PI;

    // Sculpted aerodynamic roof cowl + glowing cyan telemetry fin strip
    const roofPod = new THREE.Mesh(roofPodGeo, assets.robotFrameMat);
    roofPod.position.set(cx, 0.86, 0);

    const roofSpine = new THREE.Mesh(roofSpineGeo, assets.monorailMaglevMat);
    roofSpine.position.set(cx, 0.99, 0);

    // Dark lower aero skirt + underside luminous maglev levitation beam
    const skirt = new THREE.Mesh(bogieSkirtGeo, assets.darkTrimMat);
    skirt.position.set(cx, -0.78, 0);

    const maglevRail = new THREE.Mesh(maglevRailGeo, assets.monorailMaglevMat);
    maglevRail.position.set(cx, -0.92, 0);

    train.add(carCore, frontDisplay, backDisplay, roofPod, roofSpine, skirt, maglevRail);
  }

  // Articulated Inter-Car Bellows & Glowing Energy Coupling Rings
  const bellowGeo = new THREE.BoxGeometry(0.62, 1.36, 1.62);
  const couplerRingGeo = new THREE.BoxGeometry(0.14, 1.42, 1.72);
  for (const gx of [-3.175, 3.175]) {
    const bellow = new THREE.Mesh(bellowGeo, assets.darkTrimMat);
    bellow.position.set(gx, -0.02, 0);
    const ring = new THREE.Mesh(couplerRingGeo, assets.monorailMaglevMat);
    ring.position.set(gx, -0.02, 0);
    train.add(bellow, ring);
  }

  // Tapered Aerodynamic Bullet Nose Cones (Front +X lead nose & Rear -X tail nose)
  const noseWedgeGeo = new THREE.CylinderGeometry(0.32, 0.98, 2.25, 6);
  const cockpitVisorGeo = new THREE.BoxGeometry(1.45, 0.54, 1.48);
  const noseAccentGeo = new THREE.BoxGeometry(1.85, 0.1, 1.62);
  const lampStripGeo = new THREE.BoxGeometry(0.16, 0.24, 1.32);

  // Lead Bullet Nose (+X forward travel direction)
  const noseFront = new THREE.Mesh(noseWedgeGeo, assets.monorailHullMat);
  noseFront.rotation.z = -Math.PI / 2;
  noseFront.scale.set(0.84, 1, 0.95);
  noseFront.position.set(10.35, -0.08, 0);

  const visorFront = new THREE.Mesh(cockpitVisorGeo, assets.carGlassMat);
  visorFront.rotation.z = -0.34;
  visorFront.position.set(9.88, 0.28, 0);

  const frontAccent = new THREE.Mesh(noseAccentGeo, assets.monorailMaglevMat);
  frontAccent.rotation.z = -0.18;
  frontAccent.position.set(10.15, -0.26, 0);

  const headBeam = new THREE.Mesh(lampStripGeo, assets.headlightMat);
  headBeam.position.set(11.36, -0.22, 0);

  // Rear Bullet Tail (-X trailing end)
  const noseRear = new THREE.Mesh(noseWedgeGeo, assets.monorailHullMat);
  noseRear.rotation.z = Math.PI / 2;
  noseRear.scale.set(0.84, 1, 0.95);
  noseRear.position.set(-10.35, -0.08, 0);

  const visorRear = new THREE.Mesh(cockpitVisorGeo, assets.carGlassMat);
  visorRear.rotation.z = 0.34;
  visorRear.position.set(-9.88, 0.28, 0);

  const rearAccent = new THREE.Mesh(noseAccentGeo, assets.neonAmberMat);
  rearAccent.rotation.z = 0.18;
  rearAccent.position.set(-10.15, -0.26, 0);

  const tailBeam = new THREE.Mesh(lampStripGeo, assets.taillightMat);
  tailBeam.position.set(-11.36, -0.22, 0);

  train.add(
    noseFront,
    visorFront,
    frontAccent,
    headBeam,
    noseRear,
    visorRear,
    rearAccent,
    tailBeam,
  );
  batchStaticSegmentGroup(train);
  return train;
}

/**
 * Composite 3D Metro-Tunnel Neon Gate arch spanning cleanly across the 3-lane avenue
 * (inner clearance X in [-5.7, +5.7], vertical clearance Y = 7.35m).
 * Stores primary/secondary emissive neon materials + volumetric halo & asphalt floor wash
 * on `group.userData` for zero-GC active-zone color transitions in RunnerEngine.
 */
export function buildNeonGateGroup(
  assets: SharedAssets,
  textures: ProceduralTextures,
): THREE.Group {
  const group = new THREE.Group();

  // Photorealistic Architectural Expressway Steel Gantry / Bridge Portal with subtle recessed LED guidance markers
  const primaryNeonMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.72,
    roughness: 0.24,
    metalness: 0.28,
    toneMapped: true,
  });
  const secondaryNeonMat = new THREE.MeshStandardMaterial({
    color: 0xe6a149,
    emissive: 0xd97706,
    emissiveIntensity: 0.62,
    roughness: 0.26,
    metalness: 0.28,
    toneMapped: true,
  });
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.04,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const floorGlowMat = new THREE.MeshBasicMaterial({
    color: 0x60a5fa,
    map: textures.lightPool,
    transparent: true,
    opacity: 0.06,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });

  group.userData.primaryNeonMat = primaryNeonMat;
  group.userData.secondaryNeonMat = secondaryNeonMat;
  group.userData.haloMat = haloMat;
  group.userData.floorGlowMat = floorGlowMat;

  const frameArmorMat = assets.darkTrimMat;

  // 1. Left & Right Armored Sidewalk Footings + Heavy Tunnel Pylons (grounded flush at y = 0)
  const footingGeo = new THREE.BoxGeometry(1.18, 0.56, 2.35);
  const pylonCoreGeo = new THREE.BoxGeometry(0.68, 6.05, 1.48);
  const pylonRibGeo = new THREE.BoxGeometry(0.24, 6.1, 1.82);
  const innerNeonVertGeo = new THREE.BoxGeometry(0.18, 5.75, 0.32);
  const frontNeonVertGeo = new THREE.BoxGeometry(0.14, 5.65, 0.14);
  const chevronGeo = new THREE.BoxGeometry(0.54, 0.12, 0.16);
  const haloVertGeo = new THREE.PlaneGeometry(0.46, 5.8);

  for (const side of [-1, 1] as const) {
    const px = side * 6.32;

    const footing = new THREE.Mesh(footingGeo, assets.concreteMat);
    footing.position.set(px, 0.28, 0);
    footing.receiveShadow = true;

    const baseAccent = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.09, 2.42), secondaryNeonMat);
    baseAccent.position.set(px, 0.58, 0);

    const pylon = new THREE.Mesh(pylonCoreGeo, frameArmorMat);
    pylon.position.set(px, 3.45, 0);
    pylon.castShadow = true;

    // Outer structural tunnel rib fins
    const outerRib = new THREE.Mesh(pylonRibGeo, assets.steelMat);
    outerRib.position.set(px + side * 0.38, 3.45, 0);

    // Continuous inner vertical primary neon light bar facing the road & oncoming runner
    const innerNeon = new THREE.Mesh(innerNeonVertGeo, primaryNeonMat);
    innerNeon.position.set(px - side * 0.38, 3.4, 0);

    // Forward-facing neon edge strips on front & back pylon faces
    const frontNeon = new THREE.Mesh(frontNeonVertGeo, primaryNeonMat);
    frontNeon.position.set(px - side * 0.22, 3.4, 0.76);
    const backNeon = new THREE.Mesh(frontNeonVertGeo, primaryNeonMat);
    backNeon.position.set(px - side * 0.22, 3.4, -0.76);

    // 3 glowing secondary accent chevron bars facing oncoming traffic (+Z)
    for (let c = 0; c < 3; c++) {
      const cy = 1.95 + c * 1.45;
      const chev = new THREE.Mesh(chevronGeo, secondaryNeonMat);
      chev.position.set(px + side * 0.04, cy, 0.78);
      chev.rotation.z = side * 0.22;
      group.add(chev);
    }

    // Thin additive energy rim hugging the inner pylon edge (keeps central road 100% clear)
    const haloVert = new THREE.Mesh(haloVertGeo, haloMat);
    haloVert.position.set(px - side * 0.64, 3.4, 0);

    // 2. Angled 45° Metro-Tunnel Shoulder Haunches (connecting pylon top to overhead crown)
    const haunchPivot = new THREE.Group();
    haunchPivot.position.set(side * 5.42, 7.05, 0);
    haunchPivot.rotation.z = side * (Math.PI / 4);

    const haunchBody = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.45, 1.46), frameArmorMat);
    const haunchNeon = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.38, 0.36), primaryNeonMat);
    haunchNeon.position.set(-side * 0.38, 0, 0);
    const haunchFrontTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 2.35, 0.14),
      primaryNeonMat,
    );
    haunchFrontTrim.position.set(-side * 0.2, 0, 0.75);
    const haunchOuterAccent = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 2.2, 0.2),
      secondaryNeonMat,
    );
    haunchOuterAccent.position.set(side * 0.36, 0, 0.56);
    const haunchHalo = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 2.35), haloMat);
    haunchHalo.position.set(-side * 0.62, 0, 0);

    haunchPivot.add(haunchBody, haunchNeon, haunchFrontTrim, haunchOuterAccent, haunchHalo);
    group.add(footing, baseAccent, pylon, outerRib, innerNeon, frontNeon, backNeon, haloVert, haunchPivot);
  }

  // 3. Overhead Metro-Tunnel Crown Truss Beam (clear inner opening Y = 7.35m)
  const crownBeam = new THREE.Mesh(new THREE.BoxGeometry(9.65, 0.72, 1.56), frameArmorMat);
  crownBeam.position.set(0, 7.95, 0);
  crownBeam.castShadow = true;

  // Dual tunnel ceiling ribs extending slightly along Z for rich 3D tunnel depth
  const ceilingRibGeo = new THREE.BoxGeometry(9.9, 0.34, 0.24);
  const ribFront = new THREE.Mesh(ceilingRibGeo, assets.steelMat);
  ribFront.position.set(0, 8.28, 0.88);
  const ribBack = new THREE.Mesh(ceilingRibGeo, assets.steelMat);
  ribBack.position.set(0, 8.28, -0.88);

  // Continuous overhead primary neon bar (underside + forward face)
  const crownNeonUnder = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.18, 0.36), primaryNeonMat);
  crownNeonUnder.position.set(0, 7.55, 0);
  const crownNeonFront = new THREE.Mesh(new THREE.BoxGeometry(9.25, 0.18, 0.16), primaryNeonMat);
  crownNeonFront.position.set(0, 7.72, 0.82);
  const crownNeonBack = new THREE.Mesh(new THREE.BoxGeometry(9.25, 0.18, 0.16), primaryNeonMat);
  crownNeonBack.position.set(0, 7.72, -0.82);

  // Central crest badge + secondary accent top rail
  const crownCrest = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.32, 1.72), assets.darkTrimMat);
  crownCrest.position.set(0, 8.36, 0);
  const crownAccentTop = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.12, 0.18), secondaryNeonMat);
  crownAccentTop.position.set(0, 8.46, 0.82);

  // Thin overhead inner glowing halo strip
  const crownHalo = new THREE.Mesh(new THREE.PlaneGeometry(9.1, 0.44), haloMat);
  crownHalo.position.set(0, 7.28, 0);

  // 4. Luminous Zone-Colored Asphalt Floor Wash directly beneath the Neon Gate
  const floorWash = new THREE.Mesh(new THREE.PlaneGeometry(11.3, 4.6), floorGlowMat);
  floorWash.rotation.x = -Math.PI / 2;
  floorWash.position.set(0, 0.034, 0);

  group.add(
    crownBeam,
    ribFront,
    ribBack,
    crownNeonUnder,
    crownNeonFront,
    crownNeonBack,
    crownCrest,
    crownAccentTop,
    crownHalo,
    floorWash,
  );

  batchStaticSegmentGroup(group);
  return group;
}

/**
 * Composite 3D Urban Traffic Signal Light assembly grounded at y = 0 on the sidewalk curb
 * with an overhead cantilever arm + mid-pole secondary head facing oncoming runners (+Z).
 * The RED lamp stays continuously illuminated & glowing day and night (with dim unlit amber & green lenses).
 */
export function buildTrafficSignalGroup(
  assets: SharedAssets,
  textures: ProceduralTextures,
  side: -1 | 1,
): THREE.Group {
  const group = new THREE.Group();
  const dir = -side; // Points inward toward the roadway centerline

  const poleMat = assets.steelMat;
  const housingMat = assets.darkTrimMat;
  const visorMat = assets.darkTrimMat;
  const backplateBorderMat = assets.hazardMat;
  const hazardYellowMat = assets.hazardMat;

  // Always-lit glowing RED signal lens + hot LED core + volumetric glow flare + subtle road red wash
  const redLensMat = new THREE.MeshStandardMaterial({
    color: 0xff2222,
    emissive: 0xff1010,
    emissiveIntensity: 4.8,
    roughness: 0.12,
    metalness: 0.05,
    toneMapped: false,
  });
  const redCoreMat = new THREE.MeshBasicMaterial({
    color: 0xff8a8a,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const redHaloMat = new THREE.MeshBasicMaterial({
    color: 0xff2424,
    map: assets.celestialGlowTex,
    transparent: true,
    opacity: 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const redPoolMat = new THREE.MeshBasicMaterial({
    color: 0xff1e1e,
    map: textures.lightPool,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });

  // Interactive Amber Caution lamp (off in normal red mode; flashes intensely in high-speed Tunnel Rush)
  const amberLensMat = new THREE.MeshStandardMaterial({
    color: 0xffb300,
    emissive: 0xff9800,
    emissiveIntensity: 0.14,
    roughness: 0.14,
    metalness: 0.08,
    toneMapped: false,
  });
  const amberCoreMat = new THREE.MeshBasicMaterial({
    color: 0xffe48a,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const amberHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffaa00,
    map: assets.celestialGlowTex,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const amberPoolMat = new THREE.MeshBasicMaterial({
    color: 0xffa800,
    map: textures.lightPool,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });

  // Unlit dim Green lens so active Red / flashing Amber stand out cleanly
  const greenOffMat = new THREE.MeshStandardMaterial({
    color: 0x072b1a,
    emissive: 0x021009,
    emissiveIntensity: 0.12,
    roughness: 0.18,
    metalness: 0.12,
  });

  group.userData.redLensMat = redLensMat;
  group.userData.redCoreMat = redCoreMat;
  group.userData.redHaloMat = redHaloMat;
  group.userData.redPoolMat = redPoolMat;
  group.userData.amberLensMat = amberLensMat;
  group.userData.amberCoreMat = amberCoreMat;
  group.userData.amberHaloMat = amberHaloMat;
  group.userData.amberPoolMat = amberPoolMat;

  // 1. Anchored Concrete Plinth, Bolted Steel Base Flange & Vertical Mast Pole
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.36, 0.62), assets.concreteMat);
  plinth.position.set(0, 0.18, 0);
  plinth.receiveShadow = true;

  const baseFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.12, 10), poleMat);
  baseFlange.position.set(0, 0.4, 0);
  const sigBoltGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.05, 6);
  for (const angle of [0.78, 2.35, 3.92, 5.49]) {
    const nut = new THREE.Mesh(sigBoltGeo, assets.alloyRimMat);
    nut.position.set(Math.cos(angle) * 0.21, 0.47, Math.sin(angle) * 0.21);
    group.add(nut);
  }

  const mastPole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.155, 5.75, 10), poleMat);
  mastPole.position.set(0, 3.26, 0);
  mastPole.castShadow = true;

  // High-visibility yellow-and-black roadside pole hazard bands
  const bandGeo = new THREE.CylinderGeometry(0.156, 0.158, 0.18, 10);
  const band1 = new THREE.Mesh(bandGeo, hazardYellowMat);
  band1.position.set(0, 0.96, 0);
  const band2 = new THREE.Mesh(bandGeo, hazardYellowMat);
  band2.position.set(0, 1.32, 0);

  // Roadside electrical signal controller box mounted on the sidewalk side
  const ctrlBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.72, 0.42), assets.steelMat);
  ctrlBox.position.set(side * 0.26, 1.55, 0);

  // 2. Overhead Cantilever Arm & Diagonal Gusset Brace (bottom clearance Y >= 4.95m)
  const armLength = 2.75;
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.105, armLength, 10), poleMat);
  arm.rotation.z = Math.PI / 2;
  arm.position.set(dir * (armLength * 0.5), 5.88, 0);
  arm.castShadow = true;

  const armEndCap = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), poleMat);
  armEndCap.position.set(dir * armLength, 5.88, 0);

  const gusset = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.28, 8), poleMat);
  gusset.position.set(dir * 0.56, 5.44, 0);
  gusset.rotation.z = dir * -0.82;

  const poleCap = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.12, 10), housingMat);
  poleCap.position.set(0, 6.16, 0);

  group.add(plinth, baseFlange, mastPole, band1, band2, ctrlBox, arm, armEndCap, gusset, poleCap);

  // Helper to build a realistic 3-aspect hooded traffic signal head facing +Z (toward oncoming player)
  const buildSignalHead = (scale: number): THREE.Group => {
    const head = new THREE.Group();

    const w = 0.68 * scale;
    const h = 1.58 * scale;
    const d = 0.44 * scale;

    // Outer safety-yellow backplate rim + matte charcoal backplate + main signal box
    const yellowRim = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.18 * scale, h + 0.18 * scale, 0.04 * scale),
      backplateBorderMat,
    );
    yellowRim.position.set(0, 0, -0.06 * scale);

    const backplate = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.11 * scale, h + 0.11 * scale, 0.06 * scale),
      housingMat,
    );
    backplate.position.set(0, 0, -0.04 * scale);

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), housingMat);
    body.castShadow = true;
    head.add(yellowRim, backplate, body);

    const lensRadius = 0.185 * scale;
    const lensGeo = new THREE.SphereGeometry(lensRadius, 16, 12);
    // theta centered at PI (-Z), which maps to +Y (top arch) after rotation.x = +PI/2
    const visorGeo = new THREE.CylinderGeometry(
      lensRadius * 1.18,
      lensRadius * 1.18,
      0.26 * scale,
      14,
      1,
      true,
      Math.PI * 0.38,
      Math.PI * 1.24,
    );
    const ringGeo = new THREE.TorusGeometry(lensRadius * 1.06, 0.025 * scale, 8, 16);

    const aspects: Array<{
      y: number;
      mat: THREE.MeshStandardMaterial;
      kind: 'red' | 'amber' | 'green';
    }> = [
      { y: 0.47 * scale, mat: redLensMat, kind: 'red' },
      { y: 0.0, mat: amberLensMat, kind: 'amber' },
      { y: -0.47 * scale, mat: greenOffMat, kind: 'green' },
    ];

    for (const aspect of aspects) {
      const bezel = new THREE.Mesh(ringGeo, housingMat);
      bezel.position.set(0, aspect.y, d * 0.5 + 0.005 * scale);

      const lens = new THREE.Mesh(lensGeo, aspect.mat);
      lens.scale.set(1, 1, 0.38);
      lens.position.set(0, aspect.y, d * 0.5 + 0.015 * scale);

      // Curved sun visor hood arching cleanly over the TOP half of each signal lens
      const visor = new THREE.Mesh(visorGeo, visorMat);
      visor.rotation.x = Math.PI / 2;
      visor.position.set(0, aspect.y + 0.01 * scale, d * 0.5 + 0.13 * scale);

      head.add(bezel, lens, visor);

      if (aspect.kind === 'red' || aspect.kind === 'amber') {
        const coreMat = aspect.kind === 'red' ? redCoreMat : amberCoreMat;
        const haloMat = aspect.kind === 'red' ? redHaloMat : amberHaloMat;

        const core = new THREE.Mesh(new THREE.CircleGeometry(lensRadius * 0.64, 14), coreMat);
        core.position.set(0, aspect.y, d * 0.5 + 0.088 * scale);

        const flare = new THREE.Mesh(
          new THREE.PlaneGeometry(1.75 * scale, 1.75 * scale),
          haloMat,
        );
        flare.position.set(0, aspect.y, d * 0.5 + 0.12 * scale);
        head.add(core, flare);
      }
    }

    return head;
  };

  // 3. Primary Overhead Traffic Signal Head mounted on cantilever arm (high visibility above road edge)
  const overheadHead = buildSignalHead(1.0);
  overheadHead.position.set(dir * 2.48, 5.72, 0.08);
  group.add(overheadHead);

  // 4. Secondary Eye-Level Signal Head bolted onto the vertical pole facing oncoming runner
  const sideHead = buildSignalHead(0.68);
  sideHead.position.set(dir * 0.36, 3.62, 0.12);
  const sideBracket = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.12), poleMat);
  sideBracket.position.set(dir * 0.18, 3.62, 0.05);
  group.add(sideHead, sideBracket);

  // 5. Road Edge & Curb Glow Reflection Pools (Red in normal mode; Amber in high-speed Tunnel Rush)
  const roadPoolRed = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), redPoolMat);
  roadPoolRed.rotation.x = -Math.PI / 2;
  roadPoolRed.position.set(dir * 1.55, 0.036, 0.35);
  const roadPoolAmber = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), amberPoolMat);
  roadPoolAmber.rotation.x = -Math.PI / 2;
  roadPoolAmber.position.set(dir * 1.55, 0.039, 0.35);
  group.add(roadPoolRed, roadPoolAmber);

  batchStaticSegmentGroup(group);
  return group;
}

/**
 * Composite 3D Roadside Blinking Yellow Hazard Warning Light Set flanking both metro track curbs
 * (4 beacons per segment at x = ±5.76, z = ±10.5). Activates in alternating high-visibility
 * yellow strobes whenever an obstacle cluster or narrowing tunnel section appears.
 */
export function buildHazardWarningLightGroup(
  assets: SharedAssets,
  textures: ProceduralTextures,
): THREE.Group {
  const group = new THREE.Group();

  const housingMat = assets.darkTrimMat;
  const stripeMat = assets.hazardMat;

  const makeStrobeMats = () => ({
    lens: new THREE.MeshStandardMaterial({
      color: 0x7c4e0e,
      emissive: 0xd98a00,
      emissiveIntensity: 0.08,
      roughness: 0.18,
      metalness: 0.12,
      toneMapped: false,
    }),
    halo: new THREE.MeshBasicMaterial({
      color: 0xffd000,
      map: assets.celestialGlowTex,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    pool: new THREE.MeshBasicMaterial({
      color: 0xffc300,
      map: textures.lightPool,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  });

  const phaseA = makeStrobeMats();
  const phaseB = makeStrobeMats();
  group.userData.hazardLensMatA = phaseA.lens;
  group.userData.hazardHaloMatA = phaseA.halo;
  group.userData.hazardPoolMatA = phaseA.pool;
  group.userData.hazardLensMatB = phaseB.lens;
  group.userData.hazardHaloMatB = phaseB.halo;
  group.userData.hazardPoolMatB = phaseB.pool;

  const baseGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.06, 10);
  const postGeo = new THREE.CylinderGeometry(0.065, 0.082, 0.78, 10);
  const stripeGeo = new THREE.CylinderGeometry(0.072, 0.074, 0.12, 10);
  const collarGeo = new THREE.CylinderGeometry(0.092, 0.086, 0.07, 10);
  const domeGeo = new THREE.CylinderGeometry(0.072, 0.082, 0.14, 12);
  const capGeo = new THREE.CylinderGeometry(0.076, 0.076, 0.03, 12);
  const flareGeo = new THREE.PlaneGeometry(1.15, 1.15);
  const poolGeo = new THREE.PlaneGeometry(2.6, 2.6);

  const placements: Array<{ x: number; z: number; useB: boolean }> = [
    { x: -6.32, z: -10.5, useB: false },
    { x: 6.32, z: -10.5, useB: true },
    { x: -6.32, z: 10.5, useB: true },
    { x: 6.32, z: 10.5, useB: false },
  ];

  for (const pos of placements) {
    const mats = pos.useB ? phaseB : phaseA;
    const beacon = new THREE.Group();
    beacon.position.set(pos.x, 0.16, pos.z);

    const base = new THREE.Mesh(baseGeo, housingMat);
    base.position.y = 0.03;
    const post = new THREE.Mesh(postGeo, housingMat);
    post.position.y = 0.42;
    const stripe = new THREE.Mesh(stripeGeo, stripeMat);
    stripe.position.y = 0.62;
    const collar = new THREE.Mesh(collarGeo, assets.steelMat);
    collar.position.y = 0.84;

    const dome = new THREE.Mesh(domeGeo, mats.lens);
    dome.position.y = 0.94;
    const cap = new THREE.Mesh(capGeo, housingMat);
    cap.position.y = 1.02;

    // Facing oncoming runner (+Z)
    const flare = new THREE.Mesh(flareGeo, mats.halo);
    flare.position.set(0, 0.94, 0.12);

    const pool = new THREE.Mesh(poolGeo, mats.pool);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(pos.x < 0 ? 1.05 : -1.05, 0.04, 0);

    beacon.add(base, post, stripe, collar, dome, cap, flare, pool);
    group.add(beacon);
  }

  batchStaticSegmentGroup(group);
  return group;
}

/**
 * Depth-based Volumetric Tunnel Fog curtains positioned across metro Neon Gate tunnel sections.
 * Uses a lightweight custom GLSL shader with view-space depth fade + drifting procedural mist
 * billows so tunnel fog thickens dramatically as the player enters high-speed Tunnel Rush zones
 * without harsh near-plane clipping or obscuring central obstacles.
 */
export function buildTunnelVolumetricFogGroup(): THREE.Group {
  const group = new THREE.Group();

  const fogMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0x0ea5e9) },
      uOpacity: { value: 0.16 },
      uRushDensity: { value: 0.5 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying float vViewDepth;
      void main() {
        vUv = uv;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewDepth = -mvPosition.z;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uRushDensity;
      varying vec2 vUv;
      varying float vViewDepth;

      void main() {
        // Depth-based volumetric fade: smoothly vanishes right before the camera & softens far away
        float nearFade = smoothstep(2.4, 15.0, vViewDepth);
        float farFade = smoothstep(105.0, 22.0, vViewDepth);
        float depthWeight = nearFade * farFade;

        // Soft arch cross-section mask: denser along tunnel walls/ceiling, clearer down the central sightline
        vec2 centered = (vUv - vec2(0.5, 0.42)) * vec2(2.0, 2.0);
        float edgeMask = smoothstep(1.08, 0.28, length(centered));
        float sideWallBoost = 0.52 + 0.48 * smoothstep(0.18, 0.88, abs(centered.x));
        float lowerMist = smoothstep(1.0, 0.05, vUv.y) * 0.55 + 0.45;

        // Animated drifting volumetric mist wisps
        float w1 = sin(vUv.x * 7.5 + uTime * 0.85) * cos(vUv.y * 5.2 - uTime * 0.55);
        float w2 = sin((vUv.x * 13.0 - vUv.y * 9.0) + uTime * 1.35);
        float wisp = clamp(0.55 + 0.28 * w1 + 0.17 * w2, 0.15, 1.0);

        float density = depthWeight * edgeMask * sideWallBoost * lowerMist * wisp * uRushDensity;
        float alpha = clamp(density * uOpacity, 0.0, 0.48);
        gl_FragColor = vec4(uColor * (0.85 + 0.35 * wisp) * alpha, alpha);
      }
    `,
  });

  group.userData.fogMat = fogMat;

  // 3 depth-staggered volumetric mist slices spanning the metro tunnel cross-section
  const sliceGeo = new THREE.PlaneGeometry(12.2, 7.6);
  for (const sz of [-5.8, 0.0, 5.8]) {
    const slice = new THREE.Mesh(sliceGeo, fogMat);
    slice.position.set(0, 3.85, sz);
    group.add(slice);
  }

  return group;
}

/**
 * Warm Volumetric Sunlight Rays (God-Rays) slanting diagonally between skyscrapers
 * Lightweight additive gradient shader planes with zero per-frame allocations.
 */
export function buildVolumetricSunRaysGroup(): THREE.Group {
  const group = new THREE.Group();

  const rayMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(0xeef6ff) },
      uOpacity: { value: 0.16 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        // Soft vertical & horizontal beam falloff for realistic sun-shaft scattering
        float horiz = sin(clamp(vUv.x, 0.0, 1.0) * 3.14159265);
        horiz = pow(horiz, 2.2);
        float vert = smoothstep(0.0, 0.24, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
        float alpha = horiz * vert * uOpacity;
        gl_FragColor = vec4(uColor * alpha, alpha);
      }
    `,
  });

  const shaftSpecs = [
    { x: -7.5, y: 18, z: -26, w: 9.5, h: 42, rz: -0.38 },
    { x: 3.5, y: 20, z: -58, w: 12.0, h: 46, rz: -0.34 },
    { x: -4.0, y: 22, z: -96, w: 14.5, h: 52, rz: -0.36 },
    { x: 6.5, y: 24, z: -134, w: 16.0, h: 56, rz: -0.32 },
  ];
  for (const s of shaftSpecs) {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.h), rayMat);
    plane.position.set(s.x, s.y, s.z);
    plane.rotation.z = s.rz;
    plane.rotation.y = 0.18;
    group.add(plane);
  }

  group.userData.rayMat = rayMat;
  return group;
}

/**
 * Realistic street-level parked sedan / SUV tucked neatly beneath building storefronts
 * with sculpted cabin greenhouse, alloy wheels, rubber tires, side mirrors, headlights & taillights.
 */
export function buildRealisticParkedCar(
  assets: SharedAssets,
  seed: number,
  side: -1 | 1,
): THREE.Group {
  const car = new THREE.Group();
  const isSuv = Math.abs(seed) % 3 === 0;
  const paintPalette = [0x1e3a5f, 0xd6d3d1, 0x334155, 0x7f1d1d, 0x0f766e, 0x18181b, 0x92400e, 0xe2e8f0];
  const bodyColor = paintPalette[Math.abs(seed) % paintPalette.length];
  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyColor,
    roughness: 0.24,
    metalness: 0.62,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0b1628,
    roughness: 0.08,
    metalness: 0.85,
  });
  const tireMat = assets.darkTrimMat;
  const rimMat = assets.alloyRimMat;

  const w = isSuv ? 1.88 : 1.76;
  const l = isSuv ? 4.35 : 4.12;
  const lowerH = isSuv ? 0.68 : 0.56;
  const cabinH = isSuv ? 0.64 : 0.52;
  const cabinL = isSuv ? 2.55 : 2.05;

  const ao = new THREE.Mesh(assets.shadowGeo, assets.shadowMat);
  ao.rotation.x = -Math.PI / 2;
  ao.scale.set(w + 0.55, l + 0.55, 1);
  ao.position.y = 0.02;
  car.add(ao);

  const lower = new THREE.Mesh(new THREE.BoxGeometry(w, lowerH, l), bodyMat);
  lower.position.y = 0.34 + lowerH * 0.5;
  car.add(lower);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, cabinH, cabinL), glassMat);
  cabin.position.set(0, 0.34 + lowerH + cabinH * 0.44, isSuv ? -0.18 : -0.14);
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.82, 0.08, cabinL * 0.86), bodyMat);
  roofCap.position.set(0, 0.34 + lowerH + cabinH * 0.90, isSuv ? -0.18 : -0.14);
  car.add(cabin, roofCap);

  if (isSuv) {
    const railGeo = new THREE.BoxGeometry(0.05, 0.05, cabinL * 0.72);
    const railL = new THREE.Mesh(railGeo, rimMat);
    railL.position.set(-w * 0.36, 0.34 + lowerH + cabinH * 0.96, -0.18);
    const railR = new THREE.Mesh(railGeo, rimMat);
    railR.position.set(w * 0.36, 0.34 + lowerH + cabinH * 0.96, -0.18);
    car.add(railL, railR);
  }

  const mirrorGeo = new THREE.BoxGeometry(0.18, 0.10, 0.14);
  const mirL = new THREE.Mesh(mirrorGeo, bodyMat);
  mirL.position.set(-w * 0.49, 0.34 + lowerH + 0.10, 0.62);
  const mirR = new THREE.Mesh(mirrorGeo, bodyMat);
  mirR.position.set(w * 0.49, 0.34 + lowerH + 0.10, 0.62);
  car.add(mirL, mirR);

  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.25, 10);
  hubGeo.rotateZ(Math.PI / 2);
  for (const wx of [-w * 0.49, w * 0.49]) {
    for (const wz of [-l * 0.31, l * 0.31]) {
      const tire = new THREE.Mesh(wheelGeo, tireMat);
      tire.position.set(wx, 0.32, wz);
      const hub = new THREE.Mesh(hubGeo, rimMat);
      hub.position.set(wx, 0.32, wz);
      car.add(tire, hub);
    }
  }

  const lampGeo = new THREE.BoxGeometry(0.38, 0.12, 0.06);
  for (const lx of [-w * 0.34, w * 0.34]) {
    const hl = new THREE.Mesh(lampGeo, assets.headlightMat);
    hl.position.set(lx, 0.34 + lowerH * 0.56, l * 0.50 + 0.01);
    const tl = new THREE.Mesh(lampGeo, assets.taillightMat);
    tl.position.set(lx, 0.34 + lowerH * 0.62, -l * 0.50 - 0.01);
    car.add(hl, tl);
  }

  car.rotation.y = side === -1 ? 0 : Math.PI;
  return car;
}

/**
 * Manicured architectural concrete planter box with lush sculpted multi-tuft hedge beneath storefronts.
 */
export function buildStorefrontPlanterHedge(assets: SharedAssets, seed: number): THREE.Group {
  const grp = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.52, 2.75), assets.concreteMat);
  base.position.y = 0.26;
  const trim = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 2.82), assets.creamTrimMat);
  trim.position.y = 0.52;
  const soil = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.06, 2.60), assets.darkTrimMat);
  soil.position.y = 0.50;
  grp.add(base, trim, soil);

  const foliageColors = [0x1f5c34, 0x2a6e3f, 0x1d4f2c];
  const leafMat = new THREE.MeshStandardMaterial({
    color: foliageColors[Math.abs(seed) % foliageColors.length],
    roughness: 0.86,
    metalness: 0.02,
  });
  for (const hz of [-0.78, 0, 0.78]) {
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46 + ((seed + Math.abs(hz * 10)) % 2) * 0.05, 0), leafMat);
    bush.scale.set(0.82, 0.86, 1.08);
    bush.position.set(0, 0.82, hz);
    grp.add(bush);
  }
  return grp;
}

/**
 * Sleek urban EV smart parking meter / charger bollard beside kerbside parked cars.
 */
export function buildSmartParkingMeter(assets: SharedAssets, side: -1 | 1): THREE.Group {
  const grp = new THREE.Group();
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.10, 0.32), assets.darkTrimMat);
  plinth.position.y = 0.05;
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.28, 0.22), assets.steelMat);
  post.position.y = 0.70;
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.10, 0.26), assets.darkTrimMat);
  cap.position.y = 1.38;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.24), assets.neonEmeraldMat);
  screen.position.set(-side * 0.095, 1.04, 0);
  screen.rotation.y = -side * (Math.PI / 2);
  const ring = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.04, 0.24), assets.neonCyanMat);
  ring.position.y = 1.26;
  grp.add(plinth, post, cap, screen, ring);
  return grp;
}

/**
 * Realistic sculpted soaring bird (gull/hawk proportions) with tapered torso, head & beak,
 * fanned tail feathers, and two-segment articulated flapping inner/outer wings for natural soaring flight.
 */
export function buildRealisticBirdGroup(): {
  root: THREE.Group;
  innerWingL: THREE.Group;
  outerWingL: THREE.Group;
  innerWingR: THREE.Group;
  outerWingR: THREE.Group;
} {
  const root = new THREE.Group();
  const dorsalMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.72,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  const tipMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.78,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.80,
    metalness: 0.02,
  });

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), bellyMat);
  torso.scale.set(0.76, 0.62, 2.35);
  const backCap = new THREE.Mesh(new THREE.SphereGeometry(0.172, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), dorsalMat);
  backCap.scale.set(0.76, 0.62, 2.35);
  backCap.position.y = 0.015;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.105, 8, 6), dorsalMat);
  head.position.set(0, 0.045, 0.40);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.14, 5), tipMat);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.038, 0.52);

  const tailGeo = new THREE.BufferGeometry();
  tailGeo.setAttribute(
    'position',
    new THREE.BufferAttribute(
      new Float32Array([
        0, 0, -0.28,
        -0.22, 0.02, -0.72,
        0.22, 0.02, -0.72,
      ]),
      3,
    ),
  );
  tailGeo.computeVertexNormals();
  const tail = new THREE.Mesh(tailGeo, dorsalMat);
  root.add(torso, backCap, head, beak, tail);

  const innerGeo = new THREE.BufferGeometry();
  innerGeo.setAttribute(
    'position',
    new THREE.BufferAttribute(
      new Float32Array([
        0.0, 0.02, 0.18,
        0.62, 0.07, 0.11,
        0.0, 0.0, -0.18,
        0.62, 0.07, 0.11,
        0.62, 0.03, -0.14,
        0.0, 0.0, -0.18,
      ]),
      3,
    ),
  );
  innerGeo.computeVertexNormals();

  const outerGeo = new THREE.BufferGeometry();
  outerGeo.setAttribute(
    'position',
    new THREE.BufferAttribute(
      new Float32Array([
        0.0, 0.0, 0.11,
        0.82, 0.04, -0.14,
        0.0, -0.02, -0.14,
      ]),
      3,
    ),
  );
  outerGeo.computeVertexNormals();

  const innerWingR = new THREE.Group();
  innerWingR.position.set(0.08, 0.04, 0.02);
  innerWingR.add(new THREE.Mesh(innerGeo, dorsalMat));
  const outerWingR = new THREE.Group();
  outerWingR.position.set(0.60, 0.05, 0.0);
  outerWingR.add(new THREE.Mesh(outerGeo, tipMat));
  innerWingR.add(outerWingR);

  const innerWingL = new THREE.Group();
  innerWingL.position.set(-0.08, 0.04, 0.02);
  const innerMeshL = new THREE.Mesh(innerGeo, dorsalMat);
  innerMeshL.scale.x = -1;
  innerWingL.add(innerMeshL);
  const outerWingL = new THREE.Group();
  outerWingL.position.set(-0.60, 0.05, 0.0);
  const outerMeshL = new THREE.Mesh(outerGeo, tipMat);
  outerMeshL.scale.x = -1;
  outerWingL.add(outerMeshL);
  innerWingL.add(outerWingL);

  root.add(innerWingL, innerWingR);
  return { root, innerWingL, outerWingL, innerWingR, outerWingR };
}



