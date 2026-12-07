import { describe, it, expect } from 'vitest';
import {
  getLocalDateString,
  getYesterdayLocalDateString,
  isQuestMissedYesterday,
  checkAndResetQuests,
  calculateQuestXp,
  MAX_DAILY_XP_SLOTS,
  computeProductivityStats,
  getQuestsForDate,
} from './questLogic';
import { Quest } from '../types';

describe('questLogic - Milestone M1', () => {
  const today = '2026-11-22';
  const yesterday = '2026-11-21';
  const twoDaysAgo = '2026-11-20';

  const baseDailyQuest: Quest = {
    id: 'quest_daily_1',
    title: '100 Push-ups',
    description: 'Chest & Triceps power',
    difficulty: 'D',
    xpReward: 100,
    completed: false,
    type: 'daily',
    category: 'Body',
    streak: 0,
    order: 0,
    createdAt: new Date(`${twoDaysAgo}T10:00:00`).getTime(),
  };

  const baseOneTimeQuest: Quest = {
    id: 'quest_onetime_1',
    title: 'Clean Room',
    description: 'Clear desk',
    difficulty: 'E',
    xpReward: 50,
    completed: true,
    type: 'one-time',
    category: 'Custom',
    streak: 0,
    order: 1,
    createdAt: new Date(`${twoDaysAgo}T10:00:00`).getTime(),
  };

  describe('Date Helpers', () => {
    it('returns local date in YYYY-MM-DD format', () => {
      const d = new Date(2026, 10, 22); // Month is 0-indexed, 10 = Nov
      expect(getLocalDateString(d)).toBe('2026-11-22');
    });

    it('returns yesterday local date correctly', () => {
      const d = new Date(2026, 10, 22);
      expect(getYesterdayLocalDateString(d)).toBe('2026-11-21');
    });

    it('handles month and year boundaries correctly', () => {
      const jan1 = new Date(2026, 0, 1);
      expect(getYesterdayLocalDateString(jan1)).toBe('2025-12-31');
    });
  });

  describe('checkAndResetQuests - Daily Reset', () => {
    it('is idempotent: does not reset if lastResetDate is already today', () => {
      const quests: Quest[] = [{ ...baseDailyQuest, completed: true, streak: 3 }];
      const result = checkAndResetQuests(quests, today, today, yesterday);
      expect(result.didReset).toBe(false);
      expect(result.updatedQuests).toBe(quests);
    });

    it('resets completed status to false on a new day for daily quests', () => {
      const quests: Quest[] = [
        {
          ...baseDailyQuest,
          completed: true,
          lastCompletedDate: yesterday,
          streak: 2,
        },
      ];
      const result = checkAndResetQuests(quests, yesterday, today, yesterday);
      expect(result.didReset).toBe(true);
      expect(result.updatedQuests[0].completed).toBe(false);
    });

    it('increments streak if completed yesterday', () => {
      const quests: Quest[] = [
        {
          ...baseDailyQuest,
          completed: true,
          lastCompletedDate: yesterday,
          streak: 2,
        },
      ];
      const result = checkAndResetQuests(quests, yesterday, today, yesterday);
      expect(result.updatedQuests[0].streak).toBe(3);
    });

    it('resets streak to 0 if missed yesterday', () => {
      const quests: Quest[] = [
        {
          ...baseDailyQuest,
          completed: false,
          lastCompletedDate: twoDaysAgo,
          streak: 5,
        },
      ];
      const result = checkAndResetQuests(quests, yesterday, today, yesterday);
      expect(result.didReset).toBe(true);
      expect(result.updatedQuests[0].streak).toBe(0);
      expect(result.updatedQuests[0].completed).toBe(false);
    });

    it('preserves one-time quests without resetting completion or altering streak', () => {
      const quests: Quest[] = [
        baseOneTimeQuest,
        {
          ...baseDailyQuest,
          completed: true,
          lastCompletedDate: yesterday,
          streak: 1,
        },
      ];
      const result = checkAndResetQuests(quests, yesterday, today, yesterday);
      expect(result.didReset).toBe(true);
      expect(result.updatedQuests[0].completed).toBe(true);
      expect(result.updatedQuests[0].streak).toBe(0);
      expect(result.updatedQuests[1].completed).toBe(false);
      expect(result.updatedQuests[1].streak).toBe(2);
    });
  });

  describe('calculateQuestXp - Anti-Farming & Streak Bonuses', () => {
    it('awards full base XP with 0 streak when slots are available', () => {
      const quest = { ...baseDailyQuest, xpReward: 100, streak: 0 };
      const result = calculateQuestXp(quest, 0, MAX_DAILY_XP_SLOTS);
      expect(result.grantsXp).toBe(true);
      expect(result.streakBonusPercent).toBe(0);
      expect(result.baseXp).toBe(100);
    });

    it('applies +5% bonus per streak day up to max +25%', () => {
      const quest1 = { ...baseDailyQuest, xpReward: 100, streak: 1 };
      expect(calculateQuestXp(quest1, 0).baseXp).toBe(105);
      expect(calculateQuestXp(quest1, 0).streakBonusPercent).toBe(5);

      const quest3 = { ...baseDailyQuest, xpReward: 100, streak: 3 };
      expect(calculateQuestXp(quest3, 0).baseXp).toBe(115);
      expect(calculateQuestXp(quest3, 0).streakBonusPercent).toBe(15);

      const quest5 = { ...baseDailyQuest, xpReward: 100, streak: 5 };
      expect(calculateQuestXp(quest5, 0).baseXp).toBe(125);
      expect(calculateQuestXp(quest5, 0).streakBonusPercent).toBe(25);

      const quest10 = { ...baseDailyQuest, xpReward: 100, streak: 10 };
      expect(calculateQuestXp(quest10, 0).baseXp).toBe(125); // capped at 25%
      expect(calculateQuestXp(quest10, 0).streakBonusPercent).toBe(25);
    });

    it('enforces 5 slots per day anti-farming cap', () => {
      const quest = { ...baseDailyQuest, xpReward: 200, streak: 2 };

      // Slots 0 to 4 grant XP
      for (let slots = 0; slots < 5; slots++) {
        const res = calculateQuestXp(quest, slots, 5);
        expect(res.grantsXp).toBe(true);
        expect(res.baseXp).toBe(220); // 200 + 10%
      }

      // Slot 5 (the 6th quest) yields 0 XP
      const cappedRes = calculateQuestXp(quest, 5, 5);
      expect(cappedRes.grantsXp).toBe(false);
      expect(cappedRes.baseXp).toBe(0);
      expect(cappedRes.streakBonusPercent).toBe(0);

      // Slot 6+ yields 0 XP
      const overCappedRes = calculateQuestXp(quest, 6, 5);
      expect(overCappedRes.grantsXp).toBe(false);
      expect(overCappedRes.baseXp).toBe(0);
    });
  });

  describe('isQuestMissedYesterday - Penalty Indicator', () => {
    it('returns false for one-time quests', () => {
      expect(isQuestMissedYesterday(baseOneTimeQuest, today, yesterday)).toBe(false);
    });

    it('returns false for daily quests created today', () => {
      const newTodayQuest: Quest = {
        ...baseDailyQuest,
        createdAt: new Date(`${today}T08:00:00`).getTime(),
        lastCompletedDate: undefined,
      };
      expect(isQuestMissedYesterday(newTodayQuest, today, yesterday)).toBe(false);
    });

    it('returns false if daily quest was completed yesterday', () => {
      const completedYesterdayQuest: Quest = {
        ...baseDailyQuest,
        lastCompletedDate: yesterday,
        streak: 1,
      };
      expect(isQuestMissedYesterday(completedYesterdayQuest, today, yesterday)).toBe(false);
    });

    it('returns true if daily quest existed yesterday and was NOT completed yesterday', () => {
      const missedQuest: Quest = {
        ...baseDailyQuest,
        lastCompletedDate: twoDaysAgo,
        streak: 0,
      };
      expect(isQuestMissedYesterday(missedQuest, today, yesterday)).toBe(true);
    });

    it('returns true if never completed and created before today', () => {
      const neverDoneQuest: Quest = {
        ...baseDailyQuest,
        lastCompletedDate: undefined,
        streak: 0,
      };
      expect(isQuestMissedYesterday(neverDoneQuest, today, yesterday)).toBe(true);
    });

    it('preserves penalty tag after being completed today if it was missed yesterday', () => {
      const completedTodayAfterMissedYesterday: Quest = {
        ...baseDailyQuest,
        lastCompletedDate: today,
        streak: 0, // Reset to 0 this morning because yesterday was missed
      };
      expect(isQuestMissedYesterday(completedTodayAfterMissedYesterday, today, yesterday)).toBe(true);
    });

    it('does not show penalty tag after being completed today if it was done yesterday', () => {
      const completedTodayAfterDoneYesterday: Quest = {
        ...baseDailyQuest,
        lastCompletedDate: today,
        streak: 2, // Incremented this morning because yesterday was done
      };
      expect(isQuestMissedYesterday(completedTodayAfterDoneYesterday, today, yesterday)).toBe(false);
    });
  });

  describe('computeProductivityStats & getQuestsForDate', () => {
    it('computes completion rate, best streak, integrated count, and category breakdown', () => {
      const sample: Quest[] = [
        { ...baseDailyQuest, id: 'a', completed: true, streak: 4, category: 'Body', linkedAction: { type: 'workout', label: 'Leg Day' } },
        { ...baseOneTimeQuest, id: 'b', completed: false, category: 'Work', scheduledDate: '2026-12-07' },
        { ...baseOneTimeQuest, id: 'c', completed: true, category: 'Mind' },
      ];
      const stats = computeProductivityStats(sample);
      expect(stats.total).toBe(3);
      expect(stats.completed).toBe(2);
      expect(stats.completionRate).toBe(67);
      expect(stats.bestStreak).toBe(4);
      expect(stats.integratedCount).toBe(1);
      expect(stats.byCategory.Body).toEqual({ total: 1, completed: 1 });
      expect(stats.byCategory.Work).toEqual({ total: 1, completed: 0 });
    });

    it('filters quests scheduled or completed on a specific date', () => {
      const sample: Quest[] = [
        { ...baseOneTimeQuest, id: 's1', scheduledDate: '2026-12-10' },
        { ...baseOneTimeQuest, id: 's2', scheduledDate: '2026-12-11' },
      ];
      expect(getQuestsForDate(sample, '2026-12-10').map((q) => q.id)).toEqual(['s1']);
    });
  });
});
