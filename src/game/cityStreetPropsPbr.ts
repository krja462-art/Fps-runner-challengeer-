import * as THREE from 'three';

export interface StreetPropPbrOptions {
  /** Max anisotropic filtering level (clamped to 4 on mobile, 8 on desktop). */
  maxAnisotropy?: number;
  /** Uses smaller 256px hero canvases on mobile to keep memory & startup lean. */
  compactTextures?: boolean;
}

export interface PbrChannelSet {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

export interface EmissiveLensSet {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

export interface StreetPropPbrSet {
  poleMetal: PbrChannelSet;
  castIron: PbrChannelSet;
  brushedSteel: PbrChannelSet;
  carraraMarble: PbrChannelSet;
  warmOak: PbrChannelSet;
  urbanConcrete: PbrChannelSet;
  umbrellaCanvas: PbrChannelSet;
  foliageLeaves: PbrChannelSet;
  darkMulch: PbrChannelSet;
  ledOptics: EmissiveLensSet;
  bollardLouvers: EmissiveLensSet;
  amberReflector: PbrChannelSet & { emissiveMap: THREE.CanvasTexture };
  transitMap: THREE.CanvasTexture;
  ceramicCup: THREE.CanvasTexture;
  lightPool: THREE.CanvasTexture;
  dispose: () => void;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2DPeriodic(ix: number, iy: number, px: number, py: number, seed: number): number {
  const x = ((ix % px) + px) % px;
  const y = ((iy % py) + py) % py;
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function tileableValueNoise(
  u: number,
  v: number,
  freqX: number,
  freqY: number,
  seed: number,
): number {
  const x = u * freqX;
  const y = v * freqY;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const n00 = hash2DPeriodic(ix, iy, freqX, freqY, seed);
  const n10 = hash2DPeriodic(ix + 1, iy, freqX, freqY, seed);
  const n01 = hash2DPeriodic(ix, iy + 1, freqX, freqY, seed);
  const n11 = hash2DPeriodic(ix + 1, iy + 1, freqX, freqY, seed);
  return (n00 + (n10 - n00) * sx) * (1 - sy) + (n01 + (n11 - n01) * sx) * sy;
}

function tileableFbm(
  u: number,
  v: number,
  baseFreq: number,
  octaves: number,
  seed: number,
): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let f = baseFreq;
  for (let i = 0; i < octaves; i++) {
    sum += amp * tileableValueNoise(u, v, f, f, seed + i * 31);
    norm += amp;
    amp *= 0.5;
    f *= 2;
  }
  return sum / norm;
}

function clampByte(n: number): number {
  return n < 0 ? 0 : n > 255 ? 255 : Math.round(n);
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('Unable to create 2D canvas context for street prop PBR texture');
  return [c, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.max(1, Math.min(8, anisotropy));
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function makeImageSet(
  w: number,
  h: number,
  aniso: number,
  track: (t: THREE.CanvasTexture) => void,
  pixelFn: (
    u: number,
    v: number,
    x: number,
    y: number,
  ) => [number, number, number, number, number], // [r, g, b, roughByte, bumpByte]
): PbrChannelSet {
  const [cCol, ctxCol] = makeCanvas(w, h);
  const [cRgh, ctxRgh] = makeCanvas(w, h);
  const [cBmp, ctxBmp] = makeCanvas(w, h);
  const dCol = ctxCol.createImageData(w, h);
  const dRgh = ctxRgh.createImageData(w, h);
  const dBmp = ctxBmp.createImageData(w, h);

  let idx = 0;
  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const [r, g, b, rough, bump] = pixelFn(u, v, x, y);
      dCol.data[idx] = clampByte(r);
      dCol.data[idx + 1] = clampByte(g);
      dCol.data[idx + 2] = clampByte(b);
      dCol.data[idx + 3] = 255;

      const rb = clampByte(rough);
      dRgh.data[idx] = rb;
      dRgh.data[idx + 1] = rb;
      dRgh.data[idx + 2] = rb;
      dRgh.data[idx + 3] = 255;

      const bb = clampByte(bump);
      dBmp.data[idx] = bb;
      dBmp.data[idx + 1] = bb;
      dBmp.data[idx + 2] = bb;
      dBmp.data[idx + 3] = 255;
      idx += 4;
    }
  }
  ctxCol.putImageData(dCol, 0, 0);
  ctxRgh.putImageData(dRgh, 0, 0);
  ctxBmp.putImageData(dBmp, 0, 0);

  const map = finalizeTexture(cCol, true, aniso);
  const roughnessMap = finalizeTexture(cRgh, false, aniso);
  const bumpMap = finalizeTexture(cBmp, false, aniso);
  track(map);
  track(roughnessMap);
  track(bumpMap);
  return { map, roughnessMap, bumpMap };
}

/**
 * Generates a cohesive set of seamless, high-definition procedural PBR textures
 * tailored to an urban brick/limestone/steel metropolis so streetlights, cafe tables,
 * chairs, umbrellas, benches, planters, and transit totems show real micro-surface detail.
 */
export function createStreetPropPbrSet(options: StreetPropPbrOptions = {}): StreetPropPbrSet {
  const aniso = Math.max(1, Math.min(8, options.maxAnisotropy ?? 4));
  const heroSize = options.compactTextures ? 256 : 512;
  const smallSize = options.compactTextures ? 128 : 256;
  const owned: THREE.CanvasTexture[] = [];
  const track = (t: THREE.CanvasTexture) => owned.push(t);

  // 1. Anodized Powder-Coated Graphite Steel (streetlamp shafts, bollards, totem frame)
  const poleMetal = makeImageSet(heroSize, heroSize, aniso, track, (u, v) => {
    const brush = tileableValueNoise(u, v, 64, 4, 11) * 0.55 + tileableValueNoise(u, v, 128, 8, 17) * 0.45;
    const coat = tileableFbm(u, v, 16, 3, 23);
    const rainStreak = tileableValueNoise(u, v, 24, 3, 29);
    const seam = v > 0.492 && v < 0.508 ? 1 : 0;
    const patina = (coat - 0.5) * 16 + (brush - 0.5) * 12 + (rainStreak - 0.5) * 7 - seam * 18;
    const baseR = 40 + patina;
    const baseG = 48 + patina;
    const baseB = 60 + patina * 1.05;
    const rough = 78 + (1 - brush) * 26 + coat * 24 + seam * 38;
    const bump = 128 + (coat - 0.5) * 42 + (brush - 0.5) * 22 - seam * 85;
    return [baseR, baseG, baseB, rough, bump];
  });

  // 2. Hammered Cast Iron (lamp plinths, cobra-head housing, cafe bases, chair frames)
  const castIron = makeImageSet(heroSize, heroSize, aniso, track, (u, v) => {
    const pit = tileableFbm(u, v, 24, 4, 41);
    const fine = tileableValueNoise(u, v, 96, 96, 47);
    const ox = tileableFbm(u, v, 8, 3, 53);
    const bronze = ox > 0.66 ? (ox - 0.66) * 65 : 0;
    const lum = 26 + (pit - 0.5) * 18 + (fine - 0.5) * 12;
    const r = lum + bronze * 0.65;
    const g = lum + 4 + bronze * 0.36;
    const b = lum + 9;
    const rough = 102 + (1 - pit) * 58 + fine * 20;
    const bump = 128 + (pit - 0.5) * 125 + (fine - 0.5) * 44;
    return [r, g, b, rough, bump];
  });

  // 3. Brushed Architectural Stainless Steel (collars, table rims, bins, totem roofs)
  const brushedSteel = makeImageSet(heroSize, heroSize, aniso, track, (u, v) => {
    const streak =
      tileableValueNoise(u, v, 6, 96, 61) * 0.62 +
      tileableValueNoise(u, v, 12, 192, 67) * 0.38;
    const band = tileableValueNoise(u, v, 4, 8, 71);
    const val = 190 + (streak - 0.5) * 34 + (band - 0.5) * 18;
    const r = val - 3;
    const g = val + 2;
    const b = val + 9;
    const rough = 42 + (1 - streak) * 38 + band * 16;
    const bump = 128 + (streak - 0.5) * 72;
    return [r, g, b, rough, bump];
  });

  // 4. Carrara White Marble (bistro cafe tabletops)
  const carraraMarble = makeImageSet(heroSize, heroSize, aniso, track, (u, v) => {
    const warpU = u + tileableFbm(u, v, 4, 4, 83) * 0.22;
    const warpV = v + tileableFbm(u + 0.3, v + 0.7, 4, 4, 89) * 0.22;
    const primaryVein = Math.abs(Math.sin((warpU * 3.0 + warpV * 2.0) * Math.PI));
    const secondaryVein = Math.abs(Math.sin((warpU * 7.0 - warpV * 4.0) * Math.PI));
    const veinMask = Math.pow(1 - primaryVein, 6.5);
    const fineMask = Math.pow(1 - secondaryVein, 9.0) * 0.58;
    const cloud = tileableFbm(u, v, 6, 3, 97);
    const grain = tileableValueNoise(u, v, 64, 64, 101);

    const darkness = veinMask * 78 + fineMask * 44 + (cloud - 0.5) * 18;
    const r = 240 - darkness * 0.94 + (grain - 0.5) * 5;
    const g = 236 - darkness * 0.90 + (grain - 0.5) * 5;
    const b = 229 - darkness * 0.78 + (grain - 0.5) * 5;
    // Veins stay slightly rougher than polished marble field
    const rough = 34 + veinMask * 46 + fineMask * 24 + cloud * 18;
    const bump = 132 - veinMask * 48 - fineMask * 26 + (grain - 0.5) * 12;
    return [r, g, b, rough, bump];
  });

  // 5. Warm Oiled European Oak / Teak (park bench slats, cafe chair seats & backs)
  const warmOak = makeImageSet(heroSize, heroSize, aniso, track, (u, v) => {
    const planks = 4;
    const plankF = u * planks;
    const plankIdx = Math.floor(plankF);
    const pFrac = plankF - plankIdx;
    const bevel = pFrac < 0.032 || pFrac > 0.968 ? 1 : 0;
    const plankTint = hash2DPeriodic(plankIdx, 0, planks, 1, 113) * 26 - 13;

    const warp = tileableFbm(u + plankIdx * 0.27, v, 4, 4, 127) * 0.26;
    const rings = Math.sin((u * 18 + warp * 8 + plankIdx * 1.7) * Math.PI * 2) * 0.5 + 0.5;
    const pore = tileableValueNoise(u, v, 64, 12, 131);
    const micro = tileableValueNoise(u, v, 96, 32, 137);

    const shade = (rings - 0.5) * 28 + (pore - 0.5) * 18 + plankTint - bevel * 48;
    const r = 148 + shade * 1.08 + (micro - 0.5) * 8;
    const g = 96 + shade * 0.76 + (micro - 0.5) * 6;
    const b = 56 + shade * 0.48 + (micro - 0.5) * 5;
    const rough = 128 + (1 - rings) * 32 + (1 - pore) * 38 + bevel * 52;
    const bump = 128 + (rings - 0.5) * 36 + (pore - 0.5) * 52 - bevel * 96;
    return [r, g, b, rough, bump];
  });

  // 6. Architectural Cast Concrete (planters & transit totem plinths)
  const urbanConcrete = makeImageSet(heroSize, heroSize, aniso, track, (u, v) => {
    const macro = tileableFbm(u, v, 6, 4, 149);
    const agg = tileableValueNoise(u, v, 48, 48, 151);
    const grit = tileableValueNoise(u, v, 128, 128, 157);
    const rainWash = tileableValueNoise(u, v, 16, 2, 163);
    const pinhole = agg < 0.095 ? 1 : 0;
    const lum =
      142 +
      (macro - 0.5) * 28 +
      (agg - 0.5) * 16 +
      (grit - 0.5) * 12 +
      (rainWash - 0.5) * 16 -
      pinhole * 34;
    const rough = 204 + (1 - macro) * 26 + (1 - grit) * 18 + pinhole * 28;
    const bump = 128 + (macro - 0.5) * 38 + (agg - 0.5) * 44 + (grit - 0.5) * 32 - pinhole * 90;
    return [lum, lum + 3, lum + 8, rough, bump];
  });

  // 7. Sunbrella Woven Cafe Umbrella Canvas (tinted per instance via setColorAt)
  const umbrellaCanvas = makeImageSet(heroSize, heroSize, aniso, track, (u, v) => {
    const warp = Math.sin(u * Math.PI * 160) * 0.5 + 0.5;
    const weft = Math.sin(v * Math.PI * 160) * 0.5 + 0.5;
    const weave = (warp + weft) * 0.5;
    const noise = tileableValueNoise(u, v, 24, 24, 173);
    // Crisp cafe canopy stripes radiating radially around the cone UV (u)
    const stripePhase = (u * 10) % 1;
    const centerStripe = stripePhase > 0.36 && stripePhase < 0.64;
    const edgeSeam = stripePhase < 0.03 || stripePhase > 0.97;
    // Lower canvas valance dark trim band
    const hemTrim = v < 0.14 || (v > 0.17 && v < 0.20);
    const lum =
      198 +
      (weave - 0.5) * 20 +
      (noise - 0.5) * 12 -
      (centerStripe ? 68 : 0) -
      (edgeSeam ? 44 : 0) -
      (hemTrim ? 46 : 0);
    const rough = 224 + (1 - weave) * 22 + (noise - 0.5) * 8;
    const bump = 128 + (weave - 0.5) * 68 + (edgeSeam ? -36 : 0) + (hemTrim ? 28 : 0);
    return [lum, lum, lum, rough, bump];
  });

  // 8. Lush Botanical Shrub Foliage (neutral grayscale-tinted greens so setColorAt shines)
  const foliageLeaves = makeImageSet(smallSize, smallSize, aniso, track, (u, v) => {
    const cluster = tileableFbm(u, v, 10, 4, 181);
    const leaf = tileableValueNoise(u, v, 32, 32, 191);
    const fine = tileableValueNoise(u, v, 64, 64, 193);
    const lum = 138 + (cluster - 0.5) * 90 + (leaf - 0.5) * 65 + (fine - 0.5) * 26;
    const gBoost = 1.08;
    const rough = 168 + (1 - cluster) * 58 + (1 - leaf) * 26;
    const bump = 128 + (cluster - 0.5) * 92 + (leaf - 0.5) * 76;
    return [lum * 0.88, lum * gBoost, lum * 0.78, rough, bump];
  });

  // 9. Rich Bark Mulch & Moist Planter Soil
  const darkMulch = makeImageSet(smallSize, smallSize, aniso, track, (u, v) => {
    const clump = tileableFbm(u, v, 14, 4, 197);
    const chip = tileableValueNoise(u, v, 36, 20, 199);
    const pebble = tileableValueNoise(u, v, 48, 48, 211) > 0.90 ? 1 : 0;
    const base = 36 + clump * 28 + (chip - 0.5) * 18 + pebble * 64;
    const rough = 228 + (1 - clump) * 22 - pebble * 42;
    const bump = 128 + (clump - 0.5) * 115 + (chip - 0.5) * 68 + pebble * 72;
    return [base * 1.18, base * 0.94, base * 0.74, rough, bump];
  });

  // 10. Precision Multi-Die LED Streetlamp Optics (Cree-style array + prismatic lens bump)
  const [cLedCol, ctxLedCol] = makeCanvas(smallSize, Math.floor(smallSize / 2));
  const [cLedEm, ctxLedEm] = makeCanvas(smallSize, Math.floor(smallSize / 2));
  const [cLedBmp, ctxLedBmp] = makeCanvas(smallSize, Math.floor(smallSize / 2));
  const lw = cLedCol.width;
  const lh = cLedCol.height;
  ctxLedCol.fillStyle = '#202630';
  ctxLedCol.fillRect(0, 0, lw, lh);
  ctxLedEm.fillStyle = '#141008';
  ctxLedEm.fillRect(0, 0, lw, lh);
  ctxLedBmp.fillStyle = '#505050';
  ctxLedBmp.fillRect(0, 0, lw, lh);
  const cols = 8;
  const rows = 4;
  const padX = lw * 0.06;
  const padY = lh * 0.1;
  const cellW = (lw - padX * 2) / cols;
  const cellH = (lh - padY * 2) / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = padX + c * cellW + cellW * 0.5;
      const cy = padY + r * cellH + cellH * 0.5;
      const rad = Math.min(cellW, cellH) * 0.36;
      const gCol = ctxLedCol.createRadialGradient(cx, cy, rad * 0.1, cx, cy, rad);
      gCol.addColorStop(0, '#fffdf4');
      gCol.addColorStop(0.55, '#ffe8b2');
      gCol.addColorStop(1, '#7a705c');
      ctxLedCol.fillStyle = gCol;
      ctxLedCol.beginPath();
      ctxLedCol.arc(cx, cy, rad, 0, Math.PI * 2);
      ctxLedCol.fill();

      const gEm = ctxLedEm.createRadialGradient(cx, cy, rad * 0.1, cx, cy, rad * 1.15);
      gEm.addColorStop(0, '#ffffff');
      gEm.addColorStop(0.55, '#ffd784');
      gEm.addColorStop(1, '#1a1206');
      ctxLedEm.fillStyle = gEm;
      ctxLedEm.beginPath();
      ctxLedEm.arc(cx, cy, rad * 1.15, 0, Math.PI * 2);
      ctxLedEm.fill();

      const gBmp = ctxLedBmp.createRadialGradient(cx, cy, 0, cx, cy, rad);
      gBmp.addColorStop(0, '#ffffff');
      gBmp.addColorStop(1, '#505050');
      ctxLedBmp.fillStyle = gBmp;
      ctxLedBmp.beginPath();
      ctxLedBmp.arc(cx, cy, rad, 0, Math.PI * 2);
      ctxLedBmp.fill();
    }
  }
  const ledOptics: EmissiveLensSet = {
    map: finalizeTexture(cLedCol, true, aniso),
    emissiveMap: finalizeTexture(cLedEm, true, aniso),
    bumpMap: finalizeTexture(cLedBmp, false, aniso),
  };
  track(ledOptics.map);
  track(ledOptics.emissiveMap);
  track(ledOptics.bumpMap);

