import type {
  ActiveTimeOfDay,
  ActiveWeather,
  ActiveZoneEventState,
  SkyboxThemeId,
  TimeOfDayMode,
  WeatherMode,
  ZoneEventId,
} from './types';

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
    subtitle: 'Metropolitan Financial Core',
    horizonHex: 0x3b5370,
    fogDensity: 0.00095,
    groundHex: 0x1d232c,
    skySunElevation: 24,
    skySunAzimuth: 148,
    skyTurbidity: 3.4,
    skyRayleigh: 2.2,
    hemiSkyHex: 0xa6c4df,
    hemiGroundHex: 0x242a34,
    hemiIntensity: 1.08,
    dirColorHex: 0xfff0d9,
    dirIntensity: 2.05,
    rimColorHex: 0x7aa4c9,
    rimIntensity: 0.52,
    accentHex: 0x38bdf8,
    secondaryAccentHex: 0xd99443,
    defaultWeather: 'clear',
  },
  {
    id: 'sakura_twilight',
    name: 'Sakura Twilight',
    subtitle: 'Golden-Hour Avenue',
    horizonHex: 0x5c4752,
    fogDensity: 0.00108,
    groundHex: 0x222026,
    skySunElevation: 11,
    skySunAzimuth: 162,
    skyTurbidity: 5.2,
    skyRayleigh: 2.8,
    hemiSkyHex: 0xd9b8b4,
    hemiGroundHex: 0x262228,
    hemiIntensity: 1.04,
    dirColorHex: 0xffcfb0,
    dirIntensity: 1.92,
    rimColorHex: 0xc4959c,
    rimIntensity: 0.56,
    accentHex: 0xe07a5f,
    secondaryAccentHex: 0xb896c9,
    defaultWeather: 'snow',
  },
  {
    id: 'solar_harbor',
    name: 'Solar Harbor',
    subtitle: 'Coastal Expressway Overpass',
    horizonHex: 0x574b3d,
    fogDensity: 0.0009,
    groundHex: 0x23221f,
    skySunElevation: 28,
    skySunAzimuth: 136,
    skyTurbidity: 3.8,
    skyRayleigh: 2.0,
    hemiSkyHex: 0xd8cdb8,
    hemiGroundHex: 0x2b2722,
    hemiIntensity: 1.12,
    dirColorHex: 0xffe6bd,
    dirIntensity: 2.15,
    rimColorHex: 0xd6a669,
    rimIntensity: 0.54,
    accentHex: 0xf59e0b,
    secondaryAccentHex: 0x60a5fa,
    defaultWeather: 'clear',
  },
  {
    id: 'emerald_sector',
    name: 'Emerald Bio-Sector',
    subtitle: 'Misty Bayfront Skybridges',
    horizonHex: 0x354a4d,
    fogDensity: 0.00125,
    groundHex: 0x1a2426,
    skySunElevation: 16,
    skySunAzimuth: 152,
    skyTurbidity: 4.6,
    skyRayleigh: 1.9,
    hemiSkyHex: 0x99b8bc,
    hemiGroundHex: 0x1c2528,
    hemiIntensity: 1.02,
    dirColorHex: 0xe3efe8,
    dirIntensity: 1.82,
    rimColorHex: 0x6ea8a1,
    rimIntensity: 0.55,
    accentHex: 0x10b981,
    secondaryAccentHex: 0x38bdf8,
    defaultWeather: 'fog',
  },
  {
    id: 'midnight_storm',
    name: 'Midnight Storm Spire',
    subtitle: 'Stormfront Financial District',
    horizonHex: 0x1c263b,
    fogDensity: 0.00118,
    groundHex: 0x141821,
    skySunElevation: 5,
    skySunAzimuth: 170,
    skyTurbidity: 7.0,
    skyRayleigh: 3.1,
    hemiSkyHex: 0x6d82a8,
    hemiGroundHex: 0x141822,
    hemiIntensity: 0.96,
    dirColorHex: 0xbfd0e8,
    dirIntensity: 1.65,
    rimColorHex: 0x7c8db8,
    rimIntensity: 0.62,
    accentHex: 0x818cf8,
    secondaryAccentHex: 0x22d3ee,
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

export const DYNAMIC_WEATHER_CYCLE: readonly ActiveWeather[] = [
  'clear',
  'rain',
  'fog',
  'storm',
  'snow',
];

export const WEATHER_CHANGE_INTERVAL_SEC = 24;
export const WEATHER_CHANGE_DISTANCE_METERS = 160;

/**
 * Resolves active weather. In 'auto' mode, weather dynamically shifts as the player
 * runs over time and distance so conditions evolve continuously during gameplay.
 */
export function resolveActiveWeather(
  mode: WeatherMode,
  zoneIndex: number,
  elapsedSec = 0,
  distanceMeters = 0,
): ActiveWeather {
  if (mode !== 'auto') return mode;
  const safeZoneIdx =
    ((zoneIndex % DISTRICT_ZONES.length) + DISTRICT_ZONES.length) % DISTRICT_ZONES.length;
  const baseWeather = DISTRICT_ZONES[safeZoneIdx].defaultWeather;
  const baseIdx = Math.max(0, DYNAMIC_WEATHER_CYCLE.indexOf(baseWeather));
  const dynamicShift = Math.floor(
    Math.max(0, elapsedSec) / WEATHER_CHANGE_INTERVAL_SEC +
      Math.max(0, distanceMeters) / WEATHER_CHANGE_DISTANCE_METERS,
  );
  return DYNAMIC_WEATHER_CYCLE[(baseIdx + dynamicShift) % DYNAMIC_WEATHER_CYCLE.length];
}

/**
 * Maps real local clock hours (0..23) to Day, Evening, or Night:
 * - Day: 06:00 - 16:59
 * - Evening: 17:00 - 19:59
 * - Night: 20:00 - 05:59
 */
export function resolveRealTimeTimeOfDay(now: Date = new Date()): ActiveTimeOfDay {
  const hour = now.getHours();
  if (hour >= 6 && hour < 17) return 'day';
  if (hour >= 17 && hour < 20) return 'evening';
  return 'night';
}

/**
 * Computes celestial sun/moon arc, stars opacity, and Day/Evening/Night lighting state.
 * In 'auto' mode, automatically matches the user's real local clock (Day / Evening / Night).
 */
export function computeTimeOfDayState(
  mode: TimeOfDayMode,
  _distanceMeters: number,
  _elapsedSec: number,
  now: Date = new Date(),
): TimeOfDayState {
  const resolvedPeriod: ActiveTimeOfDay =
    mode === 'auto' ? resolveRealTimeTimeOfDay(now) : mode;

  let angleRad: number;
  if (resolvedPeriod === 'day') {
    // Smooth daytime sun arc from morning (06:00) through noon (12:00) to afternoon (16:59)
    const hourFloat =
      mode === 'auto' ? now.getHours() + now.getMinutes() / 60 : 12;
    const dayProgress = Math.max(0, Math.min(1, (hourFloat - 6) / 11));
    angleRad = Math.PI * (0.14 + dayProgress * 0.42);
  } else if (resolvedPeriod === 'evening') {
    // Warm sunset / golden-purple twilight arc (17:00 - 19:59)
    const hourFloat =
      mode === 'auto' ? now.getHours() + now.getMinutes() / 60 : 18.2;
    const eveningProgress = Math.max(0, Math.min(1, (hourFloat - 17) / 3));
    angleRad = Math.PI * (0.8 + eveningProgress * 0.06);
  } else {
    // Deep night sky with prominent moon & stars (20:00 - 05:59)
    const rawHour =
      mode === 'auto' ? now.getHours() + now.getMinutes() / 60 : 23;
    const nightHour = rawHour >= 20 ? rawHour - 20 : rawHour + 4; // 0..10
    const nightProgress = Math.max(0, Math.min(1, nightHour / 10));
    angleRad = Math.PI * (1.24 + nightProgress * 0.28);
  }

  const sunSin = Math.sin(angleRad + 0.35);
  const sunElevationDeg = 16 + sunSin * 4; // 12..20 deg framed cleanly between skyscrapers below top HUD
  const sunAzimuthDeg = 180 + Math.cos(angleRad + 0.35) * 3.5;

  const moonElevationDeg = 17 + Math.abs(sunSin) * 3.5; // 17..20.5 deg centered in sky canyon above bridges
  const moonAzimuthDeg = 180 - Math.cos(angleRad + 0.35) * 3.5;

  const dayWeight =
    resolvedPeriod === 'day'
      ? Math.max(0.82, Math.min(1, (sunSin + 0.6) / 1.1))
      : 0;
  const nightWeight =
    resolvedPeriod === 'night'
      ? Math.max(0.86, Math.min(1, (-sunSin + 0.7) / 1.1))
      : 0;
  const eveningWeight =
    resolvedPeriod === 'evening'
      ? 0.92
      : Math.max(0, 1 - dayWeight - nightWeight);

  const activeTimeOfDay: ActiveTimeOfDay = resolvedPeriod;

  // Horizon, key light & hemisphere targets: Photographic Midnight, Golden-Hour Dusk, Natural Daylight
  const skyHorizonHex =
    activeTimeOfDay === 'night'
      ? 0x0b1526
      : activeTimeOfDay === 'evening'
        ? 0x8a5442
        : 0x7cb4dc;

  const dirLightHex =
    activeTimeOfDay === 'night'
      ? 0x9ab8dc // crisp natural silver-blue moonlight
      : activeTimeOfDay === 'evening'
        ? 0xffb074 // natural warm golden sunset sunlight
        : 0xfff4e0; // natural crisp daylight sunlight

  const hemiSkyHex =
    activeTimeOfDay === 'night'
      ? 0x263858
      : activeTimeOfDay === 'evening'
        ? 0x9b727a
        : 0xa8cde8;

  // Balanced lighting keeps classic facades crisp & readable with rich mid-tones (no whiteout glare)
  const dirIntensityScale =
    activeTimeOfDay === 'night'
      ? 0.44
      : activeTimeOfDay === 'evening'
        ? 0.78
        : 0.94;
  const hemiIntensityScale =
    activeTimeOfDay === 'night'
      ? 0.36
      : activeTimeOfDay === 'evening'
        ? 0.68
        : 0.86;

  const sunOpacity =
    activeTimeOfDay === 'night' ? 0 : activeTimeOfDay === 'evening' ? 0.92 : 1.0;
  const moonOpacity =
    activeTimeOfDay === 'night' ? 1.0 : 0;
  const starOpacity =
    activeTimeOfDay === 'day'
      ? 0
      : Math.max(0, Math.min(1, nightWeight * 0.96 + eveningWeight * 0.25));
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
      horizonHex: isRain || isStorm ? 0x0d1b36 : isFog ? 0x122633 : 0x081530,
      cloudTintHex: isRain || isStorm ? 0x1e2f4d : 0x26395c,
      starOpacity: isRain || isStorm ? 0.36 : isFog ? 0.55 : 1.0,
      sunOpacity: 0,
      moonOpacity: isRain || isStorm ? 0.58 : 1.0,
      fogDensityMultiplier: isFog ? 1.22 : isRain || isStorm ? 1.08 : 0.65,
      exposure: isRain || isStorm ? 0.94 : 0.98,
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
      horizonHex: isRain || isStorm ? 0x2c3c5c : isFog ? 0x4b5c66 : 0xb34f30,
      cloudTintHex: isRain || isStorm ? 0x64748b : 0xf4c79c,
      starOpacity: isRain || isStorm ? 0.14 : 0.45,
      sunOpacity: isRain || isStorm ? 0.42 : 0.94,
      moonOpacity: 0.25,
      fogDensityMultiplier: isFog ? 1.2 : isRain || isStorm ? 1.06 : 0.68,
      exposure: isRain || isStorm ? 0.90 : 0.93,
    };
  }

  // 'day' mode — crisp classic sunlit azure sky with balanced contrast (zero glare washout)
  return {
    modeKey: `day_${weather}`,
    dayWeight: 1,
    eveningWeight: 0,
    nightWeight: 0,
    rainWeight,
    overcastWeight,
    horizonHex: isRain || isStorm ? 0x476585 : isFog ? 0x7ca2b0 : isSnow ? 0x9ac5e8 : 0x5caee8,
    cloudTintHex: isRain || isStorm ? 0x94a3b8 : 0xeef4fa,
    starOpacity: 0,
    sunOpacity: isRain || isStorm ? 0.38 : isFog ? 0.62 : 0.92,
    moonOpacity: 0,
    fogDensityMultiplier: isFog ? 1.18 : isRain || isStorm ? 1.08 : 0.6,
    exposure: isRain || isStorm ? 0.88 : 0.91,
  };
}

