import * as THREE from 'three';
import type { SharedAssets } from './models';
import type { ProceduralTextures } from './textures';

/**
 * PUBG-inspired sunlit Indian small-town daylight city environment.
 * Real 3D buildings, petrol pump ("FUEL"), elevated "RGM" water tower, bell spire,
 * weathered SUV/sedan, lush trees, utility poles, rolling 3D grassy hills,
 * hilltop radio mast, cargo plane & drifting parachutist.
 * Zero neon, zero cyberpunk, zero futuristic skyscrapers.
 */

export interface DaylightCityTextures {
  plasterWalls: THREE.CanvasTexture[];
  plasterBump: THREE.CanvasTexture;
  terracottaRoof: THREE.CanvasTexture;
  fuelFascia: THREE.CanvasTexture;
  rgmMural: THREE.CanvasTexture;
  playRgmSign: THREE.CanvasTexture;
  waterTowerTank: THREE.CanvasTexture;
  shopShutter: THREE.CanvasTexture;
  roadsideGrass: THREE.CanvasTexture;
  jerseyBarrier: THREE.CanvasTexture;
  leafCanopy: THREE.CanvasTexture;
  hillDetail: THREE.CanvasTexture;
  highwaySign: THREE.CanvasTexture;
  busStopSign: THREE.CanvasTexture;
  windowFacade: THREE.CanvasTexture;
  barkDetail: THREE.CanvasTexture;
  roofBump: THREE.CanvasTexture;
  allTextures: THREE.CanvasTexture[];
  dispose: () => void;
}

export interface DaylightCityMaterials {
  plasterMats: THREE.MeshStandardMaterial[];
  roofTileMat: THREE.MeshStandardMaterial;
  concreteWallMat: THREE.MeshStandardMaterial;
  darkConcreteMat: THREE.MeshStandardMaterial;
  shutterMat: THREE.MeshStandardMaterial;
  windowDarkMat: THREE.MeshStandardMaterial;
  fuelRedMat: THREE.MeshStandardMaterial;
  fuelFasciaMat: THREE.MeshStandardMaterial;
  fuelWhiteMat: THREE.MeshStandardMaterial;
  rgmMuralMat: THREE.MeshStandardMaterial;
  playRgmSignMat: THREE.MeshStandardMaterial;
  waterTankMat: THREE.MeshStandardMaterial;
  rustySteelMat: THREE.MeshStandardMaterial;
  woodMat: THREE.MeshStandardMaterial;
  blueDrumMat: THREE.MeshStandardMaterial;
  rustDrumMat: THREE.MeshStandardMaterial;
  tarpBlueMat: THREE.MeshStandardMaterial;
  suvOliveMat: THREE.MeshStandardMaterial;
  sedanBlueMat: THREE.MeshStandardMaterial;
  tireMat: THREE.MeshStandardMaterial;
  glassMat: THREE.MeshStandardMaterial;
  barkMat: THREE.MeshStandardMaterial;
  leafMats: THREE.MeshStandardMaterial[];
  grassSoilMat: THREE.MeshStandardMaterial;
  grassBladeMat: THREE.MeshStandardMaterial;
  hillDetailMat: THREE.MeshStandardMaterial;
  jerseyMat: THREE.MeshStandardMaterial;
  blackTankMat: THREE.MeshStandardMaterial;
  copperSpireMat: THREE.MeshStandardMaterial;
  awningMats: THREE.MeshStandardMaterial[];
  wireMat: THREE.MeshBasicMaterial;
  highwaySignMat: THREE.MeshStandardMaterial;
  busStopSignMat: THREE.MeshStandardMaterial;
  busCreamMat: THREE.MeshStandardMaterial;
  busMaroonMat: THREE.MeshStandardMaterial;
  truckYellowMat: THREE.MeshStandardMaterial;
  truckCanvasMat: THREE.MeshStandardMaterial;
  headlightMat: THREE.MeshStandardMaterial;
  taillightMat: THREE.MeshStandardMaterial;
}

export interface DaylightRollingHillsRig {
  group: THREE.Group;
  update: (dt: number, timeSec: number) => void;
  dispose: () => void;
}

export interface SkyPlaneAndParachuteRig {
  group: THREE.Group;
  update: (dt: number, timeSec: number, refZ: number) => void;
  dispose: () => void;
}

