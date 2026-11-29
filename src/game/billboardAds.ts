import type { MatchHistoryItem } from './types';

export type BillboardAdCategory = 'cyber_promo' | 'winner_highlight';

export interface BillboardLeaderboardRef {
  rank: number;
  name: string;
  distance: number;
  isLocal?: boolean;
}

export interface LocalizedRegionProfile {
  regionCode: string;
  cityHub: string;
  districtTag: string;
  currencySymbol: string;
  greetingTag: string;
}

export interface BillboardAdItem {
  id: string;
  category: BillboardAdCategory;
  badge: string;
  headline: string;
  subheadline: string;
  footerTag: string;
  accentHex: string;
  secondaryHex: string;
  bgStartHex: string;
  bgMidHex: string;
  bgEndHex: string;
  channelTag: string;
  metricBadge?: string;
}

const REGION_PROFILES: Record<string, LocalizedRegionProfile> = {
  IN: {
    regionCode: 'IN',
    cityHub: 'NEO-DELHI // MUMBAI-X',
    districtTag: 'SECTOR IN-09',
    currencySymbol: '₹C',
    greetingTag: 'DESI CYBER-LEAGUE LIVE',
  },
  JP: {
    regionCode: 'JP',
    cityHub: 'NEO-TOKYO // SHIBUYA-9',
    districtTag: 'SECTOR JP-01',
    currencySymbol: '¥C',
    greetingTag: 'HYPER-DRIFT EDITION',
  },
  KR: {
    regionCode: 'KR',
    cityHub: 'SEOUL-PRIME // GANGNAM-X',
    districtTag: 'SECTOR KR-07',
    currencySymbol: '₩C',
    greetingTag: 'PRO ARENA LIVE',
  },
  GB: {
    regionCode: 'GB',
    cityHub: 'CYBER-LONDON // THAMES-04',
    districtTag: 'SECTOR UK-04',
    currencySymbol: '£C',
    greetingTag: 'METRO EXPRESS CIRCUIT',
  },
  US: {
    regionCode: 'US',
    cityHub: 'NEW-YORK-X // BAY-09',
    districtTag: 'SECTOR US-09',
    currencySymbol: '$C',
    greetingTag: 'APEX SKYWAY SERIES',
  },
  SG: {
    regionCode: 'SG',
    cityHub: 'NEO-SINGAPORE // MARINA-X',
    districtTag: 'SECTOR SG-05',
    currencySymbol: 'S$C',
    greetingTag: 'SKY-GRID CHAMPIONSHIP',
  },
  GLOBAL: {
    regionCode: 'GLOBAL',
    cityHub: 'METRO-09 // APEX SKYWAY',
    districtTag: 'SECTOR 09',
    currencySymbol: 'CR',
    greetingTag: 'GLOBAL CYBER-LEAGUE',
  },
};

/**
 * Resolves a localized cyber-city hub profile from browser locale/timezone strings
 * so city billboards feel grounded in the player's own region.
 */
export function resolveLocalizedRegionProfile(
  locale = '',
  timeZone = '',
): LocalizedRegionProfile {
  const tz = timeZone.toLowerCase();
  const loc = locale.toUpperCase();

  if (tz.includes('kolkata') || tz.includes('calcutta') || tz.includes('india') || loc.endsWith('-IN') || loc.startsWith('HI')) {
    return REGION_PROFILES.IN;
  }
  if (tz.includes('tokyo') || loc.endsWith('-JP') || loc.startsWith('JA')) {
    return REGION_PROFILES.JP;
  }
  if (tz.includes('seoul') || loc.endsWith('-KR') || loc.startsWith('KO')) {
    return REGION_PROFILES.KR;
  }
  if (tz.includes('singapore') || loc.endsWith('-SG')) {
    return REGION_PROFILES.SG;
  }
  if (tz.includes('london') || loc.endsWith('-GB')) {
    return REGION_PROFILES.GB;
  }
  if (tz.includes('america/') || loc.endsWith('-US')) {
    return REGION_PROFILES.US;
  }
  return REGION_PROFILES.GLOBAL;
}