export interface SceneLightingPreset {
  modeKey: string;
  hemiSkyHex: number;
  hemiGroundHex: number;
  hemiIntensity: number;
  dirColorHex: number;
  dirIntensity: number;
  rimColorHex: number;
  rimIntensity: number;
  roadLightHex: number;
  roadLightIntensity: number;
  environmentIntensity: number;
  neonEmissiveScale: number;
}

/**
 * Pure sRGB hex color linear interpolation helper (zero Three.js dependency for deterministic unit testing).
 */
export function lerpHexColor(hexA: number, hexB: number, t: number): number {
  const alpha = Math.max(0, Math.min(1, t));
  const ar = (hexA >> 16) & 0xff;
  const ag = (hexA >> 8) & 0xff;
  const ab = hexA & 0xff;
  const br = (hexB >> 16) & 0xff;
  const bg = (hexB >> 8) & 0xff;
  const bb = hexB & 0xff;
  const r = Math.round(ar + (br - ar) * alpha);
  const g = Math.round(ag + (bg - ag) * alpha);
  const b = Math.round(ab + (bb - ab) * alpha);
  return (r << 16) | (g << 8) | b;
}

/**
 * Dynamically computes Three.js scene lighting intensities and color shifts from the active
 * DistrictZoneConfig, HUD activeTimeOfDay ('day' | 'evening' | 'night'), and HUD activeWeather
 * ('clear' | 'rain' | 'storm' | 'snow' | 'fog') so every zone + weather + time combination feels alive.
 */
