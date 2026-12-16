import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { ProceduralTextures } from './textures';
import type { HoverboardTrailConfig, PowerUpType } from './types';

export interface SharedAssets {
  busBodyMat: THREE.MeshStandardMaterial;
  busRoofMat: THREE.MeshStandardMaterial;
  roadMat: THREE.MeshStandardMaterial;
  carPaintMats: THREE.MeshStandardMaterial[];
  hoverCarPaintMats: THREE.MeshStandardMaterial[];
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
  concreteTowerMat: THREE.MeshStandardMaterial;
  classicBuildingMats: THREE.MeshStandardMaterial[];
  classicAwningMats: THREE.MeshStandardMaterial[];
  flowerBloomMats: THREE.MeshStandardMaterial[];
  terracottaMat: THREE.MeshStandardMaterial;
  creamTrimMat: THREE.MeshStandardMaterial;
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
  hoverCarBodyGeo: THREE.ExtrudeGeometry;
  bikeBodyGeo: THREE.ExtrudeGeometry;
}

function createModernCarBodyGeometry(): THREE.ExtrudeGeometry {
  // Side-view realistic sports sedan / coupe silhouette with genuine carved wheel-arch cutouts (X = length, Y = height)
  // After rotateY(+PI/2), local -X maps to oncoming +Z (front nose toward the player)
  const shape = new THREE.Shape();
  shape.moveTo(-2.24, 0.30); // front splitter lip
  shape.lineTo(-2.26, 0.56); // front bumper fascia
  shape.lineTo(-2.10, 0.80); // nose crest
  shape.lineTo(-1.00, 0.94); // sculpted hood to windshield cowl
  shape.lineTo(-0.34, 1.44); // raked A-pillar / windshield header
  shape.lineTo(0.74, 1.44); // sleek roofline
  shape.lineTo(1.56, 1.04); // fastback C-pillar / rear glass
  shape.lineTo(2.14, 0.96); // sculpted rear trunk lip
  shape.lineTo(2.24, 0.44); // rear bumper
  shape.lineTo(2.10, 0.30); // rear diffuser exit

  // Rear wheel-arch cutout (centered around X = +1.34 -> Z = -1.34)
  shape.lineTo(1.78, 0.30);
  shape.absarc(1.34, 0.35, 0.44, 0.08, Math.PI - 0.08, false);
  shape.lineTo(0.90, 0.30);

  // Rocker panel / side sill between axles
  shape.lineTo(-0.92, 0.30);

  // Front wheel-arch cutout (centered around X = -1.36 -> Z = +1.36)
  shape.absarc(-1.36, 0.35, 0.44, 0.08, Math.PI - 0.08, false);
  shape.lineTo(-1.80, 0.30);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.66,
    bevelEnabled: true,
    bevelSize: 0.08,
    bevelThickness: 0.08,
    bevelSegments: 3,
  });
  // Center along Z then rotate +90 deg Y so aerodynamic hood/nose face oncoming +Z toward the runner
  geo.translate(0, 0, -0.83);
  geo.rotateY(Math.PI / 2);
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
  // Aggressive sculpted sportbike / cyber-cycle silhouette (X = length, Y = height)
  const shape = new THREE.Shape();
  shape.moveTo(-1.38, 0.56); // sharp front nose cowl
  shape.lineTo(-1.26, 0.88); // front headlight fairing
  shape.lineTo(-0.56, 1.06); // fuel tank crown
  shape.lineTo(0.14, 0.82); // dipped rider saddle
  shape.lineTo(0.86, 1.04); // upswept cyber tail cowl
  shape.lineTo(1.36, 0.96); // rear spoiler wingtip
  shape.lineTo(1.18, 0.58); // rear diffuser undertray
  shape.lineTo(0.32, 0.36); // belly pan
  shape.lineTo(-0.92, 0.38); // lower aero chin
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.52,
    bevelEnabled: true,
    bevelSize: 0.055,
    bevelThickness: 0.055,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.26);
  geo.rotateY(Math.PI / 2);
  return geo;
}