function makeSeededRand(seed: number): () => number {
  let s = (Math.abs(Math.floor(seed)) * 2654435761) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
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

function makePlaceholderTex(hex: number, isSrgb = true): THREE.DataTexture {
  const r = (hex >> 16) & 255;
  const g = (hex >> 8) & 255;
  const b = hex & 255;
  const data = new Uint8Array([r, g, b, 255]);
  const tex = new THREE.DataTexture(data, 1, 1);
  if (isSrgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function finalizeCanvasTex(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
  isSrgb = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (isSrgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = repeatX > 1 || repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatX > 1 || repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, Math.max(1, anisotropy));
  tex.needsUpdate = true;
  return tex;
}

export function createDaylightCityTextures(maxAnisotropy = 4): DaylightCityTextures {
  const allTextures: THREE.CanvasTexture[] = [];

  // 1. Weathered Indian small-town plastered building walls (warm ochre, sun-bleached cream, terracotta-peach, dusty stone)
  const wallPalettes = [
    { base: '#c9a36f', stain: '#8f6b3e', damp: '#5e4e39', seed: 11 }, // rich warm ochre
    { base: '#d4c5aa', stain: '#9d8c70', damp: '#5f584b', seed: 23 }, // weathered cream stone
    { base: '#c2835f', stain: '#874f32', damp: '#563c2e', seed: 37 }, // deep terracotta plaster
    { base: '#aba79c', stain: '#747065', damp: '#4f4c45', seed: 53 }, // aged concrete grey
  ];
  const plasterWalls: THREE.CanvasTexture[] = [];
  for (const pal of wallPalettes) {
    const c = makeCanvas(512, 512);
    if (!c) {
      plasterWalls.push(makePlaceholderTex(0xd8c39d) as unknown as THREE.CanvasTexture);
      continue;
    }
    const { ctx, canvas } = c;
    const rand = makeSeededRand(pal.seed);
    ctx.fillStyle = pal.base;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle horizontal concrete slab bands between stories
    ctx.fillStyle = 'rgba(72,60,46,0.12)';
    for (const bandY of [168, 340]) {
      ctx.fillRect(0, bandY, 512, 10);
      ctx.fillStyle = 'rgba(255,244,226,0.1)';
      ctx.fillRect(0, bandY + 10, 512, 4);
      ctx.fillStyle = 'rgba(72,60,46,0.12)';
    }

    // Richer weathered plaster mottling & peeling patches
    for (let i = 0; i < 820; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const r = 6 + rand() * 34;
      ctx.fillStyle = rand() > 0.45 ? pal.stain : '#f5ece0';
      ctx.globalAlpha = 0.035 + rand() * 0.065;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Rain drip weathering streaks near top & damp grime along foundation bottom
    ctx.globalAlpha = 0.16;
    for (let i = 0; i < 64; i++) {
      const x = rand() * 512;
      const h = 44 + rand() * 165;
      ctx.fillStyle = pal.damp;
      ctx.fillRect(x, 0, 2 + rand() * 8, h);
    }
    // Occasional chipped plaster exposing warm aged clay brick patches underneath
    ctx.globalAlpha = 0.24;
    for (let p = 0; p < 5; p++) {
      const bx = 32 + rand() * 420;
      const by = 48 + rand() * 340;
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 3; col++) {
          ctx.fillStyle = (row + col) % 2 === 0 ? '#914d36' : '#7b3f2b';
          ctx.fillRect(bx + col * 14 + (row % 2) * 6, by + row * 8, 12, 6);
        }
      }
    }
    const botGrad = ctx.createLinearGradient(0, 388, 0, 512);
    botGrad.addColorStop(0, 'rgba(70,60,46,0)');
    botGrad.addColorStop(1, 'rgba(54,44,32,0.52)');
    ctx.globalAlpha = 1;
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, 388, 512, 124);

    // Fine HD stucco grain + weathered cracks
    ctx.fillStyle = '#000000';
    for (let i = 0; i < 2200; i++) {
      ctx.globalAlpha = 0.032;
      ctx.fillRect(rand() * 512, rand() * 512, 1.8, 1.8);
    }
    ctx.strokeStyle = '#534636';
    ctx.globalAlpha = 0.3;
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      let cx = 36 + rand() * 440;
      let cy = 48 + rand() * 380;
      ctx.moveTo(cx, cy);
      for (let s = 0; s < 6; s++) {
        cx += (rand() - 0.5) * 32;
        cy += rand() * 28;
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    const t = finalizeCanvasTex(canvas, maxAnisotropy, 1, 1, true);
    plasterWalls.push(t);
    allTextures.push(t);
  }

  // 2. High-detail layered plaster & masonry bump relief (256x256)
  let plasterBump: THREE.CanvasTexture;
  const pb = makeCanvas(256, 256);
  if (pb) {
    const rand = makeSeededRand(99);
    pb.ctx.fillStyle = '#808080';
    pb.ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 420; i++) {
      const v = Math.floor(104 + rand() * 48);
      pb.ctx.fillStyle = `rgba(${v},${v},${v},0.45)`;
      pb.ctx.beginPath();
      pb.ctx.arc(rand() * 256, rand() * 256, 4 + rand() * 14, 0, Math.PI * 2);
      pb.ctx.fill();
    }
    for (let i = 0; i < 4200; i++) {
      const v = Math.floor(72 + rand() * 112);
      pb.ctx.fillStyle = `rgb(${v},${v},${v})`;
      pb.ctx.fillRect(rand() * 256, rand() * 256, 2, 2);
    }
    // Hairline plaster crack grooves
    pb.ctx.strokeStyle = '#383838';
    pb.ctx.lineWidth = 1.4;
    for (let c = 0; c < 6; c++) {
      let cx = rand() * 256;
      let cy = rand() * 256;
      pb.ctx.beginPath();
      pb.ctx.moveTo(cx, cy);
      for (let s = 0; s < 5; s++) {
        cx += (rand() - 0.5) * 28;
        cy += rand() * 24;
        pb.ctx.lineTo(cx, cy);
      }
      pb.ctx.stroke();
    }
    plasterBump = finalizeCanvasTex(pb.canvas, maxAnisotropy, 2, 2, false);
    allTextures.push(plasterBump);
  } else {
    plasterBump = makePlaceholderTex(0x808080, false) as unknown as THREE.CanvasTexture;
  }

  // 3. Curved weathered terracotta barrel-tile roof + matching bump map
  let terracottaRoof: THREE.CanvasTexture;
  let roofBump: THREE.CanvasTexture;
  const rf = makeCanvas(256, 256);
  const rb = makeCanvas(256, 256);
  if (rf && rb) {
    const rand = makeSeededRand(131);
    rf.ctx.fillStyle = '#7c341f';
    rf.ctx.fillRect(0, 0, 256, 256);
    rb.ctx.fillStyle = '#303030';
    rb.ctx.fillRect(0, 0, 256, 256);
    const tileW = 16;
    const tileH = 22;
    for (let y = 0; y < 256; y += tileH) {
      const offset = (Math.floor(y / tileH) % 2) * (tileW * 0.5);
      for (let x = -tileW; x < 256 + tileW; x += tileW) {
        const tx = x + offset;
        const shade = Math.floor((rand() - 0.5) * 34);
        const r = Math.min(220, Math.max(92, 166 + shade));
        const g = Math.min(130, Math.max(46, 76 + Math.floor(shade * 0.5)));
        const b = Math.min(92, Math.max(26, 44 + Math.floor(shade * 0.35)));
        const tg = rf.ctx.createLinearGradient(tx, y, tx + tileW, y);
        tg.addColorStop(0, `rgb(${Math.max(0, r - 28)},${Math.max(0, g - 16)},${Math.max(0, b - 10)})`);
        tg.addColorStop(0.42, `rgb(${Math.min(255, r + 24)},${Math.min(255, g + 14)},${Math.min(255, b + 8)})`);
        tg.addColorStop(1, `rgb(${Math.max(0, r - 38)},${Math.max(0, g - 22)},${Math.max(0, b - 14)})`);
        rf.ctx.fillStyle = tg;
        rf.ctx.fillRect(tx, y, tileW - 1, tileH - 2);
        // Subtle moss / soot weathering specks
        if (rand() > 0.72) {
          rf.ctx.fillStyle = 'rgba(64,74,42,0.34)';
          rf.ctx.fillRect(tx + 2, y + tileH - 8, 6 + rand() * 5, 5);
        }
        rf.ctx.fillStyle = 'rgba(28,12,8,0.48)';
        rf.ctx.fillRect(tx, y + tileH - 3, tileW, 3);

        const bg = rb.ctx.createLinearGradient(tx, y, tx + tileW, y);
        bg.addColorStop(0, '#444444');
        bg.addColorStop(0.45, '#e6e6e6');
        bg.addColorStop(1, '#323232');
        rb.ctx.fillStyle = bg;
        rb.ctx.fillRect(tx, y, tileW - 1, tileH - 2);
      }
    }
    terracottaRoof = finalizeCanvasTex(rf.canvas, maxAnisotropy, 3, 2, true);
    roofBump = finalizeCanvasTex(rb.canvas, maxAnisotropy, 3, 2, false);
    allTextures.push(terracottaRoof, roofBump);
  } else {
    terracottaRoof = makePlaceholderTex(0xa84e30) as unknown as THREE.CanvasTexture;
    roofBump = makePlaceholderTex(0x808080, false) as unknown as THREE.CanvasTexture;
  }

  // 4. Red-canopy "FUEL" petrol pump fascia sign
  let fuelFascia: THREE.CanvasTexture;
  const ff = makeCanvas(512, 96);
  if (ff) {
    const { ctx, canvas } = ff;
    const g = ctx.createLinearGradient(0, 0, 0, 96);
    g.addColorStop(0, '#9f2a22');
    g.addColorStop(0.5, '#b6342a');
    g.addColorStop(1, '#7c1f1a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 96);
    // Crisp lower cream band & subtle weathered scuffs
    ctx.fillStyle = '#e8dfd1';
    ctx.fillRect(0, 78, 512, 10);
    ctx.fillStyle = 'rgba(30,15,12,0.22)';
    const rand = makeSeededRand(211);
    for (let i = 0; i < 140; i++) {
      ctx.fillRect(rand() * 512, rand() * 96, 2 + rand() * 14, 1 + rand() * 4);
    }
    ctx.fillStyle = '#faf5ea';
    ctx.font = '900 54px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FUEL', 256, 44);
    fuelFascia = finalizeCanvasTex(canvas, maxAnisotropy, 1, 1, true);
    allTextures.push(fuelFascia);
  } else {
    fuelFascia = makePlaceholderTex(0xaa2e25) as unknown as THREE.CanvasTexture;
  }

  // 5. Painted building mural: "RGM / RUNNER GROUND"
  let rgmMural: THREE.CanvasTexture;
  const rm = makeCanvas(384, 256);
  if (rm) {
    const { ctx, canvas } = rm;
    ctx.fillStyle = '#25292e';
    ctx.fillRect(0, 0, 384, 256);
    const rand = makeSeededRand(307);
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 220; i++) {
      ctx.globalAlpha = 0.03;
      ctx.fillRect(rand() * 384, rand() * 256, 4 + rand() * 20, 2 + rand() * 6);
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(244,199,79,0.5)';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, 364, 236);
    ctx.fillStyle = '#f4c542';
    ctx.font = '900 96px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('RGM', 192, 92);
    ctx.fillStyle = '#f1ede4';
    ctx.font = '800 38px system-ui, -apple-system, sans-serif';
    ctx.fillText('RUNNER', 192, 166);
    ctx.fillText('GROUND', 192, 208);
    rgmMural = finalizeCanvasTex(canvas, maxAnisotropy, 1, 1, true);
    allTextures.push(rgmMural);
  } else {
    rgmMural = makePlaceholderTex(0x282d32) as unknown as THREE.CanvasTexture;
  }

  // 6. Roadside concrete hoarding: "PLAY RGM"
  let playRgmSign: THREE.CanvasTexture;
  const pr = makeCanvas(256, 384);
  if (pr) {
    const { ctx, canvas } = pr;
    const bg = ctx.createLinearGradient(0, 0, 0, 384);
    bg.addColorStop(0, '#364b59');
    bg.addColorStop(0.6, '#273138');
    bg.addColorStop(1, '#1a2024');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 384);
    // Warm sunlit silhouette stripe
    ctx.fillStyle = '#d49d44';
    ctx.fillRect(16, 20, 224, 10);
    ctx.fillStyle = '#f4e7c5';
    ctx.font = '800 28px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CITY SPRINT', 128, 66);
    // Stylized mountain + road emblem
    ctx.fillStyle = '#4e6c78';
    ctx.beginPath();
    ctx.moveTo(22, 210);
    ctx.lineTo(94, 118);
    ctx.lineTo(154, 180);
    ctx.lineTo(202, 136);
    ctx.lineTo(234, 210);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e7c15a';
    ctx.font = '900 48px system-ui, sans-serif';
    ctx.fillText('PLAY', 128, 272);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 66px system-ui, sans-serif';
    ctx.fillText('RGM', 128, 336);
    playRgmSign = finalizeCanvasTex(canvas, maxAnisotropy, 1, 1, true);
    allTextures.push(playRgmSign);
  } else {
    playRgmSign = makePlaceholderTex(0x2c3e4c) as unknown as THREE.CanvasTexture;
  }

  // 7. Elevated Water Tower tank texture with bold weathered "RGM"
  let waterTowerTank: THREE.CanvasTexture;
  const wt = makeCanvas(512, 192);
  if (wt) {
    const { ctx, canvas } = wt;
    ctx.fillStyle = '#b9b4aa';
    ctx.fillRect(0, 0, 512, 192);
    const rand = makeSeededRand(401);
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = rand() > 0.5 ? '#8e877b' : '#73604a';
      ctx.globalAlpha = 0.14 + rand() * 0.12;
      ctx.fillRect(rand() * 512, rand() * 48, 3 + rand() * 8, 40 + rand() * 130);
    }
    ctx.globalAlpha = 1;
    // Steel banding rings
    ctx.fillStyle = '#6f6c66';
    ctx.fillRect(0, 12, 512, 8);
    ctx.fillRect(0, 170, 512, 10);
    ctx.fillStyle = '#1f2328';
    ctx.font = '900 64px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('RGM', 128, 96);
    ctx.fillText('RGM', 384, 96);
    waterTowerTank = finalizeCanvasTex(canvas, maxAnisotropy, 1, 1, true);
    allTextures.push(waterTowerTank);
  } else {
    waterTowerTank = makePlaceholderTex(0xb5b0a5) as unknown as THREE.CanvasTexture;
  }

  // 8. Corrugated rolling shop shutter texture
  let shopShutter: THREE.CanvasTexture;
  const ss = makeCanvas(128, 128);
  if (ss) {
    ss.ctx.fillStyle = '#707b82';
    ss.ctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 8) {
      ss.ctx.fillStyle = '#8b969e';
      ss.ctx.fillRect(0, y, 128, 3);
      ss.ctx.fillStyle = '#4e585f';
      ss.ctx.fillRect(0, y + 5, 128, 3);
    }
    shopShutter = finalizeCanvasTex(ss.canvas, maxAnisotropy, 1, 1, true);
    allTextures.push(shopShutter);
  } else {
    shopShutter = makePlaceholderTex(0x707b82) as unknown as THREE.CanvasTexture;
  }

  // 9. High-detail sunlit olive-green roadside grass, tufted blades, pebbles & dusty earth (512x512)
  let roadsideGrass: THREE.CanvasTexture;
  const gr = makeCanvas(512, 512);
  if (gr) {
    const rand = makeSeededRand(509);
    gr.ctx.fillStyle = '#6c7a44';
    gr.ctx.fillRect(0, 0, 512, 512);
    // Natural soil/dry grass patches
    for (let i = 0; i < 900; i++) {
      const pick = rand();
      gr.ctx.fillStyle = pick < 0.32 ? '#8b8450' : pick < 0.68 ? '#516332' : '#9c8c64';
      gr.ctx.globalAlpha = 0.22 + rand() * 0.22;
      gr.ctx.beginPath();
      gr.ctx.arc(rand() * 512, rand() * 512, 4 + rand() * 20, 0, Math.PI * 2);
      gr.ctx.fill();
    }
    // Crisp sunlit & shadowed tufted grass blades
    for (let b = 0; b < 3200; b++) {
      const bx = rand() * 512;
      const by = rand() * 512;
      const bl = 3 + rand() * 7;
      gr.ctx.strokeStyle = rand() > 0.45 ? '#8ca052' : '#3d4c25';
      gr.ctx.globalAlpha = 0.48 + rand() * 0.35;
      gr.ctx.lineWidth = 1.1;
      gr.ctx.beginPath();
      gr.ctx.moveTo(bx, by);
      gr.ctx.lineTo(bx + (rand() - 0.5) * 4, by - bl);
      gr.ctx.stroke();
    }
    // Tiny scattered limestone/gravel pebbles along verge
    for (let p = 0; p < 180; p++) {
      gr.ctx.fillStyle = rand() > 0.5 ? '#b4ab97' : '#7b7466';
      gr.ctx.globalAlpha = 0.55;
      gr.ctx.fillRect(rand() * 512, rand() * 512, 2 + rand() * 2.5, 2);
    }
    gr.ctx.globalAlpha = 1;
    roadsideGrass = finalizeCanvasTex(gr.canvas, maxAnisotropy, 12, 12, true);
    allTextures.push(roadsideGrass);
  } else {
    roadsideGrass = makePlaceholderTex(0x737f4a) as unknown as THREE.CanvasTexture;
  }

  // 10. Weathered pale concrete Jersey barrier texture
  let jerseyBarrier: THREE.CanvasTexture;
  const jb = makeCanvas(256, 96);
  if (jb) {
    const rand = makeSeededRand(617);
    jb.ctx.fillStyle = '#bfb9ac';
    jb.ctx.fillRect(0, 0, 256, 96);
    // Scuffs & grime
    for (let i = 0; i < 160; i++) {
      jb.ctx.fillStyle = rand() > 0.5 ? '#8d877a' : '#d6d0c4';
      jb.ctx.globalAlpha = 0.16;
      jb.ctx.fillRect(rand() * 256, rand() * 96, 4 + rand() * 18, 2 + rand() * 8);
    }
    jb.ctx.globalAlpha = 0.8;
    // Faded yellow/black warning ends
    for (const bx of [8, 212]) {
      jb.ctx.fillStyle = '#d19b30';
      jb.ctx.fillRect(bx, 18, 36, 18);
      jb.ctx.fillStyle = '#2d2d2d';
      jb.ctx.fillRect(bx + 12, 18, 12, 18);
    }
    jb.ctx.globalAlpha = 1;
    jerseyBarrier = finalizeCanvasTex(jb.canvas, maxAnisotropy, 1, 1, true);
    allTextures.push(jerseyBarrier);
  } else {
    jerseyBarrier = makePlaceholderTex(0xbcb6a8) as unknown as THREE.CanvasTexture;
  }

  // 11. Dappled realistic tree foliage leaf-cluster texture (rich dark crevices + sunlit emerald/olive leaves)
  let leafCanopy: THREE.CanvasTexture;
  const lc = makeCanvas(256, 256);
  if (lc) {
    const rand = makeSeededRand(733);
    lc.ctx.fillStyle = '#2f4520';
    lc.ctx.fillRect(0, 0, 256, 256);
    const leafTones = ['#263a19', '#385224', '#4a6b2d', '#5d8136', '#72943e', '#86a247'];
    for (let i = 0; i < 1100; i++) {
      lc.ctx.save();
      lc.ctx.translate(rand() * 256, rand() * 256);
      lc.ctx.rotate(rand() * Math.PI * 2);
      lc.ctx.fillStyle = leafTones[Math.floor(rand() * leafTones.length)];
      lc.ctx.globalAlpha = 0.78 + rand() * 0.22;
      lc.ctx.beginPath();
      lc.ctx.ellipse(0, 0, 4 + rand() * 6, 2 + rand() * 3.5, 0, 0, Math.PI * 2);
      lc.ctx.fill();
      lc.ctx.restore();
    }
    lc.ctx.globalAlpha = 1;
    leafCanopy = finalizeCanvasTex(lc.canvas, maxAnisotropy, 2, 2, true);
    allTextures.push(leafCanopy);
  } else {
    leafCanopy = makePlaceholderTex(0x4a6b2d) as unknown as THREE.CanvasTexture;
  }

  // 12. High-detail rocky forest hill terrain texture (breaks up smooth vertex colors like PUBG slopes)
  let hillDetail: THREE.CanvasTexture;
  const hd = makeCanvas(256, 256);
  if (hd) {
    const rand = makeSeededRand(887);
    hd.ctx.fillStyle = '#b9bfae';
    hd.ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 950; i++) {
      const pick = rand();
      hd.ctx.fillStyle = pick < 0.35 ? '#7a8466' : pick < 0.7 ? '#9ca08b' : '#c6bda8';
      hd.ctx.globalAlpha = 0.22 + rand() * 0.2;
      hd.ctx.beginPath();
      hd.ctx.arc(rand() * 256, rand() * 256, 2 + rand() * 14, 0, Math.PI * 2);
      hd.ctx.fill();
    }
    hd.ctx.globalAlpha = 0.16;
    for (let i = 0; i < 240; i++) {
      hd.ctx.fillStyle = '#4e5540';
      hd.ctx.fillRect(rand() * 256, rand() * 256, 4 + rand() * 12, 1 + rand() * 3);
    }
    hd.ctx.globalAlpha = 1;
    hillDetail = finalizeCanvasTex(hd.canvas, maxAnisotropy, 12, 8, true);
    allTextures.push(hillDetail);
  } else {
    hillDetail = makePlaceholderTex(0x9ca08b) as unknown as THREE.CanvasTexture;
  }

  // 13. Crisp Indian Highway direction sign (2:1 aspect ratio, zero stretching!)
  let highwaySign: THREE.CanvasTexture;
  const hs = makeCanvas(512, 256);
  if (hs) {
    const { ctx, canvas } = hs;
    ctx.fillStyle = '#0f5c3e';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 12;
    ctx.strokeRect(14, 14, 484, 228);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 54px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('NH-48  CITY', 44, 88);
    ctx.fillStyle = '#facc15';
    ctx.font = '800 44px system-ui, sans-serif';
    ctx.fillText('50 KM/H', 44, 172);
    // Clean right-side upward arrow
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(426, 62);
    ctx.lineTo(466, 118);
    ctx.lineTo(442, 118);
    ctx.lineTo(442, 198);
    ctx.lineTo(410, 198);
    ctx.lineTo(410, 118);
    ctx.lineTo(386, 118);
    ctx.closePath();
    ctx.fill();
    highwaySign = finalizeCanvasTex(canvas, maxAnisotropy, 1, 1, true);
    allTextures.push(highwaySign);
  } else {
    highwaySign = makePlaceholderTex(0x0f5c3e) as unknown as THREE.CanvasTexture;
  }

  // 14. Crisp Bus Stop Signboard
  let busStopSign: THREE.CanvasTexture;
  const bs = makeCanvas(256, 128);
  if (bs) {
    const { ctx, canvas } = bs;
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 244, 116);
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 40px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BUS STOP', 128, 66);
    busStopSign = finalizeCanvasTex(canvas, maxAnisotropy, 1, 1, true);
    allTextures.push(busStopSign);
  } else {
    busStopSign = makePlaceholderTex(0x1d4ed8) as unknown as THREE.CanvasTexture;
  }

  // 15. Architectural reflective window facade (sky gradient + interior depth + aluminum mullions)
  let windowFacade: THREE.CanvasTexture;
  const wf = makeCanvas(128, 128);
  if (wf) {
    const { ctx, canvas } = wf;
    const wg = ctx.createLinearGradient(0, 0, 128, 128);
    wg.addColorStop(0, '#5a7e9c');
    wg.addColorStop(0.32, '#344c63');
    wg.addColorStop(0.62, '#1f2e3d');
    wg.addColorStop(1, '#2f455a');
    ctx.fillStyle = wg;
    ctx.fillRect(0, 0, 128, 128);
    // Subtle sky diagonal specular sheen + upper interior blind lines
    ctx.fillStyle = 'rgba(218,238,255,0.22)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(74, 0);
    ctx.lineTo(18, 128);
    ctx.lineTo(0, 128);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(18,24,32,0.34)';
    for (let y = 10; y < 44; y += 6) ctx.fillRect(8, y, 112, 2);
    // Crisp dark aluminum window frame & cross mullions
    ctx.strokeStyle = '#6f7982';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 120, 120);
    ctx.fillStyle = '#535c65';
    ctx.fillRect(61, 4, 6, 120);
    ctx.fillRect(4, 61, 120, 6);
    windowFacade = finalizeCanvasTex(canvas, maxAnisotropy, 1, 1, true);
    allTextures.push(windowFacade);
  } else {
    windowFacade = makePlaceholderTex(0x2a3d4f) as unknown as THREE.CanvasTexture;
  }

  // 16. Fissured natural tree bark texture
  let barkDetail: THREE.CanvasTexture;
  const bd = makeCanvas(128, 256);
  if (bd) {
    const rand = makeSeededRand(947);
    bd.ctx.fillStyle = '#533f2d';
    bd.ctx.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 220; i++) {
      const bx = rand() * 128;
      const by = rand() * 256;
      const bh = 18 + rand() * 54;
      bd.ctx.fillStyle = rand() > 0.5 ? '#3b2b1d' : '#6d5640';
      bd.ctx.globalAlpha = 0.45 + rand() * 0.35;
      bd.ctx.fillRect(bx, by, 2 + rand() * 4, bh);
    }
    // Subtle pale moss/lichen flecks
    for (let l = 0; l < 24; l++) {
      bd.ctx.fillStyle = '#6f7856';
      bd.ctx.globalAlpha = 0.28;
      bd.ctx.beginPath();
      bd.ctx.arc(rand() * 128, rand() * 256, 3 + rand() * 6, 0, Math.PI * 2);
      bd.ctx.fill();
    }
    bd.ctx.globalAlpha = 1;
    barkDetail = finalizeCanvasTex(bd.canvas, maxAnisotropy, 1, 2, true);
    allTextures.push(barkDetail);
  } else {
    barkDetail = makePlaceholderTex(0x5a4633) as unknown as THREE.CanvasTexture;
  }

  return {
    plasterWalls,
    plasterBump,
    terracottaRoof,
    fuelFascia,
    rgmMural,
    playRgmSign,
    waterTowerTank,
    shopShutter,
    roadsideGrass,
    jerseyBarrier,
    leafCanopy,
    hillDetail,
    highwaySign,
    busStopSign,
    windowFacade,
    barkDetail,
    roofBump,
    allTextures,
    dispose: () => {
      for (const tex of allTextures) tex.dispose();
    },
  };
}

