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
import { supabase, isSupabaseConfigured } from './supabaseClient';
import {
  createLocalProfileRepository,
  createLocalFriendRepository,
  createLocalChallengeRepository,
} from './localAdapters';

const localProfileRepo = createLocalProfileRepository();
const localFriendRepo = createLocalFriendRepository();
const localChallengeRepo = createLocalChallengeRepository();

export function createSupabaseProfileRepository(): ProfileRepository {
  if (!isSupabaseConfigured || !supabase) {
    return localProfileRepo;
  }

  const client = supabase;

  return {
    async getProfile(userId: string): Promise<HunterProfile | null> {
      try {
        const { data, error } = await client
          .from('profiles')
          .select('*')
          .eq('id', userId)
          .maybeSingle();

        if (error || !data) return localProfileRepo.getProfile(userId);

        return {
          id: data.id,
          hunterName: data.hunter_name,
          level: data.level,
          rank: data.rank,
          totalXp: data.total_xp,
          createdAt: data.created_at,
          updatedAt: data.updated_at,
        };
      } catch {
        return localProfileRepo.getProfile(userId);
      }
    },

    async upsertProfile(profile: HunterProfile): Promise<HunterProfile> {
      try {
        const { data, error } = await client
          .from('profiles')
          .upsert({
            id: profile.id,
            hunter_name: profile.hunterName,
            level: profile.level,
            rank: profile.rank,
            total_xp: profile.totalXp,
            updated_at: new Date().toISOString(),
          })
          .select()
          .single();

        if (error || !data) return localProfileRepo.upsertProfile(profile);

        return {
          id: data.id,
          hunterName: data.hunter_name,
          level: data.level,
          rank: data.rank,
          totalXp: data.total_xp,
        };
      } catch {
        return localProfileRepo.upsertProfile(profile);
      }
    },

    async searchByHunterName(hunterName: string): Promise<HunterProfile | null> {
      try {
        const { data, error } = await client
          .from('profiles')
          .select('*')
          .ilike('hunter_name', hunterName)
          .maybeSingle();

        if (error || !data) return localProfileRepo.searchByHunterName(hunterName);

        return {
          id: data.id,
          hunterName: data.hunter_name,
          level: data.level,
          rank: data.rank,
          totalXp: data.total_xp,
        };
      } catch {
        return localProfileRepo.searchByHunterName(hunterName);
      }
    },
  };
}

export function createSupabaseFriendRepository(): FriendRepository {
  if (!isSupabaseConfigured || !supabase) {
    return localFriendRepo;
  }

  const client = supabase;

  return {
    async getFriends(userId: string): Promise<Friendship[]> {
      try {
        const { data, error } = await client
          .from('friendships')
          .select('*, requester:profiles!friendships_requester_fkey(*), addressee:profiles!friendships_addressee_fkey(*)')
          .or(`requester.eq.${userId},addressee.eq.${userId}`)
          .eq('status', 'accepted');

        if (error || !data) return localFriendRepo.getFriends(userId);

        return data.map((row) => {
          const friend = row.requester_id === userId ? row.addressee : row.requester;
          return {
            id: row.id,
            requesterId: row.requester,
            addresseeId: row.addressee,
            status: row.status,
            createdAt: row.created_at,
            friendProfile: friend
              ? {
                  id: friend.id,
                  hunterName: friend.hunter_name,
                  level: friend.level,
                  rank: friend.rank,
                  totalXp: friend.total_xp,
                }
              : undefined,
          };
        });
      } catch {
        return localFriendRepo.getFriends(userId);
      }
    },

    async getPendingRequests(userId: string): Promise<Friendship[]> {
      try {
        const { data, error } = await client
          .from('friendships')
          .select('*, requester:profiles!friendships_requester_fkey(*)')
          .eq('addressee', userId)
          .eq('status', 'pending');

        if (error || !data) return localFriendRepo.getPendingRequests(userId);

        return data.map((row) => ({
          id: row.id,
          requesterId: row.requester,
          addresseeId: row.addressee,
          status: row.status,
          createdAt: row.created_at,
          friendProfile: row.requester
            ? {
                id: row.requester.id,
                hunterName: row.requester.hunter_name,
                level: row.requester.level,
                rank: row.requester.rank,
                totalXp: row.requester.total_xp,
              }
            : undefined,
        }));
      } catch {
        return localFriendRepo.getPendingRequests(userId);
      }
    },

    async sendFriendRequest(requesterId: string, addresseeHunterName: string): Promise<Friendship> {
      try {
        const target = await createSupabaseProfileRepository().searchByHunterName(addresseeHunterName);
        if (!target) throw new Error('Hunter profile not found');

        const { data, error } = await client
          .from('friendships')
          .insert({
            requester: requesterId,
            addressee: target.id,
            status: 'pending',
          })
          .select()
          .single();

        if (error || !data) throw error;
        return {
          id: data.id,
          requesterId: data.requester,
          addresseeId: data.addressee,
          status: data.status,
          createdAt: data.created_at,
          friendProfile: target,
        };
      } catch {
        return localFriendRepo.sendFriendRequest(requesterId, addresseeHunterName);
      }
    },

    async respondToRequest(requestId: string, accept: boolean): Promise<void> {
      try {
        if (accept) {
          await client.from('friendships').update({ status: 'accepted' }).eq('id', requestId);
        } else {
          await client.from('friendships').delete().eq('id', requestId);
        }
      } catch {
        await localFriendRepo.respondToRequest(requestId, accept);
      }
    },
  };
}

