import { StateCreator } from 'zustand';
import {
  WorkoutSession,
  UserFitnessProfile,
  PersonalRecord,
  SetLog,
  ShadowSoldier,
  Program,
  ProgramExercise,
  ActiveSessionState,
  UserProfile,
} from '../types';
import { ShowcaseEvent, eventFromAward } from '@/features/showcase/contracts';
import { applyStatXp, buildUpdatedPrs, calculateSessionXp } from '../utils/xpEngine';
import { awardProgress } from '../engine/progress';
import { EXERCISE_BY_ID } from '../data/exercises';
import { systemSound } from '../utils/sound';
import {
  DEFAULT_FITNESS_PROFILE,
  FinishWorkoutResult,
  SEED_PRS,
  SEED_SESSIONS,
  calculateStreaks,
  generateShadowSoldier,
  resolveProgramById,
} from './coreDomain';

export interface FitnessSlice {
  fitnessProfile: UserFitnessProfile;
  customPrograms: Program[];
  sessions: WorkoutSession[];
  personalRecords: Record<string, PersonalRecord>;
  activeSession: ActiveSessionState;
  setActiveProgram: (programId: string) => void;
  addCustomProgram: (program: Omit<Program, 'id' | 'isCustom'>) => Program;
  deleteCustomProgram: (programId: string) => void;
  advanceProgramDay: () => void;
  startWorkout: (programId?: string, dayName?: string, plannedExercises?: ProgramExercise[]) => void;
  logSet: (set: Omit<SetLog, 'completedAt' | 'setIndex'>) => void;
  removeSet: (setIndex: number) => void;
  finishWorkout: () => FinishWorkoutResult;
  cancelWorkout: () => void;
}

interface FitnessRootAccess extends FitnessSlice {
  user: UserProfile;
  recordShowcaseEvent: (e: ShowcaseEvent) => void;
}

