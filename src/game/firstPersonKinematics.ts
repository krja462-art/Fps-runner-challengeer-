/**
 * Pure first-person hands physics (2nd-order spring-damper kinematics) and
 * Mantis H6 carried-drone camera/grip framing math.
 * Zero Three.js allocations — safe to call every frame at 60–144 FPS and unit-test in Node.
 */

export interface SpringScalar {
  value: number;
  velocity: number;
}

export function createSpringScalar(initial = 0): SpringScalar {
  return { value: initial, velocity: 0 };
}

export function resetSpringScalar(spring: SpringScalar, value = 0): void {
  spring.value = value;
  spring.velocity = 0;
}

/**
 * Advances a critically/lightly damped 2nd-order harmonic spring toward `target`.
 * Uses sub-stepped semi-implicit Euler integration so high stiffness never explodes on 30 FPS spikes.
 */
export function stepSpringScalar(
  spring: SpringScalar,
  target: number,
  stiffness: number,
  damping: number,
  rawDt: number,
): number {
  const safeDt = Number.isFinite(rawDt) ? Math.min(0.04, Math.max(0.0005, rawDt)) : 1 / 60;
  const subSteps = safeDt > 0.018 ? 2 : 1;
  const dt = safeDt / subSteps;

  let x = spring.value;
  let v = spring.velocity;
  for (let i = 0; i < subSteps; i++) {
    const accel = (target - x) * stiffness - v * damping;
    v += accel * dt;
    x += v * dt;
  }

  if (!Number.isFinite(x) || !Number.isFinite(v)) {
    spring.value = target;
    spring.velocity = 0;
    return target;
  }

  spring.value = x;
  spring.velocity = v;
  return x;
}

export interface HandsPhysicsState {
  leftShoulderX: SpringScalar;
  rightShoulderX: SpringScalar;
  leftShoulderZ: SpringScalar;
  rightShoulderZ: SpringScalar;
  leftForearmX: SpringScalar;
  rightForearmX: SpringScalar;
  leftWristX: SpringScalar;
  rightWristX: SpringScalar;
  leftWristZ: SpringScalar;
  rightWristZ: SpringScalar;
  groupX: SpringScalar;
  groupY: SpringScalar;
  groupZ: SpringScalar;
  groupPitchX: SpringScalar;
  groupRollZ: SpringScalar;
  groupYawY: SpringScalar;
  prevLaneCut: number;
  prevVy: number;
  strideImpactEnergy: number;
}

export function createHandsPhysicsState(): HandsPhysicsState {
  return {
    leftShoulderX: createSpringScalar(0),
    rightShoulderX: createSpringScalar(0),
    leftShoulderZ: createSpringScalar(0.08),
    rightShoulderZ: createSpringScalar(-0.08),
    leftForearmX: createSpringScalar(0.72),
    rightForearmX: createSpringScalar(0.72),
    leftWristX: createSpringScalar(0),
    rightWristX: createSpringScalar(0),
    leftWristZ: createSpringScalar(0.56),
    rightWristZ: createSpringScalar(-0.56),
    groupX: createSpringScalar(0),
    groupY: createSpringScalar(0),
    groupZ: createSpringScalar(0),
    groupPitchX: createSpringScalar(0),
    groupRollZ: createSpringScalar(0),
    groupYawY: createSpringScalar(0),
    prevLaneCut: 0,
    prevVy: 0,
    strideImpactEnergy: 0,
  };
}

export function resetHandsPhysicsState(state: HandsPhysicsState): void {
  resetSpringScalar(state.leftShoulderX, 0);
  resetSpringScalar(state.rightShoulderX, 0);
  resetSpringScalar(state.leftShoulderZ, 0.08);
  resetSpringScalar(state.rightShoulderZ, -0.08);
  resetSpringScalar(state.leftForearmX, 0.72);
  resetSpringScalar(state.rightForearmX, 0.72);
  resetSpringScalar(state.leftWristX, 0);
  resetSpringScalar(state.rightWristX, 0);
  resetSpringScalar(state.leftWristZ, 0.56);
  resetSpringScalar(state.rightWristZ, -0.56);
  resetSpringScalar(state.groupX, 0);
  resetSpringScalar(state.groupY, 0);
  resetSpringScalar(state.groupZ, 0);
  resetSpringScalar(state.groupPitchX, 0);
  resetSpringScalar(state.groupRollZ, 0);
  resetSpringScalar(state.groupYawY, 0);
  state.prevLaneCut = 0;
  state.prevVy = 0;
  state.strideImpactEnergy = 0;
}

