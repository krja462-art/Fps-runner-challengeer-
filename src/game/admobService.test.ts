import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADMOB_PROD_APP_ID,
  ADMOB_PROD_REWARDED_UNIT_ID,
  ADMOB_TEST_BANNER_UNIT_ID,
  ADMOB_TEST_INTERSTITIAL_UNIT_ID,
  ADMOB_TEST_REWARDED_UNIT_ID,
  INTERSTITIAL_MATCH_CADENCE,
  maybeShowPostMatchInterstitial,
  resetInterstitialCadenceForTest,
  resolveAdMobConfig,
  showNativeAdMobRewardedAd,
} from './admobService';

test('resolveAdMobConfig defaults to live RGM AdMob App & Rewarded Unit IDs and supports test-mode override', () => {
  const defaultLiveCfg = resolveAdMobConfig({});
  assert.equal(defaultLiveCfg.appId, ADMOB_PROD_APP_ID);
  assert.equal(defaultLiveCfg.appId, 'ca-app-pub-5521483172705849~8738745039');
  assert.equal(defaultLiveCfg.rewardedAdUnitId, ADMOB_PROD_REWARDED_UNIT_ID);
  assert.equal(defaultLiveCfg.rewardedAdUnitId, 'ca-app-pub-5521483172705849/5617630390');
  assert.equal(defaultLiveCfg.isTesting, false);
  assert.equal(defaultLiveCfg.isProductionUnit, true);
  assert.equal(defaultLiveCfg.hasDedicatedInterstitialUnit, false);

  const invalidEnvCfg = resolveAdMobConfig({ VITE_ADMOB_REWARDED_ID: 'invalid-id' });
  assert.equal(invalidEnvCfg.rewardedAdUnitId, ADMOB_PROD_REWARDED_UNIT_ID);
  assert.equal(invalidEnvCfg.isTesting, false);

  const explicitTestCfg = resolveAdMobConfig({ VITE_ADMOB_TEST_MODE: 'true' });
  assert.equal(explicitTestCfg.rewardedAdUnitId, ADMOB_TEST_REWARDED_UNIT_ID);
  assert.equal(explicitTestCfg.interstitialAdUnitId, ADMOB_TEST_INTERSTITIAL_UNIT_ID);
  assert.equal(explicitTestCfg.bannerAdUnitId, ADMOB_TEST_BANNER_UNIT_ID);
  assert.equal(explicitTestCfg.isTesting, true);
  assert.equal(explicitTestCfg.isProductionUnit, false);

  const customInterstitial = 'ca-app-pub-5521483172705849/1122334455';
  const customBanner = 'ca-app-pub-5521483172705849/5544332211';
  const customCfg = resolveAdMobConfig({
    VITE_ADMOB_INTERSTITIAL_ID: customInterstitial,
    VITE_ADMOB_BANNER_ID: customBanner,
    VITE_ADMOB_TEST_MODE: 'false',
  });
  assert.equal(customCfg.rewardedAdUnitId, ADMOB_PROD_REWARDED_UNIT_ID);
  assert.equal(customCfg.interstitialAdUnitId, customInterstitial);
  assert.equal(customCfg.bannerAdUnitId, customBanner);
  assert.equal(customCfg.hasDedicatedInterstitialUnit, true);
  assert.equal(customCfg.isTesting, false);
  assert.equal(customCfg.isProductionUnit, true);
});

test('showNativeAdMobRewardedAd and post-match interstitial cadence degrade cleanly on web', async () => {
  const outcome = await showNativeAdMobRewardedAd();
  assert.equal(outcome.status, 'unavailable');
  assert.equal(outcome.provider, 'web_fallback');

  resetInterstitialCadenceForTest();
  for (let i = 1; i < INTERSTITIAL_MATCH_CADENCE; i++) {
    const skipped = await maybeShowPostMatchInterstitial();
    assert.equal(skipped.status, 'skipped');
  }
  const triggered = await maybeShowPostMatchInterstitial();
  assert.equal(triggered.status, 'unavailable');
  assert.equal(triggered.provider, 'web_fallback');
});
