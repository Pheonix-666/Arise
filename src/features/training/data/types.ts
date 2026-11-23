import { TrainingProfile } from '../domain/types';

export interface TrainingProfileRepository {
  get(): TrainingProfile | null;
  save(profile: TrainingProfile): void;
}
