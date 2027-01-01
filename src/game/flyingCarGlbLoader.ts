import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { fetchGlbArrayBuffer } from './glbFetch';
import { batchStaticMeshesByMaterial } from './meshBatcher';

export const FLYING_CAR_GLB_DRIVE_FILE_ID = '14xMZ7AkD-77av4mX1jCN3j87RgiMaW0z';
export const FLYING_CAR_GLB_LOCAL_URL = './assets/flying_car.glb';

/** Sized crisply so the eVTOL flying car reads clearly overhead in the city sky canyon. */
export const FLYING_CAR_GLB_TARGET_SCALE = 1.15;

export interface FlyingCarPaintSwatch {
  name: string;
  bodyHex: number;
  accentHex: number;
  thrusterHex: number;
  metalness: number;
  roughness: number;
  clearcoat: number;
  clearcoatRoughness: number;
}

export const FLYING_CAR_PAINT_PALETTE: readonly FlyingCarPaintSwatch[] = [
  { name: 'Pearl White & Cobalt', bodyHex: 0xeaf0f6, accentHex: 0x1d4ed8, thrusterHex: 0x38bdf8, metalness: 0.45, roughness: 0.21, clearcoat: 1.0, clearcoatRoughness: 0.045 },
  { name: 'Rosso Corsa & Obsidian', bodyHex: 0xb91c1c, accentHex: 0x181c24, thrusterHex: 0x60a5fa, metalness: 0.72, roughness: 0.22, clearcoat: 1.0, clearcoatRoughness: 0.05 },
  { name: 'Solar Gold & Graphite', bodyHex: 0xd99b26, accentHex: 0x202732, thrusterHex: 0x7dd3fc, metalness: 0.78, roughness: 0.20, clearcoat: 1.0, clearcoatRoughness: 0.05 },
  { name: 'Emerald & Titanium', bodyHex: 0x115e45, accentHex: 0x9aa4b2, thrusterHex: 0x34d399, metalness: 0.74, roughness: 0.22, clearcoat: 1.0, clearcoatRoughness: 0.05 },
  { name: 'Tanzanite Blue & Silver', bodyHex: 0x1e3a8a, accentHex: 0xcbd5e1, thrusterHex: 0x38bdf8, metalness: 0.78, roughness: 0.21, clearcoat: 1.0, clearcoatRoughness: 0.045 },
  { name: 'Burnt Copper & Carbon', bodyHex: 0xb45328, accentHex: 0x1a1d24, thrusterHex: 0xfbbf24, metalness: 0.74, roughness: 0.23, clearcoat: 0.98, clearcoatRoughness: 0.055 },
  { name: 'Stealth Obsidian & Cyan', bodyHex: 0x161b24, accentHex: 0x06b6d4, thrusterHex: 0x22d3ee, metalness: 0.84, roughness: 0.19, clearcoat: 1.0, clearcoatRoughness: 0.045 },
  { name: 'Iridium Silver & Red', bodyHex: 0xb8c0cc, accentHex: 0xdc2626, thrusterHex: 0x60a5fa, metalness: 0.88, roughness: 0.19, clearcoat: 1.0, clearcoatRoughness: 0.045 },
  { name: 'Royal Violet & Chrome', bodyHex: 0x5b21b6, accentHex: 0xc4ccd8, thrusterHex: 0xa78bfa, metalness: 0.76, roughness: 0.22, clearcoat: 1.0, clearcoatRoughness: 0.05 },
  { name: 'Nardo Slate & Amber', bodyHex: 0x475569, accentHex: 0xf59e0b, thrusterHex: 0x38bdf8, metalness: 0.68, roughness: 0.23, clearcoat: 1.0, clearcoatRoughness: 0.055 },
] as const;

export interface FlyingCarPaintVariant {
  name: string;
  bodyHex: number;
  accentHex: number;
  thrusterMat: THREE.MeshBasicMaterial;
  bodyMaterials: THREE.Material[];
  accentMaterials: THREE.Material[];
}

