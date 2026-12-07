import {
  Quest,
  WorkoutSession,
  UserFitnessProfile,
  PersonalRecord,
  ShadowSoldier,
} from '../types';
import {
  ShowcaseEvent,
  CardOptions,
  DEFAULT_CARD_OPTIONS,
} from '@/features/showcase/contracts';
import {
  TrainingProfile,
  DEFAULT_TRAINING_PROFILE,
} from '@/features/training/contracts';
import { DEFAULT_FITNESS_PROFILE, DEFAULT_USER } from './coreDomain';

export function migratePersistedState(persistedState: unknown, version: number): Record<string, unknown> {
  try {
    if (!persistedState || typeof persistedState !== 'object') {
      return {
        user: DEFAULT_USER,
        soundEnabled: true,
        pendingSummary: null,
        quests: [],
        questXpSlotsUsedToday: 0,
        lastQuestResetDate: undefined,
        achievementEvents: [],
        showcaseEvents: [],
        lastCardOptions: DEFAULT_CARD_OPTIONS,
        fitnessProfile: DEFAULT_FITNESS_PROFILE,
        customPrograms: [],
        trainingProfile: DEFAULT_TRAINING_PROFILE,
        lastRecommendationCache: null,
        sessions: [],
        personalRecords: {},
        activeSession: { isActive: false, startTime: 0, sets: [] },
      };
    }

    const rawState = persistedState as Record<string, unknown>;
    let state: Record<string, unknown> = { ...rawState };

    if (version < 3) {
      const rawSessions = Array.isArray(rawState.sessions)
        ? (rawState.sessions as WorkoutSession[])
        : [];
      const sessions = rawSessions.filter((s): s is WorkoutSession => Boolean(s && s.id !== 'ws_demo_1'));

      const seededPrIds = new Set(['bench_press', 'squat', 'deadlift']);
      const rawPrs = rawState.personalRecords as Record<string, PersonalRecord> | undefined;
      const personalRecords: Record<string, PersonalRecord> = {};

      if (rawPrs && typeof rawPrs === 'object') {
        for (const [key, pr] of Object.entries(rawPrs)) {
          if (!pr || typeof pr !== 'object') continue;
          if (seededPrIds.has(key)) {
            const prDate = pr.achievedDate;
            const matchesRealSession = sessions.some((s) => {
              const hasExercise = s.sets?.some((set) => set.exerciseId === key);
              const matchesDate =
                s.date && prDate && (s.date === prDate || s.date.startsWith(prDate) || prDate.startsWith(s.date));
              return hasExercise || matchesDate;
            });
            if (!matchesRealSession) continue;
          }
          personalRecords[key] = pr;
        }
      }

      const seededQuestIds = new Set(['q1', 'q2', 'q3', 'q4']);
      const rawQuests = Array.isArray(rawState.quests) ? (rawState.quests as Quest[]) : [];
      const quests = rawQuests.filter((q): q is Quest => Boolean(q && !seededQuestIds.has(q.id)));

      const seededShadowIds = new Set(['init_shadow_1', 'init_shadow_2']);
      const rawFitness = rawState.fitnessProfile as Partial<UserFitnessProfile> | undefined;
      const rawShadows = Array.isArray(rawFitness?.shadowRoster)
        ? (rawFitness.shadowRoster as ShadowSoldier[])
        : [];
      const shadowRoster = rawShadows.filter(
        (sh): sh is ShadowSoldier => Boolean(sh && !seededShadowIds.has(sh.id))
      );

      state = {
        ...state,
        sessions,
        personalRecords,
        quests,
        fitnessProfile: {
          ...(rawFitness || DEFAULT_FITNESS_PROFILE),
          shadowRoster,
        },
      };
    }

    if (version < 4) {
      const currentQuests = Array.isArray(state.quests) ? (state.quests as Quest[]) : [];
      state = {
        ...state,
        quests: currentQuests.map((q, idx) => ({
          ...q,
          type: q.type || 'one-time',
          category: q.category || 'Custom',
          streak: q.streak ?? 0,
          order: q.order ?? idx,
        })),
        questXpSlotsUsedToday: (state.questXpSlotsUsedToday as number) ?? 0,
        lastQuestResetDate: (state.lastQuestResetDate as string) ?? undefined,
      };
    }

    if (version < 5) {
      state = {
        ...state,
        achievementEvents: Array.isArray(state.achievementEvents)
          ? (state.achievementEvents as ShowcaseEvent[])
          : [],
      };
    }

    if (version < 6) {
      const legacyEvents =
        (state.showcaseEvents as ShowcaseEvent[]) ||
        (state.achievementEvents as ShowcaseEvent[]) ||
        [];
      state = {
        ...state,
        showcaseEvents: legacyEvents,
        achievementEvents: legacyEvents,
        lastCardOptions: (state.lastCardOptions as CardOptions) || DEFAULT_CARD_OPTIONS,
      };
    }

    if (version < 7) {
      state = {
        ...state,
        trainingProfile: (state.trainingProfile as TrainingProfile) || DEFAULT_TRAINING_PROFILE,
        lastRecommendationCache: null,
      };
    }

    if (version < 8) {
      state = {
        ...state,
        camera: {
          lastUsedExercise: 'push_up',
          thresholdOverrides: {},
          isAudioEnabled: true,
          ...(typeof rawState.camera === 'object' ? (rawState.camera as Record<string, unknown>) : {}),
        },
      };
    }

    if (version < 9) {
      state = {
        ...state,
        martial: {
          martialLevels: { boxing: 1, karate: 1, jujutsu: 1, taekwondo: 1 },
          martialSessions: [],
          selectedDiscipline: 'boxing',
          weeklySchedule: ['Mon', 'Wed', 'Fri'],
          ...(typeof rawState.martial === 'object' ? (rawState.martial as Record<string, unknown>) : {}),
        },
      };
    }

    if (version < 10) {
      state = {
        ...state,
        social: {
          hunterProfile: null,
          friends: [],
          pendingRequests: [],
          challenges: [],
          leaderboards: {},
          isOnline: false,
          ...(typeof rawState.social === 'object' ? (rawState.social as Record<string, unknown>) : {}),
        },
      };
    }

    return state;
  } catch (err) {
    console.error('[System Store] Migration failed, falling back to defaults:', err);
    return {
      user: DEFAULT_USER,
      soundEnabled: true,
      pendingSummary: null,
      quests: [],
      questXpSlotsUsedToday: 0,
      lastQuestResetDate: undefined,
      achievementEvents: [],
      fitnessProfile: DEFAULT_FITNESS_PROFILE,
      customPrograms: [],
      trainingProfile: DEFAULT_TRAINING_PROFILE,
      lastRecommendationCache: null,
      sessions: [],
      personalRecords: {},
      activeSession: { isActive: false, startTime: 0, sets: [] },
    };
  }
}
