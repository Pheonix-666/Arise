import { describe, it, expect } from 'vitest';
import { UserProfile } from '@/types';
import { DEFAULT_CARD_PRIVACY } from './types';
import { buildCardData } from './buildCardData';
import { eventFromLevelUp } from './eventFactories';

const MOCK_USER: UserProfile = {
  uid: 'test_hunter',
  displayName: 'Jinwoo',
  level: 18,
  xp: 350,
  totalXp: 8500,
  rank: 'C',
  createdAt: 1700000000000,
};

describe('Card Themes & Formats Dimensions', () => {
  it('applies story and post dimensions correctly', () => {
    const event = eventFromLevelUp({ level: 5, rank: 'E', user: MOCK_USER });

    const storyCard = buildCardData(event, MOCK_USER, {
      theme: 'cyan',
      format: 'story',
      privacy: DEFAULT_CARD_PRIVACY,
    });
    expect(storyCard.dimensions).toEqual({ width: 1080, height: 1920, format: 'story' });

    const postCard = buildCardData(event, MOCK_USER, {
      theme: 'cyan',
      format: 'post',
      privacy: DEFAULT_CARD_PRIVACY,
    });
    expect(postCard.dimensions).toEqual({ width: 1080, height: 1350, format: 'post' });
  });

  it('maps cyan, violet, and crimson themes', () => {
    const event = eventFromLevelUp({ level: 5, rank: 'E', user: MOCK_USER });

    const cyanCard = buildCardData(event, MOCK_USER, {
      theme: 'cyan',
      format: 'story',
      privacy: DEFAULT_CARD_PRIVACY,
    });
    expect(cyanCard.themeTokens.primary).toBe('#00f2ff');

    const violetCard = buildCardData(event, MOCK_USER, {
      theme: 'violet',
      format: 'story',
      privacy: DEFAULT_CARD_PRIVACY,
    });
    expect(violetCard.themeTokens.primary).toBe('#8b5cf6');

    const crimsonCard = buildCardData(event, MOCK_USER, {
      theme: 'crimson',
      format: 'story',
      privacy: DEFAULT_CARD_PRIVACY,
    });
    expect(crimsonCard.themeTokens.primary).toBe('#ff0033');
  });
});
