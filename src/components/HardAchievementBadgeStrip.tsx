import React from 'react';
import {
  computeTopHardBadgesForProfile,
  type ProfileBadgeMetrics,
  type RunnerAchievement,
} from '../game/economy';
import { AchievementBadgeSvg } from './AchievementBadgeSvg';

interface HardAchievementBadgeStripProps {
  metrics: ProfileBadgeMetrics;
  size?: 'xs' | 'sm' | 'md';
  maxBadges?: number;
  className?: string;
}

const SIZE_CLASSES: Record<'xs' | 'sm' | 'md', string> = {
  xs: 'w-4 h-4 sm:w-5 sm:h-5',
  sm: 'w-5 h-5 sm:w-6 sm:h-6',
  md: 'w-6 h-6 sm:w-7 sm:h-7',
};

/**
 * Displays up to 3 hardest achievement badges earned by a runner based on their level & distance.
 * Designed to pair cleanly beside the runner's Avatar Image + Frame on Leaderboard, Chat,
 * Matchmaking, Profile, and Lobby cards without pill clutter.
 */
export function HardAchievementBadgeStrip({
  metrics,
  size = 'sm',
  maxBadges = 3,
  className = '',
}: HardAchievementBadgeStripProps) {
  const badges: RunnerAchievement[] = computeTopHardBadgesForProfile(metrics, maxBadges);
  if (badges.length === 0) return null;

  return (
    <div
      data-testid="hard-achievement-badges"
      className={`inline-flex items-center gap-0.5 shrink-0 ${className}`}
      aria-label={`Top ${badges.length} runner achievement badges`}
    >
      {badges.map((badge) => (
        <span
          key={badge.id}
          title={`${badge.title} (${badge.rarity.toUpperCase()})`}
          className="inline-flex items-center justify-center shrink-0"
        >
          <AchievementBadgeSvg
            id={`strip_${badge.id}_${metrics.level}_${Math.round(metrics.bestDistance ?? 0)}`}
            rarity={badge.rarity}
            icon={badge.icon}
            unlocked={badge.unlocked}
            className={SIZE_CLASSES[size]}
          />
        </span>
      ))}
    </div>
  );
}
