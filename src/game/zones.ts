import type { ActiveTimeOfDay, ActiveWeather, TimeOfDayMode, WeatherMode } from './types';

export interface DistrictZoneConfig {
  id: string;
  name: string;
  subtitle: string;
  horizonHex: number;
  fogDensity: number;
  groundHex: number;
  skySunElevation: number;
  skySunAzimuth: number;
  skyTurbidity: number;
  skyRayleigh: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  hemiIntensity: number;
  dirColorHex: number;
  dirIntensity: number;
  rimColorHex: number;
  rimIntensity: number;
  accentHex: number;
  secondaryAccentHex: number;
  defaultWeather: ActiveWeather;
}

export interface TimeOfDayState {
  activeTimeOfDay: ActiveTimeOfDay;
  sunElevationDeg: number;
  sunAzimuthDeg: number;
  moonElevationDeg: number;
  moonAzimuthDeg: number;
  dayWeight: number;
  eveningWeight: number;
  nightWeight: number;
  skyHorizonHex: number;
  dirLightHex: number;
  dirIntensityScale: number;
  hemiSkyHex: number;
  hemiIntensityScale: number;
  sunOpacity: number;
  moonOpacity: number;
  starOpacity: number;
  neonBoost: number;
}

export const DISTRICT_DISTANCE_METERS = 220;

export const DISTRICT_ZONES: DistrictZoneConfig[] = [
  {
    id: 'cyber_downtown',
    name: 'Cyber Downtown',
    subtitle: 'Golden Dusk Metro Core',
    horizonHex: 0x2a3f66,
    fogDensity: 0.0038,
    groundHex: 0x222938,
    skySunElevation: 11,
    skySunAzimuth: 148,
    skyTurbidity: 3.8,
    skyRayleigh: 2.6,
    hemiSkyHex: 0x93c5fd,
    hemiGroundHex: 0x263147,
    hemiIntensity: 1.28,
    dirColorHex: 0xffddb8,
    dirIntensity: 2.15,
    rimColorHex: 0x38bdf8,
    rimIntensity: 0.72,
    accentHex: 0x00f0ff,
    secondaryAccentHex: 0xf59e0b,
    defaultWeather: 'rain',
  },
  {
    id: 'sakura_twilight',
    name: 'Sakura Twilight',
    subtitle: 'Blossom Neon Boulevard',
    horizonHex: 0x45244e,
    fogDensity: 0.0041,
    groundHex: 0x2a1d34,
    skySunElevation: 5.5,
    skySunAzimuth: 162,
    skyTurbidity: 6.2,
    skyRayleigh: 3.3,
    hemiSkyHex: 0xf9a8d4,
    hemiGroundHex: 0x2f1d38,
    hemiIntensity: 1.26,
    dirColorHex: 0xffb7cc,
    dirIntensity: 2.0,
    rimColorHex: 0xf472b6,
    rimIntensity: 0.92,
    accentHex: 0xf43f5e,
    secondaryAccentHex: 0xc084fc,
    defaultWeather: 'snow',
  },
  {
    id: 'solar_harbor',
    name: 'Solar Harbor',
    subtitle: 'Amber Skyline Overpass',
    horizonHex: 0x4d3320,
    fogDensity: 0.0033,
    groundHex: 0x2c241e,
    skySunElevation: 16,
    skySunAzimuth: 136,
    skyTurbidity: 4.5,
    skyRayleigh: 2.1,
    hemiSkyHex: 0xfde68a,
    hemiGroundHex: 0x38281c,
    hemiIntensity: 1.35,
    dirColorHex: 0xffe099,
    dirIntensity: 2.35,
    rimColorHex: 0xf59e0b,
    rimIntensity: 0.85,
    accentHex: 0xf59e0b,
    secondaryAccentHex: 0x38bdf8,
    defaultWeather: 'clear',
  },
  {
    id: 'emerald_sector',
    name: 'Emerald Bio-Sector',
    subtitle: 'Misty Jade Skybridges',
    horizonHex: 0x173e3c,
    fogDensity: 0.0054,
    groundHex: 0x172b2a,
    skySunElevation: 8,
    skySunAzimuth: 152,
    skyTurbidity: 5.0,
    skyRayleigh: 1.9,
    hemiSkyHex: 0x6ee7b7,
    hemiGroundHex: 0x162b29,
    hemiIntensity: 1.24,
    dirColorHex: 0xcbf7b0,
    dirIntensity: 1.95,
    rimColorHex: 0x10b981,
    rimIntensity: 0.96,
    accentHex: 0x10b981,
    secondaryAccentHex: 0x22d3ee,
    defaultWeather: 'fog',
  },
  {
    id: 'midnight_storm',
    name: 'Midnight Storm Spire',
    subtitle: 'High-Voltage Overdrive',
    horizonHex: 0x161f3f,
    fogDensity: 0.0046,
    groundHex: 0x14192d,
    skySunElevation: 2.5,
    skySunAzimuth: 170,
    skyTurbidity: 8.0,
    skyRayleigh: 3.6,
    hemiSkyHex: 0x818cf8,
    hemiGroundHex: 0x14182b,
    hemiIntensity: 1.18,
    dirColorHex: 0xc4b5fd,
    dirIntensity: 1.85,
    rimColorHex: 0xa855f7,
    rimIntensity: 1.05,
    accentHex: 0xa855f7,
    secondaryAccentHex: 0x00f0ff,
    defaultWeather: 'storm',
  },
];