export interface CarriedDroneTransformInput {
  droneBlend: number;
  aspect: number;
  laneCutVec: number;
  speedRatio: number;
  timeSec: number;
}

export interface CarriedDroneTransform {
  posX: number;
  posY: number;
  posZ: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  scale: number;
  cameraPullbackZ: number;
  cameraLookLiftY: number;
  fovKickDeg: number;
}

/**
 * Computes camera-space framing for the carried Mantis H6 drone so the drone's front nose,
 * spotlight gimbal, front carbon booms, and spinning front rotors remain clearly visible
 * in the upper sky horizon on both portrait phones and widescreen desktop monitors.
 */
export function computeCarriedDroneCameraTransform(
  input: CarriedDroneTransformInput,
  out?: CarriedDroneTransform,
): CarriedDroneTransform {
  const blend = Math.max(0, Math.min(1, input.droneBlend));
  const safeAspect = Number.isFinite(input.aspect) && input.aspect > 0.2 ? input.aspect : 16 / 9;
  const isPortrait = safeAspect < 0.9;
  const speedNorm = Math.max(0, Math.min(1.25, input.speedRatio));
  const lane = Math.max(-0.45, Math.min(0.45, input.laneCutVec));
  const t = input.timeSec;

  // Smooth swoop-in from slightly above & behind the camera as the player grabs the bar
  const swoop = 1 - blend;
  const swoopCurve = swoop * swoop;

  // Gentle organic flight hover + rotor micro-vibration
  const hoverBob = Math.sin(t * 4.2) * 0.024 * blend + Math.cos(t * 7.1) * 0.008 * blend;
  const rotorJitterY = Math.sin(t * 28.5) * 0.0028 * blend;
  const rotorJitterZ = Math.cos(t * 31.2) * 0.0024 * blend;

  // Position grab-bar midpoint cleanly ahead & above horizon so the main chassis (~0.46m*scale above bar),
  // front nose, optical gimbal, and spinning front rotors stay fully visible without blocking top HUD cards!
  const baseY = isPortrait ? 0.145 : 0.115;
  const baseZ = isPortrait ? -1.24 : -1.16;
  const scale = isPortrait ? 0.56 : 0.62;

  // Forward aerodynamic pitch tilts the drone nose DOWN so the player sees the front face & headlights
  const pitchX =
    (-0.20 - speedNorm * 0.06) * blend + Math.cos(t * 2.9) * 0.014 * blend + swoopCurve * 0.22;
  const yawY = -lane * 0.22 * blend + Math.sin(t * 1.9) * 0.012 * blend;
  const rollZ = -lane * 0.55 * blend + Math.sin(t * 2.4) * 0.018 * blend;

  const target = out ?? {
    posX: 0,
    posY: 0,
    posZ: 0,
    rotX: 0,
    rotY: 0,
    rotZ: 0,
    scale: 1,
    cameraPullbackZ: 0,
    cameraLookLiftY: 0,
    fovKickDeg: 0,
  };

  target.posX = -lane * 0.14 * blend;
  target.posY = baseY + hoverBob + rotorJitterY + swoopCurve * 0.56;
  target.posZ = baseZ + swoopCurve * 0.36;
  target.rotX = pitchX;
  target.rotY = yawY;
  target.rotZ = rollZ + rotorJitterZ;
  target.scale = scale;
  // Subtle camera pullback & gentle horizon lift showcases both the rushing city below and the flying drone ahead
  target.cameraPullbackZ = blend * (isPortrait ? 0.42 : 0.36);
  target.cameraLookLiftY = blend * (isPortrait ? 0.24 : 0.18);
  target.fovKickDeg = blend * (isPortrait ? 10.5 : 9.5);
  return target;
}