export function computeSceneLightingPreset(
  zone: DistrictZoneConfig,
  timeOfDay: ActiveTimeOfDay,
  weather: ActiveWeather,
): SceneLightingPreset {
  // 1. Time-of-Day color & intensity baselines blended with the current district zone palette
  const todHemiSky =
    timeOfDay === 'night' ? 0x243652 : timeOfDay === 'evening' ? 0xb5867e : 0xa9cde6;
  const todHemiGround =
    timeOfDay === 'night' ? 0x10151f : timeOfDay === 'evening' ? 0x2e2422 : 0x353d47;
  const todDirColor =
    timeOfDay === 'night' ? 0x9ab8db : timeOfDay === 'evening' ? 0xe6beaa : 0xf7fbff;

  const todHemiScale =
    timeOfDay === 'night' ? 0.44 : timeOfDay === 'evening' ? 0.68 : 0.82;
  const todDirScale =
    timeOfDay === 'night' ? 0.48 : timeOfDay === 'evening' ? 0.78 : 0.94;
  const todRimScale =
    timeOfDay === 'night' ? 0.95 : timeOfDay === 'evening' ? 0.78 : 0.58;
  const todEnvIntensity =
    timeOfDay === 'night' ? 0.48 : timeOfDay === 'evening' ? 0.68 : 0.82;
  const todRoadPower =
    timeOfDay === 'night' ? 0.95 : timeOfDay === 'evening' ? 0.56 : 0.0;
  const todNeonScale =
    timeOfDay === 'night' ? 1.45 : timeOfDay === 'evening' ? 1.05 : 0.58;

  let hemiSkyHex = lerpHexColor(zone.hemiSkyHex, todHemiSky, 0.56);
  let hemiGroundHex = lerpHexColor(zone.hemiGroundHex, todHemiGround, 0.52);
  let dirColorHex = lerpHexColor(zone.dirColorHex, todDirColor, 0.62);
  let rimColorHex = zone.rimColorHex;
  let roadLightHex = lerpHexColor(0xffcf82, zone.secondaryAccentHex, 0.24);

  let weatherHemiMult = 1.0;
  let weatherDirMult = 1.0;
  let weatherRimMult = 1.0;
  let weatherEnvMult = 1.0;
  let weatherRoadAdd = 0.0;
  let weatherNeonMult = 1.0;

  // 2. Weather-reactive color temperature & intensity shifts
  if (weather === 'rain') {
    const rainSkyTint = timeOfDay === 'night' ? 0x263954 : 0x627c99;
    hemiSkyHex = lerpHexColor(hemiSkyHex, rainSkyTint, 0.44);
    hemiGroundHex = lerpHexColor(hemiGroundHex, 0x1e2c3d, 0.36);
    dirColorHex = lerpHexColor(dirColorHex, 0x9fb8d4, 0.42);
    rimColorHex = lerpHexColor(rimColorHex, 0x38bdf8, 0.32);
    weatherHemiMult = 0.84;
    weatherDirMult = 0.72;
    weatherRimMult = 1.16;
    weatherEnvMult = 0.88;
    weatherRoadAdd = 0.28;
    weatherNeonMult = 1.18;
  } else if (weather === 'storm') {
    const stormSkyTint = timeOfDay === 'night' ? 0x1a2648 : 0x35476e;
    hemiSkyHex = lerpHexColor(hemiSkyHex, stormSkyTint, 0.58);
    hemiGroundHex = lerpHexColor(hemiGroundHex, 0x141b30, 0.48);
    dirColorHex = lerpHexColor(dirColorHex, 0x8ea4d6, 0.55);
    rimColorHex = lerpHexColor(rimColorHex, 0x818cf8, 0.48);
    roadLightHex = lerpHexColor(roadLightHex, 0x93c5fd, 0.35);
    weatherHemiMult = 0.68;
    weatherDirMult = 0.54;
    weatherRimMult = 1.38;
    weatherEnvMult = 0.74;
    weatherRoadAdd = 0.46;
    weatherNeonMult = 1.34;
  } else if (weather === 'snow') {
    const snowSkyTint = timeOfDay === 'night' ? 0x4b638f : 0xdbeafe;
    const snowGroundTint = timeOfDay === 'night' ? 0x334155 : 0xcbd5e1;
    hemiSkyHex = lerpHexColor(hemiSkyHex, snowSkyTint, 0.48);
    hemiGroundHex = lerpHexColor(hemiGroundHex, snowGroundTint, 0.46);
    dirColorHex = lerpHexColor(dirColorHex, 0xeef6ff, 0.42);
    rimColorHex = lerpHexColor(rimColorHex, 0xbae6fd, 0.35);
    weatherHemiMult = 1.16;
    weatherDirMult = 0.92;
    weatherRimMult = 1.10;
    weatherEnvMult = 1.12;
    weatherRoadAdd = 0.14;
    weatherNeonMult = 1.08;
  } else if (weather === 'fog') {
    const fogSkyTint = timeOfDay === 'night' ? 0x203b46 : 0x88aab5;
    hemiSkyHex = lerpHexColor(hemiSkyHex, fogSkyTint, 0.54);
    hemiGroundHex = lerpHexColor(hemiGroundHex, 0x243b42, 0.42);
    dirColorHex = lerpHexColor(dirColorHex, 0xb8d4dc, 0.52);
    rimColorHex = lerpHexColor(rimColorHex, zone.accentHex, 0.38);
    weatherHemiMult = 1.04;
    weatherDirMult = 0.58;
    weatherRimMult = 1.24;
    weatherEnvMult = 0.80;
    weatherRoadAdd = 0.42;
    weatherNeonMult = 1.28;
  }

  const roadPower = Math.max(0, Math.min(1.35, todRoadPower + weatherRoadAdd));

  return {
    modeKey: `${zone.id}_${timeOfDay}_${weather}`,
    hemiSkyHex,
    hemiGroundHex,
    hemiIntensity: Number((zone.hemiIntensity * todHemiScale * weatherHemiMult).toFixed(3)),
    dirColorHex,
    dirIntensity: Number((zone.dirIntensity * todDirScale * weatherDirMult).toFixed(3)),
    rimColorHex,
    rimIntensity: Number((zone.rimIntensity * todRimScale * weatherRimMult).toFixed(3)),
    roadLightHex,
    roadLightIntensity: Number((roadPower * 7.6).toFixed(3)),
    environmentIntensity: Number(
      Math.max(0.22, Math.min(1.18, todEnvIntensity * weatherEnvMult)).toFixed(3),
    ),
    neonEmissiveScale: Number((todNeonScale * weatherNeonMult).toFixed(3)),
  };
}

