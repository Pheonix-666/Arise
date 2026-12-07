'use client';

import React from 'react';
import BottomSheet from '@/shared/ui/BottomSheet';
import { LeaderboardEntry } from '../contracts';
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
      <div className="ar-form">
        <div style={{ textAlign: 'center' }}>
          <div className="ar-cat-pill">{challengeTitle}</div>
          <p className="ar-subtext" style={{ marginTop: 6 }}>
            Ranked leaderboard: verified optical &amp; competition entries.
          </p>
        </div>

        {entries.length === 0 ? (
          <div className="ar-card" style={{ textAlign: 'center' }}>
            <div className="ar-subtext">No verified entries recorded yet.</div>
          </div>
        ) : (
          entries.map((entry) => (
            <div
              key={entry.entryId}
              className="ar-card"
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div className="ar-shield-box">
                  {entry.leaderboardRank === 1 ? <Trophy size={15} /> : entry.leaderboardRank}
                </div>
                <div>
                  <div className="ar-hunter-name">
                    {entry.hunterName} ({entry.hunterRank}-Rank)
                  </div>
                  <div className="ar-subtext" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <span>Lv.{entry.hunterLevel}</span>
                    <ShieldCheck size={12} />
                    <span>{entry.verification.toUpperCase()}</span>
                  </div>
                </div>
              </div>

              <div style={{ textAlign: 'right', fontFamily: 'var(--font-mono)' }}>
                <div className="ar-hunter-name">{entry.reps} reps</div>
                <div className="ar-subtext" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Clock size={11} />
                  <span>{entry.durationSeconds}s</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </BottomSheet>
  );
};