export function createDaylightCityMaterials(
  tex: DaylightCityTextures,
): DaylightCityMaterials {
  return {
    plasterMats: tex.plasterWalls.map(
      (map) =>
        new THREE.MeshStandardMaterial({
          map,
          bumpMap: tex.plasterBump,
          bumpScale: 0.12,
          emissive: 0x000000,
          emissiveIntensity: 0,
          roughness: 0.86,
          metalness: 0.02,
        }),
    ),
    roofTileMat: new THREE.MeshStandardMaterial({
      map: tex.terracottaRoof,
      bumpMap: tex.roofBump,
      bumpScale: 0.18,
      roughness: 0.8,
      metalness: 0.04,
    }),
    concreteWallMat: new THREE.MeshStandardMaterial({
      color: 0xc2bcb0,
      bumpMap: tex.plasterBump,
      bumpScale: 0.09,
      roughness: 0.88,
      metalness: 0.02,
    }),
    darkConcreteMat: new THREE.MeshStandardMaterial({
      color: 0x76736c,
      bumpMap: tex.plasterBump,
      bumpScale: 0.07,
      roughness: 0.9,
      metalness: 0.05,
    }),
    shutterMat: new THREE.MeshStandardMaterial({
      map: tex.shopShutter,
      roughness: 0.52,
      metalness: 0.52,
    }),
    windowDarkMat: new THREE.MeshStandardMaterial({
      map: tex.windowFacade,
      roughness: 0.12,
      metalness: 0.62,
    }),
    fuelRedMat: new THREE.MeshStandardMaterial({
      color: 0xa63026,
      roughness: 0.48,
      metalness: 0.28,
    }),
    fuelFasciaMat: new THREE.MeshStandardMaterial({
      map: tex.fuelFascia,
      emissive: 0x000000,
      emissiveIntensity: 0,
      roughness: 0.52,
      metalness: 0.22,
    }),
    fuelWhiteMat: new THREE.MeshStandardMaterial({
      color: 0xe3ddd1,
      roughness: 0.62,
      metalness: 0.12,
    }),
    rgmMuralMat: new THREE.MeshStandardMaterial({
      map: tex.rgmMural,
      roughness: 0.82,
      metalness: 0.05,
    }),
    playRgmSignMat: new THREE.MeshStandardMaterial({
      map: tex.playRgmSign,
      roughness: 0.72,
      metalness: 0.08,
    }),
    waterTankMat: new THREE.MeshStandardMaterial({
      map: tex.waterTowerTank,
      bumpMap: tex.plasterBump,
      bumpScale: 0.06,
      roughness: 0.88,
      metalness: 0.06,
    }),
    rustySteelMat: new THREE.MeshStandardMaterial({
      color: 0x5c5349,
      roughness: 0.68,
      metalness: 0.62,
    }),
    woodMat: new THREE.MeshStandardMaterial({
      color: 0x6f5136,
      roughness: 0.9,
      metalness: 0.02,
    }),
    blueDrumMat: new THREE.MeshStandardMaterial({
      color: 0x28567c,
      roughness: 0.46,
      metalness: 0.44,
    }),
    rustDrumMat: new THREE.MeshStandardMaterial({
      color: 0x7c442c,
      roughness: 0.72,
      metalness: 0.35,
    }),
    tarpBlueMat: new THREE.MeshStandardMaterial({
      color: 0x2d6494,
      roughness: 0.76,
      metalness: 0.05,
    }),
    suvOliveMat: new THREE.MeshStandardMaterial({
      color: 0x6e694d,
      roughness: 0.62,
      metalness: 0.28,
    }),
    sedanBlueMat: new THREE.MeshStandardMaterial({
      color: 0x6f8fa1,
      roughness: 0.42,
      metalness: 0.42,
    }),
    tireMat: new THREE.MeshStandardMaterial({
      color: 0x242426,
      roughness: 0.92,
      metalness: 0.05,
    }),
    glassMat: new THREE.MeshStandardMaterial({
      color: 0x7ba0be,
      roughness: 0.08,
      metalness: 0.72,
    }),
    barkMat: new THREE.MeshStandardMaterial({
      map: tex.barkDetail,
      bumpMap: tex.plasterBump,
      bumpScale: 0.16,
      roughness: 0.94,
      metalness: 0.0,
    }),
    leafMats: [
      new THREE.MeshStandardMaterial({ map: tex.leafCanopy, bumpMap: tex.plasterBump, bumpScale: 0.18, color: 0xa6bc8c, roughness: 0.88, metalness: 0.0 }),
      new THREE.MeshStandardMaterial({ map: tex.leafCanopy, bumpMap: tex.plasterBump, bumpScale: 0.18, color: 0xbfd19d, roughness: 0.86, metalness: 0.0 }),
      new THREE.MeshStandardMaterial({ map: tex.leafCanopy, bumpMap: tex.plasterBump, bumpScale: 0.18, color: 0x8ea674, roughness: 0.9, metalness: 0.0 }),
      new THREE.MeshStandardMaterial({ map: tex.leafCanopy, bumpMap: tex.plasterBump, bumpScale: 0.18, color: 0xc8cc8d, roughness: 0.84, metalness: 0.0 }),
    ],
    grassSoilMat: new THREE.MeshStandardMaterial({
      map: tex.roadsideGrass,
      bumpMap: tex.plasterBump,
      bumpScale: 0.08,
      color: 0xd0d4bc,
      roughness: 0.94,
      metalness: 0.0,
    }),
    grassBladeMat: new THREE.MeshStandardMaterial({
      color: 0x526b2a,
      roughness: 0.92,
      metalness: 0.0,
      side: THREE.DoubleSide,
    }),
    hillDetailMat: new THREE.MeshStandardMaterial({
      map: tex.hillDetail,
      bumpMap: tex.plasterBump,
      bumpScale: 0.18,
      vertexColors: true,
      roughness: 0.96,
      metalness: 0.0,
    }),
    jerseyMat: new THREE.MeshStandardMaterial({
      map: tex.jerseyBarrier,
      roughness: 0.9,
      metalness: 0.02,
    }),
    blackTankMat: new THREE.MeshStandardMaterial({
      color: 0x1d2024,
      roughness: 0.52,
      metalness: 0.15,
    }),
    copperSpireMat: new THREE.MeshStandardMaterial({
      color: 0x4e7969,
      roughness: 0.56,
      metalness: 0.35,
    }),
    awningMats: [
      new THREE.MeshStandardMaterial({ color: 0x9e3b2e, roughness: 0.84 }),
      new THREE.MeshStandardMaterial({ color: 0x38667a, roughness: 0.84 }),
      new THREE.MeshStandardMaterial({ color: 0x9c7b3b, roughness: 0.84 }),
    ],
    wireMat: new THREE.MeshBasicMaterial({ color: 0x2b2d30 }),
    highwaySignMat: new THREE.MeshStandardMaterial({
      map: tex.highwaySign,
      roughness: 0.56,
      metalness: 0.14,
    }),
    busStopSignMat: new THREE.MeshStandardMaterial({
      map: tex.busStopSign,
      roughness: 0.5,
      metalness: 0.18,
    }),
    busCreamMat: new THREE.MeshStandardMaterial({
      color: 0xe6dcc6,
      roughness: 0.42,
      metalness: 0.22,
    }),
    busMaroonMat: new THREE.MeshStandardMaterial({
      color: 0x8c2724,
      roughness: 0.48,
      metalness: 0.26,
    }),
    truckYellowMat: new THREE.MeshStandardMaterial({
      color: 0xc98a2e,
      roughness: 0.52,
      metalness: 0.24,
    }),
    truckCanvasMat: new THREE.MeshStandardMaterial({
      color: 0x627057,
      roughness: 0.9,
      metalness: 0.0,
    }),
    headlightMat: new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      roughness: 0.15,
      metalness: 0.3,
    }),
    taillightMat: new THREE.MeshStandardMaterial({
      color: 0x9e2323,
      roughness: 0.25,
      metalness: 0.2,
    }),
  };
}