export function createSupabaseChallengeRepository(): ChallengeRepository {
  if (!isSupabaseConfigured || !supabase) {
    return localChallengeRepo;
  }

  const client = supabase;

  return {
    async getChallenges(): Promise<Challenge[]> {
      try {
        const { data, error } = await client
          .from('challenges')
          .select('*, creatorProfile:profiles!challenges_creator_fkey(*)')
          .order('created_at', { ascending: false });

        if (error || !data) return localChallengeRepo.getChallenges();

        return data.map((row) => ({
          id: row.id,
          creatorId: row.creator,
          exercise: row.exercise,
          category: row.category,
          title: row.title,
          targetCount: row.target_count,
          rules: row.rules,
          stake: row.stake,
          participantProgress: row.participant_progress,
          mode: row.mode,
          durationSeconds: row.duration_seconds,
          startsAt: row.starts_at,
          endsAt: row.ends_at,
          status: row.status,
          createdAt: row.created_at,
          creatorProfile: row.creatorProfile
            ? {
                id: row.creatorProfile.id,
                hunterName: row.creatorProfile.hunter_name,
                level: row.creatorProfile.level,
                rank: row.creatorProfile.rank,
                totalXp: row.creatorProfile.total_xp,
              }
            : undefined,
        }));
      } catch {
        return localChallengeRepo.getChallenges();
      }
    },

    async getChallenge(id: string): Promise<Challenge | null> {
      try {
        const { data, error } = await client
          .from('challenges')
          .select('*, creatorProfile:profiles!challenges_creator_fkey(*)')
          .eq('id', id)
          .maybeSingle();

        if (error || !data) return localChallengeRepo.getChallenge(id);

        return {
          id: data.id,
          creatorId: data.creator,
          exercise: data.exercise,
          category: data.category,
          title: data.title,
          targetCount: data.target_count,
          rules: data.rules,
          stake: data.stake,
          participantProgress: data.participant_progress,
          mode: data.mode,
          durationSeconds: data.duration_seconds,
          startsAt: data.starts_at,
          endsAt: data.ends_at,
          status: data.status,
          createdAt: data.created_at,
        };
      } catch {
        return localChallengeRepo.getChallenge(id);
      }
    },

    async createChallenge(challengeData): Promise<Challenge> {
      try {
        const { data, error } = await client
          .from('challenges')
          .insert({
            creator: challengeData.creatorId,
            exercise: challengeData.exercise,
            category: challengeData.category ?? 'fitness',
            title: challengeData.title ?? null,
            target_count: challengeData.targetCount ?? null,
            rules: challengeData.rules ?? null,
            stake: challengeData.stake ?? null,
            participant_progress: challengeData.participantProgress ?? {},
            mode: challengeData.mode,
            duration_seconds: challengeData.durationSeconds,
            starts_at: challengeData.startsAt,
            ends_at: challengeData.endsAt,
            status: 'active',
          })
          .select()
          .single();

        if (error || !data) throw error;
        return {
          id: data.id,
          creatorId: data.creator,
          exercise: data.exercise,
          category: data.category,
          title: data.title,
          targetCount: data.target_count,
          rules: data.rules,
          stake: data.stake,
          participantProgress: data.participant_progress,
          mode: data.mode,
          durationSeconds: data.duration_seconds,
          startsAt: data.starts_at,
          endsAt: data.ends_at,
          status: data.status,
          createdAt: data.created_at,
        };
      } catch {
        return localChallengeRepo.createChallenge(challengeData);
      }
    },

    async submitEntry(entryData): Promise<ChallengeEntry> {
      try {
        const { data, error } = await client
          .from('challenge_entries')
          .insert({
            challenge_id: entryData.challengeId,
            user_id: entryData.userId,
            reps: entryData.reps,
            verification: entryData.verification,
            avg_confidence: entryData.avgConfidence,
            duration_seconds: entryData.durationSeconds,
            flags: entryData.flags,
          })
          .select()
          .single();

        if (error || !data) throw error;
        return {
          id: data.id,
          challengeId: data.challenge_id,
          userId: data.user_id,
          reps: data.reps,
          verification: data.verification,
          avgConfidence: data.avg_confidence,
          durationSeconds: data.duration_seconds,
          flags: data.flags || [],
          createdAt: data.created_at,
        };
      } catch {
        return localChallengeRepo.submitEntry(entryData);
      }
    },

    async getLeaderboard(challengeId: string): Promise<LeaderboardEntry[]> {
      try {
        const { data, error } = await client
          .from('challenge_leaderboard')
          .select('*')
          .eq('challenge_id', challengeId)
          .order('leaderboard_rank', { ascending: true });

        if (error || !data) return localChallengeRepo.getLeaderboard(challengeId);

        return data.map((row) => ({
          entryId: row.entry_id,
          challengeId: row.challenge_id,
          userId: row.user_id,
          hunterName: row.hunter_name,
          hunterLevel: row.hunter_level,
          hunterRank: row.hunter_rank,
          reps: row.reps,
          durationSeconds: row.duration_seconds,
          verification: row.verification,
          avgConfidence: row.avg_confidence,
          createdAt: row.created_at,
          leaderboardRank: row.leaderboard_rank,
        }));
      } catch {
        return localChallengeRepo.getLeaderboard(challengeId);
      }
    },
  };
}