export const createFitnessSlice: StateCreator<FitnessRootAccess, [], [], FitnessSlice> = (set, get) => ({
  fitnessProfile: DEFAULT_FITNESS_PROFILE,
  customPrograms: [],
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

  addCustomProgram: (programInput) => {
    const newProgram: Program = {
      ...programInput,
      id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      isCustom: true,
    };
    systemSound.playClick();
    set((state) => ({
      customPrograms: [newProgram, ...(state.customPrograms || [])],
      fitnessProfile: {
        ...state.fitnessProfile,
        activeProgramId: newProgram.id,
        currentProgramWeek: 1,
        currentProgramDayIndex: 0,
      },
    }));
    return newProgram;
  },

  deleteCustomProgram: (programId) => {
    systemSound.playClick();
    set((state) => ({
      customPrograms: (state.customPrograms || []).filter((p) => p.id !== programId),
      fitnessProfile: {
        ...state.fitnessProfile,
        activeProgramId:
          state.fitnessProfile.activeProgramId === programId
            ? 'full_body_3x'
            : state.fitnessProfile.activeProgramId,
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

  startWorkout: (programId, dayName, plannedExercises) => {
    systemSound.playClick();
    set({
      activeSession: {
        isActive: true,
        programId,
        dayName,
        plannedExercises,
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
      if (setLog.durationSeconds > prevDuration && prevDuration > 0) hitPr = true;
    } else if (!setLog.weight || setLog.weight === 0) {
      const prevReps = currentPr?.bestWeight === 0 ? currentPr.bestReps : 0;
      if ((setLog.reps || 0) > prevReps && prevReps > 0) hitPr = true;
    } else {
      const prevBest = (currentPr?.bestWeight || 0) * (currentPr?.bestReps || 0);
      const thisScore = (setLog.weight || 0) * (setLog.reps || 0);
      if (thisScore > prevBest && prevBest > 0) hitPr = true;
    }

    if (hitPr) systemSound.playBossKill();
    else systemSound.playClick();

    set({
      activeSession: {
        ...state.activeSession,
        sets: [...state.activeSession.sets, newSet],
      },
    });
  },

  removeSet: (setIndex) => {
    systemSound.playClick();
    set((state) => ({
      activeSession: {
        ...state.activeSession,
        sets: state.activeSession.sets
          .filter((s) => s.setIndex !== setIndex)
          .map((s, idx) => ({ ...s, setIndex: idx })),
      },
    }));
  },

  finishWorkout: () => {
    const state = get();
    if (!state.activeSession.isActive) {
      return { sessionId: '', prsHit: [], totalXp: 0, extractedShadow: null, leveledUp: false };
    }

    const endTime = Date.now();
    const durationSeconds = Math.max(1, Math.round((endTime - state.activeSession.startTime) / 1000));
    const dateStr = new Date().toISOString();

    const { statXp, totalXp, prsHit } = calculateSessionXp(
      state.activeSession.sets,
      state.personalRecords
    );

    const activeProg = resolveProgramById(state.activeSession.programId, state.customPrograms);
    const currentWeek = state.fitnessProfile.currentProgramWeek;

    let bonusXp = 0;
    let newProgramWeek = currentWeek;
    let newDayIndex = state.fitnessProfile.currentProgramDayIndex + 1;
    let weekClearShadow: ShadowSoldier | null = null;
    let lastGateClearWeek = state.fitnessProfile.lastGateClearWeek;

    if (activeProg && state.activeSession.sets.length > 0) {
      const trainingDaysInProgram = activeProg.days.filter((d) => !d.isRestDay).length || 3;
      const priorSessionsThisWeek = state.sessions.filter(
        (s) => s.programId === activeProg.id && s.programWeek === currentWeek && s.sets.length > 0
      );
      if (priorSessionsThisWeek.length + 1 >= trainingDaysInProgram) {
        const weekKey = `P_${activeProg.id}_W${currentWeek}`;
        if (lastGateClearWeek !== weekKey) {
          const priorWeekXp = priorSessionsThisWeek.reduce((sum, s) => sum + s.totalXp, 0);
          bonusXp = Math.round((priorWeekXp + totalXp) * 0.25);
          newProgramWeek = currentWeek + 1;
          newDayIndex = 0;
          lastGateClearWeek = weekKey;
          weekClearShadow = generateShadowSoldier(state.user.rank, 'ProgramClear');
        }
      }
    }

    const grandTotalXp = state.activeSession.sets.length === 0 ? 0 : totalXp + bonusXp;
    const hasCameraSet = state.activeSession.sets.some((s) => s.verification === 'camera');
    const progress = awardProgress({
      source: 'workout',
      baseXp: grandTotalXp,
      statXp,
      verification: hasCameraSet ? 'camera' : 'manual',
      currentLevel: state.user.level,
      currentXp: state.user.xp,
    });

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

    const newPrs = buildUpdatedPrs(state.personalRecords, state.activeSession.sets, dateStr);
    const { newStats, newProgress } = applyStatXp(
      state.fitnessProfile.stats,
      state.fitnessProfile.statXpProgress,
      statXp
    );

    const allSessionDates =
      state.activeSession.sets.length > 0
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

    if (prsHit.length > 0) systemSound.playBossKill();
    else if (progress.leveledUp) systemSound.playLevelUp();
    else systemSound.playQuestComplete();

    const firstPrId = prsHit[0];
    const ex = firstPrId ? EXERCISE_BY_ID[firstPrId] : undefined;
    const pr = firstPrId ? newPrs[firstPrId] : undefined;
    const prData = firstPrId
      ? {
          exerciseId: firstPrId,
          exerciseName: ex?.name || firstPrId,
          weight: pr?.bestWeight || 0,
          reps: pr?.bestReps || 0,
          durationSeconds: pr?.bestDurationSeconds,
          isBodyweight: ex?.equipment === 'Bodyweight',
        }
      : undefined;

    const primaryShowcaseEvent =
      eventFromAward({
        result: progress,
        user: state.user,
        oldRank: state.user.rank,
        weekClear: Boolean(weekClearShadow),
        weekNumber: state.fitnessProfile.currentProgramWeek,
        pr: prData,
      }) || undefined;

    if (primaryShowcaseEvent) {
      get().recordShowcaseEvent(primaryShowcaseEvent);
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
        totalSessionsLogged:
          state.activeSession.sets.length > 0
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
      rankedUp: progress.rankedUp,
      newRank: progress.newRank,
      weekClear: Boolean(weekClearShadow),
      primaryShowcaseEvent,
    };
  },

  cancelWorkout: () => {
    systemSound.playClick();
    set({
      activeSession: { isActive: false, startTime: 0, sets: [] },
    });
  },
});
