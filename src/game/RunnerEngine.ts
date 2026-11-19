import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { soundEngine, triggerHaptic } from './audio';
import { getTrailConfig } from './economy';
import {
  buildCelestialRig,
  buildCloudCluster,
  buildCoinGroup,
  buildCyberBikeGroup,
  buildFlyingCarGroup,
  buildHighBarrierGroup,
  buildHumanLegsGroup,
  buildLowBarrierGroup,
  buildMetroTrainGroup,
  buildModernCarGroup,
  buildPlayerArmsGroup,
  buildPlayerHoverboardGroup,
  buildPowerUpGroup,
  buildRealisticSkyDome,
  buildRobotArmsGroup,
  buildRobotLegsGroup,
  buildTrackSegmentGroup,
  createSharedAssets,
  type CelestialRig,
  type FurnitureLightAnchor,
  type PlayerArmsRig,
  type PlayerLegsRig,
  type RealisticSkyDome,
  type SharedAssets,
} from './models';
import {
  computeMotionBlurStrength,
  computeScreenShakeIntensity,
  createRunnerWorld,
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
  type RunnerWorld,
} from './simulation';
import {
  createProceduralTextures,
  updateArenaBillboardTexture,
  type ProceduralTextures,
} from './textures';
import type {
  ActiveTimeOfDay,
  ActiveWeather,
  GameState,
  HUDState,
  ObstacleType,
  PersistentSaveData,
  PowerUpType,
  RunStats,
} from './types';
import {
  computeSkyboxVisualPreset,
  computeTimeOfDayState,
  DISTRICT_ZONES,
  getZoneForDistance,
  getZoneIndexForDistance,
  resolveActiveWeather,
  type SkyboxVisualPreset,
} from './zones';

