import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  buildHumanLegsGroup,
  buildPlayerArmsGroup,
  buildPlayerHoverboardGroup,
  buildRobotArmsGroup,
  buildRobotLegsGroup,
  createSharedAssets,
} from '../game/models';
import type { BoardSkinConfig, HandsSkinConfig, LegsSkinConfig } from '../game/shopCatalog';
import {
  applyBoardSkinToGroup,
  applyHandsSkinToGroup,
  applyLegsSkinToGroup,
} from '../game/skinMaterials';
import { createProceduralTextures } from '../game/textures';
import type { HandStyle } from '../game/types';

export type ShopShowcasePart = 'hands' | 'legs' | 'board';

interface Shop3DShowcaseProps {
  part: ShopShowcasePart;
  skinStyle: HandStyle;
  handsSkin: HandsSkinConfig;
  legsSkin: LegsSkinConfig;
  boardSkin: BoardSkinConfig;
  autoSpin: boolean;
  resetSignal: number;
  onUserDragStart?: () => void;
}

function normalizeModelToStage(
  rawGroup: THREE.Object3D,
  targetSize: number,
  targetCenterY: number,
  preRotateX = 0,
  preRotateY = 0,
  preRotateZ = 0,
): THREE.Group {
  const wrapper = new THREE.Group();
  const pivot = new THREE.Group();
  rawGroup.rotation.set(preRotateX, preRotateY, preRotateZ);
  pivot.add(rawGroup);
  pivot.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(pivot);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  const scale = targetSize / maxDim;

  pivot.position.set(
    -center.x * scale,
    targetCenterY - center.y * scale,
    -center.z * scale,
  );
  pivot.scale.setScalar(scale);
  wrapper.add(pivot);
  return wrapper;
}

function disposeObject3D(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      geometries.add(mesh.geometry);
    }
    const mat = mesh.material;
    const matList = Array.isArray(mat) ? mat : mat ? [mat] : [];
    for (const m of matList) {
      materials.add(m);
      const anyMat = m as unknown as Record<string, unknown>;
      for (const key of ['map', 'bumpMap', 'roughnessMap', 'emissiveMap', 'alphaMap']) {
        const tex = anyMat[key];
        if (tex instanceof THREE.Texture) {
          textures.add(tex);
        }
      }
    }
  });

  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
  textures.forEach((t) => t.dispose());
}

