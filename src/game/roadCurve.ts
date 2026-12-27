import type * as THREE from 'three';

/**
 * Shared uniform bundle driven once per frame by RunnerEngine so every
 * road, curb, guardrail, sidewalk, building, vehicle, coin, and power-up
 * vertex bends continuously along the exact same analytical highway arc.
 */
export interface WorldCurveUniforms {
  uCurveFactorX: { value: number };
  uCurveFactorY: { value: number };
  uCurveRefZ: { value: number };
  uCurveStartDist: { value: number };
}

export interface RoadCurveSample {
  /** Signed lateral displacement in meters (+X curves right, -X curves left). */
  x: number;
  /** Subtle signed vertical highway crest/dip offset in meters. */
  y: number;
  /** Tangent yaw rotation in radians (-atan(dx/ddist)) so vehicles align smoothly. */
  yaw: number;
  /** Gentle highway superelevation roll angle in radians. */
  bank: number;
}

export interface CurveCameraInput {
  /** Current signed highway curvature factor (+ right bend, - left bend). */
  curvature: number;
  /** Current vertical crest/dip factor (+ climb, - dip). */
  verticalCurvature: number;
  /** Normalized forward speed ratio in [0..1.4]. */
  speedRatio: number;
  /** Hoverboard carving blend in [0..1]. */
  hoverboardBlend: number;
  /** Current player lateral world X coordinate (meters). */
  playerX: number;
  /** True on wide desktop aspect ratios for calmer horizon framing. */
  isDesktopWide: boolean;
  /** Clamped frame delta time (seconds). */
  dt: number;
  /** Previously smoothed signed curvature state. */
  prevSmoothCurve: number;
  /** Previously smoothed vertical curvature state. */
  prevSmoothVertCurve: number;
}

export interface CurveCameraResponse {
  /** Updated smoothed signed curvature state to carry into next frame. */
  smoothCurve: number;
  /** Updated smoothed vertical curvature state to carry into next frame. */
  smoothVertCurve: number;
  /** Look-ahead lateral X shift steering camera gaze into the curve apex. */
  lookAheadX: number;
  /** Subtle vertical look anticipation over highway crests and dips. */
  lookAheadY: number;
  /** Centrifugal camera roll/banking angle in radians (negative rolls right into right turn). */
  bankRoll: number;
  /** Subtle dynamic optical FOV expansion in degrees when carving fast bends. */
  fovBoostDeg: number;
  /** First-person arms counter-lean roll in radians. */
  armRoll: number;
  /** First-person arms subtle lead twist toward curve apex in radians. */
  armYaw: number;
  /** Slight horizontal waterfall horizon tracking ratio for realistic mountain framing. */
  horizonShiftX: number;
}

/** Distance ahead of the player/camera where road bending begins smoothly (meters). */
export const CURVE_START_DIST = 12.0;

/** Distance threshold after which dynamic highway curves activate to increase difficulty (meters). */
export const CURVE_UNLOCK_DISTANCE_M = 1000.0;

/** Maximum lateral curvature amplitude (at 155m ahead, |dx| ≈ 42m). */
export const MAX_CURVE_FACTOR_X = 0.00205;

/** Maximum gentle vertical dip/crest factor (at 155m ahead, dy ≈ -2.0m..+0.9m). */
export const MAX_CURVE_DROP_Y = -0.000105;
export const MAX_CURVE_RISE_Y = 0.000045;

/** Reference look-downrange distance for horizon framing alignment (meters). */
export const WATERFALL_HORIZON_DIST = 168.0;

/** Tracks patched materials so onBeforeCompile hooks are never stacked twice. */
const _patchedMaterials = new WeakSet<THREE.Material>();

export function createWorldCurveUniforms(): WorldCurveUniforms {
  return {
    uCurveFactorX: { value: 0 },
    uCurveFactorY: { value: 0 },
    uCurveRefZ: { value: 0 },
    uCurveStartDist: { value: CURVE_START_DIST },
  };
}

/**
 * Smooth continuous C2 highway curvature profile over traveled distance (meters):
 * - 0m..1000m: Dead-straight expressway for crisp launch, speed buildup, and readability.
 * - >1000m: Smoothly eases in over 220m into progressive sweeping S-curves using two
 *   incommensurate sine harmonics whose amplitude gradually climbs with distance to
 *   increase difficulty professionally without abrupt snaps.
 */
export function sampleRoadCurvatureAtDistance(distanceMeters: number): number {
  const d = Number.isFinite(distanceMeters) ? Math.max(0, distanceMeters) : 0;
  if (d <= CURVE_UNLOCK_DISTANCE_M) {
    return 0;
  }

  const dPast = d - CURVE_UNLOCK_DISTANCE_M;
  // Smooth C2 cubic ease-in over 220m past 1000m so the bend opens cinematically with zero jolt
  const rampT = Math.min(1, dPast / 220);
  const ramp = rampT * rampT * (3 - 2 * rampT);

  // Progressive difficulty scaling: starts controlled at 1000m and deepens toward max beyond 3000m
  const difficultyScale = 0.72 + Math.min(0.45, dPast / 2400);

  // Incommensurate S-curve harmonics so bends never feel robotic or repetitive
  const primaryBend = Math.sin(dPast * 0.0108) * 0.00138;
  const secondaryBend = Math.sin(dPast * 0.0049 + 0.85) * 0.00058;
  const combined = (primaryBend + secondaryBend) * ramp * difficultyScale;

  return Math.max(-MAX_CURVE_FACTOR_X, Math.min(MAX_CURVE_FACTOR_X, combined));
}

