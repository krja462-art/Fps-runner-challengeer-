import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  buildLobbyCyberGarage,
  type HeroOutfitPreset,
  type LobbyCyberGarageRig,
  type LobbyStageMode,
} from '../game/lobbyHeroRig';

interface LobbyCyberGarage3DProps {
  /** Optional external Blender/Unreal rigged GLB/GLTF hero URL to swap onto the pedestal. */
  heroGlbUrl?: string;
  /** Lobby backdrop stage ('daylight' outdoor city or 'cyber' neon garage). */
  stageMode?: LobbyStageMode;
  /** Hero tactical outfit preset. */
  outfitPreset?: HeroOutfitPreset;
  /** Dynamic accent color synced with equipped avatar/frame. */
  accentHex?: number;
  /** Optional slow 360-degree turntable auto-rotation. */
  autoSpin?: boolean;
  /** External pointer drag rotation offset handler. */
  onManualRotateChange?: (hasDragged: boolean) => void;
}

/** Probe WebGL renderer string to pace software rasterizers cleanly without altering visuals. */
function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return false;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : '';
    const lose = gl.getExtension('WEBGL_lose_context');
    lose?.loseContext();
    return /SwiftShader|llvmpipe|Software|WARP/i.test(name);
  } catch {
    return false;
  }
}

/**
 * Real-time interactive Three.js Cyberpunk Gaming Garage Lobby Stage.
 * Renders ONE rigged adult male human hero centered on a glowing circular neon platform
 * with an animated cyber city skyline, cruising RGM airship, and hover vehicles.
 * Disposes completely when entering gameplay so the FPS camera & gameplay stay untouched.
 */