export function Shop3DShowcase({
  part,
  skinStyle,
  handsSkin,
  legsSkin,
  boardSkin,
  autoSpin,
  resetSignal,
  onUserDragStart,
}: Shop3DShowcaseProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const partRef = useRef<ShopShowcasePart>(part);
  const skinStyleRef = useRef<HandStyle>(skinStyle);
  const handsSkinRef = useRef<HandsSkinConfig>(handsSkin);
  const legsSkinRef = useRef<LegsSkinConfig>(legsSkin);
  const boardSkinRef = useRef<BoardSkinConfig>(boardSkin);
  const autoSpinRef = useRef<boolean>(autoSpin);
  const onUserDragStartRef = useRef(onUserDragStart);

  // Orbit camera & turntable state stored in refs so dragging never triggers React re-renders
  const orbitRef = useRef({
    yaw: 0.48,
    pitch: 0.24,
    targetYaw: 0.48,
    targetPitch: 0.24,
    distance: 3.25,
    targetDistance: 3.25,
    dragging: false,
    pointerId: -1,
    lastX: 0,
    lastY: 0,
    dirty: true,
  });

  const [yawReadout, setYawReadout] = useState(24);
  const lastReadoutRef = useRef(24);

  const modelsRef = useRef<{
    robotHands: THREE.Group;
    humanHands: THREE.Group;
    robotLegs: THREE.Group;
    humanLegs: THREE.Group;
    board: THREE.Group;
    robotHandsRaw: THREE.Group;
    humanHandsRaw: THREE.Group;
    robotLegsRaw: THREE.Group;
    humanLegsRaw: THREE.Group;
    boardRaw: THREE.Group;
    boardGlowMat: THREE.MeshStandardMaterial;
    pedestalLight: THREE.PointLight;
    pedestalRingMat: THREE.MeshBasicMaterial;
    pedestalOuterMat: THREE.MeshBasicMaterial;
    renderNow: () => void;
  } | null>(null);

  useEffect(() => {
    partRef.current = part;
    skinStyleRef.current = skinStyle;
    handsSkinRef.current = handsSkin;
    legsSkinRef.current = legsSkin;
    boardSkinRef.current = boardSkin;
    autoSpinRef.current = autoSpin;
    onUserDragStartRef.current = onUserDragStart;

    const m = modelsRef.current;
    if (!m) return;

    m.robotHands.visible = part === 'hands' && skinStyle === 'robot';
    m.humanHands.visible = part === 'hands' && skinStyle === 'human';
    m.robotLegs.visible = part === 'legs' && skinStyle === 'robot';
    m.humanLegs.visible = part === 'legs' && skinStyle === 'human';
    m.board.visible = part === 'board';

    // Apply live 3D skin materials immediately
    applyHandsSkinToGroup(m.robotHandsRaw, handsSkin);
    applyHandsSkinToGroup(m.humanHandsRaw, handsSkin);
    applyLegsSkinToGroup(m.robotLegsRaw, legsSkin);
    applyLegsSkinToGroup(m.humanLegsRaw, legsSkin);
    applyBoardSkinToGroup(m.boardRaw, boardSkin);

    const accentHex =
      part === 'board'
        ? boardSkin.primaryHex
        : part === 'legs'
          ? legsSkin.ledHex
          : handsSkin.ledHex;
    m.boardGlowMat.color.setHex(boardSkin.primaryHex);
    m.boardGlowMat.emissive.setHex(boardSkin.primaryHex);
    m.pedestalLight.color.setHex(accentHex);
    m.pedestalRingMat.color.setHex(accentHex);
    m.pedestalOuterMat.color.setHex(accentHex);

    // Give each part an optimal hero default framing pitch & distance so full turntable ring stays framed
    const o = orbitRef.current;
    if (part === 'board') {
      o.targetPitch = 0.34;
      o.targetDistance = 3.25;
    } else if (part === 'legs') {
      o.targetPitch = 0.16;
      o.targetDistance = 3.4;
    } else {
      o.targetPitch = 0.24;
      o.targetDistance = 3.2;
    }
    o.dirty = true;
    m.renderNow();
  }, [part, skinStyle, handsSkin, legsSkin, boardSkin, autoSpin, onUserDragStart]);

  useEffect(() => {
    if (resetSignal === 0) return;
    const o = orbitRef.current;
    o.targetYaw = 0.48;
    o.targetPitch = partRef.current === 'board' ? 0.34 : partRef.current === 'legs' ? 0.16 : 0.24;
    o.targetDistance = partRef.current === 'legs' ? 3.4 : 3.22;
    o.dirty = true;
    modelsRef.current?.renderNow();
  }, [resetSignal]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const gl = renderer.getContext();
    let isSoftwareGl = false;
    try {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const rawRenderer = dbg
        ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '')
        : String(gl.getParameter(gl.RENDERER) || '');
      isSoftwareGl = /SwiftShader|llvmpipe|Software|Mesa|Microsoft Basic/i.test(rawRenderer);
    } catch {
      isSoftwareGl = false;
    }

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;

    const scene = new THREE.Scene();
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 40);

    // Four-point cyber studio lighting so chrome armor, sneakers, skin, and maple deck pop clearly from every 360° angle
    const hemi = new THREE.HemisphereLight(0xb5efff, 0x102247, 1.55);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.45);
    keyLight.position.set(3.2, 4.4, 4.4);
    scene.add(keyLight);

    const frontFill = new THREE.PointLight(0xdbeafe, 2.2, 9);
    frontFill.position.set(0, 0.35, 3.2);
    scene.add(frontFill);

    const rimLight = new THREE.DirectionalLight(0x22d3ee, 2.25);
    rimLight.position.set(-3.8, 2.2, -3.4);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xfbbf24, 1.15);
    fillLight.position.set(2.8, -0.3, -2.6);
    scene.add(fillLight);

    const pedestalLight = new THREE.PointLight(0x22d3ee, 2.6, 6.8);
    pedestalLight.position.set(0, -0.45, 0);
    scene.add(pedestalLight);

    // Turntable root rotated by user drag (full 360 deg + vertical inspection)
    const stageRoot = new THREE.Group();
    scene.add(stageRoot);

    // Holographic Cyber Pedestal fully framed inside the showcase viewport
    const pedestalGroup = new THREE.Group();
    pedestalGroup.position.set(0, -0.76, 0);

    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0x0b1730,
      metalness: 0.72,
      roughness: 0.28,
    });
    const plinthMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.08, 0.12, 12), plinthMat);
    pedestalGroup.add(plinthMesh);

    const topCapMat = new THREE.MeshStandardMaterial({
      color: 0x0e2144,
      metalness: 0.55,
      roughness: 0.2,
      emissive: 0x062c4a,
      emissiveIntensity: 0.65,
    });
    const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.88, 0.03, 24), topCapMat);
    topCap.position.y = 0.07;
    pedestalGroup.add(topCap);

    const pedestalRingMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.9,
    });
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.017, 10, 48), pedestalRingMat);
    innerRing.rotation.x = Math.PI / 2;
    innerRing.position.y = 0.085;
    pedestalGroup.add(innerRing);

    const pedestalOuterMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.45,
    });
    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.04, 0.011, 8, 48), pedestalOuterMat);
    outerRing.rotation.x = Math.PI / 2;
    outerRing.position.y = 0.04;
    pedestalGroup.add(outerRing);

    // Subtle glowing ground energy pad
    const holoDiscMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const holoDisc = new THREE.Mesh(new THREE.CircleGeometry(0.82, 32), holoDiscMat);
    holoDisc.rotation.x = -Math.PI / 2;
    holoDisc.position.y = 0.09;
    pedestalGroup.add(holoDisc);

    stageRoot.add(pedestalGroup);

    // Floating asset holder so models bob gently above the holographic turntable
    const assetHolder = new THREE.Group();
    stageRoot.add(assetHolder);

    // Build real in-game 3D models using the exact game builders
    const textures = createProceduralTextures(1);
    const assets = createSharedAssets(textures);

    // 1. Robot Hands Skin (hero showcase pose)
    const robotArmsRig = buildRobotArmsGroup(assets);
    robotArmsRig.leftShoulder.rotation.set(0.24, 0.16, -0.14);
    robotArmsRig.rightShoulder.rotation.set(0.18, -0.16, 0.14);
    robotArmsRig.leftForearm.rotation.set(0.35, 0.12, 0.08);
    robotArmsRig.rightForearm.rotation.set(0.28, -0.12, -0.08);
    const robotHands = normalizeModelToStage(robotArmsRig.group, 1.65, 0.16, 0.16, Math.PI, 0);

    // 2. Human Hands Skin (hero showcase pose)
    const humanArmsRig = buildPlayerArmsGroup(assets);
    humanArmsRig.leftShoulder.rotation.set(0.24, 0.16, -0.14);
    humanArmsRig.rightShoulder.rotation.set(0.18, -0.16, 0.14);
    humanArmsRig.leftForearm.rotation.set(0.35, 0.12, 0.08);
    humanArmsRig.rightForearm.rotation.set(0.28, -0.12, -0.08);
    const humanHands = normalizeModelToStage(humanArmsRig.group, 1.65, 0.16, 0.16, Math.PI, 0);

    // 3. Robot Legs Skin (rotated upright so player sees full boots, shins, knees & thighs 360°)
    const robotLegsRig = buildRobotLegsGroup(assets);
    robotLegsRig.leftHip.rotation.x = 0.08;
    robotLegsRig.rightHip.rotation.x = -0.08;
    robotLegsRig.leftKnee.rotation.x = -0.12;
    robotLegsRig.rightKnee.rotation.x = -0.18;
    const robotLegs = normalizeModelToStage(robotLegsRig.group, 1.56, 0.12, -Math.PI / 2, 0, 0);

    // 4. Human Legs Skin (rotated upright with athletic runner sneakers)
    const humanLegsRig = buildHumanLegsGroup(assets);
    humanLegsRig.leftHip.rotation.x = 0.08;
    humanLegsRig.rightHip.rotation.x = -0.08;
    humanLegsRig.leftKnee.rotation.x = -0.12;
    humanLegsRig.rightKnee.rotation.x = -0.18;
    const humanLegs = normalizeModelToStage(humanLegsRig.group, 1.56, 0.12, -Math.PI / 2, 0, 0);

    // 5. Cyber Hoverboard (full deck, footpads, underside repulsors & twin rear thrusters)
    const activeBoard = boardSkinRef.current;
    const boardBuilt = buildPlayerHoverboardGroup({
      id: 'cyan_pulse',
      name: activeBoard.name,
      tagline: activeBoard.tagline,
      price: activeBoard.cost,
      primaryHex: activeBoard.primaryHex,
      secondaryHex: activeBoard.secondaryHex,
      cssColor: activeBoard.cssColor,
      cssGlow: activeBoard.cssGlow,
    });
    const board = normalizeModelToStage(boardBuilt.group, 1.72, 0.12, 0.16, Math.PI * 0.22, 0.06);

    assetHolder.add(robotHands, humanHands, robotLegs, humanLegs, board);

    const syncVisibility = () => {
      const p = partRef.current;
      const s = skinStyleRef.current;
      robotHands.visible = p === 'hands' && s === 'robot';
      humanHands.visible = p === 'hands' && s === 'human';
      robotLegs.visible = p === 'legs' && s === 'robot';
      humanLegs.visible = p === 'legs' && s === 'human';
      board.visible = p === 'board';

      applyHandsSkinToGroup(robotArmsRig.group, handsSkinRef.current);
      applyHandsSkinToGroup(humanArmsRig.group, handsSkinRef.current);
      applyLegsSkinToGroup(robotLegsRig.group, legsSkinRef.current);
      applyLegsSkinToGroup(humanLegsRig.group, legsSkinRef.current);
      applyBoardSkinToGroup(boardBuilt.group, boardSkinRef.current);

      const accentHex =
        p === 'board'
          ? boardSkinRef.current.primaryHex
          : p === 'legs'
            ? legsSkinRef.current.ledHex
            : handsSkinRef.current.ledHex;
      boardBuilt.glowMat.color.setHex(boardSkinRef.current.primaryHex);
      boardBuilt.glowMat.emissive.setHex(boardSkinRef.current.primaryHex);
      pedestalLight.color.setHex(accentHex);
      pedestalRingMat.color.setHex(accentHex);
      pedestalOuterMat.color.setHex(accentHex);
    };
    syncVisibility();

    const resize = () => {
      if (!renderer || !container) return;
      const rect = container.getBoundingClientRect();
      const w = Math.max(220, Math.round(rect.width));
      const h = Math.max(200, Math.round(rect.height));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      orbitRef.current.dirty = true;
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let lastDrawTime = 0;
    let elapsed = 0;

    const renderFrame = (now: number, force = false) => {
      if (disposed || !renderer) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      const o = orbitRef.current;
      if (autoSpinRef.current && !o.dragging) {
        o.targetYaw += dt * 0.62;
        o.dirty = true;
      }

      const damping = 1 - Math.exp(-12 * dt);
      const prevYaw = o.yaw;
      const prevPitch = o.pitch;
      const prevDist = o.distance;

      o.yaw += (o.targetYaw - o.yaw) * damping;
      o.pitch += (o.targetPitch - o.pitch) * damping;
      o.distance += (o.targetDistance - o.distance) * damping;

      const stillMoving =
        Math.abs(o.targetYaw - o.yaw) > 0.0015 ||
        Math.abs(o.targetPitch - o.pitch) > 0.0015 ||
        Math.abs(o.targetDistance - o.distance) > 0.002 ||
        Math.abs(o.yaw - prevYaw) > 0.0005 ||
        Math.abs(o.pitch - prevPitch) > 0.0005 ||
        Math.abs(o.distance - prevDist) > 0.0005;

      // Throttle idle frames on software WebGL so browser tests stay snappy
      const minIntervalMs = isSoftwareGl ? (o.dragging ? 24 : 75) : 0;
      const shouldDraw =
        force ||
        o.dirty ||
        stillMoving ||
        (!isSoftwareGl && now - lastDrawTime >= 16) ||
        (isSoftwareGl && autoSpinRef.current && now - lastDrawTime >= minIntervalMs);

      if (shouldDraw && (force || now - lastDrawTime >= minIntervalMs)) {
        lastDrawTime = now;
        o.dirty = false;

        // Rotate the showcased model full 360° smoothly while keeping the camera framed
        assetHolder.rotation.y = o.yaw;
        assetHolder.position.y = Math.sin(elapsed * 2.1) * 0.045;
        outerRing.rotation.z = elapsed * 0.35;

        // Vertical orbit camera elevation so user can inspect top AND underside of board/hands/legs
        const camY = Math.sin(o.pitch) * o.distance + 0.06;
        const camZ = Math.cos(o.pitch) * o.distance;
        camera.position.set(0, camY, camZ);
        camera.lookAt(0, -0.04, 0);

        renderer.render(scene, camera);

        const deg = Math.round((((o.yaw * 180) / Math.PI) % 360 + 360) % 360);
        if (Math.abs(deg - lastReadoutRef.current) >= 4) {
          lastReadoutRef.current = deg;
          setYawReadout(deg);
        }
      }
    };

    const tick = (now: number) => {
      if (disposed) return;
      renderFrame(now, false);
      rafId = requestAnimationFrame(tick);
    };

    modelsRef.current = {
      robotHands,
      humanHands,
      robotLegs,
      humanLegs,
      board,
      robotHandsRaw: robotArmsRig.group,
      humanHandsRaw: humanArmsRig.group,
      robotLegsRaw: robotLegsRig.group,
      humanLegsRaw: humanLegsRig.group,
      boardRaw: boardBuilt.group,
      boardGlowMat: boardBuilt.glowMat,
      pedestalLight,
      pedestalRingMat,
      pedestalOuterMat,
      renderNow: () => renderFrame(performance.now(), true),
    };

    renderFrame(performance.now(), true);
    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      modelsRef.current = null;
      disposeObject3D(scene);
      envTarget.dispose();
      Object.values(textures).forEach((val) => {
        if (Array.isArray(val)) {
          val.forEach((t) => t.dispose());
        } else if (val && typeof val.dispose === 'function') {
          val.dispose();
        }
      });
      renderer?.dispose();
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const o = orbitRef.current;
    o.dragging = true;
    o.pointerId = e.pointerId;
    o.lastX = e.clientX;
    o.lastY = e.clientY;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore on synthetic events
    }
    onUserDragStartRef.current?.();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const o = orbitRef.current;
    if (!o.dragging || o.pointerId !== e.pointerId) return;
    const dx = e.clientX - o.lastX;
    const dy = e.clientY - o.lastY;
    o.lastX = e.clientX;
    o.lastY = e.clientY;

    // Full unbounded 360° horizontal spin + wide vertical inspection pitch (-1.15 .. +1.15 rad)
    o.targetYaw += dx * 0.0135;
    o.targetPitch = Math.max(-1.15, Math.min(1.15, o.targetPitch + dy * 0.0105));
    o.dirty = true;
    modelsRef.current?.renderNow();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const o = orbitRef.current;
    if (o.pointerId === e.pointerId) {
      o.dragging = false;
      o.pointerId = -1;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const o = orbitRef.current;
    o.targetDistance = Math.max(2.05, Math.min(4.2, o.targetDistance + e.deltaY * 0.0018));
    o.dirty = true;
    modelsRef.current?.renderNow();
  };

  return (
    <div
      ref={containerRef}
      data-testid="shop-3d-stage"
      data-part={part}
      data-skin-style={skinStyle}
      data-skin-id={part === 'hands' ? handsSkin.id : part === 'legs' ? legsSkin.id : boardSkin.id}
      data-yaw-deg={yawReadout}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onWheel={handleWheel}
      className="relative w-full h-full touch-none select-none cursor-grab active:cursor-grabbing"
    >
      <canvas
        ref={canvasRef}
        data-testid="shop-3d-canvas"
        aria-label={`Interactive 360 degree 3D model preview of ${part}`}
        className="block w-full h-full"
      />
    </div>
  );
}
