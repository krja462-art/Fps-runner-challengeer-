import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ChevronDown,
  Globe,
  Headphones,
  Loader2,
  LogOut,
  Play,
  ShieldCheck,
  User as UserIcon,
  UserPlus,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { RunnerStatsProfile } from '../firebase/squadMatchService';
import { soundEngine } from '../game/audio';
import { isCrazyGamesHosted } from '../game/crazyGamesService';
import type { CrazyGamesUser } from '../game/crazyAuth';
import { MAX_PLAYER_NAME_LENGTH, sanitizePhotoUrl } from '../game/economy';
import type { AvatarSource, AvatarStyle, PersistentSaveData } from '../game/types';
import { AVATAR_PORTRAITS, GoogleMarkSvg, PlayerAvatarSvg } from './GameIcons';

interface SplashScreenProps {
  save: PersistentSaveData;
  authUser: User | null;
  cgUser?: CrazyGamesUser | null;
  isCrazyGames?: boolean;
  runnerProfile: RunnerStatsProfile | null;
  signingIn: boolean;
  authError: string | null;
  onContinueWithGoogle: () => void;
  onSignInCrazyGames?: () => void;
  onContinueAsGuest: () => void;
  onEnterLobby: () => void;
  onSwitchToGuest: () => void;
  onToggleMute: () => void;
  onUpdateProfile: (
    playerName: string,
    avatarStyle: AvatarStyle,
    avatarSource?: AvatarSource,
  ) => void;
  revealImmediately?: boolean;
}

type LoginModalMode = 'register' | 'help' | 'more' | null;

const LOGIN_COPY = {
  en: {
    guestPlay: 'PLAY NOW',
    register: 'REGISTER',
    helpTop: 'HELP',
    helpSub: 'SUPPORT',
    prompt: 'INSTANT PLAY · PROGRESS AUTO-SAVED',
    playNowCta: 'PLAY NOW',
    googleCta: 'SIGN IN WITH GOOGLE',
    connecting: 'CONNECTING GOOGLE...',
    guestBtn: 'ACCOUNT',
    moreBtn: 'MORE OPTIONS',
    enterLobby: 'ENTER GAME LOBBY',
    switchGuest: 'SWITCH TO GUEST',
    terms: '"By continuing, you agree to our Terms of Service & Privacy Policy."',
  },
  hi: {
    guestPlay: 'PLAY NOW',
    register: 'REGISTER',
    helpTop: 'HELP',
    helpSub: 'SUPPORT',
    prompt: 'TURANT KHELEIN · PROGRESS AUTO-SAVE HOGA',
    playNowCta: 'PLAY NOW',
    googleCta: 'GOOGLE SE SIGN IN KAREIN',
    connecting: 'GOOGLE CONNECT HO RAHA HAI...',
    guestBtn: 'ACCOUNT',
    moreBtn: 'MORE OPTIONS',
    enterLobby: 'GAME LOBBY MEIN JAAYEIN',
    switchGuest: 'GUEST MODE CHUNEIN',
    terms: '"Continue karne par aap hamare Terms of Service & Privacy Policy se sahmat hain."',
  },
} as const;

