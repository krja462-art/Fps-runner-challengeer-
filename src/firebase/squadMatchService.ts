import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  setPersistence,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  CHAT_MESSAGE_TTL_MS,
  getCurrentWeekKey,
  getTodayDateKey,
  sanitizePhotoUrl,
  sanitizePlayerName,
} from '../game/economy';
import {
  orderChatMessagesChronologically,
  sanitizeChatText,
  type DailyLeaderboardRow,
  type LobbyChatMessage,
  type WeeklyLeaderboardRow,
} from '../game/community';
import {
  generatePlayerIdFromUid,
  isValidPlayerId,
  normalizePlayerId,
  sanitizeFriendEntry,
  sanitizeInviteMessage,
  type FriendEntry,
  type FriendPresenceRecord,
  type GameInviteRecord,
  type GameInviteStatus,
  type PresenceStatus,
} from '../game/friends';
import {
  formatInviteChatMessageText,
  generateInviteRoomCode,
  isValidInviteRoomCode,
  normalizeRoomCode,
  validateInviteRoomJoinAttempt,
  type InviteRoomRecord,
  type InviteRoomStatus,
} from '../game/inviteRooms';
import {
  computeRunnerLevel,
  getRunnerRankTitle,
  pickBalancedTeamSlot,
  type RemoteSquadMember,
  type SquadSlot,
  type SquadTeamId,
} from '../game/squadMatch';
import type { AvatarSource, AvatarStyle, DifficultyId, PersistentSaveData } from '../game/types';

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

export interface RunnerStatsProfile {
  uid: string;
  playerName: string;
  avatarId: AvatarStyle;
  photoUrl: string;
  avatarSource: AvatarSource;
  equippedAvatarId?: string;
  equippedAvatarFrameId?: string;
  todayDateKey: string;
  todayDistance: number;
  matchesPlayed: number;
  matchesWon: number;
  bestDistance: number;
}

export interface SquadRoomSnapshot {
  matchId: string;
  status: 'waiting' | 'active' | 'finished';
  hostUid: string;
  difficulty: DifficultyId;
  winningTeam: '' | SquadTeamId;
  alphaAliveCount: number;
  bravoAliveCount: number;
  playerCount: number;
  updatedAtMs: number;
}

export interface OpenSquadRoomSummary {
  matchId: string;
  hostUid: string;
  difficulty: DifficultyId;
  playerCount: number;
  updatedAtMs: number;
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

function normalizeAvatarSource(raw: unknown, photoUrl: string): AvatarSource {
  return raw === 'google' && photoUrl ? 'google' : 'preset';
}

export function isNativeCapacitorRuntime(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return Boolean(cap?.isNativePlatform?.());
}

const AUTH_REDIRECT_PENDING_KEY = 'rgm_auth_redirect_pending_v1';
const AUTH_REDIRECT_TTL_MS = 180_000;

export function markAuthRedirectPending(): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(AUTH_REDIRECT_PENDING_KEY, String(Date.now()));
    }
  } catch {
    // Storage optional in restricted WebViews
  }
}

export function clearAuthRedirectPending(): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(AUTH_REDIRECT_PENDING_KEY);
    }
  } catch {
    // Storage optional
  }
}

export function isAuthRedirectPending(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const raw = window.localStorage.getItem(AUTH_REDIRECT_PENDING_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    if (!Number.isFinite(ts) || Date.now() - ts > AUTH_REDIRECT_TTL_MS) {
      window.localStorage.removeItem(AUTH_REDIRECT_PENDING_KEY);
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function subscribeAuth(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, cb);
}

function normalizeAppRootUrl(): void {
  try {
    if (typeof window === 'undefined' || !window.history?.replaceState) return;
    const { pathname, search, hash } = window.location;
    // Keep dev/test query flags (?autostart=1) intact, and preserve hosted subpaths (e.g. CrazyGames HTML5 builds)
    const keepQuery = search && /autostart=1|loading=1/.test(search) ? search : '';
    const nextPath = pathname.startsWith('/__/auth')
      ? '/'
      : pathname.replace(/\/index\.html$/, '/') || '/';
    if (nextPath !== pathname || (search && !keepQuery) || hash) {
      window.history.replaceState(null, '', `${nextPath}${keepQuery}`);
    }
  } catch {
    // History API optional in restricted WebViews
  }
}

export async function completeGoogleRedirectSignIn(): Promise<User | null> {
  try {
    const res = await getRedirectResult(auth);
    if (res?.user) {
      normalizeAppRootUrl();
      return res.user;
    }
    // Wait for persisted IndexedDB/localStorage auth session hydration before returning null
    if (typeof auth.authStateReady === 'function') {
      await auth.authStateReady();
    }
    if (auth.currentUser) {
      normalizeAppRootUrl();
      return auth.currentUser;
    }
    return null;
  } catch (err) {
    console.warn('Google redirect sign-in check failed:', err);
    if (auth.currentUser) {
      normalizeAppRootUrl();
      return auth.currentUser;
    }
    return null;
  } finally {
    clearAuthRedirectPending();
  }
}

export type GoogleSignInOutcome =
  | { status: 'signed_in'; user: User }
  | { status: 'redirecting' };

export async function signInWithGoogle(): Promise<GoogleSignInOutcome> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    const offlineErr = new Error('No internet connection') as Error & { code: string };
    offlineErr.code = 'auth/network-request-failed';
    throw offlineErr;
  }

  normalizeAppRootUrl();

  try {
    await setPersistence(auth, browserLocalPersistence);
  } catch {
    // Persistence setup is best-effort in restricted WebViews
  }

  // Prefer signInWithPopup on BOTH Web and Android Capacitor APK (backed by MainActivity.java multi-window OAuth dialog
  // preserving window.opener). Avoids navigating the main Capacitor WebView away from https://localhost/ into 404 pages.
  try {
    const res = await signInWithPopup(auth, googleProvider);
    clearAuthRedirectPending();
    normalizeAppRootUrl();
    return { status: 'signed_in', user: res.user };
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      normalizeAppRootUrl();
      markAuthRedirectPending();
      try {
        await signInWithRedirect(auth, googleProvider);
        return { status: 'redirecting' };
      } catch (redirectErr) {
        clearAuthRedirectPending();
        throw redirectErr;
      }
    }
    throw err;
  }
}

export function formatGoogleAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  const currentHost =
    typeof window !== 'undefined' && window.location?.hostname
      ? window.location.hostname
      : 'localhost';
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Google sign-in was cancelled. Tap Sign In with Google again or Play as Guest.';
  }
  if (code === 'auth/unauthorized-domain') {
    return `APK domain "${currentHost}" is not authorized yet in Firebase project "${firebaseConfig.projectId}". Add "${currentHost}" in Firebase Console → Authentication → Settings → Authorized Domains, or tap Guest Play below.`;
  }
  if (code === 'auth/network-request-failed') {
    return 'No internet connection. Reconnect to sign in with Google, or continue offline with Guest Play.';
  }
  if (code === 'auth/web-storage-unsupported') {
    return 'Browser storage is blocked in this WebView. Enable cookies/storage or continue with Guest Play.';
  }
  return 'Google sign-in could not complete. Try again or continue with Guest Play.';
}

export async function signOutUser(): Promise<void> {
  clearAuthRedirectPending();
  await signOut(auth);
}

