import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { fetchGlbArrayBuffer } from './glbFetch';
import { batchStaticMeshesByMaterial } from './meshBatcher';

export const TRAIN_CROSSING_GLB_DRIVE_FILE_ID = '132NFdPJyleXOv7vmgD-6xc-_44MmVT1R';
export const TRAIN_CROSSING_GLB_LOCAL_URL = './assets/train_crossing.glb';

/** Exact measured dimensions of FreightCar_PassThrough at uniform scale 1.0. */
export const TRAIN_CROSSING_RAW_WIDTH_M = 14.48;
export const TRAIN_CROSSING_RAW_HEIGHT_M = 4.93;
export const TRAIN_CROSSING_RAW_DEPTH_M = 3.45;
export const TRAIN_CROSSING_TUNNEL_CLEAR_WIDTH_M = 4.4;
export const TRAIN_CROSSING_TUNNEL_FLOOR_Y_M = 1.365;
export const TRAIN_CROSSING_TARGET_SCALE = 1.0;

export type TrainCrossingMaterialRole =
  | 'amber_lamp'
  | 'red_lamp'
  | 'glass'
  | 'hazard'
  | 'tunnel_floor'
  | 'tunnel_wall'
  | 'steel'
  | 'hull'
  | 'bogie'
  | 'wheel'
  | 'other';

export interface TrainCrossingAlignment {
  scale: number;
  offsetY: number;
  widthM: number;
  heightM: number;
  depthM: number;
  tunnelFloorYM: number;
}

export interface TrainCrossingGlbRig {
  alignment: TrainCrossingAlignment;
  sourceMeshCount: number;
  drawCallCount: number;
  textureCount: number;
  textures: THREE.Texture[];
  materials: THREE.Material[];
  geometries: THREE.BufferGeometry[];
  createCrossingInstance: () => THREE.Group;
  dispose: () => void;
}

export interface LoadTrainCrossingGlbOptions {
  url?: string;
  maxAnisotropy?: number;
}

/**
 * Classifies FreightCar_PassThrough material names for realistic PBR tuning:
 * bright amber clearance & red marker lamps, dark tinted glass, reflective hazard chevrons,
 * weathered steel hull, and cast-iron bogies.
 */
export function classifyTrainCrossingMaterialRole(name: string): TrainCrossingMaterialRole {
  const n = name.toLowerCase();
  if (n.includes('amber_clearancelamp') || n.includes('amber_lamp')) return 'amber_lamp';
  if (n.includes('red_markerlamp') || n.includes('red_lamp')) return 'red_lamp';
  if (n.includes('windowglass') || n.includes('glass')) return 'glass';
  if (n.includes('hazard_chevron') || n.includes('warningplate')) return 'hazard';
  if (n.includes('diamondfloor')) return 'tunnel_floor';
  if (n.includes('tunnel_innerwall') || n.includes('tunnel_structuralrib')) return 'tunnel_wall';
  if (n.includes('wheel_')) return 'wheel';
  if (n.includes('bogie') || n.includes('suspension') || n.includes('brake')) return 'bogie';
  if (n.includes('steel_hardware')) return 'steel';
  if (n.includes('navyhull') || n.includes('rustoxide') || n.includes('roof_weathered')) return 'hull';
  return 'other';
}

/**
 * Computes alignment so rail wheel bottoms rest cleanly on y = 0 (steel rail top)
 * and the pass-through tunnel remains centered at local x = 0, z = 0.
 */
export function resolveTrainCrossingAlignment(
  bounds: THREE.Box3,
  scale = TRAIN_CROSSING_TARGET_SCALE,
): TrainCrossingAlignment {
  const size = new THREE.Vector3();
  bounds.getSize(size);
  const minY = Number.isFinite(bounds.min.y) ? bounds.min.y : 0;
  return {
    scale,
    offsetY: -minY * scale,
    widthM: size.x * scale,
    heightM: size.y * scale,
    depthM: size.z * scale,
    tunnelFloorYM: (TRAIN_CROSSING_TUNNEL_FLOOR_Y_M - minY) * scale,
  };
}

function resolveClientUrl(relOrAbs: string): string {
  if (typeof window !== 'undefined' && window.location?.href) {
    try {
      return new URL(relOrAbs, window.location.href).toString();
    } catch {
      return relOrAbs;
    }
  }
  return relOrAbs;
}

