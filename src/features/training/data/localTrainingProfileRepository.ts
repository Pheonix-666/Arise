import { WorkoutSession } from '@/types';
import { TrainingProfile } from '../domain/types';
import { TrainingProfileRepository } from './types';
import {
  dailySummary,
  weeklySummary,
  monthlySummary,
  exerciseHistory,
} from '../domain/history';

export interface TrainingProfileStoragePort {
  getProfile: () => TrainingProfile | null;
  saveProfile: (profile: TrainingProfile) => void;
}

export class LocalTrainingProfileRepository implements TrainingProfileRepository {
  private port: TrainingProfileStoragePort;

  constructor(port: TrainingProfileStoragePort) {
    this.port = port;
  }

  get(): TrainingProfile | null {
    return this.port.getProfile();
  }

  save(profile: TrainingProfile): void {
    this.port.saveProfile(profile);
  }
}

/**
 * Derived selectors for training history.
 * History is NEVER duplicated in the store; it is computed on demand from WorkoutSession[].
 */
export const selectTrainingHistory = {
  daily: (date: string, sessions: WorkoutSession[]) => dailySummary(date, sessions),
  weekly: (weekStartDate: string, sessions: WorkoutSession[]) => weeklySummary(weekStartDate, sessions),
  monthly: (year: number, month: number, sessions: WorkoutSession[]) => monthlySummary(year, month, sessions),
  exercise: (exerciseId: string, sessions: WorkoutSession[]) => exerciseHistory(exerciseId, sessions),
};