/** Procedural track cadence for metro-tunnel Neon Gates (every 2 segments = 64m). */
export const NEON_GATE_SEGMENT_INTERVAL = 2;

/** Procedural track cadence for roadside Traffic Signal Lights (every 2 segments, staggered from gates). */
export const TRAFFIC_SIGNAL_SEGMENT_INTERVAL = 2;

/**
 * Returns true when a procedural track segment should display a glowing metro-tunnel Neon Gate.
 */
export function shouldPlaceNeonGate(segmentSeqIndex: number): boolean {
  const safeIdx = Math.max(0, Math.floor(segmentSeqIndex));
  return safeIdx > 0 && safeIdx % NEON_GATE_SEGMENT_INTERVAL === 0;
}

/**
 * Returns true when a procedural track segment should display a roadside Traffic Signal Light.
 * Staggered on odd segments so signals appear cleanly between Neon Gates along the corridor.
 */
export function shouldPlaceTrafficSignal(segmentSeqIndex: number): boolean {
  const safeIdx = Math.max(0, Math.floor(segmentSeqIndex));
  return safeIdx % TRAFFIC_SIGNAL_SEGMENT_INTERVAL === 1;
}

/**
 * Alternates roadside Traffic Signal Light placement between right (+1) and left (-1) curbs.
 */
export function getTrafficSignalSide(segmentSeqIndex: number): -1 | 1 {
  const safeIdx = Math.max(0, Math.floor(segmentSeqIndex));
  return Math.floor(safeIdx / TRAFFIC_SIGNAL_SEGMENT_INTERVAL) % 2 === 0 ? 1 : -1;
}

export interface NeonGateZonePalette {
  zoneId: string;
  primaryHex: number;
  secondaryHex: number;
  haloHex: number;
  emissiveIntensity: number;
  secondaryEmissiveIntensity: number;
  haloOpacity: number;
  floorGlowOpacity: number;
}

/**
 * Computes active-zone glowing Neon Gate colors and emissive intensities reacting to both
 * the current active district zone and current HUD timeOfDay / weather lighting scale.
 */
export function computeNeonGateZonePalette(
  zone: DistrictZoneConfig,
  timeOfDay: ActiveTimeOfDay,
  weather: ActiveWeather,
): NeonGateZonePalette {
  const lighting = computeSceneLightingPreset(zone, timeOfDay, weather);
  const scale = lighting.neonEmissiveScale;
  const primaryHex = zone.accentHex;
  const secondaryHex = zone.secondaryAccentHex;
  const haloHex = lerpHexColor(primaryHex, 0xffffff, 0.22);

  return {
    zoneId: zone.id,
    primaryHex,
    secondaryHex,
    haloHex,
    emissiveIntensity: Number((0.95 * scale).toFixed(3)),
    secondaryEmissiveIntensity: Number((0.82 * scale).toFixed(3)),
    haloOpacity: Number(Math.min(0.14, 0.03 + scale * 0.045).toFixed(3)),
    floorGlowOpacity: Number(Math.min(0.16, 0.04 + scale * 0.055).toFixed(3)),
  };
}

/** Speed threshold (km/h) where the runner enters high-speed 'tunnel rush' mode. */
export const TUNNEL_RUSH_SPEED_KMH = 86;

export type TrafficSignalMode = 'red_blink' | 'amber_caution';

export interface TrafficSignalVisualState {
  mode: TrafficSignalMode;
  blinkHz: number;
  pulseIndex: number;
  isLit: boolean;
  redFactor: number;
  amberFactor: number;
}

/**
 * Computes smooth 0..1 high-speed 'tunnel rush' intensity as runner speed ramps from 76 -> 124 km/h.
 */
export function computeTunnelRushFactor(speedKmh: number): number {
  if (!Number.isFinite(speedKmh) || speedKmh <= 76) return 0;
  return Math.max(0, Math.min(1, (speedKmh - 76) / 48));
}

export function isTunnelRushActive(speedKmh: number): boolean {
  return Number.isFinite(speedKmh) && speedKmh >= TUNNEL_RUSH_SPEED_KMH;
}

/**
 * State-based traffic signal controller:
 * - Standard cruising speed: 'red_blink' (rhythmic 1.6 Hz red pulse synchronized with electronic beep/buzz).
 * - High-speed 'tunnel rush' segments (>= 86 km/h): switches cleanly to 'amber_caution' (urgent 2.8 Hz flashing amber).
 */
export function computeTrafficSignalState(
  speedKmh: number,
  timeSec: number,
): TrafficSignalVisualState {
  const safeTime = Math.max(0, Number.isFinite(timeSec) ? timeSec : 0);
  const inRush = isTunnelRushActive(speedKmh);

  if (inRush) {
    const blinkHz = 2.8;
    const cycle = safeTime * blinkHz;
    const pulseIndex = Math.floor(cycle);
    const frac = cycle - pulseIndex;
    const isLit = frac < 0.54;
    return {
      mode: 'amber_caution',
      blinkHz,
      pulseIndex,
      isLit,
      redFactor: 0,
      amberFactor: isLit ? 1.0 : 0.12,
    };
  }

  const blinkHz = 1.6;
  const cycle = safeTime * blinkHz;
  const pulseIndex = Math.floor(cycle);
  const frac = cycle - pulseIndex;
  const isLit = frac < 0.58;
  return {
    mode: 'red_blink',
    blinkHz,
    pulseIndex,
    isLit,
    // Keep red signal unmistakably glowing red even on the off-beat (warm ember floor 0.34 -> peak 1.0)
    redFactor: isLit ? 1.0 : 0.34,
    amberFactor: 0,
  };
}

export interface TunnelVolumetricFogParams {
  tunnelRushFactor: number;
  sceneFogDensity: number;
  mistOpacity: number;
  mistDensityUniform: number;
}

