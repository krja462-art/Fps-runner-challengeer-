import * as THREE from 'three';

/**
 * AAA Procedural Skeletal-Rigged 3D Male Hero Character + Futuristic Cyberpunk Gaming Garage.
 *
 * - Strictly for the Main Lobby showcase (never alters the first-person FPS gameplay camera).
 * - Built with a real 15-bone THREE.Bone hierarchy + THREE.Skeleton so breathing, blinking,
 *   head motion, and confident hero pose run smoothly at 60 FPS on Android & desktop.
 * - Includes an optional GLB/GLTF loader hook in LobbyCyberGarage3D so external
 *   Blender/Unreal rigged character assets can plug straight onto the display pedestal.
 */

export interface HeroRigBones {
  hips: THREE.Bone;
  spine: THREE.Bone;
  chest: THREE.Bone;
  neck: THREE.Bone;
  head: THREE.Bone;
  leftShoulder: THREE.Bone;
  leftUpperArm: THREE.Bone;
  leftForeArm: THREE.Bone;
  rightShoulder: THREE.Bone;
  rightUpperArm: THREE.Bone;
  rightForeArm: THREE.Bone;
  leftThigh: THREE.Bone;
  leftShin: THREE.Bone;
  rightThigh: THREE.Bone;
  rightShin: THREE.Bone;
  leftEyelid: THREE.Object3D;
  rightEyelid: THREE.Object3D;
}

export type LobbyStageMode = 'daylight' | 'cyber';
export type HeroOutfitPreset = 'tactical' | 'desert' | 'stealth' | 'cyber';

export interface LobbyHeroRig {
  group: THREE.Group;
  bones: HeroRigBones;
  skeleton: THREE.Skeleton;
  setAccentColor: (hex: number) => void;
  setOutfitPreset: (preset: HeroOutfitPreset) => void;
  update: (dt: number, timeSec: number) => void;
  dispose: () => void;
}

export interface LobbyCyberGarageRig {
  group: THREE.Group;
  heroRig: LobbyHeroRig;
  turntableGroup: THREE.Group;
  update: (dt: number, timeSec: number, autoSpin: boolean, manualYaw: number) => void;
  dispose: () => void;
}

export interface HeroIdlePoseSample {
  breathOffset: number;
  chestPitch: number;
  headYaw: number;
  headPitch: number;
  eyelidClose: number;
  shoulderLift: number;
  armSway: number;
}

/** Pure deterministic animation sampler (unit-testable under node:test). */
export function sampleHeroIdlePose(timeSec: number): HeroIdlePoseSample {
  const breathWave = Math.sin(timeSec * 1.45);
  const breathOffset = (breathWave * 0.5 + 0.5) * 0.014;
  const chestPitch = -breathWave * 0.02;
  const headYaw = Math.sin(timeSec * 0.42) * 0.13 + Math.sin(timeSec * 0.19) * 0.04;
  const headPitch = Math.sin(timeSec * 0.58 + 0.8) * 0.028 - 0.02;

  // Natural periodic blink (~3.6s cycle, crisp 0.18s blink)
  const blinkCycle = ((timeSec % 3.6) + 3.6) % 3.6;
  let eyelidClose = 0;
  if (blinkCycle > 3.24 && blinkCycle < 3.42) {
    const p = (blinkCycle - 3.24) / 0.18;
    eyelidClose = Math.sin(p * Math.PI);
  }
  const shoulderLift = breathWave * 0.008;
  const armSway = Math.sin(timeSec * 0.92) * 0.016;

  return {
    breathOffset,
    chestPitch,
    headYaw,
    headPitch,
    eyelidClose,
    shoulderLift,
    armSway,
  };
}

function makeCanvas(w: number, h: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  return { canvas, ctx };
}