export interface DroneGripArmPoseInput {
  droneBlend: number;
  aspect: number;
  laneCutVec: number;
  speedRatio: number;
  timeSec: number;
  /** Current drone roll angle (radians) so left/right hands stay locked to the tilting bar. */
  droneRollZ?: number;
}

export interface DroneGripArmPose {
  leftShoulderX: number;
  rightShoulderX: number;
  leftShoulderZ: number;
  rightShoulderZ: number;
  leftForearmX: number;
  rightForearmX: number;
  leftHandX: number;
  rightHandX: number;
  leftHandY: number;
  rightHandY: number;
  leftHandZ: number;
  rightHandZ: number;
  armGroupY: number;
  armGroupZ: number;
  armGroupPitchX: number;
}

/**
 * Computes natural forward-and-up FPS arm posture gripping the carried drone's grab bar.
 * Keeps cut-off sleeve cuffs cleanly below the bottom viewport edge, angles forearms forward
 * toward the handlebar, and couples left/right vertical grip lift to the drone's bank roll.
 */
export function computeDroneGripArmPose(
  input: DroneGripArmPoseInput,
  out?: DroneGripArmPose,
): DroneGripArmPose {
  const blend = Math.max(0, Math.min(1, input.droneBlend));
  const safeAspect = Number.isFinite(input.aspect) && input.aspect > 0.2 ? input.aspect : 16 / 9;
  const isPortrait = safeAspect < 0.9;
  const speedNorm = Math.max(0, Math.min(1.25, input.speedRatio));
  const lane = Math.max(-0.45, Math.min(0.45, input.laneCutVec));
  const rollZ = Number.isFinite(input.droneRollZ) ? (input.droneRollZ as number) : 0;
  const t = input.timeSec;

  const hoverPull = Math.sin(t * 4.2) * 0.018 * blend;
  const gripVibL = Math.sin(t * 28.5) * 0.005 * blend;
  const gripVibR = Math.cos(t * 30.1) * 0.005 * blend;
  const bank = lane * 0.34;
  // When drone rolls CCW (+rollZ), right handle lifts up and left handle drops down
  const rollLockLift = Math.max(-0.14, Math.min(0.14, rollZ * 0.42));

  // On desktop shoulders sit wider (0.325m vs 0.19m portrait); angle inward to wrap onto the yellow rubber grips
  const inwardAngleL = isPortrait ? -0.10 : -0.34;
  const inwardAngleR = isPortrait ? 0.10 : 0.34;

  const target = out ?? {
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

  target.leftShoulderX =
    (0.76 + speedNorm * 0.05) * blend + hoverPull + gripVibL - rollLockLift;
  target.rightShoulderX =
    (0.76 + speedNorm * 0.05) * blend + hoverPull + gripVibR + rollLockLift;
  target.leftShoulderZ = inwardAngleL * blend - bank * 0.24;
  target.rightShoulderZ = inwardAngleR * blend - bank * 0.24;
  // Slight athletic elbow flexion pulling body weight snugly beneath the grab bar
  target.leftForearmX = 0.18 + Math.max(0, bank) * 0.06 + hoverPull * 0.45;
  target.rightForearmX = 0.18 + Math.max(0, -bank) * 0.06 + hoverPull * 0.45;
  target.leftHandX = -0.22 - speedNorm * 0.04;
  target.rightHandX = -0.22 - speedNorm * 0.04;
  target.leftHandY = -0.04 + lane * 0.12;
  target.rightHandY = 0.04 + lane * 0.12;
  target.leftHandZ = 0.12 - lane * 0.08;
  target.rightHandZ = -0.12 - lane * 0.08;
  target.armGroupY = (isPortrait ? 0.13 : 0.12) * blend + hoverPull * 0.6;
  // Keep sleeve cuffs tucked cleanly below the camera bottom edge like a true FPS viewmodel
  target.armGroupZ = (isPortrait ? -0.02 : 0.02) * blend;
  target.armGroupPitchX = (-0.05 - speedNorm * 0.02) * blend;
  return target;
}
