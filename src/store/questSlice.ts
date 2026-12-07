import { StateCreator } from 'zustand';
import {
  Quest,
  QuestType,
  QuestCategory,
  TaskDifficulty,
  HunterRank,
  ShadowSoldier,
  QuestLinkedAction,
  UserProfile,
  UserFitnessProfile,
} from '../types';
import { ShowcaseEvent, eventFromAward } from '@/features/showcase/contracts';
import { awardProgress } from '../engine/progress';
import { systemSound } from '../utils/sound';
import {
  getLocalDateString,
  getYesterdayLocalDateString,
  checkAndResetQuests,
  calculateQuestXp,
  MAX_DAILY_XP_SLOTS,
} from '../utils/questLogic';
import { DIFFICULTY_XP, SEED_QUESTS, generateShadowSoldier } from './coreDomain';

export interface QuestSlice {
  quests: Quest[];
  questXpSlotsUsedToday: number;
  lastQuestResetDate?: string;
  addQuest: (
    title: string,
    description: string,
    difficulty: TaskDifficulty,
    type?: QuestType,
    category?: QuestCategory,
    extras?: {
      scheduledDate?: string;
      reminderTime?: string;
      linkedAction?: QuestLinkedAction;
    }
  ) => void;
  editQuest: (
    id: string,
    updates: Partial<
      Pick<
        Quest,
        | 'title'
        | 'description'
        | 'difficulty'
        | 'type'
        | 'category'
        | 'scheduledDate'
        | 'reminderTime'
        | 'linkedAction'
      >
    >
  ) => void;
  completeQuest: (id: string) => {
    effectiveXp: number;
    leveledUp: boolean;
    rankedUp?: boolean;
    newLevel: number;
    newRank: HunterRank;
    grantsXp: boolean;
    showcaseEvent?: ShowcaseEvent;
  } | null;
  removeQuest: (id: string) => void;
  reorderQuest: (id: string, direction: 'up' | 'down') => void;
  checkDailyReset: () => void;
}

interface QuestRootAccess extends QuestSlice {
  user: UserProfile;
  fitnessProfile: UserFitnessProfile;
  showcaseEvents: ShowcaseEvent[];
  recordShowcaseEvent: (e: ShowcaseEvent) => void;
}

export const createQuestSlice: StateCreator<QuestRootAccess, [], [], QuestSlice> = (set, get) => ({
  quests: SEED_QUESTS,
  questXpSlotsUsedToday: 0,
  lastQuestResetDate: undefined,

  checkDailyReset: () => {
    const state = get();
    const todayStr = getLocalDateString();
    const yesterdayStr = getYesterdayLocalDateString();
    const { updatedQuests, didReset } = checkAndResetQuests(
      state.quests,
      state.lastQuestResetDate,
      todayStr,
      yesterdayStr
    );

    if (didReset) {
      set({
        quests: updatedQuests,
        lastQuestResetDate: todayStr,
        questXpSlotsUsedToday: 0,
      });
    }
  },

  addQuest: (title, description, difficulty, type = 'daily', category = 'Custom', extras) => {
    const state = get();
    const maxOrder = state.quests.reduce((max, q) => Math.max(max, q.order ?? 0), -1);
    const newQuest: Quest = {
      id: `quest_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      title: title.trim(),
      description: description.trim(),
      difficulty,
      xpReward: DIFFICULTY_XP[difficulty],
      completed: false,
      type,
      category,
      scheduledDate: extras?.scheduledDate || undefined,
      reminderTime: extras?.reminderTime || undefined,
      linkedAction: extras?.linkedAction,
      streak: 0,
      order: maxOrder + 1,
      createdAt: Date.now(),
    };
    systemSound.playClick();
    set((s) => ({ quests: [...s.quests, newQuest] }));
  },

  editQuest: (id, updates) => {
    systemSound.playClick();
    set((state) => ({
      quests: state.quests.map((q) => {
        if (q.id !== id) return q;
        const difficulty = updates.difficulty ?? q.difficulty;
        return {
          ...q,
          ...updates,
          difficulty,
          xpReward: DIFFICULTY_XP[difficulty],
        };
      }),
    }));
  },

  completeQuest: (id) => {
    const state = get();
    const todayStr = getLocalDateString();
    const yesterdayStr = getYesterdayLocalDateString();

    const { updatedQuests, didReset } = checkAndResetQuests(
      state.quests,
      state.lastQuestResetDate,
      todayStr,
      yesterdayStr
    );
    const currentQuests = didReset ? updatedQuests : state.quests;
    const currentSlotsUsed = didReset ? 0 : (state.questXpSlotsUsedToday || 0);

    const quest = currentQuests.find((q) => q.id === id);
    if (!quest || quest.completed) return null;

    systemSound.playQuestComplete();

    const { baseXp, grantsXp } = calculateQuestXp(
      quest,
      currentSlotsUsed,
      MAX_DAILY_XP_SLOTS
    );

    const progress = awardProgress({
      source: 'quest',
      baseXp,
      verification: 'manual',
      currentLevel: state.user.level,
      currentXp: state.user.xp,
    });

    if (progress.leveledUp) {
      setTimeout(() => systemSound.playLevelUp(), 400);
    }

    let milestoneShadow: ShadowSoldier | null = null;
    if (Math.floor(progress.newLevel / 5) > Math.floor(state.user.level / 5)) {
      milestoneShadow = generateShadowSoldier(progress.newRank, 'Chance');
      milestoneShadow.name = `Shadow Commander (Lv.${progress.newLevel})`;
    }

    const shadowRoster = milestoneShadow
      ? [milestoneShadow, ...(state.fitnessProfile.shadowRoster || [])]
      : state.fitnessProfile.shadowRoster || [];

    let showcaseEvent: ShowcaseEvent | undefined;
    if (progress.rankedUp || progress.leveledUp) {
      const generated = eventFromAward({
        result: progress,
        user: state.user,
        oldRank: state.user.rank,
      });
      if (generated) {
        showcaseEvent = generated;
        get().recordShowcaseEvent(generated);
      }
    }

    set({
      quests: currentQuests.map((q) =>
        q.id === id
          ? {
              ...q,
              completed: true,
              lastCompletedDate: todayStr,
            }
          : q
      ),
      questXpSlotsUsedToday: grantsXp ? currentSlotsUsed + 1 : currentSlotsUsed,
      lastQuestResetDate: todayStr,
      user: {
        ...state.user,
        xp: progress.newXp,
        totalXp: state.user.totalXp + progress.effectiveXp,
        level: progress.newLevel,
        rank: progress.newRank,
      },
      fitnessProfile: {
        ...state.fitnessProfile,
        shadowRoster,
      },
    });

    return {
      effectiveXp: progress.effectiveXp,
      leveledUp: progress.leveledUp,
      rankedUp: progress.rankedUp,
      newLevel: progress.newLevel,
      newRank: progress.newRank,
      grantsXp,
      showcaseEvent,
    };
  },

  removeQuest: (id) => {
    systemSound.playClick();
    set((state) => ({ quests: state.quests.filter((q) => q.id !== id) }));
  },

  reorderQuest: (id, direction) => {
    const state = get();
    const sorted = [...state.quests].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const index = sorted.findIndex((q) => q.id === id);
    if (index === -1) return;

    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= sorted.length) return;

    const temp = sorted[index];
    sorted[index] = sorted[targetIndex];
    sorted[targetIndex] = temp;

    const reordered = sorted.map((q, idx) => ({ ...q, order: idx }));
    systemSound.playClick();
    set({ quests: reordered });
  },
});
