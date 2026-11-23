import { Stat } from '@/types';

export type DisciplineId = 'boxing' | 'karate' | 'jujutsu' | 'taekwondo';

export interface Discipline {
  id: DisciplineId;
  name: string;
  tagline: string;
  primaryStat: Stat;
  description: string;
}

export type DrillType = 'camera' | 'guided';

export interface Drill {
  id: string;
  disciplineId: DisciplineId;
  level: number; // 1 to 5
  name: string;
  description: string;
  type: DrillType;
  targetCount: number; // reps or seconds
  rounds: number;
  baseXp: number;
  primaryStat: Stat;
}

export interface MartialSessionRecord {
  id: string;
  drillId: string;
  disciplineId: DisciplineId;
  completedAt: number;
  roundsCompleted: number;
  repsCompleted: number;
  durationSeconds: number;
  verification: 'manual' | 'camera';
  xpEarned: number;
}

export interface MartialAchievement {
  id: string;
  title: string;
  description: string;
  unlockedAt?: number;
}

export const SESSIONS_PER_LEVEL = 3;