export function createSharedAssets(textures: ProceduralTextures): SharedAssets {
  // Authentic Real-World Showroom Automotive Metallic & Clearcoat Paints
  const carPaintColors = [
    0x121822, // Obsidian Black Metallic
    0xdce3ec, // Pearl Glacier White
    0x8f1826, // Deep Metallic Crimson
    0x4a5565, // Graphite Slate Grey
    0x142c4c, // Midnight Navy Metallic
    0x9ba6b4, // Brushed Titanium Silver
    0x27303c, // Charcoal Gunmetal
    0x6e4a32, // Deep Espresso Bronze
  ];
  const carPaintMats = carPaintColors.map(
    (hex) =>
      new THREE.MeshPhysicalMaterial({
        color: hex,
        roughness: 0.16,
        metalness: 0.86,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        reflectivity: 0.96,
        envMapIntensity: 1.82,
      }),
  );

  // Ultra-HD clearcoat aerospace & hypercar metallic finishes for realistic eVTOL flying cars
  const hoverCarColors = [
    0x1d2430, // Obsidian Carbon Metallic
    0x7c8796, // Brushed Aerospace Titanium
    0x273447, // Midnight Slate Blue
    0x3a4350, // Gunmetal Graphite
    0x9ba4b0, // Liquid Mercury Silver
    0x2c2420, // Stealth Espresso Bronze
  ];
  const hoverCarPaintMats = hoverCarColors.map(
    (hex) =>
      new THREE.MeshPhysicalMaterial({
        color: hex,
        roughness: 0.14,
        metalness: 0.90,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        reflectivity: 0.96,
        envMapIntensity: 1.88,
      }),
  );

  // Photorealistic Metropolitan Architectural Stone, Slate & Limestone Facades (zero cartoon pastel blocks)
  const classicBuildingHexes = [0x58616e, 0x787169, 0x4b5463, 0x676f7a, 0x735e54, 0x5c6670];
  const classicBuildingMats = classicBuildingHexes.map(
    (hex) =>
      new THREE.MeshStandardMaterial({
        color: hex,
        map: textures.buildingConcrete,
        bumpMap: textures.buildingConcreteBump,
        bumpScale: 0.32,
        roughnessMap: textures.buildingConcreteRoughness,
        emissive: 0xffe4b5,
        emissiveMap: textures.buildingConcrete,
        emissiveIntensity: 0.09,
        roughness: 0.80,
        metalness: 0.15,
        envMapIntensity: 1.24,
      }),
  );

  const classicAwningMats = [0x3b2f32, 0x22364a, 0x283d35, 0x4d3b2a].map(
    (hex) =>
      new THREE.MeshStandardMaterial({
        color: hex,
        map: textures.classicAwning,
        roughness: 0.82,
        metalness: 0.03,
      }),
  );

  const flowerBloomMats = [0x7d2938, 0xa17624, 0x5e446b, 0x8a4b32].map(
    (hex) =>
      new THREE.MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: 0.01,
        roughness: 0.78,
        metalness: 0.02,
      }),
  );

  return {
    busBodyMat: new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: textures.busSide,
      roughness: 0.22,
      metalness: 0.56,
      clearcoat: 0.85,
      clearcoatRoughness: 0.08,
      reflectivity: 0.92,
      envMapIntensity: 1.52,
    }),
    busRoofMat: new THREE.MeshStandardMaterial({
      color: 0xbac4d0,
      roughness: 0.44,
      metalness: 0.34,
      envMapIntensity: 1.12,
    }),
    roadMat: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.roadAlbedo,
      bumpMap: textures.roadBump,
      bumpScale: 0.44,
      roughnessMap: textures.roadRoughness,
      roughness: 0.76,
      metalness: 0.06,
      envMapIntensity: 0.78,
    }),
    carPaintMats,
    hoverCarPaintMats,
    carGlassMat: new THREE.MeshPhysicalMaterial({
      color: 0x050c18,
      roughness: 0.03,
      metalness: 0.94,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 2.25,
    }),
    carGrilleMat: new THREE.MeshStandardMaterial({
      color: 0x0c1322,
      roughness: 0.58,
      metalness: 0.48,
    }),
    carbonFiberMat: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.carbonWeave,
      roughness: 0.22,
      metalness: 0.55,
      envMapIntensity: 1.48,
    }),
    licensePlateMat: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.licensePlate,
      emissive: 0xe2e8f0,
      emissiveMap: textures.licensePlate,
      emissiveIntensity: 0.14,
      roughness: 0.24,
      metalness: 0.45,
    }),
    brakeCaliperMat: new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.24,
      metalness: 0.68,
      envMapIntensity: 1.3,
    }),
    tireRubberMat: new THREE.MeshStandardMaterial({
      color: 0x13161c,
      roughness: 0.86,
      metalness: 0.06,
    }),
    alloyRimMat: new THREE.MeshStandardMaterial({
      color: 0xedf4fc,
      roughness: 0.11,
      metalness: 0.97,
      envMapIntensity: 1.95,
    }),
    headlightMat: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfff8e1,
      emissiveIntensity: 2.2,
      roughness: 0.1,
    }),
    taillightMat: new THREE.MeshStandardMaterial({
      color: 0xff2238,
      emissive: 0xff1a35,
      emissiveIntensity: 2.0,
      roughness: 0.14,
    }),
    bogieMat: new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.85,
      metalness: 0.3,
    }),
    concreteMat: new THREE.MeshStandardMaterial({
      color: 0x7c838e,
      roughness: 0.88,
      metalness: 0.04,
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
      color: 0x1e242e,
      roughness: 0.58,
      metalness: 0.44,
    }),
    hazardMat: new THREE.MeshStandardMaterial({
      color: 0xdce2ea,
      map: textures.hazardStripe,
      emissive: 0xd99b26,
      emissiveMap: textures.hazardStripe,
      emissiveIntensity: 0.05,
      roughness: 0.46,
      metalness: 0.22,
      envMapIntensity: 0.85,
    }),
    steelMat: new THREE.MeshStandardMaterial({
      color: 0x8d99a8,
      roughness: 0.32,
      metalness: 0.86,
      envMapIntensity: 1.25,
    }),
    neonCyanMat: new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.65,
      roughness: 0.24,
      metalness: 0.2,
    }),
    neonAmberMat: new THREE.MeshStandardMaterial({
      color: 0xe89b2d,
      emissive: 0xd97706,
      emissiveIntensity: 0.72,
      roughness: 0.24,
      metalness: 0.2,
    }),
    neonMagentaMat: new THREE.MeshStandardMaterial({
      color: 0xd94b64,
      emissive: 0xbe123c,
      emissiveIntensity: 0.62,
      roughness: 0.26,
      metalness: 0.2,
    }),
    neonEmeraldMat: new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.62,
      roughness: 0.24,
      metalness: 0.2,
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
      color: 0xf5cc4d,
      emissive: 0x8a5400,
      emissiveIntensity: 0.14,
      roughness: 0.16,
      metalness: 0.96,
      envMapIntensity: 2.0,
    }),
    coinCoreMat: new THREE.MeshStandardMaterial({
      color: 0xdba518,
      emissive: 0x6b3d00,
      emissiveIntensity: 0.1,
      roughness: 0.26,
      metalness: 0.94,
      envMapIntensity: 1.85,
    }),
    glassTowerMat: new THREE.MeshStandardMaterial({
      color: 0x9cb4cc,
      map: textures.buildingGlass,
      bumpMap: textures.buildingGlassBump,
      bumpScale: 0.28,
      roughnessMap: textures.buildingGlassRoughness,
      emissive: 0xfff0d4,
      emissiveMap: textures.buildingGlass,
      emissiveIntensity: 0.26,
      roughness: 0.12,
      metalness: 0.92,
      envMapIntensity: 2.05,
    }),
    concreteTowerMat: new THREE.MeshStandardMaterial({
      color: 0xb0bac6,
      map: textures.buildingConcrete,
      bumpMap: textures.buildingConcreteBump,
      bumpScale: 0.34,
      roughnessMap: textures.buildingConcreteRoughness,
      emissive: 0xffe8ba,
      emissiveMap: textures.buildingConcrete,
      emissiveIntensity: 0.08,
      roughness: 0.84,
      metalness: 0.12,
      envMapIntensity: 0.95,
    }),
    classicBuildingMats,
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
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.68,
      roughness: 0.22,
      metalness: 0.35,
    }),
    terracottaMat: new THREE.MeshStandardMaterial({
      color: 0x525965,
      roughness: 0.86,
      metalness: 0.08,
    }),
    creamTrimMat: new THREE.MeshStandardMaterial({
      color: 0x767c85,
      roughness: 0.78,
      metalness: 0.1,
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
    // HD Aerospace Satin-PVD Brushed Titanium Cyber-Mecha Armor Plating (fast single-BRDF MeshStandardMaterial)
    robotArmorMat: new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      map: textures.robotArmorAlbedo,
      bumpMap: textures.robotArmorBump,
      bumpScale: 0.028,
      roughness: 0.24,
      metalness: 0.86,
      envMapIntensity: 1.08,
    }),
    // Matte Gunmetal Carbon-Fiber Inner Exo-Chassis (strong >= 0.40 roughness contrast against satin titanium)
    robotFrameMat: new THREE.MeshStandardMaterial({
      color: 0x111620,
      bumpMap: textures.robotArmorBump,
      bumpScale: 0.009,
      roughness: 0.68,
      metalness: 0.42,
    }),
    // Mirror-Brushed Aerospace Chrome Actuator Steel
    robotChromeMat: new THREE.MeshStandardMaterial({
      color: 0xd8e0ea,
      roughness: 0.11,
      metalness: 0.96,
      envMapIntensity: 1.38,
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
      // 0: Natural Urban Oak & Deep Botanical Cedar
      {
        base: new THREE.MeshStandardMaterial({
          color: 0x1e3a28,
          map: textures.foliageAlbedo,
          bumpMap: textures.foliageBump,
          bumpScale: 0.055,
          roughness: 0.84,
          metalness: 0.02,
        }),
        highlight: new THREE.MeshStandardMaterial({
          color: 0x33593d,
          map: textures.foliageAlbedo,
          bumpMap: textures.foliageBump,
          bumpScale: 0.055,
          roughness: 0.78,
          metalness: 0.02,
        }),
      },
      // 1: Dusk Architectural Cherry Blossom (natural muted rose-plum, zero candy neon)
      {
        base: new THREE.MeshStandardMaterial({
          color: 0x5c3448,
          map: textures.foliageAlbedo,
          bumpMap: textures.foliageBump,
          bumpScale: 0.055,
          roughness: 0.82,
          metalness: 0.02,
        }),
        highlight: new THREE.MeshStandardMaterial({
          color: 0x85536b,
          map: textures.foliageAlbedo,
          bumpMap: textures.foliageBump,
          bumpScale: 0.055,
          roughness: 0.76,
          metalness: 0.02,
        }),
      },
      // 2: Weathered Autumn Copper Maple
      {
        base: new THREE.MeshStandardMaterial({
          color: 0x6b3a1f,
          map: textures.foliageAlbedo,
          bumpMap: textures.foliageBump,
          bumpScale: 0.055,
          roughness: 0.84,
          metalness: 0.02,
        }),
        highlight: new THREE.MeshStandardMaterial({
          color: 0x96592b,
          map: textures.foliageAlbedo,
          bumpMap: textures.foliageBump,
          bumpScale: 0.055,
          roughness: 0.78,
          metalness: 0.02,
        }),
      },
      // 3: Deep Evergreen Cypress Pine
      {
        base: new THREE.MeshStandardMaterial({
          color: 0x1a3329,
          map: textures.foliageAlbedo,
          bumpMap: textures.foliageBump,
          bumpScale: 0.055,
          roughness: 0.84,
          metalness: 0.02,
        }),
        highlight: new THREE.MeshStandardMaterial({
          color: 0x2c4e3f,
          map: textures.foliageAlbedo,
          bumpMap: textures.foliageBump,
          bumpScale: 0.055,
          roughness: 0.78,
          metalness: 0.02,
        }),
      },
    ],
    cloudMat: new THREE.MeshStandardMaterial({
      color: 0xf4f7fb,
      emissive: 0xdce7f3,
      emissiveIntensity: 0.22,
      roughness: 0.98,
      metalness: 0.0,
      transparent: false,
      depthWrite: true,
    }),
    cloudShadowMat: new THREE.MeshStandardMaterial({
      color: 0xc2d1e1,
      emissive: 0x99aec4,
      emissiveIntensity: 0.16,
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
    copperCoilMat: new THREE.MeshStandardMaterial({
      color: 0xb46924,
      emissive: 0x5c2b0a,
      emissiveIntensity: 0.28,
      roughness: 0.28,
      metalness: 0.88,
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
    coinRimGeo: new THREE.TorusGeometry(0.36, 0.085, 8, 18),
    coinDiscGeo: new THREE.CylinderGeometry(0.32, 0.32, 0.075, 14),
    coinEmblemGeo: new THREE.OctahedronGeometry(0.17, 0),
    coinMetalGeo: (() => {
      const rawRim = new THREE.TorusGeometry(0.36, 0.085, 8, 18);
      const rim = rawRim.index ? rawRim.toNonIndexed() : rawRim;
      const rawEmb = new THREE.OctahedronGeometry(0.17, 0);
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

  // Brushed champagne titanium-gold fasteners, joint collars & precision mechanical locks
  const brassAccentMat = new THREE.MeshStandardMaterial({
    color: 0xc89b44,
    roughness: 0.18,
    metalness: 0.94,
    envMapIntensity: 1.35,
  });
  // Deep PVD-anodized crimson titanium secondary aero armor plates (realistic metallic alloy, zero plastic neon)
  const crimsonArmorAccentMat = new THREE.MeshStandardMaterial({
    color: 0x9e1b32,
    roughness: 0.2,
    metalness: 0.9,
    envMapIntensity: 1.3,
  });
  // Anodized aerospace cobalt-indigo dorsal inlay accent
  const violetPlasmaAccentMat = new THREE.MeshStandardMaterial({
    color: 0x3b68c4,
    emissive: 0x1d4ed8,
    emissiveIntensity: 0.45,
    roughness: 0.24,
    metalness: 0.86,
  });
  const gripRubberMat = new THREE.MeshStandardMaterial({
    color: 0x12161e,
    roughness: 0.88,
    metalness: 0.08,
  });
  const subtleCyanLedMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.25,
    roughness: 0.18,
    metalness: 0.25,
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

    // HD dorsal anodized crimson/gold armor bezel + dual-tone luminous cyan & violet plasma reactor core
    const dorsalInlay = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.0055, 0.044),
      crimsonArmorAccentMat,
    );
    dorsalInlay.position.set(0, 0.017, -0.039);
    const dorsalBezel = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.0035, 0.034),
      brassAccentMat,
    );
    dorsalBezel.position.set(0, 0.0196, -0.039);
    const handStatusBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.026, 0.004, 0.009),
      subtleCyanLedMat,
    );
    handStatusBar.position.set(0, 0.0218, -0.039);
    const handSecondaryBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, 0.0034, 0.0048),
      violetPlasmaAccentMat,
    );
    handSecondaryBar.position.set(0, 0.0214, -0.053);

    // Precision brushed-chrome knuckle bridge axle + anodized crimson knuckle bumper + luminous LED strip + 24K gold end caps
    const knuckleBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0098, 0.0098, 0.075, 14),
      assets.robotChromeMat,
    );
    knuckleBar.rotation.z = Math.PI / 2;
    knuckleBar.position.set(0, 0.0045, -0.072);
    const knuckleGuard = new THREE.Mesh(
      new THREE.BoxGeometry(0.068, 0.006, 0.011),
      crimsonArmorAccentMat,
    );
    knuckleGuard.position.set(0, 0.0125, -0.071);
    const knuckleLedBridge = new THREE.Mesh(
      new THREE.BoxGeometry(0.062, 0.0038, 0.0048),
      subtleCyanLedMat,
    );
    knuckleLedBridge.position.set(0, 0.016, -0.071);
    const knuckleCapGeo = new THREE.CylinderGeometry(0.0082, 0.0082, 0.007, 10);
    knuckleCapGeo.rotateZ(Math.PI / 2);
    for (const bx of [-0.0385, 0.0385]) {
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

  // Sculpted matte rubber tire carcass
  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 18);
  tireGeo.rotateZ(Math.PI / 2);
  const tire = new THREE.Mesh(tireGeo, assets.tireRubberMat);
  tire.castShadow = false;
  wheel.add(tire);

  // Subtle tread-block ridges around outer tire circumference so rolling motion reads cleanly from front & 3/4 views
  const treadCount = 8;
  const treadGeo = new THREE.BoxGeometry(width * 0.92, radius * 0.075, radius * 0.12);
  for (let i = 0; i < treadCount; i++) {
    const angle = (i / treadCount) * Math.PI * 2;
    const lug = new THREE.Mesh(treadGeo, assets.darkTrimMat);
    lug.position.set(0, Math.cos(angle) * (radius - 0.004), Math.sin(angle) * (radius - 0.004));
    lug.rotation.x = angle;
    wheel.add(lug);
  }

  // Deep dark inner wheel barrel / brake cavity for authentic automotive rim contrast
  const barrelGeo = new THREE.CylinderGeometry(radius * 0.68, radius * 0.68, width + 0.012, 16);
  barrelGeo.rotateZ(Math.PI / 2);
  const barrel = new THREE.Mesh(barrelGeo, assets.carGrilleMat);
  wheel.add(barrel);

  // Ventilated machined metallic brake rotor disc + anodized crimson performance brake caliper inside rim
  const rotorGeo = new THREE.CylinderGeometry(radius * 0.51, radius * 0.51, width * 0.74, 16);
  rotorGeo.rotateZ(Math.PI / 2);
  const rotor = new THREE.Mesh(rotorGeo, assets.alloyRimMat);
  const caliperGeo = new THREE.BoxGeometry(width * 0.88, radius * 0.25, radius * 0.18);
  const caliper = new THREE.Mesh(caliperGeo, assets.brakeCaliperMat);
  caliper.position.set(0, radius * 0.22, -radius * 0.36);
  caliper.rotation.x = 0.52;
  wheel.add(rotor, caliper);

  // Machined metallic outer rim lip rings on both wheel faces
  const lipGeo = new THREE.TorusGeometry(radius * 0.66, radius * 0.048, 8, 20);
  lipGeo.rotateY(Math.PI / 2);
  const lipL = new THREE.Mesh(lipGeo, assets.alloyRimMat);
  lipL.position.x = -width * 0.49;
  const lipR = new THREE.Mesh(lipGeo, assets.alloyRimMat);
  lipR.position.x = width * 0.49;
  wheel.add(lipL, lipR);

  // Deep-dish 5-twin-spoke forged alloy Y-star wheel (sharp showroom silhouette at any speed)
  const spokeCount = 5;
  const twinSpokeGeo = new THREE.BoxGeometry(width + 0.028, radius * 0.56, radius * 0.052);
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
  const hubGeo = new THREE.CylinderGeometry(radius * 0.21, radius * 0.21, width + 0.036, 12);
  hubGeo.rotateZ(Math.PI / 2);
  const hub = new THREE.Mesh(hubGeo, assets.alloyRimMat);
  const capGeo = new THREE.CylinderGeometry(radius * 0.105, radius * 0.105, width + 0.048, 10);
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
export function buildModernCarGroup(assets: SharedAssets, variant: number): THREE.Group {
  const group = new THREE.Group();
  const carStyle = Math.abs(variant) % 3;
  const isBmwLook = carStyle === 0;
  const isSuvLook = carStyle === 2;
  const paintMat = assets.carPaintMats[Math.abs(variant) % assets.carPaintMats.length];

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

  // Dark matte wheel-well inner liners + sculpted fender flare lips around all 4 carved arches
  const linerGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.34, 14, 1, false, 0, Math.PI);
  linerGeo.rotateZ(Math.PI / 2);
  const archFlareGeo = new THREE.TorusGeometry(0.445, isSuvLook ? 0.048 : 0.032, 6, 14, Math.PI);
  archFlareGeo.rotateY(Math.PI / 2);
  for (const side of [-1, 1] as const) {
    for (const wz of [1.36, -1.34]) {
      const liner = new THREE.Mesh(linerGeo, assets.carGrilleMat);
      liner.position.set(side * 0.78, 0.36, wz);
      const archFlare = new THREE.Mesh(archFlareGeo, assets.darkTrimMat);
      archFlare.position.set(side * (isSuvLook ? 0.925 : 0.915), 0.35, wz);
      chassis.add(liner, archFlare);
    }

    // Forged carbon-fiber / rugged lower side aero skirt, chrome DLO window trim, amber fender marker & flush handles
    const sideSkirt = new THREE.Mesh(
      new THREE.BoxGeometry(isSuvLook ? 0.13 : 0.11, isSuvLook ? 0.15 : 0.11, 1.72),
      isSuvLook ? assets.darkTrimMat : assets.carbonFiberMat,
    );
    sideSkirt.position.set(side * 0.91, 0.32, 0.0);
    const sideSkirtTrim = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.024, 1.66), assets.alloyRimMat);
    sideSkirtTrim.position.set(side * 0.96, 0.31, 0.0);
    const fenderVent = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.18), assets.carbonFiberMat);
    fenderVent.position.set(side * 0.915, 0.69, 0.84);
    const sideMarker = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.038, 0.12), assets.neonAmberMat);
    sideMarker.position.set(side * 0.922, 0.56, 1.78);
    const doorHandleF = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.035, 0.18), assets.alloyRimMat);
    doorHandleF.position.set(side * 0.92, 0.91, 0.22);
    const doorHandleR = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.035, 0.18), assets.alloyRimMat);
    doorHandleR.position.set(side * 0.92, 0.92, -0.58);
    // Sculpted side body-line crease & dark shadow sill molding so doors catch crisp specular highlights
    const doorCrease = new THREE.Mesh(
      new THREE.BoxGeometry(0.028, 0.036, 1.58),
      paintMat,
    );
    doorCrease.position.set(side * 0.918, 0.80, -0.14);
    const doorShadowGap = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, 0.018, 1.46),
      assets.carGrilleMat,
    );
    doorShadowGap.position.set(side * 0.914, 0.44, -0.12);
    // Gloss-black A/B/C-pillar trims + bright chrome DLO window surround upper/lower moldings
    const aPillarTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.045, isSuvLook ? 0.56 : 0.48, 0.065),
      assets.carGrilleMat,
    );
    aPillarTrim.position.set(side * 0.80, isSuvLook ? 1.32 : 1.22, 0.67);
    aPillarTrim.rotation.x = isSuvLook ? -0.74 : -0.88;
    const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.05, isSuvLook ? 0.48 : 0.36, 0.10), assets.carGrilleMat);
    bPillar.position.set(side * 0.90, isSuvLook ? 1.29 : 1.21, -0.22);
    const dloLower = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.022, isSuvLook ? 1.92 : 1.48), assets.alloyRimMat);
    dloLower.position.set(side * 0.912, 1.035, isSuvLook ? -0.44 : -0.22);
    const dloUpper = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.022, isSuvLook ? 1.82 : 1.32), assets.alloyRimMat);
    dloUpper.position.set(side * 0.83, isSuvLook ? 1.56 : 1.39, isSuvLook ? -0.46 : -0.22);
    const roofRail = new THREE.Mesh(
      new THREE.BoxGeometry(isSuvLook ? 0.055 : 0.045, isSuvLook ? 0.055 : 0.03, isSuvLook ? 1.96 : 1.26),
      assets.alloyRimMat,
    );
    roofRail.position.set(side * 0.72, isSuvLook ? 1.76 : 1.515, isSuvLook ? -0.52 : -0.22);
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
      dloLower,
      dloUpper,
      roofRail,
    );
  }

  // 2. Front sloped tinted windshield with top ceramic frit sunband, wipers, rear-view mirror, steering wheel, sport seats & cockpit HUD strip
  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(1.48, isSuvLook ? 0.64 : 0.56, 0.07),
    assets.carGlassMat,
  );
  windshield.position.set(0, isSuvLook ? 1.32 : 1.22, isSuvLook ? 0.68 : 0.67);
  windshield.rotation.x = isSuvLook ? -0.74 : -0.88;
  const sunStrip = new THREE.Mesh(
    new THREE.BoxGeometry(1.42, 0.09, 0.078),
    assets.carGrilleMat,
  );
  sunStrip.position.set(0, isSuvLook ? 1.50 : 1.38, isSuvLook ? 0.48 : 0.45);
  sunStrip.rotation.x = isSuvLook ? -0.74 : -0.88;
  const dashCowl = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.14, 0.42), assets.carGrilleMat);
  dashCowl.position.set(0, 1.03, 0.48);
  const dashScreen = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.065, 0.04), assets.carGlassMat);
  dashScreen.position.set(0.08, 1.11, 0.58);
  const steeringWheel = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.02, 6, 12), assets.darkTrimMat);
  steeringWheel.position.set(-0.36, 1.13, 0.42);
  steeringWheel.rotation.x = 0.35;
  const rearViewMirror = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.055, 0.05), assets.carGrilleMat);
  rearViewMirror.position.set(0, isSuvLook ? 1.48 : 1.37, 0.52);
  chassis.add(sunStrip);
  const wiperGeo = new THREE.BoxGeometry(0.46, 0.022, 0.024);
  const wiperL = new THREE.Mesh(wiperGeo, assets.darkTrimMat);
  wiperL.position.set(-0.28, 1.02, 0.89);
  wiperL.rotation.set(-0.32, 0.08, 0.16);
  const wiperR = new THREE.Mesh(wiperGeo, assets.darkTrimMat);
  wiperR.position.set(0.26, 1.02, 0.89);
  wiperR.rotation.set(-0.32, -0.05, 0.14);
  const hoodVentGeo = new THREE.BoxGeometry(0.26, 0.026, 0.24);
  const hoodVentL = new THREE.Mesh(hoodVentGeo, assets.carGrilleMat);
  hoodVentL.position.set(-0.42, 0.895, 1.54);
  hoodVentL.rotation.x = 0.11;
  const hoodVentR = new THREE.Mesh(hoodVentGeo, assets.carGrilleMat);
  hoodVentR.position.set(0.42, 0.895, 1.54);
  hoodVentR.rotation.x = 0.11;
  const seatBackGeo = new THREE.BoxGeometry(0.32, 0.34, 0.10);
  const seatBackL = new THREE.Mesh(seatBackGeo, assets.darkTrimMat);
  seatBackL.position.set(-0.36, 1.12, 0.02);
  const seatBackR = new THREE.Mesh(seatBackGeo, assets.darkTrimMat);
  seatBackR.position.set(0.36, 1.12, 0.02);
  const headrestGeo = new THREE.BoxGeometry(0.22, 0.16, 0.10);
  const headrestL = new THREE.Mesh(headrestGeo, assets.carGrilleMat);
  headrestL.position.set(-0.36, 1.32, 0.01);
  const headrestR = new THREE.Mesh(headrestGeo, assets.carGrilleMat);
  headrestR.position.set(0.36, 1.32, 0.01);
  chassis.add(
    windshield,
    dashCowl,
    dashScreen,
    steeringWheel,
    rearViewMirror,
    wiperL,
    wiperR,
    hoodVentL,
    hoodVentR,
    seatBackL,
    seatBackR,
    headrestL,
    headrestR,
  );

  if (isSuvLook) {
    // Raised Performance SUV upper greenhouse, cargo rear quarter, panoramic glass roof & roof spoiler
    const suvRoofBlock = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.38, 2.38), paintMat);
    suvRoofBlock.position.set(0, 1.52, -0.58);
    suvRoofBlock.castShadow = true;
    const suvRearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.48, 0.07), assets.carGlassMat);
    suvRearGlass.position.set(0, 1.41, -1.86);
    suvRearGlass.rotation.x = 0.44;
    const suvSideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.42, 2.12), assets.carGlassMat);
    suvSideGlass.position.set(0, 1.32, -0.56);
    const suvSunroof = new THREE.Mesh(new THREE.BoxGeometry(1.30, 0.04, 1.54), assets.carGlassMat);
    suvSunroof.position.set(0, 1.715, -0.52);
    const suvSharkFin = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.12, 0.22), paintMat);
    suvSharkFin.position.set(0, 1.76, -1.42);
    const suvRoofWing = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.08, 0.26), assets.carbonFiberMat);
    suvRoofWing.position.set(0, 1.69, -1.86);
    chassis.add(suvRoofBlock, suvRearGlass, suvSideGlass, suvSunroof, suvSharkFin, suvRoofWing);
  } else {
    const rearGlass = new THREE.Mesh(
      new THREE.BoxGeometry(1.42, isBmwLook ? 0.50 : 0.42, 0.07),
      assets.carGlassMat,
    );
    rearGlass.position.set(0, isBmwLook ? 1.24 : 1.27, isBmwLook ? -1.16 : -1.03);
    rearGlass.rotation.x = isBmwLook ? 1.04 : 0.92;
    const sunroof = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.045, 0.92), assets.carGlassMat);
    sunroof.position.set(0, 1.515, -0.18);
    const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.81, 0.33, 1.44), assets.carGlassMat);
    sideGlass.position.set(0, 1.20, -0.22);
    const sharkFin = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.12, 0.22), paintMat);
    sharkFin.position.set(0, 1.56, -0.66);
    chassis.add(rearGlass, sunroof, sideGlass, sharkFin);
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

  // Per-car high-beam dipper flash cones, road wash projection & crisp compact lens flares (never washes out car body!)
  const flashConeMat = new THREE.MeshBasicMaterial({
    color: 0xfff8d6,
    transparent: true,
    opacity: 0.04,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const flashFlareMat = new THREE.MeshBasicMaterial({
    map: assets.celestialGlowTex,
    color: 0xfff8e6,
    transparent: true,
    opacity: 0.1,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const flashGroundMat = new THREE.MeshBasicMaterial({
    map: assets.celestialGlowTex,
    color: 0xfff3c4,
    transparent: true,
    opacity: 0.08,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const beamConeGeo = new THREE.ConeGeometry(0.68, 5.2, 12, 1, true);
  beamConeGeo.rotateX(-Math.PI / 2); // Tip at car headlight, sleek headlight beam opening forward along +Z toward player
  const flareGeo = new THREE.PlaneGeometry(0.62, 0.62);
  const flashFlares: THREE.Mesh[] = [];

  for (const side of [-1, 1] as const) {
    const beam = new THREE.Mesh(beamConeGeo, flashConeMat);
    beam.position.set(side * 0.68, 0.56, 4.86);
    chassis.add(beam);

    const flare = new THREE.Mesh(flareGeo, flashFlareMat);
    flare.position.set(side * 0.68, 0.69, 2.34);
    flare.userData.animated = true;
    chassis.add(flare);
    flashFlares.push(flare);
  }

  // Batch static meshes inside the sprung car chassis by material (cuts ~36 draw calls -> ~8!)
  batchStaticSegmentGroup(chassis);

  // Ground asphalt high-beam light pool stretching ahead of the car
  const groundPool = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 8.6), flashGroundMat);
  groundPool.rotation.x = -Math.PI / 2;
  groundPool.position.set(0, 0.045, 6.2);
  group.add(groundPool);

  group.userData.wheels = wheels;
  group.userData.chassis = chassis;
  group.userData.flashConeMat = flashConeMat;
  group.userData.flashFlareMat = flashFlareMat;
  group.userData.flashGroundMat = flashGroundMat;
  group.userData.flashFlares = flashFlares;
  return group;
}

/**
 * Composite Classic-Realistic 3D Patrol / Traffic Quadcopter Drone
 * Features sculpted matte-titanium fuselage, classic glossy top cowl, articulated front optical gimbal lens,
 * 4 diagonal carbon booms with alloy motor bells, 4 spinning translucent rotor discs, nav LEDs, and scanner beam.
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

  const cowlColors = [0x1b3c68, 0x9e671c, 0x8f1d32, 0x185846, 0x455468];
  const cowlMat = new THREE.MeshStandardMaterial({
    color: cowlColors[Math.abs(variant) % cowlColors.length],
    roughness: 0.16,
    metalness: 0.84,
    envMapIntensity: 1.8,
  });
  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0x161e2c,
    roughness: 0.42,
    metalness: 0.64,
    envMapIntensity: 1.35,
  });
  const rotorDiscMat = new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const redLedMat = new THREE.MeshBasicMaterial({ color: 0xff2d44, toneMapped: false });
  const greenLedMat = new THREE.MeshBasicMaterial({ color: 0x22c55e, toneMapped: false });

  // 1. Central aerodynamic drone chassis + sculpted classic upper cowl
  const hull = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.26, 1.08), carbonMat);
  hull.castShadow = true;
  const upperCowl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.16, 12), cowlMat);
  upperCowl.scale.set(1.0, 1.0, 1.28);
  upperCowl.position.set(0, 0.18, -0.02);
  const batteryPack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.62), assets.steelMat);
  batteryPack.position.set(0, -0.14, -0.08);
  hoverRoot.add(hull, upperCowl, batteryPack);

  // 2. Articulated Front Optical Gimbal Camera (facing +Z oncoming toward runner)
  const gimbalMount = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.2), assets.steelMat);
  gimbalMount.position.set(0, -0.16, 0.42);
  const camBall = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), carbonMat);
  camBall.position.set(0, -0.22, 0.52);
  const camLens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.075, 0.06, 14),
    assets.neonCyanMat,
  );
  camLens.rotation.x = Math.PI / 2;
  camLens.position.set(0, -0.22, 0.63);
  const lensBezel = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.015, 8, 16), assets.alloyRimMat);
  lensBezel.position.set(0, -0.22, 0.64);
  hoverRoot.add(gimbalMount, camBall, camLens, lensBezel);

  // 3. Twin classic aluminum landing skids underneath
  const skidGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.92, 8);
  skidGeo.rotateX(Math.PI / 2);
  const strutGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.28, 6);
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

  // 4. Four Diagonal Carbon Motor Booms, Shrouded Guard Rings & High-Speed Spinning Rotors
  const armSpecs: Array<{ x: number; z: number; angle: number; front: boolean }> = [
    { x: -0.78, z: 0.62, angle: -0.68, front: true },
    { x: 0.78, z: 0.62, angle: 0.68, front: true },
    { x: -0.78, z: -0.62, angle: 0.68, front: false },
    { x: 0.78, z: -0.62, angle: -0.68, front: false },
  ];
  const boomGeo = new THREE.CylinderGeometry(0.036, 0.044, 0.95, 8);
  boomGeo.rotateX(Math.PI / 2);
  const motorBellGeo = new THREE.CylinderGeometry(0.095, 0.11, 0.14, 12);
  const guardRingGeo = new THREE.TorusGeometry(0.36, 0.022, 6, 18);
  guardRingGeo.rotateX(Math.PI / 2);
  const bladeGeo = new THREE.BoxGeometry(0.64, 0.014, 0.065);
  const discGeo = new THREE.CircleGeometry(0.33, 18);
  discGeo.rotateX(-Math.PI / 2);

  const rotors: THREE.Group[] = [];
  for (const arm of armSpecs) {
    const boom = new THREE.Mesh(boomGeo, carbonMat);
    boom.position.set(arm.x * 0.5, 0.04, arm.z * 0.5);
    boom.rotation.y = arm.angle;
    hoverRoot.add(boom);

    const motorBell = new THREE.Mesh(motorBellGeo, assets.alloyRimMat);
    motorBell.position.set(arm.x, 0.07, arm.z);
    const guard = new THREE.Mesh(guardRingGeo, carbonMat);
    guard.position.set(arm.x, 0.12, arm.z);
    hoverRoot.add(motorBell, guard);

    // Nav LED under each motor pod (red left, green right)
    const led = new THREE.Mesh(
      new THREE.SphereGeometry(0.042, 8, 8),
      arm.x < 0 ? redLedMat : greenLedMat,
    );
    led.position.set(arm.x, -0.02, arm.z);
    hoverRoot.add(led);

    // Spinning rotor assembly (dual blades + translucent motion disc, batched & marked animated)
    const rotorGroup = new THREE.Group();
    rotorGroup.position.set(arm.x, 0.15, arm.z);
    rotorGroup.userData.animated = true;
    const blade1 = new THREE.Mesh(bladeGeo, carbonMat);
    const blade2 = new THREE.Mesh(bladeGeo, carbonMat);
    blade2.rotation.y = Math.PI / 2;
    const disc = new THREE.Mesh(discGeo, rotorDiscMat);
    disc.position.y = 0.008;
    rotorGroup.add(blade1, blade2, disc);
    batchStaticSegmentGroup(rotorGroup);
    hoverRoot.add(rotorGroup);
    rotors.push(rotorGroup);
  }

  // 5. Subtle downward optical scanner spotlight cone
  if (includeGroundShadow) {
    const scanBeamMat = new THREE.MeshBasicMaterial({
      color: variant % 2 === 0 ? 0x38bdf8 : 0xf59e0b,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const scanBeam = new THREE.Mesh(new THREE.ConeGeometry(0.88, 1.75, 12, 1, true), scanBeamMat);
    scanBeam.position.set(0, -1.02, 0.35);
    hoverRoot.add(scanBeam);

    const shadow = new THREE.Mesh(assets.shadowGeo, assets.shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.scale.set(2.1, 2.1, 1);
    shadow.position.set(0, 0.015, 0);
    group.add(shadow);
  }

  // Batch static drone chassis, booms, gimbal, skids & guards while keeping spinning rotors separate
  batchStaticSegmentGroup(hoverRoot);

  group.userData.hoverRoot = hoverRoot;
  group.userData.rotors = rotors;
  return group;
}

/**
 * Ultra-HD Tactical Hunter-Killer Laser Attack Drone (centered cleanly at local Y = 0 so it sits
 * directly inside the player's upper-middle camera view and fires its plasma beam visibly straight
 * from its ventral laser cannon barrel onto the asphalt reticle).
 */
export function buildAttackLaserDroneGroup(
  assets: SharedAssets,
  variant = 0,
): THREE.Group {
  const group = new THREE.Group();
  const hullRoot = new THREE.Group();
  group.add(hullRoot);

  const armorPalette = [0x1c2536, 0x261a28, 0x172938, 0x2a1f1c];
  const armorMat = new THREE.MeshStandardMaterial({
    color: armorPalette[Math.abs(variant) % armorPalette.length],
    roughness: 0.18,
    metalness: 0.88,
    envMapIntensity: 1.9,
  });
  const trimArmorMat = new THREE.MeshStandardMaterial({
    color: 0xd9e3f0,
    roughness: 0.22,
    metalness: 0.92,
    envMapIntensity: 1.75,
  });
  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0x0f1622,
    roughness: 0.44,
    metalness: 0.62,
    envMapIntensity: 1.25,
  });
  const visorGlowMat = new THREE.MeshStandardMaterial({
    color: 0xff2a55,
    emissive: 0xff1e4d,
    emissiveIntensity: 3.8,
    roughness: 0.12,
    metalness: 0.2,
  });
  const cyanCoreMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 2.8,
    roughness: 0.15,
    metalness: 0.25,
  });
  const rotorHaloMat = new THREE.MeshBasicMaterial({
    color: 0xff3864,
    transparent: true,
    opacity: 0.52,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });

  // 1. Sculpted Armored Hunter-Killer Fuselage + Beveled Dorsal Spine + Forward Sensor Chin
  const mainHull = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.30, 1.38), armorMat);
  const dorsalCowl = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.52, 0.22, 8), armorMat);
  dorsalCowl.scale.set(1.05, 1.0, 1.42);
  dorsalCowl.position.set(0, 0.22, -0.04);
  const spinePlate = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 1.18), trimArmorMat);
  spinePlate.position.set(0, 0.34, -0.06);
  const noseBeak = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.56, 6), armorMat);
  noseBeak.rotation.x = Math.PI / 2;
  noseBeak.scale.set(1.18, 1.0, 0.55);
  noseBeak.position.set(0, 0.02, 0.86);
  hullRoot.add(mainHull, dorsalCowl, spinePlate, noseBeak);

  // Glowing menacing crimson Predator Eye Visor + twin side optics facing oncoming +Z toward the runner
  const eyeVisor = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.11, 0.12), visorGlowMat);
  eyeVisor.position.set(0, 0.06, 0.72);
  const eyeBrow = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.055, 0.18), carbonMat);
  eyeBrow.position.set(0, 0.14, 0.73);
  const eyeCore = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), visorGlowMat);
  eyeCore.position.set(0, 0.06, 0.78);
  hullRoot.add(eyeVisor, eyeBrow, eyeCore);

  // 2. Twin Swept Armored Combat Wings with glowing energy strips & downward weapon pods
  for (const side of [-1, 1] as const) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.085, 0.54), armorMat);
    wing.position.set(side * 0.78, 0.04, 0.02);
    wing.rotation.z = side * -0.14;
    wing.rotation.y = side * -0.22;
    const wingTrim = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.032, 0.09), visorGlowMat);
    wingTrim.position.set(side * 0.78, 0.06, 0.27);
    wingTrim.rotation.z = side * -0.14;
    wingTrim.rotation.y = side * -0.22;
    const flankVent = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.68), cyanCoreMat);
    flankVent.position.set(side * 0.48, 0.02, -0.12);
    const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.30, 0.36), trimArmorMat);
    tailFin.position.set(side * 0.34, 0.24, -0.58);
    tailFin.rotation.z = side * 0.28;
    hullRoot.add(wing, wingTrim, flankVent, tailFin);
  }

  // 3. Four Heavy Ducted Turbine Rotors with glowing crimson/cyan plasma rings
  const turbineCoords: Array<{ x: number; z: number; angle: number }> = [
    { x: -1.04, z: 0.56, angle: -0.52 },
    { x: 1.04, z: 0.56, angle: 0.52 },
    { x: -0.96, z: -0.62, angle: 0.58 },
    { x: 0.96, z: -0.62, angle: -0.58 },
  ];
  const strutGeo = new THREE.BoxGeometry(0.11, 0.085, 0.92);
  const shroudGeo = new THREE.TorusGeometry(0.39, 0.048, 8, 20);
  shroudGeo.rotateX(Math.PI / 2);
  const glowRingGeo = new THREE.TorusGeometry(0.35, 0.02, 6, 20);
  glowRingGeo.rotateX(Math.PI / 2);
  const motorHubGeo = new THREE.CylinderGeometry(0.11, 0.12, 0.16, 12);
  const bladeGeo = new THREE.BoxGeometry(0.68, 0.018, 0.075);
  const discGeo = new THREE.CircleGeometry(0.34, 18);
  discGeo.rotateX(-Math.PI / 2);

  const rotors: THREE.Group[] = [];
  for (const t of turbineCoords) {
    const strut = new THREE.Mesh(strutGeo, carbonMat);
    strut.position.set(t.x * 0.52, 0.06, t.z * 0.52);
    strut.rotation.y = t.angle;
    const shroud = new THREE.Mesh(shroudGeo, armorMat);
    shroud.position.set(t.x, 0.09, t.z);
    const glowRing = new THREE.Mesh(glowRingGeo, t.z > 0 ? visorGlowMat : cyanCoreMat);
    glowRing.position.set(t.x, 0.03, t.z);
    const hub = new THREE.Mesh(motorHubGeo, trimArmorMat);
    hub.position.set(t.x, 0.09, t.z);
    hullRoot.add(strut, shroud, glowRing, hub);

    const rotorGroup = new THREE.Group();
    rotorGroup.position.set(t.x, 0.14, t.z);
    rotorGroup.userData.animated = true;
    const b1 = new THREE.Mesh(bladeGeo, carbonMat);
    const b2 = new THREE.Mesh(bladeGeo, carbonMat);
    b2.rotation.y = Math.PI / 2;
    const disc = new THREE.Mesh(discGeo, rotorHaloMat);
    disc.position.y = -0.01;
    rotorGroup.add(b1, b2, disc);
    batchStaticSegmentGroup(rotorGroup);
    hullRoot.add(rotorGroup);
    rotors.push(rotorGroup);
  }

  // 4. Articulated Ventral Plasma Laser Cannon Turret (muzzle tip directly at local Y = -0.44)
  const turretBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.18, 12), carbonMat);
  turretBase.position.set(0, -0.20, 0.08);
  const turretRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 16), trimArmorMat);
  turretRing.rotation.x = Math.PI / 2;
  turretRing.position.set(0, -0.26, 0.08);
  const coilGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.24, 8);
  const coilL = new THREE.Mesh(coilGeo, trimArmorMat);
  coilL.position.set(-0.22, -0.26, 0.08);
  const coilR = new THREE.Mesh(coilGeo, trimArmorMat);
  coilR.position.set(0.22, -0.26, 0.08);
  hullRoot.add(turretBase, turretRing, coilL, coilR);

  // Batch static armored fuselage & turbine shrouds while preserving dynamic spinning rotors
  batchStaticSegmentGroup(hullRoot);

  // Dedicated dynamic glowing emitter barrel + focusing crystal (kept unbatched so emissiveIntensity animates cleanly!)
  const nozzleMat = new THREE.MeshStandardMaterial({
    color: 0xff2255,
    emissive: 0xff1e4d,
    emissiveIntensity: 2.6,
    roughness: 0.14,
    metalness: 0.65,
  });
  const nozzleBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 0.22, 12), nozzleMat);
  nozzleBarrel.position.set(0, -0.35, 0.08);
  const emitterCrystal = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), nozzleMat);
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

  // Focused, photorealistic translucent turbine wash & vectored ion exhaust plumes (zero chunky cartoon flames)
  const ionCoreMat = new THREE.MeshBasicMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const ionWashMat = new THREE.MeshBasicMaterial({
    color: 0x60a5fa,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const heatRingMat = new THREE.MeshStandardMaterial({
    color: 0x7a6558,
    emissive: 0xd97706,
    emissiveIntensity: 0.35,
    roughness: 0.34,
    metalness: 0.9,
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
    const cornerCanard = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.03, 0.06), carbonMat);
    cornerCanard.position.set(side * 0.82, 0.34, 2.24);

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

    const flashConeMat = new THREE.MeshBasicMaterial({
      color: 0xe0f7ff,
      transparent: true,
      opacity: 0.1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const flashFlareMat = new THREE.MeshBasicMaterial({
      map: assets.celestialGlowTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const flashGroundMat = new THREE.MeshBasicMaterial({
      map: assets.celestialGlowTex,
      color: 0xccf4ff,
      transparent: true,
      opacity: 0.11,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const beamGeo = new THREE.ConeGeometry(1.12, 7.2, 12, 1, true);
    beamGeo.rotateX(-Math.PI / 2);
    const flareGeo = new THREE.PlaneGeometry(1.15, 1.15);
    const flashFlares: THREE.Mesh[] = [];
    for (const side of [-1, 1] as const) {
      const beam = new THREE.Mesh(beamGeo, flashConeMat);
      beam.position.set(side * 0.72, 0.66, 5.8);
      hoverRoot.add(beam);
      const flare = new THREE.Mesh(flareGeo, flashFlareMat);
      flare.position.set(side * 0.72, 0.66, 2.34);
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

  group.userData.hoverRoot = hoverRoot;
  group.userData.rotors = rotors;
  group.userData.jets = jets;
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

  const paintMat = assets.carPaintMats[Math.abs(variant) % assets.carPaintMats.length];
  const glowMat = variant % 2 === 0 ? assets.neonCyanMat : assets.neonAmberMat;

  // 1. Sculpted R15 aerodynamic supersport fairing chassis (nose facing oncoming +Z)
  const hull = new THREE.Mesh(assets.bikeBodyGeo, paintMat);
  hull.castShadow = !flyingMode;
  hull.receiveShadow = !flyingMode;
  root.add(hull);

  // 2. Twin Rotating Multi-Spoke SuperSport Wheels (grounded at Y = 0.34) OR Hover Repulsors
  const wheels: THREE.Group[] = [];
  if (!flyingMode) {
    for (const wz of [1.06, -0.98]) {
      const wheel = buildWheelMesh(assets, 0.34, 0.16);
      wheel.position.set(0, 0.34, wz);
      wheel.userData.animated = true;
      // Brake disc rotor inside front/rear hub
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 0.025, 12),
        assets.coinRimMat,
      );
      disc.rotation.z = Math.PI / 2;
      disc.position.x = 0.085;
      wheel.add(disc);
      root.add(wheel);
      wheels.push(wheel);
    }
  } else {
    const gravGeo = new THREE.CylinderGeometry(0.26, 0.3, 0.1, 12);
    for (const wz of [0.95, -0.95]) {
      const grav = new THREE.Mesh(gravGeo, glowMat);
      grav.position.set(0, 0.28, wz);
      root.add(grav);
    }
  }

  // 3. Signature R15 V4 Anodized Gold USD Front Forks + matte carbon lower belly pan
  const forkGeo = new THREE.CylinderGeometry(0.038, 0.034, 0.72, 10);
  for (const fx of [-0.16, 0.16]) {
    const forkUpper = new THREE.Mesh(forkGeo, assets.coinRimMat);
    forkUpper.position.set(fx, 0.66, 0.9);
    forkUpper.rotation.x = -0.36;
    root.add(forkUpper);
  }
  const bellyPan = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 1.02), assets.carGrilleMat);
  bellyPan.position.set(0, 0.36, 0.02);
  root.add(bellyPan);

  // 4. Tall Smoked Bubble Aero Windscreen + Sculpted Winglet Fairing Flanks
  const screen = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.42, 0.06), assets.carGlassMat);
  screen.position.set(0, 1.12, 0.88);
  screen.rotation.x = -0.82;

  const wingGeo = new THREE.BoxGeometry(0.14, 0.05, 0.44);
  const wingL = new THREE.Mesh(wingGeo, assets.carGrilleMat);
  wingL.position.set(-0.34, 0.84, 0.74);
  wingL.rotation.z = 0.16;
  const wingR = new THREE.Mesh(wingGeo, assets.carGrilleMat);
  wingR.position.set(0.34, 0.84, 0.74);
  wingR.rotation.z = -0.16;
  root.add(screen, wingL, wingR);

  // 5. Clip-on Racing Handlebars + Mirrors
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.8, 8), assets.darkTrimMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.03, 0.62);
  const gripGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.15, 8);
  gripGeo.rotateZ(Math.PI / 2);
  const gripL = new THREE.Mesh(gripGeo, glowMat);
  gripL.position.set(-0.36, 1.03, 0.62);
  const gripR = new THREE.Mesh(gripGeo, glowMat);
  gripR.position.set(0.36, 1.03, 0.62);
  root.add(bar, gripL, gripR);

  // 6. R15 Iconic Front Cowl: Central M1 RAM-Air Duct + Bi-Function Projector + Twin Swept LED DRLs
  const ramIntake = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.14), assets.carGrilleMat);
  ramIntake.position.set(0, 0.82, 1.38);
  const projectorGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.12, 12);
  projectorGeo.rotateX(Math.PI / 2);
  const projectorEye = new THREE.Mesh(projectorGeo, assets.headlightMat);
  projectorEye.position.set(0, 0.82, 1.39);

  for (const side of [-1, 1] as const) {
    const drl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.12), assets.headlightMat);
    drl.position.set(side * 0.19, 0.9, 1.33);
    drl.rotation.z = side * 0.28;
    root.add(drl);
  }
  root.add(ramIntake, projectorEye);

  // 7. Full-Leathers Crouched Racing Rider + Full-Face Aerodynamic Visor Helmet
  const riderTorso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.56), assets.darkTrimMat);
  riderTorso.position.set(0, 1.12, 0.04);
  riderTorso.rotation.x = 0.56;
  const spineHump = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.34), paintMat);
  spineHump.position.set(0, 1.24, -0.14);
  spineHump.rotation.x = 0.52;
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), assets.alloyRimMat);
  helmet.position.set(0, 1.36, 0.28);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.14), assets.neonCyanMat);
  visor.position.set(0, 1.36, 0.41);
  root.add(riderTorso, spineHump, helmet, visor);

  // 8. Upswept Silver/Carbon Sport Exhaust Canister + Pulsing Flame + Tail LED
  const tailLight = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.1), assets.taillightMat);
  tailLight.position.set(0, 1.0, -1.34);

  const muffler = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.055, 0.56, 8),
    assets.alloyRimMat,
  );
  muffler.rotation.x = Math.PI / 2 - 0.34;
  muffler.position.set(0.26, 0.56, -0.96);

  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.36, 8), assets.plasmaJetMat);
  flame.rotation.x = -Math.PI / 2 + 0.34;
  flame.position.set(0.26, 0.68, -1.32);
  flame.userData.animated = true;

  root.add(tailLight, muffler, flame);
  batchStaticSegmentGroup(root);

  // 9. Ground contact shadow
  if (!flyingMode) {
    const shadow = new THREE.Mesh(assets.shadowGeo, assets.shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.scale.set(1.45, 3.5, 1);
    shadow.position.set(0, 0.015, 0);
    group.add(shadow);
  }

  group.userData.wheels = wheels;
  group.userData.jets = [flame];
  return group;
}

