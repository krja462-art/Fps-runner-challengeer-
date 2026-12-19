import type { AvatarSource, AvatarStyle } from './types';

export type SquadTeamId = 'alpha' | 'bravo';
export type SquadSlot = 1 | 2 | 3 | 4;

export const SQUAD_SLOTS: readonly SquadSlot[] = [1];
export const MAX_MATCH_PLAYERS = 2;
export const SQUAD_WIN_BONUS_COINS = 250;

export interface RemoteSquadMember {
  memberId: string;
  uid: string;
  team: SquadTeamId;
  slot: SquadSlot;
  playerName: string;
  title: string;
  avatarId: AvatarStyle;
  photoUrl?: string;
  avatarSource?: AvatarSource;
  equippedAvatarId?: string;
  equippedAvatarFrameId?: string;
  distance: number;
  alive: boolean;
  ready: boolean;
}

export interface SquadRunner {
  id: string;
  team: SquadTeamId;
  slot: SquadSlot;
  playerName: string;
  title: string;
  avatarId: AvatarStyle;
  photoUrl?: string;
  avatarSource?: AvatarSource;
  equippedAvatarId?: string;
  equippedAvatarFrameId?: string;
  level: number;
  badgeLabel: string;
  powerRatio: number;
  isHuman: boolean;
  isLocalPlayer: boolean;
  isAi?: boolean;
  aiCatalogAvatarId?: string;
  aiFrameId?: string;
  aiPaceMps?: number;
  aiTargetCrashSec?: number;
  aiWavePhase?: number;
  distance: number;
  alive: boolean;
  eliminatedAtSec: number | null;
}

export interface SoloAiRivalProfile {
  id: string;
  playerName: string;
  avatarStyle: AvatarStyle;
  avatarCatalogId: string;
  frameId: string;
  basePaceMps: number;
  baseEnduranceSec: number;
  levelOffset: number;
  wavePhase: number;
}

