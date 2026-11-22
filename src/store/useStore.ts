'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import {
  UserProfile,
  Quest,
  QuestType,
  QuestCategory,
  WorkoutSession,
  UserFitnessProfile,
  PersonalRecord,
  SetLog,
  HunterRank,
  ShadowSoldier,
  getRankForLevel,
  TaskDifficulty,
  StatBlock,
  Stat,
  FinishWorkoutResult,
} from '../types';
import { applyStatXp, buildUpdatedPrs, calculateSessionXp } from '../utils/xpEngine';
import { awardProgress } from '../engine/progress';
import { PROGRAM_BY_ID } from '../data/programs';
import { systemSound } from '../utils/sound';
import {
  getLocalDateString,
  getYesterdayLocalDateString,
  checkAndResetQuests,
  calculateQuestXp,
  MAX_DAILY_XP_SLOTS,
} from '../utils/questLogic';

const SHADOW_TITLES = [
  'Infantry',
  'Knight',
  'Commander',
  'Beast',
  'Archmage',
  'General',
  'Warlord',
  'Guardian',
  'Assassin',
  'Vanguard',
  'Ironclaw',
  'Bloodfang',
  'Void Stalker',
];

export function generateShadowSoldier(
  userRank: HunterRank,
  sourceType: 'PR' | 'ProgramClear' | 'Chance'
): ShadowSoldier {
  const RANKS: HunterRank[] = ['E', 'D', 'C', 'B', 'A', 'S'];
  const userRankIdx = Math.max(0, RANKS.indexOf(userRank));

  let tier = userRank;
  if (Math.random() < 0.15 && userRankIdx < RANKS.length - 1) {
    tier = RANKS[Math.min(userRankIdx + 1, RANKS.length - 1)];
  }

  const randomTitle = SHADOW_TITLES[Math.floor(Math.random() * SHADOW_TITLES.length)];
  const shadowId = `shadow_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

  return {
    id: shadowId,
    name: `Shadow ${randomTitle}`,
    tier,
    sourceType,
    extractedAt: Date.now(),
    power: (RANKS.indexOf(tier) + 1) * 200 + Math.floor(Math.random() * 80),
  };
}

export const DIFFICULTY_XP: Record<TaskDifficulty, number> = {
  E: 50,
  D: 100,
  C: 200,
  B: 400,
  A: 750,
  S: 1500,
};

// ── Empty Seeds for Honest Baseline ──────────────────────────
export const SEED_QUESTS: Quest[] = [];
export const SEED_PRS: Record<string, PersonalRecord> = {};
export const SEED_SESSIONS: WorkoutSession[] = [];

const DEFAULT_USER: UserProfile = {
  uid: 'hunter_01',
  displayName: 'Hunter',
  level: 1,
  xp: 0,
  totalXp: 0,
  rank: 'E',
  createdAt: Date.now(),
};

const DEFAULT_FITNESS_PROFILE: UserFitnessProfile = {
  activeProgramId: 'full_body_3x',
  currentProgramWeek: 1,
  currentProgramDayIndex: 0,
  currentStreak: 0,
  longestStreak: 0,
  totalSessionsLogged: 0,
  lifetimeFitnessXp: 0,
  stats: { STR: 10, VIT: 10, AGI: 10, SENSE: 10 },
  statXpProgress: { STR: 0, VIT: 0, AGI: 0, SENSE: 0 },
  shadowRoster: [],
  lastGateClearWeek: undefined,
};

interface ActiveSessionState {
  isActive: boolean;
  programId?: string;
  dayName?: string;
  startTime: number;
  sets: SetLog[];
}

export interface AppState {
  // User
  user: UserProfile;
  setUser: (user: UserProfile) => void;

  // Sound
  soundEnabled: boolean;
  toggleSound: () => void;

  // Post-Raid Summary
  pendingSummary: FinishWorkoutResult | null;
  setPendingSummary: (summary: FinishWorkoutResult | null) => void;

  // Quests
  quests: Quest[];
  questXpSlotsUsedToday: number;
  lastQuestResetDate?: string;
  addQuest: (
    title: string,
    description: string,
    difficulty: TaskDifficulty,
    type?: QuestType,
    category?: QuestCategory
  ) => void;
  editQuest: (
    id: string,
    updates: Partial<Pick<Quest, 'title' | 'description' | 'difficulty' | 'type' | 'category'>>
  ) => void;
  completeQuest: (id: string) => {
    effectiveXp: number;
    leveledUp: boolean;
    newLevel: number;
    newRank: HunterRank;
    grantsXp: boolean;
  } | null;
  removeQuest: (id: string) => void;
  reorderQuest: (id: string, direction: 'up' | 'down') => void;
  checkDailyReset: () => void;

  // Fitness Mode
  fitnessProfile: UserFitnessProfile;
  sessions: WorkoutSession[];
  personalRecords: Record<string, PersonalRecord>;
  activeSession: ActiveSessionState;

  // Fitness Actions
  setActiveProgram: (programId: string) => void;
  advanceProgramDay: () => void;
  startWorkout: (programId?: string, dayName?: string) => void;
  logSet: (set: Omit<SetLog, 'completedAt' | 'setIndex'>) => void;
  removeSet: (setIndex: number) => void;
  finishWorkout: () => FinishWorkoutResult;
  cancelWorkout: () => void;

  // Reset
  resetToDefaults: () => void;
}

// ── Consecutive Streak Calculator ────────────────────────────
export function calculateStreaks(sessionDates: string[]): { currentStreak: number; longestStreak: number } {
  if (!sessionDates || sessionDates.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  const uniqueDays = Array.from(
    new Set(
      sessionDates
        .map((d) => d.slice(0, 10))
        .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    )
  ).sort();

  if (uniqueDays.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  let longest = 1;
  let running = 1;

  for (let i = 1; i < uniqueDays.length; i++) {
    const prev = new Date(uniqueDays[i - 1]).getTime();
    const curr = new Date(uniqueDays[i]).getTime();
    const diff = Math.round((curr - prev) / (1000 * 60 * 60 * 24));

    if (diff === 1) {
      running += 1;
      if (running > longest) longest = running;
    } else if (diff > 1) {
      running = 1;
    }
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  const latestStr = uniqueDays[uniqueDays.length - 1];
  const todayMs = new Date(todayStr).getTime();
  const latestMs = new Date(latestStr).getTime();
  const gap = Math.round((todayMs - latestMs) / (1000 * 60 * 60 * 24));

  // Streak resets after a 2+ day gap
  const currentStreak = gap <= 1 ? running : 0;

  return { currentStreak, longestStreak: longest };
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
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

      quests: SEED_QUESTS,
      questXpSlotsUsedToday: 0,
      lastQuestResetDate: undefined,

      checkDailyReset: () => {
        const state = get();
        const todayStr = getLocalDateString();
        const yesterdayStr = getYesterdayLocalDateString();
        const { updatedQuests, didReset } = checkAndResetQuests(
          state.quests,
          state.lastQuestResetDate,
          todayStr,
          yesterdayStr
        );
        if (didReset) {
          set({
            quests: updatedQuests,
            lastQuestResetDate: todayStr,
            questXpSlotsUsedToday: 0,
          });
        }
      },

      addQuest: (title, description, difficulty, type = 'daily', category = 'Custom') => {
        const state = get();
        const maxOrder = state.quests.reduce((max, q) => Math.max(max, q.order ?? 0), -1);
        const newQuest: Quest = {
          id: `quest_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
          title: title.trim(),
          description: description.trim(),
          difficulty,
          xpReward: DIFFICULTY_XP[difficulty],
          completed: false,
          type,
          category,
          streak: 0,
          order: maxOrder + 1,
          createdAt: Date.now(),
        };
        systemSound.playClick();
        set((s) => ({ quests: [...s.quests, newQuest] }));
      },

      editQuest: (id, updates) => {
        systemSound.playClick();
        set((state) => ({
          quests: state.quests.map((q) => {
            if (q.id !== id) return q;
            const difficulty = updates.difficulty ?? q.difficulty;
            return {
              ...q,
              ...updates,
              difficulty,
              xpReward: DIFFICULTY_XP[difficulty],
            };
          }),
        }));
      },

      completeQuest: (id) => {
        const state = get();
        const todayStr = getLocalDateString();
        const yesterdayStr = getYesterdayLocalDateString();

        // 1. Ensure daily reset check
        const { updatedQuests, didReset } = checkAndResetQuests(
          state.quests,
          state.lastQuestResetDate,
          todayStr,
          yesterdayStr
        );
        const currentQuests = didReset ? updatedQuests : state.quests;
        const currentSlotsUsed = didReset ? 0 : (state.questXpSlotsUsedToday || 0);

        const quest = currentQuests.find((q) => q.id === id);
        if (!quest || quest.completed) return null;

        systemSound.playQuestComplete();

        // 2. Anti-farming slot cap & streak bonus calculation
        const { baseXp, grantsXp } = calculateQuestXp(
          quest,
          currentSlotsUsed,
          MAX_DAILY_XP_SLOTS
        );

        // 3. Unified reward pipeline
        const progress = awardProgress({
          source: 'quest',
          baseXp,
          verification: 'manual',
          currentLevel: state.user.level,
          currentXp: state.user.xp,
        });

        if (progress.leveledUp) {
          setTimeout(() => systemSound.playLevelUp(), 400);
        }

        // Shadows from level milestones (every 5 levels)
        let milestoneShadow: ShadowSoldier | null = null;
        if (Math.floor(progress.newLevel / 5) > Math.floor(state.user.level / 5)) {
          milestoneShadow = generateShadowSoldier(progress.newRank, 'Chance');
          milestoneShadow.name = `Shadow Commander (Lv.${progress.newLevel})`;
        }

        const shadowRoster = milestoneShadow
          ? [milestoneShadow, ...(state.fitnessProfile.shadowRoster || [])]
          : state.fitnessProfile.shadowRoster || [];

        set({
          quests: currentQuests.map((q) =>
            q.id === id
              ? {
                  ...q,
            completed: true,
            lastCompletedDate: todayStr,
                }
              : q
          ),
questXpSlotsUsedToday: grantsXp ? currentSlotsUsed + 1 : currentSlotsUsed,
  lastQuestResetDate: todayStr,
    user: {
            ...state.user,
    xp: progress.newXp,
      totalXp: state.user.totalXp + progress.effectiveXp,
        level: progress.newLevel,
          rank: progress.newRank,
          },
fitnessProfile: {
            ...state.fitnessProfile,
    shadowRoster,
          },
        });

return {
  effectiveXp: progress.effectiveXp,
  leveledUp: progress.leveledUp,
  newLevel: progress.newLevel,
  newRank: progress.newRank,
  grantsXp,
};
      },

