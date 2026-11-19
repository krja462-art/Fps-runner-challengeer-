import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { ProceduralTextures } from './textures';
import type { HoverboardTrailConfig, PowerUpType } from './types';

export interface SharedAssets {
  busBodyMat: THREE.MeshStandardMaterial;
  busRoofMat: THREE.MeshStandardMaterial;
  carPaintMats: THREE.MeshPhysicalMaterial[];
  hoverCarPaintMats: THREE.MeshPhysicalMaterial[];
  carGlassMat: THREE.MeshPhysicalMaterial;
  carGrilleMat: THREE.MeshStandardMaterial;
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
  sectorBillboardMat: THREE.MeshStandardMaterial;
  coinRimMat: THREE.MeshStandardMaterial;
  coinCoreMat: THREE.MeshStandardMaterial;
  glassTowerMat: THREE.MeshPhysicalMaterial;
  concreteTowerMat: THREE.MeshStandardMaterial;
  skinMat: THREE.MeshPhysicalMaterial;
  nailMat: THREE.MeshPhysicalMaterial;
  sleeveMat: THREE.MeshStandardMaterial;
  watchFaceMat: THREE.MeshStandardMaterial;
  robotArmorMat: THREE.MeshPhysicalMaterial;
  robotFrameMat: THREE.MeshStandardMaterial;
  robotChromeMat: THREE.MeshStandardMaterial;
  moonMat: THREE.MeshStandardMaterial;
  treeBarkMat: THREE.MeshStandardMaterial;
  treeSoilMat: THREE.MeshStandardMaterial;
  treeFoliagePalettes: Array<{
    base: THREE.MeshStandardMaterial;
    highlight: THREE.MeshStandardMaterial;
  }>;
  cloudMat: THREE.MeshStandardMaterial;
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
  holoKioskMat: THREE.MeshBasicMaterial;
  digitalBinMat: THREE.MeshStandardMaterial;
  shadowGeo: THREE.PlaneGeometry;
  coinRimGeo: THREE.TorusGeometry;
  coinDiscGeo: THREE.CylinderGeometry;
  coinEmblemGeo: THREE.OctahedronGeometry;
  carBodyGeo: THREE.ExtrudeGeometry;
  hoverCarBodyGeo: THREE.ExtrudeGeometry;
  bikeBodyGeo: THREE.ExtrudeGeometry;
}

