import { StateCreator } from 'zustand';
import { TrainingProfile, RecommendedWorkout } from '../domain/types';
import { DEFAULT_TRAINING_PROFILE, validateTrainingProfile } from '../domain/profile';

export interface TrainingSlice {
  trainingProfile: TrainingProfile;
  lastRecommendationCache: {
    date: string;
    recommendation: RecommendedWorkout;
  } | null;
  setTrainingProfile: (updates: Partial<TrainingProfile>) => void;
  setRecommendationCache: (date: string, recommendation: RecommendedWorkout) => void;
  clearRecommendationCache: () => void;
}

export const createTrainingSlice: StateCreator<
  TrainingSlice,
  [],
  [],
  TrainingSlice
> = (set) => ({
  trainingProfile: DEFAULT_TRAINING_PROFILE,
  lastRecommendationCache: null,

  setTrainingProfile: (updates) =>
    set((state) => ({
      trainingProfile: validateTrainingProfile({
        ...state.trainingProfile,
        ...updates,
      }),
      // Invalidate recommendation cache on profile update
      lastRecommendationCache: null,
    })),

  setRecommendationCache: (date, recommendation) =>
    set({
      lastRecommendationCache: { date, recommendation },
    }),

  clearRecommendationCache: () =>
    set({ lastRecommendationCache: null }),
});
