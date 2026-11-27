import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Award,
  MessageSquare,
  Pencil,
  Settings,
  ShoppingBag,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getAvatarFrameConfig, getAvatarItemConfig } from '../game/avatarCatalog';
import { computeLevelProgress } from '../game/squadMatch';
import type { DailyLeaderboardRow, LobbyChatMessage } from '../game/community';
import { computeRunnerAchievements, sanitizePhotoUrl } from '../game/economy';
import { filterVisibleChatMessages, type InviteRoomRecord } from '../game/inviteRooms';
import { SHOP_RARITY_META } from '../game/shopCatalog';
import type {
  AvatarSource,
  AvatarStyle,
  GameSettingsPatch,
  PersistentSaveData,
} from '../game/types';
import {
  CoinSvgIcon,
  PlayerAvatarSvg,
  TitleLockupSvg,
} from './GameIcons';
import { DailyLeaderboardModal, LobbyChatPanel, type ChatChannelTab } from './LobbyCommunityDrawer';
import { ProfileModal, SettingsModal, type ProfileTab } from './ProfileSettingsModals';

interface TitleScreenProps {
  save: PersistentSaveData;
  authUser: User | null;
  chatMessages: LobbyChatMessage[];
  chatError: string | null;
  sendingChat: boolean;
  inviteRoomsByCode: Record<string, InviteRoomRecord>;
  hostedRoomCode: string | null;
  inviteBusy: boolean;
  inviteFeedback: string | null;
  leaderboardEntries: DailyLeaderboardRow[];
  onSignIn: () => void;
  onSignOut: () => void;
  onReturnToLogin?: () => void;
  onStart: () => void;
  onOpenShop: () => void;
  onToggleMute: () => void;
  onApplySettings: (patch: GameSettingsPatch) => void;
  onResetSettings: () => void;
  onUpdateProfile: (
    playerName: string,
    avatarStyle: AvatarStyle,
    avatarSource?: AvatarSource,
  ) => void;
  onSendChatMessage: (text: string) => Promise<void> | void;
  onCreate1v1Invite: (channelTab: ChatChannelTab) => Promise<void> | void;
  onJoin1v1Room: (roomCode: string) => Promise<void> | void;
  onCancelHostedRoom: (roomCode: string) => Promise<void> | void;
}

type ActivePanel = 'profile' | 'settings' | 'leaderboard' | 'chat' | null;