/** Realistic multi-tier leafy daylight tree (smooth leaf-textured canopy clusters, bottom-centered at y = 0). */
export function buildLushDaylightTree(mats: DaylightCityMaterials, seed: number): THREE.Group {
  const g = new THREE.Group();
  const rand = makeSeededRand(seed * 17 + 7);
  const scale = 0.9 + rand() * 0.44;

  const trunkH = 3.2 + rand() * 1.1;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.34, trunkH, 8), mats.barkMat);
  trunk.position.y = trunkH * 0.5;
  trunk.rotation.z = (rand() - 0.5) * 0.08;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  // Subtle forked secondary branches under canopy
  for (const bz of [-0.55, 0.55]) {
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.8, 6), mats.barkMat);
    branch.position.set(bz * 0.5, trunkH - 0.25, bz * 0.3);
    branch.rotation.z = bz > 0 ? -0.58 : 0.58;
    branch.rotation.x = 0.2 * bz;
    g.add(branch);
  }

  // Smooth organically-textured leaf foliage canopy (zero low-poly faceted gems!)
  const leafMatA = mats.leafMats[Math.abs(seed) % mats.leafMats.length];
  const leafMatB = mats.leafMats[Math.abs(seed + 1) % mats.leafMats.length];
  const puffGeo = new THREE.IcosahedronGeometry(1.38, 2);

  const offsets: Array<[number, number, number, number]> = [
    [0, trunkH + 1.35, 0, 1.32],
    [-1.18, trunkH + 0.58, 0.58, 0.96],
    [1.14, trunkH + 0.65, -0.52, 1.02],
    [0.24, trunkH + 0.85, 1.08, 0.88],
    [-0.42, trunkH + 0.95, -0.98, 0.92],
    [0.72, trunkH + 1.3, 0.62, 0.78],
  ];
  for (let i = 0; i < offsets.length; i++) {
    const [ox, oy, oz, os] = offsets[i];
    const puff = new THREE.Mesh(puffGeo, i % 2 === 0 ? leafMatA : leafMatB);
    puff.position.set(ox, oy, oz);
    puff.scale.set(os * (0.98 + rand() * 0.24), os * 0.74, os * (0.94 + rand() * 0.22));
    puff.rotation.set(rand() * 2, rand() * 2, rand() * 2);
    puff.castShadow = i < 2;
    puff.receiveShadow = true;
    g.add(puff);
  }
  g.scale.setScalar(scale);
  return g;
}

/** Sunlit roadside wild grass tufts & low hedge shrubs. */
function buildRoadsideGrassCluster(mats: DaylightCityMaterials, seed: number): THREE.Group {
  const g = new THREE.Group();
  const rand = makeSeededRand(seed * 31 + 13);
  const bladeGeo = new THREE.PlaneGeometry(0.95, 0.52);
  for (let i = 0; i < 3; i++) {
    const tuft = new THREE.Mesh(bladeGeo, mats.grassBladeMat);
    tuft.position.set((rand() - 0.5) * 0.9, 0.24, (rand() - 0.5) * 0.9);
    tuft.rotation.y = (i * Math.PI) / 3 + rand() * 0.4;
    g.add(tuft);
  }
  return g;
}

/** Weathered concrete Jersey highway barrier seated flush at y = 0. */
export function buildJerseyBarrier(mats: DaylightCityMaterials): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.28, 3.2), mats.jerseyMat);
  base.position.y = 0.14;
  base.castShadow = true;
  base.receiveShadow = true;
  const upper = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.62, 3.16), mats.jerseyMat);
  upper.position.y = 0.58;
  upper.castShadow = true;
  upper.receiveShadow = true;
  g.add(base, upper);
  return g;
}

/** Cluster of steel 200L blue & rusty oil drums. */
function buildFuelDrumsCluster(mats: DaylightCityMaterials, seed: number): THREE.Group {
  const g = new THREE.Group();
  const drumGeo = new THREE.CylinderGeometry(0.31, 0.31, 0.94, 10);
  const positions: Array<[number, number]> = [
    [0, 0],
    [0.68, 0.22],
    [-0.25, 0.66],
  ];
  for (let i = 0; i < positions.length; i++) {
    const [dx, dz] = positions[i];
    const m = (i + seed) % 3 === 0 ? mats.rustDrumMat : mats.blueDrumMat;
    const drum = new THREE.Mesh(drumGeo, m);
    drum.position.set(dx, 0.47, dz);
    drum.castShadow = true;
    g.add(drum);
  }
  return g;
}

/** Parked weathered olive SUV/Jeep tucked along roadside shoulder (matches PUBG reference). */
function buildParkedWeatheredSuv(mats: DaylightCityMaterials): THREE.Group {
  const g = new THREE.Group();
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.78, 4.15), mats.suvOliveMat);
  chassis.position.y = 0.76;
  chassis.castShadow = true;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.72, 2.38), mats.suvOliveMat);
  cabin.position.set(0, 1.48, -0.35);
  cabin.castShadow = true;
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.54, 0.08), mats.glassMat);
  windshield.position.set(0, 1.45, 0.85);
  windshield.rotation.x = -0.18;
  const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.44, 1.8), mats.glassMat);
  sideGlass.position.set(0, 1.46, -0.35);
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.34, 0.08), mats.rustySteelMat);
  grille.position.set(0, 0.82, 2.08);
  const bumperF = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.2, 0.26), mats.darkConcreteMat);
  bumperF.position.set(0, 0.44, 2.12);
  const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.24, 10), mats.tireMat);
  spare.rotation.x = Math.PI / 2;
  spare.position.set(0, 1.0, -2.18);
  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 10);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [
    [-0.96, 1.32],
    [0.96, 1.32],
    [-0.96, -1.32],
    [0.96, -1.32],
  ] as const) {
    const w = new THREE.Mesh(wheelGeo, mats.tireMat);
    w.position.set(wx, 0.42, wz);
    g.add(w);
  }
  g.add(chassis, cabin, windshield, sideGlass, grille, bumperF, spare);
  return g;
}

/** Parked faded sky-blue classic sedan beside petrol pump / house. */
function buildParkedDustySedan(mats: DaylightCityMaterials): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.62, 4.35), mats.sedanBlueMat);
  body.position.y = 0.64;
  body.castShadow = true;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.54, 2.0), mats.sedanBlueMat);
  roof.position.set(0, 1.2, -0.2);
  roof.castShadow = true;
  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.42, 1.72), mats.glassMat);
  glass.position.set(0, 1.18, -0.2);
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.16, 0.18), mats.rustySteelMat);
  bumper.position.set(0, 0.36, 2.18);
  const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.22, 10);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [
    [-0.9, 1.34],
    [0.9, 1.34],
    [-0.9, -1.34],
    [0.9, -1.34],
  ] as const) {
    const w = new THREE.Mesh(wheelGeo, mats.tireMat);
    w.position.set(wx, 0.34, wz);
    g.add(w);
  }
  g.add(body, roof, glass, bumper);
  return g;
}

