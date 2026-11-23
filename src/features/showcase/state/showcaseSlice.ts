import { StateCreator } from 'zustand';
import { ShowcaseEvent, CardOptions, DEFAULT_CARD_OPTIONS } from '../domain/types';
import { MAX_SHOWCASE_EVENTS } from '../data/localShowcaseRepository';

export interface ShowcaseSlice {
  showcaseEvents: ShowcaseEvent[];
  lastCardOptions: CardOptions;
  recordShowcaseEvent: (event: ShowcaseEvent) => void;
  setCardOptions: (options: Partial<CardOptions>) => void;
  clearShowcaseEvents: () => void;
}

export const createShowcaseSlice: StateCreator<
  ShowcaseSlice,
  [],
  [],
  ShowcaseSlice
> = (set) => ({
  showcaseEvents: [],
  lastCardOptions: DEFAULT_CARD_OPTIONS,

  recordShowcaseEvent: (event) =>
    set((state) => ({
      showcaseEvents: [
        event,
        ...state.showcaseEvents.filter((e) => e.id !== event.id),
      ].slice(0, MAX_SHOWCASE_EVENTS),
    })),

  setCardOptions: (options) =>
    set((state) => ({
      lastCardOptions: {
        ...state.lastCardOptions,
        ...options,
        privacy: {
          ...state.lastCardOptions.privacy,
          ...(options.privacy || {}),
        },
      },
    })),

  clearShowcaseEvents: () => set({ showcaseEvents: [] }),
});
