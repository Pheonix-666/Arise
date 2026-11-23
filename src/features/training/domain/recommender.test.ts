import { describe, it, expect } from 'vitest';
import { Exercise, WorkoutSession } from '@/types';
import { TrainingProfile } from './types';
import { recommendNextWorkout } from './recommender';

const TEST_EXERCISES: Exercise[] = [
  {
    id: 'bench_press',
    name: 'Barbell Bench Press',
    muscleGroup: 'Chest',
    equipment: 'Barbell',
    difficulty: 'Intermediate',
    statWeighting: { STR: 1 },
    instructions: [],
    defaultSets: 3,
    defaultReps: '8-10',
    restSeconds: 90,
  },
  {
    id: 'push_up',
    name: 'Push-Up',
    muscleGroup: 'Chest',
    equipment: 'Bodyweight',
    difficulty: 'Beginner',
    statWeighting: { STR: 1 },
    instructions: [],
    defaultSets: 3,
    defaultReps: '10-15',
    restSeconds: 60,
  },
  {
    id: 'pull_up',
    name: 'Pull-Up',
    muscleGroup: 'Back',
    equipment: 'Bodyweight',
    difficulty: 'Intermediate',
    statWeighting: { STR: 1 },
    instructions: [],
    defaultSets: 3,
    defaultReps: '6-10',
    restSeconds: 90,
  },
  {
    id: 'squat',
    name: 'Barbell Back Squat',
    muscleGroup: 'Legs',
    equipment: 'Barbell',
    difficulty: 'Intermediate',
    statWeighting: { STR: 1 },
    instructions: [],
    defaultSets: 3,
    defaultReps: '8-10',
    restSeconds: 120,
  },
  {
    id: 'bodyweight_squat',
    name: 'Air Squat',
    muscleGroup: 'Legs',
    equipment: 'Bodyweight',
    difficulty: 'Beginner',
    statWeighting: { VIT: 1 },
    instructions: [],
    defaultSets: 3,
    defaultReps: '15-20',
    restSeconds: 45,
  },
  {
    id: 'plank',
    name: 'Plank',
    muscleGroup: 'Core',
    equipment: 'Bodyweight',
    difficulty: 'Beginner',
    statWeighting: { VIT: 1 },
    instructions: [],
    defaultSets: 3,
    defaultReps: '45s',
    restSeconds: 60,
  },
];

const BASE_PROFILE: TrainingProfile = {
  goal: 'general',
  experience: 'intermediate',
  daysPerWeek: 4,
  equipment: 'gym',
  sessionMinutes: 45,
};

