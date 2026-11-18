import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeRunnerLevel,
  computeTeamSummary,
  createSquadRoster,
  formatCountdownClock,
  getRunnerRankTitle,
  pickBalancedTeamSlot,
  resolveEliminationWinner,
  stepSquadMatch,
  type RemoteSquadMember,
} from './squadMatch';

test('getRunnerRankTitle scales progressively with distance', () => {
  assert.equal(getRunnerRankTitle(0), 'Metro Runner');
  assert.equal(getRunnerRankTitle(150), 'Neon Sprinter');
  assert.equal(getRunnerRankTitle(340), 'Cyber Striker');
  assert.equal(getRunnerRankTitle(680), 'Apex Vanguard');
  assert.equal(getRunnerRankTitle(1100), 'Rail Legend');
});

test('computeRunnerLevel and formatCountdownClock format lobby & matchmaking HUD values cleanly', () => {
  assert.equal(computeRunnerLevel(1, 1, 1, 0), 1);
  assert.equal(computeRunnerLevel(3, 2, 2, 750), 7);
  assert.equal(formatCountdownClock(5), '00:05');
  assert.equal(formatCountdownClock(0.2), '00:01');
  assert.equal(formatCountdownClock(0), '00:00');
  assert.equal(formatCountdownClock(75), '01:15');
});

test('createSquadRoster populates exclusively real human runners with zero AI bots', () => {
  const remoteMembers: RemoteSquadMember[] = [
    {
      memberId: 'u2',
      uid: 'u2',
      team: 'alpha',
      slot: 1,
      playerName: 'ACE_ALLY',
      title: 'Cyber Striker',
      avatarId: 'robot',
      distance: 10,
      alive: true,
      ready: true,
    },
    {
      memberId: 'u3',
      uid: 'u3',
      team: 'bravo',
      slot: 1,
      playerName: 'RIVAL_99',
      title: 'Apex Vanguard',
      avatarId: 'human',
      distance: 25,
      alive: true,
      ready: true,
    },
  ];

  const match = createSquadRoster({
    matchId: 'room_1',
    userUid: 'u1',
    userTeam: 'alpha',
    userSlot: 2,
    userName: 'KARTIK',
    userAvatar: 'human',
    userLevel: 12,
    userBestDistance: 450,
    remoteMembers,
  });

  // Strictly 3 real runners total — zero fake/bot backfill in unoccupied slots
  assert.equal(match.runners.length, 3);
  assert.equal(
    match.runners.every((r) => r.isHuman === true),
    true,
  );

  const alpha = computeTeamSummary(match.runners, 'alpha');
  const bravo = computeTeamSummary(match.runners, 'bravo');

  assert.equal(alpha.totalCount, 2);
  assert.equal(bravo.totalCount, 1);
  assert.deepEqual(
    alpha.members.map((m) => m.slot),
    [1, 2],
  );
  assert.deepEqual(
    bravo.members.map((m) => m.slot),
    [1],
  );

  const local = alpha.members.find((m) => m.slot === 2)!;
  assert.equal(local.isLocalPlayer, true);
  assert.equal(local.playerName, 'KARTIK');
  assert.equal(local.title, 'Cyber Striker');
  assert.equal(local.level, 12);

  const rival = bravo.members.find((m) => m.slot === 1)!;
  assert.equal(rival.isHuman, true);
  assert.equal(rival.playerName, 'RIVAL_99');
  assert.equal(rival.badgeLabel, 'LEADER');
});

test('pickBalancedTeamSlot balances real online players across Alpha and Bravo', () => {
  const firstJoin = pickBalancedTeamSlot([], 'u1', 'alpha', 1);
  assert.deepEqual(firstJoin, { team: 'alpha', slot: 1 });

  const secondJoin = pickBalancedTeamSlot(
    [{ uid: 'u1', team: 'alpha', slot: 1 }],
    'u2',
    'alpha',
    1,
  );
  assert.deepEqual(secondJoin, { team: 'bravo', slot: 1 });

  const thirdJoin = pickBalancedTeamSlot(
    [
      { uid: 'u1', team: 'alpha', slot: 1 },
      { uid: 'u2', team: 'bravo', slot: 1 },
    ],
    'u3',
    'alpha',
    1,
  );
  assert.deepEqual(thirdJoin, { team: 'alpha', slot: 2 });
});

test('real online squad match ends when first real team loses all runners, and solo run waits for local crash', () => {
  // Real PvP outcomes
  assert.equal(resolveEliminationWinner(0, 2, 2, 2, 1200, 1400, 'alpha'), 'bravo');
  assert.equal(resolveEliminationWinner(1, 0, 2, 2, 1500, 1100, 'alpha'), 'alpha');
  assert.equal(resolveEliminationWinner(1, 1, 2, 2, 500, 500, 'alpha'), null);

  // Solo practice with 0 opponents must NOT instant-win at start
  assert.equal(resolveEliminationWinner(1, 0, 1, 0, 100, 0, 'alpha'), null);
  assert.equal(resolveEliminationWinner(0, 0, 1, 0, 240, 0, 'alpha'), 'bravo');

  const remoteOpponent: RemoteSquadMember = {
    memberId: 'opp_1',
    uid: 'opp_1',
    team: 'bravo',
    slot: 1,
    playerName: 'REAL_OPPONENT',
    title: 'Neon Sprinter',
    avatarId: 'robot',
    distance: 40,
    alive: true,
    ready: true,
  };

  let state = createSquadRoster({
    matchId: 'live_room',
    userUid: 'u_hero',
    userTeam: 'alpha',
    userSlot: 1,
    userName: 'HERO',
    userAvatar: 'human',
    remoteMembers: [remoteOpponent],
  });

  // Both alive -> match continues
  state = stepSquadMatch(state, 0.2, 85, true, [
    { ...remoteOpponent, distance: 78, alive: true },
  ]);
  assert.equal(state.winningTeam, null);

  // Real opponent crashes first -> local player's Alpha team wins!
  state = stepSquadMatch(state, 0.2, 120, true, [
    { ...remoteOpponent, distance: 92, alive: false },
  ]);
  assert.equal(state.winningTeam, 'alpha');

  // Conversely if local player crashes while real opponent survives -> Bravo wins
  let loseState = createSquadRoster({
    matchId: 'live_room_2',
    userUid: 'u_hero',
    userTeam: 'alpha',
    userSlot: 1,
    userName: 'HERO',
    userAvatar: 'human',
    remoteMembers: [remoteOpponent],
  });
  loseState = stepSquadMatch(loseState, 0.2, 65, false, [
    { ...remoteOpponent, distance: 110, alive: true },
  ]);
  assert.equal(loseState.winningTeam, 'bravo');
});
