import {
  ProfileRepository,
  FriendRepository,
  ChallengeRepository,
} from './types';
import {
  HunterProfile,
  Friendship,
  Challenge,
  ChallengeEntry,
  LeaderboardEntry,
} from '../domain/types';
import { validateChallengeEntryPlausibility } from '../domain/validation';

// Seed demo challenges for offline play
const SEED_CHALLENGES: Challenge[] = [
  {
    id: 'ch_pushup_60',
    creatorId: 'sys_sung_jin_woo',
    exercise: 'push_up',
    mode: 'timed',
    durationSeconds: 60,
    startsAt: new Date(Date.now() - 3600000).toISOString(),
    endsAt: new Date(Date.now() + 86400000 * 7).toISOString(),
    status: 'active',
    createdAt: new Date().toISOString(),
    creatorProfile: {
      id: 'sys_sung_jin_woo',
      hunterName: 'ShadowMonarch',
      level: 100,
      rank: 'S',
      totalXp: 999999,
    },
  },
  {
    id: 'ch_squat_max',
    creatorId: 'sys_cha_hae_in',
    exercise: 'squat',
    mode: 'max',
    durationSeconds: 120,
    startsAt: new Date(Date.now() - 3600000).toISOString(),
    endsAt: new Date(Date.now() + 86400000 * 5).toISOString(),
    status: 'active',
    createdAt: new Date().toISOString(),
    creatorProfile: {
      id: 'sys_cha_hae_in',
      hunterName: 'SwordMaster_Cha',
      level: 85,
      rank: 'S',
      totalXp: 450000,
    },
  },
];

export function createLocalProfileRepository(): ProfileRepository {
  let localProfiles: Record<string, HunterProfile> = {};

  return {
    async getProfile(userId: string): Promise<HunterProfile | null> {
      return localProfiles[userId] || null;
    },
    async upsertProfile(profile: HunterProfile): Promise<HunterProfile> {
      localProfiles[profile.id] = { ...profile, updatedAt: new Date().toISOString() };
      return localProfiles[profile.id];
    },
    async searchByHunterName(hunterName: string): Promise<HunterProfile | null> {
      const match = Object.values(localProfiles).find(
        (p) => p.hunterName.toLowerCase() === hunterName.toLowerCase()
      );
      return match || null;
    },
  };
}

export function createLocalFriendRepository(): FriendRepository {
  let friendships: Friendship[] = [];

  return {
    async getFriends(userId: string): Promise<Friendship[]> {
      return friendships.filter(
        (f) => (f.requesterId === userId || f.addresseeId === userId) && f.status === 'accepted'
      );
    },
    async getPendingRequests(userId: string): Promise<Friendship[]> {
      return friendships.filter((f) => f.addresseeId === userId && f.status === 'pending');
    },
    async sendFriendRequest(requesterId: string, addresseeHunterName: string): Promise<Friendship> {
      const newFriendship: Friendship = {
        id: `fr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        requesterId,
        addresseeId: `user_${addresseeHunterName.toLowerCase()}`,
        status: 'pending',
        createdAt: new Date().toISOString(),
        friendProfile: {
          id: `user_${addresseeHunterName.toLowerCase()}`,
          hunterName: addresseeHunterName,
          level: 1,
          rank: 'E',
          totalXp: 0,
        },
      };
      friendships.push(newFriendship);
      return newFriendship;
    },
    async respondToRequest(requestId: string, accept: boolean): Promise<void> {
      const idx = friendships.findIndex((f) => f.id === requestId);
      if (idx !== -1) {
        if (accept) {
          friendships[idx].status = 'accepted';
        } else {
          friendships.splice(idx, 1);
        }
      }
    },
  };
}

export function createLocalChallengeRepository(): ChallengeRepository {
  let challenges: Challenge[] = [...SEED_CHALLENGES];
  let entries: ChallengeEntry[] = [];

  return {
    async getChallenges(): Promise<Challenge[]> {
      return [...challenges];
    },
    async getChallenge(id: string): Promise<Challenge | null> {
      return challenges.find((c) => c.id === id) || null;
    },
    async createChallenge(challengeData): Promise<Challenge> {
      const newCh: Challenge = {
        ...challengeData,
        id: `ch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        status: 'active',
        createdAt: new Date().toISOString(),
      };
      challenges.push(newCh);
      return newCh;
    },
    async submitEntry(entryData): Promise<ChallengeEntry> {
      const check = validateChallengeEntryPlausibility(
        entryData.reps,
        entryData.durationSeconds,
        entryData.verification,
        entryData.avgConfidence
      );
      if (!check.isValid) {
        throw new Error(check.error || 'Invalid challenge entry');
      }

      const newEntry: ChallengeEntry = {
        ...entryData,
        verification: check.effectiveVerification,
        id: `ce_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      entries.push(newEntry);
      return newEntry;
    },
    async getLeaderboard(challengeId: string): Promise<LeaderboardEntry[]> {
      const chEntries = entries.filter(
        (e) => e.challengeId === challengeId && (e.verification === 'camera' || e.verification === 'competition')
      );
      chEntries.sort((a, b) => (b.reps !== a.reps ? b.reps - a.reps : a.durationSeconds - b.durationSeconds));

      return chEntries.map((e, idx) => ({
        entryId: e.id,
        challengeId: e.challengeId,
        userId: e.userId,
        hunterName: e.hunterProfile?.hunterName || 'Hunter',
        hunterLevel: e.hunterProfile?.level || 1,
        hunterRank: e.hunterProfile?.rank || 'E',
        reps: e.reps,
        durationSeconds: e.durationSeconds,
        verification: e.verification,
        avgConfidence: e.avgConfidence,
        createdAt: e.createdAt,
        leaderboardRank: idx + 1,
      }));
    },
  };
}