function createModernCarBodyGeometry(): THREE.ExtrudeGeometry {
  // Side-view aerodynamic sedan/coupe silhouette (X = length, Y = height)
  const shape = new THREE.Shape();
  shape.moveTo(-2.22, 0.26); // front lower lip
  shape.lineTo(-2.24, 0.62); // front bumper nose
  shape.lineTo(-2.02, 0.84); // hood front edge
  shape.lineTo(-0.98, 0.96); // hood cowl / base of windshield
  shape.lineTo(-0.34, 1.46); // raked windshield top
  shape.lineTo(0.76, 1.46); // roofline
  shape.lineTo(1.62, 1.04); // fastback rear glass
  shape.lineTo(2.14, 0.98); // trunk decklid
  shape.lineTo(2.22, 0.42); // rear bumper
  shape.lineTo(2.08, 0.26); // rear diffuser
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.76,
    bevelEnabled: true,
    bevelSize: 0.08,
    bevelThickness: 0.08,
    bevelSegments: 2,
  });
  // Center along Z then rotate +90 deg Y so aerodynamic hood/nose face oncoming +Z toward the runner
  geo.translate(0, 0, -0.88);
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
  const carPaintColors = [0x1d4ed8, 0xe2e8f0, 0xdc2626, 0x64748b, 0xf59e0b];
  const carPaintMats = carPaintColors.map(
    (hex) =>
      new THREE.MeshPhysicalMaterial({
        color: hex,
        roughness: 0.22,
        metalness: 0.62,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
      }),
  );

  const hoverCarColors = [0x06b6d4, 0xec4899, 0xf97316, 0x10b981, 0x6366f1, 0xeab308];
  const hoverCarPaintMats = hoverCarColors.map(
    (hex) =>
      new THREE.MeshPhysicalMaterial({
        color: hex,
        roughness: 0.16,
        metalness: 0.72,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
      }),
  );

  return {
    busBodyMat: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.busSide,
      roughness: 0.34,
      metalness: 0.35,
    }),
    busRoofMat: new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.55,
      metalness: 0.25,
    }),
    carPaintMats,
    hoverCarPaintMats,
    carGlassMat: new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      roughness: 0.08,
      metalness: 0.25,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    }),
    carGrilleMat: new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.78,
      metalness: 0.3,
    }),
    tireRubberMat: new THREE.MeshStandardMaterial({
      color: 0x17191e,
      roughness: 0.9,
      metalness: 0.05,
    }),
    alloyRimMat: new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.22,
      metalness: 0.9,
    }),
    headlightMat: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfff8dc,
      emissiveIntensity: 3.0,
      roughness: 0.1,
    }),
    taillightMat: new THREE.MeshStandardMaterial({
      color: 0xff2233,
      emissive: 0xff1e38,
      emissiveIntensity: 2.2,
      roughness: 0.15,
    }),
    bogieMat: new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.85,
      metalness: 0.3,
    }),
    concreteMat: new THREE.MeshStandardMaterial({
      color: 0x6b7280,
      roughness: 0.88,
      metalness: 0.08,
    }),
    sidewalkMat: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.sidewalkAlbedo,
      bumpMap: textures.sidewalkBump,
      bumpScale: 0.045,
      roughness: 0.72,
      metalness: 0.08,
    }),
    darkTrimMat: new THREE.MeshStandardMaterial({
      color: 0x222936,
      roughness: 0.68,
      metalness: 0.35,
    }),
    hazardMat: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.hazardStripe,
      roughness: 0.45,
      metalness: 0.25,
    }),
    steelMat: new THREE.MeshStandardMaterial({
      color: 0x7c8a9e,
      roughness: 0.36,
      metalness: 0.82,
    }),
    neonCyanMat: new THREE.MeshStandardMaterial({
      color: 0x00f0ff,
      emissive: 0x00e5ff,
      emissiveIntensity: 1.75,
      roughness: 0.2,
    }),
    neonAmberMat: new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.55,
      roughness: 0.2,
    }),
    neonMagentaMat: new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xf43f5e,
      emissiveIntensity: 1.55,
      roughness: 0.2,
    }),
    neonEmeraldMat: new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x34d399,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    }),
    neonSignMats: textures.neonSigns.map(
      (tex) =>
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: tex,
          emissive: 0xffffff,
          emissiveMap: tex,
          emissiveIntensity: 1.45,
          roughness: 0.28,
        }),
    ),
    sectorBillboardMat: new THREE.MeshStandardMaterial({
      color: 0x182032,
      map: textures.sectorBillboard,
      emissive: 0xffffff,
      emissiveMap: textures.sectorBillboard,
      emissiveIntensity: 1.12,
      roughness: 0.45,
      metalness: 0.1,
    }),
    coinRimMat: new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0x995800,
      emissiveIntensity: 0.25,
      roughness: 0.16,
      metalness: 0.94,
    }),
    coinCoreMat: new THREE.MeshStandardMaterial({
      color: 0xffb703,
      emissive: 0x7a4100,
      emissiveIntensity: 0.18,
      roughness: 0.38,
      metalness: 0.85,
    }),
    glassTowerMat: new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: textures.buildingGlass,
      emissive: 0xffffff,
      emissiveMap: textures.buildingGlass,
      emissiveIntensity: 0.58,
      roughness: 0.1,
      metalness: 0.78,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.45,
    }),
    concreteTowerMat: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.buildingConcrete,
      emissive: 0xffffff,
      emissiveMap: textures.buildingConcrete,
      emissiveIntensity: 0.32,
      roughness: 0.68,
      metalness: 0.16,
    }),
    skinMat: new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: textures.skinAlbedo,
      bumpMap: textures.skinBump,
      bumpScale: 0.008,
      roughnessMap: textures.skinRoughness,
      roughness: 0.74,
      metalness: 0.0,
      clearcoat: 0.0,
      sheen: 0.16,
      sheenRoughness: 0.78,
      sheenColor: new THREE.Color(0xffbfa3),
    }),
    nailMat: new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: textures.nailAlbedo,
      roughness: 0.34,
      metalness: 0.01,
      clearcoat: 0.45,
      clearcoatRoughness: 0.24,
    }),
    sleeveMat: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.sleeveAlbedo,
      roughness: 0.72,
      metalness: 0.16,
    }),
    watchFaceMat: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.watchFace,
      emissive: 0xffffff,
      emissiveMap: textures.watchFace,
      emissiveIntensity: 1.2,
      roughness: 0.16,
    }),
    robotArmorMat: new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: textures.robotArmorAlbedo,
      bumpMap: textures.robotArmorBump,
      bumpScale: 0.015,
      roughness: 0.24,
      metalness: 0.82,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
    }),
    robotFrameMat: new THREE.MeshStandardMaterial({
      color: 0x161c26,
      roughness: 0.62,
      metalness: 0.48,
    }),
    robotChromeMat: new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      roughness: 0.15,
      metalness: 0.94,
    }),
    moonMat: new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      map: textures.moonAlbedo,
      emissive: 0xcbd5e1,
      emissiveMap: textures.moonAlbedo,
      emissiveIntensity: 0.85,
      roughness: 0.9,
      metalness: 0.0,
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
      color: 0x2c221c,
      roughness: 0.95,
      metalness: 0.02,
    }),
    treeFoliagePalettes: [
      // 0: Lush Emerald & Sunlit Jade
      {
        base: new THREE.MeshStandardMaterial({
          color: 0x227843,
          map: textures.foliageAlbedo,
          bumpMap: textures.foliageBump,
          bumpScale: 0.05,
          roughness: 0.78,
          metalness: 0.04,
        }),
        highlight: new THREE.MeshStandardMaterial({
          color: 0x4ade80,
          map: textures.foliageAlbedo,
          bumpMap: textures.foliageBump,
          bumpScale: 0.05,
          roughness: 0.72,
          metalness: 0.04,
        }),
      },
      // 1: Sakura Cherry Blossom (Cyber-Metro Pink & Blush)
      {
        base: new THREE.MeshStandardMaterial({
          color: 0xdb2777,
          map: textures.foliageAlbedo,
          bumpMap: textures.foliageBump,
          bumpScale: 0.05,
          roughness: 0.76,
          metalness: 0.04,
        }),
        highlight: new THREE.MeshStandardMaterial({
          color: 0xf9a8d4,
          map: textures.foliageAlbedo,
          bumpMap: textures.foliageBump,
          bumpScale: 0.05,
          roughness: 0.7,
          metalness: 0.04,
        }),
      },
      // 2: Golden Autumn Maple (Burnt Amber & Sunlit Gold)
      {
        base: new THREE.MeshStandardMaterial({
          color: 0xd97706,
          map: textures.foliageAlbedo,
          bumpMap: textures.foliageBump,
          bumpScale: 0.05,
          roughness: 0.78,
          metalness: 0.04,
        }),
        highlight: new THREE.MeshStandardMaterial({
          color: 0xfbbf24,
          map: textures.foliageAlbedo,
          bumpMap: textures.foliageBump,
          bumpScale: 0.05,
          roughness: 0.72,
          metalness: 0.04,
        }),
      },
      // 3: Tropical Teal & Turquoise Mint Canopy
      {
        base: new THREE.MeshStandardMaterial({
          color: 0x0f766e,
          map: textures.foliageAlbedo,
          bumpMap: textures.foliageBump,
          bumpScale: 0.05,
          roughness: 0.78,
          metalness: 0.04,
        }),
        highlight: new THREE.MeshStandardMaterial({
          color: 0x2dd4bf,
          map: textures.foliageAlbedo,
          bumpMap: textures.foliageBump,
          bumpScale: 0.05,
          roughness: 0.72,
          metalness: 0.04,
        }),
      },
    ],
    cloudMat: new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xffd7b5,
      emissiveIntensity: 0.14,
      roughness: 0.96,
      metalness: 0.0,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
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
      color: 0x9a5b32,
      roughness: 0.78,
      metalness: 0.05,
    }),
    hydrantRedMat: new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.38,
      metalness: 0.35,
    }),
    copperCoilMat: new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: 0x78350f,
      emissiveIntensity: 0.35,
      roughness: 0.24,
      metalness: 0.88,
    }),
    dustbinGreenMat: new THREE.MeshStandardMaterial({
      color: 0x059669,
      roughness: 0.48,
      metalness: 0.25,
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
      color: 0xef4444,
      emissive: 0x991b1b,
      emissiveIntensity: 0.65,
      roughness: 0.24,
      metalness: 0.72,
    }),
    multiplierCoreMat: new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.45,
      roughness: 0.16,
      metalness: 0.78,
    }),
    hoverSkillMat: new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 1.35,
      roughness: 0.2,
      metalness: 0.7,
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
    coinRimGeo: new THREE.TorusGeometry(0.36, 0.085, 10, 20),
    coinDiscGeo: new THREE.CylinderGeometry(0.32, 0.32, 0.075, 16),
    coinEmblemGeo: new THREE.OctahedronGeometry(0.17, 0),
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

  const cuffAccentMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0284c7,
    emissiveIntensity: 0.35,
    roughness: 0.42,
    metalness: 0.35,
  });
  const cuffTrimCoralMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xe11d48,
    emissiveIntensity: 0.25,
    roughness: 0.48,
    metalness: 0.2,
  });
  const knitCuffMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.88,
    metalness: 0.05,
  });
  const watchBandMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.46,
    metalness: 0.42,
  });

  const buildSideArm = (side: -1 | 1) => {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(side * 0.3, -0.32, -0.06);
    shoulderPivot.rotation.y = side * 0.22;
    shoulderPivot.scale.setScalar(0.92);

    // Woven tech-jacket ripstop sleeve with colorful athletic piping
    const upperSleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.051, 0.06, 0.23, 18),
      assets.sleeveMat,
    );
    upperSleeve.rotation.x = Math.PI / 2;
    upperSleeve.position.set(0, -0.015, -0.095);
    shoulderPivot.add(upperSleeve);

    const cuffRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.054, 0.054, 0.016, 18),
      cuffAccentMat,
    );
    cuffRing.rotation.x = Math.PI / 2;
    cuffRing.position.set(0, -0.015, -0.204);

    const cuffCoralStripe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.052, 0.008, 18),
      cuffTrimCoralMat,
    );
    cuffCoralStripe.rotation.x = Math.PI / 2;
    cuffCoralStripe.position.set(0, -0.015, -0.214);

    // Inner dark ribbed elastic cuff hugging the upper forearm
    const innerCuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0455, 0.0485, 0.024, 18),
      knitCuffMat,
    );
    innerCuff.rotation.x = Math.PI / 2;
    innerCuff.position.set(0, -0.015, -0.226);
    shoulderPivot.add(cuffRing, cuffCoralStripe, innerCuff);

    // Forearm + Hand Pivot at elbow
    const forearmPivot = new THREE.Group();
    forearmPivot.position.set(0, -0.015, -0.215);
    shoulderPivot.add(forearmPivot);

    // Sculpted anatomical Lathe forearm (muscle belly tapering to wrist)
    const forearm = new THREE.Mesh(forearmGeo, assets.skinMat);
    forearmPivot.add(forearm);

    // Smooth rounded wrist joint + subtle ulnar styloid bone prominence on pinky side
    const wristJoint = new THREE.Mesh(new THREE.SphereGeometry(0.0325, 16, 12), assets.skinMat);
    wristJoint.scale.set(1.06, 0.72, 1.0);
    wristJoint.position.set(0, 0, -0.246);
    const styloidBone = new THREE.Mesh(new THREE.SphereGeometry(0.0115, 10, 8), assets.skinMat);
    styloidBone.position.set(side * 0.024, 0.007, -0.235);
    forearmPivot.add(wristJoint, styloidBone);

    // Sleek cyber-runner smartwatch with metallic bezel + crown + crisp AMOLED dial
    if (side === -1) {
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0435, 0.044, 0.024, 20),
        watchBandMat,
      );
      band.rotation.x = Math.PI / 2;
      band.position.set(0, 0, -0.195);
      const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.012, 0.044), assets.steelMat);
      bezel.position.set(0, 0.041, -0.195);
      const crown = new THREE.Mesh(
        new THREE.CylinderGeometry(0.004, 0.004, 0.006, 10),
        assets.steelMat,
      );
      crown.rotation.z = Math.PI / 2;
      crown.position.set(0.022, 0.042, -0.195);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(0.032, 0.036), assets.watchFaceMat);
      face.rotation.x = -Math.PI / 2;
      face.position.set(0, 0.0475, -0.195);
      forearmPivot.add(band, bezel, crown, face);
    }

    // Anatomical Hand Group at wrist
    const handGroup = new THREE.Group();
    handGroup.position.set(0, 0, -0.244);
    handGroup.rotation.z = -side * 0.56;
    forearmPivot.add(handGroup);

    // Smooth organic classic human palm (rounded sculpted ellipsoid + wrist bridge, zero sharp box corners)
    const wristBridgeGeo = new THREE.CylinderGeometry(0.034, 0.0285, 0.032, 16);
    wristBridgeGeo.rotateX(-Math.PI / 2);
    const wristBridge = new THREE.Mesh(wristBridgeGeo, assets.skinMat);
    wristBridge.scale.set(1.04, 0.56, 1.0);
    wristBridge.position.set(0, 0, -0.015);

    const palmBody = new THREE.Mesh(new THREE.SphereGeometry(0.0385, 18, 14), assets.skinMat);
    palmBody.scale.set(1.04, 0.44, 1.26);
    palmBody.position.set(0, 0.0, -0.044);

    // Slight knuckle arch ridge across MCP bases for classic human hand silhouette
    const knuckleBar = new THREE.Mesh(new THREE.SphereGeometry(0.034, 14, 10), assets.skinMat);
    knuckleBar.scale.set(1.12, 0.36, 0.48);
    knuckleBar.position.set(0, 0.002, -0.072);
    handGroup.add(wristBridge, palmBody, knuckleBar);

    // Thenar (thumb) and Hypothenar (pinky) palm muscle pads
    const thenarPad = new THREE.Mesh(new THREE.SphereGeometry(0.0205, 12, 10), assets.skinMat);
    thenarPad.scale.set(0.85, 0.68, 1.38);
    thenarPad.position.set(-side * 0.021, -0.006, -0.032);
    const hypoPad = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 8), assets.skinMat);
    hypoPad.scale.set(0.75, 0.62, 1.65);
    hypoPad.position.set(side * 0.024, -0.005, -0.04);
    handGroup.add(thenarPad, hypoPad);

    // 4 Articulated 3-phalanx tapered fingers + dorsal metacarpal tendons + curved lunula fingernails
    const fingerSpecs = [
      { len1: 0.029, len2: 0.02, len3: 0.015, r1: 0.0092, r2: 0.0081, r3: 0.0069 }, // index
      { len1: 0.033, len2: 0.022, len3: 0.016, r1: 0.0095, r2: 0.0084, r3: 0.0072 }, // middle
      { len1: 0.03, len2: 0.02, len3: 0.015, r1: 0.0089, r2: 0.0078, r3: 0.0067 }, // ring
      { len1: 0.024, len2: 0.016, len3: 0.013, r1: 0.0078, r2: 0.0068, r3: 0.0058 }, // pinky
    ];

    for (let f = 0; f < 4; f++) {
      const fx = (-0.0255 + f * 0.017) * (side === -1 ? 1 : -1);
      const spec = fingerSpecs[f];

      // Subtle dorsal metacarpal tendon ridge on back of hand
      const tendonGeo = new THREE.CylinderGeometry(0.0024, 0.0034, 0.064, 6);
      tendonGeo.rotateX(-Math.PI / 2);
      const tendon = new THREE.Mesh(tendonGeo, assets.skinMat);
      tendon.position.set(fx * 0.8, 0.012, -0.041);
      tendon.rotation.y = Math.atan2(-(fx - fx * 0.62), 0.064);
      handGroup.add(tendon);

      // MCP knuckle joint dome
      const mcpKnuckle = new THREE.Mesh(new THREE.SphereGeometry(spec.r1 * 1.12, 10, 8), assets.skinMat);
      mcpKnuckle.scale.set(1.0, 0.88, 1.0);
      mcpKnuckle.position.set(fx, 0.003, -0.075);
      handGroup.add(mcpKnuckle);

      // Phalanx 1 (Proximal)
      const proximalPivot = new THREE.Group();
      proximalPivot.position.set(fx, 0.002, -0.077);
      proximalPivot.rotation.x = -0.46;
      handGroup.add(proximalPivot);

      const proxGeo = new THREE.CylinderGeometry(spec.r2, spec.r1, spec.len1 + 0.001, 14);
      proxGeo.rotateX(-Math.PI / 2);
      const proxMesh = new THREE.Mesh(proxGeo, assets.skinMat);
      proxMesh.position.set(0, 0, -spec.len1 * 0.5);
      const pipJoint = new THREE.Mesh(new THREE.SphereGeometry(spec.r2, 12, 10), assets.skinMat);
      pipJoint.position.set(0, 0, -spec.len1);
      proximalPivot.add(proxMesh, pipJoint);

      // Phalanx 2 (Middle)
      const middlePivot = new THREE.Group();
      middlePivot.position.set(0, 0, -spec.len1);
      middlePivot.rotation.x = -0.62;
      proximalPivot.add(middlePivot);

      const midGeo = new THREE.CylinderGeometry(spec.r3, spec.r2, spec.len2 + 0.001, 14);
      midGeo.rotateX(-Math.PI / 2);
      const midMesh = new THREE.Mesh(midGeo, assets.skinMat);
      midMesh.position.set(0, 0, -spec.len2 * 0.5);
      const dipJoint = new THREE.Mesh(new THREE.SphereGeometry(spec.r3, 12, 10), assets.skinMat);
      dipJoint.position.set(0, 0, -spec.len2);
      middlePivot.add(midMesh, dipJoint);

      // Phalanx 3 (Distal) + tapered fingertip + curved flush fingernail
      const distalPivot = new THREE.Group();
      distalPivot.position.set(0, 0, -spec.len2);
      distalPivot.rotation.x = -0.48;
      middlePivot.add(distalPivot);

      const distGeo = new THREE.CylinderGeometry(spec.r3 * 0.78, spec.r3, spec.len3 + 0.001, 14);
      distGeo.rotateX(-Math.PI / 2);
      const distMesh = new THREE.Mesh(distGeo, assets.skinMat);
      distMesh.position.set(0, 0, -spec.len3 * 0.5);
      const tipPad = new THREE.Mesh(new THREE.SphereGeometry(spec.r3 * 0.78, 12, 10), assets.skinMat);
      tipPad.position.set(0, 0, -spec.len3);

      const nailGeo = new THREE.CylinderGeometry(
        spec.r3 * 0.78,
        spec.r3 * 0.9,
        spec.len3 * 0.72,
        10,
      );
      nailGeo.rotateX(-Math.PI / 2);
      const nail = new THREE.Mesh(nailGeo, assets.nailMat);
      nail.scale.set(0.9, 0.22, 1.0);
      nail.position.set(0, spec.r3 * 0.62, -spec.len3 * 0.54);
      distalPivot.add(distMesh, tipPad, nail);
    }

    // Articulated 3-segment opposable thumb + curved thumbnail
    const thumbBase = new THREE.Group();
    thumbBase.position.set(-side * 0.031, 0.007, -0.032);
    thumbBase.rotation.y = side * 0.48;
    thumbBase.rotation.x = -0.28;
    handGroup.add(thumbBase);

    const tProxGeo = new THREE.CylinderGeometry(0.0096, 0.0112, 0.027, 14);
    tProxGeo.rotateX(-Math.PI / 2);
    const thumbProx = new THREE.Mesh(tProxGeo, assets.skinMat);
    thumbProx.position.set(0, 0, -0.013);
    const thumbKnuckle = new THREE.Mesh(new THREE.SphereGeometry(0.0096, 12, 10), assets.skinMat);
    thumbKnuckle.position.set(0, 0, -0.026);
    thumbBase.add(thumbProx, thumbKnuckle);

    const thumbDistal = new THREE.Group();
    thumbDistal.position.set(0, 0, -0.026);
    thumbDistal.rotation.x = -0.44;
    thumbBase.add(thumbDistal);

    const tDistGeo = new THREE.CylinderGeometry(0.0078, 0.0096, 0.022, 14);
    tDistGeo.rotateX(-Math.PI / 2);
    const thumbTip = new THREE.Mesh(tDistGeo, assets.skinMat);
    thumbTip.position.set(0, 0, -0.0105);
    const thumbPad = new THREE.Mesh(new THREE.SphereGeometry(0.0078, 12, 10), assets.skinMat);
    thumbPad.position.set(0, 0, -0.021);

    const tNailGeo = new THREE.CylinderGeometry(0.0068, 0.008, 0.012, 10);
    tNailGeo.rotateX(-Math.PI / 2);
    const thumbNail = new THREE.Mesh(tNailGeo, assets.nailMat);
    thumbNail.scale.set(0.92, 0.22, 1.0);
    thumbNail.position.set(0, 0.0062, -0.012);
    thumbDistal.add(thumbTip, thumbPad, thumbNail);

    return { shoulderPivot, forearmPivot };
  };

  const left = buildSideArm(-1);
  const right = buildSideArm(1);
  group.add(left.shoulderPivot, right.shoulderPivot);

  return {
    group,
    leftShoulder: left.shoulderPivot,
    rightShoulder: right.shoulderPivot,
    leftForearm: left.forearmPivot,
    rightForearm: right.forearmPivot,
  };
}