  // 11. Bollard Horizontal Anti-Glare Louver Diffuser
  const [cBlCol, ctxBlCol] = makeCanvas(smallSize, Math.floor(smallSize / 2));
  const [cBlEm, ctxBlEm] = makeCanvas(smallSize, Math.floor(smallSize / 2));
  const [cBlBmp, ctxBlBmp] = makeCanvas(smallSize, Math.floor(smallSize / 2));
  ctxBlCol.fillStyle = '#fce7bd';
  ctxBlCol.fillRect(0, 0, lw, lh);
  ctxBlEm.fillStyle = '#ffd27a';
  ctxBlEm.fillRect(0, 0, lw, lh);
  ctxBlBmp.fillStyle = '#808080';
  ctxBlBmp.fillRect(0, 0, lw, lh);
  for (let i = 0; i < 6; i++) {
    const yy = Math.floor(((i + 0.5) / 6) * lh);
    const barH = Math.max(3, Math.floor(lh * 0.065));
    ctxBlCol.fillStyle = '#252b34';
    ctxBlCol.fillRect(0, yy - barH / 2, lw, barH);
    ctxBlEm.fillStyle = '#090909';
    ctxBlEm.fillRect(0, yy - barH / 2, lw, barH);
    ctxBlBmp.fillStyle = '#f2f2f2';
    ctxBlBmp.fillRect(0, yy - barH / 2, lw, barH);
  }
  const bollardLouvers: EmissiveLensSet = {
    map: finalizeTexture(cBlCol, true, aniso),
    emissiveMap: finalizeTexture(cBlEm, true, aniso),
    bumpMap: finalizeTexture(cBlBmp, false, aniso),
  };
  track(bollardLouvers.map);
  track(bollardLouvers.emissiveMap);
  track(bollardLouvers.bumpMap);

