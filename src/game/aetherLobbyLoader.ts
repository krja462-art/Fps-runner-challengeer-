import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';

export const AETHER_LOBBY_GLB_REMOTE_URL =
  'https://raw.githubusercontent.com/krja462-art/Fps-runner-challengeer-/main/aether-arena-lobby.glb';
export const AETHER_LOBBY_GLB_LOCAL_URL = './aether-arena-lobby.glb';

export interface AetherLobbyCameraPose {
  position: { x: number; y: number; z: number };
  target: { x: number; y: number; z: number };
  fov: number;
}

export interface AetherLobbyBounds {
  minY: number;
  maxY: number;
  spanX: number;
  spanZ: number;
}

export interface AetherLobbyRig {
  root: THREE.Group;
  arenaGroup: THREE.Object3D | null;
  skylineGroup: THREE.Object3D | null;
  deckTopY: number;
  embeddedLightCount: number;
  dispose: () => void;
}

export function resolveAetherLobbyCandidateUrls(customUrl?: string): string[] {
  const urls: string[] = [];
  const trimmed = customUrl?.trim();
  if (trimmed) urls.push(trimmed);
  if (!urls.includes(AETHER_LOBBY_GLB_REMOTE_URL)) {
    urls.push(AETHER_LOBBY_GLB_REMOTE_URL);
  }
  if (!urls.includes(AETHER_LOBBY_GLB_LOCAL_URL)) {
    urls.push(AETHER_LOBBY_GLB_LOCAL_URL);
  }
  return urls;
}

export function computeAetherLobbyDeckTopY(bounds?: Partial<AetherLobbyBounds> | null): number {
  if (!bounds || typeof bounds.maxY !== 'number' || !Number.isFinite(bounds.maxY)) {
    return 0.1;
  }
  // floating-wooden-lobby spans from -6.2 (underside pedestal) to +5.14 (canopy/arches),
  // with the main wooden deck resting at y ~ 0.09..0.10.
  return 0.1;
}

/**
 * Computes a warm, unobstructed golden-hour hero framing overlooking the floating wooden
 * arena deck and surrounding skyline. Gently breathes on idle and orbits cleanly with drag.
 */
export function computeAetherLobbyCameraPose(
  elapsedSec: number,
  manualYawRad: number,
  aspect: number,
): AetherLobbyCameraPose {
  const safeAspect = Number.isFinite(aspect) && aspect > 0.2 ? aspect : 16 / 9;
  const isPortrait = safeAspect < 1.05;
  const isNarrow = safeAspect < 1.35;

  const baseRadius = isPortrait ? 27.5 : isNarrow ? 24.5 : 21.8;
  const baseHeight = isPortrait ? 7.4 : isNarrow ? 6.8 : 6.2;
  const idleYaw = Math.sin(elapsedSec * 0.16) * 0.2;
  const yaw = manualYawRad + idleYaw;
  const breathY = Math.sin(elapsedSec * 0.42) * 0.18;
  const radiusBreath = Math.cos(elapsedSec * 0.24) * 0.32;
  const radius = baseRadius + radiusBreath;

  return {
    position: {
      x: Math.sin(yaw) * radius,
      y: baseHeight + breathY,
      z: Math.cos(yaw) * radius,
    },
    target: {
      x: 0,
      y: isPortrait ? 1.55 : 1.45,
      z: -0.5,
    },
    fov: isPortrait ? 52 : isNarrow ? 48 : 46,
  };
}

/**
 * Builds a crisp golden-hour sunset sky dome tuned to the purple-indigo skyline
 * and warm amber-orange arena lighting inside aether-arena-lobby.glb.
 */
