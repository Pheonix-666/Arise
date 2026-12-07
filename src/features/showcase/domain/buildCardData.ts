import { UserProfile } from '@/types';
import {
  ShowcaseEvent,
  CardOptions,
  CardData,
  ThemeTokens,
  CardTheme,
  CardFormat,
  CardDimensions,
  DEFAULT_CARD_OPTIONS,
  LevelUpPayload,
  RankUpPayload,
  PrPayload,
  WeekClearPayload,
} from './types';

export const THEME_TOKENS: Record<CardTheme, ThemeTokens> = {
  cyan: {
    name: 'cyan',
    primary: '#00f2ff',
    glow: 'rgba(0, 242, 255, 0.5)',
    border: 'rgba(0, 242, 255, 0.35)',
    bg: '#030508',
    accentSecondary: '#8b5cf6',
  },
  violet: {
    name: 'violet',
    primary: '#8b5cf6',
    glow: 'rgba(139, 92, 246, 0.5)',
    border: 'rgba(139, 92, 246, 0.35)',
    bg: '#030508',
    accentSecondary: '#00f2ff',
  },
  crimson: {
    name: 'crimson',
    primary: '#ff0033',
    glow: 'rgba(255, 0, 51, 0.5)',
    border: 'rgba(255, 0, 51, 0.35)',
    bg: '#030508',
    accentSecondary: '#fbbf24',
  },
};

export const FORMAT_DIMENSIONS: Record<CardFormat, CardDimensions> = {
  story: { width: 1080, height: 1920, format: 'story' },
  post: { width: 1080, height: 1350, format: 'post' },
};

function formatHeadline(event: ShowcaseEvent): string {
  switch (event.type) {
    case 'levelUp': {
      const p = event.payload as LevelUpPayload;
      return `LEVEL ${p.level}`;
    }
    case 'rankUp': {
      const p = event.payload as RankUpPayload;
      return `RANK UP: ${p.newRank}`;
    }
    case 'pr': {
      const p = event.payload as PrPayload;
      if (p.durationSeconds) {
        return `NEW PR: ${p.exerciseName} ${p.durationSeconds}s`;
      }
      if (p.isBodyweight || p.weight === 0) {
        return `NEW PR: ${p.exerciseName} ${p.reps} Reps`;
      }
      return `NEW PR: ${p.exerciseName} ${p.weight}kg x ${p.reps}`;
    }
    case 'weekClear': {
      const p = event.payload as WeekClearPayload;
      return `GATE CLEARED: WEEK ${p.weekNumber}`;
    }
  }
}

function formatSubline(event: ShowcaseEvent): string {
  switch (event.type) {
    case 'levelUp': {
      const p = event.payload as LevelUpPayload;
      return `Advanced to ${p.rank}-Rank Hunter`;
    }
    case 'rankUp': {
      const p = event.payload as RankUpPayload;
      return `Ascended from ${p.oldRank}-Rank // Level ${p.level}`;
    }
    case 'pr': {
      return 'Personal Limit Shattered';
    }
    case 'weekClear': {
      const p = event.payload as WeekClearPayload;
      return `Conquered Gate Protocol // +${p.totalXpEarned} EXP`;
    }
  }
}

function generateAltText(
  event: ShowcaseEvent,
  headline: string,
  user: UserProfile,
  options: CardOptions
): string {
  const parts: string[] = ['ARISE Achievement Card'];
  if (options.privacy.showName) {
    parts.push(`for ${user.displayName}`);
  }
  parts.push(`celebrating: ${headline}`);
  if (options.privacy.showLevelRank) {
    parts.push(`(${user.rank}-Rank Hunter, Level ${user.level})`);
  }
  if (options.privacy.showDate) {
    parts.push(`on ${event.date}`);
  }
  return parts.join(' ');
}

export function buildCardData(
  event: ShowcaseEvent,
  user: UserProfile,
  options: CardOptions = DEFAULT_CARD_OPTIONS
): CardData {
  const themeTokens = THEME_TOKENS[options.theme] || THEME_TOKENS.cyan;
  const dimensions = FORMAT_DIMENSIONS[options.format] || FORMAT_DIMENSIONS.story;
  const headline = formatHeadline(event);
  const altText = generateAltText(event, headline, user, options);

  const cardData: CardData = {
    eventType: event.type,
    headline,
    themeTokens,
    dimensions,
    altText,
  };

  // Strictly enforce privacy: hidden fields MUST BE ABSENT (undefined)
  if (options.privacy.showStats) {
    cardData.subline = formatSubline(event);
    cardData.streakDays = event.streakDays;
    cardData.xpEarned = event.xpEarned;
  }
  if (event.verification) {
    cardData.verification = event.verification;
  }
  if (options.privacy.showName) {
    cardData.hunterName = user.displayName;
  }
  if (options.privacy.showDate) {
    cardData.date = event.date;
  }
  if (options.privacy.showLevelRank) {
    cardData.rank = user.rank;
    cardData.level = user.level;
  }

  return cardData;
}
