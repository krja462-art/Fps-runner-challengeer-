import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { computeTunnelAcousticLevel, soundEngine, triggerHaptic } from './audio';
import {
  RunnerAssetManager,
  type AssetManagerStats,
  type ManagedAssetKey,
} from './assetManager';
import { InfiniteTrackGenerator } from './infiniteTrackGenerator';
import {
  CITY_GLB_SCALE,
  CITY_GLB_URL,
  computeCityTileIndices,
  loadCityGlbRig,
  updateCityGlbAtmosphere,
  type CityGlbRig,
} from './cityGlbLoader';
import { buildCityLaneTrafficRig, type CityLaneTrafficRig } from './cityLaneTraffic';
import {
  buildBillboardAdPool,
  detectRuntimeRegionProfile,
  pickRandomizedBillboardAd,
  type LocalizedRegionProfile,
} from './billboardAds';
import { getHoverboardSpeedMultiplier, getTrailConfig } from './economy';
import {
  CURVE_START_DIST,
  applyWorldCurveToObject,
  computeCurveCameraResponse,
  computeRoadCurveOffset,
  createWorldCurveUniforms,
  sampleRoadCurvatureAtDistance,
  sampleRoadVerticalCurvature,
} from './roadCurve';
import { computeCyberBloomParams, computeDeathChromaticShake } from './vfxEffects';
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
  buildCyberBikeGroup,
  buildFlyingCarGroup,
  buildHazardWarningLightGroup,
  buildHighBarrierGroup,
  buildLowBarrierGroup,
  buildMetroTrainGroup,
  buildModernCarGroup,
  buildNeonGateGroup,
  buildPlayerHoverboardGroup,
  buildPowerUpGroup,
  buildRealisticBirdGroup,
  buildRealisticSkyDome,
  buildRobotArmsGroup,
  buildRobotLegsGroup,
  buildSkyAirplaneGroup,
  buildTrackSegmentGroup,
  buildTrafficSignalGroup,
  buildTunnelVolumetricFogGroup,
  buildVolumetricSunRaysGroup,
  createSharedAssets,
  type CelestialRig,
  type PlayerArmsRig,
  type PlayerLegsRig,
  type RealisticSkyDome,
  type SharedAssets,
} from './models';
import {
  AdaptivePerformanceGovernor,
  resolveOptimalDpr,
  shouldRunBloomComposer,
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
  TimeOfDayMode,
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
const _neonColorA = new THREE.Color();
const _neonColorB = new THREE.Color();
const NEON_COURSE_HEX = [
  0x00e5ff, // Electric Ice Cyan
  0xff2ec4, // Hyper Neon Magenta
  0x3b82f6, // Royal Electric Sapphire
  0x10f5a0, // Hyper Emerald Mint
  0xfbbf24, // Solar Racing Gold
  0xa855f7, // Ultraviolet Pulse
] as const;
const _todColor = new THREE.Color();
const _sunVec = new THREE.Vector3();
const _sunScaleVec = new THREE.Vector3(1, 1, 1);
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
  private cityGlbRig: CityGlbRig | null = null;
  private cityGlbActive = false;
  private cityGlbLoading = true;
  private cityGlbGroup = new THREE.Group();
  private cityGlbTiles = new Map<number, THREE.Group>();
  private cityGlbTilePool: THREE.Group[] = [];
  private cityLaneTrafficRig: CityLaneTrafficRig | null = null;
  private readonly cityGlbSkylineOffsetZ = -28;
  private clouds: CloudDriftAgent[] = [];
  private groundPlane!: THREE.Mesh;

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
    nitro: [],
  };
  private nextPoolVariant = 0;
  private activeObstacleIds = new Set<number>();
  private activePowerUpIds = new Set<number>();

  // Vehicle headlight flash, horn & Doppler pass-by tracking
  private carHornTriggeredIds = new Set<number>();
  private crossTrainHornIds = new Set<number>();
  private crossTrainCloseHornIds = new Set<number>();
  private crossTrainBrakeIds = new Set<number>();
  private crossTrainWhooshIds = new Set<number>();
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
  private readonly curveUniforms = createWorldCurveUniforms();
  private curveSmooth = sampleRoadCurvatureAtDistance(0);
  private curveVertSmooth = sampleRoadVerticalCurvature(0);
  private curveHorizonShiftX = computeRoadCurveOffset(168, sampleRoadCurvatureAtDistance(0), 0).x * 0.84;
  private skyTrafficGroup!: THREE.Group;
  private skyTrafficCars: Array<{
    group: THREE.Group;
    mode: 'longitudinal' | 'crossing';
    laneX: number;
    baseY: number;
    offsetZ: number;
    offsetX: number;
    speed: number;
    dir: -1 | 1;
    phase: number;
    strobeL?: THREE.Mesh;
    strobeR?: THREE.Mesh;
  }> = [];
  private skyAirlinersGroup!: THREE.Group;
  private skyAirliners: Array<{
    group: THREE.Group;
    baseY: number;
    offsetZ: number;
    offsetX: number;
    speed: number;
    dir: -1 | 1;
    phase: number;
  }> = [];
  private skyBirdsGroup!: THREE.Group;
  private skyBirds: Array<{
    root: THREE.Group;
    innerWingL: THREE.Group;
    outerWingL: THREE.Group;
    innerWingR: THREE.Group;
    outerWingR: THREE.Group;
    offsetX: number;
    offsetY: number;
    offsetZ: number;
    flapSpeed: number;
    phase: number;
  }> = [];
  private timeOfDayMode: TimeOfDayMode = 'auto';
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
    this.timeOfDayMode = initialSave.timeOfDay ?? 'auto';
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
    const startupDpr = isUltraLowRamPhone
      ? Math.min(baseOptimalDpr, 1.15)
      : this.isMobileDevice && startupMemProfile.isLowMemoryDevice
        ? Math.min(baseOptimalDpr, 1.2)
        : baseOptimalDpr;
    this.renderer.setPixelRatio(startupDpr);
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled =
      !this.isSoftwareGl && !this.isMobileDevice && this.graphicsQuality !== 'low';
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = this.renderer.shadowMap.enabled;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    const startZone = DISTRICT_ZONES[0];
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(startZone.horizonHex);
    this.scene.fog = new THREE.FogExp2(startZone.horizonHex, startZone.fogDensity);

    // Realistic procedural atmospheric GLSL Sky dome (Day, Evening Sunset, Night & FBM Clouds)
    this.skyDome = buildRealisticSkyDome();
    this.scene.add(this.skyDome.mesh);
    const phi = THREE.MathUtils.degToRad(90 - startZone.skySunElevation);
    const theta = THREE.MathUtils.degToRad(startZone.skySunAzimuth);
    _sunVec.setFromSphericalCoords(1, phi, theta);
    this.skyDome.uniforms.uSunDir.value.copy(_sunVec);

    // Cinema 35mm HD first-person camera framing (aspect-aware FOV + 0.22 near plane for crisp depth & hands precision)
    const initialFov = computeDesktopBaseFov(width / height);
    const farClip = this.isMobileDevice
      ? this.graphicsQuality === 'low'
        ? 300
        : 350
      : this.graphicsQuality === 'low'
        ? 380
        : 460;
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
    const shadowMapDim =
      this.graphicsQuality === 'high' && !startupMemProfile.isLowMemoryDevice ? 2048 : 1024;
    this.dirLight.shadow.mapSize.set(shadowMapDim, shadowMapDim);
    this.dirLight.shadow.radius = 2.8;
    this.dirLight.shadow.camera.near = 2;
    this.dirLight.shadow.camera.far = 120;
    const d = 32;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.bias = -0.00035;
    this.dirLight.shadow.normalBias = 0.028;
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
      memProfile.tier === 'ultra-low' ? 2 : memProfile.tier === 'low' ? 4 : this.isMobileDevice ? 8 : 12,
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
      const roadAniso = Math.min(memProfile.tier === 'low' ? 8 : 16, maxAniso);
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
    this.assetManager.registerFallback('train', () => buildMetroTrainGroup(this.assets));
    this.assetManager.registerFallback('coin', () => {
      const grp = new THREE.Group();
      const rim = new THREE.Mesh(this.assets.coinMetalGeo, this.assets.coinRimMat);
      const disc = new THREE.Mesh(this.assets.coinDiscGeo, this.assets.coinCoreMat);
      disc.rotation.x = Math.PI / 2;
      grp.add(rim, disc);
      return grp;
    });
    this.refreshRandomizedBillboards('all');

    // Urban ground base extending to horizon fog
    this.groundMat = new THREE.MeshStandardMaterial({
      color: startZone.groundHex,
      roughness: 0.88,
      metalness: 0.1,
    });
    this.groundPlane = new THREE.Mesh(new THREE.PlaneGeometry(560, 560, 12, 32), this.groundMat);
    this.groundPlane.rotation.x = -Math.PI / 2;
    this.groundPlane.position.y = -0.26;
    applyWorldCurveToObject(this.groundPlane, this.curveUniforms, true);
    this.scene.add(this.groundPlane);

    // Three.js Infinite Track Generator: spawns road segments ahead of the camera and removes/pools segments behind the player
    // Mobile uses 6 active segments (160m ahead) so forward track recycling stays hidden behind atmospheric horizon fog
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

        // Attach pre-built procedural Neon Gate & roadside Red Traffic Signal assemblies (zero mid-run GC)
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

        // Skip multi-plane additive volumetric tunnel fog shader on mobile GPUs to eliminate full-screen overdraw stalls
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
        applyWorldCurveToObject(seg, this.curveUniforms, true);
        return seg;
      },
      onSegmentActivated: (seg, _segIdx, worldZ) => {
        this.applyDistrictToSegment(seg, Math.max(0, -worldZ));
      },
    });
    this.trackGenerator.reset(0);
    this.trackSegments = this.trackGenerator.getActiveSegments();
    // Hide the old procedural city immediately while full-size City.glb downloads so it never flashes
    for (const seg of this.trackSegments) {
      seg.visible = false;
    }
    this.cityGlbGroup.name = 'city-glb-world-root';
    this.scene.add(this.cityGlbGroup);
    void this.initCityGlbWorld();

    // Sky dome shader handles multi-altitude cirrus & volumetric cumulus clouds natively (zero plastic clay puff meshes)

    // Dynamic 3D Celestial Rig (Sun, Cratered Moon & 740-Star Skyfield) opening into wide-open horizon sky
    this.celestialRig = buildCelestialRig(this.assets);
    this.scene.add(this.celestialRig.group);

    // Multi-Tier Building-Height Sky Flying Car Highway (realistic eVTOL vehicles cruising past skyscrapers)
    this.skyTrafficGroup = new THREE.Group();
    this.skyTrafficCars = [];
    // Sleek tapered aviation light-streaks (cinematic eVTOL corridors without blocky neon bars)
    const skyTailGeo = new THREE.ConeGeometry(0.065, 6.4, 6);
    skyTailGeo.rotateX(-Math.PI / 2);
    const skyTailRedMat = new THREE.MeshBasicMaterial({
      color: 0xe11d48,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const skyTailCyanMat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.17,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const skyStrobeMat = new THREE.MeshBasicMaterial({
      color: 0xf8fafc,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const skyStrobeGeo = new THREE.SphereGeometry(0.11, 6, 6);
    const skySpecs: Array<{
      mode: 'longitudinal' | 'crossing';
      laneX: number;
      baseY: number;
      offsetZ: number;
      offsetX: number;
      speed: number;
      dir: -1 | 1;
      scale: number;
    }> = [
      // Longitudinal skyway lanes flanking & soaring cleanly through the skyscraper corridor
      { mode: 'longitudinal', laneX: -7.5, baseY: 12.5, offsetZ: -38, offsetX: 0, speed: 24, dir: -1, scale: 1.28 },
      { mode: 'longitudinal', laneX: 7.8, baseY: 14.5, offsetZ: -78, offsetX: 0, speed: 28, dir: 1, scale: 1.32 },
      { mode: 'longitudinal', laneX: -4.2, baseY: 18.0, offsetZ: -115, offsetX: 0, speed: 32, dir: -1, scale: 1.36 },
      { mode: 'longitudinal', laneX: 4.8, baseY: 22.5, offsetZ: -58, offsetX: 0, speed: 22, dir: 1, scale: 1.42 },
      { mode: 'longitudinal', laneX: -10.5, baseY: 26.5, offsetZ: -145, offsetX: 0, speed: 35, dir: -1, scale: 1.48 },
      { mode: 'longitudinal', laneX: 10.2, baseY: 30.0, offsetZ: -102, offsetX: 0, speed: 30, dir: 1, scale: 1.46 },
      // Cross-avenue skyscraper fly-bridges sweeping visibly across the open skyline
      { mode: 'crossing', laneX: 0, baseY: 13.5, offsetZ: -48, offsetX: -14, speed: 18, dir: 1, scale: 1.3 },
      { mode: 'crossing', laneX: 0, baseY: 17.5, offsetZ: -74, offsetX: 16, speed: 22, dir: -1, scale: 1.38 },
      { mode: 'crossing', laneX: 0, baseY: 22.0, offsetZ: -108, offsetX: -6, speed: 25, dir: 1, scale: 1.44 },
      { mode: 'crossing', laneX: 0, baseY: 27.5, offsetZ: -142, offsetX: 12, speed: 20, dir: -1, scale: 1.5 },
    ];
    for (let i = 0; i < skySpecs.length; i++) {
      const sp = skySpecs[i];
      const car = buildFlyingCarGroup(this.assets, i + 2, false);
      car.scale.setScalar(sp.scale);
      // Realistic subtle tapered navigation light-trails trailing behind the flying car (-Z local rear)
      const trailMat = sp.dir === 1 ? skyTailRedMat : skyTailCyanMat;
      const trailL = new THREE.Mesh(skyTailGeo, trailMat);
      trailL.position.set(-0.74, 0.78, -5.4);
      const trailR = new THREE.Mesh(skyTailGeo, trailMat);
      trailR.position.set(0.74, 0.78, -5.4);
      const strobeL = new THREE.Mesh(skyStrobeGeo, skyStrobeMat);
      strobeL.position.set(-0.98, 0.86, 1.9);
      const strobeR = new THREE.Mesh(skyStrobeGeo, skyStrobeMat);
      strobeR.position.set(0.98, 0.86, 1.9);
      car.add(trailL, trailR, strobeL, strobeR);

      if (sp.mode === 'longitudinal') {
        // Local +Z faces nose; dir === 1 flies toward +Z (oncoming), dir === -1 flies ahead (-Z)
        car.rotation.y = sp.dir === 1 ? 0 : Math.PI;
      } else {
        car.rotation.y = sp.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
      }
      this.skyTrafficGroup.add(car);
      this.skyTrafficCars.push({
        group: car,
        mode: sp.mode,
        laneX: sp.laneX,
        baseY: sp.baseY,
        offsetZ: sp.offsetZ,
        offsetX: sp.offsetX,
        speed: sp.speed,
        dir: sp.dir,
        phase: i * 1.37,
        strobeL,
        strobeR,
      });
    }
    applyWorldCurveToObject(this.skyTrafficGroup, this.curveUniforms, true);
    this.scene.add(this.skyTrafficGroup);

    // High-Altitude Cruising Commercial Jet Airliners (twin contrails, wingtip nav beacons & tail strobe)
    this.skyAirlinersGroup = new THREE.Group();
    this.skyAirliners = [];
    const airlinerSpecs: Array<{
      baseY: number;
      offsetZ: number;
      offsetX: number;
      speed: number;
      dir: -1 | 1;
      scale: number;
    }> = [
      // High-altitude stratospheric cruise lanes WAY above skyscrapers and birds
      { baseY: 94, offsetZ: -190, offsetX: -52, speed: 12.0, dir: 1, scale: 1.32 },
      { baseY: 112, offsetZ: -222, offsetX: 58, speed: 10.2, dir: -1, scale: 1.08 },
    ];
    for (let i = 0; i < airlinerSpecs.length; i++) {
      const sp = airlinerSpecs[i];
      const jet = buildSkyAirplaneGroup(this.assets, i);
      jet.scale.setScalar(sp.scale);
      jet.rotation.y = sp.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
      jet.rotation.z = sp.dir === 1 ? -0.045 : 0.045;
      this.skyAirlinersGroup.add(jet);
      this.skyAirliners.push({
        group: jet,
        baseY: sp.baseY,
        offsetZ: sp.offsetZ,
        offsetX: sp.offsetX,
        speed: sp.speed,
        dir: sp.dir,
        phase: i * 2.1,
      });
    }
    applyWorldCurveToObject(this.skyAirlinersGroup, this.curveUniforms, true);
    this.scene.add(this.skyAirlinersGroup);

    // Realistic Sculpted V-Formation Soaring Bird Flock (two-segment articulated wings, strictly separated from jets)
    this.skyBirdsGroup = new THREE.Group();
    this.skyBirds = [];
    const birdOffsets: Array<[number, number, number]> = [
      [0, 0, 0],
      [-2.8, 0.45, -2.1],
      [2.8, 0.45, -2.1],
      [-5.4, 0.85, -4.2],
      [5.4, 0.85, -4.2],
      [-7.8, 1.25, -6.3],
      [7.8, 1.25, -6.3],
    ];
    for (let i = 0; i < birdOffsets.length; i++) {
      const [ox, oy, oz] = birdOffsets[i];
      const bird = buildRealisticBirdGroup();
      bird.root.position.set(ox, oy, oz);
      bird.root.scale.setScalar(1.05 + (i % 2) * 0.14);
      this.skyBirdsGroup.add(bird.root);
      this.skyBirds.push({
        root: bird.root,
        innerWingL: bird.innerWingL,
        outerWingL: bird.outerWingL,
        innerWingR: bird.innerWingR,
        outerWingR: bird.outerWingR,
        offsetX: ox,
        offsetY: oy,
        offsetZ: oz,
        flapSpeed: 4.8 + (i % 3) * 0.45,
        phase: i * 0.78,
      });
    }
    this.scene.add(this.skyBirdsGroup);

    // First-Person HD Cybernetic Robot Arms & Sliding Legs (Human hands removed completely)
    this.robotArms = buildRobotArmsGroup(this.assets);
    this.robotArms.group.visible = false;
    this.robotLegs = buildRobotLegsGroup(this.assets);
    this.robotLegs.group.visible = false;
    this.camera.add(this.robotArms.group, this.robotLegs.group);
    this.playerArms = this.robotArms;
    this.playerLegs = this.robotLegs;
    this.assetManager.registerFallback('player', () => this.robotArms.group.clone(true));
    this.updateArmsFraming();

    // Player First-Person Hoverboard attachment
    const trailCfg = getTrailConfig(this.saveData.equippedTrail);
    const hb = buildPlayerHoverboardGroup(trailCfg);
    this.hoverboardMesh = hb.group;
    this.hoverboardGlowMat = hb.glowMat;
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
    applyWorldCurveToObject(this.coinMetalInstanced, this.curveUniforms, true);
    applyWorldCurveToObject(this.coinDiscInstanced, this.curveUniforms, true);
    applyWorldCurveToObject(this.coinShadowInstanced, this.curveUniforms, true);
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
  }

  /**
   * Asynchronously pre-caches and pre-uploads all environment textures (plus mipmaps)
   * into GPU VRAM via THREE.LoadingManager & renderer.initTexture during the loading screen,
   * eliminating mid-gameplay frame stalls from late WebGL texture uploads.
   */
  public async preloadEnvironmentTextures(
    onProgress?: (snapshot: TexturePreloadProgress) => void,
  ): Promise<TexturePreloadProgress> {
    const result = await this.textureManager.preloadAll(
      this.isSoftwareGl ? null : this.renderer,
      {
        batchSize: this.isMobileDevice ? 3 : 4,
        onProgress,
      },
    );
    if (!this.disposed && !this.isSoftwareGl && !this.shadersCompiledOnce) {
      this.compilePooledShadersOnce();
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
    // Preserve native Retina HiDPI crispness on Desktop High (up to 2.0x) so offscreen composer never softens edges
    this.composerDpr = Math.min(rendererDpr, 2.0);
    const rtWidth = Math.max(1, Math.floor(width * this.composerDpr));
    const rtHeight = Math.max(1, Math.floor(height * this.composerDpr));

    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const isWebGL2 = this.renderer.capabilities.isWebGL2 && typeof gl?.getParameter === 'function';
    const maxSamples = isWebGL2 ? Number(gl.getParameter(gl.MAX_SAMPLES) || 0) : 0;
    const targetSamples = maxSamples >= 4 ? 4 : 0;

    this.composerTarget = new THREE.WebGLRenderTarget(rtWidth, rtHeight, {
      samples: targetSamples,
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
      0.11,
      0.20,
      1.55,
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

  private compilePooledShadersOnce(): void {
    if (this.shadersCompiledOnce) return;
    this.shadersCompiledOnce = true;
    const toggled: THREE.Object3D[] = [];
    for (const pool of Object.values(this.freeObstaclePool)) {
      const sample = pool[0];
      if (sample && !sample.visible) {
        sample.position.set(0, -12, -24);
        sample.visible = true;
        toggled.push(sample);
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
    this.renderer.compile(this.scene, this.camera);
    for (const obj of toggled) {
      obj.visible = false;
      obj.position.set(0, 0, 0);
    }
  }

  private prewarmEntityPools(): void {
    const obstacleTypes: ObstacleType[] = [
      'car',
      'hover_car',
      'cyber_bike',
      'drone',
      'train',
      'cross_train',
      'low_barrier',
      'high_barrier',
    ];
    // Generous pre-warmed pools so high-speed difficulty ramps NEVER allocate new Three.js meshes mid-frame
    const prewarmCounts: Record<ObstacleType, number> = {
      train: 8,
      cross_train: 3,
      car: 14,
      low_barrier: 12,
      high_barrier: 10,
      hover_car: 10,
      cyber_bike: 10,
      drone: 10,
    };
    for (const t of obstacleTypes) {
      const count = prewarmCounts[t];
      for (let i = 0; i < count; i++) {
        const mesh = this.createObstacleMesh(t, i);
        applyWorldCurveToObject(mesh, this.curveUniforms, true);
        mesh.visible = false;
        this.scene.add(mesh);
        this.freeObstaclePool[t].push(mesh);
      }
    }
    const powerTypes: PowerUpType[] = ['magnet', 'multiplier', 'hoverboard', 'nitro'];
    for (const pt of powerTypes) {
      for (let i = 0; i < 4; i++) {
        const pu = buildPowerUpGroup(pt, this.assets);
        applyWorldCurveToObject(pu, this.curveUniforms, true);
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
      applyWorldCurveToObject(root, this.curveUniforms, true);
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

  private getActiveTimeOfDayForCity(): 'day' | 'dusk' | 'night' {
    if (this.timeOfDayMode === 'day') return 'day';
    if (this.timeOfDayMode === 'evening') return 'dusk';
    if (this.timeOfDayMode === 'night') return 'night';
    const theme = SKYBOX_THEMES[this.currentSkyThemeId];
    if (theme?.mappedTimeOfDay === 'night') return 'night';
    if (theme?.mappedTimeOfDay === 'evening') return 'dusk';
    return 'day';
  }

  private async initCityGlbWorld(): Promise<void> {
    this.cityGlbLoading = true;
    try {
      const rig = await loadCityGlbRig(this.renderer, CITY_GLB_URL, CITY_GLB_SCALE);
      if (this.disposed) {
        rig.dispose();
        return;
      }
      this.cityGlbRig = rig;
      this.cityGlbActive = true;
      this.cityGlbLoading = false;
      this.cityGlbGroup.add(rig.skylineGroup);
      this.cityGlbGroup.add(rig.startCapGroup);
      if (!this.cityLaneTrafficRig) {
        this.cityLaneTrafficRig = buildCityLaneTrafficRig();
        applyWorldCurveToObject(this.cityLaneTrafficRig.group, this.curveUniforms, true);
        this.cityGlbGroup.add(this.cityLaneTrafficRig.group);
      }
      applyWorldCurveToObject(rig.corridorTemplate, this.curveUniforms, true);
      applyWorldCurveToObject(rig.skylineGroup, this.curveUniforms, true);
      applyWorldCurveToObject(rig.startCapGroup, this.curveUniforms, true);
      for (const seg of this.trackSegments) {
        seg.visible = false;
      }
      const refZ =
        this.gameState === 'playing' || this.gameState === 'paused' || this.gameState === 'gameover'
          ? this.world.player.z
          : this.titleTourZ;
      this.syncCityGlbTiles(refZ);
      this.cityLaneTrafficRig.update(
        refZ,
        0,
        this.world.player.speed,
        this.getActiveTimeOfDayForCity(),
      );
      updateCityGlbAtmosphere(rig, {
        timeOfDay: this.getActiveTimeOfDayForCity(),
        wetness:
          this.currentActiveWeather === 'storm'
            ? 1
            : this.currentActiveWeather === 'rain'
              ? 0.72
              : 0,
      });
      console.info('[CityGLB] Full-size City.glb active (endless 5-tile mode).');
    } catch (err) {
      this.cityGlbLoading = false;
      for (const seg of this.trackSegments) {
        seg.visible = true;
      }
      console.warn('[CityGLB] Failed to load City.glb; keeping procedural city fallback.', err);
    }
  }

  private syncCityGlbTiles(refZ: number): void {
    const rig = this.cityGlbRig;
    if (!rig || !this.cityGlbActive) return;

    const range = computeCityTileIndices(refZ, rig.tileWorldLength, 1, 3);
    const keepSet = new Set(range.indices);

    for (const [idx, tile] of this.cityGlbTiles.entries()) {
      if (!keepSet.has(idx)) {
        tile.visible = false;
        this.cityGlbGroup.remove(tile);
        this.cityGlbTiles.delete(idx);
        this.cityGlbTilePool.push(tile);
      }
    }

    for (const idx of range.indices) {
      let tile = this.cityGlbTiles.get(idx);
      if (!tile) {
        tile = this.cityGlbTilePool.pop() ?? rig.corridorTemplate.clone(true);
        tile.name = `city-glb-tile-${idx}`;
        tile.position.set(0, 0, idx * rig.tileWorldLength);
        tile.visible = true;
        this.cityGlbGroup.add(tile);
        this.cityGlbTiles.set(idx, tile);
      } else {
        tile.position.set(0, 0, idx * rig.tileWorldLength);
        tile.visible = true;
      }
    }

    rig.skylineGroup.position.set(0, 0, refZ + this.cityGlbSkylineOffsetZ);
    rig.startCapGroup.visible = refZ > -120;
  }

  private applyDistrictToSegment(seg: THREE.Group, distanceMeters: number): void {
    if (this.cityGlbActive || this.cityGlbLoading) {
      seg.visible = false;
    }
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
    nitroActive = false,
  ): void {
    const trail = getTrailConfig(this.saveData.equippedTrail);
    const palette = nitroActive
      ? [0xff6b1a, 0xffb703, 0x00f5ff, 0xffffff]
      : hoverboardActive
        ? [trail.primaryHex, trail.secondaryHex, 0xffffff]
        : [0x00f5ff, 0xff2a85, trail.primaryHex, 0xffe066];
    // Twin neon jet-boot / thruster emitters flanking the player character, streaking backward behind the runner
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
      slot.x = px + side * (nitroActive ? 0.42 + Math.random() * 0.36 : 0.36 + Math.random() * 0.34);
      slot.y = Math.max(0.18, py + 0.34 + Math.random() * 0.72);
      slot.z = pz - 0.55 + Math.random() * 0.4;
      slot.vx = side * (0.45 + Math.random() * 0.85);
      slot.vy = (Math.random() - 0.35) * 0.8;
      slot.vz = (nitroActive ? 34 : 22) + intensity * 26 + Math.random() * 6; // shoots swiftly backward behind player
      slot.length = (nitroActive ? 1.55 : 1.0) + intensity * 1.45 + Math.random() * 0.5;
      slot.thickness = (nitroActive ? 1.0 : 0.75) + intensity * 0.85;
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
    const tod = computeTimeOfDayState(this.timeOfDayMode, progressDist, weatherClockSec);
    const liveThemeId =
      this.timeOfDayMode === 'day'
        ? 'azure_daylight'
        : this.timeOfDayMode === 'evening'
          ? 'sunset_neon'
          : this.timeOfDayMode === 'night'
            ? 'cyber_midnight'
            : resolveBaseSkyboxThemeForClock(this.cachedClockDate);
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

    const wasSnap = this.snapAtmosphere;
    const blendRate = this.timeOfDayMode !== 'auto' ? 4.8 : activeEventCfg ? 2.4 : 0.85;
    const blend = wasSnap ? 1.0 : 1 - Math.exp(-blendRate * dt);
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
    // Crystal-clear open-world sky: strip milky horizon fog band except subtle moisture during rain/storm
    const clearMistTarget =
      activeWeather === 'storm'
        ? 0.18
        : activeWeather === 'rain'
          ? 0.14
          : activeWeather === 'fog'
            ? 0.22
            : 0.0;
    this.skyDome.uniforms.uFogMistBand.value +=
      (Math.min(clearMistTarget, skyTheme.fogMistBand * 0.35 + clearMistTarget) -
        this.skyDome.uniforms.uFogMistBand.value) *
      blend;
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
        ? 0.00048
        : activeWeather === 'storm'
          ? 0.00042
          : activeWeather === 'rain'
            ? 0.00032
            : activeWeather === 'snow'
              ? 0.00030
              : 0.00010;
    const baseFogDensity = Math.max(skyTheme.fogDensity * 0.24, weatherFogFloor);
    const targetFogDensity = Math.min(
      activeWeather === 'fog' ? 0.00052 : activeWeather === 'storm' ? 0.00045 : 0.00024,
      baseFogDensity * skyPreset.fogDensityMultiplier,
    );
    // Compute proximity to the nearest metro Neon Gate / tunnel section for depth-based volumetric tunnel fog
    let nearestTunnelDist = Number.POSITIVE_INFINITY;
    if (!this.cityGlbActive && !this.cityGlbLoading) {
      for (let i = 0; i < this.trackSegments.length; i++) {
        const seg = this.trackSegments[i];
        const ng = seg.userData.neonGate as THREE.Group | undefined;
        if (ng && ng.visible) {
          const dz = Math.abs(seg.position.z - refZ);
          if (dz < nearestTunnelDist) nearestTunnelDist = dz;
        }
      }
    } else {
      for (let i = 0; i < this.trackSegments.length; i++) {
        this.trackSegments[i].visible = false;
      }
    }
    const tunnelProximity = THREE.MathUtils.clamp(1 - nearestTunnelDist / 44, 0, 1);
    const tunnelFogParams = computeTunnelVolumetricFogParams(
      targetFogDensity,
      speedKmh,
      tunnelProximity,
    );
    const eventFogExtra = activeEventCfg ? 0.00008 * eventBlend : 0;
    fog.density += (Math.min(0.00062, tunnelFogParams.sceneFogDensity + eventFogExtra) - fog.density) * blend;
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
      soundEngine.setWaterfallAmbience(0);
    } else {
      soundEngine.setRainAmbience(0);
      soundEngine.setWaterfallAmbience(0);
      soundEngine.setTunnelReverb(0);
    }

    this.groundMat.color.lerp(_targetColor.setHex(zone.groundHex), blend);
    if (this.cityGlbActive) {
      const mappedCityTod: 'day' | 'dusk' | 'night' =
        skyTheme.mappedTimeOfDay === 'night'
          ? 'night'
          : skyTheme.mappedTimeOfDay === 'evening'
            ? 'dusk'
            : 'day';
      const cityWetness =
        activeWeather === 'storm' ? 1 : activeWeather === 'rain' ? 0.72 : 0;
      updateCityGlbAtmosphere(this.cityGlbRig, {
        timeOfDay: mappedCityTod,
        wetness: cityWetness,
        fogColor: fog.color,
      });
      this.groundMat.color.lerp(
        _todColor.setHex(
          mappedCityTod === 'night' ? 0x0b1020 : mappedCityTod === 'dusk' ? 0x26202a : 0x3b424d,
        ),
        0.55 * blend,
      );
    } else if (skyTheme.mappedTimeOfDay === 'night' || tod.nightWeight > 0.25) {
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

    // Open-world sky dome & celestial rig frame the horizon continuously without a mountain waterfall wall

    // Animate Multi-Tier Building-Height Sky Flying Cars smoothly relative to runner Z (zero GC)
    if (this.skyTrafficGroup && this.skyTrafficCars.length > 0) {
      this.skyTrafficGroup.position.set(0, 0, refZ);
      for (let i = 0; i < this.skyTrafficCars.length; i++) {
        const fc = this.skyTrafficCars[i];
        const hoverBob = Math.sin(timeSec * 1.6 + fc.phase) * 0.55;
        const bankRoll = Math.sin(timeSec * 0.85 + fc.phase) * 0.065;
        if (fc.mode === 'longitudinal') {
          const spanZ = 220;
          let z = fc.offsetZ + fc.dir * ((timeSec * fc.speed) % spanZ);
          if (z > 22) z -= spanZ;
          if (z < -198) z += spanZ;
          fc.group.position.set(fc.laneX, fc.baseY + hoverBob, z);
          fc.group.rotation.z = bankRoll;
          fc.group.rotation.x = fc.dir === 1 ? 0.03 : -0.03;
        } else {
          const spanX = 148;
          let x = fc.offsetX + fc.dir * ((timeSec * fc.speed) % spanX);
          if (x > 74) x -= spanX;
          if (x < -74) x += spanX;
          fc.group.position.set(x, fc.baseY + hoverBob, fc.offsetZ);
          fc.group.rotation.z = bankRoll;
          fc.group.rotation.x = 0.025;
        }
        if (fc.strobeL && fc.strobeR) {
          const strobeOn = Math.sin(timeSec * 8.5 + fc.phase * 2.3) > 0.35;
          fc.strobeL.visible = strobeOn;
          fc.strobeR.visible = strobeOn;
        }
      }
    }

    // Strictly separate High-Altitude Commercial Jet Airliners & Realistic Bird Flock (NEVER fly together!)
    const isNightSky = skyTheme.mappedTimeOfDay === 'night';
    const skyCycle = timeSec % 52;
    // Daytime/Dusk alternates: 0..24s Airliner crosses alone high overhead | 27..49s Birds glide alone mid-high
    // Nighttime: Airliners cruise serenely across starry sky with strobes; birds rest (hidden).
    const airlinerSlotActive = isNightSky || skyCycle < 24;
    const birdsSlotActive = !isNightSky && activeWeather !== 'storm' && skyCycle >= 27 && skyCycle < 49;

    if (this.skyAirlinersGroup && this.skyAirliners.length > 0) {
      this.skyAirlinersGroup.visible = airlinerSlotActive;
      this.skyAirlinersGroup.position.set(0, 0, refZ);
      if (airlinerSlotActive) {
        const jetProgress = isNightSky ? (timeSec * 0.045) % 1 : skyCycle / 24;
        for (let i = 0; i < this.skyAirliners.length; i++) {
          const al = this.skyAirliners[i];
          // Only show the primary jet during daytime alternating passes for clean uncluttered sky realism
          const showThisJet = i === 0 || isNightSky;
          al.group.visible = showThisJet;
          if (!showThisJet) continue;
          const x = al.dir === 1
            ? -112 + jetProgress * 224
            : 112 - ((timeSec * al.speed) % 224);
          al.group.position.set(
            x,
            al.baseY + Math.sin(timeSec * 0.35 + al.phase) * 0.85,
            al.offsetZ,
          );
          al.group.rotation.z = (al.dir === 1 ? -0.04 : 0.04) + Math.sin(timeSec * 0.3 + al.phase) * 0.018;
          const strobes = al.group.userData.strobeMeshes as THREE.Mesh[] | undefined;
          if (strobes && strobes.length >= 4) {
            const antiColl = Math.sin(timeSec * 5.8 + al.phase) > 0.65;
            const tailFlash = Math.sin(timeSec * 7.2 + al.phase * 1.9) > 0.78;
            strobes[2].visible = tailFlash;
            strobes[3].visible = antiColl;
          }
        }
      }
    }

    // Animate Realistic Two-Segment Articulated Bird Flock (strictly hidden whenever jet airliners are active!)
    if (this.skyBirdsGroup && this.skyBirds.length > 0) {
      const showBirds = birdsSlotActive && !airlinerSlotActive;
      this.skyBirdsGroup.visible = showBirds;
      if (showBirds) {
        const flockProgress = (skyCycle - 27) / 22;
        const flockX = -92 + flockProgress * 184;
        const flockY = 48 + Math.sin(timeSec * 0.45) * 2.4;
        const flockZ = refZ - 102 + Math.cos(timeSec * 0.32) * 7;
        this.skyBirdsGroup.position.set(flockX, flockY, flockZ);
        this.skyBirdsGroup.rotation.y = Math.PI / 2 - 0.16;
        for (let i = 0; i < this.skyBirds.length; i++) {
          const b = this.skyBirds[i];
          const flapCycle = Math.sin(timeSec * b.flapSpeed + b.phase);
          const glideMask = Math.sin(timeSec * 0.72 + b.phase) > 0.18 ? 0.18 : 1.0;
          const innerAng = flapCycle * 0.48 * glideMask + 0.10;
          const outerLag = Math.sin(timeSec * b.flapSpeed + b.phase - 0.65) * 0.52 * glideMask - 0.12;
          b.innerWingL.rotation.z = -innerAng;
          b.innerWingR.rotation.z = innerAng;
          b.outerWingL.rotation.z = -outerLag;
          b.outerWingR.rotation.z = outerLag;
          b.root.position.y = b.offsetY + Math.sin(timeSec * 1.9 + b.phase) * 0.38;
        }
      }
    }

    const roadLightPower = THREE.MathUtils.clamp(lightingPreset.roadLightIntensity / 7.6, 0, 1.35);
    const cityMilestone = resolveCityThemeForScore(this.world.player.score);
    const neonScale =
      lightingPreset.neonEmissiveScale *
      cityMilestone.neonEmissiveBoost *
      (isCyberStormSurge ? 1.18 : 1.0);

    // Smoothly morph skyscrapers, concrete facades, window emissive glow & neon signage across score milestones
    // Darken base facade albedo at night/dusk so glowing architectural windows pop with photorealistic Unreal-5 contrast!
    const mBlend = wasSnap ? 1.0 : Math.min(1, dt * 1.8);
    const nightFacadeShade = isNightSky ? 0.36 : skyTheme.mappedTimeOfDay === 'evening' ? 0.70 : 1.0;
    if (this.assets?.glassTowerMats) {
      _targetColor.setHex(cityMilestone.skyscraperTintHex).multiplyScalar(isNightSky ? 0.46 : skyTheme.mappedTimeOfDay === 'evening' ? 0.78 : 1.0);
      _todColor.setHex(cityMilestone.windowEmissiveHex);
      for (let i = 0; i < this.assets.glassTowerMats.length; i++) {
        this.assets.glassTowerMats[i].color.lerp(_targetColor, mBlend);
        this.assets.glassTowerMats[i].emissive.lerp(_todColor, mBlend);
      }
    }
    if (this.assets?.glassTowerMat) {
      this.assets.glassTowerMat.color.lerp(
        _targetColor.setHex(cityMilestone.skyscraperTintHex).multiplyScalar(isNightSky ? 0.46 : skyTheme.mappedTimeOfDay === 'evening' ? 0.78 : 1.0),
        mBlend,
      );
      this.assets.glassTowerMat.emissive.lerp(_todColor.setHex(cityMilestone.windowEmissiveHex), mBlend);
    }
    if (this.assets?.concreteTowerMat) {
      this.assets.concreteTowerMat.color.lerp(
        _targetColor.setHex(cityMilestone.concreteTintHex).multiplyScalar(nightFacadeShade),
        mBlend,
      );
    }
    if (this.assets?.classicBuildingMats) {
      _targetColor.setHex(cityMilestone.concreteTintHex).multiplyScalar(nightFacadeShade);
      for (let i = 0; i < this.assets.classicBuildingMats.length; i++) {
        this.assets.classicBuildingMats[i].color.lerp(_targetColor, mBlend);
      }
    }
    if (this.assets?.neonSignMats) {
      for (let i = 0; i < this.assets.neonSignMats.length; i++) {
        const idxA = i % NEON_COURSE_HEX.length;
        const idxB = (i + 2) % NEON_COURSE_HEX.length;
        const wave = 0.5 + 0.5 * Math.sin(timeSec * (1.25 + (i % 3) * 0.28) + i * 1.35);
        _neonColorA.setHex(NEON_COURSE_HEX[idxA]);
        _neonColorB.setHex(NEON_COURSE_HEX[idxB]);
        _neonColorA.lerp(_neonColorB, wave * 0.65);
        this.assets.neonSignMats[i].emissive.lerp(_neonColorA, Math.min(1, dt * 3.8));
      }
    }

    // Distinct HD Neon Course Animations: Buildings, Roadside Furniture, Monorail & Express Buses
    if (this.assets) {
      const neonCourseGain = 0.22 + tod.eveningWeight * 0.55 + tod.nightWeight * 0.95;
      // Course A: Electric Cyan <-> Royal Sapphire roadside strips & building accent ribs
      const cyWave = 0.5 + 0.5 * Math.sin(timeSec * 1.9);
      _neonColorA.setHex(0x00e5ff).lerp(_neonColorB.setHex(0x3b82f6), cyWave * 0.72);
      this.assets.neonCyanMat.emissive.copy(_neonColorA);
      this.assets.neonCyanMat.emissiveIntensity = (0.7 + cyWave * 0.75) * (0.65 + neonCourseGain * 0.9);

      // Course B: Hyper Magenta <-> Ultraviolet chase on commercial accents & plaza edges
      const mgWave = 0.5 + 0.5 * Math.sin(timeSec * 2.25 + 1.4);
      _neonColorA.setHex(0xff2ec4).lerp(_neonColorB.setHex(0x9333ea), mgWave * 0.74);
      this.assets.neonMagentaMat.emissive.copy(_neonColorA);
      this.assets.neonMagentaMat.emissiveIntensity = (0.75 + mgWave * 0.8) * (0.6 + neonCourseGain * 0.92);

      // Course C: Solar Amber Gold <-> Coral pulse on caution trims & gantry lights
      const amWave = 0.5 + 0.5 * Math.sin(timeSec * 2.6 + 2.8);
      _neonColorA.setHex(0xfbbf24).lerp(_neonColorB.setHex(0xf97316), amWave * 0.68);
      this.assets.neonAmberMat.emissive.copy(_neonColorA);
      this.assets.neonAmberMat.emissiveIntensity = (0.72 + amWave * 0.72) * (0.62 + neonCourseGain * 0.85);

      // Course D: Hyper Emerald <-> Aqua-Teal flow on eco kiosks, railings & street planters
      const emWave = 0.5 + 0.5 * Math.sin(timeSec * 1.65 + 4.1);
      _neonColorA.setHex(0x10f5a0).lerp(_neonColorB.setHex(0x06b6d4), emWave * 0.72);
      this.assets.neonEmeraldMat.emissive.copy(_neonColorA);
      this.assets.neonEmeraldMat.emissiveIntensity = (0.68 + emWave * 0.72) * (0.62 + neonCourseGain * 0.88);

      // Roadside vending / digital bin / monorail neon pulse courses
      const vendWave = 0.5 + 0.5 * Math.sin(timeSec * 1.5 + 0.8);
      _neonColorA.setHex(0x38bdf8).lerp(_neonColorB.setHex(0xa855f7), vendWave * 0.65);
      this.assets.vendingGlowMat.emissive.copy(_neonColorA);
      this.assets.vendingGlowMat.emissiveIntensity = 0.38 + (0.45 + vendWave * 0.55) * neonCourseGain;
      this.assets.digitalBinMat.emissive.setHex(0x00e5ff);
      this.assets.digitalBinMat.emissiveIntensity = 0.3 + (0.4 + Math.sin(timeSec * 2.4) * 0.25) * neonCourseGain;
      this.assets.monorailDigitalMat.emissiveIntensity = 0.45 + (0.6 + Math.sin(timeSec * 3.1) * 0.3) * neonCourseGain;

      // Express Bus glowing neon livery stripe courses (different color course per bus variant)
      if (this.assets.busStripeMats) {
        for (let i = 0; i < this.assets.busStripeMats.length; i++) {
          const bMat = this.assets.busStripeMats[i];
          const bWave = 0.5 + 0.5 * Math.sin(timeSec * 2.35 + i * 1.65);
          _neonColorA.setHex(NEON_COURSE_HEX[i % NEON_COURSE_HEX.length]);
          _neonColorB.setHex(NEON_COURSE_HEX[(i + 1) % NEON_COURSE_HEX.length]);
          bMat.emissive.copy(_neonColorA).lerp(_neonColorB, bWave * 0.55);
          bMat.emissiveIntensity = (0.35 + bWave * 0.55) * (0.45 + neonCourseGain * 1.25);
        }
      }

      // Hover-car metallic neon accent glow
      if (this.assets.hoverCarPaintMats) {
        for (let i = 0; i < this.assets.hoverCarPaintMats.length; i++) {
          const hWave = 0.5 + 0.5 * Math.sin(timeSec * 2.1 + i * 1.1);
          const hMat = this.assets.hoverCarPaintMats[i];
          _neonColorA.setHex(NEON_COURSE_HEX[(i * 2) % NEON_COURSE_HEX.length]);
          hMat.emissive.copy(_neonColorA);
          hMat.emissiveIntensity = (0.04 + hWave * 0.08) * (0.5 + neonCourseGain * 1.4);
        }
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
    for (const seg of this.trackSegments) {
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
              (p.nitroTimer > 0 ? 0.32 : 0),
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
          streakRatio * (p.nitroTimer > 0 ? 0.64 : zoneSpeedBoost ? 0.56 : 0.44);
        this.speedStreakMat.color.setHex(
          p.nitroTimer > 0
            ? 0xfb923c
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
    let group: THREE.Group;
    if (type === 'car') group = buildModernCarGroup(this.assets, id);
    else if (type === 'hover_car') group = buildFlyingCarGroup(this.assets, id, true);
    else if (type === 'cyber_bike') group = buildCyberBikeGroup(this.assets, id, false);
    else if (type === 'drone') group = buildClassicDroneGroup(this.assets, id, true);
    else if (type === 'train') group = buildMetroTrainGroup(this.assets, id);
    else if (type === 'cross_train') {
      return buildCrossingTrainGroup(this.assets, this.effectiveAnisotropy, this.isLowMemoryDevice);
    } else if (type === 'low_barrier') group = buildLowBarrierGroup(this.assets);
    else group = buildHighBarrierGroup(this.assets, id);

    // Attach sleek HD Neon Underglow Course wash beneath moving cars, hover cars, bikes & buses
    if (type === 'car' || type === 'hover_car' || type === 'cyber_bike' || type === 'train') {
      const [uw, ul] =
        type === 'train'
          ? [3.8, 12.8]
          : type === 'hover_car'
            ? [3.1, 5.9]
            : type === 'cyber_bike'
              ? [1.85, 3.4]
              : [2.85, 5.4];
      const baseColor = NEON_COURSE_HEX[Math.abs(id) % NEON_COURSE_HEX.length];
      const underMat = new THREE.MeshBasicMaterial({
        color: baseColor,
        map: this.assets.celestialGlowTex,
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        toneMapped: false,
      });
      const underPlane = new THREE.Mesh(new THREE.PlaneGeometry(uw, ul), underMat);
      underPlane.rotation.x = -Math.PI / 2;
      underPlane.position.y = 0.045;
      underPlane.userData.animated = true;
      group.add(underPlane);
      group.userData.neonUnderglowMat = underMat;
      group.userData.neonCourseSeed = Math.abs(id);
    }

    return group;
  }

  private applyVehicleSkinVariant(group: THREE.Group, type: ObstacleType, variant: number): void {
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
    applyWorldCurveToObject(created, this.curveUniforms, true);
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
    const created = buildPowerUpGroup(type, this.assets);
    applyWorldCurveToObject(created, this.curveUniforms, true);
    this.scene.add(created);
    return created;
  }

  private syncWorldMeshes(timeSec: number, dt: number): void {
    const refZ =
      this.gameState === 'intro' ||
      this.gameState === 'loading' ||
      this.gameState === 'title' ||
      this.gameState === 'splash' ||
      this.gameState === 'matchmaking'
        ? this.titleTourZ
        : this.world.player.z;

    // Update shared GPU vertex-curvature uniforms once per frame so roads, curbs, guardrails, buildings, coins & vehicles bend seamlessly
    this.curveUniforms.uCurveFactorX.value = this.curveSmooth;
    this.curveUniforms.uCurveFactorY.value = this.curveVertSmooth;
    this.curveUniforms.uCurveRefZ.value = refZ;
    this.curveUniforms.uCurveStartDist.value = CURVE_START_DIST;

    // 1. Advance Three.js InfiniteTrackGenerator (spawns segments ahead of camera & removes segments behind player)
    this.trackGenerator.update(refZ);
    this.trackSegments = this.trackGenerator.getActiveSegments();
    if (this.cityGlbActive) {
      this.syncCityGlbTiles(refZ);
      this.cityLaneTrafficRig?.update(
        refZ,
        dt,
        this.world.player.speed,
        this.getActiveTimeOfDayForCity(),
      );
    }
    if (this.cityGlbActive || this.cityGlbLoading) {
      for (const seg of this.trackSegments) {
        seg.visible = false;
      }
    }
    for (const seg of this.trackSegments) {
      // Keep segments locked at exact world X=0 / yaw=0 so GPU shader curves vertices with zero seams
      seg.position.x = 0;
      seg.rotation.y = 0;
      if (this.cityGlbActive || this.cityGlbLoading) continue;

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

      // Roadside trees remain firmly rooted & steady (zero sliding/swaying distortion)
      const foliage = seg.userData.animatedFoliage as THREE.Object3D[] | undefined;
      if (foliage) {
        for (let i = 0; i < foliage.length; i++) {
          foliage[i].rotation.set(0, 0, 0);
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
      const obsDistAhead = refZ - obs.z;
      const obsCurve = computeRoadCurveOffset(obsDistAhead, this.curveSmooth, this.curveVertSmooth);
      // Keep world X on exact lane centerline; GPU vertex shader shifts mesh seamlessly with asphalt!
      const laneX = obs.type === 'cross_train' ? 0 : laneToX(obs.lane);
      mesh.position.set(laneX, 0, obs.z);
      if (obs.type !== 'cross_train') {
        mesh.rotation.y = obsCurve.yaw * 0.55;
        mesh.rotation.z =
          obs.type === 'cyber_bike'
            ? obsCurve.bank * 1.85
            : obs.type === 'car' || obs.type === 'hover_car'
              ? obsCurve.bank * 0.55
              : 0;
      }

      if (obs.type === 'cross_train') {
        const gapCenter = obs.gapCenterX ?? 0;
        const gapWidth = obs.gapWidth ?? 3.4;
        const halfGap = gapWidth * 0.5;
        const carLen = 10.6 * 1.24;
        const leftCar = mesh.userData.leftCar as THREE.Group | undefined;
        const rightCar = mesh.userData.rightCar as THREE.Group | undefined;
        const gapGroup = mesh.userData.gapGroup as THREE.Group | undefined;
        const jumpStripMat = mesh.userData.jumpStripMat as THREE.MeshBasicMaterial | undefined;
        const beaconMatL = mesh.userData.beaconMatL as THREE.MeshBasicMaterial | undefined;
        const beaconMatR = mesh.userData.beaconMatR as THREE.MeshBasicMaterial | undefined;

        // Hide crossing train cars completely until the high-speed arrival trigger fires,
        // so the train never sits visibly parked on the track as the runner approaches!
        const trainHasEntered = Boolean(obs.crossStopped || (obs.crossSpeed ?? 0) > 0.01);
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
            crossDistAhead > 2 &&
            crossDistAhead < 68 &&
            !this.crossTrainWhooshIds.has(obs.id)
          ) {
            this.crossTrainWhooshIds.add(obs.id);
            const crossSpeedRatio = THREE.MathUtils.clamp((player.speed - 12) / 14, 0, 1);
            soundEngine.playTrainCrossWhoosh(crossSpeedRatio, crossDir);
          }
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
          obs.type === 'train'
            ? 0.44 * 1.24
            : obs.type === 'cyber_bike'
              ? 0.34 * 1.16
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
        const baseCone = isNightBeam ? 0.24 : isSunsetBeam ? 0.14 : 0.045;
        const baseFlare = isNightBeam ? 0.48 : isSunsetBeam ? 0.34 : 0.20;
        const baseGround = isNightBeam ? 0.36 : isSunsetBeam ? 0.22 : 0.09;
        if (flashConeMat) {
          flashConeMat.opacity = baseCone + flashBoost * (isNightBeam ? 0.26 : 0.18);
        }
        if (flashFlareMat) {
          flashFlareMat.opacity = baseFlare + flashBoost * 0.42;
        }
        if (flashGroundMat) {
          flashGroundMat.opacity = baseGround + flashBoost * (isNightBeam ? 0.32 : 0.22);
        }
        if (flashFlares) {
          const s = (isNightBeam ? 0.96 : 0.78) + flashBoost * 0.44;
          for (let i = 0; i < flashFlares.length; i++) {
            flashFlares[i].scale.set(s, s * 0.92, 1);
          }
        }
      }

      if (obs.type === 'car') {
        const chassis = mesh.userData.chassis as THREE.Group | undefined;
        if (chassis) {
          chassis.position.y = Math.sin(timeSec * 14.5 + obs.id) * 0.022;
          chassis.rotation.z = Math.sin(timeSec * 3.1 + obs.id) * 0.018;
          chassis.rotation.x = Math.cos(timeSec * 6.8 + obs.id * 1.3) * 0.008;
        }
      } else if (obs.type === 'train') {
        // Realistic heavy bus/transit coach low-frequency air-suspension roll & road-joint pitch
        mesh.position.y = Math.sin(timeSec * 9.5 + obs.id) * 0.014;
        mesh.rotation.x = Math.cos(timeSec * 4.4 + obs.id) * 0.006;
        mesh.rotation.z = Math.sin(timeSec * 2.1 + obs.id) * 0.012;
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
          hoverRoot.rotation.x = Math.cos(timeSec * 2.6 + obs.id) * 0.022;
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
        mesh.rotation.z = Math.sin(timeSec * 4.2 + obs.id) * 0.135;
        mesh.position.y = Math.abs(Math.sin(timeSec * 16 + obs.id)) * 0.018;
        mesh.rotation.x = Math.sin(timeSec * 8.2 + obs.id) * 0.012;
        const obsJets = mesh.userData.jets as THREE.Mesh[] | undefined;
        if (obsJets) {
          const pulse = 0.85 + Math.sin(timeSec * 26 + obs.id) * 0.32;
          for (let i = 0; i < obsJets.length; i++) {
            obsJets[i].scale.set(1, pulse, 1);
          }
        }
      }

      // Per-vehicle animated HD Neon Underglow Course (unique hue chase per car/bike/bus/hover car)
      const underMat = mesh.userData.neonUnderglowMat as THREE.MeshBasicMaterial | undefined;
      if (underMat) {
        const seed = (mesh.userData.neonCourseSeed as number | undefined) ?? obs.id;
        const cIdxA = seed % NEON_COURSE_HEX.length;
        const cIdxB = (seed + 2) % NEON_COURSE_HEX.length;
        const courseRate =
          obs.type === 'cyber_bike' ? 3.8 : obs.type === 'hover_car' ? 2.9 : obs.type === 'train' ? 2.0 : 2.5;
        const wave = 0.5 + 0.5 * Math.sin(timeSec * courseRate + seed * 1.17);
        _neonColorA.setHex(NEON_COURSE_HEX[cIdxA]).lerp(_neonColorB.setHex(NEON_COURSE_HEX[cIdxB]), wave * 0.72);
        underMat.color.copy(_neonColorA);
        const skyIdNow = this.currentSkyThemeId ?? 'azure_daylight';
        const todGain = skyIdNow === 'cyber_midnight' ? 1.0 : skyIdNow === 'sunset_neon' ? 0.72 : 0.38;
        underMat.opacity = (0.34 + wave * 0.32) * todGain;
      }
    }
    if (this.dipperFlashLight) {
      if (strongestDipperBoost > 0.05) {
        this.dipperFlashLight.position.set(strongestDipperX, strongestDipperY, strongestDipperZ);
        this.dipperFlashLight.intensity = strongestDipperBoost * 9.5;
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
        this.crossTrainWhooshIds.delete(id);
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
      const isNitro = pu.type === 'nitro';
      mesh.position.set(
        laneToX(pu.lane),
        pu.y + Math.sin(timeSec * (isNitro ? 4.8 : 3.2)) * (isNitro ? 0.18 : 0.14),
        pu.z,
      );
      mesh.rotation.y = timeSec * (isNitro ? 3.8 : 2.5);
      mesh.rotation.z = Math.sin(timeSec * (isNitro ? 3.1 : 2.1) + pu.id) * 0.14;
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
      timeOfDay: save.timeOfDay ?? 'auto',
    };
    this.world.weatherMode = 'auto';
    this.timeOfDayMode = save.timeOfDay ?? 'auto';
    this.world.timeOfDay = this.timeOfDayMode;
    const nextBoardSpeedLevel = Math.max(1, Math.min(5, Math.round(save.boardSpeedLevel ?? 1)));
    this.world.player.boardSpeedLevel = nextBoardSpeedLevel;
    this.world.player.boardSpeedMultiplier = getHoverboardSpeedMultiplier(nextBoardSpeedLevel);
    this.controlSensitivity = save.controlSensitivity ?? 50;
    this.applyGraphicsSettings(save.graphicsQuality ?? 'high', save.targetFps ?? 60);
    this.syncActiveArmsRig();
    const boardSkin = getBoardSkinConfig(save.equippedBoardSkin);
    this.hoverboardGlowMat.color.setHex(boardSkin.primaryHex);
    this.hoverboardGlowMat.emissive.setHex(boardSkin.primaryHex);
    const activeAuraMat = this.hoverboardMesh?.userData.activeAuraMat as
      | THREE.MeshBasicMaterial
      | undefined;
    const groundCushionMat = this.hoverboardMesh?.userData.groundCushionMat as
      | THREE.MeshBasicMaterial
      | undefined;
    const noseFlareMat = this.hoverboardMesh?.userData.noseFlareMat as
      | THREE.MeshBasicMaterial
      | undefined;
    if (activeAuraMat) activeAuraMat.color.setHex(boardSkin.primaryHex);
    if (groundCushionMat) groundCushionMat.color.setHex(boardSkin.secondaryHex);
    if (noseFlareMat) noseFlareMat.color.setHex(boardSkin.primaryHex);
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
      const dpr = resolveOptimalDpr(
        quality,
        window.devicePixelRatio || 1,
        false,
        this.isMobileDevice,
      );
      this.renderer.setPixelRatio(dpr);
      this.renderer.shadowMap.enabled = !this.isMobileDevice && quality !== 'low';
      this.renderer.shadowMap.needsUpdate = this.renderer.shadowMap.enabled;
      if (this.composer) {
        const width = Math.max(1, this.container.clientWidth || window.innerWidth);
        const height = Math.max(1, this.container.clientHeight || window.innerHeight);
        this.composerDpr = Math.min(dpr, 2.0);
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
    if (this.textures?.sectorBillboard) {
      updateArenaBillboardTexture(this.textures.sectorBillboard, subtitle);
    }
  }

  private refreshRandomizedBillboards(slot: 'building' | 'road' | 'ticker' | 'all' = 'all'): void {
    if (!this.textures) return;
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
    this.trackGenerator.reset(0);
    this.trackSegments = this.trackGenerator.getActiveSegments();
    if (this.cityGlbActive || this.cityGlbLoading) {
      for (const seg of this.trackSegments) seg.visible = false;
      if (this.cityGlbActive) this.syncCityGlbTiles(0);
    }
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
      const baseDpr = resolveOptimalDpr(
        this.graphicsQuality,
        window.devicePixelRatio || 1,
        false,
        this.isMobileDevice,
      );
      if (Math.abs(this.renderer.getPixelRatio() - baseDpr) > 0.02) {
        this.renderer.setPixelRatio(baseDpr);
      }
    }
    this.lastTime = performance.now();
    this.scheduleNextTick(this.isSoftwareGl);
    this.hudSyncTimer = 0;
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
    this.curveSmooth = sampleRoadCurvatureAtDistance(0);
    this.curveVertSmooth = sampleRoadVerticalCurvature(0);
    this.curveHorizonShiftX = computeRoadCurveOffset(168, this.curveSmooth, 0).x * 0.42;
    this.curveUniforms.uCurveFactorX.value = this.curveSmooth;
    this.curveUniforms.uCurveFactorY.value = this.curveVertSmooth;
    this.curveUniforms.uCurveRefZ.value = 0;
    this.carHornTriggeredIds.clear();
    this.crossTrainHornIds.clear();
    this.crossTrainCloseHornIds.clear();
    this.crossTrainBrakeIds.clear();
    this.crossTrainWhooshIds.clear();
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
    if (!this.isMobileDevice) {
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
        this.timeOfDayMode,
        this.runElapsedSec,
        this.cachedClockDate,
        {
          count: this.stuntComboCount,
          timer: this.stuntComboTimer,
          reason: this.stuntComboReason,
        },
        this.world.eventsSurvived,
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
      this.timeOfDayMode,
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
    this.trackGenerator.reset(0);
    this.trackSegments = this.trackGenerator.getActiveSegments();
    if (this.cityGlbActive || this.cityGlbLoading) {
      for (const seg of this.trackSegments) seg.visible = false;
      if (this.cityGlbActive) this.syncCityGlbTiles(0);
    }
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
          const hasNonNitro = events.powerUpsCollected.some((t) => t !== 'nitro');
          if (hasNonNitro) {
            soundEngine.playPowerUp();
            triggerHaptic([18, 25, 18]);
          }
        }
        if (events.nitroActivated) {
          soundEngine.playNitroBoost();
          triggerHaptic([28, 22, 56]);
          this.collisionShakeDuration = 0.28;
          this.collisionShakeTimer = 0.28;
          this.collisionShakeMagnitude = 0.125 * this.screenShakeScale;
          this.callbacks.onHUDUpdate(this.buildCurrentHUDState());
        }
        if (events.nitroSmashedCount > 0) {
          soundEngine.playNitroSmash();
          triggerHaptic(22);
          this.collisionShakeDuration = 0.18;
          this.collisionShakeTimer = 0.18;
          this.collisionShakeMagnitude = 0.11 * this.screenShakeScale;
          if (!govSnap.degraded) {
            this.spawnParticleBurst(
              p.x,
              p.y + 0.95,
              p.z - 2.4,
              this.isMobileDevice ? 8 : 14,
              0xff7a1a,
              11.5,
            );
            this.spawnParticleBurst(
              p.x,
              p.y + 1.05,
              p.z - 2.3,
              this.isMobileDevice ? 5 : 9,
              0x38bdf8,
              10.0,
            );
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
                p.nitroTimer > 0 ? 0xff9f43 : isWet ? 0xbae6fd : 0x94a3b8,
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

          const riderLegRig = this.hoverboardMesh.userData.riderLegRig as
            | {
                group: THREE.Group;
                frontShin: THREE.Group;
                frontThigh: THREE.Group;
                rearShin: THREE.Group;
                rearThigh: THREE.Group;
              }
            | undefined;
          if (riderLegRig) {
            // Kept structurally mounted above the deck on layer 2 (hidden from first-person camera layer 0)
            riderLegRig.group.visible = p.alive;
            const carveLean = THREE.MathUtils.clamp(p.cameraRoll * 2.2, -0.34, 0.34);
            const crouch = !p.isGrounded
              ? 0.18 + Math.max(0, Math.min(0.14, p.vy * 0.012))
              : 0.02 + Math.abs(carveLean) * 0.14 + Math.min(0.16, p.landingImpulse * 0.22);
            riderLegRig.group.rotation.z = -carveLean * 0.38;
            // Forward lean (-X pitches torso/knees toward -Z nose of hoverboard)
            riderLegRig.group.rotation.x = !p.isGrounded ? -0.10 : -0.04;
            riderLegRig.group.scale.y = 1 - crouch * 0.34;
            riderLegRig.group.position.y = crouch * 0.018;
          }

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

        // Visual Max-Speed & Hypersonic Nitro Afterburner Effect (vivid plasma ribbons streaking behind player)
        const baseAfterburner = computeAfterburnerIntensity(
          p.speed,
          p.baseSpeed,
          p.maxSpeed,
          p.alive,
          p.hoverboardTimer > 0,
        );
        const targetAfterburner = p.alive && p.nitroTimer > 0 ? 1.0 : baseAfterburner;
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
              p.nitroTimer > 0,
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

        // First-Person HD Cybernetic Robot Arms synced to Stride, Real Parkour Hand-Grab Vault, Athletic Jump, Slide & Hoverboard
        this.playerArms = this.robotArms;
        this.playerArms.group.visible = p.alive;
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

          // Update smooth desktop pointer parallax (gently recenters when idle or on mobile)
          this.pointerIdleSec += dt;
          const pointerActive = !this.isMobileDevice && this.pointerIdleSec < 3.5;
          const pxTarget = pointerActive ? this.pointerTargetX : 0;
          const pyTarget = pointerActive ? this.pointerTargetY : 0;
          const ptrAlpha = 1 - Math.exp(-6.5 * dt);
          this.pointerSmoothX += (pxTarget - this.pointerSmoothX) * ptrAlpha;
          this.pointerSmoothY += (pyTarget - this.pointerSmoothY) * ptrAlpha;
          const ptrParallax = computePointerParallax(
            this.pointerSmoothX,
            this.pointerSmoothY,
            !this.isMobileDevice,
          );

          if (p.hoverboardTimer > 0) {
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
            const nitroBlend = p.nitroSpeedBlend || 0;
            const swingAmp = 0.68 + driveRatio * 0.36 + nitroBlend * 0.20;
            const landBrace = Math.min(1, p.landingImpulse * 1.25);
            const slidePush = Math.min(1, p.slideRecoveryTimer / 0.28);
            const footStrikeDip = Math.pow(Math.abs(swing), 1.65) * (0.032 + driveRatio * 0.015);
            const laneCutDelta = THREE.MathUtils.clamp((laneToX(p.targetLane) - p.x) * 0.28, -0.35, 0.35);

            // Asymmetric human swing curve: snappier drive forward, slightly softer arc behind the hip
            const lDrive = swing >= 0 ? Math.pow(swing, 0.84) : -Math.pow(-swing, 1.14);
            const rDrive = -swing >= 0 ? Math.pow(-swing, 0.84) : -Math.pow(swing, 1.14);

            targetLShoulderX =
              lDrive * swingAmp - landBrace * 0.28 + slidePush * 0.22 + driveRatio * 0.08 + nitroBlend * 0.14;
            targetRShoulderX =
              rDrive * swingAmp - landBrace * 0.28 + slidePush * 0.22 + driveRatio * 0.08 + nitroBlend * 0.14;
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
            targetArmGroupZ = -0.034 * driveRatio - nitroBlend * 0.068;
            targetArmGroupPitchX =
              -0.026 * driveRatio - nitroBlend * 0.044 + landBrace * 0.072 - slidePush * 0.048;
          }

          // Secondary spring-damper inertia: wrists whip naturally on lane-cuts, landings, jumps & high-speed wind buffet
          const rawLaneAccel = (laneCutVec - this.armPrevLaneVel) / Math.max(0.008, dt);
          this.armPrevLaneVel = laneCutVec;
          const wristDecay = Math.exp(-9.5 * dt);
          this.armWristImpulseZ = this.armWristImpulseZ * wristDecay + THREE.MathUtils.clamp(-rawLaneAccel * 0.008, -0.09, 0.09);
          this.armWristImpulseX =
            this.armWristImpulseX * wristDecay +
            THREE.MathUtils.clamp((p.landingImpulse * 0.14 - p.jumpTakeoffImpulse * 0.10) * dt * 16, -0.12, 0.12);
          const windBuffet =
            p.alive && speedKmh > 88
              ? Math.min(1, (speedKmh - 88) / 95) * (p.nitroTimer > 0 ? 1.55 : 1.0)
              : 0;
          const breathWave = Math.sin(timeSec * (p.isGrounded ? 4.2 : 2.8)) * 0.008;
          const buffetHandL = Math.sin(timeSec * 29.0) * 0.011 * windBuffet;
          const buffetHandR = Math.cos(timeSec * 31.5) * 0.011 * windBuffet;

          const armRig = this.playerArms;
          armRig.leftShoulder.rotation.x += (targetLShoulderX - armRig.leftShoulder.rotation.x) * armBlend;
          armRig.rightShoulder.rotation.x += (targetRShoulderX - armRig.rightShoulder.rotation.x) * armBlend;
          armRig.leftShoulder.rotation.z += (targetLShoulderZ - armRig.leftShoulder.rotation.z) * armBlend;
          armRig.rightShoulder.rotation.z += (targetRShoulderZ - armRig.rightShoulder.rotation.z) * armBlend;
          armRig.leftForearm.rotation.x += (targetLForearmX - armRig.leftForearm.rotation.x) * armBlend;
          armRig.rightForearm.rotation.x += (targetRForearmX - armRig.rightForearm.rotation.x) * armBlend;
          if (armRig.leftHand) {
            armRig.leftHand.rotation.x += (targetLHandX + this.armWristImpulseX + buffetHandL - armRig.leftHand.rotation.x) * armBlend;
            armRig.leftHand.rotation.y += (targetLHandY - armRig.leftHand.rotation.y) * armBlend;
            armRig.leftHand.rotation.z += (targetLHandZ + this.armWristImpulseZ - armRig.leftHand.rotation.z) * armBlend;
          }
          if (armRig.rightHand) {
            armRig.rightHand.rotation.x += (targetRHandX + this.armWristImpulseX + buffetHandR - armRig.rightHand.rotation.x) * armBlend;
            armRig.rightHand.rotation.y += (targetRHandY - armRig.rightHand.rotation.y) * armBlend;
            armRig.rightHand.rotation.z += (targetRHandZ + this.armWristImpulseZ - armRig.rightHand.rotation.z) * armBlend;
          }
          const swayBlend = 1 - Math.exp(-10.5 * dt);
          const strideCounterX =
            p.isGrounded && !p.isSliding && !isVaulting && p.hoverboardTimer <= 0
              ? Math.sin(p.bobPhase * 0.5) * 0.013
              : 0;
          const targetArmPosX = -laneCutVec * 0.088 + strideCounterX + ptrParallax.handShiftX;
          const targetArmPosY = camMotion.offsetY * 0.44 + targetArmGroupY + ptrParallax.handShiftY + breathWave;
          const targetArmRoll = p.cameraRoll * 0.58 + camMotion.rollOffset * 0.78 + this.armWristImpulseZ * 0.45;
          this.armSmoothPosX += (targetArmPosX - this.armSmoothPosX) * swayBlend;
          this.armSmoothPosY += (targetArmPosY - this.armSmoothPosY) * swayBlend;
          this.armSmoothPitchX += (targetArmGroupPitchX - this.armSmoothPitchX) * swayBlend;
          this.armSmoothRollZ += (targetArmRoll - this.armSmoothRollZ) * swayBlend;

          armRig.group.position.x = this.armSmoothPosX;
          armRig.group.position.y = this.armSmoothPosY;
          armRig.group.position.z += (targetArmGroupZ - armRig.group.position.z) * armBlend;
          armRig.group.rotation.x = this.armSmoothPitchX + camMotion.pitchOffset * 0.30 + this.armWristImpulseX * 0.35;
          armRig.group.rotation.z = this.armSmoothRollZ;
          const isSprintArmCycle = p.isGrounded && !p.isSliding && !isVaulting && p.hoverboardTimer <= 0;
          const targetTorsoTwistY = isSprintArmCycle
            ? Math.sin(p.bobPhase * 0.5) * 0.042 + laneCutVec * 0.068
            : laneCutVec * 0.075;
          armRig.group.rotation.y += (targetTorsoTwistY - armRig.group.rotation.y) * armBlend;

          // Dynamic Glowing LED Status Strips on First-Person Cybernetic Arm (blazing nitro orange -> Zone Event -> overdrive -> cyan)
          if (armRig.ledStatusMat) {
            const activeEvCfg = getZoneEventConfig(p.activeZoneEvent);
            const ledHex =
              p.nitroTimer > 0
                ? 0xff6b1a
                : activeEvCfg
                  ? activeEvCfg.accentHex
                  : p.hoverboardTimer > 0 || speedKmh >= 148
                    ? 0xf43f5e
                    : speedKmh >= 112
                      ? 0xfacc15
                      : 0x22d3ee;
            armRig.ledStatusMat.color.lerp(_targetColor.setHex(ledHex), Math.min(1, dt * 8));
            armRig.ledStatusMat.emissive.lerp(_todColor.setHex(ledHex), Math.min(1, dt * 8));
            const pulse = 0.22 * Math.sin(timeSec * (p.nitroTimer > 0 ? 18 : speedKmh >= 140 || activeEvCfg ? 12 : 5));
            armRig.ledStatusMat.emissiveIntensity =
              (p.nitroTimer > 0 ? 2.4 : activeEvCfg || p.hoverboardTimer > 0 || speedKmh >= 140 ? 1.95 : speedKmh >= 112 ? 1.45 : 1.05) + pulse;
          }
        }

        // First-Person Articulated Athletic Hip-Slide Legs & Boots (multi-phase entry tuck -> glide -> athletic push-off stand)
        this.playerLegs = this.robotLegs;
        const recoveryAmt = p.slideRecoveryTimer > 0 ? Math.min(1, p.slideRecoveryTimer / 0.28) : 0;
        const showSlidingLegs = p.alive && (p.slideBlend > 0.04 || recoveryAmt > 0.02) && p.hoverboardTimer <= 0;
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

        // Realistic Head-Stabilized Running Sightline with dynamic highway curve apex look-ahead & centrifugal banking roll
        const lookAlphaX = 1 - Math.exp(-15.5 * dt);
        const lookAlphaY = 1 - Math.exp(-13.0 * dt);
        const rollAlpha = 1 - Math.exp(-13.5 * dt);
        const isSprintingGround = p.alive && p.isGrounded && !p.isSliding && p.hoverboardTimer <= 0;
        const isDesktopWide = !this.isMobileDevice && this.camera.aspect >= 1.25;
        const distTraveled = Math.max(0, -p.z);
        const curveCam = computeCurveCameraResponse({
          curvature: sampleRoadCurvatureAtDistance(distTraveled),
          verticalCurvature: sampleRoadVerticalCurvature(distTraveled),
          speedRatio,
          hoverboardBlend: this.hoverboardCamPullback,
          playerX: p.x,
          isDesktopWide,
          dt,
          prevSmoothCurve: this.curveSmooth,
          prevSmoothVertCurve: this.curveVertSmooth,
        });
        this.curveSmooth = curveCam.smoothCurve;
        this.curveVertSmooth = curveCam.smoothVertCurve;
        this.curveHorizonShiftX = curveCam.horizonShiftX;

        if (this.playerArms?.group) {
          this.playerArms.group.rotation.z = this.armSmoothRollZ + curveCam.armRoll;
          this.playerArms.group.rotation.y += curveCam.armYaw * 0.42;
        }

        const strideYawLook = isSprintingGround
          ? Math.cos(p.bobPhase * 0.5) *
            ((isDesktopWide ? 0.095 : 0.14) + Math.min(1, speedRatio) * (isDesktopWide ? 0.07 : 0.11))
          : 0;
        const camPtrParallax = computePointerParallax(
          this.pointerSmoothX,
          this.pointerSmoothY,
          isDesktopWide,
        );
        const targetLookX =
          p.x * 0.94 +
          camMotion.offsetX * (isDesktopWide ? 0.22 : 0.28) +
          strideYawLook +
          camPtrParallax.lookX +
          curveCam.lookAheadX +
          (laneToX(p.targetLane) - p.x) * 0.18;
        const speedHorizonDip = speedRatio * 0.078;
        const targetLookY =
          eyeY * 0.985 -
          0.008 -
          speedHorizonDip +
          camPtrParallax.lookY +
          curveCam.lookAheadY +
          camMotion.pitchOffset * (isDesktopWide ? 5.6 : 6.4);
        const targetRoll = p.cameraRoll + camMotion.rollOffset + camMotion.shakeRoll + curveCam.bankRoll;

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

        // Forward athletic chest-lean pushes camera slightly downrange at high speed for visceral forward rush
        const forwardLeanZ =
          (isSprintingGround ? -0.20 * Math.min(1.25, speedRatio) : 0) -
          (p.nitroSpeedBlend || 0) * 0.18 +
          boardCamBackZ;
        const lookAheadDist = THREE.MathUtils.lerp(
          27.5 + speedRatio * 10.5,
          23.5 + speedRatio * 7.0,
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
            camMotion.shakeY * 0.42 +
            impactY * 0.34 +
            buffetY * 0.30,
          p.z + forwardLeanZ - lookAheadDist,
        );
        this.camera.rotation.z += this.camSmoothRoll + impactRoll + buffetRoll;

        // Cinema 35mm Optical Field of View: visceral running cadence rush + crisp widescreen framing + curve/jump/slide breath
        const isPortraitView = this.camera.aspect < 1;
        const baseFov = computeDesktopBaseFov(this.camera.aspect);
        const fovHighSpeedRatio = THREE.MathUtils.clamp((speedKmh - 62) / 118, 0, 1);
        const sprintCadenceFov = isSprintingGround
          ? Math.sin(p.bobPhase - 0.35) * (0.42 + speedRatio * 0.38)
          : 0;
        const zoneEventFovKick = (activeEventCfg?.fovBoostDeg ?? 0) * p.zoneSpeedBlend * 0.72;
        const nitroFovKick = (p.nitroSpeedBlend || 0) * (isPortraitView ? 11.5 : 13.4);
        const slideFovPulse = this.hoverboardCamPullback < 0.1 ? p.slideBlend * 6.4 : 0;
        const airHeightRatio = !p.isGrounded ? THREE.MathUtils.clamp(p.y / 2.5, 0, 1) : 0;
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
          curveCam.fovBoostDeg +
          zoneEventFovKick +
          nitroFovKick;
        const nextFov = this.camera.fov + (targetFov - this.camera.fov) * (1 - Math.exp(-9.5 * dt));
        if (Math.abs(nextFov - this.camera.fov) > 0.04) {
          this.camera.fov = nextFov;
          this.camera.updateProjectionMatrix();
        }

        // Dynamic Speed Wind + Futuristic City Hum & Hoverboard Magnetic Hum
        soundEngine.updateSpeedAmbience(
          speedKmh,
          p.alive,
          p.nitroTimer > 0 || Boolean(activeEventCfg && activeEventCfg.speedMultiplier > 1),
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
        this.updateDistrictAndWeather(dt, speedKmh, p.z, timeSec);
        this.syncWorldMeshes(timeSec, dt);

        this.hudSyncTimer += dt;
        const hudSyncInterval = this.isMobileDevice ? 0.18 : 0.13;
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
          this.gameState === 'playing' && this.world.player.speed * 3.6 > 118;
        // Half-rate (or 1/3 at extreme speed) shadow map update cuts GPU shadow-pass draw calls; pause if governor degrades
        if (
          !govSnap.degraded &&
          shouldUpdateShadowMapThisFrame(
            this.shadowFrameCounter++,
            this.renderer.shadowMap.enabled,
            false,
            highSpeedShadowStep,
          )
        ) {
          this.renderer.shadowMap.needsUpdate = true;
        }

        // Sticky lag latch: if GPU frame time ever drops while bloom composer is active, disable bloom for the
        // rest of the session so gameplay stays locked at silky 60 FPS with zero ON/OFF lag or brightness oscillation.
        if (govSnap.degraded && this.composer && !this.bloomDisabledForSession) {
          this.bloomDisabledForSession = true;
        }

        // Quarter-resolution HDR-only UnrealBloomPass (strictly Desktop High & non-lagging GPUs; Mobile/APK/Low/Medium
        // render directly to native hardware backbuffer for zero lag and zero camera-glare).
        const allowBloomComposer = shouldRunBloomComposer({
          hasComposer: true,
          isSoftwareGl: this.isSoftwareGl,
          isMobileOrCapacitor: this.isMobileDevice,
          quality: this.graphicsQuality,
          degraded: govSnap.degraded,
          bloomDisabledForSession: this.bloomDisabledForSession,
          deathChromaticActive: this.deathChromaticTimer > 0.005,
        });
        const postComposer = allowBloomComposer ? this.ensurePostProcessingComposer() : null;
        if (postComposer) {
          if (this.bloomPass) {
            const pNow = this.world.player;
            const bloomParams = computeCyberBloomParams(
              this.currentSkyThemeId,
              this.currentActiveTimeOfDay,
              this.gameState === 'playing' && (pNow.hoverboardTimer > 0 || pNow.nitroTimer > 0),
              this.graphicsQuality,
            );
            const nitroOrEventBoost =
              this.gameState === 'playing' && (pNow.nitroTimer > 0 || pNow.activeZoneEvent !== null)
                ? 0.03
                : 0;
            this.bloomPass.strength = bloomParams.strength + nitroOrEventBoost;
            this.bloomPass.radius = bloomParams.radius;
            this.bloomPass.threshold = Math.max(1.12, bloomParams.threshold);
          }
          if (this.motionBlurPass) {
            const pNow = this.world.player;
            // Keep HD Contrast-Adaptive Sharpening active across every gameplay speed so visuals never pop at 86 km/h
            this.motionBlurPass.enabled =
              this.deathChromaticTimer > 0.005 || (this.gameState === 'playing' && pNow.alive);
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
    const dpr = resolveOptimalDpr(
      this.graphicsQuality,
      window.devicePixelRatio || 1,
      this.isSoftwareGl,
      this.isMobileDevice,
    );
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.updateArmsFraming();
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(dpr);
    if (this.composer) {
      // Preserve crisp HiDPI resolution up to 2.0x when entering PC fullscreen or resizing viewport
      this.composerDpr = Math.min(dpr, 2.0);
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
      const isEveSun = preset.eveningWeight > 0.4;
      const sunScale = isEveSun ? 1.24 : 1.0;
      this.celestialRig.sunGroup.scale.lerp(_sunScaleVec.setScalar(sunScale), alpha);
      this.celestialRig.sunMat.color.lerp(_targetColor.setHex(isEveSun ? 0xffe4b0 : 0xfffef4), alpha);
      this.celestialRig.sunInnerGlowMat.color.lerp(_todColor.setHex(isEveSun ? 0xff9b42 : 0xfff3cc), alpha);
      this.celestialRig.sunInnerGlowMat.opacity +=
        ((isEveSun ? targetSunOpacity * 0.92 : targetSunOpacity * 0.72) - this.celestialRig.sunInnerGlowMat.opacity) * alpha;
      this.celestialRig.sunHaloMat.color.lerp(_neonColorA.setHex(isEveSun ? 0xff5a2c : 0xffd27a), alpha);
      this.celestialRig.sunHaloMat.opacity +=
        ((isEveSun ? targetSunOpacity * 0.90 : targetSunOpacity * 0.76) - this.celestialRig.sunHaloMat.opacity) * alpha;
      this.celestialRig.moonGroup.visible = targetMoonOpacity > 0.02;
      this.celestialRig.moonHaloMat.opacity +=
        (targetMoonOpacity * 0.48 - this.celestialRig.moonHaloMat.opacity) * alpha;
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

    // 4. PBR Studio Environment Intensity (crisp metallic contrast without milky washout)
    const currentEnvInt =
      typeof this.scene.environmentIntensity === 'number' ? this.scene.environmentIntensity : 0.9;
    const baseEnvInt = skyTheme ? skyTheme.environmentIntensity : preset.environmentIntensity;
    const targetEnvInt = Math.min(this.isMobileDevice ? 1.18 : 1.36, baseEnvInt);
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
      rl.intensity += (targetRoadInt * 0.78 - rl.intensity) * alpha;
    }

    // 6. Photorealistic Time-of-Day Architectural Window Lighting & Signage
    // Keep daylight towers reflective & natural (minimal self-emission) and warmly illuminate city skylines at dusk/night!
    const targetNeonScale = skyTheme ? skyTheme.neonEmissiveScale : preset.neonEmissiveScale;
    const isDayPeriod = timeOfDay === 'day';
    const isEveningPeriod = timeOfDay === 'evening';
    const targetGlassEmissive = isDayPeriod
      ? 0.07
      : isEveningPeriod
        ? 0.38 * targetNeonScale
        : 0.78 * targetNeonScale;
    const targetMasonryEmissive = isDayPeriod
      ? 0.02
      : isEveningPeriod
        ? 0.18 * targetNeonScale
        : 0.36 * targetNeonScale;
    const targetSignEmissive = isDayPeriod
      ? 0.24
      : isEveningPeriod
        ? 0.68 * targetNeonScale
        : 0.96 * targetNeonScale;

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

  public setTimeOfDayMode(mode: TimeOfDayMode, instant = false): void {
    this.timeOfDayMode = mode;
    this.world.timeOfDay = mode;
    this.hudSyncTimer = 99;
    if (instant) {
      this.snapAtmosphere = true;
      if (!this.disposed && this.skyDome && this.scene) {
        const refZ = this.world.player.z;
        const speedKmh = this.world.player.speed * 3.6;
        this.updateDistrictAndWeather(0.016, speedKmh, refZ, this.elapsedSec);
        if (this.gameState === 'playing' || this.gameState === 'paused') {
          this.hudSyncTimer = 0;
          this.callbacks.onHUDUpdate(this.buildCurrentHUDState());
        }
        if (!this.webglContextLost && this.renderer && this.camera) {
          this.renderer.render(this.scene, this.camera);
        }
      }
    }
  }

  public getTimeOfDayMode(): TimeOfDayMode {
    return this.timeOfDayMode;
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
    this.cityGlbTiles.clear();
    this.cityGlbTilePool = [];
    this.cityLaneTrafficRig?.dispose();
    this.cityLaneTrafficRig = null;
    this.cityGlbGroup.clear();
    this.cityGlbRig?.dispose();
    this.cityGlbRig = null;
    this.cityGlbActive = false;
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
