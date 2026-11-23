import { ShowcaseEvent } from '../domain/types';
import { ShowcaseRepository } from './types';

export const MAX_SHOWCASE_EVENTS = 50;

export interface ShowcaseStoragePort {
  getEvents: () => ShowcaseEvent[];
  saveEvents: (events: ShowcaseEvent[]) => void;
}

export class LocalShowcaseRepository implements ShowcaseRepository {
  private port: ShowcaseStoragePort;

  constructor(port: ShowcaseStoragePort) {
    this.port = port;
  }

  list(): ShowcaseEvent[] {
    return this.port.getEvents();
  }

  add(event: ShowcaseEvent): void {
    const current = this.port.getEvents();
    // Strict requirement: store last 50 events only, as data only, never images
    const updated = [event, ...current.filter((e) => e.id !== event.id)].slice(
      0,
      MAX_SHOWCASE_EVENTS
    );
    this.port.saveEvents(updated);
  }

  clear(): void {
    this.port.saveEvents([]);
  }
}