  // 12. Micro-Prismatic Diamond-Grade Amber Reflector Tape (safety curb bollards)
  const [cRefCol, ctxRefCol] = makeCanvas(smallSize, 64);
  const [cRefEm, ctxRefEm] = makeCanvas(smallSize, 64);
  const [cRefRgh, ctxRefRgh] = makeCanvas(smallSize, 64);
  const [cRefBmp, ctxRefBmp] = makeCanvas(smallSize, 64);
  ctxRefCol.fillStyle = '#d97706';
  ctxRefCol.fillRect(0, 0, smallSize, 64);
  ctxRefEm.fillStyle = '#f59e0b';
  ctxRefEm.fillRect(0, 0, smallSize, 64);
  ctxRefRgh.fillStyle = '#383838';
  ctxRefRgh.fillRect(0, 0, smallSize, 64);
  ctxRefBmp.fillStyle = '#808080';
  ctxRefBmp.fillRect(0, 0, smallSize, 64);
  ctxRefCol.strokeStyle = 'rgba(255,244,210,0.45)';
  ctxRefEm.strokeStyle = 'rgba(255,250,220,0.7)';
  ctxRefBmp.strokeStyle = '#ffffff';
  ctxRefCol.lineWidth = 2;
  ctxRefEm.lineWidth = 2;
  ctxRefBmp.lineWidth = 2;
  for (let x = -64; x < smallSize + 64; x += 14) {
    ctxRefCol.beginPath();
    ctxRefCol.moveTo(x, 0);
    ctxRefCol.lineTo(x + 32, 64);
    ctxRefCol.stroke();
    ctxRefCol.beginPath();
    ctxRefCol.moveTo(x + 32, 0);
    ctxRefCol.lineTo(x, 64);
    ctxRefCol.stroke();

    ctxRefEm.beginPath();
    ctxRefEm.moveTo(x, 0);
    ctxRefEm.lineTo(x + 32, 64);
    ctxRefEm.stroke();

    ctxRefBmp.beginPath();
    ctxRefBmp.moveTo(x, 0);
    ctxRefBmp.lineTo(x + 32, 64);
    ctxRefBmp.stroke();
  }
  const amberReflector = {
    map: finalizeTexture(cRefCol, true, aniso),
    emissiveMap: finalizeTexture(cRefEm, true, aniso),
    roughnessMap: finalizeTexture(cRefRgh, false, aniso),
    bumpMap: finalizeTexture(cRefBmp, false, aniso),
  };
  track(amberReflector.map);
  track(amberReflector.emissiveMap);
  track(amberReflector.roughnessMap);
  track(amberReflector.bumpMap);

