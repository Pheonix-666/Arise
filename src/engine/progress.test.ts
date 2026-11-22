import { describe, it, expect } from 'vitest';
import { awardProgress, VERIFICATION_MULTIPLIERS } from './progress';
import { calculateStreaks } from '../store/useStore';

describe('progress engine', () => {
  describe('awardProgress', () => {
    it('applies 0.6 multiplier for manual verification', () => {
      const result = awardProgress({
        source: 'workout',
        baseXp: 100,
        verification: 'manual',
        currentLevel: 1,
        currentXp: 0,
      });

      // 100 * 0.6 = 60
      expect(result.effectiveXp).toBe(60);
      expect(result.newLevel).toBe(1);
      expect(result.newXp).toBe(60);
      expect(result.leveledUp).toBe(false);
      expect(result.rankedUp).toBe(false);
    });

    it('applies 1.0 multiplier for camera and competition verification', () => {
      const cameraResult = awardProgress({
        source: 'camera',
        baseXp: 200,
        verification: 'camera',
        currentLevel: 1,
        currentXp: 0,
      });
      expect(cameraResult.effectiveXp).toBe(200);

      const compResult = awardProgress({
        source: 'challenge',
        baseXp: 200,
        verification: 'competition',
        currentLevel: 1,
        currentXp: 0,
      });
      expect(compResult.effectiveXp).toBe(200);
    });

    it('detects level up and rank up when crossing rank threshold', () => {
      // Level 9 hunter with 1300 XP reaching level 10 (D-Rank threshold)
      // Level 9 needs 500 + 900 = 1400 XP.
      const result = awardProgress({
        source: 'workout',
        baseXp: 250, // 250 * 0.6 = 150
        verification: 'manual',
        currentLevel: 9,
        currentXp: 1350, // 1350 + 150 = 1500 -> level 10 (D-Rank)
      });

      expect(result.newLevel).toBe(10);
      expect(result.leveledUp).toBe(true);
      expect(result.rankedUp).toBe(true);
      expect(result.newRank).toBe('D');
    });
  });

  describe('calculateStreaks', () => {
    it('returns 0 for empty dates', () => {
      expect(calculateStreaks([])).toEqual({ currentStreak: 0, longestStreak: 0 });
    });

    it('calculates consecutive active streak including today', () => {
      const today = new Date().toISOString().slice(0, 10);
      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      const twoDaysAgo = new Date(Date.now() - 86400000 * 2).toISOString().slice(0, 10);

      const result = calculateStreaks([twoDaysAgo, yesterday, today]);
      expect(result.currentStreak).toBe(3);
      expect(result.longestStreak).toBe(3);
    });

    it('resets current streak after a 2+ day gap', () => {
      // Session was 3 days ago
      const threeDaysAgo = new Date(Date.now() - 86400000 * 3).toISOString().slice(0, 10);
      const fourDaysAgo = new Date(Date.now() - 86400000 * 4).toISOString().slice(0, 10);

      const result = calculateStreaks([fourDaysAgo, threeDaysAgo]);
      expect(result.currentStreak).toBe(0);
      expect(result.longestStreak).toBe(2);
    });
  });
});
