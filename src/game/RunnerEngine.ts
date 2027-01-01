import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { computeTunnelAcousticLevel, soundEngine, triggerHaptic } from './audio';
import mountainWaterfallHorizonUrl from '../assets/images/alpine_waterfall_ultra_hd_1798166847517.jpg';
import {
  RunnerAssetManager,
  type AssetManagerStats,
  type ManagedAssetKey,
} from './assetManager';
import {
  buildCityThreeLaneRoadOverlay,
  loadCityGlbRig,
  updateCityGlbAtmosphere,
  computeCityTileIndices,
  type CityGlbRig,
  type CityThreeLaneRoadOverlayRig,
} from './cityGlbLoader';
import {
  buildCityStreetPropsRig,
  updateStreetPropsAtmosphere,
  type CityStreetPropsRig,
} from './cityStreetProps';
import { loadCarGlbRig, type CarGlbRig } from './carGlbLoader';
import { loadBusGlbRig, type BusGlbRig } from './busGlbLoader';
import { loadHoverboardGlbRig, type HoverboardGlbRig } from './hoverboardGlbLoader';
import {
  buildAerialTrafficSlots,
  loadFlyingCarGlbRig,
  type FlyingCarGlbRig,
  type FlyingCarInstanceState,
} from './flyingCarGlbLoader';
import {
  loadFlyDroneGlbRig,
  spinDroneRotors,
  type DroneRotorEntry,
  type FlyDroneClone,
  type FlyDroneGlbRig,
} from './flyDroneGlbLoader';
import {
  loadTrainCrossingGlbRig,
  type TrainCrossingGlbRig,
} from './trainCrossingGlbLoader';
import {
  ELEVATED_BRIDGE_TRACKS,
  computeBridgeTrainCycleX,
  computeBridgeTrainTrackY,
  loadBridgeTrainGlbRig,
  updateBridgeTrainAtmosphere,
  type BridgeTrainGlbRig,
  type ElevatedBridgeTrackSpec,
} from './bridgeTrainGlbLoader';
import {
  createEmptyHandsRigPlaceholder,
  loadHandsGlbRig,
  type HandsGlbRig,
} from './handsGlbLoader';
import {
  computeCarriedDroneCameraTransform,
  computeDroneGripArmPose,
  createHandsPhysicsState,
  resetHandsPhysicsState,
  stepSpringScalar,
  type CarriedDroneTransform,
  type DroneGripArmPose,
  type HandsPhysicsState,
} from './firstPersonKinematics';
import { InfiniteTrackGenerator } from './infiniteTrackGenerator';
import {
  buildBillboardAdPool,
  detectRuntimeRegionProfile,
  pickRandomizedBillboardAd,
  type LocalizedRegionProfile,
} from './billboardAds';
import { getHoverboardSpeedMultiplier, getTrailConfig } from './economy';
import { computeDeathChromaticShake } from './vfxEffects';
import {
  TextureManager,
  type TexturePreloadProgress,
} from './textureManager';
import {
  getBoardSkinConfig,
  getHandsSkinConfig,
  getLegsSkinConfig,
} from './shopCatalog';
import {
  applyBoardSkinToGroup,
  applyHandsSkinToGroup,
  applyLegsSkinToGroup,
} from './skinMaterials';
import {
  buildAttackLaserDroneGroup,
  buildCelestialRig,
  buildClassicDroneGroup,
  buildCloudCluster,
  buildCrossingTrainGroup,
  buildHazardWarningLightGroup,
  buildHighBarrierGroup,
  buildHorizonMountainWaterfallGroup,
  buildLowBarrierGroup,
  buildModernCarGroup,
  buildNeonGateGroup,
  buildPowerUpGroup,
  buildRealisticSkyDome,
  buildRobotLegsGroup,
  buildTrackSegmentGroup,
  buildTrafficSignalGroup,
  buildTunnelVolumetricFogGroup,
  buildVolumetricSunRaysGroup,
  createSharedAssets,
  type CelestialRig,
  type HorizonMountainWaterfallRig,
  type PlayerArmsRig,
  type PlayerLegsRig,
  type RealisticSkyDome,
  type SharedAssets,
} from './models';
import {
  AdaptivePerformanceGovernor,
  resolveOptimalDpr,
  shouldUpdateShadowMapThisFrame,
} from './performanceGovernor';
import {
  computeAfterburnerIntensity,
  computeCameraMotionBlurParams,
  computeCrossingGateOpenTarget,
  computeDesktopBaseFov,
  computeFirstPersonArmsFraming,
  computePointerParallax,
  computeScreenShakeIntensity,
  computeStuntComboBonusPoints,
  createRunnerWorld,
  detectTrackSurfaceBrush,
  extractHUDState,
  getPlayerEyeHeight,
  getSprintCameraMotion,
  laneToX,
  queueHoverboard,
  queueJump,
  queueLaneSwitch,
  queueSlide,
  revivePlayer,
  stepRunnerSimulation,
  STUNT_COMBO_DECAY_SEC,
  triggerZoneEvent,
  type RunnerWorld,
  type StuntComboReason,
} from './simulation';
import {
  createProceduralTextures,
  updateArenaBillboardTexture,
  updateBillboardAdTexture,
  updateBuildingLcdLeaderboard,
  type LiveLcdLeaderboardEntry,
  type ProceduralTextures,
} from './textures';
import type {
  ActiveTimeOfDay,
  ActiveWeather,
  GameState,
  GraphicsQuality,
  HUDState,
  ObstacleType,
  PersistentSaveData,
  PowerUpType,
  RunStats,
  TargetFps,
  ZoneEventId,
} from './types';
import {
  computeHazardWarningActive,
  computeNeonGateZonePalette,
  computeSceneLightingPreset,
  computeSkyboxVisualPreset,
  computeTimeOfDayState,
  computeTrafficSignalState,
  computeTunnelVolumetricFogParams,
  DISTRICT_ZONES,
  getTrafficSignalSide,
  getZoneEventConfig,
  getZoneForDistance,
  resolveCityThemeForScore,
  resolveDynamicHighSpeedWeather,
  getZoneIndexForDistance,
  resolveActiveWeather,
  resolveBaseSkyboxThemeForClock,
  resolveSkyboxThemeForRun,
  SKYBOX_THEMES,
  shouldPlaceNeonGate,
  shouldPlaceTrafficSignal,
  type SceneLightingPreset,
  type SkyboxThemeConfig,
  type SkyboxVisualPreset,
} from './zones';

export interface EngineCallbacks {
  onHUDUpdate: (hud: HUDState) => void;
  onGameOver: (stats: RunStats) => void;
  onPauseRequest: () => void;
  onHitFlash: (color: 'red' | 'cyan' | 'gold' | 'death') => void;
  onNearMiss?: () => void;
  onCoinEarned?: (amount: number, comboCount: number, multiplied: boolean) => void;
}

interface ParticleSlot {
  active: boolean;
  life: number;
  maxLife: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  scale: number;
  r: number;
  g: number;
  b: number;
}

interface WeatherDrop {
  x: number;
  y: number;
  z: number;
  fallSpeed: number;
  len: number;
  phase: number;
}

interface CloudDriftAgent {
  mesh: THREE.Group;
  driftX: number;
  baseY: number;
  bobPhase: number;
  wrapSpan: number;
}

interface AfterburnerParticle {
  active: boolean;
  life: number;
  maxLife: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  length: number;
  thickness: number;
  r: number;
  g: number;
  b: number;
}

interface ScrapMetalParticle {
  active: boolean;
  life: number;
  maxLife: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  isHotSpark: boolean;
}

interface CoinBurstParticle {
  active: boolean;
  life: number;
  maxLife: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  spin: number;
  scale: number;
  r: number;
  g: number;
  b: number;
}

interface HoverTrailParticle {
  active: boolean;
  life: number;
  maxLife: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  width: number;
  length: number;
  r: number;
  g: number;
  b: number;
}

const SEGMENT_LENGTH = 32;
const SEGMENT_COUNT = 7;
const PARTICLE_POOL_SIZE = 140;
const COIN_BURST_POOL_SIZE = 96;
const HOVER_TRAIL_POOL_SIZE = 120;
const AFTERBURNER_POOL_SIZE = 96;
const SCRAP_POOL_SIZE = 110;
const DEATH_BLAST_POOL_SIZE = 72;
const STEAM_POOL_SIZE = 44;
const WEATHER_POOL_SIZE = 180;
const SPEED_STREAK_COUNT = 52;
const MAX_COIN_INSTANCES = 120;

interface SpeedStreak {
  angle: number;
  radius: number;
  zOff: number;
  speedMul: number;
  len: number;
}

// Pre-allocated scratch math helpers (zero GC inside animation loop)
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const _targetColor = new THREE.Color();
const _todColor = new THREE.Color();
const _sunVec = new THREE.Vector3();
const _moonVec = new THREE.Vector3();

/**
 * Camera-Based Peripheral Velocity Motion Blur Shader.
 * Preserves 100% pixel-sharp clarity inside the central focal zone (`uFocalRadius`) so oncoming cars,
 * drones, buildings, LCD TVs, and coins remain crystal clear, while applying directional speed +
 * camera-velocity streaking smoothly along the outer peripheral frame edges.
 */
const CameraMotionBlurShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uStrength: { value: 0.0 },
    uVelocity: { value: new THREE.Vector2(0, 0) },
    uCenter: { value: new THREE.Vector2(0.5, 0.48) },
    uFocalRadius: { value: 0.36 },
    uBloomStrength: { value: 0.13 },
    uGradeWarmth: { value: 0.28 },
    uGradeCyber: { value: 0.24 },
    uChromaticAberration: { value: 0.0 },
    uChromaticOffset: { value: new THREE.Vector2(0, 0) },
    uSharpen: { value: 0.56 },
    uTexelSize: { value: new THREE.Vector2(1 / 1280, 1 / 720) },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uStrength;
    uniform vec2 uVelocity;
    uniform vec2 uCenter;
    uniform float uFocalRadius;
    uniform float uBloomStrength;
    uniform float uGradeWarmth;
    uniform float uGradeCyber;
    uniform float uChromaticAberration;
    uniform vec2 uChromaticOffset;
    uniform float uSharpen;
    uniform vec2 uTexelSize;
    varying vec2 vUv;

    vec3 extractBright(vec3 c) {
      float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
      float mask = smoothstep(0.90, 1.22, lum);
      return c * mask;
    }

    void main() {
      vec4 centerSample = texture2D(tDiffuse, vUv);
      vec2 toEdge = vUv - uCenter;
      float r = length(toEdge);

      // Horizontally weighted peripheral mask: blurs left/right buildings & curbs at high speed
      // while keeping the entire central road, oncoming cars, drones & coins 100% HD razor sharp.
      vec2 sideWeighted = vec2(toEdge.x * 1.18, toEdge.y * 0.64);
      float sideR = length(sideWeighted);
      float peripheralMask = smoothstep(uFocalRadius, 0.78, sideR);
      float effectiveStrength = uStrength * peripheralMask;
      vec2 camStreak = uVelocity * (0.28 + peripheralMask * 0.72);

      vec3 col = centerSample.rgb;
      if (effectiveStrength >= 0.0008 || length(camStreak) >= 0.0008) {
        vec2 radialDir = r > 0.0001 ? (toEdge / r) : vec2(0.0);
        // Ultra-lightweight peripheral-only speed streak keeps buildings & billboards HD readable
        vec2 blurVec = (radialDir * effectiveStrength + camStreak) * 0.42;
        vec3 accum = col * 0.56;
        accum += texture2D(tDiffuse, clamp(vUv - blurVec * 0.42, 0.001, 0.999)).rgb * 0.14;
        accum += texture2D(tDiffuse, clamp(vUv - blurVec * 0.82, 0.001, 0.999)).rgb * 0.08;
        accum += texture2D(tDiffuse, clamp(vUv + blurVec * 0.42, 0.001, 0.999)).rgb * 0.14;
        accum += texture2D(tDiffuse, clamp(vUv + blurVec * 0.82, 0.001, 0.999)).rgb * 0.08;
        col = accum;
      }
      // Always apply crisp Contrast-Adaptive HD Clarity Sharpening across the focal view (zero halo overshoot)
      if (uSharpen > 0.005) {
        float sharpMask = 1.0 - peripheralMask * 0.42;
        vec3 n = texture2D(tDiffuse, clamp(vUv + vec2(0.0, uTexelSize.y), 0.001, 0.999)).rgb;
        vec3 s = texture2D(tDiffuse, clamp(vUv - vec2(0.0, uTexelSize.y), 0.001, 0.999)).rgb;
        vec3 e = texture2D(tDiffuse, clamp(vUv + vec2(uTexelSize.x, 0.0), 0.001, 0.999)).rgb;
        vec3 w = texture2D(tDiffuse, clamp(vUv - vec2(uTexelSize.x, 0.0), 0.001, 0.999)).rgb;
        vec3 avg = (n + s + e + w) * 0.25;
        vec3 detail = col - avg;
        col = clamp(col + clamp(detail, -0.10, 0.10) * uSharpen * sharpMask, 0.0, 1.0);
      }

      // Screen-space chromatic aberration RGB split during death impact shake
      if (uChromaticAberration > 0.0005) {
        vec2 caDir = r > 0.0001 ? (toEdge / r) : vec2(1.0, 0.0);
        vec2 caVec = caDir * uChromaticAberration * (0.45 + r * 0.95) + uChromaticOffset;
        float rChan = texture2D(tDiffuse, clamp(vUv + caVec, 0.001, 0.999)).r;
        float bChan = texture2D(tDiffuse, clamp(vUv - caVec, 0.001, 0.999)).b;
        col = vec3(rChan, col.g, bChan);
        // High-energy crimson impact pulse around frame perimeter
        float impactGlow = clamp(uChromaticAberration * 18.0, 0.0, 0.48) * smoothstep(0.18, 0.95, r);
        col = mix(col, col + vec3(0.42, 0.04, 0.14), impactGlow);
      }

      // Single-pass lightweight 4-tap diagonal highlight bloom for neon signs, headlights, coins & traffic lights
      if (uBloomStrength > 0.005) {
        vec2 bOff = vec2(0.0040, 0.0068);
        vec3 bloom = extractBright(texture2D(tDiffuse, clamp(vUv + vec2( bOff.x,  bOff.y), 0.001, 0.999)).rgb);
        bloom += extractBright(texture2D(tDiffuse, clamp(vUv + vec2(-bOff.x,  bOff.y), 0.001, 0.999)).rgb);
        bloom += extractBright(texture2D(tDiffuse, clamp(vUv + vec2( bOff.x, -bOff.y), 0.001, 0.999)).rgb);
        bloom += extractBright(texture2D(tDiffuse, clamp(vUv + vec2(-bOff.x, -bOff.y), 0.001, 0.999)).rgb);
        col += (bloom * 0.25) * uBloomStrength;
      }

      // Filmic cinema contrast, subtle mid-tone vibrance & warm-highlight / cool-shadow grading
      float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
      vec3 warmTint = vec3(1.028, 1.006, 0.972);
      vec3 cyberTint = mix(vec3(0.948, 1.008, 1.056), vec3(1.028, 0.994, 1.024), smoothstep(0.46, 0.90, lum));
      vec3 grade = mix(vec3(1.0), warmTint, uGradeWarmth * 0.48) * mix(vec3(1.0), cyberTint, uGradeCyber * 0.44);
      col = mix(vec3(lum), col, 1.09);
      col = (col - 0.5) * 1.095 + 0.5;
      col *= grade;

      // Subtle cinema-lens edge vignette keeping all 3 road lanes & approaching crossing trains bright and crisp
      float vig = 1.0 - smoothstep(0.64, 1.18, r) * 0.11;
      col = clamp(col * vig, 0.0, 1.0);

      gl_FragColor = vec4(col, centerSample.a);
    }
  `,
};

export class RunnerEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private saveData: PersistentSaveData;

  private renderer!: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private composerTarget: THREE.WebGLRenderTarget | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private motionBlurPass: ShaderPass | null = null;
  private composerDpr = 1;
  private bloomDisabledForSession = false;
  private currentSkyThemeId: 'morning_fog' | 'azure_daylight' | 'sunset_neon' | 'cyber_midnight' =
    'azure_daylight';
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private skyDome!: RealisticSkyDome;
  private hemiLight!: THREE.HemisphereLight;
  private dirLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;
  private roadLights: THREE.PointLight[] = [];
  private dipperFlashLight!: THREE.PointLight;
  private activeLightingPreset: SceneLightingPreset | null = null;
  private groundMat!: THREE.MeshStandardMaterial;
  private textures!: ProceduralTextures;
  private assets!: SharedAssets;
  private assetManager!: RunnerAssetManager;
  private textureManager = new TextureManager();
  private shadersCompiledOnce = false;
  private droneLaserVisualPool: THREE.Group[] = [];
  private renderLoopActive = false;
  private loopScheduled = false;
  private tickRef: (() => void) | null = null;
  private isSoftwareGl = false;
  private perfGovernor = new AdaptivePerformanceGovernor(24);
  private lastAdaptiveDegraded = false;
  private hasDownscaledDprThisRun = false;
  private shadowFrameCounter = 0;
  private highSpeedFxFrame = 0;
  private pendingDeathCrashTimer = 0;
  private pendingDeathRunStats: RunStats | null = null;
  private deathSlumpProgress = 0;
  private deathChromaticTimer = 0;
  private deathChromaticDuration = 0.62;
  private deathBlastInstanced!: THREE.InstancedMesh;
  private deathBlastParticles: ParticleSlot[] = [];
  private deathShockwaveRing!: THREE.Mesh;
  private deathShockwaveMat!: THREE.MeshBasicMaterial;

  private trackGenerator!: InfiniteTrackGenerator;
  private trackSegments: THREE.Group[] = [];
  private clouds: CloudDriftAgent[] = [];
  private groundPlane!: THREE.Mesh;
  private cityGlbRig: CityGlbRig | null = null;
  private cityGlbTiles = new Map<number, THREE.Group>();
  private cityThreeLaneRoadOverlay: CityThreeLaneRoadOverlayRig | null = null;
  private cityThreeLaneRoadTiles = new Map<number, THREE.Group>();
  private cityStreetPropsRig: CityStreetPropsRig | null = null;
  private cityStreetPropsTiles = new Map<number, THREE.Group>();
  private cityGlbLoading = true;
  private cityGlbActive = false;
  private cityGlbFailed = false;
  private cityGlbFallbackBuilt = false;
  private cityGlbPromise: Promise<void> | null = null;
  private cityGlbProgress = 0;
  private cityGlbStageLabel = 'LOADING NEW 3D CITY';
  private carGlbRig: CarGlbRig | null = null;
  private lastVehicleReflectionTod: ActiveTimeOfDay | null = null;
  private carGlbLoading = true;
  private carGlbFailed = false;
  private carGlbPromise: Promise<void> | null = null;
  private carGlbProgress = 0;
  private carGlbStageLabel = 'LOADING 3D CARS';
  private busGlbRig: BusGlbRig | null = null;
  private busGlbLoading = true;
  private busGlbFailed = false;
  private busGlbPromise: Promise<void> | null = null;
  private busGlbProgress = 0;
  private busGlbStageLabel = 'LOADING 3D BUS';
  private hoverboardGlbRig: HoverboardGlbRig | null = null;
  private hoverboardGlbLoading = true;
  private hoverboardGlbFailed = false;
  private hoverboardGlbPromise: Promise<void> | null = null;
  private hoverboardGlbProgress = 0;
  private hoverboardGlbStageLabel = 'LOADING 3D HOVERBOARD';
  private flyingCarGlbRig: FlyingCarGlbRig | null = null;
  private flyingCarGlbPromise: Promise<void> | null = null;
  private flyDroneGlbRig: FlyDroneGlbRig | null = null;
  private flyDroneGlbPromise: Promise<void> | null = null;
  private carriedDronePivot = new THREE.Group();
  private carriedDroneClone: FlyDroneClone | null = null;
  private skyCarMeshes = new Map<number, { group: THREE.Group; rotorGroups: THREE.Object3D[] }>();
  private activeSkyCarIds = new Set<number>();
  private aerialFlyingCars: FlyingCarInstanceState[] = [];
  private aerialTrafficGroup: THREE.Group | null = null;
  private bridgeTrainGlbRig: BridgeTrainGlbRig | null = null;
  private bridgeTrainGlbPromise: Promise<void> | null = null;
  private trainCrossingGlbRig: TrainCrossingGlbRig | null = null;
  private trainCrossingGlbPromise: Promise<void> | null = null;
  private handsGlbRig: HandsGlbRig | null = null;
  private handsGlbLoading = true;
  private handsGlbFailed = false;
  private handsGlbPromise: Promise<void> | null = null;
  private handsGlbProgress = 0;
  private handsGlbStageLabel = 'LOADING 3D HANDS';
  private lastSyncTimeSec = 0;
  private tileBridgeTrains = new Map<
    number,
    Array<{
      group: THREE.Group;
      track: ElevatedBridgeTrackSpec;
      baseY: number;
      phase: number;
    }>
  >();

  private obstacleMeshes = new Map<number, THREE.Group>();
  private obstacleMeshTypes = new Map<number, ObstacleType>();
  private powerUpMeshes = new Map<number, THREE.Group>();
  private powerUpMeshTypes = new Map<number, PowerUpType>();
  private coinMetalInstanced!: THREE.InstancedMesh;
  private coinDiscInstanced!: THREE.InstancedMesh;
  private coinShadowInstanced!: THREE.InstancedMesh;
  private lastCoinInstanceCount = 0;

  // Pre-warmed entity mesh pools for zero mid-run GC / geometry buffer spikes
  private freeObstaclePool: Record<ObstacleType, THREE.Group[]> = {
    car: [],
    hover_car: [],
    cyber_bike: [],
    drone: [],
    train: [],
    cross_train: [],
    low_barrier: [],
    high_barrier: [],
  };
  private freePowerUpPool: Record<PowerUpType, THREE.Group[]> = {
    magnet: [],
    multiplier: [],
    hoverboard: [],
    drone: [],
  };
  private nextPoolVariant = 0;
  private activeObstacleIds = new Set<number>();
  private activePowerUpIds = new Set<number>();

  // Vehicle headlight flash, horn & Doppler pass-by tracking
  private carHornTriggeredIds = new Set<number>();
  private crossTrainHornIds = new Set<number>();
  private crossTrainCloseHornIds = new Set<number>();
  private crossTrainBrakeIds = new Set<number>();
  private carPassedIds = new Set<number>();
  private carFlashTimers = new Map<number, number>();
  private lastHornTimeSec = -10;
  private lastTrainHornTimeSec = -10;
  private lastTrainRumbleTimeSec = -10;
  private lastRailBellTimeSec = -10;
  private lastAirBrakeTimeSec = -10;
  private lastPassByTimeSec = -10;
  private lastNearMissTimeSec = -10;
  private passBuffetTimer = 0;
  private passBuffetDuration = 0.34;
  private passBuffetStrength = 0;
  private passBuffetDir = 1;
  private nearMissIds = new Set<number>();
  private jumpedObstacleIds = new Set<number>();
  private stuntComboCount = 0;
  private stuntComboTimer = 0;
  private stuntComboReason: StuntComboReason = '';
  private runNearMissCount = 0;
  private runBestStuntCombo = 0;
  private prevTargetLane = 0;
  private lastFootstepIndex = 0;
  private currentActiveWeather: ActiveWeather = 'clear';
  private currentActiveTimeOfDay: ActiveTimeOfDay = 'day';
  private sunRaysGroup!: THREE.Group;
  private steamInstanced!: THREE.InstancedMesh;
  private steamWisps: Array<{
    active: boolean;
    life: number;
    maxLife: number;
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    scale: number;
  }> = [];
  private steamCursor = 0;
  private steamEmitTimer = 0;

  private isMobileDevice = false;
  private isLowMemoryDevice = false;
  private effectiveAnisotropy = 8;
  private playerArms!: PlayerArmsRig;
  private robotArms!: PlayerArmsRig;
  private playerLegs!: PlayerLegsRig;
  private robotLegs!: PlayerLegsRig;
  private celestialRig!: CelestialRig;
  private mountainWaterfallRig: HorizonMountainWaterfallRig | null = null;
  private hoverboardMesh!: THREE.Group;
  private hoverboardGlowMat!: THREE.MeshStandardMaterial;

  // Pooled InstancedMesh burst particles (O(1) skip when idle + spawn-only color writes)
  private particleInstanced!: THREE.InstancedMesh;
  private particles: ParticleSlot[] = [];
  private particleCursor = 0;
  private activeParticleCount = 0;
  private particleColorDirty = false;

  // Dedicated HDR Additive Coin Collection Starburst Particle System (blooms cleanly via UnrealBloomPass)
  private coinBurstInstanced!: THREE.InstancedMesh;
  private coinBurstParticles: CoinBurstParticle[] = [];
  private coinBurstCursor = 0;
  private activeCoinBurstCount = 0;

  // Dedicated Twin-Nozzle Hoverboard Thruster Plasma Trail Particle System
  private hoverTrailInstanced!: THREE.InstancedMesh;
  private hoverTrailParticles: HoverTrailParticle[] = [];
  private hoverTrailCursor = 0;
  private activeHoverTrailCount = 0;

  // Dedicated Max-Speed Afterburner Neon Trail Particle System
  private afterburnerInstanced!: THREE.InstancedMesh;
  private afterburnerParticles: AfterburnerParticle[] = [];
  private afterburnerCursor = 0;
  private activeAfterburnerCount = 0;
  private afterburnerEmitTimer = 0;
  private afterburnerIntensity = 0;

  // Dedicated Sparking 'Scrap Metal' Debris Particle System (track curb/surface brush & near-miss graze)
  private scrapInstanced!: THREE.InstancedMesh;
  private scrapParticles: ScrapMetalParticle[] = [];
  private scrapCursor = 0;
  private activeScrapCount = 0;
  private scrapEmitTimer = 0;
  private activeDeathBlastCount = 0;
  private lastScrapSoundTimeSec = -10;
  private lastTrafficSignalPulseIndex = -1;
  private obstacleZScratch: number[] = [];

  // Unified All-Weather InstancedMesh system (Clear motes, Rain, Storm, Snow, Fog mist)
  private weatherInstanced!: THREE.InstancedMesh;
  private weatherMat!: THREE.MeshBasicMaterial;
  private weatherDrops: WeatherDrop[] = [];
  private speedStreakInstanced!: THREE.InstancedMesh;
  private speedStreakMat!: THREE.MeshBasicMaterial;
  private speedStreaks: SpeedStreak[] = [];
  private rainSplashTimer = 0;
  private lightningCooldown = 3.5;
  private lightningFlash = 0;
  private currentSunElev = DISTRICT_ZONES[0].skySunElevation;
  private currentSunAzimuth = DISTRICT_ZONES[0].skySunAzimuth;
  private currentMoonElev = -DISTRICT_ZONES[0].skySunElevation;
  private currentMoonAzimuth = DISTRICT_ZONES[0].skySunAzimuth;

  private world: RunnerWorld;
  private gameState: GameState = 'title';
  private titleTourZ = 0;

  private peakSpeedKmh = 86;
  private screenShakeIntensity = 0;
  private screenShakeScale = 1.0;
  private collisionShakeTimer = 0;
  private collisionShakeDuration = 0.45;
  private collisionShakeMagnitude = 0;
  private collisionBaseCamX = 0;
  private collisionBaseCamY = 1.75;
  private collisionBaseCamZ = 0;
  private motionBlurStrength = 0;
  private prevCamX = 0;
  private prevCamY = 1.75;
  private smoothCamVelX = 0;
  private smoothCamVelY = 0;
  private camSmoothLookX = 0;
  private camSmoothLookY = 1.48;
  private camSmoothRoll = 0;
  private hoverboardCamPullback = 0;
  private pointerTargetX = 0;
  private pointerTargetY = 0;
  private pointerSmoothX = 0;
  private pointerSmoothY = 0;
  private pointerIdleSec = 99;
  private armSmoothPitchX = 0;
  private armSmoothPosX = 0;
  private armSmoothPosY = 0;
  private armSmoothRollZ = 0;
  private armPrevLaneVel = 0;
  private armWristImpulseX = 0;
  private armWristImpulseZ = 0;
  private handsPhysics: HandsPhysicsState = createHandsPhysicsState();
  private carriedDroneTf: CarriedDroneTransform = {
    posX: 0,
    posY: 0,
    posZ: -1.35,
    rotX: 0,
    rotY: 0,
    rotZ: 0,
    scale: 1,
    cameraPullbackZ: 0,
    cameraLookLiftY: 0,
    fovKickDeg: 0,
  };
  private droneGripPose: DroneGripArmPose = {
    leftShoulderX: 0,
    rightShoulderX: 0,
    leftShoulderZ: 0,
    rightShoulderZ: 0,
    leftForearmX: 0,
    rightForearmX: 0,
    leftHandX: 0,
    rightHandX: 0,
    leftHandY: 0,
    rightHandY: 0,
    leftHandZ: 0,
    rightHandZ: 0,
    armGroupY: 0,
    armGroupZ: 0,
    armGroupPitchX: 0,
  };
  private districtUpdateTimer = 0;
  private trackSegmentsHiddenForGlb = false;

  private frameId = 0;
  private lastTime = 0;
  private lastRenderTimeMs = 0;
  private smoothedDt = 1 / 60;
  private elapsedSec = 0;
  private runElapsedSec = 0;
  private hudSyncTimer = 0;
  private lcdSyncTimer = 0;
  private lcdChannelCursor = 0;
  private regionProfile: LocalizedRegionProfile = detectRuntimeRegionProfile();
  private lastBuildingAdId: string | null = null;
  private lastRoadAdId: string | null = null;
  private lastTickerAdId: string | null = null;
  private trailEmitTimer = 0;
  private slideSparkTimer = 0;
  private snapAtmosphere = true;
  private disposed = false;
  private cachedClockDate = new Date();
  private lastClockRefreshSec = -60;

  // Live settings & giant building LCD broadcast data
  private controlSensitivity = 50;
  private graphicsQuality: GraphicsQuality = 'high';
  private targetFps: TargetFps = 60;
  private liveLeaderboardEntries: LiveLcdLeaderboardEntry[] = [];

  // Android touch-only input state
  private touchStartX = 0;
  private touchStartY = 0;
  private touchOriginX = 0;
  private touchOriginY = 0;
  private touchSwiped = false;
  private lastSwipeAxis: 'x' | 'y' | null = null;
  private lastSwipeTime = 0;
  private lastTapTime = 0;
  private webglContextLost = false;

  constructor(
    container: HTMLElement,
    initialSave: PersistentSaveData,
    callbacks: EngineCallbacks,
  ) {
    this.container = container;
    this.saveData = initialSave;
    this.callbacks = callbacks;
    this.controlSensitivity = initialSave.controlSensitivity ?? 50;
    this.graphicsQuality = initialSave.graphicsQuality ?? 'high';
    this.targetFps = initialSave.targetFps ?? 60;
    this.world = createRunnerWorld(initialSave);

    this.initThree();
    this.applyGraphicsSettings(this.graphicsQuality, this.targetFps);
    this.bindInputs();
    this.lastTime = performance.now();
    this.startLoop();
  }

  private detectSoftwareWebGL(): boolean {
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return true;
    }
  }

  private detectMobileOrCapacitorDevice(): boolean {
    try {
      const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } })
        .Capacitor;
      if (cap?.isNativePlatform?.()) return true;
      const ua = navigator.userAgent || '';
      if (/Android|iPhone|iPad|iPod|Mobile/i.test(ua)) return true;
      return Boolean(window.matchMedia?.('(pointer: coarse)').matches);
    } catch {
      return false;
    }
  }

  private initThree(): void {
    this.isSoftwareGl = this.detectSoftwareWebGL();
    this.isMobileDevice = this.detectMobileOrCapacitorDevice();

    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);

    const startupMemProfile = this.textureManager.getMemoryProfile();
    const isUltraLowRamPhone = this.isMobileDevice && startupMemProfile.tier === 'ultra-low';
    // Enable crisp hardware MSAA on desktop & 4GB+ Android phones; disable only on software GL or <=2GB ultra-low-RAM phones
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && !isUltraLowRamPhone,
      stencil: false,
      preserveDrawingBuffer: false,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.07;
    const baseOptimalDpr = resolveOptimalDpr(
      this.graphicsQuality,
      window.devicePixelRatio || 1,
      this.isSoftwareGl,
      this.isMobileDevice,
    );
    const startupDpr = Math.min(
      baseOptimalDpr,
      isUltraLowRamPhone
        ? 1.0
        : this.isMobileDevice
          ? 1.15
          : 1.5,
    );
    this.renderer.setPixelRatio(startupDpr);
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled =
      !this.isSoftwareGl && !this.isMobileDevice && this.graphicsQuality !== 'low';
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = this.renderer.shadowMap.enabled;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.container.appendChild(this.renderer.domElement);

    const startZone = DISTRICT_ZONES[0];
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(startZone.horizonHex);
    this.scene.fog = new THREE.FogExp2(startZone.horizonHex, startZone.fogDensity);

    // Cinema 35mm HD first-person camera framing (aspect-aware FOV + 0.22 near plane for crisp depth & hands precision)
    const initialFov = computeDesktopBaseFov(width / height);
    const farClip = this.isMobileDevice
      ? this.graphicsQuality === 'low'
        ? 300
        : 340
      : this.graphicsQuality === 'low'
        ? 380
        : 450;

    // Realistic procedural atmospheric GLSL Sky dome (scaled strictly inside camera.far so zero horizon clip occurs)
    this.skyDome = buildRealisticSkyDome();
    const skyScale = Math.max(0.92, (farClip * 0.86) / 235);
    this.skyDome.mesh.scale.setScalar(skyScale);
    this.scene.add(this.skyDome.mesh);
    const phi = THREE.MathUtils.degToRad(90 - startZone.skySunElevation);
    const theta = THREE.MathUtils.degToRad(startZone.skySunAzimuth);
    _sunVec.setFromSphericalCoords(1, phi, theta);
    this.skyDome.uniforms.uSunDir.value.copy(_sunVec);

    this.camera = new THREE.PerspectiveCamera(initialFov, width / height, 0.22, farClip);
    this.camera.position.set(0, 2.2, 0);
    this.scene.add(this.camera);

    // Balanced studio PBR environment map (crisp metallic car, bike, gantry & hand specular reflections)
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 1.12;
    pmremGenerator.dispose();

    // Warm golden dusk sunlight key light + cool sky / urban ground HemisphereLight fill
    this.hemiLight = new THREE.HemisphereLight(
      startZone.hemiSkyHex,
      startZone.hemiGroundHex,
      startZone.hemiIntensity,
    );
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(startZone.dirColorHex, startZone.dirIntensity);
    this.dirLight.position.copy(_sunVec).multiplyScalar(42);
    this.dirLight.castShadow = !this.isSoftwareGl && !this.isMobileDevice && !startupMemProfile.isLowMemoryDevice;
    const shadowMapDim = 1024;
    this.dirLight.shadow.mapSize.set(shadowMapDim, shadowMapDim);
    this.dirLight.shadow.radius = 2.2;
    this.dirLight.shadow.camera.near = 2;
    this.dirLight.shadow.camera.far = 96;
    const d = 22;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.bias = -0.0003;
    this.dirLight.shadow.normalBias = 0.016;
    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);

    // Cool sky bounce rim light
    this.rimLight = new THREE.DirectionalLight(startZone.rimColorHex, startZone.rimIntensity);
    this.rimLight.position.set(-18, 16, -24);
    this.scene.add(this.rimLight);

    // Desktop keeps 1 roadside PointLight + 1 dipper flash PointLight; Mobile/Android APK skips scene PointLights
    // completely (zero PBR PointLight fragment shader loops on Adreno/Mali GPUs; additive road glow/headlight cones handle lighting).
    this.dipperFlashLight = new THREE.PointLight(0xfff6d4, 0, 32, 1.35);
    this.dipperFlashLight.castShadow = false;
    if (!this.isMobileDevice) {
      const roadLight = new THREE.PointLight(0xffcf82, 0, 30, 1.45);
      roadLight.castShadow = false;
      this.scene.add(roadLight);
      this.roadLights.push(roadLight);
      this.scene.add(this.dipperFlashLight);
    }

    const memProfile = this.textureManager.getMemoryProfile();
    this.isLowMemoryDevice = memProfile.isLowMemoryDevice;
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const effectiveAniso = Math.min(
      memProfile.tier === 'ultra-low' ? 2 : memProfile.tier === 'low' ? 4 : this.isMobileDevice ? 4 : 8,
      maxAniso,
    );
    this.effectiveAnisotropy = effectiveAniso;
    // Keep crisp HD textures while automatically capping low-RAM Android/iOS/PC to avoid VRAM stalls
    const useCompactTextures = memProfile.tier === 'ultra-low';
    this.textures = createProceduralTextures(
      effectiveAniso,
      useCompactTextures,
      memProfile.maxTextureDimension,
    );
    this.textureManager.registerProceduralBundle(this.textures);
    // Preserve maximum crisp anisotropic filtering across all visible road, vehicle, building & signage textures
    if (memProfile.tier !== 'ultra-low') {
      const roadAniso = Math.min(memProfile.tier === 'low' ? 4 : 8, maxAniso);
      const sharpTargets: Array<THREE.Texture | undefined> = [
        this.textures.roadAlbedo,
        this.textures.roadBump,
        this.textures.roadRoughness,
        this.textures.sidewalkAlbedo,
        this.textures.sidewalkBump,
        this.textures.buildingGlass,
        this.textures.buildingGlassBump,
        this.textures.buildingGlassRoughness,
        this.textures.buildingConcrete,
        this.textures.buildingConcreteBump,
        this.textures.buildingConcreteRoughness,
        this.textures.podiumFacade,
        this.textures.busSide,
        this.textures.busSideBump,
        this.textures.busSideRoughness,
        this.textures.highwaySign,
        this.textures.sectorBillboard,
        this.textures.apexArenaBillboard,
        this.textures.carbonWeave,
        this.textures.licensePlate,
        this.textures.holoStreetSign,
        this.textures.monorailDigitalSide,
        this.textures.hazardStripe,
        this.textures.lcdLeaderboard,
        this.textures.lcdIntro,
        this.textures.lcdLoading,
        this.textures.robotArmorAlbedo,
        this.textures.robotArmorBump,
      ];
      for (const tex of sharpTargets) {
        if (tex) tex.anisotropy = roadAniso;
      }
      for (const signTex of this.textures.neonSigns) {
        signTex.anisotropy = roadAniso;
      }
    }
    if (this.scene.environment) {
      this.textureManager.register({
        key: 'studioEnvironmentPmrem',
        label: 'HD Studio PBR Reflection Map',
        category: 'environment',
        texture: this.scene.environment,
        preserveNativeResolution: true,
      });
    }
    this.assets = createSharedAssets(this.textures);
    this.assetManager = new RunnerAssetManager({ maxAnisotropy: effectiveAniso });
    this.assetManager.registerFallback('train', () => buildModernCarGroup(this.assets, 0));
    this.assetManager.registerFallback('coin', () => {
      const grp = new THREE.Group();
      const rim = new THREE.Mesh(this.assets.coinMetalGeo, this.assets.coinRimMat);
      const disc = new THREE.Mesh(this.assets.coinDiscGeo, this.assets.coinCoreMat);
      disc.rotation.x = Math.PI / 2;
      grp.add(rim, disc);
      return grp;
    });
    this.refreshRandomizedBillboards('all');

    // Urban ground base extending to horizon fog (sits at -0.02 while loading, drops to -0.45 once GLB road is active)
    this.groundMat = new THREE.MeshStandardMaterial({
      color: startZone.groundHex,
      roughness: 0.88,
      metalness: 0.1,
    });
    this.groundPlane = new THREE.Mesh(new THREE.PlaneGeometry(720, 720), this.groundMat);
    this.groundPlane.rotation.x = -Math.PI / 2;
    this.groundPlane.position.y = -0.02;
    this.scene.add(this.groundPlane);

    // Fallback Procedural Track Generator (kept idle unless new city.glb fails after retries)
    const activeSegmentCount = this.isMobileDevice ? 6 : SEGMENT_COUNT;
    this.trackGenerator = new InfiniteTrackGenerator({
      scene: this.scene,
      segmentLength: SEGMENT_LENGTH,
      spawnAheadDistance: (activeSegmentCount - 1) * SEGMENT_LENGTH,
      despawnBehindDistance: SEGMENT_LENGTH * 1.5,
      createSegment: (segIdx) => {
        const seg = buildTrackSegmentGroup(
          SEGMENT_LENGTH,
          this.textures,
          this.assets,
          segIdx,
          this.isMobileDevice,
        );

        const neonGate = buildNeonGateGroup(this.assets, this.textures);
        neonGate.position.set(0, 0, 0);
        seg.add(neonGate);

        const trafficSignalRight = buildTrafficSignalGroup(this.assets, this.textures, 1);
        trafficSignalRight.position.set(6.28, 0.16, 11.4);
        seg.add(trafficSignalRight);

        const trafficSignalLeft = buildTrafficSignalGroup(this.assets, this.textures, -1);
        trafficSignalLeft.position.set(-6.28, 0.16, 11.4);
        seg.add(trafficSignalLeft);

        const hazardLights = buildHazardWarningLightGroup(this.assets, this.textures);
        seg.add(hazardLights);

        if (!this.isMobileDevice) {
          const tunnelFog = buildTunnelVolumetricFogGroup();
          tunnelFog.visible = false;
          seg.add(tunnelFog);
          seg.userData.tunnelFog = tunnelFog;
        }

        seg.userData.neonGate = neonGate;
        seg.userData.trafficSignalRight = trafficSignalRight;
        seg.userData.trafficSignalLeft = trafficSignalLeft;
        seg.userData.hazardLights = hazardLights;
        seg.userData.gatePhase = segIdx * 1.15;
        return seg;
      },
      onSegmentActivated: (seg, _segIdx, worldZ) => {
        this.applyDistrictToSegment(seg, Math.max(0, -worldZ));
      },
    });
    this.trackSegments = [];

    // Dynamic 3D Celestial Rig (Sun, Cratered Moon & 740-Star Skyfield)
    this.celestialRig = buildCelestialRig(this.assets);
    this.scene.add(this.celestialRig.group);

    // First-Person Hands GLB placeholder — populated by public/assets/hands.glb (old procedural hands removed)
    this.robotArms = createEmptyHandsRigPlaceholder();
    this.robotArms.group.visible = false;
    this.robotLegs = buildRobotLegsGroup(this.assets);
    this.robotLegs.group.visible = false;
    this.carriedDronePivot.name = 'carriedFlyDronePivot';
    this.carriedDronePivot.visible = false;
    this.camera.add(this.robotArms.group, this.robotLegs.group, this.carriedDronePivot);
    this.playerArms = this.robotArms;
    this.playerLegs = this.robotLegs;
    this.assetManager.registerFallback('player', () => this.robotArms.group.clone(true));
    this.updateArmsFraming();

    // Player Hoverboard placeholder — populated exclusively by public/assets/hoverboard.glb (old procedural board removed)
    const trailCfg = getTrailConfig(this.saveData.equippedTrail);
    this.hoverboardMesh = new THREE.Group();
    this.hoverboardMesh.name = 'hoverboardPlaceholder';
    this.hoverboardGlowMat = new THREE.MeshStandardMaterial({
      color: trailCfg.primaryHex,
      emissive: trailCfg.primaryHex,
      emissiveIntensity: 2.0,
      roughness: 0.16,
    });
    this.hoverboardMesh.visible = false;
    this.scene.add(this.hoverboardMesh);

    // Pooled InstancedMesh particles
    const pGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleInstanced = new THREE.InstancedMesh(pGeo, pMat, PARTICLE_POOL_SIZE);
    this.particleInstanced.frustumCulled = false;
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        life: 0,
        maxLife: 0.5,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        scale: 0,
        r: 1,
        g: 1,
        b: 1,
      });
      _dummy.position.set(0, -50, 0);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      this.particleInstanced.setMatrixAt(i, _dummy.matrix);
      this.particleInstanced.setColorAt(i, _color.setHex(0xffffff));
    }
    this.particleInstanced.instanceMatrix.needsUpdate = true;
    if (this.particleInstanced.instanceColor) {
      this.particleInstanced.instanceColor.needsUpdate = true;
    }
    this.scene.add(this.particleInstanced);

    // Unified All-Weather InstancedMesh particle system
    const wGeo = new THREE.BoxGeometry(0.026, 1.0, 0.026);
    this.weatherMat = new THREE.MeshBasicMaterial({
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.weatherInstanced = new THREE.InstancedMesh(wGeo, this.weatherMat, WEATHER_POOL_SIZE);
    this.weatherInstanced.frustumCulled = false;
    for (let i = 0; i < WEATHER_POOL_SIZE; i++) {
      const drop: WeatherDrop = {
        x: (Math.random() - 0.5) * 34,
        y: 0.2 + Math.random() * 24,
        z: 4 - Math.random() * 68,
        fallSpeed: 18 + Math.random() * 10,
        len: 0.75 + Math.random() * 0.75,
        phase: Math.random() * Math.PI * 2,
      };
      this.weatherDrops.push(drop);
      _dummy.position.set(drop.x, drop.y, drop.z);
      _dummy.rotation.set(0.24, 0, 0);
      _dummy.scale.set(1, drop.len, 1);
      _dummy.updateMatrix();
      this.weatherInstanced.setMatrixAt(i, _dummy.matrix);
    }
    this.weatherInstanced.instanceMatrix.needsUpdate = true;
    this.scene.add(this.weatherInstanced);

    // Warm Volumetric Sunlight Rays slanting diagonally between skyscrapers (hidden by default to prevent camera glare)
    this.sunRaysGroup = buildVolumetricSunRaysGroup();
    this.sunRaysGroup.visible = false;
    this.scene.add(this.sunRaysGroup);

    // Pooled Rising Road Manhole Steam Wisps (lightweight additive puffs)
    const steamGeo = new THREE.PlaneGeometry(1.1, 1.1);
    const steamMat = new THREE.MeshBasicMaterial({
      map: this.textures.celestialGlow,
      color: 0xe2f1ff,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.steamInstanced = new THREE.InstancedMesh(steamGeo, steamMat, STEAM_POOL_SIZE);
    this.steamInstanced.frustumCulled = false;
    for (let i = 0; i < STEAM_POOL_SIZE; i++) {
      this.steamWisps.push({
        active: false,
        life: 0,
        maxLife: 1.4,
        x: 0,
        y: -40,
        z: 0,
        vx: 0,
        vy: 0,
        scale: 0.001,
      });
      _dummy.position.set(0, -40, 0);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      this.steamInstanced.setMatrixAt(i, _dummy.matrix);
    }
    this.steamInstanced.instanceMatrix.needsUpdate = true;
    this.scene.add(this.steamInstanced);

    // Realistic Peripheral Side-of-Camera Air / Wind Streaks InstancedMesh (visible while running, stronger at high speed & boosts)
    const streakGeo = new THREE.BoxGeometry(0.022, 0.012, 1.0);
    this.speedStreakMat = new THREE.MeshBasicMaterial({
      color: 0xe6f4ff,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.speedStreakInstanced = new THREE.InstancedMesh(
      streakGeo,
      this.speedStreakMat,
      SPEED_STREAK_COUNT,
    );
    this.speedStreakInstanced.frustumCulled = false;
    this.speedStreakInstanced.visible = false;
    for (let i = 0; i < SPEED_STREAK_COUNT; i++) {
      // Cluster streaks strictly on the outer LEFT and RIGHT peripheral flanks (never dead center)
      const side = i % 2 === 0 ? 1 : -1;
      const band = ((i >> 1) % 13) / 12; // 0..1 vertical distribution along side edges
      const sideAngle = side === 1 ? (band - 0.5) * 1.15 : Math.PI + (band - 0.5) * 1.15;
      this.speedStreaks.push({
        angle: sideAngle,
        radius: 2.35 + (i % 5) * 0.58,
        zOff: -1.5 - ((i * 1.47) % 24),
        speedMul: 0.92 + (i % 5) * 0.19,
        len: 1.55 + (i % 4) * 0.72,
      });
    }
    this.scene.add(this.speedStreakInstanced);

    // Max-Speed Neon Afterburner Particle Ribbon System (emits glowing neon trails behind player at top speed)
    const abGeo = new THREE.BoxGeometry(0.06, 0.06, 1.35);
    const abMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    this.afterburnerInstanced = new THREE.InstancedMesh(abGeo, abMat, AFTERBURNER_POOL_SIZE);
    this.afterburnerInstanced.frustumCulled = false;
    for (let i = 0; i < AFTERBURNER_POOL_SIZE; i++) {
      this.afterburnerParticles.push({
        active: false,
        life: 0,
        maxLife: 0.35,
        x: 0,
        y: -80,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        length: 1,
        thickness: 1,
        r: 0,
        g: 0.95,
        b: 1,
      });
      _dummy.position.set(0, -80, 0);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      this.afterburnerInstanced.setMatrixAt(i, _dummy.matrix);
      this.afterburnerInstanced.setColorAt(i, _color.setHex(0x00f5ff));
    }
    this.afterburnerInstanced.instanceMatrix.needsUpdate = true;
    if (this.afterburnerInstanced.instanceColor) {
      this.afterburnerInstanced.instanceColor.needsUpdate = true;
    }
    this.scene.add(this.afterburnerInstanced);

    // Pooled Additive Death Blast Particle System + Expanding Plasma Shockwave Ring
    const blastGeo = new THREE.OctahedronGeometry(0.18, 0);
    const blastMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.94,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    this.deathBlastInstanced = new THREE.InstancedMesh(blastGeo, blastMat, DEATH_BLAST_POOL_SIZE);
    this.deathBlastInstanced.frustumCulled = false;
    for (let i = 0; i < DEATH_BLAST_POOL_SIZE; i++) {
      this.deathBlastParticles.push({
        active: false,
        life: 0,
        maxLife: 0.55,
        x: 0,
        y: -90,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        scale: 0.001,
        r: 1,
        g: 0.2,
        b: 0.4,
      });
      _dummy.position.set(0, -90, 0);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      this.deathBlastInstanced.setMatrixAt(i, _dummy.matrix);
      this.deathBlastInstanced.setColorAt(i, _color.setHex(0xff2a6d));
    }
    this.deathBlastInstanced.instanceMatrix.needsUpdate = true;
    if (this.deathBlastInstanced.instanceColor) {
      this.deathBlastInstanced.instanceColor.needsUpdate = true;
    }
    this.scene.add(this.deathBlastInstanced);

    const ringGeo = new THREE.TorusGeometry(1.0, 0.075, 10, 36);
    this.deathShockwaveMat = new THREE.MeshBasicMaterial({
      color: 0xff2a6d,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    this.deathShockwaveRing = new THREE.Mesh(ringGeo, this.deathShockwaveMat);
    this.deathShockwaveRing.visible = false;
    this.deathShockwaveRing.frustumCulled = false;
    this.scene.add(this.deathShockwaveRing);

    // Pooled InstancedMesh Sparking 'Scrap Metal' Debris Particle System (angular metallic shards + incandescent sparks)
    const scrapGeo = new THREE.BoxGeometry(0.06, 0.024, 0.24);
    const scrapMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    this.scrapInstanced = new THREE.InstancedMesh(scrapGeo, scrapMat, SCRAP_POOL_SIZE);
    this.scrapInstanced.frustumCulled = false;
    for (let i = 0; i < SCRAP_POOL_SIZE; i++) {
      this.scrapParticles.push({
        active: false,
        life: 0,
        maxLife: 0.45,
        x: 0,
        y: -90,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0,
        rz: 0,
        vrx: 0,
        vry: 0,
        vrz: 0,
        scaleX: 1,
        scaleY: 1,
        scaleZ: 1,
        isHotSpark: true,
      });
      _dummy.position.set(0, -90, 0);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      this.scrapInstanced.setMatrixAt(i, _dummy.matrix);
      this.scrapInstanced.setColorAt(i, _color.setHex(0xffb703));
    }
    this.scrapInstanced.instanceMatrix.needsUpdate = true;
    if (this.scrapInstanced.instanceColor) {
      this.scrapInstanced.instanceColor.needsUpdate = true;
    }
    this.scene.add(this.scrapInstanced);

    // Dedicated HDR Additive Coin Collection Starburst Particle System (zero GC, blooms via UnrealBloomPass)
    const coinBurstGeo = new THREE.OctahedronGeometry(0.11, 0);
    const coinBurstMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    this.coinBurstInstanced = new THREE.InstancedMesh(
      coinBurstGeo,
      coinBurstMat,
      COIN_BURST_POOL_SIZE,
    );
    this.coinBurstInstanced.frustumCulled = false;
    for (let i = 0; i < COIN_BURST_POOL_SIZE; i++) {
      this.coinBurstParticles.push({
        active: false,
        life: 0,
        maxLife: 0.36,
        x: 0,
        y: -90,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        spin: 8,
        scale: 0.001,
        r: 1.4,
        g: 1.15,
        b: 0.25,
      });
      _dummy.position.set(0, -90, 0);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      this.coinBurstInstanced.setMatrixAt(i, _dummy.matrix);
      this.coinBurstInstanced.setColorAt(i, _color.setRGB(1.4, 1.12, 0.22));
    }
    this.coinBurstInstanced.instanceMatrix.needsUpdate = true;
    if (this.coinBurstInstanced.instanceColor) {
      this.coinBurstInstanced.instanceColor.needsUpdate = true;
    }
    this.scene.add(this.coinBurstInstanced);

    // Dedicated Twin-Nozzle Hoverboard Thruster Plasma Trail Particle System (HDR additive wake)
    const hoverTrailGeo = new THREE.BoxGeometry(0.07, 0.042, 0.44);
    const hoverTrailMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    this.hoverTrailInstanced = new THREE.InstancedMesh(
      hoverTrailGeo,
      hoverTrailMat,
      HOVER_TRAIL_POOL_SIZE,
    );
    this.hoverTrailInstanced.frustumCulled = false;
    for (let i = 0; i < HOVER_TRAIL_POOL_SIZE; i++) {
      this.hoverTrailParticles.push({
        active: false,
        life: 0,
        maxLife: 0.32,
        x: 0,
        y: -90,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        width: 1,
        length: 1,
        r: 0.1,
        g: 1.3,
        b: 1.5,
      });
      _dummy.position.set(0, -90, 0);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      this.hoverTrailInstanced.setMatrixAt(i, _dummy.matrix);
      this.hoverTrailInstanced.setColorAt(i, _color.setRGB(0.1, 1.3, 1.5));
    }
    this.hoverTrailInstanced.instanceMatrix.needsUpdate = true;
    if (this.hoverTrailInstanced.instanceColor) {
      this.hoverTrailInstanced.instanceColor.needsUpdate = true;
    }
    this.scene.add(this.hoverTrailInstanced);

    // Instanced 3D Gold Coin Rendering (3 total draw calls for up to 120 coins instead of ~180 individual meshes)
    const coinDiscFlatGeo = this.assets.coinDiscGeo.clone();
    coinDiscFlatGeo.rotateX(Math.PI / 2);
    const coinShadowFlatGeo = this.assets.shadowGeo.clone();
    coinShadowFlatGeo.rotateX(-Math.PI / 2);
    this.coinMetalInstanced = new THREE.InstancedMesh(
      this.assets.coinMetalGeo,
      this.assets.coinRimMat,
      MAX_COIN_INSTANCES,
    );
    this.coinDiscInstanced = new THREE.InstancedMesh(
      coinDiscFlatGeo,
      this.assets.coinCoreMat,
      MAX_COIN_INSTANCES,
    );
    this.coinShadowInstanced = new THREE.InstancedMesh(
      coinShadowFlatGeo,
      this.assets.shadowMat,
      MAX_COIN_INSTANCES,
    );
    this.coinMetalInstanced.frustumCulled = false;
    this.coinDiscInstanced.frustumCulled = false;
    this.coinShadowInstanced.frustumCulled = false;
    this.coinMetalInstanced.count = 0;
    this.coinDiscInstanced.count = 0;
    this.coinShadowInstanced.count = 0;
    this.coinShadowInstanced.visible = !this.isMobileDevice;
    this.scene.add(this.coinMetalInstanced, this.coinDiscInstanced, this.coinShadowInstanced);

    // Pre-warm reusable obstacle, power-up & overhead tactical drone laser beam pools before initial render
    this.prewarmEntityPools();
    this.initDroneLaserPool();

    // Zero-overhead native backbuffer rendering: skip heavy startup HalfFloat MSAA + 10-pass UnrealBloom
    // offscreen targets to save ~50 MB VRAM and keep desktop + Android APK locked at silky 60 FPS.
    // Pooled shaders are compiled once asynchronously/safely before gameplay starts.
    if (!this.isSoftwareGl) {
      this.compilePooledShadersOnce();
    }
    this.syncWorldMeshes(0, 0.016);
    this.updateDistrictAndWeather(0.016, 86, 0, 0);
    this.renderer.render(this.scene, this.camera);
    this.handsGlbPromise = this.initHandsGlbWorld();
    this.hoverboardGlbPromise = this.initHoverboardGlbWorld();
    this.carGlbPromise = this.initCarGlbWorld();
    this.flyDroneGlbPromise = this.initFlyDroneGlbWorld();
    this.busGlbPromise = this.initBusGlbWorld();
    this.flyingCarGlbPromise = this.initFlyingCarGlbWorld();
    this.bridgeTrainGlbPromise = this.initBridgeTrainGlbWorld();
    this.trainCrossingGlbPromise = this.initTrainCrossingGlbWorld();
    this.cityGlbPromise = this.initCityGlbWorld();
  }

  private setProceduralCityVisible(visible: boolean): void {
    for (let i = 0; i < this.trackSegments.length; i++) {
      this.trackSegments[i].visible = visible;
    }
    if (this.mountainWaterfallRig) {
      this.mountainWaterfallRig.group.visible = visible;
    }
  }

  private activateProceduralCityFallback(): void {
    if (!this.cityGlbFallbackBuilt) {
      this.cityGlbFallbackBuilt = true;
      this.trackGenerator.reset(this.getCurrentRefZ());
      this.trackSegments = this.trackGenerator.getActiveSegments();
      if (!this.mountainWaterfallRig) {
        this.mountainWaterfallRig = buildHorizonMountainWaterfallGroup(
          this.renderer.capabilities.getMaxAnisotropy(),
          this.isMobileDevice && this.graphicsQuality === 'low',
          mountainWaterfallHorizonUrl,
        );
        this.mountainWaterfallRig.group.position.set(0, 0, this.getCurrentRefZ() - 168);
        this.scene.add(this.mountainWaterfallRig.group);
      }
    }
    if (this.groundPlane) {
      this.groundPlane.position.y = -0.02;
    }
    this.setProceduralCityVisible(true);
  }

  private getCurrentRefZ(): number {
    return this.gameState === 'intro' ||
      this.gameState === 'loading' ||
      this.gameState === 'title' ||
      this.gameState === 'splash' ||
      this.gameState === 'matchmaking'
      ? this.titleTourZ
      : this.world.player.z;
  }

  private syncCityGlbTiles(refZ: number): void {
    if (!this.cityGlbRig || !this.cityGlbActive) return;
    const tileLen = Math.max(10, this.cityGlbRig.tileWorldLength);
    const currentTile = Math.max(0, Math.floor((this.cityGlbRig.corridorWorldMaxZ - refZ) / tileLen));
    const currentTileMaxZ = this.cityGlbRig.corridorWorldMaxZ - currentTile * tileLen;
    const currentTileMinZ = currentTileMaxZ - tileLen;
    const enteredTileDist = currentTileMaxZ - refZ;
    const remainingTileDist = refZ - currentTileMinZ;
    // Smart sliding tile window: renders 2 tiles instead of 4 for ~50% fewer draw calls & vertices with zero pop-in
    const lookBehind = enteredTileDist < 14 ? 1 : 0;
    const lookAhead = this.isSoftwareGl
      ? remainingTileDist < 90
        ? 1
        : 0
      : this.isMobileDevice
        ? remainingTileDist < 95
          ? 1
          : 0
        : remainingTileDist < 120
          ? 1
          : 0;
    const desired = computeCityTileIndices(
      refZ,
      this.cityGlbRig.tileWorldLength,
      this.cityGlbRig.corridorWorldMaxZ,
      lookAhead,
      lookBehind,
    );
    const desiredSet = new Set(desired);

    for (const [idx, group] of this.cityGlbTiles.entries()) {
      if (!desiredSet.has(idx)) {
        this.scene.remove(group);
        this.cityGlbTiles.delete(idx);
        this.tileBridgeTrains.delete(idx);
      }
    }
    for (const [idx, overlayGroup] of this.cityThreeLaneRoadTiles.entries()) {
      if (!desiredSet.has(idx)) {
        this.scene.remove(overlayGroup);
        this.cityThreeLaneRoadTiles.delete(idx);
      }
    }
    for (const [idx, propGroup] of this.cityStreetPropsTiles.entries()) {
      if (!desiredSet.has(idx)) {
        this.scene.remove(propGroup);
        this.cityStreetPropsTiles.delete(idx);
      }
    }

    for (let i = 0; i < desired.length; i++) {
      const idx = desired[i];
      if (!this.cityGlbTiles.has(idx)) {
        const tile = this.cityGlbRig.createTileInstance(idx);
        this.scene.add(tile);
        this.cityGlbTiles.set(idx, tile);
        this.attachBridgeTrainsToTile(idx, tile);
      }
      if (this.cityThreeLaneRoadOverlay && !this.cityThreeLaneRoadTiles.has(idx)) {
        const overlay = this.cityThreeLaneRoadOverlay.createTileOverlay(idx);
        this.scene.add(overlay);
        this.cityThreeLaneRoadTiles.set(idx, overlay);
      }
      if (this.cityStreetPropsRig && !this.cityStreetPropsTiles.has(idx)) {
        const propsGroup = this.cityStreetPropsRig.createTileProps(idx);
        this.scene.add(propsGroup);
        this.cityStreetPropsTiles.set(idx, propsGroup);
      }
    }

    this.cityGlbRig.startCapGroup.visible = refZ > -85;
    if (this.cityThreeLaneRoadOverlay) {
      this.cityThreeLaneRoadOverlay.startCapGroup.visible = refZ > -85;
    }
    if (this.cityStreetPropsRig) {
      this.cityStreetPropsRig.startCapGroup.visible = refZ > -85;
    }
  }

  private async preuploadCityRigTexturesAndCompile(rig: CityGlbRig): Promise<void> {
    if (this.isSoftwareGl) {
      this.cityGlbProgress = 0.98;
      return;
    }
    const batchSize = this.isMobileDevice ? 2 : 4;
    const textures = rig.textures;
    for (let i = 0; i < textures.length; i += batchSize) {
      if (this.disposed || this.webglContextLost) return;
      const end = Math.min(textures.length, i + batchSize);
      for (let j = i; j < end; j++) {
        try {
          this.renderer.initTexture(textures[j]);
        } catch {
          // Non-fatal if GPU driver defers individual texture upload
        }
      }
      const uploadRatio = textures.length > 0 ? end / textures.length : 1;
      this.cityGlbProgress = 0.88 + uploadRatio * 0.09;
      this.cityGlbStageLabel = `UPLOADING CITY TEXTURES (${Math.round(uploadRatio * 100)}%)`;
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }

    if (this.disposed || this.webglContextLost) return;
    this.cityGlbStageLabel = 'COMPILING 3D CITY SHADERS...';
    this.cityGlbProgress = 0.98;
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    if (!this.disposed && !this.webglContextLost && !this.isSoftwareGl) {
      try {
        this.renderer.compile(this.scene, this.camera);
      } catch {
        // Fallback: shaders compile naturally on first frame
      }
    }
  }

  private async initCityGlbWorld(): Promise<void> {
    this.cityGlbLoading = true;
    this.cityGlbProgress = 0;
    this.cityGlbStageLabel = 'DOWNLOADING NEW 3D CITY...';
    const maxAttempts = 3;
    let lastError: unknown = null;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      if (this.disposed) return;
      try {
        const allowShadows =
          !this.isSoftwareGl && !this.isMobileDevice && this.graphicsQuality !== 'low';
        const rig = await loadCityGlbRig({
          maxAnisotropy: Math.min(16, Math.max(1, this.effectiveAnisotropy)),
          castShadow: false,
          receiveShadow: allowShadows,
          isSoftwareGl: this.isSoftwareGl,
          onProgress: (frac, stageLabel) => {
            this.cityGlbProgress = Math.min(0.88, frac);
            if (stageLabel) {
              this.cityGlbStageLabel = stageLabel;
            }
          },
        });
        if (this.disposed) {
          rig.dispose();
          return;
        }

        this.cityGlbRig = rig;
        this.cityGlbActive = true;
        this.cityGlbFailed = false;
        if (this.dirLight) {
          this.dirLight.castShadow = false;
        }
        if (this.renderer) {
          this.renderer.shadowMap.enabled = false;
          this.renderer.shadowMap.needsUpdate = false;
        }
        this.setProceduralCityVisible(false);
        if (this.groundPlane) {
          this.groundPlane.position.y = -0.45;
        }

        // Mount unified 3-lane highway road overlay (no yellow center line; player runs straight down X = 0)
        if (!this.cityThreeLaneRoadOverlay) {
          this.cityThreeLaneRoadOverlay = buildCityThreeLaneRoadOverlay({
            roadAlbedo: this.textures.roadAlbedo,
            roadBump: this.textures.roadBump,
            roadRoughness: this.textures.roadRoughness,
            sidewalkAlbedo: this.textures.sidewalkAlbedo,
            sidewalkBump: this.textures.sidewalkBump,
            receiveShadow: allowShadows,
          });
        }
        rig.roadMaterials.push(...this.cityThreeLaneRoadOverlay.roadMaterials);
        this.scene.add(this.cityThreeLaneRoadOverlay.startCapGroup);

        if (!this.cityStreetPropsRig) {
          this.cityStreetPropsRig = buildCityStreetPropsRig({
            castShadow: false,
            receiveShadow: allowShadows,
            maxAnisotropy: this.isMobileDevice || this.isSoftwareGl ? 4 : 8,
            compactTextures: this.isMobileDevice || this.isSoftwareGl,
            crossStreetBands: rig.crossStreetBands,
          });
          console.info(
            `[StreetProps] Mounted urban props (${this.cityStreetPropsRig.summary.lampCount} lamps, ${this.cityStreetPropsRig.summary.trafficSignalCount} red signals, ${this.cityStreetPropsRig.summary.cafeTableCount} cafe tables, ${this.cityStreetPropsRig.summary.benchCount} benches, ${this.cityStreetPropsRig.summary.transitTotemCount} transit totems)`,
          );
        }
        this.scene.add(this.cityStreetPropsRig.startCapGroup);

        this.scene.add(rig.startCapGroup);
        if (rig.skylineGroup.children.length > 0) {
          this.scene.add(rig.skylineGroup);
        }

        const refZ = this.getCurrentRefZ();
        this.syncCityGlbTiles(refZ);
        updateCityGlbAtmosphere(
          this.cityGlbRig,
          this.currentActiveWeather,
          this.currentActiveTimeOfDay,
          1.0,
        );
        updateStreetPropsAtmosphere(
          this.cityStreetPropsRig,
          this.currentActiveWeather,
          this.currentActiveTimeOfDay,
          1.0,
        );

        await this.preuploadCityRigTexturesAndCompile(rig);
        if (this.disposed) return;

        this.cityGlbLoading = false;
        this.cityGlbProgress = 1;
        this.cityGlbStageLabel = 'NEW 3D CITY READY';
        if (this.renderLoopActive && this.renderer && this.scene && this.camera && !this.webglContextLost && !this.isSoftwareGl) {
          this.renderer.render(this.scene, this.camera);
        }
        console.info(
          `[CityGLB] Loaded endless city (${rig.meshCount} source meshes, ${rig.textureCount} textures)`,
        );
        return;
      } catch (err) {
        lastError = err;
        console.warn(`[CityGLB] Load attempt ${attempt + 1}/${maxAttempts} failed:`, err);
        if (attempt < maxAttempts - 1 && !this.disposed) {
          await new Promise((resolve) => setTimeout(resolve, 900 * (attempt + 1)));
        }
      }
    }

    if (this.disposed) return;
    this.cityGlbLoading = false;
    this.cityGlbFailed = true;
    this.cityGlbActive = false;
    this.activateProceduralCityFallback();
    console.warn('[CityGLB] All attempts failed, falling back to procedural city:', lastError);
  }

  private async initCarGlbWorld(): Promise<void> {
    this.carGlbLoading = true;
    this.carGlbFailed = false;
    this.carGlbProgress = 0;
    this.carGlbStageLabel = 'LOADING 3D CARS...';
    const maxAttempts = 2;
    let lastError: unknown = null;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      if (this.disposed) return;
      try {
        const rig = await loadCarGlbRig({
          maxAnisotropy: Math.min(16, Math.max(1, this.effectiveAnisotropy)),
          isSoftwareGl: this.isSoftwareGl,
          castShadow: false,
          receiveShadow: false,
        });
        if (this.disposed) {
          rig.dispose();
          return;
        }

        this.carGlbProgress = 0.65;
        this.carGlbStageLabel = 'PREPARING 3D CAR TEXTURES...';
        if (!this.webglContextLost && !this.isSoftwareGl) {
          const batchSize = this.isMobileDevice ? 2 : 4;
          for (let i = 0; i < rig.textures.length; i += batchSize) {
            if (this.disposed || this.webglContextLost) break;
            const end = Math.min(rig.textures.length, i + batchSize);
            for (let j = i; j < end; j++) {
              try {
                this.renderer.initTexture(rig.textures[j]);
              } catch {
                // Non-fatal deferred upload
              }
            }
            this.carGlbProgress = 0.65 + (end / Math.max(1, rig.textures.length)) * 0.3;
            await new Promise<void>((resolve) => setTimeout(resolve, 0));
          }
        }
        if (this.disposed) {
          rig.dispose();
          return;
        }

        this.carGlbRig = rig;

        // Flush old procedural car pool and repopulate with downloaded GLB sedan instances
        const oldPool = this.freeObstaclePool.car;
        for (let i = 0; i < oldPool.length; i++) {
          this.scene.remove(oldPool[i]);
        }
        oldPool.length = 0;
        for (let i = 0; i < 14; i++) {
          const glbCar = rig.createCarInstance(i, this.assets);
          glbCar.visible = false;
          this.scene.add(glbCar);
          oldPool.push(glbCar);
        }
        if (this.shadersCompiledOnce && !this.isSoftwareGl && !this.webglContextLost) {
          this.precompilePoolVariants(oldPool);
        }

        // Upgrade any currently active car obstacles (e.g. if ?autostart=1 ran before download finished)
        for (const [id, mesh] of this.obstacleMeshes.entries()) {
          if (this.obstacleMeshTypes.get(id) === 'car' && !mesh.userData.isGlbCar) {
            const replacement = rig.createCarInstance(id + this.nextPoolVariant++, this.assets);
            replacement.position.copy(mesh.position);
            replacement.rotation.copy(mesh.rotation);
            replacement.scale.copy(mesh.scale);
            replacement.visible = mesh.visible;
            this.scene.remove(mesh);
            this.scene.add(replacement);
            this.obstacleMeshes.set(id, replacement);
          }
        }

        this.carGlbLoading = false;
        this.carGlbFailed = false;
        this.carGlbProgress = 1;
        this.carGlbStageLabel = '3D CARS READY';
        this.lastVehicleReflectionTod = null;
        this.syncVehicleGlbNightReflections(this.currentActiveTimeOfDay);
        if (this.renderLoopActive && this.renderer && this.scene && this.camera && !this.webglContextLost && !this.isSoftwareGl) {
          this.renderer.render(this.scene, this.camera);
        }
        console.info(
          `[CarGLB] Loaded cars.glb (${rig.meshCount} meshes, ${rig.textureCount} textures, ${rig.paintVariants.length} color clones)`,
        );
        return;
      } catch (err) {
        lastError = err;
        console.warn(`[CarGLB] Load attempt ${attempt + 1}/${maxAttempts} failed:`, err);
        if (attempt < maxAttempts - 1 && !this.disposed) {
          await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
        }
      }
    }

    if (this.disposed) return;
    this.carGlbLoading = false;
    this.carGlbFailed = true;
    console.warn('[CarGLB] Falling back to built-in car mesh:', lastError);
  }

  private async initBusGlbWorld(): Promise<void> {
    this.busGlbLoading = true;
    this.busGlbFailed = false;
    this.busGlbProgress = 0;
    this.busGlbStageLabel = 'LOADING 3D BUS...';
    const maxAttempts = 2;
    let lastError: unknown = null;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      if (this.disposed) return;
      try {
        const rig = await loadBusGlbRig({
          maxAnisotropy: Math.min(16, Math.max(1, this.effectiveAnisotropy)),
          isSoftwareGl: this.isSoftwareGl,
          castShadow: false,
          receiveShadow: false,
        });
        if (this.disposed) {
          rig.dispose();
          return;
        }

        this.busGlbProgress = 0.65;
        this.busGlbStageLabel = 'PREPARING 3D BUS TEXTURES...';
        if (!this.webglContextLost && !this.isSoftwareGl) {
          const batchSize = this.isMobileDevice ? 4 : 8;
          for (let i = 0; i < rig.textures.length; i += batchSize) {
            if (this.disposed || this.webglContextLost) break;
            const end = Math.min(rig.textures.length, i + batchSize);
            for (let j = i; j < end; j++) {
              try {
                this.renderer.initTexture(rig.textures[j]);
              } catch {
                // Non-fatal deferred upload
              }
            }
            this.busGlbProgress = 0.65 + (end / Math.max(1, rig.textures.length)) * 0.3;
            await new Promise<void>((resolve) => setTimeout(resolve, 0));
          }
        }
        if (this.disposed) {
          rig.dispose();
          return;
        }

        this.busGlbRig = rig;

        // Flush old bus pool and repopulate with downloaded GLB transit bus instances
        const oldPool = this.freeObstaclePool.train;
        for (let i = 0; i < oldPool.length; i++) {
          this.scene.remove(oldPool[i]);
        }
        oldPool.length = 0;
        for (let i = 0; i < 8; i++) {
          const glbBus = rig.createBusInstance(i, this.assets);
          glbBus.visible = false;
          this.scene.add(glbBus);
          oldPool.push(glbBus);
        }
        if (this.shadersCompiledOnce && !this.isSoftwareGl && !this.webglContextLost) {
          this.precompilePoolVariants(oldPool);
        }

        // Upgrade any currently active bus obstacles (e.g. if ?autostart=1 ran before download finished)
        for (const [id, mesh] of this.obstacleMeshes.entries()) {
          if (this.obstacleMeshTypes.get(id) === 'train' && !mesh.userData.isGlbBus) {
            const replacement = rig.createBusInstance(id, this.assets);
            replacement.position.copy(mesh.position);
            replacement.rotation.copy(mesh.rotation);
            replacement.scale.copy(mesh.scale);
            replacement.visible = mesh.visible;
            this.scene.remove(mesh);
            this.scene.add(replacement);
            this.obstacleMeshes.set(id, replacement);
          }
        }

        this.busGlbLoading = false;
        this.busGlbFailed = false;
        this.busGlbProgress = 1;
        this.busGlbStageLabel = '3D BUS READY';
        this.lastVehicleReflectionTod = null;
        this.syncVehicleGlbNightReflections(this.currentActiveTimeOfDay);
        if (this.renderLoopActive && this.renderer && this.scene && this.camera && !this.webglContextLost && !this.isSoftwareGl) {
          this.renderer.render(this.scene, this.camera);
        }
        console.info(
          `[BusGLB] Loaded bus.glb (${rig.meshCount} meshes, ${rig.textureCount} textures, ${rig.paintVariants.length} color clones)`,
        );
        return;
      } catch (err) {
        lastError = err;
        console.warn(`[BusGLB] Load attempt ${attempt + 1}/${maxAttempts} failed:`, err);
        if (attempt < maxAttempts - 1 && !this.disposed) {
          await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
        }
      }
    }

    if (this.disposed) return;
    this.busGlbLoading = false;
    this.busGlbFailed = true;
    console.warn('[BusGLB] Falling back to built-in vehicle mesh:', lastError);
  }

  private async initFlyingCarGlbWorld(): Promise<void> {
    const maxAttempts = 3;
    let lastError: unknown = null;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      if (this.disposed) return;
      try {
        const maxAniso = this.renderer?.capabilities?.getMaxAnisotropy?.() ?? 8;
        const rig = await loadFlyingCarGlbRig({
          maxAnisotropy: this.isSoftwareGl ? 1 : this.isMobileDevice ? Math.min(8, maxAniso) : Math.min(16, maxAniso),
        });
        if (this.disposed) {
          rig.dispose();
          return;
        }
        this.flyingCarGlbRig = rig;

        if (this.aerialTrafficGroup) {
          this.scene.remove(this.aerialTrafficGroup);
        }
        const group = new THREE.Group();
        group.name = 'aerialFlyingCarTraffic';
        const cloneCount = this.isSoftwareGl ? 4 : this.isMobileDevice ? 4 : 6;
        const slots = buildAerialTrafficSlots(cloneCount);
        const refZ = this.getCurrentRefZ();

        this.aerialFlyingCars = slots.map((slot) => {
          const { group: carGroup, rotorGroups } = rig.createFlyingCarClone(slot.variantIndex);
          carGroup.position.set(slot.laneX, slot.altitudeY, refZ + slot.zOffset);
          carGroup.rotation.y = slot.direction === 1 ? 0 : Math.PI;
          group.add(carGroup);
          return {
            group: carGroup,
            slot,
            rotorGroups,
            baseZ: slot.zOffset,
          };
        });

        this.aerialTrafficGroup = group;
        this.scene.add(group);
        this.lastVehicleReflectionTod = null;
        this.syncVehicleGlbNightReflections(this.currentActiveTimeOfDay);
        console.info(
          `[FlyingCarGLB] Loaded flying_car.glb (${rig.meshCount} meshes, ${rig.paintVariants.length} color clones, ${this.aerialFlyingCars.length} active in sky lanes)`,
        );
        return;
      } catch (err) {
        lastError = err;
        console.warn(`[FlyingCarGLB] Load attempt ${attempt + 1}/${maxAttempts} failed:`, err);
        if (attempt < maxAttempts - 1 && !this.disposed) {
          await new Promise((resolve) => setTimeout(resolve, 650 * (attempt + 1)));
        }
      }
    }
    console.warn('[FlyingCarGLB] Failed to load flying_car.glb:', lastError);
  }

  private updateAerialFlyingCars(refZ: number, timeSec: number, dt: number): void {
    const cars = this.aerialFlyingCars;
    if (cars.length === 0) return;
    const minRelZ = -295;
    const maxRelZ = 22;
    const span = maxRelZ - minRelZ;
    const stepDt = Math.min(0.08, Math.max(0, dt));
    const rotorSpin = stepDt * 18.0;

    for (let i = 0; i < cars.length; i++) {
      const state = cars[i];
      const { slot, group, rotorGroups } = state;
      let relZ = state.baseZ + slot.direction * slot.speed * stepDt;
      if (relZ > maxRelZ) {
        relZ -= span;
      } else if (relZ < minRelZ) {
        relZ += span;
      }
      state.baseZ = relZ;

      const phase = timeSec * 1.35 + slot.bobPhase;
      const bob = Math.sin(phase) * 0.22;
      const bank = Math.sin(timeSec * 0.68 + slot.bobPhase) * slot.bankAmp;
      const pitch = Math.cos(phase) * 0.018;
      // Ensure every flying car stays strictly above the upper elevated train bridge deck & train roof
      const safeY = Math.max(19.0, slot.altitudeY + bob);
      group.position.set(slot.laneX, safeY, refZ + relZ);
      group.rotation.y = slot.direction === 1 ? 0 : Math.PI;
      group.rotation.x = slot.direction === 1 ? pitch : -pitch;
      group.rotation.z = bank;

      for (let r = 0; r < rotorGroups.length; r++) {
        rotorGroups[r].rotation.y += rotorSpin;
      }
    }
  }

  private async initFlyDroneGlbWorld(): Promise<void> {
    const maxAttempts = 3;
    let lastError: unknown = null;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      if (this.disposed) return;
      try {
        const maxAniso = this.renderer?.capabilities?.getMaxAnisotropy?.() ?? 8;
        const rig = await loadFlyDroneGlbRig({
          maxAnisotropy: this.isSoftwareGl ? 1 : this.isMobileDevice ? Math.min(8, maxAniso) : Math.min(16, maxAniso),
        });
        if (this.disposed) {
          rig.dispose();
          return;
        }
        this.flyDroneGlbRig = rig;

        // Mount overhead carried hexacopter drone directly inside camera space
        const carried = rig.createCarriedClone();
        this.carriedDroneClone = carried;
        this.carriedDronePivot.clear();
        this.carriedDronePivot.add(carried.group);
        this.carriedDronePivot.visible = false;

        // Upgrade pooled & active 'drone' pickup meshes with real Mantis H6 GLB clones
        const oldPool = this.freePowerUpPool.drone;
        for (let i = 0; i < oldPool.length; i++) {
          this.scene.remove(oldPool[i]);
        }
        oldPool.length = 0;
        for (let i = 0; i < 2; i++) {
          const clone = rig.createPickupClone();
          clone.group.userData.isGlbFlyDronePickup = true;
          clone.group.userData.droneRotors = clone.rotors;
          clone.group.visible = false;
          this.scene.add(clone.group);
          oldPool.push(clone.group);
        }
        for (const [id, mesh] of this.powerUpMeshes.entries()) {
          if (this.powerUpMeshTypes.get(id) === 'drone' && !mesh.userData.isGlbFlyDronePickup) {
            const clone = rig.createPickupClone();
            clone.group.userData.isGlbFlyDronePickup = true;
            clone.group.userData.droneRotors = clone.rotors;
            clone.group.position.copy(mesh.position);
            clone.group.rotation.copy(mesh.rotation);
            clone.group.visible = mesh.visible;
            this.scene.remove(mesh);
            this.scene.add(clone.group);
            this.powerUpMeshes.set(id, clone.group);
          }
        }

        console.info(
          `[FlyDroneGLB] Loaded fly_drone.glb (${rig.meshCount} meshes, ${rig.rotorCount} rotors, ${rig.textureCount} textures)`,
        );
        return;
      } catch (err) {
        lastError = err;
        console.warn(`[FlyDroneGLB] Load attempt ${attempt + 1}/${maxAttempts} failed:`, err);
        if (attempt < maxAttempts - 1 && !this.disposed) {
          await new Promise((resolve) => setTimeout(resolve, 650 * (attempt + 1)));
        }
      }
    }
    console.warn('[FlyDroneGLB] Failed to load fly_drone.glb:', lastError);
  }

  private createSkyCarFallbackMesh(variantIndex: number): {
    group: THREE.Group;
    rotorGroups: THREE.Object3D[];
  } {
    const palette = [0xef4444, 0x38bdf8, 0xf59e0b, 0x10b981, 0xa855f7];
    const bodyHex = palette[Math.abs(variantIndex) % palette.length];
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({
      color: bodyHex,
      metalness: 0.65,
      roughness: 0.25,
      emissive: bodyHex,
      emissiveIntensity: 0.16,
    });
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.85, 4.4), bodyMat);
    group.add(hull);
    const canopyMat = new THREE.MeshStandardMaterial({
      color: 0x09111f,
      metalness: 0.4,
      roughness: 0.12,
    });
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.56, 2.2), canopyMat);
    canopy.position.set(0, 0.58, -0.15);
    group.add(canopy);
    const headMat = new THREE.MeshBasicMaterial({ color: 0xfff8dc });
    for (const sx of [-0.72, 0.72]) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.12), headMat);
      lamp.position.set(sx, 0.04, 2.22);
      group.add(lamp);
    }
    const rotorGroups: THREE.Object3D[] = [];
    const thrusterMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    for (const sx of [-1.25, 1.25]) {
      for (const sz of [-1.35, 1.35]) {
        const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.14, 12), thrusterMat);
        ring.position.set(sx, -0.1, sz);
        group.add(ring);
        rotorGroups.push(ring);
      }
    }
    return { group, rotorGroups };
  }

  private syncSkyCarMeshes(timeSec: number, dt: number): void {
    const skyCars = this.world.skyCars;
    this.activeSkyCarIds.clear();
    const stepDt = Math.min(0.08, Math.max(0, dt));
    const rotorSpin = stepDt * 24.0;

    for (let i = 0; i < skyCars.length; i++) {
      const sc = skyCars[i];
      if (sc.destroyed) continue;
      this.activeSkyCarIds.add(sc.id);
      let entry = this.skyCarMeshes.get(sc.id);
      if (!entry) {
        entry = this.flyingCarGlbRig
          ? this.flyingCarGlbRig.createFlyingCarClone(sc.variantIndex)
          : this.createSkyCarFallbackMesh(sc.variantIndex);
        entry.group.userData.isGlbSkyCar = Boolean(this.flyingCarGlbRig);
        this.scene.add(entry.group);
        this.skyCarMeshes.set(sc.id, entry);
      } else if (!entry.group.userData.isGlbSkyCar && this.flyingCarGlbRig) {
        // Hot-swap fallback chassis with real flying_car.glb once ready
        this.scene.remove(entry.group);
        entry = this.flyingCarGlbRig.createFlyingCarClone(sc.variantIndex);
        entry.group.userData.isGlbSkyCar = true;
        this.scene.add(entry.group);
        this.skyCarMeshes.set(sc.id, entry);
      }

      const bob = Math.sin(timeSec * 3.1 + sc.id * 1.4) * 0.18;
      entry.group.position.set(sc.x, sc.y + bob, sc.z);
      // Oncoming flying cars fly directly toward the player (+Z)
      entry.group.rotation.y = 0;
      entry.group.rotation.x = Math.cos(timeSec * 2.4 + sc.id) * 0.025;
      entry.group.rotation.z = Math.sin(timeSec * 1.9 + sc.id * 0.7) * 0.04;
      for (let r = 0; r < entry.rotorGroups.length; r++) {
        entry.rotorGroups[r].rotation.y += rotorSpin;
      }
    }

    for (const [id, entry] of this.skyCarMeshes.entries()) {
      if (!this.activeSkyCarIds.has(id)) {
        this.scene.remove(entry.group);
        this.skyCarMeshes.delete(id);
      }
    }
  }

  private async initTrainCrossingGlbWorld(): Promise<void> {
    const maxAttempts = 3;
    let lastError: unknown = null;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      if (this.disposed) return;
      try {
        const maxAniso = this.renderer?.capabilities?.getMaxAnisotropy?.() ?? 4;
        const rig = await loadTrainCrossingGlbRig({
          maxAnisotropy: this.isSoftwareGl ? 1 : this.isMobileDevice ? Math.min(4, maxAniso) : Math.min(6, maxAniso),
        });
        if (this.disposed) {
          rig.dispose();
          return;
        }
        this.trainCrossingGlbRig = rig;

        // Upgrade pooled & active cross_train obstacles with real batched FreightCar_PassThrough model
        const oldPool = this.freeObstaclePool.cross_train;
        for (let i = 0; i < oldPool.length; i++) {
          this.scene.remove(oldPool[i]);
        }
        oldPool.length = 0;
        for (let i = 0; i < 2; i++) {
          const inst = rig.createCrossingInstance();
          inst.visible = false;
          this.scene.add(inst);
          oldPool.push(inst);
        }
        for (const [id, mesh] of this.obstacleMeshes.entries()) {
          if (this.obstacleMeshTypes.get(id) === 'cross_train' && !mesh.userData.isGlbTrainCrossing) {
            const inst = rig.createCrossingInstance();
            inst.position.copy(mesh.position);
            inst.visible = mesh.visible;
            this.scene.remove(mesh);
            this.scene.add(inst);
            this.obstacleMeshes.set(id, inst);
          }
        }

        console.info(
          `[TrainCrossingGLB] Loaded train_crossing.glb (${rig.sourceMeshCount} source meshes -> ${rig.drawCallCount} draw calls, ${rig.textureCount} textures)`,
        );
        return;
      } catch (err) {
        lastError = err;
        console.warn(`[TrainCrossingGLB] Load attempt ${attempt + 1}/${maxAttempts} failed:`, err);
        if (attempt < maxAttempts - 1 && !this.disposed) {
          await new Promise((resolve) => setTimeout(resolve, 650 * (attempt + 1)));
        }
      }
    }
    console.warn('[TrainCrossingGLB] Falling back to procedural crossing train:', lastError);
  }

  private async initBridgeTrainGlbWorld(): Promise<void> {
    const maxAttempts = 3;
    let lastError: unknown = null;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      if (this.disposed) return;
      try {
        const allowShadows =
          !this.isSoftwareGl && !this.isMobileDevice && this.graphicsQuality !== 'low';
        const rig = await loadBridgeTrainGlbRig({
          maxAnisotropy: Math.min(8, Math.max(1, this.effectiveAnisotropy)),
          isSoftwareGl: this.isSoftwareGl,
          castShadow: false,
          receiveShadow: allowShadows,
        });
        if (this.disposed) {
          rig.dispose();
          return;
        }

        if (!this.webglContextLost && !this.isSoftwareGl) {
          const batchSize = this.isMobileDevice ? 4 : 8;
          for (let i = 0; i < rig.textures.length; i += batchSize) {
            if (this.disposed || this.webglContextLost) break;
            const end = Math.min(rig.textures.length, i + batchSize);
            for (let j = i; j < end; j++) {
              try {
                this.renderer.initTexture(rig.textures[j]);
              } catch {
                // Non-fatal deferred upload
              }
            }
            await new Promise<void>((resolve) => setTimeout(resolve, 0));
          }
        }
        if (this.disposed) {
          rig.dispose();
          return;
        }

        this.bridgeTrainGlbRig = rig;
        for (const [idx, tile] of this.cityGlbTiles.entries()) {
          this.attachBridgeTrainsToTile(idx, tile);
        }
        updateBridgeTrainAtmosphere(rig, this.currentActiveTimeOfDay, 1.0);
        this.updateBridgeTrains(this.lastSyncTimeSec);
        console.info(
          `[BridgeTrainGLB] Loaded city_bridge_train.glb (${rig.sourceMeshCount} source meshes -> ${rig.mergedDrawCalls} draw calls, 2 decks active)`,
        );
        return;
      } catch (err) {
        lastError = err;
        console.warn(`[BridgeTrainGLB] Load attempt ${attempt + 1}/${maxAttempts} failed:`, err);
        if (attempt < maxAttempts - 1 && !this.disposed) {
          await new Promise((resolve) => setTimeout(resolve, 650 * (attempt + 1)));
        }
      }
    }
    console.warn('[BridgeTrainGLB] Failed to load city_bridge_train.glb:', lastError);
  }

  private attachBridgeTrainsToTile(tileIndex: number, tile: THREE.Group): void {
    const rig = this.bridgeTrainGlbRig;
    if (!rig || this.tileBridgeTrains.has(tileIndex)) return;
    const trains: Array<{
      group: THREE.Group;
      track: ElevatedBridgeTrackSpec;
      baseY: number;
      phase: number;
    }> = [];

    for (let i = 0; i < ELEVATED_BRIDGE_TRACKS.length; i++) {
      const track = ELEVATED_BRIDGE_TRACKS[i];
      const trainGroup = rig.createTrainExpressInstance(track.deck);
      const baseY = computeBridgeTrainTrackY(track.railTopY, rig.scale);
      // Stagger phase per tile and deck so a train is reliably crossing in view when approaching each bridge
      const phase = (track.phaseOffset + tileIndex * 0.17) % 1;
      const startX = computeBridgeTrainCycleX(this.lastSyncTimeSec, track.speed, track.direction, phase);
      trainGroup.position.set(startX, baseY, track.trackCenterZ);
      tile.add(trainGroup);
      trains.push({ group: trainGroup, track, baseY, phase });
    }
    this.tileBridgeTrains.set(tileIndex, trains);
  }

  private updateBridgeTrains(timeSec: number): void {
    if (!this.bridgeTrainGlbRig || this.tileBridgeTrains.size === 0) return;
    for (const trains of this.tileBridgeTrains.values()) {
      for (let i = 0; i < trains.length; i++) {
        const t = trains[i];
        t.group.position.x = computeBridgeTrainCycleX(
          timeSec,
          t.track.speed,
          t.track.direction,
          t.phase,
        );
        t.group.position.y =
          t.baseY + Math.sin(timeSec * 14.0 + t.phase * Math.PI * 2) * 0.004;
      }
    }
  }

  private syncVehicleGlbNightReflections(timeOfDay: ActiveTimeOfDay): void {
    if (this.lastVehicleReflectionTod === timeOfDay) return;
    this.lastVehicleReflectionTod = timeOfDay;
    const mult = timeOfDay === 'night' ? 0.36 : timeOfDay === 'evening' ? 0.68 : 1.0;
    const apply = (mat: THREE.Material) => {
      if (mat instanceof THREE.MeshStandardMaterial) {
        const base =
          typeof mat.userData.baseEnvMapIntensity === 'number'
            ? mat.userData.baseEnvMapIntensity
            : mat.envMapIntensity || 1.0;
        if (typeof mat.userData.baseEnvMapIntensity !== 'number') {
          mat.userData.baseEnvMapIntensity = base;
        }
        mat.envMapIntensity = base * mult;
      }
    };
    if (this.carGlbRig) {
      for (const m of this.carGlbRig.materials) apply(m);
      for (const v of this.carGlbRig.paintVariants) {
        for (const m of v.materials) apply(m);
      }
    }
    if (this.busGlbRig) {
      for (const m of this.busGlbRig.materials) apply(m);
      for (const v of this.busGlbRig.paintVariants) {
        for (const m of v.materials) apply(m);
      }
    }
    if (this.flyingCarGlbRig) {
      for (const m of this.flyingCarGlbRig.materials) apply(m);
      for (const v of this.flyingCarGlbRig.paintVariants) {
        for (const m of v.bodyMaterials) apply(m);
        for (const m of v.accentMaterials) apply(m);
      }
    }
  }

  private async initHoverboardGlbWorld(): Promise<void> {
    this.hoverboardGlbLoading = true;
    this.hoverboardGlbFailed = false;
    this.hoverboardGlbProgress = 0;
    this.hoverboardGlbStageLabel = 'LOADING 3D HOVERBOARD...';
    const maxAttempts = 2;
    let lastError: unknown = null;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      if (this.disposed) return;
      try {
        const allowShadows =
          !this.isSoftwareGl && !this.isMobileDevice && this.graphicsQuality !== 'low';
        const rig = await loadHoverboardGlbRig({
          maxAnisotropy: Math.min(8, Math.max(1, this.effectiveAnisotropy)),
          isSoftwareGl: this.isSoftwareGl,
          castShadow: false,
          receiveShadow: allowShadows,
        });
        if (this.disposed) {
          rig.dispose();
          return;
        }

        this.hoverboardGlbProgress = 0.65;
        this.hoverboardGlbStageLabel = 'PREPARING 3D HOVERBOARD...';
        if (!this.webglContextLost && !this.isSoftwareGl) {
          const batchSize = this.isMobileDevice ? 4 : 8;
          for (let i = 0; i < rig.textures.length; i += batchSize) {
            if (this.disposed || this.webglContextLost) break;
            const end = Math.min(rig.textures.length, i + batchSize);
            for (let j = i; j < end; j++) {
              try {
                this.renderer.initTexture(rig.textures[j]);
              } catch {
                // Non-fatal deferred upload
              }
            }
            this.hoverboardGlbProgress = 0.65 + (end / Math.max(1, rig.textures.length)) * 0.3;
            await new Promise<void>((resolve) => setTimeout(resolve, 0));
          }
        }
        if (this.disposed) {
          rig.dispose();
          return;
        }

        this.hoverboardGlbRig = rig;

        // Swap placeholder with the new GLB hoverboard and apply current equipped skin
        const trailCfg = getTrailConfig(this.saveData.equippedTrail);
        const boardSkin = getBoardSkinConfig(this.saveData.equippedBoardSkin);
        const hb = rig.createPlayerHoverboard(trailCfg, boardSkin);
        const wasVisible = this.hoverboardMesh.visible;
        hb.group.position.copy(this.hoverboardMesh.position);
        hb.group.rotation.copy(this.hoverboardMesh.rotation);
        hb.group.visible = wasVisible;
        this.scene.remove(this.hoverboardMesh);
        this.hoverboardMesh = hb.group;
        this.hoverboardGlowMat = hb.glowMat;
        this.scene.add(this.hoverboardMesh);

        // Upgrade pooled & active hoverboard power-up pickup meshes with mini GLB clones
        const oldPickupPool = this.freePowerUpPool.hoverboard;
        for (let i = 0; i < oldPickupPool.length; i++) {
          this.scene.remove(oldPickupPool[i]);
        }
        oldPickupPool.length = 0;
        for (let i = 0; i < 4; i++) {
          const pickup = rig.createPickupInstance();
          pickup.visible = false;
          this.scene.add(pickup);
          oldPickupPool.push(pickup);
        }
        for (const [id, mesh] of this.powerUpMeshes.entries()) {
          if (this.powerUpMeshTypes.get(id) === 'hoverboard' && !mesh.userData.isGlbHoverboardPickup) {
            const pickup = rig.createPickupInstance();
            pickup.position.copy(mesh.position);
            pickup.rotation.copy(mesh.rotation);
            pickup.visible = mesh.visible;
            this.scene.remove(mesh);
            this.scene.add(pickup);
            this.powerUpMeshes.set(id, pickup);
          }
        }

        this.hoverboardGlbLoading = false;
        this.hoverboardGlbFailed = false;
        this.hoverboardGlbProgress = 1;
        this.hoverboardGlbStageLabel = '3D HOVERBOARD READY';
        if (this.renderLoopActive && this.renderer && this.scene && this.camera && !this.webglContextLost && !this.isSoftwareGl) {
          this.renderer.render(this.scene, this.camera);
        }
        console.info(
          `[HoverboardGLB] Loaded hoverboard.glb (${rig.meshCount} meshes, ${rig.textureCount} textures, ${rig.accentMaterials.length} accent LEDs)`,
        );
        return;
      } catch (err) {
        lastError = err;
        console.warn(`[HoverboardGLB] Load attempt ${attempt + 1}/${maxAttempts} failed:`, err);
        if (attempt < maxAttempts - 1 && !this.disposed) {
          await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
        }
      }
    }

    if (this.disposed) return;
    this.hoverboardGlbLoading = false;
    this.hoverboardGlbFailed = true;
    console.warn('[HoverboardGLB] Could not load hoverboard.glb:', lastError);
  }

  private async initHandsGlbWorld(): Promise<void> {
    this.handsGlbLoading = true;
    this.handsGlbFailed = false;
    this.handsGlbProgress = 0;
    this.handsGlbStageLabel = 'LOADING 3D HANDS...';
    const maxAttempts = 2;
    let lastError: unknown = null;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      if (this.disposed) return;
      try {
        const allowShadows =
          !this.isSoftwareGl && !this.isMobileDevice && this.graphicsQuality !== 'low';
        const rig = await loadHandsGlbRig({
          maxAnisotropy: Math.min(8, Math.max(1, this.effectiveAnisotropy)),
          isSoftwareGl: this.isSoftwareGl,
          castShadow: false,
          receiveShadow: allowShadows,
        });
        if (this.disposed) {
          rig.dispose();
          return;
        }

        this.handsGlbProgress = 0.65;
        this.handsGlbStageLabel = 'PREPARING 3D HANDS...';
        if (!this.webglContextLost && !this.isSoftwareGl) {
          const batchSize = this.isMobileDevice ? 4 : 8;
          for (let i = 0; i < rig.textures.length; i += batchSize) {
            if (this.disposed || this.webglContextLost) break;
            const end = Math.min(rig.textures.length, i + batchSize);
            for (let j = i; j < end; j++) {
              try {
                this.renderer.initTexture(rig.textures[j]);
              } catch {
                // Non-fatal deferred upload
              }
            }
            this.handsGlbProgress = 0.65 + (end / Math.max(1, rig.textures.length)) * 0.3;
            await new Promise<void>((resolve) => setTimeout(resolve, 0));
          }
        }
        if (this.disposed) {
          rig.dispose();
          return;
        }

        this.handsGlbRig = rig;
        const oldGroup = this.robotArms?.group;
        const wasVisible = oldGroup ? oldGroup.visible : false;
        if (oldGroup) {
          rig.armsRig.group.position.copy(oldGroup.position);
          rig.armsRig.group.rotation.copy(oldGroup.rotation);
          this.camera.remove(oldGroup);
        }
        rig.armsRig.group.visible = wasVisible;
        this.robotArms = rig.armsRig;
        this.playerArms = rig.armsRig;
        this.camera.add(rig.armsRig.group);
        this.updateArmsFraming();
        this.syncActiveArmsRig();

        this.handsGlbLoading = false;
        this.handsGlbFailed = false;
        this.handsGlbProgress = 1;
        this.handsGlbStageLabel = '3D HANDS READY';
        if (this.renderLoopActive && this.renderer && this.scene && this.camera && !this.webglContextLost && !this.isSoftwareGl) {
          this.renderer.render(this.scene, this.camera);
        }
        console.info(
          `[HandsGLB] Loaded hands.glb (${rig.meshCount} meshes, ${rig.textureCount} textures, watch=${rig.hasWatchDial})`,
        );
        return;
      } catch (err) {
        lastError = err;
        console.warn(`[HandsGLB] Load attempt ${attempt + 1}/${maxAttempts} failed:`, err);
        if (attempt < maxAttempts - 1 && !this.disposed) {
          await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
        }
      }
    }

    if (this.disposed) return;
    this.handsGlbLoading = false;
    this.handsGlbFailed = true;
    console.warn('[HandsGLB] Could not load hands.glb:', lastError);
  }

  /**
   * Asynchronously pre-caches core gameplay textures and streams + prepares the full
   * GLB city, car, bus, and hoverboard models so frame 1 enters smoothly with textures & shaders already in VRAM.
   */
  public async preloadEnvironmentTextures(
    onProgress?: (snapshot: TexturePreloadProgress) => void,
  ): Promise<TexturePreloadProgress> {
    const cityPromise =
      this.cityGlbPromise ??
      (this.cityGlbActive || this.cityGlbFailed ? Promise.resolve() : (this.cityGlbPromise = this.initCityGlbWorld()));
    const carPromise =
      this.carGlbPromise ??
      (this.carGlbRig || this.carGlbFailed ? Promise.resolve() : (this.carGlbPromise = this.initCarGlbWorld()));
    const busPromise =
      this.busGlbPromise ??
      (this.busGlbRig || this.busGlbFailed ? Promise.resolve() : (this.busGlbPromise = this.initBusGlbWorld()));
    const hoverboardPromise =
      this.hoverboardGlbPromise ??
      (this.hoverboardGlbRig || this.hoverboardGlbFailed
        ? Promise.resolve()
        : (this.hoverboardGlbPromise = this.initHoverboardGlbWorld()));
    const handsPromise =
      this.handsGlbPromise ??
      (this.handsGlbRig || this.handsGlbFailed
        ? Promise.resolve()
        : (this.handsGlbPromise = this.initHandsGlbWorld()));
    const flyDronePromise =
      this.flyDroneGlbPromise ??
      (this.flyDroneGlbRig ? Promise.resolve() : (this.flyDroneGlbPromise = this.initFlyDroneGlbWorld()));
    const flyingCarPromise =
      this.flyingCarGlbPromise ??
      (this.flyingCarGlbRig ? Promise.resolve() : (this.flyingCarGlbPromise = this.initFlyingCarGlbWorld()));
    const bridgeTrainPromise =
      this.bridgeTrainGlbPromise ??
      (this.bridgeTrainGlbRig
        ? Promise.resolve()
        : (this.bridgeTrainGlbPromise = this.initBridgeTrainGlbWorld()));
    const trainCrossingPromise =
      this.trainCrossingGlbPromise ??
      (this.trainCrossingGlbRig
        ? Promise.resolve()
        : (this.trainCrossingGlbPromise = this.initTrainCrossingGlbWorld()));

    let latestTexProgress: TexturePreloadProgress = this.textureManager.getStats();
    let texDone = false;

    const proceduralCityOnlyKeys = new Set([
      'buildingGlass',
      'buildingGlassBump',
      'buildingGlassRoughness',
      'buildingConcrete',
      'buildingConcreteBump',
      'buildingConcreteRoughness',
      'podiumFacade',
      'podiumFacadeBump',
      'podiumFacadeRoughness',
      'sectorBillboard',
      'apexArenaBillboard',
      'holoKioskMap',
      'digitalBinMap',
      'lcdLoading',
      'lcdIntro',
      'lcdLeaderboard',
      'holoStreetSign',
      'monorailDigitalSide',
      'classicAwning',
      'cafeUmbrella',
      'barkAlbedo',
      'barkBump',
      'foliageAlbedo',
      'foliageBump',
      'busSide',
      'busSideBump',
      'busSideRoughness',
    ]);
    const shouldUploadKey = (key: string): boolean => {
      if (this.cityGlbFailed) return true;
      if (proceduralCityOnlyKeys.has(key) || key.startsWith('neonSigns_')) {
        return false;
      }
      return true;
    };

    const emitCombined = () => {
      if (!onProgress) return;
      const cityDone = !this.cityGlbLoading;
      const carDone = !this.carGlbLoading;
      const busDone = !this.busGlbLoading;
      const hbDone = !this.hoverboardGlbLoading;
      const handsDone = !this.handsGlbLoading;
      const droneDone = Boolean(this.flyDroneGlbRig);
      const bridgeTrainDone = Boolean(this.bridgeTrainGlbRig);
      const trainCrossingDone = Boolean(this.trainCrossingGlbRig);
      const allReady =
        texDone &&
        cityDone &&
        carDone &&
        busDone &&
        hbDone &&
        handsDone &&
        droneDone &&
        bridgeTrainDone &&
        trainCrossingDone;
      const combined = Math.min(
        1,
        (texDone ? 1 : latestTexProgress.progress) * 0.10 +
          (cityDone ? 1 : this.cityGlbProgress) * 0.36 +
          (handsDone ? 1 : this.handsGlbProgress) * 0.12 +
          (hbDone ? 1 : this.hoverboardGlbProgress) * 0.10 +
          (carDone ? 1 : this.carGlbProgress) * 0.10 +
          (busDone ? 1 : this.busGlbProgress) * 0.10 +
          (droneDone ? 1 : 0.25) * 0.04 +
          (bridgeTrainDone ? 1 : 0.25) * 0.04 +
          (trainCrossingDone ? 1 : 0.25) * 0.04,
      );
      onProgress({
        ...latestTexProgress,
        ready: allReady,
        progress: allReady ? 1 : Math.min(0.98, combined),
        currentAssetLabel: !handsDone
          ? this.handsGlbStageLabel || 'LOADING 3D HANDS'
          : !hbDone
            ? this.hoverboardGlbStageLabel || 'LOADING 3D HOVERBOARD'
            : !carDone
              ? this.carGlbStageLabel || 'LOADING 3D CARS'
              : !busDone
                ? this.busGlbStageLabel || 'LOADING 3D BUS'
                : !cityDone
                  ? this.cityGlbStageLabel || 'LOADING NEW 3D CITY'
                  : !droneDone
                    ? 'LOADING 3D DRONE...'
                    : !bridgeTrainDone || !trainCrossingDone
                      ? 'LOADING 3D TRAINS...'
                      : latestTexProgress.currentAssetLabel,
      });
    };

    const pollId = window.setInterval(emitCombined, 120);
    let result: TexturePreloadProgress;
    try {
      const texPromise = this.textureManager
        .preloadAll(this.isSoftwareGl ? null : this.renderer, {
          batchSize: this.isMobileDevice ? 4 : 6,
          shouldUploadKey,
          onProgress: (snap) => {
            latestTexProgress = snap;
            if (snap.ready) texDone = true;
            emitCombined();
          },
        })
        .then((res) => {
          latestTexProgress = res;
          texDone = true;
          emitCombined();
          return res;
        });

      const cityWaitPromise = this.cityGlbLoading && !this.disposed
        ? Promise.race([
            cityPromise,
            new Promise<void>((resolve) => window.setTimeout(resolve, 45000)),
          ])
        : Promise.resolve();

      const carWaitPromise = this.carGlbLoading && !this.disposed
        ? Promise.race([
            carPromise,
            new Promise<void>((resolve) => window.setTimeout(resolve, 35000)),
          ])
        : Promise.resolve();

      const busWaitPromise = this.busGlbLoading && !this.disposed
        ? Promise.race([
            busPromise,
            new Promise<void>((resolve) => window.setTimeout(resolve, 40000)),
          ])
        : Promise.resolve();

      const hoverboardWaitPromise = this.hoverboardGlbLoading && !this.disposed
        ? Promise.race([
            hoverboardPromise,
            new Promise<void>((resolve) => window.setTimeout(resolve, 35000)),
          ])
        : Promise.resolve();

      const handsWaitPromise = this.handsGlbLoading && !this.disposed
        ? Promise.race([
            handsPromise,
            new Promise<void>((resolve) => window.setTimeout(resolve, 35000)),
          ])
        : Promise.resolve();

      const flyDroneWaitPromise = !this.flyDroneGlbRig && !this.disposed
        ? Promise.race([
            flyDronePromise,
            new Promise<void>((resolve) => window.setTimeout(resolve, 35000)),
          ])
        : Promise.resolve();

      const flyingCarWaitPromise = !this.flyingCarGlbRig && !this.disposed
        ? Promise.race([
            flyingCarPromise,
            new Promise<void>((resolve) => window.setTimeout(resolve, 35000)),
          ])
        : Promise.resolve();

      const bridgeTrainWaitPromise = !this.bridgeTrainGlbRig && !this.disposed
        ? Promise.race([
            bridgeTrainPromise,
            new Promise<void>((resolve) => window.setTimeout(resolve, 35000)),
          ])
        : Promise.resolve();

      const trainCrossingWaitPromise = !this.trainCrossingGlbRig && !this.disposed
        ? Promise.race([
            trainCrossingPromise,
            new Promise<void>((resolve) => window.setTimeout(resolve, 35000)),
          ])
        : Promise.resolve();

      const [texRes] = await Promise.all([
        texPromise,
        cityWaitPromise,
        carWaitPromise,
        busWaitPromise,
        hoverboardWaitPromise,
        handsWaitPromise,
        flyDroneWaitPromise,
        flyingCarWaitPromise,
        bridgeTrainWaitPromise,
        trainCrossingWaitPromise,
      ]);
      result = texRes;
    } finally {
      window.clearInterval(pollId);
    }

    emitCombined();
    if (!this.disposed && !this.isSoftwareGl && !this.webglContextLost) {
      if (!this.shadersCompiledOnce) {
        this.compilePooledShadersOnce();
      }
      // Pre-allocate post-processing composer & compile bloom shaders ahead of Matchmaking Start
      this.ensurePostProcessingComposer();
    }
    return result;
  }

  public getTextureManagerStats(): TexturePreloadProgress {
    return this.textureManager.getStats();
  }

  private ensurePostProcessingComposer(): EffectComposer | null {
    if (
      this.composer ||
      this.isSoftwareGl ||
      this.isMobileDevice ||
      this.graphicsQuality !== 'high' ||
      this.bloomDisabledForSession
    ) {
      return this.composer;
    }
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    const rendererDpr = this.renderer.getPixelRatio();
    this.composerDpr = Math.min(rendererDpr, 1.0);
    const rtWidth = Math.max(1, Math.floor(width * this.composerDpr));
    const rtHeight = Math.max(1, Math.floor(height * this.composerDpr));

    // Zero MSAA on offscreen target: avoids massive HalfFloat 4x resolve stall on laptops & integrated GPUs
    this.composerTarget = new THREE.WebGLRenderTarget(rtWidth, rtHeight, {
      samples: 0,
      type: THREE.HalfFloatType,
    });
    this.composer = new EffectComposer(this.renderer, this.composerTarget);
    this.composer.setPixelRatio(this.composerDpr);
    this.composer.setSize(width, height);

    this.composer.addPass(new RenderPass(this.scene, this.camera));

    // Quarter-resolution HDR-only UnrealBloomPass cuts Gaussian blur fill-rate by ~94%
    // while strict threshold (1.38) guarantees zero sky/road glare in front of the camera.
    const bloomW = Math.max(1, Math.floor(width * 0.25));
    const bloomH = Math.max(1, Math.floor(height * 0.25));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(bloomW, bloomH),
      0.16,
      0.24,
      1.28,
    );
    this.bloomPass.setSize(bloomW, bloomH);
    this.composer.addPass(this.bloomPass);

    this.motionBlurPass = new ShaderPass(CameraMotionBlurShader);
    this.motionBlurPass.enabled = false;
    this.motionBlurPass.uniforms.uTexelSize.value.set(1 / rtWidth, 1 / rtHeight);
    this.composer.addPass(this.motionBlurPass);

    this.composer.addPass(new OutputPass());
    return this.composer;
  }

  private precompilePoolVariants(pool: THREE.Object3D[]): void {
    const toggled: Array<{ obj: THREE.Object3D; x: number; y: number; z: number }> = [];
    const seenVariantKeys = new Set<string>();
    for (let i = 0; i < pool.length; i++) {
      const sample = pool[i];
      if (!sample || sample.visible) continue;
      const key = `${sample.userData?.paintVariantIndex ?? sample.userData?.variantIndex ?? i}`;
      if (seenVariantKeys.has(key)) continue;
      seenVariantKeys.add(key);
      toggled.push({
        obj: sample,
        x: sample.position.x,
        y: sample.position.y,
        z: sample.position.z,
      });
      sample.position.set(0, -12, -24);
      sample.visible = true;
    }
    if (toggled.length === 0) return;
    try {
      this.renderer.compile(this.scene, this.camera);
    } catch {
      // Non-fatal fallback: driver compiles on first visible frame
    }
    for (let i = 0; i < toggled.length; i++) {
      const t = toggled[i];
      t.obj.visible = false;
      t.obj.position.set(t.x, t.y, t.z);
    }
  }

  private compilePooledShadersOnce(): void {
    if (this.shadersCompiledOnce) return;
    this.shadersCompiledOnce = true;
    const toggled: THREE.Object3D[] = [];
    for (const [poolKey, pool] of Object.entries(this.freeObstaclePool)) {
      // Compile every distinct GLB clearcoat/livery clone for cars & buses so Frame 1+ never hitches
      const maxSamples = poolKey === 'car' || poolKey === 'train' ? Math.min(pool.length, 10) : 1;
      for (let i = 0; i < maxSamples; i++) {
        const sample = pool[i];
        if (sample && !sample.visible) {
          sample.position.set(0, -12, -24);
          sample.visible = true;
          toggled.push(sample);
        }
      }
    }
    for (const pool of Object.values(this.freePowerUpPool)) {
      const sample = pool[0];
      if (sample && !sample.visible) {
        sample.position.set(0, -12, -24);
        sample.visible = true;
        toggled.push(sample);
      }
    }
    try {
      this.renderer.compile(this.scene, this.camera);
    } catch {
      // Non-fatal fallback
    }
    for (const obj of toggled) {
      obj.visible = false;
      obj.position.set(0, 0, 0);
    }
  }

  private prewarmEntityPools(): void {
    const obstacleTypes: ObstacleType[] = [
      'car',
      'train',
      'drone',
      'cross_train',
      'low_barrier',
      'high_barrier',
    ];
    // Generous pre-warmed pools so high-speed difficulty ramps NEVER allocate new Three.js meshes mid-frame
    const prewarmCounts: Record<ObstacleType, number> = {
      train: 8,
      cross_train: 2,
      car: 12,
      low_barrier: 10,
      high_barrier: 8,
      hover_car: 0,
      cyber_bike: 0,
      drone: 8,
    };
    for (const t of obstacleTypes) {
      const count = prewarmCounts[t];
      for (let i = 0; i < count; i++) {
        const mesh = this.createObstacleMesh(t, i);
        mesh.visible = false;
        this.scene.add(mesh);
        this.freeObstaclePool[t].push(mesh);
      }
    }
    const powerTypes: PowerUpType[] = ['magnet', 'multiplier', 'hoverboard', 'drone'];
    for (const pt of powerTypes) {
      for (let i = 0; i < 4; i++) {
        const pu = buildPowerUpGroup(pt, this.assets);
        pu.visible = false;
        this.scene.add(pu);
        this.freePowerUpPool[pt].push(pu);
      }
    }
  }

  private initDroneLaserPool(): void {
    const beamCoreGeo = new THREE.CylinderGeometry(0.11, 0.16, 1, 10, 1, true);
    const beamHaloGeo = new THREE.CylinderGeometry(0.38, 0.56, 1, 12, 1, true);
    const sightlineGeo = new THREE.CylinderGeometry(0.032, 0.032, 1, 6, 1, true);
    const reticleOuterGeo = new THREE.RingGeometry(0.86, 1.14, 24);
    reticleOuterGeo.rotateX(-Math.PI / 2);
    const reticleInnerGeo = new THREE.RingGeometry(0.28, 0.44, 20);
    reticleInnerGeo.rotateX(-Math.PI / 2);
    const scorchGeo = new THREE.CircleGeometry(1.15, 20);
    scorchGeo.rotateX(-Math.PI / 2);
    const muzzleOrbGeo = new THREE.SphereGeometry(0.26, 12, 10);

    for (let i = 0; i < 4; i++) {
      const root = new THREE.Group();
      root.visible = false;

      // Ultra-HD Hunter-Killer Combat Drone centered cleanly at local Y = 0 (zero hidden offset above camera!)
      const droneScale = 1.36;
      const droneMesh = buildAttackLaserDroneGroup(this.assets, i);
      droneMesh.scale.setScalar(droneScale);
      const nozzleMat = droneMesh.userData.nozzleMat as THREE.MeshStandardMaterial;

      const muzzleOrbMat = new THREE.MeshBasicMaterial({
        color: 0xffe4e6,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });
      const muzzleOrb = new THREE.Mesh(muzzleOrbGeo, muzzleOrbMat);

      const sightlineMat = new THREE.MeshBasicMaterial({
        color: 0xff2a55,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });
      const sightline = new THREE.Mesh(sightlineGeo, sightlineMat);

      const beamCoreMat = new THREE.MeshBasicMaterial({
        color: 0xfff1f2,
        transparent: true,
        opacity: 0.96,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });
      const beamCore = new THREE.Mesh(beamCoreGeo, beamCoreMat);

      const beamHaloMat = new THREE.MeshBasicMaterial({
        color: 0xff1744,
        transparent: true,
        opacity: 0.62,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });
      const beamHalo = new THREE.Mesh(beamHaloGeo, beamHaloMat);

      const reticleOuterMat = new THREE.MeshBasicMaterial({
        color: 0xff2a55,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      });
      const reticleOuter = new THREE.Mesh(reticleOuterGeo, reticleOuterMat);

      const reticleInnerMat = new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      });
      const reticleInner = new THREE.Mesh(reticleInnerGeo, reticleInnerMat);

      const scorchMat = new THREE.MeshBasicMaterial({
        color: 0xff2a55,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      });
      const scorch = new THREE.Mesh(scorchGeo, scorchMat);

      root.add(
        droneMesh,
        muzzleOrb,
        sightline,
        beamCore,
        beamHalo,
        reticleOuter,
        reticleInner,
        scorch,
      );
      root.userData = {
        droneMesh,
        droneScale,
        nozzleMat,
        muzzleOrb,
        muzzleOrbMat,
        sightline,
        sightlineMat,
        beamCore,
        beamCoreMat,
        beamHalo,
        beamHaloMat,
        reticleOuter,
        reticleOuterMat,
        reticleInner,
        reticleInnerMat,
        scorch,
        scorchMat,
      };
      this.scene.add(root);
      this.droneLaserVisualPool.push(root);
    }
  }

  public registerGltfAssetUrl(
    key: ManagedAssetKey,
    url: string,
    targetHeight?: number,
  ): void {
    this.assetManager?.registerAsset({ key, url, targetHeight });
  }

  public preloadGltfAssets(
    keys?: readonly ManagedAssetKey[],
  ): Promise<Partial<Record<ManagedAssetKey, boolean>>> {
    if (!this.assetManager) return Promise.resolve({});
    return this.assetManager.preloadRegisteredAssets(keys);
  }

  public getAssetManagerStats(): AssetManagerStats {
    return (
      this.assetManager?.getStats() ?? {
        loadedGltfKeys: [],
        registeredUrls: {},
        fallbackKeys: [],
        cloneCount: 0,
      }
    );
  }

  public setRenderActive(active: boolean): void {
    const prev = this.renderLoopActive;
    this.renderLoopActive = active;
    if (active && !prev && !this.disposed) {
      this.lastTime = performance.now();
      this.scheduleNextTick(false);
    } else if (!active && this.pendingDeathCrashTimer <= 0 && this.deathChromaticTimer <= 0) {
      this.cancelScheduledTick();
    }
  }

  private cancelScheduledTick(): void {
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.loopScheduled = false;
  }

  private scheduleNextTick(useSoftwareDelay: boolean): void {
    if (this.disposed || this.loopScheduled || !this.tickRef) return;
    this.loopScheduled = true;
    if (useSoftwareDelay) {
      this.frameId = window.setTimeout(() => {
        this.loopScheduled = false;
        this.tickRef?.();
      }, 16);
    } else {
      this.frameId = requestAnimationFrame(() => {
        this.loopScheduled = false;
        this.tickRef?.();
      });
    }
  }

  private applyDistrictToSegment(seg: THREE.Group, distanceMeters: number): void {
    const zone = getZoneForDistance(distanceMeters);
    const pMat = seg.userData.districtPrimaryMat as THREE.MeshStandardMaterial | undefined;
    const sMat = seg.userData.districtSecondaryMat as THREE.MeshStandardMaterial | undefined;
    if (pMat) {
      pMat.color.setHex(zone.accentHex);
      pMat.emissive.setHex(zone.accentHex);
    }
    if (sMat) {
      sMat.color.setHex(zone.secondaryAccentHex);
      sMat.emissive.setHex(zone.secondaryAccentHex);
    }
    const fPrimaryPool = seg.userData.furniturePrimaryPoolMat as THREE.MeshBasicMaterial | undefined;
    const fSecondaryPool = seg.userData.furnitureSecondaryPoolMat as THREE.MeshBasicMaterial | undefined;
    if (fPrimaryPool) fPrimaryPool.color.setHex(zone.accentHex);
    if (fSecondaryPool) fSecondaryPool.color.setHex(zone.secondaryAccentHex);

    // Procedural periodic placement for metro-tunnel Neon Gates and roadside Red Traffic Signal Lights
    const segmentSeqIndex = Math.round(Math.max(0, distanceMeters) / SEGMENT_LENGTH);
    const neonGate = seg.userData.neonGate as THREE.Group | undefined;
    if (neonGate) {
      const showGate = shouldPlaceNeonGate(segmentSeqIndex);
      neonGate.visible = showGate;
      if (showGate) {
        const activeZone =
          this.world && this.gameState === 'playing'
            ? getZoneForDistance(Math.max(0, -this.world.player.z))
            : zone;
        const gPrimary = neonGate.userData.primaryNeonMat as THREE.MeshStandardMaterial | undefined;
        const gSecondary = neonGate.userData.secondaryNeonMat as THREE.MeshStandardMaterial | undefined;
        const gHalo = neonGate.userData.haloMat as THREE.MeshBasicMaterial | undefined;
        const gFloor = neonGate.userData.floorGlowMat as THREE.MeshBasicMaterial | undefined;
        if (gPrimary) {
          gPrimary.color.setHex(activeZone.accentHex);
          gPrimary.emissive.setHex(activeZone.accentHex);
        }
        if (gSecondary) {
          gSecondary.color.setHex(activeZone.secondaryAccentHex);
          gSecondary.emissive.setHex(activeZone.secondaryAccentHex);
        }
        if (gHalo) gHalo.color.setHex(activeZone.accentHex);
        if (gFloor) gFloor.color.setHex(activeZone.accentHex);
      }
    }

    const showSignal = shouldPlaceTrafficSignal(segmentSeqIndex);
    const signalSide = getTrafficSignalSide(segmentSeqIndex);
    const signalR = seg.userData.trafficSignalRight as THREE.Group | undefined;
    const signalL = seg.userData.trafficSignalLeft as THREE.Group | undefined;
    if (signalR) signalR.visible = showSignal && signalSide === 1;
    if (signalL) signalL.visible = showSignal && signalSide === -1;

    const tunnelFog = seg.userData.tunnelFog as THREE.Group | undefined;
    if (tunnelFog) {
      tunnelFog.visible = shouldPlaceNeonGate(segmentSeqIndex);
    }
  }

  private updateArmsFraming(): void {
    if (!this.camera) return;
    const framing = computeFirstPersonArmsFraming(this.camera.aspect);

    if (this.robotArms) {
      this.robotArms.leftShoulder.position.set(-framing.shoulderX, framing.shoulderY, framing.shoulderZ);
      this.robotArms.rightShoulder.position.set(framing.shoulderX, framing.shoulderY, framing.shoulderZ);
      this.robotArms.leftShoulder.rotation.y = -framing.inwardYaw;
      this.robotArms.rightShoulder.rotation.y = framing.inwardYaw;
      this.robotArms.leftShoulder.scale.setScalar(framing.armScale);
      this.robotArms.rightShoulder.scale.setScalar(framing.armScale);
    }

    if (this.robotLegs) {
      this.robotLegs.leftHip.position.set(-framing.hipX, framing.hipY, framing.hipZ);
      this.robotLegs.rightHip.position.set(framing.hipX, framing.hipY, framing.hipZ);
    }
  }

  private syncActiveArmsRig(): void {
    this.playerArms = this.robotArms;
    this.playerLegs = this.robotLegs;
    const handsSkin = getHandsSkinConfig(this.saveData.equippedHandsSkin);
    const legsSkin = getLegsSkinConfig(this.saveData.equippedLegsSkin);
    const boardSkin = getBoardSkinConfig(this.saveData.equippedBoardSkin);
    applyHandsSkinToGroup(this.robotArms?.group, handsSkin);
    applyLegsSkinToGroup(this.robotLegs?.group, legsSkin);
    applyBoardSkinToGroup(this.hoverboardMesh, boardSkin);
  }

  private spawnParticleBurst(
    x: number,
    y: number,
    z: number,
    count: number,
    hexColor: number,
    spread = 6.5,
  ): void {
    _color.setHex(hexColor);
    const effectiveCount = this.isMobileDevice ? Math.max(1, Math.round(count * 0.58)) : count;
    for (let i = 0; i < effectiveCount; i++) {
      const idx = this.particleCursor;
      const slot = this.particles[idx];
      this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
      if (!slot.active) {
        this.activeParticleCount += 1;
      }
      slot.active = true;
      slot.life = 0;
      slot.maxLife = 0.28 + Math.random() * 0.25;
      slot.x = x + (Math.random() - 0.5) * 0.4;
      slot.y = y + (Math.random() - 0.5) * 0.3;
      slot.z = z + (Math.random() - 0.5) * 0.4;
      slot.vx = (Math.random() - 0.5) * spread;
      slot.vy = 1.5 + Math.random() * (spread * 0.75);
      slot.vz = (Math.random() - 0.5) * spread;
      slot.scale = 0.75 + Math.random() * 0.85;
      slot.r = _color.r;
      slot.g = _color.g;
      slot.b = _color.b;
      this.particleInstanced.setColorAt(idx, _color);
    }
    this.particleColorDirty = true;
  }

  private updateParticles(dt: number): void {
    if (this.activeParticleCount <= 0) return;
    let anyChanged = false;
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyChanged = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        this.activeParticleCount = Math.max(0, this.activeParticleCount - 1);
        _dummy.position.set(0, -100, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        this.particleInstanced.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      p.vy -= 14 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const t = 1 - p.life / p.maxLife;
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(p.life * 7, p.life * 5, 0);
      _dummy.scale.setScalar(p.scale * t);
      _dummy.updateMatrix();
      this.particleInstanced.setMatrixAt(i, _dummy.matrix);
    }
    if (anyChanged) {
      this.particleInstanced.instanceMatrix.needsUpdate = true;
    }
    if (this.particleColorDirty && this.particleInstanced.instanceColor) {
      this.particleInstanced.instanceColor.needsUpdate = true;
      this.particleColorDirty = false;
    }
  }

  private spawnCoinBurstParticles(
    x: number,
    y: number,
    z: number,
    isMultiplied: boolean,
    comboCount: number,
  ): void {
    if (!this.coinBurstInstanced) return;
    const count = this.isMobileDevice ? 5 : 8;
    const isHighCombo = isMultiplied || comboCount >= 5;
    // Offset slightly ahead/below direct camera lens center so sparks sparkle crisply without blocking sightline
    const spawnZ = Math.min(z, this.world.player.z - 1.35);
    const spawnY = Math.max(0.45, Math.min(y, 1.48));

    for (let i = 0; i < count; i++) {
      const idx = this.coinBurstCursor;
      const slot = this.coinBurstParticles[idx];
      this.coinBurstCursor = (this.coinBurstCursor + 1) % COIN_BURST_POOL_SIZE;
      if (!slot.active) {
        this.activeCoinBurstCount += 1;
      }
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.45;
      const radialSpeed = 3.2 + Math.random() * 3.8;
      slot.active = true;
      slot.life = 0;
      slot.maxLife = 0.28 + Math.random() * 0.16;
      slot.x = x + Math.cos(angle) * 0.18;
      slot.y = spawnY + Math.sin(angle) * 0.14;
      slot.z = spawnZ;
      slot.vx = Math.cos(angle) * radialSpeed;
      slot.vy = 2.0 + Math.sin(angle) * (radialSpeed * 0.55) + Math.random() * 1.4;
      slot.vz = (Math.random() - 0.35) * 3.0;
      slot.spin = 9 + Math.random() * 8;
      slot.scale = 0.72 + Math.random() * 0.58;

      // HDR-boosted gold/amber/cyan colors catch UnrealBloomPass cleanly
      if (isHighCombo && i % 3 === 0) {
        slot.r = 0.28;
        slot.g = 1.38;
        slot.b = 1.55;
      } else if (i % 2 === 0) {
        slot.r = 1.55;
        slot.g = 1.24;
        slot.b = 0.24;
      } else {
        slot.r = 1.65;
        slot.g = 1.48;
        slot.b = 0.78;
      }
      _color.setRGB(slot.r, slot.g, slot.b);
      this.coinBurstInstanced.setColorAt(idx, _color);
    }
    if (this.coinBurstInstanced.instanceColor) {
      this.coinBurstInstanced.instanceColor.needsUpdate = true;
    }
  }

  private updateCoinBurstParticles(dt: number): void {
    if (this.activeCoinBurstCount <= 0 || !this.coinBurstInstanced) return;
    let anyChanged = false;
    for (let i = 0; i < COIN_BURST_POOL_SIZE; i++) {
      const cb = this.coinBurstParticles[i];
      if (!cb.active) continue;
      anyChanged = true;
      cb.life += dt;
      if (cb.life >= cb.maxLife) {
        cb.active = false;
        this.activeCoinBurstCount = Math.max(0, this.activeCoinBurstCount - 1);
        _dummy.position.set(0, -90, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        this.coinBurstInstanced.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      const drag = Math.exp(-4.2 * dt);
      cb.vx *= drag;
      cb.vz *= drag;
      cb.vy -= 9.5 * dt;
      cb.x += cb.vx * dt;
      cb.y = Math.max(0.08, cb.y + cb.vy * dt);
      cb.z += cb.vz * dt;
      const t = 1 - cb.life / cb.maxLife;
      _dummy.position.set(cb.x, cb.y, cb.z);
      _dummy.rotation.set(cb.life * cb.spin, cb.life * cb.spin * 0.8, cb.life * 4.5);
      const s = cb.scale * (0.18 + t * 0.95);
      _dummy.scale.set(s, s * 1.25, s);
      _dummy.updateMatrix();
      this.coinBurstInstanced.setMatrixAt(i, _dummy.matrix);
    }
    if (anyChanged) {
      this.coinBurstInstanced.instanceMatrix.needsUpdate = true;
    }
  }

  private emitHoverboardThrusterTrail(
    px: number,
    py: number,
    pz: number,
    runnerSpeed: number,
    cameraRoll: number,
  ): void {
    if (!this.hoverTrailInstanced) return;
    const trail = getTrailConfig(this.saveData.equippedTrail);
    const boardSkin = getBoardSkinConfig(this.saveData.equippedBoardSkin);
    const speedStretch = THREE.MathUtils.clamp((runnerSpeed - 18) / 36, 0.35, 1.55);

    // Emit glowing plasma ribbons from both left & right rear hoverboard thruster ports
    for (let sIdx = 0; sIdx < 2; sIdx++) {
      const side = sIdx === 0 ? -1 : 1;
      const idx = this.hoverTrailCursor;
      const slot = this.hoverTrailParticles[idx];
      this.hoverTrailCursor = (this.hoverTrailCursor + 1) % HOVER_TRAIL_POOL_SIZE;
      if (!slot.active) {
        this.activeHoverTrailCount += 1;
      }
      const primaryHex = sIdx === 0 ? trail.primaryHex : boardSkin.primaryHex;
      const secondaryHex = sIdx === 0 ? trail.secondaryHex : boardSkin.secondaryHex;
      _color.setHex(Math.random() < 0.65 ? primaryHex : secondaryHex);
      // HDR luminance lift so thruster wake blooms vividly through UnrealBloomPass
      const hdrGain = 1.45;
      slot.active = true;
      slot.life = 0;
      slot.maxLife = 0.24 + Math.random() * 0.14;
      slot.x = px + side * 0.23 + (Math.random() - 0.5) * 0.04;
      slot.y = Math.max(0.14, py + 0.29 + side * cameraRoll * 0.16 + (Math.random() - 0.5) * 0.03);
      slot.z = pz - 0.48 + (Math.random() - 0.5) * 0.08;
      slot.vx = side * (0.28 + Math.random() * 0.42);
      slot.vy = -0.18 + (Math.random() - 0.5) * 0.35;
      slot.vz = 15 + runnerSpeed * 0.42 + Math.random() * 3.5;
      slot.width = 0.85 + Math.random() * 0.45;
      slot.length = 1.05 + speedStretch * 1.15 + Math.random() * 0.35;
      slot.r = _color.r * hdrGain;
      slot.g = _color.g * hdrGain;
      slot.b = _color.b * hdrGain;
      _color.setRGB(slot.r, slot.g, slot.b);
      this.hoverTrailInstanced.setColorAt(idx, _color);
    }
    if (this.hoverTrailInstanced.instanceColor) {
      this.hoverTrailInstanced.instanceColor.needsUpdate = true;
    }
  }

  private updateHoverboardThrusterTrail(dt: number): void {
    if (this.activeHoverTrailCount <= 0 || !this.hoverTrailInstanced) return;
    let anyChanged = false;
    for (let i = 0; i < HOVER_TRAIL_POOL_SIZE; i++) {
      const ht = this.hoverTrailParticles[i];
      if (!ht.active) continue;
      anyChanged = true;
      ht.life += dt;
      if (ht.life >= ht.maxLife) {
        ht.active = false;
        this.activeHoverTrailCount = Math.max(0, this.activeHoverTrailCount - 1);
        _dummy.position.set(0, -90, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        this.hoverTrailInstanced.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      ht.x += ht.vx * dt;
      ht.y = Math.max(0.06, ht.y + ht.vy * dt);
      ht.z += ht.vz * dt;
      const t = 1 - ht.life / ht.maxLife;
      _dummy.position.set(ht.x, ht.y, ht.z);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(ht.width * (0.35 + t * 0.85), ht.width * (0.3 + t * 0.75), ht.length * (0.5 + t * 0.8));
      _dummy.updateMatrix();
      this.hoverTrailInstanced.setMatrixAt(i, _dummy.matrix);
    }
    if (anyChanged) {
      this.hoverTrailInstanced.instanceMatrix.needsUpdate = true;
    }
  }

  private resetDeathBlast(): void {
    this.deathChromaticTimer = 0;
    if (this.deathShockwaveRing) {
      this.deathShockwaveRing.visible = false;
      this.deathShockwaveRing.scale.setScalar(0.001);
    }
    if (this.deathShockwaveMat) {
      this.deathShockwaveMat.opacity = 0;
    }
    if (this.deathBlastInstanced) {
      for (let i = 0; i < DEATH_BLAST_POOL_SIZE; i++) {
        this.deathBlastParticles[i].active = false;
        _dummy.position.set(0, -90, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        this.deathBlastInstanced.setMatrixAt(i, _dummy.matrix);
      }
      this.deathBlastInstanced.instanceMatrix.needsUpdate = true;
    }
    this.activeDeathBlastCount = 0;
    if (this.motionBlurPass) {
      this.motionBlurPass.uniforms.uChromaticAberration.value = 0;
      this.motionBlurPass.uniforms.uChromaticOffset.value.set(0, 0);
    }
  }

  private spawnDeathAdditiveBlast(x: number, y: number, z: number): void {
    const palette = [0xff2a6d, 0xfbbf24, 0x22d3ee, 0xffffff, 0xf97316];
    this.activeDeathBlastCount = DEATH_BLAST_POOL_SIZE;
    for (let i = 0; i < DEATH_BLAST_POOL_SIZE; i++) {
      const slot = this.deathBlastParticles[i];
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = 7.5 + Math.random() * 14.5;
      const hex = palette[i % palette.length];
      _color.setHex(hex);
      slot.active = true;
      slot.life = 0;
      slot.maxLife = 0.36 + Math.random() * 0.34;
      slot.x = x + (Math.random() - 0.5) * 0.35;
      slot.y = y + (Math.random() - 0.5) * 0.35;
      slot.z = z + (Math.random() - 0.5) * 0.35;
      slot.vx = Math.sin(phi) * Math.cos(theta) * speed;
      slot.vy = Math.abs(Math.cos(phi)) * speed * 0.85 + 1.4;
      slot.vz = Math.sin(phi) * Math.sin(theta) * speed * 0.75 + 2.4;
      slot.scale = 0.75 + Math.random() * 1.35;
      slot.r = _color.r;
      slot.g = _color.g;
      slot.b = _color.b;
    }
    this.deathChromaticDuration = 0.62;
    this.deathChromaticTimer = 0.62;
    if (this.deathShockwaveRing && this.deathShockwaveMat) {
      this.deathShockwaveRing.position.set(x, y, z);
      this.deathShockwaveRing.rotation.set(0.08, 0, 0);
      this.deathShockwaveRing.scale.setScalar(0.35);
      this.deathShockwaveMat.opacity = 0.92;
      this.deathShockwaveRing.visible = true;
    }
  }

  private updateDeathBlast(dt: number, timeSec: number): void {
    if (this.deathBlastInstanced && this.activeDeathBlastCount > 0) {
      let anyChanged = false;
      for (let i = 0; i < DEATH_BLAST_POOL_SIZE; i++) {
        const bp = this.deathBlastParticles[i];
        if (!bp.active) continue;
        anyChanged = true;
        bp.life += dt;
        if (bp.life >= bp.maxLife) {
          bp.active = false;
          this.activeDeathBlastCount = Math.max(0, this.activeDeathBlastCount - 1);
          _dummy.position.set(0, -90, 0);
          _dummy.scale.setScalar(0.001);
          _dummy.updateMatrix();
          this.deathBlastInstanced.setMatrixAt(i, _dummy.matrix);
          continue;
        }
        const drag = Math.exp(-3.4 * dt);
        bp.vx *= drag;
        bp.vz *= drag;
        bp.vy -= 9.5 * dt;
        bp.x += bp.vx * dt;
        bp.y = Math.max(0.08, bp.y + bp.vy * dt);
        bp.z += bp.vz * dt;
        const t = 1 - bp.life / bp.maxLife;
        _dummy.position.set(bp.x, bp.y, bp.z);
        _dummy.rotation.set(bp.life * 9.5, bp.life * 7.2, bp.life * 5.0);
        const s = bp.scale * (0.25 + t * 0.95);
        _dummy.scale.set(s * 0.85, s * 0.85, s * 1.9);
        _dummy.updateMatrix();
        this.deathBlastInstanced.setMatrixAt(i, _dummy.matrix);
        _color.setRGB(bp.r * t, bp.g * t, bp.b * t);
        this.deathBlastInstanced.setColorAt(i, _color);
      }
      if (anyChanged) {
        this.deathBlastInstanced.instanceMatrix.needsUpdate = true;
        if (this.deathBlastInstanced.instanceColor) {
          this.deathBlastInstanced.instanceColor.needsUpdate = true;
        }
      }
    }

    const chroma = computeDeathChromaticShake(
      this.deathChromaticTimer,
      this.deathChromaticDuration,
      timeSec,
    );
    if (this.deathShockwaveRing && this.deathShockwaveMat) {
      if (chroma.ringOpacity > 0.01) {
        this.deathShockwaveRing.visible = true;
        this.deathShockwaveRing.scale.setScalar(chroma.ringScale);
        this.deathShockwaveMat.opacity = chroma.ringOpacity;
      } else {
        this.deathShockwaveRing.visible = false;
        this.deathShockwaveMat.opacity = 0;
      }
    }
    if (this.motionBlurPass) {
      this.motionBlurPass.uniforms.uChromaticAberration.value = chroma.aberrationStrength;
      this.motionBlurPass.uniforms.uChromaticOffset.value.set(chroma.offsetX, chroma.offsetY);
    }
  }

  private emitAfterburnerTrail(
    px: number,
    py: number,
    pz: number,
    intensity: number,
    hoverboardActive: boolean,
    droneActive = false,
  ): void {
    const trail = getTrailConfig(this.saveData.equippedTrail);
    const palette = droneActive
      ? [0x00f5ff, 0x38bdf8, 0xfacc15, 0xffffff]
      : hoverboardActive
        ? [trail.primaryHex, trail.secondaryHex, 0xffffff]
        : [0x00f5ff, 0xff2a85, trail.primaryHex, 0xffe066];
    // Twin neon jet-boot / drone downwash emitters flanking the player character
    for (const side of [-1, 1] as const) {
      const idx = this.afterburnerCursor;
      const slot = this.afterburnerParticles[idx];
      this.afterburnerCursor = (this.afterburnerCursor + 1) % AFTERBURNER_POOL_SIZE;
      if (!slot.active) {
        this.activeAfterburnerCount += 1;
      }
      const hex = palette[Math.floor(Math.random() * palette.length)];
      _color.setHex(hex);
      slot.active = true;
      slot.life = 0;
      slot.maxLife = 0.24 + Math.random() * 0.18 + intensity * 0.14;
      slot.x = px + side * (droneActive ? 0.62 + Math.random() * 0.42 : 0.36 + Math.random() * 0.34);
      slot.y = Math.max(0.18, py + (droneActive ? 0.95 : 0.34) + Math.random() * 0.72);
      slot.z = pz - 0.55 + Math.random() * 0.4;
      slot.vx = side * (0.45 + Math.random() * 0.85);
      slot.vy = (Math.random() - (droneActive ? 0.55 : 0.35)) * 0.8;
      slot.vz = (droneActive ? 32 : 22) + intensity * 26 + Math.random() * 6; // shoots swiftly backward behind player
      slot.length = (droneActive ? 1.45 : 1.0) + intensity * 1.45 + Math.random() * 0.5;
      slot.thickness = (droneActive ? 0.95 : 0.75) + intensity * 0.85;
      slot.r = _color.r * 1.25;
      slot.g = _color.g * 1.25;
      slot.b = _color.b * 1.25;
      _color.setRGB(slot.r, slot.g, slot.b);
      this.afterburnerInstanced.setColorAt(idx, _color);
    }
    if (this.afterburnerInstanced.instanceColor) {
      this.afterburnerInstanced.instanceColor.needsUpdate = true;
    }
  }

  private updateAfterburnerParticles(dt: number): void {
    if (!this.afterburnerInstanced || this.activeAfterburnerCount <= 0) return;
    let anyChanged = false;
    for (let i = 0; i < AFTERBURNER_POOL_SIZE; i++) {
      const ap = this.afterburnerParticles[i];
      if (!ap.active) continue;
      anyChanged = true;
      ap.life += dt;
      if (ap.life >= ap.maxLife) {
        ap.active = false;
        this.activeAfterburnerCount = Math.max(0, this.activeAfterburnerCount - 1);
        _dummy.position.set(0, -100, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        this.afterburnerInstanced.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      ap.x += ap.vx * dt;
      ap.y += ap.vy * dt;
      ap.z += ap.vz * dt;
      const t = 1 - ap.life / ap.maxLife;
      _dummy.position.set(ap.x, ap.y, ap.z);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(ap.thickness * t, ap.thickness * t, ap.length * (0.55 + t * 0.75));
      _dummy.updateMatrix();
      this.afterburnerInstanced.setMatrixAt(i, _dummy.matrix);
    }
    if (anyChanged) {
      this.afterburnerInstanced.instanceMatrix.needsUpdate = true;
    }
  }

  private spawnScrapMetalSparks(
    x: number,
    y: number,
    z: number,
    side: -1 | 0 | 1,
    count: number,
    intensity: number,
    runnerSpeed: number,
  ): void {
    if (!this.scrapInstanced) return;
    const clamped = Math.max(0.25, Math.min(1, intensity));
    const kickDirX = side === 0 ? 0 : -side;

    for (let i = 0; i < count; i++) {
      const slot = this.scrapParticles[this.scrapCursor];
      this.scrapCursor = (this.scrapCursor + 1) % SCRAP_POOL_SIZE;
      const isHotSpark = Math.random() < 0.72;
      if (!slot.active) {
        this.activeScrapCount += 1;
      }

      slot.active = true;
      slot.life = 0;
      slot.maxLife = (isHotSpark ? 0.24 : 0.42) + Math.random() * 0.24;
      slot.x = x + (Math.random() - 0.5) * 0.26;
      slot.y = Math.max(0.05, y + (Math.random() - 0.35) * 0.28);
      slot.z = z + (Math.random() - 0.5) * 0.35;

      // Directional sideways spray away from the scraped surface + high-velocity backward trail
      const spreadX = (Math.random() - 0.5) * (side === 0 ? 5.8 : 2.6);
      slot.vx = kickDirX * (2.4 + Math.random() * 4.8 * clamped) + spreadX;
      slot.vy = 2.2 + Math.random() * (5.2 * clamped);
      slot.vz = runnerSpeed * (0.28 + Math.random() * 0.36) + 4.5 + Math.random() * 5.0;

      slot.rx = Math.random() * Math.PI * 2;
      slot.ry = Math.random() * Math.PI * 2;
      slot.rz = Math.random() * Math.PI * 2;
      slot.vrx = (Math.random() - 0.5) * 28;
      slot.vry = (Math.random() - 0.5) * 26;
      slot.vrz = (Math.random() - 0.5) * 30;

      // Hot sparks stretch long & thin; tumbling scrap-metal flakes are wider/chunkier
      if (isHotSpark) {
        slot.scaleX = 0.65 + Math.random() * 0.45;
        slot.scaleY = 0.6 + Math.random() * 0.4;
        slot.scaleZ = 1.45 + Math.random() * 1.9 * clamped;
      } else {
        slot.scaleX = 1.4 + Math.random() * 1.1;
        slot.scaleY = 1.1 + Math.random() * 0.85;
        slot.scaleZ = 0.75 + Math.random() * 0.65;
      }
      slot.isHotSpark = isHotSpark;
    }
  }

  private updateScrapMetalParticles(dt: number): void {
    if (!this.scrapInstanced || this.activeScrapCount <= 0) return;
    let anyChanged = false;
    for (let i = 0; i < SCRAP_POOL_SIZE; i++) {
      const s = this.scrapParticles[i];
      if (!s.active) continue;
      anyChanged = true;
      s.life += dt;
      if (s.life >= s.maxLife) {
        s.active = false;
        this.activeScrapCount = Math.max(0, this.activeScrapCount - 1);
        _dummy.position.set(0, -90, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        this.scrapInstanced.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      // Gravity + realistic asphalt bounce for skittering sparks & scrap-metal shards
      s.vy -= 24.0 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      if (s.y < 0.03) {
        s.y = 0.03;
        s.vy = Math.abs(s.vy) * 0.42;
        s.vx *= 0.84;
        s.vz *= 0.86;
      }

      s.rx += s.vrx * dt;
      s.ry += s.vry * dt;
      s.rz += s.vrz * dt;

      const t = 1 - s.life / s.maxLife;
      _dummy.position.set(s.x, s.y, s.z);
      _dummy.rotation.set(s.rx, s.ry, s.rz);
      _dummy.scale.set(
        s.scaleX * (0.45 + 0.55 * t),
        s.scaleY * (0.45 + 0.55 * t),
        s.scaleZ * (0.35 + 0.65 * t),
      );
      _dummy.updateMatrix();
      this.scrapInstanced.setMatrixAt(i, _dummy.matrix);

      // Incandescent cooling curve: hot white-yellow -> bright orange -> deep ember / steel flake
      if (s.isHotSpark) {
        if (t > 0.65) {
          _color.setRGB(1.0, 0.96, 0.72 + (t - 0.65) * 0.8);
        } else if (t > 0.3) {
          _color.setRGB(1.0, 0.52 + (t - 0.3) * 1.15, 0.08);
        } else {
          _color.setRGB(0.95 * (t / 0.3), 0.22 * (t / 0.3), 0.02);
        }
      } else {
        // Tumbling hot scrap metal flake (bright steel-amber cooling to gunmetal orange)
        _color.setRGB(0.85 * t + 0.15, 0.68 * t + 0.12, 0.48 * t + 0.1);
      }
      this.scrapInstanced.setColorAt(i, _color);
    }

    if (anyChanged) {
      this.scrapInstanced.instanceMatrix.needsUpdate = true;
      if (this.scrapInstanced.instanceColor) {
        this.scrapInstanced.instanceColor.needsUpdate = true;
      }
    }
  }

  private updateDistrictAndWeather(
    dt: number,
    speedKmh: number,
    refZ: number,
    timeSec: number,
  ): void {
    const progressDist = Math.max(0, -refZ);
    const zoneIndex = getZoneIndexForDistance(progressDist);
    const zone = DISTRICT_ZONES[zoneIndex];
    const weatherClockSec = this.gameState === 'playing' ? this.runElapsedSec : this.elapsedSec;
    const activeEventCfg =
      this.gameState === 'playing'
        ? getZoneEventConfig(this.world.player.activeZoneEvent)
        : null;
    const eventBlend =
      this.gameState === 'playing' ? Math.max(0, Math.min(1, this.world.player.zoneSpeedBlend)) : 0;
    const baseActiveWeather: ActiveWeather = resolveActiveWeather(
      'auto',
      zoneIndex,
      weatherClockSec,
      progressDist,
    );
    const highSpeedWx =
      this.gameState === 'playing' && !activeEventCfg?.weatherOverride
        ? resolveDynamicHighSpeedWeather(
            baseActiveWeather,
            speedKmh,
            this.elapsedSec,
            this.world.player.score,
          )
        : { weather: baseActiveWeather, isCyberStormSurge: activeEventCfg?.id === 'cyber_storm' };
    const activeWeather: ActiveWeather = activeEventCfg?.weatherOverride ?? highSpeedWx.weather;
    const isCyberStormSurge =
      highSpeedWx.isCyberStormSurge || activeEventCfg?.id === 'cyber_storm';
    // Refresh device clock every 30s so morning / noon / evening / night ALWAYS matches player's live real-world time
    if (timeSec - this.lastClockRefreshSec >= 30 || timeSec < this.lastClockRefreshSec) {
      this.lastClockRefreshSec = timeSec;
      this.cachedClockDate = new Date();
    }
    const tod = computeTimeOfDayState('auto', progressDist, weatherClockSec);
    const liveThemeId = resolveBaseSkyboxThemeForClock(this.cachedClockDate);
    const skyTheme: SkyboxThemeConfig = SKYBOX_THEMES[liveThemeId];
    this.currentSkyThemeId = skyTheme.id;

    // 1. Lightning storm atmospheric pulse when activeWeather === 'storm' (intensified during Cyber-Storm Surges!)
    if (activeWeather === 'storm') {
      this.lightningCooldown -= dt * (isCyberStormSurge ? 1.85 : 1.0);
      if (this.lightningCooldown <= 0) {
        this.lightningFlash = isCyberStormSurge ? 1.28 : 1.0;
        this.lightningCooldown = isCyberStormSurge
          ? 1.35 + Math.random() * 1.85
          : 2.6 + Math.random() * 3.8;
      }
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 5.0);
    } else {
      this.lightningFlash = 0;
    }

    const blendRate = activeEventCfg ? 2.4 : 0.85;
    const blend = this.snapAtmosphere ? 1.0 : 1 - Math.exp(-blendRate * dt);
    this.snapAtmosphere = false;

    // 2. Smoothly transition Celestial Arcs, Procedural GLSL Skybox Theme, Clouds, Fog & Exposure
    this.currentSunElev += (skyTheme.sunElevationDeg - this.currentSunElev) * blend;
    this.currentSunAzimuth += (skyTheme.sunAzimuthDeg - this.currentSunAzimuth) * blend;
    this.currentMoonElev += (skyTheme.moonElevationDeg - this.currentMoonElev) * blend;
    this.currentMoonAzimuth += (skyTheme.moonAzimuthDeg - this.currentMoonAzimuth) * blend;

    const sunPhi = THREE.MathUtils.degToRad(90 - this.currentSunElev);
    const sunTheta = THREE.MathUtils.degToRad(this.currentSunAzimuth);
    _sunVec.setFromSphericalCoords(1, sunPhi, sunTheta);

    const moonPhi = THREE.MathUtils.degToRad(90 - this.currentMoonElev);
    const moonTheta = THREE.MathUtils.degToRad(this.currentMoonAzimuth);
    _moonVec.setFromSphericalCoords(1, moonPhi, moonTheta);

    this.skyDome.uniforms.uSunDir.value.copy(_sunVec);
    this.skyDome.uniforms.uMoonDir.value.copy(_moonVec);

    // Smoothly blend environmental skybox theme palette uniforms (Morning Fog / Azure Daylight / Sunset Neon / Cyber Midnight)
    this.skyDome.uniforms.uThemeZenith.value.lerp(_targetColor.setHex(skyTheme.zenithHex), blend);
    this.skyDome.uniforms.uThemeMid.value.lerp(_targetColor.setHex(skyTheme.midHex), blend);
    this.skyDome.uniforms.uThemeHorizon.value.lerp(_targetColor.setHex(skyTheme.horizonHex), blend);
    this.skyDome.uniforms.uThemeGlow.value.lerp(_targetColor.setHex(skyTheme.glowAccentHex), blend);
    this.skyDome.uniforms.uFogMistBand.value +=
      (skyTheme.fogMistBand - this.skyDome.uniforms.uFogMistBand.value) * blend;
    this.skyDome.uniforms.uThemeBlend.value +=
      (1.0 - this.skyDome.uniforms.uThemeBlend.value) * blend;

    const skyPreset = this.updateSkyboxForHUD(
      skyTheme.mappedTimeOfDay,
      activeWeather,
      blend,
      refZ,
      timeSec,
      skyTheme,
    );

    const fog = this.scene.fog as THREE.FogExp2;
    const weatherFogFloor =
      activeWeather === 'fog'
        ? 0.00082
        : activeWeather === 'storm'
          ? 0.00068
          : activeWeather === 'rain'
            ? 0.00056
            : activeWeather === 'snow'
              ? 0.00058
              : 0;
    const baseFogDensity = Math.max(skyTheme.fogDensity, weatherFogFloor);
    const targetFogDensity = Math.min(
      activeWeather === 'fog' ? 0.00112 : 0.00082,
      baseFogDensity * skyPreset.fogDensityMultiplier,
    );
    // Compute proximity to the nearest metro Neon Gate / tunnel section for depth-based volumetric tunnel fog
    let nearestTunnelDist = Number.POSITIVE_INFINITY;
    if (this.cityGlbFailed) {
      for (let i = 0; i < this.trackSegments.length; i++) {
        const seg = this.trackSegments[i];
        const ng = seg.userData.neonGate as THREE.Group | undefined;
        if (ng && ng.visible) {
          const dz = Math.abs(seg.position.z - refZ);
          if (dz < nearestTunnelDist) nearestTunnelDist = dz;
        }
      }
    }
    const tunnelProximity = THREE.MathUtils.clamp(1 - nearestTunnelDist / 44, 0, 1);
    const tunnelFogParams = computeTunnelVolumetricFogParams(
      targetFogDensity,
      speedKmh,
      tunnelProximity,
    );
    const eventFogExtra = activeEventCfg ? 0.00018 * eventBlend : 0;
    fog.density += (Math.min(0.00165, tunnelFogParams.sceneFogDensity + eventFogExtra) - fog.density) * blend;
    if (activeEventCfg && eventBlend > 0.02) {
      fog.color.lerp(_targetColor.setHex(activeEventCfg.fogTintHex), 0.58 * eventBlend * Math.min(1, dt * 4.5));
      this.skyDome.uniforms.uThemeGlow.value.lerp(
        _todColor.setHex(activeEventCfg.skyGlowHex),
        0.65 * eventBlend * Math.min(1, dt * 4.5),
      );
    }

    // Sync continuous Rain Sound FX + concrete tunnel ConvolverNode acoustic reverb
    this.currentActiveWeather = activeWeather;
    if (this.gameState === 'playing') {
      const targetRainSfx =
        activeWeather === 'storm' ? 0.88 : activeWeather === 'rain' ? 0.58 : 0;
      soundEngine.setRainAmbience(targetRainSfx);
      const tunnelAcoustic = computeTunnelAcousticLevel(
        tunnelProximity,
        tunnelFogParams.tunnelRushFactor > 0.35,
      );
      soundEngine.setTunnelReverb(tunnelAcoustic);
      const targetWaterfallSfx =
        activeWeather === 'storm'
          ? 0.20
          : activeWeather === 'rain'
            ? 0.28
            : tunnelAcoustic > 0.35
              ? 0.14
              : 0.42;
      soundEngine.setWaterfallAmbience(targetWaterfallSfx);
    } else {
      soundEngine.setRainAmbience(0);
      soundEngine.setWaterfallAmbience(0);
      soundEngine.setTunnelReverb(0);
    }

    this.groundMat.color.lerp(_targetColor.setHex(zone.groundHex), blend);
    if (skyTheme.mappedTimeOfDay === 'night' || tod.nightWeight > 0.25) {
      this.groundMat.color.lerp(_todColor.setHex(0x0b1020), 0.45 * blend);
    }

    // Dynamically adjust all Three.js scene lighting intensities, color shifts, IBL, road lamps & emissives
    const lightingPreset = this.updateLightingForHUD(
      skyTheme.mappedTimeOfDay,
      activeWeather,
      zoneIndex,
      blend,
      refZ,
      skyTheme,
    );

    // Position 3D Sun, Cratered Moon & 740-Star Skyfield centered around runner
    if (this.celestialRig) {
      this.celestialRig.group.position.set(0, 0, refZ);
      this.celestialRig.sunGroup.position.setFromSphericalCoords(185, sunPhi, sunTheta);
      this.celestialRig.sunGroup.lookAt(this.camera.position);
      this.celestialRig.moonGroup.position.setFromSphericalCoords(180, moonPhi, moonTheta);
      this.celestialRig.moonGroup.lookAt(this.camera.position);
      this.celestialRig.starsMesh.rotation.y = timeSec * 0.008;
    }

    // Keep misty distant Alpine Mountain & Cascading Waterfall permanently framed straight ahead down the highway horizon
    if (this.mountainWaterfallRig) {
      this.mountainWaterfallRig.group.position.set(0, 0, refZ - 168);
      this.mountainWaterfallRig.update(dt, timeSec);
      const isNight = skyTheme.id === 'cyber_midnight';
      const isSunset = skyTheme.id === 'sunset_neon';
      const isMorning = skyTheme.id === 'morning_fog';
      const rockTint = isNight
        ? 0x456084
        : isSunset
          ? 0x8f7a88
          : isMorning
            ? 0x8aa7c4
            : 0x8fb0cf;
      const waterTint = isNight
        ? 0xd0e4ff
        : isSunset
          ? 0xf3e4e0
          : isMorning
            ? 0xf2f8ff
            : 0xf7fbff;
      const mistTint = isNight
        ? 0x5c7ea8
        : isSunset
          ? 0xd9c2c6
          : isMorning
            ? 0xdcebf7
            : 0xe3f1fc;
      const sunGlowTint = isNight
        ? 0xc4dcff
        : isSunset
          ? 0xead0c6
          : isMorning
            ? 0xeef5fc
            : 0xf4f9ff;
      const skyBright = isNight ? 0.72 : isSunset ? 0.92 : isMorning ? 1.02 : 1.08;
      this.mountainWaterfallRig.setAtmosphereTint(
        skyTheme.horizonHex,
        skyTheme.zenithHex,
        rockTint,
        waterTint,
        mistTint,
        sunGlowTint,
        skyBright,
        isNight,
      );
    }

    const roadLightPower = THREE.MathUtils.clamp(lightingPreset.roadLightIntensity / 7.6, 0, 1.35);
    const cityMilestone = resolveCityThemeForScore(this.world.player.score);
    const neonScale =
      lightingPreset.neonEmissiveScale *
      cityMilestone.neonEmissiveBoost *
      (isCyberStormSurge ? 1.18 : 1.0);

    // Smoothly morph skyscrapers, concrete facades, window emissive glow & neon signage across score milestones
    const mBlend = this.snapAtmosphere ? 1.0 : Math.min(1, dt * 1.8);
    if (this.assets?.glassTowerMats) {
      _targetColor.setHex(cityMilestone.skyscraperTintHex);
      _todColor.setHex(cityMilestone.windowEmissiveHex);
      for (let i = 0; i < this.assets.glassTowerMats.length; i++) {
        this.assets.glassTowerMats[i].color.lerp(_targetColor, mBlend);
        this.assets.glassTowerMats[i].emissive.lerp(_todColor, mBlend);
      }
    }
    if (this.assets?.glassTowerMat) {
      this.assets.glassTowerMat.color.lerp(_targetColor.setHex(cityMilestone.skyscraperTintHex), mBlend);
      this.assets.glassTowerMat.emissive.lerp(_todColor.setHex(cityMilestone.windowEmissiveHex), mBlend);
    }
    if (this.assets?.concreteTowerMat) {
      this.assets.concreteTowerMat.color.lerp(_targetColor.setHex(cityMilestone.concreteTintHex), mBlend);
    }
    if (this.assets?.classicBuildingMats) {
      _targetColor.setHex(cityMilestone.concreteTintHex);
      for (let i = 0; i < this.assets.classicBuildingMats.length; i++) {
        this.assets.classicBuildingMats[i].color.lerp(_targetColor, mBlend);
      }
    }
    if (this.assets?.neonSignMats) {
      _targetColor.setHex(cityMilestone.neonSignTintHex);
      for (let i = 0; i < this.assets.neonSignMats.length; i++) {
        this.assets.neonSignMats[i].emissive.lerp(_targetColor, mBlend);
      }
    }
    if (this.rimLight && this.world.player.score >= 1500) {
      this.rimLight.color.lerp(_targetColor.setHex(cityMilestone.rimAccentHex), mBlend * 0.65);
    }

    const targetFurnPoolOpacity = 0.16 + tod.eveningWeight * 0.14 + tod.nightWeight * 0.22;

    // Active-zone Neon Gate palette, state-based Traffic Signal machine & blinking yellow Hazard Light sync
    const gatePalette = computeNeonGateZonePalette(zone, tod.activeTimeOfDay, activeWeather);
    const signalState = computeTrafficSignalState(speedKmh, timeSec);
    const signalBaseEmissive = 4.5 + tod.eveningWeight * 0.65 + tod.nightWeight * 1.45;
    const signalBaseHalo = Math.min(0.95, 0.72 + tod.eveningWeight * 0.1 + tod.nightWeight * 0.22);
    const signalBasePool = Math.min(0.52, 0.24 + tod.eveningWeight * 0.1 + tod.nightWeight * 0.18);

    // Populate scratch array of live active obstacle Z positions (zero GC) for yellow hazard light triggers
    this.obstacleZScratch.length = 0;
    if (this.gameState === 'playing') {
      const obsList = this.world.obstacles;
      for (let i = 0; i < obsList.length; i++) {
        if (!obsList[i].destroyed) {
          this.obstacleZScratch.push(obsList[i].z);
        }
      }
    }
    const hazardBlinkCycle = (timeSec * 3.6) % 1;
    const hazardPhaseALit = hazardBlinkCycle < 0.5;
    const hazardPeakEmissive = 3.6 + tod.eveningWeight * 0.7 + tod.nightWeight * 1.25;

    let nearestSignalDist = Number.POSITIVE_INFINITY;

    // Adjust shared road wetness sheen ONCE per frame (instead of 7x across every track segment)
    const targetRoadRoughness =
      activeWeather === 'storm'
        ? 0.48
        : activeWeather === 'rain'
          ? 0.58
          : activeWeather === 'clear'
            ? 0.9
            : 0.78;
    if (this.assets?.roadMat) {
      this.assets.roadMat.roughness += (targetRoadRoughness - this.assets.roadMat.roughness) * blend;
    }
    updateCityGlbAtmosphere(this.cityGlbRig, activeWeather, skyTheme.mappedTimeOfDay, blend);
    updateStreetPropsAtmosphere(this.cityStreetPropsRig, activeWeather, skyTheme.mappedTimeOfDay, blend);
    updateBridgeTrainAtmosphere(this.bridgeTrainGlbRig, skyTheme.mappedTimeOfDay, blend);
    this.syncVehicleGlbNightReflections(skyTheme.mappedTimeOfDay);
    for (const seg of this.trackSegments) {
      if (!this.cityGlbFailed) {
        seg.visible = false;
        continue;
      }
      // Skip per-frame material uniform mutations for segments already behind the camera or far past visibility
      if (seg.position.z > refZ + 24 || seg.position.z < refZ - 140) continue;
      const pMat = seg.userData.districtPrimaryMat as THREE.MeshStandardMaterial | undefined;
      const sMat = seg.userData.districtSecondaryMat as THREE.MeshStandardMaterial | undefined;
      if (pMat) pMat.emissiveIntensity = 1.65 * neonScale;
      if (sMat) sMat.emissiveIntensity = 1.5 * neonScale;

      // Dynamically sync metro-tunnel Neon Gate colors & glow pulse to the current active zone
      const neonGate = seg.userData.neonGate as THREE.Group | undefined;
      const hasNarrowingGate = Boolean(neonGate && neonGate.visible);
      if (neonGate && neonGate.visible) {
        const phase = (seg.userData.gatePhase as number | undefined) ?? 0;
        const pulse = 0.9 + 0.1 * Math.sin(timeSec * 3.2 + phase);
        const gPrimary = neonGate.userData.primaryNeonMat as THREE.MeshStandardMaterial | undefined;
        const gSecondary = neonGate.userData.secondaryNeonMat as THREE.MeshStandardMaterial | undefined;
        const gHalo = neonGate.userData.haloMat as THREE.MeshBasicMaterial | undefined;
        const gFloor = neonGate.userData.floorGlowMat as THREE.MeshBasicMaterial | undefined;
        if (gPrimary) {
          gPrimary.color.lerp(_targetColor.setHex(gatePalette.primaryHex), blend);
          gPrimary.emissive.lerp(_targetColor.setHex(gatePalette.primaryHex), blend);
          gPrimary.emissiveIntensity = gatePalette.emissiveIntensity * pulse;
        }
        if (gSecondary) {
          gSecondary.color.lerp(_todColor.setHex(gatePalette.secondaryHex), blend);
          gSecondary.emissive.lerp(_todColor.setHex(gatePalette.secondaryHex), blend);
          gSecondary.emissiveIntensity = gatePalette.secondaryEmissiveIntensity * (0.94 + 0.06 * pulse);
        }
        if (gHalo) {
          gHalo.color.lerp(_targetColor.setHex(gatePalette.haloHex), blend);
          gHalo.opacity = gatePalette.haloOpacity * pulse;
        }
        if (gFloor) {
          gFloor.color.lerp(_targetColor.setHex(gatePalette.primaryHex), blend);
          gFloor.opacity = gatePalette.floorGlowOpacity * (0.92 + 0.08 * pulse);
        }
      }

      // Depth-based Volumetric Tunnel Fog curtains inside tunnel segments (denser during Tunnel Rush)
      const tunnelFog = seg.userData.tunnelFog as THREE.Group | undefined;
      if (tunnelFog && tunnelFog.visible) {
        const fogShaderMat = tunnelFog.userData.fogMat as THREE.ShaderMaterial | undefined;
        if (fogShaderMat) {
          fogShaderMat.uniforms.uTime.value = timeSec;
          (fogShaderMat.uniforms.uColor.value as THREE.Color).lerp(
            _targetColor.setHex(zone.accentHex).lerp(_todColor.setHex(zone.horizonHex), 0.55),
            blend,
          );
          fogShaderMat.uniforms.uOpacity.value = tunnelFogParams.mistOpacity;
          fogShaderMat.uniforms.uRushDensity.value = tunnelFogParams.mistDensityUniform;
        }
      }

      // State-Based Traffic Signal Lights: Rhythmic Blinking Red <-> High-Speed Tunnel Rush Flashing Amber Caution
      const signalR = seg.userData.trafficSignalRight as THREE.Group | undefined;
      const signalL = seg.userData.trafficSignalLeft as THREE.Group | undefined;
      const activeSignal = signalR?.visible ? signalR : signalL?.visible ? signalL : undefined;
      if (activeSignal) {
        const signalWorldZ = seg.position.z + 11.4;
        const distToSignal = refZ - signalWorldZ;
        if (distToSignal >= -6 && distToSignal <= 44) {
          const absDist = Math.abs(distToSignal);
          if (absDist < nearestSignalDist) nearestSignalDist = absDist;
        }

        const redLensMat = activeSignal.userData.redLensMat as THREE.MeshStandardMaterial | undefined;
        const redCoreMat = activeSignal.userData.redCoreMat as THREE.MeshBasicMaterial | undefined;
        const redHaloMat = activeSignal.userData.redHaloMat as THREE.MeshBasicMaterial | undefined;
        const redPoolMat = activeSignal.userData.redPoolMat as THREE.MeshBasicMaterial | undefined;
        const amberLensMat = activeSignal.userData.amberLensMat as THREE.MeshStandardMaterial | undefined;
        const amberCoreMat = activeSignal.userData.amberCoreMat as THREE.MeshBasicMaterial | undefined;
        const amberHaloMat = activeSignal.userData.amberHaloMat as THREE.MeshBasicMaterial | undefined;
        const amberPoolMat = activeSignal.userData.amberPoolMat as THREE.MeshBasicMaterial | undefined;

        const rFac = signalState.redFactor;
        const aFac = signalState.amberFactor;
        if (redLensMat) {
          redLensMat.emissiveIntensity = rFac > 0 ? 0.45 + signalBaseEmissive * rFac : 0.12;
        }
        if (redCoreMat) {
          redCoreMat.opacity = rFac > 0 ? 0.2 + 0.65 * rFac : 0;
        }
        if (redHaloMat) {
          redHaloMat.opacity = rFac > 0 ? signalBaseHalo * rFac : 0;
        }
        if (redPoolMat) {
          redPoolMat.opacity = rFac > 0 ? signalBasePool * rFac : 0;
        }

        if (amberLensMat) {
          amberLensMat.emissiveIntensity = aFac > 0 ? 0.35 + signalBaseEmissive * aFac : 0.12;
        }
        if (amberCoreMat) {
          amberCoreMat.opacity = aFac > 0 ? 0.18 + 0.68 * aFac : 0;
        }
        if (amberHaloMat) {
          amberHaloMat.opacity = aFac > 0 ? signalBaseHalo * aFac : 0;
        }
        if (amberPoolMat) {
          amberPoolMat.opacity = aFac > 0 ? signalBasePool * aFac : 0;
        }
      }

      // Blinking Yellow Hazard Warning Lights along metro tracks whenever obstacles or narrowing tunnels appear
      const hazardLights = seg.userData.hazardLights as THREE.Group | undefined;
      if (hazardLights) {
        const dangerActive = computeHazardWarningActive(
          seg.position.z,
          SEGMENT_LENGTH,
          hasNarrowingGate || signalState.mode === 'amber_caution',
          this.obstacleZScratch,
        );
        const hLensA = hazardLights.userData.hazardLensMatA as THREE.MeshStandardMaterial | undefined;
        const hHaloA = hazardLights.userData.hazardHaloMatA as THREE.MeshBasicMaterial | undefined;
        const hPoolA = hazardLights.userData.hazardPoolMatA as THREE.MeshBasicMaterial | undefined;
        const hLensB = hazardLights.userData.hazardLensMatB as THREE.MeshStandardMaterial | undefined;
        const hHaloB = hazardLights.userData.hazardHaloMatB as THREE.MeshBasicMaterial | undefined;
        const hPoolB = hazardLights.userData.hazardPoolMatB as THREE.MeshBasicMaterial | undefined;

        const aOn = dangerActive && hazardPhaseALit;
        const bOn = dangerActive && !hazardPhaseALit;
        if (hLensA) hLensA.emissiveIntensity = aOn ? hazardPeakEmissive : dangerActive ? 0.45 : 0.16;
        if (hHaloA) hHaloA.opacity = aOn ? 0.78 : dangerActive ? 0.08 : 0;
        if (hPoolA) hPoolA.opacity = aOn ? 0.34 : 0;
        if (hLensB) hLensB.emissiveIntensity = bOn ? hazardPeakEmissive : dangerActive ? 0.45 : 0.16;
        if (hHaloB) hHaloB.opacity = bOn ? 0.78 : dangerActive ? 0.08 : 0;
        if (hPoolB) hPoolB.opacity = bOn ? 0.34 : 0;
      }

      const fPrimPool = seg.userData.furniturePrimaryPoolMat as THREE.MeshBasicMaterial | undefined;
      const fSecPool = seg.userData.furnitureSecondaryPoolMat as THREE.MeshBasicMaterial | undefined;
      const fBinPool = seg.userData.furnitureBinPoolMat as THREE.MeshBasicMaterial | undefined;
      if (fPrimPool) {
        fPrimPool.opacity += (targetFurnPoolOpacity - fPrimPool.opacity) * blend;
      }
      if (fSecPool) {
        fSecPool.opacity += (targetFurnPoolOpacity * 0.9 - fSecPool.opacity) * blend;
      }
      if (fBinPool) {
        fBinPool.opacity += (targetFurnPoolOpacity * 0.92 - fBinPool.opacity) * blend;
      }

      const bulbMat = seg.userData.lampBulbMat as THREE.MeshStandardMaterial | undefined;
      const coneMat = seg.userData.lampConeMat as THREE.MeshBasicMaterial | undefined;
      const poolMat = seg.userData.lampPoolMat as THREE.MeshBasicMaterial | undefined;
      if (bulbMat) bulbMat.emissiveIntensity += (roadLightPower * 3.8 - bulbMat.emissiveIntensity) * blend;
      if (coneMat) {
        coneMat.opacity += (roadLightPower * 0.22 - coneMat.opacity) * blend;
        coneMat.visible = coneMat.opacity > 0.004;
      }
      if (poolMat) {
        poolMat.opacity += (roadLightPower * 0.48 - poolMat.opacity) * blend;
        poolMat.visible = poolMat.opacity > 0.004;
      }

      // Street furniture uses additive ground light pools with zero dynamic PointLight shader cost
    }

    // Track traffic signal pulse index cleanly (removed repetitive arcade crosswalk beep spam)
    if (this.gameState === 'playing' && signalState.pulseIndex !== this.lastTrafficSignalPulseIndex) {
      this.lastTrafficSignalPulseIndex = signalState.pulseIndex;
    }

    // 3. Unified All-Weather Instanced Particle Simulation (Zero GC per frame)
    if (!this.weatherInstanced) return;
    const intensity = THREE.MathUtils.clamp((speedKmh - 65) / 140, 0.16, 1.0);

    let activeCount = 240;
    let slantX = 0.22 + intensity * 0.45;
    let slantZ = -0.05;
    let scaleX = 1.0;
    let scaleY = 0.75 + intensity * 1.15;
    let fallMult = 1.0 + intensity * 1.6;
    let zDrift = 3.5 + intensity * 9.0;
    let swayAmp = 0;

    if (activeWeather === 'clear') {
      // Warm sunlit pollen / golden hour motes floating softly
      this.weatherMat.color.setHex(0xfde68a);
      this.weatherMat.opacity = 0.36;
      activeCount = 80;
      slantX = 0.08;
      scaleX = 2.4;
      scaleY = 0.07;
      fallMult = 0.06;
      zDrift = 1.2;
      swayAmp = 1.4;
    } else if (activeWeather === 'rain') {
      // Subtle cyan-tinted neon rain during high-speed runs, clean cool rain at cruising speeds
      const rainHex = speedKmh >= 75 ? (Math.sin(timeSec * 3.1) > 0 ? 0x7dd3fc : 0xbae6fd) : 0xdbeafe;
      this.weatherMat.color.setHex(rainHex);
      this.weatherMat.opacity = 0.44 + intensity * 0.34;
      activeCount = Math.min(WEATHER_POOL_SIZE, Math.round(145 + intensity * (WEATHER_POOL_SIZE - 150)));
      slantX = 0.22 + intensity * 0.50;
      scaleX = speedKmh >= 75 ? 1.12 : 1.0;
      scaleY = 0.78 + intensity * 1.30;
      fallMult = 1.1 + intensity * 1.7;
      zDrift = 4.5 + intensity * 9.5;
    } else if (activeWeather === 'storm') {
      // Sudden cyber-storm neon rain (vivid alternating electric cyan / violet-magenta streaks!)
      if (isCyberStormSurge) {
        const neonCycle = Math.floor(timeSec * 4.5) % 3;
        this.weatherMat.color.setHex(
          neonCycle === 0 ? 0x38bdf8 : neonCycle === 1 ? 0xc084fc : 0x67e8f9,
        );
      } else {
        this.weatherMat.color.setHex(0x93c5fd);
      }
      this.weatherMat.opacity = 0.64 + intensity * 0.30;
      activeCount = WEATHER_POOL_SIZE;
      slantX = 0.40 + intensity * 0.56;
      slantZ = -0.20;
      scaleX = isCyberStormSurge ? 1.32 : 1.18;
      scaleY = 1.15 + intensity * 1.55;
      fallMult = 1.55 + intensity * 2.0;
      zDrift = 8.5 + intensity * 13.0;
    } else if (activeWeather === 'snow') {
      // Swirling snow / blossom flurries
      this.weatherMat.color.setHex(zoneIndex === 1 ? 0xfbcfe8 : 0xf8fafc);
      this.weatherMat.opacity = 0.78;
      activeCount = Math.min(WEATHER_POOL_SIZE, 210);
      slantX = 0.12;
      scaleX = 3.4;
      scaleY = 0.095;
      fallMult = 0.18;
      zDrift = 2.2 + intensity * 3.0;
      swayAmp = 2.6;
    } else {
      // 'fog': soft drifting mist motes near street level (neon emerald/gold during Neon-Leak!)
      this.weatherMat.color.setHex(activeEventCfg?.id === 'neon_leak' ? 0x34d399 : 0x99f6e4);
      this.weatherMat.opacity = activeEventCfg?.id === 'neon_leak' ? 0.42 : 0.24;
      activeCount = Math.min(WEATHER_POOL_SIZE, activeEventCfg?.id === 'neon_leak' ? 210 : 150);
      slantX = 0.05;
      scaleX = activeEventCfg?.id === 'neon_leak' ? 5.2 : 7.5;
      scaleY = 0.22;
      fallMult = 0.04;
      zDrift = 2.0 + intensity * 3.5;
      swayAmp = 1.8;
    }

    // Scale weather particles smoothly for Mobile/Capacitor APK & adaptive frame governor
    const govSnap = this.perfGovernor.getSnapshot();
    const weatherScale =
      (this.isMobileDevice ? 0.45 : 1.0) * govSnap.weatherParticleScale;
    activeCount = Math.max(16, Math.min(WEATHER_POOL_SIZE, Math.round(activeCount * weatherScale)));

    // Only simulate and draw active weather instances; at high speed, step every 2nd frame to halve GPU buffer uploads
    const highSpeedMobileHalfRate =
      (this.isMobileDevice && speedKmh > 95) || speedKmh > 116 || govSnap.degraded;
    this.highSpeedFxFrame = (this.highSpeedFxFrame + 1) & 1;
    this.weatherInstanced.count = activeCount;
    if (!highSpeedMobileHalfRate || this.highSpeedFxFrame === 0) {
      const wDt = highSpeedMobileHalfRate ? dt * 2 : dt;
      for (let i = 0; i < activeCount; i++) {
        const drop = this.weatherDrops[i];

        drop.y -= drop.fallSpeed * fallMult * wDt;
        drop.z += zDrift * wDt;
        if (swayAmp > 0) {
          drop.x += Math.sin(timeSec * 1.6 + drop.phase) * swayAmp * wDt;
        }

        const maxResetY = activeWeather === 'fog' ? 7.5 : 24;
        if (drop.y < 0.08 || drop.z > refZ + 3 || drop.z < refZ - 68) {
          drop.x = (Math.random() - 0.5) * 34;
          drop.y = activeWeather === 'fog' ? 0.5 + Math.random() * 6.5 : 10 + Math.random() * 14;
          drop.z = refZ - 5 - Math.random() * 62;
        }

        _dummy.position.set(drop.x, Math.min(maxResetY, drop.y), drop.z);
        _dummy.rotation.set(
          slantX,
          activeWeather === 'snow' ? timeSec * 1.5 + drop.phase : 0,
          slantZ,
        );
        _dummy.scale.set(scaleX, drop.len * scaleY, scaleX);
        _dummy.updateMatrix();
        this.weatherInstanced.setMatrixAt(i, _dummy.matrix);
      }

      this.weatherInstanced.instanceMatrix.needsUpdate = true;
    }

    // 4. Rain Road-Splash Droplet Bursts on wet asphalt during rain/storm (skipped on mobile & degraded GPUs to avoid per-frame particle buffer uploads)
    if (
      this.gameState === 'playing' &&
      !this.isMobileDevice &&
      !govSnap.degraded &&
      (activeWeather === 'rain' || activeWeather === 'storm')
    ) {
      this.rainSplashTimer += dt;
      const splashPeriod = activeWeather === 'storm' ? 0.045 : 0.085;
      if (this.rainSplashTimer >= splashPeriod) {
        this.rainSplashTimer = 0;
        const sx = (Math.random() - 0.5) * 9.5;
        const sz = refZ - 4 - Math.random() * 14;
        const splashHex = isCyberStormSurge
          ? Math.random() > 0.45
            ? 0x38bdf8
            : 0xc084fc
          : 0xbfe6ff;
        this.spawnParticleBurst(sx, 0.06, sz, isCyberStormSurge ? 3 : 2, splashHex, 2.4);
      }
    }

    // 5. Realistic Peripheral Side-of-Camera Rushing Air / Wind Slipstream (starts gently at 20 km/h, intensifies smoothly 0→100→120→150 km/h)
    if (this.speedStreakInstanced) {
      const p = this.world.player;
      const zoneSpeedBoost = Boolean(activeEventCfg && activeEventCfg.speedMultiplier > 1);
      const isRunningActive = this.gameState === 'playing' && p.alive && speedKmh >= 20;
      const normRunSpeed = THREE.MathUtils.clamp((speedKmh - 20) / 130, 0, 1);
      const streakRatio = isRunningActive
        ? THREE.MathUtils.clamp(
            0.14 +
              normRunSpeed * 0.68 +
              (p.hoverboardTimer > 0 ? 0.22 : 0) +
              (p.isSliding ? 0.20 : 0) +
              (!p.isGrounded ? 0.14 : 0) +
              (zoneSpeedBoost ? 0.30 * eventBlend : 0) +
              (p.droneTimer > 0 ? 0.30 : 0),
            0,
            1,
          )
        : 0;
      this.speedStreakInstanced.visible = streakRatio > 0.04 && !govSnap.degraded;
      if (this.speedStreakInstanced.visible) {
        const activeStreaks = this.isMobileDevice
          ? Math.min(SPEED_STREAK_COUNT, 28)
          : SPEED_STREAK_COUNT;
        this.speedStreakInstanced.count = activeStreaks;
        this.speedStreakMat.opacity =
          streakRatio * (p.droneTimer > 0 ? 0.62 : zoneSpeedBoost ? 0.56 : 0.44);
        this.speedStreakMat.color.setHex(
          p.droneTimer > 0
            ? 0x22d3ee
            : activeEventCfg
              ? activeEventCfg.accentHex
              : p.hoverboardTimer > 0
                ? 0x38bdf8
                : this.currentActiveTimeOfDay === 'evening'
                  ? 0xffe4c4
                  : 0xe6f4ff,
        );
        if (!highSpeedMobileHalfRate || this.highSpeedFxFrame === 1) {
          const camY = this.camera.position.y;
          const camX = this.camera.position.x;
          // Couple airflow velocity directly to real forward speed so wind rushes faster as you accelerate
          const streakVel = 14 + p.speed * 1.48 + streakRatio * 24;
          const sDt = highSpeedMobileHalfRate ? dt * 2 : dt;
          for (let i = 0; i < activeStreaks; i++) {
            const st = this.speedStreaks[i];
            st.zOff += streakVel * st.speedMul * sDt;
            if (st.zOff > 1.8) {
              st.zOff -= 24;
            }
            // Subtle perspective flare: air parts outward as it rushes backward past the runner's shoulders
            const passProgress = THREE.MathUtils.clamp((st.zOff + 22) / 24, 0, 1);
            const flare = 0.86 + passProgress * 0.48;
            const sideDir = Math.cos(st.angle) >= 0 ? 1 : -1;
            const xOffset =
              sideDir * Math.max(1.52, Math.abs(Math.cos(st.angle)) * st.radius * flare);
            const yOffset = Math.sin(st.angle) * (st.radius * 0.64 * flare);
            _dummy.position.set(
              camX + xOffset,
              Math.max(0.28, camY + yOffset),
              refZ + st.zOff,
            );
            // Slight outward yaw angle reinforces realistic displaced airflow streaming behind the character
            _dummy.rotation.set(0, sideDir * 0.045, st.angle);
            _dummy.scale.set(
              0.78 + streakRatio * 0.55,
              0.78 + streakRatio * 0.55,
              st.len * (0.65 + streakRatio * 1.85),
            );
            _dummy.updateMatrix();
            this.speedStreakInstanced.setMatrixAt(i, _dummy.matrix);
          }
          this.speedStreakInstanced.instanceMatrix.needsUpdate = true;
        }
      }
    }

    // 6. Volumetric Warm Sunlight Rays (strictly hidden during active gameplay so zero light glare blocks the camera)
    if (this.sunRaysGroup) {
      const showSunRays =
        this.gameState !== 'playing' &&
        !this.isMobileDevice &&
        !govSnap.degraded &&
        this.graphicsQuality === 'high';
      this.sunRaysGroup.visible = showSunRays;
      if (showSunRays) {
        this.sunRaysGroup.position.set(0, 0, refZ);
        const rayMat = this.sunRaysGroup.userData.rayMat as THREE.ShaderMaterial | undefined;
        if (rayMat) {
          const isRainy = this.currentActiveWeather === 'rain' || this.currentActiveWeather === 'storm';
          const isNight = this.currentActiveTimeOfDay === 'night';
          const isEvening = this.currentActiveTimeOfDay === 'evening';
          const targetOp = isRainy
            ? 0.01
            : isNight
              ? 0.012
              : isEvening
                ? 0.032
                : 0.022;
          rayMat.uniforms.uOpacity.value += (targetOp - rayMat.uniforms.uOpacity.value) * Math.min(1, dt * 3);
          const rayHex = isNight ? 0x67e8f9 : isEvening ? 0xe8c4b8 : 0xe6f2ff;
          rayMat.uniforms.uColor.value.lerp(_targetColor.setHex(rayHex), Math.min(1, dt * 3));
        }
      }
    }

    // 7. Rising Steam Wisps from Road Manhole Grates (skipped on mobile & degraded GPUs for zero extra overdraw)
    if (this.steamInstanced) {
      const showSteam = !this.isMobileDevice && !govSnap.degraded;
      this.steamInstanced.visible = showSteam;
      if (!showSteam) {
        return;
      }
      this.steamEmitTimer += dt;
      if (this.steamEmitTimer >= 0.085) {
        this.steamEmitTimer = 0;
        for (const seg of this.trackSegments) {
          const dz = refZ - seg.position.z;
          if (dz > 5 && dz < 84) {
            const slot = this.steamWisps[this.steamCursor];
            this.steamCursor = (this.steamCursor + 1) % STEAM_POOL_SIZE;
            const useLeftGrate = this.steamCursor % 2 === 0;
            slot.active = true;
            slot.life = 0;
            slot.maxLife = 1.25 + Math.random() * 0.55;
            slot.x = (useLeftGrate ? -1.96 : 2.02) + (Math.random() - 0.5) * 0.25;
            slot.y = 0.14;
            slot.z = seg.position.z + (useLeftGrate ? -3.1 : 4.6) + (Math.random() - 0.5) * 0.35;
            slot.vx = (Math.random() - 0.5) * 0.32;
            slot.vy = 1.25 + Math.random() * 0.65;
            slot.scale = 0.55 + Math.random() * 0.55;
            break;
          }
        }
      }

      let anySteamDirty = false;
      for (let i = 0; i < STEAM_POOL_SIZE; i++) {
        const s = this.steamWisps[i];
        if (!s.active) continue;
        anySteamDirty = true;
        s.life += dt;
        if (s.life >= s.maxLife) {
          s.active = false;
          _dummy.position.set(0, -40, 0);
          _dummy.scale.setScalar(0.001);
          _dummy.updateMatrix();
          this.steamInstanced.setMatrixAt(i, _dummy.matrix);
          continue;
        }
        const t = s.life / s.maxLife;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        const grow = s.scale * (0.6 + t * 1.45) * (1 - t * 0.55);
        _dummy.position.set(s.x, s.y, s.z);
        _dummy.rotation.set(0, 0, t * 0.9);
        _dummy.scale.setScalar(Math.max(0.01, grow));
        _dummy.updateMatrix();
        this.steamInstanced.setMatrixAt(i, _dummy.matrix);
      }
      if (anySteamDirty) {
        this.steamInstanced.instanceMatrix.needsUpdate = true;
      }
    }
  }

  private createObstacleMesh(type: ObstacleType, id: number): THREE.Group {
    if (type === 'train') {
      return this.busGlbRig
        ? this.busGlbRig.createBusInstance(id, this.assets)
        : buildModernCarGroup(this.assets, id);
    }
    if (type === 'car' || type === 'hover_car' || type === 'cyber_bike') {
      return this.carGlbRig
        ? this.carGlbRig.createCarInstance(id, this.assets)
        : buildModernCarGroup(this.assets, id);
    }
    if (type === 'drone') return buildClassicDroneGroup(this.assets, id, true);
    if (type === 'cross_train') {
      return this.trainCrossingGlbRig
        ? this.trainCrossingGlbRig.createCrossingInstance()
        : buildCrossingTrainGroup(this.assets, this.effectiveAnisotropy, this.isLowMemoryDevice);
    }
    if (type === 'low_barrier') return buildLowBarrierGroup(this.assets);
    return buildHighBarrierGroup(this.assets, id);
  }

  private applyVehicleSkinVariant(group: THREE.Group, type: ObstacleType, variant: number): void {
    if (group.userData.isGlbBus && this.busGlbRig) {
      this.busGlbRig.applyPaintVariant(group, variant);
      return;
    }
    if (group.userData.isGlbCar && this.carGlbRig) {
      this.carGlbRig.applyPaintVariant(group, variant);
      return;
    }
    const paintMeshes = group.userData.skinPaintMeshes as THREE.Mesh[] | undefined;
    if (!paintMeshes || paintMeshes.length === 0) return;

    if (type === 'car') {
      const mat = this.assets.carPaintMats[Math.abs(variant) % this.assets.carPaintMats.length];
      for (let i = 0; i < paintMeshes.length; i++) paintMeshes[i].material = mat;
    } else if (type === 'hover_car') {
      const mat =
        this.assets.hoverCarPaintMats[Math.abs(variant) % this.assets.hoverCarPaintMats.length];
      for (let i = 0; i < paintMeshes.length; i++) paintMeshes[i].material = mat;
    } else if (type === 'cyber_bike') {
      const mat = this.assets.bikePaintMats[Math.abs(variant) % this.assets.bikePaintMats.length];
      for (let i = 0; i < paintMeshes.length; i++) paintMeshes[i].material = mat;
    } else if (type === 'train') {
      const idx = Math.abs(variant) % this.assets.busShellMats.length;
      const shellMat = this.assets.busShellMats[idx];
      const sideMat = this.assets.busBodyMats[idx];
      const stripeMat = this.assets.busStripeMats[idx];
      for (let i = 0; i < paintMeshes.length; i++) paintMeshes[i].material = shellMat;
      const sideMeshes = group.userData.skinSideMeshes as THREE.Mesh[] | undefined;
      if (sideMeshes) {
        for (let i = 0; i < sideMeshes.length; i++) sideMeshes[i].material = sideMat;
      }
      const stripeMeshes = group.userData.skinStripeMeshes as THREE.Mesh[] | undefined;
      if (stripeMeshes) {
        for (let i = 0; i < stripeMeshes.length; i++) stripeMeshes[i].material = stripeMat;
      }
    }
  }

  private acquireObstacleMesh(type: ObstacleType, id: number): THREE.Group {
    const pool = this.freeObstaclePool[type];
    const pooled = pool.pop();
    const variant = id + this.nextPoolVariant++;
    if (pooled) {
      pooled.visible = true;
      pooled.rotation.set(0, 0, 0);
      this.applyVehicleSkinVariant(pooled, type, variant);
      return pooled;
    }
    const created = this.createObstacleMesh(type, variant);
    this.scene.add(created);
    return created;
  }

  private acquirePowerUpMesh(type: PowerUpType): THREE.Group {
    const pool = this.freePowerUpPool[type];
    const pooled = pool.pop();
    if (pooled) {
      pooled.visible = true;
      return pooled;
    }
    let created: THREE.Group;
    if (type === 'hoverboard' && this.hoverboardGlbRig) {
      created = this.hoverboardGlbRig.createPickupInstance();
    } else if (type === 'drone' && this.flyDroneGlbRig) {
      const clone = this.flyDroneGlbRig.createPickupClone();
      clone.group.userData.isGlbFlyDronePickup = true;
      clone.group.userData.droneRotors = clone.rotors;
      created = clone.group;
    } else {
      created = buildPowerUpGroup(type, this.assets);
    }
    this.scene.add(created);
    return created;
  }

  private syncWorldMeshes(timeSec: number, dt: number): void {
    this.lastSyncTimeSec = timeSec;
    const refZ =
      this.gameState === 'intro' ||
      this.gameState === 'loading' ||
      this.gameState === 'title' ||
      this.gameState === 'splash' ||
      this.gameState === 'matchmaking'
        ? this.titleTourZ
        : this.world.player.z;

    // 1. Advance endless GLB city & only spawn fallback procedural segments if GLB failed
    if (this.cityGlbFailed) {
      if (!this.cityGlbFallbackBuilt) {
        this.activateProceduralCityFallback();
      }
      this.trackGenerator.update(refZ);
      this.trackSegments = this.trackGenerator.getActiveSegments();
    }
    this.syncCityGlbTiles(refZ);
    this.updateBridgeTrains(timeSec);
    this.updateAerialFlyingCars(refZ, timeSec, dt);
    this.syncSkyCarMeshes(timeSec, dt);
    if (this.mountainWaterfallRig) {
      this.mountainWaterfallRig.group.visible = this.cityGlbFailed;
    }
    if (!this.cityGlbFailed) {
      if (!this.trackSegmentsHiddenForGlb) {
        for (let i = 0; i < this.trackSegments.length; i++) {
          this.trackSegments[i].visible = false;
        }
        this.trackSegmentsHiddenForGlb = true;
      }
    } else {
      this.trackSegmentsHiddenForGlb = false;
      for (const seg of this.trackSegments) {
        // Distance-cull secondary segment animations behind camera or beyond 120m to save CPU matrix work
        if (seg.position.z > refZ + 18 || seg.position.z < refZ - 122) continue;

      const elevators = seg.userData.animatedElevators as THREE.Mesh[] | undefined;
      if (elevators) {
        for (let i = 0; i < elevators.length; i++) {
          const el = elevators[i];
          const baseY = el.userData.baseY as number;
          const travelY = el.userData.travelY as number;
          const speed = el.userData.speed as number;
          const phase = el.userData.phase as number;
          el.position.y = baseY + (0.5 + 0.5 * Math.sin(timeSec * speed + phase)) * travelY;
        }
      }

      const rotors = seg.userData.animatedRotors as THREE.Mesh[] | undefined;
      if (rotors) {
        for (let i = 0; i < rotors.length; i++) {
          const rot = rotors[i];
          rot.rotation.y += (rot.userData.spinSpeed as number) * dt;
        }
      }

      const beacons = seg.userData.animatedBeacons as THREE.Mesh[] | undefined;
      if (beacons) {
        for (let i = 0; i < beacons.length; i++) {
          const b = beacons[i];
          const s = 0.8 + Math.max(0, Math.sin(timeSec * 4.4 + (b.userData.phase as number))) * 0.45;
          b.scale.setScalar(s);
        }
      }

      // Gently levitate floating holographic sidewalk street signs
      const floatingSigns = seg.userData.floatingSigns as THREE.Group[] | undefined;
      if (floatingSigns) {
        for (let i = 0; i < floatingSigns.length; i++) {
          const fs = floatingSigns[i];
          const baseY = (fs.userData.baseY as number) ?? 3.35;
          const phase = (fs.userData.phase as number) ?? 0;
          fs.position.y = baseY + Math.sin(timeSec * 2.4 + phase) * 0.16;
        }
      }

      // Glide animated professional digital monorail bullet express smoothly across overhead skybridges
      const monorailTrain = seg.userData.monorailTrain as THREE.Group | undefined;
      if (monorailTrain) {
        const dir = (monorailTrain.userData.direction as number) ?? 1;
        const phase = (monorailTrain.userData.phase as number) ?? 0;
        const cycle = ((timeSec * 8.6 + phase * 6.5) % 44) - 22;
        monorailTrain.position.x = cycle * dir;
        monorailTrain.rotation.y = dir >= 0 ? 0 : Math.PI;
      }
      }
    }
    if (this.assets?.monorailMaglevMat) {
      this.assets.monorailMaglevMat.emissiveIntensity = 0.62 + Math.sin(timeSec * 4.5) * 0.14;
    }
    // Natural wind-shear parallax drift & seamless recycling for 3D volumetric cumulus sky clouds
    for (let i = 0; i < this.clouds.length; i++) {
      const c = this.clouds[i];
      c.mesh.position.x += c.driftX * dt;
      if (c.mesh.position.x > 88) c.mesh.position.x = -88;
      else if (c.mesh.position.x < -88) c.mesh.position.x = 88;
      c.mesh.position.y = c.baseY + Math.sin(timeSec * 0.22 + c.bobPhase) * 0.45;
      if (c.mesh.position.z > refZ + 32) {
        c.mesh.position.z -= c.wrapSpan;
      }
    }
    this.groundPlane.position.z = refZ - 70;

    // 2. Sync obstacles using pre-warmed mesh pools (physically accurate spinning wheels, car dipper flash + horn, drones, pass-by FX)
    const player = this.world.player;
    const speedRatio = THREE.MathUtils.clamp(
      (player.speed - player.baseSpeed) / Math.max(1, player.maxSpeed - player.baseSpeed),
      0,
      1,
    );
    const isWetRoad = this.currentActiveWeather === 'rain' || this.currentActiveWeather === 'storm';
    let strongestDipperBoost = 0;
    let strongestDipperX = 0;
    let strongestDipperY = 1.1;
    let strongestDipperZ = refZ - 12;

    this.activeObstacleIds.clear();
    for (const obs of this.world.obstacles) {
      if (obs.destroyed) continue;
      this.activeObstacleIds.add(obs.id);
      let mesh = this.obstacleMeshes.get(obs.id);
      if (!mesh) {
        mesh = this.acquireObstacleMesh(obs.type, obs.id);
        this.obstacleMeshes.set(obs.id, mesh);
        this.obstacleMeshTypes.set(obs.id, obs.type);
      }
      const laneX = obs.type === 'cross_train' ? 0 : laneToX(obs.lane);
      mesh.position.set(laneX, 0, obs.z);

      if (obs.type === 'cross_train') {
        const gapCenter = obs.gapCenterX ?? 0;
        const gapWidth = obs.gapWidth ?? 3.4;
        const halfGap = gapWidth * 0.5;
        const carLen = 10.6 * 1.24;
        const isGlbCross = Boolean(mesh.userData.isGlbTrainCrossing);
        const carGroup = mesh.userData.carGroup as THREE.Group | undefined;
        const leftCar = mesh.userData.leftCar as THREE.Group | undefined;
        const rightCar = mesh.userData.rightCar as THREE.Group | undefined;
        const gapGroup = mesh.userData.gapGroup as THREE.Group | undefined;
        const jumpStripMat = mesh.userData.jumpStripMat as THREE.MeshBasicMaterial | undefined;
        const beaconMatL = mesh.userData.beaconMatL as THREE.MeshBasicMaterial | undefined;
        const beaconMatR = mesh.userData.beaconMatR as THREE.MeshBasicMaterial | undefined;

        // Hide crossing train cars completely until the high-speed arrival trigger fires,
        // so the train never sits visibly parked on the track as the runner approaches!
        const trainHasEntered = Boolean(obs.crossStopped || (obs.crossSpeed ?? 0) > 0.01);
        if (isGlbCross && carGroup) {
          carGroup.visible = trainHasEntered;
          carGroup.position.x = gapCenter;
        } else {
          if (leftCar) {
            leftCar.visible = trainHasEntered;
            leftCar.position.x = gapCenter - halfGap - carLen * 0.5;
          }
          if (rightCar) {
            rightCar.visible = trainHasEntered;
            rightCar.position.x = gapCenter + halfGap + carLen * 0.5;
          }
          if (gapGroup) {
            gapGroup.visible = trainHasEntered;
            gapGroup.position.x = gapCenter;
            gapGroup.scale.x = gapWidth / 3.4;
          }
        }
        if (jumpStripMat) {
          jumpStripMat.opacity = 0.62 + 0.34 * Math.sin(timeSec * 8.5 + obs.id);
        }
        const crossWheels = mesh.userData.crossWheels as THREE.Object3D[] | undefined;
        const liveCrossSpd = obs.crossSpeed ?? 0;
        const crossDir = obs.crossDir ?? 1;
        const isBraking =
          obs.targetGapX !== undefined &&
          !obs.crossStopped &&
          liveCrossSpd > 0.1 &&
          Math.abs(obs.targetGapX - gapCenter) <= 6.5;
        // Subtle realistic brake-squat lean when slamming pneumatic brakes into exact road-lane stop
        const targetPitchZ = isBraking ? -crossDir * 0.014 : 0;
        if (carGroup) carGroup.rotation.z += (targetPitchZ - carGroup.rotation.z) * Math.min(1, dt * 11);
        if (leftCar) leftCar.rotation.z += (targetPitchZ - leftCar.rotation.z) * Math.min(1, dt * 11);
        if (rightCar) rightCar.rotation.z += (targetPitchZ - rightCar.rotation.z) * Math.min(1, dt * 11);

        if (crossWheels && crossWheels.length > 0 && liveCrossSpd > 0.05 && !obs.crossStopped) {
          const wheelSpin = ((crossDir * liveCrossSpd) / (0.36 * 1.24)) * dt;
          for (let i = 0; i < crossWheels.length; i++) {
            crossWheels[i].rotation.z -= wheelSpin;
          }
        }
        const blink = Math.floor(timeSec * 4.5 + obs.id) % 2 === 0;
        if (beaconMatL) beaconMatL.color.setHex(blink ? 0xff2b45 : 0x450a0a);
        if (beaconMatR) beaconMatR.color.setHex(blink ? 0x451a03 : 0xfbbf24);

        // Automated motorized boom-gate barriers on BOTH sides (+Z approach & -Z exit)
        // Stay closed horizontally across the crossing while the train arrives, then lift smoothly UP (~80°) as the runner approaches!
        const crossDistAheadForGate = player.z - obs.z;
        const gateOpenTarget = computeCrossingGateOpenTarget(crossDistAheadForGate);
        const curGateOpen = (mesh.userData.gateOpenProgress as number | undefined) ?? 0;
        const nextGateOpen = curGateOpen + (gateOpenTarget - curGateOpen) * Math.min(1, dt * 5.8);
        mesh.userData.gateOpenProgress = nextGateOpen;
        const crossingGateArms = mesh.userData.crossingGateArms as
          | Array<{ pivot: THREE.Group; side: -1 | 1; zSide: -1 | 1 }>
          | undefined;
        if (crossingGateArms && crossingGateArms.length > 0) {
          const openAngleRad = nextGateOpen * 1.40;
          for (let i = 0; i < crossingGateArms.length; i++) {
            const g = crossingGateArms[i];
            g.pivot.rotation.z = -g.side * openAngleRad;
          }
        }
        const gateLampMat = mesh.userData.gateLampMat as THREE.MeshBasicMaterial | undefined;
        if (gateLampMat) {
          if (nextGateOpen > 0.72) {
            gateLampMat.color.setHex(0x22c55e); // Clear/open green LED
          } else {
            gateLampMat.color.setHex(blink ? 0xff2238 : 0x5c0a14); // Alternating warning red LED
          }
        }

        // Authentic railroad crossing warning horns (arrival + close warning), pneumatic air-brake hiss, steel rail rumble & rhythmic crossing bell
        if (this.gameState === 'playing' && player.alive && trainHasEntered) {
          const crossDistAhead = player.z - obs.z;
          const crossPan = THREE.MathUtils.clamp((gapCenter - player.x) / 6.0, -0.85, 0.85);
          if (
            crossDistAhead > 8 &&
            crossDistAhead < 68 &&
            !this.crossTrainHornIds.has(obs.id)
          ) {
            this.crossTrainHornIds.add(obs.id);
            soundEngine.playTrainHorn('crossing', crossPan, obs.id);
          } else if (
            crossDistAhead > 4 &&
            crossDistAhead < 34 &&
            !this.crossTrainCloseHornIds.has(obs.id)
          ) {
            this.crossTrainCloseHornIds.add(obs.id);
            soundEngine.playTrainHorn('crossing', crossPan, obs.id + 1);
          }
          if (
            isBraking &&
            crossDistAhead > 2 &&
            crossDistAhead < 68 &&
            !this.crossTrainBrakeIds.has(obs.id)
          ) {
            this.crossTrainBrakeIds.add(obs.id);
            soundEngine.playAirBrakeHiss(crossPan);
          }
          if (
            crossDistAhead > 2 &&
            crossDistAhead < 64 &&
            (liveCrossSpd > 0.5 || crossDistAhead < 36) &&
            timeSec - this.lastTrainRumbleTimeSec >= 0.42
          ) {
            this.lastTrainRumbleTimeSec = timeSec;
            const rumbleInt = THREE.MathUtils.clamp(1 - crossDistAhead / 68, 0.4, 1.0);
            soundEngine.playTrainApproachRumble(rumbleInt, crossPan, true);
          }
          if (crossDistAhead > -4 && crossDistAhead < 60 && timeSec - this.lastRailBellTimeSec >= 0.56) {
            this.lastRailBellTimeSec = timeSec;
            soundEngine.playRailCrossingBell(crossPan);
          }
        }
        continue;
      }

      const obsWheels = mesh.userData.wheels as THREE.Group[] | undefined;
      if (obsWheels && obsWheels.length > 0) {
        // Real rolling angular velocity omega = v / r (+X rotation rolls top of tire forward toward +Z player)
        const wheelRadius =
          mesh.userData.isGlbBus
            ? (this.busGlbRig?.wheelRadius ?? 0.51)
            : obs.type === 'train'
              ? 0.44 * 1.24
              : obs.type === 'cyber_bike'
                ? 0.34 * 1.16
                : mesh.userData.isGlbCar
                  ? 0.36 * 1.06
                  : 0.37 * 1.12;
        const linearSpeed =
          this.gameState === 'playing'
            ? Math.max(14, obs.speedZ > 0 ? obs.speedZ : player.speed * 0.65)
            : Math.max(10, obs.speedZ);
        const wheelSpin = (linearSpeed / wheelRadius) * dt;
        for (let i = 0; i < obsWheels.length; i++) {
          obsWheels[i].rotation.x += wheelSpin;
        }
      }

      // Oncoming vehicle high-beam dipper flash + dual-tone warning horn & realistic Doppler pass-by SFX
      if (this.gameState === 'playing' && player.alive && obs.speedZ > 0) {
        const distAhead = player.z - obs.z;
        const laneDiff = Math.abs(obs.lane - player.targetLane);

        // Trigger unmistakable early train horn & track rumble on oncoming express trains (own cooldown so cars never block it)
        if (obs.type === 'train') {
          const trainPan = THREE.MathUtils.clamp((laneX - player.x) / 5.5, -0.92, 0.92);
          if (distAhead > 6 && distAhead < 72 && !this.carHornTriggeredIds.has(obs.id)) {
            this.carHornTriggeredIds.add(obs.id);
            this.carFlashTimers.set(obs.id, 0.54);
            if (timeSec - this.lastTrainHornTimeSec >= 0.55) {
              this.lastTrainHornTimeSec = timeSec;
              soundEngine.playTrainHorn('metro', trainPan, obs.id);
            }
          }
          if (distAhead > 6 && distAhead < 68 && timeSec - this.lastTrainRumbleTimeSec >= 0.42) {
            this.lastTrainRumbleTimeSec = timeSec;
            const rumbleInt = THREE.MathUtils.clamp(1 - distAhead / 76, 0.30, 1.0);
            soundEngine.playTrainApproachRumble(rumbleInt, trainPan, false);
          }
        } else if (
          (obs.type === 'car' || obs.type === 'hover_car') &&
          distAhead > 7 &&
          distAhead < 36 &&
          (laneDiff === 0 || distAhead < 26) &&
          !this.carHornTriggeredIds.has(obs.id)
        ) {
          // Trigger unmistakable double high-beam dipper flash + dual-tone warning horn when approaching close
          this.carHornTriggeredIds.add(obs.id);
          this.carFlashTimers.set(obs.id, 0.54);
          if (timeSec - this.lastHornTimeSec >= 0.65) {
            this.lastHornTimeSec = timeSec;
            soundEngine.playCarHorn(obs.id);
          }
        }

        // Trigger realistic stereo-panned 4-layer Doppler pass-by sound FX + directional aerodynamic camera buffet
        if (
          distAhead <= 5.6 &&
          distAhead >= -6.5 &&
          !this.carPassedIds.has(obs.id)
        ) {
          this.carPassedIds.add(obs.id);
          const absDx = Math.abs(laneX - player.x);
          const proximity = THREE.MathUtils.clamp(1 - absDx / 7.2, 0.22, 1.0);
          const baseBuffet =
            obs.type === 'train'
              ? 0.125
              : obs.type === 'hover_car'
                ? 0.072
                : obs.type === 'car'
                  ? 0.058
                  : obs.type === 'cyber_bike'
                    ? 0.048
                    : 0.042;
          const nextBuffet = baseBuffet * proximity * (0.72 + Math.min(1, speedRatio) * 0.58) * this.screenShakeScale;
          if (nextBuffet >= this.passBuffetStrength * (this.passBuffetTimer / Math.max(0.01, this.passBuffetDuration))) {
            this.passBuffetStrength = nextBuffet;
            this.passBuffetDuration = obs.type === 'train' ? 0.42 : obs.type === 'hover_car' ? 0.31 : 0.25;
            this.passBuffetTimer = this.passBuffetDuration;
            this.passBuffetDir = laneX >= player.x ? -1 : 1;
          }
          if (timeSec - this.lastPassByTimeSec >= 0.1) {
            this.lastPassByTimeSec = timeSec;
            const stereoPan = THREE.MathUtils.clamp((laneX - player.x) / 5.5, -0.92, 0.92);
            if (obs.type === 'train') {
              soundEngine.playMetroPassBy(speedRatio, isWetRoad, stereoPan);
              if (timeSec - this.lastAirBrakeTimeSec >= 2.2) {
                this.lastAirBrakeTimeSec = timeSec;
                soundEngine.playAirBrakeHiss(stereoPan);
              }
            } else if (obs.type === 'cyber_bike') {
              soundEngine.playBikePassBy(speedRatio, isWetRoad, stereoPan);
            } else if (obs.type === 'hover_car') {
              soundEngine.playFlyingCarPassBy(speedRatio, stereoPan);
            } else {
              soundEngine.playCarPassBy(speedRatio, obs.type === 'drone', isWetRoad, stereoPan);
            }
          }
        }
      }

      // Interactive "NEAR MISS" spark burst + stereo wind-whoosh + crisp directional camera punch + stunt combo multiplier increment
      if (this.gameState === 'playing' && player.alive && !this.nearMissIds.has(obs.id)) {
        const dz = Math.abs(obs.z - player.z);
        const dx = Math.abs(laneX - player.x);
        if (dz < 2.25 && dx > 0.95 && dx < 3.65) {
          this.nearMissIds.add(obs.id);
          if (timeSec - this.lastNearMissTimeSec >= 0.45) {
            this.lastNearMissTimeSec = timeSec;
            const stereoPan = THREE.MathUtils.clamp((laneX - player.x) / 4.2, -0.95, 0.95);
            soundEngine.playNearMissWhoosh(stereoPan, speedRatio);
            // Tactile directional shockwave from razor-close pass
            player.trauma = Math.min(0.45, player.trauma + 0.16 * this.screenShakeScale);
            this.passBuffetStrength = Math.max(this.passBuffetStrength, 0.105 * this.screenShakeScale);
            this.passBuffetDuration = Math.max(this.passBuffetDuration, 0.30);
            this.passBuffetTimer = this.passBuffetDuration;
            this.passBuffetDir = laneX >= player.x ? -1 : 1;
            this.runNearMissCount += 1;
            this.recordStuntCombo('NEAR MISS');
            this.callbacks.onNearMiss?.();
          }
        }
      }

      // Consecutive Obstacle Jump clearance detection (airborne vault cleanly over an obstacle in same lane)
      if (this.gameState === 'playing' && player.alive && !this.jumpedObstacleIds.has(obs.id)) {
        const dz = Math.abs(obs.z - player.z);
        const dx = Math.abs(laneX - player.x);
        if (dz < 2.35 && dx < 1.35 && player.y > 0.55) {
          this.jumpedObstacleIds.add(obs.id);
          this.recordStuntCombo('OBSTACLE JUMP');
        }
      }

      // Animate double high-beam dipper flash cones, road wash pools, flares & real PointLight on all oncoming vehicles
      const flashConeMat = mesh.userData.flashConeMat as THREE.MeshBasicMaterial | undefined;
      const flashFlareMat = mesh.userData.flashFlareMat as THREE.MeshBasicMaterial | undefined;
      const flashGroundMat = mesh.userData.flashGroundMat as THREE.MeshBasicMaterial | undefined;
      const flashFlares = mesh.userData.flashFlares as THREE.Mesh[] | undefined;
      if (flashConeMat || flashFlareMat || flashGroundMat) {
        const remaining = this.carFlashTimers.get(obs.id) ?? 0;
        let flashBoost = 0;
        if (remaining > 0) {
          const nextRem = Math.max(0, remaining - dt);
          if (nextRem <= 0) this.carFlashTimers.delete(obs.id);
          else this.carFlashTimers.set(obs.id, nextRem);
          // Crisp 2-pulse high-beam dipper cadence ("DIP! - DIP!") synced 1:1 with "BEEP-BEEP!" horn
          const elapsedFlash = 0.54 - nextRem;
          const inPulse1 = elapsedFlash >= 0 && elapsedFlash <= 0.16;
          const inPulse2 = elapsedFlash >= 0.19 && elapsedFlash <= 0.43;
          flashBoost = inPulse1 || inPulse2 ? 1.0 : 0.1;
          if (flashBoost > strongestDipperBoost) {
            strongestDipperBoost = flashBoost;
            strongestDipperX = laneX;
            strongestDipperY = obs.type === 'train' ? 1.35 : 1.05;
            strongestDipperZ = obs.z + (obs.type === 'train' ? 7.6 : 3.8);
          }
        }
        const skyId = this.currentSkyThemeId ?? 'azure_daylight';
        const isNightBeam = skyId === 'cyber_midnight';
        const isSunsetBeam = skyId === 'sunset_neon';
        const baseCone = isNightBeam ? 0.14 : isSunsetBeam ? 0.10 : 0.04;
        const baseFlare = isNightBeam ? 0.34 : isSunsetBeam ? 0.28 : 0.18;
        const baseGround = isNightBeam ? 0.20 : isSunsetBeam ? 0.16 : 0.08;
        if (flashConeMat) {
          flashConeMat.opacity = baseCone + flashBoost * (isNightBeam ? 0.16 : 0.14);
        }
        if (flashFlareMat) {
          flashFlareMat.opacity = baseFlare + flashBoost * 0.28;
        }
        if (flashGroundMat) {
          flashGroundMat.opacity = baseGround + flashBoost * (isNightBeam ? 0.18 : 0.16);
        }
        if (flashFlares) {
          const s = (isNightBeam ? 0.84 : 0.76) + flashBoost * 0.32;
          for (let i = 0; i < flashFlares.length; i++) {
            flashFlares[i].scale.set(s, s * 0.9, 1);
          }
        }
      }

      if (obs.type === 'car') {
        const chassis = mesh.userData.chassis as THREE.Group | undefined;
        if (chassis) {
          chassis.position.y = Math.sin(timeSec * 15 + obs.id) * 0.016;
          chassis.rotation.z = Math.sin(timeSec * 3.2 + obs.id) * 0.012;
        }
      } else if (obs.type === 'drone') {
        const hoverRoot = (mesh.userData.hoverRoot as THREE.Group | undefined) ?? mesh.children[0];
        if (hoverRoot) {
          hoverRoot.position.y = 1.72 + Math.sin(timeSec * 6.4 + obs.id) * 0.11;
          hoverRoot.rotation.z = Math.sin(timeSec * 3.8 + obs.id) * 0.09;
          hoverRoot.rotation.x = 0.14; // slight forward pitch as drone cruises oncoming
        }
        const droneRotors = mesh.userData.rotors as THREE.Group[] | undefined;
        if (droneRotors) {
          for (let i = 0; i < droneRotors.length; i++) {
            droneRotors[i].rotation.y += dt * 38;
          }
        }
      } else if (obs.type === 'hover_car') {
        const hoverRoot = (mesh.userData.hoverRoot as THREE.Group | undefined) ?? mesh.children[0];
        if (hoverRoot) {
          hoverRoot.position.y = 0.24 + Math.sin(timeSec * 5.2 + obs.id) * 0.085;
          hoverRoot.rotation.z = Math.sin(timeSec * 3.1 + obs.id) * 0.055;
        }
        const obsRotors = mesh.userData.rotors as THREE.Group[] | undefined;
        if (obsRotors) {
          for (let i = 0; i < obsRotors.length; i++) {
            obsRotors[i].rotation.y += dt * 26;
          }
        }
        const obsJets = mesh.userData.jets as THREE.Mesh[] | undefined;
        if (obsJets) {
          const pulse = 0.8 + Math.sin(timeSec * 24 + obs.id) * 0.3;
          for (let i = 0; i < obsJets.length; i++) {
            obsJets[i].scale.set(1, pulse, 1);
          }
        }
      } else if (obs.type === 'cyber_bike') {
        mesh.rotation.z = Math.sin(timeSec * 3.8 + obs.id) * 0.11;
        const obsJets = mesh.userData.jets as THREE.Mesh[] | undefined;
        if (obsJets) {
          const pulse = 0.85 + Math.sin(timeSec * 26 + obs.id) * 0.32;
          for (let i = 0; i < obsJets.length; i++) {
            obsJets[i].scale.set(1, pulse, 1);
          }
        }
      }
    }
    if (this.dipperFlashLight) {
      if (strongestDipperBoost > 0.05) {
        this.dipperFlashLight.position.set(strongestDipperX, strongestDipperY, strongestDipperZ);
        this.dipperFlashLight.intensity = strongestDipperBoost * 4.8;
      } else {
        this.dipperFlashLight.intensity = Math.max(0, this.dipperFlashLight.intensity - dt * 95);
      }
    }

    for (const [id, mesh] of this.obstacleMeshes.entries()) {
      if (!this.activeObstacleIds.has(id)) {
        mesh.visible = false;
        const obsType = this.obstacleMeshTypes.get(id);
        if (obsType === 'cross_train') {
          mesh.userData.gateOpenProgress = 0;
        }
        if (obsType) this.freeObstaclePool[obsType].push(mesh);
        this.obstacleMeshes.delete(id);
        this.obstacleMeshTypes.delete(id);
        this.carHornTriggeredIds.delete(id);
        this.crossTrainHornIds.delete(id);
        this.crossTrainCloseHornIds.delete(id);
        this.crossTrainBrakeIds.delete(id);
        this.carPassedIds.delete(id);
        this.carFlashTimers.delete(id);
      }
    }

    // 3. Sync spinning 3D gold coins via InstancedMeshes with distance culling & high-speed shadow optimization
    let visibleCoins = 0;
    const speedKmhNow = this.world.player.speed * 3.6;
    const renderCoinShadows =
      !this.isMobileDevice && speedKmhNow < 120 && !this.perfGovernor.getSnapshot().degraded;
    const coinNearZ = refZ + 2.5;
    const coinFarZ = refZ - 115;
    const isSlidingNow = this.world.player.slideBlend > 0.12;
    const playerX = this.world.player.x;
    for (const coin of this.world.coins) {
      if (coin.collected || visibleCoins >= MAX_COIN_INSTANCES) continue;
      if (coin.z > coinNearZ || coin.z < coinFarZ) continue;
      // Keep the forward sightline completely clear while sliding close to the asphalt
      if (isSlidingNow) {
        const dzAhead = refZ - coin.z;
        if (dzAhead > -0.6 && dzAhead < 6.0 && Math.abs(coin.x - playerX) < 1.15) continue;
      }
      const bobY = coin.y + Math.sin(timeSec * 4 + coin.id) * 0.065;
      _dummy.position.set(coin.x, bobY, coin.z);
      _dummy.rotation.set(0, timeSec * 3.4 + coin.id * 0.4, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      this.coinMetalInstanced.setMatrixAt(visibleCoins, _dummy.matrix);
      this.coinDiscInstanced.setMatrixAt(visibleCoins, _dummy.matrix);

      if (renderCoinShadows) {
        _dummy.position.set(coin.x, 0.024, coin.z);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(0.68, 1, 0.68);
        _dummy.updateMatrix();
        this.coinShadowInstanced.setMatrixAt(visibleCoins, _dummy.matrix);
      }
      visibleCoins++;
    }
    this.coinMetalInstanced.count = visibleCoins;
    this.coinDiscInstanced.count = visibleCoins;
    this.coinShadowInstanced.count = renderCoinShadows ? visibleCoins : 0;
    this.coinShadowInstanced.visible = renderCoinShadows;
    if (visibleCoins > 0 || this.lastCoinInstanceCount > 0) {
      this.coinMetalInstanced.instanceMatrix.needsUpdate = true;
      this.coinDiscInstanced.instanceMatrix.needsUpdate = true;
      if (renderCoinShadows) {
        this.coinShadowInstanced.instanceMatrix.needsUpdate = true;
      }
    }
    this.lastCoinInstanceCount = visibleCoins;

    // 4. Sync 3D Skill Power-Ups via pre-warmed pool
    this.activePowerUpIds.clear();
    for (const pu of this.world.powerUps) {
      if (pu.collected) continue;
      this.activePowerUpIds.add(pu.id);
      let mesh = this.powerUpMeshes.get(pu.id);
      if (!mesh) {
        mesh = this.acquirePowerUpMesh(pu.type);
        this.powerUpMeshes.set(pu.id, mesh);
        this.powerUpMeshTypes.set(pu.id, pu.type);
      }
      const isDrone = pu.type === 'drone';
      mesh.position.set(
        laneToX(pu.lane),
        pu.y + Math.sin(timeSec * (isDrone ? 4.2 : 3.2)) * (isDrone ? 0.2 : 0.14),
        pu.z,
      );
      mesh.rotation.y = timeSec * (isDrone ? 1.85 : 2.5);
      mesh.rotation.z = Math.sin(timeSec * (isDrone ? 2.6 : 2.1) + pu.id) * (isDrone ? 0.08 : 0.14);
      if (isDrone && Array.isArray(mesh.userData.droneRotors)) {
        spinDroneRotors(mesh.userData.droneRotors as DroneRotorEntry[], dt, 34);
      }
    }
    for (const [id, mesh] of this.powerUpMeshes.entries()) {
      if (!this.activePowerUpIds.has(id)) {
        mesh.visible = false;
        const pType = this.powerUpMeshTypes.get(id);
        if (pType) this.freePowerUpPool[pType].push(mesh);
        this.powerUpMeshes.delete(id);
        this.powerUpMeshTypes.delete(id);
      }
    }

    // 5. Sync Overhead Tactical Drones & Plasma Laser Beam Attacks (pooled, zero mid-run allocation)
    const activeAttacks = this.world.droneLasers;
    for (let i = 0; i < this.droneLaserVisualPool.length; i++) {
      const slot = this.droneLaserVisualPool[i];
      const attack = i < activeAttacks.length ? activeAttacks[i] : null;
      if (!attack) {
        slot.visible = false;
        continue;
      }
      slot.visible = true;
      const droneMesh = slot.userData.droneMesh as THREE.Group;
      const droneScale = (slot.userData.droneScale as number) || 1.36;
      const nozzleMat = slot.userData.nozzleMat as THREE.MeshStandardMaterial;
      const muzzleOrb = slot.userData.muzzleOrb as THREE.Mesh;
      const muzzleOrbMat = slot.userData.muzzleOrbMat as THREE.MeshBasicMaterial;
      const sightline = slot.userData.sightline as THREE.Mesh;
      const sightlineMat = slot.userData.sightlineMat as THREE.MeshBasicMaterial;
      const beamCore = slot.userData.beamCore as THREE.Mesh;
      const beamCoreMat = slot.userData.beamCoreMat as THREE.MeshBasicMaterial;
      const beamHalo = slot.userData.beamHalo as THREE.Mesh;
      const beamHaloMat = slot.userData.beamHaloMat as THREE.MeshBasicMaterial;
      const reticleOuter = slot.userData.reticleOuter as THREE.Mesh;
      const reticleOuterMat = slot.userData.reticleOuterMat as THREE.MeshBasicMaterial;
      const reticleInner = slot.userData.reticleInner as THREE.Mesh;
      const reticleInnerMat = slot.userData.reticleInnerMat as THREE.MeshBasicMaterial;
      const scorch = slot.userData.scorch as THREE.Mesh;
      const scorchMat = slot.userData.scorchMat as THREE.MeshBasicMaterial;

      const hoverBob = Math.sin(timeSec * 7.5 + attack.id) * 0.11;
      const droneY = Math.max(2.35, attack.y + hoverBob);
      droneMesh.position.set(attack.x, droneY, attack.z);
      droneMesh.rotation.x = attack.phase === 'departing' ? -0.32 : 0.14;
      droneMesh.rotation.z = Math.sin(timeSec * 4.8 + attack.id) * 0.1;
      const rotors = droneMesh.userData.rotors as THREE.Group[] | undefined;
      if (rotors) {
        for (let r = 0; r < rotors.length; r++) {
          rotors[r].rotation.y += dt * 46;
        }
      }

      // Anchor laser beam & glowing muzzle orb directly to the visible ventral plasma cannon barrel
      const muzzleLocalY = (droneMesh.userData.muzzleLocalY as number) ?? -0.44;
      const muzzleLocalZ = (droneMesh.userData.muzzleLocalZ as number) ?? 0.08;
      const muzzleY = Math.max(0.8, droneY + muzzleLocalY * droneScale);
      const muzzleZ = attack.z + muzzleLocalZ * droneScale;
      const beamHeight = Math.max(0.75, muzzleY - 0.05);
      const beamCenterY = 0.05 + beamHeight * 0.5;

      if (attack.phase === 'locking') {
        const lockProgress = 1 - Math.max(0, attack.phaseTimer) / Math.max(0.1, attack.lockDuration);
        const pulse = 0.55 + 0.45 * Math.sin(timeSec * (14 + lockProgress * 18));
        nozzleMat.emissiveIntensity = 2.4 + lockProgress * 5.0;

        muzzleOrb.visible = true;
        muzzleOrb.position.set(attack.x, muzzleY, muzzleZ);
        muzzleOrb.scale.setScalar(0.55 + lockProgress * 0.65 + pulse * 0.16);
        muzzleOrbMat.color.setHex(0xff3864);
        muzzleOrbMat.opacity = 0.45 + lockProgress * 0.45;

        sightline.visible = true;
        sightline.position.set(attack.x, beamCenterY, muzzleZ);
        sightline.scale.set(1 + lockProgress * 0.9, beamHeight, 1 + lockProgress * 0.9);
        sightlineMat.opacity = 0.42 + pulse * 0.52;

        beamCore.visible = false;
        beamHalo.visible = false;
        scorch.visible = false;

        reticleOuter.visible = true;
        reticleOuter.position.set(attack.x, 0.055, muzzleZ);
        reticleOuter.rotation.z = timeSec * (2.6 + lockProgress * 4.0);
        const outerScale = 1.28 - lockProgress * 0.32;
        reticleOuter.scale.setScalar(outerScale);
        reticleOuterMat.opacity = 0.55 + pulse * 0.42;

        reticleInner.visible = true;
        reticleInner.position.set(attack.x, 0.06, muzzleZ);
        reticleInner.rotation.z = -timeSec * 4.2;
        reticleInner.scale.setScalar(1.45 - lockProgress * 0.72);
        reticleInnerMat.opacity = 0.68 + lockProgress * 0.32;
      } else if (attack.phase === 'firing') {
        const firePulse = 0.84 + 0.16 * Math.sin(timeSec * 48 + attack.id);
        nozzleMat.emissiveIntensity = 8.5;

        muzzleOrb.visible = true;
        muzzleOrb.position.set(attack.x, muzzleY, muzzleZ);
        muzzleOrb.scale.setScalar(1.38 * firePulse);
        muzzleOrbMat.color.setHex(0xfff1f2);
        muzzleOrbMat.opacity = 0.96;

        sightline.visible = false;
        reticleInner.visible = false;

        beamCore.visible = true;
        beamCore.position.set(attack.x, beamCenterY, muzzleZ);
        beamCore.scale.set(firePulse * 1.18, beamHeight, firePulse * 1.18);
        beamCoreMat.opacity = 0.98;

        beamHalo.visible = true;
        beamHalo.position.set(attack.x, beamCenterY, muzzleZ);
        beamHalo.scale.set(firePulse * 1.3, beamHeight, firePulse * 1.3);
        beamHaloMat.opacity = 0.68;

        reticleOuter.visible = true;
        reticleOuter.position.set(attack.x, 0.055, muzzleZ);
        reticleOuter.scale.setScalar(1.15 * firePulse);
        reticleOuterMat.opacity = 0.94;

        scorch.visible = true;
        scorch.position.set(attack.x, 0.048, muzzleZ);
        scorch.scale.set(1.18 * firePulse, 1, Math.max(1.2, attack.beamLength * 0.26));
        scorchMat.opacity = 0.82;
      } else {
        // 'departing': disengage beam cleanly as tactical hunter climbs away
        nozzleMat.emissiveIntensity = 0.9;
        muzzleOrb.visible = false;
        sightline.visible = false;
        beamCore.visible = false;
        beamHalo.visible = false;
        reticleOuter.visible = false;
        reticleInner.visible = false;
        scorch.visible = false;
      }
    }
  }

  private clearDynamicMeshes(): void {
    for (const [id, m] of this.obstacleMeshes.entries()) {
      m.visible = false;
      const obsType = this.obstacleMeshTypes.get(id);
      if (obsType) this.freeObstaclePool[obsType].push(m);
    }
    this.obstacleMeshes.clear();
    this.obstacleMeshTypes.clear();

    this.coinMetalInstanced.count = 0;
    this.coinDiscInstanced.count = 0;
    this.coinShadowInstanced.count = 0;
    this.lastCoinInstanceCount = 0;

    for (const [id, m] of this.powerUpMeshes.entries()) {
      m.visible = false;
      const pType = this.powerUpMeshTypes.get(id);
      if (pType) this.freePowerUpPool[pType].push(m);
    }
    this.powerUpMeshes.clear();
    this.powerUpMeshTypes.clear();

    for (let i = 0; i < this.droneLaserVisualPool.length; i++) {
      this.droneLaserVisualPool[i].visible = false;
    }
  }

  public updateSaveData(save: PersistentSaveData): void {
    this.saveData = {
      ...save,
      weatherMode: 'auto',
      timeOfDay: 'auto',
    };
    this.world.weatherMode = 'auto';
    this.world.timeOfDay = 'auto';
    const nextBoardSpeedLevel = Math.max(1, Math.min(5, Math.round(save.boardSpeedLevel ?? 1)));
    this.world.player.boardSpeedLevel = nextBoardSpeedLevel;
    this.world.player.boardSpeedMultiplier = getHoverboardSpeedMultiplier(nextBoardSpeedLevel);
    this.controlSensitivity = save.controlSensitivity ?? 50;
    this.applyGraphicsSettings(save.graphicsQuality ?? 'high', save.targetFps ?? 60);
    this.syncActiveArmsRig();
    const boardSkin = getBoardSkinConfig(save.equippedBoardSkin);
    this.hoverboardGlowMat.color.setHex(boardSkin.primaryHex);
    this.hoverboardGlowMat.emissive.setHex(boardSkin.primaryHex);
    this.hoverboardGlbRig?.applySkin(boardSkin.primaryHex, boardSkin.secondaryHex);
    applyBoardSkinToGroup(this.hoverboardMesh, boardSkin);
    soundEngine.setAudioPreferences(save.musicEnabled ?? !save.muted, save.sfxEnabled ?? !save.muted);
    this.refreshRandomizedBillboards('all');
    if (this.gameState === 'playing') {
      this.callbacks.onHUDUpdate(this.buildCurrentHUDState());
    }
  }

  public setControlSensitivity(sensitivity: number): void {
    this.controlSensitivity = Math.max(10, Math.min(100, Math.round(sensitivity)));
  }

  public applyGraphicsSettings(quality: GraphicsQuality, targetFps: TargetFps): void {
    this.graphicsQuality = quality;
    this.targetFps = targetFps;
    if (quality === 'high') {
      this.bloomDisabledForSession = false;
    }
    if (!this.renderer || this.disposed) return;
    if (!this.isSoftwareGl) {
      this.lastAdaptiveDegraded = false;
      const baseDpr = resolveOptimalDpr(
        quality,
        window.devicePixelRatio || 1,
        false,
        this.isMobileDevice,
      );
      const dpr = Math.min(baseDpr, this.isMobileDevice ? 1.1 : 1.35);
      this.renderer.setPixelRatio(dpr);
      this.renderer.shadowMap.enabled =
        !this.isMobileDevice && !this.cityGlbActive && quality !== 'low';
      this.renderer.shadowMap.needsUpdate = this.renderer.shadowMap.enabled;
      if (this.composer) {
        const width = Math.max(1, this.container.clientWidth || window.innerWidth);
        const height = Math.max(1, this.container.clientHeight || window.innerHeight);
        this.composerDpr = Math.min(dpr, 1.0);
        this.composer.setPixelRatio(this.composerDpr);
        this.composer.setSize(width, height);
        if (this.bloomPass) {
          this.bloomPass.setSize(
            Math.max(1, Math.floor(width * 0.25)),
            Math.max(1, Math.floor(height * 0.25)),
          );
        }
      }
    }
  }

  public setLiveLeaderboard(entries: LiveLcdLeaderboardEntry[]): void {
    this.liveLeaderboardEntries = entries.slice(0, 6);
    if (this.textures?.lcdLeaderboard) {
      updateBuildingLcdLeaderboard(
        this.textures.lcdLeaderboard,
        this.liveLeaderboardEntries,
        this.saveData.playerName,
        this.world?.player?.distance ?? 0,
        this.elapsedSec,
      );
    }
    this.refreshRandomizedBillboards('building');
  }

  public setArenaBillboardSubtitle(subtitle: string): void {
    if (this.cityGlbActive && !this.cityGlbFailed) return;
    if (this.textures?.sectorBillboard) {
      updateArenaBillboardTexture(this.textures.sectorBillboard, subtitle);
    }
  }

  private refreshRandomizedBillboards(slot: 'building' | 'road' | 'ticker' | 'all' = 'all'): void {
    if (!this.textures || (this.cityGlbActive && !this.cityGlbFailed)) return;
    const activeZone = getZoneForDistance(this.world?.player?.distance ?? 0);
    const pool = buildBillboardAdPool({
      region: this.regionProfile,
      recentMatches: this.saveData?.recentMatches ?? [],
      leaderboard: this.liveLeaderboardEntries,
      playerName: this.saveData?.playerName ?? 'RUNNER',
      zoneName: activeZone.name,
    });

    if (slot === 'building' || slot === 'all') {
      const buildingPool = pool.filter((item) => item.id !== this.lastRoadAdId);
      const preferWinner = slot === 'all' ? 'winner_highlight' : Math.random() < 0.6 ? 'winner_highlight' : 'cyber_promo';
      const ad = pickRandomizedBillboardAd(buildingPool.length > 0 ? buildingPool : pool, this.lastBuildingAdId, preferWinner);
      this.lastBuildingAdId = ad.id;
      updateBillboardAdTexture(this.textures.apexArenaBillboard, ad, this.runElapsedSec);
    }
    if (slot === 'road' || slot === 'all') {
      const roadPool = pool.filter((item) => item.id !== this.lastBuildingAdId);
      const preferRoad = slot === 'all' ? 'cyber_promo' : Math.random() < 0.68 ? 'cyber_promo' : 'winner_highlight';
      const ad = pickRandomizedBillboardAd(roadPool.length > 0 ? roadPool : pool, this.lastRoadAdId, preferRoad);
      this.lastRoadAdId = ad.id;
      updateBillboardAdTexture(this.textures.sectorBillboard, ad, this.runElapsedSec);
    }
    if (slot === 'ticker' || slot === 'all') {
      const tickerPool = pool.filter(
        (item) => item.id !== this.lastBuildingAdId && item.id !== this.lastRoadAdId,
      );
      const preferTicker = Math.random() < 0.5 ? 'cyber_promo' : 'winner_highlight';
      const ad = pickRandomizedBillboardAd(tickerPool.length > 0 ? tickerPool : pool, this.lastTickerAdId, preferTicker);
      this.lastTickerAdId = ad.id;
      updateBillboardAdTexture(this.textures.lcdLoading, ad, this.runElapsedSec);
    }
  }

  public startNewRun(): void {
    this.clearDynamicMeshes();
    if (this.cityGlbFailed) {
      if (!this.cityGlbFallbackBuilt) {
        this.activateProceduralCityFallback();
      } else {
        this.trackGenerator.reset(0);
        this.trackSegments = this.trackGenerator.getActiveSegments();
      }
      for (const seg of this.trackSegments) {
        seg.visible = true;
      }
    } else {
      for (const seg of this.trackSegments) {
        seg.visible = false;
      }
    }
    if (this.groundPlane) {
      this.groundPlane.position.y = this.cityGlbActive ? -0.45 : -0.02;
    }
    this.syncCityGlbTiles(0);
    this.world = createRunnerWorld(this.saveData, Math.floor(Math.random() * 999999) + 1);
    this.syncActiveArmsRig();
    this.snapAtmosphere = true;
    this.runElapsedSec = 0;
    this.peakSpeedKmh = Math.round(this.world.player.speed * 3.6);
    this.gameState = 'playing';
    this.renderLoopActive = true;
    this.hasDownscaledDprThisRun = false;
    this.lastAdaptiveDegraded = false;
    this.perfGovernor.reset();
    if (!this.isSoftwareGl) {
      const rawDpr = resolveOptimalDpr(
        this.graphicsQuality,
        window.devicePixelRatio || 1,
        false,
        this.isMobileDevice,
      );
      const baseDpr = Math.min(rawDpr, this.isMobileDevice ? 1.1 : 1.35);
      if (Math.abs(this.renderer.getPixelRatio() - baseDpr) > 0.02) {
        this.renderer.setPixelRatio(baseDpr);
      }
    }
    this.lastTime = performance.now();
    this.scheduleNextTick(this.isSoftwareGl);
    this.hudSyncTimer = 0;
    this.districtUpdateTimer = 0;
    this.trackSegmentsHiddenForGlb = false;
    resetHandsPhysicsState(this.handsPhysics);
    this.armSmoothPosX = 0;
    this.armSmoothPosY = 0;
    this.armSmoothPitchX = 0;
    this.armSmoothRollZ = 0;
    this.armPrevLaneVel = 0;
    this.armWristImpulseX = 0;
    this.armWristImpulseZ = 0;
    this.slideSparkTimer = 0;
    this.lastFootstepIndex = 0;
    this.afterburnerIntensity = 0;
    this.afterburnerEmitTimer = 0;
    this.motionBlurStrength = 0;
    this.prevCamX = 0;
    this.prevCamY = 1.75;
    this.smoothCamVelX = 0;
    this.smoothCamVelY = 0;
    this.camSmoothLookX = 0;
    this.camSmoothLookY = 1.48;
    this.camSmoothRoll = 0;
    this.carHornTriggeredIds.clear();
    this.crossTrainHornIds.clear();
    this.crossTrainCloseHornIds.clear();
    this.crossTrainBrakeIds.clear();
    this.carPassedIds.clear();
    this.nearMissIds.clear();
    this.jumpedObstacleIds.clear();
    this.pendingDeathCrashTimer = 0;
    this.pendingDeathRunStats = null;
    this.deathSlumpProgress = 0;
    this.resetDeathBlast();
    this.resetStuntCombo();
    this.runNearMissCount = 0;
    this.runBestStuntCombo = 0;
    this.prevTargetLane = 0;
    this.passBuffetTimer = 0;
    this.passBuffetStrength = 0;
    this.carFlashTimers.clear();
    if (this.dipperFlashLight) this.dipperFlashLight.intensity = 0;
    if (this.sunRaysGroup) this.sunRaysGroup.visible = false;
    this.robotLegs.group.visible = false;
    this.camera.rotation.set(0, 0, 0);
    // Immediately synchronize sky theme, lighting exposure, and HDR bloom thresholds for Frame 1 of the run
    this.updateDistrictAndWeather(0.016, this.world.player.speed * 3.6, 0, 0);
    if (!this.isMobileDevice && (!this.cityGlbActive || this.cityGlbFailed)) {
      this.refreshRandomizedBillboards('all');
    }
    soundEngine.unlock();
    soundEngine.startMusic();
    this.callbacks.onHUDUpdate(this.buildCurrentHUDState());
  }

  public triggerZoneEventNow(eventId?: ZoneEventId): void {
    if (this.gameState !== 'playing' || !this.world.player.alive) return;
    triggerZoneEvent(this.world, eventId);
    triggerHaptic([24, 28, 42]);
    this.callbacks.onHUDUpdate(this.buildCurrentHUDState());
  }

  private buildCurrentHUDState(): HUDState {
    if (this.elapsedSec - this.lastClockRefreshSec >= 30) {
      this.lastClockRefreshSec = this.elapsedSec;
      this.cachedClockDate = new Date();
    }
    return {
      ...extractHUDState(
        this.world.player,
        'auto',
        'auto',
        this.runElapsedSec,
        this.cachedClockDate,
        {
          count: this.stuntComboCount,
          timer: this.stuntComboTimer,
          reason: this.stuntComboReason,
        },
        this.world.eventsSurvived,
        this.world.skyCars,
      ),
      obstaclesJumped: this.jumpedObstacleIds.size,
    };
  }

  private recordStuntCombo(reason: Exclude<StuntComboReason, ''>): void {
    this.stuntComboCount += 1;
    if (this.stuntComboCount > this.runBestStuntCombo) {
      this.runBestStuntCombo = this.stuntComboCount;
    }
    this.stuntComboTimer = STUNT_COMBO_DECAY_SEC;
    this.stuntComboReason = reason;
    const bonusPoints = computeStuntComboBonusPoints(
      reason,
      this.stuntComboCount,
      this.world.player.multiplierTimer > 0,
    );
    this.world.player.score += bonusPoints;
    this.callbacks.onHUDUpdate(this.buildCurrentHUDState());
  }

  private resetStuntCombo(): void {
    this.stuntComboCount = 0;
    this.stuntComboTimer = 0;
    this.stuntComboReason = '';
  }

  public completeSquadVictory(): void {
    if (this.gameState !== 'playing' && this.gameState !== 'gameover') return;
    const p = this.world.player;
    soundEngine.stopMusic();
    this.callbacks.onHitFlash('cyan');
    this.spawnParticleBurst(p.x - 1.0, 2.0, p.z - 2.0, 16, 0x22d3ee, 9.5);
    this.spawnParticleBurst(p.x + 1.0, 2.0, p.z - 2.0, 16, 0xfacc15, 9.5);
    this.gameState = 'gameover';
  }

  public getCurrentRunStats(): RunStats {
    const p = this.world.player;
    const hud = extractHUDState(
      p,
      'auto',
      'auto',
      this.runElapsedSec,
      this.cachedClockDate,
      undefined,
      this.world.eventsSurvived,
    );
    return {
      score: hud.score,
      distance: hud.distance,
      coinsEarned: hud.runCoins,
      topSpeedKmh: Math.max(this.peakSpeedKmh, hud.speedKmh),
      isNewHighScore: hud.score > this.saveData.highScore && hud.score > 0,
      revivedOnce: p.revivedOnce,
      nearMisses: this.runNearMissCount,
      eventsSurvived: this.world.eventsSurvived,
      bestStuntCombo: this.runBestStuntCombo,
      obstaclesJumped: this.jumpedObstacleIds.size,
    };
  }

  public setPaused(paused: boolean): void {
    if (
      this.gameState === 'intro' ||
      this.gameState === 'loading' ||
      this.gameState === 'title' ||
      this.gameState === 'splash' ||
      this.gameState === 'matchmaking' ||
      this.gameState === 'gameover'
    ) {
      return;
    }
    if (paused) {
      this.gameState = 'paused';
      soundEngine.stopMusic();
    } else {
      this.gameState = 'playing';
      this.renderLoopActive = true;
      this.lastTime = performance.now();
      this.scheduleNextTick(this.isSoftwareGl);
      soundEngine.startMusic();
    }
  }

  public returnToTitle(): void {
    this.clearDynamicMeshes();
    this.world = createRunnerWorld(this.saveData);
    this.titleTourZ = 0;
    if (this.cityGlbFailed && this.cityGlbFallbackBuilt) {
      this.trackGenerator.reset(0);
      this.trackSegments = this.trackGenerator.getActiveSegments();
      for (const seg of this.trackSegments) {
        seg.visible = true;
      }
    }
    this.syncCityGlbTiles(0);
    this.hoverboardMesh.visible = false;
    this.robotArms.group.visible = false;
    this.robotLegs.group.visible = false;
    this.slideSparkTimer = 0;
    this.jumpedObstacleIds.clear();
    this.resetStuntCombo();
    this.resetDeathBlast();
    this.passBuffetTimer = 0;
    this.passBuffetStrength = 0;
    if (this.dipperFlashLight) this.dipperFlashLight.intensity = 0;
    this.gameState = 'title';
    soundEngine.stopMusic();
  }

  public reviveCurrentRun(): void {
    revivePlayer(this.world);
    this.pendingDeathCrashTimer = 0;
    this.pendingDeathRunStats = null;
    this.deathSlumpProgress = 0;
    this.resetDeathBlast();
    this.resetStuntCombo();
    this.gameState = 'playing';
    this.renderLoopActive = true;
    this.lastTime = performance.now();
    this.scheduleNextTick(this.isSoftwareGl);
    soundEngine.unlock();
    soundEngine.startMusic();
    soundEngine.playPowerUp();
    this.callbacks.onHitFlash('cyan');
    this.callbacks.onHUDUpdate(this.buildCurrentHUDState());
  }

  public triggerHoverboard(): void {
    soundEngine.unlock();
    if (this.gameState === 'playing') {
      queueHoverboard(this.world);
    }
  }

  public triggerAction(action: 'left' | 'right' | 'jump' | 'slide' | 'hoverboard'): void {
    soundEngine.unlock();
    if (this.gameState !== 'playing') return;
    if (action === 'left') queueLaneSwitch(this.world, -1);
    else if (action === 'right') queueLaneSwitch(this.world, 1);
    else if (action === 'jump') queueJump(this.world);
    else if (action === 'slide') queueSlide(this.world);
    else if (action === 'hoverboard') queueHoverboard(this.world);
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      // Only manually skip frames in 30 FPS power-saver mode; 60/90 FPS lock directly to native display vsync (zero 60Hz jitter skip)
      if (!this.isSoftwareGl && this.gameState === 'playing' && this.targetFps <= 30) {
        const minFrameIntervalMs = 1000 / 30 - 2.0;
        if (now - this.lastRenderTimeMs < minFrameIntervalMs) {
          this.scheduleNextTick(false);
          return;
        }
      }
      this.lastRenderTimeMs = now;
      const rawFrameMs = now - this.lastTime;
      const rawDt = rawFrameMs / 1000;
      this.lastTime = now;
      if (this.gameState === 'playing' && !this.isSoftwareGl) {
        this.perfGovernor.recordFrameMs(rawFrameMs);
      }
      const govSnap = this.perfGovernor.getSnapshot();
      // Shed optional FX smoothly via govSnap.degraded without resizing the WebGL backbuffer mid-run (prevents GPU freeze hitches)
      if (!this.isSoftwareGl && govSnap.degraded && !this.hasDownscaledDprThisRun) {
        this.hasDownscaledDprThisRun = true;
        this.lastAdaptiveDegraded = true;
      }
      // Smoothly clamp and EMA-filter dt to eliminate micro-jitter feel during high-speed forward track scrolling
      const clampedDt = Math.min(Math.max(rawDt, 0.001), 0.033);
      if (rawDt > 0.08) {
        this.smoothedDt = clampedDt;
      } else {
        this.smoothedDt += (clampedDt - this.smoothedDt) * 0.24;
      }
      const dt = this.smoothedDt;
      const timeSec = now / 1000;
      this.elapsedSec += dt;

      // Round-robin live update for Randomized In-Game City Billboards
      // Skipped on mobile and during fast sprints (>78 km/h) so Canvas2D texImage2D uploads never cause micro-stutters
      if (
        this.gameState === 'playing' &&
        this.textures &&
        this.graphicsQuality !== 'low' &&
        !this.isMobileDevice &&
        !govSnap.degraded &&
        this.world.player.speed * 3.6 <= 78
      ) {
        this.lcdSyncTimer += dt;
        const lcdInterval = govSnap.lcdUpdateIntervalSec * (this.isMobileDevice ? 3.2 : 1.8);
        if (this.lcdSyncTimer >= lcdInterval) {
          this.lcdSyncTimer = 0;
          const ch = this.lcdChannelCursor++ % 4;
          if (ch === 0) {
            this.refreshRandomizedBillboards('ticker');
          } else if (ch === 1) {
            this.refreshRandomizedBillboards('road');
          } else if (ch === 2) {
            this.refreshRandomizedBillboards('building');
          } else {
            updateBuildingLcdLeaderboard(
              this.textures.lcdLeaderboard,
              this.liveLeaderboardEntries,
              this.saveData.playerName,
              this.world.player.distance,
              this.runElapsedSec,
            );
          }
        }
      }

      // Respect State Manager GPU gating: completely stop scheduling 3D renders behind opaque menus/shop/lobby
      const inMenuState =
        this.gameState === 'intro' ||
        this.gameState === 'loading' ||
        this.gameState === 'title' ||
        this.gameState === 'splash' ||
        this.gameState === 'matchmaking';
      const hasPendingDeathFx =
        this.gameState === 'gameover' &&
        (this.collisionShakeTimer > 0 ||
          this.pendingDeathCrashTimer > 0 ||
          this.deathChromaticTimer > 0);
      if (inMenuState || (!this.renderLoopActive && !hasPendingDeathFx)) {
        this.loopScheduled = false;
        return;
      } else if (this.gameState === 'playing') {
        this.runElapsedSec += dt;
        const events = stepRunnerSimulation(this.world, dt);
        const p = this.world.player;

        // Audio, Haptics & Clean Unobstructed Gameplay Feedback (camera-front coin/pickup particle bursts removed)
        if (events.laneSwitched) {
          const cutDir = p.targetLane > this.prevTargetLane ? 1 : -1;
          const pan = cutDir * 0.55;
          this.prevTargetLane = p.targetLane;
          soundEngine.playLaneSwitch(pan);
          triggerHaptic(12);
          // Crisp lateral weight-transfer micro-shake on snappy lane switch
          if (this.collisionShakeTimer <= 0.04) {
            this.collisionShakeDuration = 0.11;
            this.collisionShakeTimer = 0.11;
            this.collisionShakeMagnitude = 0.036 * this.screenShakeScale;
          }
          // Grounded sneaker push-off asphalt micro-dust behind player feet (keeps camera sightline 100% clear)
          if (p.isGrounded && p.hoverboardTimer <= 0 && !govSnap.degraded) {
            const isWetRoad = this.currentActiveWeather === 'rain' || this.currentActiveWeather === 'storm';
            this.spawnParticleBurst(
              p.x - cutDir * 0.35,
              0.08,
              p.z + 0.35,
              this.isMobileDevice ? 2 : 3,
              isWetRoad ? 0xbae6fd : 0xcbd5e1,
              2.6,
            );
          }
        }
        if (events.vaulted) {
          const isTwoHand = events.vaultStyle === 'kong' || events.vaultStyle === 'dash_vault';
          soundEngine.playBarrierVault(isTwoHand);
          triggerHaptic(isTwoHand ? [16, 18, 16] : 16);
          if (p.vaultBarrierId >= 0 && !this.jumpedObstacleIds.has(p.vaultBarrierId)) {
            this.jumpedObstacleIds.add(p.vaultBarrierId);
            this.recordStuntCombo('OBSTACLE JUMP');
          }
        } else if (events.jumped) {
          const jumpSpeedRatio = THREE.MathUtils.clamp(
            (p.speed - p.baseSpeed) / Math.max(1, p.maxSpeed - p.baseSpeed),
            0,
            1,
          );
          soundEngine.playJump(jumpSpeedRatio);
          triggerHaptic(10);
          // Explosive jump push-off camera micro-kick
          if (this.collisionShakeTimer <= 0.04) {
            this.collisionShakeDuration = 0.13;
            this.collisionShakeTimer = 0.13;
            this.collisionShakeMagnitude = 0.048 * this.screenShakeScale;
          }
          // Grounded sneaker push-off dust/spray strictly behind takeoff foot for authentic jump feel (zero lens obstruction)
          if (p.hoverboardTimer <= 0 && !govSnap.degraded) {
            const isWetRoad = this.currentActiveWeather === 'rain' || this.currentActiveWeather === 'storm';
            this.spawnParticleBurst(
              p.x + (p.jumpSide || 1) * 0.2,
              0.07,
              p.z + 0.36,
              this.isMobileDevice ? 2 : 4,
              isWetRoad ? 0xbae6fd : 0xcbd5e1,
              3.2,
            );
          }
        }
        if (events.slid) {
          const slideSpeedRatio = THREE.MathUtils.clamp(
            (p.speed - p.baseSpeed) / Math.max(1, p.maxSpeed - p.baseSpeed),
            0,
            1,
          );
          soundEngine.playSlide(slideSpeedRatio);
          triggerHaptic([12, 10]);
          // Realistic hip-drop asphalt skid shock when dropping into slide
          if (this.collisionShakeTimer <= 0.05) {
            this.collisionShakeDuration = 0.16;
            this.collisionShakeTimer = 0.16;
            this.collisionShakeMagnitude = 0.058 * this.screenShakeScale;
          }
          // Initial parkour hip-drop asphalt skid puff strictly behind boots
          if (p.hoverboardTimer <= 0 && !govSnap.degraded) {
            const isWetRoad = this.currentActiveWeather === 'rain' || this.currentActiveWeather === 'storm';
            this.spawnParticleBurst(
              p.x + (p.slideSide || 1) * 0.26,
              0.06,
              p.z + 0.42,
              this.isMobileDevice ? 3 : 5,
              isWetRoad ? 0xbae6fd : 0x94a3b8,
              3.4,
            );
          }
        }
        if (events.fastFell) {
          soundEngine.playFastFallDive();
          triggerHaptic(14);
        }
        if (events.landed) {
          const impact = events.landingImpact || 0.88;
          soundEngine.playLandingThud(impact);
          triggerHaptic(impact >= 0.95 ? [16, 10] : 10);
          // Dual-sneaker asphalt impact dust/spray strictly behind landing feet
          if (p.hoverboardTimer <= 0 && !govSnap.degraded) {
            const isWetRoad = this.currentActiveWeather === 'rain' || this.currentActiveWeather === 'storm';
            const landColor = isWetRoad ? 0xbae6fd : 0xcbd5e1;
            const landCount = this.isMobileDevice ? 2 : 3;
            this.spawnParticleBurst(p.x - 0.22, 0.06, p.z + 0.32, landCount, landColor, 2.8 + impact * 1.4);
            this.spawnParticleBurst(p.x + 0.22, 0.06, p.z + 0.32, landCount, landColor, 2.8 + impact * 1.4);
          }
          if (this.collisionShakeTimer <= 0.05) {
            this.collisionShakeDuration = 0.19;
            this.collisionShakeTimer = 0.19;
            this.collisionShakeMagnitude = (0.066 + impact * 0.042) * this.screenShakeScale;
          }
        }

        // Continuous subtle tarmac friction wake behind boots during active ground parkour slide (100% clear sightline)
        if (p.alive && p.isSliding && p.isGrounded && p.hoverboardTimer <= 0 && !govSnap.degraded) {
          this.slideSparkTimer += dt;
          const slideWakeInterval = this.isMobileDevice ? 0.075 : 0.052;
          if (this.slideSparkTimer >= slideWakeInterval) {
            this.slideSparkTimer = 0;
            const isWetRoad = this.currentActiveWeather === 'rain' || this.currentActiveWeather === 'storm';
            this.spawnParticleBurst(
              p.x + (p.slideSide || 1) * 0.22,
              0.05,
              p.z + 0.48,
              this.isMobileDevice ? 1 : 2,
              isWetRoad ? 0xbae6fd : 0x94a3b8,
              2.6 + Math.min(2.0, (p.speed - p.baseSpeed) * 0.08),
            );
          }
        } else {
          this.slideSparkTimer = 0;
        }
        if (events.coinsCollected > 0) {
          soundEngine.playCoin(p.comboCount);
          triggerHaptic(8);
          const isMultiplied = p.multiplierTimer > 0;
          if (!govSnap.degraded) {
            const burstCount = Math.min(3, this.world.collectedCoinEventCount);
            if (burstCount > 0) {
              for (let c = 0; c < burstCount; c++) {
                const base = c * 3;
                this.spawnCoinBurstParticles(
                  this.world.collectedCoinCoords[base],
                  this.world.collectedCoinCoords[base + 1],
                  this.world.collectedCoinCoords[base + 2],
                  isMultiplied,
                  p.comboCount,
                );
              }
            } else {
              this.spawnCoinBurstParticles(p.x, p.y + 1.05, p.z - 1.5, isMultiplied, p.comboCount);
            }
          }
          this.callbacks.onCoinEarned?.(events.coinsCollected, p.comboCount, isMultiplied);
        }
        if (events.powerUpsCollected.length > 0) {
          const hasNonDrone = events.powerUpsCollected.some((t) => t !== 'drone');
          if (hasNonDrone) {
            soundEngine.playPowerUp();
            triggerHaptic([18, 25, 18]);
          }
        }
        if (events.droneActivated) {
          soundEngine.playZoneEventStart('drone_rush');
          triggerHaptic([26, 20, 48]);
          this.collisionShakeDuration = 0.24;
          this.collisionShakeTimer = 0.24;
          this.collisionShakeMagnitude = 0.095 * this.screenShakeScale;
          if (!govSnap.degraded) {
            this.spawnParticleBurst(p.x, p.y + 1.25, p.z - 1.2, 12, 0x22d3ee, 8.5);
            this.spawnParticleBurst(p.x, p.y + 1.15, p.z - 1.0, 8, 0xfacc15, 7.0);
          }
          this.callbacks.onHUDUpdate(this.buildCurrentHUDState());
        }
        if (events.flyingCarCrash) {
          soundEngine.playNitroSmash();
          triggerHaptic([90, 40, 120]);
          if (!govSnap.degraded) {
            this.spawnParticleBurst(p.x, p.y + 0.95, p.z - 2.0, 18, 0xf97316, 13.5);
            this.spawnParticleBurst(p.x, p.y + 1.05, p.z - 1.8, 12, 0x38bdf8, 11.5);
          }
        }
        if (events.hoverboardActivated) {
          soundEngine.playHoverboardActivate();
          triggerHaptic([20, 30, 20]);
          if (this.collisionShakeTimer <= 0.06) {
            this.collisionShakeDuration = 0.20;
            this.collisionShakeTimer = 0.20;
            this.collisionShakeMagnitude = 0.075 * this.screenShakeScale;
          }
        }
        if (events.zoneEventStarted) {
          triggerHaptic([24, 28, 42]);
          if (this.collisionShakeTimer <= 0.06) {
            this.collisionShakeDuration = 0.28;
            this.collisionShakeTimer = 0.28;
            this.collisionShakeMagnitude = 0.095 * this.screenShakeScale;
          }
          this.callbacks.onHUDUpdate(this.buildCurrentHUDState());
        } else if (events.speedSurgeTriggered) {
          triggerHaptic(18);
        }
        if (events.zoneEventEnded) {
          this.callbacks.onHUDUpdate(this.buildCurrentHUDState());
        }
        if (events.droneLaserWarning) {
          triggerHaptic(10);
        }
        if (events.droneLaserFired) {
          const firingDrone = this.world.droneLasers.find((d) => d.phase === 'firing');
          const firePan = firingDrone
            ? THREE.MathUtils.clamp((firingDrone.x - p.x) / 5.5, -0.85, 0.85)
            : 0;
          soundEngine.playDroneLaserFire(firePan);
          triggerHaptic([16, 20]);
          if (this.collisionShakeTimer <= 0.05) {
            this.collisionShakeDuration = 0.22;
            this.collisionShakeTimer = 0.22;
            this.collisionShakeMagnitude = 0.085 * this.screenShakeScale;
          }
        }
        if (events.shieldSavedCrash) {
          this.resetStuntCombo();
          soundEngine.playShieldSave();
          triggerHaptic([40, 30, 60]);
          this.collisionShakeDuration = 0.34;
          this.collisionShakeTimer = 0.34;
          this.collisionShakeMagnitude = 0.22 * this.screenShakeScale;
        }

        // Realistic Rhythmic Player Footstep Sound FX + subtle ground-contact kick synced to sprint stride phase
        if (p.alive && p.isGrounded && !p.isSliding && p.hoverboardTimer <= 0) {
          const stepIndex = Math.floor(p.bobPhase / Math.PI);
          if (stepIndex > this.lastFootstepIndex) {
            this.lastFootstepIndex = stepIndex;
            const isLeftFoot = stepIndex % 2 === 0;
            const speedNorm = THREE.MathUtils.clamp(
              (p.speed - p.baseSpeed) / Math.max(1, p.maxSpeed - p.baseSpeed),
              0,
              1,
            );
            const isWet = this.currentActiveWeather === 'rain' || this.currentActiveWeather === 'storm';
            soundEngine.playFootstep(isLeftFoot, speedNorm, isWet);
            // Subtle asphalt dust / wet road kick behind alternating sneaker footfall
            if (!govSnap.degraded) {
              const footSide = isLeftFoot ? -0.24 : 0.24;
              this.spawnParticleBurst(
                p.x + footSide,
                0.06,
                p.z + 0.28,
                1,
                p.droneTimer > 0 ? 0x22d3ee : isWet ? 0xbae6fd : 0x94a3b8,
                1.8 + speedNorm * 1.4,
              );
            }
          }
        } else {
          this.lastFootstepIndex = Math.floor(p.bobPhase / Math.PI);
        }

        // Track peak run speed
        const curSpeedKmh = p.speed * 3.6;
        if (curSpeedKmh > this.peakSpeedKmh) {
          this.peakSpeedKmh = Math.round(curSpeedKmh);
        }

        if (events.crashed) {
          this.resetStuntCombo();
          soundEngine.playCrash();
          soundEngine.stopMusic();
          triggerHaptic([85, 35, 110]);
          this.callbacks.onHitFlash('death');
          this.collisionShakeDuration = 0.48;
          this.collisionShakeTimer = 0.48;
          this.collisionShakeMagnitude = 0.4 * this.screenShakeScale;
          this.collisionBaseCamX = p.x;
          this.collisionBaseCamY = getPlayerEyeHeight(p);
          this.collisionBaseCamZ = p.z;
          this.deathSlumpProgress = 0;

          // Crisp crash impact burst
          this.spawnDeathAdditiveBlast(p.x, p.y + 1.05, p.z - 1.35);
          this.spawnParticleBurst(p.x, p.y + 1.12, p.z - 1.45, 22, 0xf43f5e, 14.0);
          this.spawnParticleBurst(p.x, p.y + 1.02, p.z - 1.55, 16, 0xf97316, 12.0);
          this.spawnParticleBurst(p.x, p.y + 1.18, p.z - 1.35, 12, 0xe2e8f0, 15.0);
          this.spawnScrapMetalSparks(p.x, p.y + 0.9, p.z - 1.2, p.x >= 0 ? 1 : -1, 10, 1.0, p.speed);

          this.gameState = 'gameover';
          const hud = this.buildCurrentHUDState();
          this.callbacks.onHUDUpdate(hud);

          const finalStats: RunStats = {
            score: hud.score,
            distance: hud.distance,
            coinsEarned: hud.runCoins,
            topSpeedKmh: Math.max(this.peakSpeedKmh, hud.speedKmh),
            isNewHighScore: hud.score > this.saveData.highScore && hud.score > 0,
            revivedOnce: p.revivedOnce,
            nearMisses: this.runNearMissCount,
            eventsSurvived: this.world.eventsSurvived,
            bestStuntCombo: this.runBestStuntCombo,
            obstaclesJumped: this.jumpedObstacleIds.size,
          };

          // Brief snappy impact beat before transitioning directly to Game Over results
          if (this.isSoftwareGl) {
            this.callbacks.onGameOver(finalStats);
          } else {
            this.pendingDeathRunStats = finalStats;
            this.pendingDeathCrashTimer = 0.42;
          }
        }

        // Active Hoverboard stance (upright carving + stylish nose-up ollie jump & magnetic cushion landing; sliding disabled)
        if (p.hoverboardTimer > 0) {
          this.hoverboardMesh.visible = true;
          const landBounce = Math.min(0.14, p.landingImpulse * 0.11);
          const takeoffKick = Math.min(1, p.jumpTakeoffImpulse);
          const hoverBob = p.isGrounded
            ? Math.sin(timeSec * 6.8) * 0.028 + Math.cos(timeSec * 12.2) * 0.010
            : Math.sin(timeSec * 4.5) * 0.014;
          const boardY = p.y + 0.30 + hoverBob - landBounce - (!p.isGrounded ? 0.07 : 0);
          const boardZOffset = -1.02 + (!p.isGrounded ? 0.08 : 0);
          this.hoverboardMesh.position.set(p.x, boardY, p.z + boardZOffset);
          this.hoverboardMesh.rotation.z = p.cameraRoll * 2.1;
          this.hoverboardMesh.rotation.y = -p.cameraRoll * 0.48;
          // Nose points along -Z: positive rotation.x lifts nose UP on ollie jump, gently levels on landing
          const targetBoardPitch = !p.isGrounded
            ? THREE.MathUtils.clamp(p.vy * 0.015 + takeoffKick * 0.09, -0.10, 0.20)
            : 0.03 + Math.sin(timeSec * 6.2) * 0.012 - landBounce * 0.45;
          this.hoverboardMesh.rotation.x +=
            (targetBoardPitch - this.hoverboardMesh.rotation.x) * (1 - Math.exp(-16 * dt));

          const boardPulse = 0.5 + 0.5 * Math.sin(timeSec * 11.5);
          const flames = this.hoverboardMesh.userData.thrusterFlames as THREE.Mesh[] | undefined;
          if (flames) {
            const flameScale = 0.9 + Math.sin(timeSec * 30) * 0.32;
            const flameWidth = 0.96 + Math.cos(timeSec * 24) * 0.1;
            for (let i = 0; i < flames.length; i++) {
              flames[i].scale.set(flameWidth, flameScale, flameWidth);
            }
          }

          const activeAuraRing = this.hoverboardMesh.userData.activeAuraRing as
            | THREE.Mesh
            | undefined;
          const activeAuraMat = this.hoverboardMesh.userData.activeAuraMat as
            | THREE.MeshBasicMaterial
            | undefined;
          if (activeAuraRing && activeAuraMat) {
            const auraScale = 0.98 + boardPulse * 0.09;
            activeAuraRing.scale.set(0.84 * auraScale, 1, 1.56 * auraScale);
            activeAuraMat.opacity = 0.52 + boardPulse * 0.34;
          }

          const groundCushion = this.hoverboardMesh.userData.groundCushion as
            | THREE.Mesh
            | undefined;
          const groundCushionMat = this.hoverboardMesh.userData.groundCushionMat as
            | THREE.MeshBasicMaterial
            | undefined;
          if (groundCushion && groundCushionMat) {
            // Pin glow cushion toward asphalt plane so jump height attenuates it realistically
            groundCushion.position.y = Math.max(-2.6, -boardY + 0.04);
            const heightFade = THREE.MathUtils.clamp(1 - Math.max(0, p.y) * 0.38, 0.16, 1);
            const cushionScale = 0.94 + boardPulse * 0.12 + (1 - heightFade) * 0.25;
            groundCushion.scale.set(0.88 * cushionScale, 1, 1.54 * cushionScale);
            groundCushionMat.opacity = (0.34 + boardPulse * 0.28) * heightFade;
          }

          const noseFlareMat = this.hoverboardMesh.userData.noseFlareMat as
            | THREE.MeshBasicMaterial
            | undefined;
          if (noseFlareMat) {
            noseFlareMat.opacity = 0.45 + boardPulse * 0.45;
          }

          this.trailEmitTimer += dt;
          const hoverTrailInterval = this.isMobileDevice ? 0.028 : 0.016;
          if (this.trailEmitTimer >= hoverTrailInterval && !govSnap.degraded) {
            this.trailEmitTimer = 0;
            this.emitHoverboardThrusterTrail(p.x, p.y, p.z, p.speed, p.cameraRoll);
          }
        } else {
          this.hoverboardMesh.visible = false;
        }

        // Visual Max-Speed & Sky Drone Downwash Afterburner Effect
        const baseAfterburner = computeAfterburnerIntensity(
          p.speed,
          p.baseSpeed,
          p.maxSpeed,
          p.alive,
          p.hoverboardTimer > 0,
        );
        const targetAfterburner = p.alive && p.droneTimer > 0 ? 0.95 : baseAfterburner;
        this.afterburnerIntensity +=
          (targetAfterburner - this.afterburnerIntensity) * (1 - Math.exp(-8 * dt));
        if (this.afterburnerIntensity > 0.04 && !govSnap.degraded) {
          this.afterburnerEmitTimer += dt;
          const emitInterval = this.isMobileDevice
            ? THREE.MathUtils.lerp(0.085, 0.032, this.afterburnerIntensity)
            : THREE.MathUtils.lerp(0.06, 0.02, this.afterburnerIntensity);
          if (this.afterburnerEmitTimer >= emitInterval) {
            this.afterburnerEmitTimer = 0;
            this.emitAfterburnerTrail(
              p.x,
              p.y,
              p.z,
              this.afterburnerIntensity,
              p.hoverboardTimer > 0,
              p.droneTimer > 0,
            );
          }
        }

        // Speed-scaled camera screen-shake intensity parameter hooked into the main FPS camera controller
        const speedKmh = p.speed * 3.6;
        const targetScreenShake =
          computeScreenShakeIntensity(speedKmh, p.alive, p.hoverboardTimer > 0) * this.screenShakeScale;
        this.screenShakeIntensity +=
          (targetScreenShake - this.screenShakeIntensity) * (1 - Math.exp(-10 * dt));

        // Biomechanical Sprint Camera Motion (Footstrike impact, lateral sway, landing dip & speed-scaled shake)
        const camMotion = getSprintCameraMotion(p, timeSec, this.screenShakeIntensity);
        const eyeY = getPlayerEyeHeight(p);

        const armSpeedRatio = THREE.MathUtils.clamp(
          (p.speed - p.baseSpeed) / Math.max(1, p.maxSpeed - p.baseSpeed),
          0,
          1.25,
        );
        const droneCamBlend = THREE.MathUtils.clamp(p.droneFlightBlend || 0, 0, 1);
        computeCarriedDroneCameraTransform(
          {
            droneBlend: droneCamBlend,
            aspect: this.camera.aspect,
            laneCutVec: THREE.MathUtils.clamp((laneToX(p.targetLane) - p.x) * 0.28, -0.38, 0.38),
            speedRatio: armSpeedRatio,
            timeSec,
          },
          this.carriedDroneTf,
        );

        // First-Person HD Cybernetic Robot Arms synced to Stride, Real Parkour Hand-Grab Vault, Athletic Jump, Slide & Hoverboard
        this.playerArms = this.robotArms;
        this.playerArms.group.visible = p.alive;
        // Update smooth desktop pointer parallax once per frame (gently recenters when idle or on mobile)
        this.pointerIdleSec += dt;
        const pointerActive = !this.isMobileDevice && this.pointerIdleSec < 3.5;
        const pxTarget = pointerActive ? this.pointerTargetX : 0;
        const pyTarget = pointerActive ? this.pointerTargetY : 0;
        const ptrAlpha = 1 - Math.exp(-6.5 * dt);
        this.pointerSmoothX += (pxTarget - this.pointerSmoothX) * ptrAlpha;
        this.pointerSmoothY += (pyTarget - this.pointerSmoothY) * ptrAlpha;
        const isDesktopWideFrame = !this.isMobileDevice && this.camera.aspect >= 1.25;
        const sharedPtrParallax = computePointerParallax(
          this.pointerSmoothX,
          this.pointerSmoothY,
          !this.isMobileDevice,
        );

        if (p.alive) {
          const isVaulting = p.vaultTimer > 0 && p.vaultStyle !== 'none';
          const armBlend = 1 - Math.exp(-(isVaulting ? 26 : 18) * dt);
          let targetLShoulderX = 0;
          let targetRShoulderX = 0;
          let targetLShoulderZ = 0.08;
          let targetRShoulderZ = -0.08;
          let targetLForearmX = 0.72;
          let targetRForearmX = 0.72;
          let targetLHandX = 0;
          let targetRHandX = 0;
          let targetLHandY = 0;
          let targetRHandY = 0;
          let targetLHandZ = 0.56;
          let targetRHandZ = -0.56;
          let targetArmGroupZ = 0;
          let targetArmGroupY = 0;
          let targetArmGroupPitchX = 0;
          const laneCutVec = THREE.MathUtils.clamp((laneToX(p.targetLane) - p.x) * 0.28, -0.38, 0.38);
          const ptrParallax = sharedPtrParallax;

          // Sync overhead carried Fly Drone (Mantis H6 GLB) in camera space with front nose & rotors clearly framed
          const droneBlend = droneCamBlend;
          const showCarriedDrone = p.alive && droneBlend > 0.01 && this.carriedDroneClone !== null;
          this.carriedDronePivot.visible = showCarriedDrone;
          if (showCarriedDrone && this.carriedDroneClone) {
            const dtf = this.carriedDroneTf;
            this.carriedDronePivot.position.set(dtf.posX, dtf.posY, dtf.posZ);
            this.carriedDronePivot.rotation.set(dtf.rotX, dtf.rotY, dtf.rotZ);
            this.carriedDronePivot.scale.setScalar(dtf.scale);
            spinDroneRotors(this.carriedDroneClone.rotors, dt, 46);
          }

          if (droneBlend > 0.08) {
            // Both hands angle forward-and-up gripping the drone grab bar while framing the front nose above
            const gripPose = computeDroneGripArmPose(
              {
                droneBlend,
                aspect: this.camera.aspect,
                laneCutVec,
                speedRatio: armSpeedRatio,
                timeSec,
                droneRollZ: this.carriedDroneTf.rotZ,
              },
              this.droneGripPose,
            );
            targetLShoulderX = gripPose.leftShoulderX;
            targetRShoulderX = gripPose.rightShoulderX;
            targetLShoulderZ = gripPose.leftShoulderZ;
            targetRShoulderZ = gripPose.rightShoulderZ;
            targetLForearmX = gripPose.leftForearmX;
            targetRForearmX = gripPose.rightForearmX;
            targetLHandX = gripPose.leftHandX;
            targetRHandX = gripPose.rightHandX;
            targetLHandY = gripPose.leftHandY;
            targetRHandY = gripPose.rightHandY;
            targetLHandZ = gripPose.leftHandZ;
            targetRHandZ = gripPose.rightHandZ;
            targetArmGroupY = gripPose.armGroupY;
            targetArmGroupZ = gripPose.armGroupZ;
            targetArmGroupPitchX = gripPose.armGroupPitchX;
          } else if (p.hoverboardTimer > 0) {
            const surfWave = Math.sin(timeSec * 3.4);
            const carveMicro = Math.cos(timeSec * 2.1) * 0.04;
            const windLift = Math.sin(timeSec * 6.8) * 0.015;
            const landBrace = Math.min(1, p.landingImpulse * 1.15);

            if (!p.isGrounded) {
              // Calm, tightly anchored hoverboard jump balance: arms stay cleanly back beside torso, never lunging forward
              const velNorm = THREE.MathUtils.clamp(p.vy / 15.2, -1, 1);
              const springBoost = Math.min(1, p.jumpTakeoffImpulse);
              if (velNorm > 0.15) {
                targetLShoulderX = 0.02 + velNorm * 0.05 + springBoost * 0.03 + p.cameraRoll * 0.22;
                targetRShoulderX = 0.02 + velNorm * 0.05 + springBoost * 0.03 - p.cameraRoll * 0.22;
                targetLShoulderZ = 0.40 + velNorm * 0.06;
                targetRShoulderZ = -0.40 - velNorm * 0.06;
                targetLForearmX = 0.54 + velNorm * 0.04;
                targetRForearmX = 0.54 + velNorm * 0.04;
                targetArmGroupY = 0.012 * velNorm;
                targetArmGroupZ = 0.16;
                targetArmGroupPitchX = 0.012 * velNorm;
              } else {
                const dropAmt = Math.min(1, Math.max(0, -velNorm));
                targetLShoulderX = -0.05 * dropAmt + 0.04 * (1 - dropAmt);
                targetRShoulderX = -0.05 * dropAmt + 0.04 * (1 - dropAmt);
                targetLShoulderZ = 0.42 + dropAmt * 0.05;
                targetRShoulderZ = -0.42 - dropAmt * 0.05;
                targetLForearmX = 0.54 - dropAmt * 0.04;
                targetRForearmX = 0.54 - dropAmt * 0.04;
                targetArmGroupY = -0.018 * dropAmt;
                targetArmGroupZ = 0.14 + dropAmt * 0.04;
                targetArmGroupPitchX = -0.018 * dropAmt;
              }
              targetLHandZ = 0.46;
              targetRHandZ = -0.46;
            } else {
              // Upright aerodynamic hover-surfing balance arms reacting to carve lean, landing cushion & wind buoyancy
              targetLShoulderX = 0.12 + p.cameraRoll * 0.52 + surfWave * 0.045 + windLift - landBrace * 0.16;
              targetRShoulderX = 0.12 - p.cameraRoll * 0.52 - surfWave * 0.045 - windLift - landBrace * 0.16;
              targetLShoulderZ = 0.44 + carveMicro + landBrace * 0.10 - Math.max(0, -laneCutVec) * 0.18;
              targetRShoulderZ = -0.44 + carveMicro - landBrace * 0.10 + Math.max(0, laneCutVec) * 0.18;
              targetLForearmX = 0.40 - p.cameraRoll * 0.22 + surfWave * 0.035 + landBrace * 0.10;
              targetRForearmX = 0.40 + p.cameraRoll * 0.22 - surfWave * 0.035 + landBrace * 0.10;
              targetLHandX = -0.05 + surfWave * 0.05;
              targetRHandX = -0.05 - surfWave * 0.05;
              targetLHandY = 0.06 + laneCutVec * 0.20;
              targetRHandY = -0.06 + laneCutVec * 0.20;
              targetLHandZ = 0.46 + p.cameraRoll * 0.16;
              targetRHandZ = -0.46 + p.cameraRoll * 0.16;
              targetArmGroupY = 0.02 - landBrace * 0.06 + Math.sin(timeSec * 5.2) * 0.01 - Math.abs(laneCutVec) * 0.018;
              targetArmGroupZ = 0.04 - landBrace * 0.02;
              targetArmGroupPitchX = 0.03 - landBrace * 0.06;
            }
          } else if (isVaulting) {
            // Real-life parkour barrier hand-grab vault: reach forward -> palm-flat grab top rail -> crisp push-off
            const vaultProg = THREE.MathUtils.clamp(
              1 - p.vaultTimer / Math.max(0.08, p.vaultDuration),
              0,
              1,
            );
            const plantAmt =
              vaultProg < 0.28
                ? vaultProg / 0.28
                : vaultProg < 0.66
                  ? 1.0
                  : Math.max(0, (1 - vaultProg) / 0.34);
            const pushSnap =
              vaultProg > 0.54 ? Math.sin(((vaultProg - 0.54) / 0.46) * Math.PI) : 0;

            if (p.vaultStyle === 'speed_left') {
              // Left palm grabs barrier top rail while right arm drives up for natural human speed-vault balance
              targetLShoulderX = -0.60 * plantAmt + 0.24 * pushSnap;
              targetLShoulderZ = -0.16 * plantAmt;
              targetLForearmX = 0.08 * plantAmt + 0.62 * (1 - plantAmt);
              targetLHandZ = 0.56 * (1 - plantAmt);
              targetLHandX = 0.52 * plantAmt;

              targetRShoulderX = 0.42 * plantAmt;
              targetRShoulderZ = -0.26;
              targetRForearmX = 0.88;
              targetArmGroupZ = -0.10 * plantAmt;
              targetArmGroupY = -0.03 * plantAmt;
            } else if (p.vaultStyle === 'speed_right') {
              // Right palm grabs barrier top rail while left arm drives up for natural human speed-vault balance
              targetRShoulderX = -0.60 * plantAmt + 0.24 * pushSnap;
              targetRShoulderZ = 0.16 * plantAmt;
              targetRForearmX = 0.08 * plantAmt + 0.62 * (1 - plantAmt);
              targetRHandZ = -0.56 * (1 - plantAmt);
              targetRHandX = 0.52 * plantAmt;

              targetLShoulderX = 0.42 * plantAmt;
              targetLShoulderZ = 0.26;
              targetLForearmX = 0.88;
              targetArmGroupZ = -0.10 * plantAmt;
              targetArmGroupY = -0.03 * plantAmt;
            } else if (p.vaultStyle === 'kong') {
              // Two-hand Kong Vault (Turbo): both palms slap wide onto the rail and launch forward
              targetLShoulderX = -0.66 * plantAmt + 0.28 * pushSnap;
              targetRShoulderX = -0.66 * plantAmt + 0.28 * pushSnap;
              targetLShoulderZ = 0.14 * plantAmt + 0.08 * (1 - plantAmt);
              targetRShoulderZ = -0.14 * plantAmt - 0.08 * (1 - plantAmt);
              targetLForearmX = 0.06 * plantAmt + 0.60 * (1 - plantAmt);
              targetRForearmX = 0.06 * plantAmt + 0.60 * (1 - plantAmt);
              targetLHandZ = 0.56 * (1 - plantAmt);
              targetRHandZ = -0.56 * (1 - plantAmt);
              targetLHandX = 0.55 * plantAmt;
              targetRHandX = 0.55 * plantAmt;
              targetArmGroupZ = -0.14 * plantAmt;
              targetArmGroupY = -0.05 * plantAmt;
            } else {
              // Aggressive Dash Vault (Extreme): low dive-grab and explosive two-hand push-off
              targetLShoulderX = -0.74 * plantAmt + 0.34 * pushSnap;
              targetRShoulderX = -0.74 * plantAmt + 0.34 * pushSnap;
              targetLShoulderZ = 0.22 * plantAmt + 0.08 * (1 - plantAmt);
              targetRShoulderZ = -0.22 * plantAmt - 0.08 * (1 - plantAmt);
              targetLForearmX = 0.04 * plantAmt + 0.56 * (1 - plantAmt);
              targetRForearmX = 0.04 * plantAmt + 0.56 * (1 - plantAmt);
              targetLHandZ = 0.56 * (1 - plantAmt);
              targetRHandZ = -0.56 * (1 - plantAmt);
              targetLHandX = 0.60 * plantAmt;
              targetRHandX = 0.60 * plantAmt;
              targetArmGroupZ = -0.17 * plantAmt;
              targetArmGroupY = -0.065 * plantAmt;
            }
          } else if (p.isSliding) {
            // Authentic low-to-asphalt athletic hip-slide: ground-side hand braces out cleanly keeping forward sightline wide open
            const slideRight = p.slideSide >= 0;
            const skidHandVib = p.isGrounded ? Math.sin(timeSec * 42) * 0.028 : 0;
            if (slideRight) {
              targetRShoulderX = -0.46 + skidHandVib;
              targetRShoulderZ = -0.74;
              targetRForearmX = 0.12;
              targetRHandX = -0.28;
              targetLShoulderX = -0.10;
              targetLShoulderZ = 0.58;
              targetLForearmX = 0.42;
              targetLHandX = 0.12;
            } else {
              targetLShoulderX = -0.46 + skidHandVib;
              targetLShoulderZ = 0.74;
              targetLForearmX = 0.12;
              targetLHandX = -0.28;
              targetRShoulderX = -0.10;
              targetRShoulderZ = -0.58;
              targetRForearmX = 0.42;
              targetRHandX = 0.12;
            }
            targetArmGroupY = -0.062 + skidHandVib * 0.25;
            targetArmGroupZ = -0.075;
          } else if (!p.isGrounded) {
            // Realistic athletic human jump: explosive asymmetric sprinter drive synced to jumpSide -> apex parkour poise -> landing brace
            const velNorm = THREE.MathUtils.clamp(p.vy / 15.2, -1, 1);
            const leadLeft = p.jumpSide < 0;
            if (velNorm > 0.12) {
              // Stylish explosive parkour takeoff knee-drive & heroic opposing arm spring impulse
              const springBoost = Math.min(1, p.jumpTakeoffImpulse);
              const leadSX = 0.62 + velNorm * 0.48 + springBoost * 0.30;
              const trailSX = -0.36 - velNorm * 0.32 - springBoost * 0.16;
              const leadFX = 1.06 + velNorm * 0.24 + springBoost * 0.14;
              const trailFX = 0.40 + velNorm * 0.12;
              targetLShoulderX = leadLeft ? leadSX : trailSX;
              targetRShoulderX = leadLeft ? trailSX : leadSX;
              targetLShoulderZ = leadLeft ? 0.12 : 0.32;
              targetRShoulderZ = leadLeft ? -0.32 : -0.12;
              targetLForearmX = leadLeft ? leadFX : trailFX;
              targetRForearmX = leadLeft ? trailFX : leadFX;
              targetArmGroupY = 0.068 * velNorm + springBoost * 0.034;
            } else if (velNorm > -0.22) {
              // Mid-air apex stylish parkour poise & asymmetric balance flare
              targetLShoulderX = 0.30 + (leadLeft ? 0.10 : -0.06);
              targetRShoulderX = 0.30 + (leadLeft ? -0.06 : 0.10);
              targetLShoulderZ = 0.34;
              targetRShoulderZ = -0.34;
              targetLForearmX = 0.78;
              targetRForearmX = 0.72;
              targetArmGroupY = 0.028;
            } else {
              // Weighted descent & dynamic pre-impact landing brace
              const dropAmt = Math.min(1, -velNorm);
              targetLShoulderX = -0.34 * dropAmt;
              targetRShoulderX = -0.36 * dropAmt;
              targetLShoulderZ = 0.34 + dropAmt * 0.16;
              targetRShoulderZ = -0.34 - dropAmt * 0.16;
              targetLForearmX = 0.44 + dropAmt * 0.18;
              targetRForearmX = 0.48 + dropAmt * 0.18;
              targetArmGroupY = -0.044 * dropAmt;
            }
          } else {
            // Authentic human sprinter arm kinematics:
            // asymmetric upward forward drive vs relaxed trailing backswing, elbow flexion pulse,
            // phase-lagged wrist follow-through, inward cross-chest tuck, and lane-cut counter-balance!
            const stride = p.bobPhase * 0.5;
            const swing = Math.sin(stride);
            const wristLag = Math.sin(stride - 0.55);
            const driveRatio = THREE.MathUtils.clamp(
              (p.speed - p.baseSpeed) / Math.max(1, p.maxSpeed - p.baseSpeed),
              0,
              1,
            );
            const droneBoost = p.droneFlightBlend || 0;
            const swingAmp = 0.68 + driveRatio * 0.36 + droneBoost * 0.16;
            const landBrace = Math.min(1, p.landingImpulse * 1.25);
            const slidePush = Math.min(1, p.slideRecoveryTimer / 0.28);
            const footStrikeDip = Math.pow(Math.abs(swing), 1.65) * (0.032 + driveRatio * 0.015);
            const laneCutDelta = THREE.MathUtils.clamp((laneToX(p.targetLane) - p.x) * 0.28, -0.35, 0.35);

            // Asymmetric human swing curve: snappier drive forward, slightly softer arc behind the hip
            const lDrive = swing >= 0 ? Math.pow(swing, 0.84) : -Math.pow(-swing, 1.14);
            const rDrive = -swing >= 0 ? Math.pow(-swing, 0.84) : -Math.pow(swing, 1.14);

            targetLShoulderX =
              lDrive * swingAmp - landBrace * 0.28 + slidePush * 0.22 + driveRatio * 0.08 + droneBoost * 0.12;
            targetRShoulderX =
              rDrive * swingAmp - landBrace * 0.28 + slidePush * 0.22 + driveRatio * 0.08 + droneBoost * 0.12;
            // Natural inward elbow sweep across chest on forward drive + subtle lane-cut flare
            targetLShoulderZ =
              0.07 - Math.max(0, lDrive) * 0.16 + landBrace * 0.15 + slidePush * 0.08 + Math.max(0, -laneCutDelta) * 0.18;
            targetRShoulderZ =
              -0.07 + Math.max(0, rDrive) * 0.16 - landBrace * 0.15 - slidePush * 0.08 - Math.max(0, laneCutDelta) * 0.18;
            // Forearms tighten as hands pump past the ribcage and loosen naturally on backswing
            targetLForearmX =
              0.54 + Math.max(0, lDrive) * (0.52 + driveRatio * 0.18) - Math.max(0, -lDrive) * 0.10 - landBrace * 0.12 + slidePush * 0.16;
            targetRForearmX =
              0.54 + Math.max(0, rDrive) * (0.52 + driveRatio * 0.18) - Math.max(0, -rDrive) * 0.10 - landBrace * 0.12 + slidePush * 0.16;
            // Phase-lagged wrist follow-through & pronation roll so hands feel soft, weighty & human
            targetLHandX = Math.max(0, wristLag) * 0.20 - Math.max(0, -wristLag) * 0.08;
            targetRHandX = Math.max(0, -wristLag) * 0.20 - Math.max(0, wristLag) * 0.08;
            targetLHandY = lDrive * 0.10 + laneCutDelta * 0.20;
            targetRHandY = -rDrive * 0.10 + laneCutDelta * 0.20;
            targetLHandZ = -Math.max(0, lDrive) * 0.12 + laneCutDelta * 0.10;
            targetRHandZ = Math.max(0, rDrive) * 0.12 + laneCutDelta * 0.10;
            targetArmGroupY = -footStrikeDip - landBrace * 0.072 - slidePush * 0.038 + driveRatio * 0.012;
            targetArmGroupZ = -0.034 * driveRatio - droneBoost * 0.048;
            targetArmGroupPitchX =
              -0.026 * driveRatio - droneBoost * 0.034 + landBrace * 0.072 - slidePush * 0.048;
          }

          // 2nd-order critically/lightly damped spring-damper hand physics:
          // shoulders drive with athletic authority, forearms lag slightly with momentum, and wrists whip naturally on lane-cuts/landings
          const hp = this.handsPhysics;
          const rawLaneAccel = (laneCutVec - hp.prevLaneCut) / Math.max(0.008, dt);
          hp.prevLaneCut = laneCutVec;
          const rawVertAccel = (p.vy - hp.prevVy) / Math.max(0.008, dt);
          hp.prevVy = p.vy;
          this.armPrevLaneVel = laneCutVec;

          const wristDecay = Math.exp(-9.2 * dt);
          this.armWristImpulseZ =
            this.armWristImpulseZ * wristDecay + THREE.MathUtils.clamp(-rawLaneAccel * 0.011, -0.12, 0.12);
          this.armWristImpulseX =
            this.armWristImpulseX * wristDecay +
            THREE.MathUtils.clamp(
              (p.landingImpulse * 0.18 - p.jumpTakeoffImpulse * 0.13) * dt * 18 +
                THREE.MathUtils.clamp(rawVertAccel * -0.0012, -0.05, 0.05),
              -0.16,
              0.16,
            );

          // Grounded heel-strike impact recoil synced to each footfall
          const strideSinAbs = Math.abs(Math.sin(p.bobPhase * 0.5));
          const footStrikePulse =
            p.isGrounded && !p.isSliding && !isVaulting && p.hoverboardTimer <= 0 && droneBlend < 0.08
              ? Math.pow(strideSinAbs, 2.3) * (0.022 + armSpeedRatio * 0.016)
              : 0;
          hp.strideImpactEnergy += (footStrikePulse - hp.strideImpactEnergy) * (1 - Math.exp(-24 * dt));

          const windBuffet =
            p.alive && speedKmh > 80
              ? Math.min(1, (speedKmh - 80) / 95) * (p.droneTimer > 0 ? 1.45 : 1.0)
              : 0;
          const breathWave = Math.sin(timeSec * (p.isGrounded ? 4.2 : 2.6)) * 0.009;
          const buffetHandL = Math.sin(timeSec * 29.0) * 0.013 * windBuffet;
          const buffetHandR = Math.cos(timeSec * 31.5) * 0.013 * windBuffet;

          // Tuned stiffness/damping per mode: crisp snap on vault, taut grip on drone, weighty momentum on sprint/jump
          const shoulderK = isVaulting ? 420 : droneBlend > 0.1 ? 260 : 210;
          const shoulderD = isVaulting ? 34 : droneBlend > 0.1 ? 24 : 20;
          const forearmK = isVaulting ? 380 : droneBlend > 0.1 ? 235 : 175;
          const forearmD = isVaulting ? 32 : droneBlend > 0.1 ? 22 : 17;
          const wristK = droneBlend > 0.1 ? 290 : 145;
          const wristD = droneBlend > 0.1 ? 26 : 15;

          const armRig = this.playerArms;
          const isGlbHands = Boolean(armRig.group.userData.isGlbHands);

          const smoothLSX = stepSpringScalar(hp.leftShoulderX, targetLShoulderX, shoulderK, shoulderD, dt);
          const smoothRSX = stepSpringScalar(hp.rightShoulderX, targetRShoulderX, shoulderK, shoulderD, dt);
          const smoothLSZ = stepSpringScalar(hp.leftShoulderZ, targetLShoulderZ, shoulderK * 0.9, shoulderD, dt);
          const smoothRSZ = stepSpringScalar(hp.rightShoulderZ, targetRShoulderZ, shoulderK * 0.9, shoulderD, dt);
          const smoothLFX = stepSpringScalar(hp.leftForearmX, targetLForearmX, forearmK, forearmD, dt);
          const smoothRFX = stepSpringScalar(hp.rightForearmX, targetRForearmX, forearmK, forearmD, dt);
          const smoothLWX = stepSpringScalar(hp.leftWristX, targetLHandX + this.armWristImpulseX + buffetHandL, wristK, wristD, dt);
          const smoothRWX = stepSpringScalar(hp.rightWristX, targetRHandX + this.armWristImpulseX + buffetHandR, wristK, wristD, dt);
          const smoothLWZ = stepSpringScalar(hp.leftWristZ, targetLHandZ + this.armWristImpulseZ, wristK, wristD, dt);
          const smoothRWZ = stepSpringScalar(hp.rightWristZ, targetRHandZ + this.armWristImpulseZ, wristK, wristD, dt);

          const glbFXL = isGlbHands ? smoothLWX * 0.28 : 0;
          const glbFXR = isGlbHands ? smoothRWX * 0.28 : 0;
          const glbFYL = isGlbHands ? targetLHandY * 0.34 : 0;
          const glbFYR = isGlbHands ? targetRHandY * 0.34 : 0;
          const glbFZL = isGlbHands ? smoothLWZ * 0.36 : 0;
          const glbFZR = isGlbHands ? smoothRWZ * 0.36 : 0;

          armRig.leftShoulder.rotation.x = smoothLSX;
          armRig.rightShoulder.rotation.x = smoothRSX;
          armRig.leftShoulder.rotation.z = smoothLSZ;
          armRig.rightShoulder.rotation.z = smoothRSZ;
          armRig.leftForearm.rotation.x = smoothLFX + glbFXL;
          armRig.rightForearm.rotation.x = smoothRFX + glbFXR;
          if (isGlbHands) {
            armRig.leftForearm.rotation.y += (glbFYL - armRig.leftForearm.rotation.y) * armBlend;
            armRig.rightForearm.rotation.y += (glbFYR - armRig.rightForearm.rotation.y) * armBlend;
            armRig.leftForearm.rotation.z = glbFZL;
            armRig.rightForearm.rotation.z = glbFZR;
          }
          if (armRig.leftHand) {
            armRig.leftHand.rotation.x = smoothLWX;
            armRig.leftHand.rotation.y += (targetLHandY - armRig.leftHand.rotation.y) * armBlend;
            armRig.leftHand.rotation.z = smoothLWZ;
          }
          if (armRig.rightHand) {
            armRig.rightHand.rotation.x = smoothRWX;
            armRig.rightHand.rotation.y += (targetRHandY - armRig.rightHand.rotation.y) * armBlend;
            armRig.rightHand.rotation.z = smoothRWZ;
          }

          const strideCounterX =
            p.isGrounded && !p.isSliding && !isVaulting && p.hoverboardTimer <= 0 && droneBlend < 0.08
              ? Math.sin(p.bobPhase * 0.5) * 0.015
              : 0;
          const targetArmPosX = -laneCutVec * 0.095 + strideCounterX + ptrParallax.handShiftX;
          const targetArmPosY =
            camMotion.offsetY * 0.44 +
            targetArmGroupY +
            ptrParallax.handShiftY +
            breathWave -
            hp.strideImpactEnergy;
          const targetArmRoll = p.cameraRoll * 0.62 + camMotion.rollOffset * 0.82 + this.armWristImpulseZ * 0.48;
          const isSprintArmCycle =
            p.isGrounded && !p.isSliding && !isVaulting && p.hoverboardTimer <= 0 && droneBlend < 0.08;
          const targetTorsoTwistY = isSprintArmCycle
            ? Math.sin(p.bobPhase * 0.5) * 0.048 + laneCutVec * 0.072
            : laneCutVec * (droneBlend > 0.1 ? 0.09 : 0.078);

          this.armSmoothPosX = stepSpringScalar(hp.groupX, targetArmPosX, 165, 19, dt);
          this.armSmoothPosY = stepSpringScalar(hp.groupY, targetArmPosY, 180, 19, dt);
          this.armSmoothPitchX = stepSpringScalar(hp.groupPitchX, targetArmGroupPitchX, 165, 18, dt);
          this.armSmoothRollZ = stepSpringScalar(hp.groupRollZ, targetArmRoll, 175, 19, dt);

          armRig.group.position.x = this.armSmoothPosX;
          armRig.group.position.y = this.armSmoothPosY;
          armRig.group.position.z = stepSpringScalar(hp.groupZ, targetArmGroupZ, 190, 21, dt);
          armRig.group.rotation.x = this.armSmoothPitchX + camMotion.pitchOffset * 0.30 + this.armWristImpulseX * 0.32;
          armRig.group.rotation.z = this.armSmoothRollZ;
          armRig.group.rotation.y = stepSpringScalar(hp.groupYawY, targetTorsoTwistY, 160, 18, dt);

          // Dynamic Glowing LED Status Strips on First-Person Cybernetic Arm (sky drone cyan -> Zone Event -> overdrive -> cyan)
          if (armRig.ledStatusMat) {
            const activeEvCfg = getZoneEventConfig(p.activeZoneEvent);
            const ledHex =
              p.droneTimer > 0
                ? 0x22d3ee
                : activeEvCfg
                  ? activeEvCfg.accentHex
                  : p.hoverboardTimer > 0 || speedKmh >= 148
                    ? 0xf43f5e
                    : speedKmh >= 112
                      ? 0xfacc15
                      : 0x22d3ee;
            armRig.ledStatusMat.color.lerp(_targetColor.setHex(ledHex), Math.min(1, dt * 8));
            armRig.ledStatusMat.emissive.lerp(_todColor.setHex(ledHex), Math.min(1, dt * 8));
            const pulse = 0.22 * Math.sin(timeSec * (p.droneTimer > 0 ? 16 : speedKmh >= 140 || activeEvCfg ? 12 : 5));
            armRig.ledStatusMat.emissiveIntensity =
              (p.droneTimer > 0 ? 2.25 : activeEvCfg || p.hoverboardTimer > 0 || speedKmh >= 140 ? 1.95 : speedKmh >= 112 ? 1.45 : 1.05) + pulse;
          }
        }

        // First-Person Articulated Athletic Hip-Slide Legs & Boots (multi-phase entry tuck -> glide -> athletic push-off stand)
        this.playerLegs = this.robotLegs;
        const recoveryAmt = p.slideRecoveryTimer > 0 ? Math.min(1, p.slideRecoveryTimer / 0.28) : 0;
        const showSlidingLegs =
          p.alive &&
          (p.slideBlend > 0.04 || recoveryAmt > 0.02) &&
          p.hoverboardTimer <= 0 &&
          (p.droneFlightBlend || 0) <= 0.15;
        this.playerLegs.group.visible = showSlidingLegs;
        if (showSlidingLegs) {
          const sb = p.slideBlend;
          const slideDir = p.slideSide >= 0 ? 1 : -1;
          const skidVib = p.isGrounded && sb > 0.25 ? Math.sin(timeSec * 42) * 0.007 * sb : 0;
          const standRetract = recoveryAmt * 0.16 * (1 - sb);
          this.playerLegs.group.position.set(
            slideDir * 0.02 * sb,
            (sb - 1) * 0.28 - 0.135 * sb + skidVib - standRetract,
            (1 - sb) * 0.28 + 0.08 * sb + standRetract * 0.45,
          );
          this.playerLegs.group.rotation.z = p.cameraRoll * 0.56 - slideDir * 0.045 * sb;

          // Extended lead boot glides low ahead with clean silhouette while trailing leg tucks wider away from center HUD
          const leadKneeFlex = -0.08 * sb - recoveryAmt * 0.24;
          const trailKneeFold = -0.68 * sb - recoveryAmt * 0.20;
          if (slideDir >= 0) {
            this.playerLegs.leftHip.rotation.x = -0.14 * sb + skidVib * 0.85;
            this.playerLegs.leftHip.rotation.y = 0.04 * sb;
            this.playerLegs.leftKnee.rotation.x = leadKneeFlex;

            this.playerLegs.rightHip.rotation.x = -0.20 * sb - skidVib * 0.7;
            this.playerLegs.rightHip.rotation.y = -0.18 * sb;
            this.playerLegs.rightKnee.rotation.x = trailKneeFold;
          } else {
            this.playerLegs.rightHip.rotation.x = -0.14 * sb + skidVib * 0.85;
            this.playerLegs.rightHip.rotation.y = -0.04 * sb;
            this.playerLegs.rightKnee.rotation.x = leadKneeFlex;

            this.playerLegs.leftHip.rotation.x = -0.20 * sb - skidVib * 0.7;
            this.playerLegs.leftHip.rotation.y = 0.18 * sb;
            this.playerLegs.leftKnee.rotation.x = trailKneeFold;
          }
        }

        // Photorealistic Action-Cam / GoPro First-Person Running Camera:
        // Organic multi-axis impact shake + aerodynamic close-pass buffet, natural stride yaw & shoulder roll
        let impactX = 0;
        let impactY = 0;
        let impactRoll = 0;
        if (this.collisionShakeTimer > 0) {
          this.collisionShakeTimer = Math.max(0, this.collisionShakeTimer - dt);
          const norm = this.collisionShakeTimer / Math.max(0.01, this.collisionShakeDuration);
          const decay = norm * norm;
          const amp = this.collisionShakeMagnitude * decay;
          impactX =
            (Math.sin(timeSec * 49.3) * 0.58 +
              Math.cos(timeSec * 79.7 + 0.8) * 0.29 +
              Math.sin(timeSec * 113.1 + 1.4) * 0.13) *
            amp;
          impactY =
            (Math.cos(timeSec * 43.1 + 1.1) * 0.58 +
              Math.sin(timeSec * 71.4 + 0.4) * 0.29 +
              Math.cos(timeSec * 101.9) * 0.13) *
            amp *
            0.82;
          impactRoll =
            (Math.sin(timeSec * 36.9 + 0.5) * 0.66 + Math.cos(timeSec * 65.2 + 0.9) * 0.34) *
            amp *
            0.31;
        }

        let buffetX = 0;
        let buffetY = 0;
        let buffetRoll = 0;
        if (this.passBuffetTimer > 0 && this.passBuffetStrength > 0) {
          this.passBuffetTimer = Math.max(0, this.passBuffetTimer - dt);
          const bp = 1 - this.passBuffetTimer / Math.max(0.01, this.passBuffetDuration);
          // Fast aerodynamic hit envelope: quick push-away spike, smooth elastic settle
          const envelope = Math.sin(Math.min(1, bp / 0.18) * (Math.PI * 0.5)) * (1 - bp) * (1 - bp);
          const bAmp = this.passBuffetStrength * envelope;
          buffetX =
            this.passBuffetDir * bAmp * (0.85 + Math.sin(timeSec * 39.2 + 0.5) * 0.28);
          buffetY =
            (Math.sin(timeSec * 46.7 + 1.1) * 0.62 + Math.cos(timeSec * 71.3) * 0.38) *
            bAmp *
            0.52;
          buffetRoll = -this.passBuffetDir * bAmp * 0.38;
        }

        const speedRange = Math.max(1, p.maxSpeed - p.baseSpeed);
        const speedRatio = Math.max(0, (p.speed - p.baseSpeed) / speedRange);
        const activeEventCfg = getZoneEventConfig(p.activeZoneEvent);

        // Realistic Head-Stabilized Running Sightline with calmer widescreen horizon & subtle desktop mouse parallax
        const lookAlphaX = 1 - Math.exp(-15.5 * dt);
        const lookAlphaY = 1 - Math.exp(-13.0 * dt);
        const rollAlpha = 1 - Math.exp(-13.5 * dt);
        const isSprintingGround = p.alive && p.isGrounded && !p.isSliding && p.hoverboardTimer <= 0;
        const isDesktopWide = isDesktopWideFrame;
        const strideYawLook = isSprintingGround
          ? Math.cos(p.bobPhase * 0.5) *
            ((isDesktopWide ? 0.095 : 0.14) + Math.min(1, speedRatio) * (isDesktopWide ? 0.07 : 0.11))
          : 0;
        const camPtrParallax = isDesktopWide
          ? sharedPtrParallax
          : { lookX: 0, lookY: 0, handShiftX: 0, handShiftY: 0 };
        const targetLookX =
          p.x * 0.94 +
          camMotion.offsetX * (isDesktopWide ? 0.22 : 0.28) +
          strideYawLook +
          camPtrParallax.lookX +
          (laneToX(p.targetLane) - p.x) * 0.18;
        const speedHorizonDip = speedRatio * 0.105;
        const targetLookY =
          eyeY * 0.97 -
          0.012 -
          speedHorizonDip +
          camPtrParallax.lookY +
          camMotion.pitchOffset * (isDesktopWide ? 5.6 : 6.4);
        const targetRoll = p.cameraRoll + camMotion.rollOffset + camMotion.shakeRoll;

        this.camSmoothLookX += (targetLookX - this.camSmoothLookX) * lookAlphaX;
        this.camSmoothLookY += (targetLookY - this.camSmoothLookY) * lookAlphaY;
        this.camSmoothRoll += (targetRoll - this.camSmoothRoll) * rollAlpha;

        // Professional hoverboard stance camera (upright carving + buoyant ollie lift; sliding disabled)
        const targetPullback = p.alive && p.hoverboardTimer > 0 ? 1 : 0;
        this.hoverboardCamPullback +=
          (targetPullback - this.hoverboardCamPullback) * (1 - Math.exp(-8.5 * dt));
        const hbAirCam = this.hoverboardCamPullback * (!p.isGrounded ? 1 : 0);
        const boardCamBackZ = this.hoverboardCamPullback * 1.08 + hbAirCam * 0.40;
        const boardCamLiftY = this.hoverboardCamPullback * 0.18 + hbAirCam * 0.30;

        // Forward athletic chest-lean pushes camera slightly downrange at high speed; sky-flight pullback while flying drone
        const forwardLeanZ =
          (isSprintingGround ? -0.18 * Math.min(1.25, speedRatio) : 0) +
          this.carriedDroneTf.cameraPullbackZ +
          boardCamBackZ;
        const lookAheadDist = THREE.MathUtils.lerp(
          24.5 + speedRatio * 9.5,
          21.0 + speedRatio * 6.0,
          this.hoverboardCamPullback,
        );
        this.camera.position.set(
          p.x + camMotion.offsetX + camMotion.shakeX + impactX + buffetX,
          eyeY + boardCamLiftY + camMotion.offsetY + camMotion.shakeY + impactY + buffetY,
          p.z + forwardLeanZ,
        );
        this.camera.lookAt(
          this.camSmoothLookX + camMotion.shakeX * 0.45 + impactX * 0.38 + buffetX * 0.36,
          this.camSmoothLookY -
            this.hoverboardCamPullback * 0.38 +
            hbAirCam * 0.10 +
            this.carriedDroneTf.cameraLookLiftY +
            camMotion.shakeY * 0.42 +
            impactY * 0.34 +
            buffetY * 0.30,
          p.z + forwardLeanZ - lookAheadDist,
        );
        this.camera.rotation.z += this.camSmoothRoll + impactRoll + buffetRoll;

        // Cinema 35mm Optical Field of View: visceral running cadence rush + crisp widescreen framing + jump/slide breath
        const isPortraitView = this.camera.aspect < 1;
        const baseFov = computeDesktopBaseFov(this.camera.aspect);
        const fovHighSpeedRatio = THREE.MathUtils.clamp((speedKmh - 62) / 118, 0, 1);
        const sprintCadenceFov = isSprintingGround
          ? Math.sin(p.bobPhase - 0.35) * (0.42 + speedRatio * 0.38)
          : 0;
        const zoneEventFovKick = (activeEventCfg?.fovBoostDeg ?? 0) * p.zoneSpeedBlend * 0.72;
        const droneFovKick = this.carriedDroneTf.fovKickDeg;
        const slideFovPulse = this.hoverboardCamPullback < 0.1 ? p.slideBlend * 6.4 : 0;
        const airHeightRatio = !p.isGrounded && droneCamBlend < 0.1 ? THREE.MathUtils.clamp(p.y / 2.5, 0, 1) : 0;
        const takeoffFovSnap = Math.min(1, p.jumpTakeoffImpulse) * (2.4 + this.hoverboardCamPullback * 1.4);
        const jumpFovBreath = p.isFastFalling
          ? -3.0
          : airHeightRatio * (3.1 + this.hoverboardCamPullback * 1.2) + takeoffFovSnap - Math.min(1, p.landingImpulse) * 1.7;
        const targetFov =
          baseFov +
          fovHighSpeedRatio * (isPortraitView ? 12.8 : 15.2) +
          sprintCadenceFov +
          this.hoverboardCamPullback * 6.2 +
          slideFovPulse +
          jumpFovBreath +
          zoneEventFovKick +
          droneFovKick;
        const nextFov = this.camera.fov + (targetFov - this.camera.fov) * (1 - Math.exp(-9.5 * dt));
        if (Math.abs(nextFov - this.camera.fov) > 0.12) {
          this.camera.fov = nextFov;
          this.camera.updateProjectionMatrix();
        }

        // Dynamic Speed Wind + Futuristic City Hum & Hoverboard Magnetic Hum
        soundEngine.updateSpeedAmbience(
          speedKmh,
          p.alive,
          p.droneTimer > 0 || Boolean(activeEventCfg && activeEventCfg.speedMultiplier > 1),
        );
        soundEngine.setHoverboardHum(p.alive && p.hoverboardTimer > 0, speedRatio);

        // Camera-based peripheral motion blur velocity calculation (protects central focal clarity!)
        const rawCamVelX = (this.camera.position.x - this.prevCamX) / Math.max(0.004, dt);
        const rawCamVelY = (this.camera.position.y - this.prevCamY) / Math.max(0.004, dt);
        this.prevCamX = this.camera.position.x;
        this.prevCamY = this.camera.position.y;
        const velBlend = 1 - Math.exp(-12 * dt);
        this.smoothCamVelX += (rawCamVelX - this.smoothCamVelX) * velBlend;
        this.smoothCamVelY += (rawCamVelY - this.smoothCamVelY) * velBlend;

        const blurParams = computeCameraMotionBlurParams(
          speedKmh,
          this.smoothCamVelX,
          this.smoothCamVelY,
          p.hoverboardTimer > 0,
          p.alive,
        );
        this.motionBlurStrength +=
          (blurParams.strength - this.motionBlurStrength) * (1 - Math.exp(-10 * dt));
        if (this.motionBlurPass) {
          const peripheralBoost = speedKmh >= 105 ? Math.min(0.004, blurParams.strength * 0.2) : 0;
          this.motionBlurPass.uniforms.uStrength.value = peripheralBoost;
          this.motionBlurPass.uniforms.uVelocity.value.set(
            speedKmh >= 105 ? blurParams.velX * 0.14 : 0,
            speedKmh >= 105 ? blurParams.velY * 0.08 : 0,
          );
          this.motionBlurPass.uniforms.uCenter.value.set(0.5, 0.48);
          this.motionBlurPass.uniforms.uFocalRadius.value = Math.max(0.60, blurParams.focalRadius);
          const isNight = this.currentActiveTimeOfDay === 'night';
          const isEvening = this.currentActiveTimeOfDay === 'evening';
          this.motionBlurPass.uniforms.uSharpen.value = isNight ? 0.52 : 0.58;
          this.motionBlurPass.uniforms.uBloomStrength.value = isNight
            ? 0.09
            : isEvening
              ? 0.06
              : 0.04;
          this.motionBlurPass.uniforms.uGradeWarmth.value = isEvening ? 0.42 : isNight ? 0.10 : 0.20;
          this.motionBlurPass.uniforms.uGradeCyber.value = isNight ? 0.52 : isEvening ? 0.24 : 0.14;
          this.motionBlurPass.uniforms.uChromaticAberration.value = 0;
          this.motionBlurPass.uniforms.uChromaticOffset.value.set(0, 0);
        }

        // Decay active stunt combo multiplier window smoothly when no near-miss / obstacle jump occurs
        if (this.stuntComboCount > 0) {
          this.stuntComboTimer = Math.max(0, this.stuntComboTimer - dt);
          if (this.stuntComboTimer <= 0) {
            this.resetStuntCombo();
          }
        }

        // Sparking 'Scrap Metal' Debris emitter when brushing outer track rails or grazing obstacles (skip front-of-lens slide sparks for clear sightline)
        const surfaceBrush = detectTrackSurfaceBrush(p, this.world.obstacles);
        if (surfaceBrush.brushing && surfaceBrush.source !== 'slide') {
          this.scrapEmitTimer += dt;
          const emitInterval = surfaceBrush.source === 'graze' ? 0.03 : 0.06;
          if (this.scrapEmitTimer >= emitInterval) {
            this.scrapEmitTimer = 0;
            const sparkCount = surfaceBrush.source === 'graze' ? 4 : 3;
            this.spawnScrapMetalSparks(
              surfaceBrush.worldX,
              surfaceBrush.worldY,
              Math.max(surfaceBrush.worldZ, p.z + 0.15),
              surfaceBrush.side,
              sparkCount,
              surfaceBrush.intensity,
              p.speed,
            );
            if (timeSec - this.lastScrapSoundTimeSec >= 0.24) {
              this.lastScrapSoundTimeSec = timeSec;
              soundEngine.playMetalScrapeSpark(surfaceBrush.intensity);
            }
          }
        } else {
          this.scrapEmitTimer = Math.min(this.scrapEmitTimer, 0.02);
        }

        this.updateParticles(dt);
        this.updateCoinBurstParticles(dt);
        this.updateHoverboardThrusterTrail(dt);
        this.updateAfterburnerParticles(dt);
        this.updateScrapMetalParticles(dt);
        this.districtUpdateTimer += dt;
        if (this.snapAtmosphere || this.districtUpdateTimer >= 0.05) {
          const stepAtmoDt = this.snapAtmosphere ? dt : this.districtUpdateTimer;
          this.districtUpdateTimer = 0;
          this.updateDistrictAndWeather(stepAtmoDt, speedKmh, p.z, timeSec);
        }
        this.syncWorldMeshes(timeSec, dt);

        this.hudSyncTimer += dt;
        const hudSyncInterval = this.isMobileDevice ? 0.22 : 0.16;
        if (this.hudSyncTimer >= hudSyncInterval) {
          this.hudSyncTimer = 0;
          this.callbacks.onHUDUpdate(this.buildCurrentHUDState());
        }
      } else {
        // Paused or GameOver: dramatic slow-motion death shatter, chromatic aberration shake & additive plasma blast before opening Death Replay
        if (
          this.gameState === 'gameover' &&
          (this.collisionShakeTimer > 0 || this.pendingDeathCrashTimer > 0 || this.deathChromaticTimer > 0)
        ) {
          if (this.collisionShakeTimer > 0) {
            this.collisionShakeTimer = Math.max(0, this.collisionShakeTimer - dt);
          }
          if (this.deathChromaticTimer > 0) {
            this.deathChromaticTimer = Math.max(0, this.deathChromaticTimer - dt);
          }
          this.deathSlumpProgress = Math.min(1, this.deathSlumpProgress + dt * 2.1);
          const norm = this.collisionShakeTimer / Math.max(0.01, this.collisionShakeDuration);
          const amp = this.collisionShakeMagnitude * norm * norm;
          this.screenShakeIntensity = norm;
          const sx = Math.sin(timeSec * 66.0) * amp;
          const sy = Math.cos(timeSec * 55.0 + 0.9) * amp * 0.75;
          const sRoll = Math.sin(timeSec * 49.0) * amp * 0.28;
          const slumpEase = 1 - Math.pow(1 - this.deathSlumpProgress, 3);
          const slumpDropY = -0.34 * slumpEase;
          const slumpDutchRoll = 0.19 * slumpEase;
          this.camera.position.set(
            this.collisionBaseCamX + sx,
            Math.max(0.55, this.collisionBaseCamY + slumpDropY + sy),
            this.collisionBaseCamZ,
          );
          this.camera.lookAt(
            this.collisionBaseCamX * 0.94 + sx * 0.4,
            Math.max(0.35, this.collisionBaseCamY * 0.88 - 0.22 + slumpDropY * 0.5 + sy * 0.35),
            this.collisionBaseCamZ - 18,
          );
          this.camera.rotation.z += sRoll + slumpDutchRoll;

          // Keep additive blast, shockwave ring, crash debris & scrap sparks expanding in slow-motion
          this.updateDeathBlast(dt * 0.65, timeSec);
          this.updateParticles(dt * 0.45);
          this.updateScrapMetalParticles(dt * 0.45);

          if (this.pendingDeathCrashTimer > 0) {
            this.pendingDeathCrashTimer = Math.max(0, this.pendingDeathCrashTimer - dt);
            if (this.pendingDeathCrashTimer === 0 && this.pendingDeathRunStats) {
              const statsToDeliver = this.pendingDeathRunStats;
              this.pendingDeathRunStats = null;
              this.callbacks.onGameOver(statsToDeliver);
            }
          }
        } else {
          this.screenShakeIntensity = 0;
          if (this.motionBlurPass) {
            this.motionBlurPass.uniforms.uChromaticAberration.value = 0;
            this.motionBlurPass.uniforms.uChromaticOffset.value.set(0, 0);
          }
          if (this.deathShockwaveRing) {
            this.deathShockwaveRing.visible = false;
          }
        }
        this.afterburnerIntensity = 0;
        this.motionBlurStrength = 0;
        this.smoothCamVelX = 0;
        this.smoothCamVelY = 0;
        if (this.dipperFlashLight) this.dipperFlashLight.intensity = 0;
        if (this.motionBlurPass) {
          this.motionBlurPass.uniforms.uStrength.value = 0;
          this.motionBlurPass.uniforms.uVelocity.value.set(0, 0);
        }
        soundEngine.setRainAmbience(0);
        soundEngine.setWaterfallAmbience(0);
        soundEngine.updateSpeedAmbience(0, false);
        soundEngine.setHoverboardHum(false, 0);
        this.updateParticles(dt);
        this.updateCoinBurstParticles(dt);
        this.updateHoverboardThrusterTrail(dt);
        this.updateAfterburnerParticles(dt);
        this.updateScrapMetalParticles(dt);
      }

      if (this.webglContextLost) {
        this.scheduleNextTick(this.isSoftwareGl);
        return;
      }

      if (this.isSoftwareGl) {
        this.renderer.render(this.scene, this.camera);
        this.afterDraw(tick);
      } else {
        const highSpeedShadowStep =
          !this.cityGlbActive && this.gameState === 'playing' && this.world.player.speed * 3.6 > 105;
        // Skip redundant shadow-map rebuilds in CityGLB mode (vehicles & props use grounded contact shadows)
        if (
          !this.cityGlbActive &&
          !govSnap.degraded &&
          shouldUpdateShadowMapThisFrame(
            this.shadowFrameCounter++,
            this.renderer.shadowMap.enabled,
            false,
            highSpeedShadowStep,
            this.isMobileDevice,
          )
        ) {
          this.renderer.shadowMap.needsUpdate = true;
        }

        // Direct hardware rendering (native AA + ACESFilmicToneMapping) eliminates the heavy offscreen
        // HalfFloat EffectComposer / UnrealBloomPass / full-screen shader bottleneck for locked 60 FPS!
        // Only spin up the post-processing composer briefly for the dramatic death chromatic impact flash.
        const useImpactComposer =
          !this.isMobileDevice &&
          !this.isSoftwareGl &&
          this.deathChromaticTimer > 0.005 &&
          this.graphicsQuality === 'high' &&
          !this.bloomDisabledForSession;
        const postComposer = useImpactComposer ? this.ensurePostProcessingComposer() : null;
        if (postComposer) {
          if (this.bloomPass) {
            this.bloomPass.enabled = false;
          }
          if (this.motionBlurPass) {
            this.motionBlurPass.enabled = true;
          }
          postComposer.render();
        } else {
          this.renderer.render(this.scene, this.camera);
        }
        this.scheduleNextTick(false);
      }
    };

    this.tickRef = tick;
    if (this.renderLoopActive) {
      this.scheduleNextTick(this.isSoftwareGl);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private handleTouchStart = (e: TouchEvent): void => {
    soundEngine.unlock();
    if (this.gameState !== 'playing' || e.touches.length === 0) return;
    const t = e.touches[0];
    this.touchStartX = t.clientX;
    this.touchStartY = t.clientY;
    this.touchOriginX = t.clientX;
    this.touchOriginY = t.clientY;
    this.touchSwiped = false;
    this.lastSwipeAxis = null;
  };

  private handleTouchMove = (e: TouchEvent): void => {
    if (this.gameState !== 'playing' || e.touches.length === 0) return;
    const t = e.touches[0];
    const dx = t.clientX - this.touchStartX;
    const dy = t.clientY - this.touchStartY;
    // Higher sensitivity (100%) -> snappy 15px swipe; lower sensitivity (10%) -> deliberate 46px swipe; 50% -> 28px
    const threshold = Math.round(49 - (this.controlSensitivity / 100) * 34);
    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;

    const axis: 'x' | 'y' = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    const now = performance.now();
    // Allow instant fluid perpendicular combo swipes (e.g., lane-switch -> jump/slide) without lifting thumb;
    // guard same-axis repeats with a crisp 120ms cooldown so one swipe never double-fires.
    if (this.touchSwiped) {
      const cooldownMs = this.lastSwipeAxis === axis ? 120 : 50;
      if (now - this.lastSwipeTime < cooldownMs) return;
    }

    this.touchSwiped = true;
    this.lastSwipeAxis = axis;
    this.lastSwipeTime = now;
    this.touchStartX = t.clientX;
    this.touchStartY = t.clientY;

    if (axis === 'x') {
      queueLaneSwitch(this.world, dx > 0 ? 1 : -1);
    } else {
      if (dy < 0) queueJump(this.world);
      else queueSlide(this.world);
      triggerHaptic(10);
    }
  };

  private handleTouchEnd = (e: TouchEvent): void => {
    if (this.gameState !== 'playing') return;
    const changed = e.changedTouches[0];
    if (!changed) return;
    const dx = changed.clientX - this.touchOriginX;
    const dy = changed.clientY - this.touchOriginY;
    const totalDx = Math.abs(dx);
    const totalDy = Math.abs(dy);

    // Ultra-responsive APK micro-flick capture: if thumb flicked sharply & lifted before touchmove crossed threshold, fire immediately!
    if (!this.touchSwiped && (totalDx >= 14 || totalDy >= 14)) {
      if (totalDx > totalDy) {
        queueLaneSwitch(this.world, dx > 0 ? 1 : -1);
      } else {
        if (dy < 0) queueJump(this.world);
        else queueSlide(this.world);
        triggerHaptic(10);
      }
      this.touchSwiped = true;
      return;
    }

    // Only register genuine non-swiping taps toward double-tap Hoverboard so rapid swipes never waste a board
    if (!this.touchSwiped && totalDx < 14 && totalDy < 14) {
      const now = performance.now();
      if (now - this.lastTapTime < 300) {
        queueHoverboard(this.world);
        this.lastTapTime = 0;
      } else {
        this.lastTapTime = now;
      }
    }
  };

  private handleWebGLContextLost = (e: Event): void => {
    e.preventDefault();
    this.webglContextLost = true;
    if (this.gameState === 'playing') {
      this.setPaused(true);
    }
  };

  private handleWebGLContextRestored = (): void => {
    this.webglContextLost = false;
    this.handleResize();
    if (this.scene && this.camera && this.renderer) {
      this.renderer.render(this.scene, this.camera);
    }
  };

  private handleResize = (): void => {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    const baseDpr = resolveOptimalDpr(
      this.graphicsQuality,
      window.devicePixelRatio || 1,
      this.isSoftwareGl,
      this.isMobileDevice,
    );
    const dpr = Math.min(baseDpr, this.isMobileDevice ? 1.15 : 1.5);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.updateArmsFraming();
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height);
    if (this.composer) {
      // Keep post-processing target lean (<= 1.0x) for crisp frame pacing on resize/fullscreen
      this.composerDpr = Math.min(dpr, 1.0);
      this.composer.setPixelRatio(this.composerDpr);
      this.composer.setSize(width, height);
      if (this.bloomPass) {
        this.bloomPass.setSize(
          Math.max(1, Math.floor(width * 0.25)),
          Math.max(1, Math.floor(height * 0.25)),
        );
      }
      if (this.motionBlurPass) {
        this.motionBlurPass.uniforms.uTexelSize.value.set(
          1 / Math.max(1, Math.floor(width * this.composerDpr)),
          1 / Math.max(1, Math.floor(height * this.composerDpr)),
        );
      }
    }
    if (this.isSoftwareGl) {
      this.renderer.render(this.scene, this.camera);
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (e.repeat) return;
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable)
    ) {
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    // Pause shortcut uses P instead of Escape to avoid exiting fullscreen on CrazyGames
    if (e.code === 'KeyP') {
      if (this.gameState === 'playing') {
        e.preventDefault();
        this.callbacks.onPauseRequest();
      }
      return;
    }

    if (this.gameState !== 'playing') return;
    soundEngine.unlock();

    // Supports Arrows + QWERTY (WASD) + AZERTY (ZQSD) physical key layouts per CrazyGames Guidelines
    switch (e.code) {
      case 'ArrowLeft':
      case 'KeyA':
      case 'KeyQ':
        e.preventDefault();
        queueLaneSwitch(this.world, -1);
        break;
      case 'ArrowRight':
      case 'KeyD':
        e.preventDefault();
        queueLaneSwitch(this.world, 1);
        break;
      case 'ArrowUp':
      case 'KeyW':
      case 'KeyZ':
        e.preventDefault();
        queueJump(this.world);
        triggerHaptic(10);
        break;
      case 'ArrowDown':
      case 'KeyS':
        e.preventDefault();
        queueSlide(this.world);
        triggerHaptic(10);
        break;
      case 'Space':
        e.preventDefault();
        queueHoverboard(this.world);
        break;
      default:
        break;
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (this.isMobileDevice || e.pointerType === 'touch') return;
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    this.pointerTargetX = THREE.MathUtils.clamp((e.clientX / w) * 2 - 1, -1, 1);
    this.pointerTargetY = THREE.MathUtils.clamp((e.clientY / h) * 2 - 1, -1, 1);
    this.pointerIdleSec = 0;
  };

  private handlePointerLeave = (): void => {
    this.pointerTargetX = 0;
    this.pointerTargetY = 0;
  };

  private bindInputs(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('pointermove', this.handlePointerMove, { passive: true });
    document.addEventListener('pointerleave', this.handlePointerLeave);
    this.renderer.domElement.addEventListener('touchstart', this.handleTouchStart, { passive: true });
    this.renderer.domElement.addEventListener('touchmove', this.handleTouchMove, { passive: true });
    this.renderer.domElement.addEventListener('touchend', this.handleTouchEnd, { passive: true });
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleWebGLContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleWebGLContextRestored);
  }

  public getScreenShakeIntensity(): number {
    return this.screenShakeIntensity;
  }

  public getAfterburnerIntensity(): number {
    return this.afterburnerIntensity;
  }

  public getMotionBlurStrength(): number {
    return this.motionBlurStrength;
  }

  public setScreenShakeScale(scale: number): void {
    this.screenShakeScale = THREE.MathUtils.clamp(scale, 0, 2);
  }

  /**
   * Dynamically updates the Three.js procedural skybox dome, horizon fog color, cloud tint,
   * celestial Sun/Moon/Stars visibility, and exposure based on the HUD's active timeOfDay and weather.
   */
  public updateSkyboxForHUD(
    timeOfDay: ActiveTimeOfDay,
    weather: ActiveWeather,
    blend = 1.0,
    refZ = this.world.player.z,
    timeSec = this.elapsedSec,
    skyTheme?: SkyboxThemeConfig,
  ): SkyboxVisualPreset {
    const preset = computeSkyboxVisualPreset(timeOfDay, weather);
    this.currentActiveTimeOfDay = timeOfDay;
    if (!this.skyDome || !this.scene) return preset;

    const alpha = THREE.MathUtils.clamp(blend, 0, 1);
    const bgColor = this.scene.background as THREE.Color;
    _targetColor.setHex(skyTheme ? skyTheme.fogHex : preset.horizonHex);
    if (weather === 'storm' && this.lightningFlash > 0.05) {
      _targetColor.lerp(_color.setHex(0x818cf8), this.lightningFlash * 0.55);
    }
    bgColor.lerp(_targetColor, alpha);

    const fog = this.scene.fog as THREE.FogExp2 | null;
    if (fog) {
      fog.color.copy(bgColor);
    }

    this.skyDome.mesh.position.set(0, -10, refZ);
    this.skyDome.uniforms.uTime.value = timeSec;
    this.skyDome.uniforms.uDayWeight.value +=
      (preset.dayWeight - this.skyDome.uniforms.uDayWeight.value) * alpha;
    this.skyDome.uniforms.uEveningWeight.value +=
      (preset.eveningWeight - this.skyDome.uniforms.uEveningWeight.value) * alpha;
    this.skyDome.uniforms.uNightWeight.value +=
      (preset.nightWeight - this.skyDome.uniforms.uNightWeight.value) * alpha;
    this.skyDome.uniforms.uRainWeight.value +=
      (preset.rainWeight - this.skyDome.uniforms.uRainWeight.value) * alpha;
    this.skyDome.uniforms.uOvercastWeight.value +=
      (preset.overcastWeight - this.skyDome.uniforms.uOvercastWeight.value) * alpha;
    this.skyDome.uniforms.uHorizonColor.value.copy(bgColor);
    this.skyDome.uniforms.uLightning.value = this.lightningFlash;

    if (this.assets?.cloudMat) {
      _targetColor.setHex(skyTheme ? skyTheme.cloudTintHex : preset.cloudTintHex);
      this.assets.cloudMat.color.lerp(_targetColor, alpha);
      this.assets.cloudMat.emissive.copy(_targetColor);
      this.assets.cloudMat.emissiveIntensity =
        0.13 + preset.eveningWeight * 0.12 - preset.nightWeight * 0.08 - preset.rainWeight * 0.05;
    }
    if (this.assets?.cloudShadowMat) {
      const shadowHex =
        preset.nightWeight > 0.5
          ? 0x16243d
          : preset.eveningWeight > 0.5
            ? 0x5d435a
            : preset.rainWeight > 0.4
              ? 0x475971
              : 0x7c95b4;
      _todColor.setHex(shadowHex);
      this.assets.cloudShadowMat.color.lerp(_todColor, alpha);
      this.assets.cloudShadowMat.emissive.copy(_todColor);
      this.assets.cloudShadowMat.emissiveIntensity =
        0.08 + preset.eveningWeight * 0.06 - preset.nightWeight * 0.05;
    }

    const targetSunOpacity = skyTheme ? skyTheme.sunOpacity : preset.sunOpacity;
    const targetMoonOpacity = skyTheme ? skyTheme.moonOpacity : preset.moonOpacity;
    const targetStarOpacity = skyTheme ? skyTheme.starOpacity : preset.starOpacity;
    if (this.celestialRig) {
      this.celestialRig.sunGroup.visible = targetSunOpacity > 0.02;
      this.celestialRig.sunInnerGlowMat.opacity +=
        (targetSunOpacity * 0.48 - this.celestialRig.sunInnerGlowMat.opacity) * alpha;
      this.celestialRig.sunHaloMat.opacity +=
        (targetSunOpacity * 0.30 - this.celestialRig.sunHaloMat.opacity) * alpha;
      this.celestialRig.moonGroup.visible = targetMoonOpacity > 0.02;
      this.celestialRig.moonHaloMat.opacity +=
        (targetMoonOpacity * 0.34 - this.celestialRig.moonHaloMat.opacity) * alpha;
      this.celestialRig.moonRingMat.opacity +=
        (targetMoonOpacity * 0.075 - this.celestialRig.moonRingMat.opacity) * alpha;
      this.celestialRig.starsMesh.visible = targetStarOpacity > 0.02;
      this.celestialRig.starsMat.opacity +=
        (targetStarOpacity - this.celestialRig.starsMat.opacity) * alpha;
    }

    if (this.renderer) {
      const targetExposure = skyTheme ? skyTheme.exposure : preset.exposure;
      this.renderer.toneMappingExposure +=
        (targetExposure - this.renderer.toneMappingExposure) * alpha;
    }

    return preset;
  }

  /**
   * Dynamically adjusts Three.js scene lighting intensities, color shifts, IBL environment intensity,
   * directional celestial angle, roadside lamp color/power, and tower/neon emissives from the active
   * HUD timeOfDay, HUD weather, current district zone, and active environmental skybox theme.
   */
  public updateLightingForHUD(
    timeOfDay: ActiveTimeOfDay,
    weather: ActiveWeather,
    zoneIndex = getZoneIndexForDistance(Math.max(0, -this.world.player.z)),
    blend = 1.0,
    refZ = this.world.player.z,
    skyTheme?: SkyboxThemeConfig,
  ): SceneLightingPreset {
    const safeIdx =
      ((zoneIndex % DISTRICT_ZONES.length) + DISTRICT_ZONES.length) % DISTRICT_ZONES.length;
    const zone = DISTRICT_ZONES[safeIdx];
    const preset = computeSceneLightingPreset(zone, timeOfDay, weather);
    this.activeLightingPreset = preset;

    if (!this.hemiLight || !this.dirLight || !this.rimLight || !this.scene) {
      return preset;
    }

    const alpha = THREE.MathUtils.clamp(blend, 0, 1);

    // 1. Hemisphere Sky & Ground Albedo Fill
    this.hemiLight.color.lerp(_targetColor.setHex(skyTheme ? skyTheme.hemiSkyHex : preset.hemiSkyHex), alpha);
    this.hemiLight.groundColor.lerp(
      _todColor.setHex(skyTheme ? skyTheme.hemiGroundHex : preset.hemiGroundHex),
      alpha,
    );
    const targetHemiInt = skyTheme ? skyTheme.hemiIntensity : preset.hemiIntensity;
    this.hemiLight.intensity +=
      (targetHemiInt + this.lightningFlash * 1.45 - this.hemiLight.intensity) * alpha;

    // 2. Key Directional Sun / Moon Light (color, intensity & elevation-reactive angle tracking player Z)
    this.dirLight.color.lerp(_targetColor.setHex(skyTheme ? skyTheme.dirColorHex : preset.dirColorHex), alpha);
    const targetDirInt =
      (skyTheme ? skyTheme.dirIntensity : preset.dirIntensity) *
      (this.isMobileDevice ? 1.02 : 1.08);
    this.dirLight.intensity +=
      (targetDirInt + this.lightningFlash * 2.4 - this.dirLight.intensity) * alpha;

    const celestialDir = timeOfDay === 'night' ? _moonVec : _sunVec;
    const keyX = THREE.MathUtils.clamp(celestialDir.x * 28 + 14, -24, 24);
    const keyY = THREE.MathUtils.clamp(16 + celestialDir.y * 28, 16, 36);
    const keyZOffset = timeOfDay === 'evening' ? 24 : 18;
    this.dirLight.position.set(keyX, keyY, refZ + keyZOffset);
    this.dirLight.target.position.set(0, 0, refZ - 18);
    this.dirLight.target.updateMatrixWorld();

    // 3. Theme + District-Reactive Rim Accent Light
    this.rimLight.color.lerp(_targetColor.setHex(skyTheme ? skyTheme.rimColorHex : preset.rimColorHex), alpha);
    const targetRimInt = skyTheme ? skyTheme.rimIntensity : preset.rimIntensity;
    this.rimLight.intensity +=
      (targetRimInt + this.lightningFlash * 1.65 - this.rimLight.intensity) * alpha;

    // 4. PBR Studio Environment Intensity (moody dim moonlight at night without bright studio glare)
    const currentEnvInt =
      typeof this.scene.environmentIntensity === 'number' ? this.scene.environmentIntensity : 0.9;
    const baseEnvInt = skyTheme ? skyTheme.environmentIntensity : preset.environmentIntensity;
    const targetEnvInt = Math.min(this.isMobileDevice ? 1.15 : 1.25, baseEnvInt);
    this.scene.environmentIntensity =
      currentEnvInt + (targetEnvInt - currentEnvInt) * alpha;

    // 5. Roadside Streetlamps
    const roadBaseZ = Math.floor((refZ + 8) / 16) * 16 - 8;
    const targetRoadHex = skyTheme ? skyTheme.roadLightHex : preset.roadLightHex;
    const targetRoadInt = skyTheme ? skyTheme.roadLightIntensity : preset.roadLightIntensity;
    for (let i = 0; i < this.roadLights.length; i++) {
      const rl = this.roadLights[i];
      const sideX = i % 2 === 0 ? -5.2 : 5.2;
      const pairIdx = Math.floor(i / 2);
      rl.position.set(sideX, 7.2, roadBaseZ - pairIdx * 16);
      rl.color.lerp(_targetColor.setHex(targetRoadHex), alpha);
      rl.intensity += (targetRoadInt * 0.62 - rl.intensity) * alpha;
    }

    // 6. Photorealistic Time-of-Day Architectural Window Lighting & Signage
    const targetNeonScale = skyTheme ? skyTheme.neonEmissiveScale : preset.neonEmissiveScale;
    const isDayPeriod = timeOfDay === 'day';
    const isEveningPeriod = timeOfDay === 'evening';
    const targetGlassEmissive = isDayPeriod
      ? 0.06
      : isEveningPeriod
        ? 0.28 * targetNeonScale
        : 0.52 * targetNeonScale;
    const targetMasonryEmissive = isDayPeriod
      ? 0.02
      : isEveningPeriod
        ? 0.12 * targetNeonScale
        : 0.22 * targetNeonScale;
    const targetSignEmissive = isDayPeriod
      ? 0.22
      : isEveningPeriod
        ? 0.54 * targetNeonScale
        : 0.72 * targetNeonScale;

    if (this.assets?.glassTowerMat) {
      this.assets.glassTowerMat.emissiveIntensity +=
        (targetGlassEmissive - this.assets.glassTowerMat.emissiveIntensity) * alpha;
    }
    if (this.assets?.glassTowerMats) {
      for (let i = 0; i < this.assets.glassTowerMats.length; i++) {
        this.assets.glassTowerMats[i].emissiveIntensity +=
          (targetGlassEmissive - this.assets.glassTowerMats[i].emissiveIntensity) * alpha;
      }
    }
    if (this.assets?.concreteTowerMat) {
      this.assets.concreteTowerMat.emissiveIntensity +=
        (targetMasonryEmissive - this.assets.concreteTowerMat.emissiveIntensity) * alpha;
    }
    if (this.assets?.classicBuildingMats) {
      for (let i = 0; i < this.assets.classicBuildingMats.length; i++) {
        this.assets.classicBuildingMats[i].emissiveIntensity +=
          (targetMasonryEmissive * 0.92 - this.assets.classicBuildingMats[i].emissiveIntensity) * alpha;
      }
    }
    if (this.assets?.neonSignMats) {
      for (let i = 0; i < this.assets.neonSignMats.length; i++) {
        this.assets.neonSignMats[i].emissiveIntensity +=
          (targetSignEmissive - this.assets.neonSignMats[i].emissiveIntensity) * alpha;
      }
    }
    if (this.assets?.highwaySignMat) {
      const targetHwEmissive = isDayPeriod ? 0.06 : isEveningPeriod ? 0.38 : 0.62;
      this.assets.highwaySignMat.emissiveIntensity +=
        (targetHwEmissive - this.assets.highwaySignMat.emissiveIntensity) * alpha;
    }

    return preset;
  }

  public getActiveLightingPreset(): SceneLightingPreset | null {
    return this.activeLightingPreset;
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    soundEngine.stopMusic();

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    document.removeEventListener('pointerleave', this.handlePointerLeave);
    this.renderer.domElement.removeEventListener('touchstart', this.handleTouchStart);
    this.renderer.domElement.removeEventListener('touchmove', this.handleTouchMove);
    this.renderer.domElement.removeEventListener('touchend', this.handleTouchEnd);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleWebGLContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleWebGLContextRestored);

    this.clearDynamicMeshes();
    for (const group of this.cityGlbTiles.values()) {
      this.scene.remove(group);
    }
    this.cityGlbTiles.clear();
    for (const group of this.cityThreeLaneRoadTiles.values()) {
      this.scene.remove(group);
    }
    this.cityThreeLaneRoadTiles.clear();
    if (this.cityThreeLaneRoadOverlay) {
      this.scene.remove(this.cityThreeLaneRoadOverlay.startCapGroup);
      this.cityThreeLaneRoadOverlay.dispose();
      this.cityThreeLaneRoadOverlay = null;
    }
    for (const group of this.cityStreetPropsTiles.values()) {
      this.scene.remove(group);
    }
    this.cityStreetPropsTiles.clear();
    if (this.cityStreetPropsRig) {
      this.scene.remove(this.cityStreetPropsRig.startCapGroup);
      this.cityStreetPropsRig.dispose();
      this.cityStreetPropsRig = null;
    }
    if (this.cityGlbRig) {
      this.scene.remove(this.cityGlbRig.startCapGroup);
      this.scene.remove(this.cityGlbRig.skylineGroup);
      this.cityGlbRig.dispose();
      this.cityGlbRig = null;
    }
    if (this.carGlbRig) {
      this.carGlbRig.dispose();
      this.carGlbRig = null;
    }
    if (this.busGlbRig) {
      this.busGlbRig.dispose();
      this.busGlbRig = null;
    }
    if (this.hoverboardGlbRig) {
      this.hoverboardGlbRig.dispose();
      this.hoverboardGlbRig = null;
    }
    if (this.aerialTrafficGroup) {
      this.scene.remove(this.aerialTrafficGroup);
      this.aerialTrafficGroup = null;
    }
    this.aerialFlyingCars = [];
    for (const entry of this.skyCarMeshes.values()) {
      this.scene.remove(entry.group);
    }
    this.skyCarMeshes.clear();
    if (this.flyingCarGlbRig) {
      this.flyingCarGlbRig.dispose();
      this.flyingCarGlbRig = null;
    }
    this.camera.remove(this.carriedDronePivot);
    this.carriedDronePivot.clear();
    this.carriedDroneClone = null;
    if (this.flyDroneGlbRig) {
      this.flyDroneGlbRig.dispose();
      this.flyDroneGlbRig = null;
    }
    this.tileBridgeTrains.clear();
    if (this.bridgeTrainGlbRig) {
      this.bridgeTrainGlbRig.dispose();
      this.bridgeTrainGlbRig = null;
    }
    if (this.trainCrossingGlbRig) {
      this.trainCrossingGlbRig.dispose();
      this.trainCrossingGlbRig = null;
    }
    if (this.handsGlbRig) {
      this.handsGlbRig.dispose();
      this.handsGlbRig = null;
    }
    this.mountainWaterfallRig?.dispose();
    this.mountainWaterfallRig = null;
    this.trackGenerator?.dispose();
    this.textureManager.dispose(false);
    this.assetManager?.dispose();
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry?.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material?.dispose();
      }
    });
    this.bloomPass?.dispose();
    this.composer?.dispose();
    this.composerTarget?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
