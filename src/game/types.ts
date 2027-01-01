export type GameState = 'intro' | 'splash' | 'loading' | 'title' | 'matchmaking' | 'playing' | 'paused' | 'gameover';

export type Lane = -1 | 0 | 1;

export type ObstacleType = 'car' | 'hover_car' | 'cyber_bike' | 'drone' | 'train' | 'cross_train' | 'low_barrier' | 'high_barrier';

export type PowerUpType = 'magnet' | 'multiplier' | 'hoverboard' | 'drone';

export const DRONE_FLIGHT_ALTITUDE_M = 22.4;
export const DRONE_FLIGHT_DURATION_SEC = 10.5;

export interface SkyCarObstacle {
  id: number;
  lane: Lane;
  x: number;
  y: number;
  z: number;
  /** Positive speed moves oncoming toward the player (+Z). */
  speedZ: number;
  width: number;
  height: number;
  length: number;
  variantIndex: number;
  destroyed: boolean;
}

export type HoverboardTrailId = 'cyan_pulse' | 'solar_flare' | 'plasma_violet' | 'emerald_hyper';

export type DifficultyId = 'chill' | 'classic' | 'turbo' | 'extreme' | 'apex';

export type DifficultyMode = 'auto' | DifficultyId;

export type ParkourVaultStyle = 'none' | 'speed_left' | 'speed_right' | 'kong' | 'dash_vault';

export type WeatherMode = 'auto' | 'clear' | 'rain' | 'storm' | 'snow' | 'fog';

export type ActiveWeather = 'clear' | 'rain' | 'storm' | 'snow' | 'fog';

export type TimeOfDayMode = 'auto' | 'day' | 'evening' | 'night';

export type ActiveTimeOfDay = 'day' | 'evening' | 'night';

export type HandStyle = 'robot' | 'human';

export type AvatarStyle = 'human' | 'robot';

export type AvatarSource = 'google' | 'preset';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type TargetFps = 30 | 60 | 90;

export type HapticIntensity = 'off' | 'low' | 'medium' | 'high';

export type ZoneEventId =
  | 'cyber_storm'
  | 'neon_leak'
  | 'overdrive_surge'
  | 'drone_blitz'
  | 'mag_rush'
  | 'traffic_frenzy'
  | 'zero_g_surge'
  | 'golden_jackpot'
  | 'drone_rush'
  | 'eclipse_blackout'
  | 'hyper_slipstream'
  | 'solar_gold_rush'
  | 'cyber_phantom'
  | 'thunder_run';

export interface ActiveZoneEventState {
  id: ZoneEventId;
  name: string;
  subtitle: string;
  buffLabel: string;
  remainingSec: number;
  durationSec: number;
  speedMultiplier: number;
  coinSpawnMultiplier: number;
  scoreMultiplier: number;
  accentHex: number;
  secondaryHex: number;
  cssAccent: string;
  weatherOverride: ActiveWeather | null;
}

export interface MatchHistoryItem {
  id: string;
  result: 'WIN' | 'DEFEAT' | 'SOLO';
  score: number;
  distance: number;
  topSpeedKmh: number;
  coinsEarned: number;
  opponentName: string;
  timestamp: number;
}

export interface GameSettingsPatch {
  controlSensitivity?: number;
  graphicsQuality?: GraphicsQuality;
  targetFps?: TargetFps;
  musicEnabled?: boolean;
  sfxEnabled?: boolean;
  hapticIntensity?: HapticIntensity;
  handStyle?: HandStyle;
}

export interface DifficultyConfig {
  id: DifficultyId;
  label: string;
  tagline: string;
  baseSpeed: number;
  maxSpeed: number;
  accelPerSec: number;
  trafficSpeedScale: number;
  twoLaneBaseChance: number;
  gapMin: number;
  scoreMultiplier: number;
  cssAccent: string;
}

export interface HoverboardTrailConfig {
  id: HoverboardTrailId;
  name: string;
  tagline: string;
  price: number;
  primaryHex: number;
  secondaryHex: number;
  cssColor: string;
  cssGlow: string;
}

export interface PersistentSaveData {
  playerName: string;
  avatarStyle: AvatarStyle;
  photoUrl: string;
  avatarSource: AvatarSource;
  todayDateKey: string;
  todayDistance: number;
  coins: number;
  highScore: number;
  bestDistance: number;
  bestTopSpeedKmh: number;
  totalDistance: number;
  matchesPlayed: number;
  matchesWon: number;
  recentMatches: MatchHistoryItem[];
  magnetLevel: number;
  multiplierLevel: number;
  hoverboardLevel: number;
  boardSpeedLevel: number;
  unlockedTrails: HoverboardTrailId[];
  equippedTrail: HoverboardTrailId;
  unlockedHandsSkins: string[];
  equippedHandsSkin: string;
  unlockedLegsSkins: string[];
  equippedLegsSkin: string;
  unlockedBoardSkins: string[];
  equippedBoardSkin: string;
  unlockedAvatars: string[];
  equippedAvatarId: string;
  unlockedAvatarFrames: string[];
  equippedAvatarFrameId: string;
  difficulty: DifficultyId;
  difficultyMode?: DifficultyMode;
  weatherMode: WeatherMode;
  timeOfDay: TimeOfDayMode;
  handStyle: HandStyle;
  controlSensitivity: number;
  graphicsQuality: GraphicsQuality;
  targetFps: TargetFps;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  musicVolume?: number;
  sfxVolume?: number;
  hapticIntensity: HapticIntensity;
  muted: boolean;
  hasEnteredLobby: boolean;
  dailyAdRewardDateKey: string;
  dailyRewardStreak: number;
  welcomeCoinClaimed: boolean;
  welcomeBundleClaimed: boolean;
  welcomeRewardDismissed: boolean;
  totalNearMisses?: number;
  totalEventsSurvived?: number;
  bestStuntCombo?: number;
  totalCoinsCollected?: number;
  totalObstaclesJumped?: number;
  todayCoinsCollected?: number;
  todayObstaclesJumped?: number;
  claimedDailyMissionIds?: string[];
  claimedAchievementIds?: string[];
}

