import { DisciplineId, Drill, MartialAchievement, MartialSessionRecord, SESSIONS_PER_LEVEL } from './types';

export function getDisciplineSessionCount(
  sessions: MartialSessionRecord[],
  disciplineId: DisciplineId
): number {
  return sessions.filter((s) => s.disciplineId === disciplineId).length;
}

export function calculateDisciplineLevel(sessionsCount: number): number {
  const calculated = 1 + Math.floor(sessionsCount / SESSIONS_PER_LEVEL);
  return Math.min(5, Math.max(1, calculated));
}

export function canAccessDrill(
  drill: Drill,
  currentLevel: number
): boolean {
  return currentLevel >= drill.level;
}

export function calculateDrillRewards(
  drill: Drill,
  roundsCompleted: number,
  verification: 'manual' | 'camera'
): { baseXp: number; verificationMultiplier: number; totalXp: number } {
  const fraction = Math.min(1.5, Math.max(0.2, roundsCompleted / Math.max(1, drill.rounds)));
  const baseXp = Math.round(drill.baseXp * fraction);
  const verificationMultiplier = verification === 'camera' ? 1.0 : 0.6;
  const totalXp = Math.round(baseXp * verificationMultiplier);

  return { baseXp, verificationMultiplier, totalXp };
}

export function evaluateMartialAchievements(
  sessions: MartialSessionRecord[],
  levels: Record<DisciplineId, number>
): MartialAchievement[] {
  const achievements: MartialAchievement[] = [];

  const boxingSessions = getDisciplineSessionCount(sessions, 'boxing');
  if (boxingSessions >= 3) {
    achievements.push({
      id: 'iron_fist',
      title: 'Iron Fist',
      description: 'Completed 3+ Boxing striking drills.',
    });
  }

  if (levels.taekwondo >= 2) {
    achievements.push({
      id: 'wind_walker',
      title: 'Wind Walker',
      description: 'Attained Level 2 in Taekwondo kicking.',
    });
  }

  const disciplinesCovered = new Set(sessions.map((s) => s.disciplineId));
  if (disciplinesCovered.size >= 4) {
    achievements.push({
      id: 'grandmaster',
      title: 'Four Arts Sovereign',
      description: 'Engaged in all four combat disciplines.',
    });
  }

  return achievements;
}