export function getZoneIndexForDistance(distanceMeters: number): number {
  const safeDist = Math.max(0, distanceMeters);
  return Math.floor(safeDist / DISTRICT_DISTANCE_METERS) % DISTRICT_ZONES.length;
}

export function getZoneForDistance(distanceMeters: number): DistrictZoneConfig {
  return DISTRICT_ZONES[getZoneIndexForDistance(distanceMeters)];
}

export function resolveActiveWeather(mode: WeatherMode, zoneIndex: number): ActiveWeather {
  if (mode !== 'auto') return mode;
  const zone = DISTRICT_ZONES[((zoneIndex % DISTRICT_ZONES.length) + DISTRICT_ZONES.length) % DISTRICT_ZONES.length];
  return zone.defaultWeather;
}

/**
 * Computes continuous celestial sun/moon arc, stars opacity, and Day/Evening/Night lighting state.
 */
export function computeTimeOfDayState(
  mode: TimeOfDayMode,
  distanceMeters: number,
  elapsedSec: number,
): TimeOfDayState {
  // Cycle continuously through Day (0.0..0.38) -> Evening Sunset (0.38..0.62) -> Night (0.62..0.92) -> Dawn (0.92..1.0)
  let angleRad: number;
  if (mode === 'day') {
    angleRad = Math.PI * 0.22; // sun high (~22 deg) visible above skyline
  } else if (mode === 'evening') {
    angleRad = Math.PI * 0.84; // sun low above horizon (~4.8 deg sunset glow)
  } else if (mode === 'night') {
    angleRad = Math.PI * 1.38; // moon ~22 deg prominently framed in avenue sky
  } else {
    // Auto mode: cycles smoothly and leisurely (~95-140s full cycle) so Day, Evening & Night breathe naturally
    const progress = (Math.max(0, distanceMeters) / 4800 + Math.max(0, elapsedSec) / 210) % 1;
    angleRad = progress * Math.PI * 2;
  }

  const sunSin = Math.sin(angleRad + 0.35);
  const sunElevationDeg = sunSin * 26; // -26 to +26 deg so Sun/Moon always stay inside camera sky view
  const sunAzimuthDeg = 172 + Math.cos(angleRad + 0.35) * 14;

  const moonElevationDeg = -sunSin * 24;
  const moonAzimuthDeg = 172 - Math.cos(angleRad + 0.35) * 14;

  const dayWeight = Math.max(0, Math.min(1, (sunElevationDeg - 7) / 14));
  const nightWeight = Math.max(0, Math.min(1, (-sunElevationDeg - 1) / 12));
  const eveningWeight = Math.max(0, 1 - dayWeight - nightWeight);

  const activeTimeOfDay: ActiveTimeOfDay =
    nightWeight >= 0.45 ? 'night' : dayWeight >= 0.45 ? 'day' : 'evening';

  // Horizon, key light & hemisphere targets: Deep Space Black (Night), Sunset Purple-Orange (Evening), Morning Blue (Day)
  const skyHorizonHex =
    activeTimeOfDay === 'night'
      ? 0x050712
      : activeTimeOfDay === 'evening'
        ? 0x6b2748
        : 0x67b6f7;

  const dirLightHex =
    activeTimeOfDay === 'night'
      ? 0x93c5fd // cool silver-blue moonlight
      : activeTimeOfDay === 'evening'
        ? 0xff8a4c // golden sunset orange
        : 0xfff5e0; // warm bright morning sunlight

  const hemiSkyHex =
    activeTimeOfDay === 'night'
      ? 0x3b2f8f
      : activeTimeOfDay === 'evening'
        ? 0xd946ef
        : 0xbfe6ff;

  const dirIntensityScale = 0.78 + dayWeight * 0.42 + eveningWeight * 0.16;
  const hemiIntensityScale = 0.68 + dayWeight * 0.48 + eveningWeight * 0.14;

  const sunOpacity = Math.max(0, Math.min(1, (sunElevationDeg + 3) / 10));
  const moonOpacity = Math.max(0, Math.min(1, (moonElevationDeg + 3) / 10));
  const starOpacity = Math.max(0, Math.min(1, nightWeight * 0.96 + eveningWeight * 0.25));
  const neonBoost = 0.85 + eveningWeight * 0.55 + nightWeight * 1.15;

  return {
    activeTimeOfDay,
    sunElevationDeg,
    sunAzimuthDeg,
    moonElevationDeg,
    moonAzimuthDeg,
    dayWeight,
    eveningWeight,
    nightWeight,
    skyHorizonHex,
    dirLightHex,
    dirIntensityScale,
    hemiSkyHex,
    hemiIntensityScale,
    sunOpacity,
    moonOpacity,
    starOpacity,
    neonBoost,
  };
}

