import { HunterRank } from '@/types';

export interface HunterProfile {
  id: string;
  hunterName: string;
  level: number;
  rank: HunterRank;
  totalXp: number;
  createdAt?: string;
  updatedAt?: string;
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

export type ChallengeMode = 'timed' | 'max';
export type ChallengeStatus = 'upcoming' | 'active' | 'finished';

export interface Challenge {
  id: string;
  creatorId: string;
  exercise: string;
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