/**
 * Computes depth-based volumetric fog parameters inside tunnel segments that grow progressively denser
 * as the player enters higher-speed 'tunnel rush' zones while keeping oncoming hazards legible.
 */
export function computeTunnelVolumetricFogParams(
  baseFogDensity: number,
  speedKmh: number,
  tunnelProximity: number,
): TunnelVolumetricFogParams {
  const rushFactor = computeTunnelRushFactor(speedKmh);
  const prox = Math.max(0, Math.min(1, Number.isFinite(tunnelProximity) ? tunnelProximity : 0));
  const extraFog = prox * (0.00055 + rushFactor * 0.00195);
  const sceneFogDensity = Math.min(0.0062, Math.max(0.001, baseFogDensity + extraFog));
  const mistOpacity = Number(
    Math.min(0.46, 0.11 + rushFactor * 0.22 + prox * (0.05 + rushFactor * 0.08)).toFixed(3),
  );
  const mistDensityUniform = Number((0.45 + rushFactor * 0.85 + prox * 0.35).toFixed(3));

  return {
    tunnelRushFactor: Number(rushFactor.toFixed(3)),
    sceneFogDensity: Number(sceneFogDensity.toFixed(5)),
    mistOpacity,
    mistDensityUniform,
  };
}

/**
 * Determines whether roadside blinking yellow hazard warning lights should activate on a metro track segment
 * (whenever an obstacle set overlaps the segment or a narrowing Neon Gate / tunnel rush section appears).
 */
export function computeHazardWarningActive(
  segZ: number,
  segLength: number,
  isNarrowingTunnel: boolean,
  obstacleZs: readonly number[],
): boolean {
  if (isNarrowingTunnel) return true;
  const halfSpan = segLength * 0.62;
  for (let i = 0; i < obstacleZs.length; i++) {
    if (Math.abs(obstacleZs[i] - segZ) <= halfSpan) {
      return true;
    }
  }
  return false;
}

export interface SkyboxThemeConfig {
  id: SkyboxThemeId;
  name: string;
  mappedTimeOfDay: ActiveTimeOfDay;
  zenithHex: number;
  midHex: number;
  horizonHex: number;
  glowAccentHex: number;
  cloudTintHex: number;
  fogHex: number;
  fogDensity: number;
  fogMistBand: number;
  sunElevationDeg: number;
  sunAzimuthDeg: number;
  moonElevationDeg: number;
  moonAzimuthDeg: number;
  sunOpacity: number;
  moonOpacity: number;
  starOpacity: number;
  exposure: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  hemiIntensity: number;
  dirColorHex: number;
  dirIntensity: number;
  rimColorHex: number;
  rimIntensity: number;
  roadLightHex: number;
  roadLightIntensity: number;
  neonEmissiveScale: number;
  environmentIntensity: number;
}

export const SKYBOX_THEME_ORDER: readonly SkyboxThemeId[] = [
  'morning_fog',
  'azure_daylight',
  'sunset_neon',
  'cyber_midnight',
];

/** Distance interval (in meters) between smooth environmental skybox theme shifts during a long run */
export const SKYBOX_THEME_DISTANCE_METERS = 380;

export const SKYBOX_THEMES: Record<SkyboxThemeId, SkyboxThemeConfig> = {
  morning_fog: {
    id: 'morning_fog',
    name: 'Morning Fog',
    mappedTimeOfDay: 'day',
    zenithHex: 0x2462ab,
    midHex: 0x629ed1,
    horizonHex: 0xcfe2f0,
    glowAccentHex: 0xe6f1f8,
    cloudTintHex: 0xf8fbff,
    fogHex: 0xbdd2e3,
    fogDensity: 0.00205,
    fogMistBand: 0.11,
    sunElevationDeg: 17,
    sunAzimuthDeg: 178,
    moonElevationDeg: -26,
    moonAzimuthDeg: -20,
    sunOpacity: 0.92,
    moonOpacity: 0.0,
    starOpacity: 0.0,
    exposure: 1.06,
    hemiSkyHex: 0xc2dbf2,
    hemiGroundHex: 0x334150,
    hemiIntensity: 0.90,
    dirColorHex: 0xfafcff,
    dirIntensity: 2.42,
    rimColorHex: 0x92c0e6,
    rimIntensity: 0.62,
    roadLightHex: 0xdcebf7,
    roadLightIntensity: 0.36,
    neonEmissiveScale: 0.45,
    environmentIntensity: 1.18,
  },
  azure_daylight: {
    id: 'azure_daylight',
    name: 'Azure Daylight',
    mappedTimeOfDay: 'day',
    zenithHex: 0x144ea3,
    midHex: 0x458fd8,
    horizonHex: 0xc2ddf0,
    glowAccentHex: 0xf5f9ff,
    cloudTintHex: 0xfdfeff,
    fogHex: 0xb6d1e8,
    fogDensity: 0.00145,
    fogMistBand: 0.075,
    sunElevationDeg: 17,
    sunAzimuthDeg: 178,
    moonElevationDeg: -38,
    moonAzimuthDeg: -10,
    sunOpacity: 0.96,
    moonOpacity: 0.0,
    starOpacity: 0.0,
    exposure: 1.02,
    hemiSkyHex: 0x9cc7f2,
    hemiGroundHex: 0x2c343e,
    hemiIntensity: 0.74,
    dirColorHex: 0xfff3de,
    dirIntensity: 2.75,
    rimColorHex: 0x88bbe8,
    rimIntensity: 0.56,
    roadLightHex: 0xf0f6fc,
    roadLightIntensity: 0.04,
    neonEmissiveScale: 0.32,
    environmentIntensity: 1.42,
  },
  sunset_neon: {
    id: 'sunset_neon',
    name: 'Sunset Neon',
    mappedTimeOfDay: 'evening',
    zenithHex: 0x18294d,
    midHex: 0x574c6b,
    horizonHex: 0xc98c76,
    glowAccentHex: 0xebb193,
    cloudTintHex: 0xedd3c6,
    fogHex: 0x7e6d7d,
    fogDensity: 0.00058,
    fogMistBand: 0.06,
    sunElevationDeg: 14,
    sunAzimuthDeg: 176,
    moonElevationDeg: 18,
    moonAzimuthDeg: 185,
    sunOpacity: 0.94,
    moonOpacity: 0.45,
    starOpacity: 0.42,
    exposure: 1.06,
    hemiSkyHex: 0xac99b2,
    hemiGroundHex: 0x2c242c,
    hemiIntensity: 0.78,
    dirColorHex: 0xf8cfa8,
    dirIntensity: 2.48,
    rimColorHex: 0x84acde,
    rimIntensity: 0.88,
    roadLightHex: 0xffd29a,
    roadLightIntensity: 2.8,
    neonEmissiveScale: 0.78,
    environmentIntensity: 0.76,
  },
  cyber_midnight: {
    id: 'cyber_midnight',
    name: 'Cyber Midnight',
    mappedTimeOfDay: 'night',
    zenithHex: 0x071024,
    midHex: 0x0e1f3b,
    horizonHex: 0x1e3556,
    glowAccentHex: 0x7ba0c9,
    cloudTintHex: 0x2c4566,
    fogHex: 0x12223b,
    fogDensity: 0.00118,
    fogMistBand: 0.06,
    sunElevationDeg: -34,
    sunAzimuthDeg: 15,
    moonElevationDeg: 18,
    moonAzimuthDeg: 178,
    sunOpacity: 0.0,
    moonOpacity: 1.0,
    starOpacity: 1.0,
    exposure: 0.88,
    hemiSkyHex: 0x2d4d78,
    hemiGroundHex: 0x11151f,
    hemiIntensity: 0.26,
    dirColorHex: 0xaec8ed,
    dirIntensity: 0.62,
    rimColorHex: 0x5c89c2,
    rimIntensity: 0.34,
    roadLightHex: 0xffc67d,
    roadLightIntensity: 4.4,
    neonEmissiveScale: 0.88,
    environmentIntensity: 0.28,
  },
};