/**
 * High-Detail Articulated Cybernetic 3D Robot Arms & Mechanical Hands
 * Features carbon-titanium segmented armor plating, exposed chrome hydraulic pistons,
 * glowing neon servo actuators, tactical holographic wrist display, beveled dorsal palm core,
 * and 5 articulated 3-phalanx mechanical fingers with chrome hinge pins & LED fingertip sensors.
 */
export function buildRobotArmsGroup(assets: SharedAssets): PlayerArmsRig {
  const group = new THREE.Group();

  const buildSideRobotArm = (side: -1 | 1) => {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(side * 0.3, -0.32, -0.06);
    shoulderPivot.rotation.y = side * 0.22;
    shoulderPivot.scale.setScalar(0.92);

    // 1. Armored cybernetic upper-arm chassis + glowing shoulder servo ring
    const upperChassis = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.062, 0.22, 8),
      assets.robotArmorMat,
    );
    upperChassis.rotation.x = Math.PI / 2;
    upperChassis.position.set(0, -0.015, -0.095);

    const elbowServoRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.049, 0.006, 8, 16),
      assets.neonCyanMat,
    );
    elbowServoRing.position.set(0, -0.015, -0.205);

    const elbowJointCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.044, 0.046, 0.03, 12),
      assets.robotFrameMat,
    );
    elbowJointCore.rotation.x = Math.PI / 2;
    elbowJointCore.position.set(0, -0.015, -0.215);
    shoulderPivot.add(upperChassis, elbowServoRing, elbowJointCore);

    // 2. Forearm Hydraulic Actuator Group
    const forearmPivot = new THREE.Group();
    forearmPivot.position.set(0, -0.015, -0.215);
    shoulderPivot.add(forearmPivot);

    // Inner matte-graphite mechanical endo-skeleton shaft
    const endoShaftGeo = new THREE.CylinderGeometry(0.028, 0.036, 0.24, 10);
    endoShaftGeo.rotateX(-Math.PI / 2);
    const endoShaft = new THREE.Mesh(endoShaftGeo, assets.robotFrameMat);
    endoShaft.position.set(0, 0, -0.12);
    forearmPivot.add(endoShaft);

    // Dorsal sculpted titanium-carbon armor cowl
    const dorsalPlateGeo = new THREE.BoxGeometry(0.072, 0.036, 0.195);
    const dorsalPlate = new THREE.Mesh(dorsalPlateGeo, assets.robotArmorMat);
    dorsalPlate.position.set(0, 0.022, -0.115);

    // Side glowing cyber-conduit rails along forearm armor
    const conduitGeo = new THREE.BoxGeometry(0.008, 0.01, 0.16);
    const conduitOuter = new THREE.Mesh(
      conduitGeo,
      side === -1 ? assets.neonCyanMat : assets.neonAmberMat,
    );
    conduitOuter.position.set(side * 0.038, 0.018, -0.115);
    forearmPivot.add(dorsalPlate, conduitOuter);

    // Dual exposed brushed-chrome hydraulic damper pistons on flanks
    const pistonCylinderGeo = new THREE.CylinderGeometry(0.007, 0.007, 0.11, 8);
    pistonCylinderGeo.rotateX(-Math.PI / 2);
    const pistonRodGeo = new THREE.CylinderGeometry(0.0042, 0.0042, 0.11, 8);
    pistonRodGeo.rotateX(-Math.PI / 2);
    for (const pSide of [-1, 1]) {
      const cyl = new THREE.Mesh(pistonCylinderGeo, assets.steelMat);
      cyl.position.set(pSide * 0.036, -0.006, -0.08);
      const rod = new THREE.Mesh(pistonRodGeo, assets.robotChromeMat);
      rod.position.set(pSide * 0.036, -0.006, -0.165);
      forearmPivot.add(cyl, rod);
    }

    // Glowing rotary servo wrist collar
    const wristCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.034, 0.038, 0.026, 12),
      assets.robotChromeMat,
    );
    wristCollar.rotation.x = Math.PI / 2;
    wristCollar.position.set(0, 0, -0.232);
    const wristLedRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.0355, 0.0042, 8, 16),
      assets.neonCyanMat,
    );
    wristLedRing.position.set(0, 0, -0.24);
    forearmPivot.add(wristCollar, wristLedRing);

    // Tactical holographic runner telemetry HUD on left cyber forearm
    if (side === -1) {
      const mount = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.012, 0.052), assets.robotFrameMat);
      mount.position.set(0, 0.043, -0.175);
      const hudScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.038, 0.042), assets.watchFaceMat);
      hudScreen.rotation.x = -Math.PI / 2;
      hudScreen.position.set(0, 0.05, -0.175);
      forearmPivot.add(mount, hudScreen);
    }

    // 3. Mechanical Cybernetic Palm Chassis at Wrist
    const handGroup = new THREE.Group();
    handGroup.position.set(0, 0, -0.246);
    handGroup.rotation.z = -side * 0.56;
    forearmPivot.add(handGroup);

    // Sculpted beveled octagon-like armor dorsal palm plate (rounded transitions via bevel + chrome bridge)
    const palmShape = new THREE.Shape();
    palmShape.moveTo(-0.026, 0.0);
    palmShape.lineTo(0.026, 0.0);
    palmShape.lineTo(0.037, -0.052);
    palmShape.lineTo(0.032, -0.072);
    palmShape.lineTo(-0.032, -0.072);
    palmShape.lineTo(-0.037, -0.052);
    palmShape.closePath();
    const palmArmorGeo = new THREE.ExtrudeGeometry(palmShape, {
      depth: 0.018,
      bevelEnabled: true,
      bevelSize: 0.005,
      bevelThickness: 0.005,
      bevelSegments: 2,
    });
    palmArmorGeo.rotateX(Math.PI / 2);
    const palmArmor = new THREE.Mesh(palmArmorGeo, assets.robotArmorMat);
    palmArmor.position.set(0, 0.011, 0);

    // Central glowing cyber reactor slit on back of hand
    const handCore = new THREE.Mesh(
      new THREE.BoxGeometry(0.026, 0.005, 0.028),
      assets.neonCyanMat,
    );
    handCore.position.set(0, 0.016, -0.038);

    // Brushed chrome knuckle actuator bar across MCP base
    const knuckleBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.01, 0.01, 0.072, 10),
      assets.robotChromeMat,
    );
    knuckleBar.rotation.z = Math.PI / 2;
    knuckleBar.position.set(0, 0.004, -0.072);
    handGroup.add(palmArmor, handCore, knuckleBar);

    // 4. Four Articulated 3-Segment Mechanical Fingers with Chrome Hinge Pins & Cyan Fingertip Sensors
    const fingerSpecs = [
      { len1: 0.029, len2: 0.02, len3: 0.015, r: 0.0082 },
      { len1: 0.033, len2: 0.022, len3: 0.016, r: 0.0086 },
      { len1: 0.03, len2: 0.02, len3: 0.015, r: 0.008 },
      { len1: 0.024, len2: 0.016, len3: 0.013, r: 0.007 },
    ];

    const hingeGeo = new THREE.CylinderGeometry(0.0068, 0.0068, 0.016, 10);
    hingeGeo.rotateZ(Math.PI / 2);

    for (let f = 0; f < 4; f++) {
      const fx = (-0.0255 + f * 0.017) * (side === -1 ? 1 : -1);
      const spec = fingerSpecs[f];

      const mcpHinge = new THREE.Mesh(hingeGeo, assets.robotChromeMat);
      mcpHinge.position.set(fx, 0.003, -0.075);
      handGroup.add(mcpHinge);

      // Phalanx 1 (Armored Link)
      const proxPivot = new THREE.Group();
      proxPivot.position.set(fx, 0.002, -0.077);
      proxPivot.rotation.x = -0.46;
      handGroup.add(proxPivot);

      const proxArm = new THREE.Mesh(
        new THREE.BoxGeometry(spec.r * 1.85, spec.r * 1.55, spec.len1),
        assets.robotArmorMat,
      );
      proxArm.position.set(0, 0, -spec.len1 * 0.5);
      const pipPin = new THREE.Mesh(hingeGeo, assets.robotChromeMat);
      pipPin.scale.setScalar(0.85);
      pipPin.position.set(0, 0, -spec.len1);
      proxPivot.add(proxArm, pipPin);

      // Phalanx 2 (Middle Titanium Link)
      const midPivot = new THREE.Group();
      midPivot.position.set(0, 0, -spec.len1);
      midPivot.rotation.x = -0.62;
      proxPivot.add(midPivot);

      const midArm = new THREE.Mesh(
        new THREE.BoxGeometry(spec.r * 1.6, spec.r * 1.38, spec.len2),
        assets.robotFrameMat,
      );
      midArm.position.set(0, 0, -spec.len2 * 0.5);
      const dipPin = new THREE.Mesh(hingeGeo, assets.robotChromeMat);
      dipPin.scale.setScalar(0.75);
      dipPin.position.set(0, 0, -spec.len2);
      midPivot.add(midArm, dipPin);

      // Phalanx 3 (Distal Claw + Glowing Cyan Fingertip Sensor)
      const distPivot = new THREE.Group();
      distPivot.position.set(0, 0, -spec.len2);
      distPivot.rotation.x = -0.48;
      midPivot.add(distPivot);

      const distArm = new THREE.Mesh(
        new THREE.BoxGeometry(spec.r * 1.4, spec.r * 1.2, spec.len3),
        assets.robotArmorMat,
      );
      distArm.position.set(0, 0, -spec.len3 * 0.5);
      const tipSensor = new THREE.Mesh(
        new THREE.BoxGeometry(spec.r * 1.25, 0.0045, spec.len3 * 0.55),
        assets.neonCyanMat,
      );
      tipSensor.position.set(0, spec.r * 0.58, -spec.len3 * 0.55);
      distPivot.add(distArm, tipSensor);
    }

    // 5. Articulated Mechanical Opposable Thumb + Cyan Grip Tip
    const thumbBase = new THREE.Group();
    thumbBase.position.set(-side * 0.032, 0.006, -0.032);
    thumbBase.rotation.y = side * 0.48;
    thumbBase.rotation.x = -0.28;
    handGroup.add(thumbBase);

    const thumbHinge = new THREE.Mesh(hingeGeo, assets.robotChromeMat);
    const thumbProx = new THREE.Mesh(
      new THREE.BoxGeometry(0.017, 0.015, 0.026),
      assets.robotArmorMat,
    );
    thumbProx.position.set(0, 0, -0.013);
    const thumbKnuckle = new THREE.Mesh(hingeGeo, assets.robotChromeMat);
    thumbKnuckle.scale.setScalar(0.85);
    thumbKnuckle.position.set(0, 0, -0.026);
    thumbBase.add(thumbHinge, thumbProx, thumbKnuckle);

    const thumbDist = new THREE.Group();
    thumbDist.position.set(0, 0, -0.026);
    thumbDist.rotation.x = -0.44;
    thumbBase.add(thumbDist);

    const thumbTip = new THREE.Mesh(
      new THREE.BoxGeometry(0.014, 0.012, 0.022),
      assets.robotFrameMat,
    );
    thumbTip.position.set(0, 0, -0.0105);
    const thumbSensor = new THREE.Mesh(
      new THREE.BoxGeometry(0.011, 0.004, 0.012),
      assets.neonCyanMat,
    );
    thumbSensor.position.set(0, 0.0065, -0.012);
    thumbDist.add(thumbTip, thumbSensor);

    return { shoulderPivot, forearmPivot };
  };

  const left = buildSideRobotArm(-1);
  const right = buildSideRobotArm(1);
  group.add(left.shoulderPivot, right.shoulderPivot);

  return {
    group,
    leftShoulder: left.shoulderPivot,
    rightShoulder: right.shoulderPivot,
    leftForearm: left.forearmPivot,
    rightForearm: right.forearmPivot,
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
 * First-Person Articulated Human Runner Legs & High-Top Cyber Sneakers (visible during power-slides)
 */
export function buildHumanLegsGroup(assets: SharedAssets): PlayerLegsRig {
  const group = new THREE.Group();

  const buildSideLeg = (side: -1 | 1) => {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(side * 0.14, -0.43, -0.18);

    // Tapered athletic runner thigh + knee pad
    const thighGeo = new THREE.CylinderGeometry(0.068, 0.088, 0.4, 14);
    thighGeo.rotateX(Math.PI / 2);
    const thigh = new THREE.Mesh(thighGeo, assets.sleeveMat);
    thigh.position.set(0, 0, -0.2);

    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.066, 12, 10), assets.darkTrimMat);
    kneeCap.scale.set(0.95, 0.9, 1.05);
    kneeCap.position.set(0, 0.008, -0.4);
    const kneeAccent = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.012, 0.04),
      side === -1 ? assets.neonCyanMat : assets.neonAmberMat,
    );
    kneeAccent.position.set(0, 0.062, -0.4);
    hipPivot.add(thigh, kneeCap, kneeAccent);

    // Lower shin & ankle cuff
    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, 0, -0.4);
    hipPivot.add(kneePivot);

    const shinGeo = new THREE.CylinderGeometry(0.048, 0.066, 0.36, 14);
    shinGeo.rotateX(Math.PI / 2);
    const shin = new THREE.Mesh(shinGeo, assets.sleeveMat);
    shin.position.set(0, 0, -0.18);
    const shinGuard = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.025, 0.24), assets.darkTrimMat);
    shinGuard.position.set(0, 0.05, -0.17);
    kneePivot.add(shin, shinGuard);

    // Sculpted modern 3D high-top sneaker pointing up at ankle (+Y toes)
    const bootPivot = new THREE.Group();
    bootPivot.position.set(0, 0, -0.37);
    bootPivot.rotation.x = 0.22;
    kneePivot.add(bootPivot);

    const shoeUpper = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.13, 0.092), assets.concreteMat);
    shoeUpper.position.set(0, 0.055, -0.02);
    const toeBox = new THREE.Mesh(new THREE.BoxGeometry(0.102, 0.08, 0.068), assets.darkTrimMat);
    toeBox.position.set(0, 0.125, -0.005);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.21, 0.03), assets.busRoofMat);
    sole.position.set(0, 0.07, -0.055);
    const neonTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.106, 0.09, 0.012),
      side === -1 ? assets.neonCyanMat : assets.neonAmberMat,
    );
    neonTrim.position.set(0, 0.06, 0.028);
    bootPivot.add(shoeUpper, toeBox, sole, neonTrim);

    return { hipPivot, kneePivot };
  };

  const left = buildSideLeg(-1);
  const right = buildSideLeg(1);
  group.add(left.hipPivot, right.hipPivot);

  return {
    group,
    leftHip: left.hipPivot,
    rightHip: right.hipPivot,
    leftKnee: left.kneePivot,
    rightKnee: right.kneePivot,
  };
}