  // 13. HD Urban Transit Bus-Stop Timetable Totem Screen (512x1024 desktop / 256x512 mobile)
  const tw = options.compactTextures ? 256 : 512;
  const th = options.compactTextures ? 512 : 1024;
  const [cTm, ctxTm] = makeCanvas(tw, th);
  const s = tw / 512;
  ctxTm.fillStyle = '#09111f';
  ctxTm.fillRect(0, 0, tw, th);

  // Architectural header band
  const hdrGrad = ctxTm.createLinearGradient(0, 0, tw, 152 * s);
  hdrGrad.addColorStop(0, '#0f2540');
  hdrGrad.addColorStop(1, '#123154');
  ctxTm.fillStyle = hdrGrad;
  ctxTm.fillRect(0, 0, tw, 152 * s);
  ctxTm.fillStyle = '#38bdf8';
  ctxTm.fillRect(0, 144 * s, tw, 8 * s);
  ctxTm.fillStyle = '#f8fafc';
  ctxTm.font = `800 ${Math.round(54 * s)}px sans-serif`;
  ctxTm.fillText('METRO BUS', 38 * s, 96 * s);
  ctxTm.fillStyle = '#38bdf8';
  ctxTm.font = `700 ${Math.round(20 * s)}px sans-serif`;
  ctxTm.fillText('STOP 14 · CENTRAL PROMENADE', 40 * s, 128 * s);