export function TitleScreen({
  save,
  authUser,
  chatMessages,
  chatError,
  sendingChat,
  inviteRoomsByCode,
  hostedRoomCode,
  inviteBusy,
  inviteFeedback,
  leaderboardEntries,
  onSignIn,
  onSignOut,
  onReturnToLogin,
  onStart,
  onOpenShop,
  onToggleMute,
  onApplySettings,
  onResetSettings,
  onUpdateProfile,
  onSendChatMessage,
  onCreate1v1Invite,
  onJoin1v1Room,
  onCancelHostedRoom,
}: TitleScreenProps) {
  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const [profileInitialTab, setProfileInitialTab] = useState<ProfileTab>('stats');
  const [seenMsgCount, setSeenMsgCount] = useState(chatMessages.length);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const googlePhotoUrl = sanitizePhotoUrl(save.photoUrl || authUser?.photoURL);
  const displayAvatarPhoto = save.avatarSource === 'google' ? googlePhotoUrl : '';
  const equippedAvatar = getAvatarItemConfig(save.equippedAvatarId);
  const equippedFrame = getAvatarFrameConfig(save.equippedAvatarFrameId);
  const heroAvatarImageUrl = displayAvatarPhoto || equippedAvatar.imageUrl;

  useEffect(() => {
    setHeroImgFailed(false);
  }, [heroAvatarImageUrl]);

  const levelProgress = computeLevelProgress(save.totalDistance);
  const runnerLevel = levelProgress.level;
  const achievements = computeRunnerAchievements(save);
  const unlockedBadgesCount = achievements.filter((a) => a.unlocked).length;
  const activeVisibleChatMessages = filterVisibleChatMessages(chatMessages, inviteRoomsByCode);

  const unreadChatCount =
    activePanel === 'chat' ? 0 : Math.max(0, activeVisibleChatMessages.length - seenMsgCount);

  useEffect(() => {
    if (activePanel === 'chat') {
      setSeenMsgCount(activeVisibleChatMessages.length);
    }
  }, [activePanel, activeVisibleChatMessages.length]);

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
    setActivePanel((prev) => (prev === panel ? null : panel));
  };

  return (
    <div
      data-testid="home-lobby-screen"
      className="fixed inset-0 z-20 flex flex-col justify-between px-2.5 pt-2.5 pb-2.5 sm:px-6 sm:pt-5 sm:pb-5 overflow-hidden bg-[#040814]"
    >
      {/* Full-Screen Equipped Avatar Hero Background (Zero Video, Updates Live When Equipped Avatar Changes) */}
      <div
        aria-hidden="true"
        data-testid="home-bg-layer"
        className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#050914]"
      >
        {!heroImgFailed ? (
          <>
            {/* Edge-to-Edge Atmospheric Blurred Backdrop Matching Equipped Avatar Palette */}
            <img
              key={`ambient-${heroAvatarImageUrl}`}
              src={heroAvatarImageUrl}
              alt=""
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-center scale-110 blur-2xl opacity-55 saturate-125 select-none pointer-events-none transition-opacity duration-500"
            />

            {/* Dynamic Studio Accent Radial Rim Lighting */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: `radial-gradient(ellipse 68% 62% at 50% 42%, ${equippedAvatar.accentHex}38 0%, rgba(7,14,28,0.52) 56%, rgba(4,7,15,0.92) 100%)`,
              }}
            />

            {/* Full-Screen Crisp Focal Avatar Portrait (Fills Portrait Full-Bleed & Centers Sculpted Hero on Widescreen) */}
            <div className="absolute inset-0 flex items-center justify-center overflow-hidden">
              <img
                key={`hero-${heroAvatarImageUrl}`}
                data-testid="lobby-avatar-hero-img"
                src={heroAvatarImageUrl}
                alt={equippedAvatar.name}
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover object-top sm:w-auto sm:min-w-[min(92vh,100vw)] sm:max-w-none sm:h-full sm:object-cover sm:object-top select-none pointer-events-none transition-all duration-500 sm:[mask-image:linear-gradient(to_right,transparent_0%,black_14%,black_86%,transparent_100%)] sm:[-webkit-mask-image:linear-gradient(to_right,transparent_0%,black_14%,black_86%,transparent_100%)]"
              />
            </div>

            {/* Subtle Pro Scanline / Cyber Studio Rim Glow */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: `radial-gradient(circle at 50% 34%, transparent 32%, rgba(5,9,20,0.42) 78%, rgba(4,7,15,0.88) 100%)`,
              }}
            />
          </>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-[#060d1f]">
            <TitleLockupSvg />
          </div>
        )}

        {/* Top & Bottom Readability Scrims for Crisp Profile Card & Bottom Action Buttons */}
        <div
          className="absolute inset-x-0 top-0 h-[24%] pointer-events-none"
          style={{
            background:
              'linear-gradient(to bottom, rgba(4,8,18,0.78) 0%, rgba(4,8,18,0.34) 55%, transparent 100%)',
          }}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-[36%] pointer-events-none"
          style={{
            background:
              'linear-gradient(to top, rgba(4,8,18,0.92) 0%, rgba(4,8,18,0.62) 48%, rgba(4,8,18,0.18) 78%, transparent 100%)',
          }}
        />
      </div>

      {/* Top Bar */}
      <div className="relative z-10 flex flex-col items-center w-full">
        <div className="w-full flex items-start justify-between gap-2">
          {/* Top-Left: Frosted White-Transparent Player Profile Card */}
          <button
            type="button"
            data-testid="player-profile-btn"
            aria-label={`Open Player Profile (${save.playerName})`}
            onClick={(e) => {
              e.currentTarget.blur();
              togglePanel('profile');
            }}
            className="pointer-events-auto flex items-center gap-2 sm:gap-2.5 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/40 hover:border-white/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_8px_24px_rgba(0,0,0,0.52)] transition-colors text-left cursor-pointer group min-w-0"
          >
            <PlayerAvatarSvg
              className="w-10 h-10 sm:w-12 sm:h-12 shrink-0"
              avatarStyle={save.avatarStyle}
              avatarId={save.equippedAvatarId}
              frameId={save.equippedAvatarFrameId}
              photoUrl={displayAvatarPhoto}
            />
            <div className="flex flex-col leading-tight pr-0.5 min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  data-testid="player-nickname"
                  className="text-xs sm:text-sm font-black tracking-wider uppercase text-white [text-shadow:0_1px_4px_rgba(0,0,0,0.9)] max-w-[115px] sm:max-w-[165px] truncate"
                >
                  {save.playerName}
                </span>
                <Pencil className="w-3 h-3 text-white/85 opacity-80 group-hover:opacity-100 shrink-0" />
              </div>
              <span className="text-[10px] sm:text-xs font-extrabold tracking-wide text-white/95 [text-shadow:0_1px_3px_rgba(0,0,0,0.9)] tabular-nums whitespace-nowrap">
                LVL {runnerLevel} · BEST{' '}
                <span data-testid="high-score" className="text-amber-200">
                  {save.highScore.toLocaleString()}
                </span>
              </span>
              <div className="mt-1 flex items-center gap-1.5">
                <div className="w-20 sm:w-28 h-1.5 rounded-full bg-black/55 border border-white/25 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-300 to-amber-300"
                    style={{ width: `${Math.max(4, levelProgress.progressRatio * 100)}%` }}
                  />
                </div>
                <span className="text-[9px] font-bold text-white/90 tabular-nums whitespace-nowrap">
                  {levelProgress.isMaxLevel
                    ? 'MAX'
                    : `${levelProgress.totalDistanceKm.toLocaleString()}/${levelProgress.nextLevelTargetKm.toLocaleString()}km`}
                </span>
              </div>
            </div>
          </button>

          {/* Top-Right: Frosted Coin Wallet, Settings Gear & Audio Mute */}
          <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenShop();
              }}
              aria-label="Open Coin Shop"
              className="flex items-center gap-1.5 sm:gap-2 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/40 hover:border-white/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_8px_24px_rgba(0,0,0,0.52)] transition-colors cursor-pointer"
            >
              <CoinSvgIcon className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
              <span
                className="text-xs sm:text-base font-black text-white [text-shadow:0_1px_4px_rgba(0,0,0,0.9)] tabular-nums"
                data-testid="wallet-coins"
              >
                {save.coins.toLocaleString()}
              </span>
            </button>

            <button
              type="button"
              data-testid="lobby-settings-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                togglePanel('settings');
              }}
              aria-label="Open Settings"
              className={`flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl border shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_8px_24px_rgba(0,0,0,0.52)] transition-colors cursor-pointer ${
                activePanel === 'settings'
                  ? 'bg-white/30 border-white text-white'
                  : 'bg-white/15 hover:bg-white/25 border-white/40 hover:border-white/75 text-white'
              }`}
            >
              <Settings className="w-4 h-4 sm:w-5 sm:h-5 text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              aria-label={save.muted ? 'Unmute Audio' : 'Mute Audio'}
              className="flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/15 hover:bg-white/25 border border-white/40 hover:border-white/75 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_8px_24px_rgba(0,0,0,0.52)] transition-colors cursor-pointer"
            >
              {save.muted ? (
                <VolumeX className="w-4 h-4 sm:w-5 sm:h-5 text-rose-300 drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]" />
              ) : (
                <Volume2 className="w-4 h-4 sm:w-5 sm:h-5 text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]" />
              )}
            </button>
          </div>
        </div>

      </div>

      {/* Open Center Viewport Highlighting the Equipped Full-Screen Avatar + Subtle Hero Callsign */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-end pb-3 sm:pb-4 pointer-events-none">
        <div className="flex flex-col items-center text-center px-4 select-none">
          <span
            data-testid="lobby-equipped-avatar-name"
            className="text-lg sm:text-2xl font-black uppercase tracking-[0.14em] text-white [text-shadow:0_2px_14px_rgba(0,0,0,0.95)]"
          >
            {displayAvatarPhoto ? save.playerName : equippedAvatar.name}
          </span>
          <span className="mt-0.5 text-[10px] sm:text-xs font-bold uppercase tracking-[0.2em] text-slate-200/90 [text-shadow:0_1px_8px_rgba(0,0,0,0.95)]">
            {SHOP_RARITY_META[equippedAvatar.rarity].label} · {equippedFrame.name}
          </span>
        </div>
      </div>

      {/* Professional Frosted Action Dock Layered Cleanly Above the Live Video Background */}
      <div className="relative z-10 w-full max-w-5xl mx-auto flex flex-col items-center gap-2 sm:grid sm:grid-cols-[1fr_auto_1fr] sm:items-end sm:gap-5">
        {/* Center Hero Metallic Yellow START 1V1 MATCH / PLAY Button */}
        <button
          type="button"
          data-start="true"
          onClick={(e) => {
            e.currentTarget.blur();
            onStart();
          }}
          className="order-1 sm:order-2 pointer-events-auto w-full max-w-[270px] sm:w-auto sm:max-w-none px-6 py-3 sm:px-10 sm:py-4 rounded-2xl bg-gradient-to-b from-[#ffe566] via-[#facc15] to-[#eab308] hover:from-[#fef08a] hover:via-[#fde047] hover:to-[#f59e0b] active:scale-[0.98] border-2 border-[#fef9c3] shadow-[inset_0_2px_0_rgba(255,255,255,0.85),inset_0_-3px_0_rgba(161,98,7,0.55),0_0_28px_rgba(250,204,21,0.55),0_10px_28px_rgba(0,0,0,0.68)] flex flex-col items-center justify-center leading-none transition-all cursor-pointer"
        >
          <span className="text-[10px] sm:text-xs font-black tracking-[0.18em] uppercase text-amber-950/90 whitespace-nowrap">
            START 1V1 MATCH
          </span>
          <span className="mt-1 text-xl sm:text-2xl font-black tracking-[0.16em] uppercase text-slate-950 drop-shadow-[0_1px_0_rgba(255,255,255,0.55)]">
            PLAY
          </span>
        </button>

        {/* Bottom-Left (Desktop) / Bottom Row (Portrait): INVENTORY / SHOP */}
        <div className="order-3 sm:order-1 pointer-events-auto w-full sm:w-auto sm:min-w-[196px] sm:justify-self-start grid grid-cols-2 gap-2 sm:flex sm:flex-col">
          <button
            type="button"
            data-testid="badges-achievements-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              setProfileInitialTab('achievements');
              setActivePanel('profile');
            }}
            className="px-3 py-2.5 sm:px-4 rounded-xl bg-white/15 hover:bg-white/25 border border-amber-300/60 hover:border-amber-200 text-white font-black uppercase tracking-wide text-xs [text-shadow:0_1px_4px_rgba(0,0,0,0.9)] shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_8px_22px_rgba(0,0,0,0.55)] flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
          >
            <Award className="w-3.5 h-3.5 text-amber-300 drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)] shrink-0" />
            <span>BADGES</span>
            <span className="px-1.5 py-0.5 rounded text-[9px] font-black [text-shadow:none] bg-amber-400/25 text-amber-200 border border-amber-300/45 tabular-nums shrink-0">
              {unlockedBadgesCount}/{achievements.length}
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
            className="px-3 py-2.5 sm:px-4 rounded-xl bg-white/15 hover:bg-white/25 border border-white/40 hover:border-white/75 text-white font-black uppercase tracking-wide text-xs [text-shadow:0_1px_4px_rgba(0,0,0,0.9)] shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_8px_22px_rgba(0,0,0,0.55)] flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)] shrink-0" />
            <span>SHOP</span>
          </button>
        </div>

        {/* Bottom-Right (Desktop) / Full-Width 2-Col Row (Portrait): CHAT & LEADERBOARD */}
        <div className="order-2 sm:order-3 pointer-events-auto w-full grid grid-cols-2 gap-2 sm:flex sm:flex-col sm:w-auto sm:min-w-[196px] sm:justify-self-end">
          <button
            type="button"
            data-testid="chat-toggle-btn"
            aria-pressed={activePanel === 'chat'}
            onClick={(e) => {
              e.currentTarget.blur();
              togglePanel('chat');
            }}
            className={`relative px-3 py-2.5 sm:px-4 rounded-xl border font-black uppercase tracking-wider text-xs [text-shadow:0_1px_4px_rgba(0,0,0,0.9)] shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_8px_22px_rgba(0,0,0,0.55)] flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
              activePanel === 'chat'
                ? 'bg-white/30 border-white text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_0_20px_rgba(255,255,255,0.28)]'
                : 'bg-white/15 hover:bg-white/25 border-white/40 hover:border-white/75 text-white'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5 text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)] shrink-0" />
            <span>CHAT</span>
            <span
              className={`px-1.5 py-0.5 rounded text-[9px] font-black [text-shadow:none] shrink-0 ${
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
            className={`px-3 py-2.5 sm:px-4 rounded-xl border font-black uppercase tracking-wider text-xs [text-shadow:0_1px_4px_rgba(0,0,0,0.9)] shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_8px_22px_rgba(0,0,0,0.55)] flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
              activePanel === 'leaderboard'
                ? 'bg-white/30 border-white text-white'
                : 'bg-white/15 hover:bg-white/25 border-white/40 hover:border-white/75 text-white'
            }`}
          >
            <Trophy className="w-3.5 h-3.5 text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)] shrink-0" />
            <span>LEADERBOARD</span>
          </button>
        </div>
      </div>

      {/* Full-Screen Profile Modal */}
      {activePanel === 'profile' && (
        <ProfileModal
          save={save}
          authUser={authUser}
          initialTab={profileInitialTab}
          onUpdateProfile={onUpdateProfile}
          onOpenSettings={() => setActivePanel('settings')}
          onSignIn={onSignIn}
          onSignOut={onSignOut}
          onReturnToLogin={onReturnToLogin}
          onClose={() => {
            setProfileInitialTab('stats');
            setActivePanel(null);
          }}
        />
      )}

      {/* Full-Screen Settings Modal */}
      {activePanel === 'settings' && (
        <SettingsModal
          save={save}
          onApplySettings={onApplySettings}
          onResetDefaults={onResetSettings}
          onLogOut={() => {
            if (onReturnToLogin) onReturnToLogin();
            else onSignOut();
          }}
          onClose={() => setActivePanel(null)}
        />
      )}

      {/* Full-Screen Chat Communications Modal */}
      {activePanel === 'chat' && (
        <LobbyChatPanel
          messages={chatMessages}
          save={save}
          authUser={authUser}
          chatError={chatError}
          sending={sendingChat}
          muted={save.muted}
          inviteRoomsByCode={inviteRoomsByCode}
          hostedRoomCode={hostedRoomCode}
          inviteBusy={inviteBusy}
          inviteFeedback={inviteFeedback}
          onToggleMute={onToggleMute}
          onSendMessage={onSendChatMessage}
          onCreate1v1Invite={onCreate1v1Invite}
          onJoin1v1Room={onJoin1v1Room}
          onCancelHostedRoom={onCancelHostedRoom}
          onSignIn={onSignIn}
          onClose={() => setActivePanel(null)}
        />
      )}

      {/* Full-Screen Leaderboard Modal */}
      {activePanel === 'leaderboard' && (
        <DailyLeaderboardModal
          entries={leaderboardEntries}
          save={save}
          todayDateKey={save.todayDateKey}
          authUser={authUser}
          onSignIn={onSignIn}
          onClose={() => setActivePanel(null)}
        />
      )}
    </div>
  );
}