export async function ensureRunnerProfile(
  user: User,
  playerName: string,
  avatarId: AvatarStyle,
  avatarSource: AvatarSource = 'preset',
  photoUrl = '',
  equippedAvatarId = '',
  equippedAvatarFrameId = '',
): Promise<RunnerStatsProfile> {
  const cleanName = sanitizePlayerName(playerName);
  const cleanPhoto = sanitizePhotoUrl(photoUrl || user.photoURL);
  const resolvedSource: AvatarSource =
    avatarSource === 'google' && cleanPhoto
      ? 'google'
      : cleanPhoto && !photoUrl
        ? 'google'
        : 'preset';
  const cleanEquippedAvatar = sanitizeCatalogField(equippedAvatarId);
  const cleanEquippedFrame = sanitizeCatalogField(equippedAvatarFrameId);
  const todayKey = getTodayDateKey();
  const path = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        playerName: cleanName,
        avatarId,
        photoUrl: cleanPhoto,
        avatarSource: resolvedSource,
        equippedAvatarId: cleanEquippedAvatar,
        equippedAvatarFrameId: cleanEquippedFrame,
        todayDateKey: todayKey,
        todayDistance: 0,
        matchesPlayed: 0,
        matchesWon: 0,
        bestDistance: 0,
        updatedAt: serverTimestamp(),
      });
      void syncPublicPlayerIdCard({
        playerName: cleanName,
        avatarId,
        photoUrl: cleanPhoto,
        avatarSource: resolvedSource,
        equippedAvatarId: cleanEquippedAvatar,
        equippedAvatarFrameId: cleanEquippedFrame,
        level: 1,
        bestDistance: 0,
      }).catch(() => {});
      return {
        uid: user.uid,
        playerName: cleanName,
        avatarId,
        photoUrl: cleanPhoto,
        avatarSource: resolvedSource,
        equippedAvatarId: cleanEquippedAvatar || undefined,
        equippedAvatarFrameId: cleanEquippedFrame || undefined,
        todayDateKey: todayKey,
        todayDistance: 0,
        matchesPlayed: 0,
        matchesWon: 0,
        bestDistance: 0,
      };
    }
    const d = snap.data();
    const existingName = typeof d.playerName === 'string' ? sanitizePlayerName(d.playerName) : cleanName;
    const existingAvatar = normalizeAvatar(d.avatarId);
    const existingPhoto = sanitizePhotoUrl(typeof d.photoUrl === 'string' && d.photoUrl ? d.photoUrl : cleanPhoto);
    const existingSource = normalizeAvatarSource(d.avatarSource ?? (existingPhoto ? 'google' : 'preset'), existingPhoto);
    const existingEquippedAvatar = sanitizeCatalogField(d.equippedAvatarId) || cleanEquippedAvatar;
    const existingEquippedFrame = sanitizeCatalogField(d.equippedAvatarFrameId) || cleanEquippedFrame;
    const matchesPlayed = typeof d.matchesPlayed === 'number' ? d.matchesPlayed : 0;
    const matchesWon = typeof d.matchesWon === 'number' ? d.matchesWon : 0;
    const bestDistance = typeof d.bestDistance === 'number' ? d.bestDistance : 0;
    const sameDay = d.todayDateKey === todayKey;
    const todayDistance = sameDay && typeof d.todayDistance === 'number' ? Math.max(0, Math.round(d.todayDistance)) : 0;

    // Backfill legacy user docs created before community/photo/cosmetic fields existed
    if (
      typeof d.photoUrl !== 'string' ||
      typeof d.avatarSource !== 'string' ||
      typeof d.todayDateKey !== 'string' ||
      typeof d.todayDistance !== 'number' ||
      (cleanEquippedAvatar && d.equippedAvatarId === undefined) ||
      (cleanEquippedFrame && d.equippedAvatarFrameId === undefined)
    ) {
      await updateDoc(userRef, {
        playerName: existingName,
        avatarId: existingAvatar,
        photoUrl: existingPhoto,
        avatarSource: existingSource,
        equippedAvatarId: existingEquippedAvatar,
        equippedAvatarFrameId: existingEquippedFrame,
        todayDateKey: todayKey,
        todayDistance,
        matchesPlayed,
        matchesWon,
        bestDistance,
        updatedAt: serverTimestamp(),
      });
    }

    void syncPublicPlayerIdCard({
      playerName: existingName,
      avatarId: existingAvatar,
      photoUrl: existingPhoto,
      avatarSource: existingSource,
      equippedAvatarId: existingEquippedAvatar,
      equippedAvatarFrameId: existingEquippedFrame,
      level: computeRunnerLevel(bestDistance * 2),
      bestDistance,
    }).catch(() => {});

    return {
      uid: user.uid,
      playerName: existingName,
      avatarId: existingAvatar,
      photoUrl: existingPhoto,
      avatarSource: existingSource,
      equippedAvatarId: existingEquippedAvatar || undefined,
      equippedAvatarFrameId: existingEquippedFrame || undefined,
      todayDateKey: todayKey,
      todayDistance,
      matchesPlayed,
      matchesWon,
      bestDistance,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateRunnerCloudProfile(params: {
  playerName: string;
  avatarId: AvatarStyle;
  avatarSource: AvatarSource;
  photoUrl: string;
  equippedAvatarId?: string;
  equippedAvatarFrameId?: string;
  todayDateKey: string;
  todayDistance: number;
  bestDistance: number;
  matchesWon?: number;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const cleanName = sanitizePlayerName(params.playerName);
  const cleanPhoto = sanitizePhotoUrl(params.photoUrl || user.photoURL);
  const resolvedSource: AvatarSource = params.avatarSource === 'google' && cleanPhoto ? 'google' : 'preset';
  const cleanEquippedAvatar = sanitizeCatalogField(params.equippedAvatarId);
  const cleanEquippedFrame = sanitizeCatalogField(params.equippedAvatarFrameId);
  const todayKey = params.todayDateKey || getTodayDateKey();
  const userRef = doc(db, 'users', user.uid);

  try {
    await ensureRunnerProfile(
      user,
      cleanName,
      params.avatarId,
      resolvedSource,
      cleanPhoto,
      cleanEquippedAvatar,
      cleanEquippedFrame,
    );
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(userRef);
      if (!snap.exists()) return;
      const d = snap.data();
      const prevBest = typeof d.bestDistance === 'number' ? d.bestDistance : 0;
      const prevToday = d.todayDateKey === todayKey && typeof d.todayDistance === 'number' ? d.todayDistance : 0;
      tx.update(userRef, {
        playerName: cleanName,
        avatarId: params.avatarId,
        photoUrl: cleanPhoto,
        avatarSource: resolvedSource,
        equippedAvatarId: cleanEquippedAvatar,
        equippedAvatarFrameId: cleanEquippedFrame,
        todayDateKey: todayKey,
        todayDistance: Math.max(prevToday, Math.round(params.todayDistance)),
        bestDistance: Math.max(prevBest, Math.round(params.bestDistance)),
        updatedAt: serverTimestamp(),
      });
    });

    await syncDailyLeaderboardEntry({
      dayKey: todayKey,
      playerName: cleanName,
      avatarId: params.avatarId,
      photoUrl: resolvedSource === 'google' ? cleanPhoto : '',
      avatarSource: resolvedSource,
      equippedAvatarId: cleanEquippedAvatar,
      equippedAvatarFrameId: cleanEquippedFrame,
      todayDistance: params.todayDistance,
      bestDistance: params.bestDistance,
      matchesWon: params.matchesWon ?? 0,
    });

    void syncPublicPlayerIdCard({
      playerName: cleanName,
      avatarId: params.avatarId,
      photoUrl: resolvedSource === 'google' ? cleanPhoto : '',
      avatarSource: resolvedSource,
      equippedAvatarId: cleanEquippedAvatar,
      equippedAvatarFrameId: cleanEquippedFrame,
      level: computeRunnerLevel(Math.max(0, Math.round(params.bestDistance)) * 2),
      bestDistance: Math.max(0, Math.round(params.bestDistance)),
    }).catch(() => {});
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
  }
}

/**
 * Broadcasts newly equipped avatar image & frame immediately to Firestore
 * (user profile, today's live leaderboard row, and active squad room member if present)
 * so every online player sees the updated avatar & frame live via onSnapshot.
 */
