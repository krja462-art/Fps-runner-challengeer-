import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  buildAetherEmberParticles,
  buildAetherSunsetSkyDome,
  computeAetherLobbyCameraPose,
  loadAetherLobbyGlb,
  type AetherLobbyRig,
} from '../game/aetherLobbyLoader';

interface AetherLobby3DProps {
  /** Optional override URL for a custom lobby GLB. */
  lobbyGlbUrl?: string;
}

function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const name = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|WARP|Basic Render/i.test(name);
  } catch {
    return true;
  }
}

/**
 * Full-screen interactive 3D Aether Arena Lobby powered by the user's
 * full-size aether-arena-lobby.glb model. Supports smooth pointer-drag orbit,
 * golden-hour lighting & sunset sky dome, rising embers, and complete cleanup
 * when leaving the lobby.
 */
export function AetherLobby3D({ lobbyGlbUrl }: AetherLobby3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const manualYawTargetRef = useRef(0);
  const manualYawCurrentRef = useRef(0);
  const draggingRef = useRef(false);
  const lastXRef = useRef(0);
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [loadPct, setLoadPct] = useState(0);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isMobile =
      typeof navigator !== 'undefined' &&
      /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
    const isSoftwareGl = detectSoftwareWebGL();
    const useShadows = !isMobile && !isSoftwareGl;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: isMobile ? 'default' : 'high-performance',
        alpha: false,
      });
    } catch {
      setLoadState('error');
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
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = useShadows;
    if (useShadows) {
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#271c3d');
    // Light, warm horizon haze only for the distant 500m skyline silhouette.
    scene.fog = new THREE.FogExp2('#6a394f', 0.00085);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const skyDome = buildAetherSunsetSkyDome();
    scene.add(skyDome.mesh);

    const embers = buildAetherEmberParticles(68);
    scene.add(embers.points);

    // Balanced warm sunset key + cool twilight sky/ground fill + crisp rim separation.
    const hemiLight = new THREE.HemisphereLight('#c892c9', '#3b2421', 0.95);
    scene.add(hemiLight);

    const keySun = new THREE.DirectionalLight('#ffb067', 1.65);
    keySun.position.set(18, 16, -24);
    if (useShadows) {
      keySun.castShadow = true;
      keySun.shadow.mapSize.set(1024, 1024);
      keySun.shadow.camera.left = -16;
      keySun.shadow.camera.right = 16;
      keySun.shadow.camera.top = 16;
      keySun.shadow.camera.bottom = -16;
      keySun.shadow.camera.near = 4;
      keySun.shadow.camera.far = 65;
      keySun.shadow.bias = -0.0005;
      keySun.shadow.normalBias = 0.025;
    }
    scene.add(keySun);

    const rimFill = new THREE.DirectionalLight('#8cb8ff', 0.68);
    rimFill.position.set(-18, 9, 20);
    scene.add(rimFill);

    const aspect = width / height;
    const initialPose = computeAetherLobbyCameraPose(0, 0, aspect);
    const camera = new THREE.PerspectiveCamera(initialPose.fov, aspect, 0.25, 1600);
    camera.position.set(initialPose.position.x, initialPose.position.y, initialPose.position.z);
    camera.lookAt(initialPose.target.x, initialPose.target.y, initialPose.target.z);

    let disposed = false;
    let rig: AetherLobbyRig | null = null;
    let frameId = 0;
    let lastTimeMs = performance.now();
    let elapsedSec = 0;

    setLoadState('loading');
    setLoadPct(0);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    loadAetherLobbyGlb({
      customUrl: lobbyGlbUrl,
      maxAnisotropy,
      enableShadows: useShadows,
      onProgress: (ratio) => {
        if (!disposed) {
          setLoadPct(Math.round(ratio * 100));
        }
      },
    })
      .then((loaded) => {
        if (disposed) {
          loaded.dispose();
          return;
        }
        rig = loaded;
        scene.add(loaded.root);
        console.info(
          `[AetherLobbyGLB] aether-arena-lobby.glb active (embedded lights: ${loaded.embeddedLightCount}).`,
        );
        setLoadPct(100);
        setLoadState('ready');
      })
      .catch((err) => {
        if (disposed) return;
        console.error('[AetherLobbyGLB] Failed to load lobby model:', err);
        setLoadState('error');
      });

    const handleResize = () => {
      if (disposed || !container) return;
      const w = Math.max(1, container.clientWidth || window.innerWidth);
      const h = Math.max(1, container.clientHeight || window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const hasFence = typeof gl.fenceSync === 'function';
      if (!hasFence) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const nowMs = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastTimeMs) / 1000));
      lastTimeMs = nowMs;
      elapsedSec += dt;

      manualYawCurrentRef.current = THREE.MathUtils.damp(
        manualYawCurrentRef.current,
        manualYawTargetRef.current,
        6.5,
        dt,
      );

      const pose = computeAetherLobbyCameraPose(
        elapsedSec,
        manualYawCurrentRef.current,
        camera.aspect,
      );
      if (Math.abs(camera.fov - pose.fov) > 0.05) {
        camera.fov = pose.fov;
        camera.updateProjectionMatrix();
      }
      camera.position.set(pose.position.x, pose.position.y, pose.position.z);
      camera.lookAt(pose.target.x, pose.target.y, pose.target.z);

      embers.update(dt);
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      afterDraw(tick);
    } else {
      frameId = window.requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      rig?.dispose();
      skyDome.dispose();
      embers.dispose();
      envTarget.texture.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [lobbyGlbUrl]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    lastXRef.current = e.clientX;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - lastXRef.current;
    lastXRef.current = e.clientX;
    manualYawTargetRef.current -= dx * 0.0055;
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  return (
    <div
      data-testid="aether-lobby-3d"
      className="fixed inset-0 z-0 overflow-hidden bg-gradient-to-b from-[#191738] via-[#4a2d5c] to-[#221734] touch-none cursor-grab active:cursor-grabbing"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onPointerLeave={endDrag}
    >
      <div ref={mountRef} className="w-full h-full" />

      {loadState === 'loading' && (
        <div
          aria-live="polite"
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[5] pointer-events-none flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-[#120e24]/85 border border-amber-300/40 text-amber-100 text-[11px] font-bold tracking-wider uppercase"
        >
          <span>Loading 3D Arena</span>
          <span className="tabular-nums text-amber-300">{loadPct}%</span>
        </div>
      )}

      {loadState === 'error' && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[5] pointer-events-none px-4 py-1.5 rounded-full bg-[#2a1218]/90 border border-rose-400/50 text-rose-100 text-[11px] font-bold">
          Arena model unavailable — check connection
        </div>
      )}
    </div>
  );
}
