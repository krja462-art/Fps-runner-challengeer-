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
  Trophy,
  UserCheck,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { computeRunnerLevel } from '../game/squadMatch';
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
  onReturnToLogin?: () => void;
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
  onReturnToLogin,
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
  const [bgFailed, setBgFailed] = useState(false);

  const googlePhotoUrl = sanitizePhotoUrl(save.photoUrl || authUser?.photoURL);
  const displayAvatarPhoto = save.avatarSource === 'google' ? googlePhotoUrl : '';

  const trail = getTrailConfig(save.equippedTrail);
  const diffConfig = getDifficultyConfig(save.difficulty);
  const runnerLevel = computeRunnerLevel(
    save.magnetLevel,
    save.multiplierLevel,
    save.hoverboardLevel,
    save.bestDistance,
  );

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
    <div
      data-testid="home-lobby-screen"
      className="fixed inset-0 z-20 flex flex-col justify-between px-2.5 pt-2.5 pb-2.5 sm:px-6 sm:pt-5 sm:pb-5 overflow-hidden bg-[#060b18]"
    >
      {/* Full-Screen Home Lobby Background Artwork (Gemini Corner Watermark Seamlessly Masked) */}
      {!bgFailed && (
        <div
          aria-hidden="true"
          data-testid="home-bg-layer"
          className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#060b18] flex items-center justify-center"
        >
          {/* Ambient full-bleed edge extension for widescreen desktop viewports */}
          <img
            src="/assets/aistudio/Gemini_Generated_Image_argaqdargaqdarga_764fcfeb.png"
            alt=""
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-35 scale-110 select-none pointer-events-none"
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse at 50% 42%, rgba(6,11,24,0.18) 0%, rgba(6,11,24,0.72) 72%, rgba(4,8,18,0.92) 100%)',
            }}
          />

          {/* Crisp centered RGM Neon Street Artwork */}
          <div
            style={{
              width: 'min(100vw, calc(100vh * 1536 / 2752))',
              aspectRatio: '1536 / 2752',
            }}
            className="relative max-w-full max-h-full flex items-center justify-center sm:[mask-image:linear-gradient(to_right,transparent_0%,black_7%,black_93%,transparent_100%)] sm:[-webkit-mask-image:linear-gradient(to_right,transparent_0%,black_7%,black_93%,transparent_100%)]"
          >
            <img
              src="/assets/aistudio/Gemini_Generated_Image_argaqdargaqdarga_764fcfeb.png"
              alt="RGM Runner Ground Mobile Neon City Street"
              referrerPolicy="no-referrer"
              onError={() => setBgFailed(true)}
              className="w-full h-full object-cover select-none pointer-events-none"
            />
            {/* Seamless bottom-right mask covering the Gemini sparkle watermark inside the hero frame */}
            <div
              className="absolute bottom-0 right-0 w-[26%] h-[14%] pointer-events-none"
              style={{
                background:
                  'radial-gradient(ellipse at 86% 84%, #060b18 52%, rgba(6,11,24,0.94) 76%, transparent 100%)',
              }}
            />
          </div>

          {/* Seamless bottom-right corner veil + soft bottom dock contrast gradient */}
          <div
            className="absolute bottom-0 right-0 w-36 h-28 pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse at 88% 88%, #050914 55%, rgba(5,9,20,0.92) 78%, transparent 100%)',
            }}
          />
          <div
            className="absolute inset-x-0 bottom-0 h-[34%] pointer-events-none"
            style={{
              background:
                'linear-gradient(to top, rgba(4,8,18,0.82) 0%, rgba(4,8,18,0.42) 55%, transparent 100%)',
            }}
          />
          <div
            className="absolute inset-x-0 top-0 h-[18%] pointer-events-none"
            style={{
              background:
                'linear-gradient(to bottom, rgba(4,8,18,0.68) 0%, rgba(4,8,18,0.22) 60%, transparent 100%)',
            }}
          />
        </div>
      )}

      {/* Top Bar + Fallback Hero Lockup */}
      <div className="relative z-10 flex flex-col items-center w-full">
        <div className="w-full flex items-start justify-between gap-2">
          {/* Top-Left: White-Transparent Player Profile Card */}
          <button
            type="button"
            data-testid="player-profile-btn"
            aria-label={`Edit Player Profile (${save.playerName})`}
            onClick={(e) => {
              e.currentTarget.blur();
              togglePanel('profile');
            }}
            className="pointer-events-auto flex items-center gap-2 sm:gap-2.5 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/40 hover:border-white/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_8px_24px_rgba(0,0,0,0.45)] transition-colors text-left cursor-pointer group min-w-0"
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
                  className="text-xs sm:text-sm font-black tracking-wider uppercase text-white [text-shadow:0_1px_4px_rgba(0,0,0,0.85)] max-w-[115px] sm:max-w-[165px] truncate"
                >
                  {save.playerName}
                </span>
                <Pencil className="w-3 h-3 text-white/85 opacity-80 group-hover:opacity-100 shrink-0" />
              </div>
              <span className="text-[10px] sm:text-xs font-extrabold tracking-wide text-white/90 [text-shadow:0_1px_3px_rgba(0,0,0,0.85)] tabular-nums whitespace-nowrap">
                LVL {runnerLevel} · BEST{' '}
                <span data-testid="high-score" className="text-amber-200">
                  {save.highScore.toLocaleString()}
                </span>
              </span>
            </div>
          </button>

          {/* Top-Right: White-Transparent Coin Wallet, Settings Gear & Audio Mute */}
          <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenShop();
              }}
              aria-label="Open Coin Shop"
              className="flex items-center gap-1.5 sm:gap-2 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/40 hover:border-white/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_8px_24px_rgba(0,0,0,0.45)] transition-colors cursor-pointer"
            >
              <CoinSvgIcon className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
              <span
                className="text-xs sm:text-base font-black text-white [text-shadow:0_1px_4px_rgba(0,0,0,0.85)] tabular-nums"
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
              className={`flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl border shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_8px_24px_rgba(0,0,0,0.45)] transition-colors cursor-pointer ${
                activePanel === 'settings'
                  ? 'bg-white/30 border-white text-white'
                  : 'bg-white/15 hover:bg-white/25 border-white/40 hover:border-white/75 text-white'
              }`}
            >
              <Settings className="w-4 h-4 sm:w-5 sm:h-5 text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.75)]" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              aria-label={save.muted ? 'Unmute Audio' : 'Mute Audio'}
              className="flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/15 hover:bg-white/25 border border-white/40 hover:border-white/75 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_8px_24px_rgba(0,0,0,0.45)] transition-colors cursor-pointer"
            >
              {save.muted ? (
                <VolumeX className="w-4 h-4 sm:w-5 sm:h-5 text-rose-300 drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]" />
              ) : (
                <Volume2 className="w-4 h-4 sm:w-5 sm:h-5 text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]" />
              )}
            </button>
          </div>
        </div>

        {/* Render SVG Title Lockup only if the RGM background image fails to load */}
        {bgFailed && (
          <div className="mt-1 sm:mt-2 flex flex-col items-center">
            <div className="pointer-events-none">
              <TitleLockupSvg />
            </div>
          </div>
        )}
      </div>

      {/* Center Viewport Open for RGM Neon Street Background; Active Panels Float Cleanly */}
      <div className="relative z-10 flex-1 flex items-end justify-center pb-2.5 sm:pb-3 pointer-events-none">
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

                <div className="pt-2 border-t border-slate-700/60 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-300 truncate max-w-[180px]">
                    {authUser ? authUser.email ?? 'Google Account Connected' : 'Guest Mode (Local Save)'}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {authUser ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.currentTarget.blur();
                          onSignOut();
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-[11px] font-bold uppercase tracking-wide whitespace-nowrap cursor-pointer"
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
                        className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-cyan-50 text-slate-950 text-[11px] font-black uppercase tracking-wide flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <GoogleMarkSvg className="w-3.5 h-3.5 shrink-0" />
                        <span>Google Login</span>
                      </button>
                    )}
                    {onReturnToLogin && (
                      <button
                        type="button"
                        data-testid="logout-to-login-btn"
                        onClick={(e) => {
                          e.currentTarget.blur();
                          setActivePanel(null);
                          onReturnToLogin();
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-950/80 hover:bg-rose-900 border border-rose-500/45 text-rose-200 text-[11px] font-bold uppercase tracking-wide whitespace-nowrap cursor-pointer"
                      >
                        Login Page
                      </button>
                    )}
                  </div>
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

      {/* Bottom 3-Column White-Transparent Glass Dock Floating Above Background */}
      <div className="relative z-10 w-full max-w-5xl mx-auto grid grid-cols-[1fr_auto_1fr] items-end gap-1.5 sm:gap-5">
        {/* Bottom-Left Stacked White-Transparent Buttons */}
        <div className="pointer-events-auto flex flex-col gap-1.5 sm:gap-2 max-w-[148px] sm:max-w-[196px] justify-self-start w-full">
          <button
            type="button"
            data-testid="skins-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              togglePanel('skins');
            }}
            className={`px-2 py-2 sm:px-4 sm:py-2.5 rounded-xl border text-center font-black uppercase tracking-wide leading-tight shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_8px_22px_rgba(0,0,0,0.48)] transition-colors cursor-pointer ${
              activePanel === 'skins'
                ? 'bg-white/30 border-white text-white'
                : 'bg-white/15 hover:bg-white/25 border-white/40 hover:border-white/75 text-white'
            }`}
          >
            <span className="block text-[9px] sm:text-[11px] text-white/90 [text-shadow:0_1px_4px_rgba(0,0,0,0.85)]">
              UPGRADES /
            </span>
            <span className="block text-[11px] sm:text-xs text-white [text-shadow:0_1px_4px_rgba(0,0,0,0.85)]">
              SKINS
            </span>
          </button>

          <button
            type="button"
            data-testid="inventory-shop-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              setActivePanel(null);
              onOpenShop();
            }}
            className="px-2 py-2 sm:px-4 sm:py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/40 hover:border-white/75 text-white font-black uppercase tracking-wide text-[10px] sm:text-xs [text-shadow:0_1px_4px_rgba(0,0,0,0.85)] shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_8px_22px_rgba(0,0,0,0.48)] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)] shrink-0" />
            <span className="truncate">INVENTORY / SHOP</span>
          </button>

          <button
            type="button"
            data-testid="settings-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              togglePanel('settings');
            }}
            className={`px-2 py-2 sm:px-4 sm:py-2 rounded-xl border font-black uppercase tracking-wider text-[10px] sm:text-xs [text-shadow:0_1px_4px_rgba(0,0,0,0.85)] shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_8px_22px_rgba(0,0,0,0.48)] flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activePanel === 'settings'
                ? 'bg-white/30 border-white text-white'
                : 'bg-white/15 hover:bg-white/25 border-white/40 hover:border-white/75 text-white'
            }`}
          >
            <Settings className="w-3.5 h-3.5 text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)] shrink-0" />
            <span>SETTINGS</span>
          </button>
        </div>

        {/* Center Hero Professional Metallic Yellow START MATCH / PLAY Button */}
        <button
          type="button"
          data-start="true"
          onClick={(e) => {
            e.currentTarget.blur();
            onStart();
          }}
          className="pointer-events-auto px-5 py-3 sm:px-10 sm:py-4 rounded-2xl bg-gradient-to-b from-[#ffe566] via-[#facc15] to-[#eab308] hover:from-[#fef08a] hover:via-[#fde047] hover:to-[#f59e0b] active:scale-[0.98] border-2 border-[#fef9c3] shadow-[inset_0_2px_0_rgba(255,255,255,0.85),inset_0_-3px_0_rgba(161,98,7,0.55),0_0_28px_rgba(250,204,21,0.55),0_10px_28px_rgba(0,0,0,0.62)] flex flex-col items-center justify-center leading-none transition-all cursor-pointer"
        >
          <span className="text-[10px] sm:text-xs font-black tracking-[0.18em] uppercase text-amber-950/90 whitespace-nowrap">
            START 1V1 MATCH
          </span>
          <span className="mt-1 text-xl sm:text-2xl font-black tracking-[0.16em] uppercase text-slate-950 drop-shadow-[0_1px_0_rgba(255,255,255,0.55)]">
            PLAY
          </span>
        </button>

        {/* Bottom-Right Stacked White-Transparent Buttons: CHAT TOGGLE, LEADERBOARD */}
        <div className="pointer-events-auto flex flex-col gap-1.5 sm:gap-2 max-w-[148px] sm:max-w-[196px] justify-self-end w-full">
          <button
            type="button"
            data-testid="chat-toggle-btn"
            aria-pressed={activePanel === 'chat'}
            onClick={(e) => {
              e.currentTarget.blur();
              togglePanel('chat');
            }}
            className={`relative px-2 py-2 sm:px-4 sm:py-2.5 rounded-xl border font-black uppercase tracking-wider text-[10px] sm:text-xs [text-shadow:0_1px_4px_rgba(0,0,0,0.85)] shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_8px_22px_rgba(0,0,0,0.48)] flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activePanel === 'chat'
                ? 'bg-white/30 border-white text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_0_20px_rgba(255,255,255,0.28)]'
                : 'bg-white/15 hover:bg-white/25 border-white/40 hover:border-white/75 text-white'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5 text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)] shrink-0" />
            <span>CHAT</span>
            <span
              className={`px-1 py-0.5 rounded text-[8px] sm:text-[9px] font-black [text-shadow:none] ${
                activePanel === 'chat'
                  ? 'bg-white text-slate-950'
                  : 'bg-white/20 text-white border border-white/30'
              }`}
            >
              {activePanel === 'chat' ? 'ON' : unreadChatCount > 0 ? unreadChatCount : 'OFF'}
            </span>
          </button>

          <button
            type="button"
            data-testid="leaderboard-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              togglePanel('leaderboard');
            }}
            className={`px-2 py-2 sm:px-4 sm:py-2 rounded-xl border font-black uppercase tracking-wider text-[10px] sm:text-xs [text-shadow:0_1px_4px_rgba(0,0,0,0.85)] shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_8px_22px_rgba(0,0,0,0.48)] flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activePanel === 'leaderboard'
                ? 'bg-white/30 border-white text-white'
                : 'bg-white/15 hover:bg-white/25 border-white/40 hover:border-white/75 text-white'
            }`}
          >
            <Trophy className="w-3.5 h-3.5 text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)] shrink-0" />
            <span className="truncate">LEADERBOARD</span>
          </button>
        </div>
      </div>
    </div>
  );
}