export interface CelestialRig {
  group: THREE.Group;
  sunGroup: THREE.Group;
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
  const sunMesh = new THREE.Mesh(new THREE.SphereGeometry(7.6, 32, 24), sunMat);
  sunMesh.renderOrder = -3;

  const sunInnerGlowMat = new THREE.MeshBasicMaterial({
    color: 0xfff3cc,
    map: assets.celestialGlowTex,
    transparent: true,
    opacity: 0.68,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  const sunInnerGlow = new THREE.Mesh(new THREE.PlaneGeometry(28, 28), sunInnerGlowMat);
  sunInnerGlow.position.z = -1.2;
  sunInnerGlow.renderOrder = -4;

  const sunHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffd27a,
    map: assets.celestialGlowTex,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  const sunHalo = new THREE.Mesh(new THREE.PlaneGeometry(58, 58), sunHaloMat);
  sunHalo.position.z = -1.9;
  sunHalo.renderOrder = -5;
  sunGroup.add(sunHalo, sunInnerGlow, sunMesh);
  group.add(sunGroup);

  // 2. Photographic 3D Cratered Full Moon + Atmospheric Ice-Crystal Moon Halo Ring
  const moonGroup = new THREE.Group();
  const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(9.8, 36, 28), assets.moonMat);
  moonMesh.rotation.y = -Math.PI * 0.48; // Face the iconic lunar maria toward the runner
  moonMesh.renderOrder = -3;

  const moonHaloMat = new THREE.MeshBasicMaterial({
    color: 0xcbe0ff,
    map: assets.celestialGlowTex,
    transparent: true,
    opacity: 0.46,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  const moonHalo = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), moonHaloMat);
  moonHalo.position.z = -1.8;
  moonHalo.renderOrder = -4;

  const moonRingMat = new THREE.MeshBasicMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.12,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    toneMapped: false,
    side: THREE.DoubleSide,
  });
  const moonRing = new THREE.Mesh(new THREE.RingGeometry(15.2, 17.8, 48), moonRingMat);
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
    sunHaloMat,
    moonGroup,
    moonHaloMat,
    starsMesh,
    starsMat,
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

        // 1. Night: Crisp Clear Deep Midnight Sapphire -> Starlit Indigo Horizon
        vec3 spaceZenith = vec3(0.008, 0.016, 0.052);
        vec3 spaceMid = vec3(0.020, 0.042, 0.112);
        vec3 spaceHorizon = vec3(0.046, 0.088, 0.185);
        vec3 nightGrad = mix(spaceHorizon, mix(spaceMid, spaceZenith, midBand), smoothstep(0.0, 0.48, y));

        // 2. Evening: Classic Twilight Cobalt Zenith -> Warm Rose-Violet -> Glowing Golden-Amber Sunset Horizon
        vec3 sunsetZenith = vec3(0.09, 0.14, 0.26);
        vec3 sunsetRose = vec3(0.50, 0.31, 0.34);
        vec3 sunsetGold = vec3(0.92, 0.54, 0.26);
        vec3 eveningGrad = mix(
          mix(sunsetZenith, sunsetRose, pow(1.0 - y, 1.3)),
          sunsetGold,
          clamp(pow(1.0 - y, 2.7) + sunAzimuthFocus * (1.0 - y) * 0.44, 0.0, 1.0)
        );

        // 3. Day: Photographic Natural Atmospheric Sky Gradient (rich sapphire zenith -> natural azure -> soft horizon)
        vec3 dayZenith = vec3(0.055, 0.22, 0.50);
        vec3 daySky = vec3(0.24, 0.48, 0.74);
        vec3 dayHorizon = vec3(0.66, 0.77, 0.86);
        vec3 dayGrad = mix(mix(dayZenith, daySky, horizonBand * 0.78), dayHorizon, pow(1.0 - y, 3.6));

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

      float fbm3(vec2 p) {
        float val = 0.0;
        float amp = 0.52;
        mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
        for (int i = 0; i < 3; i++) {
          val += amp * noise2D(p);
          p = rot * p * 2.04 + vec2(13.1, 7.7);
          amp *= 0.5;
        }
        return val;
      }

      float fbm2(vec2 p) {
        mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
        float v = 0.62 * noise2D(p);
        p = rot * p * 2.04 + vec2(13.1, 7.7);
        v += 0.34 * noise2D(p);
        return v;
      }

      void main() {
        vec3 dir = normalize(vLocalDir);
        float y = clamp(dir.y, 0.0, 1.0);

        // Smooth Theme Palette Gradient (Morning Fog / Azure Daylight / Golden Dusk / Midnight)
        vec3 themeGrad = mix(
          uThemeHorizon,
          mix(uThemeMid, uThemeZenith, smoothstep(0.14, 0.72, y)),
          smoothstep(0.0, 0.42, y)
        );
        float horizonGlowBand = exp(-pow((y - 0.06) * 8.5, 2.0));
        themeGrad += uThemeGlow * horizonGlowBand * 0.18;
        // Soft atmospheric low-horizon mist layer for Morning Fog (never blurs foreground track)
        float mistBand = exp(-pow(y * 5.8, 2.0)) * uFogMistBand;
        themeGrad = mix(themeGrad, uThemeHorizon * 1.03, clamp(mistBand, 0.0, 0.58));

        vec3 skyCol = mix(vVertexSkyColor, themeGrad, clamp(uThemeBlend, 0.0, 1.0));

        // Rain/Overcast crisp atmospheric steel-blue tint (preserves clarity without muddy washout)
        vec3 rainZenith = mix(vec3(0.16, 0.24, 0.34), vec3(0.03, 0.05, 0.10), uNightWeight);
        vec3 rainHorizon = mix(vec3(0.36, 0.44, 0.54), vec3(0.07, 0.11, 0.18), uNightWeight);
        vec3 rainSky = mix(rainHorizon, rainZenith, smoothstep(0.0, 0.68, y));
        skyCol = mix(skyCol, rainSky, clamp(uRainWeight * 0.56 + uOvercastWeight * 0.18, 0.0, 0.72));

        float clearFactor = clamp(1.0 - uRainWeight * 0.55, 0.35, 1.0);

        // 1. Physically-Inspired Rayleigh + Mie Atmospheric Scatter & Horizon Aerial Perspective
        vec3 sunNorm = normalize(uSunDir);
        vec3 moonNorm = normalize(uMoonDir);
        float sunDot = max(dot(dir, sunNorm), 0.0);
        float antiSunDot = max(dot(dir, -sunNorm), 0.0);
        float horizonOpticalDepth = clamp(1.0 / (y + 0.16) - 0.85, 0.0, 2.4);
        // Deep natural zenith blue + warm/cool aerial perspective scatter near horizon
        vec3 zenithDeepen = mix(vec3(1.0), vec3(0.90, 0.94, 1.02), smoothstep(0.32, 0.94, y) * uDayWeight);
        skyCol *= zenithDeepen;
        vec3 rayleighScatterDay = mix(vec3(0.18, 0.36, 0.58), vec3(0.36, 0.42, 0.48), pow(sunDot, 2.0)) * horizonOpticalDepth * 0.105 * uDayWeight;
        vec3 beltOfVenus = vec3(0.42, 0.24, 0.34) * exp(-pow((y - 0.10) * 8.5, 2.0)) * (0.42 + 0.58 * antiSunDot) * uEveningWeight * 0.42;
        skyCol += (rayleighScatterDay + beltOfVenus) * clearFactor;

        // Forward Mie scattering aureole + crisp natural sun disc + soft atmospheric crepuscular shimmer
        float miePhase = pow(sunDot, 5.5) * 0.16 + pow(sunDot, 26.0) * 0.20;
        float sunTight = pow(sunDot, 210.0);
        float rayAngle = atan(dir.y - sunNorm.y, dir.x - sunNorm.x);
        float godRays = (0.5 + 0.5 * sin(rayAngle * 9.0 + uTime * 0.05)) * pow(sunDot, 4.5) * smoothstep(0.0, 0.24, y) * (1.0 - smoothstep(0.36, 0.70, y));
        vec3 sunGlowDay = vec3(1.0, 0.95, 0.86) * (miePhase * 0.54 + godRays * 0.07) + vec3(1.0, 0.99, 0.94) * sunTight * 0.52;
        vec3 sunGlowEve = vec3(0.98, 0.56, 0.26) * (miePhase * 1.15 + godRays * 0.14) + vec3(1.0, 0.86, 0.54) * sunTight * 0.72;
        skyCol += (sunGlowDay * uDayWeight + sunGlowEve * uEveningWeight) * clearFactor;

        // Subtle warm-cool metropolitan city light-dome along the horizon at night
        float cityGlow = exp(-pow(y * 9.5, 2.0)) * uNightWeight * 0.16;
        skyCol += mix(vec3(0.18, 0.28, 0.44), vec3(0.32, 0.25, 0.18), exp(-y * 14.0)) * cityGlow;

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

        // 3. Multi-Altitude Volumetric 3D Sky Clouds (High Cirrus + Sculpted Volumetric Cumulus with Beer-Lambert Self-Shadowing)
        if (dir.y > 0.015) {
          float windSpeed = 0.88 + uRainWeight * 1.1;
          float horizonFade = smoothstep(0.025, 0.24, y);
          float celestialClear = 1.0 - smoothstep(0.985, 0.998, max(sunDot * (uDayWeight + uEveningWeight), moonDot * uNightWeight)) * 0.82;

          // Layer 3A: High-altitude wispy ice-crystal cirrus deck
          vec2 cirrusUv = (dir.xz / (dir.y + 0.36)) * vec2(0.70, 2.35) + vec2(uTime * 0.0035 * windSpeed, -uTime * 0.006 * windSpeed);
          float cirrusNoise = fbm2(cirrusUv * 1.55);
          float cirrusMask = smoothstep(0.50, 0.82, cirrusNoise) * horizonFade * celestialClear * (0.32 - uNightWeight * 0.17) * (1.0 - uRainWeight * 0.52);
          vec3 cirrusCol = mix(vec3(0.96, 0.98, 1.0), vec3(0.99, 0.79, 0.58), uEveningWeight);
          cirrusCol = mix(cirrusCol, vec3(0.24, 0.33, 0.46), uNightWeight);
          skyCol = mix(skyCol, cirrusCol, clamp(cirrusMask, 0.0, 0.38));

          // Layer 3B: Sculpted 3D Volumetric Cumulus Deck with dual-sample directional self-shadowing & crisp silver-lining
          vec2 cloudUv = dir.xz / (dir.y + 0.16) * 1.04 + vec2(uTime * 0.009 * windSpeed, -uTime * 0.014 * windSpeed);
          float c1 = fbm3(cloudUv * 1.24);
          float c2 = fbm2(cloudUv * 2.85 - vec2(uTime * 0.004 * windSpeed, 0.0));
          float baseDensity = c1 * 0.66 + c2 * 0.38;
          float cloudLow = mix(0.51, 0.31, uOvercastWeight);
          float cloudHigh = mix(0.76, 0.61, uOvercastWeight);
          float cloudDensity = smoothstep(cloudLow, cloudHigh, baseDensity);

          // Dual directional sample toward light source for convincing 3D volumetric cloud thickness & shadowed bellies
          vec2 lightDir2D = mix(sunNorm.xz, moonNorm.xz, uNightWeight);
          float cNearLight = fbm2((cloudUv + lightDir2D * 0.085) * 1.24);
          float cFarLight = fbm2((cloudUv + lightDir2D * 0.18) * 1.24);
          float opticalShade = (baseDensity - cNearLight) * 1.85 + (baseDensity - cFarLight) * 1.0;
          float selfLit = clamp(0.54 + opticalShade, 0.0, 1.0);
          float silverLining = pow(sunDot, 8.0) * smoothstep(0.05, 0.48, cloudDensity) * (1.0 - smoothstep(0.52, 0.94, cloudDensity)) * (uDayWeight + uEveningWeight * 1.25) * clearFactor;

          float cloudMask = cloudDensity * horizonFade * celestialClear * clamp((0.86 - uNightWeight * 0.38) + uOvercastWeight * 0.24, 0.22, 0.94);

          float lightSide = clamp(selfLit * 0.70 + smoothstep(0.28, 0.80, c2) * 0.30, 0.0, 1.0);
          vec3 cloudDay = mix(vec3(0.52, 0.63, 0.78), vec3(1.0, 0.99, 0.97), lightSide) + vec3(1.0, 0.97, 0.89) * silverLining * 0.68;
          vec3 cloudEve = mix(vec3(0.26, 0.21, 0.33), vec3(0.98, 0.69, 0.44), lightSide) + vec3(1.0, 0.78, 0.45) * silverLining * 0.86;
          vec3 cloudNight = mix(vec3(0.035, 0.055, 0.105), vec3(0.21, 0.30, 0.46), lightSide * 0.58 + moonGlow * 1.6);
          vec3 cloudRain = mix(vec3(0.20, 0.26, 0.35), vec3(0.42, 0.50, 0.60), lightSide * (1.0 - uNightWeight * 0.62));

          vec3 cloudCol = cloudDay * uDayWeight + cloudEve * uEveningWeight + cloudNight * uNightWeight;
          cloudCol = mix(cloudCol, cloudRain, uRainWeight * 0.76);
          skyCol = mix(skyCol, cloudCol, cloudMask);

          // Layer 3C: Distant 3D Atmospheric Horizon Ridge / Coastal Mountain Silhouette faded softly into aerial haze
          float ridgeAz = atan(dir.x, -dir.z);
          float ridgeH = 0.017 + 0.021 * fbm2(vec2(ridgeAz * 3.8 + 1.4, 2.3)) + 0.011 * noise2D(vec2(ridgeAz * 9.5, 4.1));
          float ridgeMask = (1.0 - smoothstep(ridgeH - 0.005, ridgeH + 0.008, y)) * smoothstep(-0.02, 0.008, vLocalDir.y);
          vec3 ridgeCol = mix(mix(uHorizonColor * 0.74, uThemeMid * 0.50, 0.38), uThemeHorizon, 0.42);
          skyCol = mix(skyCol, ridgeCol, ridgeMask * 0.58);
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

/**
 * Composite Aerodynamic Modern Metropolitan Express Transit Coach (replaces legacy train slot on the road)
 * Built with sloped panoramic windshield, dual wipers, coach wing mirrors, sculpted LED headlights,
 * clearcoat metallic body livery, dual-fan roof HVAC shrouds, and vertical rear LED taillight clusters.
 */
export function buildMetroTrainGroup(assets: SharedAssets): THREE.Group {
  const group = new THREE.Group();

  // 1. Structural underframe chassis & side beltline rub-rails
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.28, 12.6), assets.carGrilleMat);
  chassis.position.set(0, 0.42, 0);
  group.add(chassis);

  for (const side of [-1, 1] as const) {
    const rubRail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.075, 11.9), assets.darkTrimMat);
    rubRail.position.set(side * 1.19, 1.12, -0.05);
    const chromeBelt = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.032, 11.7), assets.alloyRimMat);
    chromeBelt.position.set(side * 1.195, 1.50, -0.05);
    group.add(rubRail, chromeBelt);
  }

  // 2. Main clearcoat metallic passenger coach body hull
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.36, 2.46, 12.2), assets.busBodyMat);
  hull.position.set(0, 1.72, -0.08);
  hull.castShadow = true;
  hull.receiveShadow = true;
  group.add(hull);

  // 3. Sculpted aerodynamic roof cap, side brow cant-rails, dual-fan HVAC pods & roof clearance LEDs
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.18, 12.0), assets.busRoofMat);
  roof.position.set(0, 3.01, -0.06);
  const frontRoofFairing = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.20, 0.72), assets.darkTrimMat);
  frontRoofFairing.position.set(0, 2.98, 5.76);
  frontRoofFairing.rotation.x = 0.24;

  const acPodFront = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.22, 2.7), assets.busRoofMat);
  acPodFront.position.set(0, 3.19, 1.55);
  const acFanGrilleFront = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.04, 2.1), assets.carGrilleMat);
  acFanGrilleFront.position.set(0, 3.30, 1.55);
  const acPodRear = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.22, 2.7), assets.busRoofMat);
  acPodRear.position.set(0, 3.19, -2.15);
  const acFanGrilleRear = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.04, 2.1), assets.carGrilleMat);
  acFanGrilleRear.position.set(0, 3.30, -2.15);
  group.add(roof, frontRoofFairing, acPodFront, acFanGrilleFront, acPodRear, acFanGrilleRear);

  for (const cx of [-0.94, 0, 0.94]) {
    const frontClear = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.04, 0.06), assets.neonAmberMat);
    frontClear.position.set(cx, 3.04, 6.06);
    const rearClear = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.04, 0.06), assets.taillightMat);
    rearClear.position.set(cx, 3.04, -6.18);
    group.add(frontClear, rearClear);
  }

  // 4. Aerodynamic sloped front panoramic windshield, A-pillar masks, sunband, twin wipers & destination LED board (+Z)
  const frontMask = new THREE.Mesh(new THREE.BoxGeometry(2.30, 2.34, 0.32), assets.carGrilleMat);
  frontMask.position.set(0, 1.72, 6.04);
  frontMask.rotation.x = -0.055;

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.14, 1.28, 0.10), assets.carGlassMat);
  windshield.position.set(0, 1.98, 6.18);
  windshield.rotation.x = -0.11;

  const sunBand = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.16, 0.11), assets.darkTrimMat);
  sunBand.position.set(0, 2.52, 6.12);
  sunBand.rotation.x = -0.11;

  const destBezel = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.30, 0.12), assets.carGrilleMat);
  destBezel.position.set(0, 2.77, 6.08);
  destBezel.rotation.x = -0.08;
  const destLed = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.16, 0.14), assets.neonAmberMat);
  destLed.position.set(0, 2.77, 6.09);
  destLed.rotation.x = -0.08;

  // Sculpted front eyebrow divider bar & twin windshield wipers
  const cowlTrim = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.07, 0.16), assets.alloyRimMat);
  cowlTrim.position.set(0, 1.32, 6.24);
  const wiperGeo = new THREE.BoxGeometry(0.84, 0.035, 0.04);
  const wiperL = new THREE.Mesh(wiperGeo, assets.darkTrimMat);
  wiperL.position.set(-0.48, 1.41, 6.27);
  wiperL.rotation.z = 0.08;
  const wiperR = new THREE.Mesh(wiperGeo, assets.darkTrimMat);
  wiperR.position.set(0.48, 1.41, 6.27);
  wiperR.rotation.z = -0.08;
  group.add(frontMask, windshield, sunBand, destBezel, destLed, cowlTrim, wiperL, wiperR);

  // 5. Sculpted two-tone front fascia, radiator intake slats, recessed projector headlights, fogs & coach plate
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.42, 0.32), assets.darkTrimMat);
  bumper.position.set(0, 0.56, 6.24);
  const lowerAirDam = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.20, 0.10), assets.carGrilleMat);
  lowerAirDam.position.set(0, 0.54, 6.36);
  const frontGrille = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.30, 0.12), assets.carGrilleMat);
  frontGrille.position.set(0, 1.02, 6.24);
  const frontPlate = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.12, 0.04), assets.licensePlateMat);
  frontPlate.position.set(0, 0.54, 6.41);
  const noseBadge = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.05), assets.alloyRimMat);
  noseBadge.position.set(0, 1.18, 6.29);
  group.add(bumper, lowerAirDam, frontGrille, frontPlate, noseBadge);

  for (const gy of [0.94, 1.02, 1.10]) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.022, 0.14), assets.alloyRimMat);
    slat.position.set(0, gy, 6.25);
    group.add(slat);
  }

  const hlPodGeo = new THREE.BoxGeometry(0.48, 0.22, 0.12);
  const hlGeo = new THREE.BoxGeometry(0.36, 0.11, 0.14);
  const drlGeo = new THREE.BoxGeometry(0.42, 0.032, 0.145);
  const fogGeo = new THREE.BoxGeometry(0.22, 0.06, 0.14);
  const mirrorArmGeo = new THREE.BoxGeometry(0.24, 0.04, 0.22);
  const mirrorShellGeo = new THREE.BoxGeometry(0.16, 0.34, 0.12);
  const mirrorLedGeo = new THREE.BoxGeometry(0.04, 0.18, 0.13);
  for (const side of [-1, 1] as const) {
    const pod = new THREE.Mesh(hlPodGeo, assets.carGrilleMat);
    pod.position.set(side * 0.84, 0.94, 6.23);
    const hl = new THREE.Mesh(hlGeo, assets.headlightMat);
    hl.position.set(side * 0.84, 0.95, 6.25);
    const drl = new THREE.Mesh(drlGeo, assets.headlightMat);
    drl.position.set(side * 0.84, 0.85, 6.255);
    const fog = new THREE.Mesh(fogGeo, assets.neonAmberMat);
    fog.position.set(side * 0.96, 0.56, 6.34);

    // Authentic long-stalk exterior coach side-view mirrors
    const mirrorArmTop = new THREE.Mesh(mirrorArmGeo, assets.darkTrimMat);
    mirrorArmTop.position.set(side * 1.24, 2.38, 6.18);
    const mirrorArmBot = new THREE.Mesh(mirrorArmGeo, assets.darkTrimMat);
    mirrorArmBot.position.set(side * 1.24, 2.08, 6.18);
    const mirrorShell = new THREE.Mesh(mirrorShellGeo, assets.darkTrimMat);
    mirrorShell.position.set(side * 1.34, 2.22, 6.24);
    const mirrorLed = new THREE.Mesh(mirrorLedGeo, assets.neonAmberMat);
    mirrorLed.position.set(side * 1.40, 2.22, 6.24);
    group.add(pod, hl, drl, fog, mirrorArmTop, mirrorArmBot, mirrorShell, mirrorLed);
  }

  // 5b. Detailed Rear Coach Engine Facia, Vertical Ruby LED Taillight Clusters & License Plate (-Z)
  const rearWindow = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.66, 0.10), assets.carGlassMat);
  rearWindow.position.set(0, 2.26, -6.18);
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.38, 0.26), assets.darkTrimMat);
  rearBumper.position.set(0, 0.56, -6.18);
  const rearPlate = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.04), assets.licensePlateMat);
  rearPlate.position.set(0, 0.98, -6.20);
  group.add(rearWindow, rearBumper, rearPlate);
  for (const side of [-1, 1] as const) {
    const rPod = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.68, 0.10), assets.carGrilleMat);
    rPod.position.set(side * 0.98, 1.24, -6.18);
    const rTail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.52, 0.12), assets.taillightMat);
    rTail.position.set(side * 0.98, 1.28, -6.19);
    const rAmber = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.10, 0.125), assets.neonAmberMat);
    rAmber.position.set(side * 0.98, 0.96, -6.19);
    group.add(rPod, rTail, rAmber);
  }

  // 6. 6 Rubber wheels with alloy rims seated cleanly in wheel-arch housings + rear mudflaps (animated separately)
  const busWheelR = 0.44;
  const busArchGeo = new THREE.CylinderGeometry(0.51, 0.51, 0.18, 14, 1, false, 0, Math.PI);
  busArchGeo.rotateZ(Math.PI / 2);
  const mudFlapGeo = new THREE.BoxGeometry(0.32, 0.30, 0.04);
  const wheels: THREE.Group[] = [];
  for (const wz of [4.1, -2.6, -4.4]) {
    const archL = new THREE.Mesh(busArchGeo, assets.carGrilleMat);
    archL.position.set(-1.12, 0.44, wz);
    const archR = new THREE.Mesh(busArchGeo, assets.carGrilleMat);
    archR.position.set(1.12, 0.44, wz);
    group.add(archL, archR);
    if (wz < 0) {
      const flapL = new THREE.Mesh(mudFlapGeo, assets.darkTrimMat);
      flapL.position.set(-1.12, 0.24, wz - 0.48);
      const flapR = new THREE.Mesh(mudFlapGeo, assets.darkTrimMat);
      flapR.position.set(1.12, 0.24, wz - 0.48);
      group.add(flapL, flapR);
    }

    const wL = buildWheelMesh(assets, busWheelR, 0.30);
    wL.position.set(-1.14, busWheelR, wz);
    wL.userData.animated = true;
    const wR = buildWheelMesh(assets, busWheelR, 0.30);
    wR.position.set(1.14, busWheelR, wz);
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

  const flashConeMat = new THREE.MeshBasicMaterial({
    color: 0xfff5cc,
    transparent: true,
    opacity: 0.11,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const flashFlareMat = new THREE.MeshBasicMaterial({
    map: assets.celestialGlowTex,
    color: 0xffffff,
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const flashGroundMat = new THREE.MeshBasicMaterial({
    map: assets.celestialGlowTex,
    color: 0xfff0b3,
    transparent: true,
    opacity: 0.13,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const busBeamGeo = new THREE.ConeGeometry(1.35, 8.8, 12, 1, true);
  busBeamGeo.rotateX(-Math.PI / 2);
  const busFlareGeo = new THREE.PlaneGeometry(1.3, 1.3);
  const flashFlares: THREE.Mesh[] = [];
  for (const side of [-1, 1] as const) {
    const beam = new THREE.Mesh(busBeamGeo, flashConeMat);
    beam.position.set(side * 0.84, 0.88, 10.6);
    group.add(beam);
    const flare = new THREE.Mesh(busFlareGeo, flashFlareMat);
    flare.position.set(side * 0.84, 0.95, 6.38);
    flare.userData.animated = true;
    group.add(flare);
    flashFlares.push(flare);
  }
  const groundPool = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 9.6), flashGroundMat);
  groundPool.rotation.x = -Math.PI / 2;
  groundPool.position.set(0, 0.045, 10.8);
  group.add(groundPool);

  batchStaticSegmentGroup(group);

  group.userData.wheels = wheels;
  group.userData.flashConeMat = flashConeMat;
  group.userData.flashFlareMat = flashFlareMat;
  group.userData.flashGroundMat = flashGroundMat;
  group.userData.flashFlares = flashFlares;

  return group;
}

/**
 * Composite 9-part Pro Parkour-Ready Highway Low Barrier (Hand-Vaultable & Jumpable, Y: 0..1.05m)
 * Features weighted steel stanchion feet, ribbed top vault-grip handrail, and dual neon hand-target zones.
 */
export function buildLowBarrierGroup(assets: SharedAssets): THREE.Group {
  const group = new THREE.Group();

  // 1. Heavy Real-World Cast-Concrete Ballast Feet + Steel Anchor Shoes
  const footGeo = new THREE.BoxGeometry(0.42, 0.16, 1.02);
  const footL = new THREE.Mesh(footGeo, assets.concreteMat);
  footL.position.set(-0.98, 0.08, 0);
  footL.receiveShadow = true;
  const footR = new THREE.Mesh(footGeo, assets.concreteMat);
  footR.position.set(0.98, 0.08, 0);
  footR.receiveShadow = true;

  const shoeGeo = new THREE.BoxGeometry(0.26, 0.08, 0.34);
  const shoeL = new THREE.Mesh(shoeGeo, assets.bogieMat);
  shoeL.position.set(-0.98, 0.19, 0);
  const shoeR = new THREE.Mesh(shoeGeo, assets.bogieMat);
  shoeR.position.set(0.98, 0.19, 0);
  group.add(footL, footR, shoeL, shoeR);

  // 2. Galvanized Steel Vertical Stanchion I-Posts + Diagonal Stability Gussets
  const postGeo = new THREE.BoxGeometry(0.14, 0.84, 0.18);
  const postL = new THREE.Mesh(postGeo, assets.steelMat);
  postL.position.set(-0.98, 0.54, 0);
  const postR = new THREE.Mesh(postGeo, assets.steelMat);
  postR.position.set(0.98, 0.54, 0);

  const strutGeo = new THREE.BoxGeometry(0.08, 0.34, 0.12);
  const strutL = new THREE.Mesh(strutGeo, assets.darkTrimMat);
  strutL.position.set(-0.98, 0.28, 0.26);
  strutL.rotation.x = -0.62;
  const strutR = new THREE.Mesh(strutGeo, assets.darkTrimMat);
  strutR.position.set(0.98, 0.28, 0.26);
  strutR.rotation.x = -0.62;
  group.add(postL, postR, strutL, strutR);

  // 3. Lower Structural Crossbar & High-Visibility Reflective Highway Chevron Plank
  const lowerBar = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.08, 0.10), assets.darkTrimMat);
  lowerBar.position.set(0, 0.32, 0);
  const beam = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.44, 0.20), assets.hazardMat);
  beam.position.set(0, 0.66, 0);
  beam.castShadow = true;
  group.add(lowerBar, beam);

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

  // 5. Real-World Roadwork Amber Hazard Beacon Lenses (L/R) + Knurled Matte-Rubber Parkour Hand-Vault Grip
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
  const beaconLensGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.12, 10);
  beaconLensGeo.rotateX(Math.PI / 2);
  for (const sx of [-1.02, 1.02]) {
    const base = new THREE.Mesh(beaconBaseGeo, assets.darkTrimMat);
    base.position.set(sx, 0.97, 0);
    const lens = new THREE.Mesh(beaconLensGeo, assets.neonAmberMat);
    lens.position.set(sx, 1.07, 0.01);
    group.add(base, lens);
  }
  group.add(centerGrip, collarL, collarR);

  const shadow = new THREE.Mesh(assets.shadowGeo, assets.shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(2.9, 1.45, 1);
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

  // 1. Concrete Anchor Plinths + Heavy Galvanized Steel Gantry Columns + Corner Gussets
  const padGeo = new THREE.BoxGeometry(0.48, 0.18, 0.62);
  const padL = new THREE.Mesh(padGeo, assets.concreteMat);
  padL.position.set(-1.18, 0.09, 0);
  const padR = new THREE.Mesh(padGeo, assets.concreteMat);
  padR.position.set(1.18, 0.09, 0);
  group.add(padL, padR);

  const legGeo = new THREE.BoxGeometry(0.24, 3.22, 0.30);
  const legL = new THREE.Mesh(legGeo, assets.steelMat);
  legL.position.set(-1.18, 1.62, 0);
  legL.castShadow = true;
  const legR = new THREE.Mesh(legGeo, assets.steelMat);
  legR.position.set(1.18, 1.62, 0);
  legR.castShadow = true;

  const boltPlateGeo = new THREE.BoxGeometry(0.32, 0.12, 0.38);
  const plateL = new THREE.Mesh(boltPlateGeo, assets.bogieMat);
  plateL.position.set(-1.18, 0.22, 0);
  const plateR = new THREE.Mesh(boltPlateGeo, assets.bogieMat);
  plateR.position.set(1.18, 0.22, 0);
  group.add(legL, legR, plateL, plateR);

  // 2. Riveted Highway Overhead Sign Casing + Illuminated Highway Display Board
  const panel = new THREE.Mesh(new THREE.BoxGeometry(2.60, 1.46, 0.28), assets.darkTrimMat);
  panel.position.set(0, 2.04, 0);
  panel.castShadow = true;
  group.add(panel);

  if (assets.neonSignMats.length > 0) {
    const signMat = assets.neonSignMats[Math.abs(variant) % assets.neonSignMats.length];
    const bannerFace = new THREE.Mesh(new THREE.PlaneGeometry(2.42, 1.26), signMat);
    bannerFace.position.set(0, 2.04, 0.15);
    group.add(bannerFace);
  }

  // 3. Real-World Steel Overhead Truss Box + Dual Overhead Sign Floodlight Hoods
  const truss = new THREE.Mesh(new THREE.BoxGeometry(2.76, 0.30, 0.36), assets.steelMat);
  truss.position.set(0, 3.06, 0);
  const trussTopCap = new THREE.Mesh(new THREE.BoxGeometry(2.82, 0.08, 0.40), assets.bogieMat);
  trussTopCap.position.set(0, 3.24, 0);
  group.add(truss, trussTopCap);

  const hoodArmGeo = new THREE.BoxGeometry(0.08, 0.08, 0.42);
  const hoodLampGeo = new THREE.BoxGeometry(0.32, 0.10, 0.18);
  for (const lx of [-0.68, 0.68]) {
    const arm = new THREE.Mesh(hoodArmGeo, assets.darkTrimMat);
    arm.position.set(lx, 2.84, 0.30);
    const hood = new THREE.Mesh(hoodLampGeo, assets.bogieMat);
    hood.position.set(lx, 2.82, 0.50);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.12), assets.headlightMat);
    lamp.position.set(lx, 2.76, 0.50);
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

  // Outer rotating holographic runic containment halo
  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(type === 'nitro' ? 0.68 : 0.62, 0.044, 8, 24),
    accentMat,
  );
  const innerHoloRing = new THREE.Mesh(
    new THREE.TorusGeometry(type === 'nitro' ? 0.56 : 0.5, 0.02, 6, 20),
    assets.neonCyanMat,
  );
  innerHoloRing.rotation.x = Math.PI * 0.16;
  group.add(outerRing, innerHoloRing);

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

    const fieldSpark = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), assets.neonCyanMat);
    fieldSpark.position.set(0, 0.26, 0);
    group.add(arc, legL, legR, coilL, coilR, tipL, tipR, fieldSpark);
  } else if (type === 'multiplier') {
    // 3D Runic Gyroscope Core: luminous diamond prism inside dual tilted metallic gimbal rings
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.27, 0), assets.multiplierCoreMat);
    core.scale.set(0.88, 1.25, 0.88);
    const gimbalA = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.036, 8, 22), assets.coinRimMat);
    gimbalA.rotation.x = Math.PI / 3;
    const gimbalB = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.028, 8, 22), assets.neonAmberMat);
    gimbalB.rotation.y = Math.PI / 3;
    const nodeGeo = new THREE.OctahedronGeometry(0.065, 0);
    for (const sx of [-0.38, 0.38]) {
      const node = new THREE.Mesh(nodeGeo, assets.neonCyanMat);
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

    // Secondary tilted supersonic shock-ring
    const shockRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.022, 8, 22), assets.neonAmberMat);
    shockRing.rotation.set(Math.PI * 0.42, 0.35, 0);

    nitroRig.add(clampTop, clampBot, plasmaCore, shockRing);
    group.add(nitroRig);
  } else {
    // Detailed 3D Mini Anti-Grav Hoverboard Skill Artifact with twin rear thrusters
    const boardGroup = new THREE.Group();
    boardGroup.rotation.set(0.28, -0.35, 0.24);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.72), assets.darkTrimMat);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.04, 0.66), accentMat);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.075, 0.44), assets.neonCyanMat);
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
export function buildPlayerHoverboardGroup(trail: HoverboardTrailConfig): {
  group: THREE.Group;
  glowMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();

  // Classic warm laminated walnut-maple wood ply edge core
  const woodCoreMat = new THREE.MeshStandardMaterial({
    color: 0xb86f3b,
    roughness: 0.34,
    metalness: 0.12,
  });
  // Authentic matte grainy black skateboard grip-tape top deck
  const gripTapeMat = new THREE.MeshStandardMaterial({
    color: 0x161b26,
    roughness: 0.92,
    metalness: 0.06,
  });
  // Brushed aluminum/chrome trim rails & hardware
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xdbe4f0,
    roughness: 0.2,
    metalness: 0.92,
  });
  const footpadMat = new THREE.MeshStandardMaterial({
    color: 0x263144,
    roughness: 0.78,
    metalness: 0.2,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: trail.primaryHex,
    emissive: trail.primaryHex,
    emissiveIntensity: 1.85,
    roughness: 0.18,
  });
  const noseLedMat = new THREE.MeshBasicMaterial({
    color: 0xfff7e6,
    toneMapped: false,
  });
  const plasmaMat = new THREE.MeshBasicMaterial({
    color: trail.primaryHex,
    transparent: true,
    opacity: 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // 1. Sculpted classic curved cruiser board silhouette (rounded kicktail + tapered nose)
  const deckShape = new THREE.Shape();
  deckShape.moveTo(0, 1.06); // sleek front nose
  deckShape.bezierCurveTo(0.28, 1.0, 0.39, 0.68, 0.39, 0.22);
  deckShape.lineTo(0.37, -0.52);
  deckShape.bezierCurveTo(0.35, -0.82, 0.22, -0.98, 0, -0.98); // rounded classic tail
  deckShape.bezierCurveTo(-0.22, -0.98, -0.35, -0.82, -0.37, -0.52);
  deckShape.lineTo(-0.39, 0.22);
  deckShape.bezierCurveTo(-0.39, 0.68, -0.28, 1.0, 0, 1.06);
  deckShape.closePath();

  const woodDeckGeo = new THREE.ExtrudeGeometry(deckShape, {
    depth: 0.068,
    bevelEnabled: true,
    bevelSize: 0.018,
    bevelThickness: 0.014,
    bevelSegments: 2,
  });
  woodDeckGeo.rotateX(-Math.PI / 2);
  const woodDeck = new THREE.Mesh(woodDeckGeo, woodCoreMat);
  woodDeck.position.set(0, -0.034, 0);
  group.add(woodDeck);

  // 2. Inset Matte Grip-Tape Top Surface + Classic Racing Center Stripe
  const gripGeo = new THREE.ExtrudeGeometry(deckShape, {
    depth: 0.014,
    bevelEnabled: false,
  });
  gripGeo.rotateX(-Math.PI / 2);
  gripGeo.scale(0.89, 1.0, 0.92);
  const gripSurface = new THREE.Mesh(gripGeo, gripTapeMat);
  gripSurface.position.set(0, 0.044, 0.0);
  group.add(gripSurface);

  // Classic double cream-chrome racing pin-stripes + luminous center spine
  const spineGlow = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.018, 1.56), glowMat);
  spineGlow.position.set(0, 0.056, -0.02);
  group.add(spineGlow);
  for (const sx of [-0.068, 0.068]) {
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.016, 1.5), chromeMat);
    pin.position.set(sx, 0.055, -0.02);
    group.add(pin);
  }

  // 3. Sculpted Ergonomic Stance Footpads (front & rear textured pads with chrome heel cleats)
  const buildFootpad = (zPos: number, yaw: number) => {
    const padGroup = new THREE.Group();
    padGroup.position.set(0, 0.062, zPos);
    padGroup.rotation.y = yaw;

    const padBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.022, 0.28), footpadMat);
    const padTrim = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.014, 0.31), chromeMat);
    padTrim.position.y = -0.005;
    // Tactile grip ribs across the stance pad
    for (let r = -2; r <= 2; r++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.01, 0.024), gripTapeMat);
      rib.position.set(0, 0.014, r * 0.05);
      padGroup.add(rib);
    }
    padGroup.add(padBase, padTrim);
    group.add(padGroup);
  };
  buildFootpad(-0.36, -0.14); // Front lead foot stance pad
  buildFootpad(0.34, 0.14); // Rear kick foot stance pad

  // 4. Brushed Chrome Side Rail Bumpers + Luminous Edge Strips + Front Nose Headlight Bar
  for (const side of [-1, 1] as const) {
    const chromeRail = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.052, 1.24), chromeMat);
    chromeRail.position.set(side * 0.395, 0.004, 0.04);
    const neonRail = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.026, 1.18), glowMat);
    neonRail.position.set(side * 0.412, 0.01, 0.04);
    group.add(chromeRail, neonRail);
  }
  const noseBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.028, 0.045), noseLedMat);
  noseBar.position.set(0, 0.015, -1.03);
  group.add(noseBar);

  // 5. Underside Twin Anti-Grav Repulsor Discs & Angled Alloy Stabilizer Fins
  const repulsorHousingGeo = new THREE.CylinderGeometry(0.22, 0.25, 0.055, 16);
  const repulsorRingGeo = new THREE.TorusGeometry(0.2, 0.022, 8, 18);
  repulsorRingGeo.rotateX(Math.PI / 2);
  for (const rz of [-0.42, 0.38]) {
    const housing = new THREE.Mesh(repulsorHousingGeo, chromeMat);
    housing.position.set(0, -0.058, rz);
    const ring = new THREE.Mesh(repulsorRingGeo, glowMat);
    ring.position.set(0, -0.088, rz);
    group.add(housing, ring);
  }

  // 6. Twin Rear Brushed-Titanium Turbine Thrusters + Pulsing Plasma Exhaust Cones
  const podGeo = new THREE.CylinderGeometry(0.078, 0.095, 0.32, 14);
  podGeo.rotateX(Math.PI / 2);
  const flameGeo = new THREE.ConeGeometry(0.082, 0.56, 12);
  flameGeo.rotateX(Math.PI / 2);
  const thrusterFlames: THREE.Mesh[] = [];
  for (const sx of [-0.19, 0.19]) {
    const pod = new THREE.Mesh(podGeo, chromeMat);
    pod.position.set(sx, -0.028, 0.84);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.084, 0.018, 8, 16), glowMat);
    ring.position.set(sx, -0.028, 0.99);
    const flame = new THREE.Mesh(flameGeo, plasmaMat);
    flame.position.set(sx, -0.028, 1.26);
    group.add(pod, ring, flame);
    thrusterFlames.push(flame);
  }

  group.userData.thrusterFlames = thrusterFlames;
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
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.14, 6.2, 8), assets.steelMat);
  pole.position.y = 3.1;
  pole.castShadow = true;

  const basePlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.35, 8), assets.darkTrimMat);
  basePlinth.position.y = 0.175;

  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.12, 0.12), assets.steelMat);
  arm.position.set(-side * 0.85, 6.15, 0);

  const housing = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.15, 0.32), assets.darkTrimMat);
  housing.position.set(-side * 1.55, 6.1, 0);

  // Night-activated high-output LED streetlamp bulb
  const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.24), bulbMat);
  bulb.position.set(-side * 1.55, 6.01, 0);

  // Volumetric downward light beam cone (additive, visible at evening/night)
  const lightCone = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 2.25, 5.95, 12, 1, true),
    coneMat,
  );
  lightCone.position.set(-side * 1.62, 3.02, 0);

  // Warm radial streetlight pool cast onto the asphalt shoulder (world y ~= 0.028)
  const lightPool = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 5.8), poolMat);
  lightPool.rotation.x = -Math.PI / 2;
  lightPool.position.set(-side * 1.78, -0.132, 0);

  const accentList = [
    assets.neonCyanMat,
    assets.neonAmberMat,
    assets.neonMagentaMat,
    assets.neonEmeraldMat,
  ];
  const lampAccentMat = accentList[Math.abs(index) % accentList.length];
  const poleCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.118, 0.118, 0.2, 10),
    lampAccentMat,
  );
  poleCollar.position.y = 4.25;

  // Vertical streetlamp cyber banner flag
  const banner = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.25, 0.4), lampAccentMat);
  banner.position.set(-side * 0.28, 4.7, 0);

  // Soft grounded contact shadow beneath streetlamp base plinth
  const poleShadow = new THREE.Mesh(assets.shadowGeo, assets.shadowMat);
  poleShadow.rotation.x = -Math.PI / 2;
  poleShadow.scale.set(1.35, 1.35, 1);
  poleShadow.position.set(0, 0.018, 0);

  // Ensure lightPool texture reference is bound via textures param cleanly
  if (!poolMat.map) poolMat.map = textures.lightPool;

  lamp.add(poleShadow, basePlinth, pole, arm, housing, bulb, lightCone, lightPool, poleCollar, banner);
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
 * Realistic 12+ Part Organic Avenue Tree with Granite Planter Bed, Root-Flared Bark Trunk,
 * Forked Branches & Multi-Layered Botanical Leaf Canopy (Lush Emerald / Sakura / Golden Maple / Mint)
 */
