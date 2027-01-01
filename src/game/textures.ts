import * as THREE from 'three';
import { renderBillboardAdToCanvas, type BillboardAdItem } from './billboardAds';

export interface ProceduralTextures {
  roadAlbedo: THREE.CanvasTexture;
  roadBump: THREE.CanvasTexture;
  roadRoughness: THREE.CanvasTexture;
  sidewalkAlbedo: THREE.CanvasTexture;
  sidewalkBump: THREE.CanvasTexture;
  busSide: THREE.CanvasTexture;
  busSideBump: THREE.CanvasTexture;
  busSideRoughness: THREE.CanvasTexture;
  hazardStripe: THREE.CanvasTexture;
  buildingGlass: THREE.CanvasTexture;
  buildingGlassBump: THREE.CanvasTexture;
  buildingGlassRoughness: THREE.CanvasTexture;
  buildingConcrete: THREE.CanvasTexture;
  buildingConcreteBump: THREE.CanvasTexture;
  buildingConcreteRoughness: THREE.CanvasTexture;
  podiumFacade: THREE.CanvasTexture;
  podiumFacadeBump: THREE.CanvasTexture;
  podiumFacadeRoughness: THREE.CanvasTexture;
  highwaySign: THREE.CanvasTexture;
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
  classicAwning: THREE.CanvasTexture;
  celestialGlow: THREE.CanvasTexture;
  starSprite: THREE.CanvasTexture;
  holoKioskMap: THREE.CanvasTexture;
  digitalBinMap: THREE.CanvasTexture;
  lcdLoading: THREE.CanvasTexture;
  lcdIntro: THREE.CanvasTexture;
  lcdLeaderboard: THREE.CanvasTexture;
  apexArenaBillboard: THREE.CanvasTexture;
  holoStreetSign: THREE.CanvasTexture;
  monorailDigitalSide: THREE.CanvasTexture;
  carbonWeave: THREE.CanvasTexture;
  licensePlate: THREE.CanvasTexture;
  rotorBlur: THREE.CanvasTexture;
}

export interface LiveLcdLeaderboardEntry {
  rank: number;
  name: string;
  distance: number;
  isLocal?: boolean;
}

function drawLcdScanlinesAndFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  borderHex: string,
  channelLabel: string,
  elapsedSec: number,
): void {
  // Subtle crisp LCD scanlines
  ctx.fillStyle = 'rgba(0, 12, 28, 0.18)';
  for (let y = 0; y < h; y += 6) {
    ctx.fillRect(0, y, w, 2);
  }
  // Sweeping holographic refresh bar
  const sweepY = ((elapsedSec * 90) % (h + 40)) - 20;
  const sweepGrad = ctx.createLinearGradient(0, sweepY - 18, 0, sweepY + 18);
  sweepGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
  sweepGrad.addColorStop(0.5, 'rgba(125, 211, 252, 0.16)');
  sweepGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = sweepGrad;
  ctx.fillRect(0, sweepY - 18, w, 36);

  // Outer glowing LCD bezel border
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, w - 10, h - 10);

  // Top-right LIVE channel indicator
  ctx.fillStyle = 'rgba(4, 10, 24, 0.82)';
  ctx.fillRect(w - 148, 12, 134, 24);
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(w - 148, 12, 134, 24);
  ctx.fillStyle = Math.floor(elapsedSec * 2.5) % 2 === 0 ? '#f43f5e' : '#fb7185';
  ctx.beginPath();
  ctx.arc(w - 134, 24, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(channelLabel, w - 122, 28);
}

/**
 * Live Building LCD TV Channel 1: Animated RGM Loading Page Broadcast
 */
export function updateBuildingLcdLoading(
  texture: THREE.CanvasTexture,
  elapsedSec: number,
  playerName = 'PLAYER',
): void {
  const canvas = texture.image as HTMLCanvasElement | undefined;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  const pct = Math.min(100, Math.floor(((elapsedSec * 14) % 108)));

  // Deep cyber highway backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#040a1a');
  bg.addColorStop(0.55, '#0b1e42');
  bg.addColorStop(1, '#050b1c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Perspective neon speed road lines
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
  ctx.lineWidth = 2;
  for (let i = -4; i <= 4; i++) {
    ctx.beginPath();
    ctx.moveTo(w * 0.5 + i * 16, h * 0.42);
    ctx.lineTo(w * 0.5 + i * 86, h);
    ctx.stroke();
  }
  // Animated glowing chevron arrows in center lane
  for (let c = 0; c < 4; c++) {
    const phase = ((elapsedSec * 1.4 + c * 0.25) % 1);
    const cy = h * 0.48 + phase * (h * 0.44);
    const cw = 20 + phase * 64;
    ctx.strokeStyle = c % 2 === 0 ? 'rgba(34,211,238,0.85)' : 'rgba(250,204,21,0.85)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(w * 0.5 - cw, cy + 12);
    ctx.lineTo(w * 0.5, cy);
    ctx.lineTo(w * 0.5 + cw, cy + 12);
    ctx.stroke();
  }

  // Hero RGM Loading Title
  ctx.textAlign = 'center';
  ctx.fillStyle = '#38bdf8';
  ctx.font = '900 16px sans-serif';
  ctx.fillText('SYSTEM SYNC · SECTOR DEPLOYMENT', w * 0.5, 48);

  const titleGrad = ctx.createLinearGradient(0, 62, 0, 118);
  titleGrad.addColorStop(0, '#ffffff');
  titleGrad.addColorStop(0.55, '#bae6fd');
  titleGrad.addColorStop(1, '#38bdf8');
  ctx.fillStyle = titleGrad;
  ctx.font = '900 54px sans-serif';
  ctx.fillText('RGM', w * 0.5, 112);

  ctx.fillStyle = '#facc15';
  ctx.font = '800 18px sans-serif';
  ctx.fillText('RUNNER GROUND MOBILE · LOADING', w * 0.5, 140);

  // Live Player Card pill
  ctx.fillStyle = 'rgba(7, 20, 46, 0.85)';
  ctx.fillRect(w * 0.5 - 150, 158, 300, 34);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
  ctx.lineWidth = 2;
  ctx.strokeRect(w * 0.5 - 150, 158, 300, 34);
  ctx.fillStyle = '#e0f2fe';
  ctx.font = 'bold 15px monospace';
  ctx.fillText(`RUNNER: ${playerName.toUpperCase().slice(0, 14)} · 1V1 ARENA`, w * 0.5, 180);

  // Animated Loading Progress Bar
  const barX = 48;
  const barY = 236;
  const barW = w - 96;
  const barH = 26;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.fillRect(barX, barY, barW, barH);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(barX, barY, barW, barH);

  const fillW = Math.max(8, (barW - 6) * (pct / 100));
  const barGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  barGrad.addColorStop(0, '#0ea5e9');
  barGrad.addColorStop(0.6, '#22d3ee');
  barGrad.addColorStop(1, '#facc15');
  ctx.fillStyle = barGrad;
  ctx.fillRect(barX + 3, barY + 3, fillW, barH - 6);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 16px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('LOADING ARENA ASSETS...', barX, barY - 10);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fde047';
  ctx.fillText(`${pct}%`, barX + barW, barY - 10);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 12px monospace';
  ctx.fillText('LIVE GAME BROADCAST · RGM STUDIO TELEMETRY', w * 0.5, h - 18);

  drawLcdScanlinesAndFrame(ctx, w, h, '#22d3ee', 'LIVE · LOAD', elapsedSec);
  texture.needsUpdate = true;
}

/**
 * Live Building LCD TV Channel 2: Animated RGM Studio Intro Page Broadcast
 */
export function updateBuildingLcdIntro(
  texture: THREE.CanvasTexture,
  elapsedSec: number,
): void {
  const canvas = texture.image as HTMLCanvasElement | undefined;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  const cx = w * 0.5;
  const cy = h * 0.44;

  // Radial studio obsidian-sapphire backdrop
  const bg = ctx.createRadialGradient(cx, cy, 18, cx, cy, 290);
  bg.addColorStop(0, '#132e63');
  bg.addColorStop(0.55, '#07122b');
  bg.addColorStop(1, '#030712');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Technical radar grid rings
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
  ctx.lineWidth = 1.5;
  for (const r of [64, 102, 142]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Rotating electric cyan & gold orbital arcs around emblem
  const rot = elapsedSec * 1.35;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 82, 0, Math.PI * 0.72);
  ctx.stroke();
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 82, Math.PI, Math.PI * 1.72);
  ctx.stroke();
  ctx.restore();

  // Hexagonal Cyber Crest
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 - Math.PI / 6;
    const hx = cx + Math.cos(a) * 64;
    const hy = cy + Math.sin(a) * 64;
    if (i === 0) ctx.moveTo(hx, hy);
    else ctx.lineTo(hx, hy);
  }
  ctx.closePath();
  ctx.fillStyle = '#07142d';
  ctx.fill();
  ctx.strokeStyle = '#67e8f9';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Metallic RGM Emblem Monogram
  ctx.textAlign = 'center';
  const crestGrad = ctx.createLinearGradient(0, cy - 30, 0, cy + 28);
  crestGrad.addColorStop(0, '#ffffff');
  crestGrad.addColorStop(0.5, '#e2e8f0');
  crestGrad.addColorStop(1, '#38bdf8');
  ctx.fillStyle = crestGrad;
  ctx.font = '900 46px sans-serif';
  ctx.fillText('RGM', cx, cy + 16);

  // Intro Studio Banner below emblem
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 26px sans-serif';
  ctx.fillText('RUNNER GROUND MOBILE', cx, h - 66);

  ctx.fillStyle = '#fbbf24';
  ctx.font = '800 14px monospace';
  ctx.fillText('RGM STUDIO · OFFICIAL INTRO BROADCAST', cx, h - 40);

  // Pulsing signal equalizer bars at bottom corners
  for (let b = 0; b < 8; b++) {
    const bh = 8 + Math.abs(Math.sin(elapsedSec * 5 + b * 0.7)) * 18;
    ctx.fillStyle = b % 2 === 0 ? '#22d3ee' : '#facc15';
    ctx.fillRect(24 + b * 10, h - 18 - bh, 6, bh);
    ctx.fillRect(w - 102 + b * 10, h - 18 - bh, 6, bh);
  }

  drawLcdScanlinesAndFrame(ctx, w, h, '#facc15', 'LIVE · INTRO', elapsedSec);
  texture.needsUpdate = true;
}

/**
 * Live Building LCD TV Channel 3: Real-Time LIVE LEADERBOARD Feed
 */
