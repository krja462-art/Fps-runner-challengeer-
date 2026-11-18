import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { GameHUD } from './components/GameHUD';
import { GameOverModal } from './components/GameOverModal';
import { IntroSplashScreen } from './components/IntroSplashScreen';
import { ExitConfirmModal, PauseModal } from './components/PauseModal';
import { ShopModal } from './components/ShopModal';
import { SplashScreen } from './components/SplashScreen';
import { SquadMatchModal } from './components/SquadMatchModal';
import { TitleScreen } from './components/TitleScreen';
import {
  auth,
  ensureRunnerProfile,
  finalizeSquadMatchInFirestore,
  findOrJoinOpenSquadRoom,
  sendLobbyChatMessage,
  signInWithGoogle,
  signOutUser,
  startOnlineSquadRoom,
  subscribeAuth,
  subscribeDailyLeaderboard,
  subscribeLobbyChat,
  subscribeSquadRoom,
  switchTeamSlotInRoom,
  syncDailyLeaderboardEntry,
  syncLiveMemberProgress,
  testFirestoreConnection,
  updateRunnerCloudProfile,
  type RunnerStatsProfile,
} from './firebase/squadMatchService';
import { soundEngine } from './game/audio';
import {
  buildDisplayLeaderboard,
  sanitizeChatText,
  type DailyLeaderboardRow,
  type LobbyChatMessage,
} from './game/community';
import {
  applyGoogleAuthToSave,
  clearGoogleAvatarOnSignOut,
  getTodayDateKey,
  grantAdReward,
  loadSaveData,
  persistSaveData,
  purchaseOrEquipTrail,
  purchaseUpgrade,
  recordRunOutcome,
  recordSquadMatchResult,
  TIME_OF_DAY_OPTIONS,
  updatePlayerProfile,
  WEATHER_OPTIONS,
} from './game/economy';
import { RunnerEngine } from './game/RunnerEngine';
import {
  computeRunnerLevel,
  computeTeamSummary,
  createSquadRoster,
  getRunnerRankTitle,
  SQUAD_WIN_BONUS_COINS,
  stepSquadMatch,
  type RemoteSquadMember,
  type SquadMatchState,
  type SquadSlot,
  type SquadTeamId,
} from './game/squadMatch';
import type {
  AvatarSource,
  AvatarStyle,
  DifficultyId,
  GameState,
  HandStyle,
  HoverboardTrailId,
  HUDState,
  PersistentSaveData,
  RunStats,
  TimeOfDayMode,
  WeatherMode,
} from './game/types';

