import { describe, it, expect } from 'vitest';
import {
  DEFAULT_TRAINING_PROFILE,
  validateTrainingProfile,
  MIN_DAYS_PER_WEEK,
  MAX_DAYS_PER_WEEK,
  MIN_SESSION_MINUTES,
  MAX_SESSION_MINUTES,
} from './profile';

describe('TrainingProfile Domain', () => {
  it('returns default profile when raw input is null or undefined', () => {
    expect(validateTrainingProfile(null)).toEqual(DEFAULT_TRAINING_PROFILE);
    expect(validateTrainingProfile(undefined)).toEqual(DEFAULT_TRAINING_PROFILE);
    expect(validateTrainingProfile({})).toEqual(DEFAULT_TRAINING_PROFILE);
  });

  it('preserves valid profile attributes', () => {
    const valid = {
      goal: 'strength' as const,
      experience: 'advanced' as const,
      daysPerWeek: 5,
      equipment: 'home-dumbbells' as const,
      sessionMinutes: 60,
    };
    expect(validateTrainingProfile(valid)).toEqual(valid);
  });

  it('clamps daysPerWeek between 2 and 6', () => {
    expect(validateTrainingProfile({ daysPerWeek: 1 }).daysPerWeek).toBe(MIN_DAYS_PER_WEEK);
    expect(validateTrainingProfile({ daysPerWeek: 0 }).daysPerWeek).toBe(MIN_DAYS_PER_WEEK);
    expect(validateTrainingProfile({ daysPerWeek: 7 }).daysPerWeek).toBe(MAX_DAYS_PER_WEEK);
    expect(validateTrainingProfile({ daysPerWeek: 10 }).daysPerWeek).toBe(MAX_DAYS_PER_WEEK);
  });

  it('clamps sessionMinutes between 20 and 90', () => {
    expect(validateTrainingProfile({ sessionMinutes: 10 }).sessionMinutes).toBe(MIN_SESSION_MINUTES);
    expect(validateTrainingProfile({ sessionMinutes: 120 }).sessionMinutes).toBe(MAX_SESSION_MINUTES);
    expect(validateTrainingProfile({ sessionMinutes: 50 }).sessionMinutes).toBe(50);
  });

  it('falls back to defaults for invalid enums', () => {
    // @ts-expect-error test invalid enum
    const result = validateTrainingProfile({ goal: 'invalidGoal', equipment: 'spaceshuttle' });
    expect(result.goal).toBe(DEFAULT_TRAINING_PROFILE.goal);
    expect(result.equipment).toBe(DEFAULT_TRAINING_PROFILE.equipment);
  });
});