export const SOLO_AI_RIVAL_POOL: readonly SoloAiRivalProfile[] = [
  { id: 'ai_nova_x', playerName: 'NOVA_X', avatarStyle: 'human', avatarCatalogId: 'nova_vanguard', frameId: 'frame_stealth_cyan', basePaceMps: 23.4, baseEnduranceSec: 28, levelOffset: 0, wavePhase: 0.4 },
  { id: 'ai_vortex_9', playerName: 'VORTEX_9', avatarStyle: 'robot', avatarCatalogId: 'obsidian_mech', frameId: 'frame_crimson_pulse', basePaceMps: 24.8, baseEnduranceSec: 34, levelOffset: 1, wavePhase: 1.2 },
  { id: 'ai_kaze_pro', playerName: 'KAZE_PRO', avatarStyle: 'human', avatarCatalogId: 'jade_ronin', frameId: 'frame_emerald_circuit', basePaceMps: 24.1, baseEnduranceSec: 31, levelOffset: 2, wavePhase: 2.1 },
  { id: 'ai_apex_zero', playerName: 'APEX_ZERO', avatarStyle: 'robot', avatarCatalogId: 'frost_zero', frameId: 'frame_arctic_frost', basePaceMps: 25.5, baseEnduranceSec: 38, levelOffset: 3, wavePhase: 2.9 },
  { id: 'ai_cyber_lynx', playerName: 'CYBER_LYNX', avatarStyle: 'human', avatarCatalogId: 'neon_kitsune', frameId: 'frame_neon_orchid', basePaceMps: 23.8, baseEnduranceSec: 30, levelOffset: 1, wavePhase: 3.7 },
  { id: 'ai_valkyrie', playerName: 'VALKYRIE', avatarStyle: 'human', avatarCatalogId: 'volt_valkyrie', frameId: 'frame_amber_volt', basePaceMps: 25.2, baseEnduranceSec: 36, levelOffset: 2, wavePhase: 4.5 },
  { id: 'ai_shadow_77', playerName: 'SHADOW_77', avatarStyle: 'human', avatarCatalogId: 'cobalt_ghost', frameId: 'frame_cobalt_grid', basePaceMps: 24.5, baseEnduranceSec: 33, levelOffset: 0, wavePhase: 5.1 },
  { id: 'ai_volt_rush', playerName: 'VOLT_RUSH', avatarStyle: 'robot', avatarCatalogId: 'chrome_sentinel', frameId: 'frame_titanium_edge', basePaceMps: 26.0, baseEnduranceSec: 40, levelOffset: 4, wavePhase: 0.9 },
  { id: 'ai_neon_viper', playerName: 'NEON_VIPER', avatarStyle: 'human', avatarCatalogId: 'viper_scout', frameId: 'frame_venom_fang', basePaceMps: 24.3, baseEnduranceSec: 32, levelOffset: 1, wavePhase: 1.8 },
  { id: 'ai_blitz_kai', playerName: 'BLITZ_KAI', avatarStyle: 'human', avatarCatalogId: 'crimson_blade', frameId: 'frame_solar_flare', basePaceMps: 25.7, baseEnduranceSec: 37, levelOffset: 3, wavePhase: 2.5 },
  { id: 'ai_titan_04', playerName: 'TITAN_04', avatarStyle: 'robot', avatarCatalogId: 'solar_titan', frameId: 'frame_obsidian_gold', basePaceMps: 24.9, baseEnduranceSec: 35, levelOffset: 2, wavePhase: 3.3 },
  { id: 'ai_echo_drift', playerName: 'ECHO_DRIFT', avatarStyle: 'human', avatarCatalogId: 'phantom_specter', frameId: 'frame_phantom_eclipse', basePaceMps: 23.6, baseEnduranceSec: 29, levelOffset: 0, wavePhase: 4.1 },
  { id: 'ai_pulse_ace', playerName: 'PULSE_ACE', avatarStyle: 'human', avatarCatalogId: 'cyber_samurai', frameId: 'frame_samurai_crest', basePaceMps: 26.4, baseEnduranceSec: 42, levelOffset: 4, wavePhase: 4.9 },
  { id: 'ai_striker_z', playerName: 'STRIKER_Z', avatarStyle: 'human', avatarCatalogId: 'apex_striker', frameId: 'frame_cyber_wings', basePaceMps: 25.0, baseEnduranceSec: 35, levelOffset: 2, wavePhase: 5.6 },
  { id: 'ai_orion_x', playerName: 'ORION_X', avatarStyle: 'robot', avatarCatalogId: 'quantum_prism', frameId: 'frame_quantum_prism', basePaceMps: 26.8, baseEnduranceSec: 44, levelOffset: 5, wavePhase: 0.2 },
  { id: 'ai_phantom_v', playerName: 'PHANTOM_V', avatarStyle: 'human', avatarCatalogId: 'inferno_reaper', frameId: 'frame_dragon_scale', basePaceMps: 25.4, baseEnduranceSec: 39, levelOffset: 3, wavePhase: 1.5 },
];

/**
 * Picks a fresh AI opponent for Solo 1v1 matches, strictly excluding the previous
 * match's AI rival so every Solo run faces a brand-new opponent.
 */
export function pickNextSoloAiOpponent(
  previousAiId?: string | null,
  rng: () => number = Math.random,
): SoloAiRivalProfile {
  const candidates = previousAiId
    ? SOLO_AI_RIVAL_POOL.filter((p) => p.id !== previousAiId && p.playerName !== previousAiId)
    : SOLO_AI_RIVAL_POOL;
  const pool = candidates.length > 0 ? candidates : SOLO_AI_RIVAL_POOL;
  const clampedRng = Math.max(0, Math.min(0.999999, Number.isFinite(rng()) ? rng() : 0));
  return pool[Math.floor(clampedRng * pool.length)] ?? pool[0];
}

export function isSoloAiMatch(state: SquadMatchState): boolean {
  return state.runners.some((r) => r.isAi === true);
}

export interface SquadMatchState {
  matchId: string | null;
  userTeam: SquadTeamId;
  userSlot: SquadSlot;
  runners: SquadRunner[];
  elapsedSec: number;
  winningTeam: SquadTeamId | null;
}

export interface TeamSummary {
  team: SquadTeamId;
  label: string;
  aliveCount: number;
  totalCount: number;
  eliminatedCount: number;
  totalDistance: number;
  members: SquadRunner[];
}