export interface EngineCallbacks {
  onHUDUpdate: (hud: HUDState) => void;
  onGameOver: (stats: RunStats) => void;
  onPauseRequest: () => void;
  onHitFlash: (color: 'red' | 'cyan') => void;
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

interface SkyCarAgent {
  mesh: THREE.Group;
  x: number;
  y: number;
  zOffset: number;
  speedRel: number;
  bobPhase: number;
  direction: 1 | -1;
}

const SEGMENT_LENGTH = 32;
const SEGMENT_COUNT = 8;
const PARTICLE_POOL_SIZE = 180;
const WEATHER_POOL_SIZE = 520;
const SPEED_STREAK_COUNT = 44;
const SKY_CAR_COUNT = 12;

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

const RadialMotionBlurShader = {
  uniforms: {
    tDiffuse: { value: null },
    uStrength: { value: 0.0 },
    uSpeedRatio: { value: 0.0 },
    uCenter: { value: new THREE.Vector2(0.5, 0.52) },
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
    uniform float uSpeedRatio;
    uniform vec2 uCenter;
    varying vec2 vUv;

    void main() {
      // Keep the entire forward eye camera corridor crystal clear; apply only light motion blur at far outer left/right sides
      float sideDist = abs(vUv.x - 0.5) * 2.0;
      float radialDist = length(vUv - uCenter) * 2.0;
      float periphery = max(sideDist * 1.06, radialDist * 0.78);
      float mask = smoothstep(0.68, 1.08, periphery);

      if (uStrength <= 0.0004 || mask <= 0.001) {
        gl_FragColor = texture2D(tDiffuse, vUv);
        return;
      }

      vec2 dir = vec2(vUv.x - uCenter.x, (vUv.y - uCenter.y) * 0.45);
      vec2 stepUv = dir * (uStrength * mask);

      vec4 accum = vec4(0.0);
      float totalW = 0.0;
      for (int i = 0; i < 5; i++) {
        float t = float(i) / 4.0;
        float w = 1.0 - t * 0.55;
        vec2 sampleUv = clamp(vUv - stepUv * t, vec2(0.001), vec2(0.999));
        accum += texture2D(tDiffuse, sampleUv) * w;
        totalW += w;
      }
      gl_FragColor = accum / totalW;
    }
  `,
};

export class RunnerEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private saveData: PersistentSaveData;

  private renderer!: THREE.WebGLRenderer;
  private composer!: EffectComposer;
  private motionBlurPass!: ShaderPass;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private skyDome!: RealisticSkyDome;
  private hemiLight!: THREE.HemisphereLight;
  private dirLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;
  private roadLights: THREE.PointLight[] = [];
  private furnitureLights: THREE.PointLight[] = [];
  private groundMat!: THREE.MeshStandardMaterial;
  private textures!: ProceduralTextures;
  private assets!: SharedAssets;
  private isSoftwareGl = false;

  private trackSegments: THREE.Group[] = [];
  private clouds: THREE.Group[] = [];
  private skyCars: SkyCarAgent[] = [];
  private groundPlane!: THREE.Mesh;

  private obstacleMeshes = new Map<number, THREE.Group>();
  private obstacleMeshTypes = new Map<number, ObstacleType>();
  private coinMeshes = new Map<number, THREE.Group>();
  private powerUpMeshes = new Map<number, THREE.Group>();
  private powerUpMeshTypes = new Map<number, PowerUpType>();

  // Pre-warmed entity mesh pools for zero mid-run GC / geometry buffer spikes
  private freeObstaclePool: Record<ObstacleType, THREE.Group[]> = {
    car: [],
    hover_car: [],
    cyber_bike: [],
    train: [],
    low_barrier: [],
    high_barrier: [],
  };
  private freeCoinPool: THREE.Group[] = [];
  private freePowerUpPool: Record<PowerUpType, THREE.Group[]> = {
    magnet: [],
    multiplier: [],
    hoverboard: [],
  };
  private nextPoolVariant = 0;
  private activeObstacleIds = new Set<number>();
  private activeCoinIds = new Set<number>();
  private activePowerUpIds = new Set<number>();

  private playerArms!: PlayerArmsRig;
  private robotArms!: PlayerArmsRig;
  private humanArms!: PlayerArmsRig;
  private playerLegs!: PlayerLegsRig;
  private robotLegs!: PlayerLegsRig;
  private humanLegs!: PlayerLegsRig;
  private celestialRig!: CelestialRig;
  private hoverboardMesh!: THREE.Group;
  private hoverboardGlowMat!: THREE.MeshStandardMaterial;

  // Pooled InstancedMesh burst particles
  private particleInstanced!: THREE.InstancedMesh;
  private particles: ParticleSlot[] = [];
  private particleCursor = 0;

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

  private frameId = 0;
  private lastTime = 0;
  private elapsedSec = 0;
  private hudSyncTimer = 0;
  private trailEmitTimer = 0;
  private slideSparkTimer = 0;
  private snapAtmosphere = true;
  private disposed = false;

  // Input state
  private keysDown = new Set<string>();
  private touchStartX = 0;
  private touchStartY = 0;
  private touchSwiped = false;
  private lastTapTime = 0;

  constructor(
    container: HTMLElement,
    initialSave: PersistentSaveData,
    callbacks: EngineCallbacks,
  ) {
    this.container = container;
    this.saveData = initialSave;
    this.callbacks = callbacks;
    this.world = createRunnerWorld(initialSave);

    this.initThree();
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

  private initThree(): void {
    this.isSoftwareGl = this.detectSoftwareWebGL();

    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.92;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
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

    this.camera = new THREE.PerspectiveCamera(72, width / height, 0.1, 320);
    this.camera.position.set(0, 2.2, 0);
    this.scene.add(this.camera);

    // Mandatory studio PBR environment map
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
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
    this.dirLight.castShadow = !this.isSoftwareGl;
    this.dirLight.shadow.mapSize.set(1024, 1024);
    this.dirLight.shadow.camera.near = 2;
    this.dirLight.shadow.camera.far = 110;
    const d = 28;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.bias = -0.0005;
    this.dirLight.shadow.normalBias = 0.02;
    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);

    // Cool sky bounce rim light
    this.rimLight = new THREE.DirectionalLight(startZone.rimColorHex, startZone.rimIntensity);
    this.rimLight.position.set(-18, 16, -24);
    this.scene.add(this.rimLight);

    // 4 reusable unshadowed roadside PointLights that activate warmly at Evening & Night
    for (let i = 0; i < 4; i++) {
      const roadLight = new THREE.PointLight(0xffcf82, 0, 24, 1.5);
      roadLight.castShadow = false;
      this.scene.add(roadLight);
      this.roadLights.push(roadLight);
    }

    // 4 reusable unshadowed color-matched ambient PointLights tracking nearest street furniture (kiosks, benches, bins)
    for (let i = 0; i < 4; i++) {
      const furnLight = new THREE.PointLight(0x00e5ff, 0, 14, 1.6);
      furnLight.castShadow = false;
      this.scene.add(furnLight);
      this.furnitureLights.push(furnLight);
    }

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
    this.assets = createSharedAssets(this.textures);

    // Urban ground base extending to horizon fog
    this.groundMat = new THREE.MeshStandardMaterial({
      color: startZone.groundHex,
      roughness: 0.88,
      metalness: 0.1,
    });
    this.groundPlane = new THREE.Mesh(new THREE.PlaneGeometry(560, 560), this.groundMat);
    this.groundPlane.rotation.x = -Math.PI / 2;
    this.groundPlane.position.y = -0.26;
    this.scene.add(this.groundPlane);

    // Recycled track & multi-layered 3D city segments with district accents
    for (let i = 0; i < SEGMENT_COUNT; i++) {
      const seg = buildTrackSegmentGroup(SEGMENT_LENGTH, this.textures, this.assets, i);
      const segZ = -i * SEGMENT_LENGTH;
      seg.position.set(0, 0, segZ);
      this.applyDistrictToSegment(seg, Math.max(0, -segZ));
      this.scene.add(seg);
      this.trackSegments.push(seg);
    }

    // Procedural 3D Sky Clouds drifting across upper city sky
    for (let i = 0; i < 14; i++) {
      const cloud = buildCloudCluster(this.assets, i);
      const sideX = (i % 2 === 0 ? -1 : 1) * (14 + ((i * 7) % 34));
      cloud.position.set(sideX, 46 + ((i * 5) % 24), -i * 22);
      this.scene.add(cloud);
      this.clouds.push(cloud);
    }

    // Dynamic 3D Celestial Rig (Sun, Cratered Moon & 260-Star Skyfield)
    this.celestialRig = buildCelestialRig(this.assets);
    this.scene.add(this.celestialRig.group);

    // Colorful 3D Modern Flying Sky-Traffic Fleet (Flying Cars & Hover Cyber-Bikes)
    for (let i = 0; i < SKY_CAR_COUNT; i++) {
      const isSkyBike = i % 3 === 1;
      const skyCar = isSkyBike
        ? buildCyberBikeGroup(this.assets, i + 2, true)
        : buildFlyingCarGroup(this.assets, i + 1, false);
      const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
      // Rotate oncoming vs outgoing sky traffic cleanly along travel corridor
      skyCar.rotation.y = dir === 1 ? 0 : Math.PI;
      skyCar.scale.setScalar((isSkyBike ? 1.18 : 0.96) + (i % 3) * 0.14);
      const laneX = (i % 2 === 0 ? -1 : 1) * (5.2 + ((i * 3.7) % 10.5));
      const tierY = 8.4 + ((i * 4.1) % 13.5);
      const zOff = -15 - i * 16;
      skyCar.position.set(laneX, tierY, zOff);
      this.scene.add(skyCar);
      this.skyCars.push({
        mesh: skyCar,
        x: laneX,
        y: tierY,
        zOffset: zOff,
        speedRel: dir === 1 ? 16 + (i % 4) * 4 : -(12 + (i % 3) * 3),
        bobPhase: i * 1.1,
        direction: dir,
      });
    }

    // First-Person Animated Running Arms & Sliding Legs (Mechanical Robot default + Human option)
    this.robotArms = buildRobotArmsGroup(this.assets);
    this.humanArms = buildPlayerArmsGroup(this.assets);
    this.robotArms.group.visible = false;
    this.humanArms.group.visible = false;
    this.robotLegs = buildRobotLegsGroup(this.assets);
    this.humanLegs = buildHumanLegsGroup(this.assets);
    this.robotLegs.group.visible = false;
    this.humanLegs.group.visible = false;
    this.camera.add(
      this.robotArms.group,
      this.humanArms.group,
      this.robotLegs.group,
      this.humanLegs.group,
    );
    this.playerArms = this.saveData.handStyle === 'human' ? this.humanArms : this.robotArms;
    this.playerLegs = this.saveData.handStyle === 'human' ? this.humanLegs : this.robotLegs;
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

    // High-Speed Peripheral Wind Streaks InstancedMesh (scales smoothly with speedKmh)
    const streakGeo = new THREE.BoxGeometry(0.018, 0.018, 1.0);
    this.speedStreakMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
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
      this.speedStreaks.push({
        angle: ((i / SPEED_STREAK_COUNT) * Math.PI * 2) + (i % 3) * 0.14,
        radius: 2.8 + (i % 5) * 0.72,
        zOff: -2 - ((i * 1.9) % 24),
        speedMul: 0.85 + (i % 4) * 0.22,
        len: 1.4 + (i % 4) * 0.65,
      });
    }
    this.scene.add(this.speedStreakInstanced);

    // Pre-warm reusable obstacle, coin & power-up pools before initial render/compile
    this.prewarmEntityPools();

    // Post-processing pipeline with speedKmh-scaled radial motion blur
    this.composer = new EffectComposer(this.renderer);
    this.composer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.composer.setSize(width, height);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.motionBlurPass = new ShaderPass(RadialMotionBlurShader);
    this.composer.addPass(this.motionBlurPass);
    this.composer.addPass(new OutputPass());

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
    this.syncWorldMeshes(0, 0.016);
    this.updateDistrictAndWeather(0.016, 86, 0, 0);
    if (this.isSoftwareGl) {
      this.renderer.render(this.scene, this.camera);
    } else {
      this.composer.render();
    }
  }

  private prewarmEntityPools(): void {
    const obstacleTypes: ObstacleType[] = [
      'car',
      'hover_car',
      'cyber_bike',
      'train',
      'low_barrier',
      'high_barrier',
    ];
    for (const t of obstacleTypes) {
      const count = t === 'train' ? 3 : 5;
      for (let i = 0; i < count; i++) {
        const mesh = this.createObstacleMesh(t, i);
        mesh.visible = false;
        this.scene.add(mesh);
        this.freeObstaclePool[t].push(mesh);
      }
    }
    for (let i = 0; i < 36; i++) {
      const coin = buildCoinGroup(this.assets);
      coin.visible = false;
      this.scene.add(coin);
      this.freeCoinPool.push(coin);
    }
    const powerTypes: PowerUpType[] = ['magnet', 'multiplier', 'hoverboard'];
    for (const pt of powerTypes) {
      for (let i = 0; i < 3; i++) {
        const pu = buildPowerUpGroup(pt, this.assets);
        pu.visible = false;
        this.scene.add(pu);
        this.freePowerUpPool[pt].push(pu);
      }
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
  }

  private updateArmsFraming(): void {
    if (!this.camera) return;
    const isNarrow = this.camera.aspect < 0.85;
    const shoulderX = isNarrow ? 0.22 : 0.3;
    const shoulderY = isNarrow ? -0.34 : -0.32;
    const shoulderZ = isNarrow ? -0.08 : -0.06;
    const inwardYaw = isNarrow ? 0.24 : 0.22;

    for (const rig of [this.robotArms, this.humanArms]) {
      if (!rig) continue;
      rig.leftShoulder.position.set(-shoulderX, shoulderY, shoulderZ);
      rig.rightShoulder.position.set(shoulderX, shoulderY, shoulderZ);
      rig.leftShoulder.rotation.y = -inwardYaw;
      rig.rightShoulder.rotation.y = inwardYaw;
    }

    const hipX = isNarrow ? 0.12 : 0.15;
    const hipY = isNarrow ? -0.49 : -0.46;
    const hipZ = isNarrow ? -0.18 : -0.17;
    for (const legsRig of [this.robotLegs, this.humanLegs]) {
      if (!legsRig) continue;
      legsRig.leftHip.position.set(-hipX, hipY, hipZ);
      legsRig.rightHip.position.set(hipX, hipY, hipZ);
    }
  }

  private syncActiveArmsRig(): void {
    const useHuman = this.saveData.handStyle === 'human';
    const nextRig = useHuman ? this.humanArms : this.robotArms;
    if (this.playerArms !== nextRig) {
      if (this.playerArms) this.playerArms.group.visible = false;
      this.playerArms = nextRig;
    }
    const nextLegsRig = useHuman ? this.humanLegs : this.robotLegs;
    if (this.playerLegs !== nextLegsRig) {
      if (this.playerLegs) this.playerLegs.group.visible = false;
      this.playerLegs = nextLegsRig;
    }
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
    for (let i = 0; i < count; i++) {
      const slot = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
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
    }
  }

  private updateParticles(dt: number): void {
    let anyChanged = false;
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyChanged = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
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
      _color.setRGB(p.r, p.g, p.b);
      this.particleInstanced.setColorAt(i, _color);
    }
    if (anyChanged) {
      this.particleInstanced.instanceMatrix.needsUpdate = true;
      if (this.particleInstanced.instanceColor) {
        this.particleInstanced.instanceColor.needsUpdate = true;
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
    const activeWeather: ActiveWeather = resolveActiveWeather(this.saveData.weatherMode, zoneIndex);
    const tod = computeTimeOfDayState(this.saveData.timeOfDay, progressDist, this.elapsedSec);

    // 1. Lightning storm atmospheric pulse when activeWeather === 'storm'
    if (activeWeather === 'storm') {
      this.lightningCooldown -= dt;
      if (this.lightningCooldown <= 0) {
        this.lightningFlash = 1.0;
        this.lightningCooldown = 2.6 + Math.random() * 3.8;
      }
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 5.2);
    } else {
      this.lightningFlash = 0;
    }

    const blendRate = this.saveData.timeOfDay === 'auto' ? 1.4 : 3.2;
    const blend = this.snapAtmosphere ? 1.0 : 1 - Math.exp(-blendRate * dt);
    this.snapAtmosphere = false;

    // 2. Update Realistic Procedural GLSL Skybox, Sun/Moon/Stars, Clouds, Fog & Exposure from HUD timeOfDay + weather
    this.currentSunElev += (tod.sunElevationDeg - this.currentSunElev) * blend;
    this.currentSunAzimuth += (tod.sunAzimuthDeg - this.currentSunAzimuth) * blend;
    this.currentMoonElev += (tod.moonElevationDeg - this.currentMoonElev) * blend;
    this.currentMoonAzimuth += (tod.moonAzimuthDeg - this.currentMoonAzimuth) * blend;

    const sunPhi = THREE.MathUtils.degToRad(90 - this.currentSunElev);
    const sunTheta = THREE.MathUtils.degToRad(this.currentSunAzimuth);
    _sunVec.setFromSphericalCoords(1, sunPhi, sunTheta);

    const moonPhi = THREE.MathUtils.degToRad(90 - this.currentMoonElev);
    const moonTheta = THREE.MathUtils.degToRad(this.currentMoonAzimuth);
    _moonVec.setFromSphericalCoords(1, moonPhi, moonTheta);

    this.skyDome.uniforms.uSunDir.value.copy(_sunVec);
    this.skyDome.uniforms.uMoonDir.value.copy(_moonVec);

    const skyPreset = this.updateSkyboxForHUD(tod.activeTimeOfDay, activeWeather, blend, refZ, timeSec);

    const fog = this.scene.fog as THREE.FogExp2;
    const baseFogDensity =
      activeWeather === 'fog'
        ? 0.0066
        : activeWeather === 'storm'
          ? Math.max(zone.fogDensity, 0.005)
          : activeWeather === 'rain'
            ? Math.max(zone.fogDensity, 0.0044)
            : activeWeather === 'snow'
              ? Math.max(zone.fogDensity, 0.0044)
              : activeWeather === 'clear'
                ? Math.min(zone.fogDensity, 0.0029)
                : zone.fogDensity;
    const targetFogDensity = Math.min(0.0085, baseFogDensity * skyPreset.fogDensityMultiplier);
    fog.density += (targetFogDensity - fog.density) * blend;

    this.groundMat.color.lerp(_targetColor.setHex(zone.groundHex), blend);
    if (tod.nightWeight > 0.25) {
      this.groundMat.color.lerp(_todColor.setHex(0x0b1020), tod.nightWeight * 0.45);
    }

    _targetColor.setHex(zone.hemiSkyHex).lerp(_todColor.setHex(tod.hemiSkyHex), 0.72);
    if (activeWeather === 'rain' || activeWeather === 'storm') {
      _targetColor.lerp(_color.setHex(0x64748b), 0.35);
    }
    this.hemiLight.color.lerp(_targetColor, blend);
    this.hemiLight.groundColor.lerp(_targetColor.setHex(zone.hemiGroundHex), blend);
    const rainLightAtten = activeWeather === 'rain' || activeWeather === 'storm' ? 0.82 : 1.0;
    this.hemiLight.intensity +=
      (zone.hemiIntensity * tod.hemiIntensityScale * rainLightAtten +
        this.lightningFlash * 1.4 -
        this.hemiLight.intensity) *
      blend;

    _targetColor.setHex(zone.dirColorHex).lerp(_todColor.setHex(tod.dirLightHex), 0.78);
    this.dirLight.color.lerp(_targetColor, blend);
    this.dirLight.intensity +=
      (zone.dirIntensity * tod.dirIntensityScale * rainLightAtten +
        this.lightningFlash * 2.2 -
        this.dirLight.intensity) *
      blend;

    this.rimLight.color.lerp(_targetColor.setHex(zone.rimColorHex), blend);
    this.rimLight.intensity +=
      (zone.rimIntensity * (0.85 + tod.nightWeight * 0.45) + this.lightningFlash * 1.5 - this.rimLight.intensity) *
      blend;

    // Position 3D Sun, Cratered Moon & 260-Star Skyfield centered around runner
    if (this.celestialRig) {
      this.celestialRig.group.position.set(0, 0, refZ);
      this.celestialRig.sunGroup.position.setFromSphericalCoords(185, sunPhi, sunTheta);
      this.celestialRig.sunGroup.lookAt(this.camera.position);
      this.celestialRig.moonGroup.position.setFromSphericalCoords(180, moonPhi, moonTheta);
      this.celestialRig.moonGroup.lookAt(this.camera.position);
      this.celestialRig.starsMesh.rotation.y = timeSec * 0.008;
    }

    // Activate roadside streetlamps smoothly during Evening Dusk & Night
    const roadLightPower = THREE.MathUtils.clamp(
      tod.eveningWeight * 0.72 + tod.nightWeight * 1.25,
      0,
      1,
    );
    const roadBaseZ = Math.floor((refZ + 8) / 16) * 16 - 8;
    for (let i = 0; i < this.roadLights.length; i++) {
      const rl = this.roadLights[i];
      const sideX = i % 2 === 0 ? -4.7 : 4.7;
      const pairIdx = Math.floor(i / 2);
      rl.position.set(sideX, 5.4, roadBaseZ - pairIdx * 16);
      rl.intensity += (roadLightPower * 7.2 - rl.intensity) * blend;
    }

    // Boost city tower windows, neon signs & track accents cleanly during Evening/Night
    this.assets.glassTowerMat.emissiveIntensity = 0.72 * tod.neonBoost;
    for (const signMat of this.assets.neonSignMats) {
      signMat.emissiveIntensity = 0.85 * tod.neonBoost;
    }

    // Subtle ambient glow from street furniture (2 closest Left + 2 closest Right anchors ahead/beside runner)
    let bestL1: FurnitureLightAnchor | null = null;
    let bestL1SegZ = 0;
    let bestL1Dist = Number.POSITIVE_INFINITY;
    let bestL2: FurnitureLightAnchor | null = null;
    let bestL2SegZ = 0;
    let bestL2Dist = Number.POSITIVE_INFINITY;

    let bestR1: FurnitureLightAnchor | null = null;
    let bestR1SegZ = 0;
    let bestR1Dist = Number.POSITIVE_INFINITY;
    let bestR2: FurnitureLightAnchor | null = null;
    let bestR2SegZ = 0;
    let bestR2Dist = Number.POSITIVE_INFINITY;

    const furnitureAmbientBase = 1.6 + tod.eveningWeight * 1.45 + tod.nightWeight * 2.15;
    const targetFurnPoolOpacity = 0.16 + tod.eveningWeight * 0.14 + tod.nightWeight * 0.22;

    // Adjust road wetness sheen, district emissives, roadside streetlamps & street furniture ambient glow pools
    const targetRoadRoughness =
      activeWeather === 'storm'
        ? 0.34
        : activeWeather === 'rain'
          ? 0.44
          : activeWeather === 'clear'
            ? 0.68
            : 0.56;
    for (const seg of this.trackSegments) {
      const roadMat = seg.userData.roadMat as THREE.MeshStandardMaterial | undefined;
      if (roadMat) {
        roadMat.roughness += (targetRoadRoughness - roadMat.roughness) * blend;
      }
      const pMat = seg.userData.districtPrimaryMat as THREE.MeshStandardMaterial | undefined;
      const sMat = seg.userData.districtSecondaryMat as THREE.MeshStandardMaterial | undefined;
      if (pMat) pMat.emissiveIntensity = 1.65 * tod.neonBoost;
      if (sMat) sMat.emissiveIntensity = 1.5 * tod.neonBoost;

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

      const anchors = seg.userData.furnitureLightAnchors as FurnitureLightAnchor[] | undefined;
      if (anchors) {
        const segZ = seg.position.z;
        for (let aIdx = 0; aIdx < anchors.length; aIdx++) {
          const anchor = anchors[aIdx];
          const wz = segZ + anchor.z;
          // Prefer furniture visible ahead of or passing right beside the runner (-38m .. +6m)
          const delta = refZ - wz;
          if (delta < -6 || delta > 38) continue;
          const distMetric = Math.abs(delta - 9);
          if (anchor.x < 0) {
            if (distMetric < bestL1Dist) {
              bestL2 = bestL1;
              bestL2SegZ = bestL1SegZ;
              bestL2Dist = bestL1Dist;
              bestL1 = anchor;
              bestL1SegZ = segZ;
              bestL1Dist = distMetric;
            } else if (distMetric < bestL2Dist) {
              bestL2 = anchor;
              bestL2SegZ = segZ;
              bestL2Dist = distMetric;
            }
          } else {
            if (distMetric < bestR1Dist) {
              bestR2 = bestR1;
              bestR2SegZ = bestR1SegZ;
              bestR2Dist = bestR1Dist;
              bestR1 = anchor;
              bestR1SegZ = segZ;
              bestR1Dist = distMetric;
            } else if (distMetric < bestR2Dist) {
              bestR2 = anchor;
              bestR2SegZ = segZ;
              bestR2Dist = distMetric;
            }
          }
        }
      }
    }

    const updateFurnLightSlot = (
      light: THREE.PointLight | undefined,
      anchor: FurnitureLightAnchor | null,
      segZ: number,
    ) => {
      if (!light) return;
      if (!anchor) {
        light.intensity += (0 - light.intensity) * blend;
        return;
      }
      const wz = segZ + anchor.z;
      light.position.set(anchor.x * 0.78, anchor.y + 1.35, wz);
      const targetHex =
        anchor.kind === 'bin'
          ? 0x10b981
          : anchor.useSecondary
            ? zone.secondaryAccentHex
            : zone.accentHex;
      light.color.lerp(_targetColor.setHex(targetHex), blend);
      const kindScale = anchor.kind === 'kiosk' ? 1.15 : anchor.kind === 'bench' ? 0.95 : 0.85;
      const distFade = THREE.MathUtils.clamp(1 - Math.abs(refZ - 9 - wz) / 30, 0.35, 1.0);
      const targetInt = furnitureAmbientBase * kindScale * distFade;
      light.intensity += (targetInt - light.intensity) * blend;
    };

    updateFurnLightSlot(this.furnitureLights[0], bestL1, bestL1SegZ);
    updateFurnLightSlot(this.furnitureLights[1], bestL2, bestL2SegZ);
    updateFurnLightSlot(this.furnitureLights[2], bestR1, bestR1SegZ);
    updateFurnLightSlot(this.furnitureLights[3], bestR2, bestR2SegZ);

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
      this.weatherMat.opacity = 0.38;
      activeCount = 120;
      slantX = 0.08;
      scaleX = 2.4;
      scaleY = 0.07;
      fallMult = 0.06;
      zDrift = 1.2;
      swayAmp = 1.4;
    } else if (activeWeather === 'rain') {
      this.weatherMat.color.setHex(0xdbeafe);
      this.weatherMat.opacity = 0.38 + intensity * 0.36;
      activeCount = Math.round(180 + intensity * (WEATHER_POOL_SIZE - 220));
      slantX = 0.22 + intensity * 0.48;
      scaleX = 1.0;
      scaleY = 0.7 + intensity * 1.25;
      fallMult = 1.05 + intensity * 1.65;
      zDrift = 4.0 + intensity * 9.0;
    } else if (activeWeather === 'storm') {
      // Heavy gale-force storm rain + wind slant
      this.weatherMat.color.setHex(0xc7d2fe);
      this.weatherMat.opacity = 0.56 + intensity * 0.32;
      activeCount = WEATHER_POOL_SIZE;
      slantX = 0.38 + intensity * 0.52;
      slantZ = -0.18;
      scaleX = 1.15;
      scaleY = 1.05 + intensity * 1.45;
      fallMult = 1.45 + intensity * 1.9;
      zDrift = 7.5 + intensity * 12.0;
    } else if (activeWeather === 'snow') {
      // Swirling snow / blossom flurries
      this.weatherMat.color.setHex(zoneIndex === 1 ? 0xfbcfe8 : 0xf8fafc);
      this.weatherMat.opacity = 0.78;
      activeCount = 340;
      slantX = 0.12;
      scaleX = 3.4;
      scaleY = 0.095;
      fallMult = 0.18;
      zDrift = 2.2 + intensity * 3.0;
      swayAmp = 2.6;
    } else {
      // 'fog': soft drifting mist motes near street level
      this.weatherMat.color.setHex(0x99f6e4);
      this.weatherMat.opacity = 0.24;
      activeCount = 220;
      slantX = 0.05;
      scaleX = 7.5;
      scaleY = 0.22;
      fallMult = 0.04;
      zDrift = 2.0 + intensity * 3.5;
      swayAmp = 1.8;
    }

    for (let i = 0; i < WEATHER_POOL_SIZE; i++) {
      const drop = this.weatherDrops[i];
      if (i >= activeCount) {
        _dummy.position.set(0, -100, refZ);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        this.weatherInstanced.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      drop.y -= drop.fallSpeed * fallMult * dt;
      drop.z += zDrift * dt;
      if (swayAmp > 0) {
        drop.x += Math.sin(timeSec * 1.6 + drop.phase) * swayAmp * dt;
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

    // 4. Rain Road-Splash Droplet Bursts on wet asphalt during rain/storm
    if (
      this.gameState === 'playing' &&
      (activeWeather === 'rain' || activeWeather === 'storm')
    ) {
      this.rainSplashTimer += dt;
      const splashPeriod = activeWeather === 'storm' ? 0.045 : 0.085;
      if (this.rainSplashTimer >= splashPeriod) {
        this.rainSplashTimer = 0;
        const sx = (Math.random() - 0.5) * 9.5;
        const sz = refZ - 4 - Math.random() * 14;
        this.spawnParticleBurst(sx, 0.06, sz, 2, 0xbfe6ff, 2.2);
      }
    }

    // 5. High-Speed Peripheral Wind Streaks (emerge cleanly at high km/h & hoverboard boost)
    if (this.speedStreakInstanced) {
      const p = this.world.player;
      const isBoost = this.gameState === 'playing' && p.alive && (speedKmh > 92 || p.hoverboardTimer > 0);
      const streakRatio = isBoost
        ? THREE.MathUtils.clamp((speedKmh - 88) / 95 + (p.hoverboardTimer > 0 ? 0.45 : 0), 0, 1)
        : 0;
      this.speedStreakInstanced.visible = streakRatio > 0.02;
      if (this.speedStreakInstanced.visible) {
        this.speedStreakMat.opacity = streakRatio * 0.42;
        this.speedStreakMat.color.setHex(p.hoverboardTimer > 0 ? 0x38bdf8 : 0xe0f2fe);
        const camY = this.camera.position.y;
        const camX = this.camera.position.x;
        const streakVel = (26 + streakRatio * 42);
        for (let i = 0; i < SPEED_STREAK_COUNT; i++) {
          const st = this.speedStreaks[i];
          st.zOff += streakVel * st.speedMul * dt;
          if (st.zOff > 0.8) {
            st.zOff -= 24;
          }
          _dummy.position.set(
            camX + Math.cos(st.angle) * st.radius,
            Math.max(0.25, camY + Math.sin(st.angle) * (st.radius * 0.62)),
            refZ + st.zOff,
          );
          _dummy.rotation.set(0, 0, st.angle);
          _dummy.scale.set(1, 1, st.len * (0.7 + streakRatio * 1.1));
          _dummy.updateMatrix();
          this.speedStreakInstanced.setMatrixAt(i, _dummy.matrix);
        }
        this.speedStreakInstanced.instanceMatrix.needsUpdate = true;
      }
    }
  }

  private createObstacleMesh(type: ObstacleType, id: number): THREE.Group {
    if (type === 'car') return buildModernCarGroup(this.assets, id);
    if (type === 'hover_car') return buildFlyingCarGroup(this.assets, id, true);
    if (type === 'cyber_bike') return buildCyberBikeGroup(this.assets, id, false);
    if (type === 'train') return buildMetroTrainGroup(this.assets);
    if (type === 'low_barrier') return buildLowBarrierGroup(this.assets);
    return buildHighBarrierGroup(this.assets, id);
  }

  private acquireObstacleMesh(type: ObstacleType, id: number): THREE.Group {
    const pool = this.freeObstaclePool[type];
    const pooled = pool.pop();
    if (pooled) {
      pooled.visible = true;
      pooled.rotation.set(0, 0, 0);
      return pooled;
    }
    const created = this.createObstacleMesh(type, id + this.nextPoolVariant++);
    this.scene.add(created);
    return created;
  }

  private acquireCoinMesh(): THREE.Group {
    const pooled = this.freeCoinPool.pop();
    if (pooled) {
      pooled.visible = true;
      return pooled;
    }
    const created = buildCoinGroup(this.assets);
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

    // 1. Recycle track segments seamlessly, update district accents & animate glass skyscrapers
    for (const seg of this.trackSegments) {
      if (seg.position.z > refZ + SEGMENT_LENGTH * 1.5) {
        seg.position.z -= SEGMENT_COUNT * SEGMENT_LENGTH;
        this.applyDistrictToSegment(seg, Math.max(0, -seg.position.z));
      }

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
    }
    for (const cloud of this.clouds) {
      if (cloud.position.z > refZ + 30) {
        cloud.position.z -= 14 * 22;
      }
    }
    this.groundPlane.position.z = refZ - 70;

    // Move colorful 3D sky-traffic flying cars & hover-cycles with spinning VTOL rotors and pulsing plasma jets
    for (const sc of this.skyCars) {
      sc.zOffset += sc.speedRel * dt;
      if (sc.zOffset > 12) sc.zOffset -= 190;
      if (sc.zOffset < -180) sc.zOffset += 190;
      const hoverY = sc.y + Math.sin(timeSec * 2.4 + sc.bobPhase) * 0.42;
      sc.mesh.position.set(sc.x, hoverY, refZ + sc.zOffset);
      sc.mesh.rotation.z = Math.sin(timeSec * 1.7 + sc.bobPhase) * 0.08;

      const scRotors = sc.mesh.userData.rotors as THREE.Group[] | undefined;
      if (scRotors) {
        for (let i = 0; i < scRotors.length; i++) {
          scRotors[i].rotation.y += dt * 24;
        }
      }
      const scJets = sc.mesh.userData.jets as THREE.Mesh[] | undefined;
      if (scJets) {
        const pulse = 0.82 + Math.sin(timeSec * 22 + sc.bobPhase) * 0.28;
        for (let i = 0; i < scJets.length; i++) {
          scJets[i].scale.set(1, pulse, 1);
        }
      }
    }

    // Move key sunlight directional light with player so shadows stay crisp
    this.dirLight.position.set(16, 26, refZ + 18);
    this.dirLight.target.position.set(0, 0, refZ - 18);
    this.dirLight.target.updateMatrixWorld();

    // 2. Sync obstacles using pre-warmed mesh pools (spinning BMW/Dzire/R15 wheels, chassis bounce, VTOL rotors)
    const roadSpinRate = (this.gameState === 'playing' ? 18 : 11) * dt;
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
      mesh.position.set(laneToX(obs.lane), 0, obs.z);

      const obsWheels = mesh.userData.wheels as THREE.Group[] | undefined;
      if (obsWheels) {
        for (let i = 0; i < obsWheels.length; i++) {
          obsWheels[i].rotation.x += roadSpinRate;
        }
      }

      if (obs.type === 'car') {
        const chassis = mesh.userData.chassis as THREE.Group | undefined;
        if (chassis) {
          chassis.position.y = Math.sin(timeSec * 15 + obs.id) * 0.016;
          chassis.rotation.z = Math.sin(timeSec * 3.2 + obs.id) * 0.012;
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
    for (const [id, mesh] of this.obstacleMeshes.entries()) {
      if (!this.activeObstacleIds.has(id)) {
        mesh.visible = false;
        const obsType = this.obstacleMeshTypes.get(id);
        if (obsType) this.freeObstaclePool[obsType].push(mesh);
        this.obstacleMeshes.delete(id);
        this.obstacleMeshTypes.delete(id);
      }
    }

    // 3. Sync spinning 3D gold coins via pre-warmed pool
    this.activeCoinIds.clear();
    for (const coin of this.world.coins) {
      if (coin.collected) continue;
      this.activeCoinIds.add(coin.id);
      let mesh = this.coinMeshes.get(coin.id);
      if (!mesh) {
        mesh = this.acquireCoinMesh();
        this.coinMeshes.set(coin.id, mesh);
      }
      mesh.position.set(coin.x, coin.y + Math.sin(timeSec * 4 + coin.id) * 0.08, coin.z);
      mesh.rotation.y = timeSec * 3.4 + coin.id * 0.4;
    }
    for (const [id, mesh] of this.coinMeshes.entries()) {
      if (!this.activeCoinIds.has(id)) {
        mesh.visible = false;
        this.freeCoinPool.push(mesh);
        this.coinMeshes.delete(id);
      }
    }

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
      mesh.position.set(laneToX(pu.lane), pu.y + Math.sin(timeSec * 3.2) * 0.14, pu.z);
      mesh.rotation.y = timeSec * 2.5;
      mesh.rotation.z = Math.sin(timeSec * 2.1 + pu.id) * 0.14;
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
  }

  private clearDynamicMeshes(): void {
    for (const [id, m] of this.obstacleMeshes.entries()) {
      m.visible = false;
      const obsType = this.obstacleMeshTypes.get(id);
      if (obsType) this.freeObstaclePool[obsType].push(m);
    }
    this.obstacleMeshes.clear();
    this.obstacleMeshTypes.clear();

    for (const m of this.coinMeshes.values()) {
      m.visible = false;
      this.freeCoinPool.push(m);
    }
    this.coinMeshes.clear();

    for (const [id, m] of this.powerUpMeshes.entries()) {
      m.visible = false;
      const pType = this.powerUpMeshTypes.get(id);
      if (pType) this.freePowerUpPool[pType].push(m);
    }
    this.powerUpMeshes.clear();
    this.powerUpMeshTypes.clear();
  }

  public updateSaveData(save: PersistentSaveData): void {
    const atmosphereChanged =
      this.saveData.timeOfDay !== save.timeOfDay || this.saveData.weatherMode !== save.weatherMode;
    this.saveData = save;
    this.world.weatherMode = save.weatherMode;
    this.world.timeOfDay = save.timeOfDay;
    if (atmosphereChanged) {
      this.snapAtmosphere = true;
    }
    this.syncActiveArmsRig();
    const trail = getTrailConfig(save.equippedTrail);
    this.hoverboardGlowMat.color.setHex(trail.primaryHex);
    this.hoverboardGlowMat.emissive.setHex(trail.primaryHex);
    soundEngine.setMuted(save.muted);
    if (this.gameState === 'playing') {
      this.callbacks.onHUDUpdate(
        extractHUDState(
          this.world.player,
          this.saveData.weatherMode,
          this.saveData.timeOfDay,
          this.elapsedSec,
        ),
      );
    }
  }

  public setArenaBillboardSubtitle(subtitle: string): void {
    if (this.textures?.sectorBillboard) {
      updateArenaBillboardTexture(this.textures.sectorBillboard, subtitle);
    }
  }

  public startNewRun(): void {
    this.clearDynamicMeshes();
    for (let i = 0; i < SEGMENT_COUNT; i++) {
      const segZ = -i * SEGMENT_LENGTH;
      this.trackSegments[i].position.set(0, 0, segZ);
      this.applyDistrictToSegment(this.trackSegments[i], Math.max(0, -segZ));
    }
    this.world = createRunnerWorld(this.saveData, Math.floor(Math.random() * 999999) + 1);
    this.syncActiveArmsRig();
    this.snapAtmosphere = true;
    this.peakSpeedKmh = Math.round(this.world.player.speed * 3.6);
    this.gameState = 'playing';
    this.keysDown.clear();
    this.hudSyncTimer = 0;
    this.slideSparkTimer = 0;
    this.robotLegs.group.visible = false;
    this.humanLegs.group.visible = false;
    this.camera.rotation.set(0, 0, 0);
    soundEngine.unlock();
    soundEngine.startMusic();
    this.callbacks.onHUDUpdate(
      extractHUDState(
        this.world.player,
        this.saveData.weatherMode,
        this.saveData.timeOfDay,
        this.elapsedSec,
      ),
    );
  }

  public completeSquadVictory(): void {
    if (this.gameState !== 'playing' && this.gameState !== 'gameover') return;
    const p = this.world.player;
    soundEngine.playCrownDethrone();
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
      this.saveData.weatherMode,
      this.saveData.timeOfDay,
      this.elapsedSec,
    );
    return {
      score: hud.score,
      distance: hud.distance,
      coinsEarned: hud.runCoins,
      topSpeedKmh: Math.max(this.peakSpeedKmh, hud.speedKmh),
      isNewHighScore: hud.score > this.saveData.highScore && hud.score > 0,
      revivedOnce: p.revivedOnce,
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
      this.lastTime = performance.now();
      soundEngine.startMusic();
    }
  }

  public returnToTitle(): void {
    this.clearDynamicMeshes();
    this.world = createRunnerWorld(this.saveData);
    this.titleTourZ = 0;
    for (let i = 0; i < SEGMENT_COUNT; i++) {
      const segZ = -i * SEGMENT_LENGTH;
      this.trackSegments[i].position.set(0, 0, segZ);
      this.applyDistrictToSegment(this.trackSegments[i], Math.max(0, -segZ));
    }
    this.hoverboardMesh.visible = false;
    this.robotArms.group.visible = false;
    this.humanArms.group.visible = false;
    this.robotLegs.group.visible = false;
    this.humanLegs.group.visible = false;
    this.slideSparkTimer = 0;
    this.gameState = 'title';
    soundEngine.stopMusic();
  }

  public reviveCurrentRun(): void {
    revivePlayer(this.world);
    this.gameState = 'playing';
    this.lastTime = performance.now();
    soundEngine.unlock();
    soundEngine.startMusic();
    soundEngine.playPowerUp();
    this.callbacks.onHitFlash('cyan');
    this.callbacks.onHUDUpdate(
      extractHUDState(
        this.world.player,
        this.saveData.weatherMode,
        this.saveData.timeOfDay,
        this.elapsedSec,
      ),
    );
  }

  public triggerHoverboard(): void {
    if (this.gameState === 'playing') {
      queueHoverboard(this.world);
    }
  }

  public triggerAction(action: 'left' | 'right' | 'jump' | 'slide' | 'hoverboard'): void {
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
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
      const timeSec = now / 1000;
      this.elapsedSec += dt;

      if (
        this.gameState === 'intro' ||
        this.gameState === 'loading' ||
        this.gameState === 'title' ||
        this.gameState === 'splash' ||
        this.gameState === 'matchmaking'
      ) {
        // Atmospheric Live World Camera Tour across Districts, Weather & Day/Evening/Night
        this.titleTourZ -= 7.5 * dt;
        const swayX = Math.sin(timeSec * 0.45) * 0.85;
        const bobY = 2.05 + Math.sin(timeSec * 3.6) * 0.045;
        this.camera.position.set(swayX, bobY, this.titleTourZ);
        this.camera.lookAt(swayX * 0.35, 1.9, this.titleTourZ - 26);
        this.camera.fov = 70;
        this.camera.updateProjectionMatrix();

        // Show first-person Robot or Human hands gently jogging in the lower foreground on Home screen
        this.syncActiveArmsRig();
        const inactiveRig = this.playerArms === this.robotArms ? this.humanArms : this.robotArms;
        inactiveRig.group.visible = false;
        this.playerArms.group.visible = true;
        const idleSwing = Math.sin(timeSec * 3.6);
        const armRig = this.playerArms;
        armRig.leftShoulder.rotation.set(idleSwing * 0.2, -0.22, 0.12);
        armRig.rightShoulder.rotation.set(-idleSwing * 0.2, 0.22, -0.12);
        armRig.leftForearm.rotation.x = 0.54 + Math.max(0, idleSwing) * 0.14;
        armRig.rightForearm.rotation.x = 0.54 + Math.max(0, -idleSwing) * 0.14;
        armRig.group.position.y = Math.sin(timeSec * 7.2) * 0.012;
        armRig.group.rotation.z = Math.cos(timeSec * 3.6) * 0.015;

        this.robotLegs.group.visible = false;
        this.humanLegs.group.visible = false;
        this.hoverboardMesh.visible = false;
        this.motionBlurPass.uniforms['uStrength'].value = 0.0;
        this.motionBlurPass.uniforms['uSpeedRatio'].value = 0.0;
        this.updateDistrictAndWeather(dt, 72, this.titleTourZ, timeSec);
        this.syncWorldMeshes(timeSec, dt);
      } else if (this.gameState === 'playing') {
        const events = stepRunnerSimulation(this.world, dt);
        const p = this.world.player;

        // Audio, Haptics & Particle Juice
        if (events.laneSwitched) {
          soundEngine.playLaneSwitch();
          triggerHaptic(12);
        }
        if (events.jumped) {
          soundEngine.playJump();
          this.spawnParticleBurst(p.x, 0.15, p.z - 0.5, 6, 0x38bdf8, 4.5);
        }
        if (events.slid) {
          soundEngine.playSlide();
          this.spawnParticleBurst(p.x, 0.15, p.z - 0.6, 5, 0xf59e0b, 4.0);
        }
        if (events.landed) {
          this.spawnParticleBurst(p.x, 0.12, p.z - 0.5, 5, 0x94a3b8, 3.8);
        }
        if (events.coinsCollected > 0) {
          soundEngine.playCoin(p.comboCount);
          triggerHaptic(8);
          this.spawnParticleBurst(p.x, p.y + 1.0, p.z - 1.2, 5, 0xffd166, 5.2);
        }
        if (events.powerUpsCollected.length > 0) {
          soundEngine.playPowerUp();
          triggerHaptic([18, 25, 18]);
          this.callbacks.onHitFlash('cyan');
          this.spawnParticleBurst(p.x, p.y + 1.1, p.z - 1.4, 14, 0x00f0ff, 7.5);
        }
        if (events.hoverboardActivated) {
          soundEngine.playPowerUp();
          triggerHaptic([20, 30, 20]);
          this.callbacks.onHitFlash('cyan');
        }
        if (events.shieldSavedCrash) {
          soundEngine.playShieldSave();
          triggerHaptic([40, 30, 60]);
          this.callbacks.onHitFlash('cyan');
          const trail = getTrailConfig(this.saveData.equippedTrail);
          this.spawnParticleBurst(p.x, p.y + 1.1, p.z - 2.0, 24, trail.primaryHex, 12.0);
        }
        // Track peak run speed
        const curSpeedKmh = p.speed * 3.6;
        if (curSpeedKmh > this.peakSpeedKmh) {
          this.peakSpeedKmh = Math.round(curSpeedKmh);
        }

        if (events.crashed) {
          soundEngine.playCrash();
          soundEngine.stopMusic();
          triggerHaptic([70, 40, 100]);
          this.callbacks.onHitFlash('red');
          this.spawnParticleBurst(p.x, p.y + 1.1, p.z - 1.5, 26, 0xf43f5e, 13.0);
          this.gameState = 'gameover';
          const hud = extractHUDState(
            p,
            this.saveData.weatherMode,
            this.saveData.timeOfDay,
            this.elapsedSec,
          );
          this.callbacks.onHUDUpdate(hud);
          this.callbacks.onGameOver({
            score: hud.score,
            distance: hud.distance,
            coinsEarned: hud.runCoins,
            topSpeedKmh: Math.max(this.peakSpeedKmh, hud.speedKmh),
            isNewHighScore: hud.score > this.saveData.highScore && hud.score > 0,
            revivedOnce: p.revivedOnce,
          });
        }

        // Hoverboard first-person deck & twin-thruster plasma trail particles
        if (p.hoverboardTimer > 0) {
          this.hoverboardMesh.visible = true;
          this.hoverboardMesh.position.set(p.x, p.y + 0.44 + Math.sin(timeSec * 8) * 0.03, p.z - 1.38);
          this.hoverboardMesh.rotation.z = p.cameraRoll * 1.45;
          this.hoverboardMesh.rotation.x = p.isSliding ? 0.16 : 0.06;

          this.trailEmitTimer += dt;
          if (this.trailEmitTimer >= 0.032) {
            this.trailEmitTimer = 0;
            const trail = getTrailConfig(this.saveData.equippedTrail);
            this.spawnParticleBurst(p.x - 0.2, p.y + 0.36, p.z - 0.45, 1, trail.primaryHex, 1.8);
            this.spawnParticleBurst(p.x + 0.2, p.y + 0.36, p.z - 0.45, 1, trail.secondaryHex, 1.8);
          }
        } else {
          this.hoverboardMesh.visible = false;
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

        // First-Person Animated Running Arms & Robot Hands synced to Stride, Jump, Slide & Hoverboard
        this.syncActiveArmsRig();
        const inactiveRig = this.playerArms === this.robotArms ? this.humanArms : this.robotArms;
        inactiveRig.group.visible = false;
        this.playerArms.group.visible = p.alive;
        if (p.alive) {
          const armBlend = 1 - Math.exp(-16 * dt);
          let targetLShoulderX = 0;
          let targetRShoulderX = 0;
          let targetLShoulderZ = 0.08;
          let targetRShoulderZ = -0.08;
          let targetLForearmX = 0.72;
          let targetRForearmX = 0.72;

          if (p.hoverboardTimer > 0) {
            targetLShoulderX = 0.08 + p.cameraRoll * 0.5;
            targetRShoulderX = 0.08 - p.cameraRoll * 0.5;
            targetLShoulderZ = 0.34;
            targetRShoulderZ = -0.34;
            targetLForearmX = 0.35;
            targetRForearmX = 0.35;
          } else if (p.isSliding) {
            targetLShoulderX = -0.36;
            targetRShoulderX = -0.36;
            targetLShoulderZ = 0.50;
            targetRShoulderZ = -0.50;
            targetLForearmX = 0.24;
            targetRForearmX = 0.24;
          } else if (!p.isGrounded) {
            targetLShoulderX = 0.26;
            targetRShoulderX = 0.18;
            targetLShoulderZ = 0.2;
            targetRShoulderZ = -0.2;
            targetLForearmX = 0.45;
            targetRForearmX = 0.54;
          } else {
            const stride = p.bobPhase * 0.5;
            const swing = Math.sin(stride);
            targetLShoulderX = swing * 0.36;
            targetRShoulderX = -swing * 0.36;
            targetLShoulderZ = 0.08 - swing * 0.05;
            targetRShoulderZ = -0.08 - swing * 0.05;
            targetLForearmX = 0.56 + Math.max(0, swing) * 0.24;
            targetRForearmX = 0.56 + Math.max(0, -swing) * 0.24;
          }

          const armRig = this.playerArms;
          armRig.leftShoulder.rotation.x += (targetLShoulderX - armRig.leftShoulder.rotation.x) * armBlend;
          armRig.rightShoulder.rotation.x += (targetRShoulderX - armRig.rightShoulder.rotation.x) * armBlend;
          armRig.leftShoulder.rotation.z += (targetLShoulderZ - armRig.leftShoulder.rotation.z) * armBlend;
          armRig.rightShoulder.rotation.z += (targetRShoulderZ - armRig.rightShoulder.rotation.z) * armBlend;
          armRig.leftForearm.rotation.x += (targetLForearmX - armRig.leftForearm.rotation.x) * armBlend;
          armRig.rightForearm.rotation.x += (targetRForearmX - armRig.rightForearm.rotation.x) * armBlend;
          armRig.group.position.y = camMotion.offsetY * 0.35;
          armRig.group.rotation.z = p.cameraRoll * 0.45 + camMotion.rollOffset * 0.6;
        }

        // First-Person Articulated Sliding Legs & Boots (anchored cleanly along lower screen edge, never blocking forward eye view)
        const inactiveLegsRig = this.playerLegs === this.robotLegs ? this.humanLegs : this.robotLegs;
        inactiveLegsRig.group.visible = false;
        const showSlidingLegs = p.alive && p.slideBlend > 0.05 && p.hoverboardTimer <= 0;
        this.playerLegs.group.visible = showSlidingLegs;
        if (showSlidingLegs) {
          const sb = p.slideBlend;
          const skidVib = p.isGrounded ? Math.sin(timeSec * 38) * 0.005 * sb : 0;
          this.playerLegs.group.position.set(0, (sb - 1) * 0.28 + skidVib, (1 - sb) * 0.26);
          this.playerLegs.group.rotation.z = p.cameraRoll * 0.55 - 0.035 * sb;

          // Negative X rotation angles the -Z legs slightly downward along the asphalt so forward view stays 100% clear
          this.playerLegs.leftHip.rotation.x = -0.055 * sb + skidVib * 0.8;
          this.playerLegs.leftHip.rotation.y = -0.07 * sb;
          this.playerLegs.leftKnee.rotation.x = -0.06 * sb;

          this.playerLegs.rightHip.rotation.x = -0.095 * sb - skidVib * 0.7;
          this.playerLegs.rightHip.rotation.y = -0.22 * sb;
          this.playerLegs.rightKnee.rotation.x = -0.38 * sb;

          if (p.isSliding && p.isGrounded) {
            this.slideSparkTimer += dt;
            if (this.slideSparkTimer >= 0.04) {
              this.slideSparkTimer = 0;
              this.spawnParticleBurst(p.x - 0.14, 0.08, p.z - 0.85, 2, 0xfbbf24, 3.2);
            }
          }
        }

        // First-Person Camera Position, Real Sprint Bounce/Sway, Tilt, FOV Kick & Shake
        this.camera.position.set(
          p.x + camMotion.offsetX + camMotion.shakeX,
          eyeY + camMotion.offsetY + camMotion.shakeY,
          p.z,
        );
        this.camera.lookAt(
          p.x * 0.94 + camMotion.offsetX * 0.35,
          eyeY * 0.9 - 0.14 + camMotion.pitchOffset * 8,
          p.z - 18,
        );
        this.camera.rotation.z += p.cameraRoll + camMotion.rollOffset + camMotion.shakeRoll;

        const speedRange = Math.max(1, p.maxSpeed - p.baseSpeed);
        const speedRatio = Math.max(0, (p.speed - p.baseSpeed) / speedRange);
        const targetFov = 72 + speedRatio * 12 + (p.hoverboardTimer > 0 ? 4 : 0);
        this.camera.fov += (targetFov - this.camera.fov) * (1 - Math.exp(-8 * dt));
        this.camera.updateProjectionMatrix();

        // Scale post-processing radial motion blur intensity smoothly with speedKmh
        const targetBlur = computeMotionBlurStrength(speedKmh, p.hoverboardTimer > 0, p.alive);
        const curBlur = this.motionBlurPass.uniforms['uStrength'].value as number;
        this.motionBlurPass.uniforms['uStrength'].value =
          curBlur + (targetBlur - curBlur) * (1 - Math.exp(-10 * dt));
        this.motionBlurPass.uniforms['uSpeedRatio'].value = THREE.MathUtils.clamp((speedKmh - 55) / 145, 0, 1);

        this.updateParticles(dt);
        this.updateDistrictAndWeather(dt, speedKmh, p.z, timeSec);
        this.syncWorldMeshes(timeSec, dt);

        this.hudSyncTimer += dt;
        if (this.hudSyncTimer >= 0.08) {
          this.hudSyncTimer = 0;
          this.callbacks.onHUDUpdate(
            extractHUDState(p, this.saveData.weatherMode, this.saveData.timeOfDay, this.elapsedSec),
          );
        }
      } else {
        // Paused or GameOver: settle particles, zero screen-shake, and fade out motion blur
        this.screenShakeIntensity = 0;
        this.updateParticles(dt);
        const curBlur = this.motionBlurPass.uniforms['uStrength'].value as number;
        this.motionBlurPass.uniforms['uStrength'].value = curBlur * Math.exp(-12 * dt);
        this.motionBlurPass.uniforms['uSpeedRatio'].value =
          (this.motionBlurPass.uniforms['uSpeedRatio'].value as number) * Math.exp(-12 * dt);
      }

      if (this.isSoftwareGl) {
        this.renderer.render(this.scene, this.camera);
        this.afterDraw(tick);
      } else {
        this.composer.render();
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(tick, 16);
    } else {
      this.frameId = requestAnimationFrame(tick);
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

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (e.repeat) return;
    if (this.keysDown.has(e.code)) return;
    this.keysDown.add(e.code);

    if (this.gameState !== 'playing') return;

    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      e.preventDefault();
      queueLaneSwitch(this.world, -1);
    } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      e.preventDefault();
      queueLaneSwitch(this.world, 1);
    } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
      e.preventDefault();
      queueJump(this.world);
    } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
      e.preventDefault();
      queueSlide(this.world);
    } else if (e.code === 'Space' || e.code === 'KeyB') {
      e.preventDefault();
      queueHoverboard(this.world);
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keysDown.delete(e.code);
  };

  private handleBlur = (): void => {
    this.keysDown.clear();
  };

  private handleTouchStart = (e: TouchEvent): void => {
    if (this.gameState !== 'playing' || e.touches.length === 0) return;
    const t = e.touches[0];
    this.touchStartX = t.clientX;
    this.touchStartY = t.clientY;
    this.touchSwiped = false;

    const now = performance.now();
    if (now - this.lastTapTime < 280) {
      queueHoverboard(this.world);
      this.lastTapTime = 0;
    } else {
      this.lastTapTime = now;
    }
  };

  private handleTouchMove = (e: TouchEvent): void => {
    if (this.gameState !== 'playing' || this.touchSwiped || e.touches.length === 0) return;
    const t = e.touches[0];
    const dx = t.clientX - this.touchStartX;
    const dy = t.clientY - this.touchStartY;
    const threshold = 28;
    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;

    this.touchSwiped = true;
    if (Math.abs(dx) > Math.abs(dy)) {
      queueLaneSwitch(this.world, dx > 0 ? 1 : -1);
    } else {
      if (dy < 0) queueJump(this.world);
      else queueSlide(this.world);
    }
  };

  private handleResize = (): void => {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    const dpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.updateArmsFraming();
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(dpr);
    if (this.composer) {
      this.composer.setPixelRatio(dpr);
      this.composer.setSize(width, height);
    }
    if (this.isSoftwareGl) {
      this.renderer.render(this.scene, this.camera);
    }
  };

  private bindInputs(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('touchstart', this.handleTouchStart, { passive: true });
    this.renderer.domElement.addEventListener('touchmove', this.handleTouchMove, { passive: true });
  }

  public getScreenShakeIntensity(): number {
    return this.screenShakeIntensity;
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
  ): SkyboxVisualPreset {
    const preset = computeSkyboxVisualPreset(timeOfDay, weather);
    if (!this.skyDome || !this.scene) return preset;

    const alpha = THREE.MathUtils.clamp(blend, 0, 1);
    const bgColor = this.scene.background as THREE.Color;
    _targetColor.setHex(preset.horizonHex);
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
      _targetColor.setHex(preset.cloudTintHex);
      this.assets.cloudMat.color.lerp(_targetColor, alpha);
      this.assets.cloudMat.emissive.copy(_targetColor);
      this.assets.cloudMat.emissiveIntensity =
        0.08 + preset.eveningWeight * 0.14 - preset.rainWeight * 0.04;
    }

    if (this.celestialRig) {
      this.celestialRig.sunGroup.visible = preset.sunOpacity > 0.02;
      this.celestialRig.sunHaloMat.opacity = preset.sunOpacity * 0.52;
      this.celestialRig.moonGroup.visible = preset.moonOpacity > 0.02;
      this.celestialRig.moonHaloMat.opacity = preset.moonOpacity * 0.42;
      this.celestialRig.starsMesh.visible = preset.starOpacity > 0.02;
      this.celestialRig.starsMat.opacity = preset.starOpacity;
    }

    if (this.renderer) {
      this.renderer.toneMappingExposure +=
        (preset.exposure - this.renderer.toneMappingExposure) * alpha;
    }

    return preset;
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    soundEngine.stopMusic();

    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('touchstart', this.handleTouchStart);
    this.renderer.domElement.removeEventListener('touchmove', this.handleTouchMove);

    this.clearDynamicMeshes();
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry?.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material?.dispose();
      }
    });
    this.composer?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
