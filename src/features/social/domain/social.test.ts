import { describe, it, expect } from 'vitest';
import {
  validateChallengeTiming,
  validateChallengeEntryPlausibility,
  rankChallengeEntries,
  calculateChallengeProgress,
  filterFeedPosts,
  rankGuilds,
} from './validation';
import { ChallengeEntry, FeedPost, Guild } from './types';

describe('Social / Arena Domain Validation', () => {
  it('validates active challenge window correctly', () => {
    const now = 100000;
    const active = { startsAt: new Date(now - 1000).toISOString(), endsAt: new Date(now + 1000).toISOString() };
    const upcoming = { startsAt: new Date(now + 1000).toISOString(), endsAt: new Date(now + 5000).toISOString() };
    const ended = { startsAt: new Date(now - 5000).toISOString(), endsAt: new Date(now - 1000).toISOString() };

    expect(validateChallengeTiming(active, now).isActive).toBe(true);
    expect(validateChallengeTiming(upcoming, now).isActive).toBe(false);
    expect(validateChallengeTiming(ended, now).isActive).toBe(false);
  });

  it('rejects physically impossible rep cadence (> 3.0 reps/sec)', () => {
    // 100 reps in 20 seconds = 5 reps/sec -> invalid
    const invalid = validateChallengeEntryPlausibility(100, 20, 'camera', 0.9);
    expect(invalid.isValid).toBe(false);
    expect(invalid.error).toContain('impossible');

    // 25 reps in 30 seconds = 0.83 reps/sec -> valid
    const valid = validateChallengeEntryPlausibility(25, 30, 'camera', 0.9);
    expect(valid.isValid).toBe(true);
  });

  it('demotes low confidence or manual entries to unranked', () => {
    // Camera with 0.40 confidence (< 0.50)
    const lowConf = validateChallengeEntryPlausibility(20, 30, 'camera', 0.40);
    expect(lowConf.isValid).toBe(true);
    expect(lowConf.effectiveVerification).toBe('unranked');

    // Manual entry
    const manual = validateChallengeEntryPlausibility(20, 30, 'manual', null);
    expect(manual.isValid).toBe(true);
    expect(manual.effectiveVerification).toBe('unranked');

    // High confidence camera entry
    const highConf = validateChallengeEntryPlausibility(20, 30, 'camera', 0.85);
    expect(highConf.isValid).toBe(true);
    expect(highConf.effectiveVerification).toBe('camera');
  });

  it('ranks verified entries by reps descending and duration ascending, ignoring unranked', () => {
    const entries: ChallengeEntry[] = [
      { id: '1', challengeId: 'c1', userId: 'u1', reps: 25, durationSeconds: 60, verification: 'camera', avgConfidence: 0.8, flags: [], createdAt: '' },
      { id: '2', challengeId: 'c1', userId: 'u2', reps: 30, durationSeconds: 60, verification: 'camera', avgConfidence: 0.9, flags: [], createdAt: '' },
      { id: '3', challengeId: 'c1', userId: 'u3', reps: 30, durationSeconds: 50, verification: 'competition', avgConfidence: 0.95, flags: [], createdAt: '' },
      { id: '4', challengeId: 'c1', userId: 'u4', reps: 50, durationSeconds: 60, verification: 'unranked', avgConfidence: 0.3, flags: [], createdAt: '' },
    ];

    const ranked = rankChallengeEntries(entries);
    expect(ranked.map((r) => r.id)).toEqual(['3', '2', '1']);
  });

  it('computes shared challenge progress percentage and completion', () => {
    expect(calculateChallengeProgress(45, 100)).toEqual({
      current: 45,
      target: 100,
      percent: 45,
      isCompleted: false,
    });
    expect(calculateChallengeProgress(7, 7)).toEqual({
      current: 7,
      target: 7,
      percent: 100,
      isCompleted: true,
    });
  });

  it('filters feed posts by proof verification and followed hunters, and ranks guilds by XP', () => {
    const posts: FeedPost[] = [
      {
        id: '1',
        authorId: 'u1',
        authorName: 'A',
        authorRank: 'C',
        authorLevel: 20,
        type: 'pr',
        title: 'Push-ups',
        summary: '',
        metricLabel: '40 reps',
        xpEarned: 100,
        verification: 'camera',
        respectCount: 5,
        comments: [],
        createdAt: '',
      },
      {
        id: '2',
        authorId: 'u2',
        authorName: 'B',
        authorRank: 'E',
        authorLevel: 3,
        type: 'quest',
        title: 'Task',
        summary: '',
        metricLabel: '1 cleared',
        xpEarned: 50,
        verification: 'manual',
        respectCount: 1,
        comments: [],
        createdAt: '',
      },
    ];

    expect(filterFeedPosts(posts, 'verified', []).map((p) => p.id)).toEqual(['1']);
    expect(filterFeedPosts(posts, 'following', ['u2']).map((p) => p.id)).toEqual(['2']);

    const guilds: Guild[] = [
      { id: 'g1', name: 'Low', motto: '', focus: 'hybrid', memberCount: 5, totalXp: 500, weeklyTargetSessions: 10, weeklyProgress: 2, collectiveReward: '', createdBy: 'u1' },
      { id: 'g2', name: 'High', motto: '', focus: 'martial', memberCount: 12, totalXp: 2500, weeklyTargetSessions: 10, weeklyProgress: 9, collectiveReward: '', createdBy: 'u2' },
    ];
    expect(rankGuilds(guilds).map((g) => g.id)).toEqual(['g2', 'g1']);
  });
});