export function detectRuntimeRegionProfile(): LocalizedRegionProfile {
  try {
    const locale = typeof navigator !== 'undefined' ? navigator.language || '' : '';
    const timeZone =
      typeof Intl !== 'undefined'
        ? Intl.DateTimeFormat().resolvedOptions().timeZone || ''
        : '';
    return resolveLocalizedRegionProfile(locale, timeZone);
  } catch {
    return REGION_PROFILES.GLOBAL;
  }
}

export interface BuildAdPoolParams {
  region: LocalizedRegionProfile;
  playerName: string;
  recentMatches?: ReadonlyArray<MatchHistoryItem>;
  leaderboard?: ReadonlyArray<BillboardLeaderboardRef>;
  zoneName?: string;
}

/**
 * Builds a rich pool of localized cyber-themed promotions AND recent match winner highlights.
 */
export function buildBillboardAdPool(params: BuildAdPoolParams): BillboardAdItem[] {
  const { region, playerName, recentMatches = [], leaderboard = [], zoneName = 'CYBER DOWNTOWN' } = params;
  const safePlayer = (playerName || 'RUNNER').trim().toUpperCase().slice(0, 14) || 'RUNNER';
  const safeZone = (zoneName || 'CYBER DOWNTOWN').toUpperCase().slice(0, 18);

  const promos: BillboardAdItem[] = [
    {
      id: `promo_apex_exosuit_${region.regionCode}`,
      category: 'cyber_promo',
      badge: `${region.districtTag} · CYBER PROMO`,
      headline: 'APEX EXOSUIT MK-V',
      subheadline: `${region.cityHub} · 0-200 KM/H BOOST`,
      footerTag: `LIMITED DROP · 500 ${region.currencySymbol} IN RGM SHOP`,
      accentHex: '#22d3ee',
      secondaryHex: '#facc15',
      bgStartHex: '#041226',
      bgMidHex: '#0c2444',
      bgEndHex: '#18102b',
      channelTag: 'AD · APEX',
      metricBadge: 'NEW DROP',
    },
    {
      id: `promo_neon_pulse_${region.regionCode}`,
      category: 'cyber_promo',
      badge: `${region.greetingTag}`,
      headline: 'NEON PULSE FUEL',
      subheadline: `ZERO-LAG REFLEX · ${safeZone} SPECIAL`,
      footerTag: `BUY 1 GET 2X COIN MAGNET · ${region.districtTag}`,
      accentHex: '#f43f5e',
      secondaryHex: '#fb923c',
      bgStartHex: '#1c0824',
      bgMidHex: '#2c0f38',
      bgEndHex: '#0a142c',
      channelTag: 'AD · PULSE',
      metricBadge: '2X BOOST',
    },
    {
      id: `promo_hyper_board_${region.regionCode}`,
      category: 'cyber_promo',
      badge: `${region.cityHub}`,
      headline: 'MAG-LEV HOVER X9',
      subheadline: 'CRASH-SHIELD PLASMA DECK · TITANIUM CORE',
      footerTag: `UNLOCK IN SHOP · ONLY 1,200 ${region.currencySymbol}`,
      accentHex: '#38bdf8',
      secondaryHex: '#34d399',
      bgStartHex: '#041b24',
      bgMidHex: '#083244',
      bgEndHex: '#061024',
      channelTag: 'AD · MAGLEV',
      metricBadge: 'SHIELD+',
    },
    {
      id: `promo_cyber_frame_${region.regionCode}`,
      category: 'cyber_promo',
      badge: `LOCAL SPONSOR · ${region.districtTag}`,
      headline: 'RGM PRO AVATARS',
      subheadline: '20 LEGENDARY FRAMES & CYBER PORTRAITS',
      footerTag: `EQUIP LIVE IN LOBBY · ${region.cityHub}`,
      accentHex: '#a855f7',
      secondaryHex: '#facc15',
      bgStartHex: '#15082b',
      bgMidHex: '#241046',
      bgEndHex: '#0a1128',
      channelTag: 'AD · SHOP',
      metricBadge: '20 ITEMS',
    },
    {
      id: `promo_synth_grip_${region.regionCode}`,
      category: 'cyber_promo',
      badge: `${safeZone} · PARKOUR LABS`,
      headline: 'TITAN GRIP GLOVES',
      subheadline: 'PRECISION BARRIER VAULT SERVO ACTUATORS',
      footerTag: `${region.greetingTag} · PRO RUNNER EDITION`,
      accentHex: '#10b981',
      secondaryHex: '#67e8f9',
      bgStartHex: '#041c1a',
      bgMidHex: '#09342f',
      bgEndHex: '#071426',
      channelTag: 'AD · VAULT',
      metricBadge: 'PRO GRIP',
    },
  ];

  const winners: BillboardAdItem[] = [];

  // 1. Pull real recent match wins from the player's own Match History!
  const recentWins = recentMatches.filter((m) => m.result === 'WIN').slice(0, 3);
  recentWins.forEach((match, idx) => {
    const opp = (match.opponentName || 'RIVAL').toUpperCase().slice(0, 12);
    const distStr = `${Math.round(match.distance).toLocaleString()}M`;
    const speedStr = `${Math.round(match.topSpeedKmh)} KM/H`;
    winners.push({
      id: `winner_match_${match.id || idx}`,
      category: 'winner_highlight',
      badge: 'RECENT 1V1 MATCH WINNER',
      headline: `${safePlayer} WINS!`,
      subheadline: `DEF. ${opp} · ${distStr} · ${speedStr}`,
      footerTag: `SCORE ${Math.round(match.score).toLocaleString()} · ${region.districtTag} CHAMPION`,
      accentHex: '#facc15',
      secondaryHex: '#22d3ee',
      bgStartHex: '#1e1404',
      bgMidHex: '#2c1e08',
      bgEndHex: '#09152c',
      channelTag: 'WIN · 1V1',
      metricBadge: distStr,
    });
  });

  // 2. Pull top reigning leaderboard champions
  const sortedLeaders = [...leaderboard]
    .filter((entry) => entry && entry.name && entry.distance > 0)
    .sort((a, b) => b.distance - a.distance)
    .slice(0, 2);

  sortedLeaders.forEach((leader, idx) => {
    const champName = leader.name.toUpperCase().slice(0, 14);
    const distStr = `${Math.round(leader.distance).toLocaleString()}M`;
    winners.push({
      id: `winner_leader_${idx}_${champName}`,
      category: 'winner_highlight',
      badge: idx === 0 ? 'REIGNING ARENA CHAMPION' : 'TOP SECTOR CHALLENGER',
      headline: `${champName}`,
      subheadline: `RANK #${idx + 1} TODAY · ${distStr} SPRINT RECORD`,
      footerTag: `${region.cityHub} · LIVE HALL OF FAME`,
      accentHex: idx === 0 ? '#fbbf24' : '#38bdf8',
      secondaryHex: '#f43f5e',
      bgStartHex: '#1a1004',
      bgMidHex: '#0c1f3d',
      bgEndHex: '#1d091f',
      channelTag: `RANK · #${idx + 1}`,
      metricBadge: `#${idx + 1} ${distStr}`,
    });
  });

  // 3. Always guarantee immersive recent match winner highlights even before first match
  if (winners.length < 2) {
    winners.push(
      {
        id: 'winner_fallback_kael',
        category: 'winner_highlight',
        badge: 'RECENT ARENA WINNER HIGHLIGHT',
        headline: 'VEX-09 CROWNED',
        subheadline: '1V1 CYBER DUEL · 1,640M · 192 KM/H PEAK',
        footerTag: `${region.districtTag} · UNDEFEATED 5-WIN STREAK`,
        accentHex: '#facc15',
        secondaryHex: '#fb7185',
        bgStartHex: '#1c1205',
        bgMidHex: '#291528',
        bgEndHex: '#081329',
        channelTag: 'WIN · LIVE',
        metricBadge: '1,640M',
      },
      {
        id: 'winner_fallback_nova',
        category: 'winner_highlight',
        badge: 'SECTOR 09 CHAMPION HIGHLIGHT',
        headline: 'NOVA-STRIKE #1',
        subheadline: 'NIGHT CIRCUIT VICTORY · 1,385M · NO CRASH',
        footerTag: `BEAT THE RECORD IN ${safeZone}`,
        accentHex: '#38bdf8',
        secondaryHex: '#facc15',
        bgStartHex: '#07142b',
        bgMidHex: '#122a4e',
        bgEndHex: '#1e1026',
        channelTag: 'CHAMP · #1',
        metricBadge: '1,385M',
      },
    );
  }

  return [...promos, ...winners];
}