/**
 * First-Person Articulated Cybernetic Robot Legs & Thruster Boots (visible during power-slides)
 */
export function buildRobotLegsGroup(assets: SharedAssets): PlayerLegsRig {
  const group = new THREE.Group();

  const buildSideRobotLeg = (side: -1 | 1) => {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(side * 0.145, -0.43, -0.18);

    // 1. Segmented Titanium-Carbon Thigh Chassis
    const innerThigh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.058, 0.072, 0.39, 10),
      assets.robotFrameMat,
    );
    innerThigh.rotation.x = Math.PI / 2;
    innerThigh.position.set(0, 0, -0.195);

    const thighArmor = new THREE.Mesh(
      new THREE.BoxGeometry(0.128, 0.065, 0.33),
      assets.robotArmorMat,
    );
    thighArmor.position.set(0, 0.036, -0.195);

    const thighRail = new THREE.Mesh(
      new THREE.BoxGeometry(0.014, 0.016, 0.26),
      side === -1 ? assets.neonCyanMat : assets.neonAmberMat,
    );
    thighRail.position.set(side * 0.068, 0.032, -0.19);

    // Glowing servo knee ring + chrome hinge cylinder
    const kneeCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.052, 0.11, 12),
      assets.robotChromeMat,
    );
    kneeCore.rotation.z = Math.PI / 2;
    kneeCore.position.set(0, 0, -0.4);
    const kneeLed = new THREE.Mesh(
      new THREE.TorusGeometry(0.052, 0.006, 8, 16),
      assets.neonCyanMat,
    );
    kneeLed.rotation.y = Math.PI / 2;
    kneeLed.position.set(side * 0.056, 0, -0.4);
    hipPivot.add(innerThigh, thighArmor, thighRail, kneeCore, kneeLed);

    // 2. Armored Shin Greave + Hydraulic Pistons
    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, 0, -0.4);
    hipPivot.add(kneePivot);

    const shinShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.054, 0.35, 10),
      assets.robotFrameMat,
    );
    shinShaft.rotation.x = Math.PI / 2;
    shinShaft.position.set(0, 0, -0.175);

    const shinGreave = new THREE.Mesh(
      new THREE.BoxGeometry(0.098, 0.054, 0.29),
      assets.robotArmorMat,
    );
    shinGreave.position.set(0, 0.038, -0.17);

    const shinPipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.011, 0.24, 8),
      assets.robotChromeMat,
    );
    shinPipe.rotation.x = Math.PI / 2;
    shinPipe.position.set(-side * 0.048, -0.01, -0.16);

    const shinLight = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, 0.008, 0.22),
      assets.neonCyanMat,
    );
    shinLight.position.set(0, 0.068, -0.17);
    kneePivot.add(shinShaft, shinGreave, shinPipe, shinLight);

    // 3. Articulated Cyber-Boot with Chrome Ankle, Armor Instep & Glowing Skid Tread
    const bootPivot = new THREE.Group();
    bootPivot.position.set(0, 0, -0.365);
    bootPivot.rotation.x = 0.22;
    kneePivot.add(bootPivot);

    const bootChassis = new THREE.Mesh(
      new THREE.BoxGeometry(0.106, 0.145, 0.088),
      assets.robotArmorMat,
    );
    bootChassis.position.set(0, 0.058, -0.018);
    const bootToe = new THREE.Mesh(
      new THREE.BoxGeometry(0.098, 0.068, 0.072),
      assets.robotChromeMat,
    );
    bootToe.position.set(0, 0.138, -0.01);
    const bootSole = new THREE.Mesh(
      new THREE.BoxGeometry(0.114, 0.215, 0.028),
      assets.robotFrameMat,
    );
    bootSole.position.set(0, 0.072, -0.055);
    const skidLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.086, 0.016, 0.036),
      side === -1 ? assets.neonCyanMat : assets.neonAmberMat,
    );
    skidLed.position.set(0, -0.022, -0.055);
    bootPivot.add(bootChassis, bootToe, bootSole, skidLed);

    return { hipPivot, kneePivot };
  };

  const left = buildSideRobotLeg(-1);
  const right = buildSideRobotLeg(1);
  group.add(left.hipPivot, right.hipPivot);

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
  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 18);
  tireGeo.rotateZ(Math.PI / 2);
  const tire = new THREE.Mesh(tireGeo, assets.tireRubberMat);
  tire.castShadow = true;

  const rimGeo = new THREE.CylinderGeometry(radius * 0.64, radius * 0.64, width + 0.015, 14);
  rimGeo.rotateZ(Math.PI / 2);
  const rim = new THREE.Mesh(rimGeo, assets.carGrilleMat);

  // Contrasting alloy spoke star + center cap so wheel spin animation reads clearly at speed
  const spokeGeo = new THREE.BoxGeometry(width + 0.032, radius * 1.18, radius * 0.14);
  const spokeA = new THREE.Mesh(spokeGeo, assets.alloyRimMat);
  const spokeB = new THREE.Mesh(spokeGeo, assets.alloyRimMat);
  spokeB.rotation.x = Math.PI / 3;
  const spokeC = new THREE.Mesh(spokeGeo, assets.alloyRimMat);
  spokeC.rotation.x = (Math.PI * 2) / 3;

  const hubGeo = new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, width + 0.04, 10);
  hubGeo.rotateZ(Math.PI / 2);
  const hub = new THREE.Mesh(hubGeo, assets.alloyRimMat);

  wheel.add(tire, rim, spokeA, spokeB, spokeC, hub);
  return wheel;
}

/**
 * Composite Modern 3D Traffic Cars (facing oncoming +Z toward the runner):
 * - Even variants: BMW M-Sport Coupe look (illuminated twin kidney grilles, quad angel-eye halos, M-splitter, lip spoiler)
 * - Odd variants: Dzire Compact Notchback Sedan look (3-box rear boot, 4-slat chrome grille, sweeping headlamps, shark-fin)
 */