/** Detailed 3D Indian State Transit City Bus parked off the road shoulder. */
export function buildCityBus(mats: DaylightCityMaterials): THREE.Group {
  const g = new THREE.Group();
  // Lower cream body + maroon transit stripe
  const lower = new THREE.Mesh(new THREE.BoxGeometry(2.45, 1.05, 8.6), mats.busCreamMat);
  lower.position.y = 1.02;
  lower.castShadow = true;
  lower.receiveShadow = true;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.36, 8.64), mats.busMaroonMat);
  stripe.position.y = 1.28;
  const upper = new THREE.Mesh(new THREE.BoxGeometry(2.42, 1.48, 8.5), mats.busCreamMat);
  upper.position.y = 2.24;
  upper.castShadow = true;
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.24, 8.2), mats.busMaroonMat);
  roofCap.position.y = 3.06;
  // Front & rear windshields + side passenger window strip
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.96, 0.08), mats.glassMat);
  frontGlass.position.set(0, 2.28, 4.26);
  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.78, 0.08), mats.glassMat);
  rearGlass.position.set(0, 2.34, -4.26);
  const destBox = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.26, 0.1), mats.windowDarkMat);
  destBox.position.set(0, 2.86, 4.26);
  for (const s of [-1, 1] as const) {
    for (let wz = -3.1; wz <= 3.1; wz += 1.55) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.88, 1.24), mats.glassMat);
      win.position.set(s * 1.21, 2.26, wz);
      g.add(win);
    }
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.42, 0.08), mats.rustySteelMat);
    mirror.position.set(s * 1.38, 2.0, 4.18);
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.08), mats.headlightMat);
    hl.position.set(s * 0.88, 0.82, 4.32);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.08), mats.taillightMat);
    tl.position.set(s * 0.94, 0.92, -4.32);
    g.add(mirror, hl, tl);
  }
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.26, 0.28), mats.rustySteelMat);
  bumper.position.set(0, 0.5, 4.34);
  const luggage = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.22, 5.2), mats.rustySteelMat);
  luggage.position.set(0, 3.24, -0.35);
  // 4 heavy-duty transit wheels with hub rims
  const wheelGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.34, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.36, 8);
  rimGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [
    [-1.18, 2.6],
    [1.18, 2.6],
    [-1.18, -2.5],
    [1.18, -2.5],
  ] as const) {
    const w = new THREE.Mesh(wheelGeo, mats.tireMat);
    w.position.set(wx, 0.5, wz);
    const rim = new THREE.Mesh(rimGeo, mats.rustySteelMat);
    rim.position.set(wx, 0.5, wz);
    g.add(w, rim);
  }
  g.add(lower, stripe, upper, roofCap, frontGlass, rearGlass, destBox, bumper, luggage);
  return g;
}

/** Detailed 3D Indian Highway Cargo Truck with mustard cab & covered canvas bed. */
export function buildCargoTruck(mats: DaylightCityMaterials): THREE.Group {
  const g = new THREE.Group();
  // Heavy chassis frame
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.38, 7.6), mats.darkConcreteMat);
  chassis.position.set(0, 0.72, 0);
  // Mustard-ochre forward cab
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.9, 2.2), mats.truckYellowMat);
  cab.position.set(0, 1.84, 2.7);
  cab.castShadow = true;
  const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.72, 0.08), mats.glassMat);
  cabGlass.position.set(0, 2.18, 3.81);
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.56, 0.1), mats.rustySteelMat);
  grille.position.set(0, 1.38, 3.81);
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.28, 0.26), mats.rustySteelMat);
  bumper.position.set(0, 0.78, 3.84);
  for (const s of [-1, 1] as const) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.08), mats.headlightMat);
    hl.position.set(s * 0.88, 1.15, 3.81);
    g.add(hl);
  }
  // Timber side rails + weathered olive canvas tarp cargo bed
  const cargoBase = new THREE.Mesh(new THREE.BoxGeometry(2.38, 1.1, 5.15), mats.woodMat);
  cargoBase.position.set(0, 1.46, -1.22);
  cargoBase.castShadow = true;
  const tarp = new THREE.Mesh(new THREE.BoxGeometry(2.32, 1.46, 5.08), mats.truckCanvasMat);
  tarp.position.set(0, 2.72, -1.22);
  tarp.castShadow = true;
  // Front + dual rear axles
  const wheelGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.34, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [
    [-1.12, 2.6],
    [1.12, 2.6],
    [-1.12, -1.45],
    [1.12, -1.45],
    [-1.12, -2.65],
    [1.12, -2.65],
  ] as const) {
    const w = new THREE.Mesh(wheelGeo, mats.tireMat);
    w.position.set(wx, 0.48, wz);
    g.add(w);
  }
  g.add(chassis, cab, cabGlass, grille, bumper, cargoBase, tarp);
  return g;
}

/** Realistic steel-and-concrete roadside Bus Stop Shelter with bench & BUS STOP sign. */
export function buildBusStopShelter(mats: DaylightCityMaterials, side: -1 | 1): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.18, 5.4), mats.darkConcreteMat);
  base.position.y = 0.09;
  base.receiveShadow = true;
  // 4 steel canopy posts
  const postGeo = new THREE.CylinderGeometry(0.06, 0.06, 2.65, 6);
  for (const [px, pz] of [
    [side * 0.9, -2.2],
    [side * 0.9, 2.2],
    [-side * 0.8, -2.2],
    [-side * 0.8, 2.2],
  ] as const) {
    const p = new THREE.Mesh(postGeo, mats.rustySteelMat);
    p.position.set(px, 1.42, pz);
    p.castShadow = true;
    g.add(p);
  }
  // Sloped corrugated roof canopy + back glass/concrete panel
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.16, 5.6), mats.busMaroonMat);
  roof.position.set(0, 2.82, 0);
  roof.rotation.z = side * 0.12;
  roof.castShadow = true;
  const backPanel = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.1, 4.6), mats.glassMat);
  backPanel.position.set(side * 0.92, 1.28, 0);
  // Wooden commuter bench
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.12, 3.2), mats.woodMat);
  seat.position.set(side * 0.42, 0.56, 0);
  const benchLegA = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.12), mats.rustySteelMat);
  benchLegA.position.set(side * 0.42, 0.32, -1.2);
  const benchLegB = benchLegA.clone();
  benchLegB.position.z = 1.2;
  // Tall BUS STOP pole sign facing approaching runner (+Z)
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 3.4, 6), mats.rustySteelMat);
  pole.position.set(-side * 0.85, 1.7, 2.95);
  const signBox = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.58, 0.08), mats.rustySteelMat);
  signBox.position.set(-side * 0.85, 3.15, 2.95);
  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.5), mats.busStopSignMat);
  signFace.position.set(-side * 0.85, 3.15, 3.0);
  g.add(base, roof, backPanel, seat, benchLegA, benchLegB, pole, signBox, signFace);
  return g;
}

/** Realistic weathered concrete parking lot apron with painted white stall lines. */
export function buildParkingLotPad(mats: DaylightCityMaterials): THREE.Group {
  const g = new THREE.Group();
  const pad = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.1, 14.5), mats.darkConcreteMat);
  pad.position.y = 0.05;
  pad.receiveShadow = true;
  g.add(pad);
  for (let z = -5.5; z <= 5.5; z += 2.75) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.04, 0.14), mats.fuelWhiteMat);
    line.position.set(0.8, 0.11, z);
    g.add(line);
  }
  return g;
}

/** Detailed 3–4 storey urban apartment block with grid balconies, AC units & stairwell core. */
export function buildMultiStoreyApartment(
  mats: DaylightCityMaterials,
  width: number,
  floors: number,
  depth: number,
  side: -1 | 1,
  seed: number,
): THREE.Group {
  const g = new THREE.Group();
  const floorH = 3.25;
  const totalH = floors * floorH;
  const wallMat = mats.plasterMats[Math.abs(seed) % mats.plasterMats.length];

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(width + 0.4, 0.6, depth + 0.4), mats.darkConcreteMat);
  plinth.position.y = 0.3;
  plinth.receiveShadow = true;
  const core = new THREE.Mesh(new THREE.BoxGeometry(width, totalH, depth), wallMat);
  core.position.y = 0.6 + totalH * 0.5;
  core.castShadow = true;
  core.receiveShadow = true;
  g.add(plinth, core);

  const faceX = -side * (width * 0.5 + 0.06);
  // Concrete corner structural columns (authentic Indian RCC frame look)
  for (const cz of [-depth * 0.48, 0, depth * 0.48]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.42, totalH + 0.4, 0.42), mats.concreteWallMat);
    pil.position.set(faceX - side * 0.12, 0.6 + totalH * 0.5, cz);
    g.add(pil);
  }
  // Per-floor slab bands, balconies, windows & shop arcades on ground level
  for (let f = 0; f < floors; f++) {
    const baseY = 0.6 + f * floorH;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(width + 0.35, 0.24, depth + 0.35), mats.darkConcreteMat);
    slab.position.y = baseY + floorH;
    g.add(slab);
    if (f === 0) {
      for (const sz of [-depth * 0.28, depth * 0.28]) {
        const sh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.55, 2.8), mats.shutterMat);
        sh.position.set(faceX, baseY + 1.3, sz);
        g.add(sh);
      }
    } else {
      for (const bz of [-depth * 0.26, depth * 0.26]) {
        const bal = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.2, 3.2), mats.concreteWallMat);
        bal.position.set(faceX - side * 0.52, baseY + 0.1, bz);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.92, 3.16), mats.rustySteelMat);
        rail.position.set(faceX - side * 1.0, baseY + 0.62, bz);
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.5, 1.45), mats.windowDarkMat);
        win.position.set(faceX, baseY + 1.52, bz);
        g.add(bal, rail, win);
      }
    }
  }
  // Rooftop parapet coping, stairwell mumty cabin & twin Sintex water tanks
  const roofY = 0.6 + totalH;
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(width + 0.4, 0.95, depth + 0.4), mats.concreteWallMat);
  parapet.position.y = roofY + 0.48;
  const mumty = new THREE.Mesh(new THREE.BoxGeometry(width * 0.42, 2.8, depth * 0.34), wallMat);
  mumty.position.set(side * width * 0.18, roofY + 1.4, -depth * 0.18);
  mumty.castShadow = true;
  const tankA = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 1.3, 10), mats.blackTankMat);
  tankA.position.set(-side * width * 0.18, roofY + 1.15, depth * 0.2);
  const tankB = tankA.clone();
  tankB.position.z = depth * 0.06;
  g.add(parapet, mumty, tankA, tankB);
  return g;
}

