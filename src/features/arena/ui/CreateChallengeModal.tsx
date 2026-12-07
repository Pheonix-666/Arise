'use client';

import React, { useState } from 'react';
import BottomSheet from '@/shared/ui/BottomSheet';
import { Challenge, ChallengeCategory, ChallengeMode } from '../contracts';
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
  const [category, setCategory] = useState<ChallengeCategory>('fitness');
  const [title, setTitle] = useState('');
  const [exercise, setExercise] = useState('push_up');
  const [mode, setMode] = useState<ChallengeMode>('milestone');
  const [targetCount, setTargetCount] = useState(100);
  const [durationSeconds, setDurationSeconds] = useState(60);
  const [days, setDays] = useState(7);
  const [stake, setStake] = useState('');
  const [rules, setRules] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleCategoryChange = (next: ChallengeCategory) => {
    setCategory(next);
    if (next === 'fitness') {
      setExercise('push_up');
      setMode('milestone');
      setTargetCount(100);
    } else if (next === 'martial') {
      setExercise('martial_sessions');
      setMode('milestone');
      setTargetCount(5);
    } else if (next === 'productivity') {
      setExercise('daily_tasks');
      setMode('milestone');
      setTargetCount(15);
    } else {
      setExercise('habit_streak');
      setMode('streak');
      setTargetCount(7);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const now = Date.now();
      await onCreate({
        creatorId,
        category,
        title: title.trim() || undefined,
        exercise,
        mode,
        targetCount: Math.max(1, targetCount),
        rules: rules.trim() || undefined,
        stake: stake.trim() || undefined,
        participantProgress: { [creatorId]: 0 },
        durationSeconds,
        startsAt: new Date(now).toISOString(),
        endsAt: new Date(now + days * 86400000).toISOString(),
      });
      setTitle('');
      setStake('');
      setRules('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title="ISSUE CHALLENGE">
      <form onSubmit={handleSubmit} className="ar-form">
        <div>
          <label className="ar-label">CHALLENGE CATEGORY</label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
            {(['fitness', 'martial', 'productivity', 'habit'] as ChallengeCategory[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => handleCategoryChange(cat)}
                style={{
                  minHeight: 40,
                  borderRadius: 8,
                  border: category === cat ? '1px solid #00f2ff' : '1px solid rgba(255,255,255,0.12)',
                  background: category === cat ? 'rgba(0,242,255,0.14)' : '#111722',
                  color: category === cat ? '#00f2ff' : '#94a3b8',
                  fontSize: 11,
                  fontWeight: 700,
                  textTransform: 'capitalize',
                  cursor: 'pointer',
                }}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="ar-label">CHALLENGE TITLE</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. 100 Push-Ups This Week / 7-Day Streak"
            className="ar-input"
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <div>
            <label className="ar-label">TRACKED ACTIVITY</label>
            <select
              value={exercise}
              onChange={(e) => setExercise(e.target.value)}
              className="ar-input"
            >
              {category === 'fitness' && (
                <>
                  <option value="push_up">Push-Ups (Camera/Set)</option>
                  <option value="squat">Squats (Camera/Set)</option>
                  <option value="sit_up">Sit-Ups (Camera/Set)</option>
                </>
              )}
              {category === 'martial' && (
                <>
                  <option value="martial_sessions">Martial Sessions</option>
                  <option value="boxing_punches">Boxing Punches</option>
                  <option value="taekwondo_kicks">Taekwondo Kicks</option>
                </>
              )}
              {category === 'productivity' && <option value="daily_tasks">Completed Tasks</option>}
              {category === 'habit' && <option value="habit_streak">Consecutive Days</option>}
            </select>
          </div>

          <div>
            <label className="ar-label">TARGET GOAL</label>
            <input
              type="number"
              min={1}
              value={targetCount}
              onChange={(e) => setTargetCount(Number(e.target.value))}
              className="ar-input"
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <div>
            <label className="ar-label">WINDOW</label>
            <select value={days} onChange={(e) => setDays(Number(e.target.value))} className="ar-input">
              <option value={1}>24 Hours</option>
              <option value={3}>3 Days</option>
              <option value={7}>7 Days (1 Week)</option>
              <option value={14}>14 Days</option>
            </select>
          </div>
          <div>
            <label className="ar-label">MODE</label>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as ChallengeMode)}
              className="ar-input"
            >
              <option value="milestone">Target Total</option>
              <option value="timed">Timed Camera Sprint</option>
              <option value="max">Max Reps</option>
              <option value="streak">Daily Streak</option>
            </select>
          </div>
        </div>

        {mode === 'timed' && (
          <div>
            <label className="ar-label">SPRINT TIMER (SECONDS)</label>
            <select
              value={durationSeconds}
              onChange={(e) => setDurationSeconds(Number(e.target.value))}
              className="ar-input"
            >
              <option value={30}>30 Seconds</option>
              <option value={60}>60 Seconds</option>
              <option value={120}>120 Seconds</option>
            </select>
          </div>
        )}

        <div>
          <label className="ar-label">FRIENDLY BET / FORFEIT / REWARD (OPTIONAL)</label>
          <input
            type="text"
            value={stake}
            onChange={(e) => setStake(e.target.value)}
            placeholder="e.g. Loser buys protein shakes / 50 penalty burpees"
            className="ar-input"
          />
        </div>

        <div>
          <label className="ar-label">RULES (OPTIONAL)</label>
          <input
            type="text"
            value={rules}
            onChange={(e) => setRules(e.target.value)}
            placeholder="e.g. Full lockout required on every rep"
            className="ar-input"
          />
        </div>

        <button type="submit" disabled={submitting} className="ar-submit-btn">
          <Swords size={16} />
          <span>{submitting ? 'Broadcasting...' : 'Create Challenge'}</span>
        </button>
      </form>
    </BottomSheet>
  );
};