export interface FlyingCarAlignment {
  scale: number;
  offsetX: number;
  offsetY: number;
  offsetZ: number;
}

export interface AerialTrafficSlot {
  laneX: number;
  altitudeY: number;
  /** +1 flies oncoming toward the player (+Z), -1 flies forward away from player (-Z). */
  direction: 1 | -1;
  speed: number;
  variantIndex: number;
  zOffset: number;
  bobPhase: number;
  bankAmp: number;
}

export interface FlyingCarInstanceState {
  group: THREE.Group;
  slot: AerialTrafficSlot;
  rotorGroups: THREE.Object3D[];
  baseZ: number;
}

export interface FlyingCarGlbRig {
  template: THREE.Group;
  alignment: FlyingCarAlignment;
  meshCount: number;
  textureCount: number;
  paintVariants: FlyingCarPaintVariant[];
  textures: THREE.Texture[];
  materials: THREE.Material[];
  geometries: THREE.BufferGeometry[];
  createFlyingCarClone: (variant: number) => { group: THREE.Group; rotorGroups: THREE.Object3D[] };
  applyPaintVariant: (group: THREE.Group, variant: number) => void;
  dispose: () => void;
}

export interface LoadFlyingCarGlbOptions {
  url?: string;
  maxAnisotropy?: number;
}

/** Deterministic positive palette index for any signed or unsigned variant seed. */
export function resolveFlyingCarVariantIndex(
  variant: number,
  paletteLength = FLYING_CAR_PAINT_PALETTE.length,
): number {
  const safeLen = Math.max(1, paletteLength);
  const n = Math.trunc(Number.isFinite(variant) ? variant : 0);
  return ((n % safeLen) + safeLen) % safeLen;
}

/** Centers the downloaded eVTOL flying car model cleanly on its local origin `(0, 0, 0)`. */
export function resolveFlyingCarAlignment(
  bounds: THREE.Box3,
  targetScale = FLYING_CAR_GLB_TARGET_SCALE,
): FlyingCarAlignment {
  const center = new THREE.Vector3();
  bounds.getCenter(center);
  return {
    scale: targetScale,
    offsetX: center.x === 0 ? 0 : -center.x,
    offsetY: center.y === 0 ? 0 : -center.y,
    offsetZ: center.z === 0 ? 0 : -center.z,
  };
}

/** Upper elevated train bridge rail top is 12.76m; train roof & parapet reach ~17.5m. Keep all flying cars well above. */
export const FLYING_CAR_MIN_BRIDGE_CLEARANCE_Y = 19.2;

/**
 * Generates staggered sky-corridor traffic slots safely ABOVE the double-deck
 * elevated commuter train bridge (lower rail 8.16m, upper rail 12.76m, train roof ~16.2m,
 * upper parapet/catenary ~17.5m) while staying cleanly INSIDE the brick/limestone
 * canyon walls (±10m) so every clone glides visibly overhead above the bridge.
 */
