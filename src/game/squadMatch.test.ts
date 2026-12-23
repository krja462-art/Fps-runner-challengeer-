import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeLevelProgress,
  computeMatchEndSummary,
  computeRunnerLevel,
  computeTeamSummary,
  createSquadRoster,
  formatCountdownClock,
  getRunnerRankTitle,
  LEVEL_DISTANCE_STEP_KM,
  MAX_RUNNER_LEVEL,
  pickBalancedTeamSlot,
  resolveEliminationWinner,
  SQUAD_WIN_BONUS_COINS,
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

test('computeRunnerLevel and computeLevelProgress advance every 10,000 KM up to Level 100', () => {
  assert.equal(LEVEL_DISTANCE_STEP_KM, 10_000);
  assert.equal(MAX_RUNNER_LEVEL, 100);

  assert.equal(computeRunnerLevel(0), 1);
  assert.equal(computeRunnerLevel(9_999), 1);
  assert.equal(computeRunnerLevel(10_000), 2);
  assert.equal(computeRunnerLevel(19_999), 2);
  assert.equal(computeRunnerLevel(20_000), 3);
  assert.equal(computeRunnerLevel(30_000), 4);
  assert.equal(computeRunnerLevel(989_999), 99);
  assert.equal(computeRunnerLevel(990_000), 100);
  assert.equal(computeRunnerLevel(1_500_000), 100);

  const midL2 = computeLevelProgress(14_500);
  assert.equal(midL2.level, 2);
  assert.equal(midL2.distanceIntoLevelKm, 4_500);
  assert.equal(midL2.nextLevelTargetKm, 20_000);
  assert.equal(midL2.distanceNeededForNextKm, 5_500);
  assert.ok(Math.abs(midL2.progressRatio - 0.45) < 0.001);
  assert.equal(midL2.isMaxLevel, false);

  const maxed = computeLevelProgress(1_100_000);
  assert.equal(maxed.level, 100);
  assert.equal(maxed.progressRatio, 1);
  assert.equal(maxed.distanceNeededForNextKm, 0);
  assert.equal(maxed.isMaxLevel, true);

  assert.equal(formatCountdownClock(5), '00:05');
  assert.equal(formatCountdownClock(0.2), '00:01');
  assert.equal(formatCountdownClock(0), '00:00');
  assert.equal(formatCountdownClock(75), '01:15');
});

test('createSquadRoster enforces strict 1v1 head-to-head runners (max 1 per side)', () => {
  const remoteMembers: RemoteSquadMember[] = [
    {
      memberId: 'u2',
      uid: 'u2',
      team: 'alpha',
      slot: 1,
      playerName: 'EXTRA_ALPHA',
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
    matchId: 'duel_1',
    userUid: 'u1',
    userTeam: 'alpha',
    userSlot: 1,
    userName: 'KARTIK',
    userAvatar: 'human',
    userLevel: 12,
    userBestDistance: 450,
    remoteMembers,
  });

  // Strictly 1v1: local player on alpha + 1 real rival on bravo = 2 total
  assert.equal(match.runners.length, 2);
  assert.equal(
    match.runners.every((r) => r.isHuman === true),
    true,
  );

  const alpha = computeTeamSummary(match.runners, 'alpha');
  const bravo = computeTeamSummary(match.runners, 'bravo');

  assert.equal(alpha.totalCount, 1);
  assert.equal(bravo.totalCount, 1);
  assert.deepEqual(
    alpha.members.map((m) => m.slot),
    [1],
  );
  assert.deepEqual(
    bravo.members.map((m) => m.slot),
    [1],
  );

  const local = alpha.members[0]!;
  assert.equal(local.isLocalPlayer, true);
  assert.equal(local.playerName, 'KARTIK');
  assert.equal(local.title, 'Cyber Striker');
  assert.equal(local.level, 12);

  const rival = bravo.members[0]!;
  assert.equal(rival.isHuman, true);
  assert.equal(rival.playerName, 'RIVAL_99');
  assert.equal(rival.badgeLabel, 'RIVAL');
});

