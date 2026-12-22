import React, { useEffect, useState } from 'react';
import { Check, Clock, Swords, X } from 'lucide-react';
import {
  formatGameInviteCountdown,
  GAME_INVITE_TTL_MS,
  isGameInviteExpired,
  type GameInviteRecord,
} from '../game/friends';
import { PlayerAvatarSvg } from './GameIcons';

interface IncomingGameInviteCardProps {
  invite: GameInviteRecord;
  busy?: boolean;
  onAccept: (invite: GameInviteRecord) => void;
  onDecline: (invite: GameInviteRecord) => void;
  onExpire?: (inviteId: string) => void;
}

/**
 * PUBG-style tactical incoming 1v1 match invite card with sender avatar,
 * live 60-second countdown, custom message, and Accept / Decline actions.
 */
export function IncomingGameInviteCard({
  invite,
  busy = false,
  onAccept,
  onDecline,
  onExpire,
}: IncomingGameInviteCardProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 500);
    return () => window.clearInterval(id);
  }, [invite.inviteId]);

  useEffect(() => {
    if (isGameInviteExpired(invite, nowMs)) {
      onExpire?.(invite.inviteId);
    }
  }, [invite, nowMs, onExpire]);

  const remainingMs = Math.max(0, invite.createdAtMs + GAME_INVITE_TTL_MS - nowMs);
  const progressPct = Math.max(0, Math.min(100, (remainingMs / GAME_INVITE_TTL_MS) * 100));
  const countdown = formatGameInviteCountdown(invite.createdAtMs, nowMs);

  return (
    <aside
      data-testid="incoming-game-invite-card"
      role="alertdialog"
      aria-live="assertive"
      aria-label={`Game invite from ${invite.fromName}`}
      className="fixed top-3 right-3 sm:top-4 sm:right-4 z-[60] w-[calc(100vw-24px)] max-w-[356px] pointer-events-auto"
    >
      <div className="relative rounded-2xl bg-[#071225]/96 border border-amber-300/75 shadow-[0_18px_50px_rgba(0,0,0,0.88),0_0_24px_rgba(251,191,36,0.24)] backdrop-blur-md overflow-hidden">
        {/* Top live draining timer bar */}
        <div className="w-full h-1 bg-slate-900 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-cyan-400 via-amber-300 to-rose-400 transition-[width] duration-300 ease-linear"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Tactical corner accent header */}
        <div className="flex items-center justify-between gap-2 px-3.5 py-2 border-b border-white/10 bg-[#0b1c36]/95">
          <div className="flex items-center gap-1.5 min-w-0">
            <Swords className="w-4 h-4 text-amber-300 shrink-0" />
            <span className="text-[10px] font-black uppercase tracking-[0.18em] text-amber-200 truncate">
              1v1 Match Invite
            </span>
          </div>
          <div
            data-testid="incoming-invite-countdown"
            className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-950/75 border border-cyan-400/40 text-cyan-200 text-[10px] font-black tabular-nums shrink-0"
          >
            <Clock className="w-3 h-3 text-cyan-300" />
            <span>{countdown}</span>
          </div>
        </div>

        {/* Sender Identity & Message */}
        <div className="px-3.5 py-3 flex flex-col gap-2.5">
          <div className="flex items-center gap-3">
            <PlayerAvatarSvg
              className="w-12 h-12 rounded-xl shrink-0"
              avatarStyle={invite.fromAvatarId}
              avatarId={invite.fromEquippedAvatarId}
              frameId={invite.fromEquippedAvatarFrameId}
              photoUrl={invite.fromAvatarSource === 'preset' ? '' : invite.fromPhotoUrl}
            />
            <div className="min-w-0 flex-1 leading-tight">
              <p className="text-sm font-black uppercase tracking-wide text-white truncate">
                {invite.fromName}
              </p>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-cyan-300 tabular-nums mt-0.5">
                LVL {invite.fromLevel} · Ready to Race
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-[#040c1a]/90 border border-cyan-400/25 px-3 py-2">
            <p className="text-xs font-semibold text-slate-100 leading-snug break-words">
              &ldquo;{invite.message}&rdquo;
            </p>
          </div>

          {/* Actions: Accept / Decline */}
          <div className="grid grid-cols-2 gap-2 pt-0.5">
            <button
              type="button"
              data-testid="invite-decline-btn"
              disabled={busy}
              onClick={() => onDecline(invite)}
              className="h-9 rounded-xl bg-rose-500/18 hover:bg-rose-500/32 border border-rose-400/60 text-rose-100 text-[11px] font-black uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 active:scale-[0.98] transition-all"
            >
              <X className="w-4 h-4 shrink-0" />
              <span>Decline</span>
            </button>
            <button
              type="button"
              data-testid="invite-accept-btn"
              disabled={busy}
              onClick={() => onAccept(invite)}
              className="h-9 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 border border-emerald-200/80 text-slate-950 text-[11px] font-black uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-[0_0_16px_rgba(52,211,153,0.4)] active:scale-[0.98] transition-all"
            >
              <Check className="w-4 h-4 shrink-0 stroke-[3]" />
              <span>Accept</span>
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}

interface OutgoingGameInviteBannerProps {
  invite: GameInviteRecord;
  busy?: boolean;
  onCancel: (inviteId: string) => void;
}

/**
 * Compact tactical banner shown to the sender while waiting for their friend
 * to accept or decline a direct 1v1 invite.
 */
export function OutgoingGameInviteBanner({
  invite,
  busy = false,
  onCancel,
}: OutgoingGameInviteBannerProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 500);
    return () => window.clearInterval(id);
  }, [invite.inviteId]);

  const countdown = formatGameInviteCountdown(invite.createdAtMs, nowMs);

  return (
    <aside
      data-testid="outgoing-game-invite-banner"
      role="status"
      aria-live="polite"
      className="fixed top-3 left-1/2 -translate-x-1/2 z-[58] w-[calc(100vw-24px)] max-w-md pointer-events-auto"
    >
      <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#07152c]/95 border border-cyan-300/65 shadow-[0_14px_38px_rgba(0,0,0,0.82)] backdrop-blur-md">
        <Swords className="w-4 h-4 text-cyan-300 shrink-0 animate-pulse" />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="text-[11px] font-black uppercase tracking-wider text-white truncate">
            Invite Sent · {invite.toName}
          </p>
          <p className="text-[10px] font-bold text-cyan-200/85 tabular-nums truncate">
            Waiting for Accept / Decline · {countdown}
          </p>
        </div>
        <button
          type="button"
          data-testid="outgoing-invite-cancel-btn"
          disabled={busy}
          onClick={() => onCancel(invite.inviteId)}
          className="px-2.5 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/60 text-rose-100 text-[10px] font-black uppercase tracking-wider whitespace-nowrap cursor-pointer disabled:opacity-50 shrink-0"
        >
          Cancel
        </button>
      </div>
    </aside>
  );
}
