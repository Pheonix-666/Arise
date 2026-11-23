import { describe, it, expect } from 'vitest';
import { WorkoutSession } from '@/types';
import {
  dailySummary,
  weeklySummary,
  monthlySummary,
  exerciseHistory,
  toLocalDateString,
  calcOneRepMax,
} from './history';

const MOCK_SESSIONS: WorkoutSession[] = [
  {
    id: 's1',
    date: '2026-11-20',
    durationSeconds: 2400,
    totalXp: 350,
    prsHit: ['bench_press'],
    synced: true,
    sets: [
      { exerciseId: 'bench_press', setIndex: 0, weight: 80, reps: 10, completedAt: 1000 },
      { exerciseId: 'bench_press', setIndex: 1, weight: 80, reps: 10, completedAt: 1100 },
      { exerciseId: 'pull_up', setIndex: 2, weight: 0, reps: 12, completedAt: 1200 },
    ],
    xpEarned: { STR: 350 },
  },
  {
    id: 's2',
    date: '2026-11-22T14:30:00',
    durationSeconds: 1800,
    totalXp: 200,
    prsHit: [],
    synced: true,
    sets: [
      { exerciseId: 'squat', setIndex: 0, weight: 100, reps: 5, completedAt: 2000 },
      { exerciseId: 'plank', setIndex: 1, weight: 0, reps: 1, durationSeconds: 60, completedAt: 2100 },
    ],
    xpEarned: { VIT: 200 },
  },
  {
    id: 's3_cross_month',
    date: '2026-12-01',
    durationSeconds: 1500,
    totalXp: 150,
    prsHit: ['squat'],
    synced: true,
    sets: [
      { exerciseId: 'squat', setIndex: 0, weight: 110, reps: 5, completedAt: 3000 },
    ],
    xpEarned: { VIT: 150 },
  },
];

describe('Training History Domain', () => {
  it('correctly derives dailySummary for an active day', () => {
    const summary = dailySummary('2026-11-20', MOCK_SESSIONS);

    expect(summary.date).toBe('2026-11-20');
    expect(summary.isActiveDay).toBe(true);
    expect(summary.sessionsCount).toBe(1);
    expect(summary.totalSets).toBe(3);
    expect(summary.totalReps).toBe(32); // 10 + 10 + 12
    expect(summary.totalVolumeKg).toBe(1600); // 80*10 + 80*10 = 1600
    expect(summary.totalDurationSeconds).toBe(2400);
    expect(summary.totalXp).toBe(350);
    expect(summary.prsHit).toEqual(['bench_press']);
    expect(summary.muscleGroupSets.Chest).toBe(2);
    expect(summary.muscleGroupSets.Back).toBe(1);
  });

  it('correctly derives dailySummary for an empty day', () => {
    const summary = dailySummary('2026-11-21', MOCK_SESSIONS);
    expect(summary.isActiveDay).toBe(false);
    expect(summary.sessionsCount).toBe(0);
    expect(summary.totalSets).toBe(0);
    expect(summary.totalVolumeKg).toBe(0);
    expect(summary.prsHit).toEqual([]);
  });

  it('correctly aggregates weeklySummary over 7 local days', () => {
    const week = weeklySummary('2026-11-16', MOCK_SESSIONS); // Mon Nov 16 to Sun Nov 22

    expect(week.weekStartDate).toBe('2026-11-16');
    expect(week.weekEndDate).toBe('2026-11-22');
    expect(week.sessionsCount).toBe(2); // s1 and s2
    expect(week.activeDaysCount).toBe(2);
    expect(week.totalSets).toBe(5);
    expect(week.totalVolumeKg).toBe(2100); // 1600 (s1) + 500 (s2: 100*5)
    expect(week.prsHit).toEqual(['bench_press']);
  });

  it('correctly respects monthlySummary boundary', () => {
    const novSummary = monthlySummary(2026, 11, MOCK_SESSIONS);
    expect(novSummary.sessionsCount).toBe(2);
    expect(novSummary.activeDays).toEqual(['2026-11-20', '2026-11-22']);
    expect(novSummary.totalSets).toBe(5);

    const decSummary = monthlySummary(2026, 12, MOCK_SESSIONS);
    expect(decSummary.sessionsCount).toBe(1);
    expect(decSummary.activeDays).toEqual(['2026-12-01']);
    expect(decSummary.totalSets).toBe(1);
    expect(decSummary.totalVolumeKg).toBe(550); // 110*5
  });

  it('derives exerciseHistory with best set and 1RM trend', () => {
    const squatHistory = exerciseHistory('squat', MOCK_SESSIONS);

    expect(squatHistory.exerciseId).toBe('squat');
    expect(squatHistory.totalTimesTrained).toBe(2);
    expect(squatHistory.lastTrainedDate).toBe('2026-12-01');
    expect(squatHistory.allTimeBestWeight).toBe(110);
    expect(squatHistory.oneRepMaxTrend.length).toBe(2);

    // Epley 110 * (1 + 5/30) = 110 * 1.1667 = 128.3
    const best1RM = calcOneRepMax(110, 5);
    expect(best1RM).toBe(128.3);
    expect(squatHistory.bestEstimated1RM).toBe(128.3);
  });

  it('safely extracts local date strings without UTC boundary shifts', () => {
    expect(toLocalDateString('2026-11-20')).toBe('2026-11-20');
    expect(toLocalDateString(new Date(2026, 10, 20))).toBe('2026-11-20');
  });
});
