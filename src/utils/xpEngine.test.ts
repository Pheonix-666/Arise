import { describe, it, expect } from 'vitest';
import {
  xpForLevel,
  calculateSessionXp,
  applyStatXp,
  checkLevelUp,
  calcOneRepMax,
  buildUpdatedPrs,
} from './xpEngine';
import { SetLog, PersonalRecord, StatBlock } from '../types';

describe('xpEngine', () => {
  describe('xpForLevel', () => {
    it('calculates 500 + 100 * level correctly', () => {
      expect(xpForLevel(1)).toBe(600);
      expect(xpForLevel(2)).toBe(700);
      expect(xpForLevel(10)).toBe(1500);
    });
  });

  describe('calcOneRepMax', () => {
    it('returns exact weight if reps === 1', () => {
      expect(calcOneRepMax(100, 1)).toBe(100);
    });

    it('calculates Epley 1RM formula weight * (1 + reps/30)', () => {
      // 100 * (1 + 10/30) = 133.33 -> 133
      expect(calcOneRepMax(100, 10)).toBe(133);
      // 60 * (1 + 5/30) = 60 * 1.1666 = 70
      expect(calcOneRepMax(60, 5)).toBe(70);
    });
  });

  describe('checkLevelUp', () => {
    it('does not level up if added XP is below needed', () => {
      const result = checkLevelUp(1, 0, 500);
      expect(result).toEqual({ newLevel: 1, newXp: 500, levelsGained: 0 });
    });

    it('levels up once when crossing xpForLevel(1) = 600', () => {
      const result = checkLevelUp(1, 100, 550); // 650 total -> level 2, 50 xp
      expect(result).toEqual({ newLevel: 2, newXp: 50, levelsGained: 1 });
    });

    it('handles multiple level jumps', () => {
      // Level 1 needs 600. Level 2 needs 700. Total needed for Level 3 = 1300.
      const result = checkLevelUp(1, 0, 1350);
      expect(result).toEqual({ newLevel: 3, newXp: 50, levelsGained: 2 });
    });
  });

  describe('applyStatXp', () => {
    it('accumulates stat XP and increments points at 500 XP threshold', () => {
      const currentStats: StatBlock = { STR: 10, VIT: 10, AGI: 10, SENSE: 10 };
      const currentProgress: StatBlock = { STR: 450, VIT: 100, AGI: 0, SENSE: 0 };
      const earned = { STR: 100, VIT: 50 }; // STR hits 550 -> +1 pt, 50 progress

      const { newStats, newProgress } = applyStatXp(currentStats, currentProgress, earned);

      expect(newStats.STR).toBe(11);
      expect(newProgress.STR).toBe(50);
      expect(newStats.VIT).toBe(10);
      expect(newProgress.VIT).toBe(150);
    });
  });

  describe('calculateSessionXp & PRs', () => {
    it('calculates weighted exercise XP and detects PR', () => {
      const sets: SetLog[] = [
        { exerciseId: 'bench_press', setIndex: 0, weight: 100, reps: 5, completedAt: 1000 },
      ];
      const prs: Record<string, PersonalRecord> = {
        bench_press: { exerciseId: 'bench_press', bestWeight: 80, bestReps: 5, achievedDate: '2026-01-01' },
      };

      const result = calculateSessionXp(sets, prs);
      expect(result.totalXp).toBeGreaterThan(0);
      expect(result.prsHit).toContain('bench_press');
      expect(result.statXp.STR).toBeGreaterThan(0);
    });

    it('detects bodyweight exercise PR based on reps when weight is 0', () => {
      const sets: SetLog[] = [
        { exerciseId: 'push_up', setIndex: 0, weight: 0, reps: 30, completedAt: 1000 },
      ];
      const prs: Record<string, PersonalRecord> = {
        push_up: { exerciseId: 'push_up', bestWeight: 0, bestReps: 25, achievedDate: '2026-01-01' },
      };

      const result = calculateSessionXp(sets, prs);
      expect(result.prsHit).toContain('push_up');
    });

    it('detects timed hold PR based on durationSeconds', () => {
      const sets: SetLog[] = [
        { exerciseId: 'plank', setIndex: 0, durationSeconds: 90, reps: 0, weight: 0, completedAt: 1000 },
      ];
      const prs: Record<string, PersonalRecord> = {
        plank: { exerciseId: 'plank', bestWeight: 0, bestReps: 60, bestDurationSeconds: 60, achievedDate: '2026-01-01' },
      };

      const result = calculateSessionXp(sets, prs);
      expect(result.prsHit).toContain('plank');
    });

    it('returns 0 XP for empty sets', () => {
      const result = calculateSessionXp([], {});
      expect(result.totalXp).toBe(0);
      expect(result.prsHit).toEqual([]);
    });
  });

  describe('buildUpdatedPrs', () => {
    it('updates weighted PR with 1RM', () => {
      const existing: Record<string, PersonalRecord> = {};
      const sets: SetLog[] = [
        { exerciseId: 'bench_press', setIndex: 0, weight: 100, reps: 10, completedAt: 1000 },
      ];

      const updated = buildUpdatedPrs(existing, sets, '2026-11-21');
      expect(updated.bench_press).toBeDefined();
      expect(updated.bench_press.bestWeight).toBe(100);
      expect(updated.bench_press.bestReps).toBe(10);
      expect(updated.bench_press.oneRepMax).toBe(133);
      expect(updated.bench_press.achievedDate).toBe('2026-11-21');
    });

    it('updates bodyweight PR using reps', () => {
      const existing: Record<string, PersonalRecord> = {
        push_up: { exerciseId: 'push_up', bestWeight: 0, bestReps: 20, achievedDate: '2026-01-01' },
      };
      const sets: SetLog[] = [
        { exerciseId: 'push_up', setIndex: 0, weight: 0, reps: 35, completedAt: 1000 },
      ];

      const updated = buildUpdatedPrs(existing, sets, '2026-11-21');
      expect(updated.push_up.bestReps).toBe(35);
      expect(updated.push_up.bestWeight).toBe(0);
    });

    it('updates timed hold PR using durationSeconds', () => {
      const existing: Record<string, PersonalRecord> = {
        plank: { exerciseId: 'plank', bestWeight: 0, bestReps: 45, bestDurationSeconds: 45, achievedDate: '2026-01-01' },
      };
      const sets: SetLog[] = [
        { exerciseId: 'plank', setIndex: 0, durationSeconds: 75, reps: 0, weight: 0, completedAt: 1000 },
      ];

      const updated = buildUpdatedPrs(existing, sets, '2026-11-21');
      expect(updated.plank.bestDurationSeconds).toBe(75);
      expect(updated.plank.bestReps).toBe(75);
    });
  });
});
