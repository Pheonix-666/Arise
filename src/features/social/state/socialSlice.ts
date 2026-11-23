import { StateCreator } from 'zustand';
import {
  HunterProfile,
  Friendship,
  Challenge,
  LeaderboardEntry,
} from '../domain/types';
import {
  createSupabaseProfileRepository,
  createSupabaseFriendRepository,
  createSupabaseChallengeRepository,
} from '../data/supabaseAdapters';
import { isSupabaseConfigured } from '../data/supabaseClient';
import { awardProgress } from '@/engine/progress';

const profileRepo = createSupabaseProfileRepository();
const friendRepo = createSupabaseFriendRepository();
const challengeRepo = createSupabaseChallengeRepository();

export interface SocialSliceState {
  hunterProfile: HunterProfile | null;
  friends: Friendship[];
  pendingRequests: Friendship[];
  challenges: Challenge[];
  leaderboards: Record<string, LeaderboardEntry[]>;
  isOnline: boolean;
  setHunterProfile: (p: HunterProfile) => void;
  loadSocialData: () => Promise<void>;
  sendFriendRequest: (hunterName: string) => Promise<void>;
  respondToFriendRequest: (requestId: string, accept: boolean) => Promise<void>;
  createChallenge: (data: Omit<Challenge, 'id' | 'createdAt' | 'status'>) => Promise<Challenge>;
  submitChallengeEntry: (
    challengeId: string,
    reps: number,
    durationSeconds: number,
    verification: 'manual' | 'camera' | 'competition',
    avgConfidence: number | null
  ) => Promise<{ won: boolean; xpEarned: number }>;
  loadLeaderboard: (challengeId: string) => Promise<void>;
  syncProfileThrottled: () => Promise<void>;
}

export interface SocialSlice {
  social: SocialSliceState;
}

let lastSyncTimestamp = 0;

export const createSocialSlice: StateCreator<
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  any,
  [],
  [],
  SocialSlice
> = (set, get) => ({
  social: {
    hunterProfile: null,
    friends: [],
    pendingRequests: [],
    challenges: [],
    leaderboards: {},
    isOnline: isSupabaseConfigured,

    setHunterProfile: (p) =>
      set((state: { social: SocialSliceState }) => ({
        social: { ...state.social, hunterProfile: p },
      })),

    loadSocialData: async () => {
      const state = get();
      const userId = state.social.hunterProfile?.id || state.user?.uid || 'guest_user';
      try {
        const [challenges, friends, pending] = await Promise.all([
          challengeRepo.getChallenges(),
          friendRepo.getFriends(userId),
          friendRepo.getPendingRequests(userId),
        ]);
        set((s: { social: SocialSliceState }) => ({
          social: {
            ...s.social,
            challenges,
            friends,
            pendingRequests: pending,
          },
        }));
      } catch (err) {
        console.warn('[SocialSlice] Failed loading social data', err);
      }
    },

    sendFriendRequest: async (targetHunterName: string) => {
      const state = get();
      const userId = state.social.hunterProfile?.id || state.user?.uid || 'guest_user';
      const created = await friendRepo.sendFriendRequest(userId, targetHunterName);
      set((s: { social: SocialSliceState }) => ({
        social: {
          ...s.social,
          friends: [...s.social.friends, created],
        },
      }));
    },

    respondToFriendRequest: async (requestId: string, accept: boolean) => {
      await friendRepo.respondToRequest(requestId, accept);
      set((s: { social: SocialSliceState }) => ({
        social: {
          ...s.social,
          pendingRequests: s.social.pendingRequests.filter((r) => r.id !== requestId),
        },
      }));
    },

    createChallenge: async (challengeData) => {
      const created = await challengeRepo.createChallenge(challengeData);
      set((s: { social: SocialSliceState }) => ({
        social: {
          ...s.social,
          challenges: [created, ...s.social.challenges],
        },
      }));
      return created;
    },

    submitChallengeEntry: async (
      challengeId,
      reps,
      durationSeconds,
      verification,
      avgConfidence
    ) => {
      const rootState = get();
      const userId = rootState.social.hunterProfile?.id || rootState.user?.uid || 'guest_user';

      const entry = await challengeRepo.submitEntry({
        challengeId,
        userId,
        reps,
        verification,
        avgConfidence,
        durationSeconds,
        flags: [],
        hunterProfile: rootState.social.hunterProfile || {
          id: userId,
          hunterName: rootState.user.displayName,
          level: rootState.user.level,
          rank: rootState.user.rank,
          totalXp: rootState.user.xp,
        },
      });

      const lb = await challengeRepo.getLeaderboard(challengeId);
      set((s: { social: SocialSliceState }) => ({
        social: {
          ...s.social,
          leaderboards: { ...s.social.leaderboards, [challengeId]: lb },
        },
      }));

      // If user took #1 spot in ranked board, award challenge victory XP
      const isWinner = lb.length > 0 && lb[0].userId === userId;
      let xpEarned = 0;

      if (isWinner && entry.verification !== 'unranked') {
        const reward = awardProgress({
          source: 'challenge',
          baseXp: 200,
          verification: 'competition',
          currentLevel: rootState.user.level,
          currentXp: rootState.user.xp,
        });
        xpEarned = reward.effectiveXp;

        set((s: { user: typeof rootState.user }) => ({
          user: {
            ...s.user,
            level: reward.newLevel,
            xp: reward.newXp,
            rank: reward.newRank,
          },
        }));

        // Emit showcase event for victory if present
        if (typeof rootState.recordShowcaseEvent === 'function') {
          rootState.recordShowcaseEvent({
            type: 'boss_clear',
            title: 'Arena Challenge Victory',
            detail: `Claimed Rank #1 in ${reps} reps`,
            xpAwarded: reward.effectiveXp,
            timestamp: Date.now(),
          });
        }
      }

      return { won: isWinner, xpEarned };
    },

    loadLeaderboard: async (challengeId: string) => {
      const lb = await challengeRepo.getLeaderboard(challengeId);
      set((s: { social: SocialSliceState }) => ({
        social: {
          ...s.social,
          leaderboards: { ...s.social.leaderboards, [challengeId]: lb },
        },
      }));
    },

    syncProfileThrottled: async () => {
      const now = Date.now();
      if (now - lastSyncTimestamp < 15000) return; // Throttled to 15s
      lastSyncTimestamp = now;

      const state = get();
      if (!state.social.hunterProfile) return;

      try {
        await profileRepo.upsertProfile({
          ...state.social.hunterProfile,
          level: state.user.level,
          rank: state.user.rank,
          totalXp: state.user.xp,
        });
      } catch (err) {
        console.warn('[SocialSlice] Throttled profile sync deferred', err);
      }
    },
  },
});