/**
 * Picks a randomized next billboard ad from the pool while avoiding back-to-back repeats
 * and keeping a balanced alternation between localized cyber promotions and match winner highlights.
 */
export function pickRandomizedBillboardAd(
  pool: ReadonlyArray<BillboardAdItem>,
  lastShownId: string | null,
  preferredCategory?: BillboardAdCategory,
  rng: () => number = Math.random,
): BillboardAdItem {
  if (pool.length === 0) {
    return buildBillboardAdPool({
      region: REGION_PROFILES.GLOBAL,
      playerName: 'PLAYER',
    })[0];
  }

  let candidates = pool.filter((item) => item.id !== lastShownId);
  if (candidates.length === 0) candidates = [...pool];

  if (preferredCategory) {
    const catMatches = candidates.filter((item) => item.category === preferredCategory);
    if (catMatches.length > 0) {
      candidates = catMatches;
    }
  }

  const rawRoll = rng();
  const safeRoll = Number.isFinite(rawRoll) ? Math.abs(rawRoll) % 1 : 0;
  const idx = Math.floor(safeRoll * candidates.length);
  return candidates[idx] ?? candidates[0];
}

/**
 * Renders a crisp HD cyber billboard advertisement or recent match winner highlight
 * onto any 2D canvas (supports both 512x320 giant building LCDs and 768x256 wide road billboards).
 */
