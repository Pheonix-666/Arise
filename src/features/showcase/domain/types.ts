import { HunterRank } from '@/types';

export type ShowcaseEventType = 'levelUp' | 'rankUp' | 'pr' | 'weekClear';

export type CardTheme = 'cyan' | 'violet' | 'crimson';
export type CardFormat = 'story' | 'post';

export interface CardPrivacyOptions {
  showName: boolean;
  showLevelRank: boolean;
  showStats: boolean;
  showDate: boolean;
}

export const DEFAULT_CARD_PRIVACY: CardPrivacyOptions = {
  showName: false,
  showDate: false,
  showLevelRank: true,
  showStats: true,
};

export interface CardOptions {
  theme: CardTheme;
  format: CardFormat;
  privacy: CardPrivacyOptions;
}

export const DEFAULT_CARD_OPTIONS: CardOptions = {
  theme: 'cyan',
  format: 'story',
  privacy: DEFAULT_CARD_PRIVACY,
};

export interface LevelUpPayload {
  level: number;
  rank: HunterRank;
  totalXp?: number;
}

export interface RankUpPayload {
  oldRank: HunterRank;
  newRank: HunterRank;
  level: number;
}

export interface PrPayload {
  exerciseId: string;
  exerciseName: string;
  weight: number;
  reps: number;
  durationSeconds?: number;
  isBodyweight?: boolean;
}

export interface WeekClearPayload {
  weekNumber: number;
  programName?: string;
  totalXpEarned: number;
}

export type ShowcasePayload =
  | LevelUpPayload
  | RankUpPayload
  | PrPayload
  | WeekClearPayload;

export interface ShowcaseEvent {
  id: string;
  type: ShowcaseEventType;
  timestamp: number;
  date: string; // YYYY-MM-DD
  payload: ShowcasePayload;
  // Raw context if present
  hunterName?: string;
  rank?: HunterRank;
  level?: number;
  verification?: 'camera' | 'manual';
  streakDays?: number;
  xpEarned?: number;
}

export interface ThemeTokens {
  name: CardTheme;
  primary: string;
  glow: string;
  border: string;
  bg: string;
  accentSecondary: string;
}

export interface CardDimensions {
  width: number;
  height: number;
  format: CardFormat;
}

export interface CardData {
  eventType: ShowcaseEventType;
  headline: string;
  subline?: string;
  themeTokens: ThemeTokens;
  dimensions: CardDimensions;
  altText: string;
  // Privacy-guarded fields: MUST BE ABSENT (undefined) when privacy toggle is false
  hunterName?: string;
  date?: string;
  rank?: HunterRank;
  level?: number;
  verification?: 'camera' | 'manual';
  streakDays?: number;
  xpEarned?: number;
}
