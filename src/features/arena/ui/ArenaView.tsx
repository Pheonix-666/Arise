'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from '@/store/useStore';
import { Challenge } from '@/features/social/contracts';
import { HunterProfileModal } from './HunterProfileModal';
import { FriendsPanel } from './FriendsPanel';
import { CreateChallengeModal } from './CreateChallengeModal';
import { ChallengeLeaderboardModal } from './ChallengeLeaderboardModal';
import { Swords, Trophy, Users, Shield, Plus, Wifi, WifiOff } from 'lucide-react';

export const ArenaView: React.FC = () => {
  const router = useRouter();
  const user = useStore((s) => s.user);
  const hunterProfile = useStore((s) => s.social.hunterProfile);
  const friends = useStore((s) => s.social.friends);
  const pendingRequests = useStore((s) => s.social.pendingRequests);
  const challenges = useStore((s) => s.social.challenges);
  const leaderboards = useStore((s) => s.social.leaderboards);
  const isOnline = useStore((s) => s.social.isOnline);

  const loadSocialData = useStore((s) => s.social.loadSocialData);
  const setHunterProfile = useStore((s) => s.social.setHunterProfile);
  const sendFriendRequest = useStore((s) => s.social.sendFriendRequest);
  const respondToFriendRequest = useStore((s) => s.social.respondToFriendRequest);
  const createChallenge = useStore((s) => s.social.createChallenge);
  const loadLeaderboard = useStore((s) => s.social.loadLeaderboard);

  const [activeTab, setActiveTab] = useState<'challenges' | 'friends'>('challenges');
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [viewingLbChallenge, setViewingLbChallenge] = useState<Challenge | null>(null);

  useEffect(() => {
    loadSocialData();
  }, [loadSocialData]);

  const currentHunterName = hunterProfile?.hunterName || user.displayName || 'Hunter';

  const handleStartChallenge = (ch: Challenge) => {
    // Ranked mode: optical camera only, direct navigation
    router.push(`/missions/camera?exerciseId=${ch.exercise}&challengeId=${ch.id}&ranked=true`);
  };

  const handleOpenLeaderboard = async (ch: Challenge) => {
    setViewingLbChallenge(ch);
    await loadLeaderboard(ch.id);
  };

  return (
    <div className="w-full max-w-lg mx-auto pb-24 px-4 pt-4 select-none">
      {/* Hunter Status Banner */}
      <div className="flex items-center justify-between p-3.5 bg-void-darker/90 border border-slate-700/80 rounded-2xl mb-4 shadow-md shadow-cyan-950/20">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-950/80 border border-cyan-500/40 flex items-center justify-center text-cyan-400 font-bold">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-black text-slate-100">{currentHunterName}</span>
              <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 bg-cyan-950 text-cyan-300 border border-cyan-500/30 rounded">
                Rank {user.rank}
              </span>
            </div>
            <div className="text-[10px] text-slate-400 font-mono">
              Level {user.level} Hunter • {user.xp} Total XP
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setProfileModalOpen(true)}
            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-600 transition-colors"
          >
            Edit
          </button>
          <div
            className={`p-1.5 rounded-lg ${
              isOnline ? 'text-emerald-400 bg-emerald-950/50' : 'text-slate-400 bg-slate-800/50'
            }`}
            title={isOnline ? 'Supabase Synchronized' : 'Offline Mode (Local Storage)'}
          >
            {isOnline ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
          </div>
        </div>
      </div>

      {/* Arena SubNav Tabs */}
      <div className="grid grid-cols-2 gap-2 mb-4">
        <button
          onClick={() => setActiveTab('challenges')}
          className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all border ${
            activeTab === 'challenges'
              ? 'bg-slate-900 border-cyan-400 text-cyan-300 shadow-sm shadow-cyan-950/30'
              : 'bg-void-darker/60 border-slate-800 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Swords className="w-4 h-4" />
          Active Challenges ({challenges.length})
        </button>

        <button
          onClick={() => setActiveTab('friends')}
          className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all border ${
            activeTab === 'friends'
              ? 'bg-slate-900 border-cyan-400 text-cyan-300 shadow-sm shadow-cyan-950/30'
              : 'bg-void-darker/60 border-slate-800 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Users className="w-4 h-4" />
          Guild Allies ({friends.length})
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'challenges' ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400">
              Combat Challenges
            </div>
            <button
              onClick={() => setCreateModalOpen(true)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 text-xs font-semibold transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Issue Challenge
            </button>
          </div>

          {challenges.length === 0 ? (
            <div className="text-center p-8 bg-void-darker/50 border border-slate-800 rounded-xl text-xs text-slate-400 font-mono">
              No active challenges yet. Issue a challenge to invite hunters!
            </div>
          ) : (
            challenges.map((ch) => (
              <div
                key={ch.id}
                className="p-4 rounded-xl bg-slate-900/70 border border-slate-800/80 space-y-3 hover:border-slate-700 transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-500/30">
                      {ch.exercise.toUpperCase()} • {ch.mode.toUpperCase()}
                    </span>
                    <h3 className="text-base font-bold text-slate-100 mt-1 capitalize">
                      {ch.exercise.replace('_', ' ')} Arena Trial
                    </h3>
                  </div>

                  <span className="text-[11px] font-mono text-slate-400">
                    {ch.durationSeconds}s limit
                  </span>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-slate-800/60">
                  <button
                    onClick={() => handleOpenLeaderboard(ch)}
                    className="flex items-center gap-1.5 text-xs font-mono text-slate-400 hover:text-cyan-300 transition-colors"
                  >
                    <Trophy className="w-3.5 h-3.5 text-amber-400" />
                    View Leaderboard
                  </button>

                  <button
                    onClick={() => handleStartChallenge(ch)}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-xs uppercase tracking-wider shadow-sm shadow-cyan-500/20"
                  >
                    <Swords className="w-3.5 h-3.5" />
                    Enter Trial
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <FriendsPanel
          friends={friends}
          pendingRequests={pendingRequests}
          onAddFriend={sendFriendRequest}
          onRespond={respondToFriendRequest}
        />
      )}

      {/* Modals */}
      <HunterProfileModal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        currentProfile={hunterProfile}
        defaultName={user.displayName}
        defaultLevel={user.level}
        defaultRank={user.rank}
        onSave={(newName) => {
          setHunterProfile({
            id: hunterProfile?.id || user.uid || 'guest_user',
            hunterName: newName,
            level: user.level,
            rank: user.rank,
            totalXp: user.xp,
          });
        }}
      />

      <CreateChallengeModal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        creatorId={hunterProfile?.id || user.uid || 'guest_user'}
        onCreate={createChallenge}
      />

      <ChallengeLeaderboardModal
        isOpen={Boolean(viewingLbChallenge)}
        onClose={() => setViewingLbChallenge(null)}
        challengeTitle={viewingLbChallenge?.exercise.replace('_', ' ') || 'Challenge'}
        entries={viewingLbChallenge ? leaderboards[viewingLbChallenge.id] || [] : []}
      />
    </div>
  );
};