export const LEVEL_DISTANCE_STEP_KM = 10_000;
export const MAX_RUNNER_LEVEL = 100;

export interface RunnerLevelProgress {
  level: number;
  maxLevel: number;
  isMaxLevel: boolean;
  totalDistanceKm: number;
  currentLevelFloorKm: number;
  nextLevelTargetKm: number;
  distanceIntoLevelKm: number;
  distanceNeededForNextKm: number;
  progressRatio: number;
}

/**
 * Computes distance-based Runner Level (1..100):
 * - Level 1: 0 .. 9,999 km
 * - Level 2: 10,000 .. 19,999 km
 * - Level 3: 20,000 .. 29,999 km
 * ...
 * - Level 100 (MAX): 990,000+ km
 */
export function computeRunnerLevel(totalDistanceKm: number): number {
  const safeDist = Number.isFinite(totalDistanceKm) ? Math.max(0, Math.floor(totalDistanceKm)) : 0;
  return Math.min(MAX_RUNNER_LEVEL, 1 + Math.floor(safeDist / LEVEL_DISTANCE_STEP_KM));
}

export function computeLevelProgress(totalDistanceKm: number): RunnerLevelProgress {
  const safeDist = Number.isFinite(totalDistanceKm) ? Math.max(0, Math.floor(totalDistanceKm)) : 0;
  const level = computeRunnerLevel(safeDist);
  const isMaxLevel = level >= MAX_RUNNER_LEVEL;
  const currentLevelFloorKm = (level - 1) * LEVEL_DISTANCE_STEP_KM;
  const nextLevelTargetKm = isMaxLevel
    ? (MAX_RUNNER_LEVEL - 1) * LEVEL_DISTANCE_STEP_KM
    : level * LEVEL_DISTANCE_STEP_KM;
  const distanceIntoLevelKm = isMaxLevel
    ? LEVEL_DISTANCE_STEP_KM
    : Math.max(0, safeDist - currentLevelFloorKm);
  const distanceNeededForNextKm = isMaxLevel ? 0 : Math.max(0, nextLevelTargetKm - safeDist);
  const progressRatio = isMaxLevel
    ? 1
    : Math.max(0, Math.min(1, distanceIntoLevelKm / LEVEL_DISTANCE_STEP_KM));

  return {
    level,
    maxLevel: MAX_RUNNER_LEVEL,
    isMaxLevel,
    totalDistanceKm: safeDist,
    currentLevelFloorKm,
    nextLevelTargetKm,
    distanceIntoLevelKm,
    distanceNeededForNextKm,
    progressRatio,
  };
}