  const routes = [
    { code: 'M12', name: 'Central Ave Express', min: '2 MIN', live: true, color: '#38bdf8', y: 238 },
    { code: 'B44', name: 'West Harbor Loop', min: '5 MIN', live: false, color: '#f59e0b', y: 368 },
    { code: 'E08', name: 'Civic Plaza Direct', min: '9 MIN', live: false, color: '#10b981', y: 498 },
  ];
  for (const r of routes) {
    const ry = r.y * s;
    ctxTm.fillStyle = r.color;
    ctxTm.fillRect(36 * s, ry - 44 * s, 114 * s, 62 * s);
    ctxTm.fillStyle = '#06101b';
    ctxTm.font = `900 ${Math.round(38 * s)}px sans-serif`;
    ctxTm.fillText(r.code, 52 * s, ry);

    ctxTm.fillStyle = '#f1f5f9';
    ctxTm.font = `700 ${Math.round(30 * s)}px sans-serif`;
    ctxTm.fillText(r.name, 174 * s, ry - 14 * s);

    ctxTm.fillStyle = r.live ? '#38bdf8' : '#94a3b8';
    ctxTm.font = `800 ${Math.round(26 * s)}px sans-serif`;
    ctxTm.fillText(r.live ? `● ${r.min}` : r.min, 174 * s, ry + 24 * s);

    ctxTm.fillStyle = 'rgba(255,255,255,0.09)';
    ctxTm.fillRect(36 * s, ry + 56 * s, 440 * s, 2 * s);
  }

