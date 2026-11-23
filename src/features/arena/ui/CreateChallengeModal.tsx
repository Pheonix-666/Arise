'use client';

import React, { useState } from 'react';
import BottomSheet from '@/shared/ui/BottomSheet';
import { Challenge, ChallengeMode } from '@/features/social/contracts';
import { Swords } from 'lucide-react';

interface CreateChallengeModalProps {
  isOpen: boolean;
  onClose: () => void;
  creatorId: string;
  onCreate: (data: Omit<Challenge, 'id' | 'createdAt' | 'status'>) => Promise<unknown>;
}

export const CreateChallengeModal: React.FC<CreateChallengeModalProps> = ({
  isOpen,
  onClose,
  creatorId,
  onCreate,
}) => {
  const [exercise, setExercise] = useState('push_up');
  const [mode, setMode] = useState<ChallengeMode>('timed');
  const [durationSeconds, setDurationSeconds] = useState(60);
  const [days, setDays] = useState(3);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const now = Date.now();
      await onCreate({
        creatorId,
        exercise,
        mode,
        durationSeconds,
        startsAt: new Date(now).toISOString(),
        endsAt: new Date(now + days * 86400000).toISOString(),
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title="ISSUE ARENA CHALLENGE">
      <form onSubmit={handleSubmit} className="space-y-4 text-slate-200">
        <div>
          <label className="block text-xs font-mono font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
            Objective Exercise
          </label>
          <select
            value={exercise}
            onChange={(e) => setExercise(e.target.value)}
            className="w-full px-3 py-2.5 bg-black/70 border border-slate-700 rounded-xl text-xs font-mono text-slate-100 focus:outline-none focus:border-cyan-400"
          >
            <option value="push_up">Push-Up (Chest / Core)</option>
            <option value="squat">Squat (Legs / Power)</option>
            <option value="sit_up">Sit-Up (Core Endurance)</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-mono font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Protocol Mode
            </label>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as ChallengeMode)}
              className="w-full px-3 py-2.5 bg-black/70 border border-slate-700 rounded-xl text-xs font-mono text-slate-100 focus:outline-none focus:border-cyan-400"
            >
              <option value="timed">Timed Speed</option>
              <option value="max">Max Volume</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-mono font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Timer Limit
            </label>
            <select
              value={durationSeconds}
              onChange={(e) => setDurationSeconds(Number(e.target.value))}
              className="w-full px-3 py-2.5 bg-black/70 border border-slate-700 rounded-xl text-xs font-mono text-slate-100 focus:outline-none focus:border-cyan-400"
            >
              <option value={30}>30 Seconds</option>
              <option value={60}>60 Seconds</option>
              <option value={120}>120 Seconds</option>
              <option value={180}>180 Seconds</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-mono font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
            Challenge Duration Window
          </label>
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="w-full px-3 py-2.5 bg-black/70 border border-slate-700 rounded-xl text-xs font-mono text-slate-100 focus:outline-none focus:border-cyan-400"
          >
            <option value={1}>24 Hours (Sprint)</option>
            <option value={3}>3 Days (Standard)</option>
            <option value={7}>7 Days (War)</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="flex items-center justify-center gap-2 w-full min-h-[48px] px-4 py-3 bg-gradient-to-r from-rose-600 to-red-700 hover:from-rose-500 hover:to-red-600 text-white font-bold rounded-xl shadow-lg shadow-rose-950/30 transition-all text-xs uppercase tracking-wider"
        >
          <Swords className="w-4 h-4" />
          {submitting ? 'Broadcasting...' : 'Broadcast Challenge'}
        </button>
      </form>
    </BottomSheet>
  );
};
