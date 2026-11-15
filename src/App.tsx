import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { GameHUD } from './components/GameHUD';
import { GameOverModal, type SectorSubmitStatus } from './components/GameOverModal';
import { ExitConfirmModal, PauseModal } from './components/PauseModal';
import { SectorLeaderboardModal } from './components/SectorLeaderboardModal';
import { ShopModal } from './components/ShopModal';
import { TitleScreen } from './components/TitleScreen';
import {
  auth,
  claimPreviousDayJackpot,
  ensureRunnerProfile,
  fetchPreviousDayArchive,
  signInWithGoogle,
  signOutUser,
  submitSectorRun,
  subscribeAuth,
  subscribeSectorKing,
  subscribeTopRuns,
  syncDailySectorReset,
  testFirestoreConnection,
} from './firebase/turfWarService';
import { soundEngine } from './game/audio';
import {
  grantAdReward,
  grantJackpotCoins,
  loadSaveData,
  persistSaveData,
  purchaseOrEquipTrail,
  purchaseUpgrade,
  recordRunOutcome,
  TIME_OF_DAY_OPTIONS,
  updatePlayerProfile,
  WEATHER_OPTIONS,
} from './game/economy';
import { RunnerEngine } from './game/RunnerEngine';
import {
  ACTIVE_SECTOR_ID,
  createEmptySectorKing,
  getUtcDayKey,
  JACKPOT_COINS,
  type RunnerCrownProfile,
  type SectorArchiveState,
  type SectorKingState,
  type SectorRunEntry,
} from './game/turfWar';
import type {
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
  const [gameState, setGameState] = useState<GameState>('title');
  const [hud, setHud] = useState<HUDState>(INITIAL_HUD);
  const [runStats, setRunStats] = useState<RunStats | null>(null);
  const [showShop, setShowShop] = useState(false);
  const [showTurfWar, setShowTurfWar] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [hitFlash, setHitFlash] = useState<'red' | 'cyan' | null>(null);

  // King of the Sector (24-Hour Turf War) & Firebase state
  const [activeSectorId, setActiveSectorId] = useState<string>(ACTIVE_SECTOR_ID);
  const [sectorKing, setSectorKing] = useState<SectorKingState>(() =>
    createEmptySectorKing(ACTIVE_SECTOR_ID),
  );
  const [topRuns, setTopRuns] = useState<SectorRunEntry[]>([]);
  const [previousArchive, setPreviousArchive] = useState<SectorArchiveState | null>(null);
  const [authUser, setAuthUser] = useState<User | null>(() => auth.currentUser);
  const [runnerProfile, setRunnerProfile] = useState<RunnerCrownProfile | null>(null);
  const [dethronedThisRun, setDethronedThisRun] = useState(false);
  const [dethronedBanner, setDethronedBanner] = useState(false);
  const [sectorSubmitStatus, setSectorSubmitStatus] = useState<SectorSubmitStatus>('idle');
  const [claimingJackpot, setClaimingJackpot] = useState(false);
  const [claimFeedback, setClaimFeedback] = useState<string | null>(null);

  const saveRef = useRef(save);
  saveRef.current = save;
  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;
  const showShopRef = useRef(showShop);
  showShopRef.current = showShop;
  const showTurfWarRef = useRef(showTurfWar);
  showTurfWarRef.current = showTurfWar;
  const activeSectorIdRef = useRef(activeSectorId);
  activeSectorIdRef.current = activeSectorId;
  const sectorKingRef = useRef(sectorKing);
  sectorKingRef.current = sectorKing;
  const flashTimerRef = useRef<number | null>(null);
  const dethroneBannerTimerRef = useRef<number | null>(null);

  const updateSave = useCallback((next: PersistentSaveData) => {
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

  const triggerDethroneBanner = useCallback(() => {
    setDethronedThisRun(true);
    setDethronedBanner(true);
    if (dethroneBannerTimerRef.current !== null) {
      window.clearTimeout(dethroneBannerTimerRef.current);
    }
    dethroneBannerTimerRef.current = window.setTimeout(() => {
      setDethronedBanner(false);
    }, 3400);
  }, []);

  const pushCompletedRunToSector = useCallback(
    async (stats: RunStats) => {
      if (!auth.currentUser) {
        setSectorSubmitStatus('signin_required');
        return;
      }
      if (stats.distance <= 0) {
        setSectorSubmitStatus('idle');
        return;
      }
      setSectorSubmitStatus('submitting');
      try {
        const res = await submitSectorRun({
          sectorId: activeSectorIdRef.current,
          playerName: saveRef.current.playerName,
          avatarId: saveRef.current.avatarStyle,
          distanceMeters: stats.distance,
          topSpeedKmh: stats.topSpeedKmh,
        });
        setSectorSubmitStatus(res.becameSectorKing ? 'crowned' : 'posted');
      } catch (err) {
        console.warn('Sector run submission paused:', err);
        setSectorSubmitStatus('error');
      }
    },
    [],
  );

  // Initialize Firebase connection probe & Google Auth subscription
  useEffect(() => {
    void testFirestoreConnection();
    const unsub = subscribeAuth((user) => {
      setAuthUser(user);
      if (user) {
        void ensureRunnerProfile(user, saveRef.current.playerName, saveRef.current.avatarStyle)
          .then((profile) => setRunnerProfile(profile))
          .catch(() => {});
        void syncDailySectorReset(activeSectorIdRef.current).catch(() => {});
      } else {
        setRunnerProfile(null);
      }
    });
    return () => unsub();
  }, []);

  // Subscribe live to active Sector King, Top 10 Daily Leaderboard & Yesterday's Archive
  useEffect(() => {
    const todayKey = getUtcDayKey();
    const unsubKing = subscribeSectorKing(
      activeSectorId,
      (king) => {
        setSectorKing(king);
        engineRef.current?.setSectorKing(king);
      },
      (err) => console.warn('Sector listener warning:', err.message),
    );
    const unsubRuns = subscribeTopRuns(
      activeSectorId,
      todayKey,
      (runs) => setTopRuns(runs),
      (err) => console.warn('Leaderboard listener warning:', err.message),
    );
    void fetchPreviousDayArchive(activeSectorId, todayKey)
      .then((arch) => setPreviousArchive(arch))
      .catch(() => setPreviousArchive(null));

    if (auth.currentUser) {
      void syncDailySectorReset(activeSectorId).catch(() => {});
    }

    return () => {
      unsubKing();
      unsubRuns();
    };
  }, [activeSectorId, authUser]);

  const handleStartRun = useCallback(() => {
    setShowShop(false);
    setShowTurfWar(false);
    setShowExitConfirm(false);
    setRunStats(null);
    setDethronedThisRun(false);
    setDethronedBanner(false);
    setSectorSubmitStatus('idle');
    gameStateRef.current = 'playing';
    setGameState('playing');
    engineRef.current?.startNewRun();
  }, []);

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
    setShowExitConfirm(false);
    setRunStats(null);
    setDethronedThisRun(false);
    setDethronedBanner(false);
    gameStateRef.current = 'title';
    setGameState('title');
    engineRef.current?.returnToTitle();
  }, []);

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
    (playerName: string, avatarStyle: AvatarStyle) => {
      const nextSave = updatePlayerProfile(saveRef.current, playerName, avatarStyle);
      updateSave(nextSave);
      if (auth.currentUser) {
        void ensureRunnerProfile(auth.currentUser, nextSave.playerName, nextSave.avatarStyle)
          .then((profile) => setRunnerProfile(profile))
          .catch(() => {});
      }
    },
    [updateSave],
  );

  const handleWatchAdCoins = useCallback(() => {
    const next = grantAdReward(saveRef.current);
    updateSave(next);
  }, [updateSave]);

  const handleRevive = useCallback(() => {
    setRunStats(null);
    setGameState('playing');
    engineRef.current?.reviveCurrentRun();
  }, []);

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

  const handleSignIn = useCallback(async () => {
    setClaimFeedback(null);
    try {
      const user = await signInWithGoogle();
      const profile = await ensureRunnerProfile(
        user,
        saveRef.current.playerName,
        saveRef.current.avatarStyle,
      );
      setRunnerProfile(profile);
      await syncDailySectorReset(activeSectorIdRef.current);
      const arch = await fetchPreviousDayArchive(activeSectorIdRef.current);
      setPreviousArchive(arch);
    } catch (err) {
      console.warn('Google sign-in cancelled or failed:', err);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    try {
      await signOutUser();
      setRunnerProfile(null);
    } catch (err) {
      console.warn('Sign out failed:', err);
    }
  }, []);

  const handleSignInAndPostRun = useCallback(async () => {
    await handleSignIn();
    if (auth.currentUser && runStats) {
      await pushCompletedRunToSector(runStats);
    }
  }, [handleSignIn, pushCompletedRunToSector, runStats]);

  const handleClaimJackpot = useCallback(async () => {
    if (!previousArchive || claimingJackpot) return;
    setClaimingJackpot(true);
    setClaimFeedback(null);
    try {
      const res = await claimPreviousDayJackpot({
        sectorId: previousArchive.sectorId,
        dayKey: previousArchive.dayKey,
        playerName: saveRef.current.playerName,
        avatarId: saveRef.current.avatarStyle,
      });
      if (res.ok) {
        const archiveKey = `${previousArchive.sectorId}_${previousArchive.dayKey}`;
        const nextSave = grantJackpotCoins(saveRef.current, archiveKey, res.coinsAwarded);
        updateSave(nextSave);
        soundEngine.playCrownDethrone();
        setPreviousArchive({ ...previousArchive, jackpotClaimed: true });
        setClaimFeedback(`+${JACKPOT_COINS.toLocaleString()} COINS & CYBER CROWN CLAIMED!`);
        if (auth.currentUser) {
          const updated = await ensureRunnerProfile(
            auth.currentUser,
            nextSave.playerName,
            nextSave.avatarStyle,
          );
          setRunnerProfile(updated);
        }
      } else if (res.error) {
        setClaimFeedback(res.error);
      }
    } catch (err) {
      setClaimFeedback(err instanceof Error ? err.message : 'Unable to claim jackpot.');
    } finally {
      setClaimingJackpot(false);
    }
  }, [claimingJackpot, previousArchive, updateSave]);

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
      onDethrone: () => {
        triggerDethroneBanner();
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
        );
        updateSave(outcome.save);
        const enrichedStats: RunStats = {
          ...stats,
          isNewHighScore: outcome.isNewHighScore,
        };
        setRunStats(enrichedStats);
        setGameState('gameover');
        void pushCompletedRunToSector(enrichedStats);
      },
    });
    engine.setSectorKing(sectorKingRef.current);
    engineRef.current = engine;

    // Support ?autostart=1 for automated testing and quick launch
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      setGameState('playing');
      engine.startNewRun();
    }

    return () => {
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
      if (dethroneBannerTimerRef.current !== null) window.clearTimeout(dethroneBannerTimerRef.current);
      engine.dispose();
      engineRef.current = null;
    };
  }, [pushCompletedRunToSector, triggerDethroneBanner, triggerHitFlash, updateSave]);

  // Unified keyboard handshake for Title Start & Playing/Paused Escape/P toggle
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      if (showTurfWarRef.current) {
        if (e.code === 'Escape' || e.key === 'Escape') setShowTurfWar(false);
        return;
      }
      if (showShopRef.current) {
        if (e.code === 'Escape' || e.key === 'Escape') setShowShop(false);
        return;
      }
      if (gameStateRef.current === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        handleStartRun();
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
  }, [handlePause, handleResume, handleStartRun]);

  const archiveKey = previousArchive ? `${previousArchive.sectorId}_${previousArchive.dayKey}` : '';
  const hasUnclaimedJackpot = Boolean(
    previousArchive &&
      !previousArchive.jackpotClaimed &&
      authUser &&
      previousArchive.winnerUid === authUser.uid &&
      !save.claimedArchiveIds.includes(archiveKey),
  );

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#060913]">
      {/* Isolated WebGL Mount Container */}
      <div
        ref={canvasMountRef}
        data-testid="game-canvas-container"
        className="game-canvas-host fixed inset-0 w-full h-full"
      />

      {gameState === 'title' && (
        <TitleScreen
          save={save}
          sectorKing={sectorKing}
          hasUnclaimedJackpot={hasUnclaimedJackpot}
          onStart={handleStartRun}
          onOpenShop={() => setShowShop(true)}
          onOpenTurfWar={() => setShowTurfWar(true)}
          onToggleMute={handleToggleMute}
          onSelectDifficulty={handleSelectDifficulty}
          onSelectWeather={handleSelectWeather}
          onSelectTimeOfDay={handleSelectTimeOfDay}
          onSelectHandStyle={handleSelectHandStyle}
          onUpdateProfile={handleUpdateProfile}
        />
      )}

      {gameState === 'playing' && (
        <GameHUD
          hud={hud}
          muted={save.muted}
          weatherMode={save.weatherMode}
          timeOfDayMode={save.timeOfDay}
          equippedTrail={save.equippedTrail}
          hitFlash={hitFlash}
          sectorKing={sectorKing}
          dethronedThisRun={dethronedThisRun}
          dethronedBanner={dethronedBanner}
          onPause={handlePause}
          onToggleMute={handleToggleMute}
          onCycleWeather={handleCycleWeather}
          onCycleTimeOfDay={handleCycleTimeOfDay}
          onActivateHoverboard={() => engineRef.current?.triggerHoverboard()}
        />
      )}

      {gameState === 'paused' && (
        <PauseModal
          muted={save.muted}
          onResume={handleResume}
          onRestart={handleStartRun}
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
          sectorSubmitStatus={sectorSubmitStatus}
          onPlayAgain={handleStartRun}
          onRevive={handleRevive}
          onWatchAdCoins={handleWatchAdCoins}
          onOpenShop={() => setShowShop(true)}
          onOpenTurfWar={() => setShowTurfWar(true)}
          onSignInAndPost={() => void handleSignInAndPostRun()}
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

      {showTurfWar && (
        <SectorLeaderboardModal
          save={save}
          activeSectorId={activeSectorId}
          sectorKing={sectorKing}
          topRuns={topRuns}
          previousArchive={previousArchive}
          authUser={authUser}
          runnerProfile={runnerProfile}
          claimingJackpot={claimingJackpot}
          claimFeedback={claimFeedback}
          onSelectSector={(id) => {
            setClaimFeedback(null);
            setActiveSectorId(id);
          }}
          onSignIn={() => void handleSignIn()}
          onSignOut={() => void handleSignOut()}
          onClaimJackpot={() => void handleClaimJackpot()}
          onPlaySector={handleStartRun}
          onClose={() => setShowTurfWar(false)}
        />
      )}
    </main>
  );
}