removeQuest: (id) => {
  systemSound.playClick();
  set((state) => ({ quests: state.quests.filter((q) => q.id !== id) }));
},

  reorderQuest: (id, direction) => {
    const state = get();
    const sorted = [...state.quests].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const index = sorted.findIndex((q) => q.id === id);
    if (index === -1) return;

    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= sorted.length) return;

    const temp = sorted[index];
    sorted[index] = sorted[targetIndex];
    sorted[targetIndex] = temp;

    const reordered = sorted.map((q, idx) => ({ ...q, order: idx }));
    systemSound.playClick();
    set({ quests: reordered });
  },

    fitnessProfile: DEFAULT_FITNESS_PROFILE,
      sessions: SEED_SESSIONS,
        personalRecords: SEED_PRS,
          activeSession: {
  isActive: false,
    startTime: 0,
      sets: [],
      },

setActiveProgram: (programId) => {
  systemSound.playClick();
  set((state) => ({
    fitnessProfile: {
      ...state.fitnessProfile,
      activeProgramId: programId,
      currentProgramWeek: 1,
      currentProgramDayIndex: 0,
    },
  }));
},

  advanceProgramDay: () => {
    systemSound.playClick();
    set((state) => ({
      fitnessProfile: {
        ...state.fitnessProfile,
        currentProgramDayIndex: state.fitnessProfile.currentProgramDayIndex + 1,
      },
    }));
  },

    startWorkout: (programId, dayName) => {
      systemSound.playClick();
      set({
        activeSession: {
          isActive: true,
          programId,
          dayName,
          startTime: Date.now(),
          sets: [],
        },
      });
    },

      logSet: (setLog) => {
        const state = get();
        const newSet: SetLog = {
          ...setLog,
          setIndex: state.activeSession.sets.length,
          completedAt: Date.now(),
        };

        const currentPr = state.personalRecords[setLog.exerciseId];
        let hitPr = false;

        if (setLog.durationSeconds && (!setLog.reps || setLog.reps === 0)) {
          const prevDuration = currentPr?.bestDurationSeconds ?? 0;
          if (setLog.durationSeconds > prevDuration && prevDuration > 0) {
            hitPr = true;
          }
        } else if (!setLog.weight || setLog.weight === 0) {
          const prevReps = currentPr?.bestWeight === 0 ? currentPr.bestReps : 0;
          if ((setLog.reps || 0) > prevReps && prevReps > 0) {
            hitPr = true;
          }
        } else {
          const prevBest = (currentPr?.bestWeight || 0) * (currentPr?.bestReps || 0);
          const thisScore = (setLog.weight || 0) * (setLog.reps || 0);
          if (thisScore > prevBest && prevBest > 0) {
            hitPr = true;
          }
        }

        if (hitPr) {
          systemSound.playBossKill();
        } else {
          systemSound.playClick();
        }

        set({
          activeSession: {
            ...state.activeSession,
            sets: [...state.activeSession.sets, newSet],
          },
        });
      },

        removeSet: (setIndex) => {
          systemSound.playClick();
          set((state) => {
            const updated = state.activeSession.sets
              .filter((s) => s.setIndex !== setIndex)
              .map((s, idx) => ({ ...s, setIndex: idx }));
            return {
              activeSession: {
                ...state.activeSession,
                sets: updated,
              },
            };
          });
        },

          finishWorkout: () => {
            const state = get();
            if (!state.activeSession.isActive) {
              return { sessionId: '', prsHit: [], totalXp: 0, extractedShadow: null, leveledUp: false };
            }

            const endTime = Date.now();
            const durationSeconds = Math.max(1, Math.round((endTime - state.activeSession.startTime) / 1000));
            const dateStr = new Date().toISOString();

            // 1. Calculate XP from sets
            const { statXp, totalXp, prsHit } = calculateSessionXp(
              state.activeSession.sets,
              state.personalRecords
            );

            // 2. Gate clear logic:
            // Count completed training days (not rest days) in program week
            const activeProg = state.activeSession.programId ? PROGRAM_BY_ID[state.activeSession.programId] : null;
            const currentWeek = state.fitnessProfile.currentProgramWeek;

            let bonusXp = 0;
            let newProgramWeek = currentWeek;
            let newDayIndex = state.fitnessProfile.currentProgramDayIndex + 1;
            let weekClearShadow: ShadowSoldier | null = null;
            let lastGateClearWeek = state.fitnessProfile.lastGateClearWeek;

            if (activeProg && state.activeSession.sets.length > 0) {
              const trainingDaysInProgram = activeProg.days.filter((d) => !d.isRestDay).length || 3;

              // Sessions already completed this week
              const priorSessionsThisWeek = state.sessions.filter(
                (s) => s.programId === activeProg.id && s.programWeek === currentWeek && s.sets.length > 0
              );
              const completedTrainingDaysThisWeek = priorSessionsThisWeek.length + 1;

              if (completedTrainingDaysThisWeek >= trainingDaysInProgram) {
                const weekKey = `P_${activeProg.id}_W${currentWeek}`;
                if (lastGateClearWeek !== weekKey) {
                  // Bonus is 25% of that week's total XP
                  const priorWeekXp = priorSessionsThisWeek.reduce((sum, s) => sum + s.totalXp, 0);
                  bonusXp = Math.round((priorWeekXp + totalXp) * 0.25);
                  newProgramWeek = currentWeek + 1;
                  newDayIndex = 0;
                  lastGateClearWeek = weekKey;
                  weekClearShadow = generateShadowSoldier(state.user.rank, 'ProgramClear');
                }
              }
            }

            // Sessions with zero sets earn 0 XP
            const grandTotalXp = state.activeSession.sets.length === 0 ? 0 : totalXp + bonusXp;

            // 3. Unified reward pipeline (workouts logged manually use 'manual')
            const progress = awardProgress({
              source: 'workout',
              baseXp: grandTotalXp,
              statXp,
              verification: 'manual',
              currentLevel: state.user.level,
              currentXp: state.user.xp,
            });

            // 4. Shadow Extraction:
            // Only from PRs, week clears, and level milestones (every 5 levels)
            let extractedShadow: ShadowSoldier | null = null;
            if (prsHit.length > 0) {
              extractedShadow = generateShadowSoldier(progress.newRank, 'PR');
            } else if (weekClearShadow) {
              extractedShadow = weekClearShadow;
            } else if (Math.floor(progress.newLevel / 5) > Math.floor(state.user.level / 5)) {
              extractedShadow = generateShadowSoldier(progress.newRank, 'Chance');
              extractedShadow.name = `Shadow Commander (Lv.${progress.newLevel})`;
            }

            const updatedShadowRoster = extractedShadow
              ? [extractedShadow, ...(state.fitnessProfile.shadowRoster || [])]
              : state.fitnessProfile.shadowRoster || [];

            // 5. Update PRs
            const newPrs = buildUpdatedPrs(state.personalRecords, state.activeSession.sets, dateStr);

            // 6. Update Stats
            const { newStats, newProgress } = applyStatXp(
              state.fitnessProfile.stats,
              state.fitnessProfile.statXpProgress,
              statXp
            );

            // 7. Calculate Streaks
            const allSessionDates = state.activeSession.sets.length > 0
              ? [dateStr, ...state.sessions.map((s) => s.date)]
              : state.sessions.map((s) => s.date);
            const { currentStreak, longestStreak } = calculateStreaks(allSessionDates);

            const sessionId = `ws_${Date.now()}`;
            const newSession: WorkoutSession = {
              id: sessionId,
              date: dateStr,
              programId: state.activeSession.programId,
              programDayName: state.activeSession.dayName,
              programWeek: currentWeek,
              sets: state.activeSession.sets,
              durationSeconds,
              xpEarned: statXp,
              totalXp: grandTotalXp,
              prsHit,
              synced: true,
            };

            if (prsHit.length > 0) {
              systemSound.playBossKill();
            } else if (progress.leveledUp) {
              systemSound.playLevelUp();
            } else {
              systemSound.playQuestComplete();
            }

            set({
              sessions: [newSession, ...state.sessions],
              personalRecords: newPrs,
              activeSession: { isActive: false, startTime: 0, sets: [] },
              user: {
                ...state.user,
                xp: progress.newXp,
                totalXp: state.user.totalXp + progress.effectiveXp,
                level: progress.newLevel,
                rank: progress.newRank,
              },
              fitnessProfile: {
                ...state.fitnessProfile,
                stats: newStats,
                statXpProgress: newProgress,
                lifetimeFitnessXp: state.fitnessProfile.lifetimeFitnessXp + progress.effectiveXp,
                totalSessionsLogged: state.activeSession.sets.length > 0
                  ? state.fitnessProfile.totalSessionsLogged + 1
                  : state.fitnessProfile.totalSessionsLogged,
                currentProgramWeek: newProgramWeek,
                currentProgramDayIndex: newDayIndex,
                currentStreak,
                longestStreak,
                lastSessionDate: state.activeSession.sets.length > 0 ? dateStr : state.fitnessProfile.lastSessionDate,
                shadowRoster: updatedShadowRoster,
                lastGateClearWeek,
              },
            });

            return {
              sessionId,
              prsHit,
              totalXp: grandTotalXp,
              extractedShadow,
              leveledUp: progress.leveledUp,
            };
          },

            cancelWorkout: () => {
              systemSound.playClick();
              set({
                activeSession: { isActive: false, startTime: 0, sets: [] },
              });
            },

              resetToDefaults: () => {
                systemSound.playClick();
                set({
                  user: DEFAULT_USER,
                  fitnessProfile: DEFAULT_FITNESS_PROFILE,
                  quests: [],
                  sessions: [],
                  personalRecords: {},
                  activeSession: { isActive: false, startTime: 0, sets: [] },
                  pendingSummary: null,
                });
              },
    }),
{
  name: 'arise_system_store_v2',
    version: 3,
      migrate: (persistedState: unknown, version: number) => {
        try {
          if (!persistedState || typeof persistedState !== 'object') {
            return {
              user: DEFAULT_USER,
              soundEnabled: true,
              pendingSummary: null,
              quests: [],
              fitnessProfile: DEFAULT_FITNESS_PROFILE,
              sessions: [],
              personalRecords: {},
              activeSession: { isActive: false, startTime: 0, sets: [] },
            };
          }

          const rawState = persistedState as Record<string, unknown>;
          let state = { ...rawState };

          if (version < 3) {
            // 1. Remove seeded session 'ws_demo_1'
            const rawSessions = Array.isArray(rawState.sessions)
              ? (rawState.sessions as WorkoutSession[])
              : [];
            const sessions = rawSessions.filter(
              (s): s is WorkoutSession => Boolean(s && s.id !== 'ws_demo_1')
            );

            // 2. PR exercise ids filter: remove 'bench_press', 'squat', 'deadlift' if not backed by a real session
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
                    const matchesDate = s.date && prDate && (s.date === prDate || s.date.startsWith(prDate) || prDate.startsWith(s.date));
                    return hasExercise || matchesDate;
                  });
                  if (!matchesRealSession) {
                    continue; // drop seeded PR
                  }
                }
                personalRecords[key] = pr;
              }
            }

            // 3. Remove seeded quests: q1, q2, q3, q4
            const seededQuestIds = new Set(['q1', 'q2', 'q3', 'q4']);
            const rawQuests = Array.isArray(rawState.quests)
              ? (rawState.quests as Quest[])
              : [];
            const quests = rawQuests.filter(
              (q): q is Quest => Boolean(q && !seededQuestIds.has(q.id))
            );

            // 4. Remove seeded shadows: init_shadow_1, init_shadow_2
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

          return state;
        } catch (err) {
          console.error('[System Store] Migration failed, falling back to defaults:', err);
          return {
            user: DEFAULT_USER,
            soundEnabled: true,
            pendingSummary: null,
            quests: [],
            fitnessProfile: DEFAULT_FITNESS_PROFILE,
            sessions: [],
            personalRecords: {},
            activeSession: { isActive: false, startTime: 0, sets: [] },
          };
        }
      },
        partialize: (state) => {
          const { pendingSummary: _omitted, ...persistedFields } = state;
          return persistedFields;
        },
          storage: createJSONStorage(() =>
            typeof window !== 'undefined'
              ? localStorage
              : {
              getItem: () => null,
            setItem: () => { },
            removeItem: () => { },
            }
      ),
    }
  )
);
