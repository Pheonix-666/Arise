// UI-free contract exports for the Training feature module

// Domain Types
export type {
  TrainingGoal,
  ExperienceLevel,
  EquipmentAccess,
  TrainingProfile,
  DailySummary,
  WeeklySummary,
  MonthlySummary,
  ExerciseSessionRecord,
  ExerciseHistory,
  RecommendedExercise,
  RecommendedWorkout,
} from './domain/types';

// Domain Functions & Constants
export {
  DEFAULT_TRAINING_PROFILE,
  validateTrainingProfile,
  clamp,
  MIN_DAYS_PER_WEEK,
  MAX_DAYS_PER_WEEK,
  MIN_SESSION_MINUTES,
  MAX_SESSION_MINUTES,
} from './domain/profile';

export {
  ALL_MUSCLE_GROUPS,
  createEmptyMuscleMap,
  toLocalDateString,
  calcOneRepMax,
  dailySummary,
  weeklySummary,
  monthlySummary,
  exerciseHistory,
} from './domain/history';

export { recommendNextWorkout } from './domain/recommender';

// Data Contracts
export type { TrainingProfileRepository } from './data/types';
export {
  LocalTrainingProfileRepository,
  selectTrainingHistory,
} from './data/localTrainingProfileRepository';

// State Slice
export { createTrainingSlice } from './state/trainingSlice';
export type { TrainingSlice } from './state/trainingSlice';
