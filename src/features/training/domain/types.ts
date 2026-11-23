import { MuscleGroup } from '@/types';

// ── Profile Types ────────────────────────────────────────────────
export type TrainingGoal = 'strength' | 'muscle' | 'endurance' | 'general';
export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';
export type EquipmentAccess = 'gym' | 'home-dumbbells' | 'bodyweight';

export interface TrainingProfile {
  goal: TrainingGoal;
  experience: ExperienceLevel;
  daysPerWeek: number; // 2 to 6
  equipment: EquipmentAccess;
  sessionMinutes: number; // 20 to 90
}

// ── History & Summary Types ──────────────────────────────────────
export interface DailySummary {
  date: string; // YYYY-MM-DD
  sessionsCount: number;
  totalSets: number;
  totalReps: number;
  totalVolumeKg: number;
  totalDurationSeconds: number;
  totalXp: number;
  muscleGroupSets: Record<MuscleGroup, number>;
  prsHit: string[];
  isActiveDay: boolean;
}

export interface WeeklySummary {
  weekStartDate: string; // YYYY-MM-DD (Monday)
  weekEndDate: string; // YYYY-MM-DD (Sunday)
  sessionsCount: number;
  activeDaysCount: number;
  totalSets: number;
  totalReps: number;
  totalVolumeKg: number;
  totalDurationSeconds: number;
  totalXp: number;
  muscleGroupSets: Record<MuscleGroup, number>;
  prsHit: string[];
  dailySummaries: DailySummary[];
}

export interface MonthlySummary {
  year: number;
  month: number; // 1-12
  monthLabel: string; // e.g. "2026-11"
  sessionsCount: number;
  activeDays: string[]; // List of YYYY-MM-DD dates with sessions
  totalSets: number;
  totalReps: number;
  totalVolumeKg: number;
  totalDurationSeconds: number;
  totalXp: number;
  muscleGroupSets: Record<MuscleGroup, number>;
  prsHit: string[];
}

export interface ExerciseSessionRecord {
  date: string;
  bestWeight: number;
  bestReps: number;
  bestDurationSeconds?: number;
  volumeKg: number;
  estimated1RM?: number;
  setsCount: number;
}

export interface ExerciseHistory {
  exerciseId: string;
  totalTimesTrained: number;
  lastTrainedDate?: string;
  bestEstimated1RM: number;
  allTimeBestWeight: number;
  allTimeBestReps: number;
  allTimeBestDuration?: number;
  sessionRecords: ExerciseSessionRecord[];
  oneRepMaxTrend: Array<{ date: string; oneRepMax: number }>;
}

// ── Recommender Types ────────────────────────────────────────────
export interface RecommendedExercise {
  exerciseId: string;
  sets: number;
  reps: string;
  suggestedWeight?: number;
  reason: string;
}

export interface RecommendedWorkout {
  title: string;
  split: string;
  targetMuscles: MuscleGroup[];
  exercises: RecommendedExercise[];
  rationale: string[];
  isDeload: boolean;
  estimatedMinutes: number;
  disclaimer: string;
}
