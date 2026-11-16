import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeTeamSummary,
  createSquadRoster,
  getRunnerRankTitle,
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

test('createSquadRoster populates exact 4v4 slots (1-4 Alpha vs 1-4 Bravo) with user and remote humans', () => {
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
      slot: 3,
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
    userBestDistance: 450,
    remoteMembers,
    seed: 101,
  });

  const alpha = computeTeamSummary(match.runners, 'alpha');
  const bravo = computeTeamSummary(match.runners, 'bravo');

  assert.equal(alpha.members.length, 4);
  assert.equal(bravo.members.length, 4);
  assert.deepEqual(
    alpha.members.map((m) => m.slot),
    [1, 2, 3, 4],
  );
  assert.deepEqual(
    bravo.members.map((m) => m.slot),
    [1, 2, 3, 4],
  );

  const local = alpha.members.find((m) => m.slot === 2)!;
  assert.equal(local.isLocalPlayer, true);
  assert.equal(local.playerName, 'KARTIK');
  assert.equal(local.title, 'Cyber Striker');

  const ally = alpha.members.find((m) => m.slot === 1)!;
  assert.equal(ally.isHuman, true);
  assert.equal(ally.playerName, 'ACE_ALLY');

  const rival = bravo.members.find((m) => m.slot === 3)!;
  assert.equal(rival.isHuman, true);
  assert.equal(rival.playerName, 'RIVAL_99');
});

test('first team to lose all 4 runners loses and surviving team wins', () => {
  assert.equal(resolveEliminationWinner(0, 2, 1200, 1400, 'alpha'), 'bravo');
  assert.equal(resolveEliminationWinner(1, 0, 1500, 1100, 'alpha'), 'alpha');
  assert.equal(resolveEliminationWinner(2, 2, 500, 500, 'alpha'), null);

  let state = createSquadRoster({
    userTeam: 'alpha',
    userSlot: 1,
    userName: 'HERO',
    userAvatar: 'robot',
    seed: 42,
  });

  // Force all 4 Bravo runners close to their elimination distances while Alpha stays alive
  state = {
    ...state,
    runners: state.runners.map((r) =>
      r.team === 'bravo' ? { ...r, elimAtDistance: 40, speedMps: 40 } : { ...r, elimAtDistance: 5000 },
    ),
  };

  // Step 1.5s while local player is still running alive
  state = stepSquadMatch(state, 1.5, 65, true);
  assert.equal(state.winningTeam, 'alpha');

  // Conversely if Alpha loses all 4 first (local crashes + bots eliminated), Bravo wins
  let loseState = createSquadRoster({
    userTeam: 'alpha',
    userSlot: 1,
    userName: 'HERO',
    userAvatar: 'robot',
    seed: 99,
  });
  loseState = {
    ...loseState,
    runners: loseState.runners.map((r) =>
      r.team === 'alpha' && !r.isLocalPlayer
        ? { ...r, elimAtDistance: 10, speedMps: 50 }
        : { ...r, elimAtDistance: 9000 },
    ),
  };
  loseState = stepSquadMatch(loseState, 1.0, 45, false);
  assert.equal(loseState.winningTeam, 'bravo');
});