export function LobbyCyberGarage3D({
  heroGlbUrl,
  stageMode = 'daylight',
  outfitPreset = 'tactical',
  accentHex = 0x00e5ff,
  autoSpin = false,
  onManualRotateChange,
}: LobbyCyberGarage3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const autoSpinRef = useRef(autoSpin);
  const accentRef = useRef(accentHex);
  const outfitRef = useRef<HeroOutfitPreset>(outfitPreset);
  const stageRef = useRef<LobbyCyberGarageRig | null>(null);
  const manualYawRef = useRef(0);
  const draggingRef = useRef(false);
  const lastXRef = useRef(0);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    autoSpinRef.current = autoSpin;
  }, [autoSpin]);

  useEffect(() => {
    accentRef.current = accentHex;
    stageRef.current?.heroRig.setAccentColor(accentHex);
  }, [accentHex]);

  useEffect(() => {
    outfitRef.current = outfitPreset;
    stageRef.current?.heroRig.setOutfitPreset(outfitPreset);
  }, [outfitPreset]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isMobile =
      typeof navigator !== 'undefined' &&
      /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
    const isSoftwareGl = detectSoftwareWebGL();
    const useShadows = !isMobile && !isSoftwareGl;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isMobile && !isSoftwareGl,
        powerPreference: isMobile ? 'default' : 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = Math.max(1, container.clientWidth || window.innerWidth);
    const height = Math.max(1, container.clientHeight || window.innerHeight);
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2),
    );
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
    renderer.shadowMap.enabled = useShadows;
    if (useShadows) {
      renderer.shadowMap.type = THREE.PCFShadowMap;
    }
    container.appendChild(renderer.domElement);

    const isDaylight = stageMode === 'daylight';
    renderer.toneMappingExposure = isDaylight ? 1.04 : 1.08;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(isDaylight ? 0x87bceb : 0x0c1d44);
    scene.fog = new THREE.FogExp2(isDaylight ? 0xc4dff5 : 0x132b5e, isDaylight ? 0.012 : 0.02);

    // Subtle IBL environment so materials catch natural highlights without glossy chrome wash
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    pmremGenerator.compileEquirectangularShader();
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.28;
    roomEnv.dispose();

    // Full-body hero framing from head to sneakers with room for circular platform & city skyline
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 80);
    const updateCameraForAspect = (w: number, h: number) => {
      const aspect = w / Math.max(1, h);
      camera.aspect = aspect;
      // Pull back & aim slightly lower on narrow mobile portrait so sneakers sit cleanly above bottom dock
      if (aspect < 0.75) {
        camera.position.set(0, 1.48, 6.25);
        camera.lookAt(0, 0.68, 0);
      } else if (aspect < 1.1) {
        camera.position.set(0, 1.38, 5.0);
        camera.lookAt(0, 0.84, 0);
      } else {
        camera.position.set(0, 1.32, 4.12);
        camera.lookAt(0, 0.94, 0);
      }
      camera.updateProjectionMatrix();
    };
    updateCameraForAspect(width, height);

    const hemi = isDaylight
      ? new THREE.HemisphereLight(0xb8dcf8, 0x6b6f5c, 1.05)
      : new THREE.HemisphereLight(0xb8dcff, 0x16223e, 0.85);
    scene.add(hemi);

    const faceKey = new THREE.DirectionalLight(isDaylight ? 0xfff4df : 0xfff4e6, isDaylight ? 1.95 : 1.85);
    faceKey.position.set(isDaylight ? 2.6 : 1.9, isDaylight ? 4.4 : 3.3, isDaylight ? 3.8 : 4.1);
    if (useShadows) {
      faceKey.castShadow = true;
      faceKey.shadow.mapSize.set(1024, 1024);
      faceKey.shadow.camera.near = 0.5;
      faceKey.shadow.camera.far = 14;
      faceKey.shadow.camera.left = -2.2;
      faceKey.shadow.camera.right = 2.2;
      faceKey.shadow.camera.top = 2.8;
      faceKey.shadow.camera.bottom = -0.6;
      faceKey.shadow.bias = -0.0004;
      faceKey.shadow.normalBias = 0.02;
    }
    scene.add(faceKey);

    const softFrontFill = new THREE.DirectionalLight(
      isDaylight ? 0xd2e7fb : 0xd4e8ff,
      isDaylight ? 0.48 : 0.62,
    );
    softFrontFill.position.set(-2.1, 1.85, 3.2);
    scene.add(softFrontFill);

    if (isDaylight) {
      const sunRim = new THREE.DirectionalLight(0xfff1d6, 0.45);
      sunRim.position.set(-2.8, 2.8, -2.6);
      scene.add(sunRim);
    } else {
      const cyanRim = new THREE.DirectionalLight(0x00e5ff, 1.75);
      cyanRim.position.set(-3.1, 2.5, -2.4);
      scene.add(cyanRim);

      const purpleFill = new THREE.DirectionalLight(0xa855f7, 1.25);
      purpleFill.position.set(3.4, 1.8, -2.8);
      scene.add(purpleFill);

      const pedestalBounce = new THREE.PointLight(0x00e5ff, 2.2, 5.8, 1.45);
      pedestalBounce.position.set(0, 0.34, 0.72);
      scene.add(pedestalBounce);
    }

    const stage = buildLobbyCyberGarage(isMobile || isSoftwareGl, stageMode);
    stage.heroRig.setAccentColor(accentRef.current);
    stage.heroRig.setOutfitPreset(outfitRef.current);
    scene.add(stage.group);
    stageRef.current = stage;

    // Optional external GLB/GLTF rigged character swap-in (Unreal/Blender asset pipeline)
    let glbMixer: THREE.AnimationMixer | null = null;
    let loadedGlbRoot: THREE.Group | null = null;
    if (heroGlbUrl) {
      const loader = new GLTFLoader();
      loader.load(
        heroGlbUrl,
        (gltf) => {
          if (disposed) return;
          stage.heroRig.group.visible = false;
          loadedGlbRoot = gltf.scene;
          loadedGlbRoot.traverse((obj) => {
            if (obj instanceof THREE.Mesh) {
              obj.castShadow = !isMobile;
              obj.receiveShadow = true;
            }
          });
          stage.turntableGroup.add(loadedGlbRoot);
          if (gltf.animations.length > 0) {
            glbMixer = new THREE.AnimationMixer(loadedGlbRoot);
            glbMixer.clipAction(gltf.animations[0]).play();
          }
        },
        undefined,
        () => {
          // Keep procedural rigged 3D hero visible seamlessly if optional external GLB is missing
          stage.heroRig.group.visible = true;
        },
      );
    }

    const onResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth || window.innerWidth);
      const h = Math.max(1, container.clientHeight || window.innerHeight);
      renderer.setSize(w, h);
      updateCameraForAspect(w, h);
    };
    window.addEventListener('resize', onResize);

    // Smooth interactive drag-to-spin 360-degree showcase controls
    const onPointerDown = (e: PointerEvent) => {
      draggingRef.current = true;
      lastXRef.current = e.clientX;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      const dx = e.clientX - lastXRef.current;
      lastXRef.current = e.clientX;
      manualYawRef.current += dx * 0.011;
      onManualRotateChange?.(true);
    };
    const onPointerUp = () => {
      draggingRef.current = false;
    };
    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    let rafId = 0;
    let paceTimerId = 0;
    let disposed = false;
    let lastTime = performance.now();
    const startTime = lastTime;

    const animate = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
      lastTime = now;
      const elapsed = (now - startTime) * 0.001;

      stage.update(dt, elapsed, autoSpinRef.current, manualYawRef.current);
      if (glbMixer) glbMixer.update(dt);
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        paceTimerId = window.setTimeout(() => {
          if (!disposed) rafId = requestAnimationFrame(animate);
        }, 48);
      } else {
        rafId = requestAnimationFrame(animate);
      }
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      if (paceTimerId) window.clearTimeout(paceTimerId);
      window.removeEventListener('resize', onResize);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      if (glbMixer) glbMixer.stopAllAction();
      if (loadedGlbRoot) stage.turntableGroup.remove(loadedGlbRoot);
      stage.dispose();
      stageRef.current = null;
      scene.environment = null;
      envTarget.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
      if (dom.parentNode === container) container.removeChild(dom);
    };
  }, [heroGlbUrl, stageMode]);

  if (webglFailed) {
    return (
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 bg-[radial-gradient(ellipse_at_center,#102b5c_0%,#061024_62%,#030812_100%)]"
      />
    );
  }

  return (
    <div
      ref={containerRef}
      data-testid="lobby-3d-garage"
      aria-label="Interactive 3D Character Showcase"
      className="fixed inset-0 z-0 cursor-grab active:cursor-grabbing touch-pan-y select-none"
    />
  );
}
