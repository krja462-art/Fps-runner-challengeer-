import React, { useState, useEffect } from 'react';
import type { User } from 'firebase/auth';
import {
  Volume2,
  VolumeX,
  ShoppingBag,
  Settings,
  Trophy,
  Hand,
  Gauge,
  SunMoon,
  CloudRain,
  X,
  Sparkles,
  Pencil,
  UserCheck,
  Swords,
} from 'lucide-react';
import {
  DIFFICULTY_CONFIGS,
  getDifficultyConfig,
  getTrailConfig,
  MAX_PLAYER_NAME_LENGTH,
  TIME_OF_DAY_OPTIONS,
  WEATHER_OPTIONS,
} from '../game/economy';
import type {
  AvatarStyle,
  DifficultyId,
  HandStyle,
  PersistentSaveData,
  TimeOfDayMode,
  WeatherMode,
} from '../game/types';
import {
  AVATAR_PORTRAITS,
  CoinSvgIcon,
  GoogleMarkSvg,
  PlayerAvatarSvg,
  TitleLockupSvg,
} from './GameIcons';

interface TitleScreenProps {
  save: PersistentSaveData;
  authUser: User | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onStart: () => void;
  onOpenShop: () => void;
  onToggleMute: () => void;
  onSelectDifficulty: (difficulty: DifficultyId) => void;
  onSelectWeather: (weather: WeatherMode) => void;
  onSelectTimeOfDay: (timeOfDay: TimeOfDayMode) => void;
  onSelectHandStyle: (handStyle: HandStyle) => void;
  onUpdateProfile: (playerName: string, avatarStyle: AvatarStyle) => void;
}

type ActivePanel = 'profile' | 'skins' | 'stats' | 'settings' | null;

