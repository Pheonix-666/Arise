import {
  TrainingProfile,
  TrainingGoal,
  ExperienceLevel,
  EquipmentAccess,
} from './types';

export const DEFAULT_TRAINING_PROFILE: TrainingProfile = {
  goal: 'general',
  experience: 'beginner',
  daysPerWeek: 3,
  equipment: 'gym',
  sessionMinutes: 45,
};

export const VALID_GOALS: TrainingGoal[] = ['strength', 'muscle', 'endurance', 'general'];
export const VALID_EXPERIENCES: ExperienceLevel[] = ['beginner', 'intermediate', 'advanced'];
export const VALID_EQUIPMENT: EquipmentAccess[] = ['gym', 'home-dumbbells', 'bodyweight'];

export const MIN_DAYS_PER_WEEK = 2;
export const MAX_DAYS_PER_WEEK = 6;
export const MIN_SESSION_MINUTES = 20;
export const MAX_SESSION_MINUTES = 90;

export function clamp(val: number, min: number, max: number): number {
  if (isNaN(val)) return min;
  return Math.max(min, Math.min(max, val));
}

/**
 * Validates and clamps a training profile. Falls back to defaults for any missing or invalid fields.
 */
export function validateTrainingProfile(
  raw?: Partial<TrainingProfile> | null
): TrainingProfile {
  if (!raw) return { ...DEFAULT_TRAINING_PROFILE };

  const goal = VALID_GOALS.includes(raw.goal as TrainingGoal)
    ? (raw.goal as TrainingGoal)
    : DEFAULT_TRAINING_PROFILE.goal;

  const experience = VALID_EXPERIENCES.includes(raw.experience as ExperienceLevel)
    ? (raw.experience as ExperienceLevel)
    : DEFAULT_TRAINING_PROFILE.experience;

  const equipment = VALID_EQUIPMENT.includes(raw.equipment as EquipmentAccess)
    ? (raw.equipment as EquipmentAccess)
    : DEFAULT_TRAINING_PROFILE.equipment;

  const daysPerWeek = clamp(
    Math.round(Number(raw.daysPerWeek ?? DEFAULT_TRAINING_PROFILE.daysPerWeek)),
    MIN_DAYS_PER_WEEK,
    MAX_DAYS_PER_WEEK
  );

  const sessionMinutes = clamp(
    Math.round(Number(raw.sessionMinutes ?? DEFAULT_TRAINING_PROFILE.sessionMinutes)),
    MIN_SESSION_MINUTES,
    MAX_SESSION_MINUTES
  );

  return {
    goal,
    experience,
    daysPerWeek,
    equipment,
    sessionMinutes,
  };
}