const INITIAL_HUD: HUDState = {
  score: 0,
  distance: 0,
  runCoins: 0,
  speedKmh: 86,
  multiplierValue: 1,
  magnetRemaining: 0,
  magnetMax: 10,
  multiplierRemaining: 0,
  multiplierMax: 10,
  hoverboardActive: false,
  hoverboardRemaining: 0,
  hoverboardMax: 12,
  hoverboardCharges: 1,
  invulnActive: false,
  zoneName: 'Cyber Downtown',
  zoneSubtitle: 'Golden Dusk Metro Core',
  zoneIndex: 0,
  activeWeather: 'rain',
  activeTimeOfDay: 'day',
  difficulty: 'classic',
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<RunnerEngine | null>(null);

  const [save, setSave] = useState<PersistentSaveData>(() => loadSaveData());
  const [gameState, setGameState] = useState<GameState>('intro');
  const [hud, setHud] = useState<HUDState>(INITIAL_HUD);
  const [runStats, setRunStats] = useState<RunStats | null>(null);
  const [showShop, setShowShop] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [hitFlash, setHitFlash] = useState<'red' | 'cyan' | null>(null);

  // Firebase Auth & Runner Stats Profile
  const [authUser, setAuthUser] = useState<User | null>(() => auth.currentUser);
  const [runnerProfile, setRunnerProfile] = useState<RunnerStatsProfile | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [splashAuthError, setSplashAuthError] = useState<string | null>(null);
  const [introSkipSignal, setIntroSkipSignal] = useState(0);
  const [introExiting, setIntroExiting] = useState(false);

  // Live Lobby Global Chat & Today's Distance Leaderboard
  const [remoteChatMessages, setRemoteChatMessages] = useState<LobbyChatMessage[]>([]);
  const [guestPreviewMessages, setGuestPreviewMessages] = useState<LobbyChatMessage[]>([]);
  const [sendingChat, setSendingChat] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [remoteLeaderboard, setRemoteLeaderboard] = useState<DailyLeaderboardRow[]>([]);

  // 4v4 Online Squad Matchmaking & Elimination State
  const [preferredTeam, setPreferredTeam] = useState<SquadTeamId>('alpha');
  const [preferredSlot, setPreferredSlot] = useState<SquadSlot>(1);
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [remoteMembers, setRemoteMembers] = useState<RemoteSquadMember[]>([]);
  const [connectingRoom, setConnectingRoom] = useState(false);
  const [squadMatch, setSquadMatch] = useState<SquadMatchState>(() => {
    const initialSave = loadSaveData();
    return createSquadRoster({
      userTeam: 'alpha',
      userSlot: 1,
      userName: initialSave.playerName,
      userAvatar: initialSave.avatarStyle,
      userLevel: computeRunnerLevel(
        initialSave.magnetLevel,
        initialSave.multiplierLevel,
        initialSave.hoverboardLevel,
        initialSave.bestDistance,
      ),
      userBestDistance: initialSave.bestDistance,
      seed: 101,
    });
  });
  const [localEliminated, setLocalEliminated] = useState(false);
  const [localRevivedOnce, setLocalRevivedOnce] = useState(false);
  const [localFinalStats, setLocalFinalStats] = useState<RunStats | null>(null);

  // Stable refs for callbacks & intervals
  const saveRef = useRef(save);
  saveRef.current = save;
  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;
  const showShopRef = useRef(showShop);
  showShopRef.current = showShop;
  const hudRef = useRef(hud);
  hudRef.current = hud;
  const squadMatchRef = useRef(squadMatch);
  squadMatchRef.current = squadMatch;
  const remoteMembersRef = useRef(remoteMembers);
  remoteMembersRef.current = remoteMembers;
  const activeRoomIdRef = useRef(activeRoomId);
  activeRoomIdRef.current = activeRoomId;
  const localEliminatedRef = useRef(localEliminated);
  localEliminatedRef.current = localEliminated;
  const localFinalStatsRef = useRef(localFinalStats);
  localFinalStatsRef.current = localFinalStats;
  const preferredTeamRef = useRef(preferredTeam);
  preferredTeamRef.current = preferredTeam;
  const preferredSlotRef = useRef(preferredSlot);
  preferredSlotRef.current = preferredSlot;
  const matchFinalizedRef = useRef(false);
  const roomUnsubRef = useRef<(() => void) | null>(null);
  const flashTimerRef = useRef<number | null>(null);
  const lastLiveSyncMsRef = useRef(0);

  const updateSave = useCallback((next: PersistentSaveData) => {
    saveRef.current = next;
    setSave(next);
    persistSaveData(next);
    engineRef.current?.updateSaveData(next);
  }, []);

  const triggerHitFlash = useCallback((color: 'red' | 'cyan') => {
    setHitFlash(color);
    if (flashTimerRef.current !== null) {
      window.clearTimeout(flashTimerRef.current);
    }
    flashTimerRef.current = window.setTimeout(() => {
      setHitFlash(null);
    }, 170);
  }, []);

  const cleanupRoomListener = useCallback(() => {
    if (roomUnsubRef.current) {
      roomUnsubRef.current();
      roomUnsubRef.current = null;
    }
  }, []);

  // Finalize 4v4 match when either Alpha or Bravo reaches 0/4 alive
  const finalizeCompletedMatch = useCallback(
    (finalMatch: SquadMatchState, crashStats?: RunStats) => {
      if (matchFinalizedRef.current) return;
      matchFinalizedRef.current = true;

      const userWon = finalMatch.winningTeam === finalMatch.userTeam;
      let resolvedStats = crashStats ?? localFinalStatsRef.current;

      if (!resolvedStats) {
        engineRef.current?.completeSquadVictory();
        const liveStats = engineRef.current?.getCurrentRunStats();
        if (liveStats) {
          const outcome = recordRunOutcome(
            saveRef.current,
            liveStats.score,
            liveStats.distance,
            liveStats.coinsEarned,
          );
          updateSave(outcome.save);
          resolvedStats = {
            ...liveStats,
            isNewHighScore: outcome.isNewHighScore,
          };
        }
      }

      const fallbackStats: RunStats = resolvedStats ?? {
        score: hudRef.current.score,
        distance: hudRef.current.distance,
        coinsEarned: hudRef.current.runCoins,
        topSpeedKmh: hudRef.current.speedKmh,
        isNewHighScore: false,
        revivedOnce: false,
      };

      const afterSquadSave = recordSquadMatchResult(
        saveRef.current,
        userWon,
        SQUAD_WIN_BONUS_COINS,
      );
      updateSave(afterSquadSave);

      const alphaSum = computeTeamSummary(finalMatch.runners, 'alpha');
      const bravoSum = computeTeamSummary(finalMatch.runners, 'bravo');
      if (finalMatch.winningTeam && auth.currentUser) {
        const displayPhoto =
          afterSquadSave.avatarSource === 'google' ? afterSquadSave.photoUrl : '';
        void finalizeSquadMatchInFirestore({
          matchId: finalMatch.matchId,
          winningTeam: finalMatch.winningTeam,
          alphaAliveCount: alphaSum.aliveCount,
          bravoAliveCount: bravoSum.aliveCount,
          playerDistance: fallbackStats.distance,
          playerWon: userWon,
          playerName: afterSquadSave.playerName,
          avatarId: afterSquadSave.avatarStyle,
          avatarSource: afterSquadSave.avatarSource,
          photoUrl: displayPhoto,
          todayDateKey: afterSquadSave.todayDateKey,
          todayDistance: afterSquadSave.todayDistance,
        })
          .then(() => {
            if (auth.currentUser) {
              return ensureRunnerProfile(
                auth.currentUser,
                afterSquadSave.playerName,
                afterSquadSave.avatarStyle,
                afterSquadSave.avatarSource,
                afterSquadSave.photoUrl,
              );
            }
            return null;
          })
          .then((profile) => {
            if (profile) setRunnerProfile(profile);
          })
          .catch(() => {});
      }

      squadMatchRef.current = finalMatch;
      setSquadMatch(finalMatch);
      setRunStats(fallbackStats);
      gameStateRef.current = 'gameover';
      setGameState('gameover');
    },
    [updateSave],
  );

  // Initialize Firebase connection probe & Google Auth subscription
  useEffect(() => {
    void testFirestoreConnection();
    const unsub = subscribeAuth((user) => {
      setAuthUser(user);
      if (user) {
        const syncedSave = applyGoogleAuthToSave(
          saveRef.current,
          user.displayName,
          user.photoURL,
          false,
        );
        if (
          syncedSave.playerName !== saveRef.current.playerName ||
          syncedSave.photoUrl !== saveRef.current.photoUrl ||
          syncedSave.avatarSource !== saveRef.current.avatarSource
        ) {
          updateSave(syncedSave);
        }
        void ensureRunnerProfile(
          user,
          syncedSave.playerName,
          syncedSave.avatarStyle,
          syncedSave.avatarSource,
          syncedSave.photoUrl,
        )
          .then((profile) => {
            setRunnerProfile(profile);
            if (user.emailVerified && syncedSave.todayDistance > profile.todayDistance) {
              return syncDailyLeaderboardEntry({
                dayKey: getTodayDateKey(),
                playerName: syncedSave.playerName,
                avatarId: syncedSave.avatarStyle,
                photoUrl: syncedSave.avatarSource === 'google' ? syncedSave.photoUrl : '',
                todayDistance: syncedSave.todayDistance,
                bestDistance: Math.max(syncedSave.bestDistance, profile.bestDistance),
                matchesWon: Math.max(syncedSave.matchesWon, profile.matchesWon),
              });
            }
            return undefined;
          })
          .catch(() => {});
      } else {
        setRunnerProfile(null);
        setRemoteChatMessages([]);
        setRemoteLeaderboard([]);
      }
    });
    return () => {
      unsub();
      cleanupRoomListener();
    };
  }, [cleanupRoomListener, updateSave]);

  // Subscribe to Global Lobby Chat & Today's Distance Leaderboard only when signed in with Google
  useEffect(() => {
    if (!authUser || !authUser.emailVerified) {
      return undefined;
    }
    const todayKey = save.todayDateKey || getTodayDateKey();
    const unsubChat = subscribeLobbyChat(
      (messages) => {
        setRemoteChatMessages(messages);
        setChatError(null);
      },
      (err) => {
        setChatError(err.message);
      },
    );
    const unsubLeaderboard = subscribeDailyLeaderboard(
      todayKey,
      (entries) => {
        setRemoteLeaderboard(entries);
      },
    );
    return () => {
      unsubChat();
      unsubLeaderboard();
    };
  }, [authUser, save.todayDateKey]);

  // Open 4v4 Online Squad Matchmaking & Team Select Modal
  const handleOpenMatchmaking = useCallback(() => {
    cleanupRoomListener();
    setShowShop(false);
    setShowExitConfirm(false);
    setRunStats(null);
    setLocalEliminated(false);
    setLocalRevivedOnce(false);
    setLocalFinalStats(null);
    localEliminatedRef.current = false;
    localFinalStatsRef.current = null;
    matchFinalizedRef.current = false;
    setRemoteMembers([]);
    setActiveRoomId(null);
    activeRoomIdRef.current = null;

    if (gameStateRef.current === 'gameover' || gameStateRef.current === 'paused') {
      engineRef.current?.returnToTitle();
    }

    const s = saveRef.current;
    const localLevel = computeRunnerLevel(
      s.magnetLevel,
      s.multiplierLevel,
      s.hoverboardLevel,
      s.bestDistance,
    );
    const seed = Math.floor(Date.now() % 1_000_000) + 7;
    const initialRoster = createSquadRoster({
      userTeam: preferredTeamRef.current,
      userSlot: preferredSlotRef.current,
      userName: s.playerName,
      userAvatar: s.avatarStyle,
      userLevel: localLevel,
      userBestDistance: s.bestDistance,
      seed,
    });
    squadMatchRef.current = initialRoster;
    setSquadMatch(initialRoster);
    gameStateRef.current = 'matchmaking';
    setGameState('matchmaking');

    if (auth.currentUser && auth.currentUser.emailVerified) {
      setConnectingRoom(true);
      void findOrJoinOpenSquadRoom({
        difficulty: saveRef.current.difficulty,
        preferredTeam: preferredTeamRef.current,
        preferredSlot: preferredSlotRef.current,
        playerName: saveRef.current.playerName,
        avatarId: saveRef.current.avatarStyle,
        bestDistance: saveRef.current.bestDistance,
      })
        .then((res) => {
          if (gameStateRef.current !== 'matchmaking') return;
          setPreferredTeam(res.team);
          preferredTeamRef.current = res.team;
          setPreferredSlot(res.slot);
          preferredSlotRef.current = res.slot;
          setActiveRoomId(res.matchId);
          activeRoomIdRef.current = res.matchId;

          if (res.matchId) {
            const unsub = subscribeSquadRoom(
              res.matchId,
              () => {},
              (members) => {
                setRemoteMembers(members);
                remoteMembersRef.current = members;
                if (gameStateRef.current === 'matchmaking') {
                  const syncedRoster = createSquadRoster({
                    matchId: res.matchId,
                    userUid: auth.currentUser?.uid,
                    userTeam: preferredTeamRef.current,
                    userSlot: preferredSlotRef.current,
                    userName: saveRef.current.playerName,
                    userAvatar: saveRef.current.avatarStyle,
                    userLevel: localLevel,
                    userBestDistance: saveRef.current.bestDistance,
                    remoteMembers: members,
                    seed,
                  });
                  squadMatchRef.current = syncedRoster;
                  setSquadMatch(syncedRoster);
                }
              },
            );
            roomUnsubRef.current = unsub;
          }
        })
        .catch(() => {
          // Graceful fallback to instant local + matched squad arena
        })
        .finally(() => {
          setConnectingRoom(false);
        });
    } else {
      setConnectingRoom(false);
    }
  }, [cleanupRoomListener]);

  const handleSelectTeamSlot = useCallback((team: SquadTeamId, slot: SquadSlot) => {
    setPreferredTeam(team);
    preferredTeamRef.current = team;
    setPreferredSlot(slot);
    preferredSlotRef.current = slot;

    const s = saveRef.current;
    const updatedRoster = createSquadRoster({
      matchId: activeRoomIdRef.current,
      userUid: auth.currentUser?.uid,
      userTeam: team,
      userSlot: slot,
      userName: s.playerName,
      userAvatar: s.avatarStyle,
      userLevel: computeRunnerLevel(
        s.magnetLevel,
        s.multiplierLevel,
        s.hoverboardLevel,
        s.bestDistance,
      ),
      userBestDistance: s.bestDistance,
      remoteMembers: remoteMembersRef.current,
      seed: Math.floor(Date.now() % 1_000_000) + 13,
    });
    squadMatchRef.current = updatedRoster;
    setSquadMatch(updatedRoster);

    if (activeRoomIdRef.current && auth.currentUser?.emailVerified) {
      void switchTeamSlotInRoom({
        matchId: activeRoomIdRef.current,
        team,
        slot,
        playerName: saveRef.current.playerName,
        avatarId: saveRef.current.avatarStyle,
        bestDistance: saveRef.current.bestDistance,
      }).catch(() => {});
    }
  }, []);

  const handleLaunchSquadMatch = useCallback(() => {
    setShowShop(false);
    setShowExitConfirm(false);
    setRunStats(null);
    setLocalEliminated(false);
    setLocalRevivedOnce(false);
    setLocalFinalStats(null);
    localEliminatedRef.current = false;
    localFinalStatsRef.current = null;
    matchFinalizedRef.current = false;
    lastLiveSyncMsRef.current = 0;

    const s = saveRef.current;
    const readyRoster = createSquadRoster({
      matchId: activeRoomIdRef.current,
      userUid: auth.currentUser?.uid,
      userTeam: preferredTeamRef.current,
      userSlot: preferredSlotRef.current,
      userName: s.playerName,
      userAvatar: s.avatarStyle,
      userLevel: computeRunnerLevel(
        s.magnetLevel,
        s.multiplierLevel,
        s.hoverboardLevel,
        s.bestDistance,
      ),
      userBestDistance: s.bestDistance,
      remoteMembers: remoteMembersRef.current,
      seed: Math.floor(Math.random() * 900_000) + 17,
    });
    squadMatchRef.current = readyRoster;
    setSquadMatch(readyRoster);

    if (activeRoomIdRef.current && auth.currentUser?.emailVerified) {
      void startOnlineSquadRoom(activeRoomIdRef.current).catch(() => {});
    }

    engineRef.current?.setArenaBillboardSubtitle('4V4 CYBER SQUAD ARENA · LIVE');
    gameStateRef.current = 'playing';
    setGameState('playing');
    engineRef.current?.startNewRun();
  }, []);

  const handleCancelMatchmaking = useCallback(() => {
    cleanupRoomListener();
    setActiveRoomId(null);
    activeRoomIdRef.current = null;
    gameStateRef.current = 'title';
    setGameState('title');
  }, [cleanupRoomListener]);

  const handlePause = useCallback(() => {
    if (gameStateRef.current !== 'playing') return;
    gameStateRef.current = 'paused';
    setGameState('paused');
    engineRef.current?.setPaused(true);
  }, []);

  const handleResume = useCallback(() => {
    setShowExitConfirm(false);
    gameStateRef.current = 'playing';
    setGameState('playing');
    engineRef.current?.setPaused(false);
  }, []);

  const handleConfirmExit = useCallback(() => {
    cleanupRoomListener();
    setActiveRoomId(null);
    activeRoomIdRef.current = null;
    setShowExitConfirm(false);
    setRunStats(null);
    setLocalEliminated(false);
    setLocalFinalStats(null);
    localEliminatedRef.current = false;
    localFinalStatsRef.current = null;
    matchFinalizedRef.current = false;
    gameStateRef.current = 'title';
    setGameState('title');
    engineRef.current?.returnToTitle();
  }, [cleanupRoomListener]);

  const handleToggleMute = useCallback(() => {
    const next = { ...saveRef.current, muted: !saveRef.current.muted };
    updateSave(next);
  }, [updateSave]);

  const handleSelectDifficulty = useCallback(
    (difficulty: DifficultyId) => {
      updateSave({ ...saveRef.current, difficulty });
    },
    [updateSave],
  );

  const handleSelectWeather = useCallback(
    (weatherMode: WeatherMode) => {
      updateSave({ ...saveRef.current, weatherMode });
    },
    [updateSave],
  );

  const handleCycleWeather = useCallback(() => {
    const idx = WEATHER_OPTIONS.findIndex((w) => w.id === saveRef.current.weatherMode);
    const nextOption = WEATHER_OPTIONS[(idx + 1) % WEATHER_OPTIONS.length];
    updateSave({ ...saveRef.current, weatherMode: nextOption.id });
  }, [updateSave]);

  const handleSelectTimeOfDay = useCallback(
    (timeOfDay: TimeOfDayMode) => {
      updateSave({ ...saveRef.current, timeOfDay });
    },
    [updateSave],
  );

  const handleCycleTimeOfDay = useCallback(() => {
    const idx = TIME_OF_DAY_OPTIONS.findIndex((t) => t.id === saveRef.current.timeOfDay);
    const nextOption = TIME_OF_DAY_OPTIONS[(idx + 1) % TIME_OF_DAY_OPTIONS.length];
    updateSave({ ...saveRef.current, timeOfDay: nextOption.id });
  }, [updateSave]);

  const handleSelectHandStyle = useCallback(
    (handStyle: HandStyle) => {
      updateSave({ ...saveRef.current, handStyle });
    },
    [updateSave],
  );

  const handleUpdateProfile = useCallback(
    (
      playerName: string,
      avatarStyle: AvatarStyle,
      avatarSource: AvatarSource = saveRef.current.avatarSource,
    ) => {
      const nextSave = updatePlayerProfile(
        saveRef.current,
        playerName,
        avatarStyle,
        avatarSource,
        saveRef.current.photoUrl || auth.currentUser?.photoURL || '',
      );
      updateSave(nextSave);
      if (auth.currentUser?.emailVerified) {
        void updateRunnerCloudProfile({
          playerName: nextSave.playerName,
          avatarId: nextSave.avatarStyle,
          avatarSource: nextSave.avatarSource,
          photoUrl: nextSave.photoUrl,
          todayDateKey: nextSave.todayDateKey,
          todayDistance: nextSave.todayDistance,
          bestDistance: nextSave.bestDistance,
          matchesWon: nextSave.matchesWon,
        }).catch(() => {});
      }
    },
    [updateSave],
  );

  const handleSendChatMessage = useCallback(async (text: string) => {
    const cleanText = sanitizeChatText(text);
    if (!cleanText) return;
    setChatError(null);
    const activePhoto =
      saveRef.current.avatarSource === 'google' ? saveRef.current.photoUrl : '';

    if (auth.currentUser && auth.currentUser.emailVerified) {
      setSendingChat(true);
      try {
        await sendLobbyChatMessage({
          text: cleanText,
          senderName: saveRef.current.playerName,
          senderAvatarId: saveRef.current.avatarStyle,
          senderPhotoUrl: activePhoto,
        });
      } catch (err) {
        setChatError(err instanceof Error ? err.message : 'Unable to send chat message.');
      } finally {
        setSendingChat(false);
      }
    } else {
      setGuestPreviewMessages((prev) => [
        ...prev.slice(-24),
        {
          messageId: `local_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
          uid: 'local_guest',
          senderName: saveRef.current.playerName,
          senderAvatarId: saveRef.current.avatarStyle,
          senderPhotoUrl: '',
          text: cleanText,
          createdAtMs: Date.now(),
        },
      ]);
    }
  }, []);

  const handleWatchAdCoins = useCallback(() => {
    const next = grantAdReward(saveRef.current);
    updateSave(next);
  }, [updateSave]);

  const handleReviveInMatch = useCallback(() => {
    if (localRevivedOnce || matchFinalizedRef.current) return;
    setLocalEliminated(false);
    localEliminatedRef.current = false;
    setLocalFinalStats(null);
    localFinalStatsRef.current = null;
    setLocalRevivedOnce(true);

    const revivedMatch = stepSquadMatch(
      squadMatchRef.current,
      0.01,
      hudRef.current.distance,
      true,
      remoteMembersRef.current,
    );
    squadMatchRef.current = revivedMatch;
    setSquadMatch(revivedMatch);
    engineRef.current?.reviveCurrentRun();
  }, [localRevivedOnce]);

  const handleFastForwardMatch = useCallback(() => {
    if (matchFinalizedRef.current) return;
    let sim = squadMatchRef.current;
    const dist = localFinalStatsRef.current?.distance ?? hudRef.current.distance;
    for (let step = 0; step < 600 && sim.winningTeam === null; step++) {
      sim = stepSquadMatch(sim, 0.5, dist, false, remoteMembersRef.current);
    }
    if (sim.winningTeam === null) {
      // Tie-breaker fallback if an online remote player is still idling
      const alphaSum = computeTeamSummary(sim.runners, 'alpha');
      const bravoSum = computeTeamSummary(sim.runners, 'bravo');
      sim = {
        ...sim,
        winningTeam:
          alphaSum.totalDistance >= bravoSum.totalDistance ? 'alpha' : 'bravo',
      };
    }
    finalizeCompletedMatch(sim, localFinalStatsRef.current ?? undefined);
  }, [finalizeCompletedMatch]);

  const handleUpgrade = useCallback(
    (kind: 'magnet' | 'multiplier' | 'hoverboard') => {
      const res = purchaseUpgrade(saveRef.current, kind);
      if (res.success) {
        soundEngine.playPowerUp();
        updateSave(res.save);
      }
    },
    [updateSave],
  );

  const handleSelectTrail = useCallback(
    (trailId: HoverboardTrailId) => {
      const res = purchaseOrEquipTrail(saveRef.current, trailId);
      if (res.success) {
        soundEngine.playCoin(2);
        updateSave(res.save);
      }
    },
    [updateSave],
  );

  const handleSignIn = useCallback(async (): Promise<boolean> => {
    setSplashAuthError(null);
    setSigningIn(true);
    try {
      const user = await signInWithGoogle();
      const nextSave = applyGoogleAuthToSave(
        saveRef.current,
        user.displayName,
        user.photoURL,
        true,
      );
      updateSave(nextSave);
      const profile = await ensureRunnerProfile(
        user,
        nextSave.playerName,
        nextSave.avatarStyle,
        nextSave.avatarSource,
        nextSave.photoUrl,
      );
      setRunnerProfile(profile);
      await syncDailyLeaderboardEntry({
        dayKey: nextSave.todayDateKey,
        playerName: nextSave.playerName,
        avatarId: nextSave.avatarStyle,
        photoUrl: nextSave.avatarSource === 'google' ? nextSave.photoUrl : '',
        todayDistance: Math.max(nextSave.todayDistance, profile.todayDistance),
        bestDistance: Math.max(nextSave.bestDistance, profile.bestDistance),
        matchesWon: Math.max(nextSave.matchesWon, profile.matchesWon),
      });
      return true;
    } catch (err) {
      console.warn('Google sign-in cancelled or failed:', err);
      setSplashAuthError('Google sign-in was cancelled or blocked. Try again or Play as Guest.');
      return false;
    } finally {
      setSigningIn(false);
    }
  }, [updateSave]);

  const handleSignOut = useCallback(async () => {
    try {
      await signOutUser();
      setRunnerProfile(null);
      updateSave(clearGoogleAvatarOnSignOut(saveRef.current));
    } catch (err) {
      console.warn('Sign out failed:', err);
    }
  }, [updateSave]);

  const handleIntroComplete = useCallback(() => {
    if (gameStateRef.current !== 'intro') return;
    setIntroExiting(false);
    gameStateRef.current = 'splash';
    setGameState('splash');
  }, []);

  const handleEnterTitle = useCallback(() => {
    setSplashAuthError(null);
    gameStateRef.current = 'title';
    setGameState('title');
  }, []);

  const handleSplashGoogle = useCallback(async () => {
    const ok = await handleSignIn();
    if (ok && gameStateRef.current === 'splash') {
      handleEnterTitle();
    }
  }, [handleEnterTitle, handleSignIn]);

  const handleSplashGuest = useCallback(async () => {
    setSplashAuthError(null);
    if (auth.currentUser) {
      await handleSignOut();
    }
    handleEnterTitle();
  }, [handleEnterTitle, handleSignOut]);

  // 200ms Squad Match Simulation & Remote Room Sync during active match
  useEffect(() => {
    if (gameState !== 'playing') return;
    const timer = window.setInterval(() => {
      if (matchFinalizedRef.current) return;
      const dist = localEliminatedRef.current
        ? (localFinalStatsRef.current?.distance ?? hudRef.current.distance)
        : hudRef.current.distance;
      const alive = !localEliminatedRef.current;

      const nextMatch = stepSquadMatch(
        squadMatchRef.current,
        0.2,
        dist,
        alive,
        remoteMembersRef.current,
      );
      squadMatchRef.current = nextMatch;
      setSquadMatch(nextMatch);

      const now = Date.now();
      if (activeRoomIdRef.current && now - lastLiveSyncMsRef.current >= 950) {
        lastLiveSyncMsRef.current = now;
        void syncLiveMemberProgress({
          matchId: activeRoomIdRef.current,
          distance: dist,
          alive,
          title: getRunnerRankTitle(dist, saveRef.current.bestDistance),
        });
      }

      if (nextMatch.winningTeam !== null) {
        finalizeCompletedMatch(nextMatch);
      }
    }, 200);

    return () => window.clearInterval(timer);
  }, [finalizeCompletedMatch, gameState]);

  // Sync game state to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = gameState;
  }, [gameState]);

  // Mount Three.js RunnerEngine once
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    soundEngine.setMuted(saveRef.current.muted);

    const engine = new RunnerEngine(mountEl, saveRef.current, {
      onHUDUpdate: (nextHud) => setHud(nextHud),
      onHitFlash: triggerHitFlash,
      onPauseRequest: () => {
        if (gameStateRef.current === 'playing') {
          setGameState('paused');
          engineRef.current?.setPaused(true);
        }
      },
      onGameOver: (stats) => {
        const outcome = recordRunOutcome(
          saveRef.current,
          stats.score,
          stats.distance,
          stats.coinsEarned,
        );
        updateSave(outcome.save);
        if (auth.currentUser?.emailVerified) {
          void syncDailyLeaderboardEntry({
            dayKey: outcome.save.todayDateKey,
            playerName: outcome.save.playerName,
            avatarId: outcome.save.avatarStyle,
            photoUrl: outcome.save.avatarSource === 'google' ? outcome.save.photoUrl : '',
            todayDistance: outcome.save.todayDistance,
            bestDistance: outcome.save.bestDistance,
            matchesWon: outcome.save.matchesWon,
          }).catch(() => {});
        }
        const enrichedStats: RunStats = {
          ...stats,
          isNewHighScore: outcome.isNewHighScore,
        };
        setLocalEliminated(true);
        localEliminatedRef.current = true;
        setLocalRevivedOnce(stats.revivedOnce);
        setLocalFinalStats(enrichedStats);
        localFinalStatsRef.current = enrichedStats;

        if (activeRoomIdRef.current) {
          void syncLiveMemberProgress({
            matchId: activeRoomIdRef.current,
            distance: enrichedStats.distance,
            alive: false,
            title: getRunnerRankTitle(enrichedStats.distance, outcome.save.bestDistance),
          });
        }

        const updatedMatch = stepSquadMatch(
          squadMatchRef.current,
          0.05,
          enrichedStats.distance,
          false,
          remoteMembersRef.current,
        );
        squadMatchRef.current = updatedMatch;
        setSquadMatch(updatedMatch);

        if (updatedMatch.winningTeam !== null) {
          finalizeCompletedMatch(updatedMatch, enrichedStats);
        }
      },
    });
    engine.setArenaBillboardSubtitle('TEAM ALPHA VS BRAVO · 4V4');
    engineRef.current = engine;

    // Support ?autostart=1 for automated testing and quick launch directly into active 4v4 gameplay
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const s = saveRef.current;
      const autoRoster = createSquadRoster({
        userTeam: 'alpha',
        userSlot: 1,
        userName: s.playerName,
        userAvatar: s.avatarStyle,
        userLevel: computeRunnerLevel(
          s.magnetLevel,
          s.multiplierLevel,
          s.hoverboardLevel,
          s.bestDistance,
        ),
        userBestDistance: s.bestDistance,
        seed: 404,
      });
      squadMatchRef.current = autoRoster;
      setSquadMatch(autoRoster);
      gameStateRef.current = 'playing';
      setGameState('playing');
      engine.startNewRun();
    }

    return () => {
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
      engine.dispose();
      engineRef.current = null;
    };
  }, [finalizeCompletedMatch, triggerHitFlash, updateSave]);

  // Unified keyboard handshake for Title Start, Matchmaking Escape, & Playing/Paused Escape/P toggle
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      if (showShopRef.current) {
        if (e.code === 'Escape' || e.key === 'Escape') setShowShop(false);
        return;
      }
      if (gameStateRef.current === 'intro') {
        if (e.code === 'Enter' || e.code === 'Space' || e.code === 'Escape' || e.key === 'Escape') {
          e.preventDefault();
          setIntroSkipSignal((n) => n + 1);
        }
        return;
      }
      if (gameStateRef.current === 'matchmaking') {
        if (e.code === 'Escape' || e.key === 'Escape') {
          e.preventDefault();
          handleCancelMatchmaking();
        }
        return;
      }
      if (gameStateRef.current === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        handleOpenMatchmaking();
      } else if (e.code === 'Escape' || e.key === 'Escape' || e.code === 'KeyP' || e.key === 'p' || e.key === 'P') {
        if (gameStateRef.current === 'playing') {
          e.preventDefault();
          handlePause();
        } else if (gameStateRef.current === 'paused') {
          e.preventDefault();
          handleResume();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleCancelMatchmaking, handleIntroComplete, handleOpenMatchmaking, handlePause, handleResume]);

  const activeChatMessages = authUser?.emailVerified
    ? remoteChatMessages
    : guestPreviewMessages;

  const displayLeaderboard = useMemo(
    () =>
      buildDisplayLeaderboard(
        remoteLeaderboard,
        save,
        authUser?.uid ?? null,
        save.todayDateKey,
      ),
    [remoteLeaderboard, save, authUser?.uid],
  );

  const yourSummary = computeTeamSummary(squadMatch.runners, squadMatch.userTeam);
  const localEliminatedWhileTeamAlive =
    gameState === 'playing' &&
    localEliminated &&
    yourSummary.aliveCount > 0 &&
    squadMatch.winningTeam === null;

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#060913]">
      {/* Isolated WebGL Mount Container (hidden behind intro/splash to prevent home-scene flash before sign-in) */}
      <div
        ref={canvasMountRef}
        data-testid="game-canvas-container"
        className={`game-canvas-host fixed inset-0 w-full h-full transition-opacity duration-300 ${
          gameState === 'intro' || gameState === 'splash'
            ? 'opacity-0 pointer-events-none'
            : 'opacity-100'
        }`}
      />

      {(gameState === 'splash' || (gameState === 'intro' && introExiting)) && (
        <SplashScreen
          revealImmediately={gameState === 'intro'}
          save={save}
          authUser={authUser}
          runnerProfile={runnerProfile}
          signingIn={signingIn}
          authError={splashAuthError}
          onContinueWithGoogle={() => void handleSplashGoogle()}
          onContinueAsGuest={() => void handleSplashGuest()}
          onEnterLobby={handleEnterTitle}
          onSwitchToGuest={() => void handleSplashGuest()}
          onToggleMute={handleToggleMute}
          onUpdateProfile={handleUpdateProfile}
        />
      )}

      {gameState === 'intro' && (
        <IntroSplashScreen
          skipSignal={introSkipSignal}
          onExitStart={() => setIntroExiting(true)}
          onComplete={handleIntroComplete}
        />
      )}

      {gameState === 'title' && (
        <TitleScreen
          save={save}
          authUser={authUser}
          chatMessages={activeChatMessages}
          chatError={chatError}
          sendingChat={sendingChat}
          leaderboardEntries={displayLeaderboard}
          onSignIn={() => void handleSignIn()}
          onSignOut={() => void handleSignOut()}
          onStart={handleOpenMatchmaking}
          onOpenShop={() => setShowShop(true)}
          onToggleMute={handleToggleMute}
          onSelectDifficulty={handleSelectDifficulty}
          onSelectWeather={handleSelectWeather}
          onSelectTimeOfDay={handleSelectTimeOfDay}
          onSelectHandStyle={handleSelectHandStyle}
          onUpdateProfile={handleUpdateProfile}
          onSendChatMessage={handleSendChatMessage}
        />
      )}

      {gameState === 'matchmaking' && (
        <SquadMatchModal
          save={save}
          roster={squadMatch}
          authUser={authUser}
          connectingRoom={connectingRoom}
          difficulty={save.difficulty}
          onSelectTeamSlot={handleSelectTeamSlot}
          onLaunchMatch={handleLaunchSquadMatch}
          onCancel={handleCancelMatchmaking}
        />
      )}

      {gameState === 'playing' && (
        <GameHUD
          hud={hud}
          squadMatch={squadMatch}
          muted={save.muted}
          weatherMode={save.weatherMode}
          timeOfDayMode={save.timeOfDay}
          equippedTrail={save.equippedTrail}
          hitFlash={hitFlash}
          localEliminatedWhileTeamAlive={localEliminatedWhileTeamAlive}
          revivedOnce={localRevivedOnce}
          onPause={handlePause}
          onToggleMute={handleToggleMute}
          onCycleWeather={handleCycleWeather}
          onCycleTimeOfDay={handleCycleTimeOfDay}
          onActivateHoverboard={() => engineRef.current?.triggerHoverboard()}
          onReviveInMatch={handleReviveInMatch}
          onFastForwardMatch={handleFastForwardMatch}
        />
      )}

      {gameState === 'paused' && (
        <PauseModal
          muted={save.muted}
          onResume={handleResume}
          onRestart={handleLaunchSquadMatch}
          onToggleMute={handleToggleMute}
          onRequestExit={() => setShowExitConfirm(true)}
        />
      )}

      {showExitConfirm && (
        <ExitConfirmModal
          onCancel={() => setShowExitConfirm(false)}
          onConfirmExit={handleConfirmExit}
        />
      )}

      {gameState === 'gameover' && runStats && (
        <GameOverModal
          stats={runStats}
          save={save}
          squadMatch={squadMatch}
          onPlayAgain={handleOpenMatchmaking}
          onWatchAdCoins={handleWatchAdCoins}
          onOpenShop={() => setShowShop(true)}
          onMainMenu={handleConfirmExit}
        />
      )}

      {showShop && (
        <ShopModal
          save={save}
          onUpgrade={handleUpgrade}
          onSelectTrail={handleSelectTrail}
          onClose={() => setShowShop(false)}
        />
      )}
    </main>
  );
}
