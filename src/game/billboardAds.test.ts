import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBillboardAdPool,
  pickRandomizedBillboardAd,
  resolveLocalizedRegionProfile,
} from './billboardAds';
import type { MatchHistoryItem } from './types';

test('resolveLocalizedRegionProfile resolves India, Japan, Korea, UK, US, and global hubs accurately', () => {
  assert.equal(resolveLocalizedRegionProfile('en-IN', 'Asia/Kolkata').regionCode, 'IN');
  assert.equal(resolveLocalizedRegionProfile('hi-IN', '').regionCode, 'IN');
  assert.equal(resolveLocalizedRegionProfile('ja-JP', 'Asia/Tokyo').regionCode, 'JP');
  assert.equal(resolveLocalizedRegionProfile('ko-KR', 'Asia/Seoul').regionCode, 'KR');
  assert.equal(resolveLocalizedRegionProfile('en-GB', 'Europe/London').regionCode, 'GB');
  assert.equal(resolveLocalizedRegionProfile('en-US', 'America/New_York').regionCode, 'US');
  assert.equal(resolveLocalizedRegionProfile('fr-FR', 'Europe/Paris').regionCode, 'GLOBAL');
});

test('buildBillboardAdPool includes localized cyber promotions and recent match winner highlights', () => {
  const region = resolveLocalizedRegionProfile('en-IN', 'Asia/Kolkata');
  const recentMatches: MatchHistoryItem[] = [
    {
      id: 'm1',
      result: 'WIN',
      score: 18400,
      distance: 1520,
      topSpeedKmh: 182,
      coinsEarned: 95,
      opponentName: 'CYBER-REX',
      timestamp: Date.now(),
    },
    {
      id: 'm2',
      result: 'DEFEAT',
      score: 4200,
      distance: 310,
      topSpeedKmh: 120,
      coinsEarned: 18,
      opponentName: 'BLITZ',
      timestamp: Date.now() - 60000,
    },
  ];

  const pool = buildBillboardAdPool({
    region,
    playerName: 'KARAN',
    recentMatches,
    leaderboard: [{ rank: 1, name: 'ACE-ZERO', distance: 2100 }],
    zoneName: 'SAKURA OVERPASS',
  });

  const promos = pool.filter((a) => a.category === 'cyber_promo');
  const winners = pool.filter((a) => a.category === 'winner_highlight');

  assert.ok(promos.length >= 4, 'should provide multiple localized cyber-themed promotions');
  assert.ok(
    promos.some((p) => p.footerTag.includes('₹C') || p.badge.includes('IN-09')),
    'promos should reflect localized region currency/district tags',
  );
  assert.ok(
    winners.some((w) => w.headline.includes('KARAN') && w.subheadline.includes('CYBER-REX')),
    'recent WIN matches should generate winner highlight ads',
  );
  assert.ok(
    !winners.some((w) => w.subheadline.includes('BLITZ')),
    'DEFEAT matches should not appear as winner highlights',
  );
  assert.ok(
    winners.some((w) => w.headline.includes('ACE-ZERO')),
    'top leaderboard leader should appear as a reigning champion highlight',
  );
});

test('pickRandomizedBillboardAd avoids immediate repeats and respects category preference', () => {
  const pool = buildBillboardAdPool({
    region: resolveLocalizedRegionProfile('en-US', 'America/Los_Angeles'),
    playerName: 'RUNNER',
    recentMatches: [],
    leaderboard: [],
  });

  const firstPromo = pickRandomizedBillboardAd(pool, null, 'cyber_promo', () => 0.1);
  assert.equal(firstPromo.category, 'cyber_promo');

  const secondPromo = pickRandomizedBillboardAd(pool, firstPromo.id, 'cyber_promo', () => 0.1);
  assert.equal(secondPromo.category, 'cyber_promo');
  assert.notEqual(secondPromo.id, firstPromo.id, 'should not repeat the exact same ad back-to-back');

  const winnerAd = pickRandomizedBillboardAd(pool, secondPromo.id, 'winner_highlight', () => 0.4);
  assert.equal(winnerAd.category, 'winner_highlight');
});
