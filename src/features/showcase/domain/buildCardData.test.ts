import { describe, it, expect } from 'vitest';
import { UserProfile } from '@/types';
import {
  CardOptions,
  DEFAULT_CARD_PRIVACY,
  DEFAULT_CARD_OPTIONS,
} from './types';
import { buildCardData } from './buildCardData';
import {
  eventFromLevelUp,
  eventFromRankUp,
  eventFromPr,
  eventFromWeekClear,
} from './eventFactories';

const MOCK_USER: UserProfile = {
  uid: 'test_hunter',
  displayName: 'Jinwoo',
  level: 18,
  xp: 350,
  totalXp: 8500,
  rank: 'C',
  createdAt: 1700000000000,
};

describe('buildCardData - Privacy Defaults & Field Absence', () => {
  it('strictly hides name and date by default (fields must be absent)', () => {
    const event = eventFromLevelUp({
      level: 19,
      rank: 'C',
      user: MOCK_USER,
    });

    const card = buildCardData(event, MOCK_USER, DEFAULT_CARD_OPTIONS);

    expect(DEFAULT_CARD_PRIVACY.showName).toBe(false);
    expect(DEFAULT_CARD_PRIVACY.showDate).toBe(false);

    // In CardData, hidden fields MUST BE ABSENT (undefined)
    expect(card.hunterName).toBeUndefined();
    expect(card.date).toBeUndefined();
    expect('hunterName' in card && card.hunterName !== undefined).toBe(false);
    expect('date' in card && card.date !== undefined).toBe(false);

    // Visible fields
    expect(card.level).toBe(18);
    expect(card.rank).toBe('C');
    expect(card.subline).toBeDefined();
  });

  it('includes name and date when privacy options explicitly enable them', () => {
    const event = eventFromLevelUp({
      level: 19,
      rank: 'C',
      user: MOCK_USER,
    });

    const options: CardOptions = {
      theme: 'cyan',
      format: 'story',
      privacy: {
        showName: true,
        showDate: true,
        showLevelRank: true,
        showStats: true,
      },
    };

    const card = buildCardData(event, MOCK_USER, options);
    expect(card.hunterName).toBe('Jinwoo');
    expect(card.date).toBe(event.date);
  });

  it('omits rank/level when showLevelRank is false', () => {
    const event = eventFromLevelUp({
      level: 19,
      rank: 'C',
      user: MOCK_USER,
    });

    const options: CardOptions = {
      theme: 'cyan',
      format: 'story',
      privacy: {
        ...DEFAULT_CARD_PRIVACY,
        showLevelRank: false,
      },
    };

    const card = buildCardData(event, MOCK_USER, options);
    expect(card.level).toBeUndefined();
    expect(card.rank).toBeUndefined();
  });

  it('omits subline when showStats is false', () => {
    const event = eventFromLevelUp({
      level: 19,
      rank: 'C',
      user: MOCK_USER,
    });

    const options: CardOptions = {
      theme: 'cyan',
      format: 'story',
      privacy: {
        ...DEFAULT_CARD_PRIVACY,
        showStats: false,
      },
    };

    const card = buildCardData(event, MOCK_USER, options);
    expect(card.subline).toBeUndefined();
  });
});

describe('buildCardData - Event Formats & Headlines', () => {
  it('formats levelUp event headline and subline', () => {
    const event = eventFromLevelUp({
      level: 25,
      rank: 'C',
      user: MOCK_USER,
    });

    const card = buildCardData(event, MOCK_USER);
    expect(card.eventType).toBe('levelUp');
    expect(card.headline).toBe('LEVEL 25');
    expect(card.subline).toContain('C-Rank');
  });

  it('formats rankUp event headline and subline', () => {
    const event = eventFromRankUp({
      oldRank: 'D',
      newRank: 'C',
      level: 20,
      user: MOCK_USER,
    });

    const card = buildCardData(event, MOCK_USER);
    expect(card.eventType).toBe('rankUp');
    expect(card.headline).toBe('RANK UP: C');
    expect(card.subline).toContain('D-Rank');
  });

  it('formats standard weighted PR event headline', () => {
    const event = eventFromPr({
      exerciseId: 'bench_press',
      exerciseName: 'Bench Press',
      weight: 100,
      reps: 5,
      user: MOCK_USER,
    });

    const card = buildCardData(event, MOCK_USER);
    expect(card.eventType).toBe('pr');
    expect(card.headline).toBe('NEW PR: Bench Press 100kg x 5');
    expect(card.subline).toBe('Personal Limit Shattered');
  });

  it('formats bodyweight PR event headline with reps only', () => {
    const event = eventFromPr({
      exerciseId: 'pull_up',
      exerciseName: 'Pull-Up',
      weight: 0,
      reps: 15,
      isBodyweight: true,
      user: MOCK_USER,
    });

    const card = buildCardData(event, MOCK_USER);
    expect(card.headline).toBe('NEW PR: Pull-Up 15 Reps');
  });

  it('formats timed hold PR event headline with seconds', () => {
    const event = eventFromPr({
      exerciseId: 'plank',
      exerciseName: 'Plank',
      weight: 0,
      reps: 1,
      durationSeconds: 120,
      user: MOCK_USER,
    });

    const card = buildCardData(event, MOCK_USER);
    expect(card.headline).toBe('NEW PR: Plank 120s');
  });

  it('formats weekClear event headline and subline', () => {
    const event = eventFromWeekClear({
      weekNumber: 3,
      totalXpEarned: 1250,
      user: MOCK_USER,
    });

    const card = buildCardData(event, MOCK_USER);
    expect(card.eventType).toBe('weekClear');
    expect(card.headline).toBe('GATE CLEARED: WEEK 3');
    expect(card.subline).toContain('+1250 EXP');
  });
});
