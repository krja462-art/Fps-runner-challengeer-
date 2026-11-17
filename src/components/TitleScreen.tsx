import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  CloudRain,
  Gauge,
  Hand,
  MessageSquare,
  Pencil,
  Settings,
  ShoppingBag,
  Sparkles,
  SunMoon,
  Swords,
  Trophy,
  UserCheck,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { DailyLeaderboardRow, LobbyChatMessage } from '../game/community';
import {
  DIFFICULTY_CONFIGS,
  getDifficultyConfig,
  getTrailConfig,
  MAX_PLAYER_NAME_LENGTH,
  sanitizePhotoUrl,
  TIME_OF_DAY_OPTIONS,
  WEATHER_OPTIONS,
} from '../game/economy';
import type {
  AvatarSource,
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
import { DailyLeaderboardModal, LobbyChatPanel } from './LobbyCommunityDrawer';

interface TitleScreenProps {
  save: PersistentSaveData;
  authUser: User | null;
  chatMessages: LobbyChatMessage[];
  chatError: string | null;
  sendingChat: boolean;
  leaderboardEntries: DailyLeaderboardRow[];
  onSignIn: () => void;
  onSignOut: () => void;
  onStart: () => void;
  onOpenShop: () => void;
  onToggleMute: () => void;
  onSelectDifficulty: (difficulty: DifficultyId) => void;
  onSelectWeather: (weather: WeatherMode) => void;
  onSelectTimeOfDay: (timeOfDay: TimeOfDayMode) => void;
  onSelectHandStyle: (handStyle: HandStyle) => void;
  onUpdateProfile: (
    playerName: string,
    avatarStyle: AvatarStyle,
    avatarSource?: AvatarSource,
  ) => void;
  onSendChatMessage: (text: string) => Promise<void> | void;
}

type ActivePanel = 'profile' | 'skins' | 'settings' | 'leaderboard' | 'chat' | null;

export function TitleScreen({
  save,
  authUser,
  chatMessages,
  chatError,
  sendingChat,
  leaderboardEntries,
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
  onSendChatMessage,
}: TitleScreenProps) {
  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const [draftName, setDraftName] = useState(save.playerName);
  const [draftAvatar, setDraftAvatar] = useState<AvatarStyle>(save.avatarStyle);
  const [draftSource, setDraftSource] = useState<AvatarSource>(save.avatarSource);
  const [seenMsgCount, setSeenMsgCount] = useState(chatMessages.length);

  const googlePhotoUrl = sanitizePhotoUrl(save.photoUrl || authUser?.photoURL);
  const displayAvatarPhoto = save.avatarSource === 'google' ? googlePhotoUrl : '';

  const trail = getTrailConfig(save.equippedTrail);
  const diffConfig = getDifficultyConfig(save.difficulty);
  const runnerLevel =
    1 +
    (save.magnetLevel - 1) +
    (save.multiplierLevel - 1) +
    (save.hoverboardLevel - 1) +
    Math.floor(save.bestDistance / 350);

  const unreadChatCount =
    activePanel === 'chat' ? 0 : Math.max(0, chatMessages.length - seenMsgCount);

  useEffect(() => {
    if (activePanel === 'chat') {
      setSeenMsgCount(chatMessages.length);
    }
  }, [activePanel, chatMessages.length]);

  useEffect(() => {
    setDraftName(save.playerName);
    setDraftAvatar(save.avatarStyle);
    setDraftSource(save.avatarSource);
  }, [save.playerName, save.avatarStyle, save.avatarSource]);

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
      setDraftSource(save.avatarSource);
    }
    setActivePanel((prev) => (prev === panel ? null : panel));
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile(draftName, draftAvatar, draftSource);
    setActivePanel(null);
  };

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between px-2.5 pt-2.5 pb-2.5 sm:px-6 sm:pt-5 sm:pb-5">
      {/* Top Bar + Floating Hero Lockup */}
      <div className="flex flex-col items-center w-full">
        <div className="w-full flex items-start justify-between gap-2">
          {/* Top-Left: Compact Player Profile Card (Google Avatar + Nickname + Level + Today Distance) */}
          <button
            type="button"
            data-testid="player-profile-btn"
            aria-label={`Edit Player Profile (${save.playerName})`}
            onClick={(e) => {
              e.currentTarget.blur();
              togglePanel('profile');
            }}
            className="pointer-events-auto flex items-center gap-2 sm:gap-2.5 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-xl bg-[#070d1c]/90 border border-cyan-400/45 hover:border-cyan-300 shadow-[0_6px_20px_rgba(0,0,0,0.65)] transition-colors text-left cursor-pointer group min-w-0"
          >
            <PlayerAvatarSvg
              className="w-9 h-9 sm:w-11 sm:h-11 shrink-0"
              avatarStyle={save.avatarStyle}
              photoUrl={displayAvatarPhoto}
            />
            <div className="flex flex-col leading-tight pr-0.5 min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  data-testid="player-nickname"
                  className="text-xs sm:text-sm font-black tracking-wider uppercase text-white max-w-[115px] sm:max-w-[165px] truncate"
                >
                  {save.playerName}
                </span>
                <Pencil className="w-3 h-3 text-cyan-300 opacity-75 group-hover:opacity-100 shrink-0" />
              </div>
              <span className="text-[10px] sm:text-xs font-extrabold tracking-wide text-cyan-300 tabular-nums whitespace-nowrap">
                LVL {runnerLevel} · BEST{' '}
                <span data-testid="high-score" className="text-amber-300">
                  {save.highScore.toLocaleString()}
                </span>
              </span>
            </div>
          </button>

          {/* Top-Right: Coin Wallet, Settings Gear & Audio Mute */}
          <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenShop();
              }}
              aria-label="Open Coin Shop"
              className="flex items-center gap-1.5 sm:gap-2 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl bg-[#070d1c]/90 border border-amber-400/45 hover:border-amber-300 shadow-[0_6px_20px_rgba(0,0,0,0.65)] transition-colors cursor-pointer"
            >
              <CoinSvgIcon className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
              <span
                className="text-xs sm:text-base font-black text-amber-300 tabular-nums"
                data-testid="wallet-coins"
              >
                {save.coins.toLocaleString()}
              </span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                togglePanel('settings');
              }}
              aria-label="Open Settings"
              className={`flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl border shadow-[0_6px_20px_rgba(0,0,0,0.65)] transition-colors cursor-pointer ${
                activePanel === 'settings'
                  ? 'bg-[#0c233a]/95 border-cyan-300 text-cyan-200'
                  : 'bg-[#070d1c]/90 border-slate-500/45 hover:border-cyan-400 text-slate-100'
              }`}
            >
              <Settings className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-300" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              aria-label={save.muted ? 'Unmute Audio' : 'Mute Audio'}
              className="flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#070d1c]/90 border border-slate-500/45 hover:border-cyan-400 text-slate-100 shadow-[0_6px_20px_rgba(0,0,0,0.65)] transition-colors cursor-pointer"
            >
              {save.muted ? (
                <VolumeX className="w-4 h-4 sm:w-5 sm:h-5 text-rose-400" />
              ) : (
                <Volume2 className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-400" />
              )}
            </button>
          </div>
        </div>

        {/* Upper-Center Hero Lockup + Compact 4v4 Squad Mode Pill */}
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
            className="pointer-events-auto mt-1 flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#070d1c]/88 border border-cyan-400/45 hover:border-amber-300 text-[10px] sm:text-xs font-extrabold uppercase tracking-wider shadow-[0_6px_18px_rgba(0,0,0,0.65)] transition-colors cursor-pointer"
          >
            <Swords className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
            <span className="text-slate-200">4V4 SQUAD ARENA</span>
            <span className="text-slate-500" aria-hidden="true">
              ·
            </span>
            <span className="text-amber-300 tabular-nums">
              {save.matchesWon}W / {save.matchesPlayed}M
            </span>
          </button>
        </div>
      </div>

      {/* Center Viewport Open for Live 3D Glass City, Cars, R15 Bikes & Avatar; Active Panels Float Cleanly */}
      <div className="flex-1 relative flex items-end justify-center pb-2.5 sm:pb-3">
        {activePanel === 'chat' && (
          <LobbyChatPanel
            messages={chatMessages}
            save={save}
            authUser={authUser}
            chatError={chatError}
            sending={sendingChat}
            onSendMessage={onSendChatMessage}
            onSignIn={onSignIn}
            onClose={() => setActivePanel(null)}
          />
        )}

        {activePanel === 'leaderboard' && (
          <DailyLeaderboardModal
            entries={leaderboardEntries}
            todayDateKey={save.todayDateKey}
            authUser={authUser}
            onSignIn={onSignIn}
            onClose={() => setActivePanel(null)}
          />
        )}

        {(activePanel === 'profile' || activePanel === 'skins' || activePanel === 'settings') && (
          <div
            role="dialog"
            aria-label={
              activePanel === 'profile'
                ? 'Player Profile & Nickname'
                : activePanel === 'skins'
                  ? 'Upgrades & Skins'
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
                    Upgrades &amp; Runner Skins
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
                  <div
                    className={`grid gap-2 ${
                      googlePhotoUrl ? 'grid-cols-3' : 'grid-cols-2'
                    }`}
                  >
                    {googlePhotoUrl && (
                      <button
                        type="button"
                        data-testid="avatar-google"
                        onClick={() => setDraftSource('google')}
                        className={`flex flex-col sm:flex-row items-center gap-2 p-2 rounded-xl border transition-colors cursor-pointer ${
                          draftSource === 'google'
                            ? 'bg-cyan-500/20 border-cyan-400 text-white'
                            : 'bg-[#0b1328] border-slate-700 text-slate-400 hover:border-slate-500 hover:text-slate-200'
                        }`}
                      >
                        <PlayerAvatarSvg
                          className="w-10 h-10 shrink-0"
                          avatarStyle={draftAvatar}
                          photoUrl={googlePhotoUrl}
                        />
                        <span className="text-[10px] sm:text-xs font-extrabold uppercase tracking-wide text-center sm:text-left">
                          Google Avatar
                        </span>
                      </button>
                    )}

                    {(
                      [
                        { id: 'human', label: 'Pro Runner' },
                        { id: 'robot', label: 'Cyber Helmet' },
                      ] as const
                    ).map((opt) => {
                      const active = draftSource === 'preset' && draftAvatar === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          data-testid={`avatar-${opt.id}`}
                          onClick={() => {
                            setDraftSource('preset');
                            setDraftAvatar(opt.id);
                          }}
                          className={`flex flex-col sm:flex-row items-center gap-2 p-2 rounded-xl border transition-colors cursor-pointer ${
                            active
                              ? 'bg-cyan-500/20 border-cyan-400 text-white'
                              : 'bg-[#0b1328] border-slate-700 text-slate-400 hover:border-slate-500 hover:text-slate-200'
                          }`}
                        >
                          <img
                            src={AVATAR_PORTRAITS[opt.id]}
                            alt={opt.label}
                            referrerPolicy="no-referrer"
                            className="w-10 h-10 rounded-lg object-cover object-top border border-slate-600/70 shrink-0"
                          />
                          <span className="text-[10px] sm:text-xs font-extrabold uppercase tracking-wide text-center sm:text-left">
                            {opt.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-center">
                  <div className="px-2.5 py-1.5 rounded-lg bg-[#0b1328] border border-slate-700/70">
                    <span className="text-[9px] font-bold uppercase text-slate-400 block">
                      Today Distance
                    </span>
                    <span className="text-xs font-black text-cyan-300 tabular-nums">
                      {save.todayDistance.toLocaleString()} m
                    </span>
                  </div>
                  <div className="px-2.5 py-1.5 rounded-lg bg-[#0b1328] border border-slate-700/70">
                    <span className="text-[9px] font-bold uppercase text-slate-400 block">
                      Best Distance
                    </span>
                    <span className="text-xs font-black text-amber-300 tabular-nums">
                      {save.bestDistance.toLocaleString()} m
                    </span>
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
                    Upgrades &amp; Trails
                  </button>
                </div>
              </div>
            )}

            {activePanel === 'settings' && (
              <div className="flex flex-col gap-2.5">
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

      {/* Bottom 3-Column Dock Matching Reference Image (Zero King of Sector / Daily Rewards / Missions) */}
      <div className="w-full max-w-5xl mx-auto grid grid-cols-[1fr_auto_1fr] items-end gap-1.5 sm:gap-5">
        {/* Bottom-Left Stacked Buttons */}
        <div className="pointer-events-auto flex flex-col gap-1.5 sm:gap-2 max-w-[148px] sm:max-w-[196px] justify-self-start w-full">
          <button
            type="button"
            data-testid="skins-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              togglePanel('skins');
            }}
            className={`px-2 py-2 sm:px-4 sm:py-2.5 rounded-xl border text-center font-black uppercase tracking-wide leading-tight shadow-[0_6px_18px_rgba(0,0,0,0.72)] transition-colors cursor-pointer ${
              activePanel === 'skins'
                ? 'bg-[#0c233a]/95 border-cyan-300 text-cyan-200'
                : 'bg-[#070d1c]/90 border-cyan-400/40 hover:border-cyan-300 text-white'
            }`}
          >
            <span className="block text-[9px] sm:text-[11px] text-white">UPGRADES /</span>
            <span className="block text-[11px] sm:text-xs text-cyan-300">SKINS</span>
          </button>

          <button
            type="button"
            data-testid="inventory-shop-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              setActivePanel(null);
              onOpenShop();
            }}
            className="px-2 py-2 sm:px-4 sm:py-2.5 rounded-xl bg-[#070d1c]/90 border border-amber-400/45 hover:border-amber-300 text-amber-300 font-black uppercase tracking-wide text-[10px] sm:text-xs shadow-[0_6px_18px_rgba(0,0,0,0.72)] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span className="truncate">INVENTORY / SHOP</span>
          </button>

          <button
            type="button"
            data-testid="settings-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              togglePanel('settings');
            }}
            className={`px-2 py-2 sm:px-4 sm:py-2 rounded-xl border font-black uppercase tracking-wider text-[10px] sm:text-xs shadow-[0_6px_18px_rgba(0,0,0,0.72)] flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activePanel === 'settings'
                ? 'bg-[#0c233a]/95 border-cyan-300 text-cyan-200'
                : 'bg-[#070d1c]/90 border-cyan-400/40 hover:border-cyan-300 text-slate-200'
            }`}
          >
            <Settings className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
            <span>SETTINGS</span>
          </button>
        </div>

        {/* Center Hero START MATCH / PLAY Button */}
        <button
          type="button"
          data-start="true"
          onClick={(e) => {
            e.currentTarget.blur();
            onStart();
          }}
          className="pointer-events-auto px-4 py-3 sm:px-9 sm:py-4 rounded-2xl bg-[#072b42]/94 hover:bg-[#093856] active:scale-[0.98] border-2 border-amber-300 shadow-[0_0_26px_rgba(250,204,21,0.45),0_8px_24px_rgba(0,0,0,0.75)] flex flex-col items-center justify-center leading-none transition-transform cursor-pointer"
        >
          <span className="text-[11px] sm:text-sm font-black tracking-wider uppercase text-cyan-300 whitespace-nowrap">
            START MATCH
          </span>
          <span className="mt-0.5 text-lg sm:text-2xl font-black tracking-widest uppercase text-amber-300">
            PLAY
          </span>
        </button>

        {/* Bottom-Right Stacked Buttons: CHAT TOGGLE, 4V4 SQUAD, LEADERBOARD */}
        <div className="pointer-events-auto flex flex-col gap-1.5 sm:gap-2 max-w-[148px] sm:max-w-[196px] justify-self-end w-full">
          <button
            type="button"
            data-testid="chat-toggle-btn"
            aria-pressed={activePanel === 'chat'}
            onClick={(e) => {
              e.currentTarget.blur();
              togglePanel('chat');
            }}
            className={`relative px-2 py-2 sm:px-4 sm:py-2.5 rounded-xl border font-black uppercase tracking-wider text-[10px] sm:text-xs shadow-[0_6px_18px_rgba(0,0,0,0.72)] flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activePanel === 'chat'
                ? 'bg-[#0e2d48]/96 border-cyan-300 text-white shadow-[0_0_18px_rgba(34,211,238,0.35)]'
                : 'bg-[#070d1c]/90 border-cyan-400/45 hover:border-cyan-300 text-cyan-200'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
            <span>CHAT</span>
            <span
              className={`px-1 py-0.5 rounded text-[8px] sm:text-[9px] font-black ${
                activePanel === 'chat'
                  ? 'bg-cyan-400 text-slate-950'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              {activePanel === 'chat' ? 'ON' : unreadChatCount > 0 ? unreadChatCount : 'OFF'}
            </span>
          </button>

          <button
            type="button"
            data-testid="squad-lobby-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              setActivePanel(null);
              onStart();
            }}
            className="px-2 py-2 sm:px-4 sm:py-2.5 rounded-xl bg-[#070d1c]/90 border border-cyan-400/40 hover:border-cyan-300 text-white font-black uppercase tracking-wide leading-tight shadow-[0_6px_18px_rgba(0,0,0,0.72)] flex items-center justify-center gap-1.5 text-[10px] sm:text-xs transition-colors cursor-pointer"
          >
            <Users className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
            <span className="truncate">4V4 SQUAD</span>
          </button>

          <button
            type="button"
            data-testid="leaderboard-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              togglePanel('leaderboard');
            }}
            className={`px-2 py-2 sm:px-4 sm:py-2 rounded-xl border font-black uppercase tracking-wider text-[10px] sm:text-xs shadow-[0_6px_18px_rgba(0,0,0,0.72)] flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activePanel === 'leaderboard'
                ? 'bg-[#2a1f07]/95 border-amber-300 text-amber-200'
                : 'bg-[#070d1c]/90 border-amber-400/45 hover:border-amber-300 text-amber-300'
            }`}
          >
            <Trophy className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span className="truncate">LEADERBOARD</span>
          </button>
        </div>
      </div>
    </div>
  );
}
