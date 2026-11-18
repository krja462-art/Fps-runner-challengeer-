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
  isHuman: boolean;
  isLocalPlayer: boolean;
  distance: number;
  alive: boolean;
  speedMps: number;
  elimAtDistance: number;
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
  eliminatedCount: number;
  totalDistance: number;
  members: SquadRunner[];
}

const MATCHED_RUNNER_POOL: ReadonlyArray<{
  name: string;
  avatar: AvatarStyle;
  baseSkill: number;
  level: number;
  badgeLabel: string;
}> = [
  { name: 'NOVA_PRIME', avatar: 'human', baseSkill: 0.92, level: 19, badgeLabel: 'CHAMPION' },
  { name: 'BLITZ_404', avatar: 'robot', baseSkill: 0.88, level: 18, badgeLabel: 'CHAMPION' },
  { name: 'KIRA_LUX', avatar: 'human', baseSkill: 0.94, level: 24, badgeLabel: 'LEADER' },
  { name: 'RAVEN_9', avatar: 'human', baseSkill: 0.74, level: 15, badgeLabel: 'STREAK 3x' },
  { name: 'APEX_VEX', avatar: 'robot', baseSkill: 0.95, level: 20, badgeLabel: 'STREAK 3x' },
  { name: 'ZED_STRIKE', avatar: 'robot', baseSkill: 0.83, level: 17, badgeLabel: 'CHAMPION' },
  { name: 'OPPONER_7', avatar: 'human', baseSkill: 0.79, level: 14, badgeLabel: 'CHAMPION' },
  { name: 'KAI_ZERO', avatar: 'human', baseSkill: 0.78, level: 16, badgeLabel: 'STREAK 2x' },
  { name: 'VALKYRIE', avatar: 'human', baseSkill: 0.85, level: 21, badgeLabel: 'CHAMPION' },
  { name: 'VECTOR_7', avatar: 'robot', baseSkill: 0.67, level: 13, badgeLabel: 'STREAK 2x' },
];

function pseudoRandom01(seed: number): number {
  let x = (seed ^ 0x9e3779b9) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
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
  seed?: number;
}): SquadMatchState {
  const seed = params.seed ?? Date.now();
  const runners: SquadRunner[] = [];
  const usedRemoteUids = new Set<string>();
  const remoteList = params.remoteMembers ?? [];

  const localUid = params.userUid || 'local_player';
  const localBest = params.userBestDistance ?? 0;
  const localLevel = Math.max(1, params.userLevel ?? 1 + Math.floor(localBest / 350));

  let poolCursor = Math.abs(Math.floor(seed)) % MATCHED_RUNNER_POOL.length;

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
          badgeLabel: 'STREAK 3x',
          powerRatio: Math.min(0.95, 0.56 + localLevel * 0.018),
          isHuman: true,
          isLocalPlayer: true,
          distance: 0,
          alive: true,
          speedMps: 25,
          elimAtDistance: Number.POSITIVE_INFINITY,
          eliminatedAtSec: null,
        });
        continue;
      }

      const remoteMatch = remoteList.find(
        (m) => m.team === team && m.slot === slot && m.uid !== localUid && !usedRemoteUids.has(m.uid),
      );
      if (remoteMatch) {
        usedRemoteUids.add(remoteMatch.uid);
        const derivedLevel = Math.max(4, 1 + Math.floor(Math.max(remoteMatch.distance, 120) / 180));
        runners.push({
          id: remoteMatch.uid,
          team,
          slot,
          playerName: remoteMatch.playerName,
          title: remoteMatch.title || getRunnerRankTitle(remoteMatch.distance),
          avatarId: remoteMatch.avatarId,
          level: derivedLevel,
          badgeLabel: team !== params.userTeam && slot === 1 ? 'LEADER' : 'ONLINE',
          powerRatio: Math.min(0.95, 0.54 + derivedLevel * 0.018),
          isHuman: true,
          isLocalPlayer: false,
          distance: Math.max(0, Math.round(remoteMatch.distance)),
          alive: remoteMatch.alive,
          speedMps: 26,
          elimAtDistance: Number.POSITIVE_INFINITY,
          eliminatedAtSec: remoteMatch.alive ? null : 0,
        });
        continue;
      }

      const template = MATCHED_RUNNER_POOL[poolCursor % MATCHED_RUNNER_POOL.length];
      poolCursor++;
      const roll = pseudoRandom01(seed + (team === 'alpha' ? 11 : 47) * 31 + slot * 17);
      const speedMps = 23.5 + template.baseSkill * 6.5 + roll * 2.5;
      // Realistic staggered elimination thresholds (roughly 200m to 1350m) so 4v4 battles have dynamic pacing
      const elimAtDistance = Math.round(210 + template.baseSkill * 680 + roll * 440);
      const isOpponentLeader = team !== params.userTeam && slot === 1;

      runners.push({
        id: `online_${team}_${slot}`,
        team,
        slot,
        playerName: template.name,
        title: getRunnerRankTitle(0, Math.round(template.baseSkill * 450)),
        avatarId: template.avatar,
        level: template.level,
        badgeLabel: isOpponentLeader ? 'LEADER' : template.badgeLabel,
        powerRatio: Math.min(0.96, Math.max(0.45, 0.44 + template.baseSkill * 0.48)),
        isHuman: false,
        isLocalPlayer: false,
        distance: 0,
        alive: true,
        speedMps,
        elimAtDistance,
        eliminatedAtSec: null,
      });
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
  alphaTotalDist: number,
  bravoTotalDist: number,
  userTeam: SquadTeamId,
): SquadTeamId | null {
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
  let alphaTotal = 0;
  let bravoTotal = 0;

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
    } else if (runner.isHuman) {
      const remote = remoteByUid.get(runner.id);
      if (remote) {
        distance = Math.max(distance, Math.round(remote.distance));
        playerName = remote.playerName || playerName;
        if (!remote.alive && alive) {
          alive = false;
          eliminatedAtSec = nextElapsed;
        } else if (remote.alive && !alive) {
          alive = true;
          eliminatedAtSec = null;
        }
        title = getRunnerRankTitle(distance);
      }
    } else {
      // Matched online cyber runner simulation
      if (alive) {
        const accelFactor = 1 + Math.min(0.45, nextElapsed * 0.012);
        distance += runner.speedMps * accelFactor * dt;
        title = getRunnerRankTitle(distance);
        if (distance >= runner.elimAtDistance) {
          distance = runner.elimAtDistance;
          alive = false;
          eliminatedAtSec = nextElapsed;
        }
      }
    }

    if (runner.team === 'alpha') {
      if (alive) alphaAlive++;
      alphaTotal += distance;
    } else {
      if (alive) bravoAlive++;
      bravoTotal += distance;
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
    alphaTotal,
    bravoTotal,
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
    eliminatedCount: members.length - aliveCount,
    totalDistance,
    members,
  };
}