  // City street map card with crisp grid & river
  ctxTm.fillStyle = '#0e1a2e';
  ctxTm.fillRect(36 * s, 594 * s, 440 * s, 340 * s);
  ctxTm.strokeStyle = 'rgba(148,163,184,0.12)';
  ctxTm.lineWidth = 2 * s;
  for (let g = 1; g < 7; g++) {
    ctxTm.beginPath();
    ctxTm.moveTo((36 + g * 62) * s, 594 * s);
    ctxTm.lineTo((36 + g * 62) * s, 934 * s);
    ctxTm.stroke();
  }
  for (let g = 1; g < 5; g++) {
    ctxTm.beginPath();
    ctxTm.moveTo(36 * s, (594 + g * 68) * s);
    ctxTm.lineTo(476 * s, (594 + g * 68) * s);
    ctxTm.stroke();
  }
  // Route lines
  ctxTm.strokeStyle = '#38bdf8';
  ctxTm.lineWidth = 10 * s;
  ctxTm.beginPath();
  ctxTm.moveTo(78 * s, 668 * s);
  ctxTm.lineTo(256 * s, 770 * s);
  ctxTm.lineTo(432 * s, 694 * s);
  ctxTm.stroke();

  ctxTm.strokeStyle = '#f59e0b';
  ctxTm.lineWidth = 8 * s;
  ctxTm.beginPath();
  ctxTm.moveTo(82 * s, 868 * s);
  ctxTm.lineTo(256 * s, 770 * s);
  ctxTm.lineTo(426 * s, 882 * s);
  ctxTm.stroke();