/**
 * Gentle vertical highway profile (mild valley dips & crests) unlocked strictly after 1000m
 * so elevation shifts blend naturally with lateral highway curves.
 */
export function sampleRoadVerticalCurvature(distanceMeters: number): number {
  const d = Number.isFinite(distanceMeters) ? Math.max(0, distanceMeters) : 0;
  if (d <= CURVE_UNLOCK_DISTANCE_M) {
    return 0;
  }
  const dPast = d - CURVE_UNLOCK_DISTANCE_M;
  const rampT = Math.min(1, dPast / 220);
  const ramp = rampT * rampT * (3 - 2 * rampT);
  const wave = Math.sin(dPast * 0.0074 + 0.4) * 0.5 + 0.5; // [0..1]
  return (MAX_CURVE_DROP_Y * (1 - wave * 0.72) + MAX_CURVE_RISE_Y * wave) * ramp;
}

/**
 * Exact analytical match to the GLSL vertex curve equation:
 *   dz = max(0, distAhead - startDist)
 *   x = dz * dz * curveFactorX
 *   y = dz * dz * curveFactorY
 *   yaw = -atan(2 * dz * curveFactorX)
 */
export function computeRoadCurveOffset(
  distAhead: number,
  curveFactorX: number,
  curveFactorY = 0,
  startDist = CURVE_START_DIST,
): RoadCurveSample {
  if (!Number.isFinite(distAhead) || distAhead <= startDist) {
    return { x: 0, y: 0, yaw: 0, bank: 0 };
  }
  const dz = distAhead - startDist;
  const dz2 = dz * dz;
  const x = dz2 * curveFactorX;
  const y = dz2 * curveFactorY;
  const slope = 2 * dz * curveFactorX;
  const yaw = -Math.atan(slope);
  // Realistic subtle road superelevation/banking feel (capped conservatively for crisp sightlines)
  const bank = Math.max(-0.045, Math.min(0.045, -curveFactorX * 26));
  return { x, y, yaw, bank };
}

/**
 * Computes realistic first-person / hoverboard chase-cam curve response:
 * - Gaze naturally anticipates into the curve apex (lookAheadX)
 * - Body & camera roll subtly into the turn proportional to centripetal speed^2 feel (bankRoll)
 * - Slight FOV widen on high-speed sweeping curves for dynamic speed rush
 * - First-person arms twist & lean harmoniously with the turn
 */
export function computeCurveCameraResponse(input: CurveCameraInput): CurveCameraResponse {
  const safeDt = Math.max(0.001, Math.min(0.1, Number.isFinite(input.dt) ? input.dt : 0.016));
  const smoothAlpha = 1 - Math.exp(-3.6 * safeDt);
  const smoothCurve = input.prevSmoothCurve + (input.curvature - input.prevSmoothCurve) * smoothAlpha;
  const smoothVertCurve =
    input.prevSmoothVertCurve + (input.verticalCurvature - input.prevSmoothVertCurve) * smoothAlpha;

  const normCurve = Math.max(-1, Math.min(1, smoothCurve / MAX_CURVE_FACTOR_X));
  const speedClamped = Math.max(0, Math.min(1.4, input.speedRatio));
  const hbBlend = Math.max(0, Math.min(1, input.hoverboardBlend));

  // Scale strength dynamically so stationary/slow preview stays composed while 80-100km/h carves vividly
  const speedGain = 0.42 + speedClamped * 0.58;
  const hoverCarveBoost = 1 + hbBlend * 0.28;

  // Look ahead into the apex of the bend (+right bend shifts gaze right)
  const lookAheadX = normCurve * (input.isDesktopWide ? 4.65 : 3.75) * speedGain;

  // Subtle vertical gaze tracking over gentle valley dip / crest
  const lookAheadY = smoothVertCurve * 2250 * (0.55 + speedClamped * 0.45);

  // Centrifugal banking roll into turn (Three.js +Z roll tilts left, so right turn uses negative roll)
  const maxBankRad = input.isDesktopWide ? 0.062 : 0.052;
  const bankRoll = Math.max(
    -0.082,
    Math.min(0.082, -normCurve * maxBankRad * speedGain * hoverCarveBoost),
  );

  // Dynamic subtle optical FOV expansion while leaning through fast bends
  const fovBoostDeg = Math.abs(normCurve) * (1.25 + speedClamped * 1.6) * (1 + hbBlend * 0.25);

  // Natural athletic shoulder/arm counter-lean & slight apex twist
  const armRoll = bankRoll * 0.85;
  const armYaw = -normCurve * 0.058 * speedGain;

  // Track distant Alpine Mountain Waterfall inside the open canyon gap of the curved road
  const horizonOffset = computeRoadCurveOffset(WATERFALL_HORIZON_DIST, smoothCurve, 0);
  const horizonShiftX = horizonOffset.x * 0.42;

  return {
    smoothCurve,
    smoothVertCurve,
    lookAheadX,
    lookAheadY,
    bankRoll,
    fovBoostDeg,
    armRoll,
    armYaw,
    horizonShiftX,
  };
}

