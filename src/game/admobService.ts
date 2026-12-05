import { Capacitor } from '@capacitor/core';

/**
 * Live Production Google AdMob IDs for RGM - Runner Ground Mobile (Android APK).
 * Override via .env or GitHub Actions Secrets, or set VITE_ADMOB_TEST_MODE=true during local QA.
 */
export const ADMOB_PROD_APP_ID = 'ca-app-pub-5521483172705849~8738745039';
export const ADMOB_PROD_REWARDED_UNIT_ID = 'ca-app-pub-5521483172705849/5617630390';

/**
 * Official Google AdMob Android Test IDs used whenever VITE_ADMOB_TEST_MODE=true.
 */
export const ADMOB_TEST_APP_ID = 'ca-app-pub-3940256099942544~3347511713';
export const ADMOB_TEST_REWARDED_UNIT_ID = 'ca-app-pub-3940256099942544/5224354917';
export const ADMOB_TEST_INTERSTITIAL_UNIT_ID = 'ca-app-pub-3940256099942544/1033173712';
export const ADMOB_TEST_BANNER_UNIT_ID = 'ca-app-pub-3940256099942544/6300978111';

export interface AdMobConfig {
  appId: string;
  rewardedAdUnitId: string;
  interstitialAdUnitId: string;
  bannerAdUnitId: string;
  hasDedicatedInterstitialUnit: boolean;
  isTesting: boolean;
  isProductionUnit: boolean;
}

export interface RewardedAdOutcome {
  status: 'rewarded' | 'dismissed' | 'unavailable' | 'error';
  provider: 'admob' | 'web_fallback';
  rewardAmount?: number;
  errorMessage?: string;
}

export interface InterstitialAdOutcome {
  status: 'shown' | 'skipped' | 'unavailable' | 'error';
  provider: 'admob' | 'web_fallback';
}

const VALID_ADMOB_UNIT_RE = /^ca-app-pub-\d{16}\/\d{10}$/;
export const INTERSTITIAL_MATCH_CADENCE = 3;

/**
 * Resolves the active Google AdMob Rewarded, Interstitial & Banner Unit IDs.
 * Defaults to RGM's live production App ID & Rewarded Ad Unit ID (`ca-app-pub-5521483172705849/5617630390`).
 * Set `VITE_ADMOB_TEST_MODE=true` to force Google's official test ads during development.
 */
export function resolveAdMobConfig(
  env: Record<string, string | boolean | undefined> = (
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env as Record<string, string | boolean | undefined>)
      : {}
  ),
): AdMobConfig {
  const rawRewarded =
    typeof env.VITE_ADMOB_REWARDED_ID === 'string' ? env.VITE_ADMOB_REWARDED_ID.trim() : '';
  const rawInterstitial =
    typeof env.VITE_ADMOB_INTERSTITIAL_ID === 'string' ? env.VITE_ADMOB_INTERSTITIAL_ID.trim() : '';
  const rawBanner =
    typeof env.VITE_ADMOB_BANNER_ID === 'string' ? env.VITE_ADMOB_BANNER_ID.trim() : '';

  const explicitTestFlag =
    env.VITE_ADMOB_TEST_MODE === 'true' || env.VITE_ADMOB_TEST_MODE === true;

  const hasValidEnvRewarded = VALID_ADMOB_UNIT_RE.test(rawRewarded);
  const hasValidInterstitial = VALID_ADMOB_UNIT_RE.test(rawInterstitial);
  const hasValidBanner = VALID_ADMOB_UNIT_RE.test(rawBanner);

  const rewardedAdUnitId = explicitTestFlag
    ? hasValidEnvRewarded
      ? rawRewarded
      : ADMOB_TEST_REWARDED_UNIT_ID
    : hasValidEnvRewarded
      ? rawRewarded
      : ADMOB_PROD_REWARDED_UNIT_ID;

  const isProductionUnit = !explicitTestFlag && rewardedAdUnitId !== ADMOB_TEST_REWARDED_UNIT_ID;

  return {
    appId: explicitTestFlag ? ADMOB_TEST_APP_ID : ADMOB_PROD_APP_ID,
    rewardedAdUnitId,
    interstitialAdUnitId: hasValidInterstitial
      ? rawInterstitial
      : ADMOB_TEST_INTERSTITIAL_UNIT_ID,
    bannerAdUnitId: hasValidBanner ? rawBanner : ADMOB_TEST_BANNER_UNIT_ID,
    hasDedicatedInterstitialUnit:
      hasValidInterstitial && rawInterstitial !== ADMOB_TEST_INTERSTITIAL_UNIT_ID,
    isTesting: !isProductionUnit,
    isProductionUnit,
  };
}

let admobInitialized = false;
let rewardedPrepared = false;
let preloadPromise: Promise<boolean> | null = null;
let completedMatchesSinceInterstitial = 0;

