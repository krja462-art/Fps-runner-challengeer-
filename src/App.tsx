import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { DailyRewardModal, WelcomeGiftModal } from './components/DailyAndWelcomeRewardsModal';
import {
  GameHUD,
  type CoinEarnPopupEvent,
  type LiveAchievementToast,
} from './components/GameHUD';
import { GameOverModal } from './components/GameOverModal';
import { IntroSplashScreen } from './components/IntroSplashScreen';
import { LevelUpBannerOverlay } from './components/LevelUpBannerOverlay';
import { LoadingScreen } from './components/LoadingScreen';
import { NetworkStatusBanner } from './components/NetworkStatusBanner';
import { ExitConfirmModal, PauseModal } from './components/PauseModal';
import { MobileControlGuideOverlay } from './components/MobileControlGuideOverlay';
import { MissionsModal } from './components/MissionsModal';
import { ShopModal } from './components/ShopModal';
import { SplashScreen } from './components/SplashScreen';
import { SquadMatchModal } from './components/SquadMatchModal';
import { TitleScreen } from './components/TitleScreen';
import { IncomingGameInviteCard, OutgoingGameInviteBanner } from './components/GameInviteCard';
import type { ChatChannelTab } from './components/LobbyCommunityDrawer';
import {
  addFriendInFirestore,
  auth,
  cancelDirectGameInvite,
  cancelDuelInviteRoom,
  clearAuthRedirectPending,
  completeGoogleRedirectSignIn,
  createDuelInviteRoom,
  ensureAndJoinInviteDuelRoom,
  ensureRunnerProfile,
  expireDirectGameInvite,
  expireDuelInviteRoom,
  finalizeSquadMatchInFirestore,
  findOrJoinOpenSquadRoom,
  formatGoogleAuthError,
  isAuthRedirectPending,
  joinDuelInviteRoom,
  joinOpenSquadMatch,
  leaveSquadRoom,
  loadRunnerCloudSave,
  markDuelInviteRoomStarted,
  removeFriendInFirestore,
  respondToDirectGameInvite,
  saveRunnerCloudSave,
  sendDirectGameInvite,
  sendLobbyChatMessage,
  signInWithGoogle,
  signOutUser,
  startOnlineSquadRoom,
  subscribeActiveInviteRooms,
  subscribeAuth,
  subscribeDailyLeaderboard,
  subscribeFriendPresences,
  subscribeFriendsList,
  subscribeIncomingGameInvites,
  subscribeInviteRoom,
  subscribeLobbyChat,
  subscribeOpenSquadMatches,
  subscribeOutgoingGameInvites,
  subscribeSquadRoom,
  subscribeWeeklyLeaderboard,
  switchTeamSlotInRoom,
  syncDailyLeaderboardEntry,
  syncEquippedCosmeticsLive,
  syncLiveMemberProgress,
  syncWeeklyLeaderboardEntry,
  testFirestoreConnection,
  updateMyPresence,
  updateRunnerCloudProfile,
  type OpenSquadRoomSummary,
  type RunnerStatsProfile,
} from './firebase/squadMatchService';
import {
  addCrazyGamesJoinRoomListener,
  cgGameplayStart,
  cgGameplayStop,
  cgHappytime,
  cgLoadingStart,
  cgLoadingStop,
  getCrazyGamesInviteRoomCode,
  getCrazyGamesSettings,
  hideCrazyGamesInviteButton,
  initializeCrazyGames,
  isCrazyGamesInstantMultiplayer,
  maybeShowCrazyGamesMidgameAd,
  setCrazyGamesLifecycleHooks,
} from './game/crazyGamesService';
import {
  initCrazyGamesAuth,
  isInsideCrazyGames,
  showCrazyGamesAuthPrompt,
  type CrazyGamesUser,
} from './game/crazyAuth';
import {
  flushPendingSave,
  loadPlayerSave,
  savePlayerSaveImmediate,
  scheduleThrottledCoinSave,
  type SaveIdentity,
} from './game/saveManager';
import {
  isFullscreenActive,
  isFullscreenSupported,
  subscribeFullscreenChange,
  toggleFullscreen,
} from './game/fullscreen';
import { soundEngine } from './game/audio';
import { setGlobalHapticIntensity } from './game/haptics';
import {
  buildDisplayLeaderboard,
  buildDisplayWeeklyLeaderboard,
  filterFreshChatMessages,
  sanitizeChatText,
  type DailyLeaderboardRow,
  type LobbyChatMessage,
  type WeeklyLeaderboardRow,
} from './game/community';
import {
  isGameInviteExpired,
  loadLocalFriends,
  PRESENCE_HEARTBEAT_MS,
  removeFriendFromList,
  saveLocalFriends,
  upsertFriendInList,
  type FriendEntry,
  type FriendPresenceRecord,
  type GameInviteRecord,
  type LobbyNotificationItem,
} from './game/friends';
import {
  buildDuelRosterFromInviteRoom,
  formatInviteChatMessageText,
  generateInviteRoomCode,
  INVITE_ROOM_TTL_MS,
  isInviteRoomExpired,
  isValidInviteRoomCode,
  normalizeRoomCode,
  validateInviteRoomJoinAttempt,
  type InviteRoomRecord,
} from './game/inviteRooms';
import {
  appendMatchHistory,
  applyGameSettings,
  applyGoogleAuthToSave,
  canClaimDailyAdReward,
  claimAchievementReward,
  claimDailyAdReward,
  claimDailyMissionReward,
  claimPendingLevelRewards,
  claimWelcomeAvatarBundle,
  claimWelcomeCoinBonus,
  clearGoogleAvatarOnSignOut,
  computeRunnerAchievements,
  dismissWelcomeGiftModal,
  getCurrentWeekKey,
  getRunnerLevelFromSave,
  getTodayDateKey,
  grantAdReward,
  loadSaveData,
  loadSaveDataFromCrazyGames,
  markLobbySessionEntered,
  mergeCloudAndLocalSave,
  persistSaveData,
  purchaseOrEquipAvatar,
  purchaseOrEquipAvatarFrame,
  purchaseUpgrade,
  unequipAvatarToGoogle,
  recordRunOutcome,
  recordSquadMatchResult,
  resetGameSettings,
  resolveDifficultyForLevel,
  resolveEffectiveDifficulty,
  sanitizePhotoUrl,
  setDifficultyMode,
  shouldShowWelcomeGiftModal,
  updatePlayerProfile,
} from './game/economy';
import {
  computeAdaptiveSyncIntervalMs,
  isBrowserOffline,
  isSlowNetworkConnection,
  shouldSuspendLobbyNetworkSync,
} from './game/networkGuard';
import { RunnerEngine } from './game/RunnerEngine';
import type { TexturePreloadProgress } from './game/textureManager';
import { GameStateManager } from './game/stateManager';
import {
  INITIAL_VOICE_CHAT_STATE,
  LiveVoiceChatController,
  type VoiceChatState,
} from './game/voiceChatService';
import {
  createRankUpPreviewEvent,
  detectRunnerRankUp,
  enqueueLevelUpEvents,
  LEVEL_UP_DISPLAY_MS,
  type LevelUpNotificationEvent,
} from './game/runnerRanks';
import {
  computeRunnerLevel,
  computeTeamSummary,
  createSoloAiMatchRoster,
  createSquadRoster,
  getOpponentTeam,
  getRunnerRankTitle,
  isSoloAiMatch,
  SQUAD_WIN_BONUS_COINS,
  stepSquadMatch,
  type RemoteSquadMember,
  type SquadMatchState,
  type SquadSlot,
  type SquadTeamId,
} from './game/squadMatch';
import { resolveRealTimeTimeOfDay, resolveSkyboxThemeForRun } from './game/zones';
import type {
  AvatarSource,
  AvatarStyle,
  GameSettingsPatch,
  GameState,
  HUDState,
  PersistentSaveData,
  RunStats,
} from './game/types';

const INITIAL_SKY_THEME = resolveSkyboxThemeForRun(new Date(), 0);

const INITIAL_HUD: HUDState = {
  score: 0,
  distance: 0,
  runCoins: 0,
  speedKmh: 0,
  multiplierValue: 1,
  stuntComboCount: 0,
  stuntComboMultiplier: 1,
  stuntComboTimer: 0,
  stuntComboMaxDuration: 5.5,
  stuntComboReason: '',
  magnetRemaining: 0,
  magnetMax: 10,
  multiplierRemaining: 0,
  multiplierMax: 10,
  hoverboardActive: false,
  hoverboardRemaining: 0,
  hoverboardMax: 12,
  hoverboardCharges: 1,
  nitroActive: false,
  nitroRemaining: 0,
  nitroMax: 4.6,
  invulnActive: false,
  zoneName: 'Daylight City',
  zoneSubtitle: 'Sunlit Town Highway',
  zoneIndex: 0,
  activeWeather: 'clear',
  activeTimeOfDay: 'day',
  skyThemeId: 'azure_daylight',
  skyThemeName: 'Azure Daylight',
  activeZoneEvent: null,
  difficulty: 'chill',
};

