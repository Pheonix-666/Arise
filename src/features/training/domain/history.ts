import { MuscleGroup, WorkoutSession } from '@/types';
import { EXERCISE_BY_ID } from '@/data/exercises';
import {
  DailySummary,
  WeeklySummary,
  MonthlySummary,
  ExerciseHistory,
  ExerciseSessionRecord,
} from './types';

export const ALL_MUSCLE_GROUPS: MuscleGroup[] = [
  'Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core', 'Cardio', 'Mobility', 'Full Body'
];

export function createEmptyMuscleMap(): Record<MuscleGroup, number> {
  return {
    Chest: 0, Back: 0, Legs: 0, Shoulders: 0, Arms: 0, Core: 0, Cardio: 0, Mobility: 0, 'Full Body': 0,
  };
}

export function toLocalDateString(input: string | number | Date): string {
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input)) {
    return input;
  }
  const d = new Date(input);
  if (isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function calcOneRepMax(weight: number, reps: number): number {
  if (weight <= 0 || reps <= 0) return 0;
  if (reps === 1) return weight;
  return Math.round(weight * (1 + reps / 30) * 10) / 10;
}

export function dailySummary(
  targetDate: string,
  sessions: WorkoutSession[]
): DailySummary {
  const normalizedDate = toLocalDateString(targetDate);
  const matching = sessions.filter(
    (s) => toLocalDateString(s.date) === normalizedDate
  );

  const muscleSets = createEmptyMuscleMap();
  let totalSets = 0;
  let totalReps = 0;
  let totalVolumeKg = 0;
  let totalDurationSeconds = 0;
  let totalXp = 0;
  const prsSet = new Set<string>();

  for (const session of matching) {
    totalDurationSeconds += session.durationSeconds || 0;
    totalXp += session.totalXp || 0;
    (session.prsHit || []).forEach((p) => prsSet.add(p));

    for (const set of session.sets || []) {
      totalSets += 1;
      const r = set.reps || 0;
      const w = set.weight || 0;
      totalReps += r;
      if (w > 0 && r > 0) {
        totalVolumeKg += Math.round(w * r);
      }
      const ex = EXERCISE_BY_ID[set.exerciseId];
      if (ex && ex.muscleGroup) {
        muscleSets[ex.muscleGroup] = (muscleSets[ex.muscleGroup] || 0) + 1;
      }
    }
  }

  return {
    date: normalizedDate,
    sessionsCount: matching.length,
    totalSets,
    totalReps,
    totalVolumeKg,
    totalDurationSeconds,
    totalXp,
    muscleGroupSets: muscleSets,
    prsHit: Array.from(prsSet),
    isActiveDay: matching.length > 0,
  };
}

export function weeklySummary(
  weekStartDate: string,
  sessions: WorkoutSession[]
): WeeklySummary {
  const start = new Date(weekStartDate + 'T00:00:00');
  const dailySummaries: DailySummary[] = [];
  const muscleSets = createEmptyMuscleMap();
  const prsSet = new Set<string>();
  let totalSets = 0;
  let totalReps = 0;
  let totalVolumeKg = 0;
  let totalDurationSeconds = 0;
  let totalXp = 0;
  let sessionsCount = 0;
  let activeDaysCount = 0;

  for (let i = 0; i < 7; i++) {
    const cur = new Date(start);
    cur.setDate(start.getDate() + i);
    const dayStr = toLocalDateString(cur);
    const daySum = dailySummary(dayStr, sessions);
    dailySummaries.push(daySum);

    if (daySum.isActiveDay) activeDaysCount += 1;
    sessionsCount += daySum.sessionsCount;
    totalSets += daySum.totalSets;
    totalReps += daySum.totalReps;
    totalVolumeKg += daySum.totalVolumeKg;
    totalDurationSeconds += daySum.totalDurationSeconds;
    totalXp += daySum.totalXp;
    daySum.prsHit.forEach((p) => prsSet.add(p));

    for (const [mg, count] of Object.entries(daySum.muscleGroupSets)) {
      muscleSets[mg as MuscleGroup] += count;
    }
  }

  const end = new Date(start);
  end.setDate(start.getDate() + 6);

  return {
    weekStartDate: toLocalDateString(start),
    weekEndDate: toLocalDateString(end),
    sessionsCount,
    activeDaysCount,
    totalSets,
    totalReps,
    totalVolumeKg,
    totalDurationSeconds,
    totalXp,
    muscleGroupSets: muscleSets,
    prsHit: Array.from(prsSet),
    dailySummaries,
  };
}

export function monthlySummary(
  year: number,
  month: number,
  sessions: WorkoutSession[]
): MonthlySummary {
  const monthPrefix = `${year}-${String(month).padStart(2, '0')}`;
  const muscleSets = createEmptyMuscleMap();
  const prsSet = new Set<string>();
  const activeDaysSet = new Set<string>();
  let sessionsCount = 0;
  let totalSets = 0;
  let totalReps = 0;
  let totalVolumeKg = 0;
  let totalDurationSeconds = 0;
  let totalXp = 0;

  for (const s of sessions) {
    const localDate = toLocalDateString(s.date);
    if (!localDate.startsWith(monthPrefix)) continue;

    sessionsCount += 1;
    activeDaysSet.add(localDate);
    totalDurationSeconds += s.durationSeconds || 0;
    totalXp += s.totalXp || 0;
    (s.prsHit || []).forEach((p) => prsSet.add(p));

    for (const set of s.sets || []) {
      totalSets += 1;
      const r = set.reps || 0;
      const w = set.weight || 0;
      totalReps += r;
      if (w > 0 && r > 0) {
        totalVolumeKg += Math.round(w * r);
      }
      const ex = EXERCISE_BY_ID[set.exerciseId];
      if (ex && ex.muscleGroup) {
        muscleSets[ex.muscleGroup] += 1;
      }
    }
  }

  return {
    year,
    month,
    monthLabel: monthPrefix,
    sessionsCount,
    activeDays: Array.from(activeDaysSet).sort(),
    totalSets,
    totalReps,
    totalVolumeKg,
    totalDurationSeconds,
    totalXp,
    muscleGroupSets: muscleSets,
    prsHit: Array.from(prsSet),
  };
}

export function exerciseHistory(
  exerciseId: string,
  sessions: WorkoutSession[]
): ExerciseHistory {
  const sessionRecords: ExerciseSessionRecord[] = [];
  let best1RM = 0;
  let bestW = 0;
  let bestR = 0;
  let bestDur = 0;
  let lastDate: string | undefined;

  const sortedSessions = [...sessions].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  for (const session of sortedSessions) {
    const matchingSets = (session.sets || []).filter((s) => s.exerciseId === exerciseId);
    if (matchingSets.length === 0) continue;

    const dateStr = toLocalDateString(session.date);
    lastDate = dateStr;

    let sessionBestW = 0;
    let sessionBestR = 0;
    let sessionBestDur = 0;
    let sessionVol = 0;
    let sessionBest1RM = 0;

    for (const set of matchingSets) {
      const w = set.weight || 0;
      const r = set.reps || 0;
      const d = set.durationSeconds || 0;
      sessionVol += w * r;

      if (d > sessionBestDur) sessionBestDur = d;
      const set1RM = calcOneRepMax(w, r);
      if (set1RM > sessionBest1RM) sessionBest1RM = set1RM;
      if (w * r > sessionBestW * sessionBestR || (w === sessionBestW && r > sessionBestR)) {
        sessionBestW = w;
        sessionBestR = r;
      }
    }

    if (sessionBest1RM > best1RM) best1RM = sessionBest1RM;
    if (sessionBestW > bestW || (sessionBestW === bestW && sessionBestR > bestR)) {
      bestW = sessionBestW;
      bestR = sessionBestR;
    }
    if (sessionBestDur > bestDur) bestDur = sessionBestDur;

    sessionRecords.push({
      date: dateStr,
      bestWeight: sessionBestW,
      bestReps: sessionBestR,
      bestDurationSeconds: sessionBestDur > 0 ? sessionBestDur : undefined,
      volumeKg: sessionVol,
      estimated1RM: sessionBest1RM > 0 ? sessionBest1RM : undefined,
      setsCount: matchingSets.length,
    });
  }

  const oneRepMaxTrend = sessionRecords
    .filter((r) => Boolean(r.estimated1RM))
    .map((r) => ({ date: r.date, oneRepMax: r.estimated1RM! }));

  return {
    exerciseId,
    totalTimesTrained: sessionRecords.length,
    lastTrainedDate: lastDate,
    bestEstimated1RM: best1RM,
    allTimeBestWeight: bestW,
    allTimeBestReps: bestR,
    allTimeBestDuration: bestDur > 0 ? bestDur : undefined,
    sessionRecords,
    oneRepMaxTrend,
  };
}