const ADMOB_LOAD_TIMEOUT_MS = 9000;

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${label} timed out after ${ms}ms`));
    }, ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

export function isNativeAdMobSupported(): boolean {
  try {
    return typeof window !== 'undefined' && Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

/**
 * Initializes the native Google AdMob SDK once on Android/iOS Capacitor builds and preloads
 * a Rewarded Video Ad in the background so Watch-Ad buttons respond instantaneously.
 */
export async function initializeAdMob(): Promise<boolean> {
  if (!isNativeAdMobSupported()) return false;
  if (admobInitialized) return true;
  try {
    const { AdMob } = await import('@capacitor-community/admob');
    const cfg = resolveAdMobConfig();
    await withTimeout(
      AdMob.initialize({
        initializeForTesting: cfg.isTesting,
      }),
      ADMOB_LOAD_TIMEOUT_MS,
      'AdMob.initialize',
    );
    admobInitialized = true;
    void preloadRewardedAd();
    return true;
  } catch (err) {
    console.warn('AdMob initialization skipped:', err);
    return false;
  }
}

/**
 * Preloads the next Google AdMob Rewarded Video Ad in background so opening Daily/Welcome/Bonus
 * Watch-Ad rewards has zero waiting lag. Deduplicates concurrent requests to avoid SDK collisions.
 */
export async function preloadRewardedAd(npa = false): Promise<boolean> {
  if (!isNativeAdMobSupported() || !admobInitialized) return false;
  if (rewardedPrepared) return true;
  if (preloadPromise) return preloadPromise;

  preloadPromise = (async () => {
    try {
      const { AdMob } = await import('@capacitor-community/admob');
      const cfg = resolveAdMobConfig();
      await withTimeout(
        AdMob.prepareRewardVideoAd({
          adId: cfg.rewardedAdUnitId,
          isTesting: cfg.isTesting,
          npa,
        }),
        ADMOB_LOAD_TIMEOUT_MS,
        'AdMob.prepareRewardVideoAd',
      );
      rewardedPrepared = true;
      return true;
    } catch {
      rewardedPrepared = false;
      return false;
    } finally {
      preloadPromise = null;
    }
  })();

  return preloadPromise;
}

/**
 * Displays a real Google AdMob Rewarded Video Ad on Android Capacitor APKs.
 * Returns `status: 'unavailable'` on web browsers so the UI falls back cleanly
 * to the optional Uptodown-compliant 4-second RewardedAdPreview.
 */
export async function showNativeAdMobRewardedAd(): Promise<RewardedAdOutcome> {
  if (!isNativeAdMobSupported()) {
    return { status: 'unavailable', provider: 'web_fallback' };
  }

  try {
    const ready = await initializeAdMob();
    if (!ready) {
      return { status: 'unavailable', provider: 'web_fallback' };
    }

    const { AdMob, RewardAdPluginEvents } = await import('@capacitor-community/admob');
    const cfg = resolveAdMobConfig();

    let earnedRewardAmount = 0;
    const rewardListener = await AdMob.addListener(
      RewardAdPluginEvents.Rewarded,
      (reward: { amount?: number }) => {
        earnedRewardAmount = Math.max(1, Number(reward?.amount ?? 1));
      },
    );

    try {
      // Wait for any in-flight background preload first, then attempt prepare (+ 1 NPA retry on no-fill)
      if (!rewardedPrepared) {
        let prepared = await preloadRewardedAd(false);
        if (!prepared) {
          prepared = await preloadRewardedAd(true);
        }
        if (!prepared) {
          await withTimeout(
            AdMob.prepareRewardVideoAd({
              adId: cfg.rewardedAdUnitId,
              isTesting: cfg.isTesting,
              npa: true,
            }),
            ADMOB_LOAD_TIMEOUT_MS,
            'AdMob.prepareRewardVideoAd',
          );
          rewardedPrepared = true;
        }
      }
      rewardedPrepared = false;
      const shown = await AdMob.showRewardVideoAd();
      const amount = Math.max(earnedRewardAmount, Number(shown?.amount ?? 0));
      // Warm up the next rewarded ad asynchronously
      void preloadRewardedAd(false);
      if (amount > 0) {
        return { status: 'rewarded', provider: 'admob', rewardAmount: amount };
      }
      return { status: 'dismissed', provider: 'admob' };
    } finally {
      await rewardListener.remove();
    }
  } catch (err) {
    rewardedPrepared = false;
    const message = err instanceof Error ? err.message : 'Unable to load AdMob rewarded ad.';
    console.warn('AdMob rewarded ad failed:', message);
    return { status: 'error', provider: 'admob', errorMessage: message };
  }
}

/**
 * Displays a non-intrusive Google AdMob Interstitial Ad once every N completed runs on native Android.
 * Respects Uptodown & Google Play policy (never interrupts active gameplay or spams every run).
 */
export async function maybeShowPostMatchInterstitial(): Promise<InterstitialAdOutcome> {
  completedMatchesSinceInterstitial += 1;
  if (completedMatchesSinceInterstitial < INTERSTITIAL_MATCH_CADENCE) {
    return { status: 'skipped', provider: isNativeAdMobSupported() ? 'admob' : 'web_fallback' };
  }
  completedMatchesSinceInterstitial = 0;

  if (!isNativeAdMobSupported()) {
    return { status: 'unavailable', provider: 'web_fallback' };
  }

  try {
    const cfg = resolveAdMobConfig();
    if (cfg.isProductionUnit && !cfg.hasDedicatedInterstitialUnit) {
      return { status: 'skipped', provider: 'admob' };
    }
    const ready = await initializeAdMob();
    if (!ready) return { status: 'unavailable', provider: 'web_fallback' };
    const { AdMob } = await import('@capacitor-community/admob');
    await AdMob.prepareInterstitial({
      adId: cfg.interstitialAdUnitId,
      isTesting: cfg.isTesting,
    });
    await AdMob.showInterstitial();
    return { status: 'shown', provider: 'admob' };
  } catch (err) {
    console.warn('AdMob interstitial skipped:', err);
    return { status: 'error', provider: 'admob' };
  }
}

export function resetInterstitialCadenceForTest(): void {
  completedMatchesSinceInterstitial = 0;
}
