import { HunterRank, UserProfile } from '@/types';
import { AwardProgressResult } from '@/engine/progress';
import {
  ShowcaseEvent,
  LevelUpPayload,
  RankUpPayload,
  PrPayload,
  WeekClearPayload,
} from './types';

function createId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function getTodayString(): string {
  return new Date().toISOString().slice(0, 10);
}

export function eventFromLevelUp(params: {
  level: number;
  rank: HunterRank;
  user: UserProfile;
  totalXp?: number;
}): ShowcaseEvent {
  const payload: LevelUpPayload = {
    level: params.level,
    rank: params.rank,
    totalXp: params.totalXp,
  };
  return {
    id: createId('levelup'),
    type: 'levelUp',
    timestamp: Date.now(),
    date: getTodayString(),
    payload,
    hunterName: params.user.displayName,
    rank: params.rank,
    level: params.level,
  };
}

export function eventFromRankUp(params: {
  oldRank: HunterRank;
  newRank: HunterRank;
  level: number;
  user: UserProfile;
}): ShowcaseEvent {
  const payload: RankUpPayload = {
    oldRank: params.oldRank,
    newRank: params.newRank,
    level: params.level,
  };
  return {
    id: createId('rankup'),
    type: 'rankUp',
    timestamp: Date.now(),
    date: getTodayString(),
    payload,
    hunterName: params.user.displayName,
    rank: params.newRank,
    level: params.level,
  };
}

export function eventFromPr(params: {
  exerciseId: string;
  exerciseName: string;
  weight: number;
  reps: number;
  user: UserProfile;
  durationSeconds?: number;
  isBodyweight?: boolean;
}): ShowcaseEvent {
  const payload: PrPayload = {
    exerciseId: params.exerciseId,
    exerciseName: params.exerciseName,
    weight: params.weight,
    reps: params.reps,
    durationSeconds: params.durationSeconds,
    isBodyweight: params.isBodyweight,
  };
  return {
    id: createId('pr'),
    type: 'pr',
    timestamp: Date.now(),
    date: getTodayString(),
    payload,
    hunterName: params.user.displayName,
    rank: params.user.rank,
    level: params.user.level,
  };
}

export function eventFromWeekClear(params: {
  weekNumber: number;
  totalXpEarned: number;
  user: UserProfile;
  programName?: string;
}): ShowcaseEvent {
  const payload: WeekClearPayload = {
    weekNumber: params.weekNumber,
    totalXpEarned: params.totalXpEarned,
    programName: params.programName,
  };
  return {
    id: createId('weekclear'),
    type: 'weekClear',
    timestamp: Date.now(),
    date: getTodayString(),
    payload,
    hunterName: params.user.displayName,
    rank: params.user.rank,
    level: params.user.level,
  };
}

export function eventFromAward(params: {
  result: AwardProgressResult;
  user: UserProfile;
  oldRank?: HunterRank;
  weekClear?: boolean;
  weekNumber?: number;
  pr?: Omit<PrPayload, 'isBodyweight'> & { isBodyweight?: boolean };
}): ShowcaseEvent | null {
  const { result, user, oldRank, weekClear, weekNumber, pr } = params;

  if (result.rankedUp) {
    return eventFromRankUp({
      oldRank: oldRank || user.rank,
      newRank: result.newRank,
      level: result.newLevel,
      user,
    });
  }

  if (weekClear && typeof weekNumber === 'number') {
    return eventFromWeekClear({
      weekNumber,
      totalXpEarned: result.effectiveXp,
      user,
    });
  }

  if (pr) {
    return eventFromPr({
      exerciseId: pr.exerciseId,
      exerciseName: pr.exerciseName,
      weight: pr.weight,
      reps: pr.reps,
      durationSeconds: pr.durationSeconds,
      isBodyweight: pr.isBodyweight,
      user,
    });
  }

  if (result.leveledUp) {
    return eventFromLevelUp({
      level: result.newLevel,
      rank: result.newRank,
      user,
      totalXp: user.totalXp + result.effectiveXp,
    });
  }

  return null;
}