test('pickBalancedTeamSlot pairs 1v1 players on opposite sides (slot 1)', () => {
  const firstJoin = pickBalancedTeamSlot([], 'u1', 'alpha', 1);
  assert.deepEqual(firstJoin, { team: 'alpha', slot: 1 });

  const secondJoin = pickBalancedTeamSlot(
    [{ uid: 'u1', team: 'alpha', slot: 1 }],
    'u2',
    'alpha',
    1,
  );
  assert.deepEqual(secondJoin, { team: 'bravo', slot: 1 });
});

test('1v1 duel ends when either runner crashes first, and solo practice waits for local crash', () => {
  // Real 1v1 outcomes
  assert.equal(resolveEliminationWinner(0, 1, 1, 1, 1200, 1400, 'alpha'), 'bravo');
  assert.equal(resolveEliminationWinner(1, 0, 1, 1, 1500, 1100, 'alpha'), 'alpha');
  assert.equal(resolveEliminationWinner(1, 1, 1, 1, 500, 500, 'alpha'), null);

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
    matchId: 'live_duel',
    userUid: 'u_hero',
    userTeam: 'alpha',
    userSlot: 1,
    userName: 'HERO',
    userAvatar: 'human',
    remoteMembers: [remoteOpponent],
  });

  // Both alive -> 1v1 continues
  state = stepSquadMatch(state, 0.2, 85, true, [
    { ...remoteOpponent, distance: 78, alive: true },
  ]);
  assert.equal(state.winningTeam, null);

  // Rival crashes first -> local player wins 1v1!
  state = stepSquadMatch(state, 0.2, 120, true, [
    { ...remoteOpponent, distance: 92, alive: false },
  ]);
  assert.equal(state.winningTeam, 'alpha');

  // Local player crashes while rival survives -> rival wins 1v1
  let loseState = createSquadRoster({
    matchId: 'live_duel_2',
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

test('computeMatchEndSummary resolves 1v1 Victory, 1v1 Defeat, leaderboard points, and winner/defeated cards cleanly', () => {
  const remoteOpponent: RemoteSquadMember = {
    memberId: 'opp_9',
    uid: 'opp_9',
    team: 'bravo',
    slot: 1,
    playerName: 'BLITZ_404',
    title: 'Apex Vanguard',
    avatarId: 'robot',
    distance: 1310,
    alive: false,
    ready: true,
  };

  let winMatch = createSquadRoster({
    matchId: 'm_win',
    userUid: 'u_me',
    userTeam: 'alpha',
    userSlot: 1,
    userName: 'KARTIK',
    userAvatar: 'human',
    remoteMembers: [remoteOpponent],
  });
  winMatch = stepSquadMatch(winMatch, 0.2, 1850, true, [remoteOpponent]);

  const winSummary = computeMatchEndSummary({
    squadMatch: winMatch,
    distance: 1850,
    coinsEarned: 120,
    localPlayerName: 'KARTIK',
    localAvatarStyle: 'human',
    localPhotoUrl: '',
  });
  assert.equal(winSummary.outcome, 'victory');
  assert.equal(winSummary.isSoloPractice, false);
  assert.equal(winSummary.coinsReward, 120 + SQUAD_WIN_BONUS_COINS);
  assert.ok(winSummary.leaderboardPoints > 150);
  assert.equal(winSummary.winner?.playerName, 'KARTIK');
  assert.equal(winSummary.winner?.isLocal, true);
  assert.equal(winSummary.defeated?.playerName, 'BLITZ_404');
  assert.equal(winSummary.defeated?.isLocal, false);

  let loseMatch = createSquadRoster({
    matchId: 'm_lose',
    userUid: 'u_me',
    userTeam: 'alpha',
    userSlot: 1,
    userName: 'KARTIK',
    userAvatar: 'human',
    remoteMembers: [{ ...remoteOpponent, alive: true }],
  });
  loseMatch = stepSquadMatch(loseMatch, 0.2, 920, false, [{ ...remoteOpponent, alive: true }]);

  const loseSummary = computeMatchEndSummary({
    squadMatch: loseMatch,
    distance: 920,
    coinsEarned: 45,
    localPlayerName: 'KARTIK',
    localAvatarStyle: 'human',
    localPhotoUrl: '',
  });
  assert.equal(loseSummary.outcome, 'defeat');
  assert.equal(loseSummary.coinsReward, 45);
  assert.equal(loseSummary.winner?.playerName, 'BLITZ_404');
  assert.equal(loseSummary.defeated?.playerName, 'KARTIK');
  assert.equal(loseSummary.defeated?.isLocal, true);

  // Solo practice with zero opponents must not fabricate a fake winner
  const soloMatch = createSquadRoster({
    matchId: 'm_solo',
    userUid: 'u_me',
    userTeam: 'alpha',
    userSlot: 1,
    userName: 'KARTIK',
    userAvatar: 'human',
    remoteMembers: [],
  });
  const soloSummary = computeMatchEndSummary({
    squadMatch: soloMatch,
    distance: 400,
    coinsEarned: 30,
    localPlayerName: 'KARTIK',
    localAvatarStyle: 'human',
    localPhotoUrl: '',
  });
  assert.equal(soloSummary.outcome, 'defeat');
  assert.equal(soloSummary.isSoloPractice, true);
  assert.equal(soloSummary.winner, null);
  assert.equal(soloSummary.defeated?.playerName, 'KARTIK');
});

test('Solo vs AI match always rotates to a different AI opponent and simulates live 1v1 victory/defeat', async () => {
  const {
    createSoloAiMatchRoster,
    isSoloAiMatch,
    pickNextSoloAiOpponent,
    SOLO_AI_RIVAL_POOL,
  } = await import('./squadMatch');

  assert.ok(SOLO_AI_RIVAL_POOL.length >= 12);

  // Even with a constant RNG that always returns 0, consecutive Solo runs MUST never repeat the same AI rival
  let prevId: string | null = null;
  const seen = new Set<string>();
  for (let i = 0; i < 20; i++) {
    const next = pickNextSoloAiOpponent(prevId, () => (i * 0.37) % 1);
    assert.notEqual(next.id, prevId, `Solo AI opponent repeated on iteration ${i}`);
    prevId = next.id;
    seen.add(next.id);
  }
  assert.ok(seen.size >= 4, 'Solo AI opponent rotation should cycle across multiple unique rivals');

  // Create a Solo vs AI match and advance time until AI crashes -> player wins 1v1!
  const firstRun = createSoloAiMatchRoster({
    userUid: 'u_solo',
    userName: 'KARTIK',
    userAvatar: 'human',
    userLevel: 5,
    previousAiId: null,
    rng: () => 0.25,
  });
  assert.equal(isSoloAiMatch(firstRun.roster), true);
  assert.equal(firstRun.roster.runners.length, 2);

  const secondRun = createSoloAiMatchRoster({
    userUid: 'u_solo',
    userName: 'KARTIK',
    userAvatar: 'human',
    userLevel: 5,
    previousAiId: firstRun.aiOpponent.id,
    rng: () => 0.25,
  });
  assert.notEqual(
    secondRun.aiOpponent.id,
    firstRun.aiOpponent.id,
    'next Solo match must switch to a brand-new AI opponent',
  );

  let state = firstRun.roster;
  for (let i = 0; i < 250 && state.winningTeam === null; i++) {
    state = stepSquadMatch(state, 0.2, (i + 1) * 5.2, true);
  }
  const aiRunner = state.runners.find((r) => r.isAi)!;
  assert.ok(aiRunner.distance > 200, 'AI opponent should sprint forward dynamically during match');
  assert.equal(aiRunner.alive, false, 'AI opponent should eventually crash so player can win');
  assert.equal(state.winningTeam, 'alpha', 'surviving local player wins 1v1 against Solo AI rival');
});

test('createSquadRoster, stepSquadMatch, and computeMatchEndSummary preserve real Google photoUrl and equipped avatar/frame IDs', () => {
  const remoteGoogleRival: RemoteSquadMember = {
    memberId: 'u_rival_real',
    uid: 'u_rival_real',
    team: 'bravo',
    slot: 1,
    playerName: 'AARAV_PRO',
    title: 'Apex Vanguard',
    avatarId: 'human',
    photoUrl: 'https://lh3.googleusercontent.com/a/rival-photo=s256-c',
    avatarSource: 'google',
    equippedAvatarId: 'cyber_samurai',
    equippedAvatarFrameId: 'frame_obsidian_gold',
    distance: 20,
    alive: true,
    ready: true,
  };

  let roster = createSquadRoster({
    matchId: 'duel_avatar_sync',
    userUid: 'u_local_real',
    userTeam: 'alpha',
    userSlot: 1,
    userName: 'KARTIK',
    userAvatar: 'robot',
    userPhotoUrl: 'https://lh3.googleusercontent.com/a/local-photo=s256-c',
    userAvatarSource: 'google',
    userEquippedAvatarId: 'nova_vanguard',
    userEquippedAvatarFrameId: 'frame_cyber_wings',
    userLevel: 8,
    userBestDistance: 640,
    remoteMembers: [remoteGoogleRival],
  });

  const localRunner = roster.runners.find((r) => r.isLocalPlayer)!;
  const rivalRunner = roster.runners.find((r) => !r.isLocalPlayer)!;

  assert.equal(localRunner.photoUrl, 'https://lh3.googleusercontent.com/a/local-photo=s256-c');
  assert.equal(localRunner.avatarSource, 'google');
  assert.equal(localRunner.equippedAvatarId, 'nova_vanguard');
  assert.equal(localRunner.equippedAvatarFrameId, 'frame_cyber_wings');

  assert.equal(rivalRunner.photoUrl, 'https://lh3.googleusercontent.com/a/rival-photo=s256-c');
  assert.equal(rivalRunner.avatarSource, 'google');
  assert.equal(rivalRunner.equippedAvatarId, 'cyber_samurai');
  assert.equal(rivalRunner.equippedAvatarFrameId, 'frame_obsidian_gold');

  // Verify live update if remote rival equips a new frame/avatar mid-sync and loses
  roster = stepSquadMatch(roster, 0.2, 500, true, [
    {
      ...remoteGoogleRival,
      equippedAvatarFrameId: 'frame_dragon_scale',
      distance: 420,
      alive: false,
    },
  ]);

  const summary = computeMatchEndSummary({
    squadMatch: roster,
    distance: 500,
    coinsEarned: 80,
    localPlayerName: 'KARTIK',
    localAvatarStyle: 'robot',
    localPhotoUrl: 'https://lh3.googleusercontent.com/a/local-photo=s256-c',
  });

  assert.equal(summary.outcome, 'victory');
  assert.equal(summary.defeated?.photoUrl, 'https://lh3.googleusercontent.com/a/rival-photo=s256-c');
  assert.equal(summary.defeated?.avatarCatalogId, 'cyber_samurai');
  assert.equal(summary.defeated?.frameId, 'frame_dragon_scale');
});

test('computeMatchEndSummary reconciles realLocalDistance between stats and live roster member', () => {
  const remoteRival: RemoteSquadMember = {
    memberId: 'u_rival_dist',
    uid: 'u_rival_dist',
    team: 'bravo',
    slot: 1,
    playerName: 'RIVAL_X',
    title: 'Neon Runner',
    avatarId: 'robot',
    photoUrl: '',
    distance: 420,
    alive: false,
    ready: true,
  };

  let roster = createSquadRoster({
    matchId: 'm_real_dist',
    userUid: 'u_me_dist',
    userTeam: 'alpha',
    userSlot: 1,
    userName: 'KARTIK',
    userAvatar: 'human',
    remoteMembers: [remoteRival],
  });
  roster = stepSquadMatch(roster, 0.2, 685, true, [remoteRival]);

  const summary = computeMatchEndSummary({
    squadMatch: roster,
    distance: 0, // simulate stale 0 distance passed from old snapshot
    coinsEarned: 50,
    localPlayerName: 'KARTIK',
    localAvatarStyle: 'human',
    localPhotoUrl: '',
    localUid: 'u_me_dist',
  });
  assert.equal(summary.realLocalDistance, 685);
  assert.equal(summary.winner?.distance, 685);
  assert.equal(summary.defeated?.uid, 'u_rival_dist');
});

test('friend invite 1v1 duel awards Victory to surviving host or guest when opponent loses', async () => {
  const { buildDuelRosterFromInviteRoom } = await import('./inviteRooms');
  const { createDefaultSaveData } = await import('./economy');
  const defaults = createDefaultSaveData();

  const room = {
    roomCode: 'RGM777',
    matchId: 'duel_inv_abc123',
    status: 'ready' as const,
    hostUid: 'uid_host',
    hostName: 'HOST_PRO',
    hostLevel: 5,
    hostAvatarId: 'human' as const,
    hostPhotoUrl: '',
    guestUid: 'uid_guest',
    guestName: 'GUEST_ACE',
    guestLevel: 4,
    guestAvatarId: 'robot' as const,
    guestPhotoUrl: '',
    createdAtMs: 1000,
    updatedAtMs: 2000,
  };

  // Scenario 1: Host loses -> Guest must see Victory
  let guestRoster = buildDuelRosterFromInviteRoom(room, 'uid_guest', defaults);
  assert.equal(guestRoster.matchId, 'duel_inv_abc123');
  assert.equal(guestRoster.userTeam, 'bravo');
  guestRoster = stepSquadMatch(guestRoster, 0.32, 410, true, [
    {
      memberId: 'uid_host',
      uid: 'uid_host',
      team: 'alpha',
      slot: 1,
      playerName: 'HOST_PRO',
      title: 'LVL 5 HOST',
      avatarId: 'human',
      distance: 290,
      alive: false,
      ready: true,
    },
  ]);
  assert.equal(guestRoster.winningTeam, 'bravo');
  const guestSummary = computeMatchEndSummary({
    squadMatch: guestRoster,
    distance: 410,
    coinsEarned: 40,
    localPlayerName: 'GUEST_ACE',
    localAvatarStyle: 'robot',
    localPhotoUrl: '',
    localUid: 'uid_guest',
  });
  assert.equal(guestSummary.outcome, 'victory');
  assert.equal(guestSummary.winner?.uid, 'uid_guest');
  assert.equal(guestSummary.defeated?.uid, 'uid_host');

  // Scenario 2: Guest loses -> Host must see Victory
  let hostRoster = buildDuelRosterFromInviteRoom(room, 'uid_host', defaults);
  assert.equal(hostRoster.userTeam, 'alpha');
  hostRoster = stepSquadMatch(hostRoster, 0.32, 520, true, [
    {
      memberId: 'uid_guest',
      uid: 'uid_guest',
      team: 'bravo',
      slot: 1,
      playerName: 'GUEST_ACE',
      title: 'LVL 4 RIVAL',
      avatarId: 'robot',
      distance: 310,
      alive: false,
      ready: true,
    },
  ]);
  assert.equal(hostRoster.winningTeam, 'alpha');
  const hostSummary = computeMatchEndSummary({
    squadMatch: hostRoster,
    distance: 520,
    coinsEarned: 55,
    localPlayerName: 'HOST_PRO',
    localAvatarStyle: 'human',
    localPhotoUrl: '',
    localUid: 'uid_host',
  });
  assert.equal(hostSummary.outcome, 'victory');
  assert.equal(hostSummary.winner?.uid, 'uid_host');
  assert.equal(hostSummary.defeated?.uid, 'uid_guest');
});