export default function App() {
  const initialSaveRef = useRef<PersistentSaveData | null>(null);
  if (initialSaveRef.current === null) {
    initialSaveRef.current = loadSaveData();
  }
  const initialAuthRedirectPendingRef = useRef<boolean>(isAuthRedirectPending());
  const initialScreen: GameState = useMemo(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1' || params.get('loading') === '1') {
        return 'loading';
      }
    }
    if (initialAuthRedirectPendingRef.current) {
      return 'loading';
    }
    // Always show full-screen Intro first before either Login (first-time) or Loading (already signed in)
    return 'intro';
  }, []);

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<RunnerEngine | null>(null);
  const stateManagerRef = useRef<GameStateManager>(new GameStateManager(initialScreen));
  const voiceChatRef = useRef<LiveVoiceChatController | null>(null);
  const [voiceState, setVoiceState] = useState<VoiceChatState>(INITIAL_VOICE_CHAT_STATE);

  const [save, setSave] = useState<PersistentSaveData>(() => initialSaveRef.current!);
  const [gameState, setGameState] = useState<GameState>(initialScreen);
  const [hud, setHud] = useState<HUDState>(INITIAL_HUD);
  const [runStats, setRunStats] = useState<RunStats | null>(null);
  const [showShop, setShowShop] = useState(false);
  const [showMissions, setShowMissions] = useState(false);
  const [showDailyReward, setShowDailyReward] = useState(false);
  const [showMobileGuide, setShowMobileGuide] = useState(false);
  const pendingFirstRunGuideRef = useRef(false);
  const [showWelcomeGift, setShowWelcomeGift] = useState(false);
  const welcomeAutoShownRef = useRef(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [hitFlash, setHitFlash] = useState<'red' | 'cyan' | 'gold' | 'death' | null>(null);
  const [coinEarnEvent, setCoinEarnEvent] = useState<CoinEarnPopupEvent | null>(null);
  const coinEarnTimerRef = useRef<number | null>(null);
  const coinEarnSeqRef = useRef(0);
  const coinEarnLastEmitMsRef = useRef(0);
  const coinEarnPendingAmountRef = useRef(0);
  const [nearMissAlert, setNearMissAlert] = useState(false);
  const nearMissTimerRef = useRef<number | null>(null);
  const [recentAchievement, setRecentAchievement] = useState<LiveAchievementToast | null>(null);
  const recentAchievementTimerRef = useRef<number | null>(null);
  const announcedAchievementIdsRef = useRef<Set<string>>(
    new Set(computeRunnerAchievements(save).filter((a) => a.unlocked).map((a) => a.id)),
  );
  const lastAchievementCheckMsRef = useRef(0);
  const runNearMissLiveRef = useRef(0);
  const runBestComboLiveRef = useRef(0);
  const [levelUpQueue, setLevelUpQueue] = useState<LevelUpNotificationEvent[]>([]);
  const lastAnnouncedRankTierRef = useRef(1);
  const lastAnnouncedLevelRef = useRef(computeRunnerLevel(save.totalDistance));
  const runStartTotalDistanceRef = useRef(save.totalDistance);
  const levelUpTimerRef = useRef<number | null>(null);

  // Firebase Auth, CrazyGames User Auth & Runner Stats Profile
  const [authUser, setAuthUser] = useState<User | null>(() => auth.currentUser);
  const [cgUser, setCgUser] = useState<CrazyGamesUser | null>(null);
  const cgUserRef = useRef<CrazyGamesUser | null>(null);
  cgUserRef.current = cgUser;
  const [insideCrazyGames, setInsideCrazyGames] = useState<boolean>(() => isInsideCrazyGames());
  const [runnerProfile, setRunnerProfile] = useState<RunnerStatsProfile | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [splashAuthError, setSplashAuthError] = useState<string | null>(null);
  const [introSkipSignal, setIntroSkipSignal] = useState(0);
  const [introExiting, setIntroExiting] = useState(false);
  const [loadingMode, setLoadingMode] = useState<'startup' | 'return-lobby'>('startup');

  // Live Lobby Global Chat, 1v1 Friend Invite Rooms & Today's Distance Leaderboard
  const [remoteChatMessages, setRemoteChatMessages] = useState<LobbyChatMessage[]>([]);
  const [guestPreviewMessages, setGuestPreviewMessages] = useState<LobbyChatMessage[]>([]);
  const [sendingChat, setSendingChat] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [remoteInviteRooms, setRemoteInviteRooms] = useState<Record<string, InviteRoomRecord>>({});
  const [guestInviteRooms, setGuestInviteRooms] = useState<Record<string, InviteRoomRecord>>({});
  const [hostedRoomCode, setHostedRoomCode] = useState<string | null>(null);
  const [inviteBusy, setInviteBusy] = useState(false);
  const [inviteFeedback, setInviteFeedback] = useState<string | null>(null);
  const [privateLobbyAutoOpen, setPrivateLobbyAutoOpen] = useState(false);
  const [pendingInviteRoomCode, setPendingInviteRoomCode] = useState<string | null>(null);
  const [duelCountdown, setDuelCountdown] = useState<{
    step: number; // 3, 2, 1, 0 ('GO!')
    roomCode: string;
    hostName: string;
    guestName: string;
  } | null>(null);
  const [remoteLeaderboard, setRemoteLeaderboard] = useState<DailyLeaderboardRow[]>([]);
  const [remoteWeeklyLeaderboard, setRemoteWeeklyLeaderboard] = useState<WeeklyLeaderboardRow[]>([]);
  const [friends, setFriends] = useState<FriendEntry[]>(() => loadLocalFriends());
  const [friendPresences, setFriendPresences] = useState<Record<string, FriendPresenceRecord>>({});
  const [incomingInvites, setIncomingInvites] = useState<GameInviteRecord[]>([]);
  const [outgoingInvites, setOutgoingInvites] = useState<GameInviteRecord[]>([]);
  const [gameInviteBusy, setGameInviteBusy] = useState(false);
  const handledDeclinedInviteIdsRef = useRef<Set<string>>(new Set());
  const [dismissedNotificationIds, setDismissedNotificationIds] = useState<string[]>([]);
  const [localWeeklyProgress, setLocalWeeklyProgress] = useState<{ weekKey: string; distance: number }>(() => {
    const currentWeek = getCurrentWeekKey();
    try {
      const raw = typeof window !== 'undefined' ? window.localStorage.getItem('rgm_weekly_progress_v1') : null;
      if (raw) {
        const parsed = JSON.parse(raw) as { weekKey?: string; distance?: number };
        if (parsed.weekKey === currentWeek && typeof parsed.distance === 'number' && Number.isFinite(parsed.distance)) {
          return { weekKey: currentWeek, distance: Math.max(0, Math.round(parsed.distance)) };
        }
      }
    } catch {
      // Storage optional
    }
    return { weekKey: currentWeek, distance: 0 };
  });
  const localWeeklyProgressRef = useRef(localWeeklyProgress);
  localWeeklyProgressRef.current = localWeeklyProgress;
  const countdownTimersRef = useRef<number[]>([]);
  const duelCountdownRef = useRef(duelCountdown);
  duelCountdownRef.current = duelCountdown;
  const launchedInviteCodesRef = useRef<Set<string>>(new Set());

  // 4v4 Online Squad Matchmaking & Elimination State
  const [preferredTeam, setPreferredTeam] = useState<SquadTeamId>('alpha');
  const [preferredSlot, setPreferredSlot] = useState<SquadSlot>(1);
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [remoteMembers, setRemoteMembers] = useState<RemoteSquadMember[]>([]);
  const [connectingRoom, setConnectingRoom] = useState(false);
  const [openRooms, setOpenRooms] = useState<OpenSquadRoomSummary[]>([]);
  const [roomActionError, setRoomActionError] = useState<string | null>(null);
  const [cloudSaveSynced, setCloudSaveSynced] = useState(false);
  const cloudSyncTimerRef = useRef<number | null>(null);
  const cloudHydratedUidRef = useRef<string | null>(null);
  const [squadMatch, setSquadMatch] = useState<SquadMatchState>(() => {
    const initialSave = loadSaveData();
    return createSquadRoster({
      userTeam: 'alpha',
      userSlot: 1,
      userName: initialSave.playerName,
      userAvatar: initialSave.avatarStyle,
      userLevel: computeRunnerLevel(initialSave.totalDistance),
      userBestDistance: initialSave.bestDistance,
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
  const showDailyRewardRef = useRef(showDailyReward);
  showDailyRewardRef.current = showDailyReward;
  const showWelcomeGiftRef = useRef(showWelcomeGift);
  showWelcomeGiftRef.current = showWelcomeGift;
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
  const liveSyncInFlightRef = useRef(false);
  const liveSyncLastDurationMsRef = useRef(0);
  const liveSyncFailuresRef = useRef(0);
  const lastSoloAiIdRef = useRef<string | null>(
    (() => {
      try {
        return typeof window !== 'undefined'
          ? window.localStorage.getItem('rgm_last_solo_ai_id')
          : null;
      } catch {
        return null;
      }
    })(),
  );

  const scheduleCloudSave = useCallback((data: PersistentSaveData) => {
    const user = auth.currentUser;
    if (!user || !user.emailVerified) return;
    if (cloudSyncTimerRef.current !== null) {
      window.clearTimeout(cloudSyncTimerRef.current);
    }
    cloudSyncTimerRef.current = window.setTimeout(() => {
      cloudSyncTimerRef.current = null;
      const current = auth.currentUser;
      if (!current || !current.emailVerified || current.uid !== user.uid) return;
      void saveRunnerCloudSave(current.uid, data)
        .then(() => {
          setCloudSaveSynced(true);
        })
        .catch(() => {});
    }, 1100);
  }, []);

  const getCurrentSaveIdentity = useCallback((): SaveIdentity => {
    if (cgUserRef.current?.userId) {
      return { provider: 'crazygames', userId: cgUserRef.current.userId };
    }
    const fbUser = auth.currentUser;
    if (fbUser?.uid && fbUser.emailVerified && !isInsideCrazyGames()) {
      return { provider: 'google', userId: fbUser.uid };
    }
    return { provider: 'guest' };
  }, []);

  const updateSave = useCallback((next: PersistentSaveData, options?: { throttle?: boolean }) => {
    const autoLevel = getRunnerLevelFromSave(next);
    const normalized: PersistentSaveData = {
      ...next,
      difficulty: resolveDifficultyForLevel(autoLevel).id,
      weatherMode: 'auto',
      timeOfDay: next.timeOfDay ?? 'auto',
    };
    saveRef.current = normalized;
    setGlobalHapticIntensity(normalized.hapticIntensity ?? 'medium');
    setSave(normalized);
    const identity = getCurrentSaveIdentity();
    if (options?.throttle) {
      scheduleThrottledCoinSave(identity, normalized);
    } else {
      savePlayerSaveImmediate(identity, normalized);
    }
    persistSaveData(normalized);
    engineRef.current?.updateSaveData(normalized);
    if (gameStateRef.current !== 'playing') {
      scheduleCloudSave(normalized);
    }
  }, [getCurrentSaveIdentity, scheduleCloudSave]);

  const hydrateCloudSaveForUser = useCallback(
    (user: User) => {
      if (!user.emailVerified) return;
      if (cloudHydratedUidRef.current === user.uid) return;
      cloudHydratedUidRef.current = user.uid;
      void loadRunnerCloudSave(user.uid)
        .then((cloudSave) => {
          const merged = mergeCloudAndLocalSave(saveRef.current, cloudSave);
          updateSave(merged);
          return saveRunnerCloudSave(user.uid, merged);
        })
        .then(() => {
          setCloudSaveSynced(true);
        })
        .catch(() => {});
    },
    [updateSave],
  );

  useEffect(() => {
    setGlobalHapticIntensity(save.hapticIntensity ?? 'medium');
  }, [save.hapticIntensity]);

  // Initialize & dispose Live 1v1 Gameplay Voice Chat Controller (WebRTC + Firestore signaling)
  useEffect(() => {
    const controller = new LiveVoiceChatController();
    voiceChatRef.current = controller;
    const unsub = controller.subscribe((next) => {
      setVoiceState(next);
    });
    return () => {
      unsub();
      controller.dispose();
      voiceChatRef.current = null;
    };
  }, []);

  // Automatically start/refresh live voice session during active gameplay or pause, and close cleanly outside matches
  useEffect(() => {
    const controller = voiceChatRef.current;
    if (!controller) return;
    if (gameState !== 'playing' && gameState !== 'paused') {
      controller.endSession();
      return;
    }
    const localUid = authUser?.emailVerified ? authUser.uid : null;
    const onlineOpponent = localUid
      ? remoteMembers.find((m) => m.uid && m.uid !== localUid) ?? null
      : null;
    controller.startSession({
      matchId: activeRoomId && onlineOpponent ? activeRoomId : null,
      localUid,
      peerUid: onlineOpponent?.uid ?? null,
    });
  }, [gameState, activeRoomId, authUser, remoteMembers]);

  const handleToggleVoiceMic = useCallback(() => {
    soundEngine.unlock();
    void voiceChatRef.current?.toggleMic();
  }, []);

  const handleToggleVoiceSpeaker = useCallback(() => {
    soundEngine.unlock();
    voiceChatRef.current?.toggleSpeaker();
  }, []);

  const triggerHitFlash = useCallback((color: 'red' | 'cyan' | 'gold' | 'death') => {
    setHitFlash(color);
    if (flashTimerRef.current !== null) {
      window.clearTimeout(flashTimerRef.current);
    }
    const durationMs = color === 'death' ? 560 : color === 'gold' ? 210 : 170;
    flashTimerRef.current = window.setTimeout(() => {
      setHitFlash(null);
    }, durationMs);
  }, []);

  const triggerCoinEarned = useCallback(
    (amount: number, combo: number, multiplied: boolean) => {
      const nowMs = performance.now();
      coinEarnPendingAmountRef.current += amount;
      // Coalesce dense coin lines (8-12 coins/sec) into smooth 260ms HUD updates to prevent main-thread React re-render spikes
      if (nowMs - coinEarnLastEmitMsRef.current < 260) {
        return;
      }
      coinEarnLastEmitMsRef.current = nowMs;
      const batchAmount = coinEarnPendingAmountRef.current;
      coinEarnPendingAmountRef.current = 0;
      coinEarnSeqRef.current += 1;
      setCoinEarnEvent({
        id: coinEarnSeqRef.current,
        amount: batchAmount,
        combo,
        multiplied,
      });
      if (coinEarnTimerRef.current !== null) {
        window.clearTimeout(coinEarnTimerRef.current);
      }
      coinEarnTimerRef.current = window.setTimeout(() => {
        coinEarnPendingAmountRef.current = 0;
        setCoinEarnEvent(null);
      }, 680);
    },
    [],
  );

  const handlePreloadEnvironmentAssets = useCallback(
    (onProgress: (snapshot: TexturePreloadProgress) => void) => {
      if (!engineRef.current) return Promise.resolve();
      return engineRef.current.preloadEnvironmentTextures(onProgress);
    },
    [],
  );

  const cleanupRoomListener = useCallback(() => {
    if (roomUnsubRef.current) {
      roomUnsubRef.current();
      roomUnsubRef.current = null;
    }
  }, []);

  const clearDuelCountdownTimers = useCallback(() => {
    for (const id of countdownTimersRef.current) {
      window.clearTimeout(id);
    }
    countdownTimersRef.current = [];
  }, []);

  // Finalize 1v1 match when either Alpha or Bravo reaches 0 alive
  const finalizeCompletedMatch = useCallback(
    (finalMatch: SquadMatchState, crashStats?: RunStats) => {
      if (matchFinalizedRef.current) return;
      matchFinalizedRef.current = true;
      clearDuelCountdownTimers();
      duelCountdownRef.current = null;
      setDuelCountdown(null);
      engineRef.current?.setRenderActive(false);

      const oppSum = computeTeamSummary(finalMatch.runners, getOpponentTeam(finalMatch.userTeam));
      const yourSumPre = computeTeamSummary(finalMatch.runners, finalMatch.userTeam);
      const userWon = oppSum.totalCount > 0 && finalMatch.winningTeam === finalMatch.userTeam;
      const liveEngineStats = engineRef.current?.getCurrentRunStats();
      let resolvedStats = crashStats ?? localFinalStatsRef.current;

      if (!resolvedStats) {
        engineRef.current?.completeSquadVictory();
        if (liveEngineStats) {
          const outcome = recordRunOutcome(
            saveRef.current,
            liveEngineStats.score,
            liveEngineStats.distance,
            liveEngineStats.coinsEarned,
            undefined,
            liveEngineStats.topSpeedKmh,
            {
              nearMisses: liveEngineStats.nearMisses,
              eventsSurvived: liveEngineStats.eventsSurvived,
              bestStuntCombo: liveEngineStats.bestStuntCombo,
              obstaclesJumped: liveEngineStats.obstaclesJumped,
            },
          );
          updateSave(outcome.save);
          resolvedStats = {
            ...liveEngineStats,
            isNewHighScore: outcome.isNewHighScore,
          };
        }
      }

      const reconciledLocalDist = Math.max(
        0,
        Math.round(resolvedStats?.distance ?? 0),
        Math.round(liveEngineStats?.distance ?? 0),
        Math.round(hudRef.current.distance ?? 0),
        Math.round(yourSumPre.members[0]?.distance ?? 0),
      );
      const fallbackStats: RunStats = {
        score: Math.max(resolvedStats?.score ?? 0, liveEngineStats?.score ?? 0, hudRef.current.score),
        distance: reconciledLocalDist,
        coinsEarned: Math.max(
          resolvedStats?.coinsEarned ?? 0,
          liveEngineStats?.coinsEarned ?? 0,
          hudRef.current.runCoins,
        ),
        topSpeedKmh: Math.max(
          resolvedStats?.topSpeedKmh ?? 0,
          liveEngineStats?.topSpeedKmh ?? 0,
          hudRef.current.speedKmh,
        ),
        isNewHighScore: Boolean(resolvedStats?.isNewHighScore),
        revivedOnce: Boolean(resolvedStats?.revivedOnce),
        nearMisses: resolvedStats?.nearMisses ?? liveEngineStats?.nearMisses,
        eventsSurvived: resolvedStats?.eventsSurvived ?? liveEngineStats?.eventsSurvived,
        bestStuntCombo: resolvedStats?.bestStuntCombo ?? liveEngineStats?.bestStuntCombo,
        obstaclesJumped: resolvedStats?.obstaclesJumped ?? liveEngineStats?.obstaclesJumped,
      };
      const syncedFinalMatch: SquadMatchState = {
        ...finalMatch,
        runners: finalMatch.runners.map((r) =>
          r.isLocalPlayer
            ? { ...r, distance: Math.max(Math.round(r.distance), reconciledLocalDist) }
            : r,
        ),
      };

      const opponentRunner = syncedFinalMatch.runners.find((r) => r.team !== syncedFinalMatch.userTeam);
      const afterSquadSaveBase =
        oppSum.totalCount > 0
          ? recordSquadMatchResult(saveRef.current, userWon, SQUAD_WIN_BONUS_COINS)
          : saveRef.current;
      const afterSquadSave = appendMatchHistory(afterSquadSaveBase, {
        result: oppSum.totalCount > 0 ? (userWon ? 'WIN' : 'DEFEAT') : 'SOLO',
        score: fallbackStats.score,
        distance: fallbackStats.distance,
        topSpeedKmh: fallbackStats.topSpeedKmh,
        coinsEarned: fallbackStats.coinsEarned + (userWon ? SQUAD_WIN_BONUS_COINS : 0),
        opponentName: opponentRunner?.playerName ?? 'SOLO PRACTICE',
      });
      updateSave(afterSquadSave);

      const alphaSum = computeTeamSummary(syncedFinalMatch.runners, 'alpha');
      const bravoSum = computeTeamSummary(syncedFinalMatch.runners, 'bravo');
      if (syncedFinalMatch.winningTeam && oppSum.totalCount > 0 && auth.currentUser) {
        const displayPhoto =
          afterSquadSave.avatarSource === 'google' ? afterSquadSave.photoUrl : '';
        void finalizeSquadMatchInFirestore({
          matchId: syncedFinalMatch.matchId,
          winningTeam: syncedFinalMatch.winningTeam,
          alphaAliveCount: alphaSum.aliveCount,
          bravoAliveCount: bravoSum.aliveCount,
          playerDistance: fallbackStats.distance,
          playerWon: userWon,
          playerName: afterSquadSave.playerName,
          avatarId: afterSquadSave.avatarStyle,
          avatarSource: afterSquadSave.avatarSource,
          photoUrl: displayPhoto,
          equippedAvatarId: afterSquadSave.equippedAvatarId,
          equippedAvatarFrameId: afterSquadSave.equippedAvatarFrameId,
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
                afterSquadSave.equippedAvatarId,
                afterSquadSave.equippedAvatarFrameId,
              );
            }
            return null;
          })
          .then((profile) => {
            if (profile) setRunnerProfile(profile);
          })
          .catch(() => {});
      }

      squadMatchRef.current = syncedFinalMatch;
      setSquadMatch(syncedFinalMatch);
      setRunStats(fallbackStats);
      gameStateRef.current = 'gameover';
      setGameState('gameover');
      cgGameplayStop();
      if (userWon || fallbackStats.isNewHighScore) {
        cgHappytime();
      }
      scheduleCloudSave(afterSquadSave);
      void maybeShowCrazyGamesMidgameAd();
    },
    [clearDuelCountdownTimers, scheduleCloudSave, updateSave],
  );

  const authResolvedRef = useRef(Boolean(auth.currentUser));

  // Initialize Firebase connection probe, handle Google OAuth redirect return (Android APK/Web), & subscribe to Auth
  useEffect(() => {
    void testFirestoreConnection();
    void completeGoogleRedirectSignIn()
      .then((redirectUser) => {
        const wasPendingRedirect = initialAuthRedirectPendingRef.current;
        initialAuthRedirectPendingRef.current = false;
        if (!redirectUser) {
          if (
            wasPendingRedirect &&
            !auth.currentUser &&
            !saveRef.current.hasEnteredLobby &&
            gameStateRef.current === 'loading'
          ) {
            gameStateRef.current = 'splash';
            setGameState('splash');
          }
          return;
        }
        setSplashAuthError(null);
        setAuthUser(redirectUser);
        const withAuth = applyGoogleAuthToSave(
          saveRef.current,
          redirectUser.displayName,
          redirectUser.photoURL,
          true,
        );
        const syncedSave = markLobbySessionEntered(withAuth);
        updateSave(syncedSave);
        // Never interrupt the full-screen Intro while it plays; only auto-advance out of Login ('splash')
        if (gameStateRef.current === 'splash') {
          setLoadingMode('startup');
          gameStateRef.current = 'loading';
          setGameState('loading');
        }
      })
      .catch((err) => {
        const wasPendingRedirect = initialAuthRedirectPendingRef.current;
        initialAuthRedirectPendingRef.current = false;
        console.warn('Google redirect sign-in completion failed:', err);
        setSplashAuthError(formatGoogleAuthError(err));
        if (
          wasPendingRedirect &&
          !auth.currentUser &&
          !saveRef.current.hasEnteredLobby &&
          gameStateRef.current === 'loading'
        ) {
          gameStateRef.current = 'splash';
          setGameState('splash');
        }
      });

    const unsub = subscribeAuth((user) => {
      authResolvedRef.current = true;
      setAuthUser(user);
      if (user) {
        initialAuthRedirectPendingRef.current = false;
        setSplashAuthError(null);
        const withAuth = applyGoogleAuthToSave(
          saveRef.current,
          user.displayName,
          user.photoURL,
          false,
        );
        const syncedSave = markLobbySessionEntered(withAuth);
        if (
          syncedSave.playerName !== saveRef.current.playerName ||
          syncedSave.photoUrl !== saveRef.current.photoUrl ||
          syncedSave.avatarSource !== saveRef.current.avatarSource ||
          syncedSave.hasEnteredLobby !== saveRef.current.hasEnteredLobby
        ) {
          updateSave(syncedSave);
        }
        // Once signed in on Login screen, immediately remove Login page and move to Loading; never cut off Intro
        if (gameStateRef.current === 'splash') {
          setLoadingMode('startup');
          gameStateRef.current = 'loading';
          setGameState('loading');
        }
        hydrateCloudSaveForUser(user);
        void ensureRunnerProfile(
          user,
          syncedSave.playerName,
          syncedSave.avatarStyle,
          syncedSave.avatarSource,
          syncedSave.photoUrl,
          syncedSave.equippedAvatarId,
          syncedSave.equippedAvatarFrameId,
        )
          .then((profile) => {
            setRunnerProfile(profile);
            if (
              user.emailVerified &&
              (syncedSave.todayDistance > profile.todayDistance ||
                syncedSave.equippedAvatarId !== (profile.equippedAvatarId ?? '') ||
                syncedSave.equippedAvatarFrameId !== (profile.equippedAvatarFrameId ?? ''))
            ) {
              return syncDailyLeaderboardEntry({
                dayKey: getTodayDateKey(),
                playerName: syncedSave.playerName,
                avatarId: syncedSave.avatarStyle,
                photoUrl: syncedSave.avatarSource === 'google' ? syncedSave.photoUrl : '',
                avatarSource: syncedSave.avatarSource,
                equippedAvatarId: syncedSave.equippedAvatarId,
                equippedAvatarFrameId: syncedSave.equippedAvatarFrameId,
                todayDistance: syncedSave.todayDistance,
                bestDistance: Math.max(syncedSave.bestDistance, profile.bestDistance),
                matchesWon: Math.max(syncedSave.matchesWon, profile.matchesWon),
              });
            }
            return undefined;
          })
          .catch(() => {});
      } else {
        cloudHydratedUidRef.current = null;
        setCloudSaveSynced(false);
        setRunnerProfile(null);
        setRemoteChatMessages([]);
        setRemoteLeaderboard([]);
        setRemoteWeeklyLeaderboard([]);
      }
    });
    return () => {
      unsub();
      cleanupRoomListener();
      if (cloudSyncTimerRef.current !== null) {
        window.clearTimeout(cloudSyncTimerRef.current);
      }
    };
  }, [cleanupRoomListener, hydrateCloudSaveForUser, updateSave]);

  // Subscribe to Global Lobby Chat, Active 1v1 Invite Rooms & Today's Distance Leaderboard when signed in with Google.
  // Automatically suspended while actively playing so slow/unstable networks & reconnect bursts NEVER stutter 3D gameplay.
  const suspendLobbyNetworkSync = shouldSuspendLobbyNetworkSync(gameState);
  useEffect(() => {
    if (!authUser || !authUser.emailVerified) {
      setRemoteInviteRooms({});
      return undefined;
    }
    if (suspendLobbyNetworkSync) {
      return undefined;
    }
    const todayKey = save.todayDateKey || getTodayDateKey();
    const weekKey = getCurrentWeekKey();
    const unsubChat = subscribeLobbyChat(
      (messages) => {
        setRemoteChatMessages((prev) => {
          if (prev.length > 0 && messages.length > prev.length) {
            const newest = messages[messages.length - 1];
            if (newest && newest.uid !== authUser.uid) {
              soundEngine.playChatMessage(false);
            }
          }
          return messages;
        });
        setChatError(null);
      },
      (err) => {
        setChatError(err.message);
      },
    );
    const unsubInviteRooms = subscribeActiveInviteRooms((roomsByCode) => {
      setRemoteInviteRooms(roomsByCode);
    });
    const unsubLeaderboard = subscribeDailyLeaderboard(
      todayKey,
      (entries) => {
        setRemoteLeaderboard(entries);
      },
    );
    const unsubWeekly = subscribeWeeklyLeaderboard(
      weekKey,
      (entries) => {
        setRemoteWeeklyLeaderboard(entries);
      },
    );
    const unsubFriends = subscribeFriendsList(
      authUser.uid,
      (remoteFriends) => {
        setFriends((prev) => {
          const byUid = new Map<string, FriendEntry>();
          for (const f of prev) byUid.set(f.friendUid, f);
          for (const rf of remoteFriends) byUid.set(rf.friendUid, rf);
          const merged = Array.from(byUid.values()).sort((a, b) => b.addedAtMs - a.addedAtMs);
          saveLocalFriends(merged);
          return merged;
        });
      },
    );
    return () => {
      unsubChat();
      unsubInviteRooms();
      unsubLeaderboard();
      unsubWeekly();
      unsubFriends();
    };
  }, [authUser, save.todayDateKey, suspendLobbyNetworkSync]);

  // Publish real-time online / in-match presence heartbeat for signed-in Google players
  useEffect(() => {
    if (!authUser || !authUser.emailVerified) return undefined;
    const status = gameState === 'playing' ? 'in_match' : 'online';
    void updateMyPresence({ online: true, status });

    const intervalId = window.setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        void updateMyPresence({
          online: true,
          status: gameStateRef.current === 'playing' ? 'in_match' : 'online',
        });
      }
    }, PRESENCE_HEARTBEAT_MS);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void updateMyPresence({
          online: true,
          status: gameStateRef.current === 'playing' ? 'in_match' : 'online',
        });
      } else {
        void updateMyPresence({ online: false, status: 'offline' });
      }
    };
    const onPageHide = () => {
      void updateMyPresence({ online: false, status: 'offline' });
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [authUser, gameState]);

  // Subscribe to online presence for saved friends (only in lobby/matchmaking so gameplay stays zero-jitter)
  const friendUidsKey = useMemo(
    () =>
      friends
        .map((f) => f.friendUid)
        .filter((u) => Boolean(u) && u !== 'local_guest')
        .sort()
        .join(','),
    [friends],
  );
  useEffect(() => {
    if (!authUser?.emailVerified || suspendLobbyNetworkSync || !friendUidsKey) {
      if (!authUser?.emailVerified) setFriendPresences({});
      return undefined;
    }
    const uids = friendUidsKey.split(',').filter(Boolean);
    return subscribeFriendPresences(uids, (byUid) => {
      setFriendPresences(byUid);
    });
  }, [authUser?.emailVerified, friendUidsKey, suspendLobbyNetworkSync]);

  // Subscribe to direct PUBG-style incoming & outgoing 1v1 game invites
  useEffect(() => {
    if (!authUser?.emailVerified || suspendLobbyNetworkSync) {
      if (!authUser?.emailVerified) {
        setIncomingInvites([]);
        setOutgoingInvites([]);
      }
      return undefined;
    }
    const unsubIn = subscribeIncomingGameInvites(authUser.uid, setIncomingInvites);
    const unsubOut = subscribeOutgoingGameInvites(authUser.uid, setOutgoingInvites);
    return () => {
      unsubIn();
      unsubOut();
    };
  }, [authUser?.emailVerified, authUser?.uid, suspendLobbyNetworkSync]);

  // Subscribe to open waiting 1v1 rooms while inside the Online Arena modal
  useEffect(() => {
    if (gameState !== 'matchmaking' || !authUser?.emailVerified) {
      setOpenRooms([]);
      return undefined;
    }
    const unsubRooms = subscribeOpenSquadMatches((rooms) => {
      setOpenRooms(rooms);
    });
    return () => unsubRooms();
  }, [authUser?.emailVerified, gameState]);

  // Synchronized 3-2-1-GO transition into 1v1 Duel Gameplay for both Host and Guest
  const launchSynchronizedInviteDuel = useCallback(
    (room: InviteRoomRecord, options?: { skipMarkStarted?: boolean }) => {
      if (launchedInviteCodesRef.current.has(room.roomCode)) return;
      launchedInviteCodesRef.current.add(room.roomCode);

      clearDuelCountdownTimers();
      cleanupRoomListener();
      if (activeRoomIdRef.current) {
        void leaveSquadRoom(activeRoomIdRef.current);
      }
      // Clear any stale matchmaking room/member state so stepSquadMatch can NEVER fire an instant WIN
      activeRoomIdRef.current = null;
      setActiveRoomId(null);
      remoteMembersRef.current = [];
      setRemoteMembers([]);
      liveSyncInFlightRef.current = false;
      liveSyncFailuresRef.current = 0;
      liveSyncLastDurationMsRef.current = 0;

      setHostedRoomCode(null);
      setInviteFeedback(null);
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
      lastAnnouncedRankTierRef.current = 1;
      runStartTotalDistanceRef.current = saveRef.current.totalDistance;
      lastAnnouncedLevelRef.current = computeRunnerLevel(saveRef.current.totalDistance);
      setLevelUpQueue([]);

      const s = saveRef.current;
      const selfUid = auth.currentUser?.uid ?? 'local_guest';
      const duelRoster = buildDuelRosterFromInviteRoom(room, selfUid, s);
      squadMatchRef.current = duelRoster;
      setSquadMatch(duelRoster);

      const isVerifiedRealDuel =
        Boolean(auth.currentUser?.emailVerified) &&
        Boolean(room.guestUid) &&
        room.guestUid !== 'local_challenger';
      const duelMatchId = duelRoster.matchId;

      if (isVerifiedRealDuel && duelMatchId) {
        activeRoomIdRef.current = duelMatchId;
        setActiveRoomId(duelMatchId);
        const isHost = selfUid === room.hostUid;
        const localPhoto =
          s.avatarSource === 'google'
            ? sanitizePhotoUrl(s.photoUrl || auth.currentUser?.photoURL)
            : '';
        void ensureAndJoinInviteDuelRoom({
          matchId: duelMatchId,
          isHost,
          difficulty: resolveEffectiveDifficulty(s).id,
          team: isHost ? 'alpha' : 'bravo',
          playerName: s.playerName,
          avatarId: s.avatarStyle,
          photoUrl: localPhoto,
          avatarSource: s.avatarSource,
          equippedAvatarId: s.equippedAvatarId,
          equippedAvatarFrameId: s.equippedAvatarFrameId,
          bestDistance: s.bestDistance,
        });

        const unsubDuel = subscribeSquadRoom(
          duelMatchId,
          (liveRoom) => {
            if (
              liveRoom &&
              liveRoom.status === 'finished' &&
              (liveRoom.winningTeam === 'alpha' || liveRoom.winningTeam === 'bravo') &&
              gameStateRef.current === 'playing' &&
              !matchFinalizedRef.current
            ) {
              finalizeCompletedMatch({
                ...squadMatchRef.current,
                winningTeam: liveRoom.winningTeam,
              });
            }
          },
          (members) => {
            setRemoteMembers(members);
            remoteMembersRef.current = members;
            if (
              gameStateRef.current === 'playing' &&
              !matchFinalizedRef.current &&
              duelCountdownRef.current === null
            ) {
              const dist = localEliminatedRef.current
                ? (localFinalStatsRef.current?.distance ?? hudRef.current.distance)
                : hudRef.current.distance;
              const nextMatch = stepSquadMatch(
                squadMatchRef.current,
                0.05,
                dist,
                !localEliminatedRef.current,
                members,
              );
              squadMatchRef.current = nextMatch;
              setSquadMatch(nextMatch);
              if (nextMatch.winningTeam !== null) {
                finalizeCompletedMatch(nextMatch);
              }
            }
          },
        );
        roomUnsubRef.current = unsubDuel;
      }

      engineRef.current?.setArenaBillboardSubtitle(
        options?.skipMarkStarted ? '1V1 FRIEND DUEL' : `1V1 DUEL · ROOM ${room.roomCode}`,
      );
      const initialCountdown = {
        step: 3,
        roomCode: room.roomCode,
        hostName: room.hostName,
        guestName: room.guestName || s.playerName,
      };
      duelCountdownRef.current = initialCountdown;
      setDuelCountdown(initialCountdown);
      gameStateRef.current = 'playing';
      setGameState('playing');
      engineRef.current?.setRenderActive(true);

      soundEngine.unlock();
      soundEngine.playOpponentFound();
      soundEngine.playMatchCountdownTick(false);

      const t2 = window.setTimeout(() => {
        if (gameStateRef.current !== 'playing' || matchFinalizedRef.current) return;
        setDuelCountdown((prev) => {
          const next = prev ? { ...prev, step: 2 } : null;
          duelCountdownRef.current = next;
          return next;
        });
        soundEngine.playMatchCountdownTick(false);
      }, 850);
      const t1 = window.setTimeout(() => {
        if (gameStateRef.current !== 'playing' || matchFinalizedRef.current) return;
        setDuelCountdown((prev) => {
          const next = prev ? { ...prev, step: 1 } : null;
          duelCountdownRef.current = next;
          return next;
        });
        soundEngine.playMatchCountdownTick(false);
      }, 1700);
      const tGo = window.setTimeout(() => {
        if (gameStateRef.current !== 'playing' || matchFinalizedRef.current) return;
        setDuelCountdown((prev) => {
          const next = prev ? { ...prev, step: 0 } : null;
          duelCountdownRef.current = next;
          return next;
        });
        soundEngine.playMatchCountdownTick(true);
        engineRef.current?.startNewRun();
        if (!options?.skipMarkStarted) {
          void markDuelInviteRoomStarted(room.roomCode);
        }
      }, 2550);
      const tClear = window.setTimeout(() => {
        duelCountdownRef.current = null;
        setDuelCountdown(null);
      }, 3150);

      countdownTimersRef.current = [t2, t1, tGo, tClear];
    },
    [cleanupRoomListener, clearDuelCountdownTimers, finalizeCompletedMatch],
  );

  // Host real-time listener: auto-transition into 1v1 Gameplay + 3-2-1 countdown the moment a rival joins!
  useEffect(() => {
    if (!hostedRoomCode || !authUser?.emailVerified) return undefined;
    const unsub = subscribeInviteRoom(hostedRoomCode, (room) => {
      if (!room) return;
      if (room.status === 'ready' && Boolean(room.guestUid)) {
        launchSynchronizedInviteDuel(room);
      } else if (room.status === 'expired') {
        setHostedRoomCode(null);
        setInviteFeedback(`Room ${hostedRoomCode} expired after 5 minutes.`);
      } else if (room.status === 'cancelled') {
        setHostedRoomCode(null);
        setInviteFeedback(`Room ${hostedRoomCode} was cancelled.`);
      }
    });
    return () => unsub();
  }, [authUser?.emailVerified, hostedRoomCode, launchSynchronizedInviteDuel]);

  const launchSquadMatchInternal = useCallback((skipRemoteStatusUpdate = false) => {
    clearDuelCountdownTimers();
    duelCountdownRef.current = null;
    setDuelCountdown(null);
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
    lastAnnouncedRankTierRef.current = 1;
    runStartTotalDistanceRef.current = saveRef.current.totalDistance;
    lastAnnouncedLevelRef.current = computeRunnerLevel(saveRef.current.totalDistance);
    setLevelUpQueue([]);

    const s = saveRef.current;
    const localLivePhoto =
      s.avatarSource === 'google' ? sanitizePhotoUrl(s.photoUrl || auth.currentUser?.photoURL) : '';
    const hasRealOpponent = remoteMembersRef.current.some(
      (m) => m.uid !== auth.currentUser?.uid && m.team !== preferredTeamRef.current,
    );

    let readyRoster: SquadMatchState;
    let billboardSubtitle: string;

    if (!hasRealOpponent && hostedRoomCode) {
      // Never auto-fill or launch an AI bot while hosting a private invite room
      return;
    }

    if (hasRealOpponent) {
      readyRoster = createSquadRoster({
        matchId: activeRoomIdRef.current,
        userUid: auth.currentUser?.uid,
        userTeam: preferredTeamRef.current,
        userSlot: preferredSlotRef.current,
        userName: s.playerName,
        userAvatar: s.avatarStyle,
        userPhotoUrl: localLivePhoto,
        userAvatarSource: s.avatarSource,
        userEquippedAvatarId: s.equippedAvatarId,
        userEquippedAvatarFrameId: s.equippedAvatarFrameId,
        userLevel: computeRunnerLevel(s.totalDistance),
        userBestDistance: s.bestDistance,
        remoteMembers: remoteMembersRef.current,
      });
      billboardSubtitle = '1V1 ONLINE DUEL ARENA · LIVE';
    } else {
      const solo = createSoloAiMatchRoster({
        userUid: auth.currentUser?.uid,
        userTeam: preferredTeamRef.current,
        userName: s.playerName,
        userAvatar: s.avatarStyle,
        userPhotoUrl: localLivePhoto,
        userAvatarSource: s.avatarSource,
        userEquippedAvatarId: s.equippedAvatarId,
        userEquippedAvatarFrameId: s.equippedAvatarFrameId,
        userLevel: computeRunnerLevel(s.totalDistance),
        userBestDistance: s.bestDistance,
        previousAiId: lastSoloAiIdRef.current,
      });
      lastSoloAiIdRef.current = solo.aiOpponent.id;
      try {
        window.localStorage.setItem('rgm_last_solo_ai_id', solo.aiOpponent.id);
      } catch {
        // Storage optional in private WebViews
      }
      readyRoster = solo.roster;
      billboardSubtitle = `1V1 SOLO VS ${solo.aiOpponent.playerName} · LIVE`;
    }

    squadMatchRef.current = readyRoster;
    setSquadMatch(readyRoster);

    if (
      hasRealOpponent &&
      !skipRemoteStatusUpdate &&
      activeRoomIdRef.current &&
      auth.currentUser?.emailVerified
    ) {
      void startOnlineSquadRoom(activeRoomIdRef.current).catch(() => {});
    }

    engineRef.current?.setArenaBillboardSubtitle(billboardSubtitle);
    gameStateRef.current = 'playing';
    setGameState('playing');
    engineRef.current?.startNewRun();
  }, [clearDuelCountdownTimers, hostedRoomCode]);

  const handleLaunchSquadMatch = useCallback(() => {
    launchSquadMatchInternal(false);
  }, [launchSquadMatchInternal]);

  // Open Real-User 4v4 Online Squad Matchmaking & Team Select Modal
  const handleOpenMatchmaking = useCallback(() => {
    cleanupRoomListener();
    if (activeRoomIdRef.current) {
      void leaveSquadRoom(activeRoomIdRef.current);
    }
    setShowShop(false);
    setShowExitConfirm(false);
    setRoomActionError(null);
    setInviteFeedback(null);
    setRunStats(null);
    setLocalEliminated(false);
    setLocalRevivedOnce(false);
    setLocalFinalStats(null);
    localEliminatedRef.current = false;
    localFinalStatsRef.current = null;
    matchFinalizedRef.current = false;
    setRemoteMembers([]);
    remoteMembersRef.current = [];
    setActiveRoomId(null);
    activeRoomIdRef.current = null;

    if (gameStateRef.current === 'gameover' || gameStateRef.current === 'paused') {
      engineRef.current?.returnToTitle();
    }

    const s = saveRef.current;
    const localLivePhoto =
      s.avatarSource === 'google' ? sanitizePhotoUrl(s.photoUrl || auth.currentUser?.photoURL) : '';
    const localLevel = computeRunnerLevel(s.totalDistance);
    const initialRoster = createSquadRoster({
      userUid: auth.currentUser?.uid,
      userTeam: preferredTeamRef.current,
      userSlot: preferredSlotRef.current,
      userName: s.playerName,
      userAvatar: s.avatarStyle,
      userPhotoUrl: localLivePhoto,
      userAvatarSource: s.avatarSource,
      userEquippedAvatarId: s.equippedAvatarId,
      userEquippedAvatarFrameId: s.equippedAvatarFrameId,
      userLevel: localLevel,
      userBestDistance: s.bestDistance,
    });
    squadMatchRef.current = initialRoster;
    setSquadMatch(initialRoster);
    gameStateRef.current = 'matchmaking';
    setGameState('matchmaking');

    if (auth.currentUser && auth.currentUser.emailVerified) {
      setConnectingRoom(true);
      void findOrJoinOpenSquadRoom({
        difficulty: resolveEffectiveDifficulty(saveRef.current).id,
        preferredTeam: preferredTeamRef.current,
        preferredSlot: preferredSlotRef.current,
        playerName: saveRef.current.playerName,
        avatarId: saveRef.current.avatarStyle,
        photoUrl: localLivePhoto,
        avatarSource: saveRef.current.avatarSource,
        equippedAvatarId: saveRef.current.equippedAvatarId,
        equippedAvatarFrameId: saveRef.current.equippedAvatarFrameId,
        bestDistance: saveRef.current.bestDistance,
      })
        .then((res) => {
          if (gameStateRef.current !== 'matchmaking') {
            if (res.matchId) void leaveSquadRoom(res.matchId);
            return;
          }
          setPreferredTeam(res.team);
          preferredTeamRef.current = res.team;
          setPreferredSlot(res.slot);
          preferredSlotRef.current = res.slot;
          setActiveRoomId(res.matchId);
          activeRoomIdRef.current = res.matchId;

          if (res.matchId) {
            const unsub = subscribeSquadRoom(
              res.matchId,
              (room) => {
                if (
                  room &&
                  room.status === 'active' &&
                  gameStateRef.current === 'matchmaking'
                ) {
                  launchSquadMatchInternal(true);
                } else if (
                  room &&
                  room.status === 'finished' &&
                  (room.winningTeam === 'alpha' || room.winningTeam === 'bravo') &&
                  gameStateRef.current === 'playing' &&
                  !matchFinalizedRef.current
                ) {
                  finalizeCompletedMatch({
                    ...squadMatchRef.current,
                    winningTeam: room.winningTeam,
                  });
                }
              },
              (members) => {
                setRemoteMembers(members);
                remoteMembersRef.current = members;
                if (gameStateRef.current === 'matchmaking') {
                  const curSave = saveRef.current;
                  const curPhoto =
                    curSave.avatarSource === 'google'
                      ? sanitizePhotoUrl(curSave.photoUrl || auth.currentUser?.photoURL)
                      : '';
                  const syncedRoster = createSquadRoster({
                    matchId: res.matchId,
                    userUid: auth.currentUser?.uid,
                    userTeam: preferredTeamRef.current,
                    userSlot: preferredSlotRef.current,
                    userName: curSave.playerName,
                    userAvatar: curSave.avatarStyle,
                    userPhotoUrl: curPhoto,
                    userAvatarSource: curSave.avatarSource,
                    userEquippedAvatarId: curSave.equippedAvatarId,
                    userEquippedAvatarFrameId: curSave.equippedAvatarFrameId,
                    userLevel: localLevel,
                    userBestDistance: curSave.bestDistance,
                    remoteMembers: members,
                  });
                  squadMatchRef.current = syncedRoster;
                  setSquadMatch(syncedRoster);
                } else if (
                  gameStateRef.current === 'playing' &&
                  !matchFinalizedRef.current &&
                  duelCountdownRef.current === null
                ) {
                  const dist = localEliminatedRef.current
                    ? (localFinalStatsRef.current?.distance ?? hudRef.current.distance)
                    : hudRef.current.distance;
                  const nextMatch = stepSquadMatch(
                    squadMatchRef.current,
                    0.05,
                    dist,
                    !localEliminatedRef.current,
                    members,
                  );
                  squadMatchRef.current = nextMatch;
                  setSquadMatch(nextMatch);
                  if (nextMatch.winningTeam !== null) {
                    finalizeCompletedMatch(nextMatch);
                  }
                }
              },
            );
            roomUnsubRef.current = unsub;
          }
        })
        .catch(() => {
          // Real matchmaking scan can be retried cleanly without faking bots
        })
        .finally(() => {
          setConnectingRoom(false);
        });
    } else {
      setConnectingRoom(false);
    }
  }, [cleanupRoomListener, finalizeCompletedMatch, launchSquadMatchInternal]);

  const handlePlayAgain = useCallback(() => {
    if (isSoloAiMatch(squadMatchRef.current)) {
      launchSquadMatchInternal(true);
      return;
    }
    handleOpenMatchmaking();
  }, [handleOpenMatchmaking, launchSquadMatchInternal]);

  const handleSelectTeamSlot = useCallback((team: SquadTeamId, slot: SquadSlot) => {
    setPreferredTeam(team);
    preferredTeamRef.current = team;
    setPreferredSlot(slot);
    preferredSlotRef.current = slot;

    const s = saveRef.current;
    const localLivePhoto =
      s.avatarSource === 'google' ? sanitizePhotoUrl(s.photoUrl || auth.currentUser?.photoURL) : '';
    const updatedRoster = createSquadRoster({
      matchId: activeRoomIdRef.current,
      userUid: auth.currentUser?.uid,
      userTeam: team,
      userSlot: slot,
      userName: s.playerName,
      userAvatar: s.avatarStyle,
      userPhotoUrl: localLivePhoto,
      userAvatarSource: s.avatarSource,
      userEquippedAvatarId: s.equippedAvatarId,
      userEquippedAvatarFrameId: s.equippedAvatarFrameId,
      userLevel: computeRunnerLevel(s.totalDistance),
      userBestDistance: s.bestDistance,
      remoteMembers: remoteMembersRef.current,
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
        photoUrl: localLivePhoto,
        avatarSource: saveRef.current.avatarSource,
        equippedAvatarId: saveRef.current.equippedAvatarId,
        equippedAvatarFrameId: saveRef.current.equippedAvatarFrameId,
        bestDistance: saveRef.current.bestDistance,
      }).catch(() => {});
    }
  }, []);

  const handleJoinOpenSquadRoom = useCallback(
    async (targetMatchId: string) => {
      if (!auth.currentUser?.emailVerified) return;
      setRoomActionError(null);
      setConnectingRoom(true);
      const prevRoomId = activeRoomIdRef.current;
      cleanupRoomListener();
      if (prevRoomId && prevRoomId !== targetMatchId) {
        void leaveSquadRoom(prevRoomId);
      }

      const s = saveRef.current;
      const localLivePhoto =
        s.avatarSource === 'google' ? sanitizePhotoUrl(s.photoUrl || auth.currentUser?.photoURL) : '';
      const localLevel = computeRunnerLevel(s.totalDistance);

      try {
        const res = await joinOpenSquadMatch({
          matchId: targetMatchId,
          preferredTeam: preferredTeamRef.current,
          playerName: s.playerName,
          avatarId: s.avatarStyle,
          photoUrl: localLivePhoto,
          avatarSource: s.avatarSource,
          equippedAvatarId: s.equippedAvatarId,
          equippedAvatarFrameId: s.equippedAvatarFrameId,
          bestDistance: s.bestDistance,
        });
        if (gameStateRef.current !== 'matchmaking') {
          void leaveSquadRoom(res.matchId);
          return;
        }
        setPreferredTeam(res.team);
        preferredTeamRef.current = res.team;
        setPreferredSlot(res.slot);
        preferredSlotRef.current = res.slot;
        setActiveRoomId(res.matchId);
        activeRoomIdRef.current = res.matchId;

        const unsub = subscribeSquadRoom(
          res.matchId,
          (room) => {
            if (room && room.status === 'active' && gameStateRef.current === 'matchmaking') {
              launchSquadMatchInternal(true);
            } else if (
              room &&
              room.status === 'finished' &&
              (room.winningTeam === 'alpha' || room.winningTeam === 'bravo') &&
              gameStateRef.current === 'playing' &&
              !matchFinalizedRef.current
            ) {
              finalizeCompletedMatch({
                ...squadMatchRef.current,
                winningTeam: room.winningTeam,
              });
            }
          },
          (members) => {
            setRemoteMembers(members);
            remoteMembersRef.current = members;
            if (gameStateRef.current === 'matchmaking') {
              const curSave = saveRef.current;
              const curPhoto =
                curSave.avatarSource === 'google'
                  ? sanitizePhotoUrl(curSave.photoUrl || auth.currentUser?.photoURL)
                  : '';
              const syncedRoster = createSquadRoster({
                matchId: res.matchId,
                userUid: auth.currentUser?.uid,
                userTeam: preferredTeamRef.current,
                userSlot: preferredSlotRef.current,
                userName: curSave.playerName,
                userAvatar: curSave.avatarStyle,
                userPhotoUrl: curPhoto,
                userAvatarSource: curSave.avatarSource,
                userEquippedAvatarId: curSave.equippedAvatarId,
                userEquippedAvatarFrameId: curSave.equippedAvatarFrameId,
                userLevel: localLevel,
                userBestDistance: curSave.bestDistance,
                remoteMembers: members,
              });
              squadMatchRef.current = syncedRoster;
              setSquadMatch(syncedRoster);
            } else if (
              gameStateRef.current === 'playing' &&
              !matchFinalizedRef.current &&
              duelCountdownRef.current === null
            ) {
              const dist = localEliminatedRef.current
                ? (localFinalStatsRef.current?.distance ?? hudRef.current.distance)
                : hudRef.current.distance;
              const nextMatch = stepSquadMatch(
                squadMatchRef.current,
                0.05,
                dist,
                !localEliminatedRef.current,
                members,
              );
              squadMatchRef.current = nextMatch;
              setSquadMatch(nextMatch);
              if (nextMatch.winningTeam !== null) {
                finalizeCompletedMatch(nextMatch);
              }
            }
          },
        );
        roomUnsubRef.current = unsub;
      } catch (err) {
        setRoomActionError(err instanceof Error ? err.message : 'Unable to join 1v1 room.');
      } finally {
        setConnectingRoom(false);
      }
    },
    [cleanupRoomListener, finalizeCompletedMatch, launchSquadMatchInternal],
  );

  const handleCancelMatchmaking = useCallback(() => {
    cleanupRoomListener();
    if (activeRoomIdRef.current) {
      void leaveSquadRoom(activeRoomIdRef.current);
    }
    setRoomActionError(null);
    setActiveRoomId(null);
    activeRoomIdRef.current = null;
    remoteMembersRef.current = [];
    setRemoteMembers([]);
    liveSyncInFlightRef.current = false;
    liveSyncFailuresRef.current = 0;
    liveSyncLastDurationMsRef.current = 0;
    hideCrazyGamesInviteButton();
    setPrivateLobbyAutoOpen(false);
    setPendingInviteRoomCode(null);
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
    clearDuelCountdownTimers();
    duelCountdownRef.current = null;
    setDuelCountdown(null);
    cleanupRoomListener();
    if (activeRoomIdRef.current) {
      void leaveSquadRoom(activeRoomIdRef.current);
    }
    setActiveRoomId(null);
    activeRoomIdRef.current = null;
    remoteMembersRef.current = [];
    setRemoteMembers([]);
    liveSyncInFlightRef.current = false;
    liveSyncFailuresRef.current = 0;
    liveSyncLastDurationMsRef.current = 0;
    setShowExitConfirm(false);
    setRunStats(null);
    setLocalEliminated(false);
    setLocalFinalStats(null);
    localEliminatedRef.current = false;
    localFinalStatsRef.current = null;
    matchFinalizedRef.current = false;
    lastAnnouncedRankTierRef.current = 1;
    setLevelUpQueue([]);
    // Show brisk Return-to-Lobby Loading Screen whenever returning from Gameplay / Pause / GameOver
    setLoadingMode('return-lobby');
    gameStateRef.current = 'loading';
    setGameState('loading');
    engineRef.current?.returnToTitle();
  }, [cleanupRoomListener, clearDuelCountdownTimers]);

  const handleToggleMute = useCallback(() => {
    const nextMuted = !saveRef.current.muted;
    const next = applyGameSettings(saveRef.current, {
      musicEnabled: !nextMuted,
      sfxEnabled: !nextMuted,
    });
    updateSave(next);
  }, [updateSave]);

  const handleApplySettings = useCallback(
    (patch: GameSettingsPatch) => {
      const next = applyGameSettings(saveRef.current, patch);
      updateSave(next);
    },
    [updateSave],
  );

  const handleResetSettings = useCallback(() => {
    const next = resetGameSettings(saveRef.current);
    updateSave(next);
  }, [updateSave]);

  const handleChangeDifficultyMode = useCallback(
    (mode: PersistentSaveData['difficultyMode']) => {
      const next = setDifficultyMode(saveRef.current, mode ?? 'auto');
      updateSave(next);
    },
    [updateSave],
  );

  // Instant live avatar image & frame broadcast across local UI state + Firestore cloud docs
  const applyLiveAvatarFrameSync = useCallback(
    (nextSave: PersistentSaveData) => {
      const selfUid = auth.currentUser?.uid ?? null;
      const livePhoto =
        nextSave.avatarSource === 'google'
          ? sanitizePhotoUrl(nextSave.photoUrl || auth.currentUser?.photoURL)
          : '';

      // 1. Update local runner immediately inside active Squad / Duel / HUD / GameOver roster
      const curMatch = squadMatchRef.current;
      const nextRunners = curMatch.runners.map((r) =>
        r.isLocalPlayer
          ? {
              ...r,
              playerName: nextSave.playerName,
              avatarId: nextSave.avatarStyle,
              photoUrl: livePhoto,
              avatarSource: nextSave.avatarSource,
              equippedAvatarId: nextSave.equippedAvatarId,
              equippedAvatarFrameId: nextSave.equippedAvatarFrameId,
            }
          : r,
      );
      const nextMatch: SquadMatchState = { ...curMatch, runners: nextRunners };
      squadMatchRef.current = nextMatch;
      setSquadMatch(nextMatch);

      // 2. Optimistically update self's avatar & frame on visible chat messages & leaderboard rows
      const matchesSelfUid = (uid: string) =>
        selfUid ? uid === selfUid : uid === 'local_guest' || uid === 'local_runner';
      setGuestPreviewMessages((prev) =>
        prev.map((m) =>
          matchesSelfUid(m.uid)
            ? {
                ...m,
                senderName: nextSave.playerName,
                senderAvatarId: nextSave.avatarStyle,
                senderPhotoUrl: livePhoto,
                senderAvatarSource: nextSave.avatarSource,
                senderEquippedAvatarId: nextSave.equippedAvatarId,
                senderEquippedAvatarFrameId: nextSave.equippedAvatarFrameId,
              }
            : m,
        ),
      );
      setRemoteChatMessages((prev) =>
        prev.map((m) =>
          matchesSelfUid(m.uid)
            ? {
                ...m,
                senderName: nextSave.playerName,
                senderAvatarId: nextSave.avatarStyle,
                senderPhotoUrl: livePhoto,
                senderAvatarSource: nextSave.avatarSource,
                senderEquippedAvatarId: nextSave.equippedAvatarId,
                senderEquippedAvatarFrameId: nextSave.equippedAvatarFrameId,
              }
            : m,
        ),
      );
      setRemoteLeaderboard((prev) =>
        prev.map((row) =>
          matchesSelfUid(row.uid)
            ? {
                ...row,
                playerName: nextSave.playerName,
                avatarId: nextSave.avatarStyle,
                photoUrl: livePhoto,
                avatarSource: nextSave.avatarSource,
                equippedAvatarId: nextSave.equippedAvatarId,
                equippedAvatarFrameId: nextSave.equippedAvatarFrameId,
              }
            : row,
        ),
      );
      setRunnerProfile((prev) =>
        prev
          ? {
              ...prev,
              playerName: nextSave.playerName,
              avatarId: nextSave.avatarStyle,
              photoUrl: livePhoto,
              avatarSource: nextSave.avatarSource,
              equippedAvatarId: nextSave.equippedAvatarId,
              equippedAvatarFrameId: nextSave.equippedAvatarFrameId,
            }
          : prev,
      );

      // 3. Push live update to Firestore so all online players receive it immediately via onSnapshot
      if (auth.currentUser?.emailVerified) {
        void syncEquippedCosmeticsLive({
          playerName: nextSave.playerName,
          avatarId: nextSave.avatarStyle,
          avatarSource: nextSave.avatarSource,
          photoUrl: nextSave.photoUrl,
          equippedAvatarId: nextSave.equippedAvatarId,
          equippedAvatarFrameId: nextSave.equippedAvatarFrameId,
          todayDateKey: nextSave.todayDateKey,
          todayDistance: nextSave.todayDistance,
          bestDistance: nextSave.bestDistance,
          matchesWon: nextSave.matchesWon,
          activeMatchId: activeRoomIdRef.current,
        }).catch(() => {});
      }
      scheduleCloudSave(nextSave);
    },
    [scheduleCloudSave],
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
      applyLiveAvatarFrameSync(nextSave);
    },
    [applyLiveAvatarFrameSync, updateSave],
  );

  const handleSendChatMessage = useCallback(async (text: string) => {
    if (getCrazyGamesSettings().disableChat) {
      setChatError('Chat is disabled by platform settings.');
      return;
    }
    const cleanText = sanitizeChatText(text);
    if (!cleanText) return;
    setChatError(null);
    soundEngine.playChatMessage(true);
    const s = saveRef.current;
    const activePhoto = s.avatarSource === 'google' ? s.photoUrl : '';

    if (auth.currentUser && auth.currentUser.emailVerified) {
      setSendingChat(true);
      try {
        await sendLobbyChatMessage({
          text: cleanText,
          senderName: s.playerName,
          senderAvatarId: s.avatarStyle,
          senderPhotoUrl: activePhoto,
          senderAvatarSource: s.avatarSource,
          senderEquippedAvatarId: s.equippedAvatarId,
          senderEquippedAvatarFrameId: s.equippedAvatarFrameId,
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
          senderName: s.playerName,
          senderAvatarId: s.avatarStyle,
          senderPhotoUrl: activePhoto,
          senderAvatarSource: s.avatarSource,
          senderEquippedAvatarId: s.equippedAvatarId,
          senderEquippedAvatarFrameId: s.equippedAvatarFrameId,
          text: cleanText,
          createdAtMs: Date.now(),
        },
      ]);
    }
  }, []);

  const handleCreate1v1Invite = useCallback(async (channelTab: ChatChannelTab) => {
    setChatError(null);
    setRoomActionError(null);
    setInviteFeedback(null);
    setInviteBusy(true);
    const s = saveRef.current;
    const hostLevel = computeRunnerLevel(s.totalDistance);
    const activePhoto = s.avatarSource === 'google' ? s.photoUrl : '';

    // Always reset roster to player-only when creating a private room (zero auto-AI opponent)
    cleanupRoomListener();
    if (activeRoomIdRef.current) {
      void leaveSquadRoom(activeRoomIdRef.current);
    }
    setActiveRoomId(null);
    activeRoomIdRef.current = null;
    setRemoteMembers([]);
    remoteMembersRef.current = [];
    const hostOnlyRoster = createSquadRoster({
      matchId: null,
      userUid: auth.currentUser?.uid ?? 'local_guest',
      userTeam: 'alpha',
      userSlot: 1,
      userName: s.playerName,
      userAvatar: s.avatarStyle,
      userPhotoUrl: activePhoto,
      userAvatarSource: s.avatarSource,
      userEquippedAvatarId: s.equippedAvatarId,
      userEquippedAvatarFrameId: s.equippedAvatarFrameId,
      userLevel: hostLevel,
      userBestDistance: s.bestDistance,
      remoteMembers: [],
    });
    squadMatchRef.current = hostOnlyRoster;
    setSquadMatch(hostOnlyRoster);

    try {
      if (auth.currentUser && auth.currentUser.emailVerified) {
        if (hostedRoomCode) {
          void cancelDuelInviteRoom(hostedRoomCode);
        }
        const room = await createDuelInviteRoom({
          hostName: s.playerName,
          hostLevel,
          hostAvatarId: s.avatarStyle,
          hostPhotoUrl: activePhoto,
          hostAvatarSource: s.avatarSource,
          hostEquippedAvatarId: s.equippedAvatarId,
          hostEquippedAvatarFrameId: s.equippedAvatarFrameId,
          channelTab,
        });
        setHostedRoomCode(room.roomCode);
        setInviteFeedback(`Room ${room.roomCode} created! Expires in 5 min — waiting for a friend to join.`);
      } else {
        // Local private room record for guest sessions (no auto-AI opponent)
        if (hostedRoomCode) {
          setGuestInviteRooms((prev) => {
            const existing = prev[hostedRoomCode];
            if (!existing) return prev;
            return {
              ...prev,
              [hostedRoomCode]: { ...existing, status: 'cancelled', updatedAtMs: Date.now() },
            };
          });
        }
        const roomCode = generateInviteRoomCode();
        const nowMs = Date.now();
        const localRoom: InviteRoomRecord = {
          roomCode,
          status: 'waiting',
          hostUid: 'local_guest',
          hostName: s.playerName,
          hostLevel,
          hostAvatarId: s.avatarStyle,
          hostPhotoUrl: activePhoto,
          hostAvatarSource: s.avatarSource,
          hostEquippedAvatarId: s.equippedAvatarId,
          hostEquippedAvatarFrameId: s.equippedAvatarFrameId,
          guestUid: '',
          guestName: '',
          guestLevel: 0,
          guestAvatarId: 'human',
          guestPhotoUrl: '',
          createdAtMs: nowMs,
          updatedAtMs: nowMs,
        };
        setGuestInviteRooms((prev) => ({ ...prev, [roomCode]: localRoom }));
        setHostedRoomCode(roomCode);
        setGuestPreviewMessages((prev) => [
          ...prev.slice(-24),
          {
            messageId: `invite_${nowMs.toString(36)}_${roomCode}`,
            uid: 'local_guest',
            senderName: s.playerName,
            senderAvatarId: s.avatarStyle,
            senderPhotoUrl: activePhoto,
            senderAvatarSource: s.avatarSource,
            senderEquippedAvatarId: s.equippedAvatarId,
            senderEquippedAvatarFrameId: s.equippedAvatarFrameId,
            text: formatInviteChatMessageText(s.playerName, roomCode, channelTab),
            createdAtMs: nowMs,
            messageType: 'invite',
            roomCode,
            hostLevel,
          },
        ]);
        setInviteFeedback(`Room ${roomCode} created! Expires in 5 min — sign in with Google for live friend invites.`);
      }
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Unable to create 1v1 invite room.');
    } finally {
      setInviteBusy(false);
    }
  }, [cleanupRoomListener, hostedRoomCode]);

  const handleJoin1v1Room = useCallback(
    async (rawCode: string): Promise<boolean> => {
      const code = normalizeRoomCode(rawCode);
      setChatError(null);
      setRoomActionError(null);
      setInviteFeedback(null);
      if (!isValidInviteRoomCode(code)) {
        const msg = 'Enter a valid 6-character room code (e.g. RGM492).';
        setChatError(msg);
        setRoomActionError(msg);
        return false;
      }

      setInviteBusy(true);
      const s = saveRef.current;
      const guestLevel = computeRunnerLevel(s.totalDistance);
      const activePhoto = s.avatarSource === 'google' ? s.photoUrl : '';

      try {
        if (auth.currentUser && auth.currentUser.emailVerified) {
          const joinedRoom = await joinDuelInviteRoom({
            roomCode: code,
            guestName: s.playerName,
            guestLevel,
            guestAvatarId: s.avatarStyle,
            guestPhotoUrl: activePhoto,
            guestAvatarSource: s.avatarSource,
            guestEquippedAvatarId: s.equippedAvatarId,
            guestEquippedAvatarFrameId: s.equippedAvatarFrameId,
          });
          launchSynchronizedInviteDuel(joinedRoom);
          return true;
        } else {
          const localRoom = guestInviteRooms[code];
          if (!localRoom) {
            const msg = `Room ${code} not found — sign in with Google for live cross-device PvP.`;
            setChatError(msg);
            setRoomActionError(msg);
            return false;
          }
          const validation = validateInviteRoomJoinAttempt({
            room: localRoom,
            roomCode: code,
            selfUid: 'local_guest',
            nowMs: Date.now(),
          });
          if (!validation.ok) {
            setChatError(validation.message);
            setRoomActionError(validation.message);
            return false;
          }
          const readyRoom: InviteRoomRecord = {
            ...localRoom,
            status: 'ready',
            guestUid: 'local_challenger',
            guestName: `${s.playerName} (P2)`,
            guestLevel,
            guestAvatarId: s.avatarStyle,
            guestPhotoUrl: activePhoto,
            guestAvatarSource: s.avatarSource,
            guestEquippedAvatarId: s.equippedAvatarId,
            guestEquippedAvatarFrameId: s.equippedAvatarFrameId,
            updatedAtMs: Date.now(),
          };
          setGuestInviteRooms((prev) => ({ ...prev, [code]: readyRoom }));
          launchSynchronizedInviteDuel(readyRoom);
          return true;
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : `Unable to join room ${code}.`;
        setChatError(msg);
        setRoomActionError(msg);
        return false;
      } finally {
        setInviteBusy(false);
      }
    },
    [guestInviteRooms, launchSynchronizedInviteDuel],
  );

  const handleCancelHostedRoom = useCallback(async (roomCode: string) => {
    const code = normalizeRoomCode(roomCode);
    setHostedRoomCode(null);
    setChatError(null);
    setRoomActionError(null);
    setInviteFeedback(`Room ${code} was cancelled.`);
    hideCrazyGamesInviteButton();
    if (auth.currentUser && auth.currentUser.emailVerified) {
      await cancelDuelInviteRoom(code);
    } else {
      setGuestInviteRooms((prev) => {
        const existing = prev[code];
        if (!existing) return prev;
        return {
          ...prev,
          [code]: { ...existing, status: 'cancelled', updatedAtMs: Date.now() },
        };
      });
    }
    if (gameStateRef.current === 'matchmaking') {
      setPrivateLobbyAutoOpen(false);
      setPendingInviteRoomCode(null);
      gameStateRef.current = 'title';
      setGameState('title');
    }
  }, []);

  const handleAddFriend = useCallback(
    (entry: Partial<FriendEntry> & { friendName: string }) => {
      const { list, added } = upsertFriendInList(friends, entry);
      if (!added) return;
      setFriends(list);
      saveLocalFriends(list);
      if (auth.currentUser?.emailVerified) {
        void addFriendInFirestore(added).catch(() => {});
      }
    },
    [friends],
  );

  const handleRemoveFriend = useCallback((friendUid: string) => {
    setFriends((prev) => {
      const next = removeFriendFromList(prev, friendUid);
      saveLocalFriends(next);
      return next;
    });
    if (auth.currentUser?.emailVerified) {
      void removeFriendInFirestore(friendUid).catch(() => {});
    }
  }, []);

  const buildSyntheticDuelRoomFromInvite = useCallback((invite: GameInviteRecord, matchIdOverride?: string): InviteRoomRecord => {
    const code = invite.inviteId.replace(/[^a-zA-Z0-9]/g, '').slice(-6).toUpperCase().padEnd(6, 'X');
    const sharedMatchId = (matchIdOverride || invite.matchId || `duel_${invite.inviteId}`).trim();
    return {
      roomCode: code,
      matchId: sharedMatchId,
      hostUid: invite.fromUid,
      hostName: invite.fromName,
      hostAvatarId: invite.fromAvatarId,
      hostPhotoUrl: invite.fromPhotoUrl,
      hostAvatarSource: invite.fromAvatarSource,
      hostEquippedAvatarId: invite.fromEquippedAvatarId,
      hostEquippedAvatarFrameId: invite.fromEquippedAvatarFrameId,
      hostLevel: invite.fromLevel,
      guestUid: invite.toUid,
      guestName: invite.toName,
      guestAvatarId: saveRef.current.avatarStyle,
      guestPhotoUrl: saveRef.current.avatarSource === 'google' ? saveRef.current.photoUrl : '',
      guestAvatarSource: saveRef.current.avatarSource,
      guestEquippedAvatarId: saveRef.current.equippedAvatarId,
      guestEquippedAvatarFrameId: saveRef.current.equippedAvatarFrameId,
      guestLevel: getRunnerLevelFromSave(saveRef.current),
      status: 'ready',
      createdAtMs: invite.createdAtMs,
      updatedAtMs: Date.now(),
    };
  }, []);

  // Watch outgoing direct invites so sender automatically launches on ACCEPT or sees feedback on DECLINE
  useEffect(() => {
    if (outgoingInvites.length === 0) return;
    const now = Date.now();
    for (const inv of outgoingInvites) {
      if (inv.status === 'accepted' && gameStateRef.current !== 'playing') {
        const duelRoom = buildSyntheticDuelRoomFromInvite(inv);
        if (!launchedInviteCodesRef.current.has(duelRoom.roomCode)) {
          launchSynchronizedInviteDuel(duelRoom, { skipMarkStarted: true });
        }
        break;
      }
      if (
        inv.status === 'declined' &&
        !handledDeclinedInviteIdsRef.current.has(inv.inviteId) &&
        now - inv.updatedAtMs < 60_000
      ) {
        handledDeclinedInviteIdsRef.current.add(inv.inviteId);
        setInviteFeedback(`${inv.toName} declined your match invite.`);
      }
    }
  }, [buildSyntheticDuelRoomFromInvite, launchSynchronizedInviteDuel, outgoingInvites]);

  const handleSendDirectInvite = useCallback(async (friend: FriendEntry, message: string) => {
    const s = saveRef.current;
    setGameInviteBusy(true);
    try {
      const sent = await sendDirectGameInvite({
        targetUid: friend.friendUid,
        targetName: friend.friendName,
        senderName: s.playerName,
        senderLevel: getRunnerLevelFromSave(s),
        senderAvatarId: s.avatarStyle,
        senderPhotoUrl: s.avatarSource === 'google' ? s.photoUrl : '',
        senderAvatarSource: s.avatarSource,
        senderEquippedAvatarId: s.equippedAvatarId,
        senderEquippedAvatarFrameId: s.equippedAvatarFrameId,
        message,
      });
      setOutgoingInvites((prev) => [sent, ...prev.filter((i) => i.inviteId !== sent.inviteId)]);
      setInviteFeedback(`Match invite sent to ${friend.friendName}.`);
    } finally {
      setGameInviteBusy(false);
    }
  }, []);

  const handleAcceptDirectInvite = useCallback(
    async (invite: GameInviteRecord) => {
      if (gameInviteBusy) return;
      setGameInviteBusy(true);
      try {
        const matchId = await respondToDirectGameInvite({ inviteId: invite.inviteId, decision: 'accepted' });
        setIncomingInvites((prev) =>
          prev.map((i) => (i.inviteId === invite.inviteId ? { ...i, status: 'accepted', matchId } : i)),
        );
        const duelRoom = buildSyntheticDuelRoomFromInvite(invite, matchId);
        launchSynchronizedInviteDuel(duelRoom, { skipMarkStarted: true });
      } catch (err) {
        setInviteFeedback(err instanceof Error ? err.message : 'Unable to accept invite.');
      } finally {
        setGameInviteBusy(false);
      }
    },
    [buildSyntheticDuelRoomFromInvite, gameInviteBusy, launchSynchronizedInviteDuel],
  );

  const handleDeclineDirectInvite = useCallback(async (invite: GameInviteRecord) => {
    setGameInviteBusy(true);
    try {
      await respondToDirectGameInvite({ inviteId: invite.inviteId, decision: 'declined' });
      setIncomingInvites((prev) =>
        prev.map((i) => (i.inviteId === invite.inviteId ? { ...i, status: 'declined' } : i)),
      );
      setInviteFeedback(`Declined invite from ${invite.fromName}.`);
    } catch {
      setIncomingInvites((prev) => prev.filter((i) => i.inviteId !== invite.inviteId));
    } finally {
      setGameInviteBusy(false);
    }
  }, []);

  const handleCancelDirectInvite = useCallback(async (inviteId: string) => {
    setGameInviteBusy(true);
    try {
      await cancelDirectGameInvite(inviteId);
      setOutgoingInvites((prev) =>
        prev.map((i) => (i.inviteId === inviteId ? { ...i, status: 'cancelled' } : i)),
      );
      setInviteFeedback('Match invite cancelled.');
    } finally {
      setGameInviteBusy(false);
    }
  }, []);

  const handleExpireDirectInvite = useCallback((inviteId: string) => {
    void expireDirectGameInvite(inviteId);
    setIncomingInvites((prev) =>
      prev.map((i) => (i.inviteId === inviteId ? { ...i, status: 'expired' } : i)),
    );
  }, []);

  const activeIncomingInvite = useMemo(() => {
    const now = Date.now();
    return (
      incomingInvites.find((inv) => inv.status === 'pending' && !isGameInviteExpired(inv, now)) ??
      null
    );
  }, [incomingInvites]);

  const activeOutgoingInvite = useMemo(() => {
    const now = Date.now();
    return (
      outgoingInvites.find((inv) => inv.status === 'pending' && !isGameInviteExpired(inv, now)) ??
      null
    );
  }, [outgoingInvites]);

  const handleChallengeFriend = useCallback(
    (friend: FriendEntry) => {
      void handleSendDirectInvite(friend, '1v1 Duel! Ready to race?');
    },
    [handleSendDirectInvite],
  );

  const handleDismissNotification = useCallback((id: string) => {
    setDismissedNotificationIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, []);

  const handleWatchAdCoins = useCallback(() => {
    soundEngine.playCoin(4);
    const next = grantAdReward(saveRef.current);
    updateSave(next);
  }, [updateSave]);

  const handleOpenShop = useCallback(() => {
    setShowDailyReward(false);
    setShowWelcomeGift(false);
    setShowShop(true);
  }, []);

  // Remove browser right-click / image-drag behaviors so Android APK & desktop run like a native game
  useEffect(() => {
    const onContextMenu = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      e.preventDefault();
    };
    const onDragStart = (e: DragEvent) => {
      e.preventDefault();
    };
    window.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('dragstart', onDragStart);
    return () => {
      window.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('dragstart', onDragStart);
    };
  }, []);

  const handleClaimDailyAdCoins = useCallback(() => {
    const res = claimDailyAdReward(saveRef.current);
    if (res.claimed) {
      updateSave(res.save);
      cgHappytime();
    }
    return res;
  }, [updateSave]);

  const handleClaimWelcomeCoins = useCallback((): boolean => {
    const res = claimWelcomeCoinBonus(saveRef.current);
    if (res.claimed) {
      soundEngine.playCoin(3);
      updateSave(res.save);
      cgHappytime();
    }
    return res.claimed;
  }, [updateSave]);

  const handleClaimWelcomeAvatarBundle = useCallback((): boolean => {
    const res = claimWelcomeAvatarBundle(saveRef.current);
    if (res.claimed) {
      soundEngine.playPowerUp();
      updateSave(res.save);
      applyLiveAvatarFrameSync(res.save);
      cgHappytime();
    }
    return res.claimed;
  }, [applyLiveAvatarFrameSync, updateSave]);

  const handleDismissWelcomeGift = useCallback(() => {
    setShowWelcomeGift(false);
    updateSave(dismissWelcomeGiftModal(saveRef.current));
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
    const sim = squadMatchRef.current;
    const resolved: SquadMatchState = {
      ...sim,
      winningTeam: sim.winningTeam ?? getOpponentTeam(sim.userTeam),
    };
    finalizeCompletedMatch(resolved, localFinalStatsRef.current ?? undefined);
  }, [finalizeCompletedMatch]);

  const handleUpgrade = useCallback(
    (kind: 'magnet' | 'multiplier' | 'hoverboard' | 'boardSpeed') => {
      const res = purchaseUpgrade(saveRef.current, kind);
      if (res.success) {
        soundEngine.playPowerUp();
        updateSave(res.save);
      }
    },
    [updateSave],
  );

  const handleBuyOrEquipAvatar = useCallback(
    (avatarId: string) => {
      const res = purchaseOrEquipAvatar(saveRef.current, avatarId);
      if (res.success) {
        if (res.purchased) {
          soundEngine.playPowerUp();
        } else {
          soundEngine.playCoin(2);
        }
        updateSave(res.save);
        applyLiveAvatarFrameSync(res.save);
      }
      return { success: res.success, purchased: res.purchased };
    },
    [applyLiveAvatarFrameSync, updateSave],
  );

  const handleUnequipAvatar = useCallback(() => {
    const res = unequipAvatarToGoogle(saveRef.current, authUser?.photoURL || auth.currentUser?.photoURL);
    soundEngine.playCoin(1);
    updateSave(res.save);
    applyLiveAvatarFrameSync(res.save);
    return { usedGooglePhoto: res.usedGooglePhoto };
  }, [applyLiveAvatarFrameSync, authUser?.photoURL, updateSave]);

  const handleBuyOrEquipAvatarFrame = useCallback(
    (frameId: string) => {
      const res = purchaseOrEquipAvatarFrame(saveRef.current, frameId);
      if (res.success) {
        if (res.purchased) {
          soundEngine.playPowerUp();
        } else {
          soundEngine.playCoin(2);
        }
        updateSave(res.save);
        applyLiveAvatarFrameSync(res.save);
      }
      return { success: res.success, purchased: res.purchased };
    },
    [applyLiveAvatarFrameSync, updateSave],
  );

  const handleClaimDailyMission = useCallback(
    (missionId: string) => {
      const res = claimDailyMissionReward(saveRef.current, missionId);
      if (res.claimed) {
        soundEngine.playBadgeEarn('gold');
        updateSave(res.save);
        cgHappytime();
      }
      return { claimed: res.claimed, rewardCoins: res.rewardCoins };
    },
    [updateSave],
  );

  const handleClaimAchievement = useCallback(
    (achievementId: string) => {
      const res = claimAchievementReward(saveRef.current, achievementId);
      if (res.claimed) {
        soundEngine.playBadgeEarn(res.achievement?.rarity ?? 'gold');
        soundEngine.playAchievementUnlock(res.achievement?.rarity ?? 'gold');
        updateSave(res.save);
        cgHappytime();
      }
      return { claimed: res.claimed, rewardCoins: res.rewardCoins };
    },
    [updateSave],
  );

  const handleSignIn = useCallback(async (): Promise<boolean> => {
    setSplashAuthError(null);
    setSigningIn(true);
    try {
      const outcome = await signInWithGoogle();
      if (outcome.status === 'redirecting') {
        // Android WebView / redirect fallback is navigating to Google OAuth
        return false;
      }
      const user = outcome.user;
      setAuthUser(user);
      const withGoogle = applyGoogleAuthToSave(
        saveRef.current,
        user.displayName,
        user.photoURL,
        true,
      );
      const nextSave = markLobbySessionEntered(withGoogle);
      updateSave(nextSave);

      // Sync cloud profile & daily leaderboard in background so transient Firestore errors never fail Google Login
      void ensureRunnerProfile(
        user,
        nextSave.playerName,
        nextSave.avatarStyle,
        nextSave.avatarSource,
        nextSave.photoUrl,
      )
        .then((profile) => {
          setRunnerProfile(profile);
          return syncDailyLeaderboardEntry({
            dayKey: nextSave.todayDateKey,
            playerName: nextSave.playerName,
            avatarId: nextSave.avatarStyle,
            photoUrl: nextSave.avatarSource === 'google' ? nextSave.photoUrl : '',
            todayDistance: Math.max(nextSave.todayDistance, profile.todayDistance),
            bestDistance: Math.max(nextSave.bestDistance, profile.bestDistance),
            matchesWon: Math.max(nextSave.matchesWon, profile.matchesWon),
          });
        })
        .catch((syncErr) => {
          console.warn('Background cloud profile sync skipped:', syncErr);
        });

      if (gameStateRef.current === 'matchmaking') {
        handleOpenMatchmaking();
      }
      return true;
    } catch (err) {
      console.warn('Google sign-in cancelled or failed:', err);
      setSplashAuthError(formatGoogleAuthError(err));
      return false;
    } finally {
      setSigningIn(false);
    }
  }, [handleOpenMatchmaking, updateSave]);

  const handleSignOut = useCallback(async () => {
    clearAuthRedirectPending();
    initialAuthRedirectPendingRef.current = false;
    try {
      await signOutUser();
      setRunnerProfile(null);
      updateSave(clearGoogleAvatarOnSignOut(saveRef.current));
    } catch (err) {
      console.warn('Sign out failed:', err);
    }
  }, [updateSave]);

  const handleReturnToLogin = useCallback(async () => {
    clearAuthRedirectPending();
    initialAuthRedirectPendingRef.current = false;
    try {
      if (auth.currentUser) {
        await signOutUser();
      }
    } catch (err) {
      console.warn('Sign out failed:', err);
    }
    setRunnerProfile(null);
    updateSave({
      ...clearGoogleAvatarOnSignOut(saveRef.current),
      hasEnteredLobby: false,
    });
    setSplashAuthError(null);
    gameStateRef.current = 'splash';
    setGameState('splash');
  }, [updateSave]);

  const handleDismissMobileGuide = useCallback(() => {
    try {
      window.localStorage.setItem('rgm_onboarding_guide_v1', '1');
    } catch {
      // Storage optional
    }
    setShowMobileGuide(false);
    if (gameStateRef.current === 'playing') {
      engineRef.current?.setPaused(false);
    }
  }, []);

  const handleLoadingComplete = useCallback(() => {
    if (gameStateRef.current !== 'loading') return;
    if (
      !auth.currentUser &&
      !saveRef.current.hasEnteredLobby &&
      !initialAuthRedirectPendingRef.current
    ) {
      gameStateRef.current = 'splash';
      setGameState('splash');
      return;
    }
    if (pendingFirstRunGuideRef.current) {
      pendingFirstRunGuideRef.current = false;
      launchSquadMatchInternal(true);
      const isTouch =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(pointer: coarse)').matches;
      if (isTouch) {
        window.setTimeout(() => {
          if (gameStateRef.current === 'playing') {
            engineRef.current?.setPaused(true);
            setShowMobileGuide(true);
          }
        }, 60);
      }
      return;
    }
    gameStateRef.current = 'title';
    setGameState('title');
  }, [launchSquadMatchInternal]);

  const handleIntroComplete = useCallback(() => {
    if (gameStateRef.current !== 'intro') return;
    setIntroExiting(false);
    const hasActiveSession = Boolean(auth.currentUser || saveRef.current.hasEnteredLobby);
    if (hasActiveSession) {
      setLoadingMode('startup');
      gameStateRef.current = 'loading';
      setGameState('loading');
    } else {
      gameStateRef.current = 'splash';
      setGameState('splash');
    }
  }, []);

  const shouldLaunchFirstRunGuide = () => {
    try {
      return window.localStorage.getItem('rgm_onboarding_guide_v1') !== '1';
    } catch {
      return false;
    }
  };

  const handleEnterLoading = useCallback(() => {
    setSplashAuthError(null);
    const isFirstEntry = !saveRef.current.hasEnteredLobby && shouldLaunchFirstRunGuide();
    pendingFirstRunGuideRef.current = isFirstEntry;
    const nextSave = markLobbySessionEntered(saveRef.current);
    if (nextSave !== saveRef.current) {
      updateSave(nextSave);
    }
    setLoadingMode('startup');
    gameStateRef.current = 'loading';
    setGameState('loading');
  }, [updateSave]);

  const handleSplashGoogle = useCallback(async () => {
    const ok = await handleSignIn();
    if (ok && gameStateRef.current === 'splash') {
      handleEnterLoading();
    }
  }, [handleEnterLoading, handleSignIn]);

  const handleSplashGuest = useCallback(async () => {
    setSplashAuthError(null);
    if (auth.currentUser) {
      try {
        await signOutUser();
      } catch {
        // Ignore sign-out errors when entering guest session
      }
      setRunnerProfile(null);
    }
    pendingFirstRunGuideRef.current = !saveRef.current.hasEnteredLobby && shouldLaunchFirstRunGuide();
    updateSave(
      markLobbySessionEntered({
        ...saveRef.current,
        photoUrl: '',
        avatarSource: 'preset',
      }),
    );
    setLoadingMode('startup');
    gameStateRef.current = 'loading';
    setGameState('loading');
  }, [updateSave]);

  const applyCrazyGamesProfile = useCallback(
    (user: CrazyGamesUser | null) => {
      setCgUser(user);
      cgUserRef.current = user;
      const identity: SaveIdentity = user?.userId
        ? { provider: 'crazygames', userId: user.userId }
        : { provider: 'guest' };
      const loaded = loadPlayerSave({
        identity,
        fallbackSave: saveRef.current,
        useCrazyGamesData: true,
        debug: Boolean(import.meta.env.DEV),
      });
      const nextSave: PersistentSaveData = user
        ? {
            ...loaded.save,
            playerName: user.username || loaded.save.playerName,
            photoUrl: user.profilePictureUrl || loaded.save.photoUrl,
            avatarSource: user.profilePictureUrl ? 'google' : loaded.save.avatarSource,
          }
        : loaded.save;
      saveRef.current = nextSave;
      setSave(nextSave);
      engineRef.current?.updateSaveData(nextSave);
      if (user) {
        savePlayerSaveImmediate(identity, nextSave, {
          useCrazyGamesData: true,
          migrated: loaded.state.migrated,
          migratedGuestUpdatedAt: loaded.state.migratedGuestUpdatedAt,
        });
        setCloudSaveSynced(true);
      }
    },
    [],
  );

  const handleSignInCrazyGames = useCallback(async () => {
    setSigningIn(true);
    setSplashAuthError(null);
    try {
      const user = await showCrazyGamesAuthPrompt();
      if (user) {
        applyCrazyGamesProfile(user);
        if (gameStateRef.current === 'splash') {
          setLoadingMode('startup');
          gameStateRef.current = 'loading';
          setGameState('loading');
        }
      }
    } finally {
      setSigningIn(false);
    }
  }, [applyCrazyGamesProfile]);

  // 320ms Squad Match Simulation & Remote Room Sync during active match (minimizes React main-thread overhead)
  useEffect(() => {
    if (gameState !== 'playing' || showMobileGuide) return;
    const timer = window.setInterval(() => {
      if (matchFinalizedRef.current || duelCountdownRef.current !== null) return;
      const dist = localEliminatedRef.current
        ? (localFinalStatsRef.current?.distance ?? hudRef.current.distance)
        : hudRef.current.distance;
      const alive = !localEliminatedRef.current;

      const prevMatch = squadMatchRef.current;
      // Only advance AI rival once the local engine is actually running (>1m) so bots never sprint 500m ahead on slow startup frames
      const stepDt = dist >= 1 ? 0.32 : 0;
      const nextMatch = stepSquadMatch(
        prevMatch,
        stepDt,
        dist,
        alive,
        remoteMembersRef.current,
      );
      squadMatchRef.current = nextMatch;

      let displayChanged = prevMatch.winningTeam !== nextMatch.winningTeam;
      if (!displayChanged && prevMatch.runners.length === nextMatch.runners.length) {
        for (let i = 0; i < nextMatch.runners.length; i++) {
          const a = prevMatch.runners[i];
          const b = nextMatch.runners[i];
          if (
            a.alive !== b.alive ||
            Math.floor(a.distance) !== Math.floor(b.distance)
          ) {
            displayChanged = true;
            break;
          }
        }
      } else {
        displayChanged = true;
      }
      if (displayChanged) {
        setSquadMatch(nextMatch);
      }

      const now = Date.now();
      const onlineNow = !isBrowserOffline();
      const adaptiveSyncIntervalMs = computeAdaptiveSyncIntervalMs({
        isOnline: onlineNow,
        isSlowConnection: isSlowNetworkConnection(),
        lastWriteDurationMs: liveSyncLastDurationMsRef.current,
        consecutiveFailures: liveSyncFailuresRef.current,
      });
      if (
        activeRoomIdRef.current &&
        onlineNow &&
        !liveSyncInFlightRef.current &&
        now - lastLiveSyncMsRef.current >= adaptiveSyncIntervalMs
      ) {
        lastLiveSyncMsRef.current = now;
        liveSyncInFlightRef.current = true;
        const startedAtMs = now;
        void syncLiveMemberProgress({
          matchId: activeRoomIdRef.current,
          distance: dist,
          alive,
          title: getRunnerRankTitle(dist, saveRef.current.bestDistance),
        })
          .then(() => {
            liveSyncLastDurationMsRef.current = Date.now() - startedAtMs;
            liveSyncFailuresRef.current = 0;
          })
          .catch(() => {
            liveSyncLastDurationMsRef.current = Date.now() - startedAtMs;
            liveSyncFailuresRef.current = Math.min(6, liveSyncFailuresRef.current + 1);
          })
          .finally(() => {
            liveSyncInFlightRef.current = false;
          });
      }

      if (nextMatch.winningTeam !== null) {
        finalizeCompletedMatch(nextMatch);
      }
    }, 320);

    return () => window.clearInterval(timer);
  }, [finalizeCompletedMatch, gameState, showMobileGuide]);

  // Sync game state to document.body.dataset.state, central GameStateManager & Android 3D WebGL loop gate
  useEffect(() => {
    const managedScreen = showShop ? 'shop' : gameState;
    stateManagerRef.current.transitionTo(managedScreen, true);
    document.body.dataset.state = managedScreen;
    engineRef.current?.setRenderActive(stateManagerRef.current.isRender3DActive());
  }, [gameState, showShop]);

  // Native Android APK lifecycle: auto-pause active gameplay on background/call & route hardware Back button cleanly
  useEffect(() => {
    const pauseOnBackground = () => {
      if (gameStateRef.current === 'playing') {
        handlePause();
      }
      soundEngine.stopLobbyMusic();
      soundEngine.stopMusic();
    };
    const handleVisibilityChange = () => {
      if (document.hidden) {
        flushPendingSave();
        pauseOnBackground();
      }
    };
    const handleBeforeUnload = () => {
      flushPendingSave();
    };
    const handleAndroidBack = (evt: Event) => {
      if (showExitConfirm) {
        evt.preventDefault();
        setShowExitConfirm(false);
        return;
      }
      if (showShop) {
        evt.preventDefault();
        setShowShop(false);
        return;
      }
      if (showDailyReward) {
        evt.preventDefault();
        setShowDailyReward(false);
        return;
      }
      if (showWelcomeGift) {
        evt.preventDefault();
        setShowWelcomeGift(false);
        return;
      }
      if (gameStateRef.current === 'playing') {
        evt.preventDefault();
        handlePause();
        return;
      }
      if (gameStateRef.current === 'paused') {
        evt.preventDefault();
        handleResume();
        return;
      }
      if (gameStateRef.current === 'matchmaking') {
        evt.preventDefault();
        handleCancelMatchmaking();
        return;
      }
      if (gameStateRef.current === 'gameover') {
        evt.preventDefault();
        handleConfirmExit();
      }
    };

    window.addEventListener('rgm:app-background', pauseOnBackground);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('rgm:android-back', handleAndroidBack);
    return () => {
      window.removeEventListener('rgm:app-background', pauseOnBackground);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('rgm:android-back', handleAndroidBack);
    };
  }, [
    handleCancelMatchmaking,
    handleConfirmExit,
    handlePause,
    handleResume,
    showDailyReward,
    showExitConfirm,
    showShop,
    showWelcomeGift,
  ]);

  // First-time user login Welcome Gift Modal (triggers once on entering Lobby)
  useEffect(() => {
    if (gameState !== 'title') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return;
    if (params.get('daily') === '1') {
      setShowDailyReward(true);
      return;
    }
    if (
      !welcomeAutoShownRef.current &&
      (params.get('welcome') === '1' || shouldShowWelcomeGiftModal(saveRef.current))
    ) {
      welcomeAutoShownRef.current = true;
      setShowWelcomeGift(true);
    }
  }, [gameState]);

  // Crossfade ambient zone-specific audio loop whenever HUD zoneName changes during active gameplay
  useEffect(() => {
    if (gameState !== 'playing') return;
    soundEngine.setZoneAmbience(hud.zoneName);
  }, [gameState, hud.zoneName]);

  // Detect Runner Rank promotions & Career Runner Level-Ups during active runs
  useEffect(() => {
    if (gameState !== 'playing' || localEliminated) return;
    const res = detectRunnerRankUp({
      runDistance: hud.distance,
      baseTotalDistance: runStartTotalDistanceRef.current,
      lastAnnouncedRankTier: lastAnnouncedRankTierRef.current,
      lastAnnouncedLevel: lastAnnouncedLevelRef.current,
    });
    if (res.events.length === 0) return;

    lastAnnouncedRankTierRef.current = res.nextAnnouncedRankTier;
    lastAnnouncedLevelRef.current = res.nextAnnouncedLevel;
    setLevelUpQueue((prev) => enqueueLevelUpEvents(prev, res.events));

    // Keep the local runner's live rank title updated on the top HUD card
    const currentMatch = squadMatchRef.current;
    const nextRankTitle = res.currentRank.title;
    const nextRunners = currentMatch.runners.map((r) =>
      r.isLocalPlayer ? { ...r, title: nextRankTitle, level: res.currentLevel } : r,
    );
    const updatedMatch: SquadMatchState = { ...currentMatch, runners: nextRunners };
    squadMatchRef.current = updatedMatch;
    setSquadMatch(updatedMatch);
  }, [gameState, hud.distance, localEliminated]);

  // Play celebratory fanfare and advance queued Level-Up banners cleanly
  const activeLevelUp = gameState === 'playing' ? (levelUpQueue[0] ?? null) : null;
  const activeLevelUpId = activeLevelUp?.id ?? null;
  const activeLevelUpTier = activeLevelUp?.tierIndex ?? 2;

  useEffect(() => {
    if (!activeLevelUpId) return undefined;
    soundEngine.unlock();
    soundEngine.playLevelUpFanfare(activeLevelUpTier);
    if (levelUpTimerRef.current !== null) {
      window.clearTimeout(levelUpTimerRef.current);
    }
    levelUpTimerRef.current = window.setTimeout(() => {
      setLevelUpQueue((prev) => prev.slice(1));
      levelUpTimerRef.current = null;
    }, LEVEL_UP_DISPLAY_MS);

    return () => {
      if (levelUpTimerRef.current !== null) {
        window.clearTimeout(levelUpTimerRef.current);
        levelUpTimerRef.current = null;
      }
    };
  }, [activeLevelUpId, activeLevelUpTier]);

  // Allow programmatic verification of Rank-Up banner without adding any visible debug UI
  useEffect(() => {
    const onPreviewRankUp = (evt: Event) => {
      if (gameStateRef.current !== 'playing') return;
      const custom = evt as CustomEvent<{ tier?: number }>;
      const tier = typeof custom.detail?.tier === 'number' ? custom.detail.tier : 2;
      const previewEvent = createRankUpPreviewEvent(tier);
      setLevelUpQueue((prev) => enqueueLevelUpEvents(prev, [previewEvent]));
    };
    window.addEventListener('rgm:rank-up-preview', onPreviewRankUp);
    return () => window.removeEventListener('rgm:rank-up-preview', onPreviewRankUp);
  }, []);

  // Play uploaded MP3 lobby track across Login (splash), Loading, Lobby (title) & Matchmaking; stop when entering gameplay
  useEffect(() => {
    const inLobbyAudioState =
      gameState === 'splash' ||
      gameState === 'loading' ||
      gameState === 'title' ||
      gameState === 'matchmaking';
    if (inLobbyAudioState) {
      soundEngine.startLobbyMusic();
    } else {
      soundEngine.stopLobbyMusic();
    }
  }, [gameState]);

  // Sync CrazyGames HTML5 SDK v3 lifecycle signals (loadingStart/Stop & gameplayStart/Stop)
  useEffect(() => {
    if (gameState === 'loading') {
      cgLoadingStart();
    } else {
      cgLoadingStop();
    }
    if (gameState === 'playing') {
      cgGameplayStart();
    } else {
      cgGameplayStop();
    }
  }, [gameState]);

  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => isFullscreenActive());
  const canUseFullscreen = isFullscreenSupported();
  const handleToggleFullscreen = useCallback(() => {
    void toggleFullscreen().then((active) => setIsFullscreen(active));
  }, []);

  const handleCycleTimeOfDay = useCallback(() => {
    const order = ['day', 'evening', 'night', 'auto'] as const;
    const current = saveRef.current.timeOfDay ?? 'auto';
    const nextIdx = (order.indexOf(current) + 1) % order.length;
    const nextMode = order[nextIdx];
    engineRef.current?.setTimeOfDayMode(nextMode, true);
    updateSave({
      ...saveRef.current,
      timeOfDay: nextMode,
    });
  }, [updateSave]);

  useEffect(() => {
    const unsubscribe = subscribeFullscreenChange((active) => {
      setIsFullscreen(active);
    });
    const onFullscreenKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.code === 'KeyF') {
        e.preventDefault();
        void toggleFullscreen().then((active) => setIsFullscreen(active));
      }
    };
    window.addEventListener('keydown', onFullscreenKey);
    return () => {
      unsubscribe();
      window.removeEventListener('keydown', onFullscreenKey);
    };
  }, []);

  const createInviteRef = useRef(handleCreate1v1Invite);
  createInviteRef.current = handleCreate1v1Invite;

  useEffect(() => {
    setCrazyGamesLifecycleHooks({
      onPlatformMuteChange: (platformMuted) => {
        soundEngine.setPlatformMuted(platformMuted);
      },
      onAdPause: (pausedForAd) => {
        if (pausedForAd) {
          engineRef.current?.setPaused(true);
        } else if (gameStateRef.current === 'playing') {
          engineRef.current?.setPaused(false);
        }
      },
      onDisableChatChange: (disabled) => {
        if (disabled) {
          setChatError('Chat is disabled by platform settings.');
        } else {
          setChatError((prev) => (prev === 'Chat is disabled by platform settings.' ? null : prev));
        }
      },
    });
    let removeJoinRoomListener = () => {};
    void initializeCrazyGames().then((ready) => {
      const inCg = ready && isInsideCrazyGames();
      setInsideCrazyGames(inCg);
      if (!ready) {
        // Fallback seamlessly to guest/legacy localStorage when outside CrazyGames or SDK blocked
        const fallbackLoaded = loadPlayerSave({
          identity: auth.currentUser?.emailVerified
            ? { provider: 'google', userId: auth.currentUser.uid }
            : { provider: 'guest' },
          fallbackSave: saveRef.current,
          useCrazyGamesData: false,
          debug: Boolean(import.meta.env.DEV),
        });
        saveRef.current = fallbackLoaded.save;
        setSave(fallbackLoaded.save);
        engineRef.current?.updateSaveData(fallbackLoaded.save);
        return;
      }
      // Check CrazyGames user profile & sync namespaced CrazyGames Cloud Data save
      void initCrazyGamesAuth({
        debug: Boolean(import.meta.env.DEV),
        onChange: (nextCgUser) => {
          applyCrazyGamesProfile(nextCgUser);
        },
      }).then((initialCgUser) => {
        if (initialCgUser) {
          applyCrazyGamesProfile(initialCgUser);
        } else {
          // Hydrate guest progress from CrazyGames Data Module if richer than localStorage
          const cgGuestLoaded = loadPlayerSave({
            identity: { provider: 'guest' },
            fallbackSave: saveRef.current,
            useCrazyGamesData: true,
            debug: Boolean(import.meta.env.DEV),
          });
          const cgMerged = loadSaveDataFromCrazyGames(cgGuestLoaded.save) ?? cgGuestLoaded.save;
          saveRef.current = cgMerged;
          setSave(cgMerged);
          engineRef.current?.updateSaveData(cgMerged);
        }
      });
      if (typeof saveRef.current.musicVolume === 'number') {
        soundEngine.setMusicVolume(saveRef.current.musicVolume);
      }
      if (typeof saveRef.current.sfxVolume === 'number') {
        soundEngine.setSfxVolume(saveRef.current.sfxVolume);
      }
      const launchInviteRoom = (rawRoomId?: string | null) => {
        const cleaned = rawRoomId ? normalizeRoomCode(rawRoomId) : '';
        if (cleaned && isValidInviteRoomCode(cleaned)) {
          setPendingInviteRoomCode(cleaned);
          setPrivateLobbyAutoOpen(true);
          setGameState('matchmaking');
        }
      };

      const urlOrSdkRoomId = getCrazyGamesInviteRoomCode();
      if (urlOrSdkRoomId) {
        launchInviteRoom(urlOrSdkRoomId);
      } else if (isCrazyGamesInstantMultiplayer()) {
        // CrazyGames requirement: Instant Multiplayer launches straight into a hosted private lobby with Invite button
        setPrivateLobbyAutoOpen(true);
        setGameState('matchmaking');
        void createInviteRef.current('world');
      }

      removeJoinRoomListener = addCrazyGamesJoinRoomListener((params) => {
        const joinedCode = getCrazyGamesInviteRoomCode(params);
        if (joinedCode) {
          launchInviteRoom(joinedCode);
        }
      });
    });

    // CrazyGames iframe compliance: prevent arrow/space scroll jumps & suppress right-click menu on canvas
    const handleIframeKeyGuard = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);
      if (isEditable) return;
      if (
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown' ||
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight' ||
        e.key === ' '
      ) {
        e.preventDefault();
      }
    };
    const handleContextMenuGuard = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.tagName === 'CANVAS') {
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', handleIframeKeyGuard, { passive: false });
    window.addEventListener('contextmenu', handleContextMenuGuard);

    return () => {
      window.removeEventListener('keydown', handleIframeKeyGuard);
      window.removeEventListener('contextmenu', handleContextMenuGuard);
      removeJoinRoomListener();
      hideCrazyGamesInviteButton();
      cgLoadingStop();
      cgGameplayStop();
      soundEngine.setPlatformMuted(false);
      soundEngine.stopLobbyMusic();
    };
  }, []);

  // Skybox, lighting, and celestial transitions are synchronized directly inside RunnerEngine.updateDistrictAndWeather
  // (and flushed immediately on instant DAY/DUSK/NIGHT/AUTO toggles) to prevent stale HUD overrides.

  // Mount Three.js RunnerEngine once
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    soundEngine.setAudioPreferences(
      saveRef.current.musicEnabled,
      saveRef.current.sfxEnabled,
    );

    const engine = new RunnerEngine(mountEl, saveRef.current, {
      onHUDUpdate: (nextHud) => {
        setHud(nextHud);
        if (nextHud.distance <= 5) {
          runNearMissLiveRef.current = 0;
          runBestComboLiveRef.current = 0;
        }
        if (nextHud.stuntComboCount > runBestComboLiveRef.current) {
          runBestComboLiveRef.current = nextHud.stuntComboCount;
        }
        // Throttled live achievement unlock check (once/sec instead of every HUD tick to eliminate GC churn at high speed)
        const nowAchMs = performance.now();
        if (nowAchMs - lastAchievementCheckMsRef.current >= 1000) {
          lastAchievementCheckMsRef.current = nowAchMs;
          const base = saveRef.current;
          const projected: PersistentSaveData = {
            ...base,
            highScore: Math.max(base.highScore, nextHud.score),
            bestDistance: Math.max(base.bestDistance, nextHud.distance),
            totalDistance: base.totalDistance + nextHud.distance,
            bestTopSpeedKmh: Math.max(base.bestTopSpeedKmh ?? 0, nextHud.speedKmh),
            totalNearMisses: (base.totalNearMisses ?? 0) + runNearMissLiveRef.current,
            totalEventsSurvived: (base.totalEventsSurvived ?? 0) + (nextHud.eventsSurvived ?? 0),
            bestStuntCombo: Math.max(base.bestStuntCombo ?? 0, runBestComboLiveRef.current),
            totalCoinsCollected: (base.totalCoinsCollected ?? 0) + nextHud.runCoins,
            totalObstaclesJumped:
              (base.totalObstaclesJumped ?? 0) + (nextHud.obstaclesJumped ?? 0),
          };
          const newlyUnlocked = computeRunnerAchievements(projected).find(
            (a) => a.unlocked && !announcedAchievementIdsRef.current.has(a.id),
          );
          if (newlyUnlocked) {
            announcedAchievementIdsRef.current.add(newlyUnlocked.id);
            soundEngine.playAchievementUnlock(newlyUnlocked.rarity);
            cgHappytime();
            setRecentAchievement({
              id: newlyUnlocked.id,
              code: newlyUnlocked.code,
              title: newlyUnlocked.title,
              subtitle: newlyUnlocked.subtitle,
            });
            if (recentAchievementTimerRef.current) {
              window.clearTimeout(recentAchievementTimerRef.current);
            }
            recentAchievementTimerRef.current = window.setTimeout(() => {
              setRecentAchievement(null);
            }, 3200);
          }
        }
      },
      onHitFlash: triggerHitFlash,
      onCoinEarned: triggerCoinEarned,
      onNearMiss: () => {
        runNearMissLiveRef.current += 1;
        setNearMissAlert(true);
        if (nearMissTimerRef.current) window.clearTimeout(nearMissTimerRef.current);
        nearMissTimerRef.current = window.setTimeout(() => setNearMissAlert(false), 780);
      },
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
          undefined,
          stats.topSpeedKmh,
          {
            nearMisses: stats.nearMisses,
            eventsSurvived: stats.eventsSurvived,
            bestStuntCombo: stats.bestStuntCombo,
            obstaclesJumped: stats.obstaclesJumped,
          },
        );
        updateSave(outcome.save);
        const weekKeyNow = getCurrentWeekKey();
        const prevWeekDist =
          localWeeklyProgressRef.current.weekKey === weekKeyNow
            ? localWeeklyProgressRef.current.distance
            : 0;
        const nextWeeklyDistance = prevWeekDist + Math.max(0, Math.round(stats.distance));
        const nextWeeklyObj = { weekKey: weekKeyNow, distance: nextWeeklyDistance };
        localWeeklyProgressRef.current = nextWeeklyObj;
        setLocalWeeklyProgress(nextWeeklyObj);
        try {
          window.localStorage.setItem('rgm_weekly_progress_v1', JSON.stringify(nextWeeklyObj));
        } catch {
          // Storage optional
        }
        if (auth.currentUser?.emailVerified) {
          void syncDailyLeaderboardEntry({
            dayKey: outcome.save.todayDateKey,
            playerName: outcome.save.playerName,
            avatarId: outcome.save.avatarStyle,
            photoUrl: outcome.save.avatarSource === 'google' ? outcome.save.photoUrl : '',
            avatarSource: outcome.save.avatarSource,
            equippedAvatarId: outcome.save.equippedAvatarId,
            equippedAvatarFrameId: outcome.save.equippedAvatarFrameId,
            todayDistance: outcome.save.todayDistance,
            bestDistance: outcome.save.bestDistance,
            matchesWon: outcome.save.matchesWon,
          }).catch(() => {});
          void syncWeeklyLeaderboardEntry({
            weekKey: weekKeyNow,
            playerName: outcome.save.playerName,
            avatarId: outcome.save.avatarStyle,
            photoUrl: outcome.save.avatarSource === 'google' ? outcome.save.photoUrl : '',
            avatarSource: outcome.save.avatarSource,
            equippedAvatarId: outcome.save.equippedAvatarId,
            equippedAvatarFrameId: outcome.save.equippedAvatarFrameId,
            weeklyDistance: nextWeeklyDistance,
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
    engine.setArenaBillboardSubtitle('1V1 HEAD-TO-HEAD DUEL · LIVE');
    engine.setRenderActive(stateManagerRef.current.isRender3DActive());
    engineRef.current = engine;

    // Support ?autostart=1 for automated testing and quick launch directly into active 4v4 gameplay
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const s = saveRef.current;
      const solo = createSoloAiMatchRoster({
        userUid: auth.currentUser?.uid,
        userTeam: 'alpha',
        userName: s.playerName,
        userAvatar: s.avatarStyle,
        userLevel: computeRunnerLevel(s.totalDistance),
        userBestDistance: s.bestDistance,
        previousAiId: lastSoloAiIdRef.current,
      });
      lastSoloAiIdRef.current = solo.aiOpponent.id;
      try {
        window.localStorage.setItem('rgm_last_solo_ai_id', solo.aiOpponent.id);
      } catch {
        // Storage optional
      }
      squadMatchRef.current = solo.roster;
      setSquadMatch(solo.roster);
      engine.setArenaBillboardSubtitle(`1V1 SOLO VS ${solo.aiOpponent.playerName} · LIVE`);
      lastAnnouncedRankTierRef.current = 1;
      runStartTotalDistanceRef.current = s.totalDistance;
      lastAnnouncedLevelRef.current = computeRunnerLevel(s.totalDistance);
      setLevelUpQueue(params.get('levelup') === '1' ? [createRankUpPreviewEvent(3)] : []);
      gameStateRef.current = 'playing';
      setGameState('playing');
      engine.startNewRun();
      if (params.get('guide') === '1') {
        engine.setPaused(true);
        setShowMobileGuide(true);
      }
      const forcedZoneEvent = params.get('zoneEvent');
      if (
        forcedZoneEvent === 'cyber_storm' ||
        forcedZoneEvent === 'neon_leak' ||
        forcedZoneEvent === 'overdrive_surge'
      ) {
        engine.triggerZoneEventNow(forcedZoneEvent);
      }
    } else if (params.get('loading') === '1') {
      setLoadingMode('startup');
      gameStateRef.current = 'loading';
      setGameState('loading');
    } else if (params.get('gameover') === '1') {
      const s = saveRef.current;
      const solo = createSoloAiMatchRoster({
        userUid: auth.currentUser?.uid,
        userTeam: 'alpha',
        userName: s.playerName,
        userAvatar: s.avatarStyle,
        userLevel: computeRunnerLevel(s.totalDistance),
        userBestDistance: s.bestDistance,
        previousAiId: lastSoloAiIdRef.current,
      });
      lastSoloAiIdRef.current = solo.aiOpponent.id;
      finalizeCompletedMatch(
        { ...solo.roster, winningTeam: 'bravo' },
        {
          score: 4280,
          distance: 182,
          coinsEarned: 36,
          topSpeedKmh: 116,
          isNewHighScore: false,
          revivedOnce: false,
        },
      );
    }

    return () => {
      clearDuelCountdownTimers();
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
      if (coinEarnTimerRef.current !== null) window.clearTimeout(coinEarnTimerRef.current);
      engine.dispose();
      engineRef.current = null;
    };
  }, [clearDuelCountdownTimers, finalizeCompletedMatch, triggerCoinEarned, triggerHitFlash, updateSave]);

  // Android-only mode: all gameplay & menu actions run exclusively via touch gestures and native hardware Back button (rgm:android-back).

  // Auto-prune local preview chat messages older than 24h
  useEffect(() => {
    const prune = () => {
      setGuestPreviewMessages((prev) => {
        const fresh = filterFreshChatMessages(prev);
        return fresh.length === prev.length ? prev : fresh;
      });
    };
    prune();
    const timer = window.setInterval(prune, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const activeChatMessages = useMemo(
    () =>
      filterFreshChatMessages(
        authUser?.emailVerified ? remoteChatMessages : guestPreviewMessages,
      ),
    [authUser?.emailVerified, guestPreviewMessages, remoteChatMessages],
  );

  const activeInviteRooms = authUser?.emailVerified
    ? remoteInviteRooms
    : guestInviteRooms;

  // Automatically expire hostedRoomCode after 5 minutes (INVITE_ROOM_TTL_MS)
  useEffect(() => {
    if (!hostedRoomCode) return;
    const room = activeInviteRooms[hostedRoomCode];
    if (!room) return;
    const markExpired = () => {
      if (auth.currentUser && auth.currentUser.emailVerified) {
        void expireDuelInviteRoom(hostedRoomCode);
      } else {
        setGuestInviteRooms((prev) => {
          const existing = prev[hostedRoomCode];
          if (!existing || existing.status === 'cancelled' || existing.status === 'started') {
            return prev;
          }
          return {
            ...prev,
            [hostedRoomCode]: { ...existing, status: 'expired', updatedAtMs: Date.now() },
          };
        });
      }
      setHostedRoomCode((curr) => (curr === hostedRoomCode ? null : curr));
      setInviteFeedback(`Room ${hostedRoomCode} expired after 5 minutes.`);
    };

    if (room.status === 'cancelled') {
      setHostedRoomCode(null);
      return;
    }
    if (room.status === 'expired' || isInviteRoomExpired(room.createdAtMs, Date.now())) {
      markExpired();
      return;
    }
    const remainingMs = Math.max(0, room.createdAtMs + INVITE_ROOM_TTL_MS - Date.now());
    const timer = window.setTimeout(markExpired, remainingMs + 150);
    return () => window.clearTimeout(timer);
  }, [activeInviteRooms, hostedRoomCode]);

  const currentWeekKey = getCurrentWeekKey();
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
  const displayWeeklyLeaderboard = useMemo(
    () =>
      buildDisplayWeeklyLeaderboard(
        remoteWeeklyLeaderboard,
        save,
        authUser?.uid ?? null,
        currentWeekKey,
        localWeeklyProgress.weekKey === currentWeekKey
          ? Math.max(localWeeklyProgress.distance, save.todayDistance)
          : save.todayDistance,
      ),
    [remoteWeeklyLeaderboard, save, authUser?.uid, currentWeekKey, localWeeklyProgress],
  );

  const lobbyNotifications = useMemo<LobbyNotificationItem[]>(() => {
    const items: LobbyNotificationItem[] = [];
    const selfUid = authUser?.uid ?? 'local_guest';
    const nowMs = Date.now();

    for (const room of Object.values(activeInviteRooms)) {
      if (!room || room.status !== 'waiting') continue;
      if (isInviteRoomExpired(room.createdAtMs, nowMs)) continue;
      if (room.hostUid === selfUid) continue;
      items.push({
        id: `invite_${room.roomCode}`,
        kind: 'invite',
        title: `1v1 Invite · ${room.hostName}`,
        message: `Room ${room.roomCode} is waiting for your challenge!`,
        timestampMs: room.createdAtMs,
        roomCode: room.roomCode,
        senderName: room.hostName,
        senderUid: room.hostUid,
        actionLabel: 'Accept & Play',
      });
    }

    if (canClaimDailyAdReward(save)) {
      items.push({
        id: `daily_${save.todayDateKey}`,
        kind: 'daily_reward',
        title: 'Daily Reward Ready',
        message: 'Claim your daily coin bonus and keep your streak alive.',
        timestampMs: nowMs,
        actionLabel: 'Claim Now',
      });
    }

    if (!save.welcomeCoinClaimed || !save.welcomeBundleClaimed) {
      items.push({
        id: 'welcome_gift_pending',
        kind: 'welcome_gift',
        title: 'Welcome Gift Available',
        message: 'Free starter coins and runner avatar bundle are waiting.',
        timestampMs: nowMs,
        actionLabel: 'Open Gift',
      });
    }

    for (const f of friends.slice(0, 3)) {
      items.push({
        id: `friend_${f.friendUid}`,
        kind: 'friend',
        title: `Friend · ${f.friendName}`,
        message: `LVL ${f.level} is in your friends list — invite for a 1v1 duel!`,
        timestampMs: f.addedAtMs,
        senderName: f.friendName,
        senderUid: f.friendUid,
        actionLabel: 'Open Friends',
      });
    }

    return items.filter((item) => !dismissedNotificationIds.includes(item.id));
  }, [activeInviteRooms, authUser?.uid, dismissedNotificationIds, friends, save]);

  // Real-time lobby notification chime when new alerts arrive after initial render
  const seenNotifIdsRef = useRef<Set<string> | null>(null);
  useEffect(() => {
    const currentIds = new Set(lobbyNotifications.map((n) => n.id));
    if (seenNotifIdsRef.current === null) {
      seenNotifIdsRef.current = currentIds;
      return;
    }
    if (gameState !== 'playing') {
      const newAlert = lobbyNotifications.find((n) => !seenNotifIdsRef.current?.has(n.id));
      if (newAlert) {
        const alertKind =
          newAlert.kind === 'invite'
            ? 'invite'
            : newAlert.kind === 'daily_reward' || newAlert.kind === 'welcome_gift'
              ? 'reward'
              : 'info';
        soundEngine.playNotification(alertKind);
      }
    }
    seenNotifIdsRef.current = currentIds;
  }, [lobbyNotifications, gameState]);

  // Automatically unlock and persist exclusive Level-Up Avatar, Frame, or Coin rewards on Lobby entry
  useEffect(() => {
    if (gameState !== 'title') return;
    const currentLv = computeRunnerLevel(save.totalDistance);
    if (currentLv < 2) return;
    const res = claimPendingLevelRewards(saveRef.current, currentLv);
    if (res.rewards.length > 0) {
      updateSave(res.save);
    }
  }, [gameState, save.totalDistance, updateSave]);

  // Global console-grade lobby button tap sound FX + tactile glass ripple effect
  useEffect(() => {
    if (gameState === 'playing') return undefined;
    const handlePointerDown = (ev: PointerEvent) => {
      const target = ev.target as HTMLElement | null;
      if (!target) return;
      const btn = target.closest('button, [role="button"]') as HTMLElement | null;
      if (!btn) return;
      if (btn.hasAttribute('disabled') || btn.getAttribute('aria-disabled') === 'true') return;
      const label = (
        btn.getAttribute('aria-label') ||
        btn.getAttribute('data-testid') ||
        btn.textContent ||
        ''
      ).toLowerCase();
      const isBack =
        label.includes('close') ||
        label.includes('back') ||
        label.includes('cancel') ||
        label.includes('dismiss');
      if (isBack) {
        soundEngine.playUiBack();
      } else {
        soundEngine.playUiClick();
      }
      if (typeof document !== 'undefined' && ev.clientX > 0 && ev.clientY > 0) {
        const ripple = document.createElement('span');
        ripple.className = 'rgm-tap-ripple';
        ripple.style.left = `${ev.clientX}px`;
        ripple.style.top = `${ev.clientY}px`;
        document.body.appendChild(ripple);
        window.setTimeout(() => ripple.remove(), 460);
      }
    };
    window.addEventListener('pointerdown', handlePointerDown, { passive: true, capture: true });
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown, true);
    };
  }, [gameState]);

  // Sync leaderboard rankings onto building LCD screens outside active sprints so network updates never stall frames
  useEffect(() => {
    if (gameState === 'playing') return;
    engineRef.current?.setLiveLeaderboard(
      displayLeaderboard.slice(0, 6).map((row, idx) => ({
        rank: idx + 1,
        name: row.playerName,
        distance: row.todayDistance,
        isLocal: row.isLocal,
      })),
    );
  }, [displayLeaderboard, gameState]);

  const yourSummary = computeTeamSummary(squadMatch.runners, squadMatch.userTeam);
  const localEliminatedWhileTeamAlive =
    gameState === 'playing' &&
    localEliminated &&
    yourSummary.aliveCount > 0 &&
    squadMatch.winningTeam === null;

  return (
    <main className="relative w-screen h-dvh overflow-hidden bg-[#060913]">
      <NetworkStatusBanner isPlaying={gameState === 'playing'} />
      {/* Isolated WebGL Mount Container (hidden behind intro/splash/loading to prevent home-scene flash before lobby) */}
      <div
        ref={canvasMountRef}
        data-testid="game-canvas-container"
        className={`game-canvas-host fixed inset-0 w-full h-full transition-opacity duration-300 ${
          gameState === 'intro' || gameState === 'splash' || gameState === 'loading'
            ? 'opacity-0 pointer-events-none'
            : 'opacity-100'
        }`}
      />

      {(gameState === 'splash' ||
        (gameState === 'intro' &&
          introExiting &&
          !auth.currentUser &&
          !authUser &&
          !save.hasEnteredLobby)) && (
        <SplashScreen
          revealImmediately={gameState === 'intro'}
          save={save}
          authUser={authUser}
          cgUser={cgUser}
          isCrazyGames={insideCrazyGames}
          runnerProfile={runnerProfile}
          signingIn={signingIn}
          authError={splashAuthError}
          onContinueWithGoogle={() => void handleSplashGoogle()}
          onSignInCrazyGames={() => void handleSignInCrazyGames()}
          onContinueAsGuest={() => void handleSplashGuest()}
          onEnterLobby={handleEnterLoading}
          onSwitchToGuest={() => void handleSplashGuest()}
          onToggleMute={handleToggleMute}
          onUpdateProfile={handleUpdateProfile}
        />
      )}

      {(gameState === 'loading' ||
        (gameState === 'intro' &&
          introExiting &&
          (Boolean(auth.currentUser) || Boolean(authUser) || save.hasEnteredLobby))) && (
        <LoadingScreen
          save={save}
          authUser={authUser}
          mode={gameState === 'loading' ? loadingMode : 'startup'}
          preloadAssets={handlePreloadEnvironmentAssets}
          onComplete={handleLoadingComplete}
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
          cgUser={cgUser}
          isCrazyGames={insideCrazyGames}
          cloudSynced={Boolean((authUser?.emailVerified || cgUser) && cloudSaveSynced)}
          chatMessages={activeChatMessages}
          chatError={chatError}
          sendingChat={sendingChat}
          inviteRoomsByCode={activeInviteRooms}
          hostedRoomCode={hostedRoomCode}
          inviteBusy={inviteBusy}
          inviteFeedback={inviteFeedback}
          leaderboardEntries={displayLeaderboard}
          weeklyLeaderboardEntries={displayWeeklyLeaderboard}
          weekKey={currentWeekKey}
          friends={friends}
          presenceByUid={friendPresences}
          outgoingInvite={activeOutgoingInvite}
          notifications={lobbyNotifications}
          onSignIn={() => void handleSignIn()}
          onSignInCrazyGames={() => void handleSignInCrazyGames()}
          onSignOut={() => void handleSignOut()}
          onReturnToLogin={() => void handleReturnToLogin()}
          onStart={handleOpenMatchmaking}
          onOpenShop={handleOpenShop}
          onOpenMissions={() => setShowMissions(true)}
          onOpenDailyReward={() => setShowDailyReward(true)}
          onToggleMute={handleToggleMute}
          onApplySettings={handleApplySettings}
          onResetSettings={handleResetSettings}
          onChangeDifficultyMode={handleChangeDifficultyMode}
          onUpdateProfile={handleUpdateProfile}
          onSendChatMessage={handleSendChatMessage}
          onCreate1v1Invite={handleCreate1v1Invite}
          onJoin1v1Room={(code) => {
            void handleJoin1v1Room(code);
          }}
          onCancelHostedRoom={handleCancelHostedRoom}
          onAddFriend={handleAddFriend}
          onRemoveFriend={handleRemoveFriend}
          onSendDirectInvite={handleSendDirectInvite}
          onCancelDirectInvite={(id) => void handleCancelDirectInvite(id)}
          onChallengeFriend={handleChallengeFriend}
          onDismissNotification={handleDismissNotification}
          isFullscreen={isFullscreen}
          onToggleFullscreen={canUseFullscreen ? handleToggleFullscreen : undefined}
          onCreateRoomFromLobby={() => {
            setPrivateLobbyAutoOpen(true);
            setChatError(null);
            setRoomActionError(null);
            setGameState('matchmaking');
            gameStateRef.current = 'matchmaking';
            void handleCreate1v1Invite('world');
          }}
          onJoinRoomFromLobby={(roomCode) => {
            setPendingInviteRoomCode(roomCode);
            void handleJoin1v1Room(roomCode).then((joined) => {
              if (!joined) {
                setPrivateLobbyAutoOpen(true);
              }
            });
          }}
          onEquipLevelReward={(kind, id) => {
            if (kind === 'avatar') {
              handleBuyOrEquipAvatar(id);
            } else {
              handleBuyOrEquipAvatarFrame(id);
            }
          }}
        />
      )}

      {gameState === 'matchmaking' && (
        <SquadMatchModal
          save={save}
          roster={squadMatch}
          authUser={authUser}
          cgUser={cgUser}
          isCrazyGames={insideCrazyGames}
          connectingRoom={connectingRoom}
          difficulty={resolveEffectiveDifficulty(save).id}
          openRooms={openRooms}
          hostedPrivateCode={hostedRoomCode}
          hostedRoomCreatedAtMs={
            hostedRoomCode ? (activeInviteRooms[hostedRoomCode]?.createdAtMs ?? null) : null
          }
          privateBusy={inviteBusy}
          privateFeedback={inviteFeedback}
          roomError={roomActionError || chatError}
          onSelectTeamSlot={handleSelectTeamSlot}
          onLaunchMatch={handleLaunchSquadMatch}
          onCancel={handleCancelMatchmaking}
          onSignIn={() => void handleSignIn()}
          onSignInCrazyGames={() => void handleSignInCrazyGames()}
          onRefreshSearch={handleOpenMatchmaking}
          onJoinOpenRoom={(matchId) => void handleJoinOpenSquadRoom(matchId)}
          onCreatePrivateCode={() => void handleCreate1v1Invite('world')}
          onJoinPrivateCode={(code) => void handleJoin1v1Room(code)}
          onCancelPrivateCode={(code) => void handleCancelHostedRoom(code)}
          initialTab={privateLobbyAutoOpen ? 'private' : 'quick'}
          initialPrivateCode={pendingInviteRoomCode}
        />
      )}

      {gameState === 'playing' && (
        <GameHUD
          hud={hud}
          squadMatch={squadMatch}
          equippedTrail={save.equippedTrail}
          localPhotoUrl={
            cgUser?.profilePictureUrl
              ? cgUser.profilePictureUrl
              : save.avatarSource === 'google'
                ? sanitizePhotoUrl(save.photoUrl || authUser?.photoURL)
                : ''
          }
          localAvatarId={save.equippedAvatarId}
          localFrameId={save.equippedAvatarFrameId}
          hitFlash={hitFlash}
          coinEarnEvent={coinEarnEvent}
          nearMissAlert={nearMissAlert}
          recentAchievement={recentAchievement}
          localEliminatedWhileTeamAlive={localEliminatedWhileTeamAlive}
          revivedOnce={localRevivedOnce}
          voiceState={voiceState}
          onToggleVoiceMic={handleToggleVoiceMic}
          onToggleVoiceSpeaker={handleToggleVoiceSpeaker}
          onPause={handlePause}
          onReviveInMatch={handleReviveInMatch}
          onFastForwardMatch={handleFastForwardMatch}
          isFullscreen={isFullscreen}
          onToggleFullscreen={canUseFullscreen ? handleToggleFullscreen : undefined}
          timeOfDayMode={save.timeOfDay ?? 'auto'}
          onCycleTimeOfDay={handleCycleTimeOfDay}
        />
      )}

      <LevelUpBannerOverlay
        notification={activeLevelUp}
        hapticsEnabled={!save.muted && save.sfxEnabled && save.hapticIntensity !== 'off'}
        hapticIntensity={save.hapticIntensity}
      />

      {showMobileGuide && gameState === 'playing' && (
        <MobileControlGuideOverlay onStartRun={handleDismissMobileGuide} />
      )}

      {/* Synchronized 3-2-1-GO 1v1 Duel Launch Countdown Overlay */}
      {duelCountdown && (
        <div
          data-testid="duel-countdown-overlay"
          className="fixed inset-0 z-40 pointer-events-auto flex flex-col items-center justify-center bg-[#040a18]/88 px-4 text-center"
        >
          <div className="px-4 py-1.5 rounded-xl bg-[#07152e]/90 border border-cyan-300/75 text-cyan-200 text-xs sm:text-sm font-black uppercase tracking-[0.2em] shadow-[0_0_20px_rgba(34,211,238,0.35)]">
            1V1 DUEL READY · ROOM {duelCountdown.roomCode}
          </div>
          <div className="mt-3 flex items-center gap-3 text-sm sm:text-lg font-black uppercase tracking-wider">
            <span className="text-cyan-300">{duelCountdown.hostName}</span>
            <span className="text-amber-300">VS</span>
            <span className="text-rose-400">{duelCountdown.guestName}</span>
          </div>
          <div
            data-testid="duel-countdown-value"
            className="mt-4 text-7xl sm:text-9xl font-black italic tracking-tight bg-gradient-to-b from-white via-cyan-200 to-amber-300 bg-clip-text text-transparent drop-shadow-[0_0_32px_rgba(34,211,238,0.85)] animate-pulse"
          >
            {duelCountdown.step > 0 ? duelCountdown.step : 'GO!'}
          </div>
        </div>
      )}

      {gameState === 'paused' && (
        <PauseModal
          muted={save.muted}
          musicVolume={save.musicVolume ?? soundEngine.getMusicVolume()}
          sfxVolume={save.sfxVolume ?? soundEngine.getSfxVolume()}
          onChangeMusicVolume={(val) => {
            soundEngine.setMusicVolume(val);
            const nextEnabled = val > 0.001;
            updateSave({
              ...saveRef.current,
              musicVolume: val,
              musicEnabled: nextEnabled,
              muted: !nextEnabled && !saveRef.current.sfxEnabled,
            });
          }}
          onChangeSfxVolume={(val) => {
            soundEngine.setSfxVolume(val);
            const nextEnabled = val > 0.001;
            updateSave({
              ...saveRef.current,
              sfxVolume: val,
              sfxEnabled: nextEnabled,
              muted: !saveRef.current.musicEnabled && !nextEnabled,
            });
          }}
          onResume={handleResume}
          onRestart={handleLaunchSquadMatch}
          onToggleMute={handleToggleMute}
          onRequestExit={() => setShowExitConfirm(true)}
          isFullscreen={isFullscreen}
          onToggleFullscreen={canUseFullscreen ? handleToggleFullscreen : undefined}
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
          localUid={authUser?.uid ?? 'local_guest'}
          friends={friends}
          onAddFriend={handleAddFriend}
          onPlayAgain={handlePlayAgain}
          onWatchAdCoins={handleWatchAdCoins}
          onOpenShop={handleOpenShop}
          onMainMenu={handleConfirmExit}
        />
      )}

      {showShop && (
        <ShopModal
          save={save}
          googlePhotoUrl={sanitizePhotoUrl(save.photoUrl || authUser?.photoURL)}
          onUpgrade={handleUpgrade}
          onBuyOrEquipAvatar={handleBuyOrEquipAvatar}
          onUnequipAvatar={handleUnequipAvatar}
          onBuyOrEquipAvatarFrame={handleBuyOrEquipAvatarFrame}
          onWatchAdCoins={handleWatchAdCoins}
          onClose={() => setShowShop(false)}
        />
      )}

      {showMissions && (
        <MissionsModal
          save={save}
          onClaimDailyMission={handleClaimDailyMission}
          onClaimAchievement={handleClaimAchievement}
          onClose={() => setShowMissions(false)}
        />
      )}

      {gameState === 'title' && showDailyReward && (
        <DailyRewardModal
          save={save}
          onClaimDailyAdCoins={handleClaimDailyAdCoins}
          onEquipAvatar={(avatarId) => {
            handleBuyOrEquipAvatar(avatarId);
          }}
          onEquipFrame={(frameId) => {
            handleBuyOrEquipAvatarFrame(frameId);
          }}
          onOpenWelcomeGifts={() => {
            setShowDailyReward(false);
            setShowWelcomeGift(true);
          }}
          onClose={() => setShowDailyReward(false)}
        />
      )}

      {gameState === 'title' && showWelcomeGift && !showShop && !showDailyReward && (
        <WelcomeGiftModal
          save={save}
          onClaimCoins={handleClaimWelcomeCoins}
          onClaimAvatarBundle={handleClaimWelcomeAvatarBundle}
          onClose={handleDismissWelcomeGift}
        />
      )}

      {/* PUBG-style Direct 1v1 Match Invite Cards (shown outside active runs) */}
      {(gameState === 'title' || gameState === 'matchmaking') && activeIncomingInvite && (
        <IncomingGameInviteCard
          invite={activeIncomingInvite}
          busy={gameInviteBusy}
          onAccept={(inv) => void handleAcceptDirectInvite(inv)}
          onDecline={(inv) => void handleDeclineDirectInvite(inv)}
          onExpire={handleExpireDirectInvite}
        />
      )}
      {(gameState === 'title' || gameState === 'matchmaking') && activeOutgoingInvite && (
        <OutgoingGameInviteBanner
          invite={activeOutgoingInvite}
          busy={gameInviteBusy}
          onCancel={(id) => void handleCancelDirectInvite(id)}
        />
      )}
    </main>
  );
}