export function buildAerialTrafficSlots(count: number): AerialTrafficSlot[] {
  const safeCount = Math.max(2, Math.min(16, Math.trunc(count)));
  const lanes: Array<{ x: number; y: number; dir: 1 | -1; speed: number; bank: number }> = [
    { x: -5.2, y: 19.4, dir: 1, speed: 24, bank: 0.045 },
    { x: 5.3, y: 20.8, dir: -1, speed: 22, bank: 0.042 },
    { x: -2.6, y: 22.6, dir: -1, speed: 28, bank: 0.05 },
    { x: 3.1, y: 24.1, dir: 1, speed: 31, bank: 0.046 },
    { x: -4.8, y: 25.8, dir: 1, speed: 33, bank: 0.052 },
    { x: 5.0, y: 27.2, dir: -1, speed: 29, bank: 0.044 },
  ];

  const slots: AerialTrafficSlot[] = [];
  const spanZ = 260;
  for (let i = 0; i < safeCount; i++) {
    const lane = lanes[i % lanes.length];
    // Stagger initial Z positions across the canyon so colors breathe naturally above the bridge
    const t = i / safeCount;
    const zOffset = -44 - t * spanZ;
    slots.push({
      laneX: lane.x + ((i % 3) - 1) * 0.25,
      altitudeY: lane.y + (i % 2) * 0.55,
      direction: lane.dir,
      speed: lane.speed + (i % 4) * 2.5,
      variantIndex: i % FLYING_CAR_PAINT_PALETTE.length,
      zOffset,
      bobPhase: i * 1.37,
      bankAmp: lane.bank,
    });
  }
  return slots;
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

function createThrusterGlowTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.95)');
    grad.addColorStop(0.35, 'rgba(220, 244, 255, 0.65)');
    grad.addColorStop(0.72, 'rgba(120, 205, 255, 0.18)');
    grad.addColorStop(1.0, 'rgba(80, 175, 255, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function isPrimaryBodyShellMesh(obj: THREE.Object3D, matNameLower: string): boolean {
  if (!matNameLower.includes('gunmetal_metallic')) return false;
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    const n = (cur.name || '').toLowerCase();
    if (
      n.includes('chassis_gunmetal_hull') ||
      n.includes('wingmirror') ||
      n.includes('rotorpod_') && (n.includes('shroud') || n.includes('lowernacelle'))
    ) {
      return true;
    }
    cur = cur.parent;
  }
  return false;
}

/**
 * Loads `/public/assets/flying_car.glb` (`AeroCar_eVTOL_Asset`) and prepares
 * 10 clearcoat two-tone metallic color clones with spinning ducted fans and thruster glows.
 */
