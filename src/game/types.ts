export type GameState = 'intro' | 'splash' | 'loading' | 'title' | 'matchmaking' | 'playing' | 'paused' | 'gameover';

export type Lane = -1 | 0 | 1;

export type ObstacleType = 'car' | 'hover_car' | 'cyber_bike' | 'train' | 'low_barrier' | 'high_barrier';

export type PowerUpType = 'magnet' | 'multiplier' | 'hoverboard';

export type HoverboardTrailId = 'cyan_pulse' | 'solar_flare' | 'plasma_violet' | 'emerald_hyper';

export type DifficultyId = 'chill' | 'classic' | 'turbo' | 'extreme';

export type WeatherMode = 'auto' | 'clear' | 'rain' | 'storm' | 'snow' | 'fog';

export type ActiveWeather = 'clear' | 'rain' | 'storm' | 'snow' | 'fog';

export type TimeOfDayMode = 'auto' | 'day' | 'evening' | 'night';

export type ActiveTimeOfDay = 'day' | 'evening' | 'night';

export type HandStyle = 'robot' | 'human';

export type AvatarStyle = 'human' | 'robot';

export type AvatarSource = 'google' | 'preset';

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
  matchesPlayed: number;
  matchesWon: number;
  magnetLevel: number;
  multiplierLevel: number;
  hoverboardLevel: number;
  unlockedTrails: HoverboardTrailId[];
  equippedTrail: HoverboardTrailId;
  difficulty: DifficultyId;
  weatherMode: WeatherMode;
  timeOfDay: TimeOfDayMode;
  handStyle: HandStyle;
  muted: boolean;
  hasEnteredLobby: boolean;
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
  difficulty: DifficultyId;
  difficultyScoreScale: number;
  distance: number;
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
  invulnTimer: number;
  hitstopTimer: number;
  trauma: number;
  landingImpulse: number;
  bobPhase: number;
  cameraRoll: number;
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
}

export interface HUDState {
  score: number;
  distance: number;
  runCoins: number;
  speedKmh: number;
  multiplierValue: number;
  magnetRemaining: number;
  magnetMax: number;
  multiplierRemaining: number;
  multiplierMax: number;
  hoverboardActive: boolean;
  hoverboardRemaining: number;
  hoverboardMax: number;
  hoverboardCharges: number;
  invulnActive: boolean;
  zoneName: string;
  zoneSubtitle: string;
  zoneIndex: number;
  activeWeather: ActiveWeather;
  activeTimeOfDay: ActiveTimeOfDay;
  difficulty: DifficultyId;
}

export interface SimStepEvents {
  coinsCollected: number;
  powerUpsCollected: PowerUpType[];
  jumped: boolean;
  slid: boolean;
  landed: boolean;
  laneSwitched: boolean;
  hoverboardActivated: boolean;
  shieldSavedCrash: boolean;
  crashed: boolean;
}
