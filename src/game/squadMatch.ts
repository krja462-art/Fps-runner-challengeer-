import type { AvatarStyle } from './types';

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
  level: number;
  badgeLabel: string;
  powerRatio: number;
  isHuman: true;
  isLocalPlayer: boolean;
  distance: number;
  alive: boolean;
  eliminatedAtSec: number | null;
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
    } else {
      const remote = remoteByUid.get(runner.id);
      if (remote) {
        distance = Math.max(distance, Math.round(remote.distance));
        playerName = remote.playerName || playerName;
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
  playerName: string;
  avatarStyle: AvatarStyle;
  photoUrl: string;
  distance: number;
  isLocal: boolean;
}

export interface MatchEndSummary {
  outcome: 'victory' | 'defeat';
  isSoloPractice: boolean;
  coinsReward: number;
  leaderboardPoints: number;
  winner: MatchEndPlayerCard | null;
  defeated: MatchEndPlayerCard | null;
}

export function computeMatchEndSummary(params: {
  squadMatch: SquadMatchState;
  distance: number;
  coinsEarned: number;
  localPlayerName: string;
  localAvatarStyle: AvatarStyle;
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

  const safeDistance = Math.max(0, Math.round(params.distance));
  const safeCoinsEarned = Math.max(0, Math.round(params.coinsEarned));
  const coinsReward = safeCoinsEarned + (userWon ? SQUAD_WIN_BONUS_COINS : 0);
  const leaderboardPoints = Math.max(15, Math.round(safeDistance / 8) + (userWon ? 150 : 25));

  const localCard: MatchEndPlayerCard = {
    playerName: params.localPlayerName,
    avatarStyle: params.localAvatarStyle,
    photoUrl: params.localPhotoUrl,
    distance: safeDistance,
    isLocal: true,
  };

  const oppMember = oppSummary.members[0] ?? null;
  const oppCard: MatchEndPlayerCard | null = oppMember
    ? {
        playerName: oppMember.playerName,
        avatarStyle: oppMember.avatarId,
        photoUrl: '',
        distance: Math.max(0, Math.round(oppMember.distance)),
        isLocal: false,
      }
    : null;

  if (isSoloPractice) {
    return {
      outcome: 'defeat',
      isSoloPractice: true,
      coinsReward,
      leaderboardPoints,
      winner: null,
      defeated: localCard,
    };
  }

  return {
    outcome,
    isSoloPractice: false,
    coinsReward,
    leaderboardPoints,
    winner: userWon ? localCard : oppCard,
    defeated: userWon ? oppCard : localCard,
  };
}