  for (const [cx, cy] of [
    [78, 668],
    [256, 770],
    [432, 694],
    [82, 868],
    [426, 882],
  ]) {
    ctxTm.fillStyle = '#09111f';
    ctxTm.beginPath();
    ctxTm.arc(cx * s, cy * s, 18 * s, 0, Math.PI * 2);
    ctxTm.fill();
    ctxTm.fillStyle = '#f8fafc';
    ctxTm.beginPath();
    ctxTm.arc(cx * s, cy * s, 12 * s, 0, Math.PI * 2);
    ctxTm.fill();
  }

  // Subtle diagonal glass glare band across totem
  const glare = ctxTm.createLinearGradient(0, 0, tw, th);
  glare.addColorStop(0.0, 'rgba(255,255,255,0.0)');
  glare.addColorStop(0.32, 'rgba(255,255,255,0.06)');
  glare.addColorStop(0.46, 'rgba(255,255,255,0.0)');
  glare.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctxTm.fillStyle = glare;
  ctxTm.fillRect(0, 0, tw, th);

  ctxTm.fillStyle = '#64748b';
  ctxTm.font = `700 ${Math.round(22 * s)}px sans-serif`;
  ctxTm.fillText('NEXT ARRIVAL LIVE · TRANSIT HD', 38 * s, 984 * s);