export async function loadFlyingCarGlbRig(
  options: LoadFlyingCarGlbOptions = {},
): Promise<FlyingCarGlbRig> {
  const maxAniso = Math.min(8, Math.max(1, options.maxAnisotropy ?? 4));

  const buffer = await fetchGlbArrayBuffer(options.url ?? FLYING_CAR_GLB_LOCAL_URL, {
    label: 'flying_car.glb',
    priority: 2,
    attempts: 3,
    timeoutMs: 35_000,
  });

  const loader = new GLTFLoader();
  loader.setCrossOrigin('anonymous');
  const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
    loader.parse(buffer, '', (parsed) => resolve(parsed), reject);
  });

  const root = gltf.scene;
  root.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(root);
  const alignment = resolveFlyingCarAlignment(bounds, FLYING_CAR_GLB_TARGET_SCALE);

  const wrapper = new THREE.Group();
  wrapper.name = 'flyingCarGlbTemplate';
  root.position.set(alignment.offsetX, alignment.offsetY, alignment.offsetZ);
  wrapper.add(root);
  wrapper.scale.setScalar(alignment.scale);
  wrapper.updateMatrixWorld(true);

  const uniqueMaterials = new Set<THREE.Material>();
  const uniqueTextures = new Set<THREE.Texture>();
  const uniqueGeometries = new Set<THREE.BufferGeometry>();
  const bodySourceMats: THREE.Material[] = [];
  const accentSourceMats: THREE.Material[] = [];
  const bodySlotMap = new Map<THREE.Material, number>();
  const accentSlotMap = new Map<THREE.Material, number>();
  let meshCount = 0;

  wrapper.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh) || !obj.geometry) return;
    meshCount += 1;
    uniqueGeometries.add(obj.geometry);
    obj.castShadow = false;
    obj.receiveShadow = false;

    if (!Array.isArray(obj.material) && obj.material) {
      const mat = obj.material;
      const matLower = (mat.name || '').toLowerCase();

      if (matLower.includes('cobalt_blue_metallic')) {
        let slot = accentSlotMap.get(mat);
        if (slot === undefined) {
          slot = accentSourceMats.length;
          accentSourceMats.push(mat);
          accentSlotMap.set(mat, slot);
        }
        obj.userData.fcAccentSlot = slot;
      } else if (isPrimaryBodyShellMesh(obj, matLower)) {
        let slot = bodySlotMap.get(mat);
        if (slot === undefined) {
          slot = bodySourceMats.length;
          bodySourceMats.push(mat);
          bodySlotMap.set(mat, slot);
        }
        obj.userData.fcBodySlot = slot;
      }
    }

    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      if (!mat || uniqueMaterials.has(mat)) continue;
      uniqueMaterials.add(mat);

      if (mat instanceof THREE.MeshStandardMaterial) {
        const texKeys: Array<'map' | 'emissiveMap' | 'roughnessMap' | 'normalMap' | 'bumpMap' | 'metalnessMap'> = [
          'map',
          'emissiveMap',
          'roughnessMap',
          'normalMap',
          'bumpMap',
          'metalnessMap',
        ];
        for (const k of texKeys) {
          const tex = mat[k];
          if (tex) {
            uniqueTextures.add(tex);
            tex.anisotropy = Math.max(tex.anisotropy || 1, maxAniso);
            tex.minFilter = THREE.LinearMipmapLinearFilter;
            tex.magFilter = THREE.LinearFilter;
            tex.needsUpdate = true;
          }
        }
        if (mat.normalMap) {
          mat.normalScale.set(
            Math.max(Math.abs(mat.normalScale.x), 1.24),
            Math.max(Math.abs(mat.normalScale.y), 1.24),
          );
        }
        if (mat.map) mat.map.colorSpace = THREE.SRGBColorSpace;
        if (mat.emissiveMap) mat.emissiveMap.colorSpace = THREE.SRGBColorSpace;

        const mName = (mat.name || '').toLowerCase();
        if (mName.includes('canopy') || mName.includes('glass')) {
          mat.roughness = Math.min(mat.roughness, 0.08);
          mat.envMapIntensity = 1.18;
        } else if (mName.includes('led_headlight') || mName.includes('led_taillight') || mName.includes('nav_light')) {
          mat.emissiveIntensity = Math.min(mat.emissiveIntensity || 1.25, 1.32);
          mat.toneMapped = true;
        } else if (mName.includes('chrome') || mName.includes('alloy') || mName.includes('brake')) {
          mat.envMapIntensity = 1.15;
        } else {
          mat.envMapIntensity = Math.min(mat.envMapIntensity ?? 1, 0.96);
        }
        mat.userData.baseEnvMapIntensity = mat.envMapIntensity;
        mat.needsUpdate = true;
      }
    }
  });

  const thrusterGlowTex = createThrusterGlowTexture();
  uniqueTextures.add(thrusterGlowTex);

  const sharedThrusterGeo = new THREE.PlaneGeometry(0.95, 0.95);
  sharedThrusterGeo.rotateX(Math.PI / 2);
  uniqueGeometries.add(sharedThrusterGeo);

  const sharedHeadFlareGeo = new THREE.PlaneGeometry(0.75, 0.42);
  uniqueGeometries.add(sharedHeadFlareGeo);

  const sharedHeadFlareMat = new THREE.MeshBasicMaterial({
    map: thrusterGlowTex,
    color: 0xe6f4ff,
    transparent: true,
    opacity: 0.58,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  uniqueMaterials.add(sharedHeadFlareMat);

  const sharedTailFlareMat = new THREE.MeshBasicMaterial({
    map: thrusterGlowTex,
    color: 0xff2b38,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  uniqueMaterials.add(sharedTailFlareMat);

  const makePaintMat = (
    baseMat: THREE.Material,
    hex: number,
    swatch: FlyingCarPaintSwatch,
    suffix: string,
  ): THREE.Material => {
    if (baseMat instanceof THREE.MeshStandardMaterial) {
      const m = new THREE.MeshPhysicalMaterial({
        name: `${baseMat.name}_${suffix}`,
        color: hex,
        roughnessMap: baseMat.roughnessMap,
        metalnessMap: baseMat.metalnessMap,
        normalMap: baseMat.normalMap,
        bumpMap: baseMat.bumpMap,
        metalness: swatch.metalness,
        roughness: swatch.roughness,
        clearcoat: swatch.clearcoat,
        clearcoatRoughness: swatch.clearcoatRoughness,
        reflectivity: 0.78,
        envMapIntensity: 1.22,
        side: baseMat.side,
      });
      m.userData.baseEnvMapIntensity = 1.22;
      m.needsUpdate = true;
      return m;
    }
    return baseMat.clone();
  };

  const paintVariants: FlyingCarPaintVariant[] = FLYING_CAR_PAINT_PALETTE.map((swatch) => {
    const thrusterMat = new THREE.MeshBasicMaterial({
      map: thrusterGlowTex,
      color: swatch.thrusterHex,
      transparent: true,
      opacity: 0.66,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    return {
      name: swatch.name,
      bodyHex: swatch.bodyHex,
      accentHex: swatch.accentHex,
      thrusterMat,
      bodyMaterials: bodySourceMats.map((bm) => makePaintMat(bm, swatch.bodyHex, swatch, swatch.name)),
      accentMaterials: accentSourceMats.map((am) => makePaintMat(am, swatch.accentHex, swatch, swatch.name)),
    };
  });

  const materials = Array.from(uniqueMaterials);
  const textures = Array.from(uniqueTextures);
  const geometries = Array.from(uniqueGeometries);

  const applyPaintVariant = (group: THREE.Group, variant: number): void => {
    if (paintVariants.length === 0) return;
    const idx = resolveFlyingCarVariantIndex(variant, paintVariants.length);
    const chosen = paintVariants[idx];

    const bodyTargets = group.userData.fcBodyTargets as Array<{ mesh: THREE.Mesh; slot: number }> | undefined;
    if (bodyTargets) {
      for (let i = 0; i < bodyTargets.length; i++) {
        const m = chosen.bodyMaterials[bodyTargets[i].slot];
        if (m) bodyTargets[i].mesh.material = m;
      }
    }
    const accentTargets = group.userData.fcAccentTargets as Array<{ mesh: THREE.Mesh; slot: number }> | undefined;
    if (accentTargets) {
      for (let i = 0; i < accentTargets.length; i++) {
        const m = chosen.accentMaterials[accentTargets[i].slot];
        if (m) accentTargets[i].mesh.material = m;
      }
    }
    const thrusterMeshes = group.userData.fcThrusters as THREE.Mesh[] | undefined;
    if (thrusterMeshes) {
      for (let i = 0; i < thrusterMeshes.length; i++) {
        thrusterMeshes[i].material = chosen.thrusterMat;
      }
    }
    group.userData.paintVariantIndex = idx;
    group.userData.paintVariantName = chosen.name;
  };

  // Extract spinning fan-blade assemblies into wrapper-relative space
  const fanRotorsRoot = new THREE.Group();
  fanRotorsRoot.name = 'BatchedFlyingCarRotors';
  wrapper.updateMatrixWorld(true);
  const wrapperInv = new THREE.Matrix4().copy(wrapper.matrixWorld).invert();
  const isFanBladeNode = (obj: THREE.Object3D): boolean =>
    Boolean(obj.name && obj.name.endsWith('_FanBlades'));
  wrapper.traverse((child) => {
    if (!isFanBladeNode(child)) return;
    const fanClone = child.clone(true);
    const localMat = new THREE.Matrix4().multiplyMatrices(wrapperInv, child.matrixWorld);
    localMat.decompose(fanClone.position, fanClone.quaternion, fanClone.scale);
    fanClone.name = child.name;
    fanRotorsRoot.add(fanClone);
  });

  // Batch all static non-rotor meshes by material + paint slot tag (~331 meshes -> ~20 draw calls!)
  const batchedChassis = batchStaticMeshesByMaterial(wrapper, {
    shouldSkipSubtree: isFanBladeNode,
    getBucketTag: (mesh) => {
      if (typeof mesh.userData.fcBodySlot === 'number') return `body_${mesh.userData.fcBodySlot}`;
      if (typeof mesh.userData.fcAccentSlot === 'number') return `accent_${mesh.userData.fcAccentSlot}`;
      return undefined;
    },
    onMergedMesh: (mesh, sampleData) => {
      if (typeof sampleData.fcBodySlot === 'number') mesh.userData.fcBodySlot = sampleData.fcBodySlot;
      if (typeof sampleData.fcAccentSlot === 'number') mesh.userData.fcAccentSlot = sampleData.fcAccentSlot;
    },
    castShadow: false,
    receiveShadow: false,
  });
  batchedChassis.mergedGeometries.forEach((g) => geometries.push(g));

  const optimizedWrapper = new THREE.Group();
  optimizedWrapper.name = 'flyingCarGlbBatchedTemplate';
  optimizedWrapper.scale.setScalar(alignment.scale);
  optimizedWrapper.add(batchedChassis.mergedGroup, fanRotorsRoot);

  return {
    template: optimizedWrapper,
    alignment,
    meshCount: batchedChassis.mergedMeshCount,
    textureCount: textures.length,
    paintVariants,
    textures,
    materials,
    geometries,
    applyPaintVariant,
    createFlyingCarClone: (variant: number) => {
      const group = new THREE.Group();
      group.name = `flyingCarClone_${variant}`;
      const chassis = optimizedWrapper.clone(true);
      group.add(chassis);

      const fcBodyTargets: Array<{ mesh: THREE.Mesh; slot: number }> = [];
      const fcAccentTargets: Array<{ mesh: THREE.Mesh; slot: number }> = [];
      const rotorGroups: THREE.Object3D[] = [];
      const fcThrusters: THREE.Mesh[] = [];

      chassis.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          if (typeof child.userData.fcBodySlot === 'number') {
            fcBodyTargets.push({ mesh: child, slot: child.userData.fcBodySlot });
          }
          if (typeof child.userData.fcAccentSlot === 'number') {
            fcAccentTargets.push({ mesh: child, slot: child.userData.fcAccentSlot });
          }
        }
        if (child.name && child.name.endsWith('_FanBlades')) {
          rotorGroups.push(child);
        }
      });

      // Subtle glowing downwash thruster halos beneath each of the 4 rotor pods
      const thrusterCoords: Array<[number, number, number]> = [
        [-1.38, -0.35, 1.38],
        [1.38, -0.35, 1.38],
        [-1.38, -0.35, -1.35],
        [1.38, -0.35, -1.35],
      ];
      for (const [tx, ty, tz] of thrusterCoords) {
        const halo = new THREE.Mesh(sharedThrusterGeo, paintVariants[0].thrusterMat);
        halo.position.set(tx, ty, tz);
        group.add(halo);
        fcThrusters.push(halo);
      }

      // Crisp headlight flares (+Z nose) & taillight glow (-Z tail)
      for (const side of [-1, 1] as const) {
        const hf = new THREE.Mesh(sharedHeadFlareGeo, sharedHeadFlareMat);
        hf.position.set(side * 0.78, 0.02, 2.75);
        group.add(hf);
        const tf = new THREE.Mesh(sharedHeadFlareGeo, sharedTailFlareMat);
        tf.position.set(side * 0.74, 0.16, -2.76);
        group.add(tf);
      }

      group.userData.fcBodyTargets = fcBodyTargets;
      group.userData.fcAccentTargets = fcAccentTargets;
      group.userData.fcThrusters = fcThrusters;

      applyPaintVariant(group, variant);
      return { group, rotorGroups };
    },
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const t of textures) t.dispose();
      for (const m of materials) m.dispose();
      for (const v of paintVariants) {
        v.thrusterMat.dispose();
        for (const bm of v.bodyMaterials) bm.dispose();
        for (const am of v.accentMaterials) am.dispose();
      }
    },
  };
}