const CURVE_UNIFORM_DECL = /* glsl */ `
uniform float uCurveFactorX;
uniform float uCurveFactorY;
uniform float uCurveRefZ;
uniform float uCurveStartDist;
`;

const CURVE_PROJECT_VERTEX = /* glsl */ `
vec4 rgmWorldPos = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  rgmWorldPos = instanceMatrix * rgmWorldPos;
#endif
rgmWorldPos = modelMatrix * rgmWorldPos;
float rgmDistAhead = max( 0.0, uCurveRefZ - rgmWorldPos.z - uCurveStartDist );
float rgmDist2 = rgmDistAhead * rgmDistAhead;
rgmWorldPos.x += rgmDist2 * uCurveFactorX;
rgmWorldPos.y += rgmDist2 * uCurveFactorY;
vec4 mvPosition = viewMatrix * rgmWorldPos;
gl_Position = projectionMatrix * mvPosition;
`;

/**
 * Installs the shared GPU world-space road-curvature vertex shader hook onto a Three.js material.
 * Idempotent: safe to call repeatedly on shared materials across pooled segments & vehicles.
 * Skips custom ShaderMaterials (sky dome, waterfall billboard) and materials flagged `noWorldCurve`.
 */
export function installWorldCurveShader(
  material: THREE.Material | null | undefined,
  uniforms: WorldCurveUniforms,
): boolean {
  if (!material) return false;
  if (_patchedMaterials.has(material)) return false;
  if ((material.userData as { noWorldCurve?: boolean } | undefined)?.noWorldCurve) return false;

  // Only patch built-in Three.js standard/physical/basic/lambert/phong materials (never custom ShaderMaterial sky/waterfall)
  const matType = (material as { type?: string }).type ?? '';
  if (
    matType !== 'MeshStandardMaterial' &&
    matType !== 'MeshPhysicalMaterial' &&
    matType !== 'MeshBasicMaterial' &&
    matType !== 'MeshLambertMaterial' &&
    matType !== 'MeshPhongMaterial'
  ) {
    return false;
  }

  const prevOnBeforeCompile = material.onBeforeCompile;
  const prevCacheKey =
    typeof material.customProgramCacheKey === 'function'
      ? material.customProgramCacheKey.bind(material)
      : null;

  material.onBeforeCompile = (shader, renderer) => {
    if (typeof prevOnBeforeCompile === 'function') {
      prevOnBeforeCompile(shader, renderer);
    }
    shader.uniforms.uCurveFactorX = uniforms.uCurveFactorX;
    shader.uniforms.uCurveFactorY = uniforms.uCurveFactorY;
    shader.uniforms.uCurveRefZ = uniforms.uCurveRefZ;
    shader.uniforms.uCurveStartDist = uniforms.uCurveStartDist;

    if (!shader.vertexShader.includes('uCurveFactorX')) {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <common>',
        `#include <common>\n${CURVE_UNIFORM_DECL}`,
      );
      shader.vertexShader = shader.vertexShader.replace(
        '#include <project_vertex>',
        CURVE_PROJECT_VERTEX,
      );
    }
  };

  material.customProgramCacheKey = () => {
    const baseKey = prevCacheKey ? prevCacheKey() : matType;
    return `${baseKey}_rgm_curve_v1`;
  };

  material.needsUpdate = true;
  _patchedMaterials.add(material);
  return true;
}

/**
 * Traverses a 3D hierarchy (track segment, vehicle, power-up, coin InstancedMesh, ground plane)
 * and patches all eligible materials for seamless GPU curvature.
 * Also disables frustum culling on large/curved world meshes so bent segments never pop at screen edges.
 */
export function applyWorldCurveToObject(
  root: THREE.Object3D | null | undefined,
  uniforms: WorldCurveUniforms,
  disableFrustumCulling = false,
): number {
  if (!root) return 0;
  let patchedCount = 0;
  root.traverse((node) => {
    if ((node.userData as { noWorldCurve?: boolean } | undefined)?.noWorldCurve) return;
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (disableFrustumCulling) {
      mesh.frustumCulled = false;
    }
    const mat = mesh.material;
    if (Array.isArray(mat)) {
      for (let i = 0; i < mat.length; i++) {
        if (installWorldCurveShader(mat[i], uniforms)) patchedCount++;
      }
    } else if (installWorldCurveShader(mat, uniforms)) {
      patchedCount++;
    }
  });
  return patchedCount;
}
