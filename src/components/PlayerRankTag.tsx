import React from 'react';
import { getPlayerRankTag } from '../game/economy';

interface PlayerRankTagProps {
  level: number;
  compact?: boolean;
  className?: string;
}

/**
 * Displays a crisp, tactical level-based rank tag (Beginner -> Apex Legend)
 * consistently across Lobby, Live Chat, Leaderboard, Friends, Squad, and Results.
 */
export const PlayerRankTag: React.FC<PlayerRankTagProps> = ({
  level,
  compact = false,
  className = '',
}) => {
  const tag = getPlayerRankTag(level);
  return (
    <span
      data-testid="player-rank-tag"
      data-rank-id={tag.id}
      title={`Rank: ${tag.label} (LVL ${Math.max(1, Math.floor(level || 1))})`}
      className={`inline-flex items-center shrink-0 rounded-[4px] border font-black uppercase leading-none whitespace-nowrap shadow-[0_1px_4px_rgba(0,0,0,0.45)] ${
        tag.bgClass
      } ${tag.borderClass} ${tag.textClass} ${
        compact
          ? 'px-1 py-[2px] text-[7px] sm:text-[7.5px] tracking-[0.09em]'
          : 'px-1.5 py-[2.5px] text-[8px] sm:text-[8.5px] tracking-[0.11em]'
      } ${className}`}
    >
      {compact ? tag.shortLabel : tag.label}
    </span>
  );
};