/** Iconic PUBG-style Red-Canopy "FUEL" Petrol Pump Station. */
export function buildPetrolPumpStation(mats: DaylightCityMaterials): THREE.Group {
  const g = new THREE.Group();
  // Concrete forecourt pad
  const pad = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.22, 16.5), mats.concreteWallMat);
  pad.position.y = 0.11;
  pad.receiveShadow = true;
  g.add(pad);

  // 4 steel support columns
  const colGeo = new THREE.CylinderGeometry(0.18, 0.22, 4.9, 8);
  for (const [cx, cz] of [
    [-3.4, -5.2],
    [3.4, -5.2],
    [-3.4, 5.2],
    [3.4, 5.2],
  ] as const) {
    const col = new THREE.Mesh(colGeo, mats.fuelWhiteMat);
    col.position.set(cx, 2.55, cz);
    col.castShadow = true;
    g.add(col);
  }

  // Thick red-fascia overhead canopy with crisp "FUEL" lettering facing the approaching runner (+Z)
  const canopyRoof = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.28, 13.8), mats.fuelWhiteMat);
  canopyRoof.position.y = 5.42;
  canopyRoof.castShadow = true;
  const fasciaFront = new THREE.Mesh(new THREE.BoxGeometry(9.7, 0.86, 0.24), mats.fuelFasciaMat);
  fasciaFront.position.set(0, 5.05, 6.86);
  const fasciaBack = new THREE.Mesh(new THREE.BoxGeometry(9.7, 0.86, 0.24), mats.fuelFasciaMat);
  fasciaBack.position.set(0, 5.05, -6.86);
  const fasciaLeft = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.86, 13.9), mats.fuelRedMat);
  fasciaLeft.position.set(-4.78, 5.05, 0);
  const fasciaRight = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.86, 13.9), mats.fuelRedMat);
  fasciaRight.position.set(4.78, 5.05, 0);
  g.add(canopyRoof, fasciaFront, fasciaBack, fasciaLeft, fasciaRight);

  // 3 Fuel dispenser pump islands
  for (const pz of [-3.4, 0, 3.4]) {
    const island = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.24, 2.1), mats.darkConcreteMat);
    island.position.set(-0.6, 0.34, pz);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.66, 1.56, 0.92), mats.fuelWhiteMat);
    body.position.set(-0.6, 1.24, pz);
    body.castShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.34, 0.96), mats.fuelRedMat);
    cap.position.set(-0.6, 2.08, pz);
    const meter = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.32, 0.54), mats.windowDarkMat);
    meter.position.set(-0.6, 1.55, pz);
    g.add(island, body, cap, meter);
  }

  // Fuel station drums & parked dusty blue sedan
  const drums = buildFuelDrumsCluster(mats, 1);
  drums.position.set(3.2, 0.22, -1.8);
  const sedan = buildParkedDustySedan(mats);
  sedan.position.set(2.4, 0.22, 4.1);
  sedan.rotation.y = 0.08;
  g.add(drums, sedan);

  // Single raised concrete "PLAY RGM" hoarding beside petrol pump (clears garden wall cleanly & leaves red FUEL canopy unobstructed!)
  const signBase = new THREE.Mesh(new THREE.BoxGeometry(0.95, 6.8, 3.3), mats.concreteWallMat);
  signBase.position.set(4.4, 3.4, 9.6);
  signBase.castShadow = true;
  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 4.4), mats.playRgmSignMat);
  signFace.position.set(4.4 - 0.49, 4.25, 9.6);
  signFace.rotation.y = -Math.PI / 2;
  g.add(signBase, signFace);

  return g;
}

/** Iconic elevated weathered concrete "RGM" Water Tower on battered steel legs. */
export function buildRgmWaterTower(mats: DaylightCityMaterials): THREE.Group {
  const g = new THREE.Group();
  const legH = 12.8;
  const legGeo = new THREE.CylinderGeometry(0.24, 0.34, legH, 6);
  const legPositions: Array<[number, number]> = [
    [-2.1, -2.1],
    [2.1, -2.1],
    [-2.1, 2.1],
    [2.1, 2.1],
  ];
  for (const [lx, lz] of legPositions) {
    const leg = new THREE.Mesh(legGeo, mats.rustySteelMat);
    leg.position.set(lx * 0.86, legH * 0.5, lz * 0.86);
    leg.rotation.z = lx > 0 ? 0.08 : -0.08;
    leg.rotation.x = lz > 0 ? -0.08 : 0.08;
    leg.castShadow = true;
    const pad = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.5, 1.1), mats.darkConcreteMat);
    pad.position.set(lx, 0.25, lz);
    g.add(leg, pad);
  }
  // Cross-brace rings
  for (const ry of [4.2, 8.4]) {
    const r = ry === 4.2 ? 3.8 : 3.2;
    const ring = new THREE.Mesh(new THREE.BoxGeometry(r, 0.2, r), mats.rustySteelMat);
    ring.position.y = ry;
    ring.scale.set(1, 1, 0.08);
    const ring2 = ring.clone();
    ring2.rotation.y = Math.PI / 2;
    g.add(ring, ring2);
  }
  // Central riser pipe
  const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, legH, 8), mats.darkConcreteMat);
  riser.position.y = legH * 0.5;
  // Conical base hopper & cylindrical weathered tank with "RGM" lettering
  const catwalk = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 2.8, 0.35, 14), mats.rustySteelMat);
  catwalk.position.y = legH - 0.1;
  const hopper = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 1.65, 1.8, 14), mats.darkConcreteMat);
  hopper.position.y = legH + 0.8;
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 2.85, 4.4, 16), mats.waterTankMat);
  tank.position.y = legH + 3.85;
  tank.rotation.y = Math.PI * 0.5;
  tank.castShadow = true;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.05, 1.9, 16), mats.darkConcreteMat);
  roof.position.y = legH + 6.95;
  const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.9, 6), mats.rustySteelMat);
  vent.position.y = legH + 8.1;
  g.add(riser, catwalk, hopper, tank, roof, vent);
  return g;
}

/** Sunlit weathered stucco Church/Clock Bell Tower spire landmark. */
export function buildTownBellTower(mats: DaylightCityMaterials): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(5.6, 15.5, 5.6), mats.plasterMats[1]);
  base.position.y = 7.75;
  base.castShadow = true;
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.55, 6.3), mats.concreteWallMat);
  cornice.position.y = 15.55;
  const belfry = new THREE.Mesh(new THREE.BoxGeometry(4.6, 4.2, 4.6), mats.plasterMats[0]);
  belfry.position.y = 17.8;
  // Dark louvered belfry arch recesses on all sides
  for (let i = 0; i < 4; i++) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.4, 4.72), mats.windowDarkMat);
    win.position.y = 17.8;
    win.rotation.y = i % 2 === 0 ? 0 : Math.PI / 2;
    g.add(win);
  }
  const spire = new THREE.Mesh(new THREE.ConeGeometry(2.9, 8.6, 4), mats.copperSpireMat);
  spire.position.y = 24.2;
  spire.rotation.y = Math.PI / 4;
  g.add(base, cornice, belfry, spire);
  return g;
}

/** Realistic Indian small-town weathered plastered house / commercial shop / apartment. */
export function buildDaylightTownHouse(
  mats: DaylightCityMaterials,
  width: number,
  height: number,
  depth: number,
  side: -1 | 1,
  seed: number,
  showRgmMural = false,
): THREE.Group {
  const g = new THREE.Group();
  const rand = makeSeededRand(seed * 41 + 19);
  const wallMat = mats.plasterMats[Math.abs(seed) % mats.plasterMats.length];

  // Grounded concrete plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(width + 0.35, 0.55, depth + 0.35), mats.darkConcreteMat);
  plinth.position.y = 0.275;
  plinth.receiveShadow = true;
  g.add(plinth);

  // Main weathered stucco body
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), wallMat);
  body.position.y = 0.55 + height * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Facing road side sign (-side faces inward toward runner highway)
  const faceX = -side * (width * 0.5 + 0.06);

  // Ground-floor rolling shop shutter & fabric awning
  const shutterCount = Math.max(1, Math.floor(depth / 5.2));
  for (let i = 0; i < shutterCount; i++) {
    const sz = -depth * 0.32 + (i * depth * 0.64) / Math.max(1, shutterCount - 1 || 1);
    const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.55, 2.65), mats.shutterMat);
    shutter.position.set(faceX, 1.82, sz);
    g.add(shutter);

    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 0.12, 3.0),
      mats.awningMats[Math.abs(seed + i) % mats.awningMats.length],
    );
    awning.position.set(faceX - side * 0.62, 3.22, sz);
    awning.rotation.z = side * 0.26;
    g.add(awning);
  }

  // Upper floor shuttered windows + realistic protruding balcony slab & railing (skip across mural wall so RGM RUNNER GROUND stays 100% unobstructed!)
  const floors = Math.max(1, Math.floor(height / 3.8));
  for (let f = 1; f < floors; f++) {
    if (showRgmMural) continue;
    const fy = 0.55 + f * 3.6 + 1.1;
    if (fy + 1.0 > height + 0.3) break;
    // Concrete sunshade chajja / balcony ledge
    const ledge = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.22, depth * 0.88), mats.concreteWallMat);
    ledge.position.set(faceX - side * 0.45, fy - 0.92, 0);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, depth * 0.86), mats.rustySteelMat);
    rail.position.set(faceX - side * 0.92, fy - 0.42, 0);
    g.add(ledge, rail);

    for (let w = -1; w <= 1; w++) {
      const wz = w * (depth * 0.28);
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.38, 1.28), mats.windowDarkMat);
      win.position.set(faceX, fy, wz);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.56, 1.48), mats.concreteWallMat);
      frame.position.set(faceX + side * 0.02, fy, wz);
      // Individual concrete window sunshade chajja projecting outward
      const chajja = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 1.66), mats.darkConcreteMat);
      chajja.position.set(faceX - side * 0.26, fy + 0.8, wz);
      g.add(frame, win, chajja);
      // Subtle outdoor split-AC compressor unit mounted beneath corner windows
      if (w === 1 && f === 1) {
        const acBox = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.88), mats.fuelWhiteMat);
        acBox.position.set(faceX - side * 0.24, fy - 0.22, wz + 1.15);
        const acFan = new THREE.Mesh(
          new THREE.CylinderGeometry(0.22, 0.22, 0.08, 12),
          mats.rustySteelMat,
        );
        acFan.rotation.z = Math.PI / 2;
        acFan.position.set(faceX - side * 0.48, fy - 0.22, wz + 1.04);
        g.add(acBox, acFan);
      }
    }
  }

  // Vertical exterior rainwater downspout pipe on front corner (authentic PUBG urban detail)
  const pipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, height + 0.45, 6),
    mats.rustySteelMat,
  );
  pipe.position.set(faceX - side * 0.08, 0.55 + height * 0.5, depth * 0.45);
  g.add(pipe);

  // Subtle horizontal concrete plinth ledge dividing ground floor shops from upper stories
  const band = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.28, 0.22, depth + 0.24),
    mats.darkConcreteMat,
  );
  band.position.y = 3.55;
  g.add(band);

  // Painted "RGM RUNNER GROUND" building wall mural on road-facing wall
  if (showRgmMural) {
    const mural = new THREE.Mesh(new THREE.PlaneGeometry(depth * 0.62, Math.min(4.8, height * 0.62)), mats.rgmMuralMat);
    mural.position.set(faceX - side * 0.08, 0.55 + height * 0.60, 0);
    mural.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
    g.add(mural);
  }

  // Roofline: alternating pitched terracotta clay roof OR flat parapet roof with coping, water tank & antenna
  const roofY = 0.55 + height;
  if (seed % 2 === 0) {
    const pitch = new THREE.Mesh(new THREE.ConeGeometry(Math.max(width, depth) * 0.66, 2.7, 4), mats.roofTileMat);
    pitch.position.y = roofY + 1.3;
    pitch.rotation.y = Math.PI / 4;
    pitch.scale.set(width / Math.max(width, depth) * 1.18, 1, depth / Math.max(width, depth) * 1.18);
    pitch.castShadow = true;
    g.add(pitch);
  } else {
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(width + 0.3, 0.85, depth + 0.3), mats.concreteWallMat);
    parapet.position.y = roofY + 0.42;
    // Crisp dark concrete parapet coping cap catching daylight rim
    const coping = new THREE.Mesh(new THREE.BoxGeometry(width + 0.5, 0.16, depth + 0.5), mats.darkConcreteMat);
    coping.position.y = roofY + 0.88;
    g.add(parapet, coping);
    // Authentic rooftop black plastic water tank
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 1.32, 10), mats.blackTankMat);
    tank.position.set((rand() - 0.5) * width * 0.4, roofY + 1.15, (rand() - 0.5) * depth * 0.4);
    g.add(tank);
    // Classic rooftop TV/radio antenna mast + cross-elements
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 3.2, 5), mats.rustySteelMat);
    mast.position.set(-side * width * 0.25, roofY + 2.2, -depth * 0.28);
    const barA = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 1.4), mats.rustySteelMat);
    barA.position.set(-side * width * 0.25, roofY + 3.45, -depth * 0.28);
    const barB = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.05, 0.05), mats.rustySteelMat);
    barB.position.set(-side * width * 0.25, roofY + 3.1, -depth * 0.28);
    g.add(mast, barA, barB);
  }

  return g;
}