export interface ObstacleEntity {
  id: number;
  type: ObstacleType;
  lane: Lane;
  z: number;
  length: number;
  width: number;
  minY: number;
  maxY: number;
  speedZ: number;
  destroyed: boolean;
  crossDir?: -1 | 1;
  gapCenterX?: number;
  gapWidth?: number;
  crossSpeed?: number;
  crossRange?: number;
  targetGapX?: number;
  crossMaxSpeed?: number;
  crossStopped?: boolean;
}

export interface CoinEntity {
  id: number;
  lane: Lane;
  x: number;
  y: number;
  z: number;
  collected: boolean;
  magnetized: boolean;
}

export interface PowerUpEntity {
  id: number;
  type: PowerUpType;
  lane: Lane;
  y: number;
  z: number;
  collected: boolean;
}

export interface PlayerSimState {
  lane: Lane;
  targetLane: Lane;
  x: number;
  y: number;
  z: number;
  vy: number;
  isGrounded: boolean;
  isSliding: boolean;
  slideTimer: number;
  slideBlend: number;
  coyoteTimer: number;
  isFastFalling: boolean;
  jumpBufferTimer: number;
  slideBufferTimer: number;
  speed: number;
  baseSpeed: number;
  maxSpeed: number;
  accelPerSec: number;
  runnerLevel: number;
  difficulty: DifficultyId;
  difficultyScoreScale: number;
  distance: number;
  runElapsedSec: number;
  score: number;
  runCoins: number;
  comboCount: number;
  magnetTimer: number;
  magnetMaxDuration: number;
  multiplierTimer: number;
  multiplierMaxDuration: number;
  hoverboardCharges: number;
  hoverboardTimer: number;
  hoverboardMaxDuration: number;
  boardSpeedLevel: number;
  boardSpeedMultiplier: number;
  boardSpeedBlend: number;
  droneTimer: number;
  droneMaxDuration: number;
  droneFlightBlend: number;
  droneLandingGraceDone: boolean;
  invulnTimer: number;
  hitstopTimer: number;
  trauma: number;
  landingImpulse: number;
  landingPitchKick: number;
  bobPhase: number;
  cameraRoll: number;
  slideSide: -1 | 1;
  jumpSide: -1 | 1;
  vaultTimer: number;
  vaultDuration: number;
  vaultStyle: ParkourVaultStyle;
  vaultBarrierId: number;
  jumpElapsed: number;
  jumpTakeoffImpulse: number;
  slideRecoveryTimer: number;
  activeZoneEvent: ZoneEventId | null;
  zoneEventTimer: number;
  zoneEventDuration: number;
  zoneEventCooldown: number;
  lastZoneEventId: ZoneEventId | null;
  zoneSpeedBlend: number;
  lastSpeedMilestoneKmh: number;
  revivedOnce: boolean;
  alive: boolean;
}

export interface RunStats {
  score: number;
  distance: number;
  coinsEarned: number;
  topSpeedKmh: number;
  isNewHighScore: boolean;
  revivedOnce: boolean;
  nearMisses?: number;
  eventsSurvived?: number;
  bestStuntCombo?: number;
  obstaclesJumped?: number;
}

export type SkyboxThemeId =
  | 'morning_fog'
  | 'azure_daylight'
  | 'sunset_neon'
  | 'cyber_midnight';

export interface HUDState {
  score: number;
  distance: number;
  runCoins: number;
  speedKmh: number;
  multiplierValue: number;
  stuntComboCount: number;
  stuntComboMultiplier: number;
  stuntComboTimer: number;
  stuntComboMaxDuration: number;
  stuntComboReason: '' | 'NEAR MISS' | 'OBSTACLE JUMP';
  magnetRemaining: number;
  magnetMax: number;
  multiplierRemaining: number;
  multiplierMax: number;
  hoverboardActive: boolean;
  hoverboardRemaining: number;
  hoverboardMax: number;
  hoverboardCharges: number;
  droneActive: boolean;
  droneRemaining: number;
  droneMax: number;
  droneAltitudeM: number;
  droneWarningLane: Lane | null;
  invulnActive: boolean;
  zoneName: string;
  zoneSubtitle: string;
  zoneIndex: number;
  activeWeather: ActiveWeather;
  activeTimeOfDay: ActiveTimeOfDay;
  skyThemeId: SkyboxThemeId;
  skyThemeName: string;
  activeZoneEvent: ActiveZoneEventState | null;
  difficulty: DifficultyId;
  highwayStage?: number;
  highwayStageLabel?: string;
  trafficSpeedBoostPct?: number;
  eventsSurvived?: number;
  obstaclesJumped?: number;
}

export interface SimStepEvents {
  coinsCollected: number;
  powerUpsCollected: PowerUpType[];
  jumped: boolean;
  vaulted: boolean;
  vaultStyle: ParkourVaultStyle;
  slid: boolean;
  landed: boolean;
  landingImpact: number;
  fastFell: boolean;
  laneSwitched: boolean;
  hoverboardActivated: boolean;
  droneActivated: boolean;
  flyingCarCrash: boolean;
  zoneEventStarted: ZoneEventId | null;
  zoneEventEnded: ZoneEventId | null;
  speedSurgeTriggered: boolean;
  droneLaserWarning: boolean;
  droneLaserFired: boolean;
  shieldSavedCrash: boolean;
  crashed: boolean;
}
