import { HunterRank, Stat, getRankForLevel } from '../types';
import { checkLevelUp } from '../utils/xpEngine';

export type ProgressSource = 'quest' | 'workout' | 'camera' | 'drill' | 'challenge';
export type VerificationType = 'manual' | 'camera' | 'competition';

export interface AwardProgressParams {
  source: ProgressSource;
  baseXp: number;
  statXp?: Partial<Record<Stat, number>>;
  verification: VerificationType;
  currentLevel: number;
  currentXp: number;
}

export interface AwardProgressResult {
  newLevel: number;
  newXp: number;
  leveledUp: boolean;
  rankedUp: boolean;
  newRank: HunterRank;
  effectiveXp: number;
}

export const VERIFICATION_MULTIPLIERS: Record<VerificationType, number> = {
  manual: 0.6,
  camera: 1.0,
  competition: 1.0,
};

/**
 * Unified reward pipeline for ARISE.
 * Applies verification multipliers and determines level-ups and rank ascensions.
 */
export function awardProgress(params: AwardProgressParams): AwardProgressResult {
  const multiplier = VERIFICATION_MULTIPLIERS[params.verification] ?? 1.0;
  const effectiveXp = Math.round(params.baseXp * multiplier);

  const { newLevel, newXp, levelsGained } = checkLevelUp(
    params.currentLevel,
    params.currentXp,
    effectiveXp
  );

  const oldRank = getRankForLevel(params.currentLevel).rank;
  const newRank = getRankForLevel(newLevel).rank;
  const leveledUp = levelsGained > 0;
  const rankedUp = newRank !== oldRank;

  return {
    newLevel,
    newXp,
    leveledUp,
    rankedUp,
    newRank,
    effectiveXp,
  };
}