/**
 * Maps the user's local clock hour to the starting environmental skybox theme:
 * - 05:00–10:59 -> Morning Fog
 * - 11:00–16:59 -> Azure Daylight
 * - 17:00–20:59 -> Sunset Neon
 * - 21:00–04:59 -> Cyber Midnight
 */
export function resolveBaseSkyboxThemeForClock(now: Date = new Date()): SkyboxThemeId {
  const hour = now.getHours();
  if (hour >= 5 && hour < 11) return 'morning_fog';
  if (hour >= 11 && hour < 17) return 'azure_daylight';
  if (hour >= 17 && hour < 21) return 'sunset_neon';
  return 'cyber_midnight';
}

/**
 * Resolves the active environmental skybox theme combining the user's local clock time
 * with long-run distance progression (shifting cleanly every 380m through all 4 themes).
 */
export function resolveSkyboxThemeForRun(
  now: Date = new Date(),
  distanceMeters = 0,
): SkyboxThemeConfig {
  const baseId = resolveBaseSkyboxThemeForClock(now);
  const baseIdx = Math.max(0, SKYBOX_THEME_ORDER.indexOf(baseId));
  const safeDistance = Math.max(0, Number.isFinite(distanceMeters) ? distanceMeters : 0);
  const stageOffset = Math.floor(safeDistance / SKYBOX_THEME_DISTANCE_METERS);
  const nextId = SKYBOX_THEME_ORDER[(baseIdx + stageOffset) % SKYBOX_THEME_ORDER.length];
  return SKYBOX_THEMES[nextId];
}

export interface ZoneEventConfig {
  id: ZoneEventId;
  name: string;
  subtitle: string;
  buffLabel: string;
  durationSec: number;
  speedMultiplier: number;
  coinSpawnMultiplier: number;
  scoreMultiplier: number;
  weatherOverride: ActiveWeather | null;
  fogTintHex: number;
  skyGlowHex: number;
  accentHex: number;
  secondaryHex: number;
  bloomBoost: number;
  fovBoostDeg: number;
  cssAccent: string;
}

export const ZONE_EVENT_ORDER: readonly ZoneEventId[] = [
  'cyber_storm',
  'neon_leak',
  'overdrive_surge',
  'drone_blitz',
  'mag_rush',
  'traffic_frenzy',
  'zero_g_surge',
  'golden_jackpot',
  'drone_rush',
  'eclipse_blackout',
  'hyper_slipstream',
  'solar_gold_rush',
  'cyber_phantom',
  'thunder_run',
];

