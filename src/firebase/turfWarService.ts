import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { sanitizePlayerName } from '../game/economy';
import {
  createEmptySectorKing,
  CYBER_CROWN_BADGE,
  getPreviousUtcDayKey,
  getSectorDescriptor,
  getUtcDayKey,
  JACKPOT_COINS,
  shouldResetSectorForNewDay,
  type RunnerCrownProfile,
  type SectorArchiveState,
  type SectorKingState,
  type SectorRunEntry,
} from '../game/turfWar';
import type { AvatarStyle } from '../game/types';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: Array<{
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }>;
  };
}

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = firebaseConfig.firestoreDatabaseId
  ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
  : getFirestore(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) ?? [],
    },
    operationType,
    path,
  };
  const payload = JSON.stringify(errInfo);
  console.error('Firestore Error:', payload);
  throw new Error(payload);
}

let connectionTested = false;
export async function testFirestoreConnection(): Promise<void> {
  if (connectionTested) return;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration: client is offline.');
    }
    // Expected permission-denied on /test/connection when online proves SDK connectivity cleanly.
  }
}

function tsToMs(val: unknown): number {
  if (!val) return Date.now();
  if (typeof val === 'number') return val;
  if (typeof val === 'object' && val !== null && 'toMillis' in val) {
    return (val as Timestamp).toMillis();
  }
  return Date.now();
}

function normalizeAvatar(raw: unknown): AvatarStyle {
  return raw === 'robot' ? 'robot' : 'human';
}

export function subscribeAuth(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, cb);
}