export function buildModernCarGroup(assets: SharedAssets, variant: number): THREE.Group {
  const group = new THREE.Group();
  const isBmwLook = Math.abs(variant) % 2 === 0;
  const paintMat = assets.carPaintMats[Math.abs(variant) % assets.carPaintMats.length];

  // Separate sprung chassis group above wheels so suspension bounce animates cleanly
  const chassis = new THREE.Group();
  group.add(chassis);

  // 1. Sculpted aerodynamic extruded clearcoat body
  const body = new THREE.Mesh(assets.carBodyGeo, paintMat);
  body.castShadow = true;
  body.receiveShadow = true;
  chassis.add(body);

  // 2. Front sloped tinted windshield & rear glass
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.56, 0.08), assets.carGlassMat);
  windshield.position.set(0, 1.24, 0.68);
  windshield.rotation.x = -0.88;
  chassis.add(windshield);

  const rearGlass = new THREE.Mesh(
    new THREE.BoxGeometry(1.48, isBmwLook ? 0.52 : 0.44, 0.08),
    assets.carGlassMat,
  );
  rearGlass.position.set(0, isBmwLook ? 1.25 : 1.28, isBmwLook ? -1.18 : -1.04);
  rearGlass.rotation.x = isBmwLook ? 1.04 : 0.92;
  const sunroof = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.05, 0.94), assets.carGlassMat);
  sunroof.position.set(0, 1.54, -0.18);
  chassis.add(rearGlass, sunroof);

  // 3. Side cabin windows + optional chrome Dzire beltline trim & shark-fin roof antenna
  const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.93, 0.34, 1.44), assets.carGlassMat);
  sideGlass.position.set(0, 1.2, -0.24);
  chassis.add(sideGlass);

  const sharkFin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.24), paintMat);
  sharkFin.position.set(0, 1.6, -0.68);
  chassis.add(sharkFin);

  if (isBmwLook) {
    // --- BMW M-SPORT COUPE STYLING ---
    // Signature Twin Kidney Grilles with brushed chrome surrounds & glowing cyan M-Performance rim
    for (const gx of [-0.27, 0.27]) {
      const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.12), assets.alloyRimMat);
      bezel.position.set(gx, 0.56, 2.27);
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 0.14), assets.carGrilleMat);
      core.position.set(gx, 0.56, 2.28);
      const kidneyBar = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.035, 0.15), assets.neonCyanMat);
      kidneyBar.position.set(gx, 0.72, 2.28);
      chassis.add(bezel, core, kidneyBar);
    }

    // M-Sport aggressive front splitter & sculpted side intake ducts
    const splitter = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.11, 0.26), assets.carGrilleMat);
    splitter.position.set(0, 0.25, 2.26);
    const splitterLip = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.035, 0.28), assets.neonCyanMat);
    splitterLip.position.set(0, 0.21, 2.27);
    const mIntakeL = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.12), assets.carGrilleMat);
    mIntakeL.position.set(-0.7, 0.42, 2.27);
    const mIntakeR = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.12), assets.carGrilleMat);
    mIntakeR.position.set(0.7, 0.42, 2.27);
    chassis.add(splitter, splitterLip, mIntakeL, mIntakeR);

    // BMW Quad Angel-Eye Halo Headlights + sharp DRL brow
    for (const side of [-1, 1] as const) {
      for (const offset of [0.58, 0.8]) {
        const halo = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.018, 8, 16), assets.headlightMat);
        halo.position.set(side * offset, 0.68, 2.27);
        chassis.add(halo);
      }
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.045, 0.12), assets.neonCyanMat);
      brow.position.set(side * 0.69, 0.77, 2.26);
      brow.rotation.z = side * 0.08;
      chassis.add(brow);
    }

    // M-Performance rear ducktail spoiler & quad chrome exhausts
    const ducktail = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.12, 0.22), assets.carGrilleMat);
    ducktail.position.set(0, 1.06, -2.18);
    chassis.add(ducktail);

    const exhGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.15, 10);
    exhGeo.rotateX(Math.PI / 2);
    for (const ex of [-0.66, -0.5, 0.5, 0.66]) {
      const tip = new THREE.Mesh(exhGeo, assets.alloyRimMat);
      tip.position.set(ex, 0.28, -2.25);
      chassis.add(tip);
    }
  } else {
    // --- MARUTI DZIRE COMPACT NOTCHBACK SEDAN STYLING ---
    // Distinctive 3-box notchback rear boot deck + chrome boot-lid applique
    const bootDeck = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.56, 0.72), paintMat);
    bootDeck.position.set(0, 0.74, -1.94);
    bootDeck.castShadow = true;
    const chromeTrimBar = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.055, 0.06), assets.alloyRimMat);
    chromeTrimBar.position.set(0, 0.86, -2.29);
    const chromeBelt = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.04, 1.56), assets.alloyRimMat);
    chromeBelt.position.set(0, 1.03, -0.24);
    chassis.add(bootDeck, chromeTrimBar, chromeBelt);

    // Dzire wide trapezoidal grille with 4 crisp chrome horizontal slats & lower bumper chin
    const grilleBox = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.34, 0.12), assets.carGrilleMat);
    grilleBox.position.set(0, 0.52, 2.27);
    const grilleSurround = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.38, 0.09), assets.alloyRimMat);
    grilleSurround.position.set(0, 0.52, 2.26);
    chassis.add(grilleSurround, grilleBox);
    for (const sy of [0.42, 0.49, 0.56, 0.63]) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.025, 0.14), assets.alloyRimMat);
      slat.position.set(0, sy, 2.28);
      chassis.add(slat);
    }

    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.06), assets.busRoofMat);
    plate.position.set(0, 0.33, 2.32);
    // Swept crystal projector headlamps + amber indicators + circular bumper fog lamps
    const hlGeo = new THREE.BoxGeometry(0.42, 0.15, 0.12);
    const fogGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.09, 10);
    fogGeo.rotateX(Math.PI / 2);
    for (const side of [-1, 1] as const) {
      const hl = new THREE.Mesh(hlGeo, assets.headlightMat);
      hl.position.set(side * 0.7, 0.69, 2.25);
      hl.rotation.z = side * -0.06;
      const fog = new THREE.Mesh(fogGeo, assets.headlightMat);
      fog.position.set(side * 0.72, 0.39, 2.27);
      chassis.add(hl, fog);
    }
    chassis.add(plate);
  }

  // Twin LED ruby taillights (rear -Z)
  const tlGeo = new THREE.BoxGeometry(0.46, 0.12, 0.1);
  const tlL = new THREE.Mesh(tlGeo, assets.taillightMat);
  tlL.position.set(-0.64, 0.78, isBmwLook ? -2.25 : -2.31);
  const tlR = new THREE.Mesh(tlGeo, assets.taillightMat);
  tlR.position.set(0.64, 0.78, isBmwLook ? -2.25 : -2.31);
  chassis.add(tlL, tlR);

  // Side aerodynamic mirrors
  const mirrorGeo = new THREE.BoxGeometry(0.18, 0.1, 0.14);
  const mirL = new THREE.Mesh(mirrorGeo, paintMat);
  mirL.position.set(-1.02, 1.04, 0.56);
  const mirR = new THREE.Mesh(mirrorGeo, paintMat);
  mirR.position.set(1.02, 1.04, 0.56);
  chassis.add(mirL, mirR);

  // Four spoked rotating wheels grounded at Y = 0
  const wheelRadius = 0.34;
  const wheelOffsets: Array<[number, number]> = [
    [-0.86, 1.38],
    [0.86, 1.38],
    [-0.86, -1.36],
    [0.86, -1.36],
  ];
  const wheels: THREE.Group[] = [];
  for (const [wx, wz] of wheelOffsets) {
    const wheel = buildWheelMesh(assets, wheelRadius, 0.24);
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

  group.userData.wheels = wheels;
  group.userData.chassis = chassis;
  return group;
}

/**
 * Composite Modern 3D Flying Cyber Hover-Car
 * Features sculpted aerodynamic wedge fuselage, wraparound tinted canopy, swept aero wings,
 * 4 animated spinning VTOL turbine rotor pods, pulsing twin plasma jet exhausts, and LED DRLs.
 */
export function buildFlyingCarGroup(
  assets: SharedAssets,
  variant: number,
  includeGroundShadow = true,
): THREE.Group {
  const group = new THREE.Group();
  const hoverRoot = new THREE.Group();
  hoverRoot.position.y = includeGroundShadow ? 0.24 : 0;
  group.add(hoverRoot);

  const paintMat = assets.hoverCarPaintMats[Math.abs(variant) % assets.hoverCarPaintMats.length];
  const thrusterMat = variant % 2 === 0 ? assets.neonCyanMat : assets.neonAmberMat;
  const trimMat = variant % 3 === 0 ? assets.neonMagentaMat : assets.neonCyanMat;

  // 1. Sleek sculpted clearcoat fuselage
  const body = new THREE.Mesh(assets.hoverCarBodyGeo, paintMat);
  body.castShadow = includeGroundShadow;
  body.receiveShadow = includeGroundShadow;
  hoverRoot.add(body);

  // 2. Wraparound panoramic bubble glass canopy
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.34, 1.85), assets.carGlassMat);
  canopy.position.set(0, 1.08, -0.14);
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.44, 0.08), assets.carGlassMat);
  windshield.position.set(0, 1.05, 0.68);
  windshield.rotation.x = -0.92;
  hoverRoot.add(canopy, windshield);

  // 3. Swept-back horizontal delta aero-winglets with neon edge accent
  const wingGeo = new THREE.BoxGeometry(0.48, 0.07, 1.85);
  const wingL = new THREE.Mesh(wingGeo, paintMat);
  wingL.position.set(-1.04, 0.56, -0.15);
  wingL.rotation.z = -0.14;
  const wingR = new THREE.Mesh(wingGeo, paintMat);
  wingR.position.set(1.04, 0.56, -0.15);
  wingR.rotation.z = 0.14;

  const wingTipGeo = new THREE.BoxGeometry(0.06, 0.05, 1.72);
  const tipL = new THREE.Mesh(wingTipGeo, trimMat);
  tipL.position.set(-1.26, 0.59, -0.15);
  const tipR = new THREE.Mesh(wingTipGeo, trimMat);
  tipR.position.set(1.26, 0.59, -0.15);
  hoverRoot.add(wingL, wingR, tipL, tipR);

  // 4. Twin angled rear vertical tail stabilizers
  const finGeo = new THREE.BoxGeometry(0.06, 0.46, 0.68);
  const finL = new THREE.Mesh(finGeo, paintMat);
  finL.position.set(-0.78, 1.08, -1.62);
  finL.rotation.z = 0.24;
  const finR = new THREE.Mesh(finGeo, paintMat);
  finR.position.set(0.78, 1.08, -1.62);
  finR.rotation.z = -0.24;
  hoverRoot.add(finL, finR);

  // 5. 4 Corner VTOL anti-gravity repulsor pods + spinning turbine rotor blades
  const podHousingGeo = new THREE.CylinderGeometry(0.3, 0.34, 0.14, 14);
  const podRingGeo = new THREE.TorusGeometry(0.27, 0.032, 8, 16);
  podRingGeo.rotateX(Math.PI / 2);
  const bladeGeo = new THREE.BoxGeometry(0.48, 0.025, 0.08);
  const podOffsets: Array<[number, number]> = [
    [-0.92, 1.24],
    [0.92, 1.24],
    [-0.96, -1.3],
    [0.96, -1.3],
  ];
  const rotors: THREE.Group[] = [];
  for (const [px, pz] of podOffsets) {
    const housing = new THREE.Mesh(podHousingGeo, assets.carGrilleMat);
    housing.position.set(px, 0.34, pz);
    const ring = new THREE.Mesh(podRingGeo, thrusterMat);
    ring.position.set(px, 0.27, pz);

    const rotor = new THREE.Group();
    rotor.position.set(px, 0.3, pz);
    const blade1 = new THREE.Mesh(bladeGeo, assets.alloyRimMat);
    const blade2 = new THREE.Mesh(bladeGeo, assets.alloyRimMat);
    blade2.rotation.y = Math.PI / 2;
    const spinner = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 8), thrusterMat);
    rotor.add(blade1, blade2, spinner);
    rotors.push(rotor);

    hoverRoot.add(housing, ring, rotor);
  }

  // 6. Full-width razor LED DRL headlight strip (+Z facing player) & twin pulsing rear plasma jet cones
  const frontBar = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 0.12), assets.headlightMat);
  frontBar.position.set(0, 0.56, 2.22);
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.1, 0.22), assets.carGrilleMat);
  splitter.position.set(0, 0.36, 2.18);

  const jetGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.18, 12);
  jetGeo.rotateX(Math.PI / 2);
  const flameGeo = new THREE.ConeGeometry(0.13, 0.72, 10);
  flameGeo.rotateX(-Math.PI / 2);
  const jets: THREE.Mesh[] = [];
  for (const jx of [-0.46, 0.46]) {
    const nozzle = new THREE.Mesh(jetGeo, thrusterMat);
    nozzle.position.set(jx, 0.64, -2.22);
    const flame = new THREE.Mesh(flameGeo, assets.plasmaJetMat);
    flame.position.set(jx, 0.64, -2.58);
    hoverRoot.add(nozzle, flame);
    jets.push(flame);
  }
  const rearBar = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.08, 0.08), assets.taillightMat);
  rearBar.position.set(0, 0.84, -2.18);

  hoverRoot.add(frontBar, splitter, rearBar);

  // 7. Ground contact shadow disc
  if (includeGroundShadow) {
    const shadow = new THREE.Mesh(assets.shadowGeo, assets.shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.scale.set(2.9, 5.4, 1);
    shadow.position.set(0, 0.015, 0);
    group.add(shadow);
  }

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
      // Brake disc rotor inside front/rear hub
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 0.025, 14),
        assets.coinRimMat,
      );
      disc.rotation.z = Math.PI / 2;
      disc.position.x = 0.085;
      wheel.add(disc);
      root.add(wheel);
      wheels.push(wheel);
    }
  } else {
    const gravGeo = new THREE.CylinderGeometry(0.26, 0.3, 0.1, 14);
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
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), assets.alloyRimMat);
  helmet.position.set(0, 1.36, 0.28);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.14), assets.neonCyanMat);
  visor.position.set(0, 1.36, 0.41);
  root.add(riderTorso, spineHump, helmet, visor);

  // 8. Upswept Silver/Carbon Sport Exhaust Canister + Pulsing Flame + Tail LED
  const tailLight = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.1), assets.taillightMat);
  tailLight.position.set(0, 1.0, -1.34);

  const muffler = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.055, 0.56, 10),
    assets.alloyRimMat,
  );
  muffler.rotation.x = Math.PI / 2 - 0.34;
  muffler.position.set(0.26, 0.56, -0.96);

  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.36, 8), assets.plasmaJetMat);
  flame.rotation.x = -Math.PI / 2 + 0.34;
  flame.position.set(0.26, 0.68, -1.32);

  root.add(tailLight, muffler, flame);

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
  starsMesh: THREE.InstancedMesh;
  starsMat: THREE.MeshBasicMaterial;
}

/**
 * Dynamic 3D Celestial Sky Rig: Glowing Sun + Halo, Cratered 3D Moon + Halo, and Starfield Dome
 */
