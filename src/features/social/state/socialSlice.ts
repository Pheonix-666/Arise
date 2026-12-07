import { StateCreator } from 'zustand';
import {
  HunterProfile,
  Friendship,
  Challenge,
  LeaderboardEntry,
  FeedPost,
  Guild,
} from '../domain/types';
import { SEED_FEED_POSTS, SEED_GUILDS } from '../domain/communitySeeds';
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
  feedPosts: FeedPost[];
  guilds: Guild[];
  followingIds: string[];
  isOnline: boolean;
  setHunterProfile: (p: HunterProfile) => void;
  loadSocialData: () => Promise<void>;
  sendFriendRequest: (hunterName: string) => Promise<void>;
  respondToFriendRequest: (requestId: string, accept: boolean) => Promise<void>;
  createChallenge: (data: Omit<Challenge, 'id' | 'createdAt' | 'status'>) => Promise<Challenge>;
  logChallengeProgress: (
    challengeId: string,
    delta: number
  ) => { newCount: number; completedNow: boolean; xpEarned: number };
  submitChallengeEntry: (
    challengeId: string,
    reps: number,
    durationSeconds: number,
    verification: 'manual' | 'camera' | 'competition',
    avgConfidence: number | null
  ) => Promise<{ won: boolean; xpEarned: number }>;
  loadLeaderboard: (challengeId: string) => Promise<void>;
  publishFeedPost: (
    post: Omit<FeedPost, 'id' | 'respectCount' | 'respectedByMe' | 'comments' | 'createdAt'>
  ) => FeedPost;
  toggleRespect: (postId: string) => void;
  addFeedComment: (postId: string, text: string) => void;
  toggleFollowHunter: (authorId: string) => void;
  createGuild: (
    data: Pick<Guild, 'name' | 'motto' | 'focus' | 'weeklyTargetSessions' | 'collectiveReward'>
  ) => Guild;
  joinLeaveGuild: (guildId: string) => void;
  contributeGuildProgress: (
    guildId: string,
    sessions?: number
  ) => { xpEarned: number; goalCompletedNow: boolean };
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
    feedPosts: SEED_FEED_POSTS,
    guilds: SEED_GUILDS,
    followingIds: ['sys_sung_jin_woo'],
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

    logChallengeProgress: (challengeId, delta) => {
      const rootState = get();
      const userId = rootState.social.hunterProfile?.id || rootState.user?.uid || 'guest_user';
      const target = rootState.social.challenges.find((c: Challenge) => c.id === challengeId);
      if (!target) return { newCount: 0, completedNow: false, xpEarned: 0 };

      const prevCount = target.participantProgress?.[userId] ?? 0;
      const newCount = Math.max(0, prevCount + delta);
      const goal = Math.max(1, target.targetCount ?? 1);
      const completedNow = prevCount < goal && newCount >= goal;
      let xpEarned = 0;

      if (completedNow) {
        const reward = awardProgress({
          source: 'challenge',
          baseXp: 150,
          verification: 'manual',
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
      }

      set((s: { social: SocialSliceState }) => ({
        social: {
          ...s.social,
          challenges: s.social.challenges.map((ch) =>
            ch.id === challengeId
              ? {
                  ...ch,
                  participantProgress: {
                    ...(ch.participantProgress || {}),
                    [userId]: newCount,
                  },
                }
              : ch
          ),
        },
      }));

      return { newCount, completedNow, xpEarned };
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
      const existingCh = rootState.social.challenges.find((c: Challenge) => c.id === challengeId);
      const prevProg = existingCh?.participantProgress?.[userId] ?? 0;
      set((s: { social: SocialSliceState }) => ({
        social: {
          ...s.social,
          leaderboards: { ...s.social.leaderboards, [challengeId]: lb },
          challenges: s.social.challenges.map((ch) =>
            ch.id === challengeId
              ? {
                  ...ch,
                  participantProgress: {
                    ...(ch.participantProgress || {}),
                    [userId]: prevProg + reps,
                  },
                }
              : ch
          ),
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

    publishFeedPost: (postData) => {
      const post: FeedPost = {
        ...postData,
        id: `fp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        respectCount: 0,
        respectedByMe: false,
        comments: [],
        createdAt: new Date().toISOString(),
      };
      set((s: { social: SocialSliceState }) => ({
        social: {
          ...s.social,
          feedPosts: [post, ...(s.social.feedPosts ?? [])],
        },
      }));
      return post;
    },

    toggleRespect: (postId: string) => {
      set((s: { social: SocialSliceState }) => ({
        social: {
          ...s.social,
          feedPosts: (s.social.feedPosts ?? []).map((p) => {
            if (p.id !== postId) return p;
            const nextRespected = !p.respectedByMe;
            return {
              ...p,
              respectedByMe: nextRespected,
              respectCount: Math.max(0, p.respectCount + (nextRespected ? 1 : -1)),
            };
          }),
        },
      }));
    },

    addFeedComment: (postId: string, text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const rootState = get();
      const authorName =
        rootState.social.hunterProfile?.hunterName ||
        rootState.user?.displayName ||
        'Hunter';
      const authorRank = rootState.user?.rank || 'E';
      set((s: { social: SocialSliceState }) => ({
        social: {
          ...s.social,
          feedPosts: (s.social.feedPosts ?? []).map((p) =>
            p.id === postId
              ? {
                  ...p,
                  comments: [
                    ...p.comments,
                    {
                      id: `fc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                      authorName,
                      authorRank,
                      text: trimmed,
                      createdAt: new Date().toISOString(),
                    },
                  ],
                }
              : p
          ),
        },
      }));
    },

    toggleFollowHunter: (authorId: string) => {
      set((s: { social: SocialSliceState }) => {
        const current = s.social.followingIds ?? [];
        const exists = current.includes(authorId);
        return {
          social: {
            ...s.social,
            followingIds: exists
              ? current.filter((id) => id !== authorId)
              : [...current, authorId],
          },
        };
      });
    },

    createGuild: (data) => {
      const rootState = get();
      const creatorId = rootState.user?.uid || 'local-hunter';
      const newGuild: Guild = {
        id: `guild_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: data.name.trim(),
        motto: data.motto.trim(),
        focus: data.focus,
        memberCount: 1,
        totalXp: rootState.user?.xp ?? 0,
        weeklyTargetSessions: Math.max(5, data.weeklyTargetSessions),
        weeklyProgress: 0,
        collectiveReward: data.collectiveReward.trim() || '+250 Bonus Guild XP',
        joinedByMe: true,
        createdBy: creatorId,
      };
      set((s: { social: SocialSliceState }) => ({
        social: {
          ...s.social,
          guilds: [newGuild, ...(s.social.guilds ?? [])],
        },
      }));
      return newGuild;
    },

    joinLeaveGuild: (guildId: string) => {
      set((s: { social: SocialSliceState }) => ({
        social: {
          ...s.social,
          guilds: (s.social.guilds ?? []).map((g) => {
            if (g.id !== guildId) return g;
            const nextJoined = !g.joinedByMe;
            return {
              ...g,
              joinedByMe: nextJoined,
              memberCount: Math.max(1, g.memberCount + (nextJoined ? 1 : -1)),
            };
          }),
        },
      }));
    },

    contributeGuildProgress: (guildId: string, sessions = 1) => {
      const rootState = get();
      const guild = (rootState.social.guilds ?? []).find((g: Guild) => g.id === guildId);
      if (!guild) return { xpEarned: 0, goalCompletedNow: false };

      const prevProgress = guild.weeklyProgress;
      const nextProgress = prevProgress + sessions;
      const goalCompletedNow =
        prevProgress < guild.weeklyTargetSessions && nextProgress >= guild.weeklyTargetSessions;

      let xpEarned = 0;
      if (goalCompletedNow && rootState.user) {
        const reward = awardProgress({
          source: 'challenge',
          baseXp: 250,
          verification: 'camera',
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

        if (typeof rootState.recordShowcaseEvent === 'function') {
          rootState.recordShowcaseEvent({
            type: 'quest_clear',
            title: `${guild.name} Weekly Goal`,
            detail: `Collective guild reward claimed (${guild.weeklyTargetSessions} sessions)`,
            xpAwarded: reward.effectiveXp,
            timestamp: Date.now(),
          });
        }
      }

      set((s: { social: SocialSliceState }) => ({
        social: {
          ...s.social,
          guilds: (s.social.guilds ?? []).map((g) =>
            g.id === guildId
              ? {
                  ...g,
                  weeklyProgress: nextProgress,
                  totalXp: g.totalXp + sessions * 30 + xpEarned,
                }
              : g
          ),
        },
      }));

      return { xpEarned, goalCompletedNow };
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