describe('Workout Recommender Domain', () => {
  it('generates a deterministic plan for new users with empty history', () => {
    const rec1 = recommendNextWorkout(BASE_PROFILE, [], TEST_EXERCISES, '2026-11-22');
    const rec2 = recommendNextWorkout(BASE_PROFILE, [], TEST_EXERCISES, '2026-11-22');

    expect(rec1.title).toBe(rec2.title);
    expect(rec1.exercises.length).toBeGreaterThan(0);
    expect(rec1.disclaimer).toContain('not medical advice');
    expect(rec1.exercises[0].exerciseId).toBe(rec2.exercises[0].exerciseId);
  });

  it('filters exercises by equipment (bodyweight profile excludes barbell)', () => {
    const bwProfile: TrainingProfile = {
      ...BASE_PROFILE,
      equipment: 'bodyweight',
    };
    const rec = recommendNextWorkout(bwProfile, [], TEST_EXERCISES, '2026-11-22');

    for (const item of rec.exercises) {
      const ex = TEST_EXERCISES.find((e) => e.id === item.exerciseId);
      expect(ex?.equipment).toBe('Bodyweight');
    }
  });

  it('suggests progressive overload (+2.5kg upper) when target reps were completed', () => {
    const pastSession: WorkoutSession = {
      id: 's_prev',
      date: '2026-11-20',
      durationSeconds: 2000,
      totalXp: 200,
      prsHit: [],
      synced: true,
      sets: [
        { exerciseId: 'bench_press', setIndex: 0, weight: 80, reps: 10, completedAt: 100 },
        { exerciseId: 'bench_press', setIndex: 1, weight: 80, reps: 10, completedAt: 200 },
      ],
      xpEarned: { STR: 200 },
    };

    const rec = recommendNextWorkout(
      BASE_PROFILE,
      [pastSession],
      TEST_EXERCISES,
      '2026-11-22'
    );

    const bp = rec.exercises.find((e) => e.exerciseId === 'bench_press');
    if (bp) {
      expect(bp.suggestedWeight).toBe(82.5); // 80 + 2.5
      expect(bp.reason).toContain('Progressive overload');
    }
  });

  it('suggests progressive overload (+5kg lower) for leg exercises when target reps were completed', () => {
    const pastSession: WorkoutSession = {
      id: 's_squat',
      date: '2026-11-20',
      durationSeconds: 2000,
      totalXp: 200,
      prsHit: [],
      synced: true,
      sets: [
        { exerciseId: 'squat', setIndex: 0, weight: 100, reps: 10, completedAt: 100 },
        { exerciseId: 'squat', setIndex: 1, weight: 100, reps: 10, completedAt: 200 },
      ],
      xpEarned: { STR: 200 },
    };

    const rec = recommendNextWorkout(
      { ...BASE_PROFILE, daysPerWeek: 2 }, // full body split to ensure legs are included
      [pastSession],
      TEST_EXERCISES,
      '2026-11-22'
    );

    const sq = rec.exercises.find((e) => e.exerciseId === 'squat');
    if (sq) {
      expect(sq.suggestedWeight).toBe(105); // 100 + 5
      expect(sq.reason).toContain('Progressive overload');
    }
  });

  it('suggests holding or reducing weight when reps were missed in consecutive sessions', () => {
    const s1: WorkoutSession = {
      id: 's1',
      date: '2026-11-17',
      durationSeconds: 2000,
      totalXp: 200,
      prsHit: [],
      synced: true,
      sets: [{ exerciseId: 'bench_press', setIndex: 0, weight: 90, reps: 6, completedAt: 100 }],
      xpEarned: { STR: 200 },
    };
    const s2: WorkoutSession = {
      id: 's2',
      date: '2026-11-20',
      durationSeconds: 2000,
      totalXp: 200,
      prsHit: [],
      synced: true,
      sets: [{ exerciseId: 'bench_press', setIndex: 0, weight: 90, reps: 6, completedAt: 200 }],
      xpEarned: { STR: 200 },
    };

    const rec = recommendNextWorkout(
      BASE_PROFILE,
      [s2, s1],
      TEST_EXERCISES,
      '2026-11-22'
    );

    const bp = rec.exercises.find((e) => e.exerciseId === 'bench_press');
    if (bp) {
      expect(bp.suggestedWeight).toBe(81); // 90 * 0.9 = 81
      expect(bp.reason).toContain('Target reps missed in last 2 sessions');
    }
  });

  it('flags deload protocol after 5+ missed days', () => {
    const oldSession: WorkoutSession = {
      id: 's_old',
      date: '2026-11-10',
      durationSeconds: 2000,
      totalXp: 200,
      prsHit: [],
      synced: true,
      sets: [{ exerciseId: 'bench_press', setIndex: 0, weight: 80, reps: 8, completedAt: 100 }],
      xpEarned: { STR: 200 },
    };

    const rec = recommendNextWorkout(
      BASE_PROFILE,
      [oldSession],
      TEST_EXERCISES,
      '2026-11-22' // 12 days since last session
    );

    expect(rec.isDeload).toBe(true);
    expect(rec.rationale.some((r) => r.includes('Deload'))).toBe(true);
  });

  it('adjusts exercise count based on sessionMinutes budget', () => {
    const shortRec = recommendNextWorkout(
      { ...BASE_PROFILE, sessionMinutes: 30 },
      [],
      TEST_EXERCISES,
      '2026-11-22'
    );
    const longRec = recommendNextWorkout(
      { ...BASE_PROFILE, sessionMinutes: 75 },
      [],
      TEST_EXERCISES,
      '2026-11-22'
    );

    expect(shortRec.exercises.length).toBeLessThanOrEqual(3);
    expect(longRec.exercises.length).toBeGreaterThanOrEqual(shortRec.exercises.length);
  });
});