export async function syncEquippedCosmeticsLive(params: {
  playerName: string;
  avatarId: AvatarStyle;
  avatarSource: AvatarSource;
  photoUrl: string;
  equippedAvatarId: string;
  equippedAvatarFrameId: string;
  todayDateKey: string;
  todayDistance: number;
  bestDistance: number;
  matchesWon?: number;
  activeMatchId?: string | null;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;

  const cleanPhoto =
    params.avatarSource === 'preset' ? '' : sanitizePhotoUrl(params.photoUrl || user.photoURL);
  const resolvedSource: AvatarSource =
    params.avatarSource === 'google' && cleanPhoto ? 'google' : 'preset';
  const cleanEquippedAvatar = sanitizeCatalogField(params.equippedAvatarId);
  const cleanEquippedFrame = sanitizeCatalogField(params.equippedAvatarFrameId);

  const tasks: Promise<unknown>[] = [
    updateRunnerCloudProfile({
      playerName: params.playerName,
      avatarId: params.avatarId,
      avatarSource: resolvedSource,
      photoUrl: cleanPhoto,
      equippedAvatarId: cleanEquippedAvatar,
      equippedAvatarFrameId: cleanEquippedFrame,
      todayDateKey: params.todayDateKey,
      todayDistance: params.todayDistance,
      bestDistance: params.bestDistance,
      matchesWon: params.matchesWon ?? 0,
    }).catch(() => {}),
  ];

  if (params.activeMatchId) {
    const memberRef = doc(db, 'squadMatches', params.activeMatchId, 'members', user.uid);
    tasks.push(
      updateDoc(memberRef, {
        avatarId: params.avatarId,
        photoUrl: cleanPhoto,
        avatarSource: resolvedSource,
        equippedAvatarId: cleanEquippedAvatar,
        equippedAvatarFrameId: cleanEquippedFrame,
        updatedAt: serverTimestamp(),
      }).catch(() => {}),
    );
  }

  const weekKey = getCurrentWeekKey();
  const weeklyRef = doc(db, 'weeklyLeaderboard', `${weekKey}_${user.uid}`);
  tasks.push(
    updateDoc(weeklyRef, {
      avatarId: params.avatarId,
      photoUrl: cleanPhoto,
      avatarSource: resolvedSource,
      equippedAvatarId: cleanEquippedAvatar,
      equippedAvatarFrameId: cleanEquippedFrame,
      updatedAt: serverTimestamp(),
    }).catch(() => {}),
  );

  await Promise.all(tasks);
}

export function subscribeLobbyChat(
  onMessages: (messages: LobbyChatMessage[]) => void,
  onError?: (err: Error) => void,
): () => void {
  const q = query(collection(db, 'chatMessages'), orderBy('createdAt', 'desc'), limit(40));
  return onSnapshot(
    q,
    (snap) => {
      const nowMs = Date.now();
      const cutoffMs = nowMs - CHAT_MESSAGE_TTL_MS;
      const expiredIds: string[] = [];
      const items: LobbyChatMessage[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        const createdAtMs = tsToMs(d.createdAt);
        if (createdAtMs > 0 && createdAtMs < cutoffMs && expiredIds.length < 5) {
          expiredIds.push(docSnap.id);
        }
        const rawCode = typeof d.roomCode === 'string' ? normalizeRoomCode(d.roomCode) : '';
        return {
          messageId: docSnap.id,
          uid: typeof d.uid === 'string' ? d.uid : '',
          senderName: sanitizePlayerName(d.senderName),
          senderAvatarId: normalizeAvatar(d.senderAvatarId),
          senderPhotoUrl: sanitizePhotoUrl(d.senderPhotoUrl),
          senderAvatarSource:
            d.senderAvatarSource === 'google' || d.senderAvatarSource === 'preset'
              ? d.senderAvatarSource
              : undefined,
          senderEquippedAvatarId: sanitizeCatalogField(d.senderEquippedAvatarId) || undefined,
          senderEquippedAvatarFrameId: sanitizeCatalogField(d.senderEquippedAvatarFrameId) || undefined,
          text: sanitizeChatText(d.text),
          createdAtMs,
          messageType: d.messageType === 'invite' ? 'invite' : 'text',
          roomCode: isValidInviteRoomCode(rawCode) ? rawCode : undefined,
          hostLevel: typeof d.hostLevel === 'number' ? Math.max(1, Math.min(100, Math.round(d.hostLevel))) : undefined,
        };
      });
      // Automatically delete expired (>24h) messages (capped to 5 per snapshot)
      if (expiredIds.length > 0 && auth.currentUser?.emailVerified) {
        for (const id of expiredIds) {
          void deleteDoc(doc(db, 'chatMessages', id)).catch(() => {});
        }
      }
      onMessages(orderChatMessagesChronologically(items, 50, nowMs));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'chatMessages');
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function sendLobbyChatMessage(params: {
  text: string;
  senderName: string;
  senderAvatarId: AvatarStyle;
  senderPhotoUrl: string;
  senderAvatarSource?: AvatarSource;
  senderEquippedAvatarId?: string;
  senderEquippedAvatarFrameId?: string;
  messageType?: 'text' | 'invite';
  roomCode?: string;
  hostLevel?: number;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Sign in with Google to send messages in Global Chat.');
  }
  const cleanText = sanitizeChatText(params.text);
  if (!cleanText) return;

  const cleanPhoto = sanitizePhotoUrl(params.senderPhotoUrl);
  const resolvedSource: AvatarSource =
    params.senderAvatarSource === 'google' && cleanPhoto ? 'google' : 'preset';
  const messageId = `msg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}_${user.uid.slice(0, 6)}`;
  const msgRef = doc(db, 'chatMessages', messageId);
  const payload: Record<string, unknown> = {
    messageId,
    uid: user.uid,
    senderName: sanitizePlayerName(params.senderName),
    senderAvatarId: params.senderAvatarId,
    senderPhotoUrl: resolvedSource === 'google' ? cleanPhoto : '',
    senderAvatarSource: resolvedSource,
    senderEquippedAvatarId: sanitizeCatalogField(params.senderEquippedAvatarId),
    senderEquippedAvatarFrameId: sanitizeCatalogField(params.senderEquippedAvatarFrameId),
    text: cleanText,
    createdAt: serverTimestamp(),
    expiresAt: Timestamp.fromMillis(Date.now() + CHAT_MESSAGE_TTL_MS),
  };
  if (params.messageType === 'invite' && params.roomCode) {
    const cleanCode = normalizeRoomCode(params.roomCode);
    if (isValidInviteRoomCode(cleanCode)) {
      payload.messageType = 'invite';
      payload.roomCode = cleanCode;
      if (typeof params.hostLevel === 'number') {
        payload.hostLevel = Math.max(1, Math.min(100, Math.round(params.hostLevel)));
      }
    }
  }
  try {
    await setDoc(msgRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `chatMessages/${messageId}`);
  }
}

export function subscribeDailyLeaderboard(
  dayKey: string,
  onEntries: (entries: DailyLeaderboardRow[]) => void,
  onError?: (err: Error) => void,
): () => void {
  const q = query(collection(db, 'dailyLeaderboard'), where('dayKey', '==', dayKey), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const rows: DailyLeaderboardRow[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        const bestDistance = typeof d.bestDistance === 'number' ? Math.max(0, Math.round(d.bestDistance)) : 0;
        const todayDistance = typeof d.todayDistance === 'number' ? Math.max(0, Math.round(d.todayDistance)) : 0;
        return {
          entryId: docSnap.id,
          uid: typeof d.uid === 'string' ? d.uid : '',
          dayKey: typeof d.dayKey === 'string' ? d.dayKey : dayKey,
          playerName: sanitizePlayerName(d.playerName),
          avatarId: normalizeAvatar(d.avatarId),
          photoUrl: sanitizePhotoUrl(d.photoUrl),
          avatarSource:
            d.avatarSource === 'google' || d.avatarSource === 'preset' ? d.avatarSource : undefined,
          equippedAvatarId: sanitizeCatalogField(d.equippedAvatarId) || undefined,
          equippedAvatarFrameId: sanitizeCatalogField(d.equippedAvatarFrameId) || undefined,
          todayDistance,
          bestDistance,
          title: typeof d.title === 'string' && d.title ? d.title : getRunnerRankTitle(0, bestDistance),
          updatedAtMs: tsToMs(d.updatedAt),
        };
      });
      rows.sort((a, b) => b.todayDistance - a.todayDistance || b.bestDistance - a.bestDistance);
      onEntries(rows);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'dailyLeaderboard');
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function syncDailyLeaderboardEntry(params: {
  dayKey: string;
  playerName: string;
  avatarId: AvatarStyle;
  photoUrl: string;
  avatarSource?: AvatarSource;
  equippedAvatarId?: string;
  equippedAvatarFrameId?: string;
  todayDistance: number;
  bestDistance: number;
  matchesWon?: number;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;

  const dayKey = params.dayKey || getTodayDateKey();
  const entryId = `${dayKey}_${user.uid}`;
  const entryRef = doc(db, 'dailyLeaderboard', entryId);
  const cleanName = sanitizePlayerName(params.playerName);
  const cleanPhoto = sanitizePhotoUrl(params.photoUrl);
  const resolvedSource: AvatarSource =
    params.avatarSource === 'google' && cleanPhoto ? 'google' : params.avatarSource === 'preset' ? 'preset' : cleanPhoto ? 'google' : 'preset';
  const cleanEquippedAvatar = sanitizeCatalogField(params.equippedAvatarId);
  const cleanEquippedFrame = sanitizeCatalogField(params.equippedAvatarFrameId);
  const cleanToday = Math.max(0, Math.round(params.todayDistance));
  const cleanBest = Math.max(0, Math.round(params.bestDistance));
  const title = getRunnerRankTitle(params.matchesWon ?? 0, cleanBest);

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(entryRef);
      if (!snap.exists()) {
        tx.set(entryRef, {
          entryId,
          uid: user.uid,
          dayKey,
          playerName: cleanName,
          avatarId: params.avatarId,
          photoUrl: resolvedSource === 'google' ? cleanPhoto : '',
          avatarSource: resolvedSource,
          equippedAvatarId: cleanEquippedAvatar,
          equippedAvatarFrameId: cleanEquippedFrame,
          todayDistance: cleanToday,
          bestDistance: cleanBest,
          title,
          updatedAt: serverTimestamp(),
        });
        return;
      }
      const d = snap.data();
      const prevToday = typeof d.todayDistance === 'number' ? d.todayDistance : 0;
      const prevBest = typeof d.bestDistance === 'number' ? d.bestDistance : 0;
      tx.update(entryRef, {
        playerName: cleanName,
        avatarId: params.avatarId,
        photoUrl: resolvedSource === 'google' ? cleanPhoto : '',
        avatarSource: resolvedSource,
        equippedAvatarId: cleanEquippedAvatar,
        equippedAvatarFrameId: cleanEquippedFrame,
        todayDistance: Math.max(prevToday, cleanToday),
        bestDistance: Math.max(prevBest, cleanBest),
        title,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `dailyLeaderboard/${entryId}`);
  }
}

export function subscribeWeeklyLeaderboard(
  weekKey: string,
  onEntries: (entries: WeeklyLeaderboardRow[]) => void,
  onError?: (err: Error) => void,
): () => void {
  const q = query(collection(db, 'weeklyLeaderboard'), where('weekKey', '==', weekKey), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const rows: WeeklyLeaderboardRow[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        const bestDistance = typeof d.bestDistance === 'number' ? Math.max(0, Math.round(d.bestDistance)) : 0;
        const weeklyDistance = typeof d.weeklyDistance === 'number' ? Math.max(0, Math.round(d.weeklyDistance)) : 0;
        return {
          entryId: docSnap.id,
          uid: typeof d.uid === 'string' ? d.uid : '',
          weekKey: typeof d.weekKey === 'string' ? d.weekKey : weekKey,
          playerName: sanitizePlayerName(d.playerName),
          avatarId: normalizeAvatar(d.avatarId),
          photoUrl: sanitizePhotoUrl(d.photoUrl),
          avatarSource:
            d.avatarSource === 'google' || d.avatarSource === 'preset' ? d.avatarSource : undefined,
          equippedAvatarId: sanitizeCatalogField(d.equippedAvatarId) || undefined,
          equippedAvatarFrameId: sanitizeCatalogField(d.equippedAvatarFrameId) || undefined,
          weeklyDistance,
          bestDistance,
          title: typeof d.title === 'string' && d.title ? d.title : getRunnerRankTitle(0, bestDistance),
          updatedAtMs: tsToMs(d.updatedAt),
        };
      });
      rows.sort((a, b) => b.weeklyDistance - a.weeklyDistance || b.bestDistance - a.bestDistance);
      onEntries(rows);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'weeklyLeaderboard');
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function syncWeeklyLeaderboardEntry(params: {
  weekKey?: string;
  playerName: string;
  avatarId: AvatarStyle;
  photoUrl: string;
  avatarSource?: AvatarSource;
  equippedAvatarId?: string;
  equippedAvatarFrameId?: string;
  weeklyDistance: number;
  bestDistance: number;
  matchesWon?: number;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;

  const weekKey = params.weekKey || getCurrentWeekKey();
  const entryId = `${weekKey}_${user.uid}`;
  const entryRef = doc(db, 'weeklyLeaderboard', entryId);
  const cleanName = sanitizePlayerName(params.playerName);
  const cleanPhoto = sanitizePhotoUrl(params.photoUrl);
  const resolvedSource: AvatarSource =
    params.avatarSource === 'google' && cleanPhoto ? 'google' : params.avatarSource === 'preset' ? 'preset' : cleanPhoto ? 'google' : 'preset';
  const cleanEquippedAvatar = sanitizeCatalogField(params.equippedAvatarId);
  const cleanEquippedFrame = sanitizeCatalogField(params.equippedAvatarFrameId);
  const cleanWeekly = Math.max(0, Math.round(params.weeklyDistance));
  const cleanBest = Math.max(0, Math.round(params.bestDistance));
  const title = getRunnerRankTitle(params.matchesWon ?? 0, cleanBest);

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(entryRef);
      if (!snap.exists()) {
        tx.set(entryRef, {
          entryId,
          uid: user.uid,
          weekKey,
          playerName: cleanName,
          avatarId: params.avatarId,
          photoUrl: resolvedSource === 'google' ? cleanPhoto : '',
          avatarSource: resolvedSource,
          equippedAvatarId: cleanEquippedAvatar,
          equippedAvatarFrameId: cleanEquippedFrame,
          weeklyDistance: cleanWeekly,
          bestDistance: cleanBest,
          title,
          updatedAt: serverTimestamp(),
        });
        return;
      }
      const d = snap.data();
      const prevWeekly = typeof d.weeklyDistance === 'number' ? d.weeklyDistance : 0;
      const prevBest = typeof d.bestDistance === 'number' ? d.bestDistance : 0;
      tx.update(entryRef, {
        playerName: cleanName,
        avatarId: params.avatarId,
        photoUrl: resolvedSource === 'google' ? cleanPhoto : '',
        avatarSource: resolvedSource,
        equippedAvatarId: cleanEquippedAvatar,
        equippedAvatarFrameId: cleanEquippedFrame,
        weeklyDistance: Math.max(prevWeekly, cleanWeekly),
        bestDistance: Math.max(prevBest, cleanBest),
        title,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `weeklyLeaderboard/${entryId}`);
  }
}

export function subscribeFriendsList(
  userId: string,
  onFriends: (friends: FriendEntry[]) => void,
  onError?: (err: Error) => void,
): () => void {
  const q = query(collection(db, 'users', userId, 'friends'), limit(60));
  return onSnapshot(
    q,
    (snap) => {
      const list: FriendEntry[] = [];
      for (const docSnap of snap.docs) {
        const d = docSnap.data();
        const clean = sanitizeFriendEntry({
          friendUid: typeof d.friendUid === 'string' ? d.friendUid : docSnap.id,
          friendName: typeof d.friendName === 'string' ? d.friendName : 'PLAYER',
          avatarId: normalizeAvatar(d.avatarId),
          photoUrl: typeof d.photoUrl === 'string' ? d.photoUrl : '',
          avatarSource:
            d.avatarSource === 'google' || d.avatarSource === 'preset' ? d.avatarSource : undefined,
          equippedAvatarId: sanitizeCatalogField(d.equippedAvatarId) || undefined,
          equippedAvatarFrameId: sanitizeCatalogField(d.equippedAvatarFrameId) || undefined,
          level: typeof d.level === 'number' ? d.level : 1,
          addedAtMs: tsToMs(d.addedAt),
        });
        if (clean) list.push(clean);
      }
      list.sort((a, b) => b.addedAtMs - a.addedAtMs);
      onFriends(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, `users/${userId}/friends`);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function addFriendInFirestore(entry: FriendEntry): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const clean = sanitizeFriendEntry(entry);
  if (!clean || clean.friendUid === user.uid) return;
  const ref = doc(db, 'users', user.uid, 'friends', clean.friendUid);
  try {
    await setDoc(ref, {
      friendUid: clean.friendUid,
      friendName: clean.friendName,
      avatarId: clean.avatarId,
      photoUrl: clean.avatarSource === 'preset' ? '' : clean.photoUrl,
      ...(clean.avatarSource ? { avatarSource: clean.avatarSource } : {}),
      ...(clean.equippedAvatarId ? { equippedAvatarId: clean.equippedAvatarId } : {}),
      ...(clean.equippedAvatarFrameId ? { equippedAvatarFrameId: clean.equippedAvatarFrameId } : {}),
      level: clean.level,
      addedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/friends/${clean.friendUid}`);
  }
}

export async function removeFriendInFirestore(friendUid: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const safeId = sanitizeCatalogField(friendUid, 128);
  if (!safeId) return;
  const ref = doc(db, 'users', user.uid, 'friends', safeId);
  try {
    await deleteDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${user.uid}/friends/${safeId}`);
  }
}

export async function syncPublicPlayerIdCard(params: {
  playerName: string;
  avatarId: AvatarStyle;
  photoUrl: string;
  avatarSource: AvatarSource;
  equippedAvatarId?: string;
  equippedAvatarFrameId?: string;
  level: number;
  bestDistance: number;
}): Promise<string | null> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return null;
  const playerId = generatePlayerIdFromUid(user.uid);
  const cleanName = sanitizePlayerName(params.playerName);
  const cleanPhoto =
    params.avatarSource === 'preset' ? '' : sanitizePhotoUrl(params.photoUrl || user.photoURL);
  const resolvedSource: AvatarSource =
    params.avatarSource === 'google' && cleanPhoto ? 'google' : 'preset';
  const cleanEquippedAvatar = sanitizeCatalogField(params.equippedAvatarId);
  const cleanEquippedFrame = sanitizeCatalogField(params.equippedAvatarFrameId);
  const cleanLevel = Math.max(1, Math.min(200, Math.round(params.level || 1)));
  const cleanBest = Math.max(0, Math.min(5_000_000, Math.round(params.bestDistance || 0)));
  const ref = doc(db, 'playerIds', playerId);

  try {
    await setDoc(ref, {
      playerId,
      uid: user.uid,
      playerName: cleanName,
      avatarId: params.avatarId,
      photoUrl: resolvedSource === 'google' ? cleanPhoto : '',
      avatarSource: resolvedSource,
      equippedAvatarId: cleanEquippedAvatar,
      equippedAvatarFrameId: cleanEquippedFrame,
      level: cleanLevel,
      bestDistance: cleanBest,
      updatedAt: serverTimestamp(),
    });
    return playerId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `playerIds/${playerId}`);
  }
}

/**
 * Looks up a real verified runner by their unique `RGM-XXXXXX` Player ID in Firestore.
 * Returns null if not found or if caller is not signed in.
 */
export async function lookupPlayerByPlayerId(rawPlayerId: string): Promise<FriendEntry | null> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sign in with Google first to search real players by Player ID.');
  }
  const normalized = normalizePlayerId(rawPlayerId);
  if (!isValidPlayerId(normalized)) {
    throw new Error('Enter a valid Player ID like RGM-7K4M2P.');
  }
  const path = `playerIds/${normalized}`;
  try {
    const snap = await getDoc(doc(db, 'playerIds', normalized));
    if (!snap.exists()) return null;
    const d = snap.data();
    const uid = typeof d.uid === 'string' ? d.uid : '';
    if (!uid) return null;
    return sanitizeFriendEntry({
      friendUid: uid,
      playerId: normalized,
      friendName: typeof d.playerName === 'string' ? d.playerName : 'RUNNER',
      avatarId: normalizeAvatar(d.avatarId),
      photoUrl: typeof d.photoUrl === 'string' ? d.photoUrl : '',
      avatarSource:
        d.avatarSource === 'google' || d.avatarSource === 'preset' ? d.avatarSource : 'preset',
      equippedAvatarId: sanitizeCatalogField(d.equippedAvatarId) || undefined,
      equippedAvatarFrameId: sanitizeCatalogField(d.equippedAvatarFrameId) || undefined,
      level: typeof d.level === 'number' ? d.level : 1,
      addedAtMs: Date.now(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

function sanitizeCatalogField(raw: unknown, maxLen = 40): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim().slice(0, maxLen);
  return /^[a-zA-Z0-9_-]+$/.test(trimmed) ? trimmed : '';
}

export async function findOrJoinOpenSquadRoom(params: {
  difficulty: DifficultyId;
  preferredTeam: SquadTeamId;
  preferredSlot: SquadSlot;
  playerName: string;
  avatarId: AvatarStyle;
  photoUrl?: string;
  avatarSource?: AvatarSource;
  equippedAvatarId?: string;
  equippedAvatarFrameId?: string;
  bestDistance: number;
}): Promise<{ matchId: string | null; isHost: boolean; team: SquadTeamId; slot: SquadSlot }> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    return {
      matchId: null,
      isHost: false,
      team: params.preferredTeam,
      slot: params.preferredSlot,
    };
  }

  const cleanName = sanitizePlayerName(params.playerName);
  const cleanPhoto =
    params.avatarSource === 'preset' ? '' : sanitizePhotoUrl(params.photoUrl || user.photoURL);
  const resolvedSource: AvatarSource =
    params.avatarSource === 'google' && cleanPhoto ? 'google' : 'preset';
  const cleanEquippedAvatarId = sanitizeCatalogField(params.equippedAvatarId);
  const cleanEquippedFrameId = sanitizeCatalogField(params.equippedAvatarFrameId);
  const title = getRunnerRankTitle(0, params.bestDistance);
  const roomsCol = collection(db, 'squadMatches');

  try {
    const q = query(
      roomsCol,
      where('status', '==', 'waiting'),
      limit(20),
    );
    const snap = await getDocs(q);
    const now = Date.now();
    // Sort open waiting 1v1 rooms: matching difficulty first, then newest active rooms (< 3 min old, < 2 players)
    const openCandidates = snap.docs
      .filter((d) => {
        const data = d.data();
        const count = typeof data.playerCount === 'number' ? data.playerCount : 2;
        const updated = tsToMs(data.updatedAt);
        return count > 0 && count < 2 && now - updated < 180_000;
      })
      .sort((a, b) => {
        const aSame = a.data().difficulty === params.difficulty ? 1 : 0;
        const bSame = b.data().difficulty === params.difficulty ? 1 : 0;
        if (aSame !== bSame) return bSame - aSame;
        return tsToMs(b.data().updatedAt) - tsToMs(a.data().updatedAt);
      });

    for (const candidate of openCandidates) {
      const matchId = candidate.id;
      const membersSnap = await getDocs(
        query(collection(db, 'squadMatches', matchId, 'members'), limit(12)),
      );
      const activeMembers = membersSnap.docs
        .map((m) => {
          const md = m.data();
          return {
            uid: typeof md.uid === 'string' ? md.uid : m.id,
            team: (md.team === 'bravo' ? 'bravo' : 'alpha') as SquadTeamId,
            slot: 1 as SquadSlot,
            ready: Boolean(md.ready),
          };
        })
        .filter((m) => m.ready);

      // Skip ghost/abandoned or full 1v1 rooms
      if (activeMembers.length === 0 || activeMembers.length >= 2) continue;

      const { team: chosenTeam, slot: chosenSlot } = pickBalancedTeamSlot(
        activeMembers,
        user.uid,
        params.preferredTeam,
        1,
      );

      const memberRef = doc(db, 'squadMatches', matchId, 'members', user.uid);
      const roomRef = doc(db, 'squadMatches', matchId);
      await runTransaction(db, async (tx) => {
        const roomSnap = await tx.get(roomRef);
        const existingMember = await tx.get(memberRef);
        if (!roomSnap.exists() || roomSnap.data().status !== 'waiting') {
          throw new Error('Room already started');
        }
        const curCount =
          typeof roomSnap.data().playerCount === 'number' ? roomSnap.data().playerCount : 1;
        const wasAlreadyReady = existingMember.exists() && Boolean(existingMember.data().ready);
        if (!wasAlreadyReady && curCount >= 2) {
          throw new Error('1v1 room is full');
        }
        tx.set(memberRef, {
          memberId: user.uid,
          matchId,
          uid: user.uid,
          team: chosenTeam,
          slot: chosenSlot,
          playerName: cleanName,
          title,
          avatarId: params.avatarId,
          photoUrl: cleanPhoto,
          avatarSource: resolvedSource,
          equippedAvatarId: cleanEquippedAvatarId,
          equippedAvatarFrameId: cleanEquippedFrameId,
          distance: 0,
          alive: true,
          ready: true,
          updatedAt: serverTimestamp(),
        });
        if (!wasAlreadyReady) {
          tx.update(roomRef, {
            playerCount: Math.min(2, curCount + 1),
            updatedAt: serverTimestamp(),
          });
        }
      });

      const hostUid = String(candidate.data().hostUid ?? '');
      return {
        matchId,
        isHost: hostUid === user.uid,
        team: chosenTeam,
        slot: chosenSlot,
      };
    }

    // Create fresh open 1v1 room
    const newMatchId = `duel_${Date.now().toString(36)}_${user.uid.slice(0, 6)}`;
    const roomRef = doc(db, 'squadMatches', newMatchId);
    const memberRef = doc(db, 'squadMatches', newMatchId, 'members', user.uid);

    await setDoc(roomRef, {
      matchId: newMatchId,
      status: 'waiting',
      hostUid: user.uid,
      difficulty: params.difficulty,
      winningTeam: '',
      alphaAliveCount: 1,
      bravoAliveCount: 1,
      playerCount: 1,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(memberRef, {
      memberId: user.uid,
      matchId: newMatchId,
      uid: user.uid,
      team: 'alpha',
      slot: 1,
      playerName: cleanName,
      title,
      avatarId: params.avatarId,
      photoUrl: cleanPhoto,
      avatarSource: resolvedSource,
      equippedAvatarId: cleanEquippedAvatarId,
      equippedAvatarFrameId: cleanEquippedFrameId,
      distance: 0,
      alive: true,
      ready: true,
      updatedAt: serverTimestamp(),
    });

    return {
      matchId: newMatchId,
      isHost: true,
      team: 'alpha',
      slot: 1,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'squadMatches');
  }
}

export function subscribeSquadRoom(
  matchId: string,
  onRoom: (room: SquadRoomSnapshot | null) => void,
  onMembers: (members: RemoteSquadMember[]) => void,
  onError?: (err: Error) => void,
): () => void {
  const roomRef = doc(db, 'squadMatches', matchId);
  const membersCol = query(collection(db, 'squadMatches', matchId, 'members'), limit(12));

  const unsubRoom = onSnapshot(
    roomRef,
    (snap) => {
      if (!snap.exists()) {
        onRoom(null);
        return;
      }
      const d = snap.data();
      onRoom({
        matchId: snap.id,
        status: d.status === 'active' || d.status === 'finished' ? d.status : 'waiting',
        hostUid: typeof d.hostUid === 'string' ? d.hostUid : '',
        difficulty: d.difficulty ?? 'classic',
        winningTeam: d.winningTeam === 'alpha' || d.winningTeam === 'bravo' ? d.winningTeam : '',
        alphaAliveCount: typeof d.alphaAliveCount === 'number' ? d.alphaAliveCount : 1,
        bravoAliveCount: typeof d.bravoAliveCount === 'number' ? d.bravoAliveCount : 1,
        playerCount: typeof d.playerCount === 'number' ? d.playerCount : 1,
        updatedAtMs: tsToMs(d.updatedAt),
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, `squadMatches/${matchId}`);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );

  const unsubMembers = onSnapshot(
    membersCol,
    (snap) => {
      const list: RemoteSquadMember[] = snap.docs
        .map((docSnap) => {
          const d = docSnap.data();
          const rawSlot = Number(d.slot);
          const slot: SquadSlot = rawSlot >= 1 && rawSlot <= 4 ? (rawSlot as SquadSlot) : 1;
          const photoUrl = sanitizePhotoUrl(typeof d.photoUrl === 'string' ? d.photoUrl : '');
          const avatarSource: AvatarSource =
            d.avatarSource === 'google' && photoUrl
              ? 'google'
              : d.avatarSource === 'preset'
                ? 'preset'
                : photoUrl
                  ? 'google'
                  : 'preset';
          const equippedAvatarId = sanitizeCatalogField(d.equippedAvatarId) || undefined;
          const equippedAvatarFrameId = sanitizeCatalogField(d.equippedAvatarFrameId) || undefined;
          return {
            memberId: docSnap.id,
            uid: typeof d.uid === 'string' ? d.uid : docSnap.id,
            team: (d.team === 'bravo' ? 'bravo' : 'alpha') as SquadTeamId,
            slot,
            playerName: typeof d.playerName === 'string' ? d.playerName : 'RUNNER',
            title: typeof d.title === 'string' ? d.title : 'Metro Runner',
            avatarId: normalizeAvatar(d.avatarId),
            photoUrl,
            avatarSource,
            equippedAvatarId,
            equippedAvatarFrameId,
            distance: typeof d.distance === 'number' ? d.distance : 0,
            alive: Boolean(d.alive),
            ready: Boolean(d.ready),
          };
        })
        .filter((m) => m.ready || m.distance > 0);
      onMembers(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, `squadMatches/${matchId}/members`);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );

  return () => {
    unsubRoom();
    unsubMembers();
  };
}

export async function leaveSquadRoom(matchId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || !matchId) return;
  const roomRef = doc(db, 'squadMatches', matchId);
  const memberRef = doc(db, 'squadMatches', matchId, 'members', user.uid);
  try {
    await runTransaction(db, async (tx) => {
      const roomSnap = await tx.get(roomRef);
      const memberSnap = await tx.get(memberRef);
      if (memberSnap.exists() && Boolean(memberSnap.data().ready)) {
        tx.update(memberRef, {
          ready: false,
          alive: false,
          updatedAt: serverTimestamp(),
        });
      }
      if (roomSnap.exists() && roomSnap.data().status === 'waiting') {
        const curCount =
          typeof roomSnap.data().playerCount === 'number' ? roomSnap.data().playerCount : 1;
        const nextCount = Math.max(0, curCount - 1);
        tx.update(roomRef, {
          playerCount: nextCount,
          status: nextCount <= 0 ? 'finished' : 'waiting',
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch {
    // Non-fatal if room already closed
  }
}

export async function switchTeamSlotInRoom(params: {
  matchId: string;
  team: SquadTeamId;
  slot: SquadSlot;
  playerName: string;
  avatarId: AvatarStyle;
  photoUrl?: string;
  avatarSource?: AvatarSource;
  equippedAvatarId?: string;
  equippedAvatarFrameId?: string;
  bestDistance: number;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const memberRef = doc(db, 'squadMatches', params.matchId, 'members', user.uid);
  const path = `squadMatches/${params.matchId}/members/${user.uid}`;
  const cleanPhoto =
    params.avatarSource === 'preset' ? '' : sanitizePhotoUrl(params.photoUrl || user.photoURL);
  const resolvedSource: AvatarSource =
    params.avatarSource === 'google' && cleanPhoto ? 'google' : 'preset';
  try {
    await updateDoc(memberRef, {
      team: params.team,
      slot: params.slot,
      playerName: sanitizePlayerName(params.playerName),
      title: getRunnerRankTitle(0, params.bestDistance),
      avatarId: params.avatarId,
      photoUrl: cleanPhoto,
      avatarSource: resolvedSource,
      equippedAvatarId: sanitizeCatalogField(params.equippedAvatarId),
      equippedAvatarFrameId: sanitizeCatalogField(params.equippedAvatarFrameId),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function startOnlineSquadRoom(matchId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const roomRef = doc(db, 'squadMatches', matchId);
  try {
    await updateDoc(roomRef, {
      status: 'active',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `squadMatches/${matchId}`);
  }
}

export async function syncLiveMemberProgress(params: {
  matchId: string;
  distance: number;
  alive: boolean;
  title: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const memberRef = doc(db, 'squadMatches', params.matchId, 'members', user.uid);
  try {
    await updateDoc(memberRef, {
      distance: Math.max(0, Math.round(params.distance)),
      alive: params.alive,
      title: params.title.slice(0, 32),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal if room finished concurrently
  }
}

/**
 * Creates (as host) or joins (as guest) a deterministic Firestore `squadMatches/{matchId}`
 * document for a private room-code duel or direct friend invite so both players sync live
 * elimination/crash events and the surviving player always receives the Victory screen.
 */
export async function ensureAndJoinInviteDuelRoom(params: {
  matchId: string;
  isHost: boolean;
  difficulty: DifficultyId;
  team: SquadTeamId;
  playerName: string;
  avatarId: AvatarStyle;
  photoUrl: string;
  avatarSource?: AvatarSource;
  equippedAvatarId?: string;
  equippedAvatarFrameId?: string;
  bestDistance: number;
}): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  const cleanMatchId = params.matchId.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
  if (!cleanMatchId) return false;

  const roomRef = doc(db, 'squadMatches', cleanMatchId);
  const memberRef = doc(db, 'squadMatches', cleanMatchId, 'members', user.uid);
  const cleanName = sanitizePlayerName(params.playerName);
  const cleanPhoto = sanitizePhotoUrl(params.photoUrl || user.photoURL);
  const resolvedSource: AvatarSource =
    params.avatarSource === 'google' && cleanPhoto ? 'google' : 'preset';
  const cleanEquippedAvatar = sanitizeCatalogField(params.equippedAvatarId);
  const cleanEquippedFrame = sanitizeCatalogField(params.equippedAvatarFrameId);
  const validDifficulty: DifficultyId =
    params.difficulty === 'chill' ||
    params.difficulty === 'classic' ||
    params.difficulty === 'turbo' ||
    params.difficulty === 'extreme' ||
    params.difficulty === 'apex'
      ? params.difficulty
      : 'classic';
  const memberTitle = getRunnerRankTitle(0, params.bestDistance).slice(0, 32);

  try {
    if (params.isHost) {
      const existingSnap = await getDoc(roomRef);
      if (!existingSnap.exists()) {
        await setDoc(roomRef, {
          matchId: cleanMatchId,
          status: 'waiting',
          hostUid: user.uid,
          difficulty: validDifficulty,
          winningTeam: '',
          alphaAliveCount: 1,
          bravoAliveCount: 1,
          playerCount: 1,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } else {
      // Guest waits briefly for host's room doc so Firestore create-member rule passes
      let roomExists = false;
      for (let attempt = 0; attempt < 10; attempt++) {
        const snap = await getDoc(roomRef);
        if (snap.exists()) {
          if (snap.data()?.status === 'finished') return false;
          roomExists = true;
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, 300));
      }
      if (!roomExists) return false;
    }

    const memberSnap = await getDoc(memberRef);
    if (!memberSnap.exists()) {
      await setDoc(memberRef, {
        memberId: user.uid,
        matchId: cleanMatchId,
        uid: user.uid,
        team: params.team,
        slot: 1,
        playerName: cleanName,
        title: memberTitle,
        avatarId: params.avatarId,
        photoUrl: resolvedSource === 'google' ? cleanPhoto : '',
        avatarSource: resolvedSource,
        equippedAvatarId: cleanEquippedAvatar,
        equippedAvatarFrameId: cleanEquippedFrame,
        distance: 0,
        alive: true,
        ready: true,
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(memberRef, {
        team: params.team,
        slot: 1,
        playerName: cleanName,
        title: memberTitle,
        avatarId: params.avatarId,
        photoUrl: resolvedSource === 'google' ? cleanPhoto : '',
        avatarSource: resolvedSource,
        equippedAvatarId: cleanEquippedAvatar,
        equippedAvatarFrameId: cleanEquippedFrame,
        alive: true,
        ready: true,
        updatedAt: serverTimestamp(),
      });
    }

    if (!params.isHost) {
      await updateDoc(roomRef, {
        status: 'active',
        alphaAliveCount: 1,
        bravoAliveCount: 1,
        playerCount: 2,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
    return true;
  } catch {
    return false;
  }
}

export async function finalizeSquadMatchInFirestore(params: {
  matchId: string | null;
  winningTeam: SquadTeamId;
  alphaAliveCount: number;
  bravoAliveCount: number;
  playerDistance: number;
  playerWon: boolean;
  playerName: string;
  avatarId: AvatarStyle;
  avatarSource?: AvatarSource;
  photoUrl?: string;
  equippedAvatarId?: string;
  equippedAvatarFrameId?: string;
  todayDateKey?: string;
  todayDistance?: number;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;

  if (params.matchId) {
    const roomRef = doc(db, 'squadMatches', params.matchId);
    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(roomRef);
        if (!snap.exists()) return;
        if (snap.data().status === 'finished') return;
        tx.update(roomRef, {
          status: 'finished',
          winningTeam: params.winningTeam,
          alphaAliveCount: Math.max(0, Math.min(1, params.alphaAliveCount)),
          bravoAliveCount: Math.max(0, Math.min(1, params.bravoAliveCount)),
          updatedAt: serverTimestamp(),
        });
      });
    } catch {
      // Ignore if finished concurrently by another player
    }
  }

  const userRef = doc(db, 'users', user.uid);
  const cleanName = sanitizePlayerName(params.playerName);
  const cleanDist = Math.max(0, Math.round(params.playerDistance));
  const cleanPhoto = sanitizePhotoUrl(params.photoUrl || user.photoURL);
  const resolvedSource: AvatarSource =
    params.avatarSource === 'google' && cleanPhoto ? 'google' : 'preset';
  const cleanEquippedAvatar = sanitizeCatalogField(params.equippedAvatarId);
  const cleanEquippedFrame = sanitizeCatalogField(params.equippedAvatarFrameId);
  const todayKey = params.todayDateKey || getTodayDateKey();
  const targetToday = Math.max(cleanDist, Math.round(params.todayDistance ?? cleanDist));

  let resolvedBest = cleanDist;
  let resolvedToday = targetToday;
  let resolvedWins = params.playerWon ? 1 : 0;

  try {
    await ensureRunnerProfile(
      user,
      cleanName,
      params.avatarId,
      resolvedSource,
      cleanPhoto,
      cleanEquippedAvatar,
      cleanEquippedFrame,
    );
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(userRef);
      if (!snap.exists()) return;
      const d = snap.data();
      const prevPlayed = typeof d.matchesPlayed === 'number' ? d.matchesPlayed : 0;
      const prevWon = typeof d.matchesWon === 'number' ? d.matchesWon : 0;
      const prevBest = typeof d.bestDistance === 'number' ? d.bestDistance : 0;
      const prevToday = d.todayDateKey === todayKey && typeof d.todayDistance === 'number' ? d.todayDistance : 0;
      resolvedBest = Math.max(prevBest, cleanDist);
      resolvedToday = Math.max(prevToday + cleanDist, targetToday);
      resolvedWins = prevWon + (params.playerWon ? 1 : 0);

      tx.update(userRef, {
        playerName: cleanName,
        avatarId: params.avatarId,
        photoUrl: cleanPhoto,
        avatarSource: resolvedSource,
        equippedAvatarId: cleanEquippedAvatar,
        equippedAvatarFrameId: cleanEquippedFrame,
        todayDateKey: todayKey,
        todayDistance: resolvedToday,
        matchesPlayed: prevPlayed + 1,
        matchesWon: resolvedWins,
        bestDistance: resolvedBest,
        updatedAt: serverTimestamp(),
      });
    });

    await syncDailyLeaderboardEntry({
      dayKey: todayKey,
      playerName: cleanName,
      avatarId: params.avatarId,
      photoUrl: resolvedSource === 'google' ? cleanPhoto : '',
      avatarSource: resolvedSource,
      equippedAvatarId: cleanEquippedAvatar,
      equippedAvatarFrameId: cleanEquippedFrame,
      todayDistance: resolvedToday,
      bestDistance: resolvedBest,
      matchesWon: resolvedWins,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
  }
}

function normalizeInviteRoomStatus(raw: unknown): InviteRoomStatus {
  if (raw === 'ready' || raw === 'started' || raw === 'expired' || raw === 'cancelled') return raw;
  return 'waiting';
}

function mapDocToInviteRoom(roomCode: string, d: Record<string, unknown>): InviteRoomRecord {
  return {
    roomCode,
    status: normalizeInviteRoomStatus(d.status),
    hostUid: typeof d.hostUid === 'string' ? d.hostUid : '',
    hostName: sanitizePlayerName(d.hostName),
    hostLevel: typeof d.hostLevel === 'number' ? Math.max(1, Math.min(100, Math.round(d.hostLevel))) : 1,
    hostAvatarId: normalizeAvatar(d.hostAvatarId),
    hostPhotoUrl: sanitizePhotoUrl(d.hostPhotoUrl),
    hostAvatarSource:
      d.hostAvatarSource === 'google' || d.hostAvatarSource === 'preset'
        ? d.hostAvatarSource
        : undefined,
    hostEquippedAvatarId: sanitizeCatalogField(d.hostEquippedAvatarId) || undefined,
    hostEquippedAvatarFrameId: sanitizeCatalogField(d.hostEquippedAvatarFrameId) || undefined,
    guestUid: typeof d.guestUid === 'string' ? d.guestUid : '',
    guestName: typeof d.guestName === 'string' && d.guestName ? sanitizePlayerName(d.guestName) : '',
    guestLevel: typeof d.guestLevel === 'number' ? Math.max(0, Math.min(100, Math.round(d.guestLevel))) : 0,
    guestAvatarId: normalizeAvatar(d.guestAvatarId),
    guestPhotoUrl: sanitizePhotoUrl(d.guestPhotoUrl),
    guestAvatarSource:
      d.guestAvatarSource === 'google' || d.guestAvatarSource === 'preset'
        ? d.guestAvatarSource
        : undefined,
    guestEquippedAvatarId: sanitizeCatalogField(d.guestEquippedAvatarId) || undefined,
    guestEquippedAvatarFrameId: sanitizeCatalogField(d.guestEquippedAvatarFrameId) || undefined,
    createdAtMs: tsToMs(d.createdAt),
    updatedAtMs: tsToMs(d.updatedAt),
  };
}

/**
 * Creates a unique 6-character 1v1 Friend Invite room in Firestore under `rooms/{roomCode}`
 * and automatically posts an interactive Invite Card message into the active chat feed.
 */
export async function createDuelInviteRoom(params: {
  hostName: string;
  hostLevel: number;
  hostAvatarId: AvatarStyle;
  hostPhotoUrl: string;
  hostAvatarSource?: AvatarSource;
  hostEquippedAvatarId?: string;
  hostEquippedAvatarFrameId?: string;
  channelTab?: 'world' | 'team' | 'friends';
}): Promise<InviteRoomRecord> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Sign in with Google to create live 1v1 invite rooms.');
  }

  const cleanHostName = sanitizePlayerName(params.hostName);
  const cleanHostLevel = Math.max(1, Math.min(100, Math.round(params.hostLevel || 1)));
  const cleanHostPhoto = sanitizePhotoUrl(params.hostPhotoUrl);
  const hostAvatarSource: AvatarSource =
    params.hostAvatarSource === 'google' && cleanHostPhoto ? 'google' : 'preset';
  const hostEquippedAvatarId = sanitizeCatalogField(params.hostEquippedAvatarId);
  const hostEquippedAvatarFrameId = sanitizeCatalogField(params.hostEquippedAvatarFrameId);

  let chosenCode = '';
  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = generateInviteRoomCode();
    const candidateRef = doc(db, 'rooms', candidate);
    try {
      const existingSnap = await getDoc(candidateRef);
      if (!existingSnap.exists()) {
        chosenCode = candidate;
        break;
      }
    } catch {
      chosenCode = candidate;
      break;
    }
  }
  if (!chosenCode) {
    chosenCode = generateInviteRoomCode();
  }

  const roomRef = doc(db, 'rooms', chosenCode);
  const nowMs = Date.now();
  try {
    await setDoc(roomRef, {
      roomCode: chosenCode,
      status: 'waiting',
      hostUid: user.uid,
      hostName: cleanHostName,
      hostLevel: cleanHostLevel,
      hostAvatarId: params.hostAvatarId,
      hostPhotoUrl: hostAvatarSource === 'google' ? cleanHostPhoto : '',
      hostAvatarSource,
      hostEquippedAvatarId,
      hostEquippedAvatarFrameId,
      guestUid: '',
      guestName: '',
      guestLevel: 0,
      guestAvatarId: 'human',
      guestPhotoUrl: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `rooms/${chosenCode}`);
  }

  const inviteText = formatInviteChatMessageText(
    cleanHostName,
    chosenCode,
    params.channelTab ?? 'world',
  );
  await sendLobbyChatMessage({
    text: inviteText,
    senderName: cleanHostName,
    senderAvatarId: params.hostAvatarId,
    senderPhotoUrl: hostAvatarSource === 'google' ? cleanHostPhoto : '',
    senderAvatarSource: hostAvatarSource,
    senderEquippedAvatarId: hostEquippedAvatarId,
    senderEquippedAvatarFrameId: hostEquippedAvatarFrameId,
    messageType: 'invite',
    roomCode: chosenCode,
    hostLevel: cleanHostLevel,
  });

  return {
    roomCode: chosenCode,
    status: 'waiting',
    hostUid: user.uid,
    hostName: cleanHostName,
    hostLevel: cleanHostLevel,
    hostAvatarId: params.hostAvatarId,
    hostPhotoUrl: hostAvatarSource === 'google' ? cleanHostPhoto : '',
    hostAvatarSource,
    hostEquippedAvatarId: hostEquippedAvatarId || undefined,
    hostEquippedAvatarFrameId: hostEquippedAvatarFrameId || undefined,
    guestUid: '',
    guestName: '',
    guestLevel: 0,
    guestAvatarId: 'human',
    guestPhotoUrl: '',
    createdAtMs: nowMs,
    updatedAtMs: nowMs,
  };
}

/**
 * Joins an active 1v1 invite room by 6-character room code via Firestore transaction,
 * adding the challenger as `guest` and switching room status to `ready` so both players auto-start.
 */
export async function joinDuelInviteRoom(params: {
  roomCode: string;
  guestName: string;
  guestLevel: number;
  guestAvatarId: AvatarStyle;
  guestPhotoUrl: string;
  guestAvatarSource?: AvatarSource;
  guestEquippedAvatarId?: string;
  guestEquippedAvatarFrameId?: string;
}): Promise<InviteRoomRecord> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Sign in with Google to join live 1v1 rooms.');
  }
  const cleanCode = normalizeRoomCode(params.roomCode);
  if (!isValidInviteRoomCode(cleanCode)) {
    throw new Error('Enter a valid 6-character room code (e.g. RGM492).');
  }

  const cleanGuestName = sanitizePlayerName(params.guestName);
  const cleanGuestLevel = Math.max(1, Math.min(100, Math.round(params.guestLevel || 1)));
  const cleanGuestPhoto = sanitizePhotoUrl(params.guestPhotoUrl);
  const guestAvatarSource: AvatarSource =
    params.guestAvatarSource === 'google' && cleanGuestPhoto ? 'google' : 'preset';
  const guestEquippedAvatarId = sanitizeCatalogField(params.guestEquippedAvatarId);
  const guestEquippedAvatarFrameId = sanitizeCatalogField(params.guestEquippedAvatarFrameId);
  const roomRef = doc(db, 'rooms', cleanCode);

  let joinedRoom: InviteRoomRecord | null = null;
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(roomRef);
      if (!snap.exists()) {
        throw new Error(`Room ${cleanCode} not found.`);
      }
      const raw = snap.data();
      const mapped = mapDocToInviteRoom(cleanCode, raw);
      const validation = validateInviteRoomJoinAttempt({
        room: mapped,
        roomCode: cleanCode,
        selfUid: user.uid,
        nowMs: Date.now(),
      });
      if (!validation.ok) {
        throw new Error(validation.message);
      }

      tx.update(roomRef, {
        status: 'ready',
        guestUid: user.uid,
        guestName: cleanGuestName,
        guestLevel: cleanGuestLevel,
        guestAvatarId: params.guestAvatarId,
        guestPhotoUrl: guestAvatarSource === 'google' ? cleanGuestPhoto : '',
        guestAvatarSource,
        guestEquippedAvatarId,
        guestEquippedAvatarFrameId,
        updatedAt: serverTimestamp(),
      });

      joinedRoom = {
        ...mapped,
        status: 'ready',
        guestUid: user.uid,
        guestName: cleanGuestName,
        guestLevel: cleanGuestLevel,
        guestAvatarId: params.guestAvatarId,
        guestPhotoUrl: guestAvatarSource === 'google' ? cleanGuestPhoto : '',
        guestAvatarSource,
        guestEquippedAvatarId: guestEquippedAvatarId || undefined,
        guestEquippedAvatarFrameId: guestEquippedAvatarFrameId || undefined,
        updatedAtMs: Date.now(),
      };
    });
  } catch (error) {
    if (error instanceof Error && /not found|cancelled|already joined|expired|already full|already started/i.test(error.message)) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `rooms/${cleanCode}`);
  }

  if (!joinedRoom) {
    throw new Error('Unable to join 1v1 room.');
  }
  return joinedRoom;
}

export async function markDuelInviteRoomStarted(roomCode: string): Promise<void> {
  const user = auth.currentUser;
  const cleanCode = normalizeRoomCode(roomCode);
  if (!user || !user.emailVerified || !isValidInviteRoomCode(cleanCode)) return;
  try {
    const roomRef = doc(db, 'rooms', cleanCode);
    await updateDoc(roomRef, {
      status: 'started',
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Peer player may have already marked room started
  }
}

export async function expireDuelInviteRoom(roomCode: string): Promise<void> {
  const user = auth.currentUser;
  const cleanCode = normalizeRoomCode(roomCode);
  if (!user || !user.emailVerified || !isValidInviteRoomCode(cleanCode)) return;
  try {
    const roomRef = doc(db, 'rooms', cleanCode);
    await updateDoc(roomRef, {
      status: 'expired',
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Ignore if already started, cancelled, or expired
  }
}

export async function cancelDuelInviteRoom(roomCode: string): Promise<void> {
  const user = auth.currentUser;
  const cleanCode = normalizeRoomCode(roomCode);
  if (!user || !user.emailVerified || !isValidInviteRoomCode(cleanCode)) return;
  try {
    const roomRef = doc(db, 'rooms', cleanCode);
    await updateDoc(roomRef, {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Ignore if already started, cancelled, or expired
  }
}

export function subscribeInviteRoom(
  roomCode: string,
  onRoom: (room: InviteRoomRecord | null) => void,
  onError?: (err: Error) => void,
): () => void {
  const cleanCode = normalizeRoomCode(roomCode);
  if (!isValidInviteRoomCode(cleanCode)) return () => {};
  const roomRef = doc(db, 'rooms', cleanCode);
  return onSnapshot(
    roomRef,
    (snap) => {
      if (!snap.exists()) {
        onRoom(null);
        return;
      }
      onRoom(mapDocToInviteRoom(cleanCode, snap.data()));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, `rooms/${cleanCode}`);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export function subscribeActiveInviteRooms(
  onRooms: (roomsByCode: Record<string, InviteRoomRecord>) => void,
  onError?: (err: Error) => void,
): () => void {
  const q = query(
    collection(db, 'rooms'),
    where('status', 'in', ['waiting', 'ready', 'started', 'expired', 'cancelled']),
    limit(30),
  );
  return onSnapshot(
    q,
    (snap) => {
      const map: Record<string, InviteRoomRecord> = {};
      for (const docSnap of snap.docs) {
        const code = normalizeRoomCode(docSnap.id);
        if (!isValidInviteRoomCode(code)) continue;
        map[code] = mapDocToInviteRoom(code, docSnap.data());
      }
      onRooms(map);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'rooms');
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export type VoiceSignalType = 'offer' | 'answer' | 'ice' | 'mute_state';

export interface VoiceSignalRecord {
  signalId: string;
  matchId: string;
  senderUid: string;
  targetUid: string;
  type: VoiceSignalType;
  sdp: string;
  candidate: string;
  micEnabled: boolean;
  createdAtMs: number;
}

/**
 * Sends a WebRTC SDP offer/answer, ICE candidate, or mic-state packet to the live 1v1 match opponent
 * via Firestore `/squadMatches/{matchId}/voiceSignals/{signalId}`.
 */
export async function sendVoiceSignal(params: {
  matchId: string;
  targetUid: string;
  type: VoiceSignalType;
  sdp?: string;
  candidate?: string;
  micEnabled?: boolean;
}): Promise<string | null> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || !params.matchId || !params.targetUid) return null;
  if (params.targetUid === user.uid) return null;

  const signalId = `sig_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}_${user.uid.slice(0, 6)}`;
  const signalRef = doc(db, 'squadMatches', params.matchId, 'voiceSignals', signalId);
  try {
    await setDoc(signalRef, {
      signalId,
      matchId: params.matchId.slice(0, 128),
      senderUid: user.uid,
      targetUid: params.targetUid.slice(0, 128),
      type: params.type,
      sdp: (params.sdp ?? '').slice(0, 12000),
      candidate: (params.candidate ?? '').slice(0, 2048),
      micEnabled: Boolean(params.micEnabled),
      createdAt: serverTimestamp(),
    });
    return signalId;
  } catch (error) {
    console.warn('Voice signaling write skipped:', error);
    return null;
  }
}

/**
 * Subscribes to incoming WebRTC voice signaling packets targeted at the current user inside an active 1v1 match.
 */
export function subscribeVoiceSignals(
  matchId: string,
  onSignals: (signals: VoiceSignalRecord[]) => void,
  onError?: (err: Error) => void,
): () => void {
  const user = auth.currentUser;
  if (!user || !matchId) return () => {};

  const q = query(
    collection(db, 'squadMatches', matchId, 'voiceSignals'),
    where('targetUid', '==', user.uid),
    limit(60),
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: VoiceSignalRecord[] = snap.docs
        .map((docSnap) => {
          const d = docSnap.data();
          const rawType = d.type;
          const type: VoiceSignalType =
            rawType === 'offer' || rawType === 'answer' || rawType === 'ice' || rawType === 'mute_state'
              ? rawType
              : 'mute_state';
          return {
            signalId: docSnap.id,
            matchId: typeof d.matchId === 'string' ? d.matchId : matchId,
            senderUid: typeof d.senderUid === 'string' ? d.senderUid : '',
            targetUid: typeof d.targetUid === 'string' ? d.targetUid : user.uid,
            type,
            sdp: typeof d.sdp === 'string' ? d.sdp : '',
            candidate: typeof d.candidate === 'string' ? d.candidate : '',
            micEnabled: Boolean(d.micEnabled),
            createdAtMs: tsToMs(d.createdAt),
          };
        })
        .sort((a, b) => a.createdAtMs - b.createdAtMs);
      onSignals(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, `squadMatches/${matchId}/voiceSignals`);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function loadRunnerCloudSave(uid: string): Promise<Partial<PersistentSaveData> | null> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || !uid || user.uid !== uid) return null;
  const saveRef = doc(db, 'users', uid, 'private', 'save');
  try {
    const snap = await getDoc(saveRef);
    if (!snap.exists()) return null;
    const data = snap.data();
    const rawJson = typeof data.saveJson === 'string' ? data.saveJson : '';
    let parsed: Partial<PersistentSaveData> = {};
    if (rawJson) {
      try {
        const obj = JSON.parse(rawJson);
        if (obj && typeof obj === 'object') {
          parsed = obj as Partial<PersistentSaveData>;
        }
      } catch {
        parsed = {};
      }
    }
    return {
      ...parsed,
      coins: typeof data.coins === 'number' ? data.coins : parsed.coins,
      highScore: typeof data.highScore === 'number' ? data.highScore : parsed.highScore,
      bestDistance: typeof data.bestDistance === 'number' ? data.bestDistance : parsed.bestDistance,
      totalDistance: typeof data.totalDistance === 'number' ? data.totalDistance : parsed.totalDistance,
      totalCoinsCollected:
        typeof data.totalCoinsCollected === 'number'
          ? data.totalCoinsCollected
          : parsed.totalCoinsCollected,
      totalObstaclesJumped:
        typeof data.totalObstaclesJumped === 'number'
          ? data.totalObstaclesJumped
          : parsed.totalObstaclesJumped,
      matchesPlayed:
        typeof data.matchesPlayed === 'number' ? data.matchesPlayed : parsed.matchesPlayed,
      matchesWon: typeof data.matchesWon === 'number' ? data.matchesWon : parsed.matchesWon,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}/private/save`);
  }
}

export async function saveRunnerCloudSave(uid: string, save: PersistentSaveData): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || !uid || user.uid !== uid) return;
  const saveRef = doc(db, 'users', uid, 'private', 'save');

  const clampNum = (v: unknown, max: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0;

  let saveJson = JSON.stringify(save);
  if (saveJson.length > 15400) {
    const compacted: PersistentSaveData = {
      ...save,
      recentMatches: (save.recentMatches ?? []).slice(0, 5),
    };
    saveJson = JSON.stringify(compacted);
  }
  if (saveJson.length > 15800) {
    const minimal: PersistentSaveData = {
      ...save,
      recentMatches: [],
    };
    saveJson = JSON.stringify(minimal).slice(0, 15900);
  }

  try {
    await setDoc(saveRef, {
      uid,
      version: 1,
      coins: clampNum(save.coins, 100_000_000),
      highScore: clampNum(save.highScore, 100_000_000),
      bestDistance: clampNum(save.bestDistance, 10_000_000),
      totalDistance: clampNum(save.totalDistance, 100_000_000),
      totalRuns: clampNum((save.recentMatches ?? []).length + (save.matchesPlayed ?? 0), 1_000_000),
      totalCoinsCollected: clampNum(save.totalCoinsCollected, 100_000_000),
      totalObstaclesJumped: clampNum(save.totalObstaclesJumped, 100_000_000),
      matchesPlayed: clampNum(save.matchesPlayed, 1_000_000),
      matchesWon: clampNum(save.matchesWon, 1_000_000),
      saveJson,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/private/save`);
  }
}

export function subscribeOpenSquadMatches(
  onRooms: (rooms: OpenSquadRoomSummary[]) => void,
  onError?: (err: Error) => void,
): () => void {
  const q = query(
    collection(db, 'squadMatches'),
    where('status', '==', 'waiting'),
    limit(16),
  );
  return onSnapshot(
    q,
    (snap) => {
      const now = Date.now();
      const rooms: OpenSquadRoomSummary[] = snap.docs
        .map((d) => {
          const data = d.data();
          const diff =
            data.difficulty === 'chill' ||
            data.difficulty === 'classic' ||
            data.difficulty === 'turbo' ||
            data.difficulty === 'extreme' ||
            data.difficulty === 'apex'
              ? (data.difficulty as DifficultyId)
              : 'classic';
          return {
            matchId: d.id,
            hostUid: typeof data.hostUid === 'string' ? data.hostUid : '',
            difficulty: diff,
            playerCount: typeof data.playerCount === 'number' ? data.playerCount : 1,
            updatedAtMs: tsToMs(data.updatedAt),
          };
        })
        .filter((r) => r.playerCount > 0 && r.playerCount < 2 && now - r.updatedAtMs < 300_000)
        .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      onRooms(rooms);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'squadMatches');
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function joinOpenSquadMatch(params: {
  matchId: string;
  preferredTeam: SquadTeamId;
  playerName: string;
  avatarId: AvatarStyle;
  photoUrl?: string;
  avatarSource?: AvatarSource;
  equippedAvatarId?: string;
  equippedAvatarFrameId?: string;
  bestDistance: number;
}): Promise<{ matchId: string; isHost: boolean; team: SquadTeamId; slot: SquadSlot }> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Sign in with Google to join an online 1v1 room.');
  }

  const cleanName = sanitizePlayerName(params.playerName);
  const cleanPhoto =
    params.avatarSource === 'preset' ? '' : sanitizePhotoUrl(params.photoUrl || user.photoURL);
  const resolvedSource: AvatarSource =
    params.avatarSource === 'google' && cleanPhoto ? 'google' : 'preset';
  const cleanEquippedAvatarId = sanitizeCatalogField(params.equippedAvatarId);
  const cleanEquippedFrameId = sanitizeCatalogField(params.equippedAvatarFrameId);
  const title = getRunnerRankTitle(0, params.bestDistance);

  const membersSnap = await getDocs(
    query(collection(db, 'squadMatches', params.matchId, 'members'), limit(12)),
  );
  const activeMembers = membersSnap.docs
    .map((m) => {
      const md = m.data();
      return {
        uid: typeof md.uid === 'string' ? md.uid : m.id,
        team: (md.team === 'bravo' ? 'bravo' : 'alpha') as SquadTeamId,
        slot: 1 as SquadSlot,
        ready: Boolean(md.ready),
      };
    })
    .filter((m) => m.ready);

  if (activeMembers.length >= 2) {
    throw new Error('1v1 room is already full.');
  }

  const { team: chosenTeam, slot: chosenSlot } = pickBalancedTeamSlot(
    activeMembers,
    user.uid,
    params.preferredTeam,
    1,
  );

  const roomRef = doc(db, 'squadMatches', params.matchId);
  const memberRef = doc(db, 'squadMatches', params.matchId, 'members', user.uid);
  let hostUid = '';

  await runTransaction(db, async (tx) => {
    const roomSnap = await tx.get(roomRef);
    const existingMember = await tx.get(memberRef);
    if (!roomSnap.exists() || roomSnap.data().status !== 'waiting') {
      throw new Error('Match already started or closed.');
    }
    hostUid = String(roomSnap.data().hostUid ?? '');
    const curCount = typeof roomSnap.data().playerCount === 'number' ? roomSnap.data().playerCount : 1;
    const wasAlreadyReady = existingMember.exists() && Boolean(existingMember.data().ready);
    if (!wasAlreadyReady && curCount >= 2) {
      throw new Error('1v1 room is full.');
    }
    tx.set(memberRef, {
      memberId: user.uid,
      matchId: params.matchId,
      uid: user.uid,
      team: chosenTeam,
      slot: chosenSlot,
      playerName: cleanName,
      title,
      avatarId: params.avatarId,
      photoUrl: cleanPhoto,
      avatarSource: resolvedSource,
      equippedAvatarId: cleanEquippedAvatarId,
      equippedAvatarFrameId: cleanEquippedFrameId,
      distance: 0,
      alive: true,
      ready: true,
      updatedAt: serverTimestamp(),
    });
    if (!wasAlreadyReady) {
      tx.update(roomRef, {
        playerCount: Math.min(2, curCount + 1),
        updatedAt: serverTimestamp(),
      });
    }
  });

  return {
    matchId: params.matchId,
    isHost: hostUid === user.uid,
    team: chosenTeam,
    slot: chosenSlot,
  };
}

function normalizePresenceStatus(raw: unknown): PresenceStatus {
  if (raw === 'in_match' || raw === 'offline') return raw;
  return 'online';
}

function normalizeGameInviteStatus(raw: unknown): GameInviteStatus {
  if (
    raw === 'accepted' ||
    raw === 'declined' ||
    raw === 'expired' ||
    raw === 'cancelled'
  ) {
    return raw;
  }
  return 'pending';
}

function mapDocToGameInvite(inviteId: string, d: Record<string, unknown>): GameInviteRecord {
  return {
    inviteId,
    fromUid: typeof d.fromUid === 'string' ? d.fromUid : '',
    fromName: sanitizePlayerName(d.fromName),
    fromLevel:
      typeof d.fromLevel === 'number'
        ? Math.max(1, Math.min(100, Math.round(d.fromLevel)))
        : 1,
    fromAvatarId: normalizeAvatar(d.fromAvatarId),
    fromPhotoUrl: sanitizePhotoUrl(d.fromPhotoUrl),
    fromAvatarSource:
      d.fromAvatarSource === 'google' || d.fromAvatarSource === 'preset'
        ? d.fromAvatarSource
        : undefined,
    fromEquippedAvatarId: sanitizeCatalogField(d.fromEquippedAvatarId) || undefined,
    fromEquippedAvatarFrameId: sanitizeCatalogField(d.fromEquippedAvatarFrameId) || undefined,
    toUid: typeof d.toUid === 'string' ? d.toUid : '',
    toName: sanitizePlayerName(d.toName),
    message: sanitizeInviteMessage(d.message),
    status: normalizeGameInviteStatus(d.status),
    matchId: typeof d.matchId === 'string' ? d.matchId : '',
    createdAtMs: tsToMs(d.createdAt),
    updatedAtMs: tsToMs(d.updatedAt),
  };
}

/**
 * Publishes real-time online/in-match presence heartbeat for the signed-in player under /presence/{uid}.
 */
export async function updateMyPresence(params: {
  online: boolean;
  status: PresenceStatus;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  try {
    const ref = doc(db, 'presence', user.uid);
    await setDoc(ref, {
      uid: user.uid,
      online: Boolean(params.online),
      status: params.online ? params.status : 'offline',
      lastSeenAt: serverTimestamp(),
    });
  } catch {
    // Non-critical heartbeat — never interrupt gameplay
  }
}

/**
 * Subscribes in real time to presence records for up to 60 friends using batched Firestore `in` queries.
 */
export function subscribeFriendPresences(
  friendUids: readonly string[],
  onPresences: (byUid: Record<string, FriendPresenceRecord>) => void,
): () => void {
  const cleanUids = Array.from(
    new Set(friendUids.filter((u) => typeof u === 'string' && u.length > 0 && u.length <= 128 && /^[a-zA-Z0-9_-]+$/.test(u))),
  ).slice(0, 60);

  if (cleanUids.length === 0) {
    onPresences({});
    return () => {};
  }

  const chunks: string[][] = [];
  for (let i = 0; i < cleanUids.length; i += 30) {
    chunks.push(cleanUids.slice(i, i + 30));
  }

  const mergedByChunk: Array<Record<string, FriendPresenceRecord>> = chunks.map(() => ({}));
  const emit = () => {
    const next: Record<string, FriendPresenceRecord> = {};
    for (const part of mergedByChunk) {
      Object.assign(next, part);
    }
    onPresences(next);
  };

  const unsubs = chunks.map((chunk, chunkIdx) => {
    const q = query(
      collection(db, 'presence'),
      where('uid', 'in', chunk),
      limit(30),
    );
    return onSnapshot(
      q,
      (snap) => {
        const part: Record<string, FriendPresenceRecord> = {};
        for (const docSnap of snap.docs) {
          const d = docSnap.data();
          const uid = typeof d.uid === 'string' ? d.uid : docSnap.id;
          part[uid] = {
            uid,
            online: Boolean(d.online),
            status: normalizePresenceStatus(d.status),
            lastSeenAtMs: tsToMs(d.lastSeenAt),
          };
        }
        mergedByChunk[chunkIdx] = part;
        emit();
      },
      () => {
        // Ignore transient presence subscription failures
      },
    );
  });

  return () => {
    for (const u of unsubs) u();
  };
}

/**
 * Sends a direct PUBG-style 1v1 game invite card to an online friend under /gameInvites/{inviteId}
 * (no private room creation or room code copy required).
 */
export async function sendDirectGameInvite(params: {
  targetUid: string;
  targetName: string;
  senderName: string;
  senderLevel: number;
  senderAvatarId: AvatarStyle;
  senderPhotoUrl: string;
  senderAvatarSource?: AvatarSource;
  senderEquippedAvatarId?: string;
  senderEquippedAvatarFrameId?: string;
  message?: string;
}): Promise<GameInviteRecord> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Sign in with Google to send direct match invites.');
  }
  const targetUid = params.targetUid.trim();
  if (!targetUid || targetUid === user.uid || !/^[a-zA-Z0-9_-]{1,128}$/.test(targetUid)) {
    throw new Error('Unable to invite this player right now.');
  }

  const inviteId = `inv_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const cleanFromName = sanitizePlayerName(params.senderName);
  const cleanToName = sanitizePlayerName(params.targetName);
  const cleanLevel = Math.max(1, Math.min(100, Math.round(params.senderLevel || 1)));
  const cleanPhoto = sanitizePhotoUrl(params.senderPhotoUrl);
  const resolvedSource: AvatarSource =
    params.senderAvatarSource === 'google' && cleanPhoto ? 'google' : 'preset';
  const cleanEquippedAvatarId = sanitizeCatalogField(params.senderEquippedAvatarId);
  const cleanEquippedAvatarFrameId = sanitizeCatalogField(params.senderEquippedAvatarFrameId);
  const cleanMessage = sanitizeInviteMessage(params.message);

  try {
    await setDoc(doc(db, 'gameInvites', inviteId), {
      inviteId,
      fromUid: user.uid,
      fromName: cleanFromName,
      fromLevel: cleanLevel,
      fromAvatarId: params.senderAvatarId,
      fromPhotoUrl: resolvedSource === 'google' ? cleanPhoto : '',
      fromAvatarSource: resolvedSource,
      fromEquippedAvatarId: cleanEquippedAvatarId,
      fromEquippedAvatarFrameId: cleanEquippedAvatarFrameId,
      toUid: targetUid,
      toName: cleanToName,
      message: cleanMessage,
      status: 'pending',
      matchId: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `gameInvites/${inviteId}`);
  }

  const nowMs = Date.now();
  return {
    inviteId,
    fromUid: user.uid,
    fromName: cleanFromName,
    fromLevel: cleanLevel,
    fromAvatarId: params.senderAvatarId,
    fromPhotoUrl: resolvedSource === 'google' ? cleanPhoto : '',
    fromAvatarSource: resolvedSource,
    fromEquippedAvatarId: cleanEquippedAvatarId || undefined,
    fromEquippedAvatarFrameId: cleanEquippedAvatarFrameId || undefined,
    toUid: targetUid,
    toName: cleanToName,
    message: cleanMessage,
    status: 'pending',
    matchId: '',
    createdAtMs: nowMs,
    updatedAtMs: nowMs,
  };
}

export async function respondToDirectGameInvite(params: {
  inviteId: string;
  decision: 'accepted' | 'declined';
}): Promise<string> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Sign in with Google to respond to invites.');
  }
  const ref = doc(db, 'gameInvites', params.inviteId);
  const matchId = params.decision === 'accepted' ? `duel_${params.inviteId}` : '';
  try {
    await updateDoc(
      ref,
      params.decision === 'accepted'
        ? { status: 'accepted', matchId, updatedAt: serverTimestamp() }
        : { status: 'declined', updatedAt: serverTimestamp() },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `gameInvites/${params.inviteId}`);
  }
  return matchId;
}

export async function cancelDirectGameInvite(inviteId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || !inviteId) return;
  try {
    await updateDoc(doc(db, 'gameInvites', inviteId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Already responded or expired
  }
}

export async function expireDirectGameInvite(inviteId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || !inviteId) return;
  try {
    await updateDoc(doc(db, 'gameInvites', inviteId), {
      status: 'expired',
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Already responded or expired
  }
}

export function subscribeIncomingGameInvites(
  uid: string,
  onInvites: (invites: GameInviteRecord[]) => void,
): () => void {
  if (!uid) return () => {};
  const q = query(
    collection(db, 'gameInvites'),
    where('toUid', '==', uid),
    limit(15),
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((docSnap) => mapDocToGameInvite(docSnap.id, docSnap.data()))
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onInvites(list);
    },
    () => {
      // Non-blocking listener
    },
  );
}

export function subscribeOutgoingGameInvites(
  uid: string,
  onInvites: (invites: GameInviteRecord[]) => void,
): () => void {
  if (!uid) return () => {};
  const q = query(
    collection(db, 'gameInvites'),
    where('fromUid', '==', uid),
    limit(15),
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((docSnap) => mapDocToGameInvite(docSnap.id, docSnap.data()))
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onInvites(list);
    },
    () => {
      // Non-blocking listener
    },
  );
}