export interface SkyboxVisualPreset {
  modeKey: string;
  dayWeight: number;
  eveningWeight: number;
  nightWeight: number;
  rainWeight: number;
  overcastWeight: number;
  horizonHex: number;
  cloudTintHex: number;
  starOpacity: number;
  sunOpacity: number;
  moonOpacity: number;
  fogDensityMultiplier: number;
  exposure: number;
}

/**
 * Resolves explicit Three.js skybox visual parameters from the HUD's active timeOfDay and weather
 * so 'day', 'night', 'evening', and 'rain' (plus storm/snow/fog/clear) look unmistakably distinct.
 */
export function computeSkyboxVisualPreset(
  timeOfDay: ActiveTimeOfDay,
  weather: ActiveWeather,
): SkyboxVisualPreset {
  const isRain = weather === 'rain';
  const isStorm = weather === 'storm';
  const isFog = weather === 'fog';
  const isSnow = weather === 'snow';

  const rainWeight = isStorm ? 1.0 : isRain ? 0.85 : 0.0;
  const overcastWeight = isStorm ? 0.95 : isRain ? 0.72 : isFog ? 0.65 : isSnow ? 0.45 : 0.0;

  if (timeOfDay === 'night') {
    return {
      modeKey: `night_${weather}`,
      dayWeight: 0,
      eveningWeight: 0,
      nightWeight: 1,
      rainWeight,
      overcastWeight,
      horizonHex: isRain || isStorm ? 0x0a1326 : isFog ? 0x10222b : 0x050712,
      cloudTintHex: isRain || isStorm ? 0x162238 : 0x1e293b,
      starOpacity: isRain || isStorm ? 0.14 : isFog ? 0.25 : 0.95,
      sunOpacity: 0,
      moonOpacity: isRain || isStorm ? 0.32 : 0.96,
      fogDensityMultiplier: isFog ? 1.55 : isRain || isStorm ? 1.28 : 1.0,
      exposure: isRain || isStorm ? 0.84 : 0.9,
    };
  }

  if (timeOfDay === 'evening') {
    return {
      modeKey: `evening_${weather}`,
      dayWeight: 0,
      eveningWeight: 1,
      nightWeight: 0,
      rainWeight,
      overcastWeight,
      horizonHex: isRain || isStorm ? 0x26324d : isFog ? 0x3b4d54 : 0x6b2748,
      cloudTintHex: isRain || isStorm ? 0x475569 : 0xfdba74,
      starOpacity: isRain || isStorm ? 0.05 : 0.28,
      sunOpacity: isRain || isStorm ? 0.25 : 0.88,
      moonOpacity: 0.15,
      fogDensityMultiplier: isFog ? 1.5 : isRain || isStorm ? 1.25 : 1.0,
      exposure: isRain || isStorm ? 0.86 : 0.94,
    };
  }

  // 'day' mode
  return {
    modeKey: `day_${weather}`,
    dayWeight: 1,
    eveningWeight: 0,
    nightWeight: 0,
    rainWeight,
    overcastWeight,
    horizonHex: isRain || isStorm ? 0x3b5370 : isFog ? 0x6a8d96 : isSnow ? 0x9ec5e6 : 0x67b6f7,
    cloudTintHex: isRain || isStorm ? 0x64748b : 0xf8fafc,
    starOpacity: 0,
    sunOpacity: isRain || isStorm ? 0.22 : isFog ? 0.45 : 1.0,
    moonOpacity: 0,
    fogDensityMultiplier: isFog ? 1.55 : isRain || isStorm ? 1.3 : 0.92,
    exposure: isRain || isStorm ? 0.85 : 0.98,
  };
}