export function buildAetherSunsetSkyDome(): {
  mesh: THREE.Mesh;
  dispose: () => void;
} {
  const geometry = new THREE.SphereGeometry(900, 32, 20);
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uSunDir: { value: new THREE.Vector3(0.45, 0.22, -0.86).normalize() },
      uZenithColor: { value: new THREE.Color('#191738') },
      uMidSkyColor: { value: new THREE.Color('#4a2d5c') },
      uHorizonColor: { value: new THREE.Color('#e06e44') },
      uLowerColor: { value: new THREE.Color('#221734') },
      uSunColor: { value: new THREE.Color('#ffd38a') },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(worldPos.xyz);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir;
      uniform vec3 uZenithColor;
      uniform vec3 uMidSkyColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uLowerColor;
      uniform vec3 uSunColor;
      varying vec3 vWorldDir;

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = dir.y;

        vec3 sky;
        if (h >= 0.0) {
          float horizonToMid = smoothstep(0.0, 0.28, h);
          float midToZenith = smoothstep(0.18, 0.85, h);
          sky = mix(uHorizonColor, uMidSkyColor, horizonToMid);
          sky = mix(sky, uZenithColor, midToZenith);
        } else {
          float belowMix = smoothstep(0.0, -0.35, h);
          sky = mix(uHorizonColor, uLowerColor, belowMix);
        }

        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        float sunGlow = pow(sunDot, 10.0) * 0.42;
        float sunCore = pow(sunDot, 180.0) * 1.15;
        sky += uSunColor * (sunGlow + sunCore);

        // Soft warm atmospheric band right along the skyline horizon
        float band = exp(-abs(h - 0.02) * 14.0) * 0.26;
        sky += vec3(1.0, 0.56, 0.28) * band;

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'aether-sunset-sky-dome';
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;

  return {
    mesh,
    dispose: () => {
      geometry.dispose();
      material.dispose();
    },
  };
}

/**
 * Builds subtle rising golden embers drifting gently around the floating arena deck.
 */
export function buildAetherEmberParticles(count = 72): {
  points: THREE.Points;
  update: (deltaSec: number) => void;
  dispose: () => void;
} {
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  const phases = new Float32Array(count);
  const baseRadii = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (i % 7) * 0.37;
    const radius = 5.2 + ((i * 13) % 100) * 0.09;
    const y = -2.2 + ((i * 29) % 100) * 0.095;
    baseRadii[i] = radius;
    phases[i] = angle;
    speeds[i] = 0.28 + ((i * 17) % 10) * 0.04;
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = Math.sin(angle) * radius;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  let glowTexture: THREE.CanvasTexture | null = null;
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
      grad.addColorStop(0, 'rgba(255, 240, 200, 1)');
      grad.addColorStop(0.35, 'rgba(255, 178, 92, 0.85)');
      grad.addColorStop(0.75, 'rgba(255, 118, 42, 0.25)');
      grad.addColorStop(1, 'rgba(255, 90, 20, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 64);
      glowTexture = new THREE.CanvasTexture(canvas);
      glowTexture.colorSpace = THREE.SRGBColorSpace;
    }
  }

  const material = new THREE.PointsMaterial({
    color: 0xffb96a,
    size: 0.34,
    map: glowTexture,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });

  const points = new THREE.Points(geometry, material);
  points.name = 'aether-arena-embers';
  points.frustumCulled = false;

  const update = (deltaSec: number): void => {
    const posAttr = geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    for (let i = 0; i < count; i++) {
      phases[i] += deltaSec * 0.12;
      const idx = i * 3;
      const r = baseRadii[i] + Math.sin(phases[i] * 2.1 + i) * 0.25;
      arr[idx] = Math.cos(phases[i]) * r;
      arr[idx + 1] += deltaSec * speeds[i];
      arr[idx + 2] = Math.sin(phases[i]) * r;
      if (arr[idx + 1] > 7.4) {
        arr[idx + 1] = -2.4;
      }
    }
    posAttr.needsUpdate = true;
  };

  return {
    points,
    update,
    dispose: () => {
      geometry.dispose();
      glowTexture?.dispose();
      material.dispose();
    },
  };
}

function loadGltfOnce(
  loader: GLTFLoader,
  url: string,
  onProgress?: (ratio: number) => void,
): Promise<GLTF> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (gltf) => resolve(gltf),
      (evt) => {
        if (onProgress && evt.lengthComputable && evt.total > 0) {
          onProgress(Math.min(1, evt.loaded / evt.total));
        }
      },
      (err) => reject(err),
    );
  });
}

