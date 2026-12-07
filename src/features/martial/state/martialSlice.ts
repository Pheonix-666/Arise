import { StateCreator } from 'zustand';
import { DisciplineId, MartialSessionRecord } from '../domain/types';
import { calculateDisciplineLevel } from '../domain/progression';
import { awardProgress } from '@/engine/progress';
import { HunterRank, Stat } from '@/types';

export interface MartialSliceState {
  martialLevels: Record<DisciplineId, number>;
  martialSessions: MartialSessionRecord[];
  selectedDiscipline: DisciplineId;
  weeklySchedule: string[];
  setSelectedDiscipline: (d: DisciplineId) => void;
  setWeeklySchedule: (days: string[]) => void;
  recordMartialSession: (
    session: Omit<MartialSessionRecord, 'id' | 'completedAt'>,
    primaryStat?: Stat
  ) => { effectiveXp: number; leveledUp: boolean; newRank: HunterRank };
}

export interface MartialSlice {
  martial: MartialSliceState;
}

export const createMartialSlice: StateCreator<
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  any,
  [],
  [],
  MartialSlice
> = (set, get) => ({
  martial: {
    martialLevels: { boxing: 1, karate: 1, jujutsu: 1, taekwondo: 1 },
    martialSessions: [],
    selectedDiscipline: 'boxing',
    weeklySchedule: ['Mon', 'Wed', 'Fri'],
    setSelectedDiscipline: (d) =>
      set((state: { martial: MartialSliceState }) => ({
        martial: { ...state.martial, selectedDiscipline: d },
      })),
    setWeeklySchedule: (days) =>
      set((state: { martial: MartialSliceState }) => ({
        martial: { ...state.martial, weeklySchedule: days },
      })),
    recordMartialSession: (sessionData, primaryStat) => {
      const rootState = get();
      const newSession: MartialSessionRecord = {
        ...sessionData,
        id: `ms_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        completedAt: Date.now(),
      };

      const updatedSessions = [...rootState.martial.martialSessions, newSession];
      const disciplineSessionCount = updatedSessions.filter(
        (s) => s.disciplineId === sessionData.disciplineId
      ).length;
      const newLevel = calculateDisciplineLevel(disciplineSessionCount);

      const statXp = primaryStat ? { [primaryStat]: sessionData.xpEarned } : undefined;

      const progressResult = awardProgress({
        source: 'drill',
        baseXp: sessionData.xpEarned,
        statXp,
        verification: sessionData.verification,
        currentLevel: rootState.user.level,
        currentXp: rootState.user.xp,
      });

      set((state: { martial: MartialSliceState; user: typeof rootState.user }) => ({
        user: {
          ...state.user,
          level: progressResult.newLevel,
          xp: progressResult.newXp,
          rank: progressResult.newRank,
        },
        martial: {
          ...state.martial,
          martialSessions: updatedSessions,
          martialLevels: {
            ...state.martial.martialLevels,
            [sessionData.disciplineId]: Math.max(
              state.martial.martialLevels[sessionData.disciplineId] || 1,
              newLevel
            ),
          },
        },
      }));

      return {
        effectiveXp: progressResult.effectiveXp,
        leveledUp: progressResult.leveledUp,
        newRank: progressResult.newRank,
      };
    },
  },
});