/** Realistic small-town roadside construction plot with scaffolding, concrete blocks & blue tarp. */
function buildConstructionPlot(mats: DaylightCityMaterials): THREE.Group {
  const g = new THREE.Group();
  const slab = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.4, 13.5), mats.darkConcreteMat);
  slab.position.y = 0.2;
  g.add(slab);
  // Bare concrete columns
  const colGeo = new THREE.BoxGeometry(0.55, 6.2, 0.55);
  for (const [cx, cz] of [
    [-3.6, -5.0],
    [3.6, -5.0],
    [-3.6, 5.0],
    [3.6, 5.0],
    [0, -5.0],
    [0, 5.0],
  ] as const) {
    const col = new THREE.Mesh(colGeo, mats.concreteWallMat);
    col.position.set(cx, 3.3, cz);
    col.castShadow = true;
    g.add(col);
  }
  const deck = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.4, 11.2), mats.concreteWallMat);
  deck.position.y = 3.4;
  deck.castShadow = true;
  const tarp = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.8, 5.2), mats.tarpBlueMat);
  tarp.position.set(4.15, 2.1, -1.5);
  const bricks = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.0, 2.4), mats.roofTileMat);
  bricks.position.set(-2.2, 0.9, 1.4);
  g.add(deck, tarp, bricks);
  return g;
}

/** Weathered concrete utility pole with cross-arm & insulator pins. */
function buildUtilityPole(mats: DaylightCityMaterials, side: -1 | 1): THREE.Group {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.17, 8.6, 6), mats.darkConcreteMat);
  pole.position.y = 4.3;
  pole.castShadow = true;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.14, 0.16), mats.rustySteelMat);
  arm.position.set(-side * 0.15, 7.9, 0);
  const xformer = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.8, 8), mats.rustySteelMat);
  xformer.position.set(side * 0.26, 6.4, 0);
  g.add(pole, arm, xformer);
  return g;
}

/** Deterministic terrain elevation for real 3D rolling sunlit hills behind & flanking the town. */
export function sampleHillHeight(x: number, z: number): number {
  const distBack = Math.max(0, -z);
  const absX = Math.abs(x);
  // Keep central corridor flat near foreground town; rise gracefully into sunlit rolling hills in distance
  const ridgeMask = Math.min(1, Math.max(0, (distBack - 45) / 140));
  const centralPeak =
    Math.exp(-((x - 16) * (x - 16)) / 9200 - ((z + 255) * (z + 255)) / 5200) * 62;
  const leftHill =
    Math.exp(-((x + 150) * (x + 150)) / 14500 - ((z + 185) * (z + 185)) / 11000) * 48;
  const rightHill =
    Math.exp(-((x - 185) * (x - 185)) / 15000 - ((z + 195) * (z + 195)) / 11500) * 52;
  const undulation =
    (Math.sin(x * 0.022 + 0.6) * Math.cos(z * 0.024 - 0.3) * 8.5 +
      Math.sin(x * 0.055 - z * 0.04) * 3.2) *
    ridgeMask;
  const valleyFlatten =
    absX < 28 && distBack < 55
      ? 0.0
      : absX < 28 && distBack < 165
        ? 0.12
        : 1.0;
  return Math.max(0, (centralPeak + leftHill + rightHill + Math.max(0, undulation)) * valleyFlatten);
}

/** Real 3D Rolling Grassy Hills + Hilltop Radio Mast + Instanced Hillside Trees. */
export function buildDaylightRollingHillsRig(
  mats: DaylightCityMaterials,
  isMobile = false,
): DaylightRollingHillsRig {
  const group = new THREE.Group();
  group.name = 'daylight_rolling_hills_rig';

  const segX = isMobile ? 42 : 68;
  const segZ = isMobile ? 28 : 42;
  const terrainGeo = new THREE.PlaneGeometry(660, 340, segX, segZ);
  terrainGeo.rotateX(-Math.PI / 2);
  terrainGeo.translate(0, 0, -170);

  const pos = terrainGeo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cLowGrass = new THREE.Color(0x415b29);
  const cMidOlive = new THREE.Color(0x5b6e38);
  const cRock = new THREE.Color(0x82775d);
  const cRidgeHaze = new THREE.Color(0x5c755e);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vz = pos.getZ(i);
    const h = sampleHillHeight(vx, vz);
    pos.setY(i, h - 0.45);

    if (h < 10) tmpColor.copy(cLowGrass);
    else if (h < 26) tmpColor.copy(cLowGrass).lerp(cMidOlive, (h - 10) / 16);
    else if (h < 44) tmpColor.copy(cMidOlive).lerp(cRock, (h - 26) / 18);
    else tmpColor.copy(cRock).lerp(cRidgeHaze, Math.min(1, (h - 44) / 22));

    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMesh = new THREE.Mesh(terrainGeo, mats.hillDetailMat);
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // Iconic hilltop communications / radio mast sitting flush on the central hill peak!
  const mastX = 16;
  const mastZ = -255;
  const mastBaseY = sampleHillHeight(mastX, mastZ) - 0.45;
  const mastGroup = new THREE.Group();
  mastGroup.position.set(mastX, mastBaseY, mastZ);
  const mastBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 1.85, 22, 4),
    mats.rustySteelMat,
  );
  mastBody.position.y = 11;
  const mastHut = new THREE.Mesh(new THREE.BoxGeometry(7.2, 4.4, 6.2), mats.concreteWallMat);
  mastHut.position.set(-4.2, 2.2, 0);
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.65, 8, 8), beaconMat);
  beacon.position.y = 22.8;
  mastGroup.add(mastBody, mastHut, beacon);
  group.add(mastGroup);

  // Grounded natural multi-tier instanced hillside pine/conifer trees (1 draw call via LatheGeometry!)
  const treeCount = isMobile ? 96 : 190;
  const coniferPts = [
    new THREE.Vector2(0.05, 0.0),
    new THREE.Vector2(0.45, 0.0),
    new THREE.Vector2(0.45, 1.35),
    new THREE.Vector2(2.85, 1.5),
    new THREE.Vector2(1.45, 3.1),
    new THREE.Vector2(2.35, 3.2),
    new THREE.Vector2(1.0, 4.9),
    new THREE.Vector2(1.65, 5.0),
    new THREE.Vector2(0.06, 7.6),
  ];
  const canopyGeo = new THREE.LatheGeometry(coniferPts, 7);
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0,
  });
  const treeInst = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCount);
  const dummy = new THREE.Object3D();
  const rand = makeSeededRand(777);
  const greens = [0x2c4720, 0x385726, 0x45662d, 0x243a1a, 0x4e6c31];
  const colorTmp = new THREE.Color();
  let placed = 0;
  for (let tries = 0; tries < treeCount * 5 && placed < treeCount; tries++) {
    const tx = (rand() - 0.5) * 440;
    const tz = -55 - rand() * 255;
    if (Math.abs(tx) < 30 && tz > -160) continue;
    const ty = sampleHillHeight(tx, tz);
    if (ty < 2.2) continue;
    const s = 0.72 + rand() * 1.1;
    // Sink base 1.2m below terrain vertex height so trees stay 100% grounded on steep ridges
    dummy.position.set(tx, ty - 1.2 - 0.45, tz);
    dummy.rotation.set(0, rand() * Math.PI * 2, (rand() - 0.5) * 0.08);
    dummy.scale.set(s * 1.15, s * (0.9 + rand() * 0.35), s * 1.15);
    dummy.updateMatrix();
    treeInst.setMatrixAt(placed, dummy.matrix);
    colorTmp.setHex(greens[placed % greens.length]);
    treeInst.setColorAt(placed, colorTmp);
    placed++;
  }
  treeInst.count = placed;
  treeInst.instanceMatrix.needsUpdate = true;
  if (treeInst.instanceColor) treeInst.instanceColor.needsUpdate = true;
  group.add(treeInst);

  return {
    group,
    update: (_dt, timeSec) => {
      beacon.visible = Math.sin(timeSec * 3.2) > -0.3;
    },
    dispose: () => {
      terrainGeo.dispose();
      canopyGeo.dispose();
      canopyMat.dispose();
      beaconMat.dispose();
    },
  };
}

/** High-altitude sunlit cargo plane + drifting parachutist (PUBG-inspired sky action!). */
export function buildSkyPlaneAndParachuteRig(): SkyPlaneAndParachuteRig {
  const group = new THREE.Group();
  group.name = 'daylight_sky_plane_rig';

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x4b5358,
    roughness: 0.58,
    metalness: 0.42,
  });
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0x3b4247,
    roughness: 0.62,
    metalness: 0.4,
  });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0xc97d32,
    roughness: 0.85,
    side: THREE.DoubleSide,
  });
  const runnerMat = new THREE.MeshBasicMaterial({ color: 0x1e2226 });

  // 4-engine military/cargo transport plane silhouette
  const plane = new THREE.Group();
  const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.95, 16, 10), bodyMat);
  fuselage.rotation.z = Math.PI / 2;
  const nose = new THREE.Mesh(new THREE.ConeGeometry(1.15, 3.2, 10), bodyMat);
  nose.rotation.z = -Math.PI / 2;
  nose.position.x = 9.6;
  const wing = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.35, 22), wingMat);
  wing.position.set(0.4, 0.75, 0);
  const tailV = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.8, 0.32), wingMat);
  tailV.position.set(-6.8, 2.2, 0);
  const tailH = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.28, 7.6), wingMat);
  tailH.position.set(-6.8, 0.7, 0);
  plane.add(fuselage, nose, wing, tailV, tailH);
  for (const ez of [-6.8, -3.4, 3.4, 6.8]) {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.9, 8), wingMat);
    pod.rotation.z = Math.PI / 2;
    pod.position.set(1.8, 0.3, ez);
    plane.add(pod);
  }
  plane.scale.setScalar(1.05);
  group.add(plane);

  // Drifting parachutist descending gracefully in the open blue sky
  const chute = new THREE.Group();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(3.2, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.48),
    canopyMat,
  );
  dome.scale.set(1.3, 0.72, 0.85);
  const jumper = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 1.0, 4, 6), runnerMat);
  jumper.position.y = -4.2;
  const cordGeo = new THREE.CylinderGeometry(0.03, 0.03, 4.4, 4);
  for (const cx of [-2.2, 2.2]) {
    const cord = new THREE.Mesh(cordGeo, runnerMat);
    cord.position.set(cx * 0.5, -2.0, 0);
    cord.rotation.z = cx > 0 ? -0.45 : 0.45;
    chute.add(cord);
  }
  chute.add(dome, jumper);
  group.add(chute);

  return {
    group,
    update: (_dt, timeSec, refZ) => {
      // Plane glides steadily from left-to-right high above the town valley
      const planeCycle = ((timeSec * 8.5 + 45) % 240) - 120;
      plane.position.set(planeCycle, 56 + Math.sin(timeSec * 0.4) * 1.4, refZ - 148);
      plane.rotation.set(0.04, 0.14, -0.05);

      // Parachutist drifts gently downward and recycles cleanly
      const chuteDrop = (timeSec * 2.1 + 12) % 34;
      chute.position.set(
        24 + Math.sin(timeSec * 0.55) * 4.5,
        46 - chuteDrop,
        refZ - 138,
      );
      chute.rotation.z = Math.sin(timeSec * 1.2) * 0.09;
    },
    dispose: () => {
      bodyMat.dispose();
      wingMat.dispose();
      canopyMat.dispose();
      runnerMat.dispose();
      cordGeo.dispose();
    },
  };
}

