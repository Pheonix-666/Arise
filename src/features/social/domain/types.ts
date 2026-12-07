import { HunterRank } from '@/types';

export interface HunterProfile {
  id: string;
  hunterName: string;
  level: number;
  rank: HunterRank;
  totalXp: number;
  specialty?: string;
  bio?: string;
  isPublic?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type FeedPostType = 'workout' | 'pr' | 'quest' | 'martial' | 'achievement';

export interface FeedComment {
  id: string;
  authorName: string;
  authorRank: HunterRank;
  text: string;
  createdAt: string;
}

export interface FeedPost {
  id: string;
  authorId: string;
  authorName: string;
  authorRank: HunterRank;
  authorLevel: number;
  type: FeedPostType;
  title: string;
  summary: string;
  metricLabel: string;
  xpEarned: number;
  verification: 'camera' | 'manual';
  streakDays?: number;
  respectCount: number;
  respectedByMe?: boolean;
  comments: FeedComment[];
  createdAt: string;
}

export interface Guild {
  id: string;
  name: string;
  motto: string;
  focus: 'calisthenics' | 'strength' | 'martial' | 'hybrid';
  memberCount: number;
  totalXp: number;
  weeklyTargetSessions: number;
  weeklyProgress: number;
  collectiveReward: string;
  joinedByMe?: boolean;
  createdBy: string;
}

export type FriendshipStatus = 'pending' | 'accepted';

export interface Friendship {
  id: string;
  requesterId: string;
  addresseeId: string;
  status: FriendshipStatus;
  createdAt: string;
  friendProfile?: HunterProfile;
}

export type ChallengeCategory = 'fitness' | 'martial' | 'productivity' | 'habit';
export type ChallengeMode = 'timed' | 'max' | 'milestone' | 'streak';
export type ChallengeStatus = 'upcoming' | 'active' | 'finished';

export interface Challenge {
  id: string;
  creatorId: string;
  exercise: string;
  category?: ChallengeCategory;
  title?: string;
  targetCount?: number;
  rules?: string;
  stake?: string;
  participantProgress?: Record<string, number>;
  mode: ChallengeMode;
  durationSeconds: number;
  startsAt: string;
  endsAt: string;
  status: ChallengeStatus;
  createdAt: string;
  creatorProfile?: HunterProfile;
}

export interface ChallengeEntry {
  id: string;
  challengeId: string;
  userId: string;
  reps: number;
  verification: 'manual' | 'camera' | 'competition' | 'unranked';
  avgConfidence: number | null;
  durationSeconds: number;
  flags: string[];
  createdAt: string;
  hunterProfile?: HunterProfile;
}

export interface LeaderboardEntry {
  entryId: string;
  challengeId: string;
  userId: string;
  hunterName: string;
  hunterLevel: number;
  hunterRank: HunterRank;
  reps: number;
  durationSeconds: number;
  verification: string;
  avgConfidence: number | null;
  createdAt: string;
  leaderboardRank: number;
}