export function TitleScreen({
  save,
  authUser,
  onSignIn,
  onSignOut,
  onStart,
  onOpenShop,
  onToggleMute,
  onSelectDifficulty,
  onSelectWeather,
  onSelectTimeOfDay,
  onSelectHandStyle,
  onUpdateProfile,
}: TitleScreenProps) {
  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const [draftName, setDraftName] = useState(save.playerName);
  const [draftAvatar, setDraftAvatar] = useState<AvatarStyle>(save.avatarStyle);

  const trail = getTrailConfig(save.equippedTrail);
  const diffConfig = getDifficultyConfig(save.difficulty);
  const runnerLevel =
    1 +
    (save.magnetLevel - 1) +
    (save.multiplierLevel - 1) +
    (save.hoverboardLevel - 1) +
    Math.floor(save.bestDistance / 350);

  useEffect(() => {
    setDraftName(save.playerName);
    setDraftAvatar(save.avatarStyle);
  }, [save.playerName, save.avatarStyle]);

  useEffect(() => {
    if (!activePanel) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setActivePanel(null);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [activePanel]);

  const togglePanel = (panel: Exclude<ActivePanel, null>) => {
    if (panel === 'profile') {
      setDraftName(save.playerName);
      setDraftAvatar(save.avatarStyle);
    }
    setActivePanel((prev) => (prev === panel ? null : panel));
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile(draftName, draftAvatar);
    setActivePanel(null);
  };

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between px-3 pt-3 pb-3 sm:px-6 sm:pt-5 sm:pb-5">
      {/* Top Bar + Floating Hero Title */}
      <div className="flex flex-col items-center w-full">
        <div className="w-full flex items-start justify-between gap-2">
          {/* Top-Left: Compact Player Profile Badge (Click to Edit Avatar & Nickname) */}
          <button
            type="button"
            data-testid="player-profile-btn"
            aria-label={`Edit Player Profile (${save.playerName})`}
            onClick={(e) => {
              e.currentTarget.blur();
              togglePanel('profile');
            }}
            className="pointer-events-auto flex items-center gap-2.5 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-xl bg-[#070d1c]/88 border border-cyan-400/40 hover:border-cyan-300 shadow-[0_6px_20px_rgba(0,0,0,0.65)] transition-colors text-left cursor-pointer group"
          >
            <PlayerAvatarSvg
              className="w-10 h-10 sm:w-11 sm:h-11 shrink-0"
              avatarStyle={save.avatarStyle}
            />
            <div className="flex flex-col leading-tight pr-1">
              <div className="flex items-center gap-1.5">
                <span
                  data-testid="player-nickname"
                  className="text-xs sm:text-sm font-black tracking-wider uppercase text-white max-w-[130px] sm:max-w-[165px] truncate"
                >
                  {save.playerName}
                </span>
                <Pencil className="w-3 h-3 text-cyan-300 opacity-75 group-hover:opacity-100" />
              </div>
              <span className="text-[11px] sm:text-xs font-extrabold tracking-wide text-cyan-300 tabular-nums">
                LEVEL: {runnerLevel} · BEST{' '}
                <span data-testid="high-score" className="text-amber-300">
                  {save.highScore.toLocaleString()}
                </span>
              </span>
            </div>
          </button>

          {/* Top-Right: Coin Wallet & Quick Mute */}
          <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenShop();
              }}
              aria-label="Open Coin Shop"
              className="flex items-center gap-2 px-3 py-2 sm:px-3.5 sm:py-2 rounded-xl bg-[#070d1c]/88 border border-amber-400/45 hover:border-amber-300 shadow-[0_6px_20px_rgba(0,0,0,0.65)] transition-colors cursor-pointer"
            >
              <CoinSvgIcon className="w-5 h-5" />
              <span
                className="text-sm sm:text-base font-black text-amber-300 tabular-nums"
                data-testid="wallet-coins"
              >
                {save.coins.toLocaleString()}
              </span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              aria-label={save.muted ? 'Unmute Audio' : 'Mute Audio'}
              className="flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#070d1c]/88 border border-slate-500/45 hover:border-cyan-400 text-slate-100 shadow-[0_6px_20px_rgba(0,0,0,0.65)] transition-colors cursor-pointer"
            >
              {save.muted ? (
                <VolumeX className="w-4 h-4 sm:w-5 sm:h-5 text-rose-400" />
              ) : (
                <Volume2 className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-400" />
              )}
            </button>
          </div>
        </div>

        {/* Floating Upper-Center Hero Lockup + Compact 4v4 Squad Mode Pill */}
        <div className="mt-1 sm:mt-2 flex flex-col items-center">
          <div className="pointer-events-none">
            <TitleLockupSvg />
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart();
            }}
            className="pointer-events-auto mt-1 flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#070d1c]/88 border border-cyan-400/45 hover:border-amber-300 text-[11px] sm:text-xs font-extrabold uppercase tracking-wider shadow-[0_6px_18px_rgba(0,0,0,0.65)] transition-colors cursor-pointer"
          >
            <Swords className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
            <span className="text-slate-200">4V4 SQUAD ARENA</span>
            <span className="text-slate-500" aria-hidden="true">
              ·
            </span>
            <span className="text-amber-300 tabular-nums">
              {save.matchesWon} WINS / {save.matchesPlayed} MATCHES
            </span>
          </button>
        </div>
      </div>

      {/* Center Viewport Intentionally Left 100% Open for Live 3D City, Cars, Coins & Jogging Hands */}
      <div className="flex-1 relative flex items-end justify-center pb-3">
        {activePanel && (
          <div
            role="dialog"
            aria-label={
              activePanel === 'profile'
                ? 'Player Profile & Nickname'
                : activePanel === 'skins'
                  ? 'Customize Skins'
                  : activePanel === 'stats'
                    ? 'Runner Stats & Controls'
                    : 'Game Settings'
            }
            className="pointer-events-auto w-full max-w-md rounded-2xl bg-[#070d1c]/95 border border-cyan-400/45 p-3.5 sm:p-4 shadow-[0_14px_40px_rgba(0,0,0,0.85)] flex flex-col gap-3"
          >
            <div className="flex items-center justify-between border-b border-slate-700/60 pb-2">
              <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                {activePanel === 'profile' && (
                  <>
                    <UserCheck className="w-4 h-4 text-cyan-400" />
                    Player Profile &amp; Nickname
                  </>
                )}
                {activePanel === 'skins' && (
                  <>
                    <Sparkles className="w-4 h-4 text-cyan-400" />
                    Customize Skins &amp; Hands
                  </>
                )}
                {activePanel === 'stats' && (
                  <>
                    <Trophy className="w-4 h-4 text-amber-400" />
                    Runner Stats &amp; Controls
                  </>
                )}
                {activePanel === 'settings' && (
                  <>
                    <Settings className="w-4 h-4 text-cyan-400" />
                    World &amp; Speed Settings
                  </>
                )}
              </span>
              <button
                type="button"
                aria-label="Close panel"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setActivePanel(null);
                }}
                className="w-7 h-7 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activePanel === 'profile' && (
              <form onSubmit={handleSaveProfile} className="flex flex-col gap-3">
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="player-nickname-input"
                      className="text-[11px] font-bold uppercase tracking-wider text-slate-300"
                    >
                      Player Nickname
                    </label>
                    <span className="text-[10px] font-bold text-slate-400 tabular-nums">
                      {draftName.trim().length}/{MAX_PLAYER_NAME_LENGTH}
                    </span>
                  </div>
                  <input
                    id="player-nickname-input"
                    data-testid="nickname-input"
                    type="text"
                    value={draftName}
                    maxLength={MAX_PLAYER_NAME_LENGTH}
                    placeholder="Enter your nickname"
                    onChange={(e) => setDraftName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0b1328] border border-cyan-400/50 focus:border-amber-300 focus:outline-none text-sm font-extrabold uppercase tracking-wider text-white placeholder:text-slate-500"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                    Select Runner Avatar
                  </span>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(
                      [
                        { id: 'human', label: 'Pro Runner' },
                        { id: 'robot', label: 'Cyber Helmet' },
                      ] as const
                    ).map((opt) => {
                      const active = draftAvatar === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          data-testid={`avatar-${opt.id}`}
                          onClick={() => setDraftAvatar(opt.id)}
                          className={`flex items-center gap-2.5 p-2 rounded-xl border transition-colors cursor-pointer ${
                            active
                              ? 'bg-cyan-500/20 border-cyan-400 text-white'
                              : 'bg-[#0b1328] border-slate-700 text-slate-400 hover:border-slate-500 hover:text-slate-200'
                          }`}
                        >
                          <img
                            src={AVATAR_PORTRAITS[opt.id]}
                            alt={opt.label}
                            referrerPolicy="no-referrer"
                            className="w-11 h-11 rounded-lg object-cover object-top border border-slate-600/70 shrink-0"
                          />
                          <span className="text-xs font-extrabold uppercase tracking-wide text-left">
                            {opt.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="submit"
                  data-testid="save-profile-btn"
                  className="w-full py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black text-xs sm:text-sm uppercase tracking-wider cursor-pointer"
                >
                  Save Profile
                </button>

                <div className="pt-2 border-t border-slate-700/60 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-300 truncate">
                    {authUser ? authUser.email ?? 'Google Account Connected' : 'Guest Mode (Local Save)'}
                  </span>
                  {authUser ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onSignOut();
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-[11px] font-bold uppercase tracking-wide whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Switch to Guest
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onSignIn();
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-cyan-50 text-slate-950 text-[11px] font-black uppercase tracking-wide flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <GoogleMarkSvg className="w-3.5 h-3.5 shrink-0" />
                      <span>Google Login</span>
                    </button>
                  )}
                </div>
              </form>
            )}

            {activePanel === 'skins' && (
              <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Hand className="w-3.5 h-3.5 text-cyan-300" />
                    First-Person Hands Style
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {(['robot', 'human'] as const).map((style) => {
                      const active = save.handStyle === style;
                      return (
                        <button
                          key={style}
                          type="button"
                          data-testid={`hands-${style}`}
                          onClick={(e) => {
                            e.currentTarget.blur();
                            onSelectHandStyle(style);
                          }}
                          className={`px-3 py-2 rounded-lg text-xs font-extrabold uppercase tracking-wide border transition-colors cursor-pointer ${
                            active
                              ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                              : 'bg-[#0b1328] border-slate-700 text-slate-400 hover:text-white hover:border-slate-500'
                          }`}
                        >
                          {style === 'robot' ? 'Cyber Robot' : 'Classic Human'}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#0b1328] border border-slate-700/70">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-sm"
                      style={{ backgroundColor: trail.cssColor }}
                    />
                    <div className="flex flex-col">
                      <span className="text-xs font-extrabold text-white">{trail.name}</span>
                      <span className="text-[10px] text-slate-400">Active Hoverboard Wake</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      setActivePanel(null);
                      onOpenShop();
                    }}
                    className="px-2.5 py-1 rounded-md bg-amber-400/20 border border-amber-400/60 text-amber-200 text-[11px] font-extrabold uppercase cursor-pointer hover:bg-amber-400/30"
                  >
                    More Trails
                  </button>
                </div>
              </div>
            )}

            {activePanel === 'stats' && (
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#0b1328] border border-slate-700/70">
                  <div className="flex items-center gap-2.5">
                    <PlayerAvatarSvg className="w-9 h-9" avatarStyle={save.avatarStyle} />
                    <div className="flex flex-col leading-tight">
                      <span className="text-xs font-black uppercase text-white">
                        {save.playerName}
                      </span>
                      <span className="text-[10px] font-bold uppercase text-cyan-300">
                        Level {runnerLevel}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => togglePanel('profile')}
                    className="px-2.5 py-1 rounded-md bg-cyan-500/15 border border-cyan-400/50 text-cyan-200 text-[11px] font-extrabold uppercase cursor-pointer hover:bg-cyan-500/25"
                  >
                    Edit Name
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="px-3 py-2 rounded-lg bg-[#0b1328] border border-slate-700/70">
                    <div className="text-[10px] font-bold uppercase text-slate-400">High Score</div>
                    <div className="text-base font-black text-amber-300 tabular-nums">
                      {save.highScore.toLocaleString()}
                    </div>
                  </div>
                  <div className="px-3 py-2 rounded-lg bg-[#0b1328] border border-slate-700/70">
                    <div className="text-[10px] font-bold uppercase text-slate-400">Best Distance</div>
                    <div className="text-base font-black text-cyan-300 tabular-nums">
                      {save.bestDistance.toLocaleString()} m
                    </div>
                  </div>
                  <div className="px-3 py-2 rounded-lg bg-[#0b1328] border border-slate-700/70">
                    <div className="text-[10px] font-bold uppercase text-slate-400">Squad Wins</div>
                    <div className="text-base font-black text-emerald-300 tabular-nums">
                      {save.matchesWon.toLocaleString()}
                    </div>
                  </div>
                  <div className="px-3 py-2 rounded-lg bg-[#0b1328] border border-slate-700/70">
                    <div className="text-[10px] font-bold uppercase text-slate-400">Matches</div>
                    <div className="text-base font-black text-white tabular-nums">
                      {save.matchesPlayed.toLocaleString()}
                    </div>
                  </div>
                </div>
                <div className="px-3 py-2 rounded-lg bg-[#0b1328] border border-slate-700/70 text-[11px] text-slate-300 leading-relaxed">
                  <span className="font-extrabold text-cyan-300 uppercase block mb-0.5">Controls</span>
                  Swipe or Arrow Keys / WASD to Move, Jump &amp; Slide · Double-Tap or Space for Hoverboard · P Pause
                </div>
              </div>
            )}

            {activePanel === 'settings' && (
              <div className="flex flex-col gap-2.5">
                {/* Difficulty */}
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <Gauge className="w-3.5 h-3.5 text-cyan-400" />
                      Difficulty
                    </span>
                    <span style={{ color: diffConfig.cssAccent }}>{diffConfig.tagline}</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {DIFFICULTY_CONFIGS.map((cfg) => {
                      const active = save.difficulty === cfg.id;
                      return (
                        <button
                          key={cfg.id}
                          type="button"
                          data-testid={`diff-${cfg.id}`}
                          onClick={(e) => {
                            e.currentTarget.blur();
                            onSelectDifficulty(cfg.id);
                          }}
                          className={`px-2 py-1.5 rounded-md text-xs font-extrabold uppercase tracking-wide border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#0f1b36] text-white'
                              : 'bg-[#0b1328] border-slate-700 text-slate-400 hover:text-slate-200'
                          }`}
                          style={active ? { borderColor: cfg.cssAccent, color: cfg.cssAccent } : undefined}
                        >
                          {cfg.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Sky Cycle */}
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <SunMoon className="w-3.5 h-3.5 text-amber-300" />
                      Sky Cycle
                    </span>
                    <span className="text-amber-200">
                      {save.timeOfDay === 'auto' ? 'Dynamic Sun/Moon' : save.timeOfDay}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {TIME_OF_DAY_OPTIONS.map((t) => {
                      const active = save.timeOfDay === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          data-testid={`tod-${t.id}`}
                          onClick={(e) => {
                            e.currentTarget.blur();
                            onSelectTimeOfDay(t.id);
                          }}
                          className={`px-1.5 py-1.5 rounded-md text-[11px] font-extrabold uppercase border transition-colors cursor-pointer ${
                            active
                              ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                              : 'bg-[#0b1328] border-slate-700 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {t.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Weather */}
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <CloudRain className="w-3.5 h-3.5 text-sky-400" />
                      Weather
                    </span>
                    <span className="text-sky-300">
                      {save.weatherMode === 'auto' ? 'Cycles by District' : `${save.weatherMode} locked`}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                    {WEATHER_OPTIONS.map((w) => {
                      const active = save.weatherMode === w.id;
                      return (
                        <button
                          key={w.id}
                          type="button"
                          data-testid={`weather-${w.id}`}
                          onClick={(e) => {
                            e.currentTarget.blur();
                            onSelectWeather(w.id);
                          }}
                          className={`px-1.5 py-1.5 rounded-md text-[11px] font-extrabold uppercase border transition-colors cursor-pointer ${
                            active
                              ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                              : 'bg-[#0b1328] border-slate-700 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {w.id === 'auto' ? 'Auto' : w.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom 3-Column Dock Matching Reference Layout */}
      <div className="w-full max-w-5xl mx-auto grid grid-cols-[1fr_auto_1fr] items-end gap-2 sm:gap-5">
        {/* Bottom-Left Stacked Buttons */}
        <div className="pointer-events-auto flex flex-col gap-1.5 sm:gap-2 max-w-[148px] sm:max-w-[190px] justify-self-start w-full">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              togglePanel('skins');
            }}
            className={`px-2.5 py-2 sm:px-4 sm:py-2.5 rounded-xl border text-center font-black uppercase tracking-wide leading-tight shadow-[0_6px_18px_rgba(0,0,0,0.7)] transition-colors cursor-pointer ${
              activePanel === 'skins'
                ? 'bg-[#0c233a]/95 border-cyan-300 text-cyan-200'
                : 'bg-[#070d1c]/88 border-cyan-400/35 hover:border-cyan-300 text-white'
            }`}
          >
            <span className="block text-[10px] sm:text-xs text-white">CUSTOMIZE</span>
            <span className="block text-xs sm:text-sm text-cyan-300">SKINS</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              togglePanel('stats');
            }}
            className={`px-2.5 py-2 sm:px-4 sm:py-2.5 rounded-xl border text-center font-black uppercase tracking-wide text-[11px] sm:text-xs shadow-[0_6px_18px_rgba(0,0,0,0.7)] transition-colors cursor-pointer ${
              activePanel === 'stats'
                ? 'bg-[#0c233a]/95 border-cyan-300 text-cyan-200'
                : 'bg-[#070d1c]/88 border-cyan-400/35 hover:border-cyan-300 text-slate-100'
            }`}
          >
            BEST &amp; STATS
          </button>
        </div>

        {/* Center Hero START GAME / PLAY Button (Opens 4v4 Online Team Matching) */}
        <button
          type="button"
          data-start="true"
          onClick={(e) => {
            e.currentTarget.blur();
            onStart();
          }}
          className="pointer-events-auto px-5 py-3 sm:px-10 sm:py-4 rounded-2xl bg-[#072b42]/92 hover:bg-[#093856] active:scale-[0.98] border-2 border-amber-300 shadow-[0_0_26px_rgba(250,204,21,0.45),0_8px_24px_rgba(0,0,0,0.75)] flex flex-col items-center justify-center leading-none transition-transform cursor-pointer"
        >
          <span className="text-xs sm:text-base font-black tracking-wider uppercase text-cyan-300">
            START GAME
          </span>
          <span className="mt-0.5 text-lg sm:text-2xl font-black tracking-widest uppercase text-amber-300">
            PLAY
          </span>
        </button>

        {/* Bottom-Right Stacked Buttons */}
        <div className="pointer-events-auto flex flex-col gap-1.5 sm:gap-2 max-w-[148px] sm:max-w-[190px] justify-self-end w-full">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              setActivePanel(null);
              onOpenShop();
            }}
            className="px-2.5 py-2.5 sm:px-4 sm:py-3 rounded-xl bg-[#070d1c]/88 border border-amber-400/45 hover:border-amber-300 text-amber-300 font-black uppercase tracking-wider text-xs sm:text-sm shadow-[0_6px_18px_rgba(0,0,0,0.7)] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300" />
            <span>SHOP</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              togglePanel('settings');
            }}
            className={`px-2.5 py-2 sm:px-4 sm:py-2.5 rounded-xl border font-black uppercase tracking-wider text-[11px] sm:text-xs shadow-[0_6px_18px_rgba(0,0,0,0.7)] flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activePanel === 'settings'
                ? 'bg-[#0c233a]/95 border-cyan-300 text-cyan-200'
                : 'bg-[#070d1c]/88 border-cyan-400/35 hover:border-cyan-300 text-cyan-300'
            }`}
          >
            <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>SETTINGS</span>
          </button>
        </div>
      </div>
    </div>
  );
}
