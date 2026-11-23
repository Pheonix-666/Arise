import { ShowcaseEvent } from '../domain/types';

export interface ShowcaseRepository {
  list(): ShowcaseEvent[];
  add(event: ShowcaseEvent): void;
  clear(): void;
}
