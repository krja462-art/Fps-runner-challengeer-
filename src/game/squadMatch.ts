import type { AvatarStyle } from './types';

export type SquadTeamId = 'alpha' | 'bravo';
export type SquadSlot = 1 | 2 | 3 | 4;

export const SQUAD_SLOTS: readonly SquadSlot[] = [1, 2, 3, 4];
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

export function computeRunnerLevel(
  magnetLevel: number,
  multiplierLevel: number,
  hoverboardLevel: number,
  bestDistance: number,
): number {
  return (
    1 +
    Math.max(0, magnetLevel - 1) +
    Math.max(0, multiplierLevel - 1) +
    Math.max(0, hoverboardLevel - 1) +
    Math.floor(Math.max(0, bestDistance) / 350)
  );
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
  return team === 'alpha' ? 'TEAM ALPHA' : 'TEAM BRAVO';
}

export function getOpponentTeam(team: SquadTeamId): SquadTeamId {
  return team === 'alpha' ? 'bravo' : 'alpha';
}

/**
 * Picks a balanced (team, slot) when a real player joins an open online room,
 * ensuring the first opponent automatically faces Team Alpha from Team Bravo.
 */
export function pickBalancedTeamSlot(
  existingMembers: ReadonlyArray<Pick<RemoteSquadMember, 'uid' | 'team' | 'slot'>>,
  joiningUid: string,
  preferredTeam: SquadTeamId,
  preferredSlot: SquadSlot,
): { team: SquadTeamId; slot: SquadSlot } {
  const others = existingMembers.filter((m) => m.uid !== joiningUid);
  const taken = new Set(others.map((m) => `${m.team}_${m.slot}`));
  const alphaCount = others.filter((m) => m.team === 'alpha').length;
  const bravoCount = others.filter((m) => m.team === 'bravo').length;

  let targetTeam: SquadTeamId = preferredTeam;
  if (alphaCount !== bravoCount) {
    targetTeam = alphaCount < bravoCount ? 'alpha' : 'bravo';
  }

  if (!taken.has(`${targetTeam}_${preferredSlot}`)) {
    return { team: targetTeam, slot: preferredSlot };
  }

  const openTargetSlot = SQUAD_SLOTS.find((s) => !taken.has(`${targetTeam}_${s}`));
  if (openTargetSlot) {
    return { team: targetTeam, slot: openTargetSlot };
  }

  const fallbackTeam = getOpponentTeam(targetTeam);
  const openFallbackSlot = SQUAD_SLOTS.find((s) => !taken.has(`${fallbackTeam}_${s}`));
  if (openFallbackSlot) {
    return { team: fallbackTeam, slot: openFallbackSlot };
  }

  return { team: preferredTeam, slot: preferredSlot };
}

/**
 * Builds the 4v4 squad roster exclusively from real joined human runners
 * (local player + verified online Firestore members). Zero AI bots.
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
    for (const slot of SQUAD_SLOTS) {
      if (team === params.userTeam && slot === params.userSlot) {
        runners.push({
          id: localUid,
          team,
          slot,
          playerName: params.userName,
          title: getRunnerRankTitle(0, localBest),
          avatarId: params.userAvatar,
          level: localLevel,
          badgeLabel: slot === 1 ? 'CAPTAIN' : 'READY',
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
        (m) => m.team === team && m.slot === slot && m.uid !== localUid && !usedRemoteUids.has(m.uid),
      );
      if (remoteMatch) {
        usedRemoteUids.add(remoteMatch.uid);
        const derivedLevel = Math.max(1, 1 + Math.floor(Math.max(remoteMatch.distance, 0) / 180));
        runners.push({
          id: remoteMatch.uid,
          team,
          slot,
          playerName: remoteMatch.playerName,
          title: remoteMatch.title || getRunnerRankTitle(remoteMatch.distance),
          avatarId: remoteMatch.avatarId,
          level: derivedLevel,
          badgeLabel: team !== params.userTeam && slot === 1 ? 'LEADER' : 'ONLINE',
          powerRatio: Math.min(0.96, 0.54 + derivedLevel * 0.018),
          isHuman: true,
          isLocalPlayer: false,
          distance: Math.max(0, Math.round(remoteMatch.distance)),
          alive: remoteMatch.alive,
          eliminatedAtSec: remoteMatch.alive ? null : 0,
        });
      }
    }
  }

  return {
    matchId: params.matchId ?? null,
    userTeam: params.userTeam,
    userSlot: params.userSlot,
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