export function buildCelestialRig(assets: SharedAssets): CelestialRig {
  const group = new THREE.Group();

  // 1. 3D Sun + Corona Halo
  const sunGroup = new THREE.Group();
  const sunMat = new THREE.MeshBasicMaterial({ color: 0xfff3b0, fog: false });
  const sunMesh = new THREE.Mesh(new THREE.SphereGeometry(8.5, 20, 16), sunMat);
  const sunHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffb703,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const sunHalo = new THREE.Mesh(new THREE.CircleGeometry(17, 24), sunHaloMat);
  sunGroup.add(sunMesh, sunHalo);
  group.add(sunGroup);

  // 2. 3D Textured Moon + Cool Silver-Blue Halo
  const moonGroup = new THREE.Group();
  const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(6.8, 20, 16), assets.moonMat);
  const moonHaloMat = new THREE.MeshBasicMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.35,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const moonHalo = new THREE.Mesh(new THREE.CircleGeometry(13.5, 24), moonHaloMat);
  moonGroup.add(moonMesh, moonHalo);
  group.add(moonGroup);

  // 3. 260-Star Skyfield InstancedMesh across upper sky hemisphere
  const starCount = 260;
  const starGeo = new THREE.OctahedronGeometry(0.18, 0);
  const starsMat = new THREE.MeshBasicMaterial({
    color: 0xf8fafc,
    transparent: true,
    opacity: 0.0,
    fog: false,
  });
  const starsMesh = new THREE.InstancedMesh(starGeo, starsMat, starCount);
  starsMesh.frustumCulled = false;

  const dummy = new THREE.Object3D();
  for (let i = 0; i < starCount; i++) {
    // Deterministic Fibonacci-sphere upper dome distribution
    const t = (i + 0.5) / starCount;
    const phi = Math.acos(1 - t * 0.78); // upper hemisphere above horizon
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    const r = 215 + (i % 7) * 5;
    dummy.position.set(
      r * Math.sin(phi) * Math.cos(theta),
      r * Math.cos(phi),
      r * Math.sin(phi) * Math.sin(theta),
    );
    const s = 0.65 + (i % 5) * 0.32;
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    starsMesh.setMatrixAt(i, dummy.matrix);
  }
  starsMesh.instanceMatrix.needsUpdate = true;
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
    uLightning: { value: number };
  };
}

/**
 * Procedural 100% offline vertex-shader dynamic skybox blending smoothly between:
 *  - Deep Space Black (Night)
 *  - Sunset Purple-Orange (Evening)
 *  - Bright Morning Blue (Day)
 *  - Moody Overcast Slate / Rainstorm Deck (Rain / Storm)
 * with volumetric animated FBM clouds, solar/lunar corona, Milky Way, and star pinpoints.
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
    uHorizonColor: { value: new THREE.Color(0x67b6f7) },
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
        float horizonBand = pow(1.0 - y, 2.35);
        float midBand = smoothstep(0.05, 0.58, y);
        float sunAzimuthFocus = pow(max(dot(dir, normalize(uSunDir)), 0.0), 2.5);

        // 1. Night: Deep Space Black -> Cosmic Obsidian Edge
        vec3 spaceZenith = vec3(0.004, 0.005, 0.014);
        vec3 spaceMid = vec3(0.010, 0.014, 0.038);
        vec3 spaceHorizon = vec3(0.024, 0.032, 0.082);
        vec3 nightGrad = mix(spaceHorizon, mix(spaceMid, spaceZenith, midBand), smoothstep(0.0, 0.42, y));

        // 2. Evening: Sunset Purple Zenith -> Rich Magenta Dusk -> Vibrant Sunset Orange Horizon
        vec3 sunsetZenith = vec3(0.14, 0.04, 0.30);
        vec3 sunsetPurple = vec3(0.48, 0.14, 0.44);
        vec3 sunsetOrange = vec3(1.0, 0.43, 0.12);
        vec3 eveningGrad = mix(
          mix(sunsetZenith, sunsetPurple, pow(1.0 - y, 1.25)),
          sunsetOrange,
          clamp(pow(1.0 - y, 3.2) + sunAzimuthFocus * (1.0 - y) * 0.42, 0.0, 1.0)
        );

        // 3. Day: Bright Morning Sapphire Blue -> Sunlit Cerulean -> Crisp Morning Cyan-White
        vec3 morningZenith = vec3(0.06, 0.36, 0.88);
        vec3 morningAzure = vec3(0.28, 0.66, 0.98);
        vec3 morningHorizon = vec3(0.75, 0.90, 1.0);
        vec3 dayGrad = mix(mix(morningZenith, morningAzure, horizonBand * 0.72), morningHorizon, pow(1.0 - y, 3.5));

        // Vertex-level blend across Deep Space Black, Sunset Purple-Orange, and Bright Morning Blue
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

      float fbm(vec2 p) {
        float val = 0.0;
        float amp = 0.5;
        mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
        for (int i = 0; i < 4; i++) {
          val += amp * noise2D(p);
          p = rot * p * 2.04 + vec2(13.1, 7.7);
          amp *= 0.5;
        }
        return val;
      }

      void main() {
        vec3 dir = normalize(vLocalDir);
        float y = clamp(dir.y, 0.0, 1.0);
        vec3 skyCol = vVertexSkyColor;

        // Rain/Overcast atmospheric slate tint so 'rain' visibly contrasts clear 'day' & 'night'
        vec3 rainZenith = mix(vec3(0.09, 0.15, 0.24), vec3(0.015, 0.03, 0.07), uNightWeight);
        vec3 rainHorizon = mix(vec3(0.24, 0.34, 0.46), vec3(0.05, 0.09, 0.17), uNightWeight);
        vec3 rainSky = mix(rainHorizon, rainZenith, smoothstep(0.0, 0.65, y));
        skyCol = mix(skyCol, rainSky, clamp(uRainWeight * 0.68 + uOvercastWeight * 0.22, 0.0, 0.85));

        float clearFactor = clamp(1.0 - uRainWeight * 0.72, 0.18, 1.0);

        // 1. Tight Solar Corona & Sunset Rim Scatter (softened under rain clouds)
        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        float sunWide = pow(sunDot, 5.0);
        float sunTight = pow(sunDot, 56.0);
        vec3 sunGlowDay = vec3(1.0, 0.97, 0.88) * sunWide * 0.22 + vec3(1.0, 0.99, 0.94) * sunTight * 0.48;
        vec3 sunGlowEve = vec3(1.0, 0.45, 0.14) * sunWide * 0.52 + vec3(1.0, 0.78, 0.40) * sunTight * 0.72;
        skyCol += (sunGlowDay * uDayWeight + sunGlowEve * uEveningWeight) * clearFactor;

        // 2. Lunar Halo, Deep Space Milky Way Dust & Crisp Pinpoint Stars
        float moonDot = max(dot(dir, normalize(uMoonDir)), 0.0);
        float moonGlow = pow(moonDot, 18.0) * 0.24 + pow(moonDot, 72.0) * 0.34;
        skyCol += vec3(0.55, 0.74, 0.98) * moonGlow * (uNightWeight + uEveningWeight * 0.30) * clearFactor;

        if (uNightWeight > 0.05 && dir.y > 0.02) {
          float starClarity = clamp(1.0 - uRainWeight * 0.85, 0.1, 1.0);
          float milkyBand = exp(-pow((dir.x * 0.65 + dir.y * 0.75 - 0.34) * 3.8, 2.0));
          float dust = fbm(dir.xz * 4.5 + vec2(2.4, 5.1));
          skyCol += vec3(0.11, 0.16, 0.34) * milkyBand * smoothstep(0.35, 0.85, dust) * uNightWeight * 0.52 * starClarity;

          vec2 starGrid = (dir.xz / (dir.y + 0.38)) * 96.0;
          vec2 starId = floor(starGrid);
          vec2 starF = fract(starGrid) - 0.5;
          float starSeed = hash21(starId);
          if (starSeed > 0.968) {
            vec2 jitter = (vec2(hash21(starId + vec2(1.3, 4.7)), hash21(starId + vec2(7.9, 2.1))) - 0.5) * 0.55;
            float starDist = length(starF - jitter);
            float pinpoint = smoothstep(0.12, 0.015, starDist);
            float twinkle = 0.6 + 0.4 * sin(uTime * 2.5 + starSeed * 120.0);
            skyCol += vec3(0.90, 0.95, 1.0) * pinpoint * twinkle * uNightWeight * starClarity * smoothstep(0.03, 0.20, y);
          }
        }

        // 3. Procedural Multi-Octave Animated Volumetric Cloud Stratum (thicker & faster in rain)
        if (dir.y > 0.015) {
          vec2 cloudUv = dir.xz / (dir.y + 0.18) * 1.12;
          float windSpeed = 1.0 + uRainWeight * 1.25;
          cloudUv += vec2(uTime * 0.011 * windSpeed, -uTime * 0.017 * windSpeed);
          float c1 = fbm(cloudUv * 1.35);
          float c2 = fbm(cloudUv * 2.75 - vec2(uTime * 0.006 * windSpeed, 0.0));
          float cloudLow = mix(0.50, 0.30, uOvercastWeight);
          float cloudHigh = mix(0.78, 0.64, uOvercastWeight);
          float cloudDensity = smoothstep(cloudLow, cloudHigh, c1 * 0.72 + c2 * 0.34);
          float horizonFade = smoothstep(0.02, 0.24, y);
          float cloudMask = cloudDensity * horizonFade * clamp((0.72 - uNightWeight * 0.32) + uOvercastWeight * 0.32, 0.2, 0.94);

          float lightSide = smoothstep(0.35, 0.82, c2) * 0.65 + sunWide * 0.35;
          vec3 cloudDay = mix(vec3(0.76, 0.88, 0.98), vec3(1.0, 0.99, 0.98), lightSide);
          vec3 cloudEve = mix(vec3(0.32, 0.16, 0.40), vec3(1.0, 0.58, 0.28), lightSide);
          vec3 cloudNight = mix(vec3(0.02, 0.03, 0.07), vec3(0.14, 0.20, 0.34), lightSide * 0.5 + moonGlow * 1.4);
          vec3 cloudRain = mix(vec3(0.14, 0.20, 0.29), vec3(0.30, 0.40, 0.52), lightSide * (1.0 - uNightWeight * 0.65));

          vec3 cloudCol = cloudDay * uDayWeight + cloudEve * uEveningWeight + cloudNight * uNightWeight;
          cloudCol = mix(cloudCol, cloudRain, uRainWeight * 0.82);
          skyCol = mix(skyCol, cloudCol, cloudMask);
        }

        // Storm lightning atmospheric flash
        skyCol += vec3(0.65, 0.75, 1.0) * uLightning * 0.38;

        // Smooth blend below horizon into fog color so skyline gaps are seamless
        float belowHorizon = smoothstep(-0.08, 0.03, vLocalDir.y);
        skyCol = mix(uHorizonColor, skyCol, belowHorizon);

        gl_FragColor = vec4(skyCol, 1.0);
      }
    `,
  });

  // High-resolution dome tessellation (64x36) for silky-smooth vertex-shaded skybox gradients
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(235, 64, 36), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return { mesh, uniforms };
}

/**
 * Composite 10-part Modern City Express Transit Bus (replaces legacy train slot on the road)
 */
