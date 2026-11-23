import { Challenge, ChallengeEntry } from './types';

export interface ValidationResult {
  isValid: boolean;
  effectiveVerification: 'manual' | 'camera' | 'competition' | 'unranked';
  error?: string;
}

export function validateChallengeTiming(
  challenge: Pick<Challenge, 'startsAt' | 'endsAt'>,
  currentTimestampMs: number = Date.now()
): { isActive: boolean; reason?: string } {
  const start = new Date(challenge.startsAt).getTime();
  const end = new Date(challenge.endsAt).getTime();

  if (currentTimestampMs < start) {
    return { isActive: false, reason: 'Challenge has not started yet.' };
  }
  if (currentTimestampMs > end) {
    return { isActive: false, reason: 'Challenge has already ended.' };
  }
  return { isActive: true };
}

export function validateChallengeEntryPlausibility(
  reps: number,
  durationSeconds: number,
  verification: 'manual' | 'camera' | 'competition' | 'unranked',
  avgConfidence: number | null
): ValidationResult {
  if (durationSeconds <= 0) {
    return { isValid: false, effectiveVerification: 'unranked', error: 'Duration must be greater than zero.' };
  }

  // Anti-cheat limit: impossible cadence (> 3.0 reps/sec)
  const cadence = reps / durationSeconds;
  if (cadence > 3.0) {
    return {
      isValid: false,
      effectiveVerification: 'unranked',
      error: `Plausibility limit exceeded: cadence of ${cadence.toFixed(1)} reps/sec is physically impossible.`,
    };
  }

  // Rank eligibility: only verified camera/competition with confidence >= 0.50 count as ranked
  let effectiveVerification = verification;
  if (verification === 'camera') {
    if (avgConfidence === null || avgConfidence < 0.50) {
      effectiveVerification = 'unranked';
    }
  } else if (verification === 'manual') {
    effectiveVerification = 'unranked';
  }

  return {
    isValid: true,
    effectiveVerification,
  };
}

export function rankChallengeEntries(entries: ChallengeEntry[]): ChallengeEntry[] {
  // Only ranked entries (camera or competition) qualify for the ranked board
  const ranked = entries.filter(
    (e) => e.verification === 'camera' || e.verification === 'competition'
  );

  return ranked.sort((a, b) => {
    if (b.reps !== a.reps) return b.reps - a.reps;
    return a.durationSeconds - b.durationSeconds;
  });
}