function enhanceLobbyMaterial(
  mat: THREE.Material,
  maxAnisotropy: number,
  isSkyline: boolean,
): void {
  const std = mat as THREE.MeshStandardMaterial;
  const applyTex = (tex: THREE.Texture | null | undefined, isColor: boolean): void => {
    if (!tex) return;
    tex.anisotropy = Math.min(maxAnisotropy, 16);
    if (isColor) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    tex.needsUpdate = true;
  };

  applyTex(std.map, true);
  applyTex(std.emissiveMap, true);
  applyTex(std.normalMap, false);
  applyTex(std.roughnessMap, false);
  applyTex(std.metalnessMap, false);

  if (std.isMeshStandardMaterial || (std as THREE.MeshPhysicalMaterial).isMeshPhysicalMaterial) {
    if (isSkyline) {
      std.envMapIntensity = 0.25;
      std.fog = true;
    } else {
      std.envMapIntensity = std.metalness > 0.4 ? 1.25 : 0.72;
      if (std.emissiveIntensity > 0) {
        std.emissiveIntensity = Math.min(Math.max(std.emissiveIntensity, 0.85), 2.1);
      }
    }
  }
}

export async function loadAetherLobbyGlb(options: {
  customUrl?: string;
  maxAnisotropy?: number;
  enableShadows?: boolean;
  onProgress?: (ratio: number) => void;
} = {}): Promise<AetherLobbyRig> {
  const {
    customUrl,
    maxAnisotropy = 8,
    enableShadows = false,
    onProgress,
  } = options;

  const loader = new GLTFLoader();
  loader.setCrossOrigin('anonymous');

  const urls = resolveAetherLobbyCandidateUrls(customUrl);
  let loadedGltf: GLTF | null = null;
  let lastError: unknown = null;

  for (const url of urls) {
    try {
      loadedGltf = await loadGltfOnce(loader, url, onProgress);
      break;
    } catch (err) {
      lastError = err;
      // Only fall back quietly if a second candidate URL remains.
    }
  }

  if (!loadedGltf) {
    throw lastError instanceof Error
      ? lastError
      : new Error('Unable to load aether-arena-lobby.glb');
  }

  const root = loadedGltf.scene;
  const arenaGroup = root.getObjectByName('floating-wooden-lobby') ?? null;
  const skylineGroup = root.getObjectByName('golden-hour-skyline') ?? null;

  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  let embeddedLightCount = 0;

  root.traverse((obj) => {
    if ((obj as THREE.Light).isLight) {
      embeddedLightCount += 1;
      // Keep embedded punctual lights softly tuned without blowing out ACES exposure.
      const light = obj as THREE.Light;
      if ((light as THREE.DirectionalLight).isDirectionalLight) {
        light.intensity = Math.min(light.intensity, 2.2);
      } else if ((light as THREE.PointLight).isPointLight) {
        light.intensity = Math.min(light.intensity, 10.5);
      }
      return;
    }

    if (!(obj instanceof THREE.Mesh)) return;
    const isSkyline = Boolean(
      skylineGroup && (obj === skylineGroup || obj.parent === skylineGroup),
    );
    obj.castShadow = enableShadows && !isSkyline;
    obj.receiveShadow = enableShadows && !isSkyline;

    if (obj.geometry) geometries.add(obj.geometry);
    const matList = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of matList) {
      if (!mat) continue;
      if (!materials.has(mat)) {
        materials.add(mat);
        enhanceLobbyMaterial(mat, maxAnisotropy, isSkyline);
      }
    }
  });

  const deckTopY = computeAetherLobbyDeckTopY();

  const dispose = (): void => {
    for (const g of geometries) g.dispose();
    for (const m of materials) {
      const std = m as THREE.MeshStandardMaterial;
      std.map?.dispose();
      std.emissiveMap?.dispose();
      std.normalMap?.dispose();
      std.roughnessMap?.dispose();
      std.metalnessMap?.dispose();
      std.aoMap?.dispose();
      m.dispose();
    }
    geometries.clear();
    materials.clear();
  };

  return {
    root,
    arenaGroup,
    skylineGroup,
    deckTopY,
    embeddedLightCount,
    dispose,
  };
}