export function buildMetroTrainGroup(assets: SharedAssets): THREE.Group {
  const group = new THREE.Group();

  // 1. Chassis frame
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.28, 12.6), assets.carGrilleMat);
  chassis.position.set(0, 0.42, 0);
  group.add(chassis);

  // 2. Main passenger coach body
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.36, 2.48, 12.4), assets.busBodyMat);
  hull.position.set(0, 1.72, 0);
  hull.castShadow = true;
  hull.receiveShadow = true;
  group.add(hull);

  // 3. Roof & HVAC units
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.22, 12.1), assets.busRoofMat);
  roof.position.set(0, 3.04, 0);
  const acPod = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.24, 3.8), assets.steelMat);
  acPod.position.set(0, 3.24, -1.4);
  group.add(roof, acPod);

  // 4. Front panoramic windshield & destination LED header (+Z facing player)
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.32, 0.14), assets.carGlassMat);
  windshield.position.set(0, 1.98, 6.22);
  const destLed = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.24, 0.14), assets.neonAmberMat);
  destLed.position.set(0, 2.82, 6.21);
  group.add(windshield, destLed);

  // 5. Front bumper & LED headlights
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.36, 0.28), assets.carGrilleMat);
  bumper.position.set(0, 0.56, 6.26);
  const hlGeo = new THREE.BoxGeometry(0.38, 0.16, 0.14);
  const hlL = new THREE.Mesh(hlGeo, assets.headlightMat);
  hlL.position.set(-0.82, 0.92, 6.24);
  const hlR = new THREE.Mesh(hlGeo, assets.headlightMat);
  hlR.position.set(0.82, 0.92, 6.24);
  group.add(bumper, hlL, hlR);

  // 6. 6 Rubber wheels with alloy rims
  const busWheelR = 0.44;
  for (const wz of [4.1, -2.6, -4.4]) {
    const wL = buildWheelMesh(assets, busWheelR, 0.28);
    wL.position.set(-1.05, busWheelR, wz);
    const wR = buildWheelMesh(assets, busWheelR, 0.28);
    wR.position.set(1.05, busWheelR, wz);
    group.add(wL, wR);
  }

  // 7. Contact shadow
  const shadow = new THREE.Mesh(assets.shadowGeo, assets.shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(3.2, 14.2, 1);
  shadow.position.set(0, 0.015, 0);
  group.add(shadow);

  return group;
}

/**
 * Composite 6-part Highway Workzone Low Barrier (Jumpable, Y: 0..1.05m)
 */
export function buildLowBarrierGroup(assets: SharedAssets): THREE.Group {
  const group = new THREE.Group();

  const footGeo = new THREE.BoxGeometry(0.32, 0.16, 0.92);
  const footL = new THREE.Mesh(footGeo, assets.bogieMat);
  footL.position.set(-0.92, 0.08, 0);
  const footR = new THREE.Mesh(footGeo, assets.bogieMat);
  footR.position.set(0.92, 0.08, 0);
  group.add(footL, footR);

  const postGeo = new THREE.BoxGeometry(0.16, 0.86, 0.16);
  const postL = new THREE.Mesh(postGeo, assets.steelMat);
  postL.position.set(-0.92, 0.52, 0);
  const postR = new THREE.Mesh(postGeo, assets.steelMat);
  postR.position.set(0.92, 0.52, 0);
  group.add(postL, postR);

  const beam = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.44, 0.24), assets.hazardMat);
  beam.position.set(0, 0.72, 0);
  beam.castShadow = true;
  group.add(beam);

  const topBar = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.09, 0.28), assets.neonAmberMat);
  topBar.position.set(0, 0.99, 0);
  group.add(topBar);

  const shadow = new THREE.Mesh(assets.shadowGeo, assets.shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(2.8, 1.4, 1);
  shadow.position.set(0, 0.015, 0);
  group.add(shadow);

  return group;
}

/**
 * Composite 7-part High-Tech Holographic Overhead Banner Gantry (Slideable underneath, clearance Y: 0..1.22m)
 */
export function buildHighBarrierGroup(assets: SharedAssets, variant = 0): THREE.Group {
  const group = new THREE.Group();

  const legGeo = new THREE.BoxGeometry(0.22, 3.2, 0.28);
  const legL = new THREE.Mesh(legGeo, assets.steelMat);
  legL.position.set(-1.18, 1.6, 0);
  legL.castShadow = true;
  const legR = new THREE.Mesh(legGeo, assets.steelMat);
  legR.position.set(1.18, 1.6, 0);
  legR.castShadow = true;
  group.add(legL, legR);

  const padGeo = new THREE.BoxGeometry(0.42, 0.12, 0.52);
  const padL = new THREE.Mesh(padGeo, assets.bogieMat);
  padL.position.set(-1.18, 0.06, 0);
  const padR = new THREE.Mesh(padGeo, assets.bogieMat);
  padR.position.set(1.18, 0.06, 0);
  group.add(padL, padR);

  const panel = new THREE.Mesh(new THREE.BoxGeometry(2.55, 1.45, 0.26), assets.darkTrimMat);
  panel.position.set(0, 2.02, 0);
  panel.castShadow = true;
  group.add(panel);

  if (assets.neonSignMats.length > 0) {
    const signMat = assets.neonSignMats[Math.abs(variant) % assets.neonSignMats.length];
    const bannerFace = new THREE.Mesh(new THREE.PlaneGeometry(2.38, 1.24), signMat);
    bannerFace.position.set(0, 2.02, 0.14);
    group.add(bannerFace);
  }

  const truss = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.28, 0.34), assets.bogieMat);
  truss.position.set(0, 3.05, 0);
  group.add(truss);

  const laserBar = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.1, 0.3), assets.neonMagentaMat);
  laserBar.position.set(0, 1.28, 0);
  group.add(laserBar);

  return group;
}

/**
 * Composite 4-part Embossed 3D Gold Tech-Credit Coin (uses shared GPU geometries)
 */
export function buildCoinGroup(assets: SharedAssets): THREE.Group {
  const group = new THREE.Group();

  const rim = new THREE.Mesh(assets.coinRimGeo, assets.coinRimMat);
  group.add(rim);

  const disc = new THREE.Mesh(assets.coinDiscGeo, assets.coinCoreMat);
  disc.rotation.x = Math.PI / 2;
  group.add(disc);

  const emblem = new THREE.Mesh(assets.coinEmblemGeo, assets.coinRimMat);
  emblem.scale.set(0.75, 1.18, 0.48);
  group.add(emblem);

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
        : assets.hoverSkillMat;

  // Outer rotating holographic runic containment halo
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.042, 8, 24), accentMat);
  const innerHoloRing = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.018, 6, 20), assets.neonCyanMat);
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
 * First-Person Multi-Part 3D Anti-Grav Hoverboard with Twin Turbine Thrusters & Plasma Exhaust
 */
export function buildPlayerHoverboardGroup(trail: HoverboardTrailConfig): {
  group: THREE.Group;
  glowMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();

  const deckMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.22,
    metalness: 0.78,
    clearcoat: 0.9,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.25,
    metalness: 0.88,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: trail.primaryHex,
    emissive: trail.primaryHex,
    emissiveIntensity: 1.7,
    roughness: 0.2,
  });
  const plasmaMat = new THREE.MeshBasicMaterial({
    color: trail.primaryHex,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const mainDeck = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 1.55), deckMat);
  group.add(mainDeck);

  // Textured dual anti-slip footpads
  const padGeo = new THREE.BoxGeometry(0.46, 0.025, 0.38);
  const padFront = new THREE.Mesh(padGeo, metalMat);
  padFront.position.set(0, 0.045, -0.34);
  const padRear = new THREE.Mesh(padGeo, metalMat);
  padRear.position.set(0, 0.045, 0.32);
  group.add(padFront, padRear);

  const noseShape = new THREE.Shape();
  noseShape.moveTo(-0.34, 0);
  noseShape.lineTo(0.34, 0);
  noseShape.lineTo(0, 0.48);
  noseShape.closePath();
  const noseGeo = new THREE.ExtrudeGeometry(noseShape, {
    depth: 0.07,
    bevelEnabled: true,
    bevelSize: 0.015,
    bevelThickness: 0.015,
    bevelSegments: 2,
  });
  noseGeo.rotateX(-Math.PI / 2);
  const noseTip = new THREE.Mesh(noseGeo, deckMat);
  noseTip.position.set(0, -0.035, -0.77);
  group.add(noseTip);

  const railL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 1.52), glowMat);
  railL.position.set(-0.34, 0.02, -0.02);
  const railR = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 1.52), glowMat);
  railR.position.set(0.34, 0.02, -0.02);
  const coreStrip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 1.45), glowMat);
  coreStrip.position.set(0, 0.025, -0.14);

  // Twin rear turbine thruster pods + additive plasma cones
  const podGeo = new THREE.CylinderGeometry(0.085, 0.1, 0.32, 12);
  podGeo.rotateX(Math.PI / 2);
  const flameGeo = new THREE.ConeGeometry(0.085, 0.48, 10);
  flameGeo.rotateX(Math.PI / 2);
  for (const sx of [-0.2, 0.2]) {
    const pod = new THREE.Mesh(podGeo, metalMat);
    pod.position.set(sx, -0.02, 0.72);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.016, 6, 14), glowMat);
    ring.position.set(sx, -0.02, 0.87);
    const flame = new THREE.Mesh(flameGeo, plasmaMat);
    flame.position.set(sx, -0.02, 1.08);
    group.add(pod, ring, flame);
  }

  group.add(railL, railR, coreStrip);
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

  // Ensure lightPool texture reference is bound via textures param cleanly
  if (!poolMat.map) poolMat.map = textures.lightPool;

  lamp.add(basePlinth, pole, arm, housing, bulb, lightCone, lightPool, poleCollar, banner);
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
  const accentPool = [
    assets.neonCyanMat,
    assets.neonMagentaMat,
    assets.neonAmberMat,
    assets.neonEmeraldMat,
  ];
  const planterAccent = accentPool[Math.abs(seed) % accentPool.length];

  // 1. Raised architectural stone tree planter + dark mulch bed flush on sidewalk
  const planterBox = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.28, 2.1), assets.concreteMat);
  planterBox.position.y = 0.14;
  planterBox.receiveShadow = true;
  const planterTrim = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.06, 2.16), planterAccent);
  planterTrim.position.y = 0.24;
  const soilBed = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.3, 1.82), assets.treeSoilMat);
  soilBed.position.y = 0.15;
  tree.add(planterBox, planterTrim, soilBed);

  // 2. Root-flared gnarled bark trunk
  const trunk = new THREE.Mesh(createTreeTrunkLathe(), assets.treeBarkMat);
  trunk.position.y = 0.24;
  trunk.castShadow = true;
  tree.add(trunk);

  // 3. 3 Forked primary wooden limbs reaching outward into the crown
  const branchGeo = new THREE.CylinderGeometry(0.05, 0.095, 1.45, 7);
  for (let b = 0; b < 3; b++) {
    const yaw = (b * Math.PI * 2) / 3 + (seed % 5) * 0.45;
    const branchPivot = new THREE.Group();
    branchPivot.position.set(0, 2.15, 0);
    branchPivot.rotation.y = yaw;
    branchPivot.rotation.z = 0.62;
    const limb = new THREE.Mesh(branchGeo, assets.treeBarkMat);
    limb.position.y = 0.68;
    limb.castShadow = true;
    branchPivot.add(limb);
    tree.add(branchPivot);
  }

  // 4. Organic perturbed botanical leaf clusters (non-spherical leafy silhouettes)
  const canopyGeo = new THREE.IcosahedronGeometry(1, 2);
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
    leaf.castShadow = true;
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

