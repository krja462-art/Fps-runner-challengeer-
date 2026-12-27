import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, ChevronRight, ChevronsUp, Coins, Shield, Sparkles, X } from 'lucide-react';
import { soundEngine } from '../game/audio';
import { triggerLevelUpHaptic } from '../game/haptics';
import { resolveDifficultyForLevel } from '../game/economy';
import { resolveRewardForLevel, type LevelUpRewardItem } from '../game/levelRewards';
import { AvatarFrameSvg } from './AvatarFrameArt';
import type { HapticIntensity } from '../game/types';

const SEEN_RUNNER_LEVEL_KEY = 'rgm_seen_runner_level_v1';

function readSeenRunnerLevel(): number | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(SEEN_RUNNER_LEVEL_KEY);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed >= 1 ? Math.floor(parsed) : null;
  } catch {
    return null;
  }
}

function writeSeenRunnerLevel(level: number): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(SEEN_RUNNER_LEVEL_KEY, String(Math.max(1, Math.floor(level))));
  } catch {
    // Ignore restricted WebView storage errors
  }
}

interface LevelUpCelebrationState {
  fromLevel: number;
  toLevel: number;
  tierIndex: number;
  difficultyLabel: string;
  difficultyTagline: string;
  totalDistanceKm: number;
  reward: LevelUpRewardItem;
}

interface LobbyLevelUpOverlayProps {
  runnerLevel: number;
  totalDistanceKm: number;
  hapticsEnabled?: boolean;
  hapticIntensity?: HapticIntensity;
  onActiveChange?: (active: boolean) => void;
  onEquipLevelReward?: (kind: 'avatar' | 'frame', id: string) => void;
}

/**
 * Full-Screen Professional Lobby Career Level-Up Celebration Takeover.
 * Unveils each level's unique rotating reward (Exclusive Level-Up Avatar NOT in Shop,
 * Exclusive Level-Up Avatar Frame NOT in Shop, or Escalating Coin Vault Bonus)
 * with tailored metallic gleam effects, live artwork previews, and layered Web Audio SFX.
 */
