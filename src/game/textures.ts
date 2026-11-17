import * as THREE from 'three';

export interface ProceduralTextures {
  roadAlbedo: THREE.CanvasTexture;
  roadBump: THREE.CanvasTexture;
  roadRoughness: THREE.CanvasTexture;
  sidewalkAlbedo: THREE.CanvasTexture;
  sidewalkBump: THREE.CanvasTexture;
  busSide: THREE.CanvasTexture;
  hazardStripe: THREE.CanvasTexture;
  buildingGlass: THREE.CanvasTexture;
  buildingConcrete: THREE.CanvasTexture;
  neonSigns: THREE.CanvasTexture[];
  sectorBillboard: THREE.CanvasTexture;
  skinAlbedo: THREE.CanvasTexture;
  skinBump: THREE.CanvasTexture;
  skinRoughness: THREE.CanvasTexture;
  nailAlbedo: THREE.CanvasTexture;
  sleeveAlbedo: THREE.CanvasTexture;
  watchFace: THREE.CanvasTexture;
  barkAlbedo: THREE.CanvasTexture;
  barkBump: THREE.CanvasTexture;
  foliageAlbedo: THREE.CanvasTexture;
  foliageBump: THREE.CanvasTexture;
  robotArmorAlbedo: THREE.CanvasTexture;
  robotArmorBump: THREE.CanvasTexture;
  moonAlbedo: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  lightPool: THREE.CanvasTexture;
  lightBeam: THREE.CanvasTexture;
  runicGlyph: THREE.CanvasTexture;
  cafeUmbrella: THREE.CanvasTexture;
  holoKioskMap: THREE.CanvasTexture;
  digitalBinMap: THREE.CanvasTexture;
}

function hashFloat(seed: number): number {
  let x = (seed ^ 0x9e3779b9) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

function drawSquadArenaBillboard(canvas: HTMLCanvasElement, subtitle = 'TEAM ALPHA vs TEAM BRAVO · LAST SQUAD STANDING WINS'): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#070b1a');
  bg.addColorStop(0.5, '#0d1a38');
  bg.addColorStop(1, '#1c0f28');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = 'rgba(34, 211, 238, 0.06)';
  for (let y = 0; y < h; y += 8) {
    ctx.fillRect(0, y, w, 2);
  }

  // Dual Alpha Cyan & Bravo Rose-Amber neon frame
  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(20, 20, w - 40, h - 40);

  // Squad 4v4 Emblem Shield on the left
  ctx.save();
  ctx.translate(92, 128);
  ctx.shadowColor = '#22d3ee';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#0ea5e9';
  ctx.beginPath();
  ctx.moveTo(0, -44);
  ctx.lineTo(44, -22);
  ctx.lineTo(36, 26);
  ctx.lineTo(0, 48);
  ctx.lineTo(-36, 26);
  ctx.lineTo(-44, -22);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('4v4', 0, 2);
  ctx.restore();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 21px sans-serif';
  ctx.fillText('ONLINE SQUAD ARENA · 1-2-3-4 ELIMINATION', 168, 72);

  ctx.save();
  ctx.shadowColor = '#22d3ee';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 42px sans-serif';
  ctx.fillText('4v4 CYBER SQUAD BATTLE', 168, 138);
  ctx.restore();

  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText(subtitle, 168, 192);
}

