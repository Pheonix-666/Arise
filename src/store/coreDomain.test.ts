import { describe, it, expect } from 'vitest';
import { resolveProgramById, calculateStreaks } from './coreDomain';
import { Program } from '../types';

describe('store coreDomain helpers', () => {
  it('resolves built-in programs and falls back to customPrograms', () => {
    const builtIn = resolveProgramById('full_body_3x', []);
    expect(builtIn?.id).toBe('full_body_3x');

    const customProg: Program = {
      id: 'custom_test_1',
      name: 'My Custom Split',
      tier: 'Dungeon',
      difficulty: 'Intermediate',
      daysPerWeek: 3,
      description: 'Test custom program',
      primaryStats: ['STR'],
      days: [],
      isCustom: true,
    };

    expect(resolveProgramById('custom_test_1', [customProg])?.name).toBe('My Custom Split');
    expect(resolveProgramById('missing_id', [customProg])).toBeNull();
    expect(resolveProgramById(undefined, [customProg])).toBeNull();
  });

  it('computes longest streak across consecutive dates', () => {
    const res = calculateStreaks(['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-10']);
    expect(res.longestStreak).toBe(3);
  });
});
