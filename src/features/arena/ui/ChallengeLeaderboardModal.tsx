'use client';

import React from 'react';
import BottomSheet from '@/shared/ui/BottomSheet';
import { LeaderboardEntry } from '@/features/social/contracts';
import { Trophy, ShieldCheck, Clock } from 'lucide-react';

interface ChallengeLeaderboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  challengeTitle: string;
  entries: LeaderboardEntry[];
}

export const ChallengeLeaderboardModal: React.FC<ChallengeLeaderboardModalProps> = ({
  isOpen,
  onClose,
  challengeTitle,
  entries,
}) => {
  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title="ARENA LEADERBOARD">
      <div className="space-y-4 text-slate-200">
        <div className="text-center pt-1">
          <div className="text-xs font-mono uppercase tracking-widest text-cyan-400 font-bold">
            {challengeTitle}
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Ranked leaderboard: only optical / competition-verified entries qualify.
          </p>
        </div>

        {entries.length === 0 ? (
          <div className="text-center p-8 bg-void-darker/60 border border-slate-800 rounded-xl text-xs text-slate-400 font-mono">
            No verified entries recorded yet. Be the first hunter to conquer this challenge!
          </div>
        ) : (
          <div className="space-y-2">
            {entries.map((entry) => (
              <div
                key={entry.entryId}
                className={`flex items-center justify-between p-3 rounded-xl border ${
                  entry.leaderboardRank === 1
                    ? 'bg-amber-950/30 border-amber-500/40 text-amber-200'
                    : 'bg-slate-900/60 border-slate-800 text-slate-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center font-black font-mono text-xs ${
                      entry.leaderboardRank === 1
                        ? 'bg-amber-500 text-slate-950 shadow-sm shadow-amber-500/50'
                        : entry.leaderboardRank === 2
                        ? 'bg-slate-300 text-slate-950'
                        : entry.leaderboardRank === 3
                        ? 'bg-amber-700 text-slate-100'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {entry.leaderboardRank === 1 ? <Trophy className="w-4 h-4 fill-current" /> : entry.leaderboardRank}
                  </div>

                  <div>
                    <div className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                      {entry.hunterName}
                      <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-cyan-950 text-cyan-300 border border-cyan-500/30">
                        Rank {entry.hunterRank}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono flex items-center gap-2 mt-0.5">
                      <span>Level {entry.hunterLevel}</span>
                      <span className="flex items-center gap-0.5 text-cyan-400">
                        <ShieldCheck className="w-3 h-3" />
                        {entry.verification.toUpperCase()}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="text-right font-mono">
                  <div className="text-sm font-black text-slate-100">
                    {entry.reps} <span className="text-[10px] font-normal text-slate-400">REPS</span>
                  </div>
                  <div className="text-[10px] text-slate-400 flex items-center justify-end gap-1">
                    <Clock className="w-2.5 h-2.5" />
                    {entry.durationSeconds}s
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </BottomSheet>
  );
};
