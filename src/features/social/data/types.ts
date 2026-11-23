import {
  HunterProfile,
  Friendship,
  Challenge,
  ChallengeEntry,
  LeaderboardEntry,
} from '../domain/types';

export interface ProfileRepository {
  getProfile(userId: string): Promise<HunterProfile | null>;
  upsertProfile(profile: HunterProfile): Promise<HunterProfile>;
  searchByHunterName(hunterName: string): Promise<HunterProfile | null>;
}

export interface FriendRepository {
  getFriends(userId: string): Promise<Friendship[]>;
  getPendingRequests(userId: string): Promise<Friendship[]>;
  sendFriendRequest(requesterId: string, addresseeHunterName: string): Promise<Friendship>;
  respondToRequest(requestId: string, accept: boolean): Promise<void>;
}

export interface ChallengeRepository {
  getChallenges(): Promise<Challenge[]>;
  getChallenge(id: string): Promise<Challenge | null>;
  createChallenge(challenge: Omit<Challenge, 'id' | 'createdAt' | 'status'>): Promise<Challenge>;
  submitEntry(entry: Omit<ChallengeEntry, 'id' | 'createdAt'>): Promise<ChallengeEntry>;
  getLeaderboard(challengeId: string): Promise<LeaderboardEntry[]>;
}