function buildStreetTree(assets: SharedAssets, seed: number): THREE.Group {
  const tree = new THREE.Group();
  const palette = assets.treeFoliagePalettes[Math.abs(seed) % assets.treeFoliagePalettes.length];

  // 1. Raised warm terracotta & cream stone planter + soil bed + colorful blooming flowers
  const planterBox = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.32, 2.15), assets.terracottaMat);
  planterBox.position.y = 0.16;
  planterBox.receiveShadow = true;
  const planterTrim = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.07, 2.24), assets.creamTrimMat);
  planterTrim.position.y = 0.31;
  const soilBed = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.31, 1.86), assets.treeSoilMat);
  soilBed.position.y = 0.16;
  tree.add(planterBox, planterTrim, soilBed);

  // Colorful classic flower clusters nestled inside the planter around the trunk
  const flowerGeo = new THREE.DodecahedronGeometry(0.14, 0);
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
    bloom.position.set(fx, 0.4, fz);
    bloom.scale.set(1.15, 0.85, 1.15);
    tree.add(bloom);
  }

  // 2. Root-flared gnarled bark trunk (no heavy tree shadow pass overhead — ground contact shadows carry depth cleanly)
  const trunk = new THREE.Mesh(createTreeTrunkLathe(), assets.treeBarkMat);
  trunk.position.y = 0.24;
  tree.add(trunk);

  // 3. 3 Forked primary wooden limbs reaching outward into the crown
  const branchGeo = new THREE.CylinderGeometry(0.05, 0.095, 1.45, 6);
  for (let b = 0; b < 3; b++) {
    const yaw = (b * Math.PI * 2) / 3 + (seed % 5) * 0.45;
    const branchPivot = new THREE.Group();
    branchPivot.position.set(0, 2.15, 0);
    branchPivot.rotation.y = yaw;
    branchPivot.rotation.z = 0.62;
    const limb = new THREE.Mesh(branchGeo, assets.treeBarkMat);
    limb.position.y = 0.68;
    branchPivot.add(limb);
    tree.add(branchPivot);
  }

  // 4. Organic perturbed botanical leaf clusters (detail=1 cuts 75% of tree triangles while keeping lush silhouette)
  const canopyGeo = new THREE.IcosahedronGeometry(1, 1);
  const posAttr = canopyGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vy = posAttr.getY(i);
    const vz = posAttr.getZ(i);
    const n = Math.sin(vx * 7.3 + vy * 5.1 + seed) * Math.cos(vz * 6.7 - vy * 4.3);
    const s = 1.0 + n * 0.16;
    posAttr.setXYZ(i, vx * s, vy * s, vz * s);
  }
  canopyGeo.computeVertexNormals();

  const clusters = [
    { x: 0.0, y: 3.35, z: 0.0, sx: 1.44, sy: 0.72, sz: 1.38, hi: false },
    { x: -1.02, y: 3.16, z: 0.58, sx: 1.04, sy: 0.66, sz: 0.98, hi: false },
    { x: 1.06, y: 3.22, z: -0.48, sx: 1.08, sy: 0.68, sz: 1.02, hi: false },
    { x: 0.38, y: 3.12, z: 1.0, sx: 0.98, sy: 0.64, sz: 1.0, hi: false },
    { x: -0.48, y: 3.24, z: -0.96, sx: 1.02, sy: 0.65, sz: 0.96, hi: false },
    { x: -0.62, y: 3.88, z: 0.42, sx: 0.96, sy: 0.62, sz: 0.9, hi: true },
    { x: 0.68, y: 3.96, z: -0.3, sx: 0.92, sy: 0.6, sz: 0.94, hi: true },
    { x: -0.14, y: 4.36, z: -0.16, sx: 0.88, sy: 0.56, sz: 0.86, hi: true },
    { x: 0.36, y: 4.22, z: 0.38, sx: 0.82, sy: 0.54, sz: 0.84, hi: true },
    { x: 0.16, y: 3.76, z: -0.68, sx: 0.86, sy: 0.58, sz: 0.84, hi: true },
  ];

  for (let c = 0; c < clusters.length; c++) {
    const cl = clusters[c];
    const leaf = new THREE.Mesh(canopyGeo, cl.hi ? palette.highlight : palette.base);
    leaf.position.set(cl.x, cl.y, cl.z);
    leaf.scale.set(cl.sx, cl.sy, cl.sz);
    leaf.rotation.set(((seed + c) % 4) * 0.28, ((seed + c) % 7) * 0.62, 0.14);
    leaf.receiveShadow = true;
    tree.add(leaf);
  }

  tree.rotation.y = (seed * 1.1) % (Math.PI * 2);
  return tree;
}

