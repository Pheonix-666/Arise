import { Quest, QuestCategory } from '../types';

export const MAX_DAILY_XP_SLOTS = 5;

/**
 * Returns a date string formatted as local YYYY-MM-DD.
 */
export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns yesterday's local date string formatted as YYYY-MM-DD.
 */
export function getYesterdayLocalDateString(date: Date = new Date()): string {
  const yesterday = new Date(date);
  yesterday.setDate(yesterday.getDate() - 1);
  return getLocalDateString(yesterday);
}

/**
 * Determines whether a daily quest was missed yesterday.
 * Only applies to daily quests created before today that were not completed yesterday.
 */
export function isQuestMissedYesterday(
  quest: Quest,
  todayStr: string = getLocalDateString(),
  yesterdayStr: string = getYesterdayLocalDateString()
): boolean {
  if (quest.type !== 'daily') return false;

  // A quest created today was not available yesterday, so it cannot be penalized
  const createdDateStr = getLocalDateString(new Date(quest.createdAt));
  if (createdDateStr >= todayStr) return false;

  // If not completed today: was it completed yesterday?
  if (quest.lastCompletedDate !== todayStr) {
    return quest.lastCompletedDate !== yesterdayStr;
  }

  // If completed today: streak was reset to 0 this morning if yesterday was missed
  return (quest.streak ?? 0) === 0;

  return true;
}

/**
 * Evaluates quests and performs daily reset when a new calendar day is detected.
 * Resets completed status for daily quests, increments streak if done yesterday, resets streak if missed.
 */
export function checkAndResetQuests(
  quests: Quest[],
  lastResetDate: string | undefined,
  todayStr: string = getLocalDateString(),
  yesterdayStr: string = getYesterdayLocalDateString()
): { updatedQuests: Quest[]; didReset: boolean } {
  if (lastResetDate === todayStr) {
    return { updatedQuests: quests, didReset: false };
  }

  const updatedQuests = quests.map((q) => {
    if (q.type !== 'daily') return q;

    const doneYesterday = q.lastCompletedDate === yesterdayStr;

    return {
      ...q,
      completed: false,
      streak: doneYesterday ? q.streak + 1 : 0,
    };
  });

  return { updatedQuests, didReset: true };
}

/**
 * Computes base XP with daily quest streak bonus (+5% per streak day, max +25%).
 * Enforces anti-farming slot cap (at most 5 quests per day grant XP).
 */
export function calculateQuestXp(
  quest: Quest,
  slotsUsedToday: number,
  maxSlots: number = MAX_DAILY_XP_SLOTS
): { baseXp: number; streakBonusPercent: number; grantsXp: boolean } {
  if (slotsUsedToday >= maxSlots) {
    return { baseXp: 0, streakBonusPercent: 0, grantsXp: false };
  }

  const streakBonusPercent = Math.min(25, (quest.streak || 0) * 5);
  const baseXp = Math.round(quest.xpReward * (1 + streakBonusPercent / 100));

  return { baseXp, streakBonusPercent, grantsXp: true };
}

export interface ProductivityStats {
  total: number;
  completed: number;
  completionRate: number;
  bestStreak: number;
  integratedCount: number;
  byCategory: Record<QuestCategory, { total: number; completed: number }>;
}

/**
 * Computes productivity metrics across all tracked quests and habits.
 */
export function computeProductivityStats(quests: Quest[]): ProductivityStats {
  const byCategory: Record<QuestCategory, { total: number; completed: number }> = {
    Body: { total: 0, completed: 0 },
    Mind: { total: 0, completed: 0 },
    Work: { total: 0, completed: 0 },
    Custom: { total: 0, completed: 0 },
  };

  let completed = 0;
  let bestStreak = 0;
  let integratedCount = 0;

  for (const q of quests) {
    const cat = q.category || 'Custom';
    byCategory[cat].total += 1;
    if (q.completed) {
      completed += 1;
      byCategory[cat].completed += 1;
    }
    if ((q.streak || 0) > bestStreak) {
      bestStreak = q.streak || 0;
    }
    if (q.linkedAction) {
      integratedCount += 1;
    }
  }

  const total = quests.length;
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

  return { total, completed, completionRate, bestStreak, integratedCount, byCategory };
}

/**
 * Returns quests scheduled for a given YYYY-MM-DD date, plus active daily habits.
 */
export function getQuestsForDate(quests: Quest[], dateStr: string): Quest[] {
  return quests.filter(
    (q) =>
      q.scheduledDate === dateStr ||
      q.lastCompletedDate === dateStr ||
      (q.type === 'daily' && !q.scheduledDate)
  );
}

