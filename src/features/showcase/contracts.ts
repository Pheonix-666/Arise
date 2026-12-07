// UI-free contract exports for the Showcase feature module

// Domain Types
export type {
  ShowcaseEvent,
  ShowcaseEventType,
  CardOptions,
  CardData,
  CardTheme,
  CardFormat,
  CardPrivacyOptions,
  LevelUpPayload,
  RankUpPayload,
  PrPayload,
  WeekClearPayload,
} from './domain/types';

export { DEFAULT_CARD_OPTIONS, DEFAULT_CARD_PRIVACY } from './domain/types';

// Domain Event Factories
export {
  eventFromAward,
  eventFromPr,
  eventFromWeekClear,
  eventFromLevelUp,
  eventFromRankUp,
} from './domain/eventFactories';

// Domain Builders
export { buildCardData } from './domain/buildCardData';
export { buildRecapSummary } from './domain/recap';
export type { RecapPeriod, RecapSummary, RecapMartialSession } from './domain/recap';

// Data Contracts
export type { ShowcaseRepository } from './data/types';
export { LocalShowcaseRepository } from './data/localShowcaseRepository';

// State Slice
export { createShowcaseSlice } from './state/showcaseSlice';
export type { ShowcaseSlice } from './state/showcaseSlice';