/**
 * Low-Poly Composite 11-Part Holographic Metro Information Kiosk
 * Grounded octagonal emitter plinth, inclined touchscreen deck, dual titanium stanchions,
 * floating translucent metro route hologram pane, and animated holographic orbit crown.
 */
function buildHolographicKiosk(
  assets: SharedAssets,
  facingSide: -1 | 1,
  primaryMat: THREE.MeshStandardMaterial,
  secondaryMat: THREE.MeshStandardMaterial,
  seed: number,
): THREE.Group {
  const kiosk = new THREE.Group();

  // 1. Grounded octagonal low-poly pedestal base + perimeter glow ring
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.72, 0.26, 8),
    assets.darkTrimMat,
  );
  plinth.position.y = 0.13;
  plinth.castShadow = true;
  plinth.receiveShadow = true;

  const baseRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.66, 0.68, 0.05, 8),
    primaryMat,
  );
  baseRing.position.y = 0.04;

  // 2. Central structural spine + angled brushed-steel side stanchions
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.05, 0.56), assets.darkTrimMat);
  spine.position.y = 0.76;
  for (const sz of [-0.54, 0.54]) {
    const stanchion = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.38, 0.12), assets.steelMat);
    stanchion.position.set(0, 1.44, sz);
    stanchion.castShadow = true;
    const edgeGlow = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.85, 0.05), secondaryMat);
    edgeGlow.position.set(-facingSide * 0.07, 1.62, sz);
    kiosk.add(stanchion, edgeGlow);
  }

  // 3. Inclined tactile smart touchscreen console deck at pedestrian waist height
  const consoleDeck = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.96), assets.steelMat);
  consoleDeck.position.set(-facingSide * 0.22, 1.12, 0);
  consoleDeck.rotation.z = facingSide * 0.42;

  const consolePad = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.04, 0.8), primaryMat);
  consolePad.position.set(-facingSide * 0.25, 1.17, 0);
  consolePad.rotation.z = facingSide * 0.42;

  // 4. Floating Double-Sided Holographic Metro Map Screen + Projector Emitter Bars
  const holoScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 1.54), assets.holoKioskMat);
  holoScreen.position.set(-facingSide * 0.06, 2.02, 0);
  holoScreen.rotation.y = -facingSide * (Math.PI / 2);

  const lowerEmitter = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 1.2), primaryMat);
  lowerEmitter.position.set(-facingSide * 0.06, 1.25, 0);
  const upperEmitter = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 1.2), primaryMat);
  upperEmitter.position.set(-facingSide * 0.06, 2.78, 0);

  // 5. Sleek cantilevered low-poly canopy cap + animated spinning hexagonal holographic crest
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 1.48), assets.darkTrimMat);
  canopy.position.set(-facingSide * 0.06, 2.9, 0);
  const canopyTrim = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.06, 1.52), secondaryMat);
  canopyTrim.position.set(-facingSide * 0.06, 2.99, 0);

  const holoOrbit = new THREE.Mesh(
    new THREE.TorusGeometry(0.4, 0.032, 6, 6),
    primaryMat,
  );
  holoOrbit.position.set(-facingSide * 0.06, 3.38, 0);
  holoOrbit.rotation.x = Math.PI * 0.42;
  holoOrbit.userData.animated = true;
  holoOrbit.userData.animKind = 'rotor';
  holoOrbit.userData.spinSpeed = (seed % 2 === 0 ? 1 : -1) * 1.9;

  const holoCore = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.32), secondaryMat);
  holoCore.position.set(-facingSide * 0.06, 3.38, 0);
  holoCore.rotation.y = Math.PI / 4;
  holoCore.userData.animated = true;
  holoCore.userData.animKind = 'beacon';
  holoCore.userData.phase = (seed * 1.4) % (Math.PI * 2);

  kiosk.add(
    plinth,
    baseRing,
    spine,
    consoleDeck,
    consolePad,
    holoScreen,
    lowerEmitter,
    upperEmitter,
    canopy,
    canopyTrim,
    holoOrbit,
    holoCore,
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

  // Luminous top & bottom high-tech LED frame rails
  const hRailGeo = new THREE.BoxGeometry(screenW + 1.0, 0.16, 0.58);
  const topRail = new THREE.Mesh(hRailGeo, accentMat);
  topRail.position.set(0, screenH * 0.5 + 0.44, -0.18);
  const botRail = new THREE.Mesh(hRailGeo, accentMat);
  botRail.position.set(0, -screenH * 0.5 - 0.44, -0.18);

  // Side vertical titanium edge brackets
  const vRailGeo = new THREE.BoxGeometry(0.18, screenH + 0.86, 0.58);
  const leftRail = new THREE.Mesh(vRailGeo, assets.steelMat);
  leftRail.position.set(-screenW * 0.5 - 0.44, 0, -0.18);
  const rightRail = new THREE.Mesh(vRailGeo, assets.steelMat);
  rightRail.position.set(screenW * 0.5 + 0.44, 0, -0.18);

  // Overhead technical broadcast transceiver mast & signal nodes
  const transBar = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.22, 0.28), assets.steelMat);
  transBar.position.set(0, screenH * 0.5 + 0.72, -0.2);
  const transLight = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 0.32), assets.neonCyanMat);
  transLight.position.set(0, screenH * 0.5 + 0.88, -0.2);

  // Crisp self-illuminated giant widescreen LCD panel (never washed out or shadowed)
  const displayPlane = new THREE.Mesh(new THREE.PlaneGeometry(screenW, screenH), screenMat);
  displayPlane.position.z = 0.02;

  tv.add(chassis, topRail, botRail, leftRail, rightRail, transBar, transLight, displayPlane);
  // Orient facing the boulevard and angle slightly toward the oncoming runner (+Z) for super clear readability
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
  districtSecondaryMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const bGroup = new THREE.Group();
  // Favor sleek photorealistic smoked-glass towers blended with weathered stone/concrete facades
  const useClassicFacade = !isGlass && Math.abs(seed) % 2 === 0;
  const mainMat = useClassicFacade
    ? assets.classicBuildingMats[Math.abs(seed) % assets.classicBuildingMats.length]
    : assets.glassTowerMat;
  const trimMat = useClassicFacade ? assets.creamTrimMat : assets.steelMat;
  const awningMat = assets.classicAwningMats[Math.abs(seed) % assets.classicAwningMats.length];
  const accentMat = seed % 2 === 0 ? districtPrimaryMat : districtSecondaryMat;
  const secondaryAccent = seed % 2 === 0 ? districtSecondaryMat : districtPrimaryMat;

  const podiumH = 4.4;
  const podium = new THREE.Mesh(
    new THREE.BoxGeometry(width + 1.2, podiumH, depth + 1.2),
    useClassicFacade ? assets.creamTrimMat : assets.glassTowerMat,
  );
  podium.position.set(0, podiumH * 0.5, 0);
  podium.castShadow = true;
  podium.receiveShadow = true;
  const podiumCornice = new THREE.Mesh(
    new THREE.BoxGeometry(width + 1.65, 0.48, depth + 1.65),
    trimMat,
  );
  podiumCornice.position.set(0, podiumH, 0);
  const storefrontGlass = new THREE.Mesh(
    new THREE.BoxGeometry(width + 1.32, 2.75, depth * 0.82),
    assets.glassTowerMat,
  );
  storefrontGlass.position.set(0, 1.75, 0);
  bGroup.add(podium, podiumCornice, storefrontGlass);

  // Classic colorful sloped striped storefront awning + boulevard signage facing the footpath
  const facingX = -roadSide * (width * 0.5 + 0.92);
  const awning = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.24, depth * 0.82), awningMat);
  awning.position.set(facingX, 3.25, 0);
  awning.rotation.z = roadSide * 0.24;
  bGroup.add(awning);

  if (assets.neonSignMats.length > 0) {
    const signMat = assets.neonSignMats[Math.abs(seed) % assets.neonSignMats.length];
    const signBoard = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 2.65), signMat);
    signBoard.position.set(facingX - roadSide * 0.18, podiumH + 2.4, 0);
    signBoard.rotation.y = -roadSide * (Math.PI / 2);
    bGroup.add(signBoard);
  }

  // Giant Live Building LCD TV mounted high on skyscraper facade (cycles APEX TECH / RGM ARENA / Leaderboard / Loading / Intro!)
  const lcdChannels = [
    assets.apexArenaBillboardMat,
    assets.lcdLeaderboardMat,
    assets.apexArenaBillboardMat,
    assets.lcdLoadingMat,
    assets.lcdIntroMat,
  ];
  const lcdMat = lcdChannels[Math.abs(seed) % lcdChannels.length];
  const giantLcd = buildGiantBuildingLcdTv(assets, lcdMat, roadSide, accentMat);
  giantLcd.position.set(-roadSide * (width * 0.5 + 1.25), Math.min(height * 0.52 + 5.2, 13.8), 0.2);
  bGroup.add(giantLcd);

  // Soft grounded ambient shadow skirt beneath skyscraper podium
  const podiumShadow = new THREE.Mesh(assets.shadowGeo, assets.shadowMat);
  podiumShadow.rotation.x = -Math.PI / 2;
  podiumShadow.scale.set(width + 3.2, depth + 3.2, 1);
  podiumShadow.position.set(0, 0.195, 0);
  bGroup.add(podiumShadow);

  // Primary classic colorful architectural shaft with crisp cream stone cornices & subtle accent lines
  const shaftH = height * 0.72;
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(width, shaftH, depth), mainMat);
  shaft.position.set(0, podiumH + shaftH * 0.5, 0);
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  bGroup.add(shaft);

  const ledgeGeo = new THREE.BoxGeometry(width + 0.95, 0.52, depth + 0.95);
  const midLedge = new THREE.Mesh(ledgeGeo, trimMat);
  midLedge.position.set(0, podiumH + shaftH * 0.52, 0);
  const midGlow = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.98, 0.16, depth + 0.98),
    secondaryAccent,
  );
  midGlow.position.set(0, podiumH + shaftH * 0.52 + 0.34, 0);
  const topLedge = new THREE.Mesh(ledgeGeo, trimMat);
  topLedge.position.set(0, podiumH + shaftH, 0);
  const crownGlow = new THREE.Mesh(
    new THREE.BoxGeometry(width + 1.0, 0.22, depth + 1.0),
    accentMat,
  );
  crownGlow.position.set(0, podiumH + shaftH + 0.38, 0);
  bGroup.add(midLedge, midGlow, topLedge, crownGlow);

  // Sleek titanium architectural glass-curtain ribs on all facades
  const finGeo = new THREE.BoxGeometry(0.45, shaftH, 0.45);
  const finOffsets = [-depth * 0.34, 0, depth * 0.34];
  for (const zOff of finOffsets) {
    const finL = new THREE.Mesh(finGeo, assets.steelMat);
    finL.position.set(-width * 0.5 - 0.14, podiumH + shaftH * 0.5, zOff);
    const finR = new THREE.Mesh(finGeo, assets.steelMat);
    finR.position.set(width * 0.5 + 0.14, podiumH + shaftH * 0.5, zOff);
    bGroup.add(finL, finR);
  }

  // Animated Glass Express Elevator Shaft Rail & Illuminated Moving Elevator Pod (road-facing facade)
  const railX = -roadSide * (width * 0.5 + 0.34);
  const elevRail = new THREE.Mesh(new THREE.BoxGeometry(0.14, shaftH * 0.92, 0.32), assets.steelMat);
  elevRail.position.set(railX, podiumH + shaftH * 0.5, -depth * 0.22);
  bGroup.add(elevRail);

  const elevPod = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 1.55, 0.96),
    seed % 2 === 0 ? assets.neonCyanMat : assets.neonAmberMat,
  );
  elevPod.position.set(railX - roadSide * 0.12, podiumH + shaftH * 0.5, -depth * 0.22);
  elevPod.userData.animated = true;
  elevPod.userData.animKind = 'elevator';
  elevPod.userData.baseY = podiumH + 2.2;
  elevPod.userData.travelY = Math.max(6, shaftH - 3.5);
  elevPod.userData.speed = 0.45 + (Math.abs(seed) % 4) * 0.14;
  elevPod.userData.phase = (seed * 1.7) % (Math.PI * 2);
  bGroup.add(elevPod);

  // Vertical glowing energy strip along front glass corner
  const cornerGlow = new THREE.Mesh(new THREE.BoxGeometry(0.2, shaftH * 0.92, 0.24), accentMat);
  cornerGlow.position.set(-roadSide * (width * 0.5 + 0.28), podiumH + shaftH * 0.5, depth * 0.44);
  bGroup.add(cornerGlow);

  // Setback Upper Glass Atrium Crown
  const upperH = height * 0.28;
  const upperW = width * 0.72;
  const upperD = depth * 0.72;
  const upper = new THREE.Mesh(new THREE.BoxGeometry(upperW, upperH, upperD), mainMat);
  upper.position.set(0, podiumH + shaftH + upperH * 0.5, 0);
  bGroup.add(upper);

  const roofY = podiumH + shaftH + upperH;
  const roofTrim = new THREE.Mesh(
    new THREE.BoxGeometry(upperW + 0.4, 0.28, upperD + 0.4),
    accentMat,
  );
  roofTrim.position.set(0, roofY + 0.14, 0);
  // Architectural rooftop mechanical HVAC penthouse & steel parapet framing (static-batched at 0 extra draw calls)
  const hvacPenthouse = new THREE.Mesh(
    new THREE.BoxGeometry(upperW * 0.44, 1.35, upperD * 0.42),
    assets.darkTrimMat,
  );
  hvacPenthouse.position.set(upperW * 0.16, roofY + 0.68, -upperD * 0.14);
  const hvacUnitB = new THREE.Mesh(
    new THREE.BoxGeometry(upperW * 0.26, 0.85, upperD * 0.26),
    assets.steelMat,
  );
  hvacUnitB.position.set(-upperW * 0.22, roofY + 0.42, upperD * 0.18);
  bGroup.add(roofTrim, hvacPenthouse, hvacUnitB);

  // Rotating Futuristic Hologram Halo Ring hovering above every tower roof
  const haloRing = new THREE.Mesh(
    new THREE.TorusGeometry(Math.min(upperW, upperD) * 0.42, 0.18, 8, 22),
    secondaryAccent,
  );
  haloRing.position.set(0, roofY + 1.85, 0);
  haloRing.rotation.x = Math.PI * 0.38;
  haloRing.userData.animated = true;
  haloRing.userData.animKind = 'rotor';
  haloRing.userData.spinSpeed = (seed % 2 === 0 ? 1 : -1) * (0.9 + (Math.abs(seed) % 3) * 0.35);
  bGroup.add(haloRing);

  // Sky-Spire + Pulsing Aviation Beacon
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.24, 6.2, 8), assets.steelMat);
  spire.position.set(0, roofY + 3.1, 0);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), accentMat);
  beacon.position.set(0, roofY + 6.3, 0);
  beacon.userData.animated = true;
  beacon.userData.animKind = 'beacon';
  beacon.userData.phase = (seed * 1.1) % (Math.PI * 2);
  bGroup.add(spire, beacon);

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
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.82, 10), assets.darkTrimMat);
  post.position.y = 0.41;
  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 0.12, 10),
    useCyan ? assets.neonCyanMat : assets.neonAmberMat,
  );
  band.position.y = 0.66;
  bol.add(post, band);
  return bol;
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
 * Futuristic Cyber-Runic Energy Pylon / Obelisk with Glowing Glyph Core & Runic Halo
 */