export function renderBillboardAdToCanvas(
  canvas: HTMLCanvasElement,
  ad: BillboardAdItem,
  elapsedSec: number,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  const isWide = w / h >= 2.2;
  const isWinner = ad.category === 'winner_highlight';
  const pulse = 0.5 + 0.5 * Math.sin(elapsedSec * 4.2);

  // Deep metallic obsidian gradient backdrop
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, ad.bgStartHex);
  bg.addColorStop(0.52, ad.bgMidHex);
  bg.addColorStop(1, ad.bgEndHex);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle architectural cyber diagonal light grid
  ctx.strokeStyle = isWinner ? 'rgba(250, 204, 21, 0.16)' : 'rgba(56, 189, 248, 0.18)';
  ctx.lineWidth = 1.5;
  const shift = (elapsedSec * 42) % 40;
  for (let gx = -h; gx < w + h; gx += 40) {
    ctx.beginPath();
    ctx.moveTo(gx + shift, 0);
    ctx.lineTo(gx + shift - h * 0.42, h);
    ctx.stroke();
  }

  // Soft radial spotlight glow behind hero headline
  const spot = ctx.createRadialGradient(w * 0.5, h * 0.48, 12, w * 0.5, h * 0.48, w * 0.55);
  spot.addColorStop(0, isWinner ? 'rgba(250, 204, 21, 0.18)' : 'rgba(34, 211, 238, 0.16)');
  spot.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, w, h);

  // Dual neon outer/inner frame bezel
  ctx.strokeStyle = ad.accentHex;
  ctx.lineWidth = isWide ? 7 : 6;
  ctx.strokeRect(8, 8, w - 16, h - 16);
  ctx.strokeStyle = ad.secondaryHex;
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  // Top-left category badge pill
  const padX = isWide ? 36 : 28;
  const badgeY = isWide ? 30 : 28;
  ctx.fillStyle = isWinner ? 'rgba(250, 204, 21, 0.22)' : 'rgba(14, 165, 233, 0.22)';
  ctx.fillRect(padX, badgeY, isWide ? 310 : 272, 26);
  ctx.strokeStyle = ad.accentHex;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(padX, badgeY, isWide ? 310 : 272, 26);
  ctx.fillStyle = ad.secondaryHex;
  ctx.font = '900 13px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(ad.badge.slice(0, 32), padX + 10, badgeY + 18);

  // Optional right-side metric / trophy stamp
  if (ad.metricBadge) {
    const pillW = isWide ? 156 : 124;
    const pillX = w - padX - pillW;
    ctx.fillStyle = isWinner ? '#facc15' : ad.accentHex;
    ctx.fillRect(pillX, badgeY, pillW, 26);
    ctx.fillStyle = '#040916';
    ctx.font = '900 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(ad.metricBadge.slice(0, 14), pillX + pillW * 0.5, badgeY + 18);
  }

  // Trophy emblem on left for Winner Highlights on wide boards
  if (isWinner && isWide) {
    ctx.save();
    ctx.translate(82, h * 0.56);
    ctx.fillStyle = '#facc15';
    ctx.shadowColor = '#facc15';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(-24, -26);
    ctx.lineTo(24, -26);
    ctx.lineTo(16, 4);
    ctx.lineTo(0, 14);
    ctx.lineTo(-16, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-6, 14, 12, 14);
    ctx.fillRect(-18, 26, 36, 7);
    ctx.restore();
  }

  // Main Hero Headline
  const centerX = isWinner && isWide ? w * 0.54 : w * 0.5;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = ad.accentHex;
  ctx.shadowBlur = 14 + pulse * 8;
  ctx.fillStyle = '#ffffff';
  ctx.font = isWide ? '900 52px sans-serif' : '900 46px sans-serif';
  ctx.fillText(ad.headline.slice(0, 20), centerX, isWide ? 124 : 134);
  ctx.restore();

  // Horizontal glowing divider bar
  const barW = isWide ? w - 160 : w - 80;
  const barX = centerX - barW * 0.5;
  const barY = isWide ? 142 : 154;
  const barGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  barGrad.addColorStop(0, ad.accentHex);
  barGrad.addColorStop(0.5, '#ffffff');
  barGrad.addColorStop(1, ad.secondaryHex);
  ctx.fillStyle = barGrad;
  ctx.fillRect(barX, barY, barW, 4);

  // Subheadline
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e0f2fe';
  ctx.font = isWide ? '800 20px sans-serif' : '800 18px sans-serif';
  ctx.fillText(ad.subheadline.slice(0, 44), centerX, isWide ? 178 : 192);

  // Footer promotion / championship strip
  ctx.fillStyle = 'rgba(4, 10, 24, 0.84)';
  ctx.fillRect(28, h - 54, w - 56, 28);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(28, h - 54, w - 56, 28);

  ctx.fillStyle = ad.secondaryHex;
  ctx.font = '900 14px monospace';
  ctx.fillText(ad.footerTag.slice(0, 48), w * 0.5, h - 35);

  // Subtle scanlines for authentic LED billboard feel
  ctx.fillStyle = 'rgba(0, 12, 28, 0.16)';
  for (let y = 0; y < h; y += 6) {
    ctx.fillRect(0, y, w, 2);
  }
}