function buildRealisticBuilding(
  assets: SharedAssets,
  width: number,
  height: number,
  depth: number,
  _isGlass: boolean,
  seed: number,
  roadSide: -1 | 1,
  districtPrimaryMat: THREE.MeshStandardMaterial,
  districtSecondaryMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const bGroup = new THREE.Group();
  // Every roadside building features futuristic curtain-wall architectural glass
  const mainMat = assets.glassTowerMat;
  const accentMat = seed % 2 === 0 ? districtPrimaryMat : districtSecondaryMat;
  const secondaryAccent = seed % 2 === 0 ? districtSecondaryMat : districtPrimaryMat;

  const podiumH = 4.4;
  const podium = new THREE.Mesh(
    new THREE.BoxGeometry(width + 1.2, podiumH, depth + 1.2),
    assets.glassTowerMat,
  );
  podium.position.set(0, podiumH * 0.5, 0);
  podium.castShadow = true;
  podium.receiveShadow = true;
  const podiumCornice = new THREE.Mesh(
    new THREE.BoxGeometry(width + 1.5, 0.42, depth + 1.5),
    assets.steelMat,
  );
  podiumCornice.position.set(0, podiumH, 0);
  const storefrontGlass = new THREE.Mesh(
    new THREE.BoxGeometry(width + 1.32, 2.7, depth * 0.82),
    assets.glassTowerMat,
  );
  storefrontGlass.position.set(0, 1.75, 0);
  bGroup.add(podium, podiumCornice, storefrontGlass);

  // Glowing cantilevered glass-canopy awning & cyber signage facing the boulevard
  const facingX = -roadSide * (width * 0.5 + 0.78);
  const awning = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, depth * 0.78), accentMat);
  awning.position.set(facingX, 3.2, 0);
  bGroup.add(awning);

  if (assets.neonSignMats.length > 0) {
    const signMat = assets.neonSignMats[Math.abs(seed) % assets.neonSignMats.length];
    const signBoard = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 2.65), signMat);
    signBoard.position.set(facingX - roadSide * 0.14, podiumH + 3.4, 0);
    signBoard.rotation.y = -roadSide * (Math.PI / 2);
    bGroup.add(signBoard);
  }

  // Primary tapered glass tower shaft with brushed silver-titanium steel curtain mullions
  const shaftH = height * 0.72;
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(width, shaftH, depth), mainMat);
  shaft.position.set(0, podiumH + shaftH * 0.5, 0);
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  bGroup.add(shaft);

  const ledgeGeo = new THREE.BoxGeometry(width + 0.85, 0.48, depth + 0.85);
  const midLedge = new THREE.Mesh(ledgeGeo, assets.steelMat);
  midLedge.position.set(0, podiumH + shaftH * 0.52, 0);
  const midGlow = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.92, 0.18, depth + 0.92),
    secondaryAccent,
  );
  midGlow.position.set(0, podiumH + shaftH * 0.52 + 0.34, 0);
  const topLedge = new THREE.Mesh(ledgeGeo, assets.steelMat);
  topLedge.position.set(0, podiumH + shaftH, 0);
  const crownGlow = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.95, 0.24, depth + 0.95),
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
  upper.castShadow = true;
  bGroup.add(upper);

  const roofY = podiumH + shaftH + upperH;
  const roofTrim = new THREE.Mesh(
    new THREE.BoxGeometry(upperW + 0.4, 0.28, upperD + 0.4),
    accentMat,
  );
  roofTrim.position.set(0, roofY + 0.14, 0);
  bGroup.add(roofTrim);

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
function batchStaticSegmentGroup(group: THREE.Group): void {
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
    if (obj.userData?.animated) {
      if (obj.userData.animKind === 'elevator') animatedElevators.push(obj);
      else if (obj.userData.animKind === 'rotor') animatedRotors.push(obj);
      else if (obj.userData.animKind === 'beacon') animatedBeacons.push(obj);
      return;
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

    const key = `${mId}|${obj.castShadow ? 1 : 0}|${obj.receiveShadow ? 1 : 0}`;
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = {
        material: mat,
        castShadow: obj.castShadow,
        receiveShadow: obj.receiveShadow,
        geometries: [],
      };
      buckets.set(key, bucket);
    }
    bucket.geometries.push(cloned);
    meshesToRemove.push(obj);
  });

  // Remove original individual static meshes and attach merged batches directly to segment root
  for (const m of meshesToRemove) {
    m.parent?.remove(m);
  }
  for (const b of buckets.values()) {
    const merged = b.geometries.length === 1 ? b.geometries[0] : mergeGeometries(b.geometries, false);
    if (merged) {
      const batchMesh = new THREE.Mesh(merged, b.material);
      batchMesh.castShadow = b.castShadow;
      batchMesh.receiveShadow = b.receiveShadow;
      group.add(batchMesh);
      if (b.geometries.length > 1) {
        for (const g of b.geometries) g.dispose();
      }
    } else {
      for (const g of b.geometries) {
        const m = new THREE.Mesh(g, b.material);
        m.castShadow = b.castShadow;
        m.receiveShadow = b.receiveShadow;
        group.add(m);
      }
    }
  }

  group.userData.animatedElevators = animatedElevators;
  group.userData.animatedRotors = animatedRotors;
  group.userData.animatedBeacons = animatedBeacons;
}

export function buildCloudCluster(assets: SharedAssets, seed: number): THREE.Group {
  const cloud = new THREE.Group();
  const puffGeo = new THREE.SphereGeometry(1, 12, 8);
  const puffs = [
    { x: 0, y: 0, z: 0, sx: 7.2, sy: 1.6, sz: 4.8 },
    { x: -4.8, y: -0.35, z: 1.1, sx: 5.2, sy: 1.35, sz: 3.9 },
    { x: 4.9, y: -0.25, z: -0.9, sx: 5.4, sy: 1.4, sz: 4.0 },
    { x: 1.3, y: 0.75, z: 0.4, sx: 4.5, sy: 1.45, sz: 3.4 },
  ];
  for (const pf of puffs) {
    const m = new THREE.Mesh(puffGeo, assets.cloudMat);
    m.position.set(pf.x, pf.y, pf.z);
    m.scale.set(pf.sx, pf.sy, pf.sz);
    cloud.add(m);
  }
  cloud.rotation.y = (seed * 0.9) % Math.PI;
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
 * Recycled 3-Lane Rain-Slicked Asphalt Road & District-Reactive Cyber-Metro City Avenue Segment (32m long)
 */
export function buildTrackSegmentGroup(
  segmentLength: number,
  textures: ProceduralTextures,
  assets: SharedAssets,
  index: number,
): THREE.Group {
  const group = new THREE.Group();

  // Per-segment district accent materials updated automatically when recycling into new districts
  const districtPrimaryMat = new THREE.MeshStandardMaterial({
    color: 0x00f0ff,
    emissive: 0x00e5ff,
    emissiveIntensity: 1.65,
    roughness: 0.2,
  });
  const districtSecondaryMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  group.userData.districtPrimaryMat = districtPrimaryMat;
  group.userData.districtSecondaryMat = districtSecondaryMat;

  const furniturePrimaryPoolMat = new THREE.MeshBasicMaterial({
    color: 0x00e5ff,
    map: textures.lightPool,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const furnitureSecondaryPoolMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    map: textures.lightPool,
    transparent: true,
    opacity: 0.2,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const furnitureBinPoolMat = new THREE.MeshBasicMaterial({
    color: 0x10b981,
    map: textures.lightPool,
    transparent: true,
    opacity: 0.2,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  group.userData.furniturePrimaryPoolMat = furniturePrimaryPoolMat;
  group.userData.furnitureSecondaryPoolMat = furnitureSecondaryPoolMat;
  group.userData.furnitureBinPoolMat = furnitureBinPoolMat;

  const roadMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.roadAlbedo,
    bumpMap: textures.roadBump,
    bumpScale: 0.036,
    roughnessMap: textures.roadRoughness,
    roughness: 0.56,
    metalness: 0.22,
    envMapIntensity: 1.55,
  });
  group.userData.roadMat = roadMat;

  // 1. 3-Lane Rain-Slicked Modern Asphalt Roadway
  const road = new THREE.Mesh(new THREE.PlaneGeometry(11.4, segmentLength), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.receiveShadow = true;
  group.add(road);

  // Reflective Highway Cat's-Eye Road Studs along dashed lane lines (x = +/- 1.72)
  const studBodyGeo = new THREE.BoxGeometry(0.16, 0.025, 0.22);
  const studLensGeo = new THREE.BoxGeometry(0.11, 0.018, 0.08);
  for (const sz of [-12, -4, 4, 12]) {
    for (const sx of [-1.72, 1.72]) {
      const body = new THREE.Mesh(studBodyGeo, assets.steelMat);
      body.position.set(sx, 0.012, sz);
      const lens = new THREE.Mesh(
        studLensGeo,
        sx < 0 ? districtSecondaryMat : districtPrimaryMat,
      );
      lens.position.set(sx, 0.022, sz + 0.04);
      group.add(body, lens);
    }
  }

  // Recessed gutter storm drain grates along curb edges
  const drainGeo = new THREE.BoxGeometry(0.44, 0.02, 0.85);
  const drainL = new THREE.Mesh(drainGeo, assets.darkTrimMat);
  drainL.position.set(-5.36, 0.01, 0);
  const drainR = new THREE.Mesh(drainGeo, assets.darkTrimMat);
  drainR.position.set(5.36, 0.01, 0);
  group.add(drainL, drainR);

  // 2. Raised Concrete Road Curbs, Glowing Curb Reflectors & Colorful Stone Sidewalks
  const curbGeo = new THREE.BoxGeometry(0.55, 0.32, segmentLength);
  const curbL = new THREE.Mesh(curbGeo, assets.concreteMat);
  curbL.position.set(-5.95, 0.14, 0);
  curbL.receiveShadow = true;
  const curbR = new THREE.Mesh(curbGeo, assets.concreteMat);
  curbR.position.set(5.95, 0.14, 0);
  curbR.receiveShadow = true;
  group.add(curbL, curbR);

  const curbAccentGeo = new THREE.BoxGeometry(0.08, 0.06, 1.4);
  for (const cz of [-10, 2]) {
    const caL = new THREE.Mesh(curbAccentGeo, districtSecondaryMat);
    caL.position.set(-5.68, 0.24, cz);
    const caR = new THREE.Mesh(curbAccentGeo, districtPrimaryMat);
    caR.position.set(5.68, 0.24, cz);
    group.add(caL, caR);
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

  // Paired Neon Benches & Digital Dustbins creating lived-in seating pockets on both footpaths every segment
  const benchLeftA = buildNeonBench(assets, -1, districtPrimaryMat, districtSecondaryMat);
  benchLeftA.position.set(-7.55, 0.17, -4.6);
  const binLeftA = buildDigitalDustbin(assets, -1, districtPrimaryMat, index);
  binLeftA.position.set(-7.15, 0.17, -2.5);
  binLeftA.rotation.y = 0.24;

  const benchLeftB = buildNeonBench(assets, -1, districtSecondaryMat, districtPrimaryMat);
  benchLeftB.position.set(-7.55, 0.17, -12.0);
  const binLeftB = buildDigitalDustbin(assets, -1, districtSecondaryMat, index + 1);
  binLeftB.position.set(-7.15, 0.17, 6.2);
  binLeftB.rotation.y = 0.24;

  const benchRightA = buildNeonBench(assets, 1, districtSecondaryMat, districtPrimaryMat);
  benchRightA.position.set(7.55, 0.17, -4.6);
  const binRightA = buildDigitalDustbin(assets, 1, districtSecondaryMat, index + 2);
  binRightA.position.set(7.15, 0.17, -2.5);
  binRightA.rotation.y = -0.24;

  const benchRightB = buildNeonBench(assets, 1, districtPrimaryMat, districtSecondaryMat);
  benchRightB.position.set(7.55, 0.17, -12.0);
  const binRightB = buildDigitalDustbin(assets, 1, districtPrimaryMat, index + 3);
  binRightB.position.set(7.15, 0.17, 6.2);
  binRightB.rotation.y = -0.24;

  group.add(
    benchLeftA,
    binLeftA,
    benchLeftB,
    binLeftB,
    benchRightA,
    binRightA,
    benchRightB,
    binRightB,
  );

  furnitureLightAnchors.push(
    { x: -7.55, y: 0.17, z: -4.6, kind: 'bench', useSecondary: false },
    { x: -7.15, y: 0.17, z: -2.5, kind: 'bin', useSecondary: false },
    { x: -7.55, y: 0.17, z: -12.0, kind: 'bench', useSecondary: true },
    { x: -7.15, y: 0.17, z: 6.2, kind: 'bin', useSecondary: true },
    { x: 7.55, y: 0.17, z: -4.6, kind: 'bench', useSecondary: true },
    { x: 7.15, y: 0.17, z: -2.5, kind: 'bin', useSecondary: true },
    { x: 7.55, y: 0.17, z: -12.0, kind: 'bench', useSecondary: false },
    { x: 7.15, y: 0.17, z: 6.2, kind: 'bin', useSecondary: false },
  );
  group.userData.furnitureLightAnchors = furnitureLightAnchors;

  // Soft color-matched radial ground glow pools under each street furniture asset (batched by material into 3 draw calls)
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

  // Curbside reflective safety bollards & classic red fire hydrant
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

  // Futuristic Cyber-Runic Energy Pylons flanking avenue plazas
  if (index % 2 === 1) {
    const pylonL = buildRunicPylon(assets, districtPrimaryMat, districtSecondaryMat);
    pylonL.position.set(-7.8, 0.17, 12.2);
    const pylonR = buildRunicPylon(assets, districtSecondaryMat, districtPrimaryMat);
    pylonR.position.set(7.8, 0.17, 12.2);
    group.add(pylonL, pylonR);
  }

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

  // 5. Second-Row Background Skyline Towers (no shadow casting for fast GPU shadow pass)
  const bgLeftH = 42 + ((index * 23) % 28);
  const bgRightH = 46 + ((index * 29) % 26);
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
  group.add(bgLeft, bgRight);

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
  batchStaticSegmentGroup(group);

  return group;
}