  const transitMap = finalizeTexture(cTm, true, aniso);
  transitMap.wrapS = THREE.ClampToEdgeWrapping;
  transitMap.wrapT = THREE.ClampToEdgeWrapping;
  track(transitMap);

  // 14. Glazed Ceramic Cafe Cup (creamy porcelain with subtle espresso rim band)
  const [cCup, ctxCup] = makeCanvas(128, 128);
  const rngCup = mulberry32(311);
  ctxCup.fillStyle = '#f4efe6';
  ctxCup.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 60; i++) {
    ctxCup.fillStyle = `rgba(180,165,148,${0.06 + rngCup() * 0.08})`;
    ctxCup.fillRect(rngCup() * 128, rngCup() * 128, 2, 2);
  }
  ctxCup.fillStyle = '#2c221b';
  ctxCup.fillRect(0, 8, 128, 8);
  ctxCup.fillStyle = '#b45309';
  ctxCup.fillRect(0, 18, 128, 4);
  const ceramicCup = finalizeTexture(cCup, true, aniso);
  track(ceramicCup);

  // 15. Soft Realistic IES Warm LED Streetlamp Asphalt Pool
  const [cPool, ctxPool] = makeCanvas(128, 128);
  const pGrad = ctxPool.createRadialGradient(64, 64, 2, 64, 64, 62);
  pGrad.addColorStop(0.0, 'rgba(255, 236, 194, 0.96)');
  pGrad.addColorStop(0.28, 'rgba(255, 218, 152, 0.56)');
  pGrad.addColorStop(0.62, 'rgba(255, 198, 120, 0.16)');
  pGrad.addColorStop(1.0, 'rgba(255, 188, 108, 0.0)');
  ctxPool.fillStyle = pGrad;
  ctxPool.fillRect(0, 0, 128, 128);
  const lightPool = finalizeTexture(cPool, true, aniso);
  lightPool.wrapS = THREE.ClampToEdgeWrapping;
  lightPool.wrapT = THREE.ClampToEdgeWrapping;
  track(lightPool);

  return {
    poleMetal,
    castIron,
    brushedSteel,
    carraraMarble,
    warmOak,
    urbanConcrete,
    umbrellaCanvas,
    foliageLeaves,
    darkMulch,
    ledOptics,
    bollardLouvers,
    amberReflector,
    transitMap,
    ceramicCup,
    lightPool,
    dispose: () => {
      for (const tex of owned) tex.dispose();
    },
  };
}
