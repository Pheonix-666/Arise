import { describe, it, expect } from 'vitest';
import { buildRecapSummary } from './recap';
import { UserFitnessProfile, UserProfile, WorkoutSession, Quest } from '@/types';

describe('buildRecapSummary', () => {
  const now = new Date('2026-12-07T12:00:00Z').getTime();

  const user: UserProfile = {
    uid: 'u1',
    displayName: 'Hunter',
    level: 14,
    xp: 200,
    totalXp: 4200,
    rank: 'D',
    createdAt: 1,
  };

  const fitnessProfile: UserFitnessProfile = {
    activeProgramId: 'full_body_3x',
    currentProgramWeek: 2,
    currentProgramDayIndex: 1,
    currentStreak: 5,
    longestStreak: 9,
    totalSessionsLogged: 12,
    lifetimeFitnessXp: 4200,
    stats: { STR: 22, VIT: 18, AGI: 29, SENSE: 14 },
    statXpProgress: { STR: 0, VIT: 0, AGI: 0, SENSE: 0 },
    shadowRoster: [],
  };

  it('aggregates weekly sessions, proof-of-progress ratio, quests, and top stat', () => {
    const sessions: WorkoutSession[] = [
      {
        id: 'w1',
        date: '2026-12-06T10:00:00Z',
        durationSeconds: 1800,
        xpEarned: { STR: 120 },
        totalXp: 240,
        prsHit: [],
        synced: true,
        sets: [
          { exerciseId: 'push_up', setIndex: 0, weight: 0, reps: 25, completedAt: now, verification: 'camera' },
          { exerciseId: 'bench_press', setIndex: 1, weight: 80, reps: 8, completedAt: now, verification: 'manual' },
        ],
      },
      {
        id: 'old',
        date: '2026-10-01T10:00:00Z', // outside 7d & 30d window
        durationSeconds: 1200,
        xpEarned: { STR: 50 },
        totalXp: 100,
        prsHit: [],
        synced: true,
        sets: [{ exerciseId: 'squat', setIndex: 0, weight: 100, reps: 5, completedAt: 1 }],
      },
    ];

    const quests: Quest[] = [
      {
        id: 'q1',
        title: 'Hydrate',
        description: '',
        difficulty: 'E',
        xpReward: 50,
        completed: true,
        type: 'daily',
        category: 'Body',
        lastCompletedDate: '2026-12-06',
        streak: 3,
        order: 0,
        createdAt: 1,
      },
    ];

    const recap = buildRecapSummary({
      period: 'week',
      sessions,
      quests,
      martialSessions: [{ completedAt: now - 86400000, repsCompleted: 40, verification: 'camera', xpEarned: 80 }],
      user,
      fitnessProfile,
      nowMs: now,
    });

    expect(recap.totalWorkouts).toBe(1);
    expect(recap.totalMartial).toBe(1);
    expect(recap.totalVolumeKg).toBe(640);
    expect(recap.totalReps).toBe(73);
    expect(recap.cameraVerifiedSets).toBe(2);
    expect(recap.manualSets).toBe(1);
    expect(recap.verifiedPercent).toBe(67);
    expect(recap.questsCleared).toBe(1);
    expect(recap.totalXpEarned).toBe(320);
    expect(recap.topStat).toBe('AGI');
    expect(recap.streakDays).toBe(5);
  });
});
