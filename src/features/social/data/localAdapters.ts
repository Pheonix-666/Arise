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

const KEYS = {
  profiles: 'arise_local_profiles_v1',
  friendships: 'arise_local_friendships_v1',
  challenges: 'arise_local_challenges_v1',
  entries: 'arise_local_entries_v1',
} as const;

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota / private mode errors
  }
}

// Seed demo challenges for offline play
const SEED_CHALLENGES: Challenge[] = [
  {
    id: 'ch_pushup_100_week',
    creatorId: 'sys_sung_jin_woo',
    exercise: 'push_up',
    category: 'fitness',
    title: '100 Push-Ups This Week',
    targetCount: 100,
    rules: 'Full chest-to-floor push-ups tracked on camera or logged per set.',
    stake: 'Loser buys post-workout shakes',
    participantProgress: { sys_sung_jin_woo: 75 },
    mode: 'milestone',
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
    id: 'ch_martial_5_sessions',
    creatorId: 'sys_cha_hae_in',
    exercise: 'boxing_drills',
    category: 'martial',
    title: '5 Martial Arts Sessions',
    targetCount: 5,
    rules: 'Complete 5 striking or kicking drills in the Martial Arts tab.',
    stake: 'Winner earns Guild sparring badge',
    participantProgress: { sys_cha_hae_in: 3 },
    mode: 'milestone',
    durationSeconds: 180,
    startsAt: new Date(Date.now() - 3600000).toISOString(),
    endsAt: new Date(Date.now() + 86400000 * 7).toISOString(),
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
  {
    id: 'ch_habit_7day_streak',
    creatorId: 'sys_sung_jin_woo',
    exercise: 'daily_quests',
    category: 'habit',
    title: '7-Day Productivity Streak',
    targetCount: 7,
    rules: 'Clear your daily tasks every day for 7 consecutive days.',
    stake: 'Forfeit: 50 penalty burpees',
    participantProgress: { sys_sung_jin_woo: 4 },
    mode: 'streak',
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
];

export function createLocalProfileRepository(): ProfileRepository {
  let memoryProfiles: Record<string, HunterProfile> = readStorage(KEYS.profiles, {});

  return {
    async getProfile(userId: string): Promise<HunterProfile | null> {
      memoryProfiles = readStorage(KEYS.profiles, memoryProfiles);
      return memoryProfiles[userId] || null;
    },
    async upsertProfile(profile: HunterProfile): Promise<HunterProfile> {
      memoryProfiles = readStorage(KEYS.profiles, memoryProfiles);
      memoryProfiles[profile.id] = { ...profile, updatedAt: new Date().toISOString() };
      writeStorage(KEYS.profiles, memoryProfiles);
      return memoryProfiles[profile.id];
    },
    async searchByHunterName(hunterName: string): Promise<HunterProfile | null> {
      memoryProfiles = readStorage(KEYS.profiles, memoryProfiles);
      const match = Object.values(memoryProfiles).find(
        (p) => p.hunterName.toLowerCase() === hunterName.toLowerCase()
      );
      return match || null;
    },
  };
}

export function createLocalFriendRepository(): FriendRepository {
  let memoryFriendships: Friendship[] = readStorage(KEYS.friendships, []);

  return {
    async getFriends(userId: string): Promise<Friendship[]> {
      memoryFriendships = readStorage(KEYS.friendships, memoryFriendships);
      return memoryFriendships.filter(
        (f) => (f.requesterId === userId || f.addresseeId === userId) && f.status === 'accepted'
      );
    },
    async getPendingRequests(userId: string): Promise<Friendship[]> {
      memoryFriendships = readStorage(KEYS.friendships, memoryFriendships);
      return memoryFriendships.filter((f) => f.addresseeId === userId && f.status === 'pending');
    },
    async sendFriendRequest(requesterId: string, addresseeHunterName: string): Promise<Friendship> {
      memoryFriendships = readStorage(KEYS.friendships, memoryFriendships);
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
      memoryFriendships.push(newFriendship);
      writeStorage(KEYS.friendships, memoryFriendships);
      return newFriendship;
    },
    async respondToRequest(requestId: string, accept: boolean): Promise<void> {
      memoryFriendships = readStorage(KEYS.friendships, memoryFriendships);
      const idx = memoryFriendships.findIndex((f) => f.id === requestId);
      if (idx !== -1) {
        if (accept) {
          memoryFriendships[idx].status = 'accepted';
        } else {
          memoryFriendships.splice(idx, 1);
        }
        writeStorage(KEYS.friendships, memoryFriendships);
      }
    },
  };
}

export function createLocalChallengeRepository(): ChallengeRepository {
  let memoryChallenges: Challenge[] = readStorage(KEYS.challenges, [...SEED_CHALLENGES]);
  let memoryEntries: ChallengeEntry[] = readStorage(KEYS.entries, []);

  return {
    async getChallenges(): Promise<Challenge[]> {
      memoryChallenges = readStorage(KEYS.challenges, memoryChallenges);
      return [...memoryChallenges];
    },
    async getChallenge(id: string): Promise<Challenge | null> {
      memoryChallenges = readStorage(KEYS.challenges, memoryChallenges);
      return memoryChallenges.find((c) => c.id === id) || null;
    },
    async createChallenge(challengeData): Promise<Challenge> {
      memoryChallenges = readStorage(KEYS.challenges, memoryChallenges);
      const newCh: Challenge = {
        ...challengeData,
        id: `ch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        status: 'active',
        createdAt: new Date().toISOString(),
      };
      memoryChallenges.unshift(newCh);
      writeStorage(KEYS.challenges, memoryChallenges);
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

      memoryEntries = readStorage(KEYS.entries, memoryEntries);
      const newEntry: ChallengeEntry = {
        ...entryData,
        verification: check.effectiveVerification,
        id: `ce_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      memoryEntries.push(newEntry);
      writeStorage(KEYS.entries, memoryEntries);
      return newEntry;
    },
    async getLeaderboard(challengeId: string): Promise<LeaderboardEntry[]> {
      memoryEntries = readStorage(KEYS.entries, memoryEntries);
      const chEntries = memoryEntries.filter(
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
