import {
  UserProfile,
  Quest,
  WorkoutSession,
  UserFitnessProfile,
  PersonalRecord,
  HunterRank,
  ShadowSoldier,
  TaskDifficulty,
  Program,
} from '../types';
import { ShowcaseEvent } from '@/features/showcase/contracts';
import { PROGRAM_BY_ID } from '../data/programs';

const SHADOW_TITLES = [
  'Infantry',
  'Knight',
  'Commander',
  'Beast',
  'Archmage',
  'General',
  'Warlord',
  'Guardian',
  'Assassin',
  'Vanguard',
  'Ironclaw',
  'Bloodfang',
  'Void Stalker',
];

export function generateShadowSoldier(
  userRank: HunterRank,
  sourceType: 'PR' | 'ProgramClear' | 'Chance'
): ShadowSoldier {
  const RANKS: HunterRank[] = ['E', 'D', 'C', 'B', 'A', 'S'];
  const userRankIdx = Math.max(0, RANKS.indexOf(userRank));

  let tier = userRank;
  if (Math.random() < 0.15 && userRankIdx < RANKS.length - 1) {
    tier = RANKS[Math.min(userRankIdx + 1, RANKS.length - 1)];
  }

  const randomTitle = SHADOW_TITLES[Math.floor(Math.random() * SHADOW_TITLES.length)];
  const shadowId = `shadow_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

  return {
    id: shadowId,
    name: `Shadow ${randomTitle}`,
    tier,
    sourceType,
    extractedAt: Date.now(),
    power: (RANKS.indexOf(tier) + 1) * 200 + Math.floor(Math.random() * 80),
  };
}

export interface FinishWorkoutResult {
  sessionId: string;
  prsHit: string[];
  totalXp: number;
  extractedShadow: ShadowSoldier | null;
  leveledUp: boolean;
  rankedUp?: boolean;
  newRank?: HunterRank;
  weekClear?: boolean;
  primaryShowcaseEvent?: ShowcaseEvent;
}

export const DIFFICULTY_XP: Record<TaskDifficulty, number> = {
  E: 50,
  D: 100,
  C: 200,
  B: 400,
  A: 750,
  S: 1500,
};

export const SEED_QUESTS: Quest[] = [];
export const SEED_PRS: Record<string, PersonalRecord> = {};
export const SEED_SESSIONS: WorkoutSession[] = [];

export const DEFAULT_USER: UserProfile = {
  uid: 'hunter_01',
  displayName: 'Hunter',
  level: 1,
  xp: 0,
  totalXp: 0,
  rank: 'E',
  createdAt: Date.now(),
};

export const DEFAULT_FITNESS_PROFILE: UserFitnessProfile = {
  activeProgramId: 'full_body_3x',
  currentProgramWeek: 1,
  currentProgramDayIndex: 0,
  currentStreak: 0,
  longestStreak: 0,
  totalSessionsLogged: 0,
  lifetimeFitnessXp: 0,
  stats: { STR: 10, VIT: 10, AGI: 10, SENSE: 10 },
  statXpProgress: { STR: 0, VIT: 0, AGI: 0, SENSE: 0 },
  shadowRoster: [],
  lastGateClearWeek: undefined,
};

/**
 * Resolves a training program by ID across built-in protocols and user custom routines.
 */
export function resolveProgramById(
  programId: string | undefined,
  customPrograms: Program[] = []
): Program | null {
  if (!programId) return null;
  return PROGRAM_BY_ID[programId] ?? customPrograms.find((p) => p.id === programId) ?? null;
}

/**
 * Computes consecutive active day streaks from ISO date strings.
 */
export function calculateStreaks(sessionDates: string[]): { currentStreak: number; longestStreak: number } {
  if (!sessionDates || sessionDates.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  const uniqueDays = Array.from(
    new Set(
      sessionDates
        .map((d) => d.slice(0, 10))
        .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    )
  ).sort();

  if (uniqueDays.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  let longest = 1;
  let running = 1;

  for (let i = 1; i < uniqueDays.length; i++) {
    const prev = new Date(uniqueDays[i - 1]).getTime();
    const curr = new Date(uniqueDays[i]).getTime();
    const diff = Math.round((curr - prev) / (1000 * 60 * 60 * 24));

    if (diff === 1) {
      running += 1;
      if (running > longest) longest = running;
    } else if (diff > 1) {
      running = 1;
    }
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  const latestStr = uniqueDays[uniqueDays.length - 1];
  const todayMs = new Date(todayStr).getTime();
  const latestMs = new Date(latestStr).getTime();
  const gap = Math.round((todayMs - latestMs) / (1000 * 60 * 60 * 24));

  const currentStreak = gap <= 1 ? running : 0;
  return { currentStreak, longestStreak: longest };
}