function buildRunicPylon(
  assets: SharedAssets,
  primaryMat: THREE.MeshStandardMaterial,
  secondaryMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const pylon = new THREE.Group();
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.28, 1.15), assets.darkTrimMat);
  plinth.position.y = 0.14;
  const plinthTrim = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 1.2), primaryMat);
  plinthTrim.position.y = 0.29;

  const runeColumn = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.55, 0.68), assets.runicMat);
  runeColumn.position.y = 1.56;

  const ribGeo = new THREE.BoxGeometry(0.76, 0.1, 0.76);
  for (const ry of [0.85, 1.65, 2.45]) {
    const rib = new THREE.Mesh(ribGeo, assets.steelMat);
    rib.position.y = ry;
    pylon.add(rib);
  }

  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), secondaryMat);
  crystal.scale.set(0.85, 1.35, 0.85);
  crystal.position.y = 3.32;

  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.036, 8, 22), primaryMat);
  halo.position.y = 3.32;
  halo.rotation.set(Math.PI * 0.28, Math.PI * 0.18, 0);

  pylon.add(plinth, plinthTrim, runeColumn, crystal, halo);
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

  group.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    // Skip any mesh marked animated OR living inside an animated ancestor sub-group (rotors, wheels, strobes)
    let cursor: THREE.Object3D | null = obj;
    while (cursor && cursor !== group) {
      if (cursor.userData?.animated) {
        if (cursor === obj) {
          if (obj.userData.animKind === 'elevator') animatedElevators.push(obj);
          else if (obj.userData.animKind === 'rotor') animatedRotors.push(obj);
          else if (obj.userData.animKind === 'beacon') animatedBeacons.push(obj);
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

  // 1. 3-Lane Weathered Charcoal Asphalt Highway Surface (thermoplastic painted shoulders & dashes baked cleanly in roadAlbedo)
  const road = new THREE.Mesh(new THREE.PlaneGeometry(11.4, segmentLength), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.receiveShadow = true;
  group.add(road);

  // Authentic Raised Highway Cat's-Eye Reflector Studs along dashed lane lines (x = +/- 1.72)
  const studBodyGeo = new THREE.BoxGeometry(0.14, 0.022, 0.18);
  const studLensGeo = new THREE.BoxGeometry(0.09, 0.015, 0.06);
  for (const sz of [-12, -4, 4, 12]) {
    for (const sx of [-1.72, 1.72]) {
      const body = new THREE.Mesh(studBodyGeo, assets.darkTrimMat);
      body.position.set(sx, 0.011, sz);
      const lens = new THREE.Mesh(studLensGeo, assets.alloyRimMat);
      lens.position.set(sx, 0.02, sz + 0.03);
      group.add(body, lens);
    }
  }

  // Recessed cast-iron gutter storm drain grates along curb edges
  const drainGeo = new THREE.BoxGeometry(0.44, 0.02, 0.85);
  const drainL = new THREE.Mesh(drainGeo, assets.darkTrimMat);
  drainL.position.set(-5.36, 0.01, 0);
  const drainR = new THREE.Mesh(drainGeo, assets.darkTrimMat);
  drainR.position.set(5.36, 0.01, 0);
  group.add(drainL, drainR);

  // 2. Raised Weathered Concrete Road Curbs & Realistic Highway Delineator Reflector Tabs
  const curbGeo = new THREE.BoxGeometry(0.55, 0.32, segmentLength);
  const curbL = new THREE.Mesh(curbGeo, assets.concreteMat);
  curbL.position.set(-5.95, 0.14, 0);
  curbL.receiveShadow = true;
  const curbR = new THREE.Mesh(curbGeo, assets.concreteMat);
  curbR.position.set(5.95, 0.14, 0);
  curbR.receiveShadow = true;
  group.add(curbL, curbR);

  const curbMarkerGeo = new THREE.BoxGeometry(0.05, 0.08, 0.24);
  for (const cz of [-10, 2]) {
    const caL = new THREE.Mesh(curbMarkerGeo, assets.neonAmberMat);
    caL.position.set(-5.68, 0.24, cz);
    const caR = new THREE.Mesh(curbMarkerGeo, assets.alloyRimMat);
    caR.position.set(5.68, 0.24, cz);
    group.add(caL, caR);
  }

  // Photorealistic Galvanized Steel Highway W-Beam Safety Guardrails & Support Posts framing the forward camera corridor
  const guardRailGeo = new THREE.BoxGeometry(0.11, 0.24, segmentLength);
  const guardRailL = new THREE.Mesh(guardRailGeo, assets.steelMat);
  guardRailL.position.set(-6.08, 0.66, 0);
  const guardRailR = new THREE.Mesh(guardRailGeo, assets.steelMat);
  guardRailR.position.set(6.08, 0.66, 0);
  group.add(guardRailL, guardRailR);

  const guardPostGeo = new THREE.BoxGeometry(0.1, 0.64, 0.12);
  for (const pz of [-12, -4, 4, 12]) {
    const postL = new THREE.Mesh(guardPostGeo, assets.darkTrimMat);
    postL.position.set(-6.14, 0.44, pz);
    const postR = new THREE.Mesh(guardPostGeo, assets.darkTrimMat);
    postR.position.set(6.14, 0.44, pz);
    group.add(postL, postR);
  }

  // Overhead Metropolitan Expressway Lane-Control Gantry Arch on alternating segments (frames forward horizon sightline cleanly at y=6.95)
  if (index % 2 === 1) {
    const gantryPillarGeo = new THREE.BoxGeometry(0.38, 7.2, 0.42);
    const gantryPillarL = new THREE.Mesh(gantryPillarGeo, assets.darkTrimMat);
    gantryPillarL.position.set(-6.55, 3.6, -6);
    const gantryPillarR = new THREE.Mesh(gantryPillarGeo, assets.darkTrimMat);
    gantryPillarR.position.set(6.55, 3.6, -6);

    const gantryBeamGeo = new THREE.BoxGeometry(13.5, 0.44, 0.48);
    const gantryBeam = new THREE.Mesh(gantryBeamGeo, assets.steelMat);
    gantryBeam.position.set(0, 7.0, -6);
    const gantryTopChord = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.14, 0.42), assets.darkTrimMat);
    gantryTopChord.position.set(0, 7.45, -6);
    group.add(gantryPillarL, gantryPillarR, gantryBeam, gantryTopChord);

    // 3 Crisp Overhead Lane-Status Signal Boards aligned directly over the 3 running lanes (-3.2, 0, +3.2)
    const laneBoardGeo = new THREE.BoxGeometry(1.15, 0.62, 0.16);
    const laneLedGeo = new THREE.BoxGeometry(0.76, 0.12, 0.04);
    for (const lx of [-3.2, 0, 3.2]) {
      const board = new THREE.Mesh(laneBoardGeo, assets.darkTrimMat);
      board.position.set(lx, 6.72, -5.7);
      const led = new THREE.Mesh(laneLedGeo, lx === 0 ? districtPrimaryMat : districtSecondaryMat);
      led.position.set(lx, 6.72, -5.6);
      group.add(board, led);
    }
  }

  const sidewalkGeo = new THREE.BoxGeometry(10.5, 0.24, segmentLength);
  const sideL = new THREE.Mesh(sidewalkGeo, assets.sidewalkMat);
  sideL.position.set(-11.4, 0.05, 0);
  sideL.receiveShadow = true;
  const sideR = new THREE.Mesh(sidewalkGeo, assets.sidewalkMat);
  sideR.position.set(11.4, 0.05, 0);
  sideR.receiveShadow = true;
  group.add(sideL, sideR);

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

  const treeL = buildStreetTree(assets, index);
  treeL.position.set(-9.3, 0.17, 0);
  const treeR = buildStreetTree(assets, index + 1);
  treeR.position.set(9.3, 0.17, 0);
  group.add(treeL, treeR);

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

  // 4. Foreground Stepped 3D Cyber-Metro Buildings with District Neon Accents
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

  // 5. Second-Row Background Skyline Towers (no shadow casting; alternated on mobile to halve distant city geometry)
  if (!isMobile || index % 2 === 0) {
    const bgLeftH = 42 + ((index * 23) % 28);
    const bgLeft = buildRealisticBuilding(
      assets,
      15,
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
    const bgRightH = 46 + ((index * 29) % 26);
    const bgRight = buildRealisticBuilding(
      assets,
      15,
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

  // 6. Technical City Overhead Cyber-Banner Arch, Dynamic Sector King Billboards & Illuminated Skybridge
  if (index % 3 === 1) {
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(28, 2.8, 3.8), assets.glassTowerMat);
    bridge.position.set(0, 16.5, -10);
    bridge.castShadow = true;
    const bridgeTrimTop = new THREE.Mesh(new THREE.BoxGeometry(28.4, 0.45, 4.1), assets.concreteMat);
    bridgeTrimTop.position.set(0, 18.0, -10);
    const bridgeTrimBot = new THREE.Mesh(new THREE.BoxGeometry(28.4, 0.45, 4.1), assets.concreteMat);
    bridgeTrimBot.position.set(0, 15.0, -10);
    const bridgeGlowTop = new THREE.Mesh(
      new THREE.BoxGeometry(28.5, 0.14, 4.18),
      districtPrimaryMat,
    );
    bridgeGlowTop.position.set(0, 18.28, -10);
    const bridgeGlowBot = new THREE.Mesh(
      new THREE.BoxGeometry(28.5, 0.14, 4.18),
      districtSecondaryMat,
    );
    bridgeGlowBot.position.set(0, 14.72, -10);
    const runeCore = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.8, 4.15), assets.runicMat);
    runeCore.position.set(0, 16.5, -10);
    group.add(bridge, bridgeTrimTop, bridgeTrimBot, bridgeGlowTop, bridgeGlowBot, runeCore);
  } else if (index % 2 === 0 && assets.neonSignMats.length > 0) {
    // Sleek overhead holographic Sector King / cyber banner gantry across road avenue (high clearance Y = 8.4m)
    const pillarGeo = new THREE.BoxGeometry(0.45, 9.6, 0.45);
    const pL = new THREE.Mesh(pillarGeo, assets.steelMat);
    pL.position.set(-6.8, 4.8, 4);
    const pR = new THREE.Mesh(pillarGeo, assets.steelMat);
    pR.position.set(6.8, 4.8, 4);
    const topSpan = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.42, 0.52), assets.darkTrimMat);
    topSpan.position.set(0, 9.6, 4);
    const spanGlow = new THREE.Mesh(new THREE.BoxGeometry(14.7, 0.14, 0.56), districtPrimaryMat);
    spanGlow.position.set(0, 9.85, 4);

    const signFrame = new THREE.Mesh(new THREE.BoxGeometry(8.8, 2.55, 0.34), assets.darkTrimMat);
    signFrame.position.set(0, 8.35, 4);
    const useSectorBillboard = index % 4 === 0;
    const signMat = useSectorBillboard
      ? assets.sectorBillboardMat
      : assets.neonSignMats[Math.abs(index) % assets.neonSignMats.length];
    const bannerFront = new THREE.Mesh(new THREE.PlaneGeometry(8.3, 2.15), signMat);
    bannerFront.position.set(0, 8.35, 4.19);
    const bannerGlowTrim = new THREE.Mesh(
      new THREE.BoxGeometry(8.9, 0.12, 0.38),
      useSectorBillboard ? assets.coinRimMat : districtSecondaryMat,
    );
    bannerGlowTrim.position.set(0, 7.05, 4);

    group.add(pL, pR, topSpan, spanGlow, signFrame, bannerFront, bannerGlowTrim);
  }

  // Dedicated Roadside 3D Sector King Cyber-Billboards angled smoothly toward oncoming runner
  if (index % 2 === 0) {
    for (const side of [-1, 1] as const) {
      const boardPivot = new THREE.Group();
      boardPivot.position.set(side * 8.15, 0.16, side > 0 ? -15.5 : -14.2);
      boardPivot.rotation.y = -side * 0.26;

      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 4.6, 8), assets.steelMat);
      mast.position.y = 2.3;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(4.45, 1.65, 0.22), assets.darkTrimMat);
      frame.position.y = 4.65;
      const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(4.58, 0.1, 0.28), assets.coinRimMat);
      goldTrim.position.y = 5.52;
      const cyanTrim = new THREE.Mesh(new THREE.BoxGeometry(4.58, 0.1, 0.28), assets.neonCyanMat);
      cyanTrim.position.y = 3.78;
      const faceFront = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.4), assets.sectorBillboardMat);
      faceFront.position.set(0, 4.65, 0.125);

      boardPivot.add(mast, frame, goldTrim, cyanTrim, faceFront);
      group.add(boardPivot);
    }
  }

  // Batch all static meshes in the segment by material & shadow state for ultra-smooth 60fps rendering
  batchStaticSegmentGroup(group, isMobile);

  // Attach lightweight dynamic/animated props AFTER static batching so they animate cleanly
  const floatingSigns: THREE.Group[] = [];
  for (const sSide of [-1, 1] as const) {
    if ((index + (sSide > 0 ? 1 : 0)) % 2 === 0) {
      const signGroup = buildFloatingHoloStreetSign(assets, sSide, index);
      signGroup.position.set(sSide * 7.25, 3.35, sSide > 0 ? -7.2 : 7.8);
      group.add(signGroup);
      floatingSigns.push(signGroup);
    }
  }
  group.userData.floatingSigns = floatingSigns;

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
 * Floating Holographic Sidewalk Street Sign (bobbed smoothly in RunnerEngine)
 */