export function SplashScreen({
  save,
  authUser,
  cgUser = null,
  isCrazyGames = false,
  runnerProfile,
  signingIn,
  authError,
  onContinueWithGoogle,
  onSignInCrazyGames,
  onContinueAsGuest,
  onEnterLobby,
  onSwitchToGuest,
  onToggleMute,
  onUpdateProfile,
  revealImmediately = false,
}: SplashScreenProps) {
  const [entered, setEntered] = useState(revealImmediately);
  const [lang, setLang] = useState<'en' | 'hi'>('en');
  const [modal, setModal] = useState<LoginModalMode>(null);
  const [draftName, setDraftName] = useState(save.playerName);
  const [draftAvatar, setDraftAvatar] = useState<AvatarStyle>(save.avatarStyle);
  const [draftSource, setDraftSource] = useState<AvatarSource>(save.avatarSource);
  const [heroFailed, setHeroFailed] = useState(false);

  const googlePhotoUrl = sanitizePhotoUrl(save.photoUrl || authUser?.photoURL);
  const displayAvatarPhoto = cgUser?.profilePictureUrl
    ? cgUser.profilePictureUrl
    : save.avatarSource === 'google'
      ? googlePhotoUrl
      : '';
  const hideExternalLogin = isCrazyGames || isCrazyGamesHosted();
  const isSignedInAny = Boolean(authUser || cgUser);

  const t = LOGIN_COPY[lang];
  const winsCount = Math.max(save.matchesWon, runnerProfile?.matchesWon ?? 0);
  const matchesCount = Math.max(save.matchesPlayed, runnerProfile?.matchesPlayed ?? 0);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => setEntered(true));
    soundEngine.startLobbyMusic();
    return () => window.cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    setDraftName(save.playerName);
    setDraftAvatar(save.avatarStyle);
    setDraftSource(save.avatarSource);
  }, [save.playerName, save.avatarStyle, save.avatarSource]);

  useEffect(() => {
    if (!modal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setModal(null);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [modal]);

  const handleSaveRegistration = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile(draftName, draftAvatar, draftSource);
    setModal(null);
  };

  return (
    <div
      data-testid="splash-screen"
      onPointerDown={() => {
        soundEngine.unlock();
        soundEngine.startLobbyMusic();
      }}
      className={`fixed inset-0 z-40 overflow-hidden bg-[#06080e] flex flex-col justify-between pb-[max(1.25rem,env(safe-area-inset-bottom))] transition-all duration-500 ease-out ${
        entered ? 'opacity-100 scale-100' : 'opacity-0 scale-[0.985]'
      }`}
    >
      {/* Full-Screen Cyber Street + RGM Hero Backdrop (Watermarks & Baked Dummy UI Masked Cleanly) */}
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 pointer-events-none flex items-center justify-center overflow-hidden"
        style={{
          background:
            'radial-gradient(circle at 50% 44%, rgba(34, 211, 238, 0.14) 0%, rgba(217, 70, 239, 0.08) 28%, #070910 66%, #040509 100%)',
        }}
      >
        {!heroFailed && (
          <div className="w-full max-w-[490px] h-full min-w-0 px-2 sm:px-0 flex items-center justify-center sm:[mask-image:linear-gradient(to_right,transparent_0%,black_10%,black_90%,transparent_100%)] sm:[-webkit-mask-image:linear-gradient(to_right,transparent_0%,black_10%,black_90%,transparent_100%)]">
            <img
              src="./assets/clean/login_backdrop.jpg"
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setHeroFailed(true)}
              style={{
                maskImage:
                  'linear-gradient(to bottom, transparent 0%, transparent 14%, black 22.5%, black 65.5%, transparent 71%, transparent 100%)',
                WebkitMaskImage:
                  'linear-gradient(to bottom, transparent 0%, transparent 14%, black 22.5%, black 65.5%, transparent 71%, transparent 100%)',
              }}
              className="w-auto max-w-full max-h-full aspect-[1536/2752] select-none"
            />
          </div>
        )}

        {/* Top & Bottom Atmospheric Gradient Anchors */}
        <div className="fixed inset-x-0 top-0 h-28 bg-gradient-to-b from-[#06080d] via-[#06080d]/75 to-transparent" />
        <div className="fixed inset-x-0 bottom-0 h-64 sm:h-72 bg-gradient-to-t from-[#05060b] via-[#070911]/95 to-transparent" />
      </div>

      {/* Top Navigation Utility Bar Matching Reference */}
      <header className="relative z-10 w-full max-w-5xl mx-auto px-2 pt-2.5 sm:px-6 sm:pt-5 flex items-center justify-between gap-1 sm:gap-2">
        <div className="flex items-center gap-1 sm:gap-2.5 min-w-0">
          <button
            type="button"
            data-testid="splash-top-guest-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onContinueAsGuest();
            }}
            className="min-h-[32px] sm:min-h-[38px] px-2 py-1 sm:px-3.5 sm:py-2 rounded-lg bg-[#161a24]/88 hover:bg-[#1f2636] border border-slate-400/35 hover:border-cyan-300/70 text-[10px] sm:text-xs font-extrabold uppercase tracking-tight sm:tracking-wider text-slate-100 shadow-[0_4px_14px_rgba(0,0,0,0.55)] transition-colors cursor-pointer whitespace-nowrap"
          >
            {t.guestPlay}
          </button>

          <button
            type="button"
            data-testid="splash-register-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              setModal('register');
            }}
            className="min-h-[32px] sm:min-h-[38px] px-2 py-1 sm:px-3.5 sm:py-2 rounded-lg bg-[#161a24]/88 hover:bg-[#1f2636] border border-slate-400/35 hover:border-cyan-300/70 text-[10px] sm:text-xs font-extrabold uppercase tracking-tight sm:tracking-wider text-slate-100 shadow-[0_4px_14px_rgba(0,0,0,0.55)] transition-colors cursor-pointer whitespace-nowrap"
          >
            {t.register}
          </button>
        </div>

        <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
          <button
            type="button"
            data-testid="splash-help-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              setModal('help');
            }}
            className="min-h-[32px] sm:min-h-[38px] px-1.5 py-1 sm:px-3 sm:py-1.5 rounded-lg bg-[#161a24]/88 hover:bg-[#1f2636] border border-slate-400/35 hover:border-cyan-300/70 text-slate-100 shadow-[0_4px_14px_rgba(0,0,0,0.55)] flex items-center gap-1 sm:gap-1.5 transition-colors cursor-pointer"
          >
            <Headphones className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-300 shrink-0" />
            <span className="flex flex-col leading-none text-left uppercase">
              <span className="text-[9px] sm:text-[11px] font-black tracking-tight sm:tracking-wide">
                {t.helpTop}
              </span>
              <span className="text-[7px] sm:text-[9px] font-bold text-slate-400 tracking-tight sm:tracking-wider">
                {t.helpSub}
              </span>
            </span>
          </button>

          <button
            type="button"
            data-testid="splash-lang-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              setLang((prev) => (prev === 'en' ? 'hi' : 'en'));
            }}
            aria-label="Toggle Language"
            className="min-h-[32px] sm:min-h-[38px] px-1.5 py-1 sm:px-3 sm:py-2 rounded-lg bg-[#161a24]/88 hover:bg-[#1f2636] border border-slate-400/35 hover:border-cyan-300/70 text-[10px] sm:text-xs font-extrabold uppercase tracking-tight sm:tracking-wider text-slate-100 shadow-[0_4px_14px_rgba(0,0,0,0.55)] flex items-center gap-1 sm:gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Globe className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-300 shrink-0" />
            <span>{lang.toUpperCase()}</span>
            <ChevronDown className="hidden sm:block w-3 h-3 text-slate-400 shrink-0" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={save.muted ? 'Unmute Audio' : 'Mute Audio'}
            className="flex items-center justify-center w-8 h-8 sm:w-[38px] sm:h-[38px] rounded-lg bg-[#161a24]/88 hover:bg-[#1f2636] border border-slate-400/35 hover:border-cyan-300/70 text-slate-100 shadow-[0_4px_14px_rgba(0,0,0,0.55)] transition-colors cursor-pointer shrink-0"
          >
            {save.muted ? (
              <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-400" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-300" />
            )}
          </button>
        </div>
      </header>

      {/* Center Window Reserved for RGM Metallic Emblem & Neon Cyber Street */}
      <div className="flex-1 min-h-[180px]" aria-hidden="true" />

      {/* Bottom Sign-In Dock Matching Reference Layout (Zero Gemini Watermark) */}
      <footer className="relative z-10 w-full max-w-[460px] mx-auto px-4 pb-4 sm:pb-6 flex flex-col items-center gap-3 text-center">
        {isSignedInAny ? (
          <>
            <div className="w-full rounded-xl bg-[#0e1320]/92 border border-cyan-400/45 px-3.5 py-2.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0 text-left">
                <PlayerAvatarSvg
                  className="w-10 h-10 shrink-0"
                  avatarStyle={save.avatarStyle}
                  avatarId={save.equippedAvatarId}
                  frameId={save.equippedAvatarFrameId}
                  photoUrl={displayAvatarPhoto}
                />
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-black uppercase tracking-wide text-white truncate">
                    {cgUser?.username || save.playerName}
                  </div>
                  <div className="text-[11px] text-cyan-300 truncate">
                    {cgUser ? 'CrazyGames Account' : authUser?.email ?? 'Google Connected'}
                    {matchesCount > 0 ? ` · ${winsCount}W/${matchesCount}M` : ''}
                  </div>
                </div>
              </div>
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
            </div>

            <div className="w-full p-[2px] rounded-xl bg-gradient-to-r from-rose-500 via-cyan-300 to-fuchsia-500 shadow-[0_0_26px_rgba(34,211,238,0.28)]">
              <button
                type="button"
                data-testid="splash-enter-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onEnterLobby();
                }}
                className="w-full min-h-[50px] px-5 py-3 rounded-[10px] bg-[#121725]/95 hover:bg-[#192136] text-white font-black uppercase tracking-wider text-sm sm:text-base flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 fill-cyan-300 text-cyan-300 shrink-0" />
                <span>{t.enterLobby}</span>
              </button>
            </div>

            <div className="flex items-center justify-center gap-2.5 w-full">
              <button
                type="button"
                data-testid="splash-guest-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSwitchToGuest();
                }}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-[#161b26]/90 hover:bg-[#1e2535] border border-slate-500/45 text-xs font-extrabold uppercase tracking-wider text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 text-slate-400" />
                <span>{t.switchGuest}</span>
              </button>

              <button
                type="button"
                data-testid="splash-more-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setModal('more');
                }}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-[#161b26]/90 hover:bg-[#1e2535] border border-slate-500/45 text-xs font-extrabold uppercase tracking-wider text-slate-200 transition-colors cursor-pointer"
              >
                {t.moreBtn}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center justify-center gap-1.5 text-[10px] font-black uppercase tracking-[0.18em] text-cyan-200/90 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>RGM Official · Instant Play · 1v1 Multiplayer</span>
            </div>
            <p className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.16em] text-slate-200 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
              {t.prompt}
            </p>

            {/* Primary Hero CTA: Instant 1-Click Play Now (CrazyGames conversion-first onboarding) */}
            <div className="w-full p-[2px] rounded-xl bg-gradient-to-r from-cyan-400 via-sky-300 to-emerald-400 shadow-[0_0_28px_rgba(34,211,238,0.42)]">
              <button
                type="button"
                data-testid="splash-guest-btn"
                disabled={signingIn}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onContinueAsGuest();
                }}
                className="w-full min-h-[54px] px-5 py-3 rounded-[10px] bg-gradient-to-r from-[#0ea5e9] via-[#06b6d4] to-[#10b981] hover:from-[#38bdf8] hover:to-[#34d399] active:scale-[0.99] disabled:opacity-70 flex items-center justify-center gap-2.5 text-slate-950 font-black uppercase tracking-[0.18em] text-base sm:text-lg transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-white"
              >
                <Play className="w-5 h-5 fill-slate-950 shrink-0" />
                <span>{t.playNowCta}</span>
              </button>
            </div>

            {/* Secondary Row: CrazyGames Sign-In inside CrazyGames, Google Sign-In outside CrazyGames, & More Options */}
            <div className="flex items-center justify-center gap-2.5 w-full">
              {hideExternalLogin ? (
                onSignInCrazyGames && (
                  <button
                    type="button"
                    data-testid="splash-crazygames-btn"
                    disabled={signingIn}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onSignInCrazyGames();
                    }}
                    className="flex-1 min-h-[42px] px-3.5 py-2 rounded-lg bg-[#6c47ff]/90 hover:bg-[#7c5cff] active:scale-[0.98] disabled:opacity-60 border border-violet-300/60 text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-white shadow-[0_4px_14px_rgba(0,0,0,0.6)] flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
                  >
                    {signingIn ? (
                      <Loader2 className="w-4 h-4 text-white animate-spin shrink-0" />
                    ) : (
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                    )}
                    <span>{signingIn ? 'CONNECTING...' : 'SIGN IN WITH CRAZYGAMES'}</span>
                  </button>
                )
              ) : (
                <button
                  type="button"
                  data-testid="splash-google-btn"
                  disabled={signingIn}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onContinueWithGoogle();
                  }}
                  className="flex-1 min-h-[42px] px-3.5 py-2 rounded-lg bg-[#161b26]/92 hover:bg-[#1f2636] active:scale-[0.98] disabled:opacity-60 border border-slate-400/40 hover:border-cyan-300/75 text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-slate-100 shadow-[0_4px_14px_rgba(0,0,0,0.6)] flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
                >
                  {signingIn ? (
                    <Loader2 className="w-4 h-4 text-cyan-300 animate-spin shrink-0" />
                  ) : (
                    <GoogleMarkSvg className="w-4 h-4 shrink-0" />
                  )}
                  <span>{signingIn ? t.connecting : t.googleCta}</span>
                </button>
              )}

              <button
                type="button"
                data-testid="splash-more-btn"
                disabled={signingIn}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setModal('more');
                }}
                className={`${hideExternalLogin && !onSignInCrazyGames ? 'w-full' : 'shrink-0'} min-h-[42px] px-3.5 py-2 rounded-lg bg-[#161b26]/92 hover:bg-[#1f2636] active:scale-[0.98] disabled:opacity-60 border border-slate-400/40 hover:border-cyan-300/75 text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-slate-100 shadow-[0_4px_14px_rgba(0,0,0,0.6)] transition-all cursor-pointer whitespace-nowrap`}
              >
                {t.moreBtn}
              </button>
            </div>
          </>
        )}

        {authError && (
          <div
            role="alert"
            data-testid="splash-auth-error"
            className="w-full text-xs font-semibold text-amber-100 bg-rose-950/90 border border-rose-400/65 rounded-xl px-3.5 py-2.5 text-center flex flex-col items-center gap-2 shadow-[0_8px_22px_rgba(0,0,0,0.6)]"
          >
            <p className="leading-snug">{authError}</p>
            {!authUser && (
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onContinueAsGuest();
                }}
                className="px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-black uppercase tracking-wider cursor-pointer transition-colors"
              >
                Play Now as Guest
              </button>
            )}
          </div>
        )}

        {/* Clean Legal & Version Footer (Zero Watermark) */}
        <div className="pt-1 text-[10px] sm:text-[11px] leading-snug text-slate-400">
          <p>{t.terms}</p>
          <p className="mt-0.5 font-bold tracking-wider uppercase text-slate-500">
            v1.4.0 - RGM STUDIO
          </p>
        </div>
      </footer>

      {/* Interactive Support / Register / More Login Modal */}
      {modal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#0a1020] border border-cyan-400/45 p-5 shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <h2 className="text-sm font-black uppercase tracking-wider text-cyan-300 flex items-center gap-2">
                {modal === 'register' && (
                  <>
                    <UserPlus className="w-4 h-4" />
                    Runner Profile Registration
                  </>
                )}
                {modal === 'help' && (
                  <>
                    <Headphones className="w-4 h-4" />
                    Help &amp; Game Support
                  </>
                )}
                {modal === 'more' && (
                  <>
                    <UserIcon className="w-4 h-4" />
                    More Login Options
                  </>
                )}
              </h2>
              <button
                type="button"
                aria-label="Close dialog"
                onClick={() => setModal(null)}
                className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modal === 'register' && (
              <form onSubmit={handleSaveRegistration} className="flex flex-col gap-3">
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-[11px] font-bold uppercase text-slate-300">
                    <label htmlFor="splash-reg-name">Runner Nickname</label>
                    <span className="text-slate-400 tabular-nums">
                      {draftName.trim().length}/{MAX_PLAYER_NAME_LENGTH}
                    </span>
                  </div>
                  <input
                    id="splash-reg-name"
                    type="text"
                    value={draftName}
                    maxLength={MAX_PLAYER_NAME_LENGTH}
                    onChange={(e) => setDraftName(e.target.value)}
                    placeholder="Enter nickname"
                    className="w-full px-3 py-2 rounded-lg bg-[#0d162e] border border-cyan-400/45 focus:border-amber-300 focus:outline-none text-sm font-extrabold uppercase text-white"
                  />
                </div>

                <div className={`grid gap-2 ${googlePhotoUrl ? 'grid-cols-3' : 'grid-cols-2'}`}>
                  {googlePhotoUrl && (
                    <button
                      type="button"
                      onClick={() => setDraftSource('google')}
                      className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer ${
                        draftSource === 'google'
                          ? 'bg-cyan-500/20 border-cyan-400 text-white'
                          : 'bg-[#0d162e] border-slate-700 text-slate-400'
                      }`}
                    >
                      <PlayerAvatarSvg
                        className="w-9 h-9 shrink-0"
                        avatarStyle={draftAvatar}
                        avatarId={save.equippedAvatarId}
                        frameId={save.equippedAvatarFrameId}
                        photoUrl={googlePhotoUrl}
                      />
                      <span className="text-[11px] font-bold uppercase text-left">Google</span>
                    </button>
                  )}
                  {(
                    [
                      { id: 'human', label: 'Pro Runner' },
                      { id: 'robot', label: 'Cyber Helmet' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setDraftSource('preset');
                        setDraftAvatar(opt.id);
                      }}
                      className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer ${
                        draftSource === 'preset' && draftAvatar === opt.id
                          ? 'bg-cyan-500/20 border-cyan-400 text-white'
                          : 'bg-[#0d162e] border-slate-700 text-slate-400'
                      }`}
                    >
                      <img
                        src={AVATAR_PORTRAITS[opt.id]}
                        alt={opt.label}
                        referrerPolicy="no-referrer"
                        className="w-9 h-9 rounded object-cover object-top shrink-0"
                      />
                      <span className="text-xs font-bold uppercase text-left">{opt.label}</span>
                    </button>
                  ))}
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black uppercase text-xs tracking-wider cursor-pointer"
                >
                  Save Runner Profile
                </button>
              </form>
            )}

            {modal === 'help' && (
              <div className="flex flex-col gap-2.5 text-xs text-slate-300 leading-relaxed">
                {!hideExternalLogin && (
                  <p>
                    <strong className="text-white">Google Sign-In:</strong> Syncs your online 1v1
                    duel matches, wins, and profile across sessions.
                  </p>
                )}
                <p>
                  <strong className="text-white">Instant Play:</strong> Jump straight into 1v1 cyber
                  runs immediately with progress auto-saved automatically.
                </p>
                <p>
                  <strong className="text-white">Controls:</strong> Swipe left, right, up, or down
                  to switch lanes, jump, and slide. Double-tap anywhere for Hoverboard shield.
                </p>
                <button
                  type="button"
                  onClick={() => setModal(null)}
                  className="mt-1 w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold uppercase tracking-wider cursor-pointer"
                >
                  Got It
                </button>
              </div>
            )}

            {modal === 'more' && (
              <div className="flex flex-col gap-2.5">
                {!hideExternalLogin && (
                  <button
                    type="button"
                    onClick={() => {
                      setModal(null);
                      onContinueWithGoogle();
                    }}
                    className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-cyan-50 text-slate-950 font-black uppercase text-xs tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <GoogleMarkSvg className="w-4 h-4" />
                    <span>Sign In with Google</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setModal(null);
                    onContinueAsGuest();
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#131d38] hover:bg-[#19274c] border border-cyan-400/50 text-cyan-100 font-black uppercase text-xs tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                >
                  <UserIcon className="w-4 h-4 text-cyan-300" />
                  <span>Quick Guest Pass</span>
                </button>

                <button
                  type="button"
                  onClick={() => setModal('register')}
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 font-bold uppercase text-xs tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                >
                  <UserPlus className="w-4 h-4 text-amber-300" />
                  <span>Customize Runner Name</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