export function updateArenaBillboardTexture(texture: THREE.CanvasTexture, subtitle: string): void {
  const canvas = texture.image as HTMLCanvasElement | undefined;
  if (!canvas) return;
  drawSquadArenaBillboard(canvas, subtitle);
  texture.needsUpdate = true;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextures {
  // 1. Rain-Slicked 3-Lane Cyber-Metro Asphalt Road Albedo (512x1024 for crisp longitudinal detail)
  const roadCanvas = document.createElement('canvas');
  roadCanvas.width = 512;
  roadCanvas.height = 1024;
  const rctx = roadCanvas.getContext('2d')!;
  rctx.fillStyle = '#151a24';
  rctx.fillRect(0, 0, 512, 1024);

  // Fine multi-scale mineral granite aggregate (1x1px to prevent blocky stretching near camera)
  for (let i = 0; i < 26000; i++) {
    const gx = Math.floor(hashFloat(i * 2 + 1) * 512);
    const gy = Math.floor(hashFloat(i * 2 + 2) * 1024);
    const tone = hashFloat(i * 3 + 7);
    rctx.fillStyle =
      tone > 0.72
        ? 'rgba(180,198,220,0.038)'
        : tone > 0.4
          ? 'rgba(255,255,255,0.022)'
          : 'rgba(4,6,10,0.18)';
    rctx.fillRect(gx, gy, 1, 1);
  }

  // Darkened wet tire track channels aligned to +/- 3.2m lanes
  const laneCenters = [112, 256, 400];
  for (const cx of laneCenters) {
    const tireGradL = rctx.createLinearGradient(cx - 48, 0, cx - 12, 0);
    tireGradL.addColorStop(0, 'rgba(6,9,14,0)');
    tireGradL.addColorStop(0.5, 'rgba(5,8,13,0.46)');
    tireGradL.addColorStop(1, 'rgba(6,9,14,0)');
    rctx.fillStyle = tireGradL;
    rctx.fillRect(cx - 48, 0, 36, 1024);

    const tireGradR = rctx.createLinearGradient(cx + 12, 0, cx + 48, 0);
    tireGradR.addColorStop(0, 'rgba(6,9,14,0)');
    tireGradR.addColorStop(0.5, 'rgba(5,8,13,0.46)');
    tireGradR.addColorStop(1, 'rgba(6,9,14,0)');
    rctx.fillStyle = tireGradR;
    rctx.fillRect(cx + 12, 0, 36, 1024);
  }

  // Subtle organic rainwater sheen & soft neon bounce tint inside wet road puddles
  const puddleTints = [
    'rgba(14, 165, 233, 0.08)',
    'rgba(244, 63, 94, 0.065)',
    'rgba(245, 158, 11, 0.06)',
    'rgba(8, 12, 20, 0.24)',
  ];
  for (let i = 0; i < 28; i++) {
    const px = 38 + hashFloat(i * 7 + 501) * 436;
    const py = hashFloat(i * 7 + 502) * 1024;
    const rx = 16 + hashFloat(i * 7 + 503) * 24;
    const ry = 75 + hashFloat(i * 7 + 504) * 120;
    const pg = rctx.createRadialGradient(px, py, 2, px, py, ry);
    pg.addColorStop(0, puddleTints[i % puddleTints.length]);
    pg.addColorStop(1, 'rgba(7, 10, 16, 0)');
    rctx.fillStyle = pg;
    rctx.beginPath();
    rctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
    rctx.fill();
  }

  // Subtle realistic sealed asphalt tar crack seams
  rctx.strokeStyle = 'rgba(5, 7, 10, 0.55)';
  rctx.lineWidth = 2;
  for (let c = 0; c < 6; c++) {
    let cx = 60 + hashFloat(c * 13 + 700) * 390;
    let cy = hashFloat(c * 13 + 701) * 900;
    rctx.beginPath();
    rctx.moveTo(cx, cy);
    for (let s = 0; s < 7; s++) {
      cx += (hashFloat(c * 100 + s * 2 + 710) - 0.5) * 38;
      cy += 18 + hashFloat(c * 100 + s * 2 + 711) * 22;
      rctx.lineTo(cx, cy);
    }
    rctx.stroke();
  }

  // Solid colorful cyber-highway edge lines (amber inner + glowing cyan outer strip)
  rctx.fillStyle = '#f59e0b';
  rctx.fillRect(8, 0, 8, 1024);
  rctx.fillStyle = 'rgba(245, 158, 11, 0.28)';
  rctx.fillRect(16, 0, 6, 1024);

  rctx.fillStyle = '#06b6d4';
  rctx.fillRect(496, 0, 8, 1024);
  rctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
  rctx.fillRect(490, 0, 6, 1024);

  // Crisp dashed white highway lane divider stripes at +/- 1.6m with cyber blue shadow border
  for (let y = 24; y < 1024; y += 128) {
    rctx.fillStyle = 'rgba(56, 189, 248, 0.26)';
    rctx.fillRect(178, y - 2, 13, 76);
    rctx.fillRect(322, y - 2, 13, 76);
    rctx.fillStyle = '#f1f5f9';
    rctx.fillRect(181, y, 7, 72);
    rctx.fillRect(325, y, 7, 72);
  }

  // Painted directional speed chevrons along the center & side lanes for colorful street realism
  for (const cx of laneCenters) {
    rctx.fillStyle = cx === 256 ? 'rgba(56, 189, 248, 0.34)' : 'rgba(251, 191, 36, 0.22)';
    for (const cy of [256, 768]) {
      rctx.beginPath();
      rctx.moveTo(cx, cy - 28);
      rctx.lineTo(cx + 22, cy + 4);
      rctx.lineTo(cx + 12, cy + 4);
      rctx.lineTo(cx, cy - 14);
      rctx.lineTo(cx - 12, cy + 4);
      rctx.lineTo(cx - 22, cy + 4);
      rctx.closePath();
      rctx.fill();
    }
  }

  const roadAlbedo = new THREE.CanvasTexture(roadCanvas);
  roadAlbedo.colorSpace = THREE.SRGBColorSpace;
  roadAlbedo.wrapS = THREE.RepeatWrapping;
  roadAlbedo.wrapT = THREE.RepeatWrapping;
  roadAlbedo.repeat.set(1, 1);
  roadAlbedo.anisotropy = maxAnisotropy;

  // 2. Wet Rainwater Sheen Roughness Map (dark elongated streaks = mirror-smooth wet reflections)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 256;
  roughCanvas.height = 512;
  const rgctx = roughCanvas.getContext('2d')!;
  rgctx.fillStyle = '#9c9c9c';
  rgctx.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 6500; i++) {
    const rx = Math.floor(hashFloat(i * 2 + 1200) * 256);
    const ry = Math.floor(hashFloat(i * 2 + 1201) * 512);
    rgctx.fillStyle = i % 2 === 0 ? '#adadad' : '#747474';
    rgctx.fillRect(rx, ry, 1, 1);
  }
  for (let i = 0; i < 24; i++) {
    const px = 24 + hashFloat(i * 5 + 3100) * 208;
    const py = hashFloat(i * 5 + 3101) * 512;
    const rx = 10 + hashFloat(i * 5 + 3102) * 16;
    const ry = 42 + hashFloat(i * 5 + 3103) * 65;
    const pg = rgctx.createRadialGradient(px, py, 3, px, py, ry);
    pg.addColorStop(0, '#1e1e1e');
    pg.addColorStop(0.65, '#545454');
    pg.addColorStop(1, 'rgba(156,156,156,0)');
    rgctx.fillStyle = pg;
    rgctx.beginPath();
    rgctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
    rgctx.fill();
  }
  const roadRoughness = new THREE.CanvasTexture(roughCanvas);
  roadRoughness.wrapS = THREE.RepeatWrapping;
  roadRoughness.wrapT = THREE.RepeatWrapping;
  roadRoughness.repeat.set(1, 1);
  roadRoughness.anisotropy = maxAnisotropy;

  // 3. Asphalt Micro-Grain Bump Map
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 256;
  bumpCanvas.height = 256;
  const bctx = bumpCanvas.getContext('2d')!;
  bctx.fillStyle = '#787878';
  bctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9500; i++) {
    const bx = Math.floor(hashFloat(i * 3 + 9001) * 256);
    const by = Math.floor(hashFloat(i * 3 + 9002) * 256);
    bctx.fillStyle = i % 2 === 0 ? '#989898' : '#646464';
    bctx.fillRect(bx, by, 1, 1);
  }
  const roadBump = new THREE.CanvasTexture(bumpCanvas);
  roadBump.wrapS = THREE.RepeatWrapping;
  roadBump.wrapT = THREE.RepeatWrapping;
  roadBump.repeat.set(4, 8);
  roadBump.anisotropy = maxAnisotropy;

  // 4. Colorful Architectural Running-Bond Stone Sidewalk Pavers (warm sandstone + cool slate + terracotta accents)
  const swCanvas = document.createElement('canvas');
  swCanvas.width = 256;
  swCanvas.height = 256;
  const swctx = swCanvas.getContext('2d')!;
  swctx.fillStyle = '#242b38';
  swctx.fillRect(0, 0, 256, 256);
  const stonePalette: Array<[number, number, number]> = [
    [94, 102, 118],  // slate stone
    [116, 107, 98],  // warm sandstone
    [82, 92, 110],   // blue-grey basalt
    [122, 96, 88],   // subtle terracotta porphyry
  ];
  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    const xOffset = (row % 2) * 16;
    for (let col = -1; col < 8; col++) {
      const x = col * 32 + xOffset;
      const h = hashFloat((row + 1) * 37 + (col + 5) * 53);
      const base = stonePalette[Math.floor(h * 100) % stonePalette.length];
      const delta = Math.floor((h - 0.5) * 16);
      swctx.fillStyle = `rgb(${base[0] + delta}, ${base[1] + delta}, ${base[2] + delta})`;
      swctx.fillRect(x + 2, y + 2, 28, 28);
      // Subtle top bevel highlight
      swctx.fillStyle = 'rgba(255,255,255,0.08)';
      swctx.fillRect(x + 2, y + 2, 28, 3);
    }
  }
  const sidewalkAlbedo = new THREE.CanvasTexture(swCanvas);
  sidewalkAlbedo.colorSpace = THREE.SRGBColorSpace;
  sidewalkAlbedo.wrapS = THREE.RepeatWrapping;
  sidewalkAlbedo.wrapT = THREE.RepeatWrapping;
  sidewalkAlbedo.repeat.set(4, 12);
  sidewalkAlbedo.anisotropy = maxAnisotropy;

  const swBumpCanvas = document.createElement('canvas');
  swBumpCanvas.width = 256;
  swBumpCanvas.height = 256;
  const swb = swBumpCanvas.getContext('2d')!;
  swb.fillStyle = '#9e9e9e';
  swb.fillRect(0, 0, 256, 256);
  swb.fillStyle = '#2d2d2d';
  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    const xOffset = (row % 2) * 16;
    swb.fillRect(0, y, 256, 3);
    for (let col = -1; col < 8; col++) {
      swb.fillRect(col * 32 + xOffset, y, 3, 32);
    }
  }
  const sidewalkBump = new THREE.CanvasTexture(swBumpCanvas);
  sidewalkBump.wrapS = THREE.RepeatWrapping;
  sidewalkBump.wrapT = THREE.RepeatWrapping;
  sidewalkBump.repeat.set(4, 12);
  sidewalkBump.anisotropy = maxAnisotropy;

  // 5. Modern City Express Bus Side Livery
  const busCanvas = document.createElement('canvas');
  busCanvas.width = 512;
  busCanvas.height = 256;
  const trctx = busCanvas.getContext('2d')!;
  trctx.fillStyle = '#f1f5f9';
  trctx.fillRect(0, 0, 512, 256);
  trctx.fillStyle = '#1e293b';
  trctx.fillRect(0, 185, 512, 71);
  trctx.fillStyle = '#0284c7';
  trctx.fillRect(0, 152, 512, 33);
  for (let wx = 22; wx < 480; wx += 76) {
    trctx.fillStyle = '#0f172a';
    trctx.fillRect(wx - 3, 36, 64, 96);
    trctx.fillStyle = '#38bdf8';
    trctx.fillRect(wx, 39, 58, 90);
    trctx.fillStyle = 'rgba(255,255,255,0.28)';
    trctx.fillRect(wx + 5, 44, 15, 80);
  }
  const busSide = new THREE.CanvasTexture(busCanvas);
  busSide.colorSpace = THREE.SRGBColorSpace;
  busSide.anisotropy = maxAnisotropy;

  // 6. Hazard Stripe Texture (Barriers)
  const hazCanvas = document.createElement('canvas');
  hazCanvas.width = 256;
  hazCanvas.height = 128;
  const hctx = hazCanvas.getContext('2d')!;
  hctx.fillStyle = '#f8fafc';
  hctx.fillRect(0, 0, 256, 128);
  hctx.fillStyle = '#ea580c';
  for (let x = -128; x < 384; x += 48) {
    hctx.beginPath();
    hctx.moveTo(x, 0);
    hctx.lineTo(x + 24, 0);
    hctx.lineTo(x + 72, 128);
    hctx.lineTo(x + 48, 128);
    hctx.closePath();
    hctx.fill();
  }
  const hazardStripe = new THREE.CanvasTexture(hazCanvas);
  hazardStripe.colorSpace = THREE.SRGBColorSpace;
  hazardStripe.wrapS = THREE.RepeatWrapping;
  hazardStripe.wrapT = THREE.RepeatWrapping;
  hazardStripe.anisotropy = maxAnisotropy;

  // 7. Futuristic Animated Glass Curtain-Wall Skyscraper Facade (512x512)
  const glassCanvas = document.createElement('canvas');
  glassCanvas.width = 512;
  glassCanvas.height = 512;
  const gctx = glassCanvas.getContext('2d')!;
  const baseGlassGrad = gctx.createLinearGradient(0, 0, 512, 512);
  baseGlassGrad.addColorStop(0, '#0f2744');
  baseGlassGrad.addColorStop(0.5, '#16385e');
  baseGlassGrad.addColorStop(1, '#0d1f3a');
  gctx.fillStyle = baseGlassGrad;
  gctx.fillRect(0, 0, 512, 512);

  const cyberWinPalette = [
    '#38bdf8',
    '#22d3ee',
    '#7dd3fc',
    '#a5f3fc',
    '#fbbf24',
    '#f472b6',
    '#60a5fa',
    '#34d399',
  ];
  for (let y = 0; y < 512; y += 32) {
    const isSkyLobby = y === 128 || y === 384;
    // Sleek brushed metallic spandrel transom + bright sky-lobby cyan strip
    gctx.fillStyle = '#091526';
    gctx.fillRect(0, y, 512, 6);
    gctx.fillStyle = isSkyLobby ? 'rgba(56, 189, 248, 0.72)' : 'rgba(186, 230, 253, 0.34)';
    gctx.fillRect(0, y + 5, 512, isSkyLobby ? 3 : 1.5);

    for (let x = 0; x < 512; x += 32) {
      const h = hashFloat(y * 37 + x * 53 + 77);
      const isLit = h > 0.44 || isSkyLobby;
      const winColor = isLit
        ? isSkyLobby
          ? '#67e8f9'
          : cyberWinPalette[Math.floor(h * 100) % cyberWinPalette.length]
        : h > 0.22
          ? '#1e4b75'
          : '#143354';

      const wg = gctx.createLinearGradient(x, y + 7, x + 28, y + 31);
      wg.addColorStop(0, winColor);
      wg.addColorStop(0.65, isLit ? '#1e3a5f' : '#0f2947');
      wg.addColorStop(1, '#091a30');
      gctx.fillStyle = wg;
      gctx.fillRect(x + 2, y + 8, 28, 23);

      // Vertical brushed silver-cyan glass curtain mullion
      gctx.fillStyle = 'rgba(203, 213, 225, 0.32)';
      gctx.fillRect(x, y + 6, 2, 26);

      // Architectural glass specular diagonal sheen
      gctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
      gctx.beginPath();
      gctx.moveTo(x + 3, y + 9);
      gctx.lineTo(x + 14, y + 9);
      gctx.lineTo(x + 7, y + 30);
      gctx.lineTo(x + 3, y + 30);
      gctx.closePath();
      gctx.fill();
    }
  }

  // Sweeping architectural facade reflection diagonal highlight across glass tower skin
  const diagReflect = gctx.createLinearGradient(0, 0, 512, 512);
  diagReflect.addColorStop(0, 'rgba(255, 255, 255, 0.0)');
  diagReflect.addColorStop(0.42, 'rgba(186, 230, 253, 0.12)');
  diagReflect.addColorStop(0.5, 'rgba(255, 255, 255, 0.22)');
  diagReflect.addColorStop(0.58, 'rgba(125, 211, 252, 0.08)');
  diagReflect.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
  gctx.fillStyle = diagReflect;
  gctx.fillRect(0, 0, 512, 512);

  const buildingGlass = new THREE.CanvasTexture(glassCanvas);
  buildingGlass.colorSpace = THREE.SRGBColorSpace;
  buildingGlass.wrapS = THREE.RepeatWrapping;
  buildingGlass.wrapT = THREE.RepeatWrapping;
  buildingGlass.anisotropy = maxAnisotropy;

  // 8. Architectural Warm Concrete & Colorful Lit Window Facade (512x512)
  const concCanvas = document.createElement('canvas');
  concCanvas.width = 512;
  concCanvas.height = 512;
  const cctx = concCanvas.getContext('2d')!;
  cctx.fillStyle = '#4e5869';
  cctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3200; i++) {
    const cx = Math.floor(hashFloat(i * 2 + 20001) * 512);
    const cy = Math.floor(hashFloat(i * 2 + 20002) * 512);
    cctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.07)';
    cctx.fillRect(cx, cy, 4, 2);
  }
  const concreteWinColors = ['#fde68a', '#7dd3fc', '#fda4af', '#6ee7b7', '#fcd34d'];
  for (let y = 14; y < 500; y += 38) {
    cctx.fillStyle = '#38404f';
    cctx.fillRect(0, y - 5, 512, 4);
    for (let x = 14; x < 498; x += 42) {
      cctx.fillStyle = '#1b2230';
      cctx.fillRect(x, y, 30, 24);
      const h = hashFloat(x * 19 + y * 43 + 9);
      cctx.fillStyle =
        h > 0.62
          ? concreteWinColors[Math.floor(h * 100) % concreteWinColors.length]
          : h > 0.36
            ? '#334d66'
            : '#223142';
      cctx.fillRect(x + 2, y + 2, 26, 20);
      cctx.fillStyle = 'rgba(255,255,255,0.12)';
      cctx.fillRect(x + 3, y + 3, 7, 18);
    }
  }
  const buildingConcrete = new THREE.CanvasTexture(concCanvas);
  buildingConcrete.colorSpace = THREE.SRGBColorSpace;
  buildingConcrete.wrapS = THREE.RepeatWrapping;
  buildingConcrete.wrapT = THREE.RepeatWrapping;
  buildingConcrete.anisotropy = maxAnisotropy;

  // 9. Colorful Illuminated Cyber-Metro Neon Signboards & Technical Banners
  const signSpecs = [
    { bg: '#081226', border: '#00f0ff', accent: '#38bdf8', label: 'METRO // X', sub: 'EXPRESS LINE' },
    { bg: '#22092c', border: '#f43f5e', accent: '#fb7185', label: 'NEON CORP', sub: 'DISTRICT 09' },
    { bg: '#1b1128', border: '#f59e0b', accent: '#fbbf24', label: 'APEX TECH', sub: 'OPEN 24 HRS' },
    { bg: '#06201e', border: '#10b981', accent: '#34d399', label: 'CYBER HUB', sub: 'SECTOR 04' },
    { bg: '#170f2e', border: '#a855f7', accent: '#c084fc', label: 'SAKURA AI', sub: 'SKY PLAZA' },
    { bg: '#09152a', border: '#22d3ee', accent: '#00f0ff', label: 'CYBER BIKE', sub: 'HYPER TRANSIT' },
    { bg: '#1e1028', border: '#f97316', accent: '#fb923c', label: 'TECH CORE', sub: 'SLIDE UNDER' },
  ];
  const neonSigns = signSpecs.map((spec) => {
    const sc = document.createElement('canvas');
    sc.width = 256;
    sc.height = 128;
    const sctx = sc.getContext('2d')!;
    sctx.fillStyle = spec.bg;
    sctx.fillRect(0, 0, 256, 128);
    sctx.strokeStyle = spec.border;
    sctx.lineWidth = 6;
    sctx.strokeRect(8, 8, 240, 112);
    sctx.fillStyle = spec.accent;
    sctx.font = 'bold 34px sans-serif';
    sctx.textAlign = 'center';
    sctx.fillText(spec.label, 128, 62);
    sctx.fillStyle = '#f8fafc';
    sctx.font = 'bold 18px sans-serif';
    sctx.fillText(spec.sub, 128, 96);
    const tex = new THREE.CanvasTexture(sc);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    return tex;
  });

  // 10. Photorealistic Human Skin Albedo, Micro-Pore/Crease Bump & Specular Roughness Maps (512x512)
  const skinCanvas = document.createElement('canvas');
  skinCanvas.width = 512;
  skinCanvas.height = 512;
  const skctx = skinCanvas.getContext('2d')!;
  const skinGrad = skctx.createLinearGradient(0, 0, 0, 512);
  skinGrad.addColorStop(0, '#c28362');
  skinGrad.addColorStop(0.35, '#ce9170');
  skinGrad.addColorStop(0.7, '#d49876');
  skinGrad.addColorStop(1, '#c67d5e');
  skctx.fillStyle = skinGrad;
  skctx.fillRect(0, 0, 512, 512);

  // Subtle translucent vascular undertone (soft blue-green veins)
  skctx.strokeStyle = 'rgba(72, 115, 126, 0.085)';
  skctx.lineWidth = 4;
  for (const vx of [150, 260, 355]) {
    skctx.beginPath();
    skctx.moveTo(vx, 30);
    skctx.bezierCurveTo(vx + 16, 170, vx - 18, 320, vx + 8, 480);
    skctx.stroke();
  }

  // Warm reddish-pink subsurface hemoglobin blush zones (knuckles/joints)
  for (const [bx, by, br] of [
    [140, 240, 70],
    [256, 225, 85],
    [372, 245, 68],
    [256, 410, 95],
  ]) {
    const bg = skctx.createRadialGradient(bx, by, 6, bx, by, br);
    bg.addColorStop(0, 'rgba(196, 86, 68, 0.14)');
    bg.addColorStop(1, 'rgba(196, 86, 68, 0)');
    skctx.fillStyle = bg;
    skctx.fillRect(bx - br, by - br, br * 2, br * 2);
  }

  // Natural skin pores, subtle mottled melanin variation, and warm undertone blotches
  for (let i = 0; i < 9200; i++) {
    const sx = Math.floor(hashFloat(i * 2 + 41000) * 512);
    const sy = Math.floor(hashFloat(i * 2 + 41001) * 512);
    skctx.fillStyle =
      i % 4 === 0
        ? 'rgba(176, 88, 66, 0.065)'
        : i % 4 === 1
          ? 'rgba(248, 208, 180, 0.055)'
          : i % 4 === 2
            ? 'rgba(128, 72, 48, 0.045)'
            : 'rgba(110, 62, 42, 0.032)';
    skctx.fillRect(sx, sy, 2, 1);
  }
  const skinAlbedo = new THREE.CanvasTexture(skinCanvas);
  skinAlbedo.colorSpace = THREE.SRGBColorSpace;
  skinAlbedo.wrapS = THREE.RepeatWrapping;
  skinAlbedo.wrapT = THREE.RepeatWrapping;
  skinAlbedo.anisotropy = maxAnisotropy;

  const skinBumpCanvas = document.createElement('canvas');
  skinBumpCanvas.width = 512;
  skinBumpCanvas.height = 512;
  const skb = skinBumpCanvas.getContext('2d')!;
  skb.fillStyle = '#808080';
  skb.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 11000; i++) {
    const sx = Math.floor(hashFloat(i * 2 + 51000) * 512);
    const sy = Math.floor(hashFloat(i * 2 + 51001) * 512);
    skb.fillStyle = i % 2 === 0 ? '#909090' : '#707070';
    skb.fillRect(sx, sy, 1, 1);
  }
  const skinBump = new THREE.CanvasTexture(skinBumpCanvas);
  skinBump.wrapS = THREE.RepeatWrapping;
  skinBump.wrapT = THREE.RepeatWrapping;

  const skinRoughCanvas = document.createElement('canvas');
  skinRoughCanvas.width = 256;
  skinRoughCanvas.height = 256;
  const skr = skinRoughCanvas.getContext('2d')!;
  skr.fillStyle = '#929292';
  skr.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const rx = Math.floor(hashFloat(i * 2 + 61000) * 256);
    const ry = Math.floor(hashFloat(i * 2 + 61001) * 256);
    skr.fillStyle = i % 2 === 0 ? '#747474' : '#aeaeae';
    skr.fillRect(rx, ry, 3, 3);
  }
  const skinRoughness = new THREE.CanvasTexture(skinRoughCanvas);
  skinRoughness.wrapS = THREE.RepeatWrapping;
  skinRoughness.wrapT = THREE.RepeatWrapping;

  // Natural Human Fingernail Gradient (cuticle lunula -> pink nail bed -> ivory free edge)
  const nailCanvas = document.createElement('canvas');
  nailCanvas.width = 64;
  nailCanvas.height = 64;
  const nctx = nailCanvas.getContext('2d')!;
  const nailGrad = nctx.createLinearGradient(0, 64, 0, 0);
  nailGrad.addColorStop(0.0, '#e3c0b0'); // pale lunula crescent near cuticle
  nailGrad.addColorStop(0.24, '#d4937e'); // warm vascular nail bed
  nailGrad.addColorStop(0.8, '#dc9f8c');
  nailGrad.addColorStop(0.93, '#e8d0c4'); // soft natural ivory nail tip
  nailGrad.addColorStop(1.0, '#e8d0c4');
  nctx.fillStyle = nailGrad;
  nctx.fillRect(0, 0, 64, 64);
  const nailAlbedo = new THREE.CanvasTexture(nailCanvas);
  nailAlbedo.colorSpace = THREE.SRGBColorSpace;

  // 11. Athletic Tech-Jacket Ripstop Sleeve Fabric Texture (256x256)
  const slCanvas = document.createElement('canvas');
  slCanvas.width = 256;
  slCanvas.height = 256;
  const slctx = slCanvas.getContext('2d')!;
  slctx.fillStyle = '#1b2434';
  slctx.fillRect(0, 0, 256, 256);
  slctx.fillStyle = 'rgba(255,255,255,0.045)';
  for (let y = 0; y < 256; y += 6) slctx.fillRect(0, y, 256, 1);
  for (let x = 0; x < 256; x += 6) slctx.fillRect(x, 0, 1, 256);
  // Stitched seam & twin sporty reflective stripes
  slctx.fillStyle = '#0ea5e9';
  slctx.fillRect(114, 0, 14, 256);
  slctx.fillStyle = '#f59e0b';
  slctx.fillRect(132, 0, 5, 256);
  slctx.strokeStyle = 'rgba(226, 232, 240, 0.25)';
  slctx.setLineDash([4, 4]);
  slctx.lineWidth = 1.5;
  slctx.beginPath();
  slctx.moveTo(108, 0);
  slctx.lineTo(108, 256);
  slctx.moveTo(142, 0);
  slctx.lineTo(142, 256);
  slctx.stroke();
  const sleeveAlbedo = new THREE.CanvasTexture(slCanvas);
  sleeveAlbedo.colorSpace = THREE.SRGBColorSpace;
  sleeveAlbedo.wrapS = THREE.RepeatWrapping;
  sleeveAlbedo.wrapT = THREE.RepeatWrapping;

  // 12. Cyber-Runner Smartwatch Dial Texture
  const wCanvas = document.createElement('canvas');
  wCanvas.width = 128;
  wCanvas.height = 128;
  const wctx = wCanvas.getContext('2d')!;
  wctx.fillStyle = '#061224';
  wctx.fillRect(0, 0, 128, 128);
  wctx.strokeStyle = '#00f0ff';
  wctx.lineWidth = 6;
  wctx.beginPath();
  wctx.arc(64, 64, 46, Math.PI * 0.8, Math.PI * 2.2);
  wctx.stroke();
  wctx.fillStyle = '#38bdf8';
  wctx.font = 'bold 28px monospace';
  wctx.textAlign = 'center';
  wctx.fillText('RUN', 64, 62);
  wctx.fillStyle = '#fbbf24';
  wctx.font = 'bold 18px monospace';
  wctx.fillText('142 BPM', 64, 90);
  const watchFace = new THREE.CanvasTexture(wCanvas);
  watchFace.colorSpace = THREE.SRGBColorSpace;

  // 13. Realistic Furrowed Tree Bark Albedo & Bump Maps (256x256)
  const barkCanvas = document.createElement('canvas');
  barkCanvas.width = 256;
  barkCanvas.height = 256;
  const bkctx = barkCanvas.getContext('2d')!;
  bkctx.fillStyle = '#4e372a';
  bkctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const bx = Math.floor(hashFloat(i * 3 + 71000) * 256);
    const by = Math.floor(hashFloat(i * 3 + 71001) * 256);
    const bh = 18 + Math.floor(hashFloat(i * 3 + 71002) * 46);
    bkctx.fillStyle = i % 3 === 0 ? '#2b1d15' : i % 3 === 1 ? '#684b3a' : '#3d2a1f';
    bkctx.fillRect(bx, by, 3, bh);
  }
  const barkAlbedo = new THREE.CanvasTexture(barkCanvas);
  barkAlbedo.colorSpace = THREE.SRGBColorSpace;
  barkAlbedo.wrapS = THREE.RepeatWrapping;
  barkAlbedo.wrapT = THREE.RepeatWrapping;
  barkAlbedo.repeat.set(2, 2);

  const barkBumpCanvas = document.createElement('canvas');
  barkBumpCanvas.width = 256;
  barkBumpCanvas.height = 256;
  const bkb = barkBumpCanvas.getContext('2d')!;
  bkb.fillStyle = '#808080';
  bkb.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const bx = Math.floor(hashFloat(i * 3 + 71000) * 256);
    const by = Math.floor(hashFloat(i * 3 + 71001) * 256);
    const bh = 18 + Math.floor(hashFloat(i * 3 + 71002) * 46);
    bkb.fillStyle = i % 2 === 0 ? '#2c2c2c' : '#c6c6c6';
    bkb.fillRect(bx, by, 3, bh);
  }
  const barkBump = new THREE.CanvasTexture(barkBumpCanvas);
  barkBump.wrapS = THREE.RepeatWrapping;
  barkBump.wrapT = THREE.RepeatWrapping;
  barkBump.repeat.set(2, 2);

  // 14. Botanical Leaf Cluster Albedo & Bump Maps (crisp dense individual leaves over shaded interior gaps)
  const folCanvas = document.createElement('canvas');
  folCanvas.width = 256;
  folCanvas.height = 256;
  const fctx = folCanvas.getContext('2d')!;
  fctx.fillStyle = '#222824';
  fctx.fillRect(0, 0, 256, 256);
  const folBumpCanvas = document.createElement('canvas');
  folBumpCanvas.width = 256;
  folBumpCanvas.height = 256;
  const fbctx = folBumpCanvas.getContext('2d')!;
  fbctx.fillStyle = '#2c2c2c';
  fbctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 720; i++) {
    const lx = hashFloat(i * 5 + 81000) * 256;
    const ly = hashFloat(i * 5 + 81001) * 256;
    const lr = 4 + hashFloat(i * 5 + 81002) * 6.5;
    const angle = hashFloat(i * 5 + 81003) * Math.PI * 2;
    const shade = 138 + Math.floor(hashFloat(i * 5 + 81004) * 112);

    fctx.save();
    fctx.translate(lx, ly);
    fctx.rotate(angle);
    fctx.fillStyle = `rgb(${shade}, ${Math.min(255, shade + 6)}, ${shade})`;
    fctx.beginPath();
    fctx.ellipse(0, 0, lr * 1.45, lr * 0.72, 0, 0, Math.PI * 2);
    fctx.fill();
    fctx.strokeStyle = 'rgba(20,28,24,0.34)';
    fctx.lineWidth = 0.85;
    fctx.beginPath();
    fctx.moveTo(-lr * 1.15, 0);
    fctx.lineTo(lr * 1.15, 0);
    fctx.stroke();
    fctx.restore();

    fbctx.save();
    fbctx.translate(lx, ly);
    fbctx.rotate(angle);
    fbctx.fillStyle = `rgb(${shade}, ${shade}, ${shade})`;
    fbctx.beginPath();
    fbctx.ellipse(0, 0, lr * 1.45, lr * 0.72, 0, 0, Math.PI * 2);
    fbctx.fill();
    fbctx.restore();
  }
  const foliageAlbedo = new THREE.CanvasTexture(folCanvas);
  foliageAlbedo.colorSpace = THREE.SRGBColorSpace;
  foliageAlbedo.wrapS = THREE.RepeatWrapping;
  foliageAlbedo.wrapT = THREE.RepeatWrapping;
  foliageAlbedo.repeat.set(3, 3);

  const foliageBump = new THREE.CanvasTexture(folBumpCanvas);
  foliageBump.wrapS = THREE.RepeatWrapping;
  foliageBump.wrapT = THREE.RepeatWrapping;
  foliageBump.repeat.set(3, 3);

  // 15. Procedural Cybernetic Robot Titanium/Carbon-Weave Armor Maps (256x256)
  const robCanvas = document.createElement('canvas');
  robCanvas.width = 256;
  robCanvas.height = 256;
  const rbc = robCanvas.getContext('2d')!;
  const robGrad = rbc.createLinearGradient(0, 0, 256, 256);
  robGrad.addColorStop(0, '#2a3444');
  robGrad.addColorStop(0.5, '#3b485e');
  robGrad.addColorStop(1, '#1f2836');
  rbc.fillStyle = robGrad;
  rbc.fillRect(0, 0, 256, 256);
  // Diagonal brushed micro-carbon weave & panel seams
  for (let y = 0; y < 256; y += 8) {
    for (let x = 0; x < 256; x += 8) {
      rbc.fillStyle = (x + y) % 16 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.12)';
      rbc.fillRect(x, y, 4, 4);
    }
  }
  rbc.strokeStyle = 'rgba(0, 240, 255, 0.35)';
  rbc.lineWidth = 2;
  rbc.strokeRect(18, 18, 220, 220);
  rbc.beginPath();
  rbc.moveTo(18, 128);
  rbc.lineTo(74, 128);
  rbc.lineTo(96, 106);
  rbc.lineTo(160, 106);
  rbc.lineTo(182, 128);
  rbc.lineTo(238, 128);
  rbc.stroke();
  const robotArmorAlbedo = new THREE.CanvasTexture(robCanvas);
  robotArmorAlbedo.colorSpace = THREE.SRGBColorSpace;
  robotArmorAlbedo.wrapS = THREE.RepeatWrapping;
  robotArmorAlbedo.wrapT = THREE.RepeatWrapping;
  robotArmorAlbedo.anisotropy = maxAnisotropy;

  const robBumpCanvas = document.createElement('canvas');
  robBumpCanvas.width = 256;
  robBumpCanvas.height = 256;
  const rbb = robBumpCanvas.getContext('2d')!;
  rbb.fillStyle = '#888888';
  rbb.fillRect(0, 0, 256, 256);
  rbb.strokeStyle = '#383838';
  rbb.lineWidth = 4;
  rbb.strokeRect(18, 18, 220, 220);
  rbb.beginPath();
  rbb.moveTo(18, 128);
  rbb.lineTo(74, 128);
  rbb.lineTo(96, 106);
  rbb.lineTo(160, 106);
  rbb.lineTo(182, 128);
  rbb.lineTo(238, 128);
  rbb.stroke();
  const robotArmorBump = new THREE.CanvasTexture(robBumpCanvas);
  robotArmorBump.wrapS = THREE.RepeatWrapping;
  robotArmorBump.wrapT = THREE.RepeatWrapping;

  // 16. Procedural Lunar Crater Texture for Dynamic Night/Evening Moon
  const moonCanvas = document.createElement('canvas');
  moonCanvas.width = 256;
  moonCanvas.height = 256;
  const mctx = moonCanvas.getContext('2d')!;
  mctx.fillStyle = '#e2e8f0';
  mctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 48; i++) {
    const mx = hashFloat(i * 4 + 91000) * 256;
    const my = hashFloat(i * 4 + 91001) * 256;
    const mr = 5 + hashFloat(i * 4 + 91002) * 22;
    const g = mctx.createRadialGradient(mx, my, 1, mx, my, mr);
    g.addColorStop(0, 'rgba(100, 116, 139, 0.42)');
    g.addColorStop(0.75, 'rgba(148, 163, 184, 0.25)');
    g.addColorStop(1, 'rgba(226, 232, 240, 0)');
    mctx.fillStyle = g;
    mctx.beginPath();
    mctx.arc(mx, my, mr, 0, Math.PI * 2);
    mctx.fill();
  }
  const moonAlbedo = new THREE.CanvasTexture(moonCanvas);
  moonAlbedo.colorSpace = THREE.SRGBColorSpace;

  // 17. Soft Radial Contact Shadow
  const shadCanvas = document.createElement('canvas');
  shadCanvas.width = 128;
  shadCanvas.height = 128;
  const sctx = shadCanvas.getContext('2d')!;
  const grad = sctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.6, 'rgba(0, 0, 0, 0.28)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shadCanvas);

  // 18. Soft Radial Streetlight Road Pool Glow
  const lpCanvas = document.createElement('canvas');
  lpCanvas.width = 128;
  lpCanvas.height = 128;
  const lpctx = lpCanvas.getContext('2d')!;
  const lpGrad = lpctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  lpGrad.addColorStop(0, 'rgba(255, 244, 214, 0.95)');
  lpGrad.addColorStop(0.32, 'rgba(255, 214, 130, 0.52)');
  lpGrad.addColorStop(0.68, 'rgba(255, 185, 80, 0.16)');
  lpGrad.addColorStop(1, 'rgba(255, 175, 60, 0)');
  lpctx.fillStyle = lpGrad;
  lpctx.fillRect(0, 0, 128, 128);
  const lightPool = new THREE.CanvasTexture(lpCanvas);
  lightPool.colorSpace = THREE.SRGBColorSpace;

  // 19. Soft Volumetric Streetlight Cone Beam (fades smoothly vertically & along cylinder edges)
  const lbCanvas = document.createElement('canvas');
  lbCanvas.width = 128;
  lbCanvas.height = 128;
  const lbctx = lbCanvas.getContext('2d')!;
  const lbGrad = lbctx.createLinearGradient(0, 0, 0, 128);
  lbGrad.addColorStop(0.0, 'rgba(255, 240, 200, 0.85)');
  lbGrad.addColorStop(0.28, 'rgba(255, 215, 130, 0.42)');
  lbGrad.addColorStop(0.7, 'rgba(255, 195, 95, 0.12)');
  lbGrad.addColorStop(1.0, 'rgba(255, 180, 75, 0.0)');
  lbctx.fillStyle = lbGrad;
  lbctx.fillRect(0, 0, 128, 128);
  const lightBeam = new THREE.CanvasTexture(lbCanvas);
  lightBeam.colorSpace = THREE.SRGBColorSpace;

  // 20. Futuristic Cyber-Runic Glyph Pillar Texture (256x256)
  const runeCanvas = document.createElement('canvas');
  runeCanvas.width = 256;
  runeCanvas.height = 256;
  const rnctx = runeCanvas.getContext('2d')!;
  rnctx.fillStyle = '#090e1c';
  rnctx.fillRect(0, 0, 256, 256);

  // Subtle circuit board trace grid
  rnctx.strokeStyle = 'rgba(14, 165, 233, 0.22)';
  rnctx.lineWidth = 2;
  for (let i = 16; i < 256; i += 32) {
    rnctx.beginPath();
    rnctx.moveTo(i, 0);
    rnctx.lineTo(i, 256);
    rnctx.stroke();
  }

  // Luminous geometric runic seal rings & glyphs
  rnctx.strokeStyle = '#00f0ff';
  rnctx.lineWidth = 5;
  rnctx.beginPath();
  rnctx.arc(128, 128, 86, 0, Math.PI * 2);
  rnctx.stroke();

  rnctx.strokeStyle = '#fbbf24';
  rnctx.lineWidth = 3.5;
  rnctx.beginPath();
  rnctx.arc(128, 128, 62, 0, Math.PI * 2);
  rnctx.stroke();

  // Inner runic star-hexagram & directional energy chevrons
  rnctx.strokeStyle = '#38bdf8';
  rnctx.lineWidth = 4;
  rnctx.beginPath();
  for (let k = 0; k < 6; k++) {
    const a1 = (k * Math.PI) / 3 - Math.PI / 2;
    const a2 = ((k + 2) * Math.PI) / 3 - Math.PI / 2;
    rnctx.moveTo(128 + Math.cos(a1) * 76, 128 + Math.sin(a1) * 76);
    rnctx.lineTo(128 + Math.cos(a2) * 76, 128 + Math.sin(a2) * 76);
  }
  rnctx.stroke();

  // Vertical runic bar glyphs top & bottom
  rnctx.fillStyle = '#00f0ff';
  for (const ry of [24, 218]) {
    rnctx.fillRect(46, ry, 44, 10);
    rnctx.fillRect(106, ry - 4, 44, 18);
    rnctx.fillRect(166, ry, 44, 10);
  }
  const runicGlyph = new THREE.CanvasTexture(runeCanvas);
  runicGlyph.colorSpace = THREE.SRGBColorSpace;
  runicGlyph.wrapS = THREE.RepeatWrapping;
  runicGlyph.wrapT = THREE.RepeatWrapping;

  // 21. Colorful Classic Sidewalk Cafe Striped Umbrella Canopy Texture
  const umbCanvas = document.createElement('canvas');
  umbCanvas.width = 256;
  umbCanvas.height = 128;
  const uctx = umbCanvas.getContext('2d')!;
  const stripeColors = ['#ef4444', '#fef3c7', '#0ea5e9', '#fef3c7', '#f59e0b', '#fef3c7'];
  const sw = 256 / stripeColors.length;
  for (let i = 0; i < stripeColors.length; i++) {
    uctx.fillStyle = stripeColors[i];
    uctx.fillRect(i * sw, 0, Math.ceil(sw), 128);
  }
  uctx.fillStyle = '#0f172a';
  uctx.fillRect(0, 114, 256, 14);
  const cafeUmbrella = new THREE.CanvasTexture(umbCanvas);
  cafeUmbrella.colorSpace = THREE.SRGBColorSpace;
  cafeUmbrella.wrapS = THREE.RepeatWrapping;

  // 22. Roadside 3D Squad Arena Cyber-Billboard CanvasTexture (768x256)
  const sectorBillboardCanvas = document.createElement('canvas');
  sectorBillboardCanvas.width = 768;
  sectorBillboardCanvas.height = 256;
  drawSquadArenaBillboard(sectorBillboardCanvas);
  const sectorBillboard = new THREE.CanvasTexture(sectorBillboardCanvas);
  sectorBillboard.colorSpace = THREE.SRGBColorSpace;
  sectorBillboard.anisotropy = maxAnisotropy;

  // 23. Holographic Metro Information Kiosk Display Texture (256x384)
  const holoCanvas = document.createElement('canvas');
  holoCanvas.width = 256;
  holoCanvas.height = 384;
  const hktx = holoCanvas.getContext('2d')!;
  const hkGrad = hktx.createLinearGradient(0, 0, 0, 384);
  hkGrad.addColorStop(0, 'rgba(8, 36, 72, 0.92)');
  hkGrad.addColorStop(0.5, 'rgba(12, 62, 108, 0.85)');
  hkGrad.addColorStop(1, 'rgba(6, 28, 56, 0.94)');
  hktx.fillStyle = hkGrad;
  hktx.fillRect(0, 0, 256, 384);

  // Horizontal holographic scanlines
  hktx.fillStyle = 'rgba(56, 189, 248, 0.14)';
  for (let sy = 8; sy < 384; sy += 8) {
    hktx.fillRect(10, sy, 236, 2);
  }

  // Outer glowing cyan/amber holographic bezel
  hktx.strokeStyle = '#22d3ee';
  hktx.lineWidth = 4;
  hktx.strokeRect(10, 10, 236, 364);
  hktx.strokeStyle = '#f59e0b';
  hktx.lineWidth = 2;
  hktx.strokeRect(18, 18, 220, 348);

  // Header & live metro telemetry
  hktx.fillStyle = '#67e8f9';
  hktx.font = 'bold 20px sans-serif';
  hktx.textAlign = 'center';
  hktx.fillText('METRO INFO // 04', 128, 46);
  hktx.fillStyle = '#fbbf24';
  hktx.font = 'bold 13px monospace';
  hktx.fillText('LIVE TRANSIT & SECTOR MAP', 128, 68);

  // Vector Metro Transit Route Map Network
  hktx.strokeStyle = '#38bdf8';
  hktx.lineWidth = 4;
  hktx.beginPath();
  hktx.moveTo(48, 120);
  hktx.lineTo(128, 152);
  hktx.lineTo(206, 118);
  hktx.moveTo(128, 152);
  hktx.lineTo(128, 232);
  hktx.lineTo(66, 268);
  hktx.moveTo(128, 232);
  hktx.lineTo(196, 272);
  hktx.stroke();

  const metroNodes: Array<[number, number, string]> = [
    [48, 120, '#38bdf8'],
    [128, 152, '#facc15'],
    [206, 118, '#f472b6'],
    [128, 232, '#22d3ee'],
    [66, 268, '#34d399'],
    [196, 272, '#fb923c'],
  ];
  for (const [nx, ny, nColor] of metroNodes) {
    hktx.fillStyle = nColor;
    hktx.beginPath();
    hktx.arc(nx, ny, 9, 0, Math.PI * 2);
    hktx.fill();
    hktx.strokeStyle = '#ffffff';
    hktx.lineWidth = 2;
    hktx.stroke();
  }

  // Bottom route bar readouts
  hktx.fillStyle = 'rgba(14, 165, 233, 0.25)';
  hktx.fillRect(28, 300, 200, 50);
  hktx.fillStyle = '#e0f2fe';
  hktx.font = 'bold 14px monospace';
  hktx.fillText('LINE A: 2 MIN  ·  ON TIME', 128, 322);
  hktx.fillStyle = '#34d399';
  hktx.fillText('SOLAR GRID: 98% CLEAN', 128, 342);

  const holoKioskMap = new THREE.CanvasTexture(holoCanvas);
  holoKioskMap.colorSpace = THREE.SRGBColorSpace;
  holoKioskMap.anisotropy = maxAnisotropy;

  // 24. Smart Digital Dustbin & E-Waste Display Panel Texture (128x128)
  const binCanvas = document.createElement('canvas');
  binCanvas.width = 128;
  binCanvas.height = 128;
  const binCtx = binCanvas.getContext('2d')!;
  binCtx.fillStyle = '#071322';
  binCtx.fillRect(0, 0, 128, 128);
  binCtx.strokeStyle = '#10b981';
  binCtx.lineWidth = 5;
  binCtx.strokeRect(6, 6, 116, 116);
  binCtx.fillStyle = '#34d399';
  binCtx.font = 'bold 16px sans-serif';
  binCtx.textAlign = 'center';
  binCtx.fillText('RECYCLE', 64, 34);
  binCtx.fillStyle = '#38bdf8';
  binCtx.font = 'bold 14px monospace';
  binCtx.fillText('E-WASTE', 64, 56);
  // Digital fill level LED bars
  const barColors = ['#10b981', '#10b981', '#22d3ee', '#334155'];
  for (let b = 0; b < 4; b++) {
    binCtx.fillStyle = barColors[b];
    binCtx.fillRect(22 + b * 22, 74, 16, 30);
  }
  const digitalBinMap = new THREE.CanvasTexture(binCanvas);
  digitalBinMap.colorSpace = THREE.SRGBColorSpace;
  digitalBinMap.anisotropy = maxAnisotropy;

  return {
    roadAlbedo,
    roadBump,
    roadRoughness,
    sidewalkAlbedo,
    sidewalkBump,
    busSide,
    hazardStripe,
    buildingGlass,
    buildingConcrete,
    neonSigns,
    sectorBillboard,
    skinAlbedo,
    skinBump,
    skinRoughness,
    nailAlbedo,
    sleeveAlbedo,
    watchFace,
    barkAlbedo,
    barkBump,
    foliageAlbedo,
    foliageBump,
    robotArmorAlbedo,
    robotArmorBump,
    moonAlbedo,
    contactShadow,
    lightPool,
    lightBeam,
    runicGlyph,
    cafeUmbrella,
    holoKioskMap,
    digitalBinMap,
  };
}