export async function signInWithGoogle(): Promise<User> {
  const res = await signInWithPopup(auth, googleProvider);
  return res.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function ensureRunnerProfile(
  user: User,
  playerName: string,
  avatarId: AvatarStyle,
): Promise<RunnerCrownProfile> {
  const cleanName = sanitizePlayerName(playerName);
  const path = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        playerName: cleanName,
        avatarId,
        crownsWon: 0,
        jackpotCoinsEarned: 0,
        badges: [],
        updatedAt: serverTimestamp(),
      });
      return {
        uid: user.uid,
        playerName: cleanName,
        avatarId,
        crownsWon: 0,
        jackpotCoinsEarned: 0,
        badges: [],
      };
    }

    const d = snap.data();
    return {
      uid: user.uid,
      playerName: typeof d.playerName === 'string' ? d.playerName : cleanName,
      avatarId: normalizeAvatar(d.avatarId),
      crownsWon: typeof d.crownsWon === 'number' ? d.crownsWon : 0,
      jackpotCoinsEarned: typeof d.jackpotCoinsEarned === 'number' ? d.jackpotCoinsEarned : 0,
      badges: Array.isArray(d.badges) ? d.badges.filter((b): b is string => typeof b === 'string') : [],
      lastClaimSector: typeof d.lastClaimSector === 'string' ? d.lastClaimSector : undefined,
      lastClaimDay: typeof d.lastClaimDay === 'string' ? d.lastClaimDay : undefined,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeSectorKing(
  sectorId: string,
  onChange: (king: SectorKingState) => void,
  onError?: (err: Error) => void,
): () => void {
  const path = `sectors/${sectorId}`;
  const sectorRef = doc(db, 'sectors', sectorId);

  return onSnapshot(
    sectorRef,
    (snap) => {
      const todayKey = getUtcDayKey();
      if (!snap.exists()) {
        onChange(createEmptySectorKing(sectorId));
        return;
      }
      const d = snap.data();
      const storedDay = typeof d.dayKey === 'string' ? d.dayKey : todayKey;
      // If midnight rollover occurred and nobody has submitted a run yet today, display a fresh open crown!
      if (shouldResetSectorForNewDay(storedDay, todayKey)) {
        onChange(createEmptySectorKing(sectorId));
        return;
      }
      const meta = getSectorDescriptor(sectorId);
      onChange({
        sectorId,
        sectorName: typeof d.sectorName === 'string' ? d.sectorName : meta.name,
        dayKey: storedDay,
        kingUid: typeof d.kingUid === 'string' ? d.kingUid : '',
        kingName: typeof d.kingName === 'string' ? d.kingName : 'CROWN OPEN',
        kingAvatar: normalizeAvatar(d.kingAvatar),
        kingScore: typeof d.kingScore === 'number' ? d.kingScore : 0,
        kingTopSpeed: typeof d.kingTopSpeed === 'number' ? d.kingTopSpeed : 0,
        updatedAtMs: tsToMs(d.updatedAt),
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export function subscribeTopRuns(
  sectorId: string,
  dayKey: string,
  onChange: (entries: SectorRunEntry[]) => void,
  onError?: (err: Error) => void,
): () => void {
  const path = `sectors/${sectorId}/runs`;
  const runsCol = collection(db, 'sectors', sectorId, 'runs');
  const q = query(runsCol, where('dayKey', '==', dayKey), limit(40));

  return onSnapshot(
    q,
    (snap) => {
      const parsed: SectorRunEntry[] = snap.docs
        .map((docSnap) => {
          const d = docSnap.data();
          return {
            uid: typeof d.uid === 'string' ? d.uid : docSnap.id,
            sectorId: typeof d.sectorId === 'string' ? d.sectorId : sectorId,
            dayKey: typeof d.dayKey === 'string' ? d.dayKey : dayKey,
            playerName: typeof d.playerName === 'string' ? d.playerName : 'PLAYER',
            avatarId: normalizeAvatar(d.avatarId),
            highScore: typeof d.highScore === 'number' ? d.highScore : 0,
            topSpeed: typeof d.topSpeed === 'number' ? d.topSpeed : 0,
            timestampMs: tsToMs(d.timestamp),
          };
        })
        .sort((a, b) => b.highScore - a.highScore || b.topSpeed - a.topSpeed)
        .slice(0, 10);
      onChange(parsed);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function fetchPreviousDayArchive(
  sectorId: string,
  todayKey = getUtcDayKey(),
): Promise<SectorArchiveState | null> {
  const prevKey = getPreviousUtcDayKey(todayKey);
  const path = `sectors/${sectorId}/archives/${prevKey}`;
  const archiveRef = doc(db, 'sectors', sectorId, 'archives', prevKey);

  try {
    const archiveSnap = await getDoc(archiveRef);
    if (archiveSnap.exists()) {
      const d = archiveSnap.data();
      return {
        sectorId,
        dayKey: prevKey,
        winnerUid: typeof d.winnerUid === 'string' ? d.winnerUid : '',
        winnerName: typeof d.winnerName === 'string' ? d.winnerName : 'PLAYER',
        winnerAvatar: normalizeAvatar(d.winnerAvatar),
        highScore: typeof d.highScore === 'number' ? d.highScore : 0,
        topSpeed: typeof d.topSpeed === 'number' ? d.topSpeed : 0,
        jackpotCoins: typeof d.jackpotCoins === 'number' ? d.jackpotCoins : JACKPOT_COINS,
        badgeId: typeof d.badgeId === 'string' ? d.badgeId : CYBER_CROWN_BADGE,
        jackpotClaimed: Boolean(d.jackpotClaimed),
      };
    }

    // If midnight just crossed and nobody has run today yet, check if sectors/{sectorId} still holds yesterday's winner
    const sectorRef = doc(db, 'sectors', sectorId);
    const sectorSnap = await getDoc(sectorRef);
    if (sectorSnap.exists()) {
      const sd = sectorSnap.data();
      if (
        sd.dayKey === prevKey &&
        typeof sd.kingUid === 'string' &&
        sd.kingUid.length > 0 &&
        typeof sd.kingScore === 'number' &&
        sd.kingScore > 0
      ) {
        return {
          sectorId,
          dayKey: prevKey,
          winnerUid: sd.kingUid,
          winnerName: typeof sd.kingName === 'string' ? sd.kingName : 'PLAYER',
          winnerAvatar: normalizeAvatar(sd.kingAvatar),
          highScore: sd.kingScore,
          topSpeed: typeof sd.kingTopSpeed === 'number' ? sd.kingTopSpeed : 0,
          jackpotCoins: JACKPOT_COINS,
          badgeId: CYBER_CROWN_BADGE,
          jackpotClaimed: false,
        };
      }
    }

    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

/**
 * Ensures any stale sector doc from a previous UTC day is atomically archived (awarding
 * eligibility for the 5,000 Coin Jackpot + Cyber Crown badge) and reset for today.
 */
export async function syncDailySectorReset(sectorId: string): Promise<void> {
  if (!auth.currentUser) return;
  const todayKey = getUtcDayKey();
  const sectorRef = doc(db, 'sectors', sectorId);
  const path = `sectors/${sectorId}`;

  try {
    await runTransaction(db, async (tx) => {
      const sectorSnap = await tx.get(sectorRef);
      if (!sectorSnap.exists()) return;
      const d = sectorSnap.data();
      const storedDay = typeof d.dayKey === 'string' ? d.dayKey : todayKey;
      if (!shouldResetSectorForNewDay(storedDay, todayKey)) return;

      const prevKingUid = typeof d.kingUid === 'string' ? d.kingUid : '';
      const prevKingScore = typeof d.kingScore === 'number' ? d.kingScore : 0;

      if (prevKingUid && prevKingScore > 0) {
        const archiveRef = doc(db, 'sectors', sectorId, 'archives', storedDay);
        const archiveSnap = await tx.get(archiveRef);
        if (!archiveSnap.exists()) {
          tx.set(archiveRef, {
            sectorId,
            dayKey: storedDay,
            winnerUid: prevKingUid,
            winnerName: typeof d.kingName === 'string' ? d.kingName : 'PLAYER',
            winnerAvatar: normalizeAvatar(d.kingAvatar),
            highScore: prevKingScore,
            topSpeed: typeof d.kingTopSpeed === 'number' ? d.kingTopSpeed : 0,
            jackpotCoins: JACKPOT_COINS,
            badgeId: CYBER_CROWN_BADGE,
            jackpotClaimed: false,
            archivedAt: serverTimestamp(),
          });
        }
      }

      const meta = getSectorDescriptor(sectorId);
      tx.update(sectorRef, {
        sectorId,
        sectorName: typeof d.sectorName === 'string' ? d.sectorName : meta.name,
        dayKey: todayKey,
        kingUid: '',
        kingName: 'CROWN OPEN',
        kingAvatar: 'robot',
        kingScore: 0,
        kingTopSpeed: 0,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface SubmitRunResult {
  submitted: boolean;
  becameSectorKing: boolean;
  dayKey: string;
}

/**
 * Atomically submits a completed run to Firestore:
 * 1) Checks & performs daily 24-hour midnight archival + reset if sector doc is from yesterday.
 * 2) Upserts player's daily personal-best doc at /sectors/{sectorId}/runs/{uid}_{dayKey}.
 * 3) Crowns the player as Sector King if their distance beats the current day's highScore.
 */
export async function submitSectorRun(params: {
  sectorId: string;
  playerName: string;
  avatarId: AvatarStyle;
  distanceMeters: number;
  topSpeedKmh: number;
}): Promise<SubmitRunResult> {
  const user = auth.currentUser;
  const cleanDist = Math.max(0, Math.round(params.distanceMeters));
  const cleanSpeed = Math.max(0, Math.round(params.topSpeedKmh));
  const cleanName = sanitizePlayerName(params.playerName);
  const todayKey = getUtcDayKey();

  if (!user || cleanDist <= 0) {
    return { submitted: false, becameSectorKing: false, dayKey: todayKey };
  }

  const sectorRef = doc(db, 'sectors', params.sectorId);
  const runId = `${user.uid}_${todayKey}`;
  const runRef = doc(db, 'sectors', params.sectorId, 'runs', runId);
  const path = `sectors/${params.sectorId}`;

  try {
    await ensureRunnerProfile(user, cleanName, params.avatarId);

    const becameKing = await runTransaction(db, async (tx) => {
      const sectorSnap = await tx.get(sectorRef);
      const runSnap = await tx.get(runRef);

      let crowned = false;
      const meta = getSectorDescriptor(params.sectorId);

      if (!sectorSnap.exists()) {
        tx.set(sectorRef, {
          sectorId: params.sectorId,
          sectorName: meta.name,
          dayKey: todayKey,
          kingUid: user.uid,
          kingName: cleanName,
          kingAvatar: params.avatarId,
          kingScore: cleanDist,
          kingTopSpeed: cleanSpeed,
          updatedAt: serverTimestamp(),
        });
        crowned = true;
      } else {
        const sd = sectorSnap.data();
        const storedDay = typeof sd.dayKey === 'string' ? sd.dayKey : todayKey;

        if (shouldResetSectorForNewDay(storedDay, todayKey)) {
          const prevUid = typeof sd.kingUid === 'string' ? sd.kingUid : '';
          const prevScore = typeof sd.kingScore === 'number' ? sd.kingScore : 0;
          if (prevUid && prevScore > 0) {
            const archiveRef = doc(db, 'sectors', params.sectorId, 'archives', storedDay);
            const archiveSnap = await tx.get(archiveRef);
            if (!archiveSnap.exists()) {
              tx.set(archiveRef, {
                sectorId: params.sectorId,
                dayKey: storedDay,
                winnerUid: prevUid,
                winnerName: typeof sd.kingName === 'string' ? sd.kingName : 'PLAYER',
                winnerAvatar: normalizeAvatar(sd.kingAvatar),
                highScore: prevScore,
                topSpeed: typeof sd.kingTopSpeed === 'number' ? sd.kingTopSpeed : 0,
                jackpotCoins: JACKPOT_COINS,
                badgeId: CYBER_CROWN_BADGE,
                jackpotClaimed: false,
                archivedAt: serverTimestamp(),
              });
            }
          }

          tx.update(sectorRef, {
            sectorId: params.sectorId,
            sectorName: meta.name,
            dayKey: todayKey,
            kingUid: user.uid,
            kingName: cleanName,
            kingAvatar: params.avatarId,
            kingScore: cleanDist,
            kingTopSpeed: cleanSpeed,
            updatedAt: serverTimestamp(),
          });
          crowned = true;
        } else {
          const existingKingScore = typeof sd.kingScore === 'number' ? sd.kingScore : 0;
          if (cleanDist > existingKingScore) {
            tx.update(sectorRef, {
              sectorId: params.sectorId,
              sectorName: meta.name,
              dayKey: todayKey,
              kingUid: user.uid,
              kingName: cleanName,
              kingAvatar: params.avatarId,
              kingScore: cleanDist,
              kingTopSpeed: cleanSpeed,
              updatedAt: serverTimestamp(),
            });
            crowned = true;
          }
        }
      }

      if (!runSnap.exists()) {
        tx.set(runRef, {
          uid: user.uid,
          sectorId: params.sectorId,
          dayKey: todayKey,
          playerName: cleanName,
          avatarId: params.avatarId,
          highScore: cleanDist,
          topSpeed: cleanSpeed,
          timestamp: serverTimestamp(),
        });
      } else {
        const rd = runSnap.data();
        const prevBest = typeof rd.highScore === 'number' ? rd.highScore : 0;
        const prevTopSpeed = typeof rd.topSpeed === 'number' ? rd.topSpeed : 0;
        if (cleanDist > prevBest) {
          tx.update(runRef, {
            playerName: cleanName,
            avatarId: params.avatarId,
            highScore: cleanDist,
            topSpeed: Math.max(prevTopSpeed, cleanSpeed),
            timestamp: serverTimestamp(),
          });
        }
      }

      return crowned;
    });

    return { submitted: true, becameSectorKing: becameKing, dayKey: todayKey };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Claims the 5,000 Coin Jackpot + 'cyber_crown' badge for a won previous-day archive.
 * Syncs rollover archive first if yesterday's winner wasn't archived yet today.
 */
export async function claimPreviousDayJackpot(params: {
  sectorId: string;
  dayKey: string;
  playerName: string;
  avatarId: AvatarStyle;
}): Promise<{ ok: boolean; coinsAwarded: number; error?: string }> {
  const user = auth.currentUser;
  if (!user) {
    return { ok: false, coinsAwarded: 0, error: 'Sign in with Google to claim your jackpot.' };
  }

  const cleanName = sanitizePlayerName(params.playerName);
  const path = `sectors/${params.sectorId}/archives/${params.dayKey}`;

  try {
    // Ensure archive exists if midnight just passed and this user is the first online player today
    await syncDailySectorReset(params.sectorId);
    const profile = await ensureRunnerProfile(user, cleanName, params.avatarId);

    const archiveRef = doc(db, 'sectors', params.sectorId, 'archives', params.dayKey);
    const userRef = doc(db, 'users', user.uid);

    await runTransaction(db, async (tx) => {
      const archiveSnap = await tx.get(archiveRef);
      const userSnap = await tx.get(userRef);

      if (!archiveSnap.exists()) {
        throw new Error('Daily turf war archive not ready yet.');
      }
      const ad = archiveSnap.data();
      if (ad.winnerUid !== user.uid) {
        throw new Error('Only the winning Sector King can claim this jackpot.');
      }
      if (ad.jackpotClaimed) {
        throw new Error('Jackpot has already been claimed.');
      }
      if (!userSnap.exists()) {
        throw new Error('Runner profile missing.');
      }

      const ud = userSnap.data();
      const prevCrowns = typeof ud.crownsWon === 'number' ? ud.crownsWon : profile.crownsWon;
      const prevCoins =
        typeof ud.jackpotCoinsEarned === 'number' ? ud.jackpotCoinsEarned : profile.jackpotCoinsEarned;
      const existingBadges = Array.isArray(ud.badges)
        ? ud.badges.filter((b): b is string => typeof b === 'string')
        : [];
      const nextBadges = existingBadges.includes(CYBER_CROWN_BADGE)
        ? existingBadges
        : [CYBER_CROWN_BADGE, ...existingBadges].slice(0, 10);

      tx.update(archiveRef, {
        jackpotClaimed: true,
        claimedAt: serverTimestamp(),
      });

      tx.update(userRef, {
        playerName: cleanName,
        avatarId: params.avatarId,
        crownsWon: prevCrowns + 1,
        jackpotCoinsEarned: prevCoins + JACKPOT_COINS,
        badges: nextBadges,
        lastClaimSector: params.sectorId,
        lastClaimDay: params.dayKey,
        updatedAt: serverTimestamp(),
      });
    });

    return { ok: true, coinsAwarded: JACKPOT_COINS };
  } catch (error) {
    if (error instanceof Error && error.message.includes('already been claimed')) {
      return { ok: false, coinsAwarded: 0, error: error.message };
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAllSectorsSummary(): Promise<SectorKingState[]> {
  const path = 'sectors';
  try {
    const snap = await getDocs(query(collection(db, 'sectors'), limit(12)));
    const todayKey = getUtcDayKey();
    return snap.docs.map((d) => {
      const data = d.data();
      const storedDay = typeof data.dayKey === 'string' ? data.dayKey : todayKey;
      if (shouldResetSectorForNewDay(storedDay, todayKey)) {
        return createEmptySectorKing(d.id);
      }
      return {
        sectorId: d.id,
        sectorName: typeof data.sectorName === 'string' ? data.sectorName : getSectorDescriptor(d.id).name,
        dayKey: storedDay,
        kingUid: typeof data.kingUid === 'string' ? data.kingUid : '',
        kingName: typeof data.kingName === 'string' ? data.kingName : 'CROWN OPEN',
        kingAvatar: normalizeAvatar(data.kingAvatar),
        kingScore: typeof data.kingScore === 'number' ? data.kingScore : 0,
        kingTopSpeed: typeof data.kingTopSpeed === 'number' ? data.kingTopSpeed : 0,
        updatedAtMs: tsToMs(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