export function LobbyLevelUpOverlay({
  runnerLevel,
  totalDistanceKm,
  hapticsEnabled = true,
  hapticIntensity = 'medium',
  onActiveChange,
  onEquipLevelReward,
}: LobbyLevelUpOverlayProps) {
  const [celebration, setCelebration] = useState<LevelUpCelebrationState | null>(null);
  const [rewardEquipped, setRewardEquipped] = useState(false);
  const seenLevelRef = useRef<number | null>(null);

  useEffect(() => {
    const safeLevel = Math.max(1, Math.floor(runnerLevel || 1));
    if (seenLevelRef.current === null) {
      const stored = readSeenRunnerLevel();
      if (stored !== null) {
        seenLevelRef.current = stored;
      } else {
        seenLevelRef.current = safeLevel;
        writeSeenRunnerLevel(safeLevel);
        return;
      }
    }

    if (safeLevel > seenLevelRef.current) {
      const fromLevel = seenLevelRef.current;
      seenLevelRef.current = safeLevel;
      writeSeenRunnerLevel(safeLevel);
      const diffCfg = resolveDifficultyForLevel(safeLevel);
      setRewardEquipped(false);
      setCelebration({
        fromLevel,
        toLevel: safeLevel,
        tierIndex: Math.min(6, Math.max(2, safeLevel)),
        difficultyLabel: diffCfg.label,
        difficultyTagline: diffCfg.tagline,
        totalDistanceKm,
        reward: resolveRewardForLevel(safeLevel),
      });
    }
  }, [runnerLevel, totalDistanceKm]);

  // Programmatic preview trigger for QA without adding any visible debug controls
  useEffect(() => {
    const onPreview = (ev: Event) => {
      const custom = ev as CustomEvent<{ level?: number }>;
      const requestedLv =
        typeof custom.detail?.level === 'number' && Number.isFinite(custom.detail.level)
          ? Math.max(2, Math.floor(custom.detail.level))
          : Math.max(2, runnerLevel + 1);
      const diffCfg = resolveDifficultyForLevel(requestedLv);
      setRewardEquipped(false);
      setCelebration({
        fromLevel: Math.max(1, requestedLv - 1),
        toLevel: requestedLv,
        tierIndex: Math.min(6, Math.max(2, requestedLv)),
        difficultyLabel: diffCfg.label,
        difficultyTagline: diffCfg.tagline,
        totalDistanceKm,
        reward: resolveRewardForLevel(requestedLv),
      });
    };
    window.addEventListener('rgm:lobby-levelup-preview', onPreview);
    return () => window.removeEventListener('rgm:lobby-levelup-preview', onPreview);
  }, [runnerLevel, totalDistanceKm]);

  useEffect(() => {
    onActiveChange?.(Boolean(celebration));
  }, [celebration, onActiveChange]);

  useEffect(() => {
    if (!celebration) return;
    soundEngine.unlock();
    soundEngine.playLevelUpFanfare(celebration.tierIndex);

    const timers: number[] = [];
    if (celebration.reward.kind === 'coins') {
      // Cascading golden coin chimes matching the Coin Vault burst
      timers.push(window.setTimeout(() => soundEngine.playCoin(3), 180));
      timers.push(window.setTimeout(() => soundEngine.playCoin(5), 310));
      timers.push(window.setTimeout(() => soundEngine.playCoin(7), 440));
    } else {
      // Metallic emblem stamp + glittering crystalline bell triad for exclusive Avatar / Frame unlocks
      const audioRarity =
        celebration.reward.rarity === 'mythic'
          ? 'mythic'
          : celebration.reward.rarity === 'legendary'
            ? 'platinum'
            : celebration.reward.rarity === 'epic'
              ? 'gold'
              : celebration.reward.rarity === 'rare'
                ? 'silver'
                : 'bronze';
      timers.push(
        window.setTimeout(
          () => soundEngine.playBadgeEarn(audioRarity),
          240,
        ),
      );
    }

    if (hapticsEnabled && hapticIntensity !== 'off') {
      triggerLevelUpHaptic(
        {
          kind: 'level',
          tierIndex: celebration.tierIndex,
          accentTheme: celebration.reward.kind === 'coins' ? 'gold' : 'cyan',
        },
        { enabled: hapticsEnabled, intensity: hapticIntensity },
      );
    }

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [celebration, hapticsEnabled, hapticIntensity]);

  const handleClose = useCallback(() => {
    setCelebration(null);
  }, []);

  const handleEquip = useCallback(() => {
    if (!celebration || rewardEquipped) return;
    const { reward } = celebration;
    const audioRarity =
      reward.rarity === 'mythic'
        ? 'mythic'
        : reward.rarity === 'legendary'
          ? 'platinum'
          : reward.rarity === 'epic'
            ? 'gold'
            : reward.rarity === 'rare'
              ? 'silver'
              : 'bronze';
    if (reward.kind === 'avatar' && reward.avatar) {
      soundEngine.playBadgeEarn(audioRarity);
      onEquipLevelReward?.('avatar', reward.avatar.id);
      setRewardEquipped(true);
    } else if (reward.kind === 'frame' && reward.frame) {
      soundEngine.playBadgeEarn(audioRarity);
      onEquipLevelReward?.('frame', reward.frame.id);
      setRewardEquipped(true);
    }
  }, [celebration, onEquipLevelReward, rewardEquipped]);

  if (!celebration) return null;

  const { reward } = celebration;
  const accent = reward.accentHex;
  const rarityLabel = reward.rarity.toUpperCase();
  const canEquip =
    (reward.kind === 'avatar' && Boolean(reward.avatar)) ||
    (reward.kind === 'frame' && Boolean(reward.frame));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Level Up! Reached Level ${celebration.toLevel}`}
      data-testid="lobby-levelup-overlay"
      className="ach-backdrop-fade fixed inset-0 z-[62] w-screen h-[100dvh] flex flex-col items-center justify-center px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.75rem,env(safe-area-inset-bottom))] overflow-hidden"
      style={{
        background: `radial-gradient(circle at 50% 34%, ${accent}44, rgba(6,182,212,0.14) 38%, rgba(4,9,21,0.96) 72%)`,
      }}
    >
      {/* Top-right touch-safe close button */}
      <button
        type="button"
        aria-label="Close Level Up Celebration"
        data-testid="lobby-levelup-close-btn"
        onClick={handleClose}
        className="absolute top-[max(1.1rem,env(safe-area-inset-top))] right-4 sm:right-6 z-20 w-11 h-11 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-white/20 flex items-center justify-center text-slate-200 hover:text-white cursor-pointer transition-colors"
      >
        <X className="w-5 h-5" />
      </button>

      {/* Rotating rarity-tinted energy rays */}
      <div
        aria-hidden="true"
        className="daily-claim-rays pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[150vmax] h-[150vmax] opacity-30"
        style={{
          background: `conic-gradient(from 0deg, ${accent}78, transparent 16%, rgba(34,211,238,0.34), transparent 34%, ${accent}78, transparent 52%, rgba(34,211,238,0.34), transparent 72%, ${accent}78, transparent 90%)`,
        }}
      />

      {/* Center heroic promotion & exclusive reward stage */}
      <div className="ach-fullscreen-pop relative z-10 w-full max-w-md flex flex-col items-center text-center">
        <div
          className="flex items-center justify-center gap-2 text-xs font-black uppercase tracking-[0.28em]"
          style={{ color: accent }}
        >
          <ChevronsUp className="w-4 h-4 shrink-0" />
          <span>Runner Level {celebration.toLevel} Unlocked</span>
        </div>

        <h2 className="mt-1.5 text-3xl sm:text-4xl font-black italic uppercase tracking-wide leading-tight bg-gradient-to-b from-white via-yellow-100 to-amber-300 bg-clip-text text-transparent drop-shadow-[0_4px_20px_rgba(0,0,0,0.85)]">
          LVL {celebration.fromLevel} → LVL {celebration.toLevel}
        </h2>

        {/* Exclusive Level Reward Showcase Card */}
        <div
          data-testid={`levelup-reward-${reward.kind}`}
          className="relative overflow-hidden mt-5 w-full rounded-2xl bg-[#071124]/92 border px-5 py-5 flex flex-col items-center shadow-[0_24px_60px_rgba(0,0,0,0.72)]"
          style={{ borderColor: `${accent}66` }}
        >
          {/* Metallic sheen sweep */}
          <span
            aria-hidden="true"
            className="rgm-badge-gleam pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/18 to-transparent"
          />

          <div
            className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.24em]"
            style={{ color: accent }}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>
              {rarityLabel} ·{' '}
              {reward.kind === 'avatar'
                ? 'Level-Exclusive Avatar'
                : reward.kind === 'frame'
                  ? 'Level-Exclusive Frame'
                  : 'Level Coin Vault'}
            </span>
          </div>

          {/* Visual artwork preview per reward kind */}
          <div className="relative mt-4 mb-3 flex items-center justify-center">
            <div
              aria-hidden="true"
              className="ach-ring-expand pointer-events-none absolute w-36 h-36 rounded-full border-2"
              style={{ borderColor: `${accent}b0` }}
            />
            {reward.kind === 'avatar' && reward.avatar && (
              <div
                className="relative w-32 h-32 sm:w-36 sm:h-36 rounded-2xl overflow-hidden border-2 shadow-[0_0_38px_rgba(0,0,0,0.8)]"
                style={{ borderColor: accent, boxShadow: `0 0 36px ${accent}55` }}
              >
                <img
                  src={reward.avatar.imageUrl}
                  alt={reward.avatar.name}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            {reward.kind === 'frame' && reward.frame && (
              <div className="relative w-32 h-32 sm:w-36 sm:h-36 flex items-center justify-center">
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-slate-900/90 border border-white/10 flex flex-col items-center justify-center text-white">
                  <Shield className="w-9 h-9" style={{ color: accent }} />
                  <span className="mt-1 text-[10px] font-black tracking-[0.2em] text-slate-300">
                    LVL {celebration.toLevel}
                  </span>
                </div>
                <div className="pointer-events-none absolute inset-0">
                  <AvatarFrameSvg frame={reward.frame} className="w-full h-full" />
                </div>
              </div>
            )}

            {reward.kind === 'coins' && (
              <div
                className="relative w-32 h-32 sm:w-36 sm:h-36 rounded-full bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-600 border-4 border-amber-100/80 flex flex-col items-center justify-center shadow-[0_0_48px_rgba(250,204,21,0.58)]"
              >
                <Coins className="w-10 h-10 text-slate-950" />
                <span className="mt-0.5 text-2xl font-black italic tracking-tight text-slate-950 tabular-nums leading-none">
                  +{reward.coinAmount?.toLocaleString()}
                </span>
              </div>
            )}
          </div>

          <h3 className="text-xl sm:text-2xl font-black uppercase tracking-wide text-white">
            {reward.title}
          </h3>
          <p className="mt-1 text-xs font-semibold text-slate-300">
            {reward.subtitle}
          </p>
        </div>

        <p className="mt-3 text-xs font-semibold text-slate-300 tabular-nums">
          {celebration.difficultyLabel} Pace · {celebration.totalDistanceKm.toLocaleString()} km Career Distance
        </p>

        {/* Action buttons: Equip Now (for exclusive Avatar/Frame) + Continue */}
        <div className="mt-5 w-full max-w-xs flex flex-col gap-2.5">
          {canEquip && onEquipLevelReward && (
            <button
              type="button"
              data-testid="lobby-levelup-equip-btn"
              onClick={handleEquip}
              disabled={rewardEquipped}
              className={`w-full py-3 px-6 rounded-xl font-black text-xs uppercase tracking-[0.18em] flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-[0.98] ${
                rewardEquipped
                  ? 'bg-emerald-500/20 border border-emerald-400/60 text-emerald-200 cursor-default'
                  : 'bg-cyan-500/18 hover:bg-cyan-500/30 border border-cyan-300/60 text-cyan-100'
              }`}
            >
              {rewardEquipped ? (
                <>
                  <Check className="w-4 h-4 shrink-0" />
                  <span>Equipped on Profile</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>Equip Now</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            data-testid="lobby-levelup-continue-btn"
            onClick={handleClose}
            className="relative overflow-hidden w-full py-3.5 px-6 rounded-xl bg-gradient-to-b from-amber-300 via-yellow-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-slate-950 font-black text-sm uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition-transform active:scale-[0.98] shadow-[0_12px_36px_rgba(250,204,21,0.42)] whitespace-nowrap"
          >
            <span
              aria-hidden="true"
              className="levelup-sheen-sweep pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/45 to-transparent"
            />
            <span>Continue to Lobby</span>
            <ChevronRight className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </div>
    </div>
  );
}
