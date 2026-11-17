import React from 'react';
import type { User } from 'firebase/auth';
import { Check, Loader2, Shield, Swords, Users, X } from 'lucide-react';
import {
  computeTeamSummary,
  SQUAD_SLOTS,
  SQUAD_WIN_BONUS_COINS,
  type SquadMatchState,
  type SquadSlot,
  type SquadTeamId,
} from '../game/squadMatch';
import type { DifficultyId, PersistentSaveData } from '../game/types';
import { PlayerAvatarSvg } from './GameIcons';

interface SquadMatchModalProps {
  save: PersistentSaveData;
  roster: SquadMatchState;
  authUser: User | null;
  connectingRoom: boolean;
  difficulty: DifficultyId;
  onSelectTeamSlot: (team: SquadTeamId, slot: SquadSlot) => void;
  onLaunchMatch: () => void;
  onCancel: () => void;
}

export function SquadMatchModal({
  save,
  roster,
  authUser,
  connectingRoom,
  difficulty,
  onSelectTeamSlot,
  onLaunchMatch,
  onCancel,
}: SquadMatchModalProps) {
  const alphaSummary = computeTeamSummary(roster.runners, 'alpha');
  const bravoSummary = computeTeamSummary(roster.runners, 'bravo');

  const renderTeamColumn = (teamId: SquadTeamId, label: string, members: typeof alphaSummary.members) => {
    const isAlpha = teamId === 'alpha';
    const isUserTeam = roster.userTeam === teamId;
    const accentBorder = isAlpha ? 'border-cyan-400/65' : 'border-rose-400/65';
    const headerAccent = isAlpha ? 'text-cyan-300' : 'text-rose-300';
    const badgeBg = isAlpha ? 'bg-cyan-400 text-slate-950' : 'bg-rose-500 text-white';

    return (
      <div
        className={`rounded-xl bg-[#091127] border p-3 sm:p-3.5 flex flex-col gap-2.5 ${
          isUserTeam ? accentBorder : 'border-slate-700/70'
        }`}
      >
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <span className={`text-xs sm:text-sm font-black uppercase tracking-wider ${headerAccent}`}>
              {label}
            </span>
            {isUserTeam && (
              <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-black uppercase">
                YOUR TEAM
              </span>
            )}
          </div>
          <button
            type="button"
            data-testid={`select-team-${teamId}`}
            onClick={() => {
              const firstFree =
                SQUAD_SLOTS.find((s) => {
                  const slotRunner = members.find((m) => m.slot === s);
                  return !slotRunner || !slotRunner.isHuman || slotRunner.isLocalPlayer;
                }) ?? 1;
              onSelectTeamSlot(teamId, firstFree);
            }}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-black uppercase tracking-wide transition-colors cursor-pointer whitespace-nowrap ${
              isUserTeam
                ? `${badgeBg}`
                : 'bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200'
            }`}
          >
            {isUserTeam ? 'Selected' : 'Join Squad'}
          </button>
        </div>

        <div className="flex flex-col gap-1.5">
          {members.map((member) => {
            const occupiedByOtherHuman = member.isHuman && !member.isLocalPlayer;
            return (
              <button
                key={`${teamId}_${member.slot}`}
                type="button"
                disabled={occupiedByOtherHuman}
                data-testid={`slot-${teamId}-${member.slot}`}
                onClick={() => onSelectTeamSlot(teamId, member.slot)}
                className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-left transition-colors ${
                  member.isLocalPlayer
                    ? isAlpha
                      ? 'bg-cyan-500/20 border-cyan-400 text-white'
                      : 'bg-rose-500/20 border-rose-400 text-white'
                    : occupiedByOtherHuman
                      ? 'bg-[#0b1530] border-emerald-500/40 text-slate-200 cursor-not-allowed'
                      : 'bg-[#060c1c] border-slate-800 hover:border-slate-600 text-slate-300 cursor-pointer'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-black tabular-nums shrink-0 ${
                      member.isLocalPlayer
                        ? 'bg-amber-400 text-slate-950'
                        : isAlpha
                          ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/50'
                          : 'bg-rose-500/25 text-rose-200 border border-rose-400/50'
                    }`}
                  >
                    {member.slot}
                  </span>
                  <PlayerAvatarSvg
                    className="w-7 h-7 shrink-0"
                    avatarStyle={member.avatarId}
                    photoUrl={
                      member.isLocalPlayer && save.avatarSource === 'google' ? save.photoUrl : ''
                    }
                  />
                  <div className="flex flex-col min-w-0 leading-tight">
                    <span className="text-xs font-black uppercase truncate">
                      {member.playerName}
                      {member.isLocalPlayer ? ' (YOU)' : ''}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400 truncate">
                      {member.title}
                    </span>
                  </div>
                </div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider shrink-0">
                  {member.isLocalPlayer ? (
                    <span className="text-amber-300 flex items-center gap-1">
                      <Check className="w-3 h-3" />
                      Ready
                    </span>
                  ) : member.isHuman ? (
                    <span className="text-emerald-300">ONLINE</span>
                  ) : (
                    <span className="text-slate-500">SQUAD BOT</span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/84 p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="squad-match-title"
    >
      <div className="w-full max-w-3xl rounded-2xl bg-[#070d1f] border border-cyan-400/50 p-4 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.9)] flex flex-col gap-4 my-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/60 flex items-center justify-center shrink-0">
              <Swords className="w-5 h-5 text-cyan-300" />
            </div>
            <div className="min-w-0">
              <h2
                id="squad-match-title"
                className="text-lg sm:text-2xl font-black uppercase tracking-wide text-white leading-tight truncate"
              >
                Online 4v4 Squad Matching
              </h2>
              <p className="text-xs font-semibold text-slate-300 flex items-center gap-2 flex-wrap mt-0.5">
                <span className="text-cyan-300">
                  {connectingRoom
                    ? 'Matching online players...'
                    : authUser
                      ? roster.matchId
                        ? `Live Room Connected · 8/8 Runners Locked`
                        : '4v4 Squad Lobby Ready'
                      : 'Squad Arena Matched · 8/8 Runners Locked'}
                </span>
                <span className="text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span className="uppercase text-amber-300 font-bold">{difficulty} Mode</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            aria-label="Back to Menu"
            className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Team Alpha (1-4) vs Team Bravo (1-4) Selection Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {renderTeamColumn('alpha', 'Team Alpha (Blue)', alphaSummary.members)}
          {renderTeamColumn('bravo', 'Team Bravo (Red)', bravoSummary.members)}
        </div>

        {/* Match Elimination Rule + Player Info Strip */}
        <div className="rounded-xl bg-[#0b132b] border border-slate-700/70 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-slate-200">
            <Shield className="w-4 h-4 text-amber-300 shrink-0" />
            <span>
              <strong className="text-white">Elimination Rule:</strong> First team with all 4
              players out loses · Last squad standing wins{' '}
              <span className="text-amber-300 font-bold">+{SQUAD_WIN_BONUS_COINS} Coins</span>
            </span>
          </div>
          <span className="text-[11px] font-bold uppercase text-cyan-300 whitespace-nowrap shrink-0 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" />
            Playing as {save.playerName}
          </span>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 font-bold uppercase tracking-wider text-xs sm:text-sm cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="button"
            data-testid="launch-squad-match-btn"
            data-start="true"
            disabled={connectingRoom}
            onClick={onLaunchMatch}
            className="flex-1 sm:flex-initial px-6 py-3 rounded-xl bg-cyan-400 hover:bg-cyan-300 active:scale-[0.99] disabled:opacity-70 text-slate-950 font-black uppercase tracking-wider text-sm shadow-[0_0_24px_rgba(34,211,238,0.4)] flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            {connectingRoom ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Swords className="w-4 h-4" />
            )}
            <span>{connectingRoom ? 'Matching Squad...' : 'Start 4v4 Match'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
