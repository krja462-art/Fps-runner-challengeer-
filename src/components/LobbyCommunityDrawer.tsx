import React, { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Crown,
  Loader2,
  MessageSquare,
  Send,
  Trophy,
  X,
} from 'lucide-react';
import {
  formatChatTimestamp,
  MAX_CHAT_MESSAGE_LENGTH,
  type DailyLeaderboardRow,
  type LobbyChatMessage,
} from '../game/community';
import type { PersistentSaveData } from '../game/types';
import { GoogleMarkSvg, PlayerAvatarSvg } from './GameIcons';

interface LobbyChatPanelProps {
  messages: LobbyChatMessage[];
  save: PersistentSaveData;
  authUser: User | null;
  chatError: string | null;
  sending: boolean;
  onSendMessage: (text: string) => Promise<void> | void;
  onSignIn: () => void;
  onClose: () => void;
}

export function LobbyChatPanel({
  messages,
  save,
  authUser,
  chatError,
  sending,
  onSendMessage,
  onSignIn,
  onClose,
}: LobbyChatPanelProps) {
  const [draft, setDraft] = useState('');
  const listRef = useRef<HTMLDivElement | null>(null);
  const isVerifiedGoogle = Boolean(authUser?.emailVerified);

  useEffect(() => {
    const el = listRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || sending) return;
    setDraft('');
    await onSendMessage(trimmed);
  };

  return (
    <section
      data-testid="lobby-chat-drawer"
      role="dialog"
      aria-label="Global Runner Chat"
      className="pointer-events-auto w-full max-w-md rounded-2xl bg-[#070d1c]/95 border border-cyan-400/50 p-3 sm:p-3.5 shadow-[0_14px_40px_rgba(0,0,0,0.85)] flex flex-col gap-2.5 max-h-[52vh]"
    >
      <div className="flex items-center justify-between border-b border-slate-700/60 pb-2">
        <div className="flex items-center gap-2 min-w-0">
          <MessageSquare className="w-4 h-4 text-cyan-400 shrink-0" />
          <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-cyan-300 truncate">
            Global Runner Chat
          </span>
          <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-[9px] font-black uppercase tracking-wider text-emerald-300">
            {isVerifiedGoogle ? 'LIVE' : 'PREVIEW'}
          </span>
        </div>
        <button
          type="button"
          aria-label="Close Chat"
          onClick={(e) => {
            e.currentTarget.blur();
            onClose();
          }}
          className="w-7 h-7 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div
        ref={listRef}
        data-testid="chat-messages-list"
        className="flex-1 min-h-[150px] max-h-[260px] overflow-y-auto flex flex-col gap-2.5 pr-1"
      >
        {messages.length === 0 ? (
          <div className="h-full min-h-[130px] flex flex-col items-center justify-center text-center px-4 py-4 rounded-xl bg-[#0b1328]/70 border border-slate-800">
            <MessageSquare className="w-6 h-6 text-cyan-400/60 mb-1.5" />
            <p className="text-xs font-bold text-slate-300">
              No messages in Global Chat yet.
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {isVerifiedGoogle
                ? 'Send a message to greet online runners!'
                : 'Sign in with Google or send a quick preview message.'}
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isSelf =
              Boolean(authUser && msg.uid === authUser.uid) ||
              (!authUser && msg.uid === 'local_guest');
            return (
              <div
                key={msg.messageId}
                data-testid="chat-message-item"
                className="flex items-start gap-2.5"
              >
                <PlayerAvatarSvg
                  className="w-9 h-9 shrink-0 mt-0.5"
                  avatarStyle={msg.senderAvatarId}
                  photoUrl={msg.senderPhotoUrl}
                />
                <div className="min-w-0 flex-1 flex flex-col gap-1">
                  {/* Sender Nickname on Top + Timestamp */}
                  <div className="flex items-center gap-1.5 flex-wrap leading-none">
                    <span
                      className={`text-[11px] font-black uppercase tracking-wider truncate max-w-[180px] ${
                        isSelf ? 'text-amber-300' : 'text-cyan-300'
                      }`}
                    >
                      {msg.senderName}
                    </span>
                    {isSelf && (
                      <span className="px-1 py-0.5 rounded bg-amber-400/15 border border-amber-400/40 text-[8px] font-black uppercase text-amber-200">
                        YOU
                      </span>
                    )}
                    <span className="text-[9px] font-semibold text-slate-500 tabular-nums ml-auto">
                      {formatChatTimestamp(msg.createdAtMs)}
                    </span>
                  </div>
                  {/* Message Bubble Below / Beside Sender */}
                  <div
                    className={`rounded-xl px-3 py-1.5 text-xs sm:text-[13px] leading-snug break-words border ${
                      isSelf
                        ? 'bg-[#10243f] border-cyan-400/45 text-white'
                        : 'bg-[#0b1328] border-slate-700/80 text-slate-100'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {!isVerifiedGoogle && (
        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-amber-500/10 border border-amber-400/35">
          <span className="text-[10px] sm:text-[11px] font-semibold text-amber-200 leading-tight">
            Sign in with Google for live cross-player chat sync.
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onSignIn();
            }}
            className="px-2.5 py-1 rounded-lg bg-white hover:bg-cyan-50 text-slate-950 text-[10px] font-black uppercase tracking-wide flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <GoogleMarkSvg className="w-3 h-3" />
            <span>Google</span>
          </button>
        </div>
      )}

      {chatError && (
        <p className="text-[11px] font-semibold text-rose-300 px-2">{chatError}</p>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} className="flex items-center gap-2">
        <PlayerAvatarSvg
          className="w-8 h-8 shrink-0 hidden sm:block"
          avatarStyle={save.avatarStyle}
          photoUrl={save.avatarSource === 'google' ? save.photoUrl : ''}
        />
        <input
          type="text"
          data-testid="chat-message-input"
          value={draft}
          maxLength={MAX_CHAT_MESSAGE_LENGTH}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={
            isVerifiedGoogle ? 'Message online runners...' : 'Preview message (or sign in)...'
          }
          className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-[#0b1328] border border-cyan-400/45 focus:border-amber-300 focus:outline-none text-xs sm:text-sm text-white placeholder:text-slate-500"
        />
        <button
          type="submit"
          data-testid="chat-send-btn"
          disabled={sending || !draft.trim()}
          aria-label="Send Message"
          className="px-3 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 disabled:opacity-45 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center gap-1 shrink-0 cursor-pointer"
        >
          {sending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </section>
  );
}

interface DailyLeaderboardModalProps {
  entries: DailyLeaderboardRow[];
  todayDateKey: string;
  authUser: User | null;
  onSignIn: () => void;
  onClose: () => void;
}

export function DailyLeaderboardModal({
  entries,
  todayDateKey,
  authUser,
  onSignIn,
  onClose,
}: DailyLeaderboardModalProps) {
  return (
    <section
      data-testid="leaderboard-modal"
      role="dialog"
      aria-label="Today's Distance Leaderboard"
      className="pointer-events-auto w-full max-w-md rounded-2xl bg-[#070d1c]/96 border border-amber-400/45 p-3.5 sm:p-4 shadow-[0_14px_40px_rgba(0,0,0,0.88)] flex flex-col gap-3 max-h-[58vh]"
    >
      <div className="flex items-center justify-between border-b border-slate-700/60 pb-2">
        <div className="flex flex-col">
          <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-amber-400" />
            Today&apos;s Distance Leaderboard
          </span>
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Ranked by Today&apos;s Run Distance · {todayDateKey}
          </span>
        </div>
        <button
          type="button"
          aria-label="Close Leaderboard"
          onClick={(e) => {
            e.currentTarget.blur();
            onClose();
          }}
          className="w-7 h-7 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto flex flex-col gap-2 pr-1">
        {entries.map((row, index) => {
          const rank = index + 1;
          const isTop1 = rank === 1;
          const isTop2 = rank === 2;
          const isTop3 = rank === 3;
          return (
            <div
              key={row.entryId}
              data-testid="leaderboard-row"
              className={`flex items-center gap-2.5 p-2 rounded-xl border ${
                row.isLocal
                  ? 'bg-[#0d223f] border-cyan-400/70 shadow-[0_0_16px_rgba(34,211,238,0.18)]'
                  : isTop1
                    ? 'bg-[#1c1608] border-amber-400/55'
                    : 'bg-[#0b1328] border-slate-700/75'
              }`}
            >
              <div
                className={`w-7 h-7 rounded-lg flex items-center justify-center font-black text-xs shrink-0 tabular-nums ${
                  isTop1
                    ? 'bg-amber-400 text-slate-950'
                    : isTop2
                      ? 'bg-slate-200 text-slate-950'
                      : isTop3
                        ? 'bg-amber-700 text-amber-100'
                        : 'bg-slate-800 text-slate-300'
                }`}
              >
                {isTop1 ? <Crown className="w-4 h-4" /> : `#${rank}`}
              </div>

              <PlayerAvatarSvg
                className="w-10 h-10 shrink-0"
                avatarStyle={row.avatarId}
                photoUrl={row.photoUrl}
              />

              <div className="min-w-0 flex-1 flex flex-col leading-tight">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs sm:text-sm font-black uppercase tracking-wide text-white truncate">
                    {row.playerName}
                  </span>
                  {row.isLocal && (
                    <span className="px-1.5 py-0.5 rounded bg-cyan-400/20 border border-cyan-400/50 text-[9px] font-black uppercase text-cyan-200 shrink-0">
                      YOU
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">
                  {row.title}
                </span>
              </div>

              <div className="text-right shrink-0 flex flex-col leading-tight">
                <span className="text-xs sm:text-sm font-black text-cyan-300 tabular-nums">
                  {row.todayDistance.toLocaleString()} m
                </span>
                <span className="text-[10px] font-bold text-amber-300/85 tabular-nums">
                  Best {row.bestDistance.toLocaleString()} m
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {!authUser?.emailVerified && (
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-700/60">
          <span className="text-[11px] font-semibold text-slate-300">
            Sign in with Google to compete globally today.
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onSignIn();
            }}
            className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-cyan-50 text-slate-950 text-[10px] font-black uppercase tracking-wide flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <GoogleMarkSvg className="w-3.5 h-3.5" />
            <span>Google Sign-In</span>
          </button>
        </div>
      )}
    </section>
  );
}
