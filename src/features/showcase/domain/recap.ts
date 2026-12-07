import { Quest, Stat, StatBlock, UserFitnessProfile, UserProfile, WorkoutSession } from '@/types';

export type RecapPeriod = 'week' | 'month';

export interface RecapMartialSession {
  completedAt: number;
  repsCompleted: number;
  verification: 'manual' | 'camera';
  xpEarned: number;
}

export interface RecapSummary {
  period: RecapPeriod;
  daysWindow: number;
  totalWorkouts: number;
  totalMartial: number;
  totalVolumeKg: number;
  totalReps: number;
  cameraVerifiedSets: number;
  manualSets: number;
  verifiedPercent: number;
  questsCleared: number;
  totalXpEarned: number;
  topStat: Stat;
  streakDays: number;
  rank: UserProfile['rank'];
  level: number;
}

export function buildRecapSummary(params: {
  period: RecapPeriod;
  sessions: WorkoutSession[];
  quests: Quest[];
  martialSessions: RecapMartialSession[];
  user: UserProfile;
  fitnessProfile: UserFitnessProfile;
  nowMs?: number;
}): RecapSummary {
  const daysWindow = params.period === 'week' ? 7 : 30;
  const now = params.nowMs ?? Date.now();
  const cutoffMs = now - daysWindow * 86400000;

  const recentWorkouts = params.sessions.filter((s) => new Date(s.date).getTime() >= cutoffMs);
  const recentMartial = params.martialSessions.filter((m) => m.completedAt >= cutoffMs);

  let totalVolumeKg = 0;
  let totalReps = 0;
  let cameraVerifiedSets = 0;
  let manualSets = 0;
  let totalXpEarned = 0;

  for (const ws of recentWorkouts) {
    totalXpEarned += ws.totalXp || 0;
    for (const set of ws.sets || []) {
      const reps = set.reps || 0;
      const weight = set.weight || 0;
      totalReps += reps;
      totalVolumeKg += weight * reps;
      if (set.verification === 'camera') cameraVerifiedSets += 1;
      else manualSets += 1;
    }
  }

  for (const ms of recentMartial) {
    totalReps += ms.repsCompleted || 0;
    totalXpEarned += ms.xpEarned || 0;
    if (ms.verification === 'camera') cameraVerifiedSets += 1;
    else manualSets += 1;
  }

  const totalSets = cameraVerifiedSets + manualSets;
  const verifiedPercent = totalSets > 0 ? Math.round((cameraVerifiedSets / totalSets) * 100) : 0;

  const questsCleared = params.quests.filter((q) => {
    if (!q.completed) return false;
    if (!q.lastCompletedDate) return true;
    return new Date(`${q.lastCompletedDate}T12:00:00`).getTime() >= cutoffMs;
  }).length;

  const stats: StatBlock = params.fitnessProfile.stats;
  const statEntries: Array<[Stat, number]> = [
    ['STR', stats.STR],
    ['VIT', stats.VIT],
    ['AGI', stats.AGI],
    ['SENSE', stats.SENSE],
  ];
  statEntries.sort((a, b) => b[1] - a[1]);

  return {
    period: params.period,
    daysWindow,
    totalWorkouts: recentWorkouts.length,
    totalMartial: recentMartial.length,
    totalVolumeKg: Math.round(totalVolumeKg),
    totalReps,
    cameraVerifiedSets,
    manualSets,
    verifiedPercent,
    questsCleared,
    totalXpEarned,
    topStat: statEntries[0][0],
    streakDays: params.fitnessProfile.currentStreak || 0,
    rank: params.user.rank,
    level: params.user.level,
  };
}
