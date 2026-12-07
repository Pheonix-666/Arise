'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { UserProfile } from '../types';
import {
  createShowcaseSlice,
  ShowcaseSlice,
  ShowcaseEvent,
  DEFAULT_CARD_OPTIONS,
} from '@/features/showcase/contracts';
import {
  createTrainingSlice,
  TrainingSlice,
  DEFAULT_TRAINING_PROFILE,
} from '@/features/training/contracts';
import { createCameraSlice, CameraSlice } from '@/features/camera/contracts';
import { createMartialSlice, MartialSlice } from '@/features/martial/contracts';
import { createSocialSlice, SocialSlice } from '@/features/social/contracts';
import { systemSound } from '../utils/sound';
import {
  DEFAULT_FITNESS_PROFILE,
  DEFAULT_USER,
  DIFFICULTY_XP,
  FinishWorkoutResult,
  calculateStreaks,
  generateShadowSoldier,
  resolveProgramById,
} from './coreDomain';
import { migratePersistedState } from './migrations';
import { createQuestSlice, QuestSlice } from './questSlice';
import { createFitnessSlice, FitnessSlice } from './fitnessSlice';

export {
  DIFFICULTY_XP,
  calculateStreaks,
  generateShadowSoldier,
  resolveProgramById,
};
export type { FinishWorkoutResult };

export interface CoreRootState {
  user: UserProfile;
  setUser: (user: UserProfile) => void;
  soundEnabled: boolean;
  toggleSound: () => void;
  pendingSummary: FinishWorkoutResult | null;
  setPendingSummary: (summary: FinishWorkoutResult | null) => void;
  achievementEvents: ShowcaseEvent[];
  addAchievementEvent: (event: Omit<ShowcaseEvent, 'id' | 'timestamp'>) => ShowcaseEvent;
  resetToDefaults: () => void;
}

export type AppState = CoreRootState &
  QuestSlice &
  FitnessSlice &
  ShowcaseSlice &
  TrainingSlice &
  CameraSlice &
  MartialSlice &
  SocialSlice;

export const useStore = create<AppState>()(
  persist(
    (set, get, api) => ({
      ...createShowcaseSlice(set, get, api),
      ...createTrainingSlice(set, get, api),
      ...createCameraSlice(set, get, api),
      ...createMartialSlice(set, get, api),
      ...createSocialSlice(set, get, api),
      ...createQuestSlice(set, get, api),
      ...createFitnessSlice(set, get, api),

      user: DEFAULT_USER,
      setUser: (user) => set({ user }),

      soundEnabled: true,
      toggleSound: () => {
        const next = !get().soundEnabled;
        systemSound.enabled = next;
        set({ soundEnabled: next });
        if (next) systemSound.playClick();
      },

      pendingSummary: null,
      setPendingSummary: (summary) => set({ pendingSummary: summary }),

      achievementEvents: [],
      addAchievementEvent: (eventData) => {
        const newEvent: ShowcaseEvent = {
          ...eventData,
          id: `showcase_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
          timestamp: Date.now(),
        };
        get().recordShowcaseEvent(newEvent);
        return newEvent;
      },

      resetToDefaults: () => {
        systemSound.playClick();
        set({
          user: DEFAULT_USER,
          fitnessProfile: DEFAULT_FITNESS_PROFILE,
          customPrograms: [],
          trainingProfile: DEFAULT_TRAINING_PROFILE,
          lastRecommendationCache: null,
          quests: [],
          questXpSlotsUsedToday: 0,
          lastQuestResetDate: undefined,
          achievementEvents: [],
          showcaseEvents: [],
          lastCardOptions: DEFAULT_CARD_OPTIONS,
          sessions: [],
          personalRecords: {},
          activeSession: { isActive: false, startTime: 0, sets: [] },
          pendingSummary: null,
          camera: {
            ...get().camera,
            lastUsedExercise: 'push_up',
            thresholdOverrides: {},
            isAudioEnabled: true,
          },
        });
      },
    }),
    {
      name: 'arise_system_store_v2',
      version: 10,
      migrate: migratePersistedState,
      merge: (persistedState, currentState) => {
        const persisted = (persistedState ?? {}) as Partial<AppState>;
        return {
          ...currentState,
          ...persisted,
          camera: {
            ...currentState.camera,
            ...(persisted.camera ?? {}),
          },
          martial: {
            ...currentState.martial,
            ...(persisted.martial ?? {}),
          },
          social: {
            ...currentState.social,
            ...(persisted.social ?? {}),
            isOnline: currentState.social.isOnline,
          },
        };
      },
      partialize: (state) => {
        const { pendingSummary: _omitted, ...persistedFields } = state;
        return {
          ...persistedFields,
          camera: {
            lastUsedExercise: state.camera.lastUsedExercise,
            thresholdOverrides: state.camera.thresholdOverrides,
            isAudioEnabled: state.camera.isAudioEnabled,
          },
          martial: {
            martialLevels: state.martial.martialLevels,
            martialSessions: state.martial.martialSessions,
            selectedDiscipline: state.martial.selectedDiscipline,
            weeklySchedule: state.martial.weeklySchedule,
          },
          social: {
            hunterProfile: state.social.hunterProfile,
            friends: state.social.friends,
            pendingRequests: state.social.pendingRequests,
            challenges: state.social.challenges,
            leaderboards: state.social.leaderboards,
            feedPosts: state.social.feedPosts,
            guilds: state.social.guilds,
            followingIds: state.social.followingIds,
          },
        };
      },
      storage: createJSONStorage(() =>
        typeof window !== 'undefined'
          ? localStorage
          : {
              getItem: () => null,
              setItem: () => {},
              removeItem: () => {},
            }
      ),
    }
  )
);