function buildFloatingHoloStreetSign(
  assets: SharedAssets,
  side: -1 | 1,
  index: number,
): THREE.Group {
  const sign = new THREE.Group();
  sign.userData.baseY = 3.35;
  sign.userData.phase = (index * 1.4 + (side > 0 ? 0.9 : 0)) % (Math.PI * 2);

  const panel = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 1.15), assets.holoStreetSignMat);
  panel.rotation.y = -side * 0.42;

  const topBar = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.06, 0.06), assets.neonCyanMat);
  topBar.position.y = 0.6;
  topBar.rotation.y = -side * 0.42;

  const botBar = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.06, 0.06), assets.neonAmberMat);
  botBar.position.y = -0.6;
  botBar.rotation.y = -side * 0.42;

  sign.add(panel, topBar, botBar);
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
      color: 0xffd524,
      emissive: 0xffb703,
      emissiveIntensity: 0.18,
      roughness: 0.14,
      metalness: 0.05,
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

  const baseGeo = new THREE.BoxGeometry(0.42, 0.24, 0.42);
  const postGeo = new THREE.CylinderGeometry(0.095, 0.125, 0.92, 8);
  const stripeGeo = new THREE.CylinderGeometry(0.115, 0.118, 0.16, 8);
  const collarGeo = new THREE.CylinderGeometry(0.15, 0.14, 0.1, 10);
  const domeGeo = new THREE.SphereGeometry(0.145, 12, 10);
  const cageGeo = new THREE.TorusGeometry(0.16, 0.018, 6, 12);
  const flareGeo = new THREE.PlaneGeometry(1.55, 1.55);
  const poolGeo = new THREE.PlaneGeometry(3.2, 3.2);

  const placements: Array<{ x: number; z: number; useB: boolean }> = [
    { x: -5.76, z: -10.5, useB: false },
    { x: 5.76, z: -10.5, useB: true },
    { x: -5.76, z: 10.5, useB: true },
    { x: 5.76, z: 10.5, useB: false },
  ];

  for (const pos of placements) {
    const mats = pos.useB ? phaseB : phaseA;
    const beacon = new THREE.Group();
    beacon.position.set(pos.x, 0.16, pos.z);

    const base = new THREE.Mesh(baseGeo, housingMat);
    base.position.y = 0.12;
    const post = new THREE.Mesh(postGeo, housingMat);
    post.position.y = 0.64;
    const stripe = new THREE.Mesh(stripeGeo, stripeMat);
    stripe.position.y = 0.66;
    const collar = new THREE.Mesh(collarGeo, housingMat);
    collar.position.y = 1.12;

    const dome = new THREE.Mesh(domeGeo, mats.lens);
    dome.scale.set(1, 1.28, 1);
    dome.position.y = 1.28;

    const cage = new THREE.Mesh(cageGeo, assets.steelMat);
    cage.rotation.x = Math.PI / 2;
    cage.position.y = 1.28;

    // Facing oncoming runner (+Z)
    const flare = new THREE.Mesh(flareGeo, mats.halo);
    flare.position.set(0, 1.3, 0.16);

    const pool = new THREE.Mesh(poolGeo, mats.pool);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(pos.x < 0 ? 0.95 : -0.95, 0.04, 0);

    beacon.add(base, post, stripe, collar, dome, cage, flare, pool);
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
      uColor: { value: new THREE.Color(0xffd28a) },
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