function makePlaceholderTex(hex: number, srgb = true): THREE.DataTexture {
  const data = new Uint8Array([(hex >> 16) & 255, (hex >> 8) & 255, hex & 255, 255]);
  const tex = new THREE.DataTexture(data, 1, 1);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeSeededRand(seed: number): () => number {
  let s = (Math.abs(Math.floor(seed)) * 2654435761) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function finalizeTex(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1, srgb = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = repeatX > 1 || repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatX > 1 || repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** High-resolution clean warm skin texture (no blotches or harsh seams). */
function createSkinTexture(): { map: THREE.Texture; bump: THREE.Texture } {
  const c = makeCanvas(256, 256);
  if (!c) {
    return { map: makePlaceholderTex(0xdca988), bump: makePlaceholderTex(0x808080, false) };
  }
  const { ctx, canvas } = c;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#e3b293');
  grad.addColorStop(0.55, '#d8a17f');
  grad.addColorStop(1, '#c48d6c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const rand = makeSeededRand(77);
  for (let i = 0; i < 65; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(205,130,104,0.035)' : 'rgba(255,224,202,0.04)';
    ctx.beginPath();
    ctx.arc(rand() * 256, rand() * 256, 12 + rand() * 24, 0, Math.PI * 2);
    ctx.fill();
  }

  const bCanvas = makeCanvas(128, 128);
  if (bCanvas) {
    bCanvas.ctx.fillStyle = '#808080';
    bCanvas.ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 600; i++) {
      const v = 118 + Math.floor(rand() * 20);
      bCanvas.ctx.fillStyle = `rgb(${v},${v},${v})`;
      bCanvas.ctx.fillRect(rand() * 128, rand() * 128, 1.5, 1.5);
    }
  }
  return {
    map: finalizeTex(canvas, 1, 1, true),
    bump: bCanvas ? finalizeTex(bCanvas.canvas, 2, 2, false) : makePlaceholderTex(0x808080, false),
  };
}

/** Smooth painted male face details overlaid directly on the anatomical head UVs. */
function createFaceDetailTexture(): THREE.Texture {
  const c = makeCanvas(512, 512);
  if (!c) return makePlaceholderTex(0xdca988);
  const { ctx, canvas } = c;

  // Clean natural warm skin base
  const bg = ctx.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, '#e3b497');
  bg.addColorStop(0.5, '#dba483');
  bg.addColorStop(1, '#c38b6b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle cheekbone & forehead highlights
  const cx = 256; // Sphere front UV faces +Z when rotated -PI/2 on Y
  const hl = ctx.createRadialGradient(cx, 200, 12, cx, 210, 110);
  hl.addColorStop(0, 'rgba(255,232,212,0.28)');
  hl.addColorStop(1, 'rgba(255,232,212,0)');
  ctx.fillStyle = hl;
  ctx.fillRect(0, 0, 512, 512);

  // Natural light cheek warmth
  for (const side of [-1, 1] as const) {
    const blush = ctx.createRadialGradient(cx + side * 42, 275, 4, cx + side * 42, 275, 34);
    blush.addColorStop(0, 'rgba(198,108,92,0.2)');
    blush.addColorStop(1, 'rgba(198,108,92,0)');
    ctx.fillStyle = blush;
    ctx.fillRect(cx + side * 42 - 40, 235, 80, 80);
  }

  // Subtle athletic masculine jaw stubble
  const stubble = ctx.createRadialGradient(cx, 355, 18, cx, 365, 88);
  stubble.addColorStop(0, 'rgba(42,32,28,0.24)');
  stubble.addColorStop(0.65, 'rgba(42,32,28,0.12)');
  stubble.addColorStop(1, 'rgba(42,32,28,0)');
  ctx.fillStyle = stubble;
  ctx.beginPath();
  ctx.ellipse(cx, 358, 76, 60, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soft nose bridge contour shading
  const noseShade = ctx.createLinearGradient(cx - 18, 0, cx + 18, 0);
  noseShade.addColorStop(0, 'rgba(128,74,54,0.18)');
  noseShade.addColorStop(0.45, 'rgba(255,230,210,0.22)');
  noseShade.addColorStop(0.55, 'rgba(255,230,210,0.22)');
  noseShade.addColorStop(1, 'rgba(128,74,54,0.18)');
  ctx.fillStyle = noseShade;
  ctx.fillRect(cx - 18, 224, 36, 72);

  // Subtle under-nose & philtrum shadow
  ctx.fillStyle = 'rgba(115,66,48,0.26)';
  ctx.beginPath();
  ctx.ellipse(cx, 300, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Defined confident masculine eyebrows with tapered hair strokes
  ctx.fillStyle = '#181312';
  for (const side of [-1, 1] as const) {
    ctx.beginPath();
    ctx.moveTo(cx + side * 12, 213);
    ctx.quadraticCurveTo(cx + side * 34, 200, cx + side * 59, 210);
    ctx.lineTo(cx + side * 57, 220);
    ctx.quadraticCurveTo(cx + side * 34, 211, cx + side * 13, 221);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,14,12,0.55)';
    ctx.lineWidth = 1.4;
    for (let h = 0; h < 12; h++) {
      const t = h / 11;
      const hx = cx + side * (14 + t * 42);
      const hy = 214 - Math.sin(t * Math.PI) * 5;
      ctx.beginPath();
      ctx.moveTo(hx, hy + 5);
      ctx.lineTo(hx + side * 4, hy - 3);
      ctx.stroke();
    }
  }

  // Natural upper eye-socket shading, defined upper lashline & temple hairline contour
  for (const side of [-1, 1] as const) {
    const sock = ctx.createRadialGradient(cx + side * 34, 236, 5, cx + side * 34, 238, 28);
    sock.addColorStop(0, 'rgba(92,54,40,0.3)');
    sock.addColorStop(1, 'rgba(92,54,40,0)');
    ctx.fillStyle = sock;
    ctx.fillRect(cx + side * 34 - 30, 208, 60, 58);

    // Subtle crisp dark lashline under brow so eyes pop behind visor lens
    ctx.strokeStyle = 'rgba(24,16,14,0.68)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(cx + side * 18, 241);
    ctx.quadraticCurveTo(cx + side * 34, 231, cx + side * 50, 240);
    ctx.stroke();

    // Subtle cheekbone contour hollow
    const contour = ctx.createRadialGradient(cx + side * 66, 308, 6, cx + side * 66, 308, 38);
    contour.addColorStop(0, 'rgba(110,68,50,0.18)');
    contour.addColorStop(1, 'rgba(110,68,50,0)');
    ctx.fillStyle = contour;
    ctx.fillRect(cx + side * 66 - 40, 268, 80, 80);
  }

  // Defined philtrum groove + subtle forehead hairline fade
  ctx.fillStyle = 'rgba(128,74,54,0.14)';
  ctx.fillRect(cx - 5, 305, 10, 20);
  const hairline = ctx.createLinearGradient(0, 128, 0, 178);
  hairline.addColorStop(0, 'rgba(22,19,22,0.58)');
  hairline.addColorStop(1, 'rgba(22,19,22,0)');
  ctx.fillStyle = hairline;
  ctx.fillRect(cx - 95, 128, 190, 52);

  // Clean natural calm lips with soft lower-lip sheen
  const lipGrad = ctx.createLinearGradient(0, 326, 0, 344);
  lipGrad.addColorStop(0, '#96584b');
  lipGrad.addColorStop(0.48, '#5f322c');
  lipGrad.addColorStop(1, '#bd7b6c');
  ctx.fillStyle = lipGrad;
  ctx.beginPath();
  ctx.moveTo(cx - 27, 333);
  ctx.quadraticCurveTo(cx - 8, 323, cx, 327);
  ctx.quadraticCurveTo(cx + 8, 323, cx + 27, 333);
  ctx.quadraticCurveTo(cx, 348, cx - 27, 333);
  ctx.fill();
  ctx.strokeStyle = 'rgba(54,26,22,0.52)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(cx - 25, 333);
  ctx.quadraticCurveTo(cx, 336, cx + 25, 333);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,222,210,0.22)';
  ctx.beginPath();
  ctx.ellipse(cx, 340, 10, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  return finalizeTex(canvas, 1, 1, true);
}

function createEyeTexture(): THREE.Texture {
  const c = makeCanvas(128, 128);
  if (!c) return makePlaceholderTex(0x3a6a8c);
  const { ctx, canvas } = c;
  ctx.fillStyle = '#f5f2ee';
  ctx.fillRect(0, 0, 128, 128);
  const sclGrad = ctx.createRadialGradient(64, 64, 24, 64, 64, 64);
  sclGrad.addColorStop(0, 'rgba(255,255,255,0)');
  sclGrad.addColorStop(1, 'rgba(155,140,136,0.38)');
  ctx.fillStyle = sclGrad;
  ctx.fillRect(0, 0, 128, 128);
  const iris = ctx.createRadialGradient(64, 64, 4, 64, 64, 28);
  iris.addColorStop(0, '#090f16');
  iris.addColorStop(0.32, '#090f16');
  iris.addColorStop(0.38, '#295875');
  iris.addColorStop(0.76, '#4888aa');
  iris.addColorStop(1, '#122430');
  ctx.fillStyle = iris;
  ctx.beginPath();
  ctx.arc(64, 64, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(56, 54, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(71, 69, 2.4, 0, Math.PI * 2);
  ctx.fill();
  return finalizeTex(canvas, 1, 1, true);
}

function createTacticalFabricTexture(): { map: THREE.Texture; bump: THREE.Texture } {
  const c = makeCanvas(256, 256);
  if (!c) {
    return { map: makePlaceholderTex(0x161b25), bump: makePlaceholderTex(0x808080, false) };
  }
  const { ctx, canvas } = c;
  ctx.fillStyle = '#141923';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(255,255,255,0.032)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 256; i += 8) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  const rand = makeSeededRand(99);
  for (let i = 0; i < 220; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.07)';
    ctx.fillRect(rand() * 256, rand() * 256, 6 + rand() * 14, 6 + rand() * 14);
  }
  const bCanvas = makeCanvas(128, 128);
  if (bCanvas) {
    bCanvas.ctx.fillStyle = '#787878';
    bCanvas.ctx.fillRect(0, 0, 128, 128);
    bCanvas.ctx.strokeStyle = '#969696';
    for (let i = 0; i < 128; i += 6) {
      bCanvas.ctx.beginPath();
      bCanvas.ctx.moveTo(i, 0);
      bCanvas.ctx.lineTo(i, 128);
      bCanvas.ctx.stroke();
      bCanvas.ctx.beginPath();
      bCanvas.ctx.moveTo(0, i);
      bCanvas.ctx.lineTo(128, i);
      bCanvas.ctx.stroke();
    }
  }
  return {
    map: finalizeTex(canvas, 2, 2, true),
    bump: bCanvas ? finalizeTex(bCanvas.canvas, 3, 3, false) : makePlaceholderTex(0x808080, false),
  };
}

/** Rich atmospheric blue-violet cyberpunk skyline dome matching reference image mood. */
function createCyberSkyBackdropTexture(): THREE.Texture {
  const c = makeCanvas(512, 256);
  if (!c) return makePlaceholderTex(0x0c1e45);
  const { ctx, canvas } = c;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#07142e');
  grad.addColorStop(0.32, '#0e285b');
  grad.addColorStop(0.55, '#1d4d8f');
  grad.addColorStop(0.68, '#2864a8');
  grad.addColorStop(0.80, '#2a2f72');
  grad.addColorStop(1.0, '#081024');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Soft volumetric city halo behind center hero
  const halo = ctx.createRadialGradient(256, 152, 10, 256, 152, 175);
  halo.addColorStop(0, 'rgba(56,189,248,0.45)');
  halo.addColorStop(0.45, 'rgba(59,130,246,0.22)');
  halo.addColorStop(1, 'rgba(15,23,42,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, 512, 256);

  // Soft high clouds caught in blue city glow
  const rand = makeSeededRand(204);
  for (let i = 0; i < 22; i++) {
    const x = rand() * 512;
    const y = 30 + rand() * 95;
    const w = 50 + rand() * 110;
    const h = 10 + rand() * 18;
    const cg = ctx.createRadialGradient(x, y, 2, x, y, w * 0.55);
    cg.addColorStop(0, 'rgba(147,197,253,0.16)');
    cg.addColorStop(1, 'rgba(147,197,253,0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.ellipse(x, y, w * 0.55, h, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeTex(canvas, 1, 1, true);
}

function createCyberCityWindowTexture(accentHex: string, seed = 17): THREE.Texture {
  const c = makeCanvas(128, 256);
  if (!c) return makePlaceholderTex(0x111a2e);
  const { ctx, canvas } = c;
  ctx.fillStyle = '#091529';
  ctx.fillRect(0, 0, 128, 256);
  const rand = makeSeededRand(seed);
  // Subtle vertical curtain-wall mullions
  ctx.fillStyle = 'rgba(148,163,184,0.06)';
  for (let x = 0; x < 128; x += 16) ctx.fillRect(x, 0, 2, 256);
  for (let y = 8; y < 248; y += 10) {
    for (let x = 6; x < 122; x += 12) {
      const lit = rand();
      if (lit > 0.56) {
        ctx.fillStyle = lit > 0.88 ? accentHex : lit > 0.72 ? '#7dd3fc' : '#e2e8f0';
        ctx.globalAlpha = 0.28 + rand() * 0.62;
        ctx.fillRect(x, y, 7, 4);
      }
    }
  }
  ctx.globalAlpha = 1;
  return finalizeTex(canvas, 1, 2, true);
}

function createBillboardTexture(label: string, accent: string, bgA: string, bgB: string): THREE.Texture {
  const c = makeCanvas(256, 128);
  if (!c) return makePlaceholderTex(0x0a1c38);
  const { ctx, canvas } = c;
  const g = ctx.createLinearGradient(0, 0, 256, 128);
  g.addColorStop(0, bgA);
  g.addColorStop(1, bgB);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 120);
  ctx.fillStyle = accent;
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 64);
  return finalizeTex(canvas, 1, 1, true);
}

function createPlatformDeckTexture(): THREE.Texture {
  const c = makeCanvas(512, 512);
  if (!c) return makePlaceholderTex(0x0b1526);
  const { ctx, canvas } = c;
  const bg = ctx.createRadialGradient(256, 256, 16, 256, 256, 256);
  bg.addColorStop(0, '#102446');
  bg.addColorStop(0.68, '#091426');
  bg.addColorStop(1, '#050b16');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  const cx = 256;
  const cy = 256;
  for (let r = 20; r < 252; r += 8) {
    ctx.strokeStyle = r % 24 === 0 ? 'rgba(56,189,248,0.42)' : 'rgba(148,163,184,0.08)';
    ctx.lineWidth = r % 24 === 0 ? 2 : 1;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = '#00e5ff';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(cx, cy, 224, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#60a5fa';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 174, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(0,229,255,0.75)';
  ctx.lineWidth = 3;
  for (let a = 0; a < 24; a++) {
    const rad = (a * Math.PI * 2) / 24;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(rad) * 184, cy + Math.sin(rad) * 184);
    ctx.lineTo(cx + Math.cos(rad) * 212, cy + Math.sin(rad) * 212);
    ctx.stroke();
  }
  return finalizeTex(canvas, 1, 1, true);
}

function createContactShadowTexture(): THREE.Texture {
  const c = makeCanvas(128, 128);
  if (!c) return makePlaceholderTex(0x000000);
  const { ctx, canvas } = c;
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  g.addColorStop(0, 'rgba(0,0,0,0.82)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.4)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return finalizeTex(canvas, 1, 1, true);
}

/** Smooth wraparound blimp hull texture with crisp centered RGM emblem on BOTH sides. */
function createBlimpSignTexture(): THREE.Texture {
  const c = makeCanvas(1024, 256);
  if (!c) return makePlaceholderTex(0x0a1c38);
  const { ctx, canvas } = c;
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#102448');
  g.addColorStop(0.45, '#193b70');
  g.addColorStop(0.55, '#10264a');
  g.addColorStop(1, '#091428');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 256);

  // Horizontal glowing trim lines along hull equator
  ctx.fillStyle = '#00e5ff';
  ctx.fillRect(0, 92, 1024, 5);
  ctx.fillRect(0, 160, 1024, 5);
  ctx.fillStyle = 'rgba(168,85,247,0.85)';
  ctx.fillRect(0, 174, 1024, 3);

  // Centered RGM logo on both opposite sides of the sphere UV wrap
  ctx.fillStyle = '#ffffff';
  ctx.font = 'italic 900 54px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#00e5ff';
  ctx.shadowBlur = 14;
  ctx.fillText('RGM', 256, 128);
  ctx.fillText('RGM', 768, 128);
  ctx.shadowBlur = 0;
  return finalizeTex(canvas, 1, 1, true);
}

/** Helper for smooth sculpted LatheGeometry profiles (returns anatomical limb/torso meshes). */
function makeLathe(points: Array<[number, number]>, segments = 20): THREE.LatheGeometry {
  const vecs = points.map(([r, y]) => new THREE.Vector2(Math.max(0.001, r), y));
  return new THREE.LatheGeometry(vecs, segments);
}

/** Build ONE sculpted athletic adult male hero character with real 15-bone THREE.Bone rig. */
export function buildLobbyHeroCharacter(accentHex = 0x00e5ff): LobbyHeroRig {
  const group = new THREE.Group();
  group.name = 'rgm_lobby_hero_male';
  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];
  const disposableTex: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };

  const skinTex = createSkinTexture();
  const faceTex = createFaceDetailTexture();
  const eyeTex = createEyeTexture();
  const fabricTex = createTacticalFabricTexture();
  disposableTex.push(skinTex.map, skinTex.bump, faceTex, eyeTex, fabricTex.map, fabricTex.bump);

  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: skinTex.map,
      bumpMap: skinTex.bump,
      bumpScale: 0.006,
      color: 0xe6c3ab,
      roughness: 0.64,
      metalness: 0.0,
    }),
  );
  const faceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: faceTex,
      bumpMap: skinTex.bump,
      bumpScale: 0.005,
      color: 0xebd0bb,
      roughness: 0.6,
      metalness: 0.0,
    }),
  );
  const eyelidMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb98264,
      roughness: 0.68,
      metalness: 0.0,
    }),
  );
  const hairMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x181513,
      roughness: 0.88,
      metalness: 0.0,
    }),
  );
  const eyeMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: eyeTex,
      roughness: 0.05,
      metalness: 0.02,
      clearcoat: 0.85,
      clearcoatRoughness: 0.06,
    }),
  );
  const visorFrameMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1f2630,
      roughness: 0.34,
      metalness: 0.78,
    }),
  );
  const visorLensMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0f1c2e,
      emissive: accentHex,
      emissiveIntensity: 0.08,
      roughness: 0.08,
      metalness: 0.35,
      clearcoat: 0.65,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.42,
    }),
  );
  const jacketMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: fabricTex.map,
      bumpMap: fabricTex.bump,
      bumpScale: 0.028,
      color: 0x2a3342,
      roughness: 0.84,
      metalness: 0.04,
    }),
  );
  // Matte tactical leather (zero plastic chrome ball reflection!)
  const leatherMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x181d26,
      roughness: 0.64,
      metalness: 0.1,
    }),
  );
  const pantsMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: fabricTex.map,
      color: 0x384152,
      roughness: 0.88,
      metalness: 0.02,
    }),
  );
  const gunmetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x4b5563,
      roughness: 0.36,
      metalness: 0.74,
    }),
  );
  // Distinct lighter heather-slate athletic compression shirt underneath open V-jacket
  const shirtMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.9,
      metalness: 0.0,
    }),
  );
  const cyanGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 1.1,
      roughness: 0.28,
      metalness: 0.1,
    }),
  );

  // Real 15-Bone Skeletal Rig (hero full body standing flush at y = 0)
  const hips = new THREE.Bone();
  hips.position.set(0, 0.96, 0);
  const spine = new THREE.Bone();
  spine.position.set(0, 0.14, 0);
  const chest = new THREE.Bone();
  chest.position.set(0, 0.25, 0);
  const neck = new THREE.Bone();
  neck.position.set(0, 0.21, 0.004);
  const head = new THREE.Bone();
  head.position.set(0, 0.135, 0.008);

  const leftShoulder = new THREE.Bone();
  leftShoulder.position.set(-0.205, 0.15, 0);
  const leftUpperArm = new THREE.Bone();
  leftUpperArm.position.set(-0.045, -0.02, 0);
  const leftForeArm = new THREE.Bone();
  leftForeArm.position.set(0, -0.28, 0.01);

  const rightShoulder = new THREE.Bone();
  rightShoulder.position.set(0.205, 0.15, 0);
  const rightUpperArm = new THREE.Bone();
  rightUpperArm.position.set(0.045, -0.02, 0);
  const rightForeArm = new THREE.Bone();
  rightForeArm.position.set(0, -0.28, 0.01);

  const leftThigh = new THREE.Bone();
  leftThigh.position.set(-0.105, -0.03, 0);
  const leftShin = new THREE.Bone();
  leftShin.position.set(0, -0.44, 0);

  const rightThigh = new THREE.Bone();
  rightThigh.position.set(0.105, -0.03, 0);
  const rightShin = new THREE.Bone();
  rightShin.position.set(0, -0.44, 0);

  hips.add(spine, leftThigh, rightThigh);
  spine.add(chest);
  chest.add(neck, leftShoulder, rightShoulder);
  neck.add(head);
  leftShoulder.add(leftUpperArm);
  leftUpperArm.add(leftForeArm);
  rightShoulder.add(rightUpperArm);
  rightUpperArm.add(rightForeArm);
  leftThigh.add(leftShin);
  rightThigh.add(rightShin);
  group.add(hips);

  const skeleton = new THREE.Skeleton([
    hips,
    spine,
    chest,
    neck,
    head,
    leftShoulder,
    leftUpperArm,
    leftForeArm,
    rightShoulder,
    rightUpperArm,
    rightForeArm,
    leftThigh,
    leftShin,
    rightThigh,
    rightShin,
  ]);

  const addMesh = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
    rx = 0,
    ry = 0,
    rz = 0,
  ): THREE.Mesh => {
    const m = new THREE.Mesh(trackGeo(geo), mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // --- Sculpted Pelvis & Tactical Utility Belt ---
  const pelvisGeo = makeLathe(
    [
      [0.148, -0.09],
      [0.165, -0.04],
      [0.168, 0.02],
      [0.156, 0.08],
    ],
    22,
  );
  const pelvis = addMesh(hips, pelvisGeo, pantsMat, 0, 0, 0);
  pelvis.scale.set(1.06, 1, 0.72);
  // Tactical belt wrapping flush
  const belt = addMesh(hips, new THREE.TorusGeometry(0.155, 0.022, 10, 28), leatherMat, 0, 0.045, 0, Math.PI / 2);
  belt.scale.set(1.08, 0.74, 1.0);
  addMesh(hips, new THREE.BoxGeometry(0.082, 0.056, 0.024), gunmetalMat, 0, 0.045, 0.118);
  addMesh(hips, new THREE.BoxGeometry(0.042, 0.022, 0.009), cyanGlowMat, 0, 0.045, 0.13);

  // --- Continuous Sculpted Athletic Torso (V-Taper) ---
  const torsoGeo = makeLathe(
    [
      [0.145, -0.10],
      [0.152, 0.02],
      [0.168, 0.12],
      [0.205, 0.28],
      [0.214, 0.39],
      [0.172, 0.45],
      [0.095, 0.47],
    ],
    24,
  );
  const torsoShirt = addMesh(spine, torsoGeo, shirtMat, 0, 0.01, 0);
  torsoShirt.scale.set(1.06, 1, 0.68);

  // Outer fitted tactical jacket shell wrapping cleanly around shoulders & ribs
  const jacketShellGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.162, -0.02),
      new THREE.Vector2(0.176, 0.11),
      new THREE.Vector2(0.216, 0.27),
      new THREE.Vector2(0.228, 0.38),
      new THREE.Vector2(0.185, 0.44),
      new THREE.Vector2(0.105, 0.455),
    ],
    26,
    0.28, // crisp athletic V-front opening showing a slim strip of compression shirt
    Math.PI * 2 - 0.56,
  );
  const jacketShell = addMesh(spine, jacketShellGeo, jacketMat, 0, 0.015, 0);
  jacketShell.rotation.y = 0;
  jacketShell.scale.set(1.07, 1, 0.72);

  // Sculpted matte-leather chest lapels + flush integrated cyan trim piping + shoulder guards
  for (const s of [-1, 1] as const) {
    // Sleek angled lapel stripe hugging chest contour
    const lapel = addMesh(chest, new THREE.BoxGeometry(0.056, 0.34, 0.028), leatherMat, s * 0.072, 0.01, 0.145, -0.06, s * -0.26, s * -0.14);
    lapel.scale.set(1, 1, 0.85);
    // Subtle flush cyan jacket accent piping
    addMesh(chest, new THREE.BoxGeometry(0.011, 0.24, 0.011), cyanGlowMat, s * 0.095, 0.03, 0.148, -0.06, s * -0.28, s * -0.16);
    addMesh(chest, new THREE.BoxGeometry(0.095, 0.01, 0.012), cyanGlowMat, s * 0.145, 0.115, 0.125, 0, s * -0.35, s * -0.28);
    // Tactical chest harness buckle strap + metallic clasp
    addMesh(chest, new THREE.BoxGeometry(0.036, 0.24, 0.018), leatherMat, s * 0.128, 0.07, 0.132, -0.06, s * -0.34, s * -0.06);
    addMesh(chest, new THREE.BoxGeometry(0.04, 0.022, 0.022), gunmetalMat, s * 0.126, 0.02, 0.144, -0.06, s * -0.34, s * -0.06);
    // Crisp chest pocket flap + metallic zipper rail along open V-front
    addMesh(chest, new THREE.BoxGeometry(0.068, 0.018, 0.018), leatherMat, s * 0.118, 0.062, 0.15, -0.05, s * -0.28, 0);
    addMesh(chest, new THREE.BoxGeometry(0.01, 0.29, 0.012), gunmetalMat, s * 0.052, 0.005, 0.15, -0.06, s * -0.24, s * -0.14);
    // Curved matte shoulder armor cap hugging deltoid (NOT a floating shiny ball)
    const shoulderCap = addMesh(
      chest,
      new THREE.SphereGeometry(0.096, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
      leatherMat,
      s * 0.205,
      0.135,
      0,
      0,
      0,
      s * -0.58,
    );
    shoulderCap.scale.set(0.95, 0.9, 1.12);
    // Subtle cyan shoulder trim arc
    addMesh(chest, new THREE.BoxGeometry(0.014, 0.075, 0.012), cyanGlowMat, s * 0.245, 0.12, 0.035, 0, s * -0.2, s * -0.32);
  }
  // Center compression-shirt zipper track & brushed steel pull tab
  addMesh(chest, new THREE.BoxGeometry(0.008, 0.24, 0.008), gunmetalMat, 0, 0.02, 0.151);
  addMesh(chest, new THREE.BoxGeometry(0.016, 0.028, 0.012), gunmetalMat, 0, 0.085, 0.156);
  // High sleek tactical stand-up collar wrapping smoothly behind neck
  const collar = addMesh(
    chest,
    new THREE.CylinderGeometry(0.104, 0.098, 0.105, 22, 1, true, Math.PI * 0.25, Math.PI * 1.5),
    leatherMat,
    0,
    0.195,
    -0.008,
  );
  collar.rotation.y = Math.PI;
  const collarRim = addMesh(
    chest,
    new THREE.TorusGeometry(0.104, 0.007, 8, 24, Math.PI * 1.5),
    cyanGlowMat,
    0,
    0.246,
    -0.008,
    Math.PI / 2,
    0,
    Math.PI * 0.75,
  );
  collarRim.scale.set(1, 0.9, 1);

  // Back jacket armored spine detail (looks ultra-crisp when hero spins 360°)
  addMesh(chest, new THREE.BoxGeometry(0.22, 0.26, 0.028), leatherMat, 0, 0.05, -0.145);
  addMesh(chest, new THREE.BoxGeometry(0.04, 0.22, 0.034), gunmetalMat, 0, 0.05, -0.155);
  addMesh(chest, new THREE.BoxGeometry(0.012, 0.22, 0.012), cyanGlowMat, -0.088, 0.05, -0.158, 0, 0, 0.16);
  addMesh(chest, new THREE.BoxGeometry(0.012, 0.22, 0.012), cyanGlowMat, 0.088, 0.05, -0.158, 0, 0, -0.16);

  // --- Sculpted Neck & Realistic Adult Male Head ---
  const neckGeo = makeLathe(
    [
      [0.072, -0.01],
      [0.06, 0.04],
      [0.056, 0.10],
      [0.058, 0.14],
    ],
    18,
  );
  addMesh(neck, neckGeo, skinMat, 0, 0.0, -0.004);
  // Inner charcoal turtleneck band
  addMesh(neck, new THREE.CylinderGeometry(0.074, 0.082, 0.048, 18), shirtMat, 0, 0.02, -0.004);

  // Smooth sculpted anatomical head sphere mapped cleanly with painted male face texture
  const headGeo = new THREE.SphereGeometry(0.114, 32, 24);
  // Gently sculpt oval male jawline/chin in vertex space (zero boxy geometry!)
  const hp = headGeo.attributes.position;
  for (let i = 0; i < hp.count; i++) {
    let x = hp.getX(i);
    let y = hp.getY(i);
    let z = hp.getZ(i);
    // Elongate skull vertically, narrow slightly along sides
    x *= 0.85;
    y *= 1.07;
    z *= 0.94;
    if (y < -0.02) {
      const t = Math.min(1, (-y - 0.02) / 0.1);
      // Taper smoothly toward defined chin & bring chin subtly forward
      x *= 1.0 - t * 0.22;
      if (z > 0) z += t * 0.016;
      else z *= 1.0 - t * 0.18;
    }
    hp.setXYZ(i, x, y, z);
  }
  headGeo.computeVertexNormals();
  const cranium = addMesh(head, headGeo, faceMat, 0, 0.036, 0, 0, -Math.PI * 0.5);
  cranium.castShadow = true;

  // Sculpted subtle anatomical nose bridge & tip
  const noseBridge = addMesh(head, new THREE.CylinderGeometry(0.008, 0.014, 0.048, 10), skinMat, 0, 0.022, 0.104, 0.24);
  noseBridge.scale.set(0.88, 1, 0.95);
  addMesh(head, new THREE.SphereGeometry(0.0145, 12, 10), skinMat, 0, -0.001, 0.116).scale.set(1.12, 0.72, 0.9);

  // Subtle sculpted ears
  for (const s of [-1, 1] as const) {
    const ear = addMesh(head, new THREE.SphereGeometry(0.025, 12, 10), skinMat, s * 0.095, 0.022, -0.008);
    ear.scale.set(0.4, 1.05, 0.65);
  }

  // Crisp realistic eyes + animated blinking upper eyelids
  const leftEye = addMesh(head, new THREE.SphereGeometry(0.014, 16, 12), eyeMat, -0.034, 0.042, 0.09);
  leftEye.rotation.y = -Math.PI * 0.5;
  const rightEye = addMesh(head, new THREE.SphereGeometry(0.014, 16, 12), eyeMat, 0.034, 0.042, 0.09);
  rightEye.rotation.y = -Math.PI * 0.5;
  const leftEyelid = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.016, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.54)),
    eyelidMat,
  );
  leftEyelid.position.set(-0.034, 0.044, 0.09);
  leftEyelid.rotation.x = -0.84;
  const rightEyelid = leftEyelid.clone();
  rightEyelid.position.set(0.034, 0.044, 0.09);
  head.add(leftEyelid, rightEyelid);

  // Sleek wraparound translucent tactical visor glasses (clean brow bridge, zero forehead clipping)
  const visorBar = addMesh(head, new THREE.CylinderGeometry(0.116, 0.116, 0.008, 22, 1, true, -Math.PI * 0.26, Math.PI * 0.52), visorFrameMat, 0, 0.06, 0.012);
  visorBar.castShadow = false;
  const visorLens = addMesh(
    head,
    new THREE.CylinderGeometry(0.115, 0.112, 0.036, 22, 1, true, -Math.PI * 0.25, Math.PI * 0.5),
    visorLensMat,
    0,
    0.042,
    0.012,
  );
  visorLens.castShadow = false;
  for (const s of [-1, 1] as const) {
    addMesh(head, new THREE.BoxGeometry(0.007, 0.008, 0.105), visorFrameMat, s * 0.089, 0.044, 0.044);
  }

  // Modern Athletic Short Matte Hair hugging cranium cleanly above brow
  const hairCap = addMesh(
    head,
    new THREE.SphereGeometry(0.108, 26, 18, 0, Math.PI * 2, 0, Math.PI * 0.46),
    hairMat,
    0,
    0.058,
    -0.014,
    -0.22,
  );
  hairCap.scale.set(0.98, 1.0, 1.04);
  // Subtle sculpted low-profile textured hair sweep
  const hairStrands: Array<[number, number, number, number, number, number, number, number]> = [
    [0.0, 0.132, 0.012, 0.088, 0.024, 0.086, -0.22, 0],
    [-0.042, 0.12, 0.014, 0.054, 0.024, 0.072, -0.18, 0.2],
    [0.042, 0.12, 0.014, 0.054, 0.024, 0.072, -0.18, -0.2],
    [0.0, 0.082, -0.056, 0.09, 0.046, 0.052, 0.14, 0],
  ];
  for (const [hx, hy, hz, sx, sy, sz, rx, rz] of hairStrands) {
    addMesh(head, new THREE.SphereGeometry(1, 16, 12), hairMat, hx, hy, hz, rx, 0, rz).scale.set(sx, sy, sz);
  }

  // --- Sculpted Athletic Arms & Fingerless Tactical Gloves ---
  const upperArmGeo = makeLathe(
    [
      [0.052, -0.28],
      [0.056, -0.22],
      [0.068, -0.12],
      [0.072, -0.04],
      [0.062, 0.02],
    ],
    16,
  );
  const foreArmGeo = makeLathe(
    [
      [0.038, -0.23],
      [0.044, -0.18],
      [0.054, -0.07],
      [0.050, 0.01],
    ],
    16,
  );
  const buildArm = (upper: THREE.Bone, fore: THREE.Bone, side: -1 | 1) => {
    addMesh(upper, upperArmGeo, jacketMat, 0, 0, 0);
    // Subtle bicep tactical seam cuff
    addMesh(upper, new THREE.CylinderGeometry(0.058, 0.056, 0.036, 14), leatherMat, 0, -0.24, 0);
    // Sculpted tactical elbow guard + rolled forearm sleeve
    addMesh(upper, new THREE.SphereGeometry(0.048, 12, 10), leatherMat, 0, -0.268, -0.028).scale.set(0.92, 1.0, 0.72);
    addMesh(fore, foreArmGeo, jacketMat, 0, 0, 0);
    addMesh(fore, new THREE.BoxGeometry(0.011, 0.15, 0.011), cyanGlowMat, side * 0.047, -0.11, 0.018);
    // Tactical wrist guard + metallic strap buckle
    addMesh(fore, new THREE.CylinderGeometry(0.043, 0.041, 0.052, 14), leatherMat, 0, -0.215, 0);
    addMesh(fore, new THREE.BoxGeometry(0.022, 0.016, 0.014), gunmetalMat, side * 0.036, -0.215, 0.018);
    // Fingerless tactical glove + cyan knuckle accent
    addMesh(fore, new THREE.BoxGeometry(0.068, 0.076, 0.04), leatherMat, 0, -0.268, 0.008);
    addMesh(fore, new THREE.BoxGeometry(0.048, 0.014, 0.01), cyanGlowMat, 0, -0.252, 0.03);
    // Natural fingers gently curled inward + thumb
    for (let f = 0; f < 4; f++) {
      addMesh(fore, new THREE.CylinderGeometry(0.0075, 0.0068, 0.042, 8), skinMat, -0.022 + f * 0.0145, -0.318, 0.018, 0.36);
    }
    addMesh(fore, new THREE.CylinderGeometry(0.009, 0.008, 0.038, 8), skinMat, -side * 0.036, -0.282, 0.026, 0.25, 0, side * -0.45);
  };
  buildArm(leftUpperArm, leftForeArm, -1);
  buildArm(rightUpperArm, rightForeArm, 1);

  // --- Sculpted Cargo Legs, Beveled Knee Armor & High-Top Cyber Sneakers ---
  const thighGeo = makeLathe(
    [
      [0.072, -0.44],
      [0.082, -0.32],
      [0.098, -0.16],
      [0.104, -0.04],
      [0.088, 0.02],
    ],
    18,
  );
  const shinGeo = makeLathe(
    [
      [0.052, -0.38],
      [0.062, -0.26],
      [0.076, -0.14],
      [0.072, -0.02],
    ],
    18,
  );
  const buildLeg = (thigh: THREE.Bone, shin: THREE.Bone, side: -1 | 1) => {
    addMesh(thigh, thighGeo, pantsMat, 0, 0, 0);
    // Angled matte-leather tactical cargo thigh pocket + glowing cyan edge strip
    addMesh(thigh, new THREE.BoxGeometry(0.048, 0.155, 0.116), leatherMat, side * 0.092, -0.19, 0.008, 0, 0, side * -0.05);
    addMesh(thigh, new THREE.BoxGeometry(0.01, 0.125, 0.014), cyanGlowMat, side * 0.118, -0.19, 0.042);
    // Sculpted beveled knee-pad armor
    addMesh(thigh, new THREE.SphereGeometry(0.068, 14, 12), leatherMat, 0, -0.415, 0.045).scale.set(0.95, 1.05, 0.65);
    addMesh(thigh, new THREE.BoxGeometry(0.052, 0.01, 0.01), cyanGlowMat, 0, -0.382, 0.086);
    // Tapered cargo shin + subtle cyan calf accent strip
    addMesh(shin, shinGeo, pantsMat, 0, 0, 0);
    addMesh(shin, new THREE.BoxGeometry(0.011, 0.17, 0.011), cyanGlowMat, side * 0.064, -0.18, 0.04);
    addMesh(shin, new THREE.CylinderGeometry(0.056, 0.054, 0.058, 14), leatherMat, 0, -0.375, 0);
    // Detailed futuristic high-top sneaker (sole seated FLUSH at y = 0!)
    const footY = -0.445;
    const upperShoe = addMesh(shin, new THREE.BoxGeometry(0.114, 0.082, 0.252), leatherMat, 0, footY + 0.014, 0.055);
    upperShoe.scale.set(1, 1, 1);
    addMesh(shin, new THREE.SphereGeometry(0.058, 14, 10), leatherMat, 0, footY + 0.008, 0.165).scale.set(0.96, 0.65, 0.92);
    addMesh(shin, new THREE.BoxGeometry(0.126, 0.032, 0.278), gunmetalMat, 0, footY - 0.025, 0.06);
    // Signature glowing cyan sneaker midsole rim + tongue light + heel stabilizer clip + lace bars
    addMesh(shin, new THREE.BoxGeometry(0.13, 0.012, 0.268), cyanGlowMat, 0, footY - 0.016, 0.06);
    addMesh(shin, new THREE.BoxGeometry(0.056, 0.012, 0.07), cyanGlowMat, 0, footY + 0.056, 0.015);
    addMesh(shin, new THREE.BoxGeometry(0.122, 0.046, 0.028), gunmetalMat, 0, footY + 0.002, -0.068);
    for (let l = 0; l < 3; l++) {
      addMesh(shin, new THREE.BoxGeometry(0.066, 0.008, 0.012), gunmetalMat, 0, footY + 0.046 - l * 0.01, 0.055 + l * 0.03);
    }
  };
  buildLeg(leftThigh, leftShin, -1);
  buildLeg(rightThigh, rightShin, 1);

  // Confident athletic heroic A-stance with subtle relaxed arm bend
  leftThigh.rotation.set(-0.04, 0.1, -0.105);
  rightThigh.rotation.set(0.03, -0.14, 0.105);
  leftShin.rotation.set(0.06, 0, 0.045);
  rightShin.rotation.set(0.03, 0, -0.045);
  leftUpperArm.rotation.set(0.06, 0, -0.24);
  rightUpperArm.rotation.set(0.05, 0, 0.24);
  leftForeArm.rotation.set(-0.36, 0, 0.16);
  rightForeArm.rotation.set(-0.38, 0, -0.16);

  const bones: HeroRigBones = {
    hips,
    spine,
    chest,
    neck,
    head,
    leftShoulder,
    leftUpperArm,
    leftForeArm,
    rightShoulder,
    rightUpperArm,
    rightForeArm,
    leftThigh,
    leftShin,
    rightThigh,
    rightShin,
    leftEyelid,
    rightEyelid,
  };

  return {
    group,
    bones,
    skeleton,
    setAccentColor: (hex: number) => {
      cyanGlowMat.color.setHex(hex);
      cyanGlowMat.emissive.setHex(hex);
      visorLensMat.emissive.setHex(hex);
    },
    setOutfitPreset: (preset: HeroOutfitPreset) => {
      if (preset === 'desert') {
        jacketMat.color.setHex(0x8a7554);
        leatherMat.color.setHex(0x4b3c2c);
        pantsMat.color.setHex(0x75664e);
        shirtMat.color.setHex(0xd6ccb8);
        cyanGlowMat.emissiveIntensity = 0.25;
        cyanGlowMat.color.setHex(0xd99b26);
        cyanGlowMat.emissive.setHex(0xd99b26);
      } else if (preset === 'stealth') {
        jacketMat.color.setHex(0x181c22);
        leatherMat.color.setHex(0x0f1217);
        pantsMat.color.setHex(0x1e222a);
        shirtMat.color.setHex(0x3f4754);
        cyanGlowMat.emissiveIntensity = 0.2;
        cyanGlowMat.color.setHex(0x94a3b8);
        cyanGlowMat.emissive.setHex(0x94a3b8);
      } else if (preset === 'cyber') {
        jacketMat.color.setHex(0x1d2d4a);
        leatherMat.color.setHex(0x101829);
        pantsMat.color.setHex(0x1f2a40);
        shirtMat.color.setHex(0x475569);
        cyanGlowMat.emissiveIntensity = 1.65;
        cyanGlowMat.color.setHex(0x00e5ff);
        cyanGlowMat.emissive.setHex(0x00e5ff);
      } else {
        // Default PUBG-inspired Tactical Ranger
        jacketMat.color.setHex(0x3b473a);
        leatherMat.color.setHex(0x212420);
        pantsMat.color.setHex(0x4a483f);
        shirtMat.color.setHex(0x949a8e);
        cyanGlowMat.emissiveIntensity = 0.12;
        cyanGlowMat.color.setHex(0xd4a93a);
        cyanGlowMat.emissive.setHex(0xd4a93a);
      }
    },
    update: (_dt: number, timeSec: number) => {
      const pose = sampleHeroIdlePose(timeSec);
      hips.position.y = 0.96 + pose.breathOffset * 0.4;
      chest.rotation.x = pose.chestPitch;
      head.rotation.y = pose.headYaw;
      head.rotation.x = pose.headPitch;
      leftShoulder.position.y = 0.15 + pose.shoulderLift;
      rightShoulder.position.y = 0.15 + pose.shoulderLift;
      leftUpperArm.rotation.z = -0.24 - pose.armSway;
      rightUpperArm.rotation.z = 0.24 + pose.armSway;
      const lidX = -0.84 + pose.eyelidClose * 0.9;
      leftEyelid.rotation.x = lidX;
      rightEyelid.rotation.x = lidX;
    },
    dispose: () => {
      skeleton.dispose();
      for (const g of disposableGeos) g.dispose();
      for (const m of disposableMats) m.dispose();
      for (const t of disposableTex) t.dispose();
    },
  };
}

