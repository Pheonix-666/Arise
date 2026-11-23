import { Exercise, MuscleGroup, WorkoutSession } from '@/types';
import { TrainingProfile } from './types';
import { RecommendedWorkout, RecommendedExercise } from './types';
import { toLocalDateString } from './history';

export const MEDICAL_DISCLAIMER =
  'Notice: Recommendations are algorithmic fitness suggestions, not medical advice. Adjust load and listen to your body.';

const UPPER_MUSCLES: MuscleGroup[] = ['Chest', 'Back', 'Shoulders', 'Arms'];
const LOWER_MUSCLES: MuscleGroup[] = ['Legs', 'Core'];

function parseTargetReps(repStr?: string): number {
  if (!repStr) return 10;
  if (repStr.endsWith('s')) return parseInt(repStr, 10) || 45;
  const match = repStr.match(/(\d+)/g);
  if (!match) return 10;
  return parseInt(match[match.length - 1], 10);
}

function dateDiffDays(d1Str: string, d2Str: string): number {
  const t1 = new Date(d1Str + 'T00:00:00').getTime();
  const t2 = new Date(d2Str + 'T00:00:00').getTime();
  return Math.round((t2 - t1) / (1000 * 60 * 60 * 24));
}

export function recommendNextWorkout(
  profile: TrainingProfile,
  sessions: WorkoutSession[],
  exerciseCatalog: Exercise[],
  nowInput: Date | string = new Date()
): RecommendedWorkout {
  const nowStr = toLocalDateString(nowInput);
  const rationale: string[] = [];

  // 1. Filter exercises by equipment & experience
  const availableExercises = exerciseCatalog.filter((ex) => {
    if (profile.equipment === 'bodyweight' && ex.equipment !== 'Bodyweight' && ex.equipment !== 'None') {
      return false;
    }
    if (profile.equipment === 'home-dumbbells' && !['Dumbbell', 'Bodyweight', 'None'].includes(ex.equipment)) {
      return false;
    }
    if (profile.experience === 'beginner' && ex.difficulty === 'Advanced') {
      return false;
    }
    return true;
  });

  // 2. Analyze recent history (last 7 days and last 48 hours)
  const last7DaysSessions = sessions.filter((s) => {
    const diff = dateDiffDays(toLocalDateString(s.date), nowStr);
    return diff >= 0 && diff <= 7;
  });

  const last48hSessions = sessions.filter((s) => {
    const diff = dateDiffDays(toLocalDateString(s.date), nowStr);
    return diff >= 0 && diff <= 2;
  });

  const muscleVolume7d: Record<string, number> = { Upper: 0, Lower: 0 };
  const fatiguedMuscles = new Set<MuscleGroup>();

  for (const s of last7DaysSessions) {
    for (const set of s.sets || []) {
      const ex = exerciseCatalog.find((e) => e.id === set.exerciseId);
      if (!ex) continue;
      if (UPPER_MUSCLES.includes(ex.muscleGroup)) muscleVolume7d.Upper += 1;
      if (LOWER_MUSCLES.includes(ex.muscleGroup)) muscleVolume7d.Lower += 1;
    }
  }

  for (const s of last48hSessions) {
    for (const set of s.sets || []) {
      const ex = exerciseCatalog.find((e) => e.id === set.exerciseId);
      if (ex) fatiguedMuscles.add(ex.muscleGroup);
    }
  }

  // 3. Deload Check: 4+ consecutive hard weeks OR 4+ missed days
  let isDeload = false;
  const sortedSessions = [...sessions].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
  const lastSessionDate = sortedSessions[0] ? toLocalDateString(sortedSessions[0].date) : null;
  const daysSinceLast = lastSessionDate ? dateDiffDays(lastSessionDate, nowStr) : 0;

  const last28dSessions = sessions.filter((s) => {
    const diff = dateDiffDays(toLocalDateString(s.date), nowStr);
    return diff >= 0 && diff <= 28;
  });

  if (last28dSessions.length >= 16) {
    isDeload = true;
    rationale.push('Deload triggered: 16+ sessions logged in last 4 weeks. Reducing volume by 30% for recovery.');
  } else if (daysSinceLast >= 5 && sessions.length > 0) {
    isDeload = true;
    rationale.push(`Deload ramp-in: ${daysSinceLast} days since last session. Light load to reacclimate.`);
  }

  // 4. Determine Split & Target Muscles
  let targetSplit = 'Full Body';
  let targetMuscles: MuscleGroup[] = ['Chest', 'Back', 'Legs', 'Core'];

  if (profile.daysPerWeek <= 2) {
    targetSplit = 'Full Body Protocol';
    targetMuscles = ['Chest', 'Back', 'Legs', 'Core'];
    rationale.push('Full-body split assigned to optimize 2-day weekly frequency.');
  } else if (muscleVolume7d.Upper <= muscleVolume7d.Lower) {
    targetSplit = 'Upper Body Vanguard';
    targetMuscles = UPPER_MUSCLES.filter((m) => !fatiguedMuscles.has(m));
    if (targetMuscles.length < 2) targetMuscles = UPPER_MUSCLES;
    rationale.push('Upper body prioritized: lowest set volume logged over the past 7 days.');
  } else {
    targetSplit = 'Lower Body & Core Vanguard';
    targetMuscles = LOWER_MUSCLES.filter((m) => !fatiguedMuscles.has(m));
    if (targetMuscles.length === 0) targetMuscles = LOWER_MUSCLES;
    rationale.push('Lower body prioritized: lowest set volume logged over the past 7 days.');
  }

  // 5. Select exercises and calculate Progressive Overload
  const maxExercises = profile.sessionMinutes <= 30 ? 3 : profile.sessionMinutes <= 45 ? 4 : profile.sessionMinutes <= 60 ? 5 : 6;
  const chosenExercises: RecommendedExercise[] = [];
  const pickedIds = new Set<string>();

  for (const muscle of targetMuscles) {
    if (chosenExercises.length >= maxExercises) break;
    const candidates = availableExercises.filter(
      (ex) => ex.muscleGroup === muscle && !pickedIds.has(ex.id)
    );
    if (candidates.length === 0) continue;

    // Pick exercise deterministically using date-seeded index
    const dateNum = parseInt(nowStr.replace(/-/g, ''), 10) || 0;
    const selectedEx = candidates[dateNum % candidates.length];
    pickedIds.add(selectedEx.id);

    // Overload analysis from history
    const exSessions = sortedSessions.filter((s) =>
      s.sets?.some((set) => set.exerciseId === selectedEx.id)
    );

    let suggestedWeight: number | undefined;
    let reason = 'Foundational movement for target muscle group.';
    const targetRepsNum = parseTargetReps(selectedEx.defaultReps);

    if (exSessions.length > 0) {
      const lastSessSets = exSessions[0].sets.filter((s) => s.exerciseId === selectedEx.id);
      const lastWeight = lastSessSets[0]?.weight || 0;
      const allHitTarget = lastSessSets.every((s) => (s.reps || 0) >= targetRepsNum);

      if (isDeload) {
        suggestedWeight = lastWeight > 0 ? Math.round(lastWeight * 0.8) : undefined;
        reason = 'Deload session: weight reduced by 20% to facilitate neural recovery.';
      } else if (allHitTarget && lastWeight > 0) {
        const increment = selectedEx.muscleGroup === 'Legs' ? 5 : 2.5;
        suggestedWeight = lastWeight + increment;
        reason = `Progressive overload: hit target reps last session (+${increment}kg).`;
      } else if (allHitTarget && lastWeight === 0) {
        reason = 'Progressive overload: add 1-2 reps or advance to harder variation.';
      } else if (exSessions.length >= 2) {
        const prevSessSets = exSessions[1].sets.filter((s) => s.exerciseId === selectedEx.id);
        const prevMissed = prevSessSets.some((s) => (s.reps || 0) < targetRepsNum);
        const lastMissed = lastSessSets.some((s) => (s.reps || 0) < targetRepsNum);

        if (prevMissed && lastMissed && lastWeight > 0) {
          suggestedWeight = Math.round(lastWeight * 0.9);
          reason = 'Target reps missed in last 2 sessions (reducing 10% to solidify form).';
        } else if (lastWeight > 0) {
          suggestedWeight = lastWeight;
          reason = 'Hold weight to consolidate repetition volume with strict form.';
        }
      } else if (lastWeight > 0) {
        suggestedWeight = lastWeight;
        reason = 'Hold load from previous encounter.';
      }
    } else {
      reason = 'Baseline deployment (first recorded exposure).';
    }

    const setsCount = isDeload ? 2 : selectedEx.defaultSets || 3;
    chosenExercises.push({
      exerciseId: selectedEx.id,
      sets: setsCount,
      reps: selectedEx.defaultReps || '8-12',
      suggestedWeight,
      reason,
    });
  }

  return {
    title: `SYSTEM WORKOUT: ${targetSplit.toUpperCase()}`,
    split: targetSplit,
    targetMuscles,
    exercises: chosenExercises,
    rationale,
    isDeload,
    estimatedMinutes: Math.min(profile.sessionMinutes, chosenExercises.length * 9 + 5),
    disclaimer: MEDICAL_DISCLAIMER,
  };
}