/**
 * Complete 32m PUBG-inspired sunlit Indian small-town track segment.
 * Preserves exact 3-lane width (11.4m, lane centers -3.2, 0, +3.2) and zero lane intrusions.
 */
export function buildDaylightTownSegmentGroup(
  segmentLength: number,
  textures: ProceduralTextures,
  assets: SharedAssets,
  dayMats: DaylightCityMaterials,
  index: number,
  isMobile = false,
): THREE.Group {
  const group = new THREE.Group();

  // Compatibility refs expected by RunnerEngine (kept matte/off for pure daylight realism)
  const silentMat = new THREE.MeshStandardMaterial({
    color: 0x6b7280,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.9,
  });
  const offLampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xd8dee4,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.35,
  });
  const offBasicMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  group.userData.districtPrimaryMat = silentMat;
  group.userData.districtSecondaryMat = silentMat;
  group.userData.lampBulbMat = offLampBulbMat;
  group.userData.lampConeMat = offBasicMat;
  group.userData.lampPoolMat = offBasicMat;
  group.userData.roadMat = assets.roadMat;

  // 1. Subdivided weathered multi-lane asphalt road (4x24 for smooth GPU curve bending)
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(11.4, segmentLength, 4, 24),
    assets.roadMat,
  );
  road.rotation.x = -Math.PI / 2;
  road.receiveShadow = true;
  group.add(road);

  // 2. Natural sunlit gravel & grass shoulders extending wide on both sides of the asphalt
  const shoulderGeo = new THREE.PlaneGeometry(36, segmentLength, 2, 16);
  const shL = new THREE.Mesh(shoulderGeo, dayMats.grassSoilMat);
  shL.rotation.x = -Math.PI / 2;
  shL.position.set(-23.6, -0.02, 0);
  shL.receiveShadow = true;
  const shR = new THREE.Mesh(shoulderGeo, dayMats.grassSoilMat);
  shR.rotation.x = -Math.PI / 2;
  shR.position.set(23.6, -0.02, 0);
  shR.receiveShadow = true;
  group.add(shL, shR);

  // 3. Weathered concrete curbs + raised footpaths (subdivided along Z for seamless road curvature)
  const curbGeo = new THREE.BoxGeometry(0.48, 0.24, segmentLength, 1, 1, 16);
  const curbL = new THREE.Mesh(curbGeo, dayMats.darkConcreteMat);
  curbL.position.set(-5.94, 0.1, 0);
  curbL.receiveShadow = true;
  const curbR = new THREE.Mesh(curbGeo, dayMats.darkConcreteMat);
  curbR.position.set(5.94, 0.1, 0);
  curbR.receiveShadow = true;
  group.add(curbL, curbR);

  // Weathered compound garden walls with concrete pilasters & dark coping caps behind grassy shoulders
  const wallGeo = new THREE.BoxGeometry(0.42, 1.55, segmentLength * 0.88, 1, 1, 8);
  const capGeo = new THREE.BoxGeometry(0.56, 0.14, segmentLength * 0.88, 1, 1, 8);
  const wallL = new THREE.Mesh(wallGeo, dayMats.concreteWallMat);
  wallL.position.set(-12.2, 0.78, 0);
  wallL.castShadow = true;
  wallL.receiveShadow = true;
  const capL = new THREE.Mesh(capGeo, dayMats.darkConcreteMat);
  capL.position.set(-12.2, 1.62, 0);
  const wallR = new THREE.Mesh(wallGeo, dayMats.concreteWallMat);
  wallR.position.set(12.2, 0.78, 0);
  wallR.castShadow = true;
  wallR.receiveShadow = true;
  const capR = new THREE.Mesh(capGeo, dayMats.darkConcreteMat);
  capR.position.set(12.2, 1.62, 0);
  group.add(wallL, capL, wallR, capR);
  const pilGeo = new THREE.BoxGeometry(0.62, 1.88, 0.62);
  for (const pz of [-11, 0, 11]) {
    const pL = new THREE.Mesh(pilGeo, dayMats.darkConcreteMat);
    pL.position.set(-12.2, 0.94, pz);
    const pR = new THREE.Mesh(pilGeo, dayMats.darkConcreteMat);
    pR.position.set(12.2, 0.94, pz);
    group.add(pL, pR);
  }

  // 4. Roadside Jersey concrete barriers flanking shoulders on alternating segments
  if (index % 2 === 0) {
    const jbR1 = buildJerseyBarrier(dayMats);
    jbR1.position.set(6.55, 0, -8.5);
    const jbR2 = buildJerseyBarrier(dayMats);
    jbR2.position.set(6.55, 0, -4.6);
    group.add(jbR1, jbR2);
  } else {
    const jbL1 = buildJerseyBarrier(dayMats);
    jbL1.position.set(-6.55, 0, 5.5);
    group.add(jbL1);
  }

  // 5. Realistic green roadside trees & sunlit wild grass tufts
  const treeL = buildLushDaylightTree(dayMats, index * 3 + 1);
  treeL.position.set(-9.4, 0, -9.0);
  const treeR = buildLushDaylightTree(dayMats, index * 3 + 2);
  treeR.position.set(9.8, 0, 8.8);
  group.add(treeL, treeR);
  if (!isMobile) {
    const treeL2 = buildLushDaylightTree(dayMats, index * 5 + 4);
    treeL2.position.set(-13.8, 0, 9.5);
    const treeR2 = buildLushDaylightTree(dayMats, index * 7 + 3);
    treeR2.position.set(14.5, 0, -10.2);
    group.add(treeL2, treeR2);
  }
  for (const gz of [-12, -3, 6, 12.5]) {
    const gL = buildRoadsideGrassCluster(dayMats, index * 11 + Math.round(gz));
    gL.position.set(-7.1, 0, gz);
    const gR = buildRoadsideGrassCluster(dayMats, index * 13 + Math.round(gz));
    gR.position.set(7.1, 0, -gz);
    group.add(gL, gR);
  }

  // 6. Concrete utility poles + draped overhead catenary power cables spanning the segment
  const poleSide: -1 | 1 = index % 2 === 0 ? -1 : 1;
  const pole = buildUtilityPole(dayMats, poleSide);
  pole.position.set(poleSide * 7.8, 0, 2.0);
  group.add(pole);

  // Subtle draped dark power cables running overhead along the corridor
  for (const offset of [-0.65, 0.0, 0.65]) {
    const wx = poleSide * 7.8 + offset;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(wx, 7.9, -segmentLength * 0.5),
      new THREE.Vector3(wx, 7.05, 0),
      new THREE.Vector3(wx, 7.9, segmentLength * 0.5),
    );
    const wire = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 10, 0.024, 4, false),
      dayMats.wireMat,
    );
    group.add(wire);
  }

  // Grounded concrete roadside safety bollards flanking curb shoulders
  for (const bz of [-11.5, 0.5, 11.5]) {
    const bL = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.14, 0.88, 6),
      dayMats.concreteWallMat,
    );
    bL.position.set(-6.18, 0.44, bz);
    bL.castShadow = true;
    const bR = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.14, 0.88, 6),
      dayMats.concreteWallMat,
    );
    bR.position.set(6.18, 0.44, -bz);
    bR.castShadow = true;
    group.add(bL, bR);
  }

  // 7. Landmark Rotation (creates a rich, connected PUBG-style town skyline!)
  const mod4 = Math.abs(index) % 4;
  // Right side: Petrol Pump "FUEL" + Water Tower "RGM" vs Multi-Storey Apartment / Town Houses + Bus Stop / Truck
  if (mod4 === 1) {
    const fuel = buildPetrolPumpStation(dayMats);
    fuel.position.set(15.6, 0, 0);
    group.add(fuel);
    const waterTower = buildRgmWaterTower(dayMats);
    waterTower.position.set(22.5, 0, -10.5);
    group.add(waterTower);
  } else if (mod4 === 3) {
    const apt = buildMultiStoreyApartment(dayMats, 10.6, 4, 15.2, 1, index + 7);
    apt.position.set(18.6, 0, -2.5);
    const lot = buildParkingLotPad(dayMats);
    lot.position.set(11.4, 0, 6.2);
    const truck = buildCargoTruck(dayMats);
    truck.position.set(8.6, 0, -4.5);
    group.add(apt, lot, truck);
  } else {
    const rHouse = buildDaylightTownHouse(
      dayMats,
      9.6,
      7.2 + ((index * 5) % 6),
      14.5,
      1,
      index + 2,
      mod4 === 2,
    );
    rHouse.position.set(17.8, 0, -3.5);
    group.add(rHouse);
    if (mod4 === 0) {
      const busStop = buildBusStopShelter(dayMats, 1);
      busStop.position.set(8.1, 0, -1.5);
      group.add(busStop);
    }
    if (!isMobile) {
      const rBack = buildMultiStoreyApartment(dayMats, 10.8, 3 + (Math.abs(index) % 2), 14, 1, index + 11);
      rBack.position.set(30.8, 0, 4.5);
      group.add(rBack);
    }
  }

  // Left side: Opening "RGM RUNNER GROUND" House + Parked SUV, Bus & Bus Stop, Construction Site, Bell Tower Spire
  if (mod4 === 0 || mod4 === 1) {
    const lHouse = buildDaylightTownHouse(dayMats, 9.5, 7.6, 16.0, -1, index + 1, true);
    lHouse.position.set(-17.8, 0, -1.0);
    group.add(lHouse);
    if (mod4 === 0) {
      const suv = buildParkedWeatheredSuv(dayMats);
      suv.position.set(-8.2, 0, 2.2);
      suv.rotation.y = 0.08;
      const drums = buildFuelDrumsCluster(dayMats, index);
      drums.position.set(-10.0, 0, -6.0);
      group.add(suv, drums);
    } else {
      const bus = buildCityBus(dayMats);
      bus.position.set(-8.4, 0, 3.0);
      group.add(bus);
    }
  } else if (mod4 === 2) {
    const construction = buildConstructionPlot(dayMats);
    construction.position.set(-17.5, 0, 0);
    const lDrums = buildFuelDrumsCluster(dayMats, index + 2);
    lDrums.position.set(-8.8, 0, 4.5);
    const lBusStop = buildBusStopShelter(dayMats, -1);
    lBusStop.position.set(-8.1, 0, -6.2);
    group.add(construction, lDrums, lBusStop);
  } else {
    const lApt = buildMultiStoreyApartment(dayMats, 10.2, 3, 14.8, -1, index + 5);
    lApt.position.set(-18.6, 0, 1.5);
    group.add(lApt);
    if (Math.abs(index) % 5 === 3) {
      const spire = buildTownBellTower(dayMats);
      spire.position.set(-29.5, 0, -6.0);
      group.add(spire);
    }
  }

  // Grounded roadside Indian highway sign pole (proper 2:1 aspect ratio, zero stretching!)
  if (index % 2 === 1) {
    const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 3.3, 6), dayMats.rustySteelMat);
    signPost.position.set(6.75, 1.65, 12.2);
    signPost.castShadow = true;
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.92, 0.08), dayMats.rustySteelMat);
    signBoard.position.set(6.75, 2.95, 12.2);
    const signFace = new THREE.Mesh(new THREE.PlaneGeometry(1.68, 0.84), dayMats.highwaySignMat);
    signFace.position.set(6.75, 2.95, 12.25);
    group.add(signPost, signBoard, signFace);
  }

  // Keep subtle reference to textures so callers can verify clean binding
  group.userData.daylightSegment = true;
  group.userData.textureReady = Boolean(textures.roadAlbedo);
  return group;
}