function tuneTrainCrossingMaterial(mat: THREE.Material, maxAnisotropy: number): void {
  const std = mat as THREE.MeshStandardMaterial;
  const role = classifyTrainCrossingMaterialRole(mat.name || '');

  const texKeys: Array<'map' | 'normalMap' | 'roughnessMap' | 'metalnessMap' | 'emissiveMap'> = [
    'map',
    'normalMap',
    'roughnessMap',
    'metalnessMap',
    'emissiveMap',
  ];
  for (const key of texKeys) {
    const tex = std[key];
    if (tex) {
      tex.anisotropy = Math.min(maxAnisotropy, key === 'map' ? 6 : 3);
      if (key === 'map' || key === 'emissiveMap') {
        tex.colorSpace = THREE.SRGBColorSpace;
      }
      tex.needsUpdate = true;
    }
  }

  switch (role) {
    case 'amber_lamp':
      std.color.setHex(0xfde047);
      std.emissive?.setHex(0xf59e0b);
      std.emissiveIntensity = 2.8;
      std.roughness = 0.18;
      std.metalness = 0.0;
      break;
    case 'red_lamp':
      std.color.setHex(0xf87171);
      std.emissive?.setHex(0xef4444);
      std.emissiveIntensity = 2.8;
      std.roughness = 0.18;
      std.metalness = 0.0;
      break;
    case 'glass':
      std.color.setHex(0x0b1220);
      std.roughness = 0.08;
      std.metalness = 0.35;
      std.envMapIntensity = 0.9;
      break;
    case 'hazard':
      std.emissive?.setHex(0xd97706);
      std.emissiveIntensity = 0.38;
      std.roughness = 0.42;
      break;
    case 'tunnel_floor':
      std.emissive?.setHex(0x0ea5e9);
      std.emissiveIntensity = 0.14;
      std.roughness = 0.58;
      std.metalness = 0.55;
      break;
    case 'tunnel_wall':
      std.roughness = 0.62;
      std.metalness = 0.32;
      break;
    case 'steel':
    case 'wheel':
      std.roughness = Math.min(0.42, std.roughness ?? 0.34);
      std.metalness = Math.max(0.75, std.metalness ?? 0.8);
      break;
    case 'bogie':
      std.roughness = Math.max(0.65, std.roughness ?? 0.72);
      std.metalness = Math.max(0.45, std.metalness ?? 0.5);
      break;
    case 'hull':
      std.roughness = Math.max(0.48, std.roughness ?? 0.58);
      std.metalness = Math.min(0.55, std.metalness ?? 0.45);
      break;
    default:
      break;
  }
  std.needsUpdate = true;
}

/**
 * Loads the downloaded pass-through freight crossing train (`public/assets/train_crossing.glb`),
 * merges all 121 static meshes down to ~19 material-batched draw calls for locked 60 FPS,
 * and builds full crossing assemblies with steel rails, flanking car extensions (zero road-edge gap
 * when stopped on left/right lanes), glowing JUMP chevrons, flashing beacons, and automated boom gates.
 */