export const ZONE_EVENTS: Record<ZoneEventId, ZoneEventConfig> = {
  cyber_storm: {
    id: 'cyber_storm',
    name: 'CYBER-STORM',
    subtitle: 'HIGH-VOLTAGE OVERDRIVE',
    buffLabel: '+24% SPEED · STORM SURGE',
    durationSec: 11.5,
    speedMultiplier: 1.24,
    coinSpawnMultiplier: 1.0,
    scoreMultiplier: 1.25,
    weatherOverride: 'storm',
    fogTintHex: 0x1b1246,
    skyGlowHex: 0x38bdf8,
    accentHex: 0x38bdf8,
    secondaryHex: 0xa855f7,
    bloomBoost: 0.24,
    fovBoostDeg: 6.0,
    cssAccent: '#38bdf8',
  },
  neon_leak: {
    id: 'neon_leak',
    name: 'NEON-LEAK',
    subtitle: 'HYPER-COIN SURGE',
    buffLabel: '3X COINS · +10% SPEED',
    durationSec: 12.0,
    speedMultiplier: 1.1,
    coinSpawnMultiplier: 2.6,
    scoreMultiplier: 1.15,
    weatherOverride: 'fog',
    fogTintHex: 0x0a3834,
    skyGlowHex: 0x34d399,
    accentHex: 0x34d399,
    secondaryHex: 0xfacc15,
    bloomBoost: 0.26,
    fovBoostDeg: 2.8,
    cssAccent: '#34d399',
  },
  overdrive_surge: {
    id: 'overdrive_surge',
    name: 'SOLAR OVERDRIVE',
    subtitle: 'HYPER-VELOCITY FLARE',
    buffLabel: '+18% SPEED · 2X SCORE',
    durationSec: 10.5,
    speedMultiplier: 1.18,
    coinSpawnMultiplier: 1.35,
    scoreMultiplier: 2.0,
    weatherOverride: null,
    fogTintHex: 0x3b1710,
    skyGlowHex: 0xfb923c,
    accentHex: 0xfb923c,
    secondaryHex: 0xf43f5e,
    bloomBoost: 0.22,
    fovBoostDeg: 4.5,
    cssAccent: '#fb923c',
  },
  drone_blitz: {
    id: 'drone_blitz',
    name: 'DRONE BLITZ',
    subtitle: 'TACTICAL LOCKDOWN',
    buffLabel: '2.5X SCORE · DRONE EVASION',
    durationSec: 11.0,
    speedMultiplier: 1.12,
    coinSpawnMultiplier: 1.4,
    scoreMultiplier: 2.5,
    weatherOverride: null,
    fogTintHex: 0x320a18,
    skyGlowHex: 0xf43f5e,
    accentHex: 0xf43f5e,
    secondaryHex: 0xfbbf24,
    bloomBoost: 0.28,
    fovBoostDeg: 3.6,
    cssAccent: '#f43f5e',
  },
  mag_rush: {
    id: 'mag_rush',
    name: 'MAGNETIC RUSH',
    subtitle: 'HYPER-MAGNET FIELD',
    buffLabel: 'AUTO-MAGNET · 2X COINS',
    durationSec: 11.5,
    speedMultiplier: 1.14,
    coinSpawnMultiplier: 2.2,
    scoreMultiplier: 1.5,
    weatherOverride: null,
    fogTintHex: 0x1a1c42,
    skyGlowHex: 0xfacc15,
    accentHex: 0xfacc15,
    secondaryHex: 0x38bdf8,
    bloomBoost: 0.25,
    fovBoostDeg: 3.2,
    cssAccent: '#facc15',
  },
  traffic_frenzy: {
    id: 'traffic_frenzy',
    name: 'RUSH HOUR CONVOY',
    subtitle: 'EXPRESS HIGHWAY SURGE',
    buffLabel: '2.25X SCORE · FAST TRAFFIC',
    durationSec: 11.5,
    speedMultiplier: 1.12,
    coinSpawnMultiplier: 1.65,
    scoreMultiplier: 2.25,
    weatherOverride: null,
    fogTintHex: 0x381515,
    skyGlowHex: 0xef4444,
    accentHex: 0xef4444,
    secondaryHex: 0xf59e0b,
    bloomBoost: 0.24,
    fovBoostDeg: 3.8,
    cssAccent: '#ef4444',
  },
  zero_g_surge: {
    id: 'zero_g_surge',
    name: 'ZERO-G PARKOUR',
    subtitle: 'ANTI-GRAV LIFT FIELD',
    buffLabel: 'LOW GRAVITY · 1.85X SCORE',
    durationSec: 12.0,
    speedMultiplier: 1.14,
    coinSpawnMultiplier: 1.9,
    scoreMultiplier: 1.85,
    weatherOverride: null,
    fogTintHex: 0x221242,
    skyGlowHex: 0xa855f7,
    accentHex: 0xa855f7,
    secondaryHex: 0x38bdf8,
    bloomBoost: 0.26,
    fovBoostDeg: 4.0,
    cssAccent: '#a855f7',
  },
  golden_jackpot: {
    id: 'golden_jackpot',
    name: 'GOLDEN JACKPOT',
    subtitle: 'HIGHWAY VAULT BREACH',
    buffLabel: '3X COIN VALUE · 2X SCORE',
    durationSec: 10.5,
    speedMultiplier: 1.16,
    coinSpawnMultiplier: 2.8,
    scoreMultiplier: 2.0,
    weatherOverride: null,
    fogTintHex: 0x36280d,
    skyGlowHex: 0xeab308,
    accentHex: 0xeab308,
    secondaryHex: 0xfde047,
    bloomBoost: 0.28,
    fovBoostDeg: 3.4,
    cssAccent: '#eab308',
  },
  drone_rush: {
    id: 'drone_rush',
    name: 'SKY DRONE RUSH',
    subtitle: 'AERIAL FLIGHT CORRIDOR',
    buffLabel: 'DRONE DROP · SKY COINS & MAGNETS',
    durationSec: 12.0,
    speedMultiplier: 1.08,
    coinSpawnMultiplier: 2.0,
    scoreMultiplier: 2.5,
    weatherOverride: null,
    fogTintHex: 0x0c243b,
    skyGlowHex: 0x0ea5e9,
    accentHex: 0x0ea5e9,
    secondaryHex: 0x38bdf8,
    bloomBoost: 0.24,
    fovBoostDeg: 4.5,
    cssAccent: '#0ea5e9',
  },
  eclipse_blackout: {
    id: 'eclipse_blackout',
    name: 'BLACKOUT SPRINT',
    subtitle: 'HIGHWAY GRID SURGE',
    buffLabel: '3X SCORE · 2X COINS',
    durationSec: 12.0,
    speedMultiplier: 1.15,
    coinSpawnMultiplier: 2.0,
    scoreMultiplier: 3.0,
    weatherOverride: 'clear',
    fogTintHex: 0x0a1024,
    skyGlowHex: 0x6366f1,
    accentHex: 0x818cf8,
    secondaryHex: 0xf8fafc,
    bloomBoost: 0.22,
    fovBoostDeg: 4.2,
    cssAccent: '#818cf8',
  },
  hyper_slipstream: {
    id: 'hyper_slipstream',
    name: 'SLIPSTREAM EXPRESS',
    subtitle: 'AERO TUNNEL DRAFT',
    buffLabel: '+26% SPEED · 2.2X SCORE',
    durationSec: 11.0,
    speedMultiplier: 1.26,
    coinSpawnMultiplier: 1.75,
    scoreMultiplier: 2.2,
    weatherOverride: 'clear',
    fogTintHex: 0x0b2a46,
    skyGlowHex: 0x38bdf8,
    accentHex: 0x38bdf8,
    secondaryHex: 0xe0f2fe,
    bloomBoost: 0.24,
    fovBoostDeg: 6.4,
    cssAccent: '#38bdf8',
  },
  solar_gold_rush: {
    id: 'solar_gold_rush',
    name: 'SOLAR MIRAGE',
    subtitle: 'GOLDEN SUNSET SURGE',
    buffLabel: '2.5X COINS · 1.9X SCORE',
    durationSec: 11.5,
    speedMultiplier: 1.16,
    coinSpawnMultiplier: 2.5,
    scoreMultiplier: 1.9,
    weatherOverride: 'clear',
    fogTintHex: 0x422006,
    skyGlowHex: 0xf59e0b,
    accentHex: 0xfbbf24,
    secondaryHex: 0xfb923c,
    bloomBoost: 0.25,
    fovBoostDeg: 4.0,
    cssAccent: '#fbbf24',
  },
  cyber_phantom: {
    id: 'cyber_phantom',
    name: 'PHANTOM GRID',
    subtitle: 'OVERCLOCKED SECTOR',
    buffLabel: '2.4X SCORE · 2X COINS',
    durationSec: 11.0,
    speedMultiplier: 1.19,
    coinSpawnMultiplier: 2.1,
    scoreMultiplier: 2.4,
    weatherOverride: 'fog',
    fogTintHex: 0x160a30,
    skyGlowHex: 0x10b981,
    accentHex: 0x10b981,
    secondaryHex: 0xa855f7,
    bloomBoost: 0.28,
    fovBoostDeg: 4.8,
    cssAccent: '#10b981',
  },
  thunder_run: {
    id: 'thunder_run',
    name: 'THUNDER HIGHWAY',
    subtitle: 'APEX LIGHTNING SPRINT',
    buffLabel: '+22% SPEED · 2.8X SCORE',
    durationSec: 11.5,
    speedMultiplier: 1.22,
    coinSpawnMultiplier: 1.9,
    scoreMultiplier: 2.8,
    weatherOverride: 'storm',
    fogTintHex: 0x10183a,
    skyGlowHex: 0x60a5fa,
    accentHex: 0x60a5fa,
    secondaryHex: 0xfde047,
    bloomBoost: 0.27,
    fovBoostDeg: 5.5,
    cssAccent: '#60a5fa',
  },
};

