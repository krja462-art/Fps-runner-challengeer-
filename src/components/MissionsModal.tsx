import React, { useId, useMemo, useState } from 'react';
import {
  ArrowUpCircle,
  Check,
  Footprints,
  Target,
  Trophy,
  X,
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

function DailyMissionGlyph({
  mission,
  className = 'w-6 h-6',
}: {
  mission: Pick<DailyMission, 'id' | 'metric'>;
  className?: string;
}) {
  const uid = `dm_${useId().replace(/[:]/g, '_')}`;
  if (mission.metric === 'coins') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <defs>
          <radialGradient id={`${uid}_rim`} cx="35%" cy="24%" r="76%">
            <stop offset="0%" stopColor="#fef9c3" />
            <stop offset="50%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#78350f" />
          </radialGradient>
          <linearGradient id={`${uid}_core`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fde047" />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>
        </defs>
        <circle cx="18" cy="18" r="14.8" fill={`url(#${uid}_rim)`} stroke="#fef9c3" strokeWidth="1.2" />
        <circle cx="18" cy="18" r="10.4" fill={`url(#${uid}_core)`} stroke="#78350f" strokeWidth="1" />
        <circle cx="18" cy="18" r="8.2" fill="none" stroke="#fef08a" strokeOpacity="0.45" strokeWidth="0.8" />
        <path d="M18 10.6l2.1 4.4 4.8.7-3.5 3.4.8 4.8-4.2-2.3-4.2 2.3.8-4.8-3.5-3.4 4.8-.7z" fill="#fffbeb" opacity="0.96" />
      </svg>
    );
  }
  if (mission.metric === 'jumps') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <defs>
          <linearGradient id={`${uid}_jump`} x1="0" y1="1" x2="0.8" y2="0">
            <stop offset="0%" stopColor="#047857" />
            <stop offset="55%" stopColor="#34d399" />
            <stop offset="100%" stopColor="#ecfdf5" />
          </linearGradient>
          <linearGradient id={`${uid}_pad`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
        </defs>
        <rect x="6" y="24.5" width="24" height="4.8" rx="2" fill={`url(#${uid}_pad)`} stroke="#94a3b8" strokeWidth="1" />
        <path d="M18 5.2l8.5 9.2H21v6.8h-6v-6.8H9.5L18 5.2z" fill={`url(#${uid}_jump)`} stroke="#ecfdf5" strokeWidth="1.1" strokeLinejoin="round" />
        <path d="M9.5 21.5c2.6-1.4 14.4-1.4 17 0" fill="none" stroke="#6ee7b7" strokeWidth="1.5" strokeLinecap="round" opacity="0.85" />
      </svg>
    );
  }
  if (mission.id.includes('4000')) {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <defs>
          <linearGradient id={`${uid}_route`} x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#0369a1" />
            <stop offset="55%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#e0f2fe" />
          </linearGradient>
        </defs>
        <path d="M6.5 28.5l8.5-17 6 9.5 8.5-13.5" fill="none" stroke={`url(#${uid}_route)`} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="6.5" cy="28.5" r="3" fill="#0ea5e9" stroke="#e0f2fe" strokeWidth="1.2" />
        <circle cx="15" cy="11.5" r="1.9" fill="#bae6fd" />
        <polygon points="29.5,3.8 31.2,7.2 34.8,7.7 32.1,10.2 32.8,13.8 29.5,12 26.2,13.8 26.9,10.2 24.2,7.7 27.8,7.2" fill="#fde047" stroke="#fef9c3" strokeWidth="0.6" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}_run`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f0f9ff" />
          <stop offset="48%" stopColor="#22d3ee" />
          <stop offset="100%" stopColor="#0369a1" />
        </linearGradient>
      </defs>
      <circle cx="23" cy="8.2" r="3.2" fill={`url(#${uid}_run)`} stroke="#e0f2fe" strokeWidth="0.8" />
      <path d="M12.5 16.2l5.5-3 4.5 3.6 4.5-1.5M18 13.2l-2.8 7.3 5.8 3.1-1 6.4M15.2 20.5L9.5 24.8l-1 4.2" fill="none" stroke={`url(#${uid}_run)`} strokeWidth="2.9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4.5 16.5h4.2M3.5 20.8h5" stroke="#67e8f9" strokeWidth="1.6" strokeLinecap="round" opacity="0.78" />
    </svg>
  );
}

export function renderDailyMissionIcon(mission: Pick<DailyMission, 'id' | 'metric'>, className = 'w-6 h-6') {
  return <DailyMissionGlyph mission={mission} className={className} />;
}