/** Sunlit PUBG-style blue sky & soft cumulus cloud backdrop for the Daylight City lobby stage. */
function createDaylightLobbySkyTexture(): THREE.Texture {
  const c = makeCanvas(512, 256);
  if (!c) return makePlaceholderTex(0x6eb5f0);
  const { ctx, canvas } = c;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#1a5bb8');
  grad.addColorStop(0.32, '#418fe0');
  grad.addColorStop(0.56, '#8ac6f5');
  grad.addColorStop(0.72, '#cce4f7');
  grad.addColorStop(0.84, '#d8ceb6');
  grad.addColorStop(1.0, '#6c7a52');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  const rand = makeSeededRand(909);
  for (let i = 0; i < 28; i++) {
    const x = rand() * 512;
    const y = 26 + rand() * 108;
    const w = 44 + rand() * 110;
    const h = 10 + rand() * 22;
    const cg = ctx.createRadialGradient(x, y, 2, x, y, w * 0.55);
    cg.addColorStop(0, 'rgba(255,255,255,0.72)');
    cg.addColorStop(0.6, 'rgba(232,242,252,0.34)');
    cg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.ellipse(x, y, w * 0.55, h, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeTex(canvas, 1, 1, true);
}

/** Build the complete Animated Lobby Showcase Stage ('daylight' outdoor city OR 'cyber' neon garage). */
export function buildLobbyCyberGarage(
  isMobile = false,
  stageMode: LobbyStageMode = 'daylight',
): LobbyCyberGarageRig {
  const isDaylight = stageMode === 'daylight';
  const group = new THREE.Group();
  group.name = isDaylight ? 'rgm_daylight_city_lobby_stage' : 'rgm_cyber_garage_stage';

  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];
  const disposableTex: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };

  // Atmospheric backdrop dome (PUBG Daylight Sky OR Neon Cyber Skyline)
  const skyTex = isDaylight ? createDaylightLobbySkyTexture() : createCyberSkyBackdropTexture();
  disposableTex.push(skyTex);
  const skyDome = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(48, 32, 20)),
    trackMat(new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })),
  );
  group.add(skyDome);

  // Rooftop/plaza ground deck
  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isDaylight ? 0x6f7470 : 0x0f1d38,
      roughness: isDaylight ? 0.88 : 0.24,
      metalness: isDaylight ? 0.05 : 0.72,
    }),
  );
  const floor = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(14, 48)), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.05;
  floor.receiveShadow = true;
  group.add(floor);

  // Turntable rotating hero + circular display pedestal together
  const turntableGroup = new THREE.Group();
  group.add(turntableGroup);

  const deckTex = createPlatformDeckTexture();
  const shadowTex = createContactShadowTexture();
  disposableTex.push(deckTex, shadowTex);

  const pedBody = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.18, 1.32, 0.08, 48)),
    trackMat(
      new THREE.MeshStandardMaterial({
        ...(isDaylight ? {} : { map: deckTex }),
        color: isDaylight ? 0x45494e : 0xffffff,
        roughness: isDaylight ? 0.72 : 0.22,
        metalness: isDaylight ? 0.14 : 0.76,
      }),
    ),
  );
  pedBody.position.y = -0.04;
  pedBody.receiveShadow = true;
  turntableGroup.add(pedBody);

  // Subtle metallic/accent concentric rings around pedestal
  const ringColorA = isDaylight ? 0xd9a838 : 0x00e5ff;
  const ringColorB = isDaylight ? 0x94a3b8 : 0x38bdf8;
  const ringColorC = isDaylight ? 0x64748b : 0xa855f7;
  const ringOuterMat = trackMat(
    new THREE.MeshBasicMaterial({ color: ringColorA, transparent: true, opacity: isDaylight ? 0.75 : 0.92 }),
  );
  const ringOuter = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.16, 0.022, 8, 64)), ringOuterMat);
  ringOuter.rotation.x = Math.PI / 2;
  ringOuter.position.y = 0.008;
  const ringInner = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.84, 0.014, 8, 48)),
    trackMat(new THREE.MeshBasicMaterial({ color: ringColorB, transparent: true, opacity: 0.78 })),
  );
  ringInner.rotation.x = Math.PI / 2;
  ringInner.position.y = 0.01;
  const ringPurple = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.36, 0.014, 6, 48, Math.PI * 1.45)),
    trackMat(new THREE.MeshBasicMaterial({ color: ringColorC, transparent: true, opacity: isDaylight ? 0.55 : 0.78 })),
  );
  ringPurple.rotation.x = Math.PI / 2;
  ringPurple.position.y = -0.01;
  group.add(ringOuter, ringInner, ringPurple);

  // Soft realistic ground contact shadow directly under hero sneakers
  const contactShadowMat = trackMat(
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.9, depthWrite: false }),
  );
  const contactShadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.22, 0.96)), contactShadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.006;
  turntableGroup.add(contactShadow);

  // Mount the ONE rigged male hero character centered flush on the pedestal
  const heroRig = buildLobbyHeroCharacter(0x00e5ff);
  heroRig.group.position.set(0, 0.0, 0);
  turntableGroup.add(heroRig.group);

  const rand = makeSeededRand(1337);
  let blimp: THREE.Group | null = null;
  const pods: Array<{ mesh: THREE.Mesh; speed: number; baseY: number; z: number; offset: number }> = [];
  const moteCount = isMobile ? 18 : 34;
  const moteGeo = trackGeo(new THREE.BufferGeometry());
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    const a = rand() * Math.PI * 2;
    const r = 0.95 + rand() * 3.8;
    motePos[i * 3] = Math.cos(a) * r;
    motePos[i * 3 + 1] = rand() * 3.2;
    motePos[i * 3 + 2] = Math.sin(a) * r - 0.6;
  }
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));

  if (isDaylight) {
    // Weathered concrete rooftop terrace parapet + matte steel safety handrail
    const parapetMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xbcb6aa, roughness: 0.92, metalness: 0.02 }));
    const copingMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c7b78, roughness: 0.88, metalness: 0.04 }));
    const steelRailMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.54, metalness: 0.58 }));

    const parapetWall = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(4.72, 4.72, 0.52, 40, 1, true, Math.PI * 0.54, Math.PI * 0.92)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xb9b2a4, roughness: 0.94, metalness: 0.02, side: THREE.DoubleSide })),
    );
    parapetWall.position.set(0, 0.21, -0.35);
    parapetWall.receiveShadow = true;
    const copingArc = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(4.72, 0.09, 6, 40, Math.PI * 0.92)), copingMat);
    copingArc.rotation.x = Math.PI / 2;
    copingArc.rotation.z = Math.PI * 1.04;
    copingArc.position.set(0, 0.48, -0.35);
    const topRail = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(4.65, 0.036, 8, 40, Math.PI * 0.92)), steelRailMat);
    topRail.rotation.x = Math.PI / 2;
    topRail.rotation.z = Math.PI * 1.04;
    topRail.position.set(0, 0.94, -0.35);
    group.add(parapetWall, copingArc, topRail);
    for (let i = -3; i <= 3; i++) {
      const angle = i * 0.34 - Math.PI / 2;
      const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.98, 0.11)), steelRailMat);
      post.position.set(Math.cos(angle) * 4.65, 0.47, Math.sin(angle) * 4.65 - 0.35);
      const pillar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.56, 0.24)), parapetMat);
      pillar.position.set(Math.cos(angle) * 4.72, 0.23, Math.sin(angle) * 4.72 - 0.35);
      group.add(post, pillar);
    }

    // Distant sunlit rolling hills along the horizon
    const hillMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c7651, roughness: 0.96, metalness: 0.0 }));
    const farHillMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7a9680, roughness: 0.98, metalness: 0.0 }));
    for (let i = 0; i < 9; i++) {
      const angle = -Math.PI * 0.96 + (i / 8) * Math.PI * 0.92;
      const dist = 34 + (i % 2) * 5;
      const rx = 7.5 + rand() * 5.0;
      const ry = 2.6 + rand() * 3.8;
      const hill = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1, 14, 10)), i % 2 === 0 ? hillMat : farHillMat);
      hill.scale.set(rx, ry, rx * 0.55);
      hill.position.set(Math.cos(angle) * dist, -3.1 + ry * 0.35, Math.sin(angle) * dist - 2.0);
      group.add(hill);
    }

    // Sunlit realistic outdoor Indian city skyline behind the terrace
    const cityGroup = new THREE.Group();
    const plasterPalette = [0xd8c6aa, 0xcabaa3, 0xb8b2a8, 0xc89a78, 0xc4b898, 0xd4cdc0, 0x9ea59a];
    const roofTileMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8e4c36, roughness: 0.88, metalness: 0.02 }));
    const windowMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x26323e, roughness: 0.35, metalness: 0.25 }));
    const ledgeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8c857b, roughness: 0.9, metalness: 0.02 }));
    const tankMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2c343d, roughness: 0.65, metalness: 0.1 }));

    const bldgCount = isMobile ? 16 : 26;
    for (let i = 0; i < bldgCount; i++) {
      const angle = -Math.PI * 0.94 + (i / (bldgCount - 1)) * Math.PI * 0.88;
      // Leave clean sky corridor behind hero's head & upper shoulders (flank taller apartments to sides)
      if (Math.abs(angle + Math.PI * 0.5) < 0.22) continue;
      const dist = 14 + rand() * 14;
      const w = 2.1 + rand() * 2.8;
      const d = 1.9 + rand() * 2.1;
      const floors = 2 + Math.floor(rand() * 4);
      const h = floors * 1.45 + 0.6;
      const bx = Math.cos(angle) * dist;
      const bz = Math.sin(angle) * dist - 2.2;
      const by = h * 0.5 - 4.4;
      const wallCol = plasterPalette[i % plasterPalette.length];
      const wallMat = trackMat(new THREE.MeshStandardMaterial({ color: wallCol, roughness: 0.92, metalness: 0.02 }));

      const bldg = new THREE.Group();
      bldg.position.set(bx, by, bz);
      bldg.rotation.y = -angle - Math.PI * 0.5 + (rand() - 0.5) * 0.22;

      const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), wallMat);
      bldg.add(body);

      // Floor cornice bands & recessed dark windows facing terrace
      const cols = Math.max(2, Math.floor(w / 1.05));
      for (let fl = 0; fl < floors; fl++) {
        const fy = -h * 0.5 + 1.0 + fl * 1.45;
        const band = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.14, 0.11, d + 0.14)), ledgeMat);
        band.position.y = fy - 0.42;
        bldg.add(band);
        for (let c = 0; c < cols; c++) {
          const wx = -w * 0.5 + ((c + 0.5) / cols) * w;
          const win = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.58, 0.08)), windowMat);
          win.position.set(wx, fy + 0.1, d * 0.5 + 0.01);
          bldg.add(win);
        }
      }

      // Roof treatment: terracotta pitched roof on smaller homes or concrete parapet + Sintex tank
      if (floors <= 3 && i % 3 === 0) {
        const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(Math.max(w, d) * 0.72, 1.05, 4)), roofTileMat);
        roof.rotation.y = Math.PI * 0.25;
        roof.position.y = h * 0.5 + 0.52;
        bldg.add(roof);
      } else {
        const parapet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.18, 0.34, d + 0.18)), ledgeMat);
        parapet.position.y = h * 0.5 + 0.17;
        bldg.add(parapet);
        if (i % 2 === 0) {
          const tank = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.56, 10)), tankMat);
          tank.position.set((rand() - 0.5) * w * 0.35, h * 0.5 + 0.54, (rand() - 0.5) * d * 0.2);
          bldg.add(tank);
        }
      }
      cityGroup.add(bldg);
    }

    // Distant iconic municipal concrete water tower (right skyline landmark)
    const wt = new THREE.Group();
    const wtMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc2bcb0, roughness: 0.9, metalness: 0.02 }));
    const wtLegGeo = trackGeo(new THREE.CylinderGeometry(0.12, 0.15, 5.2, 6));
    for (let l = 0; l < 4; l++) {
      const la = (l / 4) * Math.PI * 2 + Math.PI * 0.25;
      const leg = new THREE.Mesh(wtLegGeo, wtMat);
      leg.position.set(Math.cos(la) * 0.85, 2.2, Math.sin(la) * 0.85);
      wt.add(leg);
    }
    const wtBowl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.45, 1.05, 1.85, 14)), wtMat);
    wtBowl.position.y = 5.4;
    const wtCap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.56, 0.65, 14)), roofTileMat);
    wtCap.position.y = 6.62;
    wt.add(wtBowl, wtCap);
    wt.position.set(6.8, -3.2, -19.5);
    cityGroup.add(wt);

    // Sunlit green courtyard/roadside trees framing the balcony edge
    const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c4330, roughness: 0.94, metalness: 0.0 }));
    const leafMatA = trackMat(new THREE.MeshStandardMaterial({ color: 0x4b7438, roughness: 0.88, metalness: 0.0 }));
    const leafMatB = trackMat(new THREE.MeshStandardMaterial({ color: 0x628c45, roughness: 0.88, metalness: 0.0 }));
    const treeAngles = [-Math.PI * 0.84, -Math.PI * 0.72, -Math.PI * 0.34, -Math.PI * 0.2, -Math.PI * 0.1];
    treeAngles.forEach((ta, idx) => {
      const td = 9.5 + (idx % 2) * 3.0;
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.22, 2.5, 7)), trunkMat);
      trunk.position.y = 1.25;
      const c1 = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(1.25, 1)), leafMatA);
      c1.position.set(0, 2.9, 0);
      c1.scale.set(1.15, 0.86, 1.05);
      const c2 = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.9, 1)), leafMatB);
      c2.position.set(0.65, 2.65, 0.2);
      const c3 = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.82, 1)), leafMatB);
      c3.position.set(-0.55, 2.8, -0.15);
      tree.add(trunk, c1, c2, c3);
      tree.position.set(Math.cos(ta) * td, -2.1, Math.sin(ta) * td - 1.5);
      cityGroup.add(tree);
    });

    group.add(cityGroup);

    const moteMat = trackMat(
      new THREE.PointsMaterial({ color: 0xfef3c7, size: 0.04, transparent: true, opacity: 0.34, depthWrite: false }),
    );
    group.add(new THREE.Points(moteGeo, moteMat));
  } else {
    // Curved rooftop garage metallic safety railing framing the cyber city panorama
    const railMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x243a5c, roughness: 0.34, metalness: 0.86 }));
    const railGlowMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.8 }));
    const railTop = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(4.6, 0.052, 8, 40, Math.PI * 0.92)), railMat);
    railTop.rotation.x = Math.PI / 2;
    railTop.rotation.z = Math.PI * 1.04;
    railTop.position.set(0, 0.98, -0.35);
    const railMid = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(4.6, 0.02, 6, 40, Math.PI * 0.92)), railGlowMat);
    railMid.rotation.x = Math.PI / 2;
    railMid.rotation.z = Math.PI * 1.04;
    railMid.position.set(0, 0.52, -0.35);
    group.add(railTop, railMid);
    for (let i = -3; i <= 3; i++) {
      const angle = i * 0.34 - Math.PI / 2;
      const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 1.08, 0.11)), railMat);
      post.position.set(Math.cos(angle) * 4.6, 0.52, Math.sin(angle) * 4.6 - 0.35);
      group.add(post);
    }

    // Denser Multi-Layer Neon Cyber City Skyline behind the balcony
    const cityGroup = new THREE.Group();
    const winTexA = createCyberCityWindowTexture('#00e5ff', 17);
    const winTexB = createCyberCityWindowTexture('#a855f7', 53);
    const winTexC = createCyberCityWindowTexture('#3b82f6', 89);
    disposableTex.push(winTexA, winTexB, winTexC);
    const towerMats = [
      trackMat(new THREE.MeshStandardMaterial({ map: winTexA, emissiveMap: winTexA, emissive: 0x00e5ff, emissiveIntensity: 0.78, roughness: 0.4, metalness: 0.6 })),
      trackMat(new THREE.MeshStandardMaterial({ map: winTexB, emissiveMap: winTexB, emissive: 0xa855f7, emissiveIntensity: 0.72, roughness: 0.4, metalness: 0.6 })),
      trackMat(new THREE.MeshStandardMaterial({ map: winTexC, emissiveMap: winTexC, emissive: 0x60a5fa, emissiveIntensity: 0.8, roughness: 0.4, metalness: 0.6 })),
    ];
    const towerCount = isMobile ? 20 : 34;
    for (let i = 0; i < towerCount; i++) {
      const angle = -Math.PI * 0.94 + (i / (towerCount - 1)) * Math.PI * 0.88;
      const dist = 14 + rand() * 18;
      const w = 1.4 + rand() * 2.6;
      const h = 8 + rand() * 18;
      const mat = towerMats[i % towerMats.length];
      const tower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, w)), mat);
      tower.position.set(Math.cos(angle) * dist, h * 0.5 - 4.8, Math.sin(angle) * dist - 2.2);
      cityGroup.add(tower);
      const accentColor = i % 3 === 0 ? 0x00e5ff : i % 3 === 1 ? 0xa855f7 : 0xfacc15;
      const accentMat = trackMat(new THREE.MeshBasicMaterial({ color: accentColor }));
      const crown = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.08, 0.14, w + 0.08)), accentMat);
      crown.position.set(tower.position.x, tower.position.y + h * 0.5, tower.position.z);
      cityGroup.add(crown);
      if (i % 3 === 0) {
        const spire = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.08, 3.2, 6)), accentMat);
        spire.position.set(tower.position.x, tower.position.y + h * 0.5 + 1.6, tower.position.z);
        cityGroup.add(spire);
      }
    }
    const billTexL = createBillboardTexture('CYBER', '#a855f7', '#1e1038', '#09162f');
    const billTexR = createBillboardTexture('ARENA', '#00e5ff', '#07243d', '#141538');
    disposableTex.push(billTexL, billTexR);
    const billL = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(3.2, 1.6)),
      trackMat(new THREE.MeshBasicMaterial({ map: billTexL, transparent: true, opacity: 0.85 })),
    );
    billL.position.set(-5.6, 3.85, -14.8);
    billL.rotation.y = 0.28;
    const billR = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(3.0, 1.5)),
      trackMat(new THREE.MeshBasicMaterial({ map: billTexR, transparent: true, opacity: 0.82 })),
    );
    billR.position.set(8.2, 1.8, -16.2);
    billR.rotation.y = -0.35;
    cityGroup.add(billL, billR);
    group.add(cityGroup);

    const blimpTex = createBlimpSignTexture();
    disposableTex.push(blimpTex);
    blimp = new THREE.Group();
    const hull = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(1.0, 28, 18)),
      trackMat(new THREE.MeshStandardMaterial({ map: blimpTex, emissiveMap: blimpTex, emissive: 0x00e5ff, emissiveIntensity: 0.6, roughness: 0.3, metalness: 0.45 })),
    );
    hull.scale.set(2.15, 0.72, 0.72);
    const gondola = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.22, 0.28)), railMat);
    gondola.position.set(0, -0.78, 0);
    const finV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.65, 1.05, 0.06)), railGlowMat);
    finV.position.set(-1.95, 0, 0);
    const finH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.65, 0.06, 0.95)), railGlowMat);
    finH.position.set(-1.95, 0, 0);
    blimp.add(hull, gondola, finV, finH);
    blimp.scale.setScalar(0.76);
    blimp.position.set(4.1, 3.65, -15.5);
    blimp.rotation.y = -0.25;
    group.add(blimp);

    const moteMat = trackMat(
      new THREE.PointsMaterial({ color: 0x38bdf8, size: 0.055, transparent: true, opacity: 0.68, depthWrite: false }),
    );
    group.add(new THREE.Points(moteGeo, moteMat));

    const podGeo = trackGeo(new THREE.BoxGeometry(0.72, 0.14, 0.28));
    const podCount = isMobile ? 2 : 5;
    for (let i = 0; i < podCount; i++) {
      const m = new THREE.Mesh(
        podGeo,
        trackMat(new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x00e5ff : 0xfacc15 })),
      );
      group.add(m);
      pods.push({ mesh: m, speed: 2.0 + i * 0.65, baseY: 1.4 + i * 0.85, z: -13 - i * 3.2, offset: i * 5.2 });
    }
  }

  return {
    group,
    heroRig,
    turntableGroup,
    update: (dt: number, timeSec: number, autoSpin: boolean, manualYaw: number) => {
      heroRig.update(dt, timeSec);
      const targetYaw = autoSpin ? timeSec * 0.36 + manualYaw : manualYaw;
      turntableGroup.rotation.y += (targetYaw - turntableGroup.rotation.y) * Math.min(1, dt * 8);
      ringPurple.rotation.z = -timeSec * (isDaylight ? 0.18 : 0.55);
      ringOuterMat.opacity = isDaylight
        ? 0.68 + Math.sin(timeSec * 1.4) * 0.08
        : 0.78 + Math.sin(timeSec * 2.4) * 0.16;

      if (blimp) {
        blimp.position.x = 4.2 + Math.sin(timeSec * 0.22) * 1.4;
        blimp.position.y = 3.65 + Math.sin(timeSec * 0.62) * 0.12;
        blimp.rotation.y = -0.22 + Math.cos(timeSec * 0.22) * 0.1;
      }

      for (const p of pods) {
        const span = 30;
        p.mesh.position.set(((timeSec * p.speed + p.offset) % span) - span * 0.5, p.baseY + Math.sin(timeSec * 1.8 + p.offset) * 0.1, p.z);
      }

      const attr = moteGeo.attributes.position;
      for (let i = 0; i < moteCount; i++) {
        let my = attr.getY(i) + dt * (isDaylight ? 0.08 : 0.22 + (i % 4) * 0.06);
        if (my > 3.2) my = 0.05;
        attr.setY(i, my);
      }
      attr.needsUpdate = true;
    },
    dispose: () => {
      heroRig.dispose();
      for (const g of disposableGeos) g.dispose();
      for (const m of disposableMats) m.dispose();
      for (const t of disposableTex) t.dispose();
    },
  };
}