export function updateBuildingLcdLeaderboard(
  texture: THREE.CanvasTexture,
  entries: LiveLcdLeaderboardEntry[],
  localPlayerName: string,
  localDistance: number,
  elapsedSec: number,
): void {
  const canvas = texture.image as HTMLCanvasElement | undefined;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;

  // Deep stadium scoreboard background
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#050d21');
  bg.addColorStop(0.5, '#091836');
  bg.addColorStop(1, '#040a18');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Header
  ctx.textAlign = 'left';
  ctx.fillStyle = '#facc15';
  ctx.font = '900 13px monospace';
  ctx.fillText('KING OF THE SECTOR · WORLD RANKING', 22, 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 28px sans-serif';
  ctx.fillText('LIVE LEADERBOARD', 22, 60);

  // Merge live run distance into display rows so the LCD updates dynamically as the player runs!
  const merged: LiveLcdLeaderboardEntry[] = entries.length > 0
    ? entries.map((row) =>
        row.isLocal
          ? { ...row, name: localPlayerName, distance: Math.max(row.distance, Math.round(localDistance)) }
          : row,
      )
    : [{ rank: 1, name: localPlayerName, distance: Math.round(localDistance), isLocal: true }];

  merged.sort((a, b) => b.distance - a.distance);
  const topRows = merged.slice(0, 5);

  const rowStartY = 74;
  const rowH = 40;
  for (let i = 0; i < 5; i++) {
    const ry = rowStartY + i * (rowH + 5);
    const row = topRows[i];
    const isTop = i === 0;
    const isLocal = Boolean(row?.isLocal);

    ctx.fillStyle = isLocal
      ? 'rgba(14, 116, 144, 0.55)'
      : isTop
        ? 'rgba(180, 83, 9, 0.38)'
        : 'rgba(15, 23, 42, 0.78)';
    ctx.fillRect(20, ry, w - 40, rowH);

    ctx.strokeStyle = isLocal
      ? '#22d3ee'
      : isTop
        ? '#facc15'
        : 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = isLocal || isTop ? 2.5 : 1.5;
    ctx.strokeRect(20, ry, w - 40, rowH);

    const rankColor = i === 0 ? '#facc15' : i === 1 ? '#e2e8f0' : i === 2 ? '#fb923c' : '#38bdf8';
    ctx.fillStyle = rankColor;
    ctx.font = '900 18px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`#${i + 1}`, 34, ry + 26);

    if (row) {
      ctx.fillStyle = isLocal ? '#67e8f9' : '#ffffff';
      ctx.font = '800 18px sans-serif';
      const label = `${row.name.toUpperCase().slice(0, 14)}${isLocal ? ' [YOU]' : ''}`;
      ctx.fillText(label, 84, ry + 26);

      ctx.fillStyle = isTop ? '#fde047' : '#e0f2fe';
      ctx.font = '900 18px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`${Math.round(row.distance).toLocaleString()} M`, w - 34, ry + 26);
    } else {
      ctx.fillStyle = '#475569';
      ctx.font = 'bold 14px monospace';
      ctx.fillText('OPEN RANK SLOT', 84, ry + 25);
    }
  }

  // Bottom live telemetry strip
  ctx.textAlign = 'center';
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 12px monospace';
  ctx.fillText(
    `LIVE RUN: ${localPlayerName.toUpperCase().slice(0, 12)} · ${Math.round(localDistance).toLocaleString()} M`,
    w * 0.5,
    h - 10,
  );

  drawLcdScanlinesAndFrame(ctx, w, h, '#38bdf8', 'LIVE · RANK', elapsedSec);
  texture.needsUpdate = true;
}

function hashFloat(seed: number): number {
  let x = (seed ^ 0x9e3779b9) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

function drawSquadArenaBillboard(canvas: HTMLCanvasElement, subtitle = '1V1 HEAD-TO-HEAD DUEL · LAST RUNNER STANDING WINS'): void {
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

  // 1v1 Duel Emblem Shield on the left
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
  ctx.fillText('1v1', 0, 2);
  ctx.restore();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 21px sans-serif';
  ctx.fillText('ONLINE 1V1 ARENA · HEAD-TO-HEAD DUEL', 168, 72);

  ctx.save();
  ctx.shadowColor = '#22d3ee';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 42px sans-serif';
  ctx.fillText('1V1 CYBER DUEL BATTLE', 168, 138);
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

/**
 * Renders a randomized localized cyber-themed promotion or recent match winner highlight
 * onto a 3D city billboard CanvasTexture without GPU mipmap stalls.
 */
export function updateBillboardAdTexture(
  texture: THREE.CanvasTexture,
  ad: BillboardAdItem,
  elapsedSec: number,
): void {
  const canvas = texture.image as HTMLCanvasElement | undefined;
  if (!canvas) return;
  renderBillboardAdToCanvas(canvas, ad, elapsedSec);
  texture.needsUpdate = true;
}

/**
 * Live Building Sci-Fi Billboard: Dynamic Animated "APEX TECH" & "RGM ARENA" Display
 */
export function updateApexArenaBillboard(
  texture: THREE.CanvasTexture,
  elapsedSec: number,
): void {
  const canvas = texture.image as HTMLCanvasElement | undefined;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  const showArena = Math.floor(elapsedSec / 4.2) % 2 === 1;
  const pulse = 0.5 + 0.5 * Math.sin(elapsedSec * 4.5);

  // Deep obsidian cyber backdrop with warm golden/cyan split glow
  const bg = ctx.createLinearGradient(0, 0, w, h);
  if (showArena) {
    bg.addColorStop(0, '#140826');
    bg.addColorStop(0.5, '#0b1c3d');
    bg.addColorStop(1, '#1f0b1e');
  } else {
    bg.addColorStop(0, '#041226');
    bg.addColorStop(0.5, '#0c2444');
    bg.addColorStop(1, '#1a1208');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Animated cyber diagonal circuit grid
  ctx.strokeStyle = showArena ? 'rgba(244, 63, 94, 0.22)' : 'rgba(34, 211, 238, 0.22)';
  ctx.lineWidth = 1.5;
  const gridShift = (elapsedSec * 48) % 36;
  for (let gx = -h; gx < w + h; gx += 36) {
    ctx.beginPath();
    ctx.moveTo(gx + gridShift, 0);
    ctx.lineTo(gx + gridShift - h * 0.45, h);
    ctx.stroke();
  }

  // Animated glowing neon corner brackets
  const accent = showArena ? '#f43f5e' : '#22d3ee';
  const secondary = showArena ? '#facc15' : '#fb923c';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.strokeStyle = secondary;
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  // Top badge header
  ctx.fillStyle = showArena ? 'rgba(244,63,94,0.22)' : 'rgba(14,165,233,0.24)';
  ctx.fillRect(36, 36, 218, 28);
  ctx.fillStyle = secondary;
  ctx.font = '900 14px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(showArena ? 'HYPER-LEAGUE · LIVE' : 'NEXT-GEN CYBERNETICS', 48, 55);

  // Primary Hero Title ("APEX TECH" or "RGM ARENA")
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = accent;
  ctx.shadowBlur = 16 + pulse * 10;
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 66px sans-serif';
  ctx.fillText(showArena ? 'RGM ARENA' : 'APEX TECH', w * 0.5, 152);
  ctx.restore();

  // Glowing horizontal accent bar
  const barGrad = ctx.createLinearGradient(56, 0, w - 56, 0);
  barGrad.addColorStop(0, accent);
  barGrad.addColorStop(0.5, '#ffffff');
  barGrad.addColorStop(1, secondary);
  ctx.fillStyle = barGrad;
  ctx.fillRect(56, 174, w - 112, 5);

  // Subtitle + Secondary brand tagline
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e0f2fe';
  ctx.font = '800 20px sans-serif';
  ctx.fillText(
    showArena ? 'SECTOR 09 CHAMPIONSHIP · 600 KM/H' : 'NEURAL EXOSUIT & HOVER-DRIVE LABS',
    w * 0.5,
    212,
  );

  // Animated spectrum equalizer bars along the bottom
  const barCount = 22;
  const eqX0 = 56;
  const eqW = (w - 112) / barCount;
  for (let i = 0; i < barCount; i++) {
    const wave = 0.28 + 0.72 * Math.abs(Math.sin(elapsedSec * 5.2 + i * 0.45));
    const bh = 10 + wave * 42;
    ctx.fillStyle = i % 3 === 0 ? secondary : accent;
    ctx.fillRect(eqX0 + i * eqW + 3, h - 36 - bh, eqW - 6, bh);
  }

  drawLcdScanlinesAndFrame(ctx, w, h, accent, showArena ? 'RGM · ARENA' : 'APEX · TECH', elapsedSec);
  texture.needsUpdate = true;
}

export function createProceduralTextures(
  maxAnisotropy: number,
  isMobile = false,
  maxTextureDimension = 2048,
): ProceduralTextures {
  const hdScale = isMobile ? 1 : 2;
  // On 4GB Android phones (1024px maxTextureDimension), build road maps at native 1024x1024 so TextureManager never halves horizontal lane sharpness
  const roadScaleY = hdScale === 2 && maxTextureDimension <= 1024 ? 1 : hdScale;
  // 1. Ultra-HD Rain-Slicked 3-Lane Cyber-Metro Asphalt Road Albedo (1024x2048 high / 1024x1024 4GB mobile / 512x1024 ultra-low)
  const roadCanvas = document.createElement('canvas');
  roadCanvas.width = 512 * hdScale;
  roadCanvas.height = 1024 * roadScaleY;
  const rctx = roadCanvas.getContext('2d')!;
  rctx.scale(hdScale, roadScaleY);
  const roadBaseGrad = rctx.createLinearGradient(0, 0, 512, 0);
  roadBaseGrad.addColorStop(0, '#181d25');
  roadBaseGrad.addColorStop(0.12, '#1d232c');
  roadBaseGrad.addColorStop(0.5, '#222833');
  roadBaseGrad.addColorStop(0.88, '#1d232c');
  roadBaseGrad.addColorStop(1, '#181d25');
  rctx.fillStyle = roadBaseGrad;
  rctx.fillRect(0, 0, 512, 1024);

  // Fine multi-scale mineral granite & basalt aggregate (high-frequency matte grit)
  for (let i = 0; i < 14000; i++) {
    const gx = hashFloat(i * 2 + 1) * 512;
    const gy = hashFloat(i * 2 + 2) * 1024;
    const tone = hashFloat(i * 3 + 7);
    rctx.fillStyle =
      tone > 0.84
        ? 'rgba(182, 194, 210, 0.068)'
        : tone > 0.56
          ? 'rgba(130, 144, 162, 0.042)'
          : tone > 0.25
            ? 'rgba(255, 255, 255, 0.018)'
            : 'rgba(5, 7, 11, 0.22)';
    rctx.fillRect(gx, gy, 1.25, 1.25);
  }

  // Soft natural feathered rubber-wear tire lanes (very subtle, zero harsh stripe edges)
  const laneCenters = [112, 256, 400];
  for (const cx of laneCenters) {
    const laneWear = rctx.createLinearGradient(cx - 58, 0, cx + 58, 0);
    laneWear.addColorStop(0, 'rgba(6, 9, 14, 0)');
    laneWear.addColorStop(0.28, 'rgba(6, 9, 14, 0.055)');
    laneWear.addColorStop(0.5, 'rgba(6, 9, 14, 0.02)');
    laneWear.addColorStop(0.72, 'rgba(6, 9, 14, 0.055)');
    laneWear.addColorStop(1, 'rgba(6, 9, 14, 0)');
    rctx.fillStyle = laneWear;
    rctx.fillRect(cx - 58, 0, 116, 1024);
  }

  // Photorealistic rain-slicked longitudinal asphalt sheen streaks & subtle curbside drainage darkening
  const curbShadeL = rctx.createLinearGradient(0, 0, 44, 0);
  curbShadeL.addColorStop(0, 'rgba(3, 6, 12, 0.56)');
  curbShadeL.addColorStop(1, 'rgba(3, 6, 12, 0)');
  rctx.fillStyle = curbShadeL;
  rctx.fillRect(0, 0, 44, 1024);

  const curbShadeR = rctx.createLinearGradient(468, 0, 512, 0);
  curbShadeR.addColorStop(0, 'rgba(3, 6, 12, 0)');
  curbShadeR.addColorStop(1, 'rgba(3, 6, 12, 0.56)');
  rctx.fillStyle = curbShadeR;
  rctx.fillRect(468, 0, 44, 1024);

  // Subtle realistic road resurfacing bitumen patches for authentic urban highway patina
  rctx.fillStyle = 'rgba(7, 10, 16, 0.24)';
  rctx.fillRect(72, 310, 74, 118);
  rctx.fillRect(352, 642, 82, 96);
  rctx.strokeStyle = 'rgba(4, 6, 10, 0.58)';
  rctx.lineWidth = 1.4;
  rctx.strokeRect(72, 310, 74, 118);
  rctx.strokeRect(352, 642, 82, 96);

  const puddleTints = [
    'rgba(56, 189, 248, 0.055)',
    'rgba(244, 63, 94, 0.036)',
    'rgba(251, 191, 36, 0.044)',
    'rgba(186, 218, 255, 0.052)',
    'rgba(6, 10, 18, 0.24)',
  ];
  for (let i = 0; i < 24; i++) {
    const px = 42 + hashFloat(i * 7 + 501) * 428;
    const py = hashFloat(i * 7 + 502) * 1024;
    const rx = 24 + hashFloat(i * 7 + 503) * 38;
    const ry = 110 + hashFloat(i * 7 + 504) * 180;
    const pg = rctx.createRadialGradient(px, py, 6, px, py, ry);
    pg.addColorStop(0, puddleTints[i % puddleTints.length]);
    pg.addColorStop(0.55, 'rgba(8, 12, 20, 0.09)');
    pg.addColorStop(1, 'rgba(7, 10, 16, 0)');
    rctx.fillStyle = pg;
    rctx.beginPath();
    rctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
    rctx.fill();
  }

  // Organic subtle aggregate mottling (eliminates harsh vertical barcode striping)
  for (let m = 0; m < 18; m++) {
    const mx = 36 + hashFloat(m * 11 + 313) * 440;
    const my = hashFloat(m * 11 + 317) * 1024;
    const mr = 38 + hashFloat(m * 11 + 319) * 56;
    const mg = rctx.createRadialGradient(mx, my, 4, mx, my, mr);
    mg.addColorStop(0, m % 2 === 0 ? 'rgba(255, 255, 255, 0.022)' : 'rgba(4, 6, 10, 0.08)');
    mg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    rctx.fillStyle = mg;
    rctx.beginPath();
    rctx.arc(mx, my, mr, 0, Math.PI * 2);
    rctx.fill();
  }

  // Crisp transverse asphalt slab expansion joints + subtle bitumen sealant
  for (let jy = 128; jy < 1024; jy += 256) {
    rctx.fillStyle = 'rgba(4, 6, 10, 0.78)';
    rctx.fillRect(14, jy, 484, 2.4);
    rctx.fillStyle = 'rgba(160, 178, 200, 0.16)';
    rctx.fillRect(14, jy + 2.4, 484, 1.2);
  }

  // Realistic sealed asphalt tar micro-cracks
  rctx.strokeStyle = 'rgba(4, 6, 10, 0.62)';
  rctx.lineWidth = 1.6;
  for (let c = 0; c < 7; c++) {
    let cx = 56 + hashFloat(c * 13 + 700) * 400;
    let cy = hashFloat(c * 13 + 701) * 900;
    rctx.beginPath();
    rctx.moveTo(cx, cy);
    for (let s = 0; s < 7; s++) {
      cx += (hashFloat(c * 100 + s * 2 + 710) - 0.5) * 34;
      cy += 16 + hashFloat(c * 100 + s * 2 + 711) * 24;
      rctx.lineTo(cx, cy);
    }
    rctx.stroke();
  }

  // Cast-iron gutter storm-drain grates recessed inside beveled concrete catch-basin aprons along curbs
  for (const gy of [192, 704]) {
    for (const gx of [18, 474]) {
      // Concrete catch-basin collar
      rctx.fillStyle = '#39424f';
      rctx.fillRect(gx - 2, gy - 3, 24, 50);
      rctx.strokeStyle = 'rgba(203, 213, 225, 0.28)';
      rctx.lineWidth = 1;
      rctx.strokeRect(gx - 2, gy - 3, 24, 50);
      // Recessed sump cavity + heavy cast-iron frame
      rctx.fillStyle = '#06090f';
      rctx.fillRect(gx + 1, gy, 18, 44);
      rctx.strokeStyle = '#526074';
      rctx.lineWidth = 1.6;
      rctx.strokeRect(gx + 1.5, gy + 0.5, 17, 43);
      rctx.fillStyle = '#334155';
      for (let slot = 4; slot < 40; slot += 5) {
        rctx.fillRect(gx + 3, gy + slot, 14, 2.2);
      }
    }
  }

  // Crisp beveled thermoplastic highway edge markings (amber left shoulder + crisp silver-white right shoulder)
  rctx.fillStyle = '#eab308';
  rctx.fillRect(10, 0, 7, 1024);
  rctx.fillStyle = 'rgba(255, 245, 180, 0.38)';
  rctx.fillRect(10, 0, 1.8, 1024);
  rctx.fillStyle = 'rgba(14, 18, 24, 0.42)';
  rctx.fillRect(17, 0, 4, 1024);

  rctx.fillStyle = '#e2e8f0';
  rctx.fillRect(495, 0, 7, 1024);
  rctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  rctx.fillRect(495, 0, 1.8, 1024);
  rctx.fillStyle = 'rgba(14, 18, 24, 0.42)';
  rctx.fillRect(491, 0, 4, 1024);

  // Razor-sharp thermoplastic pure-white highway dashed lane dividers + high-contrast dark bevels & Cat's-Eye studs
  for (let y = 24; y < 1024; y += 128) {
    rctx.fillStyle = 'rgba(4, 7, 12, 0.58)';
    rctx.fillRect(179.5, y - 1, 11, 74);
    rctx.fillRect(323.5, y - 1, 11, 74);
    rctx.fillStyle = '#f8fafc';
    rctx.fillRect(181, y, 8, 72);
    rctx.fillRect(325, y, 8, 72);
    // Raised thermoplastic paint crisp edge catchlight
    rctx.fillStyle = '#ffffff';
    rctx.fillRect(181, y, 2.2, 72);
    rctx.fillRect(325, y, 2.2, 72);
    // Subtle dark rubber tire-scuff wear over painted lane dashes
    rctx.fillStyle = 'rgba(12, 16, 22, 0.14)';
    rctx.fillRect(181, y + 18, 8, 8);
    rctx.fillRect(325, y + 44, 8, 9);

    // Photorealistic raised Cat's-Eye highway reflector studs between lane dashes & shoulders
    const studY = (y + 98) % 1024;
    for (const sx of [185, 329]) {
      rctx.fillStyle = '#060a12';
      rctx.fillRect(sx - 4.8, studY - 3.6, 9.6, 7.2);
      rctx.fillStyle = '#94a3b8';
      rctx.fillRect(sx - 3.5, studY - 2.5, 7, 5);
      rctx.fillStyle = '#ffffff';
      rctx.fillRect(sx - 2.5, studY - 1.3, 5, 2.6);
    }
    // Amber outer shoulder reflector studs
    rctx.fillStyle = '#0a101d';
    rctx.fillRect(19, studY - 3.2, 7.5, 6.4);
    rctx.fillRect(485.5, studY - 3.2, 7.5, 6.4);
    rctx.fillStyle = '#fde047';
    rctx.fillRect(20.5, studY - 1.5, 4.5, 3);
    rctx.fillRect(487, studY - 1.5, 4.5, 3);
  }

  // Subtle weathered urban lane-direction stencils
  for (const cx of laneCenters) {
    rctx.fillStyle = 'rgba(203, 213, 225, 0.18)';
    for (const cy of [256, 768]) {
      rctx.beginPath();
      rctx.moveTo(cx, cy - 26);
      rctx.lineTo(cx + 20, cy + 4);
      rctx.lineTo(cx + 11, cy + 4);
      rctx.lineTo(cx, cy - 13);
      rctx.lineTo(cx - 11, cy + 4);
      rctx.lineTo(cx - 20, cy + 4);
      rctx.closePath();
      rctx.fill();
    }
  }

  // Realistic weathered urban zebra crosswalk stripes with crisp bevels near segment entrance
  const zebraY = 868;
  for (let zx = 34; zx <= 452; zx += 38) {
    rctx.fillStyle = 'rgba(236, 242, 250, 0.78)';
    rctx.fillRect(zx, zebraY, 22, 92);
    rctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    rctx.fillRect(zx, zebraY, 22, 2.5);
    // Subtle dark tire scuffing across crosswalk bars
    rctx.fillStyle = 'rgba(14, 18, 26, 0.28)';
    rctx.fillRect(zx + 3, zebraY + 26, 16, 14);
    rctx.fillRect(zx + 2, zebraY + 62, 18, 12);
  }
  // Crisp white stop-bar line ahead of zebra crossing
  rctx.fillStyle = 'rgba(226, 232, 240, 0.68)';
  rctx.fillRect(28, zebraY - 18, 456, 7);

  // Detailed forged cast-iron utility manhole covers with concrete collar ring & anchor bolts
  const manholes: Array<[number, number, number]> = [
    [168, 412, 19],
    [346, 660, 19],
  ];
  for (const [mx, my, mr] of manholes) {
    // Concrete seating apron
    rctx.fillStyle = 'rgba(72, 82, 96, 0.42)';
    rctx.beginPath();
    rctx.arc(mx, my, mr + 5.5, 0, Math.PI * 2);
    rctx.fill();
    rctx.fillStyle = 'rgba(3, 5, 9, 0.88)';
    rctx.beginPath();
    rctx.arc(mx, my, mr + 3.2, 0, Math.PI * 2);
    rctx.fill();
    const ironGrad = rctx.createRadialGradient(mx - 4, my - 4, 2, mx, my, mr);
    ironGrad.addColorStop(0, '#64748b');
    ironGrad.addColorStop(0.62, '#334155');
    ironGrad.addColorStop(1, '#1a2333');
    rctx.fillStyle = ironGrad;
    rctx.beginPath();
    rctx.arc(mx, my, mr, 0, Math.PI * 2);
    rctx.fill();
    rctx.strokeStyle = '#94a3b8';
    rctx.lineWidth = 2;
    rctx.beginPath();
    rctx.arc(mx, my, mr - 2.5, 0, Math.PI * 2);
    rctx.stroke();
    rctx.strokeStyle = 'rgba(12, 18, 30, 0.85)';
    rctx.lineWidth = 1.5;
    for (let s = -10; s <= 10; s += 5) {
      rctx.beginPath();
      rctx.moveTo(mx + s, my - 11);
      rctx.lineTo(mx + s, my + 11);
      rctx.stroke();
    }
    // 4 perimeter rim lock bolts + twin lift keyholes
    rctx.fillStyle = '#06090f';
    rctx.fillRect(mx - 9, my - 2, 6, 4);
    rctx.fillRect(mx + 3, my - 2, 6, 4);
    for (let b = 0; b < 4; b++) {
      const a = (b * Math.PI) / 2 + Math.PI / 4;
      rctx.fillStyle = '#cbd5e1';
      rctx.beginPath();
      rctx.arc(mx + Math.cos(a) * (mr - 5), my + Math.sin(a) * (mr - 5), 1.4, 0, Math.PI * 2);
      rctx.fill();
    }
  }

  const roadAlbedo = new THREE.CanvasTexture(roadCanvas);
  roadAlbedo.colorSpace = THREE.SRGBColorSpace;
  roadAlbedo.wrapS = THREE.RepeatWrapping;
  roadAlbedo.wrapT = THREE.RepeatWrapping;
  roadAlbedo.repeat.set(1, 1);
  roadAlbedo.minFilter = THREE.LinearMipmapLinearFilter;
  roadAlbedo.magFilter = THREE.LinearFilter;
  roadAlbedo.anisotropy = maxAnisotropy;

  // 2. HD Wet Rainwater Sheen & Glossy Paint Roughness Map (1:1 UV aligned to roadAlbedo)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 512 * hdScale;
  roughCanvas.height = 1024 * roadScaleY;
  const rgctx = roughCanvas.getContext('2d')!;
  rgctx.scale(hdScale, roadScaleY);
  // Coarse matte urban asphalt roughness base (realistic 0.80-0.96 range, never mirror chrome!)
  rgctx.fillStyle = '#dcdcdc';
  rgctx.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 8500; i++) {
    const rx = hashFloat(i * 2 + 1200) * 512;
    const ry = hashFloat(i * 2 + 1201) * 1024;
    rgctx.fillStyle = i % 2 === 0 ? '#ededed' : '#b8b8b8';
    rgctx.fillRect(rx, ry, 1.5, 1.5);
  }
  // Soft feathered gently-worn tire tracks (subtle satin variation, ZERO bright zebra mirror bands!)
  for (const cx of laneCenters) {
    const wearGrad = rgctx.createLinearGradient(cx - 56, 0, cx + 56, 0);
    wearGrad.addColorStop(0, 'rgba(175, 175, 175, 0)');
    wearGrad.addColorStop(0.28, 'rgba(162, 162, 162, 0.34)');
    wearGrad.addColorStop(0.5, 'rgba(215, 215, 215, 0)');
    wearGrad.addColorStop(0.72, 'rgba(162, 162, 162, 0.34)');
    wearGrad.addColorStop(1, 'rgba(175, 175, 175, 0)');
    rgctx.fillStyle = wearGrad;
    rgctx.fillRect(cx - 56, 0, 112, 1024);
  }
  // Natural damp micro-variation patches (subtle specular depth without shiny discs)
  for (let i = 0; i < 20; i++) {
    const px = 42 + hashFloat(i * 7 + 501) * 428;
    const py = hashFloat(i * 7 + 502) * 1024;
    const rx = 28 + hashFloat(i * 7 + 503) * 44;
    const ry = 85 + hashFloat(i * 7 + 504) * 140;
    const pg = rgctx.createRadialGradient(px, py, 10, px, py, ry);
    pg.addColorStop(0, 'rgba(138, 138, 138, 0.36)');
    pg.addColorStop(0.6, 'rgba(176, 176, 176, 0.18)');
    pg.addColorStop(1, 'rgba(220, 220, 220, 0)');
    rgctx.fillStyle = pg;
    rgctx.beginPath();
    rgctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
    rgctx.fill();
  }
  // Glossy painted stripes, cat's-eye studs & metallic manhole/grate rims reflect crisp highlights
  rgctx.fillStyle = '#404040';
  rgctx.fillRect(8, 0, 9, 1024);
  rgctx.fillRect(495, 0, 9, 1024);
  for (let y = 24; y < 1024; y += 128) {
    rgctx.fillRect(181, y, 8, 72);
    rgctx.fillRect(325, y, 8, 72);
  }
  for (const [mx, my, mr] of manholes) {
    rgctx.fillStyle = '#2e2e2e';
    rgctx.beginPath();
    rgctx.arc(mx, my, mr, 0, Math.PI * 2);
    rgctx.fill();
  }
  const roadRoughness = new THREE.CanvasTexture(roughCanvas);
  roadRoughness.wrapS = THREE.RepeatWrapping;
  roadRoughness.wrapT = THREE.RepeatWrapping;
  roadRoughness.repeat.set(1, 1);
  roadRoughness.anisotropy = maxAnisotropy;

  // 3. HD Aligned Asphalt Relief Bump Map (raised thermoplastic paint, ruts, joints, grates & embossed manholes)
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 512 * hdScale;
  bumpCanvas.height = 1024 * roadScaleY;
  const bctx = bumpCanvas.getContext('2d')!;
  bctx.scale(hdScale, roadScaleY);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 1024);
  // Fine mineral granite micro-relief
  for (let i = 0; i < 10000; i++) {
    const bx = hashFloat(i * 3 + 9001) * 512;
    const by = hashFloat(i * 3 + 9002) * 1024;
    bctx.fillStyle = i % 3 === 0 ? '#b2b2b2' : i % 3 === 1 ? '#545454' : '#969696';
    bctx.fillRect(bx, by, 1.3, 1.3);
  }
  // Very soft subtle asphalt micro-trough along lane wheel paths (no hard step ridges)
  for (const cx of laneCenters) {
    const trough = bctx.createLinearGradient(cx - 54, 0, cx + 54, 0);
    trough.addColorStop(0, 'rgba(128, 128, 128, 0)');
    trough.addColorStop(0.3, 'rgba(104, 104, 104, 0.25)');
    trough.addColorStop(0.5, 'rgba(128, 128, 128, 0)');
    trough.addColorStop(0.7, 'rgba(104, 104, 104, 0.25)');
    trough.addColorStop(1, 'rgba(128, 128, 128, 0)');
    bctx.fillStyle = trough;
    bctx.fillRect(cx - 54, 0, 108, 1024);
  }
  // Transverse highway slab expansion grooves
  for (let jy = 128; jy < 1024; jy += 256) {
    bctx.fillStyle = '#1c1c1c';
    bctx.fillRect(14, jy, 484, 2.5);
    bctx.fillStyle = '#b8b8b8';
    bctx.fillRect(14, jy + 2.5, 484, 1.8);
  }
  // Recessed curb storm drains
  for (const gy of [192, 704]) {
    for (const gx of [20, 474]) {
      bctx.fillStyle = '#141414';
      bctx.fillRect(gx, gy, 18, 44);
      bctx.fillStyle = '#d0d0d0';
      for (let slot = 4; slot < 40; slot += 5) {
        bctx.fillRect(gx + 2, gy + slot, 14, 2.2);
      }
    }
  }
  // Raised 3D thermoplastic lane dividers, cat's-eye studs & crosswalk paint thickness
  bctx.fillStyle = '#d0d0d0';
  bctx.fillRect(8, 0, 9, 1024);
  bctx.fillRect(495, 0, 9, 1024);
  for (let y = 24; y < 1024; y += 128) {
    bctx.fillRect(181, y, 8, 72);
    bctx.fillRect(325, y, 8, 72);
    const studY = (y + 98) % 1024;
    bctx.fillStyle = '#ffffff';
    bctx.fillRect(181.5, studY - 2.5, 7, 5);
    bctx.fillRect(325.5, studY - 2.5, 7, 5);
    bctx.fillStyle = '#d0d0d0';
  }
  for (let zx = 34; zx <= 452; zx += 38) {
    bctx.fillRect(zx, zebraY, 22, 92);
  }
  // Deeply embossed cast-iron manhole covers & cross ribs
  for (const [mx, my, mr] of manholes) {
    bctx.fillStyle = '#141414';
    bctx.beginPath();
    bctx.arc(mx, my, mr + 4, 0, Math.PI * 2);
    bctx.fill();
    bctx.fillStyle = '#dcdcdc';
    bctx.beginPath();
    bctx.arc(mx, my, mr, 0, Math.PI * 2);
    bctx.fill();
    bctx.strokeStyle = '#323232';
    bctx.lineWidth = 2.4;
    for (let s = -10; s <= 10; s += 5) {
      bctx.beginPath();
      bctx.moveTo(mx + s, my - 11);
      bctx.lineTo(mx + s, my + 11);
      bctx.stroke();
    }
  }
  const roadBump = new THREE.CanvasTexture(bumpCanvas);
  roadBump.wrapS = THREE.RepeatWrapping;
  roadBump.wrapT = THREE.RepeatWrapping;
  roadBump.repeat.set(1, 1);
  roadBump.anisotropy = maxAnisotropy;

  // 4. Photorealistic Metropolitan Dark Basalt & Brushed Granite Sidewalk Slabs (1024x1024 desktop / 512x512 mobile)
  const swCanvas = document.createElement('canvas');
  swCanvas.width = 512 * hdScale;
  swCanvas.height = 512 * hdScale;
  const swctx = swCanvas.getContext('2d')!;
  swctx.scale(2 * hdScale, 2 * hdScale);
  swctx.fillStyle = '#181c24';
  swctx.fillRect(0, 0, 256, 256);
  const stonePalette: Array<[number, number, number]> = [
    [76, 83, 94],   // wet metropolitan basalt
    [88, 94, 104],  // brushed architectural granite
    [66, 72, 82],   // deep slate paver
    [82, 87, 94],   // weathered urban concrete tile
    [72, 78, 89],   // dark charcoal paving stone
  ];
  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    const xOffset = (row % 2) * 16;
    for (let col = -1; col < 8; col++) {
      const x = col * 32 + xOffset;
      const h = hashFloat((row + 1) * 37 + (col + 5) * 53);
      const base = stonePalette[Math.floor(h * 100) % stonePalette.length];
      const delta = Math.floor((h - 0.5) * 16);
      swctx.fillStyle = `rgb(${Math.min(255, base[0] + delta)}, ${Math.min(255, base[1] + delta)}, ${Math.min(255, base[2] + delta)})`;
      swctx.fillRect(x + 1.25, y + 1.25, 29.5, 29.5);
      // Crisp top & left chamfer specular catchlights + deep recessed damp mortar joint shadow
      swctx.fillStyle = 'rgba(226,238,252,0.22)';
      swctx.fillRect(x + 1.25, y + 1.25, 29.5, 1.6);
      swctx.fillRect(x + 1.25, y + 1.25, 1.3, 29.5);
      swctx.fillStyle = 'rgba(5,9,15,0.52)';
      swctx.fillRect(x + 1.25, y + 28.4, 29.5, 2.4);
      swctx.fillRect(x + 28.8, y + 1.25, 1.9, 29.5);
      // Subtle damp sky-sheen diagonal glaze on alternating basalt slabs
      if ((row + col) % 3 === 0) {
        swctx.fillStyle = 'rgba(186, 214, 244, 0.06)';
        swctx.fillRect(x + 3, y + 3, 25, 24);
      }
    }
  }
  // Subtle recessed stainless drainage inlay seam running across walkway tiles
  swctx.fillStyle = 'rgba(8, 12, 20, 0.65)';
  swctx.fillRect(0, 127, 256, 2.4);
  swctx.fillStyle = 'rgba(203, 213, 225, 0.24)';
  swctx.fillRect(0, 129.4, 256, 1.0);
  // High-frequency granite mineral crystal speckle across sidewalk slabs
  for (let i = 0; i < 3600; i++) {
    const sx = hashFloat(i * 2 + 14001) * 256;
    const sy = hashFloat(i * 2 + 14002) * 256;
    swctx.fillStyle = i % 2 === 0 ? 'rgba(232,242,255,0.11)' : 'rgba(6,9,14,0.24)';
    swctx.fillRect(sx, sy, 0.9, 0.9);
  }
  const sidewalkAlbedo = new THREE.CanvasTexture(swCanvas);
  sidewalkAlbedo.colorSpace = THREE.SRGBColorSpace;
  sidewalkAlbedo.wrapS = THREE.RepeatWrapping;
  sidewalkAlbedo.wrapT = THREE.RepeatWrapping;
  sidewalkAlbedo.repeat.set(4, 12);
  sidewalkAlbedo.minFilter = THREE.LinearMipmapLinearFilter;
  sidewalkAlbedo.magFilter = THREE.LinearFilter;
  sidewalkAlbedo.anisotropy = maxAnisotropy;

  const swBumpCanvas = document.createElement('canvas');
  swBumpCanvas.width = 512 * hdScale;
  swBumpCanvas.height = 512 * hdScale;
  const swb = swBumpCanvas.getContext('2d')!;
  swb.scale(2 * hdScale, 2 * hdScale);
  swb.fillStyle = '#a4a4a4';
  swb.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const sx = hashFloat(i * 2 + 14501) * 256;
    const sy = hashFloat(i * 2 + 14502) * 256;
    swb.fillStyle = i % 2 === 0 ? '#bababa' : '#8a8a8a';
    swb.fillRect(sx, sy, 0.95, 0.95);
  }
  swb.fillStyle = '#202020';
  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    const xOffset = (row % 2) * 16;
    swb.fillRect(0, y, 256, 2.4);
    for (let col = -1; col < 8; col++) {
      swb.fillRect(col * 32 + xOffset, y, 2.4, 32);
    }
  }
  const sidewalkBump = new THREE.CanvasTexture(swBumpCanvas);
  sidewalkBump.wrapS = THREE.RepeatWrapping;
  sidewalkBump.wrapT = THREE.RepeatWrapping;
  sidewalkBump.repeat.set(4, 12);
  sidewalkBump.anisotropy = maxAnisotropy;

  // 5. Photorealistic Metallic Metropolitan Express Transit Coach Livery (2048x1024 high-RAM PC / 1024x512 crisp HD low-RAM Android & iOS)
  const busScale = isMobile || maxTextureDimension <= 1024 ? 2 : 4;
  const busCanvas = document.createElement('canvas');
  busCanvas.width = 512 * busScale;
  busCanvas.height = 256 * busScale;
  const trctx = busCanvas.getContext('2d')!;
  trctx.scale(busScale, busScale);

  const busBumpCanvas = document.createElement('canvas');
  busBumpCanvas.width = 512 * busScale;
  busBumpCanvas.height = 256 * busScale;
  const bbctx = busBumpCanvas.getContext('2d')!;
  bbctx.scale(busScale, busScale);
  bbctx.fillStyle = '#9c9c9c'; // Painted aluminum body outer skin height
  bbctx.fillRect(0, 0, 512, 256);

  const busRoughCanvas = document.createElement('canvas');
  busRoughCanvas.width = 512 * busScale;
  busRoughCanvas.height = 256 * busScale;
  const brctx = busRoughCanvas.getContext('2d')!;
  brctx.scale(busScale, busScale);
  brctx.fillStyle = '#383838'; // Satin metallic painted coach panels
  brctx.fillRect(0, 0, 512, 256);

  // Brushed satin metallic silver-titanium aluminum coach skin gradient
  const coachGrad = trctx.createLinearGradient(0, 0, 0, 188);
  coachGrad.addColorStop(0, '#e3e9f0');
  coachGrad.addColorStop(0.24, '#c0cad6');
  coachGrad.addColorStop(0.62, '#8693a4');
  coachGrad.addColorStop(1, '#4c5868');
  trctx.fillStyle = coachGrad;
  trctx.fillRect(0, 0, 512, 188);

  // Dark obsidian mechanical lower skirt, baggage bay hatches & brake cooling louvers
  const skirtGrad = trctx.createLinearGradient(0, 186, 0, 256);
  skirtGrad.addColorStop(0, '#171f2b');
  skirtGrad.addColorStop(0.55, '#0f151e');
  skirtGrad.addColorStop(1, '#080c12');
  trctx.fillStyle = skirtGrad;
  trctx.fillRect(0, 186, 512, 70);
  brctx.fillStyle = '#8e8e8e'; // Matte composite lower skirt
  brctx.fillRect(0, 186, 512, 70);

  // Deep slate-navy executive express transit livery band + brushed gold & crisp white pinstripes
  trctx.fillStyle = '#10243b';
  trctx.fillRect(0, 144, 512, 38);
  trctx.fillStyle = '#d4a64a';
  trctx.fillRect(0, 141, 512, 3);
  trctx.fillStyle = 'rgba(226, 238, 252, 0.5)';
  trctx.fillRect(0, 182, 512, 2);

  // Fleet typography & clean express transit emblem along band
  trctx.fillStyle = 'rgba(241, 245, 249, 0.90)';
  trctx.font = 'bold 11px system-ui, sans-serif';
  trctx.fillText('METRO EXPRESS // 402', 112, 167);

  // Vertical aluminum chassis panel seams + flush luggage compartment latches & bump grooves
  for (let px = 64; px < 512; px += 64) {
    trctx.fillStyle = 'rgba(8, 12, 20, 0.54)';
    trctx.fillRect(px, 142, 1.6, 114);
    trctx.fillStyle = 'rgba(226, 232, 240, 0.20)';
    trctx.fillRect(px + 1.6, 142, 1.0, 114);
    bbctx.fillStyle = '#404040';
    bbctx.fillRect(px, 142, 1.6, 114);
    if (px < 360) {
      trctx.fillStyle = '#090e16';
      trctx.fillRect(px + 24, 212, 14, 4.5);
      trctx.fillStyle = '#64748b';
      trctx.fillRect(px + 26, 213, 10, 2);
      bbctx.fillStyle = '#242424';
      bbctx.fillRect(px + 24, 212, 14, 4.5);
    }
  }
  // Horizontal luggage-bay hinge seam
  trctx.fillStyle = 'rgba(6, 10, 16, 0.45)';
  trctx.fillRect(0, 186, 512, 1.8);
  bbctx.fillStyle = '#363636';
  bbctx.fillRect(0, 186, 512, 2);

  // Rear diesel/hybrid engine cooling radiator louver grille
  for (let vy = 196; vy <= 232; vy += 5) {
    trctx.fillStyle = '#05080d';
    trctx.fillRect(398, vy, 92, 2.8);
    trctx.fillStyle = 'rgba(165, 180, 198, 0.28)';
    trctx.fillRect(398, vy + 2.8, 92, 1);
    bbctx.fillStyle = '#181818';
    bbctx.fillRect(398, vy, 92, 2.8);
    bbctx.fillStyle = '#c8c8c8';
    bbctx.fillRect(398, vy + 2.8, 92, 1.2);
  }

  // Smoked flush-mounted panoramic coach glass ribbon with interior cabin depth, ceiling strip & rubber gaskets
  trctx.fillStyle = '#05080d';
  trctx.fillRect(14, 28, 484, 106);
  bbctx.fillStyle = '#565656'; // Recessed dark window mullion plane
  bbctx.fillRect(14, 28, 484, 106);
  brctx.fillStyle = '#a4a4a4'; // Matte black EPDM window rubber frame
  brctx.fillRect(14, 28, 484, 106);

  for (let wx = 20; wx < 484; wx += 76) {
    const isDoorBay = wx === 20 || wx === 248;
    const winGrad = trctx.createLinearGradient(wx, 32, wx, 130);
    winGrad.addColorStop(0, '#101d2c');
    winGrad.addColorStop(0.32, '#08101a');
    winGrad.addColorStop(0.75, '#04080f');
    winGrad.addColorStop(1, '#0b1522');
    trctx.fillStyle = winGrad;
    trctx.fillRect(wx, 32, 68, 98);
    bbctx.fillStyle = '#383838'; // Flush recessed glazing pane
    bbctx.fillRect(wx, 32, 68, 98);
    brctx.fillStyle = '#161616'; // Deep dark glossy automotive safety glass
    brctx.fillRect(wx, 32, 68, 98);

    // Warm recessed LED cabin ceiling strip & overhead parcel shelf hint
    trctx.fillStyle = 'rgba(255, 240, 204, 0.26)';
    trctx.fillRect(wx + 5, 38, 58, 3);
    trctx.fillStyle = 'rgba(18, 28, 40, 0.55)';
    trctx.fillRect(wx + 2, 46, 64, 4);

    if (isDoorBay) {
      // Articulated double-leaf transit door extending to lower stepwell + lower safety glass window
      trctx.fillStyle = '#0e1622';
      trctx.fillRect(wx, 134, 68, 104);
      trctx.fillStyle = '#070f1a';
      trctx.fillRect(wx + 8, 144, 21, 56);
      trctx.fillRect(wx + 39, 144, 21, 56);
      brctx.fillStyle = '#121212';
      brctx.fillRect(wx + 8, 144, 21, 56);
      brctx.fillRect(wx + 39, 144, 21, 56);
      // Center EPDM door vertical rubber seal + stainless interior grab rails
      trctx.fillStyle = 'rgba(8, 12, 20, 0.85)';
      trctx.fillRect(wx + 32.5, 32, 3, 206);
      bbctx.fillStyle = '#202020';
      bbctx.fillRect(wx + 32.5, 32, 3, 206);
      trctx.fillStyle = 'rgba(203, 213, 225, 0.50)';
      trctx.fillRect(wx + 24, 72, 2, 48);
      trctx.fillRect(wx + 42, 72, 2, 48);
    } else {
      trctx.fillStyle = 'rgba(6, 10, 18, 0.62)';
      trctx.fillRect(wx + 11, 90, 17, 36);
      trctx.fillRect(wx + 39, 90, 17, 36);
    }
    // Dark EPDM rubber gasket & anodized mullion frame
    trctx.strokeStyle = '#05080d';
    trctx.lineWidth = 2.4;
    trctx.strokeRect(wx, 32, 68, 98);
    bbctx.strokeStyle = '#c0c0c0';
    bbctx.lineWidth = 2.2;
    bbctx.strokeRect(wx, 32, 68, 98);

    // Crisp angled sky specular reflection streak
    trctx.fillStyle = 'rgba(222, 240, 255, 0.22)';
    trctx.beginPath();
    trctx.moveTo(wx + 8, 34);
    trctx.lineTo(wx + 28, 34);
    trctx.lineTo(wx + 12, 128);
    trctx.lineTo(wx + 2, 128);
    trctx.closePath();
    trctx.fill();
  }
  // Brushed stainless upper roof bevel highlight
  trctx.fillStyle = 'rgba(248, 250, 252, 0.52)';
  trctx.fillRect(0, 16, 512, 3.0);
  // Amber side safety marker reflectors along lower skirt
  for (const mx of [48, 176, 304, 444]) {
    trctx.fillStyle = '#f59e0b';
    trctx.fillRect(mx, 236, 14, 5);
    bbctx.fillStyle = '#d4d4d4';
    bbctx.fillRect(mx, 236, 14, 5);
  }
  const busSide = new THREE.CanvasTexture(busCanvas);
  busSide.colorSpace = THREE.SRGBColorSpace;
  busSide.generateMipmaps = true;
  busSide.minFilter = THREE.LinearMipmapLinearFilter;
  busSide.magFilter = THREE.LinearFilter;
  busSide.anisotropy = maxAnisotropy;
  const busSideBump = new THREE.CanvasTexture(busBumpCanvas);
  busSideBump.generateMipmaps = true;
  busSideBump.minFilter = THREE.LinearMipmapLinearFilter;
  busSideBump.magFilter = THREE.LinearFilter;
  busSideBump.anisotropy = maxAnisotropy;
  const busSideRoughness = new THREE.CanvasTexture(busRoughCanvas);
  busSideRoughness.generateMipmaps = true;
  busSideRoughness.minFilter = THREE.LinearMipmapLinearFilter;
  busSideRoughness.magFilter = THREE.LinearFilter;
  busSideRoughness.anisotropy = maxAnisotropy;

  // 6. Photorealistic HD Industrial Safety Hazard Steel Plate (1024x512 HD / 512x256 compact)
  const hazCanvas = document.createElement('canvas');
  hazCanvas.width = 512 * hdScale;
  hazCanvas.height = 256 * hdScale;
  const hctx = hazCanvas.getContext('2d')!;
  hctx.scale(2 * hdScale, 2 * hdScale);
  // Dark brushed carbon-steel base plate
  const hazBaseGrad = hctx.createLinearGradient(0, 0, 0, 128);
  hazBaseGrad.addColorStop(0, '#222731');
  hazBaseGrad.addColorStop(0.5, '#181d26');
  hazBaseGrad.addColorStop(1, '#10141c');
  hctx.fillStyle = hazBaseGrad;
  hctx.fillRect(0, 0, 256, 128);
  // Crisp high-visibility retro-reflective amber-gold diagonal hazard chevrons
  const stripeGrad = hctx.createLinearGradient(0, 0, 0, 128);
  stripeGrad.addColorStop(0, '#fbbf24');
  stripeGrad.addColorStop(0.5, '#f59e0b');
  stripeGrad.addColorStop(1, '#b45309');
  hctx.fillStyle = stripeGrad;
  for (let x = -128; x < 384; x += 48) {
    hctx.beginPath();
    hctx.moveTo(x, 12);
    hctx.lineTo(x + 22, 12);
    hctx.lineTo(x + 64, 116);
    hctx.lineTo(x + 42, 116);
    hctx.closePath();
    hctx.fill();
    // Crisp dark edge outline & bright reflective sheen lip on each chevron
    hctx.strokeStyle = 'rgba(8, 10, 16, 0.72)';
    hctx.lineWidth = 1.25;
    hctx.stroke();
  }
  // Brushed industrial gunmetal top/bottom steel frame rails & rivets
  hctx.fillStyle = '#2d3542';
  hctx.fillRect(0, 0, 256, 12);
  hctx.fillRect(0, 116, 256, 12);
  hctx.fillStyle = 'rgba(226, 232, 240, 0.22)';
  hctx.fillRect(0, 12, 256, 1.5);
  hctx.fillStyle = 'rgba(4, 6, 10, 0.65)';
  hctx.fillRect(0, 114.5, 256, 2);
  for (let rx = 16; rx < 256; rx += 32) {
    hctx.fillStyle = '#0e131b';
    hctx.beginPath();
    hctx.arc(rx, 6, 3, 0, Math.PI * 2);
    hctx.arc(rx, 122, 3, 0, Math.PI * 2);
    hctx.fill();
    hctx.fillStyle = '#7c8899';
    hctx.beginPath();
    hctx.arc(rx - 0.5, 5.5, 1.8, 0, Math.PI * 2);
    hctx.arc(rx - 0.5, 121.5, 1.8, 0, Math.PI * 2);
    hctx.fill();
  }
  // Realistic road grime & metallic edge wear speckle
  for (let i = 0; i < 1600; i++) {
    const gx = Math.floor(hashFloat(i * 2 + 18001) * 256);
    const gy = Math.floor(hashFloat(i * 2 + 18002) * 128);
    hctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(8,10,14,0.22)';
    hctx.fillRect(gx, gy, 2, 1);
  }
  const hazardStripe = new THREE.CanvasTexture(hazCanvas);
  hazardStripe.colorSpace = THREE.SRGBColorSpace;
  hazardStripe.wrapS = THREE.RepeatWrapping;
  hazardStripe.wrapT = THREE.RepeatWrapping;
  hazardStripe.anisotropy = maxAnisotropy;

  // 7. Ultra-HD Photorealistic Smoked-Steel Architectural Glass Curtain-Wall Skyscraper Facade
  const glassCanvas = document.createElement('canvas');
  glassCanvas.width = 512 * hdScale;
  glassCanvas.height = 512 * hdScale;
  const gctx = glassCanvas.getContext('2d')!;
  gctx.scale(hdScale, hdScale);
  const baseGlassGrad = gctx.createLinearGradient(0, 0, 512, 512);
  baseGlassGrad.addColorStop(0, '#08111e');
  baseGlassGrad.addColorStop(0.5, '#112338');
  baseGlassGrad.addColorStop(1, '#070f1b');
  gctx.fillStyle = baseGlassGrad;
  gctx.fillRect(0, 0, 512, 512);

  // Realistic executive office interior tones (warm tungsten, cool daylight, slate reflection — zero candy neon)
  const officeWinPalette = [
    '#f2d6a2',
    '#dbeafa',
    '#94c5e6',
    '#cfe0ee',
    '#e4bc80',
    '#79b1d4',
  ];
  for (let y = 0; y < 512; y += 32) {
    const isSkyLobby = y === 128 || y === 384;
    // Brushed dark anodized aluminum floor spandrel transom with subtle brushed metallic grain
    gctx.fillStyle = '#060c15';
    gctx.fillRect(0, y, 512, 6.5);
    gctx.fillStyle = isSkyLobby ? 'rgba(125, 211, 252, 0.56)' : 'rgba(148, 163, 184, 0.28)';
    gctx.fillRect(0, y + 4.8, 512, isSkyLobby ? 2.4 : 1.3);

    for (let x = 0; x < 512; x += 32) {
      const h = hashFloat(y * 37 + x * 53 + 77);
      const isLit = h > 0.52 || isSkyLobby;
      const winColor = isLit
        ? isSkyLobby
          ? '#b8e1f5'
          : officeWinPalette[Math.floor(h * 100) % officeWinPalette.length]
        : h > 0.28
          ? '#17304b'
          : '#0e1f33';

      const wg = gctx.createLinearGradient(x, y + 7, x + 28, y + 31);
      wg.addColorStop(0, winColor);
      wg.addColorStop(0.56, isLit ? '#213a56' : '#0d1c2e');
      wg.addColorStop(1, '#06101c');
      gctx.fillStyle = wg;
      gctx.fillRect(x + 2, y + 8, 28, 23);

      // Interior 3D recessed ceiling slab shadow, fluorescent light bay & executive drapery depth
      gctx.fillStyle = 'rgba(4, 8, 16, 0.66)';
      gctx.fillRect(x + 2, y + 8, 28, 4.5);
      if (isLit) {
        gctx.fillStyle = 'rgba(255, 250, 235, 0.38)';
        gctx.fillRect(x + 5, y + 13.5, 22, 1.8);
        // Subtle architectural Venetian blind slats & warm desk silhouette depth
        if (h > 0.62 && h <= 0.78) {
          gctx.fillStyle = 'rgba(10, 16, 28, 0.26)';
          gctx.fillRect(x + 2, y + 12, 28, 1.4);
          gctx.fillRect(x + 2, y + 15.5, 28, 1.4);
        }
        // Subtle vertical office partition / structural column silhouette
        if (h > 0.72) {
          gctx.fillStyle = 'rgba(8, 14, 24, 0.32)';
          gctx.fillRect(x + 15, y + 15, 2.2, 16);
        }
        // Subtle warm interior floor bounce glow at sill line
        gctx.fillStyle = 'rgba(255, 226, 175, 0.16)';
        gctx.fillRect(x + 3, y + 26.5, 26, 3.5);
      }
      // Sky-lobby architectural X-bracing diagonal structural truss
      if (isSkyLobby) {
        gctx.strokeStyle = 'rgba(15, 23, 42, 0.58)';
        gctx.lineWidth = 1.6;
        gctx.beginPath();
        gctx.moveTo(x + 2, y + 8);
        gctx.lineTo(x + 30, y + 31);
        gctx.moveTo(x + 30, y + 8);
        gctx.lineTo(x + 2, y + 31);
        gctx.stroke();
      }

      // Dark anodized titanium curtain mullion + crisp bevel catchlight
      gctx.fillStyle = 'rgba(125, 145, 170, 0.48)';
      gctx.fillRect(x, y + 6, 2.0, 26);
      gctx.fillStyle = 'rgba(3, 7, 14, 0.74)';
      gctx.fillRect(x + 2.0, y + 6, 1.8, 26);

      // Crisp exterior sky glare reflection streak
      gctx.fillStyle = 'rgba(224, 240, 255, 0.17)';
      gctx.beginPath();
      gctx.moveTo(x + 4, y + 9);
      gctx.lineTo(x + 12.5, y + 9);
      gctx.lineTo(x + 6.5, y + 30);
      gctx.lineTo(x + 4, y + 30);
      gctx.closePath();
      gctx.fill();
    }
  }

  // Crisp dual-band architectural glass sky & cloud reflection sweep
  const diagReflect = gctx.createLinearGradient(0, 0, 512, 512);
  diagReflect.addColorStop(0, 'rgba(255, 255, 255, 0.0)');
  diagReflect.addColorStop(0.32, 'rgba(186, 218, 242, 0.08)');
  diagReflect.addColorStop(0.46, 'rgba(235, 246, 255, 0.22)');
  diagReflect.addColorStop(0.54, 'rgba(148, 192, 224, 0.09)');
  diagReflect.addColorStop(0.76, 'rgba(224, 240, 255, 0.11)');
  diagReflect.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
  gctx.fillStyle = diagReflect;
  gctx.fillRect(0, 0, 512, 512);

  const buildingGlass = new THREE.CanvasTexture(glassCanvas);
  buildingGlass.colorSpace = THREE.SRGBColorSpace;
  buildingGlass.wrapS = THREE.RepeatWrapping;
  buildingGlass.wrapT = THREE.RepeatWrapping;
  buildingGlass.minFilter = THREE.LinearMipmapLinearFilter;
  buildingGlass.magFilter = THREE.LinearFilter;
  buildingGlass.anisotropy = maxAnisotropy;

  // 7b. HD Glass Curtain-Wall Extruded Mullion Bump & Specular Roughness Maps (1:1 UV matched)
  const glassBumpCanvas = document.createElement('canvas');
  glassBumpCanvas.width = 512 * hdScale;
  glassBumpCanvas.height = 512 * hdScale;
  const gbctx = glassBumpCanvas.getContext('2d')!;
  gbctx.scale(hdScale, hdScale);
  gbctx.fillStyle = '#202020'; // Deeply recessed glass panes
  gbctx.fillRect(0, 0, 512, 512);

  const glassRoughCanvas = document.createElement('canvas');
  glassRoughCanvas.width = 512 * hdScale;
  glassRoughCanvas.height = 512 * hdScale;
  const grctx = glassRoughCanvas.getContext('2d')!;
  grctx.scale(hdScale, hdScale);
  grctx.fillStyle = '#101010'; // Mirror-smooth architectural curtain glass
  grctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 32) {
    const isSkyLobby = y === 128 || y === 384;
    // Raised 3D horizontal metallic spandrel slab
    gbctx.fillStyle = isSkyLobby ? '#ffffff' : '#dcdcdc';
    gbctx.fillRect(0, y, 512, 6.5);
    gbctx.fillStyle = '#787878';
    gbctx.fillRect(0, y + 6.5, 512, 1.8);

    grctx.fillStyle = '#646464'; // Brushed satin metal transom
    grctx.fillRect(0, y, 512, 6.5);

    for (let x = 0; x < 512; x += 32) {
      // Raised 3D vertical titanium mullions
      gbctx.fillStyle = '#ececec';
      gbctx.fillRect(x, y, 2.8, 32);
      gbctx.fillStyle = '#585858';
      gbctx.fillRect(x + 2.8, y + 6.5, 1.8, 25.5);

      grctx.fillStyle = '#565656';
      grctx.fillRect(x, y, 2.8, 32);
    }
  }
  const buildingGlassBump = new THREE.CanvasTexture(glassBumpCanvas);
  buildingGlassBump.wrapS = THREE.RepeatWrapping;
  buildingGlassBump.wrapT = THREE.RepeatWrapping;
  buildingGlassBump.anisotropy = maxAnisotropy;

  const buildingGlassRoughness = new THREE.CanvasTexture(glassRoughCanvas);
  buildingGlassRoughness.wrapS = THREE.RepeatWrapping;
  buildingGlassRoughness.wrapT = THREE.RepeatWrapping;
  buildingGlassRoughness.anisotropy = maxAnisotropy;

  // 8. Ultra-HD Photorealistic Architectural Limestone / Sandstone / Brick Masonry Facade
  const concCanvas = document.createElement('canvas');
  concCanvas.width = 512 * hdScale;
  concCanvas.height = 512 * hdScale;
  const cctx = concCanvas.getContext('2d')!;
  cctx.scale(hdScale, hdScale);
  cctx.fillStyle = '#cfcac1';
  cctx.fillRect(0, 0, 512, 512);
  // Subtle natural ashlar stone & brick tonal variation (multiplies cleanly with colorful facade materials)
  for (let by = 0; by < 512; by += 16) {
    for (let bx = 0; bx < 512; bx += 32) {
      const shade = Math.floor((hashFloat(bx * 17 + by * 31 + 101) - 0.5) * 22);
      const offset = (Math.floor(by / 16) % 2) * 16;
      cctx.fillStyle = `rgb(${208 + shade}, ${203 + shade}, ${196 + shade})`;
      cctx.fillRect((bx + offset) % 512 + 1, by + 1, 30, 14.5);
    }
  }
  // Crisp mortar joints & fine architectural mineral aggregate
  cctx.fillStyle = 'rgba(28, 30, 36, 0.24)';
  for (let by = 0; by < 512; by += 16) {
    cctx.fillRect(0, by, 512, 1.3);
  }
  for (let i = 0; i < 2800; i++) {
    const cx = hashFloat(i * 2 + 20001) * 512;
    const cy = hashFloat(i * 2 + 20002) * 512;
    cctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.09)' : 'rgba(20,22,26,0.12)';
    cctx.fillRect(cx, cy, 2, 1.4);
  }
  const realWinColors = ['#f6dfb0', '#b7d4ec', '#ebd09a', '#cce0f0', '#e3cda6'];
  for (let y = 16; y < 500; y += 44) {
    // Architectural stone stringcourse ledge & deep under-shadow
    cctx.fillStyle = '#e5e1d8';
    cctx.fillRect(0, y - 8, 512, 4.5);
    cctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    cctx.fillRect(0, y - 8, 512, 1.2);
    cctx.fillStyle = 'rgba(12, 16, 24, 0.44)';
    cctx.fillRect(0, y - 3.5, 512, 3);

    for (let x = 14; x < 498; x += 42) {
      // Recessed cream-limestone window frame & dark anodized interior glazing pocket
      cctx.fillStyle = '#a49f96';
      cctx.fillRect(x - 3, y - 3, 36, 33);
      cctx.fillStyle = '#0d1522';
      cctx.fillRect(x, y, 30, 27);
      const h = hashFloat(x * 19 + y * 43 + 9);
      const isWarmLit = h > 0.50;
      cctx.fillStyle = isWarmLit
        ? realWinColors[Math.floor(h * 100) % realWinColors.length]
        : h > 0.24
          ? '#264463'
          : '#192d44';
      cctx.fillRect(x + 2, y + 3, 26, 22);

      // Deep top reveal shadow inside recessed window pocket
      cctx.fillStyle = 'rgba(5, 9, 16, 0.62)';
      cctx.fillRect(x + 2, y + 2, 26, 4.5);

      // Crisp dark-bronze window casement mullions
      cctx.fillStyle = 'rgba(20, 26, 36, 0.90)';
      cctx.fillRect(x + 14, y + 2, 2, 23);
      cctx.fillRect(x + 2, y + 12, 26, 2);

      // Realistic angled sky reflection streak across glass pane
      cctx.fillStyle = 'rgba(225, 240, 255, 0.24)';
      cctx.fillRect(x + 3, y + 3, 6, 18);

      // Protruding limestone window sill + subtle rain-drip weathering
      cctx.fillStyle = '#ebe7de';
      cctx.fillRect(x - 4, y + 27, 38, 3.6);
      cctx.fillStyle = 'rgba(12, 16, 22, 0.45)';
      cctx.fillRect(x - 4, y + 30.6, 38, 2.8);
      cctx.fillStyle = 'rgba(18, 20, 26, 0.12)';
      cctx.fillRect(x - 1, y + 33.4, 32, 7.2);
    }
  }
  const buildingConcrete = new THREE.CanvasTexture(concCanvas);
  buildingConcrete.colorSpace = THREE.SRGBColorSpace;
  buildingConcrete.wrapS = THREE.RepeatWrapping;
  buildingConcrete.wrapT = THREE.RepeatWrapping;
  buildingConcrete.minFilter = THREE.LinearMipmapLinearFilter;
  buildingConcrete.magFilter = THREE.LinearFilter;
  buildingConcrete.anisotropy = maxAnisotropy;

  // 8b. HD Architectural Masonry Relief Bump & Window-Glass Roughness Maps (1:1 UV matched)
  const concBumpCanvas = document.createElement('canvas');
  concBumpCanvas.width = 512 * hdScale;
  concBumpCanvas.height = 512 * hdScale;
  const cbctx = concBumpCanvas.getContext('2d')!;
  cbctx.scale(hdScale, hdScale);
  cbctx.fillStyle = '#9a9a9a'; // Masonry wall surface
  cbctx.fillRect(0, 0, 512, 512);

  const concRoughCanvas = document.createElement('canvas');
  concRoughCanvas.width = 512 * hdScale;
  concRoughCanvas.height = 512 * hdScale;
  const crctx = concRoughCanvas.getContext('2d')!;
  crctx.scale(hdScale, hdScale);
  crctx.fillStyle = '#c8c8c8'; // Matte architectural stone
  crctx.fillRect(0, 0, 512, 512);

  // Subtle recessed ashlar stone mortar joints
  cbctx.fillStyle = '#6c6c6c';
  for (let by = 0; by < 512; by += 16) {
    cbctx.fillRect(0, by, 512, 1.4);
  }
  for (let y = 16; y < 500; y += 44) {
    // Protruding 3D horizontal cornice molding
    cbctx.fillStyle = '#f2f2f2';
    cbctx.fillRect(0, y - 8, 512, 5);
    cbctx.fillStyle = '#444444';
    cbctx.fillRect(0, y - 3, 512, 2);

    for (let x = 14; x < 498; x += 42) {
      // Raised outer stone frame surround
      cbctx.fillStyle = '#e0e0e0';
      cbctx.fillRect(x - 3, y - 3, 36, 33);
      // Deeply recessed window cavity
      cbctx.fillStyle = '#141414';
      cbctx.fillRect(x, y, 30, 27);
      // Raised window mullions inside recess
      cbctx.fillStyle = '#848484';
      cbctx.fillRect(x + 14, y + 2, 2, 23);
      cbctx.fillRect(x + 2, y + 12, 26, 2);
      // Protruding stone window sill
      cbctx.fillStyle = '#ffffff';
      cbctx.fillRect(x - 4, y + 27, 38, 4);

      // Glossy glass pane roughness contrast vs matte stone facade
      crctx.fillStyle = '#161616';
      crctx.fillRect(x + 2, y + 2, 26, 23);
    }
  }
  const buildingConcreteBump = new THREE.CanvasTexture(concBumpCanvas);
  buildingConcreteBump.wrapS = THREE.RepeatWrapping;
  buildingConcreteBump.wrapT = THREE.RepeatWrapping;
  buildingConcreteBump.anisotropy = maxAnisotropy;

  const buildingConcreteRoughness = new THREE.CanvasTexture(concRoughCanvas);
  buildingConcreteRoughness.wrapS = THREE.RepeatWrapping;
  buildingConcreteRoughness.wrapT = THREE.RepeatWrapping;
  buildingConcreteRoughness.anisotropy = maxAnisotropy;

  // 8c. Real-World Street-Level Building Podium Facade (Granite Colonnade Piers + Double-Height Retail Arcade, no miniature upper windows)
  const podCanvas = document.createElement('canvas');
  podCanvas.width = 512 * hdScale;
  podCanvas.height = 256 * hdScale;
  const pctx = podCanvas.getContext('2d')!;
  pctx.scale(hdScale, hdScale);

  // Polished dark granite lower plinth & warm honed limestone ashlar colonnade
  const podBaseGrad = pctx.createLinearGradient(0, 0, 0, 256);
  podBaseGrad.addColorStop(0, '#cfc8bc');
  podBaseGrad.addColorStop(0.76, '#c2bbb0');
  podBaseGrad.addColorStop(0.78, '#464d59');
  podBaseGrad.addColorStop(1, '#2d333d');
  pctx.fillStyle = podBaseGrad;
  pctx.fillRect(0, 0, 512, 256);

  // Large-format architectural limestone ashlar blocks
  for (let py = 0; py < 200; py += 25) {
    for (let px = 0; px < 512; px += 64) {
      const shade = Math.floor((hashFloat(px * 13 + py * 29 + 303) - 0.5) * 16);
      const off = (Math.floor(py / 25) % 2) * 32;
      pctx.fillStyle = `rgb(${204 + shade}, ${198 + shade}, ${188 + shade})`;
      pctx.fillRect((px + off) % 512 + 1.5, py + 1.5, 61, 22.5);
    }
  }
  pctx.fillStyle = 'rgba(20, 24, 32, 0.22)';
  for (let py = 0; py < 200; py += 25) {
    pctx.fillRect(0, py, 512, 1.5);
  }
  // Natural granite mineral speckle on street-level stonework
  for (let i = 0; i < 2200; i++) {
    const gx = hashFloat(i * 2 + 23001) * 512;
    const gy = hashFloat(i * 2 + 23002) * 256;
    pctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(15,18,24,0.12)';
    pctx.fillRect(gx, gy, 1.8, 1.5);
  }
  // Top cornice frieze & architectural brushed-bronze horizontal lintel band
  pctx.fillStyle = '#e6e0d4';
  pctx.fillRect(0, 0, 512, 14);
  pctx.fillStyle = 'rgba(12, 16, 24, 0.42)';
  pctx.fillRect(0, 14, 512, 4);
  pctx.fillStyle = '#4a3d31';
  pctx.fillRect(0, 44, 512, 12);

  // Double-height street-level storefront glazing bays framed by wide granite piers
  for (const bx of [28, 152, 276, 400]) {
    const bw = 88;
    // Recessed bronze window surround
    pctx.fillStyle = '#232830';
    pctx.fillRect(bx - 4, 56, bw + 8, 154);
    const shopGrad = pctx.createLinearGradient(bx, 60, bx, 206);
    shopGrad.addColorStop(0, '#182b3f');
    shopGrad.addColorStop(0.32, '#2d455c');
    shopGrad.addColorStop(0.74, '#b88f5a');
    shopGrad.addColorStop(1, '#5c422a');
    pctx.fillStyle = shopGrad;
    pctx.fillRect(bx, 60, bw, 146);
    // Warm interior showroom pendant glow & ceiling beam
    pctx.fillStyle = 'rgba(255, 232, 185, 0.42)';
    pctx.fillRect(bx + 8, 72, bw - 16, 8);
    pctx.fillStyle = 'rgba(255, 224, 160, 0.16)';
    pctx.fillRect(bx + 4, 145, bw - 8, 56);
    // Vertical bronze mullion + entry transom rail
    pctx.fillStyle = '#1b2029';
    pctx.fillRect(bx + bw * 0.5 - 2, 60, 4, 146);
    pctx.fillRect(bx, 102, bw, 4);
    // Natural crisp sky glare reflection streak across street glass
    pctx.fillStyle = 'rgba(225, 240, 255, 0.22)';
    pctx.beginPath();
    pctx.moveTo(bx + 6, 62);
    pctx.lineTo(bx + 26, 62);
    pctx.lineTo(bx + 12, 204);
    pctx.lineTo(bx + 6, 204);
    pctx.closePath();
    pctx.fill();
  }
  const podiumFacade = new THREE.CanvasTexture(podCanvas);
  podiumFacade.colorSpace = THREE.SRGBColorSpace;
  podiumFacade.wrapS = THREE.RepeatWrapping;
  podiumFacade.wrapT = THREE.ClampToEdgeWrapping;
  podiumFacade.minFilter = THREE.LinearMipmapLinearFilter;
  podiumFacade.magFilter = THREE.LinearFilter;
  podiumFacade.anisotropy = maxAnisotropy;

  const podBumpCanvas = document.createElement('canvas');
  podBumpCanvas.width = 512 * hdScale;
  podBumpCanvas.height = 256 * hdScale;
  const pbctx = podBumpCanvas.getContext('2d')!;
  pbctx.scale(hdScale, hdScale);
  pbctx.fillStyle = '#a8a8a8';
  pbctx.fillRect(0, 0, 512, 256);
  pbctx.fillStyle = '#d8d8d8';
  pbctx.fillRect(0, 0, 512, 14);
  pbctx.fillRect(0, 210, 512, 46);
  pbctx.fillStyle = '#626262';
  for (let py = 0; py < 200; py += 25) {
    pbctx.fillRect(0, py, 512, 1.5);
  }
  for (const bx of [28, 152, 276, 400]) {
    pbctx.fillStyle = '#c8c8c8';
    pbctx.fillRect(bx - 4, 56, 96, 154);
    pbctx.fillStyle = '#1a1a1a';
    pbctx.fillRect(bx, 60, 88, 146);
    pbctx.fillStyle = '#929292';
    pbctx.fillRect(bx + 42, 60, 4, 146);
    pbctx.fillRect(bx, 102, 88, 4);
  }
  const podiumFacadeBump = new THREE.CanvasTexture(podBumpCanvas);
  podiumFacadeBump.wrapS = THREE.RepeatWrapping;
  podiumFacadeBump.wrapT = THREE.ClampToEdgeWrapping;
  podiumFacadeBump.anisotropy = maxAnisotropy;

  const podRoughCanvas = document.createElement('canvas');
  podRoughCanvas.width = 512 * hdScale;
  podRoughCanvas.height = 256 * hdScale;
  const prctx = podRoughCanvas.getContext('2d')!;
  prctx.scale(hdScale, hdScale);
  prctx.fillStyle = '#c4c4c4';
  prctx.fillRect(0, 0, 512, 256);
  prctx.fillStyle = '#585858'; // Honed granite base sheen
  prctx.fillRect(0, 210, 512, 46);
  for (const bx of [28, 152, 276, 400]) {
    prctx.fillStyle = '#141414'; // Specular street-level storefront glass
    prctx.fillRect(bx, 60, 88, 146);
  }
  const podiumFacadeRoughness = new THREE.CanvasTexture(podRoughCanvas);
  podiumFacadeRoughness.wrapS = THREE.RepeatWrapping;
  podiumFacadeRoughness.wrapT = THREE.ClampToEdgeWrapping;
  podiumFacadeRoughness.anisotropy = maxAnisotropy;

  // 8d. Real-World Emerald Expressway Overhead Highway Directional Gantry Sign (512x160)
  const hwCanvas = document.createElement('canvas');
  hwCanvas.width = 512 * hdScale;
  hwCanvas.height = 160 * hdScale;
  const hwctx = hwCanvas.getContext('2d')!;
  hwctx.scale(hdScale, hdScale);
  const hwGrad = hwctx.createLinearGradient(0, 0, 0, 160);
  hwGrad.addColorStop(0, '#0a4f36');
  hwGrad.addColorStop(0.5, '#0d6143');
  hwGrad.addColorStop(1, '#08422d');
  hwctx.fillStyle = hwGrad;
  hwctx.fillRect(0, 0, 512, 160);
  // Crisp white retro-reflective highway border
  hwctx.strokeStyle = '#f8fafc';
  hwctx.lineWidth = 5;
  hwctx.strokeRect(8, 8, 496, 144);
  // Route Shield Badge (M-09)
  hwctx.fillStyle = '#f8fafc';
  hwctx.fillRect(24, 24, 86, 48);
  hwctx.fillStyle = '#0f172a';
  hwctx.font = '900 13px sans-serif';
  hwctx.textAlign = 'center';
  hwctx.fillText('METRO', 67, 39);
  hwctx.font = '900 26px sans-serif';
  hwctx.fillText('M-09', 67, 65);
  // Highway Destination Typography
  hwctx.textAlign = 'left';
  hwctx.fillStyle = '#ffffff';
  hwctx.font = '900 22px sans-serif';
  hwctx.fillText('DOWNTOWN EXPRESS', 124, 50, 266);
  hwctx.fillStyle = '#fde047';
  hwctx.font = '800 15px monospace';
  hwctx.fillText('CENTRAL DISTRICT · THROUGH LANES', 124, 78, 358);
  // Exit Badge on Right
  hwctx.fillStyle = '#facc15';
  hwctx.fillRect(402, 24, 90, 26);
  hwctx.fillStyle = '#0f172a';
  hwctx.font = '900 12px sans-serif';
  hwctx.textAlign = 'center';
  hwctx.fillText('EXIT 1.2 KM', 447, 41);
  // Clean 3-Lane Downward Arrows
  for (const ax of [104, 256, 408]) {
    hwctx.fillStyle = '#ffffff';
    hwctx.beginPath();
    hwctx.moveTo(ax - 7, 102);
    hwctx.lineTo(ax + 7, 102);
    hwctx.lineTo(ax + 7, 126);
    hwctx.lineTo(ax + 18, 126);
    hwctx.lineTo(ax, 144);
    hwctx.lineTo(ax - 18, 126);
    hwctx.lineTo(ax - 7, 126);
    hwctx.closePath();
    hwctx.fill();
  }
  const highwaySign = new THREE.CanvasTexture(hwCanvas);
  highwaySign.colorSpace = THREE.SRGBColorSpace;
  highwaySign.anisotropy = maxAnisotropy;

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
    sc.width = 512 * hdScale;
    sc.height = 256 * hdScale;
    const sctx = sc.getContext('2d')!;
    sctx.scale(2 * hdScale, 2 * hdScale);
    const panelGrad = sctx.createLinearGradient(0, 0, 0, 128);
    panelGrad.addColorStop(0, spec.bg);
    panelGrad.addColorStop(0.5, '#070c18');
    panelGrad.addColorStop(1, spec.bg);
    sctx.fillStyle = panelGrad;
    sctx.fillRect(0, 0, 256, 128);
    // Crisp brushed aluminum micro-scan grid & double LED neon bezel
    sctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    for (let gy = 14; gy < 114; gy += 6) {
      sctx.fillRect(14, gy, 228, 1);
    }
    sctx.strokeStyle = spec.border;
    sctx.lineWidth = 5;
    sctx.strokeRect(7, 7, 242, 114);
    sctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    sctx.lineWidth = 1.25;
    sctx.strokeRect(13, 13, 230, 102);
    // Razor-sharp shadowed typography
    sctx.textAlign = 'center';
    sctx.font = '900 32px sans-serif';
    sctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
    sctx.fillText(spec.label, 129.5, 64.5);
    sctx.fillStyle = spec.accent;
    sctx.fillText(spec.label, 128, 63);
    sctx.fillStyle = '#f8fafc';
    sctx.font = '800 17px monospace';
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
  for (let i = 0; i < 3600; i++) {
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
  skinBumpCanvas.width = 256;
  skinBumpCanvas.height = 256;
  const skb = skinBumpCanvas.getContext('2d')!;
  skb.fillStyle = '#808080';
  skb.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3200; i++) {
    const sx = Math.floor(hashFloat(i * 2 + 51000) * 256);
    const sy = Math.floor(hashFloat(i * 2 + 51001) * 256);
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

  // 11. Athletic Tech-Jacket Ripstop Sleeve Fabric Texture (512x512 HD / 256x256 compact)
  const slCanvas = document.createElement('canvas');
  slCanvas.width = 256 * hdScale;
  slCanvas.height = 256 * hdScale;
  const slctx = slCanvas.getContext('2d')!;
  slctx.scale(hdScale, hdScale);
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

  // 12. Cyber-Runner Smartwatch Dial Texture (256x256 HD)
  const wCanvas = document.createElement('canvas');
  wCanvas.width = 128 * hdScale;
  wCanvas.height = 128 * hdScale;
  const wctx = wCanvas.getContext('2d')!;
  wctx.scale(hdScale, hdScale);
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

  // 13. Realistic Furrowed Tree Bark Albedo & Bump Maps (512x512 HD)
  const barkCanvas = document.createElement('canvas');
  barkCanvas.width = 256 * hdScale;
  barkCanvas.height = 256 * hdScale;
  const bkctx = barkCanvas.getContext('2d')!;
  bkctx.scale(hdScale, hdScale);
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
  barkBumpCanvas.width = 256 * hdScale;
  barkBumpCanvas.height = 256 * hdScale;
  const bkb = barkBumpCanvas.getContext('2d')!;
  bkb.scale(hdScale, hdScale);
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

  // 14. Botanical Leaf Cluster Albedo & Bump Maps (512x512 HD crisp individual leaves)
  const folCanvas = document.createElement('canvas');
  folCanvas.width = 256 * hdScale;
  folCanvas.height = 256 * hdScale;
  const fctx = folCanvas.getContext('2d')!;
  fctx.scale(hdScale, hdScale);
  fctx.fillStyle = '#38463b';
  fctx.fillRect(0, 0, 256, 256);
  const folBumpCanvas = document.createElement('canvas');
  folBumpCanvas.width = 256 * hdScale;
  folBumpCanvas.height = 256 * hdScale;
  const fbctx = folBumpCanvas.getContext('2d')!;
  fbctx.scale(hdScale, hdScale);
  fbctx.fillStyle = '#303030';
  fbctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 820; i++) {
    const lx = hashFloat(i * 5 + 81000) * 256;
    const ly = hashFloat(i * 5 + 81001) * 256;
    const lr = 3.8 + hashFloat(i * 5 + 81002) * 6.0;
    const angle = hashFloat(i * 5 + 81003) * Math.PI * 2;
    const shade = 164 + Math.floor(hashFloat(i * 5 + 81004) * 88);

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

  // 15. Pro Cyber-Mecha Metallic Livery & Carbon-Hex Robot Armor Maps (1024x1024 desktop / 512x512 mobile)
  const robCanvas = document.createElement('canvas');
  robCanvas.width = 512 * hdScale;
  robCanvas.height = 512 * hdScale;
  const rbc = robCanvas.getContext('2d')!;
  rbc.scale(hdScale, hdScale);

  // Rich anodized cobalt-titanium pearl metallic base gradient
  const robGrad = rbc.createLinearGradient(0, 0, 512, 512);
  robGrad.addColorStop(0, '#5a6473');
  robGrad.addColorStop(0.24, '#47505e');
  robGrad.addColorStop(0.5, '#6e7888');
  robGrad.addColorStop(0.76, '#3e4754');
  robGrad.addColorStop(1, '#262d38');
  rbc.fillStyle = robGrad;
  rbc.fillRect(0, 0, 512, 512);

  // Machined brushed aerospace satin-titanium upper armor shell
  const titaniumGrad = rbc.createLinearGradient(0, 0, 512, 190);
  titaniumGrad.addColorStop(0, '#828d9c');
  titaniumGrad.addColorStop(0.5, '#606a78');
  titaniumGrad.addColorStop(1, '#3a424f');
  rbc.fillStyle = titaniumGrad;
  rbc.beginPath();
  rbc.moveTo(0, 0);
  rbc.lineTo(512, 0);
  rbc.lineTo(512, 138);
  rbc.lineTo(356, 178);
  rbc.lineTo(156, 178);
  rbc.lineTo(0, 138);
  rbc.closePath();
  rbc.fill();

  // Dark forged gunmetal lower armor fairing
  const gunmetalGrad = rbc.createLinearGradient(0, 330, 512, 512);
  gunmetalGrad.addColorStop(0, '#3e4754');
  gunmetalGrad.addColorStop(0.5, '#2b323d');
  gunmetalGrad.addColorStop(1, '#181d25');
  rbc.fillStyle = gunmetalGrad;
  rbc.beginPath();
  rbc.moveTo(0, 356);
  rbc.lineTo(164, 336);
  rbc.lineTo(348, 336);
  rbc.lineTo(512, 356);
  rbc.lineTo(512, 462);
  rbc.lineTo(0, 462);
  rbc.closePath();
  rbc.fill();

  // Fine directional brushed aerospace titanium micro-grain
  for (let y = 0; y < 512; y += 2) {
    const shade = hashFloat(y * 19 + 4100);
    rbc.fillStyle = shade > 0.5 ? 'rgba(220,235,250,0.06)' : 'rgba(6,10,18,0.10)';
    rbc.fillRect(0, y, 512, 1);
  }

  // Realistic woven dark carbon-fiber diagonal twill inlay band across mid-panel
  rbc.fillStyle = '#0c1018';
  rbc.fillRect(0, 192, 512, 128);
  for (let hy = 192; hy < 320; hy += 6) {
    for (let hx = 0; hx < 512; hx += 12) {
      const ox = ((hy / 6) % 2) * 6;
      rbc.fillStyle = 'rgba(92, 108, 132, 0.22)';
      rbc.fillRect(hx + ox, hy, 5, 3);
      rbc.fillStyle = 'rgba(28, 36, 48, 0.35)';
      rbc.fillRect(hx + ox + 5, hy + 3, 5, 3);
    }
  }

  // Subtle machined brushed dark steel chamfer trim lines
  rbc.strokeStyle = '#9aa5b4';
  rbc.lineWidth = 2.4;
  rbc.beginPath();
  rbc.moveTo(16, 184);
  rbc.lineTo(154, 184);
  rbc.lineTo(192, 148);
  rbc.lineTo(320, 148);
  rbc.lineTo(358, 184);
  rbc.lineTo(496, 184);
  rbc.moveTo(16, 328);
  rbc.lineTo(154, 328);
  rbc.lineTo(192, 364);
  rbc.lineTo(320, 364);
  rbc.lineTo(358, 328);
  rbc.lineTo(496, 328);
  rbc.stroke();

  // Deep CNC milled armor panel seams + micro-bevel shadow
  rbc.strokeStyle = 'rgba(4, 8, 14, 0.85)';
  rbc.lineWidth = 4;
  rbc.strokeRect(22, 22, 468, 468);
  rbc.strokeStyle = 'rgba(180, 198, 220, 0.16)';
  rbc.lineWidth = 1.5;
  rbc.strokeRect(26, 26, 460, 460);

  // Razor-thin precision cyan optical telemetry conduit
  rbc.strokeStyle = 'rgba(34, 211, 238, 0.72)';
  rbc.lineWidth = 2.2;
  rbc.beginPath();
  rbc.moveTo(36, 256);
  rbc.lineTo(152, 256);
  rbc.lineTo(188, 228);
  rbc.lineTo(324, 228);
  rbc.lineTo(360, 256);
  rbc.lineTo(476, 256);
  rbc.stroke();

  // Subtle laser-etched industrial serial markings
  rbc.fillStyle = 'rgba(203, 213, 225, 0.55)';
  rbc.font = '700 13px monospace';
  rbc.textAlign = 'center';
  rbc.fillText('RGM // MK-V TITANIUM', 256, 76);
  rbc.fillStyle = 'rgba(148, 163, 184, 0.45)';
  rbc.font = '700 12px monospace';
  rbc.fillText('TACTICAL EXO-CHASSIS', 256, 418);

  // Recessed machined titanium hex Torx bolts
  const rivetPts = [
    [48, 48],
    [464, 48],
    [48, 464],
    [464, 464],
    [256, 46],
    [256, 466],
  ];
  for (const [rx, ry] of rivetPts) {
    rbc.fillStyle = '#0f141d';
    rbc.beginPath();
    rbc.arc(rx, ry, 7, 0, Math.PI * 2);
    rbc.fill();
    rbc.fillStyle = '#8b99ad';
    rbc.beginPath();
    rbc.arc(rx, ry, 4.5, 0, Math.PI * 2);
    rbc.fill();
    rbc.fillStyle = '#1e2634';
    rbc.beginPath();
    rbc.arc(rx, ry, 2, 0, Math.PI * 2);
    rbc.fill();
  }

  const robotArmorAlbedo = new THREE.CanvasTexture(robCanvas);
  robotArmorAlbedo.colorSpace = THREE.SRGBColorSpace;
  robotArmorAlbedo.wrapS = THREE.RepeatWrapping;
  robotArmorAlbedo.wrapT = THREE.RepeatWrapping;
  robotArmorAlbedo.anisotropy = maxAnisotropy;

  const robBumpCanvas = document.createElement('canvas');
  robBumpCanvas.width = 512 * hdScale;
  robBumpCanvas.height = 512 * hdScale;
  const rbb = robBumpCanvas.getContext('2d')!;
  rbb.scale(hdScale, hdScale);
  rbb.fillStyle = '#929292';
  rbb.fillRect(0, 0, 512, 512);
  // Brushed grain + recessed hex band in bump heightmap
  for (let y = 0; y < 512; y += 2) {
    rbb.fillStyle = hashFloat(y * 19 + 4100) > 0.5 ? '#9c9c9c' : '#868686';
    rbb.fillRect(0, y, 512, 1);
  }
  rbb.fillStyle = '#686868';
  rbb.fillRect(0, 196, 512, 120);
  rbb.strokeStyle = '#b4b4b4';
  rbb.lineWidth = 1.5;
  for (let hy = 200; hy < 316; hy += 12) {
    for (let hx = 0; hx < 512; hx += 14) {
      const ox = (Math.floor(hy / 12) % 2) * 7;
      rbb.strokeRect(hx + ox, hy, 10, 8);
    }
  }
  rbb.strokeStyle = '#242424';
  rbb.lineWidth = 6;
  rbb.strokeRect(24, 24, 464, 464);
  rbb.beginPath();
  rbb.moveTo(24, 196);
  rbb.lineTo(148, 196);
  rbb.lineTo(188, 156);
  rbb.lineTo(324, 156);
  rbb.lineTo(364, 196);
  rbb.lineTo(488, 196);
  rbb.moveTo(24, 316);
  rbb.lineTo(148, 316);
  rbb.lineTo(188, 356);
  rbb.lineTo(324, 356);
  rbb.lineTo(364, 316);
  rbb.lineTo(488, 316);
  rbb.stroke();
  for (const [rx, ry] of rivetPts) {
    rbb.fillStyle = '#2c2c2c';
    rbb.beginPath();
    rbb.arc(rx, ry, 8, 0, Math.PI * 2);
    rbb.fill();
    rbb.fillStyle = '#dadada';
    rbb.beginPath();
    rbb.arc(rx, ry, 4.5, 0, Math.PI * 2);
    rbb.fill();
  }
  const robotArmorBump = new THREE.CanvasTexture(robBumpCanvas);
  robotArmorBump.wrapS = THREE.RepeatWrapping;
  robotArmorBump.wrapT = THREE.RepeatWrapping;
  robotArmorBump.anisotropy = maxAnisotropy;

  // 16. High-Resolution 512x512 Crisp Photorealistic Lunar Surface (Maria + Rim-Lit Craters + Tycho Rays + Limb Darkening)
  const moonCanvas = document.createElement('canvas');
  moonCanvas.width = 512;
  moonCanvas.height = 512;
  const mctx = moonCanvas.getContext('2d')!;
  const baseMoonGrad = mctx.createRadialGradient(220, 220, 24, 256, 256, 260);
  baseMoonGrad.addColorStop(0.0, '#f8fafc');
  baseMoonGrad.addColorStop(0.55, '#e2e8f0');
  baseMoonGrad.addColorStop(0.86, '#cbd5e1');
  baseMoonGrad.addColorStop(1.0, '#94a3b8');
  mctx.fillStyle = baseMoonGrad;
  mctx.fillRect(0, 0, 512, 512);

  // Fine crisp lunar regolith grain
  for (let i = 0; i < 2800; i++) {
    const gx = Math.floor(hashFloat(i * 3 + 90100) * 512);
    const gy = Math.floor(hashFloat(i * 3 + 90101) * 512);
    mctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(51,65,85,0.14)';
    mctx.fillRect(gx, gy, 2, 2);
  }

  // Iconic dark basaltic lunar maria (Sea of Tranquility, Oceanus Procellarum, Mare Imbrium)
  const maria: Array<[number, number, number, number, number]> = [
    [164, 174, 96, 72, 0.42],
    [268, 206, 78, 60, 0.38],
    [332, 260, 72, 56, 0.35],
    [206, 294, 86, 54, 0.32],
    [122, 252, 66, 60, 0.34],
    [380, 176, 60, 48, 0.30],
    [248, 134, 62, 42, 0.28],
  ];
  for (const [mx, my, rx, ry, alpha] of maria) {
    const mg = mctx.createRadialGradient(mx, my, 8, mx, my, Math.max(rx, ry));
    mg.addColorStop(0, `rgba(51, 65, 85, ${alpha})`);
    mg.addColorStop(0.65, `rgba(71, 85, 105, ${alpha * 0.72})`);
    mg.addColorStop(1, 'rgba(148, 163, 184, 0)');
    mctx.fillStyle = mg;
    mctx.beginPath();
    mctx.ellipse(mx, my, rx, ry, 0.35, 0, Math.PI * 2);
    mctx.fill();
  }

  // Crisp shadowed craters with bright sunlit northwest rims
  for (let i = 0; i < 82; i++) {
    const mx = hashFloat(i * 4 + 91000) * 512;
    const my = hashFloat(i * 4 + 91001) * 512;
    const mr = 3.5 + hashFloat(i * 4 + 91002) * 23;
    // Outer bright ejecta rim
    mctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    mctx.lineWidth = Math.max(1.1, mr * 0.13);
    mctx.beginPath();
    mctx.arc(mx - mr * 0.08, my - mr * 0.08, mr, 0, Math.PI * 2);
    mctx.stroke();

    // Inner recessed bowl shadow
    const g = mctx.createRadialGradient(mx + mr * 0.18, my + mr * 0.18, mr * 0.08, mx, my, mr);
    g.addColorStop(0, 'rgba(51, 65, 85, 0.48)');
    g.addColorStop(0.7, 'rgba(100, 116, 139, 0.25)');
    g.addColorStop(1, 'rgba(226, 232, 240, 0)');
    mctx.fillStyle = g;
    mctx.beginPath();
    mctx.arc(mx, my, mr * 0.94, 0, Math.PI * 2);
    mctx.fill();
  }

  // Bright Tycho crater ray burst on southern hemisphere
  const tychoX = 290;
  const tychoY = 382;
  mctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
  mctx.lineWidth = 1.8;
  for (let r = 0; r < 14; r++) {
    const a = (r / 14) * Math.PI * 2 + 0.2;
    const len = 34 + (r % 3) * 28;
    mctx.beginPath();
    mctx.moveTo(tychoX + Math.cos(a) * 6, tychoY + Math.sin(a) * 6);
    mctx.lineTo(tychoX + Math.cos(a) * len, tychoY + Math.sin(a) * len);
    mctx.stroke();
  }

  // Subtle realistic spherical terminator shade across lower-right lunar limb
  const limbShade = mctx.createLinearGradient(96, 96, 468, 468);
  limbShade.addColorStop(0.0, 'rgba(255, 255, 255, 0.08)');
  limbShade.addColorStop(0.58, 'rgba(15, 23, 42, 0.0)');
  limbShade.addColorStop(1.0, 'rgba(15, 23, 42, 0.28)');
  mctx.fillStyle = limbShade;
  mctx.fillRect(0, 0, 512, 512);

  const moonAlbedo = new THREE.CanvasTexture(moonCanvas);
  moonAlbedo.colorSpace = THREE.SRGBColorSpace;
  moonAlbedo.anisotropy = maxAnisotropy;

  // 16b. Ultra-Smooth Inverse-Square Radial Celestial Corona Texture (zero harsh white ring artifacts)
  const celCanvas = document.createElement('canvas');
  celCanvas.width = 256;
  celCanvas.height = 256;
  const celCtx = celCanvas.getContext('2d')!;
  const celGrad = celCtx.createRadialGradient(128, 128, 2, 128, 128, 126);
  celGrad.addColorStop(0.0, 'rgba(255, 255, 255, 0.92)');
  celGrad.addColorStop(0.14, 'rgba(255, 251, 232, 0.52)');
  celGrad.addColorStop(0.32, 'rgba(255, 238, 198, 0.16)');
  celGrad.addColorStop(0.56, 'rgba(255, 224, 175, 0.045)');
  celGrad.addColorStop(0.82, 'rgba(255, 215, 160, 0.01)');
  celGrad.addColorStop(1.0, 'rgba(255, 215, 160, 0.0)');
  celCtx.fillStyle = celGrad;
  celCtx.fillRect(0, 0, 256, 256);
  const celestialGlow = new THREE.CanvasTexture(celCanvas);
  celestialGlow.colorSpace = THREE.SRGBColorSpace;

  // 16c. Razor-Sharp Diamond Star Sparkle Sprite (for crisp night starfield points)
  const starCanvas = document.createElement('canvas');
  starCanvas.width = 64;
  starCanvas.height = 64;
  const stCtx = starCanvas.getContext('2d')!;
  const stCore = stCtx.createRadialGradient(32, 32, 0.5, 32, 32, 26);
  stCore.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  stCore.addColorStop(0.18, 'rgba(255, 255, 255, 0.96)');
  stCore.addColorStop(0.38, 'rgba(220, 240, 255, 0.34)');
  stCore.addColorStop(1.0, 'rgba(180, 220, 255, 0.0)');
  stCtx.fillStyle = stCore;
  stCtx.fillRect(0, 0, 64, 64);
  // Crisp slender 4-point star cross glints
  stCtx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  stCtx.fillRect(30.5, 6, 3, 52);
  stCtx.fillRect(6, 30.5, 52, 3);
  const starSprite = new THREE.CanvasTexture(starCanvas);
  starSprite.colorSpace = THREE.SRGBColorSpace;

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

  // 21. Colorful Classic Sidewalk Cafe Striped Umbrella Canopy Texture (512x256 HD)
  const umbCanvas = document.createElement('canvas');
  umbCanvas.width = 256 * hdScale;
  umbCanvas.height = 128 * hdScale;
  const uctx = umbCanvas.getContext('2d')!;
  uctx.scale(hdScale, hdScale);
  const stripeColors = ['#dc2626', '#fffbeb', '#0284c7', '#fffbeb', '#16a34a', '#fffbeb', '#f59e0b', '#fffbeb'];
  const sw = 256 / stripeColors.length;
  for (let i = 0; i < stripeColors.length; i++) {
    uctx.fillStyle = stripeColors[i];
    uctx.fillRect(i * sw, 0, Math.ceil(sw), 128);
  }
  uctx.fillStyle = '#b45309';
  uctx.fillRect(0, 116, 256, 12);
  const cafeUmbrella = new THREE.CanvasTexture(umbCanvas);
  cafeUmbrella.colorSpace = THREE.SRGBColorSpace;
  cafeUmbrella.wrapS = THREE.RepeatWrapping;

  // 21b. Classic Colorful Striped Storefront Awning Texture (512x128 HD)
  const awnCanvas = document.createElement('canvas');
  awnCanvas.width = 256 * hdScale;
  awnCanvas.height = 64 * hdScale;
  const actx = awnCanvas.getContext('2d')!;
  actx.scale(hdScale, hdScale);
  for (let i = 0; i < 8; i++) {
    actx.fillStyle = i % 2 === 0 ? '#ffffff' : '#e2e8f0';
    actx.fillRect(i * 32, 0, 16, 64);
    actx.fillStyle = '#fef3c7';
    actx.fillRect(i * 32 + 16, 0, 16, 64);
  }
  // Classic scalloped valance border along bottom
  actx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  actx.fillRect(0, 56, 256, 8);
  const classicAwning = new THREE.CanvasTexture(awnCanvas);
  classicAwning.colorSpace = THREE.SRGBColorSpace;
  classicAwning.wrapS = THREE.RepeatWrapping;
  classicAwning.repeat.set(3, 1);

  // 22. Roadside 3D Squad Arena Cyber-Billboard CanvasTexture (768x256)
  const sectorBillboardCanvas = document.createElement('canvas');
  sectorBillboardCanvas.width = 768;
  sectorBillboardCanvas.height = 256;
  drawSquadArenaBillboard(sectorBillboardCanvas);
  const sectorBillboard = new THREE.CanvasTexture(sectorBillboardCanvas);
  sectorBillboard.colorSpace = THREE.SRGBColorSpace;
  sectorBillboard.anisotropy = maxAnisotropy;

  // 23. Holographic Metro Information Kiosk Display Texture (512x768 HD)
  const holoCanvas = document.createElement('canvas');
  holoCanvas.width = 256 * hdScale;
  holoCanvas.height = 384 * hdScale;
  const hktx = holoCanvas.getContext('2d')!;
  hktx.scale(hdScale, hdScale);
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

  // 25. Giant Building Live LCD TV Broadcast Textures (512x320 widescreen 16:10 HD)
  const makeLcdTexture = (): THREE.CanvasTexture => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 320;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAnisotropy;
    return t;
  };
  const lcdLoading = makeLcdTexture();
  const lcdIntro = makeLcdTexture();
  const lcdLeaderboard = makeLcdTexture();
  const apexArenaBillboard = makeLcdTexture();
  updateBuildingLcdLoading(lcdLoading, 1.2, 'PLAYER');
  updateBuildingLcdIntro(lcdIntro, 0.8);
  updateBuildingLcdLeaderboard(lcdLeaderboard, [], 'PLAYER', 0, 0.4);
  updateApexArenaBillboard(apexArenaBillboard, 0.5);

  // 26. Real Municipal Highway / Avenue Wayfinding Sign Blade (256x128 crisp coated aluminum)
  const hsCanvas = document.createElement('canvas');
  hsCanvas.width = 256;
  hsCanvas.height = 128;
  const hsCtx = hsCanvas.getContext('2d')!;
  const hsBg = hsCtx.createLinearGradient(0, 0, 0, 128);
  hsBg.addColorStop(0, '#0f4c3a');
  hsBg.addColorStop(1, '#093428');
  hsCtx.fillStyle = hsBg;
  hsCtx.fillRect(0, 0, 256, 128);
  hsCtx.strokeStyle = '#e2e8f0';
  hsCtx.lineWidth = 5;
  hsCtx.strokeRect(4, 4, 248, 120);
  hsCtx.fillStyle = '#f59e0b';
  hsCtx.fillRect(14, 14, 98, 22);
  hsCtx.fillStyle = '#0f172a';
  hsCtx.font = '900 13px sans-serif';
  hsCtx.textAlign = 'center';
  hsCtx.fillText('METRO 09', 63, 30);
  hsCtx.fillStyle = '#f8fafc';
  hsCtx.font = '900 28px sans-serif';
  hsCtx.textAlign = 'left';
  hsCtx.fillText('APEX BLVD', 16, 74);
  hsCtx.fillStyle = '#cbd5e1';
  hsCtx.font = '700 14px sans-serif';
  hsCtx.fillText('CENTRAL PLAZA  200m  ->', 16, 102);
  const holoStreetSign = new THREE.CanvasTexture(hsCanvas);
  holoStreetSign.colorSpace = THREE.SRGBColorSpace;
  holoStreetSign.anisotropy = maxAnisotropy;

  // 22. Professional Digital Overhead Monorail Express Side Panel Texture
  const monoCanvas = document.createElement('canvas');
  monoCanvas.width = 1024;
  monoCanvas.height = 256;
  const mCtx = monoCanvas.getContext('2d')!;

  // Sleek aerospace titanium-obsidian metallic hull gradient
  const hullGrad = mCtx.createLinearGradient(0, 0, 0, 256);
  hullGrad.addColorStop(0, '#0f1b2e');
  hullGrad.addColorStop(0.24, '#1b2c46');
  hullGrad.addColorStop(0.54, '#0c1628');
  hullGrad.addColorStop(0.84, '#132238');
  hullGrad.addColorStop(1, '#08101d');
  mCtx.fillStyle = hullGrad;
  mCtx.fillRect(0, 0, 1024, 256);

  // Subtle horizontal brushed-metal sheen & panel seams
  mCtx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  mCtx.lineWidth = 2;
  for (let px = 128; px < 1024; px += 128) {
    mCtx.beginPath();
    mCtx.moveTo(px, 10);
    mCtx.lineTo(px, 246);
    mCtx.stroke();
  }

  // Top luminous digital LED route ticker bar
  mCtx.fillStyle = '#040a16';
  mCtx.fillRect(28, 14, 968, 36);
  mCtx.strokeStyle = '#38bdf8';
  mCtx.lineWidth = 2;
  mCtx.strokeRect(28, 14, 968, 36);

  // Dot-matrix subtle scanline inside ticker
  mCtx.fillStyle = 'rgba(56, 189, 248, 0.14)';
  for (let y = 18; y < 48; y += 5) {
    mCtx.fillRect(32, y, 960, 1.5);
  }

  mCtx.fillStyle = '#67e8f9';
  mCtx.font = '900 20px monospace';
  mCtx.textAlign = 'left';
  mCtx.fillText('RGM MAGLEV EXPRESS // LINE 09', 46, 39);
  mCtx.fillStyle = '#facc15';
  mCtx.textAlign = 'right';
  mCtx.fillText('APEX SKYWAY  ·  320 KM/H  >>>', 978, 39);

  // Continuous Panoramic Tinted Cyber-Glass Window Ribbon (5 segmented pods)
  const winBandY = 66;
  const winBandH = 92;
  mCtx.fillStyle = '#050b16';
  mCtx.fillRect(26, winBandY - 6, 972, winBandH + 12);

  for (let wIdx = 0; wIdx < 5; wIdx++) {
    const wx = 40 + wIdx * 192;
    const ww = 168;
    const winGrad = mCtx.createLinearGradient(wx, winBandY, wx, winBandY + winBandH);
    winGrad.addColorStop(0, '#103558');
    winGrad.addColorStop(0.35, '#22d3ee');
    winGrad.addColorStop(0.55, '#0e4a73');
    winGrad.addColorStop(1, '#071b32');
    mCtx.fillStyle = winGrad;
    mCtx.fillRect(wx, winBandY, ww, winBandH);

    // Interior digital cabin glow bar + diagonal glass reflection
    mCtx.fillStyle = 'rgba(224, 242, 254, 0.32)';
    mCtx.fillRect(wx + 8, winBandY + 10, ww - 16, 10);
    mCtx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    mCtx.beginPath();
    mCtx.moveTo(wx + 18, winBandY);
    mCtx.lineTo(wx + 54, winBandY);
    mCtx.lineTo(wx + 22, winBandY + winBandH);
    mCtx.lineTo(wx - 4, winBandY + winBandH);
    mCtx.closePath();
    mCtx.fill();

    // Window frame bevel
    mCtx.strokeStyle = '#67e8f9';
    mCtx.lineWidth = 2.5;
    mCtx.strokeRect(wx, winBandY, ww, winBandH);

    // Subtle interior telemetry HUD bars inside cabin windows
    mCtx.fillStyle = 'rgba(250, 204, 21, 0.65)';
    mCtx.fillRect(wx + 14, winBandY + winBandH - 18, 42, 5);
    mCtx.fillStyle = 'rgba(103, 232, 249, 0.7)';
    mCtx.fillRect(wx + 64, winBandY + winBandH - 18, 28, 5);
  }

  // Dual Fiber-Optic Telemetry Strips below windows (Cyan primary + Amber accent)
  mCtx.fillStyle = '#22d3ee';
  mCtx.fillRect(16, 178, 992, 11);
  mCtx.fillStyle = '#e0f2fe';
  mCtx.fillRect(16, 181, 992, 4);

  mCtx.fillStyle = '#f59e0b';
  mCtx.fillRect(16, 198, 992, 7);

  // Lower Aero Skirt + Digital Carriage Badge Numbers
  mCtx.fillStyle = '#071122';
  mCtx.fillRect(16, 214, 992, 30);
  mCtx.fillStyle = '#94a3b8';
  mCtx.font = 'bold 16px monospace';
  mCtx.textAlign = 'left';
  mCtx.fillText('UNIT-09X // AUTONOMOUS TRANSIT', 42, 235);
  mCtx.fillStyle = '#38bdf8';
  mCtx.textAlign = 'right';
  mCtx.fillText('MAG-LEV PROPULSION ACTIVE', 980, 235);

  const monorailDigitalSide = new THREE.CanvasTexture(monoCanvas);
  monorailDigitalSide.colorSpace = THREE.SRGBColorSpace;
  monorailDigitalSide.anisotropy = maxAnisotropy;

  const allTextures: THREE.CanvasTexture[] = [
    roadAlbedo,
    roadBump,
    roadRoughness,
    sidewalkAlbedo,
    sidewalkBump,
    busSide,
    busSideBump,
    busSideRoughness,
    hazardStripe,
    buildingGlass,
    buildingGlassBump,
    buildingGlassRoughness,
    buildingConcrete,
    buildingConcreteBump,
    buildingConcreteRoughness,
    ...neonSigns,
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
    classicAwning,
    celestialGlow,
    starSprite,
    holoKioskMap,
    digitalBinMap,
    lcdLoading,
    lcdIntro,
    lcdLeaderboard,
    apexArenaBillboard,
    holoStreetSign,
    monorailDigitalSide,
  ];

  // 28. Showroom Forged Diagonal 2x2 Twill Carbon-Fiber Weave (512x512 HD seamless tiling for car aero parts)
  const cfCanvas = document.createElement('canvas');
  cfCanvas.width = 256 * hdScale;
  cfCanvas.height = 256 * hdScale;
  const cfctx = cfCanvas.getContext('2d')!;
  cfctx.scale(hdScale, hdScale);
  cfctx.fillStyle = '#0b0e14';
  cfctx.fillRect(0, 0, 256, 256);
  const cell = 8;
  for (let y = 0; y < 256; y += cell) {
    for (let x = 0; x < 256; x += cell) {
      const diag = ((x / cell + y / cell) & 3);
      if (diag === 0 || diag === 1) {
        const g = cfctx.createLinearGradient(x, y, x + cell, y + cell);
        g.addColorStop(0, '#384355');
        g.addColorStop(0.5, '#1f2735');
        g.addColorStop(1, '#10141c');
        cfctx.fillStyle = g;
      } else {
        const g = cfctx.createLinearGradient(x + cell, y, x, y + cell);
        g.addColorStop(0, '#262e3d');
        g.addColorStop(0.5, '#131922');
        g.addColorStop(1, '#090c12');
        cfctx.fillStyle = g;
      }
      cfctx.fillRect(x + 0.5, y + 0.5, cell - 1, cell - 1);
    }
  }
  const carbonWeave = new THREE.CanvasTexture(cfCanvas);
  carbonWeave.colorSpace = THREE.SRGBColorSpace;
  carbonWeave.wrapS = THREE.RepeatWrapping;
  carbonWeave.wrapT = THREE.RepeatWrapping;
  carbonWeave.repeat.set(4, 2);

  // 29. Reflective Metropolitan License Plate Texture (512x128 HD crisp automotive plate)
  const lpPlateCanvas = document.createElement('canvas');
  lpPlateCanvas.width = 256 * hdScale;
  lpPlateCanvas.height = 64 * hdScale;
  const lpp = lpPlateCanvas.getContext('2d')!;
  lpp.scale(hdScale, hdScale);
  const plateGrad = lpp.createLinearGradient(0, 0, 0, 64);
  plateGrad.addColorStop(0, '#f8fafc');
  plateGrad.addColorStop(0.5, '#e2e8f0');
  plateGrad.addColorStop(1, '#cbd5e1');
  lpp.fillStyle = plateGrad;
  lpp.fillRect(0, 0, 256, 64);
  // Dark outer metallic frame
  lpp.strokeStyle = '#0f172a';
  lpp.lineWidth = 4;
  lpp.strokeRect(2, 2, 252, 60);
  // Cobalt-blue metro registry band on left
  lpp.fillStyle = '#1d4ed8';
  lpp.fillRect(4, 4, 30, 56);
  lpp.fillStyle = '#fbbf24';
  lpp.beginPath();
  lpp.arc(19, 24, 7, 0, Math.PI * 2);
  lpp.fill();
  lpp.fillStyle = '#ffffff';
  lpp.font = 'bold 11px sans-serif';
  lpp.textAlign = 'center';
  lpp.fillText('GT', 19, 50);
  // Crisp embossed plate number
  lpp.fillStyle = '#0f172a';
  lpp.font = '900 32px monospace';
  lpp.textAlign = 'center';
  lpp.fillText('RGM 904', 146, 44);
  const licensePlate = new THREE.CanvasTexture(lpPlateCanvas);
  licensePlate.colorSpace = THREE.SRGBColorSpace;

  // 30. Aerospace UAV High-RPM Carbon Rotor Motion-Blur Disc (128x128 radial sweep + red warning tip)
  const rbCanvas = document.createElement('canvas');
  rbCanvas.width = 128;
  rbCanvas.height = 128;
  const rbcCtx = rbCanvas.getContext('2d')!;
  const rGrad = rbcCtx.createRadialGradient(64, 64, 8, 64, 64, 62);
  rGrad.addColorStop(0.0, 'rgba(30, 41, 59, 0.05)');
  rGrad.addColorStop(0.28, 'rgba(51, 65, 85, 0.34)');
  rGrad.addColorStop(0.74, 'rgba(148, 163, 184, 0.28)');
  rGrad.addColorStop(0.86, 'rgba(226, 232, 240, 0.42)');
  rGrad.addColorStop(0.93, 'rgba(239, 68, 68, 0.56)');
  rGrad.addColorStop(0.97, 'rgba(248, 250, 252, 0.24)');
  rGrad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
  rbcCtx.fillStyle = rGrad;
  rbcCtx.beginPath();
  rbcCtx.arc(64, 64, 62, 0, Math.PI * 2);
  rbcCtx.fill();
  const rotorBlur = new THREE.CanvasTexture(rbCanvas);
  rotorBlur.colorSpace = THREE.SRGBColorSpace;

  allTextures.push(
    carbonWeave,
    licensePlate,
    rotorBlur,
    podiumFacade,
    podiumFacadeBump,
    podiumFacadeRoughness,
    highwaySign,
  );
  const dynamicLcdTextures = new Set<THREE.CanvasTexture>([
    lcdLoading,
    lcdIntro,
    lcdLeaderboard,
    apexArenaBillboard,
    sectorBillboard,
  ]);
  for (const tex of allTextures) {
    if (dynamicLcdTextures.has(tex)) {
      // Skip live GPU mipmap pyramid rebuilds during gameplay LCD/ad refreshes (eliminates 15-40ms frame hitches)
      tex.generateMipmaps = false;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.anisotropy = Math.min(4, maxAnisotropy);
    } else {
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.anisotropy = maxAnisotropy;
    }
    tex.needsUpdate = true;
  }

  return {
    roadAlbedo,
    roadBump,
    roadRoughness,
    sidewalkAlbedo,
    sidewalkBump,
    busSide,
    busSideBump,
    busSideRoughness,
    hazardStripe,
    buildingGlass,
    buildingGlassBump,
    buildingGlassRoughness,
    buildingConcrete,
    buildingConcreteBump,
    buildingConcreteRoughness,
    podiumFacade,
    podiumFacadeBump,
    podiumFacadeRoughness,
    highwaySign,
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
    classicAwning,
    celestialGlow,
    starSprite,
    holoKioskMap,
    digitalBinMap,
    lcdLoading,
    lcdIntro,
    lcdLeaderboard,
    apexArenaBillboard,
    holoStreetSign,
    monorailDigitalSide,
    carbonWeave,
    licensePlate,
    rotorBlur,
  };
}