export function getZoneEventConfig(id: ZoneEventId | null): ZoneEventConfig | null {
  if (!id) return null;
  return ZONE_EVENTS[id] ?? null;
}

/**
 * Picks a randomized Zone Event while avoiding back-to-back repeats for maximum replayability.
 */
export function pickRandomZoneEvent(
  rand01: number,
  previousId: ZoneEventId | null = null,
): ZoneEventId {
  const pool = previousId
    ? ZONE_EVENT_ORDER.filter((id) => id !== previousId)
    : [...ZONE_EVENT_ORDER];
  const clamped = Math.max(0, Math.min(0.999999, Number.isFinite(rand01) ? rand01 : 0));
  return pool[Math.floor(clamped * pool.length)] ?? 'cyber_storm';
}

export function buildActiveZoneEventState(
  id: ZoneEventId | null,
  remainingSec: number,
  durationSec: number,
): ActiveZoneEventState | null {
  const cfg = getZoneEventConfig(id);
  if (!cfg || remainingSec <= 0) return null;
  const safeDuration = Math.max(0.1, durationSec || cfg.durationSec);
  return {
    id: cfg.id,
    name: cfg.name,
    subtitle: cfg.subtitle,
    buffLabel: cfg.buffLabel,
    remainingSec: Math.max(0, Math.min(safeDuration, remainingSec)),
    durationSec: safeDuration,
    speedMultiplier: cfg.speedMultiplier,
    coinSpawnMultiplier: cfg.coinSpawnMultiplier,
    scoreMultiplier: cfg.scoreMultiplier,
    accentHex: cfg.accentHex,
    secondaryHex: cfg.secondaryHex,
    cssAccent: cfg.cssAccent,
    weatherOverride: cfg.weatherOverride,
  };
}
export interface ScoreMilestoneCityTheme {
  id: string;
  name: string;
  minScore: number;
  skyscraperTintHex: number;
  concreteTintHex: number;
  windowEmissiveHex: number;
  neonSignTintHex: number;
  rimAccentHex: number;
  neonEmissiveBoost: number;
  stormChanceBoost: number;
}

/**
 * Procedural city evolution milestones that transform background skyscrapers,
 * neon signage, window glow, and lighting themes as score increases.
 */
export const SCORE_MILESTONE_CITY_THEMES: readonly ScoreMilestoneCityTheme[] = [
  {
    id: 'metro_steel',
    name: 'Metro Core',
    minScore: 0,
    skyscraperTintHex: 0xcbd5e1,
    concreteTintHex: 0xd6d3d1,
    windowEmissiveHex: 0xbae6fd,
    neonSignTintHex: 0xffffff,
    rimAccentHex: 0x7aa4c9,
    neonEmissiveBoost: 1.0,
    stormChanceBoost: 0,
  },
  {
    id: 'neon_district',
    name: 'Cyan Skyline',
    minScore: 1500,
    skyscraperTintHex: 0x93c5fd,
    concreteTintHex: 0x94a3b8,
    windowEmissiveHex: 0x38bdf8,
    neonSignTintHex: 0x67e8f9,
    rimAccentHex: 0x22d3ee,
    neonEmissiveBoost: 1.28,
    stormChanceBoost: 0.25,
  },
  {
    id: 'amber_overdrive',
    name: 'Solar Spire',
    minScore: 4000,
    skyscraperTintHex: 0xfde68a,
    concreteTintHex: 0xd6c7b2,
    windowEmissiveHex: 0xfbbf24,
    neonSignTintHex: 0xfcd34d,
    rimAccentHex: 0xf59e0b,
    neonEmissiveBoost: 1.42,
    stormChanceBoost: 0.35,
  },
  {
    id: 'crimson_pulse',
    name: 'Crimson Pulse',
    minScore: 8000,
    skyscraperTintHex: 0xfca5a5,
    concreteTintHex: 0x9f8b96,
    windowEmissiveHex: 0xf43f5e,
    neonSignTintHex: 0xfb7185,
    rimAccentHex: 0xe879f9,
    neonEmissiveBoost: 1.56,
    stormChanceBoost: 0.5,
  },
  {
    id: 'apex_ultraviolet',
    name: 'Apex Ultraviolet',
    minScore: 15000,
    skyscraperTintHex: 0xc4b5fd,
    concreteTintHex: 0x8b8fa8,
    windowEmissiveHex: 0xa78bfa,
    neonSignTintHex: 0x38bdf8,
    rimAccentHex: 0xc084fc,
    neonEmissiveBoost: 1.72,
    stormChanceBoost: 0.65,
  },
];

export function resolveCityThemeForScore(score: number): ScoreMilestoneCityTheme {
  const safeScore = Math.max(0, Number.isFinite(score) ? score : 0);
  let active = SCORE_MILESTONE_CITY_THEMES[0];
  for (let i = 1; i < SCORE_MILESTONE_CITY_THEMES.length; i++) {
    if (safeScore >= SCORE_MILESTONE_CITY_THEMES[i].minScore) {
      active = SCORE_MILESTONE_CITY_THEMES[i];
    }
  }
  return active;
}

/**
 * Triggers periodic sudden cyber-storm weather transitions during high-speed runs
 * (75+ km/h) so neon rain & lightning dynamically punctuate intense gameplay.
 */
export function resolveDynamicHighSpeedWeather(
  baseWeather: ActiveWeather,
  speedKmh: number,
  elapsedSec: number,
  score: number,
): { weather: ActiveWeather; isCyberStormSurge: boolean } {
  if (speedKmh < 75) {
    return { weather: baseWeather, isCyberStormSurge: false };
  }
  const milestone = resolveCityThemeForScore(score);
  const cycleSec = Math.max(0, elapsedSec) % 34;
  // 10s sudden cyber-storm window every 34s at high speed (widens slightly at higher milestones)
  const stormWindow = 8.5 + milestone.stormChanceBoost * 6.0;
  if (cycleSec >= 20 && cycleSec < 20 + stormWindow) {
    return { weather: 'storm', isCyberStormSurge: true };
  }
  if (cycleSec >= 15 && cycleSec < 20 && baseWeather === 'clear') {
    return { weather: 'rain', isCyberStormSurge: false };
  }
  return { weather: baseWeather, isCyberStormSurge: baseWeather === 'storm' && speedKmh >= 90 };
}