export async function loadTrainCrossingGlbRig(
  options: LoadTrainCrossingGlbOptions = {},
): Promise<TrainCrossingGlbRig> {
  const maxAnisotropy = Math.max(1, options.maxAnisotropy ?? 4);
  const buffer = await fetchGlbArrayBuffer(options.url ?? TRAIN_CROSSING_GLB_LOCAL_URL, {
    label: 'train_crossing.glb',
    priority: 2,
    attempts: 3,
    timeoutMs: 40_000,
  });
  const loader = new GLTFLoader();
  loader.setCrossOrigin('anonymous');
  const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
    loader.parse(buffer, '', (parsed) => resolve(parsed), reject);
  });

  const rawRoot = gltf.scene;
  rawRoot.updateMatrixWorld(true);

  const textures = new Set<THREE.Texture>();
  const materials = new Set<THREE.Material>();
  const sourceGeometries = new Set<THREE.BufferGeometry>();

  rawRoot.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.geometry) {
      sourceGeometries.add(obj.geometry);
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m) continue;
        if (!materials.has(m)) {
          materials.add(m);
          tuneTrainCrossingMaterial(m, maxAnisotropy);
        }
        const std = m as THREE.MeshStandardMaterial;
        if (std.map) textures.add(std.map);
        if (std.normalMap) textures.add(std.normalMap);
        if (std.roughnessMap) textures.add(std.roughnessMap);
        if (std.metalnessMap) textures.add(std.metalnessMap);
        if (std.emissiveMap) textures.add(std.emissiveMap);
      }
    }
  });

  const bounds = new THREE.Box3().setFromObject(rawRoot);
  const alignment = resolveTrainCrossingAlignment(bounds, TRAIN_CROSSING_TARGET_SCALE);

  // Merge all static meshes by material (121 meshes -> ~19 draw calls!)
  const batched = batchStaticMeshesByMaterial(rawRoot, {
    castShadow: false,
    receiveShadow: false,
  });

  // Dispose unbatched source geometries once merged into shared GPU buffers
  sourceGeometries.forEach((g) => g.dispose());

  // Shared lightweight track bed, flank boxcar extensions, beacons, chevrons & boom gates
  const sharedGeos: THREE.BufferGeometry[] = [...batched.mergedGeometries];
  const sharedMats: THREE.Material[] = [];
  const trackGeo = (g: THREE.BufferGeometry) => {
    sharedGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    sharedMats.push(m);
    return m;
  };

  const ballastGeo = trackGeo(new THREE.BoxGeometry(30, 0.04, 3.6));
  const ballastMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1b222e, roughness: 0.96, metalness: 0.04 }));
  const railGeo = trackGeo(new THREE.BoxGeometry(30, 0.09, 0.14));
  const railMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.22, metalness: 0.92 }));
  const sleeperGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.05, 3.05));
  const sleeperMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b4452, roughness: 0.92 }));

  // Coupled dark-navy side flank extensions keep left/right road edges fully sealed when tunnel stops on lane -1 or +1
  const flankHullGeo = trackGeo(new THREE.BoxGeometry(7.2, 3.7, 3.22));
  const flankHullMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1c2b43, roughness: 0.56, metalness: 0.42 }));
  const flankRoofGeo = trackGeo(new THREE.BoxGeometry(7.25, 0.42, 3.36));
  const flankRoofMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.68, metalness: 0.35 }));
  const flankStripeGeo = trackGeo(new THREE.BoxGeometry(7.22, 0.44, 3.26));
  const flankStripeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7f3f2c, roughness: 0.62, metalness: 0.28 }));
  const flankSillGeo = trackGeo(new THREE.BoxGeometry(7.2, 0.95, 2.75));
  const flankSillMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.78, metalness: 0.55 }));

  // Crossing poles & automated boom gates
  const poleGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.11, 3.4, 8));
  const poleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.48, metalness: 0.78 }));
  const lampGeo = trackGeo(new THREE.SphereGeometry(0.18, 10, 8));
  const gateArmGeo = trackGeo(new THREE.BoxGeometry(4.45, 0.12, 0.08));
  const gateArmMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.4, metalness: 0.1 }));
  const gateTipGeo = trackGeo(new THREE.BoxGeometry(1.15, 0.13, 0.09));
  const gateTipMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35, metalness: 0.1 }));

  // Glowing floor guide arrow / strip right at the tunnel threshold so players immediately see "JUMP THROUGH HERE!"
  const jumpStripGeo = trackGeo(new THREE.BoxGeometry(3.8, 0.06, 0.36));
  const jumpChevronGeo = trackGeo(new THREE.BoxGeometry(0.92, 0.10, 0.24));

  const createCrossingInstance = (): THREE.Group => {
    const group = new THREE.Group();
    group.name = 'GlbTrainCrossingAssembly';
    group.userData.isGlbTrainCrossing = true;

    // 1. Static rail bed (ballast + steel rails + concrete ties)
    const trackBed = new THREE.Group();
    const ballast = new THREE.Mesh(ballastGeo, ballastMat);
    ballast.position.set(0, 0.02, 0);
    trackBed.add(ballast);
    for (const rz of [-1.05, 1.05]) {
      const rail = new THREE.Mesh(railGeo, railMat);
      rail.position.set(0, 0.07, rz);
      trackBed.add(rail);
    }
    const sleeperInst = new THREE.InstancedMesh(sleeperGeo, sleeperMat, 30);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 30; i++) {
      dummy.position.set(-13.8 + i * 0.95, 0.03, 0);
      dummy.updateMatrix();
      sleeperInst.setMatrixAt(i, dummy.matrix);
    }
    sleeperInst.instanceMatrix.needsUpdate = true;
    trackBed.add(sleeperInst);
    group.add(trackBed);

    // 2. Real FreightCar_PassThrough GLB carriage (centered around tunnel x = 0)
    const carGroup = new THREE.Group();
    carGroup.name = 'PassThroughFreightCar';
    const clonedBody = batched.mergedGroup.clone(true);
    clonedBody.scale.setScalar(alignment.scale);
    clonedBody.position.set(0, alignment.offsetY, 0);
    carGroup.add(clonedBody);

    // Coupled flank boxcar extensions on far left (-10.8m) and right (+10.8m)
    const halfCarW = alignment.widthM * 0.5;
    for (const side of [-1, 1] as const) {
      const fx = side * (halfCarW + 3.55);
      const hull = new THREE.Mesh(flankHullGeo, flankHullMat);
      hull.position.set(fx, 2.75, 0);
      const roof = new THREE.Mesh(flankRoofGeo, flankRoofMat);
      roof.position.set(fx, 4.7, 0);
      const stripe = new THREE.Mesh(flankStripeGeo, flankStripeMat);
      stripe.position.set(fx, 1.95, 0);
      const sill = new THREE.Mesh(flankSillGeo, flankSillMat);
      sill.position.set(fx, 0.52, 0);
      carGroup.add(hull, roof, stripe, sill);
    }

    // Glowing cyan JUMP threshold strips + overhead clearance chevrons inside tunnel entrance (+Z side)
    const jumpStripMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.85,
    });
    for (const sz of [1.86, -1.86]) {
      const strip = new THREE.Mesh(jumpStripGeo, jumpStripMat);
      strip.position.set(0, 0.08, sz);
      carGroup.add(strip);
    }
    // Luminous jump guide chevron bar right above the diamond-plate tunnel sill
    const chevL = new THREE.Mesh(jumpChevronGeo, jumpStripMat);
    chevL.position.set(-0.4, alignment.tunnelFloorYM + 0.14, 1.62);
    chevL.rotation.z = 0.48;
    const chevR = new THREE.Mesh(jumpChevronGeo, jumpStripMat);
    chevR.position.set(0.4, alignment.tunnelFloorYM + 0.14, 1.62);
    chevR.rotation.z = -0.48;
    carGroup.add(chevL, chevR);

    group.add(carGroup);

    // 3. Automated boom gates + flashing red/amber warning beacons on both sides
    const beaconMatL = new THREE.MeshBasicMaterial({ color: 0xff2b45 });
    const beaconMatR = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    const gateLampMat = new THREE.MeshBasicMaterial({ color: 0xff2238 });
    const crossingGateArms: Array<{ pivot: THREE.Group; side: -1 | 1; zSide: -1 | 1 }> = [];

    for (const zSide of [-1, 1] as const) {
      for (const side of [-1, 1] as const) {
        const px = side * 5.25;
        const pz = zSide * 2.55;
        const pole = new THREE.Mesh(poleGeo, poleMat);
        pole.position.set(px, 1.7, pz);
        group.add(pole);

        const lamp = new THREE.Mesh(lampGeo, side < 0 ? beaconMatL : beaconMatR);
        lamp.position.set(px, 3.2, pz + zSide * 0.12);
        group.add(lamp);

        const pivot = new THREE.Group();
        pivot.position.set(px, 1.25, pz);
        const arm = new THREE.Mesh(gateArmGeo, gateArmMat);
        arm.position.set(-side * 2.2, 0, 0);
        const tip = new THREE.Mesh(gateTipGeo, gateTipMat);
        tip.position.set(-side * 3.85, 0, 0);
        const tipLamp = new THREE.Mesh(lampGeo, gateLampMat);
        tipLamp.scale.setScalar(0.55);
        tipLamp.position.set(-side * 2.15, 0.12, 0);
        pivot.add(arm, tip, tipLamp);
        group.add(pivot);
        crossingGateArms.push({ pivot, side, zSide });
      }
    }

    group.userData.carGroup = carGroup;
    group.userData.jumpStripMat = jumpStripMat;
    group.userData.beaconMatL = beaconMatL;
    group.userData.beaconMatR = beaconMatR;
    group.userData.gateLampMat = gateLampMat;
    group.userData.crossingGateArms = crossingGateArms;
    group.userData.gateOpenProgress = 0;

    return group;
  };

  return {
    alignment,
    sourceMeshCount: batched.sourceMeshCount,
    drawCallCount: batched.mergedMeshCount,
    textureCount: textures.size,
    textures: Array.from(textures),
    materials: Array.from(materials),
    geometries: sharedGeos,
    createCrossingInstance,
    dispose: () => {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
      sharedMats.forEach((m) => m.dispose());
      sharedGeos.forEach((g) => g.dispose());
    },
  };
}
