import { describe, it, expect } from 'vitest';
import { UserProfile } from '@/types';
import {
  eventFromLevelUp,
  eventFromRankUp,
  eventFromPr,
  eventFromWeekClear,
  eventFromAward,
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

describe('eventFactories - eventFromAward & Specific Builders', () => {
  it('creates rankUp event when result.rankedUp is true', () => {
    const evt = eventFromAward({
      result: {
        newLevel: 20,
        newXp: 0,
        leveledUp: true,
        rankedUp: true,
        newRank: 'C',
        effectiveXp: 300,
      },
      user: MOCK_USER,
      oldRank: 'D',
    });

    expect(evt).not.toBeNull();
    expect(evt?.type).toBe('rankUp');
    expect(evt?.rank).toBe('C');
    expect((evt?.payload as { newRank: string }).newRank).toBe('C');
  });

  it('creates weekClear event when weekClear flag is set', () => {
    const evt = eventFromAward({
      result: {
        newLevel: 18,
        newXp: 100,
        leveledUp: false,
        rankedUp: false,
        newRank: 'C',
        effectiveXp: 600,
      },
      user: MOCK_USER,
      weekClear: true,
      weekNumber: 4,
    });

    expect(evt).not.toBeNull();
    expect(evt?.type).toBe('weekClear');
    expect((evt?.payload as { weekNumber: number }).weekNumber).toBe(4);
  });

  it('creates pr event when pr details are supplied', () => {
    const evt = eventFromAward({
      result: {
        newLevel: 18,
        newXp: 100,
        leveledUp: false,
        rankedUp: false,
        newRank: 'C',
        effectiveXp: 150,
      },
      user: MOCK_USER,
      pr: {
        exerciseId: 'squat',
        exerciseName: 'Squat',
        weight: 120,
        reps: 3,
      },
    });

    expect(evt).not.toBeNull();
    expect(evt?.type).toBe('pr');
    expect((evt?.payload as { weight: number }).weight).toBe(120);
  });

  it('creates levelUp event when leveledUp is true', () => {
    const evt = eventFromAward({
      result: {
        newLevel: 19,
        newXp: 50,
        leveledUp: true,
        rankedUp: false,
        newRank: 'C',
        effectiveXp: 200,
      },
      user: MOCK_USER,
    });

    expect(evt).not.toBeNull();
    expect(evt?.type).toBe('levelUp');
    expect((evt?.payload as { level: number }).level).toBe(19);
  });

  it('returns null when no achievement condition was met', () => {
    const evt = eventFromAward({
      result: {
        newLevel: 18,
        newXp: 200,
        leveledUp: false,
        rankedUp: false,
        newRank: 'C',
        effectiveXp: 50,
      },
      user: MOCK_USER,
    });

    expect(evt).toBeNull();
  });

  it('assigns unique id and current timestamp to generated events', () => {
    const evt1 = eventFromLevelUp({ level: 2, rank: 'E', user: MOCK_USER });
    const evt2 = eventFromLevelUp({ level: 2, rank: 'E', user: MOCK_USER });

    expect(evt1.id).toBeDefined();
    expect(evt2.id).toBeDefined();
    expect(evt1.id).not.toBe(evt2.id);
    expect(typeof evt1.timestamp).toBe('number');
    expect(evt1.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