export function formatCountdownClock(seconds: number): string {
  const clamped = Math.max(0, Math.min(599, Math.ceil(seconds)));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getRunnerRankTitle(distanceMeters: number, bestDistance = 0): string {
  const peak = Math.max(distanceMeters, bestDistance);
  if (peak >= 1000) return 'Rail Legend';
  if (peak >= 600) return 'Apex Vanguard';
  if (peak >= 300) return 'Cyber Striker';
  if (peak >= 120) return 'Neon Sprinter';
  return 'Metro Runner';
}

export function getTeamLabel(team: SquadTeamId): string {
  return team === 'alpha' ? 'PLAYER 1' : 'PLAYER 2';
}

export function getOpponentTeam(team: SquadTeamId): SquadTeamId {
  return team === 'alpha' ? 'bravo' : 'alpha';
}

/**
 * Picks the open 1v1 duel side ('alpha' or 'bravo', always slot 1) when a player joins an online room,
 * ensuring the second player automatically faces Player 1 head-to-head.
 */
export function pickBalancedTeamSlot(
  existingMembers: ReadonlyArray<Pick<RemoteSquadMember, 'uid' | 'team' | 'slot'>>,
  joiningUid: string,
  preferredTeam: SquadTeamId,
  _preferredSlot: SquadSlot = 1,
): { team: SquadTeamId; slot: SquadSlot } {
  const others = existingMembers.filter((m) => m.uid !== joiningUid);
  const alphaTaken = others.some((m) => m.team === 'alpha');
  const bravoTaken = others.some((m) => m.team === 'bravo');

  if (!alphaTaken && !bravoTaken) {
    return { team: preferredTeam, slot: 1 };
  }
  if (!alphaTaken) {
    return { team: 'alpha', slot: 1 };
  }
  if (!bravoTaken) {
    return { team: 'bravo', slot: 1 };
  }

  return { team: preferredTeam, slot: 1 };
}

/**
 * Builds the 1v1 duel roster exclusively from real joined human runners
 * (local player + up to 1 verified online opponent).
 */
export function createSquadRoster(params: {
  matchId?: string | null;
  userUid?: string;
  userTeam: SquadTeamId;
  userSlot: SquadSlot;
  userName: string;
  userAvatar: AvatarStyle;
  userPhotoUrl?: string;
  userAvatarSource?: AvatarSource;
  userEquippedAvatarId?: string;
  userEquippedAvatarFrameId?: string;
  userLevel?: number;
  userBestDistance?: number;
  remoteMembers?: RemoteSquadMember[];
}): SquadMatchState {
  const runners: SquadRunner[] = [];
  const usedRemoteUids = new Set<string>();
  const remoteList = params.remoteMembers ?? [];

  const localUid = params.userUid || 'local_player';
  const localBest = params.userBestDistance ?? 0;
  const localLevel = Math.max(1, params.userLevel ?? 1 + Math.floor(localBest / 350));

  for (const team of ['alpha', 'bravo'] as const) {
    if (team === params.userTeam) {
      runners.push({
        id: localUid,
        team,
        slot: 1,
        playerName: params.userName,
        title: getRunnerRankTitle(0, localBest),
        avatarId: params.userAvatar,
        photoUrl: params.userPhotoUrl ?? '',
        avatarSource: params.userAvatarSource ?? (params.userPhotoUrl ? 'google' : 'preset'),
        equippedAvatarId: params.userEquippedAvatarId,
        equippedAvatarFrameId: params.userEquippedAvatarFrameId,
        level: localLevel,
        badgeLabel: 'READY',
        powerRatio: Math.min(0.96, 0.56 + localLevel * 0.018),
        isHuman: true,
        isLocalPlayer: true,
        distance: 0,
        alive: true,
        eliminatedAtSec: null,
      });
      continue;
    }

    const remoteMatch = remoteList.find(
      (m) => m.team === team && m.uid !== localUid && !usedRemoteUids.has(m.uid),
    );
    if (remoteMatch) {
      usedRemoteUids.add(remoteMatch.uid);
      const derivedLevel = Math.max(1, 1 + Math.floor(Math.max(remoteMatch.distance, 0) / 180));
      runners.push({
        id: remoteMatch.uid,
        team,
        slot: 1,
        playerName: remoteMatch.playerName,
        title: remoteMatch.title || getRunnerRankTitle(remoteMatch.distance),
        avatarId: remoteMatch.avatarId,
        photoUrl: remoteMatch.photoUrl ?? '',
        avatarSource: remoteMatch.avatarSource ?? (remoteMatch.photoUrl ? 'google' : 'preset'),
        equippedAvatarId: remoteMatch.equippedAvatarId,
        equippedAvatarFrameId: remoteMatch.equippedAvatarFrameId,
        level: derivedLevel,
        badgeLabel: 'RIVAL',
        powerRatio: Math.min(0.96, 0.54 + derivedLevel * 0.018),
        isHuman: true,
        isLocalPlayer: false,
        distance: Math.max(0, Math.round(remoteMatch.distance)),
        alive: remoteMatch.alive,
        eliminatedAtSec: remoteMatch.alive ? null : 0,
      });
    }
  }

  return {
    matchId: params.matchId ?? null,
    userTeam: params.userTeam,
    userSlot: 1,
    runners,
    elapsedSec: 0,
    winningTeam: null,
  };
}

/**
 * Builds a Solo 1v1 match roster pitting the local runner head-to-head against
 * a freshly rotated AI opponent (always different from previousAiId).
 */
export function createSoloAiMatchRoster(params: {
  userUid?: string;
  userTeam?: SquadTeamId;
  userName: string;
  userAvatar: AvatarStyle;
  userPhotoUrl?: string;
  userAvatarSource?: AvatarSource;
  userEquippedAvatarId?: string;
  userEquippedAvatarFrameId?: string;
  userLevel?: number;
  userBestDistance?: number;
  previousAiId?: string | null;
  rng?: () => number;
}): { roster: SquadMatchState; aiOpponent: SoloAiRivalProfile } {
  const userTeam: SquadTeamId = params.userTeam ?? 'alpha';
  const oppTeam = getOpponentTeam(userTeam);
  const localUid = params.userUid || 'local_player';
  const localBest = params.userBestDistance ?? 0;
  const localLevel = Math.max(1, params.userLevel ?? 1 + Math.floor(localBest / 350));
  const rng = params.rng ?? Math.random;

  const aiOpponent = pickNextSoloAiOpponent(params.previousAiId, rng);
  const aiLevel = Math.max(1, Math.min(MAX_RUNNER_LEVEL, localLevel + aiOpponent.levelOffset));
  const enduranceJitter = 0.88 + Math.max(0, Math.min(1, rng())) * 0.28;
  const aiTargetCrashSec = Math.round(aiOpponent.baseEnduranceSec * enduranceJitter * 10) / 10;

  const localRunner: SquadRunner = {
    id: localUid,
    team: userTeam,
    slot: 1,
    playerName: params.userName,
    title: getRunnerRankTitle(0, localBest),
    avatarId: params.userAvatar,
    photoUrl: params.userPhotoUrl ?? '',
    avatarSource: params.userAvatarSource ?? (params.userPhotoUrl ? 'google' : 'preset'),
    equippedAvatarId: params.userEquippedAvatarId,
    equippedAvatarFrameId: params.userEquippedAvatarFrameId,
    level: localLevel,
    badgeLabel: 'READY',
    powerRatio: Math.min(0.96, 0.56 + localLevel * 0.018),
    isHuman: true,
    isLocalPlayer: true,
    isAi: false,
    distance: 0,
    alive: true,
    eliminatedAtSec: null,
  };

  const aiRunner: SquadRunner = {
    id: aiOpponent.id,
    team: oppTeam,
    slot: 1,
    playerName: aiOpponent.playerName,
    title: getRunnerRankTitle(0, aiLevel * 120),
    avatarId: aiOpponent.avatarStyle,
    level: aiLevel,
    badgeLabel: 'AI RIVAL',
    powerRatio: Math.min(0.96, 0.56 + aiLevel * 0.018),
    isHuman: false,
    isLocalPlayer: false,
    isAi: true,
    aiCatalogAvatarId: aiOpponent.avatarCatalogId,
    aiFrameId: aiOpponent.frameId,
    aiPaceMps: aiOpponent.basePaceMps,
    aiTargetCrashSec,
    aiWavePhase: aiOpponent.wavePhase,
    distance: 0,
    alive: true,
    eliminatedAtSec: null,
  };

  return {
    aiOpponent,
    roster: {
      matchId: null,
      userTeam,
      userSlot: 1,
      runners: userTeam === 'alpha' ? [localRunner, aiRunner] : [aiRunner, localRunner],
      elapsedSec: 0,
      winningTeam: null,
    },
  };
}

export function resolveEliminationWinner(
  alphaAlive: number,
  bravoAlive: number,
  alphaTotalPlayers: number,
  bravoTotalPlayers: number,
  alphaTotalDist: number,
  bravoTotalDist: number,
  userTeam: SquadTeamId,
): SquadTeamId | null {
  if (alphaTotalPlayers === 0 && bravoTotalPlayers === 0) return null;

  // Solo practice mode (0 real opponents joined): run continues until the active runner crashes
  if (bravoTotalPlayers === 0) {
    return alphaAlive === 0 ? 'bravo' : null;
  }
  if (alphaTotalPlayers === 0) {
    return bravoAlive === 0 ? 'alpha' : null;
  }

  // Real online squad match: first team whose real players are all eliminated loses
  if (alphaAlive > 0 && bravoAlive > 0) return null;
  if (alphaAlive === 0 && bravoAlive > 0) return 'bravo';
  if (bravoAlive === 0 && alphaAlive > 0) return 'alpha';
  if (alphaTotalDist > bravoTotalDist) return 'alpha';
  if (bravoTotalDist > alphaTotalDist) return 'bravo';
  return userTeam;
}

export function stepSquadMatch(
  state: SquadMatchState,
  dt: number,
  localDistance: number,
  localAlive: boolean,
  remoteMembers?: RemoteSquadMember[],
): SquadMatchState {
  if (state.winningTeam) return state;

  const nextElapsed = state.elapsedSec + Math.max(0, dt);
  const remoteByUid = new Map<string, RemoteSquadMember>();
  if (remoteMembers) {
    for (const m of remoteMembers) {
      remoteByUid.set(m.uid, m);
    }
  }

  let alphaAlive = 0;
  let bravoAlive = 0;
  let alphaTotalPlayers = 0;
  let bravoTotalPlayers = 0;
  let alphaTotalDist = 0;
  let bravoTotalDist = 0;

  const nextRunners = state.runners.map((runner) => {
    let distance = runner.distance;
    let alive = runner.alive;
    let eliminatedAtSec = runner.eliminatedAtSec;
    let title = runner.title;
    let playerName = runner.playerName;

    let photoUrl = runner.photoUrl;
    let avatarSource = runner.avatarSource;
    let equippedAvatarId = runner.equippedAvatarId;
    let equippedAvatarFrameId = runner.equippedAvatarFrameId;

    if (runner.isLocalPlayer) {
      distance = Math.max(distance, Math.round(localDistance));
      if (!localAlive && alive) {
        alive = false;
        eliminatedAtSec = nextElapsed;
      } else if (localAlive && !alive) {
        // Emergency hoverboard revive brings local runner back into match!
        alive = true;
        eliminatedAtSec = null;
      }
      title = getRunnerRankTitle(distance);
    } else if (runner.isAi) {
      if (alive) {
        const pace = runner.aiPaceMps ?? 24.5;
        const phase = runner.aiWavePhase ?? 0;
        const speedBoost = 1 + Math.min(0.55, nextElapsed * 0.012);
        const organicWave = 1 + 0.09 * Math.sin(nextElapsed * 0.8 + phase);
        const stepMeters = Math.max(0, dt) * pace * speedBoost * organicWave;
        distance = Math.max(distance, distance + stepMeters);
        title = getRunnerRankTitle(distance);

        const crashAt = runner.aiTargetCrashSec ?? 34;
        if (nextElapsed >= crashAt) {
          alive = false;
          eliminatedAtSec = nextElapsed;
        }
      }
    } else {
      const remote = remoteByUid.get(runner.id);
      if (remote) {
        distance = Math.max(distance, Math.round(remote.distance));
        playerName = remote.playerName || playerName;
        if (remote.photoUrl !== undefined) photoUrl = remote.photoUrl;
        if (remote.avatarSource !== undefined) avatarSource = remote.avatarSource;
        if (remote.equippedAvatarId !== undefined) equippedAvatarId = remote.equippedAvatarId;
        if (remote.equippedAvatarFrameId !== undefined) {
          equippedAvatarFrameId = remote.equippedAvatarFrameId;
        }
        if ((!remote.alive || !remote.ready) && alive) {
          alive = false;
          eliminatedAtSec = nextElapsed;
        } else if (remote.alive && remote.ready && !alive) {
          alive = true;
          eliminatedAtSec = null;
        }
        title = getRunnerRankTitle(distance);
      }
    }

    if (runner.team === 'alpha') {
      alphaTotalPlayers++;
      if (alive) alphaAlive++;
      alphaTotalDist += distance;
    } else {
      bravoTotalPlayers++;
      if (alive) bravoAlive++;
      bravoTotalDist += distance;
    }

    return {
      ...runner,
      playerName,
      photoUrl,
      avatarSource,
      equippedAvatarId,
      equippedAvatarFrameId,
      title,
      distance,
      alive,
      eliminatedAtSec,
    };
  });

  const winningTeam = resolveEliminationWinner(
    alphaAlive,
    bravoAlive,
    alphaTotalPlayers,
    bravoTotalPlayers,
    alphaTotalDist,
    bravoTotalDist,
    state.userTeam,
  );

  return {
    ...state,
    runners: nextRunners,
    elapsedSec: nextElapsed,
    winningTeam,
  };
}

export function computeTeamSummary(runners: SquadRunner[], team: SquadTeamId): TeamSummary {
  const members = runners
    .filter((r) => r.team === team)
    .sort((a, b) => a.slot - b.slot);
  let aliveCount = 0;
  let totalDistance = 0;
  for (const m of members) {
    if (m.alive) aliveCount++;
    totalDistance += Math.round(m.distance);
  }
  return {
    team,
    label: getTeamLabel(team),
    aliveCount,
    totalCount: members.length,
    eliminatedCount: members.length - aliveCount,
    totalDistance,
    members,
  };
}

export interface MatchEndPlayerCard {
  uid?: string;
  playerName: string;
  avatarStyle: AvatarStyle;
  avatarCatalogId?: string;
  frameId?: string;
  photoUrl: string;
  distance: number;
  isLocal: boolean;
  isAi?: boolean;
}

export interface MatchEndSummary {
  outcome: 'victory' | 'defeat';
  isSoloPractice: boolean;
  coinsReward: number;
  leaderboardPoints: number;
  realLocalDistance: number;
  winner: MatchEndPlayerCard | null;
  defeated: MatchEndPlayerCard | null;
}

export function computeMatchEndSummary(params: {
  squadMatch: SquadMatchState;
  distance: number;
  coinsEarned: number;
  localUid?: string;
  localPlayerName: string;
  localAvatarStyle: AvatarStyle;
  localAvatarCatalogId?: string;
  localFrameId?: string;
  localPhotoUrl: string;
}): MatchEndSummary {
  const yourSummary = computeTeamSummary(params.squadMatch.runners, params.squadMatch.userTeam);
  const oppSummary = computeTeamSummary(
    params.squadMatch.runners,
    getOpponentTeam(params.squadMatch.userTeam),
  );
  const isSoloPractice = oppSummary.totalCount === 0;
  const userWon = !isSoloPractice && params.squadMatch.winningTeam === params.squadMatch.userTeam;
  const outcome: 'victory' | 'defeat' = userWon ? 'victory' : 'defeat';

  const yourMember = yourSummary.members[0] ?? null;
  const safeDistance = Math.max(
    0,
    Math.round(params.distance),
    Math.round(yourMember?.distance ?? 0),
  );
  const safeCoinsEarned = Math.max(0, Math.round(params.coinsEarned));
  const coinsReward = safeCoinsEarned + (userWon ? SQUAD_WIN_BONUS_COINS : 0);
  const leaderboardPoints = Math.max(15, Math.round(safeDistance / 8) + (userWon ? 150 : 25));

  const localCard: MatchEndPlayerCard = {
    uid: params.localUid ?? yourMember?.id,
    playerName: params.localPlayerName,
    avatarStyle: params.localAvatarStyle,
    avatarCatalogId: params.localAvatarCatalogId ?? yourMember?.equippedAvatarId,
    frameId: params.localFrameId ?? yourMember?.equippedAvatarFrameId,
    photoUrl: params.localPhotoUrl,
    distance: safeDistance,
    isLocal: true,
    isAi: false,
  };

  const oppMember = oppSummary.members[0] ?? null;
  const oppCard: MatchEndPlayerCard | null = oppMember
    ? {
        uid: oppMember.id,
        playerName: oppMember.playerName,
        avatarStyle: oppMember.avatarId,
        avatarCatalogId: oppMember.equippedAvatarId || oppMember.aiCatalogAvatarId,
        frameId: oppMember.equippedAvatarFrameId || oppMember.aiFrameId,
        photoUrl: oppMember.avatarSource === 'preset' ? '' : (oppMember.photoUrl ?? ''),
        distance: Math.max(0, Math.round(oppMember.distance)),
        isLocal: false,
        isAi: Boolean(oppMember.isAi),
      }
    : null;

  if (isSoloPractice) {
    return {
      outcome: 'defeat',
      isSoloPractice: true,
      coinsReward,
      leaderboardPoints,
      realLocalDistance: safeDistance,
      winner: null,
      defeated: localCard,
    };
  }

  return {
    outcome,
    isSoloPractice: false,
    coinsReward,
    leaderboardPoints,
    realLocalDistance: safeDistance,
    winner: userWon ? localCard : oppCard,
    defeated: userWon ? oppCard : localCard,
  };
}