export function getDailyMissionWellClass(metric: DailyMission['metric']): string {
  if (metric === 'coins') {
    return 'border-amber-300/40 bg-gradient-to-br from-amber-500/20 via-[#1a1308]/85 to-[#070a12] shadow-[inset_0_1px_0_rgba(254,240,138,0.28)]';
  }
  if (metric === 'jumps') {
    return 'border-emerald-300/40 bg-gradient-to-br from-emerald-500/20 via-[#071813]/85 to-[#070a12] shadow-[inset_0_1px_0_rgba(167,243,208,0.28)]';
  }
  return 'border-cyan-300/40 bg-gradient-to-br from-cyan-500/20 via-[#071625]/85 to-[#070a12] shadow-[inset_0_1px_0_rgba(186,230,253,0.28)]';
}

function AchievementGlyph({
  icon,
  className = 'w-6 h-6',
}: {
  icon: string;
  className?: string;
}) {
  const uid = `ach_${useId().replace(/[:]/g, '_')}`;
  switch (icon) {
    case 'coins':
      return <CoinSvgIcon className={className} />;
    case 'speed':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}_spd`} x1="0" y1="1" x2="1" y2="0">
              <stop offset="0%" stopColor="#22d3ee" />
              <stop offset="60%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#f43f5e" />
            </linearGradient>
          </defs>
          <path d="M6.5 25a12.5 12.5 0 1 1 23 0" fill="none" stroke={`url(#${uid}_spd)`} strokeWidth="3.6" strokeLinecap="round" />
          <path d="M18 21l7.2-7.2" stroke="#fef9c3" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="18" cy="21" r="2.8" fill="#f8fafc" stroke="#0f172a" strokeWidth="1" />
          <path d="M11 26.5h14" stroke="#94a3b8" strokeOpacity="0.55" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'bolt':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}_blt`} x1="0" y1="0" x2="0.8" y2="1">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="52%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#c2410c" />
            </linearGradient>
          </defs>
          <path d="M21 3L8 20h8l-2 13 14-18h-8l1-12z" fill={`url(#${uid}_blt)`} stroke="#fef9c3" strokeWidth="1.1" strokeLinejoin="round" />
          <path d="M19.5 8.5L12.5 18h4.5" fill="none" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'flame':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}_flm`} x1="0.5" y1="1" x2="0.5" y2="0">
              <stop offset="0%" stopColor="#be123c" />
              <stop offset="54%" stopColor="#f97316" />
              <stop offset="100%" stopColor="#fef08a" />
            </linearGradient>
          </defs>
          <path d="M18 3c3 6 9 9.5 9 16.5A9 9 0 0 1 9 19.5c0-3.2 1.8-6.4 4.2-8.2-.2 2.4 1.2 4 2.8 4.4C15 11.5 16 7 18 3z" fill={`url(#${uid}_flm)`} stroke="#fef3c7" strokeWidth="1" strokeLinejoin="round" />
          <path d="M18 16c1.8 2.8 4 4.5 4 7.5a4 4 0 0 1-8 0c0-3 2.2-4.7 4-7.5z" fill="#fef9c3" />
        </svg>
      );
    case 'shield':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}_shd`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#e0f2fe" />
              <stop offset="48%" stopColor="#0284c7" />
              <stop offset="100%" stopColor="#0c4a6e" />
            </linearGradient>
          </defs>
          <path d="M18 3.8l12 4.6v8.9C30 24.5 24.7 29.8 18 32 11.3 29.8 6 24.5 6 17.3V8.4L18 3.8z" fill={`url(#${uid}_shd)`} stroke="#e0f2fe" strokeWidth="1.3" strokeLinejoin="round" />
          <polyline points="12.5,18 16.2,21.8 23.8,13.8" fill="none" stroke="#f0f9ff" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'crown':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}_crn`} x1="0" y1="0" x2="0.8" y2="1">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#92400e" />
            </linearGradient>
          </defs>
          <path d="M5 25.5L4 11l8 6 6-10 6 10 8-6-1 14.5H5z" fill={`url(#${uid}_crn)`} stroke="#fef9c3" strokeWidth="1.1" strokeLinejoin="round" />
          <rect x="6" y="25.5" width="24" height="3.6" rx="1.6" fill="#fde047" stroke="#b45309" strokeWidth="0.7" />
          <circle cx="18" cy="19" r="2.2" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="0.6" />
        </svg>
      );
    case 'trophy':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}_trp`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="50%" stopColor="#eab308" />
              <stop offset="100%" stopColor="#854d0e" />
            </linearGradient>
          </defs>
          <path d="M10 6h16v8a8 8 0 0 1-16 0V6z" fill={`url(#${uid}_trp)`} stroke="#fef9c3" strokeWidth="1.2" />
          <path d="M10 9H6.5a3 3 0 0 0 3.5 5M26 9h3.5a3 3 0 0 1-3.5 5" fill="none" stroke="#fde047" strokeWidth="2" strokeLinecap="round" />
          <rect x="15.5" y="22" width="5" height="5" fill="#eab308" />
          <rect x="11" y="27" width="14" height="3.5" rx="1.5" fill="#fef08a" />
        </svg>
      );
    case 'compass':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}_cmp`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#e0f2fe" />
              <stop offset="52%" stopColor="#22d3ee" />
              <stop offset="100%" stopColor="#0369a1" />
            </linearGradient>
          </defs>
          <circle cx="18" cy="18" r="13.5" fill="#07192b" stroke={`url(#${uid}_cmp)`} strokeWidth="2" />
          <circle cx="18" cy="18" r="9.5" fill="none" stroke="#38bdf8" strokeOpacity="0.35" strokeWidth="0.9" strokeDasharray="2 2" />
          <polygon points="18,8 21.8,18 18,28 14.2,18" fill={`url(#${uid}_cmp)`} stroke="#e0f2fe" strokeWidth="0.9" strokeLinejoin="round" />
          <polygon points="18,8 21.8,18 18,18" fill="#fef9c3" opacity="0.92" />
          <circle cx="18" cy="18" r="2" fill="#060b14" stroke="#e0f2fe" strokeWidth="0.9" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}_med`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#92400e" />
            </linearGradient>
          </defs>
          <polygon points="13,22 11,32 18,28.5 25,32 23,22" fill="#0284c7" stroke="#bae6fd" strokeWidth="0.8" strokeLinejoin="round" />
          <circle cx="18" cy="15" r="9.8" fill={`url(#${uid}_med)`} stroke="#fef9c3" strokeWidth="1.2" />
          <circle cx="18" cy="15" r="6.8" fill="#1e1407" stroke="#fde047" strokeWidth="0.8" />
          <path d="M18 10.6l1.3 2.8 3 .4-2.2 2.1.5 3-2.6-1.4-2.6 1.4.5-3-2.2-2.1 3-.4z" fill="#fef08a" />
        </svg>
      );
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
      <div className="relative w-full h-full sm:max-w-4xl sm:h-[88vh] sm:rounded-2xl bg-[#060b14]/92 backdrop-blur-md border-0 sm:border sm:border-white/[0.12] shadow-[0_24px_64px_rgba(0,0,0,0.88)] flex flex-col overflow-hidden">
        {/* Top Specular Hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none hidden sm:block absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/45 to-transparent"
        />

        {/* Top Claim Confirmation Toast */}
        {claimToast && (
          <div
            data-testid="missions-toast"
            className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 z-30 overflow-hidden flex items-center gap-2 px-4 py-2 rounded-xl bg-[#061816]/96 backdrop-blur-md border border-emerald-400/40 text-emerald-100 text-xs font-black uppercase tracking-wider whitespace-nowrap shadow-[0_14px_32px_rgba(0,0,0,0.78)]"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-emerald-300/75 to-transparent"
            />
            <Check className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
            <span>{claimToast}</span>
          </div>
        )}

        {/* Header */}
        <header className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-white/[0.09] bg-[#040811]/90 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/12 border border-cyan-400/40 flex items-center justify-center shrink-0">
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
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#080f1d] border border-amber-400/35 text-amber-300 font-black text-sm tabular-nums whitespace-nowrap">
              <CoinSvgIcon className="w-4 h-4 shrink-0" />
              <span>{save.coins.toLocaleString()}</span>
            </div>
            <button
              type="button"
              data-testid="missions-close-btn"
              onClick={onClose}
              aria-label="Close missions"
              className="w-9 h-9 rounded-xl bg-white/[0.05] hover:bg-white/[0.11] border border-white/[0.12] text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Clean 2-Tab Navigation: Daily Missions | Achievements */}
        <div className="px-4 sm:px-5 py-2.5 border-b border-white/[0.08] bg-[#060c18]/90 shrink-0">
          <div
            role="tablist"
            aria-label="Mission categories"
            className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#04070f] border border-white/[0.09]"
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
                              className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${
                                ACHIEVEMENT_WELL_STYLES[ach.rarity]
                              }`}
                            >
                              <AchievementGlyph icon={ach.icon} className="w-6 h-6" />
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
