import React, { useMemo, useState } from 'react';
import {
  ArrowUpCircle,
  Award,
  Check,
  Compass,
  Crown,
  Flame,
  Footprints,
  Gauge,
  Route,
  Shield,
  Target,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import {
  computeDailyMissions,
  computeRunnerAchievements,
  type AchievementRarity,
  type DailyMission,
} from '../game/economy';
import type { PersistentSaveData } from '../game/types';
import { CoinSvgIcon } from './GameIcons';
import { LobbyPageBackdrop } from './LobbyBackdrop';

interface MissionsModalProps {
  save: PersistentSaveData;
  onClaimDailyMission: (missionId: string) => { claimed: boolean; rewardCoins: number };
  onClaimAchievement: (achievementId: string) => { claimed: boolean; rewardCoins: number };
  onClose: () => void;
}

type MissionsTab = 'daily' | 'achievements';
type AchievementFilterTab = 'all' | 'claimable' | 'unlocked' | 'locked';

const ACHIEVEMENT_RARITY_STYLES: Record<AchievementRarity, string> = {
  bronze: 'text-orange-300',
  silver: 'text-slate-300',
  gold: 'text-amber-300',
  platinum: 'text-cyan-300',
  mythic: 'text-emerald-300',
};

const ACHIEVEMENT_WELL_STYLES: Record<AchievementRarity, string> = {
  bronze: 'border-orange-400/40 bg-orange-500/12 text-orange-300',
  silver: 'border-slate-300/35 bg-slate-400/10 text-slate-200',
  gold: 'border-amber-400/45 bg-amber-500/14 text-amber-300',
  platinum: 'border-cyan-400/45 bg-cyan-500/14 text-cyan-300',
  mythic: 'border-emerald-400/50 bg-emerald-500/14 text-emerald-300',
};

export function renderDailyMissionIcon(mission: Pick<DailyMission, 'id' | 'metric'>, className = 'w-5 h-5') {
  if (mission.metric === 'coins') {
    return <CoinSvgIcon className={className} />;
  }
  if (mission.metric === 'jumps') {
    return <ArrowUpCircle className={`${className} text-emerald-300`} />;
  }
  if (mission.id.includes('4000')) {
    return <Route className={`${className} text-sky-300`} />;
  }
  return <Footprints className={`${className} text-cyan-300`} />;
}

export function getDailyMissionWellClass(metric: DailyMission['metric']): string {
  if (metric === 'coins') return 'border-amber-400/45 bg-amber-500/12';
  if (metric === 'jumps') return 'border-emerald-400/45 bg-emerald-500/12';
  return 'border-cyan-400/45 bg-cyan-500/12';
}

function renderAchievementIcon(icon: string, className = 'w-5 h-5') {
  switch (icon) {
    case 'coins':
      return <CoinSvgIcon className={className} />;
    case 'speed':
      return <Gauge className={className} />;
    case 'bolt':
      return <Zap className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'compass':
      return <Compass className={className} />;
    case 'crown':
      return <Crown className={className} />;
    case 'trophy':
      return <Trophy className={className} />;
    default:
      return <Award className={className} />;
  }
}

export function MissionsModal({
  save,
  onClaimDailyMission,
  onClaimAchievement,
  onClose,
}: MissionsModalProps) {
  const [activeTab, setActiveTab] = useState<MissionsTab>('daily');
  const [achievementFilter, setAchievementFilter] = useState<AchievementFilterTab>('all');
  const [claimToast, setClaimToast] = useState<string | null>(null);

  const triggerToast = (msg: string) => {
    setClaimToast(msg);
    window.setTimeout(() => {
      setClaimToast((cur) => (cur === msg ? null : cur));
    }, 2000);
  };

  const dailyMissions = useMemo(() => computeDailyMissions(save), [save]);
  const achievements = useMemo(() => {
    const list = computeRunnerAchievements(save);
    return [...list].sort((a, b) => {
      const aReady = a.unlocked && !a.claimed ? 2 : !a.unlocked ? 1 : 0;
      const bReady = b.unlocked && !b.claimed ? 2 : !b.unlocked ? 1 : 0;
      if (bReady !== aReady) return bReady - aReady;
      return b.current / Math.max(1, b.target) - a.current / Math.max(1, a.target);
    });
  }, [save]);

  const dailyClaimableCount = useMemo(
    () => dailyMissions.filter((m) => m.completed && !m.claimed).length,
    [dailyMissions],
  );

  const achievementCounts = useMemo(() => {
    let claimable = 0;
    let unlocked = 0;
    let locked = 0;
    for (const a of achievements) {
      if (a.unlocked) {
        unlocked += 1;
        if (!a.claimed) claimable += 1;
      } else {
        locked += 1;
      }
    }
    return { all: achievements.length, claimable, unlocked, locked };
  }, [achievements]);

  const filteredAchievements = useMemo(() => {
    if (achievementFilter === 'claimable') {
      return achievements.filter((a) => a.unlocked && !a.claimed);
    }
    if (achievementFilter === 'unlocked') {
      return achievements.filter((a) => a.unlocked);
    }
    if (achievementFilter === 'locked') {
      return achievements.filter((a) => !a.unlocked);
    }
    return achievements;
  }, [achievementFilter, achievements]);

  const handleClaimMissionClick = (missionId: string, title: string) => {
    const res = onClaimDailyMission(missionId);
    if (res.claimed) {
      triggerToast(`Claimed +${res.rewardCoins.toLocaleString()} Coins · ${title}`);
    }
  };

  const handleClaimAchievementClick = (achievementId: string, title: string) => {
    const res = onClaimAchievement(achievementId);
    if (res.claimed) {
      triggerToast(`Claimed +${res.rewardCoins.toLocaleString()} Coins · ${title}`);
    }
  };

  return (
    <div
      data-testid="missions-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 bg-[#030712]/90 backdrop-blur-md"
    >
      <LobbyPageBackdrop />
      <div className="relative w-full h-full sm:max-w-4xl sm:h-[88vh] sm:rounded-2xl bg-[#070d19]/96 border-0 sm:border sm:border-white/14 shadow-[0_24px_64px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden">
        {/* Top Claim Confirmation Toast */}
        {claimToast && (
          <div
            data-testid="missions-toast"
            className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 z-30 px-4 py-2 rounded-xl bg-emerald-950/95 border border-emerald-400/70 text-emerald-200 text-xs font-extrabold whitespace-nowrap shadow-xl"
          >
            {claimToast}
          </div>
        )}

        {/* Header */}
        <header className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-white/10 bg-[#050914] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/14 border border-cyan-400/45 flex items-center justify-center shrink-0">
              <Target className="w-5 h-5 text-cyan-300" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-black tracking-wide text-white leading-tight truncate">
                Missions
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                Daily Goals &amp; Career Badges
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/90 border border-amber-400/40 text-amber-300 font-black text-sm tabular-nums whitespace-nowrap">
              <CoinSvgIcon className="w-4 h-4 shrink-0" />
              <span>{save.coins.toLocaleString()}</span>
            </div>
            <button
              type="button"
              data-testid="missions-close-btn"
              onClick={onClose}
              aria-label="Close missions"
              className="w-9 h-9 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/14 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Clean 2-Tab Navigation: Daily Missions | Achievements */}
        <div className="px-4 sm:px-5 py-2.5 border-b border-white/10 bg-[#080f1e] shrink-0">
          <div
            role="tablist"
            aria-label="Mission categories"
            className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#050914] border border-white/10"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'daily'}
              data-testid="missions-tab-daily"
              onClick={() => setActiveTab('daily')}
              className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'daily'
                  ? 'bg-cyan-500/18 text-white border border-cyan-400/55'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              <Target className="w-4 h-4 shrink-0" />
              <span>Daily Missions</span>
              {dailyClaimableCount > 0 ? (
                <span className="px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[10px] font-black leading-none tabular-nums">
                  {dailyClaimableCount}
                </span>
              ) : (
                <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                  ({dailyMissions.length})
                </span>
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'achievements'}
              data-testid="missions-tab-achievements"
              onClick={() => setActiveTab('achievements')}
              className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'achievements'
                  ? 'bg-cyan-500/18 text-white border border-cyan-400/55'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              <Trophy className="w-4 h-4 shrink-0" />
              <span>Achievements</span>
              {achievementCounts.claimable > 0 ? (
                <span className="px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[10px] font-black leading-none tabular-nums">
                  {achievementCounts.claimable}
                </span>
              ) : (
                <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                  ({achievementCounts.unlocked}/{achievementCounts.all})
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div
          data-testid="missions-panel-content"
          className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-5 py-4 pb-[max(2.5rem,env(safe-area-inset-bottom))] flex flex-col gap-4"
        >
          {/* Career Stats Telemetry Strip */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-white/10 bg-[#050a14]/90 px-3 py-2.5 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-cyan-500/12 border border-cyan-400/35 flex items-center justify-center shrink-0">
                <Footprints className="w-4 h-4 text-cyan-300" />
              </div>
              <div className="min-w-0">
                <div className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">
                  Distance
                </div>
                <div className="text-sm sm:text-base font-black text-cyan-300 tabular-nums truncate">
                  {Math.round(save.totalDistance || 0).toLocaleString()} m
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#050a14]/90 px-3 py-2.5 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-amber-500/12 border border-amber-400/35 flex items-center justify-center shrink-0">
                <CoinSvgIcon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">
                  Coins
                </div>
                <div className="text-sm sm:text-base font-black text-amber-300 tabular-nums truncate">
                  {Math.floor(save.totalCoinsCollected ?? 0).toLocaleString()}
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#050a14]/90 px-3 py-2.5 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/12 border border-emerald-400/35 flex items-center justify-center shrink-0">
                <ArrowUpCircle className="w-4 h-4 text-emerald-300" />
              </div>
              <div className="min-w-0">
                <div className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">
                  Jumps
                </div>
                <div className="text-sm sm:text-base font-black text-emerald-300 tabular-nums truncate">
                  {Math.floor(save.totalObstaclesJumped ?? 0).toLocaleString()}
                </div>
              </div>
            </div>
          </div>

          {activeTab === 'daily' ? (
            <section className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black uppercase tracking-widest text-cyan-300">
                  Daily Goals
                </h3>
                <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                  Resets Daily · {dailyMissions.filter((m) => m.claimed).length}/{dailyMissions.length} Claimed
                </span>
              </div>

              <div className="flex flex-col gap-2.5">
                {dailyMissions.map((m) => {
                  const pct = Math.min(100, Math.round((m.current / Math.max(1, m.target)) * 100));
                  const canClaim = m.completed && !m.claimed;
                  return (
                    <div
                      key={m.id}
                      data-testid={`daily-mission-${m.id}`}
                      className={`rounded-xl border p-3.5 flex items-center gap-3.5 transition-colors ${
                        canClaim
                          ? 'border-amber-400/65 bg-slate-900/95 shadow-[0_0_20px_rgba(251,191,36,0.12)]'
                          : m.claimed
                            ? 'border-emerald-500/30 bg-[#060d18]/85'
                            : 'border-white/10 bg-[#050a14]/90'
                      }`}
                    >
                      {/* Distinct visual goal icon well so player immediately understands the objective */}
                      <div
                        className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${getDailyMissionWellClass(
                          m.metric,
                        )}`}
                      >
                        {renderDailyMissionIcon(m, 'w-5 h-5')}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-black text-white truncate">{m.title}</span>
                          <span className="text-[11px] font-bold text-slate-300 tabular-nums shrink-0">
                            {m.current.toLocaleString()}/{m.target.toLocaleString()} {m.unit}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-400 truncate">{m.subtitle}</p>
                        <div className="mt-2 h-1.5 w-full rounded-full bg-slate-800/95 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              m.claimed
                                ? 'bg-emerald-400'
                                : canClaim
                                  ? 'bg-amber-400'
                                  : m.metric === 'coins'
                                    ? 'bg-amber-400/85'
                                    : m.metric === 'jumps'
                                      ? 'bg-emerald-400/85'
                                      : 'bg-cyan-400'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        data-testid={`claim-mission-${m.id}`}
                        disabled={!canClaim}
                        onClick={() => handleClaimMissionClick(m.id, m.title)}
                        className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition-colors ${
                          m.claimed
                            ? 'bg-emerald-500/18 border border-emerald-400/45 text-emerald-300 cursor-default'
                            : canClaim
                              ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer shadow-[0_4px_14px_rgba(251,191,36,0.28)]'
                              : 'bg-slate-900 border border-white/12 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        {m.claimed ? (
                          <span className="inline-flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" />
                            <span>Claimed</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <CoinSvgIcon className="w-3.5 h-3.5" />
                            <span>+{m.rewardCoins.toLocaleString()}</span>
                          </span>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          ) : (
            <section className="flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-black uppercase tracking-widest text-amber-300">
                    Career Achievements
                  </h3>
                  <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                    {achievementCounts.unlocked}/{achievementCounts.all} Unlocked
                  </span>
                </div>

                <div
                  role="tablist"
                  aria-label="Filter career achievements"
                  data-testid="missions-achievement-filters"
                  className="grid grid-cols-4 sm:inline-flex items-center gap-1 p-0.5 rounded-lg bg-[#050914] border border-white/10 w-full sm:w-auto"
                >
                  {(
                    [
                      { id: 'all' as const, label: 'All', count: achievementCounts.all },
                      {
                        id: 'claimable' as const,
                        label: 'Claim',
                        count: achievementCounts.claimable,
                      },
                      {
                        id: 'unlocked' as const,
                        label: 'Done',
                        count: achievementCounts.unlocked,
                      },
                      { id: 'locked' as const, label: 'Locked', count: achievementCounts.locked },
                    ] as const
                  ).map((f) => {
                    const isActive = achievementFilter === f.id;
                    const highlightClaim = f.id === 'claimable' && f.count > 0;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        data-testid={`missions-ach-filter-${f.id}`}
                        onClick={() => setAchievementFilter(f.id)}
                        className={`px-1.5 sm:px-2.5 py-1.5 sm:py-1 rounded-md text-[10px] sm:text-[11px] font-bold text-center whitespace-nowrap transition-colors cursor-pointer ${
                          isActive
                            ? highlightClaim
                              ? 'bg-amber-400/25 text-amber-200 border border-amber-400/60'
                              : 'bg-cyan-500/22 text-white border border-cyan-400/50'
                            : highlightClaim
                              ? 'text-amber-300 hover:text-amber-200 border border-transparent'
                              : 'text-slate-400 hover:text-slate-200 border border-transparent'
                        }`}
                      >
                        <span>{f.label}</span>
                        <span className="ml-1 tabular-nums opacity-85">({f.count})</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {filteredAchievements.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-[#050a14]/80 px-4 py-7 text-center text-xs font-semibold text-slate-400">
                  {achievementFilter === 'claimable'
                    ? 'No claimable badge rewards right now. Keep running to unlock more!'
                    : achievementFilter === 'unlocked'
                      ? 'No badges unlocked yet. Complete runs to earn your first badge.'
                      : 'Every career badge is unlocked!'}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {filteredAchievements.map((ach) => {
                    const pct = Math.min(100, Math.round((ach.current / Math.max(1, ach.target)) * 100));
                    const canClaim = ach.unlocked && !ach.claimed;
                    return (
                      <div
                        key={ach.id}
                        data-testid={`mission-achievement-${ach.id}`}
                        className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 ${
                          canClaim
                            ? 'border-amber-400/65 bg-slate-900/95'
                            : ach.claimed
                              ? 'border-emerald-500/30 bg-[#060d18]/85'
                              : 'border-white/10 bg-[#050a14]/90'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="flex items-start gap-2.5 min-w-0">
                            {/* Clear category/goal icon on every achievement card */}
                            <div
                              className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${
                                ACHIEVEMENT_WELL_STYLES[ach.rarity]
                              }`}
                            >
                              {renderAchievementIcon(ach.icon, 'w-4 h-4')}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider">
                                <span className={ACHIEVEMENT_RARITY_STYLES[ach.rarity]}>
                                  {ach.rarity}
                                </span>
                                <span className="text-slate-600">·</span>
                                <span className="text-slate-400 tabular-nums">{ach.code}</span>
                              </div>
                              <div className="mt-0.5 text-sm font-black text-white truncate">
                                {ach.title}
                              </div>
                              <p className="mt-0.5 text-[11px] text-slate-400 line-clamp-2">
                                {ach.subtitle}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            data-testid={`claim-achievement-${ach.id}`}
                            disabled={!canClaim}
                            onClick={() => handleClaimAchievementClick(ach.id, ach.title)}
                            className={`shrink-0 px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold whitespace-nowrap transition-colors ${
                              ach.claimed
                                ? 'bg-emerald-500/18 border border-emerald-400/45 text-emerald-300 cursor-default'
                                : canClaim
                                  ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                                  : 'bg-slate-900 border border-white/12 text-slate-400 cursor-not-allowed'
                            }`}
                          >
                            {ach.claimed ? (
                              <span className="inline-flex items-center gap-1">
                                <Check className="w-3 h-3" />
                                <span>Done</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 tabular-nums">
                                <CoinSvgIcon className="w-3 h-3" />
                                <span>+{ach.rewardCoins.toLocaleString()}</span>
                              </span>
                            )}
                          </button>
                        </div>

                        <div>
                          <div className="flex items-center justify-between text-[10px] font-semibold text-slate-400 tabular-nums mb-1">
                            <span>{ach.category}</span>
                            <span>
                              {ach.current.toLocaleString()}/{ach.target.toLocaleString()}
                              {ach.unit ? ` ${ach.unit}` : ''}
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-slate-800/95 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                ach.claimed
                                  ? 'bg-emerald-400'
                                  : canClaim
                                    ? 'bg-amber-400'
                                    : 'bg-cyan-400/80'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
